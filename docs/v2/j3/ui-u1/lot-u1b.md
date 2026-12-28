# Lot U1b du J3 — étape u1b du lot U1 (passe d'interface : Économie, carnet, Cœur repu, légende de lentille)

Branche `ui-u1`, partie de 227d4a0 (fin d'u1a). Source : l'audit de conception (`audit-design.md`, § 1, § 3 et § 5, tâches
U1-5 à U1-8, dans l'ordre du § 5) et ses maquettes (`maquettes/detour-2-scalpel-823`, `detour-3-flux-joueur-1400`,
`detour-4-pc-milieu-1400`), dans le dossier de travail `plasmode-v2/travail/ui-u1/` du projet. Chaque tâche : l'essai sous
Node d'abord, vu échouer et commis seul, puis le code dans un autre commit, puis le banc rejoué sur des lieux nommés, ses
captures regardées et comparées à la maquette. Interface seulement : aucun fichier de `src/logique` ne change
(`git diff --stat 227d4a0..HEAD` : `src/interface/{carnet,hud,lentilles}.js`, `src/interface/textes/{acte1,eveil}.js`, des
essais, et `tools/banc/ui-u1-captures.mjs`).

## 1. Fait

| Tâche | Essai (vu échouer) | Code | Ce qui change |
|---|---|---|---|
| U1-5 | 4baf5b9 (4 sur 4) | ba9ef6c | Panneau Économie en haut à droite (`disposition(…, { u1 })` : `places.economie` 603, 8, 212 × 156 à e = 1 ; 1100, 12, 288 × 211 à e = 1,35 ; `bandeau().economie`) : le surplus par pouls en tête, 18 px gras (24 px au PC), vert `#9be8b0` en gain et `#ff9a86` en perte (« + 7 S par pouls », « − 9 S par pouls », « ± 0 S par pouls ») ; dessous l'addition sans total (« + 18 − 10 − 1 ± 0 »), « Trésor 15 / 15 S » et sa jauge or, « Appels libres : 2 » et ses jetons ; puis deux puces empilées, plus d'alternance : « ♥ Cœur repu » (or) et « ◌ 1 corps délié · −9 S par pouls » (rouge). Le panneau est ancré à droite (`style.right`) et s'élargit vers la gauche pour que rien ne soit coupé. Textes neufs dans `textes/eveil.js` (`surplusPouls`, `additionTermes`, `tresorNomme`, `appelsLibres`, `delieEtat`). Sous u1, l'addition, le trésor et l'alternance d'avant sont cachés. |
| U1-6 | 6c05649 (8 sur 39), corrigé avant le code en 6e938f9 ; fa4c3f3 (1 sur 20) ; c37838b (1 sur 21) ; 9cc4645 (1 sur 26) | aa2ba41 ; 71da966 ; 6947e81 ; e21a6b9 | Le carnet monte au-dessus de la rangée de boutons : `places.carnet` = (147, 507, 530 × 80) en 823 × 707, (430, 706, 540 × 108) en 1400 × 966, bas à `H − 2 × BOUTON − 8`, largeur `min(1,6 × rayon du disque, 530 + (e − 1) × 200/7)` ; la ligne sur une plaque `rgba(10, 9, 7, 0.78)` à coins de 10 px, 16 px (22 px au PC), italique pour le laborantin, collée au bas de sa place. `textes/acte1.js` : ligne neuve `detour.debut` (« Le flocon riche est derrière la pierre. Glisse vers lui par un côté, puis par l'autre. »), ancrée à la première trame du lieu (`carnet.js`, `{ debut: true }`) ; `detour.annonce.conseil` (« Dans 2:59, le scalpel coupera ce pont. Un second chemin autour de la pierre te garde relié. »), `detour.repu` (« Ton cœur est repu. Touche une épingle : sa feuille s'ouvre, et [Poussée] y envoie 40 S. ») et `contact.noue.conseil` (« Glisse depuis ton corps jusqu'à Azur : une Morsure. Elle tient un jeton tant que tu la gardes ; Humeur d'Azur − 2 par pouls. ») réécrites. Trois corrections venues du banc, chacune avec son essai vu échouer d'abord : le conseil de l'annonce suit le temps qui reste au scalpel (grandeur `scalpel` de `grandeursTrame`, lue par `resteMenace`, la même heure que le panneau Menace, 71da966) ; la ligne se tait sous u1 quand une feuille ou une question est ouverte (6947e81) ; une ligne sortie entre deux trames est écrite avec la dernière trame lue (e21a6b9). |
| U1-7 | db83d52 (1 sur 19) | 8ffcfce | `lentilles.js` : la flèche de faim lit aussi `CO_REPU` ; un cœur repu et affamé garde sa flèche (si la migration continue) à 50 % d'opacité et sans texte, et `etiquettesScene` saute la flèche sans texte ; sans cible, rien ; affamé seul, inchangé (« Cœur affamé → flocon »). |
| U1-8 | b023d46 (4 sur 25) | af167c4 | Légende de lentille (`hud.js`, textes dans `textes/eveil.js`, `LEGENDES_LENTILLE`) : Flux (« Lentille Flux », « Ce que portent tes veines », trois rangées « 1 256 S » ce qui reste dans un flocon ; « 3 » S par pouls dans la veine ; « + 28 S » Revenu du dernier pouls, sous le cœur) et Solidité (« Lentille Solidité », « Ce qui tombe si on coupe ici », audit L2). Elle existe si et seulement si une lentille de l'acte I est allumée (sous u1), se replie en une ligne (« Flux », « Solidité ») après `DUREE_LEGENDE` = 10 s de chaque allumage, et un toucher la rouvre (`rouvrirLegende`). Place : 1400 × 966 au coin bas droit, (1072, 611, 316 × 203) ; 823 × 707 à gauche au-dessus du carnet, (8, 349, 262 × 150), ancrée par son bas. |
| banc | 174327c (« 'economie' ») | 55c183b | `ROLES_PLACES` du banc relève aussi `economie` et `legende` : leurs chevauchements avec les boutons et le carnet sont mesurés (ils ne l'étaient pas, ce que j'ai vu en relisant le premier relevé). |

Refontes d'essais existants (forme d'avant citée dans le commit et en commentaire) : `tests/textes-j2.test.mjs` (les
grandeurs de l'essai reçoivent `scalpel: 1799` ; 13 conseils au lieu de 12 ; `'scalpel'` dans la liste blanche des
grandeurs ; les comptes `[12, 9, 7]` deviennent `[13, 10, 8]`) et `tests/carnet-acte1.test.mjs` (`scalpel: 1799` dans les
grandeurs ; `detour.debut` en tête des listes attendues ; indices d'historique décalés de un ; `sansDebut` filtre
`${lieu}.debut`). Aucun essai n'est sauté, affaibli, renommé ni retiré.

