# Lot E1 du J3 : lot de l'acte II, places neuves, règles propres, glyphes (§ 7.2, première partie)

Cahier du J3, partie 3 § 2.1, § 2.2, § 2.4, § 2.10, § 5.4 ; critère J3-40 (`tests/alleles-acte2.test.mjs`, cinq points).
Ordre des lots (décision 83) : C1e → I1b → **E1** → L1 → A1. Le lot est trop grand pour une seule tâche : cette première
partie livre le lot de l'acte II (points 1 et 2 de J3-40), les glyphes et contre-allèles du § 2.10, et la première des huit
règles propres, l'Horloge interne (points 3, 4 et 5 pour elle seule). Elle s'arrête là, proprement (§ 3). J3-40 passe
« en cours ». Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 8bc957e, la contre-épreuve d'I1b)

| Commit | Genre | Contenu |
|---|---|---|
| 237e0a0 | essais seuls | J3-40 (1) et (2) ; trois essais du J2 refondus une fois, formes d'avant citées (genome, pioche, hud-j2). Vus en échec sur 8bc957e : « Cannot find module …/evolution/greffes.js », « does not provide an export named 'LOT_PREMIERE_PIOCHE' » (4 fichiers sur 4) |
| 1acb48a | essai seul corrigé | les deux essais d'état prenaient l'objet rendu par `sceneDisqueNourri` pour le monde (TypeError de l'essai lui-même) ; toujours en échec sans le code |
| 958d474 | essais seuls | `tests/glyphes.test.mjs` ; `tests/etat.test.mjs` : la liste des exclus gagne `organismes[].greffes` (forme d'avant citée). Vus en échec sur 1acb48a |
| 688d335 | code | le lot de l'acte II et ses places (alleles.js, greffes.js neuf, corps.js, appels.js, expression.js, apercus-cartes.js, pioche.js, trois outils du J2) ; 45 sur 45 (alleles-acte2, etat, genome, pioche, hud-j2) |
| bfe614f | code | glyphes et contre-allèles (glyphes.js neuf ; trame.js : champ 23, bits 8-9 et 10-11 ; trame-format.js, docs/v2/trame.md) ; 17 sur 17 (glyphes, trame-j2) |
| 2bd9108 | essais seuls | J3-40 (3), (4), (5) pour l'Horloge interne. Vus en échec sur bfe614f : « Cannot find module …/evolution/regles-propres.js » |
| ce35015 | essai seul corrigé | scène : chocs aux tics 1 800 et 2 400, zone d'un amas sans pointe ; le manque compté au tic prevu + 60 (forme d'avant citée dans le message) |
| b2ec413 | essai seul corrigé | l'état se lit à `org.etatJ2.chocs` et `org.etatJ2.horloge` (forme d'avant : sous `etatJ2.evolution`) ; raison au § 4 |
| b6de0c5 | code | Horloge interne : regles-propres.js (neuf), corps.js, regles.js, transport.js, tissu.js, observateur.js, coupe.js, modele.md § 3.17 |

Le commit 958d474 a été amendé une fois, avant toute poussée, pour corriger le hash parent cité dans son message (un
autre hash y était écrit) ; rien d'autre n'a été réécrit.

### 1.2 J3-40 (1) et (2) : le lot de l'acte II et ses places

- `PC` passe à 41 places (`PC_TAILLE`) : les 16 du J2 (0 à 15, inchangées), puis les 25 grandeurs du tableau du § 2.2
  (16 à 40 : paroi, tissuS, mucus, evitementMucusEtr, evitementMucusSien, facteurLampe, vigilanceRonde, gainPhoto,
  entretienSombre, oubli, tissuAncien, horloge, habGain, habPerte, quorum, glyphesFusion, masseTolerance, recyclage,
  faimDelie, greffeArbo, greffeTresor, greffeSymbiose, plafondTresor, poussee, morsure), une place par grandeur, à leurs
  valeurs sauvages du tableau. Le cahier écrit « 32 » : écart au § 4.
