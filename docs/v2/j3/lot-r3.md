# Lot R3 du J3 : le Lichen, lumière, ni Morsure ni Dévorer, garde du gué (§ 7.1, rang 13)

Cahier du J3, partie 2 § 9 : « R3 | Lichen | J3-21 ». Le lot suit R2 (contre-épreuve tenue, contre-r2.md). En tête,
décision 102 (i) (essai de `creerPartie` avec et sans `carmin`, mutation MD, relevé de lot-r2.md) et (f) (pouls de 120
tics du Lichen posé par `marquerRivale`, essai d'abord). Critère J3-21 (`tests/lichen.test.mjs`, six points, seuil 6 sur
6, graines 1 à 10 au point 5). Modèle : partie 2 § 2.3 (le Lichen), § 5.1 (`rivales/lichen.js`, `sol.js`, `scenes.js`)
et § 5.2 (champ `lumiere`). Mutation nommée par la partie 2 § 6.1 : « R3 : Morsure du Lichen gardée ». Mutations et
sonde dans `tools/sondes/` avec leurs fumées (décisions 78 f et 86 j). Aucune notion de commande neuve (rien à ajouter à
`NOTION_DE_COMMANDE` ni à A1 (8)). Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`. Tout au conteneur,
**sous charge** (4 cœurs partagés), `nice -n 19`, au plus deux processus lourds à la fois.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 6638172, la contre-épreuve de R2)

| Commit | Genre | Contenu |
|---|---|---|
| 6db4ce8 | essai seul | décision 102 (i) : « J3-20 (partie) : creerPartie({ scene: 'duelMiroir', carmin }) … » dans `tests/carmin.test.mjs` ; vu échouer sous MD (§ 4.1) |
| 7846715 | essai seul | la fumée de `mutations-r2.mjs` attend Q1 à Q7 puis MD (forme d'avant citée) ; vue en échec (0 passe, 1 échec) avant l'outil |
| 6cc0a91 | outil | MD dans `tools/sondes/mutations-r2.mjs` ; la fumée passe |
| f69d16a | essais seuls | `tests/lichen.test.mjs` : pouls de 120 tics (102 f), chargeur (lumière, gué), J3-21 points 1 à 6 ; vu en échec (§ 1.6) |
| ba2334f | essai seul | J3-21 (4, lieu sans Épargner) : le Lichen ne dévore jamais (Choix, § 3 point 6) ; vu en échec |
| 38ff1bb | essai seul | `tests/etat.test.mjs` : la scène de tous les champs exclut `champs.lumiere` (notion d'après ; forme d'avant citée) ; vu en échec sur le code d'avant |
| 70d51b4 | code | `rivales/lichen.js` (neuf), `sol.js`, `lieux/charger.js`, `rivales/rivale.js`, `coupe.js`, `rivales/carmin.js`, `regles.js`, `poussee.js`, `trame.js`, `scenes.js` |
| 188ec87 | essais seuls | fumées de `mutations-r3.mjs` et `lichen-r3.mjs` ; vues en échec (scripts absents, 0 passe, 2 échecs) |
| 39e3dcb | outils | `tools/sondes/mutations-r3.mjs` (L1 à L17), `tools/sondes/lichen-r3.mjs` ; les deux fumées passent |
| c7fb8ba | essai seul | la fumée de `lichen-r3.mjs` attend le sucre compté à part, égal à apporte[0] ; vue en échec (`apporte[0] undefined`) |
| d5f5bd6 | outil | `lichen-r3.mjs` compte le sucre à part et rend apporte[0] ; la fumée passe |
| 10086b9 | document | ce rapport, `lot-r2.md` § 4 point 1 (relevé corrigé), `docs/v2/modele.md` § 3.24, registres (taches, criteres.json et criteres.md, budget) |
| a0ad17d | code | `rivales/carmin.js` : le réfractaire du Lichen écrit `0.5 * per` ; l'essai qui l'a vu en échec est la fumée de `mutations-r2.mjs` (§ 7) |
| (le commit du § 7) | document | ce § 7, cette table, la ligne R3-1 de `taches.md` (dernier commit a0ad17d) |

### 1.2 Décision 102 (i)

- Essai « J3-20 (partie) » : `creerPartie({ scene: 'duelMiroir', carmin: true })` rend un organisme 2 qui est Carmin
  (`estCarmin`, pouls 30, réfractaire 15) ; avec `carmin: false`, la souche 3 du J2 (pouls 60).
- Mutation MD (« partie.js ne passe plus l'option carmin à duelMiroir ») ajoutée à `tools/sondes/mutations-r2.mjs`. Sur
  une copie jetable de 6638172 portant `tests/carmin.test.mjs` de 6db4ce8 : `nice -n 19 node
  tools/sondes/mutations-r2.mjs <copie> --seules=MD` donne « 1 échec(s) sur 5 — prise », `not ok 5 - J3-20 (partie)`.
- Relevé de lot-r2.md § 4 point 1 corrigé (§ 4.2 ci-dessous).

### 1.3 Pouls du Lichen (décision 102 f)

`marquerRivale(org, 4)` pose `P.periodePouls` = 120 (`DONNEES_RIVALES.lichen.periode`) et `P.refractaire` = 60, comme
pour Carmin (moitié de la période). L'essai voit les battements aux tics 0, 120, 240, 360 et 480 dans `sceneLichen`, et 5
battements espacés de 120 tics pour la rivale de la souche 4 d'un lieu de l'acte II chargé ; une autre souche marquée
(Azur) garde 60 et 30.

### 1.4 Lumière, sucre, chargeur

- `sol.js` : champ `lumiere` (Float32 × N, défaut 0), déclaré champ de l'acte II (`j3`) : neutre dans l'empreinte et
  dans un état d'avant (traité par l'état creux comme tout champ j3). `poserLumiereLieu(monde, zones)` : lum =
  valeur10/10 par rectangle, bornes comprises, dans l'ordre des zones ; RangeError si lum ∉ [0 ; 1].
- `lieux/charger.js` : `lumiere` et `gue` sortent de `CHAMPS_EN_ATTENTE` (forme d'avant citée) ; le chargeur pose la
  lumière après le sel, et `etatJ2.lieu.gue = { x, y }`.
- `rivales/lichen.js` : `sucreDeLumiere(monde)`, appelé à l'étape 3 (`etapeLieu`) juste après `repousserColonies` : chaque
  cellule du Lichen de biomasse m ≥ 0,5 reçoit 0,0015·m·lum S dans `provision[0]` (sa réserve) ; le total va à
  `monde.apporte[0]`. Sans allocation.

### 1.5 Ni Morsure, ni Dévorer, garde du gué (`rivales/rivale.js`, `coupe.js`)

- `calculerCandidats` : aucun candidat Morsure pour le Lichen (`!estLichen(org)` dans la garde du bloc).
- `sortDuCoeur` : Épargner sans calcul (g_V, g_R, g_P écrits à 0) ; `decider` : pour le Lichen, Dévorer n'est jamais
  ouvert (Épargner fermé par le lieu, aucun sort).
- `gardeDuGue`, appelée en tête de `decider` : Lichen, gué posé, tic ≡ 2 (mod 120), hors Pacte (`etatJ2.pacte.fin` >
  tic), jeton libre, notion coupe ouverte, aucune coupe déjà télégraphiée, une ligne libre, et `veineDuGue` ≥ 0 : le
  choix est une coupe étrangère sur le joueur, ligne de télégraphe marquée `acte` = 1, feuille à g, U et prix nuls.
- `veineDuGue(monde, r, gue, sortie)` : l'arête e = 4·i + k du joueur (deux cellules à lui, révélées au Lichen) de D ≥
  0,5·Dmax, de plus petit chanfrein au gué (la plus petite des deux cellules), départagée par e ; segment perpendiculaire
  en son milieu, ± 1,5. `chanfrein` est exporté de `poussee.js`.
- Échéance (`echeances`) : la coupe du gué passe `gue: true` à `couperEtranger`, qui saute l'acceptation (défaut M1 de
  contre-r3 : corrigé au § 8, entrée propre `couperDuGue`) ; sans jeton
  libre ou notion fermée à l'échéance, la ligne est rendue sans rien publier.
- `trame.js` (champ 24) : la case d'un télégraphe se lit à `Math.floor` de ses bouts (le segment du gué a des bouts non
  entiers) ; le champ Int32 les tronque.

### 1.6 Scène `sceneLichen({ graine, lumiere, gue, veine, notions })` et essais vus en échec

- Maille 64 × 32, acte II, K = 2 ; joueur en barre (x 4 à 46, y 13 à 18, 258 cellules), cœur en (6, 15) sur 2 000 S par
  cellule ; Lichen (`marquerRivale`, souche 4) en disque de rayon 4 autour de (51, 15) (49 cellules), sur 200 S par
  cellule ; 3 jetons chacun ; `lumiere` sur toute la maille ; `gue` posé comme le chargeur ; option `veine` : les arêtes
  vers l'est de y = 15, x de 30 à 45, tenues à D chaque tic après l'étape des veines (montage déclaré, comme la veine tenue
  de sceneContact ; `monde.etat.veineTenue`).
- f69d16a et ba2334f, sur le code d'avant : le fichier échoue à l'import (`ERR_MODULE_NOT_FOUND` :
  `src/logique/rivales/lichen.js`), `# pass 0`, `# fail 1`. 38ff1bb, sur le code d'avant : « des exclus ne sont pas dans
  l'instantané : champs.lumiere », `# fail 1`. Chaque point est en plus vu échouer sous une mutation (§ 5.1).

