# Lot 163 b : l'écran dit la vraie cause (décision 163 du cahier du J3, § 0.45, points f à k)

Le quatrième joueur neuf (`neuf-s1-1-d.md`) bat Azur deux fois sur deux, et ne connaît la vraie cause que de 64 % des coups reçus : trois fois
sur cinq, un mot faux de l'écran l'a trompé. Ses deux parties, graines 13 et 14 de Premier contact, sont rejouées ordre par ordre dans les essais
(`tests/donnees/neuf-d-contact-13.json` et `-14.json`, `tests/aides/rejeu-neuf.mjs`) : chaque point est jugé sur ce qu'il a vécu.

## Ce qui change

- **(f) Azur coupée sait qu'elle ne mange plus.** Sous `conduite: 1`, ses vivres se comptent au corps qui porte son cœur le moins nourri, comme
  l'objectif. Ce que mange un lambeau tranché ne la nourrit plus, ni dans sa conduite, ni dans le champ 51. La ligne du carnet devient vraie des deux
  causes : « Azur a faim : elle cherche un flocon. Prends-lui la place, tranche son bras, ou presse son cœur. » (avant : « Azur a presque vidé son flocon… »,
  faux d'une coupe).
- **(g) « Rompu ici : Morsure » ne se dit que d'une Morsure** posée sur le joueur à 6 cellules ou moins. Sinon « Rompu ici : usé au contact d'Azur » (cause 7 de
  l'événement 61 ; la souche est lue autour de la cellule morte). Les autres mots, vérifiés au rejeu : « coupe d'une rivale » suit bien une coupe d'Azur, « Passage fermé ici » (graine 13,
  2:03) est un corps délié de 2 cellules sans rupture, « capillaire trop fin » une atrophie.
- **(h) Un flocon de plus se voit.** Quand un flocon qu'il n'avait pas nourrit le cœur d'Azur, la condition dit 6 s « Un flocon de plus : encore 325 S », dans
  la couleur d'alerte ; la première fois qu'il est neuf, le carnet dit « Azur a trouvé un autre flocon : attendre ne l'affamera pas. Tranche son bras ou prends-lui la place. » La barre est vide au
  plus haut vu, monte à 80 % quand ses vivres baissent, et le dernier cinquième compte les 6 s (`src/interface/vivres-azur.js`).
- **(i) Un lambeau d'Azur se dessine éteint.** La trame porte la marque (`SAT_LAMBEAU`, −1 à la satisfaction du champ 2) sur les cellules montrées d'un corps
  d'Azur qu'aucun de ses cœurs ne tient ; la peau les met au gris de la faim, avec le sol peint de la même souche autour d'elles. L'anneau « Azur », sa bulle et son toucher se posent
  sur le corps vivant. Sous `conduite: 1` seulement.
- **(j) La carte de victoire dit ce qui a compté**, une ligne : « Ce qui a compté : ta coupe de 2:18 (− 501 S pour Azur). », « ta Morsure de… », ou « Ce qui a compté : tu
  tenais 2 flocons qu'elle visait. » (`src/interface/ce-qui-a-compte.js`). La marque « gagné sans couper ton corps » devient « sans coupe dans ton propre corps ».
- **(k) « Cœur affamé » ne se dit que d'un cœur qui a faim** : Trésor vide et corps qui ne gagne rien, à l'étiquette comme à la feuille. En route sans flocon révélé : « Ton cœur
  cherche à manger ». L'étiquette rentre toute à l'écran, même quand le cœur est au bord.

## La garde de (f)

`tools/sondes/plans-contact.mjs`, 20 graines, parties entières (`releves/163-plans.jsonl`), avant (793778c) et après :

| Joueur | Avant | Après | Exigé |
|---|---|---|---|
| attendre | 1 | **1** | 2 au plus |
| attendre3 | 4 | **5** | 5 au plus |
| vivres | 19 | **19** | 12 au moins |
| trancher | 13 | **13** | 10 au moins |
| assaut | 11 | **11** | 10 au moins |

- Politique d'écran : **20 sur 20** (10 sur 10 aux graines 1 à 10), entre les tics 2 280 et 4 860 (`node tools/sondes/merci-contact-v1.mjs --graines 1-20 --joueurs ecran --json`,
  `releves/163-ecran-contact.jsonl`).
- J2-38 : **10 sur 10**, tics 2 640 à 4 560 (`node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-10`, `releves/163-j2-38-contact.jsonl`).
- Rejoué en entier sur 41601f1, parce que le toucher d'Azur a changé après la première mesure : mêmes parties, ligne à ligne. Depuis, seule la place d'un appel a bougé dans la trame (741bcee), qui écrit les mêmes nombres.
- **attendre3 est à sa borne**. Rien n'est cassé, mais il n'y a plus de marge.

