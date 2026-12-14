<?php

namespace Tests\Feature\Api;

use App\Models\Crop;
use App\Models\FarmerPayout;
use App\Models\FarmerProfile;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\SupplyMatch;
use App\Models\User;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** The web portals against the demo scenario: one requirement from posting to the farmer's bank. */
class PortalFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        User::create(['name' => 'Admin', 'email' => 'admin@khetsetu.test', 'password' => 'x'])->roles()->create(['role' => 'admin']);
        $this->seed([CatalogueSeeder::class, DemoSeeder::class]);
    }

    private function as(string $email): User
    {
        $u = User::where('email', $email)->firstOrFail();
        Sanctum::actingAs($u);

        return $u;
    }

    public function test_portal_login_returns_a_token_and_workspaces(): void
    {
        $this->postJson('/api/v1/auth/login', ['email' => 'procurement@freshmart.test', 'password' => 'password'])->assertOk()
            ->assertJsonPath('data.user.workspaces.0.key', 'buyer')
            ->assertJsonPath('data.user.workspaces.0.name', 'FreshMart Foods');

        $this->postJson('/api/v1/auth/login', ['email' => 'procurement@freshmart.test', 'password' => 'wrong'])->assertStatus(422)->assertJsonStructure(['errors' => ['email']]);

        $farmer = User::where('phone', '+919822041870')->first();
        $farmer->update(['email' => 'ramesh@example.test', 'password' => 'password']);
        $this->postJson('/api/v1/auth/login', ['email' => 'ramesh@example.test', 'password' => 'password'])->assertForbidden();
    }

    public function test_each_portal_is_closed_to_other_roles(): void
    {
        $this->as('procurement@freshmart.test');
        $this->getJson('/api/v1/buyer/dashboard')->assertOk()->assertJsonPath('data.buyer.name', 'FreshMart Foods');
        $this->getJson('/api/v1/fpo/overview')->assertForbidden();
        $this->getJson('/api/v1/logistics/loads')->assertForbidden();
        $this->getJson('/api/v1/ops/board')->assertForbidden();

        $this->as('kitchen@panchavati.test');
        $this->getJson('/api/v1/buyer/orders/ORD-0142/confirm')->assertStatus(405);
        $this->postJson('/api/v1/buyer/orders/ORD-0142/confirm')->assertNotFound(); // FreshMart's order
        $this->getJson('/api/v1/buyer/shipments/SHP-0142')->assertNotFound();
    }

    public function test_a_requirement_from_posting_to_the_farmers_bank(): void
    {
        $tomato = Crop::where('code', 'TOM')->value('id');
        $buyer = $this->as('procurement@freshmart.test');
        $dc = $buyer->buyerProfile->deliveryLocations()->value('id');

        // B3: post. The matcher finds Ramesh's 300 kg lot ready on 17 Jan.
        $posted = $this->postJson('/api/v1/buyer/demands', [
            'crop_id' => $tomato, 'quantity_kg' => 300, 'maximum_price' => 20, 'delivery_date' => '2027-01-19',
            'minimum_quality' => 'A', 'delivery_location_id' => $dc, 'publish' => true,
        ])->assertCreated()->assertJsonPath('data.matches_created', 1);
        $ref = $posted->json('data.reference');
        $match = SupplyMatch::whereHas('demand', fn ($q) => $q->where('reference', $ref))->firstOrFail();
        $this->assertSame(1, User::where('phone', '+919822041870')->first()->unreadNotifications()->where('data->href', '/offer/'.$match->id)->count());

        // F3: Ramesh accepts in the app.
        Sanctum::actingAs(User::where('phone', '+919822041870')->first());
        $this->postJson("/api/v1/farmer/offers/{$match->id}/accept")->assertCreated();

        // B2: the buyer sees the acceptance and confirms the pool → agreement + shipment for quotes.
        $this->as('procurement@freshmart.test');
        $this->getJson("/api/v1/buyer/demands/{$ref}")->assertOk()->assertJsonPath('data.pool.kg', 300)->assertJsonPath('data.matches.0.order.status', 'pending_confirmation');
        $number = $this->postJson("/api/v1/buyer/demands/{$ref}/pool")->assertOk()->json('data.shipment');
        $this->assertSame('confirmed', Order::where('match_id', $match->id)->value('status'));

        // L1: Sahyadri quotes.
        $this->as('dispatch@sahyadri.test');
        $load = collect($this->getJson('/api/v1/logistics/loads')->assertOk()->json('data.loads'))->firstWhere('number', $number);
        $this->assertNotNull($load);
        $vehicle = $this->getJson('/api/v1/logistics/loads')->json('data.vehicles.0.id');
        $this->postJson("/api/v1/logistics/loads/{$number}/quote", ['vehicle_id' => $vehicle, 'amount' => 900, 'pickup_at' => '2027-01-18 07:00:00'])->assertCreated();

        // B4: the buyer books it and signs.
        $this->as('procurement@freshmart.test');
        $quotes = $this->getJson("/api/v1/buyer/shipments/{$number}/quotes")->assertOk()->json('data');
        $this->assertSame('Sahyadri Logistics', $quotes['quotes'][0]['provider']);
        $this->postJson("/api/v1/buyer/shipments/{$number}/book", ['quote_id' => $quotes['quotes'][0]['id']])->assertOk();
        $shipment = Shipment::where('shipment_number', $number)->first();
        $this->assertSame('confirmed', $shipment->status);
        $this->assertSame('900.00', $shipment->members()->first()->allocated_cost);

        // L2: weigh, depart, deliver.
        $this->as('dispatch@sahyadri.test');
        $stop = $this->getJson("/api/v1/logistics/trips/{$number}")->assertOk()->json('data.stops.0.id');
        $this->postJson("/api/v1/logistics/trips/{$number}/depart")->assertStatus(409); // weigh first
        $this->postJson("/api/v1/logistics/trips/{$number}/stops/{$stop}/weigh", ['kg' => 296])->assertOk();
        $this->postJson("/api/v1/logistics/trips/{$number}/depart")->assertOk();
        $this->postJson("/api/v1/logistics/trips/{$number}/deliver", ['receiver' => 'Priya N'])->assertOk();

        // B11: the buyer accepts 290 of 296 kg; the farmer's payout is queued.
        $this->as('procurement@freshmart.test');
        $order = Order::where('match_id', $match->id)->first();
        $this->postJson("/api/v1/buyer/orders/{$order->order_number}/receive", ['accepted_kg' => 290])->assertStatus(422); // reason needed
        $this->postJson("/api/v1/buyer/orders/{$order->order_number}/receive", ['accepted_kg' => 290, 'reason' => 'Six kg over-ripe'])->assertOk()->assertJsonPath('data.payout.status', 'pending');
        $payout = FarmerPayout::where('order_id', $order->id)->first();
        // 290 × ₹20 − (₹900 truck + crates + handling)
        $this->assertSame(5800.0 - 900 - 90 - 30, (float) $payout->net_amount);

        // O2: operations pays the batch (simulated rail).
        $this->as('ops@khetsetu.test');
        $this->getJson('/api/v1/ops/settlements')->assertOk()->assertJsonPath('data.ready.count', 2); // Vijay's seeded payout + this one
        $this->postJson('/api/v1/ops/payout-batches', ['payout_ids' => [$payout->id]])->assertCreated()->assertJsonPath('data.count', 1);
        $this->assertSame('paid', $payout->fresh()->status);
        $this->assertStringStartsWith('SIM', $payout->fresh()->utr);

        // Ramesh sees the money in the app.
        Sanctum::actingAs(User::where('phone', '+919822041870')->first());
        $this->getJson("/api/v1/farmer/orders/{$order->order_number}/payout")->assertOk()->assertJsonPath('data.amount', 4780)->assertJsonPath('data.status', 'paid');
    }

    public function test_buyer_can_accept_a_farmer_counter_offer(): void
    {
        $farmer = User::where('phone', '+919822041870')->first();
        $match = SupplyMatch::whereHas('demand', fn ($q) => $q->where('reference', 'REQ-0151'))->firstOrFail();
        Sanctum::actingAs($farmer);
        $this->postJson("/api/v1/farmer/offers/{$match->id}/counter", ['price_per_kg' => 19.25, 'quantity_kg' => 250])->assertCreated();

        $this->as('kitchen@panchavati.test');
        $this->getJson('/api/v1/buyer/demands/REQ-0151')->assertOk()->assertJsonPath('data.matches.0.counter.price_per_kg', 19.25);
        $this->postJson("/api/v1/buyer/demands/REQ-0151/matches/{$match->id}/accept-counter")->assertOk();

        $order = Order::where('match_id', $match->id)->firstOrFail();
        $this->assertSame('19.25', $order->unit_price);
        $this->assertSame('250.00', $order->total_quantity);
    }

    public function test_fpo_logs_a_forecast_for_a_member(): void
    {
        $this->as('sachin@nashikagro.test');
        $members = $this->getJson('/api/v1/fpo/members')->assertOk()->json('data');
        $sunita = collect($members)->firstWhere('name', 'Sunita Gaikwad');

        $this->postJson("/api/v1/fpo/members/{$sunita['id']}/forecasts", [
            'farm_id' => $sunita['farms'][0]['id'], 'crop_id' => $sunita['farms'][0]['crops'][0]['id'],
            'expected_quantity' => 500, 'expected_harvest_date' => now()->addDays(10)->toDateString(), 'estimated_quality' => 'A',
        ])->assertCreated();

        $this->getJson('/api/v1/fpo/overview')->assertOk()->assertJsonPath('data.stats.members', 3);
        $this->postJson('/api/v1/fpo/members/'.FarmerProfile::where('farmer_code', 'KS-PDH-0415')->value('id').'/forecasts', [])->assertNotFound(); // not a member
    }

    public function test_operations_board_and_auto_pooling(): void
    {
        $this->as('ops@khetsetu.test');
        $board = $this->getJson('/api/v1/ops/board')->assertOk()->json('data.columns');
        $this->assertSame(['open', 'matching', 'pooled', 'scheduled'], array_column($board, 'key'));
        $this->assertSame('SHP-0152', $board[2]['cards'][0]['number']);
        $this->postJson('/api/v1/ops/auto-pool')->assertOk();
    }
}
