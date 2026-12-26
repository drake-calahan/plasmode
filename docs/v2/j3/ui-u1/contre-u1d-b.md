# Seconde contre-épreuve de l'étape u1d du lot U1 (chevauchements, textes, boutons ; banc final)

Tâche éprouvée : les corrections d'u1d après sa première contre-épreuve (`contre-u1d.md`, 272e996, renvoyée pour le majeur
M1 et les mineurs m1 à m6). Commits : dc5fd15 (essai seul, M1), f54498e (code, M1), 226ec2e (essais seuls, m1 et m2),
5301795 (essais seuls, m3 et m4), 77fbac0 (commentaires, m5), 5b4a7d8 (rapport, `lot-u1d.md` § 9) et 4746226 (trois
captures). Cadre : décision 70 (f) du § 0.10 (une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante),
décisions 125 à 128 du § 0.25 (dont 126 : quatre étapes, chacune auteur, contre-épreuve, correction et seconde
contre-épreuve) ; j'ai lu aussi les § 0.26 et § 0.27 (décisions 129 à 137) : aucune ne tranche m4 ni m6 ; la 129 (b) dit
que la fusion d'`ui-u1` dans j3 est une tâche du directeur, qui inscrit ce que J3-111 lit de travers (§ 5). Agent :
l'agent des contre-épreuves, qui n'a écrit aucun commit d'u1d.

Copies de travail (`git worktree add --detach`, retirées à la fin) :
- `/tmp/contre-u1d-b`, à 4746226 : copie propre (npm test, verifier, verifier-ecran, gestes du Dédale, les cinq bancs) ;
- une copie d'histoire dans le dossier de travail de la session (`cu1db/hist`) : l'essai de M1 rejoué à dc5fd15 (l'essai
  seul, sur le code d'avant), puis, à 4746226, les mutations une à la fois (script `muter.mjs` : une substitution exacte,
  refusée si le motif ne se trouve pas une fois et une seule ou si le texte muté ne se lit pas (`node --check`), le
  fichier rendu après chaque passage ; `git status --short` vide à la fin) et le registre jetable de J3-111 (§ 5).

Toutes les commandes sous `nice -n 19`, **sous charge** (4 cœurs partagés avec d'autres sessions, charge moyenne de 4 à
9) : aucune durée ci-dessous n'est une mesure du jeu. Aucun run de CI lancé ni lu (les corrections n'en citent aucun).

**Verdict : tenu.** Chaque correction est reproduite. M1 : l'essai de dc5fd15 échoue sur le code d'avant (1 sur 3), passe
sur f54498e (3 sur 3), et quatre mutations de la correction le font échouer ; le banc du Détour en 1400 × 966, rejoué à
4746226, ne relève plus aucun chevauchement (la bulle « Cœur repu » en (752, 274), au lieu de (308, 13) sur l'Objectif).
m1, m2 : les cinq mutations qui survivaient (N2, N5, O1, E1, E2) sont prises, chacune par l'essai qui la vise. m3 : 3e3813a
défait, l'essai échoue. m5 : déclaré, exact. Les refus de m4 et m6 sont justifiés : m4 demanderait une colonne de trame,
que la décision 125 (b) interdit à U1 hors du champ 14 ; m6 n'est pas dans l'ordre de priorité de 127 (a), et la première
contre-épreuve acceptait « au lot suivant ou par décision » ; l'auteur porte les deux au directeur avec une proposition.
Les cinq bancs finals, `npm test` (les six de la dette seulement), `verifier`, `verifier-ecran` et les gestes du Dédale
tiennent. Il ne reste aucun défaut bloquant ni majeur. Trois mineurs neufs (§ 4) : n1, le trait de la bulle d'Azur barre
l'étiquette « Azur » à Premier contact (effet de la correction, déclaré par l'auteur) ; n2, la ligne de registre du § 9.5
est de genre « correction », que J3-111 ne lit pas : les cinq commits des corrections y sont « hors tâche » ; n3, la graine
« 2 » du § 5 et de `captures.md` est fausse pour Le détour (déclaré, non corrigé).

