<?php
use App\Models\KbArticle;
use App\Models\Ticket;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

it('end users only see published KB articles', function () {
    $author = User::factory()->agent()->create();
    KbArticle::create(['title' => 'Published one', 'body' => 'x', 'category' => 'Access', 'state' => 'published', 'author_id' => $author->id]);
    KbArticle::create(['title' => 'Draft one', 'body' => 'x', 'category' => 'Access', 'state' => 'draft', 'author_id' => $author->id]);
    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/kb/articles')->assertOk()->assertJsonCount(1, 'data');
    $this->getJson('/api/kb/articles?search=Published')->assertOk()->assertJsonCount(1, 'data');
});

it('links an article to a ticket', function () {
    $agent = User::factory()->agent()->create();
    $article = KbArticle::create(['title' => 'VPN guide', 'body' => 'x', 'state' => 'published', 'author_id' => $agent->id]);
    $ticket = Ticket::factory()->create(['assigned_to_id' => $agent->id]);
    Sanctum::actingAs($agent);
    $this->postJson("/api/kb/articles/{$article->id}/link", ['ticket_id' => $ticket->id])->assertCreated();
    $this->assertDatabaseHas('kb_article_ticket', ['kb_article_id' => $article->id, 'ticket_id' => $ticket->id]);
    $this->getJson("/api/tickets/{$ticket->id}/kb")->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'VPN guide');
});

it('dashboard summary returns the contract shape', function () {
    $admin = User::factory()->admin()->create();
    Ticket::factory()->count(3)->create(['state' => 'in_progress']);
    Ticket::factory()->create(['state' => 'resolved', 'resolved_at' => now()]);
    Sanctum::actingAs($admin);
    $this->getJson('/api/dashboard/summary')->assertOk()
        ->assertJsonStructure(['open_by_priority', 'open_by_state', 'open_by_group',
            'sla_compliance_percent', 'avg_resolution_hours', 'trend', 'totals' => ['open', 'breached', 'near_breach', 'unassigned']])
        ->assertJsonPath('totals.open', 3);
});

it('exports tickets as CSV', function () {
    $admin = User::factory()->admin()->create();
    Ticket::factory()->create(['short_description' => 'CSV me']);
    Sanctum::actingAs($admin);
    $response = $this->get('/api/reports/tickets.csv');
    $response->assertOk();
    expect($response->streamedContent())->toContain('number,type')->toContain('CSV me');
});
