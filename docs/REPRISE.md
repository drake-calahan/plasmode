# Reprendre le développement

État au 28 décembre 2026. La phase est close et tout est en pause : cette page dit où en est le jeu, ce qui reste à finir et par où commencer.

## Où en est le jeu

- **En ligne, à l'essai** : https://drake-calahan.github.io/plasmode/v2/ (branche `v2`). La version 1.5.1 reste à l'adresse principale (branche `main`).
- **Jouable du début à la fin** : L'éveil, Le détour, Premier contact et La lampe (acte I), puis Carmin (acte II) à la suite. Le dédale (acte II) se joue seul, par l'adresse `?lieu=dedale`.
- **Carmin** : ouvert à la clôture. Jugé une fois sur 100 parties : le joueur neuf simulé en gagne 88 (borne : 60 à 90, donc près du plafond), attendre n'en gagne aucune. Répondre à Carmin sur le terrain ne rapporte toujours rien, et le lieu vit trop peu : c'est T3-7. L'acte II ne se sauve pas : fermer la page à Carmin ramène à la fin de La lampe.
- **Pas encore faits** : les quatre autres lieux de l'acte II (La mer de sel, La fièvre, Les trois cœurs, L'étau), les actes III à VI, le manuel de la v2. La version 2.0 n'est donc pas livrée.
- **Le paquet** `plasmode-2.0.0-avant.1.zip` est dans le dossier du projet, `plasmode-v2/paquet/` : on décompresse, puis `Jouer.bat` ou `./jouer.sh`. Il se refait avec `PLASMODE_VERSION=2.0.0-avant.1 node tools/construire.mjs --zip`. Le manuel qu'il contient est encore celui de la 1.5. Il n'est pas sur la page des versions : l'étiquette `v2.0.0-avant.1` n'a pas pu être poussée à la clôture ; la pousser crée l'avant-version.

## Les branches

| Branche | Ce qu'elle est |
|---|---|
| `main` | La version 1.5.1 publiée. Y fusionner `v2` publie la version 2.0 : à ne faire qu'à la livraison (demande de fusion 1, en brouillon). |
| `v2` | Le tronc de la version 2.0. Tout nouveau travail en part. |
| `j3` | Le même commit que `v2`, gardé parce que des outils et des registres le nomment. L'avancer après chaque fusion. |
| `j4` | L'acte III commencé puis arrêté le 21 décembre (Le noir). Très en retard sur `v2` : y fusionner `v2` d'abord (demande de fusion 5, en brouillon). |
| `reprise/…` | Un travail commencé, pas au niveau, gardé pour la suite. Voir plus bas. |

Les branches `essais/…`, `batteries/…`, `claude/…`, `j1-…`, `j2…`, `j3-murs`, `ui-u1`, `apercu-v2` et `v2-…` ne servent plus. Elles sont toutes dans une sauvegarde complète (un « bundle » git vérifié, dans le dossier du projet, `plasmode-v2/archives/`). Leur suppression sur GitHub a été refusée à la session qui a fait la clôture : `finir-le-rangement.sh`, dans `plasmode-v2/paquet/`, la fait et pousse l'étiquette du paquet, avec un compte qui en a le droit. Une fois supprimées, on les relit par `git clone <fichier>.bundle ancien`.

## Commencé, pas mis en ligne

