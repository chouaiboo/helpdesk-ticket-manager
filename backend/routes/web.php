<?php

use Illuminate\Support\Facades\Route;

// L'interface est dans /frontend. Ici, on indique juste que l'API tourne.
Route::get('/', fn () => response()->json(['app' => config('app.name')]));
