# Lot E4 du J3 : sites, vocations, organes, Nourrir d'abord, Sphincter (§ 7.1, rang 12)

Cahier du J3, partie 3 § 2.8 (et § 31 du modèle) ; critère J3-53 (`tests/organes.test.mjs`, neuf points) ; mutation
nommée par la partie 3 § 6.1 : « E4, maturité qui baisse sous Nourrir d'abord » ; mutations dans
`tools/sondes/mutations-e4.mjs` avec sa fumée (décisions 78 f et 86 j) ; notion de chaque commande neuve dans
`NOTION_DE_COMMANDE` de `tools/arene-acte2.mjs` et son cas dans A1 (8) (décision 90 e). Dépendances : C1 et C2 (faits) ;
avant le lieu Carmin. Ordre des lots (décision 95) : I2b → E2 → **E4**. Aucun run de CI, aucune poussée vers `essais/**`
ni `batteries/**`.

**Lot partiel** : les points 1 à 7 de J3-53 sont livrés ; les points 8 (Cœur relais) et 9 (Bouche, Jardin, Enclos) ne le
sont pas (§ 3). J3-53 reste « en cours » au registre.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après ce483f8, la contre-épreuve d'E2)

| Commit | Genre | Contenu |
|---|---|---|
| c3e045e | essais seuls | `tests/organes.test.mjs` neuf (points 1 à 7, matière exacte par nutriment, déterminisme, instantané pris pendant l'effet, champ 41) ; refontes citées (§ 2) dans commandes, commandes-j2, trame-format, trame-j2, trame-acte2-i2, arene-acte2 (A1 (8)) ; fumée de `tools/sondes/mutations-e4.mjs` dans `tests/outils-diagnostic.test.mjs`. Vus en échec : modules `src/logique/organes/` absents, tables de codes closes sur 30 (raisons) et 14 (commandes) |
| 89d1fd0 | essais seuls | refontes citées de `tests/etat.test.mjs` (exclusions de la scène de tous les champs : `sitesOrgane`, `sitesOrganeCellules`) et `tests/trame-j2.test.mjs` (46 événements au lieu de 40) ; l'essai du point 1 suit la Fourche par son type (`sitesDeType`) et `siteNe` porte `typeStructure` ; vus en échec contre le code d'E4 avant ce commit (§ 4, écarts 1 et 2) |
| 075ed23 | code | `src/logique/organes/{sites-organe.js, vouer.js, organes.js}`, `structures/scores.js`, commandes `vouer` (16), `fermer` (17), `ouvrir` (18), raison 31, événements 50 à 55, Appel de soin, effets dans transport, veines, tissu, contact, chargeur, trame (champ 41), arène ; `tools/sondes/mutations-e4.mjs` (M1 à M12) |
| 60d102d | essai seul | fumée de la sonde `tools/sondes/scores-e4.mjs` ; vue en échec (module absent) |
| 032629d | code | le tic n'alloue plus (§ 5.2) : plancher, Citerne mordue et facteur des Sphincters sans branche ; fin de pouls des sites sans nombre mis en boîte ; `notionOuverte` sans fonction fléchée. Essais existants vus en échec à 075ed23 (suite complète, § 5.2), passent à 032629d ; motifs M5, M11, M12 suivis |
| e15e53a | outil | `tools/sondes/scores-e4.mjs` ; sa fumée passe |
| b36327c | document | `docs/v2/modele.md` (§ 3.21, commandes au § 4, six événements au § 5) et `docs/v2/trame.md` (champ 41, raison 31, événements 50 à 55) |

### 1.2 J3-53, points livrés (`tests/organes.test.mjs`, 12 essais sur 12)

1. **Naissance.** Un site naît à la fin de pouls sur une piste visible des structures (confirmée, ni latente ni éteinte)
   suivie depuis 300 tics (`tic − P_T0 ≥ 300`), d'un type qui a au moins une vocation éligible ouverte ; pas à 299 ; sans
   vocation ouverte, aucun site. Essai sur une Fourche dessinée suivie par la passe des structures ; `siteNe {org, site,
   typeStructure}`. Un site non voué suit l'empreinte de sa piste (128 cellules au plus) et meurt avec elle.
2. **Maturité.** +1 par pouls si le meilleur score de ses vocations éligibles ouvertes est ≥ 0,5, −1 sinon, plancher 0,
   mûr à 10 (`siteMur` une fois) ; sous Nourrir d'abord (une épingle de soin sur une cellule de l'empreinte), aucune
   baisse, et les cellules visent mC 0,8 (`plancher`, tissu.js). L'Appel de soin : `appeler {typeAppel: 'soin'}` sur une
   cellule du corps, épingle de type 3, un jeton, sans attrait, jamais atteinte, levée par `rappeler`.
