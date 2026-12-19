# Lot K4 du J4 : pilotage, plages, verrou de mesure, état porté type

Lot K4 (cahier du J4, § 7.3, rang 2 : « `docs/v2/j4/` (taches.md, criteres.md et .json, dette.md, livraisons.json) ;
tools/verif-j4.mjs ; tools/verrou-mesure.mjs (règle 16) ; tests/j4-plages.test.mjs ; refonte citée de
tests/trame-format.test.mjs ; essai de frontière étendu ; codes du § 3.4 ; `etatPorteType` provisoire et son essai » ;
critères J4-16 (forme et d), J4-17 (forme), J4-61 (b), J4-72 ; décisions ouvertes 1, 2 et 49 du § 0.3, adoptées au
§ 0.5). Une tâche, K4-1, sur `j4`, partie de v2 = 61ab479.

Commits : 3073a96 (essais seuls, vus en échec), ee77901 (trois fautes des essais corrigées avant le code, formes d'avant
citées), 252e071 (le code), ccecbfc (registre des tâches), puis ce rapport.

## 1. Ce qui est fait

- **docs/v2/j4/** : `taches.md` (méthode, forme lue par `lireTaches` du J3, ligne K4-1), `criteres.json` et
  `criteres.md` (les 72 critères J4-01 à J4-72, tous « a faire » ; titres relevés dans le cahier ; lot pris au § 7.3,
  sinon à la fiche ; commande prise à la fiche, ou « à écrire par son lot (cahier du J4, J4-nn) » quand la fiche n'en
  nomme pas), `dette.md` (les six essais de dette nommée et l'intermittent R2 repris du J3, la dette datée du § 3.19, la
  dette ouverte par ce lot), `livraisons.json` (vide : `"livraisons": []`).
- **tools/verif-j4.mjs (neuf).** Réexporte de verif-j3 `matrice`, `verifierBranche`, `fichiersDepuis`, `lireCommits`,
  `lireTaches`, `sansBranchesExterieures`, `verifierTaches`, `registreMd`, `ETATS`. Constantes : `BASE_J4 = '61ab479'`,
  `LIEUX_J4` (les sept lieux, rang 10 à 16, numéro 11 à 17, acte, tranche L11 à L17, critères, commande
  `node tools/verif-lieux-j4.mjs --lieu <lieu>`), `FICHIER_LIVRAISONS_J4`, `FUSIONS_J3 = []`, `EXCEPTIONS_TACHES_J4 = []`.
  Options :
  - `--taches [--final]` (J4-72 a et b) : les commits de `BASE_J4..HEAD` hors fusions inscrites ; une fusion de j3 n'est
    admise qu'inscrite à `FUSIONS_J3` avec sa tâche F-n au registre et sa décision (`verifierFusionsJ3`), ses commits
    fusion^1..fusion^2 ne sont pas lus (patron `FUSIONS_EXTERIEURES` de la décision 143 du J3) et elle est excusée sous la
    règle « fusion » ; une fusion non inscrite est une violation ;
  - `--codes` (§ 3.2, § 3.4) : chaque table de trame-format.js contre les plages et les numéros (règles base, numero,
    recouvrement, hors plage, double, manquant ; pour les champs : ordre, hors plage, nom) ;
  - `--batteries <plan>` (J4-72 d) : refuse un lieu non livré au registre des livraisons, hors la ligne B6 (critère
    J4-54 dont `plan.lot` est la tranche du lieu) ; `--matrice`, `--branche` comme au J3 ;
  - `--livraisons` (forme du registre : lieu connu, livré une fois, dans l'ordre des tranches, commit hexadécimal, date,
    tâche, relecture) ; `--registre`, `--liste`, `--criteres-md` (registre des critères).
- **tools/verrou-mesure.mjs (neuf, règle 16, décision 49).** Verrou exclusif `plasmode-mesure.verrou` dans le dossier
  temporaire du système (`openSync(…, 'wx')`, `{pid, debut}`), rendu par son seul détenteur, repris quand il a plus de
  3 h ; refuse tant qu'un `node` tourne depuis l'arbre de j3 (`PLASMODE_J3`), ou depuis l'arbre de j4 (`PLASMODE_J4`,
  par défaut la racine du dépôt) hors de lui-même, de ses ascendants et de ses descendants (lu dans `/proc` : `stat`,
  `cmdline`, `cwd`, `exe`) ; attend au plus 45 min par pas de 30 s ; en voie 2, exige aussi une charge ≤ 1,5. Ligne de
  commande : `PLASMODE_J3=<chemin> node tools/verrou-mesure.mjs [--voie 1-4] [--releve <f.jsonl>] [--attente <s>]
  [--pas <s>] -- <commande>` ; codes de sortie : 2 (usage, ou `PLASMODE_J3` absent), 3 (verrou tenu), 4 (attente
  épuisée), sinon celui de la mesure ; le relevé reçoit `{"verrou": {debut, fin, dureeS, attenteS, voie, chargeDebut,
  chargeFin, commande, code}}`.
- **Codes du § 3.4 dans src/logique/trame-format.js** : RAISONS 60 à 67 et 79 ; EVENEMENTS 80 à 96, 100 à 108, 110 à
  118 ; COMMANDES 40, 41, 42, 44, 45, 52 ; GENRES_ANNONCE 10 à 14 ; OBJECTIFS 20 à 29 ; GENRES_INTENTION 20, 21 ;
  CAUSES_HUMEUR 20, 21. Aucun code existant ne bouge (`--codes`, règle « base »). Paragraphe « Codes du J4 » dans
  docs/v2/trame.md. Les vocations 7 à 13 n'y sont pas (§ 4).
- **État porté type provisoire (§ 3.18, décision ouverte 21 adoptée au § 0.5).** `assets/arene/porte-type.json`
  (`"provisoire": true`, actes 3 et 4) et `src/jeu/porte-type.js` : `etatPorteType(acte)` (gelé ; `azur` suit
  `rivales[2]` ; l'acquis se calcule par `acquisDuPorte` ; acte hors de 3 et 4 : `RangeError`), `verifierPorte(p, acte)`
  (les champs hors bornes), `PORTE_TYPE`, `CHAMPS_SANS_OCTET = ['heritages', 'tresor', 'jetons', 'rivales.5']`,
  `HERITAGES`. Valeurs : génome sauvage (8 locus à 0), greffes [0, 0] à l'acte III et [1, 0] (Arborescence, case 9) à
  l'acte IV ; trésor [60, 30, 0] et [100, 40, 22,5] ; jetons 4 ; habSel 0,5 ; héritages Provision, Souvenir du sel,
  Jeton ; Azur, Carmin, Lichen épargnées d'Humeur 0, Léviathan absent (`null`) à l'acte III, épargné d'Humeur 0 à
  l'acte IV ; marques du lieu à 0, une marque de campagne par catégorie de fin ; profil 1 partout.
- **Essais (neufs)** : tests/j4-plages.test.mjs (6), tests/j4-trame.test.mjs (2), tests/j4-porte-type.test.mjs (5),
  tests/j4-pilotage.test.mjs (8), tests/j4-verrou-mesure.test.mjs (7) ; aide tests/aides/plages-j4.mjs ; liste de
  référence tests/donnees/criteres-cahier-j4.tsv (72 lignes). Compte : `grep -cE '^\s*test\(' <fichier>`.
- **Essai de frontière étendu (J4-61 b)** : tests/frontiere.test.mjs reçoit une suite J4 (`FICHIERS_INTERFACE_J4`,
  `verifierFrontiereJ4`, fichiers ajoutés depuis 61ab479 par `git diff --diff-filter=A` et les fichiers non suivis) et un
  essai sur la politique de chaque lieu livré au registre des livraisons (n'importe rien de src/logique/ ni de src/jeu/,
  déclare LU). Les essais existants du fichier ne changent pas.
- **Refontes citées** (règle 2 ; § 3.2, Divergence A-3 ; décision 1) : tests/trame-format.test.mjs (l. 85 et 86,
  `assert.equal(d.champs.length, 46)`, puis l. 90 et 91, 119, 149, 157, 193, 198, 268, 281, 286, 290, 310, 315 de
  61ab479 : au-delà du champ 46, des numéros croissants dans les plages 47 à 59 ou 60 à 89, la taille comptée sur les
  champs 1 à 46 ; les tables de codes comparées sans ceux de la plage du J4, `sansCodesJ4`) et tests/trame-j2.test.mjs
  (l. 174, 222, 239, 243, 249, 254 de 61ab479, tables passées par `sansCodesJ4`) ; chaque forme d'avant citée en commentaire
  « forme d'avant (61ab479, l. N) ». La taille de la trame entière est tenue par tests/j4-trame.test.mjs, les codes de
  la plage du J4 par tests/j4-plages.test.mjs.

## 2. Fichiers et API

| Fichier | Rôle |
|---|---|
| `tools/verif-j4.mjs` | `BASE_J4`, `LIEUX_J4`, `FICHIER_LIVRAISONS_J4`, `FUSIONS_J3`, `EXCEPTIONS_TACHES_J4`, `verifierFusionsJ3`, `lireCommitsJ4`, `verifierTachesJ4`, `PLAGES_J4`, `CODES_J4`, `CODES_J4_A_VENIR`, `CHAMPS_J4`, `BASE_CODES_J4`, `tablesDe`, `verifierCodes`, `lireDocLivraisonsJ4`, `lireLivraisonsJ4`, `verifierLivraisonsJ4`, `lirePlanJ4`, `verifierPlanJ4`, `criteresDuCahierJ4`, `verifierRegistreJ4`, `registreMdJ4`, `lireTachesJ4` ; réexports de verif-j3 |
| `tools/verrou-mesure.mjs` | `NOM_VERROU`, `PERIME_MS`, `ATTENTE_MAX_MS`, `PAS_MS`, `CHARGE_VOIE_2`, `cheminVerrou`, `prendreVerrou`, `rendreVerrou`, `listerProcessus`, `processusGenants`, `attendreCalme` |
| `src/jeu/porte-type.js`, `assets/arene/porte-type.json` | état porté type provisoire |
| `src/logique/trame-format.js`, `docs/v2/trame.md` | codes du § 3.4 |
| `docs/v2/j4/` | taches.md, criteres.json, criteres.md, dette.md, livraisons.json, ce rapport |
| `tests/j4-*.test.mjs`, `tests/aides/plages-j4.mjs`, `tests/donnees/criteres-cahier-j4.tsv` | essais neufs |
| `tests/frontiere.test.mjs`, `tests/trame-format.test.mjs`, `tests/trame-j2.test.mjs` | étendu ; refondus, formes citées |

## 3. Essais

- **Vus en échec d'abord** (3073a96, seul) : `node --test` sur les huit fichiers (cinq neufs, frontière, trame-format,
  trame-j2), sous charge : `# tests 63`, `# pass 41`, `# fail 22` ; les 22 échecs sont `ERR_MODULE_NOT_FOUND`
  (tools/verif-j4.mjs, tools/verrou-mesure.mjs, src/jeu/porte-type.js absents ; tests/j4-plages.test.mjs compte pour un,
  son module manquant) ou l'absence de docs/v2/j4/ (essai de frontière J4-61 b, registre). Les refontes de trame-format
  et trame-j2 passaient sur le code de 61ab479 (20 sur 20), comme une refonte doit le faire ; tests/j4-trame.test.mjs
  passe trivialement au lot K4 (aucun champ du J4 posé) : il garde les champs que les lots L11 à L17 poseront.
- **Corrigés avant le code** (ee77901, essais seuls, formes d'avant citées dans les essais) : trois fautes des essais,
  vues en faisant tourner le code d'essai, chacune sans rapport avec le code livré :
  1. le dépôt git fabriqué de j4-pilotage posait la contre-épreuve à la racine (un fichier hors de docs/ compte pour du
     code chez `verifierTaches`) : elle va sous `docs/contre-k4.md` ;
  2. ses commits faits dans la même seconde rendaient l'ordre de `git log` instable : chaque commit est daté
     (`GIT_AUTHOR_DATE`, `GIT_COMMITTER_DATE`, une minute d'écart) ;
  3. j4-verrou-mesure prenait `soi: 1` ; le pid 1 est l'ascendant de tous les processus, donc tout était « soi » :
     `soi: -1`.
- **Après le code** (252e071) : trame-format, trame-j2, trame-acte2-i3, les cinq j4-*.test.mjs et frontiere : 73 essais,
  72 passent ; l'échec était `--taches` sur le dépôt, la ligne K4-1 n'ayant pas encore son dernier commit (registre mis
  à jour en ccecbfc ; `node tools/verif-j4.mjs --taches` : `"ok": true`, `"violations": []`).
- **Suite complète** : § 5.

## 4. Ce qui n'est pas fait (et où cela va)

- **Vocations 7 à 13** (§ 3.4) : non posées. `VOCATIONS_SITE` vit dans src/logique/organes/sites-organe.js avec son
  organe ; l'événement `siteMur` code trois cartes en base 8 et casse dès la vocation 8 (décision ouverte 2 : la base 16
  est une tâche du lot L11). `CODES_J4_A_VENIR` de verif-j4 les nomme avec leur lot (Œil L11, Blindage et Siège L12,
  Glande et Sporange L13, Ganglion L15, Nerf L16) ; tests/j4-plages.test.mjs tient leur plage.
- **Champs 60 à 75 (§ 3.3)** : `CHAMPS_J4` les nomme ; aucun n'est posé dans la trame (chacun avec son lot) ;
  `--codes` refuse un champ de la plage du J4 qui n'a pas le nom du § 3.3.
- **J4-16 (d), § 3.18 (d)** : l'essai existe et refuse l'inscription du Noir livré tant que son volet n'est pas écrit (Le noir
  n'existe pas au lot K4) : au lot L11.
- **J4-72 (c) et (e)**, workflow, budget et B0 : lot CI4 (§ 7.3, rang 6 bis).
- **Bloc de campagne version 3** : les héritages, le trésor apporté, les jetons et le Léviathan n'ont pas d'octet dans le
  bloc version 2 ; l'essai (a) les nomme (`CHAMPS_SANS_OCTET`) et vérifie qu'ils se perdent à l'aller-retour, sans les
  compter perdus à tort : lot H4 (§ 3.13.2).
- **tools/verif-lieux-j4.mjs** : nommé par `LIEUX_J4`, écrit par le lot L11 avec le premier lieu.
- **Contre-épreuve de K4-1** : à faire par un autre agent (`--taches` : `"attentes": [{"tache": "K4-1", "detail":
  "aucune contre-épreuve inscrite"}]`).

## 5. Mesures

Toutes au conteneur, sous charge (la file de j3 tournait : 4 cœurs partagés ; aucun temps n'est un verdict de coût).

| Quoi | Valeur | Commande |
|---|---|---|
| Essais avant le code (3073a96) | 63 essais, 41 passent, 22 échouent (`ERR_MODULE_NOT_FOUND`, docs/v2/j4/ absent) | `nice -n 19 node --test tests/j4-*.test.mjs tests/frontiere.test.mjs tests/trame-format.test.mjs tests/trame-j2.test.mjs` |
| Codes du § 3.4 contre les plages | `{"ok":true,"refus":[]}` sur 10 tables | `node tools/verif-j4.mjs --codes` |
| Registre des critères | 72 critères, `{"a faire":72}`, aucun manquant, doublon ni hors cahier | `node tools/verif-j4.mjs --registre` |
| Registre des tâches | `"ok": true`, `"violations": []`, `"fusions": []` ; attente : contre-épreuve de K4-1 | `node tools/verif-j4.mjs --taches` |
| Registre des livraisons | `{"ok":true,"manques":[]}` (vide) | `node tools/verif-j4.mjs --livraisons` |
| Verrou de mesure, au réel, pendant `npm test` de j4 et la file de j3 | refus, code 4 : « node tourne depuis l'arbre de j3 (processus …) ; node tourne depuis l'arbre de j4 (processus …) après 0 min ; refus, la mesure revient au directeur » | `PLASMODE_J3=<chemin de j3> node tools/verrou-mesure.mjs --voie 3 --attente 0 --releve r.jsonl -- node -e "console.log('mesure')"` |
| J4-16 (d), § 3.18 (b), au lot K4 : Le dédale (rang 8 de son JSON, acte II) depuis l'état type de l'acte III, 600 tics, deux fois | même empreinte les deux fois : tic 0 3787519265, tic 600 3054316169 ; environ 5,1 s par partie, sous charge | `node --test tests/j4-porte-type.test.mjs` |
| `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 232 fichiers, syntaxe correcte » | `npm run verifier` |
| Suite complète, tête ccecbfc (code identique à ce rapport) | 2 552 essais, 2 546 passent, 6 échouent : les six de la dette nommée, aucun intermittent R2 ; de 10 h 39 à 11 h 19 (temps universel), 2 396 s, sous charge | `nice -n 19 npm test` |

En CI, à la poussée de 1db3c56 sur `j4` (run 50481331667, « Vérification », tâche `verifier` 155763834449, journal lu
par `gh api repos/<dépôt>/actions/jobs/155763834449/logs`) : `# tests 2552`, `# pass 2546`, `# fail 6`, les mêmes six
essais de la dette nommée (522, 523, 642, 644, 645, 2357) ; le run finit donc en échec. Les derniers runs « Vérification » de
`j3` (50477935162) et de `v2` (49610607101) finissent aussi en échec (liste des runs par `gh api`) ; leurs journaux ne
sont pas lus ici.

Les six échecs de la suite complète, nommés (recompte de docs/v2/j4/dette.md, § 1.2), chacun rejoué seul et de
nouveau en échec :

| Essai | Fichier | Rejeu seul |
|---|---|---|
| émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) | tests/coupe.test.mjs | échoue |
| émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) | tests/coupe.test.mjs | échoue |
| émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (…) | tests/emergence.test.mjs | échoue |
| émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche … (graines 1 à 5) | tests/emergence.test.mjs | échoue |
| émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche … (graines 1 à 20) | tests/emergence.test.mjs | échoue |
| trésor : à deux nutriments, … la base de non-régression prise à 05807ab (graines 1 à 3) | tests/tresor.test.mjs | échoue |

Rejeux : `nice -n 19 node --test --test-name-pattern="contournée" tests/coupe.test.mjs` (2 sur 2 en échec) ;
`nice -n 19 node --test --test-name-pattern="contournée|clairsemée|tiers lointain" tests/emergence.test.mjs` (4 essais
retenus par le motif, 3 en échec, ceux de la dette ; le quatrième, « la famine rétracte d'abord les veines fines … »,
passe) ; `nice -n 19 node --test --test-name-pattern="base de non-régression prise à 05807ab" tests/tresor.test.mjs`
(1 sur 1 en échec).

## 6. Écarts

- **verif-j4 n'importe pas `lirePlan`.** Le § 3.1 écrit que verif-j4 « importe de tools/verif-j3.mjs (`lirePlan`, …) et
  ne redéfinit que ses constantes ». `lirePlan`, `verifierPlan`, `criteresDuCahier` et `verifierRegistre` du J3 portent
  en dur les critères et les lieux du J3 (`LIEUX_J3`, motif `J3-nn`) ; les réutiliser aurait demandé de toucher
  verif-j3, fichier de j3. verif-j4 a donc `lirePlanJ4`, `verifierPlanJ4`, `criteresDuCahierJ4`, `verifierRegistreJ4`,
  sur le même patron ; `matrice`, `verifierBranche`, `lireCommits`, `lireTaches`, `sansBranchesExterieures`,
  `verifierTaches` sont importés tels quels.
- **`etatPorteType` porte une copie du JSON.** Le § 3.18 dit l'état « gelé dans assets/arene/porte-type.json et lu par
  une fonction etatPorteType(acte) ». La page ne lit assets/ que par une requête asynchrone ; `etatPorteType` rend son
  état sans attendre à partir d'une copie embarquée, que l'essai (a) tient égale au fichier (`PORTE_TYPE` profondément
  égal au JSON).
- **J4-16 (d), § 3.18 (b), par un substitut.** Aucun lieu des actes III et IV n'est livré au lot K4 ; l'essai joue Le dédale
  (rang 8 de son JSON, acte II) depuis l'état type de l'acte III, pour que le chemin de chargement soit éprouvé dès maintenant ; il jouera
  chaque lieu livré du registre des livraisons.
- **J4-16 (d), § 3.18 (d)** : ouvert à L11 (§ 4).
- **Trois fautes d'essais corrigées avant le code** (ee77901) : dites au § 3 ; aucune n'affaiblit un essai.
- **La règle de frontière du J4 (J4-61 b)** admet qu'un fichier neuf de src/interface/ importe
  `src/logique/trame-format.js` (aucun autre fichier de src/logique/, rien de src/jeu/) ; l'essai « le dépôt » d'avant,
  plus étroit (hors du lecteur, aucun module de src/interface/ n'importe trame-format.js), reste en vigueur dans le même
  fichier et l'emporte donc tant qu'il n'est pas refondu : un lot qui voudra la règle large devra refondre cet essai en
  citant sa forme. Les politiques des lieux livrés n'importent rien de src/logique/ ni de src/jeu/.

## 7. Au directeur

1. **Vocations 7 à 13 reportées à leurs lots** (§ 4) : proposition, les poser avec leur organe, après la base 16 de
   `siteMur` (L11, décision 2) ; `--codes` les tiendra dans leur plage. Le § 3.4 les range parmi les codes du lot K4 ;
   les poser au lot K4 casserait `siteMur` en base 8 dès la vocation 8.
2. **Codes « autres » du § 3.4 laissés à leurs lots** : `EN_ROUTE`, les souches, `FAIT_MAX`, les ambitions,
   `VERSION_CREUX` ne sont pas des tables de trame-format.js et vivent dans leurs modules ; aucun n'est posé.
3. **Champs de l'état type sans octet jusqu'à H4** (`CHAMPS_SANS_OCTET`) : une campagne réelle entre l'acte II et
   l'acte III perd ces champs tant que le bloc version 3 n'existe pas. Le lancement seul n'en souffre pas (il lit
   `etatPorteType`).
4. **Lectures de l'état type** (en-tête de src/jeu/porte-type.js) : « profil uniforme (une marque par catégorie de
   fin) » lu comme une offerte et une obtenue pour chacune des 6 catégories de fin, et une marque de campagne pour
   chacune, 0 pour Organes ; « Acquis : toutes les notions des actes I et II » lu comme les notions ouvertes par le rang
   du lieu, l'acquis des cartes se calculant du génome et des greffes portés ; identifiants des héritages
   (`graineRiche`, `provision`, `souvenirSel`, `greffe`, `jeton`) choisis ici, que H4 (`choisirHeritages`) reprend ou
   corrige. Proposition : ces lectures, sauf avis contraire.
5. **Verrou de mesure** : `PLASMODE_J3` est exigé, sans valeur par défaut (le chemin de j3 n'a pas à être écrit dans un
   dépôt public) ; un verrou tenu refuse tout de suite (code 3) au lieu d'attendre ; la charge de la voie 2 est relue à
   chaque pas de l'attente ; voie par défaut 3. La moitié de la règle 16 qui revient au directeur reste à faire :
   demander à la file j3 de prendre le même verrou autour de `npm test` et de ses tranches (décision 49).
6. **Dette du J3, fichier mal nommé** : docs/v2/j3/dette.md range les deux essais de contournement de coupe dans
   tests/emergence.test.mjs ; ils sont dans tests/coupe.test.mjs. Corrigé dans docs/v2/j4/dette.md ; le registre de j3
   est au directeur.
7. **Fusions** : `FUSIONS_J3` est vide ; chaque fusion F-n y entre avec sa décision, par le directeur seul (règle 10).
