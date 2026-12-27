# Lot T2b-10 : la carte dit d'où mange son cœur, et par où le couper (décisions 217 b, 218, 221 b, 223, 224, 227, 234, 235, 236, 240, 244 et 246, cahier du J3)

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
| ses mots étaient loin de lui, jusqu'à 400 pixels à 390 | « Coupe ici » est écrit contre le trait ; la Lame en main, sa bulle fermée, il dit aussi la suite : « Coupe ici : son cœur ne mangera plus » ; « Coupe » reste contre le trait du doigt | 235, 236 c |
| tracé à 8 pixels près, le trait proposé rendait une autre coupe | un tracé dont les deux bouts tombent à 14 pixels de ceux du trait proposé est ce trait, dans un sens ou dans l'autre | 236 d |
| une épingle voisine prenait le doigt posé sur les ciseaux | à 14 pixels d'eux, le doigt pare | 236 d |
| « elle cherche un flocon », pendant qu'elle en mangeait un | la feuille d'Azur dit d'où elle mange : « Son cœur mange ici : encore 154 S », ou « au bout du filet bleu » ; « elle cherche » ne se dit que si rien ne la nourrit | 244 |
| le filet pouvait finir sous deux mots | son bout porte un point bleu, et c'est une place gardée : aucun mot ne s'y pose | 244 |
| le trait proposé avait des tirets, comme un bras coupé | il est plein ; les tirets restent au bras à recoudre | 244 |
| « Azur a faim : plus que 196 S », pendant que son cœur mangeait | « Son cœur mange : encore 196 S », au panneau, à la barre du téléphone et dans sa feuille | 246 |
| le trait proposé pouvait se prolonger dans ton corps | à coupe égale, il se prolonge du côté où il traverse le moins ton corps | 244 |
| la Lame en main, « Trace dans la lumière : la Lame s'arrête à son bord » ; aucun lecteur ne savait ce qu'était cette lumière | « Trace un trait en travers d'un bras. Le tien : gratuit. Azur : 1 Appel. » L'arrêt au bord de la lumière se dit quand il arrive | 244 |

- La règle de la Lame vaut pour le joueur, aux lieux où la Poussée choisit (`pousseChoisie`). La coupe d'Azur ne change pas.
- Une seule fonction raccourcit un trait : `traitALaPortee` (`src/interface/offre.js`), sur `morceauAPortee` (`src/logique/trame-format.js`). La règle, la visée, la parade et la proposition s'en servent.
- Son cœur arrête aussi la Lame. Un trait qui ne prend aucune cellule avant lui ne part pas : l'écran le dessine en tirets, la Lame reste armée, et la ligne dit « Coupe arrêtée au cœur : trace-la plus loin de lui. » L'essai I7 l'a trouvé après la réunion de T3-1 : dans une même partie, trois coupes partaient ainsi, chacune gardait un Appel dix-huit secondes et ne coupait rien.
- Un second cœur d'Azur l'arrête de même, dès qu'il est né. La carte le dessinait, `observer()` le taisait : il dit maintenant `coeursSeconds`, et l'automate à l'écran le lit là (essai J2-52).
- La trame gagne deux champs : 57, ce qui nourrit son cœur ; 61, les traits des coupes annoncées (`docs/v2/architecture.md`).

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
- **J2-38** : 10 sur 10 aux graines 1 à 10 (voir § 8, ce nombre ne prouve rien de neuf).
- **Les autres lieux à rivale**, le joueur de l'écran, graines 501 à 540, contre la version en ligne : la lampe 40 sur 40 des deux côtés ; le dédale et carmin 0 sur 40 des deux côtés. Ce joueur n'y gagne jamais : ces deux lieux disent que rien ne casse, pas que le lot y aide.

## 6. Ce que l'écran propose, un doigt l'obtient (235, 236)

Le joueur simulé écrit sa commande, avec sa cible et ses cases. Une main touche et trace. Personne n'avait mesuré l'écart entre les deux.
`tools/sondes/doigt-236.mjs` joue chaque geste que l'écran propose deux fois, à des instants de vraies parties : la commande du programme, puis celle que `controle.js` envoie quand un doigt fait ce geste, à 0, 8 et 12 pixels près, aux trois tailles, et dans les deux sens pour un trait.

**Avant.** Le trait proposé contre Azur coupait le joueur vingt fois sur quarante et une, tracé d'un bout, et dix fois de l'autre. À 8 pixels près, la bonne rivale coupée, son cœur mangeait encore vingt-six fois sur vingt-huit : le trait tenait à une case.

**Ce que la Lame coupe.** Un trait qui croise une rivale dans la lumière la coupe. Si la Lame s'arrête avant elle, l'écran dit d'approcher et la Lame reste en main : il ne retombe pas sur le joueur. Sans Appel libre, l'aperçu garde Azur, le dit, et rien ne se confirme.

