<?php

namespace Database\Factories;

use App\Enums\Priorite;
use App\Enums\Statut;
use App\Models\Categorie;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Ticket>
 */
class TicketFactory extends Factory
{
    public function definition(): array
    {
        return [
            'titre' => fake()->sentence(5),
            'description' => fake()->paragraph(),
            'priorite' => Priorite::P3,
            'statut' => Statut::Nouveau,
            'demandeur_id' => User::factory(),
            'categorie_id' => fn () => Categorie::firstOrCreate(['nom' => 'Matériel'])->id,
            'sla_echeance' => fn (array $ticket) => now()->addHours($ticket['priorite']->heuresParDefaut()),
        ];
    }
}
