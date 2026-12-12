# Lot T4 — décisions 66 et 67 du J3

Tâche T4 (cahier du J3, § 0.10, décision 71 : « T4 (décision 67 ; mesure de la fin datée sur une branche
essais/contact-*) »). Partie de 8fa7caf (contre-épreuve de T3). Commits sur `j3` : 9536802 (essais de la décision 66),
98f0b17 (code de la décision 66), puis le commit de ce rapport. Branche d'essai : `essais/contact-2026-12-11` (8c0c92b
l'essai de 67 a, e1c3364 les outils et les tâches ; jamais fusionnée). Run : **48877706546** (Essais, 12 tâches, succès).

En bref :

- **Décision 66 : faite.** La Poussée et le cran sortent de J2-33 et de J2-41 au Détour ; J3-71 les inscrit à Carmin (L3)
  et à Trois cœurs (L6), et J3-110 refuse la livraison de ces lieux tant que la notion n'y est pas passée.
- **Décision 67 (a) : non adoptée, au directeur.** La correction telle qu'écrite échoue ses trois jugements, mesurés dans
  le même run : J2-38 graines 1 à 10 **8 sur 10** (6 et 7 perdues), part gagnée avant 6 000 **79 sur 100 contre 84**,
  campagnes : elle gagne la 10 mais perd la 1 et la 8, que le Scripté de j3 gagnait. Rien n'est commis dans `src/` ;
  l'essai (campagnes 4, 9 et 10) reste sur la branche d'essai, rouge.
- **Décision 67 (b) : règle appliquée, ni 6 000 ni 5 400 ne tient, retour au directeur avec les deux tables.** Les
  conditions 1 (Wilson de « privé perd » ≥ 0,80) et 2 (J2-38 10 sur 10) tiennent aux deux fins ; la condition 3 manque aux
  deux : les campagnes 1, 4, 9 et 10 s'arrêtent à Premier contact par la fin datée. `contact.json` reste à 7 200 ; la
  chronique, le texte de la fin à l'écran et la livraison du lieu ne changent pas.
- Une proposition mesurée, P1 (hors décision), est donnée au § 5.

## 1. Fait

### 1.1 Décision 66 (essais 9536802, code 98f0b17)

Essais d'abord, vus en échec sur le code de 8fa7caf
(`nice -n 19 node --test tests/arene-j2.test.mjs tests/donnees-lieux.test.mjs tests/criteres-j3.test.mjs tests/verif-j3.test.mjs`) :
**6 échecs sur 42** — arene-j2 « les critères de la première nuit » (1), « J2-41 refondé (décision 66) » (9), « agregerJ2
sur les relevés de la nuit 1 » (11) ; donnees-lieux en entier (« The requested module '../src/logique/lieux/charger.js'
does not provide an export named 'NECESSITES_REPORTEES' ») ; criteres-j3 « décision 66 du J3 : J3-71 inscrit la Poussée… »
(17) ; verif-j3 « J3-110, décision 66 » (30). Après le code : **61 sur 61** sur les quatre fichiers.

Code :

- `tools/arene-j2.mjs` : `ABLATIONS` passe de 6 à 4 (appel, coupe, traiter, curiosite) ; `VARIANTES_41.detour` est vide ;
  les six lignes de J2-41 au Détour sur la Poussée et le cran sont retirées. Restent « premier coeurRepu du Scripte a 30 %
  de 4:40 (mediane) » et « complet, victoire au tic 6 290 (decision 87 c ; 5 510 avant) (18/20) ». L'ablation du cran au
  Détour est retirée **sans remplaçant**.
- `src/logique/lieux/charger.js` : `NECESSITES_REPORTEES` (détour : cran → troiscoeurs, L6, J3-71 ; poussee → carmin, L3,
  J3-71 ; décision « 66 du J3 ») ; `verifierNotions` refuse une phrase ou un critère pour une notion reportée, et une
  reportée qui n'est pas neuve dans son lieu ; les autres notions gardent toutes leurs exigences.
- `src/logique/lieux/notions.json` : le Détour garde `cran` et `poussee` neuves et leurs règles (`observateur`, `acte`),
  sans phrase ni critère. Aucune donnée de lieu ne change (`detour.json` intact).
