<?php

use App\Http\Controllers\Admin\CatalogueController;
use App\Http\Controllers\Admin\DisputesController;
use App\Http\Controllers\Admin\OrdersController;
use App\Http\Controllers\Admin\OverviewController;
use App\Http\Controllers\Admin\PriceSourcesController;
use App\Http\Controllers\Admin\SettingsController as AdminSettingsController;
use App\Http\Controllers\Admin\UsersController;
use App\Http\Controllers\Admin\VerificationController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    // Fortify's post-login "home"; the admin console is the only web UI here.
    Route::redirect('dashboard', '/admin')->name('dashboard');
});

/*
| Admin console (React + Inertia) — FigCraft "Admin" page, AD1–AD8.
*/
Route::middleware(['auth', 'verified', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', OverviewController::class)->name('overview');

    // AD2 · Verification review
    Route::get('verification', [VerificationController::class, 'index'])->name('verification');
    Route::post('verification/{kind}/{id}', [VerificationController::class, 'decide'])->name('verification.decide');

    // AD3 · Users
    Route::get('users', [UsersController::class, 'index'])->name('users');
    Route::post('users/{user}/status', [UsersController::class, 'updateStatus'])->name('users.status');
    Route::post('users/{user}/admin', [UsersController::class, 'updateAdmin'])->name('users.admin');

    // AD4 · Disputes
    Route::get('disputes', [DisputesController::class, 'index'])->name('disputes');
    Route::post('disputes/{dispute}/assign', [DisputesController::class, 'assign'])->name('disputes.assign');
    Route::post('disputes/{dispute}/resolve', [DisputesController::class, 'resolve'])->name('disputes.resolve');

    // AD5 · Settings
    Route::get('settings', [AdminSettingsController::class, 'index'])->name('settings');
    Route::put('settings', [AdminSettingsController::class, 'update'])->name('settings.update');

    // AD6 · Crop catalogue
    Route::get('catalogue', [CatalogueController::class, 'index'])->name('catalogue');
    Route::post('catalogue/crops', [CatalogueController::class, 'store'])->name('catalogue.store');
    Route::put('catalogue/crops/{crop}', [CatalogueController::class, 'update'])->name('catalogue.update');
    Route::post('catalogue/crops/{crop}/varieties', [CatalogueController::class, 'storeVariety'])->name('catalogue.varieties.store');
    Route::patch('catalogue/varieties/{variety}', [CatalogueController::class, 'updateVariety'])->name('catalogue.varieties.update');

    // AD7 · Market price sources
    Route::get('price-sources', [PriceSourcesController::class, 'index'])->name('price-sources');
    Route::post('price-sources', [PriceSourcesController::class, 'store'])->name('price-sources.store');
    Route::patch('price-sources/{source}', [PriceSourcesController::class, 'update'])->name('price-sources.update');
    Route::post('price-sources/{source}/sync', [PriceSourcesController::class, 'sync'])->name('price-sources.sync');
    Route::post('price-sources/prices', [PriceSourcesController::class, 'storePrice'])->name('price-sources.prices.store');
    Route::patch('price-sources/prices/{price}', [PriceSourcesController::class, 'reviewPrice'])->name('price-sources.prices.review');

    // AD8 · Orders & audit log
    Route::get('orders', [OrdersController::class, 'index'])->name('orders');
});

require __DIR__.'/settings.php';
