<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Enums\Statut;
use App\Enums\TypeCommentaire;
use App\Http\Resources\CommentaireResource;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class CommentaireController extends Controller
{
    public function index(Request $request, Ticket $ticket): AnonymousResourceCollection
    {
        Gate::authorize('view', $ticket);

        return CommentaireResource::collection(
            $ticket->commentaires()->visiblesPar($request->user())->with('auteur')->oldest()->oldest('id')->get(),
        );
    }

    /**
     * Le demandeur écrit toujours une réponse visible. Les autres rôles choisissent le type.
     */
    public function store(Request $request, Ticket $ticket): JsonResponse
    {
        Gate::authorize('view', $ticket);
        Gate::authorize('commenter', $ticket);

        $user = $request->user();
        $estDemandeur = $user->role === Role::Demandeur;

        $donnees = $request->validate([
            'texte' => ['required', 'string', 'max:5000'],
            'type' => $estDemandeur
                ? ['sometimes', Rule::in([TypeCommentaire::Client->value])]
                : ['required', Rule::enum(TypeCommentaire::class)],
        ]);

        $commentaire = DB::transaction(function () use ($ticket, $user, $estDemandeur, $donnees) {
            $commentaire = $ticket->commentaires()->make(['type' => TypeCommentaire::Client, ...$donnees]);
            $commentaire->auteur()->associate($user)->save();

            // Le technicien attendait une réponse du client : le travail reprend
            if ($estDemandeur && $ticket->statut === Statut::EnAttente) {
                $ticket->statut = Statut::EnCours;
                $ticket->save();
            }

            return $commentaire;
        });

        return (new CommentaireResource($commentaire))->response()->setStatusCode(201);
    }
}
