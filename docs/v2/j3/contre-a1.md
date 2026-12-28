# Contre-épreuve de la tâche A1 du J3 (A1-1)

**Tâche éprouvée.** Le lot A1 (§ 7.1, rang 7 bis ; reprise M4, M5, m2 ; décision 56) : l'arène des lieux de l'acte II
(`--lieu`, `--fermer`/`--ablation` et son bras muni apparié, `--critere` lu en chaîne) et les candidats de l'expert
`deplacerCoeur`, `retenue` et `regler {garde}`. Rapport de l'auteur : docs/v2/j3/lot-a1.md.

**Commits de la tâche**, dans l'ordre (`git log --oneline 25c29e9..1cdd6eb`) :
- b05b847 : essais seuls (tests/arene-acte2.test.mjs, tests/expert-acte2.test.mjs, tests/aides/couloir-sortie.mjs) ;
- 7ebdc92 : code (tools/arene-acte2.mjs neuf, tools/arene.mjs, tools/arene-ecran.mjs, src/jeu/automates/expert.js,
  src/logique/lieux/objectifs-acte2.js, src/logique/lieux/objectifs.js, src/logique/retenue.js) ;
- b4b7420 : fumée seule de tools/sondes/mutations-a1.mjs ; 4f687e1 : la sonde ;
- c7c444d : fumée seule de tools/sondes/couloir-a1.mjs ; e3ef1ad : la sonde ;
- 1cdd6eb : le rapport et les registres (taches.md, budget.md).

