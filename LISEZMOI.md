# PLASMODE

Tu n'es pas un être. Tu es l'instinct d'une chose qui pousse.

## Lancer le jeu

Double-clique sur `Jouer.bat`. Le jeu s'ouvre en plein écran dans une fenêtre Chrome dédiée (ou Edge si Chrome est absent).
Rien à installer : il faut seulement Node.js, déjà présent sur cette machine. Le petit serveur local s'arrête tout seul quand tu fermes le jeu.

Pour quitter : bouton « Quitter » du menu, ou Alt+F4.

## Commandes

| Action | Commande |
|---|---|
| Attirer la matière | Clic gauche maintenu |
| Tracer un courant que la matière suit | Clic gauche maintenu, en déplaçant la souris |
| Repousser la matière, effacer les courants | Clic droit maintenu |
| Taille de l'appel | Molette |
| Zoom (la vue glisse quand la souris touche un bord) | Ctrl + molette |
| Appel total (toute la matière répond) | Maj maintenu + clic gauche |
| Sursaut | Espace |
| Toxine | E |
| Bourgeon (source temporaire) | A |
| Capture d'écran (dossier `captures`) | C |
| Pause | Échap |
| Masquer ou afficher l'interface | H |
| Plein écran | F11 |

## Le principe

- L'organisme est un réseau de veines fait de deux millions d'agents simulés sur la carte graphique.
- Le cœur nourrit le réseau. Un nœud de nourriture relié au cœur par une veine devient une source et fait grandir ta masse.
- Une veine coupée, et tout ce qui se trouve derrière dépérit. C'est vrai pour toi comme pour les colonies rivales.
- Au contact, la matière la plus dense dévore l'autre. Concentre-toi pour percer, étale-toi pour grandir.
- Tu gagnes une boîte en dévorant le cœur de chaque rivale. Tu la perds si ton cœur tombe.
- Après chaque boîte gagnée, tu choisis une mutation qui te suit pour le reste de la culture.

## Technique

WebGL2 pur, aucun moteur, aucune dépendance. Tout le son est synthétisé en direct.
Les réglages (volume, finesse de la matière, halo) sont dans le menu « Réglages ».
La progression est enregistrée dans le dossier `.profil` à côté du jeu.
