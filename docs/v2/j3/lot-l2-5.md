# Lot L2-5 du J3 : les restes de l'écran du Dédale (décisions 118, 119 et 120, § 0.23)

Base : `j3` = ea9583a (la contre-épreuve d'I3b). Points traités, dans l'ordre du cahier (§ 0.23, 121.1) : 118 (b), le
cœur ; 118 (a), (f), (g), (h) ; 119 (b), (c), (e), (g), (i), (j) ; 120 (b), (h). Les données et les règles du lieu ne
changent pas. Tous les temps sont mesurés au conteneur (4 cœurs partagés, `nice -n 19`, deux processus lourds au plus),
**sous charge**.

*Note de correction, après contre-épreuve (§ 10) : 118 (b) est tenu (10 sur 10 par gestes de 1 à 10 et de 11 à 20).
La lecture du § 3.1 et les propositions du § 7.1 sont corrigées au § 10.3.*

**En bref.**
- **118 (b) s'arrête au diagnostic.** Joué par gestes, Le dédale gagne 9 graines sur 10 de 1 à 10 (la graine 9 est
  perdue) et 10 sur 10 de 11 à 20, sans refus « notion fermée », sans commande directe et sans écart d'ombre. Le seuil
  « 10 sur 10 » n'est donc pas tenu. La première divergence de la graine 9 vient au tic 1 : c'est le bruit de ± 12 px
  sur la place du premier Appel d'étendue. Sans bruit, les gestes rejouent exactement la partie du Scripté (graine 9 :
  victoire au tic 7 100 des deux côtés, 47 commandes identiques). La traduction est donc exacte. La perte vient du
  tirage du bruit sur une graine où le Scripté lui-même ne gagne qu'au tic 7 100 sur 7 200. Ce n'est ni un défaut de
  traduction que je puisse corriger sans toucher au bruit de J3-100, ni une règle. Le cas va au directeur (§ 7), avec
  des propositions et les mesures.
- 118 (a), (f), (g), (h), 119 (b), (c), (e), (g), (i), (j), 120 (b) et (h) sont faits. Pour chacun, l'essai a été écrit
  d'abord, vu en échec et commis seul (sauf les essais qui gardent un code déjà juste, dits au § 1.3).
- `npm run verifier-ecran` rend 0 au Dédale (118 a).
- Les deux aides neuves (vouer, soin) sont proposées au directeur. Sur les parties du Scripté, le site mûr vient dans
  10 parties sur 10, mais le Scripté ne joue ni vouer ni le soin (§ 3.3).
- Huit captures ont été prises au conteneur et regardées (§ 4). Le bouton du carnet passait par-dessus les cartes
  pleines : je l'ai vu sur les captures et corrigé, l'essai d'abord. L'aide des gestes du Dédale ne tient plus dans un
  paysage de 823 × 707 : il faut la faire défiler jusqu'à [Fermer] (§ 5, § 7).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après ea9583a)

| Commit | Contenu |
|---|---|
| f68eda0 | 118 (b) : `tools/sondes/divergence-l25.mjs`, la sonde de la première divergence d'état entre la partie par gestes et celle du Scripté |
| c93b5ba | essais seuls, vus en échec (§ 1.3) : 118 (a), (f), (h) ; 119 (b), (c), (e), (g) ; 120 (b), (h) ; fumée de divergence-l25 |
| af50c22 | 120 (h) : `tools/sondes/juger-mutation.mjs`, le juge commun ; les vingt sondes `mutations-*.mjs` le lisent ; C2 de mutations-i2b réécrite pour compiler |
| e59a402 | 118 (a) : l'essai relit chaque littéral de commande du Scripté (la coupe d'autoCoupe comprise ; forme d'avant citée) |
| 413c946 | 118 (a) : verifier-ecran, la règle « portée par le Scripté du lieu » ; Z1 juge les six lieux ; `COMMANDES_DEDALE` |
| d22db0c | 118 (g) : l'en-tête de `tools/verifier-recalages.mjs` renvoie à `recalages.md` seul |
| 1c899db | 119 (b) : l'ancrage `dedale.siteMur` attend une carte dont la notion est ouverte ; motif de M11 de mutations-i5d suivi (forme d'avant citée) |
| 36e7e03 | essai seul : fumée de `tools/sondes/aides-dedale-l25.mjs` (vue en échec : script absent) |
| d16ab4c | 119 (g) : les aides de vouer (notion citerne) et du soin (notion soin) |
| 24a343c | 119 (g) : `tools/sondes/aides-dedale-l25.mjs` |
| d835ec0 | 119 (c) : `boutonCarnetModele`, le bouton du carnet et sa marque « page neuve », la page, [Carnet] sur la carte de fin ; `principal.js` |
| 338fb5e | 119 (e) : `refusSauver` (page.js) ; `sauver()` de principal.js refuse à l'acte II |
| dd0807a | essai seul : fumée de `tools/sondes/mutations-l25.mjs` (vue en échec : script absent) |
| a54fd2d | `tools/sondes/mutations-l25.mjs`, treize mutations jugées par le juge commun |
| 02c10f0 | essai seul : le bouton du carnet se cache sous une carte pleine (vu en échec : « le bouton du carnet caché sous la carte de fin ») |
| 7e106a8 | 119 (c) : le bouton se cache quand une carte pleine est montrée |
| 60d2ceb | 119 (i) : `tools/banc/dedale-l25.mjs` et les huit captures |
| 1d58f59 | 119 (j) : notes de correction sur « aucun navigateur » |
| (ce commit) | ce rapport, `taches.md`, `budget.md` |

### 1.2 Par point

