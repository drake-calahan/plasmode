# Contre-épreuve de l'étape u1e du lot U1 (décision 138 a à d : menace, Premier contact, relecture finale, relevé du banc)

Tâche éprouvée : le lot U1e, de 26514bd (fin d'u1d) à 7d3c76e (rapport `lot-u1e.md`), 24 commits. Cadre : décision 138
(a) à (d) du § 0.28 du cahier du J3 (le (e), second relecteur neuf, n'est pas de ce lot), décisions 125 à 128 du § 0.25
(dont 126 : chaque étape a sa contre-épreuve ; 127 : ce qui dit qu'U1 est réussi), décision 129 (b) (la fusion d'`ui-u1`
est une tâche du directeur). Source des incompréhensions : `plasmode-v2/travail/ui-u1/relecture-finale.md`, relue en
entier. Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit d'u1e.

Copies de travail (`git worktree add --detach`, retirées à la fin) :
- `/tmp/contre-u1e`, à 7d3c76e : copie propre (npm test, verifier, verifier-ecran, gestes du Dédale, J2-38, les cinq
  bancs, deux sondes jetables non commises) ;
- une copie de mutations dans le dossier de travail de la session (`cu1e/mut`) : le code d'avant (src et tools à
  26514bd) sous les essais neufs, puis les mutations une à une (script `mutations.py` : une substitution exacte, refusée
  si le motif ne se trouve pas une fois et une seule, `src` et `tools` rendus à 7d3c76e après chaque passage), puis le
  registre jetable de J3-111 (§ 6).

Toutes les commandes sous `nice -n 19`, **sous charge** (4 cœurs partagés ; une autre session faisait tourner sa suite ;
charge moyenne de 6 à 11) : aucune durée ci-dessous n'est une mesure du jeu. Aucun run de CI lancé ni lu (le lot n'en
cite aucun).

