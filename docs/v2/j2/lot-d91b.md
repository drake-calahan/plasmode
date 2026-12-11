# Décision 91 (b) du jalon 2 : la passe de l'expert, J2-43 b, J2-80 et les batteries rejouées

Rapport du lot de la décision 91 (b) (cahier du jalon 2, § 0.26), branche j2, base a7ea052. Essai d'abord : l'essai vu en
échec, commis seul, puis le code dans un commit à part (deux écarts à cette règle, publiés plus bas). Aucune donnée de
lieu (`src/logique/lieux/*.json`) n'a changé, aucune règle n'est neuve. Les durées du conteneur sont prises sous
`nice -n 19`, d'autres travaux en cours : elles sont toutes **sous charge** et ne valent pas verdict. Les relevés des
batteries et leurs tables sont dans `docs/v2/j2/batteries.md`, section « Nuit 3 ».

## Fait

| Point de la décision 91 (b) | État | Commits (essai, puis code) |
|---|---|---|
| L'expert apprend `rendre` (Veine en déclin, Boucle inutile), les crans, le cran à l'Ouvrage | **fait** ; joué quand son estimation gagne | 90b8b46 ; 9d399f7 ; 64b5358 (commentaire) |
| J2-03 avec la même souche aux deux organismes ; le biais restant et sa cause publiés | **fait** ; J2-03 **tenu** à 240 graines | b60f377 ; 4c93b87 ; 663bb32 ; 1bc3b77 |
| J2-43 b : chaine, sommerSegment, sectionSegment, renommer, crediterTresor sur tampons préalloués ; remesure | **fait** ; allocation divisée par 1,85 à 2,04, toujours au-dessus du seuil | a2ddc98 ; 67c34e5 ; 6766a15 |
| J2-80 joué | **fait** ; **manqué** à Premier contact | 0dd7b88 ; 4a4cf65 |
| Batteries rejouées sur `essais/batteries-j2` (J2-07, J2-16, J2-17, J2-18 b, J2-22, J2-26, J2-32, J2-34, J2-03, J2-80 ; J2-36, J2-38, J2-39 ; J2-18 et ses relevés) | **joué** : runs 48694055722 et 48696586848, `success` | essais : ee2e34c, bb80d2d, f3115b5 |
| Relevés bruts et essai qui les lie à `npm test` | **fait** (13 fichiers, 3 810 lignes) | 5e1c33e ; relevés et batteries.md avec ce rapport |

### L'expert (§ 2.2)

`src/jeu/automates/expert.js`, `src/logique/lieux/objectifs.js`, `src/logique/rendre.js` (9d399f7). Choix publiés en tête
des deux premiers (commentaires) :

- `rendre` se lit sur la **branche aval** de la structure (`brancheRendre`, rendre.js, lecture seule, la même que la
  règle du § 3.10.8) : candidats rangés par le revenu de la branche, n = cellules de la branche.
- Valeur : g_P de l'estimateur des rivales (inchangé, les rivales s'en servent), **prix = matière brûlée** (0,2 × Σ m de
  la branche), sans le e × n que g_P compte déjà ; on retire le gain et l'entretien des épingles d'Appel dont le front
  (cellule du corps la plus proche) est dans la branche (`frontsRendus`).
- ΔA : relie, le gisement est-il tenu sans la branche ; ouvrage, les pôles reliés qu'aucune cellule hors de la branche
  ne garde sont perdus ; tenir, la distance se prend depuis les cellules hors de la branche.
- Le cran à l'Ouvrage : la Fragilité suit la part des Ponts du cran (`partPonts`), la Longueur sa longueur des veines
  (`longueurCran`), estimateurs des rivales.
- La base de ΔA est celle de l'organisme joué (4c93b87 ; c'était celle de l'organisme 1 pour tous).

