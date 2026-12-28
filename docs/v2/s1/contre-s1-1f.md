# Contre-épreuve de la tâche S1-1f, « le corps n'obéit qu'au joueur » (décision 154)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-1f. Tête éprouvée : `j3` = e20abb0 (code à 248af7c). Copie propre :
`/tmp/contre-s1-1f` ; le rejeu de l'historique et les mutations se jouent dans deux autres copies jetables. Tout est joué **sous
charge** (4 cœurs, `nice -n 19`). Aucun run de CI, aucune mesure de coût.

**Verdict : renvoyé**, pour un seul défaut majeur, **D1** : « d'abord » fait encore perdre une épingle, la Morsure (154 g). Le reste
tient : la règle, les Scriptés, le refus « déjà là », la ligne d'état et les relevés sont reproduits, partie par partie. Deux
seuils ne sont pas atteints ; l'auteur le dit et le directeur les a tranchés (154 o). Un troisième, S1-05, n'est pas reproduit
chez moi : la cause est antérieure au lot (m6).

## 1. Les critères, rejoués

Commandes du rapport, graines 1 à 10. « Identique » : mes relevés et `docs/v2/s1/releves/s1f-*` comparés ligne à ligne, durées ôtées.

| Point | Constat | Verdict |
|---|---|---|
| S1-12, J1-01, J2-38 : Scriptés de l'acte I | 10 sur 10 à Éveil, au Détour, à Premier contact, à La lampe ; J2-38 identique | tenu |
| J1-02, J2-39 : inerte | 0 victoire partout ; J2-39 identique aux trois lieux | tenu |
| J3-68, Le dédale | 10 sur 10 ; identique | tenu |
| S1-11, naïf et écran, Premier contact | naïf **8** (perd 7 et 10), écran **9** (perd 5), inerte 0 ; identique. Seuils 7 et 9 tenus ; 10 et 10 avant | tenu |
| S1-16 b, naïf avec Tenir | 7 (perd 4, 5, 8) ; identique | tenu |
| S1-08 | premier pas de B : médiane 29 ; avec « d'abord », A usée 0 ; identique | tenu |
| S1-10, écran | Éveil 0 ; Premier contact 0 ; La lampe 0,07 % ; Dédale 0 | tenu |
| S1-10, écran, Le détour | **5,7 % pour 5 %** : 26 épingles usées, toutes pendant une Poussée ; écart déclaré, accepté en 154 (o) 3 | non reproduit (seuil) |
| S1-10, Scripté au Dédale | 0 sur 87 épingles ; 10 sur 10 | tenu |
| S1-05, tout bouton dans la fenêtre | **4 manquements** à La lampe, 0 aux cinq autres lieux (§ 5, m6) | non reproduit |
| J3-100, Dédale à l'écran | gagné au tic 5 650, 0 commande manquée, code 0 | tenu |
| 154 (e), Morsure à 300 tics | sans `usureMorsure` : naïf 8, écran 9, naïf avec Tenir 5, inerte 0, Scripté 10 ; avec : 8, 9, 7, 0, 10. Au moins autant partout | tenu, mais voir D1 |
| 154 (a, m), les pertes viennent de la règle | sans les deux données, écran 10 et naïf 10. Écran 5 : l'Appel en (76, 55) s'accroche, partie perdue au tic 5 999. Naïf 7 et 10 : 38 et 42 Morsures pour 4 et 5 Appels | tenu |
| 154 (f), aucun Appel en silence | tout toucher essayé sur le corps ou près d'Azur répond ; reste m2 | tenu |
| **154 (g), « d'abord » ne fait plus perdre l'autre épingle** | vrai pour un Appel, **faux pour une Morsure** | **non reproduit (D1)** |
| 154 (c, d), captures | cinq captures regardées, de 1400 × 966 et 369 : l'épingle à pointe se distingue d'un flocon ; la ligne d'état se lit | tenu |
| 154 (b), v2 ancêtre de j3 | ce2a877 est un ancêtre de e20abb0 | tenu |