**Verdict : renvoyé**, pour un défaut majeur. (a), (b) et (d) sont reproduits ; les bancs des quatre lieux et du Détour en
1400 × 966, J2-38, verifier-ecran, les gestes du Dédale, `npm test` (les six de la dette seulement) et `verifier`
tiennent ; 23 mutations sur 26 sont prises. Mais un point nommé de 138 (c), « la carte de lecture du gisement posée sur le
bon flocon », n'est pas tenu en 823 × 707 : sur la capture même que le rapport cite (`detour-34-feuille-gisement`), et
sur la mienne, la carte du flocon 1 est posée à 200 px de lui, sur le flocon 2 (son centre est dans la carte) ; c'est la
situation que le relecteur décrivait (Détour 5), et aucun essai ne la garde (M1, § 4). Cinq mineurs (m1 à m5) : le
repère « Azur » revient sur son départ après Dévorer (vu sur `contact-30-fin`), trois mutations survivent (le débord
d'un bouton, la loupe de `carteDe`, une variante faible de la part déliée), la ligne de registre d'u1e n'est pas une
ligne de table, deux commentaires disent encore « Reprendre ».

## 1. Ordre des commits : l'essai précède le code

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| ce que touche chaque commit | `git show --stat --format= <c>` pour chaque commit de 26514bd..7d3c76e | les 14 commits d'essai (218d5e0, f0d3845, 960698f, 62b9213, 41506ac, 24908ca, 3e24716, 9ab5068, 5190977, e031443, eedcf0f, 14f5f15, a1384a2, c531c52) ne touchent que `tests/` (et `tests/donnees/` pour 3e24716) ; les 8 commits de code (8713958, a806a25, 85685d8, c9cdf23, 899a8c9, d921ff9, ffb969f, 5019d29) ne touchent que `src/interface`, `src/jeu` et `tools/banc` ; chaque code suit l'essai qui le vise ; e4c6b83 et 7d3c76e : `docs/` seulement | tenu |
| les essais neufs échouent sans le code | copie `cu1e/mut` : `git checkout 26514bd -- src tools`, puis `nice -n 19 node --test` sur les six fichiers neufs | 9 échecs sur 10 : `banc-chevauchements-u1e` (2 sur 2), `carte-panneaux-u1e` (3 sur 4 ; l'essai de rejeu de la trame passe, il ne dépend pas du code), `bulle-carte-pleine-u1e` (1), `contact-debut-u1e`, `menace-u1e` et `relecture-u1e` au chargement (`ecranDuLieu`, `choixAzur`… absents) | tenu |
| essais corrigés avant leur code | `git show f0d3845 e031443` | f0d3845 : la trame du tic 0 prise après un pas, « 1:59 » corrigé en « 2:59 » (1 799 tics) : une erreur de l'essai, pas un affaiblissement ; e031443 : la carte Traiter tient dans `HAUTEUR_FEUILLE` × e, les textes attendus raccourcis, la forme d'avant citée en entier | tenu |
| essais refondus | `git diff 26514bd..7d3c76e -- tests/{boutons-u1d,merci-u1,rencontres-u1,ui-u1,carnet-acte1,textes-j2}.test.mjs` | chaque assertion changée cite sa forme d'avant (et la forme intermédiaire de c quand le banc final-2 l'a refaite) ; aucune assertion ôtée ; `carnet-acte1` ajoute même des contrôles (la ligne du début sur 6 s, puis la suite décalée) ; aucun essai sauté, renommé ni retiré | tenu |
| rien hors du permis | `git diff --name-only 26514bd..7d3c76e \| grep -c src/logique` ; `git diff --stat 26514bd..7d3c76e -- docs/v2/j3/taches.md docs/v2/j3/criteres.json docs/v2/j3/criteres.md docs/v2/j3/batteries/budget.md` | 0 fichier de `src/logique` (125 b) ; aucun registre partagé touché (126) ; aucune donnée de lieu changée | tenu |
| messages | `git log --format=%B 26514bd..7d3c76e` | 24 titres « v2 : … » ; 24 fois chacune des deux lignes de fin exactes ; aucun autre identifiant de modèle, aucun nom de personne ni d'appareil dans le diff | tenu |

## 2. Les points de la décision 138, relancés

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| (a) la menace du Détour dès le tic 0 | banc du Détour 823 × 707, MINUTE=1, à 7d3c76e (§ 5) ; `menace-u1e` | panneau Menace « Scalpel dans 5:59 » au tic 0, « Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié. », puis 5:58 (tic 10), 5:49 (100), 5:39, 5:29, 5:19, 5:09, 4:59 (600) ; au tic 1 880 la trame a pris le relais (« Scalpel dans 2:51 », « Il coupera le chemin où passe le plus. »). Les dates viennent de `detour.json` (`observateur.annonces` [1799, 3599], `prelevements` [3599, 5399]) par `ecranDuLieu` | reproduit (le 5:59 au lieu du 3:00 de la décision est le Choix 1, au directeur) |
| (b) Premier contact lisible au début | banc de Premier contact 823 × 707, MINUTE=1 ; `contact-debut-u1e` ; ma capture `contact-03-debut` regardée | au tic 0, anneau bleu en pointillé et étiquette « Azur » sur son départ (92, 57) ; au tic 10 la ligne du carnet « Azur, la rivale, vit derrière l'anneau. Elle peut te mordre et te délier. Mords-la jusqu'à son cœur : à ta merci, choisis Dévorer ou Épargner. » ; l'Objectif dit « À 0:00, le lieu est perdu. », ce que fait la règle (`regle.js` l. 118 : `perdre(…, 'finDatee')` au tic `fin − 1`, `contact.json` : `fin` 6 000) | reproduit |
| (c) Détour : prélèvement et délai | `detour.json` (`objectif.duree` 900, `une: true`) et `objectifs.js` l. 167-176 | « Coupé : relie-le en 1:30. » est juste : avec `une`, une évaluation tenue dans la fenêtre [t_p + 1, t_p + 900] suffit (décision 87 b) ; « Prélèvement : une coupe. » | reproduit |
| (c) Détour : épingle et [Poussée], quatre termes, flocon, crans | `relecture-u1e` ; mes captures `detour-21-bulle-repu`, `detour-38-pouls` ; relevés du banc | la bulle Cœur repu sur l'épingle (« Touche cette épingle, la marque de ton Appel : sa feuille offre [Poussée]. ») ; « Revenu + 28 · Entretien − 16 », « Pertes − 3 · Échanges ± 0 » ; « Le flocon derrière la pierre … » ; crans « un chemin : coupé, délié », « deux chemins tiennent », « plus de chemins, cher » et « en cours » sur Calme | reproduit |
| (c) Détour : la carte de lecture sur le bon flocon | ma capture `detour-33-feuille-gisement` (823), celle du rapport `detour-34-feuille-gisement`, et une sonde jetable sur la trame du banc (`tests/donnees/u1e-banc-detour-823-t3160.json`, § 4) | **non tenu en 823 × 707** : le doigt sur le flocon 1 en (289, 199), la loupe à sa droite en (393, 199), la carte en (481, 223) à (721, 345), qui contient le centre du flocon 2 (555, 236) et se tient à 200 px du flocon 1 ; la loupe couvre aussi le signe « ✂ » de la plaque du scalpel. En 1400 × 966 la carte est à 111 px du flocon 1 et le flocon le plus proche d'elle est bien le 1 | **M1** |
| (c) Premier contact : Humeur, laborantin, fin, Délié, Lame | banc de Premier contact ; `relecture-u1e`, `merci-u1` | « Son Humeur passe de − 10 à + 3 : plus haute, plus elle te ménage. … » ; « Le laborantin qui t'observe le saura : Vigilance + 4, il interviendra plus tôt. » ; la carte de fin « Tu as dévoré Azur. » (tic 2 880) ; la bulle Délié posée sur la part séparée (essai ; au banc, `detour-41-bulle-delie` sur la branche coupée) ; `contact.pont` en essai seulement (le Scripté ne fait pas de Pont d'Azur à la graine 2, déclaré) | reproduit (la Lame : en essai seulement, comme déclaré) |
| (c) partout : deux boutons du temps distincts | relevés des cinq bancs | en marche « ❚❚ Pause » et « ◷ × 0 » ; en pause « ▶ Jouer » et « ◷ × 0 » ; aucun texte ne sort de son bouton | reproduit |
| (d) relevé du banc corrigé | `banc-chevauchements-u1e`, `carte-panneaux-u1e`, `bulle-carte-pleine-u1e` ; mutations M9 à M14, M21 | le relevé compte la carte (`carte`), la loupe (`loupe-lecture`, `loupe`) et les cartes pleines avec leur liste `dessus` ; la carte et la loupe évitent les panneaux fixes sur la trame du banc et sur chaque cinquième cellule du disque ; `:has(> .cartePleine:not([hidden]))` cache la bulle | reproduit |
| 127 (a) remesuré | les cinq bancs à 7d3c76e (§ 5) | 0 texte coupé ni débordant, 0 chevauchement, 14 px au plus petit en 823 × 707, 19 px en 1400 × 966, 0 erreur de page, sur 157 captures | reproduit |
| 127 (b) rien ne régresse | § 5 | J2-38 30 sur 30 aux mêmes tics que le rapport ; gestes du Dédale 10 sur 10 aux mêmes tics ; verifier-ecran code 0 ; `npm test` 2 300, 2 294 passent, les six de la dette échouent | reproduit |
| 127 (c), 138 (e) | — | non vérifiable ici : j'ai lu le code et la première relecture | non vérifiable |

