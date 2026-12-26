# Contre-épreuve du lot I4 du J3 : l'écran de l'acte II pour les échanges et le raid

Je suis l'agent des contre-épreuves. Je n'ai écrit aucun commit du lot I4. J'ai suivi la méthode du § 7.1 du cahier
(partie 5 § 8.1) :

- chaque essai et chaque critère porté, rejoués avec les commandes du rapport et les miennes ;
- l'ordre essai/code, relu dans `git log -p` et rejoué commit par commit dans une copie jetable ;
- les 16 mutations de `tools/sondes/mutations-i4.mjs` et les deux motifs suivis (C4 d'I3, T2 d'I3b) ;
- treize mutations à moi, dont un signe, un ordre, un oubli d'état et la mutation que le cahier nomme à J3-92 (§ 10.B),
  écrite autrement que N1 ;
- le diff `d31e8c0..6fc8dd4`, lu ligne à ligne ;
- les deux runs « Vérification » de 6fc8dd4, relus par `gh api`.

Tout a tourné au conteneur (4 cœurs partagés), sous `nice -n 19`, avec au plus deux processus lourds à moi à la fois.
D'autres travaux tournaient sur la machine : la charge relevée va de 4,6 à 11,6 (moyenne sur une minute). **Tous les
temps sont donc sous charge.**

Copies de travail :

- `/tmp/contre-i4` : copie propre, à 6fc8dd4, la tête d'I4-1 ;
- `/tmp/contre-i4-mut` : copie jetable à 6fc8dd4, pour les mutations ;
- `/tmp/contre-i4-hist` : copie jetable, mise tour à tour à chaque commit du lot.

**Verdict : renvoyé.** Presque tout ce que le lot dit fait est reproduit : J3-85 (39), J3-88, J3-91 et J3-92, J3-95,
J3-96 (a), J3-87 (Front commun), les annonces du raid et du Troc, 116 (e), NOTION_DE_COMMANDE et A1 (8), npm test avec la
seule dette et verifier. Un critère porté ne l'est pas :

- **D1, majeur.** J3-93 est donné « atteint » pour sa première passe, avec ce seuil : « au moins quatre captures
  regardées ». Le cahier ne dit pas cela. Sa mesure est un essai sous Node de 1 000 touchers bruités de ± 12 px, au seuil
  de 95 %. Cet essai n'existe pas (§ 5).

Je relève aussi six mineurs (m1 à m6, § 5). Trois de mes mutations survivent (m1 à m3).

## 1. Ordre essai/code (J3-111)

J'ai lu les 17 commits de `d31e8c0..6fc8dd4` dans `git log -p` et dans `git show --stat`. Les commits d'essais ne
touchent que `tests/`. Chaque commit de code vient après les siens. Chaque « essai corrigé avant le code » cite sa forme
d'avant. Aucun essai ancien n'est retiré ni affaibli. Les seules lignes ôtées sous `tests/` sont :

- la liste des clés de la fabrique, qui gagne `relations` ;
- les deux motifs suivis des sondes (C4, T2), qui citent leur forme d'avant.

Les essais, rejoués dans `/tmp/contre-i4-hist` (`node --test` sur le fichier du commit) :

| Commit | Genre | Fichier | Résultat |
|---|---|---|---|
| a30b40e, 3fe4b9b | essais | rivale-acte2 | le fichier ne se charge pas (`contactAvec` absent de vue-ecran.js) |
| 0918ee5 | code | rivale-acte2 | 5 sur 5 |
| 6da7489, 12a9952 | essais | controle-acte2 ; fantome-acte2 | 12 échecs sur 16 ; 1 sur 8 |
| 5a4b296 | code | controle-acte2 ; fantome-acte2 | 16 sur 16 ; 8 sur 8 |
| dd921ad, 0fe9347 | essais | rivale-acte2 | le fichier ne se charge pas (`confirmerInactif` absent de hud.js) |
| bf5442b | code | rivale-acte2 ; controle-acte2 | 7 sur 7 ; 16 sur 16 |
| fc922ae, aefd62b | essais | refus-acte2 ; lentilles-acte2 | 1 échec sur 5 ; 3 sur 8 (4 en tout, comme le rapport) |
| 9ff5b9e | code | refus-acte2 ; lentilles-acte2 | 5 sur 5 ; 8 sur 8 |
| e4e6639 | essai | contres-page | le fichier ne se charge pas (`chargerContres` absent de page.js) |
| 68a145f | code | contres-page | 2 sur 2 |
| 5dc3ab7 | fumée | outils-diagnostic, motif « i4 » | 1 échec (script absent) |
| c4c1cec | sonde | idem | 1 sur 1 |

