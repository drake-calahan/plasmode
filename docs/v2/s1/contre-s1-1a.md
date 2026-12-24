# Contre-épreuve de la tâche S1-1a (paire A du lot S1-1)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-1a. Tête éprouvée : `j3` = d24c387, base 2549a5d. Copie
propre : `git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-s1-1a d24c387`. Les mutations et le rejeu commit
par commit se font dans deux autres copies jetables. Rien n'a changé dans `src/`, `tests/` ni `tools/`. Tout est joué
**sous charge** (4 cœurs, `nice -n 19` ; charge lue jusqu'à 8,45 sur une minute). Pendant une partie des mesures, trois
files ont tourné au lieu de deux. Aucune mesure de coût, aucun run de CI.

**Verdict : renvoyé.** Les critères S1-08, S1-10, S1-12 (acte I) et S1-13 sont reproduits, chiffre pour chiffre. Mais une
règle conditionnelle du § 2.2 du cahier n'est pas appliquée alors que sa condition est remplie, et l'essai qui devait la
surveiller s'arrête trop tôt pour le voir (M1, majeur). Quatre défauts mineurs (m1 à m4), et trois points au directeur.

## 1. Critères rejoués

| Critère | Commande | Constat | Verdict |
|---|---|---|---|
| S1-08 | `tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30`, puis `--dabord`, puis `--donnees avant` | premier pas de B : médiane 29 tics (≤ 50), B avant A 1/10, B usée 4 ; avec « d'abord » 29 tics, B avant A 10/10 (≥ 9), A usée 10/10 ; avant S1 169 tics, 0/10 | tenu |
| S1-10, écran | `tools/sondes/usure-s1.mjs --lieux … --graines 1-10` | Éveil 0 %, Le détour 4,0 % (29 usées sur 173), Premier contact 0 % (13 sur 76), La lampe 0,02 % (24 sur 144, 9 gagnées) ; S1 forcé : Le dédale 0 %, Carmin 0,04 % ; tous ≤ 5 % | tenu |
| S1-10, k du Dédale | même sonde, `--joueur scripte` | 0 sur 86 avant et après ; 51 et 49 à vol d'oiseau | tenu |
| S1-10, essais de prise et de scène à mur | `node --test tests/appels-s1.test.mjs` | passent ; mutations P1 et U2 prises | tenu |
| S1-12, J1-01 et J1-02 | `tools/arene.mjs --critere 1` et `2`, graines 1 à 10 | 10 sur 10, tic 1 242 en moyenne (1 000 à 1 470) ; l'Inerte 0 sur 10 | tenu |
| S1-12, J2-38 | `tools/sondes/j238-eveil.mjs 1 10` ; `tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-15` | Éveil 10/10 ; les trois lieux 15/15 chacun | tenu |
| S1-12, J2-39 | `tools/arene.mjs --critere J2-39 --lieu <lieu> --variante inerte --graines 1-10` | 0 gagnée sur 10 dans chaque lieu | tenu |
| S1-12, lieux sans donnée S1 | suite complète | journaux et empreintes gelés du J1 et du J2 au bit près sur `sansS1` | tenu |
| S1-13 | `node --test tests/ordre.test.mjs tests/appels-s1.test.mjs tests/alloc-s1.test.mjs tests/sauvegarde-j2.test.mjs` | 60 sur 60 | tenu, avec m1 |
| § 2.2, « B dépasse la fenêtre de service à chaque recalcul » | § 2 ci-dessous | faux à Premier contact | **non reproduit** |

Comparaison aux relevés versés (`docs/v2/s1/releves/`) : 160 lignes d'usure sur 160 égales ; J1-01, J1-02, J2-38, J2-39
et merci (graines 1 à 10 ou 1 à 15) : toutes les lignes égales, clé par clé, hors temps. Les mesures `--usure 450` et
`--usure 600` redonnent aussi les chiffres du § 6 du rapport.

Suite complète, `nice -n 19 npm test` à d24c387 : 2 687 essais, 2 681 passent, 6 échouent, les six de la dette nommée
(580, 581, 708, 710, 711, 2457). Aucun intermittent. 2 211 s sous charge. `npm run verifier` : code 0.
`node tools/verif-j3.mjs --taches` relève les trois violations que le rapport déclare (57dfa53, a924293, edcfae9).

## 2. M1 (majeur) : « d'abord » n'est pas au-dessus de la fenêtre de service

Le cahier, § 2.2 : « Un essai vérifie que B dépasse la fenêtre de service (largeur0 + largeur1·φ̄) à chaque recalcul des
parties du banc de la campagne ; s'il la manque une fois, B devient « fenêtre du tic + 1 » (Choix A3). »

Le lot garde B = 3. Son essai (`tests/appels-s1.test.mjs`, l. 427) ne joue que la graine 3, arrêtée à 3 000 tics. Le même
essai, une seule valeur changée :

| Changement | Résultat |
|---|---|
| graine 1, partie entière | échoue : « contact : fenêtre de 3.0475… notes » |
| graine 8, partie entière | échoue : « contact : fenêtre de 4.9778… notes » |
| graine 28, partie entière, le joueur seul | échoue : « contact : fenêtre de 3.4999… notes » |

Ma mesure, à chaque recalcul (tic ≡ 0 mod 10) d'un organisme qui a une épingle :

| Parties | Joueur, pire fenêtre | Joueur, recalculs ≥ 3 | Azur, pire fenêtre | Azur, recalculs ≥ 3 |
|---|---|---|---|---|
| écran, graines 1 à 10, Éveil | 1,87 | 0 | — | — |
| écran, graines 1 à 10, Le détour | **2,95** (graine 3, tic 5 880) | 0 | — | — |
| écran, graines 1 à 10, Premier contact | 2,38 | 0 | **4,98** | 201 sur 3 415 (7 graines sur 10) |
| écran, graines 1 à 10, La lampe | 2,88 | 0 | — | — |
| écran, graines 11 à 30, Premier contact | **3,50** (graine 28, tic 2 200) | 7 sur 4 608 | 4,71 | 274 sur 7 461 |
| Scripté, graines 1 à 15, Premier contact | 2,49 | 0 | 4,48 | 558 sur 4 768 |

Le commentaire de `src/logique/intention.js` (« au-dessus de la fenêtre de service, ≤ 2,95 ») est donc faux, et le rapport
ne parle ni de cette mesure, ni de la graine unique, ni de l'arrêt à 3 000 tics.

Portée, honnêtement : aucune rivale ne pose « d'abord », et le joueur ne dépasse 3 que dans une partie sur trente à
Premier contact. S1-08 tient. Mais la règle du cahier dit « une fois », l'essai du lot compte lui-même les rivales, et le
joueur seul la manque aussi.

**Attendu** : B = fenêtre du tic + 1, avec un essai sur les parties entières des graines 1 à 10 au moins ; ou une décision
écrite du directeur qui restreint la règle (au joueur, ou à un seuil), et le commentaire corrigé.

## 3. Essai avant code et mutations

Rejoué commit par commit : 57dfa53, 23 échecs sur 26 (`appels-s1`, `trame-s1`), 5 sur 46 et 10 sur 28 pour les autres
fichiers ; 5d9a140, 4 sur 35 ; 82eb9f1, 4 sur 22 ; 287f15c, 3 sur 33, puis 0 à 0048516 ; d2aeb00, 2 sur 5, puis 0 à
673c32c ; 47363d6, 1 sur 6, puis 0 à f808321. Chaque essai précède son code. 57dfa53 porte aussi l'aide
`tools/moteurs/lieux-s1.js`, ce que le rapport déclare.

Mutations nommées par le cahier, par `tools/sondes/mutations-s1a.mjs` : 18 sur 18 prises, dont dmin_p ôté (D1), bonus nul
(A1), TENU_MIN à 1 (P1), usure jamais remise à 0 (U1), usure à vol d'oiseau (U2), `tenuesEpingles` non sauvé (P3).

À moi, une à une, sur `appels-s1`, `trame-s1`, `ordre`, `scriptes` et `sauvegarde-j2` (95 essais) :

| | Mutation | Résultat |
|---|---|---|
| X1 | signe : bonus « d'abord » retranché | prise (3) |
| X3 | ordre : usure jugée avant le relevé des distances | prise (2) |
| X4, X6, X7, X8 | oubli d'état : `sansProgres`, `meilleureDist`, `epingleDe`, `serviesEpingles` non sauvés | prises |
| X10, X11 | champ borné à 1 × portée ; usure un relevé trop tard | prises |
| X14 à X17, X19 | pointes servies jamais remises à 0 ; signe de `reste` ; seuil sans min ; 5 bis inversée ; cellule tenue sans progrès | prises |
| **X5** | oubli d'état : `epingleDabord` non sauvé (état creux) | **survit** (m1) |
| **X21** | oubli d'état : `epingleDabord` non copié dans la jumelle du fantôme | **survit** (m1) |
| **X9** | cellules tenues relevées pour le joueur seul | **survit** (m2) |
| **X12** | la Poussée d'une autre arrête le compteur | **survit** (m2) |
| **X18, X20** | `epingleDe` non refait quand une Morsure tombe ; cases des pointes servies non décalées | **survivent** (m2) |
| X2 | à note égale, la dernière épingle garde la cellule | survit ; ne change que le compte des pointes servies aux cellules à égalité |
| X13 | tout lever laisse « d'abord » | survit ; équivalente en jeu (un numéro d'épingle ne resert pas) |

