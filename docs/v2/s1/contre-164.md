# Contre-épreuve de la réunion 163 (décision 164, points a à e ; J3-111)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot. Tête éprouvée : `claude/ordre-juste` = 5a21b2e5 ; base publiée : 793778c0. Copie propre : `/tmp/contre-164` ; l'historique et les mutations se jouent
dans des copies jetables. Tout est joué **sous charge** (`nice -n 19`, 4 cœurs partagés). La suite complète est lue dans la CI.

**Verdict : renvoyé, pour ce que le cahier demande en plus de 164, pas pour 164.** Les quatre critères de 164 (e) sont tenus et tous reproduits, avec les relevés de l'auteur et avec mes propres tirages.
Deux choses restent avant la publication :

- **D1.** La décision 165 (§ 0.47) met trois points « dans la réunion 163, avant sa publication ; la contre-épreuve de la réunion les juge avec 164 ». Aucun des trois n'est à 5a21b2e5. Elle a été écrite pendant que l'auteur finissait :
  ce n'est pas sa faute, c'est du travail à faire.
- **D2.** Le rapport affirme qu'un bout délié ne mord pas. **Il mord.** La décision 168 (b) vient d'en faire une phrase à écrire à l'écran (« Ce bout est délié : il ne mord pas ») : elle serait fausse environ une fois sur trois.

## 1. Les critères

| Critère | Ce que j'ai joué | Résultat | Verdict |
|---|---|---|---|
| **164-1** | la vraie page, `VISER=douteux POINTS=200`, avec un **autre tirage** que l'auteur (`tirage(9164 + i)`), 1400 × 966 puis 390 × 844 | **200 points, 0 Appel, 200 feuilles, 200 offrent les deux**, aux deux tailles ; [Appel au flocon] en tête 188 et 185 fois | tenu |
| **164-2**, les six | `ordre-164.mjs ratees` | 2 mordent (3,82 et 4,41 S), 4 dites « Trop loin » avant de confirmer, 0 sans rien dire ; identique au relevé | tenu |
| **164-2**, l'inverse | `ordre-164.mjs contact`, puis **mon tirage**, qui prend aussi les contacts d'un bout délié (100 Morsures de la politique, 100 du plan trancher) | l'auteur : 0 fausse alerte, 57 mordent, identique ligne à ligne. Le mien : « Trop loin » dit 3 fois sur 200, et les 3 ne prennent rien. Voir D2 pour les bouts déliés visés exprès | tenu |
| **163-1** | `VISER=points`, mon tirage (`9163 + i`), 200 points par scène | 1400 : **200, 200, 200** Morsures au glisser et autant de feuilles au toucher ; portrait : **200, 198, 196** ; sol nu : 0 et 0 partout | tenu |
| **163-2** | `VISER=rates` | **7 sur 7** ; l'aperçu de 2:37, 4:00, 4:07 et 4:20 dit « Trop loin pour mordre : ton corps ne la touche pas ici », [Appel jusqu'ici] puis [Mordre quand même] | tenu |
| **163-3** | 32 journaux d'Éveil et du Détour | sha256 `1155a6d7…fbc56e`, celui d'avant le lot A | tenu |
| **163-4 / 162-1** | `plans-contact.mjs`, graines 1 à 20 | attendre **1** (2 au plus), attendre3 **5** (5), vivres **20** (12), trancher **13** (10), assaut **10** (10) ; les 100 parties identiques au relevé | tenu, deux lignes à leur borne |
| Politique d'écran | `merci-contact-v1.mjs`, graines 1 à 20 | **20 sur 20** ; identique au relevé, temps de calcul mis à part | tenu |
| J2-38 | `arene.mjs --critere J2-38`, graines 1 à 10 | **10 sur 10**, mêmes tics | tenu |
| Autres lieux | `empreintes-s1c.mjs`, cinq lieux, graines 1 et 2, 6 000 tics, **ici et à 793778c0** | les deux sorties sont égales à l'octet | tenu |
| **163-5** | `cause-163.mjs` | graine 13 : 727 → 226 S, faim au tic 1379, **0 s** ; graine 14 : 1 177 → 145 S, tic 1769, **0 s** | tenu |
| **164-4** | `alloc.mjs --scene duelMiroir`, seul | 29 288 octets pour 48 436 au plus, 0 ramassage | tenu |
| **164 (c)**, sauvegarde | l'essai (130 tics, deux départs), et une sauvegarde faite par **la version publiée** (793778c0, Premier contact, tic 600, `.bin` et `.json`) reprise ici | l'essai passe ; l'ancienne sauvegarde se relit, `faimCoupe` y prend ses valeurs neutres, la partie avance | tenu |
| **164 (d)** | captures et essais ; recherche de prénoms dans les lignes ajoutées | la parade dit ce que tes Appels libres permettent ; l'étiquette du combat attend ; aucun nom de personne | tenu |
| **165 (a), 165-1** | `VISER=points CRAN=0`, portrait | fil mince **240 Morsures sur 270** (89 sur 100), front **255 sur 284** (90 sur 100), pour 95 au moins ; loin d'une épingle, 200 sur 200 aux deux (fil mince joué en deux passes) | **pas fait** |
| **165 (b)** | `cartes-163.mjs . --plans=vivres --graines=1-10` | 10 victoires par la faim, **8 sans ligne « Ce qui a compté »** | **pas fait** |
| **165 (d)** | `EXCEPTIONS_TACHES` de `tools/verif-j3.mjs` | 4ab3d8f0 n'y est pas | **pas fait** |

