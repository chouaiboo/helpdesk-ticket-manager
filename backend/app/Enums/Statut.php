<?php

namespace App\Enums;

enum Statut: string
{
    case Nouveau = 'nouveau';
    case EnCours = 'en_cours';
    case EnAttente = 'en_attente';
    case Resolu = 'resolu';
    case Ferme = 'ferme';

    /**
     * Cycle de vie du ticket (voir le diagramme d'états dans docs/base-projet.md).
     *
     * @return list<self>
     */
    public function suivants(): array
    {
        return match ($this) {
            self::Nouveau => [self::EnCours],
            self::EnCours => [self::EnAttente, self::Resolu],
            self::EnAttente => [self::EnCours],
            self::Resolu => [self::Ferme, self::EnCours],
            self::Ferme => [self::EnCours],
        };
    }
}
