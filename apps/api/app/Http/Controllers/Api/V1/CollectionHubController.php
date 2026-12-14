<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CollectionHub;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

/** A5 / F2 pickup point picker. */
class CollectionHubController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return ApiResponse::ok(
            CollectionHub::where('active', true)->orderBy('name')->get(['id', 'name', 'village', 'district', 'has_weighbridge'])
        );
    }
}
