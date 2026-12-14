# Lot R7 du J3 : le Tribut et le Pacte (§ 7.1, rang 19)

Partie 2 du cahier (§ 3.4 et § 3.5), critère J3-29 ; décision 104 (e) (J3-21 (5) rejoué sous un Pacte signé par Traiter)
et ce que la décision 110 envoie à R7 (m4 : sous Pacte, la réserve du jeton de la garde du gué tombe) ; n1 de la seconde
contre-épreuve de R6 (contre-r6-b.md). Logique seulement : l'écran du Tribut et du Pacte est à I4, les candidats de
l'expert à A2. Travail sur `j3`, au conteneur (4 cœurs partagés), tout calcul long sous `nice -n 19` ; tous les temps
sont **sous charge**. Aucune poussée vers `essais/**` ni `batteries/**`, aucun run de CI (budget.md, ligne R7).

État : **J3-29 passe, 5 points sur 5** (criteres.json, criteres.md). 104 (e) et 110 m4 faites, essais d'abord. Les
mutations du lot sont toutes prises, 34 sur 34 (§ 5.1).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 666ec4f, la seconde contre-épreuve de R6)

| Commit | Genre | Contenu |
|---|---|---|
| 4711ead | registre | ligne R7 de budget.md (projection écrite avant toute mesure, décision 76 i) |
| e84cf88 | essais d'abord | `tests/tribut-pacte.test.mjs` (neuf : J3-29 (1) à (5), 12 essais, et la trame du lot) ; `tests/lichen.test.mjs` (104 e, 110 m4 ; `garde()` gagne `pacte: 'signe'`) ; n1 : `tests/troc.test.mjs` (cas F) et `tests/troc-propose.test.mjs` (cas E) ; fumée de `tools/sondes/mutations-r7.mjs` (`tests/outils-diagnostic.test.mjs`) ; refontes, chacune citant sa forme d'avant : `commandes` (raison 28), `trame-format` et `trame-j2` (événements 44 à 46, raison 28, causes 7 et 8), `trame-rivales` (champ 39 colonne 1), `arene-acte2` (A1 (8)) |
| 76f4c05 | code | `troc.js`, `commandes.js`, `coupe.js`, `regles.js`, `contact.js`, `traiter.js`, `rivales/rivale.js`, `rivales/lichen.js`, `corps.js`, `trame-format.js`, `trame.js`, `tools/arene-acte2.mjs` ; `tools/sondes/mutations-r7.mjs` ; docs/v2/modele.md § 3.27 et tables, docs/v2/trame.md |
| 16747c4 | essai après le code | `tests/traiter.test.mjs` : sous Pacte, aucune merci entre le joueur et la rivale, contre la mutation C2 qui survivait (§ 5.1) ; vu échouer sous C2 (1 sur 13) |
| 81970e0 | outil | `mutations-r7.mjs` : C2 joue aussi `tests/traiter.test.mjs` |

Puis le commit de ce rapport et des registres (taches.md, criteres.json, criteres.md, budget.md).

### 1.2 Vus échouer avant le code (e84cf88)

Le code mis de côté (`git diff -- src tools` copié, `git checkout -- src tools`, `mutations-r7.mjs` ôté), les essais du
lot et les refontes joués :

```
nice -n 19 node --test --test-concurrency=2 tests/tribut-pacte.test.mjs tests/lichen.test.mjs tests/troc.test.mjs \
  tests/troc-propose.test.mjs tests/commandes.test.mjs tests/trame-format.test.mjs tests/trame-j2.test.mjs \
  tests/trame-rivales.test.mjs tests/arene-acte2.test.mjs tests/outils-diagnostic.test.mjs
```

Résultat : `# tests 171`, `# pass 151`, `# fail 20` (2 min 47 s, sous charge). Les 20 : les 12 de tribut-pacte ; dans
lichen.test.mjs, « J3-21 (5) sous un Pacte signé par Traiter (décision 104 e) » et « J3-21 (gué, décision 110 m4) » ; la
fumée de mutations-r7 (script absent) ; les refontes « refus : chaque raison porte son code du § 3.6 », « trame-format :
codes des événements », « trame-j2 : codes neufs », « décision 116 (d) : les colonnes Front commun du champ 39 », « A1
(8) : --fermer d'une notion ».

