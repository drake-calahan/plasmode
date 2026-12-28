# Lot corps (0a, 0b, R et E sur j2) — rapport du correcteur

Lots portés : § 7.2 à § 7.5 du cahier du jalon 2, lus avec les décisions 52 à 62 (§ 0.10). Branche j2, travail à la suite
de la contre-épreuve (5c685a6, docs/v2/j2/contre-corps.md). Les rapports des lots eux-mêmes restent lot-0a.md,
lot-0b.md, lot-r.md et lot-e.md ; ce document ne porte que les corrections faites après la contre-épreuve du lot corps.

## Corrections après contre-épreuve

Contre-épreuve : docs/v2/j2/contre-corps.md (5c685a6, j2 jugée à 8eefa77), renvoyée avec 13 défauts. Deux correcteurs se
sont suivis : le premier a été arrêté par le redémarrage de la machine après ses commits (49273f0 à babbf76) ; le second a
repris à babbf76, sans refaire ce qui était fait, et a fini le reste (452a48c à 1f1f88e). **Toutes les mesures sont sous
charge** (machine de 4 cœurs partagée, `nice -n 19`, charge relevée à `/proc/loadavg`) ; aucun temps n'a valeur de verdict.

Règle suivie pour chaque défaut : la reproduction rejouée ; s'il est réel, l'essai écrit d'abord, vu en échec et commis
seul, puis la correction ; sinon la raison, avec le cahier cité.

### Tableau

| Défaut | Gravité | Verdict | Commits |
|---|---|---|---|
| 1. npm test hors de la dette | bloquant | en partie : 10 échecs hors dette → 9, dont 8 au directeur et 1 nouveau, nommé (J2-43 b, défaut 13) | voir les autres lignes |
| 2. J2-01 c, J2-02 a | majeur | non corrigé : décision 55, la grille est au directeur | aucun |
| 3. J2-01 d vide | majeur | corrigé (l'essai exerce la veine au contact ; rouge pour la cause de J2-01 c) | 38a7701 |
| 4. décision 60 intermittente | majeur | en partie : noyaux corrigé (essai déterministe neuf) ; la signature sous charge persiste, cause non établie | 94fba3e, 30339d6 |
| 5. tresor-croissance | majeur | corrigé : une cause, critère rejoué (décision 53) | 21b546d |
| 6. restes J2-05, J2-13, J2-15 | majeur | corrigés (trois essais) | b9db29a, 7beb067, babbf76 |
| 7. fait 9, conflit de nom | majeur | corrigé (nom déclaré, sans alias) ; à confirmer par le directeur | 49273f0 |
| 8. ligne Éclaireuse | majeur | non corrigé : le branchement existe, la prémisse de la ligne manque (au directeur) | aucun |
| 9. cinq régressions du pavage | majeur, au directeur | non corrigé : décision 53, régressions publiées | aucun |
| 10. aperçu de Rétracter | mineur | corrigé (décision 54) | 798261b, 201e66f |
| 11. sélection après copie | mineur | corrigé (essai gardien, pris par la mutation E2) | 1f1f88e |
| 12. doc de grandeursRetracter | mineur | corrigé | 49024c2 |
| 13. alloc sur duelMiroir | mineur | corrigé (fenêtre du tic seul) ; révèle que J2-43 b manque | 452a48c, 7c58150 |

### Faits par le premier correcteur (commits relus, essais rejoués dans la suite ci-dessous)

- **Défaut 7 (49273f0)**. L'essai du fait 9 (tests/marques.test.mjs) pose le compte sous le nom déclaré par 0a,
  `evolution.exploration` (corps.js, croissance.js, marques.js, branchements.test), sans alias (décision 42 b). Nom et
  assertions de l'essai inchangés. Vert dans la suite ; rouge sous la mutation « marques.js lit evolution.exploratrice »
  (message du commit).
- **Défaut 5 (21b546d)**. tresor-croissance refondu selon la décision 53. Cause unique écrite : le pavage centré de blocDe
  (c8c7827) change la partie de la graine 1, qui n'a plus de jeton libre à ses demandes de Poussée (17 refus « aucun
  jeton », 2 « trésor vide » ; 2 Poussées à 0277494). Le critère (partTresor = poussee / construit, au plus 40 S par
  Poussée), sans graine au cahier, rejoué sur les graines 1 à 3 : il tient. Ancien et nouveau cités dans l'essai ; nom
  inchangé ; rouge sous la mutation « partTresor = poussee / (construit + 1) ». Cette cause remplace « pas le pavage »
  de lot-0a.md : le rapport d'aujourd'hui n'en garde qu'une.
- **Défaut 1, versionEtat 1 (b17e4fe)**. L'essai de restaurerPartie refondu par la règle du § 8 (« test d'une règle
  retirée ») : accusFlux, déclaré par le § 3.7 et compté dès le tic 0 d'Éveil, prend sa valeur de chargement (0) dans un
  état du J1 ; l'état relu égale la partie rejouée hors d'accusFlux aux tics 600 et 1 200, les compteurs croissent des
  mêmes pas, et l'empreinte du tic 1 200 se lit dans le journal réenregistré (2326382651) au lieu du littéral 270398188.
  Ancien et nouveau cités ; nom inchangé ; rouge sous la mutation « le prélèvement compté croît avec lui-même »
  (coeur.js). C'est la proposition de lot-0a.md (au directeur, 2), appliquée sans arbitrage écrit : à confirmer.
- **Défaut 3 (38a7701)**. J2-01 d n'est plus vide : la veine imposée est tenue à 400 (option tenirVeine de la décision 43,
  classe tronc pendant les 20 pouls) et l'essai exige au moins un tic où une cellule de la veine est au contact (champ 21).
  Vu en échec : « la veine imposée a été au contact pendant 0 tics sur 1 200 », même cause que J2-01 c. Nom et seuil
  inchangés. Il est donc rouge jusqu'à l'arbitrage de la décision 55.
- **Défaut 10 (798261b, puis 201e66f)**. L'essai d'abord : l'aperçu de Rétracter tire la résorption de tauTissu,
  0,6 × (1 − e^(−18/τ)) (≈ 0,50 à τ = 10 s, décision 54 ; suit τ = 6 et 20 s) ; vu en échec « résorption 0.5701… de la
  matière, attendue 0.5008… ». Puis apercuRendre (rendre.js) compte P.recyclage × (1 − e^(−18/tauTissu)) par
  unMoinsExpMoins (sans Math.exp ; écart à 1 − Math.exp(−x) ≤ 3,4e-16 de 0,9 à 40) ; Rétracter (0,8 × (1 − e^−3))
  inchangé.
- **Défaut 12 (49024c2)**. La doc de grandeursRetracter (partie.js) dit ce que le code rend quand rendre refuserait,
  `{ r80: null, r60: null }`. Le titre de l'essai n'est pas renommé (§ 8).
- **Défaut 6, J2-05 (b9db29a)**. Les deux assertions sans essai (tests/poussee.test.mjs) : le puits se rallume sur un cœur
  repu (disqueNourri : repu, hK = 0 malgré φ > φC ; la Poussée vide le trésor, puis le puits tire et le trésor remonte ;
  sans Poussée, éteint) ; une Poussée d'Azur montre son épingle 60 tics avant. Vus en échec sous les mutations « repu ne
  tombe pas sous 0,9 du plafond » (coeur.js) et « télégraphe de 0 tic » (donnees.js).
- **Défaut 6, J2-13 (7beb067)**. La correction par corps au tic qui suit une mort par contact (tests/matiere-acte1.test.mjs) :
  le pas de contact du tic 21 tue la queue du joueur bordée par une souche 2 ; le transport du tic 22 ne déplace aucune
  matière entre les deux parts (1e-12). Vu en échec sous la mutation « correction par organisme » (transport.js).
