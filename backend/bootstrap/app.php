<?php

use App\Http\Middleware\VerifierRole;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias(['role' => VerifierRole::class]);

        // API seule : pas de page de connexion Laravel vers laquelle rediriger
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api', 'api/*') || $request->expectsJson(),
        );

        // Même réponse pour un ticket inexistant et un ticket qu'on n'a pas le droit de voir
        $exceptions->render(fn (HttpExceptionInterface $e, Request $request) => $e->getStatusCode() === 404 && $request->is('api/*')
            ? response()->json(['message' => 'Élément introuvable.'], 404)
            : null);
    })->create();
