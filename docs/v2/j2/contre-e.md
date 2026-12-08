# Contre-épreuve du lot E « évolution et première pioche » (second passage)

Agent : **contre-epreuves** (P13, § 0.3 ; § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R et E.
Objet : la branche j2-evolution au commit 1ab060f, après les corrections du rapport docs/v2/j2/lot-e.md, § 10. Le premier
passage (ce19552, verdict « renvoyé ») reste dans l'historique ; ce document le remplace.
Copie propre : `git worktree add --detach /tmp/contre-j2-e 1ab060f`, et une seconde copie jetable
(`/tmp/contre-j2-e-mut`) pour l'historique et les mutations, rendue après chaque mutation (`git checkout -- <fichier>`).
Méthode : § 7.1 du cahier du jalon 2. Toute valeur ci-dessous sort d'une commande lancée par la contre-épreuve dans le
conteneur partagé (4 cœurs, charge de 4 à 7 pendant le passage) ; tout temps est **sous charge** et n'a pas valeur de
verdict (§ 8).

**Verdict : renvoyé.** Les corrections du lot E tiennent (défauts 5 et 9 du premier passage, et la part E du défaut 4).
Mais quatre critères portés restent non reproduits : J2-27 (b) et (d), J2-28 (c) et (f), J2-29. Cinq défauts majeurs
restent (§ 4), dont un nouveau : une mutation survit dans le profil des marques (défaut 5).

## 1. Suites

| Vérification | Commande | Constat |
|---|---|---|
| npm test | `nice -n 19 npm test` (4 min 16 s de mur, sous charge) | 772 essais, 768 passent, 4 échouent, 0 annulé, 0 sauté, 0 à faire. Les 4 échecs sont les quatre dettes du J1 nommées au § 0.8 (décision 31) : n° 144 « émergence : la coupe d'une vraie boucle … (5 graines) », n° 203 et 204 « émergence : famine … (graines 1 à 5) » et « (graines 1 à 20) », n° 741 « trésor : à deux nutriments … base 05807ab (graines 1 à 3) ». Tenu. |
| npm run verifier | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 145 fichiers, syntaxe correcte », code 0. Tenu. |
| Essais existants | `git diff --stat 1b9b754 1ab060f -- tests` | Seuls 6 fichiers de test neufs (genome, expression, pioche, apercus-cartes, marques, chauffe-evolution) ; aucun fichier de test existant n'est modifié. Aucun essai retiré, sauté, affaibli ni renommé ; aucun test refondu. |

## 2. Historique : chaque test précède son code

Tâches 1 à 7 : vérifiées au premier passage (ordre tenu ; tests vus en échec au chargement seulement ; f87d1e9, commit de
test, porte du code dans corps.js). L'historique ne change pas.

Corrections (`git log --reverse --name-status ce19552..1ab060f`) :

| Commit | Fichiers | Constat |
|---|---|---|
| 0307c04 | tests/marques.test.mjs seul | Essai d'instantané pendant les suivis. Aucun code ne suit : il passe sur le code déjà là, et n'est vu en échec que sous mutation (§ 5, A1). |
| a97134b | tests/marques.test.mjs seul | Scènes des faits 6, 13, 15 et 16 ; faits 5 et 17 jusqu'à la trame ; refus. Même situation : vus en échec sous mutation seulement (§ 5, A2 à A5). |
| 1d81253 | tests/expression.test.mjs seul | Rejoué à ce commit (`node --test tests/expression.test.mjs`) : 5 passent, 1 échoue **sur une assertion**, « acte 1 : le même objet ». Tenu. |
| d8c05a2 | src/logique/evolution/expression.js seul | Le code après son test. Tenu. |
| 1ab060f | docs/v2/j2/lot-e.md seul | Rapport. |

L'ordre est tenu. Aucun commit de correction ne mêle test et code.

## 3. Critères portés (§ 7.5)

| Critère | Commande de la contre-épreuve | Constat | Verdict |
|---|---|---|---|
| J2-27 (b) signature | `nice -n 19 node tools/alleles.mjs parties --locus 1 --allele 1 --graines 1-10 --sortie <d>/parties_1_1_1-10.json` (62 s, sous charge), comparée par `cmp` à la sortie brute de l'auteur | Identique octet pour octet après la correction d8c05a2 : les chiffres publiés ne bougent pas. Les chiffres restent ceux du premier passage : 7 allèles sur 11 tiennent ; Filamenteuse, Éclaireuse, Fermentation et Charognard manquent. Joueur scripté (l'expert est du lot L). Teinte de paroi non calculée. | **non reproduit** (seuil manqué, mesure provisoire) |
| J2-27 (c) chiffres d'arène | même commande | La sortie rejouée est identique. assets/pioche/chiffres.json et docs/v2/j2/alleles.md sont inchangés depuis le premier passage, où l'assemblage les redonnait sans différence. | **tenu** (publication ; à rejouer avec l'expert) |
| J2-27 (d) distinction | `nice -n 19 node tools/alleles.mjs rythme --allele 2 --graines 1-20` (9,7 s) ; `largeur --allele 3 --graines 1-20` (4,1 s) | Les deux sorties sont identiques par `cmp` à celles de l'auteur : Bradycarde −9,3 % ; Éclaireuse identique au sauvage (et l'Appel du tic 0 de la scène avancee est refusé « invalide » sur chaque graine). Les autres valeurs sont inchangées depuis le premier passage : Tachycarde +26,3 % et Nappe +90,8 % tiennent ; Bradycarde, Arythmie, Filamenteuse, Éclaireuse et les trois allèles de Plasticité manquent 15 %. | **non reproduit** (seuil manqué) |
| J2-28 (a), (b), (d), (e) | npm test (pioche, expression) ; mutations B1, B2 (§ 5) | Les essais passent et mordent. (a) est jugé sur un lieu fabriqué (La lampe est au lot L). | **tenu** |
| J2-28 (c) onde | npm test ; `node <scratchpad>/contre-e/onde.mjs /tmp/contre-j2-e` ; `grep -rn parametresCellule src` | L'essai passe. Mais onde.mjs écrit toujours, du pouls 1 au pouls 6, « cellules au jeu neuf 12/234 … 130/278, org.P.periodePouls 60, org.P.mu 1.25 ». Hors d'appels.js et d'evolution/, `grep` ne trouve aucun appelant : l'onde ne change aucune règle. | **non reproduit** (défaut 1) |
| J2-28 (f), place de référence | `nice -n 19 node tools/alleles.mjs plasticite --graines 1-20` (41,2 s, sous charge) | Maillée 16 791/20 050 (0,8375), Fidèle 14 344/20 050 (0,7154), Tranchante 18 477/20 050 (0,9215), soit 49 612/60 150 = 0,8248 en tout. Comptes identiques à ceux de l'auteur. Le seuil de 0,90 est manqué. Joueur scripté. | **non reproduit** (seuil manqué) |
| J2-29 marques | npm test (16 essais) ; mutations A1 à A5, B3, B3bis, B5 ; `grep -rn "evaluerMarques(" src` | Les 16 essais passent. Les scènes des faits 6, 13, 15 et 16 sont là et mordent. En revanche : le fait 9 n'a ni source ni scène ; le fait 6 lit un compte que rien n'alimente ; en partie, evaluerMarques n'est appelée qu'en fin de pouls (regles.js) et à la victoire (lieux/regle.js), jamais au tic d'un Dévorer ou d'un Épargner. Le comptage des faits offerts au profil n'est pas gardé : la mutation B3bis survit (défaut 5). | **non reproduit** |
| J2-62b (le calcul) | npm test (apercus-cartes) ; `nice -n 19 node <scratchpad>/contre-e/budget.mjs /tmp/contre-j2-e` (charge 7) | Fantôme de 10 pouls dans la jumelle, avancé par budget, progression publiée, annulation sans trace : les essais passent. 936 appels, dont 4 au-delà de 8 ms (au plus 11,69 ms, sous charge 7, sans valeur de verdict). Le seuil (1 500 cellules, substitut, PC) est au lot C2. | **tenu** (calcul) ; défaut mineur 7 |
| Tâche 7, chauffe | npm test (chauffe-evolution) | L'essai passe. | tenu |

