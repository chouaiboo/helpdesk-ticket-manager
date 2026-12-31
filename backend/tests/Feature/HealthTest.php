<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_health_indique_que_api_et_base_fonctionnent(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertExactJson(['api' => 'ok', 'database' => 'ok']);
    }
}