**Cadre.** Décision 87 du § 0.14 : « E1b → L1 → A1, puis I2 et la suite du § 7.1 » ; une tâche est contre-éprouvée avant
la suivante (partie 5 § 8.1). § 7.1 : « A1 se prouve par un test du parseur (`--lieu dedale`, `--fermer deplacerCoeur`,
`--critere 73c` lus et rendus dans l'en-tête JSONL, une option inconnue refusée) et par un essai de l'expert à Le dédale
qui pose au moins un `deplacerCoeur` sur 5 graines ».

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de A1.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-a1, à 1cdd6eb : la copie propre (npm test, verifier, registres, sondes) ;
- /tmp/contre-a1-avant : copie jetable, posée à b05b847 (ordre essai/code), à 25c29e9 (outil d'avant), puis à 1cdd6eb
  (mutations, une à la fois ; le fichier rendu après chaque passage, `git status` vide à la fin).

Les sondes de cette contre-épreuve restent au scratchpad de la session (décision 81 b) : `ca1/mut.mjs` (mes mutations),
`ca1/rivale.mjs` (ablation d'une notion dont une rivale se sert), `ca1/compte.mjs` (taille de la liste des candidats),
`ca1/empreinte.mjs` (l'évaluation ne touche ni l'empreinte ni l'instantané).

**Pièces lues** : le cahier du J3, § 0.14 à § 0.9 (décisions 58 à 87), décision 56 et la table des reprises (M4, M5, m2),
§ 2.1 (Arène), J3-58, J3-73, partie 4 § 2.6 (Expert), § 7.1 (rang 7 bis, et le paragraphe « A1 et A2 ») ; lot-a1.md ;
taches.md ; dette.md (J2-32) ; les diffs de 25c29e9..1cdd6eb, ligne à ligne.

Toutes les durées sont prises **sous charge** : 4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds à la fois.

**Verdict : non tenu (renvoyé).** Les critères portés par le lot se reproduisent : parseur, en-tête, refus, bras
appariés, candidats, essai des 5 graines sur la scène de substitution (Le dédale n'existe pas avant L2). La suite donne
1 824 essais et seuls les six de la dette échouent. Les 16 mutations de l'auteur sont prises, et mes mutations de signe,
d'ordre et d'oubli d'état aussi. Mais **deux défauts majeurs** restent :
- **D1** : le parseur neuf de `tools/arene.mjs` refuse `--lieu duel` et `--lieu campagne`. Les critères J2-03 et J2-53 ne
  se rejouent plus par leur commande (code 2), alors qu'à 25c29e9 ils se jouaient. Aucun essai ne le voit.
- **D2** : l'ablation d'une notion dont une rivale se sert (bras privé « fermé au joueur seul », `creerExpertFerme`,
  Choix A1-6) n'a aucun essai. Mes mutations C5 et C6 survivent à 10 essais sur 10. Pour une notion absente de la table
  `COMMANDES_NOTION` (troc, pacte, citerne, sphincter…), le bras privé serait le bras muni, sans refus.

Deux mineurs : m1 (le ΔA de la Retenue sous `sain` sans essai, C8 survit) et m2 (l'essai « à Le dédale » ne se joue pas
avant L2 : l'écart E1 est juste, mais le critère du § 7.1 reste à rejouer en L2).

## 1. Suite, vérificateur, registres, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `time nice -n 19 npm test` à 1cdd6eb | 1 824 essais : 1 818 passent, 6 échouent, 0 annulé, 0 sauté ; 13 min 7 s réel (786,9 s), sous charge (mes sondes tournaient à côté). Les six échecs sont la dette nommée : n° 395 (coupe de tronc contournée), 396 (vraie boucle), 505 (exploration clairsemée), 507 et 508 (famine du tiers lointain, graines 1 à 5 et 1 à 20), 1727 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 | tenu |
| Compte | même sortie | 1 824 = 1 812 (contre-l1-b.md) + 5 (arene-acte2) + 5 (expert-acte2) + 2 fumées (outils-diagnostic). L'auteur avait lancé sa suite à 4f687e1 ; la mienne est à la tête, fumée de couloir-a1 comprise | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 200 fichiers, syntaxe correcte » ; code 0 | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre` | ok, 114 critères : 7 passe, 98 à faire, 9 en cours | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches` à 1cdd6eb | ok, aucune violation ; attentes : P0-2, et A1-1 (« aucune contre-épreuve inscrite »), que lève la ligne de cette contre-épreuve | tenu |
| CI de 1cdd6eb | `gh api repos/…/actions/runs?head_sha=…`, puis `…/runs/<id>/jobs` et `…/jobs/<id>/logs` | runs 49004573847 et 49004579140 : 1 824 essais, 6 échecs, ceux de la dette (§ 1.1) | tenu |
| Essais retirés ou affaiblis | `git diff 25c29e9 1cdd6eb --numstat -- tests/` ; `… \| grep -c '^-[^-]'` | 4 fichiers d'essais, 331 lignes ajoutées, 0 ôtée. Aucun essai changé, sauté ni renommé | tenu |
| Données de lieu | `git diff --stat 25c29e9 1cdd6eb` | aucun fichier `src/logique/lieux/*.json` touché | tenu |
| Règle du jeu | lecture du diff | aucune règle du tic ne change : `prevoirColonie` et `estimerActeII` ne sont lues que par l'expert ; le commentaire de 7ebdc92 et lot-a1.md § 4 le disent. Mesure : `ca1/empreinte.mjs`, l'évaluation de l'expert (Retenue sous `stock` et `sain`, `deplacerCoeur` sous `sortie`) laisse l'empreinte du monde et l'instantané égaux | tenu |
| Lecture de l'état logique par l'écran | lecture du diff de tools/arene-ecran.mjs | l'automate à l'écran de l'acte II est refusé (`verifierLieuEcran`), sans rien lire du monde ; aucun fichier de src/interface/ touché | tenu |

### 1.1 CI

`gh api "repos/…/actions/runs?head_sha=<1cdd6eb>"` donne deux runs « Vérification » sur j3 :
49004573847 (push) et 49004579140 (pull_request), conclusion « failure ». Leurs jobs « verifier », 150729002655 et
150729020088, lus par `gh api repos/…/actions/jobs/<id>/logs` et recomptés : dans chacun, « # tests 1824 », « # pass
1818 », « # fail 6 », 0 annulé, 0 sauté. Les six « not ok » sont les n° 395, 396, 505, 507, 508 et 1727, ceux de la dette
et ceux de ma suite locale. Le vérificateur y écrit les trois mêmes lignes qu'au conteneur (« 200 fichiers, syntaxe
correcte »). L'échec du job vient de ces six essais (« Process completed with exit code 1 »). **Tenu** : seuls les six de
la dette échouent, en CI comme au conteneur.

## 2. Ordre des essais et du code

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Les essais seuls | `git show --stat b05b847` | trois fichiers de tests/, rien d'autre | tenu |
| Vus en échec sans le code | copie à b05b847, `nice -n 19 node --test tests/arene-acte2.test.mjs tests/expert-acte2.test.mjs` | 2 sur 2 en échec : « Cannot find module '…/tools/arene-acte2.mjs' » | tenu |
| Vus en échec avec le seul module neuf | même copie, `tools/arene-acte2.mjs` de 7ebdc92 posé seul | 2 sur 2 en échec : « does not provide an export named 'entete' » (tools/arene.mjs) et « … 'prevoirColonie' » (src/logique/retenue.js) : les messages de lot-a1.md § 1 | tenu |
| Le code ne touche pas aux essais | `git show --stat 7ebdc92` | 7 fichiers, aucun sous tests/ | tenu |
| Fumées avant leurs sondes | `git show --stat b4b7420 c7c444d 4f687e1 e3ef1ad` | b4b7420 et c7c444d ne changent que tests/outils-diagnostic.test.mjs ; 4f687e1 et e3ef1ad n'ajoutent que la sonde | tenu |

## 3. Critères portés

| Critère (§ 7.1, rang 7 bis) | Commande | Constat | Verdict |
|---|---|---|---|
| `--lieu` pour les six lieux, refus propre d'un lieu non livré | `node tools/arene.mjs --lieu dedale --automate novice --fermer deplacerCoeur --critere 73c --graines 1-1` ; `node tools/arene-ecran.mjs --lieu dedale --critere 36c` ; `node tools/arene.mjs --lieu carmin --ablation retenue --critere 58 --sortie <f>` | code 2, une ligne sans pile : « arène : le lieu « dedale » n'est pas encore livré : ses données (src/logique/lieux/dedale.json) viennent du lot L2 » (même message par l'écran) ; Carmin : « … viennent du lot L3 », et le fichier de sortie n'est pas créé. Essai A1 (2) : les six lieux, les deux outils | tenu |
| Option inconnue refusée | `node tools/arene.mjs --lieu dedale --bidule` ; `node tools/arene-ecran.mjs --lieu etau --bidule 1` | code 2, « arène : option inconnue --bidule » ; « arene-ecran : option inconnue --bidule » | tenu |
| `--fermer` (alias `--ablation`) avec son bras muni apparié | essai A1 (3) ; `nice -n 19 node tools/sondes/couloir-a1.mjs --json` | lignes par paires, privé puis muni, sur la même graine ; au bras privé la notion est ôtée du lieu et aucun `deplacerCoeur` n'est posé. Chemin d'une notion dont une rivale se sert : D2 | tenu pour le lieu sans rivale ; D2 |
| `--critere` lu en chaîne | essai A1 (1) ; `node tools/arene.mjs --critere 73c` | « 73c » garde sa chaîne dans l'en-tête ; sans lieu de l'acte II : code 2, « critère 73c : il se joue sur un lieu de l'acte II » ; `--critere 1` reste le nombre 1 | tenu |
| Test du parseur (`--lieu dedale`, `--fermer deplacerCoeur`, `--critere 73c` dans l'en-tête JSONL) | essais A1 (1), arène et écran | 5 sur 5 dans arene-acte2 (dans la suite) | tenu |
| Candidats `deplacerCoeur`, `retenue`, `regler {garde}` | essais A1 (1) à (4) de expert-acte2 | 5 sur 5 (dans la suite) ; les valeurs de lot-a1.md § 1.2 (ΔA 1, prix 42, V 958 ; 6/21 et 12 ; 5/21 et 10 ; 0 ; 8/21 et 16) sont les assertions de l'essai | tenu |
| Essai de l'expert qui pose au moins un `deplacerCoeur` sur 5 graines | essai A1 (5) ; `nice -n 19 node tools/sondes/couloir-a1.mjs --json` (9,2 s réel) | sur la scène de la sortie de L1 : bras munis, 5 victoires sur 5 pour l'expert (tics 730, 760, 730, 790, 790) et pour le novice (730, 760, 730, 730, 790), 3 `deplacerCoeur` et 20 ou 21 pas par partie, cœur fini en (73, 52) ; bras privés : 0 victoire, 0 `deplacerCoeur`, avancement 0 ou 0,047. Ce sont les chiffres de lot-a1.md § 3, à l'unité près. « À Le dédale » : non jouable avant L2 (m2) | tenu sur la scène ; Le dédale non vérifiable |
| Rapport, registres, sondes avec leur fumée | 1cdd6eb ; verif-j3 | lot-a1.md, une ligne A1-1 à taches.md, une ligne A1 à budget.md (0 heure-cœur au plafond, aucun run) ; les deux sondes ont leur fumée vue en échec avant elles | tenu |

## 4. Mutations

### 4.1 Celles de l'auteur

`nice -n 19 node tools/sondes/mutations-a1.mjs /tmp/contre-a1-avant --json`, lancé depuis la copie propre, sur la copie
jetable à 1cdd6eb (1 min 24 s réel, sous charge) : **16 sur 16 prises**. A1a, A1b, A1d, A1e, A1f, A1g : 1 échec sur 5 ;
A1c, A1h, A1i : 2 sur 5 (arene-acte2) ; X1a : 2 sur 5 ; X1b à X1g : 1 sur 5 (expert-acte2). Ce sont les comptes de
lot-a1.md § 2.

### 4.2 Les miennes

`nice -n 19 node ca1/mut.mjs /tmp/contre-a1-avant`, une à la fois, sur les deux fichiers d'essais du lot (10 essais) :

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| C1 | signe | `gainSortie` rend av(L du cœur) − av(L prévu) | prise, 3 sur 10 (A1 (3), A1 (1) de l'expert, A1 (5)) |
| C2 | ordre | sous `--fermer`, le bras muni joué avant le privé | prise, 1 sur 10 (A1 (3)) |
| C3 | ordre | cibles de `deplacerCoeur` rangées à l'envers au lieu de triées | prise, 1 sur 10 (A1 (1) de l'expert) |
| C4 | oubli d'état | le déplacement en cours du cœur ignoré | prise, 1 sur 10 |
| C5 | oubli | `creerExpertFerme` ne filtre plus les commandes de la notion | **survit**, 0 sur 10 (D2) |
| C6 | oubli | la notion ôtée du lieu même quand une rivale s'en sert | **survit**, 0 sur 10 (D2) |
| C7 | signe | ΔA de la Retenue sous `stock` inversé (tenu − neuf) | prise, 1 sur 10 |
| C8 | oubli | ΔA de la Retenue ignoré sous `sain` | **survit**, 0 sur 10 (m1) |
| C9 | oubli d'état | une colonie non révélée candidate à la Retenue | prise, 1 sur 10 |

Le cahier ne nomme aucune mutation pour A1 (§ 7.1 nomme les deux essais) ; les sept mutations nommées par les en-têtes
des essais sont dans la sonde de l'auteur et prises.

## 5. Défauts

### D1 (majeur) : J2-03 et J2-53 ne se rejouent plus par l'arène

**Constat.** `lireOptions` de tools/arene.mjs (7ebdc92) n'admet pour `--lieu` que les dix lieux de la campagne et
« reference » (`LIEUX_J2_HORS_CAMPAGNE = ['reference']`). Or tools/arene-j2-suite.mjs joue deux critères du J2 sur des
places hors de cette liste : `'J2-03': { lieux: ['duel'], … }` (l. 697) et `'J2-53': { lieux: ['campagne'], … }` (l. 706).
La commande de J2-53 est écrite à docs/v2/j2/controle-final-2.md l. 134 : `node tools/arene.mjs --critere J2-53 --lieu
campagne --variante symbiote|predateur --graines 1-20`.

**Reproduction** (copie jetable) :
- à 25c29e9, `nice -n 19 node tools/arene.mjs --critere J2-03 --lieu duel --variante permutee --graines 1-1 --duree 30`
  joue la partie : « {"resume":{"critere":"J2-03","lieu":"duel",…,"parties":1,"victoires":1,…}} », code 0. De même
  `--critere J2-53 --lieu campagne --variante symbiote` : « "parties":1 », code 0 ;
- à 1cdd6eb, les deux commandes sortent avec le code 2 : « arène : lieu « duel » inconnu (eveil, detour, contact, lampe,
  carmin, merdesel, fievre, troiscoeurs, dedale, etau, reference) », et de même pour « campagne ».

lot-a1.md § 1.1 dit que `--lieu` accepte « les lieux de la campagne et `reference`, que les critères J2-16, J2-17, J2-27
et J2-34 emploient déjà » : la liste oublie deux places de la suite du J2. Aucun essai ne joue ces deux commandes, et la
suite reste à 6 échecs. La non-régression du J2 passe par J3-112 ; le lot K1 (lot-k1.md l. 256) écarte J2-03 des plans
de batteries du J3, pas de l'arène.

**Attendu.** `--lieu` admet toutes les places de `CRITERES_SUITE` et des critères de tools/arene-j2.mjs (au moins
`duel` et `campagne`), de préférence lues de ces tables plutôt que recopiées ; un essai d'abord, vu en échec à 1cdd6eb,
qui passe `lireOptions` sur chaque place de ces tables.

### D2 (majeur) : l'ablation d'une notion dont une rivale se sert n'a aucun essai

**Constat.** Choix A1-6 : si une rivale du lieu se sert de la notion, `fermerNotion` la laisse au lieu (`auJoueur`) et
l'automate du bras privé est `creerExpertFerme`, qui filtre les candidats par `interdite` (table `COMMANDES_NOTION`,
tools/arene-acte2.mjs). C'est le bras privé que J3-58 lira à Carmin, Mer de sel ou L'étau si leurs rivales emploient la
notion. Aucun essai ne pose de rivale (`grep -rln "fermerNotion\|creerExpertFerme\|auJoueur" tests/` : rien) : les
mutations C5 (le filtre ôté) et C6 (la notion toujours ôtée du lieu) survivent aux 10 essais du lot, et la sonde de
l'auteur n'en a pas.

**Ce que j'ai mesuré** (`ca1/rivale.mjs`, contact.json passé à l'acte II, `deplacerCoeur` ouvert au joueur et à la
rivale Azur, objectif `sortie` de rayon 12 autour du départ, graines 1 et 2, durée 1 500) :
- au code de 1cdd6eb, le chemin marche : `auJoueur true` ; expert, bras privé 0 `deplacerCoeur` et 0 pas (graines 1 et
  2), bras muni 1 `deplacerCoeur` (9 pas, gagné ; 1 pas). Le novice de même : privé 0, muni 1 ;
- sous C5, le bras privé de l'expert pose 1 `deplacerCoeur` et gagne la graine 1, comme le muni : la scène prend la
  mutation, aucun essai du dépôt ne la prend.

**Latent.** `interdite` ne connaît que appel, poussee, coupe, morsure, traiter, rendre, deplacerCoeur, retenue et les
trois réglages. Pour toute autre notion fermée au joueur seul (troc, pacte, citerne, sphincter, relais, soin…), le
filtre ne retire rien : le bras privé jouerait comme le muni, sans refus ni trace. Sans effet à 1cdd6eb (l'expert n'a
pas encore ces candidats : A2, E5), mais silencieux le jour où ils arrivent.

**Attendu.** Un essai d'abord : une scène à une rivale qui se sert de la notion ; au bras privé, la notion reste au lieu,
le joueur ne la joue jamais (aucune commande), la rivale la garde ; il échoue sous C5 et sous C6. Et un refus
(RefusArene) pour une notion fermée au joueur seul que `COMMANDES_NOTION` ne couvre pas, avec son essai.

### m1 (mineur) : le ΔA de la Retenue sous `sain` n'a pas d'essai

`estimerActeII` valorise la Retenue sous `stock` et sous `sain` (lot-a1.md, Choix A1-4). L'essai A1 (3) ne joue que
`stock` ; C8 (la branche `sain` ôtée) survit, 0 sur 10. Attendu : un cas `sain` dans A1 (3), demande et stock posés, ΔA
comparé à min(1 ; (tic + 60·H)/a)·min(1 ; S/q).

### m2 (mineur) : l'essai « à Le dédale » reste à jouer

§ 7.1 demande « un essai de l'expert à Le dédale qui pose au moins un `deplacerCoeur` sur 5 graines ». Le dédale vient
de L2, qui dépend de A1 (§ 7.1, rang 15) : l'essai ne peut pas se jouer à A1. La scène de substitution (écart E1) est
honnête et je reproduis ses chiffres ; mais elle ne dit rien du dédale (le novice muni gagne aussi, E2). Attendu : L2
rejoue l'essai A1 (5) sur dedale.json, et la ligne de la tâche le dit.

## 6. Points vérifiés sans défaut

- **Troncature des candidats.** La Retenue (code 14) vient en fin de liste, coupée à 64 candidats. `ca1/compte.mjs`
  (3 000 tics, graine 1) : au plus 5 candidats sur la scène du couloir, 25 sur contact.json passé à l'acte II avec
  `deplacerCoeur`, `retenue` et `garde`, 17 à La lampe ; jamais 64. Pas de défaut aujourd'hui.
- **Refus avant écriture.** `--sortie` n'est pas créé pour un lieu non livré (vérifié en ligne de commande, et par
  l'essai A1 (2)).
- **Acte I inchangé.** `deplacerCoeur` et `retenue` ne sont candidats que notion ouverte (essai A1 (2) ; mutation C9) ;
  le réglage bloqué de la Garde reprend la forme de `cranBloque` sans changer le cran (essai A1 (4), dont « le cran reste
  candidat »).

## 7. Au directeur

1. D1 et D2 renvoient la tâche : essais d'abord, puis le code, puis une seconde contre-épreuve avant I2.
2. La dette J2-32 à l'échéance « A1 » (dette.md l. 120 à 122 : décisions 66, 68 h, 72 ; 74 e ; 76 g) n'est pas soldée
   et ne peut pas l'être par les candidats de l'acte II (lot-a1.md E4). Elle attend une décision qui la redate (l'auteur
   propose L8). Ce n'est pas un défaut du lot, mais l'échéance est passée.
3. Les Choix A1-1 à A1-8 de l'auteur restent ouverts ; D2 touche A1-6.
