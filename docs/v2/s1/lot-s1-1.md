# Lot S1-1 du sprint S1, « ressenti » : bilan de T1

Cahier : `docs/v2/s1/SPEC.md`, § 4.3 ; décisions 151 à 154. Six tâches, a à f, sur `j3`, de 2549a5d à la fin de S1-1e. Ce bilan
reprend chaque critère S1-01 à S1-16 avec la valeur du code livré, mesurée à S1-1e. Tout est mesuré **sous charge** (4 cœurs
partagés, `nice -n 19`). Aucune mesure de coût, aucun run de CI.

**En bref.** Quand le joueur donne un ordre, l'écran répond à l'image suivante ; quand il subit un coup, l'écran dit où et
pourquoi. Le corps ne pousse que vers les Appels du joueur. **Son cœur, lui, peut encore bouger sans ordre** : quand il a faim à
Premier contact, et quand son corps se rompt ; l'écran l'annonce dans les deux cas (§ 6). Premier contact se gagne par le siège, et l'écran l'explique.

- **Tenus : S1-01 à S1-09, S1-11 à S1-13**, et S1-10 avec le joueur automatique d'aujourd'hui.
- **Non tenu : S1-15** (la riposte d'Azur ne joue jamais). Reportée en T2, comme S1-16 (a) et (c).
- **S1-14, le joueur neuf : renvoyé** (`neuf-s1-1.md`), neuf défauts. Ils sont corrigés au § 6 ; un second joueur neuf doit rejouer.

## 1. Les tâches

| Tâche | Ce qu'elle apporte | Résultat | Rapport |
|---|---|---|---|
| S1-1a | plusieurs Appels servis à la fois, « d'abord », épingles qui s'usent, 2 à 4 jetons par lieu | tenue | `lot-s1-1a.md` |
| S1-1b | siège sans brèche ; Tenir ; riposte codée mais non livrée | siège et Tenir livrés ; S1-15 et J2-41 non tenus | `lot-s1-1b.md` |
| S1-1c | aucun refus muet ; la cause de chaque rupture ; faim et budget du pouls dans la trame | tenue | `lot-s1-1c.md` |
| S1-1d | l'écran du ressenti : retours, coups subis, fenêtre, P unique, mots | tenue après corrections | `lot-s1-1d.md` |
| S1-1f | le corps n'obéit qu'au joueur (décision 154) ; l'Appel en épingle ; la Morsure s'use | tenue après corrections ; S1-10 au Détour non atteint | `lot-s1-1f.md` |
| S1-1e | politiques qui lisent le trait de service ; deux défauts d'écran corrigés ; banc et clôture | tenue ; contre-épreuve à venir | `lot-s1-1e.md` |

Les § 1 à 5 datent de S1-1e, avant le joueur neuf ; le § 6 donne les valeurs d'aujourd'hui.

Contre-épreuves : `contre-s1-1a.md`, `-1a-b`, `-1b`, `-1c`, `-1d`, `-1d-b`, `-1f`, `-1f-b`.

## 2. Les critères

Relevés de S1-1e : `docs/v2/s1/releves/s1e-*`. Toutes les commandes sous `nice -n 19`, sous charge.

| Critère | Seuil | Valeur livrée | Verdict | Commande |
|---|---|---|---|---|
| S1-01 retour à l'image qui suit | 100 % au tic 0, 0 muet | 53 gestes sur 53, 0 muet | **tenu** | `IMAGES=finies node tools/banc/gestes-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graine 3` |
| S1-02 effet voulu à 10 s | ≤ 5 % sans effet, 0 des cinq | 0 sur 53, 0 des cinq | **tenu** | la même |
| S1-03 lieu et cause de chaque coup | 11 sur 11 | 11 sur 11 : 3 vus en parties jouées ici (43 coups, 0 sans cause), les autres par essais et captures | **tenu**, dont une part sur trames fabriquées | `node tools/sondes/ecran-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graines 1-3 --json` ; `node --test tests/ecran-s1.test.mjs tests/ressenti-s1.test.mjs` |
| S1-04 aucun geste perdu | n sur n | 26 essais sur 26, 8 gestes du banc | **tenu** | `node --test tests/gestes-s1.test.mjs` |
| S1-05 tout bouton dans la fenêtre | 0 manquement | 0 sur 153 relevés, 1 948 boutons, trois tailles, vrais dessins | **tenu** | `IMAGES=finies node tools/verifier-ecran.mjs --fenetre --json` |
| S1-06 une seule grandeur de P | n sur n | 120 pouls et 120 pertes sur 120, graines 1 à 3 | **tenu** | celle de S1-03 |
| S1-07 aucun mot du code | 0 | 0 aux six lieux | **tenu** | celle de S1-03 |
| S1-08 plusieurs points | ≤ 50 tics ; ≥ 9 sur 10 | 29 tics ; 10 sur 10 | **tenu** | `node tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30`, puis `--dabord` |
| S1-09 trait de service | n sur n | 62 essais sur 62 | **tenu** | `node --test tests/pouls-s1.test.mjs tests/dabord-s1.test.mjs tests/trame-s1.test.mjs tests/ressenti-s1.test.mjs` |
| S1-10 les jetons reviennent, à l'écran | ≤ 5 % par lieu | Éveil 0 ; Le détour 3,56 ; Premier contact 0 ; La lampe 0,09 ; Dédale 0 % | **tenu par la politique neuve ; non atteint à S1-1f (5,7 % au Détour)** : § 3 | `node tools/sondes/usure-s1.mjs --lieux eveil,detour,contact,lampe,dedale,carmin --graines 1-10 --causes --json` |
| S1-10, Scripté au Dédale | 0 usée sur 86 | 0 sur 87 | **tenu** | la même avec `--joueur scripte` |
| S1-11 Azur à merci | naïf ≥ 7 ; écran ≥ 9 ; inerte 0 | 8 ; 9 ; 0 | **tenu**, moins large qu'à S1-1b (10 ; 10 ; 0) | `node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs ecran,naif,naifTenir,naifContact,inerte --json` |
| S1-12 acte I et Dédale | chacun à son seuil | Scripté 10 sur 10 aux cinq lieux ; inerte 0 | **tenu** | `node tools/arene.mjs` (J1-01, J1-02, J2-38, J2-39), `node tools/sondes/j238-eveil.mjs 1 10`, `node tools/verif-dedale.mjs --variante complet --graines 1-10` |
| S1-13 déterminisme, matière, allocation | n sur n | 76 essais sur 76 | **tenu** | `node --test tests/{ordre,tic,alloc-s1,siege-s1,tenir-s1,appels-s1}.test.mjs` |
| S1-14 joueur neuf | gagne Premier contact 1 fois sur 2, nomme ≥ 80 % des causes | — | **non mesuré** : l'agent suivant | — |
| S1-15 défi d'Azur | naïf 5 à 8 | naïf 10 sur 10 à × 1,5, × 2 et × 3 (S1-1b) ; J2-41 : 2 graines sur 20 pour 16 | **non tenu, non adopté**, T2 | celle de S1-11 avec `--riposte10 15`, `20`, `30` |
| S1-16 (a) scène des coupes | n sur n | — | **T2** | — |
| S1-16 (b) naïf avec Tenir | publié, sans seuil | 7 sur 10, contre 8 sans ; 6 303 cellules perdues contre 735 | **publié** | celle de S1-11, `naifTenir` |
| S1-16 (c) pont de Carmin | branche gardée | — | **T2** | — |

S1-15 n'a pas été rejoué depuis S1-1b, donc pas sous « le corps n'obéit qu'au joueur ».

**Suite complète**, seule sur la machine : 2 956 essais, 2 950 passent, **6 échouent**, les six de la dette
nommée (601, 602, 770, 772, 773, 2725) ; aucun intermittent ; 3 470 s sous `nice -n 19`. Code joué : 805d0c6, plus les relevés et captures.
`npm run verifier` : code 0.

## 3. Ce qui n'est pas atteint ou reste fragile

1. **S1-10 au Détour.** S1-1f mesure 5,7 % pour 5 %, écart accepté pour T1 (154 o.3). Les 3,56 % d'aujourd'hui viennent du seul joueur
   automatique, qui ne pousse plus vers une épingle arrêtée. **La cause reste** : une Poussée suspend l'usure. À remesurer en T2.
2. **Premier contact est moins sûr qu'avant S1-1f** : écran 9 (perd 5), naïf 8 (perd 7 et 10). Accepté (154 o.1 et o.2).
3. **Le détour est étroit** : un réglage voisin de la parade du Scripté perd 1 à 5 parties sur 15 (154 o.7). Risque pour le joueur neuf.
4. **Tenir ne sert pas encore** : le naïf perd plus avec que sans.
5. **La coupe n'est plus nécessaire** à Premier contact ; coupe et Tenir y restent des aides (154 j).

## 4. Reporté en T2

La cause 7 d'une rupture, les trois fins de verrou, la riposte d'Azur (voies i et ii), S1-16 (a) et (c), l'accrochage d'un Appel à un passage, une
Morsure qui attire le corps, la remesure de S1-10 au Détour.

## 5. « Montrer au client »

Quinze captures dans `docs/v2/s1/captures/t1/`, 1400 × 966, vrais dessins, décrites une à une dans `lot-s1-1e.md` § 3. Une réserve
à dire avec elles : la riposte de `tenu-01` est forcée par le banc, aucun lieu livré ne l'a.

Le joueur neuf répond aussi aux deux questions de la décision 154 (k) ; un « oui » renvoie le lot.

## 6. Corrections après contre-épreuve

Le joueur neuf a renvoyé le lot (`neuf-s1-1.md`, D1 à D9) ; la décision 155 tranche chaque défaut. Pour chacun, la reproduction a été
rejouée, l'essai commis seul après avoir été vu échouer, puis le code. Tout est sous charge ; aucun run de CI ; aucun seuil recalé.

### 6.1 Ce que le joueur voit de changé

| | Avant | Maintenant | Preuve (essai ; code) |
|---|---|---|---|
| D1 | une feuille ouverte avalait l'Appel, sans un mot | l'ordre ferme la feuille **et** part ; un toucher dans le vide ferme seulement ; la pioche, la Lame et la lecture disent ce qu'elles retiennent | `tests/ordres-155` ; a74abd9, d65250a |
| D2 | le cœur affamé partait seul | **en place à l'Éveil, au Détour et à La lampe** ; la feuille dit « Le sucre n'arrive pas jusqu'à ton cœur » et le remède. À Premier contact il marche encore, annoncé : cause, délai, destination (§ 6.2) | `tests/coeur-155` ; cbc93f6, cf1a9fc, 552137c, 753e1e2 |
| D3 | [Poussée] offerte sur une Morsure, puis refusée | une décision offerte passe ; sinon elle est grisée et dit pourquoi | `tests/offres-155` ; 7c8e3aa, 630dd0b |
| D4 | bandeau d'Azur et jusqu'à 6 étiquettes sur le combat | une étiquette par combat ; le bandeau s'écarte (§ 6.3) | `tests/etiquettes-155` ; 91d22ee, 2ca65f5 |
| D5 | une épingle « atteinte » s'effaçait, le trou restait | la cause : une part déliée comptait pour le corps. Elle ne compte plus, l'épingle tient jusqu'à la couture ; un trou restant se dit, « il reste un trou de 3 cellules » | `tests/arrivee-155` ; 45befc0, a6c87b5, 85a6b78, 1eac49c |
| D6 | la Lame ouvrait un aperçu, puis « hors du territoire » | refusée au tracé, avec le remède : « trace près de ton corps, ou pose d'abord une Morsure sur elle » | `tests/lame-155` ; edfb76f, 0f3dfcf |
| D7 | relâcher dans le cercle « Azur » posait un Appel | c'est une Morsure sur sa cellule visible la plus proche | `tests/cercle-azur-155` ; 87510da, aa65e81 |
| D8 | « Trois coups de scalpel » après le premier | « Un coup de scalpel », compté dans la trame | `tests/fin-detour-155` ; 26f5974, 4c37605 |
| D9 | 90 s d'attente sans rien dire | « Reste relié : 1:30 », un décompte et une barre qui avance ; « Relie-le : 1:00 » si le flocon est perdu | les mêmes |
| 155 (h) | « capillaire trop fin », sans suite | « Pose un Appel dessus : ton corps le recoud. » | `tests/ressenti-s1` ; f3a8272, ae831ed |

Le relevé des causes nommées par le joueur neuf, **17 sur 24 (71 %)**, reste publié tel quel : il est sous le seuil de 80 %.

Trois défauts de plus, trouvés par l'essai général de D3 et corrigés avec lui : [Trancher] offerte sans veine sous la puce ;
[Rétracter] refusée dès que deux structures portent le même numéro ; [Tenir] offerte sur le sol.

**Une faute de cette passe, corrigée.** Le code de D3 (630dd0b) employait dans `principal.js` un nom qui n'existe pas : la page restait
noire, dans tous les lieux, et toute la suite passait, car aucun essai n'ouvre ce fichier. Je l'ai vu en ouvrant la vraie page. La branche
`j3` est restée cassée de 630dd0b à ae831ed. L'essai `tests/noms-libres-155` cherche maintenant ce défaut dans chaque fichier de
la page (c013d75, vu échouer ; edc9156).

**La suite complète a trouvé une seconde faute, corrigée.** La Lame mesurait ta portée à vol d'oiseau : derrière le mur de la brèche
d'Azur, elle ouvrait encore un aperçu que la commande refusait (graine 7 de Premier contact, 3 coupes sur 5). Elle contourne maintenant les
murs comme la commande (950a22c, vu échouer sur 12 tracés de 293 ; 7c55e0b). Deux essais d'I7 cachaient ce défaut : ils comptaient
« jouée » une coupe refusée ensuite ; à a74abd9, les quatre de la graine 7 l'étaient. Refondus, ils exigent zéro refus (5159e1c).

### 6.2 La mesure de D2

Graines 1 à 10 ; « marche » : la règle d'avant ; « place » : le cœur ne marche que sur ordre. Règle de la décision : aucune victoire du Scripté
perdue, durée médiane allongée de 15 % au plus.

| Lieu | Joueur | Victoires, marche → place | Durée médiane, tics | Surplus (S) | dont encaissé (S) | Morts du cœur | Verdict |
|---|---|---|---|---|---|---|---|
| Éveil | Scripté | 10 → 10 | 1 350 → 1 320 | 2 694 → 2 734 | 79 → 82 | 0 → 0 | **en place** |
| | écran | 10 → 10 | 1 230 → 1 200 | 2 397 → 2 458 | 75 → 76 | 0 → 0 | |
| Le détour | Scripté | 10 → 10 | 6 290 → 6 290 | 4 050 → 3 959 | 293 → 466 | 0 → 0 | **en place** |
| | écran | 10 → **9** | 6 290 → 6 290 | 3 943 → 4 033 | 920 → 961 | 0 → 0 | |
| Premier contact | Scripté | 10 → **9** (graine 3) | 3 240 → 3 180 | 3 154 → 3 241 | 150 → 151 | 0 → 0 | **garde la marche** |
| | écran | 10 → 9 (graine 3) | 3 120 → 3 120 | 3 094 → 3 152 | 184 → 150 | 0 → 0 | |
| La lampe | Scripté | 10 → 10 | 4 510 → 4 470 | 3 696 → 3 715 | 208 → 107 | 0 → 0 | **en place** |
| | écran | 10 → 10 | 4 520 → 4 590 | 3 722 → 3 564 | 206 → 117 | 0 → **1** (graine 7) | |

Commande : `node tools/sondes/coeur-fixe-s1.mjs` ; relevé `releves/155-coeur-fixe.jsonl`, refait après D5 et, à Premier contact, après la Lame. La règle ne regarde que le Scripté :
la partie d'écran perdue au Détour (graine 6), la mort du cœur et l'encaissé qui baisse à La lampe ne l'arrêtent pas, ils sont dits ici.

### 6.3 La mesure de D4

Premier contact, une image par seconde. « Couvert » : images où le bandeau d'Azur cache la chose.

| | Images | Épingle | Flocon | Combat | Étiquettes à la fois, au plus |
|---|---|---|---|---|---|
| Scripté, graines 1 à 4, avant | 1 569 | 530 | 319 | 188 | 4 |
| Le joueur neuf rejoué, graine 11, avant | 600 | non relevé | 153 | 29 | 6 |
| Les cinq, après | 2 169 | **0** | **0** | **0** | **2**, 1 dans l'anneau de mur |

Le bandeau reste montré à chaque image. Commande : `node tools/sondes/etiquettes-155.mjs`. Vu aussi sur la vraie page :
`captures/155/contact-2-tic-2300-combat.jpg` et `detour-2-tic-5800-reste-relie.jpg`.

### 6.4 Les critères rejoués

La règle du corps a changé (D2, D5) ; les critères qu'elle touche ont été rejoués, avec les commandes du § 2.

| Critère | À S1-1e | Aujourd'hui | Verdict |
|---|---|---|---|
| S1-01, S1-02 | 53 gestes, 0 muet, 0 sans effet | 52 gestes, 0 muet, 0 sans effet ; un de moins : [Confirmer] n'existe plus sans trésor | tenus |
| S1-03, S1-06, S1-07 | 0 coup sans cause, une seule grandeur de P, 0 mot du code | les mêmes | tenus |
| S1-05 | 0 manquement sur 153 | 0 sur 153, 1 945 boutons | tenu |
| S1-08 | 29 tics ; 10 sur 10 | 29 tics ; 10 sur 10 | tenu |
| S1-10, à l'écran (≤ 5 %) | Éveil 0 ; Détour 3,56 ; Contact 0 ; Lampe 0,09 ; Dédale 0 | 0 ; **4,13** ; 0 ; **1,05** ; 0 | tenu, plus juste au Détour |
| S1-11 | naïf 8, écran 9, inerte 0 | naïf 8, écran **10**, inerte 0 ; naïf avec Tenir 7 | tenu |
| S1-12, J1-01, J1-02, J2-38, J2-39 | Scripté 10 sur 10 aux cinq lieux, inerte 0 | les mêmes | tenu |

Relevés : `releves/155-*`. J2-38, 10 sur 10, relivre les quatre lieux (`livraisons-acte1.json`). S1-14 attend le second joueur neuf ; S1-15 et S1-16 (a), (c) restent en T2.

### 6.5 Essais refondus, mutations, suite

- **Refondus, forme d'avant citée dans chacun** : l'étiquette « affamé 2/3 » (ressenti-s1) ; le tracé de Lame sur un pont lointain, juste
  s'il est refusé (touchers-j2) ; la graine de la fumée de ruptures-s1c ; la marche datée, jouée sans `coeurFixe` (pouls-s1) ; « d'abord »,
  lu sur le corps relié (aides/s1.mjs) ; la phrase du scalpel (carnet-acte1) ; [Poussée] sans trésor au banc des gestes ; les coupes de l'automate (automate-ecran-lieux-j2) ;
  la grandeur « coups » (textes-j2). Aucun essai sauté ni ôté.
- **Mutations** : `tools/sondes/mutations-155.mjs`, 33 sur 33 prises. Trois survivaient d'abord (la règle du cœur pour une rivale,
  [Trancher] sans veine, un mot sur un flocon) : chacune a maintenant son essai (42bb9b1). D6c et D6d (les murs) sont
  venues avec 7c55e0b.
