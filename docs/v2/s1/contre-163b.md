# Contre-épreuve du lot 163 B, « la vraie cause » (décision 163, points f à k)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot. Tête éprouvée : `claude/cause-juste` = a387f05 ; base : 793778c. Copie propre :
`/tmp/contre-163B` ; l'historique, les mutations et la base se jouent dans trois autres copies jetables. Tout est joué **sous charge**
(4 cœurs partagés, `nice -n 19`). La suite complète n'est pas rejouée ici : elle est lue dans les journaux de la CI.

**Verdict : renvoyé.** Un critère porté n'est pas atteint, 163-5 à la graine 13 (D1 ; l'auteur le dit, et la décision 164 (c) porte déjà le
remède dans la réunion). Et la carte de fin (j) se trompe de deux façons : elle donne une coupe pour cause d'une victoire gagnée en pressant
son cœur (D2), et se tait sur la coupe qui gagne quand elle prend moins de 100 S (D3). Le reste tient et se reproduit, au nombre près.

## 1. Les critères et les relevés, rejoués

« Identique » : mes relevés et ceux de `docs/v2/s1/releves/163-*` comparés ligne à ligne.

| Point | Constat | Verdict |
|---|---|---|
| 163-4, table 162-1 | attendre **1**, attendre3 **5**, vivres **19**, trancher **13**, assaut **11** sur 20 ; cent parties, issue et tic identiques au relevé | tenu |
| 163-4, politique d'écran | **20 sur 20** ; identique | tenu |
| 163-4, J2-38 | **10 sur 10**, tics 2 640 à 4 560 ; identique. Contre le relevé de 162, seul le tic de la graine 8 change (3 780, puis 3 600) | tenu |
| 163-4, lieux sans `conduite: 1` | Éveil, Détour, La lampe, Le dédale, Carmin, graines 1 et 2, 6 000 tics : dix empreintes égales à celles que je calcule à 793778c, et au relevé | tenu |
| 163-5, graine 14 | faim au tic 1 769, **0 s** après la coupe, jamais avant ; à 793778c, jamais | tenu |
| **163-5, graine 13** | faim au tic 1 513 pour une coupe au tic 1 379 : **13,4 s pour 3** (131,2 s avant) | **non reproduit (D1)** |
| (f) | champ 51 et objectif comptent les mêmes vivres ; « Azur a faim : elle cherche un flocon… » lu sur la vraie page aux deux graines | tenu |
| (g) | aucune cause 5 aux deux parties ; « Rompu ici : usé au contact d'Azur » lu sur la page (3:18, graine 13) | tenu |
| (h) | « Un flocon de plus » et la barre : essais, mutations et captures du lot ; la barre et la ligne lues sur la page à 1:52, 2:18, 2:31, 3:18 et 5:14 | tenu |
| (i) | cellules montrées de lambeau éteintes : 55 671 sur 55 671 et 17 562 sur 17 562 ; gris sur la page | tenu |
| **(j)** | juste aux deux parties rejouées (« ta coupe de 2:18 (− 501 S pour Azur) », « ta coupe de 2:57 (− 1032 S pour Azur) », lues sur la page) ; **fausse ou muette ailleurs** | **non reproduit (D2, D3)** |
| (k) | « Ton cœur cherche à manger » à 1:52, graine 13, lu sur la page, + 20 S par pouls | tenu |
| CI de a387f05 | run 51653547880 relu par `gh api` : 3 156 essais, 3 150 passent, **6 échecs**, les six de la dette nommée (660, 661, 833, 835, 836, 2895) | tenu |
| CI d'avant | 41601f1 et 97f348b : 7 échecs, J2-43 b sur `contact` (47 664 et 47 904 octets pour 26 528) ; 741bcee : 6 ; dd578fe : 7, J2-43 b sur `duelMiroir` (68 384 pour 48 436). Comme écrit au rapport | tenu |
| Allocation du tic, `contact` | 14 824, 15 472 et 21 232 octets pour 26 528, 0 ramassage | tenu |
| `npm run verifier` ; sept fichiers d'essais du lot | code 0, 245 fichiers ; 39 sur 39 | tenu |
| `verif-j3 --taches` | 80 violations, 79 à 793778c ; la neuve : 162 sans contre-épreuve inscrite. Comme écrit au rapport | tenu |
| Données de lieu, `src/data` | aucun changement ; aucun nom de personne dans le diff | tenu |

La vraie page (Chromium) : graine 13 en 1400 × 966 et graine 14 en 390 × 844, rejouées du début à la carte de fin, [Épargner] puis
[Confirmer] donnés au doigt ; aucune erreur ni avertissement de console. En 823 × 707, je n'ai regardé que les captures du lot.

## 2. Essais avant le code

