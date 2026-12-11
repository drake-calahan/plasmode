# Contre-épreuve du lot corps (0a, 0b, R et E sur j2)

Sept passages, le plus récent d'abord : la septième contre-épreuve (j2 à 6455c93, après la quatrième stabilisation et
les décisions 71 à 73), la sixième (j2 à 74b840a, après la correction des défauts 20 et 22), la cinquième (j2 à 0a5a1ca,
après la troisième stabilisation et les décisions 68 à 70), la quatrième (j2 à dee878d, après la correction du défaut
16), la troisième (j2 à c4b7c7b, après la seconde stabilisation et les décisions 63 à 67), la seconde (j2 à a46976a,
après les corrections), puis la première (j2 à 8eefa77). Les six plus anciennes sont gardées telles quelles. La quatrième
numérote ses défauts à partir de 18, la cinquième à partir de 20, la sixième à partir de 23, la septième à partir de 24 ;
chacune reprend les numéros des précédentes.

## Septième contre-épreuve (j2 à 6455c93, 09/12)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E, ni aucune des corrections jugées ici.

- Branche jugée : **j2 à 6455c93**. Commits jugés : `git log d44aa91..6455c93`, 10 commits :
  - décisions 71 et 72 : 10f3d89 (essais d'abord), ab2b595 (la forme), a58d375 (essais d'abord), 0dd0424 (essais
    refondus), 13f1df2 (l'adoption), 7582957 (suites de l'adoption : chauffe-corps.js, trame.js), 481a0d1 (montages
    refondus de J2-10 a et J2-04 a), 2b12828 (rapport, modele.md, grille) ;
  - décision 73 : ed54d85 et 6455c93 (rapport du lot 0b seul).
- `git log --stat d44aa91..6455c93` : dans src/, seuls changent contact.js (+17 −6), chauffe-corps.js (+25 −10) et
  trame.js (+4 −1) ; dans tools/, percee.mjs et reglage-contact.mjs ; dans tests/, contact, percee, traiter et ordre.
- Portée : contre-épreuve d'ensemble des lots 0a, 0b, R et E sur j2, sur les critères portés des § 7.2 à § 7.5, et sur
  le but du § 0.13 : `npm test` n'échoue plus que sur la dette nommée (6 essais, décision 64 d). Pour un critère dont le
  code n'a pas changé depuis la sixième contre-épreuve, je reprends son verdict quand la suite le garde vert, et je le dis.
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps 6455c93`. Deux copies jetables, du même commit :
  `/tmp/contre-j2-corps-bis` (l'historique, les sondes, la grille, les allocations, les séries R2) et
  `/tmp/contre-j2-corps-mut` (les mutations ; chaque fichier y est remis par `git checkout`, `git status --short` vide à
  la fin).
- Scripts, dans le scratchpad de la session (`contre-corps7/`) : `suite.sh` (`npm test` en seize tranches), `muter.sh`
  et `lot-mut.sh` (une mutation par `perl`, vérifiée appliquée, essais lancés, fichier remis), `percee7.mjs` (J2-02 a
  mesuré par mon propre relevé), `merci7.mjs`, `temoin7.mjs` et `temoin7b.mjs` (sondes), `r2.sh`, `r2b.sh`, `r2c.sh`
  (séries R2).
- **Toutes les mesures sont sous charge** : 4 cœurs partagés, tout sous `nice -n 19`, charge relevée de 0,4 à 7,8.
  Aucun temps de ce document n'a valeur de verdict.

### Verdict : **tenu**

- `npm test` : **1 179 essais, 1 173 réussis, 6 échecs**, 0 sauté, 0 à faire. Les 6 sont exactement la dette nommée
  (décisions 31 et 64 d). J2-01 c et l'intermittent R2 n'y sont plus.
- `npm run verifier` passe.
- Décision 71 : la forme, les deux grilles et le point adopté sont reproduits. Ma propre mesure de J2-02 a, écrite sans
  le relevé de l'auteur, rend les mêmes chiffres (20/20 en 7,378 pouls ; 14/20 en 7,820 à paroi 1,5 ; rapport 1,06).
  J2-02 a (rapport) entre à la dette nommée comme la décision le prévoit ; c'est le seul point porté qui n'est pas
  reproduit, et la décision le range avec la dette (décision 31 : la dette ne retient pas un lot).
- Décision 72 : le témoin de J2-01 d est ajouté, et la mutation R = 0 le fait tomber ; l'essai du défaut 23 prend N6.
- Décision 73 : R2 « une partie neuve » passe **83 fois sur 83** sous charge chez moi (la suite, trois séries de 30, 30
  et 20, et deux tours de la tranche 6 joués en même temps).
- Chaque essai neuf ou refondu précède son code et a été vu en échec ; chaque preuve par mutation de l'auteur que j'ai
  refaite tombe ; mes trois mutations (signe, ordre, oubli d'état) et une quatrième tombent toutes.

Restent trois défauts mineurs (24 à 26), au directeur, et l'écart que l'auteur déclare sur deux montages refondus.
Aucun défaut bloquant ni majeur.

### Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps7/suite.sh /tmp/contre-j2-corps …` : 135 fichiers, seize tranches, `nice -n 19 node --test --test-reporter=tap`, de 8 à 161 s par tranche, charge 0,4 à 7,0 (mes sondes et mes séries tournaient à côté) | **1 179 essais, 1 173 réussis, 6 échecs, 0 sauté, 0 à faire, 0 annulé.** |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 166 fichiers, syntaxe correcte » |
| Point adopté, grille | `nice -n 19 node tools/percee.mjs --grille --points "0.1,0.667,0,2,2" --graines 1-20 --essais` | égales **20/20, 7,38** pouls ; chitine **14/20, 7,82** (6 sans percée) ; c : **15** cellules ; d : 0 perdue, 230 tics au contact ; essais a à f : tous verts. **Identique** à la ligne d71-paroi2, point 4, de grille-d71.jsonl. |
| Deux autres points | la même, `--points "0.1,1,0,4,2;0.5,1,0,2,1"` | identiques aux lignes d71-paroi2 point 8 (20/20 en 4,99 ; 20/20 en 7,28 ; d : 1 perdue) et d71 point 25. |
| Grille publiée | lecture de grille-d71.jsonl par `node -e` | 27 lignes d71, 27 lignes d71-paroi2. Rapports de 0,797 à 1,223 sous paroi, de 0,815 à 1,459 sous paroi². Les points où les six essais passent : 3 sous paroi (19, 19, 17 percées à parois égales), 4 sous paroi² ; un seul perce 20/20 à parois égales, le point adopté. L'affirmation de l'auteur est exacte. |
| J2-02 a, mon relevé | `nice -n 19 node contre-corps7/percee7.mjs /tmp/contre-j2-corps-bis` (x0 et percée recalculés sur toute la maille, sans le code de percee.mjs) | parois égales : **20/20, 7,378** pouls ; paroi 1,5 : **14/20, 7,820** pouls, sans percée aux graines 9, 10, 12, 15, 16, 18. Rapport **1,060** pour 1,5 (écart −0,44). |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` | contact : **12 016 octets pour 24 728, tenu**, 0 ramassage (seuil tiré des événements : 22 du corps, 6 des structures) ; les deux corps vivent toute la fenêtre (34 et 36 cellules au tic 7 000). duelMiroir : **23 800 pour 41 940, tenu**, 0 ramassage. |
| Structures identiques | `nice -n 19 node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9 \| md5sum` | **05307f7f0ca18ae2a7fbad3e729cb74d**, le md5 des six contre-épreuves précédentes (J2-19 b inchangé). |
| R2, décision 73 | `contre-corps7/r2.sh` (copie bis) et `r2b.sh` (copie propre), lancés ensemble : 30 reprises chacun de `--test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs` ; puis `r2c.sh` : la tranche 6 deux fois en même temps (copies propre et bis) et 20 reprises à côté | **30 sur 30** (charge 1,75 à 3,82) ; **30 sur 30** (charge 1,30 à 3,82) ; **20 sur 20** (charge 0,90 à 7,78), et la tranche 6 deux fois sans échec (64 sur 64, deux fois). Avec la suite : **83 sur 83**. |

Les 6 échecs de la suite, tous de la dette nommée :
- « émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) » ;
- « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) » ;
- « émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (boîte ronde sans joueur,
  600 s ; pointes du délié dégelées, delieGele = 0) » ;
- « émergence : famine, à +180 s, … (graines 1 à 5) » et « … (graines 1 à 20) » ;
- « trésor : à deux nutriments, … base de non-régression prise à 05807ab (graines 1 à 3) ».

### Les essais précèdent-ils le code ?

Essais rejoués sur chaque commit (copie bis), fichiers tests/contact, percee (puis aussi chauffe-corps, perf-j2,
traiter, ordre) :

| Commit | Rôle | Résultat |
|---|---|---|
| 10f3d89 | essais d'abord | **6 échecs** : J2-01 c (rouge d'avant), J2-01 f refondu, les deux essais « décision 71 » de la forme et de l'affichage, les deux essais de percee.mjs (exports absents) |
| ab2b595 | la forme | 2 échecs : J2-01 c, et J2-01 f (« des cellules qui perdent à chaque paroi (1 : 29, 1,5 : 0) » : à l'échelle du cahier, la paroi 1,5 ne perd rien) |
| a58d375 | essais d'abord | **5 échecs** sur 85 : J2-01 c, J2-01 d (« témoin sans veine : … a perdu 0 cellules en 20 pouls »), J2-01 f, décision 68 (c), « le point adopté est en jeu » |
| 0dd0424 | essais refondus | les mêmes 5 |
| 13f1df2 | l'adoption | 8 échecs, tous hors du contact : chauffe (2, « merci : 0 »), J2-04 a (« la passe observe des structures à ces tics (0) »), J2-43 b (2), J2-10 a (3, « pas 2 : N 0 > R 0 »). J2-01 c, d, f, 68 (c) et le point adopté sont verts. |
| 7582957 | code : chauffe, trame | 4 échecs : J2-04 a et J2-10 a (3) ; la chauffe et J2-43 b sont verts avec leurs essais inchangés |
| 481a0d1 | montages refondus | 0 échec sur 85 |

Chaque essai neuf est commis avant son code et vu en échec. Les deux corrections de code de 7582957 sont jugées par des
essais déjà là, inchangés. Les refontes de 481a0d1 viennent après le code qui les fait tomber : ce sont des refontes de
montage, non des essais neufs (voir l'écart, plus bas).

### Mutations

Toutes dans la copie mut, par `contre-corps7/muter.sh` (diff et sortie gardés dans `contre-corps7/mut/`).

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| MA (auteur) : perte sans paroi, `dm = kC * exces` | contact.js | contact, « J2-01\|décision 71 » | **prise** : J2-01 f, décision 71 (forme) |
| MB (auteur) : affichage sans paroi | contact.js | idem | **prise** : J2-01 f, décision 71 (affichage) |
| MC (auteur) : paroi au lieu de paroi² | contact.js | idem | **prise** : J2-01 f, décision 71 (forme), décision 71 (affichage) |
| ME (auteur) : `let R = 0 * m[j]` | contact.js | « J2-01 d » | **prise**, par le témoin : « … (y = 10, x de 30 à 54) a perdu 0 cellules en 20 pouls ». Voir le défaut 24. |
| N6 (sixième contre-épreuve) : l'arête écrite avant le test d'arrêt | scenes.js | « défaut 23\|décision 68\|J2-01 » | **prise** : « décision 72, défaut 23 » (défaut 23 levé) |
| MG (auteur) : l'Appel de l'attaquante au cahier, `c1 = [29, 10], c2 = [30, 10]` | scenes.js | « décision 68 \(a\)\|J2-01 d » | **prise** : J2-01 d et décision 68 (a) refondu |
| Merci (auteur) : `presse` jamais vrai | traiter.js | « J2-10 a » | **prise** : 4 essais sur 5 (dont les 3 au montage refondu) |
| CH (preuve de 7582957, à moi) : la chauffe de la merci rendue à l'échelle en jeu | chauffe-corps.js | chauffe-corps | **prise** : les 2 essais de la chauffe |
| TR (preuve de 7582957, à moi) : ecrireJ2 revenu au court-circuit d'avant 7582957 | trame.js | perf-j2, « J2-43 b » | **prise** : les 2 essais J2-43 b (allocation et désoptimisation) |
| **N9, signe** (à moi) : `Nj = cA[j] + cF[j]` (la force propre ajoutée au lieu d'être ôtée) | contact.js | contact (32 essais) | **prise** : 7 échecs, dont J2-01 b, J2-01 f, la souche touchée, la décision 43 et J2-02 b (suivi) |
| **N10, ordre** (à moi) : la tenue publiée avant la moitié de diastole (`tenue[j] = R` avant `R *= 0.5`) | contact.js | contact | **prise** : J2-01 f |
| **N12, oubli d'état déclaré** (à moi) : la paroi lue une fois par numéro d'organisme et gardée dans un tableau du module, au lieu de `org.etatJ2.paroi` à chaque pas | contact.js | contact | **prise** : J2-01 f et les deux essais « décision 71 » |
| N11, oubli (à moi) : la chauffe de la merci ne rend pas `paroiPerte` | chauffe-corps.js | chauffe-corps, contact | **prise** : « décision 71 (forme) » et « le point adopté est en jeu » |

Mes trois mutations comptées sont N9 (signe), N10 (ordre) et N12 (oubli d'état déclaré). Les trois sont prises. N11 est
en plus, prise elle aussi. MA, MB et MC refont la preuve de la refonte de J2-01 f, MG celle de la décision 68 (a), Merci
celle de J2-10 a, et la mutation incluse dans J2-04 a (la passe avant les contacts) est jouée par l'essai lui-même, vert
dans la suite.

### Lecture du diff (d44aa91..6455c93)

- **contact.js** : `pe` vaut 1, paroi ou paroi² selon `REGLAGE_CONTACT.paroiPerte` ; la perte `kC·exces/pe` et
  l'affichage `ceil(pe·m/(6·kC·exces))` suivent la même forme. Aucun état neuf (un réglage de module, comme r0, kC et
  mordant avant lui), aucune allocation (un nombre local), aucun hasard, aucun ordre changé. `REGLAGE_CONTACT` vaut
  { r0 0,1, kC 0,667, force 0, mordant 2, paroiPerte 2 } ; `CONTACT` garde le cahier.
- **chauffe-corps.js** : la merci se chauffe à l'échelle du cahier, le réglage en jeu rendu dans un `finally` ; la
  chauffe publie deux troncs « premier » dans son monde jetable. Le réglage du module est changé puis rendu pendant la
  chauffe : cela ne vaut que parce que la chauffe tourne seule, au chargement. N11 montre qu'un oubli serait vu.
- **trame.js** : `cachee = (vues === 0) & (o !== 1)`, puis `cachee === 1`. Même valeur que l'ancienne condition pour
  tous les cas (x nul : `vues` vaut 0 et la ligne est vidée par `x === null` comme avant). TR montre que le court-circuit
  d'avant fait retomber J2-43 b.
- **tools/percee.mjs** : `GRILLE_D71`, `GRILLE_D71_PAROI2` (27 points chacune), `exposantParoi` (0 pour les points
  d55 et d68), `distanceD68` (somme des |ln| des rapports, **Choix** déclaré) et `choisirPoint`. Hors grille, les
  valeurs par défaut sont celles du jeu.
- **Essais** : `git diff d44aa91 6455c93 -- tests` retire 15 lignes, toutes dans les refontes déclarées (J2-01 f,
  décision 43, décision 68 (a) et (c), J2-04 a, le pas fabriqué de J2-10 a). Ni `skip`, ni `todo`, ni `only` ; aucun
  seuil changé. Deux noms citent encore une valeur d'avant (J2-01 f, décision 68 (c)) ; la règle interdit de les
  renommer, et l'auteur le porte au directeur.
- **Refonte de la décision 68 (a)** : l'Appel de l'attaquante est exigé à chaque tic avant la percée (décision 63), et
  après elle il n'est perdu que par son atteinte. C'est plus faible que l'ancien « aux 1 200 tics », mais c'est la
  lettre de la décision 63 ; la percée y est relevée comme J2-02 a. MG la fait tomber.
- **Commits** : les dix finissent par les deux lignes demandées ; aucun autre identifiant de modèle.

### Écart déclaré par l'auteur : deux montages refondus (481a0d1)

La décision 71 dit qu'un essai qui tombe est « rapporté, jamais recalé ». L'auteur a refondu le montage de deux essais
tombés à l'adoption, sans toucher aux assertions. J'ai vérifié chacun :
- **J2-04 a** (graine 3 → 5) : sur 13f1df2, l'essai tombe sur sa **précondition** (« la passe observe des structures à
  ces tics (0) »), non sur sa règle : aucune passe n'observe de structure aux tics tuants de la graine 3. C'est le cas
  des décisions 44 et 64 (b) (« la scène n'exerce plus le cas », graine libre pour un essai de règle). À la graine 5,
  l'essai est vert et sa mutation incluse y voit des cellules tuées.
- **J2-10 a** (pas fabriqué à l'échelle du cahier) : sur 13f1df2, « pas 2 : N 0 > R 0 » : au point adopté, le premier
  pas fabriqué tue la voisine du cœur, et il n'y a plus de pression à presser. La règle de la merci (N_j > R_j, six pas
  de suite) ne lit pas l'échelle de la perte. La mutation Merci fait tomber les trois essais refondus.
- Je ne compte pas ces refontes comme des défauts : elles changent un montage, aucun seuil, et elles sont déclarées. La
  lecture stricte reste au directeur (point 1 de l'auteur ; `git revert 481a0d1` les rend rouges).

### Verdict par défaut des contre-épreuves précédentes

| Défaut | Verdict | Constat |
|---|---|---|
| 1. npm test hors de la dette | **levé** | 6 échecs, exactement la dette nommée. |
| 2. contact (J2-01 c, J2-02 a) | **levé sous la décision 71** | J2-01 c est vert (15 cellules pour 10). J2-02 a : percées et moyenne tenues à parois égales ; le rapport (1,06 pour 1,5) entre à la dette nommée, comme la décision le prévoit. |
| 4. décision 60 (R2) sous charge | **levé** | 83 sur 83 chez moi, après les 110 sur 110 de l'auteur. Au taux de 1 sur 30 de la sixième contre-épreuve, 83 passages de suite avaient environ 6 % de chances d'arriver. |
| 21. J2-01 d sous R = 0 | **levé à la lettre de la décision 72** | Le témoin est ajouté dans le même essai, et ME le fait tomber. Mais la prise vient de la fenêtre du témoin, non de la tenue (défaut 24). |
| 23. veine au front sans essai | **levé** | N6 est prise par l'essai neuf. |

### Verdict par critère porté

| Lot | Critère | Verdict | Constat |
|---|---|---|---|
| 0a | J2-01 a, b, e | tenu | Verts dans la suite ; N9 fait tomber J2-01 b. |
| 0a | J2-01 c | tenu | Vert ; 15 cellules (seuil 10) au point adopté, par l'essai et par percee.mjs. |
| 0a | J2-01 d | tenu | Vert ; 0 cellule, 230 tics au contact. Le témoin de la décision 72 est vert (4 cellules). Limite : défaut 24. |
| 0a | J2-01 f (refondu, décision 71) | tenu | Vert ; MA, MB, MC, N9, N10 et N12 le font tomber. Ancien et nouveau cités dans l'essai et dans lot-0a.md. |
| 0a | J2-02 a (percées, moyenne à parois égales) | tenu | 20/20, 7,378 pouls, par mon relevé et par percee.mjs. |
| 0a | J2-02 a (rapport à paroi 1,5) | non reproduit, **à la dette nommée** | 1,06 pour 1,5 (écart −0,44) ; 6 graines sans percée à paroi 1,5. La décision 71 le range à la dette, à rejuger au lot L. |
| 0a | J2-02 b (fonction de relevé), J2-04 b, J2-05, J2-06, J2-08 (a à h), J2-09, J2-11 (a, b), J2-13, J2-42, J2-44 | tenu | Code inchangé hors du contact ; verts dans la suite. |
| 0a | J2-04 a | tenu | Vert à la graine 5 (montage refondu, déclaré) ; sa mutation incluse est vue. |
| 0a | J2-10 (a à d) | tenu | Verts ; Merci fait tomber les essais refondus de (a). |
| 0a | J2-43 b, allocation et désoptimisations | tenu | contact 12 016 / 24 728 ; duelMiroir 23 800 / 41 940 ; 0 ramassage ; essais de désoptimisation verts ; TR les fait tomber. |
| 0a | J2-43 a, f (temps) | non vérifiable | Temps sous charge (§ 8). |
| 0b | R2 (décisions 60, 66, 73) | tenu | 83 sur 83 sous charge, dont trois séries (30, 30, 20). |
| 0b | J2-14, J2-15 (règle), J2-20 | tenu | Aucun fichier de 0b touché ; verts dans la suite. |
| 0b | J2-19 b | tenu | md5 inchangé (05307f7f…). |
| 0b | J2-43 d (temps) ; J2-16, J2-17, J2-18 (a, b), J2-19 a, J2-21, J2-22, J2-25 (premiers passages) | non vérifiable | Temps sous charge ; publications sans verdict ici (le verdict est à L). |
| R | J2-10 e, J2-11 (restriction), J2-12 (sauf a sur Premier contact, et g) | tenu | Aucun fichier de R touché ; verts dans la suite au point adopté. Limite : défaut 25. |
| R | J2-43 c (temps) | non vérifiable | Temps sous charge ; banc hors d'atteinte (décision 67). |
| E | J2-27 (b, c, d), J2-28, J2-29, J2-62 b (calcul) | tenu | Aucun fichier de E touché ; verts dans la suite. |

### Défauts

24. **Mineur, au directeur. Le témoin de J2-01 d prend R = 0 par sa fenêtre, non par la tenue.**
   - Reproduction : `nice -n 19 node contre-corps7/temoin7b.mjs /tmp/contre-j2-corps-bis` (la scène du témoin, graine 1 ;
     r0 = 0 rend R = 0 comme ME) :
     - point adopté : premier contact au tic 212, front de la défenseuse sur y = 10 en xT = 30 ; 15 cellules de la ligne
       y = 10 meurent au contact en 20 pouls, dont 4 à x ≥ 30 (celles que le témoin compte) ;
     - r0 = 0 : 11 cellules de la même ligne meurent, toutes à x = 25 ou 26, donc 0 à x ≥ 30, et le témoin tombe.
     - `contre-corps7/temoin7.mjs`, graines 1 à 3 : sous r0 = 0, la défenseuse perd 33, 56 et 46 cellules au contact
       (34, 55 et 37 au point adopté) ; son x minimal passe de 29 à 25 ou 26 : elle avance, elle ne recule pas.
   - Constat : sans tenue, la défenseuse perd autant de cellules ; seulement, son front a avancé au-delà de xT avant de
     mourir, et le témoin ne compte que x ≥ xT. Le témoin tel que la décision 72 l'écrit (« la défenseuse perd au moins
     une cellule en 20 pouls ») resterait vert sous R = 0. L'explication du rapport (« sans tenue, la défenseuse
     recule ») est démentie par la mesure. La décision 72 est tenue à la lettre (le témoin est ajouté), mais J2-01 d ne
     vérifie toujours pas que la veine tient par sa tenue.
   - Attendu : le directeur tranche. Proposition : la voie (b) du point 4 de l'auteur, une assertion directe de tenue
     dans J2-01 d (R_j > N_j sur les cellules de la veine au contact), vue en échec sous ME.
25. **Mineur, au directeur (lot R). L'estimateur de Morsure des rivales garde la forme du cahier.**
   - Reproduction : src/logique/rivales/estimateurs.js:163-165 lit `C = D.contact` (rivales/donnees.js:39 : r0 1,
     kC 0,1) et calcule `min(mc, 60·kC·max(0 ; NM − Fc − Rc))`, sans `mordant`, sans division par la paroi.
   - Constat : en jeu, la perte vaut kC 0,667 × mordant 2 sur paroi². Les rivales estiment la Morsure sur une autre
     règle que celle qui se joue ; les essais de R restent verts parce qu'ils jugent l'estimateur sur sa propre formule.
     C'est le point 6 de l'auteur.
   - Attendu : que l'estimateur lise `REGLAGE_CONTACT` et divise par paroi^e, essai d'abord, au lot R ; ou que le
     directeur garde la formule du cahier par décision.
26. **Mineur, au directeur. La merci n'est plus éprouvée qu'à l'échelle du cahier.**
   - Reproduction : tests/traiter.test.mjs (`pas`, 481a0d1) et src/logique/chauffe-corps.js (`merciPuisTraiter`,
     7582957) jouent leurs pas à r0 1, kC 0,1, mordant 1, forme d'avant ; au point adopté, le pas fabriqué tue la voisine
     du cœur au premier pas (« pas 2 : N 0 > R 0 », 13f1df2).
   - Constat : la règle ne lit pas l'échelle, et la mutation Merci est prise ; mais aucun essai ne montre une merci
     atteinte au point adopté. Ma sonde `contre-corps7/merci7.mjs` (scène contact, Morsure du corps 1, graines 1 à 10,
     4 000 tics) ne voit aucun `coeurAMerci`, ni au point adopté ni au point du cahier : la scène ne départage pas.
   - Attendu : au lot L, sur Premier contact, relever que la merci arrive au point adopté (J2-10 d, dont la victoire est
     à L) ; sinon, le directeur revoit le compte de six pas avec l'échelle.

### Au directeur

1. **Écart des montages refondus** (481a0d1) : je le juge conforme aux décisions 44, 52 et 64 (b), parce que les deux
   essais tombaient sur leur précondition, non sur leur règle, et que leurs mutations sont prises. La lecture stricte de
   « jamais recalé » reste la vôtre.
2. **« Meilleur point »** : le choix de l'auteur se vérifie sur la grille publiée. À noter : le point (r0 0,1 ; kC 1 ;
   mordant 4 ; paroi²) donne le meilleur rapport (1,459, et 20/20 dans les deux batteries), mais sa moyenne à parois
   égales vaut 4,99 pour 5 et J2-01 d y perd une cellule.
3. **J2-02 a à la dette** : la dette des essais de `npm test` reste de 6 noms ; J2-02 a se mesure par percee.mjs.
   Le relevé compte une graine sans percée comme un manque ; à paroi 1,5, la Chitineuse résiste surtout en ne cédant pas
   du tout (6 graines). La proposition 3 de l'auteur (borne basse, ou pas jusqu'à la première cellule tuée) mérite
   d'être tranchée avant le lot L.
4. **Défauts 24 à 26** : mineurs, sans effet sur `npm test`. Le 24 se règle par un essai, le 25 au lot R, le 26 au lot L.
5. **Décision 73** : R2 est vert partout chez moi. La proposition 2 de l'auteur (dire, dans le message d'échec, quelles
   passes allouent) rendrait une rechute diagnosticable du premier coup ; elle ne touche ni seuil ni montage.

## Sixième contre-épreuve (j2 à 74b840a, 09/12)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E, ni aucune des corrections jugées ici.

- Branche jugée : **j2 à 74b840a**. Commits jugés : `git log 9eb5d93..74b840a`, 4 commits :
  - défaut 20 : 5693bdc (essais d'abord, tests/alloc-rares.test.mjs), a18c0f7 (correction, structures/installation.js et
    travail.js) ;
  - défaut 22 : 4ad64c8 (un essai ajouté à tests/contact.test.mjs, aucun code) ;
  - 74b840a (rapport, docs/v2/j2/lot-corps.md).
- `git log --stat 9eb5d93..74b840a` : dans src/, seuls changent structures/installation.js (+10 −10) et
  structures/travail.js (+1 −1). Le jeu n'a pas d'autre ligne changée depuis la cinquième contre-épreuve.
- Portée : seconde contre-épreuve d'ensemble des lots 0a, 0b, R et E sur j2, sur les critères portés des § 7.2 à § 7.5,
  et sur le but du § 0.12 : `npm test` n'échoue plus que sur la dette nommée (6 essais, décision 64 d). Je rejoue la suite
  entière et mes commandes. Pour un critère dont le code n'a pas changé depuis la cinquième contre-épreuve, je reprends son
  verdict quand la suite le garde vert, et je le dis.
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps 74b840a`. Deux copies jetables :
  - `/tmp/contre-j2-corps-bis` : l'historique (essais rejoués sur 5693bdc, a18c0f7 et 4ad64c8~1), la sonde, les
    empreintes, la grille, les allocations et les séries ;
  - `/tmp/contre-j2-corps-mut` : les mutations et la sentinelle. Chaque fichier y est remis par `git checkout` après
    l'essai (`git status --short` vide à la fin).