- **Suite complète**, seule sur la machine, à c7a4ddb : 3 014 essais, 3 008 passent, 6 échouent en 49 minutes. Ce sont les six de la dette :
  coupe de tronc contournée ; vraie boucle ; exploration clairsemée ; les deux famines du tiers lointain ; le trésor à deux nutriments (base
  prise à 05807ab). Une première passe avait trouvé quatre échecs de plus, tous nés de ces corrections : les deux essais d'I7 (§ 6.1), la
  grandeur « coups », la relivraison des lieux. `npm run verifier` : code 0.

### 6.6 Ce qui reste, à trancher par le directeur

1. **Premier contact : le cœur y marche encore** quand il a faim (155 i : jugé à part, annoncé). Proposition : garder ainsi, et donner l'ordre
   « déplacer le cœur » en T2.
2. **Le cœur qui saute après une rupture** sans coupe : tranché par la décision 156 (a). La règle reste, elle garde au joueur la plus grande part
   de son corps ; elle ne se fait plus en silence. Au même tic : « Ton cœur est passé ici, sur ton plus gros morceau », un trait fléché depuis
   son ancienne place (trois pouls), et au carnet la cause, la direction et le remède. Rare : une partie sur 18 (Premier contact, Le détour, La
   lampe, Scripté et écran, graines 1 à 3). Vérifié dans cette partie-là (Le détour, écran, graine 3, tic 3 609, de (57, 20) à (76, 39)).
   Essais 49dfc55 (vus échouer) et 0e7cc7d, code a94bffb ; huit mutations jouées à la main, trois survivaient, prises par 0e7cc7d.
