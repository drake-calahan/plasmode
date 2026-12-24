# Tâche S1-2a1 du sprint S1 : la Route et le champ ordre (logique)

Lot S1-2, « des ordres, plus seulement des points » (T2a, décision 158 du cahier du J3, § 0.40). Cahier du sprint : `docs/v2/s1/SPEC.md`
§ 2.6 (le champ `ordre`, la donnée `ordres`), § 2.8 (la Route), S1-17 et S1-20. Base : `j3` = ec8f694. Essais d'abord, vus échouer, puis
code. Toutes les mesures sont prises **sous charge** (4 cœurs partagés, `nice -n 19`). **Pas d'écran ici** : personne ne peut encore
tracer une Route à la souris.

**En bref.** Lot renvoyé par la contre-épreuve (`contre-s1-2a1.md`), puis corrigé : § 8. Les lignes changées depuis le disent.

| Point | Verdict | Valeur |
|---|---|---|
| La Route (158 c, § 2.8) | **fait** | une commande, 2 à 4 jalons, un jeton ; un seul jalon attire, dans le couloir du chemin montré |
| Le champ `ordre` et la donnée `ordres` (§ 2.6) | **fait** | prendre, explorer, tenir, route ; cinq lieux disent leurs ordres |
| Les lieux | **fait** | Le détour (notion neuve, la troisième : plafond J2-50 atteint), puis Premier contact, La lampe, Le dédale |
| L'aperçu pour l'écran | **fait** | `apercuRoute(vue, jalons)`, la trame seule ; d'accord avec la commande 900 Routes au sort sur 900 |
| S1-17, retard de la Route au Dédale | **tenu** | 4 555 contre 4 670 (médianes) : 2,5 % plus tôt, pour 5 % plus tard permis |
| S1-17, au plus 4 commandes d'Appel | **tenu après correction** (§ 8, D1) | 2 aux dix graines, aucun refus ; avant : 3 ou 4 à neuf graines, 13 à la graine 8 (§ 3.1) |
| S1-17, refus nommés avec leur rang | **tenu** | 855 refusées, 855 nommées avec leur rang, dont 259 hors de portée |
| S1-20, Route, sur le score du lieu | **manqué aux trois lieux** | Détour : écart 0 %, la victoire y est datée par la donnée ; La lampe : écart 11,6 % et 10,6 %, mais sans Route est le meilleur dans 85 % et 80 % des graines ; Dédale : 0,5 % (§ 3.2) |
| Relivraison des lieux de l'acte I (62 d) | **tenu** | J2-38 : 10 sur 10 à l'Éveil, au Détour, à Premier contact et à La lampe |
| S1-13, aucune allocation | **tenu** | une Route et ses passages, tics 600 à 1 600 du Détour |
| Suite complète (CI) | **aucun échec neuf** | 3 083 sur 3 090 à 330b2be ; les sept échecs sont ceux de la base ec8f694 : la dette nommée (6) et la campagne 4, née de la décision 157 g (§ 5), réparée depuis (§ 8, D3) |

## 1. Fait

**La commande** (commandes.js, intention.js, route.js). `{ type: 'appeler', ordre: 'route', jalons: [[x, y], …] }` pose une épingle de type 4
qui garde son origine, ses jalons et le rang du jalon courant. Elle prend un numéro et un jeton jusqu'à sa fin.

- *Un seul jalon attire, aucun autre bord ne part* (154 l, 158 c). Le chemin de l'origine au jalon courant est calculé. Seules les
  cellules à 6 au plus de ce chemin reçoivent un attrait, celui d'un Appel. Un essai pose un second bras plus près du jalon 2 que ne
  l'est le jalon 1 : il ne bouge pas ; un Appel au même endroit le ferait partir.
- *Passage.* Au relevé d'une fois par seconde, un jalon occupé passe au suivant au même tic, sans événement ; les compteurs de l'usure
  repartent. Des jalons déjà occupés se sautent.
