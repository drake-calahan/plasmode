# Sprint S1 : intention contre ressenti

Passe demandée par la décision 149 e (cahier du J3, § 0.33). Elle répond au constat du client du 21/12 à 21 h 35 : « les mécaniques du design vs le ressenti user sont en décalage ». Elle répond aussi à son message de 21 h 17 : poser deux objectifs puis attendre, vouloir plusieurs interactions sur l'Appel, ne pas comprendre la victoire contre Azur.

Pour chaque mécanique, on compare trois choses :
- ce que le design promet (plan de la v2, cahiers, docs/v2/modele.md) ;
- ce que le joueur reçoit à l'écran, mesuré geste par geste ;
- l'écart entre les deux, avec sa gravité et une correction concrète.

## 1. Méthode

- **Copie jouée.** Worktree détaché /tmp/ressenti-s1 sur j3 à 717f522, daté du 21/12 à 20:32. Le pilote Chromium sans tête (SwiftShader) tourne à 1400 × 966, avec la requête `mute&banc&campagne=1&lieu=X&graine=3&vitesse=0&profil=1&f=0&dpr=0.5`. Chaque lieu est ouvert seul par sa séance de banc (sessionStorage, comme tools/banc/seance-banc.mjs).
- **Gestes seulement.** Clic, glisser gauche, glisser droit, Tab, Échap, et clic sur les boutons au centre de leur boîte. Aucune commande n'est passée par JS. La page n'a été lue que pour mesurer : `__v2.observer()`, `__v2.controle()` et les textes `[data-role]`.
- **Mesure d'un geste** (`mesure()` dans …/scratchpad/ressenti-outils/d.py) :
  - on fait le geste, puis on avance le temps tic par tic (`__v2.avancer(0.1)`) ;
  - on relève le premier tic où change chaque texte du HUD (objectif, économie, menace, carnet, bulle, feuille, question, fantôme, refus, pioche, fin, émergences) ;
  - on relève de même le premier tic où changent les épingles, les jetons, le trésor, le corps et le contrôle ;
  - on relève aussi le premier tic où le corps se rapproche de la cible.
  - Tic 0 veut dire « dans l'image qui suit le geste, sans que le temps de jeu avance ». Un tic vaut 0,1 s de jeu à × 1.
  - Journal brut : …/scratchpad/ressenti-outils/gestes.jsonl, 28 gestes.
- **Déroulés sans geste** (`derouler()`) : on note chaque texte qui change, au tic près, pour dater ce qui arrive sans cause.
- **Captures.** 90 PNG dans captures-ressenti/. Chaque capture citée a été ouverte et regardée.
- **Parties jouées, toutes en graine 3 :**

| Lieu | Issue |
|---|---|
| Éveil | gagné à 2:51 |
| Le détour | perdu à 7:29 |
| Premier contact | gagné à 9:58 |
| Carmin | perdu à 12:00, « Stock trop bas » |
| La lampe | perdu à 12:00, « Fin datée » |

Le Dédale n'a pas été joué ; voir § 5.

Toutes les durées sont des durées de jeu. Les durées réelles ont été prises **sous charge** : 4 cœurs partagés avec la file du lot V1, et le pilote sous `nice -n 19`.

## 2. Mesures

| Mesure | Valeur | Source |
|---|---|---|
| Gestes mesurés | 28, sur 5 lieux | gestes.jsonl |
| Délai médian entre un geste et son premier retour visible | 0 tic : l'image qui suit le geste (le maximum parmi les gestes qui ont un retour est 1 tic, 0,1 s) | gestes.jsonl, minimum des champs DOM et de la trame visible (épingles, jetons, contrôle) |
| Gestes sans retour visible sous 1 s | **4 sur 28 (14 %)** : cran Franc (premier changement à 5,3 s), cran Fort sous verrou (rien), toucher une colonie comme le dit la bulle (rien), bouton nutriment « P − 1 » (hors écran) | gestes.jsonl |
| Gestes dont l'**effet voulu** ne se voit pas à 10 s | **5 sur 28 (18 %)** : 1re Morsure (Azur passe de 73 à 80 cellules), Coupe d'Azur (de 80 à 81, aucun trait), Poussée (fantôme sans ligne de Poussée, trésor de 0 à 1,5), Fort sous verrou, toucher la colonie (pose un Appel au lieu de la Retenue) | gestes.jsonl, observer().rivales |
| Appel : épingle et jeton à l'écran | 1 tic (0,1 s), 8 Appels sur 8 | gestes.jsonl |
| Appel : premier pas du corps vers la cible | médiane 2,8 s ; de 0,5 à 5,5 s (28, 7, 5, 51, 24, 55, 33 tics) | gestes.jsonl, champ dist |
| Éveil, 2e Appel posé pendant que le 1er court | aucune croissance vers lui pendant 18 s ; cible atteinte à +74 s | déroulé Éveil |
| Plus longue plage sans texte nouveau ni décision offerte | Éveil 1:12 → 2:51 (99 s) ; Premier contact tics 1731 → 3641 (191 s) ; Carmin tics 4454 → 7200 (275 s) | journaux de derouler() |
| Événements importants sans cause affichée | **9** (liste au § 2.1) | déroulés et captures |

