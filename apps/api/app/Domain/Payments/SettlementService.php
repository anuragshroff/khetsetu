<?php

namespace App\Domain\Payments;

use App\Domain\Pricing\NetReturnCalculator;
use App\Http\Presenters\FarmerPresenter;
use App\Models\Dispute;
use App\Models\FarmerPayout;
use App\Models\Order;
use App\Models\PayoutBatch;
use App\Models\User;
use App\Notifications\FarmerAlert;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/** B11 receipt → farmer payout (pending) → O2 batch → paid. */
class SettlementService
{
    /** Buyer records what was accepted at their dock; the farmer's payout is queued. */
    public function receive(Order $order, float $acceptedKg, ?string $reason, User $buyer): FarmerPayout
    {
        return DB::transaction(function () use ($order, $acceptedKg, $reason, $buyer) {
            $order = Order::with('match', 'shipmentMember', 'farmer')->lockForUpdate()->findOrFail($order->id);
            abort_unless($order->status === 'delivered', 409, 'Only delivered orders can be confirmed.');
            $weighed = (float) ($order->accepted_quantity ?? $order->total_quantity);
            abort_if($acceptedKg > $weighed, 422, "Accepted quantity cannot exceed the {$weighed} kg weighed at pickup.");

            // Deductions: the farmer's actual truck share replaces the transport estimate.
            $deductions = collect($order->match?->cost_assumptions ?? [])
                ->map(fn ($c) => str_starts_with($c['label'], 'Transport') && $order->shipmentMember
                    ? ['label' => 'Transport (your share)', 'amount' => (float) $order->shipmentMember->allocated_cost]
                    : ['label' => $c['label'], 'amount' => (float) $c['amount']])
                ->values()->all();
            $calc = (new NetReturnCalculator)->calculate($acceptedKg, (string) $order->unit_price, collect($deductions)->mapWithKeys(fn ($d, $i) => [$d['label'].'#'.$i => $d['amount']])->all());

            $order->update([
                'accepted_quantity' => $acceptedKg, 'rejected_quantity' => max(0, (float) $order->total_quantity - $acceptedKg),
                'final_amount' => $calc['estimated_net_return'], 'status' => 'completed', 'completed_at' => now(),
            ]);
            $order->history()->create(['from_status' => 'delivered', 'to_status' => 'completed', 'actor_id' => $buyer->id, 'note' => $reason ? "Accepted {$acceptedKg} kg · {$reason}" : "Accepted {$acceptedKg} kg"]);

            return $order->payout()->firstOrCreate([], [
                'farmer_id' => $order->farmer_id, 'gross_amount' => $calc['gross_revenue'], 'deductions' => $deductions,
                'net_amount' => $calc['estimated_net_return'], 'account_last4' => $order->farmer->account_last4, 'ifsc' => $order->farmer->ifsc,
                'status' => 'pending',
            ]);
        });
    }

    public function dispute(Order $order, string $reason, ?string $details, User $by): Dispute
    {
        return DB::transaction(function () use ($order, $reason, $details, $by) {
            $order->update(['status' => 'disputed']);
            $order->payout?->update(['status' => 'on_hold']);
            $next = (int) substr((string) Dispute::orderByDesc('reference')->value('reference'), 4) + 1;

            return Dispute::create([
                'reference' => 'DSP-'.str_pad((string) max($next, 1), 4, '0', STR_PAD_LEFT), 'order_id' => $order->id,
                'raised_by' => $by->id, 'reason' => $reason, 'details' => $details, 'status' => 'open',
                'amount_held' => $order->payout?->net_amount ?? $order->final_amount ?? 0,
            ]);
        });
    }

