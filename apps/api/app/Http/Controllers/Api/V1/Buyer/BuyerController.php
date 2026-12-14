<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Http\Controllers\Controller;
use App\Models\BuyerDemand;
use App\Models\BuyerProfile;
use App\Models\Order;
use App\Models\Shipment;
use App\Support\Database\Schema as KS;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Base for /buyer/*: everything is scoped to the signed-in buyer's business. */
abstract class BuyerController extends Controller
{
    protected function buyer(Request $request): BuyerProfile
    {
        return $request->user()->buyerProfile ?? abort(403, 'This account has no buyer business yet.');
    }

    protected function demand(Request $request, string $reference): BuyerDemand
    {
        return $this->buyer($request)->demands()->where('reference', $reference)->firstOrFail();
    }

    protected function shipments(BuyerProfile $buyer)
    {
        return Shipment::whereIn('id', DB::table('shipment_members as sm')->join('orders as o', 'o.id', '=', 'sm.order_id')->where('o.buyer_id', $buyer->id)->select('sm.shipment_id'));
    }

    protected function order(Request $request, string $number): Order
    {
        return $this->buyer($request)->orders()->where('order_number', $number)->firstOrFail();
    }

    /** [lat, lng] of the buyer's default DC, or nulls. */
    protected function dcPoint(BuyerProfile $buyer): array
    {
        $dc = $buyer->deliveryLocations()->where('is_default', true)->first() ?? $buyer->deliveryLocations()->first();
        if (! $dc || ! KS::isPostgres()) {
            return [null, null];
        }
        $p = DB::selectOne('SELECT ST_Y(location::geometry) AS lat, ST_X(location::geometry) AS lng FROM buyer_delivery_locations WHERE id = ? AND location IS NOT NULL', [$dc->id]);

        return $p ? [(float) $p->lat, (float) $p->lng] : [null, null];
    }
}
