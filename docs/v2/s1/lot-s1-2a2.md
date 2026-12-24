# Tâche S1-2a2 du sprint S1 : Relier deux bras, et Déplacer le cœur à l'acte I (logique)

Lot S1-2, « des ordres, plus seulement des points » (T2a, décision 158 du cahier du J3, § 0.40, points b, d et e, et la note du directeur sur la
décision 162). Base : `j3` = 01445336. Essais d'abord, vus échouer, puis code. Toutes les mesures sont prises **sous charge** (4 cœurs partagés,
`nice -n 19`) ou à l'atelier de GitHub ; les tics n'en dépendent pas. **Pas d'écran ici** : personne ne peut encore donner un Relier à la souris.

**En bref.** La règle de Relier est faite et tient ses essais. **Ses deux mesures sont manquées sous la règle écrite** : la boucle ne tient pas, avec
aucune des variantes, et le Relier ne protège pas le flocon riche. La cause est la même : le refus « déjà reliés de près » interdit les boucles
courtes, qui sont celles qui servent. Rien n'a été recalé ; la proposition est au § 7.

| Point | Verdict | Valeur |
|---|---|---|
| Relier (158 d) : type 7, chemin, têtes, refus nommés, `relie`, chemin refait, champ 50 | **fait** | 19 essais ; aperçu d'accord avec la commande sur 300 paires |
| Où il s'ouvre (158 b) | **fait** | Le détour, Premier contact, La lampe, Le dédale ; ni l'Éveil ni Carmin |
| La borne de 20 cellules | **tenue** | elle laisse 77 %, 98 %, 89 % et 79 % des cas utiles (Détour, Premier contact, La lampe, Dédale) |
| Tenue de la boucle, 90 s après la jonction (8 sur 10) | **manquée** | règle nue 15 %, variante 1 54 %, variante 2 64 % : au directeur |
| Utilité au Détour (coupure − 25 %, dépense en hausse) | **manquée** | avec la parade du Scripté 5 → 10 tics ; sans elle 408 → 389 (− 4,7 %) : au directeur |
| Déplacer le cœur ouvert à Premier contact et à La lampe (158 e) | **fait** | prix et règle de J3-83 inchangés ; joué sur la vraie page |
| Marche de faim à Premier contact, rejugée par 155 (c) | **fait : elle reste** | sans elle, le Scripté perd la graine 2, malgré ses ordres ; `coeurFixe` n'est pas posée |
| J2-38 à Premier contact ; critère 162-1 | **tenus** | 10 sur 10 ; attendre 1, vivres 19, trancher 13, assaut 11 sur 20 |
| Un cœur pressé qui part se dégage-t-il ? (159 c) | **mesuré, mots retirés** | 23 fois sur 25 quand le trésor paie un pas ; il ne le paie que 25 fois sur 86 |

## 1. Fait

**La commande** (`src/logique/relier.js`, `intention.js`, `commandes.js`). `{ type: 'appeler', ordre: 'relier', x, y, x2, y2 }` pose une épingle de
type 7, un numéro et un jeton jusqu'à la jonction.

- *Chemin.* Le plus court chemin libre entre les deux bras (huit voisines ; ni mur, ni autre souche, ni corps ; un pas en biais est fermé par un coin),
  gardé dans l'état déclaré.
- *Effet.* La première cellule libre de chaque bout attire, comme la cible d'un Appel ; aucune autre. L'essai le vérifie à chaque tic.
- *Refaire.* Une fois par seconde : si un autre organisme a pris une cellule du chemin, ou si un bout est mort, le chemin repart de ce qui est déjà
  poussé. Sans chemin, l'ordre tombe avec sa cause et le jeton se libère.
- *Fin.* Le chemin entier au corps : événement `relie`, jeton libre au même tic, sans verrou.
- *Refus*, le premier qui vaut : bras (34, cause 1), détachées toutes deux (34, 5), mur (34, 2), déjà reliés de près (34, 4), trop loin (33, 3, avec le
  nombre de cellules), puis aucun jeton. Rien ne change alors dans la partie.

**La trame.** Champ 50 (détail au § 8), événements `relie` 64 et `relierTombe` 65, causes `CAUSES_RELIER`, refus 33 et 34 avec leur détail. **L'aperçu**
(`src/interface/relier.js`) refait la règle sur la seule trame. Documentés dans `docs/v2/modele.md` (§ 3.10, § 4, § 5) et `docs/v2/trame.md`.

