# Contre-épreuve de la tâche T6 du J3 (décisions 76 et 78)

Agent des contre-épreuves, qui n'a écrit aucun commit de T6. Copie propre : `git worktree add --detach /tmp/contre-t6
2573dfe` ; mutations dans une seconde copie jetable de 2573dfe (/tmp/contre-t6-mut), une à la fois, remise à l'état commis
après chacune (`git checkout`) ; historique rejoué dans une troisième copie (9c579ed, a92dead, 83df9b1, puis a6af18d pour
les chiffres de C1c). Toutes les durées locales sont **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2
processus lourds). Pièces lues : § 0.12 (décisions 76 à 79), § 0.11, § 7 et § 8 du cahier du J3, J3-05 et J3-10 (partie
1) ; lot-t6.md ; le diff 0a10926..2573dfe ligne à ligne ; contre-c2-b.md (n1 à n3) et contre-c1c.md (m4) ; le cahier du
J2 copié sous travail/cahiers/ ; les journaux CI de 2573dfe par `gh api`.

**Verdict : tenu.** Chaque critère porté par T6 est reproduit ; aucun défaut bloquant ni majeur ; trois mineurs (§ 6),
dont deux sont déjà au directeur par le rapport de l'auteur.

## 1. Suite, vérificateur, registre, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète à 2573dfe | `nice -n 19 npm test` | 1 663 essais, 1 657 réussis, 6 échecs, exactement la dette nommée : 350 et 351 (coupe de tronc contournée, vraie boucle), 449 (exploration clairsemée), 451 et 452 (famines du tiers lointain), 1571 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun échec d'allocation R2, rien à rejouer seul ; 737 s sous charge | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « vérification : 192 fichiers, syntaxe correcte » | tenu |
| J3-111 avant ma ligne | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et T6 (« aucune contre-épreuve inscrite ») ; excusées 09a7fe2 (69 f) et 7ece9fa (74 a) | tenu |
| CI de 2573dfe (Vérification, push et pull_request) | `gh api …/actions/runs/48940782177/jobs`, `…/48940787425/jobs`, puis `gh api …/actions/jobs/150524956555/logs` et `…/150524974504/logs` | deux tâches `verifier` en échec, chacune « # tests 1663, # pass 1657, # fail 6 », les six `not ok` 350, 351, 449, 451, 452, 1571, les mêmes qu'au conteneur | tenu |
| Aucun run d'essais ni de batteries pour T6 | `gh api 'repos/…/actions/runs?per_page=15'` | depuis 0a10926, seuls des runs « Vérification » sur j3 ; aucun sur essais/** ni batteries/** : le budget de T6 (0 au plafond) est exact | tenu |

## 2. Essais d'abord (historique)

Ordre lu dans `git log -p 0a10926..2573dfe` : 9c579ed (essais 76 b, c, h) → 32a3785 (76 b), d19a0d4 (76 c) ; a92dead
(essais 78 a, b, e) → cb72482 (78 b) ; 83df9b1 (fumée 78 f) → a970e1f (sondes) ; 2564d84 (76 d, titres seuls). Aucun
fichier de src/ hors notions.json et retenue.js n'est touché (`git diff --stat`). Rejoué :

| Commit | Commande | Constat | Verdict |
|---|---|---|---|
| 9c579ed | `nice -n 19 node --test --test-concurrency=1 --test-name-pattern='76 \((b\|c\|h)\)' tests/verif-contact.test.mjs tests/donnees-lieux.test.mjs tests/sauvegarde-j2.test.mjs` | 2 échecs sur 3 : 76 (c) (« … n'y perce pas avant la ronde 4 » au lieu de la phrase neuve), 76 (b) (« expected 'function', actual 'undefined' », finContact absent) ; 76 (h) passe (garde d'un comportement déjà écrit : partie.js n'est pas touché par T6) | tenu |
| a92dead | `… --test-name-pattern='78 \(' tests/retenue.test.mjs tests/trame-j3.test.mjs` | 1 échec sur 4 : 78 (b) (« expected 0, actual 8.333333333333333e-8 », le reste dans la réserve) ; 78 (a) et les deux de 78 (e) passent (gardes) | tenu |
| 83df9b1 | `… --test-name-pattern='78 f\|78 a et f' tests/outils-diagnostic.test.mjs` | 4 échecs sur 4 : « Cannot find module …/tools/sondes/{paiement-p,grenier,colonie,retenue-apercu}.mjs » | tenu |
| 2564d84 | `git show` | trois lignes `test(` changées, chacune précédée d'un commentaire « renommé par la décision 76 (d) du J3 … Titre d'avant : … » ; corps inchangés ; l'en-tête de tissus-passifs mis d'accord ; aucun autre renommage. Les anciens titres ne restent que dans ces commentaires et dans lot-c1.md § 12.8 (rapport daté) ; criteres.json n'en cite aucun | tenu |

Les essais touchés sans être neufs (J2-46 de sauvegarde-j2, décision 58 de plafond) ne reçoivent que des lignes de
commentaire (diff : `+` seuls, en commentaire) ; aucun essai n'est sauté, affaibli ni retiré.

## 3. Critères rejoués (commandes et sondes à moi)

| Critère | Commande | Constat | Verdict |
|---|---|---|---|
| 76 (a) ligne de chronique, cahier du J2 copié | `diff` du cahier du J2 de session (scratchpad/jalon2/SPEC.md, md5 f1a98976…, du 11/12) contre /mnt/project-files/plasmode-v2/travail/cahiers/jalon2.md | une seule différence : 5 lignes ajoutées après la ligne 2867 (note datée « Note datée du 12/12/2026 (décision 76 du J3) », la ligne adoptée « 10:00 \| Sans victoire, la fin datée tombe : défaite \| Fin à 6 000 tics \| Rejouer \| — ») ; rien d'ôté, la ligne de 12:00 gardée | tenu |
| 76 (a) à dette.md | lecture de docs/v2/j3/dette.md § 6 | ligne juste après la dette Z1, lot Z1, entrée 12/12/2026 | tenu |
| 76 (b) verif-contact lit la fin de contact.json | `grep -n '7200\|7 200' tools/verif-contact.mjs` ; `node tools/verif-contact.mjs --verdict [--fin 7200\|--fin 3000] docs/v2/j2/verif-contact-d86-{expert,novice}.jsonl` | aucun 7200 dans l'outil ; relevés d86 : passe sous la fin lue (expert 5 mercis, novice 4 ; mercis de 2 791 à 4 671) et sous --fin 7200 ; sous --fin 3000 : 2 mercis expert sur 5, 0 novice, « passe » false (le --fin est bien lu) | tenu |
| 76 (c) phrase de la coupe | `git show d19a0d4` | une ligne de notions.json, la phrase de la décision mot pour mot ; chemin de règle et critères inchangés ; contact.json non touché | tenu |
| 76 (d) | § 2 | — | tenu |
| 76 (f) errata de lot-t4.md | `git diff 0a10926 2573dfe -- docs/v2/j3/lot-t4.md` ; `node tools/bilan-t4.mjs` | section « Errata » ajoutée en fin, datée ; aucune ligne ôtée ; l'outil existe et rend son bilan | tenu |
| 76 (g) J2-32 à La lampe | dette.md § 6 | ligne lot A1, 65 sur 100 (56 avant), décisions 68 (h) et 76 (g) | tenu |
| 76 (h) la sauvegarde fait foi | essai rejoué (§ 1) ; sonde à moi `fin7200.mjs` (partie faite sous fin 7 200, sauvegardée au tic 60, restaurée sous contact.json) | fin relue 7 200 ; jouée sans commande, la partie restaurée finit comme la neuve, perdue avant 6 000 (graine 1 : plusDeCellule au tic 5 307 ; 2 : plusDeCoeur 5 320 ; 3 : 5 330) ; `fin7200b.mjs` (expert privé de coupe et de morsure, sauvegarde au tic 600) : gagnée aux tics 6 030, 3 720, 6 500. L'écart 1 de l'auteur est exact : aucune de ces parties n'atteint 7 200 (m2) | tenu |
| 76 (i) budget | budget.md | ligne T6 : 0 poussée, 0 heure-cœur au plafond ; total 33,58 inchangé ; aucun run (§ 1) | tenu |
| 78 (a) pente du lysat, graines 1 à 10 | sonde de C2 d'origine (c2/proto.mjs, chemin du dépôt remplacé par la copie), `node proto.mjs 2 <delta> <graine> 6000` | 6 → 4 248 à 4 277 ; 9 → 1 675 à 1 679 ; 13 → 971 à 973 ; décroissance stricte sur chaque graine ; 13 cellules avant 1 800 ; aucune donnée de la colonie changée (scenes.js et les lieux hors du diff) | tenu |
| 78 (b) reste d'un lysat au brûlé | sonde à moi `reste.mjs` | sceneColonie sous Piller (graine 1 à 13 cellules, 2 à 9, 3 à 6) : réserve de la colonie déjà nulle au tic du lysat (972, 1 676, 4 257), la règle n'y change rien ; écart de matière max 7,7e-15. Colonie seule à N0 = 5e-7 et 9,99e-7 : stérile au premier tic, réserve à 0, brûlé + N0, matière inchangée | tenu |
| 78 (c) lecture du § 5.2 | `git show cb72482 -- docs/v2/modele.md` | § 3.16 : colonieK, colonieTaux, sterile dans etatJ2, déclarés et portés par l'instantané (corps.js les déclare, ligne 306) | tenu |
| 78 (e) lot-c2.md remis d'accord | lecture de l'en-tête, du § 3, du § 6 point 4 et du § 8 | les trois passages de n3 sont marqués « faits depuis (§ 7) » ; § 8 d'errata | tenu |
| 78 (f) sondes au dépôt, sorties | sondes d'origine (scratchpad c1c/ et c2/) et sondes du dépôt, sur la même copie | paiement-p = c1c/sonde-a (organes 162 157 157 157 155 153 151 150, P périssé 249,9858 ; demande 179, cuirasses 328 328 327 326 325 325) ; grenier scenes et eveil = c1c/sonde-e (mêmes compteurs, à l'étiquette près), veines = sonde-e2 (premier grenier 599, types 0,0,5,5,5,5,5,5), disque = sonde-e3 (2 649, au plus 4, n 13) ; colonie = c2/proto (4 268, 2 741, 2 071, 1 677, 972) ; retenue-apercu = c2/proto-apercu (cran 2 : P 0,0451 / 0,0467, N 0,0264 / 0,0276) | tenu |
| 78 (f) chiffres d'origine de C1c | sonde-a et sonde-e d'origine à a6af18d (copie jetable) | à a6af18d : cuirasses 328 **329** 327 326 325 325 et disque « hors absorption max **2 260** », comme le corps de lot-c1.md ; à 2573dfe : 328 et 2 230 (dix commits de src/ entre les deux). Les chiffres de C1c étaient justes à leur commit ; le second écart n'est pas dit dans l'errata (m3) | tenu |

## 4. Mutations (copie jetable de 2573dfe, une à la fois)

Script `muter.py` (hors dépôt) : chaque mutation remplace un motif trouvé une seule fois, joue l'essai ciblé
(`nice -n 19 node --test --test-concurrency=1 --test-name-pattern …`), puis `git checkout` ; copie propre à la fin.

| Genre | Mutation | Essai qui échoue | Résultat |
|---|---|---|---|
| à moi, signe | `brule[f.k] -= reste` (retenue.js) | 78 (b) | prise |
| à moi, ordre | réserve mise à 0 avant d'être comptée dans le reste | 78 (b) | prise |
| à moi, ordre | extinction avant merci comparée à l'envers (verif-contact) | « relevé : instants de E, de C, de la merci et de l'extinction … » (1 sur 8) | prise |
| à moi, oubli d'état | réserve du lysat jamais remise à 0 (le reste compté deux fois) | 78 (b) | prise |
| à moi, oubli d'état | restaurerPartie reprend la fin du lieu passé (partie.js) | 76 (h) | prise |
| cahier, J3-10 mutation 5 | le P du lysat disparaît (réserve à 0, rien au brûlé) | 78 (b) | prise |
| décision 76 (b) | fin écrite en dur (`finContact` rend 7200) | 76 (b) | prise |
| décision 76 (c) | ancienne phrase de la coupe | 76 (c) | prise |
| contre-c2-b n1 (B7garde) | garde `pas === 1` ôtée (tissu.js) | 78 (e), dix phases | prise |
| contre-c2-b n2 (B8tous) | champs 36 et 37 écrits sur toute cellule vivante (trame.js) | 78 (e), deux organismes | prise |
| à moi, 78 (e) | publication calée sur le bloc d'une seconde (`w ∈ [1 201 ; 1 210]` et tic ≡ 0 mod 10) | 78 (e), dix phases | prise |
| à moi, 78 (e) | typeEnAttente de toute souche dans la trame | 78 (e), deux organismes | prise |
| à moi, 78 (a) | la scène pose 13 cellules quel que soit delta (scenes.js) | 78 (a) | prise |
| à moi, 78 (f) | la sonde de la colonie ignore --deltas | fumée de colonie.mjs | prise |

Survivante : aucune (14 sur 14).

## 5. Lecture du diff

- Aucune règle neuve sans décision : la seule règle de code est celle de 78 (b) (retenue.js, `repousser`) ; le reste de
  verif-contact suit 76 (b) (une merci ou une extinction au tic de la fin ou après ne compte pas, la partie étant perdue au
  tic 5 999).
- Aucune donnée de lieu changée hors décision : notions.json (76 c) seul ; contact.json, colonie, scenes.js intacts.
- Aucune lecture de l'état logique par l'écran : aucun fichier de src/ecran, src/jeu ni de l'interface n'est touché.
- Aucun relevé recopié : les chiffres de lot-t6.md que j'ai rejoués (sondes, suite, vérificateur, registre, mutations,
  essais vus en échec) sont égaux aux miens, sauf les durées (sous charge).
- La règle de 78 (b) n'alloue rien (boucle sur la boîte de la colonie, variables locales).

## 6. Mineurs

- **m1. 78 (f), portée.** La décision dit « toute sonde dont un rapport cite les chiffres est versée au dépôt ». T6 a
  versé celles des rapports de C1c et de C2, et envoie le reste au directeur (lot-t6.md § 6 point 2), ce qui est permis
  (§ 6.2 de la partie 1) ; mais sa liste est incomplète : lot-c1.md § 10 (C1b) cite aussi `blocage2.mjs` (organes aux
  tics 150 à 161 et 150 à 162, variante B), en plus de mesures-j304.mjs, grenier.mjs et grenier2.mjs ; et contre-c1c.md
  § 4 cite les chiffres de ses sondes (sonde.mjs, sonde-eveil.mjs, sonde-e-bande.mjs). Proposition : lire « toute sonde »
  au sens large, verser ces sondes avec leur fumée dans la tâche qui suit, ou dire au directeur la liste complète.
- **m2. 76 (h), forme de l'essai** (écart 1 de l'auteur, au directeur). L'essai ne montre pas une partie « qui finit à
  7 200 » : je confirme qu'aucune partie simple n'y arrive (sans commande, perdue avant 6 000 ; expert privé de coupe et
  de morsure, gagnée avant 7 200). Ce que la règle dit (la fin relue est celle de la sauvegarde) est gardé, et la
  mutation qui reprend la fin du lieu est prise. Proposition : accepter cette forme, ou, si la décision veut le tic 7 200,
  une partie restaurée dont l'objectif est fermé par le montage de l'essai.
- **m3. Chiffres de C1c dérivés depuis a6af18d.** L'errata de lot-c1.md (§ 12.11) écrit « cuirasses aux tics 325 à 328 …
  sorties égales à celles de la sonde d'origine sur le même dépôt » sans dire que le corps (§ 12.2, § 12.11) écrit 329, ni
  que le tableau du § 12.6 écrit « hors absorption au plus 2 260 » pour le disque, quand les deux sondes rendent 2 230 à la
  tête de T6. Les deux chiffres du corps étaient justes à a6af18d (rejoué). Attendu : une ligne de l'errata qui nomme les
  deux dérives (329 → 328 ; 2 260 → 2 230) et le commit où le corps a été mesuré.

## 7. Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Suite complète | 1 663 essais, 6 échecs de la dette ; 737 s | `nice -n 19 npm test` |
| Mutations | 14 sur 14 prises | `python3 -I muter.py` (hors dépôt) |
| Pente du lysat, graines 1 à 10 | 6 : 4 248 à 4 277 ; 9 : 1 675 à 1 679 ; 13 : 971 à 973 | `nice -n 19 node proto.mjs 2 <delta> <graine> 6000` |
| Sondes du dépôt contre sondes d'origine | égales (§ 3) ; colonie 2,9 s | `nice -n 19 node tools/sondes/<sonde>.mjs /tmp/contre-t6 …` |
| Heures-cœur de cette contre-épreuve | ≈ 0,8, estimées (suite complète à 3 processus, essais ciblés et sondes à 1) ; aucun run de CI | — |

Sondes et sorties hors dépôt (scratchpad de la session, dossier `ct6b`) : `muter.py`, `mutations.txt`, `reste.mjs`,
`fin7200.mjs`, `fin7200b.mjs`, `proto.mjs`, `proto-apercu.mjs` (copies de c2/ avec le chemin de la copie), sorties `orig-*`,
`nouv-*`, `a6af18d-*`, `vu-76.txt`, `vu-78.txt`, `vu-78f.txt`, `npmtest.txt`, journaux CI `ci/job-*.log`.
