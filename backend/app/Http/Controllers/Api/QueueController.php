<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\AssignmentGroup;
use App\Models\SavedFilter;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class QueueController extends Controller {
    public function index(Request $request): JsonResponse {
        $user=$request->user();
        $groups=AssignmentGroup::with('members')->orderBy('name')->get()->map(function ($group) use ($user) {
            $base=Ticket::visibleTo($user)->where('assignment_group_id',$group->id)->whereIn('state',Ticket::OPEN_STATES);
            return ['id'=>$group->id,'group_id'=>$group->id,'name'=>$group->name,'description'=>$group->description,
                'members_count'=>$group->members->count(),
                'open_count'=>(clone $base)->count(),
                'unassigned_count'=>(clone $base)->whereNull('assigned_to_id')->count(),
                'breached_count'=>(clone $base)->where(fn($q)=>$q->where('response_breached',true)->orWhere('resolution_breached',true))->count(),
                'by_state'=>(clone $base)->selectRaw('state, count(*) as c')->groupBy('state')->pluck('c','state'),
                'by_priority'=>(clone $base)->selectRaw('priority, count(*) as c')->groupBy('priority')->pluck('c','priority')];
        });
        $filters=SavedFilter::where(fn($q)=>$q->where('user_id',$user->id)->orWhere('is_shared',true))->latest()->get()
            ->map(fn($f)=>['id'=>$f->id,'name'=>$f->name,'filters'=>$f->filters,'is_shared'=>(bool)$f->is_shared,'user_id'=>$f->user_id]);
        return response()->json(['data'=>$groups,'saved_filters'=>$filters]);
    }
}