**Les lieux.** `relier` est une aide du Détour ; il reste ouvert aux lieux suivants. (`notions.json` ne demande pas de phrase à une aide.) `deplacerCoeur` est une
aide de Premier contact et de La lampe. Le plafond de trois notions neuves (J2-50) n'est pas touché.

**Déplacer le cœur.** La règle est celle de J3-83, inchangée : un pas par seconde, 2 S par pas pris au trésor. Un monde de l'acte I dont le lieu ne la
nomme pas la garde fermée. Le Scripté de Premier contact déplace son cœur affamé vers le plus proche flocon tenu, d'autant de pas que son trésor en
paie : un ordre plus long bloquerait la marche de faim, qui est gratuite. **Un cœur qui marche déjà seul n'est pas envoyé** : un ordre l'en ramènerait
(corrigé après la première suite complète, § 9). Sous la marche de faim, il ne donne donc presque aucun ordre : 2 en dix parties.

**La ligne du sort** (159 c). Là où Tenir et Déplacer le cœur sont ouverts, l'écran disait « Tranche ce qui le presse, ou éloigne-le. ». Il dit partout
« Dégage-le : tranche à la Lame ce qui le presse. » (§ 3.5).

**Relivraison** (62 d) du Détour, de Premier contact et de La lampe à `docs/v2/j3/livraisons-acte1.json`, dix sur dix partout. Au Détour et à La lampe,
mêmes tics et mêmes empreintes qu'avant ; à Premier contact, mêmes tics qu'avant aux dix graines, et neuf empreintes sur dix.

## 2. Non fait

- **Rien n'entre dans la règle pour faire tenir la boucle** : aucune variante n'atteint 8 sur 10, et la décision dit alors « au directeur ».
- Aucun geste, aucun dessin, aucun texte de Relier : S1-2c2. S1-18 (vitesse des gestes) n'est donc pas mesurable.
- La ligne « Ton cœur a faim ici : déplace-le vers le flocon de l'est » (158 e) est de l'écran : S1-2c2. Lire d'abord le § 7, point 3.
- L'automate à l'écran ne sait pas déplacer son cœur : seul le Scripté le fait (§ 3.4).
- Le coût d'un aperçu n'a pas été mesuré.

## 3. Mesures

Toutes **sous charge**. Les relevés sont sous `docs/v2/s1/releves/`.

