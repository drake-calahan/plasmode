# Contre-épreuve de l'étape u1a du lot U1 (passe d'interface : échelle, Objectif, cible de l'objectif, Menace)

Agent des contre-épreuves : il n'a écrit aucun commit d'u1a. Objet : la branche `ui-u1` de 49b6aa2 à acbcaf9, partie de
63f7fb1 (décisions 125 et 126 ; plan `audit-design.md` § 3 et § 5, U1-1 à U1-4) et le rapport `lot-u1a.md`. Copie propre
`git worktree add --detach /tmp/contre-u1a acbcaf9`, retirée à la fin ; un extrait `git archive` de chaque commit dans un
dossier jetable pour rejouer l'ordre essai/code ; les mutations dans des copies jetables de 927a9d4 (le code d'acbcaf9,
sans le rapport). Toutes les commandes sous `nice -n 19`, sous charge (un `npm test` et un banc tournaient en même temps
pendant une partie du travail) : aucune durée ci-dessous n'est une mesure du jeu.

**Verdict : renvoyé.** Tous les critères portés par le rapport se reproduisent, mais un défaut majeur reste (D1) : le
commit 927a9d4 change le tracé de la menace sans essai vu échouer, et l'essai qui porte le critère « rayon ≥ 30 px × e »
ne garde plus le cercle tracé. Deux mutations sur ce cercle survivent à 113 essais de l'interface.