## 3. Mutations (copie `cu1e/mut`, une à la fois, sur les douze fichiers d'essai du lot et voisins)

Commande : `nice -n 19 node --test` sur `menace-u1e`, `contact-debut-u1e`, `banc-chevauchements-u1e`, `carte-panneaux-u1e`,
`bulle-carte-pleine-u1e`, `relecture-u1e`, `boutons-u1d`, `merci-u1`, `rencontres-u1`, `ui-u1`, `carnet-acte1`, `textes-j2`
(89 essais, tous passent à 7d3c76e).

| # | Mutation | Essais qui échouent | Verdict |
|---|---|---|---|
| M1 | **signe** (à moi) : le reste de la menace datée `a.effet + vue.tic` au lieu de `a.effet − vue.tic` (identique au tic 0) | `menace-u1e` (cède à l'annonce), 1 | prise |
| M2 | **ordre** (à moi) : la bulle Cœur repu écrit l'épingle puis le cœur par-dessus | `relecture-u1e` (repu sur ton épingle), 1 | prise |
| M3 | **oubli d'état** (à moi) : `suivreAzur` remet `s.choix` à null à chaque trame | `relecture-u1e` (choix suivi de trame en trame), 1 | prise |
| M4 | (138 a) la menace datée ôtée | `menace-u1e`, 2 | prise |
| M5 | (138 a) la menace datée gardée jusqu'à l'effet au lieu de l'annonce (nommée par l'en-tête de l'essai) | `menace-u1e`, 1 | prise |
| M6 | (138 b) pas de repère avant la révélation | `contact-debut-u1e`, 3 | prise |
| M7 | (138 b) le repère gardé sur Azur « morte » au champ 23 | `contact-debut-u1e`, 1 | prise (mais voir m1) |
| M8 | (138 b) l'issue « À 0:00 » ôtée | `contact-debut-u1e`, 1 | prise |
| M9 | (138 d) le relevé ignore la carte | `banc-chevauchements-u1e`, 1 | prise |
| M10 | (138 d) une carte pleine chevauche tout | `banc-chevauchements-u1e`, 1 | prise |
| M11 | (138 d) la carte n'évite plus les panneaux (forme d'avant, nommée) | `carte-panneaux-u1e`, 2 | prise |
| M12 | (138 d) la loupe n'évite plus les panneaux | `carte-panneaux-u1e`, 2 | prise |
| M13 | (138 d) la hauteur de la carte sans l'échelle (nommée) | `carte-panneaux-u1e`, 1 | prise |
| M14 | (138 d) la règle `:has(…)` qui cache la bulle ôtée | `bulle-carte-pleine-u1e`, 1 | prise |
| M15 | (138 c) le débord d'un texte hors de son bouton jamais relevé (`if (false)`) | aucun | **survit** (m2) |
| M16 | (138 c) la bulle Délié toujours sous l'Économie | `relecture-u1e`, 1 | prise |
| M17 | (138 c) la carte de fin sans la ligne du choix | `relecture-u1e`, 2 | prise |
| M18 | (138 c) « en cours » sur le cran voisin | `relecture-u1e`, 1 | prise |
| M19 | (138 c) `suivreAzur` prend l'événement d'un autre organisme | `relecture-u1e`, 1 | prise |
| M20 | (138 c) `celluleDeliee` : le centre calculé sur la part reliée (premier passage seul) | aucun | survit ; quasi équivalente : le second passage choisit encore une cellule déliée |
| M20b | la même, les deux passages inversés (la bulle sur la part reliée) | `relecture-u1e` (Délié sur la part séparée), 1 | prise |
| M21 | (138 d) la loupe de `carteDans` toujours au-dessus du doigt (forme d'avant, nommée) | `carte-panneaux-u1e`, 2 | prise |
| M22 | (138 d) la même dans `carteDe` (le chemin non gardé : doigt hors maille, `hud.js` l. 1412 et 2029) | aucun | **survit** (m3) |
| M23 | (138 b) `contact.debut` sans son ancrage au début | `carnet-acte1`, `contact-debut-u1e`, `textes-j2`, 6 | prise |

23 prises sur 26 (M20 compté avec M20b). Aucune mutation ne fait échouer M1 du § 4 : aucun essai ne mesure la carte contre
les autres flocons.

## 4. Défauts

### M1 (majeur) — la carte de lecture n'est pas posée sur le bon flocon en 823 × 707 (138 c, relecture Détour 5)

- **Constat.** La décision 138 (c) nomme « la carte de lecture du gisement posée sur le bon flocon ». Le rapport range ce
  point sous (d) (`lot-u1e.md` § 1.1, « Détour 5 et 6 … (d) », preuve `detour-34-feuille-gisement`). Le (d) fait éviter
  les panneaux à la carte et à la loupe ; il ne la rapproche pas du flocon lu. Sur la capture du rapport comme sur la
  mienne (`detour-33-feuille-gisement`, banc rejoué à 7d3c76e), en 823 × 707 au tic 3 160, la carte « Flocon moyen, tenu :
  668 S restent » est à droite de la loupe, sur le flocon 2, près du scalpel ; le flocon 1, celui du doigt, est à
  l'autre bout. Une sonde jetable (`sonde-carte-cu1e.mjs`, les fonctions de `carte-panneaux-u1e` sur la trame
  `tests/donnees/u1e-banc-detour-823-t3160.json`) donne : doigt (289, 199), loupe (393, 199) de rayon 80, carte (481, 223)
  de 240 × 122 ; flocon 1 à 200 px de la carte, flocon 2 (555, 236) **dans** la carte (0 px), flocons 0 et 3 à 123 et
  129 px. La carte couvre aussi la zone de la menace (479, 171, 146 × 88), comme avant u1e, et la loupe couvre le « ✂ »
  de la plaque « Scalpel 0:43 » : `placeLoupe` ne tient compte que des panneaux.