- **Défaut 6, J2-15 (babbf76)**. La règle relue selon la décision 58 (tests/observateur.test.mjs) : le surcoût de la lampe
  se lit sur la différence Pertes + Recyclé avec et sans lampe (même journal ; graine 7 : Pertes 10,064 S + Recyclé
  15,096 S sur 1 800 tics) ; égaux avant la lampe. Vu en échec sous la mutation « facteurLampe rend 1 » (observateur.js).

### Faits par le second correcteur

#### Défaut 13 : la mesure du tic seul sur duelMiroir (452a48c, 7c58150)

- Reproduction : `nice -n 19 node --expose-gc tools/alloc.mjs --scene duelMiroir --chauffe 2000 --tics 5000 --profil 0`
  donnait « mesure 2 : 0 naissances, 0 morts ». Cause : l'outil mesurait la partie entière (tics 2 000 à 7 000), puis le tic
  seul (tics 7 000 à 12 000). Relevé de la partie (sonde du bloc-notes, cellules/naissances/morts des organismes 1 et 2) :
  98 et 87 cellules au tic 2 000, 0 et 2 au tic 6 000, 0 et 0 dès le tic 8 000. Le tic seul était mesuré dans un monde
  mort, hors de la partie de 6 000 tics, et les naissances ne se comptaient que pour l'organisme 1.
- Cahier : J2-43 (b), « sur 5 000 tics après 2 000 de chauffe » ; (a) et (b) portent sur « les mêmes parties »
  (`--scene`, 6 000 tics).
- Essai d'abord (452a48c, tests/perf-j2.test.mjs) : la fenêtre du tic seul est nommée, elle va du tic 2 000 au tic 7 000, et
  les naissances et les morts de tous les organismes y sont non nulles, sur contact et duelMiroir. Vu en échec : « alloc
  contact : fenêtre du tic seul nommée ».
- Correction (7c58150, tools/alloc.mjs) : pour les scènes menées par partie.js (disque, contact, duelMiroir), le tic seul
  se mesure d'abord, sur les 5 000 tics qui suivent la chauffe ; le rejeu qui compte les événements suit la même fenêtre ;
  naissances et morts comptées sur tous les organismes. Les autres scènes gardent l'ordre de tests/tic.test.mjs (partie
  entière, puis tic seul), qui est la convention du J1.
- Après : contact, « 2. le tic seul (tics 2000 à 7000 ; 45 naissances, 44 morts, tous organismes) » ; duelMiroir, « (tics
  2000 à 7000 ; 131 naissances, 308 morts, tous organismes) ». L'essai neuf passe.
- **Ce que la mesure honnête montre : J2-43 b manque.** contact : 46 504 octets pour un seuil de 16 384 ; duelMiroir :
  55 048 octets pour 40 992 (72 événements du corps, 17 des structures) ; 0 ramassage. L'essai « J2-43 b : le tic seul tient
  son budget d'allocation sur les scènes contact et duelMiroir » devient rouge. Cause mesurée (sondes du bloc-notes : octets
  par étape et par tic, `--trace-opt`) : des fonctions d'une fois par seconde ou par passe ne sont pas encore compilées après
  2 000 tics. Sur contact, l'étape « gisements » (tic ≡ 9) alloue 30 040 octets entre les tics 2 000 et 3 000 :
  recompterGisement (sol.js), qui somme les réserves d'un gisement, n'est compilée que vers le tic 2 600 (deux gisements de
  rayon 1 : environ 500 appels à ce tic). Sur duelMiroir, l'allocation est éparse (croissance, structures, cœurs,
  territoires) et des fonctions sont encore compilées bien après le tic 2 000 : releverGisements vers 4 250, analyser,
  extraire et passeOrganisme vers 5 000.

#### Défaut 4 : la décision 60 sous charge (94fba3e, 30339d6)

- Reproduction (sonde du bloc-notes `serie.sh` : les essais « une partie neuve », isthmes, cheminsChanges et noyaux, 30
  reprises, avec `node --test` sur emergence, coupe, contact et rivale en boucle et trois processus de calcul, tous sous
  `nice -n 19` ; charge de 2,0 à 7,2) : **28 sur 30**. Échecs aux reprises 7 (charge 6,42) et 8 (charge 6,32), avec la
  signature exacte de la contre-épreuve, « 225 passes sans événement sur 264 allouent encore après la 300e (12256 octets en
  tout) ». « Une partie neuve » : 30 sur 30 ; cheminsChanges : 30 sur 30.
- Une première série (20 reprises de l'essai isthmes seul, six processus de calcul sous `nice -n 19`, charge jusqu'à 7,05)
  et le délai imposé (`--concurrent-recompilation-delay` à 100, 400 et 1 500 ms) n'avaient rien montré.
- Ce qui est corrigé : noyaux (structures/tissus.js), appelée une fois par passe, calculait le seuil des parts
  (isthmeNoyau × biomasse) à son début et, sans code compilé, sommait la masse et lisait les arêtes en décimaux.
  - Essai d'abord (94fba3e) : la passe n'alloue rien après la 300e même quand aucun compilateur ne compile noyaux. Vu en
    échec : « 264 passes sans événement sur 264 allouent encore après la 300e (205160 octets en tout) » (205 152 au premier
    lancer, écrit dans le commentaire de l'essai).
  - Correction (30339d6) : noyaux ne lit ni ne calcule plus aucun décimal. La lecture d'une arête (`areteVive`) et la somme
    de la masse du noyau avec sa comparaison au seuil (`ajouterMasseNoyau`, tampon préalloué `X.masseNoyau`, travail.js)
    sont des fonctions par cellule qui ne rendent que des entiers ; même somme, dans le même ordre, et même comparaison.
  - Vérification : structures-moteur 16 sur 16 ; structures, structures-parties, structures-suivi et trame-structures 77
    sur 77 ; `node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9` identique à l'octet avant et après (md5
    05307f7f0ca18ae2a7fbad3e729cb74d, celui de lot-0b.md § 15).
- **Ce qui n'est pas corrigé** : la signature de charge vient d'ailleurs. Elle est tombée dans la série d'après la
  correction, une fois sur l'essai isthmes et une fois sur l'essai noyaux, avec les mêmes 12 256 octets les deux fois :
  quelle que soit la fonction interdite de compilation, ce sont les mêmes passes qui allouent, donc une autre fonction
  d'une fois par passe, compilée tard sous cette charge. 30 reprises d'une sonde avec profil d'échantillonnage du tas après
  la 300e passe (même charge, 6,0 à 6,9) n'ont pas reproduit la signature (au plus 40 octets sur une passe : le profil
  lui-même) ; la fonction n'est pas trouvée.

#### Défaut 11 : la sélection refaite après une copie (1f1f88e)

- Essai gardien (tests/structures-suivi.test.mjs) : un monde copié dans la jumelle (copierMondeDans) entre deux passes écrit
  les mêmes champs 15 et 4 que la partie continue, sans passe entre la copie et la trame (la trame d'une jumelle simulée
  par ecrireTrame). Le code existait : l'essai est vert sur le code et **rouge sous la mutation E2** (refaireSelection
  retiré d'apresCopie, installation.js), ce qui est la preuve demandée.

### Non corrigés, avec la raison

- **Défaut 2 (J2-01 c, J2-02 a)**. Rejoué : `nice -n 19 node tools/percee.mjs --json` donne 0 percée sur 20 (force 0, r0 1,
  kC 0,1, souche 2, paroi 1) ; la suite donne J2-01 c rouge. La décision 55 demande de recaler l'échelle de la perte « sur la
  grille publiée » et dit : « Si aucune échelle ne tient tout, la grille revient au directeur. » La grille de 49 points de
  lot-0a.md (section « Stabilisation (08/12, soir) — décision 55 ») a été publiée, aucun point ne tient, et la cause mesurée
  est la scène (l'attaquante cesse de pousser quand son Appel est atteint ; la veine imposée n'arrive pas au front). Le
  cahier ne laisse pas d'autre geste au lot : l'arbitrage manque.