3. **La lampe** : l'encaissé baisse de moitié et un cœur meurt une fois (écran, graine 7), sans défaite. Proposition : le regarder avec S1-10 en T2.
4. **La Lame, une Morsure déjà posée** : l'écran ne connaît pas le couloir qu'elle ouvre ; l'aperçu s'ouvre, puis dit le refus. Proposition : porter le
   couloir dans la trame en T2.
5. **Deux cœurs, un seul mot** : au Détour, une part rompue reçoit un second cœur. « Le sucre n'arrive pas à ton cœur » parle alors de lui pendant que
   le panneau dit « Cœur repu » du premier (Scripté, graine 2, tic 6 200) ; rien ne dit lequel. Non corrigé ; proposition : nommer le second en T2.
6. **T2 (155 j)** : relier deux bras ; déplacer le cœur à l'acte I ; les temps morts de l'Éveil (73 à 76 %) et de la fin du Détour ; « en attente »
   plus de 70 s avec trois jetons.

## 7. Après le second joueur neuf (décision 157)

Le second joueur neuf (`neuf-s1-1-b.md`) gagne six parties sur six et renvoie : 70 % de causes connues pour 80 % demandés, trois défauts bloquants
ou lourds (N1 à N3), quatorze en tout. N1 est réglé par la décision 156 (a) ; le reste ici, sur `claude/s1-coeur-saut`.

