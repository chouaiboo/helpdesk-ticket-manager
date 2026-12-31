<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_inscription_cree_toujours_un_demandeur(): void
    {
        $this->postJson('/api/inscription', [
            'name' => 'Sara Test',
            'email' => 'Sara@Helpdesk.test',
            'password' => 'motdepasse',
            'password_confirmation' => 'motdepasse',
            'role' => 'admin',
        ])
            ->assertCreated()
            ->assertJsonPath('user.role', 'demandeur')
            ->assertJsonPath('user.email', 'sara@helpdesk.test')
            ->assertJsonMissingPath('user.password');

        $this->assertSame(Role::Demandeur, User::firstOrFail()->role);
    }

    public function test_inscription_refuse_un_email_deja_utilise(): void
    {
        User::factory()->create(['email' => 'pris@helpdesk.test']);

        $this->postJson('/api/inscription', [
            'name' => 'Double',
            'email' => 'PRIS@helpdesk.test',
            'password' => 'motdepasse',
            'password_confirmation' => 'motdepasse',
        ])->assertUnprocessable()->assertJsonValidationErrors(['email' => 'Cette valeur est déjà utilisée.']);
    }

    public function test_le_token_de_connexion_marche_puis_expire(): void
    {
        $user = User::factory()->role(Role::N1)->create();
        $token = $this->postJson('/api/connexion', ['email' => $user->email, 'password' => 'password'])
            ->assertOk()
            ->json('token');

        $this->withToken($token)->getJson('/api/moi')
            ->assertOk()
            ->assertExactJson(['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'role' => 'n1']);

        $this->travel(9)->hours();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/moi')->assertUnauthorized();
    }

    public function test_deconnexion_annule_le_token(): void
    {
        $token = User::factory()->create()->createToken('web')->plainTextToken;

        $this->withToken($token)->postJson('/api/deconnexion')->assertNoContent();

        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/moi')->assertUnauthorized();
    }

    public function test_mauvais_mot_de_passe_et_email_inconnu_donnent_le_meme_message(): void
    {
        $user = User::factory()->create();

        $mauvais = $this->postJson('/api/connexion', ['email' => $user->email, 'password' => 'faux'])->assertUnprocessable();
        $inconnu = $this->postJson('/api/connexion', ['email' => 'personne@helpdesk.test', 'password' => 'faux'])->assertUnprocessable();

        $this->assertSame($mauvais->json(), $inconnu->json());
    }

    public function test_connexion_bloquee_apres_cinq_essais(): void
    {
        $essai = ['email' => 'cible@helpdesk.test', 'password' => 'faux'];
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/connexion', $essai)->assertUnprocessable();
        }

        $this->postJson('/api/connexion', $essai)->assertTooManyRequests();
    }

    public function test_sans_token_api_repond_401(): void
    {
        // get() et non getJson() : même sans en-tête Accept, pas de redirection
        $this->get('/api/moi')->assertUnauthorized();
    }

    #[DataProvider('acces')]
    public function test_le_middleware_role_filtre_les_roles(Role $role, int $statut): void
    {
        Route::middleware(['api', 'auth:sanctum', 'role:n2,admin'])->get('/api/reserve', fn () => 'ok');
        $token = User::factory()->role($role)->create()->createToken('web')->plainTextToken;

        $this->withToken($token)->getJson('/api/reserve')->assertStatus($statut);
    }

    public static function acces(): array
    {
        return [
            'demandeur' => [Role::Demandeur, 403],
            'n1' => [Role::N1, 403],
            'n2' => [Role::N2, 200],
            'admin' => [Role::Admin, 200],
        ];
    }
}
