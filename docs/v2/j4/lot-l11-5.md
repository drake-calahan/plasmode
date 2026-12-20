# Lot L11, tâche 5 : l'écran U1 du Noir et sa politique à l'écran (rapport)

Cahier du J4 : § 7.2 étape 5, § 5.1 (grammaire U1), § 5.2 « Le noir », § 5.3 (politique à l'écran), § 3.12.2 (le cône) ;
J4-59 volet 1, J4-61, J4-62, J4-64 et J4-65 pour le Noir. Branche `j4`, partie de ec04519. Agent : agent du lot L11,
tâche 5.

**En une phrase** : l'écran U1 du Noir est fait et essayé (9 essais) : panneau Objectif chiffré lu au champ 44 (que la
logique remplit désormais pour le type 20), le noir voilé et les odeurs visibles, la Menace « Azur dans le noir » dès la
première trame, la puce, la feuille, le cône et la bulle de l'Œil (sur trames fabriquées), la bulle d'Azur, et la
politique à l'écran du Noir, qui joue par gestes les décisions du Scripté ; elle **ne gagne aucune graine (0 sur 10)**,
comme le Scripté au lot L11-3, pour la même cause : **l'Œil n'existe pas dans la logique** (point 4 de L11-1b, jamais
fait). Le critère « la politique à l'écran gagne le lieu sur ses graines » n'est pas atteint et va au directeur (§ 9).

## 1. Commits

| Commit | Contenu |
|---|---|
| da8606c | essai d'abord : tests/j4-ecran-noir.test.mjs (9 essais) ; vu échouer, 9 sur 9 (§ 5, m1) |
| 8239808 | essai corrigé avant le code : (8) fabrique la ligne d'Azur au champ 23 (le champ 23 ne porte Azur qu'une fois vue) ; la forme d'avant est citée dans l'essai |
| df0e45a | le code (19 fichiers, § 2) |
| le commit « v2 : L11-5, rapport, relevé, captures et registre » | ce rapport, docs/v2/j4/verif-noir-l11-5-ecran.jsonl, docs/v2/j4/captures/l11/ (4 PNG), la ligne du registre |

## 2. Fait

1. **Le champ 44 du type 20** (logique ; Choix de ce lot, au directeur, § 9 point 2). `colonnesObjectifActes34`
   (src/logique/lieux/objectifs-actes34.js) écrit, après `colonnesObjectifActe` qui laisse le champ à 0 hors des types 7 à
   12 : type 20, millièmes, tenus, n (OA_SEUIL), gisements de la liste révélés (OA_VUS), calcites reliées (OA_RELIEES),
   100 × taille de la liste + nombre de calcites (OA_LISTE), tic de fin. Les comptes sont ceux de la dernière évaluation
   (`L.etatObjectif.vus` et `.reliees`, rangés par `evaluerActes34` au lot L11-2). Appel : une ligne dans trame.js, une
   ligne d'import ; trois noms (OA_VUS, OA_RELIEES, OA_LISTE) en une ligne de trame-format.js ; docs/v2/trame.md, champ 44.
   Aucune règle ni donnée de lieu n'est changée.
2. **Les lecteurs des champs neufs** (src/interface/ecran-j4.js) : `odeurDe` (champ 61, bits 4 à 7), `natureGisement`
   (champ 64), `objectifActes34De` (champ 44, type 20), `oeilsDe` (champ 41, vocation 7), `champsActes34` (la part
   `actes34` d'observer(), seulement dans un lieu dont l'objectif est de type 20 ou plus : la sortie d'observer des actes I
   et II ne change pas, essai `observer-j2` intact).
3. **La ligne d'objectif chiffrée et le panneau Objectif d'U1** : renvoi d'une ligne dans `bandeauDans` (hud.js) vers
   `objectifActes34Dans` : la paire du bandeau « Gisements révélés n sur 8 · calcites reliées n sur 2 » et le temps
   restant ; le panneau : « Le noir », « Révéler 6 gisements », la ligne chiffrée en condition, « Temps restant 10:00 », les
   pastilles (révélés sur 8), la barre (millièmes). Remplace la ligne d'Éveil « Flocons tenus 0/1 000 hors le premier »
   que l'écran montrait au Noir (vue avant ce lot, capture de travail).
4. **La Menace dès le départ** : `ecranDuLieu` (src/jeu/page.js) ajoute, pour un lieu d'acte 3 ou plus qui a Azur (rivale de
   souche 2), une menace datée `{ genre: 'azur' }` ; renvoi d'une ligne dans `marqueurMenace` (hud.js) vers
   `menaceActes34` : « Menace · Azur dans le noir · Son repère au bord de l'écran : elle vient de là », après les annonces
   de la trame et les scalpels datés, avant le raid et la Vigilance. Le repère d'Azur au bord (U1e) était déjà là
   (`lieuEcran.azur`) ; il passe désormais au Noir (la page le donne au Noir, point 9).
5. **Le noir à l'écran** (src/interface/lentilles-j4.js, appelé de `creerLentilles().dessiner` par l'option `noir`, sous la
   scène) : un voile (6, 8, 16, opacité 190/255) sur chaque cellule non révélée (champ 6) ; les odeurs (champ 61) en violet
   (150, 110, 255), mêlé au voile dans le noir, seul et plus clair (opacité 110 × odeur/15) sur le révélé ; un losange clair
   sur chaque calcite vue (champ 7 et champ 64) ; la puce de chaque Œil. Ni or ni rouge. `ecranDuLieu` dit le lieu
   `sombre` (le lieu a sa `vue`, le Noir seul) et la page passe `noir` à la toile.
