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
  (champ vivant). La « mort du site » de la lettre est couverte : un site qui meurt n'a plus de cellules de Citerne
  active, et les vivantes reprennent 1 au passage suivant.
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

- **Cœur relais (J3-53 point 8 ; partie 3 § 2.8, l. 4227 du cahier)**. Le code n'a aucun champ « relais » dans les cœurs.
  Le seul drapeau voisin est `provisoire` (`coeur.js` : `PLAFOND_PROVISOIRE = [40, 20, 15]`, fonte dans un autre cœur du
  même corps). Ajouter un champ aux cœurs touche les empreintes du J2 (J2-45). Il manque aussi trois choses que le
  cahier ne tranche pas :
  - `phaseRelais` n'a de définition ni dans le cahier (cité l. 4227 et l. 6441 seulement) ni dans la conception ;
  - le sort du relais quand son site s'étiole ou meurt n'est pas écrit ;
  - la fonte n'est pas écrite non plus : un relais dans le corps d'un autre cœur fond-il comme un provisoire ?
  Coder sans ces trois points serait inventer une règle (§ 6.2 de la partie 1). Propositions au § 6.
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
   - (b) **`phaseRelais`** = tic de naissance du relais modulo le battement de l'organisme. Son pouls part de là, ce qui
     lui donne un « pouls propre ».
   - (c) **Fin du relais** : quand son site s'étiole ou meurt, le relais reste un cœur, comme un provisoire (il fond s'il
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