| Critère | Seuil | Valeur | Verdict | Commande |
|---|---|---|---|---|
| Longueurs (158 d) | la borne ferme au plus un cas sur trois | fermés : 23,5 %, 2,0 %, 10,6 %, 21,4 % | tenu | `node tools/sondes/relier-s1.mjs --longueurs --graines 1-10` |
| Tenue, règle nue | ≥ 80 % | **15,2 %** (5 sur 33) | **manqué** | `node tools/sondes/relier-s1.mjs --tenue --variante 0 --graines 1-10` |
| Tenue, variante 1 | ≥ 80 % | **53,8 %** (14 sur 26) | **manqué** | la même, `--variante 1` |
| Tenue, variante 2 | ≥ 80 % | **64,3 %** (18 sur 28) | **manqué** | la même, `--variante 2` |
| Utilité : coupure du flocon riche | − 25 % (médiane) | **5 → 10 tics** ; sans la parade du Scripté, 408 → 389 | **manqué** | `node tools/sondes/relier-s1.mjs --utilite --bras sans,regle --graines 1-20 [--sans-parade]` |
| Utilité : dépense de S | en hausse (médiane) | **2 178,5 → 2 175,5** ; sans la parade, 1 570 → 1 552 | **manqué** | la même |
| Utilité : victoires | aucune perdue | 20 et 20 ; sans la parade, 19 et 19 | tenu | la même |
| S1-20, Relier au Détour | la métrique du lieu change de plus de 5 % | **0 %** : victoire au tic 6 290 dans les 40 parties, avec ou sans | **manqué** | la même |
| S1-17, au Dédale (S1-2a1) | sans régression | J3-68 10 sur 10, mêmes lignes qu'au relevé s2a1b, durées ôtées | tenu | `node tools/verif-dedale.mjs --variante complet --graines 1-10` |
| S1-18 | ≤ 3 gestes par ordre | aucun geste ici | non mesuré | — |
| 155 (c) à Premier contact | aucune victoire du Scripté perdue ; ≤ + 15 % | **graine 2 perdue** ; médianes − 7,1 % (Scripté), − 6,9 % (écran) | non adoptée | `node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 1-10` |
| J2-38 | 10 sur 10 | 10, 10, 10 (Détour, Premier contact, La lampe) | tenu | `node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10` |
| 162-1, plans de Premier contact | attendre ≤ 2, vivres ≥ 12, trancher et assaut ≥ 10, sur 20 | 1, 19, 13, 11 | tenu | `node tools/sondes/plans-contact.mjs` |
| 159 (c), cœur pressé dégagé en 6 s | mesure | siège 33 → 38 sur 53 ; annonce 16 → 21 sur 33 (rien → déplacer) | mots retirés | `node tools/sondes/coeur-presse-s1.mjs --graines 1-10 --joueurs attendre,attendre3,vivres,trancher,assaut --expose` |
| S1-13, allocation d'un Relier posé | 0 octet | 0 | tenu | `node --test tests/alloc-s1.test.mjs` |
| Campagnes 1 à 10, jusqu'à Premier contact | comme à la base | mêmes issues et mêmes tics ; 1 et 5 perdues, **à la base aussi** | tenu | `node tools/sondes/campagne-s1.mjs --graine <g> --jusqua contact` |
| Premier Relier d'une partie, posé au tic 3 000 : désoptimisations | mesure | une, au tic de la pose (étape des jetons) ; aucune ensuite | dite | `node tools/desopt.mjs --scene explo --graine 8 --relier 3000 [--structures]` |

### 3.1 Les longueurs offertes

« Doubler » : le passage qui double un bras unique. « Joindre » : celui qui relie deux flocons tenus. « Coupe » : celui qui sauve un flocon à l'annonce
d'un scalpel. La dernière colonne compte les cas que **toute** la règle accepte : 20 cellules au plus, et un détour par le corps d'au moins deux fois
le passage.

| Lieu | Nature | Cas | Médiane | 20 au plus | Acceptés par toute la règle |
|---|---|---|---|---|---|
| Le détour | doubler | 232 | 8 | 100 % | 22 % |
| | joindre | 154 | 21 | 39 % | 5 % |
| | coupe | 14 | 9 | 100 % | 14 % |
| Premier contact | doubler | 66 | 7 | 100 % | 62 % |
| | joindre | 34 | 13 | 94 % | 26 % |
| La lampe | doubler | 112 | 10 | 100 % | 53 % |
| | joindre | 30 | 19 | 50 % | 0 % |
| Le dédale | doubler | 174 | 9 | 100 % | 2 % |
| | joindre | 74 | 33 | 28 % | 0 % |

**La borne de 20 peut rester.** Toutes natures réunies, elle ferme moins d'un cas sur trois partout. Seule la nature « joindre » en perd davantage au
Détour, à La lampe et au Dédale ; aller à 22, 30 et 41 cellules y ouvrirait deux cas sur trois. **Ce qui ferme, c'est « déjà reliés de près »** :
la règle entière accepte 61 cas sur 400 au Détour, 50 sur 100 à Premier contact, 59 sur 142 à La lampe et 3 sur 248 au Dédale. Au Dédale, l'ordre est donc
ouvert mais presque toujours refusé.

### 3.2 La tenue

Le Scripté joue ; la sonde ajoute un Relier dès qu'un cas utile le permet. Une boucle est « fermée » si ses deux bouts se tiennent encore par le
passage **et** par l'ancien bras.

| Règle | Posés | Joints | Mesurés | Fermées à 90 s | Détour | Premier contact | Le passage seul tient |
|---|---|---|---|---|---|---|---|
| nue | 58 | 45 | 33 | **15,2 %** | 3 sur 21 | 2 sur 12 | 27 % |
| variante 1 (descente lente 90 s) | 47 | 35 | 26 | **53,8 %** | 10 sur 17 | 4 sur 9 | 73 % |
| variante 2 (le jeton garde la boucle) | 51 | 38 | 28 | **64,3 %** | 12 sur 18 | 6 sur 10 | 93 % |
| hors décision : 1, ancien bras compris | 48 | 38 | 29 | 44,8 % | 9 sur 20 | 4 sur 9 | 59 % |
| hors décision : 2, ancien bras compris | 45 | 33 | 28 | 64,3 % | 12 sur 17 | 6 sur 11 | 89 % |

