# Contre-épreuve du lot C4 (tâche C4-1)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot C4. Tête éprouvée : 03ff5bd (branche j3), dans une copie
propre (`git worktree add --detach /tmp/contre-c4 03ff5bd`). L'ordre essai puis code est rejoué dans des copies jetables
(une par commit d'essai). Les mutations sont faites dans deux copies jetables de 03ff5bd. Toute durée est prise au
conteneur, sous charge (4 cœurs partagés), sous `nice -n 19`, avec au plus 2 processus lourds à la fois.

Pièces lues :
- cahier du J3 : § 0.15 et § 0.8 (décisions 4 et 12 adoptées), critères J3-11, J3-13, J3-14, J3-15 et J3-19, § 2.1
  (voies de verdict), § 3.5 (contrats de fichiers de la partie 1) et partie 1 § 5.5 (le Worker), DA-13 ;
- lot-c4.md ;
- le diff f714362..03ff5bd, ligne à ligne.

**Verdict : tenu.** Chaque critère que l'auteur porte comme atteint se reproduit :
- J3-13 (b) et (c) ;
- J3-14 (c), sous Node et sous Chromium ;
- J3-15 (a) à K = 2 ;
- J3-15 (b) ;
- J3-19 point 3 ;
- le repli de la décision 12.

Ce qu'il porte comme non atteint se reproduit aussi :
- J3-13 (a) : même nombre d'essais des deux côtés, mais les six essais de la dette échouent ;
- J3-15 (a) à K = 1 : dépassé ;
- J3-14 (a) et (b) : au directeur.

Aucun défaut bloquant ni majeur. Trois défauts mineurs (m1 à m3). Le lot est partiel, comme il le déclare : la séance du
J2 n'est pas portée dans le fil, et le défaut reste `?fil=0` (E1).

## 1. Ce qui est reproduit

| Point | Commande | Constat |
|---|---|---|
| npm test | `time nice -n 19 npm test` à 03ff5bd (13 min 20 s ; charge 1,16 à la fin) | 1 886 essais, 1 880 passent, 6 échouent : n° 407 et 408 (coupe de tronc contournée, vraie boucle), 521 (exploration clairsemée), 523 et 524 (les deux famines du tiers lointain), 1789 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Ce sont les six de la dette nommée, sans intermittent R2. En CI, à la même tête, runs 49053940916 (poussée) et 49053944074 (demande de fusion), jobs 150889309321 et 150889319320, journaux lus par `gh api` : chacun donne `# tests 1886`, `# pass 1880`, `# fail 6`, avec les mêmes six numéros |
| vérificateur | `nice -n 19 npm run verifier` | code 0, « vérification : 209 fichiers, syntaxe correcte » ; de même en CI |
| registres | `node tools/verif-j3.mjs --taches` ; `--registre --cahier <cahier du J3>` ; `--criteres-md` dans la copie | `--taches` : 0 violation, C4-1 attend sa contre-épreuve. `--registre` : ok, 114 critères (8 passe, 17 en cours, 1 echoue, 88 a faire). `--criteres-md` : criteres.md se régénère à l'identique |
| J3-13 (a) | `time nice -n 19 node tools/tests-fil.mjs --comparer --json` (32 min 55 s ; charge 1,93 au départ, 1,69 à la fin) | 198 fichiers. Dans le fil : 1 886 essais, 1 880 passent, 6 échouent. Sur le fil principal : 1 886 essais, 6 échecs. `memeNombre: true`, `ecartsParFichier: []`. Les six échecs sont les mêmes des deux côtés, ceux de la dette (coupe.test.mjs × 2, emergence.test.mjs × 3, tresor.test.mjs × 1). « 0 échec dans les deux » n'est pas tenu : le critère reste en cours, comme le registre le dit |
| Décision 4 | idem | 980 s dans le fil contre 995 s sur le fil principal, rapport 0,985 (l'auteur : 974 contre 994 s, 0,98). Le rapport est sous le double : aucune restriction à `verification.yml` |
| J3-13 (b) | `time nice -n 19 node tools/conteneur.mjs tools/banc/fil-logique.mjs --requete mute --largeur 400 --hauteur 300` (3 min 13 s ; charge 1,46 avant, 1,57 après) | 9 empreintes sur 9 égales entre le Worker de module (`?fil=1`), le fil principal (`?fil=0`) et Node. Ce sont les seize premiers chiffres du rapport, à l'identique (graine 1 : ae0d10b40d319204, 704d23882bd0e944, 9182428a845f81fe ; graine 2 : 6982a2362b84b704, 3f257f5d761018e8, 3dad6bb3692a627d ; graine 3 : 32c2720c9d4138ae, 2ac6f58c3f25d3ea, 13704b0a08d1d4e7). `egal: true`, aucune erreur de page, aucun `filIndisponible` |
| J3-13 (c) | tests/frontiere.test.mjs | 16 sur 16. La fermeture des imports de fil-logique.js comprend partie.js, fantome.js et monde.js |
| J3-19 (3) | tests/fil-logique.test.mjs | 9 sur 9 : la trame du Worker est égale octet par octet à chaque tic de 300 (colonie, K = 2, graines 1 à 3) ; c'est vrai aussi par avancer(n) |
| J3-14 (c), Node | `time nice -n 19 node tools/perf.mjs --fil --scene grandCorps --K 2 --cellules 5000` (2 min 23 s ; charge 0,98 → 2,06) | paires 1,355 ; 0,987 ; 1,044 ; 0,975 ; 1,021, **médiane 1,021** (l'auteur : 1,010) ; 5 000 cellules à la fin de chaque mesure ; « tenu sous charge » (≤ 1,15). La première paire (fil principal mesuré en premier) dépasse 1,15 dans les deux passes, la mienne et celle de l'auteur ; la médiane l'écarte |
| J3-14 (c), Chromium | `FIL_RATIO=5 nice -n 19 node tools/conteneur.mjs tools/banc/fil-logique.mjs --requete mute --largeur 400 --hauteur 300` (15 min 20 s ; charge 1,77 → 1,21) | paires 0,968 ; 0,907 ; 0,878 ; 0,898 ; 0,944, **médiane 0,907** (l'auteur : 0,922) ; 5 000 cellules ; tenu sous charge |
| J3-15 (a), K = 2 | `time nice -n 19 node tools/cout-entrelace.mjs --base <61fcf38 extrait par git archive> --scene grandCorps --essais 9` (charge 1,44 à 2,03) | base 6,935 ms, j3 7,230 ms, **4,26 %** (l'auteur : 5,13 %) ; ≤ 10 % : tenu. 61fcf38 est bien la tête de `j2` (DA-13) |
| J3-15 (a), K = 1 | `… --scene reference-tic --essais 9` (charge 2,01 à 2,09) | base 0,219 ms, j3 0,239 ms, **8,75 %** (l'auteur : 7,99 %) ; > 2 % : dépassé. 539 cellules au dernier tic dans les deux arbres, comme au rapport |
| J3-15 (b) | tests/alloc-rares.test.mjs, essais « J3-15 (b) » | 2 sur 2 (colonie, tics 2 000 à 5 000 ; grandCorps, tics 2 000 à 3 000) |
| « Mêmes valeurs » de 5afc87f | script hors dépôt : partie colonie de 3 000 tics avec Retenue aux crans 0 puis 1 et transport au cran 4, graines 1 à 3, à 1a8f960 (avant) et à 03ff5bd | empreintes égales (1992960441, 527374807, 1862574122 des deux côtés). Les deux formes de `plafonnerRetenue` rendent la même valeur (`plafond / d` si `d > plafond`, sinon 1) |
| E6 (au directeur) | la fenêtre de grandCorps ramenée aux tics 600 à 1 200 dans une copie jetable | « tissusPassifs : 2 appels sur 60 allouent (540800 octets en tout) » (l'auteur : 540 808) : le cas existe, hors de la fenêtre de l'essai |
| Repli (décision 12) | essai « repli (décision 12) » de fil-logique.test.mjs | passe : si la fabrique lève ou si le fil reste muet 100 ms, le mode passe à `local` et l'événement `filIndisponible` est publié ; `fil=0` garde le fil principal |
| E3 (au directeur) | lecture de `creerLecteur` (src/interface/lecteur-trame.js) | une place est cherchée par identité de tampon (`places[k].tampon !== tampon`). Un tampon transféré revient comme un objet neuf, donc `prendrePlace` crée une place neuve à chaque trame reçue en mode fil. Constat exact |

## 2. Ordre essai puis code, rejoué

Chaque commit d'essai seul a été extrait dans une copie jetable et son essai joué seul :

- 61ca5a2 : grand-corps échoue (« does not provide an export named 'sceneGrandCorps' ») ; code à 92ddf92.
- 87e765e :
  - fil-logique échoue (« Cannot find module …/src/jeu/portail.js ») ;
  - frontiere : 16 essais, 1 échec (« J3-13 (c) … ») ;
  - code à 4416e2b.
- 2e69057 : la fumée de tests-fil échoue (outil absent) ; code à 653d2f5.
- aa5f057 : l'essai « fil-node importé depuis un autre Worker » échoue (« le Worker ne sort pas en 20 s : un port reste
  ouvert ») ; code à 653d2f5.
- a103018 : pilote-fil échoue (« Cannot find module …/src/jeu/pilote-fil.js ») ; code à bd5f9bc.
- a2a16f9 : la fumée de perf --fil échoue (« perf : option inconnue --fil ») ; code à a8c2d5a.
- 963ce1b : la fumée de cout-tic échoue (« Cannot find module …/tools/cout-tic.mjs ») ; code à 9a79abb.
- 1a8f960, essai d'allocation, joué sur le code d'avant 5afc87f : ce sont les mutations A1 et A2 du § 3, qui rendent les
  deux messages cités par le commit.

Aucun commit de code ne touche `tests/`, et aucun commit d'essai ne touche autre chose. Le diff des essais n'a aucune
ligne retirée (`git diff --numstat f714362 03ff5bd -- tests/` : six fichiers, que des ajouts) : aucun essai affaibli,
renommé ni retiré.

## 3. Mutations

Elles sont faites dans des copies jetables de 03ff5bd, une à la fois. Les essais nommés sont joués seuls, sous
`nice -n 19`.

| Mutation | Genre | Essais | Résultat |
|---|---|---|---|
| S1 : `prochaineDecision` calcule avec `tic − reste` au lieu de `reste − tic` (pilote-fil.js) | signe | pilote-fil | prise, 3 sur 5 |
| O1 : derrière une avance bloquée (aucun tampon libre), les messages suivants qui ne sont pas des avances passent devant (fil-logique.js, `vider`) | ordre | fil-logique | prise, 1 sur 9 (« 3 tampons tournent … ») |
| E1 : le tampon de la partie n'est pas rendu à la partie après sa copie dans le tampon de transfert (`rendreTrame` ôté de `avancer`, fil-logique.js) | oubli d'état | fil-logique ; pilote-fil | prise, 3 sur 9 (J3-19 (3) deux fois, 3 tampons) ; 2 sur 5 et le fichier |
| E2 : `nouvelle` ne remet pas à null le fantôme et la jumelle de la partie d'avant (fil-logique.js) | oubli d'état | fil-logique | **survit**, 0 sur 9 (m2) |
| T1 : le dernier octet de la trame transférée est altéré | J3-19 (3) | fil-logique | prise, 4 sur 9 |
| R1 : le repli ne publie pas `filIndisponible` (portail.js) | décision 12 | fil-logique | prise, 1 sur 9 |
| F1 : `typeof window` dans fil-logique.js | J3-13 (c) | frontiere | prise, 1 sur 16 |
| A1 : le taux de repousse repassé en argument de `repousser` (forme d'avant 5afc87f) | J3-15 (b) | alloc-rares, essais J3-15 | prise, 1 sur 2 : « lieu : 3000 appels sur 3000 allouent (48000 octets en tout) », le message du commit 1a8f960 |
| A2 : la division du plafond faite au seul plafond atteint (forme d'avant 5afc87f) | J3-15 (b) | idem | prise, 1 sur 2 : « transport : 179 appels sur 3000 allouent (216576 octets en tout) », environ 1 210 octets par appel. Le commit dit 1 216 octets par tic pendant 179 tics : c'est le même cas |

Le cahier ne nomme aucune mutation aux critères J3-13, J3-14, J3-15 et J3-19. Le script des mutations est hors du dépôt
(un remplacement de texte par mutation, vérifié unique avant d'être posé).

## 4. Lecture du diff

- **Données des lieux et règles** : aucun fichier de `src/logique/lieux/` n'est touché. Dans `src/logique/`, il y a deux
  changements :
  - `sceneGrandCorps` : une scène de mesure nommée par le cahier (J3-14, § 3.5). Sa construction est celle de
    `sceneDisqueNourri` : murs hors du disque, gisement inépuisable, cellules nourries ;
  - `retenue.js` : deux réécritures sans changement de valeur (§ 1).
  Aucune règle neuve.
- **Écran et état logique** : en mode fil, la page lit `pilote.etat()`, `pilote.mesures()` et la trame, jamais le monde.
  `info().cellules` compte `vue.proprio` dans la trame. Les essais de la frontière passent.
- **Portail** : il porte l'API de partie.js en asynchrone, sauf `campagne`. Cette absence est déclarée : la séance du J2
  n'est pas portée (lot-c4.md § 3, point 1).
- **Messages du § 5.5** : `creer`, `avancer {n}`, `commande`, `instantane`, `restaurer`, `fantome` ; trames transférées ;
  3 tampons ; le fil attend sans tampon libre. Le tout est essayé.
- **Relevés** : les nombres de l'auteur se retrouvent dans mes passes et en CI : 1 886 essais, les six numéros, les neuf
  empreintes, 539 cellules, 540 808 octets à 8 octets près. Ses temps diffèrent des miens comme deux passes sous charge :
  J3-14 (c) 1,010 contre 1,021 et 0,922 contre 0,907 ; J3-15 (a) 5,13 contre 4,26 % et 7,99 contre 8,75 %. Les verdicts
  sont les mêmes.
- d90c66f (référence de K = 1 jouée par le joueur prototype, E5) et b151321 (une image par seconde au banc, E4) sont du
  code d'outil sans essai propre. La fumée de 963ce1b couvre déjà la sortie K = 1 de cout-tic. Les deux sont déclarés en
  écarts.

## 5. Défauts

Aucun bloquant, aucun majeur.

- **m1 (relevé inexact dans E2).** lot-c4.md § 4, E2, dit que pour les essais refondus avant leur code, « chaque message
  cite l'ancienne forme ». C'est vrai pour a103018 (pilote-fil) et pour 2b44b56 (banc). Ce ne l'est pas pour 61ca5a2
  (grand-corps : `org.coeurs` devenu `org.etat.coeurs`) ni pour 87e765e (fil-logique : test des 3 tampons, taille lue
  après transfert), dont les messages ne disent rien de la refonte. Les essais n'ont jamais été poussés dans leur ancienne
  forme, et aucun n'est affaibli dans l'historique. Attendu : corriger E2, ou citer l'ancienne forme au registre des
  tâches.
- **m2 (mutation E2 survivante).** Aucun essai ne garde la remise à zéro du fantôme et de la jumelle quand une nouvelle
  partie est créée dans le fil. Avec la mutation, après un second `creer`, `fantome.resultat()` rend le résultat de la
  partie d'avant au lieu de null, et `fantome.ecrire()` écrit un fantôme périmé dans la trame de la nouvelle partie.
  Le mode local remet ces deux états à null. Attendu : un essai qui crée deux parties de suite dans le fil et lit
  `fantome.resultat()` (null), à faire au lot qui porte la séance du J2 dans le fil.
- **m3 (fenêtre de J3-15 b choisie après échec).** La première forme de l'essai de grandCorps (tics 600 à 1 200)
  échouait. La fenêtre a été portée aux tics 2 000 à 3 000 avant le commit. C'est la fenêtre des essais existants (J2-43
  b), le cas est déclaré (E6) et je le reproduis. Mais le seuil « 0 octet alloué par tic » ne vaut aujourd'hui qu'après
  2 000 tics de chauffe. Attendu : une décision du directeur sur la fenêtre, ou la correction de tissusPassifs proposée
  par l'auteur.

## 6. Au directeur (repris du rapport et vérifiés)

1. **J3-14 (a) et (b)** : à mesurer au banc et au substitut (commandes au lot-c4.md § 5). Au conteneur, seul (c) se
   reproduit.
2. **J3-15 (a) à K = 1** : 8,75 % dans ma passe, contre 2 % de seuil (7,99 % pour l'auteur). C'est dépassé dans les deux
   passes, à 18 à 20 µs par tic. Avec la lettre du cahier (« la scène de référence à K = 1 », sans joueur), l'auteur
   donne 6,19 % : dépassé aussi. À trancher : chercher l'étape en cause, ou relever le seuil.
3. **E1** : le cahier (§ 3.5) fait passer principal.js par portail.js, avec `?fil=0` en repli. Le défaut reste `?fil=0`
   tant que la séance du J2 n'est pas portée.
4. **E3** : le lecteur alloue une place par trame reçue en mode fil (constat exact, § 1).
5. **E6 et m3** : la désoptimisation de tissusPassifs aux premiers tics de grandCorps (reproduite, 540 800 octets).
6. **Dette J3-11** : non mesurée au substitut, datée J4 au registre.
7. **`filIndisponible` au carnet** : le texte n'est pas écrit (relevé du lexique d'abord).

## 7. Heures-cœur (local, non compté au plafond)

| Travail | Durée et `time` |
|---|---|
| npm test | 13 min 20 s ; 39 min 0 s utilisateur + 1 min 34 s système |
| tests-fil --comparer | 32 min 55 s ; 76 min 34 s + 3 min 1 s |
| bancs Chromium (J3-13 b, FIL_RATIO=5) | 3 min 13 s et 15 min 20 s (processus de la carte non compté par `time`) |
| perf --fil, cout-entrelace (2 scènes), mutations, essais seuls | ≈ 25 min de processus |

En tout, environ 2,8 heures-cœur sous charge, sur le conteneur. Aucun run de CI demandé : les deux runs lus sont ceux de
la poussée de 03ff5bd.
