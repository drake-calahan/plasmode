# Lot L3 du J3, tâche 4 : Carmin, politique écran (`LU`, J3-81 ; décision 144 d)

Politique écran de Carmin (cahier du J3, partie 4 § 3.1, Lieu 5 et § 8.1, tâche 4 : « politique écran et `LU` » ;
J3-81 ; J3-90 et J3-100 de la partie 5 ; § 0.31, décision 144 b et d). Base : `j3` = 8b6bb34 (la seconde contre-épreuve
de L3-3). Les données et les règles du lieu ne changent pas (`node tools/verifier-recalages.mjs` : « 1 lieu livré, 0 clé
changée, toutes inscrites »). Toutes les durées sont **sous charge** (4 cœurs partagés avec la file du J4, `nice -n 19`,
deux processus lourds au plus).

**En bref.**
- La politique écran de Carmin joue le lieu par l'écran seul : le Scripté du lieu (`politique-carmin.js`), nourri d'une
  vue rebâtie de la seule sortie d'`observer()` (`vue-observee.js`), puis ses décisions jouées par gestes à travers
  `controle.js`. Sur `observer()` seul, elle décide comme le Scripté à chaque tic de décision des graines 1 à 10
  (490 décisions, 0 écart).
- Le Scripté déclare `LU` et `COMMANDES_CARMIN`. J3-81 (a) et (b) ont leur ligne de Carmin, mesurée avant sa livraison.
- `POLITIQUES_ECRAN_ACTE2.carmin` est dans `tools/verifier-ecran.mjs`. Carmin n'est **pas livré** au sens du § 5
  (J3-64 : 0 victoire sur 10 ; J3-70 : complet 0 sur 19 ; J3-71 tient à la lettre, nécessité non montrée ; lot-l3-3.md)
  : il n'a **pas** de ligne « Livraisons », et `npm run verifier-ecran` l'écrit « pas encore livré (lot L3) ».
