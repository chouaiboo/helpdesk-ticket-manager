<?php

namespace App\Providers;

use App\Domain\Tickets\PrioritySlaStrategy;
use App\Domain\Tickets\SlaStrategy;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(SlaStrategy::class, PrioritySlaStrategy::class);
    }

    public function boot(): void {}
}
