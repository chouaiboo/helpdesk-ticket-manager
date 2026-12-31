<?php

namespace Tests\Feature;

use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class TicketStateTest extends TestCase
{
    use RefreshDatabase;

    public function test_waiting_and_closed_states(): void
    {
        Queue::fake();
        $category = new Category;
        $category->name = 'Catégorie fictive';
        $category->save();
        $id = $this->postJson('/api/tickets', [
            'title' => 'Incident fictif',
            'description' => 'Exemple',
            'category_id' => $category->id,
            'priority' => 'low',
        ])->assertCreated()->json('data.id');

        foreach (['in_progress', 'waiting'] as $status) {
            $this->postJson("/api/tickets/{$id}/transition", ['status' => $status])
                ->assertOk()->assertJsonPath('data.status', $status);
        }
        $this->getJson('/api/summary')->assertJsonPath('data.waiting', 1);
        foreach (['in_progress', 'resolved', 'closed'] as $status) {
            $this->postJson("/api/tickets/{$id}/transition", ['status' => $status])
                ->assertOk()->assertJsonPath('data.status', $status);
        }
        $this->patchJson("/api/tickets/{$id}", ['title' => 'Modification'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');
    }
}
