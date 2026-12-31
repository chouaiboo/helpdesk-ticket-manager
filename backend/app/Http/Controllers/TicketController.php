<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Enums\Statut;
use App\Enums\TypeCommentaire;
use App\Http\Requests\FiltrerTicketsRequest;
use App\Http\Requests\StoreTicketRequest;
use App\Http\Requests\UpdateTicketRequest;
use App\Http\Resources\TicketResource;
use App\Models\ArticleKb;
use App\Models\Sla;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TicketController extends Controller
{
    private const RELATIONS = ['categorie', 'demandeur', 'technicien', 'articleKb'];

    public function index(FiltrerTicketsRequest $request): AnonymousResourceCollection
    {
        $tickets = Ticket::with(self::RELATIONS)
            ->visiblesPar($request->user())
            ->filtrer($request->validated())
            ->latest()
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return TicketResource::collection($tickets);
    }

    public function store(StoreTicketRequest $request): JsonResponse
    {
        Gate::authorize('create', Ticket::class);

        $ticket = new Ticket($request->validated());
        $ticket->demandeur()->associate($request->user());
        $ticket->sla_echeance = Sla::echeance($ticket->priorite, now());
        $ticket->save();

        return $this->repondre($ticket)->response()->setStatusCode(201);
    }

    public function show(Ticket $ticket): TicketResource
    {
        Gate::authorize('view', $ticket);

        return $this->repondre($ticket);
    }

    public function update(UpdateTicketRequest $request, Ticket $ticket): TicketResource
    {
        Gate::authorize('update', $ticket);

        $ticket->fill($request->validated());
        // Nouvelle priorité : le délai repart de la création, pas de maintenant
        if ($ticket->isDirty('priorite')) {
            $ticket->sla_echeance = Sla::echeance($ticket->priorite, $ticket->created_at);
        }
        $ticket->save();

        return $this->repondre($ticket);
    }

    /**
     * Assigne le ticket à un technicien, ou le libère avec technicien_id = null.
     * Un N1 n'assigne qu'à un N1 : pour un N2, il passe par l'escalade.
     */
    public function assigner(Request $request, Ticket $ticket): TicketResource
    {
        Gate::authorize('assigner', $ticket);

        $roles = $request->user()->role === Role::N1 ? [Role::N1->value] : [Role::N1->value, Role::N2->value];

        $donnees = $request->validate([
            'technicien_id' => [
                'present', 'nullable', 'integer',
                Rule::exists(User::class, 'id')->whereIn('role', $roles),
            ],
        ]);

        $ticket->technicien()->associate($donnees['technicien_id'])->save();

        return $this->repondre($ticket);
    }

    public function changerStatut(Request $request, Ticket $ticket): TicketResource
    {
        Gate::authorize('view', $ticket);

        $vers = Statut::from($request->validate([
            'statut' => ['required', Rule::enum(Statut::class)],
        ])['statut']);

        if (! in_array($vers, $ticket->statut->suivants(), true)) {
            throw ValidationException::withMessages(['statut' => 'Ce changement de statut n\'est pas possible.']);
        }

        Gate::authorize('changerStatut', [$ticket, $vers]);

        // Prise en charge ou réouverture d'un ticket sans technicien
        if ($vers === Statut::EnCours && $ticket->technicien_id === null) {
            $ticket->technicien()->associate($request->user());
        }

        // La date de résolution arrête le SLA. Une réouverture le relance, avec la même échéance.
        $ticket->resolu_le = match ($vers) {
            Statut::Resolu => now(),
            Statut::Ferme => $ticket->resolu_le,
            default => null,
        };
        $ticket->statut = $vers;
        $ticket->save();

        return $this->repondre($ticket);
    }

    /**
     * Passe le ticket à un N2, avec une note interne qui explique le diagnostic.
     */
    public function escalader(Request $request, Ticket $ticket): TicketResource
    {
        Gate::authorize('view', $ticket);
        Gate::authorize('escalader', $ticket);

        $donnees = $request->validate([
            'technicien_id' => ['required', 'integer', Rule::exists(User::class, 'id')->where('role', Role::N2->value)],
            'note' => ['required', 'string', 'max:5000'],
        ]);

        // Les deux écritures passent ensemble, ou aucune
        DB::transaction(function () use ($request, $ticket, $donnees) {
            $note = $ticket->commentaires()->make(['texte' => $donnees['note'], 'type' => TypeCommentaire::Interne]);
            $note->auteur()->associate($request->user())->save();
            $ticket->technicien()->associate($donnees['technicien_id'])->save();
        });

        return $this->repondre($ticket);
    }

    /** Lie un article de la base de connaissances, ou l'enlève avec article_kb_id = null. */
    public function lierArticle(Request $request, Ticket $ticket): TicketResource
    {
        Gate::authorize('view', $ticket);
        Gate::authorize('lierArticle', $ticket);

        $donnees = $request->validate([
            'article_kb_id' => ['present', 'nullable', 'integer', Rule::exists(ArticleKb::class, 'id')],
        ]);
        $ticket->articleKb()->associate($donnees['article_kb_id'])->save();

        return $this->repondre($ticket);
    }

    public function destroy(Ticket $ticket): Response
    {
        Gate::authorize('delete', $ticket);

        $ticket->delete();

        return response()->noContent();
    }

    private function repondre(Ticket $ticket): TicketResource
    {
        return new TicketResource($ticket->load(self::RELATIONS));
    }
}
