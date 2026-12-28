# Lot P « peau » — rapport

Branche j2-peau, partie de 1b9b754 (lot 0a, tâche 1). Cahier : SPEC du J2, § 7.8 ; critères J2-61, J2-63b, J2-70 à J2-79.
Toutes les mesures de la peau sont faites au banc du PC (Chrome sans fenêtre, carte graphique de bureau, `tools/banc.ps1`),
un essai à la fois, verrou du banc posé ; le profil téléphone y est simulé (fenêtre 839 × 802, densité 2,6, toile 823 × 707).
Les temps sont **sous charge** : la machine du banc n'est pas réservée. Les tests tournent au conteneur sous `nice -n 19`.
Fourchettes : min à max sur 5 tirages des agents (`&tirage=0..4`), lues par `node tools/banc/peau-fourchettes.mjs <mode> <profil>
shots/<fichiers>.json`. « base » : la même mesure sur 1b9b754, avant tout changement (fichiers `p0-*`).

## 1. Ce qui est fait

1. **Mesures d'abord** (tâche 1). Passe complète sur 1b9b754 aux trois profils et aux deux instants (`p0-crit`, `p0-dent`,
   `p0-front`, `p0-kymo`, `p0-halo`). Outils écrits avec leur essai sur données fabriquées (`tests/peau-mesures.test.mjs`, vu
   en échec, 9ce6890, puis b1ea26e) : fourchettes et proximité du seuil, jugement de la pointe à 1,5, 2 et 3 s, C6 avec le repli
   du plus long tronçon d'au moins deux fois la largeur, Pearson, densité d'agents par cellule. `tools/banc/peau-fourchettes.mjs`
   (modes crit, dent, front) lit 5 tirages et rend le verdict au seuil du cahier.
2. **Dette datée** (tâche 2). Genou des tons sur les veines fortes (J2-71 : test d'abord 88dc02a et 13cd5a4, code 58e1f66 et
   0262631, réglages 6f3eb09) ; pointe (J2-76 : `jeune` 40, `eclatFront` 1,5, `dureeFront` 6 s, 6f3eb09) ; halo 0,8 cellule
   (J2-73, b4bfdc4) ; élargissement des troncs essayé à 1,4 puis rendu à 1,6 (c454c7d) ; C6 mesuré avec le repli dans la page
   (73a0b4b). `&regler=` dans dentelle-court et peau-criteres pour essayer un réglage sans commit (58e1f66, 2dbd6c1).
