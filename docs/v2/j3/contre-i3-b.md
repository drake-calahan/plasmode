# Seconde contre-épreuve de la tâche I3 du J3 (I3-1)

**Tâche éprouvée.** Les corrections d'I3 après sa première contre-épreuve (contre-i3.md, commit acad803, « non tenu » :
majeur D1, mineurs m1 à m7). Rapport de l'auteur : lot-i3.md § 8. Commits, dans l'ordre
(`git log --oneline acad803..a00da63`) :
- 0de0b65, essais seuls (`tests/gestes-acte2.test.mjs`, `tests/refus-acte2.test.mjs`, `tests/pioche-acte2.test.mjs`, la
  fumée de `tests/outils-diagnostic.test.mjs`) ;
- 321610b, code (`src/interface/textes/acte1.js` : NOMS_ALLELES porte le lot de l'acte II) ;
- d8fed5b, outil (`tools/sondes/mutations-i3.mjs` : C4, C5, C6, C9, C10, N1) ;
- a00da63, rapport et registres (`lot-i3.md` § 1, § 2, § 5, § 8 ; `taches.md`, `criteres.json`, `criteres.md`).

`git show --stat` : 0de0b65 ne touche que `tests/` (98 lignes ajoutées, 2 ôtées) ; 321610b ne touche que `acte1.js`
(7/1) ; d8fed5b ne touche que l'outil (16/1). Les deux lignes ôtées des essais sont l'import de `nomCarte` (élargi à
`nomAllele`) et l'assertion de la fumée S1 à D2, refondue une fois avec sa forme d'avant citée en commentaire. Aucun
essai n'est sauté, renommé ni retiré. Les quatre messages commencent par « v2 : » et finissent par les deux lignes
demandées.

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante.
Décision 103 : « R3 … → R4 (Phage) → I3 (avec 96 d, f, g, j et 97 e), puis L2 et I5-dédale ». L'auteur n'a refusé aucun
défaut. J'ai cherché aux § 0.9 à 0.18 (décisions 58 à 103) ce qui toucherait m6 (J3-92) et m7 (DUREE_REFUS,
RAYON_SITE) : rien ne les tranche. Le § 2.7 du cahier range J3-92 aux lots « I1 à I4 », et sa mesure est
`tests/controle-acte2.test.mjs` (neuf), « une par case de la table du § 3.3 … et par ligne neuve des gestes sans étape ».
La proposition de l'auteur (I4 écrit aussi les lignes d'I1 à I3) reste donc dans le cadre du cahier ; elle va au
directeur.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I3.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-i3-b, à a00da63 : la copie propre (npm test, verifier, registres) ;
- /tmp/contre-i3-b-mut : la copie jetable. Elle est d'abord à 0de0b65 (essais neufs sur le code d'avant), puis à 22db0ac
  (m5), à acad803 (m3 avant le code), à 0de0b65 et d8fed5b (la fumée), enfin à a00da63 (les mutations, une à la fois ;
  `git status --short` vide après chaque série).

