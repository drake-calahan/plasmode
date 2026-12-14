# Lot L2-5 du J3 : les restes de l'écran du Dédale (décisions 118, 119 et 120, § 0.23)

Base : `j3` = ea9583a (la contre-épreuve d'I3b). Points traités, dans l'ordre du cahier (§ 0.23, 121.1) : 118 (b), le
cœur ; 118 (a), (f), (g), (h) ; 119 (b), (c), (e), (g), (i), (j) ; 120 (b), (h). Les données et les règles du lieu ne
changent pas. Tous les temps sont mesurés au conteneur (4 cœurs partagés, `nice -n 19`, deux processus lourds au plus),
**sous charge**.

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
