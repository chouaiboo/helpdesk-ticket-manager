<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Categorie;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CategorieController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        return response()->json(Categorie::create($this->valider($request))->only(['id', 'nom']), 201);
    }

    public function update(Request $request, Categorie $categorie): JsonResponse
    {
        $categorie->update($this->valider($request, $categorie));

        return response()->json($categorie->only(['id', 'nom']));
    }

    public function destroy(Categorie $categorie): Response
    {
        if ($categorie->tickets()->exists()) {
            throw ValidationException::withMessages(['nom' => 'Cette catégorie est utilisée par des tickets.']);
        }
        $categorie->delete();

        return response()->noContent();
    }

    private function valider(Request $request, ?Categorie $categorie = null): array
    {
        return $request->validate([
            'nom' => ['required', 'string', 'max:100', Rule::unique(Categorie::class)->ignore($categorie)],
        ]);
    }
}
