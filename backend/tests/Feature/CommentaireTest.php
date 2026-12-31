<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Enums\Statut;
use App\Models\Commentaire;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CommentaireTest extends TestCase
{
    use RefreshDatabase;

    private User $demandeur;

    private User $n1;

    private Ticket $ticket;

    private string $url;

    protected function setUp(): void
    {
        parent::setUp();
        $this->demandeur = User::factory()->create();
        $this->n1 = User::factory()->role(Role::N1)->create();
        $this->ticket = Ticket::factory()->for($this->demandeur, 'demandeur')->create([
            'statut' => Statut::EnCours,
            'technicien_id' => $this->n1->id,
        ]);
        $this->url = "/api/tickets/{$this->ticket->id}/commentaires";
    }

    public function test_le_demandeur_ne_recoit_jamais_une_note_interne(): void
    {
        Sanctum::actingAs($this->n1);
        $this->postJson($this->url, ['texte' => 'Visible', 'type' => 'client'])->assertCreated()->assertJsonPath('auteur.id', $this->n1->id);
        $this->postJson($this->url, ['texte' => 'SECRET', 'type' => 'interne'])->assertCreated();
        $this->getJson($this->url)->assertJsonCount(2)->assertJsonPath('0.texte', 'Visible');

        Sanctum::actingAs($this->demandeur);
        $this->getJson($this->url)->assertOk()->assertJsonCount(1)->assertDontSee('SECRET');
        $this->getJson("/api/tickets/{$this->ticket->id}")->assertDontSee('SECRET');
        $this->getJson('/api/tickets')->assertDontSee('SECRET');
    }

    public function test_le_demandeur_ecrit_seulement_une_reponse_visible(): void
    {
        Sanctum::actingAs($this->demandeur);

        $this->postJson($this->url, ['texte' => 'Bonjour'])->assertCreated()->assertJsonPath('type', 'client');
        $this->postJson($this->url, ['texte' => 'x', 'type' => 'interne'])->assertJsonValidationErrors('type');
        $this->postJson($this->url, ['texte' => ''])->assertJsonValidationErrors('texte');
        $this->assertSame(1, Commentaire::count());
    }

    public function test_le_technicien_choisit_toujours_le_type(): void
    {
        Sanctum::actingAs($this->n1);

        // Sans type, on refuse : sinon une note interne pourrait partir chez le client
        $this->postJson($this->url, ['texte' => 'x'])->assertJsonValidationErrors('type');
    }

    public function test_la_reponse_du_demandeur_relance_un_ticket_en_attente(): void
    {
        $this->ticket->forceFill(['statut' => Statut::EnAttente])->save();

        Sanctum::actingAs($this->n1);
        $this->postJson($this->url, ['texte' => 'Relance', 'type' => 'client'])->assertCreated();
        $this->assertSame(Statut::EnAttente, $this->ticket->refresh()->statut);

        Sanctum::actingAs($this->demandeur);
        $this->postJson($this->url, ['texte' => 'Voici la capture'])->assertCreated();
        $this->assertSame(Statut::EnCours, $this->ticket->refresh()->statut);
    }

    public function test_un_autre_demandeur_na_aucun_acces(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson($this->url)->assertNotFound();
        $this->postJson($this->url, ['texte' => 'x'])->assertNotFound();
    }

    public function test_un_ticket_ferme_ne_recoit_plus_de_commentaire(): void
    {
        $this->ticket->forceFill(['statut' => Statut::Ferme])->save();

        foreach ([$this->demandeur, $this->n1] as $user) {
            Sanctum::actingAs($user);
            $this->postJson($this->url, ['texte' => 'x', 'type' => 'client'])->assertForbidden();
            $this->getJson($this->url)->assertOk();
        }
    }
}
