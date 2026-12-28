# Lot T3-5 : le dédale dit vrai jusqu'au bout (décisions 254 c, 259 et 261 du cahier du J3)

Deux joueurs neufs ont gagné le dédale sur T3-3, et ont dit ce qui les avait trompés. Ce lot corrige cinq phrases (254 c), une règle sous [Garde Forte] (259), et un cœur qui s'arrêtait à un pas de la sortie (261).

Les mesures sont prises sur les graines 4601 à 4800. Au dédale, « la route » joue de neuf façons : sans ou avec deux Tenir, et [Garde Forte] à des moments différents.

## 1. Un Tenir qui prend le sucre se nomme

Avant, l'Objectif disait « ton Trésor est presque vide » pendant que deux Tenir buvaient tout. Maintenant : « Cœur lent : ton Tenir prend le sucre. », ou « tes Tenir prennent le sucre ». La feuille du cœur le dit aussi, et la carte de fin en fait une cause : « Tenir prenait le sucre. », puis « Pour gagner : touche une épingle Tenir, puis [Lever], quand ton cœur est lent. »

**Ce que lever ses Tenir donne**, une fois son bras arrivé, à la Garde du départ (70 parties, rejouées avec et sans) : 9 pas en trente secondes, puis 18 ; 19 pas en une minute, puis 40. Le cœur sort 84 s plus tôt en médiane. Relevé [t35-heure](releves/t35-heure.jsonl).

**« Lève-le : au moins 2 pas de plus en 30 s. »** ne se dit que si le Tenir a poussé 300 pointes au dernier pouls, et s'il reste plus de 25 pas.

| | pouls | 2 pas de plus au moins | moins vite |
|---|---|---|---|
| graines du réglage (4601 à 4640) | 90 | 85 | 0 |
| autres graines | 156 | **144 (92 %)** | 0 |

**Sous [Garde Forte], aucun Tenir ne se nomme**, et le conseil se tait : depuis la décision 259 (§ 6), les lever ne sert presque jamais, 25 fois plus vite et 83 fois moins vite sur 214. La décision 259 (b) demandait de garder le conseil ; la mesure dit non, et 261 (e) l'a confirmé. Relevé [t35-lever](releves/t35-lever.jsonl).

## 2. Un conseil mène à son bouton

« [Garde Forte] : 1 pas toutes les 2 s au moins, au lieu de 6. Ton bras pousse moins. »

- **Toucher la phrase** ouvre le panneau Pouls, où le bouton se trouve. La feuille du cœur porte elle-même [Garde Forte].
- **Les nombres** viennent de ce que le panneau Pouls annonce déjà : le plus bas des trois derniers pouls. « Tout de suite » est retiré : le sucre met un pouls à venir.
- **Elle ne se dit que si elle change quelque chose** : sous 3 S par pouls promis, elle se tait.
- **La mesure**, sur les graines 4641 à 4680, règle de 259 comprise : dite 267 fois, juste **254 fois (95 %)**, le cœur plus rapide 267 fois. Relevé [t35-conseil](releves/t35-conseil.jsonl).

## 3. « Sorti dans » est retirée

- Juste à 30 % près **47 fois sur cent** (2 071 lectures, 360 parties), et 50 sur 160 parties de quarante graines de plus (1 000 lectures). Selon la façon de jouer, de 39 à 61.
- La meilleure de cinq formules fait 92,7 % sur des graines neuves, mais choisie après coup. Sur la partie du joueur neuf qui avait cru perdre, elle se trompe 13 fois sur 19. (Calcul fait une fois, hors du dépôt.)
- La décision demandait neuf fois sur dix, sinon le silence. « Encore N pas » et « Temps restant » restent. Relevé [t35-heure](releves/t35-heure.jsonl).

## 4. Le sucre d'un bras rétracté

- **« Rétracter : 26 cellules, 11 S reviennent dans ton corps en 18 s »**, au lieu de « te rendent 11 S ». Le corps reçoit bien ce qui est promis (103 % en médiane), et le boit : au dédale, ton Trésor n'en voit que 5 % au bout de 18 s, et 15 % au bout d'une minute.
- **« Rompu ici… ton corps le recoud »** ne se dit plus d'un bras que tu viens de rendre. Avant, sur 120 parties : 5 fois au dédale, 1 au Détour, 2 à Carmin.
- Relevé [t35-rendre](releves/t35-rendre.jsonl), avant la correction. La sonde `rendre-t32` a une option de plus, `--ecran`.

## 5. « Encore N pas » ne remonte pas sans le dire

