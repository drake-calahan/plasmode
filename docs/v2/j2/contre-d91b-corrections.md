# Contre-épreuve des corrections de la décision 91 (b)

Contre-épreuve des corrections b9c8ec7 et 4ba0478, faites après la contre-épreuve « renvoyé » de la décision 91 (b)
(`docs/v2/j2/contre-d91b.md`, dbaf5f6). La décision 92 (b) (cahier du jalon 2, § 0.27) la demande avant la fermeture.
Rapport contre-éprouvé : `docs/v2/j2/lot-d91b.md`, section « Corrections après contre-épreuve », et les lignes de
`docs/v2/j2/batteries.md` que ces commits changent.

Tout a été rejoué dans une copie propre (`git worktree add --detach /tmp/contre-d91b-corr 4ba0478`). Les mesures avant et
après ont été prises dans des copies jetables placées à 67c34e5 et à 6766a15. Les deux sondes ont été posées dans deux
autres copies jetables à 4ba0478. Toutes ces copies sont retirées à la fin. Les durées sont prises au conteneur partagé,
sous `nice -n 19`, avec d'autres travaux en cours : elles sont **sous charge** et ne valent pas verdict.

**Verdict : tenu.**

- Chaque correction répond à son défaut. Chaque mesure citée par les corrections est reproduite, dans la plupart des cas
  au chiffre près.
- Le défaut majeur de contre-d91b, « les crans qui font des boucles » donnés pour faits, est corrigé dans le rapport. Le
  point est écrit « non fait » et renvoyé au directeur avec ses mesures. La décision 92 (b) l'a depuis renvoyé à la passe
  de conception de l'acte I (91 c).
- Le diff dbaf5f6..4ba0478 ne touche que deux documents. Aucun essai, aucun code, aucune donnée de lieu, aucun relevé ne
  change.
- Il reste deux défauts mineurs, sur des documents. Aucun défaut n'est bloquant ni majeur.

## Essais et vérification

