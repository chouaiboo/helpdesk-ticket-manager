<?php

namespace App\Http\Requests;

/**
 * Mêmes règles que la création, mais on peut envoyer seulement les champs à changer.
 */
class UpdateTicketRequest extends StoreTicketRequest
{
    public function rules(): array
    {
        return array_map(fn (array $regles) => ['sometimes', ...$regles], parent::rules());
    }
}
