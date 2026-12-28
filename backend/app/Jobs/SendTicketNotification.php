<?php
namespace App\Jobs;
use App\Mail\TicketNotificationMail;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;
class SendTicketNotification implements ShouldQueue {
    use Queueable;
    public int $tries=3;
    /** @param int[] $recipientIds */
    public function __construct(public int $ticketId, public string $event, public array $recipientIds) {}
    public function handle(): void {
        $ticket=Ticket::with(['caller','assignee','assignmentGroup'])->find($this->ticketId);
        if (!$ticket) return;
        foreach (User::whereIn('id',$this->recipientIds)->where('is_active',true)->get() as $user) {
            Mail::to($user->email)->send(new TicketNotificationMail($ticket,$this->event));
        }
    }
}
