<?php
namespace App\Observers;
use App\Models\Ticket;
use App\Models\SystemLog;
use App\Models\TicketAudit;
class TicketObserver {
    private const IGNORED=['updated_at','created_at'];
    public function created(Ticket $ticket): void {
        TicketAudit::create(['ticket_id'=>$ticket->id,'user_id'=>auth()->id(),'field'=>'created','old_value'=>null,'new_value'=>$ticket->number,'created_at'=>$ticket->created_at ?? now()]);
        if (auth()->id()) SystemLog::record('ticket.created', $ticket->number.' created: '.$ticket->short_description, 'ticket', $ticket->id);
    }
    public function updated(Ticket $ticket): void {
        foreach ($ticket->getChanges() as $field=>$new) {
            if (in_array($field,self::IGNORED,true)) continue;
            TicketAudit::create(['ticket_id'=>$ticket->id,'user_id'=>auth()->id(),'field'=>$field,
                'old_value'=>$this->stringify($ticket->getOriginal($field)),'new_value'=>$this->stringify($new),'created_at'=>$ticket->updated_at ?? now()]);
            if (auth()->id() && in_array($field,['state','assigned_to_id','assignment_group_id','priority'],true)) {
                SystemLog::record('ticket.'.$field, $ticket->number.' '.$field.': '.($this->stringify($ticket->getOriginal($field)) ?? '—').' → '.($this->stringify($new) ?? '—'), 'ticket', $ticket->id);
            }
        }
    }
    public function deleted(Ticket $ticket): void {
        TicketAudit::create(['ticket_id'=>$ticket->id,'user_id'=>auth()->id(),'field'=>'deleted','old_value'=>null,'new_value'=>'soft_deleted','created_at'=>$ticket->created_at ?? now()]);
    }
    private function stringify($v): ?string {
        if ($v===null) return null;
        if (is_bool($v)) return $v?'1':'0';
        if ($v instanceof \DateTimeInterface) return $v->format('Y-m-d H:i:s');
        return is_scalar($v)?(string)$v:json_encode($v);
    }
}