- **Sous la règle nue, une boucle vit 25 s** (médiane 250 tics) : c'est le mensonge que la décision craignait.
- **Sous la variante 2, le passage tient presque toujours ; c'est l'ancien bras qui lâche** : 8 des 10 boucles rouvertes ont encore leur passage. Le flux
  prend le chemin le plus court et abandonne l'autre. Quand le détour vaut deux fois le passage, l'ancien bras est condamné d'avance.
- **Sans le refus « de près »** (mesuré hors décision), la règle nue monte à 62 %, la variante 1 à 66 %, la variante 2 à 75 %. À 1 fois le passage au
  lieu de 2 : 31 %, 40 % et 43 %. Aucune n'atteint 80 %.
- Aux graines 5, 7 et 8 du Détour, sous la règle nue, aucun cas utile n'a permis un Relier.

### 3.3 L'utilité

Vingt graines appariées. Le Scripté du Détour double déjà son bras par ses Appels quand un scalpel s'annonce ; « sans parade » lui cache l'annonce, comme
un joueur qui n'y a pas pensé.

| Refus « de près » à | Joueur | Coupure (médiane, tics) | Dépense de S (médiane) | Victoires perdues | Critère |
|---|---|---|---|---|---|
| **2 fois (la règle)** | avec parade | 5 → 10 | 2 178,5 → 2 175,5 | 0 | **manqué** |
| | sans parade | 408 → 389 (− 4,7 %) | 1 570 → 1 552 | 0 | **manqué** |
| 1,5 fois | sans parade | 408 → 383,5 (− 6 %) | 1 570 → 1 668 | 0 | manqué |
| **1 fois** | avec parade | 5 → 0 | 2 178,5 → 2 030 | 0 | manqué (dépense) |
| | sans parade | **408 → 95 (− 76,7 %)** | **1 570 → 1 675** | 0 | **tenu** |
| aucun refus | avec parade | 5 → 0 | 2 178,5 → 2 019 | 0 | manqué (dépense) |
| | sans parade | **408 → 80 (− 80,4 %)** | **1 570 → 1 672** | 0 | **tenu** |

- Sous la règle écrite, la sonde n'a pu poser un Relier que dans 6 parties sur 20 sans parade : les deux bras qu'un scalpel sépare sont presque toujours
  « déjà reliés de près ».
- Avec la parade, dix graines sur vingt n'ont aucune coupure à réduire ; aux dix autres la médiane passe de 247,5 à 360,5. Les jetons pris par les
  Relier manquent à la parade.
- Variantes 1 et 2 sous la règle écrite : manquées aussi (avec parade 5 → 5 et 5 → 3,5, dépense en baisse ; sans parade 408 → 389 et 408 → 382, la
  variante 2 perd la graine 9).

### 3.4 La marche de faim à Premier contact

| Règle | Scripté : victoires | durée médiane | ordres de cœur | sucre encaissé | pas gratuits |
|---|---|---|---|---|---|
| marche de faim (gardée) | **10 sur 10** | 3 360 | 2 | 183 S | 264 |
| `coeurFixe`, le cœur en place | **9 sur 10** (graine 2 perdue) | 3 120 | 34 | 210 S | 0 |

La règle de 155 (c) demande aucune victoire perdue : la marche reste, le lieu ne change pas. À l'écran, l'automate gagne dix fois sur dix sous les deux règles
(3 480 → 3 240), mais il ne sait pas déplacer son cœur : aucun ordre.

Pourquoi le déplacement ne remplace pas la marche : un pas coûte 2 S au trésor, et un cœur affamé n'a pas de trésor. Dans les dix parties du Scripté, la marche
fait 264 pas gratuits, quand les cœurs n'ont encaissé que 183 S en tout, de quoi en payer 91. À la graine 2 : 28 pas de marche, 3 S encaissés.

### 3.5 Un cœur pressé par Azur

