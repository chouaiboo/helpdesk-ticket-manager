<?php
namespace App\Policies;
use App\Models\Ticket;
use App\Models\User;
class TicketPolicy {
    public function viewAny(User $user): bool { return true; }
    public function view(User $user, Ticket $ticket): bool {
        if ($user->isLeadOrAbove()) return true;
        if ($ticket->caller_id===$user->id || $ticket->assigned_to_id===$user->id) return true;
        return $user->role==='agent' && $ticket->assignment_group_id
            && $user->groups()->where('assignment_groups.id',$ticket->assignment_group_id)->exists();
    }
    public function create(User $user): bool { return true; }
    public function update(User $user, Ticket $ticket): bool {
        if ($user->isLeadOrAbove()) return true;
        if ($user->role==='agent') return $this->view($user,$ticket);
        return $ticket->caller_id===$user->id && in_array($ticket->state,['new','assigned'],true);
    }
    public function delete(User $user, Ticket $ticket): bool { return $user->isLeadOrAbove(); }
    public function assign(User $user, Ticket $ticket): bool { return $user->isAgentOrAbove() && $this->view($user,$ticket); }
    public function transition(User $user, Ticket $ticket): bool {
        if ($user->isAgentOrAbove()) return $this->view($user,$ticket);
        return $ticket->caller_id===$user->id; // e.g. caller cancels own ticket; machine still guards validity
    }
}