- `docs/v2/j3/criteres.json` : sous J3-71, `carmin.notions.poussee` et `troiscoeurs.notions.cran`
  (`{ decision: "66 du J3", lot, seuil: "ablation : privé de …, le Scripté perd dans au moins 80 % des graines (D13)",
  etat: "a faire" }`) ; `tools/verif-j3.mjs` : J3-110 refuse un lieu dont une notion de J3-71 n'est pas « passe » (« si J3-71
  ne les montre pas nécessaires, ces lots ne ferment pas ») ; la table rendue `criteres.md` (régénérée par
  `node tools/verif-j3.mjs --criteres-md`) montre `carmin : a faire [poussee : a faire]` et
  `troiscoeurs : a faire [cran : a faire]`.

**Formes anciennes citées** (dans chaque essai refondu et ici) :

| Critère ou essai | Forme d'avant la décision 66 | Forme neuve |
|---|---|---|
| J2-33, ablations (tests/arene-j2.test.mjs, test 1) | « les 6 ablations », clés ['appel', 'cran', 'poussee', 'coupe', 'traiter', 'curiosite'], lieux ['eveil', 'detour', 'detour', 'contact', 'contact', 'lampe'], `ab.cran.reglagesForces = { cran: 1 }`, `ab.poussee.fermees = ['poussee']` | 4 ablations, aucune au Détour |
| J2-33 sur la nuit 1 (test 11) | `cran: [52, 100, false], poussee: [44, 100, false]` en plus | sans ces deux entrées |
| J2-41 au Détour (tools/arene-j2.mjs ; test 9) | « detour Poussee : sans Poussee, F3 non tenu a 3 600 (18/20) » ; « detour Poussee : complet, F3 tenu a chaque evaluation de [3 600, 3 719] (18/20) » ; les deux lectures publiées de la décision 87 (« complet, F3 tenu au moins une fois dans [3 600, 4 499] », « sans Poussee, F3 jamais tenu dans [3 600, 4 499] ») ; « detour cran : Calme, F3 non tenu dans [5 400, 5 519] (18/20 ; partie perdue avant comptee non tenue) » ; « detour cran, lecture de la decision 87 : Calme, perd (publie) » ; variantes `sansPoussee` et `cranCalme` | retirées ; restent le premier coeurRepu et la victoire du complet |
| J2-41 sur la nuit 1 (test 11) | [7, 4, 3] (passent, échouent, publiées) | [7, 1, 0] |
| J2-50, table des notions (tests/donnees-lieux.test.mjs) | chaque notion neuve, sans exception, « avec sa phrase, son critère (J1-xx ou J2-xx) et une règle du lieu » ; Détour : cran et poussee ['J2-33', 'J2-41'] et leurs deux phrases | les notions de `NECESSITES_REPORTEES` sans phrase ni critère, règle gardée |
| J2-50, refus d'une phrase manquante | `delete sans.lieux[1].necessite.cran` | `delete sans.lieux[2].necessite.coupe` |

### 1.2 Décision 67 (a) : l'essai, puis la correction telle qu'écrite, mesurée

Essai d'abord (`tests/contact-campagnes-67.test.mjs`, branche d'essai, 8c0c92b) : les campagnes 4, 9 et 10, rejouées à
l'état porté (Éveil, Le détour, Premier contact par `src/jeu/campagne.js`), gagnent Premier contact. Joué au conteneur,
une campagne à la fois, sous `nice -n 19 node --test --test-concurrency=1` :

| Scripté de Premier contact | Campagne 4 | Campagne 9 | Campagne 10 | Essai |
|---|---|---|---|---|
| j3 (98f0b17) | finDatee à 7 199 | finDatee à 7 199 | finDatee à 7 199 | 0 sur 3 (vu en échec) |
| décision 67 (a) telle qu'écrite (OPT « a1,a2,c ») | finDatee à 7 199 | plusDeCoeur à 7 122 | **gagne** (2 820) | 1 sur 3 |
| proposition P1 (OPT « a1,c,p40 », § 5) | **gagne** (5 580) | finDatee à 7 199 | **gagne** (6 360) | 2 sur 3 |

Dans les trois campagnes, Éveil est gagné à 1 660, 1 640 et 1 480, Le détour à 6 290.

