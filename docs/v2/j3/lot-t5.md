# Tâche T5 du J3 : décisions 72 et 74 (§ 0.11 du cahier du J3)

Tête de départ : 030067b (seconde contre-épreuve de C1b). Branche `j3`. Un run de CI : **48905713030** (workflow Essais,
branche `essais/contact-t5-2026-12-12`, 165d8b6, jamais fusionnée). Toutes les durées locales sont **sous charge** (machine
de 4 cœurs partagés, calculs sous `nice -n 19`, au plus 2 processus lourds).

## 1. Fait

### 1.1 Décision 72 : P1 porté, remesure, fin datée à 6 000

| Étape | Commits | Preuve |
|---|---|---|
| Essais d'abord : campagnes 4 et 10 à l'état porté (tests/contact-campagnes-72.test.mjs) ; trois essais de P1 (a1 sans a2, 4 bis répétable en cumul à 8 cellules, épingle de la bouche relevée) dans tests/scriptes.test.mjs | 9a09538 | vus en échec sur le Scripté de j3 : campagnes 4 et 10 en finDatee au tic 7 199, essais de P1 3 sur 3 |
| P1 réécrit dans src/interface/automates/politique-contact.js, depuis essais/outils/politique-contact-67.js (options « a1,c,p40 »), sans les options ni la branche a2 : PROCHE_BOUT 25 → 40, DEBUT_BOUCHE = 2 400, mémoire bouche, procheCumul, procheVu | db411eb | 33 sur 33 dans les deux fichiers ; campagne 4 gagnée à 5 580, campagne 10 à 6 360 (sous la fin de 7 200 écrite dans l'essai) |
| Outil de bilan, essai de fumée d'abord | cd688f3 (essai, vu en échec : module absent), 3cf3f08 (tools/bilan-t5.mjs) | 1 sur 1 |
| Remesure en CI à 6 000 sous P1 : privé de Trancher, novice, Scripté, expert, graines 1 à 240 ; campagnes 1 à 10 | 165d8b6 sur `essais/contact-t5-2026-12-12`, run 48905713030 | 5 tâches en succès ; relevé commis en d424ba8 |
| Règle de la décision 72 appliquée : **6 000** (§ 2) | — | `node tools/bilan-t5.mjs` : `"regle": "6000"` |
| Essais d'abord pour la fin de 6 000 (données du lieu, temps restant au bandeau, ligne de J2-38 de Premier contact, sauvegarde du J2, bloc d'Azur éteinte) | ee826d6, 1dc025e | vus en échec sur la fin de 7 200 : 3 sur 60 ; puis, sous l'ancienne forme, 1 sur 120 avec le code |
| contact.json `"fin": 6000` ; journaux de Premier contact (g1 à g3) et des campagnes (g1 à g3) réenregistrés | 3582d70 | 120 sur 120 dans les douze fichiers touchés ; empreintes de fin des journaux égales à celles du run |
| Relivraison du lieu (décision 62 d) | 8fea74e | lignes de J2-38 graines 1 à 10 rejouées à 3582d70, égales au run empreinte comprise (10 sur 10) ; J3-110 ok sur un plan J2-38 des quatre lieux |
| Dette datée : campagnes 9 et 10 (Z1), J2-32 de l'expert à 6 000 (A1) | commit de la dette | docs/v2/j3/dette.md, § 6 |

