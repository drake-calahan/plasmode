# Contre-épreuve de la tâche R34b du J3 (R34b-1)

**Tâche éprouvée.** Le lot R34b (décision 107 du cahier, § 0.19 : 104 a, b, g ; 105 a, d, e, f ; mineurs C5 et C7 de
contre-r3). Rapport de l'auteur : `docs/v2/j3/lot-r34b.md`. Commits, dans l'ordre (`git log --oneline 1daaf62..e192323`) :
d97c182 (essais), 5ba046d (code), c0cd318 (essai), a12d4c8 (code), 6d05300 (fumée), bdec958 (outil), 4b0091c (essais),
2f33526 (code), 2508cb5 (fumées), 70a7b69 (outils), 706b118 (fumée), e780c42 (outil), e192323 (rapport et registres).
Les treize messages finissent par les deux lignes demandées (`grep -c` sur chaque message : 13 fois 1).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R34b.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-r34b, à e192323 : la copie propre (npm test, verifier, registres, sondes de jeu) ;
- /tmp/contre-r34b-jet : la copie jetable de l'ordre essai/code (chaque commit du lot, un à un), puis de mes mutations,
  une à la fois, à e192323 (`git status --short` vide après chacune) ;
- /tmp/contre-r34b-mut, à e192323 : la copie jetable des sondes de mutation de l'auteur.

Mes sondes restent au bloc-notes de la session, dossier `contre-r34b/` : `muter.mjs` (une mutation, un fichier
d'essais, restauration), `garde5.mjs` (les actions de la garde sur la scène de J3-21 (5)), `reserve.mjs` (les gardes
posées avec et sans la réserve), `segment.mjs` (`areteDuSegment` sur toutes les arêtes de la maille), et les relevés
`mut-r3.jsonl`, `mut-r4.jsonl`, `lichen-r3.jsonl`. Toute durée est prise au conteneur, **sous charge** (4 cœurs
partagés ; `uptime` 5,31 / 4,91 / 3,80 pendant npm test), sous `nice -n 19`, avec au plus 2 processus lourds à la fois.

## 1. Ordre essai puis code

Chaque essai rejoué sur le commit d'essais seul (le code d'avant), puis sur le commit de code qui le suit :