**Comment le doigt obtient le trait.** Un tracé dont les deux bouts tombent à 14 pixels de ceux du trait proposé est ce trait, à la case près. 14 pixels, c'est la portée qu'un toucher avait déjà sur une cible.
La commande est donc celle du programme : le jugement de 217-3 vaut toujours. Le même joueur, sur 501 à 600, rejoue les mêmes parties qu'avant 236, au tic près.
Une autre voie a été essayée, puis laissée : ne proposer que des traits qui coupent encore quand le doigt se trompe. Elle changeait la commande jugée, et elle taisait des propositions à 390 pixels.

Deux cas échappaient à cette règle, et sont corrigés. Un trait proposé très court, touché, ouvre maintenant son aperçu : l'écran prenait le petit tracé d'un doigt pour un toucher, et rangeait la Lame. À 14 pixels des ciseaux d'Azur, le doigt pare, même si une épingle du joueur est dessous ; à la souris, l'épingle garde la main.

**Le mot du trait.** Il essaie vingt-quatre places contre lui, sans jamais recouvrir un signe. Au milieu d'un combat, à 390 pixels, il arrive qu'aucune ne soit libre : il s'écarte alors de 72 pixels au plus, et un fil le relie au bout du trait.

**Résultat**, sur 39b4973d puis de nouveau après 244 (4246852e), les mêmes nombres : graines 501 à 600, trois plans, trois tailles, à 0, 8 et 12 pixels près.

| geste | obtenu, sur joué |
|---|---|
| la coupe proposée, tracée dans un sens puis dans l'autre | 28 278 sur 28 278 |
| la parade, en touchant les ciseaux comme l'écran le dit | 17 613 sur 17 613 |

Le joueur qui suit l'écran rejoue ses parties d'avant 236 : vivres 86, trancher 66, assaut 98 gagnées sur 100, les mêmes, au même tic. Sur ces 300 parties, 298 sont identiques en tout. Dans une autre, un trait trop court n'est plus proposé ; dans la dernière, une coupe refusée l'est en moins.

**Ce que ces 100 sur 100 ne couvrent pas.** L'écran dit de toucher les ciseaux, et rien d'autre. Un joueur peut aussi parer en traçant lui-même à travers eux. Dans le sens du programme et sans erreur, il pare toujours. Dans l'autre sens, 1 846 fois sur 1 957 : la Lame part de l'autre bout, et s'arrête parfois avant les ciseaux. À 8 pixels près, il pare 92 fois sur 100 ; à 12 pixels, 92 à 1400 et 42 à 390.

**Les autres gestes au doigt**, à 8 pixels près, mesurés et laissés tels quels (lot T2b-17) :

| geste, le même que celui du programme | 1400 | 823 | 390 |
|---|---|---|---|
| Relier, les mêmes cases (Détour) | 52 sur 1 274 | 34 | 16 |
| Relier, aucun ordre | 43 | 53 | 111 |
| Cœur, la même case | 24 % | 23 % | 16 % |
| Reprise d'une épingle | 99 % | 64 % | 58 % |
| Poussée | 96 % | 26 % | 18 % |

- Relier et Cœur sont à 100 % sans erreur du doigt. Avec 8 pixels d'erreur, ils tombent presque toujours à une case ou deux, trois au plus.
- La Reprise et la Poussée manquées ouvrent presque toujours la loupe : un toucher de plus, pas un mauvais ordre.
- Quand Relier ne donne aucun ordre, l'écran dit toujours pourquoi : « Ces deux bras sont déjà reliés de près. » Relier reste armé. La phrase est vraie des bras touchés, pas de ceux que le joueur visait.

**Vu en page.** Huit images de la vraie page, tirées par états et servies à quatre lecteurs : § 7.

## 7. Le test de lecture, et ce qu'il a changé (235, 244, 246)

Quatre lecteurs neufs, huit images (C1 à C8), quatre à 1400 et quatre à 390. Les images ont été tirées par états, sur des parties que personne n'avait regardées.

| question | juste | borne |
|---|---|---|
| quel geste, et où | 20 sur 20 | tenue |
| aucun trait inventé là où l'écran n'en propose pas | 12 sur 12 | tenue |
| ce que la coupe change pour Azur | 20 sur 20 | tenue |
| d'où mange son cœur | 22 sur 32 | **26, manquée** |

La coupe proposée sort donc telle quelle. La dernière question a perdu deux images entières, quatre lecteurs sur quatre à chaque fois :

- **C2, une phrase fausse.** Le flocon était sous son cœur, le filet de longueur nulle, et la feuille disait « elle cherche un flocon ». La feuille dit maintenant d'où elle mange, et le point bleu se dessine à côté de son cœur, même sans filet.
- **C8, un filet caché.** Son bout était sous deux mots. Il a maintenant sa place gardée, comme la croix d'un bras coupé.

