# Lot C2 du J3 : colonies de P, Retenue, trésor de l'acte II (§ 7.1, rang 4)

Tête de départ : 8631fdd (contre-épreuve de C1c). Branche `j3`. Aucun run de CI. Toutes les durées locales sont **sous
charge** (machine de 4 cœurs partagés, calculs sous `nice -n 19`, au plus 2 processus lourds).

Le lot est fait **dans l'ordre du cahier et arrêté proprement avant J3-19** : J3-05, J3-06 (sans son troisième seuil),
J3-09 et le chargeur sont faits ; J3-19 (champs 36 à 38 de la trame, événement 38 `typeEnAttente` de la décision 73 f,
refonte des six essais de taille) n'est pas commencé (§ 3).

Remis d'accord le 12/12/2026 (décision 78 e du J3, tâche T6) : J3-19 et le troisième seuil de J3-06 ont été faits ensuite,
aux corrections après contre-épreuve (§ 7) ; le point 3 de J3-05 est tranché par la décision 78 (a) et le reste du lysat
par la décision 78 (b) (§ 8). Les sections 1 à 6 décrivent le premier passage.

## 1. Fait

| Règle | Essais (commis seuls, vus en échec) | Code | Preuve |
|---|---|---|---|
| J3-05 : colonies de P (logistique discrète par tic, K_col 120, r 0,15 par pouls, lysat stérile sous 1e-6, événement `lysat` 39) et Retenue (crans 2, 4, ∞ P par pouls ; plafond cran/60 par tic au prorata des cellules, dans l'absorption du transport après la lampe ; commande `retenue` 14 ; notion fermée `retenue`) ; scène `sceneColonie` | 4645d4b (tests/retenue.test.mjs, 8 essais ; codes de trame-format, commandes, commandes-j2 refondus, ancienne forme citée) | 6b3e9b1 | vus en échec dans une copie jetable : chaque essai de retenue.test.mjs « scenes.js doit exporter sceneColonie » ; puis 8 sur 8 |
| J3-06 : aperçu de la Retenue (`apercuRetenue` : extraction par pouls, équilibre N*, pouls avant le lysat, N dans 10 pouls ; `retenueSuivi` déclaré par organisme, calculé en fin de pouls) | b2faa9d (tests/retenue-apercu.test.mjs, 3 essais) | 4088de0 | vus en échec : 0 sur 3 (« retenue.js doit exporter equilibreColonie », « … apercuRetenue ») ; puis 3 sur 3 |
| J3-09 : trésor de l'acte II (plafondCoeur : PLAFONDS[2] = 120 S, 60 P, ou le plafond [s, p] du lieu ; trésor nul au départ ; P du trésor périssable ; repu par nutriment ; provisoire inchangé) et chargeur (`nutriments`, gisement `colonie`, `plafond`, validés en entiers, refus en français) | 0988214 (tests/tresor-acte2.test.mjs, 6 essais) | 648ae3e | 5 sur 6 en échec, mais **seuls le point 1 (plafond du lieu) et le chargeur sur leur substance** : les points 2, 3 et 5 n'échouaient que par le montage (le chargeur refusait la colonie, « poserGisement : quantité undefined »), et le point 4 (repu par nutriment) passait déjà (comportement d'avant, § 4) ; puis 6 sur 6 (relevé corrigé après la contre-épreuve, m3, § 7) |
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
  arrêté par la taille du lot. L'état déclaré qu'il lira est en place : `organismes[].retenueSuivi` (6 colonnes par ligne,
  retenue.js : `SU_DEMANDE` et `SU_PERMISE`, demande et extraction permise du pouls en cours ; `SU_DEMANDE_DER` et
  `SU_PERMISE_DER`, celles du dernier pouls ; `SU_PREVU`, l'extraction par pouls prévue au cran ; `SU_EPUISEMENT`, les
  pouls avant le lysat) ; la prévue et l'épuisement sont calculés à chaque fin de pouls. (Relevé corrigé après la
  contre-épreuve, m4 ; J3-19 et le troisième seuil de J3-06 sont faits depuis : § 7.)
- **J3-06, troisième seuil** (le champ 38 rendu à chaque pouls égal à l'aperçu) : attendait J3-19 ; fait depuis (§ 7).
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
   l'essai actuel) ; sinon une règle ou une donnée neuve (r, K_col, ou débit de cellule), à trancher. (Tranché par la
   décision 78 a : la colonie tenue entière, 13 cellules, avant 1 800 tics, et la pente de 6 à 9 à 13 cellules ; § 8.)
2. **Delta** : le cahier parle d'un Delta sur la colonie ; la scène pose les cellules sans passer par les structures.
   Proposition : garder la scène telle quelle pour J3-05 ; la reconnaissance du Delta reste aux lieux (partie 2).
3. **Lectures faites** (§ 4) : index de la Retenue par numéro du lieu (< 32), parPouls, EPUISEMENT_MAX 600, `dixPouls`,
   colonie de P au chargeur, plafond refusé hors de l'acte II, notion `retenue` dans NOTIONS_J3. À confirmer ou à changer.
4. **J3-19 et le troisième seuil de J3-06** restent au lot C2 (ou au lot suivant que le directeur désigne) : champs 36 à
   38, événement 38, six essais de taille refondus une fois. (Faits depuis, aux corrections du § 7.)
5. Vigilance + 2 au lysat et `rivales[].retenue` : à la partie 2, comme le cahier les range.

## 7. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j3/contre-c2.md (419056e), verdict « non tenu » (D1, D3 ; D2 au directeur ; m1 à m5). Toutes
les durées sont **sous charge** (calculs sous `nice -n 19`, au plus 2 processus lourds). Aucun run de CI.

| Défaut | Rejoué | Essais (commis seuls, vus en échec) | Code | Preuve |
|---|---|---|---|---|
| **D1** (majeur) : J3-19 (champs 36 à 38, lecteur, trame.md, six essais de taille), événement 38 de la décision 73 f, troisième seuil de J3-06 | `grep -rn 'cellulesP\|RE_CRAN\|attenteType' src/` ne rendait rien | b728b00 : tests/trame-j3.test.mjs (5 essais neufs) ; les six essais de taille refondus une fois (trame, trame-format, trame-j2, lecteur-trame, partie, perf-j2), chacun citant sa forme d'avant ; parties et champs de trame-format étendus ; exclus d'etat.test étendus du seul `champs.attenteType`. Vus en échec : 19 sur 62 dans ces sept fichiers (« 2 × 2 : 35 champs », « partie : scène inconnue « colonie » », « champ attenteType (Uint16) déclaré »…), et la scène de tous les champs (« des exclus ne sont pas dans l'instantané : champs.attenteType ») | 2e83be2 | 62 sur 62 ; avec retenue, tissu-types, changement-type, tissus-passifs : 122 sur 122 |
| **D3** (majeur) : essai de DA-15 absent, M4 survivante | `grep -n 'lampe\|facteurAbsorption' tests/retenue*.mjs` ne rendait rien | 2fb405d : « J3-05 (4) et DA-15 : sous une lampe posée, la lampe coupe d'abord, le plafond borne ce qui reste » (lampe 0,5 sur la colonie par `regles: { appels: { facteurAbsorption } }`, crans 0 et 1, 600 tics : extraction = min(plafond, demande éclairée) à 1e-12 près à chaque tic) | aucun : le code était juste | passe sur le code ; M4 (plafond avant la lampe) appliquée dans une copie jetable : échec « cran 0, tic 1 : extraction 0.01666666666666572, min(plafond, demande éclairée) 0.03333333333333333 » |
| **m1** : M6 (`finirRetenue` ôté) survivante | — | 2fb405d : « J3-05 : le facteur du plafond revient à 1 après le transport du P (détritus de S sous la colonie, Cueillir) » (instantané puis reprise, empreintes égales 60 tics) | aucun | passe sur le code ; M6 dans une copie jetable : échec « tic 121 : la reprise s'écarte de la partie continue » |
| **m2** : puce de `sceneColonie` au milieu de celle de `sceneDisqueNourri` (modele.md) | lu l. 1404 à 1408 | — | 2e83be2 (docs) | la suite de sceneDisqueNourri (« Maille de 26 × 26 … acte I (plafond 60) ») est revenue sous elle ; sceneColonie suit |
| **m3** : « vus en échec » trop large pour J3-09 | contre-c2.md § 2 | — | — | § 1 corrigé : seuls le point 1 et le chargeur échouaient sur leur substance |
| **m4** : colonnes de `retenueSuivi` mal décrites | retenue.js l. 37 : `SU_DEMANDE = 0, SU_PERMISE = 1, SU_DEMANDE_DER = 2, SU_PERMISE_DER = 3, SU_PREVU = 4, SU_EPUISEMENT = 5` | — | — | § 3 corrigé |

**Ce que fait le code de 2e83be2.**

- *Champs 36 à 38* (trame-format.js, `CHAMPS`) : `cellulesP` Float32 × 3 par cellule (`CP_MT` mt[1] = composition[1]·m +
  mtEcart[1], `CP_SAT` sK[1] du dernier transport, `CP_STOCK` (capacite[1]·m + capaciteVeine[1]·vol)·φ[1] + provision[1]) à
  63·N + 13 812 ; `tissus` Uint8 (bits 0 à 2 typeTissu, bit 7 `TI_ATTENTE` quand typeCible ≠ 255 et ≠ typeTissu) à
  75·N + 13 812 ; `retenue` Float32 × 6 × 32 (`RE_CRAN`, `RE_PLAFOND` en P par pouls ou −1, `RE_COLONIE` N au tic,
  `RE_EQUILIBRE` N* au rythme prévu ou −1, `RE_EPUISEMENT`, `RE_PREVU`) à 76·N + 13 812 ; fin à 76·N + 14 580 (836 596
  octets à Éveil, 1 002 276 à 114 × 114). 36 et 37 sur les cellules vivantes du joueur, 0 ailleurs et partout à K = 1 ;
  38 aligné ligne pour ligne sur le champ 7, −1 partout sans colonie. Écriture sans allocation : `ecrireRetenueTrame`
  (retenue.js) écrit la ligne dans le Float32Array, sans passer de nombre à virgule par un appel.
- *Événement 38* : champ `attenteType` (Uint16, j3, neutre à 0) ; `changerTypes(monde, compter)` l'avance de 1 au passage
  de l'étape du tissu (une fois par tic) quand la demande n'est pas payée, le remet à 0 sinon, et publie `typeEnAttente`
  { org, cellule, vise } quand il atteint `ATTENTE_PUBLIEE` = 20·60 + 1 (le premier tic du 21e pouls d'attente), une fois.
  Trame : a1 la cellule, a2 le type visé, a3 l'organisme.
- *Seuil 3 de J3-06* : l'essai lit le champ 38 à chaque fin de pouls (tic ≡ 59) et le compare à `apercuRetenue`, graines
  1 à 20 × crans 0, 1, 2, 900 tics.
- *Partie* : `creerPartie({ scene: 'colonie', cran, delta })` (acte II), pour que l'essai lise la trame publiée.

**Mutations sur 2e83be2**, une à la fois dans une copie jetable (/home/user/c2-mut, détachée), sur tests/trame-j3,
trame-format et trame-j2 (`nice -n 19 node --test --test-concurrency=1 …`, script hors dépôt) :

| Mutation | Essais en échec |
|---|---|
| publication au 20e pouls (`ATTENTE_PUBLIEE` = 20·60) | 1 (décision 73 f) |
| publication répétée (w ≥ seuil) | 1 (décision 73 f) |
| attente non remise à 0 sans demande | 1 (décision 73 f) |
| bit 7 oublié | 2 (J3-19 (2) et (4) ; 73 f) |
| stock de P sans la réserve | 1 (J3-19 (2) et (4)) |
| équilibre à la racine basse dans le champ 38 | 2 (J3-19 (2) et (4) ; seuil 3 de J3-06) |
| cran de départ au lieu du cran tenu | 2 (idem) |
| ligne du champ 38 décalée (numéro du lieu lu comme numéro du monde) | 2 (idem) |
| `typeEnAttente` des rivales écrit dans la trame | **survit** : aucun essai n'a de rivale qui attend ; c'est un Choix (ci-dessous) |

**Mesures (sous charge).**

| Quoi | Valeur | Commande |
|---|---|---|
| Durée des essais neufs | J3-19 (2) et (4) 2,9 s ; seuil 3 de J3-06 4,2 s ; 73 f 0,27 s ; DA-15 0,38 s ; facteurs remis à 1 0,42 s | `nice -n 19 node --test tests/trame-j3.test.mjs tests/retenue.test.mjs …` |
| Remplir une trame (scène par défaut, 7 000 cellules, 118 × 118, 1 072 804 octets) | moyenne 0,283 ms, p99 0,344, pire 0,384 ; charge 0,72 | `nice -n 19 node tools/perf.mjs --trame` |
| Suite complète à 2e83be2 (arbre de travail) | 1 648 essais, 1 642 réussis, **6 échecs, ceux de la dette seuls** (349, 350, 447, 449, 450, 1557) ; aucun échec d'allocation R2 ; 714 s | `nice -n 19 npm test` |
| Vérification | « vérification : 192 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| Registre | `"ok": true`, aucune violation ; attentes P0-2 et C2-1 (contre-épreuve « non tenu », à refaire) | `node tools/verif-j3.mjs --taches` |

**Choix faits ici, à confirmer** (aucune règle ni donnée de lieu neuve) :

- `typeEnAttente` d'une rivale n'entre pas dans la trame (sa cellule peut être cachée par la pénombre, comme les autres
  événements des organismes 2 à 4) ; a3 vaut donc toujours 1.
- Titres des champs 36 à 38 : « P des cellules », « Tissus », « Retenue » (le cahier ne donne que les noms).
- `attenteType` compte des tics (le cahier dit « Uint16 » et « 21e pouls ») ; saturé à 65 535.
- Les titres des six essais de taille gardent leur forme (« 63·N + 13 812 octets ») : la part du J2 y est toujours
  vérifiée (décalage du champ 36) ; la taille neuve est dans leur corps.

**Au directeur.**

1. **D2, J3-05 point 3** (inchangé, l'essai joue toujours 13 cellules) : mesures de la contre-épreuve, graines 1 à 10,
   sous Piller dans sceneColonie : 6 cellules, lysat aux tics 4 248 à 4 277 (après 1 800) ; 9 cellules, 1 675 à 1 679 ;
   13 cellules, 971 à 973. Cause : ≈ 0,9 P par pouls et par cellule dans un corps qui ne pousse pas (ψ de P ≈ 0,48) ; il
   en faudrait ≈ 1,25. Propositions : (a) le point 3 à 9 cellules au moins ; (b) à la colonie tenue entière (13, l'essai
   actuel) ; (c) une scène dont le corps consomme ou pousse (ψ plus bas), à 6 cellules ; (d) une donnée neuve (r, K_col,
   débit de cellule). La décision devrait dire la scène autant que le seuil.
2. **m5, lysat** : le reste de P d'un lysat (< 1e-6) reste au sol ; la mutation 5 de J3-10 (« lysat dont le P disparaît
   au lieu d'aller au brûlé ») suppose un passage au brûlé qui n'existe pas. Proposition : dire si ce reste passe au brûlé
   (une règle neuve, petite) ou si la mutation 5 de J3-10 se reformule.
3. **m5, état des colonies** : `colonieK`, `colonieTaux` et `sterile` sont des tableaux JS de `etatJ2`, non des champs du
   sol (§ 5.2) ; l'instantané et l'état creux les portent, sans effet mesuré. Proposition : les garder là, ou les
   déclarer au sol dans un lot suivant.
4. Les Choix ci-dessus (événement 38 du joueur seul, titres, attente en tics).
5. C2 attend sa seconde contre-épreuve (décision 75).

## 8. Errata (tâche T6, 12/12/2026)

- Décision 78 (f) du J3 : les sondes dont ce rapport cite les chiffres sont au dépôt, avec leur essai de fumée
  (tests/outils-diagnostic.test.mjs). Le tic de mort de la colonie selon les cellules tenues (§ 5, proto.mjs) se rejoue
  par `nice -n 19 node tools/sondes/colonie.mjs [<dépôt>] --deltas=6,7,8,9,13 --graines=1` (4 268, 2 741, 2 071,
  1 677, 972 à la tête de T6, égaux) ; les variantes à 6 cellules du § 5 (corps de rayon 5 à 7, pont élargi, réserves
  vides) venaient de paramètres d'une scène de travail que sceneColonie n'a pas et ne se rejouent pas. L'écart de l'aperçu
  (§ 5, proto-apercu.mjs) se rejoue par `nice -n 19 node tools/sondes/retenue-apercu.mjs [<dépôt>]` (cran 2 : P 0,0451 et
  0,0467, N 0,0264 et 0,0276, égaux). Les scripts de mutations (mutants.sh) ne sont pas des sondes et restent hors dépôt.
- Décision 78 (a) : le point 3 de J3-05 se lit « un Delta qui tient la colonie entière (13 cellules dans sceneColonie) la
  tue sous Piller avant 1 800 tics », avec la pente : sur les graines 1 à 10, le tic du lysat décroît strictement de 6 à
  9 à 13 cellules (essai de tests/retenue.test.mjs). Aucune donnée de la colonie ne change.
- Décision 78 (b) : le reste (sous 1e-6) d'une colonie qui lyse passe au brûlé au tic du lysat (m5 de contre-c2.md ;
  retenue.js). Décision 78 (c) : colonieK, colonieTaux et sterile restent dans etatJ2 (modele.md § 3.16).
- Décision 78 (d) : les choix de C2 du § 7 sont confirmés (typeEnAttente du joueur seul dans la trame, a3 = 1 ; titres
  « P des cellules », « Tissus », « Retenue » ; attente en tics saturée à 65 535). Décision 78 (e) : les mineurs n1 et n2
  de contre-c2-b.md ont leurs essais (tests/trame-j3.test.mjs).
