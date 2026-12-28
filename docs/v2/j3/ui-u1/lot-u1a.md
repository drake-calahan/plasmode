# Lot U1a du J3 — étape u1a du lot U1 (passe d'interface : échelle, Objectif, cible de l'objectif, Menace)

Branche `ui-u1`, partie de 63f7fb1. Source : l'audit de conception (`audit-design.md`, § 3 et § 5, tâches U1-1 à U1-4, dans
l'ordre du § 5) et ses maquettes (`maquettes/detour-1-debut-823`, `detour-2-scalpel-823`), dans le dossier de travail
`plasmode-v2/travail/ui-u1/` du projet. Chaque tâche : l'essai sous Node d'abord, vu échouer et commis seul, puis le code
dans un autre commit, puis le banc rejoué, ses captures regardées et comparées à la maquette.

## 1. Fait

| Tâche | Essai (vu échouer) | Code | Ce qui change |
|---|---|---|---|
| banc | 49b6aa2 (module absent) | 07b29ea | `tools/banc/ui-u1-captures.mjs` versé au dépôt avec son essai de fumée (`tests/banc-ui-u1.test.mjs`) ; options lues par `optionsBanc` (LIEU, SORTIE, PC, NUMERO, ARRET, MILIEU) ; rejoué à 63f7fb1 sur Le détour : la référence d'avant (`captures/avant/`) |
| U1-1 | 7df85f3 | e4c59d0 | `src/interface/echelle.js` : e = clamp(1, H/707, 1,4) au vingtième, portrait e = 1 ; tailles à e = 1 : texte 14, titre 16, gros 18, bouton 56 ; à e = 1,35 : 19, 22, 24, 72 ; variables CSS (`--e`, `--t`, `--t-gros`…) posées par `creerHud.disposer` ; la police de la toile (`policeToile`) et les étiquettes de l'écran du J2 à l'échelle ; `hFeuille` de `controle.js` ; `principal.js` passe l'échelle aux lentilles |
| U1-2 | 9c22034, refondu avant le code en 132a779 | a4553c6 | `disposition(L, H, { j2, u1 })` : panneau Objectif en haut à gauche (8, 8, 262 × 136 à e = 1 ; 300 de large à 1400 × 966), la colonne de droite (addition, trésor, alternance) ; `bandeau().panneau` (mot « Objectif », but, condition, étape, temps restant, pastilles, progrès) ; le DOM du panneau (`objectif-titre`, `-but`, `-condition`, `-pastilles`, `-etape`, `-temps`, `-barre`) ; le décompte du prélèvement quitte l'objectif ; u1 seulement à l'acte I et au paysage |
| U1-3 | a558286, complété en 3c52499 | d541b33 | décision 125 b : le champ 14 passe à six Int32, `OB_GISEMENT` (gisement visé par relie et tenir, −1 sinon) et `OB_ETAPE` (prélèvements passés du Détour, −1 ailleurs) ; la trame fait 78·N + 17 432 octets (errata dans `trame-format.js` et `docs/v2/trame.md`) ; sur la toile, l'anneau or et « Objectif · flocon riche » au centre du gisement visé, flocon révélé ou tache floue, rayon 34 px à e = 1, 40 à 1,35 |
| U1-4 | b520639 | 144d2b7, 927a9d4 | `resteMenace` (vue-ecran.js) : une seule heure pour le panneau et la toile ; `marqueurMenace` rend `{ genre, texte, mot, titre, ligne, reste }` ; panneau Menace sous l'objectif (8, 152, 262 × 104) ; `tracerMenace` (lentilles.js) : halo rouge, liserés noirs, tirets 4 px #ff6a4d, un cercle par cible de 30 px × e au moins (46 à e = 1,35), plaque « ✂ Scalpel 2:59 » ; une cible visée par deux annonces ne porte qu'une marque |

