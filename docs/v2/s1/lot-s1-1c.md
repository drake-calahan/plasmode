# Lot S1-1c du sprint S1 : refus nommés, ruptures, faim et budget du pouls

Cahier du sprint S1 (`docs/v2/s1/SPEC.md`), § 4.3, paire C, § 2.15, § 2.16 et § 2.17 ; décisions 151 (i), 152 et 153 (d)
(§ 0.34 et suivants du cahier du J3). Base : `j3` = 7ce1f57. Tout le travail est sur `j3`, essais d'abord (vus échouer),
puis code. Toutes les mesures sont prises **sous charge** : 4 cœurs partagés, `nice -n 19`. Aucune mesure de coût, aucun run
de CI.

**En bref.**

| Point | Verdict | Valeur |
|---|---|---|
| Poussée à vide refusée au joueur (§ 2.15, 151 i) | **fait** aux quatre lieux de l'acte I | 5 S ; 51 Poussées du Scripté, 0 refusée (15 S au moins) |
| Aucun refus muet (153 d, part de la logique) | **fait** | chaque raison a un code, au champ 17 dès la trame de son tic ; l'écran est à S1-1d |
| Événement `rupture` (§ 2.16) | **fait, avec un trou à trancher** | 340 des 347 `delie` du joueur ont leur `rupture` ; les 7 autres n'ont pas de mort |
| Faim annoncée (champ 48) | **fait** | k sur 3 et tic de la marche, au tic où le cœur marche |
| Budget du pouls (champ 49) | **fait** | P stocké égal à la grandeur de l'objectif sur 7 200 tics de Carmin |
| S1-12 (acte I et Dédale) | **tenu** | J2-38 et J3-68 10/10 par lieu ; J1-01, J1-02, J2-39 passent |
| Parties d'avant | **inchangées** | sans `tresorMinJoueur`, mêmes empreintes que 7ce1f57 (six lieux, graines 1 à 3) |
| S1-13 | **tenu** | ordre, matière, aucune allocation neuve |

En clair : l'écran a maintenant de quoi dire où, pourquoi et combien. **Rien n'est encore visible du joueur** : l'affichage
est au lot S1-1d. Une décision est demandée : à Premier contact, Azur coupe souvent un morceau du joueur sans rien tuer, et
cette coupure n'a pas de cause dans la table (§ 6, 1).

## 1. Fait

### 1.1 Les règles et la trame

- **Poussée (§ 2.15).** Donnée de lieu `tresorMinJoueur` (entier de 1 à 40, absente : 1). 5 S à Éveil, au Détour, à Premier
  contact et à La lampe. Sous le seuil : `'trésor vide'` (17), état intact, après les quatre autres raisons. Les rivales et
  le raid de Carmin gardent 1 S. L'expert ne propose plus une Poussée que la règle refuse.
- **Refus (153 d).** Morsure sans jeton (2), cran sous verrou (6), sort d'Azur sans merci (14) et Poussée à vide (17)
  étaient ou sont publiés. Un essai interdit toute raison sans code.
