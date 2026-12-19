# Lot E4c du J3 : Citerne C × 4, essais manquants de contre-e4b, modele.md (§ 7.1, rang 20 bis)

Cahier du J3, décision 100 (g) : « Lot E4c, rang 20 bis (après I4, avant L3) : Citerne C × 4 (100 c), J3-53 point 8
(Cœur relais), Jardin, Enclos, ρ_jar, ρ_enc ; plus les deux essais manquants de contre-e4b (retour à 1 de fu et de
l'absorption quand un organe cesse, mutations CB3 et CB6 ; ordre de perteComposee, Citerne puis antibiotique, mutation
CB2) et le point (d). J3-53 reste « en cours » jusqu'à E4c. » Ordre des deux files (§ 0.31, décision 144) : E4c → L3
Carmin. Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`.

**Lot partiel, arrêté proprement** (la consigne : « si c'est trop grand, arrête-toi proprement en disant où »). Sont
livrés : les deux essais manquants de contre-e4b (100 g), le point (d) (modele.md suit le code) et la Citerne C × 4
(100 c), essai de matière exacte d'abord. Ne sont pas livrés : le Cœur relais (J3-53 point 8), le Jardin, l'Enclos, ρ_jar
et ρ_enc (§ 3) ; ce qui manque pour les faire sans inventer de règle va au directeur (§ 6). J3-53 reste « en cours ».

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 61ab479, la contre-épreuve d129c)

| Commit | Contenu |
|---|---|
| d356425 | essais seuls (100 g) : `tests/organes-e4c.test.mjs`, trois essais. Retour à 1 de fu et de l'absorption quand un organe cesse, par étiolement et par tissu perdu (m1 de contre-e4b, CB3 et CB6) ; ordre de `perteComposee` sous un antibiotique (m2, CB2). Ils passent sur le code (le code était juste, l'essai manquait) ; vus échouer sous les mutations dans une copie jetable : CB2 1 échec sur 29 (« ordre »), CB3 2 sur 3, CB6 2 sur 3 |
| 0f126a0 | document (100 d) : modele.md § 3.21 (puce `citerne`) et le périssable du § 3.3 disent que la perte de la Citerne vaut dès qu'une Citerne active existe (`nCiterne > 0`), quel que soit l'état de la notion ; ordre Citerne puis antibiotique (0,0085 × 3) ; retour à 1 des facteurs quand un organe cesse |
| 909f459 | essais seuls (100 c) : quatre essais de C × 4 dans `tests/organes-e4c.test.mjs` ; refontes citées de `tests/organes.test.mjs` (Citerne mordue) et `tests/etat.test.mjs` (champ neuf) ; fumée de `tools/sondes/mutations-e4c.mjs` dans `tests/outils-diagnostic.test.mjs`. Vus échouer sur 0f126a0 dans une copie jetable : 7 échecs sur 13 (§ 5.2) |
| 95067dc | code (100 c) : champ `facteurC`, capacité × facteurC partout où le contenu mobile se lit, passages de `refaireOrganes` |
| 92a4982 | sonde : `tools/sondes/mutations-e4c.mjs` (CB2, CB3, CB6, C1 à C10) ; sa fumée passe |
| 75aba56 | sonde : la ligne de --verifier passe le remplacement en chaîne, comme le juge commun l'exige (essai 120 h 3, déjà au dépôt, vu échouer dans la suite finale, § 7.2) ; textes mutés inchangés (aucun « $ ») |
| (ce commit) | modele.md (C × 4), ce rapport, registre des tâches, budget |

### 1.2 Décision 100 (g) : les deux essais manquants de contre-e4b

- `J3-53 (5, retour des facteurs ; décision 100 g, m1 de contre-e4b)` : une Bouche et une Citerne actives puis étiolées
  (5 pouls sous 0,3) ; après l'étiolement, les rapports d'entretien et d'absorption de leurs cellules reviennent à 1 et
  l'entretien du transport (Σ `cumul.entretien`) est celui du jumeau sans organe.
- `J3-53 (retour des facteurs, tissu perdu ; …)` : mêmes organes actifs dont les cellules reviennent au tissu ordinaire.
- `J3-53 (6, ordre ; décision 100 g, m2 de contre-e4b)` : sous un point d'appel `tauxPerte` × 3 sur P (l'antibiotique),
  une cellule de Citerne active perd 3 × 0,0085, une cellule ordinaire 3 × 0,0174.

### 1.3 Décision 100 (d) : modele.md suit le code

Texte seul (0f126a0), puis la puce C × 4 dans ce commit. Aucune règle changée.

### 1.4 Décision 100 (c) : Citerne C × 4

Lettre du cahier : « C ← 4·C et φ ← φ/4 à l'activation (contenu inchangé), l'inverse à l'étiolement, à la perte du tissu
organe et à la mort du site ; essai de matière exacte d'abord. »

- **Champ** : `facteurC` (`Uint8Array`, défaut 1, j3, vivant : il revient à 1 quand la cellule meurt), déclaré dans
  `corps.js`. La capacité d'une cellule se lit C = (capacite·m + capaciteVeine·vol)·facteurC. Hors d'une Citerne active,
  facteurC vaut 1 et le produit est le même au bit près : les journaux et empreintes du J2 ne bougent pas (la suite
  complète le montre, § 7).
- **Lecteurs** : le facteur est mis partout où le contenu mobile C·φ se lit ou s'écrit. Transport : C du solveur, contenu,
  branche K = 1, chantier en trop. Matière du monde (`compte 'mobile'`) et de l'organisme (`bilan.js`). Mort au sol,
  legs et sortie d'une cellule (`corps.js`). Citerne mordue (`contact.js`). Trésor rendu (`coeur.js`). Croissance (Ci de
  la cellule qui donne). Fusion. Observateur. Phage. Scènes (`stockLibre`). Trame. Objectifs de l'acte II. Traiter.
  Outils de grandeurs, avec le texte de définition affiché, et `arene-j2-suite.mjs`. Les rapports de capacités
  (mAvant/mi) ne changent pas : le facteur s'y annule.
- **Passages** (`organes/sites-organe.js`) : `refaireOrganes` = `refaireEffets` (l'ancien corps) puis `passagesCiterne`.
  - Une cellule marquée d'une Citerne active (`citerne` à 1) encore à facteurC 1 prend facteurC 4, et φ_k ← φ_k/4 pour
    chaque k.
  - Une cellule de la liste `cellulesC` qui n'est plus dans une Citerne active (étiolement, retour à un autre tissu)
    reprend facteurC 1, et φ_k ← 4·φ_k.
  - Le contenu reste le même au bit près, car 4 est une puissance de 2 (l'essai le compare à 1e-12 près).
  - `refaireOrganes` est appelé en fin de pouls, par les commandes et par `fabriquerSite` : l'activation (80 % construit)
    et l'étiolement, qui changent à la fin du pouls, sont donc pris au même pouls.
- **Mort** : une cellule de Citerne qui meurt laisse au sol tout son contenu compté à 4·C·φ, puis revient à facteurC 1
  (champ vivant ; essai « mort »).
- **« Mort du site »** (lettre de 100 c ; phrase corrigée après contre-e4c.md, m2, § 8.3) : dans le code, **un site voué
  ne meurt pas**. Sa ligne reste occupée : `majVoue` (`sites-organe.js` l. 326 à 346) ne fait que passer de construction
  à actif, puis d'actif à étiolé. Seul un site germe s'efface, avec sa piste (`majGerme`, l. 305). La conception n'écrit
  pas non plus de mort du site (revision3.md l. 392, l. 1590, l. 1696 : actif, étiolé, verrou). Ce que les essais
  couvrent, c'est la mort des cellules et l'étiolement. Une mort du site voué serait une règle neuve, à trancher par le
  directeur (§ 6, point 5).
- **Restauration et copie** : facteurC est de l'état déclaré, restauré avec φ. `refaireOrganesRepris` relit la liste des
  cellules à 4 depuis facteurC, sans passage, donc sans toucher φ.

## 2. Essais refondus (une fois, forme d'avant citée dans l'essai)

- `tests/organes.test.mjs`, `J3-53 (6) : Citerne mordue …` : le stock se lit avec facteurC. Forme d'avant : « (o1.P.capacite[0]
  * monde.m[i] + o1.P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i] ». Sans la refonte, l'essai lit le quart du
  stock d'une cellule de Citerne (0,00669 contre 0,0535 / 2 ; suite du § 7.1).
- `tests/etat.test.mjs`, `scène de tous les champs …` : liste étendue de `champs.facteurC` (notion d'après), rien d'autre.
  Forme d'avant : la liste close sur `travail.contactPression`.
- `tests/outils-diagnostic.test.mjs` : essai neuf (fumée), aucun essai retiré.

## 3. Non fait (arrêt propre)

- **Cœur relais (J3-53 point 8 ; partie 3 § 2.8, l. 4227 du cahier)**. (Paragraphe corrigé après contre-e4c.md, D1,
  § 8.1.) Le code n'a pas de drapeau « relais » dans les cœurs. Le drapeau voisin est `provisoire` (`coeur.js` :
  `PLAFOND_PROVISOIRE = [40, 20, 15]`, fonte dans un autre cœur du même corps). Mais le code porte déjà la phase des
  relais : `coeurs[].phase` (`corps.js` l. 168 : « le décalage de son battement (0 au J1 ; celui d'un relais, plus
  tard) » ; modele.md l. 1914 : « `coeurs[].phase` (celle des relais) »). Ajouter un autre champ aux cœurs toucherait les
  empreintes du J2 (J2-45).
  - **`phaseRelais` est défini par la conception.** Le cahier le cite sans le définir (l. 4227 et l. 6441). La
    conception le définit (`travail/conception/revision3/revision3.md`) :
    - l. 1485 (§ 4 POULS) : « Au départ, prochain_c = 0 ; un relais part à 0 ou à T_o/2 (phaseRelais). » ;
    - l. 1620 : « regler {parametre : cran | curiosite | garde | phaseRelais, valeur} (verrou 300 tics) » ;
    - l. 45 : le verbe Régler porte « Cœur : cran du pouls, Curiosité, Garde, phase des relais » ;
    - l. 783 : la notion « Phase des relais » est celle du lieu 17, Les murs.
    C'est donc un **réglage du joueur** (0 ou T_o/2), par `regler`, notion fermée à l'acte II. Le code le porte déjà
    fermé : `REGLAGES.phaseRelais` sans valeur (`parametres.js` l. 224), `verrous.phaseRelais` (`corps.js` l. 229),
    `phaseRelais` dans `NOMS_NOTIONS` (`lieux/charger.js` l. 81) ; `regler` le refuse « notion fermée »
    (`commandes.js` l. 244).
  - **Restent ouverts**, ni la conception (l. 1699 : « Tué : trésor au sol, gisement de richesse 2 ; si coeurs[0] meurt,
    le premier relais restant le devient ») ni le cahier ne les tranchent :
    - le sort du relais quand son site s'étiole (et la « mort du site », qui n'existe pas dans le code, § 1.4) ;
    - la fonte : un relais dans le corps d'un autre cœur fond-il comme un provisoire ?
  Coder sans ces deux points serait inventer une règle (§ 6.2 de la partie 1). Propositions au § 6.
- **Jardin, Enclos, ρ_jar, ρ_enc** (§ 2.8, l. 4229 et suivante ; conception l. 400, l. 405 et table des vocations) :
  - « valeur enfermée » (ρ_enc) n'est définie nulle part ;
  - « extraction » (ρ_jar) n'a ni fenêtre ni unité ;
  - « dehors → sol, apporté » (Jardin) se lit de deux façons ;
  - « la face de la Boucle » (Enclos) demande une face que les structures ne publient pas aujourd'hui dans les scores.
  Les notions `relais`, `jardin` et `enclos` restent inconnues des règles : leurs vocations ne sont jamais offertes,
  comme après E4b.
- **NOTION_DE_COMMANDE et A1 (8)** (décision 90 e) : aucune commande ni notion neuve n'est livrée (C × 4 est un effet de
  la Citerne, notion déjà connue), donc rien n'y est ajouté.

## 4. Écarts

- **Champ déclaré neuf** (`facteurC`) : la lettre dit « C ← 4·C ». C est un produit de paramètres et de champs, pas un
  champ : le facteur est donc porté par un champ de la cellule, déclaré, instantané et vivant. Écart de forme, sans règle
  neuve.
- **Restauration sans passage** : après `restaurer` ou une copie, les passages ne sont pas rejoués ; la liste est relue
  depuis facteurC (la mutation C5 montre que les rejouer casserait l'instantané).
- **Liste bornée** : `cellulesC` a SITES_MAX × CELLULES_SITE = 4 096 places, autant que les cellules que les sites
  peuvent marquer ; une cellule hors liste garderait facteurC 4 sans retour. Ce cas ne peut pas arriver avec ces bornes ;
  aucun essai ne le force.
- **Coût du tic non mesuré** : une multiplication de plus par cellule dans le transport, sans perf.mjs entrelacé.

## 5. Mesures (sous charge, 4 cœurs partagés avec un autre jalon, `nice -n 19`)

### 5.1 Mutations (`tools/sondes/mutations-e4c.mjs`, une à la fois, copie jetable de 92a4982)

Commande : `git worktree add --detach /home/user/e4c-mut 92a4982` puis
`nice -n 19 node tools/sondes/mutations-e4c.mjs /home/user/e4c-mut`. Code 0 : **13 sur 13 prises**, en 40,9 s murales
(processeur 1 min 4,8 s).

| Mutation | Ce qu'elle casse | Échecs |
|---|---|---|
| CB2 | point d'appel tauxPerte avant la Citerne | 1 sur 7 (« 6, ordre ») |
| CB3 | fu non remis à 1 | 2 sur 7 (les deux « retour des facteurs ») |
| CB6 | absorption non remise à 1 | 2 sur 7 |
| C1 | le transport ignore facteurC | 1 sur 7 (600 tics) |
| C2 | pas de φ/4 à l'activation | 3 sur 7 |
| C3 | pas de 4·φ quand l'organe cesse | 5 sur 7 |
| C4 | facteurC reste à 4 | 5 sur 7 |
| C5 | la restauration rejoue les passages | 1 sur 7 (instantané au tic 237) |
| C6 | la mort au sol sans facteurC | 1 sur 7 (« mort ») |
| C7 | la matière du monde sans facteurC | 4 sur 7 |
| C8 | la matière de l'organisme sans facteurC | 1 sur 7 |
| C9 | facteurC non vivant | 1 sur 7 (« mort ») |
| C10 | Citerne mordue sans facteurC | 1 sur 20 (organes-e4c et organes) |

Fumée : `node tools/sondes/mutations-e4c.mjs . --verifier` trouve chaque motif une fois (code 0).

### 5.2 Ordre essai/code (copie jetable de 0f126a0, essais de 909f459 copiés)

Commande : `nice -n 19 node --test --test-name-pattern="Citerne mordue|scène de tous les champs : chaque|mutations-e4c|Citerne"
tests/organes-e4c.test.mjs tests/organes.test.mjs tests/etat.test.mjs tests/outils-diagnostic.test.mjs` → `# pass 6`,
`# fail 7`. Échecs : les quatre essais C × 4, la Citerne mordue, la scène de tous les champs, la fumée (« Cannot find
module … mutations-e4c.mjs »).

