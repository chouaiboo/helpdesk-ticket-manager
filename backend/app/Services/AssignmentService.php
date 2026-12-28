<?php
namespace App\Services;
use App\Jobs\SendTicketNotification;
use App\Models\AssignmentGroup;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Assignment: manual (explicit user/group) or round-robin.
 * Round-robin is implemented as least-loaded: the eligible group member
 * (agent/team_lead) with the fewest open tickets wins, ties broken by
 * longest-since-last-assigned then lowest id. This self-balances when
 * members are on leave or close tickets at different rates.
 */
class AssignmentService {
    public function assign(Ticket $ticket, ?int $assignedTo, ?int $groupId, string $strategy='manual'): Ticket {
        if ($groupId) $ticket->assignment_group_id=$groupId;
        if ($strategy==='round_robin') {
            $groupId ??= $ticket->assignment_group_id;
            if (!$groupId) throw ValidationException::withMessages(['group_id'=>['A group is required for round-robin assignment.']]);
            $assignee=$this->leastLoadedMember(AssignmentGroup::findOrFail($groupId));
            if (!$assignee) throw ValidationException::withMessages(['group_id'=>['This group has no eligible members.']]);
            $ticket->assigned_to_id=$assignee->id;
        } elseif ($assignedTo) {
            $ticket->assigned_to_id=$assignedTo;
        }
        if ($ticket->assigned_to_id && $ticket->state==='new') $ticket->state='assigned';
        $ticket->save();
        if ($ticket->assigned_to_id) {
            DB::table('assignment_group_user')
                ->where('user_id',$ticket->assigned_to_id)
                ->when($ticket->assignment_group_id,fn($q)=>$q->where('assignment_group_id',$ticket->assignment_group_id))
                ->update(['last_assigned_at'=>now()]);
            SendTicketNotification::dispatch($ticket->id,'ticket.assigned',[$ticket->assigned_to_id]);
        }
        return $ticket->fresh();
    }
    public function leastLoadedMember(AssignmentGroup $group): ?User {
        return $group->members()
            ->whereIn('users.role',['agent','team_lead'])->where('users.is_active',true)
            ->withCount(['assignedTickets as open_count'=>fn($q)=>$q->whereIn('state',Ticket::OPEN_STATES)])
            ->orderBy('open_count')->orderBy('assignment_group_user.last_assigned_at')->orderBy('users.id')
            ->first();
    }
}
