# Contre-épreuve du lot 163 A, viser juste (décision 163, § 0.45, points a à e)

Agent des contre-épreuves, qui n'a écrit aucun commit de 163 A. Tête éprouvée : `claude/viser-juste` = 47a1f115 (24 commits après
e3cfe3af). Copies jetables à part. Toutes les mesures sont faites **sous charge** (`nice -n 19`, charge de 9 à 19, rendu logiciel) :
aucune durée n'est jugée.

**Verdict : tenu.** 163-1, 163-2 et 163-3 sont reproduits avec mes propres tirages. Aucun défaut bloquant ni majeur. Quatre mineurs (n1 à n4).
Une réserve, pour le directeur : **sur un téléphone, un glisser vers Azur près d'une épingle donne encore un Appel** (§ 2). La
règle écrite le veut ainsi ; c'est la règle qui est à revoir, pas le code.

## 1. Les critères portés

| Critère | Ce que j'ai rejoué | Résultat | Verdict |
|---|---|---|---|
| **163-1**, viser le bleu | la vraie page, trois scènes, 200 points bleus et 200 de sol nu tirés d'une autre graine que l'auteur (`VISER=points`) | 1400 × 966 : 200, 199, 200 Morsures sur 200, autant de feuilles d'Azur. 390 × 844 : 200, 200, 198. Sol nu : 0 et 0 partout | tenu, lu comme au § 2 |
| **163-2**, les ordres ratés | la vraie page, `VISER=rates` | **7 sur 7** : six Morsures aux cellules du rapport, ruban « Morsure » avant de relâcher, un toucher qui ouvre la feuille d'Azur. Sur e3cfe3af, **0 sur 7** : sept Appels, aux cellules du joueur neuf | tenu |
| **163-3**, sans rivale rien ne change | l'automate à l'écran, Éveil et Détour, graines 1 à 8, paysage et souris, sur e3cfe3af puis 47a1f115 | 32 journaux, même sha256 des deux côtés : `1155a6d7…fbc56e`, celui du rapport | tenu |

`PORTEE_PEAU` = 2,25, remesurée à 1400 × 966 aux trois paliers : 98 pixels bleus sur 100 à moins de 1,90 à 1,92 cellule (fil mince), 1,94 à 2,23
(fils de la masse), 1,92 à 2,12 (fils du front). Ce sont les nombres du rapport. La plus grande distance vue diffère : 4,99 dans un relevé,
2,61 au rapport ; cela ne change pas le choix. Le portrait n'est pas remesuré.

## 2. Ce que 163-1 ne montre pas

La décision fait passer une épingle, un flocon libre et ta cellule avant Azur, et demande 98 sur 100 « des points bleus ». Les deux se
contredisent ; l'auteur l'écrit, et compte ces points à part. Sans rien mettre à part, avec mes tirages (glissers devenus Morsures) :

| Écran, palier | fil mince | masse épaisse | front |
|---|---|---|---|
| 1400 × 966, milieu | 201 / 210 (96 %) | 199 / 206 (97 %) | 202 / 206 (98 %) |
| 390 × 844, milieu | 216 / 238 (91 %) | 201 / 209 (96 %) | 200 / 208 (96 %) |
| **390 × 844, le plus large** (100 points comptés) | **176 / 352 (50 %)** | **187 / 225 (83 %)** | non mesuré |

- **Au palier le plus large du portrait, celui où la partie commence**, une épingle prend le doigt à 22 px, soit 6 cellules : 251 points
  bleus sur 352 du fil mince sont « sous une épingle ». Le toucher y ouvre la loupe. Le glisser y donne 176 Appels. Le ruban dit bien
  « Appel » avant qu'on relâche. Les 100 points comptés à chacune des deux scènes, eux, sont 100 sur 100.
