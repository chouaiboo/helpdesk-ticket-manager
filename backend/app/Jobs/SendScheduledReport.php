<?php
namespace App\Jobs;
use App\Mail\WeeklyReportMail;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;
class SendScheduledReport implements ShouldQueue {
    use Queueable;
    public function handle(): void {
        $stats=[
            'created'=>Ticket::where('created_at','>=',now()->subWeek())->count(),
            'resolved'=>Ticket::where('resolved_at','>=',now()->subWeek())->count(),
            'open'=>Ticket::whereIn('state',Ticket::OPEN_STATES)->count(),
            'breached'=>Ticket::whereIn('state',Ticket::OPEN_STATES)->where(fn($q)=>$q->where('response_breached',true)->orWhere('resolution_breached',true))->count(),
        ];
        foreach (User::whereIn('role',['team_lead','admin'])->where('is_active',true)->get() as $user) {
            Mail::to($user->email)->send(new WeeklyReportMail($stats));
        }
    }
}
