<?php
namespace App\Console\Commands;
use App\Jobs\SendTicketNotification;
use App\Models\AppNotification;
use App\Models\Ticket;
use App\Models\User;
use App\Services\SlaEngine;
use Illuminate\Console\Command;
class RecalculateSla extends Command {
    protected $signature='sla:recalculate';
    protected $description='Recalculate SLA breach flags and escalate newly breached tickets (once each)';
    public function handle(SlaEngine $sla): int {
        $breached=0;
        Ticket::whereIn('state',Ticket::OPEN_STATES)->chunkById(200,function ($tickets) use ($sla,&$breached) {
            foreach ($tickets as $ticket) {
                if (!$sla->recalculate($ticket)) continue;
                $breached++;
                if ($ticket->escalated_at) continue; // escalate once
                $ticket->escalated_at=now();
                if ($ticket->priority>1) $ticket->priority-=1;
                $ticket->save();
                $ticket->activities()->create(['user_id'=>null,'visibility'=>'internal','kind'=>'escalation',
                    'body'=>'SLA breached — ticket escalated and priority raised.']);
                $recipients=array_filter([$ticket->assigned_to_id]);
                $leads=User::whereIn('role',['team_lead','admin'])->pluck('id')->all();
                SendTicketNotification::dispatch($ticket->id,'ticket.sla_breached',array_values(array_unique([...$recipients,...$leads])));
                foreach (array_unique([...$recipients,...$leads]) as $uid) {
                    AppNotification::notify($uid,'ticket.sla_breached','SLA breached: '.$ticket->number,$ticket->short_description,$ticket->id);
                }
            }
        });
        $this->info("SLA recalculation complete. New breaches: {$breached}");
        return self::SUCCESS;
    }
}
