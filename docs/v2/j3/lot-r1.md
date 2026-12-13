# Lot R1 du J3 : données des rivales, poids, adversaires, feuille, coût, vigilance (§ 7.1, rang 13)

Cahier du J3, partie 2 § 9 : « R1 | données, poids, `adversairesDe`, feuille, coût, `vigilance` | J3-23 ». Le lot suit C2
(fait) ; ordre de la décision 99 : E4b → **R1** → R2 (Carmin). Critère J3-23 (`tests/rivale.test.mjs` étendu,
`tools/perf.mjs --rivales`). Mutations dans `tools/sondes/mutations-r1.mjs` avec sa fumée (décisions 78 f et 86 j). Aucune
notion de commande neuve (décision 90 e : rien à ajouter à `NOTION_DE_COMMANDE` ni à A1 (8)). Aucun run de CI, aucune
poussée vers `essais/**` ni `batteries/**`.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 71155a5, la contre-épreuve d'E4b)

| Commit | Genre | Contenu |
|---|---|---|
| 4693a80 | essais seuls | `tests/rivale.test.mjs` (5 essais J3-23 (a) ; une refonte citée, § 2) ; `tests/vigilance.test.mjs` neuf (3 essais) ; `tests/aides/trois-souches.mjs` neuf (la scène et la partie à trois souches) ; deux fumées dans `tests/outils-diagnostic.test.mjs` (`tools/perf.mjs --rivales`, `tools/sondes/mutations-r1.mjs`). Vus en échec : `rivale` et `vigilance` à l'import (« does not provide an export named 'adversairesDe' », « … 'vigilance' ») ; avec deux bouchons d'export posés dans une copie jetable, 7 sur 35 (28 à 31, 33 à 35) ; les deux fumées, 2 sur 2 |
| cac0775 | code | `donnees.js` (carmin, lichen, raid, fusion, troc) ; `rivale.js` (poids à trois souches, `adversairesDe`, candidats par adversaire, Humeur 0 entre rivales, sort sur une autre rivale) ; `observateur.js` (`vigilance`, fin de ronde) ; `corps.js` (`vigilanceAPorter` déclaré) ; `retenue.js` (lysat +2) ; `tools/perf.mjs --rivales` ; `tools/symetrie.mjs` (`souche2: 1`, § 4) |
| afe6f86 | outil | `tools/sondes/mutations-r1.mjs` (N1 à N13) ; sa fumée passe ; `--verifier` : chaque motif trouvé une fois |
| c93abfc | essai seul | `tests/rivale.test.mjs` : coupe étrangère candidate sur chaque adversaire. Écrit **après le code**, parce que N10 survivait (§ 5.3) : il passe sur cac0775 et fait échouer N10 (1 sur 33, copie jetable de afe6f86) |
| (le commit de ce rapport) | document | `docs/v2/modele.md` (§ 3.22, scène contact), ce rapport, registres (taches, budget, critères J3-23) |

### 1.2 Données (partie 2 § 2.1 et § 5.1)

`DONNEES_RIVALES` (`src/logique/rivales/donnees.js`, gelé) gagne `carmin` (souche 3, période 30, poids 1,4 / 0,8 / 0,3 /
1,2 / 0,6), `lichen` (souche 4, période 120, poids 0,8 / 0,6 / 1,4 / 0 / 0,6), `raid: { poussee: 120, jetons: 3, duree:
360, annonce: 180 }`, `fusion: { contactAmi: 5, cellules: 3 }`, `troc: { tailles: [20, 40, 80], plafondHumeur: 3,
ouverture: 180, exces: 0.8, manque: 0.5, partLibre: 0.5 }` — les valeurs du § 5.1, lettre pour lettre. `raid`, `fusion`
et `troc` ne sont lus par aucun code avant R5, R7 et R9.

### 1.3 Poids et adversaires (§ 2.1, § 2.5, § 2.7)

- `poidsRivale(org)` cherche la souche parmi Azur, Carmin, Lichen et la sauvage ; toute autre prend les poids égaux de
  la sauvage (comme avant pour la souche 1).
- `adversairesDe(monde, r, sortie)` (exporté) : le joueur (organisme 1) et toutes les autres rivales vivantes, par numéro
  croissant ; un organisme mort, ou vivant sans être ni le joueur ni une rivale (`estRivale`), n'en est pas un ; rend le
  nombre, remplit `sortie` (Int32Array), sans allocation. Dans duelMiroir à deux rivales (lot R du J2), chacune a l'autre :
  c'est ce que faisait `adversaireDe` privé, qu'il remplace.
