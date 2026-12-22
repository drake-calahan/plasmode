# Sprint S1 : contre-épreuve du cahier

Contre-épreuve du cahier du sprint S1 (`sprint-s1/SPEC.md`, 1 240 lignes, 40 critères), pour la décision 149 (c) du
cahier du J3. Je n'ai pas écrit ce cahier. Je l'ai jugé comme le ferait un client exigeant, sur les sept points de la
commande : la réponse au message du client et ce qui se voit dès la première tranche ; l'exactitude des règles contre le
code ; la mesure des critères ; les victoires d'Azur, de Carmin et du Noir ; les bornes et l'originalité ; les écarts de
`ressenti.md` ; ce qui casse dans les lieux livrés.

**Verdict : renvoyé.** Le cahier ne compte aucun défaut bloquant, mais cinq défauts majeurs (§ 3, D1 à D5). Ses deux
mesures fondatrices se rejouent au bit près : la file cachée E1 et le siège sans brèche (§ 2). La base A est le bon choix,
et la structure en tranches tient. En revanche, deux règles de la première tranche sont fausses dans le code : l'usure
compte en distance de Chebyshev, et le correctif du scalpel repose sur un faux diagnostic. Une troisième, la Poussée à
vide, invente une raison qui existe déjà. La victoire du Noir n'a pas de plan pour sa vraie contrainte, le calibre de
tronc. Enfin, la tranche montrée au client ne répond pas à deux de ses quatre demandes.

Méthode et sources :
- Copies jetables : `/tmp/contre-s1` (`j3` à 0912212) et `/tmp/contre-s1-j4` (`j4` à d79a6a7). Ces copies sont retirées
  à la fin ; rien n'a été versé dans `j3` ni dans `j4`.
- Toutes les mesures sont **sous charge**, sous `nice -n 19`, avec deux processus lourds au plus. Charge sur une minute :
  6,7 à 8,9 (`uptime`).
- Sondes et relevés : `sprint-s1/contre-epreuve/`.

## 1. Les sept points, en bref

| Point | Verdict | Où |
|---|---|---|
| (1) Réponse au client, première tranche visible | partiel. « Plusieurs points » et « victoire d'Azur » se voient dès T1. « Plusieurs interactions sur l'Appel » s'y réduit à « d'abord », et les organes n'y sont que sur captures. Premier contact devient trivial (naïf 10 sur 10) dans la tranche montrée | D5 |
| (2) Règles exactes, déterministes, implémentables | non. Usure en distance de Chebyshev (D1), scalpel mal diagnostiqué (D2), raison `tresorVide` en double et règle non commutée (D3), plus 9 mineurs | D1 à D3, m1 à m9 |
| (3) Critères mesurables et non triviaux | oui pour l'essentiel. S1-11 nomme un joueur inerte que l'outil n'a pas ; S1-24 compare à « la même graine sans raid » sans variante pour cela ; S1-23 compte comme fenêtre tout jalon franchi | m10, m11, m12 |
| (4) Victoires gagnables, avec preuve ou plan | Azur : prouvée et rejouée. Carmin : plan de mesure avec règle d'arrêt (un mineur dans la règle de choix). Noir : le plan ne vise que l'Œil et ignore le calibre D ≥ 100, loin des D mesurés de 7,6 à 25,9 | D4, m13 |
| (5) Bornes et originalité | tenu : 1 240 lignes, 40 critères (S1-01 à S1-40, sans doublon), aucun nom de jeu existant, aucun nom de personne | — |
| (6) Écarts graves de ressenti.md | les 10 ont un lot. L'écart 4 est corrigé sur un faux diagnostic (D2) ; les écarts 9 et 10 n'ont pas de critère qui les mesure ; le point 6 du § 6 de ressenti.md n'est ni repris ni refusé | D2, m14 |
| (7) Casses nommées | presque. Manquent la Poussée des rivales (D3), la décision 90 a et J3-93 (toucher une colonie), les lecteurs de l'événement `delie` | D3, m15 |

