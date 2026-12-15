# Seconde contre-épreuve de l'étape u1e du lot U1 (décision 138 a à d, après corrections)

Tâche éprouvée : les corrections d'u1e après sa première contre-épreuve (`contre-u1e.md`, 076241e, renvoyée pour le majeur
M1 et les mineurs m1 à m5). Commits : 56a20ee (essai seul, M1), 2312b81 (essai de M1 corrigé avant son code), 36d2265
(code, M1), 8b7f56a (essai seul, m3), 7d7e846 (essai seul, m1), f2f8744 (code, m1), a980ec5 (essai seul, m2), a697c26
(code, m2), a327d10 (commentaires, m5), 934e45f (rapport, `lot-u1e.md` § 8, et quatre captures). Cadre : décision 70 (f)
du § 0.10 (une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante), décisions 125 à 128 du § 0.25 (dont
126 : chaque étape a sa seconde contre-épreuve ; 127 : ce qui dit qu'U1 est réussi), décision 138 du § 0.28. J'ai lu aussi
le § 0.29 (décisions 139 à 142) : aucune ne tranche un point des corrections ; la 142 dit que la fusion d'`ui-u1` dans j3
se fait dès que U1e est tenu et que v2 l'a reçue. L'auteur ne refuse aucun défaut ; il porte quatre points au directeur
(§ 8.4 a à d de `lot-u1e.md`), dont mon avis est au § 6. Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit
d'u1e.

Copies de travail (`git worktree add --detach`, retirées à la fin) :
- `/tmp/contre-u1e-b`, à 934e45f : copie propre (npm test, verifier, les trois bancs des corrections, sondes jetables) ;
- une copie d'histoire dans le dossier de travail de la session (`cu1eb/hist`) : les essais rejoués à 56a20ee, 2312b81,
  36d2265, 7d7e846 et f2f8744 ; puis, à 934e45f, 21 mutations une à la fois (script `muter.mjs` : une substitution exacte,
  refusée si le motif ne se trouve pas une fois et une seule ou si le fichier muté ne se lit pas (`node --check`), le
  fichier rendu après chaque passage ; `git status --short` vide à la fin) ; puis le registre jetable de J3-111 (§ 5).

Toutes les commandes sous `nice -n 19`, **sous charge** (4 cœurs partagés ; charge moyenne de 1,4 à 8,4 pendant le
travail) : aucune durée ci-dessous n'est une mesure du jeu. Aucun run de CI lancé ni lu (les corrections n'en citent
aucun).

**Verdict : tenu.** Chaque correction est reproduite. M1 : l'essai de 56a20ee échoue sur le code d'avant (« 250 fautes,
dont 0 en 1400 × 966 » : le centre du flocon 2 (555, 236) dans la carte (481, 223), la loupe (393, 199) sur la menace
(479, 171)), passe à 36d2265 (2 sur 2) ; huit mutations de la correction le font échouer ; le banc du Détour en 823 × 707,
rejoué à 934e45f, pose la carte en (273, 215), à 17 px du flocon 1 lu (les flocons 0, 2, 3 à 93, 43 et 115 px), sans
autre flocon dessous, et la loupe hors du scalpel ; 0 chevauchement. m1 : l'essai de 7d7e846 échoue sans `repereAzur`
(1 sur 2), passe à f2f8744 ; sur ma capture de fin de Premier contact, plus de repère « Azur » sous le voile. m2 : M15
(`if (false)` dans `RELEVE`) et trois variantes de `debordeBouton` sont prises. m3 : M22 est prise par deux essais. m4 : la
ligne du § 8.5 se lit par `lireTaches` et J3-111 ne relève aucune violation U1. m5 : les commentaires disent « ▶ Jouer » et
« ◷ × 0 ». `npm test` (les six de la dette seulement) et `verifier` tiennent ; les bancs des corrections aussi. Il ne reste
aucun défaut bloquant ni majeur. Trois mineurs neufs (§ 4) : n1, la loupe envoyée loin du doigt (312 px) se pose contre
le flocon objectif et mord son étiquette « Objectif · flocon riche » ; n2, quatre mutations survivent dans des parties
neuves (la loupe qui évite les autres flocons, le repli de `carteDans` vers `carteDe` avec les flocons, et deux lignes de
`principal.js`, que seul le banc voit) ; n3, ma ligne de registre et celle d'U1e sont à verser ensemble (§ 5).

