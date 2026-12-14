<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

/** Placeholder pages for admin sections still to be built from FigCraft (AD2–AD8). */
class SectionController extends Controller
{
    public const SECTIONS = [
        'users' => ['Users', 'AD3 · Users'],
        'verification' => ['Verification review', 'AD2 · Verification review'],
        'disputes' => ['Disputes', 'AD4 · Disputes'],
        'orders' => ['Orders & audit log', 'AD8 · Orders & audit log'],
        'catalogue' => ['Crop catalogue', 'AD6 · Crop catalogue'],
        'price-sources' => ['Market price sources', 'AD7 · Market price sources'],
        'settings' => ['Settings', 'AD5 · Settings'],
    ];

    public function __invoke(string $section): Response
    {
        [$title, $frame] = self::SECTIONS[$section] ?? abort(404);

        return Inertia::render('admin/section', compact('title', 'frame'));
    }
}
