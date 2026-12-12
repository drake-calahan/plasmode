# Contre-épreuve de la tâche I1b du J3 (I1-2, décision 82 c, d, f, h et k)

Agent des contre-épreuves, qui n'a écrit aucun commit d'I1b. Copie propre : `git worktree add --detach /tmp/contre-i1b
22bdb6f` ; copies jetables à part : `/tmp/contre-i1b-ordre` (promenée de commit en commit pour les essais d'abord),
`/tmp/contre-i1b-mut` à 22bdb6f (mutations, planches), `/tmp/contre-i1b-4ba` à 4ba0478 (sonde du cran) ; une mutation à
la fois, fichier rendu à son texte commis après chacune (`git status` vide relu), toutes retirées à la fin. Toutes les
durées sont **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds) et ne font pas verdict. Pièces
lues : § 0.13 du cahier du J3 (décisions 80 à 83), § 3.1 (disposition de la trame), décision 93 du cahier du J2 ;
lot-i1.md § 8 ; dette.md § 2 et § 3 ; taches.md ; le diff e740a54..22bdb6f ligne à ligne (41 fichiers, 1 079 ajouts,
142 retraits). Mes scripts (`ordre.sh`, `mut.mjs`, `x3.mjs`) sont au scratchpad de la session, dossier `ci1b` ; leur rôle
est dit en annexe.

**Verdict : tenu.** Chaque critère porté par I1b est reproduit avec les commandes du rapport et les miennes : la suite
(1 718 essais, seuls les six de la dette échouent), le vérificateur, le registre ; les 16 commits d'essai vus en échec
sur eux-mêmes et verts au commit de code qui les suit (mêmes comptes que les messages : 15 sur 78, 6 sur 31, 2 sur 14…) ;
82 (c) à la sonde (prévu 2,000 et N* 104,72 dès le tic 60) ; 82 (h) à la sonde (0 px², aucun chevauchement) ; la sonde
du cran égale à l'octet à `ccorr/sonde-cran-moi.txt` ; les 2 735 s et les 861 s recomptés dans les journaux par `gh api` ;
les planches refaites égales aux assets ; les 11 mutations de l'auteur prises. Aucun défaut bloquant ni majeur.
**Trois mineurs (m1 à m3) et une remarque (n1)** : une de mes mutations (oubli d'état : la clé du cache des boutons sans
N*) survit à 79 essais ; le § 3.1 du cahier garde les décalages des champs 39 à 45 d'avant 82 (d), sans errata ni mot
au directeur ; le point « part privée de J2-33 » du rapport est déjà daté au § 2 de dette.md.

## 1. Suite, vérificateur, registres, branche

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Branche | `git ls-remote origin j3` | 22bdb6f, tête locale de /home/user/plasmode-j3 | tenu |
| Suite complète | `time nice -n 19 npm test` (copie propre à 22bdb6f) | 1 718 essais, 1 712 passent, 6 échouent, 0 annulé, 0 sauté, 0 todo ; les six de la dette exactement : 350, 351 (coupe de tronc contournée, vraie boucle), 453 (exploration clairsemée), 455, 456 (famines du tiers lointain), 1626 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2 ; 12 min 21 s réel, 35 min 22 s processeur | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 193 fichiers, syntaxe correcte » ; code 0 | tenu |
| Registre | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et I1-2 (« aucune contre-épreuve inscrite », celle-ci) ; excusées 09a7fe2 et 7ece9fa | tenu |
| Frontière | `node --test tests/frontiere.test.mjs` ; `tests/outils-diagnostic` | 14 sur 14 ; 21 sur 21 (fumée de sonde-cran-d91b comprise) | tenu |

## 2. Essais d'abord (historique)

`git show --stat` de chaque commit d'e740a54..22bdb6f : chaque commit d'essai ne touche que `tests/` ; chaque commit de
code ne touche aucun essai ; b6112da (errata), a4fdf4c (mutations) et 22bdb6f (registres) ne touchent ni l'un ni
l'autre. Rejoué par `ordre.sh` : les fichiers d'essai du commit d'essai, joués à ce commit (le code d'avant et les essais
neufs), puis au commit de code qui suit.

