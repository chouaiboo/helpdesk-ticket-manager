<?php
namespace App\Services;
use App\Models\BusinessCalendar;
use App\Models\SlaDefinition;
use App\Models\Ticket;
use Carbon\Carbon;
use Carbon\CarbonInterface;

class SlaEngine {
    public function definitionFor(Ticket $ticket): ?SlaDefinition {
        return SlaDefinition::with('calendar.holidays')->where('type',$ticket->type)
            ->where('priority',$ticket->priority)->where('is_active',true)->first();
    }
    public function defaultCalendar(): ?BusinessCalendar {
        return BusinessCalendar::with('holidays')->where('is_default',true)->first()
            ?? BusinessCalendar::with('holidays')->first();
    }
    /** Set response/resolution due times from the matching definition + business calendar. */
    public function attachSlas(Ticket $ticket, ?CarbonInterface $from=null): Ticket {
        $def=$this->definitionFor($ticket);
        if (!$def) return $ticket;
        $calendar=$def->calendar ?? $this->defaultCalendar();
        $start=Carbon::parse($from ?? $ticket->created_at ?? now());
        $ticket->sla_response_due_at=$this->addBusinessMinutes($start,$def->response_minutes,$calendar);
        $ticket->sla_resolution_due_at=$this->addBusinessMinutes($start,$def->resolution_minutes,$calendar);
        return $ticket;
    }
    /** Add minutes counting only business time (working days, hours, holidays). */
    public function addBusinessMinutes(CarbonInterface $start, int $minutes, ?BusinessCalendar $calendar): Carbon {
        if (!$calendar) return Carbon::parse($start)->addMinutes($minutes);
        $tz=$calendar->timezone ?: 'Africa/Casablanca';
        $cursor=Carbon::parse($start)->setTimezone($tz);
        $workingDays=array_map('intval',$calendar->working_days ?: [1,2,3,4,5]);
        $holidays=$calendar->relationLoaded('holidays')
            ? $calendar->holidays->map(fn($h)=>Carbon::parse($h->date)->format('Y-m-d'))->all()
            : $calendar->holidays()->pluck('date')->map(fn($d)=>Carbon::parse($d)->format('Y-m-d'))->all();
        [$sh,$sm]=array_map('intval',explode(':',substr((string)$calendar->start_time,0,5)));
        [$eh,$em]=array_map('intval',explode(':',substr((string)$calendar->end_time,0,5)));
        $remaining=$minutes;
        for ($i=0;$i<730;$i++) {
            $isWorking=in_array($cursor->dayOfWeekIso,$workingDays,true) && !in_array($cursor->format('Y-m-d'),$holidays,true);
            if ($isWorking) {
                $dayStart=$cursor->copy()->setTime($sh,$sm);
                $dayEnd=$cursor->copy()->setTime($eh,$em);
                if ($cursor->lessThan($dayStart)) $cursor=$dayStart->copy();
                if ($cursor->lessThan($dayEnd)) {
                    $available=(int)$cursor->diffInMinutes($dayEnd);
                    if ($remaining<=$available) return $cursor->copy()->addMinutes($remaining)->setTimezone(config('app.timezone'));
                    $remaining-=$available;
                }
            }
            $cursor=$cursor->copy()->addDay()->setTime($sh,$sm);
        }
        return $cursor->setTimezone(config('app.timezone'));
    }
    public function pause(Ticket $ticket): void {
        $def=$this->definitionFor($ticket);
        if ($def && !$def->pause_on_hold) return;
        if (!$ticket->sla_paused) { $ticket->sla_paused=true; $ticket->pause_started_at=now(); }
    }
    public function resume(Ticket $ticket): void {
        if ($ticket->sla_paused && $ticket->pause_started_at) {
            $seconds=(int)$ticket->pause_started_at->diffInSeconds(now());
            $ticket->paused_seconds += $seconds;
            // Push both deadlines out by the paused wall-clock duration.
            if ($ticket->sla_response_due_at) $ticket->sla_response_due_at=$ticket->sla_response_due_at->copy()->addSeconds($seconds);
            if ($ticket->sla_resolution_due_at) $ticket->sla_resolution_due_at=$ticket->sla_resolution_due_at->copy()->addSeconds($seconds);
        }
        $ticket->sla_paused=false; $ticket->pause_started_at=null;
    }
    /** Recompute breach flags. Returns true when a new breach appeared. */
    public function recalculate(Ticket $ticket): bool {
        if ($ticket->sla_paused || in_array($ticket->state,['closed','cancelled'],true)) return false;
        $changed=false;
        if (!$ticket->first_response_at && $ticket->sla_response_due_at && now()->greaterThan($ticket->sla_response_due_at) && !$ticket->response_breached) {
            $ticket->response_breached=true; $changed=true;
        }
        if (!in_array($ticket->state,['resolved'],true) && $ticket->sla_resolution_due_at && now()->greaterThan($ticket->sla_resolution_due_at) && !$ticket->resolution_breached) {
            $ticket->resolution_breached=true; $changed=true;
        }
        if ($changed) $ticket->save();
        return $changed;
    }
    public function isNearBreach(Ticket $ticket): bool { return $ticket->slaState()==='near_breach'; }
}