### 5.3 Ce que montrent les essais de C × 4 (`tests/organes-e4c.test.mjs`, sur 95067dc)

- **Activation** : facteurC 4 et 4·φ === φ avant l'activation ; la matière du monde et `bilan.matiere` ne changent pas.
- **Étiolement** : 5 pouls à 0,1 ; φ rendu exactement, facteurC 1.
- **600 tics** : matière exacte à chaque tic. Au tic 200, la Citerne est active et son stock de S dépasse 3 fois celui du
  jumeau (même tissu organe, sans site). Au tic 600, elle est étiolée (sur ce disque sans gisement ρ_src = 0 ; étiolement
  vers le tic 300) et facteurC est revenu à 1. Déterminisme vérifié ; un instantané du tic 237 restauré sur un disque neuf
  rejoue à l'identique.

## 6. Au directeur

1. **Cœur relais : trois règles à trancher avant de le coder.** Propositions :
   - (a) **Représentation** : `provisoire = 2` pour un relais. Le plafond [40, 20, 15] et le +1 jeton se lisent sur
     `provisoire !== 0`. `coeurPrincipal` garde `provisoire !== 1` et exclut aussi 2 (décision 102 b : « cœur principal =
     tout cœur hors relais »). « repu » se lit sur tout cœur non provisoire (choix l. 2181), relais compris. Pas de champ
     neuf : les empreintes du J2 ne bougent pas.
   - (b) **Phase d'un relais** (refaite après contre-e4c.md, D1, § 8.1 ; la proposition d'avant, « tic de naissance du
     relais modulo le battement de l'organisme », contredisait la conception et est retirée). `phaseRelais` est le
     réglage du joueur de la conception (revision3.md l. 1485 et l. 1620 : 0 ou T_o/2 par `regler`), dont la notion
     n'ouvre qu'au lieu 17, Les murs (l. 783). À l'acte II, la notion est fermée : un relais part donc à la phase par
     défaut, 0. Il bat avec coeurs[0], comme un cœur provisoire, qui prend `prochain` et `phase` de coeurs[0]
     (`coeur.js` l. 646). `coeurs[].phase` reste 0, et aucune règle neuve n'est ajoutée. Quand Les murs ouvriront la
     notion, `REGLAGES.phaseRelais` recevra ses deux valeurs, 0 et T_o/2 ; ce sera la tâche de ce lieu.
   - (c) **Fin du relais** : quand son site s'étiole (un site voué ne meurt pas dans le code, § 1.4), le relais reste un
     cœur, comme un provisoire (il fond s'il
     partage le corps d'un autre cœur, sinon il garde son corps). Autre choix possible : il meurt, et son trésor va au sol
     (gisement de richesse 2, comme s'il était tué). Je propose la première, qui ne détruit pas de matière du joueur sans
     geste.
   - Les 0,05 S/s s'appliquent à tic ≡ 9 (0,05 par seconde), pris au trésor puis au stock de la cellule, et comptés au
     terme Entretien du bilan.
2. **ρ_jar** : le rendement soutenable vaut r·K/4 (conception l. 198 : 4,5 P par pouls pour K 120 et r 0,15 ; cahier
   l. 832 : 2,25 pour K 60). Proposition : extraction = P puisé dans la colonie par les cellules du site au dernier pouls ;
   [Delta sur une source vivante] = site Delta dont l'empreinte touche une colonie de N > 0. À confirmer, avec la lecture
   de « dehors → sol, apporté » pour le Jardin (la part de la repousse à 2r qui dépasse K va au sol et est comptée dans
   apporté).
3. **ρ_enc** : « valeur enfermée » n'est pas définie. Proposition : le S des gisements et des colonies dont les cellules
   sont dans la face intérieure de la Boucle du site, en S, sur 100 S. Pour cela, les structures doivent publier la face
   d'une Boucle (sans écrire dans le monde). Il faut aussi une décision sur ce qu'est une « pointe étrangère » (une
   pointe d'un autre organisme).
4. **J3-53 reste « en cours »**. Je propose un lot E4d après ces décisions, ou bien de reporter relais, Jardin et Enclos
   au lot des lieux qui en ont besoin (Trois cœurs, L'étau).
5. **« Mort du site »** (ajouté après contre-e4c.md, m2) : la lettre de 100 (c) cite « la mort du site », mais un site voué
   ne meurt pas, ni dans le code ni dans la conception (§ 1.4). Sans règle neuve, la décision 100 (c) est tenue par
   l'étiolement, la perte du tissu et la mort des cellules. Si le directeur veut qu'un site voué meure, par exemple quand
   toutes ses cellules sont mortes ou que sa piste s'éteint, c'est une règle à trancher. Sa Citerne passerait alors par
   le passage φ ← 4·φ des cellules encore vivantes, qui existe déjà.

## 7. Suite complète, vérificateur, registres (sous charge)

### 7.1 Première suite, sur le code de C × 4 avant les refontes (arbre de travail)

Commande : `( time nice -n 19 npm test ) > e4c-npmtest1.log`. Résultat : 2 529 essais, 2 520 passent, 9 échouent, en
24 min 38 s murales (processeur 77 min 28 s, système 3 min 3 s). Les échecs :
- les six de la dette (522, 523, 642, 644, 645, 2334) ;
- la scène de tous les champs et la Citerne mordue, refondues au § 2 ;
- la fumée, écrite pendant la suite, avant sa sonde.

### 7.2 Suite finale (tête du lot, rapport et registres compris), vérificateur

Commande : `( time nice -n 19 npm test ) > e4c-npmtest2.log`, sur 92a4982 avec ce rapport et les registres dans l'arbre.
Résultat : 2 529 essais, 2 522 passent, 7 échouent, en 23 min 51 s murales (processeur 75 min 21 s, système 2 min 59 s).
Les échecs :
- les six de la dette (522, 523, 642, 644, 645, 2334) ;
- `120 (h) (3) : chaque sonde de mutations lit le juge commun …` (tests/juger-mutation.test.mjs), parce que
  mutations-e4c.mjs passait le remplacement de --verifier par une fonction. Corrigé en 75aba56 ; rejoué seul :
  `nice -n 19 node --test tests/juger-mutation.test.mjs` → 6 sur 6, et la fumée de mutations-e4c → 1 sur 1.
Aucun intermittent R2 d'allocation dans cette suite. J3-111 (registre) passe avec la ligne E4c-1.

`npm run verifier` : code 0 (« vérification : 229 fichiers, syntaxe correcte », 9,6 s murales).
`node tools/verif-j3.mjs --taches` : ok, aucune violation (attente : « E4c-1 : aucune contre-épreuve inscrite »).
`node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : ok, 114 critères. `--criteres-md` rend la table commise
à l'identique : J3-53 ne change pas d'état (« en cours »).

## 8. Corrections après contre-épreuve

Contre-épreuve : `docs/v2/j3/contre-e4c.md` (commit a18a5ac), verdict « non tenu » : D1 (majeur), m1 et m2 (mineurs).
Chaque défaut est rejoué ici, puis corrigé. Il n'y a ni bloquant, ni règle neuve, ni donnée de lieu changée. Durées
**sous charge** (4 cœurs partagés avec la file du J4, `nice -n 19`).

### 8.1 D1 (majeur) : `phaseRelais` est défini par la conception. Reproduit, corrigé (texte)

Reproduction (commandes de la contre-épreuve) :
- `grep -n phaseRelais …/conception/revision3/revision3.md` → l. 1485 (« un relais part à 0 ou à T_o/2
  (phaseRelais) ») et l. 1620 (« regler {parametre : cran | curiosite | garde | phaseRelais, valeur} (verrou 300
  tics) ») ; l. 45 (Régler : « phase des relais ») et l. 783 (notion « Phase des relais », lieu 17) ;
- `grep -rn phaseRelais src/` → `parametres.js` l. 224 (`phaseRelais: Object.freeze([])`), `corps.js` l. 229
  (`verrous.phaseRelais`), `lieux/charger.js` l. 81 (`NOMS_NOTIONS`), `commandes.js` l. 61 et l. 244 (« phaseRelais
  reste fermée ») ;
- `sed -n 1914p docs/v2/modele.md` → « `coeurs[].phase` (celle des relais) » ; `corps.js` l. 168 : « phase, le décalage
  de son battement (0 au J1 ; celui d'un relais, plus tard) » ; `coeur.js` l. 646 : un cœur provisoire prend `prochain`
  et `phase` de coeurs[0].

L'ancien § 3 disait : « `phaseRelais` n'a de définition ni dans le cahier (cité l. 4227 et l. 6441 seulement) ni dans la
conception ». La moitié sur la conception était fausse. Il disait aussi : « Le code n'a aucun champ « relais » dans les
cœurs ». Cette phrase omettait `coeurs[].phase`. L'ancien § 6.1 (b) proposait « `phaseRelais` = tic de naissance du
relais modulo le battement de l'organisme ». C'était une règle automatique, contraire au réglage du joueur de la
conception.

Correction :
- § 3 refait. Il cite revision3.md l. 45, 1485, 1620 et 783, ainsi que le code. Restent ouverts : la fin du relais à
  l'étiolement et la fonte. La « mort du site » n'existe pas (m2).
- § 6.1 (b) refait. Sous la notion fermée (tout l'acte II), un relais part à la phase par défaut, 0, comme un provisoire
  qui prend celle de coeurs[0]. Aucune règle neuve. La proposition d'avant est retirée.
- § 6.1 (c) dit que l'étiolement seul met fin au site.

Le reste du § 3 (valeur enfermée, extraction, face de la Boucle) et les points 2 à 4 du § 6 ne changent pas. La
contre-épreuve les tient pour bien ouverts (contre-e4c.md, D1, dernier alinéa). Une seconde contre-épreuve de cette
correction est demandée (§ 8.5).

### 8.2 m1 (mineur) : six lectures de facteurC sans essai. Reproduit, corrigé (essais, sonde)

Reproduction. Sur une copie jetable (`git worktree add --detach /home/user/e4c-corr-mut a18a5ac`), avec un script du
scratchpad (`pousse2.mjs`, hors dépôt) qui ouvre le disque à l'est, fait de son front et de la cellule du cœur une
Citerne active, et allume rendreTresor :
- le code juste garde la matière à 1,16e-15 près sur 600 tics ;
- sous X4 (trésor rendu sans facteurC), l'écart relatif monte à 4,5e-5 ;
- sous X5 (partage de la naissance sans facteurC), il monte à 3,0e-7.
Les essais du dépôt n'avaient pas ce cas. Le disque d'essai ne pousse pas : il reste à 200 cellules en 600 tics, aux
φ 0,8, 1,2 et 2 et aux tailles 200 et 60. Ses Citernes évitent les cœurs.

Essais neufs, commis seuls (5a178d8), dans `tests/organes-e4c.test.mjs` :
- `J3-53 (Citerne, C × 4, naissance et trésor rendu ; m1 de contre-e4c)`. C'est le disque ouvert à l'est : 8 cellules
  du front et la cellule du cœur en Citerne active ; rendreTresor 1, phiCoeur 1,5 ; trésor 30 par nutriment. L'essai
  garde la matière exacte par nutriment à chaque tic sur 600 tics. Pendant l'activité, il voit 8 naissances, la
  première au tic 105, dont les voisines déjà vivantes sont toutes de la Citerne. Il voit aussi 64 tics de trésor
  rendu sur la cellule du cœur à facteurC 4.
- `J3-53 (Citerne, C × 4, lectures du stock ; m1 de contre-e4c)`. L'activation ne change pas les lectures du stock :
  - l'objectif « stock » (`evaluerActeII`, donc `stockMarque`) se gagne à S0·(1 − 1e-9) et se perd à S0·(1 + 1e-9),
    avant comme après (k = 0 et 1) ;
  - la colonne du stock de P du champ 36 (`ecrireTrame`) vaut, en Float32, le stock d'avant l'activation, cellule par
    cellule ;
  - les σ du Phage (`preparerPhage`, scène du Phage, Citerne sur 10 cellules de sa ligne) restent ceux d'avant.

Vus échouer. Copie jetable, une mutation à la fois (script `vu.mjs` du scratchpad, motifs de la sonde) :

| Mutation | Fichier | Message de l'échec |
|---|---|---|
| X4 | coeur.js (rendreTresor) | « tic 180, k 0 : matière 2000523.2532543133 contre 2000522 » |
| X5 | croissance.js (Ci) | « tic 106, k 0 : matière 2000521.7997639824 contre 2000522 » |
| X6 | objectifs-acte2.js (stockMarque) | « après l'activation, k 0 : stock du corps compté ≥ 192.00000000000017 (1 − 1e-9) » |
| X7 | trame.js (champ 36) | « champ 36, cellule 142 (Citerne) : stock de P » |
| X8 | rivales/phage.js (stocks) | « Phage, cellule 206 (Citerne) : σ 0.08000000000000002 contre 0.32000000000000006 » |

Sonde. `tools/sondes/mutations-e4c.mjs` porte X4 à X8, sous les noms de la contre-épreuve (f726a8d). Sa fumée
(`tests/outils-diagnostic.test.mjs`) est refondue, forme d'avant citée, nom de l'essai inchangé. Elle échouait avant la
sonde (« - 'X4', … - 'X8' », 0 sur 1) et passe après. Sur une copie jetable de f726a8d :
`nice -n 19 node tools/sondes/mutations-e4c.mjs /home/user/e4c-corr-mut` rend le code 0, avec **18 sur 18 prises** en
1 min 20 s murales (processeur 2 min 4 s). Les comptes :
- CB2 1 sur 9, CB3 2 sur 9, CB6 2 sur 9 ;
- C1 2 sur 9, C2 4 sur 9, C3 6 sur 9, C4 6 sur 9, C5 1 sur 9, C6 1 sur 9, C7 5 sur 9, C8 1 sur 9, C9 1 sur 9 ;
- C10 1 sur 22 ;
- X4 à X8 1 sur 9 chacune.
C1 à C4 et C7 sont prises une ou deux fois de plus que sur 7 essais : l'essai de la naissance les prend aussi.
`--verifier` : chaque motif est trouvé une fois (code 0).

Non ajoutée : X9 de la contre-épreuve (branche K = 1 du transport, chantier en trop, `transport.js` l. 796). La
Citerne est une notion de l'acte II, où le corps porte S et P (cahier § 1). Le seul lieu qui l'ouvre, `dedale.json`, a
2 nutriments. La branche K = 1 ne voit donc jamais une cellule à facteurC 4. La branche générale (l. 832) est gardée :
sans son facteurC, l'essai des 600 tics et l'essai neuf de la naissance échouent (2 sur 9, copie jetable).

### 8.3 m2 (mineur) : « la mort du site » ne décrit rien. Reproduit, corrigé (texte)

Reproduction : `grep -n "S\[b + c\] = 0" src/logique/organes/sites-organe.js` trouve deux lignes seulement : l. 166
(`ligneNeuve`) et l. 305 (`majGerme`, un germe dont la piste disparaît). `majVoue` (l. 326 à 346) ne fait que passer de
construction à actif, puis d'actif à étiolé. Un site voué ne meurt donc jamais. La conception n'en écrit pas la mort
non plus (revision3.md l. 392, l. 1590, l. 1696).

Correction : § 1.4. La phrase dit qu'un site voué ne meurt pas, et ce que les essais couvrent (mort des cellules,
étiolement, tissu perdu). § 6, point 5 : si le directeur veut une mort du site voué, c'est une règle à trancher.

### 8.4 Point non reproduit de la contre-épreuve

Le seul point « non reproduit » de la contre-épreuve est la raison donnée pour ne pas faire le Cœur relais. C'est D1,
corrigé au § 8.1. Le Cœur relais reste non fait : sa fin à l'étiolement et la fonte ne sont écrites nulle part.

### 8.5 Suite complète, vérificateur, registres

Commande : `( time nice -n 19 npm test ) > npmtest.log`, sur f726a8d avec ce paragraphe et le registre dans l'arbre.
Résultat : **2 531 essais** (2 529 et les deux neufs), **2 525 passent, 6 échouent**, en 30 min 18 s murales
(processeur 84 min 52 s, système 3 min 6 s), sous charge. Les échecs sont **les six de la dette** et rien d'autre :
- 522 et 523 : coupe de tronc contournée, vraie boucle ;
- 642 : exploration clairsemée ;
- 644 et 645 : les deux famines du tiers lointain ;
- 2336 : « trésor : à deux nutriments … base de non-régression prise à 05807ab ».
Aucun intermittent R2 d'allocation.

`npm run verifier` : code 0 (« vérification : 229 fichiers, syntaxe correcte »).
`node tools/verif-j3.mjs --taches` : ok, aucune violation. Deux attentes : P0-2, et « E4c-1 : contre-épreuve « non
tenu » … », qui attend la seconde contre-épreuve.
`node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : ok, 114 critères.
`--criteres-md` réécrit `criteres.md` à l'identique : J3-53 reste « en cours ».
Registre des tâches : la ligne E4c-1 porte les corrections (description, commits, mutations, état). Son dernier commit
est f726a8d.

Au directeur, après ces corrections :
- D1 : la phase d'un relais sous la notion fermée (0, comme un provisoire, § 6.1 b refait) ;
- la fin du relais à l'étiolement et la fonte (§ 6.1 c) ;
- la mort d'un site voué, si elle est voulue (§ 6, point 5) ;
- une **seconde contre-épreuve** de D1 (texte) et de m1 (essais, sonde), comme la contre-épreuve le demande.
