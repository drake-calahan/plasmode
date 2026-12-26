# Seconde contre-épreuve de la tâche I2 du J3 (I2-1)

**Tâche éprouvée.** Les corrections d'I2 après sa première contre-épreuve (contre-i2.md, commit ea6298d, « non tenu » :
majeur D1, mineurs m1 à m5). Rapport de l'auteur : lot-i2.md § 7. Commits, dans l'ordre
(`git log --oneline ea6298d..1addb5c`) :
- 14b7a59 : essai seul de D1 (tests/lentille-traces.test.mjs, essai 2 refondu, forme citée ; essai 3 renforcé) ;
  de5f0d9 : code de D1 (src/interface/lentilles.js, `o.opacite = hab`, `OPACITE_TRACES` ôtée) ;
- b90d60b : essais seuls de m1 (tests/trame-acte2-i2.test.mjs), m2 et m3 (tests/fantome-acte2.test.mjs) ;
  7936919 : code de m2 (src/jeu/fantome.js, x d'un refus prévu à 0 dès le calcul) ;
- 2599ea0 : fumée de la sonde refondue (quinze ids, forme citée) ; e44c019 : la sonde (T4, F3, F4, F5, L3) ;
- 2f74641 : documents de m5 (docs/v2/trame.md, commentaire d'`AA_*` dans trame-format.js) ;
- 1addb5c : rapport (lot-i2.md § 7) et registres (m4 : criteres.json, criteres.md ; taches.md ; budget.md).

**Cadre.** Décision 70 (f) du § 0.10 et décision 91 du § 0.15 : « I2 (avec 89 b, g, j et 90 g) → C3 (avec 88 c) → C4,
selon le § 7.1. Chaque tâche corrigée reçoit sa seconde contre-épreuve avant la suivante. » J'ai relu les décisions 66 à
91 (§ 0.10 à § 0.15) : aucune ne tranche l'opacité du voile de Traces, ni x du champ 45, ni les fichiers de mesure de
J3-85 et J3-87. La décision 89 (b) dit seulement que les champs 43 et 44 sont « posés par I2, après les champs 39 à 42 ».
Les défauts de contre-i2.md restaient donc des défauts de la tâche. L'auteur en refuse une partie (m1, « hab n'est pas
remis à 0 à la mort ») : je la juge au § 2.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I2.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-i2-b, à 1addb5c : la copie propre (npm test, verifier, registres) ;
- /tmp/contre-i2-bm : copie jetable, posée à 14b7a59, b90d60b et 2599ea0 (ordre essai/code), puis à 1addb5c (mutations,
  une à la fois, le fichier rendu après chaque passage ; `git status --short` vide à la fin).

Les sondes de cette contre-épreuve restent au scratchpad de la session (décision 81 b), dossier `ci2b/` : `mut.sh` (mes
mutations et celles de contre-i2.md, une à la fois) et son journal `mut.log` ; `mutations.log` (la sonde de l'auteur) ;
`npmtest.log` ; les journaux des deux jobs de CI.

**Pièces lues** : le cahier du J3, § 0.15 à § 0.10 (décisions 66 à 91), partie 5 § 2.2 (l. 5347), § 2.5 (l. 5384), J3-85,
J3-87 et J3-96 (§ 10.A à § 10.D) ; contre-i2.md ; lot-i2.md § 7 ; taches.md ; criteres.json ; les diffs de
ea6298d..1addb5c, ligne à ligne ; src/logique/monde.js (`champ`, `retirer`), src/logique/sel.js (déclaration de `hab`),
src/interface/ecran-j2.js (dessin de Traces).

Toutes les durées sont prises **sous charge** : 4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds à la fois.

**Verdict : tenu.** Chaque correction est reproduite. Chaque essai neuf a été commis avant son code, ou seul quand le
code n'avait pas à changer. Je l'ai vu échouer avant le code, ou sous la mutation qu'il vise. La reproduction de D1 et
les mutations de m1 à m3 qui survivaient dans contre-i2.md sont désormais prises, comme les quinze mutations de la sonde
de l'auteur et dix de mes onze mutations neuves. La part refusée de m1 ne se reproduit pas : le refus est justifié. La
suite donne 1 847 essais, et seuls les six de la dette échouent, en local comme dans la CI de 1addb5c. Aucun défaut
bloquant ni majeur ne reste. Un mineur neuf (n1) : le dessin du voile de Traces à l'écran n'a pas d'essai, et un facteur
0,6 remis au dessin survit (§ 3).

## 1. Suite, vérificateur, registres, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `time nice -n 19 npm test` à 1addb5c | 1 847 essais : 1 841 passent, 6 échouent, 0 annulé, 0 sauté ; 13 min 12,5 s réel, 35 min 50 s de processeur, sous charge. Les six échecs sont la dette nommée : n° 398 (coupe de tronc contournée), 399 (vraie boucle), 508 (exploration clairsemée), 510 et 511 (famines du tiers lointain, graines 1 à 5 et 1 à 20), 1750 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 | tenu |
| Compte | même sortie | 1 847 = 1 844 (contre-i2.md) + 1 (trame-acte2-i2 : garde du champ 43) + 2 (fantome-acte2 : refus en calcul et cible hors maille ; coût contre l'exécution). C'est le compte du § 7.7 de lot-i2.md | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 200 fichiers, syntaxe correcte » ; code 0 | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` | ok, 114 critères : 7 passe, 95 à faire, 12 en cours | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches --json` à 1addb5c | ok, 0 violation ; attentes : P0-2, et I2-1 (la contre-épreuve « non tenu » de ea6298d), que lève la ligne de cette contre-épreuve | tenu |
| Sonde des mutations | `nice -n 19 node /tmp/contre-i2-b/tools/sondes/mutations-i2.mjs /tmp/contre-i2-bm` | code 0, 1 min 8 s réel, sous charge : **15 sur 15 prises**. G1 1/10, J1 1/11, A1 1/7, T1 1/6, T2 1/6, T3 1/11, T4 1/9, F1 1/5, F2 2/5, F3 1/5, F4 1/5, F5 1/5, L1 1/3, L2 2/3, L3 2/3 : les chiffres du § 7.5 de lot-i2.md | tenu |
| Fumée de la sonde | `node --test --test-name-pattern=mutations-i2 tests/outils-diagnostic.test.mjs` | à 2599ea0 (avant la sonde) : 1 échec sur 1 ; à 1addb5c : 1 sur 1 passe | tenu |
| Essais ôtés ou affaiblis | `git diff ea6298d 1addb5c --numstat -- tests/`, puis les lignes ôtées | 134 lignes ajoutées, 5 ôtées : trois lignes du commentaire d'en-tête de lentille-traces, l'assertion `LENT.OPACITE_TRACES * …` (D1) et la liste des dix ids de la fumée. Les deux assertions refondues citent leur forme d'avant (« forme de ac43b9a », « forme de 06cfb7a ») ; j'ai vérifié ces formes par `git show ac43b9a:tests/lentille-traces.test.mjs` (l. 68). Aucun essai sauté, renommé ni retiré | tenu |
| CI de 1addb5c | `gh api repos/…/actions/runs?head_sha=1addb5c…`, puis `…/runs/<id>/jobs` et `actions/jobs/<id>/logs` | § 4 | tenu |

## 2. Défauts de la première contre-épreuve

### D1 (majeur) : corrigé, reproduit

**Ordre essai/code.** À 14b7a59 (essai seul ; le code porte encore `OPACITE_TRACES = 0.6`, l. 623 et 684 de
lentilles.js), `nice -n 19 node --test tests/lentille-traces.test.mjs` donne 2 échecs sur 3 : l'essai 2 (« expected:
0.25, actual: 0.15 ») et l'essai 3 (l'opacité suit hab à 1/100 près). À 1addb5c, 3 sur 3 passent.

**Reproduction de contre-i2.md rejouée à rebours.** Dans la copie jetable de 1addb5c, je remets la règle d'avant
(`o.opacite = 0.6 * hab`) : 2 échecs sur 3 (essais 2 et 3). Avec `o.opacite = Math.min(1, hab + 0.02)` (écart de 2/100,
au-delà du seuil de J3-87) : 2 échecs sur 3. Avec l'opacité arrondie au dixième : 2 échecs sur 3.

**Lettre du cahier.** Partie 5 § 2.2, l. 5347 : « l'habituation en voile dont l'opacité vaut `hab` (bits 0 à 6, sur 100) » ;
seuil de J3-87, l. 2777 : « l'opacité suit `hab` à 1/100 près ». Le code pose `o.opacite = hab`, avec
`hab = (v & SH_HAB) / 100`. La constante `OPACITE_TRACES` n'existe plus dans src, tests ni tools
(`grep -rn OPACITE_TRACES` : seulement la forme citée en commentaire de l'essai et lot-i2.md). Le dessin
(ecran-j2.js, l. 212) pose `ctx.globalAlpha = c.opacite`. C'est la première voie que demandait contre-i2.md : l'opacité
vaut hab, et l'essai est refondu une fois avec sa forme d'avant citée.

**Reste, porté au directeur par l'auteur** (lot-i2.md § 7.6, point 1) : à hab = 1, le voile couvre la case (couleur
`voileTraces`, `globalAlpha` 1), et le tissu habitué est caché. Ce n'est pas un défaut de la tâche : c'est la lettre du
§ 2.2, et seul le banc B1 peut juger l'image. Je reprends la proposition au § 5.

J3-87 (Traces, sans le mucus du Dédale) est reproduit sur ses trames fabriquées et sur la partie réelle du couloir salé.
Sa mesure complète (graine 1 de Mer de sel et du Dédale) attend leur livraison (décision 82 j).

### m1 (mineur) : couvert, reproduit ; la part refusée ne se reproduit pas

**Essai.** b90d60b ajoute à tests/trame-acte2-i2.test.mjs l'essai « J3-85 (43) : les bits 0 à 6 ne portent que le hab des
cellules vivantes du joueur — 0 sur une rivale habituée, 0 sur une cellule coupée ». Le code n'est pas touché : c'est un
essai seul, et la garde existait déjà.

**Mutations.** Dans la copie jetable de 1addb5c :
- E2 de contre-i2.md (`sh[i] = s | Math.round(100 * hab[i]);`, sans garde) : 1 échec sur 9
  (`trame-acte2-i2` et `lentille-traces`), l'essai neuf. Elle survivait (0 sur 8) ;
- à moi, la garde élargie à tout organisme (`proprio[i] !== 0`) : 1 échec sur 9, le même essai.

**Le refus de l'auteur** (« monde.hab est remis à 0 à la mort ») **est justifié.** `hab` est déclaré par
`champ(monde, 'hab', { type: Float32Array, j3: true })` (sel.js, l. 23), donc `vivant = true` par défaut (monde.js,
l. 110). `retirer` (monde.js) remet chaque champ vivant à sa valeur par défaut : « Ses champs « vivants » et ceux de ses
8 arêtes reviennent à leur valeur par défaut ». Je l'ai éprouvé à rebours : avec `vivant: false` sur `hab`, l'essai neuf
échoue (« cellule 6088 coupée : hab remis à 0 »), 1 échec sur 6. Le constat de contre-i2.md disait vrai sur le manque
d'essai, mais pas sur sa cause : la garde sert pour les autres organismes, que `habituer` habitue aussi. L'essai neuf
couvre les deux cas. Ce n'est plus un défaut.

### m2 (mineur) : corrigé, reproduit

**Ordre essai/code.** À b90d60b (essais seuls ; le code écrit encore `a[3] = F.fini ? F.acteReste : -1`),
`tests/fantome-acte2.test.mjs` donne 1 échec sur 5 : « un refus prévu porte k1, x et coût à 0 pendant le calcul comme une
fois prêt ; une cible hors de la maille : cible −1, « invalide » ». À 1addb5c, 5 sur 5 passent.

**Mutations.** Dans la copie jetable de 1addb5c, une à la fois :
- E3 de contre-i2.md (x à −1 pendant le calcul, la forme d'avant) : 1 échec sur 5. Elle survivait (0 sur 3) ;
- à moi : x d'un refus à −1 même une fois prêt : 2 sur 5 ; x d'un refus prévu à 1 : 2 sur 5 ; borne haute de la maille
  ôtée (`c.x < L && c.y < m.H`) : 1 sur 5 ; contrôle d'entier ôté (`Number.isInteger`) : 1 sur 5. Toutes prises.

L'essai prend six cibles (hors du corps ; x = L, x = −1, y = H, y = −1, x = 52,5) et lit le champ 45 en calcul et une fois
prêt. Il couvre la cible hors maille (E5 de contre-i2.md, qui survivait).

**Le mot « équivalente ».** Le commentaire de tools/sondes/mutations-i2.mjs (l. 34 à 37) et lot-i2.md (§ 7.3) disent
maintenant que la F1 de la première passe n'était pas équivalente, et qu'elle l'est devenue depuis 7936919. C'est exact :
`acteReste` vaut −1 de `lancerFantome` à `conclure` (fantome.js, l. 172), et 0 dès le lancement pour un refus (l. 177).
`a[3] = F.acteReste` rend donc la même chose que le code neuf.

**Sur le fond** (x d'un refus, cible −1 hors maille), le code suit le Choix d'I2 porté au directeur (« refus : k1, x et
coût à 0 », lot-i2.md § 4, point 3 ; § 7.6, point 2). Aucune décision ne l'a encore confirmé : je le reprends au § 5.

### m3 (mineur) : couvert, reproduit

**Essai.** b90d60b ajoute « le coût du champ 45 égale le S brûlé par les pas de l'exécution jusqu'à l'arrivée (S × 1 000) ».
Il enveloppe l'étape `coeurs` de la partie rejouée, lit `cumul.pertes[0]` avant et après, aux tics où elle publie un
`coeurDeplace` de cause « commande », et compare `AA_COUT` à `round(1000 × S brûlé)`. Il vérifie aussi l'arrivée, le
nombre de pas égal à k1, et qu'aucune perte n'arrive hors des pas.

**Mutations.** F5 (un pas brûle `PRIX_PAS_COEUR + 1` aux Pertes) : 1 échec sur 5, l'essai neuf seul ; à moi, un pas qui
ne brûle rien aux Pertes : 1 échec sur 5, le même. Les deux passaient sous l'essai 1, qui compare à la formule 2 000 × d.
C'est le manque que relevait contre-i2.md.

### m4 (mineur) : corrigé, reproduit

docs/v2/j3/criteres.json : la commande de J3-85 nomme `tests/lecteur-trame-acte2.test.mjs tests/trame-acte2-i2.test.mjs`,
celle de J3-87 `tests/lentilles-acte2.test.mjs tests/lentille-traces.test.mjs` (avec une parenthèse de renvoi, comme 14
autres commandes du registre). Jouées à 1addb5c : 11 sur 11 et 8 sur 8. Le refus de verser les essais dans les fichiers
que nomme le cahier est justifié par la règle de travail : un essai ne se renomme pas. Le directeur dit si le cahier doit
nommer les fichiers neufs (§ 5).

### m5 (mineur) : corrigé, reproduit

docs/v2/trame.md (ligne du champ 45, l. 68, et section Écriture, l. 213 à 215) et le commentaire d'`AA_*` dans
src/logique/trame-format.js disent la même lecture : x, les pas qui restent jusqu'à l'arrivée, comptés à la fin du
fantôme ; −1 tant qu'il calcule ; 0 pour un refus prévu ; cible −1 hors de la maille. C'est la lecture du code
(fantome.js, l. 177, 186 et 446). Elle est donnée comme le Choix d'I2 sur le mot du cahier (partie 5 § 2.5, l. 5384 :
« x les pas restants à l'arrivée »), en attente du directeur.

## 3. Défaut neuf

| Id | Gravité | Fichier | Constat | Reproduction | Attendu |
|---|---|---|---|---|---|
| n1 | mineur | src/interface/ecran-j2.js (l. 212), sans essai | Le dessin du voile de Traces n'a pas d'essai. La mesure de J3-87 s'arrête à la couche (`couchesActe2(…).traces`), alors que Besoins a un essai de dessin sur la toile simulée (tests/lentilles-acte2.test.mjs, « la toile du J2 pose une case de la teinte de chaque cellule », qui lit les appels `=fillStyle` et `fillRect`). Le facteur 0,6 de D1 peut donc revenir au dessin sans qu'aucun essai ne le voie | `ctx.globalAlpha = c.opacite;` devient `ctx.globalAlpha = 0.6 * c.opacite;` ; `node --test tests/lentille-traces.test.mjs tests/ecran-j2.test.mjs tests/lentilles-acte2.test.mjs` : 0 échec sur 24 | Un essai seul, sans code, sur le modèle de celui de Besoins : `ecran.image` sous la lentille Traces, puis, sur chaque case du voile, la suite d'appels `=globalAlpha` (égal à hab) et `fillRect` de la toile simulée (tests/aides/dom.mjs enregistre déjà chaque propriété posée). Il peut se faire au prochain lot qui touche les lentilles (I3, rendu du Phage, champ 40), ou à la décision sur le banc B1 |

## 4. CI de la tête 1addb5c

`gh api "repos/drake-calahan/plasmode/actions/runs?head_sha=1addb5c2d5f9f5f0c07275d4d3c644052cadf078"` rend deux runs :
49024165274 (push) et 49024169180 (pull_request). Ils ont démarré à 20:45 UTC et fini à 21:04 et 21:09 UTC, avec la
conclusion « failure ». Leurs jobs « verifier » sont 150792632378 et 150792644388. J'ai lu leurs journaux par
`gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs` (11 610 et 11 623 lignes). Les deux disent la même chose :
« # tests 1847 », « # pass 1841 », « # fail 6 », « # cancelled 0 », « # skipped 0 ». Les seuls « not ok » sont les n° 398,
399, 508, 510, 511 et 1750, les six de la dette, avec les mêmes titres que dans la suite locale (§ 1). La conclusion
« failure » vient de ces six seuls.

## 5. Au directeur

1. **D1 et le banc B1** (lot-i2.md § 7.6, point 1). Le voile vaut maintenant hab, la lettre du § 2.2. À hab = 1, il cache
   le tissu. Je suis la proposition de l'auteur : garder la lettre jusqu'au banc B1 et juger à l'image. Si un facteur
   doit revenir, il lui faut une décision qui change aussi le seuil de J3-87, puis un essai de dessin (n1).
2. **x du champ 45** (Choix d'I2, lot-i2.md § 4, point 3 et § 7.6, point 2) : −1 pendant le calcul ; 0 pour un refus,
   dès le calcul ; une fois prêt, les pas qui restent jusqu'à l'arrivée, comptés à la fin du fantôme ; cible −1 hors de
   la maille. Le code, les essais, trame.md et trame-format.js le disent tous ainsi. C'est à confirmer.
3. **m4.** Le cahier nomme tests/lecteur-trame-acte2 et tests/lentilles-acte2 pour J3-85 et J3-87 ; les essais d'I2
   sont dans deux fichiers neufs, que le registre nomme maintenant. Le directeur dit si le cahier doit les nommer.
4. **n1 (mineur neuf)** : un essai du dessin du voile de Traces (§ 3), à poser au prochain lot qui touche les lentilles.
5. **Le lot reste partiel**, et l'auteur le déclare (lot-i2.md § 2, § 7.6, point 3) : J3-88 (cœur, objectif), J3-89,
   J3-90, J3-91 (partie I2), J3-100, le mucus du Dédale et la ligne « Autodigestion » à l'écran ne sont pas portés. Je
   les compte comme manques déclarés, pas comme défauts. Le directeur dit s'ils passent avant C3 (décision 91).
6. Restent ouverts, sans changement depuis contre-i2.md : seuil et fin du champ 44, champ 43 sous la pénombre, champ 46
   pour l'autodigestion, titres des champs 39 à 45 (lot-i2.md § 4).
