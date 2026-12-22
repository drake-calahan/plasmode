# Seconde contre-épreuve de la tâche L11-5 (lot L11, étape 5 : l'écran U1 du Noir et sa politique à l'écran)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-5 (cahier du J4, § 8 règle 3), après les
corrections de la tâche à la suite de la première contre-épreuve (docs/v2/j4/contre-l11-5.md, commit 12c749f, **non
tenu**) ; une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante (décision 70 f du J3). Copie propre :
`git worktree add --detach /tmp/contre-l11-5-b 29bf7cb` (tête de `j4` à l'ouverture, vérifiée par `git ls-remote origin
j4` : `29bf7cb9…  refs/heads/j4`). L'essai d'abord, les mutations et la sonde de la règle proposée dans une deuxième copie
(`/tmp/contre-l11-5-b-mut`, à be26362, 0f60ba8 puis 29bf7cb, rendue propre après chaque essai par `git checkout`,
`git status --short` vide) ; toutes deux retirées à la fin. Tous les temps sont pris **sous charge** (4 cœurs partagés
avec la file de `j3` ; charge d'une minute relevée de 5,3 à 5,9 par `uptime`), sous `nice -n 19`, au plus deux processus
lourds à la fois. Cadence de la décision 53 : au conteneur, les seuls essais touchés et nommés ; la suite complète lue
dans la CI de la poussée (§ 6).

**Verdict : non tenu.** Cinq corrections sur six se reproduisent (D1, m1, m2, m4, m7), et l'essai précède le code (à
be26362, 18 essais, 13 passent, 5 échouent ; à 0f60ba8, (19) échoue, attendu `[1200]`, obtenu `[]`). La sonde de la
politique à l'écran se rejoue au bit près hors temps (0 victoire sur 10, première décision au tic 1 200 sur les dix
graines). 17 mutations sont appliquées : 16 sont prises, dont les cinq survivantes de la première contre-épreuve (M2, X1,
X4, X6, X7). **La correction de m3 ne se reproduit pas sur les trames d'une partie.** La Menace « Azur dans le noir »
s'éteint dès qu'Azur sort de la vue du joueur, puis se rallume quand Azur revient (graines 2, 3, 5, 7 et 8 sur 10 ; trois
fois à la graine 2), alors qu'Azur est vivante, non dévorée. Cause : au Noir, le champ 23 vide la ligne d'une souche qui
n'a plus de cellule révélée (src/logique/trame.js, champ 23 : « une autre souche sans cellule révélée au joueur : ligne
vide »). La correction lit cette ligne vide comme « dévorée », et l'essai (15) l'exige (« Azur vue, puis disparue »).
C'est un **défaut majeur neuf (N1)**. Deux mineurs neufs : n1, la mutation B4 (ancre de l'Œil cherchée au rang du champ 7
au lieu du numéro) survit ; n2, le déplacement de la ligne d'Azur dans hud.js ajoute un conflit avec la tête actuelle de
`j3`. Les refus de m5, m6 et m8 sont justifiés par le cahier (§ 6.2, § 8 règle 5) : aucune décision venue après le § 0.5
(52, 53, 54) ne les tranche. Le refus de la partie « outils » de m7 est admissible, car l'outil refuse le Noir et le
critère est dit non atteint. Tous restent au directeur.

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| be26362 | tests/j4-ecran-noir.test.mjs seul (+210) | essai d'abord. Rejoué à ce commit (code de 12c749f) : `nice -n 19 node --test tests/j4-ecran-noir.test.mjs` donne `# tests 18`, `# pass 13`, `# fail 5` : (12), (15), (16), (17), (18) (20 s, sous charge) |
| 21e3fbf | ecran-j4.js, hud.js (1 ligne déplacée), rencontres-j4.js, politiques-ecran-actes34.js, politiques-ecran.js (1 ligne), src/jeu/page.js (1 ligne) | le code ; aucun fichier de tests/ |
| 0f60ba8 | tests/j4-ecran-noir.test.mjs seul | essai (19) d'abord. Rejoué : 19 essais, 18 passent, (19) échoue (`+ []`, `- [1200]`) |
| 10d7a84 | automates/ecran.js (option `premiereTrame`), src/jeu/principal.js (1 ligne), tools/sondes/noir-ecran-l115.mjs (1 ligne) | le code |
| 160b24c | tests/j4-ecran-noir.test.mjs seul | garde (20), **ajoutée après le code** et déclarée telle (§ 11.1 de lot-l11-5.md). Le test de 160b24c, posé sur le code de 0f60ba8, échoue en (19) et (20). (20) échoue sur sa partie « automate », qui passe l'option `premiereTrame` de 10d7a84. (19), qui demandait déjà cette option, a été vu échouer avant le code. C'est une garde de mutations, pas un essai d'abord : noté, ce n'est pas un défaut |
| 3f00889, 29bf7cb | docs/ seuls | rapport § 11, registre, relevé corrigé, CI relue |

Les sept messages finissent par les deux lignes d'attribution demandées (`git log -1 --format=%B`, trois dernières
lignes). Les deux lignes ôtées des commits d'essai (`git show 0f60ba8 160b24c -- tests/ | grep '^-[^-]'`) sont deux
lignes `//` de l'en-tête : aucun essai d'avant n'est changé. La suite est linéaire, de 12c749f à 29bf7cb.

