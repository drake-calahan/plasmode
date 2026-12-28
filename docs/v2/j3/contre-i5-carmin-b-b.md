# Seconde contre-épreuve d'I5-carmin-b (après les corrections de la contre-épreuve)

**Tâche éprouvée.** Les corrections d'I5-carmin-b (décision 145 h ; suite 21 de la décision 146) après sa première
contre-épreuve (`contre-i5-carmin-b.md`, d8a153f, « non tenu » : majeur M1, mineurs m1 à m3). Rapport de l'auteur :
`lot-i5-carmin-b.md` § 9. Commits, dans l'ordre (`git log d8a153f..8b276e3`) :
- 07d8e12, essais seuls : `tests/carmin-i5b.test.mjs` (+78, −3) ;
- 1547f19, sonde seule : `tools/sondes/lampe-evitee-i5b.mjs` (neuf, 86 lignes) ;
- 8b276e3, rapport et registre : `lot-i5-carmin-b.md`, `taches.md`.

`git diff --stat d8a153f 8b276e3 -- src tools tests` : seuls ces deux fichiers. **Aucun fichier de `src/` n'est touché.**
Les trois lignes ôtées de l'essai :
- le dernier vers de la liste des mutations, prolongé ;
- la signature de `lampeDessin`, qui prend une option `pair`, fausse par défaut ;
- sa boucle de dessin, inchangée quand `pair` est faux.

(9), (10) et (10 b) restent tels quels. Aucun essai n'est sauté, renommé ni retiré. Les trois messages commencent par
« v2 : » et finissent par les deux lignes demandées (relus commit par commit).

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante. Les
dernières décisions du cahier sont 145 et 146 (§ 0.32, 20/12) ; aucune ne tranche le cas n0 = 0 de `lampeEvitee`.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I5-carmin-b.

**Copies** (retirées à la fin) :
- `/tmp/contre-i5-carmin-b-b`, à 8b276e3 (`git worktree add --detach`) : la copie propre (suite, vérificateurs, sondes) ;
- `/tmp/ordre-i5b-b`, à 07d8e12 : l'ordre essai puis sonde ;
- une copie jetable (`git archive 8b276e3`) pour les mutations, une à la fois, le fichier rendu après chacune.

**Charge.** Tout a tourné au conteneur, sous `nice -n 19` (4 cœurs partagés avec la file du J4). **Toutes les durées sont
sous charge.** La suite complète est `npm test` tel que le cahier le demande. `node --test` y fait tourner trois fichiers
à la fois (4 cœurs − 1), un de plus que la limite de deux processus lourds. Je n'ai rien lancé d'autre pendant ses 22 min.
J'ai voulu l'arrêter pour la relancer à un seul processus, mais l'arrêt m'a été refusé. Ensuite, au plus deux processus
à moi à la fois. Aucune mesure de coût (décision 144 e).

**Verdict : tenu.**
- Les quatre corrections se reproduisent.
- Les deux refus sont justifiés par le cahier.
- Aucun défaut bloquant ni majeur ne reste.
- Deux mineurs neufs, sans effet sur le verdict : n1, une mutation à moi qui survit ; n2, le coût de M1 sous-compté
  d'un essai.

## 1. M1 (majeur) : lampeEvitee jamais écrite en partie réelle de La lampe

**Le défaut se reproduit, à l'identique.** C'est attendu : le code de `src/` n'a pas changé. J'ai rejoué `lampe2.mjs` de
la première contre-épreuve sur 8b276e3, avec la clé de fin en plus : `nice -n 19 node lampe2.mjs`, 31 s pour les deux
passes. Il compte les cellules du joueur dans le disque, centre (57, 80), rayon 4, du tic 1 799 à la chute au tic 3 599.
- **Avec parade** : 10 parties gagnées. Le maximum dans le disque vaut 0 aux dix graines. La distance minimale vaut
  8,0 / 6,0 / 6,0 / 5,1 / 6,0 / 6,0 / 6,0 / 6,0 / 6,0 / 4,1. `etat.lieu.lampeEvitee` est absente à la fin dix fois.
  Ce sont les chiffres de la première contre-épreuve.
- **Sans parade** (`--sans-parade`, première lampe seulement) : clé 0 aux graines 2, 9 et 10, absente aux sept autres.
  La graine 9 est perdue.

