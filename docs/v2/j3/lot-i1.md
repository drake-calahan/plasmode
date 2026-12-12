# Lot I1 du J3 : lecture des champs 36 à 38, bandeau à K ≥ 2, lentille Besoins, feuille du gisement et Retenue (§ 7.1, rang 5)

Tête de départ : 44b23ee (« v2 : contre-épreuve, t6 »). Branche `j3`. Aucun run de CI, aucune poussée vers `essais/**`
ni `batteries/**`. Toutes les durées locales sont **sous charge** (machine partagée, calculs sous `nice -n 19`, au plus 2
processus lourds).

Le lot est fait **en entier, dans l'ordre des critères** du cahier (partie 5 § 8, ligne I1) : J3-85 (champs 36 à 38),
J3-86, J3-87 (Besoins sans le Front commun), J3-88 (feuille du gisement), J3-91 (Retenue). Pour chacun, l'essai est
écrit d'abord, vu en échec, commis seul ; le code suit dans un autre commit.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`)

| Critère | Essai seul (échec vu avant le code) | Code |
|---|---|---|
| J3-85 (36 à 38) | a9598f6 — tests/lecteur-trame-acte2.test.mjs (4 essais) et la clé `j3` de tests/aides/fabrique-trame.mjs ; 2 sur 4 en échec (« VUE.celluleActe2 is not a function ») | 73a5187 — vue-ecran.js : `nutrimentsEnJeu`, `celluleActe2`, `retenueDe` |
| J3-86 | 9ad0e49 — tests/hud-acte2.test.mjs (6 essais) ; 6 sur 6 en échec | d34eb88 — hud.js (bandeau à K ≥ 2, DOM), controle.js (bouton `nutriment`), textes/acte2.js |
| J3-87 (Besoins) | c67cdb8 — tests/lentilles-acte2.test.mjs (5 essais) ; échec au chargement (« does not provide an export named 'CRANS_BESOINS' ») ; f992f6e — données de l'essai corrigées (§ 4, écart 2) | 1229022 — lentilles.js (`couchesActe2`, teintes), controle.js (rotation), ecran-j2.js (dessin), principal.js (`lieu.lentilles`) |
| J3-88 (gisement) | 7b4ed82 — tests/feuilles-acte2.test.mjs (6 essais) ; 6 sur 6 en échec (« gisement 0 : une feuille », « un candidat gisement », …) | f8439e8 — hud.js (`feuilleJ2` 'gisement', puce, style), selection.js (candidat), controle.js (`trouver`, fermeture), ecran-j2.js (aperçus), trame-format.js (`RE_POULS`), textes/acte2.js ; 72fa0db — les boutons de la Retenue ressortis de controle.js (§ 4, écart 1) |
| J3-91 (Retenue) | ebcb4d0 — tests/gestes-acte2.test.mjs (3 essais) ; 1 sur 3 en échec (« [cueillir] accepté » ; les deux autres vérifient des refus et l'Appel au glisser, vrais avant) | 12570e1 — controle.js : [Cueillir], [Récolter], [Piller] |

Puis le commit de ce rapport et des registres (taches.md, budget.md).

### 1.2 J3-85, champs 36 à 38 lus par l'écran

- `tests/aides/fabrique-trame.mjs` reçoit la clé `j3` (`cellulesP`, `tissus`, `retenue`) ; le champ 38 est mis à −1 sur
  ses 32 lignes avant tout (une ligne sans colonie porte −1 partout).
- `vue-ecran.js` : `nutrimentsEnJeu(vue)` (K, lu aux plafonds du champ 11 : le nombre de nutriments dont le premier cœur a
  un plafond > 0, 1 sans cœur) ; `celluleActe2(vue, i, sortie)` → `{ mt, sat, stock, type, attente }` ; `retenueDe(vue,
  rang, sortie)` → `{ rang, numero, cran, plafond, colonie, equilibre, epuisement, prevu }` ou null sans colonie.
- L'essai relit une trame fabriquée à l'égalité binaire, la taille et l'alignement sur 4, et une trame écrite par la
  logique (scène colonie, graine 1, tics 60 et 600) comparée au monde (mt[1], satisfaction, stock, type, attente, et
  chaque ligne de Retenue contre `estColonie`).

### 1.3 J3-86, bandeau de l'acte II

- À K ≥ 2 (`hud.js`, `acte2Dans`) : l'addition devient celle du nutriment choisi (`etat().nutriment`, S au départ), le
  trésor et l'alternance « Cœur repu » / Délié s'effacent, et `b.acte2` porte une puce par autre nutriment (surplus du
  dernier pouls arrondi, ton 'hausse', 'baisse' ou 'neutre'), une jauge par nutriment (trésor sur plafond du premier
  cœur) et les icônes chiffrées (cœurs repus dans le nutriment choisi ; corps déliés du champ 13). À K = 1, `acte2` vaut
  null et le bandeau du J2 reste.
- Places : en paysage, les puces à l'étage 1 après l'addition, les icônes à la place de l'alternance ; en portrait, les
  puces à l'étage 2 de gauche, puis les icônes (`LARGEUR_ICONES` = 72 px). Chaque puce fait 48 × 40 px au moins.
- Toucher une puce : `controle.bouton('nutriment', k)` change l'addition, sans commande ; un k hors du jeu est refusé, et
  le choix revient à S si son nutriment sort du jeu.
- DOM : rôles `nutriments`, `jauges`, `icones` ; aucun texte refait par image (textes gardés par `memoire` et
  `tableEntiers`).
- La place des icônes est une propriété non énumérable de `b.acte2.icones` : l'essai 2 (commis) compare les seuls
  chiffres par `deepEqual`, l'essai 4 (commis) lit la place.

### 1.4 J3-87, lentille Besoins (sans le Front commun)

- `lentilles.js`, `couchesActe2(vue, etat, camera, { besoins, sortie })` : sous la lentille Besoins (index 3) et si le
  lieu l'ouvre, une entrée par cellule du joueur dont la case touche l'écran : `{ i, x, y, l, sat, cran, teinte, stock }`,
  `cran = cranBesoins(CP_SAT)` (satisfaction bornée à [0, 1], arrondie au dixième : 11 crans), `teinte =
  TEINTES_BESOINS[cran]` (du rouge au vert, faites une fois) ; `stockMax`. Objets repris d'un appel à l'autre.
- `ecran-j2.js` dessine une case de la teinte par cellule, et un point pâle dont l'aire suit le stock de P rapporté au
  plus grand stock à l'écran (Choix, § 6).
- `controle.js` : option `besoins` ; la rotation du bouton Lentille va d'aucune à Flux, Solidité (si ouverte), Besoins (si
  ouverte), et saute les lentilles fermées ; le contrôle du J1 garde Flux et aucune.