| Essai → code | Au commit d'essai | Au commit de code |
|---|---|---|
| b672236 → dd7a653 (82 c) | 1 échec sur 8 (« décision 82 (c) … ») | 8 sur 8 |
| 1e66926 → 7ba8112 (82 d) | 15 sur 78 | 78 sur 78 |
| 49afb40 → 7ba8112 (82 d, tailles) | 6 sur 31 | 31 sur 31 |
| 5ae4f20 → 5b4f797 (82 f) | 1 sur 9 | 9 sur 9 |
| e0239a7 → eccc8b3 (82 h) | 1 sur 9 | 9 sur 9 |
| 0a0dc66 → a06eb5d (aide des gestes) | 1 sur 13 | 13 sur 13 |
| 9cdc4ac → 3cb30c8 (centrage) | 1 sur 14 | 14 sur 14 |
| b3f1b91 → c571836 (opaque) | 1 sur 15 | 15 sur 15 |
| 9919683 → 7f779d8 (planches lues) | 1 sur 4 | 4 sur 4 |
| 28e71e4 → bfd6bb1 (croix B) | 1 sur 5 | 5 sur 5 |
| 66d7c67 → afc3617 (vignettes) | 2 sur 14 | 14 sur 14 |
| 0347446 → 80e40fb (« 80 S », « % ») | 1 sur 16 | 16 sur 16 |
| 4ea2e91 → 80e40fb (hud-j2 8 et 9) | 2 sur 14 | 14 sur 14 |
| 78e7806 → 33919ab (page.js) | 1 sur 15 | 15 sur 15 |
| c8ca5db → 9bfba76 (fumée de la sonde) | 1 sur 21 | 21 sur 21 |
| c6b1ced → 9bfba76 (fumée refondue) | 1 sur 21 | 21 sur 21 |

## 3. Lecture du diff

- **Logique** (retenue.js, trame-format.js). `apercuLigne` est extraite de `calculerApercusRetenue` sans changer son
  calcul, et appelée par `reglerRetenue` après la pose du cran (82 c, règle nommée par la décision). `ecrireRetenueTrame`
  écrit RE_EQ_k par la formule d'`equilibreColonie`, avec c = min(demande du dernier pouls, plafond du cran), comme
  `apercuRetenue` (Piller : plafond infini, c = la demande) ; aucune allocation neuve. L'écart « écrites en ligne et non
  par l'appel » est déclaré (lot-i1.md § 8.3, 1) et gardé par trame-j3 (RE_EQ_k comparé à `apercuRetenue(…, k).equilibre`
  à chaque ligne de colonie et au troisième seuil de J3-06).
- **Écran** (vue-ecran, hud, controle, ecran-j2, textes). Tout est lu dans la trame : `equilibreCran` lit RE_EQ_0 + cran,
  [Appel] lit le centre du champ 7 ; aucun import de `src/logique/` (frontière verte). La clé du cache des décisions
  reçoit `apercuEquilibre` et le texte d'[Appel] (bonne forme ; voir m1 pour sa garde).
- **Règles neuves** : aucune hors de 82. Deux Choix sont déclarés au directeur (aide ouverte depuis la carte de titre ;
  vignettes en B) ; le texte raccourci « ≤ 2 P par pouls » est déclaré (écart 2).
- **Données des lieux** : aucun fichier de lieu touché. Les seuls fichiers de données sont quatre planches PNG (1-2-B,
  1-3-B, 2-2-B, 2-3-B), refaites par l'outil sans la croix des intentions.
- **Essais refondus** : chaque refonte cite sa forme d'avant (tailles, feuilles-acte2 aperçu et hauteur, hud-j2 8, 9 et
  11, fumée de la sonde). La hauteur de la feuille refondue compte la grille et la ligne de N* et garde ses bornes (200 px
  paysage, 344 px portrait). Aucun essai sauté, affaibli, renommé ni retiré : le titre de l'essai J3-19 (1) dit encore
  « 76·N + 14 580 » alors qu'il vérifie 14 964 (n1), conséquence de la règle qui interdit de renommer.
- **Relevés** : rien de recopié sans source ; chaque chiffre du rapport que j'ai rejoué est retrouvé (§ 4).

## 4. Critères et mesures rejoués

