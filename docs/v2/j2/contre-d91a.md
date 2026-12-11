# Contre-épreuve du lot de la décision 91 (a)

Contre-épreuve du lot de la décision 91 (a) (cahier du jalon 2, § 0.26), sur j2 à 01c0a7f (base a4197af). Rapport
contre-éprouvé : docs/v2/j2/lot-d91a.md. Tout a été rejoué dans une copie propre
(`git worktree add --detach /tmp/contre-d91a 01c0a7f`), sauf les avant/après, faits dans des copies jetables à chaque
commit. Les mutations ont été faites dans une autre copie jetable. Les durées sont prises au conteneur partagé, sous
`nice -n 19`, d'autres travaux en cours : elles sont **sous charge** et ne valent pas verdict.

**Verdict : tenu.** Les sept points de la décision 91 (a) sont reproduits. Chaque essai précède son code et échoue
avant lui. Aucune donnée de lieu n'a changé. npm test ne laisse échouer que les six essais de la dette nommée. Deux
mutations sur trois sont prises par les essais. La troisième, un signe dans `procheVivante`, ne l'est pas : c'est le
défaut mineur 1. Il reste trois autres défauts mineurs. Les manques de J2-60 au portrait demeurent : ils vont au
directeur, comme l'auteur le dit (voir « J2-60 au conteneur »).

## Essais et vérification

| Commande | Résultat |
|---|---|
| `nice -n 19 npm test` (copie propre, 01c0a7f) | 1 447 essais, 1 441 passent, 6 échouent : coupe de tronc contournée (315), vraie boucle (316), exploration clairsemée (401), les deux famines du tiers lointain (403, 404), trésor à deux nutriments (1389). R2 « aucun compilateur » passe dans ce passage. 754,5 s sous charge. |
| `nice -n 19 npm run verifier` | « vérification : 182 fichiers, syntaxe correcte » |
| Vérification sur GitHub, run 48672978579 (48ebe62), journal relu par `gh api …/actions/jobs/149603613520/logs` | `# tests 1447`, `# pass 1441`, `# fail 6`. Les six « not ok » sont ceux de la dette nommée. |
| Vérification sur GitHub, run 48668852527 (b6a246d), journal relu | 1 444 essais, 6 échecs, les mêmes six |

## Chaque essai avant son code

`git log -p a4197af..01c0a7f` : chaque commit d'essais ne touche que `tests/` (et l'outil qui fige la sauvegarde de
version 2), et chaque commit de code vient après. Une exception : 6b0176a réenregistre `tests/donnees/j2-campagne-g1.json`
avec son code. J'ai comparé le fichier champ par champ : seuls `lieux.2.porteApres.azur.sort` et
`lieux.3.porte.azur.sort` passent de « devoree » à « eteinte ».

Chaque fichier d'essais a été rejoué seul (`nice -n 19 node --test --test-concurrency=1 <fichier>`), au commit de l'essai
puis au commit du code :

| Essai (commit) → code | Au commit de l'essai | Au commit du code |
|---|---|---|
| sauvegarde-j2 (603d191) → 0dce2be | 8 passent, 2 échouent (contre-exemple 2 700 / 3 000 ; version 3 et sK) | 10 / 0 |
| jumelle (984b366) → 0dce2be | 6 / 1 | 7 / 0 |
| sauvegarde-j2 de 5ec0aa9 rejoué sur le code de a4197af | 7 / 4, dont « dans chaque lieu, 10 tics tirés » : « contact : sauvegarde au tic 2071 », 987678108 au lieu de 477606896 | 11 / 0 à 5ec0aa9 |
| jumelle (982c69b) → 56e3e11 | 7 / 1 | 8 / 0 |
| moteurs-j2 (965f7da) → cfd7fac | 10 / 1 | 11 / 0 |
| scriptes (c765bce) → 1cf60c7 | 26 / 2 (étape 4 bis ; graine 5 avant 6 000) | 28 / 0 |
| carnet-acte1 + campagne (e1b8716) → 6b0176a | 16 / 2 | 18 / 0 |
| controle-j2 (4ca07b4) → 88d4f6c | 16 / 3 | 19 / 0 |
| selection-j2 avec l'aide refondue (851804e) → 88d4f6c | 6 / 2 (J2-55 paysage et portrait) | 8 / 0 |
| scripte-ecran-j2 (b6fa07b) → 27d85d5 | 6 / 2 (J2-58 × 4, paysage et portrait) | 8 / 0 |
| trame-structures (27e2639) → b6a246d | 2 / 1 | 3 / 0 |
| ecran-j2 (0e12aae) → 2902414 | 8 / 2 | 10 / 0 |
| controle-j2 (21c7d97) → 2c96fc3 | 19 / 1 | 20 / 0 |