## 2. J3-21 : ce que l'essai éprouve (`tests/lichen.test.mjs`, 9 essais)

1. Plaque de lumière 1 : un appel de `sucreDeLumiere` donne 0,0015 S à la réserve d'une cellule du Lichen de m = 1 (à
   1e-12), 0,00075 à lum 0,5, rien à m = 0,4, rien à une cellule du joueur, rien au stock mobile, rien sans lumière.
2. 300 tics de `sceneLichen` : à chaque tic, apporte[0] du tic − sucre attendu (Σ 0,0015·m·lum des cellules du Lichen de
   m ≥ 0,5, m lu au début du tic : rien ne change m avant l'étape 3) ≤ 1e-12 ; sucre total > 1 S ; matière exacte à 1e-12 ;
   témoin sans lumière : apporte[0] = 0.
3. Notion morsure seule, grief de 400 S (`etatJ2.prise`) : jusqu'à 100 décisions (tics ≡ 2 mod 10) où les candidats du
   Lichen calculés sous la souche 2 (poids d'Azur) ont une Morsure de U > 0 ; à ces 100 décisions, sous la souche 4,
   aucun candidat Morsure, et aucune Morsure télégraphiée sur toute la partie.
4. Merci d'un cœur du joueur tenue par le Lichen : pour trésor ∈ {0, 50, 5 000}, prise ∈ {0, 100, 10 000}, H ∈ {−5,
   0}, `sortDuCoeur` rend Épargner et la décision annonce Épargner (`sortAnnonce`, ligne de télégraphe, sortie) ; témoin
   Carmin aux mêmes g_V et g_R : il dévore au moins une fois. (4, lieu sans Épargner) : le Lichen n'annonce aucun sort ;
   Carmin dévore.
5. Graines 1 à 10, gué (40, 24), veine tenue à 0,8·Dmax = 2 880, notion coupe seule : sur 10 pouls (1 261 tics), à chaque
   pouls exactement un télégraphe de coupe du Lichen, au tic ≡ 2 (mod 120), tEffet = tic + 60, son segment passant au
   milieu de l'arête prévue (recalculée par l'essai sans le code du Lichen), perpendiculaire, long de 3 ; exactement un
   tic d'action (entaille ou coupe du Lichen), l'entaille sur la cellule de l'arête ; aucun refus. Sous Pacte (`pacte.fin`
   = 1e6) : aucun télégraphe ni action. Témoin sans gué : aucun télégraphe. **10 graines sur 10.**