- **Reproduction.** `LIEU=detour SORTIE=<O> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur
  823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=detour&graine=2&automate=scripte&vitesse=0&dpr=0.5"`,
  capture `*-feuille-gisement` ; ou la sonde ci-dessus.
- **Attendu.** La carte se lit comme celle du flocon touché : adjacente à la loupe du côté du flocon lu, ou reliée à lui
  par un trait, et sans couvrir un autre flocon ; un essai sur la trame du banc (823 et 1400) qui échoue aujourd'hui :
  aucun autre centre de flocon dans la carte, et le flocon lu le plus proche d'elle ; la loupe sans plaque de menace
  dessous. Si le directeur juge la proximité à la loupe suffisante, qu'il le dise : c'est alors un écart à 138 (c) à
  inscrire, pas un point fait.

### Mineurs

- **m1 — le repère « Azur » revient après Dévorer.** `anneauAzurDans` (`lentilles.js`) pose le repère tant qu'aucune
  cellule n'est révélée, sauf si le champ 23 dit Azur non vivante ; mais après Dévorer sa ligne est VIDE (Choix 7 de
  l'auteur), `etatAzur` rend −1 et le repère revient sur son départ. Vu sur `contact-30-fin` (le rapport comme le mien :
  anneau pointillé et étiquette « Azur » sous le voile de la carte de fin) ; sonde jetable `sonde-azur-cu1e.mjs` (journal
  du banc, graine 2) : au tic 2 880, `etat=-1 cellule=-1 repere=true choix=devoree`. L'essai de `contact-debut-u1e`
  (l. 83) fabrique un état (ligne sans le bit vivant) que la logique n'écrit pas. Attendu : plus de repère une fois Azur
  vue ou morte (le suivi `suiviAzur.org` ou `choix` le sait déjà), essai sur la vraie trame d'après Dévorer.