- Le rapport écrit « Une cellule d'Azur sous une épingle : le toucher ouvre l'épingle, le glisser la mord, comme avant ». C'est vrai de la cellule
  même. **À côté d'elle, sous la même épingle, le glisser part en Appel** : dans les relevés de l'auteur, 18 des 29 points mis à part au fil mince du portrait.
- Le lot améliore pourtant ce cas : sur les sept trames des ordres ratés, au même palier, 563 Morsures sur 700 glissers vers le bleu, contre 281 avant
  (par calcul, sans page). À 1400 × 966 : 654 à 656 contre 281.
- Sol nu, même palier : l'aimant du doigt porte à 4,5 cellules, la décision le permet et le rapport le dit. Sur la page, 0 sur 200 ; par calcul,
  7 Morsures sur 622 points à plus de 3 cellules, la plus loin à 4,36.

## 3. Essais avant le code

| Essais → code | Échecs aux essais | Échecs au code |
|---|---|---|
| 71c495d4 → fe668373 | 27 sur 46 (visée 8 sur 8, étiquettes 11 sur 11, Lame et D'abord 6 sur 7, cercle 2) | 0 sur 46 |
| 10a18645 → c23400b7 | 1 sur 32 | 0 sur 32 |
| d1bbb3f5, 025a727a → 2d785829 | 1 sur 9, puis 4 sur 16 | 0 sur 16 |
| d7684ed3 → a4526608 | 1 sur 10 | 0 sur 10 |
| 23dca8c4 → 59c5a67e | 1 sur 11 | 0 sur 11 |
| 76c8ffe1 → ba0753b1 | 1 sur 12 | 0 sur 12 |

Les anciennes formes (e3cfe3af) des cinq fichiers refondus, jouées contre le code final : 8 échecs sur 59, tous dans des essais que l'auteur a refondus
en citant l'ancienne forme (155 g deux fois, J2-56 deux fois, 154 f, 155 d, I7 deux fois). 4ab3d8f0 refond I7 après le code (n3).

## 4. Mutations

`mutations-163a.mjs` : **31 sur 31 prises**. Les miennes, 23 : 10 prises, 13 survivent. Les prises comptent un signe (Z1, Z2), un ordre (Z3 : la
peau avant les mots) et un oubli d'état (Z5 : l'endroit touché). Les survivantes ont été rejouées ensemble sur 75 fichiers d'essais de l'écran de plus,
et toutes sauf Z4 sur quatre autres : aucune n'est prise. L'essai d'allocation de l'Éveil a échoué dans ces rejeux, mais aussi sur la copie propre :
ses processus dépassent leur délai sous cette charge. Il ne juge rien ici, et il est vert à la CI.

| Mutation | Sort |
|---|---|
| Z1, Z2, Z3, Z5, Z6 (aimant), Z9, Z17 (place dessinée), Z20, Z21 (anneau), Z22 | prises |
| Z4 : la liste des mots tracés n'est plus vidée d'une image à l'autre (mots périmés touchables) | **survit** (n2) |
| Z12, Z13 : la page ne donne plus au contrôle les mots de l'écran du J2 ; elle ne dit plus la pause aux puces | **survivent** (n2) |
| Z23 : la cellule libre est cherchée dans tous les flocons ; un flocon couvert enverrait l'Appel vers un autre | **survit** (n2) |
| Z7 : dans la loupe, la visée d'avant ; Z8 : pendant la question, le mot d'autre chose qu'une épingle ne répond pas | **survivent** (n2) |
| Z10 : le prix de la Poussée compte un cœur provisoire ; Z11 : « couvert par » nomme toujours Azur ; Z16 : un site ne passe plus avant elle | **survivent** (n2) |
| Z14 : la carte de lecture d'un mot ne se dit plus « tenue » ; Z15 : l'automate n'essaie plus [Appel au flocon] ; Z18 : le mot d'un combat nomme son anneau et non l'épingle | **survivent** (n2) |
| Z19 : un toucher sur Azur garde la mémoire du double toucher | survit ; je n'ai pas trouvé d'effet |

