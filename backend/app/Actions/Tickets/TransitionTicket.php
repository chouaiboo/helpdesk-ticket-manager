<?php

namespace App\Actions\Tickets;

use App\Domain\Tickets\TicketStatus;
use App\Jobs\RecordTicketActivity;
use App\Models\Ticket;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TransitionTicket
{
    public function execute(Ticket $ticket, TicketStatus $next): Ticket
    {
        return DB::transaction(function () use ($ticket, $next) {
            $ticket = Ticket::query()->lockForUpdate()->findOrFail($ticket->id);
            if (! $ticket->status->canTransitionTo($next)) {
                throw ValidationException::withMessages(['status' => 'Cette transition est impossible.']);
            }
            $ticket->status = $next;
            $ticket->save();
            RecordTicketActivity::dispatch($ticket->id, 'status_changed', $next->value)->afterCommit();

            return $ticket->load('category');
        });
    }
}
