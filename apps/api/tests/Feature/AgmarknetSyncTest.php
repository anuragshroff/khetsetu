<?php

namespace Tests\Feature;

use App\Models\Crop;
use App\Models\Market;
use App\Models\MarketPrice;
use App\Models\PriceSource;
use App\Models\User;
use Database\Seeders\CatalogueSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** agmarknet:sync pulls data.gov.in mandi prices into market_prices for mapped crops and markets. */
class AgmarknetSyncTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CatalogueSeeder::class);
        $this->travelTo(now()->setDate(2026, 12, 18)->setTime(12, 0));
        config(['khetsetu.agmarknet.key' => 'test-key', 'khetsetu.agmarknet.states' => ['Maharashtra']]);
    }

    /** @param  list<array<string, mixed>>  $onion */
    private function fakeFeed(array $onion): void
    {
        Http::fake(function (Request $req) use ($onion) {
            $records = ($req->data()['filters[commodity]'] ?? null) === 'Onion' ? $onion : [];

            return Http::response(['total' => count($records), 'count' => count($records), 'records' => $records]);
        });
    }

    private function row(string $market, string $commodity, string $variety, $min, $max, $modal, string $date = '18/12/2026'): array
    {
        return ['state' => 'Maharashtra', 'district' => 'Nashik', 'market' => $market, 'commodity' => $commodity, 'variety' => $variety, 'grade' => 'FAQ', 'arrival_date' => $date, 'min_price' => $min, 'max_price' => $max, 'modal_price' => $modal];
    }

    public function test_sync_stores_mapped_prices_and_reports_the_rest(): void
    {
        $this->fakeFeed([
            $this->row('Lasalgaon ', 'Onion', 'Red', 1200, 1900, 1600),
            $this->row('Lasalgaon(Niphad)', 'Onion', 'Local', 1100, 2000, 1700), // same mandi + day: the higher modal wins
            $this->row('Pune', 'Onion', 'Red', 1400, 2300, 1900),
            $this->row('Rahata', 'Onion', 'Local', 500, 2200, 1350),             // not mapped
            $this->row('Pune', 'Onion Green', 'Other', 14, 15, 15),              // a different commodity
            $this->row('Nashik', 'Onion', 'Red', 2000, 1000, 1500),              // min > max
        ]);

        $this->artisan('agmarknet:sync')->expectsOutputToContain('2 prices stored from 5 matching feed rows (1 invalid)')->assertSuccessful();

        $onion = Crop::where('code', 'ONI')->value('id');
        $lasalgaon = MarketPrice::where('crop_id', $onion)->where('market_id', Market::where('name', 'Lasalgaon')->value('id'))->sole();
        $this->assertSame(1700.0, (float) $lasalgaon->modal_price);
        $this->assertSame('2026-12-18', $lasalgaon->observed_at->toDateString());
        $this->assertSame('unverified', $lasalgaon->quality_status);
        $this->assertSame(1900.0, (float) MarketPrice::where('market_id', Market::where('name', 'Pune · Gultekdi')->value('id'))->value('modal_price'));
        $this->assertSame(2, MarketPrice::count());

        $source = PriceSource::where('source_type', 'agmarknet')->sole();
        $this->assertNotNull($source->last_synced_at);
        $this->assertNull($source->last_error);
        $import = $source->imports()->sole();
        $this->assertSame('completed', $import->status);
        $this->assertSame(['Rahata (Nashik)'], $import->errors['unmapped_markets']);

        // Running again the same day updates in place.
        $this->artisan('agmarknet:sync')->assertSuccessful();
        $this->assertSame(2, MarketPrice::count());

        // The synced price feeds the farmer's net price list.
        $user = User::factory()->create();
        $this->actingAs($user)->getJson('/api/v1/market-prices?crop=ONI')->assertOk();
    }

    public function test_paging_follows_the_total(): void
    {
        config(['khetsetu.agmarknet.page_size' => 1]);
        $rows = [$this->row('Lasalgaon', 'Onion', 'Red', 1, 2, 2), $this->row('Pune', 'Onion', 'Red', 1, 3, 3)];
        Http::fake(function (Request $req) use ($rows) {
            $records = ($req->data()['filters[commodity]'] ?? null) === 'Onion' ? array_slice($rows, (int) $req->data()['offset'], 1) : [];

            return Http::response(['total' => count($rows), 'records' => $records]);
        });

        $this->artisan('agmarknet:sync')->assertSuccessful();
        $this->assertSame(2, MarketPrice::count());
    }

    public function test_missing_key_or_failed_request_is_recorded_on_the_source(): void
    {
        config(['khetsetu.agmarknet.key' => null]);
        Http::preventStrayRequests();
        $this->artisan('agmarknet:sync')->expectsOutputToContain('DATA_GOV_IN_KEY is not set')->assertFailed();

        config(['khetsetu.agmarknet.key' => 'bad']);
        Http::fake(['*' => Http::response(['message' => 'Invalid API key'], 403)]);
        $this->artisan('agmarknet:sync')->assertFailed();

        $source = PriceSource::where('source_type', 'agmarknet')->sole();
        $this->assertStringContainsString('Invalid API key', $source->last_error);
        $this->assertSame(['failed', 'failed'], $source->imports()->pluck('status')->all());
        $this->assertSame(0, MarketPrice::count());
    }

    public function test_admin_can_sync_now(): void
    {
        $admin = User::factory()->create(['email' => 'admin@khetsetu.test']);
        $admin->roles()->create(['role' => 'admin']);
        $this->fakeFeed([$this->row('Nashik', 'Onion', 'Red', 1500, 1850, 1650)]);
        $source = PriceSource::where('source_type', 'agmarknet')->sole();

        $this->actingAs($admin)->post("/admin/price-sources/{$source->id}/sync")->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame(1, MarketPrice::count());

        $manual = PriceSource::where('source_type', 'manual')->sole();
        $this->post("/admin/price-sources/{$manual->id}/sync")->assertStatus(422);

        config(['khetsetu.agmarknet.key' => null]);
        $this->post("/admin/price-sources/{$source->id}/sync")->assertSessionHasErrors('sync');
    }
}
