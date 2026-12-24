# Contre-épreuve de la tâche S1-2a1, la Route et le champ ordre (décision 158 b à d)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2a1. Tête éprouvée : `j3` = 396eec3, base ec8f694. Copie propre :
`/tmp/contre-s1-2a1` ; mutations et rejeu de l'historique dans des copies jetables. Tout est joué **sous charge** (4 cœurs partagés,
`nice -n 19`). La suite complète est lue aux journaux de la CI, comme demandé ; je ne l'ai pas rejouée.

**Verdict : renvoyé.** La règle tient, et chaque relevé du lot que j'ai rejoué se reproduit, ligne à ligne. Trois points empêchent « tenu » :

- **D1** : S1-17 demande 4 commandes d'Appel au plus ; la graine 8 en donne 13.
- **D2** : S1-20 n'est atteint dans aucun des trois lieux.
- **D3** : la suite a un septième échec, hors de la dette nommée. Il est antérieur au lot, et son correctif existe hors de `j3` (498ae2a).

L'auteur déclare D1, D2 et l'échec de D3. Aucun n'est tranché au cahier du J3 (décisions lues jusqu'à 162). Je n'ai trouvé aucun
défaut dans la règle de la Route elle-même.

## 1. Les critères, rejoués

« Identique » : mes relevés et `docs/v2/s1/releves/s2a1-*` comparés partie par partie, durées ôtées, 0 différence.

| Point | Constat | Verdict |
|---|---|---|
| S1-17, retard au Dédale, graines 1 à 10 | médianes 4 555 (Route) contre 4 670, soit − 2,5 % pour + 5 % permis ; 10 victoires sur 10 des deux côtés ; identique | tenu |
| S1-17, 4 commandes d'Appel au plus | 3, 3, 4, 4, 3, 3, 4, **13**, 3, 4 ; l'outil rend `tient: false` ; identique | **non reproduit (seuil), D1** |
| S1-17, refus nommés avec leur rang | 855 sur 855 (259 hors de portée, 596 dans un mur) ; 900 accords sur 900 avec l'aperçu ; identique | tenu |
| S1-20, Le détour, 20 graines | écart 0 % ; part 65 % ; identique | **non reproduit (seuil), D2** |
| S1-20, La lampe | directe : 11,6 %, part 85 % (sans Route) ; autour du disque : 10,6 %, part 80 % ; victoires 20, 12 et 13 sur 20 ; identique | **non reproduit (seuil), D2** |
| S1-20, Le dédale | écart 0,5 % ; part 50 % ; identique | **non reproduit (seuil), D2** |
| S1-13, allocation | l'essai passe (6 sur 6) ; il chauffe lui-même le code (m1) | tenu |
| S1-13, déterminisme et sauvegarde | `ordre` et `route-s1` passent | tenu |
| S1-12, J2-38, Scriptés de l'acte I | 10 sur 10 aux quatre lieux ; identique ; à Premier contact, mêmes parties qu'à ec8f694, que j'ai rejoué | tenu |
| S1-12, J2-39, inerte | 0 victoire sur 30, trois lieux (l'auteur ne l'avait pas rejoué) | tenu |
| S1-12, J3-68, Le dédale | 10 sur 10, sans Route et avec | tenu |
| 158 (c), l'aperçu dit ce que fera la commande | mon tirage, en jeu : 5 975 Routes aux tics 600 à 3 600, quatre lieux, graines 1 et 2, morceaux déliés compris : **0 désaccord** sur le refus, le rang, l'origine ; même chemin entier pour les 1 802 acceptées | tenu |
| 158 (c), aucun autre bord ne part | relevé du couloir identique (40 lignes) ; R3, R4 et R8 prises | tenu |
| 158 (b), lieux ouverts | Le détour, Premier contact, La lampe, Le dédale ; ni l'Éveil ni Carmin. Au Dédale, « Tenir » et « d'abord » ne sont pas ouverts, alors que 158 (b) dit « tous » : écart déclaré, au directeur | tenu, écart déclaré |
| Coût (§ 3.4 du rapport) | même ordre de grandeur sous charge : aperçu 4,1 à 7,0 ms au Détour, 4,7 à 5,1 au Dédale (médianes) | sans seuil |
| `npm run verifier`, `verif-j3` | code 0 ; 26 sur 26 | tenu |

J'ai cherché une Route morte au Dédale : un jalon accepté en pas nominaux, mais sans attrait sous le bruit de longueur. Aucune sur 692
cibles et 1 200 étapes de 57 à 60 cellules.

## 2. Essais avant le code

Rejoués commit par commit. Aucun commit d'essais ne touche `src/`. Tous les messages portent les deux lignes de fin.

