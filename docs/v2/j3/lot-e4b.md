# Lot E4b du J3 : ρ_src, points 98 f à j, mineurs d'E2, Bouche (§ 7.1, rang 12 bis)

Cahier du J3, décision 98 (k) : « Lot E4b adopté, rang 12 bis, tout de suite : J3-53 points 8 (Cœur relais) et 9 (Bouche,
Jardin, Enclos), Citerne C × 4 et fu × 1,2, ρ_jar et ρ_enc, et les points 98 a, f à j, 97 i. » Critère J3-53
(`tests/organes.test.mjs` et `tests/organes-e4b.test.mjs`) ; mutations dans `tools/sondes/mutations-e4.mjs` (complétée,
M13 à M26) avec sa fumée (décisions 78 f et 86 j) ; sonde de la décision 98 a dans `tools/sondes/maturite-e4b.mjs` avec sa
fumée ; notion neuve dans `NOTION_DE_COMMANDE` de `tools/arene-acte2.mjs` et son cas dans A1 (8) (décision 90 e). Ordre
(décision 99) : **E4b** → R1 → R2 (Carmin). Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`.

**Lot partiel, arrêté proprement** (la consigne : « si c'est trop grand, arrête-toi proprement en disant où ») : sont
livrés les points 98 a, f (relu), g, h, i, j, 97 i, la Citerne fu × 1,2 et la Bouche (point 9, en partie). Ne sont pas
livrés : le Cœur relais (point 8), le Jardin et l'Enclos (point 9, reste), la Citerne C × 4, ρ_jar et ρ_enc (§ 3).
J3-53 reste « en cours ».

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 17c3cbe, la contre-épreuve d'E4)

| Commit | Genre | Contenu |
|---|---|---|
| 15e819b | essais seuls | décision 97 i, les mineurs m1 à m4 de contre-e2.md : `tests/greffes.test.mjs` (J3-42 (3, pouls de paiement), J3-42 (4)) et `tests/expression-acte2.test.mjs` (J3-41 (3, débit), J3-41 (acquis porté)). Ils gardent du code déjà écrit au lot E2 : ils passent, et chacun est pris par une mutation (§ 5.1, M22 à M26) |
| e7d3503 | essais seuls | `tests/organes-e4b.test.mjs` neuf (98 g, h, i, j, a). Vus en échec : le fichier échoue à l'import (« does not provide an export named 'rhoSource' », rejoué à e7d3503) ; contre un `rhoSource` posé à vide, 4 sur 5 (l'essai des veines passait déjà : 98 i ne demandait qu'une garde, la mutation CE5 de contre-e4.md le fait échouer) |
| 4fc44d3 | essais seuls | deux refontes citées de `tests/organes.test.mjs` (§ 2). Rejoué à 4fc44d3 : `organes-e4b` échoue à l'import, `J3-53 (1, scores)` échoue (2 sur 13) |
| b8f151b | code | ρ_src de la conception (`structures/scores.js`, `rhoSource`) ; plancher sous soin seul ; un organe n'agit que sur son tissu organe (`refaireOrganes` lit `typeTissu`) ; la perte de la Citerne suit la notion (`perteComposee`, `perteNeutre` de tissu.js, lues par transport et perir ; le chargeur ne la pose plus) |
| 2e4ac2b | essai seul | fumée de `tools/sondes/maturite-e4b.mjs` (vue en échec : module absent) |
| 7448031 | outil | `tools/sondes/maturite-e4b.mjs` (décision 98 a) ; sa fumée passe |
| 8fafbe4 | essais seuls | `tests/organes-e4b.test.mjs` : Citerne fu × 1,2 ; Bouche (absorption, fu, paroi, cartes) ; matière, déterminisme et instantané avec Bouche et Citerne ; `tests/organes.test.mjs` J3-53 (3) refondu (la Bouche connue) ; A1 (8) gagne la notion bouche |
| a792e55 | essais seuls | deux retouches citées de `tests/organes-e4b.test.mjs` (§ 2). Rejoué à a792e55 : `organes-e4b` 5 sur 10 échouent (essais 6 à 10, ceux du commit 8fafbe4) ; A1 (8) échoue (1 sur 1, `--test-name-pattern="A1 \(8\)"`) |
| df78ec9 | code | facteurs d'organe par cellule : `fu` (Citerne 1,2, Bouche 1,3), `absorption` (Bouche 1,5), `paroi` (Bouche 0,7) dans `monde.travail.organes`, lus par transport.js et contact.js ; `bouche` dans `NOTIONS_ACTE_II` (commandes.js) et dans `NOTIONS_FERMABLES_AU_JOUEUR` de l'arène |
| b569855 | essai seul | fumée de `tools/sondes/mutations-e4.mjs` refondue (M1 à M26 ; forme d'avant citée) ; vue en échec (rejouée à b569855 : 1 sur 1) |
| ca4f440 | outil | `tools/sondes/mutations-e4.mjs` complétée (M13 à M26) ; sa fumée passe ; `--verifier` : chaque motif trouvé une fois |
| 5e36a84 | document | `docs/v2/modele.md` (§ 3.21 et le périssable du § 3.3) |

### 1.2 Décision 98 (a) : ρ_src suit la conception

Conception, révision 3, l. 396 : « ρ_src | Part du flux entrant du site qui vient des gisements ». Écrit
(`structures/scores.js`, `rhoSource`, sans allocation) :

- les **receveuses** sont les cellules vivantes de l'empreinte du site qui ne sont pas sur un gisement
  (`monde.gisement[i] === 0`) ;
- le **flux entrant** est, sur chaque arête d'une receveuse vers une cellule du corps qui n'en est pas une, la part positive
  du flux lissé `Qm[k]` qui entre dans la receveuse, sommée sur les nutriments k ;
- il **vient des gisements** quand l'autre cellule est sur un gisement (dans l'empreinte ou non) ;
- ρ_src = entrant des gisements / entrant ; 0 sans entrant. Les sorties ne comptent pas.

ρ_pont et ρ_moy gardent leur forme (part = plus fort débit d'une arête de l'empreinte / débit puisé), comme la décision le
dit. Essai : `J3-53 (scores ; décision 98 a)` pose Qm à la main sur une rangée dessinée (ρ_src = 0,75, puis 1, puis 0, puis
la valeur écrite par la passe des structures).

**Mesure demandée** (scène de référence de l'acte II avec le Scripté, 10 graines) : **9 graines sur 10** ont au moins un
site mûr avant 3 000 tics (seuil 8 sur 10). La définition seule suffit : ni la normalisation ni le seuil de maturité ne
sont changés. Détail au § 5.2.

### 1.3 Décisions 98 (f) à (j)

- **(f) Citerne mordue.** Relu au § 31 (révision 3, l. 1697) : « Une de ses cellules qui perd Δm à un contact (§ 14) perd
  en plus la moitié de son stock, partagée comme la Morsure ». Le texte ne dit pas « par morsure » : la règle reste à
  chaque pas de contact où la cellule perd Δm (le pas de contact a lieu au tic ≡ 1, tous les 10 tics). Aucun changement de
  code ; l'en-tête d'organes/organes.js cite la lettre. Voir § 6, point 2.
- **(g) Plancher mC 0,8 sous Nourrir d'abord seulement.** `refaireOrganes` ne pose `plancher` que sur un site soigné.
  Essai : `J3-53 (2, plancher ; décision 98 g, m1)`, sur la scène de référence (graine 7, tic 1 200) où 8 cellules au moins
  visent moins de 0,5 sans soin ; trois jumeaux du même instantané : témoin (site actif, tissu organe), soin (toutes ≥ 0,8),
  Citerne active sans soin (sous 0,8 là où le témoin vise moins de 0,75, sur au moins 4 cellules). Voir § 4, écart 1.
- **(h) Tissu organe seul.** Un organe actif n'agit que sur les cellules de son site qui sont vivantes dans l'organisme et de
  tissu organe (`typeTissu === 1`) ; l'épingle de soin agit sur toute l'empreinte. Essai : `J3-53 (6, 7 ; décision 98 h,
  m3)` (une Citerne et un Sphincter dont 8 cellules sur 10 sont de tissu organe : les 2 autres sont neutres).
- **(i) Sphincter dans les veines.** Le facteur g × min(fG_i, fG_j) y était déjà (lot E4) ; il est désormais gardé par
  `J3-53 (7, veines ; décision 98 i, m2)` (rapport 0,025 des débits des veines, φ et D copiés d'un jumeau à l'autre).
- **(j) Perte de la Citerne sans point d'appel.** `perteComposee` (tissu.js) applique la Citerne dès qu'une cellule de
  Citerne active existe (`nCiterne > 0`), puis le point d'appel `tauxPerte` s'il n'est pas neutre (l'antibiotique) ;
  `perteNeutre` dit quand la perte de chaque cellule est celle de son organisme (transport, perir). Le chargeur ne pose plus
  que l'antibiotique ; `tauxPerteCiterneEtAntibiotique` est ôtée. Essai : `J3-53 (6, notion ; décision 98 j, m4)` (monde aux
  notions toutes ouvertes, aucun point d'appel : perte de P 0,0085, périssable plus bas).

### 1.4 Décision 97 (i) : les mineurs m1 à m4 de contre-e2.md

| Mineur | Essai | Mutation qui le fait échouer (§ 5.1) |
|---|---|---|
| m1 (revérification au pouls de paiement, trésor insuffisant) | `J3-42 (3, pouls de paiement ; décision 97 i, m1)` : une greffe exclue qui attend sous le prix (trésor 10) n'est pas refusée ; à 80, un refus, rien de payé | M22 (C2) |
| m2 (porterAcquis et acquisDuPorte) | `J3-41 (acquis porté ; décision 97 i, m2)` : l'état porté rend `{acquis: 0, greffes: [0, 2], greffeOfferte: 4}` | M23 (C3), M24 (C6) |
| m3 (offrirGreffe) | `J3-42 (4, décision 97 c et i, m3)` : une greffe déjà portée n'attend pas ; elle devient acquise, bit gratuit posé | M25 (C7) |
| m4 (débit du trésor dans J3-41 (3)) | `J3-41 (3, débit ; décision 97 i, m4)` : deux jumeaux restaurés du même instantané, avec et sans attente : 80 S d'écart exactement | M26 (C8) |

### 1.5 Citerne fu × 1,2 et Bouche (point 9, en partie)

Le § 31 (révision 3, l. 1697 et 1700) : « Citerne : C × 4 (§ 6) ; perte P 0,0085 […] ; fu × 1,2 » ; « Bouche : absorption ×
1,5 (ext, § 8) ; fu × 1,3 ; paroi × 0,7 ». Écrit par cellule de tissu organe d'un organe actif, dans
`monde.travail.organes` (Float64, 1 ailleurs : une multiplication par 1 garde les résultats au bit près, ce que les
journaux du J2 exigent) :

- `fu` : l'entretien d0 = u0·m·fu + u1·vol + uT·m·fu du transport ; Citerne 1,2, Bouche 1,3 ;
- `absorption` : l'absorption du sol de la cellule, après le point d'appel `facteurAbsorption` ; Bouche 1,5 ;
- `paroi` : la paroi de la cellule au contact (tenue R = r0·m·paroi·(0,5 + s) et division de la perte par paroi^e) ; Bouche
  0,7.

La notion `bouche` est connue des règles à l'acte II (`NOTIONS_ACTE_II` : deplacerCoeur, soin, citerne, sphincter,
bouche) : un Delta mûr l'offre parmi ses cartes (score ρ_src, la ligne Bouche de la table l. 413 : « ρ_src sur un Delta »),
`vouer` l'accepte, elle est fermée à l'acte I. Arène : `notionDeCommande(vouer carte bouche) === 'bouche'`, et `fermerNotion`
d'une rivale qui s'en sert la laisse au joueur (A1 (8)).

Essais (`tests/organes-e4b.test.mjs`, 10 en tout) : `J3-53 (Citerne, fu ; § 2.8)` (rapport 1,2 de d0 contre le site en
construction) ; `J3-53 (9, Bouche ; § 2.8)` (d0 × 1,3, absorption × 1,5) ; `J3-53 (9, Bouche, paroi ; § 2.8)` (tenue × 0,7
sur la scène de contact) ; `J3-53 (9, Bouche, cartes)` ; `J3-53 (organes, Bouche et Citerne)` (matière exacte par nutriment
sur 600 tics, déterminisme, instantané pris pendant l'effet).

## 2. Essais refondus (une fois, forme d'avant citée dans l'essai)

- `tests/organes.test.mjs`, `J3-53 (1, scores)` : la Fourche dessinée ne touche aucun gisement, donc ρ_src = 0 (forme
  d'avant : ρ_src = part) ; ρ_moy est vérifié contre part = plus fort débit / `X.flux[0]`, calculé dans l'essai.
- `tests/organes.test.mjs`, `J3-53 (6) Citerne mordue` : le front est posé en tissu organe dans les deux jumeaux (98 h :
  sans cela la Citerne n'y agit plus).
- `tests/organes.test.mjs`, `J3-53 (3)` : la notion bouche est connue ; le Delta offre `['citerne', 'bouche']` (forme d'avant :
  `['citerne']`).
- `tests/organes-e4b.test.mjs` (essais neufs du lot, retouchés une fois, a792e55) : le plancher (l'égalité stricte des cibles
  des jumeaux témoin et Citerne, `assert.deepEqual(A.cibles, T.cibles)`, ne tient plus quand fu × 1,2 change l'entretien de
  la Citerne : « sous 0,8 là où le témoin vise moins de 0,75 ») ; `jumeauxOrgane` vide la provision des cellules du site (sur
  le disque, φ = ψ et l'absorption est nulle : l'essai de la Bouche ne mesurait rien).
- `tests/outils-diagnostic.test.mjs` : la fumée de `tools/sondes/mutations-e4.mjs` porte M1 à M26 (forme d'avant : M1 à
  M12).
- `tests/arene-acte2.test.mjs`, A1 (8) : un cas de plus (bouche), rien d'ôté.

## 3. Non fait (arrêt propre)

- **Citerne C × 4** (§ 31 : « C × 4 (§ 6) »). Non écrit. La capacité C entre dans le contenu C·φ partout où le code lit le
  stock (`grep -rlE "\.C\[|\bC\[[ij]\]" src/logique` : 19 fichiers) ; changer C quand une cellule devient Citerne crée ou
  détruit de la matière si φ n'est pas remis à l'échelle. La règle de passage (φ ← φ/4 à l'activation, × 4 à l'étiolement,
  à la mort de la Citerne ou à la perte du tissu organe) n'est pas écrite au cahier : au directeur (§ 6, point 5).
- **Point 8, Cœur relais** (plafond [40, 20, 15], +1 jeton, pouls propre à phaseRelais, 0,05 S/s, trésor au sol en
  gisement de richesse 2, succession de coeurs[0]) : non écrit. La notion `relais` reste inconnue des règles : ses vocations
  ne sont jamais offertes.
- **Point 9, Jardin et Enclos** (Jardin : la colonie sous le site repousse à 2r, absorption de S × 0,5 à ≤ 6 cellules ;
  Enclos : la face de la Boucle exclue pour les pointes étrangères, fv × 1,25 sur la boucle) et **ρ_jar, ρ_enc** : non
  écrits ; les notions `jardin` et `enclos` restent inconnues ; ρ_jar et ρ_enc valent 0.
- J3-53 : points 1 à 7 livrés au lot E4 ; point 9 en partie (Bouche) ; point 8 non. « En cours ».

## 4. Écarts

1. **Essai de 98 (g) sur la scène de référence, non sur un disque.** La décision demande « un essai sur un disque où les
   cellules visent moins de 0,8 sans soin » ; sur le disque des essais d'organes, les cellules visent déjà 0,8 (c'est
   pourquoi la mutation CE6 de contre-e4.md survivait). L'essai prend l'instantané de la scène de référence (graine 7, tic
   1 200), où au moins 8 cellules du site visent moins de 0,5 sans soin. M13 (plancher aussi dans un organe actif) le fait
   échouer.
2. **Effets refaits à chaque fin de pouls.** Une cellule qui devient tissu organe au chantier en cours de pouls n'agit
   comme organe qu'à la fin de pouls suivante (`majSitesOrgane` appelle `refaireOrganes`), ou plus tôt si une commande
   touche un site.
3. **Perte de la Citerne.** Elle vaut dès qu'une cellule de Citerne active existe, donc dès qu'un vœu a été accepté sous
   la notion ouverte ; une Citerne déjà active garde son effet si la notion se ferme ensuite (aucun lieu ne le fait
   aujourd'hui).
4. **Absorption de la Bouche.** Le § 31 dit « absorption × 1,5 (ext, § 8) » et la table l. 413 « Extraction × 1,5 » :
   le facteur s'applique à l'absorption du sol de la cellule (étape d'absorption du transport), pas aux carcasses (non
   écrites au J3).

## 5. Mesures (sous charge, 4 cœurs partagés, `nice -n 19`)

### 5.1 Mutations (`tools/sondes/mutations-e4.mjs`, une à la fois, copie jetable de ca4f440)

`node tools/sondes/mutations-e4.mjs <copie> --json --seules=M13,…,M26` puis `--seules=M1,…,M12` : **26 sur 26 prises**.
`--verifier` sur le dépôt : chaque motif trouvé une fois. M1 à M12 sur `tests/organes.test.mjs` (12 essais), mêmes comptes
qu'au lot E4 (lot-e4.md § 5.1 : M5 3 sur 12, M10 2 sur 12, les autres 1 sur 12). M13 à M21 sur `tests/organes-e4b.test.mjs`
et `tests/organes.test.mjs` (22 essais) ; M22 à M26 sur `tests/expression-acte2.test.mjs` et `tests/greffes.test.mjs` (19
essais).

| Mutation | Échecs | Essai qui échoue |
|---|---|---|
| M13 98 g : plancher aussi dans un organe actif sans soin | 1 sur 22 | J3-53 (2, plancher ; 98 g, m1) |
| M14 98 h : l'organe agit sur toute l'empreinte | 1 sur 22 | J3-53 (6, 7 ; 98 h, m3) |
| M15 98 i : facteur du Sphincter ôté des veines | 1 sur 22 | J3-53 (7, veines ; 98 i, m2) |
| M16 98 j : perte de la Citerne seulement par le point d'appel | 2 sur 22 | J3-53 (6, 7 ; 98 h), J3-53 (6, notion ; 98 j, m4) |
| M17 98 a : tout l'entrant compté comme venu des gisements | 2 sur 22 | J3-53 (scores ; 98 a), J3-53 (1, scores) |
| M18 Citerne : fu × 1,2 ôté | 1 sur 22 | J3-53 (Citerne, fu) |
| M19 Bouche : absorption × 1,5 ôtée | 1 sur 22 | J3-53 (9, Bouche) |
| M20 Bouche : paroi × 0,7 ôtée | 1 sur 22 | J3-53 (9, Bouche, paroi) |
| M21 Bouche : fu × 1,3 ôté | 1 sur 22 | J3-53 (9, Bouche) |
| M22 97 i m1 (C2) : exclusion revérifiée avant le contrôle du trésor | 1 sur 19 | J3-42 (3, pouls de paiement) |
| M23 97 i m2 (C3) : porterAcquis ne pose plus greffeOfferte | 1 sur 19 | J3-41 (acquis porté) |
| M24 97 i m2 (C6) : acquisDuPorte ignore les cases de greffe | 1 sur 19 | J3-41 (acquis porté) |
| M25 97 i m3 (C7) : offrirGreffe met en attente une greffe portée | 1 sur 19 | J3-42 (4) |
| M26 97 i m4 (C8) : le trésor n'est plus débité au paiement | 2 sur 19 | J3-41 (2), J3-41 (3, débit) |

La passe M13 à M26 a pris 1 min 18 s réel, 3 min 2 s de processeur (sous charge).

### 5.2 Décision 98 (a) : maturité sur la scène de référence (`tools/sondes/maturite-e4b.mjs`)

`node tools/sondes/maturite-e4b.mjs --seuils=0.4,0.3` (scène de référence, Scripté, passage à l'acte II, notions toutes
ouvertes, 3 000 tics, graines 1 à 10 ; « rejoué » : le premier site qui aurait mûri au seuil donné, rejoué sur l'historique
des scores ; accord : le rejeu au seuil 0,5 donne le tic réel). Même résultat à b8f151b et à 5e36a84 :

| Graine | Cellules | Sites nés | Premier siteMur (type) | Rejoué à 0,4 ; 0,3 | ρ_src (moyenne ; max ; relevés) |
|---|---|---|---|---|---|
| 1 | 428 | 9 Troncs, 11 Ponts, 8 Charnières | 2 159 (Tronc) | 2 159 ; 2 159 | 0,5888 ; 1 ; 171 |
| 2 | 398 | 7 Troncs, 11 Ponts, 2 Fourches, 9 Charnières | 2 459 (Tronc) | 2 459 ; 2 459 | 0,4975 ; 1 ; 158 |
| 3 | 358 | 6, 6, 5 | 1 199 (Tronc) | 1 199 ; 1 199 | 0,6902 ; 1 ; 163 |
| 4 | 431 | 7, 8, 5 | aucun | aucun ; aucun | 0,3218 ; 0,9995 ; 188 |
| 5 | 422 | 7, 12, 9 | 1 859 (Tronc) | 1 859 ; 1 859 | 0,5535 ; 1 ; 145 |
| 6 | 392 | 8, 6, 5 | 1 979 (Tronc) | 1 979 ; 1 799 | 0,6401 ; 1 ; 189 |
| 7 | 436 | 10, 7, 7 | 1 559 (Tronc) | 1 559 ; 1 559 | 0,7613 ; 1 ; 178 |
| 8 | 413 | 6, 6, 5 | 1 679 (Tronc) | 1 679 ; 1 319 | 0,6233 ; 1 ; 181 |
| 9 | 420 | 7 Troncs, 11 Ponts, 8 Charnières, 1 Fourche | 1 679 (Tronc) | 1 679 ; 1 679 | 0,5983 ; 1 ; 219 |
| 10 | 446 | 8, 8, 5 | 1 739 (Tronc) | 1 739 ; 1 739 | 0,3831 ; 1 ; 150 |

Résumé de la sonde : « site mûr avant 3000 tics dans 9 graines sur 10 ; rejoué par seuil {"0.5":9,"0.4":9,"0.3":9} ».
Accord vrai pour les 10 graines. Le premier site mûr est toujours un Tronc (vocation Citerne) ; aucun Pont ni Charnière ne
mûrit le premier (ρ_pont garde la forme du lot E4). 8 s réel par passe (sous charge).

Pour comparaison, la sonde du lot E4 (`node tools/sondes/scores-e4.mjs --graines=7,8 --tics=6000`, sa scène sans le
Scripté) donne à 5e36a84 : graine 7, ρ_src moyenne 0,0401, max 0,7853, aucun site mûr ; graine 8, moyenne 0,7945, max 1,
premier siteMur au tic 3 899 (lot-e4.md § 5.3 : ρ_src au plus 0,41 et 0,50, aucun site mûr).

## 6. Au directeur

1. **Lecture de ρ_src** (98 a) : receveuses = cellules vivantes du site hors gisement ; entrant = part positive de Qm sur les
   arêtes vers le reste du corps ; un site tout entier sur gisement a ρ_src = 0 (aucune receveuse). Mesure : 9 graines sur
   10 (seuil 8), aucun réglage de normalisation ni de seuil. *Proposition* : garder, et rejouer à L3 avant J3-54 comme la
   décision le prévoit.
2. **Citerne mordue** (98 f) : le § 31 dit « qui perd Δm à un contact (§ 14) », non « par morsure » ; la règle reste à
   chaque pas de contact. La table l. 410 dit « mordue, perd 50 % du stock » sans le pas. *Proposition* : garder la lettre
   du § 31 ; sinon, une fois par morsure (au premier pas d'une morsure), essai d'abord.
3. **Effets refaits à la fin de pouls** (§ 4, écart 2) : *proposition* : garder (une cellule finie au chantier agit au
   pouls suivant).
4. **Notion `bouche` ouverte aux règles à l'acte II** (98 k) : aucun lieu des données (`src/logique/lieux/*.json`) ne l'ouvre
   encore ; L'étau (le lieu de la table) la portera.
5. **Citerne C × 4** : *proposition* : à l'activation d'une cellule de Citerne, C ← 4·C et φ ← φ/4 (contenu C·φ inchangé),
   l'inverse quand elle cesse (étiolement, perte du tissu organe, mort du site) ; essai de matière exacte d'abord. À
   trancher avant Carmin (R2), qui offre la Citerne.
6. **Reste du lot** (point 8 Cœur relais ; Jardin, Enclos, ρ_jar, ρ_enc) : *proposition* : un lot E4c, avant Trois cœurs
   pour le relais et avant L'étau pour Jardin et Enclos ; il n'entrave pas R1 ni R2 (Carmin n'offre que la Citerne).
7. **`tauxPerteCiterneEtAntibiotique` ôtée** (exportée par organes.js au lot E4, plus lue nulle part après 98 j) ;
   `tauxPerteCiterne` reste, de forme d'un point d'appel, que des essais posent encore.

## 7. Suite complète, vérificateur, registres (sous charge)

- **`nice -n 19 npm test`** à 49b463a (le commit du rapport et des registres, code de df78ec9) : 1 971 essais (1 956 au
  lot E4, plus 15 : 4 essais de la décision 97 i, 10 de `tests/organes-e4b.test.mjs`, la fumée de
  `tools/sondes/maturite-e4b.mjs`), 1 965 passent, **6 échouent, les six de la dette** : n° 421 (coupe de tronc
  contournée), 422 (vraie boucle), 535 (exploration clairsemée), 537 et 538 (famines du tiers lointain), 1867 (trésor à
  deux nutriments, base de 05807ab ; n° 1852 au lot E4, décalé de 15 par les essais neufs). Aucun intermittent
  d'allocation. 15 min 31 s réel, 48 min 10 s de processeur (sous charge).
- **Rejoués seuls** : `tests/coupe.test.mjs` (2 sur 2 échouent : les deux de la dette), `tests/emergence.test.mjs` (3 sur 8
  échouent : exploration clairsemée, les deux famines), `tests/tresor.test.mjs --test-name-pattern="prélève chacun pour
  lui-même"` (1 sur 1 échoue) : les mêmes six, rien d'autre.
- **`npm run verifier`** à 49b463a : code 0 (« vérification : 217 fichiers, syntaxe correcte »).
- **Registres** : `node tools/verif-j3.mjs --taches` ok (aucune violation ; attente : la contre-épreuve d'E4b-1) ;
  `--registre --cahier <cahier du J3>` ok (114 critères : 8 passe, 25 en cours, 80 à faire, 1 échoue) ; criteres.md
  régénéré par `--criteres-md` (J3-53 : lots E4, E4b ; 22 essais sur 22).
