# Contre-épreuve de l'étape u1b du lot U1 (Économie, carnet au-dessus des boutons, Cœur repu, légende de lentille)

Tâche éprouvée : U1b, tâches U1-5 à U1-8 de l'audit de conception (`audit-design.md` § 5), sur `ui-u1`, de 227d4a0 (fin
d'u1a) à 03de479 (rapport `lot-u1b.md`). Cadre : décisions 125 à 127 (§ 0.25 du cahier du J3) et 126 (quatre étapes,
chacune auteur, contre-épreuve, correction et seconde contre-épreuve). Agent : l'agent des contre-épreuves, qui n'a écrit
aucun commit d'u1b.

Copies de travail :
- `/tmp/contre-u1b` (`git worktree add --detach`, à 03de479, retirée à la fin) : copie propre (npm test, verifier, bancs,
  essais de l'interface) ;
- dans le dossier de travail de la session (`cu1b/`) : `arb/<commit>`, l'arbre de chacun des 17 commits d'essai et de code
  (`git archive`), pour rejouer l'ordre essai / code ; `base`, l'arbre de 03de479 sans les captures, et `mut`, sa copie
  jetable refaite pour chaque mutation (script `outils/muter.mjs` : une substitution exacte, refusée si le texte muté ne se
  lit pas une fois et une seule, décision 123 d) ; `e4`, l'arbre de 55c183b muté pour la sonde du § 3 ; un registre
  jetable pour J3-111 (§ 5).

Toutes les commandes sous `nice -n 19`, **sous charge** (4 cœurs partagés avec d'autres sessions, charge moyenne de 2,5 à
10) : aucune durée ci-dessous n'est une mesure du jeu. Aucun run de CI lancé ni lu (le lot n'en cite aucun).

**Verdict : tenu.** Chaque critère porté est reproduit : l'ordre essai / code de chaque paire (17 commits rejoués un à
un), 26 essais sur 26 dans `tests/ui-u1.test.mjs`, la suite complète avec les seuls six échecs de la dette, le
vérificateur, les places sous Node au pixel près, les bancs du Détour (823 × 707 et 1400 × 966) et de Premier contact
(`MILIEU=1500`) : 59 captures, plus petit texte 14 px et 19 px, 0 texte coupé, 0 chevauchement, et la même heure au
carnet et au panneau Menace. Sur 28 mutations, 25 sont prises ; deux survivantes sont équivalentes (le comportement
observable ne change pas) et une révèle un essai manquant (m1). Aucun défaut bloquant ni majeur. Restent quatre mineurs
(m1 à m4), deux remarques de forme, et les huit Choix de l'auteur, que je reprends au § 6 avec mon avis.

## 1. Ordre des commits : chaque essai précède son code

Pour chaque commit, son arbre (`git archive <commit> src tests tools package.json`) et
`node --test tests/ui-u1.test.mjs tests/carnet-acte1.test.mjs tests/textes-j2.test.mjs tests/banc-ui-u1.test.mjs` :