### 2.1 Événements arrivés sans cause affichée

1. **Le détour, tic 2219 : « Délié ».** Aucune coupe n'a été faite ni montrée.
   - Ensuite, revenu 0 et « Cœur affamé » ; le corps fond en un fil (detour-10-2239 à -3289).
2. **Le détour, tic 1799 : la Menace saute de « Scalpel dans 3:01 » à « 6:00 ».**
   - Cause : l'annonce n'est pas dans la trame (`observateur.annonces = []`), donc marqueurMenace prend la date du second prélèvement.
   - Le prélèvement tombe à 6:00 (tic 3599) alors que le panneau affiche encore 3:31.
3. **Premier contact, tic 5980 : « Objectif tenu ».** Azur s'éteint sans avoir été à merci.
   - `rivales: []`, `mercis: []`, `issue.cause = "objectif"`.
   - La carte ne dit pas qu'Azur est morte, ni ce que cela coûte ou rapporte.
4. **Premier contact, 2e Morsure : le fantôme annonce « 32 meurent · 1 tombent ».** Il ne dit pas à qui sont ces cellules.
   - Dans les 10 s qui suivent, le joueur perd 13 cellules (de 183 à 170).
5. **Éveil : un flocon est touché (`touche: true`) mais pas « tenu ».** L'objectif reste à « 1 sur 3 » et rien n'en dit la raison.
6. **Carmin : le « Manque » grossit sans cause visible.**
   - Il passe de 86 à 89 P dans la première minute, puis de 42 à 95 P de 8:27 à la fin.
   - Pendant ce temps, le bandeau affiche « 0 P ».
   - La pourriture (10 % par pouls, plan l. 59) n'est montrée nulle part.
7. **Carmin, tic 3604 : la Menace passe de « raids dans 0:00 » à « Carmin peut lancer un raid ».** Elle n'est plus datée.
   - Carmin n'apparaît qu'au tic 3974 ; elle ne se voit pas avant.
8. **La lampe : trois messages sans cause.**
   - « Vigilance 8/6 » dès 0:00, c'est-à-dire plus que le maximum.
   - Tic 5172 : « Un autre cœur a pris le relais ».
   - À la fin : « Trésor 40 / 15 S » et « 1 corps délié · −4 S par pouls ».
9. **La lampe, fin : la carte titre « Fin datée ».** C'est un mot du code. Elle ne dit pas pourquoi la partie est perdue (lampe-04-fin).

## 3. Mécanique par mécanique

Gravité, en quatre niveaux :
- **B (bloquant)** : la décision est injouable ou fausse le résultat.
- **G (grave)** : le joueur perd le contrôle ou la compréhension.
- **M (moyen)** : le retour est faible ou tardif.
- **L (léger)**.