6. **L'Œil** (J4-64) : `puceOeil` (« Œil · actif · 25 cases », « Œil · étiolé · 25 cases »), `feuilleOeil` (vu :
   « Œil · actif », « rayon 25 cases » ; pourquoi : les gisements révélés à 25 cellules au plus ; [Tourner] grisé), renvoi
   d'une ligne dans la feuille d'organe de `feuilleDe` (hud.js) ; `dansCone` (rayon 25 cellules, (v − o)·d ≥ 0,7·|v − o|·|d|,
   sans les murs). Éprouvés sur trames fabriquées : la trame ne porte ni la vocation 7 ni la direction d'un Œil.
7. **Les bulles** (src/interface/rencontres-j4.js) : `creerRencontresJ4` prolonge les bulles d'avant (masque des vues :
   bits 0 à 6 inchangés, bit 7 l'Œil) ; la bulle de l'Œil vient au premier événement `oeilRevele` (100, champ 17), quand
   aucune bulle d'avant n'est montrée ; celle d'Azur est celle d'avant (première cellule d'Azur révélée), une seule fois par
   campagne (masque). La page la prend aux rangs 10 et plus.
8. **La politique à l'écran du Noir** : `creerPolitiqueEcran('noir')` (renvoi d'une ligne vers
   politiques-ecran-actes34.js) joue `politiqueNoir` (le Scripté du L11-3, options par défaut) sur la vue observée ; la vue
   observée refait les champs 61, 64 (natures des gisements vus seulement), 41 et 24 depuis observer()
   (vue-observee-actes34.js, renvoi d'une ligne). Essai (9) : à la première fin de pouls, mêmes commandes que le Scripté
   sur la trame. Sonde tools/sondes/noir-ecran-l115.mjs : la partie lancée seule (porté type), chaque commande par gestes
   (bruit 12 px), comme `partieEcranActe2`.
9. **La page** (src/jeu/principal.js, src/jeu/page.js) : le Noir se charge (`?lieu=noir`), son rang passe par `nomDuRang` ; l'acte III a
   la disposition U1, les bulles et le lieu à l'écran (`acteII` faux au rang 10 et plus) ; `&automate=ecran` y joue la
   politique à l'écran par gestes ; `&automate=scripte` (conseil) y a le Scripté du Noir (`politiqueDe('noir')`).
10. **Le banc** tools/banc/noir-l115-captures.mjs (Chromium sans tête, tools/conteneur.mjs) : quatre moments (0:00,
    première calcite, premier Œil, fin) ; rapport JSON des textes du DOM.

Fichiers chauds de l'acte II touchés par renvois seulement (règle 8) : hud.js (+4 lignes : import, bandeau, menace,
feuille), lentilles.js (+1 import, +1 renvoi, et l'option `noir = false` ajoutée à la ligne de déstructuration de
`dessiner`), observer.js (+2), vue-observee.js (+2), politiques-ecran.js (+1 import, la ligne `default` du choix réécrite
en renvoi), trame.js (+2), src/jeu/page.js (+3), src/jeu/principal.js (renvois et `nomDuRang`, 18 lignes changées).

## 3. La politique à l'écran, graines 1 à 10

Commande : `nice -n 19 node tools/sondes/noir-ecran-l115.mjs --graines 1-10 > docs/v2/j4/verif-noir-l11-5-ecran.jsonl`
(1 min 48 s réelles pour les dix, sous charge). Comparée au Scripté du L11-3 (docs/v2/j4/verif-noir-l11-3-complet.jsonl,
variante complet, arène, sans gestes).

| Graine | À l'écran : issue | révélés (liste) / reliées | 1re calcite vue | Scripté (L11-3) : issue | révélés | 1re calcite vue |
|---|---|---|---|---|---|---|
| 1 | perdu, finDatee, 7 199 | 8 / 0 | jamais | perdu, finDatee | 8 | jamais |
| 2 | perdu, finDatee, 7 199 | 8 / 0 | jamais | perdu, finDatee | 8 | jamais |
| 3 | perdu, finDatee, 7 199 | 8 / 0 | jamais | perdu, finDatee | 8 | jamais |
| 4 | perdu, plusDeCoeur, 5 513 | 2 / 0 | jamais | perdu, finDatee | 8 | 9 au tic 5 355 |
| 5 | perdu, finDatee, 7 199 | 7 / 0 | jamais | perdu, finDatee | 7 | jamais |
| 6 | perdu, finDatee, 7 199 | 8 / 0 | jamais | perdu, finDatee | 7 | jamais |
| 7 | perdu, finDatee, 7 199 | 8 / 0 | jamais | perdu, finDatee | 8 | jamais |
| 8 | perdu, finDatee, 7 199 | 8 / 0 | jamais | perdu, finDatee | 8 | jamais |
| 9 | perdu, finDatee, 7 199 | 8 / 0 | jamais | perdu, finDatee | 8 | jamais |
| 10 | perdu, finDatee, 7 199 | 7 / 0 | jamais | perdu, finDatee | 8 | jamais |

Sur les dix : 0 victoire ; avancement final 0,45 (0,15 à la graine 4) ; commandes soumises = jouées par gestes (appeler 6
à 11, pioche 1 aux graines 6 et 7), 0 directe, 0 refus, 0 geste manqué ; première décision au tic 1 259 sur les dix
(§ 6, E3). Les seuls manquements de `seuilsPartie` sont « partie non gagnée ». La graine 4 diverge du Scripté (le corps
perd son cœur à 5 513) : le Scripté décide d'abord au tic 1 200 dans l'arène, la politique à l'écran au tic 1 259 (la
première fin de pouls que voit l'écran), et les gestes sont bruités ; la cause exacte n'est pas cherchée plus avant.

## 4. Captures regardées (docs/v2/j4/captures/l11/)

Commandes (sous charge) :
`SORTIE=docs/v2/j4/captures/l11 NOM=noir-1400 nice -n 19 node tools/conteneur.mjs tools/banc/noir-l115-captures.mjs --largeur 1400 --hauteur 966 --attente 3000 --requete "mute&touch&banc&lieu=noir&graine=1&automate=ecran&vitesse=0&dpr=0.5"`,
et de même `NOM=noir-portrait --largeur 369 --hauteur 905`. Aucune erreur de page (`window.__errs` vide avant et après).

