# Seconde contre-épreuve de la tâche S1-2a3, après ses corrections (décision 70 f)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2a3. Tête éprouvée : `j3` = 8d053e7b, seize commits de corrections après 9ea21ef9.
Copie propre : `/tmp/contre-s1-2a3-b` ; l'historique et les mutations se jouent dans deux autres copies jetables. Tout est joué **sous charge**
(4 cœurs partagés, `nice -n 19`) ; aucun temps n'est jugé.

**Verdict : tenu.** D1 est corrigé : un cœur pressé et affamé se dégage **77 fois sur 77** (58 avant). m1, m2, m3, m5, n1, n2 et 165 (h) sont
corrigés et reproduits ; de m4, deux chiffres sont corrigés et le refus du troisième est juste : l'erreur était la mienne. Aucun défaut bloquant ni
majeur ne reste ; trois mineurs neufs (n1', n2', n3'), dont aucun ne change une partie d'aujourd'hui.

## 1. Défaut par défaut

« Identique » : mes lignes et celles du relevé publié sont les mêmes, durées ôtées.

| Défaut | Avant | Après, rejoué à 8d053e7b | Verdict |
|---|---|---|---|
| **D1**, cœur pressé et affamé dégagé en 6 s (165-2 : 8 sur 10) | 58 sur 77 ; siège 36 sur 46, annonce 22 sur 31 ; 11 perdus | **77 sur 77** ; 46 sur 46, 31 sur 31 ; 0 perdu ; 30 tics au plus ; 246 lignes identiques | tenu |
| **m1**, six gardes sans essai (Z5 à Z8, Z10, Z11) | survivaient | les six **prises** | tenu |
| **n2**, cinq gardes sans essai (Y1, Y4, Y6, Y7, Y10) | survivaient | les cinq **prises** | tenu |
| **n1**, une copie garde les champs d'une autre épingle | 2 copies sur 186 s'écartent, avec le `monde.js` de 9ea21ef9 | **0 sur 691** ; mutation N1 prise | tenu |
| **m2**, la faim du pas qui mène au sucre | phrase fausse | `modele.md` § 3.9, `trame.md` et le rapport § 1.2 disent la règle vraie ; Z10 prise | tenu |
| **m3**, relevé de tenue | 87 poses, 19 usées | refait ; 88 lignes identiques : 85 poses, 18 usées, 45 tenues sur 49 | tenu |
| **m4**, dépense médiane | − 21 S | **− 42 S** sur 19 paires (monte 7, baisse 10, égale 2) | tenu |
| **m4**, « passe toute la règle » | | phrase corrigée ; couple de la sonde : 17 sur 29, 88 cas, rejoué | tenu |
| **m4**, « 80, dont 14 communs aux 87 » | je comptais 82, 16, 89 | clé joueur, graine, moment, tic : **80, 14, 87**. Je comptais deux lignes de résumé | **refus justifié** |
| **m5**, fusion 37d0de04 et ses marqueurs | 1 violation | excusée par la décision 168 (g), écrite au cahier | tenu |
| **165 (h)**, `verif-j3 --taches` | 73 violations, dont 14 « contre-épreuve » | **64**, dont 6, toutes de S1-1 ; aucune de S1-2a3 | tenu |

**L'autre lecture de « pressé »** (la merci publiée, ou l'annonce), rejouée avec la ligne que donne l'auteur : 246 lignes identiques à son relevé,
**73 sur 77**, siège 42 sur 46, annonce 31 sur 31, 2 cœurs perdus.

**Rien d'autre n'a bougé.** Rejoués et identiques aux relevés :
- table 162-1 : 1, 4, 19, 13, 11 ; politique d'écran 20 sur 20 ; J2-38 10 sur 10 à l'Éveil, au Détour, à Premier contact et à La lampe ;
- lieux `coeurFixe` : 0 écart sur 30 parties, contre les relevés d'avant la tâche ;
- cœur affamé, cinq graines : 9 → 25, 15 → 27, 18 → 27, 14 → 20, 19 → 23 ;
- Dédale 10 sur 10, médiane 5 550, au plus 5 950 ; Route au dédale 4 560 contre 4 715, 2 Appels, 0 refus.

## 2. La règle, sur des parties au hasard

Treize parties (Premier contact, graines 11 à 18 ; Le dédale, 1 à 3 ; La lampe, 1 et 2), dont onze où j'ajoute un second cœur au corps : la première
contre-épreuve ne l'avait pas joué. Ordres tirés au sort ; la règle de 165 (e), réécrite par moi, est comparée au jeu à chaque pas.

| Ce qui est comparé | Écarts |
|---|---|
| Rythme et prix de chaque pas ordonné : 1 653 pas, 1 209 payés, 444 gratuits dont 61 pressés | **0** |
| Aperçu contre règle : 826 comparaisons, dont 13 d'un cœur pressé | **0** |
| Reprise d'une sauvegarde, et copie dans une jumelle qui a déjà servi : 691 de chaque, lues cinq fois en 20 tics | **0** |
| Trésor sous zéro | **0** |

Pressé sans faim, le cœur paie : 23 instants vus, tous payés.

