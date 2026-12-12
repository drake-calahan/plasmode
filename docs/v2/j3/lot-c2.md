# Lot C2 du J3 : colonies de P, Retenue, trésor de l'acte II (§ 7.1, rang 4)

Tête de départ : 8631fdd (contre-épreuve de C1c). Branche `j3`. Aucun run de CI. Toutes les durées locales sont **sous
charge** (machine de 4 cœurs partagés, calculs sous `nice -n 19`, au plus 2 processus lourds).

Le lot est fait **dans l'ordre du cahier et arrêté proprement avant J3-19** : J3-05, J3-06 (sans son troisième seuil),
J3-09 et le chargeur sont faits ; J3-19 (champs 36 à 38 de la trame, événement 38 `typeEnAttente` de la décision 73 f,
refonte des six essais de taille) n'est pas commencé (§ 3).

## 1. Fait

| Règle | Essais (commis seuls, vus en échec) | Code | Preuve |
|---|---|---|---|
| J3-05 : colonies de P (logistique discrète par tic, K_col 120, r 0,15 par pouls, lysat stérile sous 1e-6, événement `lysat` 39) et Retenue (crans 2, 4, ∞ P par pouls ; plafond cran/60 par tic au prorata des cellules, dans l'absorption du transport après la lampe ; commande `retenue` 14 ; notion fermée `retenue`) ; scène `sceneColonie` | 4645d4b (tests/retenue.test.mjs, 8 essais ; codes de trame-format, commandes, commandes-j2 refondus, ancienne forme citée) | 6b3e9b1 | vus en échec dans une copie jetable : chaque essai de retenue.test.mjs « scenes.js doit exporter sceneColonie » ; puis 8 sur 8 |
| J3-06 : aperçu de la Retenue (`apercuRetenue` : extraction par pouls, équilibre N*, pouls avant le lysat, N dans 10 pouls ; `retenueSuivi` déclaré par organisme, calculé en fin de pouls) | b2faa9d (tests/retenue-apercu.test.mjs, 3 essais) | 4088de0 | vus en échec : 0 sur 3 (« retenue.js doit exporter equilibreColonie », « … apercuRetenue ») ; puis 3 sur 3 |
| J3-09 : trésor de l'acte II (plafondCoeur : PLAFONDS[2] = 120 S, 60 P, ou le plafond [s, p] du lieu ; trésor nul au départ ; P du trésor périssable ; repu par nutriment ; provisoire inchangé) et chargeur (`nutriments`, gisement `colonie`, `plafond`, validés en entiers, refus en français) | 0988214 (tests/tresor-acte2.test.mjs, 6 essais) | 648ae3e | vus en échec : 1 sur 6 (le point 4, repu par nutriment, passait déjà : comportement d'avant, § 4) ; puis 6 sur 6 |
| La scène de tous les champs (tests/etat.test.mjs) connaît `organismes[].retenue`, `organismes[].retenueSuivi`, `etatJ2.colonieK`, `colonieTaux`, `sterile` | 5e62903 (essai seul, **après** le code : § 4) | — | 2 sur 2 |
| docs/v2/modele.md (§ 3.16, commande, événement, scène) ; docs/v2/trame.md (refus 14, événement 39) | 0f4e2a6 (modele.md) ; trame.md dans 6b3e9b1 | — | tests/modele.test.mjs 3 sur 3 |

Fichiers du code : src/logique/retenue.js (neuf), transport.js, sol.js, corps.js, monde.js (champ d'organisme `j3`),
regles.js, commandes.js, trame-format.js, trame.js, scenes.js, coeur.js, lieux/charger.js ; src/jeu/creux.js (les champs
`j3` hors des états creux de version < 4).

Une régression née de 6b3e9b1 a été trouvée par la suite et corrigée dans 648ae3e : la clé `plafond: null` ajoutée au
modèle `etatJ2.lieu` changeait l'empreinte de tous les lieux du J2 (un objet de `etatJ2` changé par le lieu est haché
entier) ; d'où des échecs d'arene-j2 (empreinte) et de J2-45 (journaux rejoués). La clé est ôtée du modèle et posée par le
chargeur seulement quand le lieu la donne ; l'empreinte de contact aux tics 0 à 3 000 est redevenue égale à celle de
8631fdd (sonde hors dépôt), et tresor-acte2, arene-j2, retenue, lieu, plafond, donnees-lieux passent 56 sur 56.

La suite complète à 0f4e2a6 (759 s sous charge) a montré deux autres défauts du lot, corrigés ensuite :

- l'essai « trame-j2 : codes neufs » comptait 38 événements (« 39 !== 38 ») : refondu à 39 avec lysat 39, ancienne forme
  citée (64b271d) ;