6. Jetons du Lichen tous immobilisés : sur 10 pouls, ni télégraphe, ni refus, ni coupe, ni entaille. Un jeton libre à la
   décision du tic 2, aucun à l'échéance : rien n'est publié et la ligne est rendue.

Pouls (102 f) et lieu : § 1.3 ; le chargeur pose la lumière (1 dans la plaque, 0,4 dans la seconde zone, Float32), le gué,
refuse valeur10 = 12, et un lieu sans lumière ni gué n'en a pas.

## 3. Non fait

- **Le Pacte** (`etatJ2.pacte`) : lot R7. La garde lit `etatJ2.pacte.fin` (contrat de la partie 2 § 5.2) ; aucun code ne
  le pose encore ; l'essai le pose à la main.
- **La lumière dans la trame** : le cahier ne la met dans aucun champ ; elle n'y entre pas (au directeur, § 6 point 8).
- **Une ligne de bilan pour le sucre** : le bilan par organisme (`bilan.js`) n'a pas de terme d'apport extérieur à la
  réserve ; le sucre y tombe dans l'arrondi du Lichen (au directeur, § 6 point 9). La matière du monde reste exacte.
- **Retenue du Lichen** (Récolter, partie 2 § 2.5, O-6) : non faite, comme pour Carmin (décision 16 en attente).
- **Phototrophe et Symbiose** (lumière, rangs 13 et 18 ; lot E6) : hors de ce lot.
- **Décision 68 (f)** (« les rivales ne voient jamais un gisement sansTache : adopté jusqu'au lot R de Lichen, qui le
  remesure ») : sans objet au lot R3. Les deux lieux du Lichen (Mer de sel et Trois cœurs, partie 4 § 3) n'ont aucun
  gisement `sansTache` : le mot n'apparaît dans le cahier qu'aux lignes 531 (format), 952 (règle) et 1024 (décision 68),
  aucune dans un JSON de lieu (`grep -n sansTache SPEC.md`). Rien à remesurer ; la règle reste adoptée.

## 4. Écarts

1. **Le point 5 se joue sur un montage.** Sans la veine tenue de `sceneLichen`, aucune veine du joueur n'atteint 0,5·Dmax
   = 1 800 en partie (§ 5.2 : D max 1 318,3 sur 10 graines de 6 000 tics, aucune arête au seuil, **0 coupe du gué**). La notion coupe seule y est
   ouverte : avec l'Appel, le Lichen engage ses jetons (§ 5.2 : un jeton libre à 162 premières décisions de pouls sur 500).
   Le montage est déclaré dans l'en-tête de l'essai et la doc de la scène. Au directeur (§ 6 points 1 et 2).
