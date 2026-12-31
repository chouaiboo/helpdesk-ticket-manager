<?php

namespace App\Enums;

enum Role: string
{
    case Demandeur = 'demandeur';
    case N1 = 'n1';
    case N2 = 'n2';
    case Admin = 'admin';

    public function estTechnicien(): bool
    {
        return $this === self::N1 || $this === self::N2;
    }
}
