<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
class KbArticle extends Model {
    use SoftDeletes;
    protected $fillable=['title','body','category','state','author_id','views','helpful_count'];
    protected function casts(): array { return ['views'=>'integer','helpful_count'=>'integer']; }
    public function author(): BelongsTo { return $this->belongsTo(User::class,'author_id'); }
    public function comments(): HasMany { return $this->hasMany(KbComment::class)->latest(); }
    public function flags(): HasMany { return $this->hasMany(KbFlag::class)->latest(); }
    public function tickets(): BelongsToMany { return $this->belongsToMany(Ticket::class,'kb_article_ticket')->withTimestamps(); }
}

