# Lot T2b-10 : la carte dit d'où mange son cœur, et par où le couper (décisions 217 b, 218, 221 b, 223, 224 et 227, cahier du J3)

*Rapport en cours. Le § 4 est écrit et poussé avant l'ouverture des graines 2401 à 2600.*

L'objectif demande d'affamer Azur. L'écran ne disait ni ce qu'elle mange, ni si une coupe l'en empêchera, ni où couper.

## 1. Ce qui change

| avant | maintenant | décision |
|---|---|---|
| rien ne montrait d'où elle mange | son cœur en vue, un filet bleu va de chaque flocon qui la nourrit jusqu'à lui, plus pâle là où tu n'as jamais vu la case | 218 a, b |
| | il paraît Lame armée, sur son cœur, sur l'Objectif (souris, doigt posé, clavier), et seul trois secondes la première fois : « Voilà d'où son cœur mange : coupe là » | 218 b |
| « Cette coupe affame Azur », ou rien | une seule phrase : « Son cœur ne mangera plus » ; « Son cœur mangera encore, par là », et le chemin qui reste se dessine ; « Tu ne vois pas son cœur » ; « Son cœur ne mange déjà plus » | 218 c |
| un trait accepté coupait sur toute sa longueur, même dans l'ombre | la Lame s'arrête où s'arrête ta portée : ce que l'écran éclaire est ce qui coupe ; le trait sous le doigt s'arrête au même endroit, avant qu'on relâche | 224 a |
| l'écran ne proposait jamais de couper | quand une coupe à ta portée l'empêche de manger, l'écran la propose : une bulle, et le trait à tracer | 221 b |
| « Coupe d'Azur dans 5 s », sans dire où | ses ciseaux, et la ligne qu'elle va couper, deux rails bleus sur ton corps, là où tu vois | 224 d, 227 |
| toucher les ciseaux pour parer lançait un trait que la règle pouvait raccourcir à côté | la parade choisit l'inclinaison dont la partie à ta portée passe par les ciseaux | 224 c |
| le mot « Coupe » du trait tracé passait sous les ciseaux, leur tige, le filet ou le bord de la lumière | il se met à côté, et rien ne se dessine sur lui | 227 |

- La règle de la Lame vaut pour le joueur, aux lieux où la Poussée choisit (`pousseChoisie`). La coupe d'Azur ne change pas.
- Une seule fonction raccourcit un trait : `traitALaPortee` (`src/interface/offre.js`), sur `morceauAPortee` (`src/logique/trame-format.js`). La règle, la visée, la parade et la proposition s'en servent.
- La trame gagne deux champs : 57, ce qui nourrit son cœur ; 60, les traits des coupes annoncées (`docs/v2/architecture.md`).

**La dissymétrie (218 d).** Tant que tu vois son cœur, tu sais ce qui le nourrit, même sous l'ombre. Azur ne reçoit pas ce savoir sur toi : elle garde ce qu'elle a vu. C'est un avantage donné à celui qui explore.

## 2. Pourquoi la Lame s'arrête à la portée (223, 224)

Tri sur les graines 501 à 600. Parties gagnées sur 100, le joueur suivant la coupe proposée :

| | ne suit rien | quatre cases (A) | trait libre (B) | portée (C) |
|---|---|---|---|---|
| vivres | 82 | 87 | 88 | 87 |
| trancher | 50 | 70 | **98** | 70 |
| assaut | 77 | 97 | 96 | 96 |

La règle de choix était écrite avant : si `trancher` gagne 90 parties en B, ou dépasse de 25 le meilleur des autres, c'est C.
**Réserve** : seule la première clause est remplie. Avec le trait libre, `trancher` ne dépasse le meilleur des autres que de 2 (98 contre 96). Le trait libre n'écrase pas les autres plans, il gagne pour tous, avec un trait de 13 cases en médiane.

