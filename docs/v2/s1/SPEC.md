# PLASMODE v2 : le sprint S1 (cahier des charges)

Cahier du sprint S1, écrit le 21/12 au soir pour la décision 149 (c) du cahier du J3 (§ 0.33). Il part de l'audit UX
(`audit.md`, décision 149 a), de la passe « intention contre ressenti » (`ressenti.md`, 149 e) et des trois propositions
indépendantes (`proposition-a.md` tactique spatiale, `proposition-b.md` économie et organes actifs, `proposition-c.md`
conflit et rythme, 149 b). Il retient une base, y greffe le meilleur des deux autres et dit pourquoi (§ 0.2). **Ce cahier
est adopté** (décision 151 du cahier du J3, § 0.34), avec les précisions 151 (a) à (i), portées dans le texte ; la forme
d'avant de chaque passage corrigé est citée à la fin (« Corrections du directeur »).

**But.** Le client a écrit, le 21/12 à 21 h 17 (Paris) : « les mecaniques de la creatures sont prometeuse mais
concretement on pose que 2 objectif et on attend, je n'ai pas vu comment intimer une stratégie et avoir une variété dans
le gameplay, pouvoir poser plusieurs point, avoir plusieurs interaaction sur l'appel, pouvoir interragir avec les organes
de maniere plus poussé. contre azure la victoire ne se declanche pas ou alors les conditions ne sont pas clair », puis à
21 h 35 : « refais une passe sur le gaming experience, les mecanique du design vs le ressenti user sont en decallage ».
Il joue au clavier et à la souris, et veut du défi, un jeu à la croisée d'un 4X et d'une simulation où l'économie et la
croissance comptent. S1 rend la campagne de `j3` (Éveil, Le détour, Premier contact, La lampe, Carmin ; Le dédale joué
seul) et Le noir de `j4` jouables dans ce sens : plusieurs points qui poussent vraiment ensemble, un Appel qui porte un
ordre, des organes qui se manient, des échéances datées, des victoires d'Azur, de Carmin et du Noir gagnables et
comprises, et un retour au geste qui ne trahit plus l'intention.

**Règles de lecture**, reprises des cahiers du dépôt :
- Un chiffre cité vient d'une pièce nommée (audit, ressenti, propositions, rapports de lot) avec sa commande ; l'Annexe B
  les range. Les mesures des propositions ont été prises **sous charge**, sur des prototypes jetables commutés par
  variables d'environnement, que ce cahier n'a pas rejoués.
- **Choix** : ce que ce cahier tranche là où les pièces se taisent, avec sa raison (Annexe A). Un Choix vaut décision
  une fois le cahier accepté.
- Les noms de fonction, de champ et de fichier sont ceux du code de `j3` à c8e02b1 (V1 b et c compris), relus à 0912212
  à la reprise, et de `j4` à d79a6a7. Si le code a changé un nom, le code fait foi, et le rapport du lot le signale. Les
  textes de l'écran sont cités par leur constante (`OBJECTIFS_PANNEAU.tenir`), non par leur ligne, qui dérive.
- Les raisons de refus sont les chaînes du code (`'trésor vide'`, code 17), jamais un nom inventé.
- **Reprise.** Ce cahier a été renvoyé par sa contre-épreuve (`contre-cahier.md` : D1 à D5, m1 à m15) et corrigé ;
  la dernière section (« Reprise après contre-épreuve ») dit, défaut par défaut, ce qui a changé et où.
- Les touches sont nommées par leur place physique (`code` du navigateur, lu par `gestes.js`) ; on n'emploie que des
  lettres qui portent le même signe en AZERTY et en QWERTY (B, C, E, F, G, T, V), plus Tab, Entrée, Suppr, Maj, Échap.
- « Sous charge » : 4 cœurs partagés avec une autre file, `nice -n 19`, deux processus lourds au plus. Aucune mesure de
  coût n'est permise tant que la décision 147 tient.

**En bref.**

