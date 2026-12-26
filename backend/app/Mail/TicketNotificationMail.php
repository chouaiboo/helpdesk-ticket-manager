<?php
namespace App\Mail;
use App\Models\EmailTemplate;
use App\Models\Ticket;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
class TicketNotificationMail extends Mailable {
    use Queueable, SerializesModels;
    public string $renderedSubject; public string $renderedBody;
    public function __construct(public Ticket $ticket, public string $event) {
        $template=EmailTemplate::where('event',$event)->where('is_active',true)->first();
        $vars=['{{number}}'=>$ticket->number,'{{short_description}}'=>$ticket->short_description,
            '{{state}}'=>$ticket->state,'{{priority}}'=>(string)$ticket->priority,'{{type}}'=>$ticket->type,
            '{{caller}}'=>$ticket->caller?->name ?? '','{{assignee}}'=>$ticket->assignee?->name ?? 'Unassigned',
            '{{group}}'=>$ticket->assignmentGroup?->name ?? ''];
        $this->renderedSubject=strtr($template?->subject ?? "[{$ticket->number}] {$ticket->short_description}",$vars);
        $this->renderedBody=strtr($template?->body ?? "Ticket {$ticket->number} was updated. State: {$ticket->state}.",$vars);
    }
    public function envelope(): Envelope { return new Envelope(subject:$this->renderedSubject); }
    public function content(): Content { return new Content(view:'emails.ticket-notification'); }
}