    /**
     * AD4: an admin closes a dispute. The order returns to where it was before the dispute and any held payout is
     * released to the O2 queue. With `$farmerAmount` the payout is reduced (e.g. short weight) and the difference is
     * shown to the farmer as a deduction.
     */
    public function resolveDispute(Dispute $dispute, string $outcome, string $resolution, ?float $farmerAmount, User $admin): Dispute
    {
        return DB::transaction(function () use ($dispute, $outcome, $resolution, $farmerAmount, $admin) {
            $dispute = Dispute::with('order.payout')->lockForUpdate()->findOrFail($dispute->id);
            abort_if(in_array($dispute->status, ['resolved', 'rejected'], true), 409, 'This dispute is already closed.');
            $order = $dispute->order;
            $payout = $order->payout;

            if ($payout && $farmerAmount !== null) {
                abort_if($farmerAmount < 0 || $farmerAmount > (float) $payout->net_amount, 422, 'The farmer amount must be between ₹0 and the held amount.');
                $cut = round((float) $payout->net_amount - $farmerAmount, 2);
                if ($cut > 0) {
                    $payout->deductions = [...($payout->deductions ?? []), ['label' => "Dispute {$dispute->reference} adjustment", 'amount' => $cut]];
                    $payout->net_amount = $farmerAmount;
                    $order->final_amount = $farmerAmount;
                }
            }
            if ($payout && $payout->status === 'on_hold') {
                $payout->status = 'pending';
            }
            $payout?->save();

            $back = $payout ? 'completed' : ($order->delivered_at ? 'delivered' : ($order->picked_up_at ? 'in_transit' : ($order->confirmed_at ? 'confirmed' : 'pending_confirmation')));
            if ($order->status === 'disputed') {
                $order->status = $back;
                $order->history()->create(['from_status' => 'disputed', 'to_status' => $back, 'actor_id' => $admin->id, 'note' => "Dispute {$dispute->reference} {$outcome}: {$resolution}"]);
            }
            $order->save();

            $dispute->update([
                'status' => $outcome === 'rejected' ? 'rejected' : 'resolved',
                'resolution' => $resolution,
                'resolved_by' => $admin->id,
                'resolved_at' => now(),
                'assigned_to' => $dispute->assigned_to ?? $admin->id,
            ]);

            return $dispute;
        });
    }

    /** O2 "Pay N farmers": one batch; with the simulated rail every payout settles immediately. */
    public function payBatch(Collection $payouts, User $by): PayoutBatch
    {
        return DB::transaction(function () use ($payouts, $by) {
            $payouts = FarmerPayout::with('order', 'farmer.user')->whereIn('id', $payouts->pluck('id'))->where('status', 'pending')->lockForUpdate()->get();
            abort_if($payouts->isEmpty(), 422, 'No payouts are ready to pay.');

            $year = now()->year;
            $seq = (int) substr((string) PayoutBatch::where('reference', 'like', "PB-{$year}-%")->orderByDesc('reference')->value('reference'), -4) + 1;
            $batch = PayoutBatch::create([
                'reference' => sprintf('PB-%d-%04d', $year, $seq), 'created_by' => $by->id, 'approved_by' => $by->id, 'approved_at' => now(),
                'status' => 'processing', 'payout_count' => $payouts->count(), 'total_amount' => $payouts->sum('net_amount'),
            ]);

            foreach ($payouts as $p) {
                $p->update(['payout_batch_id' => $batch->id, 'status' => 'processing']);
                if (config('khetsetu.payouts_driver') === 'simulated') {
                    $initials = FarmerPresenter::initials($p->farmer->user->name);
                    $p->update([
                        'status' => 'paid', 'paid_at' => now(), 'utr' => 'SIM'.random_int(100000000, 999999999),
                        'receipt_number' => 'KS-RCPT-'.substr($p->order->order_number, 4).'-'.$initials,
                    ]);
                    $p->farmer->user?->notify(new FarmerAlert('check', '₹'.number_format((float) $p->net_amount).' paid to '.FarmerPresenter::bank($p->ifsc, $p->account_last4), 'Order '.$p->order->order_number.' completed', '/order/'.$p->order->order_number.'/payment'));
                }
            }
            if (config('khetsetu.payouts_driver') === 'simulated') {
                $batch->update(['status' => 'completed', 'processed_at' => now()]);
            }

            return $batch;
        });
    }
}
