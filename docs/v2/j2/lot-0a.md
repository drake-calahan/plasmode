# Lot 0a « corps de l'acte I » (tâches 0 et 2 à 10) — rapport

Branche j2-corps, base 1b9b754 (tâche 1 fusionnée dans j2). Cahier : jalon 2, § 0.8 (décisions 31 à 42), § 3, § 7.2,
§ 8. Ce rapport est écrit au fil des tâches ; sa version finale est au dernier commit du lot.

## Tâche 0 — la dette des quatre essais du J1 (décision 31)

Relevé de départ, sur 1b9b754 (`nice -n 19 npm test`, 3 min 12 s sous charge ; 730 essais, 726 réussis, 4 échecs, 0 sauté,
0 à faire). Les quatre échecs sont les essais nommés par la décision 31, et eux seuls :

| Essai | Valeur relevée | Règle du J2 qui le reprend | Tâche où la règle entre |
|---|---|---|---|
| (a) coupe d'une vraie boucle contournée (5 graines) | graine 1 en échec (510 s, boucle (85, 66)-(86, 67) : + 0,006 de flux sur la route pour 0,252 coupé ; seuil 0,025) ; graines 2 à 5 contournées | § 3.10.3 : « ta coupe » laisse une cicatrice (aucune naissance à ≤ 3 cellules pendant 360 tics) | 4 |
| (b) famine, graines 1 à 5 | lointain / proche à +180 s : 0,4019/0,3952 ; 0,4245/0,3907 ; 0,3268/0,3750 ; 0,3786/0,3563 ; 0,4390/0,3527 ; moyennes 0,3942/0,3740 | § 3.10.11 : corps recomposés à chaque tic, correction de matière par corps | 8 |
| (c) famine, graines 1 à 20 | moyennes 0,392/0,379 ; lointain au-dessus du proche dans 11 graines (1, 2, 4, 5, 8, 9, 13, 14, 16, 19, 20) | idem | 8 |
| (d) trésor à deux nutriments (base 05807ab) | graine 1 : 5,25 et 276,75 pour la base 10,41 et 346,74 | § 3.10.11 et l'économie (correction par corps ; un trésor dépensé par la Poussée) | 5 et 8 |

Aucune des règles qui les reprennent n'existait avant ce lot : chaque essai est rejoué après la tâche qui pose sa règle
(commande de rejeu : `nice -n 19 node --test --test-name-pattern="<début du nom>" tests/<fichier>.test.mjs`), et le
verdict est écrit à la section finale de cette tâche, avec la cause mesurée et la sous-règle si l'essai reste rouge.
Aucun des quatre n'est touché.

## Décision 37 — la part de la croissance payée par le trésor

Mesure du 08/12 sur 1b9b754 (script hors dépôt, mêmes boucles que tools/arene.mjs ; sous charge, sans temps) :
- **Éveil, scripté (politiqueEveil), graines 1 à 10, 2 400 tics** : dépense du trésor 0,000 S dans chaque graine, matière
  construite 307,7 à 365,8 S : part de la croissance payée par le trésor **0** ; part des tics où le trésor de coeurs[0]
  est à son plafond (15 S) : 0,229 ; 0,341 ; 0,364 ; 0,243 ; 0,271 ; 0,000 ; 0,318 ; 0,391 ; 0,323 ; 0,155 (moyenne 0,264).
- **Partie de référence, joueur prototype, graines 1 à 10, 6 000 tics** : dépense 0 dans chaque graine (construit 2 034,6
  à 2 282,3 S) ; la scène est hors lieu (acte 0), le trésor n'a pas de plafond : temps au plafond 0.
- La Lampe n'existe pas encore (lot L) : elle n'est pas mesurée ici.
- Cause, structurelle : sous les règles du J1, rien ne sort du trésor vers le corps (`depenser` n'a aucun appelant ; le
  trésor ne quitte un cœur que vers le sol, à sa mort, ou vers un autre cœur, à la fonte). Sous les règles du J2 de ce
  lot, la seule sortie vers le corps est la Poussée (§ 3.10.4 : le trésor versé au stock de la cellule du cœur), qui
  dépend d'une commande. Sans Poussée jouée, la part reste nulle par construction.
- **Au directeur (avant le lot E)** : la part est nulle tant que personne ne pousse ; elle se mesurera sur les parties de
  l'expert (lot L, J2-23 : dépense/prélèvement) une fois la Poussée posée (tâche 5). Proposition : accepter le constat
  pour les scènes et les automates sans Poussée, et juger l'économie sur J2-23 et J2-24.
