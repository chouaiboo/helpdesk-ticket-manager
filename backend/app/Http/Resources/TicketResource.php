<?php

namespace App\Http\Resources;

use App\Enums\Role;
use App\Enums\Statut;
use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Ticket */
class TicketResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'titre' => $this->titre,
            'description' => $this->description,
            'priorite' => $this->priorite->value,
            'statut' => $this->statut->value,
            'categorie' => $this->categorie->only(['id', 'nom']),
            'demandeur' => $this->demandeur->only(['id', 'name']),
            'technicien' => $this->technicien?->only(['id', 'name']),
            // La base de connaissances est réservée aux techniciens et à l'admin
            'article' => $this->when(
                $request->user()->role !== Role::Demandeur,
                fn () => $this->articleKb?->only(['id', 'titre']),
            ),
            'sla_echeance' => $this->sla_echeance,
            'sla_depasse' => $this->slaDepasse(),
            'resolu_le' => $this->resolu_le,
            'cree_le' => $this->created_at,
            // Ce que l'utilisateur connecté peut faire : sert à afficher les bons boutons
            'actions' => [
                'modifier' => $request->user()->can('update', $this->resource),
                'assigner' => $request->user()->can('assigner', $this->resource),
                'commenter' => $request->user()->can('commenter', $this->resource),
                'escalader' => $request->user()->can('escalader', $this->resource),
                'statuts' => array_values(array_filter(
                    $this->statut->suivants(),
                    fn (Statut $vers) => $request->user()->can('changerStatut', [$this->resource, $vers]),
                )),
                'lier_article' => $request->user()->can('lierArticle', $this->resource),
                'supprimer' => $request->user()->can('delete', $this->resource),
            ],
        ];
    }
}