| Paire | Essai (seul, tests/ uniquement) | Échecs à l'essai | Code | Échecs au code | Verdict |
|---|---|---|---|---|---|
| U1-5 | 4baf5b9 | 4 sur 37 : les quatre essais U1-5 (« bandeau().economie », « places.economie », « le panneau Économie ») | ba9ef6c | 0 sur 37 | tenu |
| U1-6 | 6c05649, corrigé en 6e938f9 avant le code | 8 sur 40, aux deux commits : les trois essais U1-6 et cinq essais refondus de `carnet-acte1` et `textes-j2` (`detour.debut` absent) | aa2ba41 | 0 sur 40 | tenu |
| U1-7 | db83d52 | 1 sur 41 (l'essai U1-7) | 8ffcfce | 0 sur 41 | tenu |
| U1-6, temps du scalpel | fa4c3f3 | 1 sur 42 | 71da966 | 0 sur 42 | tenu |
| U1-6, ligne tue sous une feuille | c37838b | 1 sur 43 | 6947e81 | 0 sur 43 | tenu |
| U1-8 | b023d46 | 4 sur 47 (« LEGENDES_LENTILLE », « places.legende », « la légende ») | af167c4 | 0 sur 47 | tenu |
| U1-6, sortie entre deux trames | 9cc4645 | 1 sur 48 | e21a6b9 | 0 sur 48 | tenu |
| banc | 174327c | 1 sur 48 (la fumée du banc : « economie ») | 55c183b | 0 sur 48 | tenu |

- `git show --stat` de chaque commit : les essais ne touchent que `tests/`, les codes que `src/interface/` et
  `tools/banc/ui-u1-captures.mjs`, le dernier (03de479) que `docs/`. `git diff --stat 227d4a0 03de479 -- src/logique
  assets src/jeu` est vide : aucune donnée de lieu, aucune règle de la logique, rien de `principal.js`.
- 6e938f9 corrige l'essai avant son code (message cité : « Les assertions ne changent pas ») : `vueDuLieu('detour', 0)`
  devient la première trame rendue (tic 1), la vue de l'annonce passe à celle de l'essai U1-4 (tic 3 601 du Scripté), et
  la place `menace`, absente sans Lame, n'est plus lue sans garde (`if (P[nom])`). Rien d'un essai déjà vert n'est
  affaibli ; la garde ne vise que `menace` (l'Économie et l'Objectif existent toujours sous u1, et l'essai U1-5 prend
  leur absence).
- Les refontes d'essais existants citent leur forme d'avant, en commentaire et dans le commit : `GRANDEURS` (+ `scalpel:
  1799`), `detour.debut` en tête des listes et indices décalés de un, `sansDebut` sur `${lieu}.debut`, 13 conseils au lieu
  de 12, `[12, 9, 7]` et `[13, 10, 8]`, `'scalpel'` dans la liste des grandeurs (`git diff 227d4a0 03de479 --
  tests/carnet-acte1.test.mjs tests/textes-j2.test.mjs`). Aucun essai sauté, retiré ni renommé.
- Commits : 18 titres « v2 : » ; chaque message finit par les deux lignes exigées ; aucun autre identifiant de modèle
  dans le diff (`git diff 227d4a0 03de479 | grep -i` sur les noms de modèles : rien). Aucun nom de personne ni
  d'appareil dans les ajouts.
- Branche : `git ls-remote origin ui-u1` rend 03de479, la tête éprouvée.

## 2. Critères portés, rejoués

| Critère | Commande | Constat | Verdict |
|---|---|---|---|
| essais d'U1 | `node --test tests/ui-u1.test.mjs` à 03de479 | 26 sur 26 ; avec `tests/lexique.test.mjs`, 34 sur 34 | tenu |
| places u1 sous Node | script de travail `places.mjs` sur `disposition(L, H, { j2, u1: true })`, avec et sans Lame | 823 × 707 : carnet (147, 507, 530, 80), Économie (603, 8, 212, 156), légende (8, 349, 262, 150), Lame (655, 651, 56, 56), temps (711, 651, 112, 56) ; 1400 × 966 : carnet (430, 706, 540, 108), Économie (1100, 12, 288, 211), légende (1072, 611, 316, 203), Lame (1184, 894, 72, 72). Le carnet ne coupe aucun bouton ni l'Objectif, la Menace, l'Économie. Mêmes chiffres que le § 4 de `lot-u1b.md` | tenu |
| U1-5 rien de coupé ; U1-6 aucun bouton sur le carnet ; tailles 125 (e) | banc rejoué à 03de479 : `LIEU=detour PC=0`, `LIEU=detour PC=1` (1400 × 966), `LIEU=contact PC=0 MILIEU=1500`, chacun `nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur … --hauteur … --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<lieu>&graine=2&automate=scripte&vitesse=0&dpr=0.5"` ; relevés comptés par mon script `releve.mjs` | Le détour 823 : 31 captures, plus petit texte 14 px, 0 coupé, 0 chevauchement ; Le détour 1400 : 3 captures, 19 px, 0, 0 ; Premier contact 823 : 25 captures, 14 px, 0, 0 ; aucune erreur de page. Économie au DOM de (574, 8, 241, 82) au tic 0 à (558, 8, 257, 164) avec deux puces ; (1053, 12, 335, 210) au PC ; légende (8, 338, 262, 161) Flux et (8, 443, 262, 56) Solidité. 59 des 76 captures de l'auteur (je n'ai pas rejoué Premier contact sans `MILIEU`) | tenu |
| U1-6 une seule heure | relevé `textes` (`carnet-texte`, `menace-titre`) des captures du Détour | tic 1 860 : « Dans 2:53, … » et « Scalpel dans 2:53 » ; tic 1 880 : 2:51 et 2:51. Les tics des captures diffèrent de ceux de l'auteur (sa 17 est au tic 1 880, la mienne au 1 860) : l'auteur le dit (limites) ; l'égalité tient à chaque capture où la ligne est montrée | tenu |
| U1-6 ligne du tic 0 | banc, `detour-04-carnet-1` (tic 10) ; essai U1-6 (tic 1) | « Le flocon riche est derrière la pierre. Glisse vers lui par un côté, puis par l'autre. » ; la capture du tic 0 n'a pas de ligne (écart 5 de l'auteur, Choix 6). Le texte est celui de l'audit (`audit-design.md` l. 51, `maquettes/textes.mjs` `conseilDebutDetour`), adopté par 125 (c) | tenu (Choix 6 au directeur) |
| U1-6 ligne tue sous une feuille | banc, `detour-13-feuille-epingle-repu` (tic 1 320), regardée | la feuille de l'épingle ouverte, aucune ligne ; la puce « Épingle » couvre la plaque « Objectif · flocon riche » (U1-12, dit par l'auteur) | tenu |
| U1-7 | `detour-11` et `-12` (tic 1 320), regardées ; essai U1-7 | « Cœur repu » en puce, aucun « Cœur affamé » sur la toile | tenu |
| U1-8 | `detour-26`, `-27`, `contact-19`, `-20`, regardées ; essais U1-8 | la légende Flux à gauche au-dessus du carnet, ses trois rangées ; Solidité sans rangées (écart 7) ; sur `contact-19`, elle couvre « 4 S », « + 18 S repu » **et en partie le cœur du joueur** (m3) | tenu (m3) |
| contrastes § 3.4 | mon script PIL (luminance du WCAG, fond pris à la médiane des pixels sombres de la plaque) sur les captures commises | carnet 15,9 : 1 (15,7 au PC), Économie 16,2 : 1, légende 15,9 : 1 et titre or 13,4 : 1, puce Délié 7,4 : 1, puce Cœur repu 8,9 : 1. L'auteur, sur un pixel : 16,2 ; 16,1 ; 16,1 ; 13,6 ; 7,3 ; 8,3. Tous au-dessus de 7 : 1 | tenu |
| allocation d'un redessin sous u1 | copie de `tests/aides/allocations-ecran.mjs` avec `{ u1: true }` dans `disposition` et `disposer` (deux remplacements), `nice -n 19 node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64 alloc-u1.mjs 2000 --court`, deux fois | 49,828 octets par redessin, 0 ramassage, chauffe 72,872, les deux fois ; les chiffres de l'auteur au millième. Seuil de l'essai du dépôt : 96. Aucun essai du dépôt ne mesure ce chemin (m4) | tenu (m4) |
| npm test | `nice -n 19 npm test` dans la copie propre | 2 236 essais, 2 230 passent, 6 échouent : 449 (coupe de tronc contournée), 450 (vraie boucle), 569 (exploration clairsemée), 571 et 572 (les deux famines du tiers lointain), 2077 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucune allocation R2 intermittente. 1 862 s, sous charge | tenu |
| vérificateur | `nice -n 19 npm run verifier` | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « 225 fichiers, syntaxe correcte » | tenu |