## 2. Non fait

- Le halo or de deux anneaux sur chaque épingle tant que le conseil `detour.repu` est à l'écran (audit D9, l. 124) : il est
  dans `lentilles.js`, hors des fichiers que le § 5 nomme pour U1-6 ; à reprendre avec U1-12 ou une tâche à part.
- Les bulles de première rencontre (§ 3.5) : hors d'U1-5 à U1-8.
- La priorité des étiquettes de la toile (U1-12) : sur `u1-8/detour-26-lentille-flux`, « + 28 S repu » passe sur le cercle
  du scalpel ; sur `u1-6/detour-13-feuille-epingle-repu`, la puce « Épingle » couvre la plaque « Objectif · flocon
  riche » ; sur `u1-8/contact-19-lentille-flux`, la légende (à gauche en 823, à la place que l'audit lui donne) couvre
  « 4 S » et « + 18 S repu » sur la toile.
- Les signes et mots des boutons de coin (« − », « + », « ❚❚ », « pause » au banc) : hors de ces tâches.
- Pas de capture du PC avec une lentille allumée : le banc du PC (`PC=1`) ne prend que `pc-milieu`, `pc-feuille-gisement`
  et `pc-milieu-2`. La place de la légende en 1400 × 966 n'est vérifiée que sous Node (essai U1-8 « la place de la
  légende »).

## 3. Écarts à la maquette (et pourquoi)

