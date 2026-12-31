<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote')->hourly();

Artisan::command('northdesk:explain', function () {
    $prefix = DB::connection()->getDriverName() === 'sqlite' ? 'EXPLAIN QUERY PLAN ' : 'EXPLAIN ';
    $rows = DB::select(
        $prefix.'SELECT id, status, created_at FROM tickets WHERE status = ? ORDER BY created_at DESC, id DESC LIMIT 20',
        ['open']
    );
    $this->line(json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
})->purpose('Afficher le plan de la liste des tickets ouverts');
