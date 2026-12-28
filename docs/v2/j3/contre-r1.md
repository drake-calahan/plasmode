# Contre-épreuve de la tâche R1 du J3 (R1-1)

**Tâche éprouvée.** Le lot R1 (partie 2 § 9 et § 6.1 : « R1 | données, poids, `adversairesDe`, feuille, coût,
`vigilance` | J3-23 » ; ordre E4b → R1 → R2, décision 99). Rapport de l'auteur : lot-r1.md. Commits (`git log --oneline
71155a5..7f73a82`, 6) :
- essais seuls : 4693a80 (rivale, vigilance, aide trois-souches, deux fumées), c93abfc (coupe étrangère sur chaque
  adversaire, **après le code**, déclaré : la mutation N10 survivait) ;
- code : cac0775 (donnees.js, rivale.js, observateur.js, corps.js, retenue.js, perf.mjs --rivales, symetrie.mjs) ;
- outil : afe6f86 (tools/sondes/mutations-r1.mjs) ;
- documents : a513ab9 et 7f73a82 (rapport, registres, modele.md § 3.22).

`git show --stat` : 4693a80 et c93abfc ne touchent que tests/ ; cac0775 que src/ et tools/ ; afe6f86 que tools/sondes/.
Les six messages finissent par les deux mêmes lignes (empreinte des deux dernières lignes identique sur les six) ; le diff
71155a5..7f73a82 ne porte aucun autre identifiant de modèle. Aucun fichier de lieu, de données de lieu ni d'écran n'est
touché (`git diff --stat 71155a5 7f73a82 -- src/logique/lieux assets src/interface src/jeu src/rendu` vide).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R1.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) : /tmp/contre-r1 à 7f73a82 (copie propre : npm
test, verifier, registres, perf, partie à trois souches) ; /tmp/contre-r1-mut à 7f73a82 (mutations, une à la fois, fichier
rendu après chacune ; `git status --short` vide après) ; /tmp/contre-r1-avant, posée à 4693a80 puis à afe6f86 (ordre
essai/code, N10 avant c93abfc). Mes deux scripts restent au scratchpad de la session, dossier `contre-r1/` :
`mutations.mjs` (MA à MF, table du § 3.2) et `sonde-partie.mjs` (§ 2.2, son code tient en 40 lignes : il rejoue
`sceneTroisSouches` de tests/aides/trois-souches.mjs et, après chaque tic de décision, relit `candidatsRivale` de chaque
rivale et compte les candidats de Morsure et de coupe par cible). Tout se joue au conteneur, **sous charge** (4 cœurs
partagés), sous `nice -n 19`, au plus 2 processus lourds à la fois.

**Verdict : renvoyé** (un majeur, D1 ; trois mineurs). Les chiffres que l'auteur publie sont reproduits (npm test, CI,
mutations N1 à N13, partie à trois souches, J3-23 (b) non tenu en voie 2) ; mais la partie de 6 000 tics qui porte le
point « décisions identiques entre deux processus à 3 souches, 0 action hors de la vue » de J3-23 (a) ne fait jamais agir
une rivale sur un autre organisme, et ne met aucun candidat sur une autre rivale : elle passe à l'identique avant le code
du lot, et aucune des 19 mutations ne la fait échouer.

## 1. Essais, suite complète, vérificateur, CI

### 1.1 Ordre essai / code

- À 4693a80 (essais seuls), `nice -n 19 node --test tests/rivale.test.mjs tests/vigilance.test.mjs` : 2 échecs sur 2, à
  l'import (« does not provide an export named 'adversairesDe' », « … 'vigilance' »). Les deux fumées
  (`--test-name-pattern="rivales|mutations-r1"` sur tests/outils-diagnostic.test.mjs) : 2 échecs sur 2.
- Même commit, deux bouchons d'export posés dans la copie jetable (`export function adversairesDe() { return 0; }`,
  `export function vigilance() {}`) : **7 échecs sur 35**, n° 28 à 31 et 33 à 35, comme le dit l'auteur. Le n° 32 (« 6 000
  tics à trois souches ») **passe** avant le code (voir D1).
- c93abfc vient après cac0775 et passe sur lui ; à afe6f86 (sans c93abfc), `mutations-r1.mjs … --seules=N10` : 0 échec sur
  32, **N10 survit** ; à 7f73a82, 1 sur 33. Le récit de l'auteur est exact ; l'écart est déclaré (lot-r1.md § 4.5).
- `node tools/verif-j3.mjs --taches` : ok, aucune violation ; attentes P0-2 et « R1-1 : aucune contre-épreuve inscrite ».

### 1.2 Suite complète, vérificateur, registres

- `nice -n 19 npm test` à 7f73a82, copie propre : **1 982 essais, 1 976 passent, 6 échouent**, exactement les six de la
  dette : n° 421 et 422 (coupe de tronc contournée, vraie boucle), 535 (exploration clairsemée), 537 et 538 (famines du
  tiers lointain), 1875 (trésor à deux nutriments, base 05807ab). Aucun intermittent d'allocation. 14 min 28 s réel,
  42 min 56 s de processeur (sous charge).
- `nice -n 19 npm run verifier` : code 0, « vérification : 217 fichiers, syntaxe correcte ».
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : ok, 114 critères (8 passe, 26 en cours, 79 à faire, 1
  échoue).

### 1.3 CI (relue par `gh api`)

Deux runs « Vérification » sur la tête 7f73a82 : 49095811595 (push sur j3, job 151022416657) et 49095816225 (pull_request,
job 151022429702), tous deux « failure ». Journaux relus (`actions/jobs/<id>/logs`) : « vérification : 217 fichiers,
syntaxe correcte », puis `# tests 1982`, `# pass 1976`, `# fail 6`, et les six `not ok` sont 421, 422, 535, 537, 538 et
1875, dans les deux jobs. L'échec du run est celui de la dette, rien d'autre.

