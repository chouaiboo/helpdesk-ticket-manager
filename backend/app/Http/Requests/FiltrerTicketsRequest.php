<?php

namespace App\Http\Requests;

use App\Enums\Priorite;
use App\Enums\Statut;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class FiltrerTicketsRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'statut' => ['nullable', Rule::enum(Statut::class)],
            'priorite' => ['nullable', Rule::enum(Priorite::class)],
            'categorie_id' => ['nullable', 'integer'],
            // Un id de technicien, ou "aucun" pour les tickets non assignés
            'technicien_id' => ['nullable', 'regex:/^(aucun|\d+)$/'],
            // 1 : tickets non résolus dont le délai SLA est dépassé
            'en_retard' => ['nullable', 'boolean'],
            'recherche' => ['nullable', 'string', 'max:100'],
        ];
    }
}
