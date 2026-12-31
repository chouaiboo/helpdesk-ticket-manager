<?php

namespace Tests\Feature;

use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\Statut;
use App\Enums\TypeCommentaire;
use App\Models\Categorie;
use App\Models\Commentaire;
use App\Models\Sla;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BaseDeDonneesTest extends TestCase
{
    use RefreshDatabase;

    public function test_les_donnees_de_demo_couvrent_tous_les_cas(): void
    {
        $this->seed();

        foreach (Role::cases() as $role) {
            $this->assertTrue(User::where('role', $role)->exists(), "Aucun utilisateur {$role->value}");
        }
        foreach (Statut::cases() as $statut) {
            $this->assertTrue(Ticket::where('statut', $statut)->exists(), "Aucun ticket {$statut->value}");
        }
        $this->assertSame(
            ['P1' => 4, 'P2' => 8, 'P3' => 24, 'P4' => 72],
            Sla::orderBy('priorite')->pluck('heures', 'priorite')->all(),
        );
        $this->assertTrue(Commentaire::where('type', TypeCommentaire::Interne)->exists());
    }

    public function test_les_relations_du_ticket_fonctionnent(): void
    {
        $this->seed();
        $ticket = Ticket::where('titre', 'Connexion VPN refusée')->firstOrFail();

        $this->assertSame('demandeur2@helpdesk.test', $ticket->demandeur->email);
        $this->assertSame(Role::N2, $ticket->technicien->role);
        $this->assertSame('Réseau et VPN', $ticket->categorie->nom);
        $this->assertStringContainsString('VPN', $ticket->articleKb->titre);
        $this->assertCount(2, $ticket->commentaires);
        $this->assertTrue($ticket->technicien->ticketsAssignes->contains($ticket));
        $this->assertTrue($ticket->articleKb->tickets->contains($ticket));
    }

    public function test_sla_depasse(): void
    {
        $ticket = Ticket::factory()->create(['priorite' => Priorite::P1]);
        $this->assertFalse($ticket->slaDepasse());

        $this->travel(5)->hours();
        $this->assertTrue($ticket->slaDepasse());

        // Résolu avant l'échéance : le SLA reste respecté même plus tard
        $ticket->resolu_le = now()->subHours(3);
        $this->assertFalse($ticket->slaDepasse());
    }

    public function test_le_role_ne_peut_pas_etre_choisi_par_formulaire(): void
    {
        $user = new User(['name' => 'Test', 'email' => 'test@helpdesk.test', 'role' => 'admin']);

        $this->assertSame(Role::Demandeur, $user->role);
    }

    public function test_supprimer_un_ticket_supprime_ses_commentaires(): void
    {
        $this->seed();
        $ticket = Commentaire::firstOrFail()->ticket;

        $ticket->delete();

        $this->assertDatabaseMissing('commentaires', ['ticket_id' => $ticket->id]);
        $this->assertTrue(Categorie::whereKey($ticket->categorie_id)->exists());
    }
}
