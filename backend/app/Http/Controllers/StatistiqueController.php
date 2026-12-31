<?php

namespace App\Http\Controllers;

use App\Enums\Priorite;
use App\Enums\Statut;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StatistiqueController extends Controller
{
    /**
     * Chiffres du tableau de bord. Un demandeur ne compte que ses propres tickets.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $tickets = fn () => Ticket::query()->visiblesPar($request->user());

        $parStatut = $tickets()->toBase()->selectRaw('statut, count(*) as nombre')->groupBy('statut')->pluck('nombre', 'statut');
        $parPriorite = $tickets()->toBase()->selectRaw('priorite, count(*) as nombre')->groupBy('priorite')->pluck('nombre', 'priorite');
        $resolus = $tickets()->whereNotNull('resolu_le')->count();
        $dansLesDelais = $tickets()->whereNotNull('resolu_le')->whereColumn('resolu_le', '<=', 'sla_echeance')->count();

        return response()->json([
            'ouverts' => $tickets()->whereNull('resolu_le')->count(),
            'en_retard' => $tickets()->enRetard()->count(),
            'non_assignes' => $tickets()->whereNull('technicien_id')->count(),
            'resolus' => $resolus,
            // null tant qu'aucun ticket n'est résolu : 0 % serait faux
            'sla_respecte' => $resolus ? (int) round(100 * $dansLesDelais / $resolus) : null,
            // Tous les statuts et priorités sont présents, même à zéro
            'par_statut' => collect(Statut::cases())->mapWithKeys(fn (Statut $s) => [$s->value => (int) ($parStatut[$s->value] ?? 0)]),
            'par_priorite' => collect(Priorite::cases())->mapWithKeys(fn (Priorite $p) => [$p->value => (int) ($parPriorite[$p->value] ?? 0)]),
        ]);
    }
}