- Scripts, dans le scratchpad de la session (`contre-corps6/`) :
  - `suite.sh` : `npm test` en seize tranches ;
  - `muter.sh` et `lot-mut.sh` : une mutation par `perl`, vérifiée appliquée (diff gardé), essais lancés, fichier remis ;
  - `empr6.mjs` : empreintes et hachage des événements sur des parties que l'auteur n'a pas prises, et une reprise
    après la mort d'un organisme ;
  - `sonde-deux.mjs` : la sonde à deux organismes de la cinquième contre-épreuve ;
  - `n6.mjs`, `n7.mjs` : l'effet de mes mutations N6 et N7 hors des essais ;
  - `series.sh` : 15 reprises de l'essai R2 « une partie neuve », puis 10 reprises de l'essai d'allocation de
    tests/tic.test.mjs.
- **Toutes les mesures sont sous charge** : 4 cœurs partagés, tout sous `nice -n 19`, charge relevée de 0,4 à 7,2.
  Aucun temps de ce document n'a valeur de verdict.
- Incident de méthode, corrigé : une première passe de ma mutation N7 a été faussée (j'ai remis la copie mut pendant
  qu'elle tournait). Elle est écartée (`mut/N7-oubli-invalide.tap`) et rejouée seule ; seul le second résultat compte.

### Verdict : **renvoyé**

Ce que j'ai rejoué du rapport de l'auteur est exact :
- le défaut 20 est levé : l'essai à deux organismes échoue sur 5693bdc (« 366 passes sur 366 allouent (58560 octets en
  tout) », graines 1, 2, 3 : 146, 183, 37 passes) et passe sur a18c0f7. Ma sonde ne trouve plus aucune passe qui alloue,
  même quand aucun compilateur ne compile seuilsOrganisme, preparer ou passeStructures ;
- la correction ne change aucune valeur : sur six parties que l'auteur n'a pas prises, et sur une reprise après la mort
  d'un organisme, les empreintes et les événements sont identiques avant la correction, après elle, et sous ma
  sentinelle NaN ;
- le défaut 22 est levé : l'essai de reprise prend N3 (« reprise, tic 301 : arête (25, 10) ») ;
- la grille au point du cahier rend la ligne publiée à l'identique (8/20 et 8/20, 8,32 et 8,41 pouls, c : 1 cellule) ;
- J2-43 b tient sur contact et duelMiroir ; le md5 de stabilite-structures est inchangé ;
- `npm run verifier` passe.

Le lot reste **renvoyé**, pour deux raisons :
- **le contact** (défaut 2, majeur, au directeur) : J2-01 c et J2-02 a ne sont toujours pas reproduits. Aucun point de
  la grille ne les tient, et c'est le cas « si rien ne tient encore » de la décision 68 (c), qui revient au directeur ;
- **la décision 60 sous charge** (défaut 4, majeur, rouvert) : ma suite entière a **8 échecs**, et non les 7 du rapport.
  Le huitième est l'essai R2 « une partie neuve », avec la signature « médiane 16 octets par passe sans événement », déjà
  vue à la seconde contre-épreuve. Sur 30 passages de l'essai sous charge (la suite, puis 29 reprises), il tombe **1 fois**.
  La décision 60 demande 30 sur 30, deux fois.

Un défaut mineur neuf : ma mutation d'ordre N6 n'est prise par aucun essai vert. L'essai de la décision 68 (b) ne vérifie
pas que la veine au front s'arrête au front (défaut 23).

### Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps6/suite.sh /tmp/contre-j2-corps …` : `find tests -name "*.test.mjs" \| sort` (135 fichiers), seize tranches, `nice -n 19 node --test --test-reporter=tap`, de 10 à 177 s par tranche, charge 0,4 à 6,3 (mes mutations tournaient à côté pendant une partie de la suite, dont la tranche 6) | **1 173 essais, 1 165 réussis, 8 échecs, 0 sauté, 0 à faire, 0 annulé.** |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 166 fichiers, syntaxe correcte » |
| Défaut 20, ma sonde | `nice -n 19 node --allow-natives-syntax --expose-internals --no-warnings --turbo-filter=-F --maglev-filter=-F contre-corps6/sonde-deux.mjs G`, pour F = seuilsOrganisme, preparer, passeStructures et G = 1, 4 (copie bis à 74b840a) | Les six : **0 passe qui alloue** (graine 1 : 146 passes de l'organisme mort pendant que l'autre vit ; graine 4 : 51). La cinquième contre-épreuve mesurait, à 0a5a1ca et graine 1, 146 sur 146, 23 360 octets. |
| Défaut 20, valeurs | `nice -n 19 node contre-corps6/empr6.mjs` à 74b840a, à 5693bdc (avant la correction), et à 74b840a sous la sentinelle (copie mut : `if (n === 0) { X.Thi = NaN; X.Tlo = NaN; X.epais = NaN; X.epaisBas = NaN; X.seuils[0] = NaN; X.seuils[1] = NaN; }` après le compte des cellules, dans preparer) | Les trois sorties sont **identiques à l'octet**. duelMiroir graines 4, 5, 6 (11 000 tics, premier mort aux tics 5 331, 5 279, 5 337) : 2452823853, 4048166052, 184117959 ; deuxOrganismes graine 9 (6 000 tics) : 2758124592 ; contact en miroir graine 2 (3 000 tics) : 1356985137. Reprise : duelMiroir graine 4, instantané JSON pris 100 tics après la première mort, restauré dans une scène de graine 9 déjà jouée 300 tics : **aucun écart d'empreinte sur 1 500 tics**. |
| Grille, point du cahier | `nice -n 19 node tools/percee.mjs --grille --points "1,0.1,0,1" --graines 1-20` | **8/20 et 8/20** percées, 8,32 et 8,41 pouls (rapport 1,01) ; c : t0 202, **1** cellule ; d : t0 194, xV 28, 0 perdue, 340 tics ; `tient` : J2_02a faux, c faux, d vrai. Identique à la ligne d55 0 de docs/v2/j2/grille-d68.jsonl (133 lignes). |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` | contact : **7 672 octets pour 16 384, tenu**, 0 ramassage. duelMiroir : **25 744 pour 41 940, tenu**, 0 ramassage ; le monde vit toute la fenêtre (92 et 98 cellules au tic 7 000). |
| Structures identiques | `nice -n 19 node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9 \| md5sum` | **05307f7f0ca18ae2a7fbad3e729cb74d**, le md5 des cinq contre-épreuves précédentes. |
| Série R2 | `contre-corps6/series.sh` (copie bis) : 15 reprises de `--test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs` ; puis la tranche 6 de la suite rejouée deux fois en même temps ; puis 6 × 2 reprises de l'essai, deux à la fois (copie propre et bis) | **15 sur 15** (charge 1,8 à 7,2) ; tranche 6 : **2 sur 2** sans échec (charge 4,7) ; **12 sur 12** (charge 1,9 à 2,0). Avec la suite : **29 sur 30**. |
| Décision 70, rejeux | le même script : 10 reprises de l'essai « allocations avec la passe des structures … » de tests/tic.test.mjs | **10 sur 10**, charge 2,8 à 6,1. |

Les 8 échecs de la suite :
- la dette nommée (décisions 31 et 64 d), 6 :
  - « émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) » ;
  - « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) » ;
  - « émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (…) » ;
  - « émergence : famine, à +180 s, … (graines 1 à 5) » et « … (graines 1 à 20) » ;
  - « trésor : à deux nutriments, … base de non-régression prise à 05807ab (graines 1 à 3) » ;
- le contact (décision 68 (c), au directeur), 1 : J2-01 c, « le bord capillaire a perdu 1 cellules en 10 pouls » ;
- la décision 60, 1 : « une partie neuve : la passe alloue au plus 1 Kio par passe sans événement sur ses 1 000
  premières passes, et presque rien de ce que le tic alloue » (tests/structures-moteur.test.mjs:113), « médiane 16 octets
  par passe sans événement ; 16 !== 0 », tranche 6, charge 4,3 à 4,9 (défaut 4, rouvert).

### Les essais précèdent-ils le code ?

| Commits | Essais | Sur le commit des essais | Sur le commit du code |
|---|---|---|---|
| 5693bdc → a18c0f7 (défaut 20) | alloc-rares, motif « décision 70 » | **1 échec sur 4** : la variante à deux organismes sans compilation de seuilsOrganisme, « 366 passes sur 366 allouent (58560 octets en tout) » | 4 sur 4 |
| 4ad64c8 (défaut 22) | contact, motif « décision 68 \(b\) » | sur 4ad64c8~1 : 1 sur 1 (l'ajout n'y est pas). Aucun commit de code : l'essai est un trou comblé, et N3 le fait tomber (plus bas). | — |

`git log -p 9eb5d93..74b840a` : a18c0f7 est le seul commit qui touche src/, et il suit le commit de ses essais. 4ad64c8 ne
touche que tests/contact.test.mjs (+17, rien de retiré), 74b840a que docs/.

### Mutations

Toutes dans la copie mut, par `contre-corps6/muter.sh`. Chaque fichier est remis après l'essai. J2-01 c est rouge sur le
code ; je ne compte pas sa chute comme une prise.

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| A-D20 (la correction retirée : `if (n === 0) seuilsOrganisme(X, org);` remis après le compte des cellules) | structures/installation.js | alloc-rares, « décision 70 » | **prise** : 2 échecs sur 4, les deux variantes sans compilation : « 200 passes sur 200 allouent (32000 octets en tout) » (un organisme) et « 366 passes sur 366 allouent » (deux organismes) |
| N3 (cinquième contre-épreuve) : tenirVeineFront lit une variable du module posée par sceneContact | scenes.js | contact (28 essais) | **prise** : « scène contact, décision 68 (b) », « reprise, tic 301 : arête (25, 10) » |
| A-R0 (limite de l'auteur) : `let R = 0 * m[j]` | contact.js | contact, « J2-01 » | J2-01 a tombe ; **J2-01 d reste vert** (défaut 21, inchangé) |
| **N5, signe** (à moi) : la veine au front teste la voisine de l'ouest (`proprio[i - 1]`) au lieu de celle de l'est | scenes.js | contact, « décision 68\|J2-01 » | **prise** : J2-01 d (« la veine imposée est posée jusqu'à la colonne du premier contact : arête (29, 10) ») et décision 68 (b) (« tic 1 : arête (35, 10) ») |
| **N6, ordre** (à moi) : dans tenirVeineFront, l'arête est écrite avant le test d'arrêt (`D[4 * i] = D0; if (…) break;`) : la veine déborde d'une arête au-delà du front | scenes.js | contact, « décision 68\|J2-01 » | **non prise** : 11 sur 12, seul J2-01 c, déjà rouge (défaut 23). L'effet est réel : `contre-corps6/n6.mjs` (scène de la décision 68 (b), 2 000 tics) donne des empreintes différentes dès le tic 250 ; l'arête est de la cellule à l'ouest du front vaut 400 au lieu de 0, puis, au contact (tic 1 000), l'arête de la cellule de l'attaquante. |
| N7, oubli d'état (à moi) : après une restauration, l'index des sites n'est plus refait (`X.sitesVersion = -1` retiré d'apresRestauration) | structures/installation.js | etat, jumelle, structures-parties, structures-suivi, coupe-etrangere, partie (85 essais) | non prise, **mais équivalente** sur ce que j'ai pu fabriquer : `contre-corps6/n7.mjs`, trois reprises dans une partie déjà jouée (référence 7 → 8, référence 3 → 9, duelMiroir 1 → 2), aucun écart d'empreinte sur 1 500 tics, avec ou sans la mutation. L'index ne se refait que si le nombre de gisements change ; ces scènes ont les mêmes gisements. Je ne la compte pas, et je la remplace par N8. |
| **N8, oubli d'état déclaré** (à moi) : les bits `noues` (contactNoue publié une fois par paire) gardés dans un tableau du module au lieu de `etatJ2.noues` | contact.js | contact, carnet-acte1, trame-j2 (47 essais) | **prise** : « souche touchée : … contactNoue est publié une fois, au premier contact de la paire » (« 0 !== 1 ») et « contact : un instantané pris entre deux pas de contact … se restaure à l'identique » |

Mes trois mutations comptées sont N5 (signe), N6 (ordre) et N8 (oubli d'état déclaré). N5 et N8 sont prises ; N6 ne l'est
pas (défaut 23). A-D20 et N3 refont les preuves des essais neufs : chacun tombe sous la mutation qu'il vise.

### Lecture du diff (9eb5d93..74b840a)

- **structures/installation.js, travail.js** :
  - preparer n'appelle plus seuilsOrganisme pour un organisme sans cellule. Le cache `X.seuilsP` est retiré de travail.js,
    de preparer, de seuilsOrganisme et des deux crochets de restauration et de copie. seuilsOrganisme n'est plus appelée
    que par noterCellule, une fois par cellule, comme avant ;
  - pour un organisme sans cellule, `X.Thi`, `X.Tlo`, `X.epais`, `X.epaisBas` et `X.seuils` gardent les valeurs de la
    dernière passe d'un organisme à cellules. C'est un état du travail, hors de l'état déclaré, et il diffère d'une
    instance à l'autre (après une restauration, il vient de l'histoire du monde où l'on restaure). Il est donc sans effet
    seulement si rien ne le lit pour un organisme sans cellule. J'ai relu les lecteurs (`grep` de X.Thi, X.Tlo, X.epais,
    X.seuils dans src/) : lignes.js:94 (dans la boucle des cellules, `n = X.nCellules`), extraction.js:107, 160, 195, 251
    et 480 (masque, cellules, candidats, sites des segments), carrefours.js:53 (sommets), tableau.js:102 et 104, après
    `if (pr < 0) return;` et `if (nt < 2 || nLp === 0) return;`. Aucun ne lit hors de src/logique/structures/. Ma
    sentinelle NaN et ma reprise après une mort le confirment (tableau des commandes) ;
  - **déterminisme** : aucune lecture neuve, aucun hasard, aucun ordre changé ;
  - **allocations** : une ligne de moins dans une fonction d'une fois par passe ; plus rien n'y manie de décimal pour un
    organisme sans cellule, ce que la décision 66 demande ;
  - le commentaire de preparer dit la règle et sa preuve.
- **tests/alloc-rares.test.mjs** (+48) : la sonde de la cinquième contre-épreuve, graines 1 à 3, au moins 100 passes et 0
  passe qui alloue ; rien de retiré. Elle compte les passes par `tic % 10` (1 pour l'organisme 1, 3 pour le 2), comme ma
  sonde : c'est la phase des passes dans duelMiroir.
- **tests/contact.test.mjs** (+17) : la reprise de veineFront, instantané par JSON, autre graine (5) et autre calibre
  (250). Rien n'est retiré de l'essai.
- **Essais affaiblis, seuils recalés** : aucun. `git diff 9eb5d93 74b840a -- tests` n'a que des lignes ajoutées, ni
  `skip`, ni `todo`, ni `only`.
- **lot-corps.md** : les chiffres que j'ai rejoués y sont exacts. Le rapport annonce 7 échecs ; j'en ai 8, le huitième
  étant l'intermittent R2 (défaut 4).

### Verdict par défaut des contre-épreuves précédentes

| Défaut | Verdict | Constat |
|---|---|---|
| 1. npm test hors de la dette | **non levé** | 2 échecs hors de la dette nommée dans ma suite : J2-01 c (défaut 2) et l'intermittent R2 (défaut 4). |
| 2. contact (J2-01 c, J2-02 a) | **non levé** (au directeur) | Grille au point du cahier identique à la ligne publiée ; aucun des 133 points ne tient tout. |
| 4. décision 60 (R2) sous charge | **rouvert** | Levé à la troisième contre-épreuve (deux séries de 30 sur 30). Ici : 29 sur 30, la signature « médiane 16 octets » revient dans la suite entière. |
| 20. décision 70 à deux organismes | **levé** | Essai d'abord vu en échec sur 5693bdc, vert sur a18c0f7 ; A-D20 le fait tomber ; ma sonde : 0 passe qui alloue pour trois fonctions privées de compilation ; valeurs identiques. |
| 21. J2-01 d sous R = 0 | **non levé** (au directeur) | Inchangé : A-R0 laisse J2-01 d vert. |
| 22. reprise de veineFront sans essai | **levé** | N3 est prise par l'essai ajouté. |

### Verdict par critère porté

| Lot | Critère | Verdict | Constat |
|---|---|---|---|
| 0a | J2-01 a, b, e, f | tenu | Verts dans la suite ; A-R0 fait tomber J2-01 a. Code du contact inchangé. |
| 0a | J2-01 c | **non reproduit** | Rouge : 1 cellule pour 10 (défaut 2). |
| 0a | J2-01 d | tenu, avec une limite | Vert ; pris par N5. Il ne prend pas R = 0 (défaut 21). |
| 0a | J2-02 a | **non reproduit** | 8/20 et 8/20, rapport 1,01 pour 1,5 (défaut 2). |
| 0a | J2-02 b, J2-04, J2-05, J2-06, J2-08 (a à h), J2-09, J2-10 (a à d), J2-11 (a, b), J2-13, J2-42, J2-44 | tenu | Code inchangé depuis la cinquième contre-épreuve ; verts dans la suite. N8 fait tomber l'essai de reprise du contact. |
| 0a | J2-43 b, allocation | tenu | contact 7 672 / 16 384 ; duelMiroir 25 744 / 41 940 ; 0 ramassage. Le défaut 20 est levé : la passe d'un organisme mort n'alloue plus, qu'un autre vive ou non. |
| 0a | J2-43 b, désoptimisations | tenu | Les essais de désoptimisation de contact, duelMiroir et tic sont verts dans la suite. |
| 0a | J2-43 a, f (temps) | non vérifiable | Temps sous charge (§ 8). |
| 0a | Décision 70 | tenu | 10 reprises de l'essai de tic.test sous charge, 10 sur 10 ; les quatre essais de la décision 70 sont verts ; ma sonde à deux organismes ne trouve rien. |
| 0b | J2-14, J2-15 (règle), J2-20 | tenu | Verts dans la suite. |
| 0b | J2-19 b | tenu | md5 inchangé (05307f7f…), donc 0,08 pour 0,2 comme à la cinquième contre-épreuve. |
| 0b | R2 (décisions 60 et 66) | **non reproduit** | 29 sur 30 sous charge ; la décision demande 30 sur 30, deux fois (défaut 4). |
| 0b | J2-43 d (temps) ; J2-16, J2-17, J2-18 (a, b), J2-19 a, J2-21, J2-22, J2-25 (premiers passages) | non vérifiable | Temps sous charge ; publications sans verdict ici (le verdict est à L). |
| R | J2-10 e, J2-11 (restriction), J2-12 (sauf a sur Premier contact, et g) | tenu | Aucun fichier de R touché ; verts dans la suite. |
| R | J2-43 c (temps) | non vérifiable | Temps sous charge ; banc hors d'atteinte (décision 67). |
| E | J2-27 (b, c, d), J2-28, J2-29, J2-62 b (calcul) | tenu | Aucun fichier de E touché ; verts dans la suite. |

### Défauts

2. **Majeur, au directeur. Contact : J2-01 c et J2-02 a manqués** (repris).
   - Reproduction : la suite (« le bord capillaire a perdu 1 cellules en 10 pouls ») ;
     `nice -n 19 node tools/percee.mjs --grille --points "1,0.1,0,1" --graines 1-20` (8/20 et 8/20, rapport 1,01).
   - Attendu : l'arbitrage du directeur entre les voies du rapport de l'auteur (lot-0a.md, décision 68).
4. **Majeur, rouvert. Décision 60 : l'essai R2 « une partie neuve » tombe encore sous charge.**
   - Reproduction : `contre-corps6/suite.sh` dans la copie propre à 74b840a, tranche 6 (tests/alloc-rares,
     coeur-repu, distances, horloge, masque-descente, ondes-camera, portrait, structures-moteur, troncons), lancée
     pendant que mes mutations tournaient, charge 4,3 à 4,9 : « médiane 16 octets par passe sans événement ; 16 !== 0 »
     (tests/structures-moteur.test.mjs:133). Puis 29 reprises sans échec (15 seules, charge 1,8 à 7,2 ; la tranche 6
     deux fois en même temps ; 12 deux à deux).
   - Constat : 1 échec sur 30. C'est la signature de la seconde contre-épreuve (29 sur 30, « médiane 16 octets »), que la
     troisième avait jugée levée (deux séries de 30 sur 30). Le cahier demande que la passe n'alloue rien quel que soit
     l'état du compilateur (décisions 60 et 66), et 30 sur 30 sous charge, deux fois.
   - Cause : non trouvée. Elle ne vient probablement pas de a18c0f7. La partie de l'essai (sceneJeu, graine 7) a un seul
     organisme, vivant pendant les 1 000 passes ; la ligne retirée n'y jouait donc jamais. Mais retirer un appel change
     la taille de preparer, donc peut-être le moment où elle est compilée : je ne peux pas l'exclure sans une série
     comparée à 0a5a1ca, que je n'ai pas faite.
   - Attendu : la méthode de la décision 70. Rejouer l'essai 50 fois dans les conditions de la suite (la tranche 6 avec une
     charge à côté). S'il retombe, chercher la fonction d'une fois par passe qui dépend encore de sa compilation, en privant
     de compilation les fonctions de la passe une à une (`--turbo-filter=-F --maglev-filter=-F`, comme les essais
     R2 existants). Puis la réparer dans le code. Le seuil ne bouge pas.
21. **Mineur, au directeur. J2-01 d ne prend pas la tenue** (repris, inchangé). Reproduction : mutation A-R0 ; J2-01 d
    reste vert. Attendu : le directeur tranche avec l'échelle (proposition (a) de l'auteur).
23. **Mineur, neuf. L'essai de la décision 68 (b) ne vérifie pas que la veine au front s'arrête au front.**
   - Reproduction : copie mut, dans tenirVeineFront (src/logique/scenes.js),
     `if (proprio[i] !== 2 || proprio[i + 1] !== 2) break; D[4 * i] = D0;` devient
     `D[4 * i] = D0; if (proprio[i] !== 2 || proprio[i + 1] !== 2) break;`. Puis
     `node --test --test-name-pattern="décision 68|J2-01" tests/contact.test.mjs` : 11 sur 12, seul J2-01 c, déjà rouge.
   - Constat : la scène pose alors D = 400 sur une arête qui n'est plus celle du corps 2. C'est d'abord l'arête de la
     cellule libre à l'ouest du front, puis, au contact, celle de la cellule de l'attaquante (`contre-corps6/n6.mjs` :
     empreintes différentes dès le tic 250, « D(x−1, E) = 400.00 » contre 0.00). Le montage de J2-01 d, « capillaire
     contre une veine », change donc sans qu'aucun essai vert ne le voie. Les essais vérifient que la veine est tenue
     jusqu'au front, mais pas qu'elle s'y arrête.
   - Attendu : dans l'essai « scène contact, décision 68 (b) », à chaque tic relevé, l'arête est de la première cellule à
     l'ouest du front (qui n'est pas au corps 2) ne vaut pas la veine tenue. Il faut voir l'essai échouer sous N6. C'est
     un essai de montage, sans seuil neuf.

### Au directeur

1. **Contact** (défaut 2) : rien de neuf. L'arbitrage entre les voies de lot-0a.md reste le seul moyen de ramener
   J2-01 c dans le vert, ou de l'en sortir par décision.
2. **Décision 60** (défaut 4, rouvert) : un échec sur 30 sous charge, à la signature déjà vue. Proposition : 50 rejeux
   dans les conditions de la suite. S'il retombe, la recherche de la fonction par privation de compilation, puis la
   réparation dans le code, comme la décision 70 l'a fait pour tic.test. Sans cela, `npm test` peut encore échouer hors
   de la dette nommée.
3. **J2-01 d** (défauts 21 et 23) : le défaut 23 se règle par un essai de montage, sans seuil neuf. Le défaut 21 attend
   l'échelle.
4. **Lectures de l'auteur à confirmer** (reprises de la cinquième contre-épreuve, inchangées) :
   - l'Appel de la défenseuse posé juste au-delà du front ;
   - la veine au front appliquée aussi à J2-01 c.
5. **Décision 70** : la règle tenue est désormais « rien de calculé pour un organisme sans cellule ». Elle tient sur
   tout ce que j'ai rejoué. La section de lot-0a.md qui décrit `X.seuilsP` n'est plus exacte. lot-corps.md le dit ; une
   phrase dans lot-0a.md éviterait qu'un lecteur la croie.

## Cinquième contre-épreuve (j2 à 0a5a1ca, 09/12)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E, ni aucune des corrections jugées ici.

- Branche jugée : **j2 à 0a5a1ca**. Commits jugés : `git log 25db666..0a5a1ca`, 7 commits :
  - décision 68 : 6ce5566 (essais d'abord), f3bf47c (montage), 3f3f84d (rapport, modele.md, grille) ;
  - décision 69 : fc6667a (un essai neuf, sans retouche du code) ;
  - décision 70 : 8438b7a (essais d'abord), 98a699b (correction) ;
  - 0a5a1ca (rapport).
- `git diff --stat 25db666 0a5a1ca -- src tests tools` : 10 fichiers. Dans src/, seuls changent scenes.js, contact.js
  (le réglage `mordant`, 1 en jeu), structures/installation.js et structures/travail.js.
- Portée : contre-épreuve d'ensemble des lots 0a, 0b, R et E sur j2, sur les critères portés des § 7.2 à § 7.5. Je
  rejoue la suite entière et mes commandes. Pour un critère dont le code n'a pas changé depuis la quatrième
  contre-épreuve, je reprends son verdict quand la suite le garde vert, et je le dis. Je juge aussi les décisions 68, 69
  et 70 (§ 0.12). Le but du directeur est que `npm test` n'échoue plus que sur la dette nommée, 6 essais (décision 64 d).
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps 0a5a1ca`. Deux copies jetables :
  - `/tmp/contre-j2-corps-bis` : l'historique (essais rejoués sur chaque commit), puis les séries R2 et tic à 0a5a1ca ;
  - `/tmp/contre-j2-corps-mut` : les mutations, la sonde à deux organismes et les empreintes. Chaque fichier y est remis
    par `git checkout` après l'essai (`git status --short` vide à la fin).
