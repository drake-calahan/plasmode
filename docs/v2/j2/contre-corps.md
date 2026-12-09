# Contre-épreuve du lot corps (0a, 0b, R et E sur j2)

Deux passages, le plus récent d'abord : la seconde contre-épreuve (j2 à a46976a, après les corrections), puis la
première (j2 à 8eefa77), gardée telle quelle ; ses numéros de défauts sont ceux que la seconde reprend.

## Seconde contre-épreuve (j2 à a46976a, 09/12)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E, ni aucune des corrections jugées ici.

- Branche jugée : **j2 à a46976a**. Commits jugés : `git log 5c685a6..a46976a`, soit les 15 commits des deux correcteurs
  (49273f0 à 1f1f88e) et le rapport docs/v2/j2/lot-corps.md (a46976a).
- Portée : les 13 défauts de la première contre-épreuve (plus bas), et de nouveau chaque critère porté des § 7.2 à § 7.5
  que ces commits touchent, avec la suite entière.
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps a46976a`. Deux copies jetables :
  - `/tmp/contre-j2-corps-bis`, pour rejouer chaque essai sur son commit puis sur le commit de code qui le suit, puis
    comme charge (`npm test` en boucle) pendant la série R2 ;
  - `/tmp/contre-j2-corps-mut`, pour les mutations et les mesures de structures avant et après. Chaque fichier y est
    remis par `git checkout` après l'essai (`git status --short` vide à la fin).
- Scripts, dans le scratchpad de la session (`contre-corps2/`) : `suite.sh` (`npm test` en sept tranches), `muter.sh` et
  `mutations.sh` (une mutation par `perl`, vérifiée appliquée, essais lancés, fichier remis), `r2.sh` (série R2 sous
  charge), `poussees.mjs` (Poussées d'Éveil, graines 1 à 10).
- **Toutes les mesures sont sous charge** : 4 cœurs partagés, tout sous `nice -n 19`, charge relevée de 0,3 à
  6,6. Aucun temps de ce document n'a valeur de verdict.

### Verdict : **renvoyé**

Le rapport des correcteurs est exact sur tout ce que j'ai rejoué :
- la suite donne **1 143 essais, 1 130 réussis, 13 échecs**, les 13 noms du rapport ;
- les trois paires essai puis code (798261b puis 201e66f ; 452a48c puis 7c58150 ; 94fba3e puis 30339d6) sont dans le
  bon ordre, et chaque essai échoue sur son commit et passe sur le code qui le suit ;
- les huit mutations des correcteurs que j'ai rejouées (A1 à A8) sont toutes prises, et mes quatre mutations aussi (un signe, un
  ordre, deux oublis d'état, dont un état déclaré) ;
- la passe des structures est identique avant et après la décision 60 (même md5 que le rapport) ;
- `npm run verifier` passe.

Les défauts 3, 5, 6, 7, 10, 11, 12 et 13 sont levés. Le lot n'est pas rendu pour autant, parce que des critères portés
restent non reproduits :
1. **J2-43 b** (budget d'allocation du tic seul sur contact et duelMiroir) : mesuré à la lettre du cahier depuis 7c58150,
   il manque, et il fait un échec neuf dans `npm test` (défaut 14). Le remède est déjà écrit dans la décision 59 (« se
   chauffe par une vraie partie à structures ») et dans le Choix 77 : il n'attend pas d'arbitrage.
2. **J2-01 c, J2-01 d, J2-02 a** (contact) : au directeur, par la décision 55 (défaut 2).
3. **Ligne Éclaireuse de la décision 45** : au directeur, la prémisse de la ligne manque (défaut 8).
4. **Cinq régressions du pavage centré** : au directeur, par la décision 53 (défaut 9).
5. **Décision 60** : pas tenue à la lettre : dans ma série de 30 reprises sous charge, l'essai R2 de base (« une partie neuve ») échoue une fois, à une signature neuve (« médiane 16 octets par passe sans événement ») ; la décision demande 30 sur 30, deux fois (défaut 4).

`npm test` échoue sur 13 essais : les 4 de la dette du J1 et 9 autres, chacun avec sa cause nommée. C'est le but de la
stabilisation du 08/12 au soir pour 8 d'entre eux, qui attendent un arbitrage ; le neuvième (J2-43 b) est un manque du
lot.

### Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps2/suite.sh` : `find tests -name "*.test.mjs"` (133 fichiers), sept tranches, `nice -n 19 node --test --test-reporter=tap`, de 21 à 94 s par tranche, charge 0,3 à 4,7 | **1 143 essais, 1 130 réussis, 13 échecs, 0 sauté, 0 à faire, 0 annulé.** |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 165 fichiers, syntaxe correcte » |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` (à 7c58150, même outil qu'à a46976a) | contact, tics 2 000 à 7 000, 45 naissances et 44 morts : **43 872 octets pour un seuil de 16 384, manqué** ; duelMiroir, 131 naissances et 308 morts, 72 événements du corps et 17 des structures : **57 528 octets pour 40 992, manqué**. 0 ramassage. Dans la suite, l'essai du budget lit 49 440 octets sur contact : le chiffre varie d'un lancement à l'autre (le rapport : 46 504), le verdict non. |
| J2-43 b, désoptimisations | `nice -n 19 node tools/desopt.mjs --scene contact\|duelMiroir --tics 6000` | 0 et 0 après le tic 1 000. |
| J2-02 a | `nice -n 19 node tools/percee.mjs --json` | **0 percée sur 20** (force 0, r0 1, kC 0,1, souche 2, paroi 1). |
| Structures identiques (décision 60) | `nice -n 19 node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9` à 94fba3e puis à a46976a, `md5sum` de la sortie | **05307f7f0ca18ae2a7fbad3e729cb74d** les deux fois (le chiffre du rapport). Troncs, lecture stricte : 2/25 = 0,08 (obstacle) ; scène jeu : 2/28 (J2-19 b, seuil 0,2). |
| Poussées d'Éveil (défaut 5) | `node contre-corps2/poussees.mjs` : `casEveil(g, { pousser: true, tics: 1200 })` pour g de 1 à 10 | Poussées par graine : 0, 2, 2, 2, 1, 1, 0, 1, 1, 0 ; partTresor = poussee / construit sur les dix ; graine 1 : 19 refus. |
| Série R2 | `contre-corps2/r2.sh` : les quatre essais d'allocation de structures-moteur (« une partie neuve », isthmes, cheminsChanges, noyaux), 30 fois de suite, avec `npm test` en boucle dans la copie bis | **29 reprises sur 30 sans échec**, charge 3,2 à 6,6. isthmes, cheminsChanges et noyaux : 30 sur 30. « une partie neuve » : 29 sur 30, échec à la reprise 12 (charge 5,30), « médiane 16 octets par passe sans événement ». |

Les 13 échecs de la suite :
- dette du J1 (décision 31) : « la coupe d'une vraie boucle… (5 graines) », les deux famines (graines 1 à 5, 1 à 20),
  « trésor : à deux nutriments… (graines 1 à 3) » ;
- pavage centré (décision 53) : cœur repu, J1-04a à 3 organismes, coupe de tronc contournée, délié de la contre-épreuve,
  exploration clairsemée ;
- contact (décision 55) : J2-01 c (« le bord capillaire a perdu 0 cellules en 10 pouls ») et J2-01 d (« la veine imposée
  a été au contact pendant 0 tics sur 1 200 ») ;
- décision 45 : « Éclaireuse : l'allèle change le tic » ;
- J2-43 b : « alloc contact : 49440 octets pour un seuil de 16384, 0 ramassage ».

Sont verts dans la même suite : restaurerPartie versionEtat 1, les deux tresor-croissance, marques fait 9, les deux
essais neufs de J2-05, J2-13 après une mort par contact, J2-15 (règle), l'aperçu de Rétracter, la fenêtre du tic seul,
R2 noyaux et la sélection après copie.

### Verdict par défaut de la première contre-épreuve

| Défaut | Verdict | Constat |
|---|---|---|
| 1. npm test hors de la dette | **non levé** | 9 échecs hors de la dette au lieu de 10 : trois levés (versionEtat 1, tresor-croissance, fait 9), un entré (J2-43 b, défaut 14). Chacun a sa cause écrite. |
| 2. J2-01 c, J2-02 a | **non levé** (au directeur) | Rouge et 0 percée sur 20. La décision 55 renvoie la grille au directeur ; aucun geste n'est laissé au lot. |
| 3. J2-01 d vide | levé | L'essai tient la veine à 400 (`tenirVeine`) et exige au moins un tic de la veine au contact : il est maintenant rouge pour la cause de J2-01 c (0 tic sur 1 200). Nom et seuil inchangés. L'essai est plus strict, pas plus faible. |
| 4. décision 60 | **non levé** | noyaux : l'essai neuf échoue à 94fba3e (« 264 passes sans événement sur 264 allouent encore après la 300e (205152 octets en tout) ») et passe à 30339d6 ; ma mutation E2 (le cumul de masse du noyau n'est plus remis à 0) en fait tomber quatre. Ma série : 29 sur 30, avec un échec neuf de l'essai R2 de base (voir la série R2). La signature 225 sur 264 du rapport ne revient pas chez moi, mais le rapport l'a vue 2 fois sur 30 après la correction. |
| 5. tresor-croissance | levé, avec un reste mineur | Une seule cause est écrite : le pavage (vert au demi-pavage de 0277494, rouge dès c8c7827), ce que j'avais mesuré. La mutation de l'auteur est prise. Reste (défaut 15) : les graines 1 à 3 ne viennent pas du cahier. |
| 6. J2-05, J2-13, J2-15 | levé | Quatre essais neufs, verts ; chacun tombe sous la mutation de son commit (A3, A4, A5, A6 plus bas). |
| 7. fait 9 | levé, à confirmer | L'essai pose `evolution.exploration`, le nom déclaré ; il tombe si marques.js lit `exploratrice` (A7). La décision 42 b ne parle que de matiereOrganisme : le nom reste à confirmer par le directeur. |
| 8. ligne Éclaireuse | **non levé** (au directeur) | Rouge. L'essai voisin de la place sans joueur passe ; son commentaire mesure déjà la prémisse (0 à 2 exploratrices sur 63 à 87 pointes dans la partie du joueur scripté). Le § 8 interdit de retirer ou d'affaiblir la ligne : au directeur. |
| 9. pavage | **non levé** (au directeur) | Les cinq restent rouges ; la décision 53 en fait des régressions publiées. |
| 10. aperçu de Rétracter | levé | 798261b échoue (1 sur 13 de rendre et apercu-retracter), 201e66f passe (13 sur 13). L'aperçu tire la résorption de tauTissu (décision 54) ; ma mutation S1 (signe de la série) en fait tomber deux. |
| 11. sélection après copie | levé | L'essai de 1f1f88e tombe sous E2 (A8). |
| 12. doc de grandeursRetracter | levé | `git show 49024c2` : un commentaire seul. |
| 13. alloc sur duelMiroir | levé | 452a48c échoue (« alloc contact : fenêtre du tic seul nommée »), l'outil de 7c58150 mesure les tics 2 000 à 7 000, où le monde vit (131 naissances, 308 morts sur duelMiroir). Ma mutation O1 (ordre des deux mesures inversé) fait tomber l'essai. |

### Verdict par critère porté (ce que ces commits touchent)

| Critère | Verdict | Constat |
|---|---|---|
| J2-01 a, b, e, f (0a) | tenu | Verts dans la suite. |
| J2-01 c, d ; J2-02 a (0a) | **non reproduit** | Voir les défauts 2 et 3. |
| J2-05 (0a) | tenu | 8 essais de poussee.test verts, dont les deux neufs. |
| J2-06 et l'aperçu (0a, décisions 54 et 57) | tenu | rendre et apercu-retracter : 13 sur 13. |
| J2-13 (0a) | tenu | 10 essais de matiere-acte1 verts ; A5 en fait tomber trois, dont le neuf. |
| J2-43 b, désoptimisations (0a) | tenu | 0 et 0. |
| J2-43 b, allocation (0a) | **non reproduit** | Défaut 14. |
| J2-15, règle (0b, décision 58) | tenu | L'essai neuf est vert et tombe sous A6 (« facteurLampe rend 1 »), avec deux essais de J2-14. Il juge la règle (signe des deux termes), non le seuil de 8 à 12 % de J2-15, qui est à L. |
| J2-19 b (0b) | tenu | 0,08 (obstacle) et 2/28 (jeu), seuil 0,2. |
| R2 et décision 60 (0b) | **non reproduit** | Voir la série R2. |
| J2-29, fait 9 (E) | tenu | marques.test vert ; A7 le fait tomber. |
| Décision 45, ligne Éclaireuse (0a pour E) | **non reproduit** | Défaut 8, au directeur. |
| Versions d'état (§ 3.8, restaurerPartie versionEtat 1) | tenu | Refondu (voir la lecture du diff), vert ; A1 et E1 le font tomber. |
| Lot R (§ 7.4) | tenu | Aucun commit jugé ne touche ses fichiers (`git diff --stat 5c685a6 a46976a`) ; rivale, azur et estimateurs sont verts dans la suite. |

### Les essais précèdent-ils le code ?

`git log -p 5c685a6..a46976a` : trois commits changent du code exécuté (201e66f, 7c58150, 30339d6), et chacun suit son
essai, commis seul. 49024c2 ne change qu'un commentaire.

| Essai | Code | Sur l'essai | Sur le code |
|---|---|---|---|
| 798261b (rendre.test) | 201e66f (rendre.js) | 1 échec sur 13 | 13 sur 13 |
| 452a48c (perf-j2, fenêtre du tic seul) | 7c58150 (tools/alloc.mjs) | 1 échec (« fenêtre du tic seul nommée ») | fenêtre 2 000 à 7 000, monde vivant ; vert dans la suite |
| 94fba3e (structures-moteur, noyaux) | 30339d6 (tissus.js, travail.js) | 1 échec (264 sur 264, 205 152 octets) | vert |

Les autres commits n'ajoutent ou ne refondent que des essais, sur un code qui tient déjà la règle. Pour chacun, la
preuve qu'il n'est pas vide est la mutation qui le fait tomber (tableau suivant).

### Mutations

Toutes dans la copie mut, par `contre-corps2/mutations.sh` ; chaque fichier est remis après l'essai.

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| A1 (b17e4fe) : le prélèvement compté croît avec lui-même | coeur.js:223 | jumelle | prise : versionEtat 1 |
| A2 (21b546d) : partTresor = poussee / (construit + 1) | tools/tresor-croissance.mjs | tresor-croissance | prise |
| A3 (b9db29a) : repu ne tombe plus sous 0,9 du plafond | coeur.js:178 | poussee | prise : « le puits se rallume sur un cœur repu » |
| A4 (b9db29a) : télégraphe de 0 tic | rivales/donnees.js | poussee | prise : « une Poussée d'Azur montre son épingle 60 tics avant » |
| A5 (7beb067) : toutes les racines du transport à 0 | transport.js:310 | matiere-acte1 | prise : 3 échecs, dont « au tic qui suit une mort par contact » |
| A6 (babbf76) : facteurLampe rend 1 | observateur.js:50 | observateur | prise : J2-15 (règle) et deux essais de J2-14 |
| A7 (49273f0) : marques.js lit `exploratrice` | evolution/marques.js:115 | marques | prise : fait 9 |
| A8 (1f1f88e = E2 d'avant) : sélection non refaite après une copie | structures/installation.js:61 | structures-suivi | prise : « un monde copié (jumelle)… » |
| **S1, signe** (à moi) : `terme *= y / n` dans unMoinsExpMoins | rendre.js | rendre, apercu-retracter | prise : 2 échecs (J2-06 aperçu, décision 57) |
| **O1, ordre** (à moi) : pour contact et duelMiroir, la partie entière mesurée avant le tic seul (`if (!disque)`) | tools/alloc.mjs | perf-j2, « le tic seul se mesure… » | prise |
| **E1, oubli d'état déclaré** (à moi) : l'empreinte saute accusFlux (`partiesJ2`) | monde.js:434 | jumelle, partie | prise : versionEtat 1 et « état déclaré neuf : chacun compte dans l'empreinte… » |
| **E2, oubli d'état** (à moi) : le cumul de masse du noyau (`X.masseNoyau[0]`) n'est plus remis à 0 à chaque noyau | structures/tissus.js | structures-moteur, structures, structures-suivi | prise : 4 échecs, dont l'isthme dessiné et deux essais R2 |

### Série R2 sous charge (décision 60)

Le script `r2.sh` enchaîne 30 lancements de quatre essais de structures-moteur :
- « une partie neuve : la passe alloue au plus 1 Kio par passe sans événement… » (R2 du § 0.2) ;
- « … quand aucun compilateur ne compile isthmes », « … cheminsChanges » (décision 60) ;
- « … quand aucun compilateur ne compile noyaux » (94fba3e).

Pendant ce temps, `npm test` tourne en boucle dans la copie bis (à a46976a), et la charge reste de 3,2 à 6,6.

Résultats sur 30 reprises :
- isthmes, cheminsChanges, noyaux : **30 sur 30** chacun ;
- **« une partie neuve » : 29 sur 30.** À la reprise 12 (charge 5,30) : « médiane 16 octets par passe sans
  événement », `16 !== 0`. C'est la médiane qui tombe : plus de la moitié des passes sans événement allouent 16 octets,
  un nombre mis en boîte par passe. Cette signature n'avait été vue ni dans ma première série (60 sur 60 pour cet essai)
  ni dans celle du rapport (28 sur 30, deux échecs à 225 sur 264 sur isthmes et noyaux).

La décision 60 demande 30 sur 30 sous charge, deux fois. Ni ma série (29 sur 30) ni celle du rapport (28 sur 30) ne la
tiennent. Je n'ai pas cherché la fonction : ce n'est pas le rôle de la contre-épreuve. L'essai est dans `npm test` : la
suite peut échouer hors de la dette sans changement de code.

### Lecture du diff (5c685a6..a46976a, src/ et tools/ : 5 fichiers, +63 −18 ; tests/ : 11 fichiers, +264 −21)

- **Déterminisme.**
  - unMoinsExpMoins (rendre.js) n'utilise que + − × ÷ : réduction par moitiés jusqu'à y ≤ 1/16 (au plus 60), série de
    Taylor d'ordre 12, puis k mises au carré. Elle sert à l'aperçu, côté page, hors du tic.
  - noyaux (tissus.js) : la somme se fait dans le même ordre (cellule dépilée, `X.masseNoyau[0] += m[i]`, Float64), et
    `lourd` vaut la comparaison faite après la dernière cellule, donc celle de la somme entière, comme
    `mk >= seuilNoyau`. `areteVive` rend 0 pour NaN comme `!(D > 0)`. La sortie de stabilite-structures est identique à
    l'octet.
- **Allocations.** `X.masseNoyau` est un Float64Array(1) alloué une fois par Travail ; areteVive et ajouterMasseNoyau ne
  rendent que des entiers. Aucune fermeture ni aucun objet neuf dans le tic.
- **État caché.** Aucun : masseNoyau est un tampon de travail remis à 0 à chaque noyau (E2 le garde).
- **Essais affaiblis, seuils recalés.**
  - restaurerPartie versionEtat 1 : refondu selon la règle d'un essai qui cède (§ 8), ancien et nouveau cités, nom
    inchangé. Il compare l'état relu à la partie rejouée hors d'accusFlux, état déclaré du J2 que l'état du J1 n'a pas ;
    il garde le littéral du tic 600 (1552108506), vérifie que les accusFlux croissent des mêmes pas de 600 à 1 200, et lit
    l'empreinte du tic 1 200 dans le journal réenregistré (`empreintes[1]` = 2326382651, minute 2). A1 et E1 le font
    tomber. Je le tiens pour une refonte, non un affaiblissement.
  - J2-01 d : plus strict (veine tenue, contact exigé).
  - aperçu de Rétracter : seuil tiré de la décision 54, ancien titre et ancienne formule cités.
  - tresor-croissance : « au moins une Poussée à la graine 1 » devient « au moins une Poussée sur les graines 1 à 3, et
    sur chacune partTresor = poussee / construit, au plus 40 S par Poussée ». Le critère qu'il porte (décisions 37 et 46)
    ne demande pas de Poussée ; il nomme les graines 1 à 10, pas 1 à 3 (défaut 15).
  - fait 9 : seul le nom du compte change ; assertions inchangées.
  - Aucun seuil n'est recalé sur le code.
- **tools/alloc.mjs.** Pour les trois scènes menées par partie.js (disque, contact, duelMiroir), le tic seul se mesure
  maintenant sur les tics 2 000 à 7 000, puis la partie entière sur 7 000 à 12 000. Deux conséquences, sans défaut pour
  le cahier : la mesure de la partie entière de duelMiroir porte à son tour sur un monde mort (« mesure 1 : 0 naissances,
  2 morts ») ; elle ne juge rien, J2-43 b se lisant sur le tic seul. Les essais du J1 qui lancent alloc.mjs (tic.test,
  scènes partie et explo) gardent l'ordre d'avant.

### Défauts

1. **Majeur. `npm test` échoue sur 9 essais hors de la dette (décision 31).**
   - Reproduction : `contre-corps2/suite.sh`, 13 échecs (liste plus haut).
   - Constat : chacun a sa cause nommée. Huit attendent un arbitrage (défauts 2, 8 et 9) ; le neuvième est le défaut 14.
   - Attendu : vos arbitrages, et le défaut 14 corrigé.
2. **Majeur, au directeur. Contact : J2-01 c, J2-01 d et J2-02 a manqués.**
   - Reproduction : `npm test` (0 cellule pour 10 ; 0 tic de la veine au contact sur 1 200) et
     `node tools/percee.mjs --json` (0 percée sur 20).
   - Attendu : l'arbitrage de la grille de lot-0a.md (décision 55).
4. **Majeur. Décision 60 : la passe alloue encore sous charge, à une signature neuve.**
   - Reproduction : `contre-corps2/r2.sh` (30 reprises des quatre essais d'allocation de structures-moteur, `npm test`
     en boucle à côté). Reprise 12, charge 5,30 : « une partie neuve… » échoue, « médiane 16 octets par passe sans
     événement ». Le rapport, lui, a vu 2 fois sur 30 la signature 225 sur 264 (12 256 octets).
   - Attendu : 30 sur 30 sous charge, deux fois (décision 60), ou votre arbitrage de la proposition du rapport (porter le
     remède de la décision 60 à preparer, tableau, evenementsReseau et rangerTroncons). La lecture « aucune fonction
     d'une fois par passe ne dépend de sa propre compilation » est la lettre de la décision (« quel que soit l'état du
     compilateur ») : elle me semble ne demander aucun arbitrage, seulement le travail.**
8. **Majeur, au directeur. Décision 45, ligne Éclaireuse.**
   - Reproduction : `npm test`, branchements, « Éclaireuse : l'allèle change le tic ».
   - Attendu : votre décision sur la proposition des correcteurs (retirer la ligne de l'essai « largeur du front », que
     l'essai de la place sans joueur couvre, ou la jouer dans la place sans joueur). C'est un changement d'essai que seul
     le directeur peut autoriser (§ 8).
9. **Majeur, au directeur. Les cinq régressions publiées du pavage centré** (cœur repu, coupe de tronc, délié,
   exploration, J1-04a). Reproduction : `npm test`. Attendu : votre arbitrage (décision 53).
14. **Majeur. J2-43 b : le tic seul manque son budget d'allocation sur contact et duelMiroir.**
    - Reproduction : `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact --chauffe 2000 --tics 5000 --profil 0`
      : 43 872 octets pour 16 384 ; duelMiroir : 57 528 pour 40 992. L'essai « J2-43 b : le tic seul tient son budget… »
      est rouge dans la suite (49 440 octets sur contact).
    - Cause, selon le rapport : des fonctions d'une fois par seconde ou par passe compilées après le tic 2 000
      (recompterGisement vers 2 600, releverGisements vers 4 250, d'autres vers 5 000). Je ne l'ai pas rejouée.
    - L'essai était vert à 5c685a6 parce que l'outil mesurait les tics 7 000 à 12 000 (défaut 13) : ce n'est pas une
      régression du code, c'est un manque que la mesure juste montre.
    - Attendu : le budget tenu sans le relâcher (décision 59). La décision 59 et le Choix 77 (« chauffe des chemins rares
      neufs au chargement, sur une petite scène ») permettent déjà la proposition (a) du rapport : chauffer ces fonctions
      par une vraie partie, ou leur appliquer le remède de la décision 60. Elle ne demande pas d'arbitrage. La
      proposition (b) (juger « après au moins 2 000 tics » sur une autre fenêtre) changerait la lecture du cahier : elle
      seule est au directeur.
15. **Mineur, à confirmer. tresor-croissance joue les graines 1 à 3**, que le cahier ne nomme pas (la décision 37 dit
    « graines 1 à 10 » pour la publication).
    - Reproduction : `node contre-corps2/poussees.mjs` : sur les graines 1 à 10, 7 ont au moins une Poussée, et partTresor
      = poussee / construit sur les dix. L'essai tiendrait donc aussi sur 1 à 10.
    - Attendu : votre confirmation, ou les graines 1 à 10 de la décision 37.

Les défauts 3, 5, 6, 7, 10, 11, 12 et 13 de la première contre-épreuve sont levés (tableau plus haut).

### Au directeur

1. **Contact** (défaut 2) : la grille de la décision 55, dans lot-0a.md.
2. **Pavage** (défaut 9) : les cinq régressions. La proposition des correcteurs est de les garder rouges sous leur nom et
   d'autoriser une refonte de scène pour le délié et J1-04a.
3. **Éclaireuse** (défaut 8) : la ligne de l'essai « largeur du front ».
4. **J2-43 b** (défaut 14) : rien à trancher pour la voie (a), déjà permise ; seule la voie (b) serait votre décision.
   Je propose (a).
5. **Décision 60** (défaut 4) : deux signatures sous charge restent (la mienne : médiane 16 octets, 1 sur 30 ; celle du rapport : 225 sur 264, 2 sur 30). Je propose de renvoyer 0b pour porter le remède de la décision 60 aux autres fonctions d'une fois par passe, comme le rapport le propose, puis de rejouer deux séries de 30.
6. **À confirmer** : le nom `evolution.exploration` du fait 9 ; la refonte de versionEtat 1 hors d'accusFlux (je la tiens
   pour conforme au § 8) ; les graines 1 à 3 de tresor-croissance (défaut 15).
7. **Proposition** : renvoyer 0a pour le défaut 14, et 0b pour le défaut 4 (et pour le défaut 14 si la chauffe touche la
   passe des structures). Après vos arbitrages 1 à 6, une contre-épreuve courte rejouera la suite, les mutations
   ci-dessus et deux séries R2.

## Première contre-épreuve (j2 à 8eefa77, stabilisation du 08/12 au soir)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E.

- Branche jugée : **j2 à 8eefa77**. Commits jugés : `git log --first-parent e1299c1..8eefa77`, soit la fusion de
  j2-structures (b05bef2) et les 52 commits qui la suivent, jusqu'à 8eefa77.
- Portée : les critères portés des § 7.2 à § 7.5, lus avec les décisions 52 à 62 (§ 0.10).
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps 8eefa77`. Deux autres copies jetables ont servi, au même
  commit :
  - `/tmp/contre-j2-corps-bis`, pour rejouer chaque commit d'essais sur son propre code, puis comme charge (`npm test` en
    boucle) pendant la série R2 ;
  - `/tmp/contre-j2-corps-mut`, pour les mutations et pour l'attribution au pavage. Chaque fichier y est remis par
    `git checkout` après l'essai.
