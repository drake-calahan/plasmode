# Seconde contre-épreuve de la tâche C2 du J3 (C2-1)

Tâche éprouvée : les corrections de C2 après sa première contre-épreuve (contre-c2.md, commit 419056e, « non tenu » pour
les majeurs D1 et D3, D2 au directeur, mineurs m1 à m5). Commits : 2fb405d (essais seuls : DA-15, facteurs du plafond
remis à 1), b728b00 (essais seuls : J3-19, décision 73 f, troisième seuil de J3-06, six essais de taille refondus),
2e83be2 (code), 8234a96 (rapport, lot-c2.md § 7, et registre). Cadre : décision 70 (f) du § 0.10 et décision 75 du
§ 0.11 (une tâche corrigée est contre-éprouvée de nouveau avant la suivante ; ordre C2, puis I1, E1, L1, A1).
Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit de C2.

Copies de travail (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-c2-b, à 8234a96 : copie propre (npm test, verifier, verif-j3, perf, sondes) ;
- /tmp/contre-c2-b-av, à b728b00 : les essais neufs sur le code d'avant (`git diff --stat 688ec9a b728b00 -- src/` est
  vide : le code y est celui de 688ec9a) ;
- /tmp/contre-c2-b-jet, à 8234a96 : copie jetable des mutations (code de 2e83be2 ; `git diff --stat 2e83be2 8234a96` ne
  touche que lot-c2.md et taches.md). Après chaque mutation, `git checkout -- src/` ; `git status --short` vide à la fin.

Scripts et journaux hors dépôt (scratchpad de la session, dossier contre-c2-b) : muter.py (une mutation, texte exact, une
seule occurrence exigée), muts.sh (chaque mutation seule, `node --test --test-concurrency=2`), sonde-b7.mjs,
sonde-b8.mjs, sonde-mort.mjs (celle de la première contre-épreuve, pointée sur la copie propre) ; npmtest.log,
verifier.log, avant-b728b00.txt, avant-etat.txt, sortie-*.txt, mort-10.txt. Toutes les durées sont prises **sous
charge** (4 cœurs partagés, `nice -n 19`) et ne font pas verdict. Aucun run de CI lancé.

**Verdict : tenu.** Chaque correction est reproduite. D1 est fait : les champs 36 à 38, l'événement 38 de la décision
73 (f) et le troisième seuil de J3-06 sont codés, et leurs essais ont été vus échouer sur le code d'avant (19 sur 62 dans
les sept fichiers de trame). D3 et m1 sont des essais qui manquaient : l'essai neuf prend chacune des mutations M4 et M6,
qui passaient les essais d'avant. m2, m3 et m4 sont corrigés dans les documents. Les refus de D2 et de m5 sont justifiés
par le cahier (partie 1 § 6.2 : une règle ou une donnée neuve va au directeur), et les décisions 66 à 75 n'en tranchent
aucun. Il ne reste donc aucun défaut bloquant ni majeur de la tâche. Restent trois mineurs neufs (n1 à n3).
**J3-05 reste ouvert** jusqu'à la décision du directeur sur le point 3 (lot C2 ouvert sur ce seul point).

## 1. Ordre des commits : l'essai précède la correction

