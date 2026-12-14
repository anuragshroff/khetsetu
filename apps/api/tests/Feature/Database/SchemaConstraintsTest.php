<?php

namespace Tests\Feature\Database;

use App\Models\BuyerDemand;
use App\Models\BuyerProfile;
use App\Models\FarmerPayout;
use App\Models\Order;
use App\Models\Payment;
use App\Models\ProduceLot;
use App\Models\Shipment;
use App\Models\SupplyMatch;
use App\Models\TransportProvider;
use Illuminate\Support\Facades\DB;
use Tests\PostgresTestCase;

/** PRD §12.4 critical constraints, enforced by PostgreSQL itself. */
class SchemaConstraintsTest extends PostgresTestCase
{
    public function test_postgis_and_all_domain_tables_exist(): void
    {
        $this->assertNotNull(DB::selectOne("select extversion from pg_extension where extname = 'postgis'"));
        foreach (['organizations', 'collection_hubs', 'crops', 'farms', 'farm_crops', 'harvest_forecasts', 'produce_lots', 'buyer_demands', 'matches', 'match_responses', 'agreements', 'orders', 'shipments', 'transport_quotes', 'shipment_events', 'farmer_payouts', 'disputes', 'notifications', 'idempotency_keys', 'system_settings', 'audit_logs'] as $table) {
            $this->assertTrue(DB::getSchemaBuilder()->hasTable($table), "missing {$table}");
        }
    }

    public function test_produce_cannot_be_oversold(): void
    {
        $lot = ProduceLot::where('status', 'available')->firstOrFail(); // 300 kg

        $this->assertRejected(fn () => $lot->update(['reserved_quantity' => 200, 'sold_quantity' => 150]), '23514', 'produce_lots_quantities_check');
        $lot->refresh()->update(['reserved_quantity' => 300]); // exactly full is fine
        $this->assertSame('300.00', $lot->fresh()->reserved_quantity);
    }

    public function test_quantities_and_prices_must_be_positive(): void
    {
        $order = Order::firstOrFail();
        $this->assertRejected(fn () => $order->update(['total_quantity' => 0]), '23514', 'orders_positive_check');
        $this->assertRejected(fn () => $order->refresh()->update(['unit_price' => -1]), '23514', 'orders_positive_check');

        $demand = BuyerDemand::where('reference', 'REQ-0142')->firstOrFail();
        $this->assertRejected(fn () => $demand->update(['fulfilled_quantity' => 1200]), '23514', 'buyer_demands_quantities_check');
    }

    public function test_status_values_are_restricted(): void
    {
        $this->assertRejected(fn () => Order::firstOrFail()->update(['status' => 'shipped-ish']), '23514', 'orders_status_check');
    }

    public function test_a_match_comes_from_exactly_one_lot_or_forecast(): void
    {
        $m = SupplyMatch::whereNotNull('produce_lot_id')->firstOrFail();
        $forecastId = DB::table('harvest_forecasts')->value('id');

        // Both a lot and a forecast: violates the source rule (Postgres may report either matches_* check first).
        $this->assertRejected(fn () => $m->update(['harvest_forecast_id' => $forecastId, 'provisional' => true]), '23514', 'matches_source_check');
        $this->assertRejected(fn () => $m->refresh()->update(['provisional' => true]), '23514', 'matches_provisional_check');
    }

    public function test_a_paid_payout_needs_a_bank_reference(): void
    {
        $payout = FarmerPayout::firstOrFail();
        $this->assertRejected(fn () => $payout->update(['utr' => null]), '23514', 'farmer_payouts_paid_has_utr_check');
        $this->assertRejected(fn () => $payout->refresh()->update(['net_amount' => $payout->gross_amount + 1]), '23514', 'farmer_payouts_amounts_check');
    }

    public function test_duplicate_payment_callbacks_and_payouts_are_rejected(): void
    {
        $order = Order::firstOrFail();
        Payment::create(['order_id' => $order->id, 'amount' => 100, 'payment_reference' => 'pay_123', 'status' => 'captured']);
        $this->assertRejected(fn () => Payment::create(['order_id' => $order->id, 'amount' => 100, 'payment_reference' => 'pay_123']), '23505');

        $this->assertRejected(fn () => FarmerPayout::create([
            'order_id' => $order->id, 'farmer_id' => $order->farmer_id, 'gross_amount' => 1, 'net_amount' => 1, 'deductions' => [],
        ]), '23505', 'farmer_payouts_order_id_unique');
    }

    public function test_shipments_respect_vehicle_capacity_and_one_accepted_quote(): void
    {
        $shipment = Shipment::firstOrFail(); // 1,000 kg on a 1,500 kg truck
        $this->assertRejected(fn () => $shipment->update(['total_quantity' => 1600]), '23514', 'shipments_capacity_check');

        $other = TransportProvider::create(['name' => 'Second carrier']);
        $this->assertRejected(fn () => $shipment->quotes()->create(['transport_provider_id' => $other->id, 'amount' => 1100, 'status' => 'accepted']), '23505', 'transport_quotes_one_accepted');
    }

    public function test_a_buyer_has_one_default_delivery_location(): void
    {
        $buyer = BuyerProfile::where('business_name', 'FreshMart Foods')->firstOrFail();
        $this->assertRejected(fn () => $buyer->deliveryLocations()->create(['label' => 'Second DC', 'address' => 'Pune', 'is_default' => true]), '23505', 'buyer_delivery_locations_one_default');
        $buyer->deliveryLocations()->create(['label' => 'Second DC', 'address' => 'Pune', 'is_default' => false]);
        $this->assertSame(2, $buyer->deliveryLocations()->count());
    }

    public function test_radius_search_finds_nearby_farms(): void
    {
        // PRD §14.6: farms within 25 km of Sinnar hub (Ramesh, Sunita, Vijay) but not Pandharpur.
        $rows = DB::select(
            'SELECT f.name FROM farms f, collection_hubs h
             WHERE h.name = ? AND ST_DWithin(f.location, h.location, ?) ORDER BY ST_Distance(f.location, h.location)',
            ['Sinnar collection hub', 25_000],
        );
        $names = array_column($rows, 'name');

        $this->assertContains('Main farm · Gat 214', $names);
        $this->assertNotContains('Pandharpur plot', $names);
    }
}