- Les scripts sont dans le scratchpad de la session (`contre-corps/`) :
  - `suite.sh` lance `npm test` en six tranches ;
  - `muter.sh` applique une mutation par `perl`, vérifie que le fichier a changé, lance les essais et remet le fichier ;
  - `pavage.sh` remet le pavage parti de x = 0 dans la copie mut et rejoue les essais tombés ;
  - `mesures.sh` lance desopt, alloc, percee et le biais ;
  - `r2.sh` lance la série R2 sous charge ;
  - `empreinte.mjs` relève l'empreinte et un haché des pistes du joueur.
- **Toutes les mesures sont sous charge.** La machine cloud a 4 cœurs partagés ; tout tourne sous `nice -n 19`, et
  `uptime` relève une charge de 0,3 à 7,1. Aucun temps de ce document n'a valeur de verdict.

### Verdict : **renvoyé**

Le rapport de l'auteur est exact sur tout ce que j'ai rejoué :
- la suite donne les **mêmes 14 échecs**, nom pour nom ;
- chaque essai neuf échoue sur le code d'avant et passe sur le sien ;
- les refontes de J2-06 et de la marque de perf.mjs sont prises par leurs mutations ;
- desopt donne 0 et le budget d'allocation est tenu sur contact et duelMiroir ;
- la sauvegarde figée se refait octet pour octet ;
- les structures sont identiques avant et après la décision 60.