- Les candidats de Morsure et de coupe étrangère se calculent pour chaque adversaire, chacun avec ses 8 Morsures et ses 32
  coupes (4 et 4 à H ≤ −5). L'Humeur stockée est celle envers l'organisme 1 (`org.humeur[0]`, humeur.js) ; envers une
  rivale elle vaut 0 (`humeurEnvers`) : la restriction des cibles à H ≤ −5 ne porte que sur le joueur, et `sortDuCoeur`
  donne g_P = 20 envers une rivale (§ 2.7 : « Humeur = 0 entre rivales »).
- Le sort d'un cœur à merci porte sur le premier adversaire, par numéro croissant, dont la rivale tient un cœur ; il est
  annoncé à cette rivale (`sortAnnonce`, cible = son numéro).
- La liste des candidats tient `128 + 40 × (adversaires − 1)` lignes (208 à `ORGANISMES_MAX` = 4). Avec un seul
  adversaire, 128 : le plafond du J2, inchangé. La liste de passage de `T.liste` garde son début (`DEBUT_LIBRE` = 128).
- La feuille (champ 25) était déjà écrite par rivale, organismes 2 à 4 (lot R du J2), et l'écran la lit déjà par la trame
  (`feuilleRivale` de vue-ecran.js, organismes 2 à 4 ; nom de la souche par `nomSouche`) : rien n'a changé à l'interface,
  `tests/frontiere.test.mjs` passe. La feuille de Carmin à l'image va au banc B1 (§ 6).

### 1.4 Vigilance (§ 5.1, contrat de la partie 1 ; partie 1 § 2.5)

`vigilance(monde, n)` (`observateur.js`) ajoute n à `monde.etatJ2.vigilanceAPorter` (état déclaré, `etatMondeJ2` de
corps.js, 0 au chargement, à part de l'observateur pour que celui de La lampe garde son empreinte ; l'instantané le porte).
La fin de ronde du laborantin fait `points ← floor(points/2) + part + extraction + 4 × devoresAPorter + vigilanceAPorter`,
puis remet les deux à 0. Le lysat d'une colonie (`retenue.js`, branche stérile) appelle `vigilance(monde, 2)` (partie 1
§ 2.5 : « la Vigilance gagne +2 »), une fois : la colonie stérile ne repousse plus.

## 2. Essai refondu (une fois, forme d'avant citée dans l'essai)

`tests/rivale.test.mjs`, `duelRivales()` : la scène duelMiroir à deux rivales prenait la souche 3 par défaut
(`sceneDuelMiroir({ graine: 1, … })`, souche2 = 3, « sans règle propre » au J2) ; la souche 3 est désormais Carmin et a ses
poids, ce qui rompait l'essai du miroir (deux souches aux poids différents ne décident plus en miroir). Refondu en
`souche2: 1` (deux rivales sauvages, ce que l'essai voulait), l'ancienne forme citée en commentaire.

## 3. Non fait

- **Retenue des rivales** (partie 2 § 2.5, décision 16) : hors de la liste de R1 au § 9 ; à R2 ou R3 (au directeur, § 6).
- **Champ 39** (relations) : réservé aux lots R5 et suivants (§ 5.1, ligne trame) ; rien d'écrit.
- **J3-23 (b) avec le raid et le Front commun** et sur L'étau : ils n'existent pas avant R9, R5 et les données du lieu ;
  la mesure de R1 est faite sur une scène dessinée sans eux (`raid: false`, `frontCommun: false` dans la sortie) ; R9 la
  refait (cahier : « R1, puis remesuré à R9 »).
- **Dévorer par `vigilance`** : le § 5.1 dit « Dévorer y passe ses +4 » ; écart au § 4.
- **`prise` par paire** (partie 2 § 2.7 : « `prise` devient par paire : `etatJ2.prise` (Float64 × 5, indice = organisme
  qui a pris) ») : non fait, c'est le lot R5 (« rivale contre rivale »). Reste connu, dit après la contre-épreuve (m2,
  § 8.3) : R1 ouvre la Morsure, la coupe et le sort d'une rivale sur une autre, mais g_R du sort (`sortDuCoeur`,
  rivale.js l. 477) et la Rancune d'un candidat (estimateurs.js l. 146) lisent encore un seul cumul, nourri, pour toute
  victime qui n'est pas le joueur, par tout attaquant (contact.js l. 271) et par les coupes du joueur (coupe.js l. 258) :
  la Rancune de Carmin envers Azur compte aussi la matière que le joueur lui a prise.

