<?php
namespace App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Controller;
use App\Models\SystemLog;
use App\Models\TicketAudit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class SystemLogController extends Controller {
    public function index(Request $request): JsonResponse {
        $data = $request->validate([
            'search' => ['nullable','string'], 'action' => ['nullable','string'],
            'page' => ['nullable','integer','min:1'], 'per_page' => ['nullable','integer','between:1,100'],
        ]);
        // Unified journal: system events + ticket audit trail.
        $system = SystemLog::with('user:id,name,email,role')->latest('id')->limit(500)->get()->map(fn ($l) => [
            'id' => 'sys-'.$l->id, 'action' => $l->action, 'description' => $l->description,
            'entity' => $l->entity, 'entity_id' => $l->entity_id,
            'user' => $l->user ? ['id'=>$l->user->id,'name'=>$l->user->name,'email'=>$l->user->email,'role'=>$l->user->role] : null,
            'ip_address' => $l->ip_address, 'created_at' => $l->created_at?->toIso8601String(),
        ]);
        $userNames = \App\Models\User::pluck('name','id');
        $groupNames = \App\Models\AssignmentGroup::pluck('name','id');
        $fieldLabels = ['assigned_to_id'=>'assigned to','assignment_group_id'=>'group','caller_id'=>'caller',
            'state'=>'state','priority'=>'priority','created'=>'created','impact'=>'impact','urgency'=>'urgency'];
        $readable = function ($field, $value) use ($userNames,$groupNames) {
            if ($value === null || $value === '') return '—';
            if (in_array($field,['assigned_to_id','caller_id'],true)) return $userNames[(int)$value] ?? $value;
            if ($field === 'assignment_group_id') return $groupNames[(int)$value] ?? $value;
            return str_replace('_',' ',$value);
        };
        $audits = TicketAudit::with(['user:id,name,email,role','ticket:id,number'])->latest('id')->limit(500)->get()->map(fn ($a) => [
            'id' => 'audit-'.$a->id, 'action' => 'ticket.'.$a->field,
            'description' => trim(($a->ticket?->number ?? 'Ticket').' · '.($fieldLabels[$a->field] ?? str_replace('_',' ',$a->field)).': '.$readable($a->field,$a->old_value).' → '.$readable($a->field,$a->new_value)),
            'entity' => 'ticket', 'entity_id' => $a->ticket_id,
            'user' => $a->user ? ['id'=>$a->user->id,'name'=>$a->user->name,'email'=>$a->user->email,'role'=>$a->user->role] : null,
            'ip_address' => null, 'created_at' => $a->created_at?->toIso8601String(),
        ]);
        $all = $system->concat($audits)
            ->when(!empty($data['action']), fn ($c) => $c->filter(fn ($x) => str_starts_with($x['action'], $data['action'])))
            ->when(!empty($data['search']), fn ($c) => $c->filter(fn ($x) => str_contains(strtolower($x['description'].' '.$x['action'].' '.($x['user']['name'] ?? '')), strtolower($data['search']))))
            ->sortByDesc('created_at')->values();
        $per = $data['per_page'] ?? 25; $page = $data['page'] ?? 1;
        return response()->json([
            'data' => $all->slice(($page-1)*$per, $per)->values(),
            'meta' => ['current_page'=>$page,'last_page'=>max(1,(int)ceil($all->count()/$per)),'total'=>$all->count(),'per_page'=>$per],
        ]);
    }
}
