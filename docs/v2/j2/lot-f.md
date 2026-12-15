# Lot F « fantôme » — rapport

Cahier du jalon 2, § 6.3, § 3.3, § 7.6 ; critères J2-30, J2-31, J2-62. Branche j2-fantome, partie de la fusion du lot 0a
(69be445, commit de fusion 5807b95). Tous les chiffres viennent des commandes citées ; les temps de la machine cloud sont
pris hors de la fenêtre P12 et marqués « sous charge » ; ceux du banc sont marqués « substitut ».

## État du lot, en bref

- Tâches 1 et 3 faites : le fantôme passe par la jumelle (aucune restauration, aucune allocation au lancement), le complet
  rend au tic près ce que rend la partie, l'effet direct et l'écriture des champs 22 et 31 sont en place. 18 essais dans
  tests/fantome.test.mjs, tous verts.
- Tâche 2 faite pour les régions (couper, rendre, pousser, mordre, traiter ; marge ; bascule au complet ; φ figé), mais
  **J2-30 n'est pas tenu** : sur duelMiroir, aucun acte n'atteint 95 % à aucune marge (12, 16, 20) ; le dernier repli
  (région de 2 500 cellules) est sans objet, les régions de ces scènes comptant moins de 300 cellules.
- J2-31 : le temps de calcul du fantôme complet sous Node, disque de 7 000 cellules, est de 283 ms (médiane de 5, sous
  charge 0,03 → 0,11, hors fenêtre P12), sous le seuil de 1,5 s ; les assertions de comportement sont tenues.
- Tâche 4 : au substitut, le fantôme local d'une région de 1 000 à 1 500 cellules prend 2,6 s (disque de 4 000 cellules)
  et 4,5 s (7 000) de temps mural ; le repli 2 (30 tics) le ramène à 1,3 s ; le seuil de 0,6 s est manqué. La cause est
  mesurée : **le fantôme local coûte autant que le complet**, la jumelle jouant toujours tout le monde (au directeur).

## Fichiers et API

| Fichier | Statut | Rôle |
|---|---|---|
| src/jeu/fantome.js | souche de 0a remplie | lancerFantome, avancerFantome, resultatFantome, ecrireFantome, annulerFantome |
| tests/fantome.test.mjs | nouveau | 18 essais (tâches 1, 2, 3) |
| tests/aides/allocations-fantome.mjs | nouveau | l'essai d'allocation en processus à part |
| tools/fantome-local.mjs | nouveau (hors du tableau du § 7.6 : écart signalé) | mesure de J2-30 ; temps de J2-31 |
| tools/banc/fantome.html, tools/banc/fantome.mjs | nouveaux | le temps mural au substitut (J2-62, essai) |
| docs/v2/j2/lot-f.md | nouveau | ce rapport |

API (§ 3.3) :