## 2. Défaut par défaut

| Défaut (première contre-épreuve) | Reproduction rejouée | Correction | Mutations | Verdict |
|---|---|---|---|---|
| **D1** (majeur) : critères sous de mauvais numéros ; J4-59 volet 1 donné atteint à 0 sur 10 ; J4-61 (a) sans lecteur du champ 60 ni des colonnes 1 à 3 du champ 64 ; chemins src/interface/page.js et src/principal.js | Le § 8 de lot-l11-5.md à 29bf7cb, lu contre J4-59, J4-61 à J4-65 du cahier (l. 1350 à 1467). Résultat : J4-59 volet 1 « non : 0 sur 10 » ; J4-61 (a) « non tenu à la livraison », puis tenu pour ce que la logique écrit ; J4-62 « en partie », avec (e), le portrait et 1 400 × 966 en essai donnés manquants ; J4-64 « non » ; J4-65 « sans objet au Noir ». La forme d'avant est citée au § 11.2. `grep -rn "cellulesM\|GJ_ODORAT\|GJ_EXTRACT\|GJ_PLAFOND" src/interface/` trouve maintenant ecran-j4.js (l. 13, 20, 46, 48, 57) en plus de lecteur-trame.js. `grep -n "src/interface/page.js\|src/principal.js"` dans le rapport : rien | tableau réécrit ; `cellulesMDe`, `gisementJ4De` ; essai (17) | B6 (stock lu en CM_SAT) et B7 (extractible toujours vrai) prises par (17) | **reproduit** (sauf la ligne J4-62 (b), « son extinction (essai (15)) », que N1 dément) |
| **m1** : M2 (vus et reliées échangés) survivait | M2 à 29bf7cb : 20 essais, 19 passent, (10) échoue | essai (10), état fabriqué vus 5, reliées 1 | M2 prise par (10) | **reproduit** |
| **m2** : X1, X4, X6, X7 survivaient | à 29bf7cb : X1 prise par (11), X4 par (12), X6 par (13), X7 par (14) | essais (11) à (14) ; (12) a trouvé un vrai défaut (Azur avant le raid), corrigé dans hud.js | B11 (Azur avant le scalpel daté) prise par (12) ; B12 (Azur après la Vigilance) prise par (4), (12), (15) | **reproduit** |
| **m3** : la Menace d'Azur ne s'éteignait jamais | sur trames fabriquées : (15) passe ; sur les trames d'une partie : **non** (§ 3) | `menaceActes34` suit Azur par le repère de la décision 138 b ; page.js la pose au lieu qui a une `vue` | B1 (acte ≥ 3 au lieu de `vue`), B2 (sans `SO_VIVANT`), B3 (sans le repère) prises par (15) | **non reproduit** : N1 |
| **m4** : l'événement 100 lu comme une case | `oeilRevele` lit le site a1 au champ 41 (vocation 7), puis le gisement a2 au champ 7 par `GI_NUMERO`, puis le panneau Objectif | essai (16) | B5 (site sans test de vocation) prise par (16) ; **B4 survit** (n1) | **reproduit**, avec n1 |
| **m7** (code) : première décision au tic 1 259 | sonde rejouée (§ 4) : `premiereDecision` 1 200 sur les dix graines | `creerPolitiqueEcranActes34`, option `premiereTrame`, ligne de principal.js et de la sonde | B8 (deux premières trames décidées), B9 (`premiere` jamais remise à faux) prises par (20) ; B10 (`premiere` fausse au départ) prise par (18) et (20) | **reproduit** |
| **m7** (outils) : mesure hors de `tools/arene-ecran.mjs` | `nice -n 19 node tools/arene-ecran.mjs --lieu noir --graines 1-1` : « arene-ecran : lieu « noir » inconnu (eveil, … , dedale, etau) », sortie 2 ; `verifierLieuEcran` lève pour tout lieu de l'acte II (tools/arene-ecran.mjs l. 311-314) | refusé, au directeur | — | **refus admissible** : J4-59 (l. 1357) exige l'arène, et l'étape 5 (§ 7.2) en est le lot. Le critère est dit « non : 0 sur 10 » et la sonde se rejoue au bit près. Étendre l'arène au Noir reste à ordonner |
| **m5** « sur 8 » / « / 6 », **m6** champ 44 / champ 73 | inchangés (textes/acte3.js, objectifs-actes34.js) | refusés, au directeur (§ 9 et § 11.6) | — | **refus justifiés** : § 6.2 et § 8 règle 5 (« une règle neuve […] passe par une décision du directeur ») ; la première contre-épreuve les rangeait elle-même au directeur ; ni 52, ni 53, ni 54 ne les tranche |
| **m8** : l'Œil hors de ce que la trame porte | `VOCATIONS_SITE` s'arrête à 6, le champ 71 et l'événement 100 ne sont pas écrits (en-tête d'ecran-j4.js l. 10-12) | refusé, au directeur (L11-1c) | — | **refus justifié** : lire l'Œil demande une règle neuve dans la logique |

