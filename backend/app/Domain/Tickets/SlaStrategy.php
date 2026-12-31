<?php

namespace App\Domain\Tickets;

use DateTimeImmutable;

interface SlaStrategy
{
    public function dueAt(TicketPriority $priority, DateTimeImmutable $createdAt): DateTimeImmutable;
}
