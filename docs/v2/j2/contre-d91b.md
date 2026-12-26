# Contre-épreuve du lot de la décision 91 (b)

Contre-épreuve du lot de la décision 91 (b) (cahier du jalon 2, § 0.26), sur j2 à 0261afa (base a7ea052). Rapport
contre-éprouvé : docs/v2/j2/lot-d91b.md. Tout a été rejoué dans une copie propre
(`git worktree add --detach /tmp/contre-d91b 0261afa`). Les avant/après ont été faits dans une copie jetable placée à
chaque commit, et les mutations dans une autre. Les durées sont prises au conteneur partagé, sous `nice -n 19`, avec
d'autres travaux en cours : elles sont **sous charge** et ne valent pas verdict.

**Verdict : renvoyé.** Presque tout est reproduit :

- les essais, chacun avant son code ;
- les mutations, prises toutes les quatre ;
- les 68 tâches GitHub, recomptées ligne à ligne contre les relevés ;
- J2-03, tenu à 240 graines ;
- J2-80, manqué à Premier contact ;
- J2-43 b : allocation divisée par 1,8 à 2,2, toujours manquée ;
- les parties du Scripté, identiques au bit près.

Un point de la décision n'est pas fait : « l'expert apprend […] **les crans qui font des boucles** » (défaut majeur 1).
Le rapport le donne pour fait. Or aucun code et aucun essai ne le portent hors de l'Ouvrage. Sur 12 parties des lieux 2
à 4, l'expert ne règle jamais le cran, ni avant ni après le lot. Il reste aussi quatre défauts mineurs.

## Essais et vérification