Trois commits d'essais échouent au chargement, et non à une assertion. J'ai donc vérifié qu'ils mordent au-delà de
l'import. J'ai posé une souche vide de l'export manquant, sans le code du lot :

- 3fe4b9b : 5 échecs sur 5 ;
- 0fe9347 : 2 échecs sur 7 (les deux essais neufs) ;
- e4e6639 : 2 échecs sur 2.

Les essais échouent donc sur leurs assertions.

## 2. Critères portés, rejoués

| Critère (rapport) | Ma commande | Constat | Verdict |
|---|---|---|---|
| npm test, la dette seule | `nice -n 19 npm test` à 6fc8dd4 | 2 361 essais, 2 355 passent. 6 échecs : 471, 472, 591, 593, 594, 2194, les six de la dette. Aucun intermittent R2. 1 817 s murales sous charge | tenu |
| CI de 6fc8dd4 | `gh api …/actions/runs?head_sha=6fc8dd4…`, puis `…/jobs/152379415050/logs` et `…/152379438961/logs` | runs 49497570566 (push) et 49497577017 (pull_request), job `verifier` : « # tests 2361 », « # pass 2355 », « # fail 6 », les six mêmes. Le rapport dit « aucun run de CI » : la poussée a lancé ces deux vérifications ordinaires | tenu |
| npm run verifier | `nice -n 19 npm run verifier` | code 0 : « 227 fichiers, syntaxe correcte » | tenu |
| verif-j3 | `node tools/verif-j3.mjs --taches` ; `--registre` | ok, aucune violation ; seule attente d'I4-1 : « aucune contre-épreuve inscrite ». `--registre` : ok, 114 critères | tenu |
| Lot ciblé de 19 fichiers | la commande du rapport (§ 4) | 215 essais, 215 passent (87 s sous charge) | tenu |
| Sonde mutations-i4 | `nice -n 19 node tools/sondes/mutations-i4.mjs /tmp/contre-i4-mut` (et `--verifier`) | 16 prises sur 16, aux mêmes comptes que le rapport : N1 2/16, C1 2/16, C2 1/20, C3 1/16, R1 1/5, R2 1/5, R3 2/5, F1 2/8, F2, F3, E1, M1 1/8, H1 1/7, P1 à P3 1/2. 51 s sous charge. Chaque motif est trouvé une fois | tenu |
| Motifs suivis | `mutations-i3.mjs … --seules=C4` ; `mutations-i3b.mjs … --seules=T2` | C4 1 sur 5 ; T2 2 sur 5 | tenu |
| J3-85 (39) : relationsDe, frontCommunDe, contactAvec, coeurQuiTraite | lecture de vue-ecran.js ; rivale-acte2 (essai sur la trame fabriquée et sur la partie lichen) | chaque colonne RL_* lue. RL_FIN vaut −1 sans proposition, écrit par `ecrireRelations` (troc.js l. 352) : une ligne écrite n'est donc jamais prise pour vide | tenu |
| J3-88 : feuille de la rivale, épingle de la proposition, Troc T1 à T5, Tribut | rivale-acte2 7 sur 7 ; captures rejouées | chiffres, boutons selon les notions, 200 px et 344 px, lexique | tenu |
| J3-91, J3-92 : 6 touchers pour le Troc (+2 pour [Refaire]), 3 pour Accepter, Pacte et Fusionner, 4 pour le Tribut ; table du § 3.3 | controle-acte2 16 sur 16 ; lecture des cases contre le § 3.3 | chaque case du § 3.3 a son essai : T1 à T3, T4, T5, [‹], Lame, Pouls et Lentille, Temps, contact perdu, pioche. Mutation nommée : N1 prise, et ma variante X7 aussi (§ 3) | tenu |
| J3-95 : refus 21 à 28 et 32 annoncés | refus-acte2 5 sur 5 (dont la partie réelle : refus 25) | 14 px, à l'image qui suit le tic. 32 d'une rivale non annoncé. Voir m4 pour « l'ancien et le nouveau y » | tenu (m4) |
| J3-96 (a) : fantôme du Tribut, du Pacte et de la Fusion | fantome-acte2 8 sur 8 | code, cible, k1, x et raison prévue égaux à l'exécution. L'effet sur l'Humeur n'est pas comparé (m5) | tenu (m5) |
| J3-87 : Front commun sous Besoins, 14 px, alerte au-delà de seuil − 0,05 | lentilles-acte2 ; mes mutations X9, X13 | 0,45 sans alerte, 0,46 en alerte, au-dessus du contact. Le seuil − 0,05 est celui du cahier (J3-87) | tenu |
| Annonces du raid et du Troc | lentilles-acte2 ; E1, M1 | « Raid · 0:18 », « Raid en cours », « Raid dans 18 s », « Troc · 18 s » | tenu |
| 116 (e) : contres passés à creerCampagne | contres-page 2 sur 2 ; P1 à P3 | trois créations de séance, plus [Rejouer l'acte] | tenu |
| NOTION_DE_COMMANDE et A1 (8) | `tests/arene-acte2.test.mjs`, l. 235 à 250 ; tools/arene-acte2.mjs l. 100 à 117 | troc, accepter, tribut, pacte et fusionner y sont, depuis R6 à R8 ; les notions du contrôle (`ouverte('troc')`, `ouverte(nom)`) sont les mêmes | tenu |
| Plus petit texte des captures : 14 px à 823 × 707 et à 1400 × 966 | les deux commandes du rapport (`tools/conteneur.mjs tools/banc/i4-captures.mjs …`) | pxMin 14 dans les six scènes, aux deux tailles. Les 19 px de 125 (e) à 1400 × 966 ne sont donc pas tenus, comme le rapport le dit | tenu (comme déclaré) |
| **J3-93 : première passe, « au moins quatre captures regardées »** | cahier l. 3241 à 3250 ; `git diff d31e8c0 6fc8dd4 -- tests tools` | aucun essai de touchers bruités (§ 5, D1) | **non reproduit** |

Ce que le lot donne pour non fait l'est bien. Aucun essai n'existe pour :

- 118 (c) : les lignes `relations`, `proposition`, `raid`, `pulsions` et `ambitions` gardent `chemin: null` ;
- le champ 42 ;
- les cas de `jouerJ2` ;
- 125 (e) : 19 px et boutons de 56 et 72 px.

J'ai regardé les huit captures du lot et les douze que j'ai prises (`shots/i4-*`, non versées). Elles montrent ce que
le § 5 de lot-i4.md décrit. Les deux cercles de la scène epingles, en (5, 6) et (6, 6), ne sont pas le cœur fabriqué,
qui est en (1, 2). Ce sont sans doute les deux jetons libres de la trame. Je ne l'ai pas vérifié. À T3, en
823 × 707, Vu tient en six lignes étroites quand Pourquoi est vide ; la feuille tient pourtant dans sa place.

## 3. Mutations à moi

Script : une mutation à la fois dans `/tmp/contre-i4-mut`, puis `node --check` du fichier muté. Les essais lancés sont
controle-acte2, rivale-acte2, lentilles-acte2, refus-acte2, fantome-acte2, pioche-acte2, gestes-acte2, feuilles-acte2,
hud-acte2 et controle-j2 (122 essais). Le fichier est rendu ensuite, et `git status` reste vide. Durée : 4 min sous
charge.

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| X1 | signe | vue-ecran.js : `p.reste = vue.tic - fin` | prise, 3 échecs (rivale-acte2 : J3-85 (39), J3-88 rivale, J3-88 épingle) |
| X2 | ordre | controle.js : `piocheGardee = null` avant de rendre la feuille | prise, 1 (J3-92 pioche) |
| X3 | oubli d'état | controle.js : [Refaire] sans `avant: y` | prise, 1 (J3-92 T5) |
| X4 | oubli d'état | controle.js : `ticEnvoi` non posé à l'envoi du Troc | **survit** (m1) |
| X5 | comparaison | controle.js : un montant égal au trésor refusé (`<=`) | prise, 1 (J3-92 T2) |
| X6 | oubli d'état | controle.js : Pouls refermé ne rend pas la feuille de Troc | prise, 1 (J3-92 Pouls) |
| X7 | nommée (§ 10.B), autre forme que N1 | controle.js : un toucher hors de la feuille garde la feuille de Troc **à l'étape 3 seulement** | prise, 1 (J3-92 T1 à T3) |
| X8 | oubli | vue-ecran.js : coeurQuiTraite ne saute plus le cœur provisoire | **survit** (m2) |
| X9 | signe | lentilles.js : la ligne du Front commun sous le contact | prise, 1 (J3-87) |
| X10 | oubli | controle.js : l'issue du Troc lit un refus sans regarder a3 | **survit** (m3) |
| X11 | ordre | controle.js : Tribut, k1 = k mod 3 (au lieu de ⌊k/3⌋) | prise, 1 (J3-91/J3-92 Tribut) |
| X12 | oubli | controle.js : [Accepter] sans proposition ouverte | prise, 1 (J3-91/J3-92 Accepter) |
| X13 | signe | lentilles.js : l'alerte à seuil + 0,05 | prise, 2 (J3-87, les deux) |

Le signe, l'ordre et l'oubli d'état demandés (X1, X2, X3) sont pris. La mutation nommée du cahier est prise sous ses
deux formes (N1 et X7).

## 4. Diff lu ligne à ligne

- **Frontière** : l'écran ne lit que la trame (`lecteur-trame.js`) et le contrôle. `frontiere.test.mjs` passe. Aucun
  fichier de `src/logique` ni de `assets/` ne change. Aucune donnée de lieu ne change.
- **Règles neuves** : aucune. Le seuil d'alerte (seuil − 0,05) est celui de J3-87. Les textes neufs (TEXTES_REFUS 21 à 28
  et 32, « Raid · m:ss », « Raid dans N s », « Troc · N s », « ta part … / seuil … », ACTIONS 9 à 11) sont proposés au
  directeur (lot-i4.md § 6). Les raisons 21 à 28 et 32 portent les noms de `RAISONS` de commandes.js.
