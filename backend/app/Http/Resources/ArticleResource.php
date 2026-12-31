<?php

namespace App\Http\Resources;

use App\Models\ArticleKb;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ArticleKb */
class ArticleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'titre' => $this->titre,
            'solution' => $this->solution,
            'auteur' => $this->auteur?->only(['id', 'name']),
            'nombre_tickets' => $this->tickets_count,
            'modifie_le' => $this->updated_at,
        ];
    }
}
