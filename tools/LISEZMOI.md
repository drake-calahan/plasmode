# Les outils

Rangés ici depuis le début de la v2. Beaucoup sont appelés par les essais ou cités par les rapports à leur chemin : on ne les déplace pas, on les trouve par cette page.

| Dossier | Ce qu'on y trouve |
|---|---|
| `automates/` | Les joueurs simulés, communs aux essais et aux batteries. |
| `banc/` | Les essais joués dans une vraie page, par `banc.ps1` (carte graphique, Windows) ou `conteneur.mjs` (Chromium sans tête). `site.mjs` contrôle le site publié. |
| `moteurs/` | La comparaison du calcul d'un moteur de navigateur à l'autre. |
| `sondes/` | Une sonde ou une table de mutations par lot : `mutations-<lot>.mjs` casse le code et vérifie qu'un essai le voit. |
| `t/` | Les essais de la v1. |

## Un par un

| Outil | À quoi il sert |
|---|---|
| `alleles.mjs` | Les allèles de la première pioche sous Node |
| `alloc-structures.mjs` | Mémoire allouée par la passe des structures |
| `alloc.mjs` | Allocations du tic, mesurées et non cherchées au grep |
| `anisotropie.mjs` | Anisotropie du réseau |
| `apercus.mjs` | J2-25, aperçus des réglages |
| `arene-acte2.mjs` | L'arène des lieux de l'acte II |
| `arene-ecran.mjs` | Les passages finaux du lot C sur les parties réelles d'Éveil, sous Node |
| `arene-j2-suite.mjs` | L'arène des batteries restantes du jalon 2 |
| `arene-j2.mjs` | L'arène du jalon 2 |
| `arene.mjs` | L'arène |
| `azur.mjs` | J2-12, partie longue sur la scène |
| `balayage-allocations.mjs` | Balayage des allocations d'un redessin de l'écran |
| `biais-position.mjs` | Diagnostic du biais de position |
| `bilan-t4.mjs` | Le bilan de la tâche T4 du J3, lu sur le relevé du run d'essais de la branche essais/contact-2026-12-11 |
| `bilan-t5.mjs` | Le bilan de la tâche T5 du J3, lu sur le relevé du run d'essais de la branche essais/contact-t5-2026-12-12 |
| `boucle-diag.mjs` | Diagnostic de l'essai « la coupe d'une vraie boucle est contournée » |
| `campaign.mjs` | Joue toute la campagne avec le joueur scripté, génome cumulatif |
| `cdp.mjs` | Outil de test |
| `construire.mjs` | Construction de PLASMODE, sans dépendance |
| `conteneur.mjs` | Banc sans carte graphique |
| `convergence.mjs` | Convergence du solveur |
| `couloir-ecran.mjs` | Le couloir des essais de sortie et sa politique écran |
| `cout-depart.mjs` | Coût de chargement d'un départ pré-simulé |
| `cout-entrelace.mjs` | Coût d'une passe des structures, deux arbres mesurés à tour de rôle |
| `cout-structures.mjs` | Coût d'une passe des structures |
| `cout-tic.mjs` | Le coût du tic d'un arbre donné |
| `desopt.mjs` | Désoptimisations du tic |
| `determinisme-structures.mjs` | Déterminisme des structures |
| `difficulte-proche.mjs` | La politique « le plus proche, flocons tenus compris » de la mesure de difficulté de l'Éveil, rejouée par les vraies commandes de partie.js, sous les… |
| `docs.mjs` | Les documents disent-ils la même chose que le jeu ? Une seule source de vérité |
| `fantome-local.mjs` | J2-30 « Fantôme local » et le temps de calcul du fantôme complet de J2-31 |
| `figer-sauvegarde-j1.mjs` | L'outil qui fige tests/donnees/sauvegarde-j1-eveil.plsm |
| `figer-sauvegarde-j2-v2.mjs` | L'outil qui fige tests/donnees/sauvegarde-j2-contact-v2.plsm |
| `figer-sauvegarde-j3-v5.mjs` | L'outil qui fige tests/donnees/sauvegarde-j3-eveil-v5.plsm |
| `fil-node.mjs` | Le fil de la logique sous Node |
| `fourche.mjs` | Le test de fourche de J2-35 |
| `grandeurs.mjs` | Les grandeurs des chroniques, définies une fois sur le monde |
| `icones.mjs` | Fabrique les icônes de l'application sans aucune dépendance |
| `journaux-j2.mjs` | Enregistrement des journaux du J2 |
| `modele.mjs` | Docs/v2/modele.md dit-il ce que fait le code ? Une seule source de vérité pour les paramètres et pour l'ordre du tic |
| `morceaux.mjs` | Morceaux du corps, cœur délié, mort avec du sucre au sol |
| `murray.mjs` | J2-22 Murray |
| `parade-raid.mjs` | La table de parade du raid de Carmin |
| `parite-structures.mjs` | Parité des structures avec le prototype |
| `parite.mjs` | Parité du portage avec le prototype « morphologie » |
| `percee.mjs` | Mesure de J2-02 a, la percée, et grille de la décision 55 |
| `perf-fil.mjs` | Le tic au Worker contre le tic au fil principal |
| `perf.mjs` | Coût d'un tic |
| `pioche-cartes.mjs` | Les données des cartes de la pioche |
| `plafond-empreintes.mjs` | Lot P0, décision 6 |
| `plafonds-structures.mjs` | Usage des plafonds des structures |
| `png.mjs` | Écriture d'images PNG sans dépendance |
| `premiers-passages.mjs` | Premiers passages du lot 0b, publiés sans valeur de verdict |
| `puits-seuil.mjs` | J2-42, puits à seuil |
| `reglage-contact.mjs` | Préchargement de mesure |
| `releve-ci.mjs` | Le relevé d'un run de CI |
| `repro-r2.mjs` | Lot P0 |
| `stabilite-structures.mjs` | Stabilité des structures sur le corps porté |
| `symetrie.mjs` | Diagnostic de symétrie de duelMiroir avec deux rivales sauvages |
| `tests-fil.mjs` | Tous les essais dans un fil |
| `tranche-ci.mjs` | Une tranche des batteries du J3 en CI, jouée par la tâche `tranche` de .github/workflows/batteries-j3.yml |
| `tresor-croissance.mjs` | La part du trésor et de la Poussée dans la croissance |
| `verif-carmin.mjs` | Le relevé et le verdict de Carmin |
| `verif-contact.mjs` | La vérification de Premier contact |
| `verif-dedale.mjs` | Le relevé et le verdict du Dédale |
| `verif-j3.mjs` | Le pilotage du J3 |
| `verif-lampe.mjs` | La vérification de La lampe avant toute batterie |
| `verifier-ecran.mjs` | `npm run verifier-ecran` |
| `verifier-recalages.mjs` | Le registre des recalages |
| `voir.mjs` | Images d'un monde logique, pour regarder une partie sans navigateur |
