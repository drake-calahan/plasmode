# Seconde contre-épreuve d'E4c (E4c-1, après les corrections de la contre-épreuve)

**Tâche éprouvée.** Les corrections d'E4c après sa première contre-épreuve (contre-e4c.md, commit a18a5ac, « non tenu » :
majeur D1, mineurs m1 et m2). Rapport de l'auteur : lot-e4c.md § 8 (et § 1.4, § 3, § 6). Commits, dans l'ordre
(`git log --oneline a18a5ac..483fe48`) :
- 5a178d8, essais seuls (m1 : deux essais neufs dans `tests/organes-e4c.test.mjs` ; la fumée de mutations-e4c refondue
  dans `tests/outils-diagnostic.test.mjs`, forme d'avant citée, nom inchangé) ;
- f726a8d, outil (`tools/sondes/mutations-e4c.mjs` : X4 à X8) ;
- 483fe48, texte (`lot-e4c.md` § 1.4, § 3, § 6, § 8 ; `taches.md`, ligne E4c-1).

`git show --stat` : 5a178d8 ne touche que `tests/` (2 fichiers), f726a8d que la sonde, 483fe48 que `docs/`. Aucun fichier
de `src/` ne change entre a18a5ac et 483fe48 : les corrections sont du texte, des essais et une sonde, sans règle neuve
ni donnée de lieu.

**Méthode.** Copie propre `git worktree add --detach /tmp/contre-e4c-b 483fe48` ; mutations dans une seconde copie
jetable (`/tmp/contre-e4c-b-mut`), une à la fois, fichier rendu après chaque essai (`git status` vide à la fin). Toutes
les commandes sous `nice -n 19`, au plus deux processus lourds ; la machine est partagée avec la file du J4 (`uptime` :
5,80 au début, 1,17 à la fin) : toutes les durées sont **sous charge**. Scripts et journaux hors dépôt, dans le
scratchpad de la session (`ce4cb/`).

## 1. Les défauts de la première contre-épreuve

### D1 (majeur) : `phaseRelais` est défini par la conception. Corrigé (texte), reproduit

Reproduction rejouée :
- `grep -n phaseRelais …/conception/revision3/revision3.md` → l. 1485 (« Au départ, prochain_c = 0 ; un relais part à 0
  ou à T_o/2 (phaseRelais) ») et l. 1620 (« regler {parametre : cran | curiosite | garde | phaseRelais, valeur} (verrou
  300 tics) ») ; `sed -n` l. 45 (Régler : « phase des relais »), l. 783 (lieu 17, Les murs, notion « Phase des relais »),
  l. 1699 (Cœur relais : « pouls propre à la phase phaseRelais (§ 4) … Tué : … si coeurs[0] meurt, le premier relais
  restant le devient »).
- `grep -rn phaseRelais src/` → `parametres.js` l. 214 et l. 224 (`phaseRelais: Object.freeze([])`), `corps.js` l. 229
  (`verrous.phaseRelais`), `lieux/charger.js` l. 81 (`NOMS_NOTIONS`), `commandes.js` l. 61 et l. 244 (« phaseRelais reste
  fermée »).
- `sed -n 1914p docs/v2/modele.md` → « `coeurs[].phase` (celle des relais) » ; `corps.js` l. 168 : « phase, le décalage de
  son battement (0 au J1 ; celui d'un relais, plus tard) » ; `coeur.js` l. 646 : `naitreProvisoire` prend `prochain` et
  `phase` de coeurs[0].
- Le cahier du J3 ne cite `phaseRelais` qu'aux l. 4227 et 6441 (`grep -n`), comme le dit le § 3 corrigé.

Le texte corrigé (lot-e4c.md § 3, § 6.1 b et c, § 8.1) cite exactement ces lignes, et chacune dit ce qu'il en rapporte.
La proposition fautive (« tic de naissance modulo le battement ») est retirée et nommée comme retirée. La nouvelle
proposition (§ 6.1 b) n'ajoute pas de règle : la notion est fermée à tout l'acte II, `REGLAGES.phaseRelais` est vide,
donc un relais part à la phase par défaut 0 et bat avec coeurs[0], comme un provisoire ; elle est marquée « à
confirmer » au directeur. Les deux points restés ouverts (fin du relais à l'étiolement, fonte) sont bien hors de la
conception, qui n'écrit que le cas « tué » (l. 1699), et hors du cahier.

Décisions 66 à 144 : `grep -n "phaseRelais\|relais"` sur le cahier ne trouve aucune décision qui tranche la phase, la fin
ou la fonte d'un relais (les mentions sont 98 k et 100 g, qui mettent J3-53 point 8 au lot ; 102 b, cœur principal hors
relais ; 53, la colonie de Trois cœurs ; l. 2181, repu). Rien n'y rend le point sans objet.

Ordre essai/code : sans objet (correction de texte seul, 483fe48, aucun fichier de `src/` ni de `tests/`).

### m1 (mineur) : six lectures de facteurC sans essai. Corrigé (essais, sonde), reproduit

- **Ordre.** Les essais (5a178d8) précèdent la sonde (f726a8d). Dans une copie à 5a178d8 :
  - la fumée de mutations-e4c échoue (`not ok 1 … porte CB2, CB3, CB6 et C1 à C10 …`, diff « - 'X4' … - 'X8' », 0 sur 1) ;
  - les deux essais neufs passent sur le code (9 sur 9 dans `organes-e4c.test.mjs` ; « 8 naissances depuis la Citerne
    active (la première au tic 105), 64 tics de trésor rendu sur la cellule du cœur à facteurC 4 », comme le rapport).
  Les lectures étaient justes ; ce sont les gardes qui manquaient, et une garde se prouve par sa mutation, ci-dessous.
- **Sonde de l'auteur**, copie jetable de 483fe48 : `nice -n 19 node tools/sondes/mutations-e4c.mjs /tmp/contre-e4c-b-mut`
  → code 0, **18 sur 18 prises**, 78 s murales sous charge. Comptes identiques à lot-e4c.md § 8.2 : CB2 1/9, CB3 2/9, CB6
  2/9, C1 2/9, C2 4/9, C3 6/9, C4 6/9, C5 1/9, C6 1/9, C7 5/9, C8 1/9, C9 1/9, C10 1/22, X4 à X8 1/9 chacune. X4 et X5
  sont prises par l'essai « naissance et trésor rendu » ; X6, X7 et X8 par l'essai « lectures du stock ».
- **Mutations à moi** (autres formes que celles de la sonde ; `organes-e4c.test.mjs`, 9 essais) :

| Id | Mutation | Résultat |
|---|---|---|
| Y1 | croissance.js l. 203 : `facteurC[i]` → `Math.min(facteurC[i], 2)` (facteur 2 au lieu de 4) | prise, 1 sur 9 (« tic 106, k 0 : matière 2000521.92739901 contre 2000522 ») |
| Y2 | coeur.js l. 871 : `facteurC[c]` → `facteurC[c] >> 1` | prise, 1 sur 9 (« tic 180, k 0 : matière 2000522.4778016051 contre 2000522 ») |
| Y5 | trame.js l. 488 : facteurC porté sur la provision au lieu du stock mobile | prise, 1 sur 9 (essai « lectures du stock ») |
| Y3 | objectifs-acte2.js l. 79 : facteurC appliqué aussi au chantier | survit, 0 sur 9 (note n1) |

- **Refus de X9** (branche K = 1 du transport, `transport.js` l. 796) : **justifié**. Le cahier, § 1, fait porter au
  corps de l'acte II deux nutriments, S et P ; le seul lieu livré qui ouvre la Citerne est `dedale.json`, à 2 nutriments
  (lu sur les six fichiers de `src/logique/lieux/`) ; aucune décision 66 à 144 ne met la Citerne dans un lieu à un
  nutriment. La première contre-épreuve n'avait demandé que X4 à X8 en sonde (son « attendu »). Si un lieu à K = 1
  ouvrait un jour la Citerne, X9 redeviendrait à garder.

### m2 (mineur) : « la mort du site » ne décrit rien. Corrigé (texte), reproduit

`grep -n "S\[b + c\] = 0" src/logique/organes/sites-organe.js` → l. 166 (`ligneNeuve`) et l. 305 (`majGerme`) seulement ;
`majVoue` (l. 326 à 346) ne fait que construction → actif → étiolé. revision3.md l. 392, 1590 et 1696 : actif, étiolé,
verrou, sans mort du site. Le § 1.4 corrigé le dit, le § 6 point 5 porte au directeur la règle qui manquerait.

## 2. Suite complète, vérificateur, registres (sous charge)

- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la commande de `npm test`, limitée à deux
  processus pour la règle de la machine partagée), sur 483fe48 : **2 531 essais, 2 525 passent, 6 échouent**, en 2 649 s
  murales (44 min 9 s) sous charge. Les six de la dette nommée et rien d'autre : 522 et 523 (coupe de tronc contournée,
  vraie boucle), 642 (exploration clairsemée), 644 et 645 (famines du tiers lointain), 2336 (« trésor : à deux nutriments
  … base de non-régression prise à 05807ab »). Aucun intermittent R2 d'allocation.