- **Défaut 8 (ligne Éclaireuse)**. Le branchement existe : `bloc` et `coutExploration` sont lus par transport.js
  (élection des exploratrices, chantier au double prix) et croissance.js (prix de la cellule née d'une exploratrice) ; l'essai
  de la place sans joueur (3809656) passe et mord. Le cahier ne donne à l'Éclaireuse que « bloc 10, exploration 2 fois plus
  coûteuse » (§ 3.10.14) ; les « rayons » sont ceux de la Filamenteuse (« 3 rayons au lieu de 5 »). Mesure (sonde du
  bloc-notes, place du joueur scripté, graine 7, à partir du tic 600) : **0 exploratrice** en 40 tics comme en 400, pour
  l'Éclaireuse comme pour le sauvage, et corps identiques ; la première différence tombe au tic 1 185 (74 exploratrices de
  part et d'autre en 1 200 tics). Or l'allèle ne touche que les exploratrices : la ligne « l'allèle change le tic » en 40
  tics ne peut pas tenir sans changer la règle. Le § 8 interdit de la retirer ou de l'affaiblir : elle reste rouge.
- **Défaut 9 (cinq régressions du pavage)**. La décision 53 demande d'examiner un par un chaque essai tombé et de rejouer
  son critère : c'est fait dans lot-0a.md (section « Stabilisation sur j2 (08/12, soir) — décision 53 »). Aucun des cinq
  ne tient son critère tel qu'écrit, et la décision dit : « sinon c'est une régression publiée, que le directeur tranche ».
  Rien à faire au lot avant l'arbitrage.

### npm test et npm run verifier

- `npm test` en sept tranches de fichiers (sonde du bloc-notes `suite.sh` : `find tests -name "*.test.mjs" | sort`, 133
  fichiers, `nice -n 19 node --test --test-reporter=tap`, de 25 à 94 s par tranche, charge de 1,5 à 5,4) : **1 143 essais,
  1 130 réussis, 13 échecs, 0 sauté, 0 à faire, 0 annulé.**
- Les 13 échecs, avec leur cause :
  - dette du J1 (décision 31), 4 : « émergence : la coupe d'une vraie boucle est contournée… (5 graines) » ; les deux
    famines (graines 1 à 5, puis 1 à 20) ; « trésor : à deux nutriments… (graines 1 à 3) » ;
  - pavage centré (décision 53, régressions publiées, défaut 9), 5 : cœur repu ; coupe de tronc contournée ; délié de la
    contre-épreuve ; exploration sans cible ; J1-04a à trois organismes ;
  - contact (décision 55, défauts 2 et 3), 2 : J2-01 c ; J2-01 d (refondu, rouge pour la même cause) ;
  - décision 45, ligne Éclaireuse (défaut 8), 1 ;
  - J2-43 b, budget d'allocation (défaut 13 : la mesure, à la lettre du cahier, montre le manque), 1.
- Sortis des échecs depuis la contre-épreuve : versionEtat 1, tresor-croissance, fait 9 (premier correcteur). Entré :
  J2-43 b (budget), par la correction de la mesure. Les essais neufs passent tous, sauf J2-01 d (attendu, défaut 3).
- `npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 165
  fichiers, syntaxe correcte ».

### Fichiers d'autres lots touchés

- lot E : evolution/marques.js et tests/marques.test.mjs (défaut 7, premier correcteur) ;
- lot 0b : structures/tissus.js, structures/travail.js, tests/structures-moteur.test.mjs, tests/structures-suivi.test.mjs,
  tests/observateur.test.mjs (défauts 4, 11 et 6) ;
- outils : tools/alloc.mjs (défaut 13).

### Au directeur

1. **Contact (défauts 2 et 3)** : la grille de la décision 55 attend votre arbitrage ; J2-01 c et J2-01 d sont rouges pour
   la même cause (la veine n'arrive pas au front). Propositions déjà écrites dans lot-0a.md (Appel au-delà du corps 2,
   épingle de Morsure qui attire les pointes, veine tenue jusqu'au front).
2. **Pavage (défaut 9)** : les cinq régressions publiées attendent votre arbitrage (proposition de lot-0a.md : les garder
   rouges sous leur nom ; autoriser une refonte de scène pour le délié et J1-04a).
3. **Éclaireuse (défaut 8)** : proposition, celle de lot-0a.md : retirer de l'essai « largeur du front » la ligne de
   l'Éclaireuse, que l'essai de la place sans joueur couvre ; ou changer la scène de la ligne (place sans joueur) ; c'est
   un changement d'essai que le § 8 réserve à votre décision.
4. **J2-43 b (défaut 13)** : mesuré sur les 5 000 tics qui suivent la chauffe, à la lettre du cahier et dans la partie de
   6 000 tics, le budget manque (46 504 / 16 384 et 55 048 / 40 992). La convention du J1 (tests/tic.test.mjs) mesure le
   tic seul après la partie entière, aux tics 7 000 à 12 000 ; sur duelMiroir, le monde y est mort. Propositions, à
   trancher : (a) garder la lecture à la lettre et faire tenir le budget par une chauffe des fonctions d'une fois par
   seconde ou par passe (comme chauffe-corps.js, une fois par processus : recompterGisement, releverGisements, la passe
   des structures), ou par le remède de la décision 60 (aucun décimal dans une fonction d'une fois par passe) ; (b) ou
   lire « après 2 000 de chauffe » comme « après au moins 2 000 tics », et juger sur une fenêtre où le monde vit encore
   (contact vit ; duelMiroir non). Le budget ne se relâche pas (décision 59).
5. **Décision 60 (défaut 4)** : noyaux tient maintenant à la lettre, mais la signature de charge (225 passes sur 264,
   12 256 octets) tombe encore 2 fois sur 30, sur l'essai isthmes comme sur l'essai noyaux, depuis une autre fonction
   non trouvée. Proposition, celle de lot-0b.md § 15.4 complétée : lire la décision comme « aucune fonction d'une fois par
   passe ne dépend de sa propre compilation », porter le même remède aux fonctions d'une fois par passe qui restent
   (preparer, tableau, evenementsReseau, rangerTroncons), puis rejouer la série ; d'ici là, ces essais peuvent échouer sous
   une charge de 6 ou plus sans changement de code.
6. **À confirmer** (appliqués par le premier correcteur sans arbitrage écrit) : le nom `evolution.exploration` pour le
   fait 9 (défaut 7) ; la refonte de versionEtat 1 hors d'accusFlux (défaut 1) ; la cause unique de tresor-croissance et
   son critère rejoué sur les graines 1 à 3 (défaut 5).

## Décision 65 (09/12) — ligne Éclaireuse et tresor-croissance

Base : j2 à 0f588e2. Essais seulement : aucun fichier de src/ ni de tools/ n'est changé, donc ni le tic, ni l'état
déclaré, ni la matière, ni l'allocation ne bougent (aucun état neuf ; déterminisme et matière portés par les essais
existants, inchangés). Commit des essais : 2f7da40.

### Ligne Éclaireuse (défaut 8)

- Essai : `tests/branchements.test.mjs`, « décision 45 : largeur du front, bloc et inertie de la cellule (pointes,
  transport) — Nappe, Filamenteuse, Éclaireuse ». Nom et ligne gardés ; seule la scène de la ligne change.
- Ancien : `equivalence('Éclaireuse', jeu(2, 3), 40)` — place du joueur scripté (graine 7) au tic 600, où aucune
  exploratrice n'existe (mesure du défaut 8) : « Éclaireuse : l'allèle change le tic » ne pouvait pas tenir.
- Nouveau : `equivalenceSeule('Éclaireuse', jeu(2, 3), 40)` — place de référence sans joueur (graine 7, b = 0,15,
  300 tics de chauffe), la fonction de l'essai voisin « … Éclaireuse, place sans joueur ». Seuil gardé : 40 tics, les
  mêmes trois assertions (veines de l'onde couvrante = veines du jeu neuf ; corps et φ égaux ; l'allèle change le tic).
- Mesure (sonde du bloc-notes, `sonde.mjs`) : dans cette scène, l'Éclaireuse et le sauvage diffèrent dès le 2e tic après
  la chauffe.
- Preuve par mutation (`nice -n 19 node --test --test-name-pattern="largeur du front" tests/branchements.test.mjs`) :
  - vert sur le code ;
  - M1, « le bloc de la cellule n'est pas lu » (transport.js, ligne 347 : `tA = cur2 ? 12 : 16`) : rouge, « Éclaireuse :
    veines de l'onde couvrante = veines du jeu neuf » ;
  - M2, « l'Éclaireuse n'a aucune valeur » (alleles.js, ligne 44 : `valeurs: {}`) : rouge, « Éclaireuse : l'allèle change
    le tic ».
- Limite constatée : la mutation M3, « le coût d'exploration n'est pas lu » (transport.js lignes 323 et 349, croissance.js
  ligne 62 : 1 au lieu de `jeu[PC.coutExploration]`), laisse vertes les deux équivalences (40 et 200 tics) ; elle est prise
  par les deux essais fabriqués du même fichier (« croissance.js — l'Éclaireuse paie la cellule née d'une exploratrice
  2 fois… » et « transport.js — le chantier d'une exploratrice de l'Éclaireuse se remplit jusqu'au double prix… »).

### tresor-croissance (défaut 15 de la seconde contre-épreuve)

- Essai : `tests/tresor-croissance.test.mjs`, « tresor-croissance : Éveil avec la Poussée ouverte et demandée à chaque fin
  de pouls, partTresor = poussee / construit ». Nom gardé.
- Ancien : graines 1 à 3 (`for (const graine of [1, 2, 3])`, « poussées, graines 1 à 3 ≥ 1 »). Nouveau : graines 1 à 10,
  celles de la décision 37. Seuils gardés : au plus 40 S par Poussée, du S si et seulement si une Poussée part,
  partTresor = poussee / construit à 1e-12 dans chaque graine, au moins une Poussée en tout.
- Mesure (`casEveil(g, { pousser: true, tics: 1200 })`) : Poussées par graine 1 à 10 : 0, 2, 2, 2, 1, 1, 0, 1, 1, 0
  (10 en tout) ; partTresor de 0 à 0,0773.
- Preuve par mutation : vert sur le code ; rouge sous A2 (tools/tresor-croissance.mjs, `partTresor = poussee /
  (construit + 1)`) : « graine 2 : partTresor 0.0320… ».

### npm test et npm run verifier

`npm test` en huit tranches de fichiers (sonde du bloc-notes `tranche.sh` : `find tests -name "*.test.mjs" | sort`,
133 fichiers, tranche n = fichiers d'indice ≡ n mod 8, `nice -n 19 node --test --test-reporter=tap`, de 26 à 89 s par
tranche sous charge, charge de 1,7 à 4,1).

- Avant (0f588e2) : 1 146 essais, 1 136 réussis, 10 échecs, 0 sauté, 0 à faire, 0 annulé.
- Après (2f7da40) : 1 146 essais, 1 137 réussis, 9 échecs, 0 sauté, 0 à faire, 0 annulé.
- Sorti : « décision 45 : largeur du front, bloc et inertie de la cellule (pointes, transport) — Nappe, Filamenteuse,
  Éclaireuse ». Ajouté : aucun (comparaison des deux listes, `comm`).
- Les 9 échecs qui restent :
  - dette nommée (décision 64 d), 6 : « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est
    pas, sur le même instantané (5 graines) » ; « émergence : famine, à +180 s, … (graines 1 à 5) » ; « émergence : famine,
    à +180 s, … (graines 1 à 20) » ; « trésor : à deux nutriments, … (graines 1 à 3) » ; « émergence : une coupe de tronc
    est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) » ; « émergence : l'exploration
    sans cible reste clairsemée, graine par graine comme le prototype (boîte ronde sans joueur, 600 s ; pointes du délié
    dégelées, delieGele = 0) » ;
  - contact (décision 63, grille au directeur), 2 : J2-01 c ; J2-01 d ;
  - J2-43 b, budget d'allocation (décision 66), 1.
- `npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 165
  fichiers, syntaxe correcte ».

## Décision 66 (09/12) — J2-43 b dans un monde vivant, remède de la décision 60 étendu

Base : j2 à 29a0c22. Deux agents se sont suivis : le premier, arrêté par le redémarrage de la machine, a commis les
essais et le montage (5383745, cb92e2c, b80c38d, aa7a9dc) et laissé le code non commis ; le second a relu ce code, l'a
gardé tel quel, l'a commis (67747f9), puis a corrigé une régression qu'il portait (b8c926e) et refondu le relevé du tas
de la sonde d'alloc-rares (b8e631c). **Toutes les mesures sont sous charge** (machine de 4 cœurs partagée avec d'autres
agents, `nice -n 19`, charge relevée à `/proc/loadavg` à 1 minute) ; aucun temps n'a valeur de verdict.