| Essais → code | Échecs aux essais | À 396eec3 |
|---|---|---|
| 3f2f05c → 089e8e0 | 22 sur 22 (`route-s1`), et 8 refontes | 0 |
| 699e8da → 089e8e0 | 1 sur 1 | 0 |
| 4e22457 → d45439b | 6 sur 6 | 0 |
| f3c0ce2 → 1cbd76a | 1 sur 1 | 0 |
| 6e5c105 → 17e19ec | 1, celui de l'option « tour » | 0 |
| 7973422 → 396eec3 | 1 sur 1 | 0 |

ee35b65 et f2e6cf6 sont nés verts : ils prennent des mutations, et le rapport le dit. Deux commits de code touchent des essais (m2).
Diff lu ligne à ligne : les essais refondus citent leur ancienne forme ; l'aperçu ne lit que la trame ; chaque donnée de lieu changée est
dans 158 (b, c) et dans `recalages.md`.

## 3. Mutations

Celles de l'auteur : `mutations-s2a1.mjs`, **42 sur 42 prises**, dont R1, « le jalon suivant jamais pris », que le cahier nomme (10 essais
échouent). Les six d'autres lots dont le motif a changé sont prises (i3b T1, s1a D3 et U2, s1b O1 et O2, l24 A2).

Les miennes, 20 :