- **le plafond de la Retenue allouait à chaque tic** : plafonnerRetenue recevait absorption·dt en argument, un nombre à
  virgule mis en boîte à chaque appel (16 octets par organisme et par nutriment, colonie ou non). Échouaient : « décision
  91 (b) … aucun compilateur ne compile crediterTresor » (« 3000 tics sur 3000 allouent dans le transport (96000 octets
  en tout) »), « J2-43 b : le tic seul tient son budget d'allocation » (174 984 octets pour un seuil de 24 728) et les deux
  essais d'allocation de tests/tic.test.mjs (104 280 octets pour un seuil de 34 384). Corrigé dans 2afcf86 (absorption
  recalculée dans plafonnerRetenue) ; rejoués seuls, 5 sur 5.

## 2. Mutations

Appliquées une à une dans une copie jetable de 0f4e2a6 (/home/user/c2-essai, détachée), sur tests/retenue,
retenue-apercu et tresor-acte2 (`nice -n 19 node --test --test-concurrency=1 …`, script hors dépôt mutants.sh) ; **toutes
prises** :

| Mutation | Essais en échec |
|---|---|
| signe : la repousse retranchée des réserves | 5 (J3-05 points 1, 2, 4, 5 ; J3-06 aperçu) |
| taux par seconde : r au lieu de r/60 dans la repousse | 5 (J3-05 points 1, 3, 5, 6 ; J3-06 aperçu) |
| oubli d'état : le lysat non marqué stérile | 2 (J3-05 points 3 et 6) |
| bord : seuil du lysat ignoré (N < 0) | 2 (J3-05 points 3 et 6) |
| plafond du cran lu par seconde (cran/6) | 3 (J3-05 points 2 et 4 ; J3-06 aperçu) |
| prorata du plafond oublié dans le transport | 3 (J3-05 points 2 et 4 ; J3-06 aperçu) |
| équilibre : racine basse | 1 (J3-06, N*) |
| trésor : plafond du lieu ignoré | 1 (J3-09 point 1) |
| trésor : le provisoire lit le plafond du lieu | 1 (J3-09 point 5) |
| chargeur : plafond accepté hors de l'acte II | 1 (J3-09, chargeur) |

## 3. Non fait

- **J3-19** (champs 36 et 37 venus de C1 par la décision 70 c, champ 38 de la Retenue ; événement 38 `typeEnAttente` de la
  décision 73 f ; refonte unique des six essais de taille, ancienne forme citée ; lecteur-trame ; trame.md) : non commencé,
  arrêté par la taille du lot. L'état déclaré qu'il lira est en place : `organismes[].retenueSuivi` (6 colonnes par ligne :
  N, K, demande du dernier pouls, extraction prévue au cran, pouls avant le lysat, cran) est calculé à chaque fin de pouls.
- **J3-06, troisième seuil** (le champ 38 rendu à chaque pouls égal à l'aperçu) : attend J3-19.
- **Vigilance + 2 au lysat** (partie 2) et **`rivales[].retenue`** (L1, partie 2) : hors du rang 4, non faits.
- Delta reconnu par les structures sur la colonie : la scène pose les cellules directement (§ 6).

## 4. Écarts

- **J3-05 point 3** : le cahier demande la mort de la colonie sous Piller avant 1 800 tics avec 6 cellules sur la colonie ;
  mesuré, 6 cellules ne la tuent pas (§ 5). L'essai porte sur 13 cellules (la colonie tenue entière), l'en-tête de
  tests/retenue.test.mjs cite le cahier et les mesures. Au directeur (§ 6, 1).
- **J3-09 point 4** passait avant le code : repu était déjà évalué par nutriment (bits 0 et 1 du champ 11) ; l'essai est
  gardé comme garde du comportement.
- **Essai de la scène de tous les champs** (tests/etat.test.mjs) écrit après le code de J3-05 (5e62903 après 6b3e9b1) :
  la suite complète l'a montré en échec sur 6b3e9b1 (« retenue ne change jamais », puis les tableaux de colonie « changent
  en place ») ; l'extension a été écrite ensuite. Écart de méthode.
- **Régression d'empreinte** de 6b3e9b1, corrigée dans 648ae3e avec le code de J3-09 et non dans un commit à part.
- **Deux défauts de 6b3e9b1 vus seulement par la suite complète** (§ 1) : le compte des événements de trame-j2 non refondu
  au commit des essais (refondu après le code, 64b271d) ; l'allocation du plafond à chaque tic (2afcf86), que les essais
  ciblés de J3-05 ne voyaient pas. Leçon : la suite complète avant chaque commit de code d'un lot qui touche au transport.
