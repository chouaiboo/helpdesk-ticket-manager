<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
class AssignmentGroup extends Model {
    protected $fillable=['name','description','is_active'];
    protected function casts(): array { return ['is_active'=>'boolean']; }
    public function members(): BelongsToMany { return $this->belongsToMany(User::class,'assignment_group_user')->withPivot('last_assigned_at')->withTimestamps(); }
    public function tickets(): HasMany { return $this->hasMany(Ticket::class); }
}