1. **« Premier pouls dans 0:06 »** avant le premier pouls (`u1-5/detour-03-debut`), où la maquette n'a pas de surplus
   (rien n'est encore entré). Le panneau ne reste pas vide en tête ; « dans » est le mot du décompte d'avant. Choix, § 7.
2. **La place du carnet fait 80 px de haut** (108 au PC), pas une ligne de 40 : l'audit (l. 117) borne la largeur à 530 px,
   et les conseils réécrits du § 3.8 passent sur deux lignes à 16 px (« Dans 2:51, le scalpel coupera ce pont. Un second
   chemin autour… » sur `u1-6/detour-17-carnet-4`). La plaque est collée au bas de la place : une ligne seule tombe à la
   même hauteur que dans la maquette (bas à 587 en 823, à 814 au PC).
3. **Le panneau Économie s'élargit vers la gauche** quand une puce est longue : 212 px à vide, jusqu'à 257 px avec
   « ◌ 1 corps délié · ± 0 S par pouls » (DOM relevé (558, 8, 257, 164) sur `detour-17`), 335 px au PC avec
   « −9 S par pouls » (`detour-33`). La maquette a 212 et 288 à 348 px (§ 3.2) ; l'essai U1-5 demande « rien de coupé ».
4. **« ± 0 S par pouls » dans la puce Délié** (`u1-6/detour-17-carnet-4`, tic 1 880) : la trame dit un corps délié dont
   le terme Délié du pouls vaut 0 à ce pouls (addition « + 11 − 11 ± 0 ± 0 »). La puce dit ce que dit la trame ; la
   maquette ne montre que « −9 ». Je ne change pas la règle (pas de logique dans ce lot).
5. **La ligne du tic 0 sort à la première trame lue** : sur le banc, la capture `detour-03-debut` (tic 0) n'a pas de
   ligne ; `detour-04-carnet-1` (tic 10) l'a. L'essai lit la première trame que rend `vueDuLieu` (tic 1 :
   `vueDuLieu('detour', 0)` ne rend pas de trame). Au directeur, § 7.
6. **Le conseil de l'annonce dit l'heure qui reste**, pas « 2:59 » figé : au tic 1 880, le panneau Menace dit
   « Scalpel dans 2:51 » et le carnet « Dans 2:51, le scalpel coupera ce pont… » (`u1-6/detour-17`). Choix, § 7.
7. **La légende de la Solidité n'a pas de rangées** : l'audit (L2) ne donne que « Solidité : ce qui tombe si on coupe
   ici ». Sur `u1-8/contact-20-lentille-solidite`, la toile montre des contours rouges, « tombe dans 3 pouls » et
   « Fragilité 1,00 », que la légende ne nomme pas. Choix, § 7.

## 4. Mesures

Toutes les commandes tournent sous `nice -n 19`, sous charge (deux bancs à la fois, ou un banc et une mesure, sur 4 cœurs
partagés ; charge moyenne de 2 à 7,6) : aucune durée n'est une mesure du jeu.

| Quoi | Valeur | Commande |
|---|---|---|
| places u1 (823 × 707, avec et sans Lame) | carnet (147, 507, 530, 80) ; Économie (603, 8, 212, 156) ; légende (8, 349, 262, 150) ; Lame (655, 651, 56, 56), vitesse (711, 651, 112, 56) : aucun bouton ne coupe le carnet | `node -e` sur `disposition(823, 707, { u1: true, j2 })` ; essai U1-6 « la place du carnet » (`node --test tests/ui-u1.test.mjs`) |
| places u1 (1400 × 966, avec et sans Lame) | carnet (430, 706, 540, 108) ; Économie (1100, 12, 288, 211) ; légende (1072, 611, 316, 203) ; Lame (1184, 894, 72, 72) | même commande, `disposition(1400, 966, …)` |
| plus petit texte au banc, 823 × 707 | 14 px sur toutes les captures : Le détour (31), Premier contact (17, et 25 avec `MILIEU=1500`) | `LIEU=<lieu> PC=0 SORTIE=<dossier> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<lieu>&graine=2&automate=scripte&vitesse=0&dpr=0.5"` à 55c183b |
| plus petit texte au banc, 1400 × 966 | 19 px (`detour-31` à `-33`) | même banc, `--largeur 1400 --hauteur 966`, `PC=1` |
| textes coupés (scrollWidth/scrollHeight) | 0 sur les 76 captures des quatre passages à 55c183b ; à 227d4a0, l'audit relevait « Délié : 1 » / « corps » coupé (`detour-33`) | relevé `coupes` du banc |
| chevauchements de places (objectif, menace, economie, legende, carnet, boutons…) | 0 sur les 76 captures ; à u1-5 (ba9ef6c), `carnet` et `lame` sur 40 × 40 px aux captures `contact-08` à `-12` ; 0 depuis aa2ba41 | relevé `chevauchements` du banc |
| taille du carnet au banc (DOM) | 16 px, (147, 507, 530, 80) en 823 ; 22 px, (430, 706, 540, 108) au PC | relevé `places` du banc |
| Économie au banc (DOM, 823) | de (574, 8, 241, 82) au tic 0 à (558, 8, 257, 164) avec deux puces ; au PC (1053, 12, 335, 210) | relevé `places` du banc |
| légende au banc (DOM, 823) | Flux (8, 338, 262, 161), Solidité (8, 443, 262, 56) : même bas, 499 = haut du carnet − 8 | relevé `places` du banc (`detour-26`, `-27`, `contact-19`, `-20`) |
| heure du conseil contre heure de la Menace | tic 1 880 : 2:51 et 2:51 ; 1 900 : 2:49 et 2:49 ; 1 920 : 2:47 et 2:47 (premier passage) ; avant e21a6b9 : « 3:00 » contre 2:51 au tic 1 880 | relevé `textes` du banc (`carnet-texte`, `menace-titre`) |
| contrastes (pixels des captures) | carnet `#f1ead6` sur (12, 13, 13) 16,2 : 1 (16,1 au PC ; l'audit : 16,3) ; légende texte 16,1 : 1, titre or `#ffd27a` 13,6 : 1 ; Économie 16,2 : 1 ; puce Délié `#ff9a86` sur (49, 36, 33) 7,3 : 1 (l'audit : 6,7) ; puce Cœur repu `#ffcf5a` sur (60, 53, 33) 8,3 : 1 (l'audit : 8,1) | formule de luminance relative du WCAG sur un pixel du fond lu dans `detour-17`, `detour-26`, `detour-33` (script de travail `contraste.py`, PIL) |
| allocation d'un redessin sous u1 (Éveil, 2 000 redessins, la moitié avec la lentille Flux, donc la légende) | 49,8 octets par redessin, 0 ramassage, chauffe 72,9 ; même valeur avant et après U1-8 (seuils de `tests/ecran-allocations.test.mjs` : 96 et 256) | `nice -n 19 node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64 alloc-u1.mjs 2000 --court` (copie de travail de `tests/aides/allocations-ecran.mjs` avec `disposition(823, 707, { u1: true })` et `disposer(823, 707, { u1: true })`) |
| essais d'U1 | 26 sur 26 (U1-1 à U1-8) | `node --test tests/ui-u1.test.mjs` |
| suite complète | voir § 8 | `nice -n 19 npm test` |
| vérificateur | voir § 8 | `nice -n 19 npm run verifier` |

## 5. Captures (regardées une à une)

Chemins sous `docs/v2/j3/ui-u1/captures/`. Toutes au banc à 823 × 707 sauf mention, partie du Scripté, graine 2.

- `u1-5/detour-03-debut.png` (ba9ef6c, tic 0) : en haut à droite, « Premier pouls dans 0:06 » en gras, « Trésor 0 / 15 S »
  et sa jauge vide, « Appels libres : 2 » et deux jetons ; plus d'addition en haut à gauche.
- `u1-5/detour-27-annonce-prelevement-2.png`, `u1-5/contact-08-carnet-1.png` (ba9ef6c) : le surplus en tête, l'addition
  dessous, « ♥ Cœur repu » en puce or ; sur `contact-08`, le carnet d'alors coupe le bouton Lame (40 × 40), ce que règle
  U1-6.
- `u1-5/detour-31-pc-milieu.png`, `-32-pc-feuille-gisement.png`, `-33-pc-milieu-2.png` (ba9ef6c, 1400 × 966) : « − 9 S par
  pouls » en rouge, « + 24 − 19 − 14 ± 0 », « ♥ Cœur repu » et « ◌ 1 corps délié · −9 S par pouls » empilées, rien de
  coupé ; même disposition que la maquette `detour-4-pc-milieu-1400` (sans sa bulle Délié, qui n'est pas de ce lot).
- `u1-6/detour-04-carnet-1.png` (tic 10) : « Le flocon riche est derrière la pierre. Glisse vers lui par un côté, puis
  par l'autre. » sur sa plaque sombre, deux lignes, au-dessus des boutons, sous la plaque « Objectif · flocon riche ».
- `u1-6/detour-13-feuille-epingle-repu.png` (tic 1 320) : la feuille de l'épingle ouverte, et aucune ligne de carnet
  ni dessus ni sur la toile (avant 6947e81, la ligne remontait sur la toile au-dessus de la feuille). La puce « Épingle »
  couvre la plaque de l'objectif (U1-12).
- `u1-6/detour-17-carnet-4.png` (tic 1 880) : panneau Menace « Scalpel dans 2:51 », plaque de la toile « ✂ Scalpel 2:51 »
  et carnet « Dans 2:51, le scalpel coupera ce pont. Un second chemin autour de la pierre te garde relié. » : une seule
  heure. L'Économie « ± 0 S par pouls », deux puces.
- `u1-6/contact-11-carnet-2.png` (tic 1 220) : « Glisse depuis ton corps jusqu'à Azur : une Morsure. Elle tient un jeton
  tant que tu la gardes ; Humeur d'Azur − 2 par pouls. » sur deux lignes, entre les boutons Lentille et Lame, sans les
  toucher ; « Cœur affamé → flocon » sur la toile (cœur affamé et non repu : la flèche garde son texte).
- `u1-6/detour-33-pc-milieu-2.png` (1400 × 966) : « Trois coups de scalpel. Elle referme ailleurs. » en italique 22 px sur
  sa plaque, bas à 814, au-dessus des boutons ; même place que dans la maquette `detour-4-pc-milieu-1400`. À ba9ef6c
  (`u1-5/detour-33-pc-milieu-2`), la même ligne était en bas de l'écran, entre les boutons, sans plaque.
- `u1-7/detour-12-repu.png` (tic 1 320) : « ♥ Cœur repu » en puce, le conseil `detour.repu` réécrit au carnet, aucune
  étiquette « Cœur affamé » sur la toile (à 227d4a0, `avant/detour-14-menace-scalpel` montrait les deux ensemble).
- `u1-7/detour-15-menace.png` (tic 1 800) : la capture que nomme le § 5 pour U1-7 (`detour-14` d'avant) : Cœur repu en
  puce, rien de « Cœur affamé » ; le carnet du laborantin en italique.
- `u1-8/detour-26-lentille-flux.png` (tic 3 160) : à gauche, au-dessus du carnet, « LENTILLE FLUX » en capitales or,
  « Ce que portent tes veines », les trois rangées et leurs échantillons sur plaque ; le bouton Lentille au fond or. Même
  texte et mêmes rangées que la maquette `detour-3-flux-joueur-1400` (là au coin bas droit, au PC).
- `u1-8/detour-27-lentille-solidite.png` : « LENTILLE SOLIDITÉ », « Ce qui tombe si on coupe ici », sans rangées.
- `u1-8/contact-19-lentille-flux.png`, `u1-8/contact-20-lentille-solidite.png` (Premier contact, tic 1 500, banc avec
  `MILIEU=1500`, la capture `contact-20` que nomme le § 5) : la même légende ; sur `contact-19`, elle couvre « 4 S » et
  « + 18 S repu » de la toile ; sur `contact-20`, les contours rouges, « tombe dans 3 pouls » et « Fragilité 1,00 » restent
  sans légende (écart 7).

## 6. Lignes de registre à verser (décision 126 : je ne touche pas aux registres)

Pour `docs/v2/j3/taches.md` :

```
| tâche | U1 | U1b : étape u1b du lot U1 (audit de conception, § 5, U1-5 à U1-8) : U1-5 panneau Économie en haut à droite (surplus par pouls en tête, addition sans total, Trésor, Appels libres, puces « Cœur repu » et « 1 corps délié · −9 S par pouls » empilées, rien de coupé) ; U1-6 carnet au-dessus des boutons (530 × 80 en 823, 540 × 108 en 1400, plaque, 16/22 px), ligne detour.debut à la première trame, conseils réécrits du § 3.8 (detour.annonce au temps du scalpel, detour.repu, contact.noue), ligne tue sous une feuille ouverte ; U1-7 flèche sans texte à 50 % quand le cœur est repu ; U1-8 légende de lentille (Flux, Solidité), repliée après 10 s, rouverte au toucher ; banc : Économie et légende relevées. Non fait : halo des épingles (D9), bulles (§ 3.5), priorité des étiquettes (U1-12), légende au PC sans capture | agent du lot U1b | 4baf5b9 | 55c183b (et le commit du rapport) | — | à contre-éprouver | au directeur : lot-u1b.md § 7 | docs/v2/j3/ui-u1/lot-u1b.md |
```

Pour `criteres.json` / `criteres.md` : aucun critère J3-nn n'est nommé par l'audit pour U1-5 à U1-8 ; je n'en ajoute pas.
Si le directeur en veut un : « U1-6 : le carnet ne passe jamais sous un bouton (823 × 707 et 1400 × 966, avec et sans
Lame) », commande `node --test tests/ui-u1.test.mjs`, état passe, commit aa2ba41.

## 7. Au directeur (Choix, avec proposition)

1. **La ligne du carnet se tait sous une feuille ou une question ouverte** (sous u1 seulement). L'audit (§ 3.6) dit « le
   carnet ne passe jamais … sur la toile au-dessus d'une feuille ouverte », sans dire comment. Je la tais (`modeleHud`,
   `tue`) ; le carnet continue de compter son temps, donc une ligne sortie pendant une feuille ouverte peut finir sans être
   lue. Proposition : garder le silence, et à U1-12 faire attendre la ligne (le carnet la reprend à la fermeture), essai
   d'abord.
2. **Le conseil de l'annonce suit le temps du scalpel** (« Dans 2:51 », pas « Dans 2:59 » figé), lu dans la trame comme
   le panneau Menace (`resteMenace`) : une phrase qui garde « 2:59 » pendant 6 s contredit le panneau. Proposition : garder.
3. **Les échantillons de la légende Flux sont fixes** (« 1 256 S », « 3 », « + 28 S », le texte de l'audit D4), pas les
   valeurs de la partie. Proposition : garder des échantillons fixes (une légende ne change pas) ; les faire relire par la
   conception avec les autres textes neufs.
4. **La légende de la Solidité sans rangées** : proposition, deux rangées à faire écrire par la conception, le contour
   rouge (« ce qui tombe si on coupe ici ») et « Fragilité » (mot montré à l'écran sans définition, `contact-20`).
5. **Besoins et Traces** (lentilles de l'acte II, `controle.js`) n'ont pas de légende : `LEGENDES_LENTILLE` n'a que 1 et 2,
   et u1 n'est vrai qu'à l'acte I. Proposition : les mettre avec l'étape de l'acte II déjà proposée (lot-u1a.md § 7,
   point 6).
6. **La ligne du « tic 0 »** sort à la première trame lue (tic 1 sous Node, tic 10 sur la capture du banc ; la capture du
   tic 0 n'en a pas, écart 5). Proposition : tenir « la première trame du lieu » pour le tic 0 du § 5.
7. **« Premier pouls dans 0:06 »** en tête de l'Économie avant le premier pouls (écart 1) et **« ± 0 S par pouls »** dans
   la puce Délié quand le terme vaut 0 (écart 4). Proposition : garder les deux, à relire par la conception.
8. **Le relevé du banc** compte maintenant `economie` et `legende` parmi les places (55c183b) : les rapports du banc
   d'avant 55c183b ne les comptaient pas. Proposition : garder.

## 8. Suite complète, vérificateur

| Quoi | Valeur | Commande |
|---|---|---|
| suite complète, à 55c183b | 2 236 essais, 2 230 passent, 6 échouent : les six de la dette (coupe de tronc contournée, 449 ; vraie boucle, 450 ; exploration clairsemée, 569 ; les deux famines du tiers lointain, 571 et 572 ; « trésor : à deux nutriments … base de non-régression prise à 05807ab », 2077) ; aucune allocation R2 intermittente | `nice -n 19 npm test` (1 487 s, sous charge) |
| vérificateur | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 225 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