Le texte de la fin à l'écran : le bandeau lit la fin dans la trame (champ OB_FIN, `src/logique/trame.js` : `ob[3] = lieu ?
lieu.fin : -1`) ; aucun texte de Premier contact n'écrit la fin en dur (`grep -rn "ronde 4\|12:00\|7 200\|7200" src/interface/` :
aucune ligne). Au tic 600, le temps restant passe de « 11:00 » à « 9:00 » (tests/hud-j2.test.mjs,
essai refondu). Le relevé des textes du bandeau (essai « I3 … tous les textes neufs passent le relevé du lexique » de
tests/hud-j2.test.mjs) passe.

### 1.2 Décision 74

| Point | Fait | Commits | Preuve |
|---|---|---|---|
| (a) | 7ece9fa dans EXCEPTIONS_TACHES de tools/verif-j3.mjs (règle « contre-épreuve tardive », raison : ordonnancement du directeur, décision 70 f) ; la violation tardive porte le commit de la contre-épreuve (`commit: commits[pc].hash.slice(0, 7)`) | 06c2aa4 (essai), b8774ba (code) | `node tools/verif-j3.mjs --taches` : `"ok": true`, aucune violation ; 7ece9fa rendue dans `excusees` avec la décision 74 (a) |
| (b) | Lignes `detour.succession`, `contact.succession`, `lampe.succession` (voix aparté) : « Un autre cœur a pris le relais. », ancrées sur `coeurSuccede` du joueur (a3 = 1) ; relevé du lexique d'abord (tests/textes-j2.test.mjs : relevé vide, aucun nom provisoire) | 06c2aa4, b0a794a (essais), b8774ba (code) | vus en échec : 4 sur 92 puis 4 sur 21 ; après le code 92 sur 92 |
| (c) | rien à coder (forme de J2-50 confirmée) | — | — |
| (d) | l'assertion n1 de 4f47982 reste (tests/verif-j3.test.mjs, inchangée) | — | — |
| (e) | essais des mutations « dérogation lue sans le gisement » (tests/verif-lampe.test.mjs) et « ouvertes.add ôté » (tests/donnees-lieux.test.mjs) ; J2-32 au Détour à dette.md (lot A1) ; docs/v2/j3/batteries/t4-2026-12-11/bilan-t4.mjs passe sous tools/bilan-t4.mjs (`git mv`), essai de fumée (62 a) | 06c2aa4 (essais), b8774ba (déplacement) | mutations prises dans une copie de travail : « F0 en (57, 14) » et « Missing expected exception: cran » ; fumée : sortie égale à bilan-t4.json ; aucun .mjs, .js, .cjs ni .sh suivi sous docs/ |
| (f) | dette.md note que docs/v2/j2/verif-lampe-d89-prive.jsonl est une pièce datée qui précède 9d399f7 | commit de la dette | dette.md, § 6 ; bissection de contre-t2-b.md (2 lignes sur 20 égales à 9d399f7) |

## 2. Tables du run 48905713030 (essai P60 : fin de 6 000, Scripté de j3 sous P1)

Relevé : `node tools/releve-ci.mjs --run 48905713030 --sortie docs/v2/j3/batteries/t5-2026-12-12/` ; bilan :
`node tools/bilan-t5.mjs`. Les fichiers `c-P60~<critère>~contact~<bras>~<a>-<b>.jsonl` portent chaque partie.

| Bras (critère) | Mesure | P60 (T5) | F60 de T4 (run 48877706546, Scripté d'avant P1) |
|---|---|---|---|
| Novice privé de Trancher (J2-33, coupe) : défaites | borne basse de Wilson ≥ 0,80 | **212/240** (0,883 ; Wilson **0,837**–0,918) | 212/240 (0,837–0,918) |
| Novice (J2-32 novice) : victoires | publié | 199/240 (Wilson 0,776–0,872) | 199/240 |
| Scripté (J2-38) : victoires avant 6 000 | graines 1 à 10 : 10/10 | 206/240 (Wilson 0,809–0,897) ; graines 1 à 100 : 86 ; **graines 1 à 10 : 10/10** | 194/240 ; 10/10 |
| Expert (J2-32 expert) : victoires | publié (seuil 0,90 : dette A1) | 211/240 (0,879 ; Wilson 0,832–0,915) | 211/240 |
| Campagnes 1 à 10 arrêtées à Premier contact | aucune (condition 3, dette Z1) | **9 et 10** | 1, 4, 9 et 10 |
| Règle de la décision 72 | Wilson ≥ 0,80 et J2-38 10/10 | **6 000** | — |

Les bras privé, novice et expert ne jouent pas le Scripté : leurs comptes sont ceux de T4 à la même fin (et les mêmes
graines gagnées par le privé : 2, 5, 8, 15, 17, 21, 23, 25, 36, 40, 43, 49, 52, 60, 73, 92, 105, 106, 113, 115,
129, 143, 154, 170, 173, 197, 216, 238).

J2-38, Premier contact, graines 1 à 10 (tic de victoire) : 4 020, 3 240, 2 940, 3 060, 3 300, 3 120, 3 240, 2 940, 4 620,
2 940.

Scripté, 34 parties perdues sur 240 : 28 par la fin datée (finDatee au tic 5 999 : graines 13, 15, 17, 24, 55, 62, 68,
78, 83, 86, 88, 96, 101, 103, 107, 119, 122, 142, 159, 161, 169, 177, 179, 192, 204, 206, 215, 216), 5 par plus de cœur
(29, 34, 117, 157, 160), 1 par plus de cellule (163).

Campagnes (Premier contact) : 1 à 3 840, 2 à 3 060, 3 à 3 420, 4 à 5 580, 5 à 3 000, 6 à 2 940, 7 et 8 à 3 360 ; 9 et 10 :
finDatee au tic 5 999. Les douze blocs des campagnes 1 à 3 (Éveil à La lampe) sont égaux, empreinte de fin comprise, aux
journaux réenregistrés au conteneur (tests/donnees/j2-campagne-g1 à g3).

## 3. Non fait

- **La chronique de Premier contact.** Elle n'existe que dans le cahier du J2 (§ 4.4 ; ligne « 12:00 | Sans victoire, la
  fin de la ronde 4 tombe : défaite | Fin à 7 200 tics | Rejouer | — »), document du directeur, hors du dépôt
  (`grep -rn "Sans victoire" docs/ src/ tools/ tests/` : aucune ligne). Je ne l'ai pas changée ; la ligne proposée est au
  § 6. La chronique mesurée par J2-40 (CHRONIQUES de tools/arene-j2.mjs) n'a pas de ligne de fin : rien n'y change.
- **tools/verif-contact.mjs** garde `FIN = 7200` (vérification du § 7.7 du cahier du J2 : merci « avant 7 200 tics ») :
  c'est un critère du J2, non la donnée du lieu ; sous contact.json à 6 000, une partie s'arrête à 6 000 avant ce seuil.
  Au directeur (§ 6).

## 4. Écarts

- **Essais refondus de plus que ceux que la décision nomme.** La fin de 6 000 change l'état du lieu (monde.etat.lieu.fin,
  que l'empreinte hache) : sur une copie jetable de d424ba8 avec la fin de 6 000 et les anciens journaux, la suite complète
  rend 16 échecs (`nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"`, 915 s) : les 6 de la dette et 10
  autres. Les journaux réenregistrés en lèvent 5 (J2-45 dans journaux-j2 et moteurs-j2, J2-37 dans page-j2, J2-46 de la
  campagne dans sauvegarde-j2) ; 5 sont refondus, et un sixième, tombé avec les journaux réenregistrés (point suivant),
  chacun avec son ancienne forme citée : donnees-lieux (fins), hud-j2 (« 9:00 »), arene-j2 (ligne de la course T5), plafond et sauvegarde-j2 (la
  sauvegarde du J2 porte la fin de 7 200 de son temps : la partie comparée se joue sous cette fin, écrite), carnet-acte1
  (le bloc d'Azur éteinte sans merci de l'ancienne campagne g1 est gardé dans
  tests/donnees/j2-campagne-g1-contact-7200.json et rejoué sous la fin de 7 200 qu'il porte : la campagne g1
  réenregistrée gagne Premier contact à 3 840 et Azur ne s'y éteint plus).
- **L'essai de sauvegarde-j2 refondu après la mesure du code.** La copie jetable ne le faisait pas échouer (anciens journaux) ;
  il est tombé avec les journaux réenregistrés (1 sur 120). Le code a été retiré de l'index (`git stash`), l'essai refondu
  commis seul (1dc025e, qui passe avant comme après), puis le code commis (3582d70).
- **Les mutations de P1** ont été jouées sur la politique d'essai de T4 (variable OPT : a2 ajouté, sans p40, sans a1,
  sans c ; les trois essais passent sous « a1,c,p40 » et échouent sous chacune), avant le portage, et non sur une copie du
  code porté. Le portage est équivalent à « a1,c,p40 » (relu au diff).