## 2. Critères portés

### 2.1 J3-23 (a) : reproduit, avec D1

- `tests/rivale.test.mjs` : les 6 essais J3-23 (a) passent dans la suite complète (n° 28 à 33 du fichier).
- `nice -n 19 node tests/aides/trois-souches.mjs 6000 1`, deux processus en parallèle : sorties **identiques octet pour
  octet** (`cmp`) ; 1 200 décisions, 174 actions, toutes de genre 2 (Appel d'étendue), surRivale 0, horsVue 0, 1 200
  feuilles, 0 fausse, empreinte des décisions 2735191853, empreinte finale 815745555, cellules 632 / 61 / 121 ; 8,5 s réel.
  Les chiffres de lot-r1.md § 5.1 sont reproduits.
- Données (§ 5.1, l. « donnees.js | R1 ») et poids (§ 2.1, table) relus contre le code : carmin (souche 3, période 30 ;
  1,4 / 0,8 / 0,3 / 1,2 / 0,6), lichen (souche 4, période 120 ; 0,8 / 0,6 / 1,4 / 0 / 0,6), raid, fusion et troc, lettre
  pour lettre. Aucun code ne lit encore `periode`, `raid`, `fusion` ni `troc` par souche (grep de `DONNEES_RIVALES.` hors
  donnees.js : seulement rivale.js, poids et `estRivale`).

### 2.2 D1 (majeur) : la partie de 6 000 tics n'éprouve pas les trois souches

Ma sonde (`sonde-partie.mjs`), sur la scène de l'auteur, 6 000 tics :

| Graine | Actions (toutes de genre 2) | Action sur une cellule non révélée | Décisions avec un candidat de Morsure ou de coupe | Candidats sur le joueur | Candidats sur une autre rivale | Cellules finales (joueur, Azur, Carmin) |
|---|---|---|---|---|---|---|
| 1 | 174 | 0 | 4 sur 1 200 (dès le tic 2 473) | 6 | **0** | 632, 61, 121 |
| 2 | 179 | 0 | 3 | 3 | **0** | 740, 43, 137 |
| 3 | 158 | 0 | 0 | 0 | **0** | 684, 44, 136 |
| 4 | 186 | 0 | 2 | 3 | **0** | 650, 48, 143 |

Azur fond à une cinquantaine de cellules, et les deux rivales ne se touchent jamais. Ce que R1 ajoute (candidats sur
chaque adversaire, Humeur 0 entre rivales, sort d'un cœur d'une autre rivale) ne joue donc pas une seule fois dans la
partie qui porte « décisions identiques entre deux processus sur 6 000 tics à 3 souches » et « aucune action sur une
cellule non révélée (on compte les cibles hors de la vue de la rivale : 0) ». Trois faits l'établissent :
- l'essai n° 32 passe avant le code (§ 1.1, bouchons) ;
- aucune des 13 mutations de l'auteur ni des 6 miennes ne le fait échouer (§ 3) — même N1 (Carmin aux poids sauvages),
  qui change pourtant l'empreinte des décisions (rejoué : à 4693a80, Carmin aux poids sauvages, 173 actions et
  l'empreinte 1503833985, horsVue 0, 0 feuille fausse ; à 7f73a82, 174 et 2735191853) ;
- le compte `horsVue` de l'aide ne regarde que Morsure, sort, coupe étrangère et Appel de gisement ; les 174 actions de la
  partie sont des Appels d'étendue, qu'il ne regarde pas (ma sonde les regarde : 0 sur une cellule non révélée).

Le « 0 hors de la vue » et le « 3 sur 3 tenu » de criteres.json (J3-23, valeur (a)) reposent donc sur un compte vide pour
les cibles adverses. L'auteur le dit à demi (écart 4 : « les rivales ne font que des Appels » ; au directeur, point 6),
mais inscrit le point tenu. **Attendu** : une scène à trois souches où les rivales se rencontrent (par exemple la goutte de
Carmin posée entre le joueur et Azur, ou Azur nourrie), avec, à la graine de l'essai, des candidats et au moins quelques
actions sur une autre rivale (Morsure ou coupe), un compte `horsVue` qui couvre toute action à cellule (Appel d'étendue
compris), et l'essai vu échouer sous une mutation du lot (N9 ou N10, par exemple) ; sinon, J3-23 (a) inscrit « en cours »
avec la raison.

### 2.3 J3-23 (b) : reproduit (non tenu, voie 2)

`nice -n 19 node tools/perf.mjs --rivales`, trois relevés de suite à 7f73a82, 2026-12-13 vers 10:22 UTC, charge sur une
minute avant / après 1,09 / 1,06, 1,06 / 1,09, 1,09 / 1,06 (≤ 1,5 : voie 2, verdict permis) :

| Relevé | Azur moy. / p99 / pire (ms) | Carmin moy. / p99 / pire | Deux au même tic moy. / p99 | Azur seule | Rapport | Verdict |
|---|---|---|---|---|---|---|
| 1 | 2,010 / 2,154 / 2,303 | 1,261 / 1,360 / 2,139 | 3,197 / 3,457 | 1,879 | 1,070 | false |
| 2 | 2,008 / 2,198 / 3,287 | 1,258 / 1,374 / 2,037 | 3,191 / 3,412 | 1,878 | 1,069 | false |
| 3 | 2,016 / 2,271 / 2,948 | 1,258 / 1,382 / 1,568 | 3,208 / 3,532 | 1,890 | 1,066 | false |

Candidats d'une décision : Azur 42 (adversaires 1 et 3 ; 16 Morsures, 12 coupes), Carmin 40 (adversaires 1 et 2), Azur
seule 38 ; cellules 5 000 / 5 000 / 5 000. Les valeurs de lot-r1.md § 5.2 sont reproduites (Azur ≈ 2,0 ms, deux au même
tic ≈ 3,2 ms, rapport ≈ 1,07) : **non tenu**, et inscrit « en cours » à bon droit ; la suite est celle d'O-8 (§ 0.3 point
21 du cahier : R9 remesure). Mineur m3 sur le libellé du témoin.

