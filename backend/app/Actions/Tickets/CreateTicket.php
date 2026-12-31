<?php

namespace App\Actions\Tickets;

use App\Domain\Tickets\SlaStrategy;
use App\Domain\Tickets\TicketPriority;
use App\Domain\Tickets\TicketStatus;
use App\Jobs\RecordTicketActivity;
use App\Models\Ticket;
use DateTimeImmutable;
use Illuminate\Support\Facades\DB;

class CreateTicket
{
    public function __construct(private SlaStrategy $sla) {}

    public function execute(array $data): Ticket
    {
        return DB::transaction(function () use ($data) {
            $ticket = new Ticket;
            $ticket->title = $data['title'];
            $ticket->description = $data['description'];
            $ticket->category_id = $data['category_id'];
            $ticket->priority = TicketPriority::from($data['priority']);
            $ticket->status = TicketStatus::Open;
            $ticket->due_at = $this->sla->dueAt($ticket->priority, new DateTimeImmutable);
            $ticket->save();

            RecordTicketActivity::dispatch($ticket->id, 'created')->afterCommit();

            return $ticket->load('category');
        });
    }
}