Azur ne presse presque jamais un cœur resté chez lui : un seul siège en 50 parties, trésor vide. `--expose` met donc en scène un joueur qui mène son cœur
au front : 86 instants, dont 53 sièges et 33 annonces de sort.

| Instants où… | Nombre | Dégagés en 6 s, sans ordre | … en déplaçant | Cœurs perdus, sans ordre | … en déplaçant |
|---|---|---|---|---|---|
| le trésor paie au moins un pas | 25 | 13 | **23** | 11 | **1** |
| il n'en paie aucun | 61 | 36 | 36 | 19 | 19 |

**Le geste sauve le cœur ; c'est le prix qui l'interdit.** Trésor porté à 40 S : 86 dégagés sur 86, aucun cœur perdu. Une ligne lue par tous les joueurs ne peut
pas promettre ce que 61 sur 86 ne peuvent pas faire : les mots « ou éloigne-le » sont retirés.

## 4. Essais et mutations

| Commit d'essais | Vu en échec | Code |
|---|---|---|
| f3232e06, fumée de la sonde des longueurs | module absent | 5388a72c |
| c534adee, `relier-s1` (16 essais) et sept refontes | `relier-s1` : 16 essais, 0 passe, 16 échouent (« ordre invalide », puis « Cannot find module … relier.js ») ; un échec par refonte | c338fb2b |
| f3e3e778, allocation d'un Relier posé ; `route-s1`, `trame-j2` | 160 octets par seconde ; un échec par refonte | c338fb2b |
| 617bec9c, `deplacer-acte1` (5), `scriptes`, `commandes`, `donnees-lieux` | 5 sur 5 ; puis un échec par fichier | 5cfc20ab |
| 6f645682, `boutons-u1d` | 3 essais, 1 échec | 5cfc20ab |
| 318a2298, quatre fumées de sondes | 4 sur 4 | 64d78752 |
| 5689e8e7, la ligne du sort | 46 essais, 1 échec | 5be932e0 |
| 27849ab0, fumée des mutations | « Cannot find module » | 76191ac0 |
| de2a7950, le Scripté et un cœur qui marche déjà seul (`scriptes`) | 1 essai, 1 échec : un ordre vers (43, 30) au lieu d'aucun | 2068d6b1 |
| déjà là : `tic` (première commande tardive), `contact-campagnes-72` (campagne 4) | rouges au run 51609661587 (§ 9) | 2068d6b1 |
| 4ffe2dda, 599c03b8, fumées de `desopt.mjs --relier` et des ordres de cœur | « option inconnue --relier » ; champ absent | 1673fbe1, d093720b |
| 5a24ead0, trois essais de `relier-s1` | **nés verts**, dits tels ; leur échec est celui des mutations | — |

Chaque essai refondu cite sa forme d'avant. Deux essais de `relier-s1` ont eu leur tirage et leurs trames corrigés dans f3e3e778, avant le code, seuils
inchangés.

**Mutations** : `node tools/sondes/mutations-s2a2.mjs <copie>`, **67 sur 67 prises** sur le code final (à l'atelier de GitHub). Au premier passage dix survivaient (O3, P1, P4, A1, A5, A6, C6, E2, S3,
S4) : les trois essais nés verts en prennent la plupart ; les autres étaient jouées sur un essai qui ne voyait pas la ligne mutée, et le sont sur le bon
(E2, décrite de travers, a aussi changé de nom). La correction du § 9 en ajoute trois (D8, T7, L3) et en ôte une : L1, prise jusque-là, est devenue équivalente
(même état, 0 octet alloué).
Les lignes changées ici ont cassé des motifs de huit outils (i3, i3b, i4, s1a, s1b, s1c, s1f, s2a1) : remis à jour, leurs onze mutations rejouées, toutes prises.

## 5. La vraie page et la suite complète

**Page**, 1 400 × 966, graine 1. *Premier contact* : un Appel, puis la feuille du cœur porte [Déplacer le cœur] ; un clic hors du corps répond « Trop loin : ton
cœur n'atteint que les cellules éclairées » ; une cellule du corps montre « 6 pas · coût 12 S » ; [Confirmer] mène le cœur de (22, 57) à (28, 56). *Le détour* : un Appel,
12 s. Rejoué sur le code final, console, exceptions et avertissements écoutés, avec un témoin qui prouve l'écoute : rien aux deux lieux. Vu en passant : le panneau dit maintenant « Trésor plein : dépense-le (Déplacer le cœur) » à Premier contact, ce qui est juste.

