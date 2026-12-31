<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Http\Requests\UtilisateurRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UtilisateurController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return UserResource::collection(User::orderBy('name')->get());
    }

    public function store(UtilisateurRequest $request): JsonResponse
    {
        $user = new User($request->safe()->only(['name', 'email', 'password']));
        $user->role = Role::from($request->validated('role'));
        $user->save();

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    public function update(UtilisateurRequest $request, User $utilisateur): UserResource
    {
        $role = Role::from($request->validated('role'));

        // L'admin connecté garde son rôle : il reste toujours au moins un admin
        if ($utilisateur->is($request->user()) && $role !== $utilisateur->role) {
            throw ValidationException::withMessages(['role' => 'Vous ne pouvez pas changer votre propre rôle.']);
        }

        DB::transaction(function () use ($request, $utilisateur, $role) {
            $utilisateur->fill($request->safe()->only(['name', 'email']));
            $utilisateur->role = $role;

            if ($request->validated('password')) {
                $utilisateur->password = $request->validated('password');
                // Nouveau mot de passe : les anciennes sessions sont fermées
                $utilisateur->tokens()->delete();
            }
            $utilisateur->save();

            // Il n'est plus technicien : ses tickets non résolus redeviennent libres
            if (! $role->estTechnicien()) {
                $utilisateur->ticketsAssignes()->whereNull('resolu_le')->update(['technicien_id' => null]);
            }
        });

        return new UserResource($utilisateur);
    }

    public function destroy(Request $request, User $utilisateur): Response
    {
        $refus = match (true) {
            $utilisateur->is($request->user()) => 'Vous ne pouvez pas supprimer votre propre compte.',
            $utilisateur->ticketsCrees()->exists() || $utilisateur->commentaires()->exists() => 'Cet utilisateur a des tickets ou des messages. Son compte doit être gardé.',
            default => null,
        };
        if ($refus) {
            throw ValidationException::withMessages(['utilisateur' => $refus]);
        }

        DB::transaction(function () use ($utilisateur) {
            $utilisateur->tokens()->delete();
            $utilisateur->delete();
        });

        return response()->noContent();
    }
}