- `principal.js` : `besoins = J2 && lieu.lentilles.includes('besoins')`, passé au contrôle et à l'écran du J2.
- L'essai relit une trame fabriquée (dix satisfactions, dont −0,3 et 1,7), une vue serrée (cellules hors de l'écran non
  listées), la scène colonie aux tics 60 et 600 (sat = satisfaction en P de la logique, toute cellule du joueur teinte),
  la rotation, et la toile du J2 (une case par cellule, de sa teinte, à sa place ; rien sous Flux ni sans le lieu).

### 1.5 J3-88, feuille du gisement à colonie

- Sélection (`selectionnerJ2`) : un gisement dont la ligne du champ 38 porte une colonie (RE_CRAN ≥ 0) est un candidat
  `{ genre: 'gisement', rang, numero, x, y, distance, rayon }`, le doigt à l'aimant de son disque (rayon du champ 7, une
  demi-cellule au moins), rangé avant les structures (partie 5 § 3.4). `sousLeDoigt` le mesure à son disque.
- Contrôle : `trouver` le relit par son numéro ; la feuille se ferme quand la colonie disparaît de la trame.
- Feuille (`feuilleJ2`, case 'gisement') : Vu « Gisement de P · reste N P », « colonie : N P » ; Pourquoi « Retenue
  <cran> : prévu x,y P par pouls. », l'équilibre N* au rythme prévu (« aucun équilibre » à −1), l'épuisement (« jamais
  lysat » à −1) ; `gisement` (les nombres des champs 7 et 38), `apercu: { cran, prevu, equilibre }` (RE_PREVU et
  RE_EQUILIBRE) ; avec la notion `retenue`, les décisions [Cueillir] [Récolter] [Piller], chacune `{ nom, texte, cran,
  plafond, apercu, tenu }`, l'aperçu étant le plafond du cran (« 2 P par pouls au plus », « 4 P par pouls au plus »,
  « sans plafond »).
- `trame-format.js` : `RE_POULS = [2, 4, −1]`, la table des plafonds par cran pour l'écran (frontière : l'écran ne lit pas
  `retenue.js`) ; l'essai vérifie qu'elle égale `CRANS_POULS` (Infinity ↔ −1).
- Page (`ecran-j2.js`) : chaque bouton de la Retenue porte son aperçu (span `apercu`, 14 px) et `data-tenu` ; le cran tenu
  est cerclé.
