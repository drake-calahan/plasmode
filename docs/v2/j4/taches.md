# Registre des tâches du jalon 4 (J4-72)

Méthode (cahier du J4, § 3.1, § 7 et § 8 ; reprise du registre du J3, docs/v2/j3/taches.md) :

- tout le travail du J4 se fait à la suite sur la seule branche `j4`, partie de v2 = 61ab479 ; `j3` continue seule ses
  lieux L3 à L7 ; les essais et les batteries partent de `j4` vers `essais/j4-**` et `batteries/j4-**`, jamais fusionnées :
  seuls les verdicts et les relevés reviennent sur `j4` ;
- le directeur fusionne `j3` dans `j4` aux frontières de lots (F-1 à F-5, § 7.3) ; chaque fusion est une tâche F-n de ce
  registre, inscrite dans `FUSIONS_J3` de tools/verif-j4.mjs avec sa décision : ses commits fusion^1..fusion^2 (ceux de
  j3, tenus par le registre de j3) ne sont pas lus, la fusion est excusée sous « fusion » ; sa contre-épreuve rejoue
  `npm test`, `node tools/verif-j4.mjs --codes` et le verdict de chaque lieu déjà livré ;
- un agent fait une tâche ; une tâche tient en un commit ou en peu de commits sur `j4`, l'essai d'abord, vu en échec et
  commis seul, puis le code dans un autre commit ;
- un second agent, qui ne l'a pas écrite, la contre-éprouve avant que la tâche suivante commence (rejoue les essais,
  applique les mutations nommées dans une copie jetable, rejoue l'outil du lot, lit le diff) ;
- aucune mesure de coût du J4 ne tourne pendant que `j3` teste : toute mesure de coût au conteneur passe par
  `tools/verrou-mesure.mjs` (règle 16, décision ouverte 49).

Forme du registre (lue par `node tools/verif-j4.mjs --taches`, au moyen de `lireTaches` du J3) : **une ligne par tâche et
une ligne par contre-épreuve**, dans l'ordre où elles sont faites. Colonnes :

- **Genre** : `tâche` ou `contre-épreuve` ;
- **Lot** et **Tâche** : le lot (§ 7.3 : K4, C0, L11…, F-1…) et le numéro de la tâche dans le lot (K4-1…) ; une
  contre-épreuve porte le numéro de la tâche qu'elle éprouve ;
- **Agent** : l'agent qui l'a faite, désigné par son rôle (aucun nom de personne) ; l'agent d'une contre-épreuve n'est
  jamais celui de sa tâche ;
- **Premier commit**, **Dernier commit** : les commits de la tâche sur `j4` (essai, puis code) ; « — » si la tâche n'a pas
  de commit sur `j4` ;
- **Mutations** : celles que la tâche nomme (et, pour une contre-épreuve, celles qu'elle a appliquées, avec l'essai qui
  échoue) ;
- **Verdict** : pour une tâche, `rendue` ou `au directeur` ; pour une contre-épreuve, `tenu` ou `non tenu` (avec le
  défaut) ;
- **Rapport** : le rapport du lot ou de la contre-épreuve.

