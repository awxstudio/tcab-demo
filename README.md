# Très chers amis blasés — application de démonstration V0.7.1

Dossiers clients, visites pièce par pièce, photos, devis et factures en PDF, sur tablette.

> **IMPORTANT : utilisez uniquement des données, photos et documents fictifs.** Il n'y a ni mot de passe, ni serveur, ni sauvegarde automatique.

## Démarrer sur Windows

1. Dans VS Code, ouvrir le dossier `TCAB_Logiciel_V0_7`.
2. Installer l'extension **Live Preview** de Microsoft (`ms-vscode.live-server`).
3. Ouvrir `index.html`, puis **Afficher l'aperçu**.
4. Pour simuler la tablette : outils de développement du navigateur, 712 × 1138 (portrait) puis 1138 × 712 (paysage).

## Où modifier quoi ?

| Fichier | Rôle |
|---|---|
| `assets/js/config.js` | Listes de choix : pièces, nuisibles, travaux, types de documents |
| `assets/js/icones.js` | Dessins des icônes |
| `assets/js/outils.js` | Dates, montants, messages |
| `assets/js/donnees.js` | Clients, visites, documents : lecture, enregistrement, suppression |
| `assets/js/fichiers.js` | Photos et PDF |
| `assets/js/sauvegarde.js` | Sauvegarde complète et restauration |
| `assets/js/vues.js` | Écrans |
| `assets/js/impression.js` | Compte rendu imprimé |
| `assets/js/app.js` | Réactions aux boutons et formulaires |
| `assets/css/style.css` | Couleurs (dans `:root`) et mise en page |
| `sw.js` | Mode hors ligne. À chaque livraison, changer `CACHE` et y ajouter tout nouveau fichier |
| `docs/BASE_DE_DONNEES_FUTURE.sql` | Schéma indicatif, non utilisé |

## Sauvegarder et restaurer

**Réglages > Sauvegarder** crée un fichier `sauvegarde-tcab-DATE.json` avec les fiches, les photos et les PDF. Il n'est pas chiffré : à conserver en lieu sûr, ailleurs que sur la tablette.

**Restaurer une sauvegarde** remplace toutes les données de l'appareil, après confirmation. Les exports de la V0.6 sont acceptés, mais ils ne contiennent pas les photos.

Les données sont propres au navigateur et à l'adresse utilisée. Pour changer d'adresse ou d'appareil : sauvegarder d'un côté, restaurer de l'autre.

## Pas encore prêt

Mot de passe, serveur, synchronisation, sauvegarde automatique, durée de conservation des données.