- **Aucune projection chiffrée écrite avant la poussée** du run 48905713030 (budget.md demande la projection avant la
  poussée) ; la ligne du budget le dit.
- **Le registre des relivraisons** porte les relevés du run (joués à 165d8b6 avec contact.json réécrit à 6 000 dans la
  copie de la tâche), avec le commit 3582d70 ; l'égalité des dix lignes à 3582d70 est vérifiée au conteneur.

## 5. Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| Bilan de la remesure | privé 212/240, Wilson 0,837–0,918 ; J2-38 10/10 ; règle 6 000 ; campagnes 9 et 10 arrêtées | `node tools/bilan-t5.mjs` |
| Occupation du run 48905713030 | 1 506 s, 1,673 heure-cœur (plan 7 s ; privé 431 s ; expert 252 s ; scripté 562 s ; novice 254 s) ; temps de calcul 1,434 | `node tools/releve-ci.mjs --run 48905713030 --sortie docs/v2/j3/batteries/t5-2026-12-12/` |
| Suite complète, copie jetable de d424ba8, fin 6 000, anciens journaux | 1 610 essais, 16 échecs (6 de la dette + 10) ; 915 s sous charge | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` |
| Journaux réenregistrés (copie jetable, fin 6 000) | contact g1 à g3 : mêmes commandes et issues ; campagnes g1 à g3 : 12 empreintes de fin égales au run ; 12,2 s à 38,1 s par fichier sous charge | `nice -n 19 node tools/journaux-j2.mjs --lieu contact --graine n` ; `--campagne --graine n` |
| Douze fichiers touchés, après 3582d70 | 120 sur 120 (avant l'essai refondu de sauvegarde-j2 : 119) ; 4 min 17 s sous charge | `nice -n 19 node --test --test-concurrency=2 tests/arene-j2.test.mjs tests/carnet-acte1.test.mjs tests/donnees-lieux.test.mjs tests/hud-j2.test.mjs tests/journaux-j2.test.mjs tests/moteurs-j2.test.mjs tests/page-j2.test.mjs tests/plafond.test.mjs tests/sauvegarde-j2.test.mjs tests/jumelle.test.mjs tests/scripte-ecran-j2.test.mjs tests/contact-campagnes-72.test.mjs` |
| J2-38 de Premier contact rejoué à 3582d70 | 10 sur 10, lignes égales au run empreinte comprise ; 28,8 s sous charge | `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-10 --sortie <fichier>` |
| J3-110, plan J2-38 des quatre lieux de l'acte I | ok, aucun refus (avant le registre : refus de contact, « les données de contact ont changé depuis la relivraison (ffd8625) ») | `echo '{"lot":"t5","poussee":1,"cases":[… J2-38, scripte, graines [1,10], eveil, detour, contact, lampe …]}' \| node tools/verif-j3.mjs --batteries -` |
| J3-111 | ok ; attentes : P0-2 et T5 (sa contre-épreuve) ; excusées : 09a7fe2 (69 f) et 7ece9fa (74 a) | `node tools/verif-j3.mjs --taches` |
| Suite complète finale, à 8fea74e (registres et rapport non commis) | 1 610 essais, 1 604 réussis, 6 échecs : les six de la dette nommée (coupe de tronc contournée, vraie boucle, exploration clairsemée, deux famines du tiers lointain, trésor à deux nutriments) ; aucun intermittent R2 ; 732 s sous charge | `nice -n 19 npm test` |
| Vérificateur | code 0 : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « vérification : 191 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| Travail au conteneur | ≈ 2,2 heures-cœur sous charge (estimées des durées × processus) ; avec le run, ≈ 3,9 sur les 5 de la tâche | — |

## 6. Au directeur

1. **Chronique de Premier contact** (cahier du J2, § 4.4, hors du dépôt). Ligne proposée, à la place de « 12:00 | Sans
   victoire, la fin de la ronde 4 tombe : défaite | Fin à 7 200 tics | Rejouer | — » : « 10:00 | Sans victoire, la fin
   datée tombe : défaite | Fin à 6 000 tics | Rejouer | — ». 6 000 n'est pas une fin de ronde (7 200 = 4 × 1 800) :
   « la fin de la ronde 4 » ne vaut plus.
2. **tools/verif-contact.mjs** (`FIN = 7200`, merci « avant 7 200 tics », § 7.7 du cahier du J2) : faut-il lire 6 000 ?
   Je n'ai pas changé ce critère.
3. **La phrase de nécessité de la coupe** (src/logique/lieux/notions.json) dit « la Morsure seule n'y perce pas avant la
   ronde 4 » ; la ronde 4 commence à 5 400 et la partie finit à 6 000. Données du lieu : non changées.
4. **Titres d'essais devenus inexacts**, gardés tels quels (on ne renomme pas un test) : l'essai de 69 (f) de
   tests/verif-j3.test.mjs dit que la table « n'a que 09a7fe2 » (elle porte aussi 7ece9fa ; l'essai lit maintenant les
   entrées de 69 f) ; l'essai de 68 (a) de tests/carnet-acte1.test.mjs dit « sans ligne neuve » (la ligne de 74 b existe ;
   l'essai la met à part).
5. **Choix de T5 pour 74 (b)** : la voix est l'aparté (comme `contact.merci`) ; aucune ligne à Éveil, dont le carnet est
   celui du J1 (textes/eveil.js), que la décision ne nomme pas.
6. **lot-t4.md cite encore l'ancien chemin** du bilan (`node docs/v2/j3/batteries/t4-2026-12-11/bilan-t4.mjs`) ; rapport
   d'une tâche close, non réécrit. La commande est désormais `node tools/bilan-t4.mjs`.
7. **J2-32 à La lampe** (décision 68 h : « passe à la dette du lot A1 ») n'a pas de ligne à dette.md
   (`grep -n "J2-32" docs/v2/j3/dette.md` : seules les deux lignes de T5) ; la décision 74 ne la confie pas à T5.
8. **Les sauvegardes d'avant la décision 72** gardent la fin de 7 200 de leur état (monde.etat.lieu.fin est sauvegardé) :
   une partie de Premier contact reprise depuis une sauvegarde ancienne finit à 7 200. Les essais refondus le prennent
   pour acquis ; aucune règle ne dit s'il faut relire la fin dans les données du lieu.
