# Contre-épreuve du lot C1 du J3, seconde partie (c1b)

Tâche éprouvée : C1-4 et C1-5 (cahier du J3, décisions 70 b et 71 ; partie 1, J3-03 et J3-04 ; décision ouverte 11 du
§ 0.3, adoptée au § 0.8), commits e4ee510 à 8b57330 sur `j3`, rapport docs/v2/j3/lot-c1.md § 10. Agent : l'agent des
contre-épreuves, qui n'a écrit aucun commit de C1. Copie propre : `git worktree add --detach` à 8b57330
(/tmp/contre-c1b) ; copie jetable à 8b57330 (/tmp/contre-c1b-jet) pour rejouer les essais aux commits d'essais et poser
les mutations, remise au propre (`git checkout -- .`) après chacune. Toutes les durées sont prises **sous charge**
(4 cœurs partagés, `nice -n 19`) et ne font pas verdict. Mes sondes (sondes.mjs, sonde-e.mjs, sonde-f.mjs) et mon poseur
de mutations (muter.py, muts.sh) sont à moi ; je n'ai employé aucun script de l'auteur.

**Verdict : renvoyé.** J3-03 est reproduit (6 points sur 6, 11 essais sur 11). J3-04 est porté « atteint, 6 sur 6, au
tic près pour les points 1 à 3 » ; les points 2 à 6 sont reproduits, mais le point 1 ne l'est pas dans sa lettre (D1), et
une mutation d'oubli d'état qui fait se recuirasser sans contact un front séparé passe tous les essais (D2). Sept mineurs
(§ 6). Les points « au directeur » du rapport (§ 10.6) sont reproduits par mes propres sondes (§ 4) : ils ne sont pas
des défauts de la tâche, mais ils disent que, sous les paramètres du cahier, aucun tissu passif ni organe payé en P ne
vient dans une partie.

## 1. npm test, npm run verifier, Vérification en CI

| Mesure | Valeur | Commande |
|---|---|---|
| npm test, tête 8b57330 | `# tests 1596`, `# pass 1590`, `# fail 6`, `# skipped 0`, `# todo 0` ; 776 s sous charge | `nice -n 19 npm test` dans /tmp/contre-c1b |
| Les six échecs | exactement la dette nommée : 340 « une coupe de tronc est contournée … », 341 « la coupe d'une vraie boucle … », 438 « l'exploration sans cible reste clairsemée … », 440 et 441 « famine, à +180 s, le tiers lointain … » (graines 1 à 5 et 1 à 20), 1506 « trésor : à deux nutriments … base de non-régression prise à 05807ab » ; aucun intermittent R2 | idem |
| npm run verifier | code 0, « vérification : 189 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| Vérification en CI de 8b57330, relue par `gh api` | run 48894225575 (push), tâche 150368419513 : 1596 / 1590 / 6 ; run 48894230968 (pull_request), tâche 150368439064 : 1596 / 1590 / 6 ; dans les deux, les mêmes numéros 340, 341, 438, 440, 441, 1506 et « 189 fichiers, syntaxe correcte » | `gh api repos/…/actions/runs?branch=j3`, puis `…/runs/<id>/jobs` et `actions/jobs/<id>/logs` |
| verif-j3 --taches, à 8b57330 | rouge, code 1 : une violation, « contre-épreuve tardive » de T2 (7ece9fa après 3b74829), antérieure à C1b ; en attente : P0-2 et C1-4, C1-5 ; excusée : 09a7fe2 (décision 69 f) | `nice -n 19 node tools/verif-j3.mjs --taches` |