- La décision 144 (d) est faite, l'essai d'abord : la campagne passe de La lampe à Carmin (rang 4) dès qu'il est livré à
  l'écran, puis s'arrête sur la carte « À suivre » ; aucun rang ne saute un lieu non livré ; Le dédale reste jouable
  seul, sans carte « À suivre ». Carmin n'étant pas livré, la carte « Fin de l'acte I » garde [Rejouer l'acte] seul.
- Joués par gestes (Carmin posé livré), les graines 1 à 10 sont toutes perdues, comme le Scripté seul les perd ; aucune
  ne tient les seuils du § 10.D, à cause de 65 Remplacer décidés quand un jeton est libre, qu'aucun geste ne porte (D1).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 8b6bb34)

| Commit | Contenu |
|---|---|
| 5b6a0fe | essais d'abord, vus en échec (10 échecs sur 16 essais du motif, § 1.6) ; commis seuls (6 fichiers de tests/, 331 lignes ajoutées) |
| 1c84458 | code : `LU`, `COMMANDES_CARMIN`, Carmin dans `LIEUX_ECRAN_ACTE2`, vue observée (champs 24, 38, 41, `noterRetenue`), `POLITIQUES_ECRAN_ACTE2.carmin`, `manquesTypes`, décision 144 (d) (page.js, ecran-j2.js, `A_SUIVRE`), sondes `carmin-ecran-l34.mjs` et `mutations-l34.mjs` |
| 2f3cadb | ce rapport, registres (criteres.json et .md, taches.md, budget.md) |
| e0cec3c | correction : motif M7 de `tools/sondes/mutations-i5d.mjs` suivi (E5) ; ancienne forme citée |
| (registres) | ce rapport et taches.md après la correction |
| (suite) | § 9 de ce rapport : la suite complète sur le commit des registres |

### 1.2 La politique écran (partie 4 § 8.1 ; partie 5 § 5.3 ; J3-100)

- `creerPolitiqueEcran('carmin', options)` (`src/interface/automates/politiques-ecran.js`) enveloppe le Scripté de Carmin
  sur la vue observée, comme pour Le dédale. Ses options sont celles du Scripté (`parade`, `jardinier`, `sansCiterne`,
  `cran`…) ; `tools/automates/scriptes.mjs` ôte `envelopper` avant de les passer au Scripté (il refusait l'option).
- La Retenue n'a pas de cran lisible à l'écran tant qu'aucune feuille de gisement n'est ouverte. La politique note donc
  chaque Retenue qu'elle décide : `decider` appelle `vo.noterRetenue(gisement, cran)` pour chaque sortie `retenue`.
- `tools/verifier-ecran.mjs` : `POLITIQUES_ECRAN_ACTE2.carmin = () => { const p = creerPolitiqueEcran('carmin'); return (o,
  sortie) => p.decider(o, sortie); }`. `verifierLieux` ne le joue que s'il est livré (`lieuLivre`). `partieEcranActe2`
  rend en plus `manquesTypes` (les manquées par type), que la sonde publie.

### 1.3 `LU` et `COMMANDES_CARMIN` (J3-81 b ; J3-90)

`export const LU` en tête de `politique-carmin.js` : champs 1 `entete` (EN_TIC, EN_W, EN_H), 3 `proprio`, 7 `gisements`,
8 `taches`, 9 `epingles`, 10 `jetons` (JE_LIBRES, JE_X, JE_Y), 15 `structures`, 24 `intentionsAutres` (IA_ORG, IA_GENRE,
IA_X, IA_Y, IA_T_EFFET), 26 `observateur` (AN_GENRE, AN_CIBLE), 30 `pioche` (PI_ETAT), 38 `retenue` (RE_CRAN), 41
`sitesOrgane` (SG_PISTE, SG_X, SG_Y, SG_VOCATION, SG_ETAT, SG_CARTES). `COMMANDES_CARMIN` : appeler, remplacer, retenue,
vouer, pousser, mordre, rendre, regler, pioche. L'essai « L3-4 (J3-81 b) » relit dans la source du Scripté chaque
`{ type: '…' }` émis et les compare à `COMMANDES_CARMIN`.

### 1.4 La vue observée (champs 24, 38, 41)

`src/interface/automates/vue-observee.js` rebâtit d'`observer()` seul trois champs de plus, que Carmin lit :
- 41 (sites et organes) : une ligne par site de `o.acte2.sites`, à son rang ; les lignes vides ont la piste −1 ;
- 38 (Retenue) : le cran de la feuille de gisement ouverte (`o.acte2.feuille`, genre `gisement`) ; sinon le dernier cran
  vu ou noté pour ce gisement ; sinon −1 (choix, D2) ;
- 24 (intentions des autres) : une ligne par épingle des rivales (`o.rivales[].epingles`), genre
  `GENRES_INTENTION[nom] ?? 0`. `observer()` réduit les codes d'Appel 1 à 3 à « appel » : un Appel garde le genre 0.
  Le Scripté de Carmin ne lit que le genre du raid ; l'essai « vue observée 24 » écrit cette perte.

### 1.5 Décision 144 (d)

Texte (cahier § 0.31) : « Dès que Carmin est livré, la campagne passe de La lampe à Carmin (rang 4), puis s'arrête sur la
carte « à suivre » tant que La fièvre manque ; aucun rang ne saute un lieu non livré. Le Dédale reste jouable seul
(?lieu=dedale). »
- `src/jeu/page.js` : `creerSeance` prend l'option `livres` (les lieux de l'acte II livrés à l'écran ;
  `LIEUX_ECRAN_ACTE_II` par défaut, `TypeError` si ce n'est pas une liste). `suivantLivre(r)` : le lieu du rang r est
  livré et ses données sont chargées.
  - Carte « Fin de l'acte I » : [Continuer] et [Rejouer l'acte] si le rang 4 (Carmin) est livré, sinon [Rejouer l'acte]
    seul. `continuer()` depuis cette carte ouvre le titre du rang 4, graine du lieu, bloc de l'acte II.
  - Carte d'un lieu : `suite` = rang de l'acte I ou rang suivant livré ; `aSuivre` = victoire, pas de suite, et le lieu
    n'est pas joué seul. Le dédale joué seul (`?lieu=dedale`) n'a pas de carte « À suivre ».
- `src/interface/ecran-j2.js` : la carte de fin d'un lieu ajoute `A_SUIVRE` (« À suivre », `textes/acte2.js`) quand
  `aSuivre` ; la carte « Fin de l'acte I » montre [Continuer] quand la séance l'offre.
- `principal.js` ne change pas : il passe déjà `continuer` à la séance et charge `LIEUX_ECRAN_ACTE_II`.
- Carmin n'est pas ajouté à `LIEUX_ECRAN_ACTE_II` (il n'est pas livré) : la campagne réelle s'arrête toujours à La lampe.

### 1.6 Essais vus en échec (code de 8b6bb34, essais de 5b6a0fe)

`nice -n 19 node --test --test-name-pattern="Carmin|L3-4|livré ou non|144|l34"` sur les six fichiers touchés : 16 essais,
6 passent (des essais plus anciens dont le nom porte « Carmin »), 10 échouent : L3-4 (J3-81 b), J3-90 Carmin, vue observée
41/38 et 24, J3-81 (a) « livré ou non » (« LIEUX_ECRAN_ACTE2 : dedale »), J3-100 (L3-4), 144 (d) page et écran, fumées
des deux sondes (absentes). Sur 1c84458 : 19 essais du même motif, 19 passent.

## 2. Les critères

| Critère | Ligne de Carmin | État au registre |
|---|---|---|
| J3-81 (a) | politique-carmin.js, vue-observee.js et politiques-ecran.js n'importent rien de src/logique ni de src/jeu (essai « livré ou non ») | en cours (inchangé) |
| J3-81 (b) | `LU` de Carmin, champs dans la trame, colonnes exportées, grandeur affichée ; `COMMANDES_CARMIN` | en cours (inchangé) |
| J3-90 | graine 1 : chaque clé lue est dans `LU`, chaque champ de `LU` est lu ; ombre : 38 décisions, 0 écart ; graines 1 à 10 : 490, 0 écart | en cours (inchangé) |
| J3-100 | non livré, pas joué ; posé livré, graine 1 (essai, 650 tics) : Retenue soumise et jouée, 0 directe, 0 refus notion | en cours (inchangé) |
| J3-99 | décision 144 (d), § 1.5 | en cours (inchangé) |

Aucun état ne change : Carmin n'est pas livré, et les autres lieux ont encore leur ligne à faire.

## 3. La politique écran sur les graines 1 à 10 (sonde)

`nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 1-5 --json` puis `--graines 6-10`, deux passes en même
temps (112,3 s et 116,1 s de calcul). La sonde pose Carmin livré, joue la politique écran par gestes, puis l'ombre (la
politique sur `observer()` contre le Scripté sur la trame, à chaque tic de décision). La graine 1 rejouée sur `j3` à
1c84458 donne la même ligne, aux durées près (21,8 s réel).