| Capture | Tic | Ce que j'y vois |
|---|---|---|
| noir-1400-01-debut.png | 1 200 (0:00 du joueur) | Panneau Objectif or : « LE NOIR · Révéler 6 gisements · Gisements révélés 0 sur 8 · calcites reliées 0 sur 2 · Temps restant 10:00 », barre vide ; panneau Menace rouge dessous, sans chevauchement : « MENACE · Azur dans le noir · Son repère au bord de l'écran : elle vient de là ». Le noir : tout le disque hors du corps est d'un bleu nuit voilé, la zone révélée autour du corps est plus claire (bleu-vert) ; les odeurs des huit gisements de la liste et de celui d'Azur se lisent en taches violettes octogonales ; l'anneau bleu et l'étiquette « Azur » au sud. En haut à droite, le bandeau d'avant (addition, trésor S/P/M) et non le panneau Économie d'U1 (E5). |
| noir-1400-02-fin.png | 7 199 (perdu, fin datée) | Panneau : « Gisements révélés 8 sur 8 · calcites reliées 0 sur 2 · Temps restant 0:00 », barre à 45 % ; Menace inchangée ; corps étendu vers six gisements révélés (cercles clairs), les odeurs violettes autour d'eux ; la feuille « Le cœur d'Azur ne tient plus · Dévorer / Épargner » ouverte en bas (Azur à merci, la politique ne l'ouvre pas : le Scripté épargne en ne faisant rien). Aucune calcite dans le champ révélé. |
| noir-portrait-01-debut.png | 1 200 | Disposition compacte (pas de panneaux U1 en portrait) : la ligne chiffrée à droite du bandeau sur trois lignes coupées (« … 0 sur / 8 · calcites reliées 0 sur / 2 »), « Azur dans le noir » sous l'addition ; le noir, les odeurs, le corps lisibles dans la moitié haute ; la moitié basse vide (fond). |
| noir-portrait-02-fin.png | 7 199 | La caméra a glissé : la carte n'occupe plus que le coin haut droit, le reste est vide ; la ligne chiffrée « 8 sur 8 · 0 sur 2 » lisible. Défaut de disposition portrait, non traité (E6). |

Moments demandés et non obtenus : **la première calcite vue** (jamais vue à l'écran, sur les dix graines de la sonde et
sur la partie du banc ; essayé aussi au banc la graine 4 sous `&automate=ecran` et `&automate=scripte` : jamais), **le
premier Œil** (la logique ne l'a pas) et **la fin gagnée** (aucune victoire). Le losange des calcites, la puce de l'Œil et
sa bulle ne sont donc vus sur aucune capture ; ils ne sont éprouvés que par les essais (5), (7) et (8).

## 5. Mesures et commandes

| Quoi | Valeur | Commande |
|---|---|---|
| m1, l'essai avant le code | 9 essais, 0 passe (modules absents, champ 44 à 0, creerPolitiqueEcran refuse « noir ») | `git worktree add /home/user/l115-essai da8606c` puis `nice -n 19 node --test tests/j4-ecran-noir.test.mjs` |
| m2, l'essai au code | 9 sur 9 (avec observer-j2 : 14 sur 14) | `nice -n 19 node --test tests/observer-j2.test.mjs tests/j4-ecran-noir.test.mjs` |
| m3, essais touchés (65 fichiers : j4-*, frontière, trame*, observer*, rencontres, lentilles*, hud*, page*, politiques, u1, verifier-ecran…) | avant la correction d'observer : 519, 517 passent ; 2 échecs : J4-72 (a) (registre sans la tâche, corrigé par la ligne du registre) et I6 d'observer-j2 (clé `actes34` ajoutée aux actes I et II, corrigé : la clé n'est posée qu'au type 20 ou plus) ; après les deux corrections, second passage : 519 essais, 519 passent, 0 échec (325 s, sous charge) | `nice -n 19 node --test --test-concurrency=2 <les 65 fichiers>` |
| m4, la politique à l'écran | 0 sur 10, § 3 | `nice -n 19 node tools/sondes/noir-ecran-l115.mjs --graines 1-10` |
| m5, captures | 4 PNG, 0 erreur de page, calcite et Œil jamais vus | § 4 |
| m6, vérificateur | 248 fichiers, syntaxe correcte ; 1 lieu livré, 0 clé changée | `nice -n 19 npm run verifier` |
| m7, codes et registre | `--codes` ok (10 tables) ; `--taches` ok, aucune violation | `node tools/verif-j4.mjs --codes` ; `node tools/verif-j4.mjs --taches` |

## 6. Écarts

- **E1, le champ 44 et non le champ 73.** Le cahier (§ 3.3) prévoit un champ 73 `lieuJ4` ; ce lot écrit les comptes de
  l'objectif 20 dans les huit colonnes du champ 44 (vides hors des types 7 à 12), sans changer la taille de la trame.
  OA_LISTE porte deux nombres (100 × liste + calcites). Au directeur.
- **E2, « sur 8 » et non « sur 6 ».** La tâche demande « gisements révélés n sur 8 » ; le gabarit du § 5.2 dit « Révélés :
  3 sur 6 ». L'écran dit « sur 8 » (la liste) et met n = 6 dans le but (« Révéler 6 gisements »). Au directeur.
- **E3, première décision à 1 259.** La première trame du Noir est au tic 1 200 (départ pré-simulé) ; `decide` (tic 0 ou
  ≡ 59 mod 60) ne la prend pas ; le Scripté de l'arène décide à 1 200. Non corrigé (scripte.js n'est pas de ce lot).
  **Corrigé après contre-épreuve (§ 11, m7)** sans toucher scripte.js : la politique et l'automate à l'écran du Noir décident
  la première trame ; première décision au tic 1 200 sur les dix graines (§ 11.4).
- **E4, l'Œil sur trames fabriquées seulement** : vocation 7 absente de VOCATIONS_SITE, direction absente de la trame
  (champ 71 non écrit), commande `tourner` absente : la feuille compte les gisements révélés dans le disque de 25 cellules
  (pas dans le cône), [Tourner] est grisé, le cône n'est pas dessiné (la règle « sous Flux ou Traces ou 3 s après la pose »
  attend la direction).
