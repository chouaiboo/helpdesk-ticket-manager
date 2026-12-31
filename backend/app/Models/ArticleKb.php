<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['titre', 'solution'])]
class ArticleKb extends Model
{
    protected $table = 'articles_kb';

    public function auteur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'auteur_id');
    }

    /** Tickets résolus grâce à cet article. */
    public function tickets(): HasMany
    {
        return $this->hasMany(Ticket::class);
    }
}