| Critère / mesure | Commande | Constat | Verdict |
|---|---|---|---|
| 82 (c) aperçu au tic de la commande | `nice -n 19 node tools/sondes/retenue-suivi.mjs` | « avant tic 59 : cran 2 plafond -1 prévu 5.548 N* -1.00 épuisement 61 » ; « apres tic 60 : cran 0 plafond 2 prévu 2.000 N* 104.72 épuisement -1 » ; 3,1 s | tenu |
| Retenue bout à bout | `nice -n 19 node tools/sondes/retenue-bout.mjs` | 9 cas, relus au tic 61, « bout à bout : tenu » ; 3,1 s | tenu |
| 82 (d) RE_EQ_k = apercuRetenue | essais trame-j3 (§ 2) ; mutations B82d, X1 | égalité vérifiée ligne à ligne ; un écart de formule fait échouer trame-j3 | tenu |
| 82 (f) [Appel] | essai 5ae4f20 ; mutations B82f, X5, X6 | 2 touchers ; centre du gisement ; question sans jeton libre ; montré sans la notion retenue | tenu |
| 82 (h) bandeau K = 2 portrait | `node tools/sondes/bandeau-places.mjs` | K = 2, 369 × 905 : puce {90, 40, 48 × 40}, icônes {0, 80, 64 × 40}, aucun chevauchement, 0 px² ; K = 3 portrait inchangé (399 px²) ; paysage inchangé | tenu |
| 82 (k) dette.md § 3 | lecture de dette.md, essais du § 2, mutations K1 à K7 | les 8 lignes cochées avec leurs commits, chacun retrouvé dans l'historique | tenu |
| Planches refaites | `nice -n 19 node tools/pioche-cartes.mjs planches` (copie à 22bdb6f) | `git status` vide après : égales à l'octet aux assets ; 13 s | tenu |
| Sonde du cran gardée | `nice -n 19 node tools/sondes/sonde-cran-d91b.mjs /tmp/contre-i1b-4ba --json` (copie à 4ba0478) | `diff` vide avec `ccorr/sonde-cran-moi.txt` : 20 lignes, 7 gagnées, 206 estimations utiles ; 40 s ; code 0 | tenu |
| Source des 2 735 s (errata b6112da) | `gh api repos/drake-calahan/plasmode/actions/runs/48710017245/jobs` ; `gh api …/actions/jobs/<id>/logs` pour les 12 jobs « essai » | somme des `temps` des 12 lignes « @@ resume.txt » : 2 735 s (0,76 heure-cœur) ; somme des `completed_at − started_at` des 12 jobs : 861 s | tenu |
| Registres | lecture de taches.md, budget.md, lot-i1.md § 8 | ligne I1-2 ; e740a54 reporté à la ligne de C1-8 ; budget 0 run, total 33,58 inchangé | tenu |

## 5. Mutations

Le cahier n'en nomme aucune pour 82 (c, d, f, h, k). Celles de l'auteur, rejouées par l'outil versé
(`nice -n 19 node tools/sondes/mutations-i1.mjs /tmp/contre-i1b-mut --seules=B82c,…,K7`, 2 min 21 s) : **11 sur 11
prises** — B82c 1 sur 8, B82d 1 sur 8, B82f 1 sur 9, B82h 1 sur 9, K1 1 sur 16, K2 1 sur 16, K3 1 sur 16, K4 1 sur 5,
K5 1 sur 15, K6 2 sur 30, K7 2 sur 14.

Les miennes (`mut.mjs`, une à la fois ; essais de la logique : trame-j3, retenue, retenue-apercu, 23 essais ; de l'écran :
feuilles-acte2, lecteur-trame-acte2, ecran-j2, hud-acte2, hud-j2, controle-j2, gestes-acte2, 79 essais) :

