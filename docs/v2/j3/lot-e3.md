# Lot E3 du J3 : bloc de campagne de l'acte II en version 2, greffes au champ 23, fusionFaite portée, vouer et la notion de la carte

Tâche E3-1, agent du lot E3. Cahier du J3 : décision 97 (d) (§ 0.17), 106 (c) (§ 0.19), 119 (h) et 120 (f), (g)
(§ 0.23), 136 et 137 (§ 0.27) ; partie 5 § 7 (ligne E3 : « faits 18 à 23, ambitions, pioches toutes les 6 marques »,
critères J3-43, J3-57 (a), J3-59 (a)). Sur `j3`, après la contre-épreuve de R9b (`ecfb1e2`). Premier commit du lot :
`1ee73b4` (budget, projection écrite avant toute mesure). Aucune poussée vers `essais/**` ni `batteries/**`, aucun run
de CI. Toutes les durées sont prises **sous charge** (conteneur, 4 cœurs partagés, `nice -n 19`).

En bref : **le lot est arrêté à mi-chemin, proprement** (consigne : « Si c'est trop grand, arrête-toi proprement en
disant où »).

- **Fait** : les trois points que la décision 137 nomme pour E3, plus 120 (f).
  - Le bloc de campagne de l'acte II passe en version 2 (97 d, + 7 octets). Un bloc de version 1 (72 octets) se relit
    encore, par la logique comme par la page.
  - Les greffes sont portées en 2 × 4 bits au champ 23 (106 c).
  - `fusionFaite` est portée d'un lieu de l'acte II au suivant et entre dans le bloc (136).
  - `vouer` refuse une carte dont la notion est fermée (120 f).
  - 13 mutations sur 13 sont prises (§ 5.2).
- **Non fait** (§ 4) : ce que la partie 5 § 7 range aussi sous E3.
  - Les pioches de l'acte II (J3-43), avec Passer (120 g).
  - Les faits 18 à 23 (J3-59 a).
  - Les ambitions (J3-57 a).
  - Les dos d'allèles (106 g, renvoyés à E3 par 119 h).

  Ces travaux touchent la pause de partie et les automates, et demandent des Choix non écrits (§ 6). Je m'arrête avant
  d'écrire le premier essai de J3-43.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`)

| Commit | Genre | Objet |
|---|---|---|
| 1ee73b4 | registre | ligne E3 de budget.md (projection écrite avant toute mesure, décision 76 i) |
| 990f280 | essais | 97 (d) : aller-retour du bloc v2 ; bloc v1 relu ; 136 : fusionFaite portée ; 106 (c) : champ 23 ; J3-63 (7) refondu (taille de la version 1 citée) ; vus en échec, 5 sur 16 |
| 1cb1fd5 | essai | « décision 97 (d) » corrigé : la campagne du rang 4 créée par creerCampagne (une copie `{ ...c }` perdait ses lieux, propriété non énumérable) ; toujours 5 échecs sur 16 sans le code |
| fcc838c | essai | la page relit un bloc de l'acte II de version 1 (tests/page-acte2.test.mjs) ; vu en échec avec campagne.js de la version 2 seul (relevé corrigé au lot E3b, n1 de contre-e3.md) |
| 10889f0 | code | campagne.js (version 2, version 1 relue), page.js, partie.js (fusionFaite), trame-format.js (SO_GREFFES), trame.js (champ 23), vue-ecran.js (greffesPortees) ; trame.md, modele.md |
| a158b60 | essai | 120 (f) : vouer une carte dont la notion est fermée, refus « notion fermée » (tests/organes.test.mjs) ; vu en échec |
| 2084b30 | code | 120 (f) : vouerSite reçoit notionOuverte (vouer.js, commandes.js) |
| d36fbe3 | essai | fumée de tools/sondes/mutations-e3.mjs ; vue en échec (script absent) |
| 9ac71ba | outil | tools/sondes/mutations-e3.mjs (B1 à B6, P1, P2, G1, G2, S1, N1, N2) |
| a97749a | code | 120 (f) : « notion fermée » vient après « invalide » (carte absente du site) ; J3-96 (a) de fantome-acte2 échouait à 2084b30 (§ 1.6) |

