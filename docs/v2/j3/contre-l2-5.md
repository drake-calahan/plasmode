# Contre-épreuve du lot L2-5 du J3 (les restes de l'écran du Dédale ; décisions 118, 119 et 120, § 0.23)

**Tâche éprouvée.** Lot L2-5 (cahier du J3, § 0.23, décision 121.1 : 118 a, b, f, g, h ; 119 b, c, e, g, i, j ; 120 b,
h ; « 118 b est son cœur. Si ce lot ne tient pas, la suite s'arrête »). Rapport de l'auteur : `docs/v2/j3/lot-l2-5.md`.
Commits, dans l'ordre (`git log --oneline ea9583a..7575e76`) : f68eda0, c93b5ba, af50c22, e59a402, 413c946, d22db0c,
1c899db, 36e7e03, d16ab4c, 24a343c, d835ec0, 338fb5e, dd0807a, a54fd2d, 02c10f0, 7e106a8, 60d2ceb, 1d58f59, 7575e76.
Les dix-neuf titres commencent par « v2 : ». Les deux dernières lignes non vides de chaque message ont la même empreinte
md5 (cf2c2497) que les deux lignes demandées, 19 sur 19. `git diff ea9583a 7575e76` ne contient aucun autre identifiant de
modèle (0 ligne). Le diff ne touche ni `src/logique/` ni `src/logique/lieux/*.json` : aucune règle ni donnée de lieu
ne change.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de ce lot.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-l25, à 7575e76 : la copie propre (suite complète, vérificateur, `verifier-ecran`, sondes rejouées,
  captures, registres) ;
- /tmp/contre-l25-avant : c93b5ba, puis 02c10f0 et 7e106a8 (ordre essai/code) ;
- /tmp/contre-l25-mut, à 7575e76 : la copie jetable des mutations (celles de l'auteur et les miennes ; `git status
  --short` vide après chaque passe).

Mes scripts et sorties restent au bloc-notes de la session. Toute durée est prise au conteneur, **sous charge** (4 cœurs
partagés, `nice -n 19`, au plus deux processus lourds à la fois ; `uptime` a donné jusqu'à 7,51 pendant `npm test`).
Aucun verdict de temps.

**Verdict : renvoyé.** Tout ce que l'auteur porte comme atteint est reproduit à l'identique par ses commandes et par les
miennes. Mais le cœur du lot, 118 (b), n'est pas tenu : 9 sur 10 par gestes sur les graines 1 à 10 (graine 9 perdue), et
la décision 118 (b) ne prévoit l'arrêt que si la cause est une règle. Ce n'en est pas une. Mes mesures précisent la cause :
une impasse de la politique du Scripté, partagée par la politique écran, que le bruit des gestes déclenche (§ 3). C'est
le défaut bloquant D1. Le diagnostic remis au directeur ne la nomme pas (D2, majeur). Le registre J3-111 ne passe plus
(`tools/verif-j3.mjs --taches` : `"ok": false`), ce que le rapport ne dit pas (D3, majeur). Quatre mineurs sont notés
(§ 6).

## 1. Ordre essai puis code

| Commit | Fichiers (`git show --stat`) | Résultat (rejoué) |
|---|---|---|
| f68eda0 | `tools/sondes/divergence-l25.mjs` seul | sonde commise **avant** sa fumée (c93b5ba) ; écart déclaré par l'auteur (§ 5 de son rapport) |
| c93b5ba (essais seuls) | 8 fichiers de `tests/` seuls | à c93b5ba (code d'ea9583a), `nice -n 19 node --test` sur juger-mutation, carnet-acte2, page-acte2 et verifier-ecran : `# tests 29`, `# pass 18`, `# fail 11`. Les onze : carnet-acte2 (4), (7), (9) ; juger-mutation (1) à (4) ; page-acte2 (5 b) ; verifier-ecran 118 a, les trois. C'est la liste du § 1.3 du rapport |
| af50c22, e59a402, 413c946, d22db0c, 1c899db | le juge commun et les 20 sondes ; l'essai 118 a rendu plus strict (il relit tous les littéraux `{ type: '…'` du Scripté, forme d'avant citée), puis le code de 118 a ; l'en-tête de verifier-recalages ; carnet.js et le motif M11 de mutations-i5d | aucun essai affaibli : e59a402 élargit la relecture (`sortie.push({ type:` → `{ type: '`), avant le code |
| 36e7e03 → d16ab4c, 24a343c | fumée seule, puis aides et sonde | la fumée précède sa sonde |
| d835ec0, 338fb5e | code de 119 c et 119 e | leurs essais sont dans c93b5ba |
| dd0807a → a54fd2d | fumée seule, puis sonde | idem |
| 02c10f0 (essai seul) | `tests/carnet-acte2.test.mjs` seul | à 02c10f0 : carnet-acte2 (9), 0 sur 1, « le bouton du carnet caché sous la carte de fin » ; à 7e106a8 : 1 sur 1 |
| 60d2ceb, 1d58f59, 7575e76 | banc et captures ; notes de correction ; rapport et registres | — |

Les essais qui gardent un code déjà juste (120 b, J3-89 au Dédale, J3-90 non nul) passent dès c93b5ba, comme le dit
l'auteur. Je les ai vus mordre sous mutation (§ 4 : N1, K5, K6). L'ordre est tenu, à l'écart déclaré de f68eda0 près.

## 2. Suite complète, vérificateurs, sondes

- `nice -n 19 npm test` à 7575e76 : `# tests 2192`, `# pass 2186`, `# fail 6`, 1 306 s sous charge. Les six : not ok
  445 (coupe de tronc contournée), 446 (vraie boucle), 563 (exploration clairsemée), 565 et 566 (famine du tiers lointain),
  2060 (trésor à deux nutriments, base prise à 05807ab). Ce sont exactement les six de la dette ; aucun intermittent R2.
- `nice -n 19 npm run verifier` : code 0, « vérification : 223 fichiers, syntaxe correcte », 7,9 s.
- `nice -n 19 npm run verifier-ecran` : code 0, « dedale (graine 1…) : gagnée au tic 5760 ; soumises
  {"appeler":12,"regler":1,"deplacerCoeur":16,"remplacer":1,"pioche":1} », « ouvertes et non portées par le Scripté de
  leur lieu (jugées en Z1) : retenue, vouer, fermer, ouvrir, troc, accepter, tribut, pacte, fusionner, ambition », « tous
  les seuils tiennent », 8,7 s.
- Les 21 sondes `tools/sondes/mutations-*.mjs . --verifier` (les vingt et mutations-l25) : code 0 chacune.
- `nice -n 19 node tools/sondes/aides-dedale-l25.mjs --graines 1-10` : 10 parties gagnées ; un site mûr du joueur dans 10
  sur 10, premier aux tics 2459, 3779, 2519, 3659, 2399, 2579, 3539, 2639, 3779, 2519 ; cartes : citerne seule (36) ;
  conseil `dedale.siteMur` dans 10 sur 10 ; vouer 0, soin 0 ; 60 s. Identique au § 3.3 du rapport.
- `nice -n 19 node tools/verif-j3.mjs --taches` : à ea9583a, `"ok": true`, 0 violation ; **à 7575e76, `"ok": false`**,
  une violation, `{ "regle": "essais avant le code", "tache": "L2-5", "commit": "f68eda0", "detail": "le code précède ses
  essais (aucun commit d'essais seul avant lui)" }`. Avec ma ligne au registre, la même violation reste, et l'attente
  « L2-5 : contre-épreuve non tenu ». `nice -n 19 node --test tests/verif-j3.test.mjs` : 22 sur 22 (aucun essai n'exige
  `ok: true` sur le dépôt ; les deux qui lisent `--taches` ne regardent que 09a7fe2 et 7ece9fa).
- Le juge commun sur de vraies sorties de Node 22 (mon script, fichiers jetables) : un fichier en erreur de syntaxe →
  `invalide`, non pris ; un essai nommé en échec → pris ; les deux ensemble → invalide ; `--test-name-pattern` sur un
  fichier qui ne se charge pas → invalide. Les sorties synthétiques de juger-mutation (1) sont fidèles.

## 3. 118 (b) : Le dédale par gestes

### 3.1 Ce que l'auteur mesure, rejoué

| Mesure | Valeur (rejouée) | Commande |
|---|---|---|
| Graines 1 à 10 par gestes, à 7575e76 | **9 sur 10** ; tics [5760, 5920, 6320, 5910, 6170, 6180, 5970, 6090, —, 6620] ; refus « notion fermée » 0, directes 0, écarts d'ombre 0 ; ticsScripte [5770, 6130, 6150, 5760, 6440, 6230, 6240, 5900, 7100, 6230] ; 110 s | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` |
| Graine 9 par gestes, le détail | perdue (finDatee, avancement 0,384) ; appeler 54, deplacerCoeur 59, rendre 2, regler 1, pas de pioche ; **pasCoeur 74** (de 141 à 152 dans les graines gagnées) ; 0 manque | idem, ligne de la graine 9 |
| Graines 11 à 20 par gestes, **à la tête** (l'auteur ne les avait mesurées qu'à ea9583a) | 10 sur 10 ; tics [6380, 6640, 6220, 6130, 6140, 6220, 5990, 5970, 5760, 5450] ; 0 refus, 0 directe, 0 écart ; 100 s | `… --graines 11-20 --json` |
| Graine 9, bruit 12, graine du bruit 9 | première divergence au tic 1, rang 0 : appeler (69, 76) contre (70, 75) ; gestes perdus, 116 commandes, 0 manque ; Scripté gagné au tic 7100, 47 commandes ; 16 s | `nice -n 19 node tools/sondes/divergence-l25.mjs --graines 9-9 --json` |
| Graines 9 et 6 sans bruit | journaux identiques (premierEcart null) ; 9 : les deux gagnent au tic 7100, 47 commandes ; 6 : au tic 6230, 32 commandes | `… --graines 9-9 --bruit 0 --sans-empreinte --json` (et 6-6) |
| Graine 9, graines du bruit 101 à 110 | 9 sur 10 ; tics 5970, 6650, 5740, 5880, —, 5760, 6970, 5780, 5750, 5840 ; perdue à 105 (3 manques : appeler, remplacer, rendre) | `… --graines 9-9 --bruit-graine <b> --sans-empreinte --json`, b de 101 à 110 |

Tout est reproduit au chiffre près. Je n'ai pas refait la comparaison d'empreinte tic par tic sans bruit (357 s chez
l'auteur) ; l'égalité des deux journaux sous une simulation déterministe me suffit pour « aucune divergence ».

### 3.2 Ce que j'ajoute

Mes scripts (bloc-notes) jouent la partie par gestes comme `partieEcranActe2` et `divergence-l25`, même caméra, même
contrôle, même automate.

1. **La traduction est exacte hors du chemin du Scripté.** L'ombre d'`dedale-ecran-l24` ne compare les décisions que sur
   la partie du Scripté. Mon « ombre inverse » fait l'inverse : sur la partie **par gestes**, à chaque décision de la
   politique écran, `politiqueDedale` (sur la vue brute et `distancesCorps`, avec sa propre mémoire) décide aussi. Graines
   1 à 10 au bruit 12 : **0 écart** sur 28, 25, 35, 27, 22, 28, 33, 33, **74** et 38 décisions. Contrôle : en faussant les
   distances (+7 sur chaque cellule du corps), la même mesure voit 2 écarts sur la graine 1. Ni geste, ni lecture
   d'`observer()`, ni aimant ne trahit la décision, même dans la partie perdue.
2. **La divergence du tic 1 n'est pas la cause de la perte.** `divergence-l25 --graines 1-1` et `--graines 6-6` (bruit
   12) : première divergence au tic 1 aussi, rang 0, appeler (70, 77) et (71, 74) contre (70, 75), et ces deux parties
   sont gagnées (5760 et 6180). Le premier Appel d'étendue est décalé dans toutes les parties ; c'est le fait ordinaire
   d'un toucher bruité de ± 12 px sur une maille de quelques pixels.
3. **Ce qui perd la graine 9.** Je soumets la commande décidée, sans bruit, à partir du tic T (avant T, celle des gestes) :
   T = 2 (seuls les deux Appels du tic 1 sont bruités) : **gagnée** ; T = 1 800, 3 000 ou 4 500 : **perdue**. Le bruit des
   Appels entre les tics 2 et 1 800 (un Appel de plus au tic 60 et au tic 1 680, (36, 47) contre (37, 46) au tic 780…) met
   la partie sur une trajectoire que le Scripté lui-même, joué exactement ensuite, ne sauve pas.
4. **Comment elle perd : une impasse de la politique.** Partie par gestes, graine 9 : les pas du cœur par cause sont
   commande 74, **faim 25**, refuge 1 (le Scripté de la même graine : commande 148, faim 8). Du tic 4 740 au tic 7 199, la
   politique soumet toutes les 60 tics un Appel près de G3 ((89 à 92, 47 à 50)) et un Déplacer le cœur vers (33 à 36,
   53 à 61) ; entre deux, la faim ramène le cœur d'un pas (4 799, 4 919, 5 099, 5 279…). Le cœur oscille ainsi 2 460 tics
   (41 cycles) sans avancer, et la partie finit datée à 0,384. Ce n'est ni un tic de retard ni une marge de 100 tics : la
   partie est bloquée. La perte du tirage 105 est d'une autre nature (150 pas commandés, faim 8, fin datée avec 3 manques) :
   celle-là est bien une partie juste trop lente.

Lecture. La cause n'est ni une traduction (point 1) ni une règle (aucune règle du lieu n'est en cause : la même règle de
faim laisse le Scripté gagner la graine quand ses Appels tombent juste). C'est la politique du Scripté du Dédale, partagée
par la politique écran, qui entre dans un va-et-vient entre Déplacer le cœur et la migration de faim quand ses Appels
tombent une case à côté. 118 (b) dit « il corrige, essai d'abord » et ne prévoit l'arrêt que pour une règle ; l'auteur
s'est arrêté au diagnostic sans voir cette impasse.