## 3. Mutations (copie jetable de 03de479, une à la fois)

Commande après chaque mutation : `node --test tests/ui-u1.test.mjs tests/carnet-acte1.test.mjs tests/textes-j2.test.mjs
tests/banc-ui-u1.test.mjs` (48 essais). Les trois survivantes ont été rejouées contre tous les essais qui importent
`lentilles.js` (E4 : 12 fichiers, dont `hud`, `lentilles`, `lentilles-j2`, `ecran-j2`, `ecran-allocations`) ou
`carnet.js` (O2, E2 : 7 fichiers, dont `carnet-fil`, `carnet-acte2`, `textes-eveil`) : elles survivent encore.

| | Mutation | Origine | Résultat |
|---|---|---|---|
| S1 | légende repliée si `tl.depuis − tps ≥ 10` (signe) | à moi | prise (2 : U1-8 « existe si et seulement si », DOM) |
| S2 | ton du surplus inversé (`somme < 0 ? 'gain'`) | à moi | prise (U1-5 `bandeau().economie`) |
| S3 | puce Délié « +9 S par pouls » (signe) | à moi | prise (U1-5 textes) |
| O1 | la légende placée avant le carnet u1 dans `disposition` (ordre) | à moi | prise (2 : place, DOM) |
| O2 | `derniereVue = vue` après `avancer(temps)` (ordre) | à moi | survit : **équivalente**. La ligne sortie dans `avancer` est écrite avec la trame d'avant, puis `relire()` en fin de `trame()` la réécrit avec la nouvelle si la seconde a changé ; entre deux appels publics, le texte est le même |
| O3 | `relire()` avant de poser la définition de la ligne (ordre) | à moi | prise (U1-6 « sorti entre deux trames ») |
| E1 | `tl.rouvrir` jamais remis à faux (oubli d'état) | à moi | prise |
| E2 | `couranteSeconde` non remise à −1 à la ligne suivante (oubli d'état) | à moi | survit : **équivalente** aujourd'hui. Une seule ligne suit une grandeur vivante (`grep "grandeurs: \[[^]]*scalpel" src/interface/textes/*.js` : `detour.annonce.conseil` seule), et elle sort une fois par lieu ; `couranteSeconde` part de −1 à la création du carnet. Elle cesserait de l'être avec une seconde ligne vivante |
| E3 | le trésor d'avant laissé montré sous u1 (oubli) | à moi | prise (U1-5 DOM) |
| E4 | `fleche.repu` posé à vrai mais jamais remis à faux (oubli d'état, objet repris) | à moi | **survit** : m1 |
| E5 | la légende ne voit pas un nouvel allumage (`tl.vue === 0` au lieu de `kl !== tl.vue`) | à moi | prise |
| A1 à A18 | bas du carnet à H − BOUTON − 8 ; largeur sans borne ; plaque absente du style ; `detour.debut` ancré sur un événement ; `scalpel` sans retrancher le tic ; `flecheFaim` sans `CO_REPU` ; opacité laissée à 1 ; étiquette vide gardée ; légende sans lentille ; jamais repliée ; toucher sans effet ; légende sur le carnet en 823 ; alternance gardée ; Économie à largeur fixe ; ligne tue aussi sans u1 ; texte relu à la trame seulement ; surplus au bout de l'addition | nommées par les commentaires des essais d'u1b (le cahier n'en nomme aucune pour U1-5 à U1-8) | **17 sur 17 prises** (de 1 à 4 échecs chacune). « ronde » gardé, nommée aussi, n'est pas rejouée : l'essai U1-6 compare le conseil réécrit à la lettre (`assert.equal(texteLigne(annonce, { scalpel: 1799 }), 'Dans 2:59, …')`) |

## 4. Lecture du diff, ligne à ligne

Rien n'y lit l'état logique : `carnet.js` lit le temps du scalpel au champ 26 par `observateurDe` et `resteMenace`
(`vue-ecran.js`), comme le panneau Menace ; `duree()` et `relire()` arrondissent tous deux à la seconde inférieure
(`Math.floor(… / 10)`), donc la ligne et le panneau changent de seconde au même tic. Aucune donnée de lieu ni règle de jeu ne
change ; les textes neufs sont ceux de l'audit (D4, D6, D7, D9, § 3.8, l. 51) et de `maquettes/textes.mjs`, adoptés par
125 (c), et passent le relevé du lexique (essais U1-5, U1-6, U1-8). L'ancrage `{ debut: true }` existait déjà
(`lampe.debut`, `dedale.debut`). Les règles d'écran neuves (la ligne tue sous une feuille ; le conseil qui suit le temps)
sont portées au directeur par l'auteur (Choix 1 et 2), comme le veut le § 6.2 de la partie 1.

## 5. Défauts

**m1 (mineur) : aucun essai ne garde la remise à faux de la marque « repu » de la flèche sur l'objet repris.**
- Constat : `scene()` reprend la flèche d'un appel à l'autre quand on lui passe une `sortie` (`travail(sortie)`,
  `lentilles.js` l. 56 à 63), ce que fait `dessiner()` en jeu ; l'essai U1-7 appelle `scene(…)` sans `sortie` (un objet
  neuf par appel, l. 354) et chaque `traits()` crée de nouvelles lentilles. La mutation E4 (l. 440 :
  `if ((C[b + CO_REPU] & 1) === 1) fleche.repu = true;`) survit aux 48 essais d'u1b et aux 12 fichiers qui importent
  `lentilles.js`.
- Reproduction : sonde `sonde-e4.mjs` (un cœur repu puis affamé seul, même `sortie`). À 03de479 : repu `{ repu: true,
  texte: "", l: 0 }`, puis affamé `{ repu: false, texte: "Cœur affamé → flocon", l: 168 }` : **le code est juste**. Sous
  E4 : affamé `{ repu: true, texte: "", l: 0 }` : en jeu, après un premier repu, la flèche d'un cœur affamé non repu
  resterait à 50 % et sans texte, et aucun essai ne le verrait.
- Attendu : un essai seul (même `sortie`, repu puis affamé : `repu` faux, texte « Cœur affamé », `l > 0`), vu échouer
  sous E4, comme la décision 131 (d) l'a fait pour R7 ; aucun code à changer.

**m2 (mineur) : l'Économie n'est pas une place que la toile ni les puces de premières apparitions évitent, contre ce que
dit le code.**
- Constat : `hud.js` l. 113 à 115 dit de la hauteur de l'Économie : « la place que les puces de premières apparitions
  évitent ». Mais `modeleHud` ne donne aux puces que `addition`, `alterne`, `tresor`, `objectif`, le carnet et les boutons
  (l. 1617 et 1618), et `principal.js` l. 575 ne fait éviter à la toile que `['addition', 'alterne', 'tresor', 'objectif',
  'menace']`. Sous u1, ces places d'avant (cachées) couvrent (575, 8) à (815, 128) en 823 × 707 ; l'Économie, au DOM,
  va de (558, 8) à (815, 172) : une bande de 44 px sous elle et 17 px à sa gauche ne sont évitées par rien.
- Reproduction : `node -e` sur `disposition(823, 707, { j2: true, u1: true }).places` : addition (575, 8, 240, 40),
  tresor (575, 48, 240, 40), alterne (635, 88, 180, 40), economie (603, 8, 212, 156) ; banc, `detour-18` : Économie
  (558, 8, 257, 164).
- Attendu : ou bien `economie` (et `legende`, m3) entre dans les places évitées (`F` de `modeleHud`, `BANDEAU` de
  `principal.js`), essai d'abord, ou bien le commentaire dit que ce sera U1-12. Je propose de le faire à U1-12, qui
  traite les priorités.

**m3 (mineur) : en 823 × 707, la légende couvre le cœur du joueur et ses chiffres, et elle recouvre la feuille et la
rangée de puces quand une feuille est ouverte lentille allumée.**
- Constat : la place de l'audit (D4 : « en 823 × 707, au-dessus du bouton Lentille, à gauche ») tombe sur la toile.
  Sur ma capture `contact-19-lentille-flux` (tic 1 500), la légende cache en partie le cœur du joueur, et « 4 S » et « + 18 S repu »
  pendant ses 10 s ; le cœur est troisième dans l'ordre du § 3.6 de l'audit. Par ailleurs la légende ne se tait pas sous
  une feuille : sous Node, elle recouvre la rangée de puces sur 206 × 48 px en 823 × 707 (légende (8, 349, 262, 150),
  puces (64, 451, 583, 48)), et la feuille sur 104 × 118 px et les puces sur 104 × 48 px en 1400 × 966 (légende (1072,
  611, 316, 203), feuille (80, 696, 1096, 270)). La feuille, créée après elle dans le DOM et sans `z-index`
  (`hud.js` l. 1876, 1921, 1931), la couvre : le bas de la légende disparaît. Aucune capture du banc n'a une feuille et
  une lentille à la fois, et l'essai U1-8 « sans rien couvrir » ne compare ni `feuille` ni `puces`.
- Reproduction : script de travail `places.mjs` (rectangles et recouvrements de `carnet`, `economie`, `legende` contre
  toutes les places) ; capture `contact-19` rejouée.
- Attendu : au directeur, avec U1-12 (aucun rectangle de priorité plus faible sur un plus fort, 127 a) : la légende tue,
  ou repliée, sous une feuille ouverte, comme la ligne du carnet ; et en 823 × 707 une place qui ne cache pas le cœur
  (ou le cœur évité par la caméra). L'auteur a vu le recouvrement de `contact-19` (« Non fait », § 2) ; pas celui de la
  feuille.

**m4 (mineur) : aucun essai du dépôt ne mesure l'allocation d'un redessin sous u1.**
- Constat : `tests/ecran-allocations.test.mjs` passe par `tests/aides/allocations-ecran.mjs`, qui dispose en
  `disposition(823, 707)` sans u1 (l. 74 et 82) : le chemin de l'acte I en paysage (Objectif, Menace, Économie, légende)
  n'y est pas. La mesure de l'auteur (49,8 octets) et la mienne (49,828, § 2) passent par une copie de travail.
- Attendu : au directeur : une variante u1 de l'essai d'allocation (seuils 96 et 256), essai d'abord ; le chemin existe
  depuis u1a, u1b y ajoute l'Économie et la légende.

### Remarques, sans gravité

- n1 : `carnet.js` l. 408 à 411, le commentaire de `resteScalpel` dit encore « La ligne est écrite une fois, à l'instant où
  elle entre dans la file (Choix : le texte ne suit pas le décompte pendant ses 6 s) », ce que 71da966 et e21a6b9 ont
  changé (la ligne suit le temps : `VIVANTES`, `relire()`).
- n2 : `textes/eveil.js` l. 137, la documentation de `delieEtat` (« La puce Délié : … ») est séparée de sa fonction (l. 148)
  par celle de `LEGENDES_LENTILLE`.
- Le halo des épingles (D9) n'est pas fait ; l'auteur le dit (§ 2 de `lot-u1b.md`) : le § 5 de l'audit ne met pas
  `lentilles.js` dans U1-6, mais D9 lie ce halo au texte réécrit de `detour.repu`. À reprendre avec U1-12, comme proposé.

## 6. Les Choix de l'auteur (`lot-u1b.md` § 7), avec mon avis

1. Ligne tue sous une feuille : tenu au banc (`detour-13`). Mais le conseil `detour.repu` dit « Touche une épingle : sa
   feuille s'ouvre, et [Poussée] y envoie 40 S » et se tait au moment même où la feuille s'ouvre. La proposition de
   l'auteur (la ligne attend et revient à la fermeture, à U1-12) me paraît nécessaire ; la légende devrait suivre la même
   règle (m3).
2. Conseil au temps du scalpel : tenu ; une seule heure à l'écran à chaque capture. D'accord pour garder.
3. Échantillons fixes de la légende Flux : ce sont les textes de l'audit D4 (« la veine » ; `maquettes/textes.mjs` dit
   « cette veine ») ; d'accord.
4. et 5. Légende de la Solidité sans rangées ; Besoins et Traces sans légende : questions de textes et de portée, au
   directeur ; rien à opposer.
6. « Première trame du lieu » pour le tic 0 : la partie ne rend pas de trame au tic 0 (`vueDuLieu('detour', 0)`, écart 5) ;
   la ligne sort au tic 10 au banc, une seconde après le départ. D'accord.
7. « Premier pouls dans 0:06 » et « ± 0 S par pouls » : vus aux captures (`detour-01` à `-04`, `detour-17` à `-20`) ; le
   second est ce que dit la trame (addition « + 11 − 11 ± 0 ± 0 »). À faire relire, comme proposé.
8. `economie` et `legende` relevées par le banc : tenu (174327c vu échouer, 55c183b) ; d'accord.

## 7. J3-111 et registre

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| J3-111 | `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` dans une copie jetable à 03de479 (retirée), ce rapport commis en local (commit jetable f44d0ec, non poussé), et cinq lignes ajoutées à `taches.md` sans commit : U1a (§ 8.7 de `lot-u1a.md`, dernier commit porté à 79f6638 comme le demande m4 de `contre-u1a-b.md`), `contre-u1a.md` (f2f4511), `contre-u1a-b.md` (227d4a0), U1b (§ 6 de `lot-u1b.md`, telle qu'écrite) et la ligne ci-dessous (avec f44d0ec) | code 1 pour les seules 43 violations « commit absent » de tâches anciennes dont les commits ne sont pas sur `ui-u1` (comme à `contre-u1a-b.md` § 4) ; aucune violation ni attente pour U1a ni U1b ; aucun commit de `63f7fb1..HEAD` hors tâche. La ligne U1b de `lot-u1b.md` (dernier commit 55c183b, le rapport 03de479 ne touchant que `docs/`) se verse telle quelle | tenu |

Ligne de registre (J3-111, à verser par qui tient les registres, décision 126 ; je ne touche pas à `taches.md`) :

```
| contre-épreuve | U1 | U1b | agent des contre-épreuves (n'a écrit aucun commit d'U1b) | le commit « v2 : contre-épreuve, u1b » (celui de contre-u1b.md, juste après 03de479, la tête d'U1b) | idem | ordre essai/code rejoué sur les arbres des 17 commits : U1-5 4 sur 37 à 4baf5b9, 0 à ba9ef6c ; U1-6 8 sur 40 à 6c05649 et 6e938f9, 0 à aa2ba41 ; U1-7 1 sur 41 à db83d52, 0 à 8ffcfce ; fa4c3f3, c37838b, 9cc4645 1 chacun, 0 à 71da966, 6947e81, e21a6b9 ; U1-8 4 sur 47 à b023d46, 0 à af167c4 ; banc 1 sur 48 à 174327c, 0 à 55c183b. Mutations sur une copie de 03de479, une à la fois : 25 sur 28 prises (les 17 nommées par les essais, et à moi S1 à S3, O1, O3, E1, E3, E5) ; O2 et E2 équivalentes ; E4 (fleche.repu jamais remis à faux sur l'objet repris) survit : m1. Banc rejoué (Le détour 823 et 1400, Premier contact MILIEU=1500) : 59 captures, 14 et 19 px, 0 coupé, 0 chevauchement, une seule heure au carnet et à la Menace. npm test : 2 236, les six de la dette ; verifier code 0 ; allocation sous u1 49,828 octets par redessin | tenu (m1 essai manquant de la flèche repu reprise ; m2 Économie hors des places évitées ; m3 légende sur le cœur en 823 et sous la feuille ; m4 allocation sous u1 sans essai du dépôt ; au directeur avec les Choix 1 à 8 de lot-u1b.md) | docs/v2/j3/ui-u1/contre-u1b.md |
```
