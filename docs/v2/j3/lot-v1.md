# Lot V1 du sprint S1 : Premier contact, gagner et savoir pourquoi

Cahier du J3, § 0.33, décision 148, points a à d. Le point e (un joueur neuf) revient à un autre agent, plus tard.
Base : `j3` = 11e0aef (« v2 : relecture neuve, Carmin »). Tout le travail est sur `j3`, dans l'ordre essai seul (vu
échouer) puis code. Toutes les parties et toutes les durées sont mesurées **sous charge** : 4 cœurs partagés avec une
autre file, `nice -n 19`, deux processus lourds au plus. Aucune mesure de coût. Aucune règle et aucune donnée de lieu
n'ont été touchées. Aucun run de CI.

**En bref.**

| Point | Verdict | Pourquoi |
|---|---|---|
| (a) diagnostic mesuré | **fait** | sonde `tools/sondes/merci-contact-v1.mjs` et sa fumée ; graines 1 à 10 : politique à l'écran 9 mercis et 9 victoires sur 10, toutes par le siège ; joueur naïf 0 sur 10 (deux variantes) |
| (b) panneau Objectif à deux voies | **fait** | champ 47 « Voies de la rivale » écrit par la logique (trame.md) ; « Épargner ou dévorer : mets son cœur à ta merci (pression n sur 6) » et « ou ne lui laisse aucune cellule (reste N) » ; Menace « Azur à ta merci, encore 0:18 » ; la feuille Dévorer / Épargner s'ouvre seule et garde Azur au-dessus d'elle |
| (c) cartes de fin | **fait** | `src/interface/textes/fins.js` : cause en clair et « Pour gagner : … » pour les six lieux de la campagne ; une victoire dit ce qui l'a donnée ; « Fin datée » devient « Temps écoulé » |
| (d) règle | **non requise** | 9 sur 10 ≥ 7 sur 10 : aucune règle changée, aucune proposée ; ce que le directeur doit savoir est au § 6 |
| captures | **faites** | 1400 × 966 et 823 × 707, Playwright, Chromium sans tête ; regardées une à une (§ 5) |

## 1. Fait

### 1.1 Commits (sur `j3`, après 11e0aef)

