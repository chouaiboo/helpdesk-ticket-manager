<?php
namespace App\Models;

use Database\Factories\TicketFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
class Ticket extends Model {
    /** @use HasFactory<TicketFactory> */ use HasFactory, SoftDeletes;
    public const TYPES=['incident','service_request','problem','change'];
    public const STATES=['new','assigned','in_progress','on_hold','resolved','closed','cancelled'];
    public const OPEN_STATES=['new','assigned','in_progress','on_hold'];
    public const PREFIXES=['incident'=>'INC','service_request'=>'REQ','problem'=>'PRB','change'=>'CHG'];
    protected $fillable=['number','type','short_description','description','category','subcategory','impact','urgency','priority','state','channel','caller_id','assigned_to_id','assignment_group_id','sla_response_due_at','sla_resolution_due_at','response_breached','resolution_breached','sla_paused','paused_seconds','pause_started_at','first_response_at','resolved_at','closed_at','escalated_at'];
    protected function casts(): array { return ['impact'=>'integer','urgency'=>'integer','priority'=>'integer','response_breached'=>'boolean','resolution_breached'=>'boolean','sla_paused'=>'boolean','paused_seconds'=>'integer','sla_response_due_at'=>'datetime','sla_resolution_due_at'=>'datetime','pause_started_at'=>'datetime','first_response_at'=>'datetime','resolved_at'=>'datetime','closed_at'=>'datetime','escalated_at'=>'datetime']; }
    protected static function booted(): void {
        static::creating(function (Ticket $ticket) {
            if (empty($ticket->number)) {
                $prefix=self::PREFIXES[$ticket->type] ?? 'INC';
                $last=static::withTrashed()->where('type',$ticket->type)->orderByDesc('id')->value('number');
                $seq=$last ? ((int) substr($last,3))+1 : 1;
                $ticket->number=$prefix.str_pad((string)$seq,7,'0',STR_PAD_LEFT);
            }
        });
    }
    public function caller(): BelongsTo { return $this->belongsTo(User::class,'caller_id'); }
    public function assignee(): BelongsTo { return $this->belongsTo(User::class,'assigned_to_id'); }
    public function assignmentGroup(): BelongsTo { return $this->belongsTo(AssignmentGroup::class); }
    public function activities(): HasMany { return $this->hasMany(TicketActivity::class)->latest(); }
    public function audits(): HasMany { return $this->hasMany(TicketAudit::class)->latest('id'); }
    public function attachments(): HasMany { return $this->hasMany(Attachment::class)->latest(); }
    public function kbArticles(): BelongsToMany { return $this->belongsToMany(KbArticle::class,'kb_article_ticket')->withTimestamps(); }
    public function scopeVisibleTo(Builder $q, User $user): Builder {
        if ($user->isLeadOrAbove()) return $q;
        if ($user->role==='agent') {
            $groupIds=$user->groups()->pluck('assignment_groups.id');
            return $q->where(fn($w)=>$w->where('caller_id',$user->id)->orWhere('assigned_to_id',$user->id)->orWhereIn('assignment_group_id',$groupIds));
        }
        return $q->where('caller_id',$user->id);
    }
    public function scopeFiltered(Builder $q, array $f, User $user): Builder {
        $q->visibleTo($user);
        if (!empty($f['search'])) { $s='%'.$f['search'].'%'; $q->where(fn($w)=>$w->where('number','like',$s)->orWhere('short_description','like',$s)->orWhere('description','like',$s)); }
        foreach (['type','state','category'] as $k) if (!empty($f[$k])) $q->where($k,$f[$k]);
        if (!empty($f['priority'])) $q->where('priority',(int)$f['priority']);
        if (!empty($f['group_id'])) $q->where('assignment_group_id',(int)$f['group_id']);
        if (!empty($f['assigned_to'])) $q->where('assigned_to_id',(int)$f['assigned_to']);
        $scope=$f['scope'] ?? 'all';
        if ($scope==='mine') $q->where(fn($w)=>$w->where('assigned_to_id',$user->id)->orWhere('caller_id',$user->id));
        if ($scope==='group' || $scope==='my_group') $q->whereIn('assignment_group_id',$user->groups()->pluck('assignment_groups.id'));
        if ($scope==='assigned_me') $q->where('assigned_to_id',$user->id);
        if ($scope==='opened_by_me') $q->where('caller_id',$user->id);
        if ($scope==='unassigned') $q->whereNull('assigned_to_id');
        if ($scope==='open') $q->whereNotIn('state',['resolved','closed','cancelled']);
        if ($scope==='high') $q->whereIn('priority',[1,2])->whereNotIn('state',['resolved','closed','cancelled']);
        if ($scope==='breached') $q->where(fn($w)=>$w->where('resolution_breached',true)->orWhere(fn($x)=>$x->whereNotNull('sla_resolution_due_at')->where('sla_resolution_due_at','<',now())->whereNotIn('state',['resolved','closed','cancelled'])));
        if ($scope==='near_breach') $q->whereNotNull('sla_resolution_due_at')->whereBetween('sla_resolution_due_at',[now(),now()->addHours(4)])->whereNotIn('state',['resolved','closed','cancelled']);
        return $q;
    }
    public function responseSlaState(): string {
        if ($this->first_response_at) return $this->response_breached ? 'breached' : 'met';
        if ($this->sla_paused) return 'paused';
        if ($this->response_breached || ($this->sla_response_due_at && now()->greaterThan($this->sla_response_due_at))) return 'breached';
        return 'ok';
    }
    public function resolutionSlaState(): string {
        if (in_array($this->state,['resolved','closed'],true)) return $this->resolution_breached ? 'breached' : 'met';
        if ($this->sla_paused) return 'paused';
        if ($this->resolution_breached || ($this->sla_resolution_due_at && now()->greaterThan($this->sla_resolution_due_at))) return 'breached';
        if ($this->sla_resolution_due_at && $this->created_at) {
            $total=$this->created_at->diffInSeconds($this->sla_resolution_due_at);
            if ($total>0 && $this->created_at->diffInSeconds(now()) >= 0.75*$total) return 'near_breach';
        }
        return 'ok';
    }
    public function slaState(): string {
        if (in_array($this->state,['resolved','closed'],true)) return $this->resolution_breached ? 'breached' : 'met';
        if ($this->sla_paused) return 'paused';
        if ($this->response_breached || $this->resolution_breached) return 'breached';
        if ($this->sla_resolution_due_at && $this->created_at) {
            $total=$this->created_at->diffInSeconds($this->sla_resolution_due_at);
            if ($total>0 && $this->created_at->diffInSeconds(now()) >= 0.75*$total) return 'near_breach';
            if (now()->greaterThan($this->sla_resolution_due_at)) return 'breached';
        }
        return 'ok';
    }
}

