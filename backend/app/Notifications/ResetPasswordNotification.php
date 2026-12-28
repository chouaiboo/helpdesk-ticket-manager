<?php
namespace App\Notifications;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
class ResetPasswordNotification extends Notification {
    public function __construct(private string $token) {}
    public function via(object $notifiable): array { return ['mail']; }
    public function toMail(object $notifiable): MailMessage {
        $base = rtrim((string) config('app.url'), '/');
        $url = $base.'/reset-password?token='.$this->token.'&email='.urlencode($notifiable->email);
        return (new MailMessage)
            ->subject('Reset your NorthDesk ITSM password')
            ->line('We received a request to reset your password.')
            ->action('Reset password', $url)
            ->line('This link expires in 60 minutes. If you did not request it, ignore this email.');
    }
}
