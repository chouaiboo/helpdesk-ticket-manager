<?php
use App\Models\AssignmentGroup;
use App\Models\Ticket;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

it('end users only see their own tickets', function () {
    $me = User::factory()->create();
    $other = User::factory()->create();
    Ticket::factory()->create(['caller_id' => $me->id, 'short_description' => 'Mine']);
    Ticket::factory()->create(['caller_id' => $other->id, 'short_description' => 'Theirs']);
    Sanctum::actingAs($me);
    $this->getJson('/api/tickets')->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.short_description', 'Mine');
    $theirs = Ticket::where('caller_id', $other->id)->first();
    $this->getJson("/api/tickets/{$theirs->id}")->assertForbidden();
});

it('end users never see internal work notes', function () {
    $me = User::factory()->create();
    $agent = User::factory()->agent()->create();
    $ticket = Ticket::factory()->create(['caller_id' => $me->id, 'assigned_to_id' => $agent->id]);
    $ticket->activities()->create(['user_id' => $agent->id, 'visibility' => 'internal', 'kind' => 'work_note', 'body' => 'Secret internal note']);
    $ticket->activities()->create(['user_id' => $agent->id, 'visibility' => 'customer', 'kind' => 'comment', 'body' => 'Public update']);
    Sanctum::actingAs($me);
    $this->getJson("/api/tickets/{$ticket->id}/activity")->assertOk()
        ->assertJsonCount(1, 'data')->assertJsonPath('data.0.body', 'Public update');
    // Posting as internal is coerced to customer for end users.
    $this->postJson("/api/tickets/{$ticket->id}/activity", ['body' => 'Hi', 'visibility' => 'internal'])
        ->assertCreated()->assertJsonPath('data.visibility', 'customer');
});

it('agents see own and group tickets but not other groups', function () {
    $agent = User::factory()->agent()->create();
    $caller = User::factory()->create();
    $myGroup = AssignmentGroup::create(['name' => 'Mine']);
    $otherGroup = AssignmentGroup::create(['name' => 'Theirs']);
    $myGroup->members()->attach($agent->id);
    Ticket::factory()->create(['caller_id' => $caller->id, 'assignment_group_id' => $myGroup->id]);
    Ticket::factory()->create(['caller_id' => $caller->id, 'assignment_group_id' => $otherGroup->id]);
    Ticket::factory()->create(['caller_id' => $caller->id, 'assigned_to_id' => $agent->id]);
    Sanctum::actingAs($agent);
    $this->getJson('/api/tickets')->assertOk()->assertJsonCount(2, 'data');
    $this->getJson('/api/tickets?scope=group')->assertOk()->assertJsonCount(1, 'data');
});

it('admin endpoints are admin-only', function () {
    $agent = User::factory()->agent()->create();
    Sanctum::actingAs($agent);
    $this->getJson('/api/admin/categories')->assertForbidden();
    $this->getJson('/api/admin/users')->assertForbidden();
    $this->getJson('/api/admin/sla-definitions')->assertForbidden();
    $admin = User::factory()->admin()->create();
    Sanctum::actingAs($admin);
    $this->getJson('/api/admin/categories')->assertOk();
    $this->postJson('/api/admin/categories', ['name' => 'Hardware', 'subcategory' => 'Dock'])->assertCreated();
});

it('unauthenticated requests are rejected', function () {
    $this->getJson('/api/tickets')->assertUnauthorized();
    $this->getJson('/api/dashboard/summary')->assertUnauthorized();
});