## 2. Essais avant le code

Rejoués commit par commit. Aucun commit d'essais ne touche `src/`. Tous les messages portent les deux lignes de fin.

| Essais → code | Échecs aux essais | Échecs au code |
|---|---|---|
| 129f264 → 3e045fc | 1 sur 3 | 0 sur 7 |
| 3730983 → 5645999 | 9 sur 10 | 0 sur 10 (voir m3) |
| cf8aad3 → b688357 | 2 sur 2 | 0 sur 2 |
| bd198a4, 40db3a7 → 13e2267 | 8 sur 9, puis le fichier ne se charge pas | 0 sur 10 |
| 01e7627, 531a350 → f4223ff | 2 sur 11, puis 3 sur 12 | 0 sur 12 |
| ceb3214, cf2747d → 248af7c | 1 sur 13, deux fois | 0 sur 13 |

Diff lu ligne à ligne. Les essais refondus citent leur ancienne forme. L'écran lit la trame, pas l'état logique. Je n'ai pas
trouvé d'essai affaibli, ni de règle ou de donnée de lieu changée hors de la décision 154.

## 3. Mutations

Celles de l'auteur : `mutations-s1f.mjs` **35 sur 35 prises** (dont Z1 et Z12), `mutations-s1a.mjs` 26 sur 26, C7 de `mutations-s1d`
et R3 de `mutations-i3` prises.

Les miennes, 17 :

