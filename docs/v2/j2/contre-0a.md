# Contre-épreuve du lot 0a, second passage (corrections après la première contre-épreuve)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E. La première contre-épreuve (branche à 7efc9fd) est au commit f832813 ; celle-ci la remplace.

- Branche jugée : j2-corps à 69be445. Base : 1b9b754 (tâche 1 fusionnée dans j2).
- Copie propre : `git worktree add --detach /tmp/contre-j2-0a 69be445`. Une seconde copie, `/tmp/contre-j2-0a-bis`, a
  servi aux commits d'essais (code pas encore commis), aux mutations et aux témoins (7efc9fd, 1b9b754).
- Méthode : celle du § 7.1. Chaque chiffre ci-dessous vient d'une commande lancée pour cette contre-épreuve. Les scripts
  sont dans le scratchpad de cette contre-épreuve (`contre2/s/` : `muter.sh`, `repu.mjs`, `poussee-coeur.mjs`,
  `alloc-contact.mjs`, `profil-contact.mjs`) ; ceux du premier passage (`contre0a/` : `perce.mjs`, `rotation.mjs`,
  `reprise.mjs`) ont été relancés tels quels.
- Toutes les mesures ont été prises **sous charge** : machine cloud à 4 cœurs partagés, `nice -n 19`, charge relevée de
  4,3 à 7,2 par `uptime`. Elles n'ont pas valeur de verdict de temps.

## Verdict : **renvoyé**

Le lot reste rendu en partie. Les tâches 3, 4 et 5 sont faites et leurs critères (J2-11 a, b ; J2-08 a à h ; J2-05) passent
dans `npm test`, sauf deux assertions de J2-05 qui n'ont pas d'essai. Restent :

- les tâches 6 à 10, sans code ni essai (J2-06, J2-09, J2-10 a à d, J2-13, J2-42, J2-43, outils de budget, et la fonction
  de relevé de J2-02 b) ; l'auteur le dit ;
- J2-01 c et J2-02 a, toujours manqués (reproduits) ; le repli du § 2.4 est épuisé et la décision est au directeur ;
- `npm test` échoue sur cinq essais, dont un hors de la dette (J2-01 c) ;
- un défaut neuf de la matière : une Poussée dont le cœur perd sa cellule en cours de route efface son reste, soit
  33,3 S dans mon cas ;
