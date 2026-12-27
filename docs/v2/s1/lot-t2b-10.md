# Lot T2b-10 : la carte dit d'où mange son cœur, et par où le couper (décisions 217 b, 218, 221 b, 223, 224, 227, 234, 235 et 236, cahier du J3)

*Le § 4 a été écrit et poussé avant l'ouverture des graines 2401 à 2600 ; le § 5 donne ce qu'elles ont dit.*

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
| un trait coupait le premier corps croisé : parti d'une cellule à toi, il te coupait, toi, sans le dire | un trait qui croise une rivale dans la lumière la coupe, d'où qu'il parte | 236 a |
| l'aperçu disait « Trancher », pour ton bras comme pour celui d'Azur | il dit d'abord « Tu coupes Azur » ou « Tu te coupes » ; quand le trait croise les deux, un bouton change de corps : « Plutôt ton bras », « Plutôt Azur » | 236 b |
| un trait proposé pouvait tenir dans une case, quatre pixels à 390 | il fait 24 pixels au moins, prolongé dans son axe si la coupe reste la même ; sinon, rien n'est proposé | 236 c |
| ses mots étaient loin de lui, jusqu'à 400 pixels à 390 | « Coupe ici » est écrit contre le trait, « Coupe » contre celui du doigt | 235, 236 c |
| tracé à 8 pixels près, le trait proposé rendait une autre coupe | un tracé dont les deux bouts tombent à 14 pixels de ceux du trait proposé est ce trait, dans un sens ou dans l'autre | 236 d |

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

Chaque phrase se compare à ce que fait le monde : le même trait est joué dans une partie jumelle, lue trois secondes. Trois joueurs, `vivres`, `trancher` et `assaut`.

| phrase | borne | tri, 501 à 600 | jugement, 2401 à 2600 |
|---|---|---|---|
| le trait proposé, tout de suite | 98 | 205 sur 207 (99,0) | 359 sur 365 (**98,4**) |
| le même, deux secondes après, le temps de le tracer | 98 | 189 sur 190 (99,5) | 317 sur 320 (**99,1**) |
| « Son cœur ne mangera plus » | 95 | 1 316 sur 1 329 (99,0) | 1 953 sur 1 995 (**97,9**) |
| « Son cœur mangera encore, par là » | 95 | 23 356 sur 23 600 (99,0) | 45 282 sur 45 800 (**98,9**) |
| le chemin dessiné est un de ceux qui la nourrissent | 95 | non mesuré | 45 416 sur 45 800 (**99,2**) |

**Réserve : chez `vivres` seul, les phrases passent sous la borne.** Le trait proposé y est vrai 51 fois sur 57 (89,5 %), et « ne mangera plus » 228 sur 252 (90,5 %). Les deux autres joueurs sont à 97,9 % au moins.
Cinq des six traits faux ont été rejoués. Chaque fois, la coupe est bonne : aucun des anciens chemins ne nourrit plus son cœur. Mais Azur atteint un autre flocon, une à trois secondes après, et `vivres` ne le défend pas.
La règle compte déjà un flocon à une case de son corps comme pris. L'étendre à deux cases se règle sur d'autres graines, si on le veut. Rien n'a été changé après la lecture.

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

## 5. Ce que le jugement a dit

Graines 2401 à 2600, lues une fois, sur b336e4a9. Relevés : `releves/t2b10-jugement.jsonl` et `releves/t2b10-verite.jsonl`; `node tools/sondes/relire-t2b10.mjs` recompte tous les nombres de ce paragraphe et du § 3.

**217-3 est tenu.** Le lecteur bat le naïf, + 37 − 1, p = 3 × 10⁻¹⁰.

| joueur, parties gagnées sur 200 | sans trait en plus | naïf | même moment, près de son cœur | lecteur | lecteur contre naïf | traits, chacun |
|---|---|---|---|---|---|---|
| vivres | 167 | 170 | 171 | 171 | + 1 − 0 | 28 |
| trancher | 105 | 122 | 136 | 142 | + 20 − 0 | 65 |
| assaut | 160 | 172 | 185 | 187 | + 16 − 1 | 84 |
| **ensemble, sur 600** | **432** | **464** | **492** | **500** | **+ 37 − 1** | 177 |

- Face au même joueur sans trait en plus, le lecteur fait + 68 − 0. Le naïf fait + 49 − 17 : couper sans lire l'écran peut coûter la partie.
- Le moment compte plus que l'endroit : couper au moment de l'écran, mais près de son cœur, rapporte déjà 60 des 68 parties. L'endroit en rapporte 8 de plus (+ 8 − 0, p = 0,008, sans borne).
- 38 paires différentes : 2801 à 3000 restent fermées.

**Les bornes de 191 (d)**, chaque joueur avec son seul plan, contre la version en ligne (3212c2e6), sur les mêmes graines :

| joueur | borne sur 200 | en ligne | ce lot | paires |
|---|---|---|---|---|
| vivres | 120 au moins | 165 | 167 | + 6 − 4, p = 0,75 |
| trancher | 100 au moins | 103 | 105 | + 22 − 20, p = 0,88 |
| assaut | 100 au moins | 152 | 160 | + 21 − 13, p = 0,23 |
| attendre3 | 50 au plus | | 19 | |
| attendre | 20 au plus | | 1 | |

- **Écran** : 19 sur 20 aux graines 1 à 20 (borne 19), 71 sur 80 aux graines 1 à 80 (borne 68).
- **J2-38** : 10 sur 10 aux graines 1 à 10 (voir § 7, ce nombre ne prouve rien de neuf).
- **Les autres lieux à rivale**, le joueur de l'écran, graines 501 à 540, contre la version en ligne : la lampe 40 sur 40 des deux côtés ; le dédale et carmin 0 sur 40 des deux côtés. Ce joueur n'y gagne jamais : ces deux lieux disent que rien ne casse, pas que le lot y aide.
