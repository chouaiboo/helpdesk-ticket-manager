<?php

namespace App\Http\Requests;

use App\Enums\Priorite;
use App\Models\Categorie;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTicketRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'titre' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:5000'],
            'priorite' => ['required', Rule::enum(Priorite::class)],
            'categorie_id' => ['required', 'integer', Rule::exists(Categorie::class, 'id')],
        ];
    }
}
