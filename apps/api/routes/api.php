<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\Buyer;
use App\Http\Controllers\Api\V1\CollectionHubController;
use App\Http\Controllers\Api\V1\CropController;
use App\Http\Controllers\Api\V1\Farmer;
use App\Http\Controllers\Api\V1\FarmerOnboardingController;
use App\Http\Controllers\Api\V1\Fpo\FpoController;
use App\Http\Controllers\Api\V1\HarvestForecastController;
use App\Http\Controllers\Api\V1\Logistics\LogisticsController;
use App\Http\Controllers\Api\V1\MarketPriceController;
use App\Http\Controllers\Api\V1\NetReturnController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\Operations\OperationsController;
use Illuminate\Support\Facades\Route;

/*
| KhetSetu REST API — /api/v1 (PRD §13). Clients: Expo farmer app, Next.js portals.
*/
Route::prefix('v1')->group(function () {
    Route::middleware('throttle:otp')->group(function () {
        Route::post('auth/otp/send', [AuthController::class, 'sendOtp']);
        Route::post('auth/otp/verify', [AuthController::class, 'verifyOtp']);
        Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('auth/reset-password', [AuthController::class, 'resetPassword']);
    });
    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login'); // portal sign-in (W1)
    Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:login'); // buyer sign-up (W2)

    Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::patch('auth/profile', [AuthController::class, 'updateProfile']);
        Route::post('auth/logout', [AuthController::class, 'logout']);

        Route::get('crops', [CropController::class, 'index']);
        Route::post('net-return/calculate', NetReturnController::class);
        Route::post('farmers/onboarding', FarmerOnboardingController::class);
        Route::get('collection-hubs', CollectionHubController::class);
        Route::get('market-prices', [MarketPriceController::class, 'index']);
        Route::post('price-alerts', [MarketPriceController::class, 'alert']);

        Route::get('notifications', [NotificationController::class, 'index']);
        Route::post('notifications/read-all', [NotificationController::class, 'readAll']);
        Route::post('notifications/{id}/read', [NotificationController::class, 'read']);

        Route::middleware('role:farmer,fpo_admin')->group(function () {
            Route::apiResource('harvest-forecasts', HarvestForecastController::class)->only(['index', 'store', 'update']);

            // Farmer app (F1–F13). Everything is scoped to the caller's farmer profile; 409 until onboarding is done.
            Route::prefix('farmer')->group(function () {
                Route::get('dashboard', Farmer\DashboardController::class);
                Route::get('farms', [Farmer\FarmController::class, 'index']);
                Route::post('farms', [Farmer\FarmController::class, 'store']);
                Route::get('demand', [Farmer\FarmController::class, 'demand']);
                Route::get('preferences', [Farmer\PreferenceController::class, 'show']);
                Route::patch('preferences', [Farmer\PreferenceController::class, 'update']);

                Route::get('offers', [Farmer\OfferController::class, 'index']);
                Route::get('offers/{id}', [Farmer\OfferController::class, 'show']);
                Route::post('offers/{id}/accept', [Farmer\OfferController::class, 'accept']);
                Route::post('offers/{id}/reject', [Farmer\OfferController::class, 'reject']);
                Route::post('offers/{id}/counter', [Farmer\OfferController::class, 'counter']);

                Route::get('orders', [Farmer\OrderController::class, 'index']);
                Route::get('orders/{number}', [Farmer\OrderController::class, 'show']);
                Route::get('orders/{number}/payout', [Farmer\OrderController::class, 'payout']);

                Route::get('shipments/{id}', [Farmer\ShipmentController::class, 'show']);
                Route::post('shipments/{id}/respond', [Farmer\ShipmentController::class, 'respond']);
            });
        });

        // Buyer portal (B1–B12)
        Route::middleware('role:buyer')->prefix('buyer')->group(function () {
            Route::get('dashboard', Buyer\DashboardController::class);
            Route::get('profile', [Buyer\ProfileController::class, 'show']);
            Route::patch('profile', [Buyer\ProfileController::class, 'update']);
            Route::post('profile/certificate', [Buyer\ProfileController::class, 'uploadCertificate']);
            Route::get('delivery-locations', [Buyer\MarketController::class, 'locations']);
            Route::post('delivery-locations', [Buyer\MarketController::class, 'storeLocation']);
            Route::patch('delivery-locations/{id}', [Buyer\MarketController::class, 'updateLocation']);
            Route::delete('delivery-locations/{id}', [Buyer\MarketController::class, 'deleteLocation']);
            Route::get('supply', [Buyer\MarketController::class, 'supply']);
            Route::get('prices', [Buyer\MarketController::class, 'prices']);
            Route::get('supply-forecast', [Buyer\DemandController::class, 'forecast']);

            Route::get('demands', [Buyer\DemandController::class, 'index']);
            Route::post('demands', [Buyer\DemandController::class, 'store']);
            Route::get('demands/{reference}', [Buyer\DemandController::class, 'show']);
            Route::post('demands/{reference}/publish', [Buyer\DemandController::class, 'publish']);
            Route::post('demands/{reference}/match', [Buyer\DemandController::class, 'match']);
            Route::post('demands/{reference}/pool', [Buyer\DemandController::class, 'pool']);
            Route::post('demands/{reference}/matches/{match}/accept-counter', [Buyer\DemandController::class, 'acceptCounter']);

            Route::get('orders', [Buyer\OrderController::class, 'index']);
            Route::post('orders/{number}/confirm', [Buyer\OrderController::class, 'confirm']);
            Route::post('orders/{number}/receive', [Buyer\OrderController::class, 'receive']);
            Route::post('orders/{number}/dispute', [Buyer\OrderController::class, 'dispute']);

            Route::get('shipments', [Buyer\ShipmentController::class, 'index']);
            Route::get('shipments/{number}', [Buyer\ShipmentController::class, 'show']);
            Route::get('shipments/{number}/quotes', [Buyer\ShipmentController::class, 'quotes']);
            Route::post('shipments/{number}/book', [Buyer\ShipmentController::class, 'book']);

            Route::get('agreements', [Buyer\AgreementController::class, 'index']);
            Route::get('agreements/{reference}', [Buyer\AgreementController::class, 'show']);
        });

        // FPO dashboard (P1–P2)
        Route::middleware('role:fpo_admin')->prefix('fpo')->group(function () {
            Route::get('overview', [FpoController::class, 'overview']);
            Route::get('members', [FpoController::class, 'members']);
            Route::post('members/{farmer}/forecasts', [FpoController::class, 'logForecast']);
        });

        // Logistics (L1–L2)
        Route::middleware('role:logistics')->prefix('logistics')->group(function () {
            Route::get('loads', [LogisticsController::class, 'loads']);
            Route::post('loads/{number}/quote', [LogisticsController::class, 'quote']);
            Route::get('trips', [LogisticsController::class, 'trips']);
            Route::get('trips/{number}', [LogisticsController::class, 'trip']);
            Route::post('trips/{number}/stops/{member}/weigh', [LogisticsController::class, 'weigh']);
            Route::post('trips/{number}/depart', [LogisticsController::class, 'depart']);
            Route::post('trips/{number}/deliver', [LogisticsController::class, 'deliver']);
        });

        // Operations (O1–O2)
        Route::middleware('role:operations,admin')->prefix('ops')->group(function () {
            Route::get('board', [OperationsController::class, 'board']);
            Route::post('auto-pool', [OperationsController::class, 'autoPool']);
            Route::get('settlements', [OperationsController::class, 'settlements']);
            Route::post('payout-batches', [OperationsController::class, 'payBatch']);
        });
    });
});