Le rapport dit « aucun run de CI » : vrai des essais et des batteries ; la poussée de 8b57330 a lancé les deux
Vérifications ci-dessus, que budget.md ne compte pas (même usage qu'aux lots précédents).

## 2. Essais avant leur code

`git log -p 120f7ac..8b57330` : e4ee510 et c183b64 ne touchent que tests/changement-type.test.mjs, 9d96262 que
tests/etat.test.mjs, 6947dd6 que trois fichiers d'essais ; le code vient dans 91a7153 et d72a641, qui ne touchent aucun
essai ; 6504be4 ajoute un essai **après** son code (déclaré par l'auteur, § 6, m7). Chaque message finit par les deux
lignes d'attribution. Rejoués dans la copie jetable, chaque fichier sur le commit qui l'introduit (script vu-echec.sh) :

```
e4ee510 tests/changement-type.test.mjs : # tests 10 # pass 0 # fail 10
c183b64 tests/changement-type.test.mjs : # tests 11 # pass 0 # fail 11
9d96262 tests/etat.test.mjs : # tests 12 # pass 11 # fail 1   (not ok 10 - scène de tous les champs …)
91a7153 tests/changement-type.test.mjs : # pass 11 # fail 0 ; tests/etat.test.mjs : # pass 12 # fail 0
6947dd6 tests/tissus-passifs.test.mjs : # tests 7 # pass 0 # fail 7
6947dd6 tests/ordre.test.mjs (motif « ordre du J2 ») : # tests 2 # pass 1 # fail 1 (not ok 1 - … étapes neuves à leur place)
6947dd6 tests/etat.test.mjs : # tests 12 # pass 11 # fail 1 (scène de tous les champs)
d72a641 tests/tissus-passifs.test.mjs : # pass 7 # fail 0 ; 6504be4 : # pass 8 # fail 0
```

L'essai de 6504be4, sur la mutation de l'auteur « le transport sans le grenier » (cR sans le facteur du grenier) posée
par moi : `not ok 8 - J3-04, point 3 : le transport lit la capacité de réserve doublée du grenier` (7 sur 8). Le
rapport dit vrai.

Refontes lues : tests/ordre.test.mjs ajoute `tissusPassifs` entre `intentions` et `contacts` et cite la forme d'avant ;
tests/etat.test.mjs étend la liste des « notions d'après » de la scène de tous les champs (K = 1, acte I) à `typeCible`,
`stress`, `sansContact`, `grenierT`, avec les formes d'avant citées et l'essai qui les voit changer : même motif que
`typeTissu` et `mtEcart[0]` au premier passage de C1 ; la scène exige toujours que les exclus soient dans l'instantané.
L'essai du point 6 de J3-03 a été changé avant son code (c183b64) : sa forme d'avant (la bande sans cœur, sous le
périssable, devait devenir organe en 900 tics) est citée en commentaire, et ce qu'elle ne pouvait tenir va au directeur
(§ 4, A1) ; ce n'est pas un essai vert affaibli.

## 3. Critères portés, rejoués

### 3.1 J3-03, changement de type payé au chantier

`nice -n 19 node --test tests/changement-type.test.mjs` (via la tête et via le rejeu à 91a7153) : 11 sur 11. Lu point par
point contre le cahier (§ 2.3 et J3-03) :

1. 10 cellules à m = 1, chantier de P à 0,5 chacune : 5 P pris (1e-12), mt = [1,5 ; 0,5], aucun S pris. Tenu.
2. Cuirasse → ordinaire à m = 1 et m = 0,7 : la réserve reçoit m, mt[P] revient à 0. Le kyste ne paie ni ne rend. Tenu.
3. `changerComposition` à [1,8 ; 0] : mt inchangé dans trois cellules de types différents, matière inchangée ; le tissu
   épaissi ensuite prend 1,8 S par unité (compte `construit`). Décision 70 b tenue.
4. Chantier[P] = 0 : la cellule reste ordinaire, aucun S pris, `typeEnAttente` vrai ; à K = 3, 300 tics joués, matière
   exacte à chaque tic. Le bit 7 du champ 37 vient avec J3-19 au lot C2 (décision 70 c) : `typeEnAttente` le fournit.
5. 0,49 × 10 : rien ; 0,5 × 10 : tout au même appel ; loi du minimum à deux nutriments sous la composition 1,8 (0,3 S et
   0,5 P, ou rien). Tenu.
6. Matière exacte par k à chaque tic, sans et sous périssable, et mt = comp(type)·m à chaque tic. Tenu.

### 3.2 J3-04, tissus passifs

`nice -n 19 node --test tests/tissus-passifs.test.mjs` : 8 sur 8. Code lu contre le § 2.4 : compteurs avancés aux tics ≡ 1
dans `etapeContacts` après le calcul de `cK` de ce contact (et, contact inactif, `compterContacts(monde, 0)`) ; étape
`tissusPassifs` au bloc 1/s après `intentions` (ordre des § 3.3 et § 5.3 du cahier) ; indicateurs q et qualité
Q = 0,65·moyenne + 0,35·min des q bornés des voisines vivantes de l'organisme, bascule si Q ≥ 0,5 ; `TISSUS_PASSIFS`
reprend les seuils du cahier (180, 300, 600, 6, 0,05, 0,1, 0,1, 25, 0,65, 0,35, 0,5).

- **Point 1 : non reproduit dans sa lettre (D1).** Le cahier : « devient cuirasse au premier passage 1/s qui suit 180
  tics de contact, et pas avant », scène `sceneContact` à K = 2. Ce qui est tenu au tic près est la **demande** (tic 179,
  aucune avant). Le **type** vient au paiement de 1 P par unité au chantier : tic 308 dans ma sonde (sondes.mjs a, e = 1,
  graine 7), 310 dans la scène de l'auteur. Et la géométrie que nomme le cahier (`sceneContact` : deux barres de 20 × 5
  cellules, un front de 5 cellules adossé au corps) ne donne **aucune** cuirasse sous la décision 11 : un front adossé a
  Q = 0,26 (0,2167 aux bouts), sous 0,5 (§ 4, A2). L'essai passe parce que sa scène dessinée est un corps d'une seule
  colonne (Q = 1), la seule épaisseur où la cuirasse vient. L'auteur dit les deux faits (§ 10.6, points 2 à 4), mais
  porte le critère comme atteint.
- Point 2 : le retour au premier passage qui suit 300 tics sans contact (calculé depuis le tic de séparation) et m P
  rendu par cellule (1e-12) : tenu. Mais seul le premier retour est jugé (D2).
- Point 3 : grenier au passage du tic 599, pas avant, les 8 cellules au passage même, Rc × 2, retour au passage du tic
  609 ; distance de Chebyshev 6 lue (seule x = 9 bascule) ; le transport lit Rc × 2 (essai de 6504be4). Tenu, avec le
  montage déclaré (usage tenu à 0,02, veines tenues à D = 1, Qm = 0).
- Point 4 : plaque 3 × 3 tenue à D = 30, gaine au passage du tic 9. Tenu.
- Point 5 : l'avancée seule au contact (stress ≥ 180), voisines à q = 0, jamais cuirasse en 400 tics. Tenu.
- Point 6 : la cellule organe au front reste organe sans demande 600 tics, ses voisines deviennent cuirasse. Tenu.

### 3.3 Divergences D-n, greps rejoués

`grep -l "composition"` sur les trois fichiers : les trois ; `grep -l "typeTissu\|typeCible" tests/*.mjs` :
changement-type, etat, jumelle, tissu-types, tissus-passifs ; `grep -l "perteCellule\|perissable" tests/*.mjs` : dix
fichiers dont changement-type et perissable-p. Conforme au § 10.4 du rapport.

## 4. Les points « au directeur », reproduits par mes sondes

Scènes à moi, closes de murs, K = 2, acte II, graine 7 (sondes.mjs ; `nice -n 19 node sondes.mjs /tmp/contre-c1b a|b|c|d`) :

| Sonde | Résultat | Rapport |
|---|---|---|
| A1, b : bande de 8 avec cœur, demande d'organe au tic 10 | sans périssable : premier organe au tic 134, tous au tic 142 ; perte[P] = 0,0174 (défaut du cahier) : **aucun** en 3 000 tics, chantier / manque de la cellule 3 au tic 1 000 = 0,998265 | 134, 142, aucun, 0,998267 : reproduit |
| A1, c : la même bande, demande de **cuirasse** posée au tic 10 | sans périssable : 138 et 145 ; sous périssable : **aucune** en 3 000 tics (0,998266) | la cuirasse aussi est bloquée : reproduit |
| A2, a : front de 6 au contact d'une rivale de souche 3, corps de 1, 2, 3, 5 colonnes, 600 tics, morsure coupée | e = 1 : Q = 1, demande 179, type 308, 6 cuirasses sur 6 ; e = 2, 3, 5 : Q = 0,2167 ; 0,26 ; 0,26 ; 0,26 ; 0,26 ; 0,2167, aucune demande, 0 sur 6 ; matière à 7e-16 | Q de 0,217 à 0,260 : reproduit |
| A3, d : bande nourrie de 8 sur gisements, sans montage, 1 800 tics | usage de 0,0031 à 3,8779 ; grenierT au plus 40 ; aucun grenier ; 8 gaines sur 8 | grenier inatteignable, gaine partout : reproduit |

Ce que cela veut dire pour la partie (constat, pas défaut de la tâche) : sous les paramètres du cahier, une demande de type
qui coûte du P n'aboutit jamais (organe des vocations à venir, cuirasse) et laisse le chantier tirer du P qui périt ; une
cuirasse ne vient qu'à un corps d'une cellule d'épaisseur ; le grenier ne vient pas ; la gaine vient sur toute veine.
Rien de cela ne se règle sans décision (règle neuve ou seuils du § 2.4).

## 5. Mutations

Une à la fois dans la copie jetable (muter.py ; muts.sh rejoue tests/changement-type, tests/tissus-passifs et
tests/tissu-types, 32 essais, `--test-concurrency=2`) ; chaque survivante rejouée ensuite sur huit autres fichiers
(coeur-repu, expression, perissable-p, plafond, rivale, contact, etat, jumelle : 100 essais).

| Mutation | Genre | Résultat |
|---|---|---|
| `compterContacts(monde, 1)` appelé avant le calcul de `cK` de ce contact (cK du contact d'avant) | ordre, à moi | **prise** : not ok 26, « J3-04, points 1 et 2 … » (31 sur 32) |
| `manqueType` : `SC[tc][k]·mi + e` au lieu de `− e` (l'appétit de type quand mtEcart ≠ 0) | signe, à moi | **survit** (32 sur 32, 100 sur 100) : m3 |
| `compterContacts` : `stress` non remis à 0 sans contact | oubli d'état, à moi | **survit** (32 sur 32, 100 sur 100) : D2 |
| `compterContacts` : `sansContact` non remis à 0 au contact | oubli d'état, à moi | **survit** (32 sur 32, 100 sur 100) : m1 |
| `tissusPassifs` : `grenierT` non remis à 0 quand l'usage repasse use0 | oubli d'état, à moi | **survit** (32 sur 32, 100 sur 100) : m2 |
| seuil de Q à 0,2 | de l'auteur | **survit** (32 sur 32), comme le rapport le dit : m4 |
| cR du transport sans le facteur du grenier | de l'auteur | **prise** par l'essai de 6504be4 (§ 2) |

Le cahier ne nomme aucune mutation aux critères J3-03 et J3-04. L'effet de la survivante D2, montré (sonde-e.mjs : front
d'une colonne, rivale tuée au tic 400, 1 500 tics) — propre : `69:6 310:2 699:0 709:6`, stress final 0 ; muté :
`69:6 310:2 699:0 980:2 989:0 1115:2 1119:0 1242:2 1249:0 1371:2 1379:0 1501:2 1509:0 1631:2 1639:0 1761:2 1769:0`,
stress final 400 : le front séparé redevient cuirasse toutes les 130 tics environ, sans aucun contact, et aucun essai ne
le voit (l'essai des points 1 et 2 s'arrête au premier retour).

## 6. Défauts

- **D1 (majeur).** J3-04 est porté atteint (« 6 points sur 6, au tic près pour les points 1 à 3 ») alors que son point 1
  n'est pas tenu dans sa lettre : le type cuirasse vient au tic 308 (310 chez l'auteur), pas au passage du tic 179 ; et
  sur la géométrie que nomme le cahier (front adossé à un corps épais, `sceneContact`), aucune cuirasse ne vient sous la
  décision 11 (Q = 0,26). L'essai tient le point 1 sur la demande et sur un corps d'une colonne. Attendu : J3-04 inscrit
  « au directeur » (point 1, avec la lecture proposée et la mesure de la décision 11), non « atteint », jusqu'à la
  décision ; après elle, l'essai du point 1 refondu sur la lecture décidée, avec un front adossé dans les scènes.
- **D2 (majeur).** La remise à 0 de `stress` hors contact n'est gardée par aucun essai : la mutation qui l'oublie passe
  les 132 essais rejoués, et fait se recuirasser sans contact un front séparé (§ 5). Attendu : l'essai des points 1 et 2
  vérifie que le front séparé reste ordinaire après son retour (au moins 300 tics de plus) et que `stress` est revenu à
  0 ; la mutation doit le faire échouer.
- m1 (mineur). `sansContact` non remis à 0 au contact : survit (aucun contact interrompu dans les scènes). Attendu : un
  contact coupé puis repris avant 300 tics ne fait pas revenir la cuirasse.
- m2 (mineur). `grenierT` non remis à 0 quand l'usage repasse use0 : survit. Attendu : un usage tenu sous use0 interrompu
  par un passage au-dessus repart de 0 (600 tics continus).
- m3 (mineur). Le signe de mtEcart dans `manqueType` (transport) : survit ; l'appétit d'un changement de type depuis un
  type non ordinaire (cuirasse → organe) ou sous un allèle de composition n'est jamais joué dans des tics. Attendu : un
  essai du besoin du chantier avec mtEcart ≠ 0.
- m4 (mineur). Seuil de Q à 0,2 : survit (déclaré). Les scènes ne donnent que Q = 0 ou 1 ; la mesure du front adossé
  (0,2167 à 0,26) fournit la scène qui bornera le seuil quand la décision 11 sera reprise.
- m5 (mineur, au directeur). Une demande de cuirasse posée n'est jamais retirée : la rivale tuée au tic 200 (demande au
  tic 179), le front devient cuirasse au tic 311 sans contact, puis revient au tic 499 (sonde-f.mjs). Conséquence du
  Choix « une demande en cours n'est jamais remplacée » (§ 10.6, point 7), non dite ; sous le périssable, la demande
  pendante tire du P vers un chantier où il périt, sans fin.
- m6 (mineur, déclaré). L'événement `typeEnAttente` (code 38, après 20 pouls d'attente, § 2.3) n'est pas fait.
- m7 (mineur, déclaré). L'essai de 6504be4 est commis après son code (vu échouer sur sa mutation, § 2) ; verif-j3 ne le
  relève pas (le commit d'essai seul vient après le code dans la même tâche).

Diff lu ligne à ligne (src/logique/contact.js, corps.js, parametres.js, regles.js, tissu.js, transport.js ; modele.md) :
aucune donnée de lieu changée ; rien de src/interface ni de l'écran ; aucune allocation par tic (tableaux typés installés
par `installerTissusPassifs`, aucune fermeture ni tableau neuf dans `tissusPassifs`, `qualite`, `procheGisement`,
`changerTypes`) ; à K = 1 et avant l'acte II, rien ne bouge (retours anticipés ; manque de type nul sans demande, et le
besoin du transport reste celui du J2) ; les lectures non tranchées par le cahier sont toutes dites au § 10.6 du rapport
(stress continu, grenierT par passage, priorités entre tissus passifs, facteur du grenier multiplié à celui du Lobe). Les
relevés du rapport que j'ai refaits concordent (§ 4) ; aucun n'est recopié d'ailleurs.

## 7. Coût

Au conteneur, sous charge : npm test 776 s (trois fichiers à la fois), verifier, rejeux et mutations ≈ 0,9 heure-cœur
(estimée des durées × processus) ; aucun run lancé.

## 8. Fin

Copies retirées par `git worktree remove --force` (/tmp/contre-c1b et /tmp/contre-c1b-jet) après la copie de ce
rapport et du registre dans le dépôt.