2. **Relevé de lot-r2.md § 4 point 1 corrigé** (décision 102 i ; contre-r2.md, m2). « 3 échecs sur 249 » venait d'une
   écriture non commise : Q5 **et** pouls de 30 tics, réfractaire 15, pour toute souche 3, lus dans `pouls.js`. Rejouée
   sur une copie jetable de 6638172 (les deux changements posés ; les 15 fichiers nommés, `nice -n 19 node --test
   --test-concurrency=2 …`), elle donne `# tests 249`, `# fail 3` : not ok 32 (J2-01 a, état miroir), 52 (J2-01 Morsure
   souche 2 ou 3) et 212 (J3-23 (a), 6 000 tics). Q5 seule : 1 sur 249 (contre-r2.md). Le point 1 de lot-r2.md dit
   désormais 1 sur 249 et cite l'ancien relevé avec l'écriture qui le donne.
3. **Point 3, lecture.** « Une Morsure aurait U > 0 avec les poids d'Azur » se lit : les candidats du Lichen recalculés
   sous la souche 2 (mêmes cellules, poids d'Azur) ont une Morsure de U > 0. Il faut un grief (prise de 400 S) et la notion
   morsure seule pour en trouver 100 sur une graine (l'essai s'arrête à la centième, borne de 20 000 tics, et exige 100).
4. **Lumière hors de [0 ; 1].** `chargerLieu` refuse valeur10 > 10 (§ 2.3 : lum ∈ [0 ; 1]) ; `verifierLieu` l'accepte
   (l'essai J3-60 (2) pose valeur10 = 20 et attend `true`, et je n'ai pas touché cet essai). Au directeur (§ 6 point 7).

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Mutations (`tools/sondes/mutations-r3.mjs`, une à la fois, copie jetable de 188ec87)

Commande : `git worktree add --detach /home/user/r3-mut 188ec87`, puis, du dépôt, `nice -n 19 node
tools/sondes/mutations-r3.mjs /home/user/r3-mut --json` (code 0) ; `git status --short` de la copie vide après ; copie
retirée. Échecs sur les 9 essais de `tests/lichen.test.mjs`.

| Id | Mutation | Échecs | Essais pris | Prise |
|---|---|---|---|---|
| L1 | Morsure du Lichen gardée (**nommée par la partie 2 § 6.1**) | 1 | (3) | oui |
| L2 | le sucre sans seuil de biomasse | 2 | (1), (2) | oui |
| L3 | le sucre n'est pas apporté | 1 | (2) | oui |
| L4 | le sucre dans le stock mobile | 2 | (1), (2) | oui |
| L5 | le sucre deux fois par tic | 1 | (2) | oui |
| L6 | Épargner calculé (la formule du sort pour le Lichen) | 1 | (4) | oui |
| L7 | Dévorer remplace Épargner fermé pour le Lichen | 1 | (4, lieu sans Épargner) | oui |
| L8 | la garde du gué sous Pacte | 1 | (5) | oui |
| L9 | la garde sans jeton libre à la décision | 1 | (6) | oui |
| L10 | sans jeton à l'échéance, le refus est publié | 1 | (6) | oui |
| L11 | le départage par indice inversé | 1 | (5) | oui |
| L12 | la veine sans seuil de calibre | 1 | (5) | oui |
| L13 | la garde à chaque décision, et non une fois par pouls | 1 | (5) | oui |
| L14 | la coupe du gué soumise à l'acceptation | 1 | (5) | oui |
| L15 | le Lichen bat toutes les 60 tics | 2 | (pouls), (5) | oui |
| L16 | le chargeur ne pose pas la lumière | 1 | (lieu) | oui |
| L17 | le chargeur ne pose pas le gué | 1 | (lieu) | oui |

**17 sur 17 prises.** MD (décision 102 i) : § 1.2.

### 5.2 Le Lichen en partie : `tools/sondes/lichen-r3.mjs` (10 graines, 6 000 tics)

Commande : `nice -n 19 node tools/sondes/lichen-r3.mjs --graines 1-10 --tics 6000 --json` (code 0, 51 s de mur sous
charge, à d5f5bd6). duelMiroir nourrie à l'acte II, joueur scripté à intentions, organisme 2 fait Lichen par
`marquerRivale` (après la scène : son premier battement tombe au tic 60), lumière 1 partout, gué en (60, 60). Le sucre est
compté à part (Σ 0,0015·m·lum des cellules du Lichen de m ≥ 0,5, au début de chaque tic) ; il égale apporte[0] du monde à
1e-6 près sur les 10 graines (la sonde rend les deux).

| Graine | Cellules joueur / Lichen | Part du joueur | Sucre (S) | Coupes du gué | D max du joueur | Jeton libre au pouls | Actions du Lichen | Empreinte |
|---|---|---|---|---|---|---|---|---|
| 1 | 621 / 87 | 1 | 450,5 | 0 | 1 318,3 | 16 / 50 | 132 appelEtendue | 3011994065 |
| 2 | 398 / 201 | 1 | 714,6 | 0 | 1 138,1 | 19 / 50 | 148 appelEtendue | 75788011 |
| 3 | 579 / 244 | 1 | 765,1 | 0 | 647,6 | 18 / 50 | 185 appelEtendue | 1462467376 |
| 4 | 562 / 148 | 1 | 461,3 | 0 | 804,1 | 14 / 50 | 152 appelEtendue | 3405556606 |
| 5 | 611 / 163 | 1 | 591,1 | 0 | 976,7 | 16 / 50 | 137 appelEtendue | 782436956 |
| 6 | 663 / 149 | 1 | 581,3 | 0 | 867,9 | 20 / 50 | 166 appelEtendue | 701095984 |
| 7 | 370 / 340 | 0 | 865,0 | 0 | 1 185,3 | 19 / 50 | 207 appelEtendue | 2248266228 |
| 8 | 387 / 177 | 1 | 561,0 | 0 | 1 248,4 | 13 / 50 | 146 appelEtendue | 4064897163 |
| 9 | 558 / 227 | 1 | 617,4 | 0 | 983,6 | 14 / 50 | 196 appelEtendue | 3450897703 |
| 10 | 539 / 153 | 1 | 545,6 | 0 | 946,9 | 13 / 50 | 136 appelEtendue | 1911706573 |

Bilan : part du joueur 0,9 (le Lichen gagne la graine 7), Lichen jamais éteint, sucre moyen 615,3 S, **0 coupe du gué**
(aucune arête du joueur à D ≥ 1 800 sur les 10 graines, D max 1 318,3), jeton libre à 162 premières décisions de pouls sur
500, **0 Morsure, 0 Dévorer**, 160,5 actions en moyenne, toutes des Appels d'étendue.

## 6. Au directeur

1. **Seuil de la veine du gué (0,5·Dmax).** En partie, aucune veine du joueur n'y arrive (§ 5.2 : D max 1 318,3 contre
   1 800 sur 10 graines), donc la garde du gué ne coupe jamais, alors que la Mer de sel promet « le Lichen coupe ta veine au
   gué à chaque pouls ». Proposition : viser l'arête de plus fort D du joueur dans un rayon donné du gué (sans seuil), la
   coupe entaillant si elle croise une arête au seuil d'entaille, coupant sinon ; ou un seuil propre au gué. À trancher ;
   rien n'est changé.
