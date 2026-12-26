# Contre-épreuve d'I4c (décisions 141 c et d du J3 : feuilles d'I4 et Front commun à la grammaire U1, épingle avec proposition hors de la case, automate des échanges)

**Tâche éprouvée.** I4c-1, de l'agent du lot I4c : 16 commits de 66754df (exclu) à ba57d29 (ff8ba09 … 1355bc0, puis
ba57d29, rapport `docs/v2/j3/lot-i4c.md` et registres). Version réduite : points 1 à 3 faits (feuilles d'I4 et Front
commun sous U1 ; 141 c ; `jouerJ2` pour Troc, Accepter, Tribut, Pacte, Fusionner), sonde `tools/sondes/mutations-i4c.mjs`
et sa fumée ; 118 (c) non fait, déclaré (lot-i4c.md § 2 et § 6.6).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit du lot I4c.

**Copies.** `git worktree add --detach /tmp/contre-i4c ba57d29`, retirée à la fin par `git worktree remove --force` ;
copies jetables par `git archive` des commits ff8ba09, 6a73499, a048833, bf76199, 0099227, cc2ab73, 66754df et ba57d29
(deux copies de ba57d29 pour les deux sondes de mutations), au bloc-notes de la session. Tout sous `nice -n 19`, au plus
deux processus lourds. Toutes les durées sont **sous charge** (charge relevée de 1,4 à 5,6 sur 4 cœurs pendant la suite).

