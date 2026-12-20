# Seconde contre-épreuve de la tâche L11-1b (lot L11, étape 1, seconde moitié)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-1b (cahier du J4, § 8 règle 3), après les
corrections de la tâche à la suite de la première contre-épreuve (docs/v2/j4/contre-l11-1b.md, commit 929a589, **non
tenu**) ; une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante (décision 70 f du J3). Copie propre :
`git worktree add --detach /tmp/contre-l11-1b-b 68d5bd9` (tête de `j4` à l'ouverture, vérifiée par `git ls-remote origin
j4` : `68d5bd97…  refs/heads/j4`) ; l'essai d'abord et les mutations dans une deuxième copie (`/tmp/contre-l11-1b-b-mut`,
à e6428d2 puis à 68d5bd9, rendue propre après chaque mutation par `git checkout src`, `git status --short` vide) ; les
deux retirées à la fin. Tous les temps sont pris **sous charge** (4 cœurs partagés avec la file de `j3` ; charge d'une
minute relevée de 3,9 à 5,5 par `uptime`), sous `nice -n 19`, au plus deux processus lourds à la fois. Cadence de la
décision 53 : au conteneur, les seuls essais touchés et nommés ; la suite complète lue dans la CI de la poussée (§ 4).

**Verdict : non tenu (renvoyé au directeur, non à l'auteur).** Chaque correction faite est reproduite : D1 par la voie
« à défaut » de la première contre-épreuve (`tacheCachee` sortie de sol.js dans charger-actes34.js, `tache()` réduite à
une ligne d'appel ; sol.js passe de `21 6` à `8 5` lignes depuis bb85fb5), m1 et m2 par deux essais neufs qui prennent X4
et X5, m4 au registre. L'essai précède le code (à e6428d2 : 10 essais, 9 passent, 1 échoue, l'export absent) ; une
mutation de chaque correction fait échouer son essai ; la sonde rend **12 prises sur 12, code 0**. Le refus de m3 est
justifié (il ne se rattrape pas sans pousser en force sur `j4`). Reste **le majeur D1, réduit** : sol.js et trame.js
gardent des lignes hors de la liste fermée du § 3.5.1 (et de la règle 8), que le § 3.8.2 et J4-02 rendent nécessaires
(je l'ai vérifié, § 3) ; aucune décision venue après le § 0.5 ne les accepte (le § 0.6 ne porte que 52 et 53, et 52 (a)
ne nomme que les fichiers de L11-1a). Il n'y a plus de code à reprendre côté auteur ; une décision du directeur, sur le
modèle de 52 (a), suffit (proposition au § 6). S'y ajoutent un mineur neuf (n1 : X4 et X5 hors de la sonde) et m3, réel
et non rattrapable.

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| e6428d2 | tests/j4-noir.test.mjs seul (+53) | essai d'abord. Rejoué à ce commit : `nice -n 19 node --test tests/j4-noir.test.mjs` donne `# tests 10`, `# pass 9`, `# fail 1` : `not ok 8 - J4-02 (b) : tacheCachee (charger-actes34.js) dit « pas de tache » …` (l'export n'existe pas encore). Les deux autres essais neufs (centre sur une borne, relevesActes34 aux actes I et II) passent à ce commit : ce sont des essais de non-régression sur un code déjà juste, qui mordent sous mutation (§ 2) |
| ce2b708 | src/logique/lieux/charger-actes34.js (+15), src/logique/sol.js (+5 −17), tools/sondes/mutations-l11-1b.mjs (+7 −4) | le code ; aucun fichier de tests/ |
| e8ca23b, 68d5bd9 | docs/v2/j4/ seuls | rapport (§ 8 de lot-l11-1b.md) et ligne du registre |

Les quatre messages finissent par les deux lignes d'attribution demandées (comptées : 2 sur 2 dans chacun).
`charger-actes34.js` n'importe rien (`grep -n "^import"` vide) : l'import neuf de sol.js n'ouvre aucun cycle de modules.

## 2. Défaut par défaut

| Défaut (première contre-épreuve) | Reproduction rejouée | Correction | Mutation de la correction | Verdict |
|---|---|---|---|---|
| **D1** (majeur) : sol.js et trame.js touchés au-delà du § 3.5.1 sans décision | `git diff --numstat bb85fb5 611e044 -- src/logique/sol.js src/logique/trame.js` : `21 6` et `1 0` (le constat de la première contre-épreuve). À ce2b708 : `8 5` et `1 0` ; `git diff --numstat ce2b708 68d5bd9 -- src` vide | voie « à défaut » : `dansZoneCachee` et la condition du Noir partent dans `tacheCachee(monde, x, y)` de charger-actes34.js (fichier neuf du J4) ; `tache()` n'en garde qu'une ligne d'appel, la ligne `const f = G[numero], r = …` de bb85fb5 est rendue telle quelle ; défaut du rayon et commentaire en une ligne chacun ; sonde : M24 et M25 visent `tacheCachee` (formes d'avant citées) | à moi, à 68d5bd9 : la ligne d'appel ôtée de `tache()` : 4 échecs sur 25 (j4-noir et j4-mineraux) : `not ok 20 - J4-02 (b) : au Noir …`, `not ok 21 - … dans zonesCachees …`, `not ok 24 - … centre … sur une borne …`, `not ok 25 - … acte I ou II …` ; M24 et M25 prises par la sonde (§ 4) | **correction tenue** (ce que la première contre-épreuve attendait « à défaut » est fait) ; **reste ouvert** le résidu au-delà des « deux lectures » (§ 3), sans décision |
| **m1** (mineur) : bornes des zones cachées non éprouvées (X4 survit) | X4 (`x > z.x0 && x < z.x1 && y > z.y0 && y < z.y1`) dans `dansZoneCachee` de sol.js à e6428d2 : avec l'essai neuf, `not ok 24 - J4-02 (b) : un gisement dont le centre est sur une borne …` (2 échecs sur 25, le second étant l'essai de l'export absent, attendu à ce commit) | deux essais : le gisement 4, de centre (10, 52), sur une borne de deux zones et à une cellule du bord de deux autres (graines 1 à 3) ; `tacheCachee` éprouvée aux quatre coins et une cellule au-delà | X4 dans `tacheCachee` à 68d5bd9 : 2 échecs sur 25, `not ok 23 - … tacheCachee …` et `not ok 24 - … centre … sur une borne …`. Le centre (10, 52) du gisement 4 relu au chargement d'Éveil (graine 1 : `52,52 \| 68,52 \| 72,30 \| 10,52 \| 30,74`) : le commentaire de l'essai dit vrai | **tenu** ; la règle « bornes comprises » reste la lecture A2, au directeur |
| **m2** (mineur) : la ligne neuve de `relevesActes34` non éprouvée (X5 survit) | X5 (la ligne `if (d.vue !== undefined \|\| (Array.isArray(d.zonesCachees) && d.zonesCachees.length > 0)) return true;` ôtée, l. 32) à e6428d2 : `not ok 25 - J4-02 : un lieu de l'acte I ou II qui donne vue …`, message `acte 1, vue 6` | essai qui fixe la conduite codée : Éveil (`zonesCachees: []`) ne relève pas du chargeur du J4 ; aux actes I et II, `vue: 6` ou une zone y relèvent (vue 13 refusée, rectangle renversé refusé, rayon 30, tache vide ; graines 1 à 3) | X5 à 68d5bd9 : 1 échec sur 25, `not ok 25 - …`, `acte 1, vue 6` | **tenu** ; la portée de `vue` (actes III et IV seuls, ou non) reste au directeur (P3 de l'auteur) |
| **m3** (mineur) : l'oracle de tests/lignes.test.mjs refondu après le code (8fa35fd) | `git log --oneline` : 8fa35fd vient après 9e72a90 et 0e7d58b, sur `j4` poussée | refusé : remettre la refonte dans 60e51e1 demande de réécrire 60e51e1..611e044, donc un push forcé sur `j4`, que les règles de travail interdisent ; proposition P4 au directeur (EXCEPTIONS_TACHES_J4, précédent 139 f du J3) | — | **reste ouvert, refus justifié** : défaut réel, non rattrapable ; `EXCEPTIONS_TACHES_J4` est vide (`tools/verif-j4.mjs` l. 71) et `--taches` ne le relève pas (`"ok": true`) ; l'inscription demande une décision |
| **m4** (mineur) : colonne « Dernier commit » de la ligne L11-1b fausse | ligne 53 de docs/v2/j4/taches.md à 68d5bd9 : « ce2b708 (premier passage : … registre ff20307, rapport 611e044 ; corrections après contre-épreuve : essai e6428d2, code ce2b708 … ; forme d'avant de cette colonne, m4 : … ) » | colonne refaite, forme d'avant citée | `node tools/verif-j4.mjs --taches` à 68d5bd9 : `"ok": true`, `"violations": []`, une attente (L11-1b, la contre-épreuve « non tenu ») | **tenu** |

## 3. Le résidu de D1, mesuré

`git diff bb85fb5 68d5bd9 -- src/logique/sol.js src/logique/trame.js`, relu ligne à ligne :

- sol.js : les deux lectures permises par le § 3.5.1 (`R = monde.rayonRevelation` dans `revelerDial` et `relacherR`,
  avec les deux conditions qui lisent `R` au lieu de `RAYON_REVELATION`) ; **au-delà** : l'import de `tacheCachee`, la ligne
  de défaut `if (monde.rayonRevelation === undefined) monde.rayonRevelation = RAYON_REVELATION;` dans
  `installerRevelation`, la ligne d'appel `if (tacheCachee(monde, f.x, f.y)) { … return sortie; }` dans `tache()` (une
  ligne d'appel, ce que la règle 8 permet), et une ligne du commentaire de `revelerAutour` ;
- trame.js : `if (sortieTache.rayon === 0) continue;` (hors de la liste du § 3.5.1 ; ce n'est pas une ligne d'appel).

Ces lignes sont-elles réductibles ? J'ai essayé, dans la copie à 68d5bd9, de verser le défaut dans les deux lectures
(`R = monde.rayonRevelation ?? RAYON_REVELATION`, ligne de défaut ôtée ; sol.js serait à `7 5`) : `nice -n 19 node --test
tests/j4-noir.test.mjs tests/penombre.test.mjs tests/j4-trame.test.mjs` donne 1 échec sur 20, `not ok 1 - J4-02 (a) :
vue 6 … sans vue, 60 et 65`, parce que l'essai exige `monde.rayonRevelation === RAYON_REVELATION` sans `vue` (l. 53 de
tests/j4-noir.test.mjs). La ligne de défaut est donc exigée par l'essai tel qu'écrit ; la ligne de trame.js est exigée
par « la trame n'a aucune ligne de tache » (J4-02 b ; M26 prise par la sonde). Le cahier se contredit : le § 3.8.2 dit
« C'est la seule retouche de sol.js » pour les lectures, puis veut « 12 par défaut » et « `tache()` rend vide ».
L'auteur l'a écrit et l'a porté au directeur avec une proposition (lot-l11-1b.md § 8.4, P1), ce qui est la bonne voie
(§ 6.2 de la partie 1) ; mais tant qu'aucune décision ne l'accepte, le défaut reste.

Fusion d'essai de `j3` : `git fetch origin j3` (j3 à 92f3e0c, plus récente que la 36f924a de l'auteur), puis `git
merge-tree --write-tree --name-only 68d5bd9 FETCH_HEAD` : deux conflits, src/logique/organes/sites-organe.js et
tests/outils-diagnostic.test.mjs, les deux mêmes qu'à 929a589 ; trame.js se fusionne seule (« Auto-merging
src/logique/trame.js ») ; aucun conflit dans sol.js, trame.js ni charger-actes34.js.

