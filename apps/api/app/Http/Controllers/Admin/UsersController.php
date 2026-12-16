<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserRole;
use App\Support\Audit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/** AD3 · Users: everyone with an account, their roles and status; suspend, reactivate and grant admin. */
class UsersController extends Controller
{
    public const ROLES = ['farmer', 'buyer', 'fpo_admin', 'logistics', 'operations', 'admin'];

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $role = in_array($request->query('role'), self::ROLES, true) ? $request->query('role') : null;
        $status = in_array($request->query('status'), ['active', 'suspended', 'pending'], true) ? $request->query('status') : null;

        $users = User::query()
            ->with(['roles:id,user_id,role', 'farmerProfile:id,user_id,village,district,verification_status', 'buyerProfile:id,user_id,business_name,verification_status'])
            ->when($search !== '', function ($q) use ($search) {
                $like = '%'.mb_strtolower($search).'%';
                $digits = preg_replace('/\D/', '', $search);
                $q->where(fn ($w) => $w
                    ->whereRaw('lower(name) like ?', [$like])
                    ->orWhereRaw('lower(email) like ?', [$like])
                    ->when(strlen($digits) >= 3, fn ($p) => $p->orWhere('phone', 'like', "%{$digits}%")));
            })
            ->when($role, fn ($q) => $q->whereHas('roles', fn ($r) => $r->where('role', $role)))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()
            ->paginate(25)
            ->withQueryString()
            ->through(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name ?? '—',
                'email' => $u->email,
                'phone' => $u->phone,
                'roles' => $u->roles->pluck('role')->unique()->values(),
                'status' => $u->status,
                'organisation' => $u->buyerProfile?->business_name
                    ?? collect([$u->farmerProfile?->village, $u->farmerProfile?->district])->filter()->implode(', ') ?: null,
                'verification' => $u->farmerProfile?->verification_status ?? $u->buyerProfile?->verification_status,
                'last_active' => $u->updated_at?->toIso8601String(),
                'joined_at' => $u->created_at?->toIso8601String(),
                'is_self' => $u->id === $request->user()->id,
            ]);

        $roleCounts = UserRole::query()->select('role', DB::raw('count(distinct user_id) as n'))->groupBy('role')->pluck('n', 'role');

        return Inertia::render('admin/users', [
            'filters' => ['q' => $search, 'role' => $role, 'status' => $status],
            'users' => $users,
            'totals' => [
                'all' => User::count(),
                'suspended' => User::where('status', 'suspended')->count(),
                'roles' => collect(self::ROLES)->mapWithKeys(fn ($r) => [$r => (int) ($roleCounts[$r] ?? 0)]),
            ],
        ]);
    }

    public function updateStatus(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:active,suspended'],
            'reason' => ['nullable', 'string', 'max:500', 'required_if:status,suspended'],
        ], ['reason.required_if' => 'Give a reason for suspending this account.']);
        if ($user->id === $request->user()->id) {
            throw ValidationException::withMessages(['status' => 'You cannot change your own status.']);
        }

        $before = $user->status;
        $user->update(['status' => $data['status']]);
        if ($data['status'] === 'suspended') {
            $user->tokens()->delete(); // sign out of the farmer app and web portals
        }
        Audit::record($data['status'] === 'suspended' ? 'user.suspended' : 'user.reactivated', $user, ['status' => $before], ['status' => $data['status'], 'reason' => $data['reason'] ?? null]);

        return back();
    }

    public function updateAdmin(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate(['admin' => ['required', 'boolean']]);
        if ($user->id === $request->user()->id) {
            throw ValidationException::withMessages(['admin' => 'You cannot change your own admin access.']);
        }

        if ($data['admin']) {
            $user->roles()->firstOrCreate(['role' => 'admin', 'organization_id' => null]);
        } else {
            if (UserRole::where('role', 'admin')->distinct('user_id')->count('user_id') <= 1) {
                throw ValidationException::withMessages(['admin' => 'At least one admin must remain.']);
            }
            $user->roles()->where('role', 'admin')->delete();
        }
        Audit::record($data['admin'] ? 'user.admin_granted' : 'user.admin_revoked', $user);

        return back();
    }
}
