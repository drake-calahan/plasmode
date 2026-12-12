# Contre-épreuve de la tâche C2 du J3 (C2-1, décisions 73 f et 75)

L'agent des contre-épreuves, qui n'a écrit aucun commit de C2, a fait cette contre-épreuve. Copie propre :
`git worktree add --detach /tmp/contre-c2 688ec9a`. Historique rejoué et mutations dans une seconde copie jetable
(`/tmp/contre-c2-mut`), une mutation à la fois, remise à l'état commis après chacune. Toutes les durées sont **sous
charge** (4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds).

Pièces lues : § 0.11 (décisions 72 à 75), § 0.10, § 0.9 et § 0.8 du cahier du J3 ; J3-05, J3-06, J3-09 et J3-19 (§ 2.2) ;
partie 1 § 2.5, § 2.6 et § 5.1 à § 5.4 ; § 3.2 et § 3.3 ; DA-15 (annexe A). Puis lot-c2.md et le diff 8631fdd..688ec9a,
lu ligne à ligne. C2 n'a lancé aucun run de CI (budget.md : 0), donc aucun journal n'est à recompter. Les sondes sont au
scratchpad de la session, dossier `contre-c2` (`sonde-mort.mjs`, `sonde-abs.mjs`, `sonde-apercu.mjs`, `sonde-lampe.mjs`,
`mutants.sh`). Elles ne font que lire l'état logique.

**Verdict : renvoyé.** Ce que le lot a livré est reproduit : J3-09, les points 1, 2 et 4 à 6 de J3-05, et les deux
premiers seuils de J3-06. La suite, le vérificateur et le registre tiennent. Mais le lot C2 de la décision 75 n'est pas
fini, et trois défauts majeurs restent (§ 5) :

- J3-19 (champs 36 à 38 de la trame) et l'événement 38 de la décision 73 (f) ne sont pas faits ;
- le point 3 de J3-05, tel que le cahier l'écrit, n'est pas tenu (il est renvoyé au directeur) ;
- l'essai de DA-15 (Retenue composée avec la lampe) manque, et la mutation qui inverse l'ordre survit.

## 1. Suite, vérificateur, registre

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète à 688ec9a | `nice -n 19 npm test` | 1 641 essais, 1 635 réussis, 6 échecs : exactement la dette nommée. Ce sont 349 et 350 (coupe de tronc contournée, vraie boucle), 447 (exploration clairsemée), 449 et 450 (famines du tiers lointain) et 1550 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 ; les essais d'allocation 34, 1053, 1456 et 1457 passent. 734 s sous charge ; 0 sauté, 0 à faire | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 (« vérification : 192 fichiers, syntaxe correcte ») | tenu |
| J3-111 avant ma ligne | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et C2-1 (« aucune contre-épreuve inscrite ») ; excusées 09a7fe2 (69 f) et 7ece9fa (74 a) | tenu |
| Tête poussée | `gh api repos/drake-calahan/plasmode/branches/j3` | 688ec9a08fa9… = tête locale | tenu |
| Messages de commit | `git log --format=%B 8631fdd..688ec9a` | 11 commits, titres « v2 : », chacun fini par les deux lignes demandées. Aucun autre identifiant de modèle, ni dans les messages ni dans le diff | tenu |

## 2. Essais d'abord (historique)

Ordre lu dans `git log -p 8631fdd..688ec9a` :

- 4645d4b (essais) → 6b3e9b1 (code) ;
- b2faa9d (essais) → 4088de0 (code) ;
- 0988214 (essais) → 648ae3e (code) ;
- puis 5e62903 (essai après son code), 0f4e2a6 (modele.md), 64b271d (essai refondu après le code), 2afcf86 (code) et
  688ec9a (documents).

Chaque commit d'essais ne touche que `tests/`. Les trois commits d'essais ont été rejoués à leur propre état dans la
copie jetable : `nice -n 19 node --test --test-concurrency=1 <fichiers>`.

| Commit | Constat | Verdict |
|---|---|---|
| 4645d4b (J3-05) | Les 8 essais de retenue.test.mjs échouent, ainsi que les tables refondues de commandes.test.mjs et commandes-j2.test.mjs (le code 14 manque) | tenu |
| b2faa9d (J3-06) | 0 sur 3 (`equilibreColonie` et `apercuRetenue` absents) | tenu |
| 0988214 (J3-09) | 1 sur 6. Le point 4 passait déjà (déclaré). Les points 2, 3 et 5 n'échouent que par le montage (le chargeur refuse la colonie : « poserGisement : quantité undefined »), pas sur leur substance (m3) | tenu, avec m3 |