- Scripts, dans le scratchpad de la session (`contre-corps5/`) :
  - `suite.sh` : `npm test` en huit tranches ;
  - `muter.sh` et `lot-mut.sh` : une mutation par `perl`, vérifiée appliquée (diff gardé), essais lancés, fichier remis ;
  - `sonde-deux.mjs` : la passe des structures d'un organisme mort pendant qu'un autre vit (défaut 20) ;
  - `empr.mjs` : empreintes de l'exploration graine 8 et de duelMiroir graine 1, avant et après la correction de la
    décision 70 ;
  - `series.sh` : la série R2 (10 reprises), puis 15 reprises de l'essai d'allocation de tests/tic.test.mjs.
- **Toutes les mesures sont sous charge** : 4 cœurs partagés, tout sous `nice -n 19`, charge relevée de 0,5 à 6,1.
  Aucun temps de ce document n'a valeur de verdict.

### Verdict : **renvoyé**

Tout ce que j'ai rejoué du rapport de l'auteur est exact :
- la suite donne **1 171 essais, 1 164 réussis, 7 échecs, 0 sauté, 0 à faire, 0 annulé** ;
- les 7 échecs sont les 6 essais de la dette nommée (décision 64 d), plus J2-01 c (« le bord capillaire a perdu 1
  cellules en 10 pouls ») ;
- J2-01 d est vert sur le montage de la décision 68 ;
- chaque essai neuf est commis avant son code, et il échoue sur son commit (tableau de l'historique) ;
- trois points de la grille, rejoués sur les 20 graines, rendent à l'identique les lignes publiées ;
- la grille publiée (133 lignes) dit bien ce que dit le rapport : aucun point ne tient tout, et le rapport des percées
  va de 0,846 à 1,210 ;
- les mutations de l'auteur (M1 à M4, M2b, la correction de la décision 70 retirée) font toutes tomber un essai ;
- sa limite de J2-01 d se reproduit : sous R = 0, J2-01 d reste vert ;
- la correction de la décision 70 ne change aucune valeur (empreintes identiques) ;
- `npm run verifier` passe.

Le lot reste **renvoyé**, pour deux raisons :
- **le contact** (défaut 2, majeur, au directeur) : J2-01 c et J2-02 a ne sont pas reproduits, et aucune échelle ne les
  tient, comme le prévoit le cas « si rien ne tient encore » de la décision 68 (c). La suite a donc 7 échecs au lieu
  des 6 visés ;
- **la décision 70** (défaut 20, majeur, neuf) : la correction ne couvre qu'un monde où l'organisme mort est le seul. Dès
  qu'un autre organisme vit, la passe de l'organisme mort dépend encore de la compilation de `seuilsOrganisme`. La
  sonde le montre sur duelMiroir : 160 octets à chacune des 146 passes, au même octet qu'avant la correction. Les lieux
  à rivales (Premier contact, La lampe) sont dans ce cas dès qu'une rivale meurt.

Deux défauts mineurs neufs :
- **J2-01 d ne prend pas la tenue** (défaut 21) : il reste vert sous R = 0. C'est la limite que l'auteur publie
  lui-même ;
- **la reprise de `veineFront` n'a pas d'essai** (défaut 22) : ma mutation d'état caché n'est prise par aucun essai.

Défauts levés :
- **18** : l'essai de la décision 69 prend la mutation M2b ;
- **19** : l'essai qui figeait `pasVeine = 0` porte désormais en clair le montage de la décision 63 ; il ne tombera
  plus quand le montage changera.

### Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps5/suite.sh` : `find tests -name "*.test.mjs" \| sort` (135 fichiers), huit tranches, `nice -n 19 node --test --test-reporter=tap`, de 45 à 247 s par tranche, charge 0,5 à 6,0 | **1 171 essais, 1 164 réussis, 7 échecs, 0 sauté, 0 à faire, 0 annulé.** |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 166 fichiers, syntaxe correcte » |
| Grille, trois points | `nice -n 19 node tools/percee.mjs --grille --points "1,0.1,0,1;0.1,0.667,0,2;0.2,0.1,0,10" --graines 1-20` (32 s) | Point du cahier : **8/20 et 8/20** percées, 8,32 et 8,41 pouls ; c : **1** cellule ; d : t0 194, xV 28, **0 perdue, 340 tics** au contact. d68 24 (0,1 ; 0,667 ; mordant 2) : **20/20 et 20/20**, 7,38 et 7,48 (rapport **1,014**) ; c : 15 ; d : 0 perdue, 230 tics. d68 70 (0,2 ; 0,1 ; mordant 10) : **19/20 et 19/20**, 7,22 et 7,49 ; c : 14 ; d : 0 perdue, 130 tics. Les trois lignes égalent celles de docs/v2/j2/grille-d68.jsonl. |
| Grille publiée | lecture de docs/v2/j2/grille-d68.jsonl par un script `node -e` (rapport chitine/égales ; points à 20/20 dans les deux batteries, moyenne dans [5 ; 15], c et d tenus) | 133 lignes ; `tient` vrai pour J2_02a, c et d ensemble : **0** ; rapport de **0,846 à 1,210** ; quatre points tiennent tout sauf le rapport : d55 36 et d55 46 (r0 = 0, rapport 1,000, J2-01 a et f rouges), d68 24 (1,014) et d68 71 (1,008), où seul J2-01 f est rouge (kC ≠ 0,1). |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` | contact : **4 720 octets pour 16 384, tenu**, 0 ramassage. duelMiroir (avec le rodage) : **28 432 pour 41 940, tenu**, 0 ramassage. |
| Structures identiques | `nice -n 19 node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9 \| md5sum`, à 0a5a1ca et à 25db666 | **05307f7f0ca18ae2a7fbad3e729cb74d** les deux fois : le md5 des quatre contre-épreuves précédentes. Troncs, lecture stricte : **0,08** (J2-19 b, seuil 0,2). |
| Décision 70, valeurs | `nice -n 19 node contre-corps5/empr.mjs`, à 0a5a1ca puis à 3f3f84d | exploration graine 8, 9 000 tics : **3404068720** (50 événements) les deux fois ; duelMiroir graine 1, 7 500 tics : **715450066** (113 événements) les deux fois. |
| Décision 70, deux organismes | `nice -n 19 node --allow-natives-syntax --expose-internals --no-warnings --turbo-filter=-seuilsOrganisme --maglev-filter=-seuilsOrganisme contre-corps5/sonde-deux.mjs <graine>` (les drapeaux de l'essai de l'auteur) | duelMiroir graine 1 : l'organisme 1 meurt au tic 5 821, le 2 au tic 7 275 ; **146 passes sur 146** de l'organisme mort allouent, **23 360 octets** (160 par passe). Graines 2 et 3 : 183 sur 183 (29 280 o), 37 sur 37 (5 920 o). Le même chiffre à 3f3f84d, avant la correction : 146 sur 146, 23 360 o. Sans les drapeaux : 0. |
| Série R2 | `contre-corps5/series.sh` (copie bis à 0a5a1ca) : 10 reprises des 10 essais d'allocation de structures-moteur que prend le motif « une partie neuve\|quand aucun compilateur ne compile » | **10 reprises sur 10 sans échec** (100 essais sur 100), charge 1,1 à 5,8 |
| Décision 70, rejeux | le même script : 15 reprises de l'essai « allocations avec la passe des structures … (partie graine 1, exploration graine 8) » de tests/tic.test.mjs | **15 reprises sur 15 sans échec**, charge 1,2 à 3,3 (deux processus de calcul parasites sous `nice -n 19` pendant les reprises 3 à 15, la machine s'étant calmée). Moins que les 50 rejeux de l'auteur : ce n'est qu'un recoupement. |

Les 7 échecs de la suite :
- la dette nommée (décisions 31 et 64 d), 6 :
  - « émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) » ;
  - « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) » ;
  - « émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (…) » ;
  - « émergence : famine, à +180 s, … (graines 1 à 5) » et « … (graines 1 à 20) » ;
  - « trésor : à deux nutriments, … base de non-régression prise à 05807ab (graines 1 à 3) » ;
- le contact (décision 68 (c), au directeur), 1 : J2-01 c, « le bord capillaire a perdu 1 cellules en 10 pouls ».

### Les essais précèdent-ils le code ?

Chaque essai est rejoué dans la copie bis, sur le commit des essais puis sur celui du code.

| Commits | Essais | Sur le commit des essais | Sur le commit du code |
|---|---|---|---|
| 6ce5566 → f3bf47c (décision 68) | contact (motif « décision 68\|J2-01 [cd] ») | **5 échecs sur 6** : « la veine imposée est posée jusqu'à la colonne du premier contact : arête (32, 10) » (J2-01 d), « scenes.js exporte MURS_COULOIR », « Missing expected exception (RangeError): veineFront sans tenirVeine », « la règle du cahier en jeu, undefined !== 1 », J2-01 c | 1 échec sur 6 : J2-01 c seul (rouge avant comme après) |
| 6ce5566 → f3bf47c | percee | **2 échecs sur 6** (les deux essais neufs) | 6 sur 6 |
| fc6667a (décision 69) | poussee | sur fc6667a~1 : 8 sur 8 (l'essai n'existe pas) ; sur fc6667a : 9 sur 9. Aucun commit de code : la mutation M2b le fait tomber (plus bas). | — |
| 8438b7a → 98a699b (décision 70) | alloc-rares (motif « décision 70 ») | **1 échec sur 2** : « 200 passes sur 200 allouent (32000 octets en tout) » (la variante sans compilation de seuilsOrganisme) | 2 sur 2 |

`git log -p 25db666..0a5a1ca` : f3bf47c et 98a699b sont les deux seuls commits qui touchent src/, et chacun suit le
commit de ses essais. 3f3f84d et 0a5a1ca ne touchent que docs/.

### Mutations

Toutes dans la copie mut, par `contre-corps5/muter.sh`. Chaque fichier est remis après l'essai. J2-01 c est rouge sur le
code ; je ne compte pas sa chute comme une prise.

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| A-M1 (auteur) : mur du haut à y < 7 au lieu de y ≤ 7 | scenes.js | contact, « décision 68\|J2-01 » | **prise** : décision 68 (a) |
| A-M2 (auteur) : la défense n'est jamais renouvelée (`return;`) | scenes.js | idem | **prise** : décision 68 (a) |
| A-M3 (auteur) : veineFront sans effet (tenirVeineContact, pas d'étape de fin) | scenes.js | idem | **prise** : J2-01 d et décision 68 (b) |
| A-M4 (auteur) : mordant ignoré (`iF = 1 / (10 * dt)`) | contact.js | idem | **prise** : décision 68 (c) |
| A-R0 (limite de l'auteur) : tenue nulle (`let R = 0 * m[j]`) | contact.js | contact, « J2-01 » | J2-01 a tombe ; **J2-01 d reste vert** (défaut 21) |
| A-M2b (auteur, défaut 18) : `d <= dMin` dans coeurPlusProche | poussee.js | poussee | **prise** : l'essai de la décision 69 (8 sur 9) |
| A-D70 (auteur) : la correction retirée (`if (n === 0) seuilsOrganisme`) | structures/installation.js | alloc-rares, « décision 70 » | **prise** : la variante sans compilation (1 sur 2) |
| **N1, signe** (à moi) : l'Appel renouvelé de l'organisme 2 posé à `x + 1` au lieu de `x − 1` (dans son propre front) | scenes.js | contact, « décision 68\|J2-01 » | **prise** : décision 68 (a) |
| **N2, ordre** (à moi) : l'étape `defenseTenue` mise en tête du tic (`unshift`) au lieu de la fin | scenes.js | idem | **prise** : décision 68 (a) |
| **N3, oubli d'état déclaré** (à moi) : la veine au front lit une variable du module, posée à la création de la scène, au lieu de `monde.etat.veineTenue` | scenes.js | contact, percee, jumelle, partie (53 essais) | **non prise** : 52 sur 53, seul J2-01 c, déjà rouge (défaut 22) |
| N4, oubli d'état déclaré (reprise de M3 de la quatrième contre-épreuve) : l'instantané n'emporte pas le champ déclaré `couloir` | monde.js | jumelle, etat, coupe-etrangere | **prise** : 7 échecs, dont J2-08 g et « instantané (harnais) … 500 tics identiques » |

Mes trois mutations sont N1 (signe), N2 (ordre) et N3 (oubli d'état déclaré). N1 et N2 sont prises, N3 ne l'est pas : la
reprise d'une scène `veineFront` n'a pas d'essai (défaut 22). N4 montre que l'oubli d'un champ déclaré du corps reste pris
à ce commit.

### Lecture du diff (25db666..0a5a1ca)

- **contact.js** : une seule ligne de code, `iF = REGLAGE_CONTACT.mordant / (10 * dt)`, avec `mordant` à 1. Le jeu est
  donc inchangé (la suite le garde, et l'empreinte de duelMiroir est la même avant et après la décision 70). C'est un
  réglage de mesure, comme `r0`, `kC` et `force`.
- **scenes.js** :
  - les options `couloir` et `veineFront` refusent tout ce qui n'est pas un booléen, `couloir` sans `attaque`, et
    `veineFront` sans `tenirVeine` ;
  - les murs sont posés avant les gisements, donc avant l'odeur ;
  - `defenseur` et `tenirVeineFront` lisent l'état déclaré (épingles, propriétaires, `veineTenue`), dans un ordre fixe
    (x croissant ou décroissant), sans hasard ;
  - la seule allocation est l'épingle posée (un événement), dans une scène de mesure.
  - **État caché** : le choix de `veineFront` et de `couloir` vit dans les étapes de la scène, non dans l'état. La
    décision 68 (a) le demande (« sans état neuf ») et le rapport le dit (« une scène créée avec les mêmes options »).
    Mais seule la reprise du couloir a un essai, pas celle de la veine au front (défaut 22).
- **structures/installation.js, travail.js** : `X.seuilsP` est un cache du travail, hors de l'état ; il est remis à
  `null` après une restauration et une copie.
  - Valeurs : seuilsOrganisme écrit toujours `X.seuilsP = org.P`, et noterCellule l'appelle pour chaque cellule. Un
    organisme mort ne garde donc jamais les seuils d'un autre : ses seuils sont recalculés dès qu'un autre organisme est
    passé entre deux de ses passes. Les empreintes le confirment (tableau ci-dessus).
  - Mais c'est aussi la limite de la correction : dans un monde à deux organismes, `X.seuilsP` change à chaque passe de
    l'organisme vivant, et l'organisme mort rappelle seuilsOrganisme seule à chacune de ses passes (défaut 20).
- **tools/percee.mjs** : `mesurerTronc` prend la colonne du premier contact au plus petit x du corps 2 sur y = 10, comme
  `frontDefense` de l'essai. `lirePoint`, `GRILLE_D55` (49 points) et `GRILLE_D68` (84 points) suivent la décision 68 (c).
- **Essais affaiblis, seuils recalés** : aucun.
  - `git diff 25db666 0a5a1ca -- tests` n'ajoute ni `skip`, ni `todo`, ni `only`.
  - Les lignes retirées sont les montages de J2-01 c et d et l'appel de l'essai du défaut 16, que le rapport cite
    comme anciens.
  - Les seuils sont inchangés : 10 cellules pour J2-01 c, 0 cellule et au moins 1 tic au contact pour J2-01 d.
  - J2-01 d gagne même une assertion : la veine est posée jusqu'à la colonne du premier contact.
- **Écart déclaré** : la veine au front est aussi appliquée à J2-01 c, alors que la décision 68 (b) ne nomme que J2-01 d.
  L'auteur le porte au directeur ; je le reprends au même endroit.

### Verdict par décision du § 0.12

| Décision | Verdict | Constat |
|---|---|---|
| 68 (a) couloir, Appels | tenu | L'essai est vert ; il est pris par A-M1, A-M2, N1 et N2. La lecture de « sur sa propre barre » est un Choix, au directeur. |
| 68 (b) J2-01 d, veine au front | tenu, avec une limite | Vert ; pris par A-M3. Il ne prend pas R = 0 (défaut 21). |
| 68 (c) grille | tenu (comme procédure) | La grille est rejouée puis étendue (133 points, publiés). Aucun point ne tient tout, et l'écart au seuil du meilleur point est publié. Trois points rejoués à l'identique. La grille revient au directeur. |
| 68 (d) autres essais de contact | sans objet | Aucune échelle n'est adoptée ; sous les constantes du cahier, contact.test n'a qu'un échec, J2-01 c. |
| 69 départage par rang | tenu | L'essai est vert sur le code ; pris par M2b. |
| 70 intermittent de tic.test | **non tenu en entier** | L'essai de la décision 70 échoue avant la correction (200 passes sur 200) et passe après. Les valeurs sont identiques, et 15 rejeux sur 15 sans échec sous charge. Mais la cause reste dès qu'un autre organisme vit (défaut 20). |

### Verdict par défaut des contre-épreuves précédentes

| Défaut | Verdict | Constat |
|---|---|---|
| 1. npm test hors de la dette | **non levé** | 1 échec hors de la dette nommée, J2-01 c (8 à la quatrième contre-épreuve, 7 ici). |
| 2. contact (J2-01 c, J2-01 d, J2-02 a) | **non levé pour J2-01 c et J2-02 a** (au directeur) ; **levé pour J2-01 d** | J2-01 d est vert sur le montage de la décision 68. J2-01 c (1 cellule pour 10) et J2-02 a (8/20 percées, rapport 1,01) manquent au point du cahier, et aucun des 133 points ne tient tout. |
| 17. rodage | clos par la décision 70 | La décision accepte le rodage. Marge mesurée ici : duelMiroir 28 432 octets pour 41 940. |
| 18. départage par rang sans essai | **levé** | L'essai de fc6667a prend M2b. |
| 19. essai qui fige `pasVeine = 0` | **levé** | L'essai passe en clair le montage de la décision 63 (`mesurerTronc(1, { veine: 400, … attaque: 1 })`). Le montage courant de `mesurerTronc` peut changer sans le faire tomber. |

### Verdict par critère porté

| Lot | Critère | Verdict | Constat |
|---|---|---|---|
| 0a | J2-01 a, b, e, f | tenu | Verts dans la suite. A-R0 fait tomber J2-01 a. |
| 0a | J2-01 c | **non reproduit** | Rouge dans la suite : 1 cellule pour 10 (défaut 2). |
| 0a | J2-01 d | tenu, avec une limite | Vert : 0 cellule perdue, 340 tics au contact, xV = 28. Il ne prend pas R = 0 (défaut 21). |
| 0a | J2-02 a | **non reproduit** | Au point du cahier, 8/20 et 8/20 percées, rapport 1,01 pour 1,5 ; aucun point de la grille ne tient (défaut 2). |
| 0a | J2-02 b (fonction releverEpisodes, cas fabriqués) | tenu | Code inchangé ; les essais « J2-02 b, relevé » sont verts. |
| 0a | J2-04 | tenu | Verts dans la suite. |
| 0a | J2-05 | tenu | Verts ; le trou du départage par rang est comblé (défaut 18). |
| 0a | J2-06 (et l'aperçu, décisions 54 et 57) | tenu | Code inchangé ; verts dans la suite. |
| 0a | J2-08 (a à h), J2-09, J2-10 (a à d) | tenu | Verts ; N4 fait tomber J2-08 g. |
| 0a | J2-11 (a, b) | tenu | Code inchangé ; verts dans la suite. |
| 0a | J2-13, J2-42 | tenu | matiere-acte1 vert. L'essai de la décision 68 (c) garde la matière exacte à mordant 2. J2-42 est une publication (rapport de 0a). |
| 0a | J2-43 b, allocation | tenu sur les scènes | contact : 4 720 / 16 384 ; duelMiroir : 28 432 / 41 940 ; 0 ramassage ; essais verts. Reste le défaut 20 pour un monde où un organisme meurt avant l'autre. |
| 0a | J2-43 b, désoptimisations | tenu | « J2-43 b : aucune désoptimisation après le 1 000e tic sur les scènes contact et duelMiroir » et les essais de désoptimisation de tic.test sont verts dans la suite. |
| 0a | J2-43 a, f (temps) | non vérifiable | Temps hors de la fenêtre P12, sous charge (§ 8). |
| 0a | J2-44 | tenu | trame-j2, commandes-j2, jumelle et frontiere verts ; N4 est pris. |
| 0b | J2-14, J2-15 (règle), J2-20 | tenu | Verts dans la suite. |
| 0b | J2-19 b | tenu | 0,08 (obstacle, graines 7 à 9), seuil 0,2 ; md5 inchangé. |
| 0b | R2 (décisions 60 et 66) | tenu | La passe a changé (98a699b) ; série de 10 reprises sous charge : 10 sur 10 (100 essais), charge 1,1 à 5,8. |
| 0b | J2-43 d (temps) | non vérifiable | Temps sous charge (§ 8). |
| 0b | J2-16, J2-17, J2-22, J2-18 (a, b), J2-19 a, J2-21, J2-25 (premiers passages) | non vérifiable | Publiés au rapport de 0b, sans verdict ici (le verdict est à L). La sortie de stabilite-structures est identique à l'octet. |
| R | J2-10 e, J2-11 (restriction), J2-12 (sauf a sur Premier contact, et g) | tenu | Aucun fichier de R touché ; azur, rivale et estimateurs verts dans la suite. |
| R | J2-43 c (temps) | non vérifiable | Temps sous charge ; le banc est hors d'atteinte (décision 67). |
| E | J2-27 (b, c, d), J2-28, J2-29, J2-62 b (calcul) | tenu | Aucun fichier de E touché ; genome, expression, pioche, marques, apercus-cartes et branchements verts dans la suite. |

### Défauts

2. **Majeur, au directeur. Contact : J2-01 c et J2-02 a manqués** (repris ; J2-01 d est levé).
   - Reproduction : la suite (« le bord capillaire a perdu 1 cellules en 10 pouls ») ;
     `nice -n 19 node tools/percee.mjs --grille --points "1,0.1,0,1;0.1,0.667,0,2;0.2,0.1,0,10" --graines 1-20` ;
     lecture de docs/v2/j2/grille-d68.jsonl (0 point sur 133 tient tout ; rapport de 0,846 à 1,210).
   - Constat : la décision 68 (c) est exécutée. Rien ne tient, et le rapport donne l'écart au seuil du meilleur point,
     ce que la décision demande dans ce cas. Le critère qui manque partout est le rapport des percées, paroi 1,5 sur
     parois égales.
   - Attendu : l'arbitrage du directeur, entre les trois voies du rapport de l'auteur (point 1 de son « Au
     directeur »).
20. **Majeur, neuf. La correction de la décision 70 ne couvre pas un monde où un autre organisme vit.**
   - Reproduction : dans la copie, à 0a5a1ca,
     `nice -n 19 node --allow-natives-syntax --expose-internals --no-warnings --turbo-filter=-seuilsOrganisme --maglev-filter=-seuilsOrganisme contre-corps5/sonde-deux.mjs 1`.
     La sonde reprend le relevé du tas de l'essai de l'auteur, sur sceneDuelMiroir graine 1 sans nourriture. Elle compte
     les passes de l'organisme mort pendant que l'autre vit.
   - Constat : 146 passes sur 146 allouent, 23 360 octets, soit 160 octets par passe : la signature de l'intermittent.
     Le chiffre est le même à 3f3f84d, avant la correction. Graines 2 et 3 : 183 sur 183 et 37 sur 37.
   - Cause, lue dans le code : seuilsOrganisme pose `X.seuilsP = org.P`, et noterCellule l'appelle à chaque cellule de
     l'organisme vivant. À la passe suivante de l'organisme mort, `X.seuilsP !== org.P`, et seuilsOrganisme est de
     nouveau appelée seule.
   - Conséquence : la règle de la décision 66 (« aucune fonction d'une fois par passe ne dépend de sa compilation ») ne
     tient que pour un monde à un seul organisme. Dans un lieu à rivales, une rivale morte rouvre le cas, et le budget de
     J2-43 b, que L mesure sur ses lieux, peut tomber sous charge.
   - Attendu : une correction qui ne dépend pas du voisin. Par exemple, un seuil gardé par organisme ; ou rien de calculé
     pour un organisme sans cellule, si rien ne lit ses seuils (preparer le dit). Avec un essai d'abord : la sonde à
     deux organismes, avec les drapeaux, 0 passe qui alloue.
21. **Mineur, au directeur. J2-01 d ne prend pas la tenue** (point 4 du rapport de l'auteur ; il rouvre la question du
    défaut 3).
   - Reproduction : copie mut, dans etapeContacts (src/logique/contact.js), `let R = r0 * m[j]` devient
     `let R = 0 * m[j]` ; `node --test --test-name-pattern="J2-01" tests/contact.test.mjs` : J2-01 d reste vert.
   - Constat : au point du cahier, la pression du capillaire est trop faible pour tuer une cellule de la veine en
     20 pouls, avec ou sans tenue. L'essai juge la lettre du critère (0 cellule perdue), et il passe. Mais il ne prouve
     pas que la veine tient par sa tenue.
   - Attendu : le directeur tranche, avec l'échelle. La proposition de l'auteur se défend : juger J2-01 d à l'échelle
     adoptée, ou y ajouter un témoin sans veine qui doit perdre au moins une cellule. Ce témoin serait un seuil neuf ; il
     revient donc au directeur.
22. **Mineur, neuf. La reprise d'une scène `veineFront` n'a pas d'essai.**
   - Reproduction : copie mut, mutation N3. `tenirVeineFront` lit `D0_FRONT`, une variable du module posée par
     sceneContact, au lieu de `monde.etat.veineTenue`. Puis
     `node --test tests/contact.test.mjs tests/percee.test.mjs tests/jumelle.test.mjs tests/partie.test.mjs` : 52 sur 53,
     seul J2-01 c, déjà rouge.
   - Constat : la veine imposée de `tenirVeineContact` a son essai de reprise, l'essai « J2-01 c, veine tenue (décision
     43) ». Celle de `veineFront`, qui porte J2-01 c et d, n'en a pas. Une lecture d'un état non déclaré passerait donc.
   - Attendu : dans l'essai de la décision 68 (b), une reprise comme celle de la décision 68 (a) : un instantané passé
     par JSON et restauré dans une scène `veineFront` d'une autre graine et d'un autre `veine`, puis les mêmes empreintes
     et la veine tenue à la valeur de l'instantané. Il faut voir cet essai échouer sous N3.

### Au directeur

1. **Contact** (défaut 2) : la grille de la décision 68 est faite, et rien ne tient. Il reste à choisir entre les trois
   voies du rapport de l'auteur. C'est le seul échec qui sépare `npm test` du but de la stabilisation : 7 échecs au lieu
   de 6.
2. **Décision 70** (défaut 20) : la correction est à reprendre pour un monde à plusieurs organismes, avec la sonde à deux
   organismes comme essai d'abord.
3. **Lectures de l'auteur à confirmer** :
   - « tient le sien sur sa propre barre » : l'Appel est posé juste au-delà du front, sur y = 10 ;
   - la veine au front appliquée aussi à J2-01 c.
   Les deux me semblent cohérentes avec la décision, et les essais les prennent (N1, A-M3).
4. **J2-01 d sans prise sur la tenue** (défaut 21) : à trancher avec l'échelle.
5. **Proposition** : après la reprise de la décision 70 et l'arbitrage du contact, une contre-épreuve courte rejouera la
   suite, la sonde à deux organismes, les mutations A-R0 et N3, et la série tic.

## Quatrième contre-épreuve (j2 à dee878d, 09/12)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E, ni aucune des corrections jugées ici.

- Branche jugée : **j2 à dee878d**. Commits jugés : `git log 4384c7a..dee878d`, 3 commits :
  - 16e5605 : deux essais neufs dans tests/percee.test.mjs (défaut 16) ;
  - f819b05 : tools/percee.mjs, le verdict « tient » de la grille sort dans une fonction exportée `verdict()` ;
  - dee878d : rapport, section « Corrections après contre-épreuve (troisième contre-épreuve, 09/12) » de lot-corps.md.
- `git diff --stat c4b7c7b dee878d -- src tests/aides.mjs` est vide : **aucune ligne du jeu n'a changé** depuis la
  troisième contre-épreuve. Seuls changent tools/percee.mjs, tests/percee.test.mjs et les deux rapports.
- Portée : seconde contre-épreuve d'ensemble des lots 0a, 0b, R et E sur j2. Je relance chaque critère porté des § 7.2 à
  § 7.5 : par la suite entière et par mes commandes, ou je reprends le verdict de la troisième contre-épreuve quand le
  code jugé est identique (je le dis à chaque fois). Je juge aussi le défaut 16 et je remesure le défaut 17. Le but du
  directeur (§ 0.11) est que `npm test` n'échoue plus que sur la dette nommée, 6 essais (décision 64 d).
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps dee878d`. Deux copies jetables :
  - `/tmp/contre-j2-corps-bis` : les essais neufs rejoués sur 16e5605 puis sur f819b05, puis la série R2 à dee878d ;
  - `/tmp/contre-j2-corps-mut` : les mutations et la mesure sans rodage. Chaque fichier y est remis par
    `git checkout` après l'essai (`git status --short` vide à la fin).
- Scripts, dans le scratchpad de la session (`contre-corps4/`) :
  - `suite.sh` : `npm test` en huit tranches ;
  - `muter.sh` et `lot-mut.sh` : une mutation par `perl`, vérifiée appliquée (diff gardé), essais lancés, fichier remis ;
  - `diag-d.mjs` : où se fait le contact dans la scène de J2-01 d ;
  - `r2.sh` : série R2, 10 reprises.
- **Toutes les mesures sont sous charge** : 4 cœurs partagés, tout sous `nice -n 19`, charge relevée de 0,4 à 7,8.
  Aucun temps de ce document n'a valeur de verdict.

### Verdict : **renvoyé**

Tout ce que j'ai rejoué du rapport de l'auteur est exact :
- la suite donne **1 163 essais, 1 155 réussis, 8 échecs, 0 sauté, 0 à faire, 0 annulé** : les 1 161 de la troisième
  contre-épreuve et les 2 essais neufs ;
- les 8 échecs sont les 6 essais de la dette nommée (décision 64 d), plus J2-01 c et J2-01 d ;
- le défaut 16 est levé : les deux essais neufs échouent sur 16e5605 (« Percee.verdict is not a function ») et passent
  sur f819b05. La mutation de l'auteur (la formule d'avant 8efce15) les fait tomber tous les deux ;
