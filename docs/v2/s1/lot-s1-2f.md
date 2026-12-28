# Tâche S1-2f du sprint S1 : la réunion de T2a

Branche `claude/t2a`, partie de 006afbaa, où la barre d'ordres (S1-2c3) et les causes (S1-2e) venaient d'être fusionnées. La tâche écrit la décision 186 (cahier du J3, § 0.68), points (a) à (g) et (i), et cherche ce
que les deux branches disaient chacune de leur côté et qui se contredit une fois réuni. **Aucune règle du monde ne change.** Mesures prises sous charge (4 cœurs partagés, `nice -n 19`).

## En bref

| Avant | Maintenant |
|---|---|
| « 31 pas · 62 S, 31 s », pour un cœur qui n'avait que 15 S et mettait plus d'une minute | « 31 pas · 62 S, tu en as 15 · environ 1 min 20 » |
| Un cœur envoyé quelque part : ni flèche, ni mot ; sa fiche disait « ton cœur ne reçoit rien » | La flèche suit son chemin : « Ton cœur va où tu l'envoies : 12 pas » |
| « Trop loin pour mordre », alors que dix-sept Morsures sur dix-neuf mordaient en 15 s | « Ton corps y arrive : elle mordra d'ici 15 s », dès 0,30 S annoncés |
| « Ton Appel s'use dans 0:15 : ce bras s'use contre un reste d'Azur » | « Ton Appel s'éteint dans 0:15 : ce bras s'use contre un reste d'Azur » |
| Au carnet, toujours : « Ton Appel vers l'est s'est épuisé : rien n'y mène » | « Ton Appel vers la droite s'est éteint : une plaie l'arrêtait », la dernière cause que son étiquette a dite |
| [D'abord] offert sur un passage déjà plein ; une première rencontre comptée vue sans l'être au téléphone | [D'abord] gris, avec sa cause ; la bulle se montre à la place des propositions |

| Critère | Demandé | Mesuré | |
|---|---|---|---|
| 186-1, la durée annoncée | 27 sur 30 à 20 % près | **29 sur 30** si le joueur ne donne plus d'ordre ; **18 sur 30** quand l'automate continue à jouer | **tenu comme l'aperçu le suppose, pas en pleine partie** (§ 3) |
| 186-2, « elle mordra d'ici 15 s » | 9 sur 10, sur 40 au moins | **91 sur 99** (92 %) | tenu |
| 186-3, un glisser sur la peau d'Azur | 98 sur 100, trois tailles, 200 points par scène | 197 à 200 sur 200 par scène, **1 790 sur 1 800** ; 10 Appels | tenu à 98 sur 100 ; « jamais un Appel », lu à la lettre, **non** (§ 7, 2) |
| 186-4, aucun « s'use » d'une épingle | 0 | 0 | tenu |
| 186-5, la CI de la tête finale | la dette nommée seule | 94cc9e0b, tête finale de cette tâche : la dette nommée seule, six échecs sur 3 820 | tenu (lu à S1-2d) |

## 1. Les commits

| Essais vus échouer, puis code | Contenu |
|---|---|
| 43b2d2f9 puis 36c456fc | (i) les parties des joueurs neufs, Azur y rejouant ses ordres |
| 049bccd3, 143f7b0a puis 9ec8a957 ; 5ab7f47e puis d9f4909b ; d279d917 puis 6a4ad232 ; 343cf086 puis e92efe06 | (a) et (b), puis trois manques vus sur la vraie page |
| d1a48655 puis 5b2c7aa9 | (c) |
| 0e17a303 puis 0b72bd41 | (d) et (e) |
| 3677748c puis a469b43a | (f) |
| fe8ccfa7 puis 8156b388 | (g), les fumées, les 45 mutations, les relevés du jugement |
| 31f90915 puis 7346f9f8 ; 58e2e722 puis 33f11655 ; 0cb3cf91 puis d2546035 | trois contradictions de la réunion |
| 53dd6f7f, 80f6deac | l'automate d'écran ; une mêlée qui allouait trop |
| d3b5ae55, 2e3c600f, e3f88def, a084a517, 59af5389 ; 73e3b079 ; eddf8ee8 | essais refondus ; deux essais de plus pour deux mutations survivantes ; la sonde de 186-1 |

## 2. Ce qui est fait

**(a) Le prix et la durée.** L'aperçu joue déjà l'ordre dans une copie de la partie ; elle continue maintenant jusqu'à l'arrivée, trois minutes au plus, en comptant les pas payés. Tant qu'elle calcule : « 62 S au plus,
tu en as 15 · durée en calcul ». Au-delà : « plus de 3 min ». S'il n'arrive pas : « il n'arrivera pas : ce bras se retire avant ». **Vu sur la vraie page** : à 390 × 844, la ligne passait derrière les boutons d'ordre ;
la bande de l'aperçu la dit elle-même (6a4ad232), et la durée ne s'y coupe plus en deux (e92efe06).

**(b) Le cœur envoyé.** Le champ 52 porte aussi le chemin d'un déplacement ordonné, par les fonctions de sa marche, avec une marque (`CM_ORDONNE`). Le champ 11 garde la faim. Pendant l'ordre, la faim ne s'annonce plus et
la proposition de rapprocher le cœur se tait. **Vu sur la vraie page** : « Trésor plein : dépense-le (Déplacer le cœur) » restait sous « Trésor 12 / 15 S », le cœur déjà en route ; corrigé (d9f4909b).

**(c) La Morsure qui arrive.** Le mot change à 0,30 S annoncés, le seuil de la décision. Réglage sur dix-neuf parties des graines 1 à 40 : ajouter une marge de temps ou de sucre n'améliorait rien. L'ordre des boutons
ne change pas.

**(d) Une épingle s'éteint, un bras s'use.** Étiquettes, aide, bulles et carnet. À trois tailles et sur cinq scènes, chaque étiquette garde la même forme, longue ou courte, qu'avec l'ancien mot. Les côtés se disent
comme on les voit : « vers la droite », non « vers l'est ». Un Relier dont l'écran ne sait pas encore le passage ne dit plus « 0 cellule sur 0 ».

**(e) La dernière cause.** Le carnet reprend la dernière cause écrite sur l'épingle, au passé. « Rien n'y mène » ne reste que si aucune n'a été dite.

**(f) Quatre petites choses.** [D'abord] est gris sur un Relier plein, avec sa cause. La bulle d'un Relier se ferme quand le passage s'ouvre (vu au Détour, graine 1). Au portrait, une première rencontre se montre à la place des
propositions. Une case bat cinq secondes, non six.

**(i) Les parties des joueurs neufs.** Leurs quatre parties (graines 13, 14, 21 et 22) se rejouent avec les ordres d'Azur relevés sur les versions qu'ils ont jouées, 793778c et 0686d939. Un essai compare toutes les
cellules tous les dix tics : aucun écart, jusqu'à leur fin (tics 3 147, 3 027, 4 601 et 3 381). **Aucune règle du corps ne les fait diverger** : il n'y a donc aucune décision à citer.

**(h)** Rien n'est touché aux points gardés tels quels.

### `src/logique`

Trois fichiers changent, pour (b) seulement : `coeur.js` (deux fonctions en lecture), `trame-format.js` et `trame.js` (le champ 52). **L'état du monde est le même à l'octet, tic par tic**, entre 006afbaa et 9ec8a957, sur huit
parties et 43 995 tics, dont une où le joueur mène son cœur. Aucun de ces fichiers n'a changé depuis. Commande : `node tools/sondes/etat-identique.mjs <copie de 006afbaa> <copie>`.

## 3. Les critères

**186-1.** Une seule mesure, graines 61 à 90, jamais lues avant ; dix durées annoncées par lieu.

| | Premier contact | La lampe | Le dédale | Total |
|---|---|---|---|---|
| À 20 % près, sans autre ordre du joueur | 9 sur 10 | 10 sur 10 | 10 sur 10 | **29 sur 30** |
| À 20 % près, l'automate continuant ses Appels, ses coupes et ses Morsures | 5 sur 10 | 5 sur 10 | 8 sur 10 | **18 sur 30** |
| Cas à part : aucune durée annoncée | 1 | 10 | 2 | 13 |

Le raté est à la graine 66 : 312 tics annoncés, 462 vécus. L'aperçu ne peut pas savoir ce que le joueur ordonnera ensuite : un Appel de plus prend le sucre dont les pas ont besoin. À La lampe, deux cœurs
marchaient encore après six minutes et trois ne sont pas arrivés. Des treize cas à part, sept disaient « il n'arrivera pas », et aucun n'est arrivé ; six disaient « plus de 3 min » : deux sont arrivés après plus de trois minutes, un marchait encore
à six minutes, trois se sont arrêtés en route.
`node tools/sondes/duree-coeur-186.mjs --lieux contact,lampe,dedale --graines 61-90 --par 10 --joue --json` ; relevé : `releves/s2f-duree-coeur.jsonl`.

**186-2.** Une seule mesure, graines 61 à 90, 29 parties : 99 promesses, 91 tenues dans les 15 s. Huit fausses, dont deux dans la même partie (graine 75). Par tiers des graines : 31 sur 33, 29 sur 34, 31 sur 32.
Dans l'autre sens, « Trop loin » est dit à tort 35 fois sur 838. `node tools/sondes/morsure-arrive-186.mjs --graines 61-90 --points 4 --json` ; relevé : `releves/s2f-morsures.jsonl`.

**186-3.** La vraie page, 200 points de la peau bleue par scène. « Tient » : le glisser donne ce que le ruban disait, ou la feuille des deux ordres. Un Appel, posé ou demandé, ne tient jamais, même quand le ruban
l'annonçait.

| Tiennent, sur 200 | Fil mince | Masse épaisse | Front au contact |
|---|---|---|---|
| 1400 × 966 | 200 | 198 (2 Appels) | 200 |
| 823 × 707 | 199 (1 Appel) | 199 (1 Appel) | 200 |
| 390 × 844 | 199 (1 Appel) | 197 (3 Appels) | 198 (2 Appels) |

Les dix manques sont les dix Appels. Tous tombent sur un pixel bleu à plus de 2,25 cellules d'Azur, la portée où sa peau se vise (`PORTEE_PEAU`), et le ruban y disait « Appel ». Au sol nu : aucune Morsure, aucune feuille d'Azur,
sur 1 800 points. **Sous l'ancienne forme de 163-1**, qui comptait les Morsures : 96, 98 et 93 sur 100 à 1400 × 966 et 90 au front de 823 × 707 (S1-2c3, 100 points) ; ici 199, 183 et 181 sur 200, puis 177 au front de 823 × 707. Le reste ouvre la feuille des deux
ordres. `viser-163.mjs`, `VISER=points POINTS=200`, aux trois tailles ; relevé : `releves/s2f-points.jsonl`.

**186-4.** `tests/mots-186.test.mjs` lit plus de 500 phrases que le jeu écrit et tous les textes de `src/interface` : aucune ne dit « s'use » ni « s'est épuisé » d'un Appel, d'une Route ou d'une Morsure.

**186-5.** La CI de 006afbaa avait 41 échecs. Celle de eddf8ee8 en avait huit sur 3 808 : la dette nommée, au complet (coupe de tronc contournée, vraie boucle, exploration clairsemée, deux famines du tiers lointain, trésor à
deux nutriments), et deux essais à refondre, `affichage-s2c2` et `textes-j2`, refondus depuis (a084a517, 59af5389). **La tête finale, 94cc9e0b, n'a
que la dette : six échecs sur 3 820** (lue à S1-2d). Après elle, 4ba48a18, réunie avec S1-2g et S1-2h, avait la dette et deux fumées cassées par S1-2g (`mutations-s2e`, `arret-183`), réparées par a7c9d374 ; 88e83fba, la dette et « J2-43 b », cassé par S1-2d et réparé par e590fe62 ;
4eb4b001, la dette seule, six échecs sur 3 860. La CI de eddf8ee8 a duré 55 min 49 s, sur une limite de 60 : la machine y était
36 % plus lente qu'à 006afbaa, essai par essai ; les essais neufs y ajoutent deux minutes de calcul, soit une demi-minute à peu près.

**Mutations.** `tools/sondes/mutations-s2f.mjs` : 45 sur 45 prises (`releves/s2f-mutations.jsonl`). Deux survivaient d'abord, B6 et R4 ; un essai de plus les prend chacune (73e3b079). Aucune ne touche `arret.js`,
confié à une autre tâche (décision 187). Tous les autres outils `mutations-*.mjs` passent `--verifier`.

## 4. La réunion : ce qui se contredisait sans conflit de git

Corrigé, chacun avec son essai :

- « Coupe d'Azur dans 3 s » s'écrivait sur « Azur dévore ton cœur dans 5 s » : la seconde annonce se pose au-dessus.
- La bulle de S1-2c3 disait « Ton cœur a faim ici » d'un cœur à 30 S, quand son étiquette disait, depuis 181 (a), « Peu de sucre arrive ici ». Elle dit maintenant « Peu de sucre arrive ici : rapproche ton cœur du flocon ».
- Au portrait, une fiche ouverte, la ligne du carnet monte sur la carte et s'écrivait sur les mots de la mêlée : ils évitaient sa place d'en bas. Vu sur la vraie page.
- « Rapproche ton cœur » et « ton cœur ne reçoit rien », pendant que le cœur allait où le joueur l'envoyait.
- Les causes écrites de S1-2e et les mots de S1-2c3, ensemble, faisaient allouer 26 370 octets par image en pleine mêlée ; 3 234 maintenant (seuil 9 600).
- L'automate d'écran, qui joue comme un joueur, ne savait pas lire la loupe qui s'ouvre au toucher d'Azur.

Vu, et laissé, car les deux phrases sont vraies ensemble : la proposition [D'abord] avec « il attend du sucre » ; la proposition [Mordre] avec « Azur lui barre le passage ».

## 5. Les essais refondus

Chacun cite sa forme d'avant et la décision, sur place : `affichage-s2c2`, `arret-183`, `automate-ecran-lieux-j2`, `aveux-s2c2`, `captures-s2c2`, `causes-184`, `coeur-155`, `coeur-saut-156`, `ecran-s1f`, `etiquettes-163`, `faim-coupee-164`, `fantome-acte2`,
`feuilles-acte2`, `gain-172`, `gardes-164`, `odeur-s2c3`, `ordres-s2c3`, `propositions-s2c3`, `ressenti-s1`, `sondes-163b`, `sondes-164`, `sondes-s1`, `sondes-s2c3`, `textes-j2`, `usures-172`, `vivres-azur-163`. Aucun n'est retiré ni sauté, aucun seuil
n'est recalé. À lire de plus près : `usures-172`, dont la carte d'essai passe de 260 à 280 px, parce que « s'éteint » est plus long que « s'use ». Deux journaux de parties sont refaits, parce que l'Azur d'aujourd'hui
n'y arrivait plus au même point : `s1-2c2-merci-g1.json` et `s1-2f-coeur-merci-g10.json` (graine 5 avant).

## 6. Les captures (`docs/v2/s1/captures/s1-2f/`)

Vraie page, rendu logiciel, console sans erreur ni avertissement à chaque scène, aucun texte coupé. Dix-sept images, toutes regardées. `viser-163.mjs`, `VISER=captures186 PARTS=abdef`, sauf la dernière ligne, ouverte à la main au
Détour. Un texte en couvre un autre à deux scènes, au portrait seulement : « Azur vient manger ici », sous l'Objectif et les boutons de zoom (§ 7, 6).

| Fichier | Ce qu'on y lit |
|---|---|
| `1400-`, `823-`, `390-a-prix-et-duree.jpg` | « 29 pas · 42 S, tu en as 15 · environ 1 min 30 » : dans la fiche, et au portrait dans la bande, au-dessus de [Confirmer] |
| `1400-`, `823-`, `390-b-coeur-ordonne.jpg` | La flèche tout le long du chemin : « Ton cœur va où tu l'envoies : 26 pas » ; plus de « Trésor plein : dépense-le » |
| `1400-`, `823-`, `390-b-feuille-coeur.jpg` | La fiche du cœur dit la même chose, sous « Pourquoi » |
| `1400-`, `823-`, `390-d-s-eteint-dans.jpg` | « Ton Appel s'éteint dans 0:08 : il attend du sucre » |
| `1400-`, `390-e-s-est-eteint.jpg` | Au carnet : « Ton Appel vers le haut à droite s'est éteint : il attendait du sucre. » |
| `1400-`, `390-f-premiere-rencontre.jpg` | La bulle d'une première rencontre ; au portrait, à la place des propositions |
| `1400-f-dabord-gris.jpg` | Un passage ouvert et plein : [D'abord] et [Poussée] gris, chacun avec sa cause |

Les mots neufs sont passés une fois par `design:ux-copy` : rien à changer. Il note « durée en calcul », seul mot d'attente, à garder court.

## 7. Au directeur

1. **186-1 en pleine partie.** 18 sur 30 quand le joueur continue à jouer. Proposition : garder « environ » et la durée telle quelle, puisqu'elle dit vrai de l'ordre seul. L'autre choix serait de redire la durée sur l'étiquette pendant la marche ;
   je ne l'ai pas fait, le mot de (b) n'en parle pas.
2. **« Jamais un Appel » (g).** Dix Appels sur 1 800 glissers, tous sur le halo bleu, plus loin d'Azur que `PORTEE_PEAU`, et tous annoncés par le ruban. Pour n'en avoir aucun, il faudrait porter cette portée de 2,25 à 2,5 cellules (le plus loin des dix est à 2,45), ce
   qui rendrait à Azur un peu de sol nu. La portée vient de 163 : je n'y ai pas touché.
3. L'aide du Cœur dit « 2 S par pas, gratuit s'il a faim ». C'est faux à La lampe, où un cœur ne marche jamais de lui-même et paie toujours ; l'aperçu, lui, y dit le vrai prix.
4. Hors de portée, [Mordre quand même] et la question « Trop loin » s'affichent avant que l'aperçu ait calculé : « Ton corps y arrive » remplace « Trop loin » après un instant.
5. Le registre des causes n'est pas dans la sauvegarde : une partie reprise peut dire « il attend du sucre » là où la même, sans coupure, disait « ce bras s'use contre un reste d'Azur » (graine 22, 3:00).
6. À 390 × 844, « Azur vient manger ici » passe sous le panneau Objectif ou sous les boutons de zoom. Il le faisait avant cette tâche.
7. `textes/structures.js` dit encore « nord-est » là où le ressenti dit « en haut à droite ». Une phrase, hors de (e).
8. L'automate d'écran appelle parfois un flocon qu'il tient déjà (graine 7, tic 2 940) ; l'ordre est refusé, « déjà là ».

## 8. Limites

Une graine par capture, en rendu logiciel. Aucun joueur neuf n'a lu ces mots. 186-1 et 186-2 mesurent les parties d'un automate. À 186-3, les trois scènes sont celles du quatrième joueur neuf, comme dans les lots d'avant.