| Point | Constat | Commande |
|---|---|---|
| Suite des commits | 419056e (première contre-épreuve) → 2fb405d (essais) → b728b00 (essais) → 2e83be2 (code) → 8234a96 (rapport). 2fb405d ne touche que tests/retenue.test.mjs (+59, aucune ligne retirée) ; b728b00 ne touche que des essais (8 fichiers) ; 2e83be2 touche 7 fichiers de src/ et 2 documents, aucun essai. | `git log --oneline -6` ; `git show --stat 2fb405d b728b00 2e83be2 8234a96` |
| Essais de b728b00 sur le code d'avant | **19 échecs sur 62** dans les sept fichiers (trame-j3, trame-format, trame-j2, lecteur-trame, trame, partie, perf-j2) : les 5 essais neufs de trame-j3 et 14 essais de taille ou de codes refondus ; messages « partie : scène inconnue « colonie » » (2), « champ attenteType (Uint16) déclaré », « 2 × 2 : 35 champs », lectures de `decalage` d'un champ 36 absent. tests/etat.test.mjs : 1 échec sur 12, « des exclus ne sont pas dans l'instantané » (champs.attenteType). Le relevé de l'auteur est exact. | `nice -n 19 node --test --test-concurrency=2 tests/trame-j3.test.mjs tests/trame-format.test.mjs tests/trame-j2.test.mjs tests/lecteur-trame.test.mjs tests/trame.test.mjs tests/partie.test.mjs tests/perf-j2.test.mjs` à b728b00 ; `nice -n 19 node --test tests/etat.test.mjs` à b728b00 |
| Essais de 2fb405d sur un code juste | Ils passent sur le code (19 sur 19 dans retenue, retenue-apercu, tresor-acte2). Leur preuve est la mutation (§ 2). | muts.sh retenue aucune |
| Aucun essai retiré, affaibli ni renommé | `git diff 688ec9a 8234a96 -- tests/` ne retire aucune ligne `test(` ; les 7 lignes `test(` ajoutées sont les 7 essais neufs. Les 23 lignes d'assertion retirées sont chacune remplacées par leur forme neuve, l'ancienne citée en commentaire (« forme d'avant : … ») ; les assertions de la part du J2 restent (décalage du champ 36 à 63·N + 13 812, 695 220 et 832 560 octets). Le seul ajout aux exclus d'etat.test est `champs.attenteType`, au même titre que typeCible, stress, sansContact, grenierT, retenue et retenueSuivi (notions d'après). | `git diff 688ec9a 8234a96 -- tests/ \| grep -E "^[-+]\s*test\("` ; `git diff --numstat 688ec9a 8234a96 -- tests/` |
| verif-j3 --taches à 8234a96 | `"ok": true`, aucune violation ; en attente P0-2 et C2-1 (la contre-épreuve « non tenu », que cette ligne-ci relève) ; excusées 09a7fe2 (69 f) et 7ece9fa (74 a). | `nice -n 19 node tools/verif-j3.mjs --taches` |

## 2. Défauts de la première contre-épreuve : reproduction, correction, mutation

Mutations (muts.sh, muter.py) : chacune seule dans la copie jetable. Série « retenue » : tests/retenue,
retenue-apercu, tresor-acte2. Série « trame » : tests/trame-j3, trame-format, trame-j2, lecteur-trame, trame,
changement-type, tissus-passifs.

| Mutation | Essais de 688ec9a | Essais de 8234a96 |
|---|---|---|
| aucune | retenue : 17 sur 17 | retenue : 19 sur 19 ; trame : 76 sur 76 |
| M4 (première contre-épreuve) : `if (fAbs !== null) xa *= fAbs(monde, i);` ôté de `plafonnerRetenue` (retenue.js), le plafond sans la lampe | 17 sur 17 (survit) | **1 échec** : « J3-05 (4) et DA-15 », « cran 0, tic 1 : extraction 0.01666666666666572, min(plafond, demande éclairée) 0.03333333333333333 » |
| à moi, `lampe2` : la lampe appliquée deux fois à la demande du plafond | — | **1 échec** : même essai, « cran 0, tic 1 : extraction 0.060000000000016485, min(plafond, demande éclairée) 0.03333333333333333 » |
| M6 (première contre-épreuve) : `if (plafonne === 1) finirRetenue(monde);` ôté (transport.js) | 17 sur 17 (survit) | **1 échec** : « J3-05 : le facteur du plafond revient à 1 … », « tic 121 : la reprise s'écarte de la partie continue » |

Défaut par défaut :

- **D1 (majeur) : J3-19, événement 38 de 73 (f), troisième seuil de J3-06.** Reproduit à 688ec9a par la commande de la
  première contre-épreuve ; à 8234a96, `grep -rn 'cellulesP\|RE_CRAN\|attenteType' src/` rend 27 lignes. **Corrigé.**
  Lu contre le cahier : `CHAMPS` de trame-format.js porte 36 `cellulesP` Float32 N × 3, 37 `tissus` Uint8 N × 1, 38
  `retenue` Float32 32 × 6 ; `tailleTrame` = 76·N + 14 580 ; colonnes `CP_MT, CP_SAT, CP_STOCK`, bits `TI_TYPE` 7 et
  `TI_ATTENTE` 128, `RE_CRAN … RE_PREVU` dans l'ordre du § 5.4 de la partie 1 (cran, plafond, colonie, équilibre,
  épuisement, prévu) ; `EVENEMENTS.typeEnAttente` = 38 (§ 3.2). L'essai J3-19 (1) recalcule les décalages des formules du
  cahier (63·N + 13 812, 75·N + 13 812, 76·N + 13 812, fin 76·N + 14 580) sur 8 mailles. L'événement : `attenteType`
  (Uint16, j3, remis au défaut à la mort par `retirer`, monde.js l. 261 à 277) avance de 1 au passage de l'étape du
  tissu, et l'événement est publié une fois quand il vaut 20·60 + 1 ; a1 la cellule, a2 le type visé, a3 1. Le relevé
  de l'auteur est reproduit par ma sonde sonde-b7.mjs : sur la bande sans P, la demande posée après 0 à 9 tics, une seule
  publication, 1 200 tics après la pose, dans les 10 cas. Le troisième seuil de J3-06 : l'essai lit le champ 38 à chaque
  fin de pouls (tic ≡ 59), 20 graines × 3 crans × 15 pouls, égal à `apercuRetenue`. La trame n'alloue rien : la suite
  complète passe tous les essais d'allocation (aucun échec R2, § 3). Mutations à moi sur 2e83be2 : CP_MT sans mtEcart
  (1 échec, J3-19 (2) et (4)), CP_SAT à 0 (1, idem), plafond de Piller écrit 0 au lieu de −1 (1, seuil 3 de J3-06),
  épuisement toujours −1 (2), attente comptée aussi au passage des tissus passifs (1, décision 73 f), a1 = l'organisme
  au lieu de la cellule (1, décision 73 f). Quatre survivent, § 4 (n1, n2, et deux quasi équivalentes).
- **D2 (majeur, au directeur) : J3-05 point 3 à 6 cellules.** Rejoué sur la copie propre (code de 2e83be2) par la sonde
  de la première contre-épreuve, graines 1 à 10, sous Piller : 6 cellules, lysat aux tics 4 248 à 4 277 ; 9 cellules,
  1 675 à 1 679 ; 13 cellules, 971 à 973. Valeurs identiques, tic pour tic, à celles de 688ec9a (mort-10.txt des deux
  contre-épreuves). **Refus justifié** : tenir le point 3 tel qu'écrit demande un seuil, une scène ou une donnée neuve
  (r, K_col, débit de cellule), ce que la partie 1 § 6.2 réserve au directeur (« Toute règle qui n'est pas dans la
  conception ou dans ce cahier va d'abord au directeur ») ; aucune des décisions 66 à 75 ne parle de J3-05 ni de la
  colonie autrement que pour l'ordre (75). L'essai n'est pas affaibli en silence : il joue 13 cellules, son en-tête cite
  le cahier, lot-c2.md § 4 et § 7 le déclarent, le registre dit « au directeur », criteres.json garde J3-05 « a faire ».
  Ce n'est plus un défaut de la tâche ; c'est un point ouvert du lot, porté au directeur avec quatre voies et les mesures
  (lot-c2.md § 7, point 1).
- **D3 (majeur) : essai de DA-15.** Reproduit : M4 passe les 17 essais de 688ec9a. **Corrigé** par l'essai seul de
  2fb405d : M4 et ma mutation `lampe2` le font échouer (tableau ci-dessus). Le code n'a pas changé, il était juste.
- **m1 : M6 survivante.** Reproduit : M6 passe les 17 essais de 688ec9a. **Corrigé** par l'essai seul de 2fb405d
  (tableau ci-dessus).
- **m2 : puce de sceneColonie dans modele.md.** **Corrigé** (2e83be2) : la suite de sceneDisqueNourri (« Maille de
  26 × 26 … acte I (plafond 60) ») est sous sa puce, l. 1409 à 1412 ; la puce de sceneColonie suit, l. 1413, avec la
  ligne sur `creerPartie({ scene: 'colonie', cran, delta })`. Commande : `sed -n 1400,1418p docs/v2/modele.md`.
- **m3 : « vus en échec » de J3-09.** **Corrigé** : lot-c2.md § 1, ligne J3-09, dit que seuls le point 1 et le chargeur
  échouaient sur leur substance, que les points 2, 3 et 5 n'échouaient que par le montage et que le point 4 passait.
- **m4 : colonnes de retenueSuivi.** **Corrigé** : lot-c2.md § 3 reprend `SU_DEMANDE, SU_PERMISE, SU_DEMANDE_DER,
  SU_PERMISE_DER, SU_PREVU, SU_EPUISEMENT`, ceux de retenue.js l. 37.
- **m5 : reste du lysat et état des colonies.** **Refus justifié** : faire passer le reste (< 1e-6) au brûlé est une règle
  neuve, déplacer colonieK, colonieTaux et sterile au sol touche le contrat de l'état ; les décisions 66 à 75 n'en disent
  rien. Les deux lectures sont maintenant portées au directeur, avec une proposition (lot-c2.md § 7, points 2 et 3), ce
  que demandait la première contre-épreuve.

## 3. Suite complète, vérification, registre, coût

| Quoi | Valeur | Commande |
|---|---|---|
| Suite complète à 8234a96 | 1 648 essais, 1 642 réussis, **6 échecs, ceux de la dette seuls** : 349 et 350 (coupe de tronc contournée, vraie boucle), 447 (exploration clairsemée), 449 et 450 (famines du tiers lointain), 1557 (trésor à deux nutriments, base 05807ab) ; aucun échec d'allocation R2 ; 722 s sous charge | `nice -n 19 npm test` |
| Vérification | code 0, « vérification : 192 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| Registre avant cette ligne | `"ok": true`, aucune violation ; attentes P0-2 et C2-1 | `nice -n 19 node tools/verif-j3.mjs --taches` |
| Remplir une trame (118 × 118, 7 000 cellules, 1 072 804 octets = 76·13 924 + 14 580) | moyenne 0,285 ms, p99 0,322 ms, pire 0,367 ms ; charge 1,14 (sous charge) ; l'auteur : 0,283, 0,344, 0,384 | `nice -n 19 node tools/perf.mjs --trame` |

## 4. Mineurs neufs

- **n1 : la garde `pas === 1` de la publication n'est tenue par aucun essai.** La mutation `B7garde`
  (`if (w === ATTENTE_PUBLIEE)` sans `pas === 1`, tissu.js) passe les 76 essais de la série trame. Elle change le
  comportement : sonde-b7.mjs, demande posée après d = 0 à 9 tics, donne 2 publications au même tic pour d = 9 (le
  passage 1/s des tissus passifs tombe au tic où l'attente vaut 1 201), 1 ailleurs ; le code commis donne 1 partout.
  L'essai de la décision 73 (f) ne joue qu'une phase (d = 0). Attendu : l'essai joué aux 10 phases du bloc 1/s.
- **n2 : les champs 36 et 37 d'une autre souche ne sont tenus par aucun essai.** La mutation `B8tous` (écrire les champs
  36 et 37 sur toute cellule vivante, `proprio[i] === 0` au lieu de `!== 1`) passe les 76 essais : sceneColonie n'a
  qu'un organisme. Elle change la trame : sonde-b8.mjs (deux organismes à K = 2, acte II, réserve de P de 1 par cellule)
  donne, sur les 5 cellules de l'autre souche, une somme des champs 36 et 37 de 0 avec le code commis et de 5 sous la
  mutation. Le § 5.4 dit « 0 hors des cellules vivantes du joueur » ; la pénombre en dépend. Attendu : un essai de
  J3-19 (2) avec une seconde souche.
- **n3 : lot-c2.md se contredit.** L'en-tête (« J3-19 … n'est pas commencé (§ 3) »), le § 3 (« J3-19 … non commencé » et
  « J3-06, troisième seuil … attend J3-19 ») et le § 6 point 4 (« J3-19 et le troisième seuil de J3-06 restent au lot
  C2 ») disent encore l'état d'avant les corrections ; seule une parenthèse du § 3 renvoie au § 7. Attendu : ces trois
  passages marqués comme faits depuis (§ 7).

Deux autres mutations survivent et sont quasi équivalentes, sans défaut : l'attente non remise à 0 au paiement (`B9paye`,
la demande effacée la remet à 0 au tic suivant, et rien ne pose aujourd'hui une demande entre les deux) ; les champs 36
et 37 non remis à 0 à K = 1 (`B10K1`, chaque tampon naît à 0 et une partie ne change pas de K). Celle que l'auteur porte
au directeur (`typeEnAttente` d'une rivale dans la trame) survit pour la même raison que n2 : aucun essai n'a de
seconde souche.

## 5. Au directeur

1. **J3-05 point 3** (D2) : les mesures sont reproduites à l'identique sur 2e83be2 (6 cellules : lysat aux tics 4 248 à
   4 277 ; 9 : 1 675 à 1 679 ; 13 : 971 à 973, graines 1 à 10). Les quatre voies de lot-c2.md § 7 restent à trancher ;
   J3-05 reste « a faire » jusque-là.
2. **m5** : le reste du lysat (brûlé ou reformulation de la mutation 5 de J3-10) et l'état des colonies dans etatJ2, avec
   les propositions de lot-c2.md § 7.
3. **Choix de J3-19** (lot-c2.md § 7) : `typeEnAttente` du joueur seul dans la trame. trame.js (l. 11 et 12) fait entrer
   les événements du J2 (22 à 37) pour tout organisme ; le code 38 s'en écarte, pour la pénombre. Titres des champs,
   attente en tics, titres des six essais de taille gardés.
4. n1 et n2 peuvent se faire avec le lot suivant qui touche la trame (essais seuls).