- la grille au point (1 ; 5 ; 2), graines 1 et 2, rend à l'identique les chiffres du rapport : 5,82 pouls contre 6,07,
  c = 6 cellules, `pasVeine` = 0, et les trois « tient » sont faux ;
- le diagnostic de J2-01 d se reproduit par mon propre script : premier contact au tic 402, contact entre x = 31 et 34,
  et (32, 10) 150 fois au contact ; au tic 1 600, la ligne 10 est vide de x = 28 à 34 et pleine de x = 35 à 54 ;
- les mesures du défaut 17 se reproduisent dans leur sens : avec le rodage, duelMiroir tient largement ; sur disque, le
  rodage fait monter l'allocation (290 888 octets contre 208 440 sans lui) ;
- `npm run verifier` passe.

Le lot reste renvoyé pour la même raison qu'à la troisième contre-épreuve, qui n'est pas entre ses mains : **J2-01 c,
J2-01 d et J2-02 a ne sont pas reproduits** (défaut 2, majeur, au directeur par la décision 63). Le but de la
stabilisation (6 échecs) n'est donc pas atteint : il y a 8 échecs, et les deux de plus sont ceux du contact.

Deux défauts mineurs neufs, sans effet sur le verdict :
- une de mes trois mutations n'est prise par aucun essai : le départage par rang du cœur de la Poussée, que le § 3.10.4
  écrit, n'a pas d'essai (défaut 18) ;
- le second essai neuf fige l'état manqué du contact (`pasVeine` = 0) : il tombera le jour où l'arbitrage du contact
  mettra la veine au contact (défaut 19). La troisième contre-épreuve avait demandé ce cas ; la faute est d'abord la
  mienne.

### Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps4/suite.sh` : `find tests -name "*.test.mjs" \| sort` (135 fichiers), huit tranches, `nice -n 19 node --test --test-reporter=tap`, de 40 à 191 s par tranche, charge 0,4 à 7,8 | **1 163 essais, 1 155 réussis, 8 échecs, 0 sauté, 0 à faire, 0 annulé.** |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 166 fichiers, syntaxe correcte » |
| Essais neufs avant le code | `node --test tests/percee.test.mjs` sur 16e5605 puis sur f819b05 (copie bis) | 16e5605 : **2 échecs sur 4** (« Percee.verdict is not a function »). f819b05 : **4 sur 4.** |
| Grille, point du rapport | `nice -n 19 node tools/percee.mjs --grille --points "1,5,2" --graines 1,2` | égales 2/2 en **5,82** pouls, chitine 2/2 en **6,07** (rapport 1,04 pour 1,5) ; c : t0 728, **6 perdues** ; d : t0 394, 0 perdue, **pasVeine 0** ; `tient` : J2_02a, c et d **faux**. Ce sont les chiffres du rapport. |
| J2-02 a | `nice -n 19 node tools/percee.mjs` puis `--paroi2 1.5` | 18 percées sur 20 en **7,23** pouls ; 18 sur 20 en **7,09** à 1,5 ; 2 graines sans contact. Rapport 0,98 pour 1,5 exigé. **Manqué**, comme à la troisième contre-épreuve. |
| Diagnostic de J2-01 d | `nice -n 19 node contre-corps4/diag-d.mjs /tmp/contre-j2-corps` (scène `OPTIONS_MESURE.tronc` de percee.mjs, graine 1, 1 600 tics ; à chaque tic, les cellules où `contactN` n'est pas nul) | options `{ veine: 400, tenirVeine: true, morsure: [1, 0], attaque: 1 }` ; premier contact au **tic 402** ; contact de **x = 31 à 34** ; côté défenseuse, **(32, 10) 150 fois** puis (33, 13) 137 fois ; ligne 10 au tic 1 600, de x = 28 à 56 : `00000002222222222222222222200`. La veine imposée (x de 35 à 54) n'est jamais au contact. |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir\|disque --chauffe 2000 --tics 5000 --profil 0` | contact : **6 448 octets pour 16 384, tenu**, 0 ramassage. duelMiroir nourri (539 naissances, 528 morts ; 61 événements du corps et 19 des structures) : **21 952 pour 41 940, tenu**, 0 ramassage. disque : **290 888 pour 316 792, tenu**. |
| Défaut 17, sans le rodage | les mêmes mesures dans la copie mut, `roderTic()` mis en commentaire dans chaufferCorps, puis le fichier remis | duelMiroir, graine 1 : **40 080 octets (tenu)** au premier lancer (lancé en même temps que disque), **47 112 (manqué)** au second (seul). disque : **208 440** (tenu). |
| Structures identiques | `nice -n 19 node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9`, `md5sum` | **05307f7f0ca18ae2a7fbad3e729cb74d** : le md5 des trois contre-épreuves précédentes. Troncs, lecture stricte : 0,08 (J2-19 b, seuil 0,2). |
| Série R2 | `contre-corps4/r2.sh` (copie bis à dee878d) : 10 reprises des 10 essais d'allocation de structures-moteur que prend le motif « une partie neuve\|quand aucun compilateur ne compile », `nice -n 19` | **10 reprises sur 10 sans échec** (100 essais sur 100), charge 1,08 à 1,70 |

Les 8 échecs de la suite :
- dette nommée (décisions 31 et 64 d), 6 :
  - « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) » ;
  - « émergence : famine, à +180 s, … (graines 1 à 5) » et « … (graines 1 à 20) » ;
  - « trésor : à deux nutriments, … base de non-régression prise à 05807ab (graines 1 à 3) » ;
  - « émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) » ;
  - « émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (…) » ;
- contact (décision 63, grille au directeur), 2 :
  - J2-01 c : « le bord capillaire a perdu 1 cellules en 10 pouls » ;
  - J2-01 d : « la veine imposée a été au contact pendant 0 tics sur 1 200 ».

### Les essais précèdent-ils le code ?

`git log -p 4384c7a..dee878d` : un seul commit change un outil (f819b05, tools/percee.mjs). Il suit son essai, commis
seul (16e5605, tests/percee.test.mjs seul), qui échoue sur son commit et passe sur le code qui le suit (tableau
ci-dessus). dee878d ne touche que le rapport. Aucun commit ne touche src/.

### Mutations

Toutes dans la copie mut, par `contre-corps4/muter.sh`. Chaque fichier est remis après l'essai.

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| D16 (auteur, défaut 16) : la formule d'avant 8efce15, `d: d.t0 >= 0 && d.perdues === 0` (sans `pasVeine`) | tools/percee.mjs | percee | **prise** : les 2 essais neufs (2 échecs sur 4) |
| G (reprise, d0d5a67) : l'option attaque ignorée | scenes.js | contact, percee | prise : l'essai de l'option attaque et « une partie de percée … en (45, 10) » (J2-01 c et d, déjà rouges, le restent) |
| S (reprise, à moi) : `(wo - v1 <= EGALITE_NAISSANCE)` dans le jugement de la naissance disputée | croissance.js | contact, ordre, organismes | prise : J2-01 e |
| E3 (reprise, à moi) : l'empreinte saute les champs d'organisme déclarés du J2 | monde.js | jumelle, partie | prise : « état déclaré neuf : chacun compte dans l'empreinte, … » |
| **M1, signe** (à moi, neuve) : le retour de l'Humeur en fin de ronde s'éloigne de 0 (`h > 0 ? 1 : -1`) | humeur.js | humeur, rivale | **prise** : les deux essais J2-11 b du retour |
| **M2b, ordre** (à moi, neuve) : départage du cœur de la Poussée par le dernier rang au lieu du premier (`d <= dMin` dans coeurPlusProche) | poussee.js | poussee, puis 12 fichiers (poussee, commandes-j2, matiere-acte1, etat, detresse, accus-flux, tresor-croissance, rivale, estimateurs, observateur, commandes, chauffe-corps) | **non prise** : 8 sur 8, puis 129 sur 129 (défaut 18) |
| M2 (à moi, neuve) : le même départage dans facteurPoussee (rang des épingles) | poussee.js | poussee | non prise : 8 sur 8. Le cahier ne fixe pas ce départage-là (§ 3.10.4 : « la cible la plus proche ») ; je ne le compte pas comme un manque d'essai. |
| **M2c, ordre** (à moi, neuve) : l'étape « enterrer » jouée avant « morts » | regles.js | ordre, matiere-acte1, organismes | **prise** : « ordre du J2 : les étapes neuves à leur place … (§ 3.2) », et un essai de comportement, « un tic depuis un état miroir … rend un état symétrique à 1e-9 » |
| **M3, oubli d'état déclaré** (à moi, neuve) : l'instantané n'emporte pas le champ déclaré `couloir` | monde.js (instantane) | jumelle, etat, coupe-etrangere, partie, sauvegarde | **prise** : 8 échecs, dont « instantané (harnais) : … 500 tics identiques », « instantané aux 60 tics qui précèdent un renouvellement du bruit … » et J2-08 g |

Mes trois mutations comptées sont M1 (signe), M2c (ordre) et M3 (oubli d'état déclaré) : toutes prises. M2b est une
quatrième mutation, un ordre aussi, et elle montre un trou des essais (défaut 18).

### Série R2 sous charge (décisions 60 et 66)

Le code de la passe est identique à c4b7c7b (`git diff` vide sur src/). La troisième contre-épreuve y a tenu deux séries
de 30 sur 30 sous charge. Je rejoue une série courte de 10 reprises à dee878d, pour vérifier que rien n'a bougé autour du
code : **10 reprises sur 10 sans échec** (100 essais sur 100), charge 1,08 à 1,70. La charge est plus basse que celle de
la troisième contre-épreuve (2,2 à 8,4) ; la série longue sous forte charge n'est pas rejouée, puisque le code est le même.

### Lecture du diff (4384c7a..dee878d ; tools/ : 1 fichier, +11 −2 ; tests/ : 1 fichier, +18)

- **tools/percee.mjs.** `verdict(egales, chitine, c, d)` refait mot pour mot les trois formules du bloc principal
  d'avant f819b05 (J2_02a, `c.perdues >= 10`, `d.t0 >= 0 && d.perdues === 0 && d.pasVeine >= 1`). La ligne JSON de la
  grille garde ses clés et leur ordre. La sortie au point (1 ; 5 ; 2) est celle du rapport. C'est un outil de mesure :
  il n'est pas dans src/logique, et il ne touche ni au déterminisme, ni à l'allocation, ni à l'état du jeu.
- **tests/percee.test.mjs.** Le premier essai couvre les quatre cas de `d` (pas de contact de la veine ; contact sans
  perte ; une perte ; aucun contact). Deux remarques :
  - le cas « aucun contact » (`t0 = -1`) a aussi `pasVeine = 0` : la clause `d.t0 >= 0` n'est donc départagée par aucun
    cas. Elle est redondante en pratique, puisque `mesurerTronc` rend `{ t0: -1, perdues: 0 }` sans `pasVeine` quand il
    n'y a pas de contact ;
  - seule la clé `d` est lue. Les formules de J2_02a et de c ne sont pas essayées. Elles n'ont pas changé, et le défaut
    16 ne portait que sur `d` ; je ne le compte pas comme un défaut.
  Le second essai fige `pasVeine === 0` au point du cahier : voir le défaut 19.
- **Essais affaiblis, seuils recalés** : aucun. `git diff c4b7c7b dee878d -- tests` n'ajoute ni `skip`, ni `todo`, ni
  `only`, et ne retire aucune ligne.
- **Le rapport (dee878d)** : chaque chiffre que j'ai rejoué est exact (grille, échecs, diagnostic, sens des mesures
  d'allocation). Une nuance pour le défaut 17 : la mesure sans rodage de duelMiroir est très dispersée, près du seuil
  (rapport : 50 552 ; troisième contre-épreuve : 45 400 ; ici : 40 080 puis 47 112, pour 41 940). Avec le rodage, la
  marge est large (21 952 ici, 25 248 au rapport, 25 536 à la troisième contre-épreuve).

### Verdict par défaut des contre-épreuves précédentes

| Défaut | Verdict | Constat |
|---|---|---|
| 1. npm test hors de la dette | **non levé** | 2 échecs hors de la dette nommée (J2-01 c et d). Les 6 de la dette sont rouges sous leur nom ; aucun n'est sauté ni affaibli. |
| 2. contact (J2-01 c, J2-01 d, J2-02 a) | **non levé** (au directeur) | Rien n'a changé dans src/. La grille rend les chiffres du rapport, et J2-02 a ceux de la troisième contre-épreuve. Le diagnostic de J2-01 d (veine imposée jamais au contact) se reproduit. |
| 16. outil sans essai d'abord | **levé** | Essai d'abord (2 échecs sur 4), code ensuite (4 sur 4) ; la mutation D16 fait tomber les deux essais neufs. Le second essai pose un problème neuf (défaut 19). |
| 17. rodage | **non levé** (mineur, au directeur) | Mesures de l'auteur reproduites dans leur sens ; la mesure sans rodage est dispersée autour du seuil. Rien n'est à faire par 0a tant que le directeur garde la chauffe (décision 66). |

### Verdict par critère porté

| Lot | Critère | Verdict | Constat |
|---|---|---|---|
| 0a | J2-01 a, b, e, f | tenu | Verts dans la suite ; S fait tomber J2-01 e. |
| 0a | J2-01 c, J2-01 d | **non reproduit** | Rouges dans la suite (défaut 2). |
| 0a | J2-02 a | **non reproduit** | 18/20 en 7,23 pouls et 18/20 en 7,09 : rapport 0,98 pour 1,5 ; 2 graines sans contact (défaut 2). |
| 0a | J2-02 b (fonction releverEpisodes, cas fabriqués) | tenu | Les essais « J2-02 b, relevé : … » sont verts. |
| 0a | J2-04 | tenu | Verts dans la suite. |
| 0a | J2-05 | tenu, avec un trou d'essai | Essais verts ; le départage par rang du cœur n'a pas d'essai (défaut 18). |
| 0a | J2-06 (et l'aperçu, décisions 54 et 57) | tenu | Verts dans la suite. |
| 0a | J2-08 (a à h), J2-09, J2-10 (a à d) | tenu | Verts ; M3 fait tomber J2-08 g. |
| 0a | J2-11 (a, b) | tenu | Verts ; M1 fait tomber les deux essais du retour (J2-11 b). |
| 0a | J2-13, J2-42 | tenu | matiere-acte1 vert ; J2-42 est une publication (rapport de 0a), rien ne la touche ici. |
| 0a | J2-43 b, allocation | tenu | 6 448 / 16 384 et 21 952 / 41 940, 0 ramassage ; essai vert dans la suite. Reste : défaut 17. |
| 0a | J2-43 b, désoptimisations | tenu | Essai « aucune désoptimisation après le 1 000e tic … » vert dans la suite. |
| 0a | J2-43 a, f (temps) | non vérifiable | Temps hors de la fenêtre P12, sous charge (§ 8) ; les essais sans temps de perf-j2 sont verts. |
| 0a | J2-44 | tenu | trame-j2, commandes-j2, jumelle et frontiere verts ; E3 et M3 pris. |
| 0b | J2-14, J2-15 (règle), J2-20 | tenu | Verts dans la suite. |
| 0b | J2-19 b | tenu | 0,08 (obstacle, graines 7 à 9), seuil 0,2 ; md5 inchangé. |
| 0b | R2 (décisions 60 et 66) | tenu | Code identique à c4b7c7b, deux séries de 30 sur 30 à la troisième contre-épreuve ; série courte ici : 10 sur 10. |
| 0b | J2-43 d (temps) | non vérifiable | Temps sous charge (§ 8). |
| 0b | J2-16, J2-17, J2-22, J2-18 (a, b), J2-19 a, J2-21, J2-25 (premiers passages) | non vérifiable | Publiés au rapport de 0b, sans verdict ici (le verdict est à L) ; la passe est identique à l'octet. |
| R | J2-10 e, J2-11 (restriction), J2-12 (sauf a sur Premier contact, et g) | tenu | Aucun fichier de R touché depuis c4b7c7b ; azur, rivale et estimateurs verts dans la suite. |
| R | J2-43 c (temps) | non vérifiable | Temps sous charge ; le banc est hors d'atteinte (décision 67). |
| E | J2-27 (b, c, d), J2-28, J2-29, J2-62 b (calcul) | tenu | Aucun fichier de E touché ; genome, expression, pioche, marques, apercus-cartes, branchements verts dans la suite. |

### Défauts

2. **Majeur, au directeur. Contact : J2-01 c, J2-01 d et J2-02 a manqués** (repris).
   - Reproduction : la suite (« le bord capillaire a perdu 1 cellules en 10 pouls » ; « la veine imposée a été au contact
     pendant 0 tics sur 1 200 ») ; `nice -n 19 node tools/percee.mjs` et `--paroi2 1.5` (18/20 en 7,23 et 18/20 en
     7,09 pouls) ; `node tools/percee.mjs --grille --points "1,5,2" --graines 1,2` (les trois « tient » faux) ;
     `node contre-corps4/diag-d.mjs <copie>` (contact de x = 31 à 34, veine imposée de 35 à 54).
   - Constat : rien n'a changé dans le jeu depuis la troisième contre-épreuve. Le diagnostic neuf de l'auteur se
     reproduit : à J2-01 d, le front de l'attaquante s'arrête à l'amorce capillaire de la défenseuse, à l'ouest de la
     veine imposée. L'essai échoue donc sur sa précondition (aucun tic au contact), non sur sa règle (aucune cellule de
     la veine perdue).
   - Attendu : l'arbitrage du directeur (décision 63 : « sinon la grille revient au directeur »). La proposition de
     l'auteur pour J2-01 d (poser la veine imposée jusqu'au front, de x = 31 à 54, seuil inchangé) est cohérente avec ma
     mesure : le contact se fait de x = 31 à 34.
17. **Mineur, au directeur. J2-43 b sur duelMiroir tenu par le rodage** (repris).
   - Reproduction : copie mut, `roderTic()` mis en commentaire dans chaufferCorps (src/logique/chauffe-corps.js, ligne
     43), puis `nice -n 19 node --expose-gc tools/alloc.mjs --scene duelMiroir --chauffe 2000 --tics 5000 --profil 0` :
     40 080 octets (tenu) puis 47 112 (manqué), pour 41 940 ; avec le rodage, 21 952. Scène disque : 208 440 sans le
     rodage, 290 888 avec, pour 316 792.
   - Constat : sans le rodage, la mesure de duelMiroir est dispersée autour du seuil. Avec lui, elle a une marge large.
     Sur disque, le rodage coûte de la marge (8 % au lieu de 34 %).
   - Attendu : l'arbitrage du directeur. Je reprends la proposition de l'auteur : L rejoue alloc.mjs sur ses lieux, avec
     et sans le rodage.
18. **Mineur, neuf. Le départage par rang du cœur de la Poussée (§ 3.10.4) n'a pas d'essai.**
   - Reproduction : copie mut, dans coeurPlusProche (src/logique/poussee.js),
     `if (d < dMin) { dMin = d; meilleur = h; }` devient `if (d <= dMin) …` (à égalité, le dernier cœur l'emporte au lieu
     du premier). Puis `node --test` sur tests/poussee.test.mjs (8 sur 8 verts), puis sur 12 fichiers qui parlent de la
     Poussée (129 sur 129 verts).
   - Constat : le § 3.10.4 écrit « le cœur non provisoire de org dont le corps est le plus proche de l'épingle
     (départage par rang) ». Le code le fait (`<`, rang croissant). Mais aucun essai ne pose deux cœurs à égale distance
     de l'épingle, donc une faute d'ordre passerait. C'est un manque d'essai, pas une faute du code.
   - Attendu : un essai J2-05 sur un état fabriqué, avec deux cœurs non provisoires dont les corps sont à la même
     distance (chanfrein) de l'épingle. La Poussée doit prendre le cœur de plus petit rang. Il faut le voir échouer sous
     la mutation ci-dessus.
19. **Mineur, neuf. Le second essai de 16e5605 fige l'état manqué du contact.**
   - Reproduction : `grep -n "pasVeine, 0" tests/percee.test.mjs` ; l'essai « au point du cahier (graine 1), la veine
     imposée n'est jamais au contact, donc J2-01 d ne tient pas » exige `d.pasVeine === 0` sur la scène de mesure.
   - Constat : cet essai ne juge pas une règle. Il fixe la mesure qui fait échouer J2-01 d. Si le directeur adopte la
     proposition de l'auteur (veine posée jusqu'au front, sur la scène `OPTIONS_MESURE.tronc` que lit `mesurerTronc`),
     J2-01 d peut passer, et cet essai tombera. Il faudra alors le changer, et le § 8 interdit de retirer ou d'affaiblir
     un essai. C'est la troisième contre-épreuve qui avait demandé ce cas (« graine 1 au point du cahier : `pasVeine` 0,
     donc `tient.d` faux ») : l'auteur l'a suivie, et la faute est d'abord la mienne. Le premier essai, sur des cas
     fabriqués, suffit à prouver le verdict.
   - Attendu : au directeur. Je propose de dire maintenant, dans la décision qui arbitre le contact, que cet essai sera
     refondu avec la scène (§ 8 : l'ancien et le nouveau cités, preuve par mutation). Il deviendrait par exemple « au
     point adopté, `tient.d` égale le verdict de l'essai J2-01 d ».

### Au directeur

1. **Contact** (défaut 2) : la grille de la décision 55, rejouée sur la scène de la décision 63, est dans lot-0a.md. Le
   diagnostic de J2-01 d (dee878d) se reproduit : la veine imposée n'est jamais au contact. La proposition de l'auteur
   (veine posée de x = 31 à 54) attend votre arbitrage. C'est le seul point qui sépare `npm test` du but de la
   stabilisation : 8 échecs au lieu de 6.
2. **Rodage** (défaut 17) : garder la chauffe et faire rejouer alloc.mjs par L sur ses lieux, avec et sans le rodage. La
   mesure sans rodage de duelMiroir est dispersée autour du seuil : de 40 080 à 50 552 octets selon les lancers, pour
   41 940.
3. **Défaut 19** : dire, dans l'arbitrage du contact, que le second essai de 16e5605 sera refondu avec la scène.
4. **Épingle de Morsure** : le point 3 de la troisième contre-épreuve reste ouvert. Les scènes mordent par l'option
   `morsure`, sans épingle. Je ne l'ai pas rejoué ici, et le code n'a pas changé.
5. **Proposition** : après l'arbitrage du contact, une contre-épreuve courte rejouera la suite, J2-01, J2-02 a, les
   mutations G, S et D16, et l'essai du défaut 18 s'il est écrit.

## Troisième contre-épreuve (j2 à c4b7c7b, 09/12)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E, ni aucun des travaux de stabilisation jugés ici.

- Branche jugée : **j2 à c4b7c7b**. Commits jugés : `git log f811610..c4b7c7b`, 19 commits (cba9310 à c4b7c7b) :
  - décision 63 (contact) : cba9310, d0d5a67, 8efce15, 1258f79 ;
  - décision 64 (pavage) : f53ecf2, b750d57, 84bfcb9, ba0c6ed, 0f588e2 ;
  - décision 65 (Éclaireuse, tresor-croissance) : 2f7da40, 29a0c22 ;
  - décision 66 (J2-43 b) : 5383745, cb92e2c, b80c38d, aa7a9dc, 67747f9, b8e631c, b8c926e, c4b7c7b.
- Portée : chaque critère porté des § 7.2 à § 7.5, avec la suite entière ; les défauts encore ouverts de la seconde
  contre-épreuve (1, 2, 4, 8, 9, 14, 15) ; le but du directeur pour cette stabilisation (§ 0.11) : `npm test` n'échoue
  plus que sur la dette nommée, 6 essais (décision 64 d).
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps c4b7c7b`. Deux copies jetables :
  - `/tmp/contre-j2-corps-bis` : chaque essai rejoué sur son commit puis sur le commit de code qui le suit ; les
    empreintes à 29a0c22 ; puis les deux séries R2 à c4b7c7b ;
  - `/tmp/contre-j2-corps-mut` : les mutations, la sonde sans rodage et les mesures. Chaque fichier y est remis par
    `git checkout` après l'essai (`git status --short` vide à la fin).
- Scripts, dans le scratchpad de la session (`contre-corps3/`) :
  - `suite.sh` : `npm test` en huit tranches ;
  - `muter.sh` et `lot-mut.sh` : une mutation par `perl`, vérifiée appliquée (diff gardé), essais lancés, fichier remis ;
  - `avant-apres.sh` : essais de la décision 66 sur aa7a9dc puis sur 67747f9 ;
  - `empreintes.mjs` : empreintes de six parties tous les 500 tics ;
  - `r2.sh` et `r2b.sh` : les deux séries R2.
- **Toutes les mesures sont sous charge** : 4 cœurs partagés, tout sous `nice -n 19`, charge relevée de 0,2 à 8,3 ;
  aucun temps de ce document n'a valeur de verdict.

### Verdict : **renvoyé**

La stabilisation a fait ce que les décisions 64, 65 et 66 demandaient, et tout ce que j'ai rejoué du rapport est exact :
- la suite donne **1 161 essais, 1 153 réussis, 8 échecs, 0 sauté, 0 à faire, 0 annulé**, deux fois (ma suite, puis la
  boucle de charge des séries R2) ;
- les 8 échecs sont les 6 essais de la dette nommée (décision 64 d) et J2-01 c et J2-01 d ;
- l'essai intermittent de tic.test.mjs signalé par le rapport n'est pas tombé, ni dans ma suite ni en trois lancers seuls ;
- chaque essai neuf échoue sur son commit et passe sur le code qui le suit (cinq paires) ;
- les huit mutations des auteurs que j'ai rejouées sont prises, et mes trois aussi (un signe, un ordre, un oubli d'état
  déclaré) ;
- le code de la décision 66 ne change pas le jeu : mêmes empreintes que 29a0c22 sur six parties de 3 000 tics, et
  sortie de stabilite-structures identique à l'octet (même md5 que les deux contre-épreuves précédentes) ;
- J2-43 b est tenu (contact : 4 696 octets pour 16 384 ; duelMiroir nourri : 25 536 pour 41 940 ; 0 ramassage) ;
- la série R2 tient deux fois 30 sur 30 sous charge (voir la série R2) ;
- `npm run verifier` passe.

Le lot reste renvoyé pour une seule raison, qui n'est plus entre ses mains : **J2-01 c, J2-01 d et J2-02 a ne sont pas
reproduits** (défaut 2). La décision 63 a été appliquée, mais la grille de la décision 55, rejouée sur sa scène, n'a aucun
point qui tienne ; deux points que j'ai rejoués donnent les chiffres du rapport. Par la décision 63, la grille revient au
directeur. Le but de la stabilisation (6 échecs) n'est donc pas atteint : 8 échecs, les deux de plus étant ceux du contact.

Deux défauts mineurs neufs, sans effet sur le verdict : un commit d'outil sans essai d'abord (défaut 16), et le budget de
duelMiroir qui ne tient que par un rodage joué sur la scène même de la mesure (défaut 17, au directeur).

### Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps3/suite.sh` : `find tests -name "*.test.mjs" \| sort`, huit tranches (indice modulo 8), `nice -n 19 node --test --test-reporter=tap`, de 51 à 250 s par tranche, charge 0,2 à 8,2 | **1 161 essais, 1 153 réussis, 8 échecs, 0 sauté, 0 à faire, 0 annulé.** |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 166 fichiers, syntaxe correcte » |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` | contact, tics 2 000 à 7 000, 45 naissances et 44 morts : **4 696 octets pour 16 384, tenu**, 0 ramassage. duelMiroir nourri, 539 naissances et 528 morts, 61 événements du corps et 19 des structures : **25 536 pour 41 940, tenu**, 0 ramassage. |
| J2-43 b, vie de la fenêtre (décision 66) | même commande, ligne « vie de la fenêtre » | contact : 6 à 11 naissances et 8 à 10 morts par tranche de 1 000 tics, 49 et 59 cellules au tic 7 000 ; duelMiroir nourri : 91 à 118 naissances et 88 à 129 morts, 92 et 98 cellules. |
| J2-43 b sans le rodage | la même mesure de duelMiroir, copie mut, `roderTic()` retiré de chaufferCorps | **45 400 octets pour 41 940, manqué** (défaut 17). |
| J2-02 a | `nice -n 19 node tools/percee.mjs` puis `--paroi2 1.5` | 18 percées sur 20 en 7,23 pouls ; 18 sur 20 en 7,09 pouls à 1,5. Rapport 0,98 pour 1,5 exigé ; 2 graines sans contact. **Manqué.** Ce sont les chiffres du rapport. |
| Grille de la décision 55 (deux points) | `nice -n 19 node tools/percee.mjs --grille --points "1,5,2;0.2,0.2,0"` | (1 ; 5 ; 2) : 18/20 (7,5) et 17/20 (7,59), J2-01 c 6 cellules, J2-01 d 0 perdue, 0 tic au contact. (0,2 ; 0,2 ; 0) : 18/20 (6,79) et 18/20 (6,82), J2-01 c 0. « tient » faux partout. Ce sont les lignes du tableau de lot-0a.md. |
| Le jeu n'a pas changé (décision 66) | `node contre-corps3/empreintes.mjs <copie>` à 29a0c22 puis à c4b7c7b : contact (graines 1 et 2), duelMiroir (1, 2, 3), reference avec joueur (1), empreinte tous les 500 tics jusqu'à 3 000 | **Les 36 empreintes sont identiques.** |
| Structures identiques | `nice -n 19 node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9`, `md5sum` | **05307f7f0ca18ae2a7fbad3e729cb74d**, le md5 des deux contre-épreuves précédentes (94fba3e, a46976a). Troncs, lecture stricte : 2/25 = 0,08 (J2-19 b, seuil 0,2). |
| Intermittent de tic.test.mjs | `nice -n 19 node --test tests/tic.test.mjs`, trois fois | 3 sur 3 verts (voir plus bas) ; vert aussi dans la suite. |

Les 8 échecs de la suite :
- dette nommée (décisions 31 et 64 d), 6 :
  - « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) » ;
  - « émergence : famine, à +180 s, … (graines 1 à 5) » et « … (graines 1 à 20) » ;
  - « trésor : à deux nutriments, … base de non-régression prise à 05807ab (graines 1 à 3) » ;
  - « émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) » ;
  - « émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (…) » ;
- contact (décision 63, grille au directeur), 2 :
  - J2-01 c : « le bord capillaire a perdu 1 cellules en 10 pouls » ;
  - J2-01 d : « la veine imposée a été au contact pendant 0 tics sur 1 200 ».

Sont verts dans la même suite : les essais refondus du cœur repu, du délié, de J1-04a à trois organismes, la ligne
Éclaireuse, tresor-croissance ; les 8 d'alloc-rares, les 4 R2 de la décision 66, le rodage de chauffe-corps, l'option
nourri, la vie de la fenêtre, le budget de J2-43 b et ses désoptimisations ; l'option attaque et les essais de
percee.test ; « longueurs : déterminisme… », que b8c926e corrige.

### Les essais précèdent-ils le code ?

`git log -p f811610..c4b7c7b` : six commits changent du code exécuté ou un outil (d0d5a67, 8efce15, ba0c6ed, cb92e2c,
67747f9, b8c926e ; ba0c6ed ne touche que tests/aides.mjs, une aide d'essai). Chacun suit son essai, commis seul, sauf
8efce15 (défaut 16) et b8c926e, une correction prise par un essai qui existait déjà.

| Essai | Code | Sur l'essai | Sur le code |
|---|---|---|---|
| cba9310 (option attaque ; deux essais de percee.test) | d0d5a67 (scenes.js, tools/percee.mjs) | 3 échecs sur 3 (CIBLES_ATTAQUE et OPTIONS_MESURE indéfinis) | 3 sur 3 |
| 84bfcb9 (J1-04a, écart 4) | ba0c6ed (mondeTrois, tests/aides.mjs) | « les trois corps vivent à 600 s (0,11,302) » | vert |
| 5383745 (option nourri ; vie de la fenêtre) | cb92e2c (scenes.js, partie.js, alloc.mjs) | l'option nourri échoue | vert ; la vie de la fenêtre, verte dans la suite |
| aa7a9dc (rodage de chauffe-corps) | 67747f9 (chauffe-corps.js) | « tics du rodage : undefined » | vert |
| b80c38d et aa7a9dc (alloc-rares, 4 R2 de structures-moteur) | 67747f9 | les 4 R2 : 264 passes sur 264 allouent (46 464, 118 072 et 65 192 octets pour preparer, tableau, evenementsReseau) ; alloc-rares, montage de b8e631c : gisements 71 secondes sur 300 (29 536 octets), croissance 307 tics sur 2 998 (46 064 octets, 325 naissances) | 4 R2 verts ; les deux alloc-rares sans drapeau verts |
| (essai existant « longueurs : déterminisme… ») | b8c926e (sol.js) | rouge à 67747f9 selon le rapport ; je ne l'ai pas rejoué à 67747f9 | vert dans ma suite |
| — | 8efce15 (tools/percee.mjs, « tient » de J2-01 d) | aucun essai ne lit `tient` ni le compte des tics au contact (défaut 16) | — |

Les autres commits ne font que refondre des essais sur un code qui tient déjà la règle (f53ecf2, b750d57, 2f7da40,
b8e631c) ou que des rapports. La preuve qu'un essai refondu n'est pas vide est la mutation qui le fait tomber (tableau
suivant).

### Mutations

Toutes dans la copie mut, par `contre-corps3/muter.sh` ; chaque fichier est remis après l'essai.

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| G (d0d5a67) : l'option attaque ignorée (`c1`, `c2` aux Appels du cahier) | scenes.js | contact (motif « décision 63 »), percee | prise : l'essai de l'option et « une partie de percée … en (45, 10) » |
| A (b750d57) : plancher du cœur repu retiré (`const pc = 0`) | tissu.js | coeur-repu | prise : « graine 1 : cible de la cellule d'un cœur repu sous pEmpreinte pendant 815 s » |
| A bis : la même, avec l'assertion du plancher neutralisée dans l'essai | tissu.js, coeur-repu.test | coeur-repu | prise par la clause de perte seule : « graine 4 : cœurs perdus pendant qu'ils étaient repus (1 pertes en tout) ». La clause n'est pas vide. |
| B (f53ecf2) : le droit du délié ne se garde qu'à 30 cellules (`t >= 30`) | coeur.js | delie | prise : « cœur provisoire au 180e tic » |
| C (ba0c6ed) : le périssable ne brûle pas (`brPerissable` retiré de bruleOrg) | transport.js | lignes (J1-04a) | prise : « 600 s, 3 organismes, K = 3 », écarts de matière |
| D = M1 (2f7da40) : le bloc de la cellule n'est pas lu (`tA = cur2 ? 12 : 16`) | transport.js | branchements, « largeur du front » | prise : « Éclaireuse : veines de l'onde couvrante = veines du jeu neuf » |
| E = M2 (2f7da40) : l'Éclaireuse sans valeurs | evolution/alleles.js | branchements, « largeur du front » | prise : « Éclaireuse : l'allèle change le tic » |
| F = A2 (2f7da40) : partTresor = poussee / (construit + 1) | tools/tresor-croissance.mjs | tresor-croissance | prise |
| H (b8e631c) : le relevé neuf sur le code d'avant le remède (src de aa7a9dc = b80c38d) | — | alloc-rares, les deux essais sans drapeau | prise : 2 sur 2 rouges (chiffres ci-dessus) |
| **S, signe** (à moi) : `(wo - v1 <= EGALITE_NAISSANCE)` dans le jugement de la naissance disputée | croissance.js (demander) | contact, ordre, organismes | prise : J2-01 e (« naissance disputée … à égalité, à personne ») |
| **O, ordre** (à moi) : la plus forte demande de l'organisme (`valOrg`) mise à jour après le jugement de la dispute, au lieu d'avant | croissance.js (demander) | contact, ordre, organismes | prise : J2-01 e |
| **E3, oubli d'état déclaré** (à moi) : l'empreinte saute les champs d'organisme déclarés du J2 (`if (c.j2) continue;`) | monde.js (empreinteMonde) | jumelle, partie | prise : « état déclaré neuf : chacun compte dans l'empreinte, passe par l'instantané et l'état creux ; à 0 à la création » |

Une première mutation d'ordre, à moi aussi, n'a pas été prise : le chemin rapide d'arbitrageNaissance placé avant le
retour de l'acte 0 (jumelle, partie, organismes, ordre : 44 sur 44 verts). Elle est presque équivalente : o1 est la plus
forte demande, si bien qu'une dispute exige un autre organisme à 1e-12 près, et l'égalité exacte est déjà annulée par
`egaliteDemande` ; elle ne change le jeu qu'à une quasi-égalité entre deux organismes à l'acte 0. Je ne la compte pas
comme un trou des essais ; je l'ai remplacée par la mutation O.

### Série R2 sous charge (décisions 60 et 66)

`contre-corps3/r2.sh` et `r2b.sh`, lancés ensemble dans la copie bis à c4b7c7b : à chaque reprise, les dix essais
d'allocation de structures-moteur que prend le motif « une partie neuve|quand aucun compilateur ne compile » (R2 du § 0.2,
et isthmes, cheminsChanges, noyaux, preparer, tableau, evenementsReseau, rangerTroncons, les autres), `nice -n 19`. Les
deux séries tournent en même temps, avec la suite, les mutations et les mesures, ce qui tient la charge haute.