## 5. Le reste

- **Suite complète**, lue à la CI de 47a1f115 (run 51637628418) : 3 151 essais, 3 145 verts, 6 échecs, ceux de la dette nommée (648, 649, 821, 823, 824, 2895).
  Aucun intermittent. La base e3cfe3af en a six aussi, sur 3 117. `npm run verifier` : 245 fichiers, code 0.
- **Diff lu ligne à ligne** (45 fichiers). Aucun fichier de `src/logique/`, aucune donnée de lieu. L'écran lit la trame, déjà masquée par la brume.
- **Captures refaites à 1400 × 966**, neuf, quatre regardées : ruban « Morsure » ; « Coupe d'Azur dans 6 s » touchée ouvre l'épingle d'Azur, « Pourquoi »
  vide comme le dit le rapport ; un trait de Lame parti de l'Objectif coupe et demande [Confirmer]. Le câblage de la page marche donc, même sans essai.
- **Premier contact, politique d'écran** : la graine 11 perd au temps à 47a1f115 et gagnait au tic 3 300 à e3cfe3af ; la 12 gagne au tic 3 180 des deux côtés. Conforme
  au rapport. Les 18 autres graines ne sont pas rejouées.
- **Règles d'écran que la décision n'écrit pas**, toutes dites au rapport : un mot sans feuille ouvre une carte de lecture tenue ; une puce ne vieillit plus en pause ;
  Objectif et Menace prennent aussi la molette et le survol ; la Lame traverse l'Économie, la Légende et la bulle.

## 6. Défauts

**n1, mineur : `lot-163a.md` ne dit pas la limite du § 2.** Il manque les glissers partis en Appel sous une épingle, et la mesure au palier où
commence une partie en portrait. La première passe du fil mince sans points mis à part (191 sur 200 à 1400 × 966) n'y est pas dite non plus. Attendu : ces nombres au rapport.

**n2, mineur : douze gardes sans essai** (§ 4). Le code est juste là où je l'ai lu ou joué. Les plus utiles : Z12 et Z13, sans quoi (c) meurt sur la
page sans qu'un essai le dise ; Z4 ; Z23. Attendu : un essai pour chacune, à la réunion 164.

**n3, mineur : l'essai I7 est refondu après le code** (4ab3d8f0, après deux échecs de CI). À la graine 3, il admet une coupe arrêtée « cœur », en plus d'un Appel
manqué contre un mur. Il cite l'ancienne forme et la même exception de 155 (d) ; la graine 7 reste stricte. Attendu : l'inscrire comme les refontes tardives de 139 (f).

**n4, mineur : la ligne de 163 A au registre se lit mal par l'outil** (`verif-j3.mjs --taches`). La colonne du dernier commit commence par fe668373 : les 19 commits
de code ou d'essais suivants sont « hors tâche ». 71c495d4 mêle la sonde aux essais, d'où « le code précède ses essais ». Attendu : le dernier commit de
code en tête de la colonne.

## 7. Au directeur

1. **Pour le glisser, une épingle d'Azur doit-elle passer avant elle ?** Au toucher, l'épingle a une feuille à ouvrir. Au glisser, elle ne donne rien : l'ordre part
   en Appel. Proposition : au glisser, seule ton épingle passe avant Azur ; ou bien aucune, dès que le bleu est à 2,25 cellules. À mesurer au palier large du
   portrait, avec 164-3. La décision 164 (a) dit que le glisser ne change pas : c'est donc à trancher.
2. Les points 1, 3, 4 et 5 du rapport de l'auteur ont leur réponse à la décision 164 (a, b, d) ; les points 2, 6 et 7 y sont notés pour T2b.

## 8. Non vérifié

163-6 (un joueur neuf), un vrai téléphone, un vrai rendu, la réunion avec le lot 163 B, et `--etiquettes` de `journaux-163.mjs`. Au palier large du portrait, la scène du front n'a pas fini.
