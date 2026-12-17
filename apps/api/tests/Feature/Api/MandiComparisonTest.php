<?php

namespace Tests\Feature\Api;

use App\Domain\Pricing\MandiComparison;
use App\Models\Order;
use App\Models\User;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** "Locked vs mandi": the farmer's net take-home against the best mandi net today, and the buyer's landed cost against the mandi. */
class MandiComparisonTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        User::create(['name' => 'Admin', 'email' => 'admin@khetsetu.test', 'password' => 'x'])->roles()->create(['role' => 'admin']);
        $this->seed([CatalogueSeeder::class, DemoSeeder::class]);
    }

    public function test_farmer_order_shows_the_locked_price_against_the_best_mandi(): void
    {
        Sanctum::actingAs(User::where('phone', '+919822041871')->firstOrFail()); // Sunita, ORD-0146 onion at ₹18

        $cmp = $this->getJson('/api/v1/farmer/orders/ORD-0146')->assertOk()->json('data.vs_mandi');

        $this->assertSame(18.0, (float) $cmp['locked_price']);
        $this->assertSame(700.0, (float) $cmp['kg']);
        $this->assertFalse($cmp['final']);
        // Both sides are net of costs; the gain is exactly the per-kg difference times the kg.
        $this->assertEqualsWithDelta(($cmp['net_per_kg'] - $cmp['mandi_net_per_kg']) * $cmp['kg'], $cmp['gain'], 4);
        $this->assertGreaterThan(0, $cmp['gain']);
        $this->assertNotEmpty($cmp['market']);

        $listed = collect($this->getJson('/api/v1/farmer/orders')->assertOk()->json('data'))->firstWhere('number', 'ORD-0146');
        $this->assertSame($cmp['gain'], $listed['vs_mandi']['gain']);
    }

    public function test_paid_orders_compare_the_settled_amount(): void
    {
        Sanctum::actingAs(User::where('phone', '+919822041870')->firstOrFail()); // Ramesh, ORD-0142 paid

        $payout = $this->getJson('/api/v1/farmer/orders/ORD-0142/payout')->assertOk()->json('data');

        $this->assertTrue($payout['vs_mandi']['final']);
        $this->assertEqualsWithDelta($payout['amount'] / $payout['weighed_kg'], $payout['vs_mandi']['net_per_kg'], 0.01);

        $home = $this->getJson('/api/v1/farmer/dashboard')->assertOk()->json('data.vs_mandi');
        $this->assertSame(1, $home['orders']);
        $this->assertSame($payout['vs_mandi']['gain'], $home['gain']);
    }

    public function test_a_losing_lock_is_reported_as_negative_not_hidden(): void
    {
        $order = Order::where('order_number', 'ORD-0146')->firstOrFail();
        $order->match->update(['estimated_net_price' => 10.00]); // far below any mandi

        $cmp = app(MandiComparison::class)->forOrder($order->fresh());

        $this->assertLessThan(0, $cmp['gain']);
    }

    public function test_no_mandi_price_means_no_comparison(): void
    {
        \DB::table('market_prices')->delete();

        $this->assertNull(app(MandiComparison::class)->forOrder(Order::where('order_number', 'ORD-0146')->firstOrFail()));
        Sanctum::actingAs(User::where('phone', '+919822041870')->firstOrFail());
        $this->getJson('/api/v1/farmer/dashboard')->assertOk()->assertJsonPath('data.vs_mandi', null);
    }

    public function test_buyer_dashboard_shows_landed_cost_against_the_mandi(): void
    {
        Sanctum::actingAs(User::where('email', 'procurement@freshmart.test')->firstOrFail());

        $stats = $this->getJson('/api/v1/buyer/dashboard')->assertOk()->json('data.stats');
        $cmp = $stats['vs_mandi'];

        $this->assertSame($stats['avg_landed_per_kg'], $cmp['landed_per_kg']);
        $this->assertGreaterThan($cmp['landed_per_kg'], $cmp['mandi_per_kg']);
        $this->assertSame((int) round((1 - $cmp['landed_per_kg'] / $cmp['mandi_per_kg']) * 100), $cmp['percent_below']);
        $this->assertGreaterThan(0, $cmp['saved']);
    }
}