Pendant les deux séries, `contre-corps3/charge.sh` fait tourner `npm test` en boucle (`suite.sh`) dans la copie propre.

- Série 1 (`r2.sh`) : **30 reprises sur 30 sans échec** (300 essais sur 300), charge 2,32 à 8,35.
- Série 2 (`r2b.sh`) : **30 reprises sur 30 sans échec** (300 essais sur 300), charge 2,19 à 7,33.

Les signatures que les contre-épreuves précédentes avaient vues (« médiane 16 octets par passe sans événement » sur
« une partie neuve » ; 225 passes sur 264 sur isthmes et noyaux) ne reviennent pas. La décision 60, et sa reprise par la
décision 66, est tenue : 30 sur 30 sous charge, deux fois. La charge de mes séries est plus basse que celle du rapport
(jusqu'à 28) ; elle reste au-dessus de 1,5, la limite d'une machine calme (§ 8).

La boucle de charge a fini une seconde suite entière pendant les séries : **1 161 essais, 1 153 réussis, 8 échecs**, les
mêmes 8 noms (tranches de 56 à 239 s, charge 2,3 à 6,9).

### Lecture du diff (f811610..c4b7c7b ; src/ et tools/ : 14 fichiers, +276 −81 ; tests/ : 12 fichiers, +310 −46)

- **Déterminisme.**
  - recompterGisement (sol.js) : la somme se fait dans le même ordre (cellule par cellule, `somme[0] + reserve`, ou + 0
    hors du gisement, ce qui ne change pas un décimal sinon −0 en +0) ; `fiche.reste` reçoit la valeur finale, et le
    drapeau « vide » celle de la somme finale. Seul écart : une boîte de gisement vide de toute cellule (aucune itération)
    laisserait `fiche.reste` inchangé au lieu de 0 ; un gisement a toujours sa cellule centrale dans la maille, je ne
    le compte pas.
  - naissance disputée (croissance.js, contact.js) : la règle d'arbitrageNaissance (une autre demande à
    EGALITE_NAISSANCE ou moins de celle de o1 : à personne) est refaite à chaque demande ; la dernière demande d'une
    cellule voit `qui`, `valOrg` et donc o1 et v1 finals, et laisse le verdict de l'état final. Le drapeau est écrit et lu
    dans la même étape de croissance. Les mutations S et O le gardent ; les empreintes de contact et duelMiroir (acte 1,
    deux organismes) sont identiques à 29a0c22.
  - passe des structures : chaque primitive de decimaux.js refait l'expression qu'elle remplace, dans le même ordre
    (`compVol / (acm · √Thi)`, `SRES · Thi / ARB`, `som[3] / som[2]` ou −1, etc. ; `√Thi` et Thi sont posés par preparer
    dans `X.seuils`) ; entierSigneEtat lit −1 sans boîte et rend `S[i]` pour tout autre négatif. Sortie de
    stabilite-structures identique à l'octet.
  - revelerAutour lit `travail.dijkstraRev`, reposé après chaque restauration depuis b8c926e.
- **Allocations.** Tampons alloués une fois : `sommeGisement`, `videGisement`, `disputeNaissance`, `X.flux`,
  `X.seuils`, `X.debitTroncon`. vueEtat alloue une vue dans un contexte réduit sans travail de passe (essais fabriqués
  seulement). Le rodage alloue une scène au chargement, une fois par processus. J2-43 b et alloc-rares le jugent.
- **État caché.** Aucun : les tampons neufs sont de travail, écrits et lus dans la même étape ou la même passe ;
  dijkstraRev est dérivé de bruitLongueur. L'option nourri ne crée aucun état (l'essai compare les clés de `monde.etat`
  et `monde.etatJ2`) ; elle passe par la source de la partie (`creerPartie({ scene: 'duelMiroir', nourri: true })`).
- **Essais affaiblis, seuils recalés.**
  - cœur repu (décision 64 a) : graines 1 à 5 au lieu de 1 ; « 0 s sous pEmpreinte » pour tout cœur repu, provisoire
    compris, au lieu du seul cœur de départ ; « aucun cœur perdu pendant qu'il est repu » remplace « le cœur de départ vit
    au tic 12 000 », que la décision 64 a écarte ; « repu plus de 100 s » et « jamais à la mort » gardés. Le nom change
    avec le critère ; l'ancien et le nouveau sont cités. Conforme à la décision 64 a et au § 8.
  - délié (décision 64 b) : scène changée, nom changé (permis), seuils gardés, et une garde neuve (au moins 15 cellules).
  - J1-04a (décision 64 c) : montage changé (écart 4), nom et seuils gardés.
  - Éclaireuse (décision 65) : la ligne se joue dans la place sans joueur, nom, ligne, 40 tics et trois assertions
    gardés.
  - tresor-croissance (décision 65) : graines 1 à 10 au lieu de 1 à 3, seuils gardés ; plus strict.
  - J2-01 c et d (décision 63) : montage changé, nom et seuils gardés ; rouges.
  - alloc-rares (b8e631c) : le relevé du tas change, la grandeur, la fenêtre et les attendus non ; la mutation H le
    montre vivant. J'ai relu le décodage du double par mots de 16 bits : exact pour un entier positif sous 2^31.
  - Aucun `skip`, `todo` ni `only` ajouté (`git diff f811610 c4b7c7b -- tests`). Aucun seuil n'est recalé sur le code.
- **Seuil de J2-43 b.** 16 384 octets, plus 100 par événement du corps et 1 024 par événement des structures : c'est la
  lettre du § 2.3 (J2-43 b). Le seuil de duelMiroir passe de 40 992 à 41 940 parce que la scène nourrie publie d'autres
  événements, non parce que la formule change.

### Verdict par défaut des contre-épreuves précédentes

| Défaut | Verdict | Constat |
|---|---|---|
| 1. npm test hors de la dette | **non levé** | 2 échecs hors de la dette nommée (J2-01 c et d) au lieu de 9. La dette est maintenant de 6 essais (décision 64 d) ; les 6 sont rouges sous leur nom, aucun n'est sauté ni affaibli. |
| 2. contact (J2-01 c, J2-01 d, J2-02 a) | **non levé** (au directeur) | Décision 63 appliquée (option attaque, montage déclaré). La grille de la décision 55 rejouée n'a aucun point qui tienne (deux points rejoués, chiffres du rapport). |
| 4. décision 60 (R2) | levé | Deux séries de 30 sous charge (voir la série R2). Le remède est porté à preparer, tableau, evenementsReseau et rangerTroncons, et les 4 essais R2 neufs sont rouges avant leur code. |
| 8. ligne Éclaireuse | levé | Décision 65 : jouée dans la place sans joueur ; verte ; M1 et M2 la font tomber. |
| 9. pavage (cinq régressions) | levé | Décision 64 : (a), (b), (c) refondus, verts, et chacun tombe sous sa mutation ; (d) les deux autres rejoignent la dette nommée. |
| 14. J2-43 b | levé, avec un reste mineur | Tenu dans la fenêtre du cahier, dans un monde qui vit ; essai vert. Reste : le défaut 17. |
| 15. graines de tresor-croissance | levé | Graines 1 à 10 (décision 65), vert, A2 le fait tomber. |

### Verdict par critère porté

