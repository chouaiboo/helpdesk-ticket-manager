<?php

namespace Database\Seeders;

use App\Domain\Tickets\PrioritySlaStrategy;
use App\Domain\Tickets\TicketPriority;
use App\Domain\Tickets\TicketStatus;
use App\Models\Category;
use App\Models\Ticket;
use DateTimeImmutable;
use Illuminate\Database\Seeder;

class NorthDeskSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [];
        foreach (['Poste de travail', 'Applications', 'Réseau', 'Accès'] as $name) {
            $categories[$name] = Category::firstOrCreate(['name' => $name]);
        }

        $examples = [
            ['Écran externe à reconnecter', 'Poste de travail', TicketPriority::Normal, TicketStatus::Open],
            ['Rapport de démonstration indisponible', 'Applications', TicketPriority::High, TicketStatus::InProgress],
            ['Connexion du laboratoire à vérifier', 'Réseau', TicketPriority::Low, TicketStatus::Resolved],
        ];
        foreach ($examples as [$title, $category, $priority, $status]) {
            if (Ticket::where('title', $title)->exists()) {
                continue;
            }
            $ticket = new Ticket;
            $ticket->category_id = $categories[$category]->id;
            $ticket->title = $title;
            $ticket->description = 'Exemple fictif pour la démonstration NorthDesk.';
            $ticket->priority = $priority;
            $ticket->status = $status;
            $ticket->due_at = (new PrioritySlaStrategy)->dueAt($priority, new DateTimeImmutable);
            $ticket->save();
        }
    }
}
