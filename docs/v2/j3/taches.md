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
| tâche | P0 | P0-1, P0-3, P0-4 : recompte de la dette, registres (taches.md, dette.md), décision 6 (essai sur `essais/p0-plafond`), lexique proposé | agent du lot P0 | d312164 | 39f4460 (le commit du rapport lot-p0.md, après d312164, 09a7fe2, d2b3df4) ; décision 6 : 3df3ba0 (essai) et 2c1f037 (code) sur `essais/p0-plafond`, non fusionnés | décision 6 : PLAFONDS[1] = [60, 0, 0] ; plafondCoeur qui lit PLAFONDS[2] à l'acte I ; plafondCoeur qui rend 15 en dur (essai de tests/plafond.test.mjs, sur `essais/p0-plafond`) | au directeur (décision 6 et lexique) | docs/v2/j3/lot-p0.md |
| contre-épreuve | P0 | P0-1, P0-3, P0-4 | agent des contre-épreuves (n'a écrit aucun commit du lot P0) | 8b74c57 (le commit de contre-p0.md, après 39f4460) | 8b74c57 | sur une copie de 2c1f037 : les trois de la tâche (échoue l'essai « décision 6 du J3 » de tests/plafond.test.mjs) ; signe `acte < 3` → `acte > 3` (même essai) ; ordre, la table avant le cœur provisoire (essai « cœurs : un corps délié de 30 cellules … cœur provisoire au 180e tic », tests/coeurs.test.mjs) ; oubli d'état, `plafondActeI` gardé dans `org.P` (tests/etat.test.mjs et l'essai de la décision 6) ; oubli de refus au chargeur (tests/donnees-lieux.test.mjs) | tenu (six mineurs ; décision 6 au directeur, P0 ouvert sur ce point) | docs/v2/j3/contre-p0.md |
| tâche | P0 | P0-2 : passe de conception de l'acte I (décision 2 du § 0.8), sans code dans `j3` | agent de la passe de conception | — (`essais/lampe-3`) | — | — | en cours | — |
| contre-épreuve | P0 | P0-2 | à désigner | — | — | — | à faire | — |
| tâche | K1 | K1-1 : pilotage (essais.yml et batteries-j3.yml sur `j3`, verification.yml qui ignore essais/** et batteries/**, tools/releve-ci.mjs, tools/tranche-ci.mjs, tools/verif-j3.mjs, registre des critères, J3-108 joué en CI) ; reprise après sa contre-épreuve non tenue (contre-k1.md, D1 à D9) | agent du lot K1 | d5cd365 | b8da0d3 (premier passage : essais d5cd365, code 082f206, essais renforcés d3d43e9, rapport 95264b3 ; reprise : essais 4b0a8b2, code 135924b, essai 074f4f6, code b8da0d3, puis le commit du rapport ; batteries : d426986 sur `batteries/j3-k1-essai`, run 48759282472 ; b81eaae sur `batteries/j3-k1-2026-12-11-reprise`, run 48767322678 ; 3aa273a sur `batteries/j3-k1-2026-12-11-refus`, run 48767352421, refusé ; essais : 095648b sur `essais/j3-k1-essai`, run 48759286397 ; non fusionnés) | J3-110 : garde du relevé ôtée (tests/verif-j3.test.mjs, « mutation nommée » et « un lieu de l'acte II passe ») ; verdict de l'outil du lieu ignoré ; contre-épreuve du même agent acceptée ; J3-111 : estEssai toujours vrai, contre-épreuve tardive acceptée ; releve-ci : 1 vCPU au lieu de 4 ; verification.yml sans branches-ignore (tests/workflows-j3.test.mjs) ; arene --agreger sans l'agrégation de l'écran (tests/arene-agreger-ecran.test.mjs). Reprise (copie jetable de b8da0d3, chacune prise) : contre-épreuve prématurée acceptée, ou à la borne (`pc < t.p1`) ; case sans lieu acceptée (tests/verif-j3.test.mjs) ; --branche : autres fichiers acceptés, plan absent accepté, base inconnue acceptée (tests/verif-j3.test.mjs) ; doublons ignorés, journal d'une tâche sautée lu, empreinte ôtée de la comparaison (tests/releve-ci.test.mjs) ; fetch-depth ôté de verification.yml, pipefail ôté et étape --branche ôtée de batteries-j3.yml (tests/workflows-j3.test.mjs) ; J3-108 remis « passe » (tests/criteres-j3.test.mjs) | rendue (reprise ; J3-108 seuil 3 au directeur) | docs/v2/j3/lot-k1.md (§ 9 : corrections après contre-épreuve) |
| contre-épreuve | K1 | K1-1 | agent des contre-épreuves (n'a écrit aucun commit du lot K1) | 4a7f5e7 (le commit de contre-k1.md, après 95264b3, tête du premier passage de K1-1) | 4a7f5e7 | sur une copie jetable de la tête de K1-1 : signe, contre-épreuve tardive inversée (tests/verif-j3.test.mjs, 2 échecs) ; ordre, tranche triée par graine décroissante (tests/tranche-ci.test.mjs, 1) ; oubli d'état, case en double acceptée (tests/verif-j3.test.mjs, 1) ; nommées par J3-110 : lieu de l'acte II lu comme livré (tests/verif-j3.test.mjs, 2) et étape --batteries ôtée de la tâche plan (tests/workflows-j3.test.mjs, 1) ; empreinte ôtée de la comparaison de J3-108 : survit (défaut D5) ; quatre de l'auteur rejouées, prises | non tenu (majeurs : D1, l'essai « J3-111 : l'historique se lit par git log » échoue dans la Vérification de j3, run 48762577538, clone superficiel ; D2, J3-108 inscrit « passe » sur la lecture « hors temps » non tranchée ; mineurs D3 à D9) | docs/v2/j3/contre-k1.md |
| contre-épreuve | K1 | K1-1 | à désigner (un agent qui n'a écrit aucun commit du lot K1) | — | — | — | à faire (seconde contre-épreuve de K1-1, après sa reprise) | — |