| Mécanique | Intention (citée) | Ce que le joueur perçoit (mesuré) | Écart | Grav. | Correction |
|---|---|---|---|---|---|
| **Appel et jetons** | « une épingle s'y plante, un jeton est pris, le bord le plus proche pousse vers elle, et le jeton revient quand une de tes cellules atteint la cible » ; taux 2 contre 0,3 (plan l. 36) | Épingle et jeton à 0,1 s (8 sur 8). Premier pas du corps : médiane 2,8 s. Au Détour, le corps pousse d'abord vers l'ouest. À Éveil, le 2e Appel ne reçoit rien pendant 18 s. Le jeton qui revient a sa ligne de carnet. Sans jeton, « Remplacer quelle épingle ? » s'ouvre au tic 0 (eveil-09). | L'acte est accusé, mais son effet tarde et rien ne dit quel Appel le corps sert. Le client veut « plusieurs interactions sur l'Appel » : il n'y en a qu'une, poser ; la feuille d'épingle n'offre que Lever, Remplacer et Poussée. | G | Tracer un trait du bord qui pousse jusqu'à chaque épingle servie, et un trait pointillé pour l'Appel en attente, avec « en file ». Proposer au directeur une priorité d'Appel (feuille : [Servir d'abord]), voir § 6. |
| **Poussée** | « pousser le trésor vers un Appel », jusqu'à 40 S et 1 jeton (plan l. 23) ; le fantôme « montre ce qui meurt, ce qui tombe au sol et l'addition du pouls suivant » (l. 327) | Fantôme « + 13 − 4 − 1 ± 0 = + 8 · 9 meurent · 0 tombent » : aucune ligne pour la Poussée elle-même. Confirmée avec un trésor vide : aucun effet visible ; le trésor passe de 0 à 1,5 (detour-07, detour-08). | Une Poussée à vide est permise et silencieuse. | G | Refuser la Poussée sous 5 S avec un refus nommé (« Trésor vide »). Dans le fantôme, écrire « Poussée : 40 S → épingle 3 ». Après confirmation, une onde sur le trajet pendant 1 pouls. |
| **Croissance seule du corps** | « Sans toi, le corps vit… La famine est progressive… Affamé trois pouls de suite, le cœur marche seul » (l. 40) | Au Détour, « Délié » au tic 2219 sans coupe montrée, puis « Cœur affamé » et le corps fond en un fil. À La lampe, « Un autre cœur a pris le relais » et « 1 corps délié · −4 S par pouls ». L'étiquette « Cœur affamé → flocon » est visible, mais rien ne dit depuis quand ni pourquoi. | Le corps vit, mais ses ruptures arrivent comme des punitions sans auteur. | G | À chaque Délié, marquer l'endroit de la rupture (croix et « rompu ici : capillaire trop fin » ou « scalpel »), et le carnet le dit au même tic. Le décompte « affamé 2/3 pouls » s'affiche sur le cœur avant la marche. |
| **Cran et Pouls** | « Réglage verrouillé 5 pouls » (l. 25) ; « Un réglage montre un aperçu chiffré, juste à 15 % près » (l. 327) | Le panneau s'ouvre au tic 0 avec ses aperçus chiffrés (detour-03). Cran Franc : au tic 0 le panneau marque encore « en cours » sur Calme ; le premier changement visible arrive à 5,3 s. Fort pendant le verrou : aucun refus, aucun message ; DOM et trame inchangés pendant 2 s (detour-05). | Le choix ne s'accuse pas, et le verrou est invisible. | G | Au clic, déplacer « en cours » au tic 0 avec « au prochain pouls ». Afficher le verrou sur le panneau (« verrouillé · 4 pouls »). Un clic sous verrou donne un refus nommé. |
| **Coupe et Lame** | Coupe étrangère : « 1 jeton 3 pouls, Humeur −3 », « L'aval délié gèle » (l. 26, l. 187) | Glisser droit en travers d'Azur : fantôme au tic 0, « + 15 − 14 − 5 − 2 = − 6 · 4 meurent · 0 tombent », sans trait de coupe dessiné (contact-07). Après confirmation : aucun trait, aucune cicatrice visible ; Azur passe de 80 à 81 cellules en 10 s (contact-08). Le terme « − 2 » n'a pas d'étiquette. | On ne voit ni où l'on coupe ni ce qui a été coupé. | G | Dessiner le trait pendant le geste et la cicatrice pendant 6 pouls. Dans le fantôme, écrire « isole N cellules d'Azur », « Humeur −3 », « jeton bloqué 3 pouls ». Étiqueter chaque terme de l'addition. |
| **Morsure** | « la feuille affiche "tombe dans N pouls" » (l. 183) | Fantôme au tic 0, « + 17 − 15 − 3 ± 0 = − 1 · 2 meurent · 0 tombent » (contact-04). Après confirmation, le jeton est pris à 0,1 s. Mais Azur grandit (de 73 à 80 cellules en 10 s), l'Humeur tombe à −10 sans être affichée, et le surplus passe à −5 S (contact-05). Aucune étiquette « tombe dans N » n'apparaît à l'écran, alors que la trame la porte (`tombe: 1` et `3`). 2e Morsure : « 32 meurent » sans dire à qui. | La force et la tenue, qui font tout le combat, sont invisibles ; l'Humeur aussi. | G | Afficher « tombe dans N » au-dessus des cellules de contact dont `tombe ≤ 3`. Chiffrer la pression (« ta force 12 contre sa tenue 9 »). Fantôme : « meurent : 2 à toi · 30 à Azur ». Montrer l'Humeur sur l'étiquette d'Azur. |
| **Merci et Traiter** | « ce cœur est "à merci" 3 pouls : le jeu s'arrête et propose Dévorer ou Épargner » (l. 191) ; condition : compte 6 pouls de suite (modele.md § 3.14) | Carnet de départ : « Mords-la jusqu'à son cœur : à ta merci, choisis Dévorer ou Épargner ». En 10 min, 2 Morsures et 1 Coupe : la merci n'arrive jamais (`mercis: []`). Azur s'éteint de 24 à 0 cellules et la partie finit « Objectif tenu » à 9:58, 2 s avant l'échéance (contact-13-fin). | Exactement la plainte du client : on ne sait ni comment gagner contre Azur ni ce qu'on a gagné. La décision promise par le carnet n'est jamais offerte. | B | Afficher la jauge de merci sur le cœur d'Azur (« merci 3/6 pouls »), remise à zéro de façon visible. Si Azur doit mourir sans merci, la carte de fin le dit (« Azur s'est éteinte : ni dévorée ni épargnée »). Règle à trancher, voir § 6. |
| **Gisements et trésor** | Trésor plafonné : « 120 S et 60 P à l'acte II » (l. 66) ; « 10 % pourrit par pouls » (l. 59) | À Carmin, le bandeau dit « 0 P » toute la partie, alors que l'objectif dit « Manque 42 P » et qu'une pastille est pleine. Le Manque grossit sans cause (§ 2.1, 6). À La lampe, « Trésor 40 / 15 S » dépasse le plafond affiché. | Deux stocks qui ne s'accordent pas, déjà relevé par docs/v2/j3/relecture-carmin.md et toujours là. | G | Une seule grandeur « P stockés » partout. Dans l'objectif : « P en colonies 58 + trésor 0 », et la pourriture du pouls en rouge (« − 6 P pourris »). Le plafond affiché inclut le Lobe gras, ou « 40 / 15 (+ Lobe) ». |
| **Organes et sites voués** | « Une structure suivie 30 s devient un site… Mûr, il offre les deux organes les mieux notés » (l. 120) | Bulle au tic 2284 : « Ce site mûr peut devenir une Citerne… Touche-le ». Aucun glyphe de site n'est repérable sur les captures (carmin-10-2884, -3634). L'appui long sur le corps ouvre la feuille de l'Artère, avec [Lever] [Rétracter] [Trancher] et sans [Vouer] (carmin-09). | Le site annoncé reste introuvable : la promesse « organes plus poussés » du client ne se voit pas. | G | Un glyphe de site permanent (anneau et pastille « mûr »), la bulle qui pointe dessus par une flèche, et une feuille de site qui s'ouvre au premier toucher. |
| **Retenue et Citerne** | « Sur une colonie, la Retenue choisit ta part : Cueillir… Récolter… ou Piller… c'est le cran de départ » (l. 62) ; une commande « tient en 4 touchers au plus » (l. 307) | Bulle au tic 752 : « Touche-la : [Récolter] la garde, [Piller] la vide ». Trois essais : (1) toucher la colonie ne donne rien au tic 0 ; chaque toucher suivant **pose un Appel** de type gisement (le compteur `appels` du contrôle monte : 4, 5, 6) et prend un jeton (épingle 5, jetons libres de 3 à 2) ; (2) toucher l'épingle ouvre la feuille d'épingle « flocon de classe moyenne » ; (3) l'appui long ouvre l'Artère. Le bouton nutriment « P − 1 » est **hors écran**, de x 1396 à 1444 sur 1400 (carmin-08). | La décision centrale de Carmin est injouable par les gestes à 1400 × 966. Le toucher décrit par la bulle coûte un jeton. | B | Le toucher sur une colonie couverte ouvre la feuille gisement, qui porte déjà [Appel] (décision 82 f). Placer la puce de nutriment dans le bandeau visible et tester que tout bouton reste dans la fenêtre. Arbitrer contre la décision 91 a, voir § 6. |
| **Troc** | « Toucher la rivale, [Troc], le nutriment donné… » (l. 315), à Mer de sel | Non rencontré. D'après src/logique/lieux/notions.json, la notion s'ouvre au Dédale, qui n'a pas de rivale. | Une mécanique ouverte sans partenaire possible. | M | Ouvrir le Troc au premier lieu qui a une rivale d'Humeur ≥ 0, ou le retirer de la liste des notions du Dédale. À trancher par le directeur. |
| **Menace et télégraphes** | Les rivales annoncent « un raid 18 s avant » (l. 216) ; « L'accéléré revient seul à × 1 quand une intervention est annoncée » (l. 331) | La lampe est bien faite : cercle rouge en tirets sur le grain, et « Lampe 0:55 » posé sur la carte (lampe-03-3042). Le scalpel du Détour se trompe de date (§ 2.1, 2). Après 6:00, la Menace de Carmin n'est plus datée (§ 2.1, 7). L'épingle de Carmin est bleue, couleur d'Azur (carmin-10-4384). | Un télégraphe qui ment est pire qu'aucun : le joueur prépare la mauvaise minute. | G | Mettre l'annonce du 1er scalpel dans la trame et tester le décompte continu jusqu'au prélèvement. Dater le raid de Carmin (« raid possible · prochain dans ≤ 0:18 »). Épingle Carmin en carmin. |
| **Lentilles** | « Cinq lentilles s'ouvrent une à une, chacune avant la question qui en a besoin » (l. 333) | Tab : effet au tic 0, avec sa légende (eveil-08). | Conforme. | L | Rien à corriger. |
| **Pioche et marques** | « marques, gagnées par des décisions et jamais par le temps » ; « pioche garantie de La lampe » (l. 165) ; « Le profil des marques… visible dès l'acte I » (l. 171) | Aucune pioche dans les 5 parties (`issue.pioche: false`). Aucune marque affichée nulle part, ni dans le HUD ni sur les cartes de fin. La lampe a été perdue, donc sa pioche garantie n'a pas été vue. | Le moteur de long terme est invisible au joueur qui perd ou qui gagne vite. | G | Une ligne « Marques : Prédation +1 (Morsure tenue) » au moment du gain, et le profil sur chaque carte de fin. À vérifier sur une victoire à La lampe (§ 5). |
| **Objectifs et cartes de fin** | « Une décision qui compte par minute et jamais 90 s sans décision ouverte » (l. 299) | Éveil gagné à 2:51 avec 5 gestes ; rien à faire de 1:12 à 2:51. Plages muettes de 191 s (Contact) et de 275 s (Carmin). Cartes : Éveil « Objectif tenu » (durée et pic, pas le pourquoi), Contact idem, La lampe « Fin datée ». Carmin dit bien pourquoi : « Moins de 100 P en stock à la fin de la ronde 4 ». | « On pose 2 objectifs et on attend » est mesuré tel quel. | G | Un événement ou une offre au plus tard toutes les 90 s (§ 6). Chaque carte dit sa cause en une phrase, comme celle de Carmin. Remplacer « Fin datée » par « Temps écoulé : le riche n'était pas tenu ». |
| **Fantôme (transversal)** | « montre ce qui meurt, ce qui tombe au sol et l'addition du pouls suivant » (l. 327) | Il apparaît toujours au tic 0 et met en pause. Les cellules qui meurent sont en rouge, celles qui tombent en orange (contact-10). Il ne dit pas à qui elles sont. Les termes de l'addition n'ont pas d'étiquette. Rien sur l'Humeur. | L'avant est là, sans les mots. | M | Le libellé de chaque terme (« Revenu + 15 · Entretien − 14 · Morsure − 2 »), les morts « à toi / à Azur », et l'Humeur. |

## 4. Les dix écarts les plus graves, classés

1. **La merci n'arrive jamais ; Azur meurt en silence (B, Premier contact).**
   - Le carnet promet « à ta merci, choisis Dévorer ou Épargner ».
   - En 10 min de Morsures et de Coupe, `mercis` reste vide. Azur s'éteint et la carte dit « Objectif tenu » à 9:58, sans dire contre qui ni comment.
   - C'est mot pour mot « la victoire contre Azur n'est pas claire ».
   - Correction : la jauge « merci k/6 pouls » sur le cœur d'Azur ; une carte de fin qui nomme la voie (« éteinte », « dévorée », « épargnée »). La règle est au § 6.
2. **La Retenue est injouable par les gestes (B, Carmin).**
   - La bulle dit « Touche-la ».
   - Toucher la colonie pose un Appel et prend un jeton ; l'épingle ouvre la feuille d'épingle ; l'appui long ouvre l'Artère.
   - La puce « P − 1 » est hors de la fenêtre (x 1396 sur 1400).
   - Correction : la feuille gisement au toucher d'une colonie couverte (avec [Appel] dedans, décision 82 f), la puce dans le bandeau, et un test au banc qui exige que tout bouton soit dans la fenêtre.
3. **Trois coups agressifs sans effet visible (G).**
   - Morsure : Azur passe de 73 à 80 cellules.
   - Coupe : Azur passe de 80 à 81, et aucun trait n'est dessiné.
   - Poussée : le trésor passe de 0 à 1,5.
   - Le joueur ne sent pas que son geste agit. C'est le cœur du « décalage ».
   - Correction : afficher « tombe dans N », la cicatrice de la coupe, une onde de Poussée, et refuser la Poussée à vide.
4. **Un télégraphe qui ment (G, Le détour).**
   - Le décompte du scalpel saute de 3:01 à 6:00.
   - Le prélèvement tombe pendant que le panneau affiche 3:31.
   - Après 6:00 à Carmin, la menace n'est plus datée.
   - Correction : l'annonce manquante dans la trame (c'est un bogue, pas une règle) et un essai qui suit le décompte jusqu'au coup.
