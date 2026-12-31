<?php

require __DIR__.'/../app/Domain/Tickets/TicketStatus.php';
require __DIR__.'/../app/Domain/Tickets/TicketPriority.php';
require __DIR__.'/../app/Domain/Tickets/SlaStrategy.php';
require __DIR__.'/../app/Domain/Tickets/PrioritySlaStrategy.php';

use App\Domain\Tickets\PrioritySlaStrategy;
use App\Domain\Tickets\TicketPriority;
use App\Domain\Tickets\TicketStatus;

$checks = [
    TicketStatus::Open->canTransitionTo(TicketStatus::InProgress),
    ! TicketStatus::Open->canTransitionTo(TicketStatus::Closed),
    ! TicketStatus::Closed->canTransitionTo(TicketStatus::Open),
    TicketStatus::Resolved->canTransitionTo(TicketStatus::InProgress),
    (new PrioritySlaStrategy)->dueAt(TicketPriority::Urgent, new DateTimeImmutable('2026-01-01T08:00:00Z'))->format(DATE_ATOM) === '2026-01-01T12:00:00+00:00',
];
foreach ($checks as $index => $passed) {
    if (! $passed) {
        fwrite(STDERR, "Échec du contrôle {$index}\n");
        exit(1);
    }
}
echo count($checks)." contrôles métier réussis.\n";
