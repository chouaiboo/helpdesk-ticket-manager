<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\AssignmentGroup;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
class DashboardController extends Controller {
    public function summary(Request $request): JsonResponse {
        $user=$request->user();
        $visible=fn()=>Ticket::visibleTo($user);
        $open=fn()=>Ticket::visibleTo($user)->whereIn('state',Ticket::OPEN_STATES);
        $byPriority=[]; for ($p=1;$p<=5;$p++) $byPriority[(string)$p]=(clone $open())->where('priority',$p)->count();
        $byState=[]; foreach (Ticket::OPEN_STATES as $s) $byState[$s]=$open()->where('state',$s)->count();
        $byGroup=AssignmentGroup::orderBy('name')->get()->map(fn($g)=>['group_id'=>$g->id,'name'=>$g->name,
            'count'=>$open()->where('assignment_group_id',$g->id)->count()])->all();
        $ungrouped=$open()->whereNull('assignment_group_id')->count();
        if ($ungrouped>0) $byGroup[]=['group_id'=>null,'name'=>'Ungrouped','count'=>$ungrouped];
        $resolved=$visible()->whereNotNull('resolved_at')->whereNotNull('sla_resolution_due_at')
            ->whereExists(fn($q)=>$q->select(DB::raw(1))->from('sla_definitions')
                ->whereColumn('sla_definitions.type','tickets.type')
                ->whereColumn('sla_definitions.priority','tickets.priority')
                ->where('sla_definitions.is_active',true));
        $resolvedCount=(clone $resolved)->count();
        $metCount=(clone $resolved)->where('resolution_breached',false)->count();
        $avgHours=null;
        if ($resolvedCount>0) {
            // Portable across MySQL/SQLite: average in PHP over a bounded window.
            $rows=(clone $resolved)->latest('resolved_at')->limit(1000)->get(['created_at','resolved_at']);
            $avgHours=round($rows->avg(fn($t)=>$t->created_at->diffInMinutes($t->resolved_at)/60),2);
        }
        $trend=[];
        for ($i=13;$i>=0;$i--) {
            $day=now()->subDays($i)->startOfDay();
            $trend[]=['date'=>$day->format('Y-m-d'),
                'created'=>$visible()->whereBetween('created_at',[$day,$day->copy()->endOfDay()])->count(),
                'resolved'=>$visible()->whereBetween('resolved_at',[$day,$day->copy()->endOfDay()])->count()];
        }
        $nearBreach=$open()->where('sla_paused',false)->where('resolution_breached',false)->get()
            ->filter(fn($t)=>$t->slaState()==='near_breach')->count();
        return response()->json([
            'open_by_priority'=>$byPriority,'open_by_state'=>$byState,'open_by_group'=>$byGroup,
            'sla_compliance_percent'=>$resolvedCount?round($metCount/$resolvedCount*100,1):100.0,'sla_covered_resolved'=>$resolvedCount,
            'avg_resolution_hours'=>$avgHours ?? 0,'trend'=>$trend,
            'totals'=>['open'=>$open()->count(),
                'breached'=>$open()->where(fn($q)=>$q->where('response_breached',true)->orWhere('resolution_breached',true))->count(),
                'near_breach'=>$nearBreach,
                'unassigned'=>$open()->whereNull('assigned_to_id')->count()],
        ]);
    }
}