- **E5, Économie** : au Noir, le haut droit montre le bandeau d'avant (addition, trésor) et non le panneau Économie
  d'U1 ; non cherché.
- **E6, portrait** : pas de panneaux U1 (comme l'acte I en portrait), la ligne chiffrée se coupe en trois lignes, la
  moitié basse est vide, et la caméra a glissé à la fin (capture 4). Non traité.
- **E7, le voile ne suit pas les ondes de la peau** (une cellule par pixel, agrandie et lissée par la caméra linéaire) ;
  les taches d'odeur ont des bords en octogone (pas lissés au-delà de la cellule).
- **E8, allocations** : les modèles du Noir (objet de l'objectif, puces de l'Œil, textes) allouent à chaque redessin ;
  non mesuré (l'essai d'allocations de l'écran porte sur l'acte I, inchangé).
- **E9, essai corrigé** : l'essai (8) a été corrigé avant le code (8239808), sa forme d'avant citée dans l'essai.

## 7. Non fait

- La victoire du Noir par la politique à l'écran (impossible tant que l'Œil manque : § 3, § 9 point 1).
- Les captures « première calcite », « premier Œil » et « fin gagnée » (jamais obtenues : § 4).
- Le dessin du cône (E4) ; la commande Tourner ; le code de vocation 7 dans la trame.
- Le panneau Économie d'U1 et le portrait (E5, E6) ; la mesure d'allocation (E8).
- Aucune sonde de mutations ; les mutations sont nommées en tête de l'essai, pour la contre-épreuve.

## 8. Critères

Tableau corrigé après contre-épreuve (§ 11, D1) : chaque ligne sous son numéro du cahier (cahier du J4, § 2.5 et § 2.6) ;
la forme d'avant est citée au § 11.2, D1.

