<?php

namespace App\Http\Controllers;

use App\Http\Requests\ConnexionRequest;
use App\Http\Requests\InscriptionRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /** Durée de vie d'un token : une journée de travail. */
    private const HEURES_TOKEN = 8;

    /**
     * Crée toujours un demandeur. Les techniciens sont créés par l'admin.
     */
    public function inscription(InscriptionRequest $request): JsonResponse
    {
        $user = User::create($request->safe()->only(['name', 'email', 'password']));

        return $this->repondreAvecToken($user, 201);
    }

    public function connexion(ConnexionRequest $request): JsonResponse
    {
        $user = User::where('email', $request->validated('email'))->first();

        // Même message dans les deux cas : on ne révèle pas si l'e-mail existe
        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages(['email' => 'E-mail ou mot de passe incorrect.']);
        }

        return $this->repondreAvecToken($user);
    }

    public function deconnexion(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function moi(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    private function repondreAvecToken(User $user, int $statut = 200): JsonResponse
    {
        $token = $user->createToken('web', ['*'], now()->addHours(self::HEURES_TOKEN));

        return response()->json([
            'token' => $token->plainTextToken,
            'user' => new UserResource($user),
        ], $statut);
    }
}