Les deux commits d'essai d'U1-3 : a558286 refondait la taille et les décalages dans dix fichiers, et vu échouer 12 essais
sur 78 ; en écrivant le code, onze assertions de ces mêmes fichiers portaient encore la valeur d'avant (695 220, 832 560, les
décalages 3 036, 9 180, 9 692 et ceux des champs 40 à 45, le champ 14 à quatre colonnes, l'extrait du § 3.5 du J1 lignes 14
à 19). Elles sont refondues dans 3c52499, seul, avec leur forme d'avant citée, avant le code : rejouées sur une copie de
3c52499 sans le code, 12 échecs sur 59 ; avec le code (d541b33), 59 sur 59.

Le cercle unique par cible (927a9d4) vient du banc : au premier passage, les trois cellules de la cible du scalpel portaient
chacune leur cercle de 30 px, qui se chevauchaient (vu sur `detour-14`, premier passage, non gardé) ; la maquette
`detour-2-scalpel-823` en trace un.

## 2. Non fait

- U1-5 à U1-14 (hors de l'étape u1a) : la colonne de droite reste celle d'avant jusqu'à U1-5 ; la bulle de première
  rencontre (§ 3.5), « Cœur repu » en puce, l'étiquette « Cœur affamé » tue, les noms des boutons, la légende du carnet ne
  sont pas faits.
- La Vigilance n'est pas expliquée (l'audit, M6 : « texte à faire écrire par la conception ») ; le panneau Menace l'écrit
  telle qu'avant (« Vigilance 8/6 »), sans ligne.
- Le portrait garde e = 1 et l'acte II n'a pas le panneau u1 (u1 vaut `!acteII` dans `principal.js`, et `disposition`
  ignore u1 au portrait).
- Le contraste du rouge sur le corps jaune n'est pas relevé au pixel (seulement le panneau, § 4) ; la règle de priorité
  des étiquettes (U1-12) n'est pas faite : l'anneau de l'objectif et le cercle de la lampe, et leurs plaques, se recouvrent
  sur `lampe-13` et `lampe-16`.

## 3. Écarts à la maquette (et pourquoi)

1. **Menace à y = 152, pas 142** (audit § 3.2 : « 8, 142 en 823 »). Le panneau Objectif mesure 136 px de haut au banc
   (relevé `detour-03-debut`, DOM `objectif` (8, 8, 262, 136)) avec la barre de progrès du § 3.9 ; l'audit le plaçait sans la
   barre. 136 + 8 + 8 = 152. Au PC, même calcul à l'échelle : 12 + 184 + 11 = 207, l'audit écrit 220.
2. **La barre de progrès sous l'étape** du Détour : la maquette `detour-1-debut` ne l'a pas ; le § 3.9 de l'audit la
   demande. Gardée (elle vaut OB_PROGRES / OB_CIBLE).
3. **La plaque « Objectif · flocon riche »** est un rectangle de 181 px (x 340 à 521 sur `u1-3/detour-03-debut`) ; la
   maquette a une pastille arrondie de 162 px (x 349 à 511). Même place, même couleurs.
4. **L'anneau de l'objectif reste visible sur le flocon relié** (`u1-4/detour-14-menace`) ; la maquette `detour-2-scalpel`
   ne le montre plus à ce moment. Rien dans l'audit ne dit quand il s'efface : au directeur (§ 7).
5. **La lampe allumée** : l'audit n'écrit que la lampe annoncée (« Lampe dans 1:11 », « Elle brûlera le flocon marqué. »,
   M6). Au tic 3 600 de La lampe, la sonde montre deux annonces sur la même cellule (9177) : la première allumée (tAnnonce
   1 799, tEffet 3 599, fin 4 319, état 1), la seconde annoncée (tAnnonce 3 599, tEffet 5 399, état 0). Le 1:11 du bandeau
   était le temps jusqu'à la fin de la lampe allumée, le 2:59 de la toile le décompte de la suivante. « Lampe dans 1:11 »
   aurait été faux : j'écris « Lampe allumée, encore 1:11 » et « Elle brûle le flocon marqué. » (Choix, § 7).
6. **Le mot d'en-tête de la lampe** est « Menace » sans signe (le ciseau ✂ ne va qu'au scalpel), la plaque de la toile
   « Lampe 1:11 » sans signe : l'audit ne donne pas de signe pour la lampe (Choix, § 7).
