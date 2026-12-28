# Contre-épreuve du lot I5-dédale du J3 (textes, carnet, carte de fin, aide et séance de la page au Dédale)

**Tâche éprouvée.** Lot I5-dédale (cahier du J3, rang 16 du § 7.1 ; partie 5 § 4 et § 10.C ; décisions 44, 108 (i),
115 (c) et 117) : les textes du Dédale dans `src/interface/textes/acte2.js`, `CAMPAGNE` et les six lieux de l'acte II,
`creerCarnetActe2` et ses ancrages, `carteFinLieuModele`, l'aide par notions, la séance de la page au Dédale, et
`principal.js`. Les sondes sont `carnet-dedale-i5` et `mutations-i5d`. Rapport de l'auteur : `docs/v2/j3/lot-i5-dedale.md`.

**Commits**, dans l'ordre (`git log --oneline e758df9..17774f6`) :
- 55a28ea : essais ;
- f8d983c : essais corrigés ;
- 81a3842 : code ;
- c7445ea : fumée ;
- 27bd11e : outil ;
- 17774f6 : rapport et registres.

Les six titres commencent par « v2 : ». Les deux dernières lignes non vides de chaque message ont la même empreinte md5
(cf2c2497) que les deux lignes demandées, 6 sur 6. `git diff e758df9 17774f6` ne contient aucun autre identifiant de
modèle (0 ligne).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I5-dédale.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-i5d, à 17774f6 : la copie propre (suite complète, vérificateur, sonde, registres) ;
- /tmp/contre-i5d-jet : d'abord à 55a28ea (ordre essai/code), puis à 17774f6. Elle a servi de copie jetable des mutations,
  celles de l'auteur et les miennes. `git status --short` était vide après chaque passe.

Mes scripts et sorties restent au bloc-notes de la session (`ci5d/`). Toute durée est prise au conteneur, **sous
charge** : 4 cœurs partagés, `nice -n 19`, au plus deux processus lourds à la fois. Aucun verdict ne porte sur un temps.

**Verdict : non tenu (renvoyé).** Chaque mesure du rapport se reproduit à l'identique, de même que l'ordre essai/code, les
9 mutations nommées, la suite, le vérificateur et la CI. Mais **deux défauts majeurs** restent :
- **D1 : un aparté du § 4.4 manque au Dédale, sans être déclaré.** Le § 4.4 donne `siteMur` parmi les événements qui
  portent un aparté ou un conseil, écrits au lot I5. Le joueur produit `siteMur` dans 10 parties du Scripté complet sur
  10 au Dédale (graines 1 à 10, tics 2 399 à 3 779). Aucune ligne ne lui répond, et ni le rapport ni le § 7 ne le
  nomment.
- **D2 : l'ouverture de la page du jour 13 n'a aucun essai.** Je retiens la page jamais ouverte (`pageOuverte` reste
  null) : ma mutation C3, d'oubli d'état, survit, 0 échec sur 91. Les ancrages de la page sont pourtant publiés au
  directeur (Choix C1 : 21 parties sur 30).

Deux mineurs sont notés au § 6.

## 1. Ordre essai puis code

| Commit | Fichiers (`git show --stat`) | Résultat (rejoué) |
|---|---|---|
| 55a28ea (essais seuls) | 5 fichiers de `tests/` seuls | à 55a28ea, `nice -n 19 node --test --test-concurrency=1` sur carnet-acte2, page-acte2, campagne, carnet-acte1, textes-j2 : `# tests 31`, `# pass 28`, `# fail 3`. Les trois échecs sont ceux du rapport (§ 4.1) : campagne « J2-37 » (CAMPAGNE sans l'acte II), carnet-acte2 (ERR_MODULE_NOT_FOUND, `tools/sondes/carnet-dedale-i5.mjs`), page-acte2 (SyntaxError, pas d'export `LIEUX_ECRAN_ACTE_II`). carnet-acte1 et textes-j2, refondus, passent sur l'ancien code, comme dit |
| f8d983c (essais seuls) | `tests/carnet-acte2.test.mjs` seul, 6 lignes ajoutées et 2 ôtées | ce sont les deux corrections de l'écart E1 : la trame fabriquée reçoit sa maille (W, H) et n'a plus de `.buffer` ; « Durée 7:52 » devient 7:51. J'ai vérifié que `duree(4717)` vaut « 7:51 » et `duree(5400)` « 9:00 » (`Math.floor` de la seconde ; la carte passe `tic + 1`). Aucune assertion n'est affaiblie, et les formes d'avant sont citées |
| 81a3842 (code) | 6 fichiers de `src/`, la sonde ; aucun essai | les mêmes fichiers passent (§ 2) |
| c7445ea (essai seul) | `tests/outils-diagnostic.test.mjs` seul | la fumée importe `tools/sondes/mutations-i5d.mjs`, absent à ce commit |
| 27bd11e (outil) | la sonde seule | la fumée passe (§ 2) |