| | |
|---|---|
| Base retenue | **Proposition A** (tactique spatiale), parce qu'elle seule a mesuré la cause du « on pose 2 objectifs et on attend » dans la règle : l'attrait est un maximum sur les épingles, le corps sert une épingle à la fois et les autres attendent dans une file cachée (E1 : la seconde épingle pousse 16,9 s après sa pose) ; et qu'un jeton de plus n'y change rien (E2). Sans elle, les jetons de plus de B et de C ne donnent pas de jeu |
| Greffes de C | le siège d'Azur sans brèche (naïf 0 → 10 mercis sur 10) et la riposte d'Azur ; la frise des échéances (champ 48) et le scalpel daté à son annonce seulement ; le raid de Carmin joué quand il est candidat (5 graines sur 10) ; l'épingle usée (fondue avec l'épingle caduque de A) ; l'Œil dans la logique et [Tourner] ; la sonde de rythme |
| Greffes de B | Sceller la Citerne et la Moisson datée (la piste de l'équilibre de Carmin, S* = R/λ ≈ 80 P) ; la feuille gisement au toucher d'une colonie ; l'examen et la marge affichés ; une seule grandeur de P et la perte du pouls (champ 49) ; Tenir comme parade du pont délié |
| Reporté, mesure d'abord (T5) | Nourrir l'Appel, Puiser le Lobe, Destiner un germe (B) ; Écarter, Encercler, aperçu de délai (A) ; Éclosions (C) ; Cœur relais (A et B, définition E4c) |
| Écarté | Thésauriser et « 100 P tenus 3 pouls » (réfutés par B) ; la Citerne fermée qui perd un quart (C, non mesurée, doublon de Sceller) ; Renforcer comme verbe séparé (fondu dans Tenir) |
| Tranches | T1 = lot S1-1 « ressenti » (un lot, montré au client ; avec Tenir sur le corps et sur un gisement et la riposte d'Azur mesurée, si la voie (a) de la proposition 24 est adoptée) ; T2 ordres et rendez-vous ; T3 Carmin mis en jeu ; T4 l'Œil du Noir (`j4`) ; T5 fenêtres et économie, conditionnel ; T6 campagne, joueur neuf, publication |
| Critères | 40, S1-01 à S1-40 (§ 4.9) |
| Propositions au directeur | 24, plus 13 bis (le scalpel) et 23 bis (le calibre du Noir) (§ 0.3), toutes adoptées (décision 151) |

## 0. Prérequis et propositions au directeur

### 0.1 État d'entrée

**Branches.** `j3` à c8e02b1 (« v2 : V1, le banc des captures de Premier contact »), après les commits de V1 (a, b,
c) : sonde `tools/sondes/merci-contact-v1.mjs`, champ 47 « Voies de la rivale », panneau Objectif à deux voies, Menace
« À ta merci », `src/interface/textes/fins.js` (cause en clair et « Pour gagner : … » pour les six lieux, « Temps
écoulé » au lieu de « Fin datée »). Le rapport `docs/v2/j3/lot-v1.md` était dans la copie de travail, non commis, au
moment de la lecture ; le point (e) de V1 (joueur neuf) revient à un autre agent. `j4` est gelée à d79a6a7.

**Ce que disent les mesures** (sources au § B.1) :

| Mesure | Valeur | Source |
|---|---|---|
| Décisions du joueur par minute, campagne jouée à l'écran | 1,0 (54 en 53:53) | audit.md § 1 |
| Part du temps en intervalles de plus de 30 s sans décision | 85 % | audit.md § 1 |
| Verbe dominant | l'Appel, 40 décisions sur 54 | audit.md § 3 |
| Épingles simultanées au plus | 2 à l'acte I, 3 à l'acte II (`JETONS_ACTE_I`, `JETONS_ACTE_II`, intention.js l. 124 et 126) | audit.md § 1 |
| Gestes perdus | 15 sur 6 lieux (12 sans message, 3 avec un message faux), et 2 Appels non voulus (clic sur une bulle) | audit.md M1 |
| Gestes sans retour visible sous 1 s | 4 sur 28 (14 %) | ressenti.md § 2 |
| Gestes dont l'effet voulu ne se voit pas à 10 s | 5 sur 28 (18 %) | ressenti.md § 2 |
| Événements importants sans cause affichée | 9 | ressenti.md § 2.1 |
| Plus longues plages sans texte nouveau ni offre | 99 s (Éveil), 191 s (Premier contact), 275 s (Carmin) | ressenti.md § 2 |
| File cachée des épingles (Éveil, graines 1 à 10, deux Appels au tic 300) | la seconde épingle pousse pour la première fois 169 tics après sa pose (médiane) ; les deux sont atteintes à 929 | proposition-a.md § 1.1 (E1) |
| Jetons de plus, règle d'aujourd'hui | victoire du Scripté d'Éveil à 1 530, 1 500 et 1 500 tics avec 2, 3 et 4 jetons | proposition-a.md § 1.2 (E2) |
| Trous de plus de 30 s sans fenêtre (événement de trame qui ouvre un choix), politique à l'écran | 27 à 46 % du temps selon le lieu ; plus long trou 38 à 96 s | proposition-c.md § 1.2 |
| Premier contact, merci | politique à l'écran 9 sur 10, toutes par le siège (brèche coupée) ; naïf 0 sur 10 | lot-v1.md § 1.2 |
| Carmin, Scripté complet | 0 victoire sur 10 (J3-64), 0 sur 20 (J3-70) ; stock plafonné vers 77 à 80 P pour 100 P ; 0 raid | lot-l3-6.md, en bref ; lot-l3-5.md |
| Carmin, meilleure variante de la décision 145 (e) | c1 + b2 : 0 sur 10, meilleur stock 99,45 P | lot-l3-5.md, en bref |
| Carmin, relecture neuve | renvoyée : J3-64 et J3-70 ne tiennent pas ; un sort Dévorer de Carmin sur le cœur du joueur n'est annoncé que par une étiquette de 14 px | relecture-carmin.md |
| Le noir | 0 sur 10 (Scripté et politique à l'écran) : l'Œil n'existe pas dans la logique ; aucun Éventail ni site à la première trame | lot-l11-3.md § 9 ; lot-l11-5.md |

**Ce qui marche, à garder** (audit.md § 4, ressenti.md § 4) : le retour immédiat de l'épingle, du jeton, de la question
« Remplacer quelle épingle ? », de la feuille, du fantôme et de la lentille ; le télégraphe de la lampe posé sur la
carte ; la Menace datée de Carmin ; la bulle de première rencontre qui pointe l'objet ; le carnet qui commente en une
ligne ; la carte de fin qui dit pourquoi (Carmin, puis tous les lieux depuis V1 c).

### 0.2 Les trois propositions, et le choix de la base

**Tableau de choix.** Chaque ligne est une demande du client ou une exigence de la décision 149 ; la case dit ce que la
proposition apporte et si c'est mesuré.

| Demande ou exigence | A, tactique spatiale | B, économie et organes | C, conflit et rythme |
|---|---|---|---|
| « On pose 2 objectifs et on attend » : la cause | **mesurée dans la règle** : file cachée (E1), jetons inutiles sans service parallèle (E2) | mesurée dans l'économie : le trésor dort 59 à 64 % du temps à Premier contact sur 3 graines sur 5 (§ 1.2) | mesurée dans le rythme : 27 à 46 % du temps en trous > 30 s (§ 1.2) |
| Poser plusieurs points | **M1 mesuré** : 2e épingle à 2,9 s au lieu de 16,9 s ; M5 jetons par lieu | jetons 3 et 4, non mesurés ; Cœur relais (+1 jeton) | jetons 3 dès Le détour, non mesurés ; usure |
| Plusieurs interactions sur l'Appel | **d'abord (mesuré), Tenir, Route (mesurée au Dédale), Renforcer (mesuré au Détour)**, Écarter, Encercler | Nourrir (mesuré : ne domine pas), Tenir (Poste) | Tenir, Chaîner, usure |
| Organes plus poussés | M7 : Tenir sur un site, formes vers organes (non mesuré) | **Sceller (mesuré, + 6 à + 23 P)**, Moisson (mesurée), Puiser, Destiner, Cœur relais, Œil Fixer | Citerne fermée (non mesurée), **Œil [Tourner] avec géométrie mesurée** |
| Azur : victoire claire et déclenchable | Encercler (non mesuré) | Nourrir la Morsure (non mesuré) | **siège sans brèche mesuré : naïf 0 → 10 sur 10, inerte 0** |
| Carmin mis en jeu (149 c) | non (0 sur 5 dans les deux règles ; Scripté bloqué à 9 décisions) | **piste de l'équilibre S* = R/λ, 17 variantes mesurées, meilleure 4 sur 10** | **raid joué : 5 graines sur 10** ; Éclosion de P (non mesurée) |
| L'Œil du Noir (149 c) | Éventail dessiné (non mesuré) | Fixer à 160 (non mesuré) | **Œil logique + [Tourner], dessin mesuré (119, 135, 52)** |
| Temps morts | jeton libre qui pulse | une offre par pouls (non mesurée) | **frise datée, usure, Éclosions** (non mesurées hors sonde de base) |
| Clavier et souris | **table de gestes complète, touches libres vérifiées** | molette et touches | touches 1 à 4, E, Maj |
| Risque sur les empreintes du J1 et du J2 | commuté par donnée de lieu ; **prototype qui rejoue la base au bit près sans variables** | commandes éteintes par défaut | chaque pièce derrière une donnée de lieu |
| Coût estimé | ≈ 650 logique, 1 080 écran, 1 100 essais | ≈ 2 500 | ≈ 1 535 code, 1 360 essais |

**Base : A.** Raisons, dans l'ordre :
1. A seule trouve dans la règle la cause du reproche central et la mesure : l'attrait est un maximum sur les épingles
   (`calculerAttrait`, intention.js l. 41), donc le bord le plus proche sert une épingle à la fois. Le plan promettait
   l'inverse (« une épingle s'y plante, un jeton est pris, le bord le plus proche pousse vers elle » : plan-v2.md, « Les
   Appels et les jetons »). C'est exactement l'écart « intention contre ressenti » du second message.
2. E2 montre que les jetons de plus que B et C proposent ne changent rien sous la règle d'aujourd'hui (1 530, 1 500,
   1 500 tics). La greffe des jetons n'a de sens que sur la base A.
3. A répond mot pour mot aux deux demandes les plus précises (« poser plusieurs points », « plusieurs interactions sur
   l'Appel ») et donne la table de gestes clavier-souris que le client utilise.
4. Son prototype, sans variables, rejoue la base au bit près (cmp sur les relevés E1 et les empreintes) : la voie
   d'implémentation est sûre.

**Pourquoi pas B ou C comme base.** B a raison sur Carmin et sur l'argent qui dort, mais ses leviers plafonnent à
4 victoires sur 10 à Carmin, Nourrir à l'aveugle ne domine pas (1 535 contre 1 530 tics à Éveil), et elle ne répond à
« plusieurs points » que par des jetons, que E2 montre inutiles seuls. C a raison sur l'horloge d'enjeux et porte les
deux gains les plus nets d'une seule règle (siège, raid), mais ses leviers de rythme (Éclosions) ne sont pas mesurés, la
frise est d'écran, et elle répond à « plusieurs points » par des jetons et l'usure.

**Greffes, une à une.**

| Pièce | De | Sort | Raison |
|---|---|---|---|
| Service parallèle, d'abord | A (M1, M2) | **retenue**, T1 | mesurée (E1) ; c'est l'écart « Appel et jetons » de ressenti.md |
| Atteinte à la prise | A (M5) | **retenue**, T1 | mesurée (E3 : 1 530 → 1 415 tics seule) ; corrige « un flocon touché mais pas tenu » (ressenti § 2.1, 5) |
| Épingle caduque (A) et épingle usée (C) | A, C | **fondues**, T1 | même règle (300 tics sans progrès, jeton rendu) ; corrige le jeton pris 7 min sans signal (audit C1) et le blocage du Scripté de Carmin à 9 décisions (A, E7) |
| Jetons par lieu | A (M5), B, C | **retenue, valeurs de A**, T1 et T2 | A et C s'accordent sur l'acte I (2, puis 3) ; A et B sur 4 à l'acte II |
| Tenir (A), Poste (B), garde (C), Renforcer (A) | A, B, C | **fondus en un seul ordre Tenir** : T1 sur le corps (veines seules) et sur un gisement ; T2 l'entaille, la colonie, le site | trois propositions indépendantes demandent « tiens ce pont » ; Renforcer est la seule forme mesurée (E5 : × 2,2) ; l'entaille de C la complète |
| Route (A), Chaîner (C) | A, C | **fondues : Route**, T2 | même idée ; mesurée au Dédale (E6) |
| Trait de service, refus nommés, vue au bouton du milieu | A (M6), C, audit | **retenus**, T1 | corrigent M1 et A2 de l'audit |
| Siège sans brèche | C (C3) | **retenu**, T1 | mesuré ; c'est le reproche « contre Azur, la victoire ne se déclenche pas » |
| Riposte d'Azur | C (C3) | **retenue à mesurer**, T1 (adoptée si le naïf entre dans 5 à 8 sur 10) | le naïf à 10 sur 10 sort de la bande du novice (50 à 80 %) : le défi le demande, dès la tranche montrée |
| Frise des échéances (champ 48), scalpel daté | C (C1) | **retenues**, T1 (le scalpel daté à son annonce, écran) et T2 (frise) | le télégraphe ment à l'écran : il date un coup que la logique ne porte qu'à son annonce (ressenti écart 4) ; la frise répond aux temps morts |
| Raid de Carmin joué quand candidat | C (C4) | **retenu**, T3 | mesuré (5 graines sur 10) ; le raid existe et ne joue pas (0 en 50 parties) |
| Sceller la Citerne, Moisson datée | B (L3, L4) | **retenues**, T3 | mesurées ; seule voie connue au-delà du plafond S* = R/λ |
| Citerne fermée qui perd un quart | C (C6) | **écartée** | non mesurée ; Sceller (B) fait mieux et est mesuré |
| Feuille gisement au toucher, examen et marge | B (L4), ressenti | **retenues**, T1 (feuille) et T3 (marge) | la Retenue est injouable aux gestes (ressenti écart 2) |
| Une seule grandeur de P, perte du pouls (champ 49) | B (§ 3.9), ressenti | **retenue**, T1 | écart 6 de ressenti.md |
| Œil logique, [Tourner], carte Œil sur tout site mûr | C (C7) | **retenus**, T4 | dessin mesuré ; L11-3 relève qu'aucun Éventail n'existe à la première trame |
| Fixer l'Œil à 160 | B (D2) | **en réserve**, T4 | voie de repli si les deux Œils en chaîne ne passent pas |
| Nourrir l'Appel, Puiser, Destiner | B | **reportés**, T5 | non dominant ou non mesuré ; coût 360 + 200 + 260 lignes |
| Écarter, Encercler, aperçu de délai | A | **reportés**, T5 | non mesurés |
| Éclosions | C (C5) | **reportées**, T5 | non mesurées ; levier si S1-23 (temps morts) manque après T2 |
| Cœur relais | A (M7), B (D1) | **reporté**, T5 | définition E4c attendue ; change les empreintes du Dédale, livré |
| Thésauriser, « 100 P tenus 3 pouls » | B | **écartés** | réfutés par B (§ 4.1, § 4.3) |

### 0.3 Propositions au directeur

Chaque proposition dit ce qu'elle change (règle, donnée, objectif, trame ou geste), la mesure qui la fonde, la
proposition et le critère qui la juge. Les décisions prendront les numéros suivants du cahier du J3 (151 et après).

*Le cahier lui-même*

1. **Base et greffes.** Adopter la base A et les greffes du § 0.2, les tranches T1 à T6 du § 4 et les 40 critères du
   § 4.9. Le reste est reporté (T5) ou écarté, avec sa raison.

*Plusieurs points (règles de l'Appel)*

2. **Service parallèle** (règle, § 2.1). L'attrait devient relatif : chaque épingle tire depuis son propre bord. Commuté
   par une donnée de lieu `service` (« relatif » ; absente : « max », la règle d'aujourd'hui), pour que les scènes et
   journaux gelés du J1 et du J2 gardent leur empreinte. *Proposition* : « relatif » dans les six lieux de la campagne de
   `j3` et au Noir. *Mesure* : E1 (169 → 29 tics pour le premier pas de la seconde épingle), E3, E7. *Critères* : S1-08,
   S1-12.
3. **Priorité « d'abord »** (règle et commande neuve `prioriser`, code 19, § 2.2). Bonus B = 3 notes, vérifié au-dessus de
   la fenêtre de service mesurée (1,26 à 2,16) ; sinon B = fenêtre du tic + 1. *Mesure* : E1 (B atteinte à 519, A à
   774). *Critères* : S1-08, S1-19.
4. **Atteinte à la prise** (règle, § 2.3). Un Appel sur un gisement révélé est atteint quand ce gisement est tenu
   (min(8 ; cellules du gisement) cellules reliées à un cœur non provisoire), non à la première cellule. Le min est une
   **règle neuve** : `regle.js` lit `compte ≥ TENU_MIN` (8) et ne tient jamais un gisement de moins de 8 cellules ; les
   objectifs des lieux gardent leur lecture. *Mesure* : E3. *Critère* : S1-10.
5. **Épingle usée** (règle, § 2.4). Une épingle d'Appel sans progrès depuis 300 tics est retirée et son jeton revient
   libre, sans verrou. Le progrès se lit sur la distance **géodésique** dmin_p du § 2.1 (record depuis la pose) ou sur
   les cellules tenues, jamais à vol d'oiseau. Donnée de lieu `usure` (300 ; absente : pas d'usure). *Mesure* : épingles
   coincées 1 à 38 % du temps (C § 1.2), Scripté de Carmin bloqué à 9 décisions (A, E7) ; sur le Scripté d'aujourd'hui,
   graines 1 à 10, une usure de 300 tics en géodésique retirerait 0 épingle sur 86 au Dédale, 22 sur 94 à La lampe, 7 sur
   63 à Éveil, 4 sur 173 au Détour, contre 51, 27, 14 et 5 en distance de Chebyshev (contre-épreuve, `usure-cheb.mjs`).
   *Critères* : S1-10, S1-23.
6. **Jetons par lieu** (donnée `jetonsJoueur`, § 2.5) : Éveil 2, Le détour 3, Premier contact 3, La lampe 3, Le dédale
   4, Carmin 4, Le noir 4 ; plafond 6 inchangé. Le plan dit « 2 jetons à l'acte I et 3 dès l'acte II » et, en parade,
   « jetons de départ entre 2 et 3 » : la proposition change un chiffre du plan. *Mesure* : E3 (avec M1 et la prise,
   3 jetons font gagner Éveil en 1 085 tics, d'où 2 gardés à Éveil). *Critères* : S1-12, S1-34.

*Plusieurs interactions sur l'Appel*

7. **L'Appel porte un ordre** (règle, champ `ordre` de `appeler`, § 2.6) : Prendre ou Explorer (défaut selon la cible),
   Tenir, Route. Un ordre neuf par lieu, chacun avec sa bulle de première rencontre. Sans champ, l'ordre par défaut
   s'applique : les journaux du J1 et du J2 se rejouent. *Critère* : S1-18.
8. **Tenir** (règle, type d'épingle 6, § 2.7). Sur ton corps : dans un disque euclidien de rayon 6, les veines
   descendent 4 fois moins vite (`masqueDescente`, décision 58) ; une coupe étrangère y entaille d'abord toute arête non
   entaillée ; le second coup (coupe comme aujourd'hui, ou rien tant que Tenir tient) est mesuré au lot S1-3 et tranché
   par S1-24 (§ 2.7) ; sur un gisement ou une colonie
   à toi : l'attrait est gardé ; sur un site : Nourrir d'abord. Un jeton, jamais atteinte, Lever comme aujourd'hui.
   *Mesure* : E5 (× 2,2 de conductance à F = 4 ; F = 10 gèle le bras). La part de l'entaille n'est pas mesurée.
   *Critère* : S1-16. La forme mesurée (corps, veines seules ; gisement) entre en T1 et **s'ouvre à Premier contact**,
   sous la riposte d'Azur (151 a) ; l'entaille, la colonie et le site en T2. Au Détour, rien n'est promis : Tenir n'y
   pare pas le scalpel (`contre-cahier-2.md`, N1).
9. **Route** (règle, type d'épingle 4 déjà réservé, § 2.8) : 2 à 4 jalons, un jeton, seul le jalon courant attire.
   *Mesure* : E6 (178,8 cellules de chemin pour 60 de portée ; une Route de 4 jalons sort du dernier anneau à 4 679 tics
   contre 4 689 au Scripté, qui pose 9 à 11 Appels). *Critère* : S1-17.

*Azur*

10. **Siège sans brèche** (règle ; rouvre la décision 86 a du J2, § 2.9). Un pas de contact compte pour la merci quand
    Azur est assiégée, brèche coupée ou non. Donnée de lieu `siege: "sansBreche"` à Premier contact. *Mesure* : naïf
    0 → 10 mercis et 10 victoires sur 10 (médiane de la merci au tic 2 741), politique à l'écran 9 sur 10 inchangée,
    inerte 0 merci (graines 1 à 5). *Critères* : S1-11, S1-12.
11. **Riposte d'Azur** (règle, § 2.10). Assiégée, Azur multiplie par 2 l'utilité positive de ses candidats Appel vers
    un gisement non vide où le joueur a une cellule (aucun état neuf) ; levier × 3 si le naïf reste au-dessus de 8 sur
    10. *Mesure* : à faire (T1 sous la voie (a) de la proposition 24, sinon T2 ; S1-15) ; sans elle, le naïf gagne 10 sur
    10 (rejoué par la contre-épreuve, `exact.jsonl`), au-dessus de la bande du novice de l'acte I (50 à 80 % : plan-v2.md,
    « La difficulté »).
12. **La coupe à Premier contact** (objectif et nécessité). Sous le siège sans brèche, la phrase de nécessité de
    `notions.json` (« La coupe l'ouvre en 2 coups ; la Morsure seule n'y perce presque jamais ») ne tient plus : on gagne
    sans couper. *Proposition* : la nécessité de la coupe se lit désormais « le siège vient plus tôt brèche coupée » ;
    ligne neuve de J2-41 : le Scripté sans coupe met Azur à merci au moins 5 % plus tard, ou perd, dans ≥ 16 graines sur
    20 (§ 6.2). Sinon, garder la brèche obligatoire et ne montrer que la jauge (option c de ressenti.md § 6).

*Rythme*

13. **Frise des échéances** (trame, champ 48, § 2.11 et § 3.3). La logique écrit les dates qui ne sont dans aucun champ
    (examen, rondes, fenêtre de raid, faim, usure, scellé, retour de Moisson, fin) ; l'écran ajoute celles des champs 24,
    26, 28, 44 et 47 sans calcul. *Critères* : S1-21, S1-22.
    **13 bis. Le scalpel du Détour daté juste** (écart 4 de ressenti.md ; T1). Ce n'est pas un bogue de trame : sans Pont
    ni Tronc suivi vivant à son tic d'annonce, la logique ne l'annonce pas et ne prélève pas (`annoncerScalpel` : « rien
    sans Pont ni Tronc suivi vivant » ; `prelever` sans ligne d'annonce). Le mensonge est à l'écran, qui décompte vers le
    prélèvement tiré des données du lieu (`ecranDuLieu`) avant toute annonce. *Mesure* (contre-épreuve,
    `scalpel-detour.txt`, Scripté, graines 1 à 5) : ni annonce au tic 1 799 ni prélèvement au tic 3 599 aux graines 1 et
    3 ; pas d'annonce au tic 3 599 à la graine 5 ; les deux aux graines 2 et 4. Deux voies : **(a), adoptée** (151 i) : l'écran
    ne date le scalpel qu'à son annonce ; avant, la Menace dit « Scalpel possible à 6:00 s'il trouve un pont ou un
    tronc », sans décompte, et la frise (T2) le marque « possible », d'une forme creuse ; aucune règle ni empreinte ne
    change ; (b) une règle neuve où le scalpel annonce toujours, avec une cible de repli (la cellule du corps la plus
    passante, par exemple) : elle change les empreintes du Détour et J2-38. *Critères* : S1-03, S1-21.
14. **Cible des temps morts** (objectif de jeu). « Jamais 90 s sans décision ouverte » (plan) et 45 s (proposition C)
    deviennent, pour S1, **aucun trou de plus de 30 s sans fenêtre** à la sonde de rythme, dans ≥ 9 graines sur 10 par
    lieu, et jamais plus de 45 s (S1-23). Pour un joueur : ≥ 3 décisions par minute et ≤ 40 % du temps en intervalles de
    plus de 30 s (S1-33). Si S1-23 manque après T2, les Éclosions (T5) sont mesurées, puis tranchées.

*Carmin*

15. **Raid joué quand il est candidat** (règle de décision de Carmin, § 2.12) ; `raids.desRonde` reste 3. *Mesure* :
    5 graines sur 10 avec raid, 7 raids, 4 sauvés et 3 tombés ; un raid tombé coûte jusqu'à 32,8 P (graine 3 : 79,5 →
    46,7) ; desRonde 2 donne 8 graines et 16 raids. *Critère* : S1-24. La décision 145 (b) est ainsi remplie sans
    rouvrir `desRonde`.
16. **Sceller la Citerne** (règle, commandes existantes `fermer` et `ouvrir` étendues, § 2.13) : perte de P nulle, entretien
    1,2 → 1,5, mordue elle perd tout son stock mobile ; 30 pouls au plus, puis 10 pouls de verrou. *Mesure* : + 6 à
    + 23 P aux graines 1, 2, 3, 7 et 9 (`sceller0`). Avec le raid joué (15), sceller expose au raid : c'est la décision du
    lieu. *Critère* : S1-25.
17. **Moisson datée** (règle, champs `pouls` et `apres` de `retenue`, § 2.14) : Piller n pouls (1 à 5), puis revenir à
    Cueillir ou Récolter ; une Moisson par colonie et par ronde. *Mesure* : Sceller puis Moisson de 3 pouls, 4 sur 10
    (107 à 124 P sur six graines). *Critère* : S1-25.
18. **Seuil des colonies de Carmin** (objectif du lieu, donnée de `carmin.json`) : 60 → 65 P, **seulement si**, sous 15,
    16 et 17, la nécessité de la Citerne casse (aujourd'hui `sansCiterne` + Moisson de 3 pouls gagne 3 sur 10). *Mesure* :
    relecture hors jeu, à 65 P, de tous les relevés `sansCiterne` : 0 sur 10 ; le complet scellé garde 3 sur 10. À
    rejouer par le Scripté qui lit la marge (S1-27). La règle de choix de la décision 145 (e) reste : le seuil de stock
    (levier a, plancher `QUANTITE_MIN` 90) vient en dernier.

*Gestes et écran*

19. **Toucher une colonie couverte ouvre sa feuille gisement** (geste ; ressenti.md § 6, point 2), qui porte [Appel],
    [Cueillir], [Récolter], [Piller] et, à Carmin, [Moisson]. L'Appel direct reste au glisser. *Mesure* : aujourd'hui,
    chaque toucher pose un Appel et prend un jeton (compteur `appels` 4, 5, 6). *Critère* : S1-02.
20. **La vue à la souris** (geste). Le glisser gauche ne bouge plus jamais la vue ; la vue passe au bouton du milieu (déjà
    le cas), aux flèches et à WASD (ZQSD en AZERTY). Au doigt, le glisser depuis le vide garde la vue (plan). Touches :
    Maj tenue enchaîne les jalons d'une Route (« lent » passe sur B tenue) ; Tab parcourt les épingles (« lentille
    suivante » passe sur V). *Mesure* : 15 gestes perdus (audit M1). *Critères* : S1-04, S1-18.
21. **Poussée à vide refusée** (donnée, § 2.15). La raison existe : `'trésor vide'` (17), donnée par `pousser` sous
    `POUSSEE.tresorMin` = 1 S (poussee.js). La proposition relève ce seuil **pour le joueur seul**, par une donnée de lieu
    `tresorMinJoueur` (5 S, adopté, 151 i ; absente : 1, la règle d'avant). La Poussée du raid de Carmin (`pousser` avec
    `quantiteRaid`) et celle d'Azur (rivale.js, `cPousser`) gardent 1 S. Autre voie, non proposée : `tresorMin` à 5 pour
    tous, qui change les rivales dans tous les lieux et les journaux gelés où une Poussée part entre 1 et 5 S. *Mesure* :
    Poussée confirmée à trésor presque vide, trésor de 0 à 1,5, aucun effet visible (ressenti.md, Poussée). *Critère* :
    S1-02.
22. **Rupture et faim écrites par la logique** (trame). Un événement neuf `rupture` (cellule, cause), publié à
    `enterrer`, au tic de la mort ; `delie` reste tel quel. La faim d'un cœur (pouls affamés k sur 3) est une échéance du
    champ 48. *Critère* : S1-03.

*Le noir et la publication*

23. **L'Œil** (règle, `j4`, § 2.16) : la règle du § 3.12.2 du cahier du J4, plus [Tourner] (commande `tourner`, code 20
    réservé, verrou 30 tics) et la carte Œil offerte sur tout site mûr du Noir (donnée `vocationsOffertes`). Portée 125
    gardée, voie (d) de lot-l11-3.md § 9 (deux Œils en chaîne : 119 puis 52) mesurée d'abord ; si elle manque, portée
    150 (un Œil tourné deux fois suffit, 135 ≤ 150), puis Fixer à 160 (B) en dernier. Si aucun site ne mûrit avant 2:00
    (J4-55), le directeur choisit entre allonger `departSimule.tics` et changer ses deux Appels. *Critères* : S1-30,
    S1-31.
    **23 bis. Le calibre du Noir.** Voir une calcite ne gagne pas : l'objectif `revele` (noir.json, `dCalibre` 100 ;
    cahier du J4, objectif 20) veut 6 gisements révélés **et** chaque calcite tenue (8 cellules) et atteinte depuis un
    cœur par un chemin dont chaque arête a D ≥ 100, 60 tics. Les D mesurés sur le chemin d'une calcite tenue vont de 7,6 à 25,9, et le M du
    trésor finit à 0 dans les dix parties (lot-l11-3.md § 9, point 5) : il manque un facteur 4 à 13. *Proposition* : une
    sonde du calibre (§ 4.6, 2 bis), puis les leviers dans cet ordre, un à la fois, le précédent gardé s'il aide (point 6
    du même § 9) : (i) le Scripté tient le chemin de la calcite (Tenir, § 2.7) ; (ii) il pousse vers la calcite tenue
    (Poussée, gd × 3 pendant 60 tics) ; (iii) au directeur, mesures à l'appui (151 i) : `dCalibre` abaissé (une donnée de
    l'objectif) ou la victoire sans calibre (`objectifVariante`, `dCalibre` 0). *Critère* : S1-31.
24. **La première tranche et le client** (publication, décision 150 ; contre-épreuve D5). Sans Tenir ni riposte, la
    campagne que le client rejoue après T1 n'apporte aucun ordre neuf hors « d'abord », aucun organe, et Premier contact
    s'y gagne sans y penser (naïf 10 sur 10). Trois voies : **(a), proposée** : Tenir sur le corps (veines seules) et sur
    un gisement, la forme mesurée (E5), et la riposte d'Azur entrent dans T1 ; la riposte n'est adoptée que si le naïf
    entre dans 5 à 8 victoires sur 10 (S1-15, avancé en T1). **Voie (a) adoptée** (décision 151), Tenir ouvert à Premier
    contact et non au Détour ; (b) T1 n'est montrée qu'avec T2 ; (c) T1 est montrée seule,
    et le message au client dit qu'elle ne répond qu'au ressenti, à « plusieurs points » et à Azur. Dans les trois voies,
    le message dit en clair que les organes jouables (Sceller, Moisson, l'Œil) viennent avec T3 et T4 : la campagne de
    l'acte I n'a pas d'organe. Puis la porte de V1, étendue à T1 : avance rapide de `v2` vers `j3` quand la contre-épreuve
    et le joueur neuf de T1 tiennent et que la campagne de `v2` n'y perd rien (S1-12) ; sinon, captures et enregistrement
    du banc. La publication finale reste celle de la décision 150 (S1-36, S1-39).

### 0.4 Conventions

- **Numéros réservés** (`j4` réserve les champs à partir de 60, les raisons à partir de 60, les événements à partir de
  80 : cahier du J4 § 0.2 d) :
  - champs de trame : 48 « Échéances », 49 « Budget du pouls », 50 « Ordres et routes » ;
  - commandes : 19 `prioriser` (`j3`), 20 `tourner` (`j4`), 21 `nourrir` (T5, si adopté) ;
  - raisons : 33 `'jalon hors de portée'`, 34 `'ordre invalide'` ; la Poussée à vide garde `'trésor vide'` (17) ;
  - événements : `epingleUsee`, `rupture`, `citerneOuverte`, `moissonFinie`, aux numéros libres sous 80 (le premier lot
    les fixe au registre).
- **Types d'épingle** : 1 Prendre (gisement), 2 Explorer (étendue), 3 soin, 4 jalon de Route, 5 Morsure, 6 Tenir.
- **Données de lieu neuves** (absentes : la règle d'avant) : `service`, `usure` (valable seulement avec `service`
  « relatif » : le chargeur refuse l'une sans l'autre, J3-60), `jetonsJoueur`, `tresorMinJoueur`, `siege`, `riposte`,
  `ordres` (liste des ordres ouverts), et à `j4` `vocationsOffertes`.
- **Notions neuves** (`notions.json`, tableau lieu × notions relu par J3-60) : `priorite` (Éveil), `tenir` (Premier contact),
  `route` (La lampe), `sceller` et `moisson` (Carmin). Le dédale joué seul les ouvre toutes, sauf `sceller` et
  `moisson`.
- **Sondes et outils neufs** (chacun avec sa fumée dans `npm test`, essai d'abord) : `tools/sondes/file-appels-s1.mjs`
  (E1 de A), `tools/sondes/rythme-s1.mjs` (sonde de C), `tools/banc/gestes-s1.mjs` (le banc des gestes de ressenti.md,
  repris dans le dépôt), `tools/sondes/usure-s1.mjs` (épingles sans progrès), `tools/sondes/calibre-noir.mjs` (`j4`,
  § 4.6). Outils étendus, essai d'abord : le joueur `inerte` de `merci-contact-v1.mjs` (`JOUEURS` n'a aujourd'hui que
  `ecran`, `naif`, `naifContact`) ; la variante `sansRaid` de `verif-carmin.mjs` (le Scripté complet, raid jamais
  candidat ; `sansParade` laisse le raid).

## 1. Ce que « jouable » veut dire pour S1

S1 est jouable quand, sur la tête de `j3` (et de `j4` pour Le noir), à 1 400 × 966, en 823 × 707 et en portrait :
- **les victoires d'Azur, de Carmin et du Noir sont gagnables** par la politique à l'écran, qui ne lit que l'écran
  (Premier contact ≥ 9 sur 10, Carmin ≥ 7 sur 10, Le noir ≥ 7 sur 10, graines 1 à 10), **et par un joueur neuf**, qui
  gagne au moins une partie sur deux dans chacun et dit ce qui l'a fait gagner ou perdre (S1-11, S1-29, S1-31, S1-35) ;
- **aucun temps mort de plus de 30 s** : la sonde de rythme ne trouve aucun trou de plus de 30 s sans fenêtre dans 9
  graines sur 10 de chaque lieu, jamais plus de 45 s ; un joueur neuf prend au moins 3 décisions par minute et passe au
  plus 40 % du temps en intervalles de plus de 30 s (S1-23, S1-33 ; aujourd'hui 1,0 et 85 %) ;
- **plusieurs points d'action** : chaque épingle posée pousse depuis son propre bord, la seconde dans les 5 s (médiane),
  et le joueur en tient au moins 3 servies en même temps à Carmin (S1-08, S1-34) ;
- **l'Appel porte plusieurs ordres** : Prendre ou Explorer, Tenir, Route, d'abord, Lever, Poussée ; chacun en au plus 3
  gestes au clavier et à la souris, et chacun change la partie (S1-18, S1-20) ;
- **les organes sont actifs** : la Citerne se scelle et s'ouvre, une colonie se moissonne à date, un site se tient
  (Nourrir d'abord), l'Œil se tourne ; un joueur neuf en emploie au moins deux (S1-25, S1-30, S1-34) ;
- **le geste répond** : chaque geste a un retour à l'image qui suit, son effet voulu se voit dans les 10 s, chaque
  événement qui frappe le joueur dit où et pourquoi, aucun geste ne se perd sans message (S1-01 à S1-07) ;
- **les critères du J1, du J2 et du J3 tiennent**, ou sont remplacés par leur forme nommée au § 6.2 (S1-38).

**Ce que le joueur fait, lieu par lieu, après S1.**

| Lieu | Ordres ouverts (neufs en gras) | Jetons | La décision qui revient | Victoire (inchangée sauf mention) |
|---|---|---|---|---|
| Éveil | Prendre, Explorer, **d'abord** | 2 | servir deux flocons ensemble ou un d'abord ; l'épingle qui s'use rend son jeton | 3 flocons tenus à la fois avant 8:00 |
| Le détour | Prendre, Explorer, d'abord | 3 | contourner la roche par deux Prendre servis ensemble ; frise des scalpels, « possible » avant l'annonce | le flocon riche relié après les prélèvements (1 ou 2 selon la graine : `scalpel-detour.txt`) |
| Premier contact | + **Tenir** (T1), sur le corps et sur le gisement pris à Azur | 3 | assiéger Azur, tenir contre sa riposte, puis Dévorer ou Épargner ; jauge du siège | merci par le siège **sans brèche obligatoire** (proposition 10), ou extinction |
| La lampe | + **Route** | 3 | une Route autour du disque annoncé ; Tenir le riche après la lampe | inchangée |
| Le dédale | tous | 4 | une Route au travers des anneaux, Tenir le pont ; faim du premier cœur datée | inchangée |
| Carmin | tous, + **Sceller**, **Moisson** | 4 | sceller ou non sous la fenêtre de raid ; moissonner à date sans tuer une colonie ; Tenir le pont de C1 | 100 P et colonies ≥ 60 P au tic 7 200 (65 P si proposition 18) |
| Le noir (`j4`) | tous, + **[Tourner]** l'Œil | 4 | tourner l'Œil vers une calcite ou vers Azur toutes les 30 s ; tenir et pousser le tronc vers la calcite | 6 gisements sur 8 révélés **et** les deux calcites tenues (8 cellules) et reliées au cœur par un chemin dont chaque arête a D ≥ 100, 60 tics (`dCalibre` ; proposition 23 bis) |

## 2. Règles neuves

Tout ce qui suit est dans `src/logique/`, déterministe, sans allocation dans le tic, avec l'état déclaré, porté par
l'instantané et rejoué par `tests/ordre.test.mjs` (ordre normal, inversé, décalé). Les épingles sont traitées par numéro
croissant. Les distances sont en unités du chanfrein 5-7 (5 par pas droit), murs compris, comme `calculerAttrait`. Les
étapes du tic sont celles de docs/v2/modele.md § 2 (`jetons` → `commandes` → … → `intentions` (1/s) → `contacts` (10:1)
→ … → `rivales` (tic ≡ 2 mod 10) → `objectifs` → `bilans` → `finDePouls` → `observateur`). Chaque règle est ouverte par
une donnée de lieu ; absente, la règle d'avant joue, et l'essai de non-régression le vérifie sur les scènes du J1.

### 2.1 Service parallèle (proposition 2)

- **Donnée** : `service` ∈ {« max », « relatif »} ; défaut « max ».
- **Épingles attirantes** : types 1, 2, 6 (Tenir sur un gisement ou une colonie : jusqu'à la tenue, puis l'attrait est
  gardé à portée de la cible, § 2.7 ; un essai le tranche, 151 c), et le jalon courant d'une Route (type 4). Les types 3 (soin) et 5 (Morsure) n'attirent pas, comme aujourd'hui.
- **Règle** : pour chaque épingle attirante p de l'organisme, d_p(i) est le champ de distance à p, et dmin_p le minimum
  de d_p sur les cellules de l'organisme (la distance du bord le plus proche). En « relatif » :
  attrait(i) = max_p [ porteeIntention − (d_p(i) − dmin_p)/5 + B·[p d'abord] ]⁺.
  En « max » : la formule d'aujourd'hui (portée − distance à la cible la plus proche).
- **Quand** : les champs d_p sont recalculés quand les épingles changent (comme aujourd'hui) ; dmin_p et le maximum, une
  fois par seconde, à l'étape `intentions` (tic ≡ 9 mod 10), parce que le bord avance.
- **Borne du champ** (Choix, reprise m7) : chaque champ d_p est calculé jusqu'à une borne **fixe** de 2 × portée
  (120 cellules, en unités du chanfrein), et non « portée plus dmin_p à la pose » : si le corps recule, dmin_p reste lu
  sans recalcul. Au-delà de la borne, dmin_p vaut « loin » : l'épingle n'attire plus, ne progresse plus et s'use (§ 2.4).
  Essai : le corps recule de 30 cellules après la pose ; l'attrait reste celui de la formule, sans recalcul du champ.
- **Inchangé** : le refus « hors de portée » à la pose, la fenêtre des pointes servies (`transport.js`), les taux
  (`gPointe` 2, `gExploratrice` 0,3).
- **État** : `org.distancesEpingles` (6 × N, Float64, dérivé : recalculé à la restauration) et `org.dminEpingles` (6).
- **Trame** : champ 50, colonne `servie` (pointes servies au dernier pouls, par épingle ; compte tenu par le transport,
  sans effet de jeu).
- **Coût** : 6 passes de distance au plus, aux changements d'épingle, bornées à 2 × portée ; une lecture de dmin_p par
  épingle et par seconde. Non mesuré (147) ; S1-40.

### 2.2 Priorité « d'abord » (proposition 3)

- **Commande** : `{ type: 'prioriser', org, epingle }`, code 19. Une épingle au plus porte le drapeau ; la commande
  le pose, et le retire si l'épingle le porte déjà. Refus, dans cet ordre : `'notion fermée'` (1, notion `priorite`),
  `'intention inconnue'` (7).
- **Effet** : bonus B dans le maximum du § 2.1, lu au recalcul d'une fois par seconde. B = 3 notes. Un essai vérifie
  que B dépasse la fenêtre de service (largeur0 + largeur1·φ̄) à chaque recalcul des parties du banc de la campagne ; s'il
  la manque une fois, B devient « fenêtre du tic + 1 » (Choix A3).
- **Fin** : le drapeau tombe avec l'épingle (atteinte, usée, levée, remplacée).
- **Trame** : champ 50, colonne `dabord`.
- **Sous « max »** : refusé, `'notion fermée'` (1) (la priorité n'a de sens qu'en service relatif).

### 2.3 Atteinte à la prise (proposition 4)

- Une épingle de type 1 (Prendre, sur un gisement révélé) est atteinte quand le gisement est **tenu pour l'épingle** :
  au moins min(`TENU_MIN` ; nombre de cellules du gisement) de ses cellules sont occupées par l'organisme et reliées à
  un cœur non provisoire. C'est une **règle neuve** : `regle.js` lit `compte[g] ≥ TENU_MIN` (8), sans min, et n'y
  tient jamais un gisement de moins de 8 cellules ; les objectifs des lieux gardent cette lecture. Le jeton revient
  alors libre, comme aujourd'hui.
- **État** (reprise m1) : `org.tenuesEpingles` (Int32 × 6, état déclaré, porté par l'instantané), écrit à l'étape
  `objectifs` (tic ≡ 0) depuis le décompte par gisement de `regle.js`, et lu par `verifierIntentions` au tic ≡ 9. Le
  relevé de travail (`monde.travail.lieuCompte`) n'est pas sauvé : il n'est jamais lu d'un tic à l'autre. Là où le
  lieu ne fait pas ce décompte, la même étape le fait pour les seuls gisements visés. Essai : une partie restaurée au
  tic ≡ 5 libère l'épingle au même tic que la partie d'origine.
- Une colonie (acte II) est un gisement : même règle.
- Les types 2 (Explorer) et le jalon final « Explorer » d'une Route restent atteints à la première cellule.
- **Trame** : champ 50, colonne `tenues` (cellules tenues sur la cible), lue par l'écran (« 5 sur 8 » sur l'épingle).

### 2.4 Épingle usée (proposition 5)

- **Donnée** : `usure` (tics ; 300 proposé ; absente : pas d'usure).
- **État déclaré**, porté par l'instantané, remis à la pose, au remplacement et au passage d'un jalon :
  `sansProgres[p]` (Int32 × 6), `meilleureDist[p]` (Float64 × 6 : la plus petite dmin_p depuis la pose) et
  `meilleuresTenues[p]` (Int32 × 6 : le plus grand nombre de cellules tenues depuis la pose).
- **Compteur** : à l'étape `intentions` (1/s), après le recalcul de dmin_p (§ 2.1), pour chaque épingle de type 1, 2 ou
  4 : il y a progrès si dmin_p < `meilleureDist[p]`, **ou** si les cellules tenues sur la cible (`tenuesEpingles`, § 2.3)
  dépassent `meilleuresTenues[p]` ; alors le compteur revient à 0 et le record est mis à jour ; sinon il monte de 10.
  dmin_p est la distance **géodésique** du § 2.1 (chanfrein 5-7, murs compris), jamais une distance à vol d'oiseau :
  un corps qui contourne un mur s'éloigne à vol d'oiseau en se rapprochant par le chemin. Le record (et non la seconde
  d'avant) est la forme mesurée par la contre-épreuve : 0 épingle usée sur 86 au Dédale (§ 0.3, 5).
- **Usure** : à `sansProgres[p] ≥ usure`, l'épingle est retirée, son jeton redevient LIBRE **sans** verrou, et
  l'événement `epingleUsee { epingle, x, y }` est publié. Le carnet dit pourquoi, avec le lieu (« Ton Appel vers le
  nord-ouest s'est épuisé : rien n'y mène »).
- **Exceptions** : ni Tenir (6), ni soin (3), ni Morsure (5) ; et pas tant qu'une Poussée vers cette épingle est en
  cours (le jeton est alors immobilisé).
- **Annonce** : dès `sansProgres ≥ usure/2`, l'échéance « usure » entre au champ 48 (l'écran montre « s'use dans 0:15 »
  sur l'épingle).

### 2.5 Jetons par lieu (proposition 6)

- **Donnée** : `jetonsJoueur` (entier, 2 à 6), lue au chargement, à la place de `JETONS_ACTE_I` ou `JETONS_ACTE_II`
  quand elle est là. Plafond `JETONS_MAX` = 6 inchangé (corps.js l. 277).
- **Valeurs** : § 1, tableau. Aucune recharge : un jeton n'est jamais un point d'action dépensé (plan : « Ni recharge ni
  points d'action »).

### 2.6 L'Appel porte un ordre (proposition 7)

- **Commande** : `appeler` reçoit un champ facultatif `ordre` ∈ {« prendre », « explorer », « tenir », « route »}. Sans
  champ, l'ordre par défaut s'applique : Prendre sur un gisement révélé, Explorer ailleurs, Tenir sur une colonie à soi
  (à Carmin seulement, où la colonie est la cible de la Retenue). Les journaux du J1 et du J2, qui n'ont pas le champ,
  se rejouent à l'identique.
- **Refus** : `'ordre invalide'` (34) pour un ordre fermé dans le lieu (donnée `ordres`) ou une cible qui ne lui convient
  pas (Tenir sur le sol libre ; Prendre hors d'un gisement révélé), avec un texte qui dit la cible attendue.
- **Trame** : champ 50, colonne `ordre` (le type d'épingle).
- **Remplacer** garde l'ordre de l'épingle qu'il remplace, sauf si le geste en donne un autre.

### 2.7 Tenir (proposition 8)

- **Type 6.** Un jeton pris tant que Tenir tient ; jamais atteinte ; jamais usée ; [Lever] rend le jeton avec le verrou
  de 60 tics d'aujourd'hui (`VERROU_JETON`).
- **Sur une cellule de ton corps** (pont, tronc, branche) :
  - zone Z : les cellules de l'organisme dans le disque **euclidien** de rayon `RAYON_TENIR` = 6 autour de l'épingle,
    (x − x₀)² + (y − y₀)² ≤ 36, murs ignorés : la forme mesurée par E5 (`detour-renfort.mjs`) ;
  - **veines** : dans Z, la descente des veines est 4 fois plus lente (τDown × `FACTEUR_TENIR`, 4), par le point d'appel
    `masqueDescente` qui existe (décision 58), à l'étape `veines` ;
  - **coupe étrangère** (T2) : une coupe d'une autre souche (raid, Azur ; le scalpel prélève, il ne coupe pas) dont le
    segment croise une arête de Z entaille cette arête (D/2, drapeau `entaillee`) quel que soit son D, au lieu de la
    seule arête à D ≥ `COUPE.entaille` · Dmax d'aujourd'hui (coupe.js). Le second coup sur une arête **déjà
    entaillée** est à trancher (reprise m3 ; le Blindage n'existe pas dans la logique, seul lexique.js le nomme) :
    (i) il la coupe, comme aujourd'hui : Tenir achète un coup ; or le raid coupe deux fois le même segment (+ 240 et
    + 300, `couperRaid`), et un pont épais est déjà entaillé puis coupé aujourd'hui : Tenir n'y ajoute presque rien ;
    (ii) dans Z, il n'entaille plus rien et ne coupe pas tant que Tenir tient : la Morsure du raid garde son effet, mais
    les coupes sont parées. *Proposition* : mesurer les deux au lot S1-3 (S1-24) et retenir celle qui sauve au moins la
    moitié des raids du complet sans les sauver tous ; si aucune, au directeur. La coupe du joueur dans sa propre zone
    tenue est refusée, `'ordre invalide'` (34), avec « Lève d'abord Tenir ici » ;
  - **prix** : aucun terme de plus ; les veines gardées coûtent leur entretien ordinaire, que le bandeau montre.
- **Sur un gisement ou une colonie à toi** (au moins une cellule de l'organisme dessus) : l'épingle attire (§ 2.1) tant
  que la cible n'est pas tenue (§ 2.3), puis garde l'attrait à portée de la cible pour qu'elle reste couverte ; sur une
  colonie, l'épingle porte le cran de la Retenue (la feuille gisement le montre).
- **Sur un site** : Nourrir d'abord (le site ne perd pas de point), comme l'épingle de soin (type 3) d'aujourd'hui ;
  l'épingle de soin existante devient un cas de Tenir à l'écran, sans changer de règle.
- **Choix A4** : rayon 6 et facteur 4 sont ceux d'E5 (A) ; F = 10 gèle presque le bras (minimum médian 84 contre 20).
  La part de l'entaille n'est pas mesurée : S1-16 la juge.

### 2.8 Route (proposition 9)

- **Commande** : `appeler { …, ordre: 'route', jalons: [[x, y], …] }`, 2 à 4 jalons. Type d'épingle 4.
- **Pose** : chaque jalon est à portée géodésique (`porteeIntention`, 60) du précédent, le premier de la plus proche
  cellule du corps ; sinon refus `'jalon hors de portée'` (33), a2 = rang du jalon (« Jalon 3 hors de portée »). Un
  jalon dans un mur : refus `'ordre invalide'` (34) avec « Un mur : aucun chemin par là ».
- **Effet** : seul le jalon courant attire (§ 2.1). Atteint (une cellule de l'organisme dessus), il passe au suivant au
  même tic. Le dernier finit en Prendre (atteinte à la prise) s'il est sur un gisement révélé, en Explorer sinon.
- **Prix** : un jeton jusqu'à la fin. [Lever] lève toute la Route (verrou 60 tics). L'usure (§ 2.4) court sur le jalon
  courant.
- **Trame** : champ 50, colonnes `jalonCourant`, `nbJalons`, et les 4 jalons (x, y).

### 2.9 Siège sans brèche (proposition 10)

- **Donnée** : `siege` ∈ {« breche », « sansBreche »} à l'objectif rivale ; défaut « breche » (la décision 86 a).
- **Règle** : dans `evaluerMercis` (traiter.js l. 98), en « sansBreche », la condition `monde.etatJ2.brecheC === 1` est
  levée : un pas de contact sans pression compte aussi pour le joueur contre la souche visée quand elle est assiégée
  (`assiegee`, traiter.js l. 57 : aucune de ses cellules sur un gisement dont une réserve n'est pas vide). Le reste est
  inchangé : `MERCI.pas` 6, `MERCI.duree` 180, Dévorer et Épargner ; un pas sans pression remet le compte à 0, comme
  aujourd'hui (le prototype de C le décrémentait sans l'écrire ; la contre-épreuve a rejoué la règle seule, mêmes
  chiffres : ce décrément n'est pas repris).
- **La brèche garde un rôle** : coupée, elle enferme Azur, qui se trouve assiégée plus tôt (proposition 12).
- **Trame** : champ 47 inchangé (VO_PRESSION compte les pas du siège ; VO_SIEGE bit 2 « assiégée »).

### 2.10 Riposte d'Azur (proposition 11)

- **Donnée** : `riposte` (facteur, 2 ; absente : 1).
- **Règle** : à l'étape `rivales`, tant qu'Azur est assiégée (`assiegee`, traiter.js), l'utilité U de chacun de ses
  candidats Appel dont la cible est une cellule d'un gisement **non vide où le joueur a au moins une cellule** est
  multipliée par `riposte`, si U > 0 (une utilité négative reste telle quelle), comme le Front commun multiplie U
  (rivale.js). Elle tente de reprendre un gisement, ce qui oblige le joueur à Tenir ce gisement (§ 2.7) ou à mordre.
- **Pas d'état neuf** (Choix, reprise m6) : aucun état ne garde « le gisement qu'elle a perdu » (`assiegee` ne dit que
  « aucune cellule sur un gisement non vide ») ; la cible se lit à chaque décision sur la carte. Essai : la scène du
  siège, U × 2 sur ce candidat pendant le siège seulement, et sur lui seul.
- **Réglage** : mesuré sur le naïf de `merci-contact-v1` ; si le naïf gagne plus de 8 parties sur 10 à × 2, × 3 ; s'il
  en gagne moins de 5, × 1,5 (Choix A5). Adoptée dans le lot si le naïf gagne 5 à 8 parties sur 10 ; sinon, elle revient
  au directeur (151 b).

### 2.11 Échéances, et le scalpel daté (propositions 13 et 13 bis)

- **Champ 48 « Échéances »** : Int32 × 8 lignes × 6 colonnes (genre, tDebut, tEffet, x, y, etat), écrit à l'étape
  `objectifs` aux tics ≡ 0 (mod 10), sans allocation. Lignes triées par tEffet, puis genre, puis x ; 8 au plus ; ligne
  vide : genre 0.
- **Genres** : 1 examen de l'objectif (Carmin : `objectif.a`), 2 fin d'une ronde (`RONDE_RAID` 1 800), 3 fenêtre de raid
  (de desRonde·1 800 à la fin), 4 faim d'un cœur (etat = pouls affamés k, sur 3, avant sa marche), 5 usure d'une
  épingle (etat = numéro de l'épingle), 6 fin du scellé d'une Citerne, 7 fin du verrou d'un organe, 8 retour de cran
  d'une Moisson, 9 fin du lieu, 10 éclosion (réservé à T5).
- **Ce que l'écran lit ailleurs, sans calcul** : annonces de l'observateur (champ 26), télégraphes des rivales (champ 24),
  merci (champ 28), objectif de l'acte II (champ 44), voies de la rivale (champ 47).
- **Le scalpel daté à son annonce** (proposition 13 bis, voie a ; T1, écran seul). Le diagnostic d'avant (« annonce
  perdue en route vers la trame ») était faux : sans Pont ni Tronc suivi vivant au tic d'annonce, `annoncerScalpel` ne
  publie rien et `prelever` ne prélève pas, par une règle écrite. Aujourd'hui, avant l'annonce, la Menace décompte vers
  le prélèvement lu dans les données du lieu (`ecranDuLieu`, hud.js) ; sans annonce, elle saute au suivant (de 3:01 à
  6:00, ressenti.md § 2.1, 2). Sous la voie (a) : avant l'annonce, la Menace dit « Scalpel possible à 6:00 s'il trouve
  un pont ou un tronc », sans décompte ; à l'annonce (champ 26), « Scalpel dans 3:00 » et la cible cerclée ; la frise
  (T2) marque la date d'une forme creuse « possible », puis pleine « daté ». Aucune règle ni empreinte ne change.
  Essai d'abord, sur le Scripté du Détour, graines 1 à 5 : là où l'annonce existe (au tic 1 799 aux graines 2, 4 et 5 ;
  au tic 3 599 aux graines 1 à 4), le décompte ne remonte jamais et tombe à ± 1 tic du prélèvement ; là où elle manque
  (graines 1 et 3 au tic 1 799, graine 5 au tic 3 599), aucun décompte n'est montré pour ce coup. Sous la voie (b), une
  règle neuve (cible de repli) et l'essai de la règle d'abord.

### 2.12 Le raid de Carmin joué quand il est candidat (proposition 15)

- Dans la décision de Carmin (rivale.js, étape `rivales`), quand `candidatRaid` (carmin.js) rend un candidat et
  que Carmin a les jetons du raid (`raid.jetons` 3 sur ses 4), le raid passe avant les autres actions. Le calendrier ne
  change pas (annonce t_A, Poussée à + 180, Morsure et coupe à + 240, seconde coupe à + 300, fin à + 360, `raidFini` à
  + 420 : carmin.js l. 58 à 66).
- `raids.desRonde` reste 3 (donnée). Le Scripté du joueur apprend la parade : Tenir sur le pont visé dès l'annonce
  (§ 2.7, sous la règle du second coup retenue), en plus de la parade de réponse d'aujourd'hui, puis Lever après
  `raidFini`.
- **Le sort de Carmin sur un cœur** (relecture-carmin.md, raison 2) : rien ne change dans la règle ; la logique publie
  déjà `sortAnnonce` 60 tics avant l'effet (J2-10 e) ; l'écran le porte au panneau Menace (§ 3.3).

### 2.13 Sceller la Citerne (proposition 16)

- **Commandes** : `fermer` (17) sur une Citerne active la scelle ; `ouvrir` (18) la descelle. Aujourd'hui, `basculer`
  (commandes.js) vérifie d'abord la notion `sphincter`, puis `basculerSphincter` : sans changement, sceller à Carmin
  serait refusé `'notion fermée'` avant d'atteindre la Citerne. **Ordre des refus** (reprise m5 ; 151 f) : `'organisme
  inconnu'`, site inconnu (`'invalide'`), `'notion fermée'` d'après l'organe du site (`sceller` pour une Citerne active de
  l'organisme, `sphincter` sinon), puis le reste : `'organisme mort'`, `'invalide'` (ni Sphincter ni Citerne actifs),
  `'verrou'` (6) pendant le verrou. Essai : à
  Carmin, notion `sphincter` fermée, sceller une Citerne réussit ; fermer un Sphincter y est refusé `'notion fermée'`.
- **Scellée** : la perte de P de ses cellules vaut 0 au lieu de 0,0085/s (`tauxPerteCiterne`, organes.js) ; son
  entretien fu passe de 1,2 à 1,5 ; mordue au contact, elle perd tout son stock mobile (`PART_MORDUE` 1 au lieu de 0,5).
  Le flux de P reste ouvert : le P entre et sort, il n'y pourrit pas.
- **Durée** : 30 pouls au plus (1 800 tics, une ronde) ; puis elle s'ouvre seule (événement `citerneOuverte`) et ne se
  rescelle qu'après 10 pouls (600 tics).
- **État** : deux colonnes de `sitesOrgane` (scellée jusqu'à, verrou jusqu'à) ; **trame** : champ 41, deux colonnes de
  plus (16 → 18 ; essais de taille refondus, formes d'avant citées) ; échéances 6 et 7 au champ 48.
- **Choix A6** : la durée et le verrou ne sont pas mesurés (le prototype scellait sans fin) ; S1-25 et S1-26 les jugent.

### 2.14 La Moisson datée (proposition 17)

- **Commande** : `retenue` reçoit deux champs facultatifs, `pouls` (1 à 5) et `apres` (0 Cueillir, 1 Récolter) :
  « Piller n pouls, puis revenir au cran `apres` ».
- **État** : `retenueFin` (Int32 × 32, tic du retour ; −1 sans Moisson) et `retenueApres` (Uint8 × 32), portés par
  l'instantané. À `retenueFin` (étape `finDePouls`), le cran passe à `retenueApres` et l'événement `moissonFinie` est
  publié. Une Moisson par colonie et par ronde : sinon refus `'verrou'` (6).
- **Inchangé** : Piller sans plafond pour un preneur seul ; la co-extraction bornée par r·K/4 (décision 145 c).
- **Trame** : champ 38, une colonne de plus (fin de Moisson) ; échéance 8 au champ 48.
- **Aperçu** : la feuille gisement montre « + N P, colonie → M P » ; la logique le calcule comme les aperçus de la Retenue
  (décision 82 c), à 15 % près (S1-25).

### 2.15 Refus nommés (propositions 20 et 21)

- **Poussée à vide** : la raison existe, `'trésor vide'` (17), sous `POUSSEE.tresorMin` = 1 S (`pousser`, poussee.js).
  Pour le joueur seul (organisme 1), le seuil devient la donnée de lieu `tresorMinJoueur` (5 S proposé ; absente : 1).
  La Poussée du raid de Carmin (`pousser(monde, c, quantiteRaid)`) et celle d'Azur gardent 1 S. Refus avec l'état
  intact, à la même place de la suite des refus qu'aujourd'hui (après `'intention inconnue'`, `'aucun jeton'`,
  `'verrou'`, `'invalide'`). Essai : un raid de Carmin dont le cœur payeur a entre 1 et 5 S pousse avant et après, même
  empreinte ; le joueur sous 5 S est refusé, `'trésor vide'` ; sans donnée, la forme d'avant (1 S).
- **Cran sous verrou** (151 g) : la logique publie déjà le refus `'verrou'` (6) au tic de la commande (`regler`,
  commandes.js). L'écart 8 de ressenti.md est donc à l'écran : l'essai porte sur l'écran, le refus se montre à l'image
  qui suit.
- **Morsure sans jeton** : refus publié (raison existante des jetons) ; l'écran ne soumet plus [Confirmer] sans jeton
  libre (audit M1, Premier contact t1016).
- **Déplacer le cœur** : le refus publié est celui de la règle (« cellule que le cœur n'atteint pas », décision 122 d) ;
  le texte « Hors du corps » n'est plus employé pour lui (audit C3).

### 2.16 Ruptures et faim (proposition 22)

- **`delie` reste tel quel** (reprise m2) : il porte déjà a1 organisme, a2 corps, a3 cellules (`coeur.js`, `trame.js`),
  sans argument libre, et il est publié au tic ≡ 9, après la mort : il ne connaît plus la cellule rompue.
- **Événement neuf `rupture`** (numéro libre sous 80, § 0.4), publié par `enterrer` (croissance.js) au tic de la mort
  d'une cellule de l'organisme 1 qui sépare une partie du corps de son cœur : a1 organisme, a2 la cellule (y·L + x), a3
  la cause : 1 atrophie (entretien), 2 coupe du joueur, 3 coupe étrangère (rivale), 4 prélèvement (scalpel), 5 Morsure,
  6 mort d'un cœur. L'écran apparie `rupture` et le `delie` du même pouls ; l'encodage est écrit à trame.md. Essai : une
  scène de pont rompu par atrophie et une scène de coupe donnent chacune sa cellule et sa cause ; `delie` garde son
  empreinte.
- **Faim** : l'échéance 4 du champ 48 porte, pour chaque cœur affamé, le compte k sur 3 et le tic de sa marche.
- **Relais** : quand un autre cœur prend le relais (`coeurs[0]` change), `rupture` porte la cellule du cœur mort et la
  cause 6, pour que l'écran dise où et pourquoi (audit, mineurs ; ressenti § 2.1, 8).

### 2.17 Budget du pouls (champ 49)

- **Champ 49 « Budget du pouls »** : Float32 × 8, écrit en fin de pouls (tic ≡ 59 mod 60) : revenu S, entretien S,
  surplus S, P stocké compté (la grandeur de l'objectif de Carmin, la même partout), P pourri au dernier pouls, P en
  Citerne, pouls depuis lesquels le trésor S est plein (≥ 90 % du plafond), réservé.
- Aucune règle : la logique écrit ce qu'elle compte déjà ; l'écran ne calcule rien.

### 2.18 L'Œil (proposition 23, `j4`)

- **Règle** du § 3.12.2 du cahier du J4 : vocation 7, cône à 125 (25 cellules) arrêté par les murs, (v − o)·d ≥
  0,7·|v − o|·|d|, révélation à l'étape 10 aux tics ≡ 0 (mod 10), `revelerCone` dans `organes/oeil.js`, fait 24, entretien
  × 1,5 sur l'Éventail.
- **[Tourner]** : `{ type: 'tourner', org, site, x, y }`, code 20 ; d = (x, y) − o ; verrou 30 tics (refus `'verrou'`, 6) ; le
  cône part de la nouvelle direction au tic ≡ 0 suivant. Champ 41 : colonnes dx, dy de l'Œil.
- **Éligibilité au Noir** : la carte Œil est offerte sur tout site mûr du lieu (donnée `vocationsOffertes` de noir.json),
  pas seulement sur un Éventail (L11-3 : aucun Éventail ni site à la première trame).
- **Portée** : proposition 23 (125, deux Œils en chaîne mesurés d'abord ; puis 150 ; puis Fixer à 160).
- **N1 de la seconde contre-épreuve de L11-5** : la Menace d'Azur ne s'éteint qu'à sa mort ou à sa dévoration, jamais
  quand Azur sort de la vue (contre-l11-5-b.md § 3).
- **La victoire, en entier** (reprise D4) : l'objectif `revele` (noir.json : gisements 1 à 8, n 6, calcites 9 et 10,
  `dCalibre` 100) veut 6 gisements révélés à l'organisme 1 **et** chaque calcite tenue (8 cellules du corps compté,
  règle de `tenuVivant`) et atteinte depuis un cœur par un chemin dont chaque arête a D ≥ 100 (`marquerCorps` avec
  `dCalibre`, objectifs-actes34.js), 60 tics. L'Œil ne règle que la première moitié.
  La seconde, le calibre, se mesure (§ 4.6, 2 bis) et ses leviers suivent la proposition 23 bis.

### 2.19 Ce qui est reporté, et la mesure qui le précède (T5)

| Pièce | Règle proposée (source) | Mesure d'abord | Porte d'adoption |
|---|---|---|---|
| Nourrir l'Appel | mise 3 ou 6 S par pouls, gd × 2 ou 3 sur les pointes de l'épingle (B, § 3.1) | Premier contact, Scripté qui nourrit l'épingle de la Morsure, mise 2 contre 0 | tic de victoire médian − 15 %, aucune victoire perdue, aucun levier dominant |
| Puiser le Lobe | le Lobe passe au trésor, verrou 10 pouls (B, § 3.5) | Dédale, payer Déplacer le cœur (50 S contre un trésor de 17 S, audit C3) | décision qui compte (règle du plan) |
| Destiner un germe | vocation posée à la maturité (B, § 3.6) | Carmin, Citerne voulue | décision qui compte |
| Écarter | disque de rayon 6 sans voisine libre (A, M4) | cul-de-sac ouest du Dédale | décision qui compte |
| Encercler | Route fermée (A, M4) | Premier contact sous le siège | n'est pas la seule voie (C3 de A) |
| Aperçu de délai | tracé et fourchette « ≈ 0:40 à 1:10 » (A, M6) | 30 Appels par lieu | délai réel dans la fourchette ≥ 70 % |
| Éclosions | gisements fermés qui s'ouvrent à date (C, C5) | sonde de rythme avant et après ; J3-64 et J3-71 | S1-23 tenu, matière exacte, une rivale s'y porte ≥ 6 sur 10 |
| Cœur relais | Étoile, Fourche, Plexus ; trésor 40 S, +1 jeton, 0,05 S/s (plan ; A, B) | Dédale rejoué (J3-68) | définition du directeur (E4c) |

## 3. Trame et écran

L'écran ne lit que la trame ; un champ qui manque est ajouté par la logique et documenté dans docs/v2/trame.md, jamais
calculé par l'écran (148 b). Chaque lot d'écran applique les compétences design:design-critique, design:ux-copy et
design:accessibility-review, et le rapport en cite les constats.

### 3.1 Champs de trame

| Champ | Nom | Disposition | Écrit | Lu par |
|---|---|---|---|---|
| 48 | Échéances | Int32 × 8 × 6 : genre, tDebut, tEffet, x, y, etat | étape `objectifs`, tic ≡ 0 (mod 10) | frise, épingle qui s'use, faim du cœur, Citerne, Moisson |
| 49 | Budget du pouls | Float32 × 8 (§ 2.17) | fin de pouls | bandeau, panneau Objectif de Carmin, carte de fin |
| 50 | Ordres et routes | Int32 × 6 × 14 : ordre, dabord, servie, tenues, sansProgres, jalonCourant, nbJalons, x1, y1, x2, y2, x3, y3, x4 ; y4 est la dernière colonne du jalon 4 (la 14e est y4, `nbJalons` borne la lecture) | `intentions` (1/s) et à chaque commande d'épingle | trait de service, chevron d'abord, « en attente », « 5 sur 8 », Route |
| 38 | Retenue | une colonne de plus : fin de Moisson | comme aujourd'hui | feuille gisement |
| 41 | Sites et organes | deux colonnes de plus : scellée jusqu'à, verrou jusqu'à ; à `j4`, dx, dy de l'Œil | comme aujourd'hui | feuille de la Citerne, glyphe de site, cône |

**Choix A7** : la disposition du champ 50 ajoute 14 colonnes au lieu d'élargir le champ 9 du J1, pour ne pas refondre
les essais du J1 qui lisent le champ 9. La taille de trame (78·N + 17 448 depuis V1) change : les essais de taille sont
refondus, formes d'avant citées.

### 3.2 Gestes

Une ligne par action ; le nombre de gestes compte les clics, touches et glissers (critère S1-18).

| Action | Souris et clavier | Tactile | Gestes |
|---|---|---|---|
| Appel, ordre par défaut | glisser gauche depuis le corps, relâché sur la cible ; ou clic gauche sur le sol libre ou un gisement | glisser depuis le corps ; ou toucher le sol libre | 1 |
| Appel au clavier seul | C arme la visée (une croix au cœur) ; les flèches la déplacent d'une cellule (la vue suit) ; Entrée pose ; Échap annule | — | 3 et plus |
| Choisir l'ordre | pendant le glisser ou dans les 1,5 s après le relâcher : T Tenir ; ou clic sur un secteur de l'anneau d'ordres (T2) ; en T1, sans anneau : T, ou [Tenir] sur la feuille d'épingle | toucher un secteur de l'anneau (T2) ; en T1, [Tenir] sur la feuille d'épingle | 2 |
| Route | Maj tenue : chaque clic pose un jalon ; relâcher Maj envoie (au clavier seul : Maj+Entrée ajoute un jalon) | appui long sur l'épingle, [Prolonger], des touchers, [Fin] | 2 à 5 |
| D'abord | double-clic sur l'épingle, ou F sur l'épingle survolée ou choisie | [D'abord] sur la feuille d'épingle | 1 à 2 |
| Lever | Suppr sur l'épingle survolée ou choisie ; ou [Lever] | [Lever] | 1 à 2 |
| Parcourir les épingles | Tab, Maj+Tab (la vue y va) ; Entrée ouvre sa feuille | toucher l'épingle | 1 |
| Échéance suivante | clic sur un jalon de la frise (la vue va à sa cible) ; G, Maj+G | toucher un jalon | 1 |
| Feuille gisement (Retenue, Moisson) | clic sur la colonie couverte | toucher la colonie | 1, puis 1 par bouton |
| Sceller, Ouvrir la Citerne | clic sur la Citerne, [Sceller · 30 pouls] ou [Ouvrir] | idem | 2 |
| Tourner l'Œil (`j4`) | glisser depuis l'Œil, avec le fantôme du cône ; ou Œil choisi, flèches par 45°, Entrée | glisser depuis l'Œil | 1 à 3 |
| Vue | bouton du milieu ; flèches, WASD (ZQSD en AZERTY) ; molette pour le zoom | glisser depuis le vide ; + et − | 1 |
| Lentille suivante | V (au lieu de Tab) ; bouton Lentille | bouton | 1 |
| Lent (× 0,5 tenu) | B tenue (au lieu de Maj) | — | 1 |
| Pouls, Lame, Pause, raccourcis | P, L, Espace, 1 à 9 (inchangés) | boutons | 1 |

**Règles de geste** :
- un glisser gauche qui ne devient ni Appel ni Morsure ne bouge pas la vue et dit pourquoi, au relâcher : « Pars de ton
  corps pour appeler » (départ hors de l'aimant), « Un mur : aucun chemin par là » (`cibleAppel` nul), « Trop loin : pose
  un jalon avant (Maj) » (hors de portée) ;
- avant la première trame d'un lieu, un glisser est gardé et rejoué à la première trame, ou refusé avec « Un instant :
  le lieu s'ouvre » (audit M1, glisser au tic 0) ;
- un clic sur une bulle, sa croix ou son texte ne traverse jamais vers la carte (deux Appels non voulus au Détour) ;
- chaque refus de la logique (champ 17, raisons) s'affiche à l'image qui suit, en mots : ce qui s'est passé, pourquoi,
  comment réparer (audit A2, WCAG 3.3.1) ;
- l'anneau d'ordres ne met pas en pause, ne montre que les ordres ouverts dans le lieu, et disparaît à 1,5 s ; l'ordre
  par défaut couvre le cas courant sans geste de plus.

### 3.3 Ce que l'écran montre de neuf

1. **Le trait de service** (champ 50) : pour chaque épingle attirante, un trait plein du bord le plus proche jusqu'à elle
   si elle est servie ; un trait pointillé gris et « en attente » sinon ; dès 15 s sans progrès, un liseré orange et
   « s'use dans 0:15 » ; à l'usure, l'épingle s'efface en 0,5 s avec la ligne de carnet. L'épingle « d'abord » porte un
   chevron doré ; une Route montre ses jalons numérotés et le jalon courant cerclé ; Tenir montre son disque.
2. **L'anneau d'ordres** au relâcher : secteurs Prendre ou Explorer (défaut, en clair), Tenir, D'abord, Prolonger (Route),
   avec une icône et un mot, la touche entre crochets ([T], [F], [Maj]).
3. **La frise** (champ 48, et les champs 24, 26, 28, 44, 47) : une bande fine sous le panneau Objectif, de 0:00 à la fin
   du lieu, le curseur « maintenant » et 6 jalons au plus, chacun une icône et une forme (jamais la couleur seule) ; à
   droite, en clair, l'échéance la plus proche : « Scalpel dans 1:12 » (après son annonce ; avant, « Scalpel possible à
   6:00 », d'une forme creuse), « Raids possibles dès 6:00 », « Examen du stock à
   12:00 (ronde 4 sur 4) », « Ton premier cœur marche dans 2 pouls », « Citerne scellée encore 0:42 ». En portrait, la
   frise passe sous le panneau Objectif (grammaire U1).
4. **Le bandeau économique** (champ 49) : chaque terme de l'addition porte son mot (« Revenu + 15 · Entretien − 14 ·
   Morsure − 2 ») ; une seule grandeur de P partout (« P stocké 58 ») et la perte du pouls en rouge (« − 6 P pourris ») ;
   trésor S plein depuis au moins 2 pouls : une ligne ambre « Trésor plein : dépense-le (Poussée, Exprimer, Déplacer le
   cœur) ». Le plafond affiché inclut le Lobe gras, ou s'écrit « 40 / 15 (+ Lobe) » (ressenti.md, trésor).
5. **Le combat** : « tombe dans N » au-dessus des cellules de contact dont `tombe` ≤ 3 (la trame le porte : ressenti.md,
   Morsure) ; la force et la tenue en mots sur la feuille de Morsure (« ta force 12 contre sa tenue 9 ») ; le trait de
   coupe dessiné pendant le geste et la cicatrice pendant 6 pouls (champ 28) ; dans le fantôme, « meurent : 2 à toi ·
   30 à Azur », « Humeur − 3 », « jeton bloqué 3 pouls » ; l'Humeur sur l'étiquette d'Azur ; après une Poussée, une onde
   sur le trajet pendant un pouls.
6. **Les ruptures** (`rupture` et `delie`, champ 48) : une croix au lieu de la rupture et la cause en mots (« Rompu ici : capillaire
   trop fin », « Rompu ici : scalpel ») pendant 3 pouls, et la même ligne au carnet au même tic ; « affamé 2/3 » sur le
   cœur avant sa marche.
7. **Les sites** : un glyphe permanent (anneau, et la pastille « mûr » ou « 7 sur 10 ») ; la bulle de site mûr pointe
   le glyphe par une flèche ; le premier toucher sur le glyphe ouvre la feuille de site ([Vouer], [Tenir]).
8. **La feuille gisement** (proposition 19) : sur une colonie couverte, [Appel], [Cueillir] [Récolter] [Piller] avec
   leur aperçu, et à Carmin [Moisson 1 · 2 · 3 pouls] puis [puis Cueillir | puis Récolter], avec « + N P, colonie → M P ».
9. **Carmin** : le panneau Objectif dit l'examen et la marge, « Examen dans 0:42 (ronde 4 sur 4) · C1 80 P, marge 20 au-
   dessus de 60 » ; « Stock tenu » ne s'affiche qu'à l'examen tenu ; la Menace dit « Raid possible · prochain au plus tôt
   dans 0:18 » pendant la fenêtre, puis « Raid dans 0:18 » à l'annonce, le pont visé cerclé, « Pont : tient / tombe dans
   N pouls » pendant, et après « Pont tenu : Carmin repart les mains vides » ou « Pont coupé : la colonie nord-ouest est
   déliée » ; le sort de Carmin sur un cœur passe au panneau Menace (« Carmin va dévorer ton cœur dans 0:06 · tiens-le ou
   éloigne-le ») et jamais seulement en étiquette.
10. **Le cran et le Pouls** : au clic, « en cours » passe au cran choisi au tic 0 avec « au prochain pouls » ; le verrou
    s'affiche sur le panneau (« verrouillé · 4 pouls ») ; un clic sous verrou donne son refus nommé.
11. **Le noir** (`j4`) : puce « Œil · actif · 25 cases », feuille [Tourner] (préparées par L11-5 : `puceOeil`,
    `feuilleOeil`), le cône dessiné, le fantôme du cône pendant le glisser.

### 3.4 Textes

Chaque texte respecte la règle de l'audit (design:ux-copy) : ce qui s'est passé, pourquoi, comment réparer ; aucun mot
du code. Réécritures retenues (audit.md § 6, ressenti.md § 3) :

| Où | Aujourd'hui | S1 |
|---|---|---|
| refus de Déplacer le cœur (`LIGNES_DEPLACER.horsCorps`, textes/acte2.js) | Hors du corps : le cœur ne va que dans ton corps. | Trop loin : ton cœur n'atteint que les cellules éclairées. Touche l'une d'elles. |
| titre de fin du Dédale (`LIGNES_ISSUE.dedale.plusDeCoeur`, acte2.js) | Plus de cœur · Ton cœur de départ est mort. | Ton premier cœur est mort. Un autre bat encore, mais seul le premier comptait. |
| objectif de La lampe (`OBJECTIFS_PANNEAU.tenir`, acte1.js) | Touche le flocon caché, puis tiens le riche après la lampe | 1. Trouve le flocon caché (la Curiosité aide). 2. Après la lampe, tiens le flocon riche 0:30. Étapes cochées. |
| Vigilance (`menaceVigilance`, acte1.js) | Vigilance 8/6 | Le laborantin t'observe : 8 (dès 6, il agit). (S1-2d, décision 189 : ses points d'aujourd'hui, et son vrai seuil ; écrit d'abord « au-delà de 6 ») |
| Citerne, bulle et carte | « pourrit deux fois moins vite » et « stock × 4 » | une seule valeur, la même dans la bulle et la carte |
| feuille d'Azur (lexique.js, « Pulsions des rivales ») | Voracité 0,0 · Expansion 0,0 · Prudence 12,0 … U −15,4 · prix 15,6 | « Azur se défend (prudente). Humeur − 3 envers toi. » ; les chiffres bruts à la lentille Besoins seulement |
| glisser raté | (rien) | Pars de ton corps pour appeler. / Un mur : aucun chemin par là. |
| Morsure sans jeton | (rien) | Aucun Appel libre : lève une épingle d'abord. |
| Poussée à vide | (rien) | Trésor trop bas : il faut 5 S dans ce cœur pour pousser. |
| épingle usée | (rien) | Ton Appel vers le nord-ouest s'est épuisé : rien n'y mène. |
| épingle en attente | (rien) | Rien ne pousse vers l'épingle 2 : l'épingle 1 passe d'abord. |
| relais du cœur (`LIGNES_ACTE_I` : `detour.succession`, `contact.succession`, `lampe.succession`) | Un autre cœur a pris le relais | Ton cœur de l'est est mort de faim ici. Celui de l'ouest prend le relais. |
| titre de La lampe jouée seule | Elle a épargné la bleue (quel que soit le choix) | le choix fait à Premier contact, ou rien si le lieu est joué seul |
| carte de fin, marques | (rien) | les marques gagnées dans le lieu (« Prédation + 1 : Morsure tenue ») et le profil |

### 3.5 Règles d'écran

- Grammaire U1 dans tous les lieux, Le dédale compris (audit : « deux grammaires d'écran »).
- Au plus quatre boutons de coin, de 56 px ; texte de 14 px au moins ; contraste ≥ 4,5:1 pour tout texte neuf (WCAG 1.4.3).
- **Tout bouton visible a sa boîte dans la fenêtre**, aux trois tailles (la puce « P − 1 » sortait à x 1 396 à 1 444 pour
  1 400 : ressenti.md, Retenue).
- Aucun état porté par la couleur seule : une forme ou un mot s'ajoute (épingles de Carmin, Azur, colonies ; audit A4).
- La feuille du bas se ferme après l'action qu'elle porte, ou se rafraîchit ; jamais de texte périmé (audit, mineurs).
- Le carnet ne couvre ni une épingle ni l'étiquette de l'objectif ; bulle et carnet ne disent pas la même phrase au même
  moment.

## 4. Lots

### 4.1 Méthode

- Méthode du § 8.1 de la partie 5 du cahier du J3 : un agent par tâche, une contre-épreuve par un autre agent, puis, si
  elle renvoie, une seconde contre-épreuve. Tout sur `j3` (T4 sur `j4`), une tâche à la fois.
- **Essais d'abord** : chaque essai est écrit avant son code, vu en échec (la sortie est citée au rapport), commis seul ;
  puis le code dans un autre commit. Un essai refondu cite sa forme d'avant. Aucun essai sauté, affaibli, renommé ou
  retiré ; aucun seuil recalé sur ce que rend le code neuf.
- Une règle n'entre que par sa décision (§ 0.3) ; une donnée de lieu passe par le registre (J3-84).
- Sous charge : `nice -n 19`, deux processus lourds au plus ; aucune mesure de coût tant que 147 tient (S1-40 est daté).
- Rapport `docs/v2/j3/lot-s1-<n>.md` (ou `docs/v2/j4/` pour T4) dans la forme des lots : fait, fichiers, essais (vus en
  échec), chaque critère avec sa valeur, sa commande et sa charge, écarts, au directeur.
- **Joueur neuf** : un agent qui n'a écrit aucun commit du lot, à 1 400 × 966, gestes seuls, ne lisant que l'écran ;
  `__v2` ne sert qu'à relever des chiffres, jamais à décider. Il écrit, avant tout chiffre, un verbatim : « ce que je
  ressens », « ce que je n'ai pas compris », « ce que j'aurais voulu faire et n'ai pas pu ». Le rapport cite ce verbatim
  tel quel.

### 4.2 Ordre et tranches

| Tranche | Lot | Branche | Contenu | Montré au client |
|---|---|---|---|---|
| T1 | **S1-1 « ressenti »** | `j3` | le geste répond (écarts 1 à 6, 8 à 10 de ressenti.md, M1 et A2 de l'audit) ; plusieurs points qui jouent (service parallèle, d'abord, prise, usure, jetons de l'acte I) ; Azur au siège ; sous la voie (a) de la proposition 24 : Tenir sur le corps (veines) et sur un gisement, et la riposte d'Azur mesurée | **oui** (proposition 24) |
| T2 | S1-2 « ordres et rendez-vous » | `j3` | Tenir (entaille, colonie, site), Route, anneau d'ordres, Appel au clavier ; frise (champ 48) ; jetons du Dédale ; la riposte si la voie (a) n'est pas retenue | au client avec T3 |
| T3 | S1-3 « Carmin mis en jeu » | `j3` | raid joué, Sceller, Moisson, marge et examen, parade et Scripté, seuil si 18 ; livraison de Carmin | oui, avec la campagne |
| T4 | S1-4 « l'Œil du Noir » | `j4` | Œil, [Tourner], éligibilité, portée, N1 ; Le noir rejoué | oui, sur `j4` |
| T5 | S1-5 « fenêtres et économie » | `j3` | pièces du § 2.19, chacune mesurée d'abord, adoptée ou non par le directeur | selon décision |
| T6 | S1-6 « campagne » | `j3` | campagne de bout en bout, joueur neuf, relecteur neuf, critères des jalons, publication (150) | publication |

T1 attend la fin de V1 (rapport commis, point e tenu par son agent) ; T2 attend la contre-épreuve de T1 ; T3 peut
commencer par ses sondes (raid, Sceller, Moisson) pendant la contre-épreuve de T2, mais ne commet rien avant elle ; T4
attend que le directeur rouvre `j4` et fusionne `j3` (après T2, pour Tenir et le service parallèle) dans `j4` ; T5 attend
T2 et ne prend que les pièces que le directeur ouvre ; T6 suit T3 (et T4 pour Le noir).

### 4.3 Lot S1-1, « ressenti » (T1, un lot, montré au client)

**But.** Que le geste réponde et que plusieurs points jouent ; que la victoire contre Azur se déclenche et se comprenne.
C'est le lot du second message du client : chaque pièce corrige un écart entre l'intention du design et ce que le joueur
perçoit (ressenti.md § 4), y compris les deux écarts qui viennent d'une règle (la file cachée, la merci jamais offerte).

**Contenu, en paires** (une paire : ses essais, vus échouer, commis seuls ; puis son code) :
1. **Paire A, plusieurs points** : § 2.1 à § 2.5 (service parallèle, d'abord, prise, usure, jetons de l'acte I),
   champ 50 et son écriture, la commande `prioriser`, les données `service`, `usure`, `jetonsJoueur` d'Éveil, du
   Détour, de Premier contact et de La lampe ; `tools/sondes/file-appels-s1.mjs` et `tools/sondes/usure-s1.mjs`.
2. **Paire B, Azur** : § 2.9 (siège sans brèche) ; § 2.10, la riposte, mesurée sur le naïf (× 2, puis × 3 ou × 1,5
   selon A5) et adoptée dans le lot si le naïf entre dans 5 à 8 victoires sur 10 (S1-15), sinon publiée et portée au
   directeur. Sans la voie (a) de la proposition 24, la mesure est publiée, non adoptée (T2).
3. **Paire C, la logique du ressenti** : § 2.15 refus nommés, § 2.16 ruptures et faim, § 2.17 champ 49.
3 bis. **Paire T, Tenir** (voie a de la proposition 24) : § 2.6 réduit au champ `ordre` ∈ {défaut, « tenir »} ; § 2.7
   sur le corps (zone Z, veines × 4, sans la règle de coupe) et sur un gisement révélé à soi (attrait gardé, § 2.7) ;
   notion `tenir` à Premier contact (151 a) ; la touche T et [Tenir] sur la feuille d'épingle ; le disque de Z dessiné.
   Essais : le naïf avec et sans Tenir à Premier contact, sous la riposte (S1-16 b) ; Z euclidien de rayon 6 ; un
   journal sans champ `ordre` rejoué au bit près.
4. **Paire D, l'écran du ressenti** : le scalpel daté à son annonce (§ 2.11, voie a de la proposition 13 bis) ; § 3.3
   points 1 (trait de service, sans Route), 4, 5, 6, 7, 8 (sans Moisson), 10 ;
   règles de geste du § 3.2 (vue, glisser raté, tic 0, bulles) ; Tab pour les épingles, V et B ; textes du § 3.4 ;
   règles d'écran du § 3.5 ; `tools/banc/gestes-s1.mjs`.
5. **Paire E, les automates** : Scriptés et politiques à l'écran d'Éveil, du Détour, de Premier contact et de La lampe
   adaptés aux règles neuves, s'il le faut pour S1-12 (chaque étape changée est un Choix du lot, au rapport) ; la
   politique à l'écran apprend le trait de service (elle ne lit que l'écran).

**Essais d'abord, au moins** :
- E1 rejoué en essai : deux Appels au tic 300 à Éveil, graine 1 ; sous `service: relatif`, la seconde épingle avance de
  2 cellules avant 50 tics ; sous `max`, l'empreinte est celle d'aujourd'hui (mutation : le terme dmin_p ôté) ;
- « d'abord » : l'épingle B atteinte avant A (graine 1) ; B tombe avec l'épingle ;
- prise : une épingle Prendre reste prise à 7 cellules tenues, se libère à la 8e ; un gisement de 5 cellules se libère à 5 ;
- usure : une épingle derrière un mur fermé est retirée à 300 tics sans verrou, `epingleUsee` publié ; une épingle qui
  progresse d'une cellule toutes les 29 s ne s'use jamais ; **scène à mur** : le corps contourne un mur, la distance à
  vol d'oiseau monte pendant 40 s quand la géodésique baisse, et l'épingle ne s'use pas (mutation : la distance de
  Chebyshev remise) ; l'état (`sansProgres`, `meilleureDist`, `meilleuresTenues`) restauré au tic ≡ 5 donne la même
  usure ; puis `usure-s1.mjs` rejoue la sonde de la contre-épreuve (Scripté, graines 1 à 10, Éveil, Le détour, La
  lampe, Le dédale) et publie les épingles usées par lieu, avant et après la règle ;
- prise après restauration : une partie restaurée au tic ≡ 5 libère l'épingle Prendre au même tic que l'originale ;
- riposte (voie a) : U × 2 sur le candidat Appel d'Azur vers un gisement non vide où le joueur a une cellule, pendant
  le siège seulement ;
- siège : la scène de merci de J2-10 sans brèche coupée et Azur assiégée donne la merci en 6 pas ; avec `siege:
  "breche"`, rien ne change (forme d'avant citée) ;
- scalpel (voie a) : sur le Scripté du Détour, graines 1 à 5, là où l'annonce existe, le décompte ne remonte jamais et
  tombe à ± 1 tic du prélèvement ; là où elle manque (graines 1 et 3 au tic 1 799, graine 5 au tic 3 599), la Menace
  dit « possible » et ne montre aucun décompte ;
- refus : Poussée du joueur sous 5 S refusée, `'trésor vide'` (17), et raid de Carmin à 3 S qui pousse, avant et
  après (même empreinte) ; cran sous verrou refusé ; Morsure sans jeton refusée ;
- `rupture` porte la cellule et la cause sur une scène de pont rompu par atrophie et une scène de coupe ; `delie`
  inchangé ;
- champ 49 : P stocké égal à la grandeur que lit l'objectif de Carmin, à chaque fin de pouls d'une partie de 7 200 tics ;
- écran, sur trames fabriquées : trait plein ou « en attente » pour chaque épingle ; feuille gisement au clic d'une
  colonie couverte (et aucun Appel posé) ; « tombe dans N » sur les cellules de contact ; cicatrice ; croix de rupture ;
  tout bouton dans la fenêtre aux trois tailles ; aucun mot de la liste interdite (S1-07) ;
- gestes : la table état × geste de J1-17 étendue (glisser gauche dans le vide : aucune vue, message ; bouton du milieu :
  vue ; clic sur une bulle : aucun Appel ; Tab : épingle suivante ; V : lentille ; B : lent).

**Critères** : S1-01 à S1-14 (§ 4.9), plus S1-13 pour chaque règle ; sous la voie (a) de la proposition 24, S1-15 et
S1-16 (b), avancés en T1.

**Contre-épreuve** : un autre agent rejoue les essais et les sondes, mute chaque règle neuve (au moins : dmin_p ôté,
bonus d'abord nul, TENU_MIN à 1, usure jamais remise à 0, usure lue à vol d'oiseau, `tenuesEpingles` non sauvé,
condition de brèche remise, `tresorMinJoueur` lu pour les rivales, champ 49 décalé d'une colonne, bulle qui laisse
passer le clic, décompte du scalpel montré avant l'annonce ; sous la voie a, FACTEUR_TENIR à 1 et riposte hors siège) et vérifie qu'un essai prend chaque mutation ; il rejoue le banc
des gestes et lit le verbatim du joueur neuf.

**Joueur neuf (S1-14)** : il joue Éveil, Le détour et Premier contact deux fois chacun, puis répond au questionnaire du
§ 4.9 ; son verbatim est la pièce montrée au client avec les captures.

**Montrer au client** : les captures 1 400 × 966 du banc (deux épingles servies et leurs traits ; une épingle qui s'use ;
le scalpel « possible » puis daté ; un Délié avec sa croix ; un gisement tenu à Premier contact ; la feuille gisement ; la merci
d'Azur par le siège, contre sa riposte ; les cartes de fin) et le verbatim du joueur neuf ; puis l'aperçu, si la
proposition 24 est adoptée. Le message au client dit ce que T1 apporte et ce qu'elle n'apporte pas : les organes
jouables (Sceller, Moisson, l'Œil) viennent avec T3 et T4.

**Taille estimée** : logique ≈ 330 lignes, écran ≈ 600, essais ≈ 650, sur ≈ 22 fichiers (A § 4 pour M1, M2, M5, M6 ;
C § 6 pour C3 ; ressenti.md pour l'écran) ; la voie (a) ajoute, estimé ici et non mesuré, ≈ 90 lignes de logique (champ
`ordre` réduit, Tenir sans coupe, riposte), ≈ 80 d'écran et ≈ 150 d'essais (A § 4 chiffre M3 et M4 entiers à 300, 0 et
350). C'est le plus gros lot de S1 ; il se découpe en paires, pas en lots.

### 4.4 Lot S1-2, « ordres et rendez-vous » (T2)

**Contenu** : § 2.6 à § 2.8 (ordre, Tenir : entaille, colonie, site ; Route), § 2.10 seulement si la voie (a) de la
proposition 24 n'est pas retenue, § 2.11 (champ 48, la frise),
jetons du Dédale (4) ; écran § 3.2 (anneau d'ordres, Route, Appel au clavier, frise au clavier) et § 3.3 points 1
(Route, Tenir), 2, 3 ; notions `tenir` et `route` ; `tools/sondes/rythme-s1.mjs` (la sonde de C, versée au dépôt).

**Essais d'abord** : scène à deux coupes étrangères sur le même segment dans une zone tenue (la première entaille,
arête mince comprise ; la seconde selon la règle du § 2.7 en essai : (i) coupe, (ii) rien) et hors zone (comme
aujourd'hui) ; Z euclidien de rayon 6 ; Détour, conductance du bras tenu (si T1 ne l'a pas fait) ; Route de 3 jalons
sur une scène à murs (jalon courant seul attracteur ; passage au suivant au tic d'atteinte ; refus du jalon 3 hors de
portée avec son rang) ; riposte, si T1 ne l'a pas faite (U × 2 sur le candidat vers un gisement non vide où le joueur a
une cellule, pendant le siège seulement) ; champ 48 (chaque genre à son tic, tri, 8 lignes au plus) ; frise (jalon à ± 1 tic de
l'effet sur des trames fabriquées) ; gestes de l'anneau et de Maj ; Appel au clavier seul.

**Critères** : S1-15 à S1-23 (S1-15 et S1-16 b en T1 sous la voie a de la proposition 24).

**Contre-épreuve** : mutations au moins de FACTEUR_TENIR à 1, de l'entaille ôtée, du jalon suivant jamais pris, de la
riposte appliquée hors siège, d'une échéance décalée d'un tic ; rejoue la sonde de rythme sur ses propres graines (11 à
13) en plus des 1 à 10.

### 4.5 Lot S1-3, « Carmin mis en jeu » (T3)

**Contenu**, dans cet ordre (chaque mesure publiée avec sa commande, même rejetée) :
1. **Sondes d'abord** : rejouer K1 (raid joué quand candidat, desRonde 3), `sceller0`, `sc0m7020` et `m7020sc` de B sur
   la tête de T2 (qui a changé l'Appel), graines 1 à 10, et publier l'écart à leurs valeurs ; sonde des Appels répétés
   des graines 4, 5 et 6 (C2 jamais prise ; 131, 100 et 39 Appels, lot-l3-5.md § 6 D7) ; la Retenue à Piller par défaut
   (ressenti.md § 6, point 6 : le plan la veut, la relecture de Carmin la conteste) rejouée, Scripté avec Piller puis
   Cueillir par défaut, et publiée au directeur, sans changer la donnée.
   **Porte de T3** (reprise m13) : sur ces graines, les stocks vont de 0,1 à 22,1 P quelle que soit la variante. Si la
   sonde des Appels répétés, avec la meilleure combinaison de B, ne porte pas leur stock final au-dessus du plancher
   `QUANTITE_MIN` (90 P, verif-carmin.mjs), le lot s'arrête là et les mesures vont au directeur avant tout code.
2. **Règles** : § 2.12 (raid joué), § 2.13 (Sceller), § 2.14 (Moisson), chacune essai d'abord ; la règle du second
   coup dans une zone tenue (§ 2.7, (i) ou (ii)), mesurée par S1-24 sur les deux, puis tranchée ; la variante
   `sansRaid` de `verif-carmin.mjs` (essai d'abord).
3. **Scripté de Carmin** : il tient le pont de C1 (graines 8 et 10), pare le raid par Tenir, scelle et moissonne en
   lisant la marge de chaque colonie (aperçu du champ 38), corrige les Appels répétés de C2 ; chaque étape est un Choix
   du lot.
4. **Règle de choix** (décision 145 e, reprise) : on retient la première combinaison, dans l'ordre (Sceller ; Sceller +
   Moisson ; Sceller + Moisson + raid paré), qui tient à la fois S1-26 et S1-27. Si une combinaison tient S1-26 mais pas
   S1-27, la proposition 18 (colonies à 65 P) : elle rend la victoire plus dure, elle ne répare que la nécessité, jamais
   S1-26 (reprise m9). Si aucune ne tient S1-26, le seuil de stock (levier a, plancher 90 P), puis l'arrêt : le lot
   s'arrête et les mesures vont au directeur.
5. **Écran** : § 3.3 points 8 (Moisson) et 9 ; politique à l'écran de Carmin (scelle, moissonne, tient le pont, ne lit
   que l'écran).
6. **Livraison** : J3-64, J3-70, J3-71 dans leur forme S1 (S1-26 à S1-28) ; la relecture neuve de Carmin rejouée sur
   captures (décision 146).

**Critères** : S1-24 à S1-29.

**Contre-épreuve** : mutations au moins de la perte scellée remise à 0,0085, de `PART_MORDUE` à 0,5 scellée, du verrou
de 10 pouls ôté, du retour de cran de la Moisson oublié, de la priorité du raid ôtée ; rejoue S1-26 sur les graines 1 à
10 et S1-27 sur 1 à 20.

### 4.6 Lot S1-4, « l'Œil du Noir » (T4, `j4`)

**Préalable** : le directeur rouvre la suite du J4 (147) et fusionne dans `j4` la tête de `j3` après T2. Les points ouverts
de `j4` entrent ici : l'Œil (L11-1c, jamais fait), N1 de contre-l11-5-b.md, les points 2, 5 (le calibre et le trésor),
6 (l'ordre des leviers) et 7 de lot-l11-3.md § 9.

**Contenu** :
1. L11-1c tel que lot-l11-3.md § 9 point 1 le décrit (vocation 7, cône, ρ_ev, fait 24, `revelerCone`, éligibles et
   scores, trame), plus [Tourner] et `vocationsOffertes` (§ 2.18).
2. Sonde de maturité : premier site mûr du Noir, graines 1 à 10, sans changer le départ pré-simulé ; s'il n'y en a
   aucun avant 2:00, au directeur (proposition 23).
2 bis. **Sonde du calibre** (`tools/sondes/calibre-noir.mjs`, essai d'abord ; reprise D4), au même rang que la sonde de
   maturité, rejouée à chaque variante de 3 et de 5 bis : pour chaque calcite tenue, chaque seconde, le calibre du
   chemin, c'est-à-dire le plus grand seuil s tel que `marquerCorps(monde, org, s)` atteigne encore la calcite (une
   recherche par dichotomie sur s) ; plus le M du trésor. Elle publie, par graine, le calibre maximal atteint et le tic où
   il passe 100. Aujourd'hui : D 7,6 à 25,9 (lot-l11-3.md § 9, point 5).
3. Mesure de la portée, dans l'ordre : 125 et deux Œils en chaîne (voie d) ; si le Scripté ne révèle pas la calcite 9,
   150 ; puis Fixer à 160 ; chaque variante publiée.
4. Scripté du Noir (étape « vouer l'Œil puis tourner »), politique à l'écran (glisser depuis l'Œil) ; N1 corrigé
   (extinction de la Menace sur la mort ou la dévoration seules, essai (15) refondu, forme d'avant citée).
5. Service parallèle, Tenir et 4 jetons au Noir (données), J4-47 et J4-59 rejoués.
5 bis. **Leviers du calibre** (proposition 23 bis), si la sonde 2 bis ne voit le calibre de 100 dans aucune graine du
   complet : (i) le Scripté tient le chemin de la calcite (Tenir) ; (ii) il pousse vers la calcite tenue ; un à la fois,
   le précédent gardé s'il élève le calibre médian ; chaque variante publiée. Si le calibre médian reste sous 100, le lot
   s'arrête et les mesures vont au directeur (`dCalibre`, ou la victoire sans calibre), avant toute donnée changée.

**Essais d'abord** : J4-35 (a) à (e) du cahier du J4, plus Tourner (le cône suit la direction au tic ≡ 0 suivant ;
verrou de 30 tics refusé), éligibilité (la carte Œil sur un site mûr qui n'est pas un Éventail, au Noir seulement), N1
(Azur qui sort de la vue garde sa Menace).

**Critères** : S1-30, S1-31.

**Contre-épreuve** : comme L11 (sonde de mutations, CI de la poussée lue par gh api, décision 53 du J4).

### 4.7 Lot S1-5, « fenêtres et économie » (T5, conditionnel)

Pour chaque pièce du § 2.19 que le directeur ouvre : la mesure d'abord, sur une branche `essais/s1-<piece>` ; la
décision ; puis, si elle est adoptée, ses essais, son code, son écran et sa contre-épreuve, comme une paire de T1. Les
Éclosions sont ouvertes d'office à la mesure si S1-23 manque après T2. Le Cœur relais attend la définition du directeur
(E4c) et rejoue J3-68. **Critère** : S1-32.

### 4.8 Lot S1-6, « campagne » (T6)

**Contenu** : la campagne Éveil → Le détour → Premier contact → La lampe → Carmin, enchaînée au banc et à l'arène ;
Le dédale joué seul ; Le noir sur `j4` ; le joueur neuf de la campagne ; le relecteur neuf sur captures (décision 150) ;
le registre des critères des jalons (§ 6.2) ; la publication.

**Critères** : S1-33 à S1-40.

### 4.9 Critères

Méthode du § 2.1 du cahier du J3 : un critère se mesure par la commande qu'il nomme, sur la tête de sa branche ; son
verdict s'inscrit au registre `docs/v2/j3/criteres.md` (ou `docs/v2/j4/`) avec la valeur, la charge, la commande et le
commit. « n sur n » : graines fixes, aucun échec. Une part de comportement se lit sur les graines dites ; les batteries
de 100 graines (D13) restent au lot L8 et aux batteries du J3.

**Lot S1-1, « ressenti » (T1)**

**S1-01 Retour à l'image qui suit**
- Mesure : `nice -n 19 node tools/banc/gestes-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graine 3`, la
  liste des gestes de ressenti.md (28) étendue aux gestes neufs de T1 (au moins 40). Pour chaque geste, on avance tic par
  tic et on relève le premier changement de texte du HUD, de la trame visible (épingles, jetons, contrôle) ou d'un dessin
  nommé (trait, croix, cicatrice).
- Seuil : 100 % des gestes ont un retour au tic 0 (l'image qui suit) ; **0 geste sans retour sous 1 s** (aujourd'hui 4
  sur 28 : cran Franc à 5,3 s, Fort sous verrou, toucher une colonie, « P − 1 » hors écran).

**S1-02 L'effet voulu se voit**
- Mesure : même banc ; pour chaque geste, son effet voulu nommé dans la liste (Morsure : « tombe dans N » sur une cellule
  de contact ou la jauge de merci qui monte ; Coupe : trait et cicatrice ; Poussée : onde, ou refus « Trésor vide » ;
  cran : « en cours » sur le cran choisi ; toucher une colonie : feuille gisement, aucun Appel posé ; Appel : trait de
  service ou « en attente »).
- Seuil : ≤ 5 % des gestes sans effet voulu visible à 10 s (aujourd'hui 5 sur 28, 18 %), et 0 parmi les cinq de
  ressenti.md. Écarts 9 et 10 de ressenti.md (reprise m14), au banc et sur captures, Carmin compris : le glyphe d'un
  site est à l'écran dès qu'il existe, la bulle de site mûr pointe ce glyphe, le premier toucher sur le glyphe ouvre la
  feuille de site ; la carte de fin porte les marques gagnées dans le lieu (et la pioche quand il y en a une), n sur n.

**S1-03 Chaque coup subi a sa cause**
- Mesure : les 9 événements de ressenti.md § 2.1, plus le sort de Carmin sur un cœur (relecture-carmin.md) et le relais
  du cœur, rejoués au banc (graine 3, mêmes lieux) et sur trames fabriquées.
- Seuil : 11 sur 11 ont, dans les 10 tics, leur lieu à l'écran (croix, cercle ou flèche) et leur cause en mots (carnet,
  Menace ou bulle) ; aujourd'hui 0 sur 9.

**S1-04 Aucun geste perdu**
- Mesure : essais de gestes (table état × geste) et banc : glisser au tic 0 ; glisser parti à côté du corps ; glisser
  vers un mur ; au-delà de la portée ; Morsure sans jeton ; clic sur la croix et sur le texte d'une bulle ; Déplacer le
  cœur sur une cellule que le cœur n'atteint pas.
- Seuil : n sur n donnent leur effet ou leur refus nommé ; aucun Appel posé par un clic de bulle ; à la souris, aucun
  glisser gauche ne bouge la vue ; le texte du refus est celui de la règle (« Hors du corps » n'apparaît plus pour
  Déplacer le cœur).

**S1-05 Tout bouton dans la fenêtre**
- Mesure : `tools/verifier-ecran.mjs` étendu, aux tailles 1 400 × 966, 823 × 707 et 369 × 905, à trois instants par lieu
  (début, milieu, feuille ouverte).
- Seuil : n sur n boutons visibles ont leur boîte dans la fenêtre ; aucun chevauchement (relevé `chevauchements []`).

**S1-06 Une seule grandeur de P, la perte affichée**
- Mesure : essai sur 100 trames d'une partie de Carmin (graine 1) : le bandeau, le panneau Objectif et la carte de fin
  donnent la même valeur de P stocké, celle du champ 49 ; la perte du pouls est affichée à chaque fin de pouls où elle
  n'est pas nulle.
- Seuil : n sur n.

**S1-07 Aucun mot du code**
- Mesure : essai qui parcourt les textes de l'écran rendus sur les trames du banc des six lieux contre une liste
  interdite : « Fin datée », « Vigilance n/m » sans phrase, « lysat », « ronde » sans « sur 4 », « Voracité », « U − »,
  une addition sans mots, « Capillaire de ton corps » sur une souche étrangère.
- Seuil : 0 occurrence.

**S1-08 Plusieurs points poussent ensemble**
- Mesure : `nice -n 19 node tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30`
  (E1 de A), sans puis avec « d'abord » sur B.
- Seuil : médiane du premier pas de B ≤ 50 tics (5 s ; A mesure 29, aujourd'hui 169) ; avec « d'abord » sur B, B atteinte
  avant A dans ≥ 9 graines sur 10.

**S1-09 Le trait de service dit la vérité**
- Mesure : essai logique (la colonne `servie` du champ 50 égale le nombre de pointes servies par épingle au dernier pouls,
  compté par le transport, sur la graine 1 d'Éveil et de Carmin) ; essai d'écran (trait plein si `servie` > 0, « en
  attente » sinon, liseré dès 150 tics sans progrès).
- Seuil : n sur n.

**S1-10 Les jetons reviennent**
- Mesure : `nice -n 19 node tools/sondes/usure-s1.mjs --lieux eveil,detour,contact,lampe,dedale,carmin --graines 1-10`,
  politique à l'écran ; part du temps où au moins une épingle n'a pas progressé depuis plus de 30 s ; et, en mode
  Scripté, les épingles usées par lieu (la sonde de la contre-épreuve, versée).
- Seuil : ≤ 5 % par lieu (C mesure jusqu'à 38 % au Dédale aujourd'hui) ; épingles usées au Dédale par le Scripté : au
  plus k sur 86, k publié avant et après la règle (151 h ; sonde de la contre-épreuve, avant : 0 en géodésique, 51 en
  Chebyshev) ; l'essai de prise et celui de la scène à mur (§ 4.3) n sur n.

**S1-11 Azur se met à merci**
- Mesure, **sans la riposte**, le siège seul (151 b) : `nice -n 19 node tools/sondes/merci-contact-v1.mjs --graines 1-10
  --joueurs ecran,naif,naifContact,inerte --json` ; le joueur `inerte` est ajouté à la sonde, essai d'abord (aujourd'hui `JOUEURS` = ecran, naif, naifContact ;
  l'inerte de C, `proto-c/inerte-contact.mjs`, est hors du dépôt).
- Seuil : naïf ≥ 7 mercis sur 10 ; politique à l'écran ≥ 9 victoires sur 10 ; inerte 0 merci.

**S1-12 L'acte I et Le dédale ne régressent pas**
- Mesure : J1-01, J1-02, J2-38, J2-39 (`tools/arene.mjs`, Scriptés et inerte, graines 1 à 10) et J3-68
  (`tools/verif-dedale.mjs --variante complet --graines 1-10`) sous les données S1 ; les scènes et journaux du J1 et du
  J2 sans donnée `service` rejoués.
- Seuil : chaque critère à son seuil ; les empreintes sans données S1 inchangées au bit près ; chaque Scripté adapté
  l'est par une étape écrite au rapport, sans toucher aux données de lieu.

**S1-13 Déterminisme, matière, allocation**
- Mesure : `tests/ordre.test.mjs` étendu à chaque règle neuve de S1 (ordre normal, inversé, décalé) ; essai de matière ;
  essai d'allocation du tic (`tests/aides/allocations-ecran.mjs` pour l'écran).
- Seuil : mêmes annonces et même empreinte au bit près ; matière à 1e-12 par nutriment à chaque tic ; aucune allocation
  dans le tic hors des événements. Vaut pour T1 à T5.

**S1-14 Joueur neuf, ressenti**
- Mesure : un agent neuf joue Éveil, Le détour et Premier contact, deux parties chacun, à 1 400 × 966, gestes seuls ; il
  écrit son verbatim (§ 4.1), puis répond : (1) pour chaque coup subi (prélèvement, Délié, faim, coupe), où et pourquoi ;
  (2) pourquoi une épingle attend ; (3) comment il a gagné ou perdu contre Azur ; (4) ce qu'il voulait faire et n'a pas
  pu. Le banc relève ses gestes (journal) et le temps entre chacun et son premier retour.
- Seuil : il gagne Premier contact au moins une fois sur deux avant 10:00 et nomme la voie ; il donne la cause de ≥ 80 %
  des coups subis ; il dit pourquoi une épingle attend ; aucune réponse « je ne sais pas pourquoi j'ai perdu » ; parmi
  ses gestes, 0 sans retour sous 1 s. Son verbatim est publié tel quel.

**Lot S1-2, « ordres et rendez-vous » (T2)** (S1-15 et S1-16 b avancés en T1 sous la voie a de la proposition 24)

**S1-15 Le défi d'Azur**
- Mesure : `merci-contact-v1`, graines 1 à 10, **avec** la riposte (§ 2.10 ; 151 b) ; la ligne J2-41 par le Scripté sans
  coupe, graines 1 à 20 (151 e ; la commande est nommée au rapport du lot).
- Seuil : naïf 5 à 8 victoires sur 10 ; politique à l'écran ≥ 9 sur 10 ; et la ligne neuve de J2-41 (proposition 12) :
  le Scripté sans coupe met Azur à merci au moins 5 % plus tard, ou perd, dans ≥ 16 graines sur 20.

**S1-16 Tenir garde**
- Mesure : (a) scène : deux coupes étrangères sur le même segment à travers une zone tenue ; (b) Premier contact, le naïf avec
  Tenir et le naïf sans, graines 1 à 10, sous la riposte retenue (151 a), les pertes de cellules dues à la riposte
  publiées ; (c) Carmin,
  graines 8 et 10, Scripté avec Tenir sur le pont de C1 (`tools/sondes/delie-carmin-l35.mjs`).
- Seuil : (a) la première entaille, arête mince comprise ; la seconde selon la règle retenue (§ 2.7), n sur n ; (b) les deux séries publiées
  (victoires, mercis, cellules perdues) ; le seuil est au directeur, sur ces mesures : aucun n'est posé d'avance ; (c) la branche de C1 reste au corps compté jusqu'au tic 7 200 aux deux graines.

**S1-17 La Route remplace les Appels de proche en proche**
- Mesure : Le dédale, graines 1 à 10, Scripté qui pose une Route de 4 jalons au plus contre le Scripté d'aujourd'hui
  (`tools/verif-dedale.mjs`, variante `route`).
- Seuil : sortie de l'anneau extérieur au plus 5 % plus tard que le Scripté (médianes ; E6 : 4 679 contre 4 689) avec au
  plus 4 commandes d'Appel ; refus de jalon hors de portée nommé avec son rang, n sur n.

**S1-18 Les ordres se donnent vite, au clavier aussi**
- Mesure : essais de gestes (table état × geste étendue) et décompte au banc.
- Seuil : chaque ordre en ≤ 3 gestes clavier-souris et ≤ 4 touchers ; une Route de 4 jalons en ≤ 6 ; un Appel, un ordre,
  « d'abord » et Lever possibles au clavier seul (WCAG 2.1.1) ; Tab parcourt les épingles dans l'ordre de leur numéro.

**S1-19 Ni la dispersion ni la concentration ne dominent**
- Mesure : Éveil et Le dédale, graines 1 à 20, le Scripté « dispersion » (Appels servis ensemble) contre « d'abord »
  (une épingle prioritaire à la fois).
- Seuil : chacune est la plus rapide dans 30 à 70 % des graines de chaque lieu.

**S1-20 Chaque ordre compte**
- Mesure : test de fourche du plan (« La difficulté ») : pour Tenir (Premier contact, Carmin) et Route (La lampe, Le dédale),
  dans le lieu qui l'ouvre, l'ordre contre son absence, 20 graines appariées, métrique du lieu.
- Seuil : la métrique change de plus de 5 %, sans qu'une option soit la meilleure dans plus de 70 % des graines.

**S1-21 La frise dit juste**
- Mesure : essai sur des parties réelles (Détour, La lampe, Carmin, Le dédale, graine 1) : chaque jalon daté et le tic de
  son effet (prélèvement, lampe, raid, examen, fin de scellé, retour de Moisson, marche du cœur affamé, usure).
- Seuil : ± 1 tic, n sur n ; aucun décompte ne remonte ; aucun jalon n'est « daté » sans annonce de la logique (un
  scalpel non annoncé reste « possible », graines 1 et 3 du Détour).

**S1-22 Une échéance est toujours en vue**
- Mesure : essai d'écran sur 100 trames tirées par lieu (graines 1 à 10).
- Seuil : ≥ 95 % des trames montrent une échéance dans les 90 s qui suivent.

**S1-23 Aucun temps mort de plus de 30 s**
- Mesure : `nice -n 19 node tools/sondes/rythme-s1.mjs --lieux eveil,detour,contact,lampe,dedale,carmin --graines 1-10`,
  politique à l'écran ; fenêtre : un événement de la liste FENETRES de la sonde de C (gisement révélé, épingle atteinte
  ou usée, annonce, télégraphe, merci, raid, site mûr, …), ou un jalon de la frise franchi **qui ouvre un geste**
  (usure, raid, fin de scellé, retour de Moisson, examen) ; une fin de ronde ou une faim ne comptent pas (reprise
  m12).
- Seuil : dans ≥ 9 graines sur 10 de chaque lieu, aucun trou sans fenêtre de plus de 30 s ; dans aucune graine, un trou
  de plus de 45 s (aujourd'hui : plus long trou 38 à 96 s, 27 à 46 % du temps en trous de plus de 30 s).

**Lot S1-3, « Carmin mis en jeu » (T3)**

**S1-24 Le raid joue et compte**
- Mesure : `nice -n 19 node tools/verif-carmin.mjs --variante complet,sansParade,sansRaid --graines 1-10`, lecture
  `lectureRaids`, sous chacune des deux règles du second coup (§ 2.7).
- Seuil : un raid dans ≥ 5 graines sur 10 au complet ; perte médiane d'un raid tombé ≥ 10 P au stock final contre la même
  graine en `sansRaid` ; au complet, sous la règle retenue, ≥ 50 % des raids sauvés et pas tous ; des empreintes
  différentes de `sansParade` dans ≥ 4 graines (la parade agit).

**S1-25 Sceller et Moisson font ce qu'ils disent**
- Mesure : scènes (Citerne scellée sans perte ; mordue, perd tout ; ouverte seule à 30 pouls ; verrou de 10 pouls ;
  Moisson qui revient au cran choisi au tic dit ; une seule Moisson par ronde) ; aperçu de la Moisson contre le stock
  réel, graines 1 à 10.
- Seuil : n sur n ; aperçu à 15 % près ; matière exacte (S1-13).

**S1-26 Carmin livré (J3-64, forme S1)**
- Mesure : `nice -n 19 node tools/verif-carmin.mjs --variante complet --graines 1-10`, Scripté de T3.
- Seuil : au moins 9 victoires sur 10 au seuil retenu par la règle de choix (§ 4.5, 4 ; décision 145 e).

**S1-27 La Citerne reste nécessaire (J3-71, forme S1)**
- Mesure : `tools/verif-carmin.mjs --variante sansCiterne,cueillirSansCiterne --graines 1-20`, chaque variante avec la
  meilleure Moisson que le Scripté sait jouer.
- Seuil : chacune perd dans ≥ 18 graines sur 20, et 1,1 × son meilleur stock reste sous le seuil de stock ; stock moyen à
  la fin publié.

**S1-28 Le gradient tient (J3-70, forme S1)**
- Mesure : `tools/verif-carmin.mjs --variante complet,naif,aleatoire,inerte --graines 11-30`.
- Seuil : le complet gagne ≥ 18 graines sur 20 ; inerte ≤ aléatoire ≤ naïf ≤ complet à une graine près ; l'inerte ne gagne
  aucune graine ; l'aléatoire perd ≥ 14.

**S1-29 Carmin se gagne et se lit à l'écran**
- Mesure : `nice -n 19 node tools/arene-ecran.mjs --lieu carmin --graines 1-10` (politique à l'écran) ; captures du banc
  à 1 400 × 966 et en portrait, regardées.
- Seuil : ≥ 7 victoires sur 10 ; le panneau Objectif dit la ronde (n sur 4), le temps de l'examen et la marge de chaque
  colonie ; « Stock tenu » n'apparaît jamais avant l'examen tenu ; le sort de Carmin et le raid sont au panneau Menace au
  moins 6 s avant leur effet.

**Lot S1-4, « l'Œil du Noir » (T4, `j4`)**

**S1-30 L'Œil existe et se tourne**
- Mesure : `tests/j4-oeil.test.mjs` (J4-35 a à e), plus [Tourner] et l'éligibilité.
- Seuil : n sur n ; le fait 24 publié quand le cône seul révèle un gisement.

**S1-31 Le noir se gagne**
- Mesure : `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante complet,sansOeil --graines 1-10` ; politique
  à l'écran du Noir (sonde de L11-5) ; sonde de N1 (contre-l11-5-b.md § 3).
- Seuil : complet **gagne** ≥ 9 sur 10 (6 gisements révélés, les deux calcites tenues et reliées par des arêtes à D ≥
  `dCalibre`, 60 tics), avec la sonde du calibre publiée (§ 4.6, 2 bis) ; `sansOeil` ne révèle aucune calcite et perd
  10 sur 10 ; politique à l'écran gagne ≥ 7 sur 10 ; la Menace d'Azur ne s'éteint jamais Azur vivante (0 sur 10
  graines). Si `dCalibre` change, c'est par décision (proposition 23 bis), et la valeur est écrite au registre.

**Lot S1-5, « fenêtres et économie » (T5)**

**S1-32 Une pièce de T5 n'entre que mesurée**
- Mesure : pour chaque pièce ouverte, la mesure de sa ligne du § 2.19 sur `essais/s1-<piece>`, puis, adoptée, ses essais
  et sa contre-épreuve.
- Seuil : la porte d'adoption de sa ligne ; et, pour toute pièce adoptée, aucun levier dominant (joué à l'aveugle contre
  le témoin, il ne gagne pas à toutes les graines du lieu) et S1-13.

**Lot S1-6, « campagne » (T6)**

**S1-33 Densité de décision**
- Mesure : un joueur neuf joue la campagne d'Éveil à Carmin, gestes seuls ; définitions de l'audit (§ 0 : une décision
  est un geste qui change l'état de la partie ; un temps mort, un intervalle de plus de 30 s de jeu entre deux décisions).
- Seuil : ≥ 3 décisions par minute sur la campagne ; ≤ 40 % du temps en intervalles de plus de 30 s (aujourd'hui 1,0 et
  85 %).

**S1-34 Plusieurs points, plusieurs ordres, des organes**
- Mesure : même joueur, à Carmin ; trame relevée par le banc.
- Seuil : au moins 3 épingles servies en même temps pendant au moins 60 s ; au moins 3 ordres distincts employés (parmi
  Prendre, Explorer, Tenir, Route, d'abord) ; au moins 2 actions d'organe (Sceller, Tenir sur un site, vœu, Moisson) ; il
  nomme l'effet de chacun dans son verbatim.

**S1-35 Les trois victoires, comprises**
- Mesure : un joueur neuf (un autre que celui de S1-14) joue deux parties de Premier contact, de Carmin et du Noir.
- Seuil : au moins une victoire sur deux dans chaque lieu ; pour chaque partie, il dit ce qui l'a fait gagner ou perdre,
  et sa phrase s'accorde avec la carte de fin.

**S1-36 La campagne va au bout**
- Mesure : `tools/arene-ecran.mjs` en campagne (Éveil → Carmin, graine 1, politique à l'écran), et le banc de la page
  (graines 1 et 2) ; `tools/verifier-ecran.mjs`.
- Seuil : la campagne s'enchaîne sans erreur jusqu'à la carte « à suivre » après Carmin ; chaque carte de fin dit sa
  cause ; aucun chevauchement.

**S1-37 Contraste et couleur**
- Mesure : mesure de luminance sur captures (méthode de l'audit § 5) pour chaque texte neuf ; essai d'écran qui vérifie
  qu'un état neuf (servie, en attente, s'use, scellée, tenue, d'abord) porte une forme ou un mot.
- Seuil : ≥ 4,5:1 pour tout texte neuf ; n sur n états avec forme ou mot.

**S1-38 Les critères des jalons tiennent, ou leur remplaçant**
- Mesure : le registre du § 6.2 rejoué sur la tête de `j3` (et de `j4`) : chaque critère cassé par S1 mesuré dans sa forme
  nouvelle ; `npm test` ; la CI de la poussée lue par gh api.
- Seuil : chaque ligne du § 6.2 verte ou son remplaçant vert ; aucun échec de `npm test` hors de la dette datée (J3-112).

**S1-39 Relecteur neuf**
- Mesure : un relecteur qui n'a écrit aucun commit de S1 juge la campagne sur captures (1 400 × 966, 823 × 707,
  portrait), comme le second relecteur d'U1.
- Seuil : il dit « tenu » ; sinon, la publication attend (décision 150).

**S1-40 Coût du tic, daté**
- Mesure : J1-13 (budget du tic) et J3-82 rejoués sur la plus grande maille (Le dédale, 124 × 124) avec 6 épingles
  servies, dès que la mesure de coût est permise (147), sur machine calme.
- Seuil : celui de J1-13 ; tant que la mesure n'est pas permise, la ligne est inscrite à la dette datée, avec sa date.

## 5. Risques et dette

| Risque | Où | Parade |
|---|---|---|
| Les empreintes des journaux gelés du J1 et du J2 bougent (le service relatif change l'attrait même pour une épingle seule : la coupure à la portée se déplace) | § 2.1 | règle commutée par `service` ; scènes et journaux du J1 et du J2 en « max » ; S1-12 ; essais refondus citant leur forme |
| Lieux trop faciles : Éveil − 20 % de temps à politique égale (E3), et la chronique d'Éveil (victoire à 3:30) s'éloigne (le Scripté gagnerait vers 2:02) | Éveil | 2 jetons gardés ; J2-40 rejoué ; s'il casse, la règle du plan s'applique : « s'il vient du corps, on change le corps, jamais la promesse » ; le directeur choisit entre une donnée d'Éveil (un flocon plus loin) et une chronique redite (§ 6.2) |
| Premier contact trop facile sous le siège (naïf 10 sur 10, rejoué par la contre-épreuve) | Premier contact | riposte d'Azur mesurée dès T1 sous la voie a (S1-15), levier × 3 ; sinon le client le voit trivial dans la tranche montrée : à lui dire (proposition 24, c) |
| L'usure retire des épingles que le Scripté attend (en géodésique, sur le Scripté d'aujourd'hui : 22 sur 94 à La lampe, 7 sur 63 à Éveil, 4 sur 173 au Détour) | La lampe, Éveil | sonde `usure-s1` publiée avant et après la règle ; Scripté adapté par étape écrite (S1-12) ; si un lieu casse, `usure` absente de ce lieu, au directeur |
| Le second coup dans une zone tenue : immunité (raid toujours paré) ou un coup acheté (Tenir ne pare rien du raid) | Carmin | les deux règles mesurées (S1-24), la retenue sauve ≥ 50 % des raids sans les sauver tous ; sinon au directeur |
| Le noir : le calibre D ≥ 100 hors de portée (D 7,6 à 25,9 mesurés) | Le noir | sonde du calibre (§ 4.6, 2 bis), leviers de la proposition 23 bis, arrêt avant toute donnée |
| La coupe perd sa nécessité à Premier contact | Premier contact | proposition 12 ; S1-15 |
| Premier contact : une graine perdue sur 10 sous le service relatif (graine 3, temps écoulé, E7 de A) | Premier contact | Scripté adapté (S1-12) ; la sonde de merci de V1 rejouée sous la règle avant d'ouvrir `service` au lieu |
| Trop de verbes pour un joueur neuf | tous | un ordre neuf par lieu, avec sa bulle ; l'anneau ne montre que les ordres ouverts ; l'ordre par défaut couvre le cas courant ; S1-14 et S1-34 le jugent |
| Tenir devient la réponse unique (pont, gisement, site) | Premier contact, Carmin | S1-19 et S1-20 ; un jeton pris par Tenir est un jeton de moins pour pousser |
| Carmin ne passe pas : la meilleure combinaison mesurée gagne 4 sur 10 (`sc0m7020`) ; les graines 4, 5 et 6 s'effondrent quelle que soit la variante (0,1 à 22,1 P) | Carmin | règle de choix du § 4.5 ; sondes d'abord ; si S1-26 manque, le lot s'arrête et les mesures vont au directeur, Carmin n'est pas livré et la campagne s'arrête après La lampe (144 d) |
| Sceller domine (scellée tôt et oubliée) | Carmin | 30 pouls et 10 de verrou ; mordue, perd tout sous le raid joué ; S1-27 |
| Le raid joué est brutal (jusqu'à 32,8 P perdus) | Carmin | la Menace datée et le pont cerclé ; la parade par Tenir ; S1-24 exige ≥ 50 % de raids sauvés au complet |
| La sonde de rythme compte des fenêtres qu'un joueur ne voit pas (elle surestime : C, § 12) | tous | S1-33 (joueur neuf) en plus de S1-23 |
| S1-23 (30 s) manque après T2 | tous | Éclosions mesurées (T5) ; sinon, au directeur, avec les mesures |
| L'Œil : aucun site mûr avant 2:00 au Noir ; la portée 125 ne suffit pas | Le noir | proposition 23 (sonde de maturité, puis voies dans l'ordre) |
| La tranche montrée déçoit : pas d'organe dans la campagne de l'acte I | T1 | le message au client le dit (proposition 24) ; Tenir y donne le second ordre ; les organes arrivent en T3 et T4 |
| `j4` gelée pendant S1 | Le noir | T4 n'ouvre qu'à la décision du directeur ; aucune ligne n'est écrite dans `j4` avant |
| Conflits de fusion `j3` → `j4` (hud.js, trame-format.js, controle.js) | T4 | numéros réservés au § 0.4 ; n2 de contre-l11-5-b.md (ordre des lignes de Menace) tranché à la fusion |
| Coût du tic du service relatif (6 passes de distance au plus, aux seuls changements d'épingle, § 2.1) | Le dédale, Le noir | S1-40, daté ; champs bornés à 2 × portée, borne fixe (A13) |
| Le banc de la page diffère de l'arène (V1, écart 1 : la graine 4 gagne au banc, perd à l'arène) | tous les critères d'écran | les seuils d'écran se lisent à l'arène ; le banc sert aux captures et au joueur neuf |

**Dette nommée à l'entrée de S1** (chacune avec son lot ou sa date) : V1 point e (joueur neuf de Premier contact,
autre agent) ; J3-35, J3-36, J3-16, J3-75, J3-82 rejugés après T3 (145 g) ; le Glouton (R10) ; la nécessité de la
Poussée (batterie D13) ; Jardin et Enclos (E4c) ; lot-l11-3.md § 9 points 3, 4, 8 et 9 (au directeur, hors S1) ; m5,
m6, m8 de L11-5 (au directeur) ; la batterie J3-78 (fourche) reste au lot L8 ; le Troc ouvert au Dédale sans rivale
(ressenti.md § 6, point 5 : à ouvrir au premier lieu qui a une rivale d'Humeur ≥ 0, donnée de `notions.json`, au
directeur après S1) ; la Retenue à Piller par défaut (ressenti.md § 6, point 6 : mesurée en T3, § 4.5, 1, non
tranchée par S1).

## 6. Ce que S1 change aux lieux livrés et aux critères des jalons

### 6.1 Les lieux

| Lieu | État | Ce que S1 change | Données touchées |
|---|---|---|---|
| Éveil | livré (J1, J2) | service relatif, d'abord, prise, usure ; textes | `service`, `usure`, `ordres`, `tresorMinJoueur` (et dans chaque lieu de S1) ; jetons 2 inchangés |
| Le détour | livré (J2) | 3 jetons ; scalpel « possible » puis daté à son annonce (écran seul) ; frise | `jetonsJoueur` 3, `ordres`, `tresorMinJoueur` |
| Premier contact | livré (J2, V1) | siège sans brèche, riposte ; 3 jetons ; + Tenir (notion neuve ici) | `siege`, `riposte`, `jetonsJoueur` 3 ; phrase de nécessité de la coupe |
| La lampe | livrée (J2) | + Route ; 3 jetons ; objectif en deux étapes cochées | `jetonsJoueur` 3, `ordres` |
| Le dédale | livré (J3) | 4 jetons ; Route et Tenir ; faim du premier cœur datée ; textes de fin et de refus | `jetonsJoueur` 4, `ordres` ; J3-68, J3-73, J3-74 rejoués |
| Carmin | non livré | raid joué ; Sceller ; Moisson ; Tenir le pont ; écran de l'examen ; seuil des colonies si proposition 18 | `ordres`, notions `sceller` et `moisson` ; `objectif.colonies` si 18 |
| Le noir (`j4`) | non livré | Œil, [Tourner], carte Œil sur tout site mûr ; 4 jetons ; N1 | `vocationsOffertes`, `jetonsJoueur` ; `departSimule.tics` si 23 |

### 6.2 Les critères cassés, et leur remplaçant

| Critère | Ce qui casse | Remplaçant |
|---|---|---|
| J1-17 Gestes (table état × geste) | le glisser gauche dans le vide ne bouge plus la vue à la souris ; Tab passe aux épingles, « lentille » à V, « lent » à B | J1-17 refondu (forme d'avant citée) ; S1-04 et S1-18 |
| J1-01, J1-02, J1-03 | rien attendu (Éveil garde 2 jetons ; J1-03 se joue sur la scène `appel`, sans donnée `service`) | rejoués à S1-12 |
| J2-10 (a) et l'essai du siège de la décision 86 a (traiter.test.mjs) | en `sansBreche`, le siège compte sans brèche coupée | l'essai est refondu en deux cas (« breche » : comme avant ; « sansBreche » : merci en 6 pas, Azur assiégée), forme d'avant citée ; S1-11 |
| J2-38 (Scripté de l'acte I, graines 1 à 10) | Premier contact : 9 sur 10 sous le service relatif (E7 de A, graine 3) | même seuil, Scripté adapté (S1-12) ; s'il manque, au directeur |
| J2-40 (chroniques à 30 % près) | les instants bougent (Éveil − 20 %) | rejoué ; s'il casse, la règle du plan (donnée de lieu, pas la promesse) ou une chronique redite par décision |
| J2-41, ligne « Premier contact, Trancher et Morsure » | sous le siège sans brèche, la coupe n'est plus nécessaire pour gagner | ligne neuve (proposition 12) : le Scripté sans coupe, graines 1 à 20 : merci au moins 5 % plus tard ou défaite, ≥ 16 sur 20 (S1-15 ; 151 e) |
| J3-60 (données et table des notions) | notions et données neuves | la table relue avec `priorite`, `tenir`, `route`, `sceller`, `moisson` et les données du § 0.4 |
| J3-64 Carmin livré | Scripté, règles et peut-être seuil neufs | S1-26 |
| J3-70 Vérification et gradient | idem | S1-28 |
| J3-71 Nécessité (ligne Carmin) | la Moisson tardive contourne la Citerne (`m7020sc` 3 sur 10) | S1-27 : `sansCiterne` et `cueillirSansCiterne` avec la meilleure Moisson du Scripté |
| J3-35 Raid et parade (publié, R10) | le raid joue désormais | lu par S1-24 sur 10 graines ; batterie R10 inchangée |
| J3-68 Le dédale livré | 4 jetons, service relatif, Route | rejoué à S1-12 (seuil inchangé) ; J3-73 et J3-74 rejoués à T2 |
| J3-78 Densité (aucune fenêtre de plus de 90 s) | la cible devient 30 s dans les lieux de S1 | S1-23 et S1-33 dans ces lieux ; la fourche de J3-78 reste au lot L8 |
| Essais de taille de trame (78·N + 17 448) | champs 48 à 50 ; colonnes de 38 et 41 | refondus, formes d'avant citées |
| J4-35, J4-47, J4-55, J4-59 (volet 1) | l'Œil, [Tourner], l'éligibilité au Noir | S1-30 et S1-31 ; J4-55 jugé après la sonde de maturité (proposition 23) |
| Essai (15) de tests/j4-ecran-noir.test.mjs | N1 : la Menace s'éteignait sur la ligne vide | refondu (extinction sur la mort ou la dévoration seules), forme d'avant citée |
| Décision 90 (a) du J2 et son essai de controle (toucher son corps sur un gisement donne l'Appel « gisement ») | proposition 19 : sur une **colonie** couverte (acte II), le toucher ouvre la feuille gisement ; sur un gisement de l'acte I, rien ne change | l'essai refondu en deux cas (gisement : Appel, comme avant ; colonie : feuille, aucun Appel), forme d'avant citée ; S1-02 |
| J3-93 (1 000 touchers bruités, dont « gisements à colonie ») | la cible voulue d'un toucher sur une colonie couverte devient sa feuille gisement | la cible du générateur (`tests/aides/touchers-j2.mjs`) refondue pour ces touchers, forme d'avant citée ; même seuil (95 %) |
| Poussée : `POUSSEE.tresorMin` (1 S) et les journaux gelés | rien pour les rivales (raid de Carmin, Azur) ni sans donnée : `tresorMinJoueur` ne vaut que pour le joueur et là où elle est posée | essai du raid à trésor entre 1 et 5 S (même empreinte) ; les journaux gelés du J1 et du J2 se rejouent sous les données de leur temps, comme pour `service` ; une Poussée du joueur entre 1 et 5 S dans un journal rejoué sous les données S1 est comptée et nommée au rapport |
| Lecteurs de `delie` (trame.js, écran) | rien : `delie` est inchangé, la cause passe par l'événement neuf `rupture` | — |
| Objectifs qui lisent `TENU_MIN` (regle.js) | rien : le min(8 ; n) ne vaut que pour l'atteinte d'une épingle | — |

### 6.3 Ce qui ne change pas

- Le corps qui pousse seul, l'Appel en jetons sans recharge, le fantôme, la peau, la grammaire d'U1, les voies de V1
  (champ 47), les cartes de fin de V1 (`fins.js`).
- Les objectifs des lieux, sauf, sur décision, le seuil des colonies de Carmin (proposition 18).
- Les fins datées, les taux de l'Appel (2 et 0,3), la portée (60), le plafond de 6 jetons, `MERCI.pas` 6.
- Aucune difficulté par multiplicateur : chaque levier est une règle ou une donnée nommée (§ 8 du cahier du J3).

## Annexe A. Choix de ce cahier

- **A1, base A** : § 0.2, raisons 1 à 4.
- **A2, fusion de Tenir** : Renforcer (A, mesuré E5), Poste (B, plancher non mesuré), garde (C, tenue × 1,5 non mesurée)
  et Tenir (A, sur gisement) deviennent un seul ordre dont l'effet dépend de la cible. Raison : trois propositions
  indépendantes demandent « tiens ce pont » ; un verbe de moins pour le joueur ; seule la forme mesurée (E5) est gardée
  pour le corps, plus l'entaille de coupe.js étendue à Z (un coup acheté, § 2.7). La tenue × 1,5 et le plancher de biomasse ne sont pas
  retenus faute de mesure ; ils peuvent revenir par T5.
- **A3, bonus « d'abord »** : B = 3 notes, ou fenêtre + 1 si la fenêtre le dépasse. Raison : fenêtre mesurée 1,26 à 2,16
  (E4 de A).
- **A4, rayon et facteur de Tenir** : 6 et 4. Raison : E5 de A.
- **A5, réglage de la riposte** : × 2, puis × 3 au-dessus de 8 sur 10, × 1,5 sous 5 sur 10. Raison : bande du novice de
  l'acte I (50 à 80 %).
- **A6, durée et verrou du scellé** : 30 et 10 pouls, repris de B, non mesurés. Raison : le prototype scellait sans fin,
  ce qui est une borne haute ; S1-25 et S1-27 jugent.
- **A7, champ 50** : un champ neuf plutôt que trois colonnes du champ 9. Raison : les essais du J1 lisent le champ 9.
- **A8, usure** : la caduque de A (cellules tenues) et l'usure de C (distance) fondues en « ni la distance géodésique
  dmin_p ne bat son record, ni les cellules tenues ne battent le leur ». Raison : la distance seule use une épingle
  Prendre déjà au contact qui gagne des cellules ; les cellules seules usent un Explorer qui avance ; la distance à vol
  d'oiseau use un corps qui contourne un mur (contre-épreuve : 51 sur 86 au Dédale) ; le record ne se remet pas à zéro
  quand le front oscille.
- **A13, borne du champ d'épingle** : 2 × portée, fixe. Raison : la borne « portée plus dmin_p à la pose » laisse
  l'attrait tomber à 0 sans refus quand le corps recule ; la pose n'accepte rien au-delà de la portée.
- **A14, cible de la riposte** : tout gisement non vide où le joueur a une cellule, lu à chaque décision. Raison : aucun
  état ne garde « le gisement perdu », et un état neuf de plus se sauve, se restaure et s'essaie pour un gain nul.
- **A15, Z euclidien** : (x − x₀)² + (y − y₀)² ≤ 36, murs ignorés. Raison : c'est la forme mesurée par E5.
- **A9, touches** : C pour la visée au clavier (et non A, qui est la touche Q physique en AZERTY), G pour la frise (E
  restait aux ordres dans A et à la frise dans C), V pour la lentille, B pour « lent ». Raison : mêmes signes en AZERTY et
  en QWERTY, aucune touche prise aujourd'hui (`gestes.js` l. 52 à 71).
- **A10, vue** : bouton du milieu, flèches et WASD/ZQSD, pas de défilement par les bords (A le proposait) ni de glisser
  droit (C le proposait). Raison : le glisser droit trace une coupe (controle.js l. 30 à 32) ; les bords font glisser la
  vue sans le vouloir quand on vise une épingle au bord.
- **A11, la frise sous le panneau Objectif** et non en haut de l'écran (C) : grammaire U1, le haut est au bandeau.
- **A12, cible des temps morts à 30 s** : demandée par la décision 149 (« temps morts sous 30 s ») ; plus serrée que le
  plan (90 s) et que C (45 s) ; d'où la borne haute « jamais plus de 45 s » et la tolérance d'une graine sur 10.

## Annexe B. Sources et commandes

### B.1 Pièces lues

- Cahier du J3 (`jalon3/SPEC.md`) : § 0.31 à § 0.33 (décisions 144 à 150), § 1, § 2.1, J3-64 à J3-79, § 8.
- Cahier du J2 : décision 86, J2-10, J2-38, J2-40, J2-41 ; cahier du J1 : J1-01 à J1-03, J1-17.
- Cahier du J4 : § 0.2 (d), § 0.5 à § 0.7, § 3.12.1 et § 3.12.2.
- plan-v2.md : « Huit verbes », « Les Appels et les jetons », « Les organes », « La difficulté », « Les contrôles », « Ce
  que l'écran dit », « Risques et parades ».
- sprint-s1 : audit.md, ressenti.md, proposition-a.md, proposition-b.md, proposition-c.md.
- `j3` (lu par `git show`, sans copie de travail ni écriture) : lot-v1.md (copie de travail de plasmode-j3),
  lot-l3-5.md, lot-l3-6.md, relecture-carmin.md, src/logique/intention.js, traiter.js, commandes.js,
  trame-format.js, lieux/carmin.json, lieux/notions.json, src/interface/gestes.js, controle.js, docs/v2/modele.md § 2.
- `j4` à d79a6a7 (lu par `git show`) : lot-l11-3.md § 9, lot-l11-5.md, contre-l11-5-b.md, src/logique/commandes.js,
  trame-format.js.

### B.2 Mesures citées et leurs commandes (toutes sous charge, dans des copies jetables)

| Mesure | Valeur | Commande (pièce) |
|---|---|---|
| E1 file cachée (Éveil, 1 à 10) | B : premier pas 169, atteinte 929 ; relatif 29 et 814 ; d'abord B 519, A 774 | `PROTO_SERVICE=base\|relatif [PROTO_POIDS=2] node proto/file-appels.mjs eveil 1 10 300 68,52 72,30` (proposition-a.md § 9) |
| E2 et E3 jetons et prise | 1 530 / 1 500 / 1 500 ; relatif + prise 1 225, 3 jetons 1 085 | `PROTO_JETONS=J PROTO_APPELS=J PROTO_SERVICE=… [PROTO_TENU=1] node proto/eveil-jetons.mjs 1 10` (A § 9) |
| E4 fenêtre de service | 1,26 à 2,16 | `node proto/fenetre.mjs eveil detour contact` (A § 9) |
| E5 Tenir (Renforcer) au Détour | minimum médian 20, 44, 84 pour F = 1, 4, 10 | `PROTO_F=1\|4\|10 node proto/detour-renfort.mjs 1 10` (A § 9) |
| E6 Route au Dédale | 178,8 cellules ; 4 679 contre 4 689 tics | `node proto/dedale-geo.mjs` ; `PROTO_MODE=route\|scripte node proto/dedale-route.mjs 1 10` (A § 9) |
| E7 non-régression | Contact 10 puis 9 ; Lampe, Détour, Dédale 10 et 10 ; Carmin 0 et 0 sur 5 | `bash proto/lot-e7.sh` puis `node proto/resume-e7.mjs` (A § 9) |
| Rythme | tableau de C § 1.2 | `for l in eveil detour contact lampe dedale carmin; do nice -n 19 node proto-c/rythme.mjs $l 1-3; done` (C § 11) |
| Merci de base | écran 9 sur 10, naïf 0 sur 10 | `nice -n 19 node tools/sondes/merci-contact-v1.mjs --graines 1-10 --json` (lot-v1.md § 1.2 ; C § 11) |
| Siège sans brèche | naïf 10 sur 10 (médiane 2 741), écran 9 sur 10, inerte 0 sur 5 | `PROTO_MERCI=siege … --joueurs naif,ecran` ; `node proto-c/inerte-contact.mjs 1-5` (C § 11) |
| Raid joué | desRonde 3 : 5 graines, 7 raids ; desRonde 2 : 8 graines, 16 raids | `PROTO_RAID=force [PROTO_DESRONDE=2] nice -n 19 node tools/verif-carmin.mjs --variante complet,sansParade --graines 1-10 …` (C § 11) |
| Géométrie de l'Œil | 119, 135, 52 | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --dessin` dans une copie de `j4` (C § 11) |
| Carmin, Sceller et Moisson | tableau de B § 4.1 (17 variantes) | `proto-b/lancer.sh <relevé> <variante> 1-10 PROTO_<variable>=<valeur>` (B § 11) |
| Seuil des colonies à 65 P | `sansCiterne` 0 sur 10 ; complet scellé 3 sur 10 (relecture) | `python3 -I proto-b/seuils.py` (B § 11) |
| Trésor qui dort ; Nourrir à l'aveugle | 60,4, 64,2, 58,7 % ; 1 535 contre 1 530, 3 240 contre 3 180 | `nice -n 19 node proto-b/sonde-tresor.mjs <lieu> 1-5` ; `… proto-b/sonde-nourrir.mjs <lieu> 1-10 <mise>` (B § 11) |
| Gestes et retour | 28 gestes ; 4 sans retour sous 1 s ; 5 sans effet voulu à 10 s | `mesure()` de ressenti-outils/d.py (ressenti.md § 1) |
| Usure à vol d'oiseau contre géodésique (Scripté, 1 à 10) | Dédale 51 / 0 sur 86 ; Lampe 27 / 22 sur 94 ; Éveil 14 / 7 sur 63 ; Détour 5 / 4 sur 173 | `nice -n 19 node proto/usure-cheb.mjs <lieu> 1 10` (contre-cahier.md D1 ; Dédale graine 1 rejouée à la reprise) |
| Scalpel du Détour (Scripté, 1 à 5) | annonces et prélèvements par graine | `nice -n 19 node proto/scalpel2.mjs` (contre-cahier.md D2, `scalpel-detour.txt`) |
| Densité et temps morts | 54 décisions en 53:53 ; 85 % | notes et journaux de l'audit (audit.md § 1, § 9) |

## Reprise après contre-épreuve

Contre-épreuve : `contre-cahier.md` (renvoyé : aucun bloquant, cinq majeurs, quinze mineurs). Chaque défaut est corrigé
dans le corps du cahier ; aucune règle neuve n'est tranchée ici : ce qui en demande une va au directeur (§ 0.3). Code
relu dans des copies jetables de `j3` à 0912212 et de `j4` à d79a6a7 ; rien n'est versé. Bornes : moins de 1 500
lignes, 40 critères (S1-01 à S1-40, aucun ajouté), le contenu neuf porté par des critères existants.

| Défaut | Correction | Où |
|---|---|---|
| D1 usure à vol d'oiseau | le progrès se lit sur dmin_p géodésique (record depuis la pose) ou sur les cellules tenues (record) ; état déclaré `meilleureDist`, `meilleuresTenues`, `sansProgres` ; usure valable seulement avec `service` « relatif » ; essai d'une scène à mur, sonde de la contre-épreuve versée et rejouée ; seuil au Dédale dans S1-10 | § 0.3 (5), § 0.4, § 2.4, § 4.3, S1-10, A8, § 5 |
| D2 scalpel mal diagnostiqué | le bogue est à l'écran : sans Pont ni Tronc, la logique n'annonce ni ne prélève, par règle écrite ; proposition 13 bis, voie (a) proposée (date à l'annonce seulement, « possible » avant), voie (b) au directeur ; essai récrit sur les graines où l'annonce existe et sur celles où elle manque | § 0.3 (13 bis), § 2.11, § 3.3 (3), § 4.3, S1-21 |
| D3 Poussée à vide | raison `'trésor vide'` (17) gardée, code 33 rendu ; seuil en donnée `tresorMinJoueur`, joueur seul ; raid de Carmin et Azur à 1 S ; essai du raid entre 1 et 5 S ; ligne au § 6.2 (rivales, journaux) | § 0.3 (21), § 0.4, § 2.15, § 4.3, § 6.1, § 6.2 |
| D4 calibre du Noir | victoire écrite en entier ; proposition 23 bis (sonde du calibre, puis Tenir, Poussée, puis au directeur) ; sonde `calibre-noir.mjs` au rang de la maturité ; points 5 et 6 de lot-l11-3.md § 9 repris ; S1-31 récrit en « gagne » | § 0.3 (23 bis), § 1, § 2.18, § 4.6 (2 bis, 5 bis), S1-31, § 5 |
| D5 première tranche | proposition 24 récrite : voie (a) proposée (Tenir sur le corps et sur un gisement, riposte mesurée et adoptée si le naïf entre dans 5 à 8 sur 10, dans T1), (b) et (c) au directeur ; le message au client dit que les organes viennent en T3 et T4 ; S1-15 et S1-16 b avancés ; taille de T1 réestimée | § 0.2, § 0.3 (8, 11, 24), § 3.2, § 4.2, § 4.3, § 4.4, § 5 |
| m1 TENU_MIN | min(8 ; n) déclaré règle neuve ; `tenuesEpingles` en état déclaré ; essai de restauration au tic ≡ 5 | § 0.3 (4), § 2.3, § 4.3 |
| m2 `delie` | `delie` inchangé ; événement neuf `rupture` publié à `enterrer` (cellule, cause) | § 0.3 (22), § 0.4, § 2.16, § 3.3 (6), § 6.2 |
| m3 Blindage, second coup, disque | Blindage retiré ; Z euclidien (forme d'E5) ; second coup : deux règles mesurées par S1-24, la retenue sauve au moins la moitié des raids sans les sauver tous ; essai à deux coupes dans Z | § 0.3 (8), § 2.7, § 4.4, S1-16, S1-24, A15 |
| m4 noms de raisons | les chaînes du code partout ; 33 `'jalon hors de portée'`, 34 `'ordre invalide'` | règles de lecture, § 0.4, § 2.2, § 2.6 à § 2.8, § 2.13 à § 2.15, § 2.18 |
| m5 ordre des refus de `fermer` | notion d'après l'organe du site (`sceller` ou `sphincter`), puis organisme, invalide, verrou ; essai à Carmin | § 2.13 |
| m6 riposte sans état | cible lue à chaque décision : gisement non vide où le joueur a une cellule ; U > 0 seulement | § 0.3 (11), § 2.10, A14 |
| m7 champ d_p | borne fixe 2 × portée ; au-delà, l'épingle s'use ; essai du corps qui recule | § 2.1, A13 |
| m8 lignes dérivées | textes cités par constante ; règle de lecture | règles de lecture, § 3.4, § 2.12 |
| m9 règle de choix de Carmin | la 18 seulement si S1-26 tient et S1-27 manque ; sinon le seuil de stock, puis l'arrêt | § 4.5 (4) |
| m10 joueur inerte | ajouté à `merci-contact-v1.mjs`, essai d'abord | § 0.4, S1-11 |
| m11 `sansRaid` | variante ajoutée à `verif-carmin.mjs`, lue par S1-24 | § 0.4, § 4.5 (2), S1-24 |
| m12 S1-23 remplissable | seuls les jalons qui ouvrent un geste comptent | S1-23 |
| m13 graines 4 à 6 de Carmin | porte de T3 : sans stock au-dessus de 90 P, arrêt avant tout code | § 4.5 (1) |
| m14 écarts 9 et 10, point 6 | critère d'écran dans S1-02 (glyphe, flèche, feuille au premier toucher, marques sur la carte de fin) ; la Retenue à Piller mesurée en T3, au directeur | S1-02, § 4.5 (1), § 5 |
| m15 casses non nommées | décision 90 (a) du J2, J3-93, la Poussée et les journaux, les lecteurs de `delie`, `TENU_MIN` des objectifs | § 6.2 |

**Ce qui n'est pas changé, et pourquoi.** La base A, les mesures E1 et du siège (rejouées au bit près par la
contre-épreuve) et la règle d'arrêt de Carmin restent. La note de la contre-épreuve sur le décrément du compte de merci
dans le prototype de C est reprise : le lot S1-1 code la règle écrite du § 2.9 (compte remis à 0 sur un pas sans
pression), jamais ce décrément. Les mesures neuves citées ici (usure en géodésique et à vol d'oiseau, scalpel du
Détour) sont celles de la contre-épreuve (`contre-epreuve/usure-*.jsonl`, `scalpel-detour.txt`) ; la reprise en a
rejoué une ligne, sous charge (charge 4,75 sur une minute) : `nice -n 19 node proto/usure-cheb.mjs dedale 1 1` dans une
copie de `j3` à 0912212 donne 8 épingles, 5 usées à vol d'oiseau, 0 en géodésique, comme la contre-épreuve ; les
relevés des graines 2 à 10 du Dédale font 78, 46 et 0, d'où 86, 51 et 0. La riposte, le second coup dans Z et le calibre du Noir restent non mesurés : leurs lots les mesurent avant
toute adoption.

## Corrections du directeur

Décision 151 (a) à (i) du cahier du J3 (§ 0.34), portées au premier commit de la tâche S1-1a (151 j). La forme d'avant de
chaque passage est citée ; le reste du cahier est inchangé. La décision 153 (§ 0.35 : les restes du lot V1) s'ajoute au
§ 4.3 sans en changer le texte.

| Point | Où | Forme d'avant | Forme corrigée |
|---|---|---|---|
| adoption | en-tête, « En bref » | « Rien de ce cahier n'est tranché : … aucun lot d'implémentation ne part avant sa décision (149 d). Une contre-épreuve suit ce cahier (149 c). » | le cahier est adopté, ses 24 propositions telles qu'écrites, avec 151 (a) à (i) |
| (a) N1 | § 0.3 (8) | « Sous la voie (a) de la proposition 24, la forme mesurée (corps, veines seules ; gisement) entre en T1, l'entaille, la colonie et le site en T2. » | Tenir s'ouvre à Premier contact ; rien n'est promis au Détour |
| (a) | § 0.3 (24) | « (S1-15, avancé en T1) ; (b) » | voie (a) adoptée, Tenir à Premier contact |
| (a) | § 0.4, notions | « `tenir` (Le détour) » | `tenir` (Premier contact) |
| (a) | § 1, Le détour | « + **Tenir** (T1 sous la voie a) » ; « Tenir le bras que le scalpel vise dès son annonce, ou contourner la roche par deux Prendre » | Prendre, Explorer, d'abord ; contourner la roche par deux Prendre servis ensemble |
| (a) | § 1, Premier contact | « Tenir sur le gisement pris à Azur » (ordres ouverts) | + Tenir, notion neuve, sur le corps et sur le gisement pris |
| (a) | § 4.3, 3 bis et « Montrer au client » | « notion `tenir` au Détour ; … Essais : Détour, conductance du bras tenu (S1-16 b) » ; « un bras tenu au Détour » | notion à Premier contact, le naïf avec et sans Tenir ; un gisement tenu à Premier contact |
| (a) | S1-16 (b) | « Détour, Scripté avec Tenir sur le bras visé contre le même Scripté sans, graines 1 à 10, minimum de conductance du bras sur les minutes 5 à 10 » ; « minimum médian ≥ 2 fois celui sans Tenir (E5 : 44 contre 20) et 10 victoires sur 10 » | Premier contact, le naïf avec et sans Tenir sous la riposte, pertes publiées |
| (a) | S1-20, § 5, § 6.1 | « Tenir (Le détour, Carmin) » ; « Le détour, Carmin » ; « + Tenir ; 3 jetons » (Le détour) ; « Tenir sur le gisement pris » (Premier contact) | Premier contact au lieu du Détour |
| (b) n7 | S1-11, S1-15, § 2.10 | « Mesure : `… merci-contact-v1.mjs …` » (S1-11) ; « sous la riposte retenue (§ 2.10) » (S1-15) ; § 2.10 finissait à « × 1,5 (Choix A5). » | S1-11 sans la riposte, S1-15 avec ; adoptée de 5 à 8 sur 10, sinon au directeur |
| (c) n2 | § 2.1 | « types 1, 2, 6 (sur un gisement ou une colonie non encore couverts) » | l'attrait est gardé après la tenue, comme au § 2.7 |
| (d) n1 | § 5 | « Coût du tic du service relatif (6 passes de distance par seconde) … bornées à la portée plus dmin_p » | aux seuls changements d'épingle, borne fixe 2 × portée |
| (e) n3 | S1-15, § 6.2 (J2-41) | « sans coupe, merci au moins 5 % plus tard ou défaite, ≥ 16 sur 20 (S1-15) » | par le Scripté sans coupe, graines 1 à 20, commande nommée au rapport |
| (f) n4 | § 2.13 | « la notion d'après l'organe du site (…), `'organisme inconnu'`, `'organisme mort'`, `'invalide'` (…), `'verrou'` » | organisme inconnu, site inconnu, notion fermée, puis le reste |
| (g) n5 | § 2.15 | « Si elle ne le publie pas aujourd'hui, l'essai le montre et le lot l'ajoute ; ce n'est pas une règle neuve, le verrou de 5 pouls existe. » | la logique le publie déjà : l'écart et l'essai sont à l'écran |
| (h) n6 | S1-10 | « au Dédale, aucune épingle usée que le Scripté fasse progresser par le chemin (aujourd'hui 0 sur 86 en géodésique, 51 en Chebyshev) » | au plus k sur 86, k publié avant et après la règle |
| (i) | § 0.3 (13 bis), (21), (23 bis) | « **(a), proposée** » ; « (5 S proposé ; absente : 1, la règle d'avant) » ; « (iii) au directeur, mesures à l'appui : » | adoptées ; 12, 18 (sous sa condition), 23 et 23 bis (dans leur ordre) le sont telles quelles |
