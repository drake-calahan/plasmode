# Contre-épreuve de la tâche L11-5 (lot L11, étape 5 : l'écran U1 du Noir et sa politique à l'écran)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-5 (cahier du J4, § 8 règle 3). Copie propre :
`git worktree add --detach /tmp/contre-l11-5 ab10c25` (tête de `j4` à l'ouverture : `git ls-remote origin j4` donne
`ab10c25c…  refs/heads/j4`). L'essai d'abord rejoué dans deux copies à da8606c et à 8239808 ; les mutations dans une copie
jetable à ab10c25, rendue à son texte après chacune ; toutes retirées à la fin. Tous les temps sont pris **sous charge**
(4 cœurs partagés avec la file de `j3`, qui faisait tourner deux `verif-carmin.mjs` ; charge d'une minute de 2,5 à 6,9),
sous `nice -n 19`, au plus deux processus lourds à moi à la fois. Cadence de la décision 53 : au conteneur, les essais
touchés et nommés ; la suite complète lue dans la CI des poussées (§ 6). Les sondes et scripts de cette contre-épreuve sont
hors dépôt.

**Verdict : renvoyé.** Ce que l'auteur mesure se reproduit : l'essai précède le code (9 essais, 0 passe à da8606c et à
8239808), les 9 essais passent, 133 fichiers d'essais touchés passent (1 278 sur 1 278), la sonde de la politique à
l'écran se rejoue **au bit près, hors temps** (0 sur 10), la CI des deux poussées n'a que les six de la dette, le
vérificateur est correct ; 11 mutations nommées sur 12 sont prises, et une au moins de chacune de mes familles (signe,
ordre, oubli d'état). Reste **un majeur**, D1 : le rapport range ses preuves sous de mauvais numéros de critères et donne
pour atteints, sous ces numéros, des critères du cahier qui ne le sont pas (J4-59 volet 1 « oui » alors que la politique
à l'écran gagne 0 graine sur 10 ; J4-61 (a) sans lecteur pour le champ 60 ni pour trois colonnes du champ 64 ; J4-62 sans
le portrait, sans 823 × 707 ni chevauchements). S'y ajoutent huit mineurs (m1 à m8), dont une mutation nommée survivante
et quatre des miennes.

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| da8606c | tests/j4-ecran-noir.test.mjs seul (+273) | essai d'abord. Rejoué dans une copie à ce commit : `nice -n 19 node --test tests/j4-ecran-noir.test.mjs` donne 9 essais, 0 passe, 9 échouent (modules ecran-j4.js, lentilles-j4.js, rencontres-j4.js absents ; « une menace d'Azur datée du départ » ; champ 44 à 0 au lieu de 20 ; `creerPolitiqueEcran : lieu « noir »` refusé). Le titre (« vu échouer, 9 sur 9 ») est exact |
| 8239808 | le même essai (+7 −4) | refonte avant le code de (8) : la ligne d'Azur du champ 23 est fabriquée au lieu d'être cherchée dans la première trame ; la forme d'avant est citée en commentaire (« assert.ok(azur > 0, 'Azur au champ 23') »). Ce que (8) éprouve (la bulle d'Azur, une fois) n'est pas affaibli : l'assertion ôtée portait sur la logique (Azur au champ 23 avant d'être vue), non sur l'écran. Rejoué : 9 essais, 0 passe |
| df0e45a | 19 fichiers de src/, tools/ et docs/v2/trame.md | le code ; aucun essai touché |
| f9c1025, ab10c25 | docs/ seul (rapport, relevé, 4 captures, registre) | — |

`git diff --stat ec04519 ab10c25 -- tests/ assets/ src/logique/lieux/*.json` : seul tests/j4-ecran-noir.test.mjs (+276).
Aucun essai d'avant n'est touché ; aucune donnée de lieu n'est changée. Dans src/logique/, trois retouches :
objectifs-actes34.js (+14, `colonnesObjectifActes34`), trame-format.js (+2, OA_VUS, OA_RELIEES, OA_LISTE), trame.js (+2 :
import et ligne d'appel). Aucune règle du corps ni du jeu n'est neuve ; la trame change de contenu au champ 44 (m6).

Fichiers chauds (règle 8) : hud.js +4 (import, trois renvois d'une ligne), lentilles.js (import, une ligne d'appel, l'option
`noir = false` ajoutée à la ligne de déstructuration), observer.js +2, vue-observee.js +2, politiques-ecran.js (import, la
ligne `default` réécrite en renvoi), page.js +3 −1 net, principal.js 11 lignes (3 imports, 8 lignes d'une ligne chacune).
Fusion d'essai : `git merge-tree --write-tree --name-only ab10c25 origin/j3` (origin/j3 = 746716e) donne deux conflits,
src/logique/organes/sites-organe.js et tests/outils-diagnostic.test.mjs ; les mêmes deux à ec04519, avant le lot. L11-5
n'ajoute aucun conflit ; `git diff 61ab479 origin/j3` est vide sur hud.js, lentilles.js, observer.js, vue-observee.js,
politiques-ecran.js, page.js et principal.js.

## 2. Essais et mutations

Essais, à ab10c25, sous `nice -n 19` :

- `node --test tests/j4-ecran-noir.test.mjs` : 9 sur 9 (dans la suite touchée).
- essais touchés, choisis par moi : chaque fichier de tests/ qui importe un module touché par le lot (hud.js, lentilles.js,
  observer.js, vue-observee, politiques-ecran, page.js, principal.js, trame.js, trame-format, objectifs-actes34, ecran-j4,
  lentilles-j4, rencontres, textes/acte3, lecteur-trame), plus tests/j4-*, frontiere, verifier-ecran et chevauchements-u1 :
  **133 fichiers, 1 278 essais, 1 278 passent, 0 échec**, 632 s sous charge (`node --test --test-concurrency=2 <les 133>`).
  L'auteur : 65 fichiers, 519 sur 519.

Mutations, une à la fois dans la copie jetable ; d'abord tests/j4-ecran-noir.test.mjs, puis, si elle survit, 32 fichiers
élargis (tests/j4-ecran-noir, j4-trame, j4-objectifs, j4-noir, observer*, hud*, trame-format, trame-j2, trame-j3,
rencontres-u1, menace-u1e, azur-u1, lentilles*, lentille-traces*, page*, politiques, automate-ecran-*, chevauchements-u1,
frontiere : 247 essais).

| Mutation | Fichier | Résultat |
|---|---|---|
| M1 (nommée) champ 44 laissé à 0 au type 20 (ligne d'appel neutralisée) | trame.js | prise : (1), (2), (3), (9) |
| M2 (nommée) vus et reliées échangés | objectifs-actes34.js | **survit** (9 sur 9, puis 247 sur 247) : m1 |
| M3 (nommée) liste comptée à n | objectifs-actes34.js | prise : (1), (2), (3) |
| M4 (nommée) odeur lue aux bits 0 à 3 | ecran-j4.js | prise : (2), (5), (9) |
| M5 (nommée) ligne d'Éveil gardée | hud.js | prise : (3) |
| M6 (nommée) menace d'Azur ôtée | hud.js | prise : (4) |
| M7 (nommée) voile sur une cellule révélée | lentilles-j4.js | prise : (5) |
| M8 (nommée) odeur en or | lentilles-j4.js | prise : (5) |
| M9 (nommée) cône à cos 0,5 | ecran-j4.js | prise : (6) |
| M10 (nommée) étiolé lu actif | textes/acte3.js | prise : (7) |
| M11 (nommée) bulle de l'Œil sans l'événement | rencontres-j4.js | prise : (8) |
| M12 (nommée) vue observée sans le champ 61 | vue-observee-actes34.js | prise : (9) |
| X1 (signe, à moi) `ax * dx + ay * dy` devient `ax * dx - ay * dy` dans `dansCone` | ecran-j4.js | **survit** (247 sur 247) : m2 |
| X2 (signe, à moi) temps restant `o.fin - vue.tic` devient `vue.tic - o.fin` | ecran-j4.js | prise : (3) |
| X3 (ordre, à moi) objectif 20 écrit avant celui de l'acte II (qui remet le champ à 0) | trame.js | prise : (1), (2), (3), (9) |
| X4 (ordre, à moi) menace d'Azur rendue avant les annonces de la trame et les scalpels datés | hud.js | **survit** (247 sur 247) : m2 |
| X5 (oubli d'état, à moi) bulle de l'Œil montrée sans poser son bit des vues | rencontres-j4.js | prise : (8) |
| X6 (oubli d'état, à moi) natures de la vue observée non remises à −1 à chaque lecture | vue-observee-actes34.js | **survit** (247 sur 247) : m2 |
| X7 (oubli d'état, à moi) bit de l'Œil des vues sauvées oublié à la création (`let vu = 0`) | rencontres-j4.js | **survit** (247 sur 247) : m2 |

Pourquoi M2 survit : l'essai (1) compare les colonnes 4 et 5 aux comptes de l'évaluation à la trame qui suit la première
plus 121 tics ; rejoué hors essai (graine 1, même suite d'appels), la logique y a `{"tic":1322,"vus":0,"reliees":0}` :
les deux comptes sont égaux, l'échange est invisible. Aucun autre essai ne lit ces colonnes avec des comptes différents.

## 3. La politique à l'écran et la grammaire U1, graines 1 à 10

Ma sonde (hors dépôt) rejoue la boucle de tools/sondes/noir-ecran-l115.mjs (partie lancée seule au porté type, politique
à l'écran, gestes bruités à 12 px, 823 × 707) et lit en plus, à chaque trame, `hud.bandeau(vue, 0, { j2: true })` :
la ligne chiffrée contre `etatObjectif` de la logique au même tic, et tout texte de l'objectif, du panneau et de
l'économie contre `/\d{4,}|\d[  ]\d{3}/`. 108 s pour les dix graines, sous charge.

- **Relevé de l'auteur rejoué au bit près** (gagne, issue, avancement, vus, reliées, calcite, première décision,
  soumises, jouées, manques, directes ; seul `temps` diffère) : 0 victoire sur 10 ; 9 parties à `finDatee` (7 199), la
  graine 4 à `plusDeCoeur` (5 513) ; avancement 0,45 (0,15 à la graine 4) ; vus 8, sauf 7 aux graines 5 et 10 et 2 à la
  graine 4 ; reliées 0 partout ; aucune calcite vue ; première décision au tic 1 259 partout ; pioche 1 aux graines 6 et
  7 ; 0 directe, 0 geste manqué.
- **J4-62 (a) et (c), au niveau du modèle du bandeau, à 823 × 707** : sur 58 316 trames, la ligne est présente à chaque
  trame dès la première (tic 1 200, le 0:00 du joueur), elle égale les comptes de la logique à chaque trame (0 écart), et
  au tic 1 500 (300 tics de jeu) elle dit « 2 sur 8 » aux graines 1 et 6, « 1 sur 8 » ailleurs, comme la logique ; aucun
  nombre de quatre chiffres. Ce point dépasse ce que l'auteur a mesuré (une trame, une graine) ; il ne couvre ni
  1 400 × 966 ni le portrait ni les chevauchements (D1).

## 4. Captures

Les quatre PNG de docs/v2/j4/captures/l11/ sont regardés ; le banc n'est pas rejoué (Chromium non relancé ici). Ce qu'ils
montrent est ce que le rapport décrit (§ 4 du rapport) : panneau Objectif or « Le noir · Révéler 6 gisements · Gisements
révélés 0 sur 8 · calcites reliées 0 sur 2 · Temps restant 10:00 » et panneau Menace rouge à 1 400 × 966 ; odeurs en
octogones violets sur les neuf gisements odorants ; à la fin, « 8 sur 8 · 0 sur 2 », barre à 45 %, et la Menace « Azur
dans le noir » encore là au-dessus de la feuille « Le cœur d'Azur ne tient plus » (m3) ; en portrait, aucun panneau U1, la
ligne coupée sur trois lignes, la moitié basse vide, et à la fin la carte repoussée dans le coin haut droit (E6 de
l'auteur). Deux moments sur quatre seulement, comme dit.

## 5. Défauts

**D1 (majeur) : critères mal numérotés et donnés atteints sans la mesure du cahier.** Le tableau du § 8 du rapport et la
liste de ses critères rangent les preuves sous des numéros qui ne sont pas ceux du cahier (§ 2.5 et § 2.6) :

- « J4-59 volet 1 (Noir) : lecteurs des champs neufs : oui ». Au cahier, J4-59 volet 1 est « la politique à l'écran de
  chaque lieu […] joue par gestes, avec `tools/arene-ecran.mjs`, et gagne », seuil « 10 graines sur 10 ». Mesuré et
  rejoué : 0 sur 10. Ce critère est donc donné atteint alors qu'il est manqué.
- « J4-65 (Noir) : la politique à l'écran gagne : non ». Au cahier, J4-65 porte sur les annonces, ondes et refus « sur
  les trames du Siphon et du Couvercle », lots L14 et L15 : sans objet au Noir.
- « J4-61 (Noir) : objectif chiffré » : c'est J4-62 (a) et (c). Le vrai J4-61 (a) exige que « 100 % des entrées neuves du
  format ont un lecteur et une ligne d'essai ». Pour le Noir, le champ 60 (`cellulesM` : CM_MT, CM_SAT, CM_STOCK) et les
  colonnes GJ_ODORAT, GJ_EXTRACTIBLE et GJ_PLAFOND du champ 64 n'ont aucun lecteur dans src/interface/ (`grep -rn
  "cellulesM\|GJ_ODORAT\|GJ_EXTRACT\|GJ_PLAFOND" src/interface/` ne trouve que le mappage de lecteur-trame.js) : non
  tenu.
- « J4-62 (Noir) : Menace dès 0:00, bulles : oui ». J4-62 se mesure « à 823 × 707, à 1 400 × 966 et en portrait »,
  points (a) à (f), dont (e), « aucun chevauchement neuf (`rectanglesToile`) ». Aucun essai ne joue le Noir dans
  tests/chevauchements-u1.test.mjs (`grep -n noir` vide) ; le portrait n'a pas de panneau U1 (captures 3 et 4, E6) ; la
  puce de la notion neuve (Œil) n'existe que sur trames fabriquées. (a) et (c) tiennent au niveau du bandeau sur les
  graines 1 à 10 (§ 3), le reste non.

Reproduction : lire le cahier du J4, J4-59 (volet 1), J4-61, J4-62 et J4-65, puis le § 8 de docs/v2/j4/lot-l11-5.md.
Attendu : chaque ligne sous son numéro du cahier ; J4-59 volet 1 « non (0 sur 10) » ; J4-61 (a) « non » tant que le
champ 60 et les trois colonnes du champ 64 n'ont pas de lecteur ; J4-62 « en partie » avec ce qui manque ; J4-65 « sans
objet au Noir ». Le rapport cite aussi src/interface/page.js et src/principal.js : ce sont src/jeu/page.js et
src/jeu/principal.js.

**m1 (mineur) : la mutation nommée M2 survit** (§ 2). L'essai (1) devrait comparer les colonnes 4 et 5 à une trame où
vus ≠ reliées (une vue fabriquée suffit, ou une trame tardive d'une partie jouée).

**m2 (mineur) : quatre de mes mutations survivent.** X1 : (6) n'éprouve le cône qu'avec d = (1, 0), si bien que le terme
ay·dy est toujours nul ; J4-63 (c) demande 200 positions tirées. X4 : aucun essai n'a à la fois une annonce de la trame et
la menace d'Azur, l'ordre dit au rapport (« après les annonces de la trame et les scalpels datés ») n'est pas éprouvé. X6 :
(9) ne lit pas les natures des gisements non vus. X7 : J4-62 (d), « une seule fois par sauvegarde », n'est pas éprouvé pour
l'Œil (aucun essai ne recrée les bulles avec le bit de l'Œil déjà posé).

**m3 (mineur) : la Menace « Azur dans le noir » ne s'éteint jamais.** `menaceActes34` (ecran-j4.js) ne lit pas la trame ;
rejoué hors essai (première trame de la graine 1, souches vidées, aucune cellule d'Azur) : `marqueurMenace` rend encore
`{"genre":"azur","titre":"Azur dans le noir"}`. La capture noir-1400-02-fin la montre au-dessus de « Le cœur d'Azur ne
tient plus ». `ecranDuLieu` (page.js) la pose pour tout lieu d'acte 3 ou plus qui a Azur, non pour le seul Noir, et elle
passe avant le raid et la Vigilance. Attendu : la menace suit Azur (vivante, non dévorée) et n'est posée qu'au Noir.

**m4 (mineur) : l'événement 100 est lu comme une case.** Le § 3.4 donne `oeilRevele` 100 {site, gisement} ;
rencontres-j4.js ancre la bulle, faute d'Œil au champ 41, en (a1, a2) pris pour (x, y), et l'essai (8) fabrique
a1 = a2 = 57 comme des coordonnées. Attendu : l'ancre lue du site a1 (champ 41) ou du gisement a2 (champ 7).

**m5 (mineur, au directeur) : « sur 8 » à l'écran, « / 6 » dans la logique.** La ligne de goal() du lot L11-2
(`ligneObjectifActes34`, objectifs-actes34.js) dit « Gisements vus n / 6 » ; l'écran dit « Gisements révélés n sur 8 », et
les pastilles comptent 8 pour un but de 6 ; le gabarit du § 5.2 dit « 3 sur 6 », le § 3.12.2 dit « 6 gisements sur 8
révélés ». E2 de l'auteur ; une seule forme est à arrêter.

**m6 (mineur, au directeur) : champ 44 au lieu du champ 73.** Le § 3.3 réserve l'objectif courant des actes III et IV au
champ 73 `lieuJ4` (partie 4) ; le lot écrit le type 20 dans le champ 44, documenté jusque-là « Objectif de l'acte II :
types 7 à 12 (0 partout sinon) ». Le choix est déclaré (E1, trame.md, commentaires) et ne change pas la taille de la
trame ; il change le contrat d'un champ sans décision.

**m7 (mineur) : J4-59 volet 1 mesuré hors de ses outils.** Le cahier nomme `tools/arene-ecran.mjs` et
`tools/verifier-ecran.mjs` ; le lot mesure par une sonde à lui (tools/sondes/noir-ecran-l115.mjs), et la première décision
tombe au tic 1 259 au lieu de 1 200 (E3), cause possible de la graine 4 perdue à `plusDeCoeur` quand le Scripté y
survit ; non cherché par l'auteur, ni ici.

**m8 (mineur) : le noir et l'Œil hors de ce que la trame porte.** La feuille de l'Œil compte les gisements du champ 7 à
25 cellules (non ceux révélés par cet Œil, comme le demande le § 5.5), la puce dit toujours « 25 cases » (constante), le
cône n'est pas dessiné ; tout cela est déclaré (E4) et tient à l'Œil absent de la logique.

## 6. Suite complète en CI (décision 53)

Relue par `gh api repos/drake-calahan/plasmode/actions/runs?branch=j4`, puis `…/runs/<id>/jobs` et `…/jobs/<id>/logs` :

| Poussée | Run « Vérification » (push) | Job | Essais | Passent | Échecs |
|---|---|---|---|---|---|
| f9c1025 | 50600719688 | 156134783894 (8:15 à 8:44 UTC) | 2 633 | 2 627 | 6 : 526, 527, 646, 648, 649, 2438 |
| ab10c25 | 50603583344 | 156143782474 (8:45 à 9:14 UTC) | 2 633 | 2 627 | 6 : 526, 527, 646, 648, 649, 2438 |

Les six échecs sont, mot pour mot, les six de la dette nommée (coupe de tronc contournée, vraie boucle, exploration
clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … base de non-régression prise à
05807ab ») ; aucun intermittent R2. Les neuf essais du lot passent (ok 1057 à 1065, dans les deux journaux). Le
vérificateur y dit « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » et « vérification : 248 fichiers,
syntaxe correcte » ; au conteneur, `nice -n 19 npm run verifier` donne les mêmes deux lignes. `node tools/verif-j4.mjs
--codes` : ok, 10 tables ; `--taches` : ok, aucune violation, une attente (« L11-5 : aucune contre-épreuve inscrite »),
levée par la ligne de cette contre-épreuve.

## 7. Au directeur

1. D1 : renvoyer le tableau des critères du rapport sous les numéros du cahier (J4-59 volet 1 non atteint, 0 sur 10 ;
   J4-61 (a) non tenu sans lecteur du champ 60 et des colonnes 1 à 3 du champ 64 ; J4-62 en partie ; J4-65 sans objet).
2. m1 et m2 : un essai pour chacune des cinq mutations survivantes.
3. m3 : la Menace d'Azur doit-elle s'éteindre quand Azur est dévorée ou morte (proposition : oui, lue au champ 23) ?
4. m5 et m6 : « sur 8 » ou « sur 6 » ; champ 44 ou champ 73. Les deux sont à trancher avant L12, qui écrit son objectif.
5. L'Œil d'abord (point 1 du § 9 du rapport, confirmé : aucune calcite vue sur 58 316 trames) ; sans lui J4-59 volet 1,
   J4-64 et les captures « première calcite », « premier Œil » et « fin gagnée » ne peuvent être tenus.
