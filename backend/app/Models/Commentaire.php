<?php

namespace App\Models;

use App\Enums\Role;
use App\Enums\TypeCommentaire;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['texte', 'type'])]
class Commentaire extends Model
{
    protected function casts(): array
    {
        return ['type' => TypeCommentaire::class];
    }

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class);
    }

    public function auteur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /** Une note interne n'est jamais envoyée à un demandeur. */
    public function scopeVisiblesPar(Builder $query, User $user): void
    {
        if ($user->role === Role::Demandeur) {
            $query->where('type', TypeCommentaire::Client);
        }
    }
}
