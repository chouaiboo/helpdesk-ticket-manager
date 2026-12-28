<?php
use App\Models\User;
use Illuminate\Support\Facades\Hash;

it('logs in, returns the user, and logs out', function () {
    User::factory()->create(['email' => 'agent@itsm.local', 'password' => Hash::make('password'), 'role' => 'agent']);
    $response = $this->postJson('/api/auth/login', ['email' => 'agent@itsm.local', 'password' => 'password'])
        ->assertOk()->assertJsonPath('user.role', 'agent')->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role']]);
    $token = $response->json('token');
    $this->withToken($token)->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.email', 'agent@itsm.local');
    $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
    $this->assertDatabaseCount('personal_access_tokens', 0);
    auth()->forgetGuards(); // same app instance caches the resolved guard user
    $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
});

it('rejects wrong passwords', function () {
    User::factory()->create(['email' => 'a@itsm.local', 'password' => Hash::make('password')]);
    $this->postJson('/api/auth/login', ['email' => 'a@itsm.local', 'password' => 'wrong'])->assertUnprocessable();
});

it('rate limits login attempts', function () {
    User::factory()->create(['email' => 'b@itsm.local', 'password' => Hash::make('password')]);
    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/auth/login', ['email' => 'b@itsm.local', 'password' => 'wrong'])->assertUnprocessable();
    }
    $this->postJson('/api/auth/login', ['email' => 'b@itsm.local', 'password' => 'wrong'])->assertTooManyRequests();
});

it('returns 401 JSON for unauthenticated API calls without an Accept header', function () {
    $this->get('/api/tickets')->assertUnauthorized()->assertJsonPath('message', 'Unauthenticated.');
});

it('sends security headers and hides PHP', function () {
    $this->get('/up')->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeaderMissing('X-Powered-By');
    expect($this->get('/up')->headers->get('Content-Security-Policy'))->toContain("default-src 'self'");
});

it('supports password recovery without enumerating accounts', function () {
    \Illuminate\Support\Facades\Notification::fake();
    $user = User::factory()->create(['email' => 'reset@itsm.local', 'password' => Hash::make('old-password')]);
    $this->postJson('/api/auth/forgot-password', ['email' => 'reset@itsm.local'])->assertOk();
    $this->postJson('/api/auth/forgot-password', ['email' => 'nobody@itsm.local'])->assertOk()
        ->assertJsonPath('message', 'If an account exists for that email, a password reset link has been sent.');
    $token = null;
    \Illuminate\Support\Facades\Notification::assertSentTo($user, \App\Notifications\ResetPasswordNotification::class,
        function ($notification) use (&$token) {
            $ref = new ReflectionProperty($notification, 'token');
            $token = $ref->getValue($notification);
            return true;
        });
    $this->postJson('/api/auth/reset-password', [
        'email' => 'reset@itsm.local', 'token' => $token,
        'password' => 'new-password-1', 'password_confirmation' => 'new-password-1',
    ])->assertOk();
    $this->postJson('/api/auth/login', ['email' => 'reset@itsm.local', 'password' => 'new-password-1'])->assertOk();
});