Après eux viennent le commit de ce rapport et des registres (taches.md E3-1, budget.md E3 mesuré).

### 1.2 Vus échouer avant le code

- **990f280** (`node --test tests/glyphes.test.mjs tests/campagne-acte2.test.mjs`, au commit des essais seul) :
  `# pass 11`, `# fail 5`. Les essais en échec :
  - J3-63 (7), refondu (`expected: 72`, la taille de la version 1 non exportée) ;
  - « E3, décision 97 (d) : le bloc de l'acte II en version 2 fait l'aller-retour… » (`expected: 79`, `actual: 72`) ;
  - « E3, décision 97 (d) : un bloc de la version 1 (72 octets, avant E3) se relit… » (`actual: 72`) ;
  - « E3, décision 136 : fusionFaite passe… » (`expected: 0`) ;
  - « E3, décision 106 (c) : champ 23… » (`expected: 12`, SO_GREFFES absent).

  Après la correction 1cb1fd5, le code mis de côté (`git stash -- src`), le résultat reste `# pass 11`, `# fail 5`.
- **fcc838c** (`node --test tests/page-acte2.test.mjs`) : `not ok 7 - E3, décision 97 (d) : creerSeance({ bloc }) relit
  un bloc de l'acte II de la version 1…`, `error: 'campagne : rang 8 dans le bloc (0 à 4)'`. Relevé corrigé au lot E3b
  (n1 de contre-e3.md) : cet échec est vu avec le campagne.js de la version 2 seul (celui de 10889f0, sans page.js) ;
  à fcc838c tel quel, l'essai passe (7 sur 7), car le bloc de la séance fait déjà 72 octets à la version 1.
- **a158b60** (`node --test --test-name-pattern='120 \(f\)' tests/organes.test.mjs`) : `not ok 1`. Le refus attendu
  `[['vouer', 'notion fermée', 1]]` donne `[]` : le vœu est accepté.
- **d36fbe3** : `Error: Cannot find module '…/tools/sondes/mutations-e3.mjs'`, `# fail 1`.

### 1.3 Décision 97 (d) : le bloc de campagne de l'acte II en version 2

La disposition est écrite en tête du bloc (campagne.js) :