- **Choix déclarés** (lot-i4.md § 3) : le Tribut en 4 touchers, que le cahier écrit aussi (« Tribut : 4 ») ; le cœur
  qui traite pris à vol d'oiseau ; [Confirmer] refusé sans l'aperçu de ce Troc ; [Refaire] après un refus seulement ;
  la pioche qui attend à T4. Chacun est conforme au § 3.2 et au § 3.3, ou va au directeur.
- **Relevés** : les comptes du rapport (sonde, lot ciblé, npm test, pxMin) sont ceux que j'obtiens. Rien n'est
  recopié d'ailleurs.

## 5. Défauts

### D1 (majeur) : J3-93, la première passe n'est pas celle du cahier

- **Constat.** Le rapport donne J3-93 « atteint » : « première passe sur trames fabriquées, au moins quatre captures
  regardées ».
  - Le cahier (l. 3241 à 3250) définit autrement la mesure de J3-93. C'est un « test de la sélection sous Node :
    1 000 touchers bruités de ± 12 px sur les cibles de l'acte II ». Ces cibles sont les cellules de la rivale, les
    épingles avec proposition, les épingles de raid et les boutons de chaque étape de la feuille de Troc. Le seuil
    est « au moins 95 % » dans chaque orientation (823 × 707 et 369 × 905), règle D13, avec `tests/aides/touchers-j2.mjs`
    étendu.
  - Le cahier dit aussi : « une première passe sur trames fabriquées en I4 ». C'est cette mesure, jouée sur des trames
    fabriquées.
  - Le seuil « quatre captures regardées » vient de 119 (i), qui portait sur la page du Dédale, pas sur J3-93.
  - `git diff d31e8c0 6fc8dd4 -- tests tools` ne contient aucun toucher bruité ni `regleD13`. `criteres.md` garde
    d'ailleurs J3-93 « a faire ».