## 1. Ordre des commits : l'essai précède la correction

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| ce que touche chaque commit | `git show --stat --format= <c>` pour chaque commit de 076241e..934e45f | 56a20ee, 2312b81, 8b7f56a, 7d7e846, a980ec5 : `tests/` seulement (`carte-flocon-u1e` neuf, +140 ; +4 −1 ; `carte-panneaux-u1e` +53 ; `azur-repere-u1e` neuf, +83 ; `banc-chevauchements-u1e` +25) ; 36d2265 : `src/interface/hud.js` (+123 −38 avec `principal.js`) et `src/jeu/principal.js` ; f2f8744 : `vue-ecran.js` (+14) et `principal.js` ; a697c26 : `tools/banc/ui-u1-captures.mjs` (+8 −1) ; a327d10 : commentaires de `hud.js` et `textes/acte1.js` ; 934e45f : `docs/` seulement. Chaque code suit l'essai qui le vise. Aucune ligne d'essai ôtée hors la refonte de 2312b81 | tenu |
| rien hors du permis | `git diff --stat 076241e 934e45f -- src/logique docs/v2/j3/taches.md docs/v2/j3/criteres.json docs/v2/j3/criteres.md docs/v2/j3/batteries/budget.md` | vide : ni `src/logique` (125 b) ni registre partagé (126) | tenu |
| M1 : l'essai seul, vu échouer sur le code d'avant | à 56a20ee : `node --test --test-concurrency=1 tests/carte-flocon-u1e.test.mjs` | 1 sur 2 ; « 250 fautes, dont 0 en 1400 × 966 », dont « 823 (0, 0) gardee : le centre du flocon 2 (555, 236) dans la carte (481, 223) » et « la loupe (393, 199) sur la menace (479, 171) » : les chiffres du rapport | tenu |
| M1 : l'essai refondu avant son code | `git show 2312b81` ; à 2312b81, même commande | le doigt couvert se mesure au disque de la loupe (`loupeCoupe`) et non à son carré ; la forme d'avant est citée dans l'essai ; 1 sur 2, 250 fautes sur le code d'avant. Voir § 6 (d) : la forme d'avant tient aussi à la tête | tenu |
| M1 : l'essai passe sur le code | à 36d2265, même commande | 2 sur 2 | tenu |
| m1 : l'essai seul, vu échouer | à 7d7e846 : `node --test --test-concurrency=1 tests/azur-repere-u1e.test.mjs` | 1 sur 2 (« repereAzur(vue, suivi, depart) exporté par vue-ecran.js ») ; le premier essai fixe la vraie partie : Azur vue au tic 844, dévorée au tic 3 240, ligne vide, choix `devoree`, et le départ passé tel quel pose le repère | tenu |
| m1 : l'essai passe sur le code | à f2f8744, même commande | 2 sur 2 | tenu |
| m2, m3 : essais seuls | a980ec5 échoue sans `debordeBouton` (rapport : 2 sur 3) ; 8b7f56a n'ajoute qu'un essai, le code était juste ; tous deux vus échouer sous leurs mutations (§ 2 : Y11 = M22, Y16 = M15) | conforme au précédent de la décision 131 (d), suivi par les secondes contre-épreuves d'u1a et d'u1d | tenu |
| commits | `git log --format=%B` des dix commits, deux dernières lignes non vides comparées par empreinte ; titres ; `git diff 076241e 934e45f -- . ':!*.png'` cherché pour identifiants de modèle, chemins personnels, noms d'appareils | dix titres « v2 : … » ; les deux lignes exigées, mot pour mot, sur les dix ; rien trouvé dans le diff | tenu |
| branche | `git log` de `/home/user/plasmode-ui` (branche `ui-u1`) | tête 934e45f, celle éprouvée | tenu |

## 2. Mutations (copie d'histoire à 934e45f, une à la fois)

Commande après chaque mutation : `nice -n 19 node --test --test-concurrency=1` sur `carte-flocon-u1e`,
`carte-panneaux-u1e`, `azur-repere-u1e`, `contact-debut-u1e` et `banc-chevauchements-u1e` (18 essais) ; pour Y20 et Y21
(`principal.js`), ces cinq plus `ui-u1`, `chevauchements-u1`, `ecran-allocations`, `frontiere`, `page-j2` et `ecran-j2`
(118 essais). « Prise » : au moins un essai échoue.