**Suite complète** : § 9.

## 6. Écarts au cahier

1. **Un bout est un bras, pas une cellule** : la cellule choisie et celles du corps à 3 cellules d'elle au plus. Un clic au milieu d'un amas n'a pas de voisine
   libre ; la règle littérale l'aurait refusé.
2. **Un cinquième refus**, cause 5 : deux parts détachées du cœur toutes les deux. Rien n'y pousse, l'ordre resterait planté jusqu'à l'usure. La décision
   l'exclut (« l'une sur une part détachée ») sans lui donner de phrase. Proposition : « Un bras au moins doit tenir à ton cœur ».
3. Un chemin refait de plus de 20 cellules fait tomber l'ordre, avec la cause « trop loin ».
4. Un Relier s'use comme un Appel (`usure`, 300 tics sans une cellule de plus). Au Dédale, sans usure, il reste jusqu'à [Lever].
5. La commande juge la maille vraie. Une cellule d'Azur dans la pénombre est donc libre pour l'aperçu et prise pour la commande.
6. Un chemin coupé et refait alloue une liste neuve, une fois par coupure ; hors de là, rien. Le premier Relier d'une partie désoptimise une fois l'étape
   des jetons, au tic de la pose ; aucun essai d'avant ne couvre cet ordre.
7. `remplacer` un Relier sans ordre en fait un Appel ; `remplacer` avec « relier » est refusé 34, comme pour la Route.
8. Au Dédale, `deplacerCoeur` reste écrite « neuve » dans `notions.json`, alors que deux lieux l'ouvrent avant lui par une aide.

## 7. Au directeur

1. **Le refus « déjà reliés de près ».** À 2 fois le passage, et avec la borne, il ferme 85 % des cas utiles au Détour et 99 % au Dédale ; l'utilité est
   manquée. *Proposition : 1 fois au lieu de 2.* L'utilité tient alors pour un joueur qui n'a pas paré (408 → 95 tics, dépense en hausse, aucune victoire
   perdue) ; sans aucun refus, à peine mieux (80). Les cas acceptés passeraient de 15 à 42 % au Détour, de 50 à 80 % à Premier contact, de 42 à 46 % à La lampe,
   de 1 à 13 % au Dédale, au moins (calculé du relevé des longueurs, sur le seul passage le plus court). Un seul nombre change, `DETOUR_MIN`, dans la règle et
   dans l'aperçu.
2. **La tenue.** Aucune variante n'atteint 8 sur 10, même sans ce refus (75 % au mieux). Trois voies :
   - **(a) mesurer le passage, pas la boucle** *(ma proposition)* : sous la variante 2, il tient 9 fois sur 10 (93 %). L'écran dirait « Passage ouvert »,
     sans promettre une boucle ;
   - (b) garder la règle nue et ne rien promettre : la boucle vit 25 s ;
   - (c) étendre la descente lente à l'ancien bras, l'ordre gardant son jeton : mesuré (dernière ligne du § 3.2), 64 %, cela ne suffit pas.
   Avec (a) et un seuil à 1 fois, la variante 2 perd une victoire sur vingt sans parade (graine 1), et la dépense y baisse : à rejuger ensemble.
3. **« Ton cœur a faim ici : déplace-le vers le flocon de l'est » promet ce que le prix interdit.** Le flocon de l'est est
   à 27 pas du départ au moins, soit 54 S, pour un trésor de 15 S au plus, presque toujours vide quand la faim s'annonce (§ 3.4). Propositions : (a) dire la ligne
   seulement si le trésor paie un pas ; (b) le pas gratuit pour un cœur affamé : il marche déjà gratuitement tout seul, l'ordre lui donnerait une direction.
   Je préfère (b) ; c'est une règle, donc à vous.
4. **Un cœur pressé.** Même cause. Un pas gratuit pour un cœur pressé rendrait « éloigne-le » vrai (86 sur 86 dans la mise en scène).
5. **S1-20 au Détour** ne peut pas voir le Relier, comme il ne voyait pas la Route : la victoire y est datée par la donnée. La mesure de 158 (d), la durée de coupure,
   est la bonne.