- Choix de lecture non tranchés par le cahier, faits au plus simple et portés au directeur (§ 6) : Retenue indexée par le
  numéro du lieu (32 lignes ; au-delà, Piller) ; parPouls de l'aperçu = demande du dernier pouls plafonnée au cran ;
  EPUISEMENT_MAX = 600 pouls ; champ `dixPouls` en plus ; au chargeur, une colonie est un gisement de P, et sans
  `parCellule` la quantité initiale est `capacite` répartie à parts égales ; `plafond` refusé hors de l'acte II.

## 5. Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Tic de mort de la colonie sous Piller, sceneColonie graine 1, selon les cellules sur la colonie | 6 : 4 268 ; 7 : 2 741 ; 8 : 2 071 ; 9 : 1 677 ; 13 : 972 | sonde hors dépôt (proto.mjs, au conteneur), `nice -n 19 node proto.mjs` |
| Variantes à 6 cellules (corps de rayon 5 à 7, pont élargi, réserves de P vides) | aucune mort avant 1 800 tics ; extraction au plus ≈ 6 à 7 P par pouls | idem |
| Écart de l'aperçu à l'effet mesuré 10 pouls plus tard (20 graines, chauffe 300 tics sous Piller, 6 cellules) | cran 0 et 1 : 0,0000 ; cran 2 : P moyenne 0,0451, max 0,0467 ; N moyenne 0,0264, max 0,0276 (seuils 0,15 et 0,30) | sonde hors dépôt (proto-apercu.mjs) |
| Durée de tests/retenue.test.mjs ; tests/retenue-apercu.test.mjs | ≈ 7 s ; ≈ 6 s | `nice -n 19 node --test tests/retenue.test.mjs` |
| Suite complète à 0f4e2a6 (avant les corrections de 64b271d et 2afcf86) | 1 641 essais, 11 échecs : les six de la dette, plus 34, 1053, 1456, 1457 (allocation du plafond) et 1514 (compte des événements) ; 759 s | `nice -n 19 npm test` |
| Suite complète à 2afcf86 | 1 641 essais, 1 635 réussis, **6 échecs, ceux de la dette seuls** (349, 350, 447, 449, 450, 1550) ; aucun échec d'allocation R2 ; 716 s | `nice -n 19 npm test` |
| Essais d'allocation rejoués seuls à 2afcf86 | 5 sur 5 | `nice -n 19 node --test --test-name-pattern="allocations\|J2-43 b : le tic seul tient\|aucun compilateur ne compile crediterTresor" tests/tic.test.mjs tests/perf-j2.test.mjs tests/alloc-rares.test.mjs` |
| Vérification | code 0 ; « vérification : 192 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| Registre des tâches | `"ok": true`, aucune violation ; attentes P0-2 et C2-1 (« aucune contre-épreuve inscrite ») | `node tools/verif-j3.mjs --taches` |
| Dix mutations (§ 2) | toutes prises | script hors dépôt mutants.sh, copie jetable de 0f4e2a6 |
| Heures-cœur du lot au conteneur | ≈ 2, estimées (budget.md) ; aucun run de CI | — |

## 6. Au directeur

1. **J3-05 point 3** : à 6 cellules, la colonie survit à Piller (mort au tic 4 268, graine 1) : l'extraction par cellule
   est bornée (≈ 1 P par pouls et par cellule dans sceneColonie, le puits étant le périssable du P de l'organisme).
   Proposition : point 3 à 9 cellules au moins (mort au tic 1 677) ou à la colonie tenue entière (13, tic 972, choix de
   l'essai actuel) ; sinon une règle ou une donnée neuve (r, K_col, ou débit de cellule), à trancher.
2. **Delta** : le cahier parle d'un Delta sur la colonie ; la scène pose les cellules sans passer par les structures.
   Proposition : garder la scène telle quelle pour J3-05 ; la reconnaissance du Delta reste aux lieux (partie 2).
3. **Lectures faites** (§ 4) : index de la Retenue par numéro du lieu (< 32), parPouls, EPUISEMENT_MAX 600, `dixPouls`,
   colonie de P au chargeur, plafond refusé hors de l'acte II, notion `retenue` dans NOTIONS_J3. À confirmer ou à changer.
4. **J3-19 et le troisième seuil de J3-06** restent au lot C2 (ou au lot suivant que le directeur désigne) : champs 36 à
   38, événement 38, six essais de taille refondus une fois.
5. Vigilance + 2 au lysat et `rivales[].retenue` : à la partie 2, comme le cahier les range.
