<?php
namespace Database\Seeders;
use App\Http\Controllers\Api\Admin\ConfigController;
use App\Models\AssignmentGroup;
use App\Models\BusinessCalendar;
use App\Models\Category;
use App\Models\EmailTemplate;
use App\Models\KbArticle;
use App\Models\SlaDefinition;
use App\Models\SystemConfig;
use App\Models\Ticket;
use App\Models\User;
use App\Services\PriorityMatrix;
use App\Services\SlaEngine;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Demo seed data for NorthDesk ITSM. Idempotent-ish: reference data uses
 * updateOrCreate and demo tickets/articles are only created when absent,
 * so re-running `php artisan db:seed` does not duplicate them.
 * Demo password: env DEMO_USER_PASSWORD, default "password" (local demo only; set a strong value when hosted).
 */
class DatabaseSeeder extends Seeder {
    public function run(): void {
        $password=Hash::make(env('DEMO_USER_PASSWORD','password'));
        $mkUser=fn(string $name,string $email,string $role)=>User::updateOrCreate(
            ['email'=>$email],['name'=>$name,'password'=>$password,'role'=>$role,'is_active'=>true,'email_verified_at'=>now()]);
        $admin=$mkUser('Othmane Rmaily',env('ADMIN_EMAIL','admin@itsm.local'),'admin');
        $lead=$mkUser('Lina Lead','lead@itsm.local','team_lead');
        $agent=$mkUser('Adam Agent','agent@itsm.local','agent');
        $agent2=$mkUser('Sara Agent','agent2@itsm.local','agent');
        $agent3=$mkUser('Yassine Support','agent3@itsm.local','agent');
        $agent4=$mkUser('Nora Support','agent4@itsm.local','agent');
        $user=$mkUser('Omar Enduser','user@itsm.local','end_user');
        $callers=collect([$user,
            $mkUser('Meryem Caller','meryem@itsm.local','end_user'),
            $mkUser('Karim Caller','karim@itsm.local','end_user'),
            $mkUser('Salma Caller','salma@itsm.local','end_user'),
            $mkUser('Hicham Caller','hicham@itsm.local','end_user')]);
        $agents=collect([$agent,$agent2,$agent3,$agent4,$lead]);

        $groupDefs=[
            'Service Desk'=>[$agent,$agent2,$lead],
            'Infrastructure'=>[$agent3,$lead],
            'Applications'=>[$agent4,$agent2],
            'Security'=>[$agent3,$agent4,$lead],
        ];
        $groups=collect();
        foreach ($groupDefs as $name=>$members) {
            $group=AssignmentGroup::updateOrCreate(['name'=>$name],['description'=>$name.' queue','is_active'=>true]);
            $group->members()->syncWithoutDetaching(collect($members)->pluck('id')->all());
            $groups->push($group);
        }

        foreach ([
            ['Hardware','Laptop'],['Hardware','Printer'],['Software','Operating system'],['Software','Business application'],
            ['Network','VPN'],['Network','Wi-Fi'],['Access','Account locked'],['Access','Permissions'],
            ['Email','Mailbox'],['Email','Spam'],['Facilities','Desk move'],['Change','Planned maintenance'],
        ] as [$cat,$sub]) Category::updateOrCreate(['name'=>$cat,'subcategory'=>$sub],['is_active'=>true]);

        $calendar=BusinessCalendar::updateOrCreate(['name'=>'Standard business hours'],[
            'working_days'=>[1,2,3,4,5],'start_time'=>'09:00:00','end_time'=>'17:00:00',
            'timezone'=>'Africa/Casablanca','is_default'=>true]);
        foreach ([['New Year','2026-01-01'],['Independence Manifesto Day','2026-01-11'],['Labour Day','2026-05-01'],
                  ['Throne Day','2026-07-30'],['Green March Day','2026-11-06'],['Independence Day','2026-11-18']] as [$name,$date]) {
            $calendar->holidays()->updateOrCreate(['date'=>$date],['name'=>$name]);
        }

        // Response / resolution targets (business minutes) per priority.
        $targets=[1=>[30,240],2=>[60,480],3=>[240,1440],4=>[480,2880],5=>[1440,7200]];
        foreach (Ticket::TYPES as $type) {
            foreach ($targets as $priority=>[$response,$resolution]) {
                $factor=$type==='change'?2:($type==='problem'?2:1);
                SlaDefinition::updateOrCreate(['type'=>$type,'priority'=>$priority],[
                    'response_minutes'=>$response*$factor,'resolution_minutes'=>$resolution*$factor,
                    'pause_on_hold'=>true,'business_calendar_id'=>$calendar->id,'is_active'=>true]);
            }
        }

        foreach ([
            'ticket.created'=>['[{{number}}] Ticket received: {{short_description}}',"Hello,\n\nYour ticket {{number}} ({{short_description}}) has been received and is now {{state}}.\nPriority: {{priority}}\n\nWe will keep you updated."],
            'ticket.assigned'=>['[{{number}}] Assigned to you: {{short_description}}',"Hello {{assignee}},\n\nTicket {{number}} ({{short_description}}) has been assigned to you.\nPriority: {{priority}} · Group: {{group}}"],
            'ticket.state_changed'=>['[{{number}}] Status update: {{state}}',"Hello,\n\nTicket {{number}} ({{short_description}}) is now {{state}}."],
            'ticket.sla_breached'=>['[{{number}}] SLA breached: {{short_description}}',"Attention,\n\nTicket {{number}} ({{short_description}}) has breached its SLA and was escalated.\nAssignee: {{assignee}} · Priority: {{priority}}"],
        ] as $event=>[$subject,$body]) {
            EmailTemplate::updateOrCreate(['event'=>$event],['subject'=>$subject,'body'=>$body,'is_active'=>true]);
        }
        foreach (ConfigController::DEFAULTS as $key=>$value) {
            SystemConfig::updateOrCreate(['key'=>$key],['value'=>$value]);
        }

        if (KbArticle::count()===0) {
            $articles=[
                ['How to reset your password','Access','Open the account portal, choose "Forgot password", follow the emailed link and pick a password of at least 12 characters. If the link expires, request a new one.'],
                ['Connecting to the VPN from home','Network','Install the VPN client, sign in with your work account, approve the MFA prompt and select the Casablanca gateway. Reconnect if the tunnel drops.'],
                ['Fixing a printer that shows offline','Hardware','Check power and paper, restart the print spooler service, then remove and re-add the printer from Settings. Escalate if the queue still stalls.'],
                ['Requesting access to a shared folder','Access','Raise a service request naming the folder and the business reason. Your manager and the folder owner must approve before access is granted.'],
                ['Outlook keeps asking for credentials','Email','Clear saved credentials in Credential Manager, restart Outlook and sign in again with MFA. If it persists, recreate the mail profile.'],
                ['Laptop battery drains quickly','Hardware','Check battery health in Settings, lower screen brightness, and close background apps. Batteries below 70% health are replaced by the service desk.'],
                ['Joining a video meeting from a room system','Software','Tap the meeting link on the room panel or enter the meeting ID manually. Test audio before participants join.'],
                ['What to do if you clicked a suspicious link','Security','Disconnect from the network, do not enter credentials, and call the service desk immediately so the security team can investigate.'],
                ['Setting up MFA on a new phone','Access','Sign in to the account portal, open Security, add an authenticator app and scan the QR code. Keep backup codes somewhere safe.'],
                ['Wi-Fi drops in meeting rooms','Network','Note the room and time, try the 5 GHz network, and report repeated drops so infrastructure can survey coverage.'],
                ['Installing approved software','Software','Use the company software catalogue. Anything outside the catalogue needs a service request with manager approval.'],
                ['Backing up files before a laptop swap','Hardware','Sync Documents to the company drive, export browser bookmarks, and confirm the backup completed before handing the device in.'],
            ];
            foreach ($articles as $i=>[$title,$cat,$body]) {
                KbArticle::create(['title'=>$title,'body'=>$body,'category'=>$cat,
                    'state'=>$i<9?'published':($i===9?'in_review':'draft'),
                    'author_id'=>$agents[$i % $agents->count()]->id,
                    'views'=>random_int(5,400),'helpful_count'=>random_int(0,60)]);
            }
        }

        if (Ticket::count()>=200) return;
        $subjects=[
            'incident'=>['Laptop will not boot','VPN disconnects every few minutes','Outlook cannot send email','Printer offline on floor 3','Account locked after password change','Wi-Fi drops in meeting room B','Business app throws 500 error','Monitor flickers intermittently'],
            'service_request'=>['New laptop for onboarding','Access to finance shared folder','Install design software','Mailbox quota increase','New starter accounts','Desk phone replacement','Software licence request','Meeting room equipment'],
            'problem'=>['Recurring VPN outages on Mondays','Repeated mailbox corruption','Intermittent app slowness at peak','Frequent printer spooler crashes'],
            'change'=>['Upgrade database server','Patch firewall firmware','Migrate file shares','Roll out new VPN client','Update SSO configuration'],
        ];
        $categories=[['Hardware','Laptop'],['Network','VPN'],['Email','Mailbox'],['Access','Permissions'],['Software','Business application'],['Hardware','Printer'],['Network','Wi-Fi'],['Access','Account locked']];
        $states=['new','assigned','in_progress','in_progress','on_hold','resolved','resolved','closed','closed','cancelled'];
        $sla=app(SlaEngine::class);
        for ($i=0;$i<200;$i++) {
            $type=Ticket::TYPES[$i % 4];
            $impact=random_int(1,3); $urgency=random_int(1,3);
            $state=$states[array_rand($states)];
            $priority=PriorityMatrix::priority($impact,$urgency);
            $isOpen=in_array($state,Ticket::OPEN_STATES,true);
            if ($isOpen) {
                // Open tickets are recent, scaled by priority so most are
                // still inside SLA; ~8% are deliberately aged into breach.
                $maxAgeHours=[1=>3,2=>9,3=>60,4=>110,5=>144][$priority];
                $createdAt=now()->subMinutes(random_int(5,$maxAgeHours*60));
                if (random_int(1,100)<=8) $createdAt=now()->subDays(random_int(4,10));
            } else {
                // Resolved/closed/cancelled spread over the past month.
                $createdAt=now()->subDays(random_int(2,30))->subMinutes(random_int(0,600));
            }
            [$cat,$sub]=$categories[array_rand($categories)];
            $ticket=new Ticket([
                'type'=>$type,
                'short_description'=>$subjects[$type][array_rand($subjects[$type])],
                'description'=>'Reported by the caller. Initial triage notes are in the activity stream.',
                'category'=>$cat,'subcategory'=>$sub,'impact'=>$impact,'urgency'=>$urgency,
                'priority'=>$priority,
                'state'=>$state,'channel'=>['portal','email','phone','chat','api'][array_rand([0,1,2,3,4])],
                'caller_id'=>$callers->random()->id,
                'assigned_to_id'=>$state==='new'?null:$agents->random()->id,
                'assignment_group_id'=>$groups->random()->id,
            ]);
            $ticket->created_at=$createdAt; $ticket->updated_at=$createdAt;
            $ticket->save();
            $sla->attachSlas($ticket,$createdAt);
            if ($state!=='new' && $ticket->sla_response_due_at) {
                // First response usually inside the response target.
                $window=max(60,(int)$createdAt->diffInSeconds($ticket->sla_response_due_at));
                $ticket->first_response_at=$createdAt->copy()->addSeconds((int)($window*random_int(10,80)/100));
                if ($ticket->first_response_at->greaterThan(now())) $ticket->first_response_at=now();
            }
            if (in_array($state,['resolved','closed'],true) && $ticket->sla_resolution_due_at) {
                // ~90% resolved inside SLA, ~10% breached -> realistic compliance.
                $window=max(3600,(int)$createdAt->diffInSeconds($ticket->sla_resolution_due_at));
                $fraction=random_int(1,100)<=88 ? random_int(20,90)/100 : random_int(110,160)/100;
                $ticket->resolved_at=$createdAt->copy()->addSeconds((int)($window*$fraction));
                if ($ticket->resolved_at->greaterThan(now())) $ticket->resolved_at=now()->subHours(random_int(1,24));
                $ticket->resolution_breached=$ticket->resolved_at->greaterThan($ticket->sla_resolution_due_at);
                if ($state==='closed') $ticket->closed_at=$ticket->resolved_at->copy()->addDays(1);
                $ticket->updated_at=$ticket->resolved_at;
            }
            if ($isOpen && $ticket->sla_resolution_due_at && now()->greaterThan($ticket->sla_resolution_due_at)) {
                $ticket->resolution_breached=true;
                if (!$ticket->first_response_at) $ticket->response_breached=true;
            }
            if ($isOpen && $state!=='on_hold' && $priority<=3 && !$ticket->resolution_breached && random_int(1,100)<=12 && $ticket->sla_resolution_due_at) {
                // A handful deliberately in the near-breach band (>=75% elapsed).
                $window=max(3600,(int)$createdAt->diffInSeconds($ticket->sla_resolution_due_at));
                $ticket->created_at=now()->subSeconds((int)($window*0.88));
                $ticket->sla_resolution_due_at=now()->addMinutes(random_int(20,180));
            }
            if ($state==='on_hold') { $ticket->sla_paused=true; $ticket->pause_started_at=now()->subHours(random_int(1,20)); $ticket->resolution_breached=false; }
            $ticket->saveQuietly();
            // Audit/activity timestamps must match the (possibly re-aged) ticket.
            \App\Models\TicketAudit::where('ticket_id',$ticket->id)->where('field','created')
                ->update(['created_at'=>$ticket->created_at]);
            $createdAt=$ticket->created_at;
            $ticket->activities()->create(['user_id'=>$ticket->caller_id,'visibility'=>'customer','kind'=>'created','body'=>'Ticket created via '.$ticket->channel.'.','created_at'=>$createdAt,'updated_at'=>$createdAt]);
            if ($ticket->assigned_to_id) {
                $ticket->activities()->create(['user_id'=>$ticket->assigned_to_id,'visibility'=>'internal','kind'=>'work_note','body'=>'Triaged and investigating. Checked recent changes and known errors.','created_at'=>$createdAt->copy()->addHour()->min(now()),'updated_at'=>$createdAt->copy()->addHour()->min(now())]);
                $ticket->activities()->create(['user_id'=>$ticket->assigned_to_id,'visibility'=>'customer','kind'=>'comment','body'=>'Thanks for reporting this — we are looking into it and will update you here.','created_at'=>$createdAt->copy()->addHours(2)->min(now()),'updated_at'=>$createdAt->copy()->addHours(2)->min(now())]);
            }
        }
    }
}