### Commits

- 5383745 (essais) : `tests/contact.test.mjs`, option nourri de duelMiroir ; `tests/perf-j2.test.mjs`, « J2-43 b
  (décision 66) : le monde vit pendant toute la fenêtre du tic seul — naissances et morts dans chaque tranche de 1 000
  tics, chaque organisme vivant au tic 7 000 (contact ; duelMiroir nourri) ». Vus en échec (ligne de vie absente ;
  gisement sous goutte 299 au lieu de 2 990).
- cb92e2c (montage) : option `nourri` de sceneDuelMiroir (230 S par cellule sous chaque goutte au lieu de 23, refus hors
  booléen, aucun état neuf), passée par `creerPartie({ scene: 'duelMiroir', nourri: true })` ; tools/alloc.mjs joue
  duelMiroir nourri et publie la vie de la fenêtre (rejeu).
- b80c38d (essais) : `tests/alloc-rares.test.mjs` (neuf, 8 essais : étape des gisements sur contact, croissance sur
  duelMiroir nourri, sans drapeau et sous `--turbo-filter=-f --maglev-filter=-f` pour recompterGisement,
  releverGisements, gagnant, arbitrageNaissance, revelerAutour, annoncerGisement) ; `tests/structures-moteur.test.mjs`,
  4 essais R2 neufs (preparer, tableau, evenementsReseau, rangerTroncons). Vus en échec 12 sur 12.
- aa7a9dc (essais) : `tests/chauffe-corps.test.mjs`, « chauffe du corps : le tic entier tourne au moins 1 500 tics sur
  deux corps qui croissent (rodage du tic, décision 66) » (vu en échec : « tics du rodage : undefined ») ; première
  refonte du montage d'alloc-rares (l'étape est mesurée dès le premier tic, comptée à partir du 2 001e).
- 67747f9 (code, écrit par le premier agent, relu et commis par le second) — détail plus bas.
- b8e631c (essai refondu) : seconde refonte du relevé du tas d'alloc-rares — détail plus bas.
- b8c926e (correction) : `src/logique/sol.js`, le drapeau `travail.dijkstraRev` reposé après chaque restauration.

### Le code (67747f9, b8c926e)