**La correction demandée est faite.** La première contre-épreuve attendait trois choses : le critère mesuré sur des
parties réelles et publié ; la lecture du cas n0 = 0 portée au directeur avec la mesure ; le coût sur les empreintes du
J2 mesuré.
- **Mesure publiée.** J'ai rejoué la sonde sur 8b276e3 :
  `nice -n 19 node tools/sondes/lampe-evitee-i5b.mjs --graines 1-10`, puis `--sans-parade`. Les lignes sont
  égales, graine par graine, à la table du § 9.1 de l'auteur.
  - Avec parade : 10 gagnées, aux tics 4 550, 5 020, 4 690, 4 770, 4 590, 4 910, 4 410, 4 560, 4 810 et 4 450.
    Une seule lampe tombe (1 799 → 3 599), avec n0 = nMax = n1 = 0 et dMin de 8 / 6 / 6 / 5,1 / 6 / 6 / 6 / 6 / 6 / 5.
    `cleEcrite` 0, `pageEvitee` 0.
  - Lectures avec parade : C1 rien ×10, (a) 1 ×10, (b) rien ×10, (a)+(b) 1 ×10. Durée 26,0 s.
  - Sans parade : 9 gagnées, la graine 9 perdue ; `cleEcrite` 3, `pageEvitee` 0, `n0Nul` 7, `nMaxNul` 0.
  - Lectures sans parade : C1 0 ×3 et rien ×7, (a) 0 ×3 et rien ×7, (b) 0 ×10, (a)+(b) 0 ×10. Durée 37,6 s.
  - Les 25 lampes tombées, les deux joueurs ensemble, en ont 22 avec n0 = 0 : 10 avec parade, 12 sur 15 sans.
    C'est le compte de l'auteur.
- **Le rapport ne dit plus « atteint ».** L'« En bref », D4 et le § 9.1 (l. 270-272) disent que la clé n'est écrite que
  dans les scènes dessinées des essais (10) et (10 b). Ils disent aussi que le symptôme de D3 reste entier pour le joueur
  qui évite la lampe.
- **Au directeur, avec la mesure** (§ 9.2). Le refus de changer `src/` est **justifié par le cahier** :
  - la table des portes (partie 4) dit seulement « 1 si plus de la moitié des cellules sont sorties de la zone annoncée » ;
  - 145 (h) dit seulement « La logique écrit `etat.lieu.lampeEvitee` » ;
  - rien après 146 ne tranche le cas n0 = 0 ;
  - la partie 1, § 6.2, est explicite : « Toute règle qui n'est pas dans la conception ou dans ce cahier va d'abord au
    directeur ».

**Le coût sur les empreintes du J2 se reproduit, à un essai près (n2).** Dans la copie jetable, j'ai écrit la forme
simple de (a) dans `evitee` : 1 quand n0 = 0 et qu'aucune cellule n'est dans le disque à la chute. J'ai lancé
`nice -n 19 node --test --test-concurrency=2` sur les 59 fichiers d'essais qui nomment la lampe
(`grep -l lampe tests/*.test.mjs`). Résultat : **802 essais, 787 passent, 15 échouent**, en 599 s.
- **Dix échecs sont des essais d'historique git** : `gaine-candidat`, J3-110 ×2 et J3-111 ×7. Ils ne peuvent pas passer
  dans une copie sans `.git`.
- **Cinq échecs sont le coût** :
  - `arene-j2`, « des parties gagnées entières … » : « J2-38 lampe graine 4 : la ligne de la course T2 », empreinte
    2 858 571 852 contre 656 014 050 ;
  - `journaux-j2` J2-45, La lampe, graine 1 ;
  - `journaux-j2` J2-45, la campagne, graine 1 ;
  - `carmin-i5b` (10) ;
  - **`carmin-i5b` (11)**, la fumée de la sonde : « expected: ~ (null), actual: 1 » sur
    `assert.equal(p.cle, p.lectures.C1)`.

L'auteur compte 801 essais, 14 échecs et quatre de coût. Il n'a pas compté (11), qui échoue par construction : il fige
la lecture C1. C'est le mineur n2. La conclusion ne change pas : toute lecture qui écrit la clé quand n0 = 0 change
l'empreinte des parties de La lampe du J2. Il reste donc à choisir entre (e1) et (e2).

**L'essai précède la sonde.** Dans `/tmp/ordre-i5b-b` (07d8e12) :
`nice -n 19 node --test --test-concurrency=1 tests/carmin-i5b.test.mjs` donne 16 essais qui passent et 1 qui échoue,
(11), avec « Cannot find module '/tmp/ordre-i5b-b/tools/sondes/lampe-evitee-i5b.mjs' ». À 8b276e3 : 17 sur 17.

**Une mutation de la correction fait échouer l'essai.** Mutations à moi sur la sonde, chacune prise par (11), 16 passent
et 1 échoue à chaque fois :
- Y1, C1 qui rend 0 quand n0 = 0 (`d.n0 > 0` changé en `>= 0`) ;
- Y2, la page inversée ;
- Y3, aucune lampe tombée gardée ;
- Y6, la porte qui vaut toujours 1.

La mutation A12 de l'auteur (clé écrite sans cellule dans le disque) est prise par (10) et (11).

## 2. m1 (mineur) : la mutation A11 survivait

Dans la copie jetable, `2 * dansLeDisque(…) < n0` changé en `<= n0` :
`nice -n 19 node --test --test-concurrency=1 tests/carmin-i5b.test.mjs` donne 16 essais qui passent et 1 qui échoue,
**(10 c)**. L'essai (10 c) dessine un disque de n0 = 48 : il vérifie `n0`, `lampeZone` = 48, 24 cellules restées → 0 et
23 restées → 1. Il est venu dans 07d8e12, avant tout autre commit ; le code n'avait pas à changer. **Corrigé.**

## 3. m2 (mineur) : les mutations X8 et X11 survivaient

