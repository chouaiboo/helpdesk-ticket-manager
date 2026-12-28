<?php
namespace App\Mail;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
class WeeklyReportMail extends Mailable {
    use Queueable, SerializesModels;
    public function __construct(public array $stats) {}
    public function envelope(): Envelope { return new Envelope(subject:'NorthDesk ITSM — weekly ticket report'); }
    public function content(): Content { return new Content(view:'emails.weekly-report'); }
}