Remède de la décision 60 (« aucune fonction d'une fois par seconde ou par passe ne dépend de sa compilation »), étendu aux
fonctions que la décision 66 nomme, et aux fonctions d'une fois par naissance que la mesure a montrées :
- **Étape des gisements** (sol.js) : recompterGisement ne manipule plus que des entiers ; la somme des réserves, son
  écriture dans `fiche.reste` et le drapeau « vide » passent par `ajouterReserve`, appelée pour chaque cellule de chaque
  gisement (compilée tôt), sur les tampons `travail.sommeGisement` et `travail.videGisement` ; même somme, même ordre.
  revelerAutour lit le drapeau entier `travail.dijkstraRev` (posé à l'installation et, depuis b8c926e, après chaque
  restauration) au lieu du décimal bruitLongueur.
- **Croissance** (croissance.js, contact.js) : `gagnant` ne lit que des entiers (une cellule demandée a sa pointe,
  `quiDemande ≥ 0`) ; la naissance disputée (§ 3.10.1, EGALITE_NAISSANCE) est jugée à chaque demande dans le corps de
  `demander`, sur l'état courant des demandes (la dernière demande d'une cellule laisse le verdict de l'état final), dans
  le tampon `travail.disputeNaissance` ; `arbitrageNaissance`, appelée par naissance avec o2 = 0 (seul appelant :
  naissances), ne lit plus que ce drapeau. Même règle.
- **Passe des structures** : preparer, tableau, evenementsReseau et rangerTroncons ne lisent ni ne calculent aucun
  décimal. L'état est lu par mots (`entierEtat`, et `entierSigneEtat`, `negatifEtat` neufs dans structures/etat.js) ; les
  décimaux sont confiés aux primitives de `structures/decimaux.js` (neuf : copies, quotients, comparaisons ; mêmes
  opérations dans le même ordre, valeurs identiques au bit près) ; tampons préalloués `X.flux`, `X.seuils`,
  `X.debitTroncon` (travail.js). Les seuils de la passe à l'échelle du Dmax sont écrits par `noterCellule` (une fois par
  cellule de l'organisme) ou `seuilsOrganisme` (organisme sans cellule).
- **Chauffe** (chauffe-corps.js) : rodage du tic, 2 250 tics de la scène duelMiroir nourrie (graine 2), structures
  comprises, une fois par processus ; `chauffeCorps()` rend `rodageTics`, `rodageNaissances`, `rodagePasses`. Il est
  porteur : sans lui (appel mis en commentaire, sonde du bloc-notes), duelMiroir nourri manque le budget (44 416 et
  46 264 octets pour 41 940, deux lancers) ; avec lui, il le tient (ci-dessous). Coût : première `creerPartie` d'un
  processus 2 418 ms contre 1 857 ms à aa7a9dc (une mesure chacune, sous charge).

Aucun état neuf : tout ce qui est ajouté vit dans `monde.travail` ou le travail de la passe (tampons recalculés, jamais
sauvegardés) ; l'essai de l'option nourri garde les clés de `monde.etat` et `monde.etatJ2`. Déterminisme et matière :
portés par les essais existants (empreintes, journaux rejoués, matiere-acte1), tous verts dans la suite d'après hors de la
liste ci-dessous.

**Régression trouvée et corrigée (b8c926e).** Le drapeau `dijkstraRev`, posé seulement à l'installation, gardait le
bruitLongueur du monde neuf quand `restaurer` reprenait celui de l'instantané. L'essai existant « longueurs :
déterminisme (mêmes empreintes), instantané restauré dans un monde d'une autre graine et sans bruit » l'a pris dans la
suite d'après à 67747f9 (empreinte 4215382608 au lieu de 1747735335) ; vert après la correction (4 sur 4 dans
tests/longueurs.test.mjs).

### Essai refondu : relevé du tas d'alloc-rares (b8e631c)

- Essais : les 8 de `tests/alloc-rares.test.mjs`, noms, fenêtre, drapeaux des compilateurs et attendus gardés.
- Ancien relevé : `process.memoryUsage().heapUsed`, qui alloue l'objet rendu à chaque lecture. Sous charge, à 67747f9,
  les trois essais des gisements tombaient de temps en temps à une seconde sur 300, par 8 à 72 octets (série du
  bloc-notes `gis.sh`, 15 reprises avec `npm test` en boucle dans une autre copie, charge 3,1 à 7,2 : 7 échecs sur 45
  essais ; un aussi dans la suite d'après, « 1 secondes sur 300 allouent (16 octets en tout) »).
- Cause mesurée (sondes du bloc-notes) : le bruit du relevé, non l'étape. Un témoin vide, mesuré de même à côté de
  l'étape, montre la même signature (20 processus en parallèle : 2 secondes du témoin, 3 de l'étape) ; 8 octets n'est la
  taille d'aucun objet (node 22 sans compression des pointeurs : le plus petit fait 16 octets) ; lu par espace
  (`v8.getHeapSpaceStatistics`), le témoin et l'étape montrent des écarts de new_space positifs et négatifs de même
  ampleur (−120 à +120 octets) ; aucune compilation, désoptimisation ni ramassage dans la seconde fautive
  (`--trace-opt --trace-deopt --trace-gc`, `--single-threaded`).
- Nouveau relevé : la même grandeur (used_heap_size) lue dans le tampon des statistiques du tas de node
  (`internalBinding('v8').updateHeapStatisticsBuffer`, drapeau `--expose-internals`), par mots de 16 bits, sans aucune
  allocation (exact contre le tampon lu directement, 1 000 lectures). Sonde du bloc-notes : 20 processus en parallèle,
  charge 15 : 0 seconde non nulle, pour l'étape comme pour le témoin.
- Preuve par mutation : sur le code de b80c38d (avant le remède), le nouveau montage est rouge 8 sur 8 (gisements
  71 secondes sur 300, 29 536 octets ; 300 sur 300 sous recompterGisement, 124 800 octets ; 71 sous releverGisements ;
  croissance 307 tics sur 2 998, 46 064 octets, 325 naissances, sous chacun des cinq drapeaux) ; vert 8 sur 8 à la tête.
- Les essais R2 de structures-moteur gardent leur relevé (`process.memoryUsage`) : la série R2 ci-dessous ne les montre
  pas en défaut.

### J2-43 b mesuré (sous charge)

