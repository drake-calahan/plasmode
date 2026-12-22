# Contre-épreuve de la tâche L11-1a (lot L11, étape 1, première moitié)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-1a (cahier du J4, § 8 règle 3). Copie propre :
`git worktree add --detach /tmp/contre-l11-1a 82d21b6` (tête de `j4` à l'ouverture) ; l'historique rejoué dans une
deuxième copie (`/tmp/contre-l11-1a-avant`, à c757ab7 puis 791f26e), les mutations dans une troisième
(`/tmp/contre-l11-1a-mut`), un essai de fusion de `j3` dans une quatrième (`/tmp/contre-l11-1a-fusion`, fusion annulée) ;
toutes retirées à la fin. Tous les temps sont pris **sous charge** (4 cœurs partagés avec la file de `j3`, charge d'une
minute relevée de 2,5 à 4,0 par `uptime` pendant l'épreuve), sous `nice -n 19`, au plus deux processus lourds à la fois.

**Verdict : non tenu (renvoyé).** Les critères de règle portés par la tâche (J4-01 a à e, J4-11 pour M, décision 2,
champ 60, essai d'abord, `npm test`, `npm run verifier`) sont reproduits au chiffre près. Deux défauts majeurs restent :

- **D1** : la sonde livrée (`tools/sondes/mutations-l11-1a.mjs`) dit que M1 et M10 survivent, et le rapport et le
  registre l'écrivent (« aucun essai ne tue M1 ni M10 ») ; c'est faux : l'essai `J1-04a : 600 s, 3 organismes, K = 3` de
  `tests/lignes.test.mjs`, refondu par la tâche elle-même avant le code, les tue toutes les deux. La sonde ne lance pas
  cet essai : elle rend le code 1 à tort, et la proposition faite au directeur (un essai de plus) n'a pas d'objet.
- **D2** : la règle 8 du § 8 (un fichier chaud de l'acte II n'est touché que par une ligne d'appel ; liste fermée du
  § 3.5.1) n'est pas tenue, comme l'auteur le dit lui-même ; aucune décision ne l'excuse. Je propose au directeur de
  l'accepter (§ 6), mesures à l'appui.

Six défauts mineurs (§ 5). Les points au directeur sont au § 6.

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| c757ab7 | tests/ seuls (15 fichiers, +471 −24) | essai d'abord ; rejoué à ce commit sur les quatre fichiers neufs ou étendus : `# tests 6`, `# pass 0`, `# fail 6` (`ERR_MODULE_NOT_FOUND` sur src/logique/mineraux.js et scenes-j4.js ; les trois essais de siteMur en échec). Les refontes de taille (78·N → 90·N) et des cartes du carnet citent leur forme d'avant, ligne par ligne |
| 791f26e | tests/ seuls (10 fichiers, +75 −31) | essai corrigé avant le code, chaque ancienne forme citée. La refonte de `recalculer` (tests/lignes.test.mjs) **échoue à ce commit** : `not ok 1 - J1-04a : 600 s, 3 organismes, K = 3 …` ; etat et j4-plages passent (18 sur 18 : un champ exigé de plus et une table fabriquée, sans effet avant le code) |
| 106b902 | src/, tools/, docs/v2/ (20 fichiers) | le code ; aucun fichier de tests/ |
| 82d21b6 | docs/v2/j4/ seuls | rapport et ligne du registre ; `git diff --stat 106b902 82d21b6` ne montre que ces deux fichiers |

Les quatre messages finissent par les deux lignes d'attribution demandées (comptées : 4 et 4). Aucun chemin local
(`/home/`, `/tmp/`, scratchpad) dans `git diff bd14634 82d21b6`.

## 2. Critères portés, rejoués

| Point | Commande | Constat |
|---|---|---|
| J4-01 (a) à (e), J4-11 (M), décision 2, champ 60 | `nice -n 19 node --test --test-concurrency=1 tests/j4-mineraux.test.mjs tests/j4-matiere.test.mjs tests/j4-site-mur.test.mjs tests/j4-trame.test.mjs` | 17 sur 17, 17 s sous charge. Relevés imprimés : flux de M de l'arête D = 50 au pire **0** ; M de l'amont **4.11e-15** ; calcite au pire **0.03333333333338828** M par tic, **2.000000000000057** M par pouls, vide après 78 pouls ; J4-11 matière **1.10e-14**, bilan **6.90e-15** (100 pouls). Identiques au rapport |
| Tolérance de (b) | relecture de 791f26e | passée, avant le code et citée, de `PLAFOND_CALCITE·(1 + 1e-12)` (3,3e-14) à `PLAFOND_CALCITE + 1e-12` ; l'excès lu, 5,5e-14, est l'erreur de lecture d'une différence de deux sommes proches de 156 (un ulp de 156 vaut 2,8e-14) ; le plafond posé (`pris[g] += reste`) ne le dépasse pas par construction. Pas un affaiblissement |
| siteMur, vocations 0 à 13 | lecture de tests/j4-site-mur.test.mjs | 14³ triplets codés et décodés ; forme d'avant (base 8, sites-organe.js l. 268 à 61ab479) citée ; le cas qui cassait (8, 0, 0) contre (0, 1, 0) |
| `npm test` | `nice -n 19 node --test --test-concurrency=1 --test-reporter=tap "tests/**/*.test.mjs"` (la commande de `npm test`, à un fichier à la fois pour laisser un cœur aux mutations), sur 82d21b6 | `# tests 2572`, `# pass 2566`, `# fail 6`, 0 annulé, sauté ou todo, 4 689 s sous charge. Les six échecs : 526 et 527 (coupe de tronc contournée, vraie boucle), 646 (exploration clairsemée), 648 et 649 (les deux famines du tiers lointain), 2377 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») : la dette nommée, rien d'autre ; aucun intermittent R2 |
| CI | `gh api repos/drake-calahan/plasmode/actions/runs/50517232843/jobs`, puis `…/actions/jobs/155874373505/logs` (run « Vérification » du push de 82d21b6 sur `j4`) | journal relu et recompté : `# tests 2572`, `# pass 2566`, `# fail 6`, 0 annulé, sauté ou todo ; les six échecs sont 526, 527 (coupe de tronc contournée, vraie boucle), 646 (exploration clairsemée), 648, 649 (les deux famines du tiers lointain), 2377 (trésor à deux nutriments, base 05807ab) : la dette nommée ; les essais de la tâche (1057 à 1067, 1087 à 1089, 1092) et J1-04a à K = 3 de lignes (1247) passent ; « vérification : 237 fichiers, syntaxe correcte » |
| `npm run verifier` | `nice -n 19 npm run verifier` | code 0 ; « 6 actes, un épilogue, 23 lieux » ; « 1 lieu livré, 0 clé changée » ; « 237 fichiers, syntaxe correcte » |
| Registre et codes | `node tools/verif-j4.mjs --taches`, `--codes` (avant ce compte rendu) | `--taches` ok, une attente « L11-1a : aucune contre-épreuve inscrite » ; `--codes` ok sur les 10 tables |
| Sonde, motifs | `node tools/sondes/mutations-l11-1a.mjs /tmp/contre-l11-1a --verifier` | les 13 motifs trouvés une fois chacun |
| Sonde de l'auteur | `nice -n 19 node tools/sondes/mutations-l11-1a.mjs /tmp/contre-l11-1a-mut --json` | code 1 ; M2 à M9 et M11 à M13 prises, M1 et M10 « SURVIT » sur leurs essais nommés ; 24 s. Le constat de l'auteur est reproduit **pour la sonde**, pas pour la suite (§ 3, D1) |
| Données des lieux | `git show --stat 106b902` | aucun fichier .json de lieu touché |
| Fusion de `j3` (règle 8, § 6) | `git merge --no-commit --no-ff j3` dans la copie jetable à 82d21b6 (j3 = 9dd8541), puis `git merge --abort` ; témoin à bd14634 | deux conflits : `src/logique/organes/sites-organe.js` (la ligne d'import ; l'appel du codeur vient de la décision 2) et `tests/outils-diagnostic.test.mjs` (deux ajouts voisins) ; aucun dans charger.js, transport.js, veines.js, coeur.js, corps.js, sol.js, carnet.js ; aucun conflit au témoin |

## 3. Mutations (copie jetable, chacune seule, fichier rendu après ; script à moi, hors du dépôt)

Les mutations nommées par la tâche (M1 à M13, registre et en-têtes des essais ; le cahier n'en nomme aucune à J4-01 ni
à J4-11), puis les miennes.

| Mutation | Fichier | Essai qui échoue |
|---|---|---|
| M2 à M9, M11 à M13 (sonde de l'auteur) | voir la sonde | chacune sur ses essais nommés (`prise`) |
| **M1** : `gM = porte ? g : 0` → `gM = g` | mineraux.js | **`J1-04a : 600 s, 3 organismes, K = 3` de tests/lignes.test.mjs** : « org 2 : sorties réduites (0.7099866070680582) », puis (1) à quatre tics ; seul ce fichier, sur 61 essais des fichiers à trois nutriments (j4-mineraux, j4-matiere, j4-trame, lignes, bilan, monde, tissu-types, tresor-acte2, c0-cout) |
| **M10** : racines du masque oubliées | mineraux.js | **le même essai de lignes** : « tic 872, org 2, k 2, cellule 1210 : phi 0.6868742899295518, recalculé 0.6868747922633431 » et quatre autres ; seul, sur 77 essais (les mêmes fichiers plus etat et grand-corps) |
| **Signe** (X6) : `PLAFOND_CALCITE − pris[g]` → `pris[g] − PLAFOND_CALCITE` | mineraux.js, `plafonnerCalcite` | J4-01 (b), J4-01 (c) (témoin) et J4-11 (3 sur 11) |
| **Ordre** (X2) : le plafond du lieu lu avant celui du cœur provisoire | coeur.js, `plafondCoeur` | « J3-09 (5) : un cœur provisoire garde PLAFOND_PROVISOIRE à l'acte II, plafond du lieu ou non » (l'autre échec, « trésor … base 05807ab », est de la dette) |
| **Oubli d'état** (X5) : `natures` oublié dans `parGisement` (corps.js) | corps.js, `installerEtatJ2` | J4-01 (b), J4-01 (e) chargeur, J4-01 natures (3 sur 73) |
| Seuil des veines inclusif (X8) : `D[e] <= SEUIL_D_M` | veines.js | J4-01 (a), le seuil est compris (1 sur 10) |
| Signe, essayé d'abord (X1) : `dj = -dj` ôté dans `masquerM` | mineraux.js | **aucun** (73 sur 73) : mutation **équivalente**. L'assemblage du transport (transport.js l. 349-358) ne range que des arêtes de a vers une voisine est, sud, sud-est ou sud-ouest ; la branche « arête de b vers a » de `masquerM` n'est jamais prise (m3) |
| Oubli d'état, en plus (X3) : `S.ticPris = monde.tic` ôté (le prélevé remis à 0 à chaque organisme) | mineraux.js | **aucun** (73 sur 73) : le partage du plafond entre organismes n'est essayé par aucune scène (m1) |
| Oubli d'état, en plus (X4) : la remise du prélevé après restauration (`apresRestauration`) ôtée | mineraux.js | **aucun** (73 sur 73) (m2) |

Commande de chaque ligne : `nice -n 19 node muter.mjs /tmp/contre-l11-1a-mut <fichier> <motif> <remplacement> <essais…>`
(remplace le motif, unique, lance `node --test --test-concurrency=1`, rend le fichier ; `git status` vide après chaque
série).

## 4. Diff relu ligne à ligne

- **Règles et données.** Aucune donnée de lieu changée. Le masque, la calcite, les plafonds, le chargeur et siteMur
  suivent le § 3.8.1, le § 4.2 et la décision 2. Trois choix non tranchés, que l'auteur donne au directeur (§ 6) : le
  plafond de la calcite partagé par tic entre organismes (le premier organisme du tic se sert d'abord) ; le cœur hors de
  V_M ; le masque des veines (veines.js, hors de la liste fermée). Deux autres changements de règle ne sont pas dans les
  écarts de l'auteur : la colonie admise à trois nutriments (`nutriments >= 2` au lieu de `=== 2` ; le noir.json du
  § 4.2 en porte une, gisement 4) et `etatJ2.natures` rangé dans l'état déclaré (m4).
- **Essais.** Aucun essai sauté, affaibli, renommé ni retiré ; chaque refonte cite sa forme d'avant, mot pour mot pour
  les tailles et les cartes, en prose pour `recalculer` (m6).
- **Lecture par l'écran.** Le champ 60 est écrit par trame-j4.js (logique) et lu par nom par lecteur-trame.js ;
  carnet.js décode par `decoderCartesSiteMur`, que lecteur-trame.js réexporte de trame-format.js (`export *`, l. 20) ;
  aucune lecture de l'état logique par l'écran.
- **Fichiers chauds** (règle 8, D2) : transport.js (import, appel de `masquerM`, `| plafonnerCalcite(…)` sur la ligne de
  la Retenue, ligne `facteurM` : trois lignes de plus que « un appel ») ; veines.js (import et la ligne du flux : fichier
  hors de la liste fermée) ; coeur.js (trois lignes de code, « une ligne » au § 3.5.1) ; charger.js (le bloc C2 du J3,
  13 lignes, sorti dans charger-actes34.js et remplacé par un appel sans condition, alors que le § 4.2 dit « un appel
  d'une ligne quand acte ≥ 3 ») ; corps.js (`natures`, hors liste) ; sites-organe.js et carnet.js (codeur et décodeur,
  imposés par la décision 2) ; lecteur-trame.js et trame.js (une ligne chacun) ; sol.js (`nature`, permis par la ligne
  de mineraux.js au § 3.5.1).

## 5. Défauts

| Gravité | Défaut |
|---|---|
| **Majeur D1** | Sonde et rapport faux sur M1 et M10 : tués par `tests/lignes.test.mjs` (§ 3), que la sonde ne lance pas. Attendu : M1 et M10 jugées aussi sur `--test-name-pattern="J1-04a : 600 s, 3 organismes, K = 3" tests/lignes.test.mjs`, la sonde à code 0, lot-l11-1a.md (§ 2, § 4, § 6) et la ligne du registre corrigés |
| **Majeur D2** | Règle 8 non tenue (§ 4), sans décision. Attendu : une décision du directeur qui accepte ces retouches, ou leur reprise |
| Mineur m1 | Le plafond de la calcite « tous organismes ensemble » n'est essayé par aucune scène à deux organismes (X3 survit) ; la règle n'est pas tranchée |
| Mineur m2 | La remise du prélevé après une restauration n'est pas essayée (X4 survit) : l'essai d'état reprend 300 tics plus loin, jamais au tic suivant |
| Mineur m3 | Branche morte dans `masquerM` (arête « de b vers a ») : jamais prise, donc pas essayable (X1 équivalente) |
| Mineur m4 | `etatJ2.natures` entre dans l'état déclaré alors que le § 3.6.1 finit par « Rien d'autre » ; non dit dans les écarts |
| Mineur m5 | Le cœur hors de V_M met du M au trésor : disque à D = 50 partout (aucune arête de M), acte III, M à 0,8 dans les cellules, graine 1 : trésor de M **0 → 0,0301** en 600 tics (D = 200 : 0 → 0,150) ; script `coeur-hors-vm.mjs`, hors du dépôt. J4-01 (f) (« aucun M n'entre au trésor avant qu'un chemin de D ≥ 100 relie … ») peut en dépendre au Noir |
| Mineur m6 | La refonte de `recalculer` (tests/lignes.test.mjs) cite sa forme d'avant en prose, sans commit ni ligne (règle 2) ; la colonie à trois nutriments n'est pas dite dans les écarts |

## 6. Au directeur

1. **D1** : aucun essai de plus n'est nécessaire pour M1 et M10. Je propose que la tâche corrige la sonde (les essais de
   M1 et M10 complétés par J1-04a à K = 3 de lignes) et son rapport.
2. **D2, règle 8** : je propose d'accepter les retouches telles quelles. Chacune sert un point du cahier : l'absorption
   dans V_M et le plafond de la calcite (transport.js), le flux de M nul que J4-01 (a) lit sur `Qm` (veines.js), la décision
   2 (sites-organe.js, carnet.js), et les natures dans l'état (corps.js). Mesure : l'essai de fusion de `j3` (9dd8541) ne
   donne aucun conflit dans ces fichiers, sauf la ligne d'import de sites-organe.js. Pour charger.js, l'autre voie est de
   rendre le bloc C2 et d'appeler `verifierLieuActes34` seulement à l'acte ≥ 3, comme le dit le § 4.2.
3. **Plafond de la calcite partagé entre organismes** (m1) : je propose de l'adopter (le § 3.8.1 dit « par gisement »),
   dans l'ordre des organismes, avec une scène à deux organismes sur une calcite.
4. **Cœur hors de V_M** (m5) : je propose qu'un cœur ne prenne de M que si sa cellule est dans V_M, ce qui suit la lettre
   de J4-01 (f) et la chronique du Grand bac ; sinon, J4-01 (f) est à relire avant l'étape 2.
5. **`etatJ2.natures`** (m4) : je propose de l'accepter et d'ajouter les natures au § 3.6.1. L'autre voie est de ranger
   la nature dans la fiche du gisement (`monde.etat.gisements[n]`), qui est déjà déclarée.
