<?php

namespace Database\Seeders;

use App\Domain\Matching\DemandMatcher;
use App\Domain\Pricing\NetReturnCalculator;
use App\Http\Presenters\FarmerPresenter;
use App\Models\Agreement;
use App\Models\BuyerDemand;
use App\Models\BuyerProfile;
use App\Models\CollectionHub;
use App\Models\Crop;
use App\Models\FarmerProfile;
use App\Models\Market;
use App\Models\Order;
use App\Models\Organization;
use App\Models\PayoutBatch;
use App\Models\PriceSource;
use App\Models\Shipment;
use App\Models\SupplyMatch;
use App\Models\TransportProvider;
use App\Models\User;
use App\Notifications\FarmerAlert;
use App\Support\Database\Schema as KS;
use App\Support\Geo;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * LOCAL ONLY. Recreates the scenario drawn in khetsetu.figcraft so every screen has matching rows:
 * Ramesh, Sunita and Vijay pool 1,000 kg of tomato for FreshMart (REQ-0142 → AGR-0142 → ORD-0142…),
 * share one Sahyadri Logistics truck from Sinnar hub, and Ramesh is paid ₹5,292 (F5/F6).
 */
class DemoSeeder extends Seeder
{
    private Crop $tomato;

    private Crop $onion;