## 3. N1 : la Menace d'Azur s'éteint quand Azur sort de la vue

Sonde hors dépôt (scratchpad, `menace.mjs`). C'est tools/sondes/noir-ecran-l115.mjs copié tel quel, à qui j'ajoute, à
chaque trame lue, `marqueurMenace(vue, ecranDuLieu(lieu).menaces)` et `etatAzur(vue)`. `ecranDuLieu` n'est appelé qu'une
fois, comme dans src/jeu/principal.js l. 624. Graines 1 à 10, deux processus. La sonde relève chaque changement
(tic, genre de la menace / état d'Azur au champ 23, −1 sans ligne) :

| Graine | Suite des changements |
|---|---|
| 1 | 1 200 azur/−1 ; 2 383 azur/3 |
| 2 | 1 200 azur/−1 ; 2 216 azur/3 ; **5 140 aucune/−1 ; 6 005 azur/3 ; 6 145 aucune/−1 ; 6 305 azur/3 ; 6 479 aucune/−1** |
| 3 | 1 200 azur/−1 ; 1 963 azur/3 ; **3 501 aucune/−1 ; 5 073 azur/3** ; 5 681 azur/11 ; 5 832 azur/3 |
| 4 | 1 200 azur/−1 (cœur perdu au tic 4 888) |
| 5 | 1 200 azur/−1 ; 2 020 azur/3 ; **2 627 aucune/−1 ; 4 521 azur/3** ; 5 561 azur/11 ; 5 712 azur/3 |
| 6 | 1 200 azur/−1 ; 2 557 azur/3 |
| 7 | 1 200 azur/−1 ; 4 386 azur/3 ; 4 631 azur/11 ; 4 811 azur/3 ; 4 871 azur/11 ; 4 922 azur/3 ; **7 034 aucune/−1** |
| 8 | 1 200 azur/−1 ; 4 149 azur/3 ; **6 303 aucune/−1** |
| 9 | 1 200 azur/−1 (cœur perdu au tic 5 581) |
| 10 | 1 200 azur/−1 ; 2 683 azur/3 |

Azur revient avec l'état 3 (vivante, épargnée) aux graines 2, 3 et 5 : elle n'était pas morte. La menace s'éteint parce
que sa ligne du champ 23 est vidée quand elle n'a plus de cellule révélée (src/logique/trame.js, champ 23 :
`cachee = (vues === 0) & (o !== 1) & (fondue === 0)`, puis ligne `VIDE`). `repereAzur` (vue-ecran.js l. 576) rend `null`
dès que `s.org >= 0 && etatAzur(vue) < 0`. Le § 11.2 de lot-l11-5.md dit « éteinte quand Azur, déjà vue, n'a plus de
ligne (dévorer retire ses cellules) ». Au Noir, une ligne vide veut d'abord dire « retournée dans le noir », précisément
ce que nomme la menace. L'essai (15) fige cette lecture (« Azur vue, puis disparue » → `null`). Le constat du rapport
« graines 1 et 4 : Azur vue […] jusqu'à la fin » ne se retrouve pas avec la sonde livrée après corrections : graine 1 vue
au tic 2 383, graine 4 jamais vue.