7. **La colonne de droite** est provisoire (« Premier pouls dans 0:06 », « 0 / 15 S » + jetons, ou l'addition) : la
   maquette a le panneau d'économie, qui est U1-5.
8. **La pierre** : sur `u1-4/detour-10` et `detour-14`, elle est rendue en pavés flous, alors que la capture d'avant au même
   tic (`avant/detour-14-menace-scalpel`) et `u1-3/detour-03-debut` la montrent nette. Aucun commit du lot ne touche la peau
   (`git diff --stat 63f7fb1..HEAD -- src/peau src/quality.js src/render.js src/gl.js` : vide). Je ne l'ai pas mesuré ;
   l'hypothèse la plus simple est la résolution baissée par le gouverneur de qualité (`Governor`, `src/quality.js`, créé
   l. 373 de `principal.js`) sous la charge de deux bancs en même temps. À rejouer seul.

## 4. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| tailles à e = 1 (823 × 707) et e = 1,35 (1400 × 966) | texte 14/19, titre 16/22, gros 18/24, bouton 56/72 | `node --test tests/ui-u1.test.mjs` (U1-1) |
| plus petit texte relevé au banc, 823 × 707 | 14 px sur toutes les captures u1-2, u1-3, u1-4 (Détour, Premier contact, La lampe) | `node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<lieu>&graine=2&automate=scripte&vitesse=0&dpr=0.5"` avec LIEU, SORTIE, ARRET ; relevé `releve.py` (script de travail) sur le JSON du banc |
| plus petit texte relevé au banc, 1400 × 966 | 14 px avant, 19 px après U1-1 (`detour-31` à `-33`) | même banc, `--largeur 1400 --hauteur 966`, PC=1 |
| panneau Objectif (DOM, 823 × 707) | Détour (8, 8, 262, 136) ; Premier contact (8, 8, 262, 117) ; La lampe (8, 8, 262, 141) | relevé du banc (`detour-03`, `contact-03`, `lampe-16`) |
| panneau Menace (DOM, 823 × 707) | Détour tic 1 800 (8, 152, 262, 97) ; La lampe tic 1 800 (8, 152, 262, 78), tic 3 600 (8, 152, 262, 100) | relevé du banc (`u1-4`) |
| textes coupés (scrollHeight > hauteur) | aucun aux captures u1-2, u1-3, u1-4 en 823 ; au PC, l'alternance « Délié : 1 corps délié, −9 S » coupée avant (74 > 40) et après U1-1 (75 > 54) : elle est U1-5 | relevé du banc |
| chevauchements de panneaux | aucun au Détour ; à La lampe, `carnet` et `lame` sur 40 × 40 px aux captures 12 à 18 (non relevé à 63f7fb1 sur ce lieu : je ne sais pas s'il est d'avant ; U1-12) | relevé du banc (`u1-4/lampe-*`) |
| cercle du scalpel, `detour-14` | tirets rouges dans une boîte de 63 × 63 px (rayon 30 au milieu du trait de 4 px) ; avant : 53 × 48 | PIL sur les pixels proches de #ff6a4d (y ≥ 150, hors plaque) |
| rayon du cercle | ≥ 30 px à e = 1, ≥ 46 à e = 1,35 : le cercle tracé (`m.r` de `couchesJ2`, les trois arcs de `tracerMenace` comptés par un contexte factice), qui couvre chaque cellule de la cible, aussi au plus près ; `rayonMenace(1,35)` = 46 | `node --test tests/ui-u1.test.mjs` (U1-4 « le cercle tracé », 5cd75b4, après contre-épreuve ; avant, cette ligne citait l'essai « le cercle de la menace », qui lit `cellules[k].r`, que le tracé n'emploie plus depuis 927a9d4 : D1 de `contre-u1a.md`) |
| contraste du panneau Menace (pixels de `detour-14`) | fond lu (87, 21, 13) : titre #fff1ec 12,5 : 1, ligne #ffd9cf 10,6 : 1 (l'audit : 12,7 et 10,7 dans la maquette) | formule de luminance relative du WCAG sur le pixel (250, 236) |
| contraste des plaques (couleurs du code) | rouge : #1b0703 sur #ff6a4d 6,9 : 1 ; or : #1b1203 sur #ffd27a 13,0 : 1 | même formule |
| anneau de l'objectif | rayon 34 à e = 1, 40 à e = 1,35, centré à moins de 1 px du centre de la tache du gisement 3 au tic 0 | `node --test tests/ui-u1.test.mjs` (U1-3) |
| trame | 78·N + 17 432 octets : 1 031 120 à 114 × 114, 861 080 à Éveil (+ 8) | `node --test tests/trame*.test.mjs tests/lecteur-trame*.test.mjs tests/partie.test.mjs tests/autodigestion-acte2.test.mjs` |
| suite complète | 2 219 essais, 2 213 passent, 6 échouent : les six de la dette (coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucune allocation R2 intermittente cette fois | `nice -n 19 npm test` (19 min 41 s, sous charge) |
| vérificateur | 225 fichiers, syntaxe correcte ; 6 actes, 23 lieux, tableau à jour | `nice -n 19 npm run verifier` |

Les durées ne sont pas mesurées (le banc tourne sous `nice -n 19`, sous charge).

## 5. Captures (regardées une à une)

Chemins sous `docs/v2/j3/ui-u1/captures/`. Ce que j'y vois :

- `avant/detour-03-debut.png` (63f7fb1, tic 0) : objectif en haut à droite, « Flocon riche relié après 2 / prélèvements »
  sur deux lignes ; aucune marque sur le flocon riche.
- `avant/detour-14-menace-scalpel.png` (tic 1 800) : « Scalpel · / 2:59 » sur deux lignes en haut à gauche, blanc ; le
  cercle de tirets rouges fin et pâle sur le corps jaune, « 2:59 » seul au-dessus ; l'objectif à droite finit par « 2:59 »
  sans mot.
- `u1-1/detour-31-pc-milieu.png` (1400 × 966) : texte à 19 px, boutons de 72 px, « Cœur repu » sur une ligne.
- `u1-2/detour-03-debut.png` (tic 0) : le panneau Objectif en haut à gauche, « OBJECTIF » or en capitales, « Relie le flocon
  riche » en gras, « Garde-le relié après 2 / prélèvements » coupé au même mot que la maquette, deux pastilles vides,
  « Prélèvements : 0 sur 2 », la barre vide.
- `u1-2/contact-03-debut.png` : « Azur : l'épargner, ou ne lui / laisser aucune cellule », « Temps restant 10:00 », la barre.
- `u1-3/detour-03-debut.png` (tic 0) : l'anneau or au liseré noir sous la pierre, sur la tache floue du flocon riche, et la
  plaque or « Objectif · flocon riche » dessous ; même place et même taille que la maquette `detour-1-debut-823`.
- `u1-4/detour-14-menace.png` (tic 1 800) : sous l'objectif, le panneau rouge sombre au bord rouge, « ✂ MENACE »,
  « Scalpel dans 2:59 » en gras, « Il coupera le chemin où passe le plus. » coupé au même mot que la maquette
  `detour-2-scalpel-823` ; sur la toile, un cercle de tirets rouges épais, liseré noir et halo, sur le pont au nord-est, et
  la plaque rouge « ✂ Scalpel 2:59 » au-dessus ; l'heure est la même au panneau et sur la toile. L'anneau or reste sur le
  flocon riche relié (écart 4).
- `u1-4/lampe-13-menace-menacelampe.png` (tic 1 800) : « Lampe dans 2:59 », « Elle brûlera le flocon marqué. » au
  panneau ; sur la toile, l'anneau or sur la tache floue du flocon riche et, juste dessous, le cercle rouge de la cible de
  la lampe (la cellule vraie, pas le centre flou de la tache) : la plaque « Lampe 2:59 » couvre le bas de l'anneau et la
  plaque « Objectif · flocon riche » passe sur le cercle rouge. C'est le chevauchement que règle U1-12 (priorité menace
  avant objectif) ; je ne l'ai pas réglé ici.