5. **Ruptures sans auteur (G, Le détour et La lampe).**
   - « Délié », la famine, « Un autre cœur a pris le relais » : aucun lieu, aucune cause.
   - Correction : marquer la rupture et la raison au tic même.
6. **Deux stocks de P et une pourriture invisible (G, Carmin).**
   - Le bandeau dit « 0 P », l'objectif dit « Manque 42 P ».
   - Le manque grossit sans que la pourriture soit affichée.
   - À La lampe, « Trésor 40 / 15 S ».
   - Correction : une seule grandeur, et la perte du pouls affichée.
7. **Le temps mort mesuré (G, tous les lieux).**
   - 99 s à Éveil, 191 s à Premier contact, 275 s à Carmin, sans texte nouveau ni offre.
   - Le plan exige « jamais 90 s sans décision ouverte » (l. 299).
   - C'est le « on pose 2 objectifs et on attend » du client.
   - Correction : des rendez-vous datés (§ 6).
8. **Un cran du Pouls muet (G, Le détour).**
   - Franc ne se voit qu'à 5,3 s.
   - Le verrou n'est pas montré, et Fort sous verrou ne donne aucun refus.
   - Correction : accuser le choix au tic 0, afficher « verrouillé · N pouls », donner un refus nommé.
9. **Site et Citerne introuvables (G, Carmin).**
   - La bulle annonce un site mûr ; aucun glyphe n'est repérable.
   - L'appui long ouvre une Artère sans [Vouer].
   - Les organes, que le client veut « plus poussés », restent invisibles.
   - Correction : glyphe de site, flèche depuis la bulle, feuille au premier toucher.
