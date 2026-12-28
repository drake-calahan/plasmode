# Contre-épreuve du lot L3, tâche 1 (Carmin, relevé et données)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot L3. Copie propre : `git worktree add --detach /tmp/contre-l3-1
32f3009` ; copies jetables à `32f3009` (mutations) et à `fa9a0a1`, puis `001673f` (essais vus en échec). Toutes retirées à la
fin. Conteneur à 4 cœurs partagés avec la file du J4, `nice -n 19`, au plus deux processus lourds : **toutes les durées sont
sous charge**. Cahier lu : § 0.31 (décision 144 b : L3 en quatre tâches après E4c), § 0.30 à § 0.9, § 0.8, § 7, § 8 ;
partie 4 § 3.1 (Lieu 5, Carmin), § 2.2 (laborantin), § 5 (J3-60, J3-64, J3-70, J3-71, J3-80, J3-84), § 8.1 et § 8.2.

**Verdict : tenu.** Chaque point que la tâche porte est reproduit. Trois défauts mineurs restent (§ 3). Il n'y a ni bloquant
ni majeur.

## 1. Ce qui est rejoué

| Point | Commande | Résultat |
|---|---|---|
| Suite complète | `nice -n 19 npm test` à 32f3009 | 2 547 essais, 2 541 passent, 6 échouent : n° 522, 523, 642, 644, 645 et 2341, les six de la dette nommée. Aucun intermittent R2. 32 min 55 s réel, sous charge. Le n° 528 (`tests/criteres-j3.test.mjs`, décision 66) passe : l'auteur n'avait pas relancé la suite après sa correction, c'est fait ici. |
| Vérification en CI (push de j3) | `gh api …/actions/runs/50489364887/jobs` puis `…/actions/jobs/155788391545/logs` | job `verifier` sur 32f3009 : « # tests 2547 », « # pass 2541 », « # fail 6 », les mêmes six numéros. Il est en échec comme les runs de 00d88de, 483fe48, a18a5ac et 5543d0a (la dette). Aucun run d'essais ni de batteries depuis le lot. |
| Vérificateur | `nice -n 19 npm run verifier` | code 0. Il affiche « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » et « vérification : 230 fichiers, syntaxe correcte ». |
| Registres | `node tools/verif-j3.mjs --taches` ; `--registre` ; `--criteres-md` | `--taches` : ok, aucune violation ; attente « L3-1 : aucune contre-épreuve inscrite », levée par ce rapport. `--registre` : ok, 114 critères. `--criteres-md` rend `criteres.md` à l'identique (`git status` vide). |
| Données (J3-60) | script : bloc JSON du § 3.1 extrait du cahier, comparé à `carmin.json` (`deepStrictEqual`) | égalité, hors `observateur`. `observateur` = le JSON commun du § 2.2 sans `abri`, comme `dedale.json` (E1). |
| Phrases de nécessité | `revision3.md` l. 802 et 803 (travail/conception/revision3/) | les deux phrases de la ligne `carmin` de `notions.json` sont mot pour mot celles de la conception. |
| Places de C2 (levier 3) | `node tools/verif-carmin.mjs --places` et un calcul à part | (46, 92) 42,44 ; (43, 88) 37,44 ; (40, 84) 32,45 ; (38, 80) 28,02 ; un pas 4 donnerait (35, 76) à 23,02 cellules du départ, plus près que C1 (25,08). Reproduit (E7). |
| Verdict et levier sur le relevé | `node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-1.jsonl` ; `--prochain` (même relevé) | code 2 dans les deux cas, avec « il faut les graines 1 à 10 du Scripté complet (J3-64), une fois chacune », comme le rapport l'annonce. |
| Relevé rejoué | `nice -n 19 node tools/verif-carmin.mjs --variante novice --graines 5-5` et `--variante naif,aleatoire --graines 1-2` | les 5 lignes sont identiques à celles de `verif-carmin-l3-1.jsonl`, au champ près (hors `secondes` et `essai`). Le novice, graine 5, finit à 89,86 P avec C1 61,2 et C2 62,8 : la défaite tient à 0,14 P du seuil de 90 (D3). |
| Relevé recompté | script sur les 50 lignes | 0 victoire. Causes : inerte plusDeCoeur 7 et plusDeCellule 3 ; naïf stockInsuffisant 10 ; aléatoire 3, 4 et 3 ; expert 9 et 1 ; novice 10. Stock médian : naïf 32,5, expert 37,5, novice 37,8 ; maximum 89,9. Aucune Citerne active, aucun raid, aucun antibiotique. Calcul 557,7 s ; écart de matière 2,7·10⁻¹⁴. Sur 164 rondes, la vitesse vaut la portée gagnée / 3 et le revenu de la ronde vaut la moyenne de ses 30 pouls ; aucun revenu de P négatif. Seule exception : le § 6 D2 (m3). |
| `stockCompte` en lecture seule | script : même partie jouée par `jouerCarmin` (qui appelle `stockCompte`, `tableauDeBord`, `matiere`) et par une boucle nue | même empreinte : naïf, graine 3, 3 700 tics (2328258763) ; novice, graine 5, 2 400 tics (2176375841). |
| Essais avant le code | copie à fa9a0a1 (ni `carmin.json` ni `verif-carmin.mjs`) : `node --test tests/verif-carmin.test.mjs` ; `--test-name-pattern=Carmin tests/lieux-acte2.test.mjs` | « Cannot find module … tools/verif-carmin.mjs » ; les 4 essais de Carmin échouent (`not ok` 2 à 5). Copie à 001673f : la fumée de `mutations-l31` échoue sur « Cannot find module … mutations-l31.mjs ». |
| Ordre des commits | `git show --stat` sur fa9a0a1, 15b4cc9, 001673f, 03dc5d6, 32f3009 ; `git diff --numstat 00d88de 32f3009 -- tests/` | fa9a0a1 ne contient que des essais. 15b4cc9 contient les données, le code, l'outil et le registre des recalages. 001673f ne contient que des essais. 03dc5d6 contient la sonde, plus l'en-tête en commentaire de l'essai. 32f3009 ne contient que des documents. Dans `tests/`, 114 + 22 + 304 lignes ajoutées et 0 retirée : aucun essai affaibli, renommé ni retiré. Les 5 messages finissent par les deux lignes exigées. |
| Mutations de l'auteur | `nice -n 19 node tools/sondes/mutations-l31.mjs /tmp/contre-l3-1-mut` ; `--verifier` sur la copie propre | **16 sur 16 prises**, aux mêmes comptes que lot-l3-1.md § 5.3 : V1 2/11, V2 3/11, V3 3/11, V4 à V7 1/11, V8 2/11, V9 et V10 1/11, O1 2/11, D1 à D5 1/5. 1 min 43 s réel, sous charge. `--verifier` : chaque motif une fois, code 0. |
| Leviers au registre (J3-84) | `docs/v2/j3/recalages.md`, tableau « Leviers » ; essai verif-carmin (1) | 5 lignes `carmin`. 1 à 3 sont des données sans décision à attendre, chacune changeant ses seules clés. 4 est marqué « (directeur) » et renvoyé « au directeur ». 5 est renvoyé « au directeur ». Conforme au § 8.2 : `raids.desRonde` est une règle. |

## 2. Lecture du diff

- **Données.** `carmin.json` est le JSON du § 3.1. Le seul changement est l'observateur, pris tel quel au § 2.2 (Choix du
  cahier, sans `abri`, comme au Dédale). Aucune donnée de lieu n'est changée sans décision. Les leviers ne sont pas joués :
  `objectif.quantite` vaut 100, `plafond` 3, C2 est en (46, 92) et `raids.desRonde` vaut 3.
- **Règles.** Il n'y a aucune règle neuve dans `src/logique`. `stockCompte` relit le compte de l'objectif `stock`
  (`marquerCorps`, `stockMarque`). Sa part en Citerne est filtrée sur `FACTEUR_C_CITERNE`. Elle n'écrit que le travail de
  l'évaluation, ce que l'empreinte inchangée confirme (§ 1). Les lectures de l'outil, S*, « ≤ 85 P » comme condition,
  trois pas au plus, vitesse et largeur, sont toutes déclarées **Choix** et renvoyées au directeur (D3 à D8). Aucune
  n'agit sur le jeu.
- **Écran.** Aucun fichier de `src/interface` ni de `src/jeu` n'est touché. Rien ne lit l'état logique par l'écran.
- **Numérotation.** Les événements de la partie portent le numéro du lieu : sur naïf, graine 1, on lit `gisementAtteint
  {numero: 7, x: 20, y: 32}` au tic 529, puis `{numero: 8, x: 46, y: 92}` au tic 3 539. Les champs du monde
  (`populationColonie`, `gisementTenu`) portent le numéro du lieu + 1. L'outil suit ces deux règles partout, sauf pour
  `c2Revele` (m1).
- **Relevé.** Il a le même contenu et les mêmes empreintes que ceux que je rejoue. Rien n'y est inventé ni recopié.

## 3. Défauts

### m1 (mineur) : `c2Revele` est toujours nul

- **Où.** `tools/verif-carmin.mjs` l. 231 : `e.gisement === C2 + 1`. Or l'événement `gisementRevele` de la partie porte
  le numéro du lieu.
- **Reproduction.** Sur naïf, graine 1, la partie publie `{"type":"gisementRevele","gisement":8,"org":1}` au tic 3 089.
  Pourtant, `jouerCarmin({ graine: 1, variante: 'naif', duree: 3600 }).c2Revele` vaut `null`. Les 50 lignes du relevé
  portent `c2Revele: null`, alors que C2 est atteinte dans 22 d'entre elles.
- **Portée.** Le champ est publié et l'en-tête de l'outil le décrit (« gisementRevele de C2 au joueur ») ; lot-l3-1.md
  § 1.4 le compte au relevé. Mais il n'est pas dans la liste des événements mesurés de J3-80, et aucun verdict ne le lit.
- **Attendu.** `e.gisement === C2`, avec un essai qui le vérifie sur une partie où C2 se révèle. À faire à la tâche 2.

### m2 (mineur) : six mutations à moi survivent à tous les essais

Chaque mutation est appliquée seule dans la copie jetable, puis `node --test tests/verif-carmin.test.mjs` est lancé. C'est le
seul fichier d'essais qui joue `jouerCarmin`. Les trois autres qui nomment `verif-carmin` n'en lisent que des chemins ou
des lignes fabriquées.

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| M1 | signe | `pouls.revenuP.push(eP - xP)` au lieu de `xP - eP` | 0 sur 11, survit |
| M2 | ordre | le levier 3 avant le levier 2 : condition du 2 complétée par `&& !(D.c2Prise > SEUIL_C2_PRISE + 1e-12)` | 0 sur 11, survit |
| M3 | oubli d'état | `porteeAvant` pas mis à jour à la fin de ronde : la vitesse lit la portée de départ | 0 sur 11, survit |
| M3b | oubli d'état | `rP`, `rS` pas mis à jour : le revenu des rondes 2 à 4 se cumule | 0 sur 11, survit |
| M4 | numérotation | `c1Atteint` lu sur `e.numero === C1 + 1` | 0 sur 11, survit |
| M5 | numérotation | `c2Tenu` lu sur C1 (`gisementTenu(monde, org, C1 + 1)`) | 0 sur 11, survit |

Raisons :
- L'essai (2) bis ne joue qu'une ronde, sous l'inerte, qui n'extrait rien. Le revenu y vaut 0 et `-0 === 0` : M1, M3 et M3b
  passent.
- Aucun essai ne vérifie le sens des événements ni `c2Tenu` sur une partie jouée : M4 et M5 passent.
- L'essai (5) ne place jamais l'antibiotique et C2 prise dans le même essai : M2 passe. L'ordre « dans cet ordre » du § 3.1
  n'est donc gardé qu'entre les leviers 1 et 2 (V6).

Le code d'aujourd'hui est juste. Je l'ai lu, et le relevé recompté le confirme : vitesses, revenus et numérotation sont
cohérents, et aucun revenu n'est négatif. Mais M2 et M5 touchent le choix du levier (J3-64, J3-84), que la tâche 2 va
appliquer.

**Attendu, avant le premier `--prochain` joué de la tâche 2** :
- une partie d'au moins deux rondes qui extrait du P (le naïf, 3 610 tics : revenus positifs, vitesse et revenu de la
  ronde 2 relus) ;
- les événements comparés aux `gisementAtteint` publiés ;
- `c2Tenu` sur une scène où seule C2 est tenue ;
- un essai fabriqué où l'antibiotique (> 30 %) et C2 prise (> 50 %) manquent ensemble : il doit rendre le levier 2.

### m3 (mineur) : des comptes inexacts au § 6 D2 de lot-l3-1.md

**Écrit** : « le site mûr qui offre la Citerne arrive avant 6:00 (tic 3 600) dans 10 parties sur 10 sous le naïf (médiane
tic 2 159), 10 sur 10 sous l'expert (2 759), 9 sur 10 sous le novice (2 519) ». Le rapport final ajoute « aléatoire 7/10 ».

**Recompté sur le relevé**, `siteMurCiterne` avant 3 600 :

| Automate | Avant 3 600 | Hors délai |
|---|---|---|
| naïf | 10 | — |
| expert | 9 | graine 8, au tic 4 139 |
| novice | 8 | graine 8 au tic 3 719 ; graine 3 jamais |
| aléatoire | 6 | graine 6 au tic 3 899 |

Les comptes écrits sont ceux des parties où le site vient, à n'importe quel moment, et les médianes portent sur ces mêmes
parties. La conclusion du D2 tient pour la plupart des parties : ce qui manque est le vote de la Citerne, pas le site. Mais
la mesure donnée au directeur doit être corrigée.

### Notes

- **n1.** Le commit de la sonde (03dc5d6) modifie aussi l'en-tête de `tests/verif-carmin.test.mjs`. Ce sont des
  commentaires seulement, qui nomment V5 et V10 : aucun essai n'est changé.
- **n2.** Rien dans cette tâche ne mesure J3-64, J3-70 ni J3-71 : le Scripté vient de la tâche 2, comme le rapport le
  dit. Le registre range J3-64 et J3-71 « en cours » et garde Carmin « a faire » sous J3-71. Il est cohérent avec
  `tests/criteres-j3.test.mjs`, qui passe.

## 4. Points renvoyés au directeur par l'auteur, et mon avis

| Point | Avis |
|---|---|
| D1, D5 à D8 | Les mesures citées sont reproduites (places de C2, champs du relevé). |
| D2 | Les comptes sont corrigés au m3. Le constat qui fonde la proposition reste vrai : 0 Citerne active sur 50 parties, et le site mûr vient avant 6:00 dans 33 des 40 parties d'automates qui jouent. |
| D3 | Reproduit : le novice, graine 5, sans Citerne, finit à 89,86 P avec ses deux colonies au-dessus de 60. Avec un plancher de 90 P au levier 1, cette partie perd de 0,14 P seulement. La marge de J3-71 (`sansCiterne` doit perdre) est donc à mesurer sur le Scripté avant tout levier 1. |
| D9 | Reproduit : aucun automate ne vote la Citerne, et aucun raid n'a lieu. |
| D10 | Reproduit : m3 de contre-e4c-b n'est pas traité par cette tâche, et n'avait pas à l'être (L3-1 ne touche pas ces lectures). Aucune décision du cahier ne l'impose avant L3. |

## 5. Verdict

**Tenu.** Les points portés sont reproduits :
- J3-60, ligne de Carmin : données, notions, 4 essais vus en échec puis passants ;
- l'outil de J3-64 : 11 essais, refus de code 2 sans Scripté, `--verdict`, `--prochain`, `--places` ;
- les leviers au registre (J3-84) ;
- le relevé sur 10 graines avec sa commande : 5 lignes rejouées à l'identique ;
- l'ordre des essais et du code ;
- la sonde : 16 sur 16 ;
- les registres ;
- `npm test` : seulement les six de la dette, vu aussi en CI ;
- `npm run verifier` : code 0.

Restent les mineurs m1 (`c2Revele` nul), m2 (six mutations survivantes, à couvrir avant le premier levier joué) et m3
(comptes du D2). Ils sont à corriger à la tâche 2 du lot L3, essais d'abord.