Aucun essai n'est retiré, sauté ni renommé. Dans les cinq fichiers d'essais existants touchés, le nombre de `test(` et
les titres sont identiques avant et après. Chaque ligne retirée du diff des essais est une refonte qui cite sa forme
d'avant : les tables COMMANDES ×3, EVENEMENTS et NOMS_EVENEMENTS, le compte 38 → 39. L'extension de la liste EXCLUS de
etat.test.mjs (`organismes[].retenue`, `retenueSuivi`) cite aussi sa forme d'avant. Elle a été écrite après le code,
comme l'auteur le déclare.

## 3. Lecture du diff

- **retenue.js** (neuf) :
  - La repousse vaut (r/60)·N·(1 − N/K) à parts égales, comptée dans `apporte[k]`.
  - Le lysat (N < 1e-6, ou aucune cellule) est stérile ; `lysat` est publié une fois.
  - Le plafond `plafonnerRetenue` refait le calcul de la demande du transport, dans le même ordre : richesse,
    `jxF` sur gisement, lampe `fAbs`, borne `rs`. Le facteur plafond/demande s'applique par gisement, au prorata.
  - `finirRetenue` remet les facteurs à 1.
  - N* = K/2·(1 + √(1 − 4c/(rK))). `apercuRetenue` et `calculerApercusRetenue` lisent l'état déclaré seulement.
  - La commande `retenue` refuse un gisement qui n'est pas une colonie (« invalide », décision 13) et un cran hors de
    0, 1, 2.
- **transport.js** : `xa *= fR[gis[i]]` après la borne `rs` ; à 1 hors d'une colonie plafonnée, le tic du J2 est
  inchangé (la suite le confirme). La correction 2afcf86 retire un argument à virgule (allocation).
- **sol.js, corps.js, monde.js, creux.js** :
  - colonieK, colonieTaux et sterile : une entrée par gisement, dans `etatJ2`, restaurées et complétées pour un état
    ancien ;
  - champs d'organisme `j3` hors des états creux de version < 4 ;
  - un instantané sans eux est accepté, et le champ revient à son défaut à la restauration (`fill(c.defaut)`).
- **coeur.js** : à l'acte II, le plafond [s, p] du lieu, sauf pour un cœur provisoire. **charger.js** : `nutriments`,
  `colonie` et `plafond` validés en entiers, refus en français. Aucun fichier JSON de lieu n'est changé.
- **commandes.js et trame** : code 14, `NOTIONS_J3 = ['retenue']` (la notion figure dans les lieux du cahier), événement
  39 (a1 = numéro du lieu). Aucun fichier de `src/interface/` n'est touché : aucune lecture de l'état logique par
  l'écran.
- **Règles neuves ou données changées sans décision** : aucune. Les lectures non tranchées sont toutes portées au
  directeur par lot-c2.md § 6.3. Ce sont l'index de la Retenue par numéro du lieu (< 32), parPouls, EPUISEMENT_MAX,
  `dixPouls`, la colonie au chargeur et le plafond hors de l'acte II. Deux autres sont relevées ici (m5).

