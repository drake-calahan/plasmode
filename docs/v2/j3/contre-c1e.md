# Contre-épreuve de la tâche C1e du J3 (C1-8, décisions 80 et 81 b, c)

Agent des contre-épreuves, qui n'a écrit aucun commit de C1e. Copie propre : `git worktree add --detach /tmp/contre-c1e
d78e196` ; copies jetables à part, dans le scratchpad de la session, dossier `contre-c1e` (`w-avant`, promenée de commit en
commit : c1a4b50, e918a6e, a6af18d, 8284c54, d7398f9, 74bb5cc ; `w-mut` à d78e196 pour les mutations ; `w-6504` à
6504be4 pour les sondes de C1b), une mutation à la fois, remise à l'état commis (`git checkout -- .`) après chacune, toutes
retirées à la fin. Toutes les durées sont **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds) et
ne font pas verdict. Pièces lues : § 0.13 (décisions 80 à 83) et § 0.12 (décision 77) du cahier du J3, J3-01 à J3-04
(partie 1 § 3) ; lot-c1.md § 14 et ses errata ; contre-c1d.md (m1) ; le diff e918a6e..d78e196 ligne à ligne. Aucun run de
CI dans C1e (budget.md : 0) : aucun journal à recompter. Mes sondes (`ma-sonde.mjs`, `alloc-tissus.mjs`, `muter.py`)
sont au scratchpad, dossier `contre-c1e` ; leur rôle est dit en annexe.

**Verdict : tenu.** Chaque critère porté par C1e est reproduit, avec mes commandes et une sonde à moi : le jugement (1')
(5 gaines sur 21 aux tics 599, 899 et 1 199, sous (i) comme sous la règle de C1b, et encore tenu sous le périssable, à
d'autres graines et avec les exploratrices) ; les essais vus en échec avant leur code (3 sur 6, 2 sur 3) ; la règle écrite
égale à la copie (i) de e918a6e (`diff` vide) ; Dmax par organisme sans allocation (0 octet par passage) ; les sondes de
C1b égales à leurs originales (5 sur 5) ; les deux dérives et leurs commits ; les six mutations de l'auteur, prises.
Aucun défaut bloquant ni majeur. **Quatre mineurs (m1 à m4)** : mes trois mutations (signe, ordre, oubli d'état)
survivent aux 27 essais de J3-04, sans changer aucune mesure des scènes de la sonde de la gaine (modes tout, bande et disque3) ; et, à la tête, la garde m1 de contre-c1d
ne joue plus la branche « c1b » de gaine-candidat.mjs, où les deux mutations de contre-c1d survivent.

## 1. Suite, vérificateur, registres, branche

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète à d78e196 | `nice -n 19 npm test` (dans /tmp/contre-c1e) | 1 704 essais, 1 698 réussis, 6 échecs, exactement la dette nommée : 350 (coupe de tronc contournée), 351 (vraie boucle), 449 (exploration clairsemée), 451 et 452 (famines du tiers lointain, graines 1 à 5 et 1 à 20), 1612 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun échec R2. 13 min 38 s réelles, 37 min 58 s de processeur, sous charge | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 (« vérification : 193 fichiers, syntaxe correcte ») | tenu |
| Essais de J3-01 à J3-04 | `nice -n 19 node --test --test-concurrency=1 tests/<f>.test.mjs` | perissable-p 6/6, tissu-types 13/13, changement-type 18/18, tissus-passifs 27/27 : les comptes inscrits à criteres.json | tenu |
| J3-111 avant ma ligne | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et C1-8 (« aucune contre-épreuve inscrite ») ; excusées 09a7fe2 (69 f) et 7ece9fa (74 a) | tenu |
| J3-114 | `node tools/verif-j3.mjs --registre` | `ok` vrai, 114 critères (5 « passe », 4 « en cours », 105 « à faire ») | tenu |
| Tête poussée | `gh api repos/drake-calahan/plasmode/branches/j3 --jq .commit.sha` et `git ls-remote origin j3` | d78e196a9c63… = tête locale | tenu |
| Messages de commit | `git log --format=%B e918a6e..d78e196` | 6 commits, titres « v2 : », chacun fini par les deux lignes demandées ; aucun autre identifiant de modèle dans les messages ni dans le diff (`git diff e918a6e d78e196 \| grep -i opus` : rien) | tenu |

## 2. Essais d'abord (historique)

Ordre lu dans `git log -p e918a6e..d78e196` : 677a851 (essais seuls : tests/outils-diagnostic) → c1a4b50 (outils seuls) ;
46eff3c (essais seuls : tests/tissus-passifs) → 5427567 (code : tissu.js, parametres.js, modele.md, gaine-candidat.mjs) ;
2ea1096 (un essai seul, après le code, écart 1 déclaré au § 14.7) ; d78e196 (documents). Lignes retirées des essais :
deux imports étendus (`cpSync`, `pathToFileURL`) et une ligne d'en-tête de tissus-passifs réécrite avec la décision 80 ;
aucun essai affaibli, renommé ni retiré.

| Commit | Rejoué | Constat | Verdict |
|---|---|---|---|
| 46eff3c sur c1a4b50 | copie `w-avant` à c1a4b50, `git checkout 46eff3c -- tests/tissus-passifs.test.mjs`, `--test-name-pattern="décision 80"` | 6 essais, 3 échecs : \|Qm\| (« types 6,6,6,6,6,6,6,6,6 »), seuil relatif (même message), retour d'une gaine ; plancher, Dmax par organisme et jugement (1') passent (gardes de ce que la règle doit tenir, déclarées) | tenu |
| 677a851 sur e918a6e | copie à e918a6e, `git checkout 677a851 -- tests/outils-diagnostic.test.mjs`, motif `disque3\|m1 de contre-c1d\|tissus-c1b` | 3 essais, 2 échecs : disque3 « expected 0, actual 2 » ; tissus-c1b « Cannot find module …/tools/sondes/tissus-c1b.mjs » ; l'essai m1 passe (garde sur l'outil commis, déclarée) | tenu |
| 5427567 + l'essai de 2ea1096 | copie à c1a4b50 portée à l'arbre de 2ea1096 | tissus-passifs 27/27 : l'essai d'après le code passe sur le code, comme dit | tenu |

## 3. Lecture du diff

- **tissu.js** : `qG[i]` reçoit le plus fort D des arêtes de la cellule vers ses voisines de l'organisme, `dmax` le plus
  fort de l'organisme ; après la boucle, `qG` est multiplié par 1/max(dGaine ; dmax/diviseurGaine). `dmax` est un scalaire
  remis à 0 pour chaque organisme ; aucun tableau neuf ; le terme en Qm0 et `iQ` sont ôtés. L'entrée (`qG > 1`), la qualité
  des voisines, les priorités et le retour ne changent pas. Conforme à la lettre de la décision 80.
- **parametres.js** : `qmGaine` ôté, `diviseurGaine: 4` ajouté. Pas une donnée de lieu ; conséquence directe de la
  décision 80 (le seuil Dmax/4 et la condition |Qm| ôtée sont dans son texte). Aucune autre valeur ne change.
- **modele.md** : le paragraphe des tissus passifs dit la règle de la décision 80. Juste.
- **gaine-candidat.mjs** (dans le commit de code, écart 2 déclaré) : une seconde base « 80 » reconnue ; voir m4.
- **gaine.mjs** (mode disque3) : la scène est celle de la décision 80 (disque de rayon 3 centré en (15, 15), 29 cellules,
  gisement de S et de P de rayon 1, 200 par cellule, 1 200 tics, aucune étape d'essai), avec les conventions des scènes
  dessinées de J3-04 (m = 1, stocks à 1, sans périssable ni exploratrice). Ces conventions sont un choix de scène ; ma
  sonde montre que le jugement n'en dépend pas (§ 4).
- **tissus-c1b.mjs** : les cinq sondes de C1b, leur chemin de dépôt devenu argument.
- **Documents** : les errata sont datés et placés sous les paragraphes visés ; le corps des § 10 à 13 ne change pas. Les
  chiffres du § 14 que j'ai rejoués sont égaux à mes sorties (tableau du § 14.2, Dmax compris, au centième ; § 14.4 ;
  § 14.6). Aucune lecture de l'état logique par l'écran (aucun fichier d'interface touché), aucune donnée de lieu.

## 4. Critères et mesures rejoués

| Critère porté | Commande (à moi ou de l'auteur) | Constat | Verdict |
|---|---|---|---|
| Décision 80, jugement (1') sous (i) | `nice -n 19 node tools/sondes/gaine.mjs /tmp/contre-c1e disque3` | 29 cellules puis 21 dès le tic 299 ; gaines 0, puis 5 à chaque échantillon ; « jugement (1') : tic 599 : 5/21 ; tic 899 : 5/21 ; tic 1199 : 5/21 : tenu » ; greniers 12 dès le tic 599 | tenu |
| Le même sous la règle de C1b | la sonde de la tête sur la copie à c1a4b50 | sortie égale ligne à ligne (`diff` vide, 14 lignes) : (1') ne départage pas les deux règles (§ 14.8 point 1, reproduit) | tenu |
| (1') par ma sonde, sans celle de l'auteur | `nice -n 19 node ma-sonde.mjs /tmp/contre-c1e base perissable graine2 graine3 structures explo` | base, graines 2 et 3, structures : 5/21 aux trois tics, condition seule (une arête au-dessus de max(25 ; Dmax/4), avant l'inhibition) 5 ; **sous le périssable** : 5/21 (Dmax 44, 38, 43) ; **avec les exploratrices** (le disque pousse) : 13/38, 15/44, 14/44 : tenu partout | tenu |
| (i) dans le code = la copie (i) de e918a6e | copie à e918a6e réécrite par `node tools/sondes/gaine-candidat.mjs <copie> i` (base « c1b ») ; `gaine.mjs … tout --sans-structures` et `… bande` contre la tête | `diff` vide pour les deux (43 et 30 lignes) ; disque3 de la copie : même jugement. Bande nourrie : 6 gaines à 10 échantillons, 7 à 20, aucun grenier ; Éveil : colonne c1 de 21/45 (46,7 %) à 13/71 (18,3 %) | tenu |
| Dmax par organisme, sans allocation | `node --expose-gc --no-concurrent-recompilation alloc-tissus.mjs <r>` (disque3 au tic 600, 6 000 passages de chauffe, mesure de l'espace jeune) | 3 360 octets pour 1 000 passages, 3 360 pour 10 000, 3 360 pour une boucle vide : 0 octet par passage ; e918a6e : 3 360 aussi | tenu |
| Sondes de C1b versées (81 b) | les cinq originales du scratchpad (`c1b`, chemin remplacé par la copie) contre `tools/sondes/tissus-c1b.mjs <w-6504> <mode>` sur 6504be4 | `diff` vide pour j304, grenier, grenier2, blocage, blocage2 ; chiffres du § 10.5 retrouvés (demande 179, cuirasses 310 ; Q 0,217 à 0,260 ; 8/8 gaines au tic 300, D max 424,5 ; organes 134 et 142 ; 0,998267) ; à la tête : cuirasses aux fronts de 2, 3 et 5 colonnes, 6/8 gaines, organes 150 et 162 et chantier/manque 0 (§ 14.4) | tenu |
| Dérives du § 12.11 (81 c) | `tools/sondes/paiement-p.mjs <copie> front --json` et `tools/sondes/grenier.mjs <copie> scenes --json` à a6af18d, 8284c54, d7398f9, 74bb5cc, e918a6e | cuirasses [328,329,…] à a6af18d, [328,328,…] dès 8284c54 ; hors absorption au plus 2 260 jusqu'à d7398f9, 2 230 dès 74bb5cc, avec 4 greniers réels, le premier au tic 2 649 ; égal à e918a6e. Le tableau du § 14.6 est juste | tenu |
| Errata 12.6, 12.10 point 5, 12.11, 10.5, 13.6 | lecture de `git show d78e196 -- docs/v2/j3/lot-c1.md` | présents, datés, sous les paragraphes visés ; disent ce que la décision 80 et la 81 c demandent | tenu |
| m1 de contre-c1d (décision 80) | outil muté, essai « m1 de contre-c1d » joué sur une copie de e918a6e (base « c1b ») portant l'essai et l'outil de la tête | sans mutation : passe ; branches du seuil permutées : échoue ; Dmax au niveau du module : échoue (les deux, comme l'auteur le dit au § 14.5) ; à la tête, voir m4 | tenu (m4) |
| Lot C1 fermé, registre | `verif-j3 --registre`, criteres.json, criteres.md | J3-01 à J3-04 « passe », valeurs égales à mes comptes d'essais (6, 13, 18, 27) ; mutations nommées de J3-01 rejouées à moi : (a) chantier oublié, 2 échecs ; (b) trésor oublié, 1 échec ((c) et (d) prises à contre-c1a.md § 4) | tenu |

## 5. Mutations

Dans la copie `w-mut` (d78e196), une à la fois, `nice -n 19 node --test --test-concurrency=1 tests/tissus-passifs.test.mjs`
(27 essais), sauf mention ; puis, pour celles qui survivent, la sonde de la gaine (`tout --sans-structures`, `bande`,
`disque3`) comparée à la tête ; la sonde lit bien la copie (Dmax/2 y change 26 lignes de `tout`).

| Mutation | Origine | Essais qui échouent | Verdict |
|---|---|---|---|
| terme en Qm remis (\|Qm[S]\| > 0,1 fait gaine) | auteur, rejouée | 1 (« \|Qm[S]\| > 0,1 ne fait plus gaine ») | prise |
| Dmax déclaré une fois pour tous les organismes | auteur, rejouée | 1 (« Dmax se lit par organisme ») | prise |
| seuil min(25 ; Dmax/4) | auteur, rejouée | 14 | prise |
| diviseurGaine 2 | auteur, rejouée | 1 (l'essai de 2ea1096) | prise |
| q non divisé par le seuil | auteur, rejouée | 6 | prise |
| plancher de 25 ôté | auteur, rejouée | 11 | prise |
| **signe** : entrée en gaine à `qG ≥ 1` (D ≥ seuil) au lieu de `qG > 1` | à moi | 0 sur 27 ; 0 sur 20 à e918a6e (déjà là sous C1b) ; mesures inchangées | **survit** (m2) |
| **ordre** : chaque cellule divisée au fil de la boucle par le seuil du Dmax vu jusqu'à elle (Dmax de l'organisme lu avant d'être complet) | à moi | 0 sur 27 ; mesures inchangées. Un essai qui pose l'arête à 200 entre les deux **dernières** cellules de la liste (autres à 30) passe sur la tête et échoue sous cette mutation (« types 6,6,6,6,6,6,6,6,6 ») : sonde non commise | **survit** (m1) |
| **oubli d'état** : `dc` part de `qG[i]` du passage précédent au lieu de 0 (tableau de travail jamais remis à zéro) | à moi | 0 sur 27 ; mesures inchangées (la valeur restée est déjà divisée par le seuil, presque toujours sous le D brut) | **survit** (m3) |
| (de plus) arêtes lues vers toute cellule vivante, non vers l'organisme seul | à moi | 0 sur 27 ; mesures inchangées (les arêtes entre organismes ne sont pas tenues par veines.js) | survit (m1) |
| outil, branches du seuil permutées, gabarit « 80 » | contre-c1d, nommée par la décision 80 | essai m1 : 1 | prise |
| outil, branches du seuil permutées, gabarit « c1b » seul | contre-c1d | 0 à la tête ; 1 sur la base « c1b » | **survit à la tête** (m4) |
| outil, Dmax au niveau du module, gabarit « c1b » | contre-c1d, nommée par la décision 80 | 0 à la tête ; 1 sur la base « c1b » | **survit à la tête** (m4) |
| J3-01 (a) chantier oublié ; (b) trésor oublié | cahier, J3-01 | tests/perissable-p : 2 ; 1 | prises |

## 6. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur).** La propriété que la décision 80 nomme, « Dmax par organisme », n'est gardée que contre un Dmax
  commun à tous les organismes. Tous les essais de la décision 80 posent l'arête la plus forte entre les premières
  cellules de la liste ; un Dmax lu avant d'être complet (mutation d'ordre) y donne le même résultat et survit. Sur les
  scènes de la sonde de la gaine (modes tout, bande et disque3), aucune mesure ne change. Reproduction : la mutation d'ordre du § 5 dans une copie de d78e196,
  puis `nice -n 19 node --test tests/tissus-passifs.test.mjs` : 27/27. Attendu : un essai où l'arête la plus forte est
  entre les dernières cellules de la liste (la sonde du § 5 le montre : il passe sur la tête, il prend la mutation).
- **m2 (mineur, d'avant C1e).** L'inégalité stricte de la règle (« D > max(25 ; Dmax/4) ») n'est pas gardée : aucune arête
  d'essai n'est posée au seuil exact. `qG ≥ 1` survit aux 27 essais, et déjà aux 20 de e918a6e. Attendu : une plaque à D = 25
  partout (q = 1 exactement) ne devient pas gaine.
- **m3 (mineur).** L'oubli de remise à zéro de `qGaine` d'un passage à l'autre survit ; presque équivalent en pratique (la
  valeur restée est divisée par le seuil), aucune mesure ne change. Attendu, si le directeur le veut : deux passages sur la
  même plaque, le second après avoir baissé toutes les arêtes sous 1.
- **m4 (mineur).** À la tête, l'essai de m1 copie src/ du dépôt, donc la base « 80 » : la branche « c1b » de
  gaine-candidat.mjs, celle qui rejoue les tableaux des § 13 et § 14 depuis une copie de e918a6e (et qui a donné la colonne
  (i) du § 14.2), n'est plus jouée par aucun essai ; les deux mutations de contre-c1d, appliquées à elle seule, survivent à
  la tête et échouent dès que l'essai tourne sur une base « c1b ». La lettre de la décision 80 (« les deux mutations de
  l'outil doivent échouer ») est tenue à 677a851 et sur la base « c1b », pas à la tête pour cette branche. Attendu : l'essai
  joue aussi une copie de src/ ramenée à la règle de C1b (par exemple tissu.js de e918a6e lu par `git show`), ou la branche
  est retirée de l'outil si les tableaux d'avant ne doivent plus se rejouer.

## 7. Au directeur (inchangé par cette contre-épreuve)

Les quatre points du § 14.8 de lot-c1.md sont reproduits pour ce qui se mesure : (1') ne départage pas (i) de la règle de
C1b ; le disque de rayon 3 a 12 greniers au tic 599 sans montage sous les deux règles. Les mineurs m1 à m4 sont des essais
ou une garde à ajouter, sans changement de règle ; aucun ne rouvre le lot C1 par lui-même. Proposition : les faire dans la
première tâche qui touche tissu.js ou les sondes (ou par décision), sans retour au lot C1.

## Annexe : mes sondes (scratchpad, dossier `contre-c1e`)

- `ma-sonde.mjs <dépôt> [base|perissable|graine2|graine3|structures|explo]` : la scène de la décision 80 posée par l'API
  de src/logique seule (creerMonde, installerRegles, creerCorps, naitre, placerCoeur, poserGisement, avancer), sans la sonde
  de l'auteur ; aux tics 599, 899 et 1 199, compte les cellules du joueur par `proprio`, les gaines par `typeTissu`, et les
  cellules dont une arête interne passe max(25 ; Dmax/4) recalculé à part.
- `alloc-tissus.mjs <dépôt>` : la même scène au tic 600, `tissusPassifs` appelé 6 000 fois en chauffe puis 1 000 (ou
  10 000) fois entre deux relevés de l'espace jeune (`v8.getHeapSpaceStatistics`), sous `--expose-gc
  --no-concurrent-recompilation`.
- `muter.py <racine> <fichier> <ancien> <neuf>` : remplace un texte trouvé exactement une fois (sinon refuse).
