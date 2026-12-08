# Contre-épreuve du lot 0a, second passage du J2 (08/12)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b,
R et E. Les contre-épreuves précédentes sont aux commits f832813 et 9e80aca ; celle-ci les remplace.

- Branche jugée : j2-corps à **aa3b720**. Base du passage : ccbe6de (j2 après la fusion des lots du premier passage).
  Commits jugés : `git log ccbe6de..aa3b720`, 50 commits, sans fusion.
- Copie propre : `git worktree add --detach /tmp/contre-j2-0a aa3b720`. Deux autres copies jetables ont servi :
  - `/tmp/contre-j2-0a-bis`, pour rejouer chaque commit d'essais et les bases ccbe6de, 4f5a265 et 9e115d4 ;
  - `/tmp/contre-j2-0a-mut`, pour les mutations ; chaque fichier y est remis en place par `git checkout`.
- Méthode : celle du § 7.1. Chaque chiffre ci-dessous vient d'une commande lancée pour cette contre-épreuve. Les scripts
  sont dans le scratchpad de la session (`c0a/s/`) :
  - `muter.sh` applique une mutation, lance les essais, puis remet le fichier en place ;
  - `attrib.sh` rejoue les fichiers en échec à ccbe6de, 4f5a265 et 9e115d4 ;
  - `grille-c.mjs` rejoue la grille de J2-01 c ;
  - `merci-ordre.mjs` et `couloir-souche.mjs` sont les sondes des défauts 5 et 6 ;
  - `budget.sh` et `biais.sh` lancent les outils du lot.

  J'ai aussi relancé telle quelle `poussee-coeur.mjs`, la sonde de la contre-épreuve précédente.
- **Toutes les mesures sont sous charge** : machine cloud à 4 cœurs partagés, `nice -n 19`, charge relevée de 2,0 à
  13,9 par `uptime`. Aucun temps ci-dessous n'a valeur de verdict.

## Verdict : **renvoyé**

Les tâches 6 à 10 sont maintenant écrites, et la plupart de leurs essais passent et mordent : Rendre (refus, branche,
fonte), la merci et Traiter, le cœur tué et le refuge, J2-13, la chauffe, les outils de budget et `releverEpisodes`.
Le lot n'est pourtant pas rendu, pour cinq raisons :

1. **`npm test` échoue sur 20 essais.** Trois sont de la dette, 17 sont hors d'elle, alors que la décision 31 n'admet
   que les quatre de la dette. 15 des 17 sont nés dans ce passage, dont 10 du seul pavage (commit 9e115d4). Le J1
   régresse : le journal de J1-01 ne se rejoue plus à l'identique, la sauvegarde du J1 ne se relit plus à l'identique,
   et J1-08 échoue.
2. **Des critères portés restent manqués, et je reproduis chaque échec** : J2-01 c, J2-01 d, J2-02 a, J2-06 (deux
   seuils), J2-08 h et J2-43 b. J2-42 n'est pas publié.
3. **Un défaut neuf du modèle.** Une Morsure tombe au premier pouls, et son couloir n'est jamais tracé, quand
   l'organisme visé ne porte pas le numéro de sa souche (défaut 6).
4. **Une de mes trois mutations passe toute la suite** : la merci évaluée après les morts du pas de contact (défaut 5).
5. **Trois défauts de la contre-épreuve précédente restent ouverts** (les défauts 4, 5 et 6 de son rapport) :
   - le reste d'une Poussée se perd à la mort de son cœur ;
   - aucun essai ne voit l'ordre des points d'Humeur en fin de ronde ;
   - aucun essai ne garde le verrou de coupe d'une rivale à la reprise.

   Leurs reproductions donnent les mêmes résultats qu'avant.

## Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `nice -n 19 npm test` (dans la copie, 5 min 36 s sous charge) | 1 058 essais, 1 038 réussis, **20 échecs**, 0 sauté, 0 à faire. Mêmes 20 noms que dans le rapport de l'auteur. |
| Vérificateur | `npm run verifier` | « vérification : 158 fichiers, syntaxe correcte » |
| Attribution des échecs | `attrib.sh` : les 15 fichiers en cause, à ccbe6de, 4f5a265 et 9e115d4 | 12 échecs dans ces fichiers à ccbe6de, 8 à 4f5a265, 19 à 9e115d4 (détail au défaut 1) |
| J2-01 c, grille | `node grille-c.mjs <copie> F S`, F de 0 à 3, souches 2 et 3 | Cellules perdues en 10 pouls, souche 2 / souche 3 : F = 0, 0 / 0 ; F = 1, 0 / 0 ; F = 2, 3 / 3 ; F = 3, 2 / 2. Seuil : 10. C'est la grille de l'auteur, colonne « après le pavage ». |
| J2-02 a | `nice -n 19 node tools/percee.mjs --json`, puis `--paroi2 1.5` | 0 percée sur 20, puis 0 sur 20 |
| J2-06 | `npm test`, et un calcul `node -e` (pas de 0,1 s ; τ 6 s, recyclage 0,8 ; τ 10 s, recyclage 0,6) | Part rendue 0,74468 ; résorption 0,50172. Sans mort, la part vaudrait 0,7612. Avec τ = 6 s, la formule du cahier donne 0,5701. |
| J1-01 | `nice -n 19 node tools/arene.mjs --critere 1` | 10 victoires sur 10, tic de victoire moyen 1 538 (1 340 à 2 120) : les chiffres de l'auteur |
| J1-06 | `node tools/anisotropie.mjs --scene reference --b 0.15 --graines 1-10 --duree 3000 --tourner --json` | A4 des tronçons réunis 0,1189, plancher 0,0932, J1_06 vrai : les chiffres de l'auteur |
| Biais de position (décision 44) | `node tools/biais-position.mjs --graines 1-50`, à aa3b720 et à ccbe6de | 50 parties : après 0,42 [0,294 ; 0,558], avant 0,48 [0,348 ; 0,615] |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` | Scène contact : 403 184 octets (80,6 par tic) pour un seuil de 18 632, **manqué**. duelMiroir : 360 280 octets (72,1 par tic) pour un seuil de 16 384, **manqué**. Aucun ramassage dans les deux cas. |
| J2-43 b, désoptimisations | `nice -n 19 node tools/desopt.mjs --scene contact\|duelMiroir --tics 6000` | Scène contact : 0. duelMiroir : **2** (`ecrireStructures` vers le tic 1 600, `etapeObjectifs` vers le tic 5 100). |
| J2-43 f | `nice -n 19 node tools/perf.mjs --trame --cellules 7000 --executions 3 --appels 3000` | Moyenne 0,298 ms, p99 0,357, pire 0,653 ; 891 024 octets ; charge 12,5 : aucune valeur de verdict |
| J2-43 a | `nice -n 19 node tools/perf.mjs --scene contact --tics 1200 --executions 1` | Tics rangés par tranche et marqués : 240 de passe, 120 de contact, 0 de rivale (la scène n'en a pas) ; charge 11,7 |
| J2-44 | `node --test tests/trame-j2.test.mjs tests/frontiere.test.mjs tests/jumelle.test.mjs tests/commandes-j2.test.mjs` | 36 essais, 2 échecs, tous deux hors des assertions de J2-44 : les souches neutres et la sauvegarde de versionEtat 1 |
| Défaut 4 du passage précédent | `node contre2/s/poussee-coeur.mjs /tmp/contre-j2-0a` | Au tic 70, la matière S a baissé de 33,3 (−3,33e+1) : le défaut est toujours ouvert |

## Verdict par critère

| Critère (§ 7.2 et décisions 43 à 46) | Verdict | Constat |
|---|---|---|
| Décision 43 : essayer la variante 1 puis la 2, adopter la première qui tient J2-01 a à f et J2-02 a | **non reproduit** (l'échec annoncé est confirmé) | Ma grille est celle de l'auteur : 3 cellules au mieux pour un seuil de 10, 0 percée sur 20. `force` reste à 0. Au directeur. |
| Veine tenue par une option déclarée (`tenirVeine`, `monde.etat.veineTenue`) | tenu | L'essai passe. Ma mutation P7 (la valeur rangée dans `monde.travail`) le fait échouer. |
| J2-01 a, miroir | tenu | Vert. Ma mutation P5 (une direction oubliée dans les forces) le fait échouer. |
| J2-01 b, J2-01 e, J2-01 f, souche touchée, reprise | tenu | Verts. À ccbe6de, ils échouaient à cause de la souche de l'organisme 2. |
| J2-01 c | **non reproduit** | Rouge (défaut 2). |
| J2-01 d | **non reproduit** | Rouge depuis 4f5a265 (vu à 4f5a265 et à 9e115d4) : l'échec vient du changement de scène, pas du pavage. Défaut 2. |
| J2-02 a | **non reproduit** | 0 percée sur 20, puis 0 sur 20 (défaut 2). |
| J2-02 b, fonction de relevé | tenu | 7 essais verts. Mes mutations R1 (600 tics figent) et R2 (`avant` jamais mis à jour) sont prises. Avant le code, les essais échouaient à l'import (60f7edc, 7a1e698). Le relevé passe par un suivi tenu hors du monde : c'est un Choix, au directeur. |
| J2-04 a, J2-04 b | tenu | Verts. L'essai J2-04 a, joué à la graine 3, exige lui-même la détection de sa mutation. |
| J2-05 | **non reproduit** (en partie) | Les 4 essais sont verts. Deux assertions n'ont toujours pas d'essai : le puits rallumé sur un cœur repu, et l'épingle de la Poussée d'Azur 60 tics avant. Le défaut 4 du passage précédent reste ouvert (défaut 7). |
| J2-06, refus 16, 3 et 1 avec état intact ; branche aval ; `retracte` | tenu | Verts. À d6f2fc1, avant le code, 12 essais sur 12 échouaient. |
| J2-06, part rendue 0,760 ± 0,01 | **non reproduit** | 0,74468 (défaut 3). |
| J2-06, résorption 0,570 ± 0,01 | **non reproduit** | 0,50172 (défaut 3). |
| `rendue`, état déclaré | tenu | Ma mutation E (`rendue` hors des champs déclarés) fait échouer deux essais : « état déclaré neuf » (jumelle) et l'instantané pris pendant la fonte (rendre). |
| J2-08 a à g | tenu | Verts. |
| J2-08 h | **non reproduit** | Rouge, déjà à ccbe6de (défaut 8). |
| J2-09 | tenu | 7 essais sur 7. « Dévorer sans refuge » échouait à 8ca26d8, avant le code. |
| J2-10 a à d | tenu, avec réserve | Verts ; 11 essais échouaient à 8ca26d8, avant le code. Ma mutation de signe (pression nette inversée) en fait échouer 3. Ma mutation d'ordre (merci évaluée après les morts du pas) n'est prise par aucun essai, alors que la sonde montre qu'elle change le compte : défaut 5. |
| J2-11 a, J2-11 b | tenu, avec réserve | Verts. La mutation O1 du passage précédent (retour de fin de ronde avant les pertes du pouls) passe toujours : défaut 7. |
| J2-13 : invariant, lignes, surplus, Échanges, correction par corps après une coupe et après un prélèvement | tenu | 9 essais sur 9 ; 3 échouaient à 27bcbd4, avant le code. Ma mutation P3 (correction par organisme) fait échouer 3 essais de lignes.test. La perte du reste de Poussée (défaut 7) est un cas que ces scènes ne jouent pas. |
| J2-13, au tic qui suit une mort par contact | **non reproduit** | Aucun essai ; l'auteur le dit. |
| J2-13, parties de l'arène | non vérifiable | Au lot L. |
| Compteurs `accusFlux` (J2-23, J2-24) | **non reproduit** | Non faits ; l'auteur le dit. |
| J2-42 | **non reproduit** | Non publié. |
| J2-43 a, sur les scènes | tenu | L'outil range les tics et les marque. Les temps sont pris sous charge. |
| J2-43 b, sur les scènes | **non reproduit** | Le total d'allocation est manqué sur les deux scènes, et duelMiroir a 2 désoptimisations. La moyenne de 256 octets par tic est tenue. |
| J2-43 f | non vérifiable | 0,298 ms sous charge 12,5, pour un seuil de 0,2 : manqué, mais une mesure sous charge n'a pas valeur de verdict. |
| J2-44 | tenu | Ses assertions passent. |
| Décision 44 : pavage symétrique | tenu (la règle) | À 68a2cf8, avant le code, pavage.test échoue sur 11 cas sur 14 (le rapport en dit 12). Ma mutation P1 en fait échouer 8. |
| Décision 44 : p avant et après, sur 200 parties | non vérifiable en entier | Je n'ai rejoué que 50 parties de chaque côté : après le pavage (aa3b720), p(ouest) = 0,42 [0,294 ; 0,558] ; avant (ccbe6de), 0,48 [0,348 ; 0,615]. Les auteurs donnaient, sur la tranche 1-50, 0,48 avant et 0,44 après. Les deux intervalles se recouvrent et contiennent 0,5 : l'effet n'est pas démontré. L'estimation à 0,42 tombe exactement sur la borne du but (|p − 0,5| = 0,08). |
| Décision 44 : J1-01, J1-06, empreinte de la jumelle | tenu (constat de l'auteur reproduit) | J1-01 et J1-06 donnent les mêmes chiffres que l'auteur. L'empreinte rejouée change bien, et ce changement fait échouer deux essais du J1 (défaut 1). |
| Décision 45 : `parametresCellule`, Arythmie, Éclaireuse, Charognard, faits 6 et 9, prise, champ 24, cran | tenu | Avant le code, branchements.test échouait sur 19 essais à 0e32299 et sur 4 à 3809656. Tous sont verts, sauf la ligne Éclaireuse de l'essai 5 (défaut 1). Ma mutation P6 (le genre du cran à 8) est prise. Le fait 6 est faux quand le numéro de l'organisme diffère de sa souche : défaut 6. |
| Décision 45 : aperçu de Rétracter au champ 29 ; d_r recalculé une fois par pouls | **non reproduit** | Non faits. Au directeur. |
| Décision 46 : plafond au prix de la carte | tenu | L'essai échoue à 2005765 et passe à 979eb17. |
| J2-28 (c) de nouveau vert | tenu | Vert dans `npm test`. Il passe grâce à un changement d'expression.js (lot E), que le directeur doit confirmer. |
| Décisions 37 et 46 : publication de la part du trésor | tenu | L'outil `tresor-croissance.mjs` et son essai sont verts ; l'essai échouait à 777248a. La lampe est au lot L. |
| Décision 42 d et e ; chauffe des chemins rares | tenu | Essais perf-j2, formes-etat et chauffe-corps. Avant le code, 9 sur 10 échouaient à 5efb0c4, puis 1 à 545ddd0 et 1 à f53d664. Tous sont verts. |
| Essais écrits d'abord et vus en échec | tenu, avec réserve | Chaque commit d'essais est rejoué (tableau ci-dessous). Deux essais ont été changés avec le code ou après lui (défaut 10). |
| `npm test` : au plus les quatre essais de la dette | **non reproduit** | 17 échecs hors de la dette (défaut 1). |
| `npm run verifier` | tenu | Passe. |

## Les essais précèdent-ils le code ?

J'ai lu `git log --stat ccbe6de..aa3b720`, puis rejoué chaque commit d'essais dans la copie bis, c'est-à-dire sur le
code de son parent.

| Commit d'essais | Essais lancés | Avant le code | Commit du code |
|---|---|---|---|
| bbc6c10 | contact | 10 sur 13 en échec | 4f5a265 |
| 68a2cf8 | pavage | 11 sur 14 en échec (le rapport en dit 12) | 9e115d4 |
| d6f2fc1 | rendre, rendre-declin | 12 sur 12 en échec | f985535 |
| 8ca26d8 | traiter, coeur-tue | 11 sur 17 en échec ; les 6 autres sont les cas du refuge R7, déjà sur v2 | e5678b8 |
| 2005765 | branchements, décision 46 | l'essai de la décision 46 en échec | 979eb17 |
| 0e32299 | branchements, trame-j2, jumelle | 19 sur 35 en échec, dont les 17 de la décision 45 | 6702627, b3ba53a, e5acd2e |
| 3809656 | branchements (Éclaireuse) | 4 sur 4 en échec | 6702627 |
| 27bcbd4 | matiere-acte1 | 3 sur 9 en échec | 856a35f |
| a3feee9 | lignes (refonte) | 3 sur 6 en échec | 856a35f |
| 5efb0c4 | perf-j2, chauffe-corps, formes-etat | 9 sur 10 en échec | 523fdb5, c74c300 |
| 777248a | tresor-croissance | 2 sur 2 en échec | b92952e |
| 545ddd0 | chauffe-corps (territoire) | 1 sur 3 en échec | f5b7165 |
| f53d664 | perf-j2 (seuil d'allocation) | 1 sur 6 en échec | 25494e0 |
| 60f7edc, 7a1e698 | contact, motif « J2-02 b » | échec à l'import (`CALME_FIGE` absent) | 6ae3c8f |

Trois commits de code n'ont pas d'essai neuf avant eux :
- 3e62dd3 et 247fbbe retirent des désoptimisations ; les essais de tic.test existaient déjà ;
- 62f38c6 (expression.js, J2-28 c) est gardé par un essai qui était déjà rouge.

Deux essais ont été changés en même temps que le code ou après lui :
- 9e115d4 passe la graine de J2-04 a de 2 à 3, dans le commit du pavage ;
- 0abac8c, après le pavage, déplace les deux pointes de l'essai de l'élection (regles.test).

Ces deux changements ne touchent que la fixation de l'essai, jamais un seuil, et les deux essais mordent encore :
J2-04 a exige la détection de sa propre mutation, et ma mutation P2 fait échouer l'essai de l'élection.

## Mutations

Chaque mutation est appliquée par `perl` dans la copie `-mut` à aa3b720, l'essai est lancé, puis le fichier est remis en
place (`muter.sh`).

| # | Genre | Mutation | Essais qui échouent |
|---|---|---|---|
| S | signe (à moi) | traiter.js : `s - cF[j] > R[j]` devient `cF[j] - s > R[j]` (pression nette inversée) | J2-10 a, trois essais |
| O | ordre (à moi) | contact.js : `evaluerMercis` est appelée après les morts du pas, au lieu de l'état figé de la phase 1 | **aucun** (traiter, coeur-tue, matiere-acte1, chauffe-corps : 29 réussis) |
| E | oubli d'état déclaré (à moi) | corps.js : `rendue` est posé par `defineProperty`, hors de `monde.champs` | jumelle « état déclaré neuf », rendre « instantané pendant la fonte », etat « scène de tous les champs » |
| P1 | pavage refondu | pointes.js : la colonne du milieu va au bloc 0 | pavage, 8 cas |
| P2 | élection refondue (fixation) | transport.js : la prime de jeunesse est retranchée au lieu d'être ajoutée | regles « exploratrice… » |
| P3 | lignes.test refondu | transport.js : toutes les racines à 0 (correction par organisme) | lignes : recalcul, J1-04a, L4 à L7 |
| P5 | aide miroir refondue (souche 3) | contact.js : forces sur 7 directions au lieu de 8 | J2-01 a |
| P6 | trame-j2 (cran) | trame-format.js : `cran: 8` | « genre du cran (9) », trame-j2 « champs 20 à 35 » |
| P7 | veine tenue | scenes.js : `monde.etat.veineTenue` devient `monde.travail.veineTenue` | « J2-01 c, veine tenue » |
| R1 | relevé | contact.js : `calmeMax >= CALME_FIGE` | « J2-02 b, relevé : la borne » |
| R2 | relevé | contact.js : `avant.set(proprio)` retiré | « J2-02 b, suivi sur la scène contact » |
| O1 | ordre (passage précédent, refaite) | humeur.js : le retour de fin de ronde passe avant les pertes du pouls | **aucun** (humeur : 4 réussis) |
| E1 | état (passage précédent, refaite) | coupe.js : `derniereCoupe` rangé dans `monde.travail` | **aucun neuf** (seuls J2-08 h et versionEtat 1, déjà rouges) |

Pourquoi O passe : la sonde `merci-ordre.mjs` reprend la scène de traiter.test. La colonne x = 10 d'Azur y est maigre
(m = 0,09), et le front du joueur reçoit un livre de 50. Au premier pas de contact, les voisines du cœur meurent. Le
code rendu compte alors 1 pas sous pression, la mutation 0. Aucun essai ne joue une merci dont les voisines du cœur
meurent au pas même. C'est pourtant le cours normal d'une merci gagnée en mordant.

## Lecture du diff (ccbe6de..aa3b720, src/ et tools/ ; 28 fichiers, +1 336 −115)

- **Déterminisme.**
  - Le code neuf n'utilise ni `Math.random` ni `Date`.
  - Les ordres sont fixés : organismes par numéro croissant, `org.liste`, union par le plus petit indice
    (transport.js:307-313), lignes de merci par rang.
  - `1 − e^−3` est écrit en littéral (rendre.js).
  - Les tampons de module `JEU` (pointes.js:30, tissu.js:20) sont remplis puis lus dans le même tic. Rien n'y passe d'un
    tic à l'autre.
- **Allocations.**
  - Les tampons neufs sont posés à l'installation : `travail.rendre`, `acteJoueur`, `racine` et les sommes par corps,
    `jeuCroissance`, `jeuPouls`.
  - `prixExpression` lit une table figée.
  - `suivreEpisodes` n'alloue que pour ranger un événement, et vit hors du monde.
  - Le total de J2-43 b reste manqué (défaut 9).
- **État caché.**
  - Sont déclarés : `mercis`, `rendue`, `sorti`, `evolution.exploration`, `prise`, `veineTenue`.
  - `racine` et les sommes par corps sont recalculées à chaque tic, avant usage.
  - Ma mutation E est prise ; la mutation E1 du passage précédent ne l'est toujours pas.
- **Tests affaiblis.**
  - Aucun seuil n'est recalé : J2-06 garde 0,760 et 0,570, J2-01 c garde 10.
  - etat.test range `rendue` dans EXCLUS (« notion d'après »). jumelle et rendre le gardent ; ma mutation E le prouve.
  - 0e32299 récrit trois assertions de branchements.test avant le code : le compte `explorees` y devient la taille du
    corps, dans la place sans joueur. Ce n'est pas un affaiblissement, puisque l'essai voit encore le double prix
    (B < C).
  - L'auteur propose de changer J2-01 d (« ne compter que x 35 à 53 ») et de retirer la ligne Éclaireuse de l'essai 5.
    Ces deux changements retireraient des assertions : ils vont au directeur et ne sont pas appliqués.
- **Règles.**
  - **Numéro d'organisme confondu avec la souche** (défaut 6). Le couloir de Morsure porte le bit de la souche visée,
    `1 << t.cible` (intention.js:271). Trois endroits le comparent pourtant au numéro d'organisme `proprio` :
    - `entretenirMorsures` fait tomber l'épingle si `proprio[cible] !== t.cible` (intention.js:236) ;
    - `demandeContact` lit `couloir[i] >> proprio[j]` (contact.js:102, du passage précédent) ;
    - la source du fait 6 lit de même `couloir[i] >> proprio[j]` (contact.js:219, de ce passage).
  - Rendre : la fonte remplace la résorption (Choix de l'auteur, au directeur). La règle passe par `rendue` et compte sa
    matière.
  - Traiter : le lysat a la richesse max(r, 2), et une liste d'actes vide ouvre les deux actes. Deux Choix, au
    directeur.
  - Correction par corps : θ, Ma et le facteur sont calculés par composante. Les composantes sont celles du transport,
    pas le champ `corps` (écart 2 de l'auteur, au directeur).
- **Rapport de l'auteur.** Il a deux inexactitudes :
  - il dit les essais du pavage « vus échouer sur 12 des 14 cas », j'en compte 11 ;
  - il écrit que « la trame publie le trésor, pas le plafond » (« Au directeur » des décisions 45 et 46, point 5), alors
    que trame.js:314 écrit `plafondCoeur` au champ 11.

## Défauts

1. **Bloquant. `npm test` échoue hors de la dette (décision 31, § 8).**
   - Reproduction : `nice -n 19 npm test` donne 20 échecs. Trois sont de la dette : famine, graines 1 à 5 (b) ; famine,
     graines 1 à 20 (c) ; trésor à deux nutriments (d). L'essai (a) passe désormais.
   - Les 17 autres, avec le commit où chacun est né (mesuré par `attrib.sh`) :
     - **déjà rouges à ccbe6de** : J2-01 c ; J2-08 h ;
     - **nés à 4f5a265** (scène contact en souche 2) : J2-01 d ; frontiere « souches neutres » ;
     - **nés à 9e115d4** (le pavage) :
       - aperçu de Largeur ;
       - arène « journal de J1-01 rejoué à l'identique » ;
       - « une coupe de tronc est contournée » ;
       - délié de la contre-épreuve ;
       - « exploration sans cible clairsemée » ;
       - « la famine rétracte d'abord les veines fines » ;
       - jumelle « restaurerPartie, versionEtat 1 » ;
       - J1-08 ;
       - R2 ;
       - tic.test « désoptimisations » ;
     - **nés plus tard dans ce passage** : les deux essais de J2-06 ; « décision 45 : largeur du front… », sur la ligne
       de l'Éclaireuse.
   - À 9e115d4, deux autres essais échouaient aussi : « cœur repu » et « l'onde avance de 4 cellules ». Ils sont
     redevenus verts depuis.
   - Attendu :
     - au plus les quatre essais de la dette ;
     - le J1 sans régression (§ 8, « les critères du J1 restent verts ») : le journal de J1-01, la sauvegarde du J1 relue
       à l'identique (critère de la tâche 1 et de J2-46), J1-08.
   - Proposition au directeur : le pavage vient d'une décision (44), mais on ne connaissait pas son coût en essais du
     J1. Deux voies :
     - le garder, réenregistrer le journal j1-01-g1 et la sauvegarde figée, et confier chaque essai à graine fixe à son
       lot ;
     - revenir au pavage parti de 0, en retirant les seuls commits 9e115d4 et 68a2cf8.

     Son effet sur le biais n'est pas démontré à 95 % : l'auteur le dit, et ma mesure partielle le confirme.
2. **Majeur. Contact : J2-01 c, J2-01 d et J2-02 a manqués.**
   - Reproduction :
     - `grille-c.mjs` : au mieux 3 cellules perdues, pour un seuil de 10 ;
     - `percee.mjs` : 0 percée sur 20 à parois égales, et 0 sur 20 à la paroi 1,5 ;
     - `npm test`, « J2-01 d » : le corps 2 perd des cellules de la ligne y = 10. L'essai compte aussi les cellules
       capillaires de x 30 à 34, qui ne sont pas dans le tronc.
   - Attendu : chaque assertion de J2-01 et de J2-02 a.
   - Décision 43 : aucune variante ne tient, le directeur tranche avec la grille. Pour J2-01 d, la proposition de
     l'auteur restreint l'essai : au directeur.
3. **Majeur. J2-06 : deux seuils du cahier manqués.**
   - Reproduction : `npm test` donne une part rendue de 0,74468 et une résorption de 0,50172.
   - Le calcul `node -e` confirme le conflit du cahier :
     - 0,760 suppose qu'aucune cellule ne meure, alors qu'à m = 1 la cellule passe sous mMort au tic 151 ;
     - 0,570 suppose τ = 6 s, alors que le tissu du J1 a τ = 10 s.
   - Attendu : 0,760 ± 0,01 et 0,570 ± 0,01, ou un arbitrage écrit du directeur. Les deux propositions de l'auteur
     reviennent à recaler un seuil, ce qui est interdit sans le directeur.
4. **Majeur. Régressions du J1 dues au pavage.** Elles sont comprises dans le défaut 1, mais je les isole ici pour leur
   poids :
   - arene.test : le journal de J1-01, graine 1, ne se rejoue plus à l'identique ;
   - jumelle.test : la sauvegarde du J1 (versionEtat 1) ne se relit plus à l'identique ;
   - J1-08 ;
   - trois essais d'émergence ;
   - le délié de la contre-épreuve du J1.

   Reproduction : `attrib.sh` montre ces essais verts à ccbe6de et à 4f5a265, rouges à 9e115d4. Attendu : verts (§ 8).
5. **Majeur. Aucun essai ne garde l'ordre « merci sur l'état figé ».**
   - Reproduction :
     - `muter.sh O …` : 29 essais réussis ;
     - `node merci-ordre.mjs /tmp/contre-j2-0a 0.09 50` : compte 1 au premier pas ; la même sonde sur la copie mutée
       donne 0.
   - Attendu : un essai de merci où les voisines du cœur meurent au pas même, et où le compte avance quand même, puisque
     la pression a été vue sur l'état figé (en-tête de traiter.js).
6. **Majeur. Les couloirs de Morsure prennent le numéro d'organisme pour la souche.**
   - Reproduction : `node couloir-souche.mjs /tmp/contre-j2-0a`. La scène contact joue 1 200 tics, avec une Morsure du
     joueur sur (35, 10) :
     - organisme 2 de souche 2 : un couloir pendant 1 020 tics, fait 6 à 0,221 ;
     - organisme 2 de souche 3 : aucun couloir, fait 6 à 0. L'épingle tombe à la première fin de pouls, parce que
       `proprio === t.cible` compare 2 à 3.
   - Le cahier sépare bien le numéro d'une rivale de sa souche (§ 4 : `rivales : { souche, numero, … }`). Dans un lieu
     où Carmin (souche 3) ou Lichen (souche 4) n'a pas le numéro de sa souche, la Morsure, γM et le fait 6 seraient
     faux.
   - Attendu : comparer `soucheDe[proprio[…]]` à la souche visée, et un essai où le numéro diffère de la souche.
7. **Majeur. Les défauts 4, 5 et 6 de la contre-épreuve précédente restent ouverts.**
   - Défaut 4 : le reste d'une Poussée dont le cœur meurt est perdu. `poussee-coeur.mjs` : 33,3 S disparaissent au tic
     70, la matière n'est plus exacte. Le cas n'a ni règle écrite ni essai.
   - Défaut 5 : la mutation O1 de l'Humeur passe toujours (humeur : 4 réussis).
   - Défaut 6 : la mutation E1 (`derniereCoupe` dans `monde.travail`) n'est prise par aucun essai neuf.
   - Le défaut 8 de la contre-épreuve précédente (J2-05 incomplet) reste ouvert lui aussi.
   - Attendu : les essais que proposait la contre-épreuve précédente, ou un arbitrage écrit du directeur.
8. **Majeur. J2-08 h est rouge, et sa cause est dans un fichier du lot.**
   - Le rapport place cette cause « hors de mes fichiers ». Or tests/coupe-etrangere.test.mjs est un essai du lot 0a
     (en-tête du § 7.2).
   - Reproduction : `npm test`, essai « J2-08 h ».
   - Attendu : poser la souche 2 dans l'aide `scene` de l'essai, comme l'auteur l'a fait pour `miroirContact`. C'est une
     fixation, aucun seuil n'en dépend.
9. **Majeur. Budget J2-43 b manqué, et plusieurs critères incomplets.**
   - Budget, reproduction :
     - `alloc.mjs` : 403 184 octets sur la scène contact (seuil 18 632) et 360 280 sur duelMiroir (seuil 16 384) ;
     - `desopt.mjs --scene duelMiroir` : 2 désoptimisations après le tic 1 000.
   - Incomplets :
     - J2-42 n'est pas publié ;
     - les compteurs de J2-23 et J2-24 (`accusFlux`) ne sont pas écrits ;
     - la décision 45 manque de l'aperçu au champ 29 et du d_r recalculé par pouls ;
     - la correction au tic qui suit une mort par contact (J2-13) n'a pas d'essai.
   - Attendu : ces critères tenus, ou les questions tranchées par le directeur.
10. **Mineur. Deux essais changés avec le code ou après lui** : 9e115d4 (J2-04 a, graine 3) et 0abac8c (élection,
    fixation). Ils n'ont pas été vus échouer avant leur code. L'essai J2-04 a et ma mutation P2 prouvent qu'ils mordent
    encore.
11. **Mineur. Deux inexactitudes du rapport.**
    - Le pavage échoue sur 11 cas sur 14 à 68a2cf8, pas 12 (`node --test tests/pavage.test.mjs`).
    - Contrairement au rapport, la trame publie le plafond : trame.js:314 écrit `plafondCoeur` au champ 11.
12. **Mineur. J2-43 f n'a pas de mesure valable.** La trame prend 0,298 ms sous charge 12,5 ; l'auteur trouvait 0,289
    et 0,295. Elle est à mesurer hors charge (P12) avant tout jugement.

## Au directeur

1. **Décision 43** (J2-01 c, J2-02 a) : j'ai reproduit la grille de l'auteur, et aucune variante ne tient. C'est à
   vous de trancher.
2. **Pavage (décision 44)** : il fait naître 10 échecs, dont trois touchent le J1 (journal de J1-01, sauvegarde du J1,
   J1-08). Deux voies :
   - le garder : réenregistrer les données figées, puis confier chaque essai à son lot ;
   - y renoncer.
3. **J2-06** : deux arbitrages, sur des seuils qui viennent tous deux du cahier :
   - la branche synthétique : m = 2, ou une mesure à n = 150 ;
   - le τ de la résorption : 6 ou 10 s.
4. **J2-01 d et la ligne Éclaireuse de l'essai 5** : les propositions de l'auteur retireraient des assertions. Elles ne
   peuvent pas s'appliquer sans vous.
5. **Numéro et souche** (défaut 6) : une Morsure vise-t-elle bien une souche, comme le code l'écrit ? Proposition :
   corriger intention.js et contact.js par `soucheDe`, avec un essai où le numéro diffère de la souche.
6. **Choix de ce passage à arbitrer**, en plus de ceux du rapport :
   - le relevé de J2-02 b par un suivi hors du monde ;
   - la fonte qui remplace la résorption ;
   - la liste d'actes vide, qui ouvre les deux actes ;
   - le lysat à richesse max(r, 2) ;
   - les composantes du transport au lieu du champ `corps` ;
   - le changement d'expression.js (lot E) qui rend J2-28 c vert.
7. **Proposition** : renvoyer le lot, après vos arbitrages 1 à 5, pour deux sortes de travaux :
   - les essais du lot : défauts 1, 4 et 8 ;
   - les essais et les règles : défauts 5, 6 et 7.

   La prochaine contre-épreuve rejouera les 13 mutations ci-dessus et les sondes `merci-ordre.mjs`,
   `couloir-souche.mjs` et `poussee-coeur.mjs`.