Chaque commit d'essais rejoué sur son propre arbre, sans le code qui suit. Tous échouent là où ils l'annoncent.

| Essais → code | Échecs aux essais |
|---|---|
| 8bb4d2f → baa48da (f) | 5 sur 6 (le sixième garde les lieux sans `conduite`) |
| fe42858 → 270ec1b (g) | 6 sur 67, avec `rupture-s1` et `ressenti-s1` |
| f2138e1 → 499ba38 (h) | 3 sur 10 ; `vivres-azur-163` ne se charge pas |
| 60a0387 → 96963e6 (i) | 5 sur 5 |
| b932e9a → c97e69a (j) | le fichier ne se charge pas |
| c5272c2 → 726d43b, c38fcf1 → 0047e73 (k) | 6 sur 32, puis 5 sur 14 |
| 802ae6a, 82fc089, a1104dd, b6ca429, aadc504, b27474c | 1 chacun |

Diff lu ligne à ligne. Les sept fichiers d'essais refondus citent leur ancienne forme et la décision. L'écran lit la trame, pas l'état
logique. Tous les messages portent les deux lignes de fin. Quatre commits de code retouchent un essai du lot (270ec1b, 499ba38, c97e69a, 9414659) :
le sens est gardé, et trois le disent dans leur message (voir D6).

## 3. Mutations

Celles de l'auteur, rejouées d'un seul tenant à a387f05 : `mutations-163b.mjs`, **48 sur 48 prises**.

Les miennes, 15, sur les fichiers d'essais du lot :

| Mutation | Sort |
|---|---|
| S1 (signe) la hausse prise pour une baisse ; S2 (signe) la barre inversée ; O1 (ordre) le bord éteint avant les souches ; O3 (ordre) une cause pour tous les morts du pas ; E3 (oubli) l'alerte ne s'éteint plus ; E4 (oubli) la page ne suit plus les vivres ; E5 (oubli) la vieille baisse gardée | prises, 7 |
| S3, S4 (signes) : une Morsure à plus de 6 cellules à l'ouest, ou au nord, est la cause | **survivent** (D5) |
| O2 (ordre) : la baisse lue avant la coupe de la même trame | **survit** (D5) |
| E1, E2 (oublis) : une partie recommencée garde les flocons visés, ou déjà mangés | **survivent** (D5) |
| N1 : une cellule d'Azur pas encore étiquetée ne compte plus | **survit** (D5) |
| N2 : la cause cherchée 26 tics en arrière au lieu de 10 | **survit** (D5) |
| N3 : la ligne (j) réservée à la victoire par la faim, comme la décision le demande | **aucun essai ne bouge** : la victoire par la pression n'est pas essayée (D2) |

## 4. Défauts

**D1, majeur, déclaré : 163-5 n'est pas atteint à la graine 13.** `src/logique/rivales/rivale.js`. Reproduire : `node tools/sondes/cause-163.mjs . --json` ;
faim 13,4 s après la coupe de 2:18, pour 3 s. Après la coupe il lui reste 226 S sous son cœur, et sa faim commence à 200 S. L'essai « 163-5 » de `vivres-coeur-163`
passe pourtant : à la graine 13 il demande la faim dès 200 S, pas les 3 s. Attendu : le remède de la décision 164 (c), dans la réunion, avec
les 3 s exigées aux deux graines dans l'essai lui-même.

**D2, majeur : (j) donne une fausse cause à une victoire gagnée en pressant son cœur.** `src/interface/textes/fins.js`, `lignesFin`. La décision réserve la ligne à la
« Victoire par la faim » ; le code l'ajoute à toute victoire, sans lire `azur.siege`, que `voieContact` lit deux fonctions plus haut. Reproduire :

```
node -e "import('./src/interface/textes/fins.js').then(m => console.log(m.lignesFin('contact', 'objectif', 'epargnee', { siege: false, serie: 6, pas: 6, compte: { baisse: 501, quand: 1379, parMorsure: false, vises: 0 } })))"
[ "Tu as pressé le cœur d'Azur 6 s : à ta merci, tu l'as épargnée.", 'Ce qui a compté : ta coupe de 2:18 (− 501 S pour Azur).' ]
```

La même carte sort d'une suite de trames où Azur a regagné 900 S avant que son cœur soit pressé : elle mangeait, la coupe n'y est pour rien. La victoire par
la pression existe en jeu (assaut graines 1 et 14, vivres graine 11 ; à la graine 1, son cœur mangeait encore 221 S). Le cumul, une coupe qui a compté puis cette victoire, je
ne l'ai pas vu dans une partie entière : 36 parties qui le cherchaient, dont 14 où une coupe a compté, finissent autrement. Il est rare chez les joueurs d'essai ; rien ne l'empêche chez un humain.
C'est le mal que la décision soigne : le quatrième joueur neuf croyait que ses coupes avaient affamé Azur. Attendu : la ligne à la seule victoire par la faim, et un
essai d'une victoire par la pression après une coupe qui a compté.