## 4. Défauts

### 4.1 Corrections du lot E, vérifiées

- **Défaut 5 du premier passage (état caché des marques)** : corrigé. L'essai 0307c04 tue la mutation M3b, rejouée en
  miroir (A1, § 5) : le suivi est lu dans monde.travail et recopié dans org.etatJ2.evolution.fourche, de sorte que seul
  un monde repris en diffère.
- **Défaut 9 du premier passage (allocations dans le tic)** : corrigé. Le prix est gelé, la liste des jeux gardée, les
  jeux repris. Les mutations B4 et C1 font échouer l'essai neuf. La lecture du diff ne montre aucun partage de tableau
  entre l'état et un instantané : instantane, restaurer et copierMondeDans copient chaque jeu. Les deux premiers tableaux
  sont créés à la première expression, et la réserve evoLibres à la première onde (mineur 8).
- **Défaut 4, part du lot E** : scènes des faits 6, 13, 15 et 16, faits 5 et 17 jusqu'à la trame (événement 26 et
  champ 33), refus 1, 14 et 15. Chacune mord sous sa mutation (A2 à A5, § 5).

### 4.2 Restants

Majeurs :

1. **parametresCellule n'est ni installé ni appelé** (inchangé). Reproduction : `node <scratchpad>/contre-e/onde.mjs
   /tmp/contre-j2-e`, puis `grep -rn parametresCellule src --include=*.js`, qui ne trouve que appels.js et evolution/.
   Le § 3.11 donne l'installation au lot E. Il place les sites dans veines.js, pouls.js, pointes.js et tissu.js, et dit
   que la tâche 1 de 0a les pose avec leur valeur neutre. Or la base 1b9b754 pose les autres points de ce tableau
   (departOnde, bornesVeines, pointsPointe, facteurEntretien) mais pas celui-ci. Attendu : le jeu de chaque cellule lu par
   les règles pendant l'onde, et chacun des 11 allèles agissant par sa règle. La proposition de l'auteur (lot-e.md,
   § 10.2, point 1) va au directeur, qui dit qui pose les sites.
2. **J2-28 (f) manque sur la place de référence** : 0,8248 contre 0,90 (§ 3). Attendu : 0,90 au moins (avec l'expert du
   lot L). Au directeur.
3. **J2-27 (b) et (d) manquent** (§ 3). En partie à cause du défaut 1. L'essai de recalibrage de Bradycarde, rapporté
   par l'auteur et non commis, n'a pas été rejoué ici. Attendu : les seuils du § 2.3, sinon la ligne Allèles du § 2.4,
   sur arbitrage.
4. **J2-29, part hors du lot E** (inchangé) :
   - fait 9 sans source ni scène ;
   - fait 6 sans compte tenu par une règle ;
   - aucun appel d'evaluerMarques au tic d'un Dévorer ou d'un Épargner, si bien que les faits 5 et 17 hors d'une fin de
     pouls ne sont pas notés en partie (`grep` ci-dessus) ;
   - lectures simplifiées des faits 13 et 15, et des pôles du fait 2.

   Attendu : une scène par fait de l'acte I, et l'appel de la tâche 7 de 0a. Au directeur, avec les propositions de
   lot-e.md (§ 10.2, point 4).
5. **Nouveau : le comptage des faits offerts au profil n'est gardé par aucun essai** (src/logique/evolution/marques.js,
   evaluerMarques ; tests/marques.test.mjs).
   - Mutation B3bis : la garde `if (E.offertes === 0)` devient `if (E.offertes >= 0)`. Les faits offerts du lieu
     s'ajoutent alors à org.profil[c] à chaque évaluation, au lieu d'une seule fois par lieu.
   - Reproduction : appliquer B3bis dans une copie, puis `node --test tests/marques.test.mjs
     tests/chauffe-evolution.test.mjs tests/etat.test.mjs tests/jumelle.test.mjs tests/sauvegarde.test.mjs
     tests/trame-j2.test.mjs` : 74 passent, 0 échoue.
   - Effet : P_c = obtenues/offertes est divisé par le nombre d'évaluations, et s_c (champ 33) est faux. Or J2-29 demande
     « P_c et s_c calculés ». Le seul essai de P_c (profilFin) part d'un profil écrit à la main.
   - Attendu : un essai où un lieu offre des faits, où evaluerMarques tourne plusieurs fins de pouls, et qui lit
     org.profil (une offre par fait offert) puis le champ 33.

Mineurs :

6. **Fantôme et empreinte** (inchangé). `node <scratchpad>/contre-e/fantome-trace.mjs /tmp/contre-j2-e` écrit
   « empreinte inchangée après un fantôme fini : false » et « en cours : … empreinte inchangée : false » : pioche.progression
   est dans l'état déclaré. La proposition de l'auteur (la sortir de l'état déclaré) va au directeur.
7. **Budget par appel dépassé, sous charge** : 4 appels sur 936 au-delà de 8 ms, au plus 11,69 ms, sous une charge de 7.
   Commande : `nice -n 19 node <scratchpad>/contre-e/budget.mjs /tmp/contre-j2-e`. À rejouer dans la fenêtre P12.
8. **Allocations au premier usage, dans un tic** : `new Array(PC_TAILLE)` (deux au plus par monde, à la première
   expression) et `T.evoLibres = []` (à la première onde). Le § 8 veut des tampons alloués au chargement du lieu. L'écart
   est rare et borné.
9. **Teinte de paroi** non calculée (inchangé : la fonction de src/peau/ que nomme le cahier n'existe pas sur la branche).
10. **Fichiers d'autres lots touchés, et fichiers neufs hors liste** (inchangé, au directeur) : partie.js, commandes.js,
    corps.js, trame.js et lieux/regle.js ; chauffe.js, apercus-cartes.test.mjs et chauffe-evolution.test.mjs.
11. **Scène avancee** : l'Appel du tic 0 est refusé (« invalide » sur les 20 graines de `largeur --allele 3`), et l'arène
    pose un Appel sans type (inchangé, au directeur).
12. **Prix de 40 S à l'acte I contre le plafond de 15 S** (inchangé, au directeur).
13. **Durée de npm test** : 4 min 16 s sous charge, au-delà des 3 minutes par commande.
14. **Tests des corrections** : 0307c04 et a97134b ne sont vus en échec que sous mutation, puisque le code était déjà là.
    Ce n'est pas un test vu en échec avant son code, mais il n'y avait pas de code à écrire. Noté, sans effet sur le
    verdict.

## 5. Mutations

Aucun test n'a été refondu par le lot E (§ 1) : il n'y a pas de preuve par mutation de test refondu à refaire. Chaque
mutation est faite dans la copie jetable, avec le script `<scratchpad>/contre-e2/muter.py` (remplacement unique, essais
lancés sous nice -n 19, fichier rendu ensuite).

| | Mutation | Essais lancés | Résultat |
|---|---|---|---|
| A1 (preuve de l'auteur, en miroir) | marques.js : début de la Fourche tenu dans monde.travail.mqF, recopié dans E.fourche | marques, chauffe-evolution | 1 échec : « l'instantané pris pendant les suivis … ». Tuée. |
| A2 (preuve de l'auteur) | marques.js : `E.morsure >= 100` devient `> 100` | marques | 1 échec : fait 6. Tuée. |
| A3 (preuve de l'auteur) | marques.js : part du Harpon `>= 0.4` devient `>= 0.3` | marques | 1 échec : fait 15. Tuée. |
| A4 (preuve de l'auteur) | marques.js : Bulbe `0.7 * org.n` devient `0.5 * org.n` | marques | 1 échec : fait 16. Tuée. |
| A5 (preuve de l'auteur) | marques.js : fenêtre du chemin rouvert `> 200` devient `> 300` | marques | 1 échec : fait 13. Tuée. |
| B1 (signe, à moi) | pioche.js : perte `(pic − b)/pic` devient `(b − pic)/pic` | pioche | 1 échec : « 4 cartes, 5 si la biomasse a perdu 40 % … ». Tuée. |
| B2 (ordre, à moi) | expression.js, fin de l'onde : appliquerJeu lit L[0] avant le retrait de l'ancien jeu | expression | 1 échec : « l'onde avance de 4 cellules par pouls … ; puis un seul ». Tuée. |
| B3 (état déclaré oublié, à moi) | marques.js : drapeau des offres comptées tenu dans monde.travail.mqOff (E.offertes écrit en miroir) | marques, chauffe-evolution, determinisme, etat, jumelle, sauvegarde | 1 échec sur 70 : « l'instantané pris pendant les suivis … ». Tuée. |
| B3bis (oubli de la garde, à moi) | marques.js : `E.offertes === 0` devient `E.offertes >= 0` | marques, chauffe-evolution, etat, jumelle, sauvegarde, trame-j2 | 74 passent, 0 échec. **Survit** (défaut 5). |
| B4 (oubli, à moi) | expression.js, jeuListe : un jeu repris de la réserve n'est pas rempli | expression | 1 échec : « ni prix copié ni liste neuve … ». Tuée. |
| B5 (signe, à moi) | marques.js : la baisse des gisements reliés `n < E.relies` devient `n > E.relies` | marques | 2 échecs : instantané pendant les suivis, fait 13. Tuée. |
| C1 (retour partiel de d8c05a2) | expression.js : la fin de l'onde recrée la liste `[neuf]` | expression | 1 échec : « ni prix copié ni liste neuve … ». Tuée. |

## 6. Lecture du diff (ce19552..1ab060f)

- **Déterminisme** : ni Date ni Math.random ; aucun ordre neuf. La réserve monde.travail.evoLibres n'est pas un état : un
  jeu repris est rempli en entier (B4 le garde).
- **Partage de tableaux** : restaurer copie org.etatJ2 (`copie`), instantane copie, et copierMondeDans copie en place.
  Aucun jeu de l'état n'est partagé avec un instantané gardé, et la réserve ne peut donc pas modifier un instantané.
- **Deux jeux au plus** : une expression ne se paie pas tant que l'onde court (`J.onde.depart >= 0`). La liste gardée
  n'atteint donc jamais trois jeux.
- **Allocations** : mineur 8.
- **Tests affaiblis** : aucun. Les deux fichiers de test ne gagnent que des essais neufs.
- **Seuils** : aucun seuil n'est recalé. 0,90 pour J2-28 (f) et 15 % pour J2-27 restent ceux du cahier.

## 7. Scripts de la contre-épreuve

Hors du dépôt, dans le dossier de travail de la session :
- `<scratchpad>/contre-e/` : onde.mjs, fantome-trace.mjs et budget.mjs, ceux du premier passage, rejoués tels quels ;
  chacun prend la racine de la copie propre en argument ;
- `<scratchpad>/contre-e2/` : muter.py, les sorties rejouées (parties_1_1_1-10.json, rythme_2.json, largeur_3.json) et la
  sortie de npm test.