- `u1-4/lampe-16-carnet-4.png` (tic 3 600, la capture de l'audit M6) : « Lampe allumée, encore / 1:11 » au panneau, « Elle
  brûle le flocon marqué. », et « Lampe 1:11 » sur la toile : un seul cercle, une seule heure. Le cercle rouge et l'anneau
  or de l'objectif tombent sur le même flocon et se recouvrent (U1-12).

Les noms des captures de menace viennent du texte du marqueur au banc (`menace-menacelampe`, `menace` seul au Détour,
« menace-scalpel » avant) : le banc nomme d'après le texte, qui a changé.

## 6. Lignes de registre à verser (décision 126 : je ne touche pas aux registres)

Pour `docs/v2/j3/taches.md` :

```
| tâche | U1 | U1a : étape u1a du lot U1 (audit de conception, § 5, U1-1 à U1-4) : banc tools/banc/ui-u1-captures.mjs versé et rejoué à 63f7fb1 (référence d'avant) ; U1-1 échelle e = clamp(1, H/707, 1,4) et variables de style (echelle.js) ; U1-2 panneau Objectif en haut à gauche (disposition u1, bandeau().panneau) ; U1-3 OB_GISEMENT et OB_ETAPE au champ 14 (décision 125 b, trame 78·N + 17 432) et anneau or de l'objectif ; U1-4 panneau Menace, resteMenace (une seule heure), cercle de 30 px × e, plaque « ✂ Scalpel 2:59 ». Non fait : U1-5 à U1-14, Vigilance expliquée, portrait et acte II | agent du lot U1a | 49b6aa2 | 927a9d4 (et le commit du rapport) | — | à contre-éprouver | docs/v2/j3/ui-u1/lot-u1a.md |
```

Pour `criteres.json` / `criteres.md` : aucun critère J3-nn n'est nommé par l'audit pour U1-1 à U1-4 ; je n'en ajoute pas.
Si le directeur en veut un : « U1-4 : une seule heure », commande `node --test tests/ui-u1.test.mjs`, état passe, commit
927a9d4.

## 7. Au directeur (Choix, avec proposition)

1. **OB_ETAPE** (décision 125 b n'en nommait qu'une colonne utile, OB_GISEMENT) : la sonde de la partie du Scripté du
   Détour (graine 1) montre qu'au tic 3 699 le champ 26 ne porte que l'annonce du tic 5 399 ; le prélèvement passé n'y est
   plus et la ronde du tic 1 799 n'a rien annoncé. « Prélèvements : 1 sur 2 » ne se lit donc pas aux annonces : j'ai ajouté
   OB_ETAPE (le nombre de `objectif.prelevements[k] ≤ tic`, −1 hors de relie) dans le même champ, et l'interface ne lit
   les annonces finies qu'en repli. Proposition : garder OB_ETAPE.
2. **Textes neufs**, absents de l'audit : « Flocons tenus : p sur n » (Éveil), « Temps restant m:ss » (Premier contact, La
   lampe, Éveil), « Lampe allumée, encore m:ss » et « Elle brûle le flocon marqué. » (lampe en cours), le mot « Menace »
   sans signe pour la lampe et la Vigilance, la plaque « Lampe m:ss » sans signe. Tous passent le lexique
   (`tests/aides/lexique.mjs`). Proposition : les faire relire par la conception avec le texte de la Vigilance (M6).