- **Reproduction.** `grep -n "J3-93" SPEC.md` (l. 3241 à 3250). `git diff d31e8c0 6fc8dd4 -- tests tools | grep -iE
  "bruit|touchers-j2|regleD13"` : rien.
- **Attendu.** L'une de ces deux voies, au choix du directeur :
  - (a) l'essai sous Node des 1 000 touchers bruités sur les trames de `vueRivale`, essai d'abord. Il porte sur les
    cellules du Lichen, l'épingle avec proposition, l'épingle de raid et les boutons des étapes 1 à 5, en paysage et en
    portrait, au seuil de 95 % (D13) ;
  - (b) J3-93 rendu « non fait » au rapport et au registre, comme 118 (c). Le lot serait alors partiel, mais juste.

Le banc et les captures restent utiles comme regard, mais ils ne sont pas J3-93.

### Mineurs

- **m1 (X4 survit)** : `ticEnvoi` n'est gardé par aucun essai. Le scénario compte en pause (le fantôme tient la pause) :
  la trame du même tic est republiée, avec le refus 21 d'un envoi précédent. Sans `ticEnvoi`, l'écran lit ce vieux refus
  comme l'issue du Troc qu'on vient d'envoyer. Je l'ai montré par un essai jetable (non versé) :
  - le code d'I4 garde `issue` à null (1 sur 1) ;
  - sous X4, l'essai échoue (`issue` = refus 21).

  Attendu : cet essai dans controle-acte2, vu échouer sous X4.