| Lot | Critère | Verdict | Constat |
|---|---|---|---|
| 0a | J2-01 a, b, e, f | tenu | Verts dans la suite (J2-01 : 8 essais verts, 2 rouges). |
| 0a | J2-01 c, J2-01 d | **non reproduit** | Rouges (défaut 2). |
| 0a | J2-02 a | **non reproduit** | 18/20 (7,23) et 18/20 (7,09) : rapport 0,98 pour 1,5 ; 2 graines sans contact (défaut 2). |
| 0a | J2-02 b (fonction releverEpisodes, cas fabriqués) | tenu | Les essais « J2-02 b, relevé : … » sont verts. |
| 0a | J2-04 | tenu | 4 essais verts (avec 0b pour la passe de l'organisme 2). |
| 0a | J2-05, J2-06 (et l'aperçu, décisions 54 et 57) | tenu | 8 et 11 essais verts. |
| 0a | J2-08 (a à h), J2-09, J2-10 (a à d) | tenu | 9, 7 et 11 essais verts. |
| 0a | J2-11 (a, b) | tenu | Verts (12 essais nommés J2-11, avec la restriction de R). |
| 0a | J2-13, J2-42 | tenu | matiere-acte1 vert (10 essais) ; J2-42 est une publication (rapport de 0a), rien ne la touche ici. |
| 0a | J2-43 b, allocation | tenu | 4 696 / 16 384 et 25 536 / 41 940, 0 ramassage ; essai vert. Mesuré sous charge ; l'allocation ne dépend pas du temps. Reste : défaut 17. |
| 0a | J2-43 b, désoptimisations | tenu | Essai « aucune désoptimisation après le 1 000e tic … (6 000 tics) » vert. |
| 0a | J2-43 a, f (temps) | non vérifiable | Temps hors de la fenêtre P12, sous charge (§ 8) ; les essais sans temps de perf-j2 sont verts. |
| 0a | J2-44 | tenu | trame-j2, commandes-j2, jumelle et frontiere verts. |
| 0b | J2-14, J2-15 (règle), J2-20 | tenu | 11, 2 et 3 essais nommés verts ; observateur et structures-suivi verts. |
| 0b | J2-19 b | tenu | 2/25 = 0,08 (obstacle, graines 7 à 9), seuil 0,2. |
| 0b | R2 (décisions 60 et 66) | tenu | Deux séries de 30 (voir la série R2). |
| 0b | J2-43 d (temps) | non vérifiable | Temps sous charge (§ 8). |
| 0b | J2-16, J2-17, J2-22, J2-18 (a, b), J2-19 a, J2-21, J2-25 (premiers passages) | non vérifiable | Publiés au rapport de 0b, sans verdict ici (le verdict est à L) ; aucun commit jugé ne les touche, et la passe est identique à l'octet. |
| R | J2-10 e, J2-11 (restriction), J2-12 (sauf a sur Premier contact, et g) | tenu | `git diff --stat f811610 c4b7c7b` ne touche aucun fichier de R ; azur, rivale et estimateurs verts. |
| R | J2-43 c (temps) | non vérifiable | Temps sous charge ; le banc est hors d'atteinte (décision 67). |
| E | J2-27 (b, c, d), J2-28, J2-29, J2-62 b (calcul) | tenu | Aucun fichier de E touché ; genome, expression, pioche, marques, apercus-cartes verts ; la ligne Éclaireuse de la décision 45 est verte. |

### Défauts

2. **Majeur, au directeur. Contact : J2-01 c, J2-01 d et J2-02 a manqués** (repris de la seconde contre-épreuve).
   - Reproduction : la suite (« le bord capillaire a perdu 1 cellules en 10 pouls » ; « la veine imposée a été au contact
     pendant 0 tics sur 1 200 ») ; `nice -n 19 node tools/percee.mjs` et `--paroi2 1.5` (18/20 en 7,23 et 18/20 en
     7,09 pouls) ; `node tools/percee.mjs --grille --points "1,5,2;0.2,0.2,0"` (« tient » faux).
   - Constat : la décision 63 est appliquée comme elle est écrite (cible de l'Appel de l'attaquante au milieu de la barre
     de la défenseuse, montage déclaré, aucun état neuf, aucun seuil changé) ; aucun des 49 points ne tient (rapport ;
     deux points rejoués à l'identique). La cause mesurée par le rapport (contournement par le sol libre, défenseuse qui
     se résorbe d'elle-même) n'est pas rejouée ici.
   - Attendu : l'arbitrage du directeur (décision 63 : « sinon la grille revient au directeur »).
16. **Mineur. 8efce15 change tools/percee.mjs sans essai d'abord.**
   - Reproduction : `git show --stat 8efce15` (tools/percee.mjs seul) ; `grep -n "tient\|pasVeine" tests/percee.test.mjs`
     ne trouve rien.
   - Constat : le commit change le verdict « tient » de J2-01 d dans la grille (au moins un tic au contact) et le compte
     de ces tics (à chaque tic au lieu des tics ≡ 2). C'est un outil de mesure qui ne juge aucun essai, et le
     changement aligne l'outil sur l'essai J2-01 d ; mais aucun essai n'a été vu en échec avant lui (§ 8).
   - Attendu : un essai de percee.test qui lise `tient.d` sur un cas où la veine n'est jamais au contact (graine 1 au
     point du cahier : `pasVeine` 0, donc `tient.d` faux).
17. **Mineur, au directeur. J2-43 b sur duelMiroir ne tient que par un rodage joué sur la même scène.**
   - Reproduction : copie mut, `roderTic()` retiré de chaufferCorps (src/logique/chauffe-corps.js), puis
     `nice -n 19 node --expose-gc tools/alloc.mjs --scene duelMiroir --chauffe 2000 --tics 5000 --profil 0` :
     « manqué (45 400 octets, 0 ramassage) » pour 41 940 ; avec le rodage, 25 536. Le rapport l'écrit aussi (44 416 et
     46 264 sans le rodage).
   - Constat : la décision 66 permet de tenir le budget « par la chauffe ». Mais le rodage joue 2 250 tics de duelMiroir
     nourri (graine 2) à la première partie de chaque processus, et la mesure joue duelMiroir nourri (graine 1) : le
     budget est tenu sur la scène qui a servi à chauffer. Rien ne dit qu'il tient sur les lieux de L (Premier contact,
     La lampe), qui ne sont pas cette scène. Coût, selon le rapport : la première `creerPartie` d'un processus passe de
     1 857 à 2 418 ms (une mesure, sous charge ; je ne l'ai pas rejouée). La scène contact, elle, tient sans être la
     scène du rodage (4 696 octets).
   - Attendu : rien pour 0a tant que le directeur garde la chauffe ; je propose que L rejoue `tools/alloc.mjs` sur ses
     lieux (J2-43 b, § 7.2 tâche 9 : « L reprend (a) et (b) sur ses lieux ») et que le coût du rodage au chargement soit
     mesuré au banc avec J2-62, à son retour (décision 67).

Les défauts 4, 8, 9, 14 et 15 sont levés (tableau plus haut).

### Au directeur

1. **Contact** (défaut 2) : la grille de la décision 55 rejouée sur la scène de la décision 63, dans lot-0a.md (section
   du 09/12). Les deux points que j'ai rejoués donnent les chiffres du rapport. C'est le seul point qui sépare `npm test`
   du but de la stabilisation (8 échecs au lieu de 6).
2. **Rodage** (défaut 17) : garder la chauffe comme moyen de J2-43 b, et faire rejouer alloc.mjs sur les lieux par L, ou
   demander le remède de la décision 60 pour les fonctions que le rodage chauffe (naissances).
3. **Épingle de Morsure** (rapport de lot-0a.md, point 3) : les scènes de J2-01 c, d et J2-02 a font mordre par l'option
   `morsure` (toutes les cellules mordent, sans épingle), si bien qu'il n'y avait pas d'épingle à placer au-delà du
   front ; je n'y vois pas d'écart à la décision 63, mais c'est au directeur de le confirmer.
4. **Proposition** : après l'arbitrage du contact, une contre-épreuve courte rejouera la suite, J2-01, J2-02 a et les
   mutations G, S et O.

## Seconde contre-épreuve (j2 à a46976a, 09/12)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E, ni aucune des corrections jugées ici.

- Branche jugée : **j2 à a46976a**. Commits jugés : `git log 5c685a6..a46976a`, soit les 15 commits des deux correcteurs
  (49273f0 à 1f1f88e) et le rapport docs/v2/j2/lot-corps.md (a46976a).
- Portée : les 13 défauts de la première contre-épreuve (plus bas), et de nouveau chaque critère porté des § 7.2 à § 7.5
  que ces commits touchent, avec la suite entière.
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps a46976a`. Deux copies jetables :
  - `/tmp/contre-j2-corps-bis`, pour rejouer chaque essai sur son commit puis sur le commit de code qui le suit, puis
    comme charge (`npm test` en boucle) pendant la série R2 ;
  - `/tmp/contre-j2-corps-mut`, pour les mutations et les mesures de structures avant et après. Chaque fichier y est
    remis par `git checkout` après l'essai (`git status --short` vide à la fin).
- Scripts, dans le scratchpad de la session (`contre-corps2/`) : `suite.sh` (`npm test` en sept tranches), `muter.sh` et
  `mutations.sh` (une mutation par `perl`, vérifiée appliquée, essais lancés, fichier remis), `r2.sh` (série R2 sous
  charge), `poussees.mjs` (Poussées d'Éveil, graines 1 à 10).
- **Toutes les mesures sont sous charge** : 4 cœurs partagés, tout sous `nice -n 19`, charge relevée de 0,3 à
  6,6. Aucun temps de ce document n'a valeur de verdict.

### Verdict : **renvoyé**

Le rapport des correcteurs est exact sur tout ce que j'ai rejoué :
- la suite donne **1 143 essais, 1 130 réussis, 13 échecs**, les 13 noms du rapport ;
- les trois paires essai puis code (798261b puis 201e66f ; 452a48c puis 7c58150 ; 94fba3e puis 30339d6) sont dans le
  bon ordre, et chaque essai échoue sur son commit et passe sur le code qui le suit ;
- les huit mutations des correcteurs que j'ai rejouées (A1 à A8) sont toutes prises, et mes quatre mutations aussi (un signe, un
  ordre, deux oublis d'état, dont un état déclaré) ;
- la passe des structures est identique avant et après la décision 60 (même md5 que le rapport) ;
- `npm run verifier` passe.

Les défauts 3, 5, 6, 7, 10, 11, 12 et 13 sont levés. Le lot n'est pas rendu pour autant, parce que des critères portés
restent non reproduits :
1. **J2-43 b** (budget d'allocation du tic seul sur contact et duelMiroir) : mesuré à la lettre du cahier depuis 7c58150,
   il manque, et il fait un échec neuf dans `npm test` (défaut 14). Le remède est déjà écrit dans la décision 59 (« se
   chauffe par une vraie partie à structures ») et dans le Choix 77 : il n'attend pas d'arbitrage.
2. **J2-01 c, J2-01 d, J2-02 a** (contact) : au directeur, par la décision 55 (défaut 2).
3. **Ligne Éclaireuse de la décision 45** : au directeur, la prémisse de la ligne manque (défaut 8).
4. **Cinq régressions du pavage centré** : au directeur, par la décision 53 (défaut 9).
5. **Décision 60** : pas tenue à la lettre : dans ma série de 30 reprises sous charge, l'essai R2 de base (« une partie neuve ») échoue une fois, à une signature neuve (« médiane 16 octets par passe sans événement ») ; la décision demande 30 sur 30, deux fois (défaut 4).

`npm test` échoue sur 13 essais : les 4 de la dette du J1 et 9 autres, chacun avec sa cause nommée. C'est le but de la
stabilisation du 08/12 au soir pour 8 d'entre eux, qui attendent un arbitrage ; le neuvième (J2-43 b) est un manque du
lot.

### Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps2/suite.sh` : `find tests -name "*.test.mjs"` (133 fichiers), sept tranches, `nice -n 19 node --test --test-reporter=tap`, de 21 à 94 s par tranche, charge 0,3 à 4,7 | **1 143 essais, 1 130 réussis, 13 échecs, 0 sauté, 0 à faire, 0 annulé.** |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 165 fichiers, syntaxe correcte » |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` (à 7c58150, même outil qu'à a46976a) | contact, tics 2 000 à 7 000, 45 naissances et 44 morts : **43 872 octets pour un seuil de 16 384, manqué** ; duelMiroir, 131 naissances et 308 morts, 72 événements du corps et 17 des structures : **57 528 octets pour 40 992, manqué**. 0 ramassage. Dans la suite, l'essai du budget lit 49 440 octets sur contact : le chiffre varie d'un lancement à l'autre (le rapport : 46 504), le verdict non. |
| J2-43 b, désoptimisations | `nice -n 19 node tools/desopt.mjs --scene contact\|duelMiroir --tics 6000` | 0 et 0 après le tic 1 000. |
| J2-02 a | `nice -n 19 node tools/percee.mjs --json` | **0 percée sur 20** (force 0, r0 1, kC 0,1, souche 2, paroi 1). |
| Structures identiques (décision 60) | `nice -n 19 node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9` à 94fba3e puis à a46976a, `md5sum` de la sortie | **05307f7f0ca18ae2a7fbad3e729cb74d** les deux fois (le chiffre du rapport). Troncs, lecture stricte : 2/25 = 0,08 (obstacle) ; scène jeu : 2/28 (J2-19 b, seuil 0,2). |
| Poussées d'Éveil (défaut 5) | `node contre-corps2/poussees.mjs` : `casEveil(g, { pousser: true, tics: 1200 })` pour g de 1 à 10 | Poussées par graine : 0, 2, 2, 2, 1, 1, 0, 1, 1, 0 ; partTresor = poussee / construit sur les dix ; graine 1 : 19 refus. |
| Série R2 | `contre-corps2/r2.sh` : les quatre essais d'allocation de structures-moteur (« une partie neuve », isthmes, cheminsChanges, noyaux), 30 fois de suite, avec `npm test` en boucle dans la copie bis | **29 reprises sur 30 sans échec**, charge 3,2 à 6,6. isthmes, cheminsChanges et noyaux : 30 sur 30. « une partie neuve » : 29 sur 30, échec à la reprise 12 (charge 5,30), « médiane 16 octets par passe sans événement ». |

Les 13 échecs de la suite :
- dette du J1 (décision 31) : « la coupe d'une vraie boucle… (5 graines) », les deux famines (graines 1 à 5, 1 à 20),
  « trésor : à deux nutriments… (graines 1 à 3) » ;
- pavage centré (décision 53) : cœur repu, J1-04a à 3 organismes, coupe de tronc contournée, délié de la contre-épreuve,
  exploration clairsemée ;
- contact (décision 55) : J2-01 c (« le bord capillaire a perdu 0 cellules en 10 pouls ») et J2-01 d (« la veine imposée
  a été au contact pendant 0 tics sur 1 200 ») ;
- décision 45 : « Éclaireuse : l'allèle change le tic » ;
- J2-43 b : « alloc contact : 49440 octets pour un seuil de 16384, 0 ramassage ».

Sont verts dans la même suite : restaurerPartie versionEtat 1, les deux tresor-croissance, marques fait 9, les deux
essais neufs de J2-05, J2-13 après une mort par contact, J2-15 (règle), l'aperçu de Rétracter, la fenêtre du tic seul,
R2 noyaux et la sélection après copie.

### Verdict par défaut de la première contre-épreuve

| Défaut | Verdict | Constat |
|---|---|---|
| 1. npm test hors de la dette | **non levé** | 9 échecs hors de la dette au lieu de 10 : trois levés (versionEtat 1, tresor-croissance, fait 9), un entré (J2-43 b, défaut 14). Chacun a sa cause écrite. |
| 2. J2-01 c, J2-02 a | **non levé** (au directeur) | Rouge et 0 percée sur 20. La décision 55 renvoie la grille au directeur ; aucun geste n'est laissé au lot. |
| 3. J2-01 d vide | levé | L'essai tient la veine à 400 (`tenirVeine`) et exige au moins un tic de la veine au contact : il est maintenant rouge pour la cause de J2-01 c (0 tic sur 1 200). Nom et seuil inchangés. L'essai est plus strict, pas plus faible. |
| 4. décision 60 | **non levé** | noyaux : l'essai neuf échoue à 94fba3e (« 264 passes sans événement sur 264 allouent encore après la 300e (205152 octets en tout) ») et passe à 30339d6 ; ma mutation E2 (le cumul de masse du noyau n'est plus remis à 0) en fait tomber quatre. Ma série : 29 sur 30, avec un échec neuf de l'essai R2 de base (voir la série R2). La signature 225 sur 264 du rapport ne revient pas chez moi, mais le rapport l'a vue 2 fois sur 30 après la correction. |
| 5. tresor-croissance | levé, avec un reste mineur | Une seule cause est écrite : le pavage (vert au demi-pavage de 0277494, rouge dès c8c7827), ce que j'avais mesuré. La mutation de l'auteur est prise. Reste (défaut 15) : les graines 1 à 3 ne viennent pas du cahier. |
| 6. J2-05, J2-13, J2-15 | levé | Quatre essais neufs, verts ; chacun tombe sous la mutation de son commit (A3, A4, A5, A6 plus bas). |
| 7. fait 9 | levé, à confirmer | L'essai pose `evolution.exploration`, le nom déclaré ; il tombe si marques.js lit `exploratrice` (A7). La décision 42 b ne parle que de matiereOrganisme : le nom reste à confirmer par le directeur. |
| 8. ligne Éclaireuse | **non levé** (au directeur) | Rouge. L'essai voisin de la place sans joueur passe ; son commentaire mesure déjà la prémisse (0 à 2 exploratrices sur 63 à 87 pointes dans la partie du joueur scripté). Le § 8 interdit de retirer ou d'affaiblir la ligne : au directeur. |
| 9. pavage | **non levé** (au directeur) | Les cinq restent rouges ; la décision 53 en fait des régressions publiées. |
| 10. aperçu de Rétracter | levé | 798261b échoue (1 sur 13 de rendre et apercu-retracter), 201e66f passe (13 sur 13). L'aperçu tire la résorption de tauTissu (décision 54) ; ma mutation S1 (signe de la série) en fait tomber deux. |
| 11. sélection après copie | levé | L'essai de 1f1f88e tombe sous E2 (A8). |
| 12. doc de grandeursRetracter | levé | `git show 49024c2` : un commentaire seul. |
| 13. alloc sur duelMiroir | levé | 452a48c échoue (« alloc contact : fenêtre du tic seul nommée »), l'outil de 7c58150 mesure les tics 2 000 à 7 000, où le monde vit (131 naissances, 308 morts sur duelMiroir). Ma mutation O1 (ordre des deux mesures inversé) fait tomber l'essai. |

### Verdict par critère porté (ce que ces commits touchent)

| Critère | Verdict | Constat |
|---|---|---|
| J2-01 a, b, e, f (0a) | tenu | Verts dans la suite. |
| J2-01 c, d ; J2-02 a (0a) | **non reproduit** | Voir les défauts 2 et 3. |
| J2-05 (0a) | tenu | 8 essais de poussee.test verts, dont les deux neufs. |
| J2-06 et l'aperçu (0a, décisions 54 et 57) | tenu | rendre et apercu-retracter : 13 sur 13. |
| J2-13 (0a) | tenu | 10 essais de matiere-acte1 verts ; A5 en fait tomber trois, dont le neuf. |
| J2-43 b, désoptimisations (0a) | tenu | 0 et 0. |
| J2-43 b, allocation (0a) | **non reproduit** | Défaut 14. |
| J2-15, règle (0b, décision 58) | tenu | L'essai neuf est vert et tombe sous A6 (« facteurLampe rend 1 »), avec deux essais de J2-14. Il juge la règle (signe des deux termes), non le seuil de 8 à 12 % de J2-15, qui est à L. |
| J2-19 b (0b) | tenu | 0,08 (obstacle) et 2/28 (jeu), seuil 0,2. |
| R2 et décision 60 (0b) | **non reproduit** | Voir la série R2. |
| J2-29, fait 9 (E) | tenu | marques.test vert ; A7 le fait tomber. |
| Décision 45, ligne Éclaireuse (0a pour E) | **non reproduit** | Défaut 8, au directeur. |
| Versions d'état (§ 3.8, restaurerPartie versionEtat 1) | tenu | Refondu (voir la lecture du diff), vert ; A1 et E1 le font tomber. |
| Lot R (§ 7.4) | tenu | Aucun commit jugé ne touche ses fichiers (`git diff --stat 5c685a6 a46976a`) ; rivale, azur et estimateurs sont verts dans la suite. |

### Les essais précèdent-ils le code ?

`git log -p 5c685a6..a46976a` : trois commits changent du code exécuté (201e66f, 7c58150, 30339d6), et chacun suit son
essai, commis seul. 49024c2 ne change qu'un commentaire.

| Essai | Code | Sur l'essai | Sur le code |
|---|---|---|---|
| 798261b (rendre.test) | 201e66f (rendre.js) | 1 échec sur 13 | 13 sur 13 |
| 452a48c (perf-j2, fenêtre du tic seul) | 7c58150 (tools/alloc.mjs) | 1 échec (« fenêtre du tic seul nommée ») | fenêtre 2 000 à 7 000, monde vivant ; vert dans la suite |
| 94fba3e (structures-moteur, noyaux) | 30339d6 (tissus.js, travail.js) | 1 échec (264 sur 264, 205 152 octets) | vert |

Les autres commits n'ajoutent ou ne refondent que des essais, sur un code qui tient déjà la règle. Pour chacun, la
preuve qu'il n'est pas vide est la mutation qui le fait tomber (tableau suivant).

### Mutations

Toutes dans la copie mut, par `contre-corps2/mutations.sh` ; chaque fichier est remis après l'essai.

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| A1 (b17e4fe) : le prélèvement compté croît avec lui-même | coeur.js:223 | jumelle | prise : versionEtat 1 |
| A2 (21b546d) : partTresor = poussee / (construit + 1) | tools/tresor-croissance.mjs | tresor-croissance | prise |
| A3 (b9db29a) : repu ne tombe plus sous 0,9 du plafond | coeur.js:178 | poussee | prise : « le puits se rallume sur un cœur repu » |
| A4 (b9db29a) : télégraphe de 0 tic | rivales/donnees.js | poussee | prise : « une Poussée d'Azur montre son épingle 60 tics avant » |
| A5 (7beb067) : toutes les racines du transport à 0 | transport.js:310 | matiere-acte1 | prise : 3 échecs, dont « au tic qui suit une mort par contact » |
| A6 (babbf76) : facteurLampe rend 1 | observateur.js:50 | observateur | prise : J2-15 (règle) et deux essais de J2-14 |
| A7 (49273f0) : marques.js lit `exploratrice` | evolution/marques.js:115 | marques | prise : fait 9 |
| A8 (1f1f88e = E2 d'avant) : sélection non refaite après une copie | structures/installation.js:61 | structures-suivi | prise : « un monde copié (jumelle)… » |
| **S1, signe** (à moi) : `terme *= y / n` dans unMoinsExpMoins | rendre.js | rendre, apercu-retracter | prise : 2 échecs (J2-06 aperçu, décision 57) |
| **O1, ordre** (à moi) : pour contact et duelMiroir, la partie entière mesurée avant le tic seul (`if (!disque)`) | tools/alloc.mjs | perf-j2, « le tic seul se mesure… » | prise |
| **E1, oubli d'état déclaré** (à moi) : l'empreinte saute accusFlux (`partiesJ2`) | monde.js:434 | jumelle, partie | prise : versionEtat 1 et « état déclaré neuf : chacun compte dans l'empreinte… » |
| **E2, oubli d'état** (à moi) : le cumul de masse du noyau (`X.masseNoyau[0]`) n'est plus remis à 0 à chaque noyau | structures/tissus.js | structures-moteur, structures, structures-suivi | prise : 4 échecs, dont l'isthme dessiné et deux essais R2 |

### Série R2 sous charge (décision 60)

Le script `r2.sh` enchaîne 30 lancements de quatre essais de structures-moteur :
- « une partie neuve : la passe alloue au plus 1 Kio par passe sans événement… » (R2 du § 0.2) ;
- « … quand aucun compilateur ne compile isthmes », « … cheminsChanges » (décision 60) ;
- « … quand aucun compilateur ne compile noyaux » (94fba3e).

Pendant ce temps, `npm test` tourne en boucle dans la copie bis (à a46976a), et la charge reste de 3,2 à 6,6.

Résultats sur 30 reprises :
- isthmes, cheminsChanges, noyaux : **30 sur 30** chacun ;
- **« une partie neuve » : 29 sur 30.** À la reprise 12 (charge 5,30) : « médiane 16 octets par passe sans
  événement », `16 !== 0`. C'est la médiane qui tombe : plus de la moitié des passes sans événement allouent 16 octets,
  un nombre mis en boîte par passe. Cette signature n'avait été vue ni dans ma première série (60 sur 60 pour cet essai)
  ni dans celle du rapport (28 sur 30, deux échecs à 225 sur 264 sur isthmes et noyaux).

La décision 60 demande 30 sur 30 sous charge, deux fois. Ni ma série (29 sur 30) ni celle du rapport (28 sur 30) ne la
tiennent. Je n'ai pas cherché la fonction : ce n'est pas le rôle de la contre-épreuve. L'essai est dans `npm test` : la
suite peut échouer hors de la dette sans changement de code.

### Lecture du diff (5c685a6..a46976a, src/ et tools/ : 5 fichiers, +63 −18 ; tests/ : 11 fichiers, +264 −21)

- **Déterminisme.**
  - unMoinsExpMoins (rendre.js) n'utilise que + − × ÷ : réduction par moitiés jusqu'à y ≤ 1/16 (au plus 60), série de
    Taylor d'ordre 12, puis k mises au carré. Elle sert à l'aperçu, côté page, hors du tic.
  - noyaux (tissus.js) : la somme se fait dans le même ordre (cellule dépilée, `X.masseNoyau[0] += m[i]`, Float64), et
    `lourd` vaut la comparaison faite après la dernière cellule, donc celle de la somme entière, comme
    `mk >= seuilNoyau`. `areteVive` rend 0 pour NaN comme `!(D > 0)`. La sortie de stabilite-structures est identique à
    l'octet.
- **Allocations.** `X.masseNoyau` est un Float64Array(1) alloué une fois par Travail ; areteVive et ajouterMasseNoyau ne
  rendent que des entiers. Aucune fermeture ni aucun objet neuf dans le tic.
- **État caché.** Aucun : masseNoyau est un tampon de travail remis à 0 à chaque noyau (E2 le garde).
- **Essais affaiblis, seuils recalés.**
  - restaurerPartie versionEtat 1 : refondu selon la règle d'un essai qui cède (§ 8), ancien et nouveau cités, nom
    inchangé. Il compare l'état relu à la partie rejouée hors d'accusFlux, état déclaré du J2 que l'état du J1 n'a pas ;
    il garde le littéral du tic 600 (1552108506), vérifie que les accusFlux croissent des mêmes pas de 600 à 1 200, et lit
    l'empreinte du tic 1 200 dans le journal réenregistré (`empreintes[1]` = 2326382651, minute 2). A1 et E1 le font
    tomber. Je le tiens pour une refonte, non un affaiblissement.
  - J2-01 d : plus strict (veine tenue, contact exigé).
  - aperçu de Rétracter : seuil tiré de la décision 54, ancien titre et ancienne formule cités.
  - tresor-croissance : « au moins une Poussée à la graine 1 » devient « au moins une Poussée sur les graines 1 à 3, et
    sur chacune partTresor = poussee / construit, au plus 40 S par Poussée ». Le critère qu'il porte (décisions 37 et 46)
    ne demande pas de Poussée ; il nomme les graines 1 à 10, pas 1 à 3 (défaut 15).
  - fait 9 : seul le nom du compte change ; assertions inchangées.
  - Aucun seuil n'est recalé sur le code.
- **tools/alloc.mjs.** Pour les trois scènes menées par partie.js (disque, contact, duelMiroir), le tic seul se mesure
  maintenant sur les tics 2 000 à 7 000, puis la partie entière sur 7 000 à 12 000. Deux conséquences, sans défaut pour
  le cahier : la mesure de la partie entière de duelMiroir porte à son tour sur un monde mort (« mesure 1 : 0 naissances,
  2 morts ») ; elle ne juge rien, J2-43 b se lisant sur le tic seul. Les essais du J1 qui lancent alloc.mjs (tic.test,
  scènes partie et explo) gardent l'ordre d'avant.

### Défauts

1. **Majeur. `npm test` échoue sur 9 essais hors de la dette (décision 31).**
   - Reproduction : `contre-corps2/suite.sh`, 13 échecs (liste plus haut).
   - Constat : chacun a sa cause nommée. Huit attendent un arbitrage (défauts 2, 8 et 9) ; le neuvième est le défaut 14.
   - Attendu : vos arbitrages, et le défaut 14 corrigé.
2. **Majeur, au directeur. Contact : J2-01 c, J2-01 d et J2-02 a manqués.**
   - Reproduction : `npm test` (0 cellule pour 10 ; 0 tic de la veine au contact sur 1 200) et
     `node tools/percee.mjs --json` (0 percée sur 20).
   - Attendu : l'arbitrage de la grille de lot-0a.md (décision 55).
4. **Majeur. Décision 60 : la passe alloue encore sous charge, à une signature neuve.**
   - Reproduction : `contre-corps2/r2.sh` (30 reprises des quatre essais d'allocation de structures-moteur, `npm test`
     en boucle à côté). Reprise 12, charge 5,30 : « une partie neuve… » échoue, « médiane 16 octets par passe sans
     événement ». Le rapport, lui, a vu 2 fois sur 30 la signature 225 sur 264 (12 256 octets).
   - Attendu : 30 sur 30 sous charge, deux fois (décision 60), ou votre arbitrage de la proposition du rapport (porter le
     remède de la décision 60 à preparer, tableau, evenementsReseau et rangerTroncons). La lecture « aucune fonction
     d'une fois par passe ne dépend de sa propre compilation » est la lettre de la décision (« quel que soit l'état du
     compilateur ») : elle me semble ne demander aucun arbitrage, seulement le travail.**
8. **Majeur, au directeur. Décision 45, ligne Éclaireuse.**
   - Reproduction : `npm test`, branchements, « Éclaireuse : l'allèle change le tic ».
   - Attendu : votre décision sur la proposition des correcteurs (retirer la ligne de l'essai « largeur du front », que
     l'essai de la place sans joueur couvre, ou la jouer dans la place sans joueur). C'est un changement d'essai que seul
     le directeur peut autoriser (§ 8).
9. **Majeur, au directeur. Les cinq régressions publiées du pavage centré** (cœur repu, coupe de tronc, délié,
   exploration, J1-04a). Reproduction : `npm test`. Attendu : votre arbitrage (décision 53).
14. **Majeur. J2-43 b : le tic seul manque son budget d'allocation sur contact et duelMiroir.**
    - Reproduction : `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact --chauffe 2000 --tics 5000 --profil 0`
      : 43 872 octets pour 16 384 ; duelMiroir : 57 528 pour 40 992. L'essai « J2-43 b : le tic seul tient son budget… »
      est rouge dans la suite (49 440 octets sur contact).
    - Cause, selon le rapport : des fonctions d'une fois par seconde ou par passe compilées après le tic 2 000
      (recompterGisement vers 2 600, releverGisements vers 4 250, d'autres vers 5 000). Je ne l'ai pas rejouée.
    - L'essai était vert à 5c685a6 parce que l'outil mesurait les tics 7 000 à 12 000 (défaut 13) : ce n'est pas une
      régression du code, c'est un manque que la mesure juste montre.
    - Attendu : le budget tenu sans le relâcher (décision 59). La décision 59 et le Choix 77 (« chauffe des chemins rares
      neufs au chargement, sur une petite scène ») permettent déjà la proposition (a) du rapport : chauffer ces fonctions
      par une vraie partie, ou leur appliquer le remède de la décision 60. Elle ne demande pas d'arbitrage. La
      proposition (b) (juger « après au moins 2 000 tics » sur une autre fenêtre) changerait la lecture du cahier : elle
      seule est au directeur.
15. **Mineur, à confirmer. tresor-croissance joue les graines 1 à 3**, que le cahier ne nomme pas (la décision 37 dit
    « graines 1 à 10 » pour la publication).
    - Reproduction : `node contre-corps2/poussees.mjs` : sur les graines 1 à 10, 7 ont au moins une Poussée, et partTresor
      = poussee / construit sur les dix. L'essai tiendrait donc aussi sur 1 à 10.
    - Attendu : votre confirmation, ou les graines 1 à 10 de la décision 37.

Les défauts 3, 5, 6, 7, 10, 11, 12 et 13 de la première contre-épreuve sont levés (tableau plus haut).

### Au directeur

1. **Contact** (défaut 2) : la grille de la décision 55, dans lot-0a.md.
2. **Pavage** (défaut 9) : les cinq régressions. La proposition des correcteurs est de les garder rouges sous leur nom et
   d'autoriser une refonte de scène pour le délié et J1-04a.
3. **Éclaireuse** (défaut 8) : la ligne de l'essai « largeur du front ».
4. **J2-43 b** (défaut 14) : rien à trancher pour la voie (a), déjà permise ; seule la voie (b) serait votre décision.
   Je propose (a).
5. **Décision 60** (défaut 4) : deux signatures sous charge restent (la mienne : médiane 16 octets, 1 sur 30 ; celle du rapport : 225 sur 264, 2 sur 30). Je propose de renvoyer 0b pour porter le remède de la décision 60 aux autres fonctions d'une fois par passe, comme le rapport le propose, puis de rejouer deux séries de 30.
6. **À confirmer** : le nom `evolution.exploration` du fait 9 ; la refonte de versionEtat 1 hors d'accusFlux (je la tiens
   pour conforme au § 8) ; les graines 1 à 3 de tresor-croissance (défaut 15).
7. **Proposition** : renvoyer 0a pour le défaut 14, et 0b pour le défaut 4 (et pour le défaut 14 si la chauffe touche la
   passe des structures). Après vos arbitrages 1 à 6, une contre-épreuve courte rejouera la suite, les mutations
   ci-dessus et deux séries R2.

## Première contre-épreuve (j2 à 8eefa77, stabilisation du 08/12 au soir)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E.

- Branche jugée : **j2 à 8eefa77**. Commits jugés : `git log --first-parent e1299c1..8eefa77`, soit la fusion de
  j2-structures (b05bef2) et les 52 commits qui la suivent, jusqu'à 8eefa77.
- Portée : les critères portés des § 7.2 à § 7.5, lus avec les décisions 52 à 62 (§ 0.10).
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps 8eefa77`. Deux autres copies jetables ont servi, au même
  commit :
  - `/tmp/contre-j2-corps-bis`, pour rejouer chaque commit d'essais sur son propre code, puis comme charge (`npm test` en
    boucle) pendant la série R2 ;
  - `/tmp/contre-j2-corps-mut`, pour les mutations et pour l'attribution au pavage. Chaque fichier y est remis par
    `git checkout` après l'essai.
- Les scripts sont dans le scratchpad de la session (`contre-corps/`) :
  - `suite.sh` lance `npm test` en six tranches ;
  - `muter.sh` applique une mutation par `perl`, vérifie que le fichier a changé, lance les essais et remet le fichier ;
  - `pavage.sh` remet le pavage parti de x = 0 dans la copie mut et rejoue les essais tombés ;
  - `mesures.sh` lance desopt, alloc, percee et le biais ;
  - `r2.sh` lance la série R2 sous charge ;
  - `empreinte.mjs` relève l'empreinte et un haché des pistes du joueur.
- **Toutes les mesures sont sous charge.** La machine cloud a 4 cœurs partagés ; tout tourne sous `nice -n 19`, et
  `uptime` relève une charge de 0,3 à 7,1. Aucun temps de ce document n'a valeur de verdict.

### Verdict : **renvoyé**

Le rapport de l'auteur est exact sur tout ce que j'ai rejoué :
- la suite donne les **mêmes 14 échecs**, nom pour nom ;
- chaque essai neuf échoue sur le code d'avant et passe sur le sien ;
- les refontes de J2-06 et de la marque de perf.mjs sont prises par leurs mutations ;
- desopt donne 0 et le budget d'allocation est tenu sur contact et duelMiroir ;
- la sauvegarde figée se refait octet pour octet ;
- les structures sont identiques avant et après la décision 60.