L'ordre est tenu. Côté essais, `git diff e758df9 17774f6 --numstat -- tests/` donne 341 lignes ajoutées et 6 ôtées. Les 6
lignes ôtées sont les formes d'avant des quatre essais refondus (E4), chacune citée en commentaire. Aucun essai n'est
sauté, renommé ni retiré.

## 2. Suite, vérificateur, registres, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `nice -n 19 npm test` à 17774f6 | `# tests 2164`, `# pass 2158`, `# fail 6` ; 1 052 s, sous charge. Les six échecs sont la dette nommée : 440 (coupe de tronc contournée), 441 (vraie boucle), 558 (exploration clairsemée), 560 et 561 (famines du tiers lointain), 2035 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 | tenu |
| Compte | même sortie | 2 164 = 2 151 (contre-l2-4.md) + 8 (carnet-acte2) + 4 (page-acte2) + 1 (fumée mutations-i5d) | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 : « documents : 6 actes, un épilogue, 23 lieux » ; « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 223 fichiers, syntaxe correcte » | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre` ; `--criteres-md` | ok, 114 critères (16 passe, 63 à faire, 34 en cours, 1 échoue) ; la table rendue ne change pas `criteres.md` (`git status` vide). J3-97, J3-98, J3-99 « en cours », comme le rapport | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches` à 17774f6 | ok, aucune violation ; attentes : P0-2, et « I5-dédale : aucune contre-épreuve inscrite », que lève la ligne de cette contre-épreuve | tenu |
| CI de 17774f6 | `gh api …/actions/runs?head_sha=17774f6…`, puis `…/runs/<id>/jobs` et `…/actions/jobs/<id>/logs` | runs « Vérification » 49238828621 (push) et 49238837048 (pull_request), jobs 151480119263 et 151480146297 : chacun `# tests 2164`, `# pass 2158`, `# fail 6`, les six de la dette (mêmes numéros). L'auteur n'en dit rien (« no CI run ») : ces runs viennent de la poussée de j3, et le lot n'a fait aucune poussée vers essais/** ni batteries/** | tenu |
| Données du lieu, logique | `git diff e758df9 17774f6 -- src/logique \| wc -l` | 0 : ni `dedale.json` ni aucune règle ne change | tenu |

## 3. Les mesures du rapport, rejouées

| Mesure de l'auteur | Ma commande | Constat | Verdict |
|---|---|---|---|
| Sonde du carnet, 30 parties | `nice -n 19 node tools/sondes/carnet-dedale-i5.mjs --graines 1-10` (138,8 s, sous charge) | résumé identique : 30 parties, 10 gagnées, 20 perdues, **30 conformes**, page13 21. Lignes : debut 30, faim 30, marche 10, culDeSac 21 (aparté et conseil), rendu 12, gagne 10, perdu 20. Culs-de-sac en complet aux graines 2, 3, 4, 5, 7, 8, 9, 10 (ni 1 ni 6). Rendu en complet aux graines 2, 3, 5, 9. Retard le plus long 6,1 s (graine 10, sansDeplacer, `dedale.perdu`). Causes : complet gagne/objectif, autoCoupe perdu/plusDeCoeur, sansDeplacer perdu/finDatee. La page s'ouvre au tic du premier cul-de-sac dans les 30 parties | tenu |
| Tableaux des graines 1 et 2 (§ 3) | même sortie | graine 1 autoCoupe : 0, 113,9, 403,9, 409,9, 471,7 s ; graine 2 complet : 0, 119,9, 181,9, 515,9, 521,9, 576, 582, 613 s, ancrages aux tics 0, 1 199, 1 819, 5 159, 5 760, 6 130 : égaux au rapport | tenu |
| Prendre une trame par tic ne change pas la partie | `ci5d/nu.mjs` : `jouerScripte('dedale', { graine })` sans `suivre`, graines 1 à 10 | 5 770, 6 130, 6 150, 5 760, 6 440, 6 230, 6 240, 5 900, 7 100, 6 230 : les tics de la sonde, un à un | tenu |
| Numéro des gisements | `ci5d` : les `gisementAtteint` bruts de la graine 2 | b2 (31, 66) porte le numéro 2 au tic 5 159, G0 le numéro 0. La trame range `numero − 1` du monde (`trame.js` l. 182), soit le numéro de dedale.json : `CULS_DE_SAC_DEDALE = [1, 2]` vise b1 (84, 58) et b2 (31, 66), comme au § 0.22 | tenu |
| Mutations nommées | `nice -n 19 node /tmp/contre-i5d/tools/sondes/mutations-i5d.mjs /tmp/contre-i5d-jet` (26 s, sous charge ; l'outil refuse sa propre copie, je l'ai donc lancé depuis la copie propre) | **9 sur 9 prises** : M1 (2 et 4), M2 (5), M3 (6), M4 (7), M5 (2), M6 (page-acte2 3), M7 (4), M8 (2), M9 (6) | tenu |
| Textes et 115 (c), 108 (i) | lecture d'acte2.js et carnet-acte2 (2), (4), (6) | la page et les deux lignes du cul-de-sac disent « ne mène(nt) nulle part » ; « Ton cœur de départ est mort. » pour `plusDeCoeur` et `coeurDepartMort`. Les questions et les jours de l'acte II sont ceux du § 1 (l. 1570 à 1575) et du § 4.1 du cahier | tenu |