- **m2 — le débord hors du bouton n'est pas essayé.** M15 survit : `banc-chevauchements-u1e` ne vérifie que la présence
  des textes `closest('button')` et `deborde: true` dans `RELEVE`. Attendu : la comparaison des rectangles sortie dans une
  fonction essayée sous Node, ou évaluée sur un DOM fabriqué.
- **m3 — la loupe de `carteDe` n'est pas essayée sous u1.** M22 survit ; ce chemin sert quand le doigt n'est pas sur une
  cellule ou que la caméra a changé de largeur (`hud.js` l. 1412, l. 2029 sans sortie). Attendu : `carte-panneaux-u1e`
  passe aussi par `modeleHud` sans sortie.
- **m4 — la ligne de registre d'u1e n'est pas une ligne de table.** `lot-u1e.md` § 6 donne une phrase pour `taches.md`,
  sans genre, premier ni dernier commit : J3-111 ne peut pas la lire. Je l'écris au § 6 (218d5e0 … 5019d29) ; à reprendre
  dans le rapport des corrections.
- **m5 — commentaires d'avant.** `hud.js`, au-dessus de `VITESSE_U1` : « en pause, … (le bouton Pause dit « Reprendre ») » ;
  `textes/acte1.js` l. 38 : « le bouton du temps … (« × 1 », « pause ») … le signe ▶ (reprendre) ». Le bouton dit
  « ▶ Jouer » et le bouton du temps ne dit plus « pause ».

Non retenu comme défaut : le Détour en 823 × 707 MINUTE=1 rend 42 captures au lieu de 43, et en 1400 × 966 37 au lieu de
36 ; les pages de carnet suivent le temps d'affichage, que la charge change (la seconde contre-épreuve d'u1d le notait
déjà) ; les captures nommées du rapport sont toutes là, décalées d'un numéro.

## 5. Ce que j'ai lancé, sous charge