Mes sondes restent au scratchpad de la session, dossier `ci3b/` : `muter.mjs` (une substitution, refusée si le motif
n'est pas unique), les relevés `npmtest.log`, `verifier.log` et `sonde.jsonl`. Toute durée est prise au conteneur,
**sous charge** (4 cœurs partagés), sous `nice -n 19`.

**Verdict : tenu.** D1 est corrigé comme la première contre-épreuve le demandait : un essai commis seul (0de0b65) fait
suivre la feuille du site à sa ligne, et il échoue sous C5 et sous C6. m1 à m7 sont corrigés : chaque essai neuf a été
commis seul avant son code ou son outil, celui de m3 a été vu échouer sur le code d'avant, et ceux de D1, m1 et m2 sous
la mutation qui survivait. La sonde de l'auteur prend ses 23 mutations. Un mineur neuf (n1) : une forme de mutation à
moi sur le même suivi survit à 157 essais (§ 2). Aucun défaut bloquant ni majeur ne reste.

## 1. Les défauts de la première contre-épreuve

| Défaut | Reproduction rejouée | Essai, vu en échec avant la correction | Mutation de la correction | Verdict |
|---|---|---|---|---|
| D1 (majeur) : le suivi de la feuille par sa ligne du champ 41 sans essai | à 0de0b65 (code d'avant), sans mutation : gestes-acte2 14 sur 14, refus-acte2 3 sur 3 (le code était juste) | « J3-88 (suivi, contre-i3 D1) », 0de0b65 | C5 : `not ok 13 - J3-88 (suivi, contre-i3 D1)`, 1 sur 14 ; C6 : de même, 1 sur 14 ; à moi, X2 (le genre changé en perdant la piste) et X3 (la garde `l === null` ôtée) : 1 sur 37 chacune | corrigé |
| m1 : gardes C9 (Sphincter actif) et C10 (site déjà soigné) sans essai | idem | « J3-91 (gardes, contre-i3 m1) », 0de0b65 | C9 : `not ok 14`, 1 sur 14 ; C10 : `not ok 14`, 1 sur 14 | corrigé |
| m2 : « le dernier refus du tic » sans essai | idem | « J3-95 (contre-i3 m2) », 0de0b65 | C4 : `not ok 3`, 1 sur 3 | corrigé |
| m3 : « Exclue avec Métabolisme » | à acad803, la commande de contre-i3 rend « Exclue avec Métabolisme » ; à a00da63, « Exclue avec Métabolisme · Phototrophe » | à 0de0b65, pioche-acte2 : `not ok 4`, `expected: 'Exclue avec Métabolisme · Phototrophe'`, `actual: 'Exclue avec Métabolisme'` (1 sur 4) | N1 (sonde) : 1 sur 4 ; les 21 allèles d'ALLELES rendent « Locus · nom » (relevé ci-dessous) | corrigé (code 321610b, après l'essai) |
| m4 : `verif-j3 --taches` rouge | à a00da63 : `"ok": true`, `"violations": []` ; attentes P0-2 et I3-1 (cette seconde contre-épreuve) | — (registre) | — | corrigé |
| m5 : relevé « 5 sur 5 » de 22db0ac | à 22db0ac : `# tests 4`, `# pass 0`, `# fail 4`, « does not provide an export named 'DUREE_REFUS' » ; lot-i3.md § 1 l. 20 l'écrit ainsi, forme d'avant citée | — (rapport) | — | corrigé |
| m6 : J3-92 non dit | `grep -n J3-92 lot-i3.md` : § 2 point 9 (l. 116), § 5 point 11 (l. 182) ; `tests/controle-acte2.test.mjs` n'existe toujours pas | — | — | corrigé par la première branche de l'attendu (« Name J3-92 in § 2 of the report ») ; les lignes vont au directeur |
| m7 : DUREE_REFUS et RAYON_SITE non portés | § 5 points 9 (l. 175) et 10 (l. 179), chacun avec une proposition | — | — | corrigé |

**Relevé de m3** (à a00da63, `nomCarte(a.locus, a.allele)` pour chaque allèle d'`ALLELES`) : Plasticité · Maillée,
Fidèle, Tranchante ; Rythme · Tachycarde, Bradycarde, Arythmie ; Largeur · Filamenteuse, Nappe, Éclaireuse ; Paroi ·
Chitineuse, Mucilage, Pigmentée ; Métabolisme · Fermentation, Charognard, Phototrophe ; Mémoire · Empreintes longues,
Horloge interne, Accoutumance vive ; Conduction · Quorum ; Reproduction · Anastomose, Autotomie. 21 noms, chacun égal au
nom de la logique ; l'essai neuf vérifie aussi que les cases hors du lot (allèles du J4) rendent `null`.

**Ordre essai puis code**, rejoué dans la copie jetable :
- à 0de0b65 (essais neufs, code d'avant) : pioche-acte2 `# tests 4`, `# fail 1` (m3) ; gestes-acte2 14 sur 14 et
  refus-acte2 3 sur 3 (D1, m1, m2 : le code était juste, les essais sont éprouvés par mutation) ;
- la fumée de l'outil : à 0de0b65, `node --test --test-name-pattern=mutations-i3 tests/outils-diagnostic.test.mjs` rend
  1 essai, 1 échec ; à d8fed5b, 1 sur 1.

Les mutations C4, C5, C6, C9 et C10 appliquées à 0de0b65 avec les motifs exacts de la sonde (même résultat que
ci-dessus). Elles survivaient à acad803, d'après contre-i3.md (0 sur 37, 0 sur 35, 0 sur 12, 0 sur 2) : les essais
neufs sont donc ce qui les prend.

## 2. Mutations

**De l'auteur** : `nice -n 19 node tools/sondes/mutations-i3.mjs /tmp/contre-i3-b-mut --json` (copie à a00da63), code
0, **23 sur 23 prises** : S1 à S4 1 sur 14 ; S5 2 sur 23 ; S6 1 sur 7 ; P1, P2, P3, P5 1 sur 4 ; P4 2 sur 4 ; P6 3 sur
4 ; R1 1 sur 3 ; R2, R3 2 sur 3 ; D1 2 sur 7 ; D2 1 sur 23 ; C4 1 sur 3 ; C5, C6, C9, C10 1 sur 14 ; N1 1 sur 4. C'est
le tableau de lot-i3.md § 8.4, au chiffre près.

**À moi**, sur le suivi de la feuille (`controle.js`, `trame`, l. 501-505), avec gestes-acte2 et feuilles-acte2 (37
essais) :

| Id | Mutation | Résultat |
|---|---|---|
| X1 | `l.etat <= ETATS_SITE.mur` → `l.etat < ETATS_SITE.mur` (un site mûr passe à « organe » à la trame suivante) | **survit** : 0 sur 40 (gestes, feuilles, refus), puis 0 sur 157 sur les 17 fichiers d'essais qui importent `controle.js` ou `ecran-j2.js` |
| X2 | au passage à « organe », la feuille refaite sans sa piste ni sa place | prise, 1 sur 37 (« J3-88 (suivi, contre-i3 D1) ») |
| X3 | `if (l === null \|\| …)` → la garde `l === null` ôtée | prise, 1 sur 37 (même essai) |

### n1 (mineur, neuf) : la feuille d'un site mûr qui reste celle du site n'a pas d'essai

lot-i3.md § 1.2 dit : la feuille « passe de « site » à « organe » quand le site est voué ». L'essai neuf de D1 ouvre la
feuille du site mûr, puis passe tout de suite à une trame où la ligne est à l'état 2. Aucun essai ne joue une trame où
la ligne reste mûre sous une feuille ouverte. Sous X1, la feuille d'un site mûr devient celle de l'organe à la trame
suivante, et [Vouer] est refusé (la garde de `case 'vouer'` exige `feuille.genre === 'site'`, l. 706). En jeu, les trames
arrivent 10 fois par seconde : le geste principal du lot ne passerait plus, et la suite resterait verte.

Reproduction (sonde jetable, ajoutée puis ôtée dans la copie à a00da63) : sur le banc `bancSites()` de gestes-acte2,
`b.toucher(9, 3); b.trame();` puis la feuille et `b.ctl.bouton('vouer', 0)`. Sans mutation : `site 1 2 vouer: true`.
Sous X1 : `organe 1 2 vouer: false`. Les 157 essais des 17 fichiers qui lisent le contrôle passent sous X1
(`nice -n 19 node --test --test-concurrency=1 …`).

Attendu : dans l'essai « J3-88 (suivi, contre-i3 D1) » ou un essai voisin, une trame sans changement entre le toucher
et l'assertion `['site', 1, 2]`, puis [Vouer] accepté après cette trame ; vu échouer sous X1, et X1 ajoutée à
`mutations-i3.mjs`. Le code est juste ; c'est un trou d'essai sur une borne du mécanisme que D1 visait, pas sur ce que D1
demandait (C5 et C6 sont prises). Je le classe mineur pour cela, au lot suivant qui touche gestes-acte2 (I4, ou la
paire 4 d'I3).

## 3. Suite, vérificateur, registres, CI

- `nice -n 19 npm test` (copie propre, a00da63) : `# tests 2054`, `# pass 2048`, `# fail 6`, `# cancelled 0`,
  `# skipped 0`, `# todo 0`, `# duration_ms 1026055` (≈ 17,1 min, sous charge). Les six échecs sont ceux de la dette :
  426 (coupe de tronc contournée), 427 (vraie boucle), 540 (exploration clairsemée), 542 et 543 (les deux famines du
  tiers lointain) et 1947 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun échec
  d'allocation, rien à rejouer seul.
- `nice -n 19 npm run verifier` : code 0. « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour »,
  « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 220 fichiers, syntaxe correcte »
  (5,2 s réel, sous charge).
- `node tools/verif-j3.mjs --registre` : `"ok":true`, 114 critères (passe 9, a faire 74, en cours 30, echoue 1).
  `--taches` : `"ok":true`, aucune violation ; attentes P0-2 et I3-1. `--criteres-md` laisse `criteres.md` inchangé
  (`git status --short` vide). J3-88, J3-91 et J3-95 sont « en cours », commit d8fed5b ; J3-92 « a faire ».
- CI de a00da63 : run 49153408409 (push), job 151205264442, et run 49153412417 (pull_request), job 151205277178 ;
  journaux lus par `gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs`. Les deux : `# tests 2054`,
  `# pass 2048`, `# fail 6`, les mêmes six (426, 427, 540, 542, 543, 1947).

## 4. Points au directeur

Rien de neuf : l'auteur les porte déjà (lot-i3.md § 5, points 9 à 11, et § 8).
1. **J3-92** : aucune ligne de la table état × geste n'est écrite pour I1 à I3 (Retenue, Déplacer le cœur, vouer,
   Sphincter, [Passer]). La partie 5 § 3.3 ne donne pas leurs cases. Proposition de l'auteur : I4, qui crée
   `tests/controle-acte2.test.mjs`, les écrit et porte chaque case non écrite au cahier comme Choix.
2. **DUREE_REFUS = 90 tics** et **RAYON_SITE = 1 cellule** : deux Choix de l'écran, propositions au § 5.
3. Les revers écrits (`reversCarte`) des allèles de l'acte II restent à faire (textes de l'acte II, I5).
4. n1 ci-dessus, au lot suivant qui touche gestes-acte2.