| Graine | Écran : issue | Avancement | Appeler soumis / joués | Retenue | Manquées | Refus autres | Ombre : décisions, écarts |
|---|---|---|---|---|---|---|---|
| 1 | perdu, plusDeCellule, tic 6 062 | 0,518 | 8 / 6 | 1 / 1 | remplacer 7 | 0 | 38, 0 |
| 2 | perdu, stockInsuffisant, 7 200 | 0,878 | 11 / 6 | 2 / 2 | remplacer 5, appeler 1 | 1 | 30, 0 |
| 3 | perdu, stockInsuffisant, 7 200 | 0,187 | 20 / 16 | 2 / 2 | remplacer 3, rendre 1 | 1 | 21, 0 |
| 4 | perdu, stockInsuffisant, 7 200 | 0,882 | 22 / 19 | 2 / 2 | remplacer 3 | 0 | 85, 0 |
| 5 | perdu, stockInsuffisant, 7 200 | 0,772 | 7 / 5 | 1 / 1 | remplacer 2 | 0 | 100, 0 |
| 6 | perdu, stockInsuffisant, 7 200 | 0,528 | 14 / 12 | 1 / 1 | remplacer 26, appeler 1 | 0 | 54, 0 |
| 7 | perdu, stockInsuffisant, 7 200 | 0,871 | 11 / 7 | 2 / 2 | remplacer 4 | 1 | 31, 0 |
| 8 | perdu, stockInsuffisant, 7 200 | 0,864 | 11 / 5 | 2 / 2 | remplacer 6, appeler 1 | 1 | 50, 0 |
| 9 | perdu, stockInsuffisant, 7 200 | 0,878 | 18 / 14 | 2 / 2 | remplacer 4 | 1 | 28, 0 |
| 10 | perdu, stockInsuffisant, 7 200 | 0,885 | 12 / 7 | 2 / 2 | remplacer 5 | 0 | 53, 0 |

