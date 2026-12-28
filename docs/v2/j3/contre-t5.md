# Contre-épreuve de la tâche T5 du J3 (décisions 72 et 74)

Agent des contre-épreuves, qui n'a écrit aucun commit de T5. Copie propre : `git worktree add --detach /tmp/contre-t5
b6ee34d` ; mutations dans une seconde copie jetable de b6ee34d, une à la fois, remise à l'état commis après chacune ;
historique rejoué dans une troisième copie (9a09538, 06c2aa4, b0a794a, cd688f3, ee826d6, 1dc025e, 3582d70). Toutes les
durées locales sont **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds). Pièces lues : § 0.11
(décisions 72 à 75), § 0.10 (67), § 0.9 (62 d), § 7 (§ 8.1 de la partie 5) et § 8 du cahier du J3 ; lot-t5.md ; le diff
030067b..b6ee34d ligne à ligne ; les journaux du run 48905713030 par `gh api`.

**Verdict : tenu.** Chaque critère porté par T5 est reproduit ; aucun défaut bloquant ni majeur ; deux mineurs (§ 5).

## 1. Suite, vérificateur, registre

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète à b6ee34d | `nice -n 19 npm test` | 1 610 essais, 1 604 réussis, 6 échecs, exactement la dette nommée : 345 et 346 (coupe de tronc contournée, vraie boucle), 443 (exploration clairsemée), 445 et 446 (famines du tiers lointain, graines 1 à 5 et 1 à 20), 1519 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2 ; 735 s (12 min 15 s) sous charge ; aucun « skipped » ni « todo » | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « vérification : 191 fichiers, syntaxe correcte » | tenu |
| J3-111 avant ma ligne | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et T5 (« aucune contre-épreuve inscrite ») ; excusées 09a7fe2 (69 f) et 7ece9fa (74 a), la seconde avec `commit: "7ece9fa"`, tâche T2 | tenu |
| J3-110, plan J2-38 des quatre lieux de l'acte I | `echo '{"lot":"ct5","poussee":1,"cases":[{"critere":"J2-38","automate":"scripte","graines":[1,10],"lieu":"eveil"}, … detour, contact, lampe]}' \| node tools/verif-j3.mjs --batteries -` | `"ok":true,"refus":[]`, code 0 ; à 3582d70 (registre d'avant 8fea74e), la case de contact est refusée : « les données de contact ont changé depuis la relivraison (ffd8625) », code 1 | tenu |

## 2. Essais d'abord (historique)

Ordre lu dans `git log -p 030067b..b6ee34d` : chaque commit d'essais précède le code qu'il garde (9a09538 → db411eb ;
06c2aa4, b0a794a → b8774ba ; cd688f3 → 3cf3f08 ; ee826d6, 1dc025e → 3582d70). Rejoué dans une copie de chaque commit :

| Commit | Commande | Constat | Verdict |
|---|---|---|---|
| 9a09538 (essais de P1) | `nice -n 19 node --test tests/scriptes.test.mjs` | 3 échecs sur 31 : les trois essais de la décision 72 (2 bis a1, 4 bis b, 4 bis c) | tenu |
| 9a09538 | `nice -n 19 node --test --test-concurrency=1 tests/contact-campagnes-72.test.mjs` | 2 sur 2 en échec : campagnes 4 et 10 perdues à Premier contact, finDatee au tic 7 199 ; 21,5 s sous charge | tenu |
| b6ee34d (après db411eb) | suite complète | les cinq essais passent (campagne 4 avant 6 000 ; campagne 10 sous la fin de 7 200) | tenu |
| 06c2aa4 (essais de 74) | `node --test` sur carnet-acte1, donnees-lieux, outils-diagnostic, textes-j2, verif-j3, verif-lampe | 4 échecs sur 92 : 74 (b) ×2, fumée de bilan-t4, 74 (a) | tenu |
| b0a794a (essais corrigés) | mêmes fichiers | 6 échecs sur 92 (les 4 et les deux comptes de § 4.7) ; la correction écarte `lampe.debut` (conseil du tic 0, étranger à la succession) et compte les lignes § 4.7 hors des lignes de succession, avec le total neuf (18 ; [12, 10, 8]) : pas un affaiblissement | tenu |
| cd688f3 | `node --test tests/outils-diagnostic.test.mjs` | 1 échec sur 6 (fumée de bilan-t5, module absent) | tenu |
| ee826d6 (fin de 6 000) | `node --test --test-concurrency=2` arene-j2, carnet-acte1, donnees-lieux, hud-j2, plafond | 3 échecs sur 60 (arene-j2, donnees-lieux, hud-j2) ; 1 min 37 s sous charge | tenu |
| 1dc025e | `node --test tests/sauvegarde-j2.test.mjs` | 11 sur 11 (la forme refondue passe avant le code) | tenu |
| 3582d70 avec l'ancienne forme de sauvegarde-j2 (celle d'ee826d6) | idem | 1 échec sur 11 : J2-46 (état de version 2 de Premier contact) ; l'écart « refondu après la mesure du code » de lot-t5.md § 4 est donc exact | tenu |

Les essais refondus citent chacun leur ancienne forme (donnees-lieux, hud-j2, arene-j2, plafond, sauvegarde-j2,
carnet-acte1, verif-j3 69 f, textes-j2) ; aucun n'est sauté, renommé ni retiré. L'essai 69 (f) filtre désormais la table
par décision, mais l'essai neuf de 74 (a) fixe `X.length === 2` : la table entière reste gardée. Le bloc de Premier
contact de l'ancienne campagne g1 (tests/donnees/j2-campagne-g1-contact-7200.json) est, hors des trois clés ajoutées
(`source`, `fin` = 7200, `campagne`), égal clé à clé au bloc `lieux[2]` de j2-campagne-g1.json à 3582d70^ (15 clés sur 15).

## 3. Run 48905713030, relu par `gh api`

`gh api repos/drake-calahan/plasmode/actions/runs/48905713030` : Essais, branche essais/contact-t5-2026-12-12, 165d8b6,
`success`. 165d8b6 a pour parent db411eb et n'ajoute que essais/outils/tache-contact.sh et les quatre essais/jobs/p60-*.sh
(`FIN_CONTACT=6000`, Scripté de j3, aucune variable de politique). Journaux des cinq tâches lus par
`gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs`, lignes « @@ » recomptées par un script à moi :

| Mesure | Recompté | Rapport | Verdict |
|---|---|---|---|
| Novice privé de Trancher (J2-33, coupe), 240 graines distinctes 1 à 240 | 212 défaites ; Wilson de « privé perd » 0,837 à 0,918 ; graines gagnées 2, 5, 8, 15, 17, 21, 23, 25, 36, 40, 43, 49, 52, 60, 73, 92, 105, 106, 113, 115, 129, 143, 154, 170, 173, 197, 216, 238 | idem | tenu |
| Scripté (J2-38), graines 1 à 10 | 10 sur 10 : 4 020, 3 240, 2 940, 3 060, 3 300, 3 120, 3 240, 2 940, 4 620, 2 940 | idem | tenu |
| Scripté, 240 graines | 206 (Wilson 0,809 à 0,897) ; 1 à 100 : 86 ; perdues : 28 finDatee au tic 5 999, 5 plusDeCoeur (29, 34, 117, 157, 160), 1 plusDeCellule (163) | idem | tenu |
| Novice ; expert | 199 (0,776 à 0,872) ; 211 (0,832 à 0,915) | idem | tenu |
| Campagnes 1 à 10, Premier contact | 1 à 8 gagnées (3 840, 3 060, 3 420, 5 580, 3 000, 2 940, 3 360, 3 360) ; 9 et 10 finDatee au tic 5 999 | idem | tenu |
| Règle de la décision 72 | Wilson bas 0,837 ≥ 0,80 et J2-38 10 sur 10 : 6 000 ; `node tools/bilan-t5.mjs` rend `"regle": "6000"` | idem | tenu |
| Relevé commis (d424ba8) | 202 fichiers `c-P60~…`, chacun égal, ligne à ligne, aux lignes « @@ » du même nom | — | tenu |
| Occupation | tâches de 7, 431, 252, 562 et 254 s (horodatages des tâches) = 1 506 s ; `nproc` 4 ; 1 506 × 4 / 3 600 = 1,673 heure-cœur ; somme des `temps` des quatre resume.txt 5 164 s = 1,434 | 1,673 ; 1,434 | tenu |
| Bras de T4 | `node tools/bilan-t4.mjs` : F60 privé 212/240 (0,837 à 0,918), novice 199, expert 211, mêmes graines gagnées par le privé ; P1 à 7 200 : campagne 10 gagnée à 6 360 | « les comptes sont ceux de T4 » | tenu |

## 4. Rejeux au conteneur (b6ee34d)

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| J2-38 de Premier contact contre le run | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-10 --sortie <f>` | 10 lignes sur 10 égales à celles du run hors `temps`, empreinte comprise ; 27,8 s sous charge | tenu |
| Journaux de Premier contact g1 à g3 | `nice -n 19 node tools/journaux-j2.mjs --lieu contact --graine n --sortie <f>` | les trois fichiers réenregistrés égaux aux fichiers commis ; à 3582d70, seules `empreintes` et `empreinteFin` changent, journal et issue identiques ; les trois empreintes de fin égales à celles du run (le message de 3582d70 n'en cite que deux) | tenu |
| Campagnes g1 à g3 | `nice -n 19 node tools/journaux-j2.mjs --campagne --graine n --sortie <f>` | les trois fichiers égaux aux fichiers commis ; 12 empreintes de fin sur 12 égales aux lignes « @@ » des campagnes 1 à 3 ; 31 à 35 s chacune sous charge | tenu |
| Texte de la fin à l'écran | lecture de src/logique/trame.js (`ob[3] = lieu ? lieu.fin : -1`) et src/interface/hud.js l. 429 à 436 (lit `O[OB_FIN]`) ; `grep -rn "ronde 4\|12:00\|7 200\|7200\|11:00" src/interface/ src/jeu/` | l'écran lit la trame, pas l'état logique ; grep vide ; seule lampe.json porte encore 7 200 | tenu |
| Chronique de Premier contact | `grep -rn "Sans victoire\|Fin à 7 200" …` dans le dépôt ; cahier du J2 l. 2866 et 3037 | aucune ligne dans le dépôt ; la ligne « 12:00 \| Sans victoire, la fin de la ronde 4 tombe … \| Fin à 7 200 tics » n'est que dans le cahier du J2 (document du directeur) ; CHRONIQUES de tools/arene-j2.mjs n'a pas de ligne de fin pour contact : le renvoi au directeur est fondé | tenu (non fait, renvoyé à bon droit) |
| Points au directeur 2 et 3 | tools/verif-contact.mjs l. 35 `const FIN = 7200` ; notions.json l. 12 « … avant la ronde 4 » | exacts | tenu |
| Point au directeur 8 (sauvegardes d'avant 72) | dans la copie jetable, `restaurerPartie(contact7200, …)` de l'essai J2-46 remplacé par `restaurerPartie(LIEUX.contact, …)` | 11 sur 11 : la fin relue vient de l'état sauvegardé, l'argument du lieu n'y fait rien ; une partie reprise d'une sauvegarde ancienne finit bien à 7 200 | tenu (voir m1) |
| Port de P1 | `diff` de essais/outils/politique-contact-67.js (origin/essais/contact-2026-12-11) et de src/interface/automates/politique-contact.js | seules différences : les options retirées (a1, c, p40 toujours vrais), la branche a2 et `f2Pris` absentes, commentaires ; aucune autre lecture de PROCHE_BOUT ni de DEBUT_BOUCHE dans src/, tools/, tests/ | tenu |
| Données des lieux | `git diff 030067b b6ee34d -- src/logique/lieux/` | une seule ligne : contact.json `"fin": 7200` → `6000`, que la règle de la décision 72 fixe ; notions.json inchangé | tenu |
| Dette, registre, budget | lecture de dette.md § 6, taches.md, budget.md | campagnes 9 et 10 (Z1), J2-32 de l'expert à 6 000 (A1), J2-32 au Détour (A1), note 74 (f) ; budget 31,91 + 1,673 = 33,58 | tenu |

## 5. Mutations

Dans la copie jetable de b6ee34d, une à la fois, l'essai ciblé rejoué sous `nice -n 19 node --test`, puis
`git checkout -- .` (copie vérifiée propre après chacune).

| Mutation | Origine | Fichier | Essais qui tombent | Verdict |
|---|---|---|---|---|
| signe : `procheCumul -=` au lieu de `+=` | à moi | politique-contact.js | scriptes : 4 sur 31 (91 a 4 bis, J2-38 graine 5, 72 b, 72 c) | prise |
| ordre : le cumul lu avant d'être accru | à moi | politique-contact.js | scriptes : 2 (91 a 4 bis, 72 b) | prise |
| oubli d'état : `procheCumul` non remis à 0 après l'Appel du bout | à moi | politique-contact.js | scriptes : 2 (91 a 4 bis, 72 b) | prise |
| oubli d'état : `procheVu` non remis à -1 quand le bout est loin | à moi | politique-contact.js | scriptes : 1 (72 b) | prise |
| oubli d'état : tic de la bouche non noté (`memoire.bouche`) | à moi | politique-contact.js | scriptes : 1 (72 c) | prise |
| branche a2 ajoutée (`f2Pris` de T4) | nommée par T4 / 72 | politique-contact.js | scriptes : 1 (72 a1) | prise |
| sans p40 (PROCHE_BOUT 25) | nommée par T4 / 72 | politique-contact.js | scriptes : 1 (72 b) | prise |
| sans a1 (pas de DEBUT_BOUCHE) | nommée par T4 / 72 | politique-contact.js | scriptes : 2 (72 a1, 72 c) | prise |
| sans c (épingle de la bouche jamais relevée) | nommée par T4 / 72 | politique-contact.js | scriptes : 1 (72 c) | prise |
| 4 bis une fois (non répétable) | 72 (b) | politique-contact.js | scriptes : 1 (72 b) | prise |
| fin de Premier contact remise à 7 200 ; à 6 300 | 72 | contact.json | donnees-lieux et hud-j2 : 2 sur 33 chacune | prises |
| violation tardive sans son commit | nommée par l'essai de 74 (a) | verif-j3.mjs | verif-j3 : 1 (74 a) | prise |
| table lue sans la règle | idem | verif-j3.mjs | verif-j3 : 2 (69 f, 74 a) | prise |
| table qui excuse toute contre-épreuve tardive | idem | verif-j3.mjs | verif-j3 : 3 | prise |
| entrée 7ece9fa retirée ; entrée non gelée | à moi | verif-j3.mjs | verif-j3 : 1 (74 a) ; 1 (69 f, `isFrozen`) | prises |
| ancrage de `contact.succession` sans a3 (toute succession) | nommée par l'essai de 74 (b) | carnet.js | carnet-acte1 : 1 (74 b) | prise |
| une autre voix (`lampe.succession` en conseil) | idem | textes/acte1.js | carnet-acte1 et textes-j2 : 4 | prise |
| ligne du Détour absente (texte et ancrage) | idem | acte1.js, carnet.js | 4 | prise |
| dérogation lue sans le gisement (`d.gisement !== gisement` ôté) | nommée par 74 (e) (m1 de contre-t3) | verif-lampe.mjs | verif-lampe : 1, message « F0 en (57, 14) » (l'assertion neuve) | prise |
| `ouvertes.add` ôté de la branche des reportées | nommée par 74 (e) (m1 de contre-t4) | charger.js | donnees-lieux : 1 (décision 66, « déjà ouverte ») | prise |
| dossier par défaut de bilan-t4 qui n'est plus celui du relevé | nommée par l'essai de fumée (74 e) | tools/bilan-t4.mjs | outils-diagnostic : 1 | prise |
| Wilson sur les victoires du privé ; règle sans la condition de J2-38 | nommées par l'essai de fumée de bilan-t5 | tools/bilan-t5.mjs | outils-diagnostic : 1 chacune | prises |

Toutes les mutations sont prises. Celles de P1, que T5 n'avait jouées que sur la politique d'essai de T4 (écart de
lot-t5.md § 4), le sont aussi sur le code porté.

## 6. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur).** tests/sauvegarde-j2.test.mjs (J2-46) et tests/plafond.test.mjs passent `contact7200` à
  `restaurerPartie`, mais cet argument est inerte : remplacé par `LIEUX.contact` (fin de 6 000), l'essai passe encore
  (11 sur 11). Le commentaire laisse croire que la fin vient du lieu passé, alors qu'elle vient de l'état sauvegardé. Ce
  comportement (une partie de Premier contact reprise d'une sauvegarde d'avant la décision 72 finit à 7 200) n'est gardé
  par aucun essai, dans un sens ni dans l'autre. Attendu : quand le directeur aura répondu au point 8 de lot-t5.md § 6, un
  essai fixe quelle fin une sauvegarde ancienne de Premier contact garde.
- **m2 (mineur, déjà dit par l'auteur).** Aucune projection chiffrée avant la poussée du run 48905713030, que budget.md
  demande ; la ligne du budget le dit. Attendu : la projection écrite avant la poussée suivante.

Hors défauts, exacts et déjà au directeur par lot-t5.md § 6 : titres des essais 69 (f) (« n'a que 09a7fe2 ») et 68 (a)
(« sans ligne neuve ») devenus inexacts et gardés ; lot-t4.md qui cite l'ancien chemin du bilan ; J2-32 à La lampe
(décision 68 h) absent de dette.md ; verif-contact.mjs à `FIN = 7200` ; phrase « avant la ronde 4 » de notions.json ;
chronique du cahier du J2.

## 7. Coût de la contre-épreuve

Suite complète (735 s, environ 34 min de temps processeur), essais historiques et mutations (une trentaine de
`node --test` de 10 s à 1 min 40 s), arène J2-38 contact 1 à 10 (28 s), six journaux réenregistrés (≈ 2 min) : environ
1,2 heure-cœur au conteneur, sous charge, estimée des durées des commandes × processus ; aucun run de CI.