## 1. Points

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Ordre essai / code | `git show --stat` de chaque commit de 66754df..ba57d29 | ff8ba09, d1a3c84, 6a73499, a048833, bf76199, 0099227, cc2ab73 ne touchent que `tests/` ; chaque code suit son essai (2e022c2, a621b40, 5eaf2cd, 71eddf4, 940e43a, c966eb6). d1a3c84 corrige l'essai avant le code, forme d'avant citée. Chaque message finit par les deux lignes demandées | conforme |
| Essais vus en échec (feuilles) | copie de ff8ba09 : `node --test tests/feuilles-u1-acte2.test.mjs tests/rivale-acte2.test.mjs` | 8 échecs sur 12 (5 de feuilles-u1-acte2, J3-88 rivale, Troc, Tribut). Le rapport dit « 8 sur 15 » : même nombre d'échecs, total différent (n1) | reproduit |
| Essais vus en échec (rangée, Pourquoi) | copies de 6a73499 et a048833 : `node --test tests/feuilles-u1-acte2.test.mjs` | 6a73499 : 1 sur 6 (n° 6, la rangée) ; a048833 : 1 sur 7 (n° 7, « false !== true ») | reproduit |
| Essais vus en échec (141 c) | copie de bf76199 : `node --test --test-name-pattern="141 c" tests/touchers-acte2.test.mjs` | 3 sur 3 : « paysage, instant 0 : -3.5 px hors de la case (≥ 16) » ; épingle seule 777/1 000, Wilson [0,7502 ; 0,8017] en paysage ; 731/1 000, [0,7027 ; 0,7576] en portrait | reproduit |
| Essais vus en échec (automate, fumée) | copies de 0099227 et cc2ab73 | automate-ecran-i4c : 6 sur 6 en échec ; fumée de mutations-i4c (outils-diagnostic) : 1 sur 1 en échec | reproduit |
| 141 (c), épingle seule | à ba57d29 : `node --test --test-name-pattern="141 c" tests/touchers-acte2.test.mjs` | paysage 1 000/1 000, Wilson [0,9962 ; 1], 120 loupes ; portrait 1 000/1 000, [0,9962 ; 1], 273 loupes ; l'essai de géométrie passe | reproduit |
| 141 (c), mesure à moi | script jetable (ôté) : mêmes aides, bruit en **disque** (non en carré), graines 101 à 110, alea 9000 + g | paysage 1 000/1 000 (79 loupes), portrait 1 000/1 000 (206 loupes) ; centre de l'épingle à 16,00 px du bord de la case à chaque instant, échelles 7,07 et 3,69 px par case | reproduit |
| J3-93 première passe | `--test-name-pattern="première passe"` | paysage 1 000/1 000 (5 loupes), portrait 1 000/1 000 (32 loupes), chemins manqués 0 | reproduit |
| Automate (141 d) | `node --test tests/automate-ecran-i4c.test.mjs` (dans la suite) | 6 sur 6 | reproduit |
| Feuilles sous U1 (141 d) | suite ; `tests/feuilles-u1-acte2.test.mjs` 7 sur 7, `tests/rivale-acte2.test.mjs` | passent ; voir M1 pour le texte de l'Humeur | reproduit (M1) |
| Relevés des captures | `SORTIE=<bloc-notes> node tools/conteneur.mjs tools/banc/i4c-captures.mjs --page tools/banc/i4-ecran.html --largeur L --hauteur H --attente 3000`, L × H = 1400 × 966, 823 × 707, 369 × 905 | mes trois relevés sont **identiques**, octet pour octet en JSON, à `docs/v2/j3/captures/i4c/releve-{1400,823,369}.json` : 13 feuilles `u1 = 1`, `tient` partout ; 1400 : `--t` 19 px, boutons de 72 px au moins, mots 19 px, première ligne 22 px gras ; 823 et 369 : 14 px, 56 px ; 0 coupe, 0 chevauchement ; pxMin 14 (« 40 S » au bandeau à 1400, l'addition à 823 et 369). Regardées : tribut-369 (six boutons sur deux rangs, la question en tête), troc4-823 (le fantôme « Confirmer » de 48 px au-dessus de la feuille, hors lot), besoins-1400 (« ta part 0,46 / seuil 0,50 » en rouge au-dessus du contact), epingles-1400 et rivale-1400 (l'épingle « Troc · 18 s » à droite du bord du Lichen, l'anneau presque au bord ; l'étiquette déborde sur la case de la rivale, comme le rapport le dit) | reproduit |
| Allocations (C2) | `node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64 tests/aides/allocations-ecran-j2.mjs <v> 7000` | aucun 0,54 ; decisions 0,54 ; pouls 48,54 ; pioche 0,54 octet par redessin, 0 ramassage (le rapport : decisions 1,10) ; sous 96 et 256 | reproduit |
| verifier-ecran, Le dédale | `node tools/verifier-ecran.mjs --graine g --json`, g = 1 à 10 | 10/10 gagnées par gestes, tics 5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 210, 6 620 ; directes 0 ; refus notion 0, autres 0 ; 1 manqué à la graine 7, le même à 66754df (copie de 66754df : gagnée à 5 970, manques 1) ; 68,4 s pour les dix | reproduit |
| J2-38, Scripté | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu <l> --variante scripte --graines 1-10 --sortie <bloc-notes>` | Le détour 10/10 (6 290 partout) ; Premier contact 10/10 (4 020, 3 240, 2 940, 3 060, 3 300, 3 120, 3 240, 2 940, 4 620, 2 940 : moyenne 3 342) ; La lampe 10/10 (moyenne 4 676, 4 410 à 5 020) : les tics de contre-u1d.md l. 76 ; 31,6 s, 28,5 s, 20,9 s | reproduit |
| Sonde de l'auteur | `node tools/sondes/mutations-i4c.mjs <copie de ba57d29>` | 14 prises sur 14, mêmes échecs par mutation que lot-i4c.md § 4 (U1 5 sur 14 … A4 1 sur 6) ; 19,35 s | reproduit |
| npm test | `nice -n 19 npm test -- --test-concurrency=2` dans /tmp/contre-i4c | 2 517 essais, 2 511 passent, 6 échouent : les six de la dette nommée (n° 520, 521, 640, 642, 643, 2322) ; aucun intermittent R2 ; J3-111 passe ; 18 min 3 s murales | conforme |
| CI de la poussée | `gh api …/actions/runs/49591926133/jobs`, puis `…/actions/jobs/152711391651/logs` | Vérification sur ba57d29 : 2 517 essais, 2 511 passent, 6 échouent, les mêmes six | conforme |
| npm run verifier | `nice -n 19 npm run verifier` | code 0, 229 fichiers, syntaxe correcte, 5,0 s | conforme |
| J3-111 | `node tools/verif-j3.mjs --taches` | `ok: true`, aucune violation ; attente « I4c-1 : aucune contre-épreuve inscrite » (levée par la ligne de cette contre-épreuve) | conforme |
| Diff relu | `git diff 66754df..ba57d29` | rien dans `src/logique`, aucune donnée de lieu ; l'automate lit l'épingle sur la carte d'observer(), pas sur la trame ; l'écran lit `vue.proprio` (trame) ; essais refondus avec formes d'avant citées (rivale-acte2, touchers-j2, i4-ecran) ; aucun essai ôté ni affaibli. Un texte neuf faux à l'écran (M1) | voir § 3 |

## 2. Mutations à moi

Script au bloc-notes (`mutations-contre.mjs`) : une mutation à la fois dans une copie de ba57d29, fichier rendu après.

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| X1 signe : l'épingle écartée vers la rivale (`dx += ox / n`) | vue-ecran.js | touchers-acte2, lentilles-acte2, lentilles-j2, automate-ecran-i4c, ui-u1 | prise, 3 sur 51 (141 c géométrie, épingle seule paysage et portrait) |
| X2 ordre : l'attente de l'aperçu suivie seulement aux trames de décision | automates/ecran.js | automate-ecran-i4c | prise, 3 sur 6 |
| X3 oubli d'état : la place gardée sans l'échelle dans sa clé | lentilles.js | les cinq du dessin | **survit**, 0 sur 51 (m1) |
| X4 oubli d'état : l'attente ne compte pas ses trames | automates/ecran.js | automate-ecran-i4c | prise, 1 sur 6 |
| X5 oubli : un fantôme parti ne finit pas l'attente | automates/ecran.js | automate-ecran-i4c | **survit**, 0 sur 6 (m3) |
| X6 ordre : Vu du Troc à T4, l'étape avant l'aperçu | textes/acte2.js | rivale-acte2, feuilles-u1-acte2 | prise, 2 sur 14 |
| X7 oubli d'état : `attente` non remise à null après la fin | automates/ecran.js | automate-ecran-i4c | **survit**, 0 sur 6 (m2) |
| X8 signe : le Front commun posé sous le contact | lentilles.js | feuilles-u1-acte2, lentilles-acte2 | prise, 1 sur 15 |

Les mutations que le cahier et l'en-tête de l'essai nomment (acte troc lu notion traiter, Troc sans attente de l'aperçu,
Accepter au centre de la case) sont A1, A2 et A3 de la sonde de l'auteur : prises.

X3 et X7 ne sont pas équivalentes (sondes jetables au bloc-notes) :
- X3 : même trame, la caméra passe de 96,6 à 193,2 px par case ; code juste : épingle dessinée en (7,083 ; 2,5), là où la
  sélection la cherche ; sous X3 : dessinée en (7,166 ; 2,5), **16 px** à côté de la place que la sélection cherche.
- X7 : un Troc confirmé à l'aperçu, puis un Pacte décidé au pouls suivant ; code juste : `soumis ["troc","pacte"]`,
  0 manqué ; sous X7 : `soumis ["troc"]`, **60 manqués** (toute décision suivante est comptée manquée).

## 3. Défauts

**M1 (majeur). La feuille de la rivale de l'acte II dit « au plus + 5 », faux à l'acte II.** I4c a ajouté à la ligne des
chiffres `· au plus ${signeEntier(HUMEUR_BORNE)}` (src/interface/textes/acte2.js l. 361, `HUMEUR_BORNE = 5` de
textes/acte1.js, la borne du report de campagne de src/jeu/campagne.js l. 103). Dans un lieu, l'Humeur va de −10 à + 10
(`HUMEUR` de src/logique/humeur.js l. 16), le Pacte demande + 5 (`PACTE.seuil`, troc.js l. 68), et Troc et Tribut la
montent de 3 par ronde de 1 800 tics (`plafondHumeur: 3`, rivales/donnees.js l. 53). Reproduction : copie de ba57d29,
`feuilleDe(vueRivale({ humeur: h }), { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: TOUTES })` rend pour h = 8
« 6 cellules · Humeur + 8 · au plus + 5 », et pour h = 10 « … Humeur + 10 · au plus + 5 ». C'est un chiffre qui ne vient
d'aucun champ et qui contredit la règle (J3-88 : « chaque chiffre de la feuille égale le champ dont il vient » ; J3-113),
introduit par ce lot et figé par ses essais (feuilles-u1-acte2 et la refonte de rivale-acte2). Le rapport le range parmi
les textes proposés (décision 44) sans dire que la borne est celle du report et non celle du lieu. Attendu : à l'acte II,
la ligne sans « au plus » (forme d'I4 : « Humeur + 3 »), ou la borne du lieu lue dans la trame ; essai d'abord, avec une
Humeur au-dessus de + 5 ; puis la décision 44 sur le texte.

**m1 (mineur). X3 survit : aucun essai ne change l'échelle sur une même trame.** La place est gardée par trame dans
lentilles.js ; sans l'échelle dans la clé, un zoom pendant la pause laisse l'épingle dessinée à 16 px de sa place de
sélection. Attendu : un essai qui dessine la même vue à deux échelles et compare à `placeEpingleRivale`.

**m2 (mineur). X7 survit : aucun essai ne joue une décision après un Troc.** Attendu : un essai où, après un Troc
confirmé, une décision du pouls suivant est jouée et soumise.

**m3 (mineur). X5 survit : le cas « fantôme parti » de l'attente n'a pas d'essai.** Le rapport dit qu'un fantôme parti
annule et compte la décision manquée ; sous X5, elle n'est manquée qu'après ATTENTE_APERCU trames (presque équivalente :
seule l'heure change). Attendu : un essai qui annule le fantôme pendant l'attente.

**m4 (mineur). « Les épingles passent à la grammaire U1 » (141 d) n'est ni dit fait ni dit non fait.** Les épingles des
rivales gardent leurs tailles fixes (disque de 6 px, anneau de 11 px, étiquette à 18 px au-dessus, ecran-j2.js l. 339 à
343) ; seule leur place (141 c) a changé. Le rapport n'en parle pas au § 2.

**n1 (note).** « 8 sur 15 » au lieu de 8 sur 12 sur les deux fichiers d'essai du commit ff8ba09 (le nombre d'échecs est
le même).

## 4. Au directeur

1. **M1** : texte de l'Humeur de la feuille de la rivale à l'acte II (proposition : la forme d'I4 sans borne, ou la borne
   du lieu, + 10, lue dans la trame).
2. **Lecture de 141 (c)** : l'auteur lit « une largeur de cible » comme 16 px (2 × RAYON_EPINGLE). Le cahier fixe ailleurs
   la plus petite cible à 48 × 48 px (J3-101, seuil : « aucun bouton sous 48 × 48 px ») : à lire 48 px, `ECART_PROPOSITION` change
   seul ; la mesure de 1 000/1 000 tient déjà à 16 px.
3. **118 (c)** n'est pas fait (plan au § 6.6 de lot-i4c.md) ; le [Confirmer] du fantôme (48 px, texte seul) reste hors
   d'U1 pour Troc, Tribut, Pacte et Fusion, qui n'ont aucun bouton d'U1 sous le fantôme.
4. ATTENTE_APERCU (10 trames) n'est pas mesuré ; verifier-ecran et arene-ecran ne passent pas `lancerFantome` (lot-i4c.md
   § 6.4) : constaté au code, non mesuré ici.

## 5. Verdict

Chaque critère porté comme atteint est reproduit (141 c à 1 000/1 000 aux deux écrans, et à ma mesure en disque ; les
feuilles et le Front commun sous U1, relevés identiques ; l'automate ; la sonde 14 sur 14 ; les gardes J2-38,
verifier-ecran et npm test). Mais M1, un chiffre faux à l'écran introduit par le lot et figé par ses essais, reste :
**renvoyé**. Corriger M1 (essai d'abord), puis m1 à m3 par trois essais.
