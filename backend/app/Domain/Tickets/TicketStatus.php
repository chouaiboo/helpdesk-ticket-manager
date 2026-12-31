<?php

namespace App\Domain\Tickets;

enum TicketStatus: string
{
    case Open = 'open';
    case InProgress = 'in_progress';
    case Waiting = 'waiting';
    case Resolved = 'resolved';
    case Closed = 'closed';

    public function canTransitionTo(self $next): bool
    {
        return in_array($next, match ($this) {
            self::Open => [self::InProgress],
            self::InProgress => [self::Waiting, self::Resolved],
            self::Waiting => [self::InProgress],
            self::Resolved => [self::InProgress, self::Closed],
            self::Closed => [],
        }, true);
    }
}