**Les parties de référence de Premier contact.** Le Scripté, graines 1 à 10 : 2, 4, 5 et 6 gardent leur empreinte ; 1, 3, 7, 8, 9 et 10 changent, tard, après qu'une
coupe a séparé Azur en deux corps : c'est là que ses vivres ne se comptent plus pareil, donc que ses Appels changent. Le tic de la victoire est le même partout sauf à la graine 8 (3 780, puis 3 600). J3-110
ne demande pas de relivraison (`node tools/verif-j3.mjs`, 26 critères verts).

**Les autres lieux ne changent pas d'un octet** : l'Éveil, Le détour, La lampe, Le dédale et Carmin, graines 1 et 2, jusqu'à 6 000 tics, dix parties aux mêmes
empreintes que 793778c (`node tools/sondes/empreintes-s1c.mjs <dossier> --lieux eveil,detour,lampe,dedale,carmin --graines 1-2 --duree 6000`, `releves/163-empreintes.jsonl`).

## Critères

- **163-4 : atteint** (ci-dessus).
- **163-5 : atteint à la graine 14, pas à la graine 13** (`node tools/sondes/cause-163.mjs . --json`, `releves/163-cause.jsonl` ; avant : `163-cause-avant.jsonl`).

| Partie rejouée | Sa coupe | Ses vivres | « Azur a faim », avant | après | Exigé |
|---|---|---|---|---|---|
| graine 14 | 2:57 | 1 177 → 145 S | jamais | **0 s après**, jamais plus tôt | 3 s au plus |
| graine 13 | 2:18 | 727 → 226 S | 131,2 s après | **13,4 s après** | 3 s au plus |

À la graine 13, il lui reste 226 S sous son cœur, et sa faim commence à 200 S (162 c). Aucun seuil ne tient les deux parties : la graine 13 demande 220 S au moins (à 3 s de
la coupe), et à 217 S la graine 14 aurait faim avant la sienne, en mangeant. C'est une règle à ajouter, pas un nombre : voir « Au directeur ».

## Le coût du lambeau éteint (sous charge)

`node tools/sondes/cause-163.mjs . --cout --json --contre=<copie de 793778c>`, puis l'inverse, deux fois chacun, image contre image sur le même monde
(`releves/163-cout-lambeau.jsonl`) :

| Partie | Images | Trame, médiane | écart après − avant | Peau, médiane | écart après − avant |
|---|---|---|---|---|---|
| graine 13 | 1 747 | 0,48 à 0,52 ms | + 0,003 ms | 1,90 à 1,94 ms | − 0,005 ms |
| graine 14 | 1 627 | 0,46 à 0,51 ms | + 0,004 ms | 1,68 à 1,73 ms | − 0,017 ms |

L'écart est la moyenne des quatre passes, chacune la médiane des différences image contre image. Rien de mesurable au-delà de deux centièmes de milliseconde. Une première forme, écrite dans la
boucle du sol, coûtait 0,03 à 0,18 ms : elle est partie dans une passe à elle, qui ne lit que les lambeaux.

## Preuves

- Essais écrits et vus en échec avant le code, commis seuls : `vivres-coeur-163` (6), `usure-163` (4), `vivres-azur-163` (7), `lambeau-163` (8), `compte-163` (6), `coeur-faim-163` (6).
  Échecs vus : « 690 S pour 150 », « cause 5 pour 7 » et quatre « Morsure » sans une Morsure, « 0 pour 400 » à la barre, « 0,75 pour − 1 » à la trame du lambeau, « + 'Cœur affamé' / - 'Ton cœur cherche à
  manger' ».
- Refondus, chacun avec sa forme d'avant et la décision 163 en note : `coeur-155`, `hud` (B2) et `lentilles` (B3), « Cœur affamé » ; `rupture-s1` et `ressenti-s1`, la septième cause ; `textes-j2`, une ligne
  de plus ; `coeur-azur-s1`, la ligne de la faim. `lambeau-163` a refait un de ses propres cas (aadc504, puis b27474c).
- `tools/sondes/mutations-163b.mjs` : **48 mutations, toutes prises**. Trois ne changeaient rien au jeu à la première passe ; elles sont refaites, et l'une d'elles a montré une condition de trop, ôtée. Les motifs de
  `mutations-157` (F4, F5) et `mutations-162` (A4, A5) suivent le code ; tous les outils passent `--verifier`.
