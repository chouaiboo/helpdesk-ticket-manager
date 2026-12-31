<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Models\Categorie;
use App\Models\User;
use Illuminate\Support\Collection;

/** Listes courtes pour remplir les menus des formulaires. */
class ListeController extends Controller
{
    public function categories(): Collection
    {
        return Categorie::orderBy('nom')->get(['id', 'nom']);
    }

    public function techniciens(): Collection
    {
        return User::whereIn('role', [Role::N1, Role::N2])->orderBy('name')->get(['id', 'name', 'role']);
    }
}
