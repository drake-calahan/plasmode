# Contre-épreuve du lot E « évolution et première pioche »

Agent : **contre-epreuves** (P13, § 0.3 ; § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R et E.
Objet : la branche j2-evolution au commit 6966c1a (partie de 1b9b754), rapport docs/v2/j2/lot-e.md.
Copie propre : `git worktree add --detach /tmp/contre-j2-e 6966c1a`, et une seconde copie jetable pour l'historique et les
mutations. Méthode : § 7.1 du cahier du jalon 2. Toute valeur ci-dessous sort d'une commande lancée par la contre-épreuve
dans le conteneur partagé (4 cœurs) ; tout temps est **sous charge** et n'a pas valeur de verdict (§ 8).

**Verdict : renvoyé.** Trois critères portés ne sont pas atteints (J2-27 b et d, J2-28 f) ; J2-28 (c) et J2-29 ne sont
pas reproduits en entier ; cinq défauts majeurs restent (§ 4).

## 1. Suites

| Vérification | Commande | Constat |
|---|---|---|
| npm test | `nice -n 19 npm test` (3 min 19 s de mur, sous charge) | 764 essais, 760 passent, 4 échouent, 0 sauté, 0 à faire. Les 4 échecs sont les quatre dettes du J1 nommées au § 0.8 (décision 31) : n° 144 « émergence : la coupe d'une vraie boucle … (5 graines) », n° 203 et 204 « émergence : famine … (graines 1 à 5) » et « (graines 1 à 20) », n° 733 « trésor : à deux nutriments … base 05807ab (graines 1 à 3) ». Tenu. |
| npm run verifier | `npm run verifier` | « 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; 145 fichiers, syntaxe correcte », code 0. Tenu. |
| Essais existants | `git diff --stat 1b9b754 6966c1a` | Aucun fichier de test existant n'est modifié ; 6 fichiers de test neufs. Aucun essai retiré, sauté, affaibli ni renommé. |

## 2. Historique : chaque test précède son code

`git log --reverse --name-status 1b9b754..6966c1a` : pour chacune des 7 tâches, le commit du test (89ab690, c7ed139 et
22c5710, f87d1e9 et ffb2e7e, 4632571 et 03f168a, 4b5fbbf et c1ecee4, 11bf395) précède le commit du code (a224323,
fe810c8, 9d2edf7, 6586317, 8a29cc8, d9cb359) ; aucun fichier de test n'est touché par un commit de code. Chaque fichier de
test, rejoué à son dernier commit de test (`node --test tests/<nom>.test.mjs` dans la copie jetable), échoue :

| Commit | Fichier | Cause de l'échec |
|---|---|---|
| 89ab690 | genome | `does not provide an export named 'L_LARGEUR'` |
| 22c5710 | expression | `… 'RAYON_PAR_POULS'` |
| ffb2e7e | pioche | `… 'SEUIL_PERTE'` |
| 03f168a | apercus-cartes | `… 'POULS_FANTOME'` |
| c1ecee4 | marques | `… 'CATEGORIE_FAIT'` |
| 11bf395 | chauffe-evolution | `Cannot find module …/evolution/chauffe.js` |

L'ordre est tenu. Réserve (défaut mineur 6) : chaque fichier n'a été vu en échec qu'au chargement (export absent de la
souche), jamais sur une assertion ; f87d1e9, commit de test, porte aussi du code (champ déclaré evolution dans corps.js).

## 3. Critères portés (§ 7.5)

