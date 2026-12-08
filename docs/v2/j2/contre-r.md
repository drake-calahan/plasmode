# Contre-épreuve du lot R « rivales et Azur » (jalon 2, cahier § 7.1 et § 7.4)

Agent : **contre-epreuves** (P13, § 0.3 ; décision 40). Je n'ai codé aucun des lots 0a, 0b, R, E.

Copie propre : `git worktree add --detach /tmp/contre-j2-r cfd72a5` (tête de j2-rivales, base 1b9b754), et une seconde
copie jetable à part pour l'historique et les mutations. Rien n'a été modifié dans le dépôt du lot hors ce fichier.
Toutes les durées sont mesurées sur la machine cloud partagée, **sous charge** (charge de 4 à 11 sur 4 cœurs pendant la
contre-épreuve, d'autres processus node à 100 %) : elles n'ont pas valeur de verdict (§ 8, P12).

## Verdict : **renvoyé**

Trois critères portés ne sont pas reproduits (J2-12 e avec les structures, J2-12 f pour la coupe étrangère, J2-12 g), et
trois défauts majeurs restent (D1 à D3). Le reste du lot tient : la règle d'Azur, les estimateurs, U et le départage, la
restriction des cibles, le sort d'un cœur à merci, la chauffe, la symétrie à b = 0, npm test et npm run verifier.

## 1. Verdict par critère

| Critère | Verdict | Ce que j'ai exécuté et constaté |
|---|---|---|
| J2-12 a, scène reference, souche 2, graines 1 à 20, 6 000 tics | **tenu** | `nice -n 19 node tools/azur.mjs --graines 1-20 --T 6000` : `ticsBoucleTotal 0, naissancesDeuxArcs 0, tenu true` (14 s). Mon contrôle indépendant (script à part, anneau relu dans l'état d'avant le tic, étiquettes de corps d'avant le tic, composantes 8-connexes d'après le tic) : 0 naissance à deux arcs, 0 naissance touchant deux corps, 0 fusion de fragments sur les 20 graines. Réserve : D4 (anneaux fermés par deux naissances du même tic, non vus comme Boucle). |
| J2-12 a, essai (graine 1, 600 tics) et b | **tenu** | azur.test.mjs vert (7/7). Mutation de l'auteur (naissanceAzur toujours vraie) : 4 essais échouent. Ma mutation « deux corps ignorés » (`&& !touchePlusieursCorps(...)` retiré) : l'essai des deux corps échoue. |
| J2-12 c (pouls 60 tics, décision au tic ≡ 2o) | **tenu** | essais verts ; la boucle de regles.js décide l'organisme o au tic ≡ 2o (lu dans le diff). |
| J2-12 d (U à la main, agit si et seulement si max U > 0, départage) | **tenu** | Mon script : trois états dessinés (Azur 3 × 3, un gisement à d_r = 8, 4 et 12 cellules) ; U calculé à la main par la formule du § 3.10.8 = U du code à 0 près (38,266667 ; −9,580952 ; 12,4). Agit quand max U > 0. Ma mutation d'ordre (départage par genre inversé) fait échouer l'essai du départage. |
| J2-12 e (une cellule cachée ne change aucune décision) | **non reproduit** | Vrai sans les structures (essai de l'auteur, sa mutation mord ; mon script : 30 décisions égales après un bloc caché de 900 cellules, une rangée cachée et un cœur caché ajoutés). **Faux avec les structures** : voir D1. |
| J2-12 f (télégraphe 60 tics, revalidé, refus publié) | **non reproduit** | Tenu pour la Morsure, la Poussée et le sort (essais verts, refus « mordre », « pousser », « traiter » code 14 publiés). La coupe étrangère n'a aucun essai propre (l'auteur le dit) : seule la chauffe la joue. Critère partiel. |
| J2-12 g / J2-43 c (une décision ≤ 1 ms) | **non reproduit** | `nice -n 19 node tools/perf.mjs --rivale` : moyenne 1,0615 ms, médiane 0,9979, p99 1,8556, pire 9,06, 750 décisions, charge 4,24, sous charge. Au-dessus du seuil ; hors fenêtre P12, la mesure n'a pas valeur de verdict. Le joueur a 1 876 cellules, pas 2 000 (§ 7.4) : écart d'installation signalé par l'auteur. |
| J2-11 (restriction des cibles à H ≤ −5) | **tenu** | Essai vert (Morsure). Mon script : à H = −4 les 8 plus proches du cœur, à H = −5, −6, −10 les 4 plus proches (y 28 à 31). Coupe étrangère, sur la scène de perf : 19 candidates à H = 0, 3 à H = −5, les plus proches du cœur (réserve D8). |
| J2-10 e (sort d'un cœur à merci) | **tenu** | Trois cas verts (dévore 40 ≥ 12, épargne 3 < 24, merci levée avant tEffet : refus code 14), sortAnnonce et télégraphe de genre 7 à tic + 60. Réserve D5 : une mutation du terme g_R n'est vue par aucun cas. |
| Tâche 5 : chauffe sans toucher la partie | **tenu** | Essai vert (les 6 genres demandés joués). Mon script : partie de référence (graine 7, joueur du prototype, 2 000 tics) avec puis sans `prechaufferRivales`, deux processus : même empreinte 3039639363, 192 cellules ; genres chauffés 4, 5, 3, 6, 8, 2, 7. |
| Tâche 6 : symétrie à b = 0 ; diagnostic à b = 0,15 | **tenu** | Essais verts. `nice -n 19 node tools/symetrie.mjs --b 0.15 --T 600` : premier écart discret au tic 48, flottant au tic 1, au tic 600 : 144 cellules, écart 0,937, 77 contre 76 (les valeurs du rapport). `--b 0 --sans-bruit --tolerance 1e-12 --T 50` : premier écart discret au tic 5 (la décision au tic ≡ 2o, question 2 de l'auteur au directeur). |
| Tâche 0 : cause du biais de position | **non reproduit** | Voir D3 : la mesure ne montre pas que le pavage de blocDe soit la cause du biais de 0,69. |
| npm test : seuls les 4 échecs de la dette | **tenu** | `nice -n 19 npm test` sur cfd72a5 : 763 essais, 759 réussis, 4 échecs, 0 sauté, 0 annulé, 0 todo ; les 4 échecs sont exactement les noms de la décision 31 (essais 143, 202, 203, 732). L'essai d'allocation de l'écran (96 / 256 octets) passe. |
| npm run verifier | **tenu** | « vérification : 146 fichiers, syntaxe correcte ». |

## 2. Historique : chaque test avant son code

Pour chaque paire, j'ai lancé le fichier d'essai sur le commit d'essai puis sur le commit de code (`node --test
tests/<f>.test.mjs`, copie jetable) :

| Tâche | Essai | Sur l'essai | Code | Sur le code |
|---|---|---|---|---|
| 1 | 64cc145 | 1 échec (import) | 709b1ae | 7/7 |
| 2 | d6ce68e | 1 échec (import) | 64fa339 | 10/10 |
| 3 | 976cd94 | 1 échec (import) | 3dd21de | 10/10 |
| 4 | 5977cb2 | 1 échec (import) | ce25e0c | 13/13 |
| 5 | 09f2097 | 1 échec (import) | 776bfdb | 14/14 |
| 6 | 79d96e1 | 15/16 (« un tic … rend l'état miroir ; les deux rivales décident » échoue) | ff985ee | 16/16 |

L'ordre tient. Écarts : l'essai « la décision de l'organisme 1 est l'image de celle de l'organisme 2 » passait déjà sur
79d96e1 (D6) ; deux essais ont été modifiés dans des commits de code (D7) ; l'auteur dit avoir écrit le code du sort avec la
tâche 3 puis l'en avoir retiré par un amendement avant de commettre l'essai de la tâche 4 : l'historique visible est dans
l'ordre, la pratique n'est pas celle du § 8. 3a94d05 (correction de l'allocation) n'a pas d'essai neuf : l'essai qu'il
répare existait.

## 3. Mutations

Aucun test du J1 n'a été refondé par R (le diff n'ajoute que trois fichiers d'essai neufs) : pas de preuve de refonte à
refaire. Les deux mutations de l'auteur et les miennes, chacune sur la copie jetable, le fichier restauré ensuite :

| # | Mutation | Essais lancés | Résultat |
|---|---|---|---|
| A (auteur) | `naissanceAzur` rend toujours vrai | azur | **4 échecs** |
| B (auteur) | d_r bloquée par toutes les cellules étrangères, cachées comprises | rivale | **1 échec** (J2-12 e) |
| 1 (signe) | économie du cran : `Math.max(0, -delta)` → `Math.max(0, delta)` | estimateurs, rivale | **1 échec** (cran) |
| 2 (ordre) | départage : `c.genre < d.genre` → `c.genre > d.genre` (choisirCandidat) | rivale | **1 échec** (départage) |
| 3 (oubli d'état déclaré) | `rivale: false, prise: 0` ôtés de `etatOrganismeJ2` (corps.js) | azur, estimateurs, rivale, etat, jumelle, sauvegarde, trame-j2 (90 essais) | **0 échec : survit** (D2) |
| 4 (signe) | sort : `+ w[3] * sortie[1]` → `- w[3] * sortie[1]` | rivale | **0 échec : survit** (D5) |
| 5 (oubli) | `&& !touchePlusieursCorps(...)` ôté | azur | **1 échec** |

## 4. Lecture du diff

Lu ligne à ligne : corps.js, regles.js, rivales/azur.js, donnees.js, estimateurs.js, rivale.js, les trois essais,
tools/perf.mjs (--rivale), tools/azur.mjs, tools/symetrie.mjs, tools/biais-position.mjs.
- Déterminisme : aucun Date ni Math.random dans src/logique ; ordres fixés, départages par indice ; la chauffe ne change
  pas la partie (§ 1). État caché : le cache de d_r (`monde.travail.estim`, clé organisme et tic) est hors de l'état
  déclaré, recalculé à chaque décision (D10) ; `POIDS`, `faite`, `JOUES` sont des états de module sans effet sur la partie.
- Allocations : D9.
- Tests affaiblis, seuils recalés : aucun seuil recalé (le seuil de J2-12 g n'a pas bougé) ; une assertion relâchée (D7).
- Lecture des cellules cachées : la recherche de d_r et les gains lisent `revele[r]` ; **la coupe étrangère lit les
  structures complètes du joueur** (D1).

## 5. Défauts

### D1 — majeur — J2-12 e faux avec les structures : la coupe étrangère lit les cellules cachées du joueur
- Fichier : src/logique/rivales/rivale.js, `candidatsRivale`, bloc « coupe étrangère » : `lireStructures(monde,
  monde.organismes[q], S)` donne les Ponts reconnus sur **tout** le squelette du joueur, cachées comprises ; seule la
  cellule de coupe est filtrée par `revele`. Les bouts de la corde (`c[0]`, `c[P.nCellules - 1]`) peuvent aussi être cachés.
  L'essai de J2-12 e tourne avec `structures: false` : la coupe n'y est jamais candidate.
- Reproduction : la scène de `tools/perf.mjs --rivale` (même code), construite deux fois ; la seconde sans **une** cellule
  du tronc du joueur, (40, 82), cachée à Azur (`A.revele[82·L + 40] === 0`, 17 cellules au-dessus d'elle) ; 40 passes de
  structures ; `deciderRivale` au tic 404. Sans la mutation : décision `6,46,93,1,464,42,93,0` ; avec : `6,54,93,1,464,50,93,0`
  (même U 299,64 : le départage change de cible parce qu'un Pont caché a disparu). Avec la cellule (101, 82) ôtée : la
  décision est égale mais les coupes candidates passent de 19 à 18.
- Attendu : « changer une cellule cachée à Azur ne change aucune de ses décisions » (J2-12 e). Les Ponts que la rivale voit
  doivent être reconnus sur ce qu'elle voit (ou la règle « Pont visible » être précisée par le directeur), et l'essai de
  J2-12 e doit tourner aussi avec les structures et une coupe candidate.

### D2 — majeur — l'état déclaré par R n'est gardé par aucun essai
- Mutation 3 ci-dessus : ôter `rivale: false, prise: 0` de `etatOrganismeJ2` (corps.js) laisse les 90 essais de azur,
  estimateurs, rivale, etat, jumelle, sauvegarde et trame-j2 verts. Chaque essai pose `etatJ2.prise` et `etatJ2.rivale`
  à la main ; sans la déclaration, `prise` vaut undefined, g_R devient NaN, et la rivale ne choisirait plus jamais une
  Morsure ni une coupe (U NaN), sans qu'un essai le voie. De même, aucun essai ne lit les champs `x1, y1, acte` des lignes
  de télégraphe déclarées.
- Reproduction : `sed -i '277s/ rivale: false, prise: 0,//' src/logique/corps.js` puis `node --test tests/azur.test.mjs
  tests/estimateurs.test.mjs tests/rivale.test.mjs tests/etat.test.mjs tests/jumelle.test.mjs tests/sauvegarde.test.mjs
  tests/trame-j2.test.mjs` : 90/90.
- Attendu (§ 8, « tout état neuf déclaré ») : un essai qui vérifie la valeur de chargement de chaque champ neuf (rivale,
  prise, x1, y1, acte) et son passage par instantané, restaurer et empreinte, et une décision jouée sans poser prise à la main.

### D3 — majeur — tâche 0 : la cause du biais de position n'est pas démontrée
- Le rapport désigne le pavage de `blocDe` (pointes.js, lignes 40 à 43). L'asymétrie du pavage est réelle (L = 120,
  t = 16, lu dans le code). Mais la scène employée (clone de duelMiroir) ne reproduit pas le biais de la décision 38 :
  j'ai rejoué `nice -n 19 node tools/biais-position.mjs --b 0` sur les graines 1 à 200 (en trois tranches) : pOuest = 0,52 ;
  0,52 ; 0,653, soit **114/200 = 0,57, Wilson [0,50 ; 0,64]** (valeur de l'auteur retrouvée). Avec le pavage symétrique du
  rapport appliqué sur la copie jetable : 0,54 ; 0,507 ; 0,533, soit **105/200 = 0,525 [0,46 ; 0,59]**. L'écart entre
  0,57 et 0,525 n'est pas significatif à n = 200, et la base est déjà dans |p − 0,5| ≤ 0,08. La bissection « au tic 440,
  l'exploratrice élue en (29, 65) » a été faite sur une copie hors dépôt et ne se rejoue pas depuis le dépôt.
- Attendu (décision 38) : soit la cause montrée sur une scène où le biais de 0,69 se reproduit, soit « cause non trouvée »,
  publiée, et le directeur tranche avant les mesures d'Azur. Proposition : publier tel quel au directeur comme une piste
  (pavage asymétrique, effet non significatif sur ce clone), pas comme la cause.

### D4 — mineur — la règle d'Azur est jugée sur l'état d'avant le tic : deux naissances du même tic ferment un anneau
- croissance.js appelle `naissancePermise` à la phase des demandes, sur l'état d'avant le tic. Deux cellules nées au même
  tic, chacune à un seul arc, peuvent fermer un anneau. Graine 1 : au tic 106, (53, 40) et (54, 39) naissent ensemble et
  ferment l'anneau (53, 40), (55, 40), (54, 39), (54, 41) autour de la case libre (54, 40). Sur les graines 1 à 20 (6 000
  tics) : 22 apparitions de trou (case non Azur 4-connexe coupée du bord), dans 18 graines ; le détecteur ne les reconnaît
  pas comme Boucle, donc J2-12 a tient tel qu'écrit. Une brèche de deux cases comblée par deux naissances du même tic
  fermerait une vraie Boucle.
- Proposition au directeur : juger la règle d'Azur au moment où chaque naissance est appliquée (dans l'ordre fixé des
  naissances), ou refuser deux naissances voisines du même tic qui joignent deux arcs.

### D5 — mineur — J2-10 e : le terme g_R du sort n'est décisif dans aucun cas d'essai
- Mutation 4 (`- w[3] * sortie[1]`) : 16/16 essais de rivale verts. Le troisième cas (prise 10) dévore de toute façon
  (40 − 8 ≥ 12). Attendu : un cas où la prise fait basculer le sort (par exemple g_V petit, prise grande : épargne sans elle,
  dévore avec elle).

### D6 — mineur — un essai de la tâche 6 n'a pas été vu échouer
- Sur 79d96e1, « symétrie — à un état miroir, la décision de l'organisme 1 est l'image de celle de l'organisme 2 » passe
  déjà (15/16 ; seul l'autre échoue). Le rapport dit les deux vus échouer.

### D7 — mineur — deux essais modifiés dans des commits de code
- 3dd21de relâche une assertion de « la Morsure revalidée à tEffet part » (toutes les Morsures → celle d'effet à 64) : le
  test d'origine échouait contre le code (essai rejoué : 1 échec sur 10). La raison (une seconde Morsure posée au même tic)
  est donnée et l'essentiel reste vérifié, mais l'assertion est plus faible. 3dd21de renforce aussi l'essai de J2-12 e, et
  ce25e0c change l'état fabriqué du sort (cellules révélées). Le § 8 veut ces changements dans un commit d'essai, vus échouer.

### D8 — mineur — restriction des cibles de coupe : 3 au lieu de 4
- Scène de perf, H = −5 : 3 coupes candidates. Les 4 Ponts les plus proches du cœur sont gardés avant le filtre
  d'acceptabilité, et l'un d'eux est refusé ensuite. « Les cibles … se restreignent aux 4 plus proches » se lit plutôt
  « les 4 plus proches des cibles valides ». Question au directeur.

### D9 — mineur — allocations dans le tic hors des événements
- rivale.js : `executer(monde, { type: 'appeler', … })`, `{ type: 'rendre', … }`, `{ type: 'regler', … }` et les objets de
  commande de `echeances` sont créés à chaque décision ; `lireStructures` refait des vues subarray (l'auteur le dit). Le § 8
  interdit tout objet créé par tic hors des événements. Non mesuré par tools/alloc.mjs ici (aucune scène d'alloc n'a de
  rivale) ; à mesurer au lot L (J2-43 b).

### D10 — mineur — états de travail et options mortes
- estimateurs.js : `estimer` ne recalcule d_r que si l'organisme ou le tic a changé ; un appel après une modification du
  monde au même tic (l'expert de L) lit un d_r périmé.
- regles.js : `structures.chauffe !== false` ne peut jamais être faux : `installerStructures` refuse l'option `chauffe`
  (« le paramètre « chauffe » doit être un nombre », essayé).

## 6. Au directeur

- J2-12 e : préciser « Pont visible du joueur » (reconnu sur ce que la rivale voit, ou sur le squelette entier) ; D1 est
  un défaut si c'est la première lecture.
- Tâche 0 : D3 ; la décision 38 demande alors que la piste soit publiée sans être prise pour la cause.
- D4 (anneaux fermés par deux naissances du même tic) et D8 (3 au lieu de 4) : propositions ci-dessus.
- Les points 1 à 11 de l'auteur (§ 9 de lot-r.md) restent ouverts ; je les ai vérifiés là où une commande le permettait
  (décision au tic ≡ 2o : écart au tic 5 à b = 0, reproduit ; taches floues non miroir : l'essai les ôte, lu).
- J2-12 g et J2-12 f dépendent de la fenêtre P12 et du palier 2 de 0a : à rejouer quand ils existent.

## 7. Commandes exécutées

- `git -C /home/user/plasmode-j2r worktree add --detach /tmp/contre-j2-r cfd72a5…` ; copie jetable pour l'historique.
- `nice -n 19 npm test` (359 s, sous charge) ; `npm run verifier`.
- `node --test tests/{azur,estimateurs,rivale}.test.mjs` sur 64cc145, 709b1ae, d6ce68e, 64fa339, 976cd94, 3dd21de,
  5977cb2, ce25e0c, 09f2097, 776bfdb, 79d96e1, ff985ee ; l'essai d'origine de 976cd94 rejoué contre 3dd21de.
- Mutations : `sed -i` sur la copie jetable, puis les essais nommés au § 3, puis `git checkout --` du fichier.
- `nice -n 19 node tools/azur.mjs --graines 1-20 --T 6000` ; `nice -n 19 node tools/perf.mjs --rivale` ;
  `nice -n 19 node tools/symetrie.mjs --b 0.15 --T 600` et `--b 0 --sans-bruit --tolerance 1e-12 --T 50` ;
  `nice -n 19 node tools/biais-position.mjs --b 0 --graines 1-50 | 51-125 | 126-200`, sur la copie propre et sur la copie
  jetable au pavage symétrique.
- Scripts à moi (bloc-notes, hors dépôt) : contrôle indépendant de J2-12 a et b (arcs, corps, fusions, trous) ; U à la main
  sur trois états, J2-12 e sans structures, restriction à H = −4, −5, −6, −10 ; chauffe avec et sans (empreinte) ; J2-12 e
  avec les structures sur la scène de perf (D1) ; restriction des coupes à H = −5.
