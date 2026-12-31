<?php

namespace App\Http\Controllers;

use App\Http\Resources\ArticleResource;
use App\Models\ArticleKb;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Base de connaissances. Les techniciens et l'admin lisent, le N2 et l'admin écrivent (voir routes/api.php).
 */
class ArticleController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $recherche = $request->validate(['recherche' => ['nullable', 'string', 'max:100']])['recherche'] ?? null;

        return ArticleResource::collection(
            ArticleKb::with('auteur')
                ->withCount('tickets')
                ->when($recherche, fn ($query) => $query->whereAny(['titre', 'solution'], 'like', "%{$recherche}%"))
                ->orderBy('titre')
                ->get(),
        );
    }

    public function show(ArticleKb $article): ArticleResource
    {
        return $this->repondre($article);
    }

    /**
     * Avec ticket_id, l'article est lié au ticket qu'il documente.
     */
    public function store(Request $request): JsonResponse
    {
        $donnees = $this->valider($request);
        $ticketId = $request->validate(['ticket_id' => ['nullable', 'integer', Rule::exists(Ticket::class, 'id')]])['ticket_id'] ?? null;
        $ticket = $ticketId ? Ticket::findOrFail($ticketId) : null;
        if ($ticket) {
            Gate::authorize('lierArticle', $ticket);
        }

        $article = DB::transaction(function () use ($request, $donnees, $ticket) {
            $article = new ArticleKb($donnees);
            $article->auteur()->associate($request->user())->save();
            $ticket?->articleKb()->associate($article)->save();

            return $article;
        });

        return $this->repondre($article)->response()->setStatusCode(201);
    }

    public function update(Request $request, ArticleKb $article): ArticleResource
    {
        $article->update($this->valider($request));

        return $this->repondre($article);
    }

    /** Les tickets liés restent, sans article. */
    public function destroy(ArticleKb $article): Response
    {
        $article->delete();

        return response()->noContent();
    }

    private function valider(Request $request): array
    {
        return $request->validate([
            'titre' => ['required', 'string', 'max:255'],
            'solution' => ['required', 'string', 'max:10000'],
        ]);
    }

    private function repondre(ArticleKb $article): ArticleResource
    {
        return new ArticleResource($article->load('auteur')->loadCount('tickets'));
    }
}
