# Seconde contre-épreuve de la tâche S1-1d, après ses corrections (décision 70 f)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-1d. Tête éprouvée : `j3` = 9e5d63b, dix commits après 3c683d4
(`contre-s1-1d.md`, renvoyé). Copie propre : `/tmp/contre-s1-1d-b` ; rejeu, mutations, mon banc et la base se jouent dans trois
autres copies jetables. Rien n'a changé dans `src/`, `tests/` ni `tools/`. Tout est joué **sous charge** (`nice -n 19`). Aucun
run de CI, aucune mesure de coût.

**Verdict : tenu.** Les six défauts (D1, D2, m1 à m4) sont corrigés et chaque correction est reproduite. L'auteur n'en a refusé
aucun. Aucun défaut bloquant ni majeur ne reste. Deux mineurs neufs (n1, n2), qui ne demandent pas de troisième passe.

## 1. Défaut par défaut

| Défaut | Avant, rejoué | Après, à 9e5d63b | Verdict |
|---|---|---|---|
| **D1**, le panneau Pouls sort de la fenêtre | banc étendu sur l'écran d'avant (ff82033, quatre lieux) : 72 relevés, **65 manquements**, code 1 ; Garde hors de la fenêtre au Dédale et à Carmin en 369 × 905 ; Menace / panneau 232 × 9 px à La lampe | `verifier-ecran --fenetre`, six lieux, joué deux fois : 99 relevés, **0 manquement**, 0 texte coupé, code 0 ; mon banc (§ 2) : 0 | tenu |
| **D2**, ni cran en cours ni verrou au portrait | essai n° 16 de `fenetre-s1` en échec à b81d5f5 et à ff82033 | vrai navigateur, 369 × 905 : « Franc en cours · verrouillé · 4 pouls » ; de même aux deux autres tailles, dans le cran | tenu |
| **m1**, « il faut 5 S » | essai en échec à c9238d1 | 1 S à Carmin et au Dédale, 5 S aux quatre autres, égal à `tresorMinPoussee` | tenu |
| **m2**, un cran refusé se montre accepté | essai en échec à c9238d1 | mon essai, 50 images de la même trame en pause, pour les trois réglages : le cran tenu reste, le refus est écrit, rien n'est soumis | tenu |
| **m3**, douze mutations sans essai | les douze survivaient | C1 à C12 : douze sur douze prises ; l'essai vide clique maintenant le cran 4 et cite son ancienne forme | tenu |
| **m4**, une Morsure due sans borne | essai en échec à c9238d1 | la première reproduction (panneau ouvert 600 tics, puis fermé) n'ouvre plus d'aperçu ; sans jeton, le refus vient au 121e tic | tenu ; voir n1 |

## 2. Mon banc : trois verrous à la fois

