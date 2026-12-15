# Seconde contre-épreuve de l'étape u1a du lot U1 (échelle, Objectif, cible de l'objectif, Menace)

Tâche éprouvée : les corrections d'u1a après sa première contre-épreuve (`contre-u1a.md`, f2f4511, renvoyée pour le majeur
D1 et les mineurs m1 à m3). Commits : 5cd75b4 (essai seul, D1), 79f6638 (essai seul, m1) et 1be6053 (rapport,
`lot-u1a.md` § 8, et ligne « rayon du cercle » du § 4). Cadre : décision 70 (f) du § 0.10 (une tâche corrigée est
contre-éprouvée de nouveau avant la tâche suivante) et décision 126 (quatre étapes, chacune auteur, contre-épreuve,
correction et seconde contre-épreuve). Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit d'u1a.

Copies de travail (`git worktree add --detach`, retirées à la fin) :
- `/tmp/contre-u1a-b`, à 1be6053 : copie propre (npm test, verifier, essais de l'interface, verif-j3) ;
- `/tmp/contre-u1a-b-144`, à 144d2b7, avec `tests/ui-u1.test.mjs` pris à 5cd75b4 (l'essai de D1 sur le code d'U1-4 d'avant
  927a9d4) ;
- `/tmp/contre-u1a-b-927`, à 927a9d4, avec le même fichier d'essais (l'essai de D1 sur le code d'un seul cercle) ;
- `/tmp/contre-u1a-b-mut`, à 1be6053 : copie jetable des mutations, une à la fois, le fichier rendu après chacune
  (`git status --short` vide à la fin de la série).

Scripts et journaux (dossier de travail de la session, `contre-u1a-b/`) : `mutations.py`, `npm-test.txt`,
`verifier.txt`, `d1-a-144.txt`, `d1-b-927.txt`, `ui-u1-head.txt`, `mut-*.txt`, `verif-j3.txt`, `verif-j3-sans.txt`, `verif-j3-dernier.txt`. Toutes les commandes sous `nice -n 19`,
**sous charge** (4 cœurs partagés, charge moyenne de 6 à 10) : aucune durée ci-dessous n'est une mesure du jeu. Aucun
run de CI lancé.

**Verdict : tenu.** Chaque correction est reproduite. D1 et m1 étaient des essais manquants, sans code faux : les deux
essais neufs, commis seuls, prennent chacune des mutations qui survivaient (M4 sous ses deux formes, M10, M3), et l'essai
de D1 échoue bien à 144d2b7. Les refus de m2 et m3 sont justifiés : ce sont des questions de règle que les décisions 66 à
132 ne tranchent pas, et l'auteur les porte au directeur avec une proposition et ses mesures (§ 6.2 de la partie 1). Il ne
reste aucun défaut bloquant ni majeur. Restent m2 et m3, mineurs, au directeur ; un mineur neuf, m4 : la ligne de
registre du § 8.7 de `lot-u1a.md` garde 927a9d4 pour dernier commit, et J3-111 range alors les deux essais des
corrections hors tâche (§ 4, § 5) ; et deux remarques de forme sans gravité.

## 1. Ordre des commits : l'essai précède la correction

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| ce que touchent les corrections | `git diff --stat f2f4511 1be6053` ; `git show --stat 5cd75b4 79f6638 1be6053` | `tests/ui-u1.test.mjs` (+91, −1) et `docs/v2/j3/ui-u1/lot-u1a.md` (+102, −1) ; aucun fichier de `src/`. La ligne ôtée de l'essai est l'`import` de `lentilles.js`, élargi à `tracerMenace` et `rayonMenace` ; l'essai d'avant « le cercle de la menace » (qui lit `cellules[k].r`) reste tel quel | tenu |
| D1 : l'essai seul, vu échouer sur le code d'avant 927a9d4 | à 144d2b7 avec `tests/ui-u1.test.mjs` de 5cd75b4 : `node --test tests/ui-u1.test.mjs` | 9 sur 10, code 1 ; seul échoue le nouvel essai « U1-4 : le cercle tracé … », `error: '823 × 707 : m.x (le cercle de la cible)'` | tenu |
| D1 : l'essai passe sur le code d'un seul cercle | à 927a9d4 avec le même fichier | 10 sur 10, code 0 | tenu |
| tête des corrections | à 1be6053 : `node --test tests/ui-u1.test.mjs` | 11 sur 11, code 0 | tenu |
| m1 : l'essai seul | 79f6638 n'ajoute qu'un essai (`git show 79f6638`, +29 lignes, aucune ôtée) ; le code de la remise à zéro est déjà là ; l'essai est vu échouer sous M3 (§ 2) | conforme au précédent de la décision 131 (d) (§ 0.26 : « essai seul vu échouer sous la mutation E1 »), que l'auteur cite | tenu |
| commits | `git log -1 --format=%B` des trois commits ; `git diff f2f4511 1be6053`, cherché pour tout nom ou identifiant de modèle | titres « v2 : », les deux dernières lignes exactes ; aucun identifiant de modèle dans le diff | tenu |
| branche | `git ls-remote origin ui-u1` | 1be6053, la tête éprouvée | tenu |

## 2. Mutations (copie jetable de 1be6053, une à la fois)

Commande après chaque mutation : `nice -n 19 node --test tests/ui-u1.test.mjs` (11 essais). À la première contre-épreuve,
M3, M4 et M10 survivaient à 113 essais de l'interface (`contre-u1a.md` § 3).

| | Mutation | Origine | Résultat |
|---|---|---|---|
| M4 | `m.r = rMin;` remplacé par `m.r = 10;` (la forme de la reproduction de D1 ; la boucle qui agrandit le cercle reste) | contre-u1a D1 | **prise** : 10 sur 11, « 823 × 707 : rayon tracé 25.346918150471666 < 30 » |
| M4 bis | `m.r = 10;` ajouté après la boucle (la forme du § 3 de contre-u1a et du § 8.1 de lot-u1a) | contre-u1a § 3 | **prise** : « 823 × 707 : rayon tracé 10 < 30 » |
| M10 | 927a9d4 défait : `tracerMenace` de 144d2b7 remis (un cercle par cellule) | contre-u1a D1 | **prise** : « 823 × 707 : 9 arcs tracés pour une cible (3 attendus : halo, liseré, tirets) » |
| M11 | le cercle centré sur la première cellule | lot-u1a § 8.1 | **prise** : « le centre (344.01…, 163.89…) n'est pas celui de la cible (341.87…, 163.89…) » |
| M12 | la plaque sur le cercle (`y = o.y - o.r`) | lot-u1a § 8.1 | **prise** : « la plaque (bas 144.89…) sur le cercle (haut 133.89…) » |
| M13 | la boucle qui agrandit le cercle ôtée (rayon minimal seul) | lot-u1a § 8.1 | **prise** : « au plus près : la cellule (460.59…, 382.95…) déborde le cercle de 30 px » |
| M14 | les tirets ôtés du troisième arc (`setLineDash(TIRETS_MENACE)` retiré) | à moi | **prise** : `deepEqual` des épaisseurs et tirets des arcs |
| M15 | le halo à 12 px au lieu de 18 | à moi | **prise** : même `deepEqual` |
| M3 | `p.pastilles.faites = 0; p.pastilles.total = 0; p.etape = '';` ôté de `panneauDans` (`hud.js` l. 647) | contre-u1a m1 | **prise** : 10 sur 11, seul échoue « U1-2 : la même sortie … » : « Premier contact : l'étape du Détour est restée » |
| M16 | `PRELEVEMENTS_DETOUR = 3` (`textes/acte1.js` l. 122) | à moi, pour m3 | **prise** : 7 sur 11, 4 échecs (U1-2 panneau de chaque type, même sortie, DOM ; U1-3 champ 14) |

Les mesures du § 8.1 de `lot-u1a.md` se reproduisent au chiffre près (M10 : 9 arcs ; M11 : 344,0 contre 341,9 ; M12 :
144,9 sous 133,9 ; M13 : 30 px).

## 3. Chaque défaut de la première contre-épreuve

**D1 (majeur) : le cercle tracé de la menace sans essai — corrigé.**
- Reproduction rejouée : `git grep -n tracerMenace f2f4511 -- tests` ne rend rien ; à 1be6053, l'essai « U1-4 : le cercle
  tracé » appelle `tracerMenace` sur un contexte factice qui garde chaque arc et chaque plaque.
- Ce que l'essai garde, comme l'attendu le demandait : dans `couchesJ2` un objet par cible, `m.r ≥ rayonMenace(e)` (30 à
  823 × 707, 46 à 1400 × 966), un cercle qui couvre chaque cellule (aussi au plus près, 59 px par cellule) ; dans
  `tracerMenace`, trois arcs exactement sur ce cercle, leurs épaisseurs (18, 8, 4) et les tirets du dernier, la plaque
  « ✂ Scalpel 2:59 » centrée au-dessus. Vu échouer à 144d2b7 (§ 1) ; M4 (deux formes) et M10 le font échouer (§ 2).
- La ligne « rayon du cercle » du § 4 de `lot-u1a.md` cite le nouvel essai (`git show 1be6053`, le diff de la l. 79) et dit
  pourquoi l'ancienne citation ne tenait plus.

**m1 (mineur) : la remise à zéro du panneau Objectif — corrigé.**
- L'essai de 79f6638 passe une même sortie au Détour (tic 3 700 du Scripté, « Prélèvements : 1 sur 2 », pastilles 1 sur 2),
  puis à Premier contact et à La lampe, par `bandeau()`, puis par `modeleHud` et le DOM pour Premier contact, comme le jeu
  (`modeleHud(entreeHud, sortieHud)`). M3 le fait échouer (§ 2) ; il passe à 1be6053.

**m2 (mineur) : la pioche reste en 14 px au PC — refus justifié, au directeur.**
- Reproduction rejouée à 1be6053 : `grep -n 'font-size: 14px' src/interface/hud.js` rend les l. 1615, 1618, 1620 (acte II :
  `.nutriment`, `.jauge`, `.icone`), 1630 (`.hud .pioche`) et 1631 (`.cartePioche`) ; `grep -n 'font-size:14px'
  src/interface/ecran-j2.js` rend les l. 130 (profil de la pioche), 135 (grande carte, `overflow:hidden`), 160 (bouton du
  carnet de l'acte II) et 508 (table des chiffres). Le constat reste vrai.
- Le cahier ne le tranche pas. 125 (e) pose « aucun texte sous 14 px à 823 × 707, 19 px à 1400 × 966 », mais 127 (a) ne
  mesure au PC que Le détour, et le § 5 de l'audit ne nomme la pioche dans aucune tâche (U1-1 : « `disposition()` reçoit e
  et multiplie `ETAGE`, `BOUTON`, `LARGEUR_ADDITION`, `LARGEUR_ETAGE`, `HAUTEUR_FEUILLE`, la ligne du carnet ») ; les
  décisions 129 à 132 (§ 0.26) ne parlent pas d'U1 au-delà de sa fusion. Une nuance contre l'auteur : U1-1 dit aussi
  « `STYLE` passe aux variables `--t`, `--t-titre`, `--t-gros`, `--bouton` », et `.hud .pioche` est dans `STYLE`. Mais
  l'argument de l'auteur tient : passer le texte des cartes (190 × 420 px, grande carte en `overflow:hidden`) à 19 px sans
  agrandir les cartes risque un texte coupé, que 127 (a) interdit ; c'est un travail de disposition, gardé par des essais
  du J2. Le premier attendu prévoyait d'ailleurs que « le directeur les renvoie ». La proposition U1-15 « la pioche à
  l'échelle » dans U1d, avec l'extension de 127 (a) à la pioche de La lampe au PC, est au § 8.3 de `lot-u1a.md` et à
  `auDirecteur`. m2 reste ouvert, au directeur ; il ne pèse pas sur u1a.

**m3 (mineur) : « sur 2 » vient d'une constante — refus justifié, au directeur.**
- Reproduction rejouée : `PRELEVEMENTS_DETOUR = 2` (`textes/acte1.js` l. 122) sert aux l. 269, 660 et 662 de `hud.js`.
- Le faire entrer au champ 14 change la taille de la trame, ce que 125 (b) borne (« `OB_GISEMENT` … ; `OB_ETAPE` seulement
  si ») et réserve au seul changement de U1 dans `src/logique` : c'est bien au directeur. La constante est gardée :
  l'essai U1-2 lit `detour.json` et attend deux prélèvements (`tests/ui-u1.test.mjs` l. 141 à 143), et M16 la fait
  échouer en quatre essais (§ 2). La proposition (garder la constante tant qu'aucun lieu de l'acte II n'a un objectif
  `relie` à un autre nombre) est au § 8.4 de `lot-u1a.md`.

## 4. Suite complète, vérificateur, registre

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| npm test | `nice -n 19 npm test` dans `/tmp/contre-u1a-b` | 2 221 essais, 2 215 passent, 6 échouent : coupe de tronc contournée (449), vraie boucle (450), exploration clairsemée (569), les deux famines du tiers lointain (571, 572), « trésor : à deux nutriments … base de non-régression prise à 05807ab » (2077). Aucune allocation R2 intermittente. 1 555 s, sous charge (des essais de mutation tournaient en même temps) | tenu |
| vérificateur | `nice -n 19 npm run verifier` | code 0 ; « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 225 fichiers, syntaxe correcte » | tenu |
| J3-111 | `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` dans la copie propre, ce rapport commis en local (commit jetable, non poussé) et trois lignes ajoutées à `taches.md` sans commit : celle du § 8.7 de `lot-u1a.md`, celle de `contre-u1a.md` (avec f2f4511) et celle du § 6 ci-dessous (avec le commit jetable) ; puis la même chose sans ces lignes | avec les lignes telles qu'écrites : aucune attente pour U1a, mais deux violations « commit hors tâche », **5cd75b4 et 79f6638** (m4, § 5) ; la colonne du dernier commit corrigée en 79f6638 : plus aucune violation ni attente sur un commit de `63f7fb1..HEAD` (les 43 « commit absent » restantes sont des tâches anciennes dont les commits ne sont pas sur `ui-u1`) ; sans les lignes, 13 commits d'U1a hors tâche, comme attendu | m4 (mineur) |

Les chiffres de la suite complète sont ceux du § 8.6 de `lot-u1a.md` (2 221, 2 215, les six de la dette).

## 5. Défaut neuf et remarques

**m4 (mineur, neuf) : la ligne de registre du § 8.7 de `lot-u1a.md` laisse les deux essais des corrections hors tâche.**
- Constat : la colonne du dernier commit commence par « 927a9d4 (et le commit du rapport ; corrections après
  contre-épreuve … essai seul 5cd75b4 … essai seul 79f6638 …) » ; `lireTaches` (`tools/verif-j3.mjs` l. 271 à 283) n'en
  prend que le premier hash, 927a9d4. 5cd75b4 et 79f6638 touchent `tests/` et sont donc des commits de code au sens de
  `estCode` (l. 300) ; hors de l'intervalle [49b6aa2, 927a9d4], ils sont « commit hors tâche ».
- Reproduction : § 4, ligne J3-111 (journaux `verif-j3.txt` et `verif-j3-dernier.txt`).
- Attendu : à verser par qui tient les registres (décision 126), la colonne du dernier commit de la ligne U1a à 79f6638,
  le dernier essai des corrections, comme la ligne de C1b le fait avec 2239e9d ; le reste de la cellule peut rester en
  commentaire. Rien à changer au code ni aux essais ; la contre-épreuve d'u1a n'en dépend pas.

### Remarques, sans gravité

- n1 : le message de 5cd75b4 dit « Vu échouer à 144d2b7 (10 sur 11 …) ». Rejoué, c'est 9 sur 10 (le fichier de 5cd75b4
  porte 10 essais ; le onzième vient de 79f6638). Le § 8.1 et la ligne de registre du § 8.7 de `lot-u1a.md` disent bien
  9 sur 10. Un message de commit ne se réécrit pas sans push forcé : rien à faire, sinon le savoir.
