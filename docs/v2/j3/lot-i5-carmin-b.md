# Lot I5-carmin-b du J3 : l'écran de Carmin après la décision 145 (h)

Lot I5-carmin-b (cahier du J3, § 0.32, décision 145 h ; suite 21 de la décision 146). Base : `j3` = 57f6f80 (la
contre-épreuve de L3-6). Il reprend les mineurs m1 et m2 de contre-i5-carmin.md et les points D1 à D8 de
lot-i5-carmin.md § 7, tranchés par 145 (h). Lignes de 145 (h) suivies ici (cahier, § 0.32) :

> « Barre d'objectif : elle ne montre que le stock rapporté à 100 P ; les colonies tenues restent en pastilles. 0 % à
> 0:00. » — « Lampe de l'observateur (D6) : elle ne remplace jamais le panneau Menace tant qu'un raid est annoncé ou en
> cours. » — « Portrait (D8) : la grammaire d'U1 vaut aussi en portrait, avec un objectif chiffré qui dit 100 P et
> 60 P. » — « Couleur de Carmin (D5) : … un rouge carmin distinct du bleu d'Azur et du joueur, lisible sur les
> captures. » — « Remplacer sans geste (D1 de L3-4) : voie P2, un geste [Remplacer] sur la feuille de l'épingle. »

**En bref.**
- **[Remplacer] sur la feuille de l'épingle (voie P2)** : le geste existe (`controle.js`, `hud.js`), l'automate à
  l'écran le joue (`automates/ecran.js`). L'ombre de Carmin aux graines 1 à 10 : **0 Remplacer manqué** (avant ce lot :
  65, lot-l3-4.md l. 127), 43 Remplacer soumis, 43 joués.
- **La page décide au tic 0 comme l'arène** (`decideAuChargement`, `reglesPage` de `page.js`) : la graine 26 jouée comme
  la page a son raid au tic 3 992, pont 6 214, comme le complet de l'arène (verif-carmin-l3-6.jsonl).
- **lampeEvitee écrite par la logique** (`observateur.js`) et portée de La lampe au lieu suivant (`campagne.js`). **Dans les
  scènes dessinées seulement** : en partie réelle de La lampe, le Scripté avec parade n'a aucune cellule sous la lampe et
  la clé n'est jamais écrite (0 sur 10), la page du jour 7 dit « restée » (M1 de contre-i5-carmin-b ; § 9).
- **Carmin en rouge carmin** (`render.js`), la **Lampe** jamais devant un raid, la **barre** du stock seul contre
  100 P, les **panneaux d'U1 en portrait** (Objectif 100 P et 60 P, Menace), les **bancs** jouent la graine de leur
  requête.