| Mutation | Sort |
|---|---|
| K1, K7b (signes) ; K2, K4 (ordres) ; K3 (oubli d'état) ; K9, K10, K12, K13, K15 | prises, 10 |
| K8 (ordre) : la distance infinie rendue avant l'usure ; une Morsure sans chemin ne s'use jamais | **survit** (m5) |
| K11 : la Morsure d'une rivale reçoit aussi les compteurs d'usure | **survit** (m5) |
| K6b (oubli) : une pointe sans direction garde l'ancienne | **survit** (m5) |
| K14 : la ligne d'état ne regarde plus le type de l'épingle | survit ; `etatCorps` lit aussi l'ordre de la trame, une double garde |
| K5 : l'attrait non recalculé après une Morsure usée | survit ; équivalente, empreintes égales sur 700 tics |
| K6, K7 : les mêmes que K6b et K7b dans `pointesCap` | survivent ; code mort dans les lieux (`capContinu` 0) |

## 4. Suite complète

`nice -n 19 npm test` à e20abb0 : 2 924 essais, 2 916 passent, **8 échouent**, 6 272 s. Six sont la dette nommée (601, 602, 759, 761,
762, 2693). Les deux autres, 1412 (`memoire.test.mjs`) et 1673 (fumée de `perf.mjs --fil`), sont des processus enfants tués par leur
délai (110 s et 120 s) : mes mutations et un Chromium tournaient en même temps. **Rejoués seuls, les deux passent** (77 s et 26 s).
Ce n'est donc pas une suite à six échecs d'un seul tenant, que je n'ai pas obtenue. `npm run verifier` : code 0.

## 5. Défauts

**D1, majeur : « d'abord » fait perdre une Morsure (154 g).** `src/logique/intention.js`, `morsureEstUsee`. La règle : « le compteur
d'usure d'une épingle est suspendu tant qu'une autre porte « d'abord » ». `user()` l'applique aux Appels ; `morsureEstUsee` ne lit
jamais `epingleDabord`. Le lot a créé l'usure de la Morsure (e) et la suspension (g) sans les croiser, et ne le dit pas.
Reproduire : Premier contact, graines 1 à 10, 300 tics ; Appel A en (68, 50), Morsure sur Azur, Appel B en (30, 90) ; `prioriser` B.
- Avec « d'abord » : la Morsure tombe (`morsureUsee`) après 418 à 898 tics, **10 fois sur 10**, alors que B porte encore « d'abord »
  (jusqu'à 1 057 à 1 397 tics). A est gardée.
- Sans « d'abord », mêmes gestes : la Morsure n'est pas usée en 1 500 tics, ou l'est plus tard (graine 1 : 1 438 contre 418).

C'est le geste du joueur qui coûte l'épingle : le corps va vers B, le bras de la Morsure n'avance plus, son compteur court.
Attendu : le compteur attend tant qu'`epingleDabord` porte une autre épingle, avec un essai vu échouer d'abord ; `modele.md` à jour.

**m1, mineur : les captures du lot ne sont pas versées.** `.gitignore` exclut `captures/` ; `git ls-tree` ne montre aucune `s1f-*`. Le
rapport (§ 6.1) dit pourtant `s1f-contact-823-repos.png` « versée », et le titre de 1e150b3 annonce « captures avant et après ».
Attendu : les verser, ou corriger les deux phrases.

**m2, mineur : [Appel] sur la feuille d'Azur vise toujours « étendue ».** `src/interface/controle.js`, cas `appel`. Sur un flocon
près d'Azur, l'Appel n'est pas du type gisement et finit à la première cellule touchée (6 cellules sur 1 034 à 1400 × 966 ;
graine 3, tic 2 500, (66 à 68, 38)). Les feuilles 93 et 94, ouvertes à côté d'Azur, n'offrent pas [Appel].
Attendu : le type que donnerait un toucher direct ; [Appel] aussi sur ces feuilles, ou la raison écrite.

**m3, mineur : 5645999, un commit de code, modifie des essais**, dont un de `obeit-s1f`. La règle est « essai commis seul ».

**m4, mineur : la comparaison sans `usureMorsure` ne se rejoue pas par la commande citée** (la sonde n'a pas cette option) et n'a
aucun relevé. J'ai retrouvé les valeurs en modifiant `contact.json` dans ma copie. Attendu : une option, ou un relevé.

**m5, mineur : trois mutations sans essai.** K8 : une Morsure sans chemin doit s'user. K6b : la direction remise à 8. K11 : l'essai
« une Morsure d'Azur ne porte aucun compteur » est vide, car Azur ne pose aucune Morsure dans cette partie.

**m6, mineur, antérieur au lot : la bulle « Cœur repu » couvre le panneau Pouls ouvert.** La lampe, graine 1, 823 × 707 (194 × 69 px)
et 1400 × 966 (365 × 98 px) : elle cache « en cours », le verrou et un nom de cran. `PLACES_BULLE` (`hud.js`) compte le bouton Pouls,
pas son panneau. **À e32a45a, avant S1-1f, le même banc relève 6 manquements.** Attendu : le panneau ouvert dans ces places.

Comment m6 a été vu, et sa limite : depuis un redémarrage de la machine, `verifier-ecran --fenetre` ne finit plus ici (52 minutes sans
un relevé ; bloqué aussi à e32a45a, donc le lot n'y est pour rien). J'ai joué le même banc en coupant les seuls dessins WebGL dans une
copie jetable : 99 relevés, 1 172 boutons, 0 hors de la fenêtre, 0 texte coupé, 4 manquements ; La lampe rejouée deux fois, à
l'identique. Le 0 de l'auteur n'est pas infirmé dans ses conditions : le banc attend en temps réel, et la bulle a pu s'effacer avant.

## 6. Non vérifié

Un joueur humain, un vrai téléphone, un autre navigateur. La Morsure usée et la feuille d'Azur ne sont vues que par des essais.

## 7. Au directeur

1. D1 est une correction courte (une condition, un essai). Elle change la durée de vie d'une Morsure sous « d'abord » : rejouer
   S1-08, S1-10 et Premier contact ensuite.
2. m6 fait douter de S1-05 comme mesure : son résultat dépend de la vitesse du rendu. Le banc devrait compter en tics.
3. Pour 154 (o) 2 : par essai, sur trames fabriquées, la ligne « Aucun Appel : ton corps attend » s'affiche déjà quand seule une
   Morsure est posée. Elle ne dit pas que mordre n'attire pas le corps.
