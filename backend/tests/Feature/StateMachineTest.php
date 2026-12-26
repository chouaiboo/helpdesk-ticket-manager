<?php
use App\Models\Ticket;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->agent = User::factory()->agent()->create();
    $this->caller = User::factory()->create();
    Sanctum::actingAs($this->agent);
});

it('allows the full happy-path lifecycle', function () {
    $ticket = Ticket::factory()->create(['caller_id' => $this->caller->id, 'assigned_to_id' => $this->agent->id, 'state' => 'new']);
    foreach (['assigned', 'in_progress', 'on_hold', 'in_progress', 'resolved', 'closed'] as $state) {
        $this->postJson("/api/tickets/{$ticket->id}/transition", ['state' => $state])->assertOk()->assertJsonPath('data.state', $state);
    }
    expect($ticket->fresh()->resolved_at)->not->toBeNull()
        ->and($ticket->fresh()->closed_at)->not->toBeNull();
});

it('rejects invalid transitions with 422', function () {
    $ticket = Ticket::factory()->create(['caller_id' => $this->caller->id, 'assigned_to_id' => $this->agent->id, 'state' => 'new']);
    $this->postJson("/api/tickets/{$ticket->id}/transition", ['state' => 'resolved'])->assertUnprocessable();
    $this->postJson("/api/tickets/{$ticket->id}/transition", ['state' => 'closed'])->assertUnprocessable();
    expect($ticket->fresh()->state)->toBe('new');
});

it('treats closed and cancelled as terminal but allows reopen from resolved', function () {
    $closed = Ticket::factory()->create(['caller_id' => $this->caller->id, 'assigned_to_id' => $this->agent->id, 'state' => 'closed']);
    $this->postJson("/api/tickets/{$closed->id}/transition", ['state' => 'in_progress'])->assertUnprocessable();

    $resolved = Ticket::factory()->create(['caller_id' => $this->caller->id, 'assigned_to_id' => $this->agent->id, 'state' => 'resolved', 'resolved_at' => now()]);
    $this->postJson("/api/tickets/{$resolved->id}/transition", ['state' => 'in_progress'])->assertOk();
    expect($resolved->fresh()->resolved_at)->toBeNull();
});

it('writes an activity entry and audit rows on transition', function () {
    $ticket = Ticket::factory()->create(['caller_id' => $this->caller->id, 'assigned_to_id' => $this->agent->id, 'state' => 'assigned']);
    $this->postJson("/api/tickets/{$ticket->id}/transition", ['state' => 'in_progress'])->assertOk();
    $this->assertDatabaseHas('ticket_activities', ['ticket_id' => $ticket->id, 'kind' => 'state_change']);
    $this->assertDatabaseHas('ticket_audits', ['ticket_id' => $ticket->id, 'field' => 'state', 'old_value' => 'assigned', 'new_value' => 'in_progress']);
});
