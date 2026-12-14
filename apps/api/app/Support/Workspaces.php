<?php

namespace App\Support;

use App\Http\Presenters\FarmerPresenter;
use App\Models\Organization;
use App\Models\TransportProvider;
use App\Models\User;

/** Which web portals a user may open, with the account card each one shows (sidebar / top bar). */
final class Workspaces
{
    /** @return list<array{key: string, name: string, meta: string, initials: string}> */
    public static function for(User $user): array
    {
        $out = [];

        if ($user->hasRole('buyer') && ($b = $user->buyerProfile()->with('deliveryLocations')->first())) {
            $city = FarmerPresenter::city($b->deliveryLocations->firstWhere('is_default', true)?->label);
            $out[] = ['key' => 'buyer', 'name' => $b->business_name, 'meta' => trim('Procurement'.($city ? " · {$city}" : '')), 'initials' => FarmerPresenter::initials($b->business_name)];
        }
        if ($user->hasRole('fpo_admin') && ($org = self::fpo($user))) {
            $out[] = ['key' => 'fpo', 'name' => $org->name, 'meta' => $org->farmers()->count().' members', 'initials' => FarmerPresenter::initials($org->name)];
        }
        if ($user->hasRole('logistics') && ($p = self::provider($user))) {
            $out[] = ['key' => 'logistics', 'name' => $p->name, 'meta' => $p->vehicles()->where('active', true)->count().' trucks', 'initials' => FarmerPresenter::initials($p->name)];
        }
        if ($user->hasRole('operations', 'admin')) {
            $out[] = ['key' => 'operations', 'name' => (string) $user->name, 'meta' => 'Operations', 'initials' => FarmerPresenter::initials($user->name)];
        }

        return $out;
    }

    public static function fpo(User $user): ?Organization
    {
        $id = $user->roles()->where('role', 'fpo_admin')->value('organization_id');

        return $id ? Organization::find($id) : null;
    }

    public static function provider(User $user): ?TransportProvider
    {
        return TransportProvider::where('user_id', $user->id)->first();
    }
}
