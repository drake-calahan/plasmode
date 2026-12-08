# Contre-épreuve du lot 0b « structures et observateur » (J2), quatrième passage

**Libellé de l'agent : contre-epreuves** (P13, § 0.3 et décision 40 du § 0.8). Cet agent n'a codé aucun des lots 0a, 0b,
R ou E, ni aucune de leurs corrections.

- **Objet** : la branche j2-structures à `6e02fdd`, c'est-à-dire les corrections faites après la contre-épreuve
  `c688ab8` (commits `67542c4`, `677a02c`, `64c2ccc`, `aa029df`, `443dd5f`, `6e02fdd`), avec le rapport
  docs/v2/j2/lot-0b.md, § 13. Ce document remplace celui de `c688ab8`. Les verdicts du troisième passage sur les critères
  que ces commits ne touchent pas (J2-14 a, c à e, J2-19 b, J2-20, J2-25, premiers passages de la tâche 7, options des
  replis) sont repris tels quels. Les commits ne changent ni leurs fichiers ni leurs outils (`git diff --stat c688ab8
  6e02fdd` : extraction.js, installation.js, sites.js, tissus.js, travail.js, deux fichiers d'essais et deux documents).
- **Copies** : copie propre `git worktree add --detach /tmp/contre-j2-0b 6e02fdd`. Une copie jetable au même commit
  sert aux mutations et à l'historique. Deux extractions par `git archive` servent, l'une (`6e02fdd`) à faire tourner
  `npm test` en boucle comme charge, l'autre (`c688ab8`) de témoin d'avant les corrections. Toutes sont retirées à la fin.
- **Méthode** : le § 7.1 du cahier. Chaque chiffre ci-dessous vient d'une commande lancée pour cette contre-épreuve.
- **Charge** : 4 cœurs partagés avec d'autres agents. Toute mesure de temps et tout essai d'allocation sont **sous
  charge** (moyenne sur une minute de 5,9 à 15,2) et n'ont pas valeur de verdict de temps.

## Verdict : **renvoyé**

Les corrections font ce que dit le rapport. Les deux essais déterministes de R2 échouent sur le code d'avant avec les
chiffres annoncés, au chiffre près, et passent après. Chaque correction tue sa propre signature. Les structures sont les
mêmes octet pour octet. L'essai de J2-14 (b) tue la mutation C5. `npm test` donne exactement les comptes publiés.

Le lot reste renvoyé, pour trois raisons :

1. **R2 n'est toujours pas à 30 sur 30** (défaut 1, bloquant). Dans la **première** série de 30 essais sous charge, un
   essai échoue (essai 15, charge 10,95), avec une signature **nouvelle** : « médiane 32 octets par passe sans
   événement ». Les 85 essais suivants passent, et 51 parties de ma sonde aussi. La tâche 1 compte un seul échec comme un
   défaut, et la décision 48 exige 30 sur 30.
2. **J2-15 (règle) n'est pas tenu** tel que le cahier l'écrit (défaut 2, majeur, en attente d'arbitrage). L'auteur le
   cote désormais « en attente d'arbitrage » et non plus « atteint ». C'est juste, mais le critère porté reste non
   reproduit.
3. **`npm test` échoue sur 21 essais** (défaut 3, majeur, hors des fichiers de 0b) : les 4 de la dette et 17 autres, tous
   dans des fichiers d'autres lots.

## Verdict par critère porté (§ 7.3)

| Critère | Verdict | Constat (commande) |
|---|---|---|
| R2 (tâche 1, décision 48) : zéro allocation de la passe, 30 fois de suite sous charge, aucun échec | **non reproduit** (défaut 1) | Charge : `while :; do nice -n 19 npm test; done` dans l'extraction `git archive 6e02fdd`. Dans la copie propre, 115 fois de suite `nice -n 19 node --test --test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs`. Essais 1 à 30 (charge 6,35 à 14,49) : **1 échec**, à l'essai 15 (charge 10,95), « médiane 32 octets par passe sans événement ». Essais 31 à 60 (charge 7,54 à 10,71), 61 à 90 (5,91 à 13,1) et 91 à 115 (11,6 à 15,2) : 0 échec. En plus, 51 parties de ma sonde (le même script de partie, avec la liste des passes qui allouent) : 0 en défaut, 3 passes non nulles à chaque fois, toutes avant la 22e. |
| R2, part déterministe `tracer` (`--turbo-filter=-tracer`) | **tenu** | Essai neuf de `67542c4`. Sur le code de `c688ab8` : « 98 passes sans événement sur 261 allouent encore après la 300e (2048 octets en tout) », comme annoncé. Sur le code de `64c2ccc` : il passe. À la tête : il passe. |
| R2, part déterministe `fragments` (`--turbo-filter=-fragments`) | **tenu** | Essai neuf de `677a02c`. Sur le code de `c688ab8`, et encore sur celui de `64c2ccc` : « 165 passes sans événement sur 596 allouent encore après la 300e (19520 octets en tout) », comme annoncé. À la tête : il passe. |
| R2, `lier` (passage précédent) | **tenu** | `tests/structures-moteur.test.mjs` : 6 sur 6 à la tête (29,7 s, sous charge). |
| R2 : mêmes structures avant et après | **tenu** | Ma sonde hache les longueurs de tous les segments à chaque passe et le texte de chaque événement, sur 1 000 passes. Valeurs identiques entre `c688ab8` et `6e02fdd` : scène jeu, graines 7, 8 et 9 (302, 319, 339 événements) ; scène obstacle, graines 7, 8 et 9 (336, 304, 333 événements). `tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9` : sortie identique à l'octet (md5 égal). |
| J2-14 (b) : l'accumulateur lit le \|Qm\| figé du couloir | **tenu** (défaut 4 du passage précédent levé) | L'essai neuf de `443dd5f` passe à la tête. Sous la mutation C5 (`s += q` au lieu de `s += f >= 0 ? f : q`, observateur.js:258), il échoue : « T1 : 372 contre 93 (\|Qm\| du tic : 372) », 16 réussis et 1 échec. |
| J2-14 (a, c, d, e), coût | inchangés (troisième passage) | `observateur.test` passe dans `npm test`. Le fichier prend 18,0 s (copie jetable, sous charge), pour 4 s au cahier (défaut 7, au directeur). |
| J2-15 (règle) : surcoût de la lampe rangé en Entretien | **non reproduit** (défaut 2) | Le code de l'observateur et du tissu n'a pas changé depuis `c688ab8`. Mesure du passage précédent, reproduite à l'identique par l'auteur : entretien −1,725, pertes +5,330, recyclé +7,995. Le rapport cote désormais le critère « en attente d'arbitrage » (§ 13.2). |
| J2-04, part de 0b | **tenu** pour la part de 0b ; J2-04 (a, b) **non reproduit** (0a) | Dans `npm test`, les essais 637 et 638 (tests/ordre.test.mjs) échouent toujours. La scène contact est un fichier de 0a. |
| J2-19 (b), J2-20 (a, b, c), J2-43d, J2-25 (premier passage), options des replis Cadran et Veines | **tenu**, repris du troisième passage | Fichiers et outils non touchés par les commits jugés. Les essais de structures.test, structures-suivi.test et apercus.test passent dans `npm test`. |
| J2-16, J2-17, J2-18 (b), J2-22 : premiers passages | publiés (non jugés, § 7.1) | `tools/murray.mjs --graines 1` donne toujours α = 4,1126. |
| Replis `moyeu` et `etalee` | **non livrés** (défaut 5, au directeur) | Inchangé. Le point d'appel est dans veines.js (0a), et `etalee` n'est pas spécifiée. |
| `npm run verifier` | **tenu** | « vérification : 159 fichiers, syntaxe correcte ». |
| `npm test` n'échoue que sur les 4 essais de la dette | **non reproduit** (défaut 3) | Voir la section « npm test ». |

## Tests avant le code (historique, `git log -p c688ab8..6e02fdd`)

| Commit d'essais | Constat au commit d'essais (code de `c688ab8`, identique) | Commit de code |
|---|---|---|
| `67542c4` essai R2 « tracer » | échoue : 98 passes sur 261, 2 048 octets | `64c2ccc` (extraction.js seul) |
| `677a02c` essai R2 « fragments » | échoue : 165 passes sur 596, 19 520 octets ; il échoue encore sur le code de `64c2ccc` | `aa029df` (installation, sites, tissus, travail) |
| `443dd5f` essai de J2-14 (b), « couloir figé » | passe sur le code. C'est un trou d'essai, sans code, et la mutation C5 le fait échouer. | aucun |

- Les quatre commits de code ne modifient aucun essai (`git show --stat`).
- Les diffs des essais ne contiennent que des ajouts : aucun essai n'est affaibli, sauté ou renommé, et aucun seuil n'est
  recalé.
- Ce passage respecte l'ordre « écrit avant, vu en échec, commis avant ». Le défaut 6 du passage précédent (`92256ea`)
  reste dans l'historique, qui n'est pas réécrit. La preuve par mutation M-b a été reproduite au passage précédent.

## Preuves par mutation (copie jetable à `6e02fdd`, chaque fichier rendu après, `git status` vide)

| Mutation | Essais lancés | Résultat |
|---|---|---|
| Correction `64c2ccc` retirée (code de `c688ab8`) | structures-moteur, motif « tracer\|fragments » | **tuée** : 2 échecs |
| Correction `aa029df` retirée (code de `64c2ccc`) | idem | **tuée** : 1 échec (« fragments ») |
| C5 (passage précédent) : `s += q` | observateur.test | **tuée** : 1 échec (« T1 : 372 contre 93 ») |
| **Mien, signe (a)** : `dxc = qcv % L + gX[gcv]` au lieu de `− gX[gcv]` (extraction.js, `sectionSegment`, distance au centre d'un site) | structures, section-segment, murray, structures-suivi, lignes, fragment, textes-structures, structures-parties | **survit** : 94 sur 94. Voir la remarque 1. |
| **Mien, signe (b)** : `return X.celNourrie[c] !== 1` au lieu de `=== 1` (sites.js, `celluleNourrie`, note de la passe inversée) | fragment, structures, structures-suivi | **tuée** : 1 échec, « structures : fragment isolé (bouture) » |
| **Mien, ordre** : `X.stPasse++` déplacé après `majSites` et `etatSites` (installation.js, `preparer`) : la note de la passe porte le numéro de la passe précédente, et `fragments` relit les réserves | structures-moteur, motif « lier\|tracer\|fragments » | **tuée** : 1 échec, « fragments », « 39 passes sans événement sur 596 allouent encore après la 300e (12736 octets en tout) » (l'ancienne signature) |
| **Mien, oubli d'état déclaré** : `monde.qmFige = new Float64Array(monde.D.length).fill(-1)` au lieu de `champ(monde, 'qmFige', …)` (observateur.js) | observateur.test, etat.test | observateur.test passe. **Tuée** par etat.test : 1 échec, n° 10 (« des exclus ne sont pas dans l'instantané ») |

**Remarque 1 (mutation de signe survivante, mineure).** J'ai compté les passages par la branche `AU_CENTRE` de
`sectionSegment` (un compteur provisoire, retiré ensuite) :

- Elle n'est **jamais** prise dans les fichiers d'essais lancés ci-dessus.
- Elle n'est pas prise non plus sur 1 000 passes de la scène jeu (graines 1, 3, 5 et 7) ou de la scène obstacle
  (graines 7 à 9), alors que `tracer` y crée de 5 492 à 6 178 liens vers des sites par partie. Ces liens sont tous fondus
  dans leur nœud avant `sectionSegment`.
- Elle est prise dans `tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9`, mais la sortie de l'outil y est
  identique avec et sans la mutation.

La longueur au centre d'un site n'a donc, sur tout ce que j'ai joué, aucun effet observable. Le code d'avant
(`auCentre`) avait le même trou. Ce n'est pas un défaut de la correction, qui garde la formule à l'identique (structures
identiques plus haut). Mais aucune garde n'existe sur ce chemin : un essai dessiné le fermerait (défaut 8, mineur).

## Lecture du diff (`git diff c688ab8 6e02fdd -- src tests`)

- **Déterminisme** : ni `Date`, ni `Math.random`. `celNourrie` et `celNourrieSt` sont des tampons de travail dans
  `monde.travail.structures`. La note est posée par `etatSites` au début de la passe (dans `preparer`) et lue par
  `fragments` dans la même passe, sur les mêmes réserves. Une cellule sans note de la passe relit ses réserves, comme
  avant. Le résultat ne dépend que de la passe en cours : il n'y a pas d'état caché.
- **Exactitude de `AU_CENTRE`** : `tracer` range `sA = a` (proto-nœud dont `pnCell[a] = q`) et `sB = gNoeud[g]` (dont
  `pnSite = g`, extraction.js:404). `sectionSegment` lit `pnCell[pa]` et `pnSite[pb]`, donc la même cellule et le même
  site que l'ancien `auCentre(X, g, q)`, en Float64 comme `sLen`. `sLen[k]` est lu avant toute écriture de `sLen[w]`
  (w ≤ k). La marque −1 ne peut pas être une vraie longueur.
- **Copie par mots de 16 bits** : `cSx`, `cSy` et `cA` sont des Float64Array (travail.js:17). Les quatre mots copiés
  forment le décimal entier, et la copie se fait dans le même ordre d'octets.
- **Remise à zéro au tour du tampon** : `celNourrieSt` est remis à zéro avec `gMarque` quand `stPasse` dépasse
  `STAMP_MAX` (2³⁰). C'est correct, et hors d'atteinte des essais.
- **Allocations** : les deux tableaux neufs sont alloués à la construction de `Travail` (N octets et 4·N octets). Aucune
  allocation par passe n'est ajoutée, et les deux vues de 16 bits sont créées à la construction.
- **Tests affaiblis ou seuils recalés** : aucun.
- **Fichiers d'autres lots** : aucun n'est touché.

## `npm test` et `npm run verifier`

- `nice -n 19 npm test` dans l'extraction `git archive 6e02fdd` (premier tour de la boucle de charge, 9 min 38 s sous
  charge) : **1 008 essais, 987 réussis, 21 échecs**, 0 annulé, 0 sauté, 0 à faire. Mêmes comptes que le § 13.3.
  - Les 4 de la dette (décision 31) : n° 206 (coupe d'une vraie boucle), 265 et 266 (famine, graines 1 à 5 et 1 à 20),
    977 (trésor à deux nutriments).
  - Les 17 autres : fantôme de carte, champ 30 (23) ; contact J2-01 a, b, c, d et f, souche touchée, instantané au
    contact (153 à 156, 158 à 160) ; J2-08 h (204) ; marques 17 et 5 (533, 540) ; J2-04 a et b (637, 638) ; adaptateur
    et pilote (663, 664) ; rivales au tic ≡ 2 et duelMiroir `sansTache` (738, 761).
  - Aucun échec dans un essai d'un fichier du lot 0b. observateur.test, structures-moteur.test et apercus.test passent.
- `nice -n 19 npm run verifier` (copie propre) : « vérification : 159 fichiers, syntaxe correcte ».

## Défauts

1. **Bloquant — R2 n'est pas à 30 sur 30** (tests/structures-moteur.test.mjs, essai « une partie neuve » ;
   src/logique/structures/).
   - **Reproduction** : extraire `git archive 6e02fdd` dans une autre copie et y faire tourner
     `while :; do nice -n 19 npm test; done`. Dans la copie propre, lancer en boucle
     `nice -n 19 node --test --test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs`.
   - **Constat** : sur 115 essais, 1 échec, à l'essai 15 de la première série de 30 (charge 10,95, à 17:32:52, pendant
     que `npm test` tournait à côté). Le message est « médiane 32 octets par passe sans événement » : plus de la moitié
     des quelque 850 passes sans événement allouaient 32 octets. Cette signature est neuve : ce n'est ni « 267 passes,
     6 144 octets » (auCentre) ni « 39 passes, 12 736 octets » (fragments), qui sont corrigés.
   - Je n'ai pas su la reproduire. `--concurrent-recompilation-delay` de 5 à 30 ms (11 parties) et 51 parties de ma
     sonde sous charge de 6,6 à 15,2 sont toutes passées.
   - **Attendu** : 0 échec sur 30, à chaque série (décision 48 ; « un seul échec étant un défaut », tâche 1).
   - **Proposition** : que l'essai écrive, en cas d'échec, la liste des passes qui allouent et leurs octets, comme ma
     sonde. La signature « médiane 32 » sera alors attribuable dès sa prochaine apparition. On peut ensuite chercher la
     fonction par `--trace-deopt` et `--trace-opt` sous charge, sans relâcher l'assertion.
2. **Majeur — J2-15 (règle) : le surcoût de la lampe n'est pas rangé en Entretien** (observateur.js, regles.js ; tissu.js
   de 0a).
   - **Reproduction et constat** : ceux de la contre-épreuve `c688ab8`. Le code n'a pas changé, et l'auteur reproduit
     les mêmes chiffres (−1,725, +5,330, +7,995).
   - **Attendu** : l'arbitrage du directeur entre les deux propositions du § 13.2, puis un essai qui suit la règle
     choisie. Le cahier se contredit (§ 3.11 contre § 3.10.11 et J2-15), donc le lot ne peut pas le trancher seul.
