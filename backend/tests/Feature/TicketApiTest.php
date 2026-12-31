<?php

namespace Tests\Feature;

use App\Jobs\RecordTicketActivity;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class TicketApiTest extends TestCase
{
    use RefreshDatabase;

    private function category(): Category
    {
        $category = new Category;
        $category->name = 'Catégorie fictive';
        $category->save();

        return $category;
    }

    public function test_create_list_and_transition_a_ticket(): void
    {
        Queue::fake();
        $category = $this->category();
        $response = $this->postJson('/api/tickets', [
            'title' => 'Écran de démonstration',
            'description' => 'Exemple fictif',
            'category_id' => $category->id,
            'priority' => 'high',
        ])->assertCreated()->assertJsonPath('data.status', 'open');
        $id = $response->json('data.id');

        $this->getJson('/api/tickets?status=open&per_page=10')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.category.id', $category->id);
        $this->postJson("/api/tickets/{$id}/transition", ['status' => 'closed'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->postJson("/api/tickets/{$id}/transition", ['status' => 'in_progress'])
            ->assertOk()->assertJsonPath('data.status', 'in_progress');
        Queue::assertPushed(RecordTicketActivity::class, 2);
    }

    public function test_rejects_invalid_values(): void
    {
        $this->postJson('/api/tickets', ['title' => '', 'priority' => 'unknown'])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'description', 'category_id', 'priority']);
        $this->getJson('/api/tickets?per_page=101')->assertUnprocessable();
    }
}