Mes trois mutations (un signe, un ordre, un oubli d'état) sont toutes prises. Le lot n'est pourtant pas rendu :

1. **`npm test` échoue sur 14 essais, dont 10 hors de la dette** (décision 31). Chacun a une cause nommée, sauf
   tresor-croissance : sa cause est mal établie (défaut 5).
2. **Des critères portés restent manqués** :
   - J2-01 c, J2-02 a (décision 55, au directeur) ;
   - J2-01 d, refondu vert, mais vide : il ne peut pas échouer sur la règle qu'il porte (défaut 3) ;
   - J2-29, avec le fait 9 ;
   - la ligne Éclaireuse de la décision 45 ;
   - la règle de J2-15, que la décision 58 n'a fait reprendre par aucun essai ;
   - les deux assertions de J2-05 sans essai.
3. **Deux essais de la décision 60 sont intermittents sous charge** (défaut 4). La décision elle-même (« ne rien
   allouer quel que soit l'état du compilateur ») n'est pas tenue, et l'auteur le dit.

### Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps/suite.sh` : `find tests -name "*.test.mjs"` (133 fichiers, dont tests/apres-0a/), six tranches, `nice -n 19 node --test --test-reporter=tap`, de 31 à 94 s par tranche, charge 0,3 à 4,2 | **1 136 essais, 1 122 réussis, 14 échecs, 0 sauté, 0 à faire, 0 annulé.** Ce sont les 14 noms de l'auteur (liste plus bas). |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 165 fichiers, syntaxe correcte » |
| J2-43 b, désoptimisations | `nice -n 19 node tools/desopt.mjs --scene contact\|duelMiroir --tics 6000` | contact : 0 ; duelMiroir : 0 désoptimisation après le tic 1 000. |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` | contact : 8 424 octets pour un seuil de 18 732 ; duelMiroir : 1 832 octets pour un seuil de 16 484. 0 ramassage, **tenu**. |
| J2-02 a | `nice -n 19 node tools/percee.mjs --json` | **0 percée sur 20** (force 0, r0 1, kC 0,1, souche 2, paroi 1). Contact entre les tics 190 et 276, toujours en x = 29 ou 30. |
| J2-42 (publication) | `nice -n 19 node tools/puits-seuil.mjs --graines 1-3 --tics 6000` | \|écart[S]\| de 6,9e-11 S au plus, 0 partie au-delà de 0,1 S. 3 graines seulement, pas 20 : le calcul n'a pas changé depuis la contre-épreuve de 0a (b96daae), qui avait rejoué les 20. |
| J2-19 b (R8) | `nice -n 19 node tools/stabilite-structures.mjs --scene jeu\|obstacle --graines 7,8,9` | Troncs, lecture stricte : **0,07** (2/28, jeu) et **0,08** (2/25, obstacle), pour un seuil de 0,2. |
| Biais (décisions 44 et 53) | `nice -n 19 node tools/biais-position.mjs --graines 1-50` | p(ouest) = 0,46 [0,33 ; 0,596]. C'est le chiffre de contre-0a.md sur les mêmes graines : la scène du biais n'a pas changé. |
| Structures identiques (décision 60) | `node contre-corps/empreinte.mjs <copie> 3\|7` à e9f5f99 (avant la décision 60) et à 8eefa77 | Empreinte de la partie et haché des pistes du joueur égaux aux tics 1 000, 2 000 et 3 000, graines 3 et 7. |
| Sauvegarde figée (décision 53) | `git archive 60dcf09` dans le scratchpad, puis `node tools/figer-sauvegarde-j1.mjs <code J1> <journal de cdef3f0^> <sortie>` et `cmp` contre `cdef3f0^:tests/donnees/sauvegarde-j1-eveil.plsm` | **Identique** octet pour octet (170 244 octets, versionEtat 1). L'outil fait ce qu'il dit. |
| Attribution au pavage (décision 53) | `contre-corps/pavage.sh` : blocAxe et nombreBlocsAxe ramenés au pavage parti de x = 0 dans la copie mut, essais rejoués | Cœur repu, coupe de tronc, délié, exploration et J1-04a passent tous **verts**. tresor-croissance et versionEtat 1 restent rouges (défaut 5). |
| Série R2 | `contre-corps/r2.sh` : R2 « une partie neuve… » et les deux essais isthmes et cheminsChanges de la décision 60, 60 fois de suite, avec `npm test` en boucle dans la copie bis | Voir « Série R2 sous charge » plus bas. |

Les 14 échecs, identiques à la liste de l'auteur :
- Dette du J1 (décision 31) :
  - « émergence : la coupe d'une vraie boucle… (5 graines) » ;
  - les deux famines (graines 1 à 5, puis 1 à 20) ;
  - « trésor : à deux nutriments… (graines 1 à 3) ».
- Pavage centré (décision 53), régressions publiées : cœur repu, J1-04a à 3 organismes, coupe de tronc contournée,
  délié de la contre-épreuve, exploration clairsemée.
- Autres causes :
  - restaurerPartie versionEtat 1 (accusFlux) ;
  - tresor-croissance (cause à établir, défaut 5) ;
  - J2-01 c (décision 55) ;
  - décision 45, ligne Éclaireuse ;
  - marques, fait 9 (nom du compte).

### Verdict par critère porté

#### Lot 0a (§ 7.2)

| Critère | Verdict | Constat |
|---|---|---|
| J2-01 a, b, e, f ; souche touchée ; instantané | tenu | Verts. Ma mutation S1 (signe de l'excès, `Nj + R`) en fait échouer 5 : b, c, f, la grille et le suivi J2-02 b. La tenue nulle (M2bis) fait échouer a et c. |
| J2-01 c | **non reproduit** | Rouge : « le bord capillaire a perdu 0 cellules en 10 pouls », pour un seuil de 10. La grille de la décision 55 est au directeur. |
| J2-01 d (refondu, décision 55) | **non reproduit** | Vert, mais **vide**. Sous la mutation M2 (tenue nulle, `R = 0`), il reste vert (1 réussi, 0 échec) : il ne détecte pas une tenue supprimée. L'auteur le mesure aussi : la veine imposée n'est jamais au contact. Défaut 3. |
| J2-02 a | **non reproduit** | 0 percée sur 20 au point du cahier. La grille de 49 points n'est pas rejouée ici. |
| J2-02 b, fonction de relevé | tenu | Les 8 essais « J2-02 b » sont verts ; S1 fait échouer le suivi sur la scène contact. |
| J2-04 | tenu | 4 essais verts dans la suite. |
| J2-05 | **non reproduit en entier** | 6 essais verts. Les deux assertions sans essai de la contre-épreuve d'avant restent sans essai : `grep "rallum\|60 tics avant" tests/poussee.test.mjs` ne trouve rien. Défaut 6. |
| J2-06 (refondu, décision 54) | tenu | rendre.test : 11 sur 11. Les mutations R1 à R5 de l'auteur, rejouées, sont toutes prises : R1 (recyclage 0,75) 6 échecs ; R2 (τM 5) 3 ; R3 (recyclage du tissu 0,65) 2 ; R4 (tauTissu 6) 1 ; R5 (mMort 0,1) 2, dont « sans mort ». Réserve sur l'aperçu : défaut 10. |
| J2-08 a à h | tenu | 9 essais verts. |
| J2-09 | tenu | 7 essais verts. |
| J2-10 a à d | tenu | 11 essais verts. La mutation O de la décision 56 n'est pas rejouée ici ; contre-0a.md l'avait vue prise. |
| J2-11 a, b | tenu | 12 essais verts. |
| J2-13 | tenu, avec un reste | 9 sur 9. L'essai du scalpel est rouge à b05bef2 (la fusion) et vert à d1832c3 : le double compte « sorti » est bien levé. Reste sans essai : J2-13 au tic qui suit une mort par contact (défaut 6). |
| J2-42 | tenu | Publication : 3 graines rejouées, voir plus haut. |
| J2-43 a, b sur les scènes ; f | tenu pour b | desopt 0 et 0 ; allocation tenue. Réserve : défaut 13 (le monde de duelMiroir meurt pendant la mesure). (a) et (f) sont des temps : non vérifiables hors de la fenêtre P12. |
| J2-44 | tenu | trame-j2 et frontiere verts, dont l'essai neuf du point d'appel masqueDescente. |
| Décision 52 (souche par défaut) | tenu | L'essai de duelMiroir est rouge à ad9114d et vert à be9953e. |
| Décision 53 (pavage centré, enregistrements) | tenu en partie | Les cinq régressions viennent bien du pavage (attribution reproduite). Le journal j1-01-g1 passe. La sauvegarde est refaite à l'identique. tresor-croissance n'est pas examiné un par un : défaut 5. |
| Décision 57 (aperçu de Rétracter) | tenu | apercu-retracter.test est rouge à 347d7fe (2 échecs) et vert à 1fc5db4. |
| Décision 58 (masqueDescente) | tenu ; J2-15 non | masque-descente.test est rouge à 3a7182f et vert à 26e6ef0. La lecture de J2-15 qu'elle fixe n'est reprise par aucun essai : défaut 6. |
| Décision 59 (J2-43 b) | tenu | desopt 0 ; allocation tenue. Ma mutation E1 (la sélection n'est pas refaite après restauration) fait tomber l'essai gardien de fcfa854. |

#### Lot 0b (§ 7.3)

| Critère | Verdict | Constat |
|---|---|---|
| J2-04, passe de l'organisme 2 | tenu | Essais verts. |
| J2-14 | tenu | 11 essais verts, dont J2-14 c et d après la levée du double compte (d1832c3). |
| J2-15 (règle) | **non reproduit** | La décision 58 fixe la lecture (différence Pertes + Recyclé avec et sans lampe). Aucun commit depuis 443dd5f ne touche tests/observateur.test.mjs ni observateur.js pour elle (`git log e1299c1..HEAD -- tests/observateur.test.mjs src/logique/observateur.js`). Défaut 6. |
| J2-19 b | tenu | 0,07 et 0,08, pour un seuil de 0,2. |
| J2-20 a, b, c | tenu | Essais verts. |
| J2-43 d | non vérifiable | C'est un coût de passe : un temps, hors de la fenêtre P12. |
| R2 et décision 60 | **non reproduit** | Chaque paire essai puis code est reproduite (voir l'historique). Les structures sont identiques. Mais l'essai isthmes de la décision 60 échoue sous charge à la 2e reprise de ma série, et cheminsChanges une fois à 5c16122. Défaut 4. |
| J2-16, J2-17, J2-18 b, J2-22 (premier passage) | non jugés | Décision 22. |
| J2-18 a, J2-19 a, J2-21, J2-25 (premier passage), options des replis | non rejoués | Fichiers et outils non touchés par les commits jugés, hors des tableaux de la décision 60, dont les structures sont identiques. apercus.test est rouge à d1832c3 et vert à 65208f3 (blocs au pavage centré). |

#### Lot R (§ 7.4)

| Critère | Verdict | Constat |
|---|---|---|
| Décision 44 : toutes les rivales au tic ≡ 2 (mod 10), sur l'état figé | tenu | rivale.test : les deux essais de la décision 44 sont rouges à 346bfac. Celui du tic est vert à 93fbd5d, celui de sansTache à 0ea5be7. Ma mutation O1 (chaque rivale agit aussitôt après sa décision) fait tomber « deciderRivales — échéances, puis toutes les décisions sur l'état figé, puis les actions dans l'ordre des indices ». |
| perf-j2.test refondu (marque de rivale) | tenu | Rouge à 346bfac, vert à 93fbd5d. La mutation de l'auteur (ancienne règle `(2·o) mod 10 === r` dans marquesTic) le fait échouer. |
| J2-10 e, J2-11 (restriction), J2-12 (sauf a sur Premier contact) | tenu | Essais verts (rivale, azur, estimateurs : 46 essais, 0 échec hors mutation). |
| J2-12 g, J2-43 c | non vérifiable | Un temps, dans la fenêtre P12 (contre-r.md). |

#### Lot E (§ 7.5)

| Critère | Verdict | Constat |
|---|---|---|
| J2-27 b, c, d ; J2-28 ; J2-62 b (le calcul) | tenu | alleles-*, expression, pioche et apercus-cartes sont verts. L'essai du champ 30 (décision 47) est rouge à 0ea5be7 et vert à 5967717. |
| J2-29 | **non reproduit** | marques.test, fait 9 : rouge. Le code lit evolution.exploration, l'essai pose evolution.exploratrice. Défaut 7. |
| Décision 62 | tenu | L'essai de l'expression en attente (d30b250) est vert ; la mutation de l'auteur, « finie » retiré de la garde, le fait échouer avec un autre (2 échecs). alleles-detritus.test échoue à b3f437f (export absent) et passe à 39c66ba. La mesure des 20 graines du Charognard n'est pas rejouée. |

### Les essais précèdent-ils le code ?

Chaque essai a été lancé sur son propre commit, puis sur le commit de code qui le suit (copie bis).

| Essai | Code | Sur l'essai | Sur le code |
|---|---|---|---|
| ad9114d (contact, duelMiroir) | be9953e | 1 échec | vert |
| 3a7182f (masque-descente) | 26e6ef0 | 2 échecs | vert |
| 347d7fe (apercu-retracter) | 1fc5db4 | 2 échecs | vert |
| 346bfac (perf-j2, refondu) | 93fbd5d | 1 échec | vert |
| rivale.test, décision 44 (déjà rouge) | 93fbd5d, puis 0ea5be7 | 2 échecs | 1 échec, puis vert |
| apercus-cartes, champ 30 (déjà rouge) | 5967717 | 1 échec à 0ea5be7 | vert |
| b3f437f (alleles-detritus) | 39c66ba | échec du fichier | vert |
| 1aac63b (isthmes, cheminsChanges) | a79825e | 2 échecs | 8 sur 8 |
| 3e07169 (distancesSites, boucles, Empreinte) | b085ac7 | 3 échecs | 11 sur 11 |
| bbc8235 (etatSites) | e1985c1 | 1 échec | 12 sur 12 |
| 6c12416 (couperTroncons) | 32d25eb | 1 échec | 13 sur 13 |
| a2dfa13 (suivre, reconnaitre) | 5c16122 | 2 échecs | 14 sur 15 (cheminsChanges rouge, sous charge : défaut 4) |
| matiere-acte1 (déjà présent) | d1832c3 | 1 échec à b05bef2 | vert |
| apercus.test (déjà présent) | 65208f3 | 1 échec à d1832c3 | vert |

Les commits sans essai à eux ne changent aucun code exécuté :
- ab5cf3b, 47354d4 et d545060 : `git show -U0 <c> -- src` ne montre que des commentaires (un commentaire de fin de ligne
  dans corps.js) ;
- 145ef23 : des outils de mesure seulement (percee --grille, reglage-contact.mjs) ;
- cdef3f0 : des enregistrements, plus l'outil qui les refait.

Dans le commit de fusion b05bef2, seul tests/etat.test.mjs change côté essais (`git show --cc b05bef2 -- tests`) : les
exclusions des deux côtés sont gardées.

### Mutations

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| R1 à R5 (auteur, J2-06 refondu) | parametres.js | rendre.test | prises : 6, 3, 2, 1, 2 échecs |
| M2 (auteur, tenue nulle) | contact.js:167 `R = 0 * r0…` | J2-01 d seul | **non prise** (vert) ; sur tout contact.test : a et c tombent |
| P1 (auteur, ancienne marque de rivale) | tools/perf.mjs | perf-j2 « décision de rivale » | prise |
| X1 (auteur, d30b250, « finie » retiré) | evolution/expression.js:151 | expression.test | prise (2 échecs) |
| **S1, signe** (à moi) : `exces = Nj + R` | contact.js:170 | contact.test | prise : 5 échecs (J2-01 b, c, f, grille, suivi J2-02 b) |
| **O1, ordre** (à moi) : chaque rivale applique son action dès sa décision, avant la décision des suivantes | rivales/rivale.js:558 | rivale, azur, estimateurs | prise : « deciderRivales — échéances, puis toutes les décisions sur l'état figé… » |
| **E1, oubli d'état** (à moi) : la sélection du joueur (déduite des pistes, gardée dans le travail) n'est plus refaite après une restauration | structures/installation.js:60 | trame-structures, jumelle, trame-j2 | prise : l'essai de fcfa854 (« une partie restaurée au milieu d'un pouls publie au premier tic les champs 15 et 4… ») et versionEtat 1 |
| E2 (à moi) : la même chose après une copie dans la jumelle | structures/installation.js:61 | trame-structures, jumelle, trame-j2, apercus-cartes | non prise : seul versionEtat 1, déjà rouge, tombe. Sans effet aujourd'hui, car aucune trame n'est écrite d'une jumelle (défaut 11). |

### Série R2 sous charge (décision 60)

Le script `r2.sh` enchaîne 60 lancements de trois essais de structures-moteur :
- « une partie neuve : la passe alloue au plus 1 Kio… » (R2 du § 0.2) ;
- « … quand aucun compilateur ne compile isthmes » ;
- « … quand aucun compilateur ne compile cheminsChanges ».

Pendant ce temps, `npm test` tourne en boucle dans la copie bis, et la charge reste de 3,3 à 7,1.

Résultats sur 60 reprises :
- **R2 « une partie neuve »** : 60 sur 60, soit deux séries de 30 tenues.
- **cheminsChanges** : 60 sur 60 dans cette série. Il a pourtant échoué une fois, sous charge, dans le fichier entier à
  5c16122.
- **isthmes** : **58 sur 60**. Il échoue aux reprises 2 (charge 6,63) et 36 (charge 6,39), avec la même signature les
  deux fois : « 225 passes sans événement sur 264 allouent encore après la 300e (12256 octets en tout) ».

Cet essai est dans `npm test` : la suite peut donc échouer hors de la dette sans aucun changement de code (défaut 4).

### Lecture du diff (b05bef2..8eefa77, src/ et tools/ : 33 fichiers, +603 −187)

- **Déterminisme.** Ni Date, ni Math.random, ni ordre d'itération neuf.
  - entierEtat (structures/etat.js) lit les mots de 16 bits d'un Float64 selon le boutisme détecté au chargement
    (PETIT_BOUT). Le résultat ne dépend donc pas de la machine, et une valeur hors de 0 à 2^30 − 1 retombe sur la lecture
    directe.
  - signerLiaison calcule la dérive et la signature du cache. tableau ne l'atteint que si nLp > 0 (le `return` sur
    `nt < 2 || nLp === 0` le précède) : aucune valeur restée d'une autre passe n'est lue.
- **État caché.**
  - La sélection du joueur (selLignes, selRang, selN) vit dans `monde.travail`. Elle se déduit des pistes, que seul
    suivi.js écrit, pendant la passe (`grep "P_FINI\] = \|P_LATENT\] = " src/logique`) : la recopier à la passe de
    l'organisme 1 égale l'ancien tri de chaque trame. Elle est refaite après restauration (gardé, E1) et après copie
    (non gardé, E2).
  - decisionRivale (8 entiers par organisme) et `T.choix` sont remplis et lus dans le même tic.
  - Aucun état neuf n'est déclaré dans ce passage.
- **Allocations.**
  - vueEtat crée un Uint16Array seulement quand le tableau d'état change (restauration).
  - masqueDescente : le Float64Array(4N) n'est créé qu'à l'installation, et seulement si le point d'appel n'est pas
    neutre.
  - grandeursRetracter rend un objet neuf, côté page, hors du tic.
  - `publier('sortAnnonce', {…})` passe par le tampon des événements.
- **Essais affaiblis, seuils recalés.**
  - J2-06 : seuils tirés de la décision 54. Les noms changent parce qu'ils portaient les valeurs que la décision corrige ;
    les anciens noms sont cités en commentaire.
  - perf-j2 : refondu par la décision 44, ancien et nouveau cités.
  - J2-01 d : refondu selon la lettre de la décision 55, mais vide (défaut 3).
  - Aucun seuil n'est recalé sur le code.
- **Écarts relevés** : l'aperçu de Rétracter garde la résorption à 1 − e^−3 (défaut 10) ; la doc de grandeursRetracter
  dit « null », le code rend `{ r80: null, r60: null }` (défaut 12).

### Défauts

1. **Bloquant. `npm test` échoue hors de la dette (décision 31, § 8).**
   - Reproduction : `contre-corps/suite.sh` donne 14 échecs, dont 10 hors de la dette :
     - les cinq régressions du pavage centré (décision 53, au directeur) ;
     - versionEtat 1 (accusFlux) ;
     - tresor-croissance ;
     - J2-01 c ;
     - la ligne Éclaireuse de la décision 45 ;
     - le fait 9.
   - Attendu : au plus les quatre essais de la dette, ou un arbitrage écrit pour chacun des autres.
2. **Majeur. Contact : J2-01 c et J2-02 a manqués.**
   - Reproduction : `npm test` (0 cellule pour 10) et `node tools/percee.mjs --json` (0 percée sur 20).
   - Attendu : ces seuils, ou l'arbitrage de la grille (décision 55). La proposition de l'auteur (Appel du corps 1 au
     delà du front, veine tenue jusqu'au front) est à trancher.
3. **Majeur. J2-01 d refondu ne peut pas échouer sur sa règle.**
   - Reproduction : dans contact.js, `let R = 0 * r0 * m[j] …` (tenue nulle), puis `node --test
     --test-name-pattern="J2-01 d" tests/contact.test.mjs` : vert. L'auteur mesure la même limite : la veine imposée
     n'est au contact à aucun pas, sur les graines 1 à 3.
   - Attendu : un essai qui exerce la veine au contact. Proposition de l'auteur, que je reprends : `tenirVeine` à 400,
     et exiger au moins un pas où une cellule de la veine est au contact. L'essai serait alors rouge pour la même cause
     que J2-01 c, jusqu'à l'arbitrage.
4. **Majeur. Essais de la décision 60 intermittents sous charge ; la décision n'est pas tenue à la lettre.**
   - Reproduction 1, série R2 : à la 2e reprise (charge 6,63), « R2 : la passe n'alloue rien après la 300e même quand
     aucun compilateur ne compile isthmes » échoue : « 225 passes sans événement sur 264 allouent encore après la 300e
     (12256 octets en tout) ».
   - Reproduction 2 : structures-moteur entier à 5c16122, sous charge : « … cheminsChanges » rouge.
   - L'auteur dit lui-même qu'environ 1 partie sur 16 garde 16 octets par passe sous un délai de 100 ms.
   - Attendu : 0 échec sous charge, ou l'arbitrage de la proposition de l'auteur (lot-0b.md § 15).
5. **Majeur. tresor-croissance : cause non établie, critère non examiné un par un (décision 53).**
   - Reproduction : copie mut, chaque commit de 0277494 à a355c67 avec le pavage parti de x = 0 imposé (`pavage.sh`,
     boucle sur `git rev-list`).
     - L'essai est vert à 0277494, où le pavage est celui d'avant, en demi-pavages depuis chaque bord.
     - Il est rouge dès c8c7827, au pavage centré comme au pavage parti de x = 0 (« poussées : 0 »).
   - La comparaison de l'auteur au seul pavage parti de x = 0 ne prouve donc pas que la cause soit « ailleurs ». La
     bascule tombe à c8c7827, le changement de pavage. Le critère n'a pas été rejoué tel qu'écrit, comme la décision 53
     le demande.
   - Le rapport final (8eefa77, lot-r.md et lot-e.md § 12) range tresor-croissance et versionEtat 1 sous « pavage
     centré », contre le texte de lot-0a.md (« cause à chercher : pas le pavage » ; accusFlux).
   - Attendu : le critère de tresor-croissance rejoué selon la décision 53, et une seule cause écrite pour chaque échec.
6. **Majeur. Restes non faits.**
   - J2-05 : le puits rallumé sur un cœur repu et l'épingle d'Azur posée 60 tics avant n'ont pas d'essai.
   - J2-13 au tic qui suit une mort par contact : pas d'essai (`grep -rln "mort par contact" tests/` ne rend rien).
   - J2-15 (règle) relu selon la décision 58 : aucun essai.
   - Attendu : faits, ou reportés par écrit.
7. **Majeur. Fait 9 : conflit de nom.**
   - Constat : l'essai de E pose `evolution.exploratrice`, et marques.js lit `evolution.exploration`, déclaré par 0a.
   - Reproduction : `npm test`, « marques : fait 9… ; 0 ne suffit pas ».
   - Attendu : l'arbitrage du nom (la décision 42 b exclut l'alias), puis l'autre côté aligné.
8. **Majeur. Décision 45, ligne Éclaireuse.**
   - Reproduction : `npm test`, branchements, « Éclaireuse : l'allèle change le tic ».
   - Attendu : le branchement des rayons de l'Éclaireuse (croissance.js, transport.js).
9. **Majeur, au directeur. Les cinq régressions publiées du pavage centré.**
   - Ce sont le cœur repu, la coupe de tronc, le délié, l'exploration et J1-04a.
   - Reproduction : `pavage.sh` les rend vertes au pavage parti de x = 0. Elles sont rouges au pavage centré.
   - Attendu : votre arbitrage (proposition de l'auteur dans lot-0a.md).
10. **Mineur. L'aperçu de Rétracter garde l'ancienne résorption.**
    - Constat : apercuRendre (rendre.js:153) compte la part laissée à la résorption à 0,6 × (1 − e^−3) ≈ 57 %
      (`UN_MOINS_E_M3`, rendre.js:27). Rendre lui-même suit 0,6 × (1 − e^−1,8) ≈ 50 % en 3 pouls (tauTissu = 10 s,
      décision 54). rendre.test « aperçu de Rétracter » fige l'ancienne formule.
    - Conséquence : la page montre au joueur un écart « 76 % contre 57 % » au lieu de « 76 % contre 50 % ».
    - Attendu : votre décision. Proposition : l'aperçu tire la résorption de tauTissu, comme la décision 54, et l'essai
      est refondu avec ancien et nouveau cités.
11. **Mineur. La sélection refaite après une copie n'est gardée par aucun essai** (mutation E2). Aucun effet visible
    aujourd'hui. Attendu : un essai le jour où une jumelle publie une trame.
12. **Mineur.** La doc de grandeursRetracter (partie.js) et le titre de son essai disent « null ». Le code et l'essai
    rendent `{ r80: null, r60: null }`.
13. **Mineur, repris de contre-0a.md (défaut 7).** La seconde mesure d'alloc sur duelMiroir porte sur un monde sans
    naissance ni mort (« de 0 à 98 cellules ; mesure 2 : 0 naissances, 0 morts ») : le budget y est tenu sans effort.

### Au directeur

1. **Contact.** Il faut trancher la grille de la décision 55 et la refonte de J2-01 d (défauts 2 et 3).
2. **Pavage.**
   - Les cinq régressions sont à arbitrer (défaut 9).
   - Pour tresor-croissance, je propose de l'examiner comme les cinq autres, selon la décision 53 (défaut 5).
3. **versionEtat 1.** La proposition de l'auteur est de comparer hors d'accusFlux et de lire le tic dans le journal
   réenregistré.
4. **Fait 9.** Un seul nom (défaut 7).
5. **Décision 60.** Il faut statuer sur la lecture à la lettre et sur les essais intermittents (défaut 4).
6. **Aperçu de Rétracter.** Il faut l'aligner sur la décision 54 (défaut 10).
7. **Proposition.** Renvoyer 0a pour les défauts 5, 6 et 8, et 0b pour les défauts 4 et 6 (J2-15). Après vos
   arbitrages 1 à 6, une contre-épreuve courte rejouera la suite, les mutations ci-dessus et la série R2.