| Quoi | Valeur | Commande |
|---|---|---|
| essais du lot et voisins, à 7d3c76e | 106 sur 106 (les six fichiers neufs, les six refondus, `frontiere`) ; 63 s | `nice -n 19 node --test tests/{menace,contact-debut,banc-chevauchements,carte-panneaux,bulle-carte-pleine,relecture}-u1e.test.mjs tests/{boutons-u1d,merci-u1,rencontres-u1,ui-u1,carnet-acte1,textes-j2,frontiere}.test.mjs` |
| suite complète, à 7d3c76e | 2 300 essais, 2 294 passent, 6 échouent : 480 (coupe de tronc contournée), 481 (vraie boucle), 600 (exploration clairsemée), 602 et 603 (les deux famines du tiers lointain), 2141 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») : exactement la dette ; aucun intermittent R2 ; 1 828 s | `nice -n 19 npm test` |
| vérificateur | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée, toutes inscrites » ; « 226 fichiers, syntaxe correcte » ; 5 s | `nice -n 19 npm run verifier` |
| vérificateur de l'écran | code 0 ; Dédale graine 1 gagnée au tic 5 760, refus `{"notion":0,"autres":0}` ; « tous les seuils tiennent » ; 7 s | `nice -n 19 npm run verifier-ecran` |
| gestes du Dédale | 10 sur 10, tics 5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 210, 6 620 (médiane 6 130), refus de notion 0, directes 0, écarts à l'ombre 0 ; 88 s | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` |
| J2-38 | Le détour 10 sur 10, 10 dans le seuil, tic gagné 6 290 pour les dix (32 s) ; Premier contact 10 sur 10, 10 dans le seuil, moyenne 3 342, médiane 3 180, de 2 940 à 4 620 (28 s) ; La lampe 10 sur 10, 10 dans le seuil, moyenne 4 676, médiane 4 640, de 4 410 à 5 020 (21 s) | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10 --sortie <O>/j238-<lieu>.jsonl` |
| bancs, à 7d3c76e | Le détour 823 MINUTE=1 : 42 captures (fin 6 290) ; Le détour 1400 × 966 : 37 (fin 6 290), 19 px ; Premier contact 823 MINUTE=1 : 30 (fin 2 880, « Tu as dévoré Azur. ») ; Éveil : 18 (fin 1 360) ; La lampe : 30 (fin 4 490) ; tous : 0 coupé ni débordant, 0 chevauchement, 14 px en 823, 0 erreur de page ; relevés lus dans le rapport JSON de chaque banc | `LIEU=<lieu> [MINUTE=1] SORTIE=<O> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur <L> --hauteur <H> --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<lieu>&graine=2&automate=scripte&vitesse=0&dpr=0.5"` |
| essais neufs sans le code | 9 échecs sur 10 | § 1 |
| mutations | 23 prises sur 26 | § 3 |
| sondes jetables (non commises) | M1 (carte et flocons) ; m1 (repère après Dévorer) | `nice -n 19 node sonde-carte-cu1e.mjs` ; `nice -n 19 node sonde-azur-cu1e.mjs <journal du banc> 2` |
| J3-111 | § 6 | `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` |

Captures regardées : celles du rapport `detour-03-debut`, `detour-34-feuille-gisement`, `detour-1400-27-feuille-gisement`,
`detour-42-bulle-delie`, `contact-03-debut`, `contact-29-feuille-traiter`, `contact-30-fin`, et l'ancienne
`final/detour-28-feuille-gisement` ; les miennes `detour-33-feuille-gisement`, `detour-38-pouls`, 1400
`detour-28-feuille-gisement`, `contact-30-fin` (agrandie).

## 6. J3-111 et registre

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| J3-111 | copie `cu1e/mut` : `taches.md` d'`ui-u1` plus les lignes U1 des rapports (la ligne U1a portée à 79f6638 et la ligne U1d à 77fbac0, comme la seconde contre-épreuve d'u1d), les contre-épreuves à leur commit (f2f4511, 227d4a0, 00c8cc9, 43f0083, 272e996, 26514bd), la ligne U1e ci-dessous (218d5e0 … 5019d29), ce rapport sur un commit jetable non poussé ; `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` | code 1 : 43 « commit absent » hors U1, aucune violation U1 ; U1e en attente (contre-épreuve renvoyée) | tenu pour l'ordre ; U1e reste à contre-éprouver |

