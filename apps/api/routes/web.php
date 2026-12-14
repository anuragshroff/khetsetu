<?php

use App\Http\Controllers\Admin\OverviewController;
use App\Http\Controllers\Admin\SectionController;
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
    Route::get('{section}', SectionController::class)
        ->whereIn('section', array_keys(SectionController::SECTIONS))
        ->name('section');
});

require __DIR__.'/settings.php';