## 4. Mes mutations (copie jetable, une à la fois, fichiers d'essais entiers)

Commande : `nice -n 19 node ci5d/mut.mjs /tmp/contre-i5d-jet`. Chaque mutation a été jouée sur carnet-acte2, page-acte2,
carnet-acte1, textes-j2, campagne, ecran-j2, page-j2, page et frontiere, soit 91 essais (6 min 45 s, sous charge).

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| C1 | signe | rendu ancré sur une rétractation étrangère (`a1 !== JOUEUR`, les deux lignes) | prise, 1 échec (carnet-acte2 (5)) |
| C2 | ordre | la ligne de fin du lieu avant le titre (`unshift`) | prise, 1 échec (carnet-acte2 (6)) |
| C3 | oubli d'état | la page du jour 13 jamais retenue (`pageOuverte` reste null) | **survit**, 0 échec sur 91 (D2) |
| C4 | oubli | `continuer()` sans la garde du bouton | prise, 1 échec (page-acte2 (3)) |
| C5 | signe | `faim` ancrée sur tout pas qui n'est pas de faim | prise, 3 échecs (carnet-acte2 (4), (5), (8)) |
| C6 | oubli | `pageDuLieu` de l'acte II repasse par la porte | prise, 1 échec (carnet-acte2 (2)) |
| C7 | oubli d'état | `principal.js` sauve encore à l'acte II | survit, 0 échec : `principal.js` n'a aucun essai sous Node, l'auteur le déclare (limite, m1) |
| C8 | ordre | bloc relu par la mauvaise lecture (tailles échangées) | prise, 2 échecs (page-acte2 (4), page « bloc de campagne ») |

## 5. Lecture du diff, ligne à ligne

- **Données d'un lieu** : aucune (`src/logique` inchangé). `CAMPAGNE` reprend les noms, jours, titres et questions du
  cahier.
- **Règles neuves** : chacune est déclarée en Choix au § 7 du rapport, aucune n'est inventée en silence :
  - le titre « Cœur de départ mort » (C3) ;
  - pas de [Continuer] après Le dédale (C4) ;
  - aucune sauvegarde à l'acte II (C5) ;
  - les ancrages `faim`, `marche`, `culDeSac`, `rendu` et la page (C1, C2).
- **Décision 44** : elle demande les textes au directeur « avant le commit ». L'écart E2 les commet comme propositions,
  une ligne de table chacune, et les soumet au § 7. C'est déclaré.
- **Lecture de l'état logique par l'écran** : le carnet ne lit que la trame (événements du champ 17), et `carteTitre()` lit les notions des données du lieu, comme l'acte I. Aucun accès au monde.
- **Faits du lieu dans les textes** : « trois cercles », chacun ouvert d'un seul côté, répondent aux trois anneaux à une
  brèche de dedale.json. « Un pas par pouls » est la faim du § 3.5 (partie 4). « La lentille Traces » est
  `tracesComplete`.
- **§ 4.4 au Dédale** : j'ai rejoué les graines 1 à 10 du Scripté complet (`ci5d/labo.mjs`) et relevé les événements qui
  portent une ligne :
  - « premier déplacement du cœur » a sa ligne (`dedale.marche`) ;
  - le sel n'est qu'annoncé (genre 3 à 5 399, effet à 7 199), aucune cellule n'est salée avant la fin ;
  - la lampe intervient (genre 2) aux graines 3, 5, 7 et 10, avec les lignes du laborantin, que l'auteur porte au
    directeur (point 8) ;
  - `siteMur` du joueur vient dans **10 parties sur 10**, aux tics 2 459, 3 779, 2 519, 3 659, 2 399, 2 579, 3 539, 2 639,
    3 779 et 2 519. Il n'a aucune ligne, et il n'est nommé ni dans le rapport ni dans son § 7 (D1).