- `lancerFantome(partie, commande, { mode = 'local', tics = 60, marge = 12, celluleMax = 1500 })` → la poignée de la
  partie (une par partie, resservie : un lancement remplace le précédent). Copie l'état dans la jumelle (copierDans ;
  avec la région en mode local), y soumet la commande (org 1) et joue les étapes du tic jusqu'aux commandes comprises,
  puis calcule l'effet direct sans simulation. La poignée porte `mode` (effectif), `statut` (1 local en calcul, 3 complet
  en calcul), `code` (code de la commande), `refus` (code de refus, 0 sinon), `region` (Uint8 × N), `regionCellules`
  (cellules vivantes de la région avant l'acte), `joues`, `tics`, `fini`, `jumelle`.
- `avancerFantome(poignee, budgetMs)` → `{ fini, progression }` : finit le premier tic puis joue par avancerJumelle, au
  moins un tic par appel, tant que le temps écoulé plus la moyenne glissante d'un tic tient dans budgetMs.
- `resultatFantome(poignee)` → `{ morts, chutes, addition : { revenu, entretien, pertes, echanges, surplus }, humeur }`,
  ou null tant qu'il n'est pas fini ou s'il est annulé.
- `ecrireFantome(partie, poignee)` → republierTrame(partie, { fantome }) : en calcul, l'effet direct (bits 0 et 1),
  statut, progression (millièmes), code, et dans le champ 31 le nombre de cellules ôtées et déliées ; prêt, ce qui meurt
  et tombe au pouls, statut 2, progression 1 000, l'addition et l'effet sur l'Humeur ; annulé, tout à zéro. Bits 0 et 1
  sur les cellules du joueur et les révélées seulement ; bit 2, la région du local.
- `annulerFantome(poignee)` : la partie n'a jamais été touchée.
- `FANTOME` : `{ tics : 60, marge : 12, celluleMax : 1500 }`.

## Essais (écrits d'abord, vus échouer, commis avant le code)

| Tâche | Commit des essais | Vus échouer | Commit du code |
|---|---|---|---|
| 1 | bcb3113 | 5 sur 6 (la jumelle resservie passait déjà sur la souche) | f08bcbe |
| 2 | 3b271e8 | 6 sur 6 | c64de06 |
| 3 | a4bbfe2 | 4 sur 6 (Humeur et rivales passaient : la tâche 1 neutralisait déjà l'étape des rivales) | 7811b43 |

Corrections d'essais, signalées :
- tests/aides/allocations-fantome.mjs (commit f08bcbe) : la chauffe passe de 2 000 à 4 000 lancements, comme
  tests/aides/allocations-jumelle.mjs de 0a (copierDans n'atteint zéro allocation qu'après environ 4 000 copies, mesuré) ;
  l'assertion (≤ 1 024 octets pour 200 lancements, aucun ramassage) est inchangée.
- Essai de l'effet direct (commit 2e708b9, entre les essais et le code de la tâche 3) : le témoin lisait le délié un tic
  après la commande ; composerCorps ne joue qu'une fois par seconde (tic ≡ 9 mod 10), le délié n'y apparaît qu'au calcul
  des corps suivant (vérifié : cellule 6889 déliée au tic 1 209, pas avant). L'essai lit maintenant le délié 10 tics après
  (hors du corps du cœur du joueur) ; l'ôté reste lu au tic de la commande. Le code n'a pas changé pour cela.

`node --test tests/fantome.test.mjs` : 18 essais, 18 réussis (16,8 s, sous charge).

`nice -n 19 npm test` (après le dernier code) : 787 essais, 782 réussis, 5 en échec, 0 sauté, 0 à faire. Les échecs : les
quatre de la dette (décision 31) — « émergence : la coupe d'une vraie boucle est contournée… (5 graines) », « émergence :
famine, à +180 s… (graines 1 à 5) », « … (graines 1 à 20) », « trésor : à deux nutriments, le cœur prélève chacun pour
lui-même… » — et « J2-01 c : une veine de D ≥ 0,25·Dmax sous Morsure contre un bord capillaire… », déjà en échec au point
de fusion de 0a (769 essais, 764 réussis, les mêmes 5 échecs), aucun fichier de ce lot n'y touche.
`npm run verifier` : « vérification : 145 fichiers, syntaxe correcte », code 0.

## Critères

### J2-30 Fantôme local — non tenu

Commande (par tranches de 10 graines, sous nice, sur une copie figée du code de c64de06 plus l'outil) :
`nice -n 19 node tools/fantome-local.mjs --scene <scène> --graines a-b --actes couper,etrangere,rendre,pousser,mordre,traiter --marges 12,16,20 --sortie f.json`,
puis `node tools/fantome-local.mjs --agreger f1.json …`. État : le tic 600 + hash32(graine, 3030) mod 1 801 ; un acte
refusé ou sans objet n'est pas un cas. Seuil : chaque terme à 10 % près du complet, ou à 1 S près sous 10 S, dans 95 % des
cas ; Wilson à 95 % ; 100 cas portés à 240 quand l'intervalle contient 0,95 (graines 101 à 240).

duelMiroir (graines 1 à 100 ; rendre étendu à 240) :

| Acte | Cas | Marge 12 | Marge 16 | Marge 20 | Région (marge 12 : moy., max) |
|---|---|---|---|---|---|
| couper | 100 | 80 % [0,71 ; 0,87] | 76 % [0,67 ; 0,83] | 77 % [0,68 ; 0,84] | 72, 208 |
| coupe étrangère | 97 (3 sans objet) | 63 % [0,53 ; 0,72] | 66 % [0,56 ; 0,75] | 67 % [0,57 ; 0,76] | 69, 210 |
| rendre | 212 (28 sans objet) | 90 % [0,85 ; 0,93] | 92 % [0,88 ; 0,95] | 94 % [0,90 ; 0,97] | 103, 220 |
| pousser | 76 (23 sans objet, 1 refus) | 8 % [0,04 ; 0,16] | 18 % [0,11 ; 0,29] | 29 % [0,20 ; 0,40] | 66, 87 |
| mordre | 97 (3 sans objet) | 46 % [0,37 ; 0,56] | 54 % [0,44 ; 0,63] | 62 % [0,52 ; 0,71] | 71, 206 |
| traiter | 100 | 70 % [0,60 ; 0,78] | 71 % [0,61 ; 0,79] | 71 % [0,61 ; 0,79] | 121, 263 |

contact (graines 1 à 100 ; couper et coupe étrangère étendus à 240) : couper 37 % [0,31 ; 0,43] à 12, 96 % [0,93 ; 0,98]
à 16, 100 % [0,98 ; 1] à 20 ; coupe étrangère 99,6 % [0,98 ; 1] à 12, 87 % [0,82 ; 0,90] à 16, 75 % [0,69 ; 0,80] à 20.
rendre, pousser, mordre, traiter sont refusés dans contact (notions fermées par la scène : 81, 99, 100, 100 refus).

Lecture : rendre et traiter sont des souches au lot 0a (tâches 6 et 7) ; leurs fantômes ne jouent donc qu'un pouls sans
acte, et l'écart y mesure le seul effet du φ figé. Pousser est le pire : la Poussée verse le trésor par le cœur, la matière
devrait se répandre dans tout le corps, et le φ figé hors du couloir la retient (Entretien surestimé, par exemple −15,5 S au
local contre −8,4 S au complet, graine 3) ; à marge 30 la région couvre tout le corps et l'écart tombe à zéro (essai à la
main, graine 3). Sans la remise de φ hors de la région après chaque tic (figer), essayé à la main sur 5 graines, tous les
actes sont pires. Replis du § 2.4 joués dans l'ordre : 12, 16, 20 ; la région de 2 500 cellules est sans objet ici.
Aucune marge ne tient tous les actes (contact : couper veut 20, la coupe étrangère veut 12). Les parties de l'expert (L)
ne sont pas encore livrées ; la mesure y reste à faire.

### J2-31 Fantôme, comportement — assertions tenues ; temps sous le seuil, sous charge

Assertions (tests/fantome.test.mjs) : pause sans tic de la partie, morts et chutes publiées au lancement (champ 22, avant
tout tic du fantôme), addition publiée dès qu'elle est prête (champ 31, statut 2), annulation qui laisse la partie
intacte (empreinte, tic, journal), seules les cellules du joueur et les révélées, rivales sans décision nouvelle (l'étape
des rivales n'est jamais appelée dans la jumelle ; une commande d'Azur déjà soumise s'y applique), au-delà de 1 500
cellules le complet avec sa progression, passage par la jumelle, jamais restaurerPartie. Le « second toucher confirme »
est à la page (I/C2) : le fantôme n'applique jamais la commande à la partie.

Temps : `nice -n 19 node tools/fantome-local.mjs --temps --cellules 7000 --fois 5 --part 0.78` → disque de 6 921 cellules
vivantes ; complet sans commande 533, 281, 282, 286, 283 ms, médiane **283 ms** ; local d'une coupe (région de 1 308
cellules) médiane 259 ms ; charge 0,03 puis 0,11. Seuil 1,5 s. Sous charge au sens du § 8 (hors fenêtre P12, pas de
témoin du J0 entrelacé : le J0 n'a pas de fantôme). Le temps mural au PC n'a pas été pris (voir Limites).

### J2-62 Fantôme local au substitut — essai fait, seuil manqué (jugé par C2)

Banc (PC de bureau, Chrome sans tête, profil du substitut : ralenti × 4, 823 × 707, densité 2, tactile), commit beffae4 :
`powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\fantome.mjs -Page tools/banc/fantome.html -Requete "mute&etape=…" -Largeur 823 -Hauteur 707`.
Mesure : du lancement (premier toucher) à l'addition peinte ; partie en pause ; à chaque image, budget = max(8 ms, période
de l'image − rendu), la période étant la médiane de 30 intervalles requestAnimationFrame relevés avant l'acte.

| Étape | Actes | Régions | Mural : pire, médiane | Calcul moyen | Budget moyen par image | Rendu moyen |
|---|---|---|---|---|---|---|
| d4000, 60 tics | 10 coupes | 1 045 à 1 453 | 2 907 ms, 2 619 ms | 2 617 ms | 17,4 ms | 0,18 ms |
| d4000, 30 tics (repli 2) | 10 coupes | 1 045 à 1 453 | 1 356 ms, 1 278 ms | 1 258 ms | 17,3 ms | 0,19 ms |
| d7000, 60 tics | 10 coupes | 1 053 à 1 492 | 4 785 ms, 4 453 ms | 4 431 ms | 17,2 ms | 0,27 ms |
| duel, 60 tics | 2 de chaque type | 52 à 131 | 242 ms (couper), médianes 77 à 90 ms | 96 ms | 17,4 ms | 0,24 ms |

Chiffres « substitut ». Les lieux 2 à 4 (Le détour, Premier contact) n'existent pas encore : l'essai prend le disque (les
notions, fermées par la scène, sont ouvertes dans la jumelle seule) et duelMiroir. Repli 1 (région de 1 000 cellules) :
sans effet attendu sur le temps, le coût ne dépendant pas de la région (mesuré sous Node : local 259 ms contre complet 283
ms sur 7 000 cellules ; 166 contre 165 ms sur 4 000). Repli 2 : 1,3 s, manqué. Repli 3 (deux temps, jusqu'à 1,5 s) : tenu à
4 000 cellules avec le repli 2 (pire 1,36 s), manqué à 7 000 (4,8 s à 60 tics). Le repli 2 n'a pas été rejugé par J2-30.

## Écarts et Divergences

- tools/fantome-local.mjs n'est pas dans le tableau des fichiers du cahier ; il porte la mesure de J2-30 et le temps de
  J2-31. Il copie hash32 de src/v2/reseau.js (alea.js ne l'exporte pas) pour tirer le tic de chaque graine.
- tools/banc/fantome.html ouvre les notions dans la jumelle de l'essai (la scène disque les ferme toutes) : état fabriqué
  pour le banc seul.
- Le verrou du banc n'a pas été écrit avant le premier essai (duel) : l'écriture a été refusée par l'outil (mode
  d'écriture manquant) et l'essai était déjà parti ; le verrou lu disait « libre » depuis 10 h 54. Il a été écrit avant les
  trois essais suivants et remis à « libre » après.
- Aucune Divergence avec le cahier n'est ouverte ; J2-30 et J2-62 sont manqués, voir Au directeur.

## Choix de ce lot (au directeur)

1. Une poignée et une jumelle par partie, resservies : lancer un fantôme remplace le précédent.
2. regionCellules compte les cellules vivantes (tout organisme) de la région avant l'acte ; la bascule au complet se fait
   au-delà de celluleMax, ou si l'acte n'a pas de région (commande nulle, épingle introuvable).
3. Régions : marge par la distance du § 0 (chanfrein 5-7), murs seuls bloquants, cellules étrangères franchissables pour
   les couloirs ; couloir de pousser : chemin cœur → épingle dilaté de 3 + marge ; mordre : de la cellule du joueur la plus
   proche de la cible ; traiter : le corps de la rivale.
4. φ figé : bordFige de 0a dans le solveur, et φ remis à sa valeur du lancement hors de la région après chaque tic (les
   étapes tissu, veines et croissance le récrivent).
5. Addition : variation des cumuls exacts du bilan de l'organisme 1 (Revenu, Entretien, Pertes, Échanges) sur les tics
   joués, ramenée au pouls (× 60 / tics) ; Surplus, leur somme.
6. Effet sur l'Humeur : variation de l'Humeur des rivales (ou de la seule cible) sur le pouls du fantôme, toutes causes.
7. Effet direct : bit 0, cellules qui changent de propriétaire à l'étape des commandes ; bit 1, cellules reliées à un cœur
   avant et plus après (pas ouverts), et la branche rendue d'un rendre (structure par numéro ou par id).
8. Le refus d'une notion fermée, publié sans organisme (org 0), compte comme refus du joueur s'il nomme sa commande.
9. Champ 31 en calcul : les nombres de cellules de l'effet direct dans « meurent » et « tombent », l'addition à zéro.

## Au directeur

1. **J2-30 manqué après tous les replis.** Proposition : au profil téléphone, jouer le fantôme complet tant que le monde le
   permet (le local n'économise rien, voir 2), ou faire du local une vraie simulation restreinte (étapes du tic bornées à
   la région) au lot 0a ; la tolérance de J2-30 resterait alors à rejuger. Pour pousser, la région du cahier (couloir)
   paraît trop étroite par nature : proposer le corps entier du joueur et la marge.
2. **Le local ne coûte pas moins que le complet** : copierDans avec région ne fige que φ ; toutes les étapes jouent tout le
   monde. Le repli 1 (région de 1 000 cellules) ne peut donc rien gagner. Proposition : décider si la restriction des
   étapes à la région revient à 0a (src/logique) ; sans elle, J2-62 ne tient qu'avec des mondes petits.
3. **J2-62** : avec le budget de D8 amendée, le PC du banc obtient environ 17,3 ms par image, mais un tic ralenti × 4 du
   disque de 4 000 cellules prend environ 43 ms : un tic par image, 60 images, 2,6 s. Proposition : juger les lieux 2 à 4
   dès que L les livre, puis le repli 3 si leur taille le permet.
4. rendre et traiter sont des souches au lot 0a (tâches 6 et 7) : leur J2-30 est à refaire quand elles sont livrées.
5. Dette héritée : J2-01 c échouait déjà au point de fusion de 0a (cinquième échec de npm test, en plus des quatre de la
   décision 31). Un tic de jumelle juste après copierDans alloue environ 296 octets (domaine de 0a) ; le fantôme l'évite
   en finissant ce tic dans avancerFantome.

## Limites

- J2-30 mesuré sur duelMiroir et contact seulement ; les parties de l'expert (L) restent à mesurer.
- Le temps mural du fantôme complet au PC (J2-31, publié, sans seuil) n'est pas pris : le banc a servi au substitut.
- Les temps cloud sont hors fenêtre P12 (« sous charge »), sans valeur de verdict.
- Aucun essai au banc sur des régions de 1 000 à 1 500 cellules pour mordre, traiter, pousser (aucune scène n'en fournit).