- *Fin.* Le dernier jalon finit en Prendre sur un gisement révélé, en Explorer sinon. [Lever] lève toute la Route, à tout jalon.
- *Refus.* 33 (jalon hors de portée) et 34 (mur, hors de la maille, liste mal formée, ordre fermé dans le lieu), avec le rang du
  premier jalon refusé. Rien ne change alors dans la partie.

**Le champ `ordre`** (§ 2.6). « prendre » exige un gisement révélé ; « explorer » finit à la première cellule, même sur un flocon ;
`remplacer` porte les mêmes ordres, sauf « route ». La donnée `ordres` d'un lieu se vérifie au chargement, d'accord avec ses notions.

**Les lieux.** Le détour ouvre la Route : troisième notion neuve, le plafond J2-50 (3) est atteint. Une notion ouverte reste ouverte
aux lieux suivants (la règle de J2-50) : **Premier contact l'ouvre donc aussi**, comme notion déjà connue et non comme aide, et La
lampe de même. Le dédale l'ouvre. L'Éveil et Carmin non (158 b ; Carmin attend T3).

**La trame.** Champ 50 : `jalonCourant`, `nbJalons`, les jalons ; `seuil`, `tenues`, `sansProgres` et `reste` parlent du jalon courant.
Refus 33 : le rang en a3. Documentés dans `docs/v2/trame.md` et `docs/v2/modele.md` (§ 3.10, § 4, § 5).

**Relivraison** (décision 62 d). La notion et la donnée `ordres` changent les données des quatre lieux de l'acte I : J2-38 y est rejoué,
Scripté, graines 1 à 10, et inscrit à `docs/v2/j3/livraisons-acte1.json` (commit des données : d45439b). Dix sur dix partout ; à l'Éveil, au Détour et à
La lampe, mêmes tics et mêmes empreintes que les relevés 155 ; à Premier contact, mêmes tics et mêmes empreintes qu'à ec8f694.
Commandes : `node tools/sondes/j238-eveil.mjs 1 10` ; `node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10`.
Oubliée d'abord, c'est l'essai J3-110 de `verif-j3` qui l'a réclamée.

**L'aperçu** (`src/interface/route.js`, `apercuRoute(vue, jalons)`). Fonction pure de la dernière trame : le chemin entier, étape par
étape ; chaque jalon refusé avec son code et sa cause (« mur », « maille », « portee », « nombre ») ; le refus que la commande
publierait. Après un jalon refusé il juge les suivants depuis le dernier accepté, pour tout dire en une fois.

**État.** L'origine, les jalons et le rang sont à l'état déclaré : instantané, sauvegarde, journal, jumelle, au bit près. Un journal sans
les champs neufs se rejoue comme avant (§ 3.5).

**Non fait.** Aucun geste, aucun dessin, aucun texte : S1-2c. S1-18 (vitesse des gestes) n'est donc pas mesurable. La part Tenir de S1-20
n'était pas demandée. Le coût n'a pas pu être mesuré sur une machine calme (§ 3.4).

## 2. Fichiers