## 6. Défauts

- **D1 (majeur) : l'aparté de `siteMur` manque au Dédale, sans être déclaré.**
  - *Fichier* : `src/interface/textes/acte2.js` (LIGNES_ACTE_II) et `src/interface/carnet.js` (ANCRAGES_ACTE_II).
  - *Reproduction* : `nice -n 19 node ci5d/labo.mjs`. `siteMur` (org 1) vient dans 10 parties du Scripté complet sur
    10, mais `grep -rn siteMur src/interface docs/v2/j3/lot-i5-dedale.md` ne trouve rien.
  - *Attendu* : partie 5 § 4.4, « Les événements de l'acte II qui en portent un, au moins : … `siteMur` … Les textes sont
    écrits au lot I5 ». Le lot doit faire l'une de deux choses :
    - écrire la ligne en proposition au directeur (décision 44), avec son ancrage mesuré sur les parties du Scripté et son
      essai dans carnet-acte2 (5) ;
    - ou la porter au directeur au § 7, en disant à quel lot elle revient.
- **D2 (majeur) : l'ouverture de la page n'a aucun essai.**
  - *Fichier* : `src/interface/carnet.js`, `carnetDeLignes`, `page()`.
  - *Reproduction* : remplacer `pageOuverte = { jour: Number(jour), temps };` par
    `void ({ jour: Number(jour), temps });`. Les 91 essais des neuf fichiers passent. Seule la fumée (8) lit `page13`, et
    seulement pour dire null avant le tic 1 300. carnet-acte2 (2) éprouve le prédicat d'`ANCRAGES_PAGES_ACTE_II`, pas le
    carnet qui l'emploie. La sonde publie pourtant « page13 : 21 sur 30 » au directeur (Choix C1).
  - *Attendu* : J3-97 demande que chaque page ait ses assertions, avec son ancrage pour le jour 13. Un essai doit dire que
    `creerCarnetActe2({ lieu: 'dedale' }).page()` vaut `{ jour: 13, temps: 515,9 }` à la graine 2 complet (premier
    `gisementAtteint` de b2 au tic 5 159), et null à la graine 1 complet ; il peut s'écrire dans carnet-acte2 (5). Une
    trame fabriquée de carnet-acte2 (4) doit de plus montrer que G3 n'ouvre pas la page.

**Mineurs** :
- **m1 : `principal.js` n'a aucun essai.** Ma mutation C7 (la sauvegarde gardée à l'acte II) survit. L'auteur le déclare
  (« vérifié par `node --check` seulement », aucun navigateur). Le chemin de la page, la carte de titre, la carte de fin
  et l'aide restent à voir au banc (B1, B2).
- **m2 : l'aide des gestes ne montre que Déplacer le cœur.** Le Dédale ouvre pourtant aussi la Retenue, la Citerne, le
  Sphincter, le Troc, le Pacte, le relais et le soin. La règle `aideGestes` (« chaque geste de l'acte II dont la notion
  est ouverte ») les montrerait s'ils étaient écrits. Le rapport les renvoie « à l'I5 du premier lieu qui les sert » sans
  le porter au directeur, alors que c'est le Dédale qui les ouvre le premier : à porter au § 7.

Écarts déclarés de l'auteur, vérifiés et justes :
- E1 : la correction est juste et n'affaiblit rien ;
- E2 : décision 44 ;
- E3 : J3-98 est relevé dans carnet-acte2, par le même `relever`, et non dans `lexique.test.mjs`. Le registre garde la
  commande `tests/lexique.test.mjs` ;
- E4 : les essais refondus citent leur forme d'avant ;
- E5 : les graines 2 et 1 autoCoupe sont ajoutées à l'essai (5).

## 7. Pour la reprise

Une reprise par l'auteur (ou un agent d'I5-dédale) tient en deux commits sur j3 :
- d'abord les essais, vus en échec : `page()` aux graines 1 et 2 complet (D2), et, si la ligne est écrite, `siteMur` dans
  carnet-acte2 (5) ;
- puis le code, ou, pour D1, le point au directeur.

Elle se contre-éprouve par C3 rejouée et par le relevé `siteMur` sur les graines 1 à 10.