Sur les 10 : 0 gagnée (le Scripté seul perd aussi les 10, stockInsuffisant au tic 7 200) ; 0 commande directe ; 0 refus
« notion fermée » ; Retenue soumise et jouée 17 fois sur 17 ; regler, remplacer, vouer, pioche et rendre soumis autant que
joués ; manquées : remplacer 65, appeler 3, rendre 1 ; Appeler soumis plus que joués à chaque graine ; 0 graine sur 10 ne
tient les seuils. Ni pousser ni mordre ne sont soumis sur ces graines.

Les Remplacer manqués : le Scripté décide `remplacer` quand un jeton est libre (son étape d'Appel d'étendue, lot-l3-2.md).
Dans `controle.js`, un geste sur une épingle fait un Appel tant qu'un jeton est libre ; la question « Remplacer quelle
épingle ? » ne paraît que sans jeton libre. Aucun geste ne porte donc un Remplacer décidé jeton libre (D1).

## 4. Mutations (copie jetable, une à la fois)

`nice -n 19 node tools/sondes/mutations-l34.mjs /home/user/wt-l34 --json`. La copie est un `git worktree add --detach` de
1c84458, ôtée après. Résultat : 17 sur 17 prises, code 0, ≈ 103 s réel.

| Id | Mutation | Échecs / essais |
|---|---|---|
| L1 | `LU` de Carmin sans les sites (champ 41) | 2/3 |
| L2 | `LU` : la pioche au champ 31 | 2/3 |
| C1 | `COMMANDES_CARMIN` sans la Morsure | 1/1 |
| E1 | Carmin ôté de `LIEUX_ECRAN_ACTE2` | 1/2 |
| V1 | vue observée sans les sites | 1/2 |
| V2 | vue observée : le cran de la feuille ignoré | 1/2 |
| V3 | `noterRetenue` sans effet | 1/2 |
| V4 | vue observée : le genre des épingles des rivales perdu | 1/2 |
| N1 | la politique écran ne note plus les Retenues décidées | 1/1 |
| P1 | la politique écran de Carmin ôtée de `POLITIQUES_ECRAN_ACTE2` | 1/1 |
| G1 | le geste de la Retenue ôté de `jouerJ2` | 1/1 |
| F1 | `politique-carmin.js` importe la logique | 1/1 |
| S1 | [Continuer] après La lampe sans Carmin livré | 1/1 |
| S2 | [Continuer] après La lampe dès qu'un lieu de l'acte II est livré (un rang sauté) | 1/1 |
| S3 | la carte « à suivre » ôtée | 1/1 |
| S4 | la carte « à suivre » sur Le dédale joué seul | 1/1 |
| A1 | [Continuer] jamais montré sur la carte « Fin de l'acte I » | 1/1 |

## 5. Écarts

- **E1 — « tant que La fièvre manque ».** Au rang 5 de la campagne est Mer de sel, pas La fièvre (rang 6). J'ai écrit la
  règle comme « la campagne s'arrête au premier rang dont le lieu n'est pas livré à l'écran », ce qui tient aussi « aucun
  rang ne saute un lieu non livré » (D3).
- **E2 — Ligne mesurée avant la livraison.** J3-81 et J3-100 demandent la ligne d'un lieu livré. Carmin ne l'est pas ;
  l'essai J3-100 le pose livré (`livre: () => true`), la sonde aussi. La ligne « Livraisons » n'est pas écrite.
