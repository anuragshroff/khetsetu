<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

/** F13 in-app notifications (Laravel database channel; data = {icon, title, body, href}). */
class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $page = $request->user()->notifications()->latest()->paginate(30);

        return ApiResponse::ok(
            collect($page->items())->map(fn (DatabaseNotification $n) => [
                'id' => $n->id,
                'icon' => $n->data['icon'] ?? 'bell',
                'title' => $n->data['title'] ?? '',
                'body' => $n->data['body'] ?? null,
                'href' => $n->data['href'] ?? null,
                'read' => $n->read_at !== null,
                'created_at' => $n->created_at?->toIso8601String(),
            ])->values(),
            meta: ['unread' => $request->user()->unreadNotifications()->count(), 'total' => $page->total(), 'page' => $page->currentPage(), 'last_page' => $page->lastPage()],
        );
    }

    public function read(Request $request, string $id): JsonResponse
    {
        $request->user()->notifications()->findOrFail($id)->markAsRead();

        return ApiResponse::ok(null, 'Marked as read');
    }

    public function readAll(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return ApiResponse::ok(null, 'All marked as read');
    }
}