## 4. Écarts

1. **Dévorer garde `devoresAPorter`.** Le § 5.1 (ligne observateur.js) dit que Dévorer « passe ses +4 » par l'accumulateur
   de `vigilance`. `devoresAPorter` est l'état porté de la campagne (J2-37, `src/jeu/campagne.js`, octet 57, et
   `partie.js`, sort d'Azur « dévorée ») : le remplacer change le format de la sauvegarde et les journaux du J2. Fait :
   les deux comptes sont lus à la même fin de ronde, avec le même effet sur les points (+4 par Dévorer, + la vigilance).
   Au directeur (§ 6).
2. **`tools/symetrie.mjs`** passe `souche2: 1` à duelMiroir : son en-tête annonce « deux rivales sauvages » et la souche 3
   en était une tant qu'elle n'avait pas de poids. Sans cela, l'outil mesurerait la symétrie entre une rivale sauvage et
   Carmin.
3. **J3-23 (a), « la cible » de la feuille** : le champ 25 porte la cellule visée (x, y), pas le numéro de l'organisme ;
   l'essai des 6 000 tics compare g_0 à g_4, le genre, x, y, U et le prix à la décision. L'organisme visé se lit par le
   propriétaire de la cellule (champ des propriétaires de la trame). Au directeur s'il faut un champ de plus (§ 6).
4. **Scène de J3-23 (a)** : `tests/aides/trois-souches.mjs`, duelMiroir nourri à l'acte II, Azur (organisme 2) et Carmin
   (organisme 3, goutte de 40 cellules en (60, 100) sur un gisement posé pour elle), joueur scripté. Sur 6 000 tics les
   deux rivales ne font que des Appels (§ 5.2) : la Morsure et le sort sur une autre rivale sont gardés par les essais
   dessinés (`mondeEntreDeux`), pas par la partie.
5. **Un essai après le code** : c93abfc (coupe sur chaque adversaire) vient après cac0775, parce que la mutation N10
   survivait au premier passage (§ 5.3). Il n'a pas été vu échouer sur le code du lot, seulement sous N10 (1 sur 33).
6. **`tools/perf.mjs`** : une option inconnue sort en code 2 (au lieu de lever une erreur, code 1) ; la fumée de
   `--rivales` le demande. Aucun essai ne lisait l'ancien code.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`)

### 5.1 J3-23 (a)