« Encore 164 pas jusqu'à la sortie, 8 de plus : son chemin a changé », pendant trois pouls ; plié, « 8 de plus ». Un ou deux pas de plus ne se disent toujours pas. C'est rare chez les automates (3 parties sur 360) ; un joueur neuf l'a noté : « Encore 151 pas », puis 152, et plus loin trois pas faits pour un compté.

## 6. Sous [Garde Forte], Tenir et ton cœur partagent (décision 259)

**Le défaut.** Un Tenir se servait dès 0,25 de sucre dans la pointe, ton cœur au-dessus de 0,45. [Garde Forte] disait « ton cœur d'abord » et servait Tenir d'abord.

**La règle.** Sous [Garde Forte], une pointe qui va à un Tenir attend le même seuil que ton cœur. Rien d'autre ne change, à aucune autre Garde. Le panneau dit « partage avec ton Tenir », ou « tes Tenir ». Elle est seule dans son commit (`76acc7a5`), avec ses mots.

| gagnées sur 40, deux Tenir | Forte au bout du bras | Forte vers 7:10 | Forte dès le départ | La lampe, Forte |
|---|---|---|---|---|
| avant | 37 | 37 | 39 | 34 |
| A : Tenir attend toujours | 38 | 39 | **16** | 34 |
| B : Tenir attend une fois le bras arrivé | 38 | 39 | 39 | 34 |
| **C : le même seuil, 0,45** | 38 | 39 | 40 | **37** |
| D : Tenir attend si le cœur ne peut pas payer son pas | 37 | 39 | 40 | 34 |
| seuil 0,6 | 38 | 39 | **20** | 36 |

Relevé [t35-variantes](releves/t35-variantes.jsonl). À Premier contact, vingt parties sur vingt identiques.

**À Carmin**, tel que publié, rien ne bouge : le lieu n'ouvre ni Tenir ni le service relatif. **À savoir pour T3-6** : sur un Carmin d'essai qui ouvre les deux, deux Tenir sous [Garde Forte] coûtent 5 P de stock (33,3, puis 28,2 ; 100 paires, intervalle de 1 à 9) ; un seul Tenir n'en coûte pas (29,7, puis 31,4). L'automate n'y gagne jamais, avant comme après. Un essai rougit si Carmin ouvre Tenir un jour. Relevé [t35-carmin](releves/t35-carmin.jsonl).

**Le jugement de 259, une fois, graines 4681 à 4720 : MANQUÉ.** La borne était « aucune façon ne gagne moins ».

| gagnées sur 40 | avant | C |
|---|---|---|
| Forte au bout du bras | 40 | **38** (perdues : 4682 et 4705) |
| Forte vers 7:10 | 40 | 40 |
| Forte dès le départ | 40 | 40 |

Il reste écrit ainsi, et ces graines ne se relisent pas. Relevé [t35-jugement-259](releves/t35-jugement-259.jsonl). La cause n'était pas le sucre : le cœur arrivait plus tôt, à un pas de la sortie, et y attendait son corps jusqu'à la fin (§ 7).

## 7. Le dernier pas (décision 261)

**Le défaut.** Un cœur envoyé dehors allait à la cellule de son corps la plus proche de l'endroit demandé. À un pas de la sortie, une cellule de son corps déjà dehors, juste à côté, n'était pas plus proche que la sienne : il attendait. **Dix-sept des dix-huit parties perdues** des 360 premières finissaient ainsi, et les deux du jugement de 259.

**La règle (a).** Là où l'objectif est de sortir ton premier cœur, ce cœur envoyé dehors prend avant tout une cellule de ton corps déjà dehors, la plus proche de lui. Ailleurs, et pour tout autre cœur, rien ne change : il allait déjà à la cellule la plus proche, et n'attendait que s'il y était.

**Les parties d'avant, rejouées** (4601 à 4640, neuf façons) : 342 gagnées sur 360, puis **359**. Aucune ne sort plus tard. Les dix-sept défaites à un ou deux pas de la sortie sont gagnées. La seule qui reste, graine 4622, est une vraie défaite : [Garde Forte] choisie trop tard, il lui restait 45 pas.

**Rien ne bouge ailleurs** : 190 parties sur 190 identiques à l'octet.

