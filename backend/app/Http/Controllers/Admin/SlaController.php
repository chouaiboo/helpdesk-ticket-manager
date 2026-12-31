<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Priorite;
use App\Http\Controllers\Controller;
use App\Models\Sla;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SlaController extends Controller
{
    public function index(): JsonResponse
    {
        $heures = Sla::pluck('heures', 'priorite');

        return response()->json(array_map(fn (Priorite $p) => [
            'priorite' => $p->value,
            'heures' => $heures[$p->value] ?? $p->heuresParDefaut(),
        ], Priorite::cases()));
    }

    /**
     * Le nouveau délai compte pour les prochains tickets. Les échéances déjà données ne bougent pas.
     */
    public function update(Request $request, Priorite $priorite): JsonResponse
    {
        $donnees = $request->validate(['heures' => ['required', 'integer', 'between:1,720']]);
        $sla = Sla::updateOrCreate(['priorite' => $priorite], $donnees);

        return response()->json($sla->only(['priorite', 'heures']));
    }
}