- n2 : le § 8.1 de `lot-u1a.md` nomme M4 « `m.r = 10` après le calcul du rayon », alors que la reproduction de D1 écrivait
  « `m.r = rMin` → `m.r = 10` ». Les deux formes sont prises (§ 2 : 25,3 < 30 et 10 < 30).

## 6. Ligne de registre (J3-111, à verser par qui tient les registres, décision 126)

```
| contre-épreuve | U1 | U1a | agent des contre-épreuves (n'a écrit aucun commit d'U1a) | le commit « v2 : seconde contre-épreuve, u1a » (celui de contre-u1a-b.md, juste après 1be6053, la tête des corrections d'u1a) | idem | seconde contre-épreuve (70 f), dans des copies jetables : l'essai de D1 (5cd75b4) 9 sur 10 à 144d2b7 (« m.x (le cercle de la cible) »), 10 sur 10 à 927a9d4, 11 sur 11 à 1be6053 ; aucun fichier de src/ changé de f2f4511 à 1be6053. Mutations sur une copie de 1be6053, une à la fois : M4 sous ses deux formes (rayon 25,3 puis 10 < 30), M10 (9 arcs), M11, M12, M13, et à moi M14 (tirets ôtés), M15 (halo 12 px) prises par 5cd75b4 ; M3 prise par 79f6638 ; M16 (PRELEVEMENTS_DETOUR = 3) prise par l'essai qui lit detour.json (4 échecs). npm test : 2 221, les six de la dette ; verifier code 0 ; verif-j3 --taches (base 63f7fb1, les trois lignes U1a ajoutées) : avec la ligne du § 8.7 telle qu'écrite, 5cd75b4 et 79f6638 hors tâche (m4 : dernier commit 927a9d4 au lieu de 79f6638) ; avec 79f6638, aucune violation ni attente pour U1a | tenu (m2 et m3 au directeur, refus justifiés ; m4 mineur : dernier commit de la ligne U1a à porter à 79f6638 ; n1, n2 de forme) | docs/v2/j3/ui-u1/contre-u1a-b.md |
```