10. **Cartes de fin et HUD en mots du code (M, La lampe et Éveil).**
    - « Fin datée », « Vigilance 8/6 », « flocon caché » jamais signalé.
    - Éveil et Premier contact ne disent pas ce qui a gagné.
    - Pioche et marques ne sont jamais montrées.
    - Correction : une phrase de cause par carte (le modèle de Carmin), « Vigilance » expliquée par une bulle, les marques gagnées sur la carte.

Ce qui marche, à garder :
- le retour immédiat de l'épingle, du jeton, de la question « Remplacer quelle épingle ? », de la feuille, du fantôme et de la lentille ;
- le télégraphe de la lampe, posé sur la carte ;
- la carte de fin de Carmin, qui dit pourquoi.

## 5. Limites

- **Une seule graine.** Les chiffres sont des cas joués en graine 3, pas des taux.
- **Lieux non joués.** Le Dédale (Déplacer le cœur) n'a pas été joué. Le Troc a seulement été constaté inaccessible, par lecture de notions.json. La Citerne n'a pas été vouée, faute d'avoir trouvé le site. La pioche et les marques n'ont pas été vues, faute de victoire à La lampe.
- **Mesure du retour.** Le retour visible est mesuré sur le DOM et sur la trame, pas sur les pixels du canevas. Le Pouls et la lentille sont confirmés par capture.
- **Latence non mesurée.** Le tic 0 vaut l'image qui suit le geste. La latence réelle d'affichage n'est pas mesurée : SwiftShader, sous charge.
- **Son.** Aucun son n'a été testé (`mute`).
- **Appui long.** Il a été simulé par 800 déplacements de souris sur place (136 s réelles sous charge). Il a ouvert l'Artère ; une autre durée d'appui n'a pas été essayée.
- **Premier toucher sur la colonie.** Il n'a rien changé en 5 tics. Les suivants ont fait monter `appels` (4, 5, 6) et une épingle « gisement » est apparue au tic suivant. Je n'explique pas pourquoi le premier n'a rien laissé.
- **Mesure en parallèle.** L'audit UX chiffré (audit.md) mesure en même temps, sur une autre copie. Ses chiffres de délai peuvent différer.