La correction est écrite dans `essais/outils/politique-contact-67.js` (copie du Scripté de j3, options par la variable
OPT ; elle remplace `src/interface/automates/politique-contact.js` dans la copie d'une tâche de CI seulement) :

- (a1) l'Appel de la bouche (2 bis) part sans F2 tenu dès le tic 2 400 (`DEBUT_BOUCHE`), brèche non coupée ;
- (a2) … et quand F2 est pris par Azur, au sens de l'étape 2 ter (décision 86 c : une cellule d'Azur à 2 au plus du centre
  de F2, F2 non tenu) ;
- (b) l'étape 4 bis est répétable : sa proximité (bout à `PROCHE_BOUT`, 5 cellules) se compte en cumul (`procheCumul`,
  remis à 0 à chaque Appel sur un bout), et l'Appel part dès DELAI_BOUT (600) tics cumulés, sur la voisine libre du bout la
  plus proche du corps ;
- (c) quand l'étape 4 bis est due sans jeton libre, l'épingle de la bouche posée depuis plus de DELAI_F2 (600) tics est
  relevée (`remplacer`) sur la cellule de cet Appel.

Le run 48877706546 la juge dans la même course que le Scripté de j3 (S0), à la fin de j3 (7 200) :

| Bras (essai) | J2-38 graines 1 à 10, gagnées avant 6 000 | Gagnées avant 6 000 sur 100 | Victoires sur 100 | Campagnes 1 à 10 gagnées à Premier contact |
|---|---|---|---|---|
| S0 : Scripté de j3 | **10/10** | **84** | 90 | 7 (4, 9, 10 finDatee) |
| S1 : décision 67 (a) telle qu'écrite | **8/10** (6 et 7 : finDatee) | **79** | 81 | 6 (1 et 4 finDatee, 8 plusDeCellule à 3 152, 9 plusDeCoeur à 7 122) |
| P1 : proposition (§ 5) | **10/10** | **86** | 89 | 9 (9 finDatee) |

Par graine (J2-38, graines 1 à 10 ; tic de victoire ou cause) :

| Graine | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| S0 | 4 020 | 3 240 | 2 940 | 3 060 | 3 420 | 3 120 | 3 240 | 2 940 | 4 620 | 2 940 |
| S1 | 4 020 | 3 240 | 3 480 | 3 060 | 3 000 | finDatee | finDatee | 5 280 | 4 620 | 2 940 |
| P1 | 4 020 | 3 240 | 2 940 | 3 060 | 3 300 | 3 120 | 3 240 | 2 940 | 4 620 | 2 940 |

Graines 1 à 100 qui changent par rapport à S0 (gagnée avant 6 000 ou non) : S1 en gagne 4 de plus (17, 37, 88, 91) et en
perd 9 (6, 7, 11, 38, 41, 53, 76, 78, 100) ; P1 en gagne 3 de plus (37, 65, 91) et en perd 1 (78, finDatee). Les graines
de S0 non gagnées avant 6 000 sont celles du § 3.1 de conception-detour.md (13, 15, 17, 24, 29, 34, 37, 55, 62, 65, 68,
83, 86, 88, 91, 96) : le run les reproduit à l'identique.

Campagnes 1 à 10, issue à Premier contact :

| Campagne | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| S0 | 6 380 | 3 060 | 3 420 | finDatee | 3 000 | 2 940 | 3 360 | 3 360 | finDatee | finDatee |
| S1 | finDatee | 3 060 | 3 420 | finDatee | 3 000 | 2 700 | 3 360 | plusDeCellule 3 152 | plusDeCoeur 7 122 | 2 820 |
| P1 | 3 840 | 3 060 | 3 420 | 5 580 | 3 000 | 2 940 | 3 360 | 3 360 | finDatee | 6 360 |

**Verdict de 67 (a) : la correction telle qu'écrite échoue** J2-38 (8 sur 10), la part avant 6 000 (79 < 84) et les
campagnes (6 gagnées contre 7). Elle n'est pas commise sur `j3`. Le levier (a2), l'Appel de la bouche dès que F2 est pris,
fait les défaites des graines 6 et 7 : sans lui, au conteneur, les graines 1 à 10 restent à 10 sur 10 (§ 5).

### 1.3 Décision 67 (b) : la fin datée par la règle