2. **Jetons de la garde.** Avec l'Appel ouvert, le Lichen n'a un jeton libre qu'à 32 % des premières décisions de pouls
   (162 sur 500). Proposition : le Lichen garde un jeton pour la garde quand le lieu a un gué (il n'appelle pas avec son
   dernier jeton libre). À trancher.
3. **Choix du lot** (dans `rivales/lichen.js` et `rivale.js`) : le pouls de la garde est celui du Lichen (120 tics ; le
   verrou des coupes de rivale, 60 tics, ne joue pas) ; la veine visée est sur des cellules révélées au Lichen ; départage
   par l'indice de l'arête (i puis k) ; segment aux bouts non entiers (le champ 24 les tronque) ; la coupe du gué passe
   avant le sort d'un cœur à merci ; sa feuille porte g, U et prix nuls.
4. **La coupe du gué sans acceptation.** Une coupe de rivale doit avoir un bout à 2 cellules au plus du corps ou dans son
   territoire ; la coupe du gué en est dispensée (règle du lieu). Sans cela, la veine du point 5 (x 35 à 44, le Lichen à x
   ≥ 47) est refusée « hors territoire » (mutation L14). À confirmer.
5. **Le Pacte se lit dans `etatJ2.pacte.fin`** (contrat de la partie 2 § 5.2) : R7 doit le poser là, sinon la garde ne le
   voit pas.
6. **Épargner fermé** : le Lichen n'annonce aucun sort (Dévorer ne le remplace pas, contre la décision 61 pour les autres
   rivales). Aucun lieu du cahier ne ferme Épargner avec un Lichen (Mer de sel ouvre les deux). À confirmer.
7. **valeur10 de lumière** : `verifierLieu` accepte 20 (essai J3-60 (2)) quand `chargerLieu` refuse > 10. Proposition :
   que `verifierLieu` refuse aussi valeur10 > 10 et que l'essai J3-60 (2) prenne 10 (refonte qui cite sa forme d'avant).
8. **La lumière n'est pas dans la trame** (aucun champ du cahier ; la Mer de sel la dit « invisible (Traces) »). Si la
   lentille Traces doit la montrer, il faut un champ.