165 (c), le plancher de 100 S, est ôté (cda459df, venu avec df8284ea).

## 2. Défauts

**D1, majeur : la décision 165 n'est pas portée.** Trois points, dans l'ordre où le joueur les sent :
- (a) `src/interface/visee.js` : `PASSENT` garde `epingleRivale` au glisser comme au toucher. Au portrait, au palier où une partie commence, un glisser vers sa peau part encore en Appel, souvent, quand une épingle d'Azur est à côté : c'est la
  plainte même du joueur. Sous une épingle d'Azur seule (celles du joueur mises à part, comme le veut 165-1), **30 glissers sur 70** au fil mince et **29 sur 84** au front ne mordent pas. Compte fait par `viser-163.mjs`, `CRAN=0`, où
  `avantElle` ne met plus à part que les épingles du joueur et les flocons libres.
- (b) `src/interface/textes/fins.js` : sans coupe, ni Morsure, ni flocon visé, la carte se tait. À la graine 1, le joueur tient quatre flocons et l'écran ne le dit pas.
- (d) la refonte tardive de I7 à `EXCEPTIONS_TACHES`.

**D2, majeur : « ce bout n'est plus relié au cœur, la règle ne le laisse pas mordre » est faux** (`lot-164.md`, « Au directeur », n° 1). `demandeContact` (`src/logique/contact.js`) demande une cellule vivante, dans le couloir, à plus de 0,3 de S,
avec une voisine d'Azur ; elle ne lit jamais la liaison au cœur. `portee-morsure.js` le sait et l'écrit en tête (« une chose en plus, demandée par la décision »). La preuve, graine 5, tic 2120, Morsure en (64, 61), l'écran disant « Trop loin » :

| Tics après l'ordre | S pris à Azur | cellules qui mordent, reliées | déliées | l'écran |
|---|---|---|---|---|
| 40 | 0 | 0 | 2 | Trop loin |
| 50 | 0,34 | 0 | 2 | Trop loin |
| 60 | 2,12 | 0 | 1 | Trop loin |
| 70 | 2,64 | 0 | 0 | la cellule visée est morte |

La même partie sans la Morsure : 0 S. Sur les cellules d'Azur que **seul** un bout délié touche, l'écran a dit « Trop loin » 73 fois (politique et trancher, graines 1 à 10) ; la Morsure a pris du S **26 fois** avant que l'écran cesse de le dire,
au moins 1 S 17 fois. Au contact ordinaire, c'est 57 sur 100. Le code suit la lettre de 164 (b) (« reliées au cœur ») ; c'est la raison donnée qui est fausse, et 168 (b) s'appuie dessus. La situation est rare : 4 contacts sur 200 tirés au hasard.
Attendu : le rapport corrigé, et une phrase vraie à l'écran (voir « Au directeur »).

**Mineurs.**
- **m1, sept gardes sans essai.** Mes mutations qui survivent, essais voisins compris (41 à 206 essais) : ses vivres notés après sa décision (`regles.js`) ; pendant la question, le doute lu avant l'étiquette, et à la fermeture d'une feuille, avant
  l'épingle (`controle.js`, deux) ; le second cœur du joueur ignoré (`portee-morsure.js`) ; les boîtes des annonces passées gardées (`annonces.js`, `tronquer`) ; l'Appel du doute parti à l'étendue (`visee.js`, `solDouteux`) ; aucun doute dans l'anneau de son
  cœur, pourtant déclaré au rapport (`controle.js`). Une huitième survit, la dernière cellule à égalité dans `plusEpaisse` : elle est équivalente, rien à faire.
- **m2, un compte que le rapport tait.** Au portrait, sur le fil mince, 56 des 123 points bleus que je tire sur un flocon libre sont au-delà de la portée d'Azur (30 sur 97 au relevé de l'auteur) : ils posent l'Appel (1) ou disent « déjà appelé » (55). Le rapport ne
  donne que « 98 pixels bleus sur 100 », le compte de toute la peau. J'ai lu leur teinte : une seule tache de 12 × 8 px, à 2,3 à 2,9 cellules d'elle, turquoise, entre sa peau et la lueur du flocon. Rien à corriger, un nombre à dire.