## 1. Ce qui est rejoué

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| npm test | `nice -n 19 npm test` dans `/tmp/contre-u1a` | 2 219 essais, 2 213 passent, 6 échouent : coupe de tronc contournée (449), vraie boucle (450), exploration clairsemée (569), les deux famines du tiers lointain (571, 572), « trésor : à deux nutriments … base de non-régression prise à 05807ab » (2077). Aucune allocation R2 intermittente. 1 754 s, sous charge (un banc tournait). | tenu |
| vérificateur | `nice -n 19 npm run verifier` | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 225 fichiers, syntaxe correcte » | tenu |
| essais U1 | `node --test tests/ui-u1.test.mjs` à 927a9d4 | 9 sur 9 | tenu |
| ordre essai/code, banc | `node --test tests/banc-ui-u1.test.mjs` à 49b6aa2, puis 07b29ea | 0 sur 1 (module absent), puis 1 sur 1 | tenu |
| ordre essai/code, U1-1 | `ui-u1.test.mjs` à 7df85f3, puis e4c59d0 | 0 sur 1, puis 1 sur 1 | tenu |
| ordre essai/code, U1-2 | à 9c22034, 132a779, puis a4553c6 | 1 sur 4, 1 sur 4, puis 4 sur 4 | tenu |
| ordre essai/code, U1-3 | `tests/trame*.test.mjs tests/lecteur-trame*.test.mjs tests/partie.test.mjs tests/autodigestion-acte2.test.mjs tests/perf-j2.test.mjs tests/ui-u1.test.mjs` à a4553c6, a558286, 3c52499, d541b33 | 94 sur 94 (avant l'essai), 83 sur 96, 79 sur 96, puis 96 sur 96 | tenu |
| ordre essai/code, U1-4 | `ui-u1.test.mjs` à b520639, 144d2b7, 927a9d4 | 6 sur 9, 9 sur 9, 9 sur 9 ; **927a9d4 n'a aucun essai qui lui soit propre** (D1) | voir D1 |
| essais refondus | `git diff 63f7fb1 acbcaf9 -- tests` : chaque ligne retirée hors commentaire comparée à sa remplaçante | 66 lignes retirées hors commentaire, chacune remplacée par sa valeur décalée (taille 78·N + 17 432, décalages + 8, champ 14 à six colonnes, extrait du § 3.5 du J1) ; 92 commentaires « forme d'avant » ajoutés ; aucun essai retiré ni affaibli (`creerEcrivain` refuse 861 079 et 861 072 octets) | tenu |
| src/logique | `git diff --stat 63f7fb1 acbcaf9` | seuls `trame-format.js` et `trame.js` changent (décision 125 b) ; aucune donnée de lieu (`src/logique/lieux` : rien) | tenu |
| OB_ETAPE (125 b : « seulement si l'étape ne se lit pas déjà ») | sonde (`sonde-etape.mjs`, dossier de travail) : partie du Scripté du Détour, graine 1, champ 26 et champ 14 aux tics 1 799 à 5 449, à 63f7fb1 et à 927a9d4 | au tic 3 699 le champ 26 ne porte que `[genre 1, état 0, tAnnonce 3 599, tEffet 5 399]` ; le prélèvement du tic 3 599 n'y est pas. OB_ETAPE vaut 0, 1 (dès 3 599), 2 (5 449) ; OB_GISEMENT vaut 3 | tenu |
| l'écran ne lit pas la logique | `git diff … -- src/interface src/jeu \| grep import.*logique` | aucun import neuf ; `OB_GISEMENT`, `OB_ETAPE` viennent de `lecteur-trame.js` (qui réexporte `trame-format.js`) | tenu |
| commits | `git log` : titres, deux dernières lignes de chaque message | 14 commits, titres « v2 : », les deux lignes exactes ; aucun autre identifiant de modèle dans le diff | tenu |
| J3-111 | `node tools/verif-j3.mjs --taches --base 63f7fb1` dans une copie (worktree jetable) où la ligne de registre du rapport est ajoutée | aucune violation pour U1a ; seule l'attente « U1a : aucune contre-épreuve inscrite » (les 43 violations rendues sont des tâches anciennes dont les commits sont hors de 63f7fb1..HEAD) | tenu |
| branche | `git ls-remote origin ui-u1` ; `git worktree list` | ui-u1 = acbcaf9 ; plus de `plasmode-ui-avant` | tenu |

## 2. Le banc, rejoué

Commande : `LIEU=<lieu> ARRET=<tic> SORTIE=<dossier jetable> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs
--largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<lieu>&graine=2&automate=scripte&vitesse=0&dpr=0.5"`,
et `PC=1 … --largeur 1400 --hauteur 966` ; relevé lu dans le JSON du banc (`releve.min`, `coupes`, `chevauchements`,
`places`). Captures regardées : `detour-03`, `detour-14`, `detour-33` (PC), `contact-03`, `lampe-16`.

| Mesure du rapport | Ma valeur | Verdict |
|---|---|---|
| plus petit texte, 823 × 707 (Détour 17 captures jusqu'au tic 1 900, Premier contact 6 jusqu'au tic 700, La lampe 25 jusqu'au tic 3 700) | 14 px partout ; aucun texte coupé | tenu |
| plus petit texte, 1400 × 966 (Détour, PC=1, 3 captures) | 19 px ; aucun texte coupé ; aucun chevauchement | tenu |
| panneau Objectif (DOM, 823) | Détour (8, 8, 262, 136) ; Premier contact (8, 8, 262, 117) ; La lampe (8, 8, 262, 141) | tenu |
| panneau Menace (DOM, 823) | Détour tic 1 800 (8, 152, 262, 97) ; La lampe tic 1 800 (8, 152, 262, 78), tic 3 600 (8, 152, 262, 100) | tenu |
| panneaux au PC | Objectif (12, 12, 300, 178), Menace (12, 207, 300, 129) | tenu |
| une seule heure | Détour tic 1 800 : « Scalpel dans 2:59 » au panneau, « ✂ Scalpel 2:59 » sur la toile ; PC tic 3 660 : « 2:53 » aux deux ; La lampe tic 3 600 : « Lampe allumée, encore 1:11 » et plaque « Lampe 1:11 », un seul cercle | tenu |
| étape | PC tic 3 660 : « Prélèvements : 1 sur 2 », une pastille pleine, la barre au quart | tenu |
| cercle du scalpel, `detour-14` | pixels à moins de 60 de #ff6a4d, y ≥ 150, x ≥ 300 : boîte de 63 × 63 px (368 pixels) ; à 63f7fb1, même banc : 53 × 48 (253 pixels) | tenu |
| contraste du panneau Menace | fond lu au pixel (250, 236) : (88, 23, 15) ; titre #fff1ec 12,3 : 1, ligne #ffd9cf 10,4 : 1 (rapport : 12,5 et 10,6 sur un fond (87, 21, 13) ; l'écart vient du pixel) | tenu |
| contraste des plaques | rouge 6,9 : 1, or 13,0 : 1 | tenu |
| chevauchement carnet/lame à La lampe | 40 × 40 px aux captures 5, 12 à 18 ; **déjà là à 63f7fb1** : `disposition(823, 707, { j2: true })` y rend carnet (129, 659, 566, 40) et lame (655, 651, 56, 56), 40 × 40, comme à 927a9d4 | pas d'u1a (U1-6) |

La pierre en pavés (écart 8 du rapport) : le même banc rejoué à 63f7fb1 (le banc d'acbcaf9 copié dans un extrait de
63f7fb1) montre aussi la pierre en pavés (`detour-07` à `detour-10`), et la netteté de la pierre (variance du laplacien sur
le rectangle 335–480 × 300–395) tombe dans les deux de ~310 (tics 0 à 60) à ~50–100 ensuite. Le défaut n'est pas né
d'u1a ; il tient au rendu sous charge du conteneur, non mesuré seul.

## 3. Mutations (copies jetables de 927a9d4)

| | Mutation | Essais lancés | Résultat |
|---|---|---|---|
| M1 (signe, à moi) | `resteMenace` : `tic − (fin ou tEffet)` | ui-u1 | prise : 2 échecs (U1-4 marqueur, U1-4 DOM) |
| M2 (ordre, à moi) | `trame.js` : OB_GISEMENT et OB_ETAPE échangés au champ 14 | ui-u1, trame, lecteur-trame | prise : 4 échecs |
| M3 (oubli d'état, à moi) | `panneauDans` : la remise à zéro de `pastilles` et `etape` ôtée (le panneau repris d'un appel à l'autre garde l'étape du lieu d'avant) | ui-u1, hud, hud-j2, hud-acte2, lentilles, lentilles-j2, lentilles-acte2, ecran-j2, ecran-allocations, vue-ecran (113 essais) | **survit** (m1) |
| M4 (à moi) | le cercle tracé de 10 px : `m.r = 10` après le calcul de 927a9d4 | les mêmes 113 essais | **survit** (D1) |
| M10 (à moi) | 927a9d4 défait : `tracerMenace` trace un cercle par cellule | ui-u1, lentilles, lentilles-j2, ecran-j2, ecran-allocations (56 essais) | **survit** (D1) |
| M5 (nommée par l'en-tête de l'essai U1-4) | la toile lit tEffet d'une lampe allumée | ui-u1 | prise : 1 échec |
| M6 (nommée) | deux marques sur la même cible | ui-u1 | prise : 1 échec |
| M7 (nommée, U1-1) | boutons à 76 px (56 × 1,35 arrondi) | ui-u1 | prise : 1 échec |
| M8 (nommée) | la plaque sans le signe du scalpel | ui-u1 | prise : 1 échec |
| M9 (à moi) | OB_ETAPE compté 200 tics trop tard | ui-u1, trame, lecteur-trame | prise : 2 échecs |

Le cahier ne nomme aucune mutation pour U1-1 à U1-4 (décision 125, audit § 5) ; j'ai repris quatre de celles que les
en-têtes des essais nomment.

## 4. Défauts

**D1 (majeur) : le cercle de la menace n'est gardé par aucun essai, et 927a9d4 est du code sans essai.**
- Constat : 927a9d4 (« un seul cercle par cible ») remplace le tracé d'un cercle par cellule par un cercle unique
  (`m.x`, `m.y`, `m.r` dans `couchesJ2`, `tracerMenace` qui ne lit plus que `m`). Aucun commit d'essai ne le précède ;
  l'essai U1-4 « rayon d'au moins 30 px à e = 1 et 46 px à e = 1,35 » lit `menaces[0].cellules[k].r`, que le tracé
  n'emploie plus. Aucun essai n'appelle `tracerMenace` (`grep -rn tracerMenace tests` : rien).
- Reproduction : dans une copie de 927a9d4, `m.r = rMin` → `m.r = 10` (M4), ou la boucle par cellule rétablie dans
  `tracerMenace` (M10) : les 113 (resp. 56) essais de l'interface passent.
- Attendu : un essai, vu échouer à 144d2b7 et commis seul, sur `couchesJ2` (un objet par cible, `m.r ≥ rayonMenace(e)`,
  le cercle couvre chaque cellule de la cible) et sur `tracerMenace` (un contexte factice compte les arcs et lit leur
  rayon) ; M4 et M10 doivent le faire échouer. La mesure « rayon ≥ 30 et ≥ 46 » du rapport doit citer cet essai.

**m1 (mineur) : la remise à zéro du panneau Objectif n'est pas gardée.**
- Constat : M3 survit. Les essais appellent `bandeau()` avec une sortie neuve à chaque fois ; le jeu, lui, reprend la
  sortie d'un lieu à l'autre.
- Attendu : un essai qui passe la même sortie au Détour (après un prélèvement), puis à Premier contact, et attend
  `etape === ''` et `pastilles` à 0.

**m2 (mineur) : des tailles de texte restent fixes à 14 px au PC.**
- Constat : `grep` sur `src/interface/hud.js` et `ecran-j2.js` à acbcaf9 : `.hud .pioche` et `.hud .pioche .cartePioche`
  (l. 1630 et 1631), et dans `ecran-j2.js` le profil de la pioche (l. 130) et la grande carte (l. 135), restent à
  `font-size: 14px` ; `.nutriment`, `.jauge`, `.icone` aussi, mais elles sont de l'acte II. La pioche de fin de La lampe
  (acte I) s'écrira donc en 14 px à 1400 × 966, sous les 19 px de 125 (e). Le banc ne l'a pas vue : il s'arrête avant la
  pioche, et le relevé du PC ne porte que le Détour.
- Attendu : ces tailles passent aux variables (`--t`, `--t-titre`) à U1-1, ou le directeur les remet à U1-14 ; le banc
  final relève la pioche de La lampe au PC.

**m3 (mineur) : « sur 2 » ne vient pas de la trame.**
- Constat : `PRELEVEMENTS_DETOUR = 2` est écrit dans `textes/acte1.js` ; OB_ETAPE donne les prélèvements passés, mais le
  total n'est dans aucun champ. Un essai garde que `detour.json` en a deux.
- Attendu : au directeur. Ou bien le total entre au champ 14, ou bien la constante reste, gardée par cet essai.

Observations, sans défaut : `tests/aides/fabrique-trame.mjs` (aide des essais) change dans le commit de code d541b33 ; le
changement est forcé par la taille du champ 14 et met −1 par défaut. Les textes qui ne sont ni dans l'audit ni dans les
maquettes (« Flocons tenus : p sur n », « Lampe allumée, encore m:ss », « Elle brûle le flocon marqué. », « Menace » sans
signe, « Lampe m:ss ») sont au § 7 du rapport, au directeur. Ils passent le lexique (essais U1-2 et U1-4).

## 5. Sur les points du rapport au directeur

- OB_ETAPE : la sonde le confirme (§ 1). L'étape ne se lit pas au champ 26 de la partie du Scripté.
- La pierre en pavés : ce n'est pas u1a (§ 2). Le banc d'avant la montre aussi.
- Le chevauchement carnet/lame de La lampe existait à 63f7fb1 (§ 2). C'est la tâche U1-6.

## 6. Ligne de registre (J3-111, à verser par qui tient les registres, décision 126)

```
| contre-épreuve | U1 | U1a | agent des contre-épreuves (n'a écrit aucun commit d'U1a) | le commit « v2 : contre-épreuve, u1a » (celui de contre-u1a.md, juste après acbcaf9, la tête d'U1a) | idem | ordre essai/code rejoué dans une copie jetable : banc 0 sur 1 à 49b6aa2, 1 sur 1 à 07b29ea ; U1-1 0 sur 1 à 7df85f3, 1 sur 1 à e4c59d0 ; U1-2 1 sur 4 à 9c22034 et 132a779, 4 sur 4 à a4553c6 ; U1-3 83 sur 96 à a558286, 79 sur 96 à 3c52499, 96 sur 96 à d541b33 ; U1-4 6 sur 9 à b520639, 9 sur 9 à 144d2b7 ; 927a9d4 sans essai (D1). Mutations sur une copie de 927a9d4 : M1 signe (resteMenace), M2 ordre (colonnes du champ 14), M5 à M9 prises ; M3 oubli d'état (remise à zéro du panneau) survit (m1) ; M4 (cercle tracé de 10 px) et M10 (un cercle par cellule) survivent (D1). npm test : 2 219, les six de la dette ; verifier code 0 ; verif-j3 --taches (base 63f7fb1, ligne U1a ajoutée) : aucune violation pour U1a ; banc rejoué (Détour, Premier contact, La lampe en 823 × 707, Détour en 1400 × 966) : 14 et 19 px, aucun texte coupé, Objectif et Menace aux places du rapport, une seule heure, cercle 63 × 63 px | renvoyé (majeur D1 ; mineurs m1 à m3) | docs/v2/j3/ui-u1/contre-u1a.md |
```