| lieu | plan | parties | ordres du cœur | pouls à attendre |
|---|---|---|---|---|
| Premier contact | ordres au hasard | 40 | 481 | 505 |
| Premier contact | tel quel | 20 | | 1 |
| La lampe | ordres au hasard | 40 | 645 | 990 |
| La lampe | tel quel | 20 | | |
| Le dédale | sans ordre du cœur | 40 | | |
| Le détour | ordres au hasard | 20 | 387, tous refusés : la notion y est fermée | |
| Carmin | ordres au hasard | 10 | 240, de même | |

Relevé des deux : [t35-pas](releves/t35-pas.jsonl).

**Le jugement de 261, une fois, graines 4761 à 4800, trois versions, 360 parties : TENU.**

| gagnées sur 40, et tic médian | avant | le pas seul | le pas et C |
|---|---|---|---|
| Forte au bout du bras | 40, 5520 | 40, 5520 | 40, **5340** |
| Forte vers 7:10 | 40, 5360 | 40, 5360 | 40, **5300** |
| Forte dès le départ | 40, 5300 | 40, 5300 | 40, 5310 |

- **Ce qu'il dit, et ce qu'il ne dit pas** : sur ces graines, la version d'avant gagne aussi partout. Il montre que rien n'est perdu ; ce sont les 360 parties rejouées qui montrent ce que le pas gagne.
- Le pas seul sort plus tôt dans 23 paires sur 120, jamais plus tard. Avec C, le cœur sort plus tôt dans 35, 31 et 22 paires sur 40, plus tard dans 0, 2 et 16.
- Relevé [t35-jugement-261](releves/t35-jugement-261.jsonl). C reste.

**L'attente (b).** « Ton cœur attend ton corps : appelle-le ici · 1 Appel », la case entourée, et [Appel ici], qui y pose l'Appel d'un toucher.

- Où : là où il va, à douze pas au plus sur son trajet. Quand : après un pouls d'attente. Rien sans Appel libre, si un ordre y tire déjà, ou si ton cœur est coupé de ton corps.
- **La mesure** : 176 attentes, Premier contact, La lampe et le dédale, rejouées sans plus un ordre, avec et sans cet Appel.

| une minute après | laissé là | avec l'Appel |
|---|---|---|
| il n'a pas bougé | 146 (83 %) | |
| ses pas, en médiane | 0 | **7** |
| il a fait plus de pas | | **160 (91 %)** |
| il est plus près | | 156 (89 %) |
| il en a fait moins | | 5 |

- Relevé [t35-attend](releves/t35-attend.jsonl). Au dédale, une seule de ces attentes suit un ordre donné jusqu'à la sortie : les autres viennent d'ordres au hasard.

**L'arrêt (f).** Toucher la case de son propre cœur efface son ordre. Cinq parties d'automate se sont perdues ainsi, un doigt tombé à côté. L'aperçu le dit maintenant avant (« il s'arrête ici, son ordre s'efface »), une ligne le dit après (« Ton cœur s'arrête ici »), et [Repartir] rend le même ordre.