    public function run(): void
    {
        $this->tomato = Crop::where('code', 'TOM')->firstOrFail();
        $this->onion = Crop::where('code', 'ONI')->firstOrFail();

        DB::transaction(function () {
            $fpo = Organization::updateOrCreate(['name' => 'Nashik Agro FPO'], ['type' => 'fpo', 'district' => 'Nashik', 'state' => 'Maharashtra', 'verification_status' => 'approved', 'subscription_plan' => 'starter']);
            $hub = CollectionHub::updateOrCreate(['name' => 'Sinnar collection hub'], ['organization_id' => $fpo->id, 'village' => 'Sinnar', 'district' => 'Nashik', 'state' => 'Maharashtra', 'daily_capacity_kg' => 20000, 'has_weighbridge' => true]);
            $this->point('collection_hubs', $hub->id, 19.8467, 73.9976);

            // Field officer shown on F12 "Need help? Call your field officer"
            // Portal sign-ins below all use the password "password" (local seed only).
            $officer = User::updateOrCreate(['phone' => '+919822011223'], ['name' => 'Sachin More', 'email' => 'sachin@nashikagro.test', 'password' => 'password', 'email_verified_at' => now(), 'phone_verified_at' => Carbon::parse('2026-12-01'), 'preferred_language' => 'mr']);
            $officer->roles()->firstOrCreate(['role' => 'fpo_admin'], ['organization_id' => $fpo->id]);
            $fpo->members()->updateOrCreate(['user_id' => $officer->id], ['role' => 'staff']);

            // Farmers (F1, F10, F11)
            $ramesh = $this->farmer('+919822041870', 'Ramesh Patil', 'KS-NSK-0412', $fpo, $hub, [
                ['Main farm · Gat 214', '214', 3.5, 19.8457, 73.9988, ['TOM', 'ONI']],
                ['Canal field · Gat 219', '219', 1.2, 19.8501, 74.0032, ['GRA']],
            ], verified: true);
            $sunita = $this->farmer('+919822041871', 'Sunita Gaikwad', 'KS-NSK-0413', $fpo, $hub, [['Home plot', '88', 2.0, 19.8390, 73.9901, ['TOM', 'ONI']]], verified: true);
            $vijay = $this->farmer('+919822041872', 'Vijay Shinde', 'KS-NSK-0414', $fpo, $hub, [['Well field', '131', 1.8, 19.8602, 74.0105, ['TOM', 'ONI']]], verified: true);
            $this->farmer('+919822041873', 'Ganesh Kale', 'KS-PDH-0415', null, null, [['Pandharpur plot', '12', 2.0, 17.6599, 75.3299, ['TOM', 'ONI']]], verified: false);

            // Buyers (B1, W4)
            [$freshmart, $freshmartDc] = $this->buyer('procurement@freshmart.test', 'FreshMart Foods', 'retailer', 'FreshMart DC, Pune', 18.5590, 73.7868, verified: true);
            [$reliance] = $this->buyer('buying@reliancefresh.test', 'Reliance Fresh', 'retailer', 'Reliance Fresh DC, Nashik', 20.0059, 73.7900, verified: true);
            [$panchavati] = $this->buyer('kitchen@panchavati.test', 'Hotel Panchavati', 'restaurant', 'Hotel Panchavati, Nashik', 19.9993, 73.7760, verified: false);

            // Requirements (B1 table)
            $req0142 = $this->demand('REQ-0142', $freshmart, $freshmartDc->id, 'TOM', 1000, 1000, 'A', 22.00, '2027-01-18', 'fulfilled', 18.5590, 73.7868);
            $this->demand('REQ-0145', $reliance, null, 'ONI', 5000, 3200, '45 mm+', 18.00, '2027-01-25', 'partially_fulfilled', 20.0059, 73.7900);
            $this->demand('REQ-0147', $freshmart, $freshmartDc->id, 'POT', 8000, 6400, 'B', 16.00, '2027-02-02', 'matching', 18.5590, 73.7868);
            $this->demand('REQ-0139', $freshmart, $freshmartDc->id, 'CHI', 600, 600, 'A', 40.00, '2027-01-15', 'fulfilled', 18.5590, 73.7868);
            $this->demand('REQ-0150', $freshmart, $freshmartDc->id, 'CAU', 2000, 0, 'A', null, '2027-02-10', 'draft', 18.5590, 73.7868);
            $req0151 = $this->demand('REQ-0151', $panchavati, null, 'TOM', 300, 0, 'A', 18.50, '2027-01-17', 'published', 19.9993, 73.7760);

            // Ramesh's onion forecast → provisional match with Reliance (F7 "Provisional")
            $onionForecast = $ramesh->harvestForecasts()->updateOrCreate(['crop_id' => $this->onion->id, 'expected_harvest_date' => '2027-01-25'], [
                'farm_id' => $ramesh->farms()->first()->id, 'collection_hub_id' => $hub->id, 'variety' => 'Red',
                'expected_quantity' => 600, 'estimated_quality' => 'A', 'status' => 'forecasted',
            ]);
            $relianceMatch = $this->match(BuyerDemand::where('reference', 'REQ-0145')->first(), $ramesh, null, $onionForecast->id, 600, 16.00, [
                ['label' => 'Transport (shared truck)', 'amount' => 720], ['label' => 'Packaging (30 bags)', 'amount' => 180], ['label' => 'Handling & loading', 'amount' => 60],
            ], 71.40, 'suggested', now()->addDays(3));

            // The pooled tomato order: one agreement, three farmer orders, one shared truck.
            $agreement = Agreement::updateOrCreate(['reference' => 'AGR-0142'], [
                'buyer_id' => $freshmart->id, 'buyer_demand_id' => $req0142->id, 'unit_price' => 19.50, 'total_quantity' => 1000,
                'terms' => ['grade' => 'A', 'payment' => 'T+1 after delivery', 'allocation' => 'weight', 'rejection' => 'Below grade at weighing is returned at hub'],
                'status' => 'signed', 'signed_at' => '2027-01-12 10:00:00',
            ]);
            $agreement->parties()->updateOrCreate(['user_id' => $freshmart->user_id], ['role' => 'buyer', 'signed_at' => '2027-01-12 10:00:00', 'signature_method' => 'click']);

            // Truck ₹1,200 split by weight (§15.4): 300 kg → 30%, 400 kg → 40%.
            $costs = fn (int $transport) => [
                ['label' => 'Transport (your '.round($transport / 1200 * 100).'% share)', 'amount' => $transport], ['label' => 'Packaging (15 crates)', 'amount' => 90], ['label' => 'Handling & loading', 'amount' => 30],
            ];
            $members = [
                ['ORD-0142', $ramesh, 300, 296, $costs(360)],
                ['ORD-0143', $sunita, 400, 400, $costs(480)],
                ['ORD-0144', $vijay, 300, 304, $costs(360)],
            ];

            $dispatcher = User::updateOrCreate(['email' => 'dispatch@sahyadri.test'], ['name' => 'Santosh Kale', 'phone' => '+919822041187', 'password' => 'password', 'email_verified_at' => now()]);
            $dispatcher->roles()->firstOrCreate(['role' => 'logistics']);
            $provider = TransportProvider::updateOrCreate(['name' => 'Sahyadri Logistics'], ['user_id' => $dispatcher->id, 'phone' => '+919822099000', 'verification_status' => 'approved', 'reliability_score' => 92]);
            $provider->vehicles()->updateOrCreate(['registration_number' => 'MH15 AB 4421'], ['type' => 'lcv', 'capacity_kg' => 1500]);
            $provider->vehicles()->updateOrCreate(['registration_number' => 'MH15 JC 7310'], ['type' => 'truck', 'capacity_kg' => 3000]);
            $movers = TransportProvider::updateOrCreate(['name' => 'Nashik Agro Movers'], ['phone' => '+919822099111', 'verification_status' => 'approved', 'reliability_score' => 86]);
            $moversVan = $movers->vehicles()->updateOrCreate(['registration_number' => 'MH15 HK 2210'], ['type' => 'pickup', 'capacity_kg' => 1700]);

            $ops = User::updateOrCreate(['email' => 'ops@khetsetu.test'], ['name' => 'Meera Kulkarni', 'password' => 'password', 'email_verified_at' => now()]);
            $ops->roles()->firstOrCreate(['role' => 'operations']);
            $vehicle = $provider->vehicles()->updateOrCreate(['registration_number' => 'MH15 GT 4521'], ['type' => 'lcv', 'capacity_kg' => 1500]);

            $shipment = Shipment::updateOrCreate(['shipment_number' => 'SHP-0142'], [
                'origin_hub_id' => $hub->id, 'delivery_location_id' => $freshmartDc->id, 'total_quantity' => 1000, 'vehicle_capacity' => 1500,
                'transport_provider_id' => $provider->id, 'vehicle_id' => $vehicle->id, 'transport_cost' => 1200, 'allocation_method' => 'weight',
                'distance_km' => 212, 'pickup_date' => '2027-01-16 07:00:00', 'expected_delivery' => '2027-01-16 12:30:00', 'delivered_at' => '2027-01-16 12:24:00', 'status' => 'delivered',
            ]);
            $this->point('shipments', $shipment->id, 19.8467, 73.9976, 'origin_location');
            $this->point('shipments', $shipment->id, 18.5590, 73.7868, 'destination_location');
            $shipment->quotes()->updateOrCreate(['transport_provider_id' => $provider->id], ['vehicle_id' => $vehicle->id, 'amount' => 1200, 'pickup_at' => '2027-01-16 07:00:00', 'valid_until' => '2027-01-14 18:00:00', 'status' => 'accepted']);

            $batch = PayoutBatch::updateOrCreate(['reference' => 'PB-2027-0118'], ['created_by' => User::whereHas('roles', fn ($q) => $q->where('role', 'admin'))->value('id'), 'status' => 'completed', 'processed_at' => '2027-01-18 16:12:00']);
            $calc = new NetReturnCalculator;

            foreach ($members as [$number, $farmer, $planned, $weighed, $lineCosts]) {
                $lot = $farmer->produceLots()->updateOrCreate(['crop_id' => $this->tomato->id, 'available_from' => '2027-01-16'], [
                    'farm_id' => $farmer->farms()->first()->id, 'collection_hub_id' => $hub->id,
                    'available_quantity' => max($planned, $weighed), 'sold_quantity' => $weighed, 'quality_grade' => 'A', 'status' => 'sold',
                ]);
                $match = $this->match($req0142, $farmer, $lot->id, null, $planned, 19.50, $lineCosts, 88.00, 'converted');
                $estimate = $calc->calculate($planned, '19.50', array_column($lineCosts, 'amount', 'label'));

                $order = Order::updateOrCreate(['order_number' => $number], [
                    'buyer_id' => $freshmart->id, 'farmer_id' => $farmer->id, 'crop_id' => $this->tomato->id, 'match_id' => $match->id,
                    'agreement_id' => $agreement->id, 'collection_hub_id' => $hub->id, 'total_quantity' => $planned, 'accepted_quantity' => $weighed, 'rejected_quantity' => 0,
                    'unit_price' => 19.50, 'gross_amount' => $estimate['gross_revenue'], 'estimated_costs' => $estimate['total_costs'], 'quality_grade' => 'A',
                    'payment_terms' => 'T+1 after delivery', 'status' => 'completed',
                    'confirmed_at' => '2027-01-12 10:05:00', 'picked_up_at' => '2027-01-16 06:40:00', 'delivered_at' => '2027-01-16 12:24:00', 'completed_at' => '2027-01-18 16:12:00',
                ]);
                $order->items()->updateOrCreate(['produce_lot_id' => $lot->id], ['quantity' => $planned, 'unit_price' => 19.50, 'subtotal' => $estimate['gross_revenue']]);
                foreach ([[null, 'confirmed', '2027-01-12 10:05'], ['confirmed', 'picked_up', '2027-01-16 06:40'], ['picked_up', 'in_transit', '2027-01-16 07:05'], ['in_transit', 'delivered', '2027-01-16 12:24'], ['delivered', 'completed', '2027-01-18 16:12']] as [$from, $to, $at]) {
                    $order->history()->firstOrCreate(['to_status' => $to], ['from_status' => $from, 'created_at' => $at]);
                }
                $agreement->parties()->updateOrCreate(['user_id' => $farmer->user_id], ['role' => 'farmer', 'order_id' => $order->id, 'quantity' => $planned, 'signed_at' => '2027-01-12 11:30:00', 'signature_method' => 'otp']);
                $shipment->members()->updateOrCreate(['order_id' => $order->id], ['farmer_id' => $farmer->id, 'allocated_quantity' => $planned, 'allocated_cost' => $lineCosts[0]['amount'], 'approval_status' => 'approved', 'responded_at' => '2027-01-14 09:00:00']);

                $final = $calc->calculate($weighed, '19.50', array_column($lineCosts, 'amount', 'label'));
                $order->update(['final_amount' => $final['estimated_net_return']]);
                // Vijay's payout is still waiting for the next batch (O2 "Ready to pay").
                $ready = $number === 'ORD-0144';
                $order->payout()->updateOrCreate([], [
                    'farmer_id' => $farmer->id, 'payout_batch_id' => $ready ? null : $batch->id, 'gross_amount' => $final['gross_revenue'],
                    'deductions' => $lineCosts, 'net_amount' => $final['estimated_net_return'], 'account_last4' => $farmer->account_last4, 'ifsc' => $farmer->ifsc,
                    'utr' => $ready ? null : ($number === 'ORD-0142' ? '402911857731' : '4029118577'.substr($number, -2)),
                    'receipt_number' => $ready ? null : 'KS-RCPT-'.substr($number, 4).'-'.$this->initials($farmer),
                    'status' => $ready ? 'pending' : 'paid', 'paid_at' => $ready ? null : '2027-01-18 16:12:00',
                ]);
                // FreshMart's escrow deposit for this order (released to the farmer on delivery).
                $order->payments()->updateOrCreate(['payment_reference' => 'pay_demo_'.substr($number, 4)], ['amount' => $final['gross_revenue'], 'payment_method' => 'upi', 'gateway' => 'escrow', 'status' => 'captured', 'paid_at' => '2027-01-12 10:30:00']);
            }
            $batch->update(['total_amount' => $batch->payouts()->sum('net_amount'), 'payout_count' => $batch->payouts()->count()]);

            foreach ([['assigned', '2027-01-14 18:00', 'Sahyadri Logistics accepted at ₹1,200'], ['weighed', '2027-01-16 06:40', 'Ramesh 296 kg · Sunita 400 kg · Vijay 304 kg'], ['departed', '2027-01-16 07:05', 'Left Sinnar hub'], ['delivered', '2027-01-16 12:24', 'Grade A confirmed at FreshMart DC']] as [$type, $at, $note]) {
                $shipment->events()->firstOrCreate(['type' => $type], ['note' => $note, 'occurred_at' => $at]);
            }

            // A second FreshMart pool, waiting for transport quotes (B4, L1, O1): Sunita and Vijay's onion.
            $req0152 = $this->demand('REQ-0152', $freshmart, $freshmartDc->id, 'ONI', 1500, 1240, '45 mm+', 18.00, '2027-01-27', 'partially_fulfilled', 18.5590, 73.7868);
            $agr0152 = Agreement::updateOrCreate(['reference' => 'AGR-0152'], [
                'buyer_id' => $freshmart->id, 'buyer_demand_id' => $req0152->id, 'unit_price' => 18.00, 'total_quantity' => 1240, 'status' => 'sent',
                'terms' => ['grade' => '45 mm+', 'payment' => 'T+1 after delivery', 'allocation' => 'weight', 'rejection' => 'Below grade at weighing is returned at the hub'],
            ]);
            $agr0152->parties()->updateOrCreate(['user_id' => $freshmart->user_id], ['role' => 'buyer', 'quantity' => 1240]);
            $shp0152 = Shipment::updateOrCreate(['shipment_number' => 'SHP-0152'], [
                'origin_hub_id' => $hub->id, 'delivery_location_id' => $freshmartDc->id, 'total_quantity' => 1240, 'allocation_method' => 'weight',
                'distance_km' => 212, 'pickup_date' => '2027-01-26 07:00:00', 'status' => 'quoting',
            ]);
            $this->point('shipments', $shp0152->id, 19.8467, 73.9976, 'origin_location');
            $this->point('shipments', $shp0152->id, 18.5590, 73.7868, 'destination_location');
            foreach ([['ORD-0146', $sunita, 700, 'approved'], ['ORD-0147', $vijay, 540, 'pending']] as [$number, $farmer, $kg, $approval]) {
                $lot = $farmer->produceLots()->updateOrCreate(['crop_id' => $this->onion->id, 'available_from' => '2027-01-24'], [
                    'farm_id' => $farmer->farms()->first()->id, 'collection_hub_id' => $hub->id, 'available_quantity' => $kg, 'reserved_quantity' => $kg, 'quality_grade' => 'A', 'asking_price' => 17.50, 'status' => 'fully_reserved',
                ]);
                $costs = DemandMatcher::costs($kg, 150);
                $match = $this->match($req0152, $farmer, $lot->id, null, $kg, 18.00, $costs, 82.50, 'accepted');
                $estimate = $calc->calculate($kg, '18.00', collect($costs)->mapWithKeys(fn ($c, $i) => [$c['label'].'#'.$i => $c['amount']])->all());
                $order = Order::updateOrCreate(['order_number' => $number], [
                    'buyer_id' => $freshmart->id, 'farmer_id' => $farmer->id, 'crop_id' => $this->onion->id, 'match_id' => $match->id, 'agreement_id' => $agr0152->id,
                    'collection_hub_id' => $hub->id, 'total_quantity' => $kg, 'unit_price' => 18.00, 'gross_amount' => $estimate['gross_revenue'], 'estimated_costs' => $estimate['total_costs'],
                    'quality_grade' => '45 mm+', 'payment_terms' => 'T+1 after delivery', 'status' => 'confirmed', 'confirmed_at' => '2027-01-20 11:00:00',
                ]);
                $order->items()->updateOrCreate(['produce_lot_id' => $lot->id], ['quantity' => $kg, 'unit_price' => 18.00, 'subtotal' => $estimate['gross_revenue']]);
                $order->history()->firstOrCreate(['to_status' => 'confirmed'], ['from_status' => 'pending_confirmation', 'created_at' => '2027-01-20 11:00']);
                $agr0152->parties()->updateOrCreate(['user_id' => $farmer->user_id], ['role' => 'farmer', 'order_id' => $order->id, 'quantity' => $kg, 'signed_at' => '2027-01-19 18:00:00', 'signature_method' => 'otp']);
                $shp0152->members()->updateOrCreate(['order_id' => $order->id], ['farmer_id' => $farmer->id, 'allocated_quantity' => $kg, 'approval_status' => $approval, 'responded_at' => $approval === 'approved' ? '2027-01-20 12:00:00' : null]);
            }
            $shp0152->quotes()->updateOrCreate(['transport_provider_id' => $movers->id], ['vehicle_id' => $moversVan->id, 'amount' => 2600, 'pickup_at' => '2027-01-26 07:00:00', 'valid_until' => '2027-01-24 18:00:00', 'notes' => 'Covered pickup, tarpaulin included', 'status' => 'submitted']);

            // Hotel Panchavati's offer to Ramesh (F7 third card)
            $rameshTomatoLot = $ramesh->produceLots()->updateOrCreate(['crop_id' => $this->tomato->id, 'available_from' => '2027-01-17'], [
                'farm_id' => $ramesh->farms()->first()->id, 'collection_hub_id' => $hub->id, 'available_quantity' => 300, 'quality_grade' => 'A', 'asking_price' => 19.00, 'status' => 'available',
            ]);
            $panchavatiMatch = $this->match($req0151, $ramesh, $rameshTomatoLot->id, null, 300, 18.50, [['label' => 'Transport (own trip)', 'amount' => 450], ['label' => 'Packaging (15 crates)', 'amount' => 90]], 64.20, 'suggested', now()->addHours(22));

            // Farm → buyer distance for every match (PostGIS).
            if (KS::isPostgres()) {
                DB::statement('UPDATE matches m SET distance_km = round((ST_Distance(f.location, d.delivery_location) / 1000)::numeric, 2)
                    FROM buyer_demands d, farms f
                    WHERE d.id = m.buyer_demand_id
                      AND f.id = COALESCE((SELECT farm_id FROM produce_lots WHERE id = m.produce_lot_id), (SELECT farm_id FROM harvest_forecasts WHERE id = m.harvest_forecast_id))
                      AND f.location IS NOT NULL');
            } else {
                foreach (SupplyMatch::with('produceLot', 'harvestForecast', 'demand')->get() as $m) {
                    $farmId = $m->produceLot?->farm_id ?? $m->harvestForecast?->farm_id;
                    $to = Geo::decode($m->demand?->delivery_location);
                    $km = $farmId && $to ? (Geo::distances('farms', [$farmId], $to[0], $to[1])[$farmId] ?? null) : null;
                    $m->forceFill(['distance_km' => $km])->save();
                }
            }

            // Mandi prices (F9, B12)
            $agmarknet = PriceSource::where('name', 'AGMARKNET')->firstOrFail();
            foreach ([['Pimpalgaon', 1650, 2100, 1820], ['Pune · Gultekdi', 2000, 2500, 2240], ['Lasalgaon', 1600, 2000, 1790]] as [$market, $min, $max, $modal]) {
                DB::table('market_prices')->updateOrInsert(
                    ['crop_id' => $this->tomato->id, 'market_id' => Market::where('name', $market)->value('id'), 'source_id' => $agmarknet->id, 'price_type' => 'modal', 'observed_at' => '2027-01-13 00:00:00'],
                    ['id' => (string) str()->uuid7(), 'minimum_price' => $min, 'maximum_price' => $max, 'modal_price' => $modal, 'unit' => 'quintal', 'currency' => 'INR', 'quality_status' => 'verified', 'fetched_at' => '2027-01-14 06:00:00', 'created_at' => now(), 'updated_at' => now()],
                );
            }

            // Onion: Lasalgaon and Pimpalgaon are the big Nashik onion mandis (₹/quintal, mid-January levels).
            foreach ([['Lasalgaon', 1450, 1750, 1580], ['Pimpalgaon', 1500, 1800, 1620], ['Nashik', 1500, 1850, 1650], ['Pune · Gultekdi', 1700, 2100, 1850]] as [$market, $min, $max, $modal]) {
                DB::table('market_prices')->updateOrInsert(
                    ['crop_id' => $this->onion->id, 'market_id' => Market::where('name', $market)->value('id'), 'source_id' => $agmarknet->id, 'price_type' => 'modal', 'observed_at' => '2027-01-13 00:00:00'],
                    ['id' => (string) str()->uuid7(), 'minimum_price' => $min, 'maximum_price' => $max, 'modal_price' => $modal, 'unit' => 'quintal', 'currency' => 'INR', 'quality_status' => 'verified', 'fetched_at' => '2027-01-14 06:00:00', 'created_at' => now(), 'updated_at' => now()],
                );
            }

            $ramesh->user->notificationPreference()->updateOrCreate([], ['sms' => true, 'whatsapp' => true, 'voice_call' => false, 'share_farm_location' => true]);

            // F13: Ramesh's notifications (recreated on every seed so the "10 min ago" times stay fresh).
            DB::table('notifications')->where('notifiable_type', User::class)->where('notifiable_id', $ramesh->user_id)->where('type', FarmerAlert::class)->delete();
            foreach ([
                ['rupee', 'New offer: Hotel Panchavati wants 300 kg tomato', '₹'.number_format((float) $panchavatiMatch->estimated_net_price, 2).' / kg after costs', '/offer/'.$panchavatiMatch->id, now()->subMinutes(10), false],
                ['rupee', 'Provisional offer: Reliance Fresh needs 600 kg onion', 'Based on your forecast for 25 Jan', '/offer/'.$relianceMatch->id, now()->subHour(), false],
                ['truck', 'Shared truck delivered to FreshMart DC, Pune', '1,000 kg with Sunita and Vijay · Grade A confirmed', '/truck/'.$shipment->id, now()->subDay(), true],
                ['check', '₹'.number_format((float) $ramesh->payouts()->sum('net_amount')).' paid to '.FarmerPresenter::bank($ramesh->ifsc, $ramesh->account_last4), 'Order ORD-0142 completed', '/order/ORD-0142/payment', now()->subDays(2), true],
                ['trend', 'Tomato modal ₹22.40 at Pune · Gultekdi', 'AGMARKNET, observed 13 Jan', '/prices', now()->subDays(3), true],
            ] as [$icon, $title, $body, $href, $at, $read]) {
                DB::table('notifications')->insert([
                    'id' => (string) str()->uuid(), 'type' => FarmerAlert::class, 'notifiable_type' => User::class, 'notifiable_id' => $ramesh->user_id,
                    'data' => json_encode(compact('icon', 'title', 'body', 'href')), 'read_at' => $read ? $at : null, 'created_at' => $at, 'updated_at' => $at,
                ]);
            }
        });
    }

    /** @param array<int, array{0: string, 1: string, 2: float, 3: float, 4: float, 5: array<int, string>}> $farms */
    private function farmer(string $phone, string $name, string $code, ?Organization $fpo, ?CollectionHub $hub, array $farms, bool $verified): FarmerProfile
    {
        $user = User::updateOrCreate(['phone' => $phone], ['name' => $name, 'phone_verified_at' => Carbon::parse('2026-12-01'), 'preferred_language' => 'mr']);
        $user->roles()->firstOrCreate(['role' => 'farmer']);
        if ($fpo) {
            $fpo->members()->firstOrCreate(['user_id' => $user->id]);
        }

        $profile = FarmerProfile::updateOrCreate(['user_id' => $user->id], [
            'farmer_code' => $code, 'organization_id' => $fpo?->id, 'collection_hub_id' => $hub?->id,
            'verification_status' => $verified ? 'approved' : 'pending',
            'village' => $farms[0][0] === 'Pandharpur plot' ? 'Pandharpur' : 'Sinnar', 'district' => $farms[0][0] === 'Pandharpur plot' ? 'Solapur' : 'Nashik', 'state' => 'Maharashtra',
            'account_holder' => $name, 'account_number' => '30182245'.substr($phone, -4), 'account_last4' => substr($phone, -4), 'ifsc' => 'SBIN0001234',
            'payout_verification_status' => $verified ? 'verified' : 'pending', 'reliability_score' => $verified ? 90 : null,
        ]);

        foreach ($farms as [$farmName, $gat, $acres, $lat, $lng, $cropCodes]) {
            $farm = $profile->farms()->updateOrCreate(['name' => $farmName], ['survey_number' => $gat, 'area' => $acres, 'latitude' => $lat, 'longitude' => $lng, 'village' => $profile->village, 'district' => $profile->district, 'state' => 'Maharashtra']);
            foreach ($cropCodes as $c) {
                $farm->crops()->firstOrCreate(['crop_id' => Crop::where('code', $c)->value('id')], ['sown_on' => '2026-10-12', 'season' => 'rabi']);
            }
        }

        return $profile;
    }

    private function buyer(string $email, string $business, string $type, string $dcLabel, float $lat, float $lng, bool $verified): array
    {
        $user = User::updateOrCreate(['email' => $email], ['name' => $business, 'password' => 'password', 'email_verified_at' => now()]);
        $user->roles()->firstOrCreate(['role' => 'buyer']);
        $profile = BuyerProfile::updateOrCreate(['user_id' => $user->id], ['business_name' => $business, 'business_type' => $type, 'verification_status' => $verified ? 'approved' : 'pending', 'gstin' => $verified ? '27AAACF'.random_int(1000, 9999).'Q1Z5' : null]);
        $dc = $profile->deliveryLocations()->updateOrCreate(['label' => $dcLabel], ['address' => $dcLabel, 'is_default' => true]);
        $this->point('buyer_profiles', $profile->id, $lat, $lng);
        $this->point('buyer_delivery_locations', $dc->id, $lat, $lng);

        return [$profile, $dc];
    }

    private function demand(string $ref, BuyerProfile $buyer, ?string $dcId, string $crop, int $qty, int $fulfilled, string $quality, ?float $maxPrice, string $date, string $status, float $lat, float $lng): BuyerDemand
    {
        $location = KS::isPostgres() ? DB::raw("ST_SetSRID(ST_MakePoint({$lng}, {$lat}), 4326)::geography") : "{$lat},{$lng}";

        return BuyerDemand::updateOrCreate(['reference' => $ref], [
            'buyer_id' => $buyer->id, 'crop_id' => Crop::where('code', $crop)->value('id'), 'delivery_location_id' => $dcId,
            'required_quantity' => $qty, 'fulfilled_quantity' => $fulfilled, 'minimum_quality' => $quality, 'maximum_price' => $maxPrice,
            'delivery_date' => $date, 'delivery_location' => $location, 'payment_terms' => 'T+1 after delivery', 'status' => $status, 'match_radius_km' => 250,
            'published_at' => $status === 'draft' ? null : '2027-01-05 09:00:00',
        ]);
    }

    private function match(BuyerDemand $demand, FarmerProfile $farmer, ?string $lotId, ?string $forecastId, int $qty, float $price, array $costs, float $score, string $status, ?\DateTimeInterface $expiresAt = null): SupplyMatch
    {
        $calc = (new NetReturnCalculator)->calculate($qty, number_format($price, 2, '.', ''), array_column($costs, 'amount', 'label'));

        return SupplyMatch::updateOrCreate(
            ['buyer_demand_id' => $demand->id, $lotId ? 'produce_lot_id' : 'harvest_forecast_id' => $lotId ?? $forecastId],
            [
                'farmer_id' => $farmer->id, 'match_score' => $score, 'suggested_quantity' => $qty, 'offered_price' => $price,
                'estimated_costs' => $calc['total_costs'], 'estimated_net_price' => $calc['estimated_net_per_unit'], 'cost_assumptions' => $costs,
                'provisional' => $forecastId !== null, 'status' => $status, 'generated_at' => '2027-01-06 08:00:00', 'expires_at' => $expiresAt,
            ],
        );
    }

    private function point(string $table, string $id, float $lat, float $lng, string $column = 'location'): void
    {
        Geo::set($table, $id, $lat, $lng, $column);
    }

    private function initials(FarmerProfile $f): string
    {
        return collect(explode(' ', (string) $f->user->name))->map(fn ($p) => $p[0] ?? '')->implode('');
    }
}