### 2.4 Vigilance

Relue contre la partie 1 § 2.5 (« Vidée (N sous 1e-6), elle devient un lysat stérile, qui ne repousse plus, et la
Vigilance gagne +2 ») et la partie 2 § 5.1 (l. observateur.js) : `vigilance(monde, n)` ajoute n à
`etatJ2.vigilanceAPorter` (déclaré dans `etatMondeJ2`, 0 au chargement), la fin de ronde du laborantin l'ajoute aux points
puis le remet à 0 ; le lysat l'appelle une fois (la boucle `repousserColonies` saute les colonies stériles). Écart déclaré
et envoyé au directeur : Dévorer garde `devoresAPorter` au lieu de passer par `vigilance` (même effet sur les points ;
`devoresAPorter` est lu aussi par campagne.js et partie.js pour le sort « dévorée »). Je n'y vois pas de défaut : c'est
une lecture de la lettre du § 5.1 soumise au directeur, pas une règle posée en silence.

## 3. Mutations

### 3.1 Celles de l'auteur (tools/sondes/mutations-r1.mjs)

Le cahier n'en nomme aucune pour R1 (partie 2 § 6.1 : la liste commence à R2 ; J3-23 n'en nomme pas). Dans la copie
jetable /tmp/contre-r1-mut (7f73a82), `nice -n 19 node tools/sondes/mutations-r1.mjs /tmp/contre-r1-mut --json` (2 min
34 s réel, code 0) : **13 sur 13 prises** — N1, N2, N4, N7 à N10 : 1 sur 33 ; N3 : 4 sur 33 (n° 29 à 32 ; 3 sur 32 au
rapport, avant l'essai de c93abfc) ; N5 : 5 sur 33 ; N6 : 2 sur 33 ; N11 à N13 : 1 sur 3. N10 sans c93abfc : 0 sur 32
(§ 1.1).

### 3.2 Les miennes (`mutations.mjs`, une à la fois, copie jetable, fichier rendu après chacune)

| Id | Genre | Mutation | Essais | Échecs | Prise |
|---|---|---|---|---|---|
| MA | signe | `vigilanceAPorter += n` → `-= n` | vigilance | 3 sur 3 | oui |
| MB | ordre | `adversairesDe` par numéro décroissant | rivale | 1 sur 33 (n° 29) | oui |
| MC | oubli d'état | `vigilanceAPorter` non déclaré dans `etatMondeJ2`, créé à la volée (`?? 0`) | vigilance, rivale | 2 sur 36 (vigilance 1 et 2) | oui |
| MD | ordre | le sort d'un cœur à merci porte sur le **dernier** adversaire à merci, non le premier | rivale | **0 sur 33** | **survit** |
| ME | signe | Humeur envers le joueur opposée dans `humeurEnvers` | rivale | 7 sur 33 | oui |
| MF | oubli d'état | le +2 donné à chaque tic où la colonie est stérile (le drapeau ne borne plus à une fois) | vigilance | 1 sur 3 (n° 2) | oui |

Aucune des 19 mutations ne fait échouer l'essai n° 32 (6 000 tics à trois souches) : voir D1.

## 4. Lecture du diff (71155a5..7f73a82)

- **Essais** : aucune assertion ôtée ni affaiblie ; les lignes retirées de tests/ sont deux imports élargis et l'appel de
  `duelRivales`, refondu en `souche2: 1` avec l'ancienne forme citée en commentaire (la souche 3 a désormais les poids de
  Carmin ; l'essai veut « deux rivales sauvages »). Même changement dans tools/symetrie.mjs, déclaré.
- **Données de lieu** : aucune touchée. **Règle neuve** : aucune hors du cahier, sauf le choix « le sort porte sur le
  premier adversaire, par numéro croissant, dont elle tient un cœur » (lot-r1.md § 1.3), dit au rapport mais non gardé par
  un essai (MD) et non envoyé au directeur (m1).
- **État logique par l'écran** : rien. L'aide trois-souches lit la trame pour la juger contre l'état logique (feuille du
  champ 25 contre `etatJ2.feuille`), dans le bon sens.
