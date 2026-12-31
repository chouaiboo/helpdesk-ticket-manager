<?php

namespace App\Domain\Tickets;

use DateTimeImmutable;

final class PrioritySlaStrategy implements SlaStrategy
{
    public function dueAt(TicketPriority $priority, DateTimeImmutable $createdAt): DateTimeImmutable
    {
        $hours = match ($priority) {
            TicketPriority::Low => 72,
            TicketPriority::Normal => 24,
            TicketPriority::High => 8,
            TicketPriority::Urgent => 4,
        };

        return $createdAt->modify("+{$hours} hours");
    }
}