Une remarque. À 603d191, l'essai « un état de version 2 se relit » passe avant le code : c'est un garde-fou, pas un essai
vu en échec. Sur le code de a4197af, l'essai J2-46 « campagne, 10 tics tirés » passe aussi. C'est l'essai « dans chaque
lieu » qui prend le défaut de sK.

## Mutations (copie jetable à 01c0a7f, remise en état après chacune)

| Mutation | Essais | Résultat |
|---|---|---|
| **Signe** : `controle.js`, `procheVivante`, `if (d2 > r2 …` devient `if (d2 < r2 …` | `tests/controle-j2.test.mjs` | **20 / 20 passent : la mutation n'est pas prise** (défaut 1) |
| **Ordre** : `campagne.js`, `SORTS = [null, 'devoree', 'eteinte', 'epargnee']` (codes 2 et 3 échangés) | campagne + carnet-acte1 | 2 échecs : le bloc de campagne relu à l'identique, et J2-53 « eteinte » |
| **Oubli d'état** : `monde.js`, `restaurer` sans la boucle qui remet `monde.gardes` (sK) | sauvegarde-j2 (motif « contre-exemple » et « garde monde.travail.sK ») | 2 échecs sur 2 |
| En plus, signe : `politique-contact.js`, `vue.tic - memoire.procheDepuis >= DELAI_BOUT` devient `<=` | scriptes (motif « étape 4 bis ») | l'essai de l'étape 4 bis échoue |
| En plus, ordre : `selection.js`, champ 4 rangé de 0 à m − 1 (le dernier rang l'emporte) | trame-structures | l'essai « chaque structure du champ 15 a sa puce au champ 4 » échoue |

Pourquoi la mutation de signe survit : l'essai J2-60 (ii) trace en x = 83 (Azur à 1 cellule, coupe attendue) et en
x = 85. En x = 85, Azur est à 3 cellules, hors de la boîte où `procheVivante` cherche (R = ⌈1,5⌉ = 2 cellules autour du
tracé). Une sonde de plus, un tracé en x = 84 (Azur à 2 cellules, dans la boîte, au-delà de 1,5), passe sur le vrai code
(aucune coupe lancée) et échoue sur le code muté.

## Les points de la décision 91 (a), rejoués

| Point | Verdict | Ce que j'ai fait et vu |
|---|---|---|
| 1. sK sauvé, VERSION_CREUX 3, version 2 relue, empreinte inchangée | tenu | Essais avant et après (table plus haut). La mutation « oubli d'état » est prise. `git diff --quiet a4197af 01c0a7f -- src/logique/lieux src/logique/parametres.js` : rien. Journaux régénérés au code final : `tools/journaux-j2.mjs --lieu contact --graine 1..3` et `--campagne --graine 1..3`, tous identiques octet pour octet (`cmp`) à tests/donnees. |
| 2. J2-46 refondu (tics sur toute la partie, quatre lieux, ancienne forme citée) | tenu | L'ancienne forme est citée dans l'essai. Rejoué sur a4197af, l'essai échoue à Premier contact, tic 2 071. |
| 3. J2-45 vert sur essais/moteurs-j2 | tenu | 48ebe62 est 2c96fc3 plus `.github/workflows/essais-moteurs.yml` seul (`git diff --stat 2c96fc3 48ebe62`). Le run 48672978583 est « success » sur ses 10 tâches. Je l'ai relu par `gh api`. Navigateurs : Chromium 269,4 s, Firefox 325,7 s, WebKit 80,3 s. Chacun joue 4 parties de j2-campagne-g1, « chargements identiques, journal conforme, relecture … identique », avec les empreintes de fin 2023774043, 603235545, 1949507377 et 2334929952. node-j2 22 et 24 : 21 parties conformes chacun. comparer-j2 : `"parties": 21`, `"identiques": true`, `"ecarts": []`. Le run 48664285784 (38f8189) est vert aussi. Ses durées de navigateurs (235,9 s, 340,4 s, 83,4 s) sont celles du rapport. Au conteneur, `nice -n 19 node tools/moteurs/node.mjs --j2` donne 21 parties conformes, avec les mêmes lignes que node-j2 (22) sur GitHub (`diff` vide), en 512,1 s sous charge. |
| 4. J2-38, graine 5 de Premier contact | tenu | `jouerScripte('contact', { graine: 5 })` donne le tic 6 330 à 472ff79 et le tic 3 420 à 01c0a7f. Graines 1 à 30, a4197af contre 01c0a7f : seules 5 (6 330 → 3 420), 16 (perdue, finDatee → gagnée au tic 2 880) et 27 (6 520 → 3 360) changent. Arène (`tools/arene.mjs --critere J2-38 --lieu <l> --variante scripte --graines 1-20`, puis `--agreger`) : **passe**. Premier contact 17 / 20 (perdues : 13 plusDeCellule, 15 et 17 finDatee ; médiane 3 120). La lampe 20 / 20 (médiane 4 595). Le détour 20 / 20 (6 290). 10 / 10 aux graines 1 à 10 de chaque lieu. 0,046 heure-cœur sous charge. |
| 5. J2-53, Azur éteinte sans merci écrite « éteinte » | tenu | Essais avant et après. Mutation « ordre » prise. La page du jour 5 (« La bleue s'est éteinte avant qu'elle la tienne. Éteinte. ») et la carte de fin (« Azur éteinte ») sont lues dans `acte1.js`. |
| 6. J2-60 (i) et (ii) | tenu, avec le défaut 1 | Essais avant et après. Le code ne lit que la trame (`vue`), pas l'état logique. La mutation de signe de (ii) n'est pas prise (défaut 1). |
| 7. J2-58, puce de 3 s | tenu | b6fa07b échoue avant (× 4, paysage et portrait) et passe après. `ECOURTEES` est vide et l'essai compare toujours la liste des puces sous 3 s (`assert.deepEqual(ecourtees, …)`, ligne 169) : la refonte durcit l'essai, elle ne l'affaiblit pas. |
| 7. Champ 4 d'un Pont posé sur un Tronc | tenu | Essais avant et après. La mutation d'ordre en plus est prise. |
| 7. Captures 6 et 8 | tenu | Les trois images commises ont été regardées. c2-6 paysage (823 × 707) : le Pourquoi de la feuille Traiter est entier, jusqu'à « bornée à + 5 », et Dévorer et Épargner sont empilés. c2-6 souris : le Pourquoi est entier. c2-8 portrait : « Flocon d'en face tenu après la lampe » et « 9:00 » sont lisibles, rien n'est posé dessus, et l'étiquette « Cœur affamé → flocon » est sous la carte d'objectif. Le disque de rayon 4 manque et la moitié basse est vide, comme l'auteur le dit. |

**Automate à l'écran après le lot.** L'étape 4 bis et le nouveau contrôle touchent l'automate à l'écran de J2-36 :
`politiques-ecran.js` joue `politiqueContact`, et ses gestes passent par `controle.js`. Le rapport ne remesure pas J2-36.
J'ai rejoué son garde-fou : `nice -n 19 node tools/arene-ecran.mjs --critere 36 --lieu <l> --graines 1-10`, profil
paysage. Premier contact 9 / 10 (graine 4, finDatee), Le détour 9 / 10 (graine 10, objectifManque), La lampe 9 / 10
(graine 8, finDatee). Le garde-fou (8 sur 10 au moins) tient.

## J2-60 au conteneur (portrait, code final)

J'ai rejoué le profil qui manque son seuil, sur la copie propre :
`nice -n 19 node tools/conteneur.mjs tools/banc/jalon2.mjs --largeur 369 --hauteur 905 --attente 3000 --requete "mute&touch&banc&campagne=1&graine=1&vitesse=0&robot=1&doigt&forme=portrait&captures=0&verbeux"`
(15 min 30 s sous charge).

- Les quatre lieux sont gagnés : Éveil et Le détour au premier essai, **Premier contact et La lampe au deuxième**. La
  pioche est prise, il n'y a aucune erreur, et le rapport est fini (`fini: true`).
- **139 gestes joués, 120 inscrits** : 19 manques, tous des Appels (7 à l'Éveil, 3 au Détour, 7 à Premier contact, 2 à
  La lampe).
- Aucune coupe ne manque. La coupe « geste non produit » du contrôle final (Premier contact, tic 2 759) ne revient pas.
- L'Appel sur (37, 32) au Détour, que 2c96fc3 visait, est joué une cinquantaine de fois et manqué une seule fois (tic 539 :
  le toucher sur le corps, puis le glisser de repli).