| Genre | Lot | Tâche | Agent | Premier commit | Dernier commit | Mutations | Verdict | Rapport |
|---|---|---|---|---|---|---|---|---|
| tâche | K4 | K4-1 : lot K4 (§ 7.3, rang 2 ; décisions ouvertes 1, 2 et 49 du § 0.3, adoptées au § 0.5) : docs/v2/j4/ (taches.md, criteres.md et .json, dette.md, livraisons.json) ; tools/verif-j4.mjs (--taches avec FUSIONS_J3, --codes, --batteries, --registre, --livraisons) ; tools/verrou-mesure.mjs (règle 16) ; tests/j4-plages.test.mjs, tests/j4-trame.test.mjs, tests/j4-pilotage.test.mjs, tests/j4-verrou-mesure.test.mjs ; refontes citées de tests/trame-format.test.mjs et tests/trame-j2.test.mjs ; essai de frontière étendu (J4-61 b) ; codes du § 3.4 dans trame-format.js (sans les vocations, à venir avec leurs lots) ; etatPorteType provisoire (src/jeu/porte-type.js, assets/arene/porte-type.json) et tests/j4-porte-type.test.mjs | agent du lot K4 | 3073a96 | 252e071 (essais 3073a96, essais refondus avant le code ee77901, code 252e071) | nommées dans les essais : un code du § 3.4 renuméroté, un code de j3 à 80, deux noms au même numéro, une borne de plage décalée (j4-plages) ; une fusion non inscrite à FUSIONS_J3, un lieu non livré en batterie (j4-pilotage) ; un verrou tenu, un node de j3 qui tourne, la charge > 1,5 en voie 2 (j4-verrou-mesure) ; un import de src/logique/monde.js ou de src/jeu/ dans un fichier neuf de src/interface/ (frontière) ; une valeur de l'état type hors bornes (j4-porte-type) | rendue | docs/v2/j4/lot-k4.md |
| contre-épreuve | K4 | K4-1 : contre-épreuve du lot K4 | agent des contre-épreuves (n'a écrit aucun commit du lot K4) | le commit « v2 : contre-épreuve, k4 » (celui de contre-k4.md, juste après cf605d3, la tête de j4 à l'ouverture) | idem | ordre essai/code relu (3073a96 et ee77901 ne touchent que tests/, 63 essais dont 22 en échec rejoués à chacun ; 252e071 le code) ; mutations à moi, chacune vue échouer : signe (péremption du verrou inversée, j4-verrou-mesure), ordre (lieu compté avant le contrôle des tranches, j4-pilotage), oubli d'état (ascendants de soi oubliés, j4-verrou-mesure) ; nommées : semer renuméroté, code de j3 à 80, double à 61 (j4-plages 3 sur 6 chacun), borne de plage décalée, double non relevé (j4-plages), fusion réelle non inscrite (--taches code 1), lieu non livré accepté (j4-pilotage), verrou non exclusif, node de j3 par son seul cwd, charge de la voie 2 doublée (j4-verrou-mesure), import de monde.js et de src/jeu/ dans un fichier neuf de src/interface/ (frontière), jetons 7 et trésor M 50 de l'état type, copie désaccordée (j4-porte-type) ; npm test 2552, 2546 passent, 6 de la dette nommée, aucun R2 ; CI 50481331667 et 50483918262 relues, mêmes six | tenu (mineurs m1 à m3 : lot-k4.md § 7 point 5 contre le § 0.5, décision 49 ; portée du verrou à un arbre par file ; commentaire de voie dans l'essai du verrou) | docs/v2/j4/contre-k4.md |
| tâche | C0 | C0-1 : lot C0 (§ 7.3, rang 3 ; décisions ouvertes 7 et 8, telles que tranchées au § 0.5 ; § 3.19 point 2 ; J4-14, point de départ) : référence de coût à K = 3 au conteneur sous tools/verrou-mesure.mjs (J3-105 au conteneur ; sceneGrandCorps à 5 000 et 7 000 cellules, K = 2 et 3, entrelacés ; part p3 de la troisième résolution et part q du réseau D ≥ 100 après 600 tics, base du lot O4 ; rapport ρ du substitut, absent) ; verdict de la réserve du téléphone ; tools/cout-c0.mjs et tests/c0-cout.test.mjs ; relevés sous docs/v2/j4/c0/ | agent du lot C0 | 572919c | 9dd3690 (essai 572919c, code 9dd3690) | nommées dans l'essai : un seuil du réseau de M à 99,99 compté, une arête vers un mur comptée, un sommet partagé compté deux fois (part q) ; une ancre de la sonde absente, répétée ou déjà posée acceptée (sonde) ; un réglage omis ou répété dans un essai, un ordre qui ne tourne pas (ordre entrelacé) ; une médiane paire prise au rang (résumé) | rendue | docs/v2/j4/lot-c0.md |
| contre-épreuve | C0 | C0-1 : contre-épreuve du lot C0 | agent des contre-épreuves (n'a écrit aucun commit du lot C0) | le commit « v2 : contre-épreuve, c0 » (celui de contre-c0.md, juste après 7ab7c91, la tête de j4 à l'ouverture) | idem | ordre essai/code relu (572919c ne touche que tests/c0-cout.test.mjs, vu échouer à ce commit sur ERR_MODULE_NOT_FOUND ; 9dd3690 le code, l'essai plus touché ensuite) ; mutations à moi, chacune vue échouer : signe (seuil de D strict, part q), ordre (inversion aux essais pairs, ordre entrelacé), oubli d'état (sommet j non marqué vu, part q) ; nommées : médiane paire au rang, ancre répétée, sonde déjà posée, ordre qui ne tourne pas, filtre du graphe ôté, chacune vue échouer ; passent (mineurs m1 à m3) : trois mutations de resume(), une condition seule du filtre du graphe, le refus de sonder ce dépôt ; chiffres recomptés depuis les relevés, q recompté sans l'outil (0,694 et 0,711), p3 et itérations remesurés sous le verrou ; npm test 2556, 2550 passent, 6 de la dette nommée, aucun R2 ; CI 50497550754 (7ab7c91) relue, mêmes six | tenu (mineurs m1 à m4 : resume() sans essai ; filtre du graphe tenu d'un bloc ; refus de sonder ce dépôt sans essai ; « mesures voisines » inexact) | docs/v2/j4/contre-c0.md |
