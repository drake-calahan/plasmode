# Jalon 1, lot C : page, peau et banc

Rapport du lot C (cahier du J1, § 3.2, § 3.8, § 3.9 et § 7.7). Branche `j1`, après la fusion de `j1-lieu` puis de
`j1-interface`. Chaque chiffre vient d'une commande lancée pour ce rapport ; la commande est donnée avec lui. Les
chiffres du banc viennent du PC de bureau (Chrome sans fenêtre, `tools/banc.ps1`) ; ceux du substitut sont marqués
« substitut » (processeur ralenti × 4 par CDP).

## 1. Ce qui est livré

| Fichier | Rôle |
|---|---|
| `index.html` | La page du nouveau jeu : `canvas#c` (peau), `canvas#lentilles` (surcouche), `window.__errs`, `src/jeu/principal.js`. |
| `v1.html` | L'ancienne page, inchangée, sans lien depuis la nouvelle. `v2.html` et `src/v2/` restent. |
| `src/jeu/principal.js` | GL, profil de qualité, peau, rendu ; cartes de titre et de fin ; entrées ; boucle horloge → tics de la partie → lecteur → adaptateur + pilote → pas de peau → image ; mode banc ; `window.__v2` ; `?mesure`. |
| `src/peau/adaptateur.js` | Le corps du pilote tiré de la trame seule, sans allocation par tic. |
| `src/jeu/enregistrement.js` | La sauvegarde du § 3.8 (copierEtat, deux tampons, stockage, [Continuer]). |
| `src/jeu/mesure.js` | La page `?mesure` (disques 2 000, 5 000, 7 000 × K = 1, 2, 3 ; charge soutenue ; code ≤ 400 signes). |
| `src/interface/camera.js` | Crochet `ondes` (versMonde, versEcran passent par la déformation de la peau quand elle est posée). |
| `src/interface/automates/ecran.js`, `tests/aides/touchers.mjs` | Bruit de ± 12 px par axe (lecture du directeur, par défaut) ; la lecture en disque reste disponible. |
| `tools/banc/jalon1.mjs` | J1-19 (vrais événements), J1-05b, J1-22, J1-24 (mode banc), essai court de `?mesure`. |
| `tools/banc/substitut.mjs` | J1-21 et J1-23 au substitut. |
| `tools/banc/directions.mjs` | J1-20 (captures de la peau, part « circuit »). |
| `tools/banc/site.mjs` | J1-26 : relève en plus si `/v2/` sert le nouveau jeu (`window.__v2`). |
| `tools/arene-ecran.mjs` | Passages finaux de J1-11, J1-14, J1-15, J1-16, J1-18 sous Node ; borne de la distance d'écran sur les trames de J1-01. |
| `tests/adaptateur.test.mjs`, `tests/enregistrement.test.mjs`, `tests/ondes-camera.test.mjs` | Nouveaux essais (3 + 4 + 1). |
| `tools/banc/journaux/eveil-g{1,2,3}.json` | Journaux des parties de J1-05a (arène, critère 1) pour J1-05b. |

Les quatre essais « graine 1 de J1-01 » (observer, puce, selection, textes-eveil) lisent `J1_GRAINE` et `J1_JOURNAL`
dans l'environnement (graine 1 et `tests/donnees/j1-01-g1.json` par défaut) : l'arène les rejoue sur d'autres graines
sans les copier. Aucun seuil, aucune scène, aucune graine n'a changé.

## 2. API

- `creerAdaptateur(W, H)` → `{ corps, remplir(vue) }`. `corps` : `W, H, tick, alive` (proprio = 1), `m, sat, food`
  (resteSol, 0 hors du révélé), `phi` (champ 19), `D` et `Q` (D_k et |Qm_k|, ordre E, S, SE, SO). Tableaux alloués une
  fois ; `remplir` lève RangeError si la maille change. `peau.tic(corps)` à chaque tic, `peau.tic(corps, true)` au départ
  et après une reprise. Ni le cœur ni le Lobe ne vont à la peau.
- `creerEnregistrement({ stockage, memoire, nom, periode = 100 })` → `apresTic(P)`, `sauver(P)` (promesse),
  `cacher(P)`, `charger()` → `{ sauvegarde, tic, queue } | null`, `effacer()`, `disponible()`, `aSauvegarde()`,
  `derniere()`, `attendre()`, `tampons()`, `mesures()`.
- `creerMoteur({ canvas, W, H, graine, ech, cran, profil, boite })` → `{ gl, sim, peau, ren, E, boite, ag, pas(),
  dessiner(temps) }` ; `boiteDe(vue)`.
- Mode banc : `index.html?banc&source=eveil|reference|disque&cellules&K&graine&bruit&automate=eveil|minimal|inerte|joueur`
  ou `&journal=url`, `&vitesse=0|0.5|1|2|4` (0.5 : `regler(h, 1)` puis `ralentir(h, true)` ; 0 : seul `avancer` fait
  avancer le temps), `&auDela=1`, `&reprendre=1`, `&sauver=0`. Ni carte ni entrée.
- `window.__v2` : `avancer(s)`, `info()` → `{ tic, cellules, objectif, issue, mesures: { tic: {moy, p99, pire},
  pilote, image, ticsParImage, vitesseEffective, tramesSautees, … } }`, `vider()`, `capture()`, `chronoImage(n)` (J1-21),
  `journal()`, `empreintes()` (`[{ tic, empreinte }]` aux tics ≡ 9 mod 10), `sauver()`, `camera()`, `controle()`,
  `versEcran(x, y)`, `epingles()`.

## 3. Essais

- `npm test` (en huit morceaux de moins de 10 minutes chacun, `node --test` sur les 79 fichiers de `tests/`, sur 86e783b
  avec les corrections du contrôle final) : 678 essais, 674 passent, 0 sauté, exactement les quatre échecs de la dette
  nommée : « émergence : la coupe d'une vraie boucle est contournée (5 graines) », « émergence : famine (graines 1 à 5) »,
  « émergence : famine (graines 1 à 20) », « trésor : à deux nutriments (base 05807ab) ». Morceaux : 109/0, 82/3, 132/0,
  47/0, 64/0, 63/0, 99/0, 82/1 (essais/échecs).
- `npm run verifier` : 113 fichiers, syntaxe correcte.

## 4. Mesures

| Critère | Valeur | Commande |
|---|---|---|
| J1-11 (carré, ± 12 px par axe) | 100 victoires sur 100 (graines 1 à 100), Wilson [0,963 ; 1], D13 : passe ; tic de victoire médian 1 470, au plus 2 460 ; 5 à 13 commandes par partie | `node tools/arene-ecran.mjs --critere 11 --graines a-b --forme carre --sortie f.jsonl` (4 tranches de 25), puis `--agreger` |
| J1-11 (disque, rayon 12 px) | 100 sur 100, Wilson [0,963 ; 1], passe ; médiane 1 480 | même chose, `--forme disque` |
| Distance d'écran (§ 2.2), trames de J1-01 | graines 1 à 3, 10 instants chacune (tics 479 à 4 790), 30 000 cellules tirées : 0 hors de [0,85 ; 1,15] ; rapports dans [0,8501 ; 1,1498] ; facteurs de longueur dans [0,85 ; 1,15] | `node tools/arene-ecran.mjs --distance --graines 1-3` |
| J1-14 | passe sur les graines 1 à 10 | `node tools/arene-ecran.mjs --passes a-b` |
| J1-15 | passe sur les graines 1 à 10 | idem |
| J1-16 | passe sur 1, 3, 4, 7, 8 ; échoue sur 2, 5, 6, 9, 10 par l'égalité exacte `fin − debut = 6` (lu : 6,000000000000007) | idem |
| J1-18 (carré) | ouvrent : 95 à 99 sur 100 (seuil 95 %) ; atteints : 100 sur 100 sauf graines 8 et 9 (99) | idem (`touchers` de la ligne) |
| J1-18 (disque) | ouvrent : 96 à 100 ; atteints : 100 sauf graine 8 (99) | idem |
| J1-19 souris (1 280 × 720) | `__errs` vide ; commandes par geste 1, 1, 1, 1, 0, 0, 0 (glisser droit : 0, la vue passe de (52,5 ; 52,5) à (63,7 ; 59,5)) ; question posée ; feuille de l'épingle puis [Lever] ; + puis − : palier 1 puis 0 ; × 4 ; tic 3 681, 141 cellules | `tools\banc.ps1 -Script tools\banc\jalon1.mjs -Requete "mute&etape=j1-19" -Largeur 1280 -Hauteur 720` (0732b56) |
| J1-19 doigt (823 × 707, densité 2) | `__errs` vide ; commandes 1, 1, 1, 1, 0, 0 ; carte de lecture vraie aux 4 captures ; tic 3 706, 180 cellules | `… -Requete "mute&etape=j1-19&doigt"` (8b24740) |
| J1-05b | graines 1 à 3 : sauvegarde au tic 2 000, reprise en page neuve, 280 secondes sur 280 aux mêmes empreintes que la partie sans interruption ; 8 empreintes de minute sur 8 égales à celles de Node | `… -Requete "mute&etape=j1-05b"` (b167c04) |
| J1-22 | pilote 0,706 / 0,726 / 0,683 ms par tic (3 parties, 3 000 tics ; pire tic de pilote 3,8 ms) ; le disque finit à 1 185 cellules | `… -Requete "mute&etape=j1-22"` (1ff3f25) |
| J1-24 | 3 parties de 3 600 tics à × 4 : tic + pilote par image, moyenne 0,69 / 0,81 / 0,74 ms, pire seconde 0,84 / 0,92 / 0,98 ms ; au plus 1 / 2 / 2 tics par image ; vitesse effective 4,0 à 4,1 chaque seconde ; `__errs` vide | `… -Requete "mute&etape=j1-24&essai=n"` (8d4fe34) |
| J1-21 substitut | référence + joueur, 3 600 tics : pire seconde échantillonnée 4,53 ms, moyenne 3,76 ms ; Éveil scripté, 4 800 tics : moyenne 2,83 ms ; témoin v1 niveau 7 (3 organismes, 40 premières secondes) : 0,77 ms ; même toile 1 052 × 903, profil mobile, 262 144 agents | `tools\banc.ps1 -Script tools\banc\substitut.mjs -Requete "mute&etape=reference|eveil|temoin" -Largeur 823 -Hauteur 707` (597573b) |
| Surcouche (J1-21) | par image : Éveil moyenne 0,71 ms, p99 1,6 ms ; référence moyenne 1,22 ms, p99 2,3 ms (substitut) | idem |
| J1-23 substitut | 5 063 cellules, K = 3 : tic moyenne 116,7 ms, p99 139,5, pire 149 (300 tics) ; pilote 9,4 ms ; image 8,7 ms | `… substitut.mjs -Requete "mute&etape=j1-23"` |
| J1-20 | A4 (b = 0) : 0,725 / 0,905 / 0,838 ; A8 : 0,633 / 0,664 / 0,610 ; A4 (b = 0,15) : 0,867 / 0,891 / 0,802 ; A8 : 0,687 / 0,638 / 0,434 ; part « circuit » de la peau : 0,333 / 0,328 / 0,331 (b = 0) et 0,330 / 0,329 / 0,330 (b = 0,15), pour 1/3 au hasard | `node tools/anisotropie.mjs --scene reference --b 0|0.15 --graines 1-3 --duree 3000 --json` ; `tools\banc.ps1 -Script tools\banc\directions.mjs -Requete "mute&b=0|0.15"` |
| `?mesure` (essai court, PC) | `PM1 2k1:3.85/7.60/11.1 2k2:7.27/9.30/12.5 2k3:9.85/11.2/13.1 5k1:11.2/14.1/14.8 5k2:18.2/20.7/21.2 5k3:24.6/27.4/32.4 7k1:15.6/20.1/20.4 7k2:25.3/31.4/32.0 7k3:34.1/37.7/38.5 pil:2.03/3.20 img:.05/.20 gov:1/2 flt:1 m1:601 m1:601` | `… jalon1.mjs -Requete "mute&etape=mesure"` (150 tics par scène, 1 minute) |

