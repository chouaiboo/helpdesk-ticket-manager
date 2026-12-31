<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Enums\Statut;
use App\Models\ArticleKb;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ArticleTest extends TestCase
{
    use RefreshDatabase;

    private function connecter(Role $role): User
    {
        return Sanctum::actingAs(User::factory()->role($role)->create());
    }

    private function article(string $titre = 'VPN bloqué', string $solution = 'Réimporter le profil.'): ArticleKb
    {
        return ArticleKb::create(['titre' => $titre, 'solution' => $solution]);
    }

    public function test_droits_de_lecture_et_ecriture(): void
    {
        $article = $this->article();
        $corps = ['titre' => 'Nouveau', 'solution' => 'Étapes.'];

        foreach ([[Role::Demandeur, 403, 403], [Role::N1, 200, 403], [Role::N2, 200, 201], [Role::Admin, 200, 201]] as [$role, $lecture, $ecriture]) {
            $this->connecter($role);
            $this->getJson('/api/articles')->assertStatus($lecture);
            $this->getJson("/api/articles/{$article->id}")->assertStatus($lecture);
            $this->postJson('/api/articles', $corps)->assertStatus($ecriture);
        }
        $this->connecter(Role::N1);
        $this->putJson("/api/articles/{$article->id}", $corps)->assertForbidden();
        $this->deleteJson("/api/articles/{$article->id}")->assertForbidden();
    }

    public function test_la_recherche_lit_le_titre_et_la_solution(): void
    {
        $this->article();
        $this->article('Imprimante hors ligne', 'Redémarrer le spouleur.');
        $this->connecter(Role::N1);

        $this->getJson('/api/articles?recherche=vpn')->assertJsonCount(1)->assertJsonPath('0.titre', 'VPN bloqué');
        $this->getJson('/api/articles?recherche=spouleur')->assertJsonCount(1)->assertJsonPath('0.titre', 'Imprimante hors ligne');
    }

    public function test_documenter_un_ticket_cree_et_lie_un_article(): void
    {
        $n2 = $this->connecter(Role::N2);
        $sien = Ticket::factory()->create(['technicien_id' => $n2->id, 'statut' => Statut::Resolu, 'resolu_le' => now()]);
        $autre = Ticket::factory()->create();
        $corps = ['titre' => 'Cause racine', 'solution' => 'Étapes.'];

        $this->postJson('/api/articles', [...$corps, 'ticket_id' => $sien->id])
            ->assertCreated()->assertJsonPath('auteur.id', $n2->id)->assertJsonPath('nombre_tickets', 1);
        $this->getJson("/api/tickets/{$sien->id}")->assertJsonPath('article.titre', 'Cause racine');

        // Refus : ni lien, ni article créé
        $this->postJson('/api/articles', [...$corps, 'ticket_id' => $autre->id])->assertForbidden();
        $this->assertSame(1, ArticleKb::count());
    }

    public function test_lier_un_article_existant(): void
    {
        $article = $this->article();
        $n1 = $this->connecter(Role::N1);
        $ticket = Ticket::factory()->create(['technicien_id' => $n1->id, 'statut' => Statut::EnCours]);
        $url = "/api/tickets/{$ticket->id}/article";

        $this->putJson($url, ['article_kb_id' => 999])->assertJsonValidationErrors('article_kb_id');
        $this->putJson($url, ['article_kb_id' => $article->id])->assertOk()->assertJsonPath('article.id', $article->id);

        $this->connecter(Role::N2);
        $this->putJson($url, ['article_kb_id' => null])->assertForbidden();

        Sanctum::actingAs($ticket->demandeur);
        $this->getJson("/api/tickets/{$ticket->id}")->assertOk()->assertJsonMissingPath('article');
        $this->putJson($url, ['article_kb_id' => null])->assertForbidden();

        Sanctum::actingAs($n1);
        $ticket->forceFill(['statut' => Statut::Ferme])->save();
        $this->putJson($url, ['article_kb_id' => null])->assertForbidden();
    }

    public function test_supprimer_un_article_garde_le_ticket(): void
    {
        $article = $this->article();
        $ticket = Ticket::factory()->create(['article_kb_id' => $article->id]);
        $this->connecter(Role::Admin);

        $this->deleteJson("/api/articles/{$article->id}")->assertNoContent();
        $this->assertNull($ticket->refresh()->article_kb_id);
    }
}