Essais (`tests/expert.test.mjs`, 90b8b46), vus en échec avant le code : « prix 6.418869720103 au lieu de
1.018869720103001 » ; « branche aval 15 !== 21 » ; « cran 4 : ΔA : 0 au lieu de 0.25 ». Après 9d399f7 : 27 sur 27.
Scènes : Le détour graine 2 tic 1 800 (Veine en déclin VD1) et graine 4 tic 2 040 (Boucle B1), rendues ; graine 4 tic
1 680 (B1 porte le front d'un Appel : dR < 0, V < 0) et graine 1 tic 3 720 (VD1, branche de 190 cellules, ΔA −0,25),
non rendues ; place de référence, objectif Ouvrage, graine 1 tic 600, Fragilité 0,55 : cran 4 choisi ; à 0,7 : aucun.

**Effet aux batteries** (nuit 3) : hors `rendre`, l'expert joue exactement les parties d'avant (J2-07 sans `rendre` =
J2-07 avec de la nuit 2, même matière aux trois lieux). `rendre` aide à La lampe (matière +12,8 %, 17 victoires sur 20
au lieu de 15) et coûte au Détour (29 victoires sur 100 au lieu de 42 ; matière −28,8 %). Diagnostic et essais de
correction : batteries.md, « J2-07, J2-32 : ce que coûte `rendre` au Détour ». À l'Ouvrage, l'expert ne joue presque
jamais le cran (empreintes identiques aux charges fixes dans 94 graines sur 100) : à la graine 1, la Fragilité reste à
1,0 (aucun cycle) et le cran 4 ne l'estime qu'à 0,8, au-dessus du seuil de 0,5.

### J2-03

- Essai b60f377 (vu en échec : ΔA de l'organisme 2 mesuré contre la base de l'organisme 1), code 4c93b87.
- `duelMiroir` prend l'option `souche2` (l'organisme 2 prend la souche de l'organisme 1) ; l'arène joue `permuteeMeme` et
  `tourneeMeme`, et le verdict est le leur quand elles sont jouées (663bb32 vu en échec ; 1bc3b77).
- Mesures (100 puis 240 graines, GitHub) : souches 1 et 3, 46 et 47 sur 100 ; même souche, **128/240 et 111/240,
  intervalles de Wilson dans [40 %, 60 %] : tenu**. Le biais de la nuit 2 venait de la base de l'expert ; la souche ne
  joue plus (même vainqueur dans 98 graines sur 100). Ce qui reste (part de biomasse 0,5185 permutée, 0,4893 tournée)
  change de signe avec la disposition : effet de position, cause non établie (hypothèses publiées dans batteries.md).
  Avant la correction (au conteneur, sous charge) : l'organisme 1 gagnait 6 graines sur 6 (permutée, graines 1 à 6).

### J2-43 b

- Essais a2ddc98 (`tests/structures-moteur.test.mjs`, `tests/alloc-rares.test.mjs`), vus en échec : chaine 264 passes
  sur 264 (1 661 432 octets), sectionSegment 264 sur 264 (12 467 872 octets), crediterTresor 2 999 tics sur 2 999
  (863 736 octets) ; sommerSegment et renommer passaient déjà.
- 67c34e5 : chaine (`ACC_CHAINE`, lignes.js), sectionSegment (`ACC_SECTION`, extraction.js), crediterTresor
  (`T.credit` à 4 places, coeur.js) ne calculent plus de décimal hors de petites primitives qui écrivent dans des
  tableaux typés.
- 6766a15 : ces primitives et `sommerSegment`/`sommerNoeud` prennent des tableaux, plus l'objet de travail (son « map »
  change d'un monde à l'autre : après la désoptimisation « wrong map », la primitive restait interprétée et mettait ses
  décimaux en boîte) ; `renommer` et `empreinteDe` lisent les entiers des pistes par mots (`entierEtat`).
- Identité : parties du Scripté identiques au bit près à a2ddc98 (empreintes sha256 : Le détour graine 1, 3 000 et
  6 000 tics ; Premier contact graine 1, 3 000 ; La lampe graine 2, 3 000).
- Remesure officielle (5 000 tics, au conteneur, sous charge) : Le détour 5 991 280 → **3 100 048** octets (620 par
  tic) ; Premier contact 3 110 072 → **1 527 488** (305,5) ; La lampe 5 145 504 → **2 782 888** (556,6). Seuils 85 200,
  59 848, 66 896 : **manqué** sur les trois lieux. Profil (`--profil 1`, octets par tic pendant le tic) : 734 → 256,
  391 → 204, 554 → 270.