Les deux essais n1 (cas E et F) **passent sans le code** : ils éprouvent une règle du lot R6 déjà juste (« y changé »
quand y a monté), dans le sens que les essais de R6 ne voyaient pas. Leur échec se voit sous les mutations X6 et X8 de
contre-r6-b.md, reprises dans mutations-r7 (§ 5.1) : chacune fait échouer son essai.

Avec le code (76f4c05), les mêmes fichiers plus `front-commun` et `rivale` : `# tests 213`, `# pass 213`, `# fail 0`
(3 min 20 s, sous charge).

### 1.3 Le Tribut (J3-29 (1) et (5) ; `troc.js`, `tribut` ; `commandes.js`, `tributer`)

`traiter { org: 1, cible, acte: 'tribut', k1, x }` à l'acte II, notion `tribut`. Invalide si l'auteur n'est pas le joueur,
si k1 ∉ [0, K) ou x ∉ {20, 40, 80} ; cible par `cibleRivale` (comme le Troc). Refus dans l'ordre « pas de contact » (23),
« trésor insuffisant » (32, trésor_k1 du cœur qui traite, `coeurPlusProche` de la cellule de contact, < x), « Troc
refusé » (22, le trésor de k1 du cœur principal de la rivale + x dépasserait son plafond). Accepté : v_k1 lu chez la
rivale avant le don, x passe de cœur à cœur (rien par mt), `etatJ2.echange[k1]` −x chez le joueur, +x chez la rivale ;
Humeur + min(floor(v·x/20) ; 3 − donsRonde), donsRonde augmenté d'autant ; événement `tribut`, puis l'Humeur (cause 7).

Essais : (1) une grille de v (0, 1, 2) × x (20, 40, 80), gain et refus sur débordement, état inchangé au refus ; (1)
suite : plafond partagé avec le Troc (un Troc puis un Tribut dans la même ronde), au-delà le don se fait sans Humeur, la
ronde neuve (tic ≡ 1 799) rouvre le plafond ; (1) suite : « trésor insuffisant » (32), l'ordre des refus, aucune
condition d'Humeur, notion fermée, invalide, cible invalide ; (5) deux Tributs (P 20, S 40) : matière de chaque k exacte
à 1e-12 en relatif, Échanges [−40, −20] et de somme nulle, `m`, `mtEcart` et `phi` inchangés, arrondi du bilan égal à
une partie sans Tribut à moins de 1 près.

### 1.4 Le Pacte (J3-29 (2) ; `troc.js`, `pacte`, `finDePacte` ; `commandes.js`, `pactiser`)

`traiter { org: 1, cible, acte: 'pacte' }` à l'acte II, notion `pacte`. Refus dans l'ordre « pas de contact » (23),
« pacte en cours » (28), « Humeur insuffisante » (24, Humeur < +5). Signé : `etatJ2.pacte.fin` = tic + 9 000 ; les
épingles de Morsure de la rivale sur le joueur levées ; événement `pacte`. Sous Pacte tant que fin > tic (`sousPacte`,
rivales/lichen.js, déjà lu par la garde du gué depuis R3). `finDePacte` (fin du pouls, acte II, regles.js) remet fin à
−1 quand fin ≤ tic. Essais : à +4 refusé, état inchangé ; à +5 accepté ; sous Pacte exactement 9 000 tics (joués jusqu'au
tic 9 061) ; champ 39 colonne 1 à 9 000 au tic 4 500 ; fin à −1 après la fin du pouls ; « pacte en cours » (28) et
l'ordre des refus.

### 1.5 Sous Pacte (J3-29 (3) ; `rivales/rivale.js`, `contact.js`, `traiter.js`)

