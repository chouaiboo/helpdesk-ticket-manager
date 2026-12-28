<?php
namespace App\Console\Commands;
use App\Jobs\SendScheduledReport;
use Illuminate\Console\Command;
class SendWeeklyReport extends Command {
    protected $signature='reports:weekly';
    protected $description='Queue the weekly ticket report email to team leads and admins';
    public function handle(): int { SendScheduledReport::dispatch(); $this->info('Weekly report queued.'); return self::SUCCESS; }
}