- **CANDIDATS_MAX** = 128 + 40 × (ORGANISMES_MAX − 2) = 208 ; à un adversaire, les genres plafonnent à 8 + 32 + 32 + 8 + 8
  + 32 + crans, comme au J2 ; la liste de passage garde son début à 128 (`DEBUT_LIBRE`). Rien de faux trouvé.
- **`prise` n'est pas par paire** (m2) : `sortDuCoeur` (g_R) et l'estimateur de Rancune (estimateurs.js l. 146) lisent
  `org.etatJ2.prise`, cumulé sur tout attaquant (contact.js l. 271), alors que R1 ouvre Morsure, coupe et sort sur une
  autre rivale. La partie 2 § 2.7 veut `prise` par paire (« matière que ce corps lui a prise ») ; c'est au lot R5, mais le
  rapport de R1 ne le dit pas.
- **tools/perf.mjs --rivales** : la scène et le protocole suivent le § 2.1 (D10, entrelacé, charge avant et après, voie
  2 ou 4) ; m3 sur le libellé du témoin.

## 5. Défauts

**D1 (majeur)** — `tests/aides/trois-souches.mjs`, `tests/rivale.test.mjs` (n° 32), `docs/v2/j3/criteres.json` (J3-23).
Constat, reproduction et attendu au § 2.2.

