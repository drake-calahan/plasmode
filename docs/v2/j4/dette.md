# Dette de départ du jalon 4 (lot K4)

Reprise de la dette du J3 (docs/v2/j3/dette.md) à la tête de départ de `j4`, v2 = 61ab479, et de ce que le cahier du J4
date (§ 3.19). Rien n'y est ajouté sans décision ; chaque ligne dit d'où elle vient et quand elle échoit.

## 1. Les échecs permis de `npm test` (dette nommée, reprise du J3)

Six essais, nommés au cahier du J3 (docs/v2/j3/dette.md, § 1) et reconduits par la consigne du J4 : ce sont les seuls
échecs permis de `npm test`, avec au plus un échec intermittent d'allocation R2 (§ 1.1). Un échec se reconnaît à son nom,
pas à son numéro (les numéros glissent quand des essais s'ajoutent). Les deux essais de contournement de coupe sont dans
tests/coupe.test.mjs (`grep -ln "une coupe de tronc est contournée" tests/*.mjs`), non dans tests/emergence.test.mjs
comme l'écrit la table du J3 (docs/v2/j3/dette.md, l. 21 et 22, laissée telle quelle : fichier de j3).

| Essai | Fichier | Décision d'origine | Cause écrite (dette du J3) | Échéance |
|---|---|---|---|---|
| émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) | tests/coupe.test.mjs | 64 (d) du J2 | propriété d'émergence comparée au prototype graine par graine ; régression du pavage centré (décision 64 du J2) | au directeur (Z1 du J3 : levée ou arrêtée) |
| émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) | tests/coupe.test.mjs | 31 (a) du J2 | dette du J1 reprise sous les règles du J2, non levée | idem |
| émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype | tests/emergence.test.mjs | 64 (d) du J2 | propriété d'émergence comparée au prototype ; régression du pavage centré | idem |
| émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche … (graines 1 à 5) | tests/emergence.test.mjs | 31 (b) du J2 | dette du J1, non levée | idem |
| émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche … (graines 1 à 20) | tests/emergence.test.mjs | 31 (c) du J2 | dette du J1, non levée | idem |
| trésor : à deux nutriments, le cœur prélève chacun pour lui-même ; à 600 s, le trésor atteint au moins la base de non-régression prise à 05807ab (graines 1 à 3) | tests/tresor.test.mjs | 31 (d) du J2 | bissection écrite dans l'essai : passe à a7ef05d, échoue dès 05807ab | idem |

### 1.1 L'intermittent R2 d'allocation

Un des essais « R2 : la passe n'alloue rien après la 300e … » de tests/structures-moteur.test.mjs (« quand aucun
compilateur ne compile … » ou « lier … ») tombe parfois, chaque fois un autre, vert au jumeau du même commit
(docs/v2/j3/dette.md, § 1, « L'intermittent R2 d'allocation »). Au J4 : au plus un tel échec par passage de `npm test`,
rejoué seul pour le confirmer intermittent.

### 1.2 Recompte au départ du J4

Voir le rapport du lot K4 (docs/v2/j4/lot-k4.md, « Mesures ») : `nice -n 19 npm test` sur la tête du lot K4, ses échecs
nommés un à un.

## 2. Dette datée par le cahier du J4 (§ 3.19)

**Payé en tête du J4** (avant tout lot de lieu, ou juste après L11 sous le verrou de mesure) :

| Dette | Lot | Ce qui la paie | Coût prévu |
|---|---|---|---|
| Référence de coût à K = 3 (J3-105 jamais mesuré) | C0 | `tools/perf.mjs --j1 --K 3` et `tools/perf.mjs --fil --scene grandCorps --K 3 --cellules 7000`, au conteneur, sous `tools/verrou-mesure.mjs` | environ 1 heure-cœur ; **payée** par le lot C0 (docs/v2/j4/lot-c0.md, sous charge ; la mesure au substitut est datée au lot BC4) |
| J3-15 (a), K = 1, 8 % contre 2 % : le profil par étape de la décision 94 (b) n'a pas été fait | C0b (après L11, seule sous le verrou de mesure, décision ouverte 8) | profil par étape sur `sceneJeu` graine 7, tics 600 à 3 600, contre 61fcf38, voie 3 ; correction de l'étape en cause, ou preuve qu'aucune étape ne passe 2 % (le seuil va alors au directeur) | environ 3 heures-cœur |

**Daté** :

| Dette | Où elle échoit |
|---|---|
| J2-12 g et le raid : le coût de décision des rivales (avec la recherche incrémentale du côté isolé, décision 139 d du J3) | son lot de coût (C4) ; aucune règle des corps du J4 ne l'aggrave |
| J3-11 : le chargement au substitut demande le substitut (au conteneur, 1 200 tics se chargent en 0,147 s) | premier passage au banc du J4 (BC4) |
| Dette du banc ≤ entrée du J4 : J2-60 à J2-63, J2-70 à J2-79, J2-31, J2-43 | la partie du banc (BC4) |

## 3. Dette ouverte par le lot K4

| Dette | Pourquoi | Échéance |
|---|---|---|
| L'état porté type est « provisoire » (assets/arene/porte-type.json, src/jeu/porte-type.js) | § 3.18 : réécrit une fois, à la fusion qui livre L7 L'étau sur j3 | la fusion F-n qui porte L7 |
| Les héritages, le trésor apporté, les jetons et le Léviathan (souche 5) de l'état type n'ont pas d'octet dans le bloc de campagne (version 2) | le bloc version 3 est au lot H4 (§ 3.13.2) ; tests/j4-porte-type.test.mjs les nomme (CHAMPS_SANS_OCTET) et les vérifie perdus | H4 |
| Le volet (d) de J4-16 (même tic 0 au Noir) | Le noir n'existe pas au lot K4 ; l'essai refuse l'inscription du Noir livré tant que le volet n'est pas écrit | L11 |
| Les vocations 7 à 13 (§ 3.4) | elles vivent dans src/logique/organes/sites-organe.js avec leur organe (CODES_J4_A_VENIR de tools/verif-j4.mjs) | L11 à L16, chacune avec son organe |
