# Lot I4c du J3 : les feuilles d'I4 à la grammaire U1, l'épingle avec proposition décalée, l'automate des échanges

Cahier du J3, § 0.29, décisions 141 (c) et (d) ; § 0.30, décision 143 (ui-u1 fondue dans j3 à be2281b). Version réduite :
quatre points dans l'ordre, arrêt propre là où le temps manque.

Le lot fait les points 1 à 3 et la sonde des mutations. Le point 4 (118 c) n'est pas fait (§ 2). Base : 66754df ; tête
du code et des captures : 1355bc0 ; puis le commit de ce rapport et des registres.

## 1. Ce qui est fait

### 1.1 Les feuilles d'I4 et le Front commun à la grammaire U1 (141 d)

Les feuilles de la rivale de l'acte II, du Troc (T1 à T5), du Tribut et de la proposition sont marquées `u1` (`enU1`,
src/interface/hud.js). La page leur pose `data-u1="1"` et `data-grille="0"` (src/interface/ecran-j2.js). Ce qui change :

- **Vu** dit d'abord la situation en mots, puis les chiffres. Pour la rivale : « Lichen : en Pacte avec toi », puis
  « 6 cellules · Humeur + 3 · au plus + 5 », puis la ligne du Pacte. (« · au plus + 5 » est ôté après la contre-épreuve :
  c'était la borne du report de campagne, non celle du lieu ; § 8, M1.) Pour le Troc et le Tribut, la question vient
  d'abord, puis l'étape (src/interface/textes/acte2.js). La première ligne de Vu est en gras, à `--t-mots`.
- **Chaque bouton** porte un signe et un mot : `span.signe`, puis `span.mot`, classe `u1b`, comme les boutons de coin
  d'U1. Les signes proposés sont dans `SIGNES_ECHANGE` : morsure ⋀, traiter ⊙, troc ⇄, tribut ⤓, pacte ∥, fusionner ⋈,
  accepter ✓, refaire ↻, retour ‹. Les boutons du nutriment et du montant prennent leur nombre pour signe et le
  nutriment pour mot (« 20 » et « S »).
- **Tailles** : `min-width` et `min-height` à `--bouton` (56 px, et 72 px à 1400 × 966) ; texte à `--t` (19 px à
  1400 × 966).
- **Mise en page** : la liste des décisions est une rangée. La colonne du J2 donnait des boutons de 1 068 px de large au
  banc, d'où une règle placée après elle. Une section Pourquoi sans ligne est cachée, et Vu prend la largeur.
- **Front commun** : son étiquette passe à l'échelle de la page (`optionsActe2.echelle = d.e`, src/interface/lentilles.js).
  Elle est posée au-dessus du contact, d'une hauteur d'étiquette à l'échelle : 19 px à 1400 × 966.

Essais (tests/feuilles-u1-acte2.test.mjs, 7 essais ; refontes de tests/rivale-acte2.test.mjs et de
tests/aides/rivale-acte2.mjs, formes d'avant citées) :

| Commit | Contenu | Échecs vus avant le code |
|---|---|---|
| ff8ba09 | essais seuls | 8 sur 15 |
| d1a3c84 | essai corrigé avant le code : les boutons cherchés dans la feuille, non dans tout le HUD, forme d'avant citée | vu encore en échec dans une copie à ff8ba09, 5 sur 5, dont « null !== '1' » pour data-u1 |
| 2e022c2 | code | |
| 6a73499 | essai : la rangée, vue au banc | « STYLE porte : … flex-direction: row … » |
| a621b40 | code | |
| a048833 | essai : le Pourquoi vide caché, vu au banc | « Troc T2 : Pourquoi vide, caché ; false !== true » |
| 5eaf2cd | code | |

### 1.2 L'épingle avec proposition hors de la case de contact (141 c)

`placeEpingleRivale(vue, l, echelle, xy)` (src/interface/vue-ecran.js) place l'épingle avec proposition (genre
`trocPropose`) hors de sa case. Elle va vers l'extérieur, à l'opposé des voisines de sa case qui sont à la rivale (somme
des vecteurs unitaires). Son centre est à `ECART_PROPOSITION` = 16 px (deux fois `RAYON_EPINGLE`) au-delà du bord de la
case, rapporté à l'échelle de la carte et borné à la carte. Une épingle sans voisine de la rivale ne bouge pas.

La place est la même partout :

- le dessin la lit (lentilles.js, une place gardée par trame) ;
- la sélection la lit (selection.js, `selectionnerJ2` avec `echelleCarte`) ;
- la loupe la lit aussi : controle.js passe `echelleCarte: camera.echelle`, parce que dans la loupe l'échelle de la
  sélection est grossie et la carte non.

Essais (bf76199, vus en échec) : la géométrie, « -3.5 px hors de la case (≥ 16) » avant le code ; l'épingle seule, 1 000
touchers bruités de ± 12 px, 777 sur 1 000 en paysage et 731 sur 1 000 en portrait avant le code. Code : 71eddf4.
Mesures après le code au § 4.

### 1.3 L'automate à l'écran : Troc, Accepter, Tribut, Pacte, Fusionner (141 d)

src/interface/automates/ecran.js :

- **Notions** : `notionCommande` lit la notion de l'acte. L'acte troc porte la notion troc ; tribut, pacte et
  fusionner portent la leur. Forme d'avant : traiter, pour tout acte. C'est la règle de `notionDeCommande` de
  tools/arene-acte2.mjs (lots R6 à R8).
- **Troc** : la feuille de la rivale (touchée sur son corps, comme Traiter), [Troc], [donne k1], [montant x],
  [demande k2]. Le fantôme part (T4). [Confirmer] est grisé tant que l'aperçu du champ 45 manque. L'automate attend donc
  l'aperçu aux trames suivantes, `ATTENTE_APERCU` = 10 trames au plus, puis confirme. Le y envoyé est celui de l'aperçu,
  pas celui de la décision (le contrôle n'en connaît pas d'autre). Un refus prévu à l'aperçu, un fantôme parti, ou
  l'attente passée annulent le fantôme, et la décision est comptée manquée. Tant que le Troc attend, rien d'autre ne se
  décide, et une décision suivante du même pouls est manquée, parce que son geste annulerait le fantôme.
- **Tribut** : [Tribut], puis [k1, x] (`tributMontant`, k = 3 k1 + rang de x dans MONTANTS_ECHANGE), puis [Confirmer].
  Un montant hors de MONTANTS_ECHANGE n'est pas joué.
- **Pacte, Fusionner** : leur bouton, puis [Confirmer].
- **Accepter** : un toucher sur l'épingle avec proposition à sa place dessinée (`placeEpingleRivale` à l'échelle de la
  carte, sur la carte d'observer()), puis [Accepter] et [Confirmer].

Essais : tests/automate-ecran-i4c.test.mjs, 6 essais, vus en échec 6 sur 6 (0099227). Code : 940e43a, 6 sur 6.

NOTION_DE_COMMANDE et A1 (8) avaient déjà ces cinq commandes (lots R6 à R8 : tools/arene-acte2.mjs l. 101 à 119 ;
tests/arene-acte2.test.mjs l. 235 à 250). Aucune notion n'est ajoutée, donc aucun cas (90 e).

### 1.4 La sonde des mutations (décisions 78 f, 86 j)

tools/sondes/mutations-i4c.mjs, sur le modèle de mutations-i4.mjs. Sa fumée est dans tests/outils-diagnostic.test.mjs :
vue en échec sans le script (cc2ab73), puis passe (c966eb6). Résultats au § 4.

### 1.5 Captures (141 d)

Les captures sont dans docs/v2/j3/captures/i4c/ : 14 scènes du banc d'I4 (tools/banc/i4-ecran.mjs, trames fabriquées)
à 1400 × 966, 369 × 905 et 823 × 707, soit 42 images, plus les trois relevés (`releve-<largeur>.json`). Le banc des
captures est tools/banc/i4c-captures.mjs. Elles ont été prises en d07fc0c, puis reprises en 1355bc0 après 141 c. La scène
epingles touche désormais l'épingle à sa place dessinée ; à son ancienne place, le toucher ouvre la feuille de la rivale.

## 2. Ce qui n'est pas fait

- **118 (c)** (GRANDEURS_J2 fondu dans GRANDEURS_AFFICHEES, ses trois colonnes remplies ; chemins et définitions des
  lignes `relations`, `proposition`, `raid`, `pulsions` du champ 39) : non fait, faute de temps. Il touche trois choses :
  - observer(), qui ne sort pas le champ 39 ;
  - tools/grandeurs.mjs (`acte2`, `comparerActe2`), qui n'en a pas la définition sur le monde ;
  - deux essais à refondre, J3-90 de tests/observer-acte2.test.mjs (ATTENDUES, ATTENDU) et J3-81 (b) de
    tests/donnees-lus.test.mjs (les ids uniques entre les deux tables).

  Le plan pour un lot suivant est au § 6.
- **Bulles d'U1 pour l'acte II** : aucune bulle de première rencontre n'est écrite pour la rivale de l'acte II, le Troc
  ou le Front commun. Leurs textes attendent la décision 44.
- **La case [Confirmer] du fantôme** reste celle du J2 : 48 px, texte seul. Les feuilles du Pacte et de la Fusion n'ont
  donc pas de bouton d'U1 sous le fantôme (relevé : ni troc5 ni troc5ok, ni pacte ni fusionner n'ont de bouton dans la
  feuille).