3. **Cartes.** Les 2 meilleurs scores éligibles ouverts, 3 si un score dépasse 0,9 (0,9 ne suffit pas) ; à égalité, le
   plus petit code ; une vocation fermée n'apparaît pas.
4. **Vœu.** `vouer` sur un site pas mûr : « site pas mûr » (31) ; sur un site verrouillé : « verrou » (6) ; vœu accepté :
   construction, verrou de 300 tics, `typeCible` organe pour les cellules vivantes de l'empreinte, `voeu`.
5. **Construction et étiolement.** Actif à 80 % construit (800 ‰ entiers), pas à 79 % ; étiolé après 5 pouls de suite
   sous 0,3 sur le score de sa vocation, et il n'agit plus au tic suivant (`organeActif`, `organeEtiole`).
6. **Citerne.** Perte de P 0,0085 dans ses cellules (0,0174 ailleurs, S inchangé), par le point d'appel `tauxPerte` posé
   par le chargeur dans un lieu qui ouvre `citerne` (composé avec l'antibiotique) ; mordue, la cellule perd en plus la
   moitié de son stock mobile restant, partagée comme la Morsure ; matière exacte.
7. **Sphincter.** Fermé, g des arêtes du site = 0,025 fois leur g ouvert (facteurs 0,02 et 0,8, g × min(fG_i, fG_j) dans
   le transport et les veines) ; deux bascules à moins de 60 tics : « verrou » ; `sphincter {org, site, ferme}`.
- **Organes livrés** (Citerne, Sphincter fermé) : matière exacte par nutriment sur 600 tics ; un instantané pris pendant
  l'effet se rejoue à l'identique.
- **Champ 41** de la trame : une ligne par site (piste, type, x, y, maturité, vocation, état, construit ‰, cartes,
  scores × 1 000, fin du verrou, drapeaux) ; −1 en colonne piste des lignes vides.

### 1.3 Scores (`structures/scores.js`, passe des structures de l'organisme 1, sans écrire le monde)

part = le plus fort débit (Σ_k |Qm_k|) d'une arête d'une cellule vivante de l'empreinte, rapporté au débit puisé
(`X.flux[0]`), borné à 1 ; ρ_src = part ; ρ_pont = part sur un Pont, une Charnière ou un Isthme ; ρ_moy = min(1 ; (degré −
1)/2) · min(1 ; part/0,25), degré 3 pour une Fourche, les branches d'un Plexus ou d'une Étoile ; les autres scores à 0
(ρ_jar et ρ_enc au lot E4b). Ce sont des lectures proposées (§ 6, point 1).

### 1.4 Arène (décision 90 e)

`NOTION_DE_COMMANDE` de `tools/arene-acte2.mjs` : `vouer` → la notion de sa carte (citerne, sphincter…), `fermer` et
`ouvrir` → `sphincter` ; `notionDeCommande(c)` exportée ; `NOTIONS_FERMABLES` gagne citerne et sphincter ; A1 (8) les
vérifie.

## 2. Essais refondus (une fois, forme d'avant citée dans l'essai)

- `tests/commandes.test.mjs` : RAISONS gagne `'site pas mûr': 31`, COMMANDES gagne vouer 16, fermer 17, ouvrir 18.
- `tests/commandes-j2.test.mjs` : COMMANDES (même ajout).
- `tests/trame-format.test.mjs` : EVENEMENTS (50 à 55), NOMS_EVENEMENTS, COMMANDES, RAISONS.
- `tests/trame-j2.test.mjs` : 23 raisons, 46 événements (forme d'avant : 40).
- `tests/trame-acte2-i2.test.mjs` : colonne piste du champ 41 à −1 hors des sites.
- `tests/etat.test.mjs` : la scène de tous les champs exclut `sitesOrgane` et `sitesOrganeCellules`.
- `tests/arene-acte2.test.mjs`, A1 (8) : citerne, sphincter et `notionDeCommande`.

## 3. Non fait

- **Point 8, Cœur relais** (plafond [40, 20, 15], +1 jeton, 0,05 S/s brûlé, trésor au sol en gisement de richesse 2) et
  **point 9, Bouche, Jardin, Enclos** : non écrits. Leurs notions (relais, bouche, jardin, enclos) ne sont pas connues
  des règles (`NOTIONS_ACTE_II` de commandes.js) : leurs vocations ne sont jamais offertes, aucun site ne naît pour elles
  seules. Proposé comme lot E4b (§ 6). J3-53 : 7 points sur 9, « en cours ».
- Citerne : C × 4 et fu × 1,2 du § 2.8 non écrits (seule la perte de P et la morsure le sont).
- Scores ρ_jar et ρ_enc (Jardin, Enclos) : à 0.
- Gestes d'écran de `vouer`, `fermer`, `ouvrir` et du soin : lot I3 (hors E4).

## 4. Écarts

1. **Essai du point 1.** Il supposait le site de la Fourche au rang 0 ; les veines dessinées font aussi naître des
   Troncs, qui reçoivent des sites (Citerne). L'essai suit la Fourche par son type (89d1fd0).
2. **`siteNe` et son champ `type`.** `publier(monde, type, donnees)` construit `{tic, type, ...donnees}` : un champ
   `type` des données écrasait le type de l'événement. Le champ s'appelle `typeStructure` (code, trame, essai).
3. **Bit Nourrir d'abord.** `S_DRAPEAUX` (bit 2) est réécrit par `refaireOrganes` d'après les épingles de soin ; il n'est
   pas un état propre (il se déduit de `intentions`).
4. **Sites fabriqués.** `fabriquerSite` (essais, scènes) pose un site sans piste : colonne piste −1, jamais tué par la
   perte d'une piste.
5. **Allocations (corrigé, 032629d).** À 075ed23, la suite complète avait 7 échecs neufs : J3-15 (b) (deux essais
   d'alloc-rares), J2-43 b (contact et duelMiroir), trois essais d'allocation de tests/tic.test.mjs, et modele.md qui ne
   nommait pas `vouer`. Cause mesurée au profil (§ 5.2) : une branche jamais prise dans tissuOrganisme, puis la fin de
   pouls des sites, interprétée, qui lisait 32 lignes d'un Float64Array. Corrigé sans changer de règle ; modele.md
   complété à b36327c.

## 5. Mesures (sous charge, 4 cœurs partagés, `nice -n 19` ; aucune mesure de temps)

### 5.1 Mutations (`tools/sondes/mutations-e4.mjs`, une à la fois, copie jetable de b36327c)

`node tools/sondes/mutations-e4.mjs <copie> --json` : **12 sur 12 prises** (essais de `tests/organes.test.mjs`, 12 en
tout) ; `--verifier` sur le dépôt : chaque motif trouvé une fois, code 0.

| Mutation | Échecs | Essai qui échoue |
|---|---|---|
| M1 (nommée, partie 3 § 6.1) maturité qui baisse sous Nourrir d'abord | 1 | J3-53 (2) |
| M2 naissance à 299 tics | 1 | J3-53 (1) |
| M3 seuil > 0,5 au lieu de ≥ | 1 | J3-53 (2) |
| M4 sans plancher 0 | 1 | J3-53 (2) |
| M5 vocation fermée éligible | 3 | J3-53 (1), (3), champ 41 |
| M6 vouer sans site mûr | 1 | J3-53 (4) |
| M7 verrou de vœu ôté | 1 | J3-53 (4) |
| M8 actif à 79 % | 1 | J3-53 (5) |
| M9 étiolé à 4 pouls | 1 | J3-53 (5) |
| M10 perte de la Citerne ôtée | 2 | J3-53 (5), J3-53 (6) perte de P |
| M11 Citerne mordue ôtée | 1 | J3-53 (6) Citerne mordue |
| M12 facteur du Sphincter ôté du transport | 1 | J3-53 (7) |

### 5.2 Allocations du tic (`tools/alloc.mjs`)

| Mesure | À 075ed23 | À 032629d |
|---|---|---|
| partie graine 1, 2 000 + 2 000 tics, mesure 2 (le tic seul) | 2 980,0 octets par tic, 3 ramassages | (après le seul correctif du plancher) 14,9 octets par tic, 0 ramassage |
| même, mesure 3 (profil) | 16 503,3 octets par tic, dont 16 477,5 dans tissuOrganisme | 27,8 (plancher seul corrigé : majSitesOrgane 8,6, notionOuverte 4,5) |
| partie graine 1, 2 000 + 5 000 tics, le tic seul | 72 608 octets pour 180 événements (seuil 34 384, plancher seul corrigé) | 23 960 octets pour 180 événements (seuil 34 384), 0 ramassage |
| exploration graine 8, 2 000 + 5 000 tics, le tic seul | 56 624 octets pour 3 événements (seuil 16 684, plancher seul corrigé) | 264 octets pour 3 événements, 0 ramassage |

Commandes : `node --expose-gc tools/alloc.mjs --scene partie --graine 1 --chauffe 2000 --tics 2000` ; `… --tics 5000
--profil 0` (partie graine 1, explo graine 8). Les essais d'allocation de la suite (tests/tic.test.mjs, alloc-rares
J3-15 (b), perf-j2 J2-43 b) passent à 032629d, rejoués seuls avant la suite complète (3 sur 3, 2 sur 2, 2 sur 2).

### 5.3 Sonde des scores (`tools/sondes/scores-e4.mjs`)

`node tools/sondes/scores-e4.mjs --graines=7,8 --tics=6000` (scène de référence passée à l'acte II, toutes notions
ouvertes) :

| Graine | Cellules à la fin | Sites nés | Premier siteMur | ρ_src (moyenne, max, relevés) | ρ_pont, ρ_moy |
|---|---|---|---|---|---|
| 7 | 108 | 2 Troncs | aucun | 0,2462, 0,4138, 20 | 0 |
| 8 | 85 | 2 Troncs | aucun | 0,2841, 0,4984, 32 | 0 |

Avec cette lecture des scores, aucun site ne mûrit en 6 000 tics sur la scène de référence : ρ_src reste sous 0,5. Voir
§ 6, point 1.

## 6. Au directeur

1. **Lecture des scores** (règle neuve, non tranchée par le cahier) : part = plus fort débit d'une arête de l'empreinte /
   débit puisé ; ρ_src = part ; ρ_pont = part ; ρ_moy comme au § 1.3. Mesure du § 5.3 : sur la scène de référence à
   l'acte II, ρ_src plafonne à 0,41 et 0,50, aucun site mûr en 6 000 tics. *Proposition* : garder la forme et faire
   régler la normalisation (part rapportée au débit de la plus forte arête du corps, ou seuil de maturité) par le lot du
   lieu Carmin, sur ses graines, avant J3-54 (site mûr avant 6:00).
2. **Étiolé est définitif** (aucun retour à l'actif) : lecture prise du « il n'agit plus » du point 5.
3. **Cartes des germes** : calculées à chaque pouls pour tout site non voué, mûr ou non (le champ 41 les montre avant la
   maturité).
4. **`siteMur.cartes`** : c1 + 8·c2 + 64·c3 (codes de vocation, 0 sans carte) ; les arguments des événements 50 à 55 dans
   la trame suivent docs/v2/trame.md (organisme 1 seulement).
5. **Cible du soin** : une cellule de l'organisme lui-même (sinon « invalide ») ; une épingle de soin ne compte que sur un
   site de l'organisme 1.
6. **`vouer`** : seulement sur un site mûr ; la carte doit être parmi les cartes du site (sinon « invalide ») ; `vouer`
   est ouvert dès qu'une vocation l'est.
7. **Notions** : soin, citerne et sphincter sont connues des règles à l'acte II seulement (comme deplacerCoeur, J3-83) ;
   relais, bouche, jardin et enclos ne le sont pas encore (lot E4b).
8. **Citerne mordue** : la moitié du stock restant est cédée à chaque pas de morsure où la cellule perd Δm (et non une
   fois par morsure).
9. **Plancher** : mC ≥ 0,8 aussi dans un organe actif (pas seulement sous Nourrir d'abord), pour que l'organe tienne.
10. **Lot E4b** : points 8 et 9 de J3-53, Citerne C × 4 et fu × 1,2, ρ_jar et ρ_enc ; à placer avant Trois cœurs (relais)
    et les lieux qui offrent Bouche, Jardin ou Enclos.

## 7. Suite complète, vérificateur, registres (sous charge)

- **`nice -n 19 npm test`** à c25a172 (le commit du rapport et des registres, code de 032629d) : 1 956 essais, 1 950
  passent, **6 échouent, les six de la dette** : n° 421 (coupe de tronc contournée), 422 (vraie boucle), 535
  (exploration clairsemée), 537 et 538 (famines du tiers lointain), 1852 (trésor à deux nutriments, base de 05807ab).
  Aucun intermittent d'allocation. 14 min 35 s réel, 43 min 11 s de processeur (sous charge).
- À 075ed23 (avant 032629d et b36327c), la suite avait 13 échecs sur 1 956 : les six de la dette et 7 neufs (§ 4,
  écart 5), corrigés depuis.
- **`npm run verifier`** à c25a172 : code 0 (« vérification : 217 fichiers, syntaxe correcte »).
- **Registres** : `node tools/verif-j3.mjs --taches` ok (aucune violation ; attente : la contre-épreuve d'E4-1) ;
  `--registre --cahier <cahier du J3>` ok (114 critères : 8 passe, 25 en cours, 80 à faire, 1 échoue) ; criteres.md
  régénéré par `--criteres-md`.
