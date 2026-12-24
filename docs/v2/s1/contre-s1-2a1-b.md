# Seconde contre-épreuve de la tâche S1-2a1, après ses corrections (décision 70 f)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2a1. Tête éprouvée : `j3` = ed9fbd7, douze commits après cf72f2f
(`contre-s1-2a1.md`, renvoyé). Copie propre : `/tmp/contre-s1-2a1-b` ; l'historique et les mutations se jouent dans deux autres copies
jetables. Tout est joué **sous charge** (4 cœurs partagés, `nice -n 19`). La suite complète est lue à la CI, comme demandé.

**Verdict : tenu, avec une réserve sur S1-20.** Chaque correction est reproduite : D1 et D3, la part de D2 que l'auteur pouvait corriger,
et m1 à m5. Il n'a rien refusé. Aucun défaut bloquant ni majeur de la tâche ne reste ; deux mineurs neufs (n1, n2).

**La réserve : S1-20 reste manqué aux trois lieux**, et le cahier du J3 ne le tranche pas (décisions lues jusqu'à 162). La première
contre-épreuve en faisait un défaut majeur. Je ne le compte plus comme un défaut de la tâche, pour les raisons du § 3. T2a ne peut pas se
clore sans une décision du directeur sur ce critère.

## 1. Défaut par défaut

| Défaut | Avant, rejoué | Après, à ed9fbd7 | Verdict |
|---|---|---|---|
| **D1**, S1-17, 13 commandes d'Appel à la graine 8 | l'essai de la graine 8 échoue à cfddf9d ; relevés d'avant : 3 à 13 commandes, 1 à 11 refus | graines 1 à 10 : **2 commandes partout, 0 refus** ; médianes 4 555 (Route) contre 4 670, − 2,5 % ; 10 victoires sur 10 des deux côtés | tenu |
| **D2**, `--agreger` rend « tient » à La lampe | code 0 à 58e7999 | code 1, `tient: false` aux trois lieux ; chaque Route seule contre « sans » | tenu pour l'outil ; S1-20 : § 3 |
| **D3**, la campagne 4 perd Premier contact | perdue à 02a948f (fin datée, tic 5 999) | **gagnée au tic 5 760** ; `contact-campagnes-72` 2 sur 2 ; J2-38 10 sur 10 | tenu |
| **m1**, S1-13 chauffe le code | | écrit au § 8.2 ; mêmes chiffres chez moi : 0 octet avec la chauffe ; sans elle 0, 360 (tic 889) et 360 (tic 1 189) | tenu |
| **m2**, essais retouchés dans d45439b et 1cbd76a | | cités au § 4 avec leur ancienne attente ; comparés aux deux diffs : exact | tenu |
| **m3**, Remplacer perd « explorer » | type 2, puis type 1 | inchangé ; écart écrit au § 6, renvoyé au directeur. La première contre-épreuve acceptait « ou l'écart écrit » | tenu |
| **m4**, six gardes sans essai | K6, K7, K8, K9, K12, K18 survivaient | les six, telles quelles : **prises** | tenu |
| **m5**, trois commits hors tâche | | `verif-j3 --taches` ne nomme plus aucun commit de S1-2a1 | tenu |

« Identique » ci-dessous : relevés comparés partie par partie, durées ôtées, 0 différence.

- **S1-17** : mes vingt parties sont identiques à `s2a1b-dedale-*`. Contre les relevés d'avant la correction, seuls les comptes d'Appels et de
  refus changent, comme l'auteur le dit.
- **Mes graines, 11 à 20**, que personne n'avait jouées : 2 commandes et 0 refus partout, médianes 4 580 (Route) contre 4 595, 10 victoires sur 10.
- **Campagnes 1 à 10** : 9 victoires, identique ; la perdue est la 3 (tic 2 542), celle du § 0.39 du cahier du J3.
- **J2-38**, Premier contact, Le détour, La lampe : 10 sur 10 à chacun, identique, empreintes comprises.
- **La reprise de D3** : les diffs de 0e2e3a1, 498ae2a, ce98e50 et 895ec8c et de leurs quatre reprises sont les mêmes, ligne à ligne.

## 2. Essais avant le code, et mutations

| Essais → code | Échecs aux essais | Échecs au code |
|---|---|---|
| cfddf9d → aef06f3 (D1) | 2 sur 2 | 0 sur 2 |
| 58e7999 → 3efbbd6 (D2) | 1 sur 1 | 0 sur 1 |
| 02a948f → 32c9dd5 (D3) | 1 sur 10 | 0 sur 10 |
| cff8c17 (D3), 95ee63e (m4) | nés verts, dits tels ; jugés par mutation | |

Aucun commit d'essais ne touche `src/`. Les douze messages portent les deux lignes de fin.

**Celles de l'auteur** : `mutations-s2a1.mjs`, **54 sur 54 prises** ; L1 à L8 de `mutations-157.mjs` (D3), 8 sur 8.

**Les miennes**, 17 sur les corrections : 12 prises, 5 survivent.

| Mutation | Sort |
|---|---|
| Y1 (signe : 60 cellules acceptées dans l'aperçu), Y2 (ordre : la première cellule à égalité), Y3 (coin fermé au mur seulement) | prises |
| D1 : Y5 (un morceau délié retient l'Appel), Y6 (signe), Y7 (se taire dès le bord du flocon) | prises |
| D2 : Y9 (signe : le plus tard gagne), Y12 (« tient » sans l'option « sans »), Y13 (écart non demandé) | prises |
| D3 : Y14, Y15 (un seul des deux bouts lu sur un mur, commande), Y17 (de même à l'écran, le dernier) | prises |
| Y4, Y8, Y10, Y11, Y16 | **survivent** (n1) |

## 3. S1-20, la réserve

Seuil : la métrique change de plus de 5 %, sans option meilleure dans plus de 70 % des graines. J'ai rejoué les 160 parties à la tête
corrigée, ce que l'auteur n'avait pas fait : ses relevés dataient d'avant D1 et D3. Ils restent valables : Le détour et La lampe identiques ; au Dédale,
seuls les comptes d'Appels et de commandes changent. Les trois jugements de `--agreger` sont les mêmes à l'octet.

| Lieu, Route | Écart au score | Part de la meilleure | Victoires, sans → avec |
|---|---|---|---|
| Le détour, est ; ouest | 0 % ; 0 % | 70 % ; 75 % (sans Route) | 20 → 20 |
| La lampe, directe ; autour du disque | 11,6 % ; 10,6 % | **85 % ; 80 %** (sans Route) | 20 → **12 ; 13** |
| Le dédale | 0,5 % | 50 % | 20 → 20 |

**Pourquoi ce n'est plus un défaut de la tâche.**
- Au Détour, aucune correction de la Route ne peut bouger le score : les 60 parties se gagnent au tic 6 290, une date de la donnée.
- À La lampe, l'objectif ne se gagne pas avant le tic 4 320 (`apres`, fin 7 200) : le score plafonne à 1,400, sans Route il est à 1,378. Gain possible :
  1,6 %. Vérifié dans `lampe.json` et sur les relevés.
- Ce que le cahier ne tranche pas s'arrête au directeur, avec une proposition et les mesures (§ 8). L'auteur l'a fait, sans rien arrondir. Les critères
  manqués et déclarés de P0, de L3-5 et de L3-6 ont été jugés de même.
- 158 (h) remesure S1-20 à la clôture, S1-2d.

Au Dédale, rien n'interdit au score de bouger : la Route y vaut simplement le Scripté. C'est un résultat, non une impossibilité.

## 4. Suite complète

Lue par `gh api`, job 159369086922 du run 51564945340, **à ed9fbd7** : 3 101 essais, 3 095 passent, **6 échouent, les six de la dette nommée**
(632, 633, 801, 803, 804, 2861) ; aucun sauté, aucun intermittent d'allocation. Les mêmes six à c14f874 (run 51559395303). `npm run verifier` : 242 fichiers,
code 0. `verif-j3` et `criteres-j3` : 34 sur 34 ; `route-s1`, `politique-dedale`, `coupe-etrangere` et `sondes-s1` : 105 sur 105.

**`j3` a avancé pendant ce travail** : b9e38b0 y réunit la tranche 1 et les décisions 159, 160 et 162. Mon verdict porte sur ed9fbd7. À b9e38b0 je
n'ai rejoué que les essais des corrections : `route-s1`, `politique-dedale`, `coupe-etrangere`, `contact-campagnes-72` (70 sur 70), et ceux de S1-17 et
S1-20 (8 sur 8). Son run de CI (51570299421) courait encore ; je ne l'ai pas attendu.

## 5. Défauts neufs

**n1, mineur : cinq gardes des corrections n'ont pas d'essai.** Le code est juste ; rien ne le garde.
- **Y4** : le corps relié de l'aperçu, que lit maintenant aussi le Scripté du Dédale, ne partirait que du premier cœur. Sur 60 petites scènes au
  hasard, dont 40 à deux cœurs, l'aperçu et la commande sont d'accord 60 fois ; sous la mutation, 40 désaccords.
- **Y16** : à l'écran, le dernier bout du trait de Lame ne se lirait plus sur un mur. Un trait de (14, 15) à (7, 15), fini sur un mur à 2 cellules
  du corps, passe de permis à refusé (11) ; dans l'autre sens il reste permis. Les 600 traits de « J2-08 b ter » ne le voient pas.
- **Y8, Y10, Y11**, dans `jugerFourche` : un flocon jamais tenu vaudrait le tic 0 ; la biomasse ne départagerait plus une paire à score égal ; 70 %
  tout juste serait refusé. Aucun relevé d'aujourd'hui n'a de flocon jamais tenu.

Attendu : un essai pour chacune ; Y4 et Y16 avant S1-2c2, qui montrera l'aperçu et la Lame.

**n2, mineur : deux chiffres du Dédale datent d'avant D1.** Le § 3.2 du rapport dit « 4 Appels au lieu de 10 (médianes) » ; à la tête corrigée c'est
**3 au lieu de 9** sur la partie entière. `s2a1-fourche-dedale.jsonl` porte les anciens comptes dans 37 lignes sur 40. Les scores n'en dépendent pas.
Attendu : la phrase corrigée, ou « avant D1 ».

## 6. Au directeur

1. **S1-20 au Détour.** Les chiffres de l'auteur sont exacts (tic du but : 23,3 % et 21,2 % plus tôt, la Route meilleure dans 90 % et 85 % des graines). Sa
   proposition compare l'écart à « sans Route » et la part entre les deux Routes : elle ferait tenir le critère en changeant de référence après la
   mesure. Je préfère que la décision le dise franchement : au lieu qui enseigne la Route, elle est la bonne réponse, S1-20 n'y vaut pas ; le tic du but et le
   prix (12 à 14 % de biomasse) sont publiés.
2. **S1-20 à La lampe.** D'accord : le retirer. Reste le fond : une Route y fait perdre au Scripté 7 à 8 parties sur 20. À trancher avant S1-2c2,
   qui la mettra dans la main du joueur : l'aperçu doit au moins montrer le disque annoncé.
3. **S1-20 au Dédale.** D'accord : S1-17 y dit ce que la Route apporte, moins de gestes (2 commandes au lieu de 8) pour la même sortie.
4. **Remplacer et « explorer »** (m3), avec le cas de la Route remplacée : à trancher avant S1-2c2.
5. **Le registre.** `verif-j3 --taches` cite encore, pour les deux tâches de S1-2a1, la première contre-épreuve (« renvoyé »). La cause est la
   colonne Tâche : l'outil y lit deux codes, « S1-2a1 » et « corrections (décision 70 f) », et aucune tâche ne porte le second. C'est la forme des
   secondes contre-épreuves de S1-1d et de S1-1f, qui ont le même sort ; je l'ai gardée. À régler une fois pour toutes, dans l'outil ou au registre.

## 7. Non vérifié

La Route dans la vraie page ; un joueur humain ; le coût sur une machine calme ; la suite complète à b9e38b0.