- **Le bandeau** garde ses textes de 14 px fixes à 1400 × 966 (`.nutriment`, `.jauge`, `.icone`). C'est le plus petit
  texte de chaque capture (« 40 S »), hors du lot.
- **Champ 42** : il attend les ambitions (141 d).
- **Les épingles des rivales à la grammaire U1** (141 d, « les épingles passent à la grammaire U1 ») : non fait (m4 de
  la contre-épreuve, § 8). Seule leur place a changé (141 c). Leurs marques gardent les tailles fixes du J2 : disque de
  6 px, anneau de la proposition de 11 px, étiquette posée 18 px au-dessus (src/interface/ecran-j2.js, boucle de
  `C.epinglesRivales`) ; le texte de l'étiquette, lui, suit déjà l'échelle (`etiquette` : 14 px × e, 19 px à 1400 × 966).

## 3. Écarts et Choix

| Point | Choix ou écart | Pourquoi |
|---|---|---|
| Banc des captures | Le banc d'U1 (tools/banc/ui-u1-captures.mjs) ne joue que des lieux de l'acte I. Les feuilles d'I4 ne s'y ouvrent pas. Le banc d'I4c reprend son relevé (RELEVE, chevauchements) sur le banc d'I4 à trames fabriquées. | écart déclaré |
| Signes et textes des feuilles | `SIGNES_ECHANGE` et les lignes de Vu en mots sont proposés au directeur (décision 44, comme 125 c). | aucun texte n'est arrêté |
| Écart de 141 (c) | « décalée … d'au moins une largeur de cible » est lu ainsi : le centre de l'épingle à 16 px (2 × RAYON_EPINGLE) au-delà du bord de la case, vers l'extérieur de la rivale, en px d'écran. | lecture à confirmer |
| Place dans la loupe | La place se calcule à l'échelle de la carte (camera.echelle), non à celle de la loupe. | sinon l'épingle bouge dans la loupe |
| Cache de la place | lentilles.js garde la place de chaque épingle par trame (clé : vue, vue.tic, x, y, org, genre, échelle). La place est passée en entiers (1/4 096 de case) à `versEcranDans`. | sans cela, la contre-épreuve C2 dépassait 96 octets par redessin (97,9) |
| ATTENTE_APERCU = 10 trames | Le nombre de trames entre le lancement du fantôme et son aperçu dans la page n'est pas mesuré. | au directeur |
| data-grille sous data-u1 | La mutation « data-grille gardé sous data-u1 » survit (0 échec sur 7) et ne compte pas parmi les mutations du lot. Elle est équivalente : la règle d'U1 vient après celles de la grille dans STYLE et l'emporte. | mutation équivalente |
| Budget | La ligne du budget est écrite à la fin, avant toute poussée, et non au premier commit comme aux lots précédents. | écart déclaré |

