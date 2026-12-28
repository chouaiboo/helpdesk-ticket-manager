<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\AssignTicketRequest;
use App\Http\Requests\StoreActivityRequest;
use App\Http\Requests\StoreTicketRequest;
use App\Http\Requests\TransitionTicketRequest;
use App\Http\Requests\UpdateTicketRequest;
use App\Http\Resources\ActivityResource;
use App\Http\Resources\KbArticleResource;
use App\Http\Resources\TicketResource;
use App\Jobs\SendTicketNotification;
use App\Models\AppNotification;
use App\Models\AssignmentGroup;
use App\Models\Ticket;
use App\Services\AssignmentService;
use App\Services\PriorityMatrix;
use App\Services\SlaEngine;
use App\Services\TicketStateMachine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TicketController extends Controller {
    public function __construct(private SlaEngine $sla) {}
    private function load(Ticket $ticket): Ticket {
        return $ticket->load(['caller','assignee','assignmentGroup'])->loadCount('activities');
    }
    public function index(Request $request) {
        $data=$request->validate(['search'=>['nullable','string'],'type'=>['nullable','string'],'state'=>['nullable','string'],
            'priority'=>['nullable','integer'],'group_id'=>['nullable','integer'],'assigned_to'=>['nullable','integer'],
            'scope'=>['nullable','in:mine,group,all,open,my_group,unassigned,breached,near_breach,assigned_me,opened_by_me,high'],'page'=>['nullable','integer','min:1'],'per_page'=>['nullable','integer','between:1,100']]);
        $tickets=Ticket::filtered($data,$request->user())->with(['caller','assignee','assignmentGroup'])
            ->withCount('activities')->latest()->paginate($data['per_page'] ?? 25);
        return TicketResource::collection($tickets);
    }
    public function store(StoreTicketRequest $request): JsonResponse {
        $this->authorize('create',Ticket::class);
        $data=$request->validated();
        $user=$request->user();
        // End users can only open tickets for themselves.
        $data['caller_id']=$user->isAgentOrAbove() ? ($data['caller_id'] ?? $user->id) : $user->id;
        $data['channel'] ??= 'portal';
        $data['priority']=PriorityMatrix::priority($data['impact'],$data['urgency']);
        // Default path ("Auto (Service Desk)"): always land in a group queue.
        if (empty($data['assignment_group_id'])) {
            $data['assignment_group_id']=(AssignmentGroup::where('name','Service Desk')->first()
                ?? AssignmentGroup::orderBy('id')->first())?->id;
        }
        $data['state']=!empty($data['assigned_to_id'])?'assigned':'new';
        $ticket=new Ticket($data);
        $ticket->save();
        $this->sla->attachSlas($ticket,$ticket->created_at);
        $ticket->save();
        $ticket->activities()->create(['user_id'=>$user->id,'visibility'=>'customer','kind'=>'created','body'=>'Ticket created.']);
        if (!$ticket->assigned_to_id && $ticket->assignment_group_id) {
            $assignee=app(AssignmentService::class)->leastLoadedMember(AssignmentGroup::find($ticket->assignment_group_id));
            if ($assignee) { $ticket->assigned_to_id=$assignee->id; $ticket->state='assigned'; $ticket->save(); }
        }
        SendTicketNotification::dispatch($ticket->id,'ticket.created',[$ticket->caller_id]);
        if ($ticket->assigned_to_id) SendTicketNotification::dispatch($ticket->id,'ticket.assigned',[$ticket->assigned_to_id]);
        return response()->json(['data'=>new TicketResource($this->load($ticket))],201);
    }
    public function show(Ticket $ticket): JsonResponse {
        $this->authorize('view',$ticket);
        // Per-user history: remember this ticket for "recently viewed".
        \Illuminate\Support\Facades\DB::table('user_ticket_views')->updateOrInsert(
            ['user_id'=>request()->user()->id,'ticket_id'=>$ticket->id],
            ['viewed_at'=>now()]);
        return response()->json(['data'=>new TicketResource($this->load($ticket))]);
    }
    public function recent(Request $request): JsonResponse {
        $rows=\Illuminate\Support\Facades\DB::table('user_ticket_views')
            ->where('user_id',$request->user()->id)->orderByDesc('viewed_at')->limit(10)->get();
        $tickets=Ticket::with(['caller','assignee','assignmentGroup'])->withCount('activities')
            ->whereIn('id',$rows->pluck('ticket_id'))->get()->keyBy('id');
        $data=$rows->map(function ($r) use ($tickets) {
            $t=$tickets->get($r->ticket_id); if (!$t) return null;
            return array_merge((new TicketResource($t))->resolve(), ['viewed_at'=>$r->viewed_at]);
        })->filter()->values();
        return response()->json(['data'=>$data]);
    }
    public function update(UpdateTicketRequest $request, Ticket $ticket): JsonResponse {
        $this->authorize('update',$ticket);
        $data=$request->validated();
        if (!$request->user()->isAgentOrAbove()) unset($data['assigned_to_id'],$data['assignment_group_id']);
        $ticket->fill($data);
        if ($ticket->isDirty(['impact','urgency'])) $ticket->priority=PriorityMatrix::priority($ticket->impact,$ticket->urgency);
        $ticket->save();
        return response()->json(['data'=>new TicketResource($this->load($ticket))]);
    }
    public function destroy(Ticket $ticket): JsonResponse {
        $this->authorize('delete',$ticket);
        $ticket->delete();
        return response()->json(['message'=>'Ticket deleted.']);
    }
    public function transition(TransitionTicketRequest $request, Ticket $ticket, TicketStateMachine $machine): JsonResponse {
        $this->authorize('transition',$ticket);
        $ticket=$machine->transition($ticket,$request->state,$request->user(),$request->note);
        if (in_array($ticket->state,['resolved','closed'],true)) {
            AppNotification::notify($ticket->caller_id,'ticket.'.$ticket->state,
                $ticket->number.' '.$ticket->state, $ticket->short_description, $ticket->id);
        }
        return response()->json(['data'=>new TicketResource($this->load($ticket))]);
    }
    public function assign(AssignTicketRequest $request, Ticket $ticket, AssignmentService $assignment): JsonResponse {
        $this->authorize('assign',$ticket);
        $ticket=$assignment->assign($ticket,$request->assigned_to,$request->group_id,$request->strategy ?? 'manual');
        $ticket->activities()->create(['user_id'=>$request->user()->id,'visibility'=>'internal','kind'=>'assignment',
            'body'=>'Assigned to '.($ticket->assignee?->name ?? '—').($ticket->assignmentGroup?' ('.$ticket->assignmentGroup->name.')':'').'.']);
        AppNotification::notify($ticket->assigned_to_id,'ticket.assigned',
            $ticket->number.' assigned to you', $ticket->short_description, $ticket->id);
        return response()->json(['data'=>new TicketResource($this->load($ticket))]);
    }
    public function activity(Request $request, Ticket $ticket) {
        $this->authorize('view',$ticket);
        $query=$ticket->activities()->with('user');
        if (!$request->user()->isAgentOrAbove()) $query->where('visibility','customer');
        return ActivityResource::collection($query->paginate(50));
    }
    public function storeActivity(StoreActivityRequest $request, Ticket $ticket): JsonResponse {
        $this->authorize('view',$ticket);
        $visibility=$request->visibility;
        if (!$request->user()->isAgentOrAbove()) $visibility='customer'; // end users cannot post internal notes
        $activity=$ticket->activities()->create(['user_id'=>$request->user()->id,'visibility'=>$visibility,'kind'=>'comment','body'=>$request->body]);
        if ($request->user()->isAgentOrAbove() && !$ticket->first_response_at && $visibility==='customer') {
            $ticket->first_response_at=now(); $ticket->save();
        }
        AppNotification::notify($ticket->assigned_to_id,'ticket.comment',
            'New comment on '.$ticket->number, mb_strimwidth($request->body,0,120,'…'), $ticket->id);
        if ($visibility==='customer') {
            AppNotification::notify($ticket->caller_id,'ticket.comment',
                'Update on '.$ticket->number, mb_strimwidth($request->body,0,120,'…'), $ticket->id);
        }
        return response()->json(['data'=>new ActivityResource($activity->load('user'))],201);
    }
    public function attachments(Ticket $ticket): JsonResponse {
        $this->authorize('view',$ticket);
        return response()->json(['data'=>$ticket->attachments()->latest()->get()->map(fn($a)=>[
            'id'=>$a->id,'name'=>$a->original_name,'original_name'=>$a->original_name,'mime_type'=>$a->mime_type,'size'=>$a->size,
            'created_at'=>$a->created_at?->toIso8601String()])]);
    }
    public function storeAttachment(Request $request, Ticket $ticket): JsonResponse {
        $this->authorize('view',$ticket);
        $request->validate(['file'=>['required','file','max:10240','mimes:pdf,png,jpg,jpeg,gif,txt,log,csv,doc,docx,xls,xlsx,zip']]);
        $file=$request->file('file');
        $path=$file->store("attachments/{$ticket->id}",'local');
        $attachment=$ticket->attachments()->create(['uploaded_by'=>$request->user()->id,'original_name'=>$file->getClientOriginalName(),
            'path'=>$path,'mime_type'=>$file->getClientMimeType(),'size'=>$file->getSize()]);
        $ticket->activities()->create(['user_id'=>$request->user()->id,'visibility'=>'customer','kind'=>'attachment',
            'body'=>'Attached '.$file->getClientOriginalName()]);
        return response()->json(['data'=>['id'=>$attachment->id,'name'=>$attachment->original_name,'original_name'=>$attachment->original_name,'mime_type'=>$attachment->mime_type,'size'=>$attachment->size,'created_at'=>$attachment->created_at?->toIso8601String()]],201);
    }
    public function kb(Ticket $ticket) {
        $this->authorize('view',$ticket);
        return KbArticleResource::collection($ticket->kbArticles()->with('author')->latest('kb_articles.created_at')->get());
    }
    public function audit(Request $request, Ticket $ticket) {
        $this->authorize('view',$ticket);
        abort_unless($request->user()->isAgentOrAbove(),403,'Audit trail is agent-only.');
        return response()->json($ticket->audits()->with('user')->paginate(100)->through(fn($a)=>[
            'id'=>$a->id,'field'=>$a->field,'old_value'=>$a->old_value,'new_value'=>$a->new_value,
            'actor'=>$a->user?['id'=>$a->user->id,'name'=>$a->user->name]:['id'=>0,'name'=>'System'],'user'=>$a->user?['id'=>$a->user->id,'name'=>$a->user->name]:null,
            'created_at'=>$a->created_at?->toIso8601String()]));
    }
}
