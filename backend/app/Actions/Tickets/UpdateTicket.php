<?php

namespace App\Actions\Tickets;

use App\Domain\Tickets\SlaStrategy;
use App\Domain\Tickets\TicketPriority;
use App\Domain\Tickets\TicketStatus;
use App\Jobs\RecordTicketActivity;
use App\Models\Ticket;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UpdateTicket
{
    public function __construct(private SlaStrategy $sla) {}

    public function execute(Ticket $ticket, array $data): Ticket
    {
        return DB::transaction(function () use ($ticket, $data) {
            $ticket = Ticket::query()->lockForUpdate()->findOrFail($ticket->id);
            if ($ticket->status === TicketStatus::Closed) {
                throw ValidationException::withMessages(['status' => 'Un ticket fermé ne peut plus être modifié.']);
            }
            foreach (['title', 'description', 'category_id'] as $field) {
                if (array_key_exists($field, $data)) {
                    $ticket->{$field} = $data[$field];
                }
            }
            if (isset($data['priority'])) {
                $ticket->priority = TicketPriority::from($data['priority']);
                $ticket->due_at = $this->sla->dueAt($ticket->priority, $ticket->created_at->toDateTimeImmutable());
            }
            $ticket->save();
            RecordTicketActivity::dispatch($ticket->id, 'updated')->afterCommit();

            return $ticket->load('category');
        });
    }
}