3. **Majeur — `npm test` échoue sur 17 essais hors de la dette** (décision 31).
   - **Reproduction** : la section « npm test ».
   - **Constat** : aucun de ces échecs n'est dans un fichier de 0b. Ils viennent des fichiers de 0a, E, P et R. J2-04
     (a, b), que 0b porte avec 0a, en fait partie.
   - **Attendu** : les 4 de la dette au plus, sur la branche rendue.
   - **Proposition** : renvoyer chaque échec au lot qui possède le fichier (liste du § 13.3, que je reproduis), et rejouer
     J2-04 quand la scène contact refera du contact.
4. *(levé)* La lecture du \|Qm\| figé est gardée : la mutation C5 est tuée.
5. **Mineur — replis `moyeu` et `etalee` non livrés** : inchangé, au directeur (§ 13.5 du rapport).
6. *(historique, non réparable)* L'essai écrit après son code dans `92256ea` est reconnu. Ce passage respecte l'ordre.
7. **Mineur — coût de J2-14** : observateur.test prend 18,0 s sous charge, pour 4 s au cahier. Il est au directeur, et
   aucun seuil n'est touché.
8. **Mineur (neuf) — la longueur au centre d'un site (`AU_CENTRE`) n'est gardée par aucun essai**
   (src/logique/structures/extraction.js, `sectionSegment`).
   - **Reproduction** : la mutation de signe (a) laisse passer tous les essais des structures.
   - **Attendu** : un cas dessiné où un bout arrêté sur une cellule-nœud contre un site n'est pas fondu, avec une
     longueur égale à la distance au centre du site.

## Au directeur (constats et propositions de la contre-épreuve)

1. **R2** : les deux causes annoncées sont réelles, corrigées et gardées par des essais déterministes. Il reste un échec
   sur 115, sous une signature neuve (« médiane 32 octets »). Proposition : le lot 0b instrumente l'essai (liste des
   passes qui allouent en cas d'échec) et poursuit, sans relâcher l'assertion. Si la cause reste introuvable, c'est au
   directeur de dire si un échec sur plus de 100 sous une charge de 11 suffit.
2. **J2-15** : trancher la ligne du surcoût de la lampe (proposition (a) ou (b) du § 13.2 du rapport) avant la batterie
   de L.
3. **npm test** : les 17 échecs hors de la dette vont aux lots 0a, E, P et R. J2-04 (a, b) est à rejouer à la
   contre-épreuve de 0a ou de L.
4. Les premiers passages de J2-16, J2-17, J2-18 (b) et J2-22 sont publiés. Je ne les juge pas (§ 7.1).
