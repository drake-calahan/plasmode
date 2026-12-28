# Contre-épreuve du lot R « rivales et Azur » : second passage (jalon 2, cahier § 7.1 et § 7.4)

Agent : **contre-epreuves** (P13, § 0.3 ; décision 40). Je n'ai codé aucun des lots 0a, 0b, R et E.

Objet : la tête de j2-rivales à **3b461eb** (base 1b9b754). Ce passage juge les corrections faites après le premier passage
(9e5616e, verdict « renvoyé », dont le texte est dans l'historique de ce fichier) : 454794b (essais d'abord), 9780b2f
(code) et 3b461eb (rapport, § 10 de lot-r.md). Il relance aussi tous les critères du lot.

Copie propre : `git -C /home/user/plasmode-j2r worktree add --detach /tmp/contre-j2-r 3b461eb`. Une seconde copie jetable,
/tmp/contre-j2-r-hist, sert à l'historique et aux mutations : chaque fichier muté y est restauré par `git checkout --`
après les essais. Hors de ce fichier, rien n'a été modifié dans le dépôt du lot. Toutes les durées sont mesurées sur la
machine cloud partagée, **sous charge** (charge de 4,4 à 8 sur 4 cœurs pendant la contre-épreuve, d'autres processus node à
100 %). Elles n'ont pas valeur de verdict (§ 8, P12).

## Verdict : **renvoyé**, pour le seul J2-12 g / J2-43 c

Les trois défauts majeurs du premier passage sont corrigés. J'ai reproduit D1, D2 et D3 avant et après la correction, avec
les essais de l'auteur et avec mes propres scripts. Les critères J2-12 e et J2-12 f, non reproduits au premier passage,
sont maintenant reproduits. Il ne reste aucun défaut bloquant ou majeur.

