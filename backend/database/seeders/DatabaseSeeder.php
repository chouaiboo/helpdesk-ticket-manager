<?php

namespace Database\Seeders;

use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\Statut;
use App\Enums\TypeCommentaire;
use App\Models\ArticleKb;
use App\Models\Categorie;
use App\Models\Sla;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Données de démonstration, entièrement fictives. Mot de passe : "password".
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        foreach (Priorite::cases() as $priorite) {
            Sla::create(['priorite' => $priorite, 'heures' => $priorite->heuresParDefaut()]);
        }

        $categories = [];
        foreach (['Compte et accès', 'Réseau et VPN', 'Matériel', 'Logiciel', 'Messagerie', 'Imprimante'] as $nom) {
            $categories[$nom] = Categorie::create(['nom' => $nom])->id;
        }

        $users = [];
        foreach ([
            'admin' => ['Nadia Admin', Role::Admin],
            'n1' => ['Karim Niveau-Un', Role::N1],
            'n1b' => ['Salma Niveau-Un', Role::N1],
            'n2' => ['Youssef Niveau-Deux', Role::N2],
            'demandeur' => ['Amine Demandeur', Role::Demandeur],
            'demandeur2' => ['Leila Demandeuse', Role::Demandeur],
        ] as $cle => [$nom, $role]) {
            $users[$cle] = User::factory()->role($role)->create([
                'name' => $nom,
                'email' => "$cle@helpdesk.test",
            ]);
        }

        $articles = [];
        foreach ([
            'vpn' => ['VPN : erreur d\'authentification', "1. Vérifier que le compte n'est pas verrouillé.\n2. Vérifier la date et l'heure du poste.\n3. Supprimer le profil VPN puis le réimporter.\n4. Tester la connexion."],
            'imprimante' => ['Imprimante réseau hors ligne', "1. Vérifier l'adresse IP de l'imprimante.\n2. Redémarrer le spouleur d'impression.\n3. Recréer le port TCP/IP si l'adresse a changé."],
        ] as $cle => [$titre, $solution]) {
            $article = new ArticleKb(['titre' => $titre, 'solution' => $solution]);
            $article->auteur()->associate($users['n2'])->save();
            $articles[$cle] = $article;
        }

        // titre, description, catégorie, priorité, statut, demandeur, technicien,
        // créé il y a X heures, résolu il y a X heures, article
        $tickets = [
            ['Serveur de fichiers inaccessible', 'Tout le service ne peut plus ouvrir le lecteur partagé.', 'Réseau et VPN', Priorite::P1, Statut::EnCours, 'demandeur', 'n2', 6, null, null],
            ['Coupure réseau au 2e étage', 'Aucun poste du 2e étage n\'a de connexion.', 'Réseau et VPN', Priorite::P1, Statut::Nouveau, 'demandeur2', null, 1, null, null],
            ['Compte verrouillé', 'Mon compte est bloqué après plusieurs essais.', 'Compte et accès', Priorite::P2, Statut::EnCours, 'demandeur', 'n1', 3, null, null],
            ['Connexion VPN refusée', 'Erreur d\'authentification depuis ce matin.', 'Réseau et VPN', Priorite::P2, Statut::Resolu, 'demandeur2', 'n2', 30, 25, 'vpn'],
            ['Outlook ne synchronise plus', 'Je ne reçois plus de messages depuis hier.', 'Messagerie', Priorite::P2, Statut::EnAttente, 'demandeur', 'n1b', 12, null, null],
            ['Imprimante hors ligne', 'L\'imprimante du couloir n\'apparaît plus.', 'Imprimante', Priorite::P3, Statut::Ferme, 'demandeur', 'n1', 96, 80, 'imprimante'],
            ['Écran qui clignote', 'Le deuxième écran s\'éteint par moments.', 'Matériel', Priorite::P3, Statut::Nouveau, 'demandeur2', null, 5, null, null],
            ['Excel se ferme tout seul', 'Excel se ferme à l\'ouverture d\'un gros fichier.', 'Logiciel', Priorite::P3, Statut::EnCours, 'demandeur2', 'n1b', 40, null, null],
            ['Accès à un dossier partagé', 'J\'ai besoin d\'un accès en lecture au dossier Projets.', 'Compte et accès', Priorite::P3, Statut::Resolu, 'demandeur', 'n1', 50, 20, null],
            ['Demande de clavier', 'Plusieurs touches ne répondent plus.', 'Matériel', Priorite::P4, Statut::Nouveau, 'demandeur', null, 10, null, null],
            ['Installation de 7-Zip', 'J\'ai besoin de 7-Zip pour ouvrir des archives.', 'Logiciel', Priorite::P4, Statut::Ferme, 'demandeur2', 'n1b', 120, 100, null],
            ['Changement de signature e-mail', 'Mettre à jour mon numéro dans la signature.', 'Messagerie', Priorite::P4, Statut::EnAttente, 'demandeur2', 'n1', 20, null, null],
        ];

        foreach ($tickets as [$titre, $description, $categorie, $priorite, $statut, $demandeur, $technicien, $creeIlYA, $resoluIlYA, $article]) {
            $creeLe = now()->subHours($creeIlYA);

            $ticket = Ticket::factory()->create([
                'titre' => $titre,
                'description' => $description,
                'categorie_id' => $categories[$categorie],
                'priorite' => $priorite,
                'statut' => $statut,
                'demandeur_id' => $users[$demandeur]->id,
                'technicien_id' => $technicien ? $users[$technicien]->id : null,
                'article_kb_id' => $article ? $articles[$article]->id : null,
                'sla_echeance' => $creeLe->copy()->addHours($priorite->heuresParDefaut()),
                'resolu_le' => $resoluIlYA ? now()->subHours($resoluIlYA) : null,
                'created_at' => $creeLe,
            ]);

            if ($technicien) {
                $this->commenter($ticket, $users[$technicien], TypeCommentaire::Interne, 'Ticket pris en charge, diagnostic en cours.');
                $this->commenter($ticket, $users[$technicien], TypeCommentaire::Client, match ($statut) {
                    Statut::EnAttente => 'Bonjour, pouvez-vous nous envoyer une capture d\'écran ?',
                    Statut::Resolu, Statut::Ferme => 'Bonjour, le problème est résolu. Pouvez-vous confirmer ?',
                    default => 'Bonjour, nous traitons votre demande.',
                });
            }
        }
    }

    private function commenter(Ticket $ticket, User $auteur, TypeCommentaire $type, string $texte): void
    {
        $commentaire = $ticket->commentaires()->make(['texte' => $texte, 'type' => $type]);
        $commentaire->auteur()->associate($auteur)->save();
    }
}
