<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\BuyerProfile;
use App\Models\FarmerProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** AD1 · Admin overview */
class OverviewController extends Controller
{
    public function __invoke(): Response
    {
        $weekAgo = now()->subWeek();

        $farmers = FarmerProfile::query()
            ->where('verification_status', 'pending')
            ->with('user:id,name,phone')
            ->latest()->limit(5)->get()
            ->map(fn (FarmerProfile $f) => [
                'id' => $f->id,
                'name' => trim(($f->user?->name ?? 'Farmer').' · '.($f->village ?? '')),
                'detail' => $f->district ?? '',
                'type' => 'Farmer',
                'submitted_at' => $f->created_at?->toIso8601String(),
                'status' => $f->verification_status,
            ]);

        $buyers = BuyerProfile::query()
            ->where('verification_status', 'pending')
            ->latest()->limit(5)->get()
            ->map(fn (BuyerProfile $b) => [
                'id' => $b->id,
                'name' => $b->business_name,
                'detail' => $b->business_type,
                'type' => 'Buyer',
                'submitted_at' => $b->created_at?->toIso8601String(),
                'status' => $b->verification_status,
            ]);

        return Inertia::render('admin/overview', [
            'stats' => [
                'farmers' => FarmerProfile::count(),
                'villages' => FarmerProfile::distinct('village')->count('village'),
                'new_this_week' => User::where('created_at', '>=', $weekAgo)->count(),
                'new_farmers' => FarmerProfile::where('created_at', '>=', $weekAgo)->count(),
                'new_buyers' => BuyerProfile::where('created_at', '>=', $weekAgo)->count(),
                'awaiting_verification' => FarmerProfile::where('verification_status', 'pending')->count()
                    + BuyerProfile::where('verification_status', 'pending')->count(),
                'open_disputes' => DB::table('disputes')->where('status', 'open')->count(),
            ],
            'queue' => $farmers->concat($buyers)->sortByDesc('submitted_at')->take(5)->values(),
            'activity' => AuditLog::latest('created_at')->limit(5)->get(['id', 'action', 'entity_type', 'created_at']),
        ]);
    }
}
