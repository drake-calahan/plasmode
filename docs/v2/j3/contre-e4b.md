# Contre-épreuve de la tâche E4b du J3 (E4b-1)

**Tâche éprouvée.** Le lot E4b (décision 98 k, rang 12 bis du § 7.1 ; ordre E4b → R1 → R2, décision 99), livré en
partie et arrêté proprement : ρ_src de la conception (98 a) mesuré sur la scène de référence de l'acte II, Citerne mordue
relue (98 f), plancher sous soin seul (98 g), tissu organe seul (98 h), Sphincter dans les veines (98 i), perte de la
Citerne sans point d'appel (98 j), mineurs m1 à m4 de contre-e2.md (97 i), Citerne fu × 1,2, Bouche (point 9 en partie).
Non livrés et déclarés : Citerne C × 4, point 8 (Cœur relais), Jardin, Enclos, ρ_jar, ρ_enc. Rapport de l'auteur :
lot-e4b.md. Commits (`git log --oneline 17c3cbe..1d7dadf`, 14) :
- essais seuls : 15e819b (97 i), e7d3503 (organes-e4b neuf), 4fc44d3 (deux refontes citées d'organes), 2e4ac2b (fumée
  de la sonde), 8fafbe4 (Citerne fu, Bouche, A1 (8)), a792e55 (deux retouches citées), b569855 (fumée de mutations-e4) ;
- code : b8f151b (98 a, g à j), df78ec9 (facteurs fu, absorption, paroi ; notion bouche) ; outils : 7448031
  (maturite-e4b), ca4f440 (mutations M13 à M26) ;
- documents : 5e36a84 (modele.md), 49b463a et 1d7dadf (rapport et registres).

