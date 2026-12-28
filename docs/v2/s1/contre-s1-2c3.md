# Contre-épreuve de la tâche S1-2c3, Relier et le Cœur à la barre, les gestes directs, l'écran qui propose (décision 70 f)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2c3. Tête éprouvée : `claude/barre-ordres` = 80cab2bb ; rapport de l'auteur :
`lot-s1-2c3.md`. Copie propre : `/tmp/contre-s1-2c3` ; l'historique et les mutations se jouent dans des copies jetables. Tout est joué **sous
charge** (4 cœurs partagés, `nice -n 19`). Aucune mesure de temps.

**Verdict : tenu.** Chaque critère porté est reproduit, avec les commandes du rapport et sur d'autres tirages. 163-1 sous sa forme d'avant n'est pas atteint
à la souris, comme l'auteur le dit ; la décision 186 (g) l'a réécrit, et sa forme neuve est tenue aux trois tailles, sur 200 points par scène. Aucun défaut
bloquant ni majeur. Quatre mineurs (§ 5) et trois points au directeur (§ 6), dont un effet de 161 (k) à La lampe que le rapport ne dit pas.

## 1. Les critères

| Critère | Exigé | Rejoué ici | Verdict |
|---|---|---|---|
| 161-1, un essai par case de la table état × geste | aucun ordre perdu sans un mot | `gestes-s2c3` et `ordres-s2c3` verts (48 essais). Au hasard, plus de 20 000 glissers sur de vraies trames (quatre lieux, trois tailles, souris et doigt) : l'ordre qui part est celui que le ruban disait, 0 écart ; 0 geste perdu sans un mot | tenu |
| 161-2 et 161 (i), la barre pleine | rien ne bouge, ≥ 54 px, 0 coupé | 37 instants (13 à Premier contact, 24 au Détour) à 1400 × 966, 823 × 707 et 369 × 905 : 0 case bougée, plus petites 72, 56 et 56 px, 0 coupé, 0 qui défile, 0 chevauchement, 0 hors de l'écran, 0 cellule sous la barre, console vide | tenu |
| 161-3, S1-18 pour Relier et le Cœur | ≤ 3 à la souris, ≤ 4 au doigt, possible au clavier | mêmes comptes que le relevé : Relier 3, 3, 6 à 7, et 1 au glisser ; Cœur 3, 3, 6. Aussi à 390 × 844, taille que le rapport n'a pas (369 × 905) | tenu |
| 161-4, chaque ligne de (h), une fois par cause | cinq lignes vues, 0 redite | `propositions-s2c3.mjs --json` : 22 parties, sortie identique au relevé (d'abord 16, tenir 12, cœur 7, relier 5, route 4), 0 redite | tenu |
| 161-5, le joueur neuf | à lui | | non vérifiable ici |
| 161 (k), l'Appel sur une odeur suit le flocon, rien d'autre ne change | décision | `odeur-s2c3` vert. Au hasard, 30 parties, cinq lieux : 31 flocons révélés sous un Appel, 28 suivis tous justes ; les 3 autres étaient déjà pris par une autre épingle (gardé, 186 h) ; 30 journaux rejoués sur 30 donnent la même empreinte | tenu |
| 168 (e), [Mordre] dans la seconde | celles qui arrivent au contact | `ordre-164.mjs ratees --json` : identique au relevé, deux arrivent, deux propositions | tenu |
| 163-1, forme de 186 (g) | 98 sur 100, 200 points par scène | § 2 : 99 sur 100 au moins partout ; au sol nu, 0 Morsure et 0 feuille | tenu |
| 163-2, les ordres ratés du joueur neuf | 7 sur 7 | 7 sur 7 aux trois tailles | tenu |
| 164-1, un flocon et Azur sous le même doigt | 200 points : 0 Appel, une feuille, les deux ordres | **200** points par taille (le rapport en avait 100) : 0 Appel, 200 feuilles, 200 offrent les deux, aux trois tailles | tenu |
| 165-1, 390 × 844, palier de départ, 200 glissers | ≥ 95 Morsures sur 100 | fil mince 200, masse 200, front 196 (98 sur 100) | tenu |
| Allocations par image, Relier et Cœur armés | ≤ 96 octets | `ecran-allocations` : 19 essais sur 19 | tenu |
| L'automate à l'écran | 30 sur 30 | graines 1 à 10 des trois lieux : 30 sur 30, 0 ordre non décidé. Graines 11 à 20 : 29 sur 30 (§ 6, 1) | tenu |

## 2. 163-1 et 165-1, sur 200 points

`viser-163.mjs` VISER=points POINTS=200, puis VISER=glissers CRAN=0 POINTS=200. Un glisser sur la peau d'Azur : Morsures + feuilles des deux ordres, sur 200.

| Taille | Fil mince | Masse épaisse | Front au contact |
|---|---|---|---|
| 1400 × 966, souris | 199 + 1 | 200 + 0 | 182 + 18 |
| 823 × 707, doigt | 198 + 2 | 200 + 0 | 187 + 11 |
| 390 × 844, doigt | 197 + 2 | 200 + 0 | 183 + 15 |

Les Morsures seules au front (91, 93 et 91 sur 100) restent sous la borne d'avant 186 (g) ; le reste ouvre la feuille que 172 (b) demande. Les 5 points restants sur 1 800 sont des Appels que le ruban
annonçait : des pixels bleus dessinés à 2,26 à 2,39 cellules d'Azur, au-delà de `PORTEE_PEAU` (2,25). Un toucher ouvre la feuille d'Azur 198 fois sur 200 au moins.
À 1400 × 966, palier de départ, hors critère : 200, 198 et 187 Morsures sur 200.

## 3. Essais, suite complète, sondes et page

- **CI** au commit 80cab2bb, journal relu par `gh api` (course 51854596769, tâche 160315146129) : 3 660 essais, 3 654 verts, 6 rouges (773, 774, 978, 980, 981, 3375), **la dette nommée seule**, 0 sauté ; J2-43 b
  est vert. À 5aecb03f (course 51840037002) : 8 rouges, les six et les deux que le rapport nomme.
- **Rejoués ici** : 91 essais neufs sur 91 ; les 25 fichiers refondus, 330 sur 330 avec `sondes-s2c3` ; `npm run verifier` : code 0, 262 fichiers ; les 58 outils `mutations-*.mjs --verifier` : code 0 ; `verif-j3 --registre` : vert.
- **Essais avant le code.** 85 commits, les deux lignes de fin sur chacun. 29 couples rejoués, l'échec vu puis levé : bd6ef20e 6 échecs sur 8 ; 5484e4d7 37 sur 65 ; 5e703c63 21 sur 35 ; 34c630c0 17 sur 37 ; a28af8bc 2 ; les autres 1 chacun.
  L'essai de 7a1e26fa ne passe au vert qu'à 67705fa2. Trois exceptions : m3.
- **Diff lu ligne à ligne.** Aucun essai sauté, affaibli ni retiré : chaque essai refondu cite sa forme d'avant et sa décision. Aucun fichier de `src/logique/lieux/` ne change. L'écran ne lit que la trame. Tous les relevés
  versés, recomptés, donnent les nombres du rapport.
- **Au hasard, le doute** (Premier contact, graines 1 à 6, les deux peaux à 2,25 ou moins du doigt) : sur 1 733 glissers, 1 726 offrent les deux ordres, celui du ruban en premier ; 0 parti sans demander. Les 7 autres ont le doigt sur une pierre : m1.
- **Regardées** : cinq des seize captures versées ; rien que le § 5 du rapport ne dise déjà.

## 4. Mutations

Celles de l'auteur : **71 sur 71 prises** (`mutations-s2c3.mjs`, rejouées une à une). Le cahier n'en nomme aucune à ces critères.

Les miennes, 23, contre les six fichiers de la tâche, puis, pour celles qui leur échappent, contre 3 à 22 fichiers voisins (X11 : les six seuls) : 14 prises, 9 survivent.

| Mutation | Sort |
|---|---|
| Signes : le chemin de Route (X1), les flocons de Tenir (X2), les deux peaux du doute (X3), le bord de la tache (X4) | prises |
| Ordres : la rivale après le corps à corps au relâcher (X5) et sur le ruban (X6) ; l'étape « odeurs » avant les naissances (X7) ; une bulle devant [Mordre] (X8) | prises |
| Oublis : la demande survit à la Morsure (X14) ; la cible verrouillée garde son type (X15) ; [Appel ici] garde une cible prise entre-temps (X17) | prises |
| Bornes : 9 s au lieu de 6 (X18) ; la croix gardée 100 ms (X19) ; [D'abord] dit au premier vacillement (X21) | prises |
| **X9, X13, X20, X22, X23** | **survivent : m2** |
| X10 et X11, la liste du tic gardée par une copie ou une reprise ; X12, le meilleur compte d'avant ; X16, les comptes d'une partie rejouée | survivent, sans effet pour le joueur : la liste est vide entre deux tics (X10, X11) ; 0 partie sur 15 change (X12) ; rejouer recharge la page (X16) |

## 5. Défauts

**m1, mineur : le doigt sur une pierre, la Morsure s'ouvre sans [Appel ici].** `src/interface/controle.js`, `appelProche` (puis `encoreLibre`, `cibleAppelJusquici` de `portee-morsure.js`). 172 (b) 1 : « Jamais une Morsure sans bouton Appel ».
Aux portes de Premier contact (x ≈ 80, y 53 à 59), les deux peaux à 2,25 ou moins du doigt et la cellule sous le doigt un mur : la recherche part de ce mur et ne trouve rien. Au hasard, 7 fois sur 1 733 : 3 Morsures sans Appel, et 4 glissers que le ruban disait « Appel » refusés d'un « mur » sans que la Morsure soit offerte. Sur un autre tirage, 4 aperçus d'une Morsure sans [Appel ici], un Appel libre.

```js
// à la racine : node --input-type=module -e "…"
const { readFileSync } = await import('node:fs'), q = f => import(process.cwd() + '/' + f), { partieEcranJ2 } = await q('tools/arene-ecran.mjs'), { creerLecteur } = await q('src/interface/lecteur-trame.js');
const { doigt } = await q('tests/aides/viser-163.mjs'), L = JSON.parse(readFileSync('src/logique/lieux/contact.json', 'utf8')); let v = null;
partieEcranJ2('contact', 1, { duree: 2810, voir: w => { if (w.tic === 2800) v = creerLecteur().lire(w.proprio.buffer.slice(0)); } });
const D = doigt(v, { graine: 1, camera: { cx: 60, cy: 52, rayon: 50 }, genre: 'doigt', notions: [...L.notions, ...L.aides], taille: [823, 707] }), p = D.ecran(80.46, 58), o = D.glisser(D.ecran(56, 66), p);
console.log(D.proche(p, 1).d, D.proche(p, 2).d, v.jetons[0], o.trace.genre, o.etat.fantome, o.etat.appelIci);
// 80cab2bb : 1.73, 0.95, un Appel libre, « morsure », l'aperçu { mordre, 81, 57 }, et appelIci null
```

Attendu : partir de la cellule d'Azur que la Morsure vise quand le doigt est sur une pierre ; un essai à une porte.

**m2, mineur : cinq gardes sans essai.** Le code est juste ; ce que la mutation changerait :

| Mutation | Le code muté | Effet |
|---|---|---|
| X20 | `portee-morsure.js`, `contactPres` : [Mordre] seulement si la cellule touchée est à cinq cellules de l'endroit demandé (la forme d'avant a1c21d43) | la règle du couloir de 168 (e) se perd sans un rouge. Sur les quatre Morsures de 164-2, rien ne change |
| X13 | `intention.js`, `viserFlocon` : l'attrait n'est pas recalculé | l'épingle est sur le flocon, le corps pousse encore vers l'ancien point : 8 parties sur 15 changent |
| X22 | `odeur.js` : `sansTache` n'est plus lu | un Appel suivrait un flocon dont l'écran n'a montré aucune odeur (un seul, à La lampe) ; pas vu sur 15 parties |
| X23 | `odeur.js`, `dejaVise` : les cibles qui attendent la fin d'un verrou ne comptent plus | deux Appels finiraient sur un même flocon ; pas vu sur 15 parties |
| X9 | `propositions.js` : [Tenir] avant [Cœur] dans la table | de deux causes vraies ensemble, l'autre parle la première. Le rapport (§ 7, 8) ne dit pas non plus cet ordre |

Attendu : un essai pour chacune, X13 et X20 d'abord.

**m3, mineur : la règle « essai puis code » a trois exceptions que le rapport ne dit pas.** « Chacun a d'abord échoué, dans un commit à lui » (§ 3) : 6499ad54 porte du code et trois essais, dont un neuf ; 844e8185, du code et ses assertions ;
aucun essai n'échoue à 16066a0e avant a1c21d43 (la règle du couloir, X20). Attendu : la phrase corrigée, et l'essai de X20.

**m4, mineur : un commit hors tâche au registre.** `verif-j3 --taches` : 64 violations, contre 63 à c0c2d318 ; la neuve est 4b9bdea3 (« mutations-s2c3, A5 à A7 »), après 80af0afd où la ligne S1-2c3 s'arrête. Attendu : la ligne va jusqu'à 4b9bdea3.

## 6. Au directeur

Les points du rapport sont tranchés par la décision 186 (le 6 se lit dans ses points c et g). Trois points de plus.

1. **161 (k) change La lampe, et le rapport ne le dit pas.** L'Appel posé au bord de l'odeur du flocon riche (graine 11 : (58, 73), tic 1 801) saute sur le flocon quand il se révèle ((57, 78), tic 2 437). L'automate à l'écran, graines 1 à 20 :
   20 victoires et une médiane de 4 490 tics avant la tâche, **19 victoires et 4 950** après ; le changement naît à 880fcc62. Là où l'épingle suit ce flocon (13 graines), le lieu se gagne à 4 920 au plus tôt et le corps tombe à 135 à 218 cellules ;
   là où elle ne suit pas (7 graines), entre 4 420 et 4 590, avec 205 à 266 cellules. Le Scripté gagne toujours dix fois sur dix (J2-38), mais sept fois plus tard, de 350 à 550 tics. Les critères tiennent ; la leçon du lieu, attendre à côté,
   y perd peut-être. Proposition : garder la règle, puisqu'elle est dite à l'écran et qu'on rappelle son épingle ; regarder La lampe chez le joueur neuf ; et si elle le gêne, un Appel ne suit pas un flocon sous une lampe annoncée ou allumée.
2. **Six seuils des propositions ne sont pas au § 7, 9** : Route se tait sous 10 cellules de chemin (`ETAPE_MIN`), et passé 100 tics (`NEUF`) ; Relier cherche à 8 cellules de la coupe au moins (`ECART_COUPE`) ; Cœur veut un flocon à plus de 6 cellules
   (`LOIN_DU_FLOCON`) ; D'abord, deux Appels de 120 tics (`AGE_PARTAGE`) ; Tenir coupe le bras à 3 cellules (`RAYON_BRAS`). Proposition : garder ; ils sont raisonnables, et chaque ligne se voit dans les parties jouées.
3. **L'ordre des cinq lignes** (relier, cœur, tenir, route, d'abord) n'est pas celui de la table de 161 (h) et n'est écrit que dans le code. Proposition : garder, ce qui coupe et ce qui affame passent devant, et l'écrire au cahier.

## 7. Ce que je n'ai pas rejoué

La suite complète, lue dans la CI. La coupure de 408 à 96,5 tics au Détour, reproduite par la contre-épreuve de S1-2a3. Le couple d'ad9dd746 (allocations). La croix gardée d'une bulle, lue à l'essai et par X19, pas sur la page. Les autres outils de
mutations : leurs motifs seulement. Rendu logiciel, aucun lecteur d'écran, aucun joueur neuf.