## 4. Mutations

Copie jetable /tmp/contre-l25-mut à 7575e76, une mutation à la fois, juge commun du dépôt.

**Celles de l'auteur.** `nice -n 19 node tools/sondes/mutations-l25.mjs /tmp/contre-l25-mut` : **13 sur 13 prises**,
code 0, 19 s (N1 à N13, chacune par l'essai nommé au § 2 du rapport ; N12 par 2 essais sur 3). `node
tools/sondes/mutations-i2b.mjs /tmp/contre-l25-mut --seules=C2` : C2 prise, 2 échecs sur 17 (gestes-acte2, J3-91
« hors du corps » et « 96 g »), code 0. `node tools/sondes/mutations-i5d.mjs /tmp/contre-l25-mut` : M1 à M12, 12 sur 12
prises, code 0. Les mutations que le cahier nomme sont couvertes : 120 (b), M4 de contre-i3b (N1) ; 119 (e), les deux
lectures de `sauverLieu` (N9, N10, et M12 de mutations-i5d).

**Les miennes** (script du bloc-notes, même juge) :

| Id | Mutation | Résultat |
|---|---|---|
| X1 (signe) | `refusSauver` : `!sauvegardeLieu(rang)` → `sauvegardeLieu(rang)` | prise : page-acte2 (5 b) |
| X2 (ordre) | `ouvrirPage` : `montree = 'page'` posé avant `cacher()` | prise : carnet-acte2 (9) |
| X3 (oubli d'état) | `ouvrirPage` sans `etatCarnet.lue = true` | prise : carnet-acte2 (9) |
| X4 (oubli d'état) | `carnetImage` sans la remise à zéro de `lue` (page redevenue null, ou autre rang) | **survit** : 0 sur 1 (m1) |
| K1 (en-tête de 118 a) | la règle de Z1 appliquée avant Z1 (`const z1 = true \|\| …`) | prise : verifier-ecran 118 a, 2 sur 3 |
| K2 (en-tête de 118 a) | `couper` ôté de `COMMANDES_DEDALE` | prise : verifier-ecran 118 a, 1 sur 3 |
| K3 (en-tête de 120 h) | la sortie coupée jugée valide (`tests < 0 \|\| echecs < 0` ôté) | prise : juger-mutation (1) |
| K4 (en-tête de 120 h) | `compileApres` qui rend toujours vrai | prise : juger-mutation (2) |
| K5 (118 h) | `observer()` rend `flocons: null` (le champ 7 lu par le Scripté) | prise : donnees-lus « J3-90, Le dédale » ; la forme d'avant (`!== undefined`) l'aurait laissée passer |
| K6 (118 f) | `observer()` : le trésor du cœur + 1 | prise : observer-acte2 « J3-89 (Le dédale, décision 118 f) » |

Une mutation de plus, sur le juge lui-même (m2) : remplacement qui ne compile pas dans `tools/sondes/juger-mutation.mjs`
(`} else`), jugé par juger-mutation (1) : le juge dit **« prise »** (l'essai importe le module dans son corps, par
`import()`, et échoue par son nom), alors que `compileApres` sur le même texte rend `SyntaxError: Unexpected token
'else'`. La même mutation dans `src/jeu/page.js` (importé en tête de page-acte2) est bien dite « MUTATION INVALIDE ».

## 5. Captures (119 i), au conteneur

`CAPTURES_PREFIXE=contre node tools/conteneur.mjs tools/banc/dedale-l25.mjs --largeur 823 --hauteur 707 --attente 3000
--requete "mute&touch&banc&campagne=1&lieu=dedale&graine=2&automate=scripte&vitesse=0&dpr=0.5"` : code 0, 130 s,
8 captures, `erreurs: []`, aide `{"hauteur":866,"fenetre":707}`, page neuve au tic 5220, fin au tic 5820, bouton caché
sous chaque carte pleine (« montre » faux aux captures 1, 2, 2b, 5, 6, 7), montré sans marque au tic 40 et marqué
« page neuve » au tic 5220. `contre-6-fin.png` et `contre-7-fin-page.png` ont la même empreinte md5 que les captures de
l'auteur ; les six autres diffèrent par l'animation du rendu. J'ai regardé les huit captures de l'auteur : elles montrent
ce que dit le § 4 de son rapport. La carte de fin et la page rouverte laissent lire la pioche derrière elles (titres et
textes des cartes mêlés aux lignes de la carte) ; l'auteur le signale au directeur, pour B1. Mes captures ne sont pas
versées.

## 6. Défauts

- **D1 (bloquant) — 118 (b) n'est pas tenu.** 9 sur 10 par gestes sur les graines 1 à 10 (graine 9 perdue), le seuil est
  10 sur 10. La décision ne prévoit l'arrêt que si la cause est une règle ; la cause mesurée (§ 3.2) est une impasse de la
  politique du Scripté (va-et-vient entre Déplacer le cœur et la faim, 2 460 tics), que les gestes bruités déclenchent.
  Attendu : soit la correction de cette impasse dans `politique-dedale.js` (essai d'abord : la partie par gestes de la
  graine 9, ou une scène qui reproduit le va-et-vient), puis 10 sur 10 sur 1 à 10, au moins 9 sur 10 sur 11 à 20, le
  Scripté toujours 10 sur 10 et l'ombre sans écart ; soit une décision du directeur qui tranche (le Scripté est un livrable
  de L2, mesuré par J3-64 à J3-70 : le changer peut demander son accord).
- **D2 (majeur) — le diagnostic remis au directeur est incomplet.** Le rapport (§ 3.1, § 7.1) donne la divergence du
  tic 1 comme cause et parle d'une graine perdue « faute de marge ». Or la même divergence existe dans les graines 1 et 6,
  gagnées ; le bruit du seul tic 1 ne perd pas la graine 9 (T = 2 : gagnée) ; et la partie perdue n'est pas lente mais
  bloquée (pasCoeur 74, faim 25, 41 cycles identiques). Les propositions (a) à (c) reposent sur ce diagnostic ; aucune ne
  vise l'impasse. Attendu : le rapport corrigé, avec la mesure du va-et-vient.
- **D3 (majeur) — J3-111 ne passe plus, et le rapport ne le dit pas.** `tools/verif-j3.mjs --taches` rendait `"ok":
  true` à ea9583a ; il rend `"ok": false` à 7575e76 (violation « essais avant le code », f68eda0). Le rapport déclare
  l'ordre inversé de la sonde (son § 5) mais porte « registres et push » atteint sur `verif-j3.test.mjs` 22 sur 22, qui
  ne lit pas `ok`. Le commit est sur `j3` et ne se réécrit pas (aucun push forcé) : la violation est permanente, comme
  09a7fe2, que seule la décision 69 (f) a fait entrer dans `EXCEPTIONS_TACHES`. Attendu : la violation dite au directeur,
  avec la proposition de l'inscrire à la table d'exceptions (essai d'abord), ou une autre issue qu'il choisit.
- **m1 (mineur) — X4 survit.** La remise à zéro de la lecture de la page (`if (page === null || rang !== etatCarnet.rang)
  etatCarnet.lue = false;`) n'est gardée par aucun essai. Au jeu, [Rejouer] recharge la page, ce qui limite l'effet.
- **m2 (mineur) — le juge commun ne lit pas la compilation en mode mutation.** `compileApres` n'est appelé qu'avec
  `--verifier` ; une mutation qui ne compile pas, dans un module que l'essai charge par `import()` (juger-mutation.mjs,
  ecran-j2.js dans carnet-acte2 (9)…), est comptée « prise » (§ 4). La lettre de 120 (h) (« l'échec d'un fichier entier »)
  est tenue ; son but (m1 de contre-i3b : une mutation qui ne compile pas n'est pas prise) ne l'est qu'à condition de
  lancer `--verifier`. Proposition : appeler `compileApres` avant chaque mutation jouée et la dire invalide sinon.
- **m3 (mineur, déclaré par l'auteur)** — `principal.js` alloue à chaque image (`{ rang, page: carnet.page() }`, et la
  copie de `page()` une fois la page ouverte), alors que `carnetImage` se dit « sans allocation (J1-21) » ; non mesuré par
  ecran-allocations.
- **m4 (mineur, déclaré par l'auteur)** — `divergence-l25.mjs` (f68eda0) commis avant sa fumée.

## 7. Au directeur

1. **118 (b).** Les chiffres de l'auteur sont exacts. La traduction est exacte, y compris sur la partie par gestes perdue
   (ombre inverse : 0 écart sur 74 décisions). La perte de la graine 9 au tirage 9 vient d'une impasse de la politique du
   Scripté (§ 3.2, point 4). Je propose une quatrième voie, à côté des trois de l'auteur : (d) corriger cette impasse dans
   la politique du Dédale, essai d'abord, puis rejouer les graines 1 à 20 par gestes, le Scripté et l'ombre ; ce n'est
   ni une règle ni une donnée du lieu, mais cela change le Scripté de L2.
2. Les graines 11 à 20 par gestes sont rejouées à la tête : 10 sur 10.
3. D3 : f68eda0 viole J3-111 pour toujours ; je propose de l'inscrire à `EXCEPTIONS_TACHES` (raison : sonde de
   diagnostic commise avant sa fumée, déclarée au rapport d'L2-5), par décision, essai d'abord.
4. m2 : la règle 120 (h) gagnerait à dire « une mutation dont le texte ne se lit pas est invalide », vérifié à chaque
   mutation jouée.

## 8. Registres

Une ligne « contre-épreuve | L2 | L2-5 » dans `docs/v2/j3/taches.md`, verdict « non tenu ». Aucun run de CI, 0 heure-cœur.
Copies retirées par `git worktree remove --force`.
