<?php
namespace App\Services;
use App\Jobs\SendTicketNotification;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class TicketStateMachine {
    public const TRANSITIONS=[
        'new'=>['assigned','cancelled'],
        'assigned'=>['in_progress','on_hold','cancelled'],
        'in_progress'=>['on_hold','resolved','cancelled'],
        'on_hold'=>['in_progress','resolved','cancelled'],
        'resolved'=>['closed','in_progress'],
        'closed'=>[],
        'cancelled'=>[],
    ];
    public function __construct(private SlaEngine $sla) {}
    public function canTransition(string $from, string $to): bool {
        return in_array($to,self::TRANSITIONS[$from] ?? [],true);
    }
    public function transition(Ticket $ticket, string $to, User $actor, ?string $note=null): Ticket {
        $from=$ticket->state;
        if (!$this->canTransition($from,$to)) {
            throw ValidationException::withMessages(['state'=>["Cannot move a ticket from {$from} to {$to}."]]);
        }
        if ($to==='on_hold') $this->sla->pause($ticket);
        if ($from==='on_hold' && $to!=='on_hold') $this->sla->resume($ticket);
        $ticket->state=$to;
        if ($to==='resolved') $ticket->resolved_at=now();
        if ($to==='in_progress' && $from==='resolved') $ticket->resolved_at=null; // reopen
        if ($to==='closed') { $ticket->closed_at=now(); $ticket->resolved_at ??= now(); }
        if ($to==='cancelled') $ticket->closed_at=now();
        $ticket->save();
        $ticket->activities()->create(['user_id'=>$actor->id,'visibility'=>'customer','kind'=>'state_change',
            'body'=>$note ?: "State changed from {$from} to {$to}."]);
        $recipients=array_filter([$ticket->caller_id,$ticket->assigned_to_id]);
        if ($recipients) SendTicketNotification::dispatch($ticket->id,'ticket.state_changed',array_values(array_unique($recipients)));
        return $ticket->fresh();
    }
}
