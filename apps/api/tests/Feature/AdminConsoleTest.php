<?php

namespace Tests\Feature;

use App\Domain\Payments\SettlementService;
use App\Models\AuditLog;
use App\Models\BuyerProfile;
use App\Models\Crop;
use App\Models\FarmerProfile;
use App\Models\Market;
use App\Models\MarketPrice;
use App\Models\Order;
use App\Models\PriceSource;
use App\Models\User;
use App\Support\Settings;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\DemoSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Admin console AD2–AD8 against the demo scenario. */
class AdminConsoleTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->create(['name' => 'Admin', 'email' => 'admin@khetsetu.test']);
        $this->admin->roles()->create(['role' => 'admin']);
        $this->seed([CatalogueSeeder::class, SettingsSeeder::class, DemoSeeder::class]);
        $this->withoutVite();
        $this->actingAs($this->admin);
    }

    public function test_every_admin_page_renders(): void
    {
        foreach (['verification', 'users', 'disputes', 'settings', 'catalogue', 'price-sources', 'orders'] as $page) {
            $this->get("/admin/{$page}")->assertOk()->assertInertia(fn (Assert $p) => $p->component("admin/{$page}"));
        }
        $this->get('/admin/orders?tab=audit')->assertOk()->assertInertia(fn (Assert $p) => $p->where('tab', 'audit'));
        $this->get('/admin/orders?order=ORD-0142')->assertOk()->assertInertia(fn (Assert $p) => $p->where('selected.number', 'ORD-0142'));
    }

    public function test_non_admins_cannot_use_admin_actions(): void
    {
        $buyer = User::where('email', 'procurement@freshmart.test')->firstOrFail();
        $this->actingAs($buyer)->get('/admin/users')->assertForbidden();
        $this->actingAs($buyer)->put('/admin/settings', [])->assertForbidden();
    }

    public function test_approving_and_rejecting_accounts(): void
    {
        $farmer = FarmerProfile::where('verification_status', 'pending')->firstOrFail();

        $this->get('/admin/verification')->assertInertia(fn (Assert $p) => $p->where('counts.farmer', fn ($n) => $n >= 1)->has('selected.facts'));

        $this->post("/admin/verification/farmer/{$farmer->id}", ['decision' => 'rejected'])->assertSessionHasErrors('notes');
        $this->post("/admin/verification/farmer/{$farmer->id}", ['decision' => 'approved'])->assertRedirect();
        $this->assertSame('approved', $farmer->fresh()->verification_status);
        $this->assertDatabaseHas('audit_logs', ['action' => 'verification.approved', 'entity_id' => $farmer->id, 'actor_id' => $this->admin->id]);

        $buyer = BuyerProfile::where('verification_status', 'pending')->first() ?? BuyerProfile::first();
        $this->post("/admin/verification/buyer/{$buyer->id}", ['decision' => 'rejected', 'notes' => 'GSTIN does not match the business name.'])->assertRedirect();
        $this->assertSame('rejected', $buyer->fresh()->verification_status);

        $this->post('/admin/verification/spaceship/1', ['decision' => 'approved'])->assertNotFound();
    }

    public function test_suspending_a_user_signs_them_out_and_blocks_access(): void
    {
        $buyer = User::where('email', 'procurement@freshmart.test')->firstOrFail();
        $buyer->createToken('portal');

        $this->get('/admin/users?q=freshmart')->assertInertia(fn (Assert $p) => $p->where('users.data.0.email', 'procurement@freshmart.test'));
        $this->get('/admin/users?role=buyer')->assertInertia(fn (Assert $p) => $p->where('users.data', fn ($rows) => collect($rows)->every(fn ($r) => in_array('buyer', $r['roles'], true))));

        $this->post("/admin/users/{$buyer->id}/status", ['status' => 'suspended'])->assertSessionHasErrors('reason');
        $this->post("/admin/users/{$buyer->id}/status", ['status' => 'suspended', 'reason' => 'Payment fraud reported'])->assertRedirect();
        $this->assertSame('suspended', $buyer->fresh()->status);
        $this->assertSame(0, $buyer->tokens()->count());

        $this->post("/admin/users/{$buyer->id}/status", ['status' => 'active'])->assertRedirect();
        $this->assertSame('active', $buyer->fresh()->status);

        $this->post("/admin/users/{$this->admin->id}/status", ['status' => 'suspended', 'reason' => 'x'])->assertSessionHasErrors('status');
    }

    public function test_admin_access_can_be_granted_but_the_last_admin_stays(): void
    {
        $ops = User::where('email', 'ops@khetsetu.test')->firstOrFail();
        $this->post("/admin/users/{$ops->id}/admin", ['admin' => true])->assertRedirect();
        $this->assertTrue($ops->fresh()->hasRole('admin'));

        $this->actingAs($ops)->post("/admin/users/{$this->admin->id}/admin", ['admin' => false])->assertRedirect();
        $this->assertFalse($this->admin->fresh()->hasRole('admin'));
        $this->actingAs($ops)->post("/admin/users/{$ops->id}/admin", ['admin' => false])->assertSessionHasErrors('admin');
    }

    public function test_resolving_a_dispute_with_a_reduced_payout(): void
    {
        $order = Order::whereHas('payout')->firstOrFail();
        $order->payout->update(['status' => 'pending', 'utr' => null, 'paid_at' => null, 'payout_batch_id' => null]);
        $order->update(['status' => 'completed']);
        $buyer = $order->buyer->user;
        $dispute = app(SettlementService::class)->dispute($order, 'weight', '40 kg short at the dock', $buyer);
        $net = (float) $order->payout->fresh()->net_amount;
        $this->assertSame('on_hold', $order->payout->fresh()->status);

        $this->get('/admin/disputes')->assertInertia(fn (Assert $p) => $p->where('selected.reference', $dispute->reference)->where('selected.payout.status', 'on_hold'));

        $this->post("/admin/disputes/{$dispute->id}/assign")->assertRedirect();
        $this->assertSame('investigating', $dispute->fresh()->status);

        $this->post("/admin/disputes/{$dispute->id}/resolve", ['outcome' => 'adjusted', 'resolution' => 'Short weight confirmed', 'farmer_amount' => $net + 1])
            ->assertSessionHasErrors('farmer_amount');
        $this->post("/admin/disputes/{$dispute->id}/resolve", ['outcome' => 'adjusted', 'resolution' => 'Short weight confirmed by the hub slip', 'farmer_amount' => $net - 100])
            ->assertRedirect()->assertSessionHasNoErrors();

        $payout = $order->payout->fresh();
        $this->assertSame('resolved', $dispute->fresh()->status);
        $this->assertSame('pending', $payout->status);
        $this->assertEqualsWithDelta($net - 100, (float) $payout->net_amount, 0.001);
        $this->assertSame("Dispute {$dispute->reference} adjustment", collect($payout->deductions)->last()['label']);
        $this->assertSame('completed', $order->fresh()->status);
        $this->assertDatabaseHas('audit_logs', ['action' => 'dispute.adjusted', 'entity_id' => $dispute->id]);

        $this->post("/admin/disputes/{$dispute->id}/resolve", ['outcome' => 'released', 'resolution' => 'again'])->assertSessionHasErrors('outcome');
    }

    public function test_settings_are_saved_and_used_by_matching(): void
    {
        $payload = [
            'weights' => ['q' => 0.4, 'd' => 0.2, 't' => 0.2, 'p' => 0.1, 'r' => 0.1],
            'default_radius_km' => 150,
            'recommendation_ttl_hours' => 24,
            'auto_approve_farmers' => true,
            'default_allocation_method' => 'weight',
            'payout_target_hours' => 12,
        ];
        $this->put('/admin/settings', ['weights' => ['q' => 0.5] + $payload['weights']] + $payload)->assertSessionHasErrors('weights');
        $this->put('/admin/settings', $payload)->assertRedirect()->assertSessionHasNoErrors();

        $this->assertEquals(0.4, Settings::get('matching.weights')['q']);
        $this->assertSame(24, Settings::get('matching.recommendation_ttl_hours'));
        $this->assertSame(12, Settings::get('payouts.target_hours_after_delivery'));
        $this->assertSame(1, AuditLog::where('action', 'settings.updated')->count());
    }

    public function test_crop_catalogue_editing(): void
    {
        $this->post('/admin/catalogue/crops', ['name' => 'Okra', 'code' => 'tom', 'category' => 'vegetable', 'default_unit' => 'kg'])->assertSessionHasErrors('code');
        $this->post('/admin/catalogue/crops', [
            'name' => 'Okra', 'code' => 'okr', 'category' => 'vegetable', 'default_unit' => 'kg',
            'names' => ['mr' => 'भेंडी', 'hi' => 'भिंडी', 'bn' => ''], 'grades' => ['A', ' B ', 'A'], 'active' => true,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $okra = Crop::where('code', 'OKR')->firstOrFail();
        $this->assertSame(['A', 'B'], $okra->grades);
        $this->assertSame(['mr' => 'भेंडी', 'hi' => 'भिंडी'], $okra->names);

        $this->post("/admin/catalogue/crops/{$okra->id}/varieties", ['name' => 'Arka Anamika'])->assertRedirect();
        $this->post("/admin/catalogue/crops/{$okra->id}/varieties", ['name' => 'Arka Anamika'])->assertSessionHasErrors('name');
        $variety = $okra->varieties()->firstOrFail();
        $this->patch("/admin/catalogue/varieties/{$variety->id}", ['active' => false])->assertRedirect();
        $this->assertFalse($variety->fresh()->active);

        $this->put("/admin/catalogue/crops/{$okra->id}", ['name' => 'Okra', 'code' => 'OKR', 'category' => 'vegetable', 'default_unit' => 'kg', 'active' => false])->assertRedirect();
        $this->assertFalse($okra->fresh()->active);
        $this->getJson('/api/v1/crops')->assertOk()->assertJsonMissing(['code' => 'OKR']);
    }

    public function test_price_sources_and_manual_prices(): void
    {
        $this->post('/admin/price-sources', ['name' => 'eNAM', 'source_type' => 'enam', 'source_url' => 'https://enam.gov.in', 'update_frequency' => 'daily', 'active' => true])->assertRedirect();
        $enam = PriceSource::where('name', 'eNAM')->firstOrFail();
        $this->patch("/admin/price-sources/{$enam->id}", ['active' => false])->assertRedirect();
        $this->assertFalse($enam->fresh()->active);

        $manual = PriceSource::where('source_type', 'manual')->firstOrFail();
        $crop = Crop::where('code', 'TOM')->firstOrFail();
        $market = Market::where('name', 'Pimpalgaon')->firstOrFail();
        $entry = ['source_id' => $manual->id, 'crop_id' => $crop->id, 'market_id' => $market->id, 'minimum_price' => 1500, 'maximum_price' => 1200, 'modal_price' => 1400, 'observed_on' => now()->toDateString()];
        $this->post('/admin/price-sources/prices', $entry)->assertSessionHasErrors('maximum_price');
        $this->post('/admin/price-sources/prices', ['maximum_price' => 1800] + $entry)->assertRedirect()->assertSessionHasNoErrors();
        $this->post('/admin/price-sources/prices', ['source_id' => $enam->id, 'maximum_price' => 1800] + $entry)->assertSessionHasErrors('source_id');

        $price = MarketPrice::where('source_id', $manual->id)->firstOrFail();
        $this->assertEquals(1400, $price->modal_price);
        $this->patch("/admin/price-sources/prices/{$price->id}", ['quality_status' => 'rejected'])->assertRedirect();
        $this->assertSame('rejected', $price->fresh()->quality_status);
    }
}