- Les 18 autres manques sont des glissers sans commande. Deux partent d'une feuille ou d'une loupe ouverte. Cinq sont au
  tic 0 d'un lieu, dont les deux manques de La lampe et deux de Premier contact.

Les chiffres de l'auteur ne sont donc **pas reproduits à l'identique** : il a 140 / 123, tous les lieux au premier essai.
Ses rapports JSON existent bien et portent ses chiffres (scratchpad d91/tour2, commit 2c96fc3, requête avec captures).
L'écart vient de ce que le banc ne rejoue pas la même partie d'un passage à l'autre sous charge. Le seuil de J2-60
« chaque lieu en 3 essais au plus » tient dans mes deux lectures. « Chaque geste inscrit sa commande » ne tient dans
aucune.

La décision 91 (a) ne porte pour J2-60 que les corrections (i) et (ii), et J2-60 au banc est une dette datée (décision
90 h). Ce manque ne compte donc pas contre ce lot. Il reste au directeur, avec une nuance : la proposition de l'auteur
d'instrumenter le banc (genre reconnu par `gestes.js` à chaque geste) ne demande aucune décision, et les manques au tic 0
d'un lieu, que l'auteur ne nomme pas, en sont un bon premier cas.

## Lecture du diff

- Aucune lecture de l'état logique par l'automate à l'écran. `politique-contact.js` ne lit que `vue`, `distances` et sa
  mémoire. `controle.js` et `lentilles.js` ne lisent que la trame, la caméra et les places du bandeau. Le robot du banc lit
  `window.__v2.corpsProche` : c'est antérieur au lot (I7) et ce n'est pas l'automate.
