<?php
namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
class User extends Authenticatable {
    /** @use HasFactory<UserFactory> */ use HasApiTokens, HasFactory, Notifiable, SoftDeletes;
    protected $fillable = ['name','email','password','role','is_active'];
    protected $hidden = ['password','remember_token'];
    protected function casts(): array { return ['email_verified_at'=>'datetime','password'=>'hashed','is_active'=>'boolean']; }
    public function groups(): BelongsToMany { return $this->belongsToMany(AssignmentGroup::class,'assignment_group_user')->withPivot('last_assigned_at')->withTimestamps(); }
    public function calledTickets(): HasMany { return $this->hasMany(Ticket::class,'caller_id'); }
    public function assignedTickets(): HasMany { return $this->hasMany(Ticket::class,'assigned_to_id'); }
    public function sendPasswordResetNotification($token): void { $this->notify(new \App\Notifications\ResetPasswordNotification($token)); }
    public function isAdmin(): bool { return $this->role==='admin'; }
    public function isLeadOrAbove(): bool { return in_array($this->role,['team_lead','admin'],true); }
    public function isAgentOrAbove(): bool { return in_array($this->role,['agent','team_lead','admin'],true); }
}

