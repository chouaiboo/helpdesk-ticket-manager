<?php

use App\Http\Controllers\TicketController;
use App\Services\TicketQuery;
use Illuminate\Support\Facades\Route;

Route::get('/categories', fn (TicketQuery $query) => ['data' => $query->categories()]);
Route::get('/tickets', [TicketController::class, 'index']);
Route::post('/tickets', [TicketController::class, 'store']);
Route::get('/tickets/{ticket}', [TicketController::class, 'show']);
Route::patch('/tickets/{ticket}', [TicketController::class, 'update']);
Route::post('/tickets/{ticket}/transition', [TicketController::class, 'transition']);

Route::get('/summary', fn (TicketQuery $query) => ['data' => $query->summary()]);