## 3. L'écran dit-il vrai ? (217-1, 217-2)

Sur la tête réunie avec T2b-9 et T2b-4, graines 501 à 600, trois joueurs.

- **« Ne mangera plus », proposée** : vraie 205 fois sur 207 (99,0 %) tout de suite, 189 sur 190 (99,5 %) deux secondes après, le temps de la lire et de tracer. Borne : 98 sur 100.
- **La chercher** coûte 0,1 ms par lecture, deux lectures par seconde.
- **217-2** : deux mondes qui ne diffèrent que par des cellules cachées hors de ses chemins donnent la même trame ; son cœur caché, rien ne paraît (`tests/repas-218.test.mjs`, `tests/filet-218.test.mjs`).
- **La parade** : 231 Lames données par les ciseaux, 231 coupes d'Azur tombées. Les coupes qui prennent au joueur passent de 242 à 75.
- **Les cartes de fin** : 480 parties, graines 201 à 320, aucune phrase fausse.

## 4. Le jugement de 217-3, écrit avant d'ouvrir les graines (décision 227)

La question : la phrase et le trait que l'écran propose servent-ils à quelque chose, face à un joueur qui coupe de lui-même ?

**Le lecteur.** Le joueur du plan (`vivres`, `trancher` ou `assaut`), qui trace en plus le trait que l'écran propose, deux secondes après l'avoir vu, si un Appel est libre.

**Le naïf.** Le même joueur du même plan, sur la même graine. Il ne lit rien de ce que l'écran propose.

- *Quand* : il regarde deux fois par seconde. Dès que le cœur d'Azur est en vue, qu'une cellule d'Azur est à portée de sa Lame et qu'un Appel est libre, il coupe.
- *Où* : à la cellule d'Azur à portée la plus proche de son cœur, en travers de la ligne qui va du cœur à elle. Le trait est aussi long que la lumière le permet, douze cases de chaque côté au plus, comme le trait proposé. Il ne passe jamais sur le cœur, qui arrêterait la Lame.
- *Combien* : au plus autant de coupes que le lecteur en a tracé dans la même partie. Le lecteur joue donc d'abord.
- *Entre deux coupes* : aucun délai.

Le code : `suivreEcran(…, { naif: { coupes, repit: 0 } })` et `coupeSansLire(vue, 'proche')`, dans `tools/sondes/suivre-ecran.mjs`. La commande : `node tools/sondes/plans-contact.mjs --plans … --suit --naif 0 --graines 2401-2600`.

**Le réglage, sur les graines 501 à 600** (100 graines, trois joueurs). Un seul réglage restait libre, le délai entre deux coupes : 0, 10 ou 30 secondes. Les trois donnent les mêmes 300 parties, parce que le lecteur ne trace jamais plus d'une coupe par partie. On garde le plus simple, sans délai.

| joueur | lecteur | naïf | le lecteur gagne, le naïf perd | l'inverse | coupes, chacun |
|---|---|---|---|---|---|
| vivres | 86 | 86 | 0 | 0 | 21 |
| trancher | 66 | 60 | 6 | 0 | 29 |
| assaut | 98 | 87 | 11 | 0 | 52 |
| **ensemble** | **250 sur 300** | **233 sur 300** | **17** | **0** | 102 |

**La règle.** Les trois joueurs réunis, test des signes sur les paires qui diffèrent, p < 0,05 en faveur du lecteur. Graines 2401 à 2600, lues une fois. S'il y a moins de six paires différentes, 2801 à 3000 s'ouvrent une fois et les deux se réunissent.
Si le lecteur ne bat pas le naïf, le trait proposé s'en va, et l'écran dit seulement le moment.

**Publié à côté, sans borne** : le même joueur qui coupe au même moment que le lecteur, mais au plus près du cœur d'Azur. Il a le moment de l'écran, pas l'endroit. Au tri : + 4 − 0 pour le lecteur (p = 0,125).