## 1. Ordre des commits : l'essai précède la correction

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| ce que touchent les corrections | `git show --stat` de chaque commit de 272e996..4746226 ; `git diff --numstat 272e996 4746226 -- tests src tools` | dc5fd15 : `tests/bulle-panneaux-u1d.test.mjs` (+119) et `tests/donnees/u1d-banc-detour-1400-t1320.json` (+23) seulement ; f54498e : `src/interface/hud.js` (+15, −5) seulement ; 226ec2e : `tests/chevauchements-u1.test.mjs` (+156, −0) ; 5301795 : `tests/textes-u1d.test.mjs` (+46, −0) ; 77fbac0 : `src/jeu/principal.js` (+4) et `tools/banc/substitut.mjs` (+4, −1), commentaires ; 5b4a7d8 et 4746226 : `docs/` seulement. Aucune ligne d'essai ôtée | tenu |
| rien hors du permis | `git diff --stat 272e996 4746226 -- src/logique docs/v2/j3/taches.md docs/v2/j3/criteres.json docs/v2/j3/criteres.md docs/v2/j3/batteries/budget.md` | vide : ni `src/logique` (125 b) ni registre partagé (126) | tenu |
| M1 : l'essai seul, vu échouer sur le code d'avant | à dc5fd15 : `node --test --test-concurrency=1 tests/bulle-panneaux-u1d.test.mjs` | 1 sur 3 ; échouent l'essai 2 (« (0, 0) : la bulle (310, 17, 365 × 129) coupe objectif (12, 12, 300 × 184) », puis les décalages) et l'essai 3 (« 823 × 707 : 468 bulles sur un panneau ») : les chiffres du rapport | tenu |
| M1 : l'essai passe sur le code | à 4746226, même commande | 3 sur 3 | tenu |
| m1, m2, m3, m4 : essais seuls, code déjà là | 226ec2e et 5301795 n'ajoutent que des essais ; vus échouer sous leurs mutations (§ 2) | conforme au précédent de la décision 131 (d) (« essai seul vu échouer sous la mutation E1 »), suivi aussi par la seconde contre-épreuve d'u1a | tenu |
| U1d et voisins à la tête | `nice -n 19 node --test --test-concurrency=1 tests/bulle-panneaux-u1d.test.mjs tests/chevauchements-u1.test.mjs tests/textes-u1d.test.mjs tests/boutons-u1d.test.mjs tests/frontiere.test.mjs tests/ecran-allocations.test.mjs tests/carnet-acte2.test.mjs tests/ecran-j2.test.mjs` | 81 sur 81 (les 72 de la première contre-épreuve et les 9 neufs) | tenu |
| commits | `git log -1 --format=%B` des sept commits, deux dernières lignes non vides comparées par empreinte ; `git diff 272e996 4746226 -- . ':!*.png'` cherché pour identifiants de modèle, chemins personnels, noms d'appareils | titres « v2 : » ; les deux lignes exigées, mot pour mot, sur les sept ; rien trouvé dans le diff | tenu |
| branche | `git log` de `/home/user/plasmode-ui` (branche `ui-u1`) | tête 4746226, celle éprouvée | tenu |

## 2. Mutations (copie d'histoire à 4746226, une à la fois)

Commande après chaque mutation : `nice -n 19 node --test --test-concurrency=1 <le fichier d'essai visé>`. « Prise » : au
moins un essai échoue.

