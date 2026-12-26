<?php
use App\Models\Ticket;
use App\Models\User;
use App\Services\PriorityMatrix;
use Laravel\Sanctum\Sanctum;

it('computes priority from the impact x urgency matrix', function () {
    expect(PriorityMatrix::priority(1, 1))->toBe(1)
        ->and(PriorityMatrix::priority(1, 3))->toBe(3)
        ->and(PriorityMatrix::priority(2, 2))->toBe(3)
        ->and(PriorityMatrix::priority(3, 1))->toBe(3)
        ->and(PriorityMatrix::priority(3, 3))->toBe(5);
});

it('numbers tickets with a type prefix and 7-digit sequence', function () {
    $user = User::factory()->create();
    Sanctum::actingAs($user);
    $payload = ['short_description' => 'Help', 'description' => 'Details', 'category' => 'Hardware',
        'impact' => 1, 'urgency' => 1, 'channel' => 'portal'];
    $this->postJson('/api/tickets', [...$payload, 'type' => 'incident'])
        ->assertCreated()->assertJsonPath('data.number', 'INC0000001')->assertJsonPath('data.priority', 1);
    $this->postJson('/api/tickets', [...$payload, 'type' => 'incident'])
        ->assertCreated()->assertJsonPath('data.number', 'INC0000002');
    $this->postJson('/api/tickets', [...$payload, 'type' => 'service_request', 'impact' => 3, 'urgency' => 3])
        ->assertCreated()->assertJsonPath('data.number', 'REQ0000001')->assertJsonPath('data.priority', 5);
    $this->postJson('/api/tickets', [...$payload, 'type' => 'problem'])->assertCreated()->assertJsonPath('data.number', 'PRB0000001');
    $this->postJson('/api/tickets', [...$payload, 'type' => 'change'])->assertCreated()->assertJsonPath('data.number', 'CHG0000001');
});

it('validates ticket input', function () {
    Sanctum::actingAs(User::factory()->create());
    $this->postJson('/api/tickets', ['type' => 'bogus'])->assertUnprocessable();
    $this->postJson('/api/tickets', ['type' => 'incident', 'short_description' => 'x', 'impact' => 9, 'urgency' => 1])->assertUnprocessable();
});

it('round-robin picks the least loaded group member', function () {
    $lead = User::factory()->teamLead()->create();
    $busy = User::factory()->agent()->create();
    $free = User::factory()->agent()->create();
    $caller = User::factory()->create();
    $group = \App\Models\AssignmentGroup::create(['name' => 'Service Desk']);
    $group->members()->attach([$busy->id, $free->id]);
    Ticket::factory()->count(3)->create(['caller_id' => $caller->id, 'assigned_to_id' => $busy->id, 'state' => 'in_progress']);
    $ticket = Ticket::factory()->create(['caller_id' => $caller->id, 'assignment_group_id' => $group->id, 'state' => 'new']);
    Sanctum::actingAs($lead);
    $this->postJson("/api/tickets/{$ticket->id}/assign", ['group_id' => $group->id, 'strategy' => 'round_robin'])
        ->assertOk()->assertJsonPath('data.assigned_to.id', $free->id)->assertJsonPath('data.state', 'assigned');
});

it('auto-assigns new tickets to the Service Desk group queue', function () {
    $agent = User::factory()->agent()->create();
    $group = \App\Models\AssignmentGroup::create(['name' => 'Service Desk']);
    $group->members()->attach($agent->id);
    Sanctum::actingAs(User::factory()->create());
    $this->postJson('/api/tickets', [
        'type' => 'incident', 'short_description' => 'Auto group check', 'impact' => 2, 'urgency' => 2,
    ])->assertCreated()
        ->assertJsonPath('data.assignment_group.name', 'Service Desk')
        ->assertJsonPath('data.assigned_to.id', $agent->id)
        ->assertJsonPath('data.state', 'assigned');
});

it('stamps audit rows at ticket event time, not insert time', function () {
    $caller = User::factory()->create();
    $ticket = new Ticket(['type' => 'incident', 'short_description' => 'Old ticket', 'impact' => 3, 'urgency' => 3,
        'priority' => 5, 'state' => 'new', 'caller_id' => $caller->id]);
    $ticket->created_at = now()->subDays(3);
    $ticket->updated_at = now()->subDays(3);
    $ticket->save();
    $audit = $ticket->audits()->where('field', 'created')->first();
    expect($audit->created_at->diffInDays(now()))->toBeGreaterThanOrEqual(2);
});