**Proposition, mesurée.** Éteindre la menace seulement sur l'état lu sans `SO_VIVANT`, ou sur `s.choix` 'devoree' ou
'aucune'. `suivreAzur` les tient déjà du bit `SO_DEVOREE` et des événements `devore` et `organismeMort` du champ 17. Il
faut cesser de lire « ligne vide » comme « dévorée ». Dans la copie jetable, la ligne de `menaceActes34` devient
`if ((e >= 0 && (e & SO_VIVANT) === 0) || s.choix === 'devoree' || s.choix === 'aucune') return null;`. La même sonde,
sur les graines 2, 3 et 5, donne alors `azur` de 1 200 à la fin, sans extinction. tests/j4-ecran-noir.test.mjs donne 19
passent, 1 échoue : (15), à sa seule assertion « Azur vue, puis disparue ». L'essai (15) serait donc à refondre, sa forme
d'avant citée, et la règle d'extinction à confirmer par le directeur (§ 11.6 point 3 de lot-l11-5.md). Copie rendue propre.

## 4. La politique à l'écran, rejouée

`nice -n 19 node tools/sondes/noir-ecran-l115.mjs --graines 1-10` à 29bf7cb : 1 min 31 s, sous charge. Comparé ligne à
ligne, champ `temps` ôté, à docs/v2/j4/verif-noir-l11-5-ecran-corrige.jsonl : **10 lignes égales sur 10**. Perdu, fin
datée, aux graines 1 à 3, 5 à 8 et 10 ; plus de cœur aux graines 4 (tic 4 888) et 9 (tic 5 581). Première décision au
tic 1 200 partout. Jouées : appeler 5 à 11, pioche 1 aux graines 7 et 8. 0 victoire sur 10 ; J4-59 volet 1 non atteint,
comme le rapport le dit.

## 5. Mutations (copie jetable, à 29bf7cb ; script hors dépôt, une à la fois, `git checkout` après chacune)

Sur `nice -n 19 node --test tests/j4-ecran-noir.test.mjs` (20 essais) ; 4 min 52 s pour les dix-sept, sous charge.

| Mutation | Fichier | Résultat |
|---|---|---|
| M2 (nommée) vus et reliées échangés | objectifs-actes34.js | prise, (10) |
| X1 (nommée) signe du terme y du cône | ecran-j4.js | prise, (11) |
| X4 (nommée) Azur avant les annonces de la trame | hud.js | prise, (12) |
| X6 (nommée) natures non remises à −1 | vue-observee-actes34.js | prise, (13) |
| X7 (nommée) `let vu = 0` | rencontres-j4.js | prise, (14) |
| B1 `lieu.acte >= 3` au lieu de `Number.isFinite(lieu.vue)` | src/jeu/page.js | prise, (15) |
| B2 extinction sans `SO_VIVANT` | ecran-j4.js | prise, (15) |
| B3 extinction sans le repère | ecran-j4.js | prise, (15) |
| **B4 ancre au rang `k` du champ 7 au lieu du numéro `GI_NUMERO`** | rencontres-j4.js | **survit** (20 sur 20) : à la première trame de la graine 1, le champ 7 n'a qu'une ligne, rang 0, numéro 0 (sonde `rangs.mjs` : `1200 [[0,0]]`), et (16) prend ce gisement |
| B5 site lu sans tester la vocation 7 | rencontres-j4.js | prise, (16) |
| B6 stock du champ 60 lu en `CM_SAT` | ecran-j4.js | prise, (17) |
| B7 `extractible` toujours vrai | ecran-j4.js | prise, (17) |
| B8 l'automate décide les deux premières trames | automates/ecran.js | prise, (20) |
| B9 `premiere` jamais remise à faux | politiques-ecran-actes34.js | prise, (20) |
| B10 `premiere` fausse au départ | politiques-ecran-actes34.js | prise, (18) et (20) |
| B11 Azur avant le scalpel daté | hud.js | prise, (12) |
| B12 Azur après la Vigilance | hud.js | prise, (4), (12), (15) |

16 prises sur 17. `git status --short` vide à la fin.

## 6. Essais, vérificateur, CI