## 3. Essais avant le code, et mutations

| Essais → code | Échecs aux essais | Échecs au code |
|---|---|---|
| 11c6dad3 → f0a605bc (D1 ; `deplacer-coeur`, `fantome-acte2`) | 6 sur 29 | 0 |
| 546de179 → 39f333d8 (n1) | 1 sur 34 | 0 |
| 3eb7e573, 428ee464 → 7a353bb5 (outil) | 2, puis 3 sur 28 | 0 |
| a1b7a93e → 76808067 (sondes) | 1 sur 2 (n3') | 0 |
| 70c80473, 74342de2 | nés verts, dits tels ; pris par mutation | |

Aucun commit d'essais ne touche `src/` ni `tools/`. Les seize messages portent les deux lignes de fin. Aucun essai ôté ni sauté ; les essais refondus
citent leur ancienne forme et leur décision.

**Celles de l'auteur** : `mutations-s2a3.mjs`, **54 sur 54 prises** ; D83a à D83e et F2, F5, prises ; `--verifier` : 52 outils, 0 échec.

**Les miennes**, onze :

| Mutation | Sort |
|---|---|
| W1, la pression du premier cœur vaut pour tous ; W4, un déplacement refusé porte un rythme ; W6, autre reste du tic | prises |
| W7, un trésor vide arrête le pas gratuit pressé ; W8, l'ordre finit dès l'arrivée pressée ; W11, la dernière ligne de merci n'est pas lue | prises |
| W9, la copie neuve de n1 est superficielle ; W10, la contre-épreuve du même agent compte | prises |
| W5, termes permutés | équivalente |
| W2, seule la première ligne de télégraphe est lue ; W3, seule la première rivale est lue | **survivent** (n2') |

## 4. Suite complète

Lue par `gh api`, job 159875932018 du run 51717493962, **à 8d053e7b** : 3 230 essais, 3 224 passent, **6 échouent**, aucun sauté. Ce sont les six de la
dette nommée : coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, trésor à deux nutriments. Aucun
intermittent. Mêmes chiffres au run 51713746958 (c92e622f). `npm run verifier`, ici : code 0, 247 fichiers.

## 5. Mineurs neufs

**n1', une merci en compte reste figée sous le Pacte.** `coeurPresse` (`src/logique/coeur.js`) prend la ligne de merci dès le premier pas de contact.
Or `evaluerMercis` saute une paire sous Pacte : la ligne ne s'efface plus, et le cœur reste « pressé » par une rivale en paix.
- *Reproduire* : dans la scène de troc des essais, une ligne de merci au compte 3 quand le Pacte est signé ; 1 200 tics plus tard, `coeurPresse` rend
  encore vrai, et un cœur affamé marche à 10 tics par pas au lieu de 60. Une merci déjà acquise, elle, finit normalement.
- *Sans effet aujourd'hui* : aucun lieu livré n'a à la fois le Pacte et une rivale.
- *Attendu* : signer le Pacte libère les lignes en compte de la paire. À faire quand un lieu ouvrira le Pacte face à une rivale.

**n2', deux gardes sans essai** (W2, W3). Le code est juste ; les trois fichiers d'essais du cœur (`deplacer-coeur`, `deplacer-acte1`, `fantome-acte2`)
passent encore sous chacune des deux, 35 sur 35.
- *Attendu* : dans l'essai du sort annoncé, un sort qui n'est pas à la première ligne de télégraphe, et un sort porté par la seconde rivale.

**n3', un chiffre du rapport.** Le § 9.3 dit « 2 dans `sondes-s1` » à a1b7a93e. À ce commit, un seul essai échoue. L'autre, la fumée de `coeur-presse`,
n'échoue qu'avec les `coeur.js` et `fantome.js` d'avant f0a605bc, comme le dit le message du commit.

## 6. Au directeur

1. **« Pressé » dès le premier pas de contact : à confirmer.** L'auteur dit lui-même que c'est un écart à la lettre de 165 (e), « la condition même que la
   trame publie » : le champ 28 ne publie la merci qu'au sixième pas. Les deux lectures tiennent le critère : 77 sur 77 et 0 perdu, contre 73 sur 77 et
   2 perdus. Je propose de garder la première. L'aperçu dit déjà le rythme (champ 45), donc le joueur n'est pas trompé.
2. **« Ou éloigne-le »** peut revenir à la ligne du sort en S1-2c2 : 165-2 est tenu. Aucun mot de l'écran n'a changé ici.
3. **n1', n2', n3'** : aucun ne retient la tâche. n2' et n3' peuvent aller à la prochaine tâche qui touche ces fichiers ; n1' au lieu qui ouvrira le Pacte
   face à une rivale.

## 7. Non vérifié

- La vraie page : ces corrections ne touchent que la logique, l'aperçu, les sondes et l'outil.
- Un corps à plusieurs cœurs face à plusieurs rivales, et le Pacte dans une vraie partie.
- Au Dédale, les 50 cas sur 88 acceptés en essayant une cellule sur deux : chiffre de la première contre-épreuve, non rejoué.
