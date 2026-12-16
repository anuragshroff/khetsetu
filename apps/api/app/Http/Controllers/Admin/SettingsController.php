<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\Audit;
use App\Support\Settings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** AD5 · Settings: platform rules stored in `system_settings`. */
class SettingsController extends Controller
{
    /**
     * Keys the app reads today. The rest are stored so they can be set up ahead of time, and the page says so.
     *
     * @var list<string>
     */
    public const IN_USE = ['matching.weights', 'matching.recommendation_ttl_hours', 'payouts.target_hours_after_delivery'];

    public function index(): Response
    {
        $s = Settings::all();

        return Inertia::render('admin/settings', [
            'settings' => [
                'weights' => $s['matching.weights'] ?? config('khetsetu.matching.weights'),
                'default_radius_km' => (int) ($s['matching.default_radius_km'] ?? 100),
                'recommendation_ttl_hours' => (int) ($s['matching.recommendation_ttl_hours'] ?? config('khetsetu.match_costs.offer_ttl_hours')),
                'auto_approve_farmers' => (bool) ($s['verification.auto_approve_farmers'] ?? false),
                'default_allocation_method' => $s['logistics.default_allocation_method'] ?? 'weight',
                'payout_target_hours' => (int) ($s['payouts.target_hours_after_delivery'] ?? config('khetsetu.payout_hours')),
            ],
            'in_use' => self::IN_USE,
            'environment' => [
                'otp_log_only' => (bool) config('khetsetu.otp.log_only'),
                'otp_ttl_seconds' => (int) config('khetsetu.otp.ttl'),
                'payouts_driver' => config('khetsetu.payouts_driver'),
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'weights' => ['required', 'array:q,d,t,p,r'],
            'weights.*' => ['required', 'numeric', 'between:0,1'],
            'default_radius_km' => ['required', 'integer', 'between:5,500'],
            'recommendation_ttl_hours' => ['required', 'integer', 'between:1,168'],
            'auto_approve_farmers' => ['required', 'boolean'],
            'default_allocation_method' => ['required', 'in:weight,volume,fixed,negotiated'],
            'payout_target_hours' => ['required', 'integer', 'between:1,168'],
        ]);
        $weights = collect(['q', 'd', 't', 'p', 'r'])->mapWithKeys(fn ($k) => [$k => round((float) ($data['weights'][$k] ?? 0), 2)])->all();
        if (abs(array_sum($weights) - 1) > 0.001) {
            return back()->withErrors(['weights' => 'The five weights must add up to 100%.']);
        }

        $values = [
            'matching.weights' => $weights,
            'matching.default_radius_km' => $data['default_radius_km'],
            'matching.recommendation_ttl_hours' => $data['recommendation_ttl_hours'],
            'verification.auto_approve_farmers' => $data['auto_approve_farmers'],
            'logistics.default_allocation_method' => $data['default_allocation_method'],
            'payouts.target_hours_after_delivery' => $data['payout_target_hours'],
        ];
        $before = Settings::all();
        $changed = array_filter($values, fn ($v, $k) => ($before[$k] ?? null) != $v, ARRAY_FILTER_USE_BOTH);
        foreach ($changed as $key => $value) {
            Settings::put($key, $value);
        }
        if ($changed) {
            Audit::record('settings.updated', 'SystemSetting', array_intersect_key($before, $changed), $changed, entityId: 'system_settings');
        }

        return back();
    }
}
