<?php

namespace Tests\Feature;

use App\Jobs\RecordTicketActivity;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class TicketWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_update_summary_and_activity(): void
    {
        Queue::fake();
        $category = new Category;
        $category->name = 'Applications fictives';
        $category->save();

        $payload = [
            'title' => 'Demande fictive',
            'description' => 'Exemple de demande',
            'category_id' => $category->id,
            'priority' => 'normal',
        ];
        $id = $this->postJson('/api/tickets', $payload)->assertCreated()->json('data.id');
        $this->patchJson("/api/tickets/{$id}", ['priority' => 'urgent'])
            ->assertOk()->assertJsonPath('data.priority', 'urgent');
        $this->getJson('/api/summary')->assertOk()->assertJsonPath('data.open', 1)
            ->assertJsonPath('data.total', 1);
        $this->getJson('/api/tickets?priority=urgent&per_page=1')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('meta.total', 1);

        (new RecordTicketActivity($id, 'updated'))->handle();
        $this->assertDatabaseHas('ticket_events', ['ticket_id' => $id, 'event' => 'updated']);
    }
}