| Rôle | Fichiers |
|---|---|
| Logique | `src/logique/route.js` (neuf : chemin, couloir, jugement), `intention.js`, `tenue.js`, `commandes.js`, `monde.js`, `trame.js`, `trame-format.js` |
| Lieux | `eveil`, `detour`, `contact`, `lampe`, `dedale`, `notions` (.json), `charger.js` |
| Interface, jeu | `src/interface/route.js` (neuf : l'aperçu), `automates/ecran.js` (NOTION_DE_COMMANDE), `automates/politique-dedale.js` (option `route`), `src/jeu/partie.js` |
| Outils | `tools/sondes/route-s1.mjs`, `mutations-s2a1.mjs` et `campagne-s1.mjs` (neufs), `tools/verif-dedale.mjs` (variante `route`), `tools/automates/scriptes.mjs` (option `changer`), `arene-j2.mjs`, `arene-acte2.mjs`, `moteurs/lieux-s1.js` ; motifs remis à jour : mutations-i3b, -s1a, -s1b, -l24 |
| Essais | `tests/route-s1.test.mjs` (neuf), `ordre`, `alloc-s1`, `sondes-s1`, `verif-dedale` ; refondus avec leur forme d'avant citée : `arene-acte2`, `commandes`, `donnees-lieux`, `lieux-acte2`, `tenir-s1`, `trame-format`, `trame-j2` |
| Relevés | `docs/v2/s1/releves/s2a1-*.jsonl` |

## 3. Mesures

Toutes **sous charge** ; les tics et les scores n'en dépendent pas, les durées si.

| Critère | Seuil | Valeur | Verdict | Commande |
|---|---|---|---|---|
| S1-17, retard | ≤ 5 % (médianes) | anneau extérieur complet : route **4 555**, complet 4 670 (− 2,5 %) | tenu | `node tools/verif-dedale.mjs --variante route --graines 1-10 --sortie f` (et `complet`), puis `node tools/verif-dedale.mjs --route <f route> <f complet>` |
| S1-17, commandes d'Appel | ≤ 4 | **2** aux dix graines (complet : 8) ; avant D1 : 3, 3, 4, 4, 3, 3, 4, **13**, 3, 4 (complet : 8 à 10) | tenu depuis D1 (§ 8) | la même |
| S1-17, refus nommés | n sur n | **855 sur 855** (300 Routes au sort par lieu ; 259 hors de portée, 596 dans un mur) | tenu | `node tools/sondes/route-s1.mjs --refus 100 --lieu detour\|lampe\|dedale --graines 1-3` |
| S1-20, Le détour | écart > 5 % ; aucune option meilleure dans > 70 % | écart **0 %** ; part 70 % (est) et 75 % (ouest), sans Route | **manqué** | `node tools/sondes/route-s1.mjs --fourche --lieu <lieu> --graines 1-20 --sortie f`, puis `--agreger f` |
| S1-20, La lampe, Route directe | les mêmes | 11,6 % ; part **85 %** (sans Route) | **manqué** | la même |
| S1-20, La lampe, autour du disque | les mêmes | 10,6 % ; part **80 %** (sans Route) | **manqué** | la même |
| S1-20, Le dédale | les mêmes | **0,5 %** ; part 50 % | **manqué** | la même |
| S1-13, allocation | 0 octet | 0, Route et passages compris | tenu | `node --test tests/alloc-s1.test.mjs` |
| J2-38, Premier contact | aucune perte (S1-12) | **10 sur 10** | tenu | `node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-10` |
| J3-68, Le dédale | 10 sur 10 | **10 sur 10** sans Route et avec | tenu | les relevés de S1-17 |

### 3.1 S1-17, la graine 8 (avant D1 ; corrigé, § 8)

Treize commandes, deux Appels acceptés (la Route, puis G3, comme partout). Les onze autres sont le même Appel vers G3 (90, 49), refusé
« déjà là » (35) une fois par pouls : le Scripté d'aujourd'hui repose un Appel refusé, et le fait aussi sans Route (0 à 2 par partie). Ce
n'est pas la Route. Rien n'a été recalé. Proposition au § 7.

### 3.2 S1-20

| Lieu | Option | Score moyen | Meilleure (graines) | Victoires | Flocon du but tenu (médiane) |
|---|---|---|---|---|---|
| Le détour | sans | 1,0016 | 13 | 20 | 1 965 |
| | par l'est | 1,0016 | 3 | 20 | 1 655 |
| | par l'ouest | 1,0016 | 4 | 20 | 1 680 |
| La lampe | sans | 1,3782 | 13 | 20 | 4 390 |
| | directe (« est ») | 1,2180 | 3 | **12** | 3 280 |
| | autour du disque (« tour ») | 1,2318 | 4 | **13** | 4 355 |
| Le dédale | sans | 1,2127 | 10 | 20 | 3 995 |
| | route | 1,2067 | 10 | 20 | 3 895 |

- **Le détour : le score ne peut pas voir la Route.** Le lieu se gagne au tic 6 290 dans les 60 parties : la date est dans sa donnée. À
  score égal, seule la biomasse départage. Ce que la Route change est le tic où le flocon du but est tenu : 310 et 285 tics plus tôt
  (médianes), meilleure option dans 9 graines par l'est, 9 par l'ouest, 1 sans Route, une à égalité.
- **Le dédale : la Route y vaut le Scripté, sans plus.** Le score bouge de 3,75 % par graine en moyenne, dans les deux sens, et cela
  s'annule. Elle demande moins de gestes : 4 Appels au lieu de 10 (médianes).
- **La lampe : trois options réunies tiendraient le critère (part 65 %), et ce serait faux.** Le critère compare « l'ordre contre son
  absence » : deux à deux, l'absence gagne dans 85 % et 80 % des graines. L'option « tour » a été ajoutée après lecture de la première,
  parce que le § 1 du cahier décrit « une Route autour du disque annoncé » ; elle fait à peine mieux. (`--agreger` rendait bien ce faux
  « tient » ; il compare deux à deux depuis D2, § 8.)
- **Pourquoi la Route perd à La lampe.** Suivi sur deux parties. Directe, graine 2 : le bras tient le flocon vers le tic 3 100, avant la
  lampe (annoncée au tic 1 799, effet au tic 3 599) ; il brûle, et le reste posé sur le flocon se délie. Autour, graine 1 : le
  flocon, tenu au tic 3 030, ne l'est plus au tic 3 600. Ensuite le Scripté répète des Appels qui s'usent, et la partie finit
  perdue au tic 7 199. Sans Route, il attend la lampe et prend le flocon vers le tic 4 390. C'est un défaut du Scripté devant une
  Route, ou une leçon du lieu ; ce relevé ne tranche pas.
- *Au Détour, par l'ouest*, trois Routes sur vingt (graines 4, 5 et 18) sont devenues des Appels : la parade du scalpel les remplace.

### 3.3 Le rayon du couloir

Un corps à deux bras, une Route qui part du premier et finit près du second. Graines 1 à 5, 3 000 tics au plus.
`node tools/sondes/route-s1.mjs --couloir 3,6,10,sans --lieu detour|dedale --graines 1-5`

| Rayon | Détour : nées à plus de 12 cellules du chemin | Détour : fin (médiane) | Dédale : nées loin | Dédale : Routes finies |
|---|---|---|---|---|
| 3 | 2,0 à 3,4 % | 1 700 | 2,1 à 4,4 % | 3 sur 5 |
| **6** | 1,9 à 3,4 % | 1 690 | 1,6 à 6,2 % | 4 sur 5 |
| 10 | 1,9 à 3,4 % | 1 740 | 2,6 à 6,8 % | 5 sur 5 |
| sans | **12,8 à 22,6 %** | 1 890 | 0 % | 4 sur 5 |

Au Détour le couloir fait ce que la décision demande. Les cellules encore nées loin ont un attrait nul (suivies, graine 1) : elles
poussent sur un flocon déjà touché au Détour, et par la Curiosité au Dédale. Au Dédale la scène ne départage pas les rayons : les murs
tiennent lieu de couloir. 6 est un Choix ; 10 finit une Route de plus au Dédale.

### 3.4 Coût, sous charge

`node tools/sondes/route-s1.mjs --cout 200 --lieu detour|dedale`, graine 1, en ms (médiane ; 95e centile), charge de la machine vers 8
pour 4 cœurs. Corps petits : 75 et 62 cellules.

| Lieu | Aperçu de 3 jalons | Jugement par la commande | Champ d'un jalon | Champ d'un Appel, au même endroit |
|---|---|---|---|---|
| Le détour | 4,3 ; 8,6 | 1,7 ; 3,2 | 1,9 ; 3,6 | 2,4 ; 4,7 |
| Le dédale | 4,8 ; 7,0 | 0,7 ; 1,2 | 0,8 ; 1,6 | 0,9 ; 1,0 |

Un premier passage, sous une charge double, donnait près du double (aperçu 7,9 ; 16,2 au Détour). Ces chiffres majorent.

### 3.5 Sans Route, rien ne change

Premier contact, Scripté, graines 1 à 10, à ec8f694 et ici : mêmes tics de victoire, mêmes empreintes finales, 10 sur 10. Le détour et La
lampe, graines 1 à 10 : les tics de victoire du relevé 155. Le dédale : 5 330 à 6 090, comme avant.

## 4. Essais et mutations

Vus en échec, commis seuls, avant leur code :

| Essai | Commit | Vu | Code |
|---|---|---|---|
| Route, ordre, lieux, trame, aperçu | 3f2f05c | 0 essai sur 22 passe contre ec8f694 ; 8 refontes « not ok » | 089e8e0 |
| S1-13, une Route et ses passages | 699e8da | not ok | 089e8e0 |
| Variante `route` du Dédale, sondes | 4e22457 | 6 sur 6 « not ok » | d45439b |
| `--cout` | f3c0ce2 | not ok | 1cbd76a |
| Option « tour » | 6e5c105 | « l'option existe », attendu true, lu false | 17e19ec |
| Sonde `campagne-s1.mjs` | 7973422 | « Cannot find module » | le commit suivant |

**Deux commits de code retouchent des essais**, contre la règle « un essai refondu est commis seul » (m2 de la contre-épreuve). Les messages et
les essais le disent ; ce rapport l'avait omis :
- **d45439b** : `sondes-s1`, le dernier jalon de la Route de l'est, attendu en (57, 72), l'est à 6 cellules au plus (la cible de l'Appel
  remplacé est le centre d'une tache floue) ; `lieux-acte2`, `route` à la fin de la liste des notions du Dédale et non à sa place dans la
  table ; `verif-dedale`, une aide de l'essai (`null + g` valait `g`).
- **1cbd76a** : `sondes-s1`, la scène de `--cout` attendue à plus de 100 cellules l'est à 50 au moins ; elle en compte 75.

**Mutations** : `node tools/sondes/mutations-s2a1.mjs <copie>`, 42 mutations. Au premier passage **six survivaient** : R6 et R7 (le chemin
coupe un coin, ou choisit l'autre voisine), R10 (deux Routes vers le même point partagent un couloir), P10 et A4 (un morceau délié vaut
le corps, pour la commande et pour l'aperçu), U3 (le seuil d'un jalon de passage). Trois essais neufs et un complété les prennent
(ee35b65, f2e6cf6) : **42 sur 42**. Ces essais-là sont nés verts ; leur échec est celui de la mutation. Les six mutations d'autres lots dont j'ai changé le motif sont rejouées et prises : i3b T1, s1a D3 et U2, s1b O1 et O2, l24 A2. `--verifier` passe sur tous les outils de mutations.

## 5. La vraie page et la suite complète

**Page**, Le détour, graine 1, 1 400 × 966, sur une copie où une ligne de banc soumet la commande (aucun geste n'existe). Une Route de
trois jalons : l'épingle se pose sur le premier, passe au deuxième entre les tics 630 et 830 ; un jalon trop loin est refusé, la
partie ne bouge pas ; [Lever] rend « jeton libre dans 1 pouls ». Console : aucune erreur, aucun avertissement. Deux défauts d'écran
pour S1-2c : la Route se montre comme un Appel à son jalon courant, et le refus 34 s'écrit « Tenir vise ton corps ou ton flocon ».

**Suite complète**, lue aux journaux de la CI :

| Commit | Run | Essais | Échecs |
|---|---|---|---|
| ec8f694 (base) | 51498701618 | 3 055 | 7 |
| 3aa0fec | 51525308571 | 3 090 | 8 : les 7 de la base et J3-110, qui réclamait la relivraison (§ 1) |
| 330b2be | 51526606688 | 3 090 | 7 : ceux de la base |

(Le septième échec est réparé depuis : § 8, D3.) Six des sept sont la dette nommée. Le septième n'y est pas : **la campagne 4 perd Premier contact** (`contact-campagnes-72`, « décision 72 du
J3 »). Rejoué seul, il échoue de même à ec8f694 et ici : `finDatee` au tic 5 999. Rejoué aux sept commits qui touchent `src` entre c7a4ddb et
ec8f694, il passe jusqu'à 3c50c71 et tombe à **3df8015** (décision 157 g : la Lame juge tout son trait, et non ses deux bouts). Le Scripté
gagnait au tic 5 760 (à 3c50c71) ; il gagnerait ici au tic 6 060, soit 60 tics après la fin, portée à 7 200 pour le voir :
`node tools/sondes/campagne-s1.mjs --graine 4 --jusqua contact --fin 7200`. **Je ne l'ai pas corrigé** : il ne vient pas de la Route, et
la correction touche le Scripté de Premier contact, donc ses mesures (§ 7, point 9).

## 6. Écarts au cahier

1. Le rang d'un refus 33 est en a3 de la trame, non en a2 (§ 2.8) : a2 porte déjà la raison. 34 garde l'organisme en a3 ; son rang est
   dans l'événement et dans l'aperçu.
2. `remplacer` ne pose pas de Route (34), et une Route remplacée devient un Appel, alors que le § 2.6 dit « Remplacer garde l'ordre ».
   Il perd aussi « explorer » (m3 de la contre-épreuve) : une épingle posée « explorer » sur un flocon révélé (type 2), remplacée sans champ
   `ordre` par la cellule voisine, devient Prendre (type 1). Voir § 8.
3. La portée se mesure en pas nominaux, sans le bruit de longueur que l'attrait d'un Appel subit : l'écran doit pouvoir la refaire.
4. La nature du dernier jalon se lit à chaque relevé, non à la pose : un flocon révélé en chemin se prend.
5. Quand plus aucune cellule du corps n'est dans le couloir, la Route s'use sous « relatif » ; au Dédale, qui n'a pas d'usure, elle
   reste jusqu'à [Lever].
6. La liste d'une commande est coupée à 8 points avant d'être jugée ; au-delà de 4 elle est refusée 34, rang 0.
7. Dans la seconde qui suit une rupture, l'aperçu voit le morceau délié avant la logique.

## 7. Au directeur

1. **S1-20, métrique du Détour**, et 2. **la Route à La lampe** : ces deux points sont récrits au § 8.3. La part de 45 % qui les fondait
   réunissait trois options ; deux à deux elle est de 90 % et 85 %.
3. **S1-17, 4 Appels.** Fait : le Scripté ne repose plus un Appel que la logique refuse « déjà là » (§ 8, D1).
4. **Le rayon 6** (§ 3.3). Garder 6, ou 10 si finir au Dédale compte plus.
5. **Premier contact a la Route** par le cumul de J2-50, sans mesure de Route là. La retirer demanderait une exception à J2-50.
6. **Le dédale** : 158 b dit « tous » les ordres. Tenir et « d'abord » n'y sont pas ouverts ici, la tâche ne parlant que de la Route.
7. **La phrase de nécessité** de la Route au Détour (`notions.json`) est de moi : à relire.
8. **Remplacer une Route** (écart 2) : un Appel, ou garder la Route et déplacer son jalon courant ?
9. **La campagne 4** : réparée par la reprise de la décision 157 g, amenée sur `j3` (§ 8, D3). Aucune recherche de plus n'est due.

**Pour S1-2c** : ne recalculer l'aperçu que si le pointeur change de cellule (§ 3.4) ; un texte pour 33 ; le texte de 34 selon l'ordre.

## 8. Corrections après contre-épreuve

`docs/v2/s1/contre-s1-2a1.md` : trois défauts majeurs, cinq mineurs. Chaque reproduction a été rejouée d'abord ; les huit sont réelles. Mesures
**sous charge**.

### 8.1 Ce qui est corrigé

| Défaut | Correction | Essai, vu en échec → code | Preuve |
|---|---|---|---|
| **D1** S1-17, 13 commandes d'Appel à la graine 8 | le Scripté du Dédale n'Appelle plus G3 quand son centre est déjà au corps du cœur | cfddf9d3 → aef06f39 | S1-17 **tenu** : 2 commandes aux dix graines, 0 refus, retard − 2,5 % ; J3-68 10 sur 10 sans Route et avec |
| **D2** `--agreger` rend « tient » à La lampe | chaque Route est jugée seule contre son absence | 58e7999d → 3efbbd61 | les trois lieux rendent `tient: false`, code 1 ; S1-20 reste **manqué**, au directeur (§ 8.3) |
| **D3** la campagne 4 perd Premier contact | la reprise de 157 g est sur `j3` | 02a948ff → 32c9dd50 ; cff8c177 | campagne 4 gagnée au tic 5 760 ; J2-38 10 sur 10 |
| **m4** six gardes sans essai | cinq essais | 95ee63e6, nés verts | douze mutations neuves, toutes prises (58109b1e) |
| **m5** ligne S1-2a1 du registre | dernier commit 396eec3 ; une ligne pour ces corrections | sans code | `verif-j3 --taches` ne relève plus aucun commit de S1-2a1 ; il demande encore la seconde contre-épreuve |
| **m1**, **m2** | écrits au rapport : § 8.2 et § 4 | sans code | |
| **m3** Remplacer perd « explorer » | écart écrit (§ 6, 2), non corrigé : § 8.3 | sans code | |

**D1, la cause.** Le dédale n'a pas de donnée `service` : un Appel vers un flocon finit à la première cellule du corps sur sa cible. Le Scripté,
lui, attendait que le flocon soit « tenu » (8 cellules), et reposait donc à chaque pouls un Appel mort à sa naissance, refusé « déjà là » (35).
Il lit maintenant ce que la commande lira. Un Appel refusé ne changeait rien à la partie : aux vingt parties rejouées, tics, empreintes
finales et mesures sont ceux d'avant, seuls les comptes d'Appels et de refus bougent. Sans Route aussi, les refus tombent à zéro.
`node tools/verif-dedale.mjs --variante route --graines 1-10 --sortie f`, puis `complet`, puis `--route <f route> <f complet>`.
Relevés : `s2a1b-dedale-route.jsonl`, `s2a1b-dedale-complet.jsonl`.

**D3.** Quatre commits repris un à un, sans fusion (`verif-j3` les refuse sur `j3`) : 0e2e3a1, 498ae2a, ce98e50 et 895ec8c. Rejoué ensuite :
- J2-38 à Premier contact, graines 1 à 10 : **10 sur 10**, de 2 640 à 4 260. Les Lames changent, donc les tics aussi : médiane 3 180,
  contre 2 820 avant la reprise. Relevé `s2a1b-j2-38-contact.jsonl`, inscrit à `livraisons-acte1.json`.
- Le détour et La lampe, mêmes graines : mêmes tics et mêmes empreintes que leurs relevés d'avant ; ils ne sont pas à relivrer.
- Campagnes 1 à 10 du Scripté jusqu'à Premier contact : **9 sur 10**. La perdue est la 3 (le cœur dévoré, tic 2 542), celle que le cahier du J3
  annonce au § 0.39. `node tools/sondes/campagne-s1.mjs --graine <n> --jusqua contact` ; relevé `s2a1b-campagnes.jsonl`.

**m4.** Jalon à 60 cellules tout juste (K6) ; « aucun jeton » après le jalon refusé (K7) ; deux bras égaux, dans la commande et dans l'aperçu
(K8, K9) ; couloir sous le bruit 0,15 (K12) ; diagonale fermée par un autre ou par un mur (K18). Le code était juste : ces essais sont nés
verts, et leur échec est celui de la mutation. Douze mutations de plus à `mutations-s2a1.mjs`, 54 en tout : R12, R13, P11 à P14, A6 à A8 pour m4,
D1 pour le Scripté, D2 et D3 pour S1-20. Rejouées toutes dans une copie jetable : **54 sur 54 prises**.

### 8.2 S1-13, une chauffe (m1)

L'essai S1-13 de la Route **remet la Route à un jalon chaque seconde avant le tic 600**, pour que le code du passage soit déjà compilé quand la
mesure commence. Rejoué au Détour, graines 1 à 3, étape « intentions » : avec la chauffe, 0 octet aux trois ; sans elle, 0 octet à la graine 1, et
**360 octets une seule fois** aux graines 2 (tic 889) et 3 (tic 1 189), sur 4 passages chacune. C'est le coût d'une première exécution, non une fuite.

### 8.3 Au directeur

**S1-20, deux à deux.** `node tools/sondes/route-s1.mjs --agreger docs/v2/s1/releves/s2a1-fourche-<lieu>.jsonl`, 20 graines appariées. « Tic du
but » : la première seconde où le flocon du but est tenu. La part est celle de la meilleure des deux options ; le seuil est 70 %.

| Lieu, Route | Score : écart ; part | Tic du but : écart ; part | Biomasse finale, sans → avec | Victoires, sans → avec |
|---|---|---|---|---|
| Le détour, est | 0 % ; 70 % (sans) | 23,3 % ; **90 %** (Route) | 100,6 → 86,8 | 20 → 20 |
| Le détour, ouest | 0 % ; 75 % (sans) | 21,2 % ; **85 %** (Route) | 100,6 → 88,7 | 20 → 20 |
| La lampe, directe | 11,6 % ; 85 % (sans) | 20,2 % ; 85 % (Route) | 131,8 → 119,4 | 20 → 12 |
| La lampe, tour | 10,6 % ; 80 % (sans) | 10,5 % ; 55 % (Route) | 131,8 → 109,9 | 20 → 13 |
| Le dédale | 0,5 % ; 50 % | 1,9 % ; 55 % (Route) | 154,6 → 152,2 | 20 → 20 |

1. **Au Détour, changer de métrique ne suffit pas.** Le tic du but voit la Route (− 21 à − 23 %), mais elle y est la meilleure dans 85 à 90 %
   des graines : la seconde moitié du critère tombe. La proposition d'avant, reprise par la contre-épreuve, ne tient donc pas telle
   quelle. *Proposition* : au Détour, le lieu qui enseigne la Route, juger l'écart sur le tic du but, et la part entre les **deux** Routes (l'est
   plus tôt dans 10 graines, l'ouest dans 9, une à égalité) : le choix y est par où passer, non s'il faut passer. Son prix existe : 12 à
   14 % de biomasse finale en moins.
2. **À La lampe, le score ne peut pas récompenser une Route.** La donnée du lieu interdit de gagner avant le tic 4 320 : le score le plus
   haut possible est 1,400, et sans Route le Scripté en est à 1,378. Une Route parfaite gagnerait **1,6 % au plus**. Les 5 % ne peuvent venir
   que de défaites. Apprendre au Scripté à attendre la lampe avec une Route, la première proposition du lot, ne ferait donc pas tenir S1-20.
   *Proposition* : retirer La lampe de la part Route de S1-20 ; y garder l'ordre ouvert (158 b) si S1-2c montre le disque annoncé dans l'aperçu.
   Tenir le flocon avant l'effet de la lampe (tic 3 599) n'explique pas à lui seul les défaites : 5 sur 15 parmi les parties qui le font par la
   Route directe, 3 sur 5 parmi les autres.
3. **Au Dédale**, la Route vaut le Scripté au score et demande 2 Appels au lieu de 8. *Proposition* : l'y juger par S1-17, tenu.
4. **Lieu à plusieurs Routes mesurées** : `--agreger` demande que chacune tienne (Choix, sans effet sur les verdicts d'aujourd'hui).
5. **Remplacer et « explorer »** (m3). Garder l'ordre demande que l'épingle le retienne : un Appel par défaut sur le sol et un « explorer » ont le
   même type 2, et les distinguer après coup est impossible. *Proposition* : une clé de plus à l'état de l'épingle, écrite seulement quand le
   geste donne « explorer », donc sans effet sur les journaux d'avant ; et trancher en même temps le cas de la Route (§ 7, point 8), avant S1-2c.
   L'autre voie : écrire au § 2.6 que Remplacer sans ordre vaut un geste neuf, sauf pour Tenir.

### 8.4 La suite complète

Lue au journal de la CI, à c14f874 (tout le code de ces corrections) : run 51559395303, 3 101 essais, 3 095 passent, **6 échouent, les six de la
dette nommée**. La campagne 4 n'y est plus. `npm run verifier` : code 0. Le commit qui ajoute ce paragraphe ne touche que des documents.