9. **Bilan par organisme** : aucune ligne pour le sucre (apport dans la réserve) ; l'arrondi du bilan du Lichen le porte.
   Proposition : une ligne « apporté » au bilan par organisme, si le bilan du Lichen doit être montré.
10. **Décision 68 (f)** : sans objet (aucun gisement `sansTache` dans les lieux du Lichen, § 3). La règle reste adoptée.

## 7. Suite complète, vérificateur, registres

Toutes les durées sont sous charge (conteneur, 4 cœurs partagés, `nice -n 19`).

**Premier passage complet, sur 10086b9** (`nice -n 19 npm test`) : `# tests 2002`, `# pass 1995`, `# fail 7`,
`# duration_ms 985283`. Les six échecs de la dette (426 et 427 « coupe de tronc contournée » et « vraie boucle »,
540 « exploration sans cible reste clairsemée », 542 et 543 « famine … le tiers lointain survit », 1895 « trésor : à
deux nutriments … base de non-régression prise à 05807ab »), et un septième, de ce lot :
`not ok 1257 - fumée : tools/sondes/mutations-r2.mjs (lot R2 …)`. Cause : le bloc du Lichen de `marquerRivale`
écrivait `org.P.refractaire = per / 2;`, le texte exact du motif Q4 de `mutations-r2.mjs`, qui le trouvait alors deux
fois dans `rivales/carmin.js`. Correction a0ad17d : le Lichen écrit `org.P.refractaire = 0.5 * per;` (même valeur,
60 tics) ; ensuite `node tools/sondes/mutations-r2.mjs . --verifier` et `node tools/sondes/mutations-r3.mjs . --verifier`
trouvent chaque motif 1 fois (Q1 à Q7 et MD, L1 à L17).

**Second passage complet, sur a0ad17d** (`nice -n 19 npm test`) : `# tests 2002`, `# pass 1996`, `# fail 6`,
`# skipped 0`, `# duration_ms 992452` (≈ 16,5 min sous charge). Les six échecs sont exactement ceux de la dette
(426, 427, 540, 542, 543, 1895) ; aucun échec d'allocation intermittent à ce passage.

**Échecs rejoués seuls, sur a0ad17d** (`nice -n 19 node --test --test-name-pattern=… <fichier>`) :

| Commande | Résultat |
|---|---|
| `--test-name-pattern="coupe de tronc est contournée\|vraie boucle est contournée" tests/coupe.test.mjs` | `# tests 2`, `# fail 2` (les deux de la dette) |
| `--test-name-pattern="prélève chacun pour lui-même" tests/tresor.test.mjs` | `# tests 1`, `# fail 1` (celui de la dette) |
| `--test-name-pattern="exploration sans cible reste clairsemée\|le tiers lointain survit" tests/emergence.test.mjs` | `# tests 3`, `# fail 3` (les trois de la dette) |

Ils échouent seuls comme dans la suite : ce sont les échecs connus, non nés de ce lot.

**Vérificateur** (`nice -n 19 npm run verifier`, sur a0ad17d) : code 0 ; « documents : 6 actes, un épilogue, 23 lieux,
tableau des actes à jour », « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 219
fichiers, syntaxe correcte ».

**Registres** : `node tools/verif-j3.mjs --registre` rend `"ok":true`, 114 critères (`passe` 9, `a faire` 77,
`en cours` 27, `echoue` 1). `node tools/verif-j3.mjs --taches` rendait d'abord `"ok":false` avec une violation
« commit hors tâche » sur a0ad17d (la ligne R3-1 finissait à d5f5bd6) ; la ligne R3-1 porte maintenant a0ad17d pour
dernier commit, et la commande rend `"ok":true`, aucune violation, deux attentes : P0-2 (« contre-épreuve « à faire »
par à désigner ») et R3-1 (« aucune contre-épreuve inscrite »). La contre-épreuve de R3 reste à désigner.

## 8. Corrections après contre-épreuve (contre-r3.md)

La contre-épreuve (`docs/v2/j3/contre-r3.md`, 2fd47fd) renvoie R3 : un majeur (M1) et quatre mineurs (m1 à m4). Chaque
reproduction est rejouée ; chaque défaut réel a d'abord son essai, vu en échec et commis seul, puis la correction dans un
autre commit. Tout au conteneur, **sous charge** (4 cœurs partagés), `nice -n 19`, au plus deux processus lourds à la fois.

### 8.1 Commits (sur `j3`, après 2fd47fd)