| Commit d'essais | Fichier | Sur le code d'avant | Après le code |
|---|---|---|---|
| d97c182 | tests/lieux-acte2.test.mjs | 1 échec sur 8 (« Missing expected exception: valeur10 11 ») | 5ba046d : 8 sur 8 |
| c0cd318 | tests/phage.test.mjs | 1 sur 14 (« facteurG 0.8 et 0.8 : ι_j 0.23737487829598442, attendu 0.25304575405029706 (étiquette × 1) ») | a12d4c8 : 14 sur 14 |
| 6d05300 | fumées de mutations-r4 (motif « mutations-r4 ») | 1 sur 3 (l'essai P23) | bdec958 : 3 sur 3 |
| 4b0091c | tests/lichen.test.mjs | 4 sur 17 (points 8, 15, 16, 17) | 2f33526 : 17 sur 17 |
| 2508cb5 | fumées de mutations-r3 et lichen-r3 | 2 sur 2 | 70a7b69 : 2 sur 2 passent |
| 706b118 | fumée de lichen-r3 | 1 sur 2 (lichen-r3) | e780c42 : 2 sur 2 |

Commande : `nice -n 19 node --test <fichier>` (avec `--test-name-pattern` pour les fumées de
`tests/outils-diagnostic.test.mjs`), après `git checkout` de chaque commit dans la copie jetable. `git show --stat` :
chaque commit d'essais ne touche que `tests/`, chaque commit de code ou d'outil ne touche que `src/` ou `tools/`.
Les chiffres de l'auteur (1 sur 3, 4 sur 17, 2 sur 2, 1 sur 1) sont reproduits. Une remarque, sans défaut : à 6d05300,
la fumée « P1 à P16 trouve chaque motif une fois » passe alors que le motif d'avant de P5 n'est plus le code ; il est
trouvé une fois dans le commentaire que a12d4c8 ajoute à `phage.js` (forme d'avant citée). À la tête, P5 et P23
visent le code neuf, qui n'apparaît qu'une fois.

## 2. Suite, vérificateur, registres

- `nice -n 19 npm test` sur e192323 : `# tests 2060`, `# pass 2054`, `# fail 6`, `# duration_ms 1028067` (≈ 17,1 min,
  sous charge). Les six échecs sont ceux de la dette : 426, 427 (coupe de tronc contournée, vraie boucle), 540
  (exploration clairsemée), 542, 543 (famine, tiers lointain), 1953 (« trésor : à deux nutriments … base de
  non-régression prise à 05807ab »). Aucun échec d'allocation intermittent.
- `nice -n 19 npm run verifier` : code 0 (« documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour »,
  « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 220 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --registre` : `"ok":true`, 114 critères, `passe` 10, `a faire` 74, `en cours` 29, `echoue` 1.
- `node tools/verif-j3.mjs --taches` (avant cette inscription) : `"ok":true`, aucune violation ; attentes P0-2 et R34b-1
  (« aucune contre-épreuve inscrite »).

## 3. Critères portés

| Point | Verdict | Constat |
|---|---|---|
| 104 (a) règle : arête de plus fort D dans la zone du gué, sans seuil absolu ; coupe si D ≥ 0,25·Dmax, entaille sinon | tenu | lichen 17 sur 17 ; essais « coupe ou entaille » (900 coupe, 899 entaille : la borne est jouée) et « zone » ; L11, L12, L22 à L25 prises ; mes M1, M2, M3 prises (§ 4). Sur la scène refondue de J3-21 (5), graines 1 à 10, la garde agit à chaque pouls : 8 entailles (tics 62 à 902) puis 2 coupes d'arêtes déjà entaillées (1 022, 1 142), les mêmes aux 10 graines (`garde5.mjs`) : le point 5 joue les deux modes. |
| 104 (a) mesure en partie (8 graines sur 10) | non vérifiable | La décision la place à L5 (Mer de sel), non livrée ; l'auteur ne la dit pas atteinte. Sonde rejouée (§ 5) : 0 graine sur 10 sur duelMiroir, chiffres identiques à l'auteur. |
| 104 (b) jeton gardé | tenu | essai « (gué, décision 104 b) » ; L26 et L27 prises. À la tête, une garde à chacun des 11 pouls aux graines 1 à 10 (`reserve.mjs`). |
| 104 (g) valeur10 > 10 refusée ; J3-60 (2) refondu | tenu | 1 sur 8 avant 5ba046d, 8 sur 8 après ; forme d'avant citée ; L28 prise (1 sur 8). |
| 105 (a) étiquette × 0,02 sur la seule arête fermée | tenu | 1 sur 14 avant a12d4c8 ; P5 (2) et P23 (1) prises ; `facteurG` est un Float64Array (organes.js l. 5), l'égalité à `FACTEUR_FERME` est exacte. J3-22 (5) rejoué : `point5 10`, `avalMaxSphincter 4,928e-4`. |
| 105 (d) remises à 0 et σ_i (C8, C9, C11) | tenu | P17 1, P18 1, P20 2 échecs, sur la tête du lot. |
| 105 (e) J3-22 (6) sur les graines 1 à 10, tPhage non nul | tenu | l'essai (l. 239) joue 20 parties, `t20.tPhageNonNuls > 0`, `ticsTPhage ≥ 29` ; P22 4 échecs. |
| 105 (f) documents | tenu | `modele.md` § 3.25 « un gisement de S de 100 par case (décision 105 f ; avant, 1e7, dit « inépuisable ») » ; `lot-r4.md` de même ; `grep -n "environ 40" src/logique/rivales/phage.js` ne rend rien. |
| C5, C7 de contre-r3 | tenu | L19 1 échec, L20 1 échec, sur la tête. |
| npm test, verifier, push | tenu | § 2 ; `git ls-remote origin refs/heads/j3` : e192323. |

## 4. Mutations

**De l'auteur**, sur la copie jetable de e192323 :
- `nice -n 19 node tools/sondes/mutations-r3.mjs /tmp/contre-r34b-mut --json` : code 0, 28 sur 28 prises, 561 s réel
  (sous charge). Échecs : L1 1, L2 2, L3 1, L4 2, L5 1, L6 1, L7 1, L8 1, L9 1, L10 1, L11 2, L12 2, L13 3, L14 4, L15 4,
  L16 1, L17 1, L18 1, L19 1, L20 1, L21 1, L22 1, L23 4, L24 4, L25 1, L26 1, L27 1, L28 1 (sur 8). Mêmes chiffres que
  lot-r34b.md § 5.1.
- `nice -n 19 node tools/sondes/mutations-r4.mjs /tmp/contre-r34b-mut --json` : code 0, 23 sur 23 prises, 145 s réel.
  P1 7, P2 3, P3 3, P4 2, P5 2, P6 1, P7 8, P8 2, P9 3, P10 3, P11 à P16 1, P17 1, P18 1, P19 3 (sur 15), P20 2, P21 2,
  P22 4, P23 1. Mêmes chiffres que lot-r34b.md § 5.2.

Les mutations que le cahier nomme au critère (L18 gardée par 104 c ; C5, C7 ; C8, C9, C11) sont L18, L19, L20, P17,
P18, P20 : toutes prises.

**À moi**, une à la fois, `tests/lichen.test.mjs` (17 essais) :

| Id | Genre | Mutation | Échecs |
|---|---|---|---|
| M1 | signe | `coupe.js` : `ent[eGue] === 0 && 0.5 < tStar` → `tStar < 0.5` | 4 (point 5, coupe ou entaille, zone, 104 b) |
| M2 | ordre | `rivale.js`, `echeances` : la branche de la coupe étrangère ordinaire placée avant celle du gué | 5 (point 5, point 6, C3, coupe ou entaille, zone) |
| M3 | oubli d'état | `coupe.js` : `D[eGue] /= 2; ent[eGue] = 1;` → sans `ent[eGue] = 1` | 1 (coupe ou entaille) |
| M4 | (en plus) | `rivale.js`, `gardeDuGue` : le seuil sur le Dmax du Lichen (`org.P.Dmax`) et non du joueur | **0 : survit** |
| M5 | (en plus, signe) | `lichen.js`, `areteDuSegment` : `dy = sx > 0.5 ? -1 : …` → `? 1 : …` (et l'inverse) | **0 : survit** |

Deux ordres essayés d'abord sont **équivalents**, et ne comptent pas : l'ordre des deux `if` dans la boucle
d'`areteDuSegment`, et le sens de cette boucle (k de 3 à 0). Chaque arête n'est rangée qu'une fois (`monde.js` l. 11 :
« Chaque cellule possède 4 arêtes, vers les directions paires »), une seule des deux comparaisons peut réussir, à un
seul k.

M4 survit parce que toutes les scènes ont le même Dmax (`sceneLichen` : 3600 pour le joueur et le Lichen ; Dmax est un
paramètre par organisme, `parametres.js` l. 18, surchargeable). M5 survit parce qu'aucun essai n'entaille une arête
diagonale : `segment.mjs`, sur les 7 440 arêtes de la maille de `sceneLichen`, rend 0 erreur à la tête (les 4 directions,
1 860 chacune) et 3 720 erreurs sous M5 (toutes les diagonales, k = 2 et 3). Le code est juste ; l'essai manque (§ 6, m1
et m2).

## 5. Sondes de jeu rejouées

- `nice -n 19 node tools/sondes/lichen-r3.mjs --graines 1-10 --tics 6000 --json` (51 s réel, sous charge) : par graine,
  cellules 1 / 2, pouls tenus, veine vue, gardes en entaille et D max (au gué) identiques au tableau de lot-r34b.md § 5.4 ;
  bilan `poulsGueTenu 385`, `poulsVeineVue 56`, `poulsTenusAgis 56`, `gardesCoupe 0`, `gardesEntaille 56`,
  `grainesTenues 10`, `grainesGardees 0`, `partJoueur 0.8`, `victoiresLichen 2`, `poulsJetonLibre 454`,
  `morsures2 0`, `devorer2 0`. Les empreintes du monde aux 10 graines sont les mêmes à 70a7b69 (avant `poulsVeineVue`)
  et à e192323 (2579922584, 352221145, 4275545803, …, 478018207) : le champ est bien en lecture seule.
- `nice -n 19 node tools/sondes/phage-r4.mjs --graines 1-10 --tics 1200 --json` : `point5 10`, `avalMaxSphincter
  0.0004928406176534712`, `temoinAuDessus 10`, `ticsHors 0`, `mortsPhage 82`, `pireMatiere 3.87e-15`, flux de l'arête
  20 → 21 1,30e-2 (témoin) et 8,74e-3 (Sphincter fermé) ; 1,3 s (sous charge).

## 6. Lecture du diff

`git diff 1daaf62 e192323` (19 fichiers). Aucun essai sauté, renommé ni retiré ; les assertions refondues citent leur
forme d'avant (J3-60 (2), J3-21 (5) et son gué, `areteAttendue`, les fumées de mutations-r3, lichen-r3 et
mutations-r4). Aucune donnée de lieu changée (aucun `src/logique/lieux/*.json` au diff ; `charger.js` ajoute un refus).
Aucune lecture de l'état logique par l'écran (aucun fichier d'interface au diff). Les Choix (RAYON_GUE, le mode décidé
à la décision, l'arête déjà entaillée coupée, D > 0, la réserve et les télégraphes en attente) sont portés au directeur
(lot-r34b.md § 6). Relevés : ceux du § 5 de l'auteur sont reproduits au chiffre près ; un commentaire ne l'est pas (m3).

Mineurs :
- **m1** (test manquant) : l'entaille du gué d'une arête **diagonale** n'a pas d'essai ; M5 (signe de `dy` dans
  `areteDuSegment`) survit, et entaillerait l'arête croisée (ou couperait) pour chaque veine diagonale. Proposition : un
  essai d'`areteDuSegment` sur les 4 directions (comme `segment.mjs`), ou une garde sur une veine tenue diagonale.
- **m2** (test manquant) : le seuil 0,25·Dmax n'est jamais joué avec un Dmax du joueur différent de celui du Lichen ;
  M4 survit. Proposition : un cas de l'essai « coupe ou entaille » avec le Dmax du Lichen changé.
- **m3** (relevé non reproduit) : le commentaire de l'essai 104 (b), « sans la réserve, le Lichen appelle de ses
  derniers jetons : 2 à 8 pouls sur 11 seulement ». `reserve.mjs` (notions appel et coupe, veine 720, graines 1 à 10,
  gardes posées aux 11 pouls) : réserve forcée à 0, 3 7 8 6 5 10 9 7 2 9, soit **2 à 10** ; sous L26, 9 6 11 11 10 11
  9 11 10 11. L'auteur dit ce chiffre « sans valeur de mesure » (lot-r34b.md § 4, écart 2) ; il reste écrit dans l'essai.
  Proposition : le corriger au chiffre mesuré, en nommant la sonde, ou l'ôter.
- **m4** (lecture non portée) : `reserveDuGue` garde le jeton dès que le lieu a un gué, même sous Pacte avec le joueur
  ou notion coupe fermée, où la garde ne peut pas agir (`gardeDuGue` sort sur `sousPacte` et `notionOuverte`). C'est la
  lettre de 104 (b) ; le cas n'est pas au § 6 de lot-r34b.md. À porter au directeur avec la décision du Pacte (R7, 104 e).

## 7. Verdict

**Tenu.** Chaque critère porté du lot est reproduit (la mesure de 104 a en partie reste à L5, comme la décision le dit) ;
les essais précèdent leur code ; 28 + 23 mutations de l'auteur et mes trois (signe, ordre, oubli d'état) sont prises ;
npm test n'échoue que sur les six de la dette ; verifier et registres ok. Quatre mineurs (m1 à m4) : deux essais à
ajouter (M4, M5 survivent), un commentaire à corriger, une lecture à porter au directeur. Aucun bloquant ni majeur.

Au directeur, en plus du § 6 de lot-r34b.md : m4 (la réserve sous Pacte et sans notion coupe), et la mesure de 104 (a)
sur duelMiroir, que je confirme (0 graine sur 10, la veine vue à 56 des 385 pouls tenus).