| Mutation | Genre | Résultat |
|---|---|---|
| X1 `dk = 1 + (4c)/(rK)` dans RE_EQ_k | signe | prise, 2 sur 23 (J3-19 (2), J3-06 troisième seuil) |
| X2 `apercuLigne` posée avant `org.retenue[numero] = cran` (l'appel d'après ôté) | ordre | prise, 1 sur 23 (« décision 82 (c) ») ; une première forme qui laissait aussi l'appel d'après était équivalente au code (0 sur 23) et ne compte pas |
| X3 la clé du cache des décisions sans `apercuEquilibre` | oubli d'état | **survit**, 0 sur 79 (m1) |
| X4 `equilibreCran` lit RE_EQ_0 + 2 − cran | ordre | prise, 2 sur 79 |
| X5 [Appel] en (y, x) | signe / axe | prise, 1 sur 79 |
| X6 la section Décision cachée quand seul [Appel] y est | oubli | prise, 1 sur 79 |
| X7 `iconesSousMenace` à K ≥ 2 au lieu de K = 2 | borne | prise, 2 sur 79 (J3-86, 82 h) |

## 6. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur) — la ligne N* d'un bouton n'a pas de garde contre un cache figé.** Mutation X3 : ôter
  `poser(cleDecisions, D[k].apercuEquilibre)` de ecran-j2.js ne fait échouer aucun des 79 essais de l'écran. Le code livré
  est juste : `x3.mjs` montre deux images de la même feuille où seul N* du cran 0 change (105 puis 99) ; au code livré la
  page montre « équilibre 99 P », sous la mutation elle garde « équilibre 105 P ». Or N* change à chaque fin de pouls
  (la demande du dernier pouls) sans que le nom, le plafond ni le cran tenu changent : c'est le cas courant en jeu.
  Attendu : un essai (feuilles-acte2 ou ecran-j2) qui pose deux images différant par N* seul et relit la seconde ligne
  d'aperçu.
- **m2 (mineur) — le § 3.1 du cahier n'est plus la disposition livrée.** 82 (d) porte le champ 38 de 768 à 1 152
  octets ; la table du § 3.1 garde le champ 38 en « 32 × 6 », le champ 39 à « 76·N + 14 580 » et la fin de trame de
  l'acte II à « 78·N + 17 028 ». Le code et docs/v2/trame.md disent 76·N + 14 964 ; les décalages des champs 39 à 45 et
  la fin passent donc à +384 (champ 39 à 76·N + 14 964, … fin à 78·N + 17 412). Le rapport d'I1b ne le signale pas.
  Attendu : une ligne au directeur (errata du § 3.1) avant les lots qui écrivent le champ 39 (L1 et suivants).
- **m3 (mineur) — point 3 du § 8.6 de lot-i1.md.** Il dit la « part privée de J2-33 » absente de dette.md et demande
  de la dater ou de la fermer. Elle est déjà datée au § 2 de dette.md (ligne « J2-33 : la part “privé” n'existe qu'à la
  nuit 1 … », 92 (a) ; 93 (c), lot P0-2, échéance « avant L3 »). Seule sa place (§ 2 et non § 3) est en cause ;
  aucune décision n'est à demander. Attendu : le point corrigé en ce sens.
- **n1 (remarque)** — le titre de l'essai « J3-19 (1) : … fin des champs de la partie 1 à 76·N + 14 580 » vérifie
  désormais 14 964. La règle interdit de renommer ; le commentaire au-dessus cite la refonte. À trancher par le
  directeur si un titre devenu faux peut être mis à jour.

## 7. Au directeur

Les points 1, 2, 4 et 5 du § 8.6 de lot-i1.md restent tels quels (vraie page ; deux Choix ; K = 3 à I6 ; RE_EQ_k en
ligne). S'y ajoutent m2 (errata du § 3.1) et la correction de m3. m1 peut se garder par un essai à la tâche suivante
qui touche l'écran (I2) ou par une correction d'I1b.

## Annexe : mes scripts (scratchpad de la session, dossier `ci1b`)

- `ordre.sh` : pour chaque commit d'essai, ses fichiers d'essai joués à ce commit puis au commit de code (§ 2) ;
  sortie `ordre.txt`.
- `mut.mjs` : mutations X1 à X7, une à la fois, fichier rendu après (§ 5) ; X2 rejouée à part dans sa forme corrigée.
- `x3.mjs` : deux images d'une feuille de gisement qui ne diffèrent que par N* ; relit les lignes « équilibre » (m1).
- Sorties : `npmtest.txt` (suite), `sonde-cran.json`, `jobs.json` et `logs/` (journaux des 12 jobs de d92).