Mes trois mutations (un signe, un ordre, un oubli d'état) sont toutes prises. Le lot n'est pourtant pas rendu :

1. **`npm test` échoue sur 14 essais, dont 10 hors de la dette** (décision 31). Chacun a une cause nommée, sauf
   tresor-croissance : sa cause est mal établie (défaut 5).
2. **Des critères portés restent manqués** :
   - J2-01 c, J2-02 a (décision 55, au directeur) ;
   - J2-01 d, refondu vert, mais vide : il ne peut pas échouer sur la règle qu'il porte (défaut 3) ;
   - J2-29, avec le fait 9 ;
   - la ligne Éclaireuse de la décision 45 ;
   - la règle de J2-15, que la décision 58 n'a fait reprendre par aucun essai ;
   - les deux assertions de J2-05 sans essai.
3. **Deux essais de la décision 60 sont intermittents sous charge** (défaut 4). La décision elle-même (« ne rien
   allouer quel que soit l'état du compilateur ») n'est pas tenue, et l'auteur le dit.

### Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps/suite.sh` : `find tests -name "*.test.mjs"` (133 fichiers, dont tests/apres-0a/), six tranches, `nice -n 19 node --test --test-reporter=tap`, de 31 à 94 s par tranche, charge 0,3 à 4,2 | **1 136 essais, 1 122 réussis, 14 échecs, 0 sauté, 0 à faire, 0 annulé.** Ce sont les 14 noms de l'auteur (liste plus bas). |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 165 fichiers, syntaxe correcte » |
| J2-43 b, désoptimisations | `nice -n 19 node tools/desopt.mjs --scene contact\|duelMiroir --tics 6000` | contact : 0 ; duelMiroir : 0 désoptimisation après le tic 1 000. |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` | contact : 8 424 octets pour un seuil de 18 732 ; duelMiroir : 1 832 octets pour un seuil de 16 484. 0 ramassage, **tenu**. |
| J2-02 a | `nice -n 19 node tools/percee.mjs --json` | **0 percée sur 20** (force 0, r0 1, kC 0,1, souche 2, paroi 1). Contact entre les tics 190 et 276, toujours en x = 29 ou 30. |
| J2-42 (publication) | `nice -n 19 node tools/puits-seuil.mjs --graines 1-3 --tics 6000` | \|écart[S]\| de 6,9e-11 S au plus, 0 partie au-delà de 0,1 S. 3 graines seulement, pas 20 : le calcul n'a pas changé depuis la contre-épreuve de 0a (b96daae), qui avait rejoué les 20. |
| J2-19 b (R8) | `nice -n 19 node tools/stabilite-structures.mjs --scene jeu\|obstacle --graines 7,8,9` | Troncs, lecture stricte : **0,07** (2/28, jeu) et **0,08** (2/25, obstacle), pour un seuil de 0,2. |
| Biais (décisions 44 et 53) | `nice -n 19 node tools/biais-position.mjs --graines 1-50` | p(ouest) = 0,46 [0,33 ; 0,596]. C'est le chiffre de contre-0a.md sur les mêmes graines : la scène du biais n'a pas changé. |
| Structures identiques (décision 60) | `node contre-corps/empreinte.mjs <copie> 3\|7` à e9f5f99 (avant la décision 60) et à 8eefa77 | Empreinte de la partie et haché des pistes du joueur égaux aux tics 1 000, 2 000 et 3 000, graines 3 et 7. |
| Sauvegarde figée (décision 53) | `git archive 60dcf09` dans le scratchpad, puis `node tools/figer-sauvegarde-j1.mjs <code J1> <journal de cdef3f0^> <sortie>` et `cmp` contre `cdef3f0^:tests/donnees/sauvegarde-j1-eveil.plsm` | **Identique** octet pour octet (170 244 octets, versionEtat 1). L'outil fait ce qu'il dit. |
| Attribution au pavage (décision 53) | `contre-corps/pavage.sh` : blocAxe et nombreBlocsAxe ramenés au pavage parti de x = 0 dans la copie mut, essais rejoués | Cœur repu, coupe de tronc, délié, exploration et J1-04a passent tous **verts**. tresor-croissance et versionEtat 1 restent rouges (défaut 5). |
| Série R2 | `contre-corps/r2.sh` : R2 « une partie neuve… » et les deux essais isthmes et cheminsChanges de la décision 60, 60 fois de suite, avec `npm test` en boucle dans la copie bis | Voir « Série R2 sous charge » plus bas. |

Les 14 échecs, identiques à la liste de l'auteur :
- Dette du J1 (décision 31) :
  - « émergence : la coupe d'une vraie boucle… (5 graines) » ;
  - les deux famines (graines 1 à 5, puis 1 à 20) ;
  - « trésor : à deux nutriments… (graines 1 à 3) ».
- Pavage centré (décision 53), régressions publiées : cœur repu, J1-04a à 3 organismes, coupe de tronc contournée,
  délié de la contre-épreuve, exploration clairsemée.
- Autres causes :
  - restaurerPartie versionEtat 1 (accusFlux) ;
  - tresor-croissance (cause à établir, défaut 5) ;
  - J2-01 c (décision 55) ;
  - décision 45, ligne Éclaireuse ;
  - marques, fait 9 (nom du compte).

### Verdict par critère porté

#### Lot 0a (§ 7.2)

| Critère | Verdict | Constat |
|---|---|---|
| J2-01 a, b, e, f ; souche touchée ; instantané | tenu | Verts. Ma mutation S1 (signe de l'excès, `Nj + R`) en fait échouer 5 : b, c, f, la grille et le suivi J2-02 b. La tenue nulle (M2bis) fait échouer a et c. |
| J2-01 c | **non reproduit** | Rouge : « le bord capillaire a perdu 0 cellules en 10 pouls », pour un seuil de 10. La grille de la décision 55 est au directeur. |
| J2-01 d (refondu, décision 55) | **non reproduit** | Vert, mais **vide**. Sous la mutation M2 (tenue nulle, `R = 0`), il reste vert (1 réussi, 0 échec) : il ne détecte pas une tenue supprimée. L'auteur le mesure aussi : la veine imposée n'est jamais au contact. Défaut 3. |
| J2-02 a | **non reproduit** | 0 percée sur 20 au point du cahier. La grille de 49 points n'est pas rejouée ici. |
| J2-02 b, fonction de relevé | tenu | Les 8 essais « J2-02 b » sont verts ; S1 fait échouer le suivi sur la scène contact. |
| J2-04 | tenu | 4 essais verts dans la suite. |
| J2-05 | **non reproduit en entier** | 6 essais verts. Les deux assertions sans essai de la contre-épreuve d'avant restent sans essai : `grep "rallum\|60 tics avant" tests/poussee.test.mjs` ne trouve rien. Défaut 6. |
| J2-06 (refondu, décision 54) | tenu | rendre.test : 11 sur 11. Les mutations R1 à R5 de l'auteur, rejouées, sont toutes prises : R1 (recyclage 0,75) 6 échecs ; R2 (τM 5) 3 ; R3 (recyclage du tissu 0,65) 2 ; R4 (tauTissu 6) 1 ; R5 (mMort 0,1) 2, dont « sans mort ». Réserve sur l'aperçu : défaut 10. |
| J2-08 a à h | tenu | 9 essais verts. |
| J2-09 | tenu | 7 essais verts. |
| J2-10 a à d | tenu | 11 essais verts. La mutation O de la décision 56 n'est pas rejouée ici ; contre-0a.md l'avait vue prise. |
| J2-11 a, b | tenu | 12 essais verts. |
| J2-13 | tenu, avec un reste | 9 sur 9. L'essai du scalpel est rouge à b05bef2 (la fusion) et vert à d1832c3 : le double compte « sorti » est bien levé. Reste sans essai : J2-13 au tic qui suit une mort par contact (défaut 6). |
| J2-42 | tenu | Publication : 3 graines rejouées, voir plus haut. |
| J2-43 a, b sur les scènes ; f | tenu pour b | desopt 0 et 0 ; allocation tenue. Réserve : défaut 13 (le monde de duelMiroir meurt pendant la mesure). (a) et (f) sont des temps : non vérifiables hors de la fenêtre P12. |
| J2-44 | tenu | trame-j2 et frontiere verts, dont l'essai neuf du point d'appel masqueDescente. |
| Décision 52 (souche par défaut) | tenu | L'essai de duelMiroir est rouge à ad9114d et vert à be9953e. |
| Décision 53 (pavage centré, enregistrements) | tenu en partie | Les cinq régressions viennent bien du pavage (attribution reproduite). Le journal j1-01-g1 passe. La sauvegarde est refaite à l'identique. tresor-croissance n'est pas examiné un par un : défaut 5. |
| Décision 57 (aperçu de Rétracter) | tenu | apercu-retracter.test est rouge à 347d7fe (2 échecs) et vert à 1fc5db4. |
| Décision 58 (masqueDescente) | tenu ; J2-15 non | masque-descente.test est rouge à 3a7182f et vert à 26e6ef0. La lecture de J2-15 qu'elle fixe n'est reprise par aucun essai : défaut 6. |
| Décision 59 (J2-43 b) | tenu | desopt 0 ; allocation tenue. Ma mutation E1 (la sélection n'est pas refaite après restauration) fait tomber l'essai gardien de fcfa854. |

#### Lot 0b (§ 7.3)

| Critère | Verdict | Constat |
|---|---|---|
| J2-04, passe de l'organisme 2 | tenu | Essais verts. |
| J2-14 | tenu | 11 essais verts, dont J2-14 c et d après la levée du double compte (d1832c3). |
| J2-15 (règle) | **non reproduit** | La décision 58 fixe la lecture (différence Pertes + Recyclé avec et sans lampe). Aucun commit depuis 443dd5f ne touche tests/observateur.test.mjs ni observateur.js pour elle (`git log e1299c1..HEAD -- tests/observateur.test.mjs src/logique/observateur.js`). Défaut 6. |
| J2-19 b | tenu | 0,07 et 0,08, pour un seuil de 0,2. |
| J2-20 a, b, c | tenu | Essais verts. |
| J2-43 d | non vérifiable | C'est un coût de passe : un temps, hors de la fenêtre P12. |
| R2 et décision 60 | **non reproduit** | Chaque paire essai puis code est reproduite (voir l'historique). Les structures sont identiques. Mais l'essai isthmes de la décision 60 échoue sous charge à la 2e reprise de ma série, et cheminsChanges une fois à 5c16122. Défaut 4. |
| J2-16, J2-17, J2-18 b, J2-22 (premier passage) | non jugés | Décision 22. |
| J2-18 a, J2-19 a, J2-21, J2-25 (premier passage), options des replis | non rejoués | Fichiers et outils non touchés par les commits jugés, hors des tableaux de la décision 60, dont les structures sont identiques. apercus.test est rouge à d1832c3 et vert à 65208f3 (blocs au pavage centré). |

#### Lot R (§ 7.4)

| Critère | Verdict | Constat |
|---|---|---|
| Décision 44 : toutes les rivales au tic ≡ 2 (mod 10), sur l'état figé | tenu | rivale.test : les deux essais de la décision 44 sont rouges à 346bfac. Celui du tic est vert à 93fbd5d, celui de sansTache à 0ea5be7. Ma mutation O1 (chaque rivale agit aussitôt après sa décision) fait tomber « deciderRivales — échéances, puis toutes les décisions sur l'état figé, puis les actions dans l'ordre des indices ». |
| perf-j2.test refondu (marque de rivale) | tenu | Rouge à 346bfac, vert à 93fbd5d. La mutation de l'auteur (ancienne règle `(2·o) mod 10 === r` dans marquesTic) le fait échouer. |
| J2-10 e, J2-11 (restriction), J2-12 (sauf a sur Premier contact) | tenu | Essais verts (rivale, azur, estimateurs : 46 essais, 0 échec hors mutation). |
| J2-12 g, J2-43 c | non vérifiable | Un temps, dans la fenêtre P12 (contre-r.md). |

#### Lot E (§ 7.5)

| Critère | Verdict | Constat |
|---|---|---|
| J2-27 b, c, d ; J2-28 ; J2-62 b (le calcul) | tenu | alleles-*, expression, pioche et apercus-cartes sont verts. L'essai du champ 30 (décision 47) est rouge à 0ea5be7 et vert à 5967717. |
| J2-29 | **non reproduit** | marques.test, fait 9 : rouge. Le code lit evolution.exploration, l'essai pose evolution.exploratrice. Défaut 7. |
| Décision 62 | tenu | L'essai de l'expression en attente (d30b250) est vert ; la mutation de l'auteur, « finie » retiré de la garde, le fait échouer avec un autre (2 échecs). alleles-detritus.test échoue à b3f437f (export absent) et passe à 39c66ba. La mesure des 20 graines du Charognard n'est pas rejouée. |

### Les essais précèdent-ils le code ?

Chaque essai a été lancé sur son propre commit, puis sur le commit de code qui le suit (copie bis).

| Essai | Code | Sur l'essai | Sur le code |
|---|---|---|---|
| ad9114d (contact, duelMiroir) | be9953e | 1 échec | vert |
| 3a7182f (masque-descente) | 26e6ef0 | 2 échecs | vert |
| 347d7fe (apercu-retracter) | 1fc5db4 | 2 échecs | vert |
| 346bfac (perf-j2, refondu) | 93fbd5d | 1 échec | vert |
| rivale.test, décision 44 (déjà rouge) | 93fbd5d, puis 0ea5be7 | 2 échecs | 1 échec, puis vert |
| apercus-cartes, champ 30 (déjà rouge) | 5967717 | 1 échec à 0ea5be7 | vert |
| b3f437f (alleles-detritus) | 39c66ba | échec du fichier | vert |
| 1aac63b (isthmes, cheminsChanges) | a79825e | 2 échecs | 8 sur 8 |
| 3e07169 (distancesSites, boucles, Empreinte) | b085ac7 | 3 échecs | 11 sur 11 |
| bbc8235 (etatSites) | e1985c1 | 1 échec | 12 sur 12 |
| 6c12416 (couperTroncons) | 32d25eb | 1 échec | 13 sur 13 |
| a2dfa13 (suivre, reconnaitre) | 5c16122 | 2 échecs | 14 sur 15 (cheminsChanges rouge, sous charge : défaut 4) |
| matiere-acte1 (déjà présent) | d1832c3 | 1 échec à b05bef2 | vert |
| apercus.test (déjà présent) | 65208f3 | 1 échec à d1832c3 | vert |

Les commits sans essai à eux ne changent aucun code exécuté :
- ab5cf3b, 47354d4 et d545060 : `git show -U0 <c> -- src` ne montre que des commentaires (un commentaire de fin de ligne
  dans corps.js) ;
- 145ef23 : des outils de mesure seulement (percee --grille, reglage-contact.mjs) ;
- cdef3f0 : des enregistrements, plus l'outil qui les refait.

Dans le commit de fusion b05bef2, seul tests/etat.test.mjs change côté essais (`git show --cc b05bef2 -- tests`) : les
exclusions des deux côtés sont gardées.

### Mutations

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| R1 à R5 (auteur, J2-06 refondu) | parametres.js | rendre.test | prises : 6, 3, 2, 1, 2 échecs |
| M2 (auteur, tenue nulle) | contact.js:167 `R = 0 * r0…` | J2-01 d seul | **non prise** (vert) ; sur tout contact.test : a et c tombent |
| P1 (auteur, ancienne marque de rivale) | tools/perf.mjs | perf-j2 « décision de rivale » | prise |
| X1 (auteur, d30b250, « finie » retiré) | evolution/expression.js:151 | expression.test | prise (2 échecs) |
| **S1, signe** (à moi) : `exces = Nj + R` | contact.js:170 | contact.test | prise : 5 échecs (J2-01 b, c, f, grille, suivi J2-02 b) |
| **O1, ordre** (à moi) : chaque rivale applique son action dès sa décision, avant la décision des suivantes | rivales/rivale.js:558 | rivale, azur, estimateurs | prise : « deciderRivales — échéances, puis toutes les décisions sur l'état figé… » |
| **E1, oubli d'état** (à moi) : la sélection du joueur (déduite des pistes, gardée dans le travail) n'est plus refaite après une restauration | structures/installation.js:60 | trame-structures, jumelle, trame-j2 | prise : l'essai de fcfa854 (« une partie restaurée au milieu d'un pouls publie au premier tic les champs 15 et 4… ») et versionEtat 1 |
| E2 (à moi) : la même chose après une copie dans la jumelle | structures/installation.js:61 | trame-structures, jumelle, trame-j2, apercus-cartes | non prise : seul versionEtat 1, déjà rouge, tombe. Sans effet aujourd'hui, car aucune trame n'est écrite d'une jumelle (défaut 11). |

### Série R2 sous charge (décision 60)

Le script `r2.sh` enchaîne 60 lancements de trois essais de structures-moteur :
- « une partie neuve : la passe alloue au plus 1 Kio… » (R2 du § 0.2) ;
- « … quand aucun compilateur ne compile isthmes » ;
- « … quand aucun compilateur ne compile cheminsChanges ».

Pendant ce temps, `npm test` tourne en boucle dans la copie bis, et la charge reste de 3,3 à 7,1.

Résultats sur 60 reprises :
- **R2 « une partie neuve »** : 60 sur 60, soit deux séries de 30 tenues.
- **cheminsChanges** : 60 sur 60 dans cette série. Il a pourtant échoué une fois, sous charge, dans le fichier entier à
  5c16122.
- **isthmes** : **58 sur 60**. Il échoue aux reprises 2 (charge 6,63) et 36 (charge 6,39), avec la même signature les
  deux fois : « 225 passes sans événement sur 264 allouent encore après la 300e (12256 octets en tout) ».

Cet essai est dans `npm test` : la suite peut donc échouer hors de la dette sans aucun changement de code (défaut 4).

### Lecture du diff (b05bef2..8eefa77, src/ et tools/ : 33 fichiers, +603 −187)

- **Déterminisme.** Ni Date, ni Math.random, ni ordre d'itération neuf.
  - entierEtat (structures/etat.js) lit les mots de 16 bits d'un Float64 selon le boutisme détecté au chargement
    (PETIT_BOUT). Le résultat ne dépend donc pas de la machine, et une valeur hors de 0 à 2^30 − 1 retombe sur la lecture
    directe.
  - signerLiaison calcule la dérive et la signature du cache. tableau ne l'atteint que si nLp > 0 (le `return` sur
    `nt < 2 || nLp === 0` le précède) : aucune valeur restée d'une autre passe n'est lue.
- **État caché.**
  - La sélection du joueur (selLignes, selRang, selN) vit dans `monde.travail`. Elle se déduit des pistes, que seul
    suivi.js écrit, pendant la passe (`grep "P_FINI\] = \|P_LATENT\] = " src/logique`) : la recopier à la passe de
    l'organisme 1 égale l'ancien tri de chaque trame. Elle est refaite après restauration (gardé, E1) et après copie
    (non gardé, E2).
  - decisionRivale (8 entiers par organisme) et `T.choix` sont remplis et lus dans le même tic.
  - Aucun état neuf n'est déclaré dans ce passage.
- **Allocations.**
  - vueEtat crée un Uint16Array seulement quand le tableau d'état change (restauration).
  - masqueDescente : le Float64Array(4N) n'est créé qu'à l'installation, et seulement si le point d'appel n'est pas
    neutre.
  - grandeursRetracter rend un objet neuf, côté page, hors du tic.
  - `publier('sortAnnonce', {…})` passe par le tampon des événements.
- **Essais affaiblis, seuils recalés.**
  - J2-06 : seuils tirés de la décision 54. Les noms changent parce qu'ils portaient les valeurs que la décision corrige ;
    les anciens noms sont cités en commentaire.
  - perf-j2 : refondu par la décision 44, ancien et nouveau cités.
  - J2-01 d : refondu selon la lettre de la décision 55, mais vide (défaut 3).
  - Aucun seuil n'est recalé sur le code.
- **Écarts relevés** : l'aperçu de Rétracter garde la résorption à 1 − e^−3 (défaut 10) ; la doc de grandeursRetracter
  dit « null », le code rend `{ r80: null, r60: null }` (défaut 12).

### Défauts

1. **Bloquant. `npm test` échoue hors de la dette (décision 31, § 8).**
   - Reproduction : `contre-corps/suite.sh` donne 14 échecs, dont 10 hors de la dette :
     - les cinq régressions du pavage centré (décision 53, au directeur) ;
     - versionEtat 1 (accusFlux) ;
     - tresor-croissance ;
     - J2-01 c ;
     - la ligne Éclaireuse de la décision 45 ;
     - le fait 9.
   - Attendu : au plus les quatre essais de la dette, ou un arbitrage écrit pour chacun des autres.
2. **Majeur. Contact : J2-01 c et J2-02 a manqués.**
   - Reproduction : `npm test` (0 cellule pour 10) et `node tools/percee.mjs --json` (0 percée sur 20).
   - Attendu : ces seuils, ou l'arbitrage de la grille (décision 55). La proposition de l'auteur (Appel du corps 1 au
     delà du front, veine tenue jusqu'au front) est à trancher.
3. **Majeur. J2-01 d refondu ne peut pas échouer sur sa règle.**
   - Reproduction : dans contact.js, `let R = 0 * r0 * m[j] …` (tenue nulle), puis `node --test
     --test-name-pattern="J2-01 d" tests/contact.test.mjs` : vert. L'auteur mesure la même limite : la veine imposée
     n'est au contact à aucun pas, sur les graines 1 à 3.
   - Attendu : un essai qui exerce la veine au contact. Proposition de l'auteur, que je reprends : `tenirVeine` à 400,
     et exiger au moins un pas où une cellule de la veine est au contact. L'essai serait alors rouge pour la même cause
     que J2-01 c, jusqu'à l'arbitrage.
4. **Majeur. Essais de la décision 60 intermittents sous charge ; la décision n'est pas tenue à la lettre.**
   - Reproduction 1, série R2 : à la 2e reprise (charge 6,63), « R2 : la passe n'alloue rien après la 300e même quand
     aucun compilateur ne compile isthmes » échoue : « 225 passes sans événement sur 264 allouent encore après la 300e
     (12256 octets en tout) ».
   - Reproduction 2 : structures-moteur entier à 5c16122, sous charge : « … cheminsChanges » rouge.
   - L'auteur dit lui-même qu'environ 1 partie sur 16 garde 16 octets par passe sous un délai de 100 ms.
   - Attendu : 0 échec sous charge, ou l'arbitrage de la proposition de l'auteur (lot-0b.md § 15).
5. **Majeur. tresor-croissance : cause non établie, critère non examiné un par un (décision 53).**
   - Reproduction : copie mut, chaque commit de 0277494 à a355c67 avec le pavage parti de x = 0 imposé (`pavage.sh`,
     boucle sur `git rev-list`).
     - L'essai est vert à 0277494, où le pavage est celui d'avant, en demi-pavages depuis chaque bord.
     - Il est rouge dès c8c7827, au pavage centré comme au pavage parti de x = 0 (« poussées : 0 »).
   - La comparaison de l'auteur au seul pavage parti de x = 0 ne prouve donc pas que la cause soit « ailleurs ». La
     bascule tombe à c8c7827, le changement de pavage. Le critère n'a pas été rejoué tel qu'écrit, comme la décision 53
     le demande.
   - Le rapport final (8eefa77, lot-r.md et lot-e.md § 12) range tresor-croissance et versionEtat 1 sous « pavage
     centré », contre le texte de lot-0a.md (« cause à chercher : pas le pavage » ; accusFlux).
   - Attendu : le critère de tresor-croissance rejoué selon la décision 53, et une seule cause écrite pour chaque échec.
6. **Majeur. Restes non faits.**
   - J2-05 : le puits rallumé sur un cœur repu et l'épingle d'Azur posée 60 tics avant n'ont pas d'essai.
   - J2-13 au tic qui suit une mort par contact : pas d'essai (`grep -rln "mort par contact" tests/` ne rend rien).
   - J2-15 (règle) relu selon la décision 58 : aucun essai.
   - Attendu : faits, ou reportés par écrit.
7. **Majeur. Fait 9 : conflit de nom.**
   - Constat : l'essai de E pose `evolution.exploratrice`, et marques.js lit `evolution.exploration`, déclaré par 0a.
   - Reproduction : `npm test`, « marques : fait 9… ; 0 ne suffit pas ».
   - Attendu : l'arbitrage du nom (la décision 42 b exclut l'alias), puis l'autre côté aligné.
8. **Majeur. Décision 45, ligne Éclaireuse.**
   - Reproduction : `npm test`, branchements, « Éclaireuse : l'allèle change le tic ».
   - Attendu : le branchement des rayons de l'Éclaireuse (croissance.js, transport.js).
9. **Majeur, au directeur. Les cinq régressions publiées du pavage centré.**
   - Ce sont le cœur repu, la coupe de tronc, le délié, l'exploration et J1-04a.
   - Reproduction : `pavage.sh` les rend vertes au pavage parti de x = 0. Elles sont rouges au pavage centré.
   - Attendu : votre arbitrage (proposition de l'auteur dans lot-0a.md).
10. **Mineur. L'aperçu de Rétracter garde l'ancienne résorption.**
    - Constat : apercuRendre (rendre.js:153) compte la part laissée à la résorption à 0,6 × (1 − e^−3) ≈ 57 %
      (`UN_MOINS_E_M3`, rendre.js:27). Rendre lui-même suit 0,6 × (1 − e^−1,8) ≈ 50 % en 3 pouls (tauTissu = 10 s,
      décision 54). rendre.test « aperçu de Rétracter » fige l'ancienne formule.
    - Conséquence : la page montre au joueur un écart « 76 % contre 57 % » au lieu de « 76 % contre 50 % ».
    - Attendu : votre décision. Proposition : l'aperçu tire la résorption de tauTissu, comme la décision 54, et l'essai
      est refondu avec ancien et nouveau cités.
11. **Mineur. La sélection refaite après une copie n'est gardée par aucun essai** (mutation E2). Aucun effet visible
    aujourd'hui. Attendu : un essai le jour où une jumelle publie une trame.
12. **Mineur.** La doc de grandeursRetracter (partie.js) et le titre de son essai disent « null ». Le code et l'essai
    rendent `{ r80: null, r60: null }`.
13. **Mineur, repris de contre-0a.md (défaut 7).** La seconde mesure d'alloc sur duelMiroir porte sur un monde sans
    naissance ni mort (« de 0 à 98 cellules ; mesure 2 : 0 naissances, 0 morts ») : le budget y est tenu sans effort.

### Au directeur

1. **Contact.** Il faut trancher la grille de la décision 55 et la refonte de J2-01 d (défauts 2 et 3).
2. **Pavage.**
   - Les cinq régressions sont à arbitrer (défaut 9).
   - Pour tresor-croissance, je propose de l'examiner comme les cinq autres, selon la décision 53 (défaut 5).
3. **versionEtat 1.** La proposition de l'auteur est de comparer hors d'accusFlux et de lire le tic dans le journal
   réenregistré.
4. **Fait 9.** Un seul nom (défaut 7).
5. **Décision 60.** Il faut statuer sur la lecture à la lettre et sur les essais intermittents (défaut 4).
6. **Aperçu de Rétracter.** Il faut l'aligner sur la décision 54 (défaut 10).
7. **Proposition.** Renvoyer 0a pour les défauts 5, 6 et 8, et 0b pour les défauts 4 et 6 (J2-15). Après vos
   arbitrages 1 à 6, une contre-épreuve courte rejouera la suite, les mutations ci-dessus et la série R2.
