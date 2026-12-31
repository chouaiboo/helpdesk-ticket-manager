<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Enums\Statut;
use App\Models\Categorie;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    private function connecter(Role $role = Role::Admin): User
    {
        return Sanctum::actingAs(User::factory()->role($role)->create());
    }

    public function test_les_pages_admin_sont_fermees_aux_autres_roles(): void
    {
        foreach ([Role::Demandeur, Role::N1, Role::N2] as $role) {
            $user = $this->connecter($role);
            $this->getJson('/api/utilisateurs')->assertForbidden();
            $this->putJson("/api/utilisateurs/{$user->id}", ['role' => 'admin'])->assertForbidden();
            $this->postJson('/api/categories', ['nom' => 'x'])->assertForbidden();
            $this->putJson('/api/slas/P1', ['heures' => 1])->assertForbidden();
        }
    }

    public function test_admin_cree_et_modifie_un_technicien(): void
    {
        $this->connecter();
        $donnees = ['name' => 'Omar', 'email' => 'Omar@helpdesk.test', 'role' => 'n1'];

        $this->postJson('/api/utilisateurs', $donnees)->assertJsonValidationErrors('password');
        $id = $this->postJson('/api/utilisateurs', [...$donnees, 'password' => 'motdepasse'])
            ->assertCreated()->assertJsonPath('role', 'n1')->json('id');

        // Sans mot de passe : l'ancien reste. Même e-mail accepté pour la même personne.
        $this->putJson("/api/utilisateurs/{$id}", [...$donnees, 'role' => 'n2', 'password' => ''])->assertOk()->assertJsonPath('role', 'n2');
        $omar = User::findOrFail($id);
        $this->assertTrue(Hash::check('motdepasse', $omar->password));

        $omar->createToken('web');
        $this->putJson("/api/utilisateurs/{$id}", [...$donnees, 'password' => 'nouveaumdp'])->assertOk();
        $this->assertTrue(Hash::check('nouveaumdp', $omar->refresh()->password));
        $this->assertSame(0, $omar->tokens()->count());
    }

    public function test_un_technicien_qui_change_de_metier_libere_ses_tickets_ouverts(): void
    {
        $this->connecter();
        $n1 = User::factory()->role(Role::N1)->create();
        $ouvert = Ticket::factory()->create(['technicien_id' => $n1->id, 'statut' => Statut::EnCours]);
        $resolu = Ticket::factory()->create(['technicien_id' => $n1->id, 'statut' => Statut::Resolu, 'resolu_le' => now()]);

        $this->putJson("/api/utilisateurs/{$n1->id}", ['name' => $n1->name, 'email' => $n1->email, 'role' => 'demandeur'])->assertOk();

        $this->assertNull($ouvert->refresh()->technicien_id);
        $this->assertSame($n1->id, $resolu->refresh()->technicien_id);
    }

    public function test_admin_ne_peut_ni_se_retrograder_ni_se_supprimer(): void
    {
        $admin = $this->connecter();

        $this->putJson("/api/utilisateurs/{$admin->id}", ['name' => 'A', 'email' => $admin->email, 'role' => 'n1'])->assertJsonValidationErrors('role');
        $this->deleteJson("/api/utilisateurs/{$admin->id}")->assertUnprocessable();
    }

    public function test_suppression_refusee_si_utilisateur_a_des_tickets(): void
    {
        $this->connecter();
        $actif = Ticket::factory()->create()->demandeur;
        $libre = User::factory()->create();

        $this->deleteJson("/api/utilisateurs/{$actif->id}")->assertUnprocessable();
        $this->deleteJson("/api/utilisateurs/{$libre->id}")->assertNoContent();
        $this->assertModelMissing($libre);
    }

    public function test_gestion_des_categories(): void
    {
        $this->connecter();
        $id = $this->postJson('/api/categories', ['nom' => 'Téléphonie'])->assertCreated()->json('id');
        $this->postJson('/api/categories', ['nom' => 'Téléphonie'])->assertJsonValidationErrors('nom');
        $this->putJson("/api/categories/{$id}", ['nom' => 'Mobile'])->assertOk()->assertJsonPath('nom', 'Mobile');
        $this->deleteJson("/api/categories/{$id}")->assertNoContent();

        $utilisee = Ticket::factory()->create()->categorie;
        $this->deleteJson("/api/categories/{$utilisee->id}")->assertJsonValidationErrors('nom');
        $this->assertTrue(Categorie::whereKey($utilisee->id)->exists());
    }

    public function test_un_nouveau_sla_compte_pour_les_prochains_tickets_seulement(): void
    {
        $this->freezeSecond();
        $ancien = Ticket::factory()->create();
        $echeance = $ancien->sla_echeance;
        $this->connecter();

        $this->getJson('/api/slas')->assertExactJson([
            ['priorite' => 'P1', 'heures' => 4], ['priorite' => 'P2', 'heures' => 8],
            ['priorite' => 'P3', 'heures' => 24], ['priorite' => 'P4', 'heures' => 72],
        ]);
        $this->putJson('/api/slas/P3', ['heures' => 0])->assertJsonValidationErrors('heures');
        $this->putJson('/api/slas/P9', ['heures' => 5])->assertNotFound();
        $this->putJson('/api/slas/P3', ['heures' => 10])->assertOk()->assertExactJson(['priorite' => 'P3', 'heures' => 10]);

        $this->connecter(Role::Demandeur);
        $this->postJson('/api/tickets', ['titre' => 'x', 'description' => 'x', 'priorite' => 'P3', 'categorie_id' => $ancien->categorie_id])->assertCreated();
        $this->assertTrue(Ticket::latest('id')->first()->sla_echeance->equalTo(now()->addHours(10)));
        $this->assertTrue($ancien->refresh()->sla_echeance->equalTo($echeance));
    }

    public function test_statistiques_justes_et_limitees_au_demandeur(): void
    {
        $this->seed();
        Sanctum::actingAs(User::where('email', 'admin@helpdesk.test')->firstOrFail());
        $this->getJson('/api/statistiques')->assertExactJson([
            'ouverts' => 8,
            'en_retard' => 3,
            'non_assignes' => 3,
            'resolus' => 4,
            'sla_respecte' => 75,
            'par_statut' => ['nouveau' => 3, 'en_cours' => 3, 'en_attente' => 2, 'resolu' => 2, 'ferme' => 2],
            'par_priorite' => ['P1' => 2, 'P2' => 3, 'P3' => 4, 'P4' => 3],
        ]);

        $this->connecter(Role::Demandeur);
        $this->getJson('/api/statistiques')->assertJsonPath('ouverts', 0)->assertJsonPath('sla_respecte', null)->assertJsonPath('par_statut.nouveau', 0);
    }
}