`tests/rivale.test.mjs` : 33 essais, dont 6 de J3-23 (a) (les 5 de 4693a80 et celui de c93abfc), tous passent à
c93abfc (suite complète, § 7). La partie à trois souches, `nice -n 19 node tests/aides/trois-souches.mjs 6000 1` à
c93abfc (7,9 s réel) : 1 200 décisions (600 par rivale), 174 actions, toutes des Appels d'étendue (genre 2), 0 sur une
autre rivale, **0 hors de la vue**, 1 200 feuilles du champ 25, **0 fausse** (g_0 à g_4, genre, x, y, U recalculé par
`utilite`, prix), empreinte des décisions 2735191853, cellules finales 632 (joueur), 61 (Azur), 121 (Carmin). Avant le
code (à 4693a80, Carmin aux poids sauvages) la même partie rendait 173 actions et l'empreinte 1503833985 : les poids de
Carmin changent ses choix. Deux processus en parallèle rendent la même ligne (l'essai « 6 000 tics à trois souches »).

### 5.2 J3-23 (b) : `nice -n 19 node tools/perf.mjs --rivales` (voie 2)

Trois relevés de suite, chacun de 3 exécutions entrelacées de 1 050 décisions (50 de chauffe), médiane par décision, puis
moyenne, p99 et pire (D10). Charge sur une minute avant → après : 0,84 → 0,91, 0,91 → 0,94, 0,94 → 0,97 : ≤ 1,5, donc
voie 2 (verdict permis). Le 2026-12-13 (UTC), 09:38 à 09:40.

| Relevé | Azur (souche 2) moy. / p99 / pire (ms) | Carmin (souche 3) | Deux au même tic | Azur seule, acte I | Rapport Azur / Azur seule |
|---|---|---|---|---|---|
| 1 | 1,995 / 2,221 / 3,065 | 1,250 / 1,354 / 1,578 | 3,191 / 3,506 / 4,039 | 1,858 / 2,006 | 1,074 |
| 2 | 2,042 / 3,228 / 3,486 | 1,281 / 1,916 / 2,208 | 3,262 / 4,964 / 5,599 | 1,901 / 2,856 | 1,074 |
| 3 | 2,121 / 3,076 / 3,497 | 1,328 / 1,896 / 2,000 | 3,385 / 4,846 / 5,568 | 1,977 / 2,863 | 1,073 |

Scène : maille 220 × 160, K = 2 ; joueur 5 000 cellules (22 Ponts), Azur et Carmin 5 000 chacune, au contact du joueur et
l'une de l'autre. Candidats (une décision) : Azur 42 (16 Morsures : 8 sur le joueur, 8 sur Carmin ; 12 coupes), Carmin 40,
Azur seule 38 (8 Morsures). Seuils : moyenne ≤ 1 ms et p99 ≤ 2 ms par rivale, deux au même tic ≤ 2 ms en moyenne.
**Non tenu** : Azur à 2,0 à 2,1 ms, deux au même tic à 3,2 à 3,4 ms. Le garde-fou dit que l'adversaire de plus coûte
+7 % à Azur (1,073 à 1,074) : la dette est celle de J2-12 g (Azur seule à l'acte I, 1,86 à 1,98 ms), pas celle des trois
souches. Le cahier (O-8, § 0.3 point 21) : « si la moyenne ne tient pas en R1, R9 la remesure avec le Front commun et le
raid ». J3-23 reste « en cours ».

Commande d'un relevé : `nice -n 19 node tools/perf.mjs --rivales` (sortie JSON, une ligne ; `--decisions` et
`--executions` pour la fumée).

### 5.3 Mutations (`tools/sondes/mutations-r1.mjs`, une à la fois, copie jetable de afe6f86)

Commande : `git worktree add --detach /home/user/r1-mutations afe6f86` puis, du dépôt,
`nice -n 19 node tools/sondes/mutations-r1.mjs /home/user/r1-mutations --json` (le dépôt lui-même est refusé, code 2).
La partie 2 § 6.1 ne nomme aucune mutation pour R1.

| Id | Mutation | Essais | Échecs | Prise |
|---|---|---|---|---|
| N1 | Carmin prend les poids sauvages | rivale | 1 sur 32 | oui |
| N2 | le Lichen prend les poids sauvages | rivale | 1 sur 32 | oui |
| N3 | `adversairesDe` : le joueur seul | rivale | 3 sur 32 | oui |
| N4 | `adversairesDe` : une rivale morte comptée | rivale | 1 sur 32 | oui |
| N5 | `adversairesDe` : la rivale elle-même comptée | rivale | 5 sur 32 | oui |
| N6 | l'Humeur envers le joueur vaut aussi envers les rivales | rivale | 2 sur 32 | oui |
| N7 | `sortDuCoeur` : H envers une rivale non nulle | rivale | 1 sur 32 | oui |
| N8 | le sort ne regarde que la merci du premier adversaire | rivale | 1 sur 32 | oui |
| N9 | Morsure : premier adversaire seulement | rivale | 1 sur 32 | oui |
| N10 | coupe étrangère : premier adversaire seulement | rivale | 0 sur 32 → 1 sur 33 avec c93abfc | **survivait** ; prise après c93abfc (`--seules=N10`, la copie portant l'essai neuf) |
| N11 | la fin de ronde ne lit pas la vigilance | vigilance | 1 sur 3 | oui |
| N12 | la vigilance non remise à 0 | vigilance | 1 sur 3 | oui |
| N13 | le lysat sans son +2 | vigilance | 1 sur 3 | oui |

13 sur 13 prises après c93abfc (12 sur 13 au premier passage). Le premier passage, lancé de la copie elle-même, a été
refusé (code 2 : la sonde y reconnaît son propre dépôt) ; relancé du dépôt, il est celui du tableau.

## 6. Au directeur

1. **J3-23 (b) non tenu en voie 2** (§ 5.2) : Azur ≈ 2,0 ms, deux rivales au même tic ≈ 3,3 ms, sur une scène dessinée
   sans raid ni Front commun. Le surcoût des trois souches est de 7 % ; le reste est la dette J2-12 g. *Proposition* :
   suivre O-8 (R9 remesure ; si la moyenne ne tient toujours pas, choisir entre réécrire le calcul des candidats et dater la
   dette au J4) ; R9 mesure sur L'étau quand ses données existent.
2. **Dévorer et `vigilance`** (écart 1) : *proposition* : garder `devoresAPorter` (état porté de la campagne, J2-37) et
   lire la lettre du § 5.1 comme « Dévorer entre à la même fin de ronde » ; sinon, une décision qui change le format porté.
3. **Retenue des rivales** (§ 2.5, décision 16) : hors de R1 ; *proposition* : R2 (Carmin) ou R3 (Lichen), au premier lot
   où une rivale tient une colonie.
4. **« La cible » du champ 25** (écart 3) : *proposition* : la cellule (x, y) suffit (l'organisme se lit par son
   propriétaire) ; sinon un champ de plus au lot R5 (champ 39).
5. **Banc B1** : la feuille de Carmin et du Lichen à l'image (nom, Humeur 0 envers une rivale non affichée) ne se voit qu'à
   l'écran ; à ajouter à la liste du banc.
6. **Scène de J3-23 (a)** (écart 4) : ~~les rivales n'agissent qu'en Appels en 6 000 tics ; la Morsure entre rivales
   n'est gardée que par des essais dessinés. *Proposition* : L3 (Carmin) la rejoue en partie.~~ Corrigé après la
   contre-épreuve (D1, § 8.1) : Carmin part au contact d'Azur ; la partie met des candidats et des Morsures d'une rivale
   sur l'autre. Le choix de la scène reste un **Choix** du lot (aucun lieu à trois souches avant L7), soumis ici.
7. **Ordre du sort entre plusieurs mercis** (§ 1.3 ; contre-r1.md m1) : quand une rivale tient au même tic des cœurs de
   plusieurs adversaires, elle traite celui du premier par numéro croissant (le joueur avant toute rivale), un seul par
   décision ; les autres attendent que ce sort ait pris effet (un sort en attente bloque le suivant, `enAttente`), si
   leur merci dure encore. Le cahier
   ne le dit pas (§ 2.7 : « une rivale peut … traiter le cœur à merci d'une autre rivale »). **Choix**, gardé désormais
   par un essai et la mutation N14 (§ 8.2). *Proposition* : l'adopter (déterministe, sans allocation, et le joueur, qui
   joue, d'abord) ; sinon, le directeur nomme un autre ordre (par exemple la merci la plus proche de sa fin).
8. **`prise` par paire** (§ 3 ; contre-r1.md m2) : à R5 comme le dit le § 9 du cahier ; d'ici là g_R et la Rancune
   d'une rivale envers une autre rivale comptent la matière prise par tous. *Proposition* : R5 refond `prise` en Float64
   × 5 (indice = organisme qui a pris), et l'essai de R5 met une rivale mordue par le joueur seulement, qui ne doit avoir
   aucune Rancune envers l'autre rivale.

## 7. Suite complète, vérificateur, registres (sous charge)

- **`nice -n 19 npm test`** à a513ab9 (le commit du rapport et des registres ; code de cac0775, essai c93abfc) : 1 982
  essais (1 971 au lot E4b, plus 11 : 6 de J3-23 (a) dans `tests/rivale.test.mjs`, 3 de `tests/vigilance.test.mjs`, les
  fumées de `tools/perf.mjs --rivales` et de `tools/sondes/mutations-r1.mjs`), 1 976 passent, **6 échouent, les six de la
  dette** : n° 421 (coupe de tronc contournée), 422 (vraie boucle), 535 (exploration clairsemée), 537 et 538 (famines du
  tiers lointain), 1875 (trésor à deux nutriments, base de 05807ab ; n° 1867 au lot E4b, décalé par les essais neufs).
  Aucun intermittent d'allocation. 14 min 33 s réel, 43 min 9 s de processeur (sous charge).
- **Rejoués seuls** : `tests/coupe.test.mjs` (2 sur 2 échouent : les deux de la dette), `tests/emergence.test.mjs` (3 sur 8
  échouent : exploration clairsemée, les deux famines), `tests/tresor.test.mjs --test-name-pattern="prélève chacun pour
  lui-même"` (1 sur 1 échoue) : les mêmes six, rien d'autre.
- **`npm run verifier`** à a513ab9 : code 0 (« vérification : 217 fichiers, syntaxe correcte »).
- **Registres** : `node tools/verif-j3.mjs --taches` ok (aucune violation ; attentes : P0-2 et la contre-épreuve de R1-1) ;
  `--registre --cahier <cahier du J3>` ok (114 critères : 8 passe, 26 en cours, 79 à faire, 1 échoue) ; criteres.md
  régénéré par `--criteres-md` (J3-23 : en cours).

## 8. Corrections après contre-épreuve

Contre-épreuve : `docs/v2/j3/contre-r1.md` (99e50d4), verdict « renvoyé » : un majeur (D1), trois mineurs (m1 à m3).
Chaque défaut a été rejoué avant d'être corrigé. Commits, après 99e50d4 : **95413a7** (essais seuls : D1, m1, m3, N14
attendue), **57b756c** (code : `tools/perf.mjs`, m3), **4934f4b** (outil : `tools/sondes/mutations-r1.mjs`, N14), puis le
commit de cette section et des registres. Copies jetables : `/home/user/r1c-mut` (4934f4b, mutations), `/home/user/r1c-avant`
(4693a80, code d'avant le lot) ; retirées à la fin. Tout au conteneur, **sous charge** (4 cœurs partagés), `nice -n 19`,
au plus deux processus lourds à la fois.

### 8.1 D1 (majeur) : la partie de 6 000 tics n'éprouvait pas les trois souches — réel, corrigé

**Rejoué.** La sonde de la contre-épreuve, adaptée (même lecture : `candidatsRivale` relu après chaque décision, cibles
comptées), sur la scène d'avant (Carmin en (60, 100)), graine 1 : aucun candidat sur une autre rivale, 174 actions, toutes
des Appels d'étendue. Le compte `horsVue` de l'aide ne regardait que Morsure, sort, coupe et Appel de gisement : le « 0
hors de la vue » était un compte vide. Le défaut est réel : la scène et le compte sont à refaire, pas le code du lot.

**Recherche de la scène** (sonde du scratchpad, 6 000 tics chacune, graine 1 sauf mention ; « cand. riv. » : candidats de
Morsure ou de coupe sur une autre rivale, relus après chaque décision ; « act. riv. » : actions sur une autre rivale) :

| Goutte de Carmin | Cand. riv. | Act. riv. | Décisions | Cellules (joueur, Azur, Carmin) |
|---|---|---|---|---|
| (60, 100), la scène d'avant | 0 | 0 | 1 200 | 632, 61, 121 |
| (91, 85) | 15 | 0 | 1 200 | 662, 51, 135 |
| (80, 60) | 195 | 0 | 1 200 | 708, 42, 134 |
| (84, 66) | 279 | 0 | 1 200 | 703, 55, 128 |
| (84, 60) | 91 | 1 (sort d'Azur sur Carmin, qui meurt) | 896 | 667, 79, 0 |
| (86, 66) | 167 | 0 | 1 200 | 645, 46, 124 |
| (89, 68) | 149 | 0 | 1 200 | 671, 61, 88 |
| **(87, 68)** | **79** | **2 Morsures** | **1 200** | **733, 39, 112** |

Treize autres positions (entre le joueur et le bloc central, au nord et au sud du bloc, autour d'Azur) : 0 à 117
candidats sur une autre rivale ; deux ((88, 70) et (87, 64)) font un sort d'Azur sur Carmin, qui meurt avant la fin (907
et 769 décisions) ; aucune ne fait partir une Morsure ou une coupe sur une autre rivale. Une Morsure demande U > 0 au prix 50 (`prixMorsure`) : g_R ≥ 42 (Rancune, w_R 1,2 de Carmin)
ou g_V ≥ 38 ; les rivales de cette boîte restent petites (40 à 130 cellules), et peu de positions y arrivent en 6 000 tics.
**Choix** : (87, 68), au sud de la goutte d'Azur (91, 60), sur son propre gisement de départ comme avant ; c'est la seule
position essayée où, à la graine 1, les deux rivales vivent jusqu'au bout et où une Morsure part de l'une sur l'autre. La
graine de l'essai reste 1 (règle du critère : une graine). Graines 2 à 4 sur la même scène, pour information (aide seule) :

| Graine | Décisions | Actions (genres) | Act. riv. | Cand. de Morsure / coupe sur une rivale | horsVue | Feuilles fausses | Cellules |
|---|---|---|---|---|---|---|---|
| 1 | 1 200 | 106 (95 étendue, 11 Morsures) | 2 Morsures | 79 / 0 (23 décisions) | 0 | 0 | 733, 39, 112 |
| 2 | 896 | 69 (68 étendue, 1 sort) | 1 sort (Carmin dévorée) | 53 / 1 | 0 | 0 | 692, 55, 0 |
| 3 | 1 200 | 133 (130 étendue, 3 Morsures sur le joueur) | 0 | 167 / 3 | 0 | 0 | 569, 57, 132 |
| 4 | 1 200 | 210 (209 étendue, 1 coupe) | 1 coupe étrangère | 358 / 6 | 0 | 0 | 575, 78, 133 |

**Correction** (95413a7, essais seuls ; le code du lot ne change pas) :
- `tests/aides/trois-souches.mjs` : Carmin en (87, 68) (forme d'avant citée dans l'en-tête, et jouable par `cx`, `cy`) ;
  `horsVue` couvre toute action qui vise une cellule : Appel d'étendue (la cellule), Appel de gisement et Poussée (le
  gisement révélé si l'épingle en est un, sinon la cellule), Appel de flair (le gisement doit avoir une tache), Morsure et
  sort (la cellule, le cœur), coupe (les cellules de la cible sur le segment) ; Rétracter et le cran ne visent aucune
  cellule. Le relevé compte aussi les candidats de Morsure et de coupe par cible (relus par `candidatsRivale` après chaque
  décision) et les actions sur une autre rivale par genre. La relecture ne change pas la partie : à (87, 68), graine 1,
  l'aide d'avant (sans relecture) et la nouvelle rendent les mêmes empreintes (décisions 2399323008, monde 426525199).
- `tests/rivale.test.mjs`, essai « 6 000 tics à trois souches » (nom inchangé ; forme d'avant citée en commentaire) :
  les six assertions d'avant, plus : des candidats de Morsure sur une autre rivale, des décisions qui en ont, au moins
  une Morsure sur une autre rivale, les trois souches vivantes à la fin.

**Preuves.**
- Sur le code (4934f4b) : l'essai passe ; deux processus, même ligne : 1 200 décisions, 106 actions, `horsVue` 0,
  1 200 feuilles, 0 fausse, 2 Morsures sur une autre rivale, 79 candidats de Morsure sur une autre rivale (9,2 s réel).
- **Vu échouer sur le code d'avant le lot** (copie jetable de 4693a80, l'aide et l'essai neufs copiés, un bouchon
  d'export `adversairesDe`) : 6 échecs sur 34, dont l'essai des 6 000 tics, « candidats de Morsure sur une autre
  rivale : {"morsureJoueur":0,"morsureRivale":0,"coupeJoueur":0,"coupeRivale":0,"decisionsSurRivale":0} » (avant le lot,
  une rivale n'a qu'un adversaire, le joueur).
- **Vu échouer sous N9** (Morsures du premier adversaire seulement) : 2 sur 34, l'essai des 6 000 tics compris (aucun
  candidat de Morsure sur une rivale, `surRivale` 0) ; aussi sous N1 (Carmin aux poids sauvages : 2 sur 34) et N3
  (`adversairesDe` réduit au joueur : 5 sur 34). N10 (coupes) ne le touche pas à la graine 1 (aucun candidat de coupe sur
  une rivale) : N10 reste prise par l'essai dessiné de c93abfc. Avant la correction, aucune mutation ne touchait cet essai
  (contre-r1.md § 3).

### 8.2 m1 (mineur) : ordre du sort entre plusieurs mercis non gardé — réel, corrigé

**Rejoué.** MD (boucle des adversaires décroissante dans `decider`) sur 7f73a82 : 0 échec sur 33 (contre-r1.md § 3.2) ;
la règle « premier adversaire par numéro croissant » n'était gardée par aucun essai et n'était pas au directeur.
**Correction.** Essai neuf (95413a7) : Carmin tient au même tic un cœur d'Azur (merci rangée en premier) et un cœur du
joueur ; son sort porte sur le joueur, annoncé à lui seul ; Azur, tenant le joueur et Carmin, porte le sien sur le
joueur. Mutation **N14** versée à `tools/sondes/mutations-r1.mjs` (4934f4b) ; la fumée attend N1 à N14 (forme d'avant :
N1 à N13, citée). Le choix est porté au directeur (§ 6, point 7). **Preuve** : l'essai passe sur le code ; sous MD, dans
la copie jetable : 1 échec sur 34, « Carmin : le joueur (1) avant Azur (2) » ; N14 par l'outil : 1 sur 34.

### 8.3 m2 (mineur) : `prise` n'est pas par paire — réel, reste connu de R5

**Rejoué.** `grep -rn "etatJ2.prise" src/logique` : lu par `sortDuCoeur` (rivale.js l. 477, g_R) et `rancune`
(estimateurs.js l. 146) ; cumulé par contact.js l. 271 (`if (!vict.joueur) vict.etatJ2.prise += q`, tout attaquant) et
coupe.js l. 258 (le joueur seul). Le cahier (partie 2 § 2.7) : « `prise` devient par paire : `etatJ2.prise` (Float64 × 5,
indice = organisme qui a pris), au lieu d'un seul cumul » ; le § 9 met « rivale contre rivale » au lot R5. Rien n'est
changé au code de R1 (ce serait faire R5 en avance, et changer l'état porté). **Correction** : dit au rapport comme reste
connu (§ 3) et au directeur avec une proposition pour R5 (§ 6, point 8). La scène de D1 en est touchée : la Rancune de
Carmin envers Azur y compte aussi la matière prise par le joueur.

### 8.4 m3 (mineur) : le témoin « Azur seule à l'acte I » était joué à l'acte 0 — réel, corrigé

**Rejoué.** `grep -n "etat.acte" src/logique/rivales/*.js` : rien ; `mesurerRivales` ne posait pas l'acte. **Correction**
(essai 95413a7, vu échouer : la fumée de `perf --rivales`, « expected: 2 », 1 sur 1 ; code 57b756c) : la scène à trois
souches est posée à l'acte II, le témoin à l'acte I (le cahier : « le rapport au coût de la décision d'Azur seule à
l'acte I, même scène ») ; la ligne rend `acte` et `azurSeuleActeI.acte`. **Preuve** : la fumée passe ; une passe courte
(`--decisions 60 --executions 1`, sous charge) rend les mêmes candidats qu'avant (Azur 42, Carmin 40, Azur seule 38 ;
adversaires [1, 3], [1, 2], [1]) : l'acte ne change pas la décision mesurée. J3-23 (b) n'est pas remesuré (inchangé,
« en cours », O-8).

### 8.5 Mutations après correction (`tools/sondes/mutations-r1.mjs`, copie jetable de 4934f4b, une à la fois)

Commande : `nice -n 19 node tools/sondes/mutations-r1.mjs /home/user/r1c-mut --json` (code 0). **14 sur 14 prises** : N1
2 sur 34 (n° 28 et l'essai des 6 000 tics), N2 1, N3 5, N4 1, N5 5, N6 2, N7 1, N8 1, N9 2 (n° 30 et l'essai des 6 000
tics), N10 1, N11 à N13 1 sur 3, N14 1 sur 34 (l'essai neuf de l'ordre du sort). `git status --short` de la copie vide
après.

### 8.6 Suite complète, vérificateur, registres (sous charge)

- **`nice -n 19 npm test`** à 4934f4b (code et essais de la correction ; documents à part) : **1 983 essais** (1 982 au
  lot, plus l'essai neuf de l'ordre du sort), 1 977 passent, **6 échouent, les six de la dette** : n° 421 (coupe de tronc
  contournée), 422 (vraie boucle), 535 (exploration clairsemée), 537 et 538 (famines du tiers lointain), 1876 (trésor à
  deux nutriments, base de 05807ab ; n° 1875 avant, décalé par l'essai neuf). Aucun intermittent d'allocation. 14 min 39 s
  réel, 43 min 36 s de processeur.
- **Rejoués seuls** : `tests/coupe.test.mjs` (2 sur 2 échouent, les deux de la dette), `tests/emergence.test.mjs` (3 sur
  8 : exploration clairsemée, les deux famines), `tests/tresor.test.mjs --test-name-pattern="prélève chacun pour
  lui-même"` (1 sur 1) : les mêmes six, rien d'autre.
- **`npm run verifier`** : code 0 (« vérification : 217 fichiers, syntaxe correcte »).
- **Registres** : `node tools/verif-j3.mjs --taches` ok (aucune violation ; attentes P0-2 et la contre-épreuve de R1-1,
  que la reprise ne lève pas) ; `--registre --cahier <cahier du J3>` ok (114 critères : 8 passe, 26 en cours, 79 à faire,
  1 échoue) ; J3-23 reste « en cours » ((a) tenu, valeur refaite ; (b) non tenu, inchangé) ; criteres.md régénéré par
  `--criteres-md`. taches.md : ligne R1-1 reprise (dernier commit 4934f4b, mutations 14 sur 14, rapport § 8).