| Commit | Genre | Contenu |
|---|---|---|
| 88fd046 | essai seul, vu échouer | (a) fumée de la sonde merci-contact-v1 (politique à l'écran et naïf, graine 1) ; le naïf n'importe que l'interface |
| 717f522 | code | (a) `tools/sondes/merci-contact-v1.mjs`, `tools/automates/naif-contact-ecran.mjs`, options de `tools/arene-ecran.mjs`, relevé `docs/v2/j3/merci-contact-v1.jsonl` |
| 7502197 | essais seuls, vus échouer | (b) champ 47, panneau à deux voies, Menace de la merci, feuille qui garde Azur au-dessus d'elle ; essais de taille de trame refondus (78·N + 17 448), formes d'avant citées |
| 9f0812d | essais seuls | (b) listes des champs et des parties de `trame-format` et `trame-j2` refondues pour le champ 47, formes d'avant citées |
| e8a94ef | code | (b) `trame-format.js` (champ 47, VO_*), `trame.js` (`ecrireVoies`), `lecteur-trame.js`, `textes/acte1.js`, `hud.js`, `controle.js`, `tools/arene-ecran.mjs`, `docs/v2/trame.md` |
| 780cf5c | essais seuls, vus échouer | (c) quatre essais neufs dans `victoires-v1` ; refontes dans `carnet-acte2`, `relecture-u1e` et `hud`, formes d'avant citées |
| fd7f718 | code | (c) `textes/fins.js` neuf ; `ecran-j2.js`, `hud.js`, `textes/eveil.js` |
| 5790609 | essai seul, vu échouer (attendu 317, obtenu 207) | (b) la Menace se pose sous le panneau Objectif quand il grandit |
| 6b7015e | code | (b) `ecran-j2.js` : `sousObjectif()`, la Menace sous le bas réel du panneau |
| c8e02b1 | outil et captures | `tools/banc/v1-contact-captures.mjs` ; captures et relevés de `docs/v2/j3/captures/v1/` (ajoutés par `git add -f`, comme aux lots d'avant ; 3,4 Mo) |
| (ce commit) | docs | ce rapport et la ligne du registre `taches.md` |

`tests/victoires-v1.test.mjs` compte 13 essais : 2 pour (a), 7 pour (b), 4 pour (c). Chaque essai nomme dans son
commentaire la mutation qu'il prend.

### 1.2 (a) Le diagnostic

La sonde joue Premier contact à l'écran : `partieEcranJ2` de `tools/arene-ecran.mjs`, `observer()`, gestes bruités de
± 12 px passés par `controle.js`, profil « paysage », soit 823 × 707 (`PROFILS_J2.paysage` ; « 1400 × 966 » écrit ici jusqu'à
S1-1e était faux : m1 de contre-v1.md). Elle prend l'un de trois joueurs :
- `ecran` : la politique à l'écran du lieu, `creerPolitiqueEcran('contact')`, qui choisit Dévorer ;
- `naif` : `tools/automates/naif-contact-ecran.mjs`, variante « etiquette ». Il mord la cellule que l'étiquette d'Azur
  désigne, et il épargne à la merci ;
- `naifContact` : le même joueur, variante « contact ». Il mord la cellule d'Azur au contact de son corps la plus proche
  de l'étiquette.

Le naïf fait ce que dit la ligne de début du lieu (« Mords-la jusqu'à son cœur : à ta merci, choisis Dévorer ou
Épargner. ») et rien de plus. Il ne coupe pas, ne pousse pas et ne règle rien. Il ne lit que la vue observée.

Commande (sous charge) :
`nice -n 19 node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs ecran,naif,naifContact --json`
Relevé : `docs/v2/j3/merci-contact-v1.jsonl`. Il contient une ligne par partie, puis un résumé par joueur.

| Joueur | Merci | Victoires | Voie | Tic de la première merci (min / médiane / max) | Pertes |
|---|---|---|---|---|---|
| ecran | **9 / 10** | 9 / 10 | siège 9, pression 0 | 2 571 / 3 271 / 4 431 | graine 4, finDatee au tic 5 999 |
| naif | **0 / 10** | 0 / 10 | — | — | 10 finDatee au tic 5 999 |
| naifContact | **0 / 10** | 0 / 10 | — | — | 10 finDatee au tic 5 999 |

Le détail pour `ecran`, graine par graine :
- tic de la merci : g1 2 571, g2 2 881, g3 3 271, g5 3 411, g6 2 681, g7 4 431, g8 3 851, g9 4 141, g10 2 901 ;
- premier tic où la brèche est coupée : 2 521, 2 281, 1 741, 3 361, 2 521, 4 381, 3 481, 3 601, 1 981 ;
- graine 4 : `compteMax` 0, brèche jamais coupée, Azur garde 49 cellules à la fin.

Le détail pour les naïfs :
- contact avec Azur dans 10 parties sur 10 ;
- Azur assiégée entre les tics 2 511 et 4 200 ;
- brèche jamais coupée ;
- `compteMax` par graine : [0, 1, 0, 1, 0, 0, 0, 0, 0, 0] pour les deux variantes ;
- cellules d'Azur à la fin (`naif`) : 33, 16, 2, 7, 26, 6, 29, 5, 49, 8. `naifContact` donne les mêmes, sauf à la
  graine 3 : 12.

**Pourquoi la partie rapportée a pu finir sans victoire.** Il y a deux voies de merci (`traiter.js`, `MERCI.pas` 6,
`MERCI.duree` 180) :
- **La pression.** Six pas de suite où le joueur presse un cœur d'Azur. Elle n'aboutit presque jamais : le plus long
  compte des naïfs est 1 sur 6, en 20 parties. Même la politique à l'écran n'a aucune merci par la pression.
- **Le siège.** Il faut couper les cellules d'Azur dans la brèche de deux cases (x 78 à 82, y 56 à 57). Azur, coupée de
  ses flocons, dépérit et passe à merci en six pas. C'est la seule voie qui marche dans les mesures : 9 sur 9.

Avant ce lot, l'écran ne disait ni qu'il fallait couper la brèche, ni combien de cellules il restait à Azur. Un joueur
qui mord Azur « jusqu'à son cœur », comme le demande la ligne de début, presse sans jamais compléter les six pas. Il
n'a donc jamais la merci et perd à 10:00 par la fin datée. La carte de fin disait alors « Fin datée », sans cause ni
remède. Le naïf finit souvent avec Azur réduite (2 à 8 cellules aux graines 3, 4, 6, 8 et 10), sans le savoir : la
voie « ne lui laisse aucune cellule » était proche, et rien ne la montrait.

### 1.3 (b) Le panneau Objectif, la Menace et la feuille

- **Champ 47 « Voies de la rivale »** (Int32 × 4, à 17 432 + 78·N ; la trame fait désormais 78·N + 17 448 octets :
  Éveil 861 096, 114 × 114 1 031 136). Il est écrit par la logique (`ecrireVoies` dans `trame.js`) et documenté dans
  `docs/v2/trame.md` (ligne 70 et § « Champ 47 »). Ses quatre valeurs :
  - VO_PRESSION : le plus long compte de pas de merci, borné à 6 ;
  - VO_PAS : 6 ;
  - VO_RESTE : les cellules vivantes d'Azur, révélées ou non ;
  - VO_SIEGE : bit 1 la brèche coupée, bit 2 Azur assiégée.

  Les quatre valent −1 hors de l'objectif rivale.
- **Panneau Objectif** (`hud.js`, `voiesRivale` de `textes/acte1.js`) : « Épargner ou dévorer : mets son cœur à ta
  merci (pression n sur 6) » et « ou ne lui laisse aucune cellule (reste N) ». Forme d'avant, citée dans le code :
  « Azur : l'épargner, ou ne lui laisser aucune cellule ».
- **Menace** : « À ta merci » / « Azur à ta merci, encore 0:18 » / « Choisis Dévorer ou Épargner avant la fin. »
  (`MOT_MERCI`, `titreMerci`, `LIGNE_MERCI`).
- **Placement de la Menace.** Elle se pose sous le bas réel du panneau Objectif (`sousObjectif()` dans `ecran-j2.js`,
  `offsetHeight` + 8 px à l'échelle), jamais plus haut que sa place d'avant. Le défaut a été vu au banc : le panneau à
  deux voies couvrait la Menace de 99 px en 1400 × 966 (relevé `chevauchements [["objectif","menace",300,99]]`).
  Après le correctif, tous les relevés donnent `chevauchements []`.
- **Feuille Dévorer / Épargner.** Elle s'ouvrait déjà seule à la merci (événement du champ 28, `controle.js`). Elle
  garde désormais la cellule révélée la plus basse d'Azur au-dessus d'elle (`garderRivaleAuDessus`), et ne recouvre
  donc pas le corps.

### 1.4 (c) Les cartes de fin

`src/interface/textes/fins.js` donne une cause en clair (RAISONS_FIN) et un « Pour gagner : … » (POUR_GAGNER) pour
chaque lieu :

| Lieu | Cause (exemple) | Pour gagner |
|---|---|---|
| Éveil | « Tu n'as pas tenu 3 flocons à la fois. » | « tiens 3 flocons à la fois, hors le premier. » |
| Le détour | « Le flocon riche n'était plus relié à la fin. » / « Après un prélèvement, le flocon riche n'a pas été relié en 1:30. » | « garde le flocon riche relié ; coupé, relie-le en 1:30. » |
| Premier contact | « Azur n'a été ni épargnée ni dévorée. » | « mets son cœur à ta merci, puis choisis. » |
| La lampe | « Le flocon riche n'était pas tenu après la lampe, ou le flocon caché n'a pas été touché. » | « touche le flocon caché, puis tiens le riche après la lampe. » |
| Le dédale | sa ligne de l'acte II (`ligneIssue`) | « mène ton cœur de départ hors du dernier cercle de murs. » |
| Carmin | sa ligne de l'acte II | « garde 100 P en stock et tes 2 colonies au-dessus de 60 P jusqu'à la fin de la ronde 4. » |

Les causes communes à tous les lieux : « Ton organisme n'a plus de cellule. », « Ton dernier cœur est mort. »,
« L'objectif ne pouvait plus être tenu. ».

Une victoire dit ce qui l'a donnée :
- Éveil : « Tu as tenu 3 flocons à la fois. » ;
- Le détour : « Le flocon riche est resté relié après les 2 prélèvements. » ;
- Premier contact : le choix fait sur Azur (« Tu as dévoré Azur. »), sinon « Azur est épargnée, ou n'a plus de
  cellule. » ;
- La lampe : la carte « Fin de l'acte I » porte la ligne VICTOIRE_LAMPE ;
- Le dédale et Carmin : leurs lignes de l'acte II.

Le titre de la fin datée devient « Temps écoulé » (`ISSUES.finDatee` dans `eveil.js`, forme d'avant citée). La carte
du J1 seul (`carteFinModele`) reçoit les mêmes lignes pour Éveil. Les chiffres sont ceux des données des lieux, et
`victoires-v1` les relit. Le nom de La lampe vient de `campagne.js` (règle de `carnet-acte1` : aucun autre fichier de
`src/` n'écrit un nom de lieu).

## 2. Les critères, un à un

| Critère (§ 0.33, décision 148) | Atteint | Preuve |
|---|---|---|
| (a) sonde sous tools/sondes avec sa fumée | oui | `tools/sondes/merci-contact-v1.mjs` ; fumée dans `tests/victoires-v1.test.mjs` (88fd046 vu échouer : module absent) |
| (a) deux joueurs, graines 1 à 10 : part des mercis, tic, issue | oui | § 1.2 ; relevé `merci-contact-v1.jsonl` |
| (a) dire pourquoi la partie rapportée a pu finir sans victoire | oui | § 1.2 : la pression n'aboutit pas, seul le siège (brèche coupée) mène à la merci, et l'écran ne le disait pas |
| (b) panneau à deux voies avec leur progression, lues à la trame | oui | champ 47, `voiesRivale` ; captures 02-debut (§ 5) |
| (b) une Menace annonce la merci et son temps | oui | « Azur à ta merci, encore 0:18 » ; captures 03-merci |
| (b) la feuille s'ouvre seule sans couvrir le corps | oui | `garderRivaleAuDessus` ; captures 04-feuille : Azur au-dessus de la feuille |
| (b) champ manquant écrit par la logique et documenté | oui | `ecrireVoies` (trame.js) ; `docs/v2/trame.md` |
| (c) cause en clair et « Pour gagner » pour les six lieux | oui | `fins.js` ; essais (c) de `victoires-v1` ; captures 05-fin et 03-fin |
| (c) « Fin datée » disparaît de l'écran du joueur | oui | `ISSUES.finDatee` = « Temps écoulé » ; essai de `victoires-v1` ; capture 823 g2 |
| (c) une victoire dit ce qui l'a donnée | oui | « Tu as dévoré Azur. » aux captures 05-fin ; VICTOIRES, VICTOIRE_LAMPE |
| (d) règle si moins de 7 sur 10 | sans objet | 9 sur 10 ; aucune règle changée |
| essais d'abord, commis seuls, vus échouer | oui | 88fd046, 7502197, 9f0812d, 780cf5c, 5790609, chacun avant son code |
| essais refondus citant leur forme d'avant | oui | 7502197, 9f0812d, 780cf5c (commentaires « Forme d'avant ») |

## 3. Non fait

- **Point e** (un joueur neuf) : hors de ce lot, il revient à un autre agent.
- **Aucune proposition de règle mesurée.** (d) ne l'exige pas (9 sur 10). Une piste est au § 6, non mesurée.
- **Aucun indice à l'écran pour la brèche.** VO_SIEGE est écrit dans la trame, mais le panneau ne le montre pas :
  l'écran dit « mets son cœur à ta merci » sans dire comment. Montrer le siège serait un texte neuf, au directeur.
- **Pas d'essai pour l'outil de banc** `tools/banc/v1-contact-captures.mjs`. Il a été joué seulement, comme les bancs
  d'avant.
- Aucune mesure de coût, aucun run de CI.

## 4. Écarts

1. **Le banc de la page diffère de l'arène.** À la graine 4, la sonde (arène, 823 × 707) perd par finDatee. Au banc de
   la page, à la même taille, elle perd aussi, mais par plusDeCellule au tic 5 001, sans merci ; en 1400 × 966, elle passe à
   merci au tic 3 861 et gagne au tic 3 900 (deux tailles : pas la même comparaison ; m1 de contre-v1.md, corrigé en S1-1e). La politique à l'écran joue par gestes sur la caméra et la taille de la
   page : la partie dépend de l'écran. Les chiffres du § 1.2 sont ceux de l'arène, et seulement d'elle.
2. **La merci dure peu sous l'automate.** La politique à l'écran choisit dans les tics qui suivent la merci (merci au
   3 861, fin au 3 900). Le banc avance donc d'un tic à la fois dès que le panneau dit « pression ≥ 5 sur 6 ». Un
   premier passage en 1400 × 966 à la graine 1 avait gagné par Dévorer au tic 2 880 sans saisir la merci : c'est ce
   qui a motivé ce pas.
3. **Le placement de la Menace lit `offsetHeight`.** Il lit une mesure du DOM : sous Node, l'essai la fixe à la main
   (`tests/aides/dom.mjs`). Le panneau à deux voies est long, et son texte passe sur trois lignes en 823 × 707.
4. **VO_RESTE compte les cellules non révélées d'Azur.** Le panneau donne donc au joueur un nombre qu'il ne voit pas
   sur la toile. C'est un Choix de ce lot, au directeur (§ 6).
5. **Le relevé de 823 g4 garde seulement ses données.** Ses images ont été retirées : elles ne montraient ni merci ni
   victoire.
6. **Captures 01-titre non versées.** Seules les vues demandées sont gardées.

## 5. Captures regardées

Commande (sous charge, Playwright, Chromium sans tête, SwiftShader) :
`PREFIXE=… nice -n 19 node tools/conteneur.mjs tools/banc/v1-contact-captures.mjs --largeur L --hauteur H --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=contact&graine=G&automate=ecran&vitesse=0&dpr=0.5"`.
Les parties perdues (`perdu`) sont jouées sans `automate`. Tous les relevés (`*-releve.json`) donnent `erreurs []` et
`chevauchements []`. Chaque image a été ouverte et regardée (Read).

**1400 × 966, graine 4, automate à l'écran** (`contact-1400-g4-*`)
- `02-debut` (tic 0) : le panneau Objectif montre « Épargner ou dévorer : mets son cœur à ta merci (pression 0 sur
  6) », « ou ne lui laisse aucune cellule (reste 40) », « Temps restant 10:00 » et « À 0:00, le lieu est perdu. ».
- `03-merci` (tic 3 861) : la Menace est sous le panneau : « À TA MERCI / Azur à ta merci, encore 0:18 / Choisis
  Dévorer ou Épargner avant la fin. ». Le panneau dit « pression 6 sur 6 » et « reste 43 ».
- `04-feuille` (tic 3 861) : la feuille Dévorer / Épargner est ouverte, avec « Temps arrêté : choisis ». L'anneau et le
  corps d'Azur sont visibles au-dessus de la feuille.
- `05-fin` (tic 3 900) : « Objectif tenu / Acte I · Jour 3 · Premier contact / Durée 6:30 / Pic de cellules : 174 / Tu
  as dévoré Azur. / [Continuer] [Rejouer] ».

**1400 × 966, graine 1, sans automate** (`contact-1400-perdu-03-fin`, tic 5 307) : « Plus de cellule / … / Durée
8:50 / Pic de cellules : 102 / Ton organisme n'a plus de cellule. / Pour gagner : mets son cœur à ta merci, puis
choisis. / [Rejouer] ».

**823 × 707, graine 1, automate à l'écran** (`contact-823-g1-*`)
- `02-debut` : le panneau tient dans la page.
- `03-merci` et `04-feuille` (tic 2 931) : la Menace « Azur à ta merci, encore 0:18 » est sous le panneau, qui dit
  « pression 6 sur 6 » et « reste 101 ». La feuille montre « Azur 86 cellules ». Azur est au-dessus de la feuille.
- `05-fin` (tic 2 940) : « Objectif tenu / Durée 4:54 / Pic de cellules : 207 / Tu as dévoré Azur. ».

**823 × 707, graine 2, automate à l'écran** (`contact-823-g2-03-fin`, tic 5 999) : « Temps écoulé / Acte I · Jour 3 ·
Premier contact / Durée 10:00 / Pic de cellules : 261 / Azur n'a été ni épargnée ni dévorée. / Pour gagner : mets son
cœur à ta merci, puis choisis. / [Rejouer] ». « Fin datée » n'y figure plus.

**823 × 707, graine 1, sans automate** (`contact-823-perdu-03-fin`, tic 5 307) : « Plus de cellule … Durée 8:50 …
Ton organisme n'a plus de cellule. / Pour gagner : … ».

## 6. Au directeur

- **D1, (d) sans objet.** La politique à l'écran passe à merci dans 9 parties sur 10, au-dessus du seuil de 7 sur 10 :
  aucune règle n'est proposée. Mais **un joueur naïf qui suit l'écran perd 10 sur 10**, dans ses deux variantes. Toutes
  les mercis mesurées viennent du siège (brèche coupée), aucune de la pression (compte maximal 1 sur 6).
- **D2, piste de règle, non mesurée.** Une merci par le siège sans brèche coupée (Azur assiégée par le corps du joueur
  seul) rendrait la voie que le naïf suit presque à chaque partie : il assiège Azur dans 10 parties sur 10, entre les
  tics 2 511 et 4 200. Elle se mesurerait dans une copie jetable avec la même sonde, avant et après. Ce lot ne l'a pas
  fait : (d) ne le demandait pas sous ce seuil.
- **D3, indice d'écran.** Le siège (VO_SIEGE) est dans la trame mais pas à l'écran. Une ligne du type « coupe-la de ses
  flocons » serait un texte neuf, à décider.
- **D4, VO_RESTE.** Il compte aussi les cellules non révélées d'Azur. Faut-il le borner aux cellules révélées ?
- **D5, page et arène.** Le banc de la page ne rejoue pas la partie de l'arène (écart 1). Pour juger une partie
  rapportée, la page à sa taille fait foi, pas l'arène.

## 7. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| merci et victoires, politique à l'écran, graines 1 à 10 | 9 / 10 et 9 / 10 (siège 9, pression 0) | `nice -n 19 node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs ecran,naif,naifContact --json` |
| tic de la première merci | min 2 571, médiane 3 271, max 4 431 | idem |
| merci, naïfs (deux variantes) | 0 / 10 et 0 / 10, compte maximal 1 sur 6 | idem |
| captures, erreurs et chevauchements | 0 et 0 dans les 6 relevés | `PREFIXE=… nice -n 19 node tools/conteneur.mjs tools/banc/v1-contact-captures.mjs …` |
| essais ciblés après (c) | 150 passent, 0 échouent (11 fichiers) | `nice -n 19 node --test tests/{victoires-v1,carnet-acte2,relecture-u1e,hud,hud-j2,carnet-acte1,carmin-i5,ecran-j2,textes-eveil,frontiere,lexique}.test.mjs` |
| essais ciblés après la Menace | 87 passent, 0 échouent (7 fichiers) | `nice -n 19 node --test tests/{victoires-v1,ecran-j2,ui-u1,menace-u1e,chevauchements-u1,banc-chevauchements-u1e,hud-j2}.test.mjs` |

## 8. Suite complète, vérificateur, registre

### 8.1 Sur c8e02b1 (tout le code et les captures en place ; seuls ce rapport et la ligne du registre restaient à commettre)

- **Suite complète**, `nice -n 19 npm test` : 2 640 essais, 2 634 passent, 6 échouent. Ce sont les six de la dette :
  - n° 555, coupe de tronc contournée ;
  - n° 556, vraie boucle ;
  - n° 683, exploration clairsemée ;
  - n° 685 et 686, les deux famines du tiers lointain ;
  - n° 2410, « trésor : à deux nutriments … base de non-régression prise à 05807ab ».

  Aucun autre échec, et aucun intermittent d'allocation de R2 dans ce passage. Durée 2 362 s, sous charge.
- **Vérificateur**, `nice -n 19 npm run verifier` : code 0. Il dit « documents : 6 actes, un épilogue, 23 lieux,
  tableau des actes à jour », « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » et « vérification : 232
  fichiers, syntaxe correcte ».
- **Registre**, `nice -n 19 node tools/verif-j3.mjs --taches` (avec la ligne V1) : `ok true`, aucune violation. V1
  attend sa contre-épreuve (« aucune contre-épreuve inscrite »), qui revient à un autre agent.

## 9. Corrections après contre-épreuve

La contre-épreuve du joueur neuf (`docs/v2/j3/neuf-v1.md`, commit e107cab) renvoie V1 avec neuf défauts (§ 6 de son
rapport). Chacun a été rejoué. Ceux qui sont réels et se corrigent sans règle ni texte neufs ont un essai d'abord, vu
échouer et commis seul, puis leur correction dans un autre commit. Les autres vont au directeur ci-dessous, avec la
raison prise au cahier. Toutes les mesures sont faites au conteneur, sous `nice -n 19`, **sous charge** (4 cœurs
partagés avec une autre file).

### 9.1 Commits (sur `j3`)

| Commit | Quoi |
|---|---|
| a924293 | `tests/neuf-v1.test.mjs`, sept essais seuls. Vus échouer : 0 passent, 7 échouent (sortie ci-dessous) |
| edcfae9 | le code : `controle.js`, `hud.js`, `ecran-j2.js`, `textes/eveil.js`, `lentilles.js`, `principal.js`. Après : 7 passent sur 7 |
| (ce commit) | cette section |

Les échecs vus avant le code (`nice -n 19 node --test tests/neuf-v1.test.mjs` sur a924293) :

- M1 : `feuille encore ouverte : {"genre":"traiter","org":2,"leve":false,"puces":[]}` ;
- M2 : `mordre` : `+ undefined` (l'aperçu ne porte pas de nom) ;
- m1 : `Cible : sol · âge 0:00` ;
- m2 : `jetons du bandeau contre jetons de la logique` : au tic 900, bandeau `['pris', 'pris', 'immobilise']` pour
  2 jetons dans la logique ;
- m3 (légende) : `1400 : légende {"x":1072,"y":611,"l":316,"h":203} sous le Pouls {"x":80,"y":696,"l":1096,"h":270}` ;
- m3 (étiquettes) : `« tombe dans 3 pouls » sur l'étiquette de la scène` ;
- m4 : `The input did not match the regular expression /const pauseAvant = controle\.etat\(\)\.pause/`.

Aucun essai existant n'est retouché, affaibli ni renommé.

### 9.2 Défauts corrigés

**Majeur, la feuille de merci reste ouverte après la fin de la merci.** Rejoué : à la vue de la merci (graine 1,
politique à l'écran), puis à cette vue 181 tics plus tard, ligne de merci libérée (traiter.js, `merciLeve`), la feuille
Traiter reste ouverte, et [Épargner] lance un aperçu que la logique refuse sans le dire (refus 14, « pas à merci », hors
des raisons annoncées). Cause : `trameJ2` (controle.js) ouvre la feuille à `coeurAMerci` et rien ne la ferme ;
[Dévorer] et [Épargner] ne testent pas la merci. Correction : à chaque trame, une feuille Traiter dont la rivale n'est
plus à merci (`aMerci`) se ferme, et l'aperçu de son acte est annulé avec elle ; [Dévorer] et [Épargner] hors merci ne
lancent rien. C'est la règle du § 3.5 du cahier S1, adopté par la décision 151 : « La feuille du bas se ferme après
l'action qu'elle porte, ou se rafraîchit ; jamais de texte périmé ». La phrase de la carte de fin proposée au § 5.5 du
rapport (« … mais tu n'as pas choisi à temps ») est un texte neuf : au directeur (D9).

**Majeur, l'aperçu de Morsure ne nomme pas la Morsure.** Rejoué : le texte de l'aperçu est
`+ 23 − 8 − 1 ± 0 = + 14 · 2 meurent · 0 tombent`, sans nom d'acte. Correction : le modèle porte `fantome.nom`, le nom
du bouton qui a ouvert l'aperçu (Morsure, Dévorer, Épargner, `bouton()` de textes/acte1.js). Le texte commence par lui :
« Morsure · + 23 … », « Épargner · Fantôme 40 % » pendant le calcul. Aucun mot neuf : ce sont les noms des boutons.
Ne sont pas faits, parce que ce sont des textes neufs : le bouton [Mordre] à la place de [Confirmer], et la répartition
« meurent : 2 à toi · 30 à Azur ». Cette répartition est déjà au § 3.3.5 du cahier S1 (S1-1d). Les cellules du joueur
marquées dans l'aperçu ne sont pas une erreur : ce sont celles que la Morsure coûte, et le « 2 meurent » les compte.

**Mineur, l'épingle de Morsure se lit « Cible : sol ».** Rejoué avec le naïf (graine 1) : sa première épingle de type 5
se lit `Cible : sol · âge …`, dans sa feuille comme dans « Remplacer quelle épingle ? ». Cause : `cibleEpingle` (hud.js)
ne lit que le sol, le flocon ou la tache. Correction : une épingle de type 5 (`TYPE_MORSURE`, champ 9) lit l'organisme
visé au champ 35 (`EJ_VISE`), puis sa souche au champ 23. Elle se lit « Cible : Morsure sur Azur · âge 0:44 », et
« Cible 2 : Morsure sur Azur · âge … » dans la question, où le texte gardé prend le code de cible 24 + souche. Les mots
« Morsure » et « Azur » sont déjà au lexique.

**Mineur, les logements d'Appels changent sans message.** Rejoué avec le naïf (graine 1) : la logique a 2 jetons d'un
bout à l'autre, mais le bandeau en montre 3 au tic 900, puis 4 au tic 960. Cause : le jeton d'une Morsure était compté
deux fois. Il comptait « pris », par son épingle (`jetonsVus`), et « immobilisé », par le champ 35 (`immobilisesDans`).
Or ce jeton immobilisé est celui de l'épingle (intention.js, `poserMorsure`). Correction : au bandeau, une épingle de
Morsure n'ajoute plus de jeton « pris ». Après la correction, naïf sur 6 000 tics, graines 1 et 2 : 0 écart entre le
bandeau et la logique. Le bandeau montre 2 jetons du tic 0 au dernier, sans aucun changement. Il ne reste aucun
changement à expliquer, donc aucune ligne neuve.

**Mineur, la lentille Solidité chevauche ses textes, et le Pouls couvre la carte de lentille.** Rejoué en deux parts.
(1) À 1 400 × 966, panneau Pouls ouvert et lentille 2, la légende `{"x":1072,"y":611,"l":316,"h":203}` passe sous le
Pouls `{"x":80,"y":696,"l":1096,"h":270}`. (2) Au premier front qui perd (graine 1, tic 1 151), l'étiquette « tombe dans
3 pouls » se pose sur l'étiquette d'Azur. Corrections : (1) la légende monte au-dessus de la feuille du bas ou du Pouls
qui la couvrirait, et garde sa place sans feuille (`placeLegende`, hud.js). (2) Une étiquette « tombe » essaie sa
cellule, puis une ligne au-dessus, une au-dessous, deux au-dessus, deux au-dessous, et ne se cache que si ces cinq
places touchent une autre étiquette « tombe » ou une étiquette de la scène (Azur, la flèche, les rangs, les nombres de
Flux). Au tic 1 151, elle passe deux lignes au-dessous de sa cellule. La scène porte maintenant ses étiquettes
« tombe » (`s.tombe`), calculées avant les puces des premières apparitions : `etiquettesScene` les leur donne à éviter.
Le cahier S1 veut ces étiquettes « au-dessus des cellules de contact » (§ 3.3.5) ; la première place essayée hors de
la cellule est donc au-dessus.

**Outil, `__v2.avancer` traverse la pause de la merci au banc.** Rejoué : à la merci, le contrôle se met bien en pause
(sa vitesse d'entrée est 1, et `controle.etat().pause` passe à vrai), mais la boucle d'`avancer` ne lisait que la séance
et l'horloge. Le diagnostic du rapport (controle.js, l. 578) est donc presque juste : c'est `avancer` qui ignore la
pause. Correction : `avancer` s'arrête au tic où une pause du contrôle commence. Le contrôle le dit ensuite par
`controle.etat().pause`, que le banc lit déjà.

### 9.3 Défauts non corrigés ici, et pourquoi

**Bloquant, rien à l'écran ne dit comment monter la pression, et la bulle et le conseil disent « mords ».** Rejoué : le
siège (`VO_SIEGE`, champ 47) n'est lu par aucun fichier de `src/interface/`. La bulle `contact.debut` dit
« Mords-la jusqu'à son cœur » et le conseil `contact.noue.conseil` décrit la Morsure (textes/acte1.js). Les deux
textes viennent de décisions (138 b et 125 c). Le naïf qui les suit n'obtient la merci dans aucune partie sur 10 (D1).
Il n'est pas corrigé ici pour deux raisons :
1. Toute ligne qui le dirait est un texte neuf. « Aucun nom n'entre en silence » (cahier J3, partie 5 § 4.3), et un
   écart « ne s'applique jamais en silence » (partie 5 § 9.1). C'est déjà la question D3 de ce rapport.
2. Le texte proposé (« coupe-la dans la brèche ☐ · prive-la de flocons ☐ ») deviendrait faux au lot suivant. La
   décision 151 adopte la proposition 10 du cahier S1, « siège sans brèche » (§ 2.9) : la brèche n'y est plus
   nécessaire, et le siège se lit au bit 2 de `VO_SIEGE`, « assiégée ». La décision 152 met ce siège dans S1-1b, juste
   après V1.

La proposition va au directeur (D6) : une ligne écrite avec S1-1b sur ce bit.

**Mineur, la feuille d'Azur et l'Objectif donnent deux comptes de cellules.** Rejoué avec le naïf, graine 1, tic 5 160
(8:36) : 18 sur la feuille et 36 à l'Objectif. La feuille lit le champ 23 (les cellules que le joueur voit) ; l'Objectif
lit `VO_RESTE` (toutes les cellules, puisque la victoire les compte toutes). Les deux nombres sont justes, mais ils ne
comptent pas la même chose. Les nommer autrement (« N cellules vues ») est un texte neuf, et borner `VO_RESTE` change
la trame : c'est la question D4, toujours ouverte.

**Mineur, un glisser depuis le corps à la souris déplace la vue.** Rejoué au tic 840 (1:24) de la graine 1, à
1 400 × 966 (8,78 px par cellule). Parmi les points de l'écran à moins d'une cellule d'une cellule vivante du joueur,
64,4 % partent du corps avec l'aimant de la souris (3 px), contre 100 % avec celui du doigt (14 px) : un glisser sur
trois environ, partant d'un creux de la dentelle, déplace donc la vue. Le rayon de 3 px est fixé par le cahier du J1
(table des gestes, « Appel glissé » : « au bouton gauche (`rayonSouris`, 3 px) »). La réponse décidée est au § 3.2
du cahier S1 (S1-1d) : « un glisser gauche qui ne devient ni Appel ni Morsure ne bouge pas la vue et dit pourquoi ».
Proposition au directeur : D7.

### 9.4 Au directeur, après la contre-épreuve

- **D6, la ligne du siège** (bloquant du joueur neuf, D3 de ce rapport). Proposition : écrire la ligne avec S1-1b, sur
  le bit 2 de `VO_SIEGE` (« assiégée »), et non sur la brèche. La forme serait « Pour la presser : prive-la de ses
  flocons ☐ », cochée quand Azur est assiégée. Il faudrait aussi récrire `contact.debut` et `contact.noue.conseil`, qui
  disent « mords », et choisir entre les options A, B et C du § 5.1 du rapport. Mesure à refaire après : le naïf de
  merci-contact-v1, graines 1 à 10, qui est à 0 sur 10 aujourd'hui (D1).
- **D7, l'aimant de la souris.** 64,4 % des points proches du corps partent du corps à 3 px (mesure du § 9.3).
  Proposition : soit le porter à une demi-cellule à l'échelle courante, ce qui change le cahier du J1, soit s'en tenir
  à la règle S1 § 3.2, qui ne bouge plus la vue et dit pourquoi. La règle S1 suffit à ôter la surprise. Elle se fait
  en S1-1d.
- **D8, les textes de l'aperçu de Morsure.** Le bouton [Mordre] à la place de [Confirmer], et
  « meurent : 2 à toi · 30 à Azur » (cahier S1, § 3.3.5) : à faire en S1-1d avec les autres textes du combat.
- **D9, la carte de fin d'une merci laissée passer.** Le § 5.5 du rapport du joueur neuf propose « Son cœur a cédé à
  4:18, mais tu n'as pas choisi à temps ». C'est un texte neuf. La feuille fermée à la levée (§ 9.2) ôte l'impasse,
  mais rien ne dit encore pourquoi la victoire a échappé.
- **D4 reste ouvert** : le compte des cellules d'Azur (§ 9.3).

### 9.5 Essais, suite complète, vérificateur (sur edcfae9, sous charge)

| Quoi | Résultat | Commande |
|---|---|---|
| essais du joueur neuf | 7 passent sur 7 (0 sur 7 avant le code) | `nice -n 19 node --test tests/neuf-v1.test.mjs` |
| essais voisins | 278 passent, 0 échouent (28 fichiers : victoires-v1, hud, hud-j2, hud-acte2, ecran-j2, ecran-allocations, lentilles, lentilles-j2, lentilles-acte2, azur-u1, azur-repere-u1e, chevauchements-u1, banc-chevauchements-u1e, banc-ui-u1, textes-eveil, lexique, frontiere, controle, controle-j2, controle-acte2, boutons-u1d, menace-u1e, merci-u1, morsure, jetons, carnet-acte1, automate-ecran-j2, verifier-ecran) | `nice -n 19 node --test --test-concurrency=2 tests/….test.mjs` |
| bandeau contre logique, naïf, 6 000 tics | 0 écart, graines 1 et 2 ; 2 jetons du tic 0 au dernier | sonde jetable (le naïf de `naif-contact-ecran.mjs`, `modeleHud(…).bandeau.jetons` contre `mondeDe(P).organismes[1].etat.jetons`) |
| suite complète | 2 647 essais, 2 641 passent, 6 échouent : les six de la dette (n° 555, 556, 683, 685, 686, 2417 « trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent d'allocation de R2 ; 1 581 s | `nice -n 19 npm test` |
| vérificateur | code 0 ; « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour », « recalages : 1 lieu livré, 0 clé changée, toutes inscrites », « vérification : 232 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