**m1 (mineur)** — `src/logique/rivales/rivale.js`, `decider` : l'ordre « premier adversaire à merci, par numéro
croissant » n'est gardé par aucun essai (MD survit : 0 sur 33) et n'est pas porté au directeur comme choix. Attendu : un
essai à deux cœurs à merci de deux adversaires au même tic, vu échouer sous MD, et le choix inscrit au rapport parmi les
points au directeur.

**m2 (mineur)** — `src/logique/rivales/rivale.js` (`sortDuCoeur`), `src/logique/rivales/estimateurs.js` l. 146 : g_R et la
Rancune d'un candidat sur une autre rivale comptent la matière prise par n'importe qui (le joueur surtout), faute de
`prise` par paire (§ 2.7, lot R5). Reproduction : `grep -n "etatJ2.prise" src/logique` (lecture l. 477 et 146, cumul
contact.js l. 271 sur tout attaquant). Attendu : le dire au rapport de R1 comme reste connu, et R5 le refond.

**m3 (mineur)** — `tools/perf.mjs`, `mesurerRivales` : le témoin s'appelle « Azur seule à l'acte I », mais ni ce monde ni
celui à trois souches ne pose `monde.etat.acte` (acte 0, celui des scènes hors lieu ; coeur.js l. 369). Le code des
rivales ne lit pas l'acte (`grep -n "etat.acte" src/logique/rivales/*.js` vide), donc le coût mesuré n'en dépend pas ;
c'est le libellé qui est faux. Attendu : poser l'acte (1 et 2) ou renommer le témoin.

## 6. Pour la reprise

- Corriger D1 ; m1 à m3 peuvent aller avec.
- Rien à changer à J3-23 (b) : non tenu, « en cours », O-8.
- Les points au directeur de lot-r1.md § 6 restent ouverts tels quels (Dévorer et vigilance, Retenue des rivales, cible du
  champ 25, banc B1, scène de L3).
