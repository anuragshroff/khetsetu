<?php

namespace App\Http\Controllers\Api\V1\Farmer;

use App\Http\Controllers\Controller;
use App\Models\FarmerProfile;
use Illuminate\Http\Request;

/** Base for /farmer/* — every query is scoped to the signed-in farmer's profile. */
abstract class FarmerController extends Controller
{
    protected function farmer(Request $request): FarmerProfile
    {
        return $request->user()->farmerProfile
            ?? abort(response()->json(['success' => false, 'message' => 'Complete your farmer profile first.', 'errors' => ['profile' => ['missing']]], 409));
    }
}