## 4. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| J3-93 (141 c), épingle avec proposition seule, paysage | 1 000 sur 1 000 ouvrent sa feuille, Wilson [0,9962 ; 1,0000], D13 passe ; 120 loupes (au lot I4 : 34 sur 46 ; avant le code : 777 sur 1 000) | `node --test --test-name-pattern="141 c\|première passe" tests/touchers-acte2.test.mjs` |
| J3-93 (141 c), épingle avec proposition seule, portrait | 1 000 sur 1 000, Wilson [0,9962 ; 1,0000], passe ; 273 loupes (au lot I4 : 33 sur 46 ; avant le code : 731 sur 1 000) | idem |
| J3-93 première passe, toutes cibles | paysage 1 000 sur 1 000 (5 loupes), portrait 1 000 sur 1 000 (32 loupes), Wilson [0,9962 ; 1,0000], passe ; chemins manqués 0 | idem |
| Allocations d'un redessin (contre-épreuve C2 : ≤ 96 octets sans panneau, ≤ 256 avec) | aucun 0,54 ; decisions 1,10 ; pouls 48,54 ; pioche 0,54 octet par redessin, 0 ramassage | `node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64 tests/aides/allocations-ecran-j2.mjs <variante> 7000` |
| verifier-ecran, Le dédale, graines 1 à 10 | 10 sur 10 gagnées par gestes (tics 5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 210, 6 620) ; directes 0, refus notion 0 et autres 0 ; un manqué à la graine 7, le même à la base 66754df ; 37,1 s murales (sous charge) | `node tools/verifier-ecran.mjs --graine <g> --json`, deux à la fois |
| J2-38, Scripté, graines 1 à 10 | Le détour 10 sur 10 (tic 6 290 partout) ; Premier contact 10 sur 10 (moyenne 3 342, min 2 940, max 4 620) ; La lampe 10 sur 10 (moyenne 4 676, min 4 410, max 5 020) ; mêmes moyennes, mêmes bornes que la référence de docs/v2/j3/ui-u1/contre-u1d.md ; 28,6 s, 23,7 s et 19,1 s (sous charge) | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10` |
| Mutations du lot | 14 sur 14 prises, 19,3 s murales (sous charge : nice -n 19) | `node tools/sondes/mutations-i4c.mjs <copie jetable de 940e43a, script de c966eb6>` |
| Relevé des captures, 1400 × 966 | 14 scènes ; 13 feuilles, toutes tiennent ; `--t` 19 px, `--bouton` 72 px ; boutons de 72 px, mots de 19 px ; première ligne de Vu 22 px ; pxMin 14 (« 40 S », bandeau) ; aucune coupe, aucun chevauchement | `SORTIE=docs/v2/j3/captures/i4c node tools/conteneur.mjs tools/banc/i4c-captures.mjs --page tools/banc/i4-ecran.html --largeur 1400 --hauteur 966 --attente 3000` |
| Relevé, 823 × 707 et 369 × 905 | 13 feuilles, toutes tiennent ; `--t` 14 px, `--bouton` 56 px ; boutons de 56 px, mots de 14 px ; première ligne 16 px ; pxMin 14 ; aucune coupe, aucun chevauchement | idem, `--largeur 823 --hauteur 707` et `--largeur 369 --hauteur 905` |

Les mutations, une à une (échecs sur essais) :

| Mutation | Échecs |
|---|---|
| U1 enU1 sans u1 | 5 sur 14 |
| U2 décisions sans signe ni mot | 1 sur 7 |
| U3 rangée ôtée | 1 sur 7 |
| U4 Pourquoi vide montré | 1 sur 7 |
| F1 Front commun posé sans l'échelle | 1 sur 7 |
| F2 Front commun à l'échelle 1 | 1 sur 7 |
| E1 aucun écart | 3 sur 6 |
| E2 sélection au centre de la case | 4 sur 6 |
| E3 dessin au centre de la case | 6 sur 6 |
| E4 loupe à l'échelle grossie | 1 sur 6 |
| A1 acte troc lu notion traiter | 1 sur 6 |
| A2 Troc sans attente de l'aperçu | 3 sur 6 |
| A3 Accepter au centre de la case | 2 sur 6 |
| A4 Tribut au montant de rang 0 | 1 sur 6 |

## 5. Captures regardées

Captures regardées pendant le lot (les premières ont été remplacées par la reprise de 1355bc0) :

- **rivale-1400** avant la rangée : boutons de 1 068 px de large. C'est la cause de 6a73499 et a621b40.
- **troc2-823**, avant puis après : Vu serrée à côté d'un Pourquoi vide. C'est la cause de a048833 et 5eaf2cd.
- **merci-1400, merci-369, tribut-1400, pacte-1400, troc5r-369** : chaque feuille tient, les boutons portent leur signe
  et leur mot.
- **besoins-1400** : le Front commun en 19 px, au-dessus du contact.
- **epingles-823** (avant 141 c) : l'épingle au centre de la case de contact.

Après la reprise de 1355bc0 :

- **epingles-823** : l'épingle « Troc · 18 s » est hors du corps du Lichen, à droite de sa colonne, et sa feuille
  s'ouvre. [Accepter] porte ✓ et « Accepter » en 56 px.
- **epingles-1400** : le même ; l'épingle est à 16 px du bord, son anneau touche presque le bord du corps à cette
  échelle (96 px par case). L'étiquette « Troc · 18 s » déborde sur la case de la rivale.

## 6. Au directeur

1. **Les textes et les signes des feuilles d'I4** sous U1 (`SIGNES_ECHANGE`, Vu en mots d'abord) : proposés, décision 44.
2. **La lecture de 141 (c)** (16 px au-delà du bord, en px d'écran) : à confirmer. À 1400 × 966, l'épingle reste près
   du bord (§ 5). Si une largeur de cible se lit en cases, il suffit de changer ECART_PROPOSITION.
3. **La case [Confirmer] du fantôme** (48 px, texte seul), commune aux actes du J2 et de l'acte II, et les 14 px fixes
   du bandeau à 1400 × 966 : hors de ce lot. Proposition : un lot d'U1 pour le fantôme et le bandeau.
4. **verifier-ecran et arene-ecran** (`partieEcranActe2`, tools/arene-ecran.mjs) ne passent pas `lancerFantome` au
   contrôle. L'aperçu du champ 45 n'y vient donc jamais : un Troc joué par gestes y serait toujours manqué après
   ATTENTE_APERCU trames. Le Dédale n'a pas de Troc, et rien n'y change. Proposition : brancher `lancerFantome`
   (src/jeu/fantome.js, puis republierTrame) dans ces outils, essai d'abord, avec le premier lieu à Troc livré à
   l'écran (L'étau).
5. **ATTENTE_APERCU** (10 trames) : à mesurer dans la page quand un lieu à Troc y est joué.
6. **118 (c)**, à reprendre. Plan proposé :
   - observer() sort `acte2.relations` (relationsDe pour les organismes 2 à 5) ;
   - tools/grandeurs.mjs gagne leur définition sur le monde, et `comparerActe2` les compare ;
   - les lignes `relations`, `proposition` et `raid` prennent les chemins `acte2.relations`, `acte2.relations.propose`
     et `acte2.relations.raid`, et `pulsions` prend `rivales.pulsions` ;
   - GRANDEURS_J2 entre dans GRANDEURS_AFFICHEES avec ses colonnes ou, condition et définition (fonctions de
     tools/grandeurs.mjs : flocons, taches, jetons, epingles, coeur, bilan, delie, structures, apercus, pioche,
     territoires, contact, rivales, observateur, fantome) ;
   - J3-90 et J3-81 (b) sont refondus, formes d'avant citées.

## 7. npm test et verifier

- `nice -n 19 npm test -- --test-concurrency=2` à 1355bc0, sous charge : 2 517 essais, 2 510 passent, 7 échouent ;
  20 min 12 s murales, processeur 63 min 43 s. Six de ces échecs sont la dette admise :
  - la coupe de tronc contournée s'il existe une boucle ;
  - la coupe d'une vraie boucle ;
  - l'exploration clairsemée ;
  - les deux famines du tiers lointain (graines 1 à 5, graines 1 à 20) ;
  - « trésor : à deux nutriments … base de non-régression prise à 05807ab ».

  Le septième est J3-111, décisions 129 (b) et 143 (tests/verif-j3.test.mjs). Il relevait les commits du lot « hors
  tâche » tant que leur ligne manquait au registre. Rejoué seul après l'ajout de la ligne de I4c-1 à
  docs/v2/j3/taches.md : 1 sur 1 passe, et `node tools/verif-j3.mjs --taches` rend ok, sans violation.
- Aucun échec d'allocation de R2.
- `npm run verifier` : code 0 (229 fichiers, syntaxe correcte ; 5,1 s).
- Gardes : les essais d'U1 et d'I4 passent dans la suite ; J2-38 gagne 30 parties sur 30 aux tics de référence (§ 4) ; J3-100 (Le dédale, graines 1 et 9, par gestes)
  passe ; verifier-ecran gagne les graines 1 à 10 du Dédale par gestes (§ 4).

## 8. Corrections après contre-épreuve

La contre-épreuve (docs/v2/j3/contre-i4c.md, f6f0a21) renvoie I4c-1 : un majeur (M1), quatre mineurs (m1 à m4) et une
note (n1). Chaque défaut a été rejoué avant d'être corrigé. Commits : b2783ce (essais de M1), c70653c (code de M1),
b284e78 (essais de m1 à m3 et fumée de la sonde), 39e7438 (sonde), d5ff3b6 (captures reprises), 7cbe0c5 (registre),
puis ce commit.

### 8.1 Défauts

| Défaut | Rejoué | Correction | Preuve |
|---|---|---|---|
| **M1** (majeur) : « · au plus + 5 » sur la feuille de la rivale de l'acte II | réel. `HUMEUR_BORNE` (5) est la borne du report de l'Humeur d'un lieu à l'autre (src/jeu/campagne.js l. 103-104). Dans un lieu, `HUMEUR` va de − 10 à + 10 (src/logique/humeur.js l. 16), et la trame ne porte aucune borne. Avec une Humeur de 6, l'essai neuf lit « 6 cellules · Humeur + 6 · au plus + 5 » | essai d'abord (b2783ce) : Humeur 6, 8, 10, 5 et − 10, la ligne égale « 6 cellules · Humeur ± h » et aucune ligne ne dit « au plus » ; les cinq assertions qui figeaient le texte (feuilles-u1-acte2, rivale-acte2) sont refondues, formes d'avant citées. Code (c70653c) : la ligne reprend la forme d'I4, sans borne (`HUMEUR_BORNE` n'est plus importé par textes/acte2.js). L'acte I garde sa ligne d'U1d (« au plus + 5 », décision du lot U1d, tests/textes-u1d.test.mjs) | vus en échec 3 sur 15 avant le code (« actual: '6 cellules · Humeur + 6 · au plus + 5' ») ; 15 sur 15 après. Mutation H1 de la sonde (la borne rendue) : prise, 3 sur 15 |
| **m1** : X3 (l'échelle ôtée de la clé de la place gardée, lentilles.js) survit | réel : le code est juste, l'essai manque | essai (b284e78, tests/touchers-acte2.test.mjs) : la même trame dessinée au palier × 1, puis après un `zoomer` × 2 ou × 1,5, en paysage et en portrait ; à chaque échelle, l'épingle dessinée est à moins de 0,5 px de `placeEpingleRivale` à l'échelle de la caméra | sous X3, mutation faite dans le dépôt puis fichier rendu : « échelle 14.14 px par case (après 7.07 → 14.14) : dessinée à 16.00 px de sa place (placeEpingleRivale) ». Sonde : X3 prise, 1 sur 7 |
| **m2** : X7 (`attente` non remise à null) survit | réel : l'essai manque | essai (b284e78, tests/automate-ecran-i4c.test.mjs) : un Troc confirmé à l'aperçu, puis un Pacte décidé au pouls suivant (tic 719), joué par gestes et soumis ; `soumis` donne troc puis pacte, et rien n'est manqué. Le banc de l'essai prend une option `decider` (une décision par appel) | sous X7 : 2 échecs sur 8 (m2 et m3). Sonde : X7 prise, 2 sur 8 |
| **m3** : X5 (un fantôme parti ne finit pas l'attente) survit | réel : l'essai manque. La mutation est presque équivalente : seul le moment où la décision est comptée manquée change | essai (b284e78) : [‹] à T4 pendant l'attente annule le fantôme ; à la trame suivante (tic 660), la décision est manquée, rien n'est soumis, et rien d'autre n'est compté aux dix trames suivantes | sous X5 : 1 échec sur 8. Sonde : X5 prise, 1 sur 8 |
| **m4** : « les épingles passent à la grammaire U1 » (141 d) n'est dit ni fait ni non fait | réel : les marques des épingles des rivales gardent 6, 11 et 18 px fixes (src/interface/ecran-j2.js) | **non fait**, porté au § 2. Les mettre à l'échelle (× e, e ≈ 1,35 à 1400 × 966) donnerait un anneau de 14,9 px de rayon et de 2 px de trait, alors que son centre n'est qu'à 16 px du bord de la case de contact (ECART_PROPOSITION, lecture de 141 c) : l'anneau toucherait le bord de la case de la rivale. Le choix dépend donc de la lecture de 141 (c) ; il va au directeur (§ 8.3) | lecture du code (ecran-j2.js, boucle de `C.epinglesRivales` ; `etiquette` met déjà le texte à 14 px × e) |
| **n1** (note) : « 8 sur 15 » au § 1.1 | la contre-épreuve compte 8 échecs sur 12 essais pour les deux fichiers de ff8ba09 ; le nombre d'échecs est le même | rien à changer au code ; le tableau du § 1.1 se lit « 8 échecs », sur 12 essais selon la contre-épreuve | contre-i4c.md § 1 |

La sonde des mutations du lot (tools/sondes/mutations-i4c.mjs) porte désormais H1, X3, X5 et X7. Sa fumée
(tests/outils-diagnostic.test.mjs) les attend ; forme d'avant citée, titre de l'essai gardé.

### 8.2 Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| Mutations du lot | 18 sur 18 prises, 25,1 s murales (sous charge, nice -n 19) : U1 6 sur 15 ; U2, U3, U4, F1, F2 1 sur 8 ; E1 3 sur 7, E2 4 sur 7, E3 7 sur 7, E4 1 sur 7 ; A1 1 sur 8, A2 5 sur 8, A3 2 sur 8, A4 1 sur 8 ; H1 3 sur 15 ; X3 1 sur 7 ; X5 1 sur 8 ; X7 2 sur 8 | `nice -n 19 node tools/sondes/mutations-i4c.mjs <copie jetable de 39e7438> --json` |
| Captures reprises | à 1400 × 966, 823 × 707 et 369 × 905, seules rivale, merci, pacte et fusionner changent. Les relevés ne diffèrent que par la ligne « 6 cellules · Humeur + 3 » et, en portrait, par les boutons remontés de 17 px (la ligne tient sur une ligne). 13 feuilles sur 13 tiennent, 0 coupe, 0 chevauchement, pxMin 14 aux trois tailles. i4c-rivale-369x905 regardée : la ligne tient sur une ligne, les cinq boutons en signe et mot | `SORTIE=docs/v2/j3/captures/i4c nice -n 19 node tools/conteneur.mjs tools/banc/i4c-captures.mjs --page tools/banc/i4-ecran.html --largeur L --hauteur H --attente 3000` |
| verif-j3 --taches | ok, aucune violation ; attente : la seconde contre-épreuve d'I4c-1 | `node tools/verif-j3.mjs --taches` |
| npm run verifier | code 0, 229 fichiers, syntaxe correcte | `nice -n 19 npm run verifier` |
| npm test | 2 521 essais (2 517 et les 4 neufs), 2 515 passent, 6 échouent : les six de la dette nommée seuls (n° 522, 523 : les deux coupes ; 642 : l'exploration clairsemée ; 644, 645 : les deux famines du tiers lointain ; 2326 : « trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 d'allocation ; J3-111 passe. 18 min 21 s murales (sous charge) | `nice -n 19 npm test -- --test-concurrency=2` à 7cbe0c5 |

### 8.3 Au directeur

1. **M1, texte de la ligne de l'Humeur à l'acte II** (décision 44) : la forme d'I4, sans borne (« 6 cellules · Humeur
   + 3 »), est remise. L'autre voie, la borne du lieu (+ 10) lue dans la trame, demande un champ neuf : elle n'est pas
   prise sans décision. À l'acte I, « au plus + 5 » (lot U1d) reste. Il dit la borne du report de campagne, alors que
   l'Humeur d'un lieu de l'acte I va aussi de − 10 à + 10. Cette lecture est aussi à trancher.
2. **m4, épingles à la grammaire U1** : non fait. Proposition : les mettre à l'échelle (disque 6 × e, anneau 11 × e,
   étiquette à 18 × e au-dessus) quand la lecture de 141 (c) sera tranchée. À 16 px d'écart, l'anneau mis à l'échelle
   touche la case de contact à 1400 × 966. À 48 px (la plus petite cible du cahier, J3-101), il en reste loin.
   L'essai d'abord porterait sur les rayons dessinés à 823 × 707 et 1400 × 966, et 141 (c) serait remesuré.
3. Restent ceux du § 6 et de la contre-épreuve : lecture de 141 (c) (16 ou 48 px), 118 (c) non fait, [Confirmer] du
   fantôme hors d'U1, ATTENTE_APERCU non mesuré, `lancerFantome` absent de verifier-ecran et d'arene-ecran.
