<?php

namespace Tests\Feature\Api;

use App\Models\CollectionHub;
use App\Models\Crop;
use App\Models\FarmerProfile;
use App\Models\Order;
use App\Models\OtpCode;
use App\Models\ProduceLot;
use App\Models\Shipment;
use App\Models\SupplyMatch;
use App\Models\User;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** The farmer app endpoints (F1–F13) against the demo scenario from khetsetu.figcraft. */
class FarmerAppTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        User::create(['name' => 'Admin', 'email' => 'admin@khetsetu.test', 'password' => 'x'])->roles()->create(['role' => 'admin']);
        $this->seed([CatalogueSeeder::class, DemoSeeder::class]);
    }

    private function as(string $phone): User
    {
        $user = User::where('phone', $phone)->firstOrFail();
        Sanctum::actingAs($user);

        return $user;
    }

    private function ramesh(): User
    {
        return $this->as('+919822041870');
    }

    private function panchavatiMatch(): SupplyMatch
    {
        return SupplyMatch::whereHas('demand', fn ($q) => $q->where('reference', 'REQ-0151'))->firstOrFail();
    }

    public function test_dashboard_summarises_the_farmer(): void
    {
        $this->ramesh();

        $this->getJson('/api/v1/farmer/dashboard')->assertOk()
            ->assertJsonPath('data.farmer.name', 'Ramesh')
            ->assertJsonPath('data.farmer.farmer_code', 'KS-NSK-0412')
            ->assertJsonPath('data.farmer.bank', 'SBI ••1870')
            ->assertJsonPath('data.farmer.acres', 4.7)
            ->assertJsonPath('data.farmer.field_officer.name', 'Sachin More')
            ->assertJsonPath('data.secured_income', 5292)
            ->assertJsonPath('data.unread_notifications', 2)
            ->assertJsonCount(2, 'data.offers');
    }

    public function test_a_signed_in_user_without_a_profile_is_sent_to_onboarding(): void
    {
        $user = User::create(['phone' => '+919800000001', 'status' => 'active']);
        $user->roles()->create(['role' => 'farmer']);
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/farmer/dashboard')->assertStatus(409)->assertJsonPath('errors.profile.0', 'missing');
    }

    public function test_offers_show_net_return_and_are_scoped_to_the_farmer(): void
    {
        $this->ramesh();
        $offers = $this->getJson('/api/v1/farmer/offers')->assertOk()->json('data');
        $panchavati = collect($offers)->firstWhere('reference', 'REQ-0151');

        $this->assertSame(5550, $panchavati['gross']);
        $this->assertSame(540, $panchavati['total_costs']);
        $this->assertSame(5010, $panchavati['net']);
        $this->assertEquals(16.7, $panchavati['net_per_kg']);
        $this->assertSame('Panchavati', $panchavati['buyer']['short']);
        $this->assertTrue(collect($offers)->firstWhere('reference', 'REQ-0145')['provisional']);

        $this->as('+919822041871'); // Sunita
        $this->getJson('/api/v1/farmer/offers')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/farmer/offers/'.$this->panchavatiMatch()->id)->assertNotFound();
    }

    public function test_viewing_an_offer_marks_it_viewed(): void
    {
        $this->ramesh();
        $match = $this->panchavatiMatch();

        $this->getJson("/api/v1/farmer/offers/{$match->id}")->assertOk()->assertJsonPath('data.reference', 'REQ-0151');
        $this->assertSame('viewed', $match->fresh()->status);
    }

    public function test_accepting_opens_an_order_reserves_stock_and_is_idempotent(): void
    {
        $this->ramesh();
        $match = $this->panchavatiMatch();

        $first = $this->withHeader('Idempotency-Key', 'tap-1')->postJson("/api/v1/farmer/offers/{$match->id}/accept")->assertCreated()
            ->assertJsonPath('data.status', 'pending_confirmation');
        $number = $first->json('data.order_number');
        $this->assertMatchesRegularExpression('/^ORD-\d{4}$/', $number);

        // A retried tap with the same key returns the same order.
        $this->withHeader('Idempotency-Key', 'tap-1')->postJson("/api/v1/farmer/offers/{$match->id}/accept")->assertOk()->assertJsonPath('data.order_number', $number);
        $this->assertSame(1, Order::where('match_id', $match->id)->count());

        $order = Order::where('order_number', $number)->firstOrFail();
        $this->assertSame('5550.00', $order->gross_amount);
        $this->assertSame('540.00', $order->estimated_costs);
        $this->assertSame('accepted', $match->fresh()->status);
        $lot = ProduceLot::findOrFail($match->produce_lot_id);
        $this->assertSame('300.00', $lot->reserved_quantity);
        $this->assertSame('fully_reserved', $lot->status);

        // A fresh key cannot accept a closed offer.
        $this->withHeader('Idempotency-Key', 'tap-2')->postJson("/api/v1/farmer/offers/{$match->id}/accept")->assertStatus(409);

        $this->getJson('/api/v1/farmer/orders')->assertOk()->assertJsonPath('data.0.number', $number)->assertJsonPath('data.0.amount', 5010);
    }

    public function test_counter_offer_is_validated_against_the_registered_harvest(): void
    {
        $this->ramesh();
        $match = $this->panchavatiMatch();

        $this->postJson("/api/v1/farmer/offers/{$match->id}/counter", ['price_per_kg' => 21, 'quantity_kg' => 500])
            ->assertStatus(422)->assertJsonPath('errors.quantity_kg.0', 'You have 300 kg registered for this harvest.');

        $this->postJson("/api/v1/farmer/offers/{$match->id}/counter", ['price_per_kg' => 21, 'quantity_kg' => 300, 'pickup_date' => now()->addDays(3)->toDateString()])
            ->assertCreated()->assertJsonPath('data.net', 5760);

        $this->assertSame('negotiating', $match->fresh()->status);
        $this->getJson("/api/v1/farmer/offers/{$match->id}")->assertJsonPath('data.my_response.action', 'counter')->assertJsonPath('data.my_response.price_per_kg', 21);
    }

    public function test_declining_closes_the_offer(): void
    {
        $this->ramesh();
        $match = $this->panchavatiMatch();

        $this->postJson("/api/v1/farmer/offers/{$match->id}/reject")->assertOk();
        $this->assertSame('rejected', $match->fresh()->status);
        $this->getJson('/api/v1/farmer/offers')->assertJsonCount(1, 'data');
    }

    public function test_payout_shows_weighed_amount_deductions_and_pool(): void
    {
        $this->ramesh();

        $this->getJson('/api/v1/farmer/orders/ORD-0142/payout')->assertOk()
            ->assertJsonPath('data.amount', 5292)
            ->assertJsonPath('data.gross', 5772)
            ->assertJsonPath('data.weighed_kg', 296)
            ->assertJsonPath('data.utr', '402911857731')
            ->assertJsonPath('data.receipt_number', 'KS-RCPT-0142-RP')
            ->assertJsonCount(3, 'data.deductions')
            ->assertJsonCount(3, 'data.delivery.pool');

        // Someone else's order is invisible.
        $this->getJson('/api/v1/farmer/orders/ORD-0143/payout')->assertNotFound();
    }

    public function test_shared_truck_split_and_membership(): void
    {
        $shipment = Shipment::where('shipment_number', 'SHP-0142')->firstOrFail();
        $this->ramesh();

        $this->getJson("/api/v1/farmer/shipments/{$shipment->id}")->assertOk()
            ->assertJsonPath('data.rate_per_kg', 1.2)
            ->assertJsonPath('data.solo_cost', 950)
            ->assertJsonPath('data.members.0.me', true)
            ->assertJsonPath('data.members.0.share', 360);

        $this->postJson("/api/v1/farmer/shipments/{$shipment->id}/respond", ['decision' => 'declined'])->assertStatus(409); // already delivered

        $this->as('+919822041873'); // Ganesh is not on this truck
        $this->getJson("/api/v1/farmer/shipments/{$shipment->id}")->assertNotFound();
    }

    public function test_farms_add_a_farm_and_register_a_harvest(): void
    {
        $this->ramesh();
        $tomato = Crop::where('code', 'TOM')->value('id');
        $hub = CollectionHub::where('name', 'Sinnar collection hub')->value('id');

        $this->getJson('/api/v1/farmer/farms')->assertOk()->assertJsonCount(2, 'data.farms')->assertJsonPath('data.collection_hub.id', $hub);

        $farmId = $this->postJson('/api/v1/farmer/farms', ['name' => 'River plot', 'area' => 0.8, 'crop_ids' => [$tomato]])->assertCreated()->json('data.id');

        $this->postJson('/api/v1/harvest-forecasts', [
            'farm_id' => $farmId, 'crop_id' => $tomato, 'expected_quantity' => 250, 'quantity_unit' => 'kg',
            'expected_harvest_date' => now()->addWeek()->toDateString(), 'estimated_quality' => 'A', 'collection_hub_id' => $hub,
        ])->assertCreated()->assertJsonPath('data.collection_hub_id', $hub);

        $this->getJson('/api/v1/farmer/farms')->assertJsonCount(3, 'data.farms');
        $this->getJson("/api/v1/farmer/demand?crop_id={$tomato}")->assertOk()->assertJsonPath('data.buyers', 1);
    }

    public function test_preferences_notifications_and_prices(): void
    {
        $this->ramesh();

        $this->patchJson('/api/v1/farmer/preferences', ['voice_call' => true])->assertOk()->assertJsonPath('data.voice_call', true)->assertJsonPath('data.sms', true);

        $list = $this->getJson('/api/v1/notifications')->assertOk()->assertJsonPath('meta.unread', 2)->json('data');
        $this->postJson("/api/v1/notifications/{$list[0]['id']}/read")->assertOk();
        $this->postJson('/api/v1/notifications/read-all')->assertOk();
        $this->getJson('/api/v1/notifications')->assertJsonPath('meta.unread', 0);

        $prices = $this->getJson('/api/v1/market-prices?crop=TOM')->assertOk()->assertJsonCount(3, 'data.mandis')->json('data');
        $this->assertSame('AGMARKNET', $prices['source']['name']);
        $this->assertSame('Panchavati', $prices['best_offer']['buyer']);

        $this->postJson('/api/v1/price-alerts', ['crop' => 'TOM', 'price_per_kg' => 23])->assertCreated();
        $this->assertDatabaseHas('price_alerts', ['crop_id' => Crop::where('code', 'TOM')->value('id'), 'threshold_price' => 2300]);
    }

    public function test_onboarding_saves_the_chosen_collection_hub(): void
    {
        $hub = CollectionHub::firstOrFail();
        $user = User::create(['phone' => '+919800000002', 'status' => 'active']);
        $user->roles()->create(['role' => 'farmer']);
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/farmers/onboarding', [
            'name' => 'Asha Pawar', 'village' => 'Sinnar, Nashik', 'farm_area_acres' => 2, 'crops' => ['Tomato'],
            'collection_hub_id' => $hub->id, 'account_holder' => 'Asha Pawar', 'account_number' => '301822454999', 'ifsc' => 'SBIN0001234',
        ])->assertOk();

        $this->assertSame($hub->id, FarmerProfile::where('user_id', $user->id)->value('collection_hub_id'));
    }

    public function test_verify_otp_reports_an_existing_farmer_profile(): void
    {
        $code = '123456';
        OtpCode::create(['phone' => '+919822041870', 'code_hash' => bcrypt($code), 'expires_at' => now()->addMinutes(5)]);

        $this->postJson('/api/v1/auth/otp/verify', ['phone' => '+919822041870', 'code' => $code])->assertOk()
            ->assertJsonPath('data.user.farmer_profile.farmer_code', 'KS-NSK-0412');
    }
}