- **118 (a)**. `commandesAbsentes(parties, { z1 })` : dans une partie qui porte `portees` (les libellés que le Scripté du
  lieu émet), une commande n'est attendue que si sa notion est ouverte et si le Scripté la porte. En Z1 (les six lieux
  de `LIEUX_ACTE_II` joués), toute commande ouverte et jamais soumise est un manquement, portée ou non. Les commandes
  ouvertes que le Scripté ne porte pas sont dites au résumé. Les commandes portées par le Scripté du Dédale sont
  déclarées dans `COMMANDES_DEDALE` (politique-dedale.js : appeler, remplacer, rappeler, regler, rendre, deplacerCoeur,
  couper, pioche). L'essai les relit dans le code du Scripté.
- **118 (f)**. J3-89 a sa ligne du Dédale : à chaque ancrage d'I5-dédale de la partie du Scripté (graine 1), `observer()`
  sous Traces et la feuille du bilan égale les grandeurs du monde (observer-acte2.test.mjs). Le code était déjà juste ;
  l'essai seul suffit.
- **118 (g)**. `docs/v2/j3/lieux.md` n'est pas créé. L'en-tête de `verifier-recalages.mjs` cite sa forme d'avant.
- **118 (h)**. J3-90 : la grandeur lue est présente **et** non nulle (donnees-lus.test.mjs, forme d'avant citée). La
  condition « sous une lentille ou une feuille ouverte à cet ancrage » n'est pas éprouvée : c'est une limite (§ 8).
- **119 (b)**. `cartesSiteMur(a2)` (carnet.js) décode `a2 = c1 + 8·c2 + 64·c3` en noms de vocations. L'ancrage sort au
  premier siteMur du joueur dont une carte a sa notion ouverte (`ctx.notions`).
- **119 (c)**. `boutonCarnetModele({ rang, page, lue })` : le bouton est montré dans un lieu de l'acte II qui a sa page.
  Il porte la marque « page neuve » tant que la page ouverte par le carnet (`carnet.page()`) n'est pas lue. La marque
  n'ouvre aucune carte et n'appelle aucun bouton du contrôle. Le bouton ouvre la page sur une carte pleine, que [Fermer]
  referme. La carte de fin porte [Carnet] quand la page s'est ouverte. Le bouton se cache sous une carte pleine.
  `principal.js` appelle `ecranJ2.carnet({ rang: rangJ2, page: carnet.page() })` à chaque image. Textes :
  `CARNET_ACTE_II = { bouton: 'Carnet', pageNeuve: 'page neuve' }`, au lexique.
- **119 (e)**. `refusSauver({ fil, j2, rang })` (page.js) rend la raison du refus : le mode fil, ou un lieu que la page ne
  sauve pas (`sauvegardeLieu`). `sauver()` la lit. Les deux lectures de `sauverLieu` dans principal.js (sauvegarde
  périodique, sauvegarde d'entrée) sont gardées par l'essai texte de page-acte2 (5) et par N9 et N10 de mutations-l25,
  toutes deux prises (§ 2).
- **119 (g)**. Deux lignes de `AIDE_GESTES_ACTE_II`, après Déplacer le cœur, chacune avec sa notion (texte au § 7).
- **119 (i)**. Les captures sont au § 4.
- **119 (j)**. Une note de correction est ajoutée au § 8 de `lot-i5-dedale.md` et à la ligne de la tâche dans
  `taches.md` : le conteneur a un navigateur (Chromium sans tête, `tools/conteneur.mjs`).
- **120 (b)**. À égalité de distance entre deux couloirs, l'aimant choisit la cellule de plus petit indice
  (gestes-acte2.test.mjs, « décision 120 b »). Le code était déjà juste ; l'essai le garde, et il est vu en échec sous
  la mutation N1 (`c < meilleure` → `c > meilleure` : 4 192 au lieu de 4 190).
- **120 (h)**. `jugerEssais(stdout)` lit la sortie TAP de `node --test`. Une mutation est « prise » seulement si un
  essai **nommé** échoue. Un fichier d'essais qui ne se charge pas, ou une sortie sans compte, la rend « MUTATION
  INVALIDE », avec un code non nul. Avec `--verifier`, chaque sonde dit aussi si le texte muté se lit
  (`compileApres` : `node --check` sur l'entrée standard, ou `JSON.parse`). Les vingt sondes `mutations-*.mjs` le lisent ;
  aucune ne compte plus `prise: echecs > 0` (juger-mutation.test.mjs (3)). La forme d'avant est citée dans chaque sonde.
  C2 de mutations-i2b est réécrite pour compiler (forme d'avant citée).

### 1.3 Essais vus en échec

- c93b5ba (essais seuls, sur le code d'ea9583a) : juger-mutation (1) à (4) ; carnet-acte2 (4), (7), (9) ; page-acte2
  (5 b) ; verifier-ecran 118 a (trois essais, dont `npm run verifier-ecran` qui rendait 1 au Dédale : retenue, vouer,
  fermer, ouvrir, troc, accepter, tribut, pacte, fusionner et ambition ouverts et jamais soumis). Les essais qui gardent
  un code déjà juste sont passés tout de suite : 120 (b) (vu en échec sous N1), J3-89 au Dédale, J3-90 non nul, fumée de
  divergence-l25.
- 36e7e03 et dd0807a : les fumées des deux sondes, en échec tant que le script n'existait pas.
- 02c10f0 : carnet-acte2 (9), en échec sur « le bouton du carnet caché sous la carte de fin ».

## 2. Mutations (copie jetable, une à la fois, juge commun)

`git worktree add --detach /home/user/l25-mut a54fd2d`, puis `nice -n 19 node tools/sondes/mutations-l25.mjs
/home/user/l25-mut` : **13 sur 13 prises**, code 0, 16 s sous charge.

| Id | Mutation | Essai qui échoue |
|---|---|---|
| N1 | aimant : à égalité, le plus grand indice | gestes-acte2 « décision 120 b » |
| N2 | conseil du site mûr sans regarder les notions des cartes | carnet-acte2 (4) |
| N3 | cartes du siteMur réduites à la première | carnet-acte2 (4) |
| N4 | « page neuve » sans page | carnet-acte2 (9) |
| N5 | la marque ouvre la page | carnet-acte2 (9) |
| N6 | [Carnet] absent de la carte de fin | carnet-acte2 (9) |
| N7 | refusSauver sans le refus de l'acte II | page-acte2 (5 b) |
| N8 | sauver() ne lit pas le refus | page-acte2 (5 b) |
| N9 | sauvegarde périodique sans sauverLieu | page-acte2 (5) |
| N10 | sauvegarde d'entrée sans sauverLieu | page-acte2 (5) |
| N11 | aide du soin sans « jeton » | carnet-acte2 (7) |
| N12 | verifier-ecran : une commande ouverte compte au lieu même si son Scripté ne la porte pas | verifier-ecran 118 a (2 sur 3) |
| N13 | le juge commun compte l'échec d'un fichier comme une prise | juger-mutation (1) |

Sur la même copie : `node tools/sondes/mutations-i2b.mjs /home/user/l25-mut --seules=C2` donne C2 **prise**, avec 2 échecs
sur 17, par des essais nommés de gestes-acte2. `node tools/sondes/mutations-i5d.mjs /home/user/l25-mut` donne M1 à M12,
**12 sur 12 prises** (M11 suit le nouveau motif). Les vingt sondes passent `--verifier` avec le code 0 (chaque motif une
fois, chaque texte muté se lit).

## 3. Mesures

### 3.1 118 (b) : le Dédale par gestes

| Mesure | Valeur | Commande |
|---|---|---|
| Graines 1 à 10 par gestes, à 1d58f59 | 9 sur 10 ; tics [5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, —, 6 620] ; refus « notion fermée » 0, commandes directes 0, écarts d'ombre 0 ; 96 s sous charge | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` |
| Les mêmes à ea9583a | identiques (graine 9 perdue, fin datée, 0 manque) ; 96 s | idem |
| Graines 11 à 20 par gestes, à ea9583a | 10 sur 10 ; 113 s | `… --graines 11-20 --json` |
| Scripté, graines 1 à 10 (tic de victoire) | [5 770, 6 130, 6 150, 5 760, 6 440, 6 230, 6 240, 5 900, 7 100, 6 230] | idem (colonne ticsScripte) |
| Graine 9, bruit 0 | aucune divergence ; les deux gagnent au tic 7 100, 47 commandes chacun ; 357 s | `nice -n 19 node tools/sondes/divergence-l25.mjs --graines 9-9 --bruit 0 --json` |
| Graine 6, bruit 0 | aucune divergence ; les deux gagnent au tic 6 230, 32 commandes ; 322 s | `… --graines 6-6 --bruit 0 --json` |
| Graine 9, bruit 12 (graine du bruit 9) | première divergence au tic 1, rang 0 : appeler (69, 76) par gestes contre (70, 75) au Scripté ; gestes perdus, 116 commandes, 0 manque | `… --graines 9-9 --json` |
| Graine 9, `--exact appeler` | gagnée au tic 7 150 ; premier écart au rang 7 (deplacerCoeur, tic 2 220) | `… --graines 9-9 --exact appeler --json` |
| Graine 9, `--exact deplacerCoeur` | perdue ; premier écart au rang 0 (appeler) | `… --exact deplacerCoeur --json` |
| Graine 9, `--exact appeler,remplacer,deplacerCoeur` | aucune divergence, gagnée au tic 7 100 ; 17 s | `… --exact appeler,remplacer,deplacerCoeur --json` |
| Graine 9, dix autres tirages du bruit (graines du bruit 101 à 110) | 9 sur 10 gagnées (perdue à 105 : 3 manques, appeler, remplacer, rendre) ; tics 5 970, 6 650, 5 740, 5 880, —, 5 760, 6 970, 5 780, 5 750, 5 840 ; 13 à 18 s par partie | `nice -n 19 node tools/sondes/divergence-l25.mjs --graines 9-9 --bruit-graine <b> --sans-empreinte --json`, une fois pour chaque b de 101 à 110 |
| Graine 6, mêmes dix tirages | 10 sur 10 ; tics 6 460, 5 970, 6 060, 5 770, 6 500, 6 610, 6 550, 6 970, 6 090, 6 120 ; manques 0 sauf 106 et 108 (1, rendre) et 110 (2, remplacer et rendre) | idem, `--graines 6-6` |
| Avant l'aimant d'I3b (rapport d'L2-4) | graines 6 et 9 perdues ; 53 et 55 Appels, 28 et 41 manques | cité : `docs/v2/j3/lot-l2-4.md` § 3 (« Les deux défaites (graines 6 et 9) … manques (28 et 41) ») |

Lecture. L2-4 attribuait ses deux pertes (graines 6 et 9) aux gestes : commandes manquées ou cibles bruitées (rapport
d'L2-4, § 3). Depuis, l'aimant d'I3b (96 g : la cible de Déplacer le cœur aimantée à 14 px) est entré, et la graine 6 est
gagnée à 1d58f59 comme à ea9583a. La graine 9 reste. Sans bruit, la
partie par gestes est celle du Scripté, tic pour tic. Avec le bruit, la place du premier Appel d'étendue diffère d'une
cellule, et l'Appel d'étendue n'a pas d'aimant (il est soumis aussitôt, sans fantôme). La partie s'écarte alors, et sur
cette graine, que le Scripté ne gagne qu'au tic 7 100 sur 7 200, l'écart suffit à perdre. Sur dix autres tirages du
bruit, la graine 9 est gagnée 9 fois.

### 3.2 118 (a)

| Mesure | Valeur | Commande |
|---|---|---|
| `npm run verifier-ecran` | code 0 ; Dédale gagné au tic 5 760 ; soumises appeler 12, regler 1, deplacerCoeur 16, remplacer 1, pioche 1 (sous charge) | `npm run verifier-ecran` |

### 3.3 119 (g) : les aides sur les parties du Scripté

`nice -n 19 node tools/sondes/aides-dedale-l25.mjs --graines 1-10` (52 s sous charge) :

| Mesure | Valeur |
|---|---|
| Parties avec un site mûr du joueur | 10 sur 10 ; premier siteMur aux tics 2 459, 3 779, 2 519, 3 659, 2 399, 2 579, 3 539, 2 639, 3 779, 2 519 |
| Cartes offertes | citerne seule, 36 sites mûrs sur 36 ; sa notion est ouverte au Dédale, et le conseil `dedale.siteMur` sortirait dans les 10 parties |
| Gestes vouer et soin joués par le Scripté | 0 et 0 |

Les deux aides décrivent donc des gestes que le joueur rencontre dans toutes les parties (un site mûr, une carte Citerne,
[Nourrir d'abord] sur sa feuille), mais que le Scripté du Dédale ne joue pas.

### 3.4 Autres mesures

| Mesure | Valeur | Commande |
|---|---|---|
| Sondes de mutations, motifs | 20 sondes, code 0 | `node tools/sondes/mutations-<x>.mjs . --verifier` |
| Captures au conteneur | 8 captures, 126 s sous charge (hors de toute mesure de coût) | `node tools/conteneur.mjs tools/banc/dedale-l25.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=dedale&graine=2&automate=scripte&vitesse=0&dpr=0.5"` |
| Suite complète, vérificateur | § 9 | `nice -n 19 npm test` ; `npm run verifier` |

## 4. Captures (regardées)

Toutes en paysage 823 × 707, au conteneur, dans `docs/v2/j3/captures/l2-5/`. Graine 2, le Scripté joue par la séance.

| Capture | Ce qu'on y voit |
|---|---|
| `paysage-1-titre.png` | carte de titre « Acte II · Jour 13 · Le dédale », la question, la page du jour 13, [Commencer] et [Gestes] ; le bouton du carnet caché |
| `paysage-2-aide.png` | l'aide des gestes : les huit lignes de l'acte I, puis Déplacer le cœur, vouer et le soin ; la dernière ligne est coupée au bas de l'écran |
| `paysage-2b-aide-bas.png` | la même, défilée : la ligne du soin entière et [Fermer] |
| `paysage-3-carnet-ligne.png` | en jeu, tic 40 : le conseil « Seul ton cœur de départ compte… » ; le bouton [Carnet] sous l'objectif, sans marque |
| `paysage-4-page-neuve.png` | tic 5 220, premier cul-de-sac : l'aparté « Le couloir s'arrête sur le grain. Il ne mène nulle part. » et le bouton « Carnet / page neuve », sans carte ni pause |
| `paysage-5-page.png` | la page du jour 13, ouverte par le bouton, et [Fermer] |
| `paysage-6-fin.png` | carte de fin « Objectif tenu », titre du lieu, durée 9:42, pic 302, « Ton cœur de départ est sorti. », [Rejouer] et [Carnet] ; derrière elle, la pioche « Choisis une règle » se devine |
| `paysage-7-fin-page.png` | la page rouverte depuis la carte de fin ; [Fermer] rend la carte de fin |

La page n'a écrit aucune erreur (`window.__errs` vide). Une première suite de captures montrait le bouton du carnet par-
dessus la carte de titre et l'aide (copie gardée hors du dépôt). C'est corrigé en 02c10f0 et 7e106a8.

## 5. Écarts

- **118 (b) n'est pas tenu.** Le seuil est 10 sur 10 sur les graines 1 à 10 ; j'obtiens 9 sur 10 (graine 9). Je n'ai pas
  corrigé, faute de défaut de traduction à corriger (§ 3.1), et je n'ai pas touché au bruit de J3-100 ni au Scripté.
  Le cas est porté au directeur (§ 7).
- `divergence-l25.mjs` (f68eda0) a été commis avant sa fumée (c93b5ba). C'est une sonde de diagnostic, pas du code du
  jeu, mais l'ordre « essai d'abord » n'a pas été suivi pour elle.
- **L'aide des gestes du Dédale déborde du paysage 823 × 707** : sa hauteur est de 866 px pour une fenêtre de 707 px.
  La carte défile (`overflow-y: auto`) et [Fermer] s'atteint en défilant. Je n'ai rien changé à la mise en page.
- `principal.js` appelle `ecranJ2.carnet({ rang: rangJ2, page: carnet.page() })` à chaque image : un petit objet
  littéral par image, plus la copie de `page()` (carnet-acte2 (4) demande une copie) une fois la page ouverte. La
  mesure d'allocation des redessins (ecran-allocations) ne couvre pas cet appel. `carnetImage` lui-même n'alloue rien.
- Au conteneur, la partie de la page (graine 2, Scripté par la séance) atteint b2 au tic 5 220 et finit au tic 5 820,
  alors que `jouerScripte` donne b2 au tic 5 159 et la victoire au tic 6 130. Les deux chemins de décision ne sont pas
  les mêmes (séance de la page contre sonde). Je le relève sans l'expliquer.

## 6. Non fait

- 118 (b) au-delà du diagnostic (§ 7).
- Les captures en portrait (une suite en paysage suffit à 119 i ; le script prend un préfixe par
  `CAPTURES_PREFIXE`).
- La mise en page de l'aide quand elle déborde (au directeur).

## 7. Au directeur

1. **118 (b), graine 9.** Faits : la traduction est exacte sans bruit (graines 6 et 9, 0 divergence). La graine 9 est
   perdue au tirage de bruit 9, et gagnée sur 9 des 10 autres tirages. Le Scripté gagne cette graine au tic 7 100 sur
   7 200. La première divergence est l'Appel d'étendue du tic 1, placé à ± 12 px et sans aimant. Propositions, au
   choix :
   - (a) juger le seuil des graines 1 à 10 sur plusieurs tirages du bruit (par exemple 10 tirages par graine, au moins
     9 sur 10 par graine), puisque le bruit de J3-100 est un tirage et non une règle ;
   - (b) donner à l'Appel d'étendue de l'automate un aimant, comme Déplacer le cœur (96 g). C'est un changement de
     geste, donc une décision ;
   - (c) accepter 9 sur 10 sur les graines 1 à 10 quand la graine perdue est gagnée par le Scripté avec moins de
     100 tics de marge.
   Rien de cela n'est fait sans décision.
2. **119 (g), les aides proposées (décision 44)** :
   - vouer (notion citerne) : « Touche un site mûr de ton corps : sa feuille montre ses cartes. Touche une carte, puis
     [Confirmer] : le site devient cet organe. »
   - soin (notion soin) : « Touche un site de ton corps : sa feuille. [Nourrir d'abord] y pose un jeton : sa maturité
     ne baisse pas. » (la fin reprend la ligne de `feuilleSite`).
   Mesure : le site mûr et sa carte Citerne viennent dans 10 parties sur 10, mais le Scripté ne joue ni vouer ni le soin.
3. **L'aide déborde du paysage** (§ 5). Faut-il la mettre sur deux colonnes, raccourcir les lignes de l'acte I, ou
   garder le défilement ? Je propose de garder le défilement jusqu'au banc B1.
4. **La carte de fin couvre la pioche** de fin de lieu, qui se devine derrière elle (`paysage-6-fin.png`). C'est le
   comportement d'avant ce lot ; je le signale pour B1.

## 8. Limites

- J3-90 : la condition « sous une lentille ou une feuille ouverte à cet ancrage » n'est pas éprouvée (`observer(vue,
  { j2: true })` sans état d'écran).
- J3-89 au Dédale : le fantôme (« coût 2 S × pas ») n'a pas de grandeur au monde, et il n'est pas comparé. L'arène des
  graines 1 à 10 reste à L8.
- Les captures sont prises en rendu logiciel. Elles ne disent rien du coût, qui se mesure au banc B1.
- Un fichier `/div-B.jsonl` a été écrit par erreur à la racine du système de fichiers du conteneur, par une commande
  de fond mal formée de ce lot. Il est hors du dépôt, et la suppression a été refusée par le garde-fou de la session.
  Il reste à supprimer à la main.

## 9. Suite complète, vérificateur, registres

Sur 1d58f59 (le code de ce lot), sous charge :

- `nice -n 19 npm test` : 2 192 essais, 2 186 passent, 6 échouent, 1 121 s. Les six sont ceux de la dette, et eux
  seuls : 445 (coupe de tronc contournée), 446 (vraie boucle), 563 (exploration clairsemée), 565 et 566 (famine du
  tiers lointain, graines 1 à 5 et 1 à 20), 2060 (trésor à deux nutriments, base prise à 05807ab). Aucun échec
  d'allocation de R2 : rien à rejouer.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 223 fichiers, syntaxe correcte »), 8 s.
- `nice -n 19 npm run verifier-ecran` : code 0, Le dédale gagné au tic 5 760, « tous les seuils tiennent », 10 s.
- Après l'ajout des lignes de `taches.md` et `budget.md` : `nice -n 19 node --test tests/verif-j3.test.mjs`, 22 sur 22.
- Registres : une ligne « tâche | L2 | L2-5 » dans `taches.md` ; L2-5 ajouté au Total de `batteries/budget.md`
  (aucun run de CI, 0 heure-cœur).
- Copies jetables `/home/user/l25-mut`, `/home/user/l25-avant`, `/home/user/l25-apres` ôtées (`git worktree remove`).

## 10. Corrections après contre-épreuve

La contre-épreuve (`docs/v2/j3/contre-l2-5.md`, commit 5d1ff50) renvoie le lot : D1 bloquant, D2 et D3 majeurs, m1 à
m4 mineurs. Chaque défaut a été rejoué. Pour chaque défaut réel, l'essai a été écrit d'abord, vu en échec et commis
seul, puis le code a été corrigé dans un autre commit. Les temps sont mesurés **sous charge** (4 cœurs partagés,
`nice -n 19`, deux processus lourds au plus).

### 10.1 Commits (sur `j3`, après 5d1ff50)

| Commit | Contenu |
|---|---|
| 0d46c27 | essais seuls (D1) : politique-dedale (17), le raccord ; automate-ecran-acte2 « J3-100 (L2-5, Le dédale, graine 9, décision 118 b) ». Vus en échec sur 5d1ff50 : 2 sur 29 (graine 9 perdue, fin datée, pasCoeur 74 ; aucun Appel de raccord) |
| 4b7c4d5 | code (D1) : `politique-dedale.js`, étape 5 bis, le raccord |
| 05b0434 | essai seul (m1) : carnet-acte2 (10). Il passe sur le code, qui est juste ; il échoue sous X4 (« la page de la partie suivante se marque de nouveau ») |
| b22e83f | essai seul (m2) : juger-mutation (5). Vu en échec : 1 sur 5 |
| 66d879f | code (m2) : `avecCompilation` dans `juger-mutation.mjs` ; les vingt et une sondes `mutations-*.mjs` lisent le texte muté par `compileApres` avant de le jouer |
| b5a92b4 | essais seuls (m3) : carnet-acte2 (11), et (9) refondu (sa forme d'avant est citée en commentaire). Vus en échec : 2 sur 2 |
| b6617a4 | code (m3) : `carnet.js`, `pageVue()` (la page ouverte, figée, sans copie) ; `principal.js` reprend son entrée d'une image à l'autre |
| cd8dd65 | `principal.js` : le commentaire de `optionsEcranJ2` rendu à sa ligne (b6617a4 l'avait déplacé). Commentaires seulement |
| 71d9d1d | `mutations-i5d.mjs` : le motif de M10 suit la page figée. b6617a4 l'avait rendu introuvable, et la fumée de mutations-i5d (outils-diagnostic) a échoué à la suite complète (§ 10.7) ; le motif d'avant est cité en commentaire |

### 10.2 D1 (bloquant) : 118 (b), la graine 9

**Rejoué.** À 5d1ff50, `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` rend 9 sur 10 (graine
9 perdue). Le défaut est réel.

**Cause mesurée.** Mes scripts de travail (hors dépôt) relèvent, sur la partie par gestes de la graine 9 (bruit 12,
graine du bruit 9), toutes les 120 tics, le cœur, sa longueur de sortie, le trésor et l'avance du corps. Ils comptent
aussi les corps (`composerCorps`) et les pas du cœur par cause.

- Au tic 4 119, une partie du corps se délie : un corps de 87 cellules, en avant du cœur. Le corps du cœur tombe à 97
  cellules sur 187. Sa cellule la plus avancée est à la longueur 81 de la sortie, alors que le front du corps entier
  est à 30.
- La politique mesurait l'avance (`best`) sur tout le corps. Pour elle, chaque point de passage était donc atteint, et
  aucun Appel de chemin ne partait. L'Appel de G3 repartait toutes les 60 tics ; il était atteint aussitôt, mais G3
  n'était pas tenu.
- Ensuite, d'environ 4 500 à 7 199, le cœur va et vient entre les longueurs 90 et 95, avec un trésor de 0,1 à 1,9.
  Déplacer le cœur le pousse vers la pointe de son propre corps ; la faim (`migrerCoeurs`) le ramène vers la
  nourriture.
- Pas du cœur par cause sur cette partie : commande 74, faim 25, refuge 1 (perdue au tic 7 199).
- Pendant ce temps, l'écart entre les deux corps grandit jusqu'à 22 à 30 cinquièmes (`distancesCorps`). Un Appel dans
  cet écart respecte donc la décision 42 : jamais un Appel à moins de 4 cellules (20 cinquièmes) du corps.

C'est une impasse de la politique du Scripté, comme le dit la contre-épreuve (§ 3.2 et § 7.1). Ce n'est ni une règle ni
une traduction : l'ombre inverse est sans écart.

**Correction (4b7c4d5) : l'étape 5 bis, le raccord.** Elle n'agit que pendant la marche (`memoire.deplacements > 0`,
donc jamais sous sansDeplacer ni autoCoupe) et quand l'étape 2 a encore des Appels d'étendue. Si la cellule la plus
avancée reliée au cœur (`plusAvanceeReliee`) est derrière le front du corps (`best`), la politique choisit une cellule
du chemin entre ces deux longueurs, à au moins 4 cellules du corps et à portée. Elle prend la plus éloignée du corps,
et l'Appelle en tête des Appels d'étendue.

Rien d'autre ne change : ni les données du lieu, ni les règles, ni le bruit de J3-100, ni l'aimant. Sur la graine 9
par gestes, l'Appel de raccord part au tic 4 799, en (34, 51). Au tic 5 040, le corps est de nouveau d'un seul tenant
(233 cellules sur 233).

**Mesures après la correction (sous charge).**

| Mesure | Valeur | Commande |
|---|---|---|
| Graines 1 à 10 par gestes | **10 sur 10** ; tics [5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 270, 6 620] ; refus « notion fermée » 0 ; directes 0 ; écarts d'ombre 0 ; 97 s | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` |
| Graines 11 à 20 par gestes | **10 sur 10** ; tics [6 380, 6 640, 6 220, 6 130, 6 140, 6 220, 5 990, 5 970, 5 760, 5 450], les mêmes qu'avant ; refus « notion fermée » 0 ; directes 0 ; écarts d'ombre 0 ; 94 s | `… --graines 11-20 --json` |
| Graine 9 par gestes, détail | gagnée au tic 6 270 ; pasCoeur 152 ; 0 manque ; refus autres 1 : un deplacerCoeur « cible invalide » au tic 6 180, cible bruitée ou aimantée en (111, 73) au lieu de (108, 72), toléré par le seuil | idem, ligne de la graine 9 |
| Pas du cœur par cause, graine 9 par gestes | avant : commande 74, faim 25, refuge 1 (perdue au tic 7 199) ; après : commande 152, faim 8, refuge 1 (gagnée au tic 6 270). Le Scripté de la même graine : commande 148, faim 8 | scripts de travail, hors dépôt |
| Scripté (`jouerScripte`), graines 1 à 30 | les empreintes des décisions sont identiques avant et après (diff vide) : sur ces parties, le raccord ne part jamais. J3-64 à J3-70 restent tels quels. Tics des graines 1 à 10 : [5 770, 6 130, 6 150, 5 760, 6 440, 6 230, 6 240, 5 900, 7 100, 6 230] | script de travail : `jouerScripte` sur 1 à 30, avant et après |
| Ombre inverse sur la partie par gestes (script de la contre-épreuve), graines 1 à 10 | 0 écart ; décisions [28, 25, 35, 27, 22, 28, 33, 33, 41, 38] | script de `contre-l2-5.md` § 3, rejoué |
| Banc des captures (`tools/conteneur.mjs tools/banc/dedale-l25.mjs`, préfixe `apres`, copie jetable de b6617a4) | code 0, 130 s, 8 captures, erreurs [] ; page neuve au tic 5 220, fin au tic 5 820 ; aide de 866 px pour une fenêtre de 707 px. Identique au premier passage (§ 4, § 5). Captures non versées | `nice -n 19 node tools/conteneur.mjs tools/banc/dedale-l25.mjs` |

118 (b) est tenu : 10 sur 10 de 1 à 10, 10 sur 10 de 11 à 20 (le seuil demande 9), sans refus « notion fermée » ni
commande directe.

### 10.3 D2 (majeur) : le diagnostic corrigé

Le § 3.1 et le § 7.1 donnaient la divergence du tic 1 comme cause, et parlaient d'une graine perdue faute de marge.
**Ce diagnostic était faux**, et je le retire :

- la même divergence du tic 1 existe sur les graines 1 et 6, qui sont gagnées (contre-l2-5.md, D2, cité) ;
- le bruit du seul tic 1 ne perd pas la graine 9 (contre-l2-5.md, D2 : T = 2, gagnée, cité) ;
- la partie perdue n'était pas lente, elle était bloquée. Le corps est coupé au tic 4 119. Le cœur va et vient entre
  Déplacer le cœur et la faim jusqu'au tic 7 199 : 74 pas de commande et 25 pas de faim, contre 148 et 8 au Scripté.
  La contre-épreuve compte 41 cycles identiques, sur 2 460 tics.

Les mesures du § 3.1 restent exactes. C'est leur lecture qui change. Les propositions (a), (b) et (c) du § 7.1 sont
**retirées** : aucune ne visait l'impasse. Elles sont remplacées par la correction (d) de la contre-épreuve, faite au
§ 10.2.

### 10.4 D3 (majeur) : J3-111, f68eda0

**Rejoué.** `nice -n 19 node tools/verif-j3.mjs --taches` rend `"ok": false` à 5d1ff50. La violation est « essais avant
le code », commit f68eda0 (`divergence-l25.mjs`, commis avant sa fumée c93b5ba). Le défaut est réel, et je ne l'avais
pas dit : mon § 9 citait `verif-j3.test.mjs` (22 sur 22), qui ne lit pas `ok`.

Le commit est sur `j3`. Il ne se réécrit pas (aucun push forcé), donc la violation est permanente, comme 09a7fe2. Une
nouvelle entrée de `EXCEPTIONS_TACHES` est une règle du vérificateur ; elle passe par une décision. **Je ne l'ai pas
faite** et je la porte au directeur (§ 10.8). Après mes corrections, le résultat attendu reste `"ok": false` par
f68eda0 seul. Il est mesuré au § 10.7.

### 10.5 Mineurs

- **m1 : X4 survit. Corrigé par un essai (05b0434).** carnet-acte2 (10) : la page est lue, puis la page passe à null,
  puis revient → la marque « page neuve » revient ; de même quand le rang change. Le code était juste : l'essai passe
  sur lui et échoue sous X4 (C4 au § 10.6).
- **m2 : le juge ne lisait la compilation que sous `--verifier`. Corrigé (b22e83f, puis 66d879f).**
  `avecCompilation(j, lu)` rend le jugement tel quel si le texte muté se lit ; sinon, il le dit « mutation invalide »,
  non prise, même si un essai nommé a échoué. Les vingt et une sondes appellent `compileApres` sur le texte muté avant
  de le jouer. juger-mutation (5) le vérifie : le comportement de `avecCompilation`, et le texte de chaque sonde. Les
  vingt et une sondes `--verifier` rendent le code 0.
- **m3 : `principal.js` allouait à chaque image. Corrigé (b5a92b4, puis b6617a4 et cd8dd65).** `carnet.js` gagne
  `pageVue()`, qui rend la page ouverte, figée (`Object.freeze`), sans copie ; `page()` copie toujours (carnet-acte2
  (4)). `principal.js` reprend l'objet `entreeCarnet` d'une image à l'autre et lit `pageVue()`. carnet-acte2 (9) a été
  refondu, avec sa forme d'avant citée en commentaire : l'appel lu est maintenant `entreeCarnet.rang = rangJ2;
  entreeCarnet.page = carnet.pageVue(); ecranJ2.carnet(entreeCarnet);`. carnet-acte2 (11) vérifie que `pageVue()` est
  null avant l'ouverture, puis rend le même objet figé, égal à `page()`.
- **m4 : `divergence-l25.mjs` commis avant sa fumée.** C'est D3 (§ 10.4) : rien à corriger dans le code, la violation
  est portée au directeur.

### 10.6 Mutations des corrections (copie jetable de cd8dd65, une à la fois, juge commun)

Script de travail (hors dépôt), sur le modèle des sondes : un motif unique remplacé, le texte muté lu par
`compileApres`, le fichier d'essais nommé joué (`node --test`), le jugement rendu par `avecCompilation(jugerEssais(…))`,
le fichier rendu à son texte. Copie jetable : `git worktree add --detach /home/user/l25c-essai`, à cd8dd65.

| Id | Mutation | Fichier muté | Essais | Verdict |
|---|---|---|---|---|
| C1 | le raccord ôté (`const r = -1;`) | politique-dedale.js | politique-dedale | prise, 1 sur 22 ((17)) |
| C2 | le raccord avant la marche (sans `memoire.deplacements > 0`) | politique-dedale.js | politique-dedale | prise, 2 sur 22 ((2) bis, (17)) |
| C3 | le raccord à moins de 4 cellules du corps (garde `DISTANCE_MIN_APPEL` ôtée) | politique-dedale.js | politique-dedale | prise, 1 sur 22 ((17)) |
| C4 | X4 : la lecture de la page jamais remise à zéro | ecran-j2.js | carnet-acte2 | prise, 1 sur 11 ((10)) |
| C5 | `avecCompilation` rend le jugement tel quel | juger-mutation.mjs | juger-mutation | prise, 1 sur 5 ((5)) |
| C6 | une sonde (mutations-l25) ne lit plus le texte muté | mutations-l25.mjs | juger-mutation | prise, 1 sur 5 ((5)) |
| C7 | `pageVue()` copie | carnet.js | carnet-acte2 | prise, 1 sur 11 ((11)) |
| C8 | la page ouverte non figée | carnet.js | carnet-acte2 | prise, 1 sur 11 ((11)) |
| C9 | `principal.js` : l'appel de chaque image alloue de nouveau (`{ rang: rangJ2, page: carnet.page() }`) | principal.js | carnet-acte2 | prise, 1 sur 11 ((9)) |

9 sur 9 prises (code 0), de 1 à 26 s chacune sous charge. Le raccord sous autoCoupe n'est pas une mutation à part :
`memoire.deplacements > 0` exclut déjà autoCoupe et sansDeplacer, et la garde qui le disait en plus était redondante.
Je l'ai ôtée avant le commit du code (en-tête de politique-dedale (17)).

Les mutations du lot, rejouées sur la même copie après les corrections : `nice -n 19 node
tools/sondes/mutations-l25.mjs /home/user/l25c-essai` (lancé depuis le dépôt) rend N1 à N13, **13 sur 13 prises**,
code 0. N4 à N6 sont prises par carnet-acte2 (9) dans sa forme refondue. Après 71d9d1d, sur la copie remise à 71d9d1d : `nice -n 19 node
tools/sondes/mutations-i5d.mjs /home/user/l25c-essai --seules=M10`, prise (2 sur 2). Les vingt et une sondes
`--verifier` rendent le code 0 sur le dépôt.

### 10.7 Suite complète, vérificateur, registres

Sous charge :

- `nice -n 19 npm test` à cd8dd65 (les registres pas encore commis) : 2 197 essais, 7 échecs, 1 130 s. Ce sont les six
  de la dette, plus la fumée de mutations-i5d (1356) : b6617a4 avait rendu le motif de M10 introuvable. C'est un défaut
  de mes corrections ; la fumée existait déjà et elle échouait. Le motif est corrigé seul (71d9d1d), et
  `node tools/sondes/mutations-i5d.mjs . --verifier` rend le code 0.
- `nice -n 19 npm test` à 71d9d1d : 2 197 essais, 2 191 passent, **6 échouent**, 1 155 s. Ce sont ceux de la dette, et
  eux seuls : 448 (coupe de tronc contournée), 449 (vraie boucle), 566 (exploration clairsemée), 568 et 569 (famine du
  tiers lointain), 2065 (trésor à deux nutriments, base prise à 05807ab). Leurs numéros glissent de 3 et 5 avec les
  essais ajoutés. Les essais neufs passent : politique-dedale (17), J3-100 graine 9, carnet-acte2 (9), (10) et (11),
  juger-mutation (5), et tous les verif-dedale. Aucun échec d'allocation de R2 : rien à rejouer.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 223 fichiers, syntaxe correcte »), 7 s.
- `nice -n 19 npm run verifier-ecran` : code 0, Le dédale gagné au tic 5 760, refus 0, « tous les seuils tiennent »,
  8 s.
- `nice -n 19 node tools/verif-j3.mjs --taches`, après la mise à jour de la ligne L2-5 de `taches.md` : `"ok": false`.
  La seule violation est « essais avant le code », f68eda0 (D3, au directeur). Il n'y a aucun « commit hors tâche ».
  L2-5 est en attente de sa contre-épreuve.
- Registres : la ligne « tâche | L2 | L2-5 » de `taches.md` (dernier commit 71d9d1d, avec la liste des corrections, les
  mutations et le verdict). Dans `batteries/budget.md`, L2-5 est noté « corrections comprises » au Total : aucun run de
  CI, 0 heure-cœur.
- La copie jetable `/home/user/l25c-essai` est ôtée (`git worktree remove --force`) après les mesures.

### 10.8 Au directeur

1. **118 (b) est tenu par un changement du Scripté de L2.** L'étape 5 bis, le raccord, est la voie (d) de la
   contre-épreuve. Ce n'est ni une règle ni une donnée du lieu. Sur les graines 1 à 30 du Scripté, les décisions sont
   identiques avant et après : J3-64 à J3-70 ne bougent pas. Le raccord ne joue que sur une partie dont le corps se
   coupe pendant la marche ; c'est ce qui arrive à la graine 9 par gestes. Votre accord est demandé, puisque le Scripté
   est un livrable de L2.
2. **Graine 9 par gestes : refus autres 1.** Un deplacerCoeur est refusé (« cible invalide ») au tic 6 180, sa cible
   bruitée ou aimantée tombant hors du corps. Le seuil de 118 (b) ne compte que les refus « notion fermée » ; je le
   signale.
3. **D3 : f68eda0 viole J3-111 pour toujours.** Je propose de l'inscrire à `EXCEPTIONS_TACHES`, avec la règle « essais
   avant le code » et la raison « L2-5 : sonde de diagnostic tools/sondes/divergence-l25.mjs commise avant sa fumée
   (c93b5ba), déclarée au rapport d'L2-5 ». Il faudrait l'essai d'abord : un cas de `verif-j3.test.mjs` qui attend
   `ok` sur l'historique réel, vu en échec. L'autre issue est de laisser `ok: false` et de la juger au contrôle final.
   Rien n'est fait sans décision.
4. **120 (h) et m2.** La sonde dit maintenant « mutation invalide » pour un texte muté qui ne se lit pas, à chaque
   mutation jouée. C'est la proposition 4 de la contre-épreuve, faite dans la lettre de 120 (h) (« une mutation n'est
   prise que si un essai nommé échoue »). Que le cahier le dise, c'est à vous de le décider.
5. Les propositions (a) à (c) du § 7.1 sont retirées (§ 10.3).