| Id | Mutation | Origine | Essai qui échoue | Verdict |
|---|---|---|---|---|
| Y1 | la carte ne compte pas les flocons (`if (false) a += coutFlocons(…)`) | MA de l'auteur | carte-flocon-u1e (1) | prise |
| Y2 | la loupe ne compte pas les menaces | MB de l'auteur | carte-flocon-u1e (1) | prise |
| Y3 | `POIDS_FLOCON = 0` (un autre centre de flocon dans la carte ne coûte rien) | à moi | aucun | survit, quasi équivalente : un centre dans la carte est à 0 px d'elle, et le terme « le flocon lu le plus proche » (`POIDS_PROCHE`) la chasse déjà, le doigt étant hors de la carte |
| Y4 | `POIDS_PROCHE = 0` (le flocon lu sans attrait) | à moi | carte-flocon-u1e (1) | prise |
| Y5 | le flocon lu jamais reconnu (`floconLu` rend −1) | ME de l'auteur | carte-flocon-u1e (1) | prise |
| Y6 | sans les places contre le doigt (`mf = m`) | MD de l'auteur | carte-flocon-u1e (1) | prise |
| Y7 | la loupe ne compte pas les autres flocons sous elle (`POIDS_FLOCON_LOUPE` jamais ajouté) | à moi | aucun | **survit** (n2) : sur la trame de l'essai, la loupe reste en (509, 419) sous la mutation (sonde) |
| Y8 | `modeleHud` sans sortie : `carteDe` sans les flocons | à moi | carte-flocon-u1e (1) | prise |
| Y9 | `lectureGardee` : `carteDans` sans les flocons | à moi | carte-flocon-u1e (1) | prise |
| Y10 | le repli de `carteDans` vers `carteDe` (doigt hors de la maille, ou caméra d'une autre largeur) sans les flocons | à moi | aucun | **survit** (n2) |
| Y11 | M22 de la première contre-épreuve : dans `carteDe`, la loupe au-dessus du doigt (`LOUPE_PLACE` non lu) | contre-u1e m3 | carte-flocon-u1e (1) et carte-panneaux-u1e (1) | prise |
| Y12 | l'élagage des loupes chères ôté (`if (aL >= best) continue`) | à moi | aucun | survit, équivalente (un élagage ne change pas le meilleur) |
| Y13 | `repereAzur` sans la ligne « vue, puis ligne vide » | MG de l'auteur | azur-repere-u1e (1) | prise |
| Y14 | `repereAzur` sans le test du choix (`devoree`, `aucune`) | à moi | aucun | survit, quasi équivalente : `suivreAzur` ne pose `aucune` que si `s.org >= 0`, et sur la vraie partie la ligne d'Azur est vide une fois dévorée, si bien que la ligne suivante rend `null` aussi |
| Y15 | `repereAzur` rend toujours le départ (la forme d'avant) | MF de l'auteur | azur-repere-u1e (1) | prise |
| Y16 | M15 de la première contre-épreuve : `if (false)` dans `RELEVE` | contre-u1e m2 | banc-chevauchements-u1e (1) | prise |
| Y17 | `debordeBouton` toujours faux | MH de l'auteur | banc-chevauchements-u1e (1) | prise |
| Y18 | `debordeBouton` ne regarde que le côté droit | à moi | banc-chevauchements-u1e (1) | prise |
| Y19 | `debordeBouton` sans la tolérance d'un px | à moi | banc-chevauchements-u1e (1) | prise |
| Y20 | `principal.js` : les flocons de la scène non passés au HUD (`entreeHud.flocons = …` ôté) | à moi | aucun (118 sur 118) | **survit** (n2) : seul le banc le verrait, et à l'œil |
| Y21 | `principal.js` : le départ d'Azur passé tel quel (la forme d'avant f2f8744) | à moi | aucun (118 sur 118) | **survit** (n2) : idem |

21 mutations : 14 prises, dont celles de l'auteur que j'ai rejouées (MA, MB, MD, ME, MF, MG, MH ; MC, la première loupe
seule, ne l'est pas) et M15 et M22 de la première contre-épreuve (MI et M22 de l'auteur) ; 3 quasi équivalentes ou équivalentes
(Y3, Y12, Y14) ; 4 survivent (Y7, Y10, Y20, Y21 : n2).

## 3. Chaque défaut de la première contre-épreuve

**M1 (majeur) : la carte de lecture sur le flocon 2 en 823 × 707 — corrigé.**
- Reproduction rejouée à 934e45f : `LIEU=detour SORTIE=<O> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs
  --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=detour&graine=2&automate=scripte&vitesse=0&dpr=0.5"` :
  37 captures, fin au tic 6 290, 0 chevauchement, 0 coupé, 14 px, 0 erreur. Capture `detour-28-feuille-gisement` (tic
  3 160, doigt sur le flocon 1 en (288,5 ; 198,7)) : relevé `carte` (273, 215, 240 × 104), `loupe-lecture` (429, 339,
  160 × 160), c'est-à-dire la loupe centrée en (509, 419). Regardée : la carte « Flocon moyen, tenu : 668 S restent » est
  juste sous le flocon 1, aucun autre flocon dessous ; ni elle ni la loupe sur la plaque « ✂ Scalpel 0:43 ».
- Sonde jetable (`sonde-carte-b.mjs`, la trame et la caméra de `tests/donnees/u1e-banc-detour-823-t3160.json`, le modèle
  comme `principal.js`) : carte (273, 215) ; flocon 1 à **17 px**, flocons 0, 2, 3 à 93, 43 et 115 px ; loupe (509, 419)
  à 312 px du doigt, à 105 px du centre du flocon 3 (l'objectif). En 1400 × 966 : carte (204, 347), flocon 1 à 111 px,
  le plus proche ; loupe (532, 167) à 104 px du doigt. Mon banc du Détour en 1400 × 966 (36 captures, fin 6 290, 19 px,
  0 chevauchement, 0 coupé, 0 erreur) relève la même carte (204, 347) et la loupe en (452, 87), soit centrée en (532, 167).
  Ce sont les chiffres du rapport (§ 8.1 et § 8.3 de `lot-u1e.md` ; il écrit 42 px pour le flocon 2, l'arrondi près).
- Ce que l'essai garde (lu) : la trame du banc, la caméra décalée de 0, ± 4 et ± 8 px, les deux chemins (`carteDans` et
  `carteDe`), en 823 et en 1400 : aucun autre centre de flocon dans la carte, le flocon lu le plus proche d'elle, ni carte
  ni loupe sur une zone de menace ou un panneau, la carte hors du doigt et de sa loupe. C'est l'attendu de la première
  contre-épreuve, sauf « adjacente à la loupe » : l'auteur a pris l'autre branche (la carte contre le flocon lu), et la
  loupe s'en va (n1 et § 6 a).
- La loupe loin du doigt est-elle évitable ? Ma propre recherche exhaustive (dans la sonde : loupes au pas de 4 px à
  230 px du doigt au plus, cartes au pas de 4 px) : 654 places de loupe libres de panneau, de menace et d'autre flocon,
  26 places de carte qui tiennent l'essai, et **aucune paire** où la carte ne coupe pas le carré de la loupe. Je retrouve
  la conclusion de l'auteur (§ 8.4 a).

**m1 (mineur) : le repère « Azur » après Dévorer — corrigé.** Ma capture `contact-30-fin` (banc de Premier contact
823 × 707, MINUTE=1, rejoué à 934e45f : 30 captures, fin au tic 2 880 « Tu as dévoré Azur. », 0 chevauchement, 0 coupé,
14 px, 0 erreur) : sous le voile de la carte de fin, plus d'anneau bleu ni d'étiquette « Azur » (l'anneau gris pointillé
qui reste est le mur de pierre du lieu). `contact-03-debut` : le repère « Azur » est là au tic 0 (138 b). Sonde jetable
(`sonde-azur-b.mjs`, la partie de `j2-contact-g2.json` rejouée trame par trame, 3 241 trames) : `repereAzur` rend `null`
au tic 3 240 (choix `devoree`, état −1). Le cas d'Azur vue puis cachée de nouveau, vivante, n'arrive jamais sur cette
partie (0 trame) : le point (b) du § 8.4 ne change rien à ce qu'on voit ici (§ 6 b).

**m2 (mineur) : M15 survivait — corrigé.** Y16 (M15) est prise par l'essai de a980ec5, qui lit que la condition du
débord passe par `debordeBouton` ; Y17, Y18, Y19 (la fonction rendue fausse, un seul côté, sans tolérance) le sont aussi.
`RELEVE` embarque la source de la fonction (`debordeBouton.toString()`) : ce que Node essaie est ce que la page exécute.

**m3 (mineur) : M22 survivait — corrigé.** Y11 (M22) est prise par deux essais, celui de 8b7f56a (`carte-panneaux-u1e`) et
celui de M1 (`carte-flocon-u1e`, chemin « sans »).

**m4 (mineur) : la ligne de registre hors table — corrigé.** `lireTaches` (`tools/verif-j3.mjs`) sur `lot-u1e.md` à
934e45f rend une ligne : `tâche U1 U1e`, agent « agent du lot U1e », premier 218d5e0, dernier a327d10. J3-111 sur le
registre jetable : § 5.

**m5 (mineur) : commentaires d'avant — corrigé.** `git show a327d10` : commentaires seuls. Au-dessus de `VITESSE_U1`,
« le bouton Pause dit « ▶ Jouer », SIGNES_BOUTONS.reprendre ; il disait « Reprendre » avant ffb969f » : exact
(`git show ffb969f` remplace `['▶', 'Reprendre']` par `['▶', 'Jouer']`). Au-dessus de `SIGNES_BOUTONS`, « l'horloge ◷ et
sa vitesse (« × 1 », « × 0 » …) » : exact (`vitesse: gele(['◷', ''])`, `VITESSE_NULLE = '× 0'` dans `textes/eveil.js`).

## 4. Défauts neufs (mineurs)

- **n1. La loupe, envoyée à 312 px du doigt, se pose contre le flocon objectif et mord son étiquette.** En 823 × 707 au
  tic 3 160, la loupe est centrée en (509, 419), à 105 px du centre du flocon 3 et contre son anneau d'objectif ; son
  disque couvre le bout droit de l'étiquette « Objectif · flocon riche » (sonde : 321 px² du rectangle de la scène, x de
  473 à 519, y de 490 à 499 ; sur ma capture `detour-28-feuille-gisement`, le pointillé passe sur la fin de « riche »).
  Aucun trait ne relie la loupe au doigt : on peut lire qu'elle grossit le flocon objectif. Le relevé du banc ne compte
  pas les étiquettes de la toile (Choix 9 de `lot-u1e.md`), d'où 0 chevauchement. La distance est déclarée (§ 8.4 a) ;
  l'étiquette couverte ne l'est pas. Ce n'est pas un point de 138 (c), qui nomme la carte, et la carte est juste ; c'est
  ce que lira le second relecteur de 138 (e). Attendu : avec la décision du directeur sur le § 8.4 (a), le trait de la
  loupe au doigt, et la loupe qui compte les étiquettes fortes de la toile (l'objectif d'abord), dans le lot du Choix 9 ;
  essai sur la même trame.
- **n2. Quatre mutations survivent dans des parties neuves.** Y7 : `POIDS_FLOCON_LOUPE` ne change rien sur la trame de
  l'essai (la loupe reste en (509, 419) sans lui) ; aucun essai ne pose une loupe dont la seule place libre serait sur un
  autre flocon. Y10 : le repli de `carteDans` vers `carteDe` (doigt hors de la maille, ou caméra d'une autre largeur) passe
  les flocons, mais aucun essai ne prend ce chemin avec eux. Y20 et Y21 : les deux lignes de `principal.js` (les flocons
  de la scène au HUD ; `repereAzur` au lieu du départ) ne sont vues par aucun essai sous Node, et le relevé du banc ne
  compte ni les flocons ni le repère : une régression ne se verrait qu'à l'œil sur les captures. Attendu : un essai par
  chemin (une trame où la meilleure loupe tombe sur un flocon ; le doigt hors de la maille avec des flocons), et pour
  `principal.js` soit une lecture du source comme `frontiere`, soit le relevé du banc étendu (centres des flocons sous la
  carte, repère d'Azur après la fin), ou l'écart dit.
- **n3. Les lignes de registre à verser ensemble.** La ligne U1e du § 8.5 de `lot-u1e.md` dit « à contre-éprouver » ; ma
  ligne (§ 7) dit « tenu ». J3-111 ne lit que la ligne « contre-épreuve » pour juger la tâche, mais le registre versé à la
  fusion (129 b) devrait porter, pour U1e, la ligne « tâche » du § 8.5 (dernier commit a327d10) et les deux lignes
  « contre-épreuve » (`contre-u1e.md`, renvoyé ; celle-ci, tenu), comme pour U1a et U1d.

Non retenu comme défaut : Premier contact rend 30 captures (29 à l'auteur), Le détour en 823 × 707 37 (36 à l'auteur) et
en 1400 × 966 36 (35) ; les pages de carnet suivent le temps d'affichage, que la charge change (même remarque aux
contre-épreuves d'u1d et d'u1e).

## 5. Ce que j'ai lancé, sous charge

| Quoi | Valeur | Commande |
|---|---|---|
| suite complète, à 934e45f | 2 306 essais, 2 300 passent, 6 échouent : 486 (coupe de tronc contournée), 487 (vraie boucle), 606 (exploration clairsemée), 608 et 609 (les deux famines du tiers lointain), 2147 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »), exactement les six de la dette ; aucun intermittent R2 ; 1 928 s, un banc et les mutations tournant en même temps | `nice -n 19 npm test` |
| vérificateur | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée, toutes inscrites » ; « 226 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| bancs, à 934e45f | Le détour 823 × 707 : 37 captures (fin 6 290), carte (273, 215), loupe (429, 339) ; Le détour 1400 × 966 : 36 (fin 6 290), 19 px, carte (204, 347), loupe (452, 87) ; Premier contact 823 × 707 MINUTE=1 : 30 (fin 2 880, « Tu as dévoré Azur. ») ; tous : 0 coupé ni débordant, 0 chevauchement, 14 px en 823, 0 erreur de page ; relevés lus dans le rapport JSON de chaque banc | `LIEU=<lieu> [MINUTE=1] SORTIE=<O> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur <L> --hauteur <H> --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<lieu>&graine=2&automate=scripte&vitesse=0&dpr=0.5"` |
| essais des corrections, rejoués dans l'ordre | § 1 | `node --test --test-concurrency=1 <fichier>` à 56a20ee, 2312b81, 36d2265, 7d7e846, f2f8744 |
| mutations | 21 : 14 prises, 3 (quasi) équivalentes, 4 survivent | § 2 |
| coût du placement | `modeleHud` sans sortie sur la trame du banc, 400 appels, trois fois : 823 × 707, 1,230 / 0,809 / 0,924 ms avec les flocons contre 0,142 / 0,153 / 0,125 sans ; 1400 × 966, 0,059 / 0,044 / 0,044 contre 0,038 / 0,026 / 0,026. Même ordre que le § 8.4 (c) de l'auteur (0,852 contre 0,113 ; 0,039 contre 0,020) | sonde jetable (`sonde-carte-b.mjs … cout`) |
| sondes jetables (non commises) | M1 : carte, loupe, flocons et étiquettes sur la trame du banc, recherche exhaustive (§ 3), coût ; m1 : la partie de Premier contact trame par trame | `nice -n 19 node sonde-carte-b.mjs <copie> 823 823 [brute\|cout]` ; `nice -n 19 node sonde-azur-b.mjs <copie>` |
| J2-38, verifier-ecran, gestes du Dédale | non rejoués : aucun commit des corrections ne touche `src/logique`, `src/jeu/partie.js` ni le Scripté (§ 1) ; `principal.js` ne change que les entrées de la scène et du HUD ; la première contre-épreuve les a tenus à 7d3c76e | — |
| J3-111 | registre jetable dans la copie d'histoire : `taches.md` d'`ui-u1` plus 13 lignes U1 des rapports (U1a, `lot-u1a.md` l. 252, portée à 79f6638 et U1d, `lot-u1d.md` l. 149, à 77fbac0, comme aux contre-épreuves précédentes ; U1b, U1c ; U1e du § 8.5 de `lot-u1e.md`), les contre-épreuves à leur commit (f2f4511, 227d4a0, 00c8cc9, 43f0083, 272e996, 26514bd, 076241e) et ma ligne sur un commit jetable non poussé | `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` ; voir ci-dessous |

Résultat de J3-111 (registre jetable, ma ligne sur le commit jetable b3e7652, défait ensuite par `git reset --hard
934e45f`) : code 1, `ok: false`, mais rien qui touche U1 : 43 « commit absent » (tâches anciennes dont les commits ne sont
pas dans l'histoire d'`ui-u1` depuis 63f7fb1 ; 0 sur 43 portent U1), aucun « commit hors tâche », aucun « essais avant le
code », aucune contre-épreuve prématurée ou tardive, 0 excusée ; 44 attentes, aucune U1. Ma ligne ôtée, même commande :
43 « commit absent » et U1e en attente (sa seule contre-épreuve est « renvoyé ») : c'est elle qui lève l'attente. Même
lecture que les contre-épreuves d'u1d et d'u1e (43 « commit absent », aucune violation U1).

## 6. Les points de l'auteur au directeur (§ 8.4 de `lot-u1e.md`), mon avis

- **(a) La loupe loin du doigt en 823 × 707.** Je reproduis la contrainte : aucune paire propre à 230 px du doigt au plus
  (654 loupes libres, 26 cartes justes, aucune compatible). La carte, l'objet de 138 (c), est juste. D'accord pour garder,
  avec n1 : le trait de la loupe au doigt et la loupe hors des étiquettes fortes de la toile, au lot du Choix 9.
- **(b) Le repère d'Azur vivante cachée de nouveau.** Le texte de 138 (b) (« dans la pénombre si elle n'est pas révélée :
  sa direction suffit ») soutient la lecture de l'auteur ; l'attendu de la première contre-épreuve (« une fois vue ou
  morte ») allait plus loin que le défaut constaté (le repère après Dévorer). Sur la vraie partie du Scripté, le cas
  n'arrive pas (0 trame). D'accord pour garder ; ce n'est plus un défaut de la tâche.
