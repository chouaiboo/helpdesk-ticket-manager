<?php

namespace App\Policies;

use App\Enums\Role;
use App\Enums\Statut;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Qui a le droit de faire quoi sur un ticket.
 */
class TicketPolicy
{
    /**
     * Un demandeur voit ses tickets, les autres rôles voient tout.
     * Refus en 404 : on ne révèle pas qu'un ticket existe.
     */
    public function view(User $user, Ticket $ticket): Response
    {
        return $user->role !== Role::Demandeur || $ticket->demandeur_id === $user->id
            ? Response::allow()
            : Response::denyAsNotFound();
    }

    public function create(User $user): bool
    {
        return $user->role === Role::Demandeur;
    }

    /**
     * Le demandeur corrige son ticket tant que personne ne l'a traité.
     * Un ticket fermé n'est modifiable par personne.
     */
    public function update(User $user, Ticket $ticket): Response
    {
        if ($user->role === Role::Demandeur) {
            if ($ticket->demandeur_id !== $user->id) {
                return Response::denyAsNotFound();
            }

            return $ticket->statut === Statut::Nouveau && $ticket->technicien_id === null
                ? Response::allow()
                : Response::deny('Ce ticket est déjà pris en charge.');
        }

        return $this->refuserSiFerme($ticket);
    }

    public function assigner(User $user, Ticket $ticket): Response
    {
        if ($user->role === Role::Demandeur) {
            return $ticket->demandeur_id === $user->id
                ? Response::deny('Action non autorisée pour votre rôle.')
                : Response::denyAsNotFound();
        }

        return $this->refuserSiFerme($ticket);
    }

    /**
     * L'enchaînement des statuts est dans Statut::suivants().
     * Ici, on décide seulement quel rôle peut faire quel passage.
     */
    public function changerStatut(User $user, Ticket $ticket, Statut $vers): Response
    {
        $rouvrir = in_array($ticket->statut, [Statut::Resolu, Statut::Ferme], true) && $vers === Statut::EnCours;

        [$autorise, $message] = match (true) {
            $rouvrir => [
                $user->role === Role::N2,
                'Seul un technicien N2 peut rouvrir un ticket.',
            ],
            $vers === Statut::Ferme => [
                $ticket->demandeur_id === $user->id || $user->role === Role::Admin,
                'Seul le demandeur valide la fermeture.',
            ],
            $ticket->technicien_id === null => [
                $user->role->estTechnicien(),
                'Seul un technicien peut prendre un ticket en charge.',
            ],
            default => [
                $ticket->technicien_id === $user->id,
                'Seul le technicien assigné peut changer ce statut.',
            ],
        };

        return $autorise ? Response::allow() : Response::deny($message);
    }

    /** Un N1 passe son ticket en cours à un N2. */
    public function escalader(User $user, Ticket $ticket): Response
    {
        return $user->role === Role::N1
            && $ticket->technicien_id === $user->id
            && $ticket->statut === Statut::EnCours
                ? Response::allow()
                : Response::deny('Seul le N1 assigné peut escalader un ticket en cours.');
    }

    /** L'accès au ticket est déjà vérifié par view(). */
    public function commenter(User $user, Ticket $ticket): Response
    {
        return $this->refuserSiFerme($ticket);
    }

    /** Le technicien assigné indique l'article qui a servi à résoudre. */
    public function lierArticle(User $user, Ticket $ticket): Response
    {
        return $ticket->technicien_id === $user->id
            ? $this->refuserSiFerme($ticket)
            : Response::deny('Seul le technicien assigné peut lier un article.');
    }

    public function delete(User $user, Ticket $ticket): bool
    {
        return $user->role === Role::Admin;
    }

    private function refuserSiFerme(Ticket $ticket): Response
    {
        return $ticket->statut === Statut::Ferme
            ? Response::deny('Un ticket fermé ne peut plus être modifié.')
            : Response::allow();
    }
}