- `calculerCandidats` : `const pacte = sousPacte(monde, o)` ; aucun candidat Morsure ni coupe sur le joueur ; aucun
  Appel d'un gisement que le joueur tient (`tient(monde, f, 1)`, toute cellule du joueur sur le gisement : « un gisement
  où le joueur a une cellule », § 3.5). Essai : un monde à deux gisements, Carmin (organisme 3) sous Pacte signé par la
  commande ; les candidats sur le joueur sont ôtés, les autres restent.
- Échéances : un télégraphe de Morsure ou de coupe de la rivale sur le joueur, venu à échéance sous Pacte, est refusé
  « pacte en cours » ; la coupe du gué tombe (une ligne neuve `if (sousPacte(monde, o)) continue;`). Essai : Azur
  (souche 2) ; signé, le Pacte lève ses Morsures sur le joueur ; ses télégraphes sont refusés à l'échéance ; témoins sans
  Pacte.
- `contact.js` saute la paire (`etrangere` : `pacteDe` et `unPacte` remplis par `remplirSouches`) ; `traiter.js` ne
  compte pas la merci de la paire. Essai « contact forcé » (§ 4, Choix) : le Lichen à lumière 1, trésor du joueur
  épinglé à [50 S, 60,5 P] avant chaque tic, `etatJ2.morsure` = 1 des deux côtés, jusqu'à 1 800 tics de contact ; somme des pertes de contact de la paire 0 ; le
  témoin sans Pacte perd (> 0). Merci : 16747c4 (§ 1.1).

### 1.6 La rupture (J3-29 (4) ; `rompreSiPacte`)