`git show --stat` : chaque commit d'essais ne touche que tests/ ; chaque commit de code ou d'outil, que src/ ou tools/.
Les 14 messages finissent par les deux lignes demandées ; aucun autre identifiant de modèle. Aucun fichier de lieu, de
données ni d'écran n'est touché (`git diff --stat 17c3cbe 1d7dadf -- 'src/logique/lieux/*.json' assets src/interface
src/jeu src/rendu` vide).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'E4b.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) : /tmp/contre-e4b à 1d7dadf (copie propre : npm
test, verifier, registres, sondes) ; /tmp/ce4b-mut à 1d7dadf (mutations, une à la fois, fichier rendu après chacune ;
puis posée tour à tour sur e7d3503, 4fc44d3, a792e55, 2e4ac2b, b569855, 15e819b pour l'ordre essai/code ; `git status
--short` vide à la fin). Mes scripts restent au scratchpad de la session, dossier `ce4b/` : `verif-src.mjs` (premier
siteMur compté sur les événements du jeu, et ρ_src recalculé de la définition contre `rhoSource`), `mutations-ce4b.mjs`
(CB1 à CB6), `sonde-reset.mjs`, `sonde-ordre.mjs`, `sonde-matiere.mjs`. Tout se joue au conteneur, **sous charge** (4
cœurs partagés), sous `nice -n 19`, au plus 2 processus lourds à la fois.

**Verdict : tenu.** Chaque critère que l'auteur porte est reproduit : 98 a (9 graines sur 10, par la sonde de l'auteur et
par mon propre compte ; ma formule de ρ_src égale `rhoSource` au bit près sur 9 595 relevés), 98 f (lettre du § 31
citée), 98 g à j, 97 i, Citerne fu × 1,2, Bouche, A1 (8), les 26 mutations de l'auteur prises avec ses comptes, npm test
(1 971 essais, seuls les six de la dette échouent ; de même en CI de 1d7dadf), verifier code 0, registres ok. Les critères non atteints le sont à bon
droit et déclarés (J3-53 « en cours »). Chaque essai précède son code et a été vu en échec (sauf les quatre de 97 i, qui
gardent du code existant, déclaré). Aucun défaut bloquant ni majeur. **Trois mineurs (m1 à m3)** : trois de mes mutations
survivent (deux remises à 1 des facteurs d'organe, l'ordre Citerne puis antibiotique), et modele.md dit la perte de la
Citerne liée à la notion alors que le code la lie à l'existence d'une Citerne active.

## 1. Critères portés, rejoués

| Point | Verdict | Constat |
|---|---|---|
| 98 a : ρ_src selon la conception (l. 396), site mûr avant 3 000 tics dans ≥ 8 graines sur 10 | tenu | `nice -n 19 node tools/sondes/maturite-e4b.mjs --seuils=0.4,0.3 --json` : 9 sur 10 (graine 4 sans site mûr) ; premiers siteMur 2159, 2459, 1199, —, 1859, 1979, 1559, 1679, 1679, 1739, tous des Troncs ; 9 sur 10 aux seuils 0,4 et 0,3 ; accord vrai pour les 10 ; 7,9 s réel. **Mon compte** (`verif-src.mjs`, sans la sonde : le premier événement `siteMur` de la partie, scène de référence, `etat.acte = 2`, joueur scripté) : mêmes dix tics, 9 sur 10. **Ma formule** de ρ_src (receveuses = cellules vivantes du site hors gisement ; mes arêtes paires seulement, dans les deux sens ; part positive de Qm qui entre, sommée sur k) contre `rhoSource` à chaque fin de pouls, sites occupés : écart maximal 0 sur 3 077 relevés (graines 1 à 10) et 6 518 (graines 11 à 30) |
| 98 a : aucun réglage | tenu | `git diff 17c3cbe 1d7dadf` ne touche ni `SEUIL_MATURITE` ni `MATURITE_MUR` (sites-organe.js : 0,5 et 10) ; ρ_pont et ρ_moy gardent la part de débit (scores.js) |
| 98 f : Citerne mordue relue | tenu | Révision 3 l. 1697 : « Une de ses cellules qui perd Δm à un contact (§ 14) perd en plus la moitié de son stock, partagée comme la Morsure » ; le texte ne dit pas « par morsure » : la règle reste à chaque pas, sans code (en-tête d'organes.js) |
| 98 g : plancher mC 0,8 sous Nourrir d'abord seulement | tenu | Essai J3-53 (2, plancher ; 98 g, m1) passe ; M13 le fait échouer (1 sur 22). L'essai prend la scène de référence (graine 7, tic 1 200) et non un disque : écart 1 de lot-e4b.md, déclaré (contre-e4.md, m1 : sur le disque, toutes les cellules visent déjà 0,8) |
| 98 h : un organe n'agit que sur son tissu organe | tenu | `refaireOrganes` lit `typeTissu[i] === 1` et `proprio[i] === org.id` ; essai J3-53 (6, 7 ; 98 h, m3) ; M14 (1 sur 22) et M16 (2 sur 22) le font échouer |
| 98 i : facteur du Sphincter dans les veines | tenu | Essai J3-53 (7, veines ; 98 i, m2) ; M15 (1 sur 22), la mutation CE5 de contre-e4.md, est prise |
| 98 j : la perte de la Citerne suit la notion, pas le chargeur | tenu (m3) | `perteComposee` et `perteNeutre` (tissu.js), lues par transport et perir ; chargeLieu ne pose plus que l'antibiotique ; essai J3-53 (6, notion ; 98 j, m4) dans un monde aux notions toutes ouvertes, sans point d'appel ; M16 prise |
| 97 i : m1 à m4 de contre-e2.md | tenu | 4 essais (greffes, expression-acte2) ; à 15e819b : 19 sur 19 passent (ils gardent du code d'E2) ; M22 à M26 (C2, C3, C6, C7, C8) prises, M26 2 sur 19, les autres 1 sur 19 |
| Citerne fu × 1,2 | tenu | Essai J3-53 (Citerne, fu) ; M18 prise. fu s'applique à u0·m et uT·m : la conception (l. 1503) écrit d0 = u0_k·m·fu avec u0_P 0,010 sur un organe, donc conforme |
| Bouche (point 9 en partie) : absorption × 1,5, fu × 1,3, paroi × 0,7, cartes | tenu | Essais J3-53 (9, Bouche), (9, Bouche, paroi), (9, Bouche, cartes), (organes, Bouche et Citerne) ; M19, M20, M21 prises. Le facteur d'absorption s'applique avant la borne `xa ≤ rs` (transport.js) : la matière reste exacte. `sonde-matiere.mjs` : une Bouche active qui absorbe (réserve vidée), 600 tics, écart relatif de matière ≤ 1,2·10⁻¹⁵ ; absorption de ses cellules 856,4 contre 820,4 au témoin en construction |
| Notion bouche dans l'arène, cas dans A1 (8) | tenu | `NOTIONS_FERMABLES_AU_JOUEUR` gagne `bouche` ; `vouer` porte la notion de sa carte ; A1 (8) passe dans la suite ; à a792e55, A1 (8) échoue (1 sur 1) |
| Citerne C × 4, point 8, Jardin, Enclos, ρ_jar, ρ_enc | tenu (non atteints, déclarés) | Non écrits ; criteres.json : J3-53 « en cours », valeur qui le dit ; la règle de passage de C × 4 n'est pas au cahier : portée au directeur, à bon droit (§ 6.2 de la partie 1) |
| Mutations de l'auteur M1 à M26 | tenu | `nice -n 19 node tools/sondes/mutations-e4.mjs /tmp/ce4b-mut --json` (lancé depuis /tmp/contre-e4b) : 26 sur 26 prises, code 0 ; M5 3 sur 12, M10 2 sur 12, M1 à M4, M6 à M9, M11, M12 1 sur 12 ; M13 à M15, M18 à M21 1 sur 22 ; M16, M17 2 sur 22 ; M22 à M25 1 sur 19 ; M26 2 sur 19 : les comptes de lot-e4b.md § 5.1. 2 min 37 s réel, 3 min 34 s de processeur (sous charge, pendant npm test). `--verifier` : 26 motifs trouvés une fois chacun |
| Mutation nommée par la partie 3 § 6.1 (« E4, maturité qui baisse sous Nourrir d'abord ») | tenu | M1 : 1 sur 12, J3-53 (2) |
| Sonde des scores du lot E4 (comparaison) | tenu | `nice -n 19 node tools/sondes/scores-e4.mjs --graines=7,8 --tics=6000` : graine 7, ρ_src moyenne 0,0401, max 0,7853, aucun siteMur ; graine 8, moyenne 0,7945, max 1, premier siteMur 3 899 : les chiffres du rapport |
| npm test : seuls les six de la dette échouent | tenu | `time nice -n 19 npm test` à 1d7dadf : 1 971 essais, 1 965 passent, 6 échouent : n° 421, 422 (coupes), 535 (exploration clairsemée), 537, 538 (famines du tiers lointain), 1867 (trésor à deux nutriments, base de 05807ab). Aucun intermittent d'allocation. 15 min 46 s réel, 42 min 41 s de processeur (sous charge, avec les mutations en parallèle) |
| npm run verifier | tenu | « vérification : 217 fichiers, syntaxe correcte », code 0 |
| Registres | tenu | `node tools/verif-j3.mjs --taches` : ok, aucune violation, attente « E4b-1 : aucune contre-épreuve inscrite » avant cette ligne ; `--registre --cahier <cahier du J3>` : ok, 114 critères (8 passe, 25 en cours, 80 à faire, 1 échoue) |
| Poussée | tenu | `git ls-remote origin refs/heads/j3` : 1d7dadf |
| CI | tenu | Runs 49090209120 et 49090212807 de 1d7dadf : 1 971 essais, 6 échecs, les six de la dette (§ 7) |

## 2. Ordre essai/code

Copie /tmp/ce4b-mut posée au commit, essais joués là :
- e7d3503 : `tests/organes-e4b.test.mjs` échoue à l'import (« does not provide an export named 'rhoSource' ») ; 12 sur
  12 dans organes.test.mjs ;
- 4fc44d3 : même échec à l'import, et J3-53 (1, scores) échoue (2 échecs sur 13) ;
- 2e4ac2b : la fumée de maturite-e4b échoue (1 sur 1) ;
- a792e55 : 6 échecs sur 22 (les essais 6 à 10 d'organes-e4b, et J3-53 (3) refondu, qui attend la Bouche) ; A1 (8) échoue
  (1 sur 1) ;
- b569855 : la fumée de mutations-e4 échoue (1 sur 1) ;
- 15e819b : 19 sur 19 passent (greffes et expression-acte2) : les essais de 97 i gardent du code d'E2, chacun pris par
  une mutation (M22 à M26), comme le rapport le dit.

Aucun essai n'est touché après un commit de code sans être cité : les deux retouches d'a792e55 (essais neufs du lot) et
les refontes de 4fc44d3 et b569855 précèdent le code qu'elles attendent, et chacune cite sa forme d'avant.

## 3. Lecture du diff

- **Refontes.** J3-53 (1, scores) : « ρ_src > 0 » devient « ρ_src = 0 » sur une Fourche qui ne touche aucun gisement
  (vérifié par l'essai lui-même), ρ_moy est relu contre la part recalculée dans l'essai : forme d'avant citée, rien
  d'affaibli. J3-53 (3) : la Bouche connue, cartes `['citerne', 'bouche']` : citée. J3-53 (6) : le front posé en tissu
  organe (98 h) : cité. A1 (8) : deux lignes ajoutées. Fumée de mutations-e4 : 12 → 26, citée. Organes-e4b, plancher :
  `deepEqual(A.cibles, T.cibles)` devient « sous 0,8 là où le témoin vise moins de 0,75, sur 4 cellules au moins » parce que
  fu × 1,2 change l'entretien de la Citerne : citée ; l'objet de l'essai (aucun plancher sans soin) reste gardé (M13 prise).
- **Règles.** Aucune règle neuve hors décision : bouche dans `NOTIONS_ACTE_II` (98 k adopte la Bouche) ; plancher sous
  soin seul (98 g) ; tissu organe (98 h, § 31) ; Citerne hors chargeur (98 j) ; facteurs fu, absorption, paroi (§ 31,
  l. 1697 et 1700). La paroi de la Bouche entre aussi dans la division de la perte au contact (la même variable
  `paroi`, décision 71 du J2) : c'est la paroi du § 14, conforme. Les « effets refaits en fin de pouls » ne sont pas
  neufs : `majSitesOrgane` appelait déjà `refaireOrganes` à 17c3cbe.
- **ρ_src.** Le sens des arêtes est juste : `arete(monde, i, d)` vaut 4i + d/2 pour d pair (i la possède) et Qm[e] =
  lissé de g·(φ_i − φ_j) (veines.js), positif de i vers j ; les directions impaires sont les opposées des paires (VX, VY de
  monde.js). Une diagonale fermée remet ses champs d'arête à leur défaut (`fermerCoins`) : pas de Qm périmé.
- **Données, écran.** Aucun fichier de lieu, aucune lecture de l'état logique par l'écran (aucun fichier d'interface).
- **Relevés.** Ceux du rapport sont retrouvés au chiffre près (§ 1) ; aucun n'est inventé ni recopié d'un autre lot.
- Aucun nom de personne ni d'appareil dans le diff.

## 4. Mutations à moi (copie /tmp/ce4b-mut, une à la fois, organes-e4b et organes ; CB2 aussi perissable-p, laborantin-acte2, lieux-acte2)

`nice -n 19 node <scratchpad>/ce4b/mutations-ce4b.mjs /tmp/ce4b-mut` : 41,5 s réel (sous charge).

| Mutation | Fichier | Résultat |
|---|---|---|
| CB1, signe : ρ_src, sens du flux entrant inversé (`signe` permuté) | structures/scores.js | prise, 1 sur 22 (J3-53 (scores ; 98 a)) |
| CB2, ordre : le point d'appel `tauxPerte` (antibiotique) avant la Citerne dans `perteComposee` | tissu.js | **survit**, 0 sur 40 (m2) |
| CB3, oubli d'état : `fu` non remis à 1 au refaire des organes | organes/sites-organe.js | **survit**, 0 sur 22 (m1) |
| CB4, oubli d'état : `estMarquee` non remise à 0 | organes/sites-organe.js | prise, 3 sur 22 (matière Bouche et Citerne, J3-53 (5), …) |
| CB5, oubli : les cellules sur gisement comptées receveuses de ρ_src | structures/scores.js | prise, 1 sur 22 (J3-53 (scores ; 98 a)) |
| CB6, oubli d'état : `absorption` non remise à 1 | organes/sites-organe.js | **survit**, 0 sur 22 (m1) |

Les survivantes ne sont pas équivalentes (§ 5).

## 5. Défauts (tous mineurs)

**m1. Le retour à 1 des facteurs fu et absorption, quand un organe cesse, n'est gardé par aucun essai.** CB3 et CB6
survivent. Le code est juste : `sonde-reset.mjs` (disque de l'acte II, une Bouche et une Citerne actives de 20 cellules,
puis leur tissu rendu à l'ordinaire et `refaireOrganes`) : fu 1,3 et 1,2, absorption 1,5, puis 1 partout ; sous CB3 et
CB6 ensemble, fu reste 1,3 et 1,2 et l'absorption 1,5 après deux refaires. J3-53 (5) (« étiolé … il n'agit plus au tic
suivant ») n'est essayé que sur la perte de la Citerne (M10). Attendu : un essai (étiolement ou perte du tissu organe)
qui lit l'entretien d0 et l'absorption de la Citerne et de la Bouche après l'arrêt.

**m2. La composition Citerne puis antibiotique n'est gardée par aucun essai.** CB2 survit sur organes, organes-e4b,
perissable-p, laborantin-acte2 et lieux-acte2. Le code compose comme l'ancienne `tauxPerteCiterneEtAntibiotique` (lot E4) :
`sonde-ordre.mjs` (Citerne active, point d'appel × 3 sur P) : 0,0255 = 0,0085 × 3 sur une cellule de Citerne, 0,0522
ailleurs ; sous CB2, 0,0085 (l'antibiotique perdu). Carmin (Citerne) et un lieu du laborantin peuvent se croiser.
Attendu : un essai de la cellule de Citerne sous antibiotique.

**m3. modele.md dit la perte de la Citerne liée à la notion ; le code la lie à l'existence d'une Citerne active.**
modele.md § 3.21 : « `perteComposee` de tissu.js, dès que la notion `citerne` est ouverte et sans point d'appel » ;
`perteComposee` ne lit aucune notion (`O.nCiterne > 0`). L'écart 3 de lot-e4b.md le dit bien (une Citerne active garde
son effet si la notion se ferme ensuite), mais le document de référence ne le dit pas. Attendu : la phrase de modele.md
alignée sur le code, ou l'écart porté au directeur s'il veut la lettre « suit la notion ».

## 6. Au directeur

- **98 a, la marge.** Le seuil tient sur les graines 1 à 10 (9 sur 10). Sur les graines 11 à 30 (`verif-src.mjs`, même
  scène), 16 sur 20 ont un site mûr avant 3 000 tics (13, 19, 22, 23 sans ; la graine 28 mûrit au tic 2 999) : 25 sur 30
  en tout. La marge est mince ; le rejeu prévu à L3 avant J3-54 la jugera.
- **98 g.** L'essai est sur la scène de référence, pas sur un disque (écart 1 déclaré) ; la règle est gardée (M13).
- m1 à m3 : à corriger avant Carmin (R2), qui offre la Citerne : deux essais (m1, m2), une phrase (m3).
- Les propositions de lot-e4b.md § 6 (Citerne C × 4, lot E4c, notion bouche, effets en fin de pouls) restent à trancher.

## 7. CI

Runs de 1d7dadf : 49090209120 (poussée, job 151004757227) et 49090212807 (job 151004767081), workflow Vérification,
conclusion « failure ». Journaux relus par `gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs` et recomptés :
dans chacun, `# tests 1971`, `# pass 1965`, `# fail 6`, et les six `not ok` sont ceux de la dette, n° 421, 422, 535, 537,
538 et 1867, comme au conteneur. L'échec du run est celui de la dette ; rien d'autre.

## 8. Commandes

```
git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-e4b 1d7dadf
git -C /home/user/plasmode-j3 worktree add --detach /tmp/ce4b-mut 1d7dadf
cd /tmp/contre-e4b && time nice -n 19 npm test ; nice -n 19 npm run verifier
nice -n 19 node tools/sondes/maturite-e4b.mjs --seuils=0.4,0.3 --json
nice -n 19 node <scratchpad>/ce4b/verif-src.mjs /tmp/contre-e4b [graines]
nice -n 19 node tools/sondes/mutations-e4.mjs /tmp/ce4b-mut --json ; node tools/sondes/mutations-e4.mjs /tmp/contre-e4b --verifier --json
nice -n 19 node <scratchpad>/ce4b/mutations-ce4b.mjs /tmp/ce4b-mut
node <scratchpad>/ce4b/sonde-reset.mjs <copie> ; node <scratchpad>/ce4b/sonde-ordre.mjs <copie> ; node <scratchpad>/ce4b/sonde-matiere.mjs <copie>
nice -n 19 node tools/sondes/scores-e4.mjs --graines=7,8 --tics=6000
node tools/verif-j3.mjs --taches ; node tools/verif-j3.mjs --registre --cahier <cahier du J3>
gh api repos/drake-calahan/plasmode/actions/runs/<id>/jobs ; gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs
```