- deux de mes trois mutations (un ordre, un oubli d'état déclaré) passent toute la suite sans la faire échouer.

## Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `nice -n 19 npm test` (dans la copie, 297 s sous charge) | 769 essais, 764 réussis, **5 échecs** (118, 154, 213, 214, 738), 0 sauté, 0 à faire |
| Vérificateur | `npm run verifier` | « vérification : 144 fichiers, syntaxe correcte » |
| Essais avant le code | à chaque commit d'essais : `node --test <fichiers>` (détail plus bas) | chaque essai neuf de règle échoue avant son code ; les essais de garde de 9288a11 passaient déjà (prouvés par M3) |
| Percée J2-02 a (outil de l'auteur) | `nice -n 19 node tools/percee.mjs`, puis `--paroi2 1.5` | 1 percée sur 20 (13,08 pouls) ; paroi 1,5 : 1 sur 20 (13,55 pouls) |
| Percée J2-02 a (mon script) | `nice -n 19 node contre0a/perce.mjs /tmp/contre-j2-0a 1 0`, puis `1.5 0` | mêmes valeurs : graine 20 seule, 13,08 et 13,55 pouls |
| Rotation J2-04 b, 600 s | `nice -n 19 node contre0a/rotation.mjs /tmp/contre-j2-0a 6000` (30 s) | 0 écart d'empreinte ; premier contact au tic 851 ; 333 pas de contact ; 2,19 S cédés ; 5 cellules mortes au contact |
| Reprise au milieu d'un contact | `node contre0a/reprise.mjs /tmp/contre-j2-0a 245`, puis `305` | 0 écart ; `contactNoue` au tic 251 des deux côtés (prise 245) ; livre plein |
| Allocation, scène partie | `node --expose-gc tools/alloc.mjs --scene partie --chauffe 1500 --tics 1500 --profil 0` | tic seul : 28 896 octets par 1 500 tics à 69be445, contre 33 520 à 7efc9fd (11 événements des deux côtés) |
| Allocation, scène contact | `node --expose-gc contre2/s/alloc-contact.mjs <racine> <graine> 600 600` (sans ramassage pendant la mesure) | graine 2 : 619 896 octets à 69be445, 621 528 à 7efc9fd, 547 880 à 1b9b754 ; sans structures : 649 440 à 69be445 et 563 760 à 1b9b754 |
| Profil d'allocation, scène contact | `node contre2/s/profil-contact.mjs /tmp/contre-j2-0a 2 600 600` | en tête : `rendreTresor`, `cibleMigration`, `leguer`, `bilanPouls` (jalon 1) ; `etapeContacts` (tâche 2) 67 776 octets échantillonnés ; ni territoire.js, ni humeur.js, ni coupe.js, ni poussee.js dans les douze premiers |

## Verdict par critère

| Critère | Verdict | Constat |
|---|---|---|
| J2-01 a, miroir | tenu | Essai 116, vert. MIROIR_FIXE est dans les BORNES (essai 124) : gExploratrice 0 remplace phiExploratrice 1e9. Toujours ouvert au directeur : le transfert miroir n'est prouvé que sur l'état fabriqué 34 × 15. |
| J2-01 b, matière à 1e-12 | tenu | Essai 117, vert. M1 (signe d'une part reçue) le fait échouer. |
| J2-01 c, front sur veine | **non reproduit** | Essai 118 en échec, comme au premier passage. Au directeur (puits en deux phases). |
| J2-01 d, tronc | tenu | Essai 119, vert. |
| J2-01 e, naissance disputée | tenu | Essai 120, vert. M5 (égalité à 0) le fait échouer. |
| J2-01 f, champ 21 | tenu | Essai 121, vert. |
| Souche touchée, `contactNoue` | tenu | Essai 122, vert. |
| Reprise au milieu d'un contact (défaut 5 du premier passage) | tenu | Essai 123, vert. M3 (paires nouées rangées dans `monde.travail`), refaite, le fait échouer. |
| J2-02 a, percée | **non reproduit** | 1 percée sur 20 avec les deux scripts ; paroi 1,5 : 1 sur 20. Repli du § 2.4 épuisé selon l'auteur (non rejoué ici) : au directeur. |
| J2-02 b, fonction de relevé | **non reproduit** | `releverEpisodes` est encore la souche (contact.js:242), sans essai. Tâche 10 non faite. |
| J2-04 a | tenu | Essai 478, vert. Refondu (graine 2) ; l'essai joue lui-même la mutation « passe avant les contacts » et l'exige détectée. |
| J2-04 b (part de 0a, 600 s) | tenu | Essais 479 (variante au contact, 900 tics) et 480 (60 s) verts ; sur 6 000 tics, 0 écart entre les trois rotations, avec des contacts. |
| J2-05, Poussée | **non reproduit** (en partie) | Essais 524 à 527 verts : jeton 60 tics, min(40 ; trésor), q = reste/(fin − tic), hK = 0, gd × 3, refus 7, 2, 17, 6, matière à 1e-12. Deux assertions de J2-05 n'ont pas d'essai : « le puits se rallume sur un cœur repu » et « une Poussée d'Azur montre son épingle 60 tics avant ». Mon essai du puits rallumé sur une scène fabriquée (`repu.mjs`) n'a rien prouvé : le cœur y est en détresse, hK = 0 avant la Poussée. Défaut 4 : la matière se perd quand le cœur meurt en cours de Poussée. |
| J2-08 a à h, coupes | tenu | Essais 145 à 152, verts ; vus échouer avant le code (8 sur 8). Mutations R1 (cicatrice à 4 cellules) et R2 (acceptation à 3 cellules) détectées par (f) et (b). Les géométries refondues de (b) et (f) sont justes : distance du § 0 de (20, 15) à (21, 18) = (7 + 2 × 5)/5 = 3,4 cellules, à (21, 17) = 2,4. Réserve de méthode : défaut 7. |
| J2-11 a, territoire | tenu | Essais 676 à 681, verts ; les six essais du territoire vus échouer avant le code. R6 (vision retirée) le fait échouer ; R3 (territoire jamais calculé) fait échouer l'essai d'état (scène de tous les champs). |
| J2-11 b, Humeur | tenu, avec réserve | Essais 349 à 352, verts ; vus échouer avant le code (4 sur 4). Ma mutation de signe (retour vers 0 inversé) est détectée. Ma mutation d'ordre (retour de fin de ronde avant les pertes du pouls) ne l'est pas, alors que l'essai 352 dit vérifier « après les pertes du pouls » : défaut 5. |
| Morsure (§ 3.4, § 3.10.3 ; pas un critère numéroté) | tenu | Essais 444 à 447, verts ; vus échouer avant le code (4 sur 4). |
| J2-06, J2-09, J2-10 a à d, J2-13, J2-42, J2-43 a, b et f | **non reproduit** | Aucun code ni essai : `tests/rendre.test.mjs`, `traiter.test.mjs`, `coeur-tue.test.mjs`, `matiere-acte1.test.mjs` absents ; `rendre` et `traiter` sont des souches ; perf.mjs n'a pas les options neuves de la tâche 9. |
| J2-44 (tâche 1) | non jugé ici | Contre-éprouvé avec la tâche 1. |
| Tâche 0, dette des quatre essais | tenu (relevé) | Les quatre essais de la décision 31 échouent tels quels (154, 213, 214, 738), sans être touchés. Leur verdict attend la tâche 8 et la suite. |
| Décision 37 | non vérifiable | Le script de l'auteur est toujours hors dépôt ; rien de neuf depuis le premier passage. |
| Calcul de J2-06 envoyé au directeur | confirmé | `node -e` (pas de 0,1 s, m0 = 1, τM 6 s, recyclage 0,8, mMort 0,08) : sans mort, 0,7612 ; avec la mort, la cellule passe sous mMort au tic 151 et la part monte à 0,8000. Résorption du J1 (tauTissu 10 s, recyclage 0,6) : 0,5017 ; la valeur 0,570 du cahier suppose τ = 6 s (0,5709). |
| `npm test`, règle de la décision 31 | **non reproduit** | 5 échecs, dont J2-01 c (118), hors de la dette. |
| `npm run verifier` | tenu | Passe. |

## Les tests précèdent-ils le code ?

Lu dans `git log --stat` et `git show`, de 7efc9fd à 69be445. Chaque commit d'essais a été rejoué dans la copie bis :

| Commit d'essais | Essais lancés | Résultat avant le code | Commit du code |
|---|---|---|---|
| 9288a11 | contact, ordre | essai des BORNES (MIROIR_FIXE) en échec ; reprise et J2-04 b au contact verts (le code de la tâche 2 était juste : ce sont des essais de garde, prouvés par M3) | a087b4b, 087e442 |
| ca4ed44 | territoire, humeur | 10 sur 10 en échec (assertions) | 1a89888 |
| 2df7e58 (refonte) | territoire, ordre, jumelle, etat | 7 en échec (le territoire et l'essai d'état, qui l'exige désormais) | 1a89888 |
| 5f16ec8 | coupe-etrangere | 8 sur 8 en échec | cbef760 |
| 2291990 | morsure | 4 sur 4 en échec | 2bb4d93 |
| 4e35c09 | poussee | 4 sur 4 en échec | b6354fa |

Les commits de code 1a89888, 2bb4d93, b6354fa et 087e442 ne touchent aucun essai. **cbef760 en touche trois**, dans le
même commit que le code des coupes : coupe-etrangere.test.mjs (géométrie de J2-08 b et f), etat.test.mjs (la cicatrice
exigée, le couloir en notion d'après) et jumelle.test.mjs (champ couloir ajouté à NEUFS). Le message du commit et le
rapport le disent, et les géométries corrigées sont justes. Mais les essais ainsi refondus n'ont pas été vus échouer
avant le code (défaut 7).

Essais refondus et leur preuve par mutation (§ 8) :

| Essai refondu | Mutation | Échoue ? |
|---|---|---|
| J2-04 a, graine 2 | intégrée à l'essai (passe des structures avant les contacts) | oui, exigé par l'essai |
| J2-08 b, case arrondie du bout | R2 : `acceptation: 10` → `15` (coupe.js) | oui, J2-08 b |
| J2-08 f, (21, 17) refusée et (21, 18) permise | R1 : `cicatrice: 15` → `20` (coupe.js) | oui, J2-08 f |
| etat : territoire exigé | R3 : `calculerTerritoire` rend tout de suite (territoire.js) | oui, scène de tous les champs |
| etat : cicatrice exigée | R4 : `cicatriser` retiré de ta coupe (commandes.js) | oui, J2-08 f et scène de tous les champs |
| J2-11 a, vision en (10, 19) | R6 : la vision n'est plus écrite (territoire.js) | oui, J2-11 a (effets) |

## Mutations

Chaque mutation est appliquée dans la copie bis à 69be445 avec `perl`, l'essai est lancé, puis le fichier est restauré
par `git checkout` (`contre2/s/muter.sh`).

| # | Genre | Mutation | Essais qui échouent |
|---|---|---|---|
| S | signe (à moi) | humeur.js : retour de fin de ronde `h > 0 ? -1 : 1` → `h > 0 ? 1 : -1` | J2-11 b, fin de ronde (352) |
| O | ordre (à moi) | humeur.js : le retour de fin de ronde passe avant les pertes du pouls (Morsure, chevauchement) | **aucun** (humeur.test.mjs : 4 réussis) |
| E | oubli d'état déclaré (à moi) | coupe.js : le verrou d'une rivale, `etatJ2.derniereCoupe` (déclaré), rangé dans `monde.travail.derniereCoupe` (non déclaré) | **aucun** (coupe-etrangere, jumelle, etat, determinisme, sauvegarde, morsure : 65 réussis) |
| M1 | signe (premier passage, refaite) | contact.js : `provision[k][i] += q` → `-= q` | J2-01 b |
| M3 | oubli d'état (premier passage, refaite) | contact.js : paires nouées dans `monde.travail` | reprise au milieu d'un contact (123) |
| M5 | seuil (premier passage, refaite) | contact.js : `EGALITE_NAISSANCE = 0` | J2-01 e |

Pourquoi O passe : l'essai 352 ne joue jamais une fin de ronde où le pouls fait aussi perdre des points. Les deux ordres ne
diffèrent qu'au voisinage de 0 ou des bornes (H = 0 et une Morsure : −1 dans l'ordre du cahier, −2 dans l'autre).
Pourquoi E passe : aucun essai ne prend d'instantané entre deux coupes étrangères d'une rivale dans le même pouls. Le code
rendu, lui, déclare bien `derniereCoupe` (corps.js:289).

## Lecture du diff (7efc9fd..69be445, src/)

- **Déterminisme.**
  - Ni `Math.random` ni `Date` dans territoire.js, humeur.js, coupe.js, poussee.js, intention.js, contact.js,
    transport.js ou pointes.js.
  - Les ordres sont fixés : souches croissantes, `org.liste`, seaux de Dial, départage par indice dans les couloirs.
- **Allocations.**
  - Tous les tableaux neufs sont posés à l'installation : `dTerr`, `seauxTerr`, `coupees`, `bDist`, `chemin`, `verse`…
  - `poserMorsure` pousse un objet dans `intentions`, au tic d'une commande, comme `appelerEpingle` du J1.
  - Mesuré, le tic de la scène contact alloue environ 1 Kio par tic. C'était déjà le cas à la base 1b9b754 (547 880
    octets par 600 tics), avant tout code du lot. Le profil montre surtout des fonctions du J1 et `etapeContacts`
    (tâche 2). Les fonctions des tâches 3 à 5 n'y paraissent pas.
  - Le juge est J2-43 b, tâche 9, non faite.
- **État caché.**
  - `couloir` est déclaré (champOrganisme) ; `derniereCoupe`, `poussees`, `cicatrices` et `cibleCoeur` sont dans
    `etatJ2`.
  - `naissanceCicatrice` efface à la lecture une fin passée : elle écrit dans l'état déclaré depuis un prédicat. C'est
    déterministe, puisque l'ordre des lectures est fixé.
  - Une fin modulo 65 536 jamais relue redevient active après 65 176 tics. Ce cas est hors des 7 200 tics d'un lieu.
- **Tests affaiblis.**
  - Aucun seuil n'est recalé.
  - etat.test.mjs exige désormais le territoire, la cicatrice et ses lignes, ce qui le renforce. Le couloir, neuf, y
    est une notion d'après.
  - J2-04 a change de graine, avec sa mutation intégrée.
- **Règles.**
  - Territoire : la recherche décalée (cœur 0, tronc +1, arête +3 cellules), bornée à 6 cellules, est conforme au
    § 3.10.2. Égalité : à personne. Une cellule étrangère reçoit sa distance sans la transmettre.
  - Humeur : −2 par Morsure, −1 au chevauchement, −3 par coupe et retour vers 0 en fin de ronde, conformes. Le
    squelette est `masqueVeine` (Choix au directeur).
  - Coupe étrangère : l'ordre des refus (cible, coordonnées, hors territoire, jeton, verrou) est conforme au § 3.10.3,
    comme l'entaille, la tranche au second coup et les drapeaux E et C. Cicatrice : la recherche bloque sur toute
    cellule vivante. Le § 3.10 dit « sauf mention contraire, les cellules étrangères bloquent aussi », mais pour une
    règle qui vaut « de quelque organisme », le mot « étrangère » n'a pas de référence : c'est un Choix à arbitrer.
  - Poussée : refus 7, 2, 6, 5 et 17. q0, q, hK = 0, gd × 3 et le reste dans les trésors sont conformes.
    **`versementPoussee` remet la ligne à 0 à fin sans verser le reste si la cellule du cœur n'est plus valide**
    (`continue` puis `p.reste = 0`) : défaut 4.

## Défauts

1. **Bloquant. Tâches 6 à 10 absentes.** Constat : `rendre` (rendre.js:5) et `traiter` (traiter.js:6) sont des souches ;
   `releverEpisodes` rend `{ episodes: [], figes: [] }` (contact.js:242) ; les essais rendre, traiter, coeur-tue et
   matiere-acte1 n'existent pas. Reproduction : `ls tests/{rendre,traiter,coeur-tue,matiere-acte1}.test.mjs`. Attendu :
   les tâches 6 à 10 du § 7.2 et leurs critères (J2-06, J2-09, J2-10 a à d, J2-13, J2-42, J2-43, J2-02 b).
2. **Majeur. J2-01 c manqué.** Reproduction : `nice -n 19 npm test`, essai 118. Attendu : au moins 1 cellule perdue par
   pouls en moyenne sur 10 pouls. Au directeur.
3. **Majeur. J2-02 a manqué.** Reproduction : `nice -n 19 node tools/percee.mjs` donne 1 percée sur 20 (13,08 pouls) ;
   avec `--paroi2 1.5`, 1 sur 20 (13,55). Attendu : une moyenne entre 5 et 15 pouls, et 1,5 fois plus à la paroi 1,5.
   Au directeur.
4. **Majeur. La Poussée perd son reste quand la cellule du cœur meurt en cours de route.** Reproduction :
   `node contre2/s/poussee-coeur.mjs /tmp/contre-j2-0a`. Le script reprend la scène de poussee.test.mjs (trésor 50 S) et
   lance la Poussée. Au tic 10, il tue la cellule du cœur par `mourirAuSol` ; le reste vaut alors 33,3333. Au tic 70,
   la ligne est remise à 0 et la matière S a baissé de 33,3 (−3,33e+1). Le cas est atteignable en jeu : J2-09 fait
   mourir un cœur par le contact. Attendu : le reste compte dans l'invariant à 1e-12 jusqu'à son versement (§ 3.10.4,
   § 8). La règle du reste d'une Poussée dont le cœur meurt n'est pas écrite. Proposition au directeur : il va avec le
   trésor du cœur tué (deposerTresor, § 3.10.7), ou au relais qui devient coeurs[0]. Il faut un essai qui le prouve à
   1e-12. Point voisin : `p.coeur` est un rang dans `coeurs[]`, et un relais promu le change.
5. **Majeur. L'essai de l'Humeur ne voit pas l'ordre « retour après les pertes ».** Reproduction : `muter.sh O-ordre …`,
   tests/humeur.test.mjs, 4 réussis. Attendu : un cas de fin de ronde avec une perte du même pouls près de 0 (H = 0 et
   une Morsure du joueur : −1 attendu, −2 avec l'ordre faux).
6. **Majeur. Aucun essai ne protège le verrou de coupe d'une rivale à la reprise.** Reproduction : `muter.sh E-etat …`
   (derniereCoupe dans `monde.travail`), 65 essais réussis sur six fichiers. Attendu : un essai de reprise entre deux
   coupes étrangères d'une rivale dans le même pouls (la seconde refusée « verrou » des deux côtés). C'est le même genre
   de trou que M3 au premier passage.
7. **Mineur. Essais modifiés dans le commit du code (cbef760).** coupe-etrangere.test.mjs (J2-08 b et f),
   etat.test.mjs et jumelle.test.mjs changent dans le même commit que coupe.js : ces refontes n'ont pas été commises ni
   vues échouer avant le code (§ 8). Le commit et le rapport le disent ; les géométries sont justes et les mutations R1,
   R2 et R4 prouvent que les essais refondus mordent.
8. **Mineur. J2-05 incomplet.** « Le puits se rallume sur un cœur repu » n'a pas d'assertion. « Une Poussée d'Azur
   montre son épingle 60 tics avant » est renvoyée au lot R par l'en-tête de poussee.test.mjs, sans arbitrage cité.
   Reproduction : `grep -n "repu\|rallume" tests/poussee.test.mjs` ne rend rien. Attendu : un essai du puits rallumé
   (cœur repu, Poussée, hK > 0 après fin) ; pour le télégraphe, une ligne au directeur.
9. **Mineur. Allocation de la scène contact.** Le tic alloue environ 1 Kio sur la scène contact, déjà à la base 1b9b754.
   `etapeContacts` y prend 67 776 octets échantillonnés par 600 tics. Reproduction : `profil-contact.mjs` (ci-dessus).
   À juger à la tâche 9 (J2-43 b, chauffe des chemins rares).

Défauts du premier passage : le 5 (reprise, M3), le 6 (J2-04 b sans contact), le 7 (scripts hors dépôt, sauf la décision
37) et le 8 (BORNES) sont corrigés et vérifiés ci-dessus. Les 2, 3 et 4 restent (défauts 2 et 3 ci-dessus ; 5 échecs
à `npm test`). Le 1 reste pour les tâches 6 à 10.

## Au directeur

- **Puits du contact** : J2-01 c et J2-02 a attendent l'arbitrage du puits en deux phases (§ 2.4). Mes chiffres sont
  ceux de l'auteur (J2-02 a : 13,08 pouls à 69be445 contre 13,15 à 7efc9fd, le territoire ayant changé la trajectoire).
- **J2-06** : le conflit que l'auteur relève est confirmé par le calcul (0,7612 sans mort, 0,8000 avec la mort au tic
  151 ; résorption 0,5017 et non 0,570). Il faut le trancher avant la tâche 6.
- **Choix de ce lot à arbitrer**, en plus de ceux du rapport :
  - la cicatrice bloquée par toute cellule vivante ;
  - la règle du reste d'une Poussée dont le cœur meurt (défaut 4) ;
  - le télégraphe de la Poussée d'Azur (J2-05) : au lot 0a ou au lot R.
- **Proposition** : renvoyer le lot à sa tâche 5 pour les défauts 4 et 8, à sa tâche 3 pour le défaut 5 et à sa tâche
  4 pour le défaut 6, puis aux tâches 6 à 10. La prochaine contre-épreuve rejouera les critères restés verts et les neuf
  mutations ci-dessus.