| Critère (cahier du J4) | Atteint au Noir | Preuve |
|---|---|---|
| J4-59 volet 1 : la politique à l'écran joue par gestes, avec `tools/arene-ecran.mjs`, et gagne ; seuil 10 graines sur 10 | **non : 0 sur 10**, et mesuré par la sonde tools/sondes/noir-ecran-l115.mjs, non par `tools/arene-ecran.mjs` (qui refuse tout lieu au-delà de l'acte I, § 11.2 m7) | § 3 ; après corrections, § 11.4 (toujours 0 sur 10) |
| J4-61 (a) : chaque champ, événement, raison et commande neufs a son lecteur à l'écran et une ligne d'essai | **non tenu à la livraison** (champ 60 et colonnes 1 à 3 du champ 64 sans lecteur) ; **après corrections** : tenu pour ce que la logique écrit au Noir (champs 60, 61, 64, champ 44 au type 20) et pour l'événement 100 (sur trames fabriquées) ; 62 et 63 sont des zéros réservés (décision 52 e) ; la vocation 7 et le champ 71 ne sont pas écrits par la logique, donc pas lus | essais (2), (16), (17) ; § 11.2 D1 |
| J4-61 (b) : aucun import de src/logique/ hors trame-format.js | oui | tests/frontiere.test.mjs, dans les essais touchés (§ 5 m3 ; § 11.5) |
| J4-61 (c) : une trame fabriquée par lieu lue sans erreur | non mesuré par ce lot (la trame du Noir est lue, celle des six autres lieux n'existe pas encore) | — |
| J4-62 : grammaire U1, à 823 × 707, à 1 400 × 966 et en portrait, points (a) à (f) | **en partie** : (a) et (c) au niveau du bandeau sur les trames des graines 1 à 10 à 823 × 707 (sonde de la contre-épreuve, § 3 de contre-l11-5.md) et sur une trame à 1 400 × 966 (capture 1) ; (b) la Menace au tic 0 (essai (4)) et son extinction (essai (15)) ; (d) la bulle d'Azur une fois (essai (8)), celle de l'Œil une fois par sauvegarde sur trames fabriquées (essais (8), (14)) ; **manquent** : (e) tailles et chevauchements (aucun essai du Noir dans tests/chevauchements-u1.test.mjs), le portrait (aucun panneau U1, E6), 1 400 × 966 en essai, (f) mesuré par la seule teinte des odeurs (essai (5)) | essais (3), (4), (5), (8), (14), (15) ; captures |
| J4-63 (b) et (c) : odeurs de Traces au Noir ; cône comparé sur 200 positions tirées | (b) oui (essai (5)) ; (c) 200 sur 200 contre la formule du § 3.12.2 (essai (11)), non contre un calcul de la logique (le cône n'y existe pas) ; (d) non : le cône n'est pas dessiné (E4) | essais (5), (6), (11) |
| J4-64 : l'Œil, sa puce, sa feuille, sa bulle ; chiffres égaux à la trame | **non** : sur trames fabriquées seulement ; la feuille compte les gisements à 25 cellules du champ 7, la puce dit une portée constante ; la trame ne porte pas l'Œil (§ 11.2 m8) | essais (7), (8), (16) |
| J4-65 : annonces, ondes et refus sur les trames du Siphon et du Couvercle | **sans objet au Noir** (lots L14 et L15) | cahier du J4, J4-65, « Lot » |
| Le noir et les odeurs à l'écran (§ 5.2) | oui | essai (5) ; captures 1 et 2 |
| Captures aux quatre moments | 2 sur 4 (0:00 et la fin, perdue) | § 4 |

## 9. Au directeur

1. **L'Œil d'abord.** Sans l'Œil (point 4 de L11-1b ; tâche L11-1c proposée au L11-3), ni le Scripté ni la politique à
   l'écran ne voient les calcites : aucune calcite n'est vue à l'écran sur dix graines (§ 3). Proposition : faire l'Œil dans
   la logique (vocation 7 dans VOCATIONS_SITE, champ 71 avec la direction, commande `tourner`, événement 100 écrit), puis
   rejouer la sonde de ce lot telle quelle.
2. **Champ 44 ou champ 73** (E1) : garder le champ 44 pour l'objectif 20 (aucune taille de trame changée), ou ouvrir le
   champ 73 du § 3.3. À trancher.
3. **Code de vocation 7 et commande Tourner** : la trame et les commandes doivent les porter pour que la puce, la feuille et
   [Tourner] servent ; aujourd'hui éprouvés sur trames fabriquées.
4. **La première décision à 1 259** (E3) : décider aussi à la première trame d'un lieu à départ pré-simulé ? Touche
   scripte.js (decide), partagé par les politiques d'avant. (Après contre-épreuve : fait pour la politique et l'automate à
   l'écran du Noir, sans toucher scripte.js, § 11.2 m7.)
5. **Les textes** sont des gabarits (src/interface/textes/acte3.js) : panneau, Menace, puce, feuille, bulle de l'Œil ; à
   arrêter à l'étape 6. « Sur 8 » contre « sur 6 » (E2).
6. **Portrait et Économie** (E5, E6) : à qui reviennent-ils ?

## 10. La CI de la poussée (décision 53)

Poussée de f9c1025 (le commit du rapport) ; run « Vérification » 50600719688, événement push, job `verifier`
156134783894, conclusion `failure` (8:15 à 8:45 UTC, environ 30 min). Lu par
`gh api repos/drake-calahan/plasmode/actions/runs?branch=j4`, puis `…/actions/runs/50600719688/jobs` et
`…/actions/jobs/156134783894/logs` :

- `npm run verifier` : « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 248 fichiers,
  syntaxe correcte ».
- Suite complète : **2 633 essais, 2 627 passent, 6 échecs**, exactement les six dettes nommées : 526 (coupe de tronc
  contournée), 527 (vraie boucle), 646 (exploration clairsemée), 648 et 649 (les deux famines du tiers lointain), 2438
  (trésor à deux nutriments, base de non-régression prise à 05807ab). Aucun essai d'allocation R2 en échec.
- Les neuf essais de ce lot passent en CI (ok 1057 à 1065, dont (2) au rang 1058).
- Le run précédent (ec04519, 50596991096) : 2 624 essais, 2 618 passent, les mêmes six échecs ; l'écart de 9 essais est
  l'essai de ce lot.

## 11. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j4/contre-l11-5.md (verdict « renvoyé » : un majeur, D1 ; huit mineurs, m1 à m8). Même agent
du lot L11, tâche 5. Branche `j4`, partie de 12c749f (le commit de la contre-épreuve). Tous les temps sont pris **sous
charge**, sous `nice -n 19`, au plus deux processus lourds à la fois. Cadence des décisions 52 et 53 : au conteneur, les
essais touchés et nommés ; la suite complète lue dans la CI de la poussée (§ 11.7).

### 11.1 Commits

| Commit | Contenu |
|---|---|
| be26362 | essai d'abord, tests/j4-ecran-noir.test.mjs seul (+210) : essais (10) à (18) ajoutés, aucun d'avant changé ; vu échouer : 18 essais, 13 passent, 5 échouent ((12), (15), (16), (17), (18)) |
| 21e3fbf | le code : ecran-j4.js, hud.js (une ligne déplacée), rencontres-j4.js, politiques-ecran-actes34.js, politiques-ecran.js (une ligne), src/jeu/page.js (une ligne) |
| 0f60ba8 | essai d'abord (19), seul ; vu échouer (attendu `[1200]`, obtenu `[]`) |
| 10d7a84 | le code : src/interface/automates/ecran.js (option `premiereTrame`), src/jeu/principal.js (une ligne), tools/sondes/noir-ecran-l115.mjs (une ligne) |
| 160b24c | essai de garde (20), ajouté après le code : il prend des mutations de 10d7a84 et de 21e3fbf qui survivaient à (18) et (19) (§ 11.3) |
| le commit « v2 : L11-5, corrections après contre-épreuve, rapport et registre » | cette section, les retouches citées du rapport (§ 2, § 6 E3, § 8, § 9), docs/v2/j4/verif-noir-l11-5-ecran-corrige.jsonl, la ligne du registre |

Les deux commits d'essai qui ôtent une ligne n'ôtent qu'une ligne de commentaire de l'en-tête (`git show 0f60ba8 160b24c
-- tests/ | grep '^-[^-]'` : deux lignes `//`). Essais (10), (11), (13) et (14) passent dès be26362 : le code d'avant était
juste, c'est l'essai qui manquait ; ils sont montrés utiles par les mutations qu'ils prennent (§ 11.3).

### 11.2 Défauts, reproduction et correction

**D1 (majeur) : critères mal numérotés.** Reproduit : le § 8 rangeait « lecteurs des champs neufs » sous J4-59 volet 1,
« objectif chiffré » sous J4-61, « la politique à l'écran gagne » sous J4-65 ; au cahier du J4, J4-59 volet 1 est « la
politique à l'écran de chaque lieu […] joue par gestes, avec `tools/arene-ecran.mjs`, et gagne », seuil « 10 graines sur
10 » ; J4-61 (a) « 100 % des entrées neuves du format ont un lecteur et une ligne d'essai » ; J4-62 se mesure « à 823 ×
707, à 1 400 × 966 et en portrait », points (a) à (f) ; J4-65 porte « sur les trames du Siphon et du Couvercle », lots
L14 et L15. Et `grep -rn "cellulesM\|GJ_ODORAT\|GJ_EXTRACT\|GJ_PLAFOND" src/interface/` à 12c749f ne trouvait que le mappage
de lecteur-trame.js. **Corrigé** : (1) le tableau du § 8 est réécrit sous les numéros du cahier : J4-59 volet 1 « non :
0 sur 10 » ; J4-61 (a) « non tenu à la livraison », tenu après corrections pour ce que la logique écrit au Noir ; J4-62
« en partie », avec ce qui manque ((e), le portrait, 1 400 × 966 en essai) ; J4-64 « non » ; J4-65 « sans objet au
Noir ». (2) Lecteurs neufs dans src/interface/ecran-j4.js : `cellulesMDe(vue, i)` (champ 60 : CM_MT, CM_SAT, CM_STOCK) et
`gisementJ4De(vue, g)` (champ 64 : nature, odorat / 10, extractible, plafond / 6 000) ; ligne d'essai (17), vue échouer à
be26362 (`cellulesMDe is not a function`). (3) Les chemins : src/jeu/page.js et src/jeu/principal.js (§ 2 points 4 et 9,
et la fin du § 2, retouchés). Forme d'avant du tableau du § 8 :

> | J4-59 volet 1 (Noir) : lecteurs des champs neufs | oui | essais (1), (2) ; m2 |
> | J4-61 (Noir) : objectif chiffré, sans nombre de 4 chiffres | oui | essai (3) ; captures 1 et 2 |
> | J4-62 (Noir) : Menace dès 0:00, bulle d'Azur, bulle de l'Œil | oui pour la Menace et la bulle d'Azur ; bulle de l'Œil sur trame fabriquée seulement | essais (4), (8) ; capture 1 |
> | J4-64 (Noir) : puce et feuille de l'Œil, cône | sur trames fabriquées seulement (l'Œil n'existe pas) | essais (6), (7) |
> | J4-65 (Noir) : la politique à l'écran gagne sur ses graines | non : 0 sur 10 | § 3 ; m4 |
> | Le noir et les odeurs à l'écran | oui | essai (5) ; captures 1 et 2 |
> | Captures aux quatre moments | 2 sur 4 (0:00 et la fin, perdue) | § 4 |

**m1 : M2 (vus et reliées échangés) survivait.** Reproduit par la mutation dans une copie jetable : (1) la passe, car vus
= reliées = 0 à sa trame. **Corrigé** par l'essai (10) : `colonnesObjectifActes34` sur un état fabriqué (vus 5, reliées
1) rend `[20, 512, 20, 6, 5, 1, 802, 7200]`, relu par `objectifActes34De`. M2 prise par (10).

**m2 : X1, X4, X6, X7 survivaient.** Reproduites, chacune passait les 9 essais. **Corrigé** : (11) `dansCone` sur 200
positions et directions tirées (générateur fixe), contre la formule du § 3.12.2 (au moins 20 dedans, 20 dehors, 100 avec
le terme y non nul) : J4-63 (c) contre la formule ; (12) l'ordre du panneau Menace sur une trame qui porte à la fois une
annonce (prélèvement), un scalpel daté, un raid, Azur et la Vigilance ; (13) la vue observée remet à −1 les natures non
vues à chaque lecture ; (14) avec le bit de l'Œil déjà posé dans les vues sauvées, plus de bulle de l'Œil et le bit
gardé (J4-62 d). (12) a trouvé un défaut vrai : la menace d'Azur passait **avant le raid** (attendu `raid`, obtenu
`azur` à be26362) ; corrigé dans src/interface/hud.js : la ligne de renvoi `menaceActes34` est déplacée après la boucle
du raid (1 ligne ôtée, 1 ajoutée), d'où l'ordre : annonce de la trame, scalpel daté, raid, Azur, Vigilance.