## 6. Au directeur : ce qui n'est pas tranché

Chaque point ci-dessous change une règle ou des données ; rien n'a été modifié.

1. **Merci contre extinction** (écart 1). Trois options :
   - (a) la merci est garantie avant l'extinction : quand une rivale à 0 merci passe sous 25 cellules, son cœur est à merci sur-le-champ ;
   - (b) l'extinction compte comme Dévorer, avec sa Vigilance +4 et sa carte ;
   - (c) on garde la règle et on montre seulement la jauge.
   - Mesure : merci jamais atteinte et extinction à 9:58 en graine 3 (`mercis: []`, `issue.cause: objectif`).
   - Proposition : (a) avec la jauge, parce que c'est la seule voie où la décision promise par le carnet existe toujours.
2. **Le toucher sur une colonie couverte** (écart 2). La décision 91 a donne l'Appel « gisement » ; la bulle de Carmin demande la Retenue.
   - Mesure : `appels` monte de 1 à chaque toucher (4, 5, 6), épingle « gisement » posée, jeton pris.
   - Proposition : le toucher ouvre la feuille gisement, qui porte [Appel] (décision 82 f) ; l'Appel direct reste au glisser.
3. **Rendez-vous contre le temps mort** (écart 7). Mesures : 99 s, 191 s et 275 s sans offre.
   - Proposition, en données de lieux : une offre datée au plus tard toutes les 90 s ;
   - exemples : bulle de site mûr, annonce de rivale, gisement révélé, ambition ;
   - à vérifier par le test de fourche du plan (l. 401).
4. **Plusieurs interactions sur l'Appel**, demandées par le client à 21 h 17. Aujourd'hui, la feuille offre Lever, Remplacer et Poussée.
   - Proposition à chiffrer par automate avant toute règle : [Servir d'abord], la priorité entre Appels ; [Élargir], l'Appel en éventail sur 3 cellules pour 1 jeton de plus.
   - Rien n'est mesuré pour l'instant.
5. **Le Troc sans partenaire.** La notion s'ouvre au Dédale, qui n'a pas de rivale (notions.json).
   - Proposition : déplacer l'ouverture au premier lieu qui a une rivale d'Humeur ≥ 0.
6. **Retenue à Piller par défaut.** Le plan la veut ainsi (l. 62) et la relecture de Carmin la conteste.
   - Je n'ai pas pu jouer la Retenue : pas de mesure nouvelle.
   - À rejouer une fois l'écart 2 corrigé.

Captures citées : …/sprint-s1/captures-ressenti/ (90 fichiers). On y trouve eveil-*, detour-*, contact-*, carmin-* et lampe-*, ainsi que t-eveil-*.