## 5. Critères

| Critère | Tenu | Preuve |
|---|---|---|
| J1-05b Déterminisme après sauvegarde | oui | 3 graines, 280/280 secondes, 8/8 minutes égales à Node |
| J1-11 Automate à l'écran | oui | 100/100 (carré et disque), D13 passe dès 100 graines |
| J1-14 Couverture des décisions | oui | graines 1 à 10 |
| J1-15 Puces | oui | graines 1 à 10 |
| J1-16 Carnet | oui (graines 1 à 12) | règle du directeur (07/12) : un conseil ne s'efface jamais par minuterie ; étendu aux conseils « tache » et « tenu » (08/12), voir § 10 et § 11 |
| J1-18 Touchers | oui (graines 1 à 10) | 100 % atteints (puce ou loupe) en carré et en disque après la correction du § 10 ; ouvrent : 95 à 100 sur 100 ; hors plan, graine 11 disque : 94 ouvrent |
| Borne de la distance d'écran (§ 2.2) | oui | 0 sur 30 000 |
| J1-19 Vrais événements | oui | souris et doigt, `__errs` vide, commandes au journal, glisser droit sans commande ; captures regardées |
| J1-20 Directions des veines | publié | 6 images et chiffres publiés ; à juger par le contradicteur (A4 > 0,15 : la croix est là, les troncs suivent surtout les diagonales) |
| J1-21 Peau au substitut | non, dette nommée | ABBA, 7 paires par profil : médiane des rapports v2 / témoin 2,153 (profil plein), 2,513 (profil inférieur), 1,917 (`dpr=1`) ; rejoué sur bba8636 : médianes 2,404, 2,451, 2,188 et rapports des moyennes 1,619, 1,734, 1,627 ; seuil 1,3 ; aucun profil ne tient (§ 11, § 12) |
| J1-22 Pilote | oui | ≤ 0,73 ms par tic |
| J1-23 au substitut | publié | 5 000 cellules, K = 3 : 116,7 ms par tic |
| J1-24 Vitesses avant le Worker | oui | ≤ 1,11 ms par image chaque seconde (86e783b), ≤ 2 tics par image, vitesse effective 4,0 |
| J1-26 Site | non mesurable | la publication de v2 n'a pas été faite (seule la branche `j1-banc` se pousse) ; `site.mjs` est prêt |

## 6. Écarts

- **J1-21.** Le pas de peau et la composition coûtent 0,03 à 0,06 ms de processeur ; le reste du temps de l'image est
  l'attente de la carte (lecture d'un pixel après l'image) et la surcouche (0,6 à 1,7 ms). Le témoin v1 mesure un pas et
  une image de la v1 de la même façon (chauffe de 90 images, puis 60), sans surcouche ni HUD : même sans la surcouche, la
  v2 reste vers 2 ms, deux fois et demie le témoin. Les listes de `scene` (lentilles.js) n'ont pas été réutilisées.
- **J1-20.** La part « circuit » se mesure sur les pixels de fort gradient de la composition (20 % les plus forts) : elle
  lit la texture de la peau, à 1/3 comme au hasard, et non la direction des troncs, que A4 et A8 donnent. Le nombre de
  cellules de la partie de référence diffère entre la page (409, 401, 387 à b = 0) et `tools/anisotropie.mjs` (387, 377,
  344) : la page joue la référence par `creerPartie`, l'outil par `sceneReference` et le joueur du prototype.
- **Interpolation par alpha.** L'image ne mélange pas deux trames : la peau lisse déjà ses champs (`peau.pas`, 60 par
  seconde). Le temps du tic et du pilote est passé à l'horloge.
- **`?mesure`.** Le régulateur n'y tourne pas (gov:1/2 fixe). La charge de 15 minutes n'a pas été lancée au banc
  (2 minutes par essai) : l'essai court (`&court=1&tics=150`) seulement.
- **Mode banc.** Le bandeau et les boutons restent affichés (les cartes ne le sont pas) ; les captures de J1-20 les
  montrent.
- **`centreUtile`** du contrôle passe par `versEcran`, donc par les ondes quand elles sont posées.

## 7. Limites

- J1-26 attend la publication de v2.
- J1-16 et J1-18 : voir § 10 (tenus sur les graines 1 à 10).
- J1-21 ne tient pas : dette nommée (§ 10).
- La flèche de faim se voit sur `j1-puce-1150.jpg` et `j1-19-doigt-060-lecture.jpg` (§ 11).
- J1-19 doigt a tourné sur 8b24740, avant les derniers changements du banc (la page n'a pas changé depuis, hors
  `chronoImage` en mode banc).

## 8. Captures (dossier `shots/` du banc)

- `j1-19-souris-060-lecture.jpg` : carte de lecture d'une cellule au survol, bulle « Artère », ligne du carnet.
- `j1-19-souris-360-flux.jpg` : lentille Flux à 360 s, puces numérotées, « + 14 S repu », bilan « + 14 − 8 − 4 ± 0 = + 2 ».
- `j1-19-souris-180-simple.jpg`, `j1-19-doigt-*.jpg` : les vues simples, Flux et lecture aux deux tailles.
- `j1-20-b0-g1.jpg`, `j1-20-b0.15-g3.jpg` : la peau de la référence à 3 000 tics, troncs le long des diagonales.
- `c-depart-goutte.jpg` : la goutte au départ.

## 9. Corrections après les contradicteurs

Chaque correction a son essai, vu rouge avant la correction.