- **m3, un commentaire inexact.** `portee-morsure.js` : « à chaque tic, le couloir d'une Morsure va… ». La règle le refait à la fin de chaque pouls (`regles.js`, `entretenirMorsures`). L'écran, lui, le refait à chaque lecture : il peut devancer la règle
  d'un pouls au plus.

## 3. L'ordre des essais, et les mutations

Rejoué dans une copie, chaque commit d'essais sur le code d'avant : 994449f1 **2 échecs sur 3**, 09ce41d0 **4 sur 5**, puis 7c7f7257 26 sur 26 ; a1ab2c97 **9 sur 19**, puis 37be3c76 19 sur 19 ; 5ac11ac7 **6 sur 6**, puis 7add9b37 6 sur 6 ;
cf00f605 **1 sur 8**, puis 158f6f11 8 sur 8 ; a2984505 **4 sur 9**, puis 433633b4 9 sur 9. Quatre commits de code retouchent aussi un essai ou son aide, sans en affaiblir aucun. Les refontes citent leur forme d'avant. À la tête, les onze fichiers d'essais du lot : 92 sur 92.

- **De l'auteur** : `mutations-164.mjs`, **44 sur 44 prises**. Les 52 outils `mutations-*.mjs` passent `--verifier`.
- **À moi, 22** : 14 prises. Signes : une hausse prise pour une coupe (4 essais), l'Appel du côté opposé au corps, le mot évité sous l'épingle. Ordre : la voisine d'indice le plus grand. Oublis d'état : les vivres d'avant jamais renotés, le regain compté sur
  la mauvaise valeur, le mot de la question gardé, l'aperçu laissé ouvert, [Mordre quand même] resté au contact, le sol non posé (7 essais), le cercle dessiné du flocon ignoré, une cible reprise dite trop loin, « vient manger » d'une rivale
  repue, la réserve d'un autre nutriment. Sept survivent et une est équivalente : m1.

## 4. Le diff et la CI

- 195 fichiers, lus ligne à ligne. `src/data`, `src/logique/lieux` et `scenes.js` : aucune différence avec la version publiée. La règle neuve (c) est celle de la décision, ses deux nombres (la moitié, 100 S) aussi ; l'écran ne lit que la trame.
  Aucun essai sauté, retiré ou renommé. Les quatre fusions n'ont de conflit que dans `taches.md`, les deux lignes gardées. Les 70 messages portent les deux lignes de fin.
- **CI de 5a21b2e5**, run 51699992612, tâche 159818827508, journal relu : **3 233 essais, 3 227 verts, 6 échecs** (664, 665, 845, 847, 848, 2959), exactement la dette nommée ; ni intermittent, ni sauté.
- `npm run verifier` : code 0, 250 fichiers. `verif-j3.mjs --taches` : 88 violations contre 79 à la version publiée ; parmi les neuves, les quatre fusions, rien « hors tâche ».
- Le coût de la portée lue par l'écran : 0,16 ms à la médiane, 0,40 ms au pire, sur 135 cellules visées.
- **Captures** : douze des vingt regardées. L'ordre des boutons, la taille au doigt et les phrases vont. Restent les étiquettes qui se couvrent (« 3 S » sur « d'abord », « Azur · Humeur » sous l'aperçu), dites au rapport, à S1-2c2.

## 5. Ce que je n'ai pas vérifié

Un vrai téléphone, un vrai rendu, un joueur neuf (163-6). La sonde des parades (15 coupes) : lue, non rejouée. La vraie page est Chromium sans tête.

## 6. Au directeur

1. **168 (b), le texte.** « Ce bout est délié : il ne mord pas » serait faux. Deux voies : garder la phrase sans cette moitié (« Ce bout est délié. Recouds-le d'abord. »), ou compter un bout délié comme un contact ordinaire dans `portee-morsure.js`, en ôtant
   la liaison au cœur, une condition que la règle n'a pas : l'aperçu ordinaire s'affiche alors, et rien n'est à écrire. Je propose la seconde. Elle change la lettre de 164 (b) et l'essai qui la garde : elle demande ta décision.
2. **Avant la publication**, dans la même branche : 165 (a), (b), (d), puis 168 (a), (b) et (h), écrites après ce commit et donc non jugées ici. « Azur mordra ici dans 10 s » y est encore (`textes/acte1.js`, l. 561) pour 60 tics.
3. **attendre3 (5) et assaut (10) sont à leur borne** ; 168 (f) dit comment juger si une correction en fait sortir une.