## 4. Critères et mesures rejoués

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| J3-05, points 1, 2, 4, 5 et 6, commande `retenue`, instantané | suite complète ; tests/retenue.test.mjs | 8 sur 8 | tenu |
| J3-05 point 3, au texte du cahier (« un Delta de 6 cellules ou plus » meurt avant 1 800 tics, graines 1 à 10) | `nice -n 19 node sonde-mort.mjs 1,…,10` | 6 cellules : lysat aux tics 4 248 à 4 277 (10 graines sur 10 **après** 1 800). 9 cellules : 1 675 à 1 679 (10 sur 10 avant). 13 cellules : 971 à 973. L'essai commis joue 13 cellules | **non reproduit** (D2) |
| Cause mesurée de D2 | `sonde-mort.mjs`, `sonde-abs.mjs` ; récurrence de la colonie dans `node -e` | L'extraction à 6 cellules vaut 5,35 à 5,63 P par pouls, soit ≈ 0,9 P par pouls et par cellule : absorption 0,3/s, dt 0,1, et (1 − ψ/1,5) avec ψ ≈ 0,48 dans un corps qui ne pousse nulle part. La même récurrence donne la mort au tic 4 274 à 5,35 P par pouls, et il faut ≈ 7,5 P par pouls (≈ 1,25 par cellule) pour 1 800 tics | relevé de l'auteur reproduit |
| J3-06, seuils 1 et 2 | `nice -n 19 node sonde-apercu.mjs 300` (et 1200) | Chauffe 300 : crans 0 et 1 à 0,0000 ; cran 2 à P 0,0451 en moyenne (max 0,0467) et N 0,0264 (max 0,0276). Chauffe 1 200 : cran 2 à 0,0022 et 0,0019. Seuils 0,15 et 0,30 | tenu (égal au relevé de l'auteur) |
| J3-06, seuil 3 (champ 38 à chaque pouls) | `grep cellulesP\|RE_CRAN src/` | absent (attend J3-19) | **non reproduit** (D1) |
| J3-09, points 1 à 5 et chargeur | tests/tresor-acte2.test.mjs dans la suite | 6 sur 6 | tenu |
| J3-19 et décision 73 (f) | `grep` des champs 36 à 38 et de l'événement 38 dans `src/logique/trame-format.js` | rien : non commencé (déclaré, lot-c2.md § 3) | **non reproduit** (D1) |
| DA-15 (la lampe coupe d'abord, le plafond borne le reste) | `nice -n 19 node sonde-lampe.mjs /tmp/contre-c2` | Code commis, lampe à 0,25 sur la colonie : 1,958 P par pouls sous Cueillir, 1,973 sous Récolter et sous Piller, soit min(plafond, demande éclairée). Le comportement est juste, mais aucun essai ne le garde (D3) | comportement tenu, essai absent |

## 5. Mutations

Elles sont appliquées une à une dans `/tmp/contre-c2-mut` (688ec9a), sur tests/retenue, retenue-apercu et tresor-acte2,
avec `nice -n 19 node --test --test-concurrency=1` (script `mutants.sh`).

| Mutation | Genre | Essais en échec | Verdict |
|---|---|---|---|
| M1 : racine basse de `poulsAvantLysat` prise en + | signe (à moi) | 1 (J3-06 aperçu) | prise |
| M2 : cumuls du pouls remis à 0 avant leur copie en « dernier pouls » | ordre (à moi) | 1 (J3-06 aperçu) | prise |
| M3 : cumuls du pouls jamais remis à 0 | oubli d'état (à moi) | 1 (J3-06 aperçu) | prise |
| M7 : repousse en fin de pouls au lieu de l'étape du lieu à chaque tic | ordre (à moi) | 4 (J3-05 points 1, 2 et 5 ; J3-06) | prise |
| M5 : repousse hors de `apporte` | nommée par le cahier (J3-10, mutation 1) | 3 (J3-05 points 4 et 5 ; J3-06) | prise |
| M4 : lampe ignorée dans la demande du plafond | nommée par le cahier (DA-15 : « à tester en C2, J3-05 point 4, avec une lampe posée ») | **0** ; la sonde montre l'effet : sous Cueillir et lampe 0,25, 0,500 P par pouls au lieu de 1,973 ; sous Récolter, 1,000 au lieu de 1,973 | **survit** (D3) |
| M6 : `finirRetenue` ôté (facteurs jamais remis à 1) | oubli d'état (à moi) | 0 | **survit** (m1) |

M6 n'est pas équivalente. Un facteur périmé d'une colonie de P reste en place pour le transport du S. Une cellule qui meurt
sans voisine sur la colonie y rend son S au sol, avec la richesse des détritus (`corps.js` l. 456 et 457). Ce S serait alors absorbé au facteur du P.
Aucune scène d'essai n'a ce cas.

Les dix mutations de l'auteur (lot-c2.md § 2) n'ont pas été rejouées une à une. Mes mutations M1, M2, M3 et M7 couvrent
les mêmes fonctions.

## 6. Défauts

**D1 (majeur) : le lot C2 de la décision 75 n'est pas fini.** La décision 75 range au lot C2 « colonie, Retenue, trésor,
J3-19 et champs 36 à 38, 73 f ». La décision 70 (c) dit que les champs 36 à 38 s'écrivent en une fois au lot C2, avec
les six essais de taille refondus une seule fois. Rien de J3-19 n'est fait : ni `cellulesP`, `tissus` ou `retenue` dans
la trame, ni `RE_*`, ni l'événement 38 `typeEnAttente` (champ `attenteType`), ni lecteur-trame, ni trame.md. Le seuil 3
de J3-06 attend ce travail. *Reproduction* : `grep -rn 'cellulesP\|RE_CRAN\|attenteType' src/` ne rend rien. *Attendu* :
J3-19 (points 1, 2 et 4 ; le point 3 au lot C4), 73 (f) et le seuil 3 de J3-06 faits et essayés avant la fermeture de
C2.

**D2 (majeur, au directeur) : J3-05 point 3 non tenu au texte du cahier.** Avec 6 cellules, sous Piller, la colonie
meurt aux tics 4 248 à 4 277 (graines 1 à 10), pas avant 1 800. L'essai commis joue la colonie tenue entière (13
cellules). L'auteur le déclare dans l'en-tête de l'essai et le porte au directeur ; ce n'est pas un affaiblissement
caché. Mais le critère porté n'est pas reproduit, et seul le directeur peut changer le seuil ou une donnée. Mesure
complémentaire : à 9 cellules, la mort vient aux tics 1 675 à 1 679, 10 graines sur 10 (la proposition « 9 cellules au
moins » de l'auteur tient sur les 10 graines). Le débit par cellule dépend du puits du corps : dans sceneColonie, le
corps ne pousse nulle part et ψ de P reste vers 0,48. Il faudrait ≈ 1,25 P par pouls et par cellule (ψ plus bas, un corps
qui consomme ou qui pousse) pour que 6 cellules tuent la colonie avant 1 800 tics. Le choix de la scène pèse donc autant
que la règle, et la décision du directeur devrait le dire.

**D3 (majeur) : l'essai de DA-15 manque.** Le cahier demande « À tester en C2 (J3-05, point 4, avec une lampe posée) ».
Aucun essai ne pose de lampe sur une colonie (`grep -n 'lampe\|facteurAbsorption' tests/retenue*.mjs` ne rend rien).
La mutation M4, qui calcule le plafond avant la lampe (l'ordre que DA-15 exclut), passe les 17 essais des trois
fichiers de C2. Les autres essais ne touchent aucune colonie : `sceneColonie`, `plafonnerRetenue` et `apercuRetenue` ne
sont lus que par ces trois fichiers. Le code commis est juste (§ 4, `sonde-lampe.mjs`), mais rien ne le garde.
*Attendu* : un essai du point 4 sous lampe (par exemple `regles: { appels: { facteurAbsorption } }` sur sceneColonie),
où l'extraction vaut min(plafond, demande éclairée), et qui prend M4.

**Mineurs.**

- **m1** : la mutation M6 (`finirRetenue` ôté) survit, faute d'essai à deux nutriments où une cellule de la colonie
  porte du S de détritus (§ 5).
- **m2** : docs/v2/modele.md l. 1405. La puce de `sceneColonie` est insérée au milieu de celle de `sceneDisqueNourri`. La
  suite de cette dernière (« Maille de 26 × 26 ; les 200 cellules … acte I (plafond 60) ») se lit désormais sous
  sceneColonie.
- **m3** : J3-09. Seuls le point 1 (plafond du lieu) et le chargeur portaient un comportement neuf. Les points 2, 3 et
  5 n'ont été vus en échec que par le montage, et le point 4 passait déjà (déclaré). Ce n'est pas une faute de méthode,
  mais l'expression « vus en échec » du rapport est trop large.
- **m4** : lot-c2.md § 3 décrit les 6 colonnes de `retenueSuivi` comme « N, K, demande du dernier pouls, extraction
  prévue au cran, pouls avant le lysat, cran ». Le code (retenue.js) a demande et permise du pouls en cours, demande et
  permise du dernier pouls, extraction prévue, épuisement. Le relevé du rapport est inexact.
- **m5** : deux lectures non portées au directeur.
  - **Lysat** : le reste de P (< 1e-6) reste au sol. La mutation (5) de J3-10 (« lysat dont le P disparaît au lieu
    d'aller au brûlé ») suppose un passage au brûlé, qui n'existe pas ; J3-10 (lot C3) n'aura donc rien à muter.
  - **Emplacement de l'état** : colonieK, colonieTaux et sterile sont dans `etatJ2` (tableaux JS) et non « dans le sol »
    (§ 5.2), sans effet mesuré (l'instantané et l'état creux les portent).
- **Écarts déclarés et confirmés** : 5e62903 et 64b271d après leur code ; correction de l'empreinte dans 648ae3e ;
  criteres.json laissé « a faire » ; sondes de l'auteur hors du dépôt.

## 7. Au directeur

1. D2 : trancher le point 3 de J3-05. La proposition de l'auteur est 9 cellules au moins (mesuré ici : 10 sur 10
   avant 1 800) ou la colonie entière (13). L'autre voie est une scène dont le corps consomme ou pousse (ψ plus bas), ou
   une donnée neuve. Le choix de la scène est à dire dans la décision.
2. m5 : dire si le reste d'un lysat passe au brûlé (J3-10, mutation 5), et si l'état des colonies dans `etatJ2` convient.
3. C2 reste ouvert sur D1 et D3, et reçoit une seconde contre-épreuve après correction (décision 75).
