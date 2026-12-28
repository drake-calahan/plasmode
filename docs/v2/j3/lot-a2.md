# Lot A2 du J3 : les candidats de l'expert Troc, accepter, Tribut, Pacte et Fusionner (§ 7.1, rang 18 bis ; reprise M5)

Le § 7.1 (rang 18 bis) demande : « A2 (reprise) : candidats de l'expert `traiter {troc}`, `accepter`, `traiter
{tribut}`, `traiter {pacte}`, `traiter {fusionner}`, avec leurs prix et leur ΔA » ; la partie 5 § 8.3 (ligne A2) : «
candidats de l'expert : Troc, accepter, Tribut, Pacte, Fusionner | preuves du lot (§ 7.1) » ; la preuve : sur une scène à
deux organismes en contact, l'expert propose chacun des cinq actes quand ses conditions sont réunies, et aucun quand elles
ne le sont pas (Humeur < +5 pour Pacte et Fusionner, trésor insuffisant pour Troc et Tribut). Aucun critère neuf : les
essais vont au registre des tâches comme preuves du lot (J3-111). Le cahier (partie 4 § 2.6, ligne M5 de l'annexe,
décision 56) n'écrit aucune forme de ΔR ni de ΔA pour ces actes : elles sont des Choix du lot (§ 4), au directeur.

Logique seulement (rien sous `plasmode-ui`). Travail sur `j3`, au conteneur (4 cœurs partagés avec d'autres sessions),
tout calcul long sous `nice -n 19`, au plus 2 processus lourds ; **tous les temps sont sous charge**. Aucune poussée vers
`essais/**` ni `batteries/**`, aucun run de CI (budget.md, ligne A2).

État : **fait**. Les cinq candidats, leurs valeurs et leur ΔA sont branchés ; la preuve du lot passe (A2 (6)) ; 8 essais
sur 8 ; 25 mutations sur 25 prises ; l'expert rejoue ses essais et l'arène de A1 sans régression (§ 5).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 96d5930, la contre-épreuve de R9)

| Commit | Genre | Contenu |
|---|---|---|
| 344d288 | registre | ligne A2 de budget.md (projection écrite avant toute mesure, décision 76 i) |
| c54d864 | essais d'abord | `tests/expert-a2.test.mjs` (neuf) : A2 (1) Troc, A2 (6) la preuve du lot, A2 (7) l'ordre, les notions, l'acte I, la rivale |
| 65a7576 | code | `src/jeu/automates/expert.js` : candidat Troc (candidatsActesII, humeurEchange, valeursDe ; `unCoup`, le ΔR d'un coup ; la tranche du code 11 rangée par (rivale, acte)) |
| 767594d | essais d'abord | `tests/expert-a2.test.mjs` : A2 (2) accepter, A2 (3) Tribut, A2 (4) Pacte, A2 (5) Fusionner, A2 (8) ΔA |
| 0519336 | code | `expert.js` : candidat accepter (code 15, candidatsAccepter) |
| 3a52377 | code | `expert.js` : candidat Tribut |
| 7ec542c | code | `expert.js` : candidat Pacte (attritionEvitee ; `case CODE.traiter` dans evaluerListe) |
| 59bb97d | code | `expert.js` : candidat Fusionner (valeurFusion, conditionsFusion de fusion.js) |
| f51b34a | code | `src/logique/lieux/objectifs-acte2.js` : ΔA des échanges (deltaEchange, gainEchange, dans estimerActeII) |
| a96a0b2 | fumée d'abord | `tests/outils-diagnostic.test.mjs` : fumée de `tools/sondes/mutations-a2.mjs` |
| 907d679 | outil | `tools/sondes/mutations-a2.mjs` (X2a à X2y) |
| 3bf7fce | code (commentaires) | en-tête de `expert.js` : les candidats et les valeurs du lot |

Puis le commit de ce rapport et des registres (taches.md, budget.md).

Aucune commande neuve n'est livrée : `troc`, `accepter`, `tribut`, `pacte` et `fusionner` sont déjà dans
NOTION_DE_COMMANDE de `tools/arene-acte2.mjs` (ACTES_DE_NOTION, lots R6 à R8) ; la décision 90 (e) ne demande donc rien de
plus. Aucune règle du jeu ne change : les exécuteurs (`commandes.js`, `troc.js`, `fusion.js`) ne sont pas touchés.

### 1.2 Vus échouer avant le code

- c54d864, sur 344d288 : `nice -n 19 node --test tests/expert-a2.test.mjs` → `# tests 3`, `# pass 0`, `# fail 3` ; A2 (1)
  échoue sur `actual: []` contre le Troc attendu (ligne 94), A2 (6) sur la décision Troc (ligne 158, `actual: ~`), A2 (7)
  sur la liste des actes du code 11 (`[]` contre `['troc', 'tribut', 'pacte', 'fusionner']`).
- 767594d, sur 65a7576 (le Troc seul) : `# tests 8`, `# pass 1`, `# fail 7` ; A2 (2) à (5) échouent sur leur première
  liste de candidats ; A2 (8) sur « stock … troc … : ΔA 0, attendu -0.02 » ; A2 (6) sur « Tribut » ; A2 (7) sur l'ordre.
- a96a0b2 : la fumée de `mutations-a2.mjs` échoue (`# fail 1`, le script absent).

### 1.3 Ce que l'expert propose (src/jeu/automates/expert.js)

À l'acte II, pour le joueur seul (`o === 1 && org.joueur`), pour chaque rivale vivante r (`estRivaleTroc`) au contact
(`celluleContact(monde, r) ≥ 0`), sur le cœur du joueur qui traite (`coeurJoueur` de la cellule de contact) et le cœur
principal de la rivale, chacun **seulement si la règle l'accepterait sur l'état présent** (les conditions de `troc.js` et
`fusion.js`, relues ou appelées) :

| Acte | Commande | Indice, acte | Conditions | ΔR (en S) |
|---|---|---|---|---|
| Troc | `{ type: 'traiter', org, cible: r, acte: 'troc', k1, x, k2, y }` | r ; 2 + 3·k1 + k2 | notion troc ; Humeur ≥ 0 ; T_J[k1] ≥ x ; y = trocRendu ≥ 1 ; T_R[k1] + x et T_J[k2] + y sous leurs plafonds ; un par (k1, k2), le x de {20, 40, 80} de plus grand ΔR (le plus petit à égalité) | v_J(k2)·y − v_J(k1)·x + 3·h, d'un coup |
| accepter | `{ type: 'accepter', org, rivale: r }` (code 15) | r ; 0 | notion troc ; proposition ouverte ; y recalculé sur le cœur du joueur le plus proche de la cellule de la proposition égal au sien et ≥ 1 ; T_R[k1] ≥ x ; aucun débordement ; pas de condition de contact (accepterTroc n'en a pas) | v_J(k1)·x − v_J(k2)·y + 3·h, d'un coup |
| Tribut | `{ type: 'traiter', org, cible: r, acte: 'tribut', k1, x }` | r ; 11 + k1 | notion tribut ; T_J[k1] ≥ x ; T_R[k1] + x sous le plafond ; aucune condition d'Humeur (la règle n'en a pas) ; le x de plus grand ΔR (le plus petit à égalité) | 3·h − v_J(k1)·x, d'un coup |
| Pacte | `{ type: 'traiter', org, cible: r, acte: 'pacte' }` | r ; 14 | notion pacte ; Humeur ≥ 5 ; pas déjà sous Pacte | Σ min(m_j ; 10·m_j/contactN_j) des cellules j du joueur qui touchent r et perdent, sur 10 pouls, pris à H/10 |
| Fusionner | `{ type: 'traiter', org, cible: r, acte: 'fusionner' }` | r ; 15 | notion fusionner ; fusionFaite 0 ; conditionsFusion(monde, r) | Σ_k v_J(k) × trésors de tous les cœurs de r en k, plus la matière des cellules de r révélées au joueur, d'un coup |

h est le gain d'Humeur de la rivale tel que `troc.js` le calcule (⌊net/20⌋, négatif quand l'échange lui coûte, borné par
ce qui reste du plafond de sa ronde ; pour le Tribut, 0 au moins). prix = ΔE = 0 pour les cinq. ΔA : § 1.4. Les candidats
de valeur nulle ou négative restent dans la liste (rien l'emporte à valeur nulle, § 2.2).

### 1.4 ΔA (src/logique/lieux/objectifs-acte2.js)

`estimerActeII` ajoute, sous les objectifs `stock` et `sain`, pour une commande `traiter` ou `accepter`, f(S + δ) − f(S) :
S le stock du nutriment de l'objectif (stockMarque, comme la Retenue de A1), δ ce que le joueur gagne (+) ou perd (−) en
ce nutriment (Troc : +y de k2, −x de k1 ; Tribut : −x de k1 ; accepter : +x de k1, −y de k2, seulement si la proposition
est ouverte ; Fusionner : + les trésors de la rivale ; Pacte et les autres actes : 0) ; f garde le seul terme du stock :
0,5·min(1 ; S/q) sous stock (le terme des colonies ne change pas), min(1 ; (tic + 60·H)/a)·min(1 ; S/q) sous sain. Sous
les autres objectifs, rien de plus (sortie, à Le dédale : ΔA = 0).

## 2. Les essais (tests/expert-a2.test.mjs), preuves du lot

Scène : `tests/aides/troc.mjs` (sceneLichen, lumière 0, K = 2, la rivale est l'organisme 2, au contact de la barre du
joueur par la seule paire (46, 15) – (47, 15)) ; pour ΔA, Premier contact passé à l'acte II (`tests/aides/contact-rivale.mjs`,
lieuRivale) sous un objectif `stock` ou `sain` de quantité 1 000.

| Essai | Ce qu'il prouve |
|---|---|
| A2 (1) Troc | un seul Troc (k1 = P, x = 40, k2 = S, y = 40), ΔR = 2·40 − 0·40 + 3·3 = 89, V = 89, le même pour le novice (d'un coup) ; joué par deciderExpert et accepté par la règle ; donsRonde 3 : h = 0, x = 20 (le plus petit à égalité), V 80 ; aucun Troc sous Humeur −1, sans contact, trésor insuffisant, y = 0, débordement |
| A2 (2) accepter | la proposition de la rivale (40 S contre 20 P) : ΔR 80, joué, accepté ; la rivale en manque de S : h = −2, V 74 ; sans contact : proposé et accepté ; aucun pour une proposition absente ou échue, y changé, trésor de la rivale insuffisant, débordement du joueur ou de la rivale (et la règle refuse chacun) |
| A2 (3) Tribut | Tribut de P, x = 40 : V 9 ; donner de la S (v_J 2) : V −34, présent, non joué ; donsRonde 2 : x = 20, V 3 ; donsRonde 3 : V 0, rien l'emporte ; plafond de la rivale ; Humeur −1 : proposé et accepté ; aucun sans contact, trésor insuffisant, débordement |
| A2 (4) Pacte | contactN 5 : V = m de la cellule de contact ; novice m/10 ; contactN 20 : m/2 ; 255 : 0 ; joué, accepté ; aucun une fois sous Pacte, sous Humeur +4, sans contact (la règle refuse) |
| A2 (5) Fusionner | V = trésors de la rivale à v_J (100) + matière vue (29,4) ; novice idem ; joué, accepté ; aucun après une fusion, contactAmi 4, Morsure récente, sans contact |
| A2 (6) la preuve du § 7.1 | les seules notions des quatre actes ouvertes : l'expert décide le Troc, le Tribut, accepter, le Pacte, Fusionner sur leurs scènes, chacun accepté par la règle ; trésor insuffisant, Humeur +4 (Pacte), Humeur +4 (Fusionner) : aucun candidat que « rien », décision null |
| A2 (7) | codes croissants, la tranche du code 11 dans l'ordre Troc, Tribut, Pacte, Fusionner ; ≤ 64 ; aucun pour o = 2 ; aucun à l'acte I ; chaque notion fermée ôte son acte (accepter suit troc) |
| A2 (8) ΔA | sous stock et sain, Troc −40 et +20, Tribut −20 et 0, accepter +40, Fusionner + les trésors, Pacte 0, chacun à 0,5·δ/1 000 ou fac·δ/1 000 ; sous sortie, 0 ; proposition échue : 0 ; et, sur une cellule du joueur née au contact d'Azur, chaque Troc de l'expert porte ce ΔA et V = 1 000·ΔA + ΔR |

## 3. Non fait

- **Une partie entière où l'expert échange** : aucune sonde ne compte, sur des parties, combien de Trocs, Tributs, Pactes
  ou Fusions l'expert joue ni avec quel effet. Le seul lieu de l'acte II livré, Le dédale, ouvre `troc` et `pacte` sous
  l'objectif sortie ; A1 (5, dédale) y joue l'expert sur les graines 1 à 5, toute la durée, sans erreur ni régression
  (§ 5), mais n'y compte pas les échanges. Proposé au lot qui livrera un lieu à échanges sous stock ou sain (L3 et suivants).
- **La valeur des actes hors du stock et de l'attrition** : la paix (Morsures levées par le Pacte, risque de rupture),
  l'alliance, le cœur ou la greffe reçus par la Fusion ne sont pas comptés (§ 4, A2-5 et A2-6).
- **Le coût de la décision** : non mesuré ; les candidats ajoutent, par rivale au contact, au plus K·(K − 1)·3 essais de
  Troc, 3·K de Tribut, un parcours des cellules du joueur (Pacte) et un des cellules de la rivale (Fusion).

## 4. Choix du lot (au directeur)

Le cahier n'écrit ni le ΔR ni le ΔA de ces actes ; ces Choix sont écrits dans l'en-tête de `expert.js` et de l'essai.

- **A2-1 Échelle** : une unité de k vaut v_J(k) S, la valeur du § 3.2 lue chez le joueur (0, 1 ou 2, `valeurNutriment`
  sur le cœur qui traite) ; un point d'Humeur gagné chez la rivale vaut 3 S (CONSTANTES_EXPERT.prixHumeur, le prix d'un
  point perdu, symétrique). Les échanges et la Fusion sont faits d'un coup : leur ΔR n'est pas pris à H/10 (le novice les
  voit à la même valeur). Proposition : garder ; une autre échelle (le prix de la matière, les gains g_V des estimateurs)
  demanderait une décision.
- **A2-2 Troc** : un candidat par (rivale, k1, k2) au lieu de trois (un par x), pour rester sous les 64 candidats ; le x
  de plus grand ΔR, le plus petit à égalité.
- **A2-3 accepter** : pas de condition de contact (la règle n'en a pas) ; le y est recalculé dans l'expert (yDe n'est pas
  exporté de `troc.js`) sur le cœur du joueur le plus proche de la cellule de la proposition, comme accepterTroc.
- **A2-4 Tribut** : aucune condition d'Humeur (la règle n'en a pas) ; un Tribut de valeur ≤ 0 reste candidat.
- **A2-5 Pacte** : ΔR = l'attrition évitée sur 10 pouls, lue sur `contactN` (les pouls avant la perte totale de la cellule,
  contact.js) des cellules du joueur qui touchent r (8 voisines, pas ouvert) ; ni la paix des Morsures, ni le risque de
  rupture. Proposition : garder jusqu'à un lieu où le Pacte décide d'une partie.
- **A2-6 Fusionner** : ΔR = les trésors de la rivale à v_J, plus la matière de ses cellules révélées au joueur ; le cœur
  reçu, la greffe offerte, la fin de la rivale ne sont pas comptés.
- **A2-7 Lectures** : l'expert lit chez la rivale ce que la règle de l'échange lit (v_R par sa satisfaction moyenne et son
  trésor, Humeur, donsRonde, sa proposition), comme le fantôme du Troc (lot R6) le montre au joueur ; et conditionsFusion
  lit la biomasse de toutes les cellules de la rivale, révélées ou non (écart E1).
- **A2-8 Indices** : cible = la rivale ; acte : Dévorer 0, Épargner 1, Troc 2 + 3·k1 + k2 (K ≤ 3), Tribut 11 + k1, Pacte
  14, Fusionner 15 ; la tranche du code 11 rangée par (souche ou rivale, acte).
- **A2-9 ΔA** : § 1.4 ; 0 sous les autres objectifs et pour le Pacte.
- **A2-10 Le joueur seul** : les cinq actes sont des gestes du joueur (Choix du lot R6, `commandes.js`) ; l'expert ne les
  propose pas pour une rivale (o ≥ 2).

## 5. Écarts et mesures

### 5.1 Écarts

- **E1** : la Fusion n'est proposée que si conditionsFusion est vraie ; sa condition 4 (biomasse du joueur ≥ celle de la
  rivale) lit toutes les cellules de la rivale, révélées ou non : l'expert lit là un état que l'en-tête de `expert.js`
  dit hors de sa vue. La règle est celle de `fusion.js` (lot R8) ; le fantôme de la Fusion (J3-96) n'est pas livré.
  Proposition au directeur : admettre la lecture (le joueur verra les cinq conditions par le fantôme) ou faire lire à
  l'expert la biomasse révélée seule.
- **E2** : sous l'objectif `rivale` (actes I), `estimerRivale` rend 1 pour toute commande `traiter` sur Azur à merci, y
  compris un Troc ; aucun lieu n'ouvre `troc` sous cet objectif (`contact.json` est à l'acte I ; `dedale.json`, acte II,
  est sous sortie), l'écart ne joue pas aujourd'hui. Non corrigé (hors du lot : la lecture d'un objectif de l'acte I, dans
  `objectifs.js`) ; au directeur si un lieu les réunit.
- **E3** : les candidats sont tronqués à 64 par la fin (les codes hauts) ; avec beaucoup d'Appels et de Morsures, le code
  11 de l'acte II et accepter (15) passent après eux. Règle d'avant (§ 2.2), non changée.
- **E4** : la tranche du code 11 est triée par (rivale, acte) ; sur les scènes des essais (une rivale, aucune à merci),
  l'ordre est déjà celui de la poussée : une mutation qui ôte le tri survivrait (non portée dans la sonde).

### 5.2 Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

| Mesure | Valeur | Commande |
|---|---|---|
| Essais du lot | 8 sur 8 | `nice -n 19 node --test tests/expert-a2.test.mjs` |
| Essais de l'expert d'avant (non-régression), au code f51b34a | expert-acte2, expert, objectifs-acte2, arene-acte2 : 54 sur 54, 50,7 s réel | `nice -n 19 node --test tests/expert-acte2.test.mjs tests/expert.test.mjs tests/objectifs-acte2.test.mjs tests/arene-acte2.test.mjs` |
| L'arène de l'expert de A1 (scène de la sortie, graines 1 à 5, durée 1 500) | identique à lot-a1.md § 3 : munis 5 victoires sur 5, expert aux tics 730, 760, 730, 790, 790, novice 730, 760, 730, 730, 790 ; privés 0 victoire ; 10,8 s réel | `nice -n 19 node tools/sondes/couloir-a1.mjs` |
| Motifs des sondes qui portent sur expert.js et objectifs-acte2.js | a1, i2, i2b, l1 : code 0, chaque motif trouvé 1 fois ; a2 : code 0 | `nice -n 19 node tools/sondes/mutations-<a1, i2, i2b, l1, a2>.mjs . --verifier` |
| Mutations du lot, copie jetable de 907d679 (`git worktree add --detach /home/user/a2-mut HEAD`) | **25 sur 25 prises**, 1 min 33 s réel (§ 5.3) | `nice -n 19 node tools/sondes/mutations-a2.mjs /home/user/a2-mut` |
| Suite complète et vérificateur | § 6 | |

### 5.3 Mutations (tools/sondes/mutations-a2.mjs, essais : tests/expert-a2.test.mjs, 8 essais)

Le cahier n'en nomme aucune pour A2 ; X2a à X2e sont celles que nomme l'en-tête de l'essai.

| Id | Mutation | Échecs | Verdict |
|---|---|---|---|
| X2a | le candidat Troc ôté | 4 | prise |
| X2b | le Troc qui ne recalcule pas y | 4 | prise |
| X2c | le gain d'Humeur du Troc ignoré | 2 | prise |
| X2d | le x du Troc pris au plus grand | 1 | prise |
| X2e | l'Humeur ≥ 0 du Troc ignorée | 1 | prise |
| X2f | l'échange pris à H/10 | 3 | prise |
| X2g | le plafond de la ronde ignoré | 1 | prise |
| X2h | le débordement du joueur ignoré (Troc) | 1 | prise |
| X2i | accepter sans recalculer y | 1 | prise |
| X2j | accepter une proposition échue | 1 | prise |
| X2k | l'Humeur d'accepter lue à l'envers | 1 | prise |
| X2l | accepter sous la notion troc fermée | 1 | prise |
| X2m | le x du Tribut pris au plus grand | 1 | prise |
| X2n | le Tribut sous condition d'Humeur ≥ 0 | 1 | prise |
| X2o | le Tribut sans le plafond de la ronde | 1 | prise |
| X2p | le Pacte proposé sous Pacte | 1 | prise |
| X2q | l'attrition non bornée par la matière | 1 | prise |
| X2r | le Pacte à Humeur +4 | 2 | prise |
| X2s | l'attrition comptée d'un coup | 1 | prise |
| X2t | Fusionner sans ses conditions | 6 | prise |
| X2u | la matière ôtée de la valeur de la Fusion | 2 | prise |
| X2v | le ΔA du Troc de signe inverse | 1 | prise |
| X2w | le ΔA sous sain ôté | 1 | prise |
| X2x | le ΔA d'accepter sur une proposition échue | 1 | prise |
| X2y | sain sans le facteur du temps | 1 | prise |

## 6. Suite complète et vérificateur

À 3bf7fce (le code du lot entier ; le rapport et les registres ne touchent que docs/) :

- `nice -n 19 npm test -- --test-concurrency=2` (2 processus) : `# tests 2302`, `# pass 2296`, `# fail 6`, 22 min 51 s
  réel, sous charge. Les six échecs sont ceux de la dette, et eux seuls : 450 (coupe de tronc contournée), 451 (vraie
  boucle), 570 (exploration clairsemée), 572 et 573 (les deux famines du tiers lointain), 2135 (« trésor : à deux
  nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 d'allocation.
- Les six rejoués seuls : `nice -n 19 node --test --test-concurrency=2 --test-name-pattern="coupe de tronc est
  contournée|coupe d'une vraie boucle|exploration sans cible reste clairsemée|tiers lointain survit au plus|base de
  non-régression prise à 05807ab" tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs` : `# tests 6`,
  `# fail 6`, 51 s réel : la dette, inchangée.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 227 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --taches` : ok true, aucune violation ; A2-1 en attente de sa contre-épreuve (et P0-2, d'avant) ;
  `--registre` : ok, 114 critères.

## 7. Au directeur

1. Les Choix A2-1 à A2-10 (§ 4), en particulier l'échelle (A2-1) et ce que le Pacte et la Fusion ne comptent pas (A2-5,
   A2-6). Proposition : les garder jusqu'à un lieu où ces actes décident d'une partie.
2. E1 : la lecture par l'expert, via conditionsFusion, de la biomasse non révélée de la rivale.
3. E2 : sous l'objectif `rivale`, un Troc sur Azur à merci vaudrait ΔA = 1 (sans effet aujourd'hui).
4. Une sonde de parties (combien d'échanges l'expert joue, avec quel effet) est proposée au premier lieu à échanges sous
   stock ou sain.

## 8. Registres

- `docs/v2/j3/taches.md` : ligne A2-1 (tâche), en attente de sa contre-épreuve.
- `docs/v2/j3/batteries/budget.md` : ligne A2 complétée du mesuré (0 run, 0 heure-cœur au plafond).
- Aucun critère neuf ni changé (`criteres.json` non touché).