- Aucune allocation par image ajoutée :
  - `ajouter` (hud.js) réutilise sa réserve ;
  - `couvert` et `procheVivante` ne créent rien ;
  - `principal.js` ne refait la liste `eviter` qu'au changement de disposition ;
  - l'objet `appuiLong` naît à l'appui, pas à l'image.
- Aucun essai sauté, renommé ni retiré. Chaque refonte cite sa forme d'avant : jumelle `versionEtat 2`, J2-46 tirage dans
  [1 ; 1 200], sort 3 qui levait, puce du Tronc qui ouvrait la feuille, toucher de `touchersJ2`, `ECOURTEES`.
- Aucune donnée de lieu changée.
- Relevés : les durées et les chiffres de GitHub du rapport sont ceux des journaux, et les rapports JSON de J2-60 existent.
  La commande de J2-38 citée est fausse (défaut 2).

## Défauts

1. **Mineur.** `tests/controle-j2.test.mjs`, essai J2-60 (ii) : la mutation `d2 > r2` → `d2 < r2` de `procheVivante`
   (controle.js, ligne 334) passe les 20 essais du fichier. Reproduction : appliquer la mutation, puis
   `node --test tests/controle-j2.test.mjs` (20 / 20). Attendu : un tracé en x = 84 (Azur à 2 cellules, dans la boîte de
   recherche, au-delà de 1,5) ne lance aucune coupe. Ma sonde de ce cas passe sur le vrai code et échoue sur le code muté.
2. **Mineur.** `docs/v2/j2/lot-d91a.md` (section J2-38) et le rapport de l'auteur citent
   `node tools/arene-j2.mjs --critere J2-38 --graines 1-20`. Cette commande sort en code 0 sans rien écrire. Celle qui a
   tourné (scratchpad d91/j238.sh) est `tools/arene.mjs --critere J2-38 --lieu <l> --variante scripte --graines 1-20`,
   puis `--agreger`. Attendu : la commande réelle au rapport.
3. **Mineur.** `src/jeu/sauvegarde.js`, lignes 27 et 28 : le commentaire du conteneur dit encore « versionEtat = 2 »,
   alors que l'état écrit est de version 3 (versions 1 à 3 relues). Attendu : le commentaire à jour.
4. **Mineur, au directeur.** Deux règles de geste sont entrées dans j2 avant toute décision écrite. L'auteur les signale
   lui-même :
   - J2-60 (i) étendu au sol d'un gisement révélé (2c96fc3 ; `appelSurCorps` accepte `proprio` 0) ;
   - J2-55 et J2-57 mesurés par l'appui long pour toute structure du joueur (variante B, `tests/aides/touchers-j2.mjs`).
     La variante A, mesurée par l'auteur, laisse 2 399 / 2 400 au portrait, sous le seuil « 100 % par la puce ou la
     loupe ».

   Attendu : une décision du directeur, ou le retrait de ces deux changements.

## Au directeur

1. Les manques de J2-60 au portrait demeurent : 139 / 120 dans mon passage, 140 / 123 dans celui de l'auteur. Ce sont
   tous des Appels par glisser. Je propose d'instrumenter le banc d'abord, ce qui ne demande pas de décision, en
   commençant par les cinq manques au tic 0 d'un lieu. Ensuite seulement, trancher entre « le robot part du centre de la
   cellule » et « le contrôle tolère un départ près du corps ».
2. Les deux règles du défaut 4 : confirmer ou faire retirer.
3. L'étape 4 bis change les graines 5, 16 et 27 sur 30 de Premier contact (vérifié). J2-38 passe, et le garde-fou de
   J2-36 tient à 9 / 10 par lieu.

Mémoire : rien à proposer.
