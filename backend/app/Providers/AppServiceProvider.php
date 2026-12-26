<?php
namespace App\Providers;

use App\Models\KbArticle;
use App\Models\Ticket;
use App\Observers\TicketObserver;
use App\Policies\KbArticlePolicy;
use App\Policies\TicketPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void
    {
        Ticket::observe(TicketObserver::class);
        Gate::policy(Ticket::class, TicketPolicy::class);
        Gate::policy(KbArticle::class, KbArticlePolicy::class);
        Gate::define('admin', fn ($user) => $user->isAdmin());
        Gate::define('agent-or-above', fn ($user) => $user->isAgentOrAbove());
        Gate::define('lead-or-above', fn ($user) => $user->isLeadOrAbove());
        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)->by($request->user()?->id ?: $request->ip()));
        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(5)->by(strtolower(trim((string) $request->input('email'))).'|'.$request->ip()),
            Limit::perMinute(5)->by($request->ip()),
        ]);
        RateLimiter::for('password-reset', fn (Request $request) => [
            Limit::perMinutes(10, 5)->by(strtolower(trim((string) $request->input('email'))).'|'.$request->ip()),
            Limit::perMinutes(10, 20)->by($request->ip()),
        ]);
    }
}