### J2-80

`tools/arene-j2-suite.mjs` (4a4cf65) : critère `J2-80`, lieux 2 à 4, variantes inerte, aléatoire (graine de
l'aléatoire = graine de la partie, Choix), naïf, Scripté ; verdict de la décision 36 dans `agregerSuite` (un lieu dont une
variante n'a pas ses 20 graines ne passe pas). Essai 0dd7b88 vu en échec (« J2-80 » absent de `CRITERES_SUITE`, « verdict
de J2-80 »). Résultat (GitHub) : Le détour et La lampe tiennent chaque ligne ; à Premier contact, le Scripté gagne 17
graines sur 20 et l'aléatoire 8 : **manqué** (tables dans batteries.md).

## Essais vus en échec

| Essai | Échec relevé | Commit |
|---|---|---|
| J2-03, base de l'organisme joué | ΔA de l'organisme 2 décalé (base de l'organisme 1) | b60f377 |
| J2-03, option souche2 et batteries même souche | option et variantes absentes | 663bb32 |
| J2-43 b, allocation | chaine 264/264, sectionSegment 264/264, crediterTresor 2 999/2 999 | a2ddc98 |
| Expert : rendre, cran à l'Ouvrage | prix 6,42 au lieu de 1,02 ; branche 15 au lieu de 21 ; ΔA 0 au lieu de 0,25 | 90b8b46 |
| J2-80, arène et verdict | J2-80 absent, pas de verdict | 0dd7b88 |
| Relevés de la nuit 3 | 0 fichier au lieu de 13 (relevés retirés le temps de l'essai) | 5e1c33e |

## Mesures

Batteries : `docs/v2/j2/batteries.md`, « Nuit 3 » (avant et après pour chaque critère). En bref :

| Critère | Avant | Après | Verdict |
|---|---|---|---|
| J2-03 | 96 et 94 % | 53,3 et 46,3 % (240 graines, même souche) | **tenu** |
| J2-38 | Premier contact graine 5 | 10 sur 10 partout (décision 91 a) | **tenu** |
| J2-36, J2-39, J2-19 a, J2-23, J2-02b | tenus | tenus | tenus |
| J2-26 | cran 4 nulle part ; Curiosité manquée | cran 4 nulle part ; Curiosité tenue (9 et 11) | manqué |
| J2-17 | (a) −0,306, (b) 4,6 | (a) −0,315, (b) 5,5 | manqué ((a)) |
| J2-07 | identiques 20/20 | perte −0,288, −0,056, +0,128 | manqué |
| J2-34 | 0/100 | 0/100 | manqué |
| J2-16, J2-18 a et b, J2-22, J2-21 | manqués | manqués (J2-18 b : 119 Boucles, vie médiane 140) | manqués |
| J2-24 | Détour 0,674 | Détour 0,725, Premier contact 0,354 | manqué |
| J2-32 | expert 72, 42, 91 %, 74 | expert 72, 29, 89, 79 | manqué |
| J2-80 | jamais joué | Premier contact : Scripté 17, aléatoire 8 | manqué |
| J2-43 b | 1 198, 622, 1 029 octets par tic | 620, 305,5, 556,6 | manqué |

Heures-cœur de la nuit 3 : 5,061 (cumul 19,25 sur 40).

`nice -n 19 npm test` et `npm run verifier` : section « Vérifications » à la fin de ce rapport.

## Écarts

1. **L'extension d'ATTENDUS de l'essai J2-03 est partie avec le code** (1bc3b77) au lieu d'un commit d'essai seul ; la
   forme d'avant y est citée.
2. **Le code de l'expert a d'abord été écrit avant ses essais.** Il a été mis de côté (patch), retiré, les essais
   écrits, vus en échec et commis seuls (90b8b46), puis le patch rejoué (9d399f7).
3. **Le message de 9d399f7 annonçait des Choix « publiés en tête d'objectifs.js »** : seuls des commentaires en ligne
   l'étaient ; la note de tête est venue en 64b5358.
4. **crediterTresor alloue encore** environ 20 à 25 octets par tic au Détour (profil), depuis du code optimisé ; une seule
   désoptimisation « Insufficient type feedback » vue ; cause non trouvée.
5. Un premier `npm test` (1 458 essais, 1 452 passent, les 6 échecs de la dette nommée) a tourné pendant que l'essai de
   correction de `rendre` était posé quelques secondes dans j2, avant que je le déplace dans une copie jetable : le
   `npm test` final, plus bas, est celui qui compte.
6. Non poursuivis : l'asymétrie éventuelle du drapeau `joueur` de duelMiroir (J2-03 tient sans elle) ; l'unité de R_iso
   dans l'estimateur du cran (les estimateurs des rivales sont repris tels quels).

## Au directeur (pour la décision 91 c)

1. **`rendre` au Détour** : la passe tient la règle (« joue quand son estimation gagne »), mais l'estimation de `relie`
   ne voit pas ce que coûte une branche rendue tant que le gisement n'est pas tenu (ΔA nul des deux côtés avant la fin
   de la première fenêtre). Mesuré : 42 → 29 victoires sur 100, matière −28,8 % ; trois corrections essayées, 7 sur 20
   chacune (la base 7, sans `rendre` 9). Proposition : (i) une valeur d'avancement de `relie` qui compte les fenêtres à
   venir (une estimation, pas une règle), à essayer sur `essais/batteries-j2` ; ou (ii) l'expert sans `rendre` au Détour
   tant que (i) n'est pas tranché ; le choix est le vôtre.
2. **J2-34** : l'Ouvrage reste à 0 sur 100 ; la Fragilité ne descend pas sous 0,5 sans cycles, et aucun cran ne fait de
   cycles (J2-16 : 0,01 à 0,03 Boucle). Proposition : traiter J2-34 avec J2-16 et J2-18 b à la passe de conception (les
   Boucles ne naissent pas), sans toucher L*.
3. **J2-80, Premier contact** : le Scripté gagne 17 sur 20 (90 sur 100 à J2-38) et l'aléatoire 8 ; la décision 36
   interdit de recaler une donnée pour ce seul critère. Proposition : le juger avec J2-32 (Premier contact, novice
   87 %, au-dessus de la bande) à la passe de conception de Premier contact.
4. **J2-24, Premier contact** passe de 0,294 à 0,354 (au-dessus de 0,3) avec `rendre` ; le Trésor (essai E5 de la nuit
   2) reste à trancher.
5. **J2-43 b** : 25 à 42 fois le seuil ; premiers allocateurs restants publiés (retenir, crediterTresor, prixExpression,
   fourches, ajusterTissu, hasOwnProperty, liaison) : lot suivant, ou banc (décision 90 h).
6. **J2-03** : tenu ; l'effet de position restant (biomasse 0,5185 contre 0,4893 selon la disposition) est publié, à
   mesurer si le directeur le souhaite (anisotropie de la maille, ordre de parcours).

## Limites

- Les mesures du conteneur sont sous charge ; J2-43 b se juge au banc.
- J2-32 a été rejoué sur 100 graines (la nuit 1 en avait porté trois bandes à 240) : les verdicts manqués ne dépendent
  pas de l'extension (l'expert échoue au Détour, à Éveil et à La lampe dès 100 graines).
- Les verdicts J2-33, J2-40 et J2-41 qu'imprime l'agrégat de la nuit 3 ne valent rien (batteries non rejouées).

## Vérifications

- `nice -n 19 npm test` à 93988f0 : **1 459 essais, 1 453 passent, 6 échouent**, tous de la dette nommée (coupe de tronc
  contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments …
  base de non-régression prise à 05807ab ») ; 706,7 s sous charge. Le R2 « aucun compilateur » n'est pas paru.
- Rejoués seuls (`node --test --test-name-pattern=… tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs`) :
  les mêmes 6 échouent, aucun autre ; 51,5 s sous charge.
- `nice -n 19 npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification :
  182 fichiers, syntaxe correcte ».