| Critère | Commande de la contre-épreuve | Constat | Verdict |
|---|---|---|---|
| J2-27 (b) signature | `node tools/alleles.mjs parties --locus -1 --allele 0 --graines 1-10` et `--locus 0 --allele 2 --graines 1-10` (rejoués, 67 s, sous charge) ; `assembler` sur les 32 sorties | Les deux tranches rejouées sont identiques octet pour octet aux sorties brutes de l'auteur ; l'assemblage redonne assets/pioche/chiffres.json sans aucune différence (`git status` vide). 7 allèles sur 11 ont une composante de jeu ≥ 15 % (ex. Maillée mucus 0,620, Tachycarde période 0,5, Bradycarde 1) ; Filamenteuse, Éclaireuse, Fermentation et Charognard manquent. Joueur scripté (l'expert est du lot L) ; teinte de paroi ni calculée ni publiée. | **non reproduit** (seuil manqué, mesure provisoire) |
| J2-27 (c) chiffres d'arène | mêmes commandes | chiffres.json et docs/v2/j2/alleles.md publiés, 11 allèles × 300/600/900 s, 20 graines ; régénérés à l'identique. Joueur scripté. Charognard : sorties de parties identiques au sauvage (graines 1 à 10, hors étiquettes) et planches 4-2-A.png et 4-2-B.png identiques (`cmp`). | **tenu** (publication ; à rejouer avec l'expert) |
| J2-27 (d) distinction | `node tools/alleles.mjs rythme --allele 0…3 --graines 1-20` et `largeur --allele 0…3 --graines 1-20` | Les 8 sorties sont identiques octet pour octet à celles de l'auteur. Tachycarde +26,3 % et Nappe +90,8 % tiennent ; Bradycarde 9,3 %, Arythmie 3,1 %, Filamenteuse 5,1 %, Éclaireuse 0 manquent le seuil de 15 % ; Plasticité (Longueur/ACM) 1,9 %, 2,8 %, 1,8 % manque ; Métabolisme publié. | **non reproduit** (seuil manqué) |
| J2-28 (a), (b), (d), (e) | npm test (pioche, expression) ; mutations M1 à M3a (§ 5) | Les essais passent et mordent. (a) est jugé sur un lieu fabriqué (La lampe n'existe pas encore). | **tenu** |
| J2-28 (c) onde | npm test ; script `onde.mjs` (§ 4, défaut 1) | L'essai passe : rayon 4k au pouls k, deux jeux au plus, mesuré par jeuDeCellule et parametresCellule. Mais aucune règle ne lit le jeu de la cellule : pendant l'onde, les cellules couvertes jouent l'ancien jeu (période 60 tics pour 130 cellules « au jeu neuf » de la Tachycarde au pouls 6), et le corps entier change d'un coup à la fin de l'onde. | **non reproduit** |
| J2-28 (f), place de référence | `nice -n 19 node tools/alleles.mjs plasticite --graines 1-20` (41,5 s, sous charge) | Maillée 0,8375 (16 791/20 050), Fidèle 0,7154 (14 344/20 050), Tranchante 0,9215 (18 477/20 050), ensemble 0,8248 (49 612/60 150) : identiques aux comptes de l'auteur. Seuil 0,90 manqué. Joueur scripté. | **non reproduit** (seuil manqué) |
| J2-29 marques | npm test (9 essais) ; mutation M3b ; lecture de marques.js et des appelants | Les 9 essais passent. Il n'y a ni scène ni essai pour les faits 6, 9, 13, 15 et 16 (le cahier exige « chaque marque de l'acte I a sa scène, faits 14 à 16 compris ») ; le fait 9 ne peut jamais être produit, le fait 6 n'a pas de source ; les faits 5 et 17 ne sont essayés que par appel direct à evaluerMarques, sans trame ni lieuGagne, ni Épargner refusé ; dans une partie, aucun appel n'évalue les marques au tic d'un Dévorer ou d'un Épargner. | **non reproduit** |
| J2-62b (le calcul) | npm test (apercus-cartes) ; script `budget.mjs` (graines 1 à 3, Maillée, Tachycarde, Nappe, 8 ms par appel, charge 0,7) | Fantôme de 10 pouls dans la jumelle, avancé par budget, progression publiée, annulation sans trace : les essais passent. 630 appels, dont 5 au-delà de 8 ms (au plus 9,86 ms, sous charge, sans valeur de verdict). Le seuil (1 500 cellules, substitut, PC) est au lot C2. | **tenu** (calcul) ; défaut mineur 8 |
| Tâche 7, chauffe | npm test (chauffe-evolution) | L'essai passe : même empreinte avec ou sans chauffe. | tenu |

## 4. Défauts

Majeurs :

1. **parametresCellule n'est ni installé ni appelé** (src/logique/evolution/expression.js, appels.js). Le § 3.11 en fait un
   point d'appel « installé par E » et lu par veines.js, pouls.js, pointes.js et tissu.js ; `grep -rn parametresCellule
   src/` ne trouve que sa valeur neutre dans appels.js et sa définition dans expression.js. Effets : l'onde de 4 cellules
   par pouls ne change aucune règle (J2-28 c) ; la période par battement de l'Arythmie, les 3 rayons de la Filamenteuse, le
   coût d'exploration de l'Éclaireuse et les deux paramètres du Charognard ne sont lus par rien. Reproduction :
   `node <scratchpad>/contre-e/onde.mjs /tmp/contre-j2-e` (suiteActeII, graine 7, carte Tachycarde) écrit à chaque pouls
   « cellules au jeu neuf 12/234 … 130/278, org.P.periodePouls 60 ». Attendu : le jeu de chaque cellule lu par les règles
   pendant l'onde, et chacun des 11 allèles agissant par sa règle. Le rapport de l'auteur le signale ; les sites d'appel
   manquent dans la base (0a, tâche 1) : au directeur de dire qui les pose.
2. **J2-28 (f) manque sur la place de référence** : 0,8248 contre 0,90 (tableau du § 3). Attendu : ≥ 0,90 (avec l'expert,
   lot L). Proposition de l'auteur (garder l'aperçu jusqu'au rejeu par l'expert, puis trancher) : au directeur.
3. **J2-27 (b) et (d) manquent** : 4 allèles sans signature, 4 allèles de Rythme et de Largeur et les 3 de Plasticité
   sous 15 % (tableau du § 3). En partie conséquence du défaut 1 (Charognard identique au sauvage, Éclaireuse identique
   dans avancee, Arythmie à période fixe). Attendu : seuils du § 2.3, sinon la ligne Allèles du § 2.4 sur arbitrage.
4. **J2-29 incomplet** (tests/marques.test.mjs, src/logique/evolution/marques.js). (a) Aucun essai pour les faits 6, 9,
   13, 15 et 16 : `grep -n "^test(" tests/marques.test.mjs` montre 9 essais qui couvrent les faits 1, 2, 3, 4, 5, 8, 10, 11,
   12, 14 et 17. (b) Le fait 9 est codé « jamais vrai » et le fait 6 lit un compte (evolution.morsure) que rien n'alimente.
   (c) Les faits 13 et 15 suivent des lectures simplifiées que le cahier n'écrit pas (13 : toute Empreinte visible de
   8 cellules au lieu d'une repousse le long d'elle ; 15 : Tronc de classe artère au contact au lieu de la chaîne du
   squelette d'une arête de D ≥ 900) ; les pôles reliés du fait 2 sont lus comme gisementsRelies. (d) `grep -rn
   evaluerMarques src/` : appelée seulement par regles.js (fin de pouls) et lieux/regle.js (victoire) ; marques.js ne
   retient que les événements devore et epargne du tic même. Dans une partie, un Dévorer ou un Épargner exécuté hors d'un
   tic ≡ 59 (mod 60) ne donne donc jamais sa marque, tant que l'appel de 0a (tâche 7) manque. (e) Les cas « dans la trame
   de ce tic, au plus tard dans celle du lieuGagne » et « Épargner refusé (raisons 1, 14, 15) » ne sont pas essayés.
   Attendu : une scène par fait de l'acte I, faits 5 et 17 jusqu'à la trame. Les lectures de (c) vont au directeur.
5. **Mutation survivante, état caché des marques** (§ 5, M3b) : le début de la Fourche (fait 1) déplacé de
   org.etatJ2.evolution.fourche vers monde.travail, hors de l'instantané, ne fait échouer aucun essai de marques,
   chauffe-evolution, determinisme, etat, jumelle ni sauvegarde (63 essais passent). Aucun essai ne reprend un instantané
   au milieu des suivis des marques (Fourche, ronde, formes, chemin rouvert). Attendu : un essai d'instantané repris pendant
   un suivi de marque, au bit près, comme celui de l'onde dans tests/expression.test.mjs.

Mineurs :

6. Tests vus en échec au chargement seulement (§ 2) ; un commit de test porte du code (f87d1e9, corps.js).
7. **Un fantôme fini laisse une trace dans l'état déclaré** : pioche.progression reste à 1, et l'empreinte de la partie
   change sans commande journalisée, jusqu'au choix suivant ou à une annulation. Reproduction : `node
   <scratchpad>/contre-e/fantome-trace.mjs /tmp/contre-j2-e` écrit « progression 1 empreinte inchangée après un fantôme fini :
   false », puis « true » après annulerFantomeCarte. Le cahier ne demande « sans trace » que pour l'annulation ; au
   directeur de dire si la progression doit sortir de l'empreinte.
8. **Budget par appel dépassé** : 5 appels sur 630 au-delà de 8 ms (8,22 à 9,86 ms, sous charge), surtout au premier appel,
   où le pire tic n'est pas encore connu et où un tic est toujours joué. Reproduction : `nice -n 19 node
   <scratchpad>/contre-e/budget.mjs /tmp/contre-j2-e`. À rejouer dans la fenêtre P12 ; le cahier dit « un appel ne dépasse
   pas son budget ».
9. **Allocations dans le tic** : prixExpression rend un objet neuf (`{ ...PRIX[acte] }`) à chaque fin de pouls où une
   expression attend ; l'expression et la fin de l'onde créent des listes (enListe, `[ancien, neuf]`, `[neuf]`). Rares,
   mais hors du tampon des événements (§ 8). Non mesuré par tools/alloc.mjs, dont aucune scène n'a d'expression en attente.
10. **Teinte de paroi** non calculée ni publiée (J2-27 b : « mesurée et publiée seulement, hors du verdict »).
11. **Fichiers d'autres lots touchés** sans que le § 3.1 les nomme : src/jeu/partie.js, src/logique/commandes.js, corps.js,
    trame.js, lieux/regle.js ; fichiers neufs hors liste : evolution/chauffe.js, tests/apercus-cartes.test.mjs,
    tests/chauffe-evolution.test.mjs. Déclarés au rapport ; au directeur.
12. **Scène avancee** : l'Appel de gisement du tic 0 est refusé (gisement non révélé) ; l'arène pose un Appel sans type
    au tic 1, ce que la définition du § 2.2 n'écrit pas. Au directeur.
13. npm test dure 3 min 19 s sous charge, au-delà des 3 minutes par commande de la consigne.
14. Le prix de 40 S à l'acte I est inaccessible sous le plafond de 15 S (§ 0.8, décisions 32 et 42) : contradiction du
    cahier, sans effet tant que exprimer reste fermée à l'acte I ; au directeur.

## 5. Mutations

Aucun test existant n'a été refondé par le lot E (§ 1) : il n'y a pas de preuve par mutation de test refondé à refaire.
Mutations de la contre-épreuve, chacune dans la copie jetable, rendue ensuite (`git checkout -- .`) :

| | Mutation | Essais lancés | Résultat |
|---|---|---|---|
| M1 (signe) | apercus-cartes.js, plasticite : `d > 0 ? 1 : 2` devient `d < 0 ? 1 : 2` | tests/apercus-cartes.test.mjs | 1 échec : « aperçu de Plasticité : signe de ΔD … ». Tuée. |
| M2 (ordre) | expression.js, etapeExpression : l'expression en attente se paie avant que l'onde avance | tests/expression.test.mjs | 1 échec : « l'onde avance de 4 cellules par pouls … ». Tuée. |
| M3a (état déclaré oublié) | expression.js : le rayon de l'onde tenu dans monde.travail.evoRayon, recopié dans onde.rayon | tests/expression.test.mjs | 1 échec : « déterminisme ; l'instantané pris pendant l'onde reprend au bit près ». Tuée. |
| M3b (état déclaré oublié) | marques.js : le début de la Fourche tenu dans monde.travail.mqFourche au lieu de org.etatJ2.evolution.fourche | marques, chauffe-evolution, determinisme, etat, jumelle, sauvegarde | 63 essais, 0 échec. **Survit** (défaut 5). |

## 6. Lecture du diff

- Déterminisme : aucun Date ni Math.random ; tirages par hash32 (genome.js) ; ordres d'itération fixés. L'état neuf
  (génome, onde, jeux exprimés, evolution, formes, pioche) est dans org.etatJ2 ou monde.etatJ2, copiés par l'instantané.
  Le cache des distances de l'onde (monde.travail.evoCle, clé tic et organisme) est un état de travail recalculable.
- État caché : compte de la chauffe (chauffe.js, une fois par processus) sans effet sur la logique (essai de la chauffe).
- Allocations : défaut 9 ; les tampons des aperçus, des marques et de l'onde sont alloués au premier usage, par monde.
- Tests affaiblis : aucun ; l'essai du budget tolère 1,5 ms d'horloge fabriquée par appel (la lecture du début d'appel),
  et vérifie à part que les tics joués tiennent dans les 8 ms.
- Seuils : aucun seuil recalé ; tools/alleles.mjs garde la règle de 1e-9 du cahier pour J2-28 (f), distincte du code
  « stable » (|ΔD| < 1) de l'aperçu affiché.

## 7. Scripts de la contre-épreuve

Hors du dépôt, dans le dossier de travail de la session (`<scratchpad>/contre-e/`) : onde.mjs, fantome-trace.mjs,
budget.mjs ; chacun prend la racine de la copie propre en argument.