- **X8**, le HUD qui offre [Remplacer] sans la notion appel : `carmin-i5b` + `hud-j2` donnent 30 essais qui passent et
  1 qui échoue, **(9 d)**. L'essai lit `['cran']` → `['lever']`, `['cran', 'poussee']` → `['lever', 'poussee']` et
  `['appel', 'cran']` → `['lever', 'remplacerEpingle']`.
- **X11**, `R2 = 0` dans `dansLeDisque` : 16 passent, 1 échoue, **(10 c)**, qui vérifie `lampeZone` = 49 sur le disque
  entier. **Corrigé.**

Autres mutations rejouées, toutes prises :
- X1, le signe `2·n1 > n0` : (10) et (10 c) ;
- X3, `lampeZone` non remise à 0 : (10) ;
- Y5, le disque ouvert, `<` au lieu de `<= R2` : (10 c) ;
- Y7, [Remplacer] sous la notion `poussee` : (9 d), et une ligne d'I3 de `hud-j2`.

Le code rendu passe 31 sur 31 (`carmin-i5b` + `hud-j2`).

**n1 (mineur, neuf) : la mutation Y4 survit.** Y4 offre [Remplacer] sur une épingle **levée**, en ôtant
`!feuille.leve &&` de `hud.js` l. 1113. `carmin-i5b` + `hud-j2` passent 31 sur 31. La mutation n'est pas équivalente :
avec la trame de (9 d) et les notions `['appel', 'cran']`, la feuille d'une épingle levée donne `[]` sur le code, et
`['remplacerEpingle']` sous Y4. Le contrôle refuse le geste, car `controle.js` teste `feuille.leve`. Seul le HUD
montrerait le bouton. C'est un trou de la même famille que X8, qui n'était pas dans la liste de la première
contre-épreuve. Proposition : ajouter à (9 d) la feuille d'une épingle levée, qui donne `[]`.

## 4. m3 (mineur) : citation de LIGNE_REMPLACER

`grep -n LIGNE_REMPLACER src/interface/textes/acte2.js` donne la l. 68 :
`'Touche la nouvelle cible de l\'épingle.'`. Le § 1.2 de `lot-i5-carmin-b.md` (l. 55-56) cite maintenant ce texte, et
dit que l'ancienne citation était fausse. **Corrigé.**

## 5. Refus de l'auteur

- **La barre à 14 % à 0:00.** 145 (h) demande dans la même ligne « le stock rapporté à 100 P » et « 0 % à 0:00 ». Or la
  goutte porte 14,37 P au tic 1, mesure de la première contre-épreuve. Aucune décision après 145 ne lève cette
  contradiction (§ 0.32 est le dernier). **Le refus est justifié** : c'est au directeur (§ 9.5, D2).
- **Aucune capture de fin gagnée (146).** Aucune partie ne gagne Carmin. C'est J3-64 et J3-70 (lot L3, « Carmin n'est
  pas livré », § 0.32), pas ce lot. **Le refus est justifié.**

## 6. Suite complète, vérificateurs, CI

- `nice -n 19 npm test` à 8b276e3 donne **2 627 essais : 2 621 passent, 6 échouent**, en 1 325 s sous charge. Les six
  sont la dette nommée :
  - 555, coupe de tronc contournée ;
  - 556, vraie boucle ;
  - 683, exploration clairsemée ;
  - 685 et 686, les famines du tiers lointain ;
  - 2410, « trésor : à deux nutriments … base de non-régression prise à 05807ab ».

  Aucun intermittent R2. (9 d), (10 c) et (11) passent (n° 311 à 313).
- `nice -n 19 npm run verifier` : code 0, « vérification : 231 fichiers, syntaxe correcte ».
- `node tools/verif-j3.mjs --taches` : ok, 0 violation. Deux attentes avant ma ligne : P0-2, et la contre-épreuve
  « non tenu » d'I5-carmin-b. `--registre` : ok, 114 critères.
- CI : run 50624871214, poussé sur 8b276e3. Le journal du job `verifier`, lu par `gh api …/actions/jobs/156210468148/logs`,
  donne `# tests 2627`, `# pass 2621`, `# fail 6`, avec les mêmes six échecs.

## 7. Au directeur (inchangé, porté par l'auteur et confirmé ici)

- **Le cas n0 = 0 de `lampeEvitee`.** En partie réelle, la page du jour 7 dit « restée » 20 fois sur 20, y compris au
  joueur avec parade, qui ne passe jamais sous la lampe. Les lectures (a) et (a)+(b) donnent la bonne page sur les 20
  parties (mesures du § 1).
- **Le coût sur l'empreinte du J2.** Toute écriture de la clé quand n0 = 0 change l'empreinte de J2-38 (lampe graine 4)
  et de J2-45 (lampe et campagne, graine 1). Voies au choix : (e1) refaire ces relevés et journaux sous une décision ;
  (e2) écrire la clé hors de l'empreinte. Sous l'une ou l'autre, `carmin-i5b` (10) cas e et (11) sont à refondre
  (n2).
- **D2 et la fin gagnée** restent ouverts (§ 5).