**La borne du bout du filet** : couvert 5 fois sur 100 au plus. 48 parties, graines 501 à 600, la Lame en main, 12 996 points par taille (`tools/sondes/bouts-244.mjs`).

| un mot sur le point | 1400 | 823 | 390 |
|---|---|---|---|
| sans la règle | 0,3 % | 0,6 % | 4,7 % |
| avec la règle | **0** | **0** | **0** |

Sans la règle, la moyenne tenait déjà. Le défaut est concentré : dans la partie de C8, un mot couvrait le point 40 fois sur 263. Une moyenne ne l'aurait pas montré, les lecteurs l'ont vu.

- « ici » ne se dit que si on a touché son cœur, et que le flocon est dessous. Ailleurs, la feuille dit « au bout du filet bleu », et le filet se montre avec elle.
- La carte de lecture se pose contre son cœur, ou au bord, et s'écarte du filet.
- Trois lecteurs sur quatre ne comprennent pas les lignes de chiffres de cette carte (« Veine d'Azur, 1,3 S par pouls »). Rien n'y est changé ici.

**Le second test**, sur la seule question ratée : huit instants neufs, dont trois comme C2 et trois comme C8, même borne (26 sur 32). **32 sur 32**, quatre lecteurs neufs, sur 4246852e. Cinq instants sont à 390 et trois à 1400 : à 1400, aucun mot ne couvre jamais le bout d'un filet.

**Une phrase de plus (246).** Cinq fois, un lecteur a trouvé que « Azur a faim : plus que 196 S », en haut, disait le contraire de la feuille, « Son cœur mange ici ». Azur a faim avant d'être vide. Tant qu'un flocon la nourrit, le panneau et la barre du téléphone disent donc « Son cœur mange : encore 196 S », même quand il reste peu. Plus rien ne la nourrit : « Son cœur ne mange plus », la phrase qui existait déjà, avec le compte.
Deux autres textes le disaient aussi au mauvais moment. La feuille de l'endroit où elle va manger dit « Elle vient manger ici. » Le conseil du carnet commence par « Contre Azur, trois moyens. » « Azur a faim : elle cherche un flocon. » reste dans sa feuille, et n'y paraît que si aucun ne la nourrit.

**Rien d'autre ne bouge.** Le joueur qui suit l'écran rejoue les mêmes 300 parties, au même tic. L'automate de l'écran gagne 19 fois sur 20 aux graines 1 à 20 (borne 19). Mesuré sur 4246852e, la tête des images ; depuis, seuls des mots et la naissance de quelques objets ont changé.

**Un redessin n'alloue pas plus.** L'essai `ecran-allocations` a rougi pendant ce lot : 250 octets par redessin au lieu de 95. Les disques et les cœurs que la scène réutilise naissaient de `{}`, et partageaient leur forme avec tous les objets vides du programme. Un module de plus suffisait à la changer. Ils naissent maintenant avec la leur (`lentilles.js`, `Disque` et `Boite`).

## 8. À savoir

- **J2-38** : la forme gardée de l'automate de Premier contact a été choisie sur les graines mêmes du critère. Ses 10 sur 10 ne prouvent donc rien de neuf ; les 71 sur 80 du § 5 non plus.
- **Les rails du trait d'Azur** sont bleus, contre la lettre de 224 (d). La décision 227 les accepte.
- **Un joueur simulé neuf** a arrêté sept de ses quarante traits avant Azur. L'écran dit maintenant pourquoi, et la Lame reste en main.
- L'écran ne propose jamais plusieurs traits. S'il en faut deux pour l'affamer, il se tait.
- Une coupe annoncée par Azur fait taire la bulle « Coupe ici ». Le trait reste si la Lame est en main.
- Le trait proposé reste dessiné tant que la Lame est en main, même sans sa bulle.
- La sonde des parades de T2b-9 (`parades-215.mjs`) compte les coupes d'Azur parées sans regarder où la Lame s'arrête.
- **Réunion avec T3-1** : les deux lots avaient pris le champ 60 de la trame. T3-1 garde le 60 (les trajets des cœurs) ; le trait des coupes annoncées est au champ 61, après le 57. La trame fait 80·N + 20 208 octets.
- **Coût de l'image (217-4)**, borne + 10 % : tenu dans la vraie page, contre la réunion de la sortie 23 (6e5d8ee2). Rapport des deux temps, au banc distant :

| | 1400 | 823 | 390 |
|---|---|---|---|
| au survol | 1,001 | 1,002 | 1,001 |
| la Lame en main | 1,003 | 1,005 | 1,004 |

  L'habillage de la page y pèse presque tout. Sans lui, la Lame en main coûte 1,07 à 1400 et à 823, et 1,11 à 390, au-dessus de 10 % (47 ms contre 42 sur ce banc sans carte graphique), mesuré sur 39b4973d.