**D3, majeur : (j) se tait sur la coupe qui gagne quand elle prend moins de 100 S.** `src/interface/ce-qui-a-compte.js`, `BOUCHEE`. La décision dit « la plus forte baisse […] en une fois,
causée par une coupe ou une Morsure », sans plancher. Le rapport déclare le plancher (« c'est ce qu'Azur mange de toute façon ») ; la raison ne tient pas : elle mange
0,2 S par tic (226 S au tic 1 381, 201 au tic 1 512, graine 13), la coupe prend tout en un tic. Reproduire, plan « trancher » de `plans-contact.mjs`, la page suivie jusqu'à sa carte :

- graine 13 : coupe au tic 2 220, ses vivres passent de 98 à 0 S, siège au même tic, victoire au tic 2 280 ; la carte ne dit rien de la coupe (ni de celle du
  tic 1 920, 658 à 559 S, 99 S) ;
- graine 1 : coupe au tic 5 640, 99 à 0 S, siège au tic 5 649, victoire au tic 5 760 ; la carte ne dit rien.

Attendu : aucune borne en S sur une baisse dont la coupe est la cause, avec un essai ; ou la borne tranchée par le directeur.

**D4, mineur : (j) ne regarde pas quel cœur compte.** `suivreCompte` ne lit `VI_COEUR` que pour savoir s'il y en a un ; `suivreVivres`, à côté, repart quand il change. Une
coupe qui ne prend rien, puis un second cœur moins nourri qui paraît 7 tics après, et la carte dit « ta coupe de 4:37 (− 520 S pour Azur) » (trames fabriquées). Azur a bien
deux cœurs dans des parties réelles : au plan « trancher », la chute de 554 à 5 S (graine 10, tic 2 769) et celle de 555 à 98 S (graine 13, tic 2 109) viennent du changement de cœur ;
aucune coupe n'était assez proche pour s'en voir créditée. Attendu : repartir quand le cœur change, comme `suivreVivres`.

**D5, mineur : sept mutations sans essai.** S3 et S4 : `usure-163` n'éprouve la distance d'une Morsure que d'un côté (+ 7). O2 : la baisse et la coupe de la même trame, cas réel
(graine 13, tic 2 220). E1, E2 : la partie recommencée n'est essayée que pour la baisse. N1, N2 : la cellule neuve sans étiquette ; la borne haute du délai.

**D6, mineur : trois choses que le rapport ne dit pas.** (1) Sans coupe, ni Morsure, ni flocon visé, la ligne manque ; seul le message de c97e69a le dit. Sur les plans trancher, assaut et vivres, la
carte n'a pas de ligne dans **25 des 40** victoires par la faim (13, 9 et 18), dont 10 du plan « vivres », où le joueur tenait 4 ou 5 flocons (graines 1, 3, 4 et 5) mais où Azur n'en visait aucun.
La décision ne prévoit pas ce cas. (2) `163-plans-faim250.jsonl` (l'essai du seuil à 250 S : 0, 4, 19, 11, 14) est au dépôt, expliqué par un message de commit, mais le rapport ne le cite pas. (3) 499ba38 desserre, avec le code et sans le dire, l'essai de la barre : « vide à la fin » devient « s'est vidée en passant ». C'est juste (la barre remonte
quand elle mange), mais la règle est l'essai commis seul.

Non retenu comme défaut du lot, vu et déclaré par l'auteur : les étiquettes qui se couvrent, et le portrait où ni « Un flocon de plus » ni la barre ne se lisent.

## 5. Non vérifié

Le coût du lambeau (+ 0,003 ms, − 0,005 ms) : relevé lu, non remesuré, la machine étant chargée. `duelMiroir` : la dette intermittente n'est vue que dans la CI. Un joueur humain, un vrai téléphone,
un autre navigateur. 163-1 à 163-3 et 163-6 ne sont pas de ce lot.

## 6. Au directeur

1. D1 : rien à décider, 164 (c) le tranche ; l'essai doit exiger les 3 s à la graine 13.
2. D2, D3 et D4 tiennent dans deux fonctions de l'écran, sans toucher à la logique ni aux relevés : ils peuvent entrer dans la réunion 163, avec leurs essais.
3. D6 : que dit la carte quand rien de ce que le joueur a fait n'a pris un flocon à Azur, ni ne lui en a refusé un ? Proposition : « Ce qui a compté : tu tenais N flocons. » quand il en tenait, rien sinon.
4. `attendre3` est à 5 pour 5, comme l'auteur l'écrit : 164 (c) change la conduite d'Azur, la table se rejoue après elle.