- `ALLELES` a 21 entrées, chacune marquée `acte` (1 : les 11 du J2 ; 2 : les 10 de l'acte II du tableau du § 2.1) ;
  `dansLot` est faux pour Myéline, Réflexe médullaire et Sporulation aisée (J4). `LOT_PREMIERE_PIOCHE` (les 11) et
  `dansPremierePioche` gardent la première pioche du J2 (§ 2.5, « reste celle du J2 ») ; pioche.js et les outils du J2 la
  lisent.
- `GREFFES` (greffes.js) : 1 Arborescence (Azur), 2 Trésor gonflé (Carmin), 3 Symbiose (Lichen) ; `appliquerGreffe`
  (valeurs et facteurs : Arborescence × 0,85 sur l'entretien des veines, qui se multiplie à l'Arythmie, 0,9775) ;
  `EXCLUSIONS` et `exclue(org, carte)` lisent la table du § 2.4 dans les deux sens (le sauvage n'est jamais exclu).
- `jeuGenome(genome, sortie, greffes)` : sauvage, allèles, gain photo divisé par 2 sous la Pigmentée, puis les greffes.
- `org.greffes` : champ d'organisme Uint8 × 2, déclaré j3 (neutre dans l'empreinte, porté par l'instantané) ; `modeJeu`
  reste au mode 0 (le tic du J1) pour un génome sauvage sans greffe ni expression.
- Un jeu exprimé d'avant E1 (16 places) se relit au jeu entier, les places neuves au sauvage (corps.js, `completerJeux`).

### 1.3 Glyphes et contre-allèles (§ 2.10, § 5.4)

`glyphes(org)` : Paroi (bits 0-1), Rythme (2-3), Métabolisme (4-5), Reproduction (6-7) ; `glyphesCommuns(a, b)` ;
`appliquerContre(monde, rivale, contres)` : famille dominante du joueur par argmax de s_c (`profilFin`), la première à
égalité ; rien sans table, sans profil, pour Exploration et Apprentissage (famille null) ou un contre null. Le champ 23
de la trame (`SO_ALLELES`) porte Métabolisme (bits 8-9) et Reproduction (bits 10-11).

### 1.4 J3-40 (3), (4), (5) pour l'Horloge interne

`src/logique/evolution/regles-propres.js` : `CHOCS` (lampe 0, sel 1, vapeur 2, chasse 3, jet 4, coupe 5) ;
`chocSubi(monde, o, type, x0, y0, x1, y1)` note t1, t2 des deux derniers chocs du type (`etatJ2.chocs`, 12 nombres) et,
au 2e, pose `etatJ2.horloge` = {type, t1, t2, prevu = 2·t2 − t1, manques 0, zone} ; `horlogeInterne` (à l'étape du lieu,
avant le transport et le tissu) : gel de la zone de prevu − 60 à prevu + 59, choc ou non ; à prevu + 60, un manque
(prevu += t2 − t1) ; à 2 manques, l'horloge s'efface. Effets : pointes gelées dans la zone (transport.js, comme un délié),
mC × 0,5 (tissu.js). Sources de chocs branchées : la chute de la lampe (observateur.js : rectangle des cellules
éclairées, ou carré du disque brûlé) et la coupe étrangère reçue (coupe.js : entaille ou coupe, segment élargi du rayon
de coupe). Sans l'allèle, rien n'est noté. Calculs sans allocation (une zone dans un tableau du module, des entiers).

Essais (tests/alleles-acte2.test.mjs, trois essais neufs) :
- (3) trois mondes jumeaux de la scène de référence (graine 7) : jusqu'au tic 2 939, A (zone d'un amas de 9 cellules),
  Z (zone : toute la maille) et B (sans choc) sont identiques ; au tic 2 940 = prevu − 60, sans troisième choc, mC de
  chaque cellule de la zone vaut exactement la moitié de celle du jumeau, les autres sont égales ; aucune pointe dans Z
  pendant 120 tics alors que B en a ; manque au tic 3 060, prevu 3 600 ; pointes revenues ; second gel à 3 540 ;
  effacement au tic 3 660 ;
- (3) sur `disqueNourri` : sans l'allèle, aucun choc noté et l'empreinte reste celle du chargement ; avec lui, fenêtre
  de ± 60 tics, autre type qui remplace, deux chocs au même tic pour un ;
- (4) matière à chaque tic des trois mondes : écart relatif ≤ 1e-12 ;
- (5) deux mondes de graine 3 ont la même empreinte à 3 000 tics ; l'instantané pris pendant le gel (tic 560), passé par
  JSON et repris dans un monde neuf, redonne l'empreinte du tic 560, le gel, et la même empreinte à 3 000 tics.

Mutation nommée du lot (« Horloge interne qui ne gèle pas si le choc est annulé ») : le gel désactivé dans
`horlogeInterne` (copie de regles-propres.js, `if (false && …)`), `node --test tests/alleles-acte2.test.mjs` : 2 échecs
sur 10, (3) et (5) ; fichier rendu ensuite (aucun « false && » dans le fichier commis).

## 2. Essais refondus (une fois, forme d'avant citée)

- `tests/genome.test.mjs`, `tests/pioche.test.mjs`, `tests/hud-j2.test.mjs` : lisent `LOT_PREMIERE_PIOCHE` (11) au lieu
  d'`ALLELES` (qui passe à 21) ; la première pioche ne change pas.
- `tests/etat.test.mjs` : la liste des exclus de la scène de tous les champs gagne `organismes[].greffes` (notion
  d'après : les cases de greffe se remplissent à l'acte II ; forme d'avant : la liste close sur `champs.attenteType`).
- Mes propres essais d'E1 corrigés avant leur code (1acb48a, ce35015, b2ec413), chacun commis seul, vu en échec.

## 3. Non fait (où la tâche s'arrête)

- **Sept règles propres sur huit** : Quorum, Autotomie, Arborescence et Trésor gonflé ont leurs places (§ 1.2) mais pas
  leur règle ; Anastomose lit la Fusion de la partie 2, Phototrophe et Symbiose le champ `lumiere` de la partie 2 (§ 2.2,
  l. 3570-3571 du cahier) : `grep -rn "champ(monde, 'lumiere'" src` ne rend rien, et aucune règle de Fusion n'est dans
  `src/logique` ; ces trois-là attendent leur substrat. J3-40 (3) n'est donc tenu que pour l'Horloge interne ; (4) et (5)
  ne sont mesurés que sur sa scène.
- **Places sans règle encore** : paroi, tissuS, mucus et évitements (Chitineuse, Mucilage), facteurLampe et
  vigilanceRonde (Pigmentée), oubli et tissuAncien (Empreintes longues), habGain et habPerte (Accoutumance vive :
  aucune habituation dans `src/logique`, constat 12 du cahier), recyclage et faimDelie (Autotomie : le rendu du Rétracter
  est la constante `RENDRE.recyclage`, rendre.js et corps.js), morsure (Symbiose), plafondTresor et poussee (Trésor
  gonflé). Elles sont dans le jeu, à leur valeur, et changent avec l'allèle (J3-40 (2)), sans effet sur le tic.
- **Sources de chocs** sel, vapeur, chasse et jet : les types existent (`CHOCS`), leurs lieux de l'acte II ne sont pas
  livrés.
- Revers et noms des 10 cartes neuves à l'écran (I3) ; usage des glyphes par la Fusion (partie 2).

Proposition de suite (E1, seconde partie) : Autotomie, Quorum, Trésor gonflé, Arborescence, dans cet ordre (substrat
présent : Rétracter, cœur provisoire, trésor et Poussée, pointes), puis les trois autres à la livraison de la lumière
et de la Fusion.

## 4. Écarts

1. **41 places, pas 32.** Le § 2.2 dit « jeuSauvage rend les 32 valeurs sauvages » (J3-40 (2) aussi), mais son tableau
   nomme 25 grandeurs neuves, soit 16 + 25 = 41. J'ai suivi le tableau (une place par grandeur). Proposition : lire
   « 41 » au § 2.2 et à J3-40 (2).
2. **GREFFES à 3.** Le § 5 écrit « GREFFES (1 à 7, …) », J3-40 (1) « en a 3 » : 3 entrées, numéros 4 à 7 réservés.
3. **État de l'Horloge hors d'`evolution`.** Le premier essai la plaçait sous `etatJ2.evolution` ; l'empreinte hache
   cette clé en entier dès qu'elle quitte sa valeur de chargement (picBiomasse au premier pouls) : deux clés neuves
   dedans changeaient l'empreinte des journaux du J2 au tic 59 (`tests/journaux-j2.test.mjs`, 4 échecs). Elles sont
   deux clés à part, neutres tant que l'allèle ne sert pas ; les journaux passent (28 sur 28 avec etat et
   alleles-acte2).
4. **Choix de l'Horloge interne** (le § 2.2 ne les tranche pas) : la règle joue tant que le génome porte Mémoire 2 (sans
   lui, rien n'est noté, l'horloge s'efface) ; le 2e choc de tout type pose son horloge (la dernière remplace) ; deux
   chocs au même tic comptent pour un ; « ± 60 » lu comme [prevu − 60 ; prevu + 60], le manque compté au tic prevu + 60 ;
   un gel par prevu (`gelDe`), 120 tics (`finGel` exclu) ; zones : rectangle des cellules éclairées, carré du disque
   brûlé, segment de coupe élargi du rayon de coupe ; une entaille sans cellule ôtée compte comme coupe étrangère.
5. **Gel placé au transport** : le § 3.3 de la partie 1 (l. 3131) met « gel de la zone de l'Horloge interne » à
   l'étape 5, pointes ; le gel des pointes d'un délié est déjà fait au transport (front remis à 0), j'y ai mis celui de
   l'Horloge, au même endroit, après l'évaluation des pointes. L'horloge elle-même avance à l'étape 3 (le lieu).
6. **Choix des glyphes** : ordre des locus dans l'octet (Paroi, Rythme, Métabolisme, Reproduction) et départage de la
   famille dominante (la première de `CATEGORIES_FIN` à égalité).

## 5. Mesures (sous charge, 4 cœurs partagés, `nice -n 19`)

| Quoi | Valeur | Commande |
|---|---|---|
| J3-40, fichier entier | 10 sur 10 ; 6,7 s de mur, 8,1 s de processeur (≈ 0,002 heure-cœur, sous la borne de 0,05) | `nice -n 19 node --test tests/alleles-acte2.test.mjs` |
| Mutation nommée | prise : 2 échecs sur 10 | même commande, gel désactivé dans une copie |
| Journaux, état, J3-40 | 28 sur 28 ; 59 s de mur | `nice -n 19 node --test tests/alleles-acte2.test.mjs tests/journaux-j2.test.mjs tests/etat.test.mjs` |
| Suite complète | 1 733 essais, 1 727 passent, 6 échouent (la dette nommée) ; 746 s de mur | `nice -n 19 npm test` |
| Vérificateur | code 0 (196 fichiers, syntaxe correcte) | `nice -n 19 npm run verifier` |
| Registre des critères | ok : 114 critères, 5 passés, 5 en cours, 104 à faire | `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` |
| Heures-cœur au conteneur | ≈ 0,9, estimées des durées × processus (une suite complète, environ 33 min de processeur ; trois lots d'essais ciblés de 141, 143 et 28 essais ; essais d'un fichier et mutation), non comptées au plafond des runs | — |

## 6. Au directeur

1. Confirmer 41 places (écart 1) et le nombre de greffes (écart 2), ou trancher autrement.
2. Confirmer la lecture « la première pioche reste celle du J2 » : `LOT_PREMIERE_PIOCHE` = les 11 du J2 ; les lieux de
   l'acte I ne changent pas (décision 62 d).
3. Confirmer ou corriger les Choix de l'Horloge interne (écart 4), surtout « tant que le génome porte l'allèle » et « la
   dernière horloge remplace ».
4. Le découpage : E1 tient en deux parties au moins ; trois règles (Anastomose, Phototrophe, Symbiose) ne peuvent pas
   être faites avant la lumière et la Fusion de la partie 2. Proposition : J3-40 (3) mesuré règle par règle à leur
   livraison, et E1 fermé quand les cinq autres le sont.

## 7. Suite complète, vérificateur, registre (sous charge)

- `nice -n 19 npm test` à b6de0c5 : **1 733 essais, 1 727 passent, 6 échouent, 0 annulé, 0 sauté, 0 todo** ; les six
  sont la dette nommée (dette.md, n° 322, 323, 410, 412, 413, 1414 : quatre essais d'émergence, la famine sur 5 et sur 20
  graines, le trésor à deux nutriments) ; aucun échec R2 d'allocation. 746 s de mur, sous charge.
- `npm run verifier` : code 0.
- `node tools/verif-j3.mjs --registre` : ok ; J3-40 passe « en cours » (criteres.json, criteres.md récrit par
  `--criteres-md`).
- Registres : taches.md (ligne E1-1 ; hash 8bc957e de la contre-épreuve d'I1b reporté), batteries/budget.md (ligne E1,
  0 run).
