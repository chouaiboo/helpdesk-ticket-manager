<?php
use Illuminate\Support\Facades\Route;

// Single-container hosting: when the React build is copied into public/,
// Laravel serves the SPA shell and the API under /api on the same origin.
Route::get('/', function () {
    $spa = public_path('index.html');
    return file_exists($spa) ? response()->file($spa)
        : response()->json(['name' => 'NorthDesk ITSM', 'status' => 'ok', 'api' => '/api']);
});
Route::fallback(function () {
    $spa = public_path('index.html');
    abort_unless(file_exists($spa), 404);
    return response()->file($spa);
});