| Défaut | Correction | Commit |
|---|---|---|
| Planche datée vide (vignettes 0 × 0) | la règle `#jeu canvas` ne vise plus que la toile du jeu (`#jeu > canvas`) ; la carte de fin défile sans passer la main au jeu | d8065e2 |
| Conseils gardés 6 s après leur événement | `effacer(cle, temps)` termine aussi la ligne affichée (colonne « Effacé » du § 5.3) ; J1-16 compare en tics entiers | d8065e2 |
| « ± −0 S », « Flocons tenus 4/3 » | `± 0 S` ; « 4 flocons tenus » au-delà de la cible | d8065e2 |
| Flèche du cœur affamé jamais vue | tête sur la cible si elle tombe sur un flocon révélé, sinon sur le flocon révélé au plus fort débit, longueur d'au moins 3 cellules ; étiquette seule s'il n'y a rien à montrer | 7879358 |
| Flocons révélés flous | halo, point et cercle nets (pointillé s'il est vide) | 7879358 |
| Question « Remplacer quelle épingle ? » sans lien aux épingles | « Cible N : … » et le rang N dessiné près de chaque épingle ; la ligne du carnet passe au-dessus de la feuille | ecd19e6 |
| Vitesse effective « × 0,9 » à × 1 sans charge | crédit de l'horloge compté dans la fenêtre d'une seconde | 26f25ec |
| Addition nulle « + 0 − 0 − 0 ± 0 = + 0 » avant le premier pouls | « Premier pouls dans 0:0n » | 60214d4 |
| enregistrement.js lisait l'intérieur de la partie | `etatPartie`, `journal` ; `evenementsOublies(P)` compte ce qu'aucun outil n'a lu | 28b22bc |
| La copie de la sauvegarde hors du coût du tic ; J1-24 lancé avec `&sauver=0` | la copie compte dans le tic où elle tombe ; J1-24 la mesure | efd7c9f |
| Désoptimisations après le tic 1 000 (transport au trésor plein, évaluation au premier flocon tenu) : 480 à 820 Kio par tic pendant 25 à 60 tics | la comparaison et les lectures sont faites à chaque appel ; l'onde du cœur est écrite dans le transport | bd4cc4c, 0e7a6d8 |

### 9.1 Mesures après correction

- J1-24 (0e7a6d8, PC, `&etape=j1-24&essai=1`) avec la sauvegarde tous les 100 tics : tic + pilote par image, moyenne
  0,69 ms, pire seconde 0,84 ms ; au plus 2 tics par image ; copie moyenne 1,23 ms, pire 5,5 ms ; vitesse effective
  4,0 chaque seconde ; partie gagnée au tic 3 602 ; `__errs` vide.
- J1-19 souris (0e7a6d8) : commandes par geste 1, 1, 1, 1, 0, 0, 0 ; carte de lecture vraie aux 4 captures ; `__errs`
  vide. À 0 s, le bandeau affiche « Premier pouls dans 0:05 ».
- Carte de fin (script du contradicteur `ctr-fin.mjs`, doigt, 823 × 707) : vignettes de 160 × 160, « Artère · 0:31 »,
  « Tronc · 1:28 », la flèche « Cœur affamé → flocon » visible dans les deux vignettes (étiquette coupée au bord) ;
  « 4 flocons tenus ».
- Désoptimisations du tic après le tic 1 000 (`node tools/desopt.mjs --scene eveil --graine g --tics 2400`, scripté
  d'Éveil) : il en reste deux sortes, déclarées :
  - `evaluer` (regle.js) au tic de la victoire seulement (graines 1, 2, 3, 1002, 1003 : tics 1 450, 1 530, 1 380,
    1 690, 1 290) : l'annonce « objectifAtteint », créée une fois par partie ;
  - `finirVerrous` (intention.js) au premier verrou qui finit avec un Appel en attente (graine 3 vers le tic 1 200,
    graine 1003 vers le tic 1 100) : l'appel à `poserEpingle`, jamais fait avant.
  Coût : aucun tic à plus de 64 Kio après le tic 1 000 sur les graines 1, 2, 3, 1002, 1003, 1004 (avant : 25 à 60 tics
  à 480 à 820 Kio en 1002 et 1003) ; ms par tic de 1 850 à 1 900, journal de J1-01 : 0,25 (avant 0,67).
  Sous `gc()` forcé à chaque tic (script du contradicteur `alloc2.mjs`), `ecrireTrame` perd encore son code optimisé
  au tic 2 000 (« weak objects », un objet dont le code dépendait est ramassé) : 88 Kio par tic pendant 18 tics. Ce
  cas ne s'est pas produit sans ramassage forcé.
- Fragilité hors des graines 1 à 10 (`node tools/arene-ecran.mjs --passes 11-18`) : J1-16 passe sur les graines 11 à 18 ;
  J1-15 échoue en graine 12 (puce de l'Avancée affichée 2,5 s à × 4) ; J1-18 échoue en graine 11 (disque : 94 ouvrent
  sur 100). J1-15 et J1-18 ne tiennent que sur les graines 1 à 10.

### 9.2 Écarts publiés, non corrigés

- **Conseils.** Le cahier se contredit : le § 5.2 veut 6 s par ligne, la colonne « Effacé » du § 5.3 efface un conseil
  à son événement. La colonne du § 5.3 est retenue pour les conseils ; les 6 s valent pour toutes les autres lignes.
- **Bandeau du départ.** Le premier pouls affiche « + 14 − 1 − 4 ± 0 = + 9 », pas « + 15 − 2 − 0 ± 0 = + 13 » (§ 1.2 et
  chronique). Lignes du pouls 0 : prélèvement 14,46, entretien 1,35, pompe 0,06, part non recyclée 4,37 (2,33 au pouls
  1). Cela vient de l'économie du corps (lots 0a et A), qui n'a pas été changée.
- **Rythme.** Le scripté gagne en 2:40 au doigt (`ctr-fin.mjs`) et le jeu naïf du contradicteur en 2:20. Le rythme
  dépend des données du lieu, c'est au directeur d'arbitrer.
- **« Cœur repu » sur un flocon épuisé avec un surplus négatif.** C'est conforme au § 4.7 (« Cœur repu » toujours
  affiché, la faim se lit à la cellule du cœur).

## 10. Corrections après le contrôle final

Arbitrages du directeur du 07/12 (23 h 10), traités dans l'ordre 1, 3, 4, 6, 2. Chaque correction a son essai, vu rouge
avant la correction. `npm test` : 678 essais, exactement les 4 échecs de la dette nommée (§ 3).

| Point | Cause reproduite | Correction | Essai | Commit |
|---|---|---|---|---|
| 1. J1-18, graine 8, tic 2 400 | le Tronc 6 n'a aucune cellule au champ 4 (toutes données au Tronc 3, de rang 2) : sa puce ne se touchait pas, la portée d'une structure ne comptait que ses cellules au champ 4 | la cellule de la puce compte dans la portée de la structure (`selectionner`, selection.js) | selection.test.mjs « une structure sans cellule au champ 4 … reste candidate par la cellule de sa puce » | 1e42426 |
| 1. J1-18, graine 9, tic 720 | le toucher en (51,66 ; 54,17), à 1,87 cellule du centre de F0, tombe sur une cellule du corps hors de la règle du disque (`gisementDe`, centres des cellules) mais dans le cercle dessiné (rayon 2,5 cellules) ; sur le corps il n'y a pas d'aimant, rien ne s'ouvrait | toucher le corps dans le cercle dessiné d'un flocon révélé appelle ce flocon (`floconDessine`, selection.js, utilisé par controle.js) | controle.test.mjs « toucher son corps dans le cercle dessiné d'un flocon révélé … » | 1e42426 |
| 3. « 4 flocons tenus » | la carte de fin comptait tous les flocons tenus, F0 compris | `floconsFin(vue)` (vue-ecran.js) lit le progrès et la cible de l'objectif ; principal.js s'en sert | vue-ecran.test.mjs « carte de fin : les flocons tenus sont ceux de l'objectif » | 98f4698 |
| 4. Conseils | le premier conseil disparaissait après 6 s sans Appel | un conseil a une fin infinie : il reste jusqu'à son événement (`effacer`) ou jusqu'au conseil suivant (qui le remplace, après 6 s au moins) ; un aparté le suspend, il revient ensuite (`reprise`) ; « atteint » garde ses 6 s (`CONSEILS_DATES`) | textes-eveil.test.mjs « un conseil ne s'efface jamais par minuterie … » et l'essai de rejeu réécrit (tolérance : la seule colonne « Effacé ») | 025fd95 |
| 6. evenements() | un premier appel tardif ne rend que la fin de la file | limite écrite (docstring de partie.js : exactement la fin de la file, au plus 256 événements plus ceux d'un tic) et essayée | partie.test.mjs « evenements() d'un premier appel tardif rend exactement la fin de la file (au plus 256 + un tic) » | 17bfe19 |
| 6. Loupe au doigt | jalon1.mjs lisait la loupe de sélection, pas la carte de lecture au doigt | `rapport.loupe` = carte de lecture ouverte au doigt ; `rapport.loupeSelection` à part | banc : j1-19 doigt, `"loupe":true` | 17bfe19 |
| 2. J1-21 | listes de `scene` neuves à chaque image ; surcouche et HUD redessinés à chaque image | `scene(…, { sortie })` réutilise ses listes et leurs objets (taches, flocons, épingles, cœurs, marques, lobes, contours, jetons) ; surcouche et HUD redessinés seulement quand une clé change (trames, version du contrôle, caméra, quart de seconde, vitesse, en jeu, fin de ligne, loupe ouverte) ; mesure séparée | lentilles.test.mjs « la scène réutilise ses listes (sortie) » | 95ce4ef, 86e783b |

**J1-18 rejoué (graines 1 à 12, `node tools/arene-ecran.mjs --passes`).** Graines 1 à 10 : carré, ouvrent 95 à 100 sur
100, atteints 100 sur 100 ; disque de même. Graine 11 : disque, 94 ouvrent sur 100 (l'essai par graine échoue, déjà publié
au § 9.1). Graine 12 : J1-15 échoue (puce de l'Avancée affichée 2,50 s à × 4, déjà publié). J1-16 passe sur les graines 1
à 12.

**J1-21 (substitut, PC, toile 1 052 × 903, profil mobile, cran 1, 262 144 agents).** `chronoImage` mesure deux fois : la
page telle qu'elle tourne (écran refait quand il change) et « forcé » (surcouche et HUD refaits à chaque image).

| Partie | Page : moyenne (pire) | pas | composition | attente de la carte | surcouche | HUD | Forcé : moyenne (surcouche) |
|---|---|---|---|---|---|---|---|
| Éveil scripté | 1,869 ms (2,392) | 0,031 | 0,038 | 1,73 | 0,061 | 0,009 | 3,386 (0,90) |
| Référence + joueur | 2,255 ms (2,625) | | | 2,07 | | | 4,375 (1,58) |
| Éveil, `&f=0` (131 072 agents, profil inférieur) | 1,927 ms | | | 1,758 | | | |
| Éveil, `&dpr=1` (toile 823 × 707) | 1,474 ms | | | 0,43 aux tics 600 à 1 200, puis 1,4 à 1,9 | | | |
| Témoin v1 | 0,85 ms | 0,042 | dessin 0,08 | 0,729 | — | — | |

Seuil : 1,3 × 0,85 = 1,105 ms. Après la réutilisation des listes et l'écran refait seulement quand il change, la surcouche
et le HUD ne coûtent plus que 0,07 ms ; l'attente de la carte (lecture d'un pixel après l'image) fait 93 % du temps de la
page et ne baisse pas avec le profil inférieur (1,758 contre 1,73 ms). Aucun profil ne tient le seuil : **J1-21 part au
bilan comme dette nommée**, chiffres ci-dessus. Le choix automatique du profil inférieur n'a pas été écrit dans la page :
il ne gagne rien au substitut (voir les refus du rapport).

**Banc complet sur 86e783b (`tools\banc.ps1`, branche `j1-banc`).**
- départ : `erreurs` vide, `commencer` vrai.
- J1-19 doigt (823 × 707) : commandes 1, 1, 1, 1, 0, 0 ; carte de lecture vraie aux 4 captures ; `"loupe":true` ;
  palier + puis − : 1 puis 0 ; × 4 ; tic 3 707, 157 cellules ; `erreurs` vide.
- J1-19 souris (1 280 × 720) : commandes 1, 1, 1, 1, 0, 0, 0 ; glisser droit : la vue passe de (52,5 ; 52,5) à
  (63,7 ; 59,5) sans commande ; tic 3 678, 196 cellules ; `erreurs` vide.
- J1-05b : graines 1 à 3, 280 secondes égales sur 280, 8 minutes sur 8 égales à Node.
- J1-22 : pilote 0,741 / 0,780 / 0,713 ms par tic ; pire tic de pilote 7,3 ms ; 1 184 cellules.
- J1-24 (`&essai=1`) : tic + pilote par image, moyenne 0,69 ms, pire seconde 1,11 ms ; au plus 2 tics par image ; vitesse
  effective 4,0 chaque seconde ; copie moyenne 1,34 ms, pire 7,9 ms ; gagnée au tic 3 611 ; `erreurs` vide.
- Captures regardées : `j1-19-doigt-060-lecture.jpg` (carte de lecture du flocon, bandeau « + 14 − 5 ± 0 ± 0 = + 9 »,
  ligne du carnet « Un de ses chemins épaissit »), `j1-19-souris-180-flux.jpg` (Flux, puces 1 et 2, « + 21 S repu »,
  « Flocons tenus 2/3 »), `j1-19-souris-360-simple.jpg` (vue simple, « Délié : 1 corps délié »), `j1-19-doigt-000-simple.jpg`.

**Laissé au directeur.**
- Point 5 et la table du § 3.3 : le cahier n'a pas été modifié dans ce tour. Ligne proposée pour `evenements(partie)` au
  § 3.3 : « Les événements depuis l'appel précédent, en objets complets `{ tic, type, ... }` (pour les outils). Le monde
  ne garde que ce qui n'est pas encore codé dans les trames, au plus 256 événements : un premier appel tardif rend
  exactement la fin de la file (au plus 256 événements plus ceux d'un tic) et `evenementsOublies(partie)` compte le reste.
  Un outil qui veut tout appelle `evenements()` avant le premier tic. Les gisements y portent leur numéro dans le lieu
  (§ 4.2). » Et au § 1.2 : le départ affiche « + 9 » (économie du corps).
- Conseils : lecture retenue de la règle « jusqu'à son événement ou jusqu'au conseil suivant » : un aparté (6 s) suspend
  le conseil, qui revient après ; le conseil daté « atteint » garde ses 6 s.

## 11. Corrections après le second contrôle

Arbitrages du directeur du 08/12 (1 h 00), traités dans l'ordre 1, 3, 4, 2. Le bloc du 07/12 (§ 10) reste valable.
`npm test` (lancé en quatre tranches de fichiers, chacune sous 2 min) : 682 essais, 678 passent, exactement les 4
échecs de la dette nommée (coupe d'une vraie boucle, famine 1 à 5, famine 1 à 20, trésor à deux nutriments).
`npm run verifier` : 115 fichiers, syntaxe correcte.

| Point | Cause reproduite | Correction | Essai (rouge avant) | Commit |
|---|---|---|---|---|
| 1. Allocation par redessin | l'essai sous `--expose-gc` comptait des octets de l'espace jeune à chaque redessin : listes et objets neufs, chaînes recomposées, doubles mis en boîte aux appels non insérés, et (après le placement des puces du point 4) une forme littérale `{ x, y, l, h }` qui prolongeait la forme `{ x, y, l }` des places de lentilles.js (160 octets par redessin dans `dessiner`, trouvés par bissection) | objets, listes et chaînes réutilisés ou précalculés dans `scene`, `lentilles.dessiner`, `modeleHud` et `hud.image` ; entiers (`\| 0`) ou objets passés à la place des doubles ; ordre des clés `{ l, h, x, y }` pour les boîtes | ecran-allocations.test.mjs « écran : un redessin alloue au plus 64 octets (2 000 redessins d'une vue d'Éveil réelle qui change) » ; l'aide `tests/aides/allocations-ecran.mjs` donne 30,36 octets par redessin, 0 ramassage | 4458de4, 8163be1 |
| 3. Deux gestes du carnet | 0 victoire sur 50 sans Appel vers une tache, 19 défaites sur 20 en ré-épinglant le flocon tenu (mesure du directeur) ; rien ne le disait au joueur | carnet.js, `gestes(vue, temps)` à chaque trame : « tache » sort quand aucun gisement révélé, non vide et non tenu n'existe et qu'une tache existe ; il s'efface quand une épingle ou une attente de jeton tombe dans le disque d'une tache hors d'un gisement. « tenu » sort quand une même épingle reste plus de 20 s (200 tics) sur un flocon tenu ; il s'efface quand cette épingle n'y est plus. Textes (textes/eveil.js), dans la voix du carnet (`carnet: true`, italique au HUD) : « Plus un flocon net de libre. Une tache, ça s'appelle aussi. » et « Ce flocon est déjà tenu. L'épingle peut aller ailleurs. » | textes-eveil.test.mjs « une tache, ça s'appelle … » et « ce flocon est tenu … après 20 s … » (20 s pile : rien ; 30,1 s : le conseil ; effacé quand l'épingle part ; la durée repart quand elle quitte le flocon) ; table du cahier et rejeu étendus aux deux conseils ; hud.test.mjs : voix « carnet » | 0454b37 |
| 4. Code mort | la branche « N flocons tenus » de la carte de fin ne servait plus depuis `floconsFin` | retirée ; `Flocons tenus min(tenus, cible)/cible` (le progrès peut sauter la cible à une même évaluation) | textes-eveil.test.mjs : 4 tenus pour une cible de 3 donnent « Flocons tenus 3/3 » | 2cf1355 |
| 4. J1-18, graine 20 | le Tronc (t 0) a ses cellules données à une Étoile (t 9) au champ 4 ; dans la loupe, Tronc et Étoile étaient à égalité de distance et l'ordre de la sélection prenait l'Étoile : le toucher visé sur la puce du Tronc ouvrait l'Étoile | `sousLeDoigt` (selection.js) : à égalité de distance, la structure dont la puce est la plus proche du doigt l'emporte | selection.test.mjs « une structure sans cellule au champ 4 … » : (36,5 ; 70,5) donne la structure 6, (42,5 ; 70,5) la structure 3 | 2cf1355 |
| 4. Puce « Tronc » sur la flèche de faim | la puce d'une première apparition se posait toujours au-dessus de sa cible, sans regarder la toile | `etiquettesScene(s, liste)` (lentilles.js) rend les boîtes posées de la flèche de faim, des marques et des étiquettes de Flux ; `pucesEcranDans` (hud.js) essaie dessus, dessous, droite, gauche et prend la première place dans l'écran qui ne couvre rien, sinon celle qui couvre le moins ; `data-place` au DOM | hud.test.mjs « la puce d'une première apparition évite les étiquettes de la toile (flèche de faim) » | 8163be1 |

**Point 3, politique « le plus proche, flocons tenus compris » rejouée** (`node tools/difficulte-proche.mjs --graines 1-50`,
carnet branché sur les trames, sans seuil) :

| Politique | Victoires | Wilson 95 % | Tic de victoire médian | Appels par partie (vers un flocon tenu) | Conseil « tache » sorti | Conseil « tenu » sorti |
|---|---|---|---|---|---|---|
| le plus proche, flocons tenus compris | 3 sur 50 (47 fins datées) | [2,1 ; 16,2] % | 3 760 | ≈ 231 (≈ 223) | 50 parties sur 50, médiane 53,9 s | 0 sur 50 |
| le plus proche, sauf flocons tenus (`--sauf-tenus`) | 50 sur 50 | [92,9 ; 100] % | 1 460 | ≈ 8 | 1 partie | 0 |

Ce joueur épingle un flocon tenu dont une cellule du corps occupe déjà la cible : l'épingle est atteinte dès la pose (le
jeton revient aussitôt) et ne reste jamais 20 s ; une sonde sur les graines 1 à 3 n'en voit aucune rester plus de 9 tics.
Le conseil « tenu », écrit comme l'arbitrage le demande (une épingle qui reste plus de 20 s), ne voit donc pas ce
joueur-là ; il voit le joueur qui pose une épingle sur un flocon tenu loin de ses cellules. Le conseil « tache » sort dans
les 50 parties.

**Point 4, J1-18 rejoué** (`node tools/arene-ecran.mjs --passes 1-20`, après 2cf1355). Le plan reste les graines 1 à 10.

| Graines | Carré (ouvrent / atteints) | Disque | Échecs |
|---|---|---|---|
| 1 à 10 | 95 à 100 / 100 | 96 à 100 / 100 | aucun |
| 11 | 95 / 100 | 94 / 100 | J1-18 (disque) |
| 12 | | | J1-15 (puce de l'Avancée, déjà publié) |
| 13 à 19 | 95 à 99 / 100 | 95 à 100 / 100 | aucun |
| 20 | 91 / 100 (88 avant) | 98 / 100 (89 avant) | J1-18 (carré) |

Graine 20 : il reste 9 touchers sur 100 en carré, qui tombent dans la loupe sur des cellules de l'Étoile (bruit du doigt) ;
ce n'est plus l'erreur de sélection.

**Point 4, puce et flèche au banc** (`tools\banc.ps1 -Script tools\banc\jalon1.mjs -Requete "mute&etape=puce"`,
823 × 707, densité 2, Éveil scripté graine 1) : aux tics 1 150, 1 200 et 1 250, la puce « Tronc » est posée « dessous »,
boîte [433, 358, 64, 48] ; `erreurs` vide. Capture `j1-puce-1150.jpg` regardée : « Cœur affamé → flocon » se lit en entier
au-dessus du trait, la puce Tronc est sous le trait sans le couvrir.

**Point 2, J1-21 en alternance** (`tools\banc.ps1 -Script tools\banc\substitut.mjs -Requete "mute&etape=abba&paires=7[&f=0|&dpr=1]"`,
sur 7695be7). La paire k joue v2 puis témoin si k est pair, témoin puis v2 sinon ; chaque passage recharge la page
(v2 : Éveil scripté, 120 tics, puis 90 images de chauffe et 60 mesurées ; témoin : v1 niveau 7, 90 images de chauffe et
60 mesurées) ; le rapport de la paire est v2 / témoin ; on juge la médiane des rapports contre 1,3.

| Profil | v2 (agents) | Rapports des 7 paires | Médiane | v2, image (ms) | Témoin, image (ms) |
|---|---|---|---|---|---|
| plein (mobile, cran 1, toile 1 052 × 903) | 262 144 | 2,827 ; 1,186 ; 2,153 ; 1,847 ; 2,762 ; 1,356 ; 2,543 | **2,153** | 1,877 à 2,31 | 0,785 à 1,857 |
| inférieur (`&f=0`, cran 0) | 131 072 | 2,945 ; 1,054 ; 2,582 ; 1,076 ; 2,513 ; 1,234 ; 2,594 | **2,513** | 2,073 à 2,48 | 0,825 à 2,152 |
| `&dpr=1` (cran 1) | 262 144 | 2,702 ; 0,958 ; 2,26 ; 1,053 ; 1,917 ; 0,928 ; 2,386 | **1,917** | 1,797 à 2,243 | 0,818 à 2,13 |

Les deux modes, publiés : le témoin a un mode bas (image 0,785 à 1,06 ms, attente de la carte 0,615 à 0,835 ms) et un
mode haut (image 1,23 à 2,15 ms, attente 1,04 à 1,92 ms). Dans les trois profils, le mode haut tombe sur les paires où le
témoin passe en premier (paires impaires), donc juste après un autre passage du témoin ; le mode bas sur les paires
paires, juste après un passage de la v2. Dans ce bloc, la v2 est restée entre 1,8 et 2,5 ms (attente 1,56 à 2,24 ms), sans que
cela prouve qu'elle n'a pas de mode bas : le troisième contrôle l'a vue entre 1,585 et 2,15 ms, et le rejeu sur bba8636 (§ 12)
montre un passage de la v2 au mode bas (0,525 ms, attente 0,407 ms, profil inférieur, paire 5). Rapport de la paire quand
le témoin est au mode bas : 1,92 à 2,95 ; au mode haut : 0,93 à 1,85.

Rapport des moyennes du bloc (moyenne des images de la v2 sur moyenne des images du témoin), à côté de la médiane des
paires : ce bloc sur 7695be7 n'a gardé que les rapports par paire et les fourchettes, pas les images de chaque passage ;
le bloc a donc été rejoué en entier sur bba8636 (mêmes appels, 7 paires par profil) et publié avec ses moyennes :

| Profil | Médiane des rapports (7695be7) | Médiane des rapports (bba8636) | Moyenne v2 (ms) | Moyenne témoin (ms) | Rapport des moyennes (bba8636) |
|---|---|---|---|---|---|
| plein | 2,153 | **2,404** | 2,019 | 1,247 | **1,619** |
| inférieur (`&f=0`) | 2,513 | **2,451** | 1,717 | 0,990 | **1,734** |
| `&dpr=1` | 1,917 | **2,188** | 1,831 | 1,125 | **1,627** |

Les profils ne déplacent pas la mesure : l'attente de la carte domine l'image dans tous les profils (v2 : 1,43 à 2,12 ms
d'attente sur 1,61 à 2,29 ms d'image au mode haut ; la surcouche et le HUD, 0,07 à 0,10 ms ; le pas et la composition,
moins de 0,13 ms). Diviser les agents par deux (profil inférieur) ou la densité (`dpr=1`) ne change ni la médiane ni le
rapport des moyennes au-delà de l'écart d'un bloc à l'autre.

Aucun profil ne tient 1,3 sur la médiane : **J1-21 part en dette nommée avec ces chiffres.** Le choix automatique du profil
n'a pas été écrit, l'arbitrage ne le demande que si un profil tient ; les images du profil inférieur n'ont donc pas été
jugées à côté du profil plein et de la v1.

**Passe complète du banc sur 7695be7 (`j1-banc`, `tools\banc.ps1`).**
- `jalon1.mjs` départ : `erreurs` vide, `commencer` vrai.
- J1-19 doigt (823 × 707) : commandes 1, 1, 1, 1, 0, 0 ; carte de lecture vraie aux 4 captures ; `"loupe":true` ; palier
  + puis − : 1 puis 0 ; × 4 ; tic 3 707, 180 cellules ; `erreurs` vide.
- J1-19 souris (1 280 × 720) : commandes 1, 1, 1, 1, 0, 0, 0 ; glisser droit : la vue passe de (52,5 ; 52,5) à
  (63,7 ; 59,5) sans commande ; tic 3 675, 173 cellules ; `erreurs` vide.
- J1-05b : graines 1 à 3, 280 secondes égales sur 280, 8 minutes sur 8 égales à Node.
- J1-22 : pilote 0,723 / 0,731 / 0,761 ms par tic ; pire tic de pilote 4,4 ms ; 1 184, 1 183, 1 184 cellules.
- J1-24 (`&essai=1|2|3`) : tic + pilote par image, moyenne 0,79 / 0,73 / 0,74 ms, pire seconde 1,01 / 0,90 / 0,97 ms ; au
  plus 2 tics par image ; gagnées aux tics 3 611 / 3 618 / 3 613 ; vitesse effective 4,0 chaque seconde, sauf une seconde à
  3,61 (essai 1) et une à 3,89 (essai 3) ; `erreurs` vide.
- `?mesure` court (`&court=1&tics=150`) : `PM1 2k1:1.95/6.30/12.1 2k2:7.62/12.3/12.4 2k3:10.2/16.5/17.3 5k1:11.3/18.3/18.6
  5k2:19.5/28.1/30.7 5k3:28.5/37.6/41.1 7k1:15.9/22.8/23.4 7k2:26.5/38.3/38.3 7k3:35.3/48.8/49.4 pil:2.09/3.60 img:.06/.20
  gov:1/2 flt:1 m1:601 m1:601`.
- puce : voir le point 4.
- `substitut.mjs` référence + joueur : page 1,601 ms en moyenne, pire seconde 2,298 ms (attente de la carte 1,476 ms ; elle
  tombe à 0,41 ms aux tics 3 000 et 3 600) ; forcé 3,123 ms.
- Éveil scripté : page 1,574 ms, pire seconde 1,92 ms ; forcé 2,687 ms.
- Témoin v1 niveau 7 : 0,775 ms (attente 0,699 ms).
- J1-23 : 5 063 cellules, K = 3 : tic moyenne 122,1 ms, p99 145,1, pire 149,3 (300 tics) ; pilote 9,4 ms ; image 8,6 ms.
- ABBA : le tableau du point 2.
- Captures regardées : `j1-puce-1150.jpg` (puce Tronc dessous, étiquette de la flèche entière), `j1-19-doigt-060-lecture.jpg`
  (carte de lecture du flocon, loupe sur la flèche de faim, ligne du carnet « Un de ses chemins épaissit. Tout passe par
  lui. »), `j1-19-doigt-360-flux.jpg` (Flux, « + 13 S repu », marques 1 et 2, « Flocons tenus 1/3 »),
  `j1-19-souris-180-flux.jpg` (Flux, « + 16 S repu »), `j1-19-souris-360-simple.jpg` (vue simple, « Flocons tenus 2/3 »).
  Halos, gradients et veines sont nets, les textes se lisent.

## 12. Corrections après le troisième contrôle

Arbitrages du directeur du 08/12 (3 h 30), points 1 à 5 dans l'ordre. Les blocs du 07/12 (§ 10) et du 08/12 à 1 h 00
(§ 11) restent valables sauf où celui-ci les remplace (le déclencheur du conseil « tenu »). Les points 1 à 4 ont été
commités par un premier correcteur avant un redémarrage du conteneur ; ils ont été vérifiés ici un par un : chaque essai
nouveau, posé sur le code d'avant son commit, échoue (sortie de `node --test` ci-dessous), et passe sur le code d'après.

| Point | Cause | Correction | Essai (rouge avant, vert après) | Commit |
|---|---|---|---|---|
| 1. Conseil « tenu » | le déclencheur du 08/12 à 1 h 00 (une épingle plus de 20 s sur un flocon tenu) ne se produit pas : une épingle posée sur une cellule du corps est atteinte à la pose ; 0 sortie sur 10 parties au contrôle | carnet.js compte les Appels de chaque trame : épingles nouvelles (numéro jamais vu), cibles en attente nouvelles des jetons, Appels atteints dès la pose lus dans l'événement `intentionAtteinte` (trame.js : `a3` porte désormais la cible). Le conseil entre au deuxième Appel sur un flocon tenu moins de 60 s (600 tics) après le précédent ; il s'efface au premier Appel vers une cible non tenue posé après son entrée, ou après 20 s (200 tics) sans Appel sur un flocon tenu ; il peut revenir (ni gardé dans les lignes sorties de la partie, ni dans la préférence locale) | textes-eveil.test.mjs « J1-16 : … « ce flocon est tenu » au deuxième Appel en moins de 60 s … » (sortie, effacement par un Appel ailleurs, effacement après 20 s, retour, fenêtre de 60 s, Appel ailleurs dans la même trame) ; trame.test.mjs (aller-retour avec `a3`). Sur le code de 4670ddb : « not ok » sur les deux fichiers | 22af683 |
| 2. Allocation, panneau ouvert | la carte de lecture, la question et la feuille refaisaient leur modèle (objets, listes, chaînes) à chaque redessin : 3 966, 3 047 et 1 493 octets par redessin au contrôle | ces panneaux sont relus dans des objets repris, leurs lignes gardées par la valeur affichée (tables écrites d'avance pour ce qui change à chaque trame) ; la feuille et la rangée de puces ne sont refaites que quand leur signature change ; le HUD réécrit ses textes dans un nœud de texte gardé | ecran-allocations.test.mjs, trois essais nouveaux (carte de lecture, question, feuille du cœur), au plus 64 octets par redessin en moyenne sur 2 000 redessins d'une vue qui change ; hud.test.mjs compare le modèle gardé au modèle neuf sur 300 trames réelles. Sur le code de 22af683 : les trois essais « not ok » | e489578 |
| 3. Conseil « tache » | « lire » (tic 600) remplaçait « tache » 6 s après sa sortie, même si personne n'avait appelé de tache | « lire » attend derrière « tache » tant qu'aucun Appel n'a visé une tache ; si « tache » cède à un autre conseil, il revient en tête de file dès que ce conseil s'efface | textes-eveil.test.mjs « J1-16 : … « tache » prime sur « lire » … (lectures 0) ». Sur le code de e489578 : « not ok » | 9b53079 |
| 4. Puce d'apparition | `recouvrement()` (hud.js) ne regardait que les étiquettes de la toile et les puces déjà posées | il compte aussi les places fixes du HUD que `modeleHud` lui passe : bandeau (addition, alterne, trésor), carte d'objectif, ligne du carnet (sa place affichée, sinon sa place par défaut), boutons de coin (lentille, temps, plus, moins), dans une liste reprise | hud.test.mjs « B2 : la puce d'une première apparition évite les places fixes du HUD (structure près du bas, flèche au-dessus) ». Sur le code de 9b53079 : « not ok » | bba8636 |
| 5. Rapport | § 11 : « la v2 reste dans un seul mode » sans preuve ; rapport des moyennes absent | § 11 corrigé : la phrase est retirée (le rejeu montre un passage de la v2 au mode bas) ; bloc ABBA rejoué sur bba8636 et publié avec la médiane et le rapport des moyennes ; les profils ne déplacent pas la mesure, l'attente de la carte domine | sans objet (document) | ce commit |

**Point 1, politique « le plus proche, flocons tenus compris » rejouée** (`node tools/difficulte-proche.mjs --graines 1-50`,
sur bba8636 ; le carnet lit chaque trame de la partie, comme la page qui l'appelle à chaque tic) :

| Parties | Victoires | Conseil « tenu » sorti | Tic de première sortie | Sorties de « tenu » par partie | Conseil « tache » sorti |
|---|---|---|---|---|---|
| 50 | 3 (47 fins datées), Wilson [2,1 ; 16,2] % | **50 sur 50** (seuil : 45) | 90 à 180, médiane 120 (9 à 18 s de jeu) | 26 à 49, moyenne 38,1 | 50 sur 50, médiane 54 s |

Ce joueur pose environ 231 Appels par partie, dont 223 sur un flocon tenu : le conseil sort tôt et revient chaque fois
qu'il s'est effacé (Appel ailleurs ou 20 s de silence sur les flocons tenus).

**Point 2, mesure des allocations** (`node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64
tests/aides/allocations-ecran.mjs 2000 [panneau]`, sur bba8636) : 22,52 octets par redessin sans panneau ; 42,99 avec la
carte de lecture ; 39,67 avec la question ; 49,53 avec la feuille du cœur ; 0 ramassage dans les quatre cas (seuil 64).

**Vérifications.** `npm test` (une seule exécution, 174 s) : 688 essais, 684 passent, 0 annulé, 0 sauté, exactement les 4
échecs de la dette nommée : « émergence : la coupe d'une vraie boucle est contournée … (5 graines) », « émergence :
famine … (graines 1 à 5) », « émergence : famine … (graines 1 à 20) », « trésor : à deux nutriments … base de
non-régression prise à 05807ab ». `npm run verifier` : 115 fichiers, syntaxe correcte.

**Passe complète du banc sur bba8636 (`j1-banc`, `tools\banc.ps1`, le PC du banc).**
- `jalon1.mjs` départ : `erreurs` vide, `commencer` vrai.
- J1-19 doigt (823 × 707) : commandes 1, 1, 1, 1, 0, 0 ; carte de lecture vraie aux 4 captures (tics 24, 663, 1 860,
  3 661) ; `"loupe":true` ; palier + puis − : 1 puis 0 ; × 4 ; tic 3 706, 180 cellules ; `erreurs` vide.
- J1-19 souris (1 280 × 720) : commandes 1, 1, 1, 1, 0, 0, 0 ; glisser droit : la vue passe de (52,5 ; 52,5) à
  (63,7 ; 59,5) sans commande ; lecture au survol vraie ; tic 3 679, 196 cellules ; `erreurs` vide.
- J1-05b : graines 1 à 3, 280 secondes égales sur 280 et 8 minutes égales sur 8 ; `erreurs` vide.
- J1-22 : pilote 0,711 / 0,679 / 0,678 ms par tic (seuil 1 ms) ; 1 186, 1 185, 1 186 cellules ; `erreurs` vide.
- J1-24 (`&essai=1|2|3`) : tic + pilote par image, moyenne 0,695 / 0,691 / 0,690 ms, pire seconde 0,836 / 0,847 /
  0,877 ms (seuil 4) ; au plus 2, 1 et 1 tic par image ; vitesse effective 4,0 chaque seconde ; gagnées aux tics 3 618 /
  3 618 / 3 603 ; `erreurs` vide.
- puce : aux tics 1 150, 1 200 et 1 250, la puce « Tronc » est posée « dessous », boîte [433, 358, 64, 48] ; `erreurs`
  vide.
- `substitut.mjs` référence + joueur : page 1,569 ms en moyenne, pire seconde 2,237 ms (attente de la carte 1,43 ms en
  moyenne) ; forcé 3,097 ms ; surcouche 0,069 ms, HUD 0,005 ms (page).
- Éveil scripté : page 1,315 ms, pire seconde 1,88 ms ; forcé 2,374 ms.
- Témoin v1 niveau 7 : 0,751 ms (attente 0,664 ms).
- J1-23 : 5 063 cellules, K = 3 : tic moyenne 116,6 ms, p99 155,6, pire 161,4 (300 tics) ; pilote 9,55 ms ; image
  8,94 ms.
- ABBA (`&etape=abba&paires=7`, `&f=0`, `&dpr=1`) : rapports des paires, plein 2,54 ; 1,104 ; 2,922 ; 0,923 ; 2,404 ;
  1,069 ; 3,068 — inférieur 2,814 ; 1,49 ; 2,491 ; 1,466 ; 2,451 ; 0,37 ; 2,676 — `dpr=1` 2,229 ; 1,005 ; 2,242 ; 1,047 ;
  2,188 ; 1,769 ; 2,484 ; médianes et rapports des moyennes au § 11 ; `erreurs` vide. J1-21 reste en dette nommée.
- Captures regardées : `j1-19-doigt-060-lecture.jpg` (loupe en pointillé sur la flèche de faim, carte de lecture du
  flocon lisible en entier, ligne du carnet en italique « Un de ses chemins épaissit. Tout passe par lui. ») ;
  `j1-19-doigt-180-flux.jpg` (Flux, « + 16 S repu », marques 1 et 3, puce Tronc, restes 345 S et 229 S lisibles) ;
  `j1-19-souris-360-simple.jpg` (vue simple, veines nettes, « Flocons tenus 0/3 » à 1:59 : cette partie à la souris
  n'a pas tenu ses flocons à temps, le geste du banc n'est pas un joueur) ; `j1-puce-1200.jpg` (puce Tronc sous le trait,
  « Cœur affamé → flocon » lisible en entier au-dessus, rien sous les places du HUD).

## 13. Corrections après le quatrième contrôle

Arbitrages du directeur du 08/12 (4 h 15), points 1 et 2. Les blocs précédents restent valables sauf où celui-ci les
remplace (la file du conseil « tache » du 08/12 à 3 h 30, point 3 ; le seuil des panneaux). Les quatre essais rouges de
la dette nommée sont intouchés.

| Point | Cause | Correction | Essai | Commits |
|---|---|---|---|---|
| 1. Conseil « tache » | la file du troisième contrôle perdait « tache » sur deux chemins (carnet.js de 846148f) : (a) un aparté le suspendait en posant une reprise, puis un conseil nouveau (souvent « lire ») entrait par `mettre()`, qui retire toutes les reprises ; (b) tache → tenu → lire : le retour exigeait `!courante.remplace`, et `retenue()` ne retenait « lire » que si « tache » était affiché. Reproduit avec la politique « le plus proche » et lectures 0 : « lire » sortait avant le geste dans 12 graines sur 12 | « tache » n'entre plus dans la file : c'est le conseil par défaut de la ligne. Tant que sa condition tient (aucun flocon net libre, une tache existe), qu'aucun Appel n'a visé une tache et qu'il n'est pas déjà connu d'une partie précédente, il prend la ligne dès qu'elle est libre ; un aparté et l'Appel atteint la gardent leurs 6 s ; un conseil sans fin (« tenu », deuxJetons, lentille, appel) la garde 6 s, puis cède à « tache » comme au conseil suivant (règle du contrôle final). « lire » attend le geste dès que « tache » est sorti ou que sa condition tient. Une ligne retenue sort à l'instant où elle est libérée (avant : à son arrivée dans la file, donc dans le passé) | textes-eveil.test.mjs « J1-16 : … « tache » est le conseil par défaut … (point 1 du quatrième contrôle, lectures 0) » : chemins (a) aparté puis « lire », (a') aparté puis conseil daté, (b) tache → tenu → lire avec des Appels répétés sur le flocon tenu, conseil sans fin, condition qui cesse puis revient, « tache » déjà connu, début exact de « lire » libéré. Sur le carnet de 846148f : « not ok » (« lire » au lieu de « tache ») ; les 13 autres essais du fichier passent avant et après | 729efaa, d0c6a5c |
| 2. Allocation des panneaux | sans objet : la limite écrite est de 128 octets ; aucune variante ne la dépasse | aucun changement du code de l'écran. Le harnais prend `--debut`, `--sur flocon`, `--souris`, `--court` | ecran-allocations.test.mjs : 14 variantes (sans panneau ≤ 64 ; carte de lecture au centre et sur F1, au doigt et à la souris ; question ; feuille ; trames 400 à 499 et 1 000 à 1 099) à 128, 0 ramassage, quatre processus à la fois (20 s). Il ne pouvait pas échouer d'abord : le code tient déjà la limite | 05dd92c |

Le premier commit du point 1 laissait « tenu » garder la ligne jusqu'à son effacement. Au banc (`tools/banc/tache.mjs`,
f20c91c), un joueur qui rappelle F1 toutes les 5 s ne l'efface jamais : « tenu » restait affiché de 61,5 s à la fin, sans
retour de « tache ». d0c6a5c le fait céder après ses 6 s ; « tenu » remplacé reste en cours et ne reprend la ligne
qu'après avoir été effacé puis être ressorti.

**Point 1, mesure sur 20 graines** (`node tools/difficulte-proche.mjs --graines 1-20 --lectures 0 --sans-tache
[--sauf-tenus]`, sur d0c6a5c, en 4 tranches ; fenêtre : de la première sortie de « tache » à la fin de la partie, puisque
la politique n'appelle jamais de tache) :

| Politique (lectures 0, sans tache) | « tache » sorti | Part de « tache » | Part de « lire » | Ce qui prend le reste |
|---|---|---|---|---|
| le plus proche, sauf flocons tenus | 20 sur 20, à 51,9 à 77,9 s | **0,793 à 0,941**, médiane 0,918 (seuil 0,60) | **0** dans les 20 | apartés, et 0 à 57,5 s de ligne vide où un flocon net redevient libre (la condition ne tient plus) |
| le plus proche, flocons tenus compris | 20 sur 20, à 51 à 75 s | **0,317 à 0,593**, médiane 0,442 | **0** dans les 20 | « tenu », 131 à 186 s par partie : ce joueur appelle un flocon tenu toutes les 3 s, et le bruit de ±2 cases fait tomber assez d'Appels hors du flocon pour effacer « tenu », qui ressort aussitôt (déclencheur du 08/12 à 3 h 30) ; 18 à 97 s de ligne vide |

Le seuil de 60 % tient pour la politique qui ne fait que l'erreur que « tache » corrige ; il ne tient pas pour celle qui
fait aussi l'erreur de « tenu », parce que les deux conseils se partagent la ligne comme les arbitrages le veulent
(« tenu » la prend 6 s à chaque sortie). La règle écrite (« tenu » peut prendre la ligne ; il peut revenir) ne laisse pas
monter « tache » au-dessus de 0,6 sur ce joueur sans retenir « tenu ». **À trancher par le directeur** : la mesure se
juge-t-elle sur la politique « sauf flocons tenus » (proposition : c'est elle qui isole le geste de « tache »), ou faut-il
une règle de plus (par exemple, « tenu » ne ressort pas plus d'une fois par 20 s tant que « tache » attend) ?

Le chemin du contrôle (politique « le plus proche » avec les taches, lectures 0, graines 1 à 12) : « lire » ne sort plus
avant le geste dans aucune des 12 graines (part 0) ; « tache » sort de 51 à 69 s, le geste se fait de 225 à 279 s (jamais
pour les graines 4 et 8), part de « tache » 0,131 à 0,456 (la même concurrence de « tenu »). La politique « le plus
proche, flocons tenus compris » (lectures 1, graines 1 à 50) donne toujours « tenu » 50 fois sur 50, premier tic 90 à
180, 3 victoires.

**Point 2, mesure des allocations** (`node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64
tests/aides/allocations-ecran.mjs 2000 [panneau] [--debut 400] [--sur flocon] [--souris] --court`, sur 05dd92c), octets
par redessin en moyenne sur 2 000 redessins, 0 ramassage partout :

| Variante | Trames 1 000 à 1 099 | Trames 400 à 499 | Seuil |
|---|---|---|---|
| sans panneau | 22,52 | 49,70 | 64 |
| carte de lecture au centre, doigt / souris | 42,99 / 42,99 | 71,37 / 71,37 | 128 |
| carte de lecture sur F1 (521 ; 353), doigt / souris | 107,88 / 107,88 | **124,93** / 123,63 | 128 |
| question « Remplacer quelle épingle ? » | 39,67 | 100,71 | 128 |
| feuille du cœur | 49,53 | 65,88 | 128 |

La pire variante (lecture sur F1, début de partie) est à 3 octets du seuil. Le diagnostic par étapes du harnais en donne
la cause : la carte sur un flocon refait sa ligne « Vu » (trois morceaux assemblés) chaque fois que le reste du flocon
change, c'est-à-dire à chaque trame au début de la partie ; le harnais passe une trame par redessin, la page une trame
pour six images. Les valeurs sont reproductibles à l'octet près d'une exécution à l'autre (le contrôle avait trouvé
107,876 sur F1, comme ici). Si une version de Node fait passer cette variante au-dessus de 128, la ligne « Vu » pourra
être écrite d'avance par classe et par reste, comme L_RESTE.

**Vérifications.** `npm test` en 8 tranches de `node --test` (sur d0c6a5c) : 700 essais, 696 passent, 0 annulé, 0 sauté,
exactement les 4 échecs de la dette nommée (coupe d'une vraie boucle, 5 graines ; famine, graines 1 à 5 ; famine,
graines 1 à 20 ; trésor à deux nutriments, base 05807ab). Le compte passe de 688 à 700 : l'essai nouveau de J1-16, et
ecran-allocations qui passe de 4 essais à 1 essai de 14 sous-essais. `npm run verifier` : 115 fichiers, syntaxe correcte.

**Passe complète du banc (`j1-banc`, `tools\banc.ps1`, le PC du banc).** Départ et J1-19 souris sur 05dd92c, J1-05b sur
f20c91c (le carnet seul a changé depuis, et ni l'un ni l'autre ne le lit), tout le reste sur d0c6a5c.
- `jalon1.mjs` départ : `erreurs` vide, `commencer` vrai.
- J1-19 doigt (823 × 707) : commandes 1, 1, 1, 1, 0, 0 ; carte de lecture vraie aux 4 captures (tics 24, 663, 1 859,
  3 656) ; `"loupe":true` ; palier + puis − : 1 puis 0 ; × 4 ; `erreurs` vide.
- J1-19 souris (1 280 × 720) : commandes 1, 1, 1, 1, 0, 0, 0 ; glisser droit : la vue passe de (52,5 ; 52,5) à
  (63,7 ; 59,5) ; lecture au survol vraie ; `erreurs` vide.
- J1-05b : graines 1 à 3, 280 secondes égales sur 280 et 8 minutes égales sur 8 ; `erreurs` vide.
- J1-22 : pilote 0,680 / 0,669 / 0,696 ms par tic (seuil 1) ; 1 185, 1 186, 1 185 cellules ; `erreurs` vide.
- J1-24 (`&essai=1|2|3`) : pire seconde 0,850 / 0,853 / 0,895 ms (seuil 4) ; au plus 2, 1 et 1 tic par image ; vitesse
  effective 4,0 ; gagnées aux tics 3 618 / 3 619 / 3 604 ; `erreurs` vide.
- puce : aux tics 1 150, 1 200 et 1 250, la puce « Tronc » est « dessous », boîte [433, 358, 64, 48] ; `erreurs` vide.
- mesure : `PM1 2k1:1.84/6.30/12.3 … 7k3:34.3/40.2/42.7 pil:2.03/3.20 img:.05/.20` ; `erreurs` vide.
- `tache.mjs` (nouveau ; au doigt, × 1, préférence effacée, F1 rappelé toutes les 5 s, ni lecture ni tache) : « tache »
  à 55,5 s (tic 565), « tenu » à 61,6 s, « tache » revenu à 67,6 s et affiché jusqu'à la fin (88 s) ; « lire » jamais ;
  `erreurs` vide.
- `substitut.mjs` référence + joueur : page 1,402 ms, pire seconde 2,342 ms (attente de la carte 1,273 ms) ; forcé
  2,804 ms ; surcouche 0,074 ms, HUD 0,005 ms. Éveil scripté : page 1,273 ms, pire seconde 1,832 ms. Témoin v1 :
  0,823 ms (attente 0,738 ms). J1-23 : 5 063 cellules, tic moyenne 116,0 ms, p99 147, pire 149,7 ; pilote 9,85 ms ;
  image 8,80 ms. ABBA (`&paires=2`) : rapports 2,743 et 1,227 ; J1-21 reste en dette nommée (aucun chiffre n'a changé
  de nature).
- Captures regardées : `j1-tache-tenu-626.jpg` (ligne du carnet « Ce flocon est déjà tenu. L'épingle peut aller
  ailleurs. » en italique, Flocons tenus 1/3) ; `j1-tache-retour-694.jpg` et `j1-tache-fin.jpg` (« Plus un flocon net de
  libre. Une tache, ça s'appelle aussi. » revenu, lisible en entier, rien sous les boutons) ; `j1-19-doigt-060-lecture.jpg`
  (loupe en pointillé, carte de lecture du flocon lisible en entier, aparté du premier Tronc) ; `j1-19-doigt-180-flux.jpg`
  (Flux, « + 16 S repu », marques 1 et 2, restes 337 S, 234 S et 31 S lisibles) ; `j1-19-doigt-360-simple.jpg` (« Cœur
  affamé → flocon », 1/3 à 1:59) ; `j1-puce-1200.jpg` (puce Tronc sous la flèche, étiquette de la flèche lisible, rien
  sous les places du HUD).

## 14. Corrections après le cinquième contrôle

Arbitrages du directeur du 08/12 (4 h 45), points 1 à 4. C'est le dernier bloc du lot C. Les blocs précédents restent
valables sauf où celui-ci les remplace. Les quatre essais rouges de la dette nommée sont intouchés, et J1-21 reste une
dette nommée acceptée (ABBA).

| Point | Cause (reproduite) | Correction | Essai | Commits |
|---|---|---|---|---|
| 1. Mémoire du conseil « tache » | carnet.js (1507784), `avancer()` : `retenir(courante.cle)` pour tout conseil affiché sauf « tenu », donc « tache » était retenu dès qu'il sortait. Reproduit : `difficulte-proche.mjs --graines 1-4 --lectures 0 --sans-tache --sauf-tenus --memoire partagee` sur une copie de 1507784 donne « tache » à 61,9 s en partie 1, puis jamais en partie 2, et 407,9 s de « lire » avant tout geste | « tache » n'est plus retenu à l'affichage. Seul son geste (un Appel vers une tache) est retenu, sous l'entrée `gesteTache` de la préférence `plasmode.v2.conseils`. L'entrée « tache » qu'écrivait la version précédente ne vaut pas geste et n'est plus lue : un navigateur qui l'a gardée (par exemple le profil du banc) revoit le conseil | textes-eveil.test.mjs, « J1-16 : … « tache » retenu seulement au geste : deux parties qui partagent la mémoire » : partie 1 sans geste, partie 2 où « tache » reste le défaut de 48 à 240 s sans jamais montrer « lire », geste qui fait sortir « lire » et retient `gesteTache`, partie 3 sans « tache », ancienne entrée « tache » ignorée. Avant la correction : « not ok » | 3f62c8c |
| 2. « lire » attend dès qu'une tache existe | `retenue()` ne retenait « lire » que si « tache » était déjà sorti ou si sa condition tenait. Reproduit sur la graine 14 (politique « le plus proche », taches comprises, lectures 0, copie de 1507784) : 6 s de « lire » avant le geste (« tache » à 66 s, geste à 246 s) | `retenue()` retient aussi « lire » tant qu'une tache existe sur la carte (lue à chaque trame, champ 8), si le geste n'est ni fait ni connu d'une partie précédente | même fichier, « J1-16 : … « lire » attend le geste dès qu'une tache existe … » : le chemin de la graine 14 (flocon net libre jusqu'à 66 s), une condition qui va et vient, « lire » qui sort au geste à 246 s, et qui sort à l'instant où il n'y a plus de tache. Avant la correction : « not ok ». Trois assertions d'essais plus anciens jouaient « lire » à 60 s avec les taches par défaut de la trame fabriquée : elles passent maintenant `taches: []`, sans rien perdre de ce qu'elles vérifiaient | 3f62c8c |
| 3. Seuil de 60 % | (arbitrage) | `difficulte-proche.mjs` juge le seuil (`seuil`, `decision`) quand on lui donne `--sauf-tenus --sans-tache --lectures 0`, et seulement dans ce cas. Il publie aussi `partTacheTenu` (« tache » + « tenu »), `lireAvantGeste`, et accepte `--memoire partagee` (des parties qui se suivent) | mesure ci-dessous | b510e52 |
| 4. Allocation, limite finale | aucune fenêtre ne dépasse les nouvelles limites (voir le balayage) : hud.image n'est pas modifié | batterie `tools/balayage-allocations.mjs` (hors npm test), qui balaie 7 variantes sur 17 fenêtres (200 à 1 800, par pas de 100). ecran-allocations.test.mjs garde les fenêtres 400 et 1 000 aux seuils de l'arbitrage (96 sans panneau, 256 avec un panneau) et prend ses variantes et ses seuils dans la batterie | ecran-allocations.test.mjs (14 sous-essais, 21 s). Il ne pouvait pas échouer d'abord, puisque le code tient déjà la limite | 15ed7db |

Le banc `tools/banc/tache.mjs` prend maintenant `&pref=partie2` (cee9899, fdb46cf). Sans ce paramètre, la préférence est
effacée, comme avant.

**Point 3, mesure sur 20 graines** (`node tools/difficulte-proche.mjs --graines 1-20 --lectures 0 …`, sur 3f62c8c +
b510e52). La fenêtre va de la première sortie de « tache » à son geste, ou à la fin de la partie.

| Politique (lectures 0) | Mémoire | « tache » sorti | Part de « tache » | « tache » + « tenu » | Part de « lire » | Décision |
|---|---|---|---|---|---|---|
| sauf flocons tenus, sans tache (**juge le seuil**) | neuve | 20 sur 20 | **0,793 à 0,941**, médiane 0,9155 | (sans « tenu ») | **0** | **passe** (seuil 0,6) |
| sauf flocons tenus, sans tache | partagée (20 parties à la suite) | 20 sur 20 | 0,801, médiane 0,912 | (sans « tenu ») | 0 | passe |
| flocons tenus compris, sans tache | neuve | 20 sur 20 | 0,317, médiane 0,4335 | **0,69**, médiane 0,8265 | 0 | (sans seuil) |
| flocons tenus compris, taches comprises | neuve | 20 sur 20 | 0,102, médiane 0,318 | 0,639, médiane 0,732 | 0 | (sans seuil) |
| flocons tenus compris, taches comprises | partagée | 1 sur 20 (le geste est fait dès la première partie) | 0,216 | 0,689 | 0 | (sans seuil) |

Dans toutes ces lignes, `lireAvantGesteMax` vaut 0. Graine 14, taches comprises, mémoire neuve : « tache » à 66 s,
geste à 246 s, 0 s de « lire » avant le geste (contre 6 s sur 1507784).

**Point 4, balayage** (`node tools/balayage-allocations.mjs --fenetres 200-700`, puis `800-1300` et `1400-1800` ; 57 s
par tranche avec 4 processus ; le code mesuré, hud.js et tests/aides/allocations-ecran.mjs, est le même qu'à 15ed7db).
Le tableau donne les octets par redessin, en moyenne sur 2 000 redessins. Les 119 mesures ont 0 ramassage, et toutes
passent.

| Variante | Pire fenêtre | Meilleure | Fenêtre 400 | Fenêtre 1 000 | Seuil |
|---|---|---|---|---|---|
| sans panneau | 68,04 (300) | 12,58 (600) | 49,70 | 22,52 | 96 |
| carte de lecture au centre, doigt / souris | 86,67 (300) | 28,12 (1 700) | 71,37 | 42,99 | 256 |
| carte de lecture sur F1, doigt / souris | 130,10 (500) | 56,82 (700) | 123,63 | 107,88 | 256 |
| question « Remplacer quelle épingle ? » | **177,71 (300)** | 28,40 (1 500) | 98,84 | 39,67 | 256 |
| feuille du cœur | 106,18 (1 600) | 22,67 (600) | 65,88 | 49,53 | 256 |

La pire valeur, celle de la question à la fenêtre 300, est à 78 octets de la limite. Le diagnostic (compteurs posés le
temps d'une mesure, puis retirés) en donne la source dans hud.image : la question reconstruit ses boutons de choix
(60 fois sur 2 000 redessins) et le bandeau ses jetons (40 fois). Ce sont des éléments neufs, avec leurs écouteurs,
chaque fois que la suite des épingles ou des jetons change dans les 100 trames de la fenêtre. Si une limite plus basse
était écrite un jour, ces deux listes pourraient garder leurs éléments, comme les puces d'apparition.

**Vérifications.** `npm test` en 8 tranches de `node --test` (sur fdb46cf, de 7 à 48 s chacune) : 702 essais, 698
passent, 0 annulé, 0 sauté, et exactement les 4 échecs de la dette nommée : coupe d'une vraie boucle (5 graines) ;
famine (graines 1 à 5) ; famine (graines 1 à 20) ; trésor à deux nutriments (base 05807ab). Le compte passe de 700 à
702, avec les deux essais nouveaux de J1-16. `npm run verifier` : 116 fichiers, syntaxe correcte (un de plus :
la batterie).

**Passe complète du banc (`j1-banc` à fdb46cf, `tools\banc.ps1`, le PC du banc).**
- `tache.mjs &pref=partie2` (au doigt, × 1, préférence posée à `["appel","deuxJetons","atteint","lentille","tache"]`,
  F1 rappelé toutes les 5 s, ni lecture ni tache) : « tache » à 51,7 s (tic 536), « tenu » à 58,6 s, « tache » revenu à
  64,6 s et affiché jusqu'à la fin (88 s) ; « lire » jamais ; `erreurs` vide.
- `tache.mjs` sans `&pref` (cee9899, préférence effacée) : « tache » à 55,5 s, « tenu » à 61,5 s, « tache » revenu à
  67,4 s ; « lire » jamais ; à la fin de la partie, la préférence vaut `["appel","deuxJetons","atteint","lentille"]`.
  « tache » n'a pas été retenu sans son geste, sur la vraie page.
- `jalon1.mjs` départ : `erreurs` vide, `commencer` vrai.
- J1-19 doigt (823 × 707) : commandes 1, 1, 1, 1, 0, 0 ; carte de lecture vraie aux 4 captures (tics 24, 660, 1 860,
  3 663) ; `"loupe":true` ; palier + puis − : 1 puis 0 ; × 4 ; `erreurs` vide.
- J1-19 souris (1 280 × 720) : commandes 1, 1, 1, 1, 0, 0, 0 ; glisser droit : la vue passe de (52,5 ; 52,5) à
  (63,7 ; 59,5) ; lecture au survol vraie ; `erreurs` vide.
- J1-05b : graines 1 à 3, 280 secondes égales sur 280 et 8 minutes égales sur 8 ; `erreurs` vide.
- J1-22 : pilote 0,694 / 0,682 / 0,694 ms par tic (seuil 1) ; 1 185, 1 186, 1 184 cellules ; `erreurs` vide.
- J1-24 (`&essai=1|2|3`) : pire seconde 0,856 / 0,926 / 0,862 ms (seuil 4) ; au plus 2, 1 et 2 tics par image ;
  vitesse effective 4,0 ; gagnées aux tics 3 600 / 3 617 / 3 603 ; `erreurs` vide.
- puce : aux tics 1 150, 1 200 et 1 250, la puce « Tronc » est « dessous », boîte [433, 358, 64, 48] ; `erreurs` vide.
- mesure : `PM1 2k1:1.88/6.90/13.0 … 7k3:34.0/40.5/41.0 pil:2.02/3.20 img:.05/.20` ; `erreurs` vide.
- `substitut.mjs` référence : page 1,848 ms, pire seconde 2,328 ms (attente de la carte 1,728 ms) ; forcé 3,506 ms ;
  surcouche 0,073 ms, HUD 0,007 ms. Éveil scripté : page 1,677 ms, pire seconde 1,973 ms. Témoin v1 : 0,788 ms
  (attente 0,706 ms). J1-23 : 5 063 cellules, tic en moyenne 115,7 ms, p99 138, pire 141,7 ; pilote 9,43 ms ; image
  8,37 ms. ABBA (`&paires=2`) : rapports 2,198 et 1,424. J1-21 reste en dette nommée.
- Captures regardées : `j1-tache-p2-fin.jpg` (partie rejouée : « Plus un flocon net de libre. Une tache, ça s'appelle
  aussi. » en italique, lisible en entier, Flocons tenus 1/3, taches visibles, rien sous les boutons) ;
  `j1-tache-p2-tenu-596.jpg` (« Ce flocon est déjà tenu. L'épingle peut aller ailleurs. ») ;
  `j1-19-doigt-060-lecture.jpg` (loupe en pointillé, carte de lecture du flocon lisible en entier, aparté du premier
  Tronc) ; `j1-19-doigt-180-flux.jpg` (Flux, « + 15 S repu », marques 1 et 2, restes 337 S, 234 S et 31 S lisibles) ;
  `j1-puce-1200.jpg` (puce Tronc sous la flèche « Cœur affamé → flocon », lisible, rien sous les places du HUD).