Commande : `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact|duelMiroir --chauffe 2000 --tics 5000 --profil 0`
(duelMiroir s'y joue nourri ; fenêtre des tics 2 000 à 7 000).
- contact : à 67747f9, 5 696 à 7 192 octets (5 lancers, charge 3,8 à 8,9) ; à b8c926e, 4 960 à 7 120 (3 lancers, charge
  jusqu'à 8) ; seuil 16 384 ; 0 ramassage. Vie de la fenêtre : 6 à 11 naissances et 8 à 10 morts par tranche de 1 000
  tics, 49 et 59 cellules au tic 7 000.
- duelMiroir nourri : à 67747f9, 23 368 à 28 864 octets (5 lancers) ; à b8c926e, 21 952 à 26 344 (3 lancers) ; seuil
  41 940 (61 événements du corps, 19 des structures) ; 0 ramassage. Vie : 91 à 118 naissances et 88 à 129 morts par
  tranche, 92 et 98 cellules au tic 7 000.
- Avant le remède (29a0c22, rapport précédent) : contact 46 504 octets pour 16 384 ; duelMiroir 55 048 pour 40 992.
- Désoptimisations après le 1 000e tic (« J2-43 b : aucune désoptimisation après le 1 000e tic sur les scènes contact et
  duelMiroir (6 000 tics) ») : essai vert dans les deux suites d'après.

### Série R2 rejouée deux fois (décision 66)

Sonde du bloc-notes `r2.sh` : à chaque reprise, les huit essais d'allocation de `tests/structures-moteur.test.mjs`
(« une partie neuve… », et « … quand aucun compilateur ne compile » isthmes, cheminsChanges, noyaux, preparer, tableau,
evenementsReseau, rangerTroncons), `nice -n 19 node --test --test-name-pattern=…`, pendant que `npm test` tourne en
boucle (`nice -n 19`) dans une autre copie de la même tête ; charge relevée au début de chaque reprise.
- Série 1 (b8c926e) : **30 reprises sur 30 sans échec** (240 essais sur 240), charge 4,79 à 14,73 (une seconde boucle de
  charge, `gis.sh`, a tourné pendant ses 15 premières reprises).
- Série 2 (b8c926e) : **30 reprises sur 30 sans échec** (240 essais sur 240), charge 4,37 à 28,11.
- En plus, la sonde `gis.sh` (les 8 essais d'alloc-rares, nouveau relevé, `npm test` en boucle à côté) : 15 reprises sur
  15 sans échec (120 essais), charge 5,21 à 14,52.

### npm test et npm run verifier

`npm test` en tranches de fichiers (`find tests -name "*.test.mjs" | sort`, 136 fichiers ; tranche n = fichiers d'indice
≡ n modulo 8, 12 ou 16 ; `nice -n 19 node --test --test-reporter=tap`), sondes du bloc-notes `tranche.sh`,
`tranche12.sh`, `trancheM.sh` et `bilan.sh` (totaux et noms des « not ok »).
- Avant (aa7a9dc, code de la décision 66 non commis ; 8 tranches de 69 à 198 s, charge 3,2 à 8,9) : 1 161 essais,
  1 139 réussis, **22 échecs**, 0 sauté, 0 à faire, 0 annulé. Les 9 de la fin du rapport précédent, et les 13 essais
  neufs de la décision 66 (rouges avant leur code) : les 8 d'alloc-rares, les 4 R2 de preparer, tableau,
  evenementsReseau et rangerTroncons, et le rodage de chauffe-corps.
- Intermédiaire (67747f9 ; 12 tranches de 38 à 155 s) : 1 161 essais, 10 échecs ; ajouté par rapport à avant : « longueurs :
  déterminisme… » (corrigé par b8c926e) ; et l'essai des gisements d'alloc-rares tombé une fois (relevé refondu par
  b8e631c).
- Après (b8c926e ; 16 tranches de 17 à 210 s, charge 5,6 à 9,8) : 1 161 essais, 1 152 réussis, **9 échecs**, 0 sauté,
  0 à faire, 0 annulé. Sortis : les 13 essais neufs et « J2-43 b : le tic seul tient son budget d'allocation sur les
  scènes contact et duelMiroir ». Les 9 :
  - dette nommée (décision 64 d), 6 : les quatre du J1 (coupe d'une vraie boucle contournée, 5 graines ; famine graines 1
    à 5 ; famine graines 1 à 20 ; trésor à deux nutriments), coupe de tronc contournée (5 graines), exploration
    clairsemée ;
  - contact (décision 63, grille au directeur), 2 : J2-01 c ; J2-01 d ;
  - **1 intermittent, hors de mon point :** « allocations avec la passe des structures : sur 5 000 tics après 2 000 de
    chauffe, aucun ramassage, et le tic seul alloue moins de 16 Ko hors de ses événements (partie graine 1, exploration
    graine 8) » (tests/tic.test.mjs) : une fois, « explo graine 8 : 18584 octets pour 3 événements, dont 0 des structures
    (seuil 16684) ». Vert dans les suites d'avant et intermédiaire, puis 3 fois sur 3 (tests/tic.test.mjs seul, charge 6,4
    à 8,6). Mesure de l'essai rejouée 24 fois à la tête et 24 fois à 29a0c22 (`tools/alloc.mjs --scene explo --graine 8
    --chauffe 2000 --tics 5000 --profil 0 --structures`, 6 à la fois, sous charge) : tête de 424 à 3 608 octets, 29a0c22
    de 1 552 à 3 856 ; aucun lancer près du seuil. Cause non trouvée ; il mesure par process.memoryUsage, comme l'ancien
    relevé d'alloc-rares (au directeur, ci-dessous).
- `npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 166
  fichiers, syntaxe correcte ».
- Une tranche a dépassé 3 minutes dans la suite d'avant (198 s) et dans celle d'après (210 s), sous une charge que mes
  propres séries augmentaient ; aucune commande n'a été coupée.

### Au directeur

1. **L'essai intermittent de tic.test.mjs** (ci-dessus) : vu une fois sur trois suites et sur 27 rejeux. Proposition :
   lui donner le relevé du tas sans allocation de b8e631c (même grandeur, même seuil), refonte de montage citée, au même
   titre que la mesure de tools/alloc.mjs qu'il lit ; sinon le garder et le surveiller à la prochaine contre-épreuve.
2. **Le relevé du tas par `internalBinding`** demande `--expose-internals` (API interne de node, stable en Node 22, non
   garantie d'une version à l'autre). Proposition : l'accepter pour les sondes d'essai (aucune dans src/), avec repli à
   écrire si une version de node la retire.
3. **Le rodage de la chauffe** (2 250 tics, environ 0,5 s de plus au premier `creerPartie` de chaque processus, mesure
   unique sous charge) est porteur pour duelMiroir nourri. Proposition : le garder ; le cahier (décision 66) admet « la
   chauffe » comme remède.

## Corrections après contre-épreuve (troisième contre-épreuve, 09/12)

Contre-épreuve : docs/v2/j2/contre-corps.md (4384c7a, j2 jugée à c4b7c7b), renvoyée pour le seul contact, avec deux
défauts mineurs neufs (16 et 17). **Toutes les mesures sont sous charge** (`nice -n 19`, charge de 0,6 à 3,9 à
`uptime`) ; aucun temps n'a valeur de verdict. Scripts de la correction hors dépôt, dans le dossier de travail de la
session (corps-corr4).

| Défaut | Gravité | Verdict | Commits |
|---|---|---|---|
| Contact : J2-01 c, J2-01 d, J2-02 a ne tiennent sur aucun point de la grille | majeur | reproduit ; au directeur (décision 63 : « sinon la grille revient au directeur ») | aucun |
| 16 : 8efce15 change le verdict « tient » de J2-01 d sans essai | mineur | corrigé | 16e5605 (essais), f819b05 (code) |
| 17 : J2-43 b sur duelMiroir tenu par un rodage joué sur la même scène | mineur | mesures ajoutées ; au directeur (la décision 66 permet la chauffe) | aucun |

### Défaut 16 : le verdict de la grille a son essai

- Essais d'abord (16e5605) : deux essais dans tests/percee.test.mjs. Le premier lit `verdict(egales, chitine, c, d).d`
  sur quatre cas fabriqués (veine jamais au contact, contact sans perte, une cellule perdue, aucun contact). Le second
  joue `mesurerTronc(1)` au point du cahier : contact au tic 394, `pasVeine` = 0, donc `tient.d` est faux. Vus en échec :
  `Percee.verdict is not a function` (2 échecs sur 4).
- Code (f819b05) : le verdict « tient » de la grille sort du bloc principal de tools/percee.mjs dans une fonction
  exportée `verdict()`, avec les mêmes formules. Les 4 essais passent. Sortie de la grille au point (1 ; 5 ; 2), graines
  1 et 2 : les trois « tient » restent faux, `d.pasVeine` = 0.
- Preuve par mutation : remettre la formule d'avant 8efce15 (`d.t0 >= 0 && d.perdues === 0`, sans `pasVeine`) fait
  tomber les deux essais neufs (2 échecs sur 4).
- Limite : le compte « à chaque tic » de `pasVeine` (l'autre moitié de 8efce15, contre « aux tics ≡ 2 » avant) n'est pas
  départagé par ces essais, puisqu'il vaut 0 dans les deux cas au point du cahier. Aucune scène de la grille ne met la
  veine imposée au contact. Un essai qui le départage attend une scène où elle l'est (voir le contact ci-dessous).

### Contact (majeur) : reproduit, au directeur

- `node --test --test-name-pattern="^J2-01 [cd] :" tests/contact.test.mjs` : « le bord capillaire a perdu 1 cellules en
  10 pouls » (J2-01 c) et « la veine imposée a été au contact pendant 0 tics sur 1 200 » (J2-01 d).
- Grille, point (1 ; 5 ; 2), graines 1 et 2 : J2-02 a faux (5,82 pouls à parois égales contre 6,07 en chitine : rapport
  1,04 pour 1,5 exigé), c faux (6 cellules), d faux.
- Diagnostic de J2-01 d (script diag-d.mjs, graine 1, OPTIONS_MESURE.tronc, 1 600 tics) : le premier contact se fait au
  tic 402, et toutes les cellules au contact sont entre x = 31 et x = 34, sur les lignes 10, 11, 13 et 14. La cellule la
  plus souvent au contact côté défenseuse est (32, 10) : 150 cellule-tics. Elle est sur la ligne de la veine, mais à
  l'ouest de la veine imposée (x de 35 à 54, le compte de la décision 55). Au tic 1 600, la ligne 10 porte encore la
  veine entière de x = 35 à 54, et x = 30 à 34 est vide. Le front de l'attaquante ne dépasse donc jamais l'amorce
  capillaire de la défenseuse, à 1 à 3 cellules de la veine. La veine imposée n'est jamais au contact, et J2-01 d
  échoue sur sa précondition, pas sur sa règle.
- **Proposition au directeur** (rien n'est appliqué) : pour J2-01 d, poser la veine imposée jusqu'au front de contact
  (de x = 31 à 54, ou commencer la veine à la colonne du premier contact). C'est un montage de scène, déclaré comme celui
  de la décision 63, et le seuil reste 0 cellule perdue. Pour J2-01 c et J2-02 a, la grille de la décision 55 sur la
  scène de la décision 63 n'a aucun point qui tient (contre-épreuve : 49 points sur 49). L'échelle de la perte reste
  donc au directeur, avec la grille publiée dans lot-0a.md.

### Défaut 17 : le rodage, mesuré hors de sa graine et sur d'autres scènes

Le rodage (`roderTic`, chauffe-corps.js) joue 2 250 tics de duelMiroir nourri en **graine 2**. J2-43 b se mesure en
graine 1. La décision 66 permet la chauffe (« ou par la chauffe »), donc ce n'est pas un écart au cahier. Pour éclairer
le directeur, j'ai rejoué `nice -n 19 node --expose-gc tools/alloc.mjs --scene S --graine G --chauffe 2000 --tics 5000
--profil 0` avec le rodage (j2 à f819b05) et sans (copie jetable, `roderTic()` mis en commentaire, retirée ensuite) :

| Scène, graine | Seuil (octets) | Avec rodage | Sans rodage |
|---|---|---|---|
| duelMiroir, 1 | 41 940 | tenu (25 248) | manqué (50 552) |
| duelMiroir, 3 | 46 160 | tenu (32 240) | manqué (52 728) |
| duelMiroir, 5 | 50 156 | tenu (26 400) | manqué (51 200) |
| contact, 1 | 16 384 | tenu (4 960) | tenu (8 536) |
| contact, 3 | 17 484 | tenu (6 104) | tenu (14 888) |
| disque, 1 | 316 792 | tenu (291 552) | tenu (205 152) |

Ce que les chiffres disent :
- Le rodage tient duelMiroir sur trois graines, dont aucune n'est la sienne. Il ne joue donc pas seulement « la partie
  mesurée ».
- Sans rodage, duelMiroir manque son budget sur les trois graines. La cause d'origine (naissances compilées tard) reste
  donc dans le code.
- Sur la scène disque (un seul corps), le rodage *augmente* l'allocation de la fenêtre : 291 552 contre 205 152, avec
  8 % de marge contre 35 %. La cause n'est pas cherchée. C'est un point à suivre si L rejoue alloc.mjs sur ses lieux.
- Le coût au chargement (+0,56 s au rapport précédent) n'est pas rejoué ici : il se mesure au banc, avec J2-62, qui
  attend le retour du banc (décision 67).

**Proposition au directeur** : garder la chauffe pour le J2 (décision 66), et demander à L de rejouer alloc.mjs sur ses
lieux, avec et sans rodage. Si un lieu manque son budget, ou si la hausse vue sur disque s'y retrouve, il faudra le
remède de la décision 60 pour les naissances : croissance sans dépendance à la compilation.

### npm test et npm run verifier

`npm test` en 10 tranches (les 135 fichiers de tests/, `nice -n 19 node --test`, sous charge) : **1 163 essais, 1 155
réussis, 8 échecs**, 0 sauté, 0 todo, 0 annulé. Les 1 163 sont les 1 161 de la contre-épreuve plus les 2 essais neufs du
défaut 16. Les 8 échecs :
- les 6 de la dette nommée (décision 64 d) : coupe de tronc contournée ; coupe d'une vraie boucle (5 graines) ;
  exploration clairsemée ; famine (graines 1 à 5) ; famine (graines 1 à 20) ; trésor à deux nutriments (base 05807ab) ;
- J2-01 c et J2-01 d (le contact, au directeur).

Le but de la stabilisation (6 échecs) n'est donc pas atteint, pour la seule raison du contact. Aucun échec n'est ajouté.
`npm run verifier` passe : « 166 fichiers, syntaxe correcte ».

### Fichiers d'autres lots touchés

Aucun : tools/percee.mjs et tests/percee.test.mjs sont du lot corps (contact, décisions 55 et 63).

## Corrections après contre-épreuve (cinquième contre-épreuve, 09/12)

Contre-épreuve : docs/v2/j2/contre-corps.md (9eb5d93, j2 jugée à 0a5a1ca), renvoyée pour le contact (défaut 2) et pour
le défaut 20 (décision 70 dans un monde à deux organismes), avec deux défauts mineurs (21 et 22). **Toutes les mesures
sont sous charge** (`nice -n 19`, charge de 1,6 à 3,6 à `/proc/loadavg`) ; aucun temps n'a valeur de verdict. Scripts de
la correction hors dépôt, dans le dossier de travail de la session (corr-corps6).

| Défaut | Gravité | Verdict | Commits |
|---|---|---|---|
| 20 : la décision 70 ne couvre qu'un monde à un seul organisme | majeur | reproduit ; corrigé | 5693bdc (essais), a18c0f7 (code) |
| 2 : J2-01 c et J2-02 a ne tiennent sur aucun point de la grille | majeur | reproduit ; au directeur (décision 68 (c), « si rien ne tient encore ») | aucun |
| 22 : la reprise d'une scène veineFront n'a pas d'essai | mineur | reproduit ; essai ajouté (aucun code à changer) | 4ad64c8 |
| 21 : J2-01 d reste vert sous R = 0 | mineur | reproduit ; au directeur (seuil neuf ou jugement à l'échelle adoptée) | aucun |

### Défaut 20 : rien n'est calculé pour un organisme sans cellule

- Reproduction : la sonde de la contre-épreuve (sonde-deux.mjs, duelMiroir, drapeaux `--turbo-filter=-seuilsOrganisme
  --maglev-filter=-seuilsOrganisme`) donne, à 9eb5d93, graine 1 : 146 passes sur 146 de l'organisme mort allouent,
  23 360 octets ; graine 3 : 37 sur 37, 5 920 octets.
- Cause : le cache `X.seuilsP` de la décision 70 (98a699b) n'évite le recalcul que si le dernier organisme passé est le
  même. Dans un monde à deux organismes, l'organisme vivant réécrit les seuils à chacune de ses passes (noterCellule) ;
  l'organisme mort rappelle donc seuilsOrganisme seule à chacune des siennes, et l'interpréteur met ses décimaux en boîte.
- Essais d'abord (5693bdc), tests/alloc-rares.test.mjs : « décision 70, deux organismes (défaut 20) : la passe d'un
  organisme sans cellule n'alloue rien pendant que l'autre vit (duelMiroir graines 1 à 3) », avec et sans compilation de
  seuilsOrganisme. Ce sont les relevés du tas de la sonde de la décision 70. Seules comptent les passes d'un organisme
  sans cellule pendant que l'autre en a. Il faut au moins 100 passes et 0 passe qui alloue. Vu en échec sans
  compilation : « 366 passes sur 366 allouent (58560 octets en tout) » (graines 1, 2, 3 : 146, 183, 37). La variante
  compilée passe.
- Correction (a18c0f7) : la voie « rien de calculé pour un organisme sans cellule si rien ne les lit » de la contre-épreuve.
  preparer n'appelle plus seuilsOrganisme quand l'organisme n'a pas de cellule. Le cache `X.seuilsP` est retiré
  (installation.js, travail.js) : il ne sert plus. seuilsOrganisme n'est plus appelée que par noterCellule.
- Pourquoi rien ne lit ces seuils : chaque lecteur parcourt les cellules, le masque, les sommets ou les liaisons de
  l'organisme. Ce sont lignes.js (X.Thi), extraction.js (X.Tlo, X.Thi), carrefours.js (X.epais, X.epaisBas) et
  tableau.js (X.seuils). Pour un organisme sans cellule, tout cela est vide. Le tableau de bord rend la main
  (`nt < 2 || nLp === 0`) avant de lire X.seuils. Preuve par sentinelle : les seuils d'un organisme sans cellule sont
  mis à NaN, à la place du calcul. Les empreintes et un hachage des événements sont alors identiques à ceux d'avant. Six
  parties sont mesurées : exploration graine 8 (9 000 tics), duelMiroir graines 1, 2, 3 (7 500 tics), contact en couloir
  graine 1 (3 000 tics), référence graine 3 (6 000 tics). Exemples : 3404068720 et 715450066, les chiffres de la
  contre-épreuve. Ils sont identiques encore après la correction.
- Vérification : les quatre essais de la décision 70 passent, trois reprises sous charge sur trois. Le md5 de
  `tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9` est inchangé (05307f7f0ca18ae2a7fbad3e729cb74d).
  tests/structures-parties, etat, troncons et tic : 44 sur 44.

### Défaut 22 : la reprise de veineFront a son essai

- Reproduction : la mutation N3 de la contre-épreuve (tenirVeineFront lit une variable du module, posée par sceneContact,
  au lieu de `monde.etat.veineTenue`) n'est prise par aucun essai sur le code de 0a5a1ca.
- Essai (4ad64c8), dans l'essai « scène contact, décision 68 (b) » de tests/contact.test.mjs, sans rien retirer :
  1. une scène veineFront (graine 1, calibre 400) joue 300 tics ;
  2. son instantané, passé par JSON, est restauré dans une scène veineFront de graine 5 et de calibre 250 ;
  3. on vérifie alors la veine tenue de l'instantané (400), puis 300 tics aux mêmes empreintes ;
  4. chaque arête vers l'est de la ligne y = 10 du corps 2, du front à x = 53, doit tenir 400.
- Vert sur le code. Vu en échec sous N3 : « reprise, tic 301 : arête (25, 10) ». Aucun code n'est changé : le code lisait
  déjà l'état déclaré ; il manquait l'essai.

### Défaut 2 : contact, reproduit, au directeur

- `node --test --test-name-pattern="J2-01" tests/contact.test.mjs` : 8 sur 9. Seul échoue J2-01 c : « le bord capillaire
  a perdu 1 cellules en 10 pouls ».
- `nice -n 19 node tools/percee.mjs --grille --points "1,0.1,0,1" --graines 1-20`, au point du cahier :
  - percées : 8/20 à parois égales et 8/20 en chitine ;
  - moyennes : 8,32 et 8,41 pouls, soit un rapport de 1,01 pour 1,5 exigé ;
  - J2-01 c : 1 cellule ; J2-01 d : 0 cellule perdue, 340 tics au contact ;
  - `tient` : J2_02a faux, c faux, d vrai.

  C'est la ligne publiée dans docs/v2/j2/grille-d68.jsonl.
- La décision 68 (c) prévoit le cas où rien ne tient encore : le rapport donne l'écart au seuil du meilleur point, ce que
  lot-0a.md fait déjà, et la grille revient au directeur. Je ne choisis pas d'échelle : aucune ne tient tout, et adopter
  une échelle sans ce critère serait recaler une donnée sans arbitrage (§ 8). npm test garde donc J2-01 c rouge, hors de
  la dette nommée.

### Défaut 21 : J2-01 d sous R = 0, au directeur

- Reproduction : dans etapeContacts, `let R = r0 * m[j]` devient `let R = 0 * m[j]`. On lance
  `node --test --test-name-pattern="J2-01" tests/contact.test.mjs`. J2-01 d reste vert ; J2-01 a et J2-01 c tombent
  (7 sur 9).
- Ce n'est pas un trou de montage. Au point du cahier, la veine imposée est au contact (340 tics), et la perte du contact
  ne suffit pas à lui faire perdre une cellule, même sans tenue. C'est la même cause que le défaut 2 : l'échelle de la
  perte. J2-01 d juge la lettre du cahier (« le tronc ne perd aucune cellule en 20 pouls »). Lui ajouter un témoin sans
  veine qui doit perdre « au moins une cellule » serait un seuil neuf, que le cahier n'écrit pas. Il revient au
  directeur, avec l'échelle.

### npm test et npm run verifier

- `npm test` en 16 tranches (fichiers de `find tests -name "*.test.mjs" | sort`, `nice -n 19 node --test
  --test-reporter=tap`, de 7 à 150 s par tranche) :
  - **1 173 essais, 1 166 réussis, 7 échecs, 0 sauté, 0 à faire, 0 annulé**. Il y a deux essais de plus qu'à 0a5a1ca, ceux
    du défaut 20 ;
  - les 7 échecs : les 6 de la dette nommée (décision 64 d) et J2-01 c (défaut 2, au directeur).
- `npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification :
  166 fichiers, syntaxe correcte ».

### Au directeur

1. **Contact (défaut 2)** : arbitrer entre les trois voies du rapport de l'auteur (lot-0a.md, décision 68). Aucun des
   133 points de la grille ne tient J2-01 c et J2-02 a ensemble. Seul ce choix peut ramener npm test à la dette nommée.
2. **J2-01 d (défaut 21)** : deux voies. (a) Juger J2-01 d à l'échelle qui sera adoptée et rejouer la mutation R = 0
   dessus. (b) Ajouter un témoin sans veine (R = 0 ou capillaire) qui doit perdre au moins une cellule en 20 pouls, ce
   qui est un seuil neuf. Proposition : (a) d'abord. Si l'échelle adoptée fait perdre le témoin, l'essai (b) suit, sans
   seuil à inventer.
3. **Décision 70** : `X.seuilsP` (98a699b, décrit dans lot-0a.md) n'existe plus. La règle tenue est désormais « rien de
   calculé pour un organisme sans cellule ». La section de lot-0a.md n'a pas été réécrite : c'est le rapport d'un autre
   lot. Celle-ci la complète.

### Fichiers d'autres lots touchés

src/logique/structures/installation.js et travail.js (0b, structures), tests/alloc-rares.test.mjs, tests/contact.test.mjs :
ce sont les fichiers nommés par les défauts 20 et 22 de la contre-épreuve.
