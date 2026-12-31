<?php

namespace App\Jobs;

use App\Models\TicketEvent;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class RecordTicketActivity implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public int $ticketId, public string $event, public ?string $detail = null) {}

    public function handle(): void
    {
        $entry = new TicketEvent;
        $entry->ticket_id = $this->ticketId;
        $entry->event = $this->event;
        $entry->detail = $this->detail;
        $entry->save();
    }
}