### 7.1 La cause trouvée en rejouant, que personne n'avait mesurée

La peau courbe l'image ; la sélection mesurait ses distances dans la maille droite. **À la souris, un clic au centre de la tête d'une épingle la
ratait une fois sur quatre, et posait un second Appel.** C'est une part de « plus de contrôle » et de « les Appels ne marchent plus ». Tout se mesure
maintenant à l'écran, à la forme dessinée (`pointVise`), sur la carte comme dans la loupe (157 a). Toucher un flocon déjà appelé ouvre la feuille
de son Appel au lieu d'en poser un second (157 b).

### 7.2 Ce qui a changé, défaut par défaut

| Défaut | Avant | Maintenant | Lettre |
|---|---|---|---|
| N2 | un Appel donné après [Lever] se perdait | il est noté, montré, et part dès que le jeton est libre | h |
| N3, N4 | « affamé » sur un corps qui gagne ; date et flèche fausses | rien tant que le corps gagne ; date seulement si le cœur va marcher ; flèche vers sa vraie cible | e |
| N5 | la bulle conseille une Poussée refusée | elle ne vient que sur une épingle dont la feuille l'offre à cet instant | j |
| N6, N13 | bouton refusé de la même couleur, boutons et puces sans nom, « Refus : » non demandé | style propre, un nom partout, la cause commence par le nom du bouton | i |
| N7 | « recoudre » refusé, « ton corps y est déjà » | un toucher sur la part pose l'Appel au bon endroit | d, m |
| N8 | un second cœur naît et disparaît sans un mot | sa naissance et ses deux fins sont dites, il porte son nom, le panneau ne parle que du premier | m |
| N9 | la Lame ne lisait que les bouts du trait, puis se rangeait sans un mot | tout le trait compte ; mal placée, elle reste armée et dit où passer | g, k |
| N10 | « gagné sans Trancher » après avoir tranché Azur | « gagné sans couper ton corps » | n |
| N11 | « d'abord » et « en attente » sur la même épingle | une seule vérité, et un numéro par épingle sur la carte dès qu'une attend | l |
| N12 | la bulle s'efface sous le doigt | elle ne s'use pas en pause, s'efface en 0,6 s à sa place et prend encore les touchers | j |
| N14 | « Coupé : », « 2 sur 8 », « dans 5 s », flocon épuisé muet, deux tailles pour un trou | « Coupé ? Relie-le en 1:30. », « 2 cellules sur 8 », « Morsure d'Azur dans 5 s », « vide », une taille | k |

