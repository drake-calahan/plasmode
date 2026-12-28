# Seconde contre-épreuve de la tâche I2b du J3 (I2-2)

**Tâche éprouvée.** Les corrections d'I2b après sa première contre-épreuve (contre-i2b.md, commit 302e8d5, « non tenu » :
majeur D1, mineurs m1 à m7). Rapport de l'auteur : lot-i2b.md § 7. Commits, dans l'ordre
(`git log --oneline 302e8d5..01bc976`), un essai seul puis son code :
- 6dd50ca, essai de D1 (tests/verifier-ecran.test.mjs, neuf) ; 8b85c03, code de D1 (tools/verifier-ecran.mjs) ;
- c040fd8, essais de m2 et m3 ; 9d163a0, leur code (tools/verifier-ecran.mjs) ;
- e823f10, essai de m6 ; efe2c9c, son code (tools/couloir-ecran.mjs, les deux aides réexportent) ;
- acfb514, essai de m7 ; 71c8d99, son code (src/interface/automates/ecran.js) ;
- 8d89f84, m1 : essai neuf d'observer-acte2 et en-tête d'automate-ecran-acte2 (aucun code : le code était juste) ;
- b49e048, essai de m5 (tests/grandeurs-acte2.test.mjs, neuf) ; 0d14b63, son code (tools/grandeurs.mjs) ;
- 7ab177a, essai de m4 ; 48f84bd, le document (docs/v2/trame.md) ;
- 16459bc, fumée de la sonde (liste attendue refondue, forme d'avant citée) ; 5bf60ad, la sonde (neuf mutations) ;
- 01bc976 : rapport (lot-i2b.md § 7) et registres (taches.md, budget.md, criteres.json, criteres.md).

`git log --name-status` le montre : chaque commit d'essai ne touche que tests/, chaque commit de code ne touche que le
code ou le document de son essai.

**Cadre.** Décision 70 (f) du § 0.10, rappelée par la décision 91 : « Chaque tâche corrigée reçoit sa seconde
contre-épreuve avant la suivante » ; décision 95 : « I2b → E2 → E4 ». J'ai relu les décisions 66 à 95 (§ 0.10 à § 0.16).
Aucune ne nomme les notions de Troc, Pacte, Tribut, Fusionner ou Passer pour l'automate à l'écran. La décision 90 (e) dit
seulement que l'arène range `traiter` sous la notion `traiter` (NOTION_DE_COMMANDE de tools/arene-acte2.mjs) : c'est la
règle de l'arène, pas celle de J3-100. Les deux refus de l'auteur se jugent donc sur le cahier, au § 2.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I2b.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-i2b-b, à 01bc976 : la copie propre (npm test, verifier, verifier-ecran, registres) ;
- /tmp/contre-i2b-bh : la copie jetable. Je l'ai posée à chaque commit d'essai puis de code pour l'ordre essai/code,
  puis à 01bc976 pour les mutations, une à la fois, le fichier rendu après chacune (`git status --short` vide à la fin).

Mes sondes restent au scratchpad de la session, dossier `ci2bb/` : `mutations.mjs` (mes mutations X1 à X10 et N1) et
`x9.mjs` (observer() avec et sans les notions). Toute durée est prise au conteneur, **sous charge** (4 cœurs partagés),
sous `nice -n 19`, avec au plus 2 processus lourds à la fois.

**Verdict : tenu.** Le défaut majeur D1 est corrigé, et je l'ai rejoué de bout en bout par `principal()`, avec un dédale
livré sur le disque. m2, m4, m5, m6 et m7 sont corrigés. m1 et m3 le sont en partie, et leurs deux refus sont justifiés
par le cahier. Chaque essai a été commis avant son code et vu en échec, sauf 8d89f84, qui passe au code (le code était
juste, ce que l'auteur dit). La mutation N3 le fait échouer.

Les 22 mutations de la sonde de l'auteur sont prises. Mes neuf mutations non équivalentes sont prises aussi. X9 survit,
mais elle est équivalente : je l'ai prouvé. `npm test` donne 1 926 essais, et seuls les six de la dette échouent, en local
comme dans la CI de 01bc976. Il ne reste aucun défaut bloquant ou majeur. Je n'ai trouvé aucun mineur neuf, seulement deux
remarques au § 4.

## 1. Les défauts de la première contre-épreuve

| Défaut | Rejoué (commande) | Constat | Verdict |
|---|---|---|---|
| D1 (majeur) : verifier-ecran ne joue aucun lieu livré | Dans la copie jetable à 01bc976 : `src/logique/lieux/dedale.json` écrit depuis `lieuCouloir()` (nom `dedale`), donc `lieuChargeable('dedale')` vrai ; `POLITIQUES_ECRAN_ACTE2 = { dedale: () => () => 0 }` ; `time nice -n 19 node tools/verifier-ecran.mjs` | « dedale (graine 1, politique écran du lieu) : perdu, avancement 0 ; soumises {} … » ; aucune partie du couloir ; résumé « manquements : dedale : partie non gagnée (perdu, finDatee, avancement 0) ; commande deplacerCoeur ouverte et jamais soumise » ; **code 1** ; 4,1 s réel sous charge. Avec `dedale: () => creerPolitiqueCouloir()` : « gagnée au tic 890 », « tous les seuils tiennent », code 0. Les deux fichiers sont rendus ensuite | tenu |
| m1, N3 (chemin présent mais faux) | sonde de l'auteur, mutation N3 | prise, 1 échec sur 5 (observer-acte2, essai 5 neuf) | tenu |
| m1, N1 ([Confirmer] du cœur sans contrôle du fantôme) | ma sonde, `confirmer(() => true)` à la ligne 362 d'ecran.js | survit, 0 sur 5. L'en-tête ne la promet plus, et cite sa forme d'avant (`git diff 302e8d5 8d89f84`) | refus justifié (§ 2.2) |
| m2 : le compte des refus « notion fermée » | sonde de l'auteur, N5 ; ma X2 (colonne a1 lue au lieu de a2) | N5 prise, 1 sur 7 ; X2 prise, 1 sur 7 (verifier-ecran, essai m2) | tenu |
| m3 : notions de COMMANDES_ACTE2 | lecture des l. 36 à 47 de l'outil ; sonde de l'auteur, P1 ; ma X3 | `passer: null`, dit « sans notion décidée (non comptées, au directeur) : passer » dans la sortie de l'outil ; P1 prise, 1 sur 7 ; X3 (un Troc compté par son type `traiter`) prise, 1 sur 7 | tenu ; la part refusée, justifiée (§ 2.1) |
| m4 : libellé de trame.md | `grep -n 'Autodigestion n S\|autodigestion du sel' docs/v2/trame.md src/interface/textes/acte2.js` | trame.md l. 221 et textes/acte2.js l. 63 écrivent tous deux « · autodigestion du sel n S » ; T1 prise, 1 sur 6 | tenu |
| m5 : deux comparaisons de J3-89 faibles | sonde de l'auteur, G1 et G2 ; mes X6, X7, X8, X10 | `acte2()` n'importe plus `colonnesObjectifActe` (`git diff 302e8d5 01bc976 -- tools/grandeurs.mjs`) ; G1 (écrivain du champ 44 faux) fait échouer observer-acte2, 1 sur 5 ; G2, X6 (l'autodigestion null d'un côté ignorée), X7 (seuil de rive pris à `cellules`), X8 (R de référence à l'indice rondeRef), X10 (le drapeau `bilan` ignoré) : prises, 1 sur 2 chacune | tenu |
| m6 : l'outil dépend des aides des essais | `grep "^import" tools/verifier-ecran.mjs tools/couloir-ecran.mjs` ; essai m6 | aucun import de `tests/` ; les aides réexportent les mêmes objets (essai 7 de verifier-ecran) | tenu |
| m7 : observer() de l'automate sans fantôme, notions, nutriment | sonde de l'auteur, A1 ; ma X9 ; `x9.mjs` | A1 prise, 1 sur 5. X9 (les notions ôtées de l'appel) survit, 0 sur 5, mais elle est équivalente : voir § 4, remarque 1 | tenu |

## 2. Les refus de l'auteur

### 2.1 m3, en partie : troc, tribut, pacte et fusionner gardés comme noms de notions

Le refus est justifié. Je l'ai vérifié au cahier assemblé :
- Mer de sel, partie 4 § 3.2 (lignes 4611 et 4612 du cahier) :
  `"notions": [… "citerne", "troc", "pacte"]` et `"aides": ["rendre", "garde", "exprimer", "ambition", "tribut"]` ;
- Trois cœurs, partie 4 § 3.4 (lignes 4917 et 4918) : `"aides": [… "ambition", "tribut", "fusionner"]` ;
- § 7.3 (ligne 6008) : « notions `troc` et `pacte`, aide `tribut` ».

Le § 5.3 de la partie 5 dit que « les noms des notions sont ceux des parties 2 à 4 (provisoires) ». L'outil joint les aides
aux notions de la partie (`[...lieu.notions, ...lieu.aides]`) : Tribut et Fusionner, des aides, se jugent donc bien là où
le lieu les ouvre. Aucune décision des § 0.10 à § 0.16 ne dit autre chose. La confirmation est portée au directeur, comme
le demande le § 5.3 (« provisoires »).

En chemin, l'auteur a corrigé un défaut neuf : les commandes sont maintenant comptées par libellé (`libelleCommande`).
Troc, Tribut, Pacte et Fusionner se soumettent en `traiter { acte }`, et Passer en `pioche { passer: true }`. Ces formes
sont celles du § 3.2 du cahier (`traiter` 11, actes `troc`, `tribut`, `pacte`, `fusionner` ; `pioche` 13, `passer`). Les
types `accepter`, `vouer`, `fermer`, `ouvrir` et `ambition` sont ceux de la même table (codes 15 à 19). Ma mutation X3 le
prend.

### 2.2 m1, en partie : N1 ne peut pas être prise

Le refus est justifié. Je l'ai vérifié à la lecture :
- ecran.js, l. 353 à 365 : l'automate n'arrive à `confirmer` qu'après avoir vu, ou ouvert, la feuille du cœur voulu
  (`genre === 'coeur' && rang === d.coeur`, sans fantôme), puis touché [Déplacer le cœur] et la cible ;
- controle.js, l. 716 à 720 : `cibleCoeur` ne lance qu'un fantôme `{ type: 'deplacerCoeur', coeur: f.rang, … }`, celui
  de la feuille ouverte. Hors du corps, il n'en lance aucun (refus « hors du corps »).

Le prédicat `f.type === 'deplacerCoeur' && f.coeur === d.coeur` est donc toujours vrai quand un fantôme est là. N1 survit
à la tête (0 sur 5) parce qu'elle est équivalente dans l'état du contrôle, pas parce qu'un essai manque. L'en-tête ne la
promet plus, et cite sa forme d'avant ; c'est l'une des deux issues que la première contre-épreuve attendait.

## 3. Ordre essai puis code, et mutations

### 3.1 Ordre essai puis code

Commande : dans la copie jetable, `node --test <essai>` à chaque commit d'essai, puis à son commit de code.

| Essai | Au commit d'essai | Au commit de code |
|---|---|---|
| verifier-ecran (D1) | 6dd50ca : en échec, « does not provide an export named 'verifierLieux' » | 8b85c03 : 4 sur 4 |
| verifier-ecran (m2, m3) | c040fd8 : en échec, export `compterRefus` absent | 9d163a0 : 6 sur 6 |
| verifier-ecran (m6) | e823f10 : 1 échec sur 7 (essai m6) | efe2c9c : 7 sur 7 |
| automate-ecran-acte2 (m7) | acfb514 : 1 échec sur 5 (essai m7) | 71c8d99 : 5 sur 5 |
| observer-acte2 (m1, N3) | 302e8d5 : 4 sur 4 ; 8d89f84 : 5 sur 5, l'essai neuf passe au code | aucun code ; N3 le fait échouer (§ 3.2) |
| grandeurs-acte2 (m5) | b49e048 : en échec, export `objectifActe2` absent | 0d14b63 : 2 sur 2 |
| autodigestion-acte2 (m4) | 7ab177a : 1 échec sur 6 (essai du document) | 48f84bd : 6 sur 6 |
| outils-diagnostic (fumée) | 16459bc : 1 échec sur 33 (la fumée de mutations-i2b) | 5bf60ad : 33 sur 33 |

Les seules lignes ôtées des essais (`git diff 302e8d5 01bc976 -- tests/`) sont de quatre sortes, et aucun seuil n'est
affaibli :
- les deux aides, dont le texte passe tel quel dans tools/couloir-ecran.mjs ;
- deux en-têtes refondus, avec leur forme d'avant citée ;
- la liste attendue de la fumée, dont la forme d'avant (13 identifiants, de C1 à F1) est citée ;
- un import et l'objet rendu par `banc` d'automate-ecran-acte2, étendus.

### 3.2 Mutations

**Celles de l'auteur.** Commande : `nice -n 19 node tools/sondes/mutations-i2b.mjs /tmp/contre-i2b-bh`, lancée depuis la
copie propre ; la sonde refuse de muter son propre dépôt. Résultat : 65,4 s réel, 78 s de temps utilisateur, sous charge.
**22 prises sur 22**, aux mêmes nombres que lot-i2b.md § 7.6 pour les neuf neuves : D1 1 sur 7, D2 2 sur 7, N3 1 sur 5,
N5 1 sur 7, P1 1 sur 7, G1 1 sur 5, G2 1 sur 2, A1 1 sur 5, T1 1 sur 6. Les 13 d'avant restent prises. O1 fait maintenant
échouer 4 essais sur 5, et O2 3 sur 5.

**Les miennes.** Commande : `nice -n 19 node ci2bb/mutations.mjs /tmp/contre-i2b-bh`, une à la fois, 40 s réel sous
charge.

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| X1 | ordre | verifier-ecran : le couloir joué si `parties.length === 0` (et non si aucun lieu n'est livré) | prise, 1 sur 7 |
| X2 | colonne | compterRefus : la raison lue en a1 (`E[b + 1]`) au lieu de a2 | prise, 1 sur 7 |
| X3 | libellé | libelleCommande : un acte de traiter compté par son type | prise, 1 sur 7 |
| X4 | graine | la politique du lieu créée à la graine + 1 | prise, 1 sur 7 |
| X5 | lieu chargé | le chargeur appelé sur le premier lieu de la liste, et non sur le lieu livré | prise, 1 sur 7 |
| X6 | oubli | comparerActe2 : l'autodigestion null d'un seul côté ignorée | prise, 1 sur 2 (grandeurs-acte2) |
| X7 | champ | objectifActe2 : le seuil de rive et pôles pris à `cellules` au lieu de `duree` | prise, 1 sur 2 |
| X8 | indice | objectifActe2 : R de référence lu à `revenus[rondeRef]` au lieu de `rondeRef − 1` | prise, 1 sur 2 |
| X9 | oubli | l'automate appelle observer() sans les notions | survit, 0 sur 5 : équivalente (§ 4, remarque 1) |
| X10 | oubli | acte2() : le drapeau `bilan` ignoré (autodigestion toujours rendue) | prise, 1 sur 2 |
| N1 | garde | [Confirmer] du cœur sans contrôle du fantôme | survit, 0 sur 5 : équivalente (§ 2.2) |

## 4. Remarques (aucune n'est un défaut de la tâche)

1. **Les notions passées à observer() ne changent rien à sa sortie aujourd'hui.** observer.js, l. 177 à 180 : la feuille
   du cœur se lit par `feuilleDe(vue, fe, { notions })`, mais observer() n'en garde que `{ genre, coeur, apercu }`, et pas
   les `decisions` (les boutons). Ma sonde `x9.mjs` appelle observer() sur une trame fabriquée, avec la feuille du cœur
   ouverte et un fantôme en attente, une fois avec `notions: ['appel', 'deplacerCoeur']` et une fois sans. Les deux
   sorties sont identiques au caractère près. X9 est donc équivalente, et la part « boutons » de m7 était sans effet sur la
   sortie d'observer(). Le passage des notions reste juste, puisque le § 5.1 dit l'écran complet, et sans risque. Si une
   politique de lieu (lots L, tâche 4) doit lire les boutons d'une feuille, observer() devra les rendre. Je le porte au
   directeur pour L2, sans le trancher.
2. **tools/sondes/couloir-a1.mjs** (lot A1) importe encore tests/aides/couloir-sortie.mjs. L'auteur le dit (lot-i2b.md
   § 7.5) ; ce n'est pas l'outil de J3-100, et il marche par la réexportation.

## 5. Au directeur

Je ne tranche aucun des points du § 7.8 de lot-i2b.md. Je les confirme à la mesure, ou à la lecture :
- Passer n'a pas de notion au cahier (§ 3.1 de la partie 5 : « Pioche, passer », [Passer], 1 toucher). L'outil le dit
  « sans notion décidée », et ne le compte pas. Le seuil de J3-100 (« là où sa notion est ouverte ») attend une décision.
- Troc, Pacte, Tribut et Fusionner : les noms des données de la partie 4 (§ 2.1 ci-dessus), à confirmer.
- Le contrat des politiques écran des lieux, une fabrique `({ graine, lieu }) => decider(o, sortie)` jouée à la graine 1 :
  l'essai D1 le fixe, et mon rejeu de bout en bout (dédale sur le disque) le montre.
- Deux écritures de l'objectif (objectifActe2 et l'écrivain du champ 44) : X7 et X8 montrent que l'essai garde la
  première, et G1 la seconde.
- La remarque 1 du § 4 : observer() ne rend pas les boutons des feuilles.
- Restent ouverts : le sens du champ 46 (perte du dernier pouls ou cumul) ; le libellé « · autodigestion du sel n S »
  (Choix) ; le corridor d'une case sous le bruit de ± 12 px, à trancher avant L2 (10 déplacements manqués sur 13 décidés
  au couloir, à la tête comme avant).

## 6. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| npm test (copie propre, 01bc976) | 1 926 essais : 1 920 passent, 6 échouent, 0 annulé, 0 sauté. Les six de la dette, seuls : n° 421 et 422 (coupe de tronc contournée, vraie boucle), 535 (exploration clairsemée), 537 et 538 (famines du tiers lointain), 1822 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. 14 min 46 s réel, 39 min 26 s utilisateur, sous charge | `time nice -n 19 npm test` |
| CI de 01bc976 | runs 49070926997 (poussée) et 49070930236 (demande de fusion), jobs 150944050575 et 150944060348 : chacun `# tests 1926`, `# pass 1920`, `# fail 6`, les mêmes six numéros ; « vérification : 212 fichiers, syntaxe correcte » ; échec du job par les six de la dette seuls | `gh api repos/drake-calahan/plasmode/actions/runs?head_sha=…`, puis `…/actions/jobs/<id>/logs` |
| npm run verifier | code 0 ; « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 212 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| npm run verifier-ecran | code 0 ; six lieux « pas encore livré » ; couloir gagné au tic 890 ; soumises `{ appeler: 1, deplacerCoeur: 3 }` ; 10 manquées ; 21 pas du cœur ; 0 refus ; « sans notion décidée (non comptées, au directeur) : passer » ; 2 414 ms (2,6 s réel), sous charge | `time nice -n 19 npm run verifier-ecran` |
| D1, de bout en bout | dédale livré et politique perdante : code 1, « dedale : partie non gagnée » ; politique du couloir : code 0 | § 1 |
| Registres | `--taches` : ok, 0 violation, I2-2 en attente de cette contre-épreuve ; `--registre` : ok, 114 critères (8 passent, 22 en cours, 83 à faire, 1 échoue) | `node tools/verif-j3.mjs --taches`, `--registre` |
| Mutations de l'auteur | 22 prises sur 22, 65,4 s réel sous charge | `nice -n 19 node tools/sondes/mutations-i2b.mjs /tmp/contre-i2b-bh` |
| Mes mutations | X1 à X8 et X10 prises ; X9 et N1 survivent, toutes deux équivalentes (§ 2.2, § 4) | `nice -n 19 node ci2bb/mutations.mjs /tmp/contre-i2b-bh` |

Heures-cœur : 0 au plafond, aucun run lancé. Travail local : environ 0,9 heure-cœur, estimé des temps processeur (une
suite complète, l'ordre essai/code rejoué, deux passes de mutations, verifier et verifier-ecran).