Mesurée dans le même run, à 6 000 (essai F60) puis à 5 400 (F54), contact.json patché dans la copie de chaque tâche,
graines 1 à 240, **Scripté de j3** (la correction de 67 a n'étant pas adoptée) :

| Bras | Critère | 6 000 | 5 400 |
|---|---|---|---|
| Novice privé de Trancher (J2-33 coupe) : défaites | ≥ 80 %, borne basse de Wilson | **212/240** (0,883 ; Wilson 0,837–0,918) | **222/240** (0,925 ; 0,885–0,952) |
| Novice (J2-32 novice) : victoires | (publié) | 199/240 (0,776–0,872) | 188/240 (0,727–0,831) |
| Scripté (J2-38) : victoires | graines 1 à 10 : 10/10 | 194/240 (0,754–0,853) ; **10/10** | 189/240 (0,731–0,835) ; **10/10** |
| Expert (J2-32 expert) : victoires | (publié) | 211/240 (0,832–0,915) | 202/240 (0,790–0,882) |
| Campagnes 1 à 10 arrêtées à Premier contact par la fin datée | aucune | **1, 4, 9, 10** | **1, 4, 9, 10** |
| Les trois conditions | | **ne tient pas** (condition 3) | **ne tient pas** (condition 3) |

Par graine (les relevés portent chaque partie : `docs/v2/j3/batteries/t4-2026-12-11/c-F60~*.jsonl`, `c-F54~*.jsonl`) :

- privé de Trancher, graines gagnées à 6 000 (28) : 2, 5, 8, 15, 17, 21, 23, 25, 36, 40, 43, 49, 52, 60, 73, 92, 105, 106,
  113, 115, 129, 143, 154, 170, 173, 197, 216, 238 ; à 5 400 (18) : les mêmes sans 15, 17, 21, 23, 52, 60, 106, 129, 154,
  197 (gagnées entre 5 650 et 5 990) ;
- Scripté, graines perdues à 6 000 (46) : 13, 15, 17, 24, 29, 34, 37, 55, 62, 65, 68, 83, 86, 88, 91, 96, 101, 103, 105,
  107, 110, 113, 117, 119, 122, 142, 150, 157, 159, 160, 161, 163, 165, 169, 177, 178, 179, 184, 189, 192, 198, 203, 204,
  206, 215, 216 ; à 5 400 (51) : les mêmes et 33, 50, 58, 94, 228 ;
- expert, graines perdues à 6 000 (29) : 7, 17, 24, 25, 34, 35, 41, 49, 53, 55, 68, 86, 99, 103, 107, 108, 117, 119, 130,
  160, 169, 179, 188, 189, 201, 214, 215, 224, 238 ; à 5 400 (38) : les mêmes et 9, 21, 33, 51, 64, 71, 91, 94, 184.

La troncature est exacte ici aussi : les 960 parties jouées à 5 400 ont l'issue de leur partie à 6 000 coupée à 5 400
(960 sur 960), et les 100 parties du Scripté de S0 (7 200) coupées à 6 000 et à 5 400 donnent les parties de F60 et F54
(100 sur 100 chacune).

**Verdict de 67 (b) : ni 6 000 ni 5 400 ne tient les trois conditions ; arrêt avant de toucher `contact.json`, retour au
directeur avec les deux tables** (règle de la décision). Par la troncature exacte, la proposition P1 ne la ferait pas tenir
non plus : à 6 000, ses campagnes 9 (finDatee à 7 199) et 10 (6 360) s'arrêteraient ; à 5 400, aussi la 4 (5 580).

### 1.4 Registres

- `docs/v2/j3/taches.md` : ligne T4 ; hash de la contre-épreuve de T3 reporté (8fa7caf, « v2 : contre-épreuve, t3 »).
- `docs/v2/j3/batteries/budget.md` : ligne du run 48877706546 et cumul.
- Relevé : `docs/v2/j3/batteries/t4-2026-12-11/` (`node tools/releve-ci.mjs --run 48877706546 --sortie …`) ; bilan relu par
  `node docs/v2/j3/batteries/t4-2026-12-11/bilan-t4.mjs` (sortie `bilan-t4.json`).

## 2. Non fait

- **67 (a) dans `src/`** : la correction échoue ses jugements (§ 1.2) ; ni code ni essai sur `j3` (l'essai, rouge sans code,
  ferait échouer `npm test` hors de la dette nommée). Les essais unitaires de 79 b, 91 a et 86 c (tests/scriptes.test.mjs)
  ne sont donc pas refondus.
- **67 (b), changement de la fin** : la règle renvoie au directeur ; `contact.json` reste à 7 200, la chronique de Premier
  contact (« Fin à 7 200 tics ») et le texte de la fin à l'écran (lu de `O[OB_FIN]`, donc de `contact.json`) ne changent
  pas ; la vérification de livraison du lieu (décision 62 d) n'a pas à être rejouée : aucune donnée de Premier contact ni
  aucun code joué à Premier contact ne change (`verif-j3 --batteries` relu au § 4).
- La table de nécessité du § 4.1 du cahier du J2 (le texte du cahier) n'est pas éditée : elle appartient au directeur ; la
  table du code (`notions.json`) suit la décision.

## 3. Écarts

- **Essai de 67 (a) hors de `j3`.** La méthode veut l'essai commis seul sur `j3`, puis le code. Le code n'existant pas (la
  correction échoue), l'essai a été commis seul sur la branche d'essai (8c0c92b, vu en échec : 0 sur 3), et la correction
  dans un commit suivant de cette branche (e1c3364), jouée par copie dans les tâches de CI.
- **Le Scripté des bras de 67 (b)** est celui de j3, non celui de 67 (a) : la décision dit « ensuite seulement » ; je l'ai
  mesuré quand même, la correction n'étant pas adoptée, pour rendre au directeur les deux tables qu'il demande.
- **J2-32 et J2-33 hors règle** : à 6 000, l'expert gagne 211 sur 240 (0,879, sous 0,90) et le novice 199 sur 240 (0,829,
  au-dessus de la bande [0,50 ; 0,80]) ; ce ne sont pas des conditions de la règle, publiés seulement.

