<?php

use App\Http\Controllers\Admin\CategorieController;
use App\Http\Controllers\Admin\SlaController;
use App\Http\Controllers\Admin\UtilisateurController;
use App\Http\Controllers\ArticleController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CommentaireController;
use App\Http\Controllers\ListeController;
use App\Http\Controllers\StatistiqueController;
use App\Http\Controllers\TicketController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

// GET /api/health : vérifie que l'API répond et que la base est joignable.
Route::get('/health', function () {
    try {
        DB::connection()->getPdo();
    } catch (Throwable $e) {
        report($e);

        return response()->json(['api' => 'ok', 'database' => 'erreur'], 503);
    }

    return response()->json(['api' => 'ok', 'database' => 'ok']);
});

Route::middleware('throttle:auth')->group(function () {
    Route::post('/inscription', [AuthController::class, 'inscription']);
    Route::post('/connexion', [AuthController::class, 'connexion']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/moi', [AuthController::class, 'moi']);
    Route::post('/deconnexion', [AuthController::class, 'deconnexion']);

    // Les droits sur chaque ticket sont dans TicketPolicy
    Route::apiResource('tickets', TicketController::class);
    Route::put('/tickets/{ticket}/assignation', [TicketController::class, 'assigner']);
    Route::put('/tickets/{ticket}/statut', [TicketController::class, 'changerStatut']);
    Route::post('/tickets/{ticket}/escalade', [TicketController::class, 'escalader']);
    Route::put('/tickets/{ticket}/article', [TicketController::class, 'lierArticle']);
    Route::get('/tickets/{ticket}/commentaires', [CommentaireController::class, 'index']);
    Route::post('/tickets/{ticket}/commentaires', [CommentaireController::class, 'store']);

    Route::get('/categories', [ListeController::class, 'categories']);
    Route::get('/techniciens', [ListeController::class, 'techniciens'])->middleware('role:n1,n2,admin');
    // Base de connaissances
    Route::apiResource('articles', ArticleController::class)->only(['index', 'show'])->middleware('role:n1,n2,admin');
    Route::apiResource('articles', ArticleController::class)->except(['index', 'show'])->middleware('role:n2,admin');

    Route::get('/statistiques', StatistiqueController::class);

    Route::middleware('role:admin')->group(function () {
        Route::apiResource('utilisateurs', UtilisateurController::class)->except('show');
        Route::apiResource('categories', CategorieController::class)
            ->only(['store', 'update', 'destroy'])
            ->parameters(['categories' => 'categorie']);
        Route::get('/slas', [SlaController::class, 'index']);
        Route::put('/slas/{priorite}', [SlaController::class, 'update']);
    });
});