| Sujet | Où | Pourquoi c'est arrêté | Pour reprendre |
|---|---|---|---|
| Le Trésor plein sert : [Hâter] | `reprise/t2b-22-tresor-plein` | Jugé une fois, une borne sur quatorze manquée : attaquer sans autre plan gagne 64 parties sur 100, pour 60 au plus (48 sans [Hâter]) | Avec T2b-21. Vérifier d'abord la plaie hâtée, sans doute la cause. La [Poussée] qui dit vrai et le cadre de « 1 coupé » ne dépendent pas de [Hâter] et peuvent sortir seuls. |
| Un Appel qui attend son tour ne s'éteint plus | `reprise/t2b-28-appel-en-attente` | Moins d'Appels perdus (42 % puis 35 %), mais le joueur simulé à l'écran passe de 117 à 96 victoires sur 140, et 76 Appels s'éteignent encore sans cause dite | `docs/v2/s1/lot-t2b-28.md` sur la branche. Trouver la cause du recul (une piste : l'Appel qui attend garde son jeton). Reste aussi la trace laissée par l'Appel éteint, avec [Relancer]. |
| Une erreur du jeu se dit et offre de reprendre | `reprise/t2b-30-erreur-a-l-ecran` | Pas fini | [La note](v2/reprise/t2b-30-erreur-a-l-ecran.md) |
| « Azur a encore 445 S à manger » | `reprise/t2b-19-azur-a-manger` | Écrit, pas retenu ni jugé | À prendre ou à laisser |
| La recherche des pannes par objet mort | `reprise/essais-objets-morts` | Elle ne retrouve pas la panne connue de la Fusion | [La note de T2b-30](v2/reprise/t2b-30-erreur-a-l-ecran.md) ; ne jamais fusionner cette branche |

Pas commencés, mais préparés :

- [T2b-31](v2/reprise/t2b-31-sous-un-panneau.md) : rien d'utile sous un panneau. Les nombres sont pris.
- [T2b-21](v2/reprise/t2b-21-couper-compte.md) : la Lame doit payer davantage, et se viser au doigt.
- [T3-7](v2/reprise/t3-7-terrain-de-carmin.md) : un terrain qui vit et une attente remplie à Carmin.
- [T3-8](v2/reprise/t3-8-objectif-touche.md) : toucher l'Objectif dit comment gagner, dans les six lieux.

## Défauts connus de l'écran

Vus dans la vraie page, pas corrigés :

1. Une bulle peut couvrir le cœur.
2. En écran couché (740 × 360), un panneau couvre trop de carte.
3. Le coin d'un bouton est pris une seconde par la croix d'une bulle.
4. La tête de l'épingle est passée neuf fois sous le panneau du haut.
5. « 6 / s de suite » est coupé à 1400 px.
6. La chair est trop sombre à 390 px.
7. « repu » s'affiche dans la lentille Revenu.
8. Deux ordres d'un même bras au repos se recouvrent.
9. Entre deux flocons voisins d'une cellule, [Appel ici] manque.
10. Un toucher court compte comme long quand la page rame.
11. Un bras mort à sa fourche peut rompre une boucle.
12. La ligne du gain nomme parfois mal la cause d'une chute.

## Les essais

- `npm test` : environ 5 700 essais. **Six échouent, et ce sont les seuls admis** : `coupe.test.mjs` (la coupe de tronc contournée, la vraie boucle), `emergence.test.mjs` (l'exploration clairsemée, les deux famines du tiers lointain) et `tresor.test.mjs` (le trésor à deux nutriments). Un septième échec est un vrai défaut.
- Neuf mutations anciennes ne sont prises par aucun essai ; le registre les nomme.
- La vérification GitHub joue les essais en quatre tranches, de 15 à 35 minutes.
- Les images des rapports ne sont plus dans la branche. Leurs liens mènent au commit `c2386c43`, qui les garde.

## Par où commencer

1. Lire cette page, [docs/v2/](v2/LISEZMOI.md) et [CONSTRUCTION.md](CONSTRUCTION.md). Partir de `v2`.
2. Choisir une seule suite. Je recommande dans cet ordre : T3-7 (Carmin doit vivre), T2b-31 (rien sous un panneau), puis T2b-21 avec T2b-22 (couper et dépenser doivent compter). Ensuite seulement un nouveau lieu, La mer de sel.
3. Garder la méthode : une décision écrite avant de changer une règle ; l'essai rouge d'abord ; des bornes fixées avant de lire les nombres, jugées une seule fois sur des parties jamais lues ; la vraie page jouée avant de publier.

Pour les cahiers (dossier du projet, `plasmode-v2/travail/cahiers/`) : prochaine décision libre, 281. Prochain champ libre de la trame : 64. Graines réservées, jamais lues : 1101 à 1300 (T2b-21), 5301 à 5400 (T3-7), 5401 à 5500.
