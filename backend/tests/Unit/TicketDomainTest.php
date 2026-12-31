<?php

namespace Tests\Unit;

use App\Domain\Tickets\PrioritySlaStrategy;
use App\Domain\Tickets\TicketPriority;
use App\Domain\Tickets\TicketStatus;
use DateTimeImmutable;
use PHPUnit\Framework\TestCase;

class TicketDomainTest extends TestCase
{
    public function test_state_transitions(): void
    {
        self::assertTrue(TicketStatus::Open->canTransitionTo(TicketStatus::InProgress));
        self::assertFalse(TicketStatus::Open->canTransitionTo(TicketStatus::Closed));
        self::assertFalse(TicketStatus::Closed->canTransitionTo(TicketStatus::Open));
        self::assertTrue(TicketStatus::Resolved->canTransitionTo(TicketStatus::InProgress));
    }

    public function test_priority_sets_the_deadline(): void
    {
        $start = new DateTimeImmutable('2026-01-01T08:00:00+00:00');
        $due = (new PrioritySlaStrategy)->dueAt(TicketPriority::Urgent, $start);
        self::assertSame('2026-01-01T12:00:00+00:00', $due->format(DATE_ATOM));
    }
}