## 4. Sonde, essais, outils et CI

| Point | Commande | Constat |
|---|---|---|
| Sonde des mutations | `nice -n 19 node tools/sondes/mutations-l11-1b.mjs /tmp/contre-l11-1b-b-mut` (lancée depuis la copie propre, copie mutée à 68d5bd9) | code 0 ; M18 à M29 toutes prises, 1 échec sur 1 chacune ; M24 (`if (monde.sansTaches === 1) return true;` ôtée) et M25 (`const Z = undefined;`) visent `tacheCachee` et sont prises par « J4-02 (b) : au Noir » et « J4-02 (b) : dans zonesCachees » ; 21,5 s sous charge |
| Mes mutations | voir § 2 : X4 et X5 à e6428d2 et à 68d5bd9 ; la ligne d'appel ôtée de `tache()` ; le défaut versé dans les lectures (§ 3) | toutes prises |
| Essais touchés et nommés | `nice -n 19 node --test --test-concurrency=2` sur j4-noir, j4-mineraux, j4-trame, j4-pilotage, j4-plages, frontiere, penombre, sol, trame, trame-j2, trame-j3, trame-acte2-i2, trame-format, lecteur-trame, lecteur-trame-acte2, donnees-lieux, lieu, estimateurs | `# tests 167`, `# pass 167`, `# fail 0` ; 31 s sous charge (charge d'une minute 3,9). J4-72 (a) passe |
| `npm run verifier` | `nice -n 19 npm run verifier` | « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 237 fichiers, syntaxe correcte » |
| Registre | `node tools/verif-j4.mjs --taches` | à 68d5bd9 : `"ok": true`, aucune violation, une attente (L11-1b). Après ma ligne : voir § 7 |
| CI de e8ca23b (celle que cite l'auteur) | `gh api repos/drake-calahan/plasmode/actions/runs/50558698604/jobs` puis `actions/jobs/156004006429/logs` | `# tests 2590`, `# pass 2584`, `# fail 6` ; `not ok` 526, 527, 646, 648, 649 et 2395, les six de la dette nommée ; aucun R2 ; les chiffres de l'auteur, au chiffre près |
| CI de 68d5bd9 | voir § 5 | |
| Run `pull_request` de e8ca23b | run 50558702513, job 156004018130 : `git checkout … refs/remotes/pull/5/merge`, `HEAD is now at fa3a1891 Merge e8ca23baf9… into 61ab479f…` | `# tests 2590`, `# pass 2583`, `# fail 7` : les six de la dette et `not ok 1086 - J4-72 (a)`, violation `"regle": "fusion"`, `"commit": "fa3a189"`, le commit de fusion fabriqué par GitHub. C'est le P3 de la première contre-épreuve, toujours vrai (demande de fusion 5, `j4` → `v2`, ouverte) ; le run à lire est celui de `push` |

## 5. Suite complète en CI (68d5bd9)

Run « Vérification » de la poussée de 68d5bd9, événement `push` : run 50560802158, job 156010686571, de 00:42:45 à
01:11:21 UTC (28 min 36 s). Lu par `gh api repos/drake-calahan/plasmode/actions/runs/50560802158/jobs` puis `gh api
repos/drake-calahan/plasmode/actions/jobs/156010686571/logs` ; le journal dit `git log -1 --format=%H` →
`68d5bd97b96cd90956719c23b0709c5923d7d381`. `# tests 2590`, `# pass 2584`, `# fail 6`, `# cancelled 0`, `# skipped 0`,
`# todo 0` ; les six `not ok` sont 526 et 527 (coupe de tronc contournée, vraie boucle), 646 (exploration clairsemée),
648 et 649 (les deux famines du tiers lointain), 2395 (« trésor : à deux nutriments … base de non-régression prise à
05807ab »), soit les six de la dette nommée ; aucun intermittent R2 ; J4-72 (a) passe. La conclusion « failure » vient
d'eux seuls. Le run `pull_request` du même commit (50560806572, job 156010701214, sur le commit de fusion 3dfb142 fait
par GitHub) donne `# tests 2590`, `# pass 2583`, `# fail 7` : les mêmes six et J4-72 (a) sur `"regle": "fusion"`,
`"commit": "3dfb142"`, comme au § 4.

## 6. Défauts qui restent, et propositions

**D1, le résidu (majeur, au directeur).** Voir § 3. Proposition (celle de l'auteur, que je reprends, mesures à l'appui) :
une décision sur le modèle de 52 (a) qui accepte, dans sol.js, l'import de `tacheCachee`, la ligne de défaut du rayon
(exigée par J4-02 a tel qu'écrit), la ligne d'appel de `tache()` et la ligne de commentaire ; dans trame.js, la ligne
`if (sortieTache.rayon === 0) continue;` ; et qui récrit le § 3.5.1 : « sol.js : deux lectures, le défaut du rayon et un
appel de `tacheCachee` ; trame.js : une ligne ». Elles sont minimales (essai de réduction au § 3) et la fusion d'essai de
`j3` à 92f3e0c n'y montre aucun conflit. Une fois la décision prise, la tâche tient pour ce qu'elle porte.

**m3 (mineur, au directeur).** Refus justifié ; P4 de l'auteur (inscrire 8fa35fd à `EXCEPTIONS_TACHES_J4` sous « essai
refondu après le code », décision à nommer, précédent 139 f du J3).

**n1 (mineur, neuf) : X4 et X5 ne sont pas dans la sonde.** L'en-tête de tests/j4-noir.test.mjs nomme désormais X4 et X5
(l. 14 à 16) juste après la phrase « Mutations qui doivent faire échouer ces essais (tools/sondes/mutations-l11-1b.mjs) » ;
l'en-tête de la sonde dit couvrir « les mutations nommées dans les en-têtes des essais écrits à cette tâche » ; la sonde
a été retouchée par la même correction (M24, M25), mais ne porte ni X4 ni X5 (`grep -c "X4\|X5"
tools/sondes/mutations-l11-1b.mjs` : 0 ; sa sortie : M18 à M29 seules). Je les ai rejouées à la main (§ 2) : elles sont
prises aujourd'hui, mais rien ne le revérifie. Attendu : M30 (bornes exclues de `tacheCachee`) et M31 (la ligne de
`relevesActes34` ôtée) dans la sonde, essai d'abord par sa fumée, à la tâche suivante du lot L11 qui touche la sonde.

**Au directeur, encore ouvert de la tâche** (P2, P3, P5 de l'auteur) : les lectures A1 à A3 (vue donne « pas de tache »,
zones en rectangles bornes comprises, vue de 1 à 12) ; la portée de `vue` et de `zonesCachees` aux actes I et II (m2 fixe
la conduite codée) ; les points 4 à 7 de L11-1b (Œil, pioche de l'acte III, objectif 20, état porté type), non faits,
avec la proposition A5 (tâche 1c pour l'Œil, 1d pour le reste).

## 7. Ma ligne au registre

Inscrite à docs/v2/j4/taches.md, après celle de la première contre-épreuve. Après le commit « v2 : seconde
contre-épreuve, l11-1b » : `node tools/verif-j4.mjs --taches` rend `"ok": true`, `"violations": []`, et une attente,
L11-1b, avec les deux contre-épreuves « non tenu » (la mienne et celle de 929a589) ; `nice -n 19 node --test
--test-name-pattern='J4-72' tests/j4-pilotage.test.mjs` donne `# tests 8`, `# pass 8`, `# fail 0`. Les deux copies de
travail sont retirées (`git worktree remove`).

La mémoire de l'utilisateur n'a été ni lue ni utilisée.