- Hauteur : estimée comme aux essais de l'écran du J2 (8 px par signe, ligne de 17 px, feuille de style lue), sur les
  feuilles de la fixture et sur deux cas aux nombres les plus longs : tient dans 200 px en paysage et 344 px en portrait.

### 1.6 J3-91, la Retenue en 2 touchers

- Toucher la source d'un gisement à colonie, puis [Cueillir], [Récolter] ou [Piller] : `controle.bouton` soumet
  `{ type: 'retenue', gisement: GI_NUMERO, cran }` (0, 1, 2 ; égal à `CRANS` de retenue.js), sans fantôme ; la feuille
  reste ouverte et montre le cran tenu à la trame suivante. Refusé sans la notion `retenue`, sans feuille de gisement, ou
  si la colonie a disparu.
- Bout à bout, hors des essais (sonde jetable au scratchpad, non commise) : scène colonie, graine 1, tic 60, gisement 1
  au cran 1 ; toucher la source au contrôle, [Cueillir], `soumettreJoueur` ; deux tics plus tard la trame relit cran 0 et
  plafond 2, aucun refus.

## 2. Mutations (une à la fois, dans le dépôt, rendues ensuite par `git checkout`)

Script jetable au scratchpad (`mutations-i1.py`, non commis) : chaque mutation remplace un motif unique, lance
`nice -n 19 node --test` sur l'essai du critère, puis rend le fichier. 11 sur 11 prises ; `git status` propre ensuite
(hors des documents de ce commit).

| Mutation | Essai | Échecs |
|---|---|---|
| M1 J3-85 : `celluleActe2` lit CP_STOCK pour la satisfaction | tests/lecteur-trame-acte2.test.mjs | 2 (essais 3 et 4) |
| M2 J3-86 : ton du surplus inversé | tests/hud-acte2.test.mjs | 3 (essais 1, 2, 6) |
| M3 J3-86 : nutriment accepté à k = K (borne) | tests/hud-acte2.test.mjs | 1 (essai 5) |
| M4 J3-87 : cran de Besoins par `Math.floor` | tests/lentilles-acte2.test.mjs | 2 (essais 1 et 3) |
| M5 J3-87 : Besoins toujours dans la rotation | tests/lentilles-acte2.test.mjs | 1 (essai 4) |
| M6 J3-88 : aperçu « prévu » lu à RE_EQUILIBRE | tests/feuilles-acte2.test.mjs | 1 (essai 2) |
| M7 J3-88 : boutons de la Retenue sans la notion | tests/feuilles-acte2.test.mjs | 1 (essai 3) |
| M8 J3-88 : tout gisement candidat, colonie ou non | tests/feuilles-acte2.test.mjs | 1 (essai 5) |
| M9 J3-88 : feuille gardée quand la colonie disparaît (oubli d'état) | tests/feuilles-acte2.test.mjs | 1 (essai 5) |
| M10 J3-91 : cran décalé d'un rang | tests/gestes-acte2.test.mjs | 1 (essai 1) |
| M11 J3-91 : Retenue sans la notion | tests/gestes-acte2.test.mjs | 1 (essai 2) |

Mutations proposées à la contre-épreuve : la place des icônes rendue énumérable (essai 2 de hud-acte2) ; les gisements à
colonie rangés après les structures (aucun essai ne la prendrait, § 3) ; la teinte lue hors de l'écran (essai 2 de
lentilles-acte2).

## 3. Non fait