**m3 : la Menace d'Azur ne s'éteignait jamais.** Reproduit par l'essai (15) à be26362 (une trame dont la ligne d'Azur
au champ 23 est vidée rend encore la menace). **Corrigé** dans ecran-j4.js, `menaceActes34` : elle suit Azur au champ 23
par le repère d'Azur du J3 (`creerSuiviAzur`, `suivreAzur`, `repereAzur`, `etatAzur` de vue-ecran.js, décision 138 b) ;
elle s'éteint quand l'état n'a plus `SO_VIVANT` ou quand Azur, déjà vue, n'a plus de ligne (dévorer retire ses
cellules) ; tant qu'Azur n'a jamais été vue, elle reste (elle est « dans le noir »). Et src/jeu/page.js ne la pose plus
pour tout lieu d'acte 3 ou plus, mais pour le lieu qui a une `vue` (seul noir.json en a une) : `Number.isFinite(lieu.vue)`
au lieu de `lieu.acte >= 3` (une ligne). Mesuré hors essai, graines 1 et 4 (sonde hors dépôt) : Azur est vue au champ 23
dès le tic 2 220 (graine 1) et 1 775 (graine 4), état 3 (vivante, épargnée), jusqu'à la fin ; la menace reste donc
allumée dans ces parties, comme le veut la règle choisie (au directeur, § 11.6).

**m4 : l'événement 100 lu comme une case.** Reproduit : rencontres-j4.js prenait (a1, a2) pour (x, y). **Corrigé** :
l'ancre est la case du site a1 au champ 41 si sa vocation est l'Œil (7), sinon celle du gisement a2 au champ 7, sinon le
panneau d'objectif ; l'en-tête cite la forme d'avant. Essai (16), vu échouer à be26362.