| Id | Mutation | Origine | Essai qui échoue | Verdict |
|---|---|---|---|---|
| M1-0 | le code d'avant (l'arbre de dc5fd15) | contre-u1d M1 | bulle-panneaux-u1d (2) et (3) : 468 bulles sur un panneau en 823 × 707 | prise |
| P1 | `POIDS_PANNEAU = 1` (le poids d'avant ; les écarts lointains gardés) | à moi | bulle-panneaux-u1d (3) : « 823 × 707 : 62 bulles sur un panneau, dont repu en (41, 32) : economie … » ; l'essai 2 passe | prise |
| P2 | `ECARTS_BULLE_LOIN` vide (le poids seul) | `lot-u1d.md` § 9.1 | bulle-panneaux-u1d (3) : 222 bulles (le chiffre de l'auteur) | prise |
| P3 | la condition des écarts lointains jamais vraie (`pire > POIDS_PANNEAU * 1e9`) | à moi | bulle-panneaux-u1d (3) : 222 | prise |
| P4 | l'Objectif ôté des panneaux pesés (`PLACES_BULLE[j] !== 'objectif'`) | à moi | bulle-panneaux-u1d (2) : « (0, 0) : la bulle (276, 11, 365 × 129) coupe objectif … » ; et (3) | prise |
| N2 | le pas vers l'intérieur, sur les deux axes (`o.y -=`, `o.x -=` dans `ecarter`) | contre-u1d m1 | chevauchements-u1 (6) : « 0 chiffres déplacés d'un pas » | prise |
| N2y | le pas vers l'intérieur sur l'axe vertical seulement | à moi | chevauchements-u1 (6) : « 1 chiffres déplacés d'un pas » | prise |
| N2axe | le pas sur l'autre axe (`Math.abs(dy) < Math.abs(dx)`) | à moi (direction) | chevauchements-u1 (6) : « « 138 S » de (414.7…, 118.9…) à (414.7…, 136.9…) ; vers l'extérieur de (402, 108) : (432.7…, 118.9…) » | prise |
| N5 | la puce sans place gardée (`if (false && choisie < 0 && fortes > 0) continue;`) | contre-u1d m1 | chevauchements-u1 (7) : « sans place hors de la forte, la puce se cache » | prise |
| O1 | Azur posée avant le cœur dans `prioritesDans` | contre-u1d m2 | chevauchements-u1 (8) : « l'étiquette du cœur est montrée » | prise |
| E1 | `E.cachee = false` ôté de `anneauObjectifDans` | contre-u1d m2 | chevauchements-u1 (9) : « B (scène gardée) : l'objectif revient » | prise |
| E2 | `E.cachee = false` ôté de `anneauAzurDans` | contre-u1d m2 | chevauchements-u1 (9) : « B (scène gardée) : Azur revient » | prise |
| C3 | 3e3813a défait (`git show 3e3813a -- src \| git apply -R`) | contre-u1d m3 | textes-u1d (5) : « e = 1 : un cran en mots demande 64.0 px, la feuille en donne 61 » | prise |
| H6 | `HUMEUR_BORNE = 6` dans `textes/acte1.js` | contre-u1d m4 | textes-u1d (4) et (6) : « Humeur + 2 · au plus + 6 » | prise |

14 mutations, 14 prises. Chacune de N2, N5, O1, E1, E2 ne fait échouer que l'essai qui la vise (huit sur neuf passent),
comme le dit le message de 226ec2e.

## 3. Chaque défaut de la première contre-épreuve

**M1 (majeur) : la bulle « Cœur repu » sur l'Objectif au Détour en 1400 × 966 — corrigé.**
- Reproduction rejouée à 4746226 : `LIEU=detour SORTIE=<O> nice -n 19 node tools/conteneur.mjs
  tools/banc/ui-u1-captures.mjs --largeur 1400 --hauteur 966 --attente 3000 --requete
  "mute&touch&banc&campagne=1&lieu=detour&graine=2&automate=scripte&vitesse=0&dpr=0.5"` : 37 captures, fin au tic 6 290,
  0 chevauchement (4 à 2c02f24). Aux captures 14 à 17 (tic 1 320), `bulle` (752, 274, 365 × 127), `objectif` (12, 12,
  300 × 178) : l'auteur relève (753, 278), quelques pixels d'écart que les ondes de la peau expliquent (l'essai couvre
  ± 8 px). Capture versée (`captures/corrections/detour-1400-14-bulle-repu.png`) regardée : la bulle est à droite sous le
  cœur, sur le corps, l'Objectif et l'Économie libres.
- Ce que l'essai garde (lu) : la trame du banc rejouée à la graine 1 (le journal du Scripté relevé par le banc), la
  caméra posée sur deux points relevés puis décalée de 0, ± 4, ± 8 px ; et une bulle ancrée sur chaque troisième cellule
  du disque, trois textes, en 823 × 707 et 1400 × 966, contre les onze places fixes de `PLACES_BULLE`. C'est l'attendu.
- La graine 1 : vérifiée par lecture (`ui-u1-captures.mjs` l. 151 pose `plasmode.v2.seul` à `LIEUX_ACTE_I.indexOf(LIEU)` ;
  `principal.js` l. 217 et `page.js` l. 156 en font la graine du lieu) et par un rejeu (script `graine.mjs` : le journal
  du banc donne la bulle « Cœur repu » au tic 1 310 à la graine 1, jamais avant le tic 2 000 à la graine 2), comme le dit
  le § 9.3 de `lot-u1d.md`.
- La correction est une règle de placement de l'écran, pas une règle de jeu (125 a) ; c'est celle que demandait la
  première contre-épreuve. L'auteur la porte au directeur pour qu'il l'entérine (§ 9.4, point 1) : d'accord.

**m1 (mineur) : N2 et N5 survivaient à l'essai U1-12 — corrigé (essais).** Les deux essais de 226ec2e prennent N2 et
N5, et aussi deux variantes de direction à moi (N2y, N2axe) : le pas est gardé dans son sens et sur son axe.

**m2 (mineur) : O1, E1, E2 survivaient — corrigé (essais).** O1 est pris par l'essai « Azur cède au cœur » ; E1 et E2 par
l'essai de la scène gardée, qui compare aussi `rectanglesToile` d'une scène gardée à celui d'une scène neuve.

**m3 (mineur) : 3e3813a sans essai — corrigé (essai après coup).** L'essai de 5301795 lit `STYLE` et `cransPouls`, et
échoue sous 3e3813a défait (C3) ; il passe à la tête. L'essai regarde la feuille non montée ; le panneau monté au-dessus
d'une menace peut descendre à 48 px × e (`hMin` de `cransPouls`), l'auteur le dit et le porte au directeur (§ 9.4,
point 6). Sur ma capture `lampe-26-pouls` (823 × 707), les trois lignes de chaque cran de Curiosité tiennent dans leur
cran et les rangées se touchent sans que leurs textes se couvrent : rien de plus que ce qu'il déclare.

**m4 (mineur) : `HUMEUR_BORNE` hors de la trame — refus justifié, au directeur.** La valeur de l'Humeur vient de la trame
(`vue-ecran.js` l. 350, `s.humeur`) ; la borne est une constante de la règle dans `src/jeu/campagne.js` (l. 103), que
l'interface ne peut pas importer. La porter dans la trame change `trame-format.js`, donc `src/logique`, ce que la décision
125 (b) réserve à `OB_GISEMENT` ; et J3-113 est le critère du lot I6 de l'acte II. Aucune des décisions 66 à 137 ne le
tranche. L'essai de 5301795 garde les deux bornes égales (H6 prise). Proposition (a) de l'auteur, § 9.4 point 3 : d'accord.

**m5 (mineur) : le coût de `modeleHud` change de série — déclaré.** `git show 77fbac0` : huit lignes de commentaire, aucun
code ; `node --check` passe sur les deux fichiers. Exact : `principal.js` l. 595-598 fait `mImage = modeleHud(...)` dans
`avantTrace`, que `lentilles.dessiner` appelle entre la scène et son tracé (l. 1169).

**m6 (mineur) : la loupe sur l'Objectif — refus justifié, au directeur.** Préexistant (écart 8 de `lot-u1d.md`) ;
l'ordre de priorité de l'audit (§ 1, M1, et § 3.6 de `audit-design.md` : menace, objectif, cœur, Azur, puces, chiffres de
lentille) ne nomme pas la loupe, et le relevé du banc ne la compte pas ; l'attendu de la première contre-épreuve admettait
« au lot suivant ou par décision ». Proposition de l'auteur (§ 9.4, point 4 : la loupe évite les panneaux fixes comme
`carteDans`, et entre dans le relevé) : d'accord.

## 4. Défauts neufs (mineurs)

- **n1. Le trait de la bulle d'Azur barre l'étiquette « Azur » (effet de M1).** Premier contact, 823 × 707, tic 860 : ma
  capture `contact-07-bulle-azur` (bulle (527, 222, 270 × 75)) et celle de l'auteur montrent le trait qui traverse
  l'étiquette bleue « Azur » ; la bulle était en (432, 152) avant la correction, parce qu'elle évite maintenant la place
  réservée de l'Économie (156 px) et non le panneau dessiné (~100 px). Le relevé du banc (rectangles) ne le voit pas, et
  127 (a) ne parle pas des traits ; l'étiquette reste lisible. Déclaré par l'auteur (§ 9.3, point 2) avec une proposition
  (compter chaque panneau à son étendue dessinée, et le trait contre les étiquettes fortes, essai d'abord sur la trame de
  Premier contact au tic 860) : d'accord, au lot suivant ou par décision. Il touche ce que lira le relecteur neuf de
  127 (c), qui lit les captures de Premier contact.
- **n2. La ligne de registre du § 9.5 n'est pas lue par J3-111.** Son genre est « correction » ; `taches.md` ne connaît que
  « tâche » et « contre-épreuve », et `lireTaches` (`tools/verif-j3.mjs` l. 276) les seules lignes de ces deux genres.
  Registre jetable (§ 5) : avec la ligne telle qu'écrite, dc5fd15, f54498e, 226ec2e, 5301795 et 77fbac0 sont « commit hors
  tâche » ; avec la ligne U1d du § 6 portée à 77fbac0 pour dernier commit (comme le § 8.7 de `lot-u1a.md` remplace sa
  ligne), aucune violation ni attente U1. Attendu : que la ligne versée à la fusion (129 b) soit la ligne « tâche » d'U1d
  avec 77fbac0 pour dernier commit (la ligne « correction » ôtée), comme ma ligne du § 6 le suppose.
- **n3. « graine 2 » est faux pour Le détour dans le § 5 de `lot-u1d.md` et dans `captures.md`.** L'auteur l'a trouvé et
  vérifié (§ 9.3, point 1), je le reproduis (§ 3, M1), mais les deux textes ne sont pas corrigés ; sa proposition (que le
  banc écrive la graine jouée) est au directeur (§ 9.4, point 5). Sans effet sur un seuil.

## 5. Ce que j'ai lancé, sous charge

| Quoi | Valeur | Commande |
|---|---|---|
| suite complète, à 4746226 | 2 272 essais, 2 266 passent, 6 échouent : 467 (coupe de tronc contournée), 468 (vraie boucle), 587 (exploration clairsemée), 589 et 590 (les deux famines du tiers lointain), 2113 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »), exactement les six de la dette ; aucun intermittent R2 ; 2 117 s, deux bancs tournant en même temps | `nice -n 19 npm test` |
| vérificateur | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée, toutes inscrites » ; « 226 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| vérificateur de l'écran | code 0 ; Dédale graine 1 gagnée au tic 5 760, refus `{"notion":0,"autres":0}` ; « tous les seuils tiennent » | `nice -n 19 npm run verifier-ecran` |
| gestes du Dédale | 10 sur 10, tics 5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 210, 6 620 (médiane 6 130), refus de notion 0, commandes directes 0, écarts d'ombre 0 : les tics de la première contre-épreuve ; 94 s | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` |
| bancs finals, à 4746226 | Éveil 18 captures (fin tic 1 360), Le détour 36 (6 290), Premier contact 23 (2 880), La lampe 30 (4 490) : 14 px, 0 coupé, 0 chevauchement, 0 bouton sur le carnet, 0 erreur ; Le détour 1400 × 966 : 37 captures (6 290), 19 px, 0 coupé, **0 chevauchement**, 0 bouton sur le carnet, 0 erreur. Le Détour en 823 donne 36 captures (37 et 38 aux bancs précédents) : les pages de carnet suivent le temps d'affichage, que la charge change | `LIEU=<lieu> SORTIE=<O> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur <L> --hauteur <H> --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<lieu>&graine=2&automate=scripte&vitesse=0&dpr=0.5"`, puis `resume.mjs` sur les rapports |
| essais d'U1d et voisins | 81 sur 81 | § 1 |
| J2-38 | non rejoué : aucun commit des corrections ne touche `src/logique`, `src/jeu/partie.js` ni le Scripté (§ 1) ; l'arène ne lit pas l'écran | — |
| J3-111 | registre jetable dans la copie d'histoire (`taches.md` d'`ui-u1` plus les dix lignes U1 des rapports, les contre-épreuves à leur commit — f2f4511, 227d4a0, 00c8cc9, 43f0083, 272e996 —, la ligne U1a à 79f6638 comme l'avait fait la première contre-épreuve, et ma ligne sur un commit jetable non poussé), `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` : code 1 ; tel qu'écrit, 43 « commit absent » (tâches anciennes hors d'`ui-u1`, aucune U1) et 5 « commit hors tâche » (n2) ; la ligne U1d portée à 77fbac0 : 43 « commit absent », aucune violation ni attente U1 | registre et commit jetables défaits ensuite (`git reset --hard 4746226`) |
| 127 (c), relecteur neuf | non vérifiable : j'ai lu le code et l'audit | — |

## 6. Ligne de registre (à verser par qui tient les registres, décision 126 ; je ne touche pas à `taches.md`)

```
| contre-épreuve | U1 | U1d | agent des contre-épreuves (n'a écrit aucun commit d'U1d) | le commit « v2 : seconde contre-épreuve, u1d » (celui de contre-u1d-b.md, juste après 4746226, la tête des corrections d'u1d) | idem | seconde contre-épreuve (70 f), dans des copies jetables : l'essai de M1 (dc5fd15) 1 sur 3 sur le code d'avant (468 bulles sur un panneau en 823 × 707), 3 sur 3 à f54498e ; 226ec2e et 5301795 n'ajoutent que des essais, aucune ligne ôtée. Mutations sur une copie de 4746226, une à la fois, 14 sur 14 prises : le code d'avant, P1 (poids 1 : 62 bulles), P2 (écarts lointains ôtés : 222), P3, P4 (l'Objectif non pesé) par bulle-panneaux-u1d ; N2, N2y, N2axe, N5, O1, E1, E2 par l'essai de chevauchements-u1 qui vise chacune ; 3e3813a défait (64,0 px pour 61) et HUMEUR_BORNE = 6 par textes-u1d. Bancs finals à 4746226 : 144 captures, 14 et 19 px, 0 coupé, 0 bouton sur le carnet, 0 chevauchement, Détour 1400 compris (bulle Cœur repu en (752, 274)). npm test 2 272, les six de la dette ; verifier et verifier-ecran code 0 ; Dédale 10 sur 10 par gestes ; verif-j3 --taches (base 63f7fb1, lignes U1 ajoutées) : avec la ligne « correction » du § 9.5, cinq commits hors tâche (n2) ; avec la ligne U1d à 77fbac0, aucune violation ni attente U1 | tenu (m4 et m6 au directeur, refus justifiés ; n1 trait de la bulle d'Azur sur l'étiquette « Azur », n2 ligne de registre « correction » à verser comme ligne « tâche » U1d jusqu'à 77fbac0, n3 « graine 2 » du § 5 et de captures.md, mineurs) | docs/v2/j3/ui-u1/contre-u1d-b.md |
```

Les dix lignes U1 qu'il faut verser avec elle, et la ligne U1d à porter à 77fbac0, sont au § 5 et au § 4 (n2).

## 7. Les points de l'auteur au directeur (§ 9.4 de `lot-u1d.md`), mon avis

1. La règle de placement de M1 (poids 10⁶ d'un panneau, écarts lointains de 160 à 520 px × e) : à entériner ; elle
   tient le seuil sur les cinq bancs et sur les 2 931 ancres de l'essai par format.
2. Les panneaux comptés à leur place réservée : c'est n1 ; la proposition de l'auteur est la bonne voie, essai d'abord.
3. m4 : proposition (a), d'accord.
4. m6 : d'accord.
5. La graine du banc : d'accord ; c'est n3.
6. Les crans montés : d'accord pour l'essai sur la feuille montée ; sur ma capture, rien ne déborde encore.

Rien n'est tiré de la mémoire.