6. **Le dédale** ouvre Relier (« tous ») et le refuse presque toujours : 3 cas acceptés sur 248, et guère plus à 1 fois (point 1).
7. **Deux campagnes sur dix se perdent à Premier contact** (la 1, plus de cœur, au tic 3 536 ; la 5, plus de cellule, au tic 3 082), sans un seul ordre de cœur,
   et aux mêmes tics à la base 01445336 : cette tâche n'y change rien. Aucun essai ne les joue (`contact-campagnes-72` joue la 4 et la 10). À inscrire à la dette,
   ou à une tâche.
8. À relire : la phrase proposée à l'écart 2.

## 8. Pour S1-2c2 (l'écran)

- **Commande** : `{ type: 'appeler', ordre: 'relier', x, y, x2, y2 }`, deux cellules du corps. [Lever] verrouille le jeton 60 tics.
- **Aperçu** : `apercuRelier(vue, a, b)` rend `{ refus, cellules, chemin }` ; `refus` est `null` ou `{ code, cause }`, `chemin` le passage à dessiner, bouts compris.
  Ne le recalculer que si le pointeur change de cellule.
- **Refus** : 34 cause 1 « Choisis deux bras différents » ; 34 cause 2 « Un mur : aucun passage entre ces deux bras » ; 34 cause 4 « Ces deux bras sont déjà reliés
  de près » ; 34 cause 5, phrase à choisir (§ 6, 2) ; 33 « Trop loin : N cellules, 20 au plus ». Dans l'événement de la trame, a3 vaut l'organisme + 16 × la cause pour 34,
  et N pour 33.
- **Champ 50**, ordre 7 : `OR_JALON` cellules poussées, `OR_NB_JALONS` et `OR_SEUIL` la longueur N, `OR_X1` à `+3` les deux bouts, `+4` à `+6` les pas du passage. Ne pas les
  relire à la main : `cheminRelier(vue, ligne)` rend le passage.
- **Événements** : `relie` (64) et `relierTombe` (65 ; cause 1 un bras perdu, 2 plus de passage, 3 trop long).
- **La ligne du Relier ne doit pas promettre la parade du scalpel** tant que le point 1 du § 7 n'est pas tranché : la mesure ne la montre pas. « Boucle fermée : ces deux bras
  tiennent l'un par l'autre » est vraie au tic de la jonction, et fausse 25 s plus tard dans la moitié des cas.
- **Déplacer le cœur** : le geste, la feuille et l'aperçu (cellules éclairées, pas, coût) existent déjà ; vus sur la page à Premier contact, tenus par un essai à
  La lampe. Il manque la durée (un pas par seconde) et la ligne
  de faim (§ 7, 3).

## 9. La suite complète

Elle se lit dans la CI de GitHub (« Vérification »), pas ici.

| Commit | Run | Essais | Échecs | Hors de la dette nommée |
|---|---|---|---|---|
| 01445336 (la base) | 51576221128 | 3 161 | 6 | 0 |
| bf757f86 (premier rendu) | 51609661587 | 3 193 | 8 | **2, nés de cette tâche** |
| 74a3cdfe (code corrigé) | 51622577011 | 3 193 | 6 | **0** |
| d008d275 (outils, fumées, relevés, documents) | 51630675295 | 3 195 | 6 | **0** |

Les six de la dette : coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, trésor à deux nutriments (05807ab).

**Les deux défauts du premier rendu, corrigés** (2068d6b1) :

1. *La campagne 4 perdait Premier contact* (`contact-campagnes-72`). Affamé, le cœur marchait gratuitement vers la nourriture ; le Scripté l'en ramenait par treize ordres
   payants et vidait le trésor. Il laisse maintenant marcher un cœur qui marche. Essai ajouté, vu en échec (de2a7950). Les mesures de Premier contact où il joue sont
   refaites (§ 3) ; les plans et le cœur pressé, rejoués aussi, n'ont pas changé d'une ligne.
2. *Une première commande tardive désoptimisait le tic* (`tic`). L'étape des jetons lisait toutes les épingles à chaque tic, même sans aucun Relier. Elle lit maintenant un
   compte des Relier posés ; sans Relier, elle ne fait rien.
