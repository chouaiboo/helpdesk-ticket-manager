<?php

namespace App\Http\Requests;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** Création et modification d'un utilisateur par l'admin. */
class UtilisateurRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->email)) {
            $this->merge(['email' => Str::lower(trim($this->email))]);
        }
    }

    public function rules(): array
    {
        $utilisateur = $this->route('utilisateur');

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)->ignore($utilisateur)],
            'role' => ['required', Rule::enum(Role::class)],
            // En modification, un mot de passe vide veut dire "ne pas changer"
            'password' => [$utilisateur ? 'nullable' : 'required', 'string', 'min:8', 'max:72'],
        ];
    }
}