![Le cœur attend, à 823 × 707](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t3-5/coeur-attend-823.jpg)
![Le cœur s'arrête, à 390 × 844](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t3-5/coeur-arret-390.jpg)

**Vu en chemin, au portrait** : « Aucun Appel : ton corps attend… » s'écrivait par-dessus toute ligne, sa croix, et la première ligne d'un aperçu. Il se tait maintenant dessous. Plus large, il a sa place, et rien ne change.

## 8. Ce qui n'est pas dans ce lot

- La partie du joueur neuf au téléphone n'a pas pu être rejouée au tic près : elle s'écarte au 122e geste. Ses remarques ont été vérifiées sur les parties des automates.
- **Vu et laissé** : un aperçu lancé en pause, quand une autre commande va être refusée, dit « Refus : refusé » (`jeu/fantome.js`).
- **Vu et laissé** : l'estimation des cartes d'évolution (`evolution/apercus-cartes.js`) compte encore Tenir au seuil d'avant 259, sous [Garde Forte].

## 9. Les essais, les sondes et les relevés

- Essais neufs, vus échouer avant leur code : `verite-t35` (12), `partage-t35`, `dernier-pas-t35` (7), `coeur-attend-t35` (4), `coeur-arret-t35` (6). Un essai de `coeur-attend-t35` ne l'a pas été : sa fonction était déjà écrite ; les mutations W le prouvent.
- Essais d'avant changés, leur forme d'avant citée dans le fichier, aucun sauté : `allure-t31`, `sondes-t31`, `rendre-ecran-t32`, `suite-rendre-t33`, `fin-dedale-t33`, `branche-t2b1b`, `mots-208`, `ui-u1`, `conseils-209`, `proposer-lame-221`, `propositions-s2c3`, `gestes-s2h`.
- `tools/sondes/mutations-t35.mjs` : **107 mutations sur 107 prises**, jouées au banc distant. Relevé [t35-mutations](releves/t35-mutations.jsonl).
- **Les mutations d'avant**, chaque fois qu'un de leurs essais ou leur texte a bougé : 244 rejouées dans dix tables, toutes prises. Relevé [t35-mutations-refaites](releves/t35-mutations-refaites.jsonl).
  - Une survivait : H6 de T3-1 (son bras passe pour arrivé à la sortie). L'heure de sortie retirée, plus aucun essai ne lisait ce mot. `verite-t35` le lit maintenant.
  - P10 de T2b-10 ne trouvait plus son texte, à cause des deux lignes neuves : il est refait.
- **La suite entière**, au banc distant, avant la réunion avec T2b-2 : 5 320 essais verts sur 5 345. Six dettes connues, dix-sept qui ne passent jamais au banc faute de l'histoire du dépôt, et deux qui étaient de ce lot : un relevé pas encore écrit, et `gestes-s2h`, qui tenait la liste des lignes proposées sans les deux neuves. Réglés tous les deux, et les cinq mutations que `gestes-s2h` juge sont rejouées, prises.
- Sondes : `tenir-t35` (Tenir, la Garde, l'heure, les conseils, les jugements), `dernier-pas-t35` (l'identité ailleurs, l'Appel de l'attente).
- Graines : 4601 à 4640 pour régler, 4641 à 4680 pour vérifier, 4681 à 4720 jugement de 259, 4721 à 4760 Carmin d'essai et « Lève-le », 4761 à 4800 jugement de 261. **Toutes sont lues** ; aucune ne peut plus servir à un jugement. À Carmin, 4601 à 4680 et 4721 à 4740 ont été jouées.

| fichier | quoi |
|---|---|
| `logique/transport.js` | le seuil d'une pointe qui va à un Tenir sous [Garde Forte] (259) |
| `logique/coeur.js` | le dernier pas (261 a) |
| `interface/allure.js`, `reperes.js` | Tenir nommé, ce que [Garde Forte] promet, « Lève-le », le compte qui remonte |
| `interface/vue-ecran.js`, `propositions.js`, `controle.js` | où appeler son corps, [Appel ici], [Repartir] |
| `interface/boucle.js` | un bras rendu n'est pas une boucle rompue |
| `interface/compte-dedale.js`, `textes/fins.js` | Tenir, une cause de la carte de fin |

Aucun champ neuf dans la trame. Deux règles changent, chacune seule dans son commit et décrite dans `docs/v2/modele.md`.

## 10. La réunion avec T2b-2 (`d9ae0a3c`, puis v2 `c2914b36`, le même contenu)

- Trois fichiers à la main : le registre, `controle.js`, `hud.js`.
- **À l'arrêt, [Garde Forte] suit la règle de T2b-17** (245 c), à la feuille du cœur comme au panneau : le choix est tenu, il part une seule fois à la reprise, et sous son verrou le refus dit combien de secondes il reste. `verite-t35` le vérifie, vu échouer sans cette règle.
- **Un essai de ce lot se trompait.** « 261 (a), partout » suivait le corps du joueur en ne comptant que les murs. Dans la partie, une cellule rivale ferme aussi un coin (`monde.js`, `ouverte`). Au nouveau lieu, un bras d'Azur croise un bras du joueur, et l'essai a rougi. La règle est juste ; l'essai compte maintenant ces coins.
- La mutation V3 de T2b-17 a retrouvé son motif : le réglage se choisit dans une fonction, que deux boutons appellent.
- **Rien d'autre n'a bougé** : deux parties du dédale et une de La lampe finissent sur la même empreinte qu'à T3-5 seul ; une du Détour et deux de Premier contact, sur la même qu'à T2b-2 seul.
- **La suite entière**, au banc distant, sur ce contenu : 5 427 essais verts sur 5 452. Restent les six dettes connues, dix-sept essais qui ne passent jamais au banc faute de l'histoire du dépôt, et deux qui demandaient le motif de V3 : ils passent depuis.
- **503 mutations jouées sur le code réuni, 503 prises** : les 107 de ce lot, les 60 de la passe des deux joueurs neufs (260), les 36 du nouveau lieu, les 61 de T2b-17, et 239 autres de dix tables d'avant. Relevé [t35-mutations-reunion](releves/t35-mutations-reunion.jsonl). Les 90 tables se lisent encore contre le code (`--verifier`).
