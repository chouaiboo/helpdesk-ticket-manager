<?php

namespace Tests\Feature;

use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\Statut;
use App\Models\Categorie;
use App\Models\Sla;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TicketTest extends TestCase
{
    use RefreshDatabase;

    private function connecter(Role $role = Role::Demandeur): User
    {
        return Sanctum::actingAs(User::factory()->role($role)->create());
    }

    private function formulaire(array $changements = []): array
    {
        return [
            'titre' => 'Écran noir',
            'description' => 'Rien ne s\'affiche.',
            'priorite' => 'P2',
            'categorie_id' => Categorie::firstOrCreate(['nom' => 'Matériel'])->id,
            ...$changements,
        ];
    }

    public function test_un_demandeur_cree_un_ticket_avec_le_sla_de_la_table(): void
    {
        $this->freezeSecond();
        Sla::create(['priorite' => 'P2', 'heures' => 6]);
        $user = $this->connecter();

        $this->postJson('/api/tickets', $this->formulaire(['statut' => 'ferme', 'technicien_id' => $user->id]))
            ->assertCreated()
            ->assertJsonPath('statut', 'nouveau')
            ->assertJsonPath('technicien', null)
            ->assertJsonPath('demandeur.id', $user->id);

        $this->assertTrue(Ticket::firstOrFail()->sla_echeance->equalTo(now()->addHours(6)));
    }

    public function test_creation_refusee_aux_techniciens_et_si_donnees_invalides(): void
    {
        $this->connecter();
        $this->postJson('/api/tickets', ['priorite' => 'P9', 'categorie_id' => 999])
            ->assertJsonValidationErrors(['titre', 'description', 'priorite', 'categorie_id']);

        $this->connecter(Role::N1);
        $this->postJson('/api/tickets', $this->formulaire())->assertForbidden();
    }

    public function test_un_demandeur_ne_voit_que_ses_tickets(): void
    {
        $autre = Ticket::factory()->create();
        $user = $this->connecter();
        $sien = Ticket::factory()->for($user, 'demandeur')->create();

        $this->getJson('/api/tickets')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $sien->id);
        $this->getJson("/api/tickets/{$sien->id}")->assertOk();
        $this->getJson("/api/tickets/{$autre->id}")->assertNotFound()->assertExactJson(['message' => 'Élément introuvable.']);
        $this->getJson('/api/tickets/999')->assertNotFound()->assertExactJson(['message' => 'Élément introuvable.']);
        $this->putJson("/api/tickets/{$autre->id}", ['titre' => 'x'])->assertNotFound();
        $this->putJson("/api/tickets/{$autre->id}/assignation", ['technicien_id' => null])->assertNotFound();

        $this->connecter(Role::N1);
        $this->getJson('/api/tickets')->assertJsonCount(2, 'data');
    }

    public function test_les_filtres_se_combinent(): void
    {
        $n1 = $this->connecter(Role::N1);
        $cible = Ticket::factory()->create(['titre' => 'Panne VPN', 'priorite' => Priorite::P1, 'statut' => Statut::EnCours, 'technicien_id' => $n1->id]);
        Ticket::factory()->create(['priorite' => Priorite::P1]);
        $reseau = Categorie::create(['nom' => 'Réseau']);
        Ticket::factory()->create(['categorie_id' => $reseau->id]);

        foreach ([
            'priorite=P1' => 2,
            'priorite=P1&statut=en_cours' => 1,
            "technicien_id={$n1->id}" => 1,
            'technicien_id=aucun' => 2,
            "categorie_id={$reseau->id}" => 1,
            'recherche=vpn' => 1,
            'statut=&priorite=' => 3,
        ] as $filtre => $nombre) {
            $this->getJson("/api/tickets?{$filtre}")->assertOk()->assertJsonCount($nombre, 'data');
        }

        $this->getJson('/api/tickets?recherche=vpn')->assertJsonPath('data.0.id', $cible->id);
        $this->getJson('/api/tickets?statut=inconnu')->assertUnprocessable();
    }

    public function test_changer_la_priorite_recalcule_le_sla_depuis_la_creation(): void
    {
        $this->freezeSecond();
        $this->connecter(Role::N1);
        $ticket = Ticket::factory()->create(['priorite' => Priorite::P4]);
        $creation = $ticket->created_at;
        $this->travel(2)->hours();

        $this->putJson("/api/tickets/{$ticket->id}", ['priorite' => 'P1'])->assertOk();

        $this->assertTrue($ticket->refresh()->sla_echeance->equalTo($creation->addHours(4)));
    }

    public function test_le_demandeur_ne_modifie_plus_un_ticket_pris_en_charge(): void
    {
        $user = $this->connecter();
        $ticket = Ticket::factory()->for($user, 'demandeur')->create();

        $this->putJson("/api/tickets/{$ticket->id}", ['titre' => 'Corrigé'])->assertOk()->assertJsonPath('titre', 'Corrigé');

        $ticket->technicien()->associate(User::factory()->role(Role::N1)->create())->save();
        $this->putJson("/api/tickets/{$ticket->id}", ['titre' => 'Trop tard'])->assertForbidden();
    }

    public function test_un_ticket_ferme_ne_se_modifie_plus(): void
    {
        $ticket = Ticket::factory()->create(['statut' => Statut::Ferme]);

        foreach ([Role::N1, Role::N2, Role::Admin] as $role) {
            $user = $this->connecter($role);
            $this->putJson("/api/tickets/{$ticket->id}", ['titre' => 'x'])->assertForbidden();
            $this->putJson("/api/tickets/{$ticket->id}/assignation", ['technicien_id' => $user->id])->assertForbidden();
        }
    }

    public function test_assignation_seulement_a_un_technicien(): void
    {
        $demandeur = $this->connecter();
        $ticket = Ticket::factory()->for($demandeur, 'demandeur')->create();
        $url = "/api/tickets/{$ticket->id}/assignation";
        $this->putJson($url, ['technicien_id' => null])->assertForbidden();

        $n1 = $this->connecter(Role::N1);
        $this->putJson($url, ['technicien_id' => $demandeur->id])->assertJsonValidationErrors('technicien_id');
        $this->putJson($url, [])->assertJsonValidationErrors('technicien_id');
        $this->putJson($url, ['technicien_id' => $n1->id])->assertOk()->assertJsonPath('technicien.id', $n1->id);
        $this->putJson($url, ['technicien_id' => null])->assertOk()->assertJsonPath('technicien', null);
    }

    public function test_seul_admin_supprime_un_ticket(): void
    {
        $ticket = Ticket::factory()->create();

        $this->connecter(Role::N2);
        $this->deleteJson("/api/tickets/{$ticket->id}")->assertForbidden();

        $this->connecter(Role::Admin);
        $this->deleteJson("/api/tickets/{$ticket->id}")->assertNoContent();
        $this->assertModelMissing($ticket);
    }

    public function test_listes_des_formulaires(): void
    {
        $this->connecter();
        Categorie::create(['nom' => 'Réseau']);
        $this->getJson('/api/categories')->assertOk()->assertJsonPath('0.nom', 'Réseau');
        $this->getJson('/api/techniciens')->assertForbidden();

        $n2 = $this->connecter(Role::N2);
        $this->getJson('/api/techniciens')->assertOk()->assertExactJson([
            ['id' => $n2->id, 'name' => $n2->name, 'role' => 'n2'],
        ]);
    }
}
