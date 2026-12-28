# Lot R8 du J3 : Fusionner (§ 7.1)

Partie 2 du cahier (§ 3.6), critère J3-30 ; en tête, l'essai de la décision 131 (d) (la fin de l'effet de contact à la
rupture et à l'expiration du Pacte, m1 de contre-r7.md) ; le rejeu de J3-42 (4) par la vraie Fusion (décision 97 h).
Logique seulement : l'écran de la Fusion est à I4, les candidats de l'expert à A2. Travail sur `j3`, au conteneur
(4 cœurs partagés), tout calcul long sous `nice -n 19` ; tous les temps sont **sous charge**. Aucune poussée vers
`essais/**` ni `batteries/**`, aucun run de CI (budget.md, ligne R8).

État : **J3-30 passe, 5 points sur 5** (criteres.json, criteres.md). Les mutations du lot sont toutes prises, 20 sur
20, après un essai neuf contre F15 (§ 5.1) ; la mutation nommée par la partie 2 § 6.1, « contactAmi non remis à 0 par
une Morsure », est F1 : prise.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 7e9828e, la contre-épreuve de D129)

| Commit | Genre | Contenu |
|---|---|---|
| 8d2fbb7 | registre | ligne R8 de budget.md (projection écrite avant toute mesure, décision 76 i) |
| 9cddf5b | essai seul | décision 131 (d) : `tests/tribut-pacte.test.mjs`, la fin de l'effet de contact à la rupture et à l'expiration du Pacte (m1 de contre-r7.md) ; vu échouer sous la mutation E1 de contre-r7.md (`pd[id] \|= p`), passe sur le code d'avant : aucun code n'est à changer |
| 14c594b | essais d'abord | `tests/fusion.test.mjs` (neuf : J3-30 (1) à (5), J3-42 (4) par la vraie Fusion, la trame du lot ; 9 essais) ; fumée de `tools/sondes/mutations-r8.mjs` (`tests/outils-diagnostic.test.mjs`) ; refontes, chacune citant sa forme d'avant : `commandes` (raisons 26 et 27), `trame-format` et `trame-j2` (événement 47, raisons 26 et 27), `trame-rivales` (champ 39 colonne 15), `arene-acte2` (A1 (8) : l'exemple de notion `fusionner` devient `relais`, et deux lignes pour `fusionner`) |
| 8288c6a | code | `fusion.js` (neuf), `commandes.js`, `corps.js`, `regles.js`, `trame-format.js`, `trame.js`, `troc.js`, `tools/arene-acte2.mjs` ; `tools/sondes/mutations-r8.mjs` ; docs/v2/modele.md § 3.28 et tables, docs/v2/trame.md |
| f16b487 | essai après le code | `tests/fusion.test.mjs` : les cellules reçues, même cachées avant la fusion, sont révélées au joueur, contre la mutation F15 qui survivait (§ 5.1) ; vu échouer sous F15 (1 sur 10) |

Puis le commit de ce rapport et des registres (taches.md, criteres.json, criteres.md, budget.md).

### 1.2 Vus échouer avant le code

Les essais et refontes du lot copiés dans une copie jetable de 9cddf5b (`git worktree`, code d'avant), joués fichier par
fichier :

```
nice -n 19 node --test tests/<fichier>.test.mjs
```

puis, sur la copie mise à 14c594b (les essais commis, `src/logique/fusion.js` absent), tous ensemble :

```
nice -n 19 node --test --test-concurrency=2 tests/fusion.test.mjs tests/trame-format.test.mjs tests/trame-j2.test.mjs \
  tests/commandes.test.mjs tests/trame-rivales.test.mjs tests/arene-acte2.test.mjs tests/outils-diagnostic.test.mjs \
  tests/tribut-pacte.test.mjs
```

Résultat : `# tests 133`, `# pass 126`, `# fail 7` (3 min 51 s murales, processeur 6 min 11 s, sous charge). Les 7 :
`tests/fusion.test.mjs` (ne se charge pas : `fusion.js` absent) ; « A1 (8) : --fermer d'une notion » ; « refus : chaque
raison porte son code du § 3.6 » ; la fumée de mutations-r8 (script absent) ; « trame-format : codes des événements » ;
« trame-j2 : codes neufs » ; « décision 116 (d) : les colonnes Front commun du champ 39 … et les colonnes tenues par R6 ».

Avec le code (copie mise à 8288c6a), la même commande : `# tests 141`, `# pass 141`, `# fail 0` (4 min 50 s murales,
processeur 6 min 23 s, sous charge).

### 1.3 Contact ami (J3-30 (2) ; `fusion.js`, `avancerContactAmi`, `noterMorsure`)

`etatJ2.contactAmi` de chaque rivale avance à l'étape 19 (fin de chaque pouls du jeu, tic ≡ 59 mod 60, après
`finDePacte`, regles.js), à l'acte II seulement : + 1 (borné à 255) si au moins 3 cellules du joueur touchent une de ses
cellules (4 voisines, chaque cellule du joueur comptée une fois par organisme voisin) et qu'aucune Morsure n'a eu lieu
entre eux dans le pouls ; 0 sinon. « Une Morsure dans le pouls » : une Morsure posée dans le pouls (`mordre`,
commandes.js, appelle `noterMorsure` après `poserMorsure` : `etatJ2.derniereMorsure` de la rivale prend le tic, que le
joueur morde ou qu'il soit mordu) ou une épingle de Morsure tenue entre eux à la fin du pouls. Essais : avancerContactAmi
appelé aux fins de pouls (tic 60p + 59) : 1, 2, 3 ; une Morsure du joueur, levée dans le pouls, 0 ; 1 ; une Morsure de la
rivale, 0 ; 1, 2 ; une épingle tenue, 0, 0 ; levée, 1 ; deux cellules de contact, 0 ; puis 1 à 5. (2) suite : la règle
du tic n'avance contactAmi qu'au tic ≡ 59 (2 → 3 au tic 59, inchangé aux tics 0 et 60).

### 1.4 Conditions et refus (J3-30 (1) et (5) ; `conditionsFusion`, `fusionner`, `commandes.js` `fusionnerC`)

`traiter { org: 1, cible, acte: 'fusionner' }` à l'acte II, notion `fusionner` (`NOTIONS_ACTE_II`). Refus dans l'ordre
« notion fermée », « invalide » (pas le joueur), « fusion déjà faite » (27), « cible invalide » (`cibleRivale`), « pas de
contact » (23, `celluleContact` de troc.js), « fusion impossible » (26). `conditionsFusion(monde, r, sortie)` écrit les
cinq conditions dans `sortie` : Humeur ≥ +5 ; `glyphesCommuns(joueur, rivale)` ≥ `glyphesFusion` (le jeu du génome du
joueur : 3, l'Anastomose 2) ; contactAmi ≥ 5, sans Morsure entre eux depuis moins de 300 tics (`derniereMorsure`) ni
épingle de Morsure tenue ; biomasse du joueur (Σ m) ≥ celle de la rivale ; `monde.etatJ2.fusionFaite` = 0.

Essais : (1) les cinq cas, chacun une seule condition manquante (Humeur +4 ; Paroi et Rythme changés, 2 glyphes
communs ; contactAmi 4 ; Morsure 299 tics avant ; biomasse de la rivale gonflée) : `sortie` porte un seul 0, refus 26,
état inchangé (empreinte) ; le témoin passe ; l'Anastomose (Reproduction 1) accepte 2 glyphes, Reproduction 2 les
refuse ; une seconde fusion réelle, 27 ; `fusionFaite` fabriqué, 27. (1) suite : l'ordre des refus, cas à cas ; à l'acte
I l'acte n'existe pas (« invalide »). (5) Morsure du joueur puis de la rivale : refusée à 299 tics, acceptée à 300
(contactAmi fabriqué à 5) ; une épingle tenue refuse encore à 3 000 tics.

### 1.5 Effets (J3-30 (3) et (4) ; `fusionner`, `effectuer`)

- Les cellules de la rivale passent au joueur (`proprio`, `pos`, `liste`), révélées, sans changer de matière : `m`,
  `phi`, `provision`, `chantier` restent ; la part que lisent les paramètres de l'organisme (composition, capacités)
  passe à `mtEcart`, nulle quand ils sont égaux.
- Tout son trésor (ses cœurs, et le reste d'une Poussée en cours) s'ajoute au cœur du joueur qui traite (`coeurJoueur`,
  le plus proche de la cellule de contact, comme au Troc), au-delà du plafond (décision 17).
- Son cœur devient un cœur du joueur s'il en a moins de 4 (`nouveauCoeur`, provisoire 0, le prochain battement et la
  phase du cœur de départ), sinon sa cellule devient du tissu (`tissu` = 0).
- L'allèle de greffe de sa souche (`GREFFES`, la Symbiose pour le Lichen) est offert sans prix (`offrirGreffe`), après
  l'événement.
- La rivale : n = 0, `etat.mort` = true (aucun `organismeMort` : bilan.js le lit), `etatJ2.fusionnee` = true,
  contactAmi 0 ; ses épingles levées (`leverTout`), télégraphes vidés, Troc proposé et Pacte clos, lignes de merci où
  elle est cœur ou attaquante libérées ; `monde.etatJ2.fusionFaite` = 1 ; événement `fusion` { org: 1, rivale,
  cellules, tresor }.
- Ligne Échanges : la matière de la rivale par nutriment (`matiereDe`, comme bilan.js) en + au joueur, en − à la rivale.

Essais : (3) cellules au joueur, révélées, champs de matière inchangés ; trésor [S, P] du joueur = avant + celui de la
rivale (au-delà du plafond) ; 2 cœurs, le second à la cellule du cœur de la rivale, sans trésor ; Symbiose acquise, bit
gratuit, attente { greffe 3, case 0 } ; `fusion` [1, 2, 49, [30, 25]] ; joué jusqu'au tic 60 : ni `organismeMort` ni
`coeurFondu`, les 2 cœurs sur des cellules du joueur, une expression de la greffe 3, le bit gratuit consommé. (3)
suite : à 4 cœurs, la cellule du cœur de la rivale devient du tissu ; J3-42 (4) : sous Phototrophe (Métabolisme 3), la
Symbiose offerte est refusée « greffe exclue » (29) et publiée, reste acquise avec son bit gratuit, aucune attente. (4)
matière de chaque k exacte à 1e-12 (relatif) à la fusion et à chaque tic jusqu'au tic 120 ; matière du joueur =
avant (joueur + rivale) ; Échanges du joueur = matière de la rivale, somme des deux nulle ; arrondi du bilan à moins de 1
du témoin sans fusion.

### 1.6 Trame, commandes, arène, état

- Champ 23 : bit 4 (`SO_FUSIONNEE` = 16) ; la ligne d'une souche fusionnée reste écrite (sans elle, une souche sans
  cellule révélée a sa ligne à −1 et le bit ne se lirait jamais).
- Champ 39 : colonne 15 (`RL_CONTACT_AMI`) = `etatJ2.contactAmi` ; les colonnes 12 à 14 (raid, R9) restent à 0.
- Événement `fusion` 47 au champ 17 : a1 la rivale, a2 les cellules passées, a3 = min(65 535 ; round(S)) +
  65 536·min(32 767 ; round(P)) du trésor ajouté ; raisons 26 `fusionImpossible` et 27 `fusionDejaFaite`
  (trame-format.js, et « fusion impossible », « fusion déjà faite » dans `RAISONS` de commandes.js).
- Arène (décision 90 e) : `ACTES_DE_NOTION` gagne `fusionner` (`notionDeCommande` rend `fusionner` pour
  `traiter { acte: 'fusionner' }`) ; `NOTIONS_FERMABLES_AU_JOUEUR` la porte ; A1 (8) a ses deux lignes.
- État : `etatJ2.contactAmi` 0, `etatJ2.derniereMorsure` −1, `etatJ2.fusionnee` false (organisme) ;
  `monde.etatJ2.fusionFaite` 0. Valeurs neutres : `derniereMorsure` n'est écrit qu'à l'acte II, les journaux du J2 n'en
  voient rien (la suite complète, § 5.2, le confirme).
- docs/v2/modele.md § 3.28 et tables des commandes et des événements ; docs/v2/trame.md (champs 23 et 39, refus,
  événement 47).

## 2. État des critères

| Critère | État | Preuve |
|---|---|---|
| J3-30 (1) cinq cas « fusion impossible », « fusion déjà faite » | passe | tests/fusion.test.mjs, J3-30 (1) et (1) suite |
| J3-30 (2) contactAmi | passe | J3-30 (2) et (2) suite |
| J3-30 (3) effets | passe | J3-30 (3) et (3) suite |
| J3-30 (4) matière exacte, Échanges de somme nulle | passe | J3-30 (4) |
| J3-30 (5) 299 / 300 tics après une Morsure | passe | J3-30 (5) |
| J3-42 (4) par la vraie Fusion (décision 97 h) | rejoué, passe | J3-30 (3) et (3) suite ; J3-42 reste « en cours » : son rejeu par L3 (Carmin) n'est pas fait |

Seuil 5 sur 5 ; règle : une graine (le cahier) ; coût < 0,01 heure-cœur (9 essais, 5,4 s murales sous charge, `nice -n 19 node --test tests/fusion.test.mjs` sur 8288c6a ; 10 essais depuis f16b487).

## 3. Non fait

- Le « Cœur relais » comme organe (vocation 3, lot E4c) : le cœur reçu est un cœur ordinaire du joueur (§ 4.7).
- `masseTolerance` et les tolérances des glyphes de l'Anastomose : le cahier ne les chiffre pas au § 3.6 ; seul
  `glyphesFusion` (3, 2 sous l'Anastomose) est lu.
- `fusionFaite` est par monde (un lieu de l'acte II) ; sa garde sur toute la campagne de l'acte II (« une fusion par
  acte ») n'est pas portée par le bloc de campagne : au directeur (§ 6).
- La marque Alliance (fait 23) n'est pas dans marques.js ; le fantôme de la Fusion (J3-96) et l'écran sont à I4 ; les
  candidats de l'expert à A2.

## 4. Écarts (Choix du lot, non écrits dans le cahier)

1. **« Toucher »** : une cellule du joueur dont une des 4 voisines est une cellule de la rivale ; « ≥ 3 cellules » se
   compte en cellules du joueur.
2. **« Une Morsure dans le pouls »** : une Morsure posée dans le pouls, de l'un sur l'autre (`derniereMorsure` ≥ tic −
   59), ou une épingle de Morsure tenue entre eux à la fin du pouls.
3. **Garde de 300 tics** (point 5) : un compteur de pouls seul ne s'y lit pas (une Morsure le remet à 0, cinq pouls
   pleins font au moins 301 tics) ; la condition 3 exige donc aussi `tic − derniereMorsure` ≥ 300 et aucune épingle de
   Morsure tenue. Le point 5 est éprouvé sur un contactAmi fabriqué, comme le dit le cahier (« cas fabriqué »).
4. **Biomasse vivante** = Σ m des cellules vivantes (ni trésor ni φ).
5. **Ordre des refus** : notion fermée, invalide, fusion déjà faite, cible invalide, pas de contact, fusion impossible ;
   « pas de contact » (23, raison du Troc) refuse la commande sans contact, avant les conditions.
6. **Le trésor va au cœur du joueur qui traite** (`coeurJoueur`, comme au Troc), au-delà du plafond.
7. **Le cœur reçu n'est pas provisoire** (`provisoire` 0) : un cœur provisoire fondrait (`fondreCoeur`) dans le cœur de
   départ du même corps au tic suivant ; « cœur relais » est lu « un cœur de plus », sans la vocation d'organe.
8. **Les cellules reçues sont révélées au joueur.**
9. **`etatJ2.fusionnee` est un booléen** (le § 5.2 du cahier écrit Uint8) : campagne.js (`sortDe`) lit `=== true`.
10. **Champ 23 : la ligne d'une souche fusionnée reste écrite** (bit 4), contre la règle des souches sans cellule
    révélée (ligne à −1).
11. **Encodage de l'événement 47** (a1 rivale, a2 cellules, a3 trésor S + 65 536·P), le cahier n'en donne que les champs.
12. **Pouls du jeu** : contactAmi avance tous les 60 tics (l'étape 19), même pour le Lichen dont le pouls propre est de
    120 tics.
13. **La rivale fusionnée est close** : épingles, télégraphes, Troc proposé, Pacte, lignes de merci ; la greffe est
    offerte après l'événement `fusion`.
14. **Décision 131 (d)** : l'essai seul passe sur le code d'avant (la règle était déjà juste) ; son échec se voit sous la
    mutation E1 de contre-r7.md, gardée dans mutations-r8 (§ 5.1).

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Mutations (`tools/sondes/mutations-r8.mjs`, une à la fois, copie jetable)

```
git -C /home/user/plasmode-j3 worktree add --detach /home/user/r8-e1 8d2fbb7   # puis git checkout --detach 8288c6a
nice -n 19 node tools/sondes/mutations-r8.mjs /home/user/r8-e1 --json
```

20 mutations, 125 s murales sous charge ; 19 prises au premier passage. **F15** (« les cellules reçues ne sont pas
révélées au joueur ») survivait : sur la scène de J3-30, toutes les cellules du Lichen sont déjà révélées au joueur.
Essai neuf f16b487 (les cellules loin du contact cachées avant la fusion) ; F15 rejouée (`--seules=F15`, la copie avec
l'essai neuf) : prise, 1 échec sur 10. **20 sur 20 prises.**

| Mutations | Prises par |
|---|---|
| F1 « contactAmi non remis à 0 par une Morsure » (nommée par la partie 2 § 6.1), F2 (2 cellules suffisent), F3 (épingle tenue ignorée) | J3-30 (2) |
| F4 (la Morsure de la rivale non notée) | J3-30 (2), (5) |
| F5 (Humeur +4), F6 (glyphesFusion ignoré), F7 (biomasse en cellules) | J3-30 (1) |
| F8 (garde à 299 tics) | J3-30 (1), (5) |
| F9 (fusionFaite non notée) | J3-30 (1), (3) |
| F10 (trésor plafonné), F14 (organismeMort publié) | J3-30 (3) |
| F11 (cœur toujours du tissu) | J3-30 (3), (4) |
| F12 (greffe non offerte) | J3-30 (3), (3) suite |
| F13 (Échanges non tenus) | J3-30 (4) |
| F15 (cellules non révélées) | J3-30 (3) suite, f16b487 |
| T1 (bit 4), T2 (colonne 15 à 0), T3 (a3 sans P) | trame (lot R8) |
| A1 (arène : `fusionner` lu sous `traiter`) | A1 (8) |
| E1 (`pacteDe` jamais remis à 0, contact.js ; mutation E1 de contre-r7.md, décision 131 d) | J3-29 (4) suite (9cddf5b) |

`node tools/sondes/mutations-r8.mjs . --verifier --json` : 20 lignes, chaque motif trouvé une fois, chaque texte muté
compile. Les 25 scripts `tools/sondes/mutations-*.mjs` gardent chacun chaque motif une fois (`--verifier --json`, aucune
ligne hors `motifs` 1 et `compile` true, sur 8288c6a).

### 5.2 Suites

| Mesure | Valeur (sous charge) | Commande |
|---|---|---|
| Essais du lot sans le code (14c594b, copie jetable) | 133 essais, 7 échecs, 3 min 51 s (processeur 6 min 11 s) | § 1.2 |
| Essais du lot avec le code (8288c6a, copie jetable) | 141 sur 141, 4 min 50 s (processeur 6 min 23 s) | la même |
| fusion.test.mjs seul (8288c6a) | 9 essais, 5,4 s murales | `nice -n 19 node --test tests/fusion.test.mjs` |
| Mutations | 20, 125 s murales ; une mutation à la fois, au plus deux fichiers d'essais ; F15 rejouée seule | § 5.1 |
| Suite complète avant les commits (code et essais non commis, sans f16b487) | 2 270 essais, 2 264 passent, 6 échouent ; 32 min 43 s murales, processeur non mesuré | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` |
| Suite complète (f16b487, registres non commis) | 2 271 essais, 2 265 passent, 6 échouent ; 27 min 8 s murales, processeur 53 min 5 s | `nice -n 19 npm test -- --test-concurrency=2` |
| Les six de la dette rejoués seuls | 6 essais, 6 échecs, 49 s | ci-dessous |

Les six échecs des deux suites complètes sont ceux de la dette : « une coupe de tronc est contournée s'il existe une
boucle », « la coupe d'une vraie boucle est contournée », « l'exploration sans cible reste clairsemée », les deux
« famine, à +180 s, le tiers lointain » (graines 1 à 5 et 1 à 20), « trésor : à deux nutriments … base de non-régression
prise à 05807ab ». Rejoués seuls, ils échouent encore, 6 sur 6 :

```
nice -n 19 node --test --test-concurrency=2 --test-name-pattern="coupe de tronc est contournée|vraie boucle est contournée|exploration sans cible reste clairsemée|tiers lointain survit au plus|base de non-régression prise à 05807ab" tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs
```

Aucun échec d'allocation de R2 dans ces deux passages. Aucun autre échec : les refontes et les empreintes du J2 tiennent
avec `contactAmi`, `derniereMorsure`, `fusionnee` et `fusionFaite`.

## 6. Au directeur

1. **Les Choix du § 4**, en particulier 3 (le garde de 300 tics en plus du compteur), 5 (« pas de contact » avant les
   conditions), 7 (le cœur reçu non provisoire, sans la vocation Cœur relais) et 9 (booléen au lieu d'Uint8).
2. **« Une fusion par acte »** : `fusionFaite` vit dans le monde d'un lieu ; s'il faut la garder d'un lieu de l'acte II
   à l'autre, le bloc de campagne doit la porter (décision à prendre, avec son essai).
3. **J3-42** reste « en cours » : R8 a rejoué le point 4 par la vraie Fusion (J3-30 (3) suite) ; le rejeu par L3
   (Carmin) reste à faire (décision 97 h).

## 7. Suite complète, vérificateur, registres

- `nice -n 19 npm run verifier` : code 0 (« vérification : 226 fichiers, syntaxe correcte »), 6,5 s.
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : `"ok":true`, 114 critères (passe 21, à faire 59, en
  cours 33, échoue 1).
- `node tools/verif-j3.mjs --criteres-md` : criteres.md réécrit (lignes J3-30 et J3-42).
- `node tools/verif-j3.mjs --taches` : `"ok": true`, aucune violation ; attentes : P0-2 et R8-1 (« aucune contre-épreuve
  inscrite »).
- Registres : taches.md (R8-1), criteres.json et criteres.md (J3-30 passe ; J3-42, le point 4 rejoué, reste en cours),
  budget.md (heures mesurées de la ligne R8).
