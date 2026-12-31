<?php

namespace App\Http\Resources;

use App\Models\Commentaire;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Commentaire */
class CommentaireResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'texte' => $this->texte,
            'type' => $this->type->value,
            'auteur' => [
                'id' => $this->auteur->id,
                'name' => $this->auteur->name,
                'role' => $this->auteur->role->value,
            ],
            'cree_le' => $this->created_at,
        ];
    }
}