| Commande | Résultat |
|---|---|
| `nice -n 19 npm test` (copie propre, 4ba0478) | 1 459 essais, 1 453 passent, 6 échouent : n° 319 coupe de tronc contournée, n° 320 vraie boucle, n° 405 exploration clairsemée, n° 407 et 408 les deux famines du tiers lointain, n° 1401 « trésor : à deux nutriments … base de non-régression prise à 05807ab ». Le R2 « aucun compilateur » passe dans ce passage. 0 sauté, 0 todo. 825,6 s sous charge (les sondes ci-dessous tournaient en même temps). |
| Les six, rejoués seuls (`nice -n 19 node --test --test-name-pattern=… tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs`) | les mêmes 6 échouent, aucun autre ; 57,4 s sous charge |
| `nice -n 19 npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « vérification : 182 fichiers, syntaxe correcte » |
| Titres et fins de messages de b9c8ec7 et 4ba0478 | les deux commencent par « v2 : » et finissent par les deux lignes demandées |

Ces chiffres sont ceux que 4ba0478 écrit au rapport (« 1 459 essais, 1 453 passent, 6 échouent » ; « 182 fichiers »).

## Lecture du diff (`git diff dbaf5f6 4ba0478`)

- **Fichiers.** `git diff --stat dbaf5f6 4ba0478` : `docs/v2/j2/batteries.md` et `docs/v2/j2/lot-d91b.md`, rien d'autre
  (`git diff --numstat` : 21 lignes ajoutées et 6 retirées, 137 ajoutées et 6 retirées). `git diff --stat dbaf5f6 4ba0478 -- src tools tests` est vide, comme
  `git diff --stat 0261afa 4ba0478 -- src tools tests`. Aucun essai n'est affaibli, aucune donnée de lieu ne change,
  aucun relevé `docs/v2/j2/batteries/*.jsonl` n'est touché.
- **Lignes changées.** Elles ont été lues une à une :
  - la ligne « Fait » est scindée, et les crans qui font des boucles passent en « non fait » ;
  - point 7 au directeur ;
  - écart 7 (6766a15) ;
  - point 1 au directeur réécrit ;
  - la section « Corrections après contre-épreuve » ;
  - les vérifications ;
  - dans batteries.md : la ligne J2-03 de la table de la nuit 3, le paragraphe « course », les trois pourcentages de
    matière, le paragraphe « une des trois n'a rien changé », la tête de « Ce qui reste manqué ».

  Aucun chiffre déjà publié n'est retiré sans être cité : chaque ancien pourcentage est gardé entre guillemets, avec
  « la première version écrivait ».
- **Restes.** `grep "28,8\|12,8 %\|5,6 %"` dans lot-d91b.md et batteries.md ne trouve les anciennes valeurs que dans
  ces citations : la table des corrections (lignes 242 à 244) et les trois mentions « la première version écrivait »
  (lignes 748, 755, 757).

## Chaque défaut de contre-d91b et sa correction

### Majeur 1 : « les crans qui font des boucles » donnés pour faits — **correction tenue**

- **Ce que contre-d91b attendait :** que le point soit fait (essai d'abord), ou bien que le rapport l'écrive
  « non fait » et l'envoie au directeur avec la mesure.
- **Ce que fait la correction :** la seconde voie. lot-d91b.md, table « Fait », ligne 14 : « **non fait** (…) ; aucun
  code, aucun essai ; 0 réglage du cran sur 12 parties des lieux 2 à 4 ; **au directeur** (point 7) ». Le point 7 donne
  la cause mesurée et deux propositions. batteries.md, « Ce qui reste manqué », le nomme en tête.
- **0 réglage du cran sur les lieux 2 à 4.** Rejoué avec le script de contre-d91b (`cd91b-commandes.mjs`, expert
  `creerExpert(1)`, graines 1 à 4, jusqu'à la fin du lieu), à 4ba0478 : **0 `regler cran` sur les 12 parties** du
  Détour, de Premier contact et de La lampe. `rendre` est joué dans 11 de ces parties (4 à 43 fois), mais pas à La lampe,
  graine 2. À l'Ouvrage, un seul réglage (`regler cran=2`, graine 2). 53,7 s sous charge.
- **Cause mesurée.** J'ai rejoué le script de l'auteur, `diag-cran.mjs` : les candidats `regler cran` de l'expert,
  évalués par `evaluerExpert` tous les 600 tics, graine 1. Résultats à 4ba0478 :
  - Le détour, 10 relevés : ΔA = 0 partout ; ΔR de 0 à 1,4 S ; ΔE de 7,3 à 80,2 S ; V de −7,3 à −80,2 ; le cran reste
    à 1.
  - Premier contact, 5 relevés : ΔA = 0 ; ΔR au plus 5,9 S ; ΔE de 13,9 à 78,6 S.
  - La lampe, 11 relevés : ΔA = 0 ; ΔR au plus 1,3 S ; ΔE de 13,3 à 86,0 S.

  Les sorties de Premier contact et de La lampe sont identiques octet pour octet aux relevés de l'auteur
  (`diag-contact.txt`, `diag-lampe.txt` du bloc-notes, `diff` vide). Pour Le détour, l'auteur n'a pas gardé de sortie.
  Mes dix lignes rendent les bornes qu'il écrit.
- **Le cran hors de l'Ouvrage.** `grep -n cran src/logique/lieux/objectifs.js` : seul `estimerOuvrage` (lignes 490 à
  493) lit le cran. `grep -in "boucle\|cycle" src/jeu/automates/expert.js` ne trouve rien. Le défaut est réel, et il est
  décrit comme tel.
- **La sonde « le cran a une valeur pour `relie` ».** L'auteur a écrit une sonde : une copie jetable de `estimerRelie`
  où le prélèvement annoncé du scalpel délie F3, et où l'on mêle les avancements avec et sans second chemin, pondérés par
  (P(c) − P(c'))/P(c). Son code n'est gardé nulle part : ni au dépôt, ni au bloc-notes. Seuls restent le lanceur
  (`sonde-cran.mjs`) et sa sortie (`sonde-cran.txt` : `regler` vide dans les 20 graines, empreintes de la base). J'en ai
  donc écrit une version à moi, dans une copie jetable à 4ba0478. `estimerRelie` y vaut (1 − q) × A(sans second chemin)
  + q × A(F3 gardé relié au prélèvement), avec q = (P(c) − P(c'))/P(c) et P = `partPonts` = 1, 0,92, 0,8.
  - J2-07 au Détour avec `rendre`, graines 1 à 20 : **les 20 parties rendent au bit près celles de la base**
    (`proto-detour.txt`, elle-même identique aux 20 lignes « detour, avec » de `n3-J2-07-run48694055722.jsonl`).
  - L'expert gagne 7 parties sur 20 et ne règle donc jamais le cran.
  - Le mélange relève l'avancement dans 12 graines, d'au plus **50 S** (49,99999…), soit la borne écrite au rapport :
    0,2 × 0,25 × 1 000.
  - Ma sonde n'est pas celle de l'auteur. Elle compte les déclenchements autrement : 12 graines « utiles » chez moi,
    18 graines déclenchées chez lui. Mais elle rend la même conclusion. Voir aussi le mineur 1 plus bas.
- **Proposition au directeur.** Le rapport propose de renvoyer le point à la décision 91 (c), avec J2-16, J2-18 b et
  J2-34. La décision 92 (b) l'a tranché ainsi.

### Mineur 1 de contre-d91b : deux pourcentages de matière mal nommés — **correction tenue**

Recompté sur `docs/v2/j2/batteries/n3-J2-07-run48694055722.jsonl` (`node -e`, matière moyenne des 20 parties par lieu et
par variante) :

| Lieu | Sans `rendre` | Avec | Variation | (M_avec − M_sans)/M_avec | Écrit après correction |
|---|---|---|---|---|---|
| Le détour | 466,42 | 362,19 | −22,35 % | −0,2878 | −22,3 % ; −0,288 |
| Premier contact | 499,67 | 473,29 | −5,28 % | −0,0557 | −5,3 % ; −0,056 |
| La lampe | 122,69 | 140,68 | +14,66 % | +0,1279 | +14,7 % ; +0,128 |

Les trois lieux sont justes. Premier contact, que contre-d91b n'avait pas relevé, est corrigé aussi. La table de J2-07 de
batteries.md nommait déjà la perte, et elle ne change pas.

### Mineur 2 de contre-d91b : 6766a15 sans essai vu en échec — **correction tenue** (écart déclaré)

- **Ce qu'attendait contre-d91b :** un écart déclaré, ou un essai qui morde.
- **Ce que fait la correction :** la première voie, l'écart 7 de lot-d91b.md. Elle dit pourquoi elle n'ajoute pas
  d'essai : deux sondes ne mordent pas.
- **Mesure qui motive 6766a15.** `nice -n 19 node --expose-gc tools/alloc.mjs --lieu detour --chauffe 2000 --tics 5000
  --profil 0`, deux passages à chaque commit, sous charge :

  | Commit | Passage 1 (octets par tic) | Passage 2 (octets par tic) |
  |---|---|---|
  | 67c34e5 | 893,2 | 836,1 |
  | 6766a15 | 629,7 | 620,3 |

  L'auteur écrit 838,2 → 611,6 (−27 %). Mes passages donnent −26 % à −30 %. L'empreinte du rejeu au tic 7 000 est
  2061942362 aux deux commits, celle que l'auteur écrit. Reproduit, à la variation de mesure près (sous charge).
- **Les deux sondes « changement de monde »** (`sonde-monde.mjs`, `sonde-monde2.mjs` de l'auteur, drapeaux des essais R2).
  Je les ai rejouées à 67c34e5, à 6766a15 et à 4ba0478 :
  - sonde 1 : 264 passes jugées. Au premier passage, 1 passe alloue 8 octets à 67c34e5 (la 332e) et 1 passe en alloue
    8 à 6766a15 (la 520e) ; 0 passe alloue à 4ba0478. Aux deux passages suivants, 0 passe alloue à 67c34e5 comme à
    6766a15. `%HaveSameMap` est vrai partout.
  - sonde 2 : 145 passes jugées, 0 qui alloue, aux trois commits.

  Les 8 octets isolés du premier passage ne se reproduisent pas, et ils paraissent des deux côtés. La conclusion de
  l'auteur tient : aucune des deux sondes ne distingue 67c34e5 de 6766a15, et un essai construit sur elles passerait
  avant comme après.

### Mineur 3 de contre-d91b : une des trois corrections de `rendre` sans effet — **correction tenue**

- **Le prototype rejoué.** J'ai posé la correction 1 de l'auteur dans une copie jetable à 4ba0478 : `objectifs-proto.js`
  du bloc-notes, dont j'ai vérifié qu'il ne diffère de `src/logique/lieux/objectifs.js` que par le bloc de la
  correction (`diff` : 21 lignes ajoutées). J'y ai ajouté mon propre compteur, avec la valeur de `estimerRelie` sans
  commande au moment du déclenchement.
- **Le jeu.** J2-07 au Détour avec `rendre`, graines 1 à 20, 62,9 s sous charge :
  - **0 empreinte différente de la base sur 20**, et 7 victoires.
  - Graines 1 à 10 : **24 déclenchements**. Il y en a 9 à la graine 1, 13 à la graine 4, 1 à la graine 6 et 1 à la
    graine 8. 23 ont une base à 0,000. Le dernier, à la graine 8, a une base à 0,500. C'est mot pour mot ce
    qu'écrivent lot-d91b.md (mineur 3) et batteries.md.
  - En plus, graines 11 à 20 : 55 déclenchements de plus, dont un seul avec une base non nulle (graine 16, 0,500), et
    aucune partie changée.
- **Les deux autres corrections.** Leurs sorties (`proto-detour3.txt`, `proto-detour4.txt`) diffèrent de la base dans
  **5** et **16** parties sur 20, avec 7 victoires chacune. `proto-detour2.txt` (la correction 1, cellules reliées au
  cœur) n'en change aucune. C'est ce que dit le rapport : deux corrections seulement ont été éprouvées.

### Mineur 4 de contre-d91b : J2-03 « même souche » est une course — **correction tenue**

- **Où c'est écrit.** Dans batteries.md : la ligne J2-03 de la table de la nuit 3, et un paragraphe dans « J2-03 : le
  biais qui reste et sa cause ». Dans lot-d91b.md : la section J2-03 et la table des mesures.
- **La citation.** Elle reprend le commentaire de `sceneDuelMiroir` (scenes.js). Les deux textes rappellent que le duel
  avec contact reste mesuré par les batteries à souches 1 et 3 (46 et 47 sur 100), que la décision 91 (b) ne fait pas
  juger.

## Décision 92 (a) et (b) : les mesures que la passe de conception reprendra

| Ce que la passe reprend | Où c'est publié | Constat |
|---|---|---|
| Les crans qui font des boucles (92 b) | lot-d91b.md, point 7 au directeur et majeur 1 des corrections (ΔA, ΔR, ΔE, V par lieu ; 0 réglage sur 12 parties ; sonde) | publié, reproduit ici |
| J2-16, J2-18 b, J2-34 (92 b) | batteries.md, nuit 3, « Avant et après » (Franc 0,01, Fort 0,03 / 0,996 ; 119 Boucles, vie médiane 140 tics ; Ouvrage 0/100, 94/100 identiques, 0,562 → 0,464) | publié (chiffres déjà recomptés par contre-d91b) |
| Régression de l'expert au Détour avec `rendre` (92 b) | batteries.md, « J2-07, J2-32 : ce que coûte `rendre` au Détour » ; lot-d91b.md, point 1 (42 → 29 sur 100, 27 graines perdues, 14 gagnées, matière −22,3 %, diagnostic de la graine 2, deux corrections éprouvées) | publié, matière et corrections reproduites ici |
| J2-33, ablation (92 a : « les mesures des nuits 1 et 3 ») | batteries.md, nuit 1, « J2-33 Ablation » (table des sept notions) ; nuit 3 : J2-32 novice 61, 49, 87, 85 sur 100 (la part « avec ») | **en partie** : voir le mineur 2 |

## Défauts

### Mineurs

1. **La sonde du cran que le rapport cite n'est pas rejouable telle quelle.**
   - *Constat.* lot-d91b.md (majeur 1 des corrections, point 7) s'appuie sur une sonde qui donne une valeur au cran pour
     `relie`. Son code n'est gardé nulle part. Le rapport dit « non commise ». Mais le bloc-notes n'a que son lanceur
     et sa sortie : la copie modifiée d'`objectifs.js` a disparu avec la copie jetable.
   - *Reproduction.* Au bloc-notes, `cor-d91b/` contient `sonde-cran.mjs`, `sonde-cran2.mjs` et `sonde-cran*.txt`.
     `grep -l __sonde` ne trouve aucun fichier `.js`.
   - *Ce qui est attendu.* La conclusion est reproduite par une sonde indépendante (plus haut). Le prochain rapport qui
     cite une sonde garde son patch, au bloc-notes ou en annexe, pour qu'elle se rejoue telle quelle.
   - *Gravité.* Aucune conséquence pour le verdict, parce que la correction ne porte que sur le rapport.
2. **Pour J2-33, la nuit 3 ne donne pas de part « privé » ; la décision 92 (a) cite les nuits 1 et 3.**
   - *Constat.* batteries.md, nuit 3 : « Les verdicts J2-33, J2-40 et J2-41 que cette commande imprime aussi ne valent
     rien ici : leurs batteries n'ont pas été rejouées ». La part privée de J2-33 n'existe donc qu'à la nuit 1. Or la
     nuit 1 vient avant que l'expert apprenne `rendre`. Le novice de J2-33 est l'expert à horizon 1 filtré
     (`creerExpertPrive`, « horizon (10 ; 1 : le novice) », expert.js ligne 52). La nuit 3 ne fournit que la part
     « avec la notion » (J2-32 novice).
   - *Autre constat.* « Ce qui reste manqué après la décision 91 (b) » ne nomme pas J2-33. Ce texte vient avant la
     décision 92, qui l'y ajoute.
   - *Ce qui est attendu (au directeur).* La passe de conception prend la part privée de la nuit 1 comme base, en
     sachant qu'elle précède `rendre`. Ou bien J2-33 est rejoué sur `essais/batteries-j2` avant elle : la nuit 1 en a
     coûté 1,415 heure-cœur ; 19,25 sur 40 sont dépensées. Ce n'est pas un défaut des corrections. C'est un écart
     entre la lettre de la décision 92 (a) et ce que batteries.md publie, que le troisième contrôle doit voir.

## Au directeur

- Les corrections b9c8ec7 et 4ba0478 tiennent. Le point « contre-épreuve des corrections » de la décision 92 (b) est
  rempli, et le troisième contrôle peut le tenir pour fait.
- J2-33 (mineur 2) : la part privée publiée ne date que de la nuit 1, avant `rendre`. À dire à la passe de conception,
  ou à rejouer, au choix du directeur.

## Ce qui a servi

Scripts du bloc-notes de la session, non commis :

- de contre-d91b : `cd91b-commandes.mjs` ;
- de l'auteur : `cor-d91b/diag-cran.mjs`, `cor-d91b/sonde-monde.mjs`, `cor-d91b/sonde-monde2.mjs`,
  `d91b/objectifs-proto.js`, `d91b/proto-detour*.txt` ;
- les miens, dans `ccorr/` :
  - `proto-moi.mjs`, le prototype de l'auteur instrumenté ;
  - `sonde-cran-moi.mjs`, la sonde reconstruite ;
  - `poser-sondes.py`, qui pose dans deux copies jetables à 4ba0478 le compteur du prototype et le patch de la sonde
    reconstruite (gardé, pour que la sonde se rejoue telle quelle) ;
  - les sorties `commandes.txt`, `diag-*.txt`, `alloc*-*.txt`, `proto-moi.txt` et `sonde-cran-moi.txt`.

Toutes les autres commandes sont citées dans le texte.