### 7.3 Ce que la Lame change au jeu

Seule règle du corps touchée (157 g), pour le joueur d'un lieu à `pousseChoisie`. Premier contact, Scripté, graines 1 à 10, avant (4be76f7) et
après (31f68ed) : **10 victoires sur 10 des deux côtés** ; durée moyenne 3 270 puis 3 102 tics (− 5 %). Quatre graines gagnent plus tôt (1, 4, 7, 8 : de 360 à 1 020
tics), une plus tard (6 : de 3 120 à 4 260), cinq ne changent pas. Les journaux gelés se rejouent au bit près.

**Reprise du 24/12.** Cette mesure ne jouait que le lieu seul. La suite complète, à ec8f694, a trouvé un septième échec, hors de la dette : la campagne 4,
corps porté depuis Le détour, perdait Premier contact par la fin datée. Cause : la première forme de la règle sautait les murs partout, aux deux bouts
compris. Le trait qui barre la brèche d'Azur, (80, 55) à (80, 58), va d'un mur de l'anneau à l'autre ; il était permis depuis le J2, et il était refusé
dix-neuf fois de suite, du tic 1 920 au tic 3 360. La règle devait ajouter des coupes, elle en retirait. Les deux bouts se lisent maintenant comme avant ; seul un mur
entre eux est sauté, à l'écran comme dans la commande. Essai J2-08 b bis, vu échouer : bout sur un mur, mur au milieu, et 400 traits au hasard dont aucun permis par ses
bouts n'est refusé par le trait entier. Essai J2-08 b ter : 600 traits entre des murs, jugés de même par l'écran et par la commande. Mutations L4 à L8, toutes prises ; L8 (un mur au milieu, à l'écran)
survivait sans J2-08 b ter.

Campagnes du Scripté (Éveil, Le détour, Premier contact, La lampe, corps porté) : de 1 à 20, la règle rendue et celle d'avant 157 (g) donnent les vingt mêmes parties, au tic près.
Premier contact y est gagné 18 fois sur 20. Sur les dix premières, 9 victoires contre 8 pour la version publiée (ce2a877), qui perd la 9 et la 10 par la fin datée.
Restent la 19 (fin datée) et la 3 : une Morsure coupe le corps en deux, le cœur passe sur le plus gros morceau, à 8 cellules de la brèche, et Azur le dévore au tic 2 542 après
l'avoir annoncé 6 s. La carte de fin dit alors « Ton organisme n'a plus de cellule » au lieu de dire qui l'a mangé : à corriger avec l'écran de T2a.

### 7.4 Essais refondus, mutations

- **Refondus, forme d'avant citée dans chacun** : les textes ci-dessus (arrivee-155, ressenti-s1, lentilles-j2, finitions-s1, fin-detour-155, relecture-u1e,
  ui-u1, carnet-acte2, offres-155) ; « la Lame se désarme » devenu « reste armée » (lame-155, controle-j2, J2-56 et J2-60 ii) ; la longueur d'une
  partie du Scripté, gagnée plus tôt (etiquettes-155) ; le modèle des touchers bruités (J1-18), qui suit la règle b. Aucun essai sauté ni ôté.
- **Mutations** : `tools/sondes/mutations-157.mjs`, 63 mutations. Les 27 des lettres i à m et les quatre du recousage rejouées à 737636a : 29 prises, deux survivaient
  (la Morsure sans le nom de sa souche, la part touchée sur une structure) ; chacune a maintenant son essai.
- **Suite**, au contrôle de GitHub : à ec8f694, 3 055 essais, 7 échecs, les six de la dette et la campagne 4 (reprise ci-dessus). À 498ae2a, la Lame corrigée, 3 056 essais, 7 échecs :
  les six de la dette et la fumée de `mutations-157.mjs`, dont la liste ne portait pas encore L4 à L8 ; complétée, elle passe. La campagne 4 regagne.

### 7.5 Ce qui attend T2

Relier deux bras et déplacer le cœur, comme ordres ; « Azur a recousu » après ta coupe (la trame ne le publie pas) ; montrer la zone où la Lame coupe ; la
faim à Premier contact, continue (14 à 24) sur un corps qui gagne : l'écran ne ment plus, la mesure reste à revoir.