## 4. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| Essais de la décision 66 sur 8fa7caf | 6 échecs sur 42 | `nice -n 19 node --test tests/arene-j2.test.mjs tests/donnees-lieux.test.mjs tests/criteres-j3.test.mjs tests/verif-j3.test.mjs` |
| Les mêmes après 98f0b17 | 61 sur 61 | idem |
| Mutations de la décision 66, une à la fois, copie jetable (clone de j3) | toutes prises : variante cranCalme gardée (arene-j2, 1 échec), critère remis accepté (donnees-lieux, 1), reportée non neuve acceptée (donnees-lieux, 1), cran ôté de Trois cœurs (criteres-j3, 2), notions de J3-71 ignorées (verif-j3, 1), une seule lue (verif-j3, 1) | `nice -n 19 node --test tests/<fichier>.test.mjs` après chaque mutation |
| Variante a1 + b + c (sans a2 ni le seuil de 8 cellules), au conteneur | graines 1 à 10 identiques à S0 ; campagnes 4, 9, 10 : finDatee à 7 199 | `OPT=a1,c`, graines 1 à 10 puis les trois campagnes, une à la fois |
| Essai 67 (a), campagnes 4, 9, 10 | j3 0/3 ; décision 1/3 ; P1 2/3 | `nice -n 19 node --test --test-concurrency=1 tests/contact-campagnes-67.test.mjs` (branche d'essai, OPT) |
| J2-38 Premier contact, graines 1 à 10, au conteneur | décision 8/10 ; P1 10/10 (identiques au run) | script de lecture `jouerScripte('contact', …)`, sous nice |
| Run 48877706546 | 12 tâches, succès ; 2 220 parties et 50 campagnes | `node tools/releve-ci.mjs --run 48877706546 --sortie docs/v2/j3/batteries/t4-2026-12-11/` |
| Recompte des lignes | 2 220 parties (S0, S1, P1 : 100 graines distinctes chacun ; F60, F54 : 960 chacun), 184 lignes de campagne (50 campagnes) | `cat c-*~J2-*.jsonl \| wc -l` et clés distinctes |
| J3-110 sur un plan des quatre lieux de l'acte I et de Carmin | acte I livré (aucun refus) ; Carmin refusé, dont « nécessité de poussee non passée pour carmin sous J3-71 (décision 66 du J3, a faire) » | `node tools/verif-j3.mjs --batteries -` (plan J2-38 graines 1 à 10 des quatre lieux et J3-77 à Carmin) |
| Suite complète | 1 577 essais, 1 571 passent, 6 échouent : les six de la dette nommée (coupe de tronc contournée, vraie boucle, exploration clairsemée, deux famines du tiers lointain, trésor à deux nutriments) | `nice -n 19 npm test` |
| Vérificateur | code 0 (« 189 fichiers, syntaxe correcte ») | `nice -n 19 npm run verifier` |
| Registre des tâches | une seule violation, d'avant T4 (contre-épreuve tardive de T2, au directeur depuis T3) ; T4 attend sa contre-épreuve | `node tools/verif-j3.mjs --taches` |
| Occupation du run | 3 945 s, 4,383 heures-cœur | relevé, champ `occupation` |
| Temps de calcul publié | 12 400 s, 3,445 heures-cœur | relevé, champ `tempsCalcul` |

Les temps de calcul sont des comptes publiés par les tâches de CI, pas des mesures (D10). Au conteneur, tout a été joué sous
`nice -n 19`, au plus deux processus lourds, **sous charge**.

## 5. Au directeur

1. **Décision 67 (a) : la correction telle qu'écrite échoue** (J2-38 8 sur 10 ; 79 avant 6 000 contre 84 ; campagnes 6
   contre 7, la 1 et la 8 perdues). Le levier (a2), « l'Appel de la bouche … quand F2 est pris par Azur », casse les graines
   6 et 7 : la bouche est appelée tôt (au conteneur, graine 7 : vers 1 019), à la place des morsures de l'étape 2 ter, et F2
   n'est plus jamais tenu.
