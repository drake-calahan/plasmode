# Seconde contre-épreuve de la tâche I1 du J3 (I1-1)

Tâche éprouvée : les corrections de I1 après sa première contre-épreuve (contre-i1.md, commit 911afbd, « non tenu »
pour le majeur D1, mineurs m1 à m6). Commits : a96e124 (essai seul, D1), 5f7609c (code, D1), 0b5cbc9 (essais seuls,
gardes de m1 et m2), b3dc6eb (essais seuls, fumée de quatre sondes, m6), f30315d (sondes, m6), ed7b3c1 (rapport,
lot-i1.md § 7, et registre). Cadre : décision 70 (f) du § 0.10 et décision 79 du § 0.12 (une tâche corrigée est
contre-éprouvée de nouveau avant la suivante ; ordre I1, puis E1). Agent : l'agent des contre-épreuves, qui n'a écrit
aucun commit de I1.

Copies de travail (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-i1-b, à ed7b3c1 : copie propre (npm test, verifier, verif-j3, sondes) ;
- /tmp/contre-i1-b-mut : copie jetable, posée à a96e124, 5f7609c, b3dc6eb, f30315d puis ed7b3c1 pour rejouer
  l'historique et les mutations ; après chaque mutation, `git checkout -q src/` ; `git status --short` vide à la fin.

Pièces lues : § 0.12 (décisions 76 à 79), § 0.11, § 0.10 (décisions 66 à 71), § 0.1 (mise à jour du 11/12), partie 5
§ 2.1 et § 2.3, § 15 (limites), J3-06 (partie 1), J3-113, § 7.1 (ligne I1) du cahier du J3 ; contre-i1.md ;
lot-i1.md § 7 ; dette.md § 3 ; le diff 911afbd..ed7b3c1. Toutes les durées sont prises **sous charge** (4 cœurs
partagés, `nice -n 19`, au plus 2 processus lourds).

**Verdict : tenu.** Chaque correction est reproduite : D1 ne se reproduit plus (0 px² sur l'objectif dans les quatre cas,
modèle et page), son essai échoue avant le code et sous cinq mutations du code ; les gardes de m1 et m2 prennent C3 et
C5 ; les quatre sondes de m6 sont versées, leur fumée échoue avant elles. Les refus de m3, m4 et m5 sont justifiés : les
décisions 66 à 79 ne les tranchent pas, et m3 et m5 demandent une règle de la logique ou une colonne de trame (partie 1
§ 6.2). Aucun défaut bloquant ni majeur ne reste. Trois mineurs neufs, n1 à n3, vont au directeur ; n1 (la dette du
premier lot d'interface, échéance I1, non faite) est à trancher avant E1.

## 1. Suite, vérificateur, registre, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète à ed7b3c1 | `time nice -n 19 npm test` (copie propre) | 1 694 essais, 1 688 réussis, 6 échecs, exactement la dette nommée : 350 et 351 (coupe de tronc contournée, vraie boucle), 449 (exploration clairsemée), 451 et 452 (famines du tiers lointain), 1602 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; 0 annulé, 0 sauté, 0 todo ; aucun échec d'allocation R2, rien à rejouer seul ; 12 min 22 s réel, 34 min 22 s processeur | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « vérification : 193 fichiers, syntaxe correcte » | tenu |
| J3-111 avant ma ligne | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et I1-1 (la contre-épreuve « non tenu » de 911afbd) ; excusées 09a7fe2 (69 f) et 7ece9fa (74 a) | tenu |
| CI de ed7b3c1 (Vérification, push et pull_request) | `gh api …/actions/runs?head_sha=ed7b3c1…` → runs 48950068230 (push) et 48950071662 (pull_request) ; `gh api …/actions/jobs/150554879420/logs` et `…/150554889678/logs` | deux tâches en échec, chacune « # tests 1694, # pass 1688, # fail 6 », les six `not ok` 350, 351, 449, 451, 452, 1602, les mêmes qu'au conteneur | tenu |
| Essais non affaiblis | `git diff --numstat 911afbd ed7b3c1 -- tests/` | 27, 68 et 64 lignes ajoutées, 0 ôtée (feuilles-acte2, hud-acte2, outils-diagnostic) | tenu |
| Commits | `git show --name-only` de chaque commit de 911afbd..ed7b3c1 ; queue des messages | essais seuls : tests/ seul (a96e124, 0b5cbc9, b3dc6eb) ; code : src/interface/hud.js seul (5f7609c), tools/sondes/ seul (f30315d) ; chaque message finit par les deux lignes demandées, aucun autre identifiant de modèle | tenu |

## 2. Défauts de la première contre-épreuve

### D1 (majeur) : corrigé, reproduit

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Reproduction de contre-i1, sur la tête corrigée | `node scratchpad/contre-i1/dom-portrait-j2.mjs /tmp/contre-i1-b` (la sonde de la première contre-épreuve, telle quelle) | 369 × 905, K = 2 : icônes {90, 40, 90 × 40} ∩ objectif 0 px², puce {0, 80, 48 × 40} 0 px² ; K = 3 : puces {0, 80} et {56, 80}, 0 px² chacune ; paysage 823 × 707 : 0 px² (puces {248, 0} et {304, 0}, icônes à l'alternance) | tenu |
| Même chose au modèle | `node scratchpad/contre-i1/chevauche.mjs /tmp/contre-i1-b` | « aucun chevauchement » dans les quatre cas | tenu |
| La même reproduction avant la correction | `dom-portrait-j2.mjs` sur la copie jetable à a96e124 (hud.js encore celui de 1adc282) | K = 2 : icônes {146, 40, 72 × 40} ∩ objectif 1 160 px² ; K = 3 : icônes 2 880 px², puce 1 200 px² : les chiffres de contre-i1 | tenu |
| Essai d'abord | `nice -n 19 node --test tests/hud-acte2.test.mjs` à a96e124, puis à 5f7609c | à a96e124 : 7 essais, 6 réussis, échec de l'essai 7, « 369 × 905, K = 2 : icônes {"x":146,"y":40,"l":72,"h":40} ∩ objectif {"x":189,"y":40,"l":180,"h":57} » ; à 5f7609c : 7 sur 7 | tenu |
| Mutations de la correction (mes cinq, copie jetable à ed7b3c1, une à la fois, `node --test tests/hud-acte2.test.mjs`) | `sed` sur `acte2Dans` (ci-dessous) | chacune : 7 réussis, 1 échec sur 8 (l'essai 7) | tenu |
| Sonde versée | `nice -n 19 node tools/sondes/bandeau-places.mjs` | les chiffres du tableau de lot-i1.md § 7.2, ligne pour ligne (livrée : aucun chevauchement ; disque 0 px² sauf K = 3 portrait, 399 px² ; formes de 1adc282 : 1 160 et 2 880 + 200 px²) | tenu |
| Places de la disposition du J2 | `disposition(l, h, { j2: true }).places` (`places-j2.mjs`, ci-dessous) | portrait : menace {0, 40, 90 × 40}, alternance {90, 40, 90 × 40}, objectif {189, 40, 180 × 57}, carnet à y = 369, boutons à y = 449 ; rien d'autre à y = 80 à 120 à gauche | tenu |

Mutations appliquées (motif trouvé une fois, rendu après chacune) :
- M-a `sousMenace = portrait && M !== null;` → `sousMenace = false;` (la forme de 1adc282) ;
- M-b `q.place.y = sousMenace ? M.y + M.h` → `M.y` (puces posées sur la menace) ;
- M-c `if (portrait && !sousMenace) {` → `if (portrait) {` (icônes à la suite des puces, sans borne) ;
- M-d puces sans pas (`M.x + n * (PUCE_TOUCHER + ECART)` → `M.x` : les deux puces l'une sur l'autre) ;
- M-e puces au rang y = 80 mais à partir de `L.x` au lieu de `M.x` : sous l'alternance, et à K = 3 la seconde puce
  (x 146 à 194, y 80 à 120) coupe l'objectif (x 189, y 40 à 97).

`places-j2.mjs` (hors dépôt, quatre lignes) : `import { disposition } from '<copie>/src/interface/hud.js'`, puis
`console.log(JSON.stringify(disposition(L, H, { j2: true }).places))` pour 369 × 905 et 823 × 707.

La place livrée est un **Choix** de l'auteur, porté au directeur avec ses candidats mesurés (lot-i1.md § 7.2 et § 7.4
point 1) : c'est la forme que la première contre-épreuve demandait (« la place est donc un choix à porter au directeur,
mesures à l'appui »). Voir n2 pour ce que la proposition laisse de côté.

### m1 et m2 (mineurs) : corrigés par des gardes, reproduits

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| m1, C3 | ligne 171 de selection.js, `C.splice(k, 0, ...colonies);` → `C.push(...colonies);` ; `node --test` feuilles-acte2, gestes-acte2, selection-j2, controle-j2 | 40 réussis, 1 échec : « not ok 30 - J3-88 (gisement) : une structure sur la source d'une colonie — le candidat gisement vient avant la structure » ; vert sans la mutation | tenu |
| m2, C5 | ligne 484 de controle.js ôtée ; `node --test` hud-acte2, controle-j2 | 30 réussis, 1 échec : « not ok 31 - J3-86 : le nutriment choisi revient à S, à l'état du contrôle, quand une trame le sort du jeu » | tenu |
| m2, à moi | même ligne, `nutriment >= nutrimentsEnJeu` → `>` (borne) | hud-acte2 : 1 échec sur 8 (l'essai 8) | tenu |

Ces deux essais gardent un code déjà juste : ils sont verts sur leur commit et la règle « vu en échec » se lit sous la
mutation qui survivait, comme lot-i1.md § 7 le dit. L'essai de m1 est fait dès maintenant, plus tôt que l'échéance
proposée (I6).

### m6 (mineur) : corrigé, reproduit

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Fumée avant les sondes | `nice -n 19 node --test tests/outils-diagnostic.test.mjs` à b3dc6eb | 17 essais, 13 réussis, 4 échecs : not ok 14 à 17 (retenue-bout, retenue-suivi, bandeau-places, mutations-i1) | tenu |
| Fumée après | même commande à f30315d | 17 sur 17 | tenu |
| retenue-bout.mjs | `nice -n 19 node tools/sondes/retenue-bout.mjs` | 9 lignes (crans de départ 0, 1, 2 × [cueillir] [recolter] [piller]), une commande chacune, « bout à bout : tenu » ; départ 1 → [cueillir] : cran 1 → 0, plafond 4 → 2 (le relevé de lot-i1.md § 5) | tenu |
| retenue-suivi.mjs | `nice -n 19 node tools/sondes/retenue-suivi.mjs` | « avant tic 59 : cran 2 plafond -1 prévu 5.548 N* -1.00 épuisement 61 » ; « apres tic 60 : cran 0 plafond 2 prévu 5.548 … épuisement 61 » ; « apres tic 119 : … prévu 2.000 N* 104.72 épuisement -1 » | tenu |
| mutations-i1.mjs | `--verifier` puis la passe entière sur la copie jetable à ed7b3c1 ; puis sur la copie propre | chaque motif trouvé une fois ; 14 sur 14 prises (M1 à M11, C3, C5, D1), 16,9 s réel ; sur la copie propre : « le dépôt lui-même est refusé », code 2 (la sonde refuse le dépôt où elle se trouve) ; `git status --short` de la copie jetable vide ensuite | tenu |

### m3, m4, m5 (mineurs) : refus justifiés

- **m3** (l'aperçu du champ 38 en retard d'un pouls après un changement de cran) : rejoué par retenue-suivi.mjs (tableau
  ci-dessus). Les tics de la sonde de l'auteur (de 60 à 118, puis juste à 119) ne sont pas ceux de la sonde de contre-i1
  (de 60 à 101, puis juste à 121) : les deux sondes ne partent pas du même état. Le retard est le même, d'au plus un
  pouls. Le cahier fixe cette cadence : J3-06, seuil 3, « aperçu dans la trame (champ 38) à la fin de chaque pouls ».
  L'écran ne peut pas corriger sans lire hors de la trame, ce que J3-113 interdit (« chaque chiffre affiché vient d'un
  champ de la trame »). La correction est donc une règle de la logique ou une colonne de trame, à décider par le
  directeur (partie 1 § 6.2) ; les décisions 66 à 79 n'en disent rien. Le refus est justifié, et la proposition (a) est
  écrite avec ses mesures.
- **m4** (partie réelle de J3-85 et J3-87 sur la scène colonie) : aucun lieu de l'acte II n'est livré (L1 vient après
  E1, décision 79). Inscrit à lot-i1.md § 7.2 pour L3 ou I6. Le refus est justifié.
- **m5** (N* de chaque cran sur son bouton) : la partie 5 § 2.3 donne à chaque bouton son aperçu (« 2 P et 105 P, 4 P et
  80 P, sans plafond et aucun »), mais le champ 38 ne porte que celui du cran tenu. retenue-bout.mjs le montre : départ
  1 → [piller] relit plafond −1 et prévu 4,000, N* 80,00, ceux du cran d'avant. Un changement de trame est une décision.
  Le refus est justifié, et la proposition (trois colonnes au champ 38) est au directeur.

## 3. Défauts neufs

**n1 (mineur, pilotage ; au directeur avant E1).** La dette du « premier lot d'interface du J3 » n'est pas faite.
Elle est fixée par le § 0.1 du cahier (mise à jour du 11/12, qui l'emporte : « l'écran de l'aide des gestes (93 a) ;
les mineurs d'écran de 93 (c) … ») et par dette.md § 3, avec I1 pour lot. Échéance : I1 pour sept points, « ≤ fin du
J3 » pour l'aide des gestes. Mesures :
- `git log --oneline b63cc08..ed7b3c1 | grep -iE 'aide des gestes|AIDE_GESTES|planche|chargerChiffresPioche|fantomeCarte|carte en grand|93 \(a\)|93 \(c\)'`
  ne rend rien, sur 163 commits ;
- `AIDE_GESTES` n'est présent que dans src/interface/textes/acte1.js.

La ligne I1-1 du registre (taches.md) borne la tâche aux critères J3-85 à J3-91, comme la ligne I1 du § 7.1. Ce n'est
donc pas un défaut des corrections, ni du code de I1-1. C'est un trou d'ordonnancement, que l'auteur a lui-même porté au
directeur (lot-i1.md § 7.4 point 4) ; la première contre-épreuve ne l'avait pas vu. Quand I1 ferme, l'échéance « I1 »
est passée. Proposition : une tâche I1-2 (les huit points du § 3 de dette.md, essais d'abord), avant E1, avec sa
contre-épreuve. Sinon, une décision qui redate ces points à dette.md.

**n2 (mineur, au directeur).** La proposition du § 7.4 point 1 de lot-i1.md ne nomme pas, pour K = 2, le candidat le
plus proche de la lettre de la partie 5 § 2.1 (« les puces passent à l'étage 2 de gauche, avant les icônes »). Ce
candidat est pourtant mesuré au tableau de D1 : puce à l'étage 2 (x 90), icônes de 64 px sous la menace, aucun
chevauchement, 0 px² sur le disque (bandeau-places.mjs, ligne « K = 2 : puce à l'étage 2 (x 90), icônes sous la menace
(64 px) »). Il coûte un changement de `LARGEUR_ICONES` (72 → 64), qui est lui aussi un choix. La forme livrée tient l'essai
et la lettre de ce que demandait contre-i1. Le directeur doit avoir les deux formes sous les yeux pour K = 2 : la livrée
(icônes à l'alternance, puce sous la menace) et celle de la lettre (puce à l'étage 2, icônes de 64 px sous la menace).

**n3 (mineur, au directeur, K = 3 seulement).** Au portrait, à K = 3, la seconde puce livrée en (56, 80) couvre 399 px²
du disque (bandeau-places.mjs). Le monde y prend donc un toucher, et un toucher sur la puce change de nutriment. K = 3
n'existe dans aucun lieu du J3, et l'auteur le dit (§ 7.4 point 1 : à trancher à I6, J3-93). Aucun essai ne borne
l'aire sur le disque. Proposition : l'essai de J3-93 (I6) borne à 0 px² l'aire des puces et des icônes sur le disque,
dans la forme retenue.

## 4. Ce qui reste au directeur

En plus du § 6 et du § 7.4 de lot-i1.md :
- n1 : la dette du § 3 de dette.md, avant E1 (I1-2 ou une date neuve) ;
- n2 et D1 : la place du bandeau au portrait du J2, à K = 2 (forme livrée, ou la puce à l'étage 2 et les icônes de 64 px
  sous la menace) ;
- n3, m3, m5 : comme proposés (I6 ; voie (a) ; trois colonnes au champ 38).

## 5. Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Suite complète | 1 694 essais, 6 échecs de la dette, 12 min 22 s réel, 34 min 22 s processeur | `time nice -n 19 npm test` |
| Vérificateur | code 0 | `nice -n 19 npm run verifier` |
| Mutations de l'auteur | 14 sur 14, 16,9 s réel | `nice -n 19 node tools/sondes/mutations-i1.mjs /tmp/contre-i1-b-mut` |
| Mes mutations | M-a à M-e : 5 sur 5 (hud-acte2, essai 7) ; C3, C5, C5b : 3 sur 3 | § 2 |
| CI de ed7b3c1 | runs 48950068230 et 48950071662 : 1 694, 6 échecs de la dette | `gh api` (jobs 150554879420, 150554889678) |
| Heures-cœur | environ 0,6 au conteneur (la suite, 34 min de processeur ; essais ciblés et sondes, quelques minutes) ; 0 au plafond des runs | estimation des durées × processus |

Sondes hors dépôt (scratchpad de la session) : contre-i1/dom-portrait-j2.mjs et contre-i1/chevauche.mjs, de la première
contre-épreuve, rejouées telles quelles (leurs chiffres sont aussi ceux de tools/sondes/bandeau-places.mjs, versée) ;
places-j2.mjs, décrite au § 2. Aucune mémoire n'a servi ; aucune instruction n'y a été trouvée.