Un seul critère porté n'est pas reproduit : **J2-12 g / J2-43 c** (au plus 1 ms par décision). Sous charge, la moyenne
est de 1,0337 ms et le pire des médianes de 1,1228 ms ; l'outil marque lui-même la mesure invalide (charge 6,7) et
`tenu: false`. Ce critère ne peut se juger que dans la fenêtre P12, qui n'a pas de date au conteneur. Le lot ne peut pas
le rendre seul. Je propose au directeur ceci : ouvrir P12 pour `nice -n 19 node tools/perf.mjs --rivale` (le seul geste
qui reste), et dire si le seuil se juge sur le pire des médianes (lecture de l'outil) ou sur le p99. Si la mesure calme
passe, le lot est tenu sans autre retour.

Restent quatre défauts mineurs, détaillés au § 5 : D4, ouvert et au directeur ; N1 et N2, des trous d'essai trouvés par
mutation ; D9r, l'allocation résiduelle.

## 1. Verdict par critère

| Critère | Verdict | Ce que j'ai exécuté et constaté |
|---|---|---|
| J2-12 a, scène reference, souche 2, graines 1 à 20, 6 000 tics | **tenu** | `nice -n 19 node tools/azur.mjs --graines 1-20 --T 6000` (16 s) : `ticsBoucleTotal 0, naissancesDeuxArcs 0, tenu true`. Le code de la règle n'a pas changé depuis le premier passage (diff 9e5616e..3b461eb : azur.js absent). Réserve : D4, toujours ouvert. |
| J2-12 a (essai, graine 1, 600 tics) et b | **tenu** | azur.test.mjs : 7/7. |
| J2-12 c (pouls de 60 tics, décision au tic ≡ 2o) | **tenu** | Essais verts. etapeRivales (regles.js) n'a pas changé depuis le premier passage. |
| J2-12 d (U à la main, agit si et seulement si max U > 0, départage) | **tenu** | Essais « U calculé à la main… », « départage… » et « agit si et seulement si… » verts. utilite et choisirCandidat n'ont pas changé. Ma mutation d'ordre M2' (le tri de `garder` inversé) fait échouer 3 essais (§ 3). |
| J2-12 e (une cellule cachée ne change aucune décision), avec les structures | **tenu** | Mon script (`d1.mjs`, scène de `perf --rivale`, 2 000 cellules contre 5 000, 40 passes, 20 décisions de suite) compare 6 changements cachés à la base : (40, 82) ôtée ; (101, 82) ôtée ; trois cellules du tronc ôtées ; (100, 84) ôtée ; une brindille cachée ajoutée ; un bloc caché de 450 cellules ajouté. Sur 3b461eb, les 20 décisions sont égales à la base dans les 6 cas (`6,22,93,1,464,18,93,0`, U 299,64, 22 coupes candidates). Sur 9e5616e, le même script trouve le défaut : (40, 82) ôtée donne `6,54,93,…` au lieu de `6,46,93,…`, et deux cas font 18 coupes au lieu de 19. Le cas `cycle_par_cachees` (`d1b.mjs`, un cycle du joueur fermé par 15 cellules cachées) est égal à la base sur le code. L'essai neuf de l'auteur passe, et il échoue sur 454794b. Réserve : N1. |
| J2-12 f (télégraphe 60 tics avant l'effet, revalidé, refus publié) | **tenu** | Morsure, Poussée et sort : essais verts. **Coupe étrangère** : l'essai neuf « télégraphe de coupe étrangère… » est vert. Il vérifie tEffet = tic + 60, les deux bouts gardés, pas de seconde coupe pendant l'attente, le refus « hors territoire » publié quand le territoire tombe, et aucun refus quand la coupe reste acceptable. Il passait déjà sur 454794b (le chemin existait, l'essai manquait), et l'auteur le dit. L'effet de la coupe reste la souche neutre de 0a (palier 2 absent) : seul le télégraphe est à R, et il tient. |
| J2-12 g / J2-43 c (une décision ≤ 1 ms) | **non reproduit** | `nice -n 19 node tools/perf.mjs --rivale` (protocole D10, 3 exécutions × 250 décisions) : Azur 5 000, joueur 2 000 (écart D11 du premier passage corrigé), K = 2, 37 Ponts du joueur à la passe dont 20 vus, 40 candidats dont 22 coupes. Moyenne **1,0337 ms**, p99 1,0702, pire 1,1228 ; charge 6,72 puis 6,74 ; `valide: false, sousCharge: true, tenu: false`. Hors P12, la mesure ne vaut pas verdict. |
| J2-11 (restriction des cibles à H ≤ −5) | **tenu** | L'essai de la Morsure est vert. Coupes, sur la scène de perf à H = −5 : 4 coupes, (20, 93), (28, 93), (36, 93) et (44, 93), les 4 plus proches du cœur (36, 70) (`d1.mjs`, colonne coupesH5). Sur 9e5616e : 3 coupes, (44, 93), (52, 93) et (60, 93) (D8 reproduit puis corrigé). L'essai neuf échoue sur 454794b et passe sur 9780b2f. Ma mutation de signe M1 le fait échouer. |
| J2-10 e (sort d'un cœur à merci) | **tenu** | Quatre cas verts : dévore, épargne, merci levée avant tEffet, et la prise qui fait basculer le sort. La mutation du signe de g_R (D5) fait maintenant échouer l'essai neuf (1 échec), alors qu'au premier passage elle survivait (16/16). |
| Tâche 5 : la chauffe ne touche pas la partie | **tenu** | Mon script `chauffe.mjs` (partie de référence, graine 7, joueur du prototype, 2 000 tics, jouée deux fois dans un même processus, la première juste après la chauffe) donne la même empreinte 2907435657 (192 cellules) sur 3b461eb, sur 9e5616e et sur la base 1b9b754, qui n'a pas de chauffe. Genres chauffés : 4, 5, 3, 6, 8, 2, 7. La chauffe neuve des Ponts vus (9780b2f) ne change donc pas la partie. |
| Tâche 6 : symétrie à b = 0 ; diagnostic à b = 0,15 | **tenu** | Essais verts. `nice -n 19 node tools/symetrie.mjs --b 0.15 --T 600` : premier écart discret au tic 48, flottant au tic 1 ; au tic 600, 144 cellules hors miroir, écart 0,9367, 77 cellules contre 76 (les valeurs du rapport). `--b 0 --sans-bruit --tolerance 1e-12 --T 50` : premier écart discret au tic 5 (décision au tic ≡ 2o, au directeur). |
| Tâche 0 : cause du biais de position | **tenu (publié comme non trouvé)** | Le rapport est corrigé : « cause non trouvée », le pavage de blocDe n'est plus qu'une piste (lot-r.md, § 1 l. 12-14, § 7 l. 144-147, § 10.2), et le directeur tranche (décision 38). J'ai rejoué `nice -n 19 node tools/biais-position.mjs --b 0` : graines 1 à 70, pOuest 0,5143 (36/70) ; graines 71 à 140, pOuest 0,5714 (40/70). Ce sont les valeurs de l'auteur. pointes.js et biais-position.mjs n'ont pas changé depuis le premier passage, qui avait reproduit 114/200 = 0,57 et 105/200 = 0,525 au pavage symétrique. |
| npm test : seuls les 4 échecs de la dette | **tenu** | `nice -n 19 npm test` sur 3b461eb (364 s) : 770 essais, 766 réussis, 4 échecs, 0 annulé, 0 sauté, 0 todo. Les 4 échecs sont les noms de la décision 31 (essais 143, 202, 203, 739). L'essai d'allocation de l'écran (essai 196) passe. |
| npm run verifier | **tenu** | « vérification : 146 fichiers, syntaxe correcte ». |

## 2. Historique : chaque test avant son code

Chaque fichier d'essai a été lancé sur le commit d'essai puis sur le commit de code, dans la copie jetable
(`node --test tests/<f>.test.mjs`) :

| Tâche | Essai | Sur l'essai | Code | Sur le code |
|---|---|---|---|---|
| 1 | 64cc145 | 0/1 (import) | 709b1ae | 7/7 |
| 2 | d6ce68e | 0/1 (import) | 64fa339 | 10/10 |
| 3 | 976cd94 | 0/1 (import) | 3dd21de | 10/10 |
| 4 | 5977cb2 | 0/1 (import) | ce25e0c | 13/13 |
| 5 | 09f2097 | 0/1 (import) | 776bfdb | 14/14 |
| 6 | 79d96e1 | 15/16 | ff985ee | 16/16 |
| Corrections | 454794b | rivale et estimateurs : 30/33. Échouent : « estimer recalcule d_r… », « avec les structures… J2-12 e » et « à H ≤ −5, les coupes candidates… » | 9780b2f | rivale, estimateurs et azur : 40/40 |

L'ordre tient. 454794b ne touche que tests/ (2 fichiers ; la seule ligne ôtée est la ligne d'import, élargie). 9780b2f ne
touche aucun essai (src/logique/regles.js, rivales/estimateurs.js, rivales/rivale.js, tools/perf.mjs). 3b461eb ne touche
que le rapport. Sur tout le lot (1b9b754..3b461eb), tests/ ne reçoit que trois fichiers neufs, et aucun essai du J1 n'est
touché. Les écarts D6 et D7 du premier passage sont maintenant dits dans le rapport (§ 10.2), et l'historique n'est pas
réécrit : je le constate sans en faire un défaut nouveau. Parmi les essais neufs, deux passaient déjà sur 454794b (le
télégraphe de coupe étrangère et la Morsure en attente). Deux autres ne mordent que sous mutation (la prise qui fait
basculer le sort et l'état déclaré). L'auteur le dit exactement ainsi, et je l'ai vérifié (§ 3).

## 3. Mutations

Aucun test du J1 n'a été refondé par R : il n'y a pas de preuve de refonte à refaire. Voici les mutations de l'auteur
(preuves des essais neufs), puis les miennes. Chacune est faite dans la copie jetable à 3b461eb, sur le fichier restauré
ensuite.

| # | Mutation | Essais lancés | Résultat |
|---|---|---|---|
| A (auteur, D1) | Tarjan **et** les morceaux lisent les cellules cachées (`revele[w] === 0` ôté des deux tests de voisine de `pontsVus`) | rivale | **3 échecs** (J2-12 e avec les structures, télégraphe de coupe, restriction des coupes) |
| A'' (la même, au Tarjan seul) | `revele[w] === 0` ôté du seul parcours de Tarjan | rivale ; mon `d1b.mjs` | **0 échec : survit** (22/22). Sur mon cas `cycle_par_cachees`, la décision change (`6,30,93,…` au lieu de `6,22,93,…`, 21 coupes au lieu de 22) : voir N1 |
| B (auteur, D8) | Filtre d'acceptabilité remis après le tri | rivale | **1 échec** (restriction des coupes) |
| C (auteur, D10) | estimer reprend le cache de d_r sans session | estimateurs, rivale | **1 échec** (d_r périmé) |
| D2a (auteur) | `rivale: false, prise: 0` ôtés de etatOrganismeJ2 | rivale | **3 échecs**, dont l'état déclaré de R |
| D2b (auteur) | `prise: 0` seul ôté | rivale | **3 échecs** |
| D2c (auteur) | `x1, y1, acte` ôtés des lignes de télégraphe | rivale | **1 échec** (état déclaré de R) |
| D5 (auteur) | sort : `+ w[3] * sortie[1]` → `- w[3] * sortie[1]` | rivale | **1 échec** (la prise fait basculer le sort) |
| M1 (signe, à moi) | Clé de distance au cœur des coupes : `(mx - hx)` → `(mx + hx)` | rivale, estimateurs | **1 échec** (restriction des coupes) |
| M2' (ordre, à moi) | `garder` garde les plus lointaines (les deux comparaisons de clé inversées) | rivale, estimateurs | **3 échecs** (restriction Morsure, restriction coupes, symétrie des décisions) |
| M3 (oubli d'état déclaré, à moi) | `rivale: false` seul ôté de etatOrganismeJ2 | rivale, etat, jumelle, sauvegarde (69 essais) | **1 échec** (état déclaré de R) |
| M2 (ordre, à moi, en plus) | `echeances` jouées après le calcul des candidats, et non avant | rivale, estimateurs, azur (40 essais) | **0 échec : survit**. Voir N2 |
| M3b (état non déclaré, à moi, en plus) | agir écrit `org.etatJ2.dernierTic` | rivale, etat, jumelle, sauvegarde, trame-j2 (79 essais) | 0 échec. **Sans effet** : monde.js copie et hache etatJ2 en entier (`partiesJ2`, `copie(org.etatJ2)`), donc un champ ajouté à etatJ2 entre dans l'empreinte, l'instantané et la restauration. Ce n'est pas un état caché |

Les trois mutations demandées (M1 signe, M2' ordre, M3 oubli d'état déclaré) échouent chacune sur au moins un essai. Deux
mutations plausibles de plus, A'' et M2, survivent : ce sont les défauts N1 et N2.

## 4. Lecture du diff (9e5616e..3b461eb, ligne à ligne)

Fichiers lus : regles.js, rivales/estimateurs.js, rivales/rivale.js, tools/perf.mjs, les deux fichiers d'essai et le § 10
de lot-r.md.

- **Déterminisme.** Aucun Date, performance ni Math.random dans src/logique/rivales/ (grep). `pontsVus` parcourt
  `Q.liste`, dont l'ordre dépend de l'histoire, y compris des cellules cachées. Mais ce qu'il rend n'en dépend pas : les
  points d'articulation sont une propriété du graphe, la cellule la plus proche est départagée par indice, la corde va de
  l'indice le plus petit au plus grand, et le tri passe par `garder` avec un départage par indice. Mon script le confirme :
  6 changements cachés, mêmes décisions.
- **État caché.** La session de d_r (`monde.travail.estim.session`) est un état de travail hors de l'état déclaré. Elle
  est ouverte et fermée dans une même décision (`try … finally invaliderEstimateurs`), et `estimer` recalcule hors
  session. Elle ne survit pas à une décision. `T.morceau` n'est jamais remis à zéro, mais il n'est lu qu'à l'indice qu'on
  vient d'écrire. Les réserves `disc` et `coupe` sont remises à zéro à l'entrée (cellules vues de la liste) et à la sortie
  (cellules découvertes).
- **Allocations.** Les tableaux de Tarjan (12 tableaux de N entrées) et les 7 commandes en réserve sont alloués une fois
  par monde. Il n'y a pas de fermeture par tic dans `pontsVus`. Le reste est mesuré par mon script `alloc.mjs` (tas
  utilisé sur 100 décisions, `--max-semi-space-size=128`, sous charge) : **1 193 à 1 218 octets par décision** sur
  3b461eb, contre 1 811 à 1 820 sur 9e5616e (l'auteur annonce 1 178 à 1 187 et 1 786 à 1 825). Voir D9r.
- **Essais affaiblis, seuils recalés.** Aucun : 9780b2f ne touche aucun essai, et le seuil de J2-12 g (1 ms) n'a pas
  bougé. L'outil de perf juge maintenant sur le pire des médianes D10, et non plus sur le p99 de toutes les décisions. Ce
  n'est pas un relâchement (le pire est plus sévère que le p99), mais c'est une lecture que l'auteur soumet au directeur.
- **Lecture des cellules cachées.** Le graphe de Tarjan et les morceaux ne lisent que `revele` ; les bouts de la corde
  sont pris sur des cellules vues. La décision ne lit plus `lireStructures` du joueur. `nourrie` lit `gis[g].reste`, le
  reste réel d'un gisement révélé : c'est la même lecture que l'Appel de gisement du § 3.10.8 (« reste_g »).
- **Définition du « Pont vu ».** Une cellule de coupe compte si sa composante vue contient, hors d'elle, une cellule
  nourrie. Comme toute cellule de coupe sépare la composante, cela revient à « sa coupe isole un gisement du reste », lu
  au mot près. Mais c'est plus large que la passe des structures, qui ne coupe que des liaisons entre extrémités : la base
  d'une brindille sans gisement compte aussi. Ce Choix est signalé au directeur (§ 10.4, point 1). Je le relève sans en
  faire un défaut, puisque le cahier ne définit pas le « Pont visible ».
- **regles.js.** La condition morte `structures.chauffe !== false` est ôtée, sans autre changement (D10).

## 5. Défauts

### Premier passage : ce qui est corrigé

| Défaut | Gravité | État | Preuve (ce que j'ai exécuté) |
|---|---|---|---|
| D1 (J2-12 e faux avec les structures) | majeur | **corrigé** | `d1.mjs` sur 9e5616e : décision changée par (40, 82), et 18 coupes au lieu de 19 sur deux cas ; sur 3b461eb : 6 changements cachés, 20 décisions égales. L'essai neuf échoue sur 454794b et passe sur 9780b2f. La mutation A fait échouer 3 essais. |
| D2 (état déclaré non gardé) | majeur | **corrigé** | Mutations D2a, D2b, D2c et M3 : chacune fait échouer l'essai « état déclaré du lot R ». |
| D3 (cause du biais donnée pour démontrée) | majeur | **corrigé** (rapport) | lot-r.md dit « cause non trouvée », et le pavage n'est plus qu'une piste ; 36/70 et 40/70 rejoués (§ 1). |
| D5 (g_R jamais décisif) | mineur | **corrigé** | Mutation du signe : 1 échec. |
| D6, D7 (essais vus échouer, essais touchés par du code) | mineur | **dits** au rapport | L'historique n'est pas réécrit ; l'essai complémentaire passe. |
| D8 (3 coupes au lieu de 4) | mineur | **corrigé** (lecture au directeur) | 4 coupes sur la scène de perf ; mutation B : 1 échec. |
| D10 (d_r périmé ; option morte) | mineur | **corrigé** | L'essai neuf échoue sur 454794b ; mutation C : 1 échec ; condition morte ôtée (lu). |
| D11 (joueur de 1 876 cellules, champ jugé sur le p99) | mineur | **corrigé** | `perf --rivale` : joueur 2000, protocole D10. |
| D9 (objets de commande créés à chaque décision) | mineur | **en partie** | Commandes en réserve (lu). Il reste environ 1,2 Kio par décision : voir D9r. |
| D4 (anneau fermé par deux naissances du même tic) | mineur | **ouvert, au directeur** | L'auteur l'a reproduit et refuse de corriger sans règle (le cahier ne dit pas sur quel état la règle se juge ; croissance.js est à 0a). Le code d'Azur n'a pas changé : le constat du premier passage tient. |

### Défauts de ce passage

#### N1 — mineur — l'essai de J2-12 e ne voit pas Tarjan lire les cellules cachées
- Fichier : tests/rivale.test.mjs, essai « avec les structures et des coupes candidates, ôter une cellule cachée du joueur
  ne change aucune décision (J2-12 e) ». Le code est juste (src/logique/rivales/rivale.js, `pontsVus`).
- Constat : la mutation A'' (`revele[w] === 0` ôté du seul parcours de Tarjan, ligne 313) laisse rivale.test.mjs vert
  (22/22). Dans la scène de l'essai, aucune cellule vue n'est sur un cycle fermé par des cellules cachées, donc lire les
  cachées ne change aucun point d'articulation. Le rapport (§ 10.1) écrit que « faire lire à Tarjan les cellules cachées
  du joueur fait échouer l'essai ». C'est vrai seulement si les deux tests de voisine sont mutés (mutation A).
- Reproduction : dans la copie jetable, `python3 muter.py src/logique/rivales/rivale.js "if (proprio[w] !== q ||
  revele[w] === 0 || !ouvert(monde, v, d)) continue;" "if (proprio[w] !== q || !ouvert(monde, v, d)) continue;" 1`, puis
  `node --test tests/rivale.test.mjs` : 22/22. Mon cas `cycle_par_cachees` (scène de perf, une veine du joueur de (20, 88)
  à (15, 88), (15, 96) et (18, 96), ses 15 cellules rendues cachées à Azur) : sur le code, la décision est égale à la base
  (`6,22,93,1,464,18,93,0`) ; sous A'', elle devient `6,30,93,1,464,26,93,0`, avec 21 coupes au lieu de 22.
- Attendu : l'essai de J2-12 e contient un cas où des cellules cachées ferment un cycle à travers des cellules vues (la
  pénombre est permanente : une partie vue un jour, puis hors de portée, le permet). A'' doit alors le faire échouer.

#### N2 — mineur — l'ordre « revalider les échéances, puis décider » n'est gardé par aucun essai
- Fichier : src/logique/rivales/rivale.js, `decider` (première ligne : `echeances(monde, org, T)`).
- Constat : la mutation M2 (échéances jouées après le calcul des candidats) laisse rivale, estimateurs et azur verts
  (40/40). Dans cet ordre, la décision du tic d'effet est calculée sur un monde où la commande télégraphiée n'est pas
  encore partie. Le genre en attente est encore exclu (`enAttente`), et le jeton que la Morsure va prendre est encore
  compté libre. L'essai « une Morsure au plus reste en attente » passe dans les deux ordres. Le cahier ne fixe pas cet
  ordre (§ 3.10.8 : « À tEffet, la commande est revalidée »).
- Reproduction : `echeances(monde, org, T);` déplacé juste avant `const choix = choisirCandidat(L, n)`, puis `node --test
  tests/rivale.test.mjs tests/estimateurs.test.mjs tests/azur.test.mjs` : 40/40.
- Attendu : le directeur fixe l'ordre, et un essai le garde. Proposition : garder l'ordre du code (revalider d'abord, puis
  décider sur le monde où la commande est partie), avec un essai à tEffet qui vérifie qu'une nouvelle Morsure peut être
  télégraphiée au tic même de l'effet (effet à tEffet + 60).

#### D9r — mineur — il reste une allocation par décision
- Mesure (`alloc.mjs`, sous charge) : 1 193 à 1 218 octets par décision sur la scène de perf. D'après le profil de
  l'auteur, ce sont des nombres mis en boîte et l'événement telegraphe. Le § 8 veut « aucun objet créé par tic hors des
  événements ». Une rivale décide un tic sur dix, soit environ 120 octets par tic.
- Attendu : jugé par tools/alloc.mjs à J2-43 b (lot L, seuil 256 octets par tic en moyenne). Il n'y a pas d'essai à seuil
  ici, et l'auteur le dit.

## 6. Au directeur

1. **J2-12 g / J2-43 c** : ouvrir la fenêtre P12 pour `nice -n 19 node tools/perf.mjs --rivale`, et trancher la lecture
   du seuil (pire des médianes D10, ou p99). Sous charge, la moyenne est de 1,03 ms et le pire de 1,12 ms. Si la mesure
   calme est au-dessus, les pistes de l'auteur s'appliquent (d_r une fois par pouls, recherche bornée aux cibles ; profil :
   d_r 0,50 ms et candidats 0,37 ms).
2. « Pont visible du joueur » lu sur les cellules vues (Choix de l'auteur) : c'est la lecture qui tient J2-12 e. Cette
   définition est plus large que la passe des structures (la base d'une brindille sans gisement compte, § 4). À confirmer.
3. D8 (les 4 plus proches parmi les coupes acceptables), D4 (règle d'Azur rejugée à l'application de chaque naissance) et
   N2 (ordre des échéances) : les propositions sont ci-dessus.
4. Tâche 0 : cause du biais non trouvée, piste publiée. La décision 38 demande que le directeur tranche avant les mesures
   d'Azur.
5. Les points 2 à 11 du § 9 de lot-r.md restent ouverts. Je ne les ai pas rejugés, sauf la décision au tic ≡ 2o (écart au
   tic 5 à b = 0, reproduit).

## 7. Commandes exécutées

- `git -C /home/user/plasmode-j2r worktree add --detach /tmp/contre-j2-r 3b461eb` ; copie jetable /tmp/contre-j2-r-hist
  (454794b, 9780b2f, 9e5616e, 1b9b754, les 12 commits des tâches 1 à 6, puis 3b461eb pour les mutations).
- `nice -n 19 npm test` (364 s, sous charge) ; `npm run verifier`.
- `node --test tests/{azur,estimateurs,rivale}.test.mjs` sur chaque commit d'essai et de code (§ 2).
- `nice -n 19 node tools/azur.mjs --graines 1-20 --T 6000` ; `nice -n 19 node tools/perf.mjs --rivale` ;
  `nice -n 19 node tools/symetrie.mjs --b 0.15 --T 600` et `--b 0 --sans-bruit --tolerance 1e-12 --T 50` ;
  `nice -n 19 node tools/biais-position.mjs --b 0 --graines 1-70` (36/70) et `--graines 71-140` (40/70).
- Mutations : `muter.py` (remplacement d'un motif, contrôle qu'il existe), puis les essais nommés au § 3, puis
  `git checkout -- src tools`.
- Scripts à moi, au bloc-notes et hors du dépôt : `d1.mjs` et `d1b.mjs` (J2-12 e sur la scène de perf : 8 changements
  cachés, 20 décisions, coupes à H = −5) ; `chauffe.mjs` (empreinte de la partie de référence avec et sans chauffe) ;
  `alloc.mjs` (octets par décision).