3. **La place de la Menace** (y = 152 en 823, 207 au PC, contre 142 et 220 à l'audit) : la barre du § 3.9 ajoute 10 px.
   Proposition : garder la barre et 152.
4. **L'anneau de l'objectif une fois le flocon relié** : proposition, l'effacer quand OB_ETAPE atteint 2 ou quand le
   gisement est relié (à trancher avec U1-12, qui règle la priorité menace > objectif quand les deux marques se
   recouvrent, `lampe-16`).
5. **La pierre en pavés au banc** (écart 8) : à rejouer seul, sans charge, avant de conclure.
6. **Acte II et portrait** : u1 n'y est pas posé (l'audit ne traite que l'acte I ; le portrait reste à e = 1).
   Proposition : une étape à part pour l'acte II, après U1-14.

## 8. Corrections après contre-épreuve

La contre-épreuve (`contre-u1a.md`, f2f4511) renvoie u1a pour un défaut majeur (D1) et trois mineurs (m1 à m3). Chaque
reproduction est rejouée ; les essais sont vus échouer dans une copie jetable (`git worktree add --detach` de 144d2b7 et de
f2f4511, retirées à la fin), toutes les commandes sous `nice -n 19`, sous charge (charge moyenne de 9 à 10 sur 4 cœurs
pendant la suite complète) : aucune durée n'est une mesure du jeu. Scripts et journaux de travail : `mutations.py`,
`sonde-zoom.mjs`, `d1-*.txt`, `mut-*.txt`, dans le dossier de travail de la session.

### 8.1 D1 (majeur) : le cercle tracé de la menace, sans essai — corrigé par un essai

- Reproduction : `grep -rn tracerMenace tests` ne rend rien à f2f4511 ; l'essai « le cercle de la menace » lit
  `menaces[0].cellules[k].r`, que `tracerMenace` n'emploie plus depuis 927a9d4. Le défaut est réel.
- Essai seul, 5cd75b4 : « U1-4 : le cercle tracé — un seul cercle par cible … » (`tests/ui-u1.test.mjs`). Dans `couchesJ2`
  (Détour, partie du Scripté, tic 3 600), en 823 × 707 (e = 1) et 1400 × 966 (e = 1,35) : un objet par cible, trois
  cellules, `m.x`, `m.y`, `m.r` finis, `m.r ≥ rayonMenace(e)` (30 et 46), le centre est celui des trois cellules, chaque
  cellule (carré de côté `l`) tient dans le cercle ; puis `tracerMenace` sur un contexte factice qui garde chaque arc :
  trois arcs exactement, tous de centre `(m.x, m.y)` et de rayon `m.r`, d'épaisseurs 18, 8 et 4 px (tirets au dernier),
  une plaque et un texte « ✂ Scalpel 2:59 », la plaque centrée et entièrement au-dessus du cercle. Au plus près (boîte de
  6 cellules sur la cible, 59 px par cellule, sonde `sonde-zoom.mjs` : distance la plus grande plus demi-diagonale 156 px,
  rayon tracé 232 px), le cercle couvre encore la cible.
- Vu échouer à 144d2b7 (le code d'U1-4 sans 927a9d4) : 9 sur 10 avec le fichier de 5cd75b4, l'échec étant le nouvel essai
  (« 823 × 707 : m.x (le cercle de la cible) ») ; passe sur le code de 927a9d4 (inchangé jusqu'à f2f4511).
- Mutations, chacune seule dans la copie jetable de f2f4511, `node --test tests/ui-u1.test.mjs` :

| | Mutation | Résultat |
|---|---|---|
| M4 (contre-épreuve) | `m.r = 10` après le calcul du rayon | prise : « 823 × 707 : rayon tracé 10 < 30 » |
| M10 (contre-épreuve) | 927a9d4 défait : `tracerMenace` trace un cercle par cellule | prise : « 9 arcs tracés pour une cible (3 attendus) » |
| M11 | le cercle centré sur la première cellule | prise : « le centre (344,0 ; 163,9) n'est pas celui de la cible (341,9 ; 163,9) » |
| M12 | la plaque posée sur le cercle (`y = o.y − o.r`) | prise : « la plaque (bas 144,9) sur le cercle (haut 133,9) » |
| M13 | le rayon minimal seul (la boucle qui agrandit le cercle ôtée) | prise : « au plus près : la cellule … déborde le cercle de 30 px » (une première forme de l'essai, sans le cas au plus près, la laissait passer : le cas a été ajouté avant le commit) |

- Aucun code ne change : le tracé de 927a9d4 est celui que l'essai demande. L'essai d'avant (« le cercle de la menace »)
  reste tel quel ; la ligne « rayon du cercle » du § 4 cite maintenant le nouvel essai.

### 8.2 m1 (mineur) : la remise à zéro du panneau Objectif — corrigé par un essai

- Reproduction : les essais d'U1-2 appellent `bandeau()` avec une sortie neuve ; le jeu garde la sienne (`modeleHud(entreeHud,
  sortieHud)`, `principal.js` l. 562), et le panneau est repris avec elle (`TRAVAUX_BANDEAU`, `hud.js`). Réel.
- Essai seul, 79f6638 : « U1-2 : la même sortie, du Détour (un prélèvement passé) à Premier contact puis La lampe : étape
  vide, pastilles à 0 », par `bandeau()` avec une même sortie, puis par `modeleHud` et le DOM avec une même sortie, comme le
  jeu. Il passe sur le code (la remise à zéro est là depuis a4553c6, et déjà à 144d2b7) ; sous M3 (la remise à zéro ôtée de
  `panneauDans`), il échoue : « Premier contact : l'étape du Détour est restée », `'Prélèvements : 1 sur 2'`. Aucun code ne
  change.

### 8.3 m2 (mineur) : la pioche reste en 14 px au PC — au directeur

- Reproduction : `grep -n 'font-size: 14px' src/interface/hud.js` rend `.hud .pioche` et `.hud .pioche .cartePioche`
  (l. 1630, 1631), et `.nutriment`, `.jauge`, `.icone` (l. 1615 à 1620, acte II) ; `grep -n 'font-size:14px'
  src/interface/ecran-j2.js` rend le profil de la pioche (l. 130), la grande carte (l. 135), le bouton du carnet de l'acte II
  (l. 160) et la table des chiffres de la grande carte (l. 508). Le constat est réel : la pioche de fin de La lampe s'écrira
  en 14 px à 1400 × 966.
- Pourquoi je ne le corrige pas ici : la pioche n'est pas dans U1-1 (`audit-design.md` § 5, U1-1 : « `disposition()`
  reçoit e et multiplie `ETAGE`, `BOUTON`, `LARGEUR_ADDITION`, `LARGEUR_ETAGE`, `HAUTEUR_FEUILLE`, la ligne du carnet »), ni
  dans une autre tâche du § 5 ; 127 (a) ne mesure au PC que Le détour. Passer ses textes à `--t` sans le reste mettrait du
  19 px dans des cartes de 190 × 420 px (cahier du J2, § 5.6 ; `CARTE_PIOCHE`, `hud.js` l. 116), dont la grande carte a
  `overflow:hidden` : le risque est un texte coupé, que 127 (a) interdit. Mettre la pioche à l'échelle, c'est changer la
  taille des cartes, leur rangée (`cartesPioche`) et les mesures du contenu d'une carte (`CARTE_MARGE`, `CARTE_NOM`,
  `CARTE_LIGNE`, `hud.js` l. 473), sous les règles que des essais du J2 gardent (aucune carte sous [Prendre], rangée
  centrée : `tests/ecran-j2.test.mjs` l. 90 à 97 et 368 à 379) : une tâche de disposition, pas un oubli de variable.
- Proposition : une tâche U1-15 dans U1d, « la pioche à l'échelle » : cartes de 190 × 420 × e (256 × 567 à 1400 × 966,
  quatre tiennent dans 1 400 px), titre en `--t-gros`, profil, cartes, grande carte et table en `--t`, interlignes × e ;
  essai d'abord (`cartesPioche(disposition(1400, 966))` et les tailles des textes), puis le banc final relève la pioche de La
  lampe au PC (127 a étendu à elle). Les tailles de l'acte II (`.nutriment`, `.jauge`, `.icone`, bouton du carnet) vont à
  l'étape de l'acte II déjà proposée (§ 7, point 6).

### 8.4 m3 (mineur) : « sur 2 » vient d'une constante — au directeur

- Reproduction : `grep -n PRELEVEMENTS_DETOUR src/interface/textes/acte1.js src/interface/hud.js` : la constante vaut 2
  (`acte1.js` l. 122) et sert à l'étape et aux pastilles (`hud.js` l. 269, 660, 662) ; le champ 14 ne porte que les
  prélèvements passés (OB_ETAPE). Le texte de la condition, « Garde-le relié après 2 prélèvements », et l'objectif abrégé
  du portrait l'écrivent aussi en dur. Réel.
- Ce qui le garde : l'essai U1-2 « le panneau de chaque type » lit `detour.json` et attend deux prélèvements
  (`tests/ui-u1.test.mjs`, « le nombre de prélèvements écrit dans la condition est celui du lieu (detour.json) ») ; un lieu
  qui en changerait le nombre ferait échouer cet essai.
- Proposition : garder la constante sous cet essai. Faire entrer le total au champ 14 (une septième colonne, 4 octets)
  changerait encore la taille de la trame (décision 125 b n'a ouvert que OB_GISEMENT, et OB_ETAPE « seulement si »), pour un
  seul lieu dont le texte écrit déjà « 2 » ; à reprendre seulement si un lieu de l'acte II porte un objectif `relie` à un
  autre nombre de prélèvements.

### 8.5 Les deux réponses de la contre-épreuve aux questions du § 7

- La pierre en pavés (§ 7, point 5) : la contre-épreuve la voit aussi à 63f7fb1, sur le même banc. Le point 5 est retiré :
  ce n'est pas u1a.
- Le chevauchement carnet/lame de 40 × 40 px à La lampe (§ 4, ligne « chevauchements ») : déjà là à 63f7fb1
  (`disposition(823, 707, { j2: true })`) ; il reste à U1-12, comme dit.

### 8.6 Suite complète, vérificateur

| Quoi | Valeur | Commande |
|---|---|---|
| suite complète, après 79f6638 | 2 221 essais (deux de plus), 2 215 passent, 6 échouent : les six de la dette (coupe de tronc contournée, 449 ; vraie boucle, 450 ; exploration clairsemée, 569 ; les deux famines du tiers lointain, 571 et 572 ; « trésor : à deux nutriments … base de non-régression prise à 05807ab », 2077) ; aucune allocation R2 intermittente | `nice -n 19 npm test` (25 min 51 s, sous charge) |
| vérificateur | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 225 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| essais de l'interface U1 | 11 sur 11 | `node --test tests/ui-u1.test.mjs` |

### 8.7 Ligne de registre à verser (remplace celle du § 6 pour `taches.md`)

```
| tâche | U1 | U1a : étape u1a du lot U1 (audit de conception, § 5, U1-1 à U1-4) : banc tools/banc/ui-u1-captures.mjs versé et rejoué à 63f7fb1 (référence d'avant) ; U1-1 échelle e = clamp(1, H/707, 1,4) et variables de style (echelle.js) ; U1-2 panneau Objectif en haut à gauche (disposition u1, bandeau().panneau) ; U1-3 OB_GISEMENT et OB_ETAPE au champ 14 (décision 125 b, trame 78·N + 17 432) et anneau or de l'objectif ; U1-4 panneau Menace, resteMenace (une seule heure), cercle de 30 px × e, plaque « ✂ Scalpel 2:59 ». Non fait : U1-5 à U1-14, Vigilance expliquée, portrait et acte II. Corrections après contre-épreuve (contre-u1a.md) : D1, essai du cercle tracé (couchesJ2 et tracerMenace) ; m1, essai de la sortie reprise du panneau Objectif ; m2 (pioche en 14 px au PC) et m3 (« sur 2 » en constante) au directeur | agent du lot U1a | 49b6aa2 | 927a9d4 (et le commit du rapport ; corrections après contre-épreuve (contre-u1a.md, D1, m1) : essai seul 5cd75b4 (D1 : U1-4 « le cercle tracé », vu échouer à 144d2b7, 9 sur 10), essai seul 79f6638 (m1 : U1-2 « la même sortie », vu échouer sous M3) ; aucun code ; puis le commit du rapport ; aucun run de CI) | — | à contre-éprouver ; corrections : M4, M10, M11, M12, M13 prises par 5cd75b4, M3 prise par 79f6638 (copie jetable de f2f4511, une à la fois) ; npm test : 2 221, les six de la dette ; verifier code 0 | au directeur : lot-u1a.md § 7 ; corrections : m2 (U1-15 « la pioche à l'échelle » proposée pour U1d), m3 (garder la constante sous l'essai qui lit detour.json) (lot-u1a.md § 8) | docs/v2/j3/ui-u1/lot-u1a.md |
```