- `nice -n 19 node --test tests/j4-ecran-noir.test.mjs` à 29bf7cb : 20 sur 20 (22 s).
- Essais touchés : chaque fichier de tests/ qui importe ecran-j4.js, hud.js, rencontres-j4.js, automates/ecran.js,
  politiques-ecran.js, politiques-ecran-actes34.js, src/jeu/page.js ou principal.js. S'y ajoutent ceux qui passent par
  les aides qui les importent (allocations-ecran, allocations-ecran-j2, rivale-acte2, touchers-j2, trames-scripte-j2),
  puis tests/j4-*, frontiere, chevauchements-u1 et verifier-ecran. En tout 70 fichiers.
  `nice -n 19 node --test --test-concurrency=2` : **582 essais, 582 passent** (6 min 30 s, sous charge).
- `nice -n 19 npm run verifier` : « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 248
  fichiers, syntaxe correcte ». `node tools/verif-j4.mjs --codes` : ok, 10 tables.
- CI relue de la poussée de 3f00889 : run « Vérification » 50610841496, job `verifier` 156166602552, lu par `gh api
  …/actions/jobs/156166602552/logs`. Résultat : `# tests 2644`, `# pass 2638`, `# fail 6`. Les six échecs sont
  exactement ceux de la dette nommée : 526 (coupe de tronc contournée), 527 (vraie boucle), 646 (exploration clairsemée),
  648 et 649 (famines du tiers lointain), 2449 (« trésor : à deux nutriments … base de non-régression prise à
  05807ab ») ; aucun intermittent R2. 29bf7cb ne change que docs/. Son run 50614547251 (job 156178270448, conclusion `failure`, fini à 11:09 UTC),
  relu de même après la poussée de ce rapport, donne `# tests 2644`, `# pass 2638`, `# fail 6` : les mêmes six (526, 527, 646,
  648, 649, 2449), aucun R2, et « vérification : 248 fichiers, syntaxe correcte ».
- Fusion d'essai avec la tête actuelle de `j3` (57f6f80, `git merge-tree --write-tree`). À 12c749f, quatre conflits :
  politiques-ecran.js, vue-observee.js, page.js et principal.js. À 29bf7cb, ces quatre et **hud.js** en plus (n2). La
  ligne d'Azur déplacée par 21e3fbf tombe là où `j3` (lot I5-carmin) a récrit la boucle du raid et ajouté le raid daté.
  Pour résoudre, poser la ligne d'Azur après le raid daté de `j3`, avant la Vigilance.

## 7. Défauts qui restent

| Gravité | Fichier | Constat | Attendu |
|---|---|---|---|
| **majeur** (N1) | src/interface/ecran-j4.js (`menaceActes34`), tests/j4-ecran-noir.test.mjs (15) | la Menace d'Azur s'éteint quand Azur sort de la vue et se rallume à son retour (5 graines sur 10 ; trois fois à la graine 2), Azur vivante ; (15) l'exige | extinction sur la mort ou la dévoration seules (état sans `SO_VIVANT`, `s.choix` 'devoree' ou 'aucune'), jamais sur la ligne vide ; (15) refondu, forme d'avant citée ; règle confirmée par le directeur |
| mineur (n1) | tests/j4-ecran-noir.test.mjs (16) | B4 (ancre cherchée au rang du champ 7) survit : le seul gisement de l'essai a le rang 0 et le numéro 0 | un cas de (16) où le rang et le numéro diffèrent |
| mineur (n2) | src/interface/hud.js | la ligne déplacée ajoute un conflit avec `j3` (57f6f80) | au directeur, à la fusion : l'ordre annonce, scalpel daté, raid (épingle puis raid daté de `j3`), Azur, Vigilance |

## 8. Au directeur

1. N1 : la règle d'extinction de la Menace d'Azur au Noir. Proposition mesurée au § 3 : mort ou dévoration seules.
2. Inchangés depuis la première contre-épreuve et le rapport : m5 (« sur 8 » ou « sur 6 »), m6 (champ 44 ou 73, avant
   L12), l'Œil dans la logique (J4-59 volet 1, J4-64, m8). S'y ajoute l'arène à étendre au Noir (J4-59 l. 1357 la nomme,
   l'outil refuse le lieu).
3. Le conseil `&automate=scripte` de la page passe encore par `decide` (§ 11.6 point 6 du rapport) ; principal.js passe
   `premiereTrame` à tout rang ≥ `RANG_ACTE_III`, et non au seul Noir comme le dit la liste des corrections (le message de
   10d7a84 le dit juste) : sans effet tant que le Noir est le seul lieu de ces actes.
4. La CI de la poussée de 29bf7cb (run 50614547251) est relue au § 6 : les six de la dette nommée seuls.
