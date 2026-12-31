<?php

namespace App\Enums;

enum TypeCommentaire: string
{
    case Client = 'client';   // visible par le demandeur
    case Interne = 'interne'; // techniciens seulement
}