- **`rupture` (§ 2.16), code 61** : organisme, cellule, cause (1 atrophie, 2 coupe du joueur, 3 coupe étrangère, 4
  prélèvement, 5 Morsure, 6 mort d'un cœur ; 0 pour une mort que la table ne nomme pas). Elle part au tic de la mort ;
  `delie` ne change pas et suit sous 10 tics. Code : `src/logique/rupture.js`.
- **Champ 48 « Échéances »** : seule la faim est écrite en T1 (genre 4), une ligne par cœur affamé du joueur.
- **Champ 49 « Budget du pouls »** : revenu, entretien et surplus de S, P stocké, P pourri au pouls, P en Citerne, pouls à
  trésor plein. Écrit au tic ≡ 59 (mod 60). Code : `src/logique/budget.js`.
- La trame fait 78·N + 18 080 octets (+ 224). `docs/v2/trame.md`, `docs/v2/modele.md`, `docs/v2/j3/recalages.md` et
  `docs/v2/j3/livraisons-acte1.json` suivent.

### 1.2 Fichiers

Neufs : `src/logique/rupture.js`, `src/logique/budget.js` ; essais `refus-s1`, `rupture-s1`, `pouls-s1` ; sondes
`ruptures-s1c`, `poussees-s1c`, `empreintes-s1c`, `mutations-s1c`, chacune avec sa fumée dans `tests/sondes-s1.test.mjs`.
Touchés dans `src/logique/` : `poussee`, `commandes`, `contact`, `coupe`, `croissance`, `observateur`, `corps`, `monde`,
`regles`, `trame`, `trame-format`, `lieux/charger`, `lieux/objectifs-acte2` et les quatre lieux ; ailleurs :
`src/interface/lecteur-trame.js`, `src/jeu/automates/expert.js`, `tools/moteurs/lieux-s1.js`, `tools/fantome-local.mjs`.

### 1.3 Commits (sur `j3`, après 7ce1f57)

| Commits | Genre | Contenu |
|---|---|---|
| ca4f6bf, c3cfcb3, 0bf21a0 → 1bff535 | essais → code | refus nommés, `tresorMinJoueur` |
| 4b46347, 5c59a90 → 716b11f, c5ff029 | essais → code, essais refondus | événement `rupture` |
| 8b0ac7a | correction | première rupture tardive : désoptimisation prise par `tic.test.mjs` |
| 232d661, ea1ce9c, 34f8bf2 | sondes | ruptures, Poussées, séparations sans mort, empreintes |
| 9b17516, d31aff0 → 2be7d57 | essais → code | champs 48 et 49 |
| 57ff33b, 499e6dc | docs, sonde | `modele.md`, ordre des organismes, mutations |
| 113ea86, 6c236a9 | essais refondus | taille de la trame ; budget dans la scène de tous les champs |
| b5bcf2a | correction | essai à blanc et rangement du budget (§ 3.1) |
| 0a2b53e, 38f5bcd | essais | trois mutations qui survivaient |
| 56c21a4 et le suivant de 34f8bf2 | relevés | S1-12, S1-11, ruptures, Poussées, empreintes, relivraison |

## 2. Les critères portés

Relevés : `docs/v2/s1/releves/s1c-*.jsonl`. Toutes les valeurs sont prises sous charge.

### Poussées sous le seuil (§ 6.2) : aucune

| Commande (`nice -n 19 node …`) | Valeur |
|---|---|
| `tools/sondes/poussees-s1c.mjs --journaux` | 23 journaux gelés, 7 Poussées du joueur, **0 entre 1 et 5 S** |
| `tools/sondes/poussees-s1c.mjs --scriptes --graines 1-10` | 51 Poussées (Le détour 43, La lampe 8), **0 refusée**, 15 S au moins |

### Ruptures en jeu

`tools/sondes/ruptures-s1c.mjs --graines 1-10` (Scripté)

| Lieu | `rupture` | Causes | `delie` | Avec leur `rupture` | Sans elle | `rupture` sans `delie` |
|---|---|---|---|---|---|---|
| Éveil | 2 | 2 atrophies | 2 | 2 | 0 | 0 |
| Le détour | 268 | 259 atrophies, 9 prélèvements | 248 | 248 | 0 | 16 |
| Premier contact | 43 | 39 atrophies, 3 coupes d'Azur, 1 Morsure | 48 | 41 | **7** | 2 |
| La lampe | 55 | 55 atrophies | 49 | 49 | 0 | 6 |

Les 7 sans `rupture` sont à Premier contact, une par partie (graines 2, 3, 4, 5, 7, 8 et 9) : voir § 6, 1.

### Budget du pouls et faim

`node --test tests/pouls-s1.test.mjs` : 7 sur 7. Le P stocké est comparé, bit à bit, à chacune des fins de pouls d'une
partie de 7 200 tics de Carmin (Scripté, graine 1). La faim annonce le tic où le cœur marche, aux pouls de 60 et de 120 tics.

### S1-12 : tenu

| Critère | Commande (`nice -n 19 node …`) | Valeur |
|---|---|---|
| J1-01, J1-02 | `tools/arene.mjs --critere 1` puis `2`, `--graines 1-10` | passent ; J1-01 gagné au tic 1 242 en moyenne |
| J2-38, Éveil | `tools/sondes/j238-eveil.mjs 1 10` | 10/10 |
| J2-38, trois lieux | `tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10` | 10/10 chacun : Le détour 6 290 ; Premier contact 2 580 à 3 720 ; La lampe 4 410 à 4 990 |
| J2-39, trois lieux | `… --critere J2-39 --lieu <lieu> --variante inerte --graines 1-10` | 0 victoire sur 10 chacun |
| J3-68, Le dédale | `tools/verif-dedale.mjs --variante complet --graines 1-10` | 10/10 |
| S1-11 rejoué | `tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs naif,ecran,inerte --json` | naïf 10/10, écran 10/10, inerte 0/10 : les valeurs de S1-1b |

### Parties inchangées

`tools/sondes/empreintes-s1c.mjs <copie de 7ce1f57>`, puis `… <copie de j3> --sans tresorMinJoueur` : les deux relevés sont
identiques (`cmp`), 18 parties sur les six lieux, empreinte tous les 600 tics. Avec la donnée, seule l'empreinte change dans
J2-38, puisque la donnée fait partie de l'état du lieu ; les tics de victoire et les scores sont ceux d'avant.

### S1-13 : tenu

`node --test tests/ordre.test.mjs tests/alloc-s1.test.mjs tests/tic.test.mjs tests/perf-j2.test.mjs` : ordre normal, inversé et
décalé ; 0 octet hors événements sur Éveil et Carmin ; aucune désoptimisation après le 1 000e tic.

### Mutations

`nice -n 19 node tools/sondes/mutations-s1c.mjs <copie jetable>` : **26 sur 26 prises** (P1 à P5, R1 à R9, F1 à F4, C1 à C8), dont
les deux que le § 4.3 nomme pour la paire C (P1 et C1). R3, R6 et R7 survivaient au premier passage : trois essais ajoutés.

### Captures

Aucune : la paire C ne change rien à l'écran.

## 3. Essais

### 3.1 Vus en échec

| Commit | Fichier | Échec vu |
|---|---|---|
| ca4f6bf, c3cfcb3 | `refus-s1` | 4 sur 7, puis l'expert |
| 4b46347 | `rupture-s1` | 12 sur 14 |
| 9b17516 | `pouls-s1` | 7 sur 7 |
| d31aff0 | `alloc-s1` | Carmin : 26 appels sur 1 000 allouent 16 octets |
| (essais en place) → 8b0ac7a | `tic` | 3 : deux désoptimisations (tics 2 700 et 5 200), 45 912 octets pour 44 884 |
| (essais en place) → b5bcf2a | `perf-j2` | désoptimisation vers le tic 5 000 ; 105 552 octets pour 48 436 |
| 0a2b53e, 38f5bcd | `rupture-s1` | sous les mutations R6, R7 et R3, qui survivaient |

Les deux échecs de `perf-j2` avaient chacun leur cause. L'essai à blanc des ruptures rangeait la cause à la mauvaise case, si
bien que la mort d'un cœur n'y était jamais parcourue. Et le tableau du budget, fait par la fonction commune `nombres()`, changeait
le rangement d'autres tableaux.

0a2b53e annonce dans son titre que R3 est prise : c'est faux, elle survivait encore ; 38f5bcd la prend.

### 3.2 Refondus, forme d'avant citée dans l'essai

`autodigestion-acte2`, `lecteur-trame`, `lecteur-trame-acte2`, `partie`, `perf-j2`, `trame`, `trame-acte2-i2`, `trame-format`,
`trame-j2`, `trame-s1`, `ui-u1`, `victoires-v1` (taille de la trame, champs 48 et 49, code 61) ; `etat` (le budget est un champ
qui change) ; `tenir-s1` (le relevé d'avant Tenir se rejoue sans `tresorMinJoueur`). Aucun essai sauté ni retiré.

### 3.3 Suite complète et vérificateur

Sous charge, au commit ed80aff (tout le lot, sauf ce rapport) :

- `nice -n 19 npm test` : 2 776 essais, 2 770 passent, **6 échouent**, 1 524 s. Ce sont les six de la dette (589, 590, 721, 723,
  724 et 2546 : coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain,
  « trésor : à deux nutriments »). Aucun intermittent.
- `npm run verifier` : code 0.
- Une première suite, à b5bcf2a, avait un septième échec : 754 (`etat`, le budget parmi les champs exclus), refondu à 6c236a9.

## 4. Écarts

1. **Où part `rupture`.** Le § 2.16 la place dans `enterrer`. Elle est publiée à la fin de l'étape des morts, et à la fin du
   tic pour les contacts, les coupes d'une rivale et le prélèvement : une mort seule ne dit pas si le corps se sépare. Le tic
   est le même.
2. **Appariement.** « Le `delie` du même pouls » n'est pas exact au prélèvement : `rupture` part à 3 599 et `delie` à 3 609, au
   pouls suivant. L'écran doit apparier **sous 10 tics**.
3. **Une `rupture` par cellule morte**, même si elle détache deux morceaux. Une rupture sans `delie` existe aussi : le morceau
   meurt ou se recolle avant la recomposition (24 sur 368).
4. **Cause 0**, ajoutée : lampe, Phage, branche rendue. Sans elle, ces morts se diraient « atrophie ».
5. **Champ 48** : le § 2.11 l'écrit à l'étape des objectifs, aux tics ≡ 0 (mod 10) ; il l'est à chaque trame. Les champs 48 et
   49 sont rangés après le 50, déjà livré.
6. **Champ 49** : l'entretien est négatif, comme au bilan ; le trésor plein est celui du premier cœur ; la colonne 7 est
   réservée. L'objectif de Carmin lit la même grandeur un tic plus tard (tic ≡ 0) : l'essai les compare sur le même état.
7. **Le budget est hors de l'empreinte** : aucune règle ne le lit, et les journaux d'avant gardent la leur. Il est dans
   l'instantané.
8. Le § 3.1 donne 14 colonnes au champ 50 ; il en a 17 depuis S1-1a. Je n'ai pas corrigé le cahier.

## 5. Non fait

- Tout l'écran : refus en mots, croix de rupture, « affamé (k sur 3) », budget au bandeau. S1-02, S1-03 et S1-06 se jugent
  là, au lot S1-1d.
- `tresorMinJoueur` au Dédale et à Carmin : ils attendent leurs données S1 (T2 et T3).
- Les neuf autres genres d'échéance : T2.

## 6. Au directeur

1. **Une séparation sans mort.** À Premier contact, 7 parties sur 10 ont un `delie` sans `rupture`. Dans 6 d'entre elles, la
   sonde date la cause : une cellule d'Azur naît au coin d'un pas en diagonale et ferme le passage ; 32 à 94 cellules du
   joueur se délient, et aucune ne meurt (`ruptures-s1c.mjs --lieux contact --graines 1-10 --fermetures`). `delie` part donc sans `rupture` : S1-03 (« chaque coup subi a sa
   cause ») ne peut pas être tenu là. Proposition : une cause 7, « passage fermé par une rivale », qui porte la cellule d'Azur.
   **Mon avis : l'ajouter avant S1-1d.**
2. **Les morts de cause 0.** Aucune rupture de cause 0 dans les 40 parties. Proposition : causes 8 (lampe), 9 (Phage) et 10
   (branche rendue) quand l'écran devra les dire, au plus tard avec Carmin.
3. **Le seuil de 5 S n'a refusé personne** : ni les Scriptés ni les journaux ne poussent si bas. Il protège un geste de
   joueur neuf que mes automates ne font pas. Mon avis : le garder, et le juger avec S1-14.
4. **Le Détour rompt 27 fois par partie** en moyenne, presque toujours par atrophie. Une croix par rupture remplirait l'écran :
   S1-1d devra n'en montrer que les plus grosses, ou les regrouper.

## 7. Limites

- Dix graines par lieu, trois pour les empreintes ; des automates seulement, aucun joueur humain.
- La graine 9 de Premier contact a une séparation sans `rupture` que la sonde des fermetures ne date pas : une autre mort
  tombe au même tic (978).
- Les coupes du joueur (cause 2) et la mort d'un cœur (cause 6) ne sont vues que dans les essais, pas dans ces parties.
- Aucune mesure de temps par passe (décision 147) ; relivraison au conteneur seulement, sans run de CI.
