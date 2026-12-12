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