Résultat (J3-111) : code 1, `ok: false`, mais rien qui touche U1 : 43 « commit absent » (tâches anciennes dont les commits
ne sont pas dans l'histoire d'`ui-u1` depuis 63f7fb1, aucune U1 : 0 sur 43 portent U1), aucun « commit hors tâche », aucun
« essais avant le code », aucune contre-épreuve prématurée ou tardive, 0 excusée ; parmi les attentes, U1e, dont la
contre-épreuve (ce rapport, sur le commit jetable ccc86be) est « renvoyé » et qui n'a pas de tâche suivante. Les commits
e4c6b83 et 7d3c76e, après 5019d29, ne touchent que `docs/` : J3-111 ne les compte pas comme code. Même lecture que la
seconde contre-épreuve d'u1d (43 « commit absent », aucune violation U1).

Lignes de registre (J3-111, à verser par qui tient les registres, décision 126 ; je ne touche pas à `taches.md`) :

```
| tâche | U1 | U1e : étape u1e du lot U1 (décision 138 a à d) : (a) le panneau Menace du Détour dès le tic 0 (ecranDuLieu) ; (b) Premier contact : repère d'Azur dès le tic 0, ligne contact.debut, issue de 0:00 ; (c) les incompréhensions de la relecture finale ; (d) le relevé du banc compte la carte de lecture, la loupe, les cartes pleines et les textes hors de leur bouton ; banc final-2 (captures/final-2). Non fait : (e) | agent du lot U1e | 218d5e0 | 5019d29 (et e4c6b83, 7d3c76e : captures et rapport) | — | renvoyé (contre-u1e.md, M1) | au directeur : lot-u1e.md § 7 | docs/v2/j3/ui-u1/lot-u1e.md |
| contre-épreuve | U1 | U1e | agent des contre-épreuves (n'a écrit aucun commit d'U1e) | le commit « v2 : contre-épreuve, u1e » (celui de contre-u1e.md, juste après 7d3c76e, la tête d'U1e) | idem | ordre essai/code commit par commit (14 essais seuls, 8 codes) ; les six fichiers neufs 9 échecs sur 10 sur le code de 26514bd. Mutations sur une copie de 7d3c76e, une à la fois, 23 sur 26 prises : signe du reste daté, ordre épingle/cœur de la bulle repu, oubli du choix suivi (les trois à moi), menace datée ôtée ou gardée, repère ôté, issue ôtée, relevé sans carte, carte pleine, carte et loupe sans panneaux, hauteur sans échelle, :has ôté, Délié sous l'Économie, fin sans choix, « en cours » décalé, autre organisme, loupe d'avant (carteDans), contact.debut sans ancrage ; survivent le débord hors du bouton (m2), la loupe de carteDe (m3) et une variante quasi équivalente de celluleDeliee | renvoyé (M1 : la carte de lecture sur le flocon 2 en 823 × 707 ; m1 à m5) | docs/v2/j3/ui-u1/contre-u1e.md |
```

## 7. Les choix de l'auteur (§ 7 de `lot-u1e.md`), mon avis

1. 5:59 plutôt que 3:00 : d'accord ; la décision écrit « Dans 3:00, un scalpel coupera », mais à 3:00 le scalpel s'annonce
   et coupe à 6:00 (`detour.json`) ; 5:59 dit vrai et le compte ne repart pas en arrière. Au directeur, puisque le texte de
   la décision diffère.
2. Les dates par `ecranDuLieu` : d'accord ; c'est une donnée du lieu passée par la page, comme les notions ; `frontiere`
   passe, et `src/logique` n'est pas touché (125 b).
3. Pas de panneau Menace pour Azur au début : d'accord, la ligne du début et l'issue le disent.
4. « flocon » partout : d'accord, dans un lot de textes avec la refonte des comptes.
5. Délié sur la part déliée : d'accord (M16 et M20b le gardent).
6. Les effets de Curiosité et de Garde : d'accord pour un lot suivant ; hors de 138.
7. `SO_DEVOREE` jamais écrit : à trancher côté logique ; tant qu'il ne l'est pas, m1 en découle.
8. Les mots courts : d'accord ; ils tiennent une ligne en 823 et en 1400 au banc.
9. Les étiquettes de toile sous un panneau : d'accord pour un lot ; le même lot pourrait faire éviter les plaques de menace
   à la loupe (M1).
10. « ◷ × 0 » au banc : d'accord.

Rien n'est tiré de la mémoire.