- **m2 (X8 survit)** : aucun essai ne pose un cœur provisoire. Rien ne garde donc que `coeurQuiTraite` le saute.
- **m3 (X10 survit)** : aucun essai ne met, à T5, le refus 32 d'une rivale (a3 = son numéro) dans la trame. Rien ne
  garde donc que l'issue du Troc l'ignore.
- **m4 (J3-95, second point ; § 3.2, étape 5)** :
  - Le cahier veut que « le refus 21 “y changé” affiche l'ancien et le nouveau y », à T5, avec [Refaire].
  - À T5, la feuille dit seulement « Refus : y changé ». Les deux y paraissent à T4, après [Refaire] : l'ancien par
    « avant : 7 P », le nouveau par l'aperçu.
  - La trame ne porte pas le nouveau y au refus (a3 = 0). L'écart vient de là, mais le rapport ne le déclare pas.
  - Au directeur, comme Choix : accepter l'affichage à T4, ou faire repartir le fantôme dès le refus 21.
- **m5 (J3-96 a)** : pour le Tribut, le Pacte et la Fusion, l'essai neuf compare code, cible, k1, x et raison. Le seuil
  demande aussi que l'effet sur l'Humeur soit égal (champ 31, AF_HUMEUR), et aucun essai ne le compare.
- **m6 (textes/acte2.js)** :
  - le commentaire de `feuilleRivaleActe2` est détaché de sa fonction, au-dessus de `menaceRaid` ;
  - deux commentaires se suivent au-dessus de `partFrontCommun`.

## 6. Au directeur

- **D1** : choisir entre (a) l'essai des 1 000 touchers bruités sur trames fabriquées et (b) J3-93 déclaré non fait.
  Le reste du lot tient. Une correction courte (I4b) suffit : D1, puis m1 à m3 et m5, chacun par un essai vu échouer
  sous sa mutation (X4, X8, X10 ; pour m5, l'Humeur du champ 31 laissée à 0).
- **m4** : Choix de l'affichage du refus 21 (à T4 après [Refaire], ou un fantôme relancé dès le refus).
- Je reprends les points du § 6 de lot-i4.md, sans avis contraire :
  - la grammaire d'U1, à rebrancher à la fusion d'ui-u1. Celle-ci attend U1e (décision 138) ;
  - les textes proposés ;
  - le seuil d'alerte ;
  - a3 des refus 21 à 28 ;
  - contres.json absent jusqu'à E7 ;
  - 118 (c).