- **E3 — L'étape d'ambition est sautée** (pas de commande, lot-l3-2.md) ; Front commun (champ 39) et ambitions (42) ne
  sont pas lus, donc pas dans `LU`.
- **E4 — Graines 1 à 10 seulement.** La graine 26 plante dans la logique (lot-l3-3.md D1) ; je n'ai pas sondé au-delà.
- **E5 — Un motif d'une autre sonde perdu par mon code.** 1c84458 écrit `if (ecranII(c.rang)) {` dans `bloc()` de
  page.js ; la mutation M7 de `tools/sondes/mutations-i5d.mjs` (lot I5-dédale) cherchait `if (acteIIEcran(c.rang)) {`.
  Mes essais ciblés ne l'ont pas vu ; la suite complète à 2f3cadb, si : n° 1076 (123 d, « M7 (motifs 0, compile false) »)
  et n° 1518 (fumée de mutations-i5d) échouent. e0cec3c suit le motif et cite l'ancienne forme en commentaire, comme
  L2-5 l'a fait pour M10 et M11 ; M7 reste prise (`nice -n 19 node tools/sondes/mutations-i5d.mjs <copie>
  --seules=M6,M7,M12` : 3 sur 3, 14,3 s réel). Les deux essais passent ensuite (2 sur 2).

## 6. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, deux processus lourds au plus, sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Essais d'abord sur le code d'avant | 10 échecs sur 16 | `nice -n 19 node --test --test-name-pattern="Carmin\|L3-4\|livré ou non\|144\|l34"` (6 fichiers, § 1.6) |
| Les mêmes sur le code | 19 sur 19 | idem, à 1c84458 |
| Ombre, graines 1 à 10 | 490 décisions, 0 écart | `nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 1-5 --json` (et 6-10) |
| Ombre, option cran 2, graine 1 | 15 décisions, 1 écart, le premier au tic 659 (la politique écran ajoute `{ retenue, gisement 7, cran 2 }` aux deux Appels du Scripté) | `nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 1-1 --options '{"cran":2}' --json` (23,3 s réel) ; le détail du tic par un script jetable |
| Écran par gestes, graines 1 à 10 | 0 gagnée, 0 directe, 0 refus notion, Retenue 17/17, manquées remplacer 65, appeler 3, rendre 1 | idem (112,3 s + 116,1 s de calcul) |
| Graine 1 rejouée à 1c84458 | ligne identique aux durées près | `nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 1-1 --json` (21,8 s réel) |
| `npm run verifier-ecran` | code 0 ; Carmin « pas encore livré (lot L3) » ; Le dédale gagné au tic 5 760, 7 235 ms | `nice -n 19 npm run verifier-ecran` |
| Registre des recalages | 1 lieu livré, 0 clé changée | `node tools/verifier-recalages.mjs` |
| Mutations | 17 sur 17 prises, ≈ 103 s | `nice -n 19 node tools/sondes/mutations-l34.mjs <copie> --json` |
| Registres | `--taches` ok (L3-4 : « aucune contre-épreuve inscrite », attente) ; `--registre` ok, 114 critères | `node tools/verif-j3.mjs --taches`, `--registre` |

Heures-cœur : aucune poussée vers `essais/**` ni `batteries/**`, 0 run, 0 heure-cœur au plafond (budget.md, ligne « L3
(tâche 4) », projection écrite avant toute poussée).

## 7. Au directeur

- **D1 — Un Remplacer décidé quand un jeton est libre n'a pas de geste.** 65 manqués sur les graines 1 à 10 ; une partie
  de ces gestes devient un Appel (Appeler soumis plus que joués à chaque graine). Aucune graine ne tient donc le seuil
  « soumises = jouées ». Deux voies :
  - P1 : le Scripté émet `rappeler` puis `appeler` quand un jeton est libre, au lieu de `remplacer`. C'est un changement
    du Scripté : J3-64 serait à remesurer.
  - P2 : `controle.js` offre [Remplacer] sur la feuille de l'épingle, même quand un jeton est libre. C'est un geste neuf,
    du ressort d'un lot I.
  Je n'ai changé ni le Scripté ni le contrôle.
- **D2 — Le cran de la Retenue à l'écran.** La trame donne le cran de départ (2) avant toute Retenue ; l'écran ne le
  montre qu'en ouvrant la feuille du gisement. La vue observée rend donc le cran de la feuille ouverte, sinon le dernier
  vu ou noté, sinon −1. Avec les options par défaut, 0 écart ; avec l'option `cran: 2`, 1 écart (graine 1, tic 659 : la
  politique écran ajoute une Retenue au cran 2 sur le gisement 7, que le Scripté ne pose pas : il lit 2 dans la trame,
  la vue observée −1). Proposition : garder ce choix, ou faire
  paraître le cran de chaque gisement visible dans `observer()` (lot I).
- **D3 — 144 (d), « tant que La fièvre manque ».** Mer de sel est au rang 5 (E1). J'ai écrit : arrêt au premier rang non
  livré. À confirmer.
- **D4 — Le mot « À suivre ».** C'est celui de la décision ; les textes de la carte peuvent être repris à I5.
- **D5 — Carmin reste non livré.** J3-64 et J3-70 manquent (lot-l3-3.md). Sa ligne de J3-81 et J3-100 est mesurée ; elle
  sera à rejouer à sa livraison, avec D1 tranché.

## 8. Non fait

- La ligne « Livraisons » de Carmin et son entrée dans `LIEUX_ECRAN_ACTE_II` (il n'est pas livré).
- D1 et D2 (au directeur).
- `tools/arene-ecran.mjs --lieu carmin` (comme pour Le dédale, lot-l2-4.md D5).
- Aucune notion de commande livrée (`NOTION_DE_COMMANDE` inchangée, pas de case A1 (8)).

## 9. Suite complète, vérificateur, registres

- Première passe, sur 2f3cadb (le commit des registres) : `nice -n 19 node --test --test-concurrency=2
  "tests/**/*.test.mjs"`, 2 579 essais, 2 571 passent, 8 échouent, 1 862 s sous charge. Les six dettes, et deux de plus,
  nées de 1c84458 : n° 1076 (123 d) et n° 1518 (fumée de mutations-i5d), « M7 (motifs 0, compile false) ». Corrigés par
  e0cec3c (E5) ; rejoués seuls : 2 sur 2.