Après `poserMorsure` dans `mordre` (commandes.js) et après l'Humeur d'une coupe étrangère du joueur (coupe.js) :
`rompreSiPacte(monde, o, r)` n'agit que pour o = 1 et r sous Pacte : fin à −1, `pacteRompu.fin` = tic + 9 000
(`FRONT_COMMUN.dureePacteRompu`), événement `pacteRompu`, Humeur −6 (cause 8). Essais : Morsure à (47, 15) : Humeur −6,
`pacteRompu` publié, seuil du Front commun abaissé de 0,10 à chaque fin de pouls jusqu'à tR + 9 000 puis rendu
(vérifié jusqu'à tR + 9 121) ; coupe {48, 12 → 48, 18} : ordre [humeur coupe, pacteRompu, humeur pacteRompu], Humeur −3
puis −6 ; témoins sans Pacte : ni l'une ni l'autre ne publie `pacteRompu`.

### 1.7 Décision 104 (e) et 110 m4 (`rivales/lichen.js`, `tests/lichen.test.mjs`)

104 (e) (cahier, l. 1411) : « R7 pose le Pacte dans etatJ2.pacte.fin et rejoue J3-21 (5) sous un Pacte signé par
Traiter. » `garde({ pacte: 'signe' })` signe le Pacte par `executeurs.traiter` au tic 0 (notions coupe et pacte) et
vérifie l'événement (fin 9 000) ; l'essai neuf joue les graines 1 à 10, 10 pouls : aucune coupe du gué ; une coupe
télégraphiée au tic 2, avant un Pacte signé au tic 3, tombe ; témoin : la coupe a lieu au tic 62 sans Pacte.
L'essai J3-21 (5) d'avant, qui posait `pacte.fin` à la main, est gardé tel quel.

110 m4 (cahier, l. 1463) : « sous Pacte, la garde du gué est éteinte, donc la réserve du jeton aussi. C'est fait à R7,
avec 104 (e). » `reserveDuGue` ajoute `!sousPacte(monde, org.id)` (forme d'avant citée en commentaire). Essai : sous
Pacte, un seul jeton libre suffit aux Appels du Lichen ; `reserveDuGue` rend 0.

### 1.8 Trame, commandes, arène

- Champ 23, bit 5 (`SO_PACTE` = 32) : la rivale sous Pacte avec le joueur (partie 2 § 5.4).
- Champ 39, colonne 1 : `etatJ2.pacte.fin` (−1 sans Pacte ; 0 avant R7).
- Événements `tribut` 44 (a1 rivale, a2 k1 + 16·x, a3 gain d'Humeur), `pacte` 45 (a1 rivale, a2 fin), `pacteRompu` 46
  (a1 rivale) ; raison 28 `pacteEnCours` ; causes d'Humeur 7 (tribut) et 8 (pacteRompu).
- `NOTIONS_ACTE_II` gagne `tribut` et `pacte` ; `RAISONS` de commandes.js gagne « pacte en cours » : 28.
- Arène (décision 90 e) : `notionDeCommande` rend `tribut` ou `pacte` pour `traiter { acte }` de ces deux actes
  (`ACTES_DE_NOTION`) ; `NOTIONS_FERMABLES_AU_JOUEUR` les porte ; A1 (8) a ses deux lignes (tests/arene-acte2.test.mjs).
- `etatJ2.pacte` = { fin: −1 } dans `etatOrganismeJ2` : valeur neutre, l'empreinte des journaux du J2 ne la voit pas
  (la suite complète, § 6, le confirme).

## 2. État des critères

| Critère | État | Preuve |
|---|---|---|
| J3-29 (1) Tribut | passe | tests/tribut-pacte.test.mjs, trois essais (1) |
| J3-29 (2) Pacte +4 / +5, 9 000 tics | passe | J3-29 (2) et (2) suite |
| J3-29 (3) sous Pacte | passe | J3-29 (3), deux (3) suite ; tests/traiter.test.mjs (merci) |
| J3-29 (4) rupture | passe | J3-29 (4) et (4) suite |
| J3-29 (5) matière exacte | passe | J3-29 (5) |

Seuil 5 sur 5 ; règle : une graine (le cahier) ; coût < 0,01 heure-cœur (12 essais, 17 s sous charge).

## 3. Non fait

- J3-38 (a) « pendant un Tribut » (tests/rivales-matiere.test.mjs, graines 1 à 10) : hors de la commande du lot (J3-29),
  et R6 n'y a pas mis le Troc. J3-29 (5) éprouve la matière exacte du Tribut sur une graine. Proposé au directeur (§ 6).
- L'écran (I4), les candidats de l'expert (A2), J3-33 (le Symbiote et le Tribut, R10).
- Les points ouverts de R6 (contre-r6.md m1, satisfaction en S) restent au directeur, inchangés.

## 4. Écarts (Choix du lot, non écrits dans le cahier)

1. **Ordre des refus.** Tribut : pas de contact, trésor insuffisant, Troc refusé. Pacte : pas de contact, pacte en
   cours, Humeur insuffisante. Le cahier nomme les conditions sans ordre.
2. **Aucune condition d'Humeur au Tribut** : le § 3.4 n'en nomme pas (le Troc en a une : Humeur ≥ 0).
3. **« pacte en cours » (28)**, la raison de la partie 2 § 5.5, sert à deux refus : un second Pacte avec une rivale déjà
   sous Pacte, et un télégraphe de Morsure ou de coupe de la rivale sur le joueur venu à échéance sous Pacte.
4. **Signé, le Pacte lève les Morsures de la rivale sur le joueur** (comme Épargner, traiter.js). Le § 3.5 retire les
   candidats ; une épingle déjà posée mordrait encore sinon.
5. **La coupe du gué tombe sans rien publier** quand le Lichen est sous Pacte à l'échéance (ni refus ni coupe).
6. **La rupture s'ajoute à l'effet propre de l'acte** : une coupe du joueur fait −3 (coupe) puis −6 (rupture).
7. **Causes d'Humeur 7 (tribut) et 8 (pacteRompu)** ; **encodages** des événements 44 à 46 (le cahier ne donne que
   leurs champs) ; a2 du Tribut se lit comme celui du Troc, k2 = 0.
8. **Champ 39 colonne 1** : la fin brute (`etatJ2.pacte.fin`), −1 sans Pacte, comme la colonne 2 (Pacte rompu).
9. **Fin remise à −1 à la fin du pouls** où elle expire (`finDePacte`) ; « sous Pacte » se lit fin > tic, entre deux.
10. **Toute la paire est sautée**, merci comprise (traiter.js) : le § 3.5 nomme « contact.js saute la paire » ; la merci
    se calcule dans l'étape des contacts, sur la même paire.
11. **« Contact forcé »** (J3-29 (3)) : le cahier ne le définit pas. Lu ainsi : sceneLichen à lumière 1, trésor du
    joueur épinglé à [50 S, 60,5 P] avant chaque tic, `etatJ2.morsure` = 1 des deux côtés (toute cellule au contact
    mord), partie jouée jusqu'à 1 800 tics où `celluleContact` (troc.js) trouve une cellule du joueur 4-voisine du
    Lichen ; « pertes de contact de la paire » : la somme de `etatJ2.contact` (cédé, reçu, au sol, brûlé, cellules
    mortes) des deux.
12. **Préemption** : l'Appel est retiré sur tout gisement où le joueur a une cellule (`tient(monde, f, 1)`), le texte
    du § 3.5, même quand la rivale y est aussi.
13. **Les épingles de Morsure du joueur posées avant le Pacte ne le rompent pas** : seule une Morsure posée (ou une
    coupe faite) sous Pacte le rompt.
14. **n1 fait en tête de R7** : contre-r6-b.md le propose (« n1 : deux essais "y a monté" (Troc et accepter), vus
    échouer sous X6 et X8, en tête de R7 ») ; aucune décision ne l'a encore tranché.
15. **`tribut` et `pacte` sont des notions** de `monde.notions` (comme `troc`) ; le tableau lieu × notions de la partie
    4 en fait une aide (Tribut) et une notion (Pacte) à Mer de sel.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Mutations (`tools/sondes/mutations-r7.mjs`, une à la fois, copie jetable)

```
git worktree add --detach /home/user/r7-mutations 76f4c05
nice -n 19 node tools/sondes/mutations-r7.mjs /home/user/r7-mutations --json
```

34 mutations, 549 s sous charge ; 33 prises au premier passage. **C2** (« la merci de la paire sous Pacte évaluée »,
traiter.js) survivait : sous Pacte, `cK` vaut 0 pour la paire et la pression de la merci devient infinie, mais aucun
essai de tribut-pacte ne pressait un cœur. Essai neuf 16747c4 (tests/traiter.test.mjs) ; C2 rejouée sur 81970e0
(`--seules=C2`) : prise, 1 échec sur 25. **34 sur 34 prises.**

| Mutations | Prises par |
|---|---|
| B1 à B8 (Tribut : plafond ôté, v lu après le don, débordement, trésor insuffisant, Échanges, donsRonde, Humeur ≥ 0 exigée, ordre) | J3-29 (1), (1) suite, (5) |
| K1 à K11 (Pacte : +4, 8 999 tics, pacte en cours, fin non remise, Morsures gardées, rupture par Morsure et par coupe, −5, Pacte rompu, pacteRompu, Pacte qui court) | J3-29 (2), (3) suite, (4), (4) suite, trame |
| N1 à N6 (candidats, préemption, télégraphes, coupe du gué) | J3-29 (3), (3) suite ; J3-21 (5) sous Pacte signé |
| G1 (110 m4) | J3-21 (gué, décision 110 m4) |
| C1 (contact), C2 (merci) | J3-29 (3) suite ; tests/traiter.test.mjs |
| T1 à T3 (trame) | trame (lot R7) ; décision 116 (d) |
| A1 (arène) | A1 (8) |
| X6, X8 (n1) | J3-28 (3) suite cas E ; J3-27 (4) suite cas F |

La mutation nommée par la partie 2 § 6.1 pour R7, « plafond de +3 ôté », est B1 : prise (2 échecs).

`node tools/sondes/mutations-r7.mjs . --verifier --json` : 34 lignes, chaque motif trouvé une fois, chaque texte muté se
lit. Les 23 scripts `tools/sondes/mutations-*.mjs` gardent chacun chaque motif une fois (`--verifier --json`, aucune
ligne hors 1, sur 81970e0), après trois reprises du code neuf qui en dupliquait ou en ôtait (T6, T8, T10 de r6 dans le
Tribut ; A1 de r6 dans l'arène ; une ligne de r3 à l'échéance du gué).

### 5.2 Suites

| Mesure | Valeur (sous charge) | Commande |
|---|---|---|
| Essais du lot sans le code (e84cf88, code mis de côté) | 171 essais, 20 échecs, 2 min 47 s (processeur 5 min 07 s) | § 1.2 |
| Essais du lot avec le code (76f4c05) | 213 sur 213, 3 min 20 s (processeur 7 min 22 s) | la même, plus `tests/front-commun.test.mjs tests/rivale.test.mjs` |
| tribut-pacte seul | 12 essais, 17 s (la somme des durées des essais) | `nice -n 19 node --test tests/tribut-pacte.test.mjs` |
| Mutations | 34, 549 s murales ; une mutation à la fois, au plus deux fichiers d'essais | § 5.1 |
| Suite complète (81970e0 et registres non commis) | 2 246 essais, 2 240 passent, 6 échouent ; 26 min 25 s murales, processeur 59 min 15 s | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` |

Les six échecs de la suite complète sont ceux de la dette : « une coupe de tronc est contournée s'il existe une boucle »,
« la coupe d'une vraie boucle est contournée », « l'exploration sans cible reste clairsemée », les deux « famine, à
+180 s, le tiers lointain » (graines 1 à 5 et 1 à 20), « trésor : à deux nutriments … base de non-régression prise à
05807ab ». Rejoués seuls, ils échouent encore, 6 sur 6 :

```
nice -n 19 node --test --test-concurrency=2 --test-name-pattern="coupe de tronc est contournée|vraie boucle est contournée|exploration sans cible reste clairsemée|tiers lointain survit au plus|base de non-régression prise à 05807ab" tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs
```

Aucun échec d'allocation de R2 dans ce passage. Aucun autre échec : les refontes et les empreintes du J2 tiennent avec
`etatJ2.pacte`.

## 6. Au directeur

1. **Les Choix du § 4**, en particulier 3 (la raison 28 sert aussi aux échéances des rivales), 4 (les Morsures levées
   à la signature), 10 (la merci de la paire sautée), 11 (la lecture de « contact forcé ») et 14 (n1 fait sans
   décision).
2. **J3-38 (a), le Tribut et le Troc** : aucun lot n'a encore mis le Troc ni le Tribut dans tests/rivales-matiere.test.mjs
   (graines 1 à 10). Proposition : R9 les y met en les rejouant, sur la scène de J3-29 (5) aux graines 1 à 10.
3. **Préemption** (§ 4.12) : sous Pacte, l'Appel est ôté même sur un gisement partagé. La lecture « le joueur a une
   cellule » vient du § 3.5 ; elle peut priver la rivale d'un gisement qu'elle tenait avant le joueur.

## 7. Suite complète, vérificateur, registres

- `nice -n 19 npm run verifier` : code 0 (« vérification : 224 fichiers, syntaxe correcte »), 8 s.
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : `"ok":true`, 114 critères (passe 20, à faire 60, en
  cours 33, échoue 1).
- `node tools/verif-j3.mjs --criteres-md` : criteres.md réécrit (la ligne J3-29).
- `node tools/verif-j3.mjs --taches` : `ok: false`, une seule violation, « essais avant le code », L2-5, f68eda0, qui
  n'est pas du lot et était déjà là avant R7 (lot-r6.md § 7 et § 8.5, contre-r6-b.md § 4) ; aucune violation de R7 (la
  ligne R7-1 va de 4711ead à 81970e0).
- Registres : taches.md (R7-1), criteres.json et criteres.md (J3-29 passe), budget.md (heures mesurées de la ligne R7).
