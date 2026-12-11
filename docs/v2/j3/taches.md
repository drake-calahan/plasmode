# Registre des tâches du jalon 3 (J3-111)

Méthode (cahier du J3, § 7.1, partie 5 § 8.1 ; leçon (b) du J2) :

- tout le travail se fait à la suite sur la seule branche `j3`, partie de la tête finale de `j2` fusionnée dans v2
  (b63cc08) ; les essais et les batteries partent de `j3` vers `essais/**` et `batteries/**`, jamais fusionnées : seuls
  les verdicts et les relevés reviennent sur `j3` ;
- un agent fait une tâche ; une tâche tient en un commit ou en peu de commits sur `j3`, l'essai d'abord, vu en échec et
  commis seul, puis le code dans un autre commit ;
- un second agent, qui ne l'a pas écrite, la contre-éprouve avant que la tâche suivante commence : il rejoue les essais,
  applique les mutations nommées dans une copie jetable et vérifie que chacune fait échouer un essai, rejoue l'outil de
  vérification du lot (`tools/verif-<lieu>.mjs --verdict` pour un lieu) et lit le diff ;
- deux agents ne travaillent en même temps que si l'un ne fait que lire (une batterie en CI, une contre-épreuve dans une
  copie jetable) ; aucune mesure de temps pendant un `npm test` ou une arène sur la même machine (décision 82 du J2).

Forme du registre (lue par `tools/verif-j3.mjs --taches`, écrit au lot K1) : **une ligne par tâche et une ligne par
contre-épreuve**, dans l'ordre où elles sont faites. Colonnes :

- **Genre** : `tâche` ou `contre-épreuve` ;
- **Lot** et **Tâche** : la lettre du lot (§ 7.1) et le numéro de la tâche dans le lot (P0-1, K1-2…) ; une contre-épreuve
  porte le numéro de la tâche qu'elle éprouve ;
- **Agent** : l'agent qui l'a faite, désigné par son rôle (aucun nom de personne) ; l'agent d'une contre-épreuve n'est
  jamais celui de sa tâche ;
- **Premier commit**, **Dernier commit** : les commits de la tâche sur `j3` (essai, puis code) ; « — » si la tâche n'a pas
  de commit sur `j3` (essais seuls sur une branche `essais/**`, dont la branche est alors citée) ;
- **Mutations** : celles que la tâche nomme (et, pour une contre-épreuve, celles qu'elle a appliquées, avec l'essai qui
  échoue) ;
- **Verdict** : pour une tâche, `rendue` ou `au directeur` ; pour une contre-épreuve, `tenu` ou `non tenu` (avec le
  défaut) ;
- **Rapport** : le rapport du lot ou de la contre-épreuve.

| Genre | Lot | Tâche | Agent | Premier commit | Dernier commit | Mutations | Verdict | Rapport |
|---|---|---|---|---|---|---|---|---|
| tâche | P0 | P0-1, P0-3, P0-4 : recompte de la dette, registres (taches.md, dette.md), décision 6 (essai sur `essais/p0-plafond`), lexique proposé | agent du lot P0 | d312164 | le commit du rapport lot-p0.md (après d312164, 09a7fe2, d2b3df4) ; décision 6 : 3df3ba0 (essai) et 2c1f037 (code) sur `essais/p0-plafond`, non fusionnés | décision 6 : PLAFONDS[1] = [60, 0, 0] ; plafondCoeur qui lit PLAFONDS[2] à l'acte I ; plafondCoeur qui rend 15 en dur (essai de tests/plafond.test.mjs, sur `essais/p0-plafond`) | au directeur (décision 6 et lexique) | docs/v2/j3/lot-p0.md |
| contre-épreuve | P0 | P0-1, P0-3, P0-4 | agent des contre-épreuves (n'a écrit aucun commit du lot P0) | le commit de contre-p0.md (après 39f4460) | idem | sur une copie de 2c1f037 : les trois de la tâche (échoue l'essai « décision 6 du J3 » de tests/plafond.test.mjs) ; signe `acte < 3` → `acte > 3` (même essai) ; ordre, la table avant le cœur provisoire (essai « cœurs : un corps délié de 30 cellules … cœur provisoire au 180e tic », tests/coeurs.test.mjs) ; oubli d'état, `plafondActeI` gardé dans `org.P` (tests/etat.test.mjs et l'essai de la décision 6) ; oubli de refus au chargeur (tests/donnees-lieux.test.mjs) | tenu (six mineurs ; décision 6 au directeur, P0 ouvert sur ce point) | docs/v2/j3/contre-p0.md |
| tâche | P0 | P0-2 : passe de conception de l'acte I (décision 2 du § 0.8), sans code dans `j3` | agent de la passe de conception | — (`essais/lampe-3`) | — | — | en cours | — |
| contre-épreuve | P0 | P0-2 | à désigner | — | — | — | à faire | — |
