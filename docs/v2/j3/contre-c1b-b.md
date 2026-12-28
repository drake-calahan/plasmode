# Seconde contre-épreuve de la tâche C1b du J3 (C1-4, C1-5)

Tâche éprouvée : les corrections de C1b après sa première contre-épreuve (contre-c1b.md, commit 4d63916, renvoyé pour les
majeurs D1 et D2, mineurs m1 à m7). Commits : 2239e9d (essais seuls) et 3225317 (rapport, lot-c1.md § 11, et registre).
Cadre : décision 70 (f) du § 0.10 (une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante) et
décision 71 (ordre : C1b, puis C2). Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit de C1.

Copies de travail (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-c1b-b, à 3225317 : copie propre (npm test, verifier, verif-j3, sondes) ;
- /tmp/contre-c1b-b-jet, à 3225317 : copie jetable des mutations. Le code y est celui de 4d63916 (`git diff --stat
  4d63916 3225317` ne touche que deux fichiers d'essais et deux documents) ; les trois fichiers d'essais
  (changement-type, tissus-passifs, tissu-types) y sont pris soit à 4d63916 (« avant »), soit à 3225317 (« après »).
  Après chaque mutation, `git checkout -- .` ; `git status --short` vide à la fin de chaque série.

Scripts (scratchpad, dossier cc1b-b) : muter.py, muts.sh, sonde-g.sh ; journaux npmtest.log, muts-avant.txt,
muts-apres.txt, muts-miennes-avant.txt, muts-miennes-apres.txt. Sondes reprises de la première contre-épreuve (dossier
cc1b) : sondes.mjs, sonde-e.mjs, sonde-f.mjs. Toutes les durées sont prises **sous charge** (4 cœurs partagés,
`nice -n 19`, au plus deux processus lourds) et ne font pas verdict. Aucun run de CI lancé.

**Verdict : tenu.** Chaque correction est reproduite. D2, m1, m2 et m3 étaient des essais manquants : les essais neufs de
2239e9d prennent chacune des mutations qui survivaient (32 sur 32 avec les essais d'avant ; 1 ou 2 échecs avec ceux
d'après). D1 est corrigé dans le rapport et le registre : J3-04 est « au directeur », non plus « atteint ». Les refus
de l'auteur sont justifiés par le cahier, et les décisions 66 à 71 n'en tranchent aucun. Il ne reste aucun défaut
bloquant ni majeur. Restent des mineurs, déjà au directeur (m4 à m6) ou inscrits (m7), et un mineur neuf, n1 : une
remise à 0 partielle de sansContact survit, faute d'un contact repris bref.

## 1. Ordre des commits : l'essai précède la correction

| Point | Constat | Commande |
|---|---|---|
| Contenu des commits | 2239e9d ne touche que tests/changement-type.test.mjs (+38) et tests/tissus-passifs.test.mjs (+64), sans aucune ligne retirée ; 3225317 ne touche que docs/v2/j3/lot-c1.md (+139) et docs/v2/j3/taches.md. Aucun code n'a changé : la correction est l'essai lui-même. | `git show --stat 2239e9d 3225317` ; `git diff --stat 4d63916 3225317` |
| Aucun essai retiré, affaibli ni renommé | L'essai « J3-04, points 1 et 2 » garde son titre ; il est prolongé de 400 tics, et sa forme d'avant (6947dd6, arrêt au premier retour) est citée en commentaire. Les trois autres essais sont neufs. | `git show 2239e9d -- tests/` |
| verif-j3 --taches | `"ok": false` pour une seule violation, la « contre-épreuve tardive » de T2 (7ece9fa après 3b74829), antérieure à C1b et imputée par la décision 70 (f) à l'ordonnancement ; aucun « commit hors tâche » ; en attente : P0-2, et C1-4, C1-5 (la contre-épreuve « non tenu », que cette ligne-ci relève) ; excusée : 09a7fe2 (décision 69 f). | `nice -n 19 node tools/verif-j3.mjs --taches` à 3225317 |

## 2. Défauts de la première contre-épreuve : reproduction, correction, mutation

Mutations (muts.sh) : chacune seule, dans la copie jetable, sur les trois fichiers d'essais (`node --test
--test-concurrency=2`). Le texte remplacé est celui de la première contre-épreuve (muter.py de cc1b, repris à
l'identique).

| Mutation | Essais de 4d63916 | Essais de 3225317 (ceux de 2239e9d) |
|---|---|---|
| aucune | 32 sur 32 | 36 sur 36 |
| `signe` : `+ e` au lieu de `− e` dans `manqueType` (transport.js) | 32 sur 32 (survit) | **2 échecs** : les deux essais neufs « J3-03, appétit du chantier » (allèle S 1,8 ; cuirasse vers organe) |
| `oubliStress` : stress non remis à 0 sans contact (contact.js) | 32 sur 32 (survit) | **2 échecs** : « J3-04, points 1 et 2 » (« tic 611 : stress revenu à 0 hors contact », attendu 0, obtenu 310) et l'essai neuf du contact coupé puis repris |
| `oubliSans` : sansContact non remis à 0 au contact | 32 sur 32 (survit) | **1 échec** : l'essai neuf du contact coupé puis repris |
| `oubliGrenierT` : grenierT non remis à 0 quand l'usage repasse use0 (tissu.js) | 32 sur 32 (survit) | **1 échec** : l'essai neuf de l'usage interrompu |
| `ordre` : compterContacts avant le calcul de cK | (prise à la première contre-épreuve) | 2 échecs (points 1 et 2 ; contact coupé puis repris) |
| `seuilQ02` : seuil de Q à 0,2 (parametres.js) | 32 sur 32 (survit) | 36 sur 36 (survit, m4, attend la décision 11 reprise) |

Défaut par défaut :

- **D1 (majeur), J3-04 porté atteint.** Reproduit sur 3225317 : `nice -n 19 node sondes.mjs /tmp/contre-c1b-b a` donne,
  pour un front d'une colonne, Q = 1, demande au tic 179, type au tic 308, 6 cuirasses sur 6 ; pour e = 2, 3 et 5, Q de
  0,2167 à 0,26, aucune demande, 0 sur 6. **Corrigé dans le rapport** : lot-c1.md § 11.4, « État de J3-04 : au
  directeur (point 1), points 2 à 6 tenus » ; le § 10 porte en tête la note « Corrigé après la contre-épreuve (§ 11.4) :
  J3-04 n'est pas atteint … le lot C1 n'est pas fini avant la décision » ; la ligne de C1-4, C1-5 au registre dit « au
  directeur (J3-04 non atteint …) » ; criteres.json garde J3-04 « a faire ». La mesure de l'auteur pour la décision est
  reproduite : sous `seuilQ02`, la même sonde donne pour e = 2, 3, 5 la demande au tic 179 et le type aux tics 305, 302
  et 300, 6 sur 6, et e = 1 reste à 179 et 308.
  *Refus de la refonte de l'essai du point 1 : justifié.* La décision 11 (§ 0.3, adoptée au § 0.8) est écrite « seuil Q
  ≥ 0,5 …, mesuré sur les scènes de J3-04, puis gardé ou changé par décision » : la contre-épreuve elle-même demandait
  la refonte « après la décision ». Les décisions 66 à 71 du § 0.10 ne touchent ni à la décision 11 ni à J3-04 (lu :
  66 Détour, 67 Premier contact, 68 points de T2, 69 points de T1, 70 points de C1a, 71 ordre). Écrire l'essai
  maintenant figerait un côté de la contradiction (§ 6.2 de la partie 1). Ce n'est plus un défaut de la tâche : c'est
  une décision attendue.
  *Reste :* le § 10.3 commence encore par « Fait. » ; la note en tête du § 10 et le § 11.4 le corrigent, ce n'est pas un
  défaut.
- **D2 (majeur), remise à 0 de stress non gardée.** Reproduit : `sonde-e.mjs` propre `69:6 310:2 699:0 709:6`, stress
  final 0 ; sous `oubliStress` `… 699:0 980:2 989:0 1115:2 … 1761:2 1769:0`, stress final 400. **Corrigé** : prise (2
  échecs, tableau ci-dessus). L'essai vérifie l'absence de cuirasse et de demande de cuirasse, non que le front « reste
  ordinaire » comme le demandait l'attendu : la gaine vient d'elle-même au passage du tic 709 sur le code propre (règle
  du point 4, veines à D > 25), ce que la sonde montre. L'écart avec l'attendu est donc justifié. Mes deux variantes
  partielles de la même remise à 0 sont prises aussi (§ 3).
- **m1, sansContact non remis à 0 au contact.** Prise (1 échec). Une variante partielle survit : n1 (§ 3).
- **m2, grenierT non remis à 0.** Prise (1 échec), et ma variante partielle aussi.
- **m3, signe de mtEcart dans manqueType.** Prise (2 échecs), et ma mutation du plancher du manque aussi.
- **m4, seuil de Q à 0,2.** Survit encore (36 sur 36), comme l'auteur l'écrit. *Refus justifié* : la scène qui le borne
  est celle du front adossé, qui attend la décision 11 reprise.
- **m5, demande de cuirasse jamais retirée.** Reproduit : `sonde-f.mjs` donne `69:6 311:2 499:0 509:6` (rivale tuée au
  tic 200, cuirasse au tic 311 sans contact). *Refus justifié* : retirer la demande est une règle neuve (§ 6.2 de la
  partie 1) ; la proposition est écrite au § 11.5. Le choix « une demande en cours n'est jamais remplacée » est désormais
  dit au rapport.
- **m6, événement typeEnAttente (code 38).** Reproduit : `grep -rn typeEnAttente src/logique` ne trouve que la fonction
  (tissu.js l. 91). L'événement est bien écrit au cahier (§ 2.3 de la partie 1 : « Une attente de plus de 20 pouls est
  publiée comme événement typeEnAttente » ; § 3.2 : 38 typeEnAttente), mais le compte des pouls d'attente demande un
  état par cellule que le cahier ne déclare pas (seul le bit 7 du champ 37 dit l'attente). *Renvoi justifié* au
  directeur, avec J3-19 au lot C2 (décision 70 c) ; il reste un mineur ouvert de J3-03.
- **m7, essai de 6504be4 commis après son code d72a641.** Reproduit : `git log --oneline 6947dd6..6504be4` donne 6504be4
  puis d72a641. Inscrit au § 11.5 ; les essais des corrections viennent seuls (2239e9d), sans code après eux.

## 3. Mes mutations

Les mêmes remises à 0 sous une forme partielle, pour voir si les essais neufs tiennent sur la valeur, pas seulement sur
l'oubli complet ; et le plancher du manque.

| Mutation | Essais de 4d63916 | Essais de 3225317 |
|---|---|---|
| `stressDecroit` : hors contact, stress baisse de 10 au lieu de revenir à 0 | 32 sur 32 | **2 échecs** (points 1 et 2 ; contact coupé puis repris) |
| `stressGardeJusquauRetour` : stress remis à 0 seulement quand sansContact atteint 300 | 32 sur 32 | **1 échec** (contact coupé puis repris : « [0, 200] ») |
| `grenierTMoitie` : grenierT divisé par 2 au lieu de 0 quand l'usage repasse use0 | 32 sur 32 | **1 échec** (usage interrompu) |
| `manqueSansPlancher` : `manqueType` rend d sans le plancher 0 | 32 sur 32 | **1 échec** (cuirasse vers organe : le chantier de P diffère) |
| `sansMoitie` : au contact, sansContact divisé par 2 au lieu de 0 | 32 sur 32 | **36 sur 36 : survit** (n1) |

**n1 (mineur, neuf).** L'essai neuf de m1 reprend le contact pendant 200 tics, soit 20 pas : une remise à 0 partielle de
sansContact y retombe à 0 et passe. La différence est pourtant jouée dès qu'un contact repris est bref. Sonde g
(sonde-g.sh, essai ajouté à la copie jetable, non commis) : front devenu cuirasse au tic 311, contact coupé 280 tics,
repris un seul pas (10 tics), coupé de nouveau. Propre : sansContact = 0 après le pas repris, retour au tic 899 (puis
gaine au 909). Sous `sansMoitie` : sansContact = 140, retour au tic 759, 140 tics trop tôt, contre la lettre du point 2
(« après 300 tics sans contact »). *Attendu* : un contact repris d'un seul pas dans l'essai de m1 (ou un essai voisin) ;
au lot suivant qui touche ces essais, avant C2 si l'agent de C2 les reprend. Ce n'est ni bloquant ni majeur : le code
est juste, et l'oubli complet est pris.

## 4. Suite complète et vérifications

- `nice -n 19 npm test` à 3225317 : `# tests 1600`, `# pass 1594`, `# fail 6`, 813 s sous charge. Les six échecs sont
  exactement la dette nommée : 342 et 343 (coupe de tronc contournée, vraie boucle), 440 (exploration clairsemée), 442
  et 443 (les deux famines du tiers lointain), 1510 (« trésor : à deux nutriments … base de non-régression prise à
  05807ab »). Aucun intermittent R2 d'allocation.
- `nice -n 19 npm run verifier` : « vérification : 189 fichiers, syntaxe correcte », code 0.
- Après l'ajout de ma ligne au registre : `node --test tests/verif-j3.test.mjs tests/criteres-j3.test.mjs`, 29 sur 29.
  `verif-j3 --taches` : toujours la seule violation de T2 (contre-épreuve tardive, antérieure à C1b) ; C1-4, C1-5 passe
  en attente « contre-épreuve sans commit dans l'historique », car ma ligne ne peut pas porter son propre hash. La
  tâche suivante le reporte, comme pour les contre-épreuves d'avant. Je n'écris aucun autre hash dans la case : verif-j3
  lirait le premier qu'il trouve.

## 5. Ce qui va au directeur (inchangé par cette contre-épreuve)

Les points du § 11.4 et du § 11.5 de lot-c1.md, reproduits ici, attendent une décision avant que C2 et les vocations
s'appuient sur J3-03 et J3-04 : lecture du point 1 de J3-04 (demande ou type au tic près) et seuil de la décision 11
(mesure : 0,2 donne la cuirasse aux fronts adossés aux tics 300 à 305) ; retrait d'une demande de tissu passif (m5) ;
compteur d'attente et événement 38 (m6) ; et, du § 10.6, le blocage du périssable sur tout paiement en P, la gaine à
D > 25 sur toute veine, le grenier inatteignable sans montage. Par la décision 70 (f), C2 peut suivre cette seconde
contre-épreuve tenue ; J3-04 reste « au directeur » tant que la décision 11 n'est pas reprise.

Coût de cette contre-épreuve : environ 1 heure-cœur estimée (npm test 813 s à 3 processus, 22 séries de mutations de
36 essais à 2 processus, sondes), sous charge.