- Les nombres du rejeu sortent de `tools/sondes/cause-163.mjs` ; les deux outils ont leur fumée (`tests/sondes-163b.test.mjs`).
- La CI a trouvé une vraie faute : le tic allouait 47 664 octets pour 26 528 permis (`perf-j2`, J2-43 b ; rejoué ici, 3 fois sur 3). Un appel de plus dans `ecrireJ3` retardait son
  optimisation. Il part maintenant de `ecrireVivres` : 14 536 à 19 792 octets sur 14 mesures ; la base (e3cfe3a), 15 400 à 18 856 (741bcee).
- **La vraie page** (Chromium, 1400 × 966, 823 × 707, portrait 390 × 844) : les deux parties rejouées jusqu'à leur carte de fin, un ordre donné à la main à
  chaque taille, console vide. Dix-sept captures regardées (`captures/163b/`). Quatre défauts vus là, et corrigés : « Azur a presque vidé son flocon » d'un flocon
  plein ; un lambeau éteint au milieu, encore bleu au bord ; l'anneau « Azur » posé sur le lambeau ; « Ton cœur cherche à manger » au ras du bord en portrait.

## Écarts

- **La raison de (i) ne tient pas** : « comme un corps délié du joueur l'est déjà ». Il ne l'est pas : la satisfaction de ses cellules déliées reste entre 0,80 et 0,94, et la peau les dessine vives.
- L'anneau, la bulle et le toucher d'Azur évitent le lambeau : la décision ne le demandait pas, mais l'anneau disait « Azur » sur ce qu'on venait d'éteindre.
- La coupe de 2:18 vaut − 501 S, pas − 507 : la décision citait un compte fait à la main. Une coupe qui prend moins de 100 S n'est pas dite : c'est ce qu'Azur mange de toute façon.
- Quand le cœur du joueur a une flèche, « Ton cœur → ce qui te nourrit » (157 e) reste.
- Une partie reprise d'une sauvegarde ne sait plus ce qui a compté avant la reprise.

## Au directeur

1. **163-5 à la graine 13.** Proposition : Azur a faim aussi quand une baisse en une fois lui prend plus de la moitié de ses vivres (100 S au moins), jusqu'à ce qu'elle ait regagné 100 S. Pas livrée :
   c'est une règle neuve. Mesurée sur une copie (`releves/163-faim-moitie.patch`, `releves/163-faim-moitie.jsonl`) : faim **0 s après la
   coupe aux deux graines**, jamais avant ; la table garde les mêmes nombres (1, 5, 19, 13, 11 ; une seule partie sur cent change, « trancher » graine 9), la politique d'écran 20 sur 20 et J2-38 10 sur 10, sans une partie
   différente. L'état qu'elle demande (deux nombres par rivale) reste à déclarer pour la sauvegarde, et ses essais à écrire.
2. **attendre3 à 5 sur 5** : le prochain changement de sa conduite peut casser la borne.
3. **Portrait 390** : la ligne de l'objectif y est un texte fixe (« Azur : 6 s sans flocon, ou tuée »). Ni « Un flocon de plus », ni « Azur a faim », ni la barre ne s'y lisent ; seul le carnet le dit. C'était déjà
   vrai. Proposition : la condition vivante à la place du texte fixe, dans la barre d'ordres.
4. **Le corps délié du joueur** : lui donner la même marque éteinte.
5. **Étiquettes qui se couvrent** : « Azur vient manger ici » passe sur « d'abord » ou sur « ta cellule tombe… », et « 6 S » sur « Rompu ici : usé au contact d'Azur ». Le défaut est ancien ; Azur a faim plus tôt, il se voit plus souvent.
   Rien de touché ici : `lentilles.js` est aussi dans la barre d'ordres.
6. « Ton cœur affamé avance seul… » (Le dédale) ne vérifie pas la faim. Proposition : « Ton cœur avance seul… ».

7. **Un essai intermittent à nommer dans la dette** : le même J2-43 b, sur l'autre scène, `duelMiroir`. Une fois sur quatre environ, le tic y alloue 59 à 68 Kio au lieu de 24 à 29, pour 48 permis. Ce n'est pas de ce
   lot : 4 fois sur 16 sur la base (e3cfe3a), 7 sur 32 ici (`node --expose-gc tools/alloc.mjs --scene duelMiroir --chauffe 2000 --tics 5000 --profil 0`), et la CI de `j3` l'a vu aussi (123beef). Il a fait
   échouer la CI du dd578fe ; le même code y passait au 741bcee.

## Ce qui n'est pas fait ici

- 163-1 à 163-3 : le lot sœur. 163-6, le joueur neuf : après la réunion des deux lots.
- La lampe et l'acte II n'ont pas `conduite: 1` : ni vivres au cœur, ni lambeau éteint, ni barre neuve.
