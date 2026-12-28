# Contre-épreuve du lot I1 du J3 (J3-85, J3-86, J3-87 Besoins, J3-88 gisement, J3-91 Retenue)

Agent des contre-épreuves, qui n'a écrit aucun commit de I1. Copie propre : `git worktree add --detach /tmp/contre-i1
1adc282` ; mutations et sondes dans une seconde copie jetable de 1adc282 (/tmp/contre-i1-mut), une mutation à la fois,
le fichier rendu à l'état commis après chacune ; historique rejoué dans la copie propre (`git checkout` de chaque commit
d'essais, puis retour à 1adc282). Toutes les durées locales sont **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2
processus lourds). Pièces lues : § 0.12 (décisions 76 à 79), § 0.11, § 7 (lots, partie 5 § 8.2 à § 8.4), partie 5 § 2.1 à
§ 2.3, § 3.1 à § 3.4, § 10.A et § 10.B (J3-85 à J3-91), § 15 (limites), partie 1 § 2.5 et § 5.4, § 3.1 du cahier du J3 ;
lot-i1.md ; le diff 44b23ee..1adc282 ligne à ligne ; les journaux CI de 1adc282 par `gh api`.

**Verdict : renvoyé.** Chaque critère porté par I1 est reproduit par ses essais et par mes commandes, mais un défaut
majeur reste (D1, § 6) : en portrait, les icônes chiffrées du bandeau à K ≥ 2 (et la seconde puce à K = 3) débordent de
l'étage 2 de gauche sur la place de l'objectif, dès K = 2, le cas du J3 ; aucun essai ne le voit, et le rapport ne le
donne que comme « serré à K = 3, non mesuré ». Six mineurs (m1 à m6).

## 1. Suite, vérificateur, registre, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète à 1adc282 | `time nice -n 19 npm test` (copie propre) | 1 687 essais, 1 681 réussis, 6 échecs, exactement la dette nommée : 350 et 351 (coupe de tronc contournée, vraie boucle), 449 (exploration clairsemée), 451 et 452 (famines du tiers lointain), 1595 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun échec d'allocation R2, rien à rejouer seul ; 11 min 44 s réel, 33 min 12 s processeur | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « vérification : 193 fichiers, syntaxe correcte » | tenu |
| J3-111 avant ma ligne | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et I1-1 (« aucune contre-épreuve inscrite ») ; excusées 09a7fe2 (69 f) et 7ece9fa (74 a) | tenu |
| CI de 1adc282 (Vérification, push et pull_request) | `gh api …/actions/runs?head_sha=1adc282…` → runs 48946061287 et 48946065188 ; `gh api …/actions/jobs/150542047016/logs` et `…/150542058989/logs` | deux tâches `verifier` en échec, chacune « # tests 1687, # pass 1681, # fail 6 », les six `not ok` 350, 351, 449, 451, 452, 1595, les mêmes qu'au conteneur | tenu |
| Aucun run d'essais ni de batteries pour I1 | runs de 1adc282 (ci-dessus) | seuls les deux runs « Vérification » sur j3 ; budget de I1 à 0 au plafond, total 33,58 inchangé : exact | tenu |

## 2. Essais d'abord (historique)

Ordre lu dans `git log` et `git show --stat` de 44b23ee..1adc282 : a9598f6 (essais) → 73a5187 (code) ; 9ad0e49 → d34eb88 ;
c67cdb8, f992f6e (données de l'essai) → 1229022 ; 7b4ed82 → f8439e8, 72fa0db ; ebcb4d0 → 12570e1 ; 1adc282 (rapport et
registres). Chaque commit d'essais ne touche que tests/ ; chaque commit de code ne touche que src/. Chaque message finit
par les deux lignes demandées. Rejoué, chaque essai au commit de ses essais :

| Commit | Commande | Constat | Verdict |
|---|---|---|---|
| a9598f6 | `nice -n 19 node --test tests/lecteur-trame-acte2.test.mjs` | 2 échecs sur 4 (essais 3 et 4 : « VUE.celluleActe2 is not a function ») ; les essais 1 et 2 (fabrique → lecteur, taille et alignement) passent : le lecteur relisait déjà les champs 36 à 38 (C2) | tenu |
| 9ad0e49 | `… tests/hud-acte2.test.mjs` | 6 échecs sur 6 | tenu |
| c67cdb8 et f992f6e | `… tests/lentilles-acte2.test.mjs` | échec au chargement aux deux commits (« does not provide an export named 'CRANS_BESOINS' ») | tenu |
| f992f6e | `git show f992f6e` | seules les données changent (`CP` lit une satisfaction par rang de cellule du joueur) ; la forme d'origine `SAT[i % SAT.length]` est citée en commentaire ; aucune assertion ôtée ni changée | tenu |
| 7b4ed82 | `… tests/feuilles-acte2.test.mjs` | 6 échecs sur 6 | tenu |
| ebcb4d0 | `… tests/gestes-acte2.test.mjs` | 1 échec sur 3 (« [cueillir] accepté ») ; les deux autres (refus, Appel au glisser) sont des gardes, vraies avant | tenu |
| 72fa0db / 12570e1 | `git diff --stat f8439e8 12570e1 -- src/` ; lignes ôtées par 72fa0db contre lignes remises par 12570e1 | diff vide : src/ à 12570e1 égale src/ à f8439e8 ; les 8 lignes remises sont celles ôtées, à l'identique ; aucun essai de gestes à 72fa0db. L'écart 1 de l'auteur est exact | tenu |

Aucun essai existant n'est touché (le diff ne change que des essais neufs et l'aide `tests/aides/fabrique-trame.mjs`, dont
la clé `j3` est neuve et dont le champ 38 vaut désormais −1 par défaut, comme la trame écrite) ; aucun essai sauté,
affaibli, renommé ni retiré.

## 3. Critères rejoués

| Critère | Commande | Constat | Verdict |
|---|---|---|---|
| Les 24 essais neufs | `nice -n 19 node --test tests/{lecteur-trame,hud,lentilles,feuilles,gestes}-acte2.test.mjs` | 24 sur 24, 3,1 s réel sous charge | tenu |
| J3-85 (36 à 38) | essai 1 à 4 de lecteur-trame-acte2, lus | égalité binaire relue octet par octet (DataView) ; taille 76·N + 14 580 sur cinq mailles, décalages alignés sur 4 ; la scène colonie (graine 1, tics 60 et 600) comparée au monde (mt[1], sK, stock, type, attente ; chaque ligne de Retenue contre `apercuRetenue` de la logique) | tenu (scène colonie à la place d'un lieu : m4) |
| J3-86 | essais de hud-acte2, lus ; sonde `places.mjs` et `chevauche.mjs` (K = 2 et 3, deux orientations) | addition du nutriment choisi, puces au ton du signe, jauges à trésor sur plafond, icônes, toucher d'une puce sans commande, DOM : reproduits. Paysage : aucun chevauchement. **Portrait : chevauchement avec l'objectif** (D1) | tenu pour les seuils écrits ; D1 |
| J3-87 (Besoins) | essais de lentilles-acte2, lus | teinte par cran de `CP_SAT` (11 crans, bornés), stock, seules les cellules à l'écran, rotation qui saute les lentilles fermées, toile du J2 ; partie réelle : scène colonie, pas Carmin (m4) | tenu |
| J3-88 (gisement) | essais de feuilles-acte2, lus | chiffres égaux aux champs 7 et 38, aperçus égaux à `RE_PREVU` et `RE_EQUILIBRE`, `RE_POULS` = `CRANS_POULS`, boutons seulement avec la notion `retenue`, hauteur estimée ≤ 200 / 344 px, lexique, ouverture au toucher, page | tenu (m3 : aperçu en retard d'un pouls après un changement de cran) |
| J3-91 (Retenue) | essais de gestes-acte2 ; sonde à moi `bout.mjs` (scène colonie, graine 1, contrôle réel → `soumettreJoueur`) | 2 touchers, `{ type: 'retenue', gisement, cran }` champ par champ ; mes 9 cas (cran de départ 0, 1, 2 × [Cueillir] [Récolter] [Piller]) : feuille « gisement/1 » ouverte au toucher de la source, une commande, cran et plafond relus à la trame deux tics plus tard égaux au cran demandé (2, 4, −1) ; « bout à bout : tenu ». Le relevé de l'auteur (cran 1 → 0, plafond 4 → 2) est retrouvé | tenu |
| Frontière | `git diff 44b23ee 1adc282 -- src/interface | grep import` | l'écran n'importe que lecteur-trame.js, vue-ecran.js, textes/ et controle.js (pour `LENTILLE_BESOINS`) ; aucune lecture de l'état logique par l'écran. `RE_POULS` est ajouté à trame-format.js, copie de `CRANS_POULS` gardée égale par un essai | tenu |
| Données des lieux, règles | `git diff --stat 44b23ee 1adc282` | aucun fichier de données de lieu ni de src/logique/ hors la constante `RE_POULS` de trame-format.js ; aucune règle neuve | tenu |

## 4. Mutations (copie jetable de 1adc282, une à la fois)

Script à moi (scratchpad, `mutations.py`) : un motif unique remplacé, l'essai ou les essais lancés sous `nice -n 19 node
--test`, le fichier rendu ; `git status` propre ensuite. Le cahier ne nomme aucune mutation pour J3-85 à J3-91.

| Mutation | Genre | Essais lancés | Résultat |
|---|---|---|---|
| C1 `retenueDe` exige `cran > 0` (Cueillir perdu) | signe | lecteur-trame, feuilles, gestes | prise (2 : J3-85 essai 3, J3-88 essai 4) |
| C2 `nutrimentsEnJeu` compte un plafond nul (`>= 0`) | signe | lecteur-trame, hud | prise (7) |
| C3 gisements à colonie poussés après les structures | ordre | feuilles, gestes, selection-j2, controle-j2 | **survit** (m1) |
| C4 puces dans l'ordre inverse des nutriments | ordre | hud | prise (1 : J3-86 essai 2) |
| C5 nutriment choisi jamais remis à S quand il sort du jeu (controle.js) | oubli d'état | hud, controle-j2 | **survit** (m2) |
| C6 `sortie.besoins` jamais remise à null | oubli d'état | lentilles | prise (2) |
| C7 feuille du gisement gardée quand la colonie disparaît | oubli d'état | feuilles | prise (1) |
| C8 Retenue passée au fantôme (`lancer`) au lieu de soumise | autre | gestes | prise (1) |
| A1 (proposée par l'auteur) place des icônes énumérable | — | hud | prise (1) |
| A3 (proposée par l'auteur) teinte listée hors de l'écran | — | lentilles | prise (1) |

Les 11 mutations de l'auteur ne sont pas rejouées une à une : les miennes couvrent les mêmes fonctions (C1, C2, C4, C6, C7,
C8 touchent celles de M1 à M11) et les deux de ses propositions que je joue sont prises ; sa troisième proposition (ordre
avant les structures) est ma C3, qui survit comme il l'annonce.

## 5. Le diff, ligne à ligne

- Test affaibli, retiré, renommé : aucun (§ 2).
- Données d'un lieu changées sans décision : aucune. `principal.js` lit `lieu.lentilles.includes('besoins')` ; aucun lieu
  livré ne la porte (lot L1, au directeur par l'auteur, § 6 point 8).
- Règle neuve sans décision : aucune dans src/logique/. Côté écran, le toucher d'un gisement à colonie ouvre sa feuille au
  lieu de l'Appel (décisions 90 a et 91 a du J2) : c'est la sélection du § 3.4 de la partie 5 (« gisement à colonie, dans
  le rang de la structure, avant elle ») ; l'Appel reste au glisser, gardé par un essai ; au directeur par l'auteur.
- Relevé inventé ou recopié : aucun trouvé. Les nombres de lot-i1.md § 5 que j'ai rejoués concordent (1 687 / 1 681 / 6 ;
  193 fichiers ; verif-j3 ok ; 24 essais ; échecs vus avant le code ; bout à bout).
- Lecture de l'état logique par l'écran : aucune (§ 3, frontière).
- Choix de dessin non tranchés (teintes de Besoins, aire du point de stock, icônes des corps déliés, K lu aux plafonds) :
  tous écrits au § 6 de lot-i1.md avec une proposition.

## 6. Défauts

### D1 (majeur) : en portrait, les icônes et la seconde puce du bandeau à K ≥ 2 couvrent la place de l'objectif

- **Fichier** : src/interface/hud.js, `acte2Dans` (places des puces et des icônes en portrait).
- **Constat** : la disposition du J2 en portrait (`ecranJ2.disposer`, celle de principal.js) met le marqueur de menace à
  l'étage 2 de gauche (0 à 90 px) et l'alternance à côté (90 à 180 px) ; l'objectif occupe 189 à 369 px du même étage. Le
  lot pose les puces à partir de x = 90 (48 px chacune, écart 8) puis les icônes (72 px) à leur suite, sans borne. Mesuré
  sur la page (sonde `dom-portrait-j2.mjs`, hud.disposer puis ecranJ2.disposer, 369 × 905, un objectif affiché) :
  - K = 2 : icônes {x 146, l 72} ∩ objectif {x 189, l 180} = 1 160 px² (29 px de large sur 40) ;
  - K = 3 : icônes {x 202, l 72} ∩ objectif = 2 880 px² (le bloc entier), et la puce « M » {x 146, l 48} ∩ objectif =
    200 px² (une cible de toucher sur une autre).
  En paysage, aucun chevauchement (K = 2 et 3). L'essai 4 de hud-acte2 vérifie les puces dans l'écran et les icônes
  après les puces, pas qu'elles restent dans l'étage 2 de gauche ; il passe avec ce chevauchement. Le cahier (§ 15 de la
  partie 5) demandait que la disposition à K = 3 soit vérifiée avant I1 ; lot-i1.md § 6 point 9 la dit « serrée à K = 3,
  non mesurée », alors qu'elle déborde dès K = 2.
- **Reproduction** : `node scratchpad/contre-i1/chevauche.mjs /tmp/contre-i1-mut` (modèle) et `node
  scratchpad/contre-i1/dom-portrait-j2.mjs /tmp/contre-i1-mut` (page) ; sorties « K = 2, 369 × 905 … icônes ∩ objectif =
  1160 px² ».
- **Attendu** : un essai qui, à K = 2 et K = 3 et dans les deux orientations (disposition du J2), vérifie qu'aucune puce
  ni les icônes ne coupent l'objectif, le trésor, la menace ni l'addition, vu échouer, puis une disposition qui le tient.
  Les 99 px de l'étage 2 de gauche (189 − 90) ne tiennent pas une puce et les icônes (48 + 8 + 72 = 128 px) : la place
  est un choix à porter au directeur, mesures à l'appui (par exemple les icônes dans la place du trésor, que les jauges ne
  remplissent pas, ou sur la place de la menace quand elle est vide).

### Mineurs

- **m1** (C3 survit) : l'ordre « gisement à colonie avant la structure » (partie 5 § 3.4) n'est gardé par aucun essai ;
  annoncé par l'auteur (lot-i1.md § 3). Attendu : une fixture avec une structure sur la colonie, au plus tard avec J3-93
  (I6).
- **m2** (C5 survit) : le retour du nutriment choisi à S quand il sort du jeu, que lot-i1.md § 1.3 donne comme fait, n'est
  vérifié par aucun essai au contrôle (le bandeau retombe sur S de lui-même, d'où l'absence d'effet visible aujourd'hui).
  Attendu : un essai de `controle.etat().nutriment` après une trame de K plus petit.
- **m3** (aperçu en retard d'un pouls) : après [Cueillir] sous Piller, la trame porte aussitôt le cran 0 et le plafond 2,
  mais `RE_PREVU`, `RE_EQUILIBRE` et `RE_EPUISEMENT` gardent ceux du cran d'avant jusqu'à la fin du pouls (sonde
  `apercu.mjs`, scène colonie, graine 1 : tics 60 à 101 « cran 0 plafond 2 prévu 5,548 N* −1 épuisement 61 », tic 121
  « prévu 2,000 N* 104,72 épuisement −1 »). La feuille écrit alors « Retenue Cueillir : prévu 5,5 P par pouls … aucun
  équilibre … Lysat dans 61 pouls » pendant jusqu'à 6 s. Le seuil de J3-88 (aperçus égaux aux champs) est tenu ; la
  cadence vient de C2 (`calculerApercusRetenue`, fin de pouls). Au directeur : recalcul de l'aperçu à la commande
  (logique, règle de C2), ou feuille qui dit « au dernier pouls » tant que le cran tenu diffère du cran de l'aperçu.
- **m4** (pas de lieu) : la partie réelle de J3-85 et de J3-87 est la scène colonie, pas la graine 1 de Carmin (aucun lieu
  de l'acte II livré) ; annoncé (écart 5). À rejouer sur Carmin à sa livraison (L3) ou à I6.
- **m5** (aperçu par bouton) : le § 2.3 donne à chaque bouton son équilibre (« 2 P et 105 P, 4 P et 80 P, sans plafond et
  aucun ») ; les boutons ne portent que le plafond, faute de N* par cran dans le champ 38. Au directeur par l'auteur
  (§ 6 point 4) ; je confirme que la trame ne permet pas mieux.
- **m6** (sondes non versées) : lot-i1.md § 1.6 et § 5 citent les chiffres d'une sonde jetable (`bout.mjs` : « cran 1 → 0,
  plafond 4 → 2 ») et d'un script de mutations, non versés au dépôt ; la décision 78 (f) veut toute sonde dont un rapport
  cite les chiffres sous tools/sondes/, avec un essai de fumée. Ma sonde `bout.mjs` retrouve ces chiffres (§ 3). Mes
  propres sondes (`bout.mjs`, `apercu.mjs`, `places.mjs`, `chevauche.mjs`, `dom-portrait-j2.mjs`, `mutations.py`) restent
  au scratchpad : la contre-épreuve n'écrit que son rapport et sa ligne du registre ; la tâche corrigée peut les verser.

## 7. Pour la suite

I1 est renvoyé pour D1 ; la correction attend la seconde contre-épreuve avant E1 (décision 79). Les points au directeur
de lot-i1.md § 6 restent ouverts, avec m3 en plus.
