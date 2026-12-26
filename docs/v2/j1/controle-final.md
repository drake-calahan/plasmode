# Contrôle final du jalon 1 « Éveil »

**Verdict : jouable.** Sixième contrôle, 08/12/2026, sur j1 à d85fa45 ; fusionné dans v2 (82ffe8c). Les cinq contrôles
précédents ont refusé l'annonce ; leurs restes et les arbitrages du directeur sont à la fin du cahier du jalon (lot A au
§ 7.5, puis cinq blocs sur les contrôles du lot C). Le rapport détaillé du lot C est docs/v2/j1/lot-c.md (§ 11 à § 14).

## Critères

| Critère | État | Mesure du contrôleur |
| --- | --- | --- |
| J1-01, J1-02, J1-03 | tenu | arene, graines 1 à 10 : scripté gagne (tics 1 380 à 1 690), inerte perd 10/10, Appel : rapport 4 |
| J1-04b | tenu | 30 parties, invariant au pire 4,1e-15, identité 2,7e-15 |
| J1-05, J1-05b | tenu | Node : 240 empreintes identiques après restauration ; banc : 280 s égales sur 280, graines 1 à 3 |
| J1-05a | en partie | Node 22, Node 24 et Chromium identiques (graines 1 à 3, 4 800 tics, deux chargements) ; Firefox et WebKit non mesurés : moteurs.yml ne se déclenche que depuis main |
| J1-07, J1-08 | tenu | 15 parties sans mort ; part reliée moyenne 0,996, minimum 0,9625 |
| J1-10, J1-25 | tenu | tenu de 1 130 à 1 300 ; chronique dans l'ordre et repu avant victoire 5/5 |
| J1-11 | tenu | 100 victoires sur 100 à l'écran, Wilson [0,963 ; 1] |
| J1-13a | tenu | 2 000 cellules, charge 0 : moyenne 1,246 ms, p99 2,204 ms |
| J1-14, J1-15, J1-16, J1-18 | tenu | graines 1 à 10 au plan ; touchers 1 à 12 : carré 1 166/1 200, disque 1 173/1 200 |
| J1-19 | tenu | doigt 823 × 707 et souris 1 280 × 720 : commandes et loupe justes, erreurs vides, captures regardées |
| J1-20 | publié | A4, A8 et part « circuit » publiés (lot-c.md) |
| J1-21 | dette nommée | ABBA : la v2 coûte de 1,6 à 2,4 fois le témoin v1 (seuil 1,3) ; l'attente de la carte domine |
| J1-22 | tenu | pilote 0,70 à 0,72 ms par tic |
| J1-23 | publié | 5 063 cellules, K = 3 : tic moyen 116 ms au substitut |
| J1-24 | tenu | trois victoires à × 4, pire seconde 0,89 ms |
| J1-26 | tenu | /v2/ charge le nouveau jeu aux deux tailles, erreurs vides ; racine servie depuis main inchangée (529eeda). Au premier passage d'un visiteur déjà venu, le cache hors connexion sert l'ancienne version ; la suivante charge la nouvelle |
| J1-28 | reporté | Franc et Fort au J2 (arbitrage du lot A) |

npm test : 702 essais, 698 passent ; les 4 échecs sont la dette nommée ci-dessous. npm run verifier : 116 fichiers, syntaxe
correcte. Aucun essai sauté ni marqué « todo ». Aucun test retiré ni affaibli hors des arbitrages écrits.

## Restes pour le J2

1. **Dette nommée, quatre essais rouges** (arbitrage du 07/12, 18 h 45) : « émergence : la coupe d'une vraie boucle est
   contournée (5 graines) » (règle 5873746) ; « émergence : famine (graines 1 à 5) » et « (graines 1 à 20) » ; « trésor :
   à deux nutriments (base 05807ab) » (baisse à dca19e5 et 59bc60c). Le J2 les corrige ou les arbitre ; personne ne les
   affaiblit.
2. **J1-21** : coût de la peau au substitut, dette nommée ; à reprendre avec la dette datée de la peau (R6).
3. **J1-05a** : Firefox et WebKit, au premier passage de moteurs.yml depuis main (ou plus tôt si le déclenchement le permet).
4. **Difficulté binaire** (mesure du 07/12, 1 050 parties) : 0 victoire sur 50 sans Appel vers une tache, 3 sur 50 pour
   « le plus proche, flocons tenus compris », 50 sur 50 dès que les deux gestes sont connus ; aucune défaite par la mort
   du corps. Le J2 porte un critère de gradient de compétence.
5. **Économie** : le trésor ne paie jamais la croissance ; plafond de l'acte I à 15 S (donnée du lieu ; PLAFONDS de
   coeur.js garde 60 S pour un cœur hors lieu).
6. **Règles adoptées au J1 que le J2 reprend** : un corps sans cœur n'absorbe pas ; « tenir » = cellule d'un corps à cœur ;
   cœur dans le plus grand morceau sans coupe ; refuge du cœur ; détresse sous 15 cellules avec sortie à 20, armée après
   20 cellules ; delieGele déclaré ; chronique d'Éveil recalée (F1 300, F2 700, victoire 1 750).
7. **Mineurs** : graines hors plan 11 (J1-18 disque 94/100) et 12 (J1-15, 2,5 s) ; préférence du banc tache.mjs
   (&pref=partie2 garde l'ancienne entrée « tache ») ; biais de position en scène miroir (l'ouest gagne 0,69) à chercher
   avant les rivales.