X2, X5, X9 et X12 rejouées sur un choix plus large de 333 essais (trame, état, commandes, page, sauvegarde, rivales, automates à l'écran) :
aucune prise par une règle. La fumée de `mutations-s1a` échoue sous X5, parce que le motif de P3 a changé de texte, non
parce qu'un comportement a changé.

## 4. Défauts mineurs

- **m1. Aucun essai ne tient « d'abord » à la restauration.** Le code est juste : à Éveil, graine 1, « d'abord » posé puis
  sauvé au tic 345, l'état creux, l'instantané et la jumelle suivent la partie à l'empreinte près sur 200 tics ; la même
  partie sans le drapeau en diverge. Mais X5 et X21 survivent. Attendu : poser « d'abord » dans l'essai de restauration et
  dans celui de la jumelle.
- **m2. Quatre règles sans essai** (X9, X12, X18, X20) : la prise des rivales, la Poussée d'une autre, la Morsure tombée,
  le décalage des pointes servies. Attendu : un essai pour chacune.
- **m3. Une refonte que le rapport tait.** `tests/automate-ecran-lieux-j2.test.mjs` : l'égalité stricte de l'essai I7 (aucun
  geste manqué) se joue désormais sur `sansS1` ; sur les données livrées, un essai plus lâche admet des coupes manquées.
  La forme d'avant est citée dans l'essai, mais les § 3.2 et 4 du rapport n'en disent rien. À Premier contact, graines 1 à
  10 : 1 partie avec un geste manqué avant, 2 après. Attendu : l'inscrire au § 3.2 ou au § 4.
- **m4. La cause des 4,0 % du Détour**, que le rapport dit ne pas avoir mesurée (point 1 ci-dessous). Attendu : l'inscrire.

## 5. Au directeur

1. **Des Appels qui immobilisent un jeton sans rien pouvoir faire.** Au Détour (écran, graines 1 à 10), 25 des 29 épingles
   usées visaient une cellule déjà au corps du joueur, sur un morceau coupé du cœur : distance 0, 0 cellule tenue, donc
   aucun record possible. Une telle épingle existe 18,6 % du temps (1 172 secondes sur 6 290). Les 22 épingles qui passent
   300 tics sans progrès et font les 4,0 % sont toutes de ce genre, retenues par des Poussées vers elles. Avant S1, un tel
   Appel était « atteint » aussitôt. C'est conforme au § 2.3 tel qu'il est écrit ; mais aucun des deux textes proposés
   (« rien n'y mène », « n'avançait plus vers elle ») ne le dirait au joueur. À trancher avant S1-1d.
2. **« D'abord » use l'autre épingle, 10 fois sur 10** : confirmé. Avec `--usure 450`, 5 sur 10 ; avec 600, 0 sur 10, et les
   chiffres de S1-10 du rapport à ces deux délais sont exacts.
3. **La part « usure » de S1-10 baisse par construction** : la réserve du rapport est juste, et honnête.

Non rejoués : J2-40 (hors des critères portés) et les 13 sur 15 sans l'étape 5 bis, vus seulement par les essais de 287f15c
(graines 3 et 5 en échec avant 0048516).

## 6. Lecture du diff

Lu ligne à ligne : `src/logique`, `src/jeu`, `src/interface`, les quatre lieux, les documents, les essais et les outils. Je
n'y trouve pas d'autre défaut bloquant ou majeur. Je n'ai trouvé aucune inexactitude dans les écarts 1 à 7 du rapport. Les corrections (a) à (i) de la
décision 151 sont dans `SPEC.md`, formes d'avant citées. Les deux captures montrent ce que le rapport décrit.