- Captures 1400 × 966 et portrait 369 × 905 de la graine 26 regardées : 0:00, raid annoncé, raid en cours, fin perdue.
  **Pas de fin gagnée** : aucune partie ne gagne Carmin (0 sur 60 à la page, 0 à l'arène).
- **Carmin n'est pas livrable** : J3-64 et J3-70 manquent toujours (L3-6) ; ce lot ne touche à aucune donnée du lieu.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 57f6f80)

| Commit | Contenu |
|---|---|
| dcc322f | essais seuls : `tests/carmin-i5b.test.mjs` (1) à (10 b) ; `carmin-i5` (5) et (11) refaits (formes d'avant citées). Rejoués à dcc322f (worktree jetable) : `carmin-i5b` 12 essais, 1 passe, 11 échouent ; (1) passe sur le code d'avant (m1 est un essai manquant : la condition existait), vu échouer sous la mutation X6 de contre-i5-carmin (`V[b + EV_A3] === JOUEUR` ôté de `rencontres.js`) |
| 23f4359 | deux erreurs de l'essai lui-même, formes d'abord écrites citées : (9) le libellé de `poussee` n'est plus exigé, seul son nom (forme d'avant `['poussee','Poussée ici']`) ; (7) la page en portrait disposée avec `{ u1: true, portraitU1: true }` (forme d'avant `u1: false`) |
| 446af11 | essais refaits (formes d'avant citées) : `hud-j2` « I3 : la feuille de ta structure… » (décisions `lever`, `remplacerEpingle`, `poussee`), vu échouer sur le code d'avant ; `verifier-ecran` J3-100 (L3-4) : durée 650 → 700 tics (E3) |
| 6362632 | logique : `lampeZone: 0` dans `etatMondeJ2` (`corps.js`, neutre) ; `dansLeDisque` et `evitee` (`observateur.js`) ; `porterDe` exportée et porteuse de `lampeEvitee` (`campagne.js`) |
| 2c6fb33 | page : `reglesPage` et `decideAuChargement` (`page.js`), lus par `principal.js` ; la sonde `carmin-page-i5` décide au tic 0 (forme d'avant citée), `--decision0` admis sans effet |
| 4797a89 | écran : `hud.js` (panneaux en portrait, barre du stock, Lampe muette devant un raid, [Remplacer] sur la feuille de l'épingle, `LIGNE_REMPLACER`), `ecran-j2.js` (`d.panneaux`), `render.js` (couleur carmin), `controle.js` (`remplacerEpingle`, attente de la cible), textes `acte1.js` et `acte2.js`, `automates/ecran.js` (première forme) |
| 450ae84 | `tools/banc/seance-banc.mjs` (neuf) lu par `ui-u1-captures.mjs`, `dedale-l25.mjs` et `i5-carmin-captures.mjs` |
| 5c98cb1 | `batteries/budget.md` : ligne I5-carmin-b (0 run, 0 heure-cœur), avant toute poussée |
| 718ec0c | essai seul (9 c), vu échouer : sans jeton libre, cible sur le corps, l'automate doit passer par le bouton `remplacerEpingle` (graine 6 de l'ombre : 5 Remplacer manqués) |
| e4b512e | `automates/ecran.js` : [Remplacer] d'abord dès que l'épingle est vue, avec ou sans jeton libre ; la question du glisser en dernier recours |
| 399d578 | essai seul (7 b), vu échouer : en portrait sous les panneaux, Lentille, −, +, le temps, pause et vitesse descendent avec le disque (capture `carmin-369-g26-02`, première passe : ils couvraient le disque) |
| 58857e2 | essai refait : `hud-j2`, seconde ligne (`{ notions: ['appel'] }` donne `['lever','remplacerEpingle']`, forme d'avant `['lever']` citée ; oubli de 446af11) |
| 57b3ac3 | `hud.js` : `panneauxP = u1 && portraitU1` (forme d'abord écrite « j2 && u1 && portraitU1 » citée) |
| c1559d5 | captures (27 fichiers, 4,1 Mo, `git add -f` : `captures/` est ignoré par `.gitignore` l. 5) |
| 7d303a7 | `hud.js` : `raidAnnonce` écrit son test à l'envers (`GENRES_INTENTION.raid === …`) : le motif de la mutation M1 de `tools/sondes/mutations-i4.mjs` redevient unique. Vu échouer à la suite complète de c1559d5 : `juger-mutation` 123 (d) et la fumée de `mutations-i4` (« M1 (motifs 2, compile false) ») ; rejoués seuls ensuite : 2 sur 2 ; M1 rejouée dans une copie jetable : prise (lentilles-acte2 n° 8) |
| (rapport) | ce rapport, `taches.md` |

### 1.2 [Remplacer] sur la feuille de l'épingle (voie P2)

- `hud.js` : la feuille d'une épingle offre `remplacerEpingle` (« Remplacer ») quand la notion `appel` est ouverte, à
  côté de [Lever] ; après le geste, la feuille dit `LIGNE_REMPLACER` (« Touche la nouvelle cible de l'épingle. »,
  `src/interface/textes/acte2.js` l. 68 ; d'abord mal citée « Touche le nouvel endroit. », m3 de contre-i5-carmin-b) et
  attend.
- `controle.js` : `remplacerEpingle` met le contrôle en attente ; le toucher suivant donne la cible (`cibleRemplacer`) et
  soumet `remplacer` (épingle, x, y), jamais un Appel neuf, qu'un jeton soit libre ou non (essai (9)).
- `automates/ecran.js` : un Remplacer décidé passe par la feuille de l'épingle et [Remplacer] dès que l'épingle est vue
  (essais (9 b), (9 c)) ; la question du glisser reste le dernier recours.

### 1.3 La page décide au tic 0 ; la règle de page testée (D1, m2)

`reglesPage({ j2, rang })` rend `{ acteII, u1, rencontres, lieuEcran, portraitU1 }` (page.js l. 154) ;
`decideAuChargement(conseil, vue)` (l. 529) dit que la page fait décider le Scripté sur la trame du tic 0. `principal.js`
appelle les deux. Essai (3) : la page et l'arène soumettent les mêmes commandes au tic 1.

### 1.4 lampeEvitee (D3)

À l'annonce d'une lampe qui brûle (forme gisement, étape 4 du laborantin), `etatJ2.lampeZone` garde le nombre de
cellules du joueur (hors cœur) dans le disque annoncé ; à sa chute (étape 1), `etat.lieu.lampeEvitee` vaut 1 si plus de
la moitié en est sortie (`2·n1 < n0`), 0 sinon ; rien n'est écrit si `lampeZone` valait 0. `lampeZone` neutre à 0 : les
empreintes du J2 ne changent pas (`journaux-j2`, `moteurs-j2` : 65 sur 65 avec `laborantin-acte2`, `determinisme`,
`etat`, `lieu`, `carnet-acte1`, `rivales-instantane`). La campagne porte la valeur de La lampe (acte I) au lieu suivant
(`porterDe`), où `pageJour7` la lit (essais (10), (10 b)).

### 1.5 L'écran (D4, D5, D6, D8, barre)

- **Couleur** : `render.js`, souche 3 peinte `vec3(0.86, 0.06, 0.24)` (essai (4) : distincte du bleu d'Azur et de l'or
  du joueur).
- **Lampe** : `hud.js` saute la Lampe dans la Menace tant que `raidAnnonce(vue)` (l. 525, 562) ; essai (5).
- **Barre** : `progres = 1000·(100 − manque)/100` (l. 852) ; les colonies restent en pastilles ; essai (6).
- **Portrait** : `disposition(..., { u1, portraitU1 })` place Objectif et Menace côte à côte sous les trois étages, le
  disque, Lentille, Pouls, Lame, −, +, le temps et pause dessous (essais (7), (7 b)) ; l'acte I en portrait ne change
  pas (décision 128).
- **Bancs** : `seance-banc.mjs` met dans `plasmode.v2.seul` la graine de la requête (essai (8)) ; `dedale-l25.mjs`
  écrivait 2 en dur, `ui-u1-captures.mjs` le rang du lieu.

## 2. Non fait

- **Capture d'une fin gagnée** : aucune partie ne gagne Carmin : 0 sur 60 jouées comme la page (§ 4), 0 victoire dans
  verif-carmin-l3-6.jsonl (160 parties). Je n'ai pas fabriqué de victoire.
- **Portrait, en partie** : les panneaux d'U1 y sont ; les bulles n'y sont pas relevées (relevé `carmin-369` : `bulle`
  nulle à chaque capture, quand le 1400 × 966 montre la bulle du raid au tic 4 000) et les boutons signe et mot restent
  au paysage (`u1: u1 && !portrait`, hud.js l. 336). Au directeur (D6).
- **Sonde de mutations** : non demandée ; les mutations sont nommées en tête de `carmin-i5b` ; seule X6 (m1) a été
  rejouée par moi. La contre-épreuve les mutera.

## 3. Écarts

- **E1, la barre à 14 % à 0:00, pas 0 %.** La goutte porte déjà 14 P (« Manque 86 P » au tic 0, relevés des deux
  bancs) ; la barre dit le stock contre 100 P, donc 14 %. L'essai (6) fige `progres = 10·(100 − manque)` sur une vraie
  partie. 145 (h) dit les deux (« stock rapporté à 100 P » et « 0 % à 0:00 »), qui ne tiennent pas ensemble à Carmin :
  au directeur (D2).
- **E2, [Remplacer] sur toute feuille d'épingle**, à l'acte I aussi, dès la notion `appel` : 145 (h) dit « la feuille de
  l'épingle », sans lieu. `hud-j2` refait (formes d'avant citées).
- **E3, J3-100 (L3-4) joué 700 tics au lieu de 650** (`verifier-ecran`, forme d'avant citée) : avec [Remplacer] par le
  bouton, la première Retenue de l'automate tombe à la décision du tic 659 ; sur 650 tics, regler 1, appeler 3,
  remplacer 2, retenue 0 ; sur 700, retenue 1.
- **E4, trois erreurs de mes essais** corrigées après leur commit, formes d'avant citées (23f4359 : deux ; 58857e2 :
  une).
- **E5, l'automate prend [Remplacer] même sans jeton libre** (e4b512e) ; l'en-tête de l'essai (9) ne parlait que du
  jeton libre. Sans cela, la graine 6 de l'ombre manquait 5 Remplacer (question absente sur le corps).
- **E6, un Rendre manqué** à la graine 4 de l'ombre (avant ce lot aussi : « rendre 1 », lot-l3-4.md l. 127).
- **E7, PNG à 256 couleurs** (Choix C6 d'I5-carmin) : la réduction tire le carmin vers un rouge orangé sur certaines
  images ; le relevé JSON reste la source.

## 4. Mesures (au conteneur, sous charge : J4 tourne à côté ; durées non comparables, aucun coût mesuré, 144 e)

| Quoi | Valeur | Commande |
|---|---|---|
| Essais neufs sur le code d'avant | à dcc322f : 12 essais, 1 passe ((1), m1), 11 échouent | `nice -n 19 node --test tests/carmin-i5b.test.mjs` (worktree jetable à dcc322f) |
| m1 sous mutation | X6 (`V[b + EV_A3] === JOUEUR` ôté) : (1) échoue ; code rendu | la même, sur une copie mutée de `rencontres.js` |
| Ombre de Carmin, graines 1 à 5 | Remplacer soumis = joués : 4, 4, 5, 4, 3 ; manqués {rendre : 1} (graine 4) ; 0 refus « notion fermée », 0 directe, écarts de l'ombre 0, 0 gagnée ; Retenue 2, 2, 2, 2, 1 ; 97 399 ms sous charge | `nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 1-5 --json` |
| Ombre de Carmin, graines 6 à 10 | Remplacer soumis = joués : 5, 6, 4, 4, 4 ; 0 manqué ; Retenue 1, 2, 2, 2, 2 ; 92 567 ms sous charge | `nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 6-10 --json` |
| Ombre, avant ce lot | manquées : remplacer 65, appeler 3, rendre 1 | lot-l3-4.md l. 127 |
| Ombre, première forme du lot (4797a89) | graine 6 : remplacer 5 manqués | la même, `--graines 6-10` |
| Scripté joué comme la page, graines 1 à 60 | 60 parties, 0 gagnée, 60 perdues : 46 `stockInsuffisant`, 10 `plusDeCellule`, 4 `plusDeCoeur` ; 2 raids (graine 26 : tic 3 992, pont 6 214, effet 4 172 ; graine 54 : tic 4 422, pont 6 897, effet 4 602) ; 0 erreur ; `decision0` vrai ; finies avant 7 200 : 11, 14, 17, 25, 29, 32, 37, 39, 41, 44, 45, 49, 51, 55 | `nice -n 19 node tools/sondes/carmin-page-i5.mjs --graines 1-60` |
| La même, avant ce lot | 0 raid, 54 `stockInsuffisant`, 5 `plusDeCellule`, 1 `plusDeCoeur` | lot-i5-carmin.md § 4 |
| Graine 26, page contre arène | raid au tic 3 992 dans les deux (complet, verif-carmin-l3-6.jsonl) ; le plantage du tic 4 559 d'I5-carmin (D2) n'a plus lieu (fin au tic 7 200) | la ligne au-dessus ; relevé de L3-6 |
| Banc 1400 × 966, graine 26 | 16 captures, 0 erreur, 0 chevauchement relevé, fin au tic 7 200 ; Menace : 0 « Carmin : raids dans 6:00 », 3 600 « Carmin peut lancer un raid », 4 000 « Raid · 0:17 », 4 180 « Raid en cours », 4 360 « peut lancer » ; Manque 86 P (0), 94 (440), 35 (4 000), 53 (fin) ; 172 s réel sous charge | `SORTIE=docs/v2/j3/captures/i5-carmin-b PREFIXE=carmin-1400-g26 ARRETS=4000,4200 FIN=7300 nice -n 19 node tools/conteneur.mjs tools/banc/i5-carmin-captures.mjs --largeur 1400 --hauteur 966 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=carmin&graine=26&automate=scripte&vitesse=0&dpr=0.5"` |
| Banc portrait 369 × 905, graine 26 | 9 captures, code 0, 0 erreur, 0 chevauchement relevé, fin au tic 7 200 (refait après 57b3ac3) | la même, `--largeur 369 --hauteur 905`, `PREFIXE=carmin-369-g26` |
| Lots d'essais voisins | `carmin-i5b`, `carmin-i5`, `hud`, `hud-j2`, `ecran-j2`, `banc-chevauchements-u1e`, `boutons-u1d` : 79 passent, 1 échoue (`hud-j2`, refait en 58857e2), puis `hud-j2` 14 sur 14 ; `automate-ecran-*` (5 fichiers), `automates`, `verifier-ecran`, `scripte-ecran-j2`, `robot-ecran-j2`, `carmin-i5b` : 75 sur 75 (avant e4b512e) | `nice -n 19 node --test <fichiers>` |
| Motifs des sondes de mutations | les 38 sondes `tools/sondes/mutations-*.mjs` en `--verifier` : code 0, chaque motif une fois, chaque texte muté lu (après 7d303a7) | `for f in tools/sondes/mutations-*.mjs; do node $f . --verifier --json; done` |
| M1 de mutations-i4 après 7d303a7 | prise : lentilles-acte2, 8 essais, 1 échec | `nice -n 19 node tools/sondes/mutations-i4.mjs <copie jetable> --seules=M1 --json` |
| `npm run verifier` | code 0 (« vérification : 231 fichiers, syntaxe correcte ») | `nice -n 19 npm run verifier` |
| `npm run verifier-ecran` | code 0 ; Le dédale gagné au tic 5 760, manquées 0 ; « tous les seuils tiennent » | `nice -n 19 npm run verifier-ecran` |
| Suite complète | voir § 8 | `nice -n 19 npm test` |

## 5. Captures regardées (Read), en second relecteur d'U1

Dossier `docs/v2/j3/captures/i5-carmin-b/`. Regardées une à une : en 1400 × 966, g26-02 (0:00), g26-06 (bulle Carmin,
tic 2 160), g26-07 (bulle Citerne), g26-12 (raid annoncé, tic 4 000), g26-14 (raid en cours, tic 4 200), g26-16 (fin) ;
en portrait, 369-g26-02 (0:00), 369-g26-05 (raid annoncé), 369-g26-07 (raid en cours), 369-g26-09 (fin), et la première
passe du portrait (avant 57b3ac3), où Lentille, −, + et pause couvraient le disque descendu.

### 5.1 Ce que je dois faire (une phrase)

Avoir 100 P en stock à la fin du temps (12:00) en gardant mes deux colonies au-dessus de 60 P.

> Tiré de : Objectif « Stocke 100 P / 2 colonies à plus de 60 P / Manque 86 P / Temps restant 12:00 » (g26-02 et
> 369-g26-02, côte à côte avec la Menace en portrait) ; bulle de la Citerne (g26-07).

### 5.2 Ce qui me menace (une phrase)

Carmin, la culture rouge, peut lancer un raid après 6:00 pour couper un pont vers une colonie ; annoncé, j'ai 17 s pour
pousser vers le pont et la mordre.

> Tiré de : Menace « Carmin : raids dans 6:00 / Elle coupera un pont vers une colonie. Un second chemin te la garde. »
> (g26-02) ; « Raid · 0:17 / Sur ton pont : Poussée vers lui, Morsure sur elle. », la bulle du raid et Carmin en rouge
> contre le corps or du joueur (g26-12) ; « Raid en cours » (g26-14).

### 5.3 Pourquoi perdu (pas de gagné, § 2)

La carte de fin dit « Stock trop bas » et « Moins de 100 P en stock à la fin de la ronde 4. » (g26-16, 369-g26-09) ;
derrière elle, « Manque 53 P ». C'est lisible.

### 5.4 Ce que je ne comprends toujours pas (du plus gênant au moins gênant)

1. **La barre à 14 % à 0:00** (g26-02, 369-g26-02) quand la décision dit 0 % (E1, D2).
2. **Deux formats du même raid** : la Menace « Raid · 0:17 », l'épingle « Raid dans 18 s » (g26-12) ; pendant « Raid en
   cours », l'épingle et la bulle comptent encore (« dans 0 s », « dans 0:00 », g26-14 ; la bulle est en partie un
   effet du banc, E3 d'I5-carmin).
3. **Le Carnet en portrait** chevauche le haut du disque (369-g26-02 : le bouton sous les panneaux, sur le bord du
   disque) ; c'était déjà là avant ce lot.
4. **Les pastilles** ne sont pas nommées (deux ronds à côté de « Manque 86 P »).
5. **« Cœur affamé → flocon »** (g26-12) : l'étiquette ne dit pas lequel.
6. **Un point bleu** près du cœur en g26-06 (bulle Carmin) : je ne sais pas ce qu'il est ; Carmin n'est pas encore à
   l'écran à ce tic.
7. **Le ton de Carmin** varie d'une image à l'autre (rose carmin en g26-12, rouge orangé ailleurs) : la réduction à
   256 couleurs (E7), pas le jeu.
8. **« 0 P » au bandeau** à côté de « Manque 86 P » (déjà relevé par I5-carmin § 5.4, 5).

## 6. Choix (pas écrits au cahier ; au directeur)

- **C1** la lecture de `lampeEvitee` : la dernière lampe qui brûle compte ; « évitée » = plus de la moitié des cellules
  du joueur (hors cœur) qui étaient dans le disque à l'annonce en sont sorties à la chute (`2·n1 < n0`) ; rien n'est
  écrit sans cellule dans le disque.
- **C2** `etatJ2.lampeZone` neutre à 0 (aucun journal du J2 ne change d'empreinte).
- **C3** [Remplacer] offert dès la notion `appel`, partout (E2) ; l'automate le préfère toujours (E5).
- **C4** en portrait, les panneaux à 3·ETAGE + ECART_U1/2, la feuille à 160 px ; bulles et boutons signe et mot restent
  au paysage (§ 2).
- **C5** `--decision0` de la sonde `carmin-page-i5` admis sans effet (la page décide au tic 0).

## 7. Au directeur

- **D1, Carmin n'est pas livrable.** 0 victoire sur 60 graines à la page, 0 à l'arène ; J3-64 et J3-70 manquent
  (lot-l3-6.md). La décision 146 attend un relecteur neuf : ce lot lui laisse des captures sans fin gagnée.
- **D2, la barre à 0:00.** Proposition : garder le stock contre 100 P (14 % à 0:00, cohérent avec « Manque 86 P ») ;
  l'autre lecture, (S − S0)/(100 − S0), dit 0 % mais ne dit plus le stock. Mesure : `Manque 86 P` au tic 0 des deux
  bancs.
- **D3, un seul format de raid.** Proposition : m:ss partout (« Raid · 0:17 ») et l'épingle du raid muette une fois
  l'effet tombé.
- **D4, lampeEvitee** (C1) : la lecture est la mienne. Mesurée en partie réelle après la contre-épreuve : elle laisse la
  page « restée » au joueur qui évite la lampe ; proposition et coût au § 9.2.
- **D5, le Carnet en portrait** sur le bord du disque (§ 5.4, 3).
- **D6, le portrait d'U1** est partiel (bulles, boutons signe et mot ; § 2).
- **D7, lisibilité** : pastilles sans nom, « Cœur affamé → flocon », point bleu (§ 5.4, 4 à 6).
- **D8, le raid reste rare** : 2 sur 60 graines à la page (avant ce lot 0 sur 60, la page ne décidant pas au tic 0).

## 8. Suite complète et vérificateurs

- `nice -n 19 npm test` sur 7d303a7 (le code final ; le commit de rapport ne touche que `docs/`) : 2 624 essais,
  2 618 passent, 6 échouent, les six de la dette (n° 552 coupe de tronc contournée, 553 vraie boucle, 680 exploration
  clairsemée, 682 et 683 famines du tiers lointain, 2407 « trésor : à deux nutriments … ») ; 1 470 s, sous charge.
- Première suite, sur c1559d5 : 2 624 essais, 2 616 passent, 8 échouent : les six de la dette, n° 1108 de
  `juger-mutation` (123 (d)) et n° 1576 d'`outils-diagnostic` (fumée de `mutations-i4`), tous deux « M1 (motifs 2,
  compile false) » : `raidAnnonce` (4797a89) recopiait le motif de M1. Corrigé par 7d303a7 ; les deux rejoués seuls :
  2 sur 2 ; 1 268 s, sous charge.
- `nice -n 19 npm run verifier` : code 0. `nice -n 19 npm run verifier-ecran` : code 0.
- Registres : `node tools/verif-j3.mjs --taches` code 0 (attente : « I5-carmin-b : aucune contre-épreuve inscrite ») ;
  `--registre` ok (114 critères ; J3-64 et J3-70 inchangés, « en cours »).

## 9. Corrections après contre-épreuve

Contre-épreuve : `docs/v2/j3/contre-i5-carmin-b.md` (d8a153f), verdict « non tenu » : un majeur (M1), trois mineurs (m1 à
m3). Corrections sur `j3`, après d8a153f :

| Commit | Contenu |
|---|---|
| 07d8e12 | essais seuls, dans `tests/carmin-i5b.test.mjs` : (9 d) (m2, X8), (10 c) (m1, A11 ; m2, X11), (11) fumée de la sonde (M1). (9), (10) et (10 b) restent tels quels ; `lampeDessin` prend une option `pair`, sans effet par défaut |
| 1547f19 | `tools/sondes/lampe-evitee-i5b.mjs` (neuf) : la porte `lampeEvitee` mesurée sur des parties réelles de La lampe |
| (rapport) | cette section, § 1.2 (m3), « En bref » et D4 (M1), `taches.md` |

Aucun fichier de `src/` n'est touché : M1 est une lecture de règle au directeur (§ 9.2), m1 et m2 sont des essais manquants
devant un code juste.

### 9.1 M1 (majeur) : lampeEvitee jamais écrite en partie réelle — reproduit

Mesure : `nice -n 19 node tools/sondes/lampe-evitee-i5b.mjs --graines 1-10` (Scripté de l'arène, `jouerScripte('lampe')`,
sa parade), puis la même avec `--sans-parade` (le joueur sans parade de J2-15, option `parade: false` de
`politique-lampe.js`). Par lampe qui brûle : n0 = `etatJ2.lampeZone` au premier tic après l'annonce ; nMax = le plus grand
compte du disque (cellules du joueur, cœurs exceptés, rayon 4) à un tic de l'annonce ; n1 = le compte au dernier tic avant
la chute ; dMin = la plus petite distance d'une cellule du joueur au centre. 24 s et 28 s sous charge.

**Avec parade (le joueur de référence)** : 10 parties gagnées (tics 4 410 à 5 020). Une seule lampe tombe (annonce 1 799,
chute 3 599) : n0 = 0 et nMax = 0 aux dix graines ; dMin 8 ; 6 ; 6 ; 5,1 ; 6 ; 6 ; 6 ; 6 ; 6 ; 5. **Clé jamais écrite
(0 sur 10), page du jour 7 « restée » 10 fois sur 10.** C'est la mesure de la contre-épreuve (distance minimale 4,1 à 8,0
chez elle, le tic de la chute compris ; 5 à 8 ici, du tic qui suit l'annonce au tic qui précède la chute).

**Sans parade** : 9 gagnées, 1 perdue (graine 9) ; le joueur passe sous la lampe à chaque graine (nMax de la dernière lampe
tombée : 5 à 14).

| Graine | Lampes tombées (annonce → chute : n0 / nMax / n1) | Clé | Page |
|---|---|---|---|
| 1 | 1 799 → 3 599 : 0 / 0 / 0 ; 3 599 → 5 399 : 0 / 9 / 9 | absente | restée |
| 2 | 1 799 → 3 599 : 0 / 3 / 3 ; 3 599 → 5 399 : 3 / 7 / 7 | 0 | restée |
| 3 | 1 799 → 3 599 : 0 / 5 / 5 | absente | restée |
| 4 | 1 799 → 3 599 : 0 / 12 / 12 | absente | restée |
| 5 | 1 799 → 3 599 : 0 / 0 / 0 ; 3 599 → 5 399 : 0 / 12 / 7 | absente | restée |
| 6 | 1 799 → 3 599 : 0 / 13 / 11 | absente | restée |
| 7 | 1 799 → 3 599 : 0 / 13 / 13 | absente | restée |
| 8 | 1 799 → 3 599 : 0 / 9 / 9 | absente | restée |
| 9 (perdue) | 1 799 → 3 599 : 0 / 1 / 1 ; 3 599 → 5 399 : 1 / 9 / 8 | 0 | restée |
| 10 | 1 799 → 3 599 : 0 / 10 / 10 ; 3 599 → 5 399 : 10 / 14 / 13 | 0 | restée |

Lecture : à l'annonce, le corps n'est presque jamais dans le disque (n0 = 0 à 22 lampes tombées sur 25, les deux
joueurs confondus) ; il y entre ensuite, ou non. La lecture C1 (« rien n'est écrit sans cellule dans le disque à l'annonce »)
ne voit donc presque rien : la page dit « restée » aux deux joueurs, 20 fois sur 20. **Le critère « lampeEvitee écrite
par la logique » n'est atteint que dans les scènes dessinées des essais (10) et (10 b)** ; l'« En bref » le disait sans
réserve, il est corrigé. Le symptôme de D3 d'I5-carmin reste entier pour le joueur qui évite la lampe.

### 9.2 Au directeur : le cas n0 = 0 (C1, D4)

Le cahier ne tranche pas le cas : « 1 si plus de la moitié des cellules sont sorties de la zone annoncée à La lampe »
(partie 4, table des portes ; conception, révision 2 l. 72) et 145 (h) « La logique écrit `etat.lieu.lampeEvitee` (D3
d'I5-carmin), essai d'abord ». Changer la lecture est une règle neuve (partie 1 § 6.2) : **le code n'est pas changé**.
Les lectures possibles, calculées par la sonde sur la dernière lampe tombée de chaque partie, sans toucher la logique
(colonnes `lectures` de la sonde) :

| Lecture | Avec parade (10) | Sans parade (10) | Page juste |
|---|---|---|---|
| C1, le code : n0 > 0 → (2·n1 < n0) ; sinon rien | rien 10 → « restée » 10 | 0 : 3, rien : 7 → « restée » 10 | 10 sur 20 |
| (a) aucune cellule sous la lampe à l'annonce ni ensuite → 1 ; sinon C1 | 1 : 10 → « évitée » 10 | 0 : 3, rien : 7 → « restée » 10 | 20 sur 20 |
| (b) la zone comptée sur toute l'annonce : nMax > 0 → (2·n1 < nMax) ; sinon rien | rien 10 → « restée » 10 | 0 : 10 → « restée » 10 | 10 sur 20 |
| (a) et (b) : nMax = 0 → 1 ; sinon (2·n1 < nMax) | 1 : 10 → « évitée » 10 | 0 : 10 → « restée » 10 | 20 sur 20 |

(« Page juste » : « évitée » pour le joueur avec parade, qui attend hors du disque, r + 2 cellules du centre, jusqu'à
l'extinction ; « restée » pour le joueur sans parade, qui y entre.)

**Coût sur les empreintes du J2, mesuré.** Dans une copie jetable (`git archive` de 1547f19), `evitee` écrit 1 quand
n0 = 0 et qu'aucune cellule n'est dans le disque à la chute (la forme la plus simple de (a), sans compte par tic), puis
`nice -n 19 node --test --test-concurrency=2` sur les 59 fichiers d'essais qui nomment la lampe : 801 essais, 787 passent,
14 échouent. Dix sont des essais d'historique git (J3-110, J3-111, `gaine-candidat`), qui échouent aussi sans la
mutation dans cette copie sans `.git` (28 essais rejoués, 10 échouent). Les quatre autres sont le coût :
- `arene-j2` « des parties gagnées entières … » : J2-38, La lampe, graine 4, ligne de la course T2 : **l'empreinte seule**
  change (2 858 571 852 contre 656 014 050) ; issue, cause et tic de victoire (4 770) restent ceux du relevé ;
- `journaux-j2` J2-45, journal de La lampe graine 1 : « empreinte de la seconde 360 (tic 3599) différente » ;
- `journaux-j2` J2-45, journal de la campagne graine 1 : la même seconde ;
- `carmin-i5b` (10), cas e (« aucune cellule dans le disque : la clé n'est pas écrite ») : par construction.

La raison est l'empreinte : `empreinteMonde` (src/logique/monde.js l. 484) hache `monde.etat`, donc `etat.lieu`. Toute
lecture qui écrit la clé quand n0 = 0, (a) ou (a) et (b), change l'empreinte des parties de La lampe du J2 à partir de la
chute (tic 3 599), sans changer leur issue dans ce que j'ai mesuré.

**Proposition** : (a) et (b) ensemble, la seule qui suive le joueur pendant toute l'annonce (un joueur qui entre après
l'annonce et y reste a 0, ce que (a) seule ne voit pas : 7 parties sans parade sur 10 n'ont rien d'écrit avec (a) seule et
ne sont « restée » que par défaut). Elle demande un compte du disque à chaque tic de l'annonce (1 800 tics, `lampeZone`
devient le plus grand compte), dont le coût n'est pas mesuré (décision 144 e). Pour l'empreinte, deux voies, au choix du
directeur :
- **(e1)** les relevés et journaux de La lampe du J2 (J2-38, J2-45) sont refaits sous une décision qui le permet (le J2
  est fermé, décision 93) ;
- **(e2)** la clé `lampeEvitee` est écrite hors de l'empreinte (un champ que `empreinteMonde` ne hache pas), et les
  journaux du J2 gardent les leurs ; c'est une seconde règle neuve, sur l'empreinte.

### 9.3 m1 et m2 (mineurs) : essais manquants — corrigés

Les trois mutations survivaient parce qu'aucun essai ne jouait leur cas ; le code était juste. Essais ajoutés (07d8e12) :
- **(10 c)** : `lampeZone` à l'annonce vaut les 49 cellules du disque entier (rayon 4) ; un disque dessiné avec une case
  vide (n0 = 48, le corps garde 480 cellules donc l'annonce) : 24 restées (2·n1 = n0) → 0, 23 restées → 1 ;
- **(9 d)** : la feuille de l'épingle au HUD, notions `['cran']` → `['lever']`, `['cran', 'poussee']` → `['lever',
  'poussee']`, `['appel', 'cran']` → `['lever', 'remplacerEpingle']`.

Vus échouer dans une copie jetable (`git archive HEAD` de d8a153f, essai copié), une mutation à la fois,
`nice -n 19 node --test --test-concurrency=1 tests/carmin-i5b.test.mjs` :

| Mutation | Résultat |
|---|---|
| A11 : `2 * dansLeDisque(…) < n0` → `<= n0` | 15 passent, 1 échoue : (10 c) |
| X11 : `R2 = 0` dans `dansLeDisque` | 15 passent, 1 échoue : (10 c) |
| X8 : `if (!feuille.leve && ouverte('appel'))` → `if (!feuille.leve)` (hud.js) | 15 passent, 1 échoue : (9 d) ; `hud-j2` 14 sur 14 |
| code rendu | 16 sur 16 |

(11), la fumée de la sonde, vue échouer à 07d8e12 (« Cannot find module … lampe-evitee-i5b.mjs ») ; 17 sur 17 à 1547f19.

### 9.4 m3 (mineur) : citation de LIGNE_REMPLACER — corrigée

§ 1.2 : « Touche la nouvelle cible de l'épingle. », le texte de `src/interface/textes/acte2.js` l. 68
(`grep -n LIGNE_REMPLACER src/interface/textes/acte2.js`).

### 9.5 Points non reproduits, laissés au directeur

- **La barre à 14 % à 0:00** (E1, D2) : la contre-épreuve confirme 14,37 P dans la goutte au tic 1 ; les deux phrases de
  145 (h) (« le stock rapporté à 100 P » et « 0 % à 0:00 ») ne tiennent pas ensemble. Rien n'est changé.
- **Aucune capture de fin gagnée** (D1) : 0 victoire sur 60 ; elle attend J3-64 et J3-70 (lot L3).

### 9.6 Suite complète et vérificateurs

- `nice -n 19 npm test` à 1547f19 (le code final ; le commit du rapport ne touche que `docs/`) : **2 627 essais, 2 621
  passent, 6 échouent**, les six de la dette (n° 555 coupe de tronc contournée, 556 vraie boucle, 683 exploration
  clairsemée, 685 et 686 famines du tiers lointain, 2410 « trésor : à deux nutriments … ») ; aucun intermittent R2 ;
  1 312 s, sous charge. Les trois essais neufs, (9 d), (10 c) et (11), décalent les numéros de trois.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 231 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --taches` : ok, 0 violation ; attentes : P0-2, et la contre-épreuve d'I5-carmin-b, « non
  tenu » jusqu'à la suivante. `--registre` : ok, 114 critères.