Le banc de l'auteur ne change que le Cran. Le mien change les trois réglages, attend, puis reclique : c'est le cas le plus long à
écrire. Cinq lieux (Éveil n'a pas de réglage), graines 1 et 2, trois tailles, huit instants : 240 relevés, 2 160 textes de crans.

- 0 bouton hors de la fenêtre, 0 texte hors de son cran, 0 place couverte.
- Une paire de boîtes de texte se touche sur 3 px (La lampe, graine 2, 1400 × 966 : « en cours » et la ligne de la Curiosité).
  Capture regardée : ce sont les interlignes, les lettres ne se touchent pas.
- Témoin : un texte grossi exprès est relevé dans les dix parties. Le premier passage de ce relevé ne lisait aucun texte (mauvaise
  place) ; je l'ai jeté, corrigé et rejoué.

Captures regardées : La lampe (1400 et 823), Carmin (823 et 369), Le dédale (369), La lampe (369). Elles se lisent.

Banc des gestes, six lieux, graine 3 : 55 gestes, 0 sans retour, 0 sans effet ; Morsure 1 sur 1, cran 3 sur 3 ; code 0.

## 3. Essais avant le code

Rejoués commit par commit. Aucun commit d'essais ne touche `src/`. Les dix messages portent les deux lignes de fin.

| Essais → code | Échecs aux essais | Échecs au code |
|---|---|---|
| b81d5f5 → ff82033 (banc), 4e4d540 (écran) | 6 sur 35, dont `verifier-ecran` qui ne se charge pas ; 4 à ff82033 | 0 sur 87 |
| c9238d1 → fa182fa | les deux fichiers ne se chargent pas ; avec mes bouchons, 10 sur 71 | 0 sur 99 |
| 52c47af → 12fc42d | 1 sur 100 | 0 sur 100 |

De 4e4d540 à fa182fa, la fumée de `mutations-s1d` échoue : 4e4d540 a déplacé le motif de G13, c229f97 le remet. À la tête, elle
passe.

## 4. Mutations

`tools/sondes/mutations-s1d.mjs` sur une copie jetable, en un seul passage : **66 sur 66 prises**, dont C1 à C26.

Les miennes, 18, sur les corrections : 14 prises, 4 survivent.

| Mutation | Sort |
|---|---|
| Z2, Z3, Z16 (oublis d'état) ; Z4, Z10 (signes) ; Z7, Z8, Z9, Z11, Z13, Z14, Z15, Z17, Z18 | prises |
| Z1 (ordre) : les verrous lus après les réglages | **survit** |
| Z12 : le cran déjà tenu, recliqué, ne verrouille rien à l'écran | **survit** |
| Z5, Z6 : le panneau monté ignore l'Économie, ou l'Objectif | survivent : la Menace, sous l'Objectif, descend plus bas qu'eux dans l'essai |

## 5. Suite complète

`nice -n 19 npm test` à 9e5d63b : 2 883 essais, 2 877 passent, **6 échouent**, les six de la dette nommée (590, 591, 735, 737, 738,
2652). Aucun intermittent d'allocation. 2 295 s sous charge. `npm run verifier` : code 0.

Le nombre de boutons du banc de la fenêtre n'est pas stable : 1 124 au rapport, 1 117 puis 1 148 chez moi, même graine, même
code. Le banc attend en temps réel. Ce nombre ne doit pas servir de référence ; le compte des manquements, lui, ne bouge pas.

## 6. Ce qui reste

**n1, mineur : « tu as ouvert autre chose » est faux quand c'est le jeu qui ouvre.** `src/interface/controle.js`, `rendreMorsure`.
La feuille de la merci et la pioche s'ouvrent d'elles-mêmes. Pendant une Morsure due, le joueur lit alors « Morsure annulée : tu as
ouvert autre chose. », sans avoir rien fait, et son épingle est déjà levée.
Reproduire : trames fabriquées, Morsure due, puis `coeurAMerci` (ou la pioche ouverte) ; la ligne vient au tic suivant.
Attendu : une phrase vraie dans les deux cas, par exemple « Morsure annulée : autre chose s'est ouvert. »

**n2, mineur : le cran déjà tenu, recliqué, n'a pas d'essai (Z1, Z12).** Le code est juste : la règle verrouille le réglage 300 tics
et l'écran le dit (rejoué). Mais rien ne le garde.
Attendu : un essai qui clique le cran tenu, puis un autre.

Non vérifié : un vrai téléphone, un autre navigateur que Chromium sans tête, un joueur humain, une partie jouée où n1 arrive.

## 7. Au directeur

1. **Le portrait de l'acte II** : d'accord avec l'auteur, accepter le panneau sur le bas du disque en T1 et revoir en T2.
2. **Seuil de Poussée à Carmin et au Dédale** : d'accord, garder 1 S ; la phrase suit la donnée.
3. **Trois fins de verrou dans la trame** : d'accord. L'écran les déduit bien (au Dédale joué, à 1 tic près), mais c'est une
   déduction ; la trame est sa place.
4. **Morsure due** : la borne de 2 pouls et l'abandon me paraissent bons. Ce sont deux règles d'écran que le cahier ne donne pas :
   à inscrire. n1 peut suivre avec elles, dans S1-1e.
5. Restent ouverts, sans changement : « 0:30 » à La lampe, et [Carnet] cinquième bouton de coin.