| Octets | Champ |
|---|---|
| 0–57 | bloc du J2 (inchangé) |
| 58–71 | acte II, version 1 (octet 58 : version, maintenant 2) |
| 72–75 | `acquis`, Uint32 (bits d'allèles 3·l + (a − 1) ; greffes aux bits 24 à 30, comme `acquisDuPorte`) |
| 76 | cases de greffe, 2 × 4 bits : case 0 aux bits 0–3, case 1 aux bits 4–7 (0 vide, 1 à 7) |
| 77 | `greffeOfferte`, bits 0–6 (greffes 1 à 7) ; bit 7 à 0 |
| 78 | attente de greffe : bits 0–3 son numéro (0 : aucune), bit 4 sa case ; **bit 7 : fusionFaite** (Choix, § 7) ; bits 5–6 à 0 |

- **Une greffe en attente** écrit −1, −1 aux octets 15–16 du J2 (la forme « aucune carte d'allèle »). Un bloc où une
  greffe et une carte d'allèle attendent toutes les deux est refusé (RangeError).
- **Les valeurs hors domaine sont refusées** (RangeError) : une case au-delà de 7, le bit 7 de greffeOfferte, les bits
  5–6 de l'octet d'attente, une version autre que 1 ou 2, un bloc de version 2 de moins de 79 octets.
- **Un bloc de version 1** (72 octets, écrit avant E3) se relit comme avant E3 :
  - l'acquis se dérive du génome et de l'attente (`acquisDuPorte`), au-delà de l'acte I seulement ;
  - les cases de greffe sont à 0, aucune greffe offerte ;
  - fusionFaite vaut 0.

  L'essai le vérifie sur un bloc écrit par le code de `ecfb1e2` (fixture hexadécimale dans tests/campagne-acte2.test.mjs,
  acquis attendu 2 113 729).
- **La page** (`creerSeance({ bloc })`, page.js) reconnaît un bloc de l'acte II à sa taille : 79 octets (version 2) ou
  72 (version 1).
- **La refonte de J3-63 (7)** cite sa forme d'avant en commentaire :
  `assert.equal(TAILLE_BLOC_CAMPAGNE_II, TAILLE_BLOC_CAMPAGNE + 14, …)`. Elle affirme maintenant V1 = J2 + 14, puis
  version 2 = V1 + 7.

### 1.4 Décision 106 (c) : les greffes au champ 23

`SO_ALLELES` (champ 23) garde ses bits 0 à 11 (allèles). La case 0 de greffe prend les bits 12–15, la case 1 les bits
16–19 ; `SO_GREFFES = 12` est exporté par trame-format.js. L'écran les relit par `greffesPortees(vue, org)`
(vue-ecran.js), qui rend `[case 0, case 1]`, ou null hors des lignes. La ligne du champ 23 est mise à jour dans
docs/v2/trame.md et docs/v2/modele.md. Aucune colonne neuve : la largeur et le nombre de lignes du champ 23 ne changent
pas (Choix, § 7).

### 1.5 Décision 136 : fusionFaite portée

- **porteePartie** (acte II) rend `fusionFaite: 0 | 1`, lu sur `monde.etatJ2.fusionFaite`.
- **appliquerPorte** remet `monde.etatJ2.fusionFaite = 1` au lieu suivant de l'acte II.
- **Le bloc** le porte au bit 7 de l'octet 78.

Essai « E3, décision 136 » : Carmin sans fusion (0), puis une fusion faite à Mer de sel. Elle passe aux rangs 6 à 9,
par l'état porté comme par le bloc écrit puis relu.

### 1.6 Décision 120 (f) : vouer et la notion de la carte

`vouerSite(monde, org, s, carte, ouverte)` refuse « notion fermée » (code 1) quand la notion de la carte est fermée.
`commandes.vouer` lui passe `notionOuverte`, et vouer.js n'importe pas commandes.js.

Le contrôle vient **après** « site pas mûr » **et après** « invalide » (carte absente du site) : il ne juge qu'une carte
présente au site (Choix de l'ordre, § 6 point 3). L'ordre s'est fixé en deux temps, sans toucher aucun essai.

1. **Un premier essai de code**, jamais commis, plaçait la vérification en tête de `commandes.vouer`. Il faisait échouer
   deux essais de tests/refus-acte2.test.mjs, qui vouent la Citerne, fermée, sur un germe et attendent « site pas mûr »
   (commande sur trois fichiers d'essais, § 5.1 : `# pass 25`, `# fail 2`) :
   - `J3-95 (31) : vouer un germe dans une partie — « site pas mûr »…` ;
   - `J3-95 (décision 106 d) : refus 29 à 32, a3 = organisme…`.

   Il a été défait (`git checkout src/logique/commandes.js`).
2. **2084b30** plaçait la vérification après « site pas mûr », mais avant la carte absente. `npm test` a alors montré
   `not ok 675 - J3-96 (a) : le fantôme de vouer, fermer et ouvrir écrit le champ 45 ; effet et refus prévu égaux à
   l'exécution au tic suivant`. Rejoué seul (`node --test --test-name-pattern="J3-96 \(a\)"
   tests/fantome-acte2.test.mjs`), il donne `{"type":"vouer","site":1,"carte":"citerne"} au tic 120 : le refus de
   l'exécution`, `expected: 5`, `actual: 1`. L'essai voue la Citerne, absente d'un site mûr qui n'offre que le
   Sphincter, et attend « invalide ».
3. **a97749a** passe la vérification après la carte absente. Après ce commit, `node --test` donne :
   - tests/fantome-acte2.test.mjs : 7 réussis, 0 en échec ;
   - tests/organes.test.mjs : 13 réussis, 0 en échec ;
   - tests/refus-acte2.test.mjs : 4 réussis, 0 en échec, dont `ok 1 - J3-95 (31)` et `ok 4 - J3-95 (décision 106 d)`.

   N1 et N2 restent prises (`mutations-e3.mjs <copie> --seules=N1,N2` à a97749a : 1 échec sur 1 chacune).

## 2. État des critères

| Critère | Avant E3 | Après E3 |
|---|---|---|
| 97 (d), bloc v2 | bloc de 72 octets, acquis dérivé, cases et greffes offertes perdues entre deux lieux par le bloc | bloc de 79 octets, aller-retour exact ; version 1 relue (logique et page) |
| 106 (c) | greffes absentes de la trame | champ 23, bits 12–19 ; greffesPortees |
| 136 | fusionFaite remise à 0 à chaque lieu | portée de lieu en lieu et dans le bloc |
| 120 (f) | vouer ne vérifiait que la notion `vouer` | refus « notion fermée » pour la carte fermée |
| J3-43 | — | non fait (§ 4) |
| J3-57 (a), J3-59 (a) | — | non faits (§ 4) |

## 3. Ce que j'ai lu pour J3-43, avant de m'arrêter

Voici, pour le lot qui reprendra J3-43, ce que le code fait aujourd'hui.

- **Ouverture.** `src/logique/lieux/regle.js:188` ouvre la pioche à `lieuGagne` quand `monde.etatJ2.lieu.pioche ===
  true`. `src/logique/evolution/pioche.js:37` sort de même si le lieu n'a pas `pioche`. À l'acte II,
  `src/logique/lieux/dedale.json:34` porte `"pioche": true`.
- **Automates.** `src/interface/automates/politique-dedale.js:286` ne joue la pioche que si `vue.pioche[PI_ETAT] ===
  PI_OUVERTE` (`{ type: 'pioche', carte: 0 }`). Une pioche passable ouverte au milieu du lieu est l'état `PI_PASSABLE`,
  3, de trame-format.js. Cet automate ne la jouerait pas.
- **Compteur.** `marquesDepuisPioche` a son octet (67) dans le bloc de l'acte II (campagne.js, l. 224 et 260) mais aucun
  écrivain dans la logique : `grep -n "marquesDepuisPioche" -r src/` ne le trouve que dans campagne.js et dans
  grandeurs-affichees.js.

## 4. Non fait

- **J3-43, pioches de l'acte II** (partie 3 § 2.5), avec **120 (g) Passer** :
  - le compte `marquesDepuisPioche`, la pioche due à 6 marques et ouverte en fin de pouls ;
  - le report tant qu'une expression attend ;
  - la pioche passable (sauf la première) et l'événement `piochePassee` ;
  - 4 ou 5 cartes (perte ≥ 0,4) ; la 4e carte, la greffe d'une souche touchée ;
  - le tirage sans remise ;
  - le compte qui passe de lieu en lieu (mutation nommée E3 du § 7).

  La raison de l'arrêt : ce travail change la pause des parties de l'acte II au milieu d'un lieu (avancerPartie rend 0
  tant qu'une pioche est ouverte). Les automates de l'acte II (politique-dedale, § 3) ne jouent pas une pioche
  passable. Il demande aussi trois Choix que le cahier n'écrit pas (§ 6 point 4) et une mesure du Scripté du Dédale sur
  les graines 1 à 10 avant et après. Je n'ai écrit aucun essai de J3-43, pour ne laisser sur `j3` ni essai en échec ni
  demi-code.
- **J3-59 (a), faits 18 à 23** (partie 3 § 2.6 ; marques.js, `FAITS` de 18 à 24) : non fait. Il dépend du compte de
  J3-43, puisque chaque marque compte pour la pioche.
- **J3-57 (a), ambitions** (partie 3 § 2.7 ; ambitions.js neuf, commande `ambition`, champ 42) : non fait. Une commande
  neuve demande aussi son entrée dans NOTION_DE_COMMANDE et un cas dans A1 (8) (décision 90 e).
- **106 (g), versos des dos d'allèles** (renvoyés à E3 par 119 h) : non fait.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Essais ciblés

| Commande | Résultat |
|---|---|
| `node --test tests/glyphes.test.mjs tests/campagne-acte2.test.mjs` (au commit des essais, sans le code) | 11 réussis, 5 en échec |
| la même, à a97749a | 16 réussis, 0 en échec |
| `node --test tests/page-acte2.test.mjs` (à fcc838c avec le campagne.js de 10889f0 seul, sans page.js ; relevé corrigé au lot E3b, n1 de contre-e3.md : à fcc838c tel quel, 7 réussis) | 6 réussis, 1 en échec |
| la même, à a97749a | 7 réussis, 0 en échec |
| `node --test --test-name-pattern='120 \(f\)' tests/organes.test.mjs` (à a158b60) | 0 réussi, 1 en échec |
| `node --test tests/organes.test.mjs tests/refus-acte2.test.mjs tests/organes-e4b.test.mjs` (premier essai de code, non commis, § 1.6) | 25 réussis, 2 en échec |
| `node --test tests/organes.test.mjs tests/refus-acte2.test.mjs tests/organes-e4b.test.mjs tests/automate-ecran-sites.test.mjs tests/gestes-acte2.test.mjs` (à 2084b30) | 49 réussis, 0 en échec |
| `node --test tests/fantome-acte2.test.mjs`, `tests/organes.test.mjs`, `tests/refus-acte2.test.mjs`, un par un (à a97749a) | 7, 13 et 4 réussis, 0 en échec |

### 5.2 Mutations : `nice -n 19 node tools/sondes/mutations-e3.mjs /home/user/copie-e3`

La sonde tourne sur une copie jetable (`git worktree add --detach /home/user/copie-e3 HEAD`, à 9ac71ba ; N1 et N2 rejouées à a97749a, § 1.6). Durée : 44 s
murales, sous charge. Code de sortie 0. **13 mutations sur 13 sont prises.**

| Id | Mutation | Échecs | Essai qui la prend |
|---|---|---|---|
| B1 | la version écrite reste 1 | 2 sur 3 | 97 (d) aller-retour ; 97 (d) version 1 |
| B2 | cases de greffe échangées à l'écriture | 1 sur 3 | 97 (d) aller-retour |
| B3 | fusionFaite non écrite | 2 sur 3 | 97 (d) aller-retour ; 136 |
| B4 | case d'une greffe en attente non écrite | 1 sur 3 | 97 (d) aller-retour |
| B5 | acquis d'un bloc v1 non dérivé | 1 sur 3 | 97 (d) version 1 |
| B6 | bits réservés 5–6 acceptés | 1 sur 3 | 97 (d) aller-retour |
| P1 | fusionFaite portée non appliquée | 1 sur 3 | 136 |
| P2 | porteePartie rend fusionFaite 0 | 1 sur 3 | 136 |
| G1 | champ 23 : cases échangées | 1 sur 1 | 106 (c) |
| G2 | greffesPortees lit la case 1 aux bits de la case 0 | 1 sur 1 | 106 (c) |
| S1 | la page lit un bloc v1 comme un bloc du J2 | 1 sur 1 | 97 (d), page |
| N1 | vouerSite ne vérifie pas la notion | 1 sur 1 | 120 (f) |
| N2 | notionOuverte non passée | 1 sur 1 | 120 (f) |

`node tools/sondes/mutations-e3.mjs . --verifier` : chaque motif est trouvé une fois, code 0. La fumée de
tests/outils-diagnostic.test.mjs le vérifie aussi.

### 5.3 Suites

| Commande | Code | Résultat |
|---|---|---|
| `nice -n 19 npm test`, premier passage (lancé à 9ac71ba ; a97749a commis pendant le passage) | 2084b30 pour vouer.js, au moment où fantome-acte2 a tourné | 2 330 essais, 2 323 réussis, 7 en échec : les six de la dette nommée, et `not ok 675 - J3-96 (a) : le fantôme de vouer…` (§ 1.6) ; 2 195 s murales, sous charge |
| `nice -n 19 npm test`, second passage | a97749a | **2 330 essais, 2 324 réussis, 6 en échec**, les six de la dette nommée et eux seuls (453, 454 coupes de tronc ; 573 exploration clairsemée ; 575, 576 famines du tiers lointain ; 2163 « trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2 ; 1 187 s murales, sous charge |
| `nice -n 19 npm run verifier` | a97749a | code 0 : « 227 fichiers, syntaxe correcte » ; 17 s au premier passage |
| `node tools/verif-j3.mjs --taches` | ligne E3-1 écrite | `"ok": true`, `"violations": []` ; attente « E3-1 : aucune contre-épreuve inscrite » |

## 6. Au directeur

1. **Arrêt du lot.** E3 est rendu sur les trois points de la décision 137 et sur 120 (f). Restent J3-43 (avec 120 g),
   J3-59 (a), J3-57 (a) et 106 (g). **Proposition** : un lot E3b, qui fait d'abord J3-43 seul, puis J3-59 (a), puis
   J3-57 (a), avec les Choix du point 4 tranchés avant.
2. **fusionFaite au bit 7 de l'octet d'attente** (et non dans un 8e octet) : 97 (d) fixe 7 octets, et 136 y ajoute
   fusionFaite sans en ajouter un. À confirmer.
3. **120 (f), le code du refus** : la décision écrit « refus 29 ». Or le code 29 est « greffe exclue » (RAISONS de
   commandes.js, l. 44). J'ai rendu « notion fermée » (1), le refus de toute notion fermée, et je l'ai placé après
   « site pas mûr » et « invalide » (carte absente du site), pour garder tels quels J3-95 (31), 106 (d) et J3-96 (a)
   (§ 1.6). À confirmer ou corriger : un code neuf
   demanderait un errata de trame.
4. **Choix à trancher avant J3-43** :
   - (a) où vit le compte (une clé neuve de `monde.etatJ2`, hors de `org.etatJ2.evolution`, pour ne pas changer les
     empreintes des journaux du J2, J2-45) ;
   - (b) si une pioche due au changement de lieu est gardée (« 6 » soustrait à l'ouverture) ou perdue ;
   - (c) si `lieu.pioche` ouvre encore une pioche à la victoire d'un lieu de l'acte II, ou seulement quand elle est due ;
   - (d) ce que font les automates de l'acte II devant une pioche passable (`PI_PASSABLE`). Je propose qu'ils la
     prennent, carte 0, comme une pioche ouverte. La mesure à faire est le Scripté du Dédale, graines 1 à 10, avant et
     après.

## 7. Écarts (Choix du lot, non écrits dans le cahier)

1. fusionFaite au bit 7 de l'octet 78 (§ 6 point 2).
2. Les greffes dans les bits 12–19 de la colonne SO_ALLELES du champ 23, sans colonne neuve. 106 (c) dit « 2 × 4 bits au
   champ 23 » sans nommer la colonne.
3. 120 (f) : le refus « notion fermée » (1) et non 29, après « site pas mûr » et « invalide » (§ 6 point 3, § 1.6).
4. Un bloc de version 2 refuse une greffe et une carte d'allèle en attente ensemble, ainsi que toute valeur hors domaine
   (§ 1.3). Un bloc de version 1 n'est pas réécrit ; il sera écrit en version 2 à la prochaine sauvegarde.
5. 1cb1fd5 corrige un essai déjà commis (sa campagne de test), avant le code. L'essai échouait toujours sans le code :
   5 échecs sur 16, vérifiés le code mis de côté.

## 8. Suites et registres

- Suites : § 5.3. Seuls les six essais de la dette nommée échouent à a97749a.
- taches.md : ligne E3-1 (verdict « au directeur »).
- budget.md : ligne E3 mesurée (aucun run, aucune poussée vers `essais/**` ni `batteries/**`, 0 heure-cœur au
  plafond). Le travail local tient en deux suites complètes (2 195 s et 1 187 s murales), la sonde de mutations (44 s),
  des essais ciblés, le tout sous `nice -n 19`.
- Contre-épreuve à faire, par un autre agent : rejouer les essais vus échouer (§ 1.2) et
  `tools/sondes/mutations-e3.mjs` sur une copie jetable, puis lire le diff.