- Le Front commun de la lentille Besoins (champ 39 : barre, part et seuil, ton d'alerte) : lot I4.
- La lentille Traces : lot I2. Les autres feuilles du § 2.3 et les autres commandes de J3-91 : lots I2 à I4.
- La « fraîcheur du P stocké » de la lentille Besoins : aucun champ de la trame ne la porte (§ 6).
- Le cas « + 1 toucher si la loupe s'ouvre » de J3-91 n'est pas rejoué pour la Retenue (la fixture n'ouvre pas la loupe).
- L'ordre « gisement à colonie avant la structure » n'est vérifié par aucun essai (la fixture n'a pas de structure) ; il
  est écrit dans le code (selection.js) et dans ce rapport.
- `docs/v2/j3/criteres.md` et `criteres.json` restent à « a faire » pour J3-85 à J3-91, comme les lots précédents les
  laissent (J3-05, J3-19).

## 4. Écarts

1. **Le geste de la Retenue a d'abord été commis avec le code de J3-88** (f8439e8), avant l'essai de J3-91. Il en a été
   ressorti (72fa0db), l'essai de J3-91 a été commis et vu en échec (ebcb4d0), puis le geste remis (12570e1). Le code
   remis est le même, octet pour octet (copié de f8439e8).
2. **Les données de l'essai de J3-87 ont été corrigées après son commit, avant le code** (f992f6e) : la forme d'origine
   (`SAT[i % SAT.length]`) ne donnait aux dix cellules du joueur que 0,04 à 0,5, et l'essai exigeait les crans 0 et 10 ;
   la correction donne une satisfaction par cellule du joueur et cite l'ancienne forme. Aucune assertion n'est retirée.
3. **L'essai de hauteur de J3-88** passait d'abord à vide (aucune feuille, rien de mesuré) ; il a été rendu exigeant
   (quatre feuilles mesurées) **avant** son commit, et vu en échec ensuite.
4. **`b.acte2.icones.place` non énumérable** : forme choisie pour satisfaire deux essais commis de J3-86 sans les toucher
   (l'un compare `{ repus, delies }` par `deepEqual`, l'autre lit la place).
5. **Pas de lieu Carmin** : la partie réelle de J3-85 et de J3-87 est la scène colonie de partie.js, graine 1 (le cahier
   demande la graine 1 de Carmin ; aucun lieu de l'acte II n'est livré, lot L1).
6. La fonction de texte `apercuCran` de textes/acte2.js (commise avec J3-86, sans essai) est devenue `apercuRetenue` au
   code de J3-88 (un nom déjà pris par textes/acte1.js pour le panneau Pouls).

## 5. Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Suite complète | 1 687 essais, 1 681 passent, 6 échouent : les six de la dette (coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2 ; 11 min 32 s de temps réel, 32 min 54 s de temps processeur | `time nice -n 19 npm test` (tête 12570e1 et ce rapport non commis) |
| Vérificateur | « 6 actes, un épilogue, 23 lieux … 193 fichiers, syntaxe correcte », code 0, 3,8 s | `nice -n 19 npm run verifier` |
| Registre des tâches | `"ok": true`, aucune violation ; attentes : P0-2 et I1-1 (sa contre-épreuve) | `node tools/verif-j3.mjs --taches` |
| Essais neufs du lot | 24 essais (4 + 6 + 5 + 6 + 3), tous verts, 3,0 s ensemble ; seuls : lecteur-trame-acte2 2,4 s, hud-acte2 0,4 s, lentilles-acte2 2,3 s, feuilles-acte2 0,4 s, gestes-acte2 0,1 s | `nice -n 19 node --test tests/<essai>.test.mjs` |
| Essais voisins (HUD, contrôle, écran, lentilles, frontière, lexique, lecteur, format, sélection, portrait, page) | 225 sur 225 | `nice -n 19 node --test tests/hud*.test.mjs tests/controle*.test.mjs tests/ecran*.test.mjs …` |
| Gestes, automate de l'écran du J2, observer | 68 sur 68 | `nice -n 19 node --test tests/gestes*.test.mjs tests/automate-ecran-j2.test.mjs tests/observer*.test.mjs` |
| Mutations | 11 sur 11 prises, 9,5 s | § 2 |
| Bout à bout de la Retenue | cran 1 → 0, plafond 4 → 2 lus à la trame deux tics après [Cueillir] ; aucun refus | sonde jetable `bout.mjs` (scène colonie, graine 1) |
| Heures-cœur | ≈ 0,9 heure-cœur au conteneur (la suite complète, 33 min de temps processeur ; essais ciblés et mutations, quelques minutes) ; 0 au plafond des runs | estimation des durées × processus |

## 6. Au directeur

1. **K lu aux plafonds.** La trame n'a pas de champ K ; `nutrimentsEnJeu` compte les nutriments dont le premier cœur a un
   plafond > 0 (PLAFONDS[1] = [15, 0, 0], PLAFONDS[2] = [120, 60, 0]). Proposition : garder, ou un champ K au champ 13.
2. **Icône « Délié »** : la trame porte les corps déliés (champ 13, `delieN`), pas des cellules déliées. L'icône chiffre
   les corps. Proposition : garder.
3. **Cœurs repus** : comptés dans le nutriment choisi (bit repu_k du champ 11, sur tout cœur). Proposition : garder.
4. **N\* par cran.** Le cahier (§ 2.3) donne à chaque bouton son équilibre (« 2 P et 105 P, 4 P et 80 P, sans plafond et
   aucun »). Le champ 38 ne porte que l'aperçu du cran tenu (RE_PREVU, RE_EQUILIBRE) ; l'écran ne peut pas calculer N\*
   d'un autre cran (K_col et r ne sont pas dans la trame). Les boutons montrent donc le plafond de leur cran, et la
   feuille le P prévu et N\* du cran tenu. Proposition : trois colonnes au champ 38 (N\* par cran, −1 s'il n'existe pas),
   écrites par `apercuRetenue` de la logique ; ou garder la forme livrée.
5. **Fraîcheur du P** : absente de la trame. La lentille montre le stock (CP_STOCK) en point d'aire proportionnelle au
   stock rapporté au plus grand stock à l'écran (**Choix** de dessin ; raison : aucune grandeur de référence n'est écrite
   dans la trame). Proposition : un champ de fraîcheur, ou retirer la fraîcheur du § 2.2.
6. **Le toucher d'une colonie ouvre sa feuille, plus l'Appel.** Les décisions 90 a et 91 a du J2 donnent l'Appel au
   toucher d'un gisement révélé sur le corps quand aucun autre candidat n'est sous le doigt ; le gisement à colonie est
   désormais un candidat (§ 3.4 de la partie 5), donc sa feuille s'ouvre. L'Appel sur une colonie passe par le glisser
   depuis le corps (vérifié par l'essai 3 de J3-91). Au J2, aucune ligne du champ 38 ne porte de colonie : rien ne change
   (les essais du J2 passent). Proposition : garder ; ou un bouton [Appel] sur la feuille du gisement (3 touchers).
7. **Teintes de Besoins** : 11 crans du rouge (à jeun de P) au vert (satisfait), à 0,55 d'opacité (**Choix**).
8. **Nom de la lentille dans les données** : `lieu.lentilles` doit porter `'besoins'` à Carmin (lot L1) ; aucun lieu livré
   ne la porte.
9. **Portrait à K = 3** : les deux puces et les icônes occupent l'étage 2 de gauche ; avec le marqueur de menace du J2, la
   place est serrée (non mesurée ici, aucune capture).
10. **Allocations** : `tests/ecran-allocations.test.mjs` ne passe ni par le bandeau à K ≥ 2 ni par la lentille Besoins ;
    les chemins neufs reprennent leurs objets (essais de reprise), mais aucun relevé d'allocation ne les couvre.
    Proposition : étendre le relevé au lot I6 (portrait, banc).

## 7. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j3/contre-i1.md (911afbd, « renvoyé » : majeur D1, mineurs m1 à m6). Tête de départ des
corrections : 911afbd. Chaque défaut est rejoué d'abord ; l'essai est commis seul, vu en échec (ou, pour une garde d'un
code déjà juste, vu en échec sous la mutation qui survivait), puis le code dans un autre commit. Aucun run de CI, aucune
poussée vers `essais/**` ni `batteries/**`. Durées **sous charge**.

### 7.1 Commits

| Défaut | Essai seul | Code |
|---|---|---|
| D1 (majeur) | a96e124 — tests/hud-acte2.test.mjs, essai 7 ; vu en échec (1 sur 7 : « 369 × 905, K = 2 : icônes {"x":146,"y":40,"l":72,"h":40} ∩ objectif {"x":189,"y":40,"l":180,"h":57} ») ; sa moitié « page » seule échoue de même (« page 369 × 905, K = 2 : icônes … ∩ objectif ») | 5f7609c — hud.js, `acte2Dans` |
| m1, m2 | 0b5cbc9 — tests/feuilles-acte2.test.mjs (gisement à colonie avant la structure), tests/hud-acte2.test.mjs (nutriment remis à S au contrôle) ; gardes d'un code juste, vertes, vues en échec sous C3 et C5 (§ 7.3) | aucun (le code était juste) |
| m6 | b3dc6eb — tests/outils-diagnostic.test.mjs, quatre essais de fumée ; 4 sur 4 en échec (sondes absentes) | f30315d — tools/sondes/retenue-bout.mjs, retenue-suivi.mjs, bandeau-places.mjs, mutations-i1.mjs |

Puis le commit de ce rapport et du registre des tâches (taches.md : ligne I1-1 étendue jusqu'à f30315d ; hash 911afbd de
la contre-épreuve reporté).

### 7.2 Défauts

**D1 (majeur), réel, corrigé ; la place est un Choix au directeur.** Rejoué avant toute correction :
`node scratchpad/contre-i1/chevauche.mjs` et `dom-portrait-j2.mjs` sur j3 (911afbd) rendent les chiffres de la
contre-épreuve (K = 2, 369 × 905 : icônes {x 146, l 72} ∩ objectif = 1 160 px² ; K = 3 : icônes ∩ objectif = 2 880 px²,
puce M ∩ objectif = 200 px² ; paysage : aucun chevauchement). Mon rapport du premier passage (§ 6 point 9, « serré à
K = 3, non mesuré ») le minimisait : la place déborde dès K = 2.

- **Essai** (a96e124) : à K = 2 et 3, en paysage (823 × 707) et en portrait (369 × 905), dans la disposition du J2
  (`disposition(l, h, { j2: true })`, celle que principal.js pose par `ecranJ2.disposer`), aucune puce ni les icônes ne
  coupent une autre place de la disposition (objectif, trésor, menace, addition, boutons, feuille, carnet ; l'alternance
  exceptée, que les icônes remplacent), ni ne se coupent entre elles, et toutes restent dans l'écran ; au modèle
  (`bandeau()`) comme à la page (hud.disposer puis ecranJ2.disposer, `hud.image`, boîtes lues aux styles). L'essai 4,
  qui lit la disposition du J1 (sans menace), est inchangé et reste vert.
- **Pourquoi la forme du cahier ne tient pas** : la partie 5 § 2.1 met au portrait « les puces à l'étage 2 de gauche,
  avant les icônes » ; elle est écrite sans le marqueur de menace du J2 (§ 15 : « la disposition du bandeau à K = 3 n'est
  pas calculée »). Avec lui, l'étage 2 de gauche n'a que 99 px libres (189 − 90) pour une puce et les icônes
  (48 + 8 + 72 = 128 px), et à K = 3 pas même pour deux puces (90 + 48 + 8 + 48 = 194 > 189).
- **Forme livrée (5f7609c ; Choix)** : au portrait de la disposition du J2 (`places.menace` présente), les icônes
  chiffrées prennent la place de l'alternance (90, 40, 90 × 40), comme au paysage où elles la prennent déjà ; les puces
  passent au rang sous le marqueur de menace, de gauche à droite : (0, 80) puis (56, 80), 48 × 40 px chacune. La
  disposition du J1 et le paysage ne changent pas. Raison : les icônes restent à la place qu'avaient « Cœur repu » et
  Délié au J2, dans les deux orientations ; la puce de K = 2 tombe dans le coin du carré du disque, hors du cercle.
- **Mesures** (`node tools/sondes/bandeau-places.mjs`, versée en f30315d ; aire « sur le disque » : pixels dont le
  centre tombe dans le cercle du disque, centre (184,5 ; 264,5), rayon 184,5) :

| Cas, portrait 369 × 905 sauf mention | Chevauchements | Sur le disque |
|---|---|---|
| K = 2 et 3, paysage 823 × 707 (livrée) | aucun | 0 px² |
| K = 2, livrée : icônes à l'alternance, puce en (0, 80) | aucun | 0 px² |
| K = 3, livrée : seconde puce en (56, 80) | aucun | 399 px² |
| K = 3 : seconde puce sous la première, (0, 128) | aucun | 306 px² |
| K = 3 : seconde puce au coin droit sous l'objectif, (321, 97) | aucun | 0 px² |
| K = 2 : puce à l'étage 2 (x 90, la forme du cahier), icônes sous la menace en (0, 80), 64 px | aucun | 0 px² |
| idem, icônes de 72 px | aucun | 2 px² |
| K = 2 : puce sur la place de la menace (quand elle est vide), icônes à l'alternance | puce ∩ menace = 1 920 px² quand la menace est montrée | 0 px² |
| forme de 1adc282, K = 2 | icônes ∩ objectif = 1 160 px² | 0 px² |
| forme de 1adc282, K = 3 | puce 1 ∩ objectif = 200 px² ; icônes ∩ objectif = 2 880 px² | 0 px² |

- **Les icônes dans la place du trésor** (proposée par la contre-épreuve) : estimée sur la feuille de style seulement
  (le document factice des essais n'a pas de moteur de mise en page) : `.jauge { min-width: 44px; padding: 2px 4px;
  border: 1px … }` (hud.js, l. 1386) fait 54 px par jauge ; `.jauges { gap: 6px; margin-right: 6px }` (l. 1385) ;
  `.tresor { padding: 3px 10px }` (l. 1376) laisse 160 px de contenu au portrait (180 − 20). À K = 3, les trois jauges
  prennent 3 × 54 + 2 × 6 + 6 = 180 px, plus que la ligne ; à K = 2, 120 px, et il reste 40 px pour les jetons
  (`.jetons` 8 px, `.jeton` 11 + 4 px, l. 1377 et 1378) : deux jetons tiennent, pas trois. La place du trésor ne tient
  donc pas les icônes au portrait ; elle ne tient pas même les jauges de K = 3 (au directeur, point 3 ci-dessous).
- **Toucher** : la puce de K = 2, en (0, 80, 48 × 40), couvre le coin du carré du monde hors du cercle ; un toucher là
  va à la puce (les boutons du HUD prennent le pointeur). Les essais de touchers du J2 (selection-j2, à K = 1) ne
  passent pas par là ; J3-92 (I6) les rejouera à K = 2.

**m1, réel, corrigé (garde).** Rejoué : la mutation C3 (`C.push(...colonies)` au lieu de l'insertion avant la première
structure, selectionnerJ2) survivait faute de structure dans la fixture. Essai (0b5cbc9, tests/feuilles-acte2.test.mjs,
essai 7) : un Tronc (trame d'Éveil) passe sur la source d'un gisement à colonie ; le candidat gisement vient avant la
structure ; sans colonie, la structure seule. Vert sur le code ; sous C3 : 1 échec sur 41 (« le gisement à colonie avant
la structure : structure, gisement »). Fait dès maintenant plutôt qu'à J3-93 (I6) : la trame d'Éveil le permet sans lieu.

**m2, réel, corrigé (garde).** Rejoué : la mutation C5 (ligne du retour à S ôtée de controle.js) survivait. Essai
(0b5cbc9, tests/hud-acte2.test.mjs, essai 8) : M choisi à K = 3, puis une trame à K = 2 → `controle.etat().nutriment`
vaut 0 ; P choisi à K = 2, une trame à K = 2 → 1, gardé ; une trame à K = 1 → 0 ; aucune commande. Vert sur le code ;
sous C5 : 1 échec sur 31 (« M sorti du jeu : retour à S »).

**m3, réel, au directeur (non corrigé : règle de la logique, lot C2).** Rejoué par la sonde versée
`node tools/sondes/retenue-suivi.mjs` (scène colonie, graine 1, cran de départ 2, 60 tics, puis la commande cran 0 ;
relevé à chaque tic) :

| Tic | Cran | Plafond | Prévu (RE_PREVU) | N* (RE_EQUILIBRE) | Épuisement |
|---|---|---|---|---|---|
| 59 (avant) | 2 | −1 | 5,548 | −1 | 61 |
| 60 à 118 | 0 | 2 | 5,548 | −1 | 61 |
| 119 | 0 | 2 | 2,000 | 104,72 | −1 |

Pendant 59 tics (5,9 s), la feuille écrit l'aperçu du cran d'avant sous le cran neuf. Le seuil de J3-88 (« les aperçus
égalent RE_PREVU et RE_EQUILIBRE ») est tenu : l'écart vient de la cadence de `calculerApercusRetenue` (fin de pouls,
lot C2), que l'écran ne peut pas changer sans lire autre chose que la trame (J3-113). Deux voies : (a) la logique
recalcule l'aperçu de la ligne au tic de la commande `retenue` (règle de C2 changée : décision) ; (b) une colonne de
plus au champ 38, le cran pour lequel l'aperçu est écrit, et la feuille dit « au dernier pouls » tant qu'il diffère du
cran tenu. **Proposition : (a)**, un calcul par commande, la feuille juste dès la trame suivante.

**m4, réel, inscrit (non faisable avant la livraison d'un lieu).** La partie réelle de J3-85 et de J3-87 est la scène
colonie (écart 5 du § 4) : aucun lieu de l'acte II n'est livré (lot L1). À rejouer sur la graine 1 de Carmin à sa
livraison (L3) ou au lot I6, avec J3-93.

**m5, réel, gardé au directeur (§ 6 point 4).** La trame ne porte que l'aperçu du cran tenu ; `retenue-bout.mjs` le
montre : après [Piller] depuis Cueillir, la trame relit plafond −1 mais prévu 2,000 et N* 104,72 (ceux du cran d'avant,
m3). La proposition reste : trois colonnes au champ 38 (N* par cran, −1 s'il n'existe pas), écrites par `apercuRetenue`
de la logique ; elle lèverait aussi m3.

**m6, réel, corrigé.** Les sondes dont ce rapport cite les chiffres sont versées sous tools/sondes/ (f30315d), chacune
avec un essai de fumée (tests/outils-diagnostic.test.mjs, b3dc6eb) : `retenue-bout.mjs` (§ 1.6 et § 5 : la Retenue bout
à bout), `retenue-suivi.mjs` (m3), `bandeau-places.mjs` (D1), `mutations-i1.mjs` (les mutations du § 2, plus C3, C5 et
D1, sur une copie jetable ; `--verifier` compte les motifs sans rien changer ; le dépôt lui-même est refusé, code 2).

### 7.3 Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Essais du lot, après corrections | hud-acte2 8 sur 8 ; feuilles-acte2 7 sur 7 ; fumée des quatre sondes 4 sur 4 (4,7 s) | `nice -n 19 node --test tests/hud-acte2.test.mjs …` |
| Essais voisins (HUD, contrôle, écran, sélection, touchers, page, portrait, lentilles, lecteur, frontière, allocations de l'écran, trésor de l'acte II) | 282 sur 282, après 5f7609c | `nice -n 19 node --test tests/{hud,portrait,ecran,controle,selection,…}*.test.mjs` |
| Mutations C3 et C5 (dans le dépôt, rendues par git checkout) | C3 : 1 échec sur 41 ; C5 : 1 échec sur 31 | § 7.2 |
| Mutations du lot (copie jetable de f30315d, `git worktree add --detach`, retirée ensuite) | 14 sur 14 prises (M1 à M11 comme au § 2 ; C3 : feuilles-acte2 essai 7 ; C5 : hud-acte2 essai 8 ; D1, forme de 1adc282 : hud-acte2 essai 7) ; 11,9 s réel ; copie propre ensuite | `nice -n 19 node tools/sondes/mutations-i1.mjs <copie>` |
| Retenue bout à bout | 9 cas sur 9 tenus (crans de départ 0, 1, 2 × [Cueillir] [Récolter] [Piller]) : feuille gisement/1, une commande, cran et plafond du bouton relus au tic 61 ; le relevé du § 5 (cran 1 → 0, plafond 4 → 2) retrouvé | `node tools/sondes/retenue-bout.mjs` |
| Places du bandeau | tableau de D1 | `node tools/sondes/bandeau-places.mjs` |
| Suite complète, vérificateur, registre | § 7.5 | |

### 7.4 Au directeur (en plus du § 6)

1. **Place du bandeau à K ≥ 2 au portrait du J2** (D1) : la forme livrée (icônes à l'alternance, puces sous la menace)
   est un Choix qui s'écarte de la lettre du § 2.1 de la partie 5 (puces à l'étage 2). Proposition : la garder à K = 2 ;
   pour K = 3 (aucun lieu du J3), choisir à I6 (J3-93, portrait-acte2) entre la seconde puce à droite de la première
   (399 px² sur le bord du disque) et au coin droit sous l'objectif (0 px², mais séparée). Mesures au tableau de D1.
2. **m3 et m5** : aperçu recalculé à la commande (voie a), et N* par cran au champ 38 ; ensemble, ils rendent juste
   chaque bouton de la feuille du gisement dès la trame qui suit la commande.
3. **Trésor au portrait à K = 3** : par la feuille de style, les trois jauges (180 px) dépassent la ligne du trésor
   (160 px) ; à K = 2, il reste la place de deux jetons. Non mesuré sur une page réelle (aucune capture) : à vérifier au
   banc (captures de J3-105) ou à I6.
4. **Dette de départ au « premier lot d'interface du J3 »** : le § 0.1 du cahier (mise à jour du 11/12, qui l'emporte)
   et docs/v2/j3/dette.md § 3 donnent au lot I1 l'écran de l'aide des gestes (93 a, échéance ≤ fin du J3) et les mineurs
   d'écran de 93 (c) (carte en grand pas opaque, rangée des cartes à la souris, essai des planches qui lit l'image,
   essais de chargerChiffresPioche et fantomeCarte, « 80 S » coupé et « % » au portrait, vignettes en planche A, croix
   de la planche B, source des 2 735 s ; échéance I1). Ni le premier passage de I1 (§ 3 ne les nomme pas), ni la
   contre-épreuve, ni ces corrections ne les ont faits. À rattacher à une tâche (I1-2, ou un autre lot d'interface) et
   à redater à dette.md par décision.

### 7.5 Suite complète, vérificateur, registre (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Suite complète (tête f30315d, registre et ce rapport non commis) | 1 694 essais (1 687 + 7 neufs : D1, m1, m2, quatre fumées), 1 688 passent, 6 échouent : les six de la dette (350 et 351 coupe de tronc contournée et vraie boucle, 449 exploration clairsemée, 451 et 452 les deux famines du tiers lointain, 1602 « trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2 ; 0 sauté, 0 todo, 0 annulé ; 11 min 24 s réel, 32 min 33 s processeur | `time nice -n 19 npm test` |
| Vérificateur | « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 193 fichiers, syntaxe correcte » ; code 0 | `nice -n 19 npm run verifier` |
| Registre des tâches | `"ok": true`, aucune violation ; attentes : P0-2, et I1-1 (sa seconde contre-épreuve) | `node tools/verif-j3.mjs --taches` |
| Heures-cœur | ≈ 0,6 heure-cœur au conteneur (la suite, 33 min de processeur ; essais ciblés, sondes et mutations, quelques minutes) ; 0 au plafond des runs | estimation des durées × processus |