| Commit | Genre | Contenu |
|---|---|---|
| 4367ccf | essais seuls | `tests/lichen.test.mjs` : cinq essais neufs (M1, C3, m1, m2, m3), aucun ancien touché ; sur le code d'avant : `# tests 5`, `# pass 3`, `# fail 2` (M1 et C3) |
| bc21b83 | code | `coupe.js` : `couperEtranger` garde toujours l'acceptation ; entrée neuve `couperDuGue` ; `rivale.js` : `cCouper` sans champ `gue`, l'échéance de la coupe du gué appelle `couperDuGue` ; `modele.md` § 3.24 |
| c04742f | essai seul | la fumée de `mutations-r3.mjs` attend L1 à L21 (forme d'avant citée : `length: 17`) ; vue en échec (`# fail 1` : L10 et L14 « motifs : 0 », 17 identifiants) |
| 39ca49b | outil | `mutations-r3.mjs` : L10 et L14 sur le code neuf (formes d'avant citées), L18 à L21 ; la fumée passe |
| b131a88 | registres | J3-21 (réserve du Pacte, m4 ; L1 à L21) dans `criteres.json` et `criteres.md` ; ligne R3-1 de `taches.md` |
| (le commit de ce § 8) | document | ce § 8 |

### 8.2 M1 (majeur) : une commande `couper` qui porte `gue: true` sautait l'acceptation

**Rejoué** : la reproduction de contre-r3.md § 3, écrite en essai (« J3-21 (gué, M1 de contre-r3) ») et lancée sur le code
d'avant : sans le champ, `refus : hors territoire` ; avec `gue: true`, `gue true : [["coupe",13]]` (la coupe de 13 cellules
du Lichen, comme la contre-épreuve). Réel.

**Correction, à la racine** (bc21b83). Le cahier dit la coupe du gué « règle du lieu, pas une commande » (partie 2 § 2.3 :
« le refus n'est pas publié (règle du lieu, pas une commande) »). Elle ne lit donc plus rien de l'objet de commande :
- `couperEtranger(monde, c)`, l'entrée de la commande `couper` (`commandes.js`), appelle le corps commun
  `coupeEtrangere(monde, c, false)` : l'acceptation tient toujours, quel que soit le champ que porte l'objet soumis ;
- `couperDuGue(monde, c)`, entrée neuve de `coupe.js`, appelle `coupeEtrangere(monde, c, true)` ; seule l'échéance de la
  garde du gué (`rivale.js`, `echeances`) l'appelle ; aucun exécuteur de la file des commandes ne la nomme ;
- la commande de travail `cCouper` des rivales perd son champ `gue` (il n'y a plus d'état à remettre).

L'essai M1 pose deux cas : le joueur sur le bord est du Lichen (le cas de la contre-épreuve), et une commande soumise au nom
du Lichen, gué posé, loin de son corps ; les deux, avec `gue: true`, sont refusés « hors territoire » et rien n'est coupé.

**C3** (le drapeau non remis à `false`) n'a plus d'objet : il n'y a plus de drapeau. Son essai (« J3-21 (gué, C3 de
contre-r3) ») garde la frontière : après la coupe du gué (tic 62), la commande de travail n'a que les champs d'une commande
`couper`, et, rejouée telle quelle par l'exécuteur loin du corps, elle est refusée. Sur le code d'avant il échoue (le champ
`gue` en plus) ; sa moitié de comportement seule passe sur le code d'avant et échoue sous C3 (vérifié dans une copie
jetable, le contrôle des champs ôté : `ok 1` sans mutation, `not ok 1` sous C3).

### 8.3 m1, m2, m3 : les essais manquants

Chaque essai passe sur le code (il garde un comportement déjà là) ; il est vu échouer sous la mutation de la contre-épreuve,
appliquée seule dans une copie jetable de 4367ccf (script de mon bloc-notes, fichier rendu après chaque mutation ; `node
--test --test-name-pattern=contre-r3 tests/lichen.test.mjs`) :

| Défaut | Essai | Mutation | Résultat sous la mutation |
|---|---|---|---|
| m1 | « J3-21 (gué, m1 de contre-r3) » : cœur du joueur à merci du Lichen, gué posé ; au tic 2, le télégraphe de la coupe du gué ; au tic 12, le sort (télégraphe et `sortAnnonce` Épargner) | C2 : la garde déplacée juste avant `calculerCandidats` | `not ok 3` (et M1, C3, qui échouaient déjà) |
| m2 | « J3-21 (gué, m2 de contre-r3) » : notion coupe fermée, gué posé, 250 tics : ni télégraphe de coupe ni refus du Lichen ; témoin, notion ouverte : un télégraphe au tic 2 | C5 : `!notionOuverte(monde, 'coupe') \|\|` ôté de `gardeDuGue` | `not ok 4` |
| m3 | « J3-21 (gué, m3 de contre-r3) » : au tic 3, le télégraphe de la coupe du gué (un bout non entier) est au champ 24 : `[⌊x⌋, ⌊y⌋, 1, tEffet]` | C7 : `revele[t.y * W + t.x]` (forme d'avant de 70d51b4) | `not ok 5` |

**m1 reste un Choix au directeur.** L'essai fixe la lecture du lot (« prend le créneau d'action du Lichen à sa première
décision du pouls, et passe avant tout autre candidat », partie 2 § 2.3, lue aussi avant le sort) ; aucune décision
postérieure (§ 0.18 est la dernière) ne tranche. Si le directeur tranche l'inverse, l'essai se refond en citant sa forme
(son en-tête le dit).

