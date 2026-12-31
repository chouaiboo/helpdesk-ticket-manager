<?php

namespace App\Enums;

enum Priorite: string
{
    case P1 = 'P1'; // service arrêté
    case P2 = 'P2';
    case P3 = 'P3';
    case P4 = 'P4';

    /**
     * Délai du cahier des charges. L'admin pourra le changer dans la table slas.
     */
    public function heuresParDefaut(): int
    {
        return match ($this) {
            self::P1 => 4,
            self::P2 => 8,
            self::P3 => 24,
            self::P4 => 72,
        };
    }
}
