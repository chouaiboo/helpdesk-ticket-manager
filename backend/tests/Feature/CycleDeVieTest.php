<?php

namespace Tests\Feature;

use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\Statut;
use App\Enums\TypeCommentaire;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CycleDeVieTest extends TestCase
{
    use RefreshDatabase;

    private User $demandeur;

    private User $n1;

    private User $n2;

    protected function setUp(): void
    {
        parent::setUp();
        $this->demandeur = User::factory()->create();
        $this->n1 = User::factory()->role(Role::N1)->create();
        $this->n2 = User::factory()->role(Role::N2)->create();
    }

    private function ticket(Statut $statut, ?User $technicien = null): Ticket
    {
        return Ticket::factory()->for($this->demandeur, 'demandeur')->create([
            'statut' => $statut,
            'technicien_id' => $technicien?->id,
            'resolu_le' => in_array($statut, [Statut::Resolu, Statut::Ferme], true) ? now() : null,
        ]);
    }

    private function passer(User $user, Ticket $ticket, string $statut): TestResponse
    {
        Sanctum::actingAs($user);

        return $this->putJson("/api/tickets/{$ticket->id}/statut", ['statut' => $statut]);
    }

    public function test_parcours_complet_avec_escalade(): void
    {
        $ticket = $this->ticket(Statut::Nouveau);

        $this->passer($this->n1, $ticket, 'en_cours')->assertOk()->assertJsonPath('technicien.id', $this->n1->id);

        $this->postJson("/api/tickets/{$ticket->id}/escalade", ['technicien_id' => $this->n2->id, 'note' => 'Diagnostic fait.'])
            ->assertOk()
            ->assertJsonPath('technicien.id', $this->n2->id)
            ->assertJsonPath('statut', 'en_cours');
        $this->assertDatabaseHas('commentaires', [
            'ticket_id' => $ticket->id, 'user_id' => $this->n1->id, 'texte' => 'Diagnostic fait.', 'type' => TypeCommentaire::Interne,
        ]);

        // Le N1 n'est plus assigné
        $this->passer($this->n1, $ticket, 'resolu')->assertForbidden();
        $this->passer($this->n2, $ticket, 'en_attente')->assertOk();
        $this->passer($this->n2, $ticket, 'en_cours')->assertOk();
        $this->passer($this->n2, $ticket, 'resolu')->assertOk();
        $this->assertNotNull($ticket->refresh()->resolu_le);
        $this->passer($this->demandeur, $ticket, 'ferme')->assertOk()->assertJsonPath('statut', 'ferme');
    }

    public function test_les_passages_hors_du_cycle_sont_refuses(): void
    {
        foreach (Statut::cases() as $de) {
            foreach (Statut::cases() as $vers) {
                if (! in_array($vers, $de->suivants(), true)) {
                    $this->passer($this->n2, $this->ticket($de, $this->n2), $vers->value)->assertUnprocessable();
                }
            }
        }
    }

    public function test_seul_un_n2_rouvre_un_ticket(): void
    {
        $admin = User::factory()->role(Role::Admin)->create();

        foreach ([Statut::Resolu, Statut::Ferme] as $statut) {
            $ticket = $this->ticket($statut, $this->n1);
            foreach ([$this->demandeur, $this->n1, $admin] as $user) {
                $this->passer($user, $ticket, 'en_cours')->assertForbidden();
            }
            $this->passer($this->n2, $ticket, 'en_cours')->assertOk()->assertJsonPath('resolu_le', null);
        }
    }

    public function test_un_technicien_ne_ferme_pas_et_un_autre_demandeur_ne_voit_rien(): void
    {
        $ticket = $this->ticket(Statut::Resolu, $this->n1);

        $this->passer($this->n1, $ticket, 'ferme')->assertForbidden();
        $this->passer(User::factory()->create(), $ticket, 'ferme')->assertNotFound();
        $this->assertSame(Statut::Resolu, $ticket->refresh()->statut);
    }

    public function test_un_demandeur_ne_prend_pas_en_charge(): void
    {
        $this->passer($this->demandeur, $this->ticket(Statut::Nouveau), 'en_cours')->assertForbidden();
    }

    public function test_un_technicien_ne_prend_pas_le_ticket_assigne_a_un_autre(): void
    {
        $this->passer($this->n2, $this->ticket(Statut::Nouveau, $this->n1), 'en_cours')->assertForbidden();
    }

    public function test_escalade_seulement_vers_un_n2_avec_une_note(): void
    {
        $ticket = $this->ticket(Statut::EnCours, $this->n1);
        $url = "/api/tickets/{$ticket->id}/escalade";
        Sanctum::actingAs($this->n1);

        $this->postJson($url, ['technicien_id' => $this->n1->id])->assertJsonValidationErrors(['technicien_id', 'note']);
        // L'assignation simple ne contourne pas l'escalade
        $this->putJson("/api/tickets/{$ticket->id}/assignation", ['technicien_id' => $this->n2->id])->assertJsonValidationErrors('technicien_id');

        Sanctum::actingAs($this->n2);
        $this->postJson($url, ['technicien_id' => $this->n2->id, 'note' => 'x'])->assertForbidden();
    }

    public function test_les_actions_proposees_suivent_le_role(): void
    {
        $ticket = $this->ticket(Statut::Resolu, $this->n1);
        $attendu = [[$this->demandeur, ['ferme']], [$this->n1, []], [$this->n2, ['en_cours']]];

        foreach ($attendu as [$user, $statuts]) {
            Sanctum::actingAs($user);
            $this->getJson("/api/tickets/{$ticket->id}")->assertJsonPath('actions.statuts', $statuts);
        }
    }

    public function test_filtre_en_retard(): void
    {
        $retard = Ticket::factory()->create(['priorite' => Priorite::P1]);
        Ticket::factory()->create(['priorite' => Priorite::P4]);
        Ticket::factory()->create(['priorite' => Priorite::P1, 'statut' => Statut::Resolu, 'resolu_le' => now()]);
        $this->travel(5)->hours();
        Sanctum::actingAs($this->n1);

        $this->getJson('/api/tickets?en_retard=1')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $retard->id)
            ->assertJsonPath('data.0.sla_depasse', true);
        $this->getJson('/api/tickets?en_retard=0')->assertJsonCount(3, 'data');
    }
}