| Mutation | Sort |
|---|---|
| K1 (signe : l'attrait croît avec la distance), K3 et K4 (oublis d'état), K5 (signe), K10, K11 (oublis d'état), K13 à K16, K19, K20 | prises, 12 |
| K6 (signe) : un jalon à 60 cellules tout juste est accepté | **survit** (m4) |
| K7 (ordre) : « aucun jeton » dit avant le jalon refusé | **survit** (m4) |
| K8, K9 (ordre) : à égalité, l'origine est la cellule du plus grand indice, dans la commande, puis dans l'aperçu | **survivent** (m4) |
| K12 : le couloir mesuré sans le bruit de longueur | **survit** (m4) |
| K18 : l'aperçu relie le corps en diagonale entre deux cellules d'un autre | **survit** (m4) |
| K2 (ordre) : les compteurs repartent avant que le jalon change | survit ; le compte de cellules tenues et l'usure du dernier jalon décalés d'une seconde, d'après le code |
| K17 : les tenues d'un flocon caché relevées pour une Route | survit ; aucun effet trouvé |

## 4. Suite complète

Lue par `gh api`, job 159267261832 du run 51534139575, à 396eec3 : 3 091 essais, 3 084 passent, **7 échouent**, aucun sauté. Six sont la
dette nommée ; le septième est la campagne 4 de `contact-campagnes-72` (D3). Les sept mêmes échouent à la base ec8f694 (3 055 essais, run
51498701618) et à 330b2be (3 090, run 51526606688) : **le lot n'ajoute aucun échec**.

## 5. Défauts

**D1, majeur : S1-17, 13 commandes d'Appel à la graine 8 du Dédale, pour 4 au plus.** Deux sont acceptées, la Route au tic 1 et G3 (90, 49)
au tic 3 720. Les onze autres répètent ce second Appel, refusé « déjà là » (35).
Reproduire : `node tools/verif-dedale.mjs --variante route --graines 8 --sortie f`, puis la même avec `complet`.
Le rapport (§ 3.1) dit « ce n'est pas la Route », le Scripté répétant aussi sans elle. C'est vrai à d'autres graines, une ou deux fois. Mais
**à la graine 8, sans Route, il n'y a qu'un refus** : la série n'apparaît qu'avec l'option `route`. Le défaut est bien dans le Scripté ; c'est
la partie changée par la Route qui l'y mène.
Attendu : le Scripté ne repose pas un Appel refusé « déjà là » (la proposition de l'auteur), puis S1-17 et J3-68 rejoués ; ou une décision qui
compte les seuls Appels acceptés (2 partout).

**D2, majeur : S1-20 n'est atteint nulle part.** Seuil : la métrique change de plus de 5 %, sans option meilleure dans plus de 70 % des graines.
158 demande la Route au Détour, à La lampe et au Dédale.
Reproduire : `node tools/sondes/route-s1.mjs --fourche --lieu <lieu> --graines 1-20 --sortie f`, puis `--agreger f`.
- Le détour : 0 %. La victoire est datée par la donnée, le score ne peut pas bouger. `contre-cahier-2.md` (N1) l'avait dit pour Tenir.
- La lampe : la métrique bouge, mais la Route **fait perdre** 7 à 8 parties sur 20 au Scripté.
- Le dédale : 0,5 %.

`--agreger` sur les trois options de La lampe rend `tient: true`. L'auteur dit que ce serait faux, et il a raison : il faut comparer deux à deux.
Attendu : une décision sur la métrique du Détour et sur la Route à La lampe, puis une mesure qui la suit.

**D3, majeur, antérieur au lot : la campagne 4 perd Premier contact.** `tests/contact-campagnes-72.test.mjs`, fin datée au tic 5 999.
L'auteur désigne 3df8015 (157 g) et dit que la cause n'est pas prouvée. Elle l'est : le cahier du J3 la donne (§ 0.39, « Reprise de (g) »), et le
correctif 498ae2a est sur d'autres branches, pas sur `j3`. **Vérifié** : 396eec3 plus les deux fichiers `src/` de 498ae2a gagne au tic 5 760, et
les deux essais du fichier passent.
Attendu : 498ae2a amené sur `j3`, puis J2-38 rejoué à Premier contact, où il change les Lames. La recherche proposée par l'auteur (§ 7,
point 9) devient inutile.

**m1, mineur : l'essai S1-13 chauffe le code en écrivant dans l'état.** Avant le tic 600 il remet la Route à un jalon chaque seconde. Son
commentaire le dit, pas le rapport. Sans cette chauffe, Le détour : 0 octet à la graine 1, **360 octets une fois** aux graines 2 (tic 889) et 3
(tic 1 189), au premier passage d'un jalon. Avec : 0 aux trois. C'est le coût d'une première exécution, non une fuite.
Attendu : une ligne au rapport.

**m2, mineur : deux commits de code modifient des essais, et l'un baisse un seuil.** d45439b touche `lieux-acte2`, `sondes-s1` et
`verif-dedale` ; dans `sondes-s1`, un jalon attendu en (57, 72) l'est à 6 cellules près. 1cbd76a passe `cellules > 100` à `>= 50`, « 100 était
deviné ». Les essais et les messages le disent, le § 4 du rapport non. La règle est « essai commis seul ».

**m3, mineur : Remplacer perd aussi l'ordre « explorer ».** Le § 2.6 dit « Remplacer garde l'ordre de l'épingle qu'il remplace ». Le rapport
ne déclare que le cas de la Route (écart 2). Une épingle posée `ordre: 'explorer'` sur un flocon (type 2), remplacée sans champ `ordre` par la
cellule voisine, devient Prendre (type 1).
Attendu : l'ordre gardé, ou l'écart écrit. Un Appel par défaut et « explorer » donnent le même type 2 : l'état ne sait pas les distinguer.

**m4, mineur : six gardes sans essai** (K6, K7, K8, K9, K12, K18). Vérifié pour K6 et K8 sur une petite scène : le jalon à 60 cellules passe de
refusé à accepté ; l'origine de deux bras symétriques passe de (26, 26) à (26, 30). Avec K8 ou K9 seule, le chemin montré ne serait plus celui de
la commande. K12 : les petites scènes ont un bruit nul, une partie a 0,15.
Attendu : un essai à 60 cellules, un à deux bras égaux (commande et aperçu), un du couloir sous le bruit.

**m5, mineur : trois commits du lot sont « hors tâche » au registre.** `node tools/verif-j3.mjs --taches` à 396eec3 : 3aa0fec, 7973422 et
396eec3, parce que la ligne de S1-2a1 donne f2e6cf6 pour dernier commit. Les 37 écarts de l'outil existaient avant ma ligne, qui n'en ajoute
aucun. Attendu : 396eec3 pour dernier commit.

## 6. Non vérifié

- La Route dans la vraie page (§ 5 du rapport) : aucun geste n'existe encore, et je n'ai pas rejoué la copie de banc de l'auteur.
- S1-18 (gestes) et la part Tenir de S1-20 : hors de la tâche.
- La bissection de l'auteur sur sept commits : je n'ai vérifié que ses deux bouts utiles, l'échec à ec8f694 et le correctif.
- Le coût sur une machine calme.

## 7. Au directeur

1. **D3 d'abord** : amener 498ae2a sur `j3`. Sans lui, aucune suite n'y sera à six échecs.
2. **D1** : je rejoins l'auteur, corriger le Scripté plutôt que le compte.
3. **D2** : au Détour, juger au tic où le flocon du but est tenu (1 965 sans Route, 1 655 et 1 680 avec, médianes) mesurerait ce que la Route
   change. À La lampe, trancher avant S1-2c : ouvrir au joueur un ordre qui fait perdre le Scripté demande au moins que l'aperçu montre le disque.
4. **m3** : dire si Remplacer garde « explorer » ; il faudrait alors que l'épingle retienne l'ordre demandé.
