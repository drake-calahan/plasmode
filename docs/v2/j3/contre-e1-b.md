# Seconde contre-épreuve de la tâche E1 du J3 (E1-1)

Tâche éprouvée : les corrections d'E1 après sa première contre-épreuve (contre-e1.md, commit 4b9f238, « non tenu »
pour le majeur D1, mineurs m1 à m3, remarque n1). Commits : 200fc57 (essais seuls : D1, m1, m2) et 95e3375 (rapport,
lot-e1.md § 6 points 5 à 8 et § 8 ; registres). Aucun code n'a changé : `git log --oneline 4b9f238..95e3375 -- src/
tools/` est vide. Cadre : décision 70 (f) du § 0.10 et décision 83 du § 0.13 (une tâche corrigée est contre-éprouvée de
nouveau avant la suivante ; ordre E1, puis L1). Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit d'E1.

Copies de travail :
- /tmp/contre-e1-b, à 200fc57 (`git worktree add --detach`, retirée à la fin) : copie propre (npm test, verifier) ;
- copie jetable au scratchpad de la session (`git archive 200fc57`, dossier `ce1b/mut`) : les mutations, une à la fois,
  le fichier rendu après chaque passage ; `verif-j3` est lancé dans /home/user/plasmode-j3, à 95e3375.

Pièces lues : § 0.13 (décisions 80 à 83), § 0.12 (décision 78 f), § 0.11, § 0.10 (décision 70 f), § 0.7 du cahier du
J3 ; contre-e1.md ; lot-e1.md § 6 et § 8 ; taches.md ; les diffs de 200fc57 et de 95e3375 ligne à ligne. Toutes les
durées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds).

**Verdict : tenu.** Chaque correction est reproduite. Les six mutations de la première contre-épreuve survivent toutes
au fichier d'essais de 4b9f238 (10 sur 10) et sont toutes prises par celui de 200fc57 (13 sur 14, chaque fois avec le
message annoncé par l'auteur). Huit mutations à moi sont prises aussi. La mesure du point 5 de lot-e1.md (état sous
`evolution` : 4 échecs de J2-45) se rejoue. Aucun refus n'était à juger. Aucun défaut bloquant ni majeur ne reste ; un
mineur neuf (n1, les mutations du § 8.1 de lot-e1.md tournées par un script resté hors du dépôt) va au directeur.

## 1. Suite, vérificateur, registres, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `time nice -n 19 npm test` à 200fc57 | 1 737 essais, 1 731 passent, 6 échouent, 0 annulé, 0 sauté. Les six sont la dette nommée : n° 364 et 365 (coupe de tronc contournée, vraie boucle), 467 (exploration clairsemée), 469 et 470 (famines du tiers lointain, 5 et 20 graines), 1645 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. 12 min 8 s de mur, 34 min 56 s de processeur | tenu |
| Compte | même sortie | 1 737 = 1 733 (contre-e1.md) + les quatre essais neufs de 200fc57 | tenu |
| Fichier de l'Horloge | `nice -n 19 node --test tests/alleles-acte2.test.mjs` (copie jetable) | 14 sur 14 | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 196 fichiers, syntaxe correcte » ; code 0 | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` | ok, 114 critères (5 passés, 5 en cours, 104 à faire) | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches` à 95e3375 | ok, aucune violation ; attentes : P0-2, et E1-1 (contre-épreuve « non tenu »), levée par la ligne de cette contre-épreuve | tenu |
| CI de 95e3375 | `gh api repos/…/actions/runs?head_sha=95e3375…`, puis `actions/jobs/<id>/logs` | runs 48973262854 et 48973259187 (jobs 150628732149 et 150628721325, « verifier ») : 1 737 essais, 1 731 passent, 6 échouent, les mêmes six de la dette (n° 364, 365, 467, 469, 470, 1645) ; conclusion « failure » par ces seuls six (lus après le commit 8962040 de ce rapport) | tenu |

## 2. Défauts de la première contre-épreuve

### D1 (majeur) : corrigé, reproduit

Reproduction de contre-e1.md rejouée : avec le fichier d'essais de 4b9f238 posé dans la copie jetable, l'appel de
`chocSubi` ôté dans `laborantin` (observateur.js l. 501), dans `bruler` (l. 450) ou dans `couperEtranger` (coupe.js
l. 266) laisse `tests/alleles-acte2.test.mjs` à **10 sur 10** : le défaut était réel.

Avec le fichier de 200fc57, une mutation à la fois (script `ce1b/muter.mjs`, motif remplacé une seule fois, sinon non
appliqué) :

| Mutation | Résultat | Message |
|---|---|---|
| M1 appel ôté dans laborantin | 13 sur 14 | « choc de lampe au tic 3 599 » |
| M2 appel ôté dans bruler | 13 sur 14 | « choc de lampe au tic 3 599 » |
| M3 appel ôté dans couperEtranger | 13 sur 14 | « choc de coupe au tic 100 » |

Ce sont les nombres et les messages du commit 200fc57 et du § 8.1 de lot-e1.md. Ce que contre-e1.md demandait est
tenu : la lampe en octants et la lampe qui brûle notent un choc de lampe au tic de l'intervention (3 599), jamais à
l'annonce (1 799) ; la seconde chute pose l'horloge (lampe, 3 599, 5 399, prevu 7 199) avec la zone du Choix ; une
entaille (tic 100, aucune cellule ôtée) puis une coupe (tic 400) d'une rivale notent un choc de coupe et posent
l'horloge (coupe, 100, 400, prevu 700) sur le segment élargi ; rien sans l'allèle ; rien sous `sansIntervention`.

Les essais ne sont pas des tautologies. La zone de la lampe en octants est recomptée par l'essai à partir de
`facteurLampe`, indépendamment du code. Mes mutations, sur la même copie, une à la fois :

| Mutation à moi | Résultat | Message |
|---|---|---|
| X1 la lampe en octants notée comme choc de sel | 13 sur 14 | « choc de lampe au tic 3 599 » |
| X2 disque brûlé : carré de rayon R − 1 | 13 sur 14 | « zone : le carré du disque brûlé » |
| X3 coupe : segment non élargi (rc = 0) | 13 sur 14 | « zone : le segment élargi du rayon de coupe de la cible » |
| X4 entaille sans choc (`if (aEntailler === 0)` devant l'appel) | 13 sur 14 | « choc de coupe au tic 100 » |
| X5 laborantin : rectangle élargi d'une colonne | 13 sur 14 | « zone : le rectangle des cellules éclairées » |
| X6 coupe : le choc va à l'attaquant (o au lieu de q) | 13 sur 14 | « choc de coupe au tic 100 » |
| X7 un choc de lampe noté aussi sous `sansIntervention` | 13 sur 14 | « aucune lampe tombée, aucun choc » |

Ordre : le défaut était un manque d'essais sur un code déjà livré (b6de0c5). La correction est faite d'essais seuls,
dans un commit à part (200fc57 ne touche que tests/alleles-acte2.test.mjs, 184 lignes ajoutées, aucune ôtée), et
aucun code ne suit. Leur échec est montré par les mutations ci-dessus, pas par un code absent : c'est la seule forme
possible, et c'est celle que contre-e1.md demandait (« vus en échec sur une copie sans ces appels »).

### m1 (mineur) : corrigé, reproduit

Avec le fichier de 4b9f238, `gel: 119` et `gel: 121` laissent 10 sur 10 (reproduction de contre-e1.md). Avec celui de
200fc57, une mutation à la fois :

| Mutation | Résultat | Message |
|---|---|---|
| M4 `gel: 119` | 13 sur 14 | « le tic 3 059 est encore gelé » |
| M5 `gel: 121` | 13 sur 14 | « le tic 3 060 est dégelé » |

L'essai renforcé est « J3-40 (3) Horloge interne : la zone gèle à prevu − 60 ». Le diff n'y ôte aucune ligne
(`git show 200fc57 | grep -c '^-[^-]'` : 0). Le commit cite la forme d'avant : pointes lues après les tics 2 940 à
3 058 seulement, et `horlogeGele` au tic 3 061. L'essai lit maintenant le gel au tic 3 059 (encore gelé, aucune pointe
dans Z après lui) et au tic 3 060 (dégelé, des pointes dès ce tic), comme contre-e1.md le demandait.

### m2 (mineur) : corrigé, reproduit

Avec le fichier de 4b9f238, la ligne `if (porteHorloge(org) === 0) { effacer(H); return; }` ôtée laisse 10 sur 10.
Avec celui de 200fc57 :

| Mutation | Résultat | Message |
|---|---|---|
| M6 la ligne ôtée | 13 sur 14 | « horloge à sa valeur de chargement » |
| X8 à moi : horloge effacée mais fin du gel gardée | 13 sur 14 | « horloge à sa valeur de chargement » |

L'essai neuf ôte l'allèle pendant un gel. Au tic suivant, il vérifie : l'horloge vaut `horlogeNeuve()`, il n'y a plus
de gel, la zone est vide, et un nouveau choc ne la repose pas. C'est la forme demandée.

### m3 (mineur) : corrigé, reproduit

Le § 6 de lot-e1.md gagne les points 5 (état hors d'`etatJ2.evolution`, avec la mesure), 6 (`finGel` et `gelDe`, avec
la raison) et 7 (gel des pointes au transport), chacun avec une proposition. Le point 8 porte la remarque n1. Mesure du
point 5 rejouée dans la copie jetable : les deux clés `chocs` et `horloge` ajoutées sous `evolution` (corps.js), puis
`nice -n 19 node --test tests/journaux-j2.test.mjs` donne **2 sur 6**. Les quatre échecs (Détour, Premier contact, La
lampe, campagne) portent « empreinte de la seconde 6 (tic 59) différente ». Une fois le fichier rendu : 6 sur 6.

### n1 (remarque) : portée au directeur

Elle est au point 8 du § 6 de lot-e1.md, avec une proposition (garder la lecture du génome et l'écrire au § 2.2).

### Refus

Aucun : les corrections ne refusent aucun défaut. Les décisions 66 à 83 n'avaient donc rien à trancher ici. Les
décisions 80 à 83 ne touchent pas à l'Horloge interne ; la décision 83 fixe seulement l'ordre (E1, puis L1).

## 3. Défaut neuf

**n1 (mineur) : les chiffres de mutation du § 8.1 de lot-e1.md viennent d'un script resté au scratchpad.**

- Ce que le rapport cite : les six résultats « 13 sur 14 » et leurs messages, obtenus par `muter.sh` dans le dossier
  `e1c` du scratchpad. Le rapport le dit lui-même : « Sondes non versées au scratchpad ». Deux sondes de mise au point
  sont restées au même endroit (`sonde-lampe.mjs`, `sonde-coupe.mjs`), mais leurs chiffres ne sont pas cités hors des
  essais.
- La règle : la décision 78 (f) veut que « toute sonde dont un rapport cite les chiffres » soit versée sous
  tools/sondes/ avec un essai de fumée. La décision 81 (b) l'étend à tout rapport du J3 et n'en exempte que les
  contre-épreuves. Il y a un précédent : la tâche I1 a versé son script de mutations (tools/sondes/mutations-i1.mjs,
  m6 de contre-i1).
- Ce qui limite la portée : chaque mutation est décrite au rapport à la ligne près (ligne ôtée, valeur changée), et je
  les ai rejouées avec mon propre script, avec les mêmes nombres et les mêmes messages. Rien ne manque pour les
  rejouer à la main.
- Proposition : verser un `tools/sondes/mutations-e1.mjs` (M1 à M6, sur le modèle de mutations-i1.mjs) avec la seconde
  partie d'E1, ou dire qu'un script de mutations décrit ligne à ligne au rapport n'est pas une sonde au sens de 78 (f).

## 4. Ce qui reste au directeur

En plus du § 6 de lot-e1.md (points 1 à 8) et de son § 8.2 :
- les Choix de l'écart 4, que les essais neufs gardent sans les trancher. Ce sont la zone de chaque source, l'entaille
  sans cellule ôtée comptée comme coupe, et la lampe non tombée qui ne compte pas comme choc. S'y ajoute un point que
  l'auteur a relevé : quand l'allèle est ôté, l'horloge s'efface mais `chocs` est gardé. Un changement de Choix refondra
  ces essais, forme d'avant citée ;
- n1 ci-dessus.

## 5. Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Suite complète | 1 737 essais, 6 échecs de la dette, 12 min 8 s réel, 34 min 56 s processeur | `time nice -n 19 npm test` |
| Vérificateur | code 0 | `nice -n 19 npm run verifier` |
| Mutations sur les essais de 200fc57 | M1 à M6 et X1 à X8 : 14 sur 14 prises (1 échec sur 14 chacune) | `nice -n 19 node ce1b/muter.mjs ce1b/mut` |
| Mutations sur les essais de 4b9f238 | M1 à M6 : 6 sur 6 survivent (10 sur 10) | même script, fichier d'essais de 4b9f238 |
| Point 5 de lot-e1.md | 4 échecs sur 6 de journaux-j2, 6 sur 6 sans la mutation | `nice -n 19 node --test tests/journaux-j2.test.mjs` |
| Heures-cœur | environ 0,7 au conteneur (la suite, 35 min de processeur ; 35 passages du fichier d'essais de l'Horloge et 2 des journaux du J2, quelques minutes) ; aucun run de CI lancé | estimation des durées × processus |

Sondes hors dépôt (scratchpad de la session, dossier `ce1b` : `muter.mjs`, journaux `npmtest.log`, `mutations.txt`,
`mutations-essais-4b9f238.txt`) ; non versées (décision 81 b : les sondes des contre-épreuves n'y sont pas tenues).
Aucune mémoire n'a servi.