## 2. Vérifications rejouées

| Point vérifié | Commande | Résultat | Verdict |
|---|---|---|---|
| E1, la file cachée (base) | `PROTO_SERVICE=base nice -n 19 node proto/file-appels.mjs eveil 1 10 300 68,52 72,30` (patch de proposition-a appliqué), puis `resume-e1.mjs` | B : premier pas 169, atteinte 929 ; les deux 929 | tenu, au bit près du cahier |
| E1, attrait relatif | même commande, `PROTO_SERVICE=relatif` | B : premier pas 29, atteinte 814 | tenu |
| E1, « d'abord » | `PROTO_SERVICE=relatif PROTO_POIDS=2 …` | B atteinte 519, A 774 ; B avant A dans **10 graines sur 10** (`e1-dabord.jsonl`). Mesuré avec un bonus de 2 et non de 3 : le cahier le dit (§ 2.2 renvoie à A, E1 avec B = 2) | tenu |
| Merci, règle d'aujourd'hui | `nice -n 19 node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs naif --json` | naïf 0 merci sur 10 ; compte maximal 0 ou 1 | tenu |
| Siège sans brèche, **règle exacte du § 2.9** | `PROTO_MERCI=siege PROTO_EXACT=1 … --joueurs naif,naifContact,ecran` | naïf 10 sur 10 (médiane 2 741) ; naifContact 10 sur 10 ; écran 9 sur 10 (médiane 2 901, graine 4 perdue) | tenu (voir la note) |
| Noms cités dans `j3` | `grep` dans `/tmp/contre-s1` | existent : `calculerAttrait` (l. 41), `JETONS_ACTE_I` et `JETONS_ACTE_II` (l. 124 et 126), `VERROU_JETON`, `verifierIntentions`, `JETONS_MAX` (corps.js l. 277), `evaluerMercis` (condition l. 98), `assiegee` (l. 57), `MERCI`, `TENU_MIN` (regle.js l. 34), `masqueDescente` (point d'appel de appels.js et veines.js), `COUPE.entaille`, `gPointe`, `gExploratrice`, `candidatRaid` (l. 380), `RONDE_RAID`, `PERTE_CITERNE`, `tauxPerteCiterne`, `PART_MORDUE`, `FU_CITERNE` 1,2, commandes 17 et 18, champs 1 à 47 (48 à 50 libres), types d'épingle 1, 2, 3, 5 (4 réservé à la route), `cibleAppel`, `appelSurCorps`, touches libres C, E, F, G, T, V, B (seul `src/main.js` de la v1 lit F, G et V) | tenu, sauf D3 et m1 à m3 |
| Outils cités | existence et variantes | existent : `merci-contact-v1.mjs` (joueurs `ecran`, `naif`, `naifContact`), `verif-carmin.mjs` (`complet`, `sansParade`, `sansCiterne`, `cueillirSansCiterne`, `naif`, `aleatoire`, `inerte`, `lectureRaids`), `verif-dedale.mjs`, `verifier-ecran.mjs`, `arene-ecran.mjs --lieu`, `delie-carmin-l35.mjs`, `ordre.test.mjs`, `allocations-ecran.mjs` ; dans `j4` : `verif-lieux-j4.mjs` (`complet`, `sansOeil`, `--dessin`), `j4-ecran-noir.test.mjs`, `puceOeil`, `feuilleOeil` | tenu, sauf m10 |
| Bornes | `wc -l SPEC.md` ; `grep -c '^\*\*S1-[0-9][0-9]'` ; recherche des doublons | 1 240 lignes ; 40 critères ; aucun doublon | tenu |

**Note sur le siège.** Le prototype de C (`proto-c.patch`, traiter.js) change aussi le compte, en dehors du texte de C3 et
du § 2.9 : dès que `PROTO_MERCI` est posé, un pas sans pression décrémente le compte du joueur (`M[a].compte--`) au lieu
de le remettre à 0. La mesure qui fonde la proposition 10 a donc été prise sous deux règles, dont une seule est écrite.
J'ai rejoué la règle seule, sans le décrément (`PROTO_EXACT=1`, `contre-epreuve/proto-c-exact.diff`). Les chiffres sont
identiques : la proposition 10 tient. Le lot S1-1 doit le savoir : la variante du prototype n'est pas la règle.

## 3. Défauts majeurs

### D1. L'usure compte en distance de Chebyshev : sur Le dédale, elle retirerait des Appels qui avancent

- **Où.** § 2.4 : « Progrès : la distance de **Chebyshev** de la cible (du jalon courant) à la plus proche cellule de
  l'organisme a baissé ». C'est contraire à la convention du § 2 du même cahier (« les distances sont en unités du
  chanfrein 5-7, murs compris, comme `calculerAttrait` »).
- **Le problème.** Le service relatif calcule déjà, chaque seconde, `dmin_p` en distance géodésique (§ 2.1). Pourtant
  l'usure en prend une autre, qui ignore les murs : un corps qui contourne un mur s'éloigne à vol d'oiseau tout en se
  rapprochant par le chemin.
- **Mesure.** `contre-epreuve/usure-cheb.mjs` joue le Scripté d'aujourd'hui, sans rien changer à la règle. Chaque seconde,
  pour chaque épingle d'Appel (types 1 et 2), il relève si chacune des deux distances a baissé. Il compte les épingles
  qu'une usure de 300 tics retirerait.

  | Lieu | Graines | Épingles | Usées en Chebyshev | Usées en géodésique |
  |---|---|---|---|---|
  | Le dédale | 1 à 10 | 86 | **51** (59 %) | **0** |
  | La lampe | 1 à 10 | 94 | 27 | 22 |
  | Éveil | 1 à 10 | 63 | 14 | 7 |
  | Le détour | 1 à 10 | 173 | 5 | 4 |

  Commandes : `nice -n 19 node proto/usure-cheb.mjs <lieu> 1 10`. La graine 1 du Dédale est lue au terminal (8 épingles,
  5 contre 0) ; les autres lignes sont dans `usure-*.jsonl`. C'est un premier ordre : une épingle retirée change la suite
  de la partie.
- **Conséquence.** Le dédale est le lieu où le cahier ouvre la Route (§ 2.8) et où C mesurait 38 % d'épingles coincées.
  La règle écrite y retirerait plus d'une épingle sur deux, alors que le Scripté les fait progresser. L'essai prévu
  (« une épingle qui progresse d'une cellule toutes les 29 s ne s'use jamais ») ne prendrait pas ce cas, puisqu'il ne dit
  pas en quelle distance la cellule est gagnée.
- **Attendu.**
  - Le progrès se lit sur `dmin_p` (géodésique, déjà calculé), ou sur les cellules tenues.
  - L'état « distance à la seconde d'avant » et « tenues à la seconde d'avant » est déclaré : aujourd'hui, seul
    `sansProgres` l'est.
  - Un essai sur une scène à mur, où la distance de Chebyshev monte pendant que la distance géodésique baisse, et la
    sonde ci-dessus rejouée avec la règle retenue.

### D2. Le scalpel du Détour : le « correctif » repose sur un faux diagnostic

- **Où.** § 2.11, « Correctif », et proposition 13 : « l'annonce du premier prélèvement du scalpel du Détour est publiée
  dans la trame à son tic d'annonce, comme la seconde […] c'est un bogue, pas une règle ». L'essai de T1 demande que le
  décompte « tombe à ± 1 tic du premier prélèvement ».
- **Le code.** `finDeRonde` (observateur.js l. 369 à 382) appelle `annoncerScalpel`, qui **ne publie rien** sans Pont ni
  Tronc suivi vivant (l. 401 : « rien sans Pont ni Tronc suivi vivant »). Sans annonce, `prelever` ne trouve aucune ligne
  (l. 453), et il n'y a **pas de prélèvement**. L'annonce manque parce que la logique l'a sautée, par une règle écrite. Ce
  n'est pas une annonce perdue en route vers la trame.
- **Mesure.** `contre-epreuve/scalpel2.mjs` joue le Scripté du Détour, graines 1 à 5, et relève les événements
  `annonce` et `intervention` (`scalpel-detour.txt`) :
  - graines 1 et 3 : aucune annonce au tic 1 799, aucune intervention au tic 3 599 ;
  - graine 5 : l'annonce de 3 599 manque ;
  - graines 2 et 4 : les deux annonces et les deux prélèvements ont lieu.

  Sans joueur, `etatJ2.observateur.annonces` reste vide jusqu'au tic 3 601.
- **Conséquence.**
  - L'essai d'abord ne peut pas tenir sur les graines où il n'y a pas de premier prélèvement.
  - « Publier l'annonce » sans cible demande une règle neuve : le scalpel choisit toujours une cible. Le cahier ne la
    propose pas au directeur.
  - Le mensonge que voit le joueur est à l'écran : avant toute annonce, la Menace affiche une date tirée des données du
    lieu, que la logique ne tiendra peut-être pas.
  - L'écart 4 de ressenti.md, l'un des dix plus graves, n'est donc pas corrigé par ce qui est écrit.
- **Attendu.** Le choix est à porter au directeur, mesures à l'appui :
  - (a) l'écran ne date le scalpel qu'à son annonce : avant, « Le scalpel peut frapper à 6:00 s'il trouve un pont », et
    la frise dit « possible » et non « daté » ;
  - (b) une règle neuve, où le scalpel annonce toujours, avec une cible de repli.

  L'essai suit le décompte sur les graines où l'annonce existe, et vérifie, sur les autres, qu'aucune date n'est montrée.

### D3. La Poussée à vide : une raison inventée qui existe déjà, et une règle non commutée qui touche les rivales

- **Où.** Proposition 21, § 2.15 et § 0.4 : « refusée si le trésor S du cœur payeur est sous 5 S ; raison `tresorVide`
  (33) », présentée comme une raison neuve.
- **Le code.** La raison existe déjà : `'trésor vide': 17` (commandes.js l. 36). La Poussée la donne déjà, sous
  `POUSSEE.tresorMin` = 1 (poussee.js l. 20 et 71). La proposition consiste donc à changer `tresorMin` de 1 à 5, sans
  raison neuve.
- **Ce qui casse.** `pousser` sert aussi la Poussée du raid de Carmin (`quantiteRaid`, poussee.js l. 57 à 82) et celle
  d'Azur.
  - Passer à 5 S change les rivales dans tous les lieux, en dehors de toute donnée de lieu. C'est contraire à la règle
    du § 2 (« chaque règle est ouverte par une donnée de lieu ; absente, la règle d'avant joue ») et au risque du § 5.
  - Une Poussée jouée entre 1 et 5 S dans un journal gelé du J1 ou du J2 change d'empreinte.
  - Rien de cela n'est au § 6.2.
- **Attendu.**
  - Garder la raison 17 et proposer `tresorMin` 5 comme donnée (au joueur seul, ou commutée par lieu).
  - Retirer le code 33 réservé.
  - Ajouter au § 6.2 les Poussées des rivales et les journaux concernés.
  - Un essai : le raid de Carmin avec un trésor entre 1 et 5 S, avant et après.

### D4. Le noir : le plan ne vise que l'Œil, et la victoire demande un calibre que rien ne mesure

- **Où.**
  - § 1, tableau : « victoire inchangée (6 gisements révélés, calcites reliées) ».
  - S1-31 : « complet ≥ 9 sur 10 et révèle une calcite avant le tic 7 200 ».
  - § 4.6 : « les points 2, 5, 6 et 7 de lot-l11-3.md § 9 entrent ici ».
- **Les pièces.**
  - L'objectif du Noir est `{"type": "revele", …, "dCalibre": 100}` (noir.json l. 36). Chaque calcite doit être tenue par
    un chemin dont chaque arête a **D ≥ 100** (cahier du J4, l. 2629).
  - Le point 5 de lot-l11-3.md § 9 relève « D 7,6 à 25,9 sur le chemin d'une calcite tenue, loin des 100 de l'objectif ».
    La graine 4 révèle la calcite 9 au tic 5 355, avec D 7,6.
  - Le contenu du lot S1-4 (§ 4.6, points 1 à 5) ne traite ni le point 5 (l'économie du Noir) ni le point 6.
- **Conséquence.**
  - Révéler une calcite, ce que S1-31 mesure, ne gagne pas.
  - Rien ne montre ni ne planifie comment le Scripté atteint D ≥ 100. Il faut des facteurs de 4 à 13 sur les D mesurés.
  - La victoire du Noir n'est rendue gagnable ni par une preuve ni par un plan de mesure qui vise sa vraie contrainte.
- **Attendu.**
  - Une sonde du calibre sur le chemin des calcites, au même rang que la sonde de maturité (§ 4.6, 2).
  - L'ordre des leviers si elle manque (Tenir sur le chemin, Poussée vers la calcite, ou une donnée de `dCalibre` au
    directeur).
  - S1-31 récrit : « gagne », pas « révèle ».
  - La victoire décrite en entier au tableau du § 1.

### D5. La tranche montrée au client répond à deux de ses quatre demandes, et rend Azur triviale

- **Où.** § 4.2 et § 4.3. T1 contient : service parallèle, « d'abord », prise, usure, jetons, siège, retours. T2 porte
  Tenir, Route, la frise et la riposte, et n'est « montré au client » qu'avec T3.
- **Constat.**
  - Le client demandait quatre choses : plusieurs points, plusieurs interactions sur l'Appel, des organes plus poussés,
    une victoire d'Azur claire.
  - Dans la campagne qu'il rejouera après T1 (Éveil, Le détour, Premier contact, La lampe) :
    - **aucun ordre neuf** sur l'Appel n'existe, hors « d'abord » ;
    - **aucun organe** n'existe : les sites et colonies sont de l'acte II, et la feuille gisement et le glyphe de site
      ne se voient qu'à Carmin, non livré, donc par captures.
  - Le siège sans brèche y entre **sans la riposte** (T2). Or le cahier lui-même mesure le naïf à 10 sur 10, « au-dessus
    de la bande du novice ». Le client a écrit qu'il veut du défi : la seule victoire réparée de la tranche se gagne sans y
    penser.
  - C'est ce que la commande appelle « la première tranche se verra-t-elle en jouant » : elle se verra, mais comme une
    correction, pas comme la variété demandée.
- **Attendu**, une des trois voies, au choix du directeur :
  - (a) Tenir sur le corps et sur un gisement entre dans T1. C'est la seule forme mesurée (E5, × 2,2 au Détour), sans
    l'entaille ; elle donne un second ordre dès Le détour. La riposte est mesurée dans T1, et adoptée si le naïf entre
    dans 5 à 8 sur 10 (S1-15 avancé).
  - (b) T1 n'est montré qu'avec T2.
  - (c) Le cahier dit au directeur, en clair, que T1 ne répond qu'au second message (le ressenti) et à Azur, et le
    message au client le dit aussi.

## 4. Défauts mineurs

| # | Où | Constat | Attendu |
|---|---|---|---|
| m1 | § 2.3 | « `TENU_MIN` = 8 de `regle.js`, même lecture » : regle.js lit `compte[g] >= TENU_MIN` (l. 160), jamais min(8 ; cellules). Un gisement de 5 cellules n'y est jamais tenu. « Relu, pas refait » lit `monde.travail.lieuCompte` (travail, non sauvé), écrit au tic ≡ 0 et lu au tic ≡ 9 : après une restauration, le relevé manque | dire que min(8 ; n) est une règle neuve ; porter le compte dans l'état déclaré, ou le recalculer à la restauration ; un essai de restauration au tic ≡ 5 |
| m2 | § 2.16 | l'événement `delie` porte déjà a1 org, a2 corps, a3 cellules (coeur.js l. 620, trame.js l. 197) : il n'a **aucun argument libre**. La cellule de la rupture n'est pas connue au tic ≡ 9 où il est publié : la mort a eu lieu plus tôt, à `enterrer` | un événement neuf (`rupture`, numéro sous 80) publié à `enterrer` avec la cellule et la cause ; `delie` inchangé |
| m3 | § 2.7 | « comme sur un Blindage » : le Blindage n'existe pas dans la logique (seul lexique.js le nomme). L'entaille de coupe.js entaille d'abord, puis tranche au second coup. Le cahier ne dit pas si un second coup sur une arête déjà entaillée **dans Z** coupe. Si non, le pont tenu est immunisé, le raid (deux coupes) est toujours paré, et S1-24 (≥ 50 % sauvés) devient trivial. Le « disque de rayon 6 » n'a pas de métrique | trancher le second coup et la métrique du disque ; un essai à deux coupes dans Z |
| m4 | § 2.2, § 2.6, § 2.15 | raisons nommées `intentionInconnue`, `notionFermee`, `verrou` : dans le code, ce sont des chaînes (`'intention inconnue'` 7, `'notion fermée'` 1, `'verrou'` 6) | les noms du code |
| m5 | § 2.13 | `fermer` et `ouvrir` vérifient d'abord la notion `sphincter` (commandes.js l. 486), puis `basculerSphincter`. À Carmin, sans la notion `sphincter`, sceller une Citerne serait refusé « notion fermée » avant d'atteindre la Citerne | dire l'ordre des refus (notion `sceller` pour une Citerne, `sphincter` pour un Sphincter) |
| m6 | § 2.10 | « le gisement qu'elle a perdu » : aucun état ne le garde. `assiegee` ne dit que « aucune cellule sur un gisement non vide » | déclarer l'état (dernier gisement occupé par Azur, avec son tic) ou définir la cible autrement |
| m7 | § 2.1 | les champs d_p sont « bornés à la portée plus dmin_p », calculés à la pose. Si le corps recule, dmin_p dépasse la borne et l'attrait tombe à 0 sans refus | recalcul du champ quand dmin_p dépasse sa borne, ou une borne fixe ; un essai |
| m8 | § 0.1, § 3.4 | lignes citées décalées à la tête de `j3` (0912212, et non c8e02b1) : acte1.js l. 151 n'est pas l'objectif de La lampe | citer par nom de constante (le cahier dit « le code fait foi » : sans effet de jeu) |
| m9 | § 4.5, 4 | la règle de choix passe à la proposition 18 (colonies à 65 P) quand aucune combinaison ne tient S1-26 **et** S1-27. Or 65 P rend la victoire plus dure : la 18 ne répare que S1-27, jamais S1-26 | la 18 seulement quand S1-26 tient et S1-27 manque ; sinon, le seuil de stock, puis l'arrêt |
| m10 | S1-11 | « puis le joueur inerte » : `merci-contact-v1.mjs` ne le connaît pas (`JOUEURS` = ecran, naif, naifContact). L'inerte de C est `proto-c/inerte-contact.mjs`, hors du dépôt | ajouter le joueur `inerte` à la sonde, essai d'abord |
| m11 | S1-24 | « contre la même graine sans raid » : aucune variante de `verif-carmin.mjs` ne coupe le raid (`sansParade` le laisse) | nommer la variante (`sansRaid`) et l'ajouter |
| m12 | S1-23 | « ou un jalon de la frise franchi » compte comme fenêtre tout jalon, y compris une fin de ronde ou la faim, qui n'ouvrent pas de choix. Le critère se remplit en ajoutant des jalons | ne compter que les jalons qui ouvrent un geste (usure, raid, scellé, Moisson, examen) |
| m13 | § 1 et S1-29 | Carmin : la meilleure combinaison mesurée gagne 4 sur 10, et les graines 4 à 6 s'effondrent quelle que soit la variante (0,1 à 22,1 P). Les seuils (Scripté 9 sur 10, écran 7 sur 10) n'ont pour plan que la sonde des Appels répétés. La règle d'arrêt est écrite et honnête | ajouter la sonde des graines 4 à 6 comme porte de T3 : si elle ne lève pas leur stock au-dessus du seuil plancher, au directeur avant tout code |
| m14 | ressenti.md | écart 9 (site introuvable) et écart 10 (marques et pioche jamais montrées) : un lot, mais aucun critère qui les mesure. Le point 6 du § 6 (Retenue à Piller par défaut) n'est ni repris ni refusé | un critère d'écran : glyphe présent, feuille au premier toucher, marques sur la carte de fin ; une ligne sur le point 6 |
| m15 | § 6.2 | manquent : la décision 90 a du J2 (toucher son corps sur un gisement révélé donne l'Appel), que la proposition 19 change pour les colonies ; J3-93 (1 000 touchers bruités) ; les lecteurs de l'événement `delie` (trame.js, écran) si m2 n'est pas suivi | les nommer, avec leur remplaçant |

## 5. Ce qui tient, et doit rester

- **La base A et sa mesure.** Elle seule trouve la cause du « on pose 2 objectifs et on attend » dans la règle. Le
  rejeu E1 donne exactement 169 → 29 tics, et « d'abord » est obéi 10 fois sur 10.
- **Le siège sans brèche**, mesuré sous la règle écrite et rejoué : naïf 0 → 10 sur 10, écran 9 sur 10.
- **La commutation par donnée de lieu** (`service`, `usure`, `jetonsJoueur`, `siege`, `riposte`, `ordres`). Elle protège
  les journaux du J1 et du J2, à l'exception de D3.
- **Les numéros réservés** : champs 48 à 50 et commandes 19 et 20 sont libres dans `j3` comme dans `j4` (j4 prend les
  champs à partir de 60). Les touches choisies sont libres et portent le même signe en AZERTY et en QWERTY.
- **La règle d'arrêt de Carmin** et la publication de chaque variante, même rejetée.
- **Le joueur neuf avec verbatim** (S1-14, S1-33 à S1-35), qui répond au second message du client.

## 6. Au directeur

1. D1 à D5 sont à corriger dans le cahier avant toute décision sur les propositions 5 (usure), 13 (scalpel), 21
   (Poussée), 23 (l'Œil) et 24 (montrer T1). Les autres propositions ne dépendent pas de ces défauts.
2. Pour D2, un choix est à faire entre (a) n'afficher la date qu'à l'annonce et (b) une règle neuve où le scalpel annonce
   toujours. Ma proposition est (a) : elle ne change aucune règle ni aucune empreinte du Détour, et elle supprime le
   mensonge. Mesure : `scalpel-detour.txt`.
3. Pour D5, ma proposition est la voie (a) : Tenir sur le corps et sur un gisement (E5), plus la riposte mesurée, dans
   T1. Le coût estimé par A pour Tenir est faible devant les ≈ 1 580 lignes de T1, et c'est la seule voie qui montre au
   client un second ordre et une victoire d'Azur qui demande un effort.
4. Le prototype de C change le compte de la merci (décrément) sans le dire. La règle écrite a été rejouée et tient ; le
   lot S1-1 ne doit pas reprendre le décrément.

Pièces de cette contre-épreuve (dans `sprint-s1/contre-epreuve/`) :
- `usure-cheb.mjs` et `usure-*.jsonl` (D1) ;
- `scalpel2.mjs` et `scalpel-detour.txt` (D2) ;
- `proto-c-exact.diff`, `exact.jsonl` et `base-naif.jsonl` (le siège) ;
- `e1-base.jsonl`, `e1-relatif.jsonl` et `e1-dabord.jsonl` (E1).