### 8.4 m4 : la réserve du Pacte au registre

`criteres.json` (et `criteres.md`, rendu par `node tools/verif-j3.mjs --criteres-md`), J3-21 : « réserve (contre-r3, m4) :
le Pacte du point 5 est posé à la main (`lichen.etatJ2.pacte = { fin: 1e6 }`), aucun code ne pose `etatJ2.pacte` avant le
lot R7, qui rejoue le point 5 avec un vrai Pacte ». Au directeur : que le lot R7 porte ce rejeu (§ 8.7).

### 8.5 Mutations et sonde après corrections

`tools/sondes/mutations-r3.mjs` : L10 et L14 suivent l'entrée propre (formes d'avant citées dans l'en-tête) ; L18 (C2,
émulée en un motif : la garde cède quand le Lichen tient un cœur du joueur à merci), L19 (C5), L20 (C7), L21 (M1 : la
commande couper atteint la coupe du gué par `c.gue === true`, la forme du défaut). Commande : copie jetable `git worktree
add --detach /home/user/r3c-mut` à 769d56d (même arbre que 39ca49b : seul le message du commit a été refait), puis `nice -n
19 node tools/sondes/mutations-r3.mjs /home/user/r3c-mut --json` : code 0, **21 sur 21 prises** sur 14 essais ; L2, L4, L14
(dont l'essai C3), L15 : 2 échecs ; les autres : 1 ; `git status` de la copie vide après ; copie retirée.
`node tools/sondes/mutations-r3.mjs . --verifier` et le `--verifier` des dix autres outils de mutations (a1 à r2) : code 0.

Sonde de jeu rejouée après bc21b83 (`nice -n 19 node tools/sondes/lichen-r3.mjs --graines 1-10 --tics 6000 --json`, code
0) : mêmes chiffres qu'au § 5.2 et **mêmes empreintes** pour les 10 graines (3011994065 … 1911706573) ; 0 coupe du gué,
D max 1 318,3. La correction ne change rien au jeu (la coupe du gué n'agit jamais en partie, point 1 du § 6).

### 8.6 Suite complète, vérificateur, registres (après b131a88)

Toutes les durées sont sous charge (conteneur, 4 cœurs partagés, `nice -n 19`).

- `nice -n 19 npm test`, sur b131a88 : `# tests 2007` (2 002 + les 5 essais de 4367ccf), `# pass 2001`, `# fail 6`,
  `# skipped 0`, `# duration_ms 981597`. Les six échecs sont ceux de la dette, et eux seuls : 426 et 427 (« coupe de
  tronc est contournée », « vraie boucle est contournée »), 540 (exploration sans cible clairsemée), 542 et 543 (famine,
  tiers lointain), 1900 (« trésor : à deux nutriments … base de non-régression prise à 05807ab » ; 1895 avant, décalé de
  cinq par les essais neufs). Aucun échec d'allocation intermittent à ce passage.
- Rejoués seuls (`nice -n 19 node --test --test-name-pattern=… <fichier>`) : `tests/coupe.test.mjs` (les deux de la
  coupe) `# tests 2`, `# fail 2` ; `tests/tresor.test.mjs` (« prélève chacun pour lui-même ») `# tests 1`, `# fail 1` ;
  `tests/emergence.test.mjs` (« exploration sans cible reste clairsemée|le tiers lointain survit ») `# tests 3`,
  `# fail 3`. Ils échouent seuls comme dans la suite : la dette connue, non née de ces corrections.
- `nice -n 19 npm run verifier` : code 0 ; « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour »,
  « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 219 fichiers, syntaxe correcte ».
- `node tools/verif-j3.mjs --registre` : `"ok":true`, 114 critères (passe 9, a faire 77, en cours 27, echoue 1).
  `node tools/verif-j3.mjs --taches` : `"ok":true`, aucune violation ; attentes P0-2 et R3-1 (la contre-épreuve inscrite
  est « non tenu » : une seconde contre-épreuve de R3 est à désigner).

### 8.7 Au directeur (en plus du § 6)

1. **m1, l'ordre garde du gué puis sort** : l'essai fixe la lecture du lot (la garde d'abord). À trancher ; s'il faut
   l'inverse, l'essai et L18 se refondent.
2. **m4, le Pacte** : que le lot R7 rejoue J3-21 (5) « sous Pacte » avec un Pacte signé par Traiter, et non posé à la main.
3. **La garde du gué ne coupe jamais en partie** (§ 6 point 1, rejoint par contre-r3 § 4) : inchangé par ces corrections
   (sonde rejouée, mêmes empreintes, 0 coupe, D max 1 318,3 pour un seuil de 1 800).