- CI de 483fe48 (run 50477935162, job 155753434678, lu par `gh api … /logs`) : 2 531 / 2 525 / 6, les mêmes six numéros.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 229 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --taches` : ok, aucune violation ; attentes P0-2 et E4c-1 (contre-épreuve « non tenu »,
  avant celle-ci).
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : ok, 114 critères (passe 22, à faire 56, en cours 35,
  échoue 1).

## 3. Défauts neufs

**m3 (mineur) : huit autres lectures de facteurC ne sont gardées par aucun essai.** La première contre-épreuve en avait
nommé six ; la liste des lecteurs du § 1.4 de lot-e4c.md en compte plus. Dans la copie jetable, j'ai ôté
` * monde.facteurC[i]` de chacune :

| Id | Lecture | Essais joués | Résultat |
|---|---|---|---|
| Y4 | `rivales/phage.js` l. 237 : ligne « Mort par Phage » (`etatJ2.mortPhage`) | organes-e4c, organes, phage, phage-site-ecran (41) | survit |
| Z1 | `corps.js` l. 565 : legs d'une cellule qui meurt (part léguée aux voisines) | organes-e4c, organes, organes-e4b, etat, lignes (50) | survit |
| Z2 | `corps.js` l. 593 : `sortirCellule` (sorti, pertes) | les mêmes (50) | survit |
| Z3, Z4 | `observateur.js` l. 463 et l. 511 | les mêmes, observateur, observer-acte2 (78) | survivent |
| Z5 | `scenes.js` l. 154 : `stockLibre` | les mêmes (50) | survit |
| Z6 | `traiter.js` l. 163 | les mêmes, traiter (63) | survit |
| Z7 | `fusion.js` l. 148 | les mêmes, fusion (64) | survit |

Les huit ensemble survivent aussi aux 286 essais des 21 fichiers qui nomment la Citerne (fumée ôtée) plus `fusion`,
`traiter`, `observateur`, `observer-acte2`, `lignes` et `phage` (0 échec, 146 s murales sous charge). Les lectures sont
justes à la lecture ; c'est la garde qui manque. Trois touchent la matière ou une ligne du bilan : le legs (Z1, matière
exacte quand une cellule de Citerne meurt et lègue), la sortie (Z2) et la ligne « Mort par Phage » (Y4 : J3-22 (3) veut
qu'elle égale la matière des cellules mortes du Phage ; une Citerne, ouverte à Carmin, reste ouverte à La fièvre, où vit
le Phage). Non essayée : `fusion.js` l. 186.

*Attendu* : avant L3, comme pour m1, un essai par famille (une cellule de Citerne active qui meurt et lègue, puis qui
sort, en matière exacte ; le Phage qui tue une cellule de Citerne, la ligne égale la matière ; Traiter et Fusionner sur
un corps qui porte une Citerne active ; l'observateur et `stockLibre` lus à 4·C·φ), puis Y4 et Z1 à Z7 dans la sonde.
Ce n'est pas un défaut des corrections : la première contre-épreuve ne les demandait pas.

**n1 (note).** Y3 (facteurC appliqué aussi au chantier dans `stockMarque`) survit, parce que les cellules de Citerne de
l'essai n'ont pas de chantier. C'est une forme fausse par ajout, non un oubli ; aucun essai n'est demandé.

## 4. Au directeur

- D1 : la proposition refaite (§ 6.1 b de lot-e4c.md : sous la notion fermée, un relais part à la phase 0 et bat avec
  coeurs[0]) reste à confirmer ; je n'y trouve ni règle neuve ni contradiction avec revision3.md l. 1485 et 1620.
- Restent ouverts, comme le dit l'auteur : la fin d'un relais quand son site s'étiole, la fonte d'un relais dans le corps
  d'un autre cœur, et la mort d'un site voué si elle est voulue (aucune n'est écrite au cahier ni à la conception).
- m3 : huit lectures de facteurC sans garde. Je propose de les couvrir avant L3, ou au lot E4d s'il est ouvert.

## 5. Verdict

**Tenu.** D1, m1 et m2 sont reproduits et corrigés : le texte de D1 cite juste la conception et le code ; les essais de
m1 sont commis avant la sonde, la fumée est vue en échec à 5a178d8, les 18 mutations de la sonde et trois formes à moi
sont prises ; le refus de X9 est justifié par le cahier (§ 1) et les données. La suite complète ne fait échouer que les
six de la dette ; le vérificateur rend le code 0. Il ne reste ni bloquant ni majeur ; m3 est un mineur neuf, hors des
corrections demandées, porté au directeur.
