# Registre des recalages des lieux de l'acte II

Cahier du jalon 3, partie 4 § 5, critère J3-84 (leçons a et c). `tools/verifier-recalages.mjs`, appelé par
`npm run verifier`, compare pour chaque lieu livré les clés de `src/logique/lieux/<lieu>.json` changées depuis son commit
de livraison aux lignes du tableau « Recalages ». Chaque clé changée a sa ligne ; un levier qui change une règle de lieu
(marqué « directeur » au § 3 de la partie 4) cite la décision du directeur.

Mode d'emploi :

- un lot de livraison (L2 à L8) ajoute la ligne de son lieu au tableau « Livraisons » (le commit joué par J3-64 à J3-71,
  et la décision qui le livre) ;
- chaque recalage ajoute une ligne par clé changée au tableau « Recalages » : le levier (numéro du § 3 du lieu, suivi de
  « (directeur) » quand c'en est un), la clé (chemin JSON, par exemple `gisements[5].richesse10`), la valeur avant et
  après, le fichier d'essai (`docs/v2/j3/verif-<lieu>-<essai>.jsonl`), les graines, le verdict, la décision (« — » sans
  décision requise).

Au lot L1, aucun lieu de l'acte II n'est livré : les deux tableaux sont vides.

## Livraisons

| Lieu | Commit de livraison | Décision |
|---|---|---|

## Recalages

| Lieu | Levier | Clé | Avant | Après | Essai | Graines | Verdict | Décision |
|---|---|---|---|---|---|---|---|---|
