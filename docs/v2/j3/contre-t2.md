# Contre-épreuve de la tâche T2 du J3

Tâche éprouvée : T2 (cahier du J3, § 0.9, décisions 63 et 64 c à f ; relivraison des lieux de l'acte I, décision 62 d),
commits 4997924 à bd0c585 sur `j3`, branche d'essais `essais/t2-2026-12-11` (93ab6ff), run 48811256206, rapport
docs/v2/j3/lot-t2.md. Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit de T2.

Copies de travail :
- copie propre : `git worktree add --detach` à bd0c585 ;
- copie « avant » : aa17550 (le parent de 4997924), avec les essais de ae5000e (`git checkout ae5000e -- tests/`), puis
  ceux de bd168db et a6273ab ;
- copie jetable pour les mutations, à bd0c585, remise au propre après chacune (`git status --porcelain` vide à la fin
  de chaque série).

Toutes les durées citées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`, au plus deux processus lourds) et
ne font pas verdict. Mes recomptes sont faits par mes propres scripts sur les journaux du run, lus par `gh api`, et non
par les recomptes de l'auteur.

**Verdict : non tenu (renvoyé).** Les mesures de T2 sont toutes reproduites, au chiffre près. Mais l'outil de
vérification du lieu, `tools/verif-lampe.mjs --verdict`, n'a pas été refondu comme le fixe la décision 63 (f). Sur la
variante adoptée, il rend « manqué » (défaut majeur D1, § 6). S'y ajoutent cinq mineurs.

## 1. npm test, npm run verifier, journaux du run

| Mesure | Valeur | Commande |
|---|---|---|
| npm test, tête bd0c585 | `# tests 1543`, `# pass 1537`, `# fail 6`, `# skipped 0`, `# todo 0` ; 1 137 s sous charge | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la commande de `npm test`, deux fichiers à la fois) |
| Les six échecs | exactement ceux de la dette nommée : 327 « coupe de tronc contournée … », 328 « vraie boucle … », 422 « exploration sans cible reste clairsemée … », 424 et 425 « famine, à +180 s, le tiers lointain … » (graines 1 à 5 et 1 à 20), 1459 « trésor : à deux nutriments … base de non-régression prise à 05807ab » ; aucun intermittent R2 | idem |
| npm run verifier | code 0, « vérification : 188 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| Run 48811256206 | branche essais/t2-2026-12-11, tête 93ab6ff (parent ffd8625 ; `git diff --stat ffd8625 93ab6ff` : 26 fichiers, tous sous essais/), 21 tâches, toutes « success », 20 résumés « code=0 » | `gh api repos/…/actions/runs/48811256206/jobs` puis `actions/jobs/<id>/logs` (21 journaux) |
| Relevé commis contre les journaux | les 74 fichiers .jsonl et resume.jsonl de docs/v2/j3/batteries/t2-2026-12-11/ égalent, ligne pour ligne, les lignes « @@ » des journaux (les quatre J2-38-<lieu> réunissent les tranches du même lieu) : rien d'inventé ni de retouché | script à moi (parse.mjs puis comparaison JSON normalisée) |
| Dépense | occupation 1 586 s (somme des tâches) = 1,762 heure-cœur sur 4 vCPU ; somme des `temps` des résumés 4 899,9 s = 1,361 ; 25,77 + 1,762 = 27,53 sur 219 | `jq` sur jobs.json ; recompte des résumés |

Écart de méthode : un premier `npm test` lancé avec la concurrence par défaut (trois fichiers à la fois) a été arrêté
au bout de quatre minutes et relancé avec `--test-concurrency=2`, pour s'en tenir à deux processus lourds. Seul le second
passage compte.

## 2. Essais avant leur code

L'historique, lu dans `git log -p` :
- **essais seuls** : 4997924 et ae5000e ne touchent que tests/ (`git show --stat`) ;
- **code** : il vient dans ffd8625, avec les six journaux refigés de tests/donnees/ ;
- **refontes d'essais seuls, après le code** : e0f37f7, bd168db et a6273ab ;
- **code** : 8eb2ab0, dont l'essai (J2-43 b, tests/perf-j2.test.mjs) préexistait.

Rejoués :

```
copie avant (aa17550 + essais de ae5000e) :
nice -n 19 node --test --test-concurrency=1 tests/lampe-s8s.test.mjs tests/donnees-lieux.test.mjs tests/hud-j2.test.mjs tests/verif-lampe.test.mjs tests/verif-j3.test.mjs
# tests 81 / # pass 53 / # fail 28
(échouent : donnees-lieux 5, 11 ; hud-j2 30 ; lampe-s8s 32 à 42 ; verif-j3 45, 46, 47 ; verif-lampe 61, 66 à 73, 77, 81)

copie avant + tests/expert.test.mjs de bd168db et tests/regle-lieu.test.mjs de a6273ab :
not ok 1 - décision 91 (b) et 64 (c) : … error: 'graine 4, B1 : ΔA = 0 (pénalité R1)'
not ok 2 - règle du lieu : un flocon tenu par un corps sans cœur non provisoire ne compte pas (lieu sans succession) ; …
# tests 2 / # pass 0 / # fail 2

copie jetable, src/logique/lieux/regle.js remis à ffd8625 (8eb2ab0 défait) :
J2-43 b « aucune désoptimisation … » : not ok, 'etapeObjectifs vers le tic 5000 (wrong map)'
node tools/desopt.mjs --scene duelMiroir --tics 6000 --apres 1000 : « 1 désoptimisation(s) après le tic 1000 »
à bd0c585 : le même essai passe (1/1)
```

Les décomptes de l'auteur (28 sur 81, puis les deux refontes vues en échec, puis la désoptimisation) sont reproduits.
Les trois refontes commises après le code sont déclarées par l'auteur (mineur m4, § 6).

## 3. Critères portés, rejoués

### 3.1 Recompte du run 48811256206 (mes scripts, sur les journaux)

| Critère | Valeur de l'auteur | Mon recompte |
|---|---|---|
| J2-38, graines 1 à 10, quatre lieux | 40/40 | Éveil 10/10 (1 450 … 1 490), Détour 10/10 (6 290 × 10), Premier contact 10/10, La lampe 10/10 (4 550 5 020 4 690 4 770 4 590 4 910 4 410 4 560 4 810 4 450) |
| Scripté complet, 100 graines | 92 avant 6 000, 99 victoires, médiane 4 710, graine 41 finDatee | 92, 99, 4 710 ; causes { objectif 99, finDatee 1 } ; graine 41 perdue (finDatee) |
| Ruée en retard (perdue, ou ≥ 1,1 × le complet) | 82/100 (1 à 20 : 17/20), 66 victoires | 82/100 ; 17/20 ; 66 victoires (objectif 66, finDatee 34) |
| (a) Curiosité 0 | 100/100 en retard, F6 jamais révélé 100/100 | 100/100 ; 100 perdues ; `f6.ticRevele` −1 sur 100/100 |
| (b) F6 tenu pendant la première lampe | 94/100 (1 à 20 : 20/20), zéros 28, 38, 41, 59, 67, 74 ; révélé 100/100, médiane 3 291 | 94 ; 20/20 ; mêmes six graines ; 100/100 ; 3 291 |
| J2-15 | 0,341 (n 99) contre 0,003 (n 100) ; 1 à 20 : 0,355 / 0,003 | 0,3407 (n 99) contre 0,0030 (n 100) ; 0,3549 / 0,0026 |
| Novice privé | 0/100 ; distMin > 12 : 72 ; finDatee 89, plusDeCoeur 9, plusDeCellule 2 | identique |
| Expert à La lampe, avant / après toucher | 56 → 65, +12 / −3 | 56 → 65 ; appariés : 12 gagnées en plus, 3 perdues |
| R1 au Détour (expert) | 31 → 39, +8 / 0 | 31 → 39 ; +8 / 0 |
| J2-26, rayon 16 et 20 | 9/11 (0,761 / 1,017 / 0,901) ; 11/9 (0,761 / 1,120 / 0,910) ; passent | identique (règle de `meilleure` d'arene-j2-suite.mjs, refaite à la main) ; passent (≤ 70 %, ≥ 2) |
| Campagnes, graines 1 à 10 | La lampe gagnée dans les 7 qui l'atteignent ; 4, 9, 10 arrêtées à Premier contact | 1 : 5 310, 2 : 5 220, 3 : 6 840, 5 : 4 620, 6 : 4 550, 7 : 4 850, 8 : 4 640 ; 4, 9, 10 : contact perdu, finDatee |

Tous les seuils de la décision 63 (f) sont atteints :
- J2-38 : 10/10 ;
- ruée : 17/20 (≥ 16), et 82/100 (≥ 80, pas de STOP) ;
- (a) : 20/20 (≥ 18) ;
- (b) : 20/20 et 94/100 (≥ 50 %) ;
- J2-15 : 0,341 ≥ 2 × 0,003, et 0,003 ≤ 0,20 ;
- campagne 3 : gagnée à 6 840.

Ces nombres égalent ceux de S8S dans conception-acte1-lampe.md (§ 3, ligne S8S).

### 3.2 Le code mesuré est le code livré

Le run a joué ffd8625 (plus les outils de 93ab6ff) ; la tête porte en plus 8eb2ab0 (regle.js). Rejoué au conteneur sur
bd0c585, sous charge :

| Rejeu local | Résultat | Commande |
|---|---|---|
| La lampe, complet, sansParade, ruee, force0, prive, graines 1 à 20 | 100 parties sur 100 égales à la CI (issue, tic, empreinteFin, f6.ticRevele, f6.lampe) | `nice -n 19 node tools/verif-lampe.mjs --variante complet,sansParade,ruee --graines 1-20 --sortie …` et `--variante force0,prive,avance5400` |
| J2-38, Le détour, Premier contact, La lampe, graines 1 à 10 | 30/30 gagnées, empreinte et tic égaux à la CI | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10 --sortie …` |
| Journaux refigés (tests/donnees/) | j2-lampe-g1 à g3 : 4 550, 5 020, 4 690, les tics de la CI ; campagnes g1 à g3 : Éveil, Le détour et Premier contact gardent leur empreinte de fin d'aa17550, La lampe passe à 5 310, 5 220 et 6 840 (g3 : perdue à 5 614 → gagnée) | `git show aa17550:… / bd0c585:…`, script à moi |

### 3.3 Les autres points

| Point | Constat | Commande |
|---|---|---|
| Relivraison (62 d) | `{"ok":true,"refus":[]}` pour un plan J2-38 des quatre lieux ; le registre dit 10/10 par lieu, et mon recompte des quatre relevés aussi | `echo '{… J2-38, scripte, [1,10], eveil, detour, contact, lampe …}' \| node tools/verif-j3.mjs --batteries -` |
| verif-j3 --taches | une violation, P0 (09a7fe2, « essais avant le code »), la même à aa17550 ; attentes P0-2 et T2 ; aucun commit de T2 hors tâche | `node tools/verif-j3.mjs --taches` à bd0c585 et à aa17550 |
| Place (46, 64) | l'essai 35 de lampe-s8s fixe les manques de placeValide (segment, F1 à F4) et passe ; la décision 63 (a) demandait de vérifier, la tâche a vérifié et renvoie au directeur | npm test |
| Le fait « touché » dans l'état | l'instantané le garde, l'empreinte le voit (essai 37) ; mutation « non gardé » prise (§ 4) | npm test, mutations |
| Texte du bandeau | « Caché touché, riche tenu après la lampe », 39 caractères, deux lignes de 20 au plus (hud-j2 30) | npm test |

## 4. Mutations

Une à la fois, dans la copie jetable de bd0c585, sur les fichiers d'essais nommés. Chaque mutation fait échouer au moins
un essai, sauf la première forme de « 8eb2ab0 défait » (voir la ligne).

| Mutation | Genre | Essais qui échouent |
|---|---|---|
| R1 : `- pen` → `+ pen` dans estimerRelie | **signe (à moi)** | lampe-s8s 42 « décision 64 (c), R1 » (1 sur 11) |
| toucher : le fait relevé après le jugement de la victoire | **ordre (à moi)** | lampe-s8s 36 « tenir avec toucher » (1 sur 11) |
| toucher : le fait non gardé (lu sur le seul compte de l'évaluation) | **oubli d'état (à moi)** | lampe-s8s 36 (1 sur 11) |
| succession : le cœur promu garde provisoire 1 | oubli d'état | lampe-s8s 38 et regle-lieu « flocon tenu … » (2 sur 19) |
| succession ouverte sans la donnée du lieu | oubli de condition | lampe-s8s 38 et regle-lieu (2 sur 19) |
| révélation par une cellule non élue | condition | lampe-s8s 33 (1) |
| révélation sans condition de Curiosité | condition | lampe-s8s 33 (1) |
| les cellules nées révèlent encore un sansTache (Dial) | oubli | lampe-s8s 33 (1) |
| RAYON_EXPLORATRICE 20 | valeur | lampe-s8s 32 (1) |
| garde-manger joué sans parade | condition | lampe-s8s 40 (1) |
| l'expert compte F6 même non révélé | condition | lampe-s8s 41 (1) |
| chargeur : `toucher` non vérifié | oubli de refus | lampe-s8s 34 (1 sur 29, avec donnees-lieux) |
| J2-40 jugé contre l'instant écrit | nommée (arene-j2) | « J2-40 refondé » et « nuit 1 » (2 sur 3) |
| J2-40 jugé sur les graines 1 à 10 | nommée | idem (2 sur 3) |
| J2-40 : un absent des graines 11 à 15 dans le seuil | nommée | idem (2 sur 3) |
| J2-40 : seuil de présence à 7 | nommée | idem (2 sur 3) |
| J2-41 : parties où F6 est révélé comptées | nommée | « J2-41 refondé » (1 sur 2) |
| J2-41 : seuil à 17 | nommée | « J2-41 refondé » (1 sur 2) |
| J2-41 : ligne du pont gardée | nommée | « J2-41 refondé » et « nuit 1 » (2 sur 2) |
| 62 d : lieu changé sans relivraison accepté | nommée (verif-j3) | 2 sur 18 |
| 62 d : 9 sur 10 accepté | nommée | 1 sur 18 |
| 62 d : lieu changé après sa relivraison accepté | nommée | 1 sur 18 |
| 62 d : relevé absent accepté | nommée | 1 sur 18 |
| verif-lampe : parties sans tic tenu comptées | nommée (verif-lampe) | « décision 63 (S8S) » (1 sur 1) |
| 8eb2ab0 défait | désoptimisation | première forme (seule la condition rendue à `monde.succession === true`, la lecture de tête gardée) : survit, la propriété étant déjà lue à chaque tic, ce n'est pas le code d'avant ; seconde forme (regle.js de ffd8625 tel quel) : J2-43 b échoue, « etapeObjectifs vers le tic 5000 (wrong map) » |

Commande : `node mutations.mjs <ids>` (script à moi, dans mon dossier de travail), chaque mutation par remplacement
unique, puis `nice -n 19 node --test --test-concurrency=1 [--test-name-pattern=…] <fichiers>`.

## 5. Lecture du diff

Lu ligne à ligne : src/ (sol, regles, monde, charger, regle, objectifs, cinq JSON, politique-lampe, acte1.js), tools/
(arene-j2, verif-lampe, verif-j3), les essais et les relevés.

- **Données des lieux.** Rien n'est changé hors des décisions. `succession: true` est posé dans les quatre lieux (63 e).
  À La lampe, F6 passe en (46, 64) et l'objectif prend `toucher: 6` (63 a et c). La Morsure sort de criteres.morsure
  (64 f). Aucun autre champ ne bouge (diff des cinq JSON).
- **Règles neuves.** Celles de 63 (b) et (e) seulement, écrites comme le texte adopté : « au joueur », élue,
  gExploratrice > 0, 16 cellules en distance euclidienne ; le premier cœur provisoire de `coeurs[]`, `coeurSuccede`.
  Le drapeau `depart` de 63 (e) n'existe pas dans le code (aucun champ `depart` sur un cœur dans corps.js) : rien à
  garder. R1 est le port du patch RENDRE=1 (64 c).
- **Pondération de l'expert.** Le 0,5 / 0,5 de l'expert est un Choix de la tâche, déclaré et envoyé au directeur.
- **Essais.** Aucun n'est affaibli ni retiré. Chaque refonte cite sa forme ancienne : J2-33 à 6 ablations, J2-40,
  J2-41, verif-j3 (J3-110), verif-lampe (« partie jouée » à PLACE_J2), expert 91 (b), règle du lieu, hud-j2,
  donnees-lieux.
- **Essai de l'expert 91 (b).** Il change de sens pour B1 (« jamais B1 » au lieu de « B1 choisie »). C'est l'effet
  voulu de 64 (c), envoyé au directeur.
- **Lecture de l'état logique par l'écran.** Aucune : l'étape garde-manger ne lit que la vue (vue.gisements,
  vue.epingles, tenuDe).
- **Relevés.** Ils sont copiés des journaux sans retouche (§ 1).

## 6. Défauts

**D1 (majeur) — verif-lampe n'est pas refondu comme le fixe la décision 63 (f).**

Le texte adopté « tel quel » écrit les critères de verif-lampe après la refonte :
- J2-38 ;
- ruée ≥ 16 sur 20 ;
- (a) ≥ 18 sur 20 ;
- **(b) F6 tenu pendant la première lampe ≥ 50 %** ;
- J2-15 ;
- campagne 3.

Or `verdictLampe` (tools/verif-lampe.mjs) garde :
- l'ancienne ligne (b), « F6 tenu avant l'étape 4 », seuil 16 ;
- l'ancienne ligne (c), novice privé à distMin > 12, seuil 18.

Il publie la mesure neuve (`detail.f6Lampe`) sans aucun seuil. Sous S8S, l'étape 4 se joue à la première annonce
(1 799) et F6 n'est révélé qu'après (médiane 3 389,5 sur les graines 1 à 20) : l'ancienne (b) ne peut pas tenir.

Reproduction, sur mes 120 parties locales (graines 1 à 20, six variantes, toutes égales à la CI quand la CI les a) :
```
node tools/verif-lampe.mjs --verdict lampe-20.jsonl  →  "passe":false, code 1
manques ["b","c"] ; b : tenues 0 sur 20 (seuil 16) ; c : 12 sur 20 (seuil 18) ; f6Lampe : 20 sur 20, sans seuil
```

L'outil de vérification du lieu, que la contre-épreuve doit rejouer (§ 8.1 de la partie 5), rend donc « manqué » sur
la variante adoptée. Le critère (b) décidé n'est porté par aucun essai qui puisse échouer : la mutation « f6Lampe ≥ 30 % »
ne serait vue par rien. L'auteur l'a signalé au directeur (son point 6), mais le point était tranché par 63 (f).

Attendu :
- refondre la ligne (b) de `verdictLampe` en « F6 tenu pendant la première lampe, ≥ 10 sur 20 » (50 %), en citant la
  forme ancienne (« F6 tenu avant l'étape 4, 16 sur 20 ») ;
- retirer la ligne (c) ou la publier sans seuil, en la citant : 63 (f) ne la nomme pas, et la Curiosité y devient
  nécessaire, ce que la décision dit voulu ;
- faire suivre `prochainEssai` (qui lit `tient.b` et `tient.c`) ;
- ajouter un essai à la borne (9 sur 20 échoue, 10 passe), avec sa mutation.

**m1 (mineur) — `coeurSuccede` n'atteint pas la trame.**

L'événement est publié dans `monde.evenements` (regle.js), mais il manque à `EVENEMENTS` (trame-format.js, 1 à 37) :
`trame.js` l'écarte (l. 170, `if (!aCle(EVENEMENTS, type)) return;`). L'écran et le carnet ne peuvent pas le voir.
La décision dit « le fait coeurSuccede est publié » sans en fixer le code. Proposition : un code 38 au champ 17, ou une
décision qui le garde hors trame jusqu'à l'acte II.

**m2 (mineur) — la phrase de nécessité de la Curiosité à La lampe est périmée.**

notions.json dit : « Au cran 1, les exploratrices portent ta part visible à 24 % … et la lampe tombe. Au cran 0, non
(données du lieu) », avec `regles.curiosite: "vigilanceDepart"`. Sous S8S, la lampe tombe à date fixe (64 e le dit), et
la nécessité vient de la révélation de F6 par les seules exploratrices (63 b). L'auteur l'a signalé. Texte à refaire
par décision.

**m3 (mineur) — J3-110 croit le registre.**

`manquesActeI` (verif-j3) prend le compte `j238` du registre sans recompter le relevé. Il ne regarde que les données du
lieu depuis le commit relivré (ffd8625), pas le code (8eb2ab0 a changé regle.js depuis). Ici, mes recomptes et mes
rejeux (§ 3.2) montrent que rien ne diffère, mais l'outil ne le verrait pas.

**m4 (mineur) — trois refontes d'essais commises après le code.**

Il s'agit de e0f37f7, bd168db et a6273ab. Les trois sont déclarées, citent leur forme ancienne et échouent sur le code
d'avant (§ 2). C'est le même écart que le mineur 1 de contre-t1.md.

**m5 (mineur) — l'objectif à l'écran se limite au bandeau.**

Le texte « Caché touché, riche tenu après la lampe » tient la règle du § 5.1. Mais aucune ligne du carnet ne dit qu'il
faut trouver le garde-manger : lampe.debut et lampe.gagne (« Elle a atteint le grain d'en face. ») sont inchangés.
63 (c) en donnait un exemple ; à relire avec le point 5 de l'auteur.

## 7. Au directeur

1. **D1, à corriger par T2 avant la tâche suivante.** La proposition est au § 6.
2. **Les onze points de l'auteur (lot-t2.md § 7).** Je les ai relus ; aucun n'est faux dans ses chiffres. Le point 2
   (placeValide manque segment et F1 à F4) et le point 7 (ruée à 82, 2 graines de marge) sont les plus lourds pour la
   suite.
3. **m1 et m2.** Une décision sur le code de `coeurSuccede` et sur la phrase de nécessité de La lampe.

## 8. Limites et coûts

- **Rejeux au conteneur, sous charge.** Le npm test complet a pris 1 137 s sur deux processus. Les 150 parties des
  rejeux ont pris environ 0,12 heure-cœur d'après les `temps` des lignes, et les mutations quelques minutes chacune.
  Rien de cela n'a tourné en CI : aucune ligne n'est ajoutée à budget.md.
- **J2-40 et J2-41 sous leur forme neuve.** Comme l'auteur l'écrit, ils ne sont éprouvés que sur des lignes fixées et
  sur les relevés de la nuit 1. Je n'ai pas joué les graines 11 à 15 ni la Curiosité 0 de J2-41 sur 20 graines.
- **Variante avance5400.** Je l'ai jouée seulement au conteneur (20/20 en retard), la CI ne l'ayant pas jouée.
- **Mémoire.** Aucun élément n'a été utilisé.
