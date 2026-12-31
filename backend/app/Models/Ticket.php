<?php

namespace App\Models;

use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\Statut;
use Database\Factories\TicketFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Seuls les champs du formulaire sont fillable. Statut, assignation et SLA
// changent uniquement par les actions prévues.
#[Fillable(['titre', 'description', 'priorite', 'categorie_id'])]
class Ticket extends Model
{
    /** @use HasFactory<TicketFactory> */
    use HasFactory;

    protected $attributes = ['statut' => Statut::Nouveau->value];

    protected function casts(): array
    {
        return [
            'priorite' => Priorite::class,
            'statut' => Statut::class,
            'sla_echeance' => 'datetime',
            'resolu_le' => 'datetime',
        ];
    }

    public function demandeur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'demandeur_id');
    }

    public function technicien(): BelongsTo
    {
        return $this->belongsTo(User::class, 'technicien_id');
    }

    public function categorie(): BelongsTo
    {
        return $this->belongsTo(Categorie::class);
    }

    public function articleKb(): BelongsTo
    {
        return $this->belongsTo(ArticleKb::class);
    }

    public function commentaires(): HasMany
    {
        return $this->hasMany(Commentaire::class);
    }

    /**
     * Résolu : on compare la date de résolution. Sinon : l'heure actuelle.
     */
    public function slaDepasse(): bool
    {
        return ($this->resolu_le ?? now())->greaterThan($this->sla_echeance);
    }

    /** Un demandeur ne liste que ses propres tickets. */
    public function scopeVisiblesPar(Builder $query, User $user): void
    {
        if ($user->role === Role::Demandeur) {
            $query->where('demandeur_id', $user->id);
        }
    }

    /** Pas encore résolu, et délai SLA dépassé. */
    public function scopeEnRetard(Builder $query): void
    {
        $query->whereNull('resolu_le')->where('sla_echeance', '<', now());
    }

    /**
     * @param  array<string, mixed>  $filtres  valeurs déjà validées
     */
    public function scopeFiltrer(Builder $query, array $filtres): void
    {
        foreach (['statut', 'priorite', 'categorie_id'] as $colonne) {
            $query->when($filtres[$colonne] ?? null, fn (Builder $q, $valeur) => $q->where($colonne, $valeur));
        }

        $query->when($filtres['technicien_id'] ?? null, fn (Builder $q, $id) => $id === 'aucun'
            ? $q->whereNull('technicien_id')
            : $q->where('technicien_id', $id));

        $query->when($filtres['en_retard'] ?? null, fn (Builder $q) => $q->enRetard());

        $query->when($filtres['recherche'] ?? null, fn (Builder $q, $texte) => $q->whereLike('titre', "%{$texte}%"));
    }
}