**m7 : première décision au tic 1 259, mesure hors des outils.** Reproduit : la sonde rejouée décidait au tic 1 259 sur
les dix graines. Deux causes, chacune vue par un essai : la politique (`decide` ne prend pas le tic 1 200) et l'automate
(src/interface/automates/ecran.js filtre la trame par `decide` avant d'appeler la politique). **Corrigé** sans toucher
scripte.js : `creerPolitiqueEcranActes34` décide la première trame qu'elle voit (essai (18), vu échouer : 0 commande au
lieu de 4) ; l'automate prend l'option `premiereTrame` (défaut faux : les lieux d'avant ne changent pas), passée au Noir
par src/jeu/principal.js et par la sonde (essai (19), vu échouer ; (20) garde qu'ensuite rien ne se décide hors des fins
de pouls). Rejoué : première décision au tic 1 200 sur les dix graines (§ 11.4). La cause de la graine 4 est cherchée
(sonde hors dépôt, mêmes commandes du Scripté et de l'écran) : le Scripté appelle au tic 1 200 en (75, 50), (57, 28),
(40, 72), (78, 82), puis (92, 66) au tic 1 499 ; l'écran joue au tic 1 201 (74, 48), (55, 30), (41, 72), (78, 83), puis
(58, 30) au tic 1 500 : le bruit des gestes (± 12 px) déplace les cibles d'appel, et la partie diverge. **Refusé en
partie** : la mesure par `tools/arene-ecran.mjs` et `tools/verifier-ecran.mjs` ; arene-ecran ne joue que les lieux de
l'acte I (`lireLieuJ2`) et refuse tout lieu de l'acte II (`verifierLieuEcran` lève toujours) ; le Noir n'y entre pas ;
la sonde du Noir prend de verifier-ecran ses `seuilsPartie`, `libelleCommande` et `compterRefus`, comme la sonde du Dédale
au J3 (tools/sondes/dedale-ecran-l24.mjs). Étendre arene-ecran aux actes III et IV est un outil du cahier à changer :
au directeur.

**m5 (« sur 8 » contre « / 6 ») et m6 (champ 44 contre champ 73)** : refusés ici, au directeur (E1, E2, § 9 points 2
et 5) ; la contre-épreuve les classe elle-même « au directeur » ; changer l'un ou l'autre touche le contrat de la trame
ou le texte du lieu, ce qui demande une décision (cahier du J4, § 6.2 : rien ne s'invente en silence).

**m8 (l'Œil hors de ce que la trame porte)** : refusé ici. La feuille et la puce ne peuvent lire « les gisements révélés
par cet Œil » ni sa direction tant que la logique n'a pas l'Œil : la vocation 7 n'est pas dans VOCATIONS_SITE, le champ
71 et l'événement 100 ne sont pas écrits (point 4 de L11-1b, § 9 point 1) ; la portée de 25 cellules est la constante du
§ 3.12.2. Rien de plus ne peut être lu de la trame sans une règle neuve dans la logique : au directeur (L11-1c).

### 11.3 Mutations (copie jetable /home/user/l115c-mut, worktree détaché, rendue à son texte après chacune ; script hors dépôt)

Sur tests/j4-ecran-noir.test.mjs seul, sous `nice -n 19`.

| Mutation | Où | Résultat |
|---|---|---|
| M2 vus et reliées échangés (nommée, survivait) | objectifs-actes34.js | prise par (10) |
| X1 signe du terme y du cône (survivait) | ecran-j4.js | prise par (11) |
| X4 Azur avant les annonces de la trame (survivait) | hud.js | prise par (12) |
| X4b Azur avant le raid (forme d'avant de 21e3fbf) | hud.js | prise par (12) |
| X6 natures non remises à −1 (survivait) | vue-observee-actes34.js | prise par (13) |
| X7 `let vu = 0` (survivait) | rencontres-j4.js | prise par (14) |
| Z1 menace sans le champ 23 ; Z2 sans `SO_VIVANT` ; Z3 sans le suivi ; Z4 posée à tout acte ≥ 3 | ecran-j4.js, page.js | chacune prise par (15) |
| Z5 ancre (a1, a2) prise pour une case ; Z6 ancre sans le site | rencontres-j4.js | chacune prise par (16) |
| Z7 colonnes du champ 60 échangées ; Z8 odorat sans / 10 ; Z9 plafond sans / 6 000 | ecran-j4.js | chacune prise par (17) |
| Z10 première trame non décidée (politique) | politiques-ecran-actes34.js | prise par (18) |
| Z11 `premiere` jamais remise à faux (politique) | politiques-ecran-actes34.js | **survivait à (18)** ; prise par (20), ajouté pour elle |
| Z12 première à chaque trame (automate) | automates/ecran.js | prise par (20) |
| Z13 option `premiereTrame` ignorée (automate) | automates/ecran.js | prise par (19) et (20) |

19 mutations, 19 prises (Z11 après l'ajout de (20)). Copie rendue propre (`git status` vide), puis retirée.

### 11.4 La politique à l'écran, rejouée après les corrections

Commande : `nice -n 19 node tools/sondes/noir-ecran-l115.mjs --graines 1-10` (à 10d7a84 ; 5 à 12 s par graine, sous
charge) ; relevé : docs/v2/j4/verif-noir-l11-5-ecran-corrige.jsonl.

| Graine | Issue | Avancement | Révélés / reliées | 1re calcite | 1re décision | Commandes jouées par gestes | Avant (§ 3) |
|---|---|---|---|---|---|---|---|
| 1 | perdu, finDatee, 7 199 | 0,45 | 8 / 0 | jamais | 1 200 | appeler 9 | perdu, finDatee ; 1re décision 1 259 |
| 2 | perdu, finDatee, 7 199 | 0,45 | 8 / 0 | jamais | 1 200 | appeler 10 | idem |
| 3 | perdu, finDatee, 7 199 | 0,45 | 8 / 0 | jamais | 1 200 | appeler 11 | idem |
| 4 | perdu, plusDeCoeur, 4 888 | 0,15 | 2 / 0 | jamais | 1 200 | appeler 5 | perdu, plusDeCoeur, 5 513 |
| 5 | perdu, finDatee, 7 199 | 0,45 | 8 / 0 | jamais | 1 200 | appeler 9 | perdu, finDatee (7 révélés) |
| 6 | perdu, finDatee, 7 199 | 0,45 | 8 / 0 | jamais | 1 200 | appeler 11 | perdu, finDatee (pioche) |
| 7 | perdu, finDatee, 7 199 | 0,45 | 8 / 0 | jamais | 1 200 | appeler 10, pioche 1 | perdu, finDatee (pioche) |
| 8 | perdu, finDatee, 7 199 | 0,45 | 8 / 0 | jamais | 1 200 | appeler 9, pioche 1 | perdu, finDatee |
| 9 | perdu, plusDeCoeur, 5 581 | 0,45 | 6 / 0 | jamais | 1 200 | appeler 9 | perdu, finDatee (8 révélés) |
| 10 | perdu, finDatee, 7 199 | 0,45 | 7 / 0 | jamais | 1 200 | appeler 11 | perdu, finDatee (7 révélés) |

**0 victoire sur 10, comme avant** ; 0 geste manqué, 0 commande directe, 0 refus. La graine 4 perd toujours son cœur, et
la graine 9 le perd à son tour (5 581) : les parties changent toutes dès la première décision avancée ; la cause relevée
à la graine 4 est le bruit des gestes (§ 11.2 m7). J4-59 volet 1 reste **non atteint** : l'Œil manque.

### 11.5 Essais touchés et vérificateur

- `nice -n 19 node --test tests/j4-ecran-noir.test.mjs` à 160b24c : 20 sur 20.
- Essais touchés après 21e3fbf (73 fichiers : chaque fichier de tests/ qui importe un module touché, plus tests/j4-*,
  frontière, chevauchements-u1, verifier-ecran) : 707 essais, 706 passent ; 1 échec, J4-72 (a) (« commit hors tâche »
  be26362 : le registre n'inscrivait pas encore les commits de correction ; levé par la ligne du registre, rejoué en § 11.7).
- Essais touchés après 10d7a84 (33 fichiers, liste hors dépôt, autour de l'automate à l'écran et de la page : dont
  automate-ecran-*, chevauchements-u1, frontière, verifier-ecran, j4-ecran-noir) : 311 sur 311 (346 s, sous charge).
- Les commandes de fin (vérificateur, registre, essais nommés) sont au § 11.7.

### 11.6 Au directeur (en plus du § 9)

1. **m5** : « sur 8 » (écran) ou « sur 6 » (gabarit du § 5.2, ligne de goal()) : une seule forme à arrêter.
2. **m6** : garder le champ 44 pour l'objectif 20 ou ouvrir le champ 73 `lieuJ4` du § 3.3 ; avant L12.
3. **m3** : la règle d'extinction choisie suit la décision 138 b du J3 (repère d'Azur) : la menace s'éteint quand Azur est
   morte ou, déjà vue, a disparu du champ 23 (dévorée) ; elle reste tant qu'Azur est vivante, même épargnée, et passe
   après le raid et avant la Vigilance. À confirmer.
4. **m7** : `tools/arene-ecran.mjs` et `tools/verifier-ecran.mjs` ne jouent aucun lieu au-delà de l'acte I ; la mesure du
   Noir est une sonde, sur le précédent du Dédale. Étendre l'arène aux actes III et IV ? Les graines 4 et 9 perdent leur
   cœur par le bruit des gestes.
5. **L'Œil dans la logique** (m8, J4-59 volet 1, J4-64) : point 1 du § 9, inchangé.
6. Le conseil `&automate=scripte` de src/jeu/page.js passe encore par la porte `decide` (première trame non décidée) :
   non touché (hors du défaut renvoyé).
7. Portrait et Économie (E5, E6), et J4-62 (e) (chevauchements du Noir) : inchangés.

### 11.7 Commandes de fin et CI de la poussée (décision 53)

- `nice -n 19 node --test tests/j4-pilotage.test.mjs tests/j4-ecran-noir.test.mjs` avec la ligne du registre : 28 essais,
  28 passent (J4-72 (a) compris, levé par la ligne du registre).
- `node tools/verif-j4.mjs --taches` : ok, aucune violation, une attente (« L11-5 » : la contre-épreuve « non tenu »,
  jusqu'à la seconde contre-épreuve) ; `--codes` : ok, 10 tables.
- `nice -n 19 npm run verifier` : « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 248
  fichiers, syntaxe correcte ».
- La suite complète, lue dans la CI de la poussée de 3f00889 (le commit du rapport) : run « Vérification » 50610841496,
  événement push, job `verifier` 156166602552, conclusion `failure` (10:02 à 10:39 UTC, environ 37 min) ; lu par
  `gh api repos/drake-calahan/plasmode/actions/runs?branch=j4`, puis `…/actions/runs/50610841496/jobs` et
  `…/actions/jobs/156166602552/logs`. `npm run verifier` y dit « recalages : 1 lieu livré, 0 clé changée, toutes
  inscrites » et « vérification : 248 fichiers, syntaxe correcte ». **2 644 essais, 2 638 passent, 6 échecs**, exactement
  les six dettes nommées : 526 (coupe de tronc contournée), 527 (vraie boucle), 646 (exploration clairsemée), 648 et 649
  (les deux famines du tiers lointain), 2449 (trésor à deux nutriments, base de non-régression prise à 05807ab) ; aucun
  essai d'allocation R2 en échec. Les 20 essais de tests/j4-ecran-noir.test.mjs passent (ok 1057 à 1076). Avant
  (12c749f, run 50607522078, job 156156141624) : 2 633 essais, 2 627 passent, les mêmes six échecs ; l'écart de 11 est
  celui des essais (10) à (20).
