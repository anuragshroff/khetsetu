<?php

use App\Domain\Pricing\AgmarknetSync;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('agmarknet:sync', function (AgmarknetSync $sync) {
    $import = $sync->run();
    if ($import->status !== 'completed') {
        $this->error($import->errors['message'] ?? 'AGMARKNET sync failed.');

        return 1;
    }
    $this->info("AGMARKNET: {$import->rows_imported} prices stored from {$import->rows_total} matching feed rows ({$import->rows_failed} invalid).");
    foreach ($import->errors['unmapped_markets'] ?? [] as $market) {
        $this->line("  Unmapped market: {$market}");
    }

    return 0;
})->purpose('Fetch today\'s mandi prices from AGMARKNET (data.gov.in)');

// Mandis report through the day, so pull every 3 hours while they are open (app timezone, Asia/Kolkata).
// On shared hosting, add one cron entry: * * * * * php /path/to/artisan schedule:run
Schedule::command('agmarknet:sync')
    ->cron('15 9-21/3 * * *')
    ->withoutOverlapping()
    ->when(fn () => filled(config('khetsetu.agmarknet.key')));