2. **Proposition P1 (mesurée, hors décision ; règle neuve, donc à trancher)** : (a1) l'Appel de la bouche dès 2 400 sans F2
   tenu, **sans (a2)** ; (b) l'étape 4 bis répétable, en cumul ; (c) l'épingle de la bouche relevée pour l'étape 4 bis ; et
   le bout « proche » de l'étape 4 bis à **8 cellules** (40 cinquièmes) au lieu de 5 (`PROCHE_BOUT`, décision 91 a du J2).
   Mesuré : J2-38 10 sur 10 ; 86 avant 6 000 (contre 84) ; campagnes 9 sur 10 (1 à 3 840 au lieu de 6 380 ; 4 à 5 580 ;
   10 à 6 360) ; la campagne 9 reste perdue (finDatee). Sans le seuil de 8 cellules (a1 + b + c), au conteneur, rien ne
   change sur les graines 1 à 10 ni sur les campagnes 4, 9 et 10 : le corps reste à 27–37 cinquièmes du bout dans la
   campagne 4, hors des 25.
3. **Décision 67 (b) : la règle ne choisit aucune fin** (tables du § 1.3). La condition 3 manque aux deux fins (campagnes 1,
   4, 9, 10). Les conditions 1 et 2 tiennent aux deux. Même P1 n'y suffirait pas (9 et 10 à 6 000 ; 4, 9 et 10 à 5 400).
   Ce qui reste à trancher : garder 7 200, ou changer la condition 3, ou demander une correction du Scripté qui gagne la
   campagne 9 avant 5 400 ou 6 000.
4. **Campagne 9** : Azur prend F2 et le Scripté ne tient jamais F2 (conception-detour § 4.2). Ni la décision ni P1 ne la
   gagnent. Sous la décision, l'épingle de la bouche reste posée en (77, 56) dès 1 079 ; le second jeton tourne entre le
   rappel de 2 ter et l'Appel de F2, et le corps fond jusqu'à 19 cellules (plusDeCoeur à 7 122).
5. **Décision 66** : faite. Carmin (L3) et Trois cœurs (L6) ne seront livrés que si J3-71 y montre la Poussée et le cran
   nécessaires.

## 6. Limites et coûts

- Run 48877706546 : **4,383 heures-cœur** d'occupation (plafond de la tâche : 6). Cumul du J3 : 31,91 heures-cœur sur 219.
- Au conteneur, non compté au plafond des runs : environ 1 heure-cœur **sous charge**. C'est une estimation tirée des
  durées des commandes × processus (prototypes, graines 1 à 10 et campagnes rejouées une à une, suite complète), pas une
  mesure.
- La branche `essais/contact-2026-12-11` n'est pas fusionnée ; la correction et P1 n'existent que là.
- Les lectures de diagnostic du § 5 (points 1, 2 et 4) viennent de sondes faites au conteneur, une graine à la fois, et
  non d'un run.

## Errata

- 12/12/2026, décision 76 (f) du J3 (tâche T6) : le bilan de T4 est sous tools/ depuis la tâche T5 (décision 74 e) ; il se
  relit par `node tools/bilan-t4.mjs` (et non plus `node docs/v2/j3/batteries/t4-2026-12-11/bilan-t4.mjs`, § 1.4). Le
  corps du rapport ne change pas.