- Seconde passe, sur f92bc03 (registres après la correction), même commande : 2 579 essais, 2 573 passent, 6 échouent,
  code 1, 1 719 s sous charge. Les six sont les dettes connues, et elles seules :
  - « émergence : une coupe de tronc est contournée s'il existe une boucle » (n° 522) ;
  - « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas » (n° 523) ;
  - « émergence : l'exploration sans cible reste clairsemée » (n° 648) ;
  - « émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche » (n° 650 et n° 651) ;
  - « trésor : à deux nutriments, … la base de non-régression prise à 05807ab » (n° 2368).
  Aucun échec d'allocation R2 ; rien d'autre à rejouer seul.
- `nice -n 19 npm run verifier` : code 0 (documents en ordre, 1 lieu livré au registre des recalages, 231 fichiers de
  syntaxe correcte).
- `nice -n 19 npm run verifier-ecran` : code 0 ; Carmin « pas encore livré (lot L3) » ; Le dédale gagné au tic 5 760.
- Registres : `docs/v2/j3/criteres.json` (valeurs de J3-81, J3-90, J3-99 et J3-100 ; états inchangés) et `criteres.md`
  régénéré (`node tools/verif-j3.mjs --criteres-md`) ; `taches.md`, ligne L3-4 (`node tools/verif-j3.mjs --taches` :
  ok, aucune violation ; `--registre` : ok, 114 critères) ; `batteries/budget.md`, ligne « L3 (tâche 4) », 0 run,
  0 heure-cœur au plafond. Au conteneur, hors plafond : sonde 228 s de calcul, mutations ≈ 103 s, deux suites complètes
  (3 581 s de bout en bout, deux processus), soit ≈ 2,1 heures-cœur au plus, sous charge.