3. **Peau par souche** (tâche 3, J2-61b). Test d'abord (`tests/peau-souches.test.mjs`, 723b465, vu en échec ; corrigé avant le
   code en 94cb27c), puis le code (9b99e7c) : l'adaptateur passe le numéro de l'organisme et, par organisme, la souche, la période
   et la phase du champ 23 ; le pilote en tire la texture `forme` (R organisme, G souche, étendus de deux cellules), un battement
   et une systole par organisme, la palette (or, bleu d'Azur) et les stries fines d'Azur ; page `v2.html?partie=…`.
4. **Budget du pilote** (tâche 4, J2-63b). `tools/banc/peau-souches.mjs` (4e30c75) relève ce que lit et écrit le pilote par
   souche et la part du pilote par tic (`__v2.mesurer`), sur le disque de 2 000 cellules et sur la scène contact.
5. **Corrélation** (tâche 5, J2-61a). `tools/banc/correlation.mjs` (4de615d).
6. **Captures** (tâche 6). 16 captures nommées dans `docs/v2/j2/captures/`, la v1 à droite (sauf pointe et contact).
7. docs/v2/peau.md (section « Lot P du jalon 2 », texture `forme`), ce rapport.

## 2. Fichiers et API

Nouveaux : `src/v2/partie-peau.js`, `src/v2/peau-mesures.js`, `tools/banc/peau-fourchettes.mjs`, `tools/banc/peau-souches.mjs`,
`tools/banc/correlation.mjs`, `tests/peau-mesures.test.mjs`, `tests/peau-souches.test.mjs`, `tests/peau-tons.test.mjs`,
`docs/v2/j2/captures/peau-*.png`, ce rapport. Changés : `src/peau/adaptateur.js`, `src/v2/peau.js`, `src/sim.js`,
`src/render.js`, `src/v2/demo.js`, `tests/adaptateur.test.mjs`, `tools/banc/dentelle-court.mjs`, `tools/banc/peau-criteres.mjs`,
`tools/banc/peau-front.mjs`, `tools/banc/peau-mesures.mjs`, `docs/v2/peau.md`.

- `src/peau/adaptateur.js` : `corps.alive[i]` = numéro de l'organisme (1 à 4 ; 0 mort) ; `corps.souche[o]`, `corps.periode[o]`,
  `corps.phase[o]` (o = 0..4) lus dans le champ 23 de la trame.
- `src/v2/peau.js` : `REGLAGES_PEAU.stries = { azur: 1, pas: 0.6, angle: 22.5, force: 0.35 }`, `tonGenou 0.55`, `tonPente 0.25`,
  `tonVeine [0.1, 0.25]`, `jeune 40`, `eclatFront 1.5`, `dureeFront 6`, `halo 0.8`. Nombres du pas nouveaux (Float32Array(4)) :
  `P.battements`, `P.systoles`, `P.souches`, `P.stries`, `P.strie`, `P.tons`. Texture `forme` (RGBA8) : R organisme, G souche.
- `src/sim.js` : envoie `forme` ; `src/render.js` : uniformes `uForme`, `uSystoles`, `uSouches`, `uStries`, `uStrie`, `uTons`,
  palette d'Azur et stries dans COMPOSE_PEAU_FS.
- `src/v2/partie-peau.js` : `sourceDePartie(nom, q)` → la source d'une partie (`disque`, `contact`, `reference`) ;
  `creerScenarioPartie(source, graine)` → un scénario de la page (avance la logique, rend le corps adapté, vue des souches mise
  en cache par tampon).
- `src/v2/peau-mesures.js` : `fourchette(valeurs)` → {min, max, n} ; `fourchettes(tirages)` ; `presDuSeuil(f, seuil, sens)` ;
  `jugerFront(poussees)` → {allumee, garde, tenu} ; `rapportChapelet({prof, pos, carrefours, largeur, fenetreMin, cellules})` →
  {rapport, repli} ; `pearson(x, y)` ; `densiteParCellule(A, B, n, {W, H, cell, versLogique})`.
- `v2.html` : `&partie=disque|contact|reference`, `&graine=n`, `&regler=cle:valeur,…` (clés pointées ; listes `a:b`).

## 3. Tests

Vus en échec avant le code, commis avant lui : `tests/peau-mesures.test.mjs` (9ce6890), `tests/peau-souches.test.mjs` et
`tests/adaptateur.test.mjs` refondé (723b465 ; la correction du test, 94cb27c, est commise avant le code 9b99e7c),
`tests/peau-tons.test.mjs` (88dc02a, puis son extension tonVeine 13cd5a4). Aucun test retiré, sauté ni affaibli ; l'ancien essai
de l'adaptateur posait « vivant = 1 » pour tout organisme, ce que le cahier retire (tâche 3) : il attend désormais le numéro.

`nice -n 19 npm test` sur 1cb9748 (le code de ce rapport ; le commit qui suit n'ajoute que des documents) : **739 tests, 735
passent, 4 échouent**, exactement la dette du J1 (§ 0.8, décision 31) : n° 136 « coupe d'une vraie boucle … (5 graines) »,
n° 195 « famine … (graines 1 à 5) », n° 196 « famine … (graines 1 à 20) », n° 708 « trésor : à deux nutriments … 05807ab
(graines 1 à 3) ». `npm run verifier` : 145 fichiers, syntaxe correcte.

## 4. Critères et mesures

Commande type (PowerShell, au banc) : `powershell -File tools\banc.ps1 -Script tools\banc\<script>.mjs -Page v2.html -Requete
"<requête>" -Largeur 839 -Hauteur 802` ; téléphone `mute&touch&dpr=2.6&toile=823x707&tirage=k` ; ordinateur
`mute&toile=1264x625&tirage=k` (fenêtre 1280 × 720) ; cran bas `…&f=0`. Fourchettes lues par peau-fourchettes.mjs.

| critère | mesure finale (5 tirages) | seuil | base 1b9b754 | verdict |
|---|---|---|---|---|
| J2-61a corrélation | r : graine 1 −0,26 / 0,18 / 0,08 ; graine 2 0,11 / 0,09 / 0,16 ; graine 3 −0,05 / 0,20 / 0,14 (60/180/360 s), `correlation.mjs`, `partie=reference&graine=g` | ≥ 0,8 | outil nouveau | **manqué** |
| J2-61b souche (Node) | tests peau-souches verts ; banc : souche [0,1,2], période 60/60, phase du champ 23, stries [0, 0,35] ; capture contact or et bleu strié | voir § 7.8 | « vivant = 1 » | tenu sous Node et sur la scène contact ; Premier contact **reste à faire** (après L) |
| J2-63b pilote, disque ≈ 2 000 cellules | 0,871 ; 0,901 ; 0,909 ; 0,909 ; 0,911 ms par tic (1 985 à 2 056 cellules), `peau-souches.mjs`, `partie=disque` | ≤ 1 ms | | **tenu** (sous charge), marge 9 % |
| J2-63b pilote, contact | 0,087 ; 0,097 ms (127 cellules) | ≤ 1 ms | | tenu ; Premier contact lui-même après L |
| J2-70 C2 téléphone | part des trous tout 0,016–0,041 (≥ 0,043) ; taille 42–132 px (172–388) ; parois 6,7–11,3 (6,9–15,5) ; luminance 0,615–0,668 (≥ 0,608) ; très clairs 0,153–0,296 (≥ 0,190) ; tronc franc : parois 17–25, trous 0–0,006 | voir J2-70 | part 0,015–0,035, taille 21–195, très clairs 0,245–0,472 | **manqué** |
| J2-70 C2 ordinateur | part 0,009–0,036 (≥ 0,013) ; taille 26–106 (99–223) ; parois 2–4,7 (1,3–3), troncs 19–23 ; luminance 0,611–0,647 ; très clairs 0,160–0,280 (≥ 0,175) | | | **manqué** |
| J2-70 C2 cran bas | part 0,015–0,042 ; taille 39–219 ; parois 8–12,7 (tenu sur « tout ») ; luminance 0,601–0,662 ; très clairs 0,135–0,283 | | | **manqué** |
| J2-71 très clairs (image, troncs, tronc franc) | téléphone ≤ 0,348 ; ordinateur ≤ 0,380 ; cran bas ≤ 0,353 (pire classe) | ≤ 0,429 (ord. 0,395) | téléphone jusqu'à 0,741 ; ord. 0,792 ; cran bas 0,685 | **tenu** (chiffres) ; verdict visuel au contradicteur |
| J2-71 C1 gros plans et cran bas | C1 cran bas 0,314–0,349 ; gros plans × 4 non mesurés par C1 | ≤ 0,37 | | en partie |
| J2-72 C3 | à 577 s, tissu / veines : téléphone 0,952–0,985 / 0,980–0,992 ; ord. 0,954–0,975 / 0,983–0,988 ; cran bas 0,970–0,981 / 0,976–0,987 ; à 300 s, tissu 1 partout, veines 0,971–0,991 | ≥ 0,99 | téléphone 577 s 0,981–0,995 / 0,991–0,997 | **manqué** (et recul à 577 s) |
| J2-73 C4 matière | téléphone 0,0001–0,0002 ; cran bas 0,0002–0,0007 (part des pixels de matière) | 0 | 0–0,0002 ; 0,0002–0,0006 | **manqué** |
| J2-73 halo | 0 pixel au-delà de 1,5 cellule, distance max ≤ 0,99 cellule (`peau-halo.mjs`, téléphone) | 0 | jusqu'à 16 px, 1,79 cellule | **tenu** |
| J2-74 C5 | téléphone 300 s 1,10–1,32, 577 s 1,51–1,69 ; ord. 1,21–1,26 / 1,47–1,55 ; cran bas 1,04–1,21 / 1,44–1,66 | ≥ 1,5 / ≥ 1,6 | téléphone 1,20–1,34 / 1,91–2,24 ; ord. 1,32–1,44 / 1,47–1,89 ; cran bas 1,14–1,31 / 1,74–1,98 | **manqué** (et recul à 577 s) |
| J2-75 C6 | pire ≤ 1,425 (tél.), ≤ 1,211 (ord.), ≤ 1,562 (cran bas) ; troncs mesurés 2 (300 s) et 3 (577 s) sur 5, repli compris | ≤ 1,6, 5 sur 5 | 2 et 3 sur 5 | **manqué** (troncs non mesurés) |
| J2-76 C7 | 4 poussées (331, 336, 357, 374 s) × 5 tirages : 20 sur 20 allumées à 1 s ; garde à 1,5/2/3 s ≥ 0,86 sauf 374-4 : 0,98 / 0,96 / 0,77 | 80 % ; ≥ 0,8 | garde 0,33–0,40 à 3 s | **manqué de peu** (1 sur 60 mesures) |
| J2-77 C8 | 300 s : accord, 8,6 à 13,7 unités/s ; 577 s : −0,35, 0, 0 (3 passages) | ≥ 2 | idem | **manqué** à 577 s |
| J2-78 agents hors des cellules vivantes | 0,51–0,54 (300 s), 0,39–0,40 (577 s), trois profils | ≤ 0,2 ou preuve sur 5 tirages | mêmes valeurs | **manqué** ; preuve sur 5 tirages non faite |
| J2-79 C1 | téléphone 0,333–0,345 ; ord. 0,327–0,345 ; cran bas 0,314–0,349 | ≤ 0,37 | 0,319–0,348 | tenu |
| J2-79 C9 | capture `peau-J2-71-telephone-577-grain.png` (verdict au contradicteur) | | | à juger |
| J2-79 C10 | téléphone 0,160 ms de peau par image (v1 0,277 : 0,58) ; ordinateur 0,671 (v1 1,257 : 0,53) ; `peau-cout.mjs`, v1 sur v1.html | ≤ 1,3 × v1 | | tenu (sous charge) |
| J2-79 C11 | npm test : seule la dette du J1 ; verifier passe | | | tenu |
| J2-79 C12 | 409/409, 705/705, 957/957 vivantes à 300, 420, 577 s, toutes les mortes ; trois passages (`peau-ondes.mjs`) | > 0,9 / < 0,05 | idem | tenu |
| J2-79 nouveau contrôle | 16 captures prêtes ; verdict du contradicteur à venir | ≥ 12 | | à juger |

Captures (`docs/v2/j2/captures/`) : peau-C2-telephone-300, -577 ; peau-C2-ordinateur-300, -577 ; peau-J2-71-telephone-577-tronc-
franc, -grain ; peau-J2-71-ordinateur-577-tronc-franc ; peau-J2-71-cran-bas-577, -tronc-franc ; peau-C7-telephone-577-front ;
peau-C7-ordinateur-577-front ; peau-C7-telephone-pointe-1s, -1-5s, -2s, -3s ; peau-J2-61b-telephone-contact-40.

## 5. Replis

- J2-63b : aucun repli joué (0,87 à 0,91 ms). Au pire moment de la scène des neuf grains (577 s, 960 cellules, toutes les places
  actives), le pilote fait 1,017 ms (téléphone) et 1,013 ms (ordinateur) par tic (`peau-cout.mjs`) : hors du critère (qui vise
  2 000 cellules sur le disque) mais au plafond.
- Peau (§ 2.4) : les critères manqués ci-dessus attendent une seconde passe ciblée, puis la décision écrite du directeur.

## 6. Noms changés

Aucun nom existant renommé. Les fonctions pures de `tools/banc/peau-mesures.mjs` ont déménagé dans `src/v2/peau-mesures.js`
(c47db81) ; le fichier d'outils les réexporte sous les mêmes noms.

## 7. Écarts et Divergences

- **Fichiers hors de la liste du § 7.8** : `src/v2/partie-peau.js` (la page joue une partie de la logique) et
  `src/v2/peau-mesures.js` (le serveur de banc ne sert pas les `.mjs` en module : importer `tools/banc/peau-mesures.mjs` depuis
  la page l'empêchait de démarrer). `tools/banc/peau-lieu.mjs` n'est pas écrit (il attend L).
- **Premier contact** : remplacé, pour J2-61b et J2-63b, par la scène `contact` des scènes de la logique (deux organismes, 127
  cellules) ; les captures et le budget de Premier contact restent à faire après la fusion de L.
- **Champ 23** lu par `disposition(W, H).parties.souches` tant que le lot I n'expose pas `vue.souches`.
- **Agents** : ils dérivent au seul pouls de l'organisme 1 ; les autres organismes battent par la composition.
- **Recul à 577 s (J2-79 au sens large)** : C5 (téléphone 1,51–1,69 contre 1,91–2,24) et C3 (veines 0,980–0,992 contre
  0,991–0,997) reculent. Cause non établie : à 577 s seul, tons neutres, ancienne pointe ou halo 1 ont donné 1,40 à 1,61, ce qui
  laisse penser à une variance de la mesure de C5 plus large que la base ne le montrait ; non prouvé.
- **J2-71 contre J2-70** : le genou des tons qui fait tenir J2-71 fait descendre les très clairs sous 0,190 dans certains états
  (C2 les demande ≥ 2/3 de la v1) : les deux seuils se touchent.

## 8. Au directeur

1. **J2-61a** (Pearson ≥ 0,8 manqué, r entre −0,26 et 0,20). La densité d'agents suit le masque et les veines, pas la biomasse
   par cellule (les naissances suivent le poids de naissance, non `m`). **Choix** de mesure non tranché par le cahier : r sur les
   seules cellules vivantes. Proposition : soit faire naître les agents au prorata de la biomasse (une seconde passe, à rejuger
   sur C2, C5), soit redéfinir J2-61a sur une corrélation spatiale lissée (par exemple par blocs de 4 × 4 cellules).
2. **C2 (J2-70)** : la géométrie des trous (taille 172 à 388 px, parois des troncs) n'a bougé avec aucun réglage de ce lot ni des
   passes 4 et 5. Proposition : seconde passe ciblée sur des troncs affichés plus larges que la maille, ou seuil de taille revu.
3. **C5 à 577 s** : recul de cause non établie ; proposition : 10 tirages base et fin entrelacés au banc avant toute décision.
4. **J2-78** contre C5 : la passe 5 a montré C5 à 0,91 avec 20 % d'agents hors ; proposition : faire la preuve sur 5 tirages
   (élargissement 0,4 contre 1,6) et décider par écrit.
5. **C4** : 0,0001 à 0,0007 des pixels de matière ; 1,4 d'élargissement le baissait mais faisait tomber C5. Proposition : borne
   du masque qui retranche le texel de la piste, essayée seule.
6. **C6** : la règle des 5 plus gros troncs « tous mesurés » ne peut pas tenir sur la scène des neuf grains : 2 et 3 troncs
   seulement ont un tronçon d'au moins deux fois leur largeur hors carrefours. Proposition : « les troncs qui ont un tel
   tronçon », au moins 2.
7. **C7** : une mesure sur 60 à 0,77 (seuil 0,8). Proposition : la garder pour la seconde passe (pointe à 374 s).
8. **Pilote** à 1,017 ms par tic au pire de la scène des neuf grains : le repli « pilote allégé » mérite d'être prévu avant C2.

## 9. Limites

- Mesures sur une seule carte de bureau, sous charge ; aucun vrai téléphone.
- Pas de gros plan « troncs » séparé du « tronc franc » ; C1 n'est pas mesuré sur les gros plans × 4.
- L'impression de peau-fourchettes arrondit les très petites valeurs : C4 « 0 à 0 MANQUE » signifie des valeurs non nulles
  sous 0,00005.
- Le verdict par critère du nouveau contrôle (J2-71, J2-79) revient au contradicteur ; je ne l'ai pas rendu.
- Fichiers de banc lus dans `shots/` du PC (`pg-*` fin, `p0-*` base), non versionnés.
- `.gitignore` ignore tout dossier `captures/` ; les captures que le cahier nomme (`docs/v2/j2/captures/peau-*.png`) sont ajoutées de force (`git add -f`), sans toucher au `.gitignore` (hors de la liste des fichiers du lot).
