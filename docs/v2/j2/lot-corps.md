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