| Commande | Résultat |
|---|---|
| `nice -n 19 npm test` (copie propre, 0261afa) | 1 459 essais, 1 453 passent, 6 échouent : coupe de tronc contournée (319), vraie boucle (320), exploration clairsemée (405), les deux famines du tiers lointain (407, 408), trésor à deux nutriments, « base de non-régression prise à 05807ab » (1401). R2 « aucun compilateur » passe dans ce passage. 694,4 s (11 min 35 s) sous charge. |
| Les six, rejoués seuls (`node --test --test-name-pattern=… tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs`) | les mêmes 6 échouent, aucun autre ; 51,3 s sous charge |
| `nice -n 19 npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 182 fichiers, syntaxe correcte » |
| Titres et fins de messages des 15 commits a7ea052..0261afa | tous commencent par « v2 : » et finissent par les deux lignes demandées |
| `git ls-remote origin j2` | 0261afa : le lot est poussé |

## Chaque essai avant son code

`git show --stat` de chaque commit a7ea052..0261afa : les commits d'essais (b60f377, 663bb32, a2ddc98, 90b8b46, 0dd7b88,
5e1c33e) ne touchent que `tests/`, et chaque commit de code vient après. Une seule exception, déclarée (écart 1) :
1bc3b77 étend `ATTENDUS` de l'essai de la suite avec son code, et cite l'ancienne forme. Chaque essai a été rejoué dans
une copie jetable, au commit de l'essai puis au commit du code :

| Essai → code | Au commit de l'essai | Au commit du code |
|---|---|---|
| b60f377 → 4c93b87 (base de l'organisme joué) | échoue : « base, organisme 2, appeler (cible 9559) : ΔA : -0.000050884205431978025 au lieu de 0 » | passe |
| 663bb32 → 1bc3b77 (souche2) | échoue | passe |
| a2ddc98 → 67c34e5 (allocation, 5 essais) | crediterTresor, chaine, sectionSegment échouent ; sommerSegment, renommer passent déjà | 5 sur 5 passent (et à 6766a15) |
| 90b8b46 → 9d399f7 (expert, 3 essais) | 3 échouent : « prix (matière brûlée) : 6.418869720103 au lieu de 1.018869720103001 » ; « Fragilité 0.55, cran 4 : ΔA : 0 au lieu de 0.25 » | 3 sur 3 passent |
| 0dd7b88 → 4a4cf65 (J2-80) | échoue | passe |
| 5e1c33e → 93988f0 (relevés de la nuit 3) | échoue : « 0 !== 13 » | passe |

Aucun essai n'est affaibli, retiré ou renommé. `git diff a7ea052 0261afa -- tests` n'a que des ajouts, plus les deux
entrées d'`ATTENDUS`, dont l'ancienne forme est citée. L'essai de la nuit 2 est intact.

## Mutations (copie jetable, à 0261afa)

| Mutation | Essai qui la prend |
|---|---|
| 1. Signe : `dR += perte.gain` au lieu de `dR -= perte.gain` (expert.js, rendre) | « l'expert ne rend pas une branche qui porte le front d'un Appel » : « graine 4, B1 : ΔR = 132.6 » |
| 2. Ordre : dans `estimerRelie`, `effacerBranche` avant `tenuVivant(…, true)` (objectifs.js) | le même essai : « graine 1, VD1 : ΔA = 0 » |
| 3. Oubli d'état : `brancheRendre` ne remet plus la marque à zéro (`effacer` retiré, rendre.js) | « l'expert rend une Veine en déclin et une Boucle » et « ne rend pas… » (2 échecs sur 38 dans expert et rendre) |
| 4. (en plus) Ordre : `xl` et `xv` échangés dans `ecrireSection` (extraction.js, J2-43 b) | `tests/section-segment.test.mjs`, essai 3 |

## Lecture du diff

- **Aucune donnée de lieu, aucune donnée des rivales, rien de `src/interface/`** : `git diff --stat a7ea052 0261afa --
  src/interface src/logique/lieux/*.json src/logique/rivales` est vide. L'automate à l'écran n'est pas touché.
- **Aucune règle neuve dans le tic.** rendre.js n'ajoute que `brancheRendre`, en lecture seule (elle pose puis efface
  la marque de travail). scenes.js ajoute l'option `souche2`, qui vaut 3 par défaut. coeur.js, lignes.js, extraction.js,
  suivi.js et tableau.js gardent les mêmes opérations dans le même ordre. Contrôle au conteneur : les parties du Scripté
  à a7ea052 et à 0261afa ont été rejouées par `jouerScripte`, avec une empreinte tous les 600 tics :
  - Le détour, graines 1 et 3, 6 000 tics ;
  - Premier contact, graines 1 et 5, 6 000 tics ;
  - La lampe, graine 2, 5 000 tics.

  Les deux sorties sont identiques octet pour octet (`cmp`).
- **Allocations.** Dans le tic, il ne reste que des tampons alloués une fois : `T.credit` passe à 4 places,
  `ACC_CHAINE` et `ACC_SECTION` sont posés au chargement du module, `X.branche` est créé une fois. Les `new Set`,
  `Int32Array(org.n)` et `slice` neufs sont dans l'expert et dans `estimerAvancement`, que seul l'expert appelle
  (`grep estimerAvancement( src`) : ils sont hors du tic.
- **Base de ΔA** (4c93b87) : `{ type: 'rien', org: o }` au lieu de `null`. Pour l'organisme 1, rien ne change : les
  parties de J2-07 sans rendre de la nuit 3 ont les **mêmes empreintes, 20 sur 20 dans chaque lieu**, que J2-07 avec
  rendre de la nuit 2.
- **Verdict de J2-80** (4a4cf65) : il suit la décision 36 mot pour mot (ordre à une graine près, Scripté ≥ 18, naïf qui
  perd ≥ 6 dans deux lieux, aléatoire qui perd ≥ 14 partout, Wilson) ; un lieu incomplet ne passe pas.
- **Relevés** : aucun n'est inventé ni recopié (voir plus bas, recompte contre les journaux de GitHub).

## Batteries sur GitHub, relues par l'API

- Runs 48694055722 (bb80d2d) et 48696586848 (f3115b5), `essais.yml`, branche `essais/batteries-j2`. Les deux sont
  `completed` et `success`. Il y a 65 + 5 tâches, dont 64 + 4 tâches d'essai, toutes en `success`.
- Le code joué : ee2e34c fusionne 4a4cf65 de j2. Entre 4a4cf65 et 0261afa, `src` et `tools` ne diffèrent que par un
  commentaire (64b5358). Entre 4a4cf65 et ee2e34c, ils ne diffèrent que par les crochets `ESSAI_*` de partie.js. Aucune
  tâche de la nuit 3 ne pose de variable `ESSAI_` : `git grep ESSAI_` ne trouve rien dans `essais/jobs/n3*`, et aucun des
  68 journaux ne la contient.
- J'ai téléchargé les 68 journaux (`actions/jobs/<id>/logs`) et repris chaque ligne `@@ <fichier> {…}`. Les 3 810
  lignes des journaux forment exactement le multiensemble des 3 810 lignes des 13 relevés `n3-*`, run par run : aucune
  ligne n'y manque, aucune n'y est en trop.
- Les 68 lignes `resume.txt` donnent 4,631 h (run 1) et 0,430 h (run 2) : **5,061 heures-cœur**. La somme des champs
  `temps` des relevés donne la même chose. Toutes les tranches rendent `code=0`. Je n'ai pas recompté les cumuls des
  nuits 1 et 2 (4,66 et 9,53), déjà contre-éprouvés ; avec eux, le total fait 19,25 sur 40.

## Critère par critère

`nice -n 19 node tools/arene.mjs --agreger docs/v2/j2/batteries/n3-*-run*.jsonl`, puis mes propres lectures des
relevés (`node -e`).

| Critère porté | Ma mesure | Verdict |
|---|---|---|
| L'expert apprend `rendre` (Veine en déclin, Boucle inutile) | Essais 27 sur 27. Sur mes 16 parties de l'expert (Le détour, Premier contact, La lampe, Ouvrage, graines 1 à 4, notions du lieu), rendre est joué dans 15 parties sur 16, de 4 à 43 fois par partie (aucune fois à La lampe, graine 2). Avant le lot (a7ea052), jamais. | **tenu** |
| … le cran à l'Ouvrage | Essai (Fragilité 0,55 : cran 4 réglé ; 0,7 : rien) passé, pris par mutation. Dans mes 4 parties de l'Ouvrage, un seul réglage (cran 2, graine 2). J2-34 : empreintes identiques aux charges fixes, 94 sur 100. | **tenu** (le mécanisme ; l'effet est faible et publié) |
| … **les crans qui font des boucles** | Aucun code et aucun essai hors de l'Ouvrage (`grep -i "boucle\|cycle" expert.js` : rien). Dans mes 12 parties des lieux 2 à 4 (cran ouvert), **0 réglage du cran**, avant comme après le lot. J2-16 : Franc 0,01, Fort 0,03 Boucle. J2-26 : le cran 4 n'est meilleur nulle part. | **non reproduit** (défaut majeur 1) |
| J2-03, même souche, 240 graines | permutée 128/240 = 0,533, Wilson [0,470 ; 0,595] ; tournée 111/240 = 0,4625, [0,401 ; 0,526] : passe (D13). Souches 1 et 3 : 46 et 47 sur 100. Part de biomasse 0,5185 [0,4997 ; 0,5373] et 0,4893 [0,4689 ; 0,5098]. Même vainqueur avec et sans souche commune : 98 sur 100 dans chaque disposition, 0 empreinte identique. | **tenu** |
| J2-43 b, tampons préalloués, essais d'abord, remesure | Les essais d'abord : voir plus haut. Ma remesure (`alloc.mjs --lieu <lieu> --chauffe 2000 --tics 5000 --profil 0`, sous charge), avant (a7ea052) → après (0261afa), seuil entre parenthèses : Le détour 6 232 136 → 2 835 352 o (567,1/tic ; seuil 85 200) ; Premier contact 3 203 336 → 1 498 296 (299,7 ; 59 848) ; La lampe 5 193 504 → 2 926 408 (585,3 ; 66 896). Facteurs 2,20, 2,14, 1,77 (auteur : 1,93, 2,04, 1,85). | **tenu** (le travail) ; J2-43 b **manqué** (de 25 à 44 fois le seuil) |
| Batteries rejouées | 68 tâches, 13 relevés, 3 810 lignes, identiques aux journaux | **tenu** |
| Essai liant npm test aux relevés | vu en échec à 5e1c33e (« 0 !== 13 »), passe à 93988f0 ; l'essai de la nuit 2 est intact | **tenu** |
| batteries.md avant et après | Chaque chiffre de la table « Nuit 3 » sort de mon agrégat. J2-07 détour : 42 → 29 victoires, 27 graines perdues, 14 gagnées. J2-34 : avancement moyen 0,562 → 0,464. J2-80 : 0, 4, 6, 20 ; 0, 8, 15, 17 ; 0, 3, 10, 20. J2-32 expert : 72, 29, 89, 79. J2-36 : 100, 82, 86, 80. J2-38 : 10 sur 10, 98, 90, 93. J2-39 : 0 sur 30. J2-26 : 2, 2, 1, Curiosité 9 et 11. J2-16 : 0,998, 0,01, 0,03 / 0,996. J2-18 b : 119, 140. J2-22 : 3,441. J2-17 : −0,315 / +0,443, 5,5. Les deux formulations de pourcentage sont relevées au défaut mineur 1. | **tenu** |
| Rapport, commit, poussée | lot-d91b.md présent ; origin/j2 = 0261afa | **tenu** |
| J2-80 (manqué, publié) | Premier contact : Scripté 17, aléatoire 8 (12 défaites < 14), naïf 15 ; Le détour et La lampe tiennent chaque ligne | **manqué**, reproduit |
| J2-07, J2-34, J2-26, J2-16, J2-17, J2-18 b, J2-22, J2-32 (manqués, publiés) | voir la ligne batteries.md | **manqués**, reproduits |
| Essais de correction de `rendre` au Détour (copie jetable, non commis) | Les relevés du bloc-notes de l'auteur (`proto-detour*.txt`, 20 graines) donnent 7, 7, 7 et 7 victoires. La « base » rend au bit près les 20 parties de GitHub. Une des trois corrections ne change **aucune** partie (0 empreinte différente de la base). Les deux autres en changent 5 et 16. | **non vérifiable** dans le dépôt (scripts non commis) ; voir le défaut mineur 3 |

## Défauts

### Majeur

1. **« Les crans qui font des boucles » ne sont pas faits, et le rapport les donne pour faits.**
   - *Ce que dit la décision.* La décision 91 (b) nomme trois choses : « l'expert apprend `rendre`, les crans qui font des
     boucles, et le cran à l'Ouvrage ».
   - *Ce que dit le rapport.* lot-d91b.md, table « Fait » : « L'expert apprend `rendre` (…), les crans, le cran à
     l'Ouvrage | **fait** ». Les preuves qu'il cite (90b8b46, 9d399f7) ne couvrent que rendre et l'Ouvrage.
   - *Ce que fait le code.* Le diff d'expert.js ne touche pas la valeur du cran hors de l'Ouvrage. Le seul ajout porte sur
     `estimerOuvrage`.
   - *Reproduction.* Script `cd91b-commandes.mjs` : l'expert joue Le détour, Premier contact et La lampe, graines 1 à 4,
     jusqu'à la fin du lieu, avec les notions du lieu. Je compte les commandes qu'il soumet : 0 `regler cran` sur 12
     parties, à 0261afa comme à a7ea052.
   - *Ce qui est attendu.* Ce point de la décision est fait, essai d'abord. Ou bien, si la valeur des boucles hors de
     l'Ouvrage demande une règle ou une estimation que le cahier ne donne pas, le rapport l'écrit « non fait » et l'envoie
     au directeur avec cette mesure (pour la décision 91 c), au lieu de « fait ».

### Mineurs

1. **Deux pourcentages de matière mal nommés.**
   - *Le détour.* Le rapport écrit « matière −28,8 % ». C'est la perte de J2-07, (M_avec − M_sans)/M_avec. La matière
     moyenne passe de 466,4 (sans rendre) à 362,2 (avec) : une baisse de 22,3 %.
   - *La lampe.* « +12,8 % » est de même le gain rapporté à M_avec. La matière moyenne passe de 122,7 à 140,7 : une
     hausse de 14,7 %.
   - *Ce qui est attendu.* Écrire « perte de J2-07 −0,288 » ou bien « −22,3 % ».
2. **6766a15 n'a pas d'essai vu en échec.**
   - Les essais de sommerSegment et de renommer passaient déjà à a2ddc98. Les essais de chaine, sectionSegment et
     crediterTresor passaient dès 67c34e5.
   - 6766a15 change donc sommerSegment, sommerNoeud, renommer, empreinteDe et les primitives sans qu'aucun essai ne
     tombe avant lui. Seule la mesure d'`alloc.mjs` le motive.
   - L'auteur le dit pour sommerSegment et renommer, mais n'en fait pas un écart.
   - *Ce qui est attendu.* Un écart déclaré, ou un essai qui mord : par exemple, une allocation nulle après un
     changement de monde dans le même processus, la cause qu'il décrit.
3. **« Trois corrections, 7 sur 20 chacune » cache qu'une correction n'agit pas.**
   - Un des trois relevés de la copie jetable rend au bit près les 20 parties de la base.
   - Cette correction n'a donc rien changé : elle ne s'est jamais déclenchée, ou elle était mal posée.
   - Le rapport au directeur la compte comme un essai.
   - *Ce qui est attendu.* Le dire, ou la rejouer. Les scripts ne sont pas commis (limite déclarée).
4. **J2-03 « même souche » est une course, pas un duel, et seuls les commentaires le disent.**
   - Deux organismes de même souche ne se touchent pas : ni contact, ni Morsure, ni merci (décision 52, commentaire de
     scenes.js).
   - J2-03 tenu mesure donc la symétrie d'une course.
   - batteries.md et lot-d91b.md ne l'écrivent pas. Le directeur doit le lire là où il juge.

## Au directeur

- Le défaut majeur 1 renvoie le lot. Sa correction la plus courte n'écrit aucun code. Elle corrige lot-d91b.md :
  « crans qui font des boucles » passe en « non fait », avec la mesure (0 réglage du cran sur 12 parties des lieux 2 à
  4, J2-16 et J2-26). La valeur des boucles hors de l'Ouvrage est ensuite renvoyée à la décision 91 (c), à côté de
  J2-16, J2-18 b et J2-34, comme l'auteur le propose déjà pour J2-34.
- Les autres points « au directeur » de l'auteur sont appuyés par mes mesures :
  - rendre au Détour : 42 → 29 victoires sur 100 ;
  - J2-80 à Premier contact : 17 et 8 ;
  - J2-24 à Premier contact : 0,354 ;
  - J2-43 b : de 25 à 44 fois le seuil, sous charge ;
  - J2-03 : effet de position 0,5185 contre 0,4893.

## Ce qui a servi

Les scripts suivants sont dans le bloc-notes de la session, non commis :

- `cd91b-compare.mjs` : journaux contre relevés, heures-cœur ;
- `cd91b-identite.mjs` : empreintes du Scripté avant et après ;
- `cd91b-commandes.mjs` : commandes de l'expert.

Toutes les autres commandes sont citées dans les tables.
