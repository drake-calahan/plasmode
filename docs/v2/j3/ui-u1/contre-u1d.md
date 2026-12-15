# Contre-épreuve de l'étape u1d du lot U1 (chevauchements, textes, boutons ; banc final)

Tâche éprouvée : U1d, tâches U1-12 à U1-14 de l'audit de conception (`audit-design.md` § 3.6, § 3.7, § 3.8 et § 5) et
le banc final (décision 127 a et b), sur `ui-u1`, de 43f0083 (contre-épreuve d'u1c) à 2c02f24 (rapport `lot-u1d.md`).
Cadre : décisions 125 à 128 (§ 0.25 du cahier du J3), dont 126 (quatre étapes, chacune auteur, contre-épreuve, correction
et seconde contre-épreuve ; arrêt si une étape n'est pas tenue). Agent : l'agent des contre-épreuves, qui n'a écrit aucun
commit d'u1d.

Copies de travail (toutes par `git worktree add --detach`, retirées à la fin) :
- `/tmp/contre-u1d`, à 2c02f24 : copie propre (npm test, verifier, verifier-ecran, arène, sonde du Dédale, bancs) ;
- une copie d'histoire dans le dossier de travail : chaque commit d'essai rejoué seul (`git checkout <commit>`), puis les
  mutations (script `muter.mjs` : une substitution exacte, refusée si le motif ne se trouve pas une fois et une seule ou si
  le texte muté ne se lit pas (`node --check`), restaurée après chaque passage), deux sondes (`sonde-pas.mjs`,
  `sonde-etat.mjs`) et le registre jetable de J3-111 (§ 6) ;
- une copie à 43f0083 : le banc de 1400 × 966 rejoué à la base.

Toutes les commandes sous `nice -n 19`, **sous charge** (4 cœurs partagés avec d'autres sessions, charge moyenne de 1,5
à 12) : aucune durée ci-dessous n'est une mesure du jeu. Aucun run de CI lancé ni lu (le lot n'en cite aucun).

**Verdict : renvoyé.** Tout ce que l'auteur dit avoir obtenu est reproduit, au chiffre près : l'ordre essai / code des
trois tâches, 72 essais sur 72 (les trois fichiers neufs et leurs voisins), la suite complète avec les seuls six échecs de
la dette, le vérificateur, `verifier-ecran`, J2-38 30 sur 30 aux mêmes tics, le Dédale 10 sur 10 par gestes aux mêmes
tics, et les cinq bancs finals (145 captures, 14 px et 19 px, 0 texte coupé, 0 bouton sur le carnet). Mais un seuil de la
décision 127 (a), que l'étape u1d porte (décision 126 : « U1d (U1-12 à U1-14 et le banc final) »), **ne tient pas** :
au banc du Détour en 1400 × 966, la bulle « Cœur repu » couvre le panneau Objectif (4 × 127 px, tic 1 320, quatre
captures). L'auteur le dit lui-même (critère « atteint : false ») ; je le reproduis, et je reproduis aussi qu'il est déjà
là à 43f0083. Sa date ne change rien : 127 (a) dit ce qui fait U1 réussi, et 128 attend U1 tenu pour fusionner dans v2.
C'est le défaut majeur M1 (§ 4). Le reste est mineur (m1 à m6).

## 1. Ordre des commits : chaque essai précède son code

`git show --stat` de chaque commit de 43f0083..2c02f24 : les commits d'essai ne touchent que `tests/`, les commits de code
que `src/interface/`, `src/jeu/page.js` et `src/jeu/principal.js`, les deux derniers que `docs/`. `git diff --stat
43f0083..2c02f24 -- src/logique tools docs/v2/j3/taches.md docs/v2/j3/criteres.json docs/v2/j3/criteres.md
docs/v2/j3/batteries/budget.md` est vide : aucune règle de la logique, aucune donnée de lieu, aucun registre partagé ne
change (décision 126).

| Paire | Essai (seul, `tests/` uniquement) | Échecs à l'essai (ma commande, à l'arbre de l'essai) | Code | Verdict |
|---|---|---|---|---|
| U1-12 | a358077, corrigé en fd32200 avant le code | aux deux : `chevauchements-u1` échoue au chargement (« does not provide an export named 'PAS_EVITER' »), 0 sur 1 | c8b169d | tenu |
| U1-13 | a44fd3f, corrigé en 026328a avant le code | aux deux : 0 réussi, 4 échecs sur 4 (`textes-u1d`) | 1fa4fd2, puis 3e3813a | tenu (m3 pour 3e3813a) |
| U1-14 | ab6cb8a | `boutons-u1d` 0 sur 2 ; avec `carnet-acte2` et `ecran-j2` : 28 sur 31, les deux neufs et la refonte « I5-dédale (7) » échouent | 862ce5c | tenu |

- À 2c02f24 : `node --test --test-concurrency=1 tests/chevauchements-u1.test.mjs tests/textes-u1d.test.mjs
  tests/boutons-u1d.test.mjs tests/frontiere.test.mjs tests/ecran-allocations.test.mjs tests/carnet-acte2.test.mjs
  tests/ecran-j2.test.mjs` : 72 sur 72.
- Les deux corrections d'essai avant code (fd32200, 026328a) citent leur forme d'avant dans l'essai et dans le message. Je
  les ai lues : fd32200 rend Éveil à ses puces du J1 (comme `principal.js`), complète les dix trames et exige l'absence
  de chevauchement pour **tout** doigt hors de la menace (la forme d'avant n'en essayait aucun en 823 : c'est un essai
  élargi, pas affaibli) ; 026328a corrige l'espace des milliers, le signe nul, la recherche des crans et saute les
  flocons dans la grille des cellules (ils sont lus par l'essai précédent).
- Deux essais existants sont refondus dans le commit de l'essai (ab6cb8a), leur forme d'avant citée en commentaire :
  `carnet-acte2` « I5-dédale (7) » (`aideGestes([])` rendait tout l'acte I ; il rend la feuille et la lecture, ce que
  demande l'audit U1-14 : « `aideGestes` filtre aussi l'acte I par les notions ») et `ecran-j2` « décision 93 (a) » (la
  carte de titre de l'essai porte les notions de l'acte I et la pioche, pour que chaque geste s'écrive encore). Ni l'un
  ni l'autre n'est affaibli : la règle a changé par le plan adopté (125 a), et le nouvel essai `boutons-u1d` éprouve le
  filtre. Aucun essai sauté, retiré ni renommé.
- 3e3813a (code, « correction vue au banc ») n'a pas d'essai : m3.
- Commits : 11 titres « v2 : » ; chaque message finit par les deux lignes exigées (`git log --format=%B`, lignes vides
  ôtées, comparé mot pour mot). Aucun nom de personne ni d'appareil dans les ajouts (`git diff 43f0083..2c02f24 -- .
  ':!*.png' | grep` sur chemins personnels, identifiants de modèle et noms d'appareils : rien).
- Branche : `gh api repos/<propriétaire>/plasmode/branches/ui-u1` rendait 2c02f24, la tête éprouvée, avant mon commit.

## 2. Critères portés, rejoués

| Critère porté (rapport de l'auteur) | Ma commande | Constat | Verdict |
|---|---|---|---|
| U1-12 : sur dix trames du banc par lieu (et Le détour en 1400), aucun rectangle de priorité plus faible ne coupe un plus fort | `node --test tests/chevauchements-u1.test.mjs` ; mutations (§ 3) ; `sonde-pas.mjs` | 5 sur 5. La sonde (19 trames du Détour, de La lampe et de Premier contact, en 823 et 1400, sous Flux) compare la scène u1 à la même hors u1 : 15 chiffres de Flux déplacés, tous de 18 px (24 px à 1400) **vers l'extérieur** de la plus forte, 0 vers l'intérieur, 49 cachés. La règle est tenue ; l'essai ne la regarde pas (m1) | tenu (m1, m2) |
| U1-12 : carte de lecture et panneau Pouls du côté opposé à la menace | essais 4 et 5 ; mutations N6, N7, S2 ; captures `final/detour-28`, `final/lampe-26` regardées | prises toutes trois ; sur `detour-28` la carte est sous le cercle du scalpel sans le toucher ; sur `lampe-26` le panneau Pouls est monté au-dessus de la lampe, la lampe et sa plaque libres, le corps en partie couvert (écart 5 déclaré) | tenu |
| U1-13 : une ligne de mots à 16 px, les chiffres dessous à 14 px ; aucun mot du moteur ; chiffres lus dans la trame | `node --test tests/textes-u1d.test.mjs` ; mutations T1 à T7, S1 | 4 sur 4 ; les huit mutations prises. Un chiffre affiché ne vient pas de la trame : la borne « + 5 » de l'Humeur (m4, déclaré) | tenu, sauf m4 |
| Choix 8 d'u1c : la borne de l'Humeur dans la feuille de la rivale | essai 4 ; mutation T7 | « Humeur + 2 · au plus + 5 » ; T7 prise | tenu (m4) |
| U1-14 : chaque bouton porte un signe (18 px) et un mot (14 px) ; l'aide d'Éveil n'a ni Morsure ni Lame | `node --test tests/boutons-u1d.test.mjs` ; mutations B1 à B5 ; captures `final/eveil-02-aide`, `final/detour-1400-14-bulle-repu` | 2 sur 2, les six mutations prises ; l'aide d'Éveil montre quatre gestes, ni Morsure, ni Lame, ni pioche ; les notions des lieux sont cumulatives (`eveil.json` : appel ; `contact.json` : appel, cran, poussee, coupe, morsure, traiter), donc aucun geste déjà ouvert ne disparaît plus loin | tenu |
| Banc final : aucun texte < 14 px à 823 ni < 19 px à 1400 ; aucun texte coupé | les cinq bancs, à 2c02f24 (commande de l'auteur, `SORTIE` dans le dossier de travail) ; `releve.mjs` sur leurs rapports | Éveil 18 captures (fin tic 1 360), Le détour 37 (6 290), Premier contact 23 (2 880), La lampe 30 (4 490) : 14 px, 0 coupé ; Le détour 1400 : 37 captures, 19 px, 0 coupé | tenu |
| Banc final : aucun rectangle plus faible sur un plus fort ; aucun bouton sur le carnet | mêmes bancs | 823 : 0 chevauchement sur 108 captures ; 1400 : 4 chevauchements, tous `objectif` / `bulle` 4 × 127 px au tic 1 320 (`detour-14-bulle-repu`, `-15-carnet-2`, `-16-repu`, `-17-feuille-epingle-repu`), places `objectif` (12, 12, 300 × 178) et `bulle` (308, 13, 365 × 127) ; le même banc à 43f0083 donne les mêmes 4, aux mêmes captures ; 0 bouton sur le carnet sur 145 | **non tenu** (M1) |
| `captures.md` (texte du DOM par capture) | `comparer-md.mjs` : textes non vides, tic et relevé de chaque capture citée, contre mes rapports | 31 captures citées : 30 identiques (textes, tic, relevé) ; `eveil-18-fin` : relevé identique, la ligne du carnet diffère (« Trois grains tenus à la fois… » chez l'auteur à 862ce5c, l'aide « Appui long… » chez moi à 2c02f24) : le carnet tourne au temps d'affichage, que la charge change ; pas un relevé recopié | tenu |
| J2-38, Scripté, graines 1 à 10 | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10 --sortie <O>` | Le détour 10 sur 10 (6 290 chacune) ; Premier contact 10 sur 10 (4 020, 3 240, 2 940, 3 060, 3 300, 3 120, 3 240, 2 940, 4 620, 2 940) ; La lampe 10 sur 10 (4 550, 5 020, 4 690, 4 770, 4 590, 4 910, 4 410, 4 560, 4 810, 4 450) : les tics du rapport | tenu |
| Gestes du Dédale, graines 1 à 10 | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` | 10 sur 10, tics 5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 210, 6 620 (médiane 6 130) ; refus de notion 0 ; commandes directes 0 ; écarts d'ombre 0 ; 91,9 s sous charge | tenu |
| `verifier-ecran` | `nice -n 19 npm run verifier-ecran` | code 0 ; Dédale graine 1 gagnée au tic 5 760, refus `{"notion":0,"autres":0}` ; « tous les seuils tiennent » | tenu |
| npm test : seulement les six échecs de la dette | `nice -n 19 npm test` à 2c02f24 | 2 263 essais, 2 257 passent ; échecs 460, 461, 580, 582, 583, 2104, exactement les six de la dette ; aucun intermittent R2 ; 1 778 s sous charge | tenu |
| vérificateur | `nice -n 19 npm run verifier` | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée, toutes inscrites » ; « 226 fichiers, syntaxe correcte » | tenu |
| 127 (c) : un relecteur neuf lit les captures finales | — | ni fait par l'auteur, ni dans mon rôle (j'ai lu le code et l'audit) | non vérifiable |

## 3. Mutations

Sur la copie d'histoire à 2c02f24, une à la fois, chaque essai rejoué avec `nice -n 19 node --test
--test-concurrency=1` (le fichier d'essai de la tâche). « Prise » : au moins un essai échoue.

| Id | Mutation | Origine | Essai qui échoue | Verdict |
|---|---|---|---|---|
| S1 | signe : `detailCran` écrit `ecart(courant - veines)` | à moi (signe) | textes-u1d (3) | prise |
| S2 | signe : la hauteur du panneau Pouls monté bornée à `zy0 + ECART` (au lieu de `− ECART`) | à moi (signe) | chevauchements-u1 (5) | prise |
| O1 | ordre : dans `prioritesDans`, Azur placée avant le cœur | à moi (ordre) | — | **survit** (m2) |
| O2 | ordre : les menaces posées après l'étiquette de l'objectif | à moi (ordre) | chevauchements-u1 (2) | prise |
| E1 | oubli d'état : `E.cachee = false` ôté de `anneauObjectifDans` | à moi (oubli d'état) | — | **survit** (m2) |
| E2 | oubli d'état : `E.cachee = false` ôté de `anneauAzurDans` | à moi (oubli d'état) | — | **survit** (m2) |
| N1 | ordre de priorité inversé (objectif avant menace) | en-tête de l'essai U1-12 | chevauchements-u1 (1) | prise |
| N2 | le pas de 18 px vers l'intérieur | en-tête de l'essai U1-12 | — | **survit** (m1) |
| N3 | une étiquette qui coupe encore après son pas gardée | en-tête de l'essai U1-12 | chevauchements-u1 (2) et (3) | prise |
| N4 | les chiffres de la lentille ne cèdent pas aux puces | en-tête de l'essai U1-12 | chevauchements-u1 (2) | prise |
| N5 | une puce sans place libre gardée (posée sur une forte) au lieu d'être cachée | en-tête de l'essai U1-12 | — | **survit** (m1) |
| N5b | les puces n'évitent plus les étiquettes fortes | variante de N5, à moi | chevauchements-u1 (2) | prise |
| N6 | la carte de lecture du côté de la menace | en-tête de l'essai U1-12 | chevauchements-u1 (4) | prise |
| N7 | le panneau Pouls gardé au bas | en-tête de l'essai U1-12 | chevauchements-u1 (5) | prise |
| T1 | la ligne en mots après les chiffres | en-tête de l'essai U1-13 | textes-u1d (1) et (2) | prise |
| T2 | le reste écrit d'une autre grandeur (le reste initial) | en-tête de l'essai U1-13 | textes-u1d (1) | prise |
| T3 | « concentration » gardée sur la carte u1 | en-tête de l'essai U1-13 | textes-u1d (2) | prise |
| T4 | le cran sans son nom | en-tête de l'essai U1-13 | textes-u1d (3) | prise |
| T5 | « en amont » gardé (phrase de cause d'avant sous u1) | en-tête de l'essai U1-13 | textes-u1d (4) | prise |
| T6 | la carte gardée (`carteDans`) diffère de `carteDe` (débit lu au reste) | en-tête de l'essai U1-13 | textes-u1d (1) | prise |
| T7 | la borne de l'Humeur ôtée | Choix 8 d'u1c | textes-u1d (4) | prise |
| B1 | un bouton sans son mot (Lentille) | en-tête de l'essai U1-14 | boutons-u1d (1) | prise |
| B2 | l'aide d'Éveil avec la Morsure (`morsure` ouvert toujours) | audit U1-14 | boutons-u1d (2) | prise |
| B3 | La lampe sans pioche (`carteTitre().pioche` faux) | en-tête de l'essai U1-14 | boutons-u1d (2) | prise |
| B3b | la pioche toujours montrée | à moi | boutons-u1d (2) | prise |
| B4 | une notion de l'acte II qui ne s'ajoute plus | en-tête de l'essai U1-14 | boutons-u1d (2) | prise |
| B5 | la Lame sans la notion `coupe` | audit U1-14 | boutons-u1d (2) | prise |

27 mutations, 22 prises, 5 survivantes. Les miennes : deux signes pris ; un ordre pris (O2), un survit (O1) ; les deux
oublis d'état survivent (E1, E2). Les deux survivantes nommées par l'en-tête de l'essai U1-12 (N2, N5) font mentir cet
en-tête (m1).

## 4. Défauts

### Majeur

**M1. Le seuil 127 (a) ne tient pas au banc final du Détour en 1400 × 966.** La bulle « Cœur repu » (308, 13, 365 × 127)
couvre de 4 px le bord droit du panneau Objectif (12, 12, 300 × 178) au tic 1 320, sur quatre captures. Reproduit à
2c02f24 et à 43f0083 (même banc, mêmes captures, mêmes chiffres) : il vient de `placeBulle` (u1c), qui garde la place la
moins couvrante quand aucune n'est libre, et le banc de 1400 n'avait pas été rejoué à la contre-épreuve d'u1c. L'étape
u1d porte le banc final (126) et 127 (a) est le seuil qui dit U1 réussi : l'étape ne peut pas être tenue tant qu'il ne
tient pas.
- Reproduction : `LIEU=detour SORTIE=<O> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur 1400
  --hauteur 966 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=detour&graine=2&automate=scripte&vitesse=0&dpr=0.5"`,
  puis le relevé `chevauchements` des captures 14 à 17.
- Attendu : 0 chevauchement de places sur les 37 captures. Correction proposée (essai d'abord, sur la trame du tic 1 320
  du Détour en 1400 × 966) : `placeBulle` ne retient jamais une place qui coupe un panneau fixe (Objectif, Menace,
  Économie) tant qu'une autre place tient dans l'écran, quitte à couvrir le carré du point ou le corps, qui ne sont pas
  dans l'ordre de priorité de 127 (a) (le cœur repu n'a pas d'étiquette) ; à défaut, une bulle plus étroite à 1400. Ou,
  si le directeur préfère, une décision qui accepte ce chevauchement (le point 1 du § 7 de `lot-u1d.md`). Sans l'une ou
  l'autre, U1 ne peut pas être dit réussi (127 a, 128).

### Mineurs

- **m1. L'essai U1-12 est plus faible que son en-tête.** L'en-tête nomme « le pas de 18 px vers l'intérieur » et « une
  puce posée sur une étiquette plus forte faute de place libre » parmi les mutations qui doivent le faire échouer ; les
  deux survivent (N2, N5). L'essai 3 s'intitule « se déplace de 18 px vers l'extérieur, puis se cache » mais ne vérifie
  que l'absence de recouvrement, que cacher suffit à donner. La règle est tenue à 2c02f24 (sonde : 15 déplacements, tous
  vers l'extérieur, de 18 px × e), mais rien ne la garde. Attendu : un essai qui relève le déplacement (sens et pas) d'au
  moins une étiquette sur une trame du banc, et une trame où une puce n'a aucune place libre (N5).
- **m2. Ni l'ordre entre deux étiquettes qui se gênent, ni l'état gardé d'une image à l'autre ne sont éprouvés.** O1
  (Azur placée avant le cœur) survit : l'essai ne regarde que les recouvrements, pas laquelle cède. E1 et E2 (la remise à
  zéro de `cachee` ôtée) survivent : chaque essai appelle `scene` sans `sortie`, donc avec un travail neuf, alors que
  `creerLentilles` garde la même sortie d'une image à l'autre ; une étiquette cachée une fois le resterait. La sonde
  `sonde-etat.mjs` (scène gardée sur tout Le détour, deux zooms) ne trouve à 2c02f24 aucun écart entre scène gardée et
  neuve. Attendu : un essai sur une scène gardée (cachée à une trame, montrée à la suivante) et un essai où le cœur et
  Azur se gênent.
- **m3. 3e3813a change le code sans essai.** La troisième ligne d'un cran de Curiosité débordait du cran ; la correction
  (feuille de style des crans) est vue au banc, mais le relevé du banc ne compte un débordement vertical que si
  l'élément cache ce qui déborde, ce que le cran ne fait pas : ni essai ni relevé ne la garde. Attendu : un essai sur
  `STYLE` (comme `boutons-u1d` le fait pour les boutons) ou un relevé du banc qui compte le débordement d'un cran.
- **m4. Un chiffre affiché ne vient pas de la trame.** `HUMEUR_BORNE = 5` est écrit dans `textes/acte1.js` (la règle a le
  sien dans `src/jeu/campagne.js`, l. 103) ; « au plus + 5 » est donc un chiffre hors trame, alors que J3-113 (« chaque
  chiffre affiché vient d'un champ de la trame ») est l'essai que l'audit nomme pour U1-13. Déclaré par l'auteur (§ 7
  point 8), mais son critère « chiffres lus dans la trame » est donné « atteint » sans réserve. Au directeur.
- **m5. Le chronométrage de l'image change de sens sans le dire.** `principal.js` fait maintenant le modèle du HUD dans
  `lentilles.dessiner` (`avantTrace`) : dans `chronoImage`, que `tools/banc/substitut.mjs` publie en « surcouche 2D » et
  « HUD » à part, le coût de `modeleHud` passe de la seconde série à la première. Le total ne change pas. Attendu : une
  ligne au rapport (et au banc du substitut), pour que les relevés d'avant et d'après ne soient pas comparés tels quels.
- **m6. La loupe couvre le panneau Objectif** (`final/detour-28-feuille-gisement` : « Prélèvements : 0 sur 2 » caché en
  partie), alors que l'audit (§ 3.9) veut l'objectif jamais caché en jeu. Déjà avant u1d, déclaré (écart 8) ; la loupe
  n'est ni dans l'ordre de priorité ni dans le relevé du banc. Au directeur, avec M1.

## 5. Lecture du diff

Lu ligne à ligne (`git show` de c8b169d, 1fa4fd2, 862ce5c, 3e3813a, et des cinq commits d'essai) :
- **Aucune lecture de l'état logique par l'écran** : les ajouts de `src/interface` n'importent que `textes/acte1.js` ;
  `tests/frontiere.test.mjs` passe ; `page.js` lit le champ `pioche` des données du lieu comme il lisait déjà `notions`.
  Les menaces que la scène calcule sous u1 viennent de `observateurDe(vue)` (la trame).
- **Aucune donnée de lieu changée, aucune règle de jeu neuve** : `src/logique` intact. Une table neuve d'interface,
  `NOTIONS_GESTES_ACTE_I` (quelle notion ouvre quel geste de l'acte I), déduite des notions des lieux et déclarée au
  directeur (point 3) ; elle suit la tâche U1-14 de l'audit adopté (125 a).
- **Allocation** : deux objets du module retirés pour tenir `tests/ecran-allocations.test.mjs` (passe) ; la place de
  repli de la bulle remplacée par celle de l'Addition (même forme). L'allocation d'un redessin sous u1 n'est pas mesurée
  à part : déclaré (limite de l'auteur).
- **Relevés** : les 31 captures citées dans `captures.md` concordent avec mes bancs (§ 2) ; les tics de J2-38 et du
  Dédale sont ceux que je trouve. Rien n'est inventé ni recopié.
- **Écarts déclarés** (§ 3 de `lot-u1d.md`) : vérifiés sur les captures (carte du flocon sur deux lignes, chiffre de la
  lampe caché, panneau Pouls sur le corps, ⊖ à gauche de ⊕, « pause » au banc). D'accord avec leur description.

## 6. J3-111 et registre

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| J3-111 | `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` dans la copie d'histoire, ce rapport commis en local (commit jetable, non poussé), et neuf lignes ajoutées à `taches.md` sans commit : U1a (§ 8.7 de `lot-u1a.md`), `contre-u1a.md` (f2f4511), `contre-u1a-b.md` (227d4a0), U1b (§ 6 de `lot-u1b.md`), `contre-u1b.md` (00c8cc9), U1c (§ 6 de `lot-u1c.md`), `contre-u1c.md` (43f0083), U1d (§ 6 de `lot-u1d.md`) et la ligne ci-dessous (avec le commit jetable) | code 1 sur les neuf lignes telles qu'écrites : 45 violations, dont 43 « commit absent » pour des tâches anciennes hors de `ui-u1` (P0-1 … ; aucune U1) et 2 « commit hors tâche », 5cd75b4 et 79f6638, parce que la ligne U1a s'arrête à 927a9d4 (le m4 de `contre-u1a-b.md`, déjà connu). En portant le dernier commit de la ligne U1a à 79f6638 : 43 violations, toutes « commit absent » hors U1 ; aucune violation pour U1a à U1d ; une seule attente U1 : « U1d … contre-épreuve « non tenu (M1 …) » », celle de ce rapport | tenu pour U1b, U1c, U1d ; U1a tenu avec 79f6638 (m4 de `contre-u1a-b.md`, rien de neuf) |

Ligne de registre (J3-111, à verser par qui tient les registres, décision 126 ; je ne touche pas à `taches.md`) :

```
| contre-épreuve | U1 | U1d | agent des contre-épreuves (n'a écrit aucun commit d'U1d) | le commit « v2 : contre-épreuve, u1d » (celui de contre-u1d.md, juste après 2c02f24, la tête d'U1d) | idem | ordre essai/code rejoué commit par commit : U1-12 chevauchements-u1 au chargement à a358077 et fd32200, 0 à c8b169d ; U1-13 4 sur 4 à a44fd3f et 026328a, 0 à 1fa4fd2 ; U1-14 boutons-u1d 2 sur 2 et carnet-acte2 1 à ab6cb8a, 0 à 862ce5c ; 3e3813a sans essai (m3). Mutations sur une copie de 2c02f24, une à la fois : 22 sur 27 prises ; survivent N2 (pas vers l'intérieur) et N5 (puce gardée sur une forte), nommées par l'en-tête de l'essai (m1), O1 (Azur avant le cœur) et E1, E2 (remise à zéro de cachee) à moi (m2). Bancs finals rejoués à 2c02f24 : 145 captures, 14 et 19 px, 0 coupé, 0 bouton sur le carnet, 0 chevauchement à 823 ; à 1400 la bulle Cœur repu sur l'Objectif, 4 × 127 px, tic 1 320, 4 captures, aussi à 43f0083 (M1). J2-38 30 sur 30, Dédale 10 sur 10 par gestes, verifier-ecran code 0, npm test 2 263 dont les six de la dette, verifier code 0 | non tenu (M1 : seuil 127 a au banc final de 1400 ; m1 à m6 mineurs) | docs/v2/j3/ui-u1/contre-u1d.md |
```

## 7. Les Choix de l'auteur (§ 7 de `lot-u1d.md`), mon avis

1. Bulle Cœur repu sur l'Objectif : c'est M1 ; je propose de le corriger (§ 4), essai d'abord, plutôt qu'une décision
   qui l'accepte.
2. `PRIORITES_TOILE` et le pas de 18 px : ceux de l'audit (M1 du § 1 de `audit-design.md`) ; d'accord. Le chiffre de la
   lampe caché est la règle ; le dire dans le panneau Menace demande un texte neuf, donc une décision.
3. `NOTIONS_GESTES_ACTE_I` : d'accord pour la verser au cahier ; elle se déduit des notions cumulatives des lieux.
4. Champ `pioche` par `carteTitre()` : d'accord.
5. Mots des boutons : ceux de l'audit (L1) ; d'accord.
6. ⊕ / ⊖ permutés : d'accord pour suivre la maquette, essai d'u1a refondu d'abord.
7. Écart au cran tenu : l'exemple de l'audit ; d'accord.
8. `HUMEUR_BORNE` hors trame : m4 ; à trancher contre J3-113 (la trame peut porter la borne, ou l'exception est écrite).
9. « Cœur d'Azur · 0:17 » : la contre-épreuve d'u1c l'avait renvoyé « à U1-12, essai d'abord » ; il n'est pas fait, et
   c'est déclaré. Au directeur.

## 8. Ce que j'ai lancé, sous charge

| Quoi | Valeur | Commande |
|---|---|---|
| essais du lot et voisins | 72 sur 72 | `nice -n 19 node --test --test-concurrency=1 tests/chevauchements-u1.test.mjs tests/textes-u1d.test.mjs tests/boutons-u1d.test.mjs tests/frontiere.test.mjs tests/ecran-allocations.test.mjs tests/carnet-acte2.test.mjs tests/ecran-j2.test.mjs` |
| suite complète | 2 263 essais, 2 257 passent, 6 échecs : 460, 461, 580, 582, 583, 2104 (la dette) ; 1 778 s | `nice -n 19 npm test` |
| vérificateur | code 0 | `nice -n 19 npm run verifier` |
| vérificateur de l'écran | code 0, « tous les seuils tiennent » | `nice -n 19 npm run verifier-ecran` |
| J2-38 | 30 sur 30 | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10 --sortie <O>` |
| gestes du Dédale | 10 sur 10, médiane 6 130 | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` |
| bancs finals | 145 captures ; M1 à 1400 | `LIEU=<lieu> SORTIE=<O> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur <L> --hauteur <H> --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<lieu>&graine=2&automate=scripte&vitesse=0&dpr=0.5"` |
| banc de 1400 à la base | les mêmes 4 chevauchements | même commande dans une copie à 43f0083 |
| J3-111 | code 1 : 43 « commit absent » hors U1 et 2 « commit hors tâche » (5cd75b4, 79f6638, ligne U1a à 927a9d4) ; avec 79f6638 en dernier commit d'U1a, 0 violation U1, une attente (U1d non tenu, ce rapport), 0,05 s sous charge | `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` (registre jetable, § 6) |

Rien n'est tiré de la mémoire.