- **(c) Le coût du placement.** Je mesure le même ordre (§ 5) : de 0,7 à 1,1 ms de plus par carte en 823 × 707, sous
  charge, recalculé seulement quand le tic, la caméra ou le doigt changent. D'accord pour garder ; un budget d'écran est
  au directeur.
- **(d) La loupe comptée comme un disque au doigt couvert.** La refonte (2312b81) précède le code et cite sa forme d'avant.
  J'ai remis la forme d'avant (`!coupe(lo, doigt)`, le carré) à la tête : l'essai passe (2 sur 2). La refonte n'était donc
  pas nécessaire au code ; elle ne cache rien aujourd'hui. Avis : garder les deux assertions (le disque et le carré), ce
  qui ne coûte rien et ne relâche pas l'essai ; au directeur.
- La ligne de registre du § 8.5 : d'accord (n3).

## 7. Ligne de registre (à verser par qui tient les registres, décision 126 ; je ne touche pas à `taches.md`)

```
| contre-épreuve | U1 | U1e | agent des contre-épreuves (n'a écrit aucun commit d'U1e) | le commit « v2 : seconde contre-épreuve, u1e » (celui de contre-u1e-b.md, juste après 934e45f, la tête des corrections d'u1e) | idem | seconde contre-épreuve (70 f), dans des copies jetables : l'essai de M1 (56a20ee) 1 sur 2 sur le code d'avant (250 fautes : le flocon 2 dans la carte, la loupe sur la menace), 2 sur 2 à 36d2265 ; l'essai de m1 (7d7e846) 1 sur 2 sans repereAzur, 2 sur 2 à f2f8744 ; 8b7f56a et a980ec5 essais seuls. Mutations sur une copie de 934e45f, une à la fois, 21 : 14 prises (MA à MI de l'auteur, M15 et M22 de contre-u1e, POIDS_PROCHE nul, carteDe et carteDans sans flocons, debordeBouton à un côté ou sans tolérance), 3 (quasi) équivalentes (POIDS_FLOCON nul, élagage ôté, repereAzur sans le choix), 4 survivent (n2 : POIDS_FLOCON_LOUPE, repli carteDans vers carteDe, deux lignes de principal.js). Bancs à 934e45f : Détour 823 carte (273, 215) à 17 px du flocon 1, 1400 carte (204, 347), Premier contact sans repère Azur après Dévorer ; 0 chevauchement, 0 coupé, 0 erreur. npm test 2 306, les six de la dette ; verifier code 0 ; lireTaches lit la ligne U1e du § 8.5 ; verif-j3 --taches (base 63f7fb1, lignes U1 ajoutées) : aucune violation U1 | tenu (au directeur : lot-u1e.md § 8.4 a à d, mon avis au § 6 ; n1 la loupe lointaine sur l'étiquette de l'objectif, n2 quatre mutations survivantes, n3 lignes à verser ensemble, mineurs) | docs/v2/j3/ui-u1/contre-u1e-b.md |
```

Les lignes U1 à verser avec elle sont celles du § 5 (et la ligne U1e du § 8.5 de `lot-u1e.md`, n3).

Rien n'est tiré de la mémoire.
