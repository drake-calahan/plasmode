# Lot T2b-3b : la carte de fin dit ce qui a compté, sans deviner (décision 194, points d, e, f, cahier du J3, § 0.76)

La carte de fin devinait : toute baisse des vivres d'Azur dans les dix tics d'une coupe était à cette coupe. Une partie perdue au temps disait presque toujours la même phrase.
Maintenant la règle mesure ce que tes coups prennent, au tic même. La carte le lit, et une partie perdue dit ce qui a manqué, avec un geste vrai pour elle.

**Verdict.** Les quatre points sont faits. 167-1 est tenu : 0 coupe sans effet créditée sur 658. 600 parties lues par un juge qui n'est pas l'écran, dont 200 jamais lues avant : **0 phrase fausse**.
**La mesure a contredit la décision une fois** (§ 3) : « sinon la plus forte » n'est pas toujours ce qui a compté. La carte la dit comme un fait, jamais sous « Ce qui a compté ».
**La décision 195 reçoit le lot**, retire « sinon la plus forte », et ajoute deux points, faits ici (§ 7) : une Morsure se dit à partir de 3 S, et un seul conseil par carte.
Aucune règle du jeu ne change : 200 parties rejouées identiques, onze journaux identiques à l'octet, tic médian en mêlée à 0,99 fois celui d'avant.

## 1. Ce qui change

| point | avant | maintenant |
|---|---|---|
| (d) la mesure | l'écran devinait dans une fenêtre de dix tics | `src/logique/coups.js` compte ce que chaque cœur d'Azur atteint juste avant et juste après ta coupe, ou une mort sous ta Morsure ; la trame le porte au **champ 54**, `coups`, Int32 × 9 |
| (d) ce qui a compté | la plus forte baisse, avec son heure | la coupe ou la Morsure qui a pris ses derniers S ; sinon les flocons que tu tenais |
| (d) 172 d | rien | une ligne : ce que tes coupes ont tué, combien ont ôté à manger, et la plus forte |
| (d) point 4 | « 6 s sans flocon », même quand une partie des 6 s venait du cœur pressé | la règle compte elle-même les pas de faim (**champ 47**, `VO_FAIMS`) ; la carte dit la faim, la pression, ou les deux |
| (e) Premier contact | « Azur a mangé jusqu'au bout, sur un seul flocon. », la même phrase pour 66 parties perdues sur 106 | où elle mangeait encore, depuis quand, et un geste parmi huit, choisi pour cette partie |
| (e) La lampe | une phrase pour deux causes | le flocon caché pas touché, ou le flocon riche pas tenu |
| (f) [Confirmer] | Épargner ou Dévorer choisi, le temps restait arrêté et la plaque demandait encore de choisir | le temps repart à la vitesse d'avant, si c'est la page qui l'avait arrêté |
| (f) Menace à la reprise | une partie reprise, ton cœur à la merci d'Azur, n'en disait rien | la plaque est là dès la première image |
| (f) mot d'un sort | « Azur dévore ton cœur » pour tous, même pour l'épargner ou pour le cœur d'une autre | « dévore », « va épargner », ou « Sort d'Azur » |
| (f) 181 d | l'aperçu d'une coupe ne disait que les morts | « et en sauve » : les cellules qui mourraient au pouls sans la coupe, et pas avec elle |
| (f) 170 f | six gardes sans essai | un essai par garde, `tests/gardes-194.test.mjs`, chacun seul à tomber sous sa mutation |
| (f) [D'abord] | la bulle ne disait que l'ordre | elle prévient que l'autre bras ralentira, et la feuille de l'épingle aussi |

**Pourquoi [Confirmer] relance le temps, plutôt qu'un mot qui dit de toucher ▶.** Vu sur la vraie page : c'est la page qui arrête le temps, pour ce seul choix. Le choix fait, rien n'attend plus le joueur, et la plaque
« Azur est à ta merci » lui demandait encore de choisir. Si le joueur a lui-même arrêté le temps, ou touché la vitesse depuis, il reste comme il l'a mis.

## 2. Les phrases que lit le joueur

**Gagnée à Premier contact.**
- « Azur est restée 6 s sans flocon : à ta merci, tu l'as épargnée. » (ou « dévorée ») ; « Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l'as épargnée. » ; « Tu as pressé le cœur d'Azur 6 s : à ta merci, tu l'as épargnée. »
- « Ce qui a compté : ta coupe de 2:18 (− 501 S pour Azur). » ; « ta Morsure de 9:08 (− 9 S pour Azur). »
- « Ce qui a compté : tu tenais un flocon qu'elle visait. » (ou « 2 flocons ») ; « Ce qui a compté : tu tenais 2 flocons, et Azur ne mangeait plus sur aucun. » ; « Ce qui a compté : Azur n'a plus trouvé de quoi manger. »

**Tes coupes, gagnée ou perdue.**
- « Ta coupe de 2:18 a tué 7 cellules d'Azur et lui a ôté de quoi manger (− 501 S). » ; « Ta coupe a tué 7 cellules d'Azur. » quand la ligne d'avant la nomme déjà ; « Ta coupe a tué 7 cellules d'Azur, sans rien lui ôter à manger. » ; « Ta coupe n'a tué aucune cellule d'Azur. »
- « Tes 4 coupes ont tué 26 cellules d'Azur. Une seule lui a ôté de quoi manger, à 2:17 (− 501 S). » ; « … 2 lui ont ôté de quoi manger, la plus forte à 2:17 (− 501 S). » ; « … Toutes lui ont ôté de quoi manger… » ; « Tes 4 coupes n'ont tué aucune cellule d'Azur. »
- « Ta Morsure de 6:08 lui a ôté de quoi manger (− 140 S). » ; « Ta Morsure de 6:08 aussi (− 140 S). » après une ligne de coupes. À partir de 3 S ; en dessous, rien, sauf celle qui a pris ses derniers S (195 b).
- « Ta coupe de 5:10 lui a ôté de quoi manger (− 120 S). », pour une sauvegarde d'avant : le nombre de coupes n'est pas connu, la carte n'en compte aucune.

**Perdue au temps à Premier contact : où elle mangeait.**
- « Azur mangeait encore sur un flocon, depuis 9:06. » ; « … sur 2 flocons, depuis 1:22 et 9:06. » ; « … depuis le début et depuis 8:17. » ; sans date quand l'écran ne l'a pas vue toute la partie.
- « Azur n'a été privée de flocons que 4 s : il en faut 6 de suite. À la fin, elle mangeait sur un flocon, depuis 9:06. » ; « Tu as pressé le cœur d'Azur 2 s : il en faut 6 de suite. … » ; « Azur n'a été privée de flocons ou pressée au cœur que 3 s : il en faut 6 de suite. … »
- « Au temps écoulé, Azur n'avait plus de flocon depuis 5 s : il en faut 6. Fais la même chose plus tôt. » ; « Au temps écoulé, Azur était sans flocon ou le cœur pressé depuis 5 s : il en faut 6. Fais la même chose plus tôt. » ; « Au temps écoulé, tu pressais le cœur d'Azur depuis 4 s : il en faut 6. Presse-le plus tôt. »
- « Au temps écoulé, Azur venait de perdre son dernier flocon : elle doit en manquer 6 s de suite. »
- « Azur a été à ta merci, mais tu n'as pas choisi à temps. Choisis Dévorer ou Épargner tant que le temps est arrêté. » ; « Azur a été à ta merci, mais son cœur est mort avant ton choix. Choisis Dévorer ou Épargner tant que le temps est arrêté. »

**… et le geste.** « Tranche à la Lame le bras qui la nourrit. » ; « Prends-le avant elle. » ou « Prends le dernier avant elle. » ; « Tu le tenais jusqu'à 3:10 : repose un Appel dessus. » ou « Tu tenais le dernier jusqu'à 3:10 : repose un Appel dessus. » ;
« Son cœur est posé dessus : presse-le. » ou « Son cœur est posé sur l'un d'eux : presse-le. » ; « Pose un Appel vers elle, pour voir quoi trancher. » ; « Tu ne voyais pas son cœur : pose un Appel vers elle, pour voir quoi trancher. » ; « Presse son cœur. »

**… puis le but (195 c).** « Pour gagner : mets Azur à ta merci, 6 s de suite sans flocon ou le cœur pressé. », sous un geste, et rien quand la phrase dit déjà les 6 s ou ta merci. Aussi sous « À la Lame, tranche ce qui le presse. », quand Azur t'a dévoré.
Les trois façons (« Pour gagner : trois façons. Prends ses flocons avant elle, … ») restent sur une carte sans geste : ton cœur ou ton corps mort sans qu'Azur t'ait dévoré.

**La lampe perdue au temps.** « Tu tenais le flocon riche, mais tu n'as pas touché le flocon caché. » ; « Le flocon riche n'était pas tenu à la fin. »

**Les restes.** Aperçu : « meurent : 2 à toi · 1 à Azur · en sauve 3 à toi » ; « sauve 3 cellules à toi ». Bulles : « Servir d'abord : l'autre bras ralentira », « Prendre d'abord : … », « Explorer d'abord : … », ou « les autres bras ralentiront ».
Feuille de l'épingle : « [D'abord] ralentit l'autre bras. » ou « [D'abord] ralentit les autres bras. » Menace à la reprise : « Azur va dévorer ton cœur dans 0:04 ». Carte : « Azur va épargner ton cœur dans 5 s », « Sort d'Azur dans 5 s ».

## 3. Les critères et ce que la mesure a contredit

| critère | borne | avant | livré | verdict |
|---|---|---|---|---|
| **167-1**, 80 parties (vivres, assaut, graines 1 à 40), des coupes au hasard ajoutées dans la mêlée | 0 coupe sans effet créditée | 7 | **0 sur 658** sans effet, 776 coupes ; aucune coupe utile tue ; 0 écart avec une seconde lecture du monde | tenu |
| parties rejouées, cinq plans, graines 1 à 40 | identiques | | **200 sur 200** (état, cause, tic, ordres) | tenu |
| `etat-identique.mjs`, 11 journaux, tic par tic | 0 écart d'état, hors `coups` | | **0** | tenu |
| tic médian en mêlée, graines 1 à 3, sept essais | 10 % de plus au plus | 0,804 ms | **0,797 ms, 0,99 fois** (0,98 à 1,01) | tenu |
| sauvegardes d'aa27cf0a reprises, quatre parties, quatre tics chacune | même suite | | **16 sur 16**, même empreinte jusqu'à la fin | tenu |
| phrases vraies (point 4), graines 301 à 340, jamais lues | 40 gagnées, 40 perdues, 0 fausse | | **91 gagnées, 104 perdues au temps, 5 par le corps, 0 fausse** | tenu |
| les mêmes avec 221 à 300 | 0 fausse | | 600 parties, 279 gagnées, 308 perdues au temps, 13 par le corps, **0 fausse** | tenu |

`node tools/sondes/coups-194.mjs --ajouter 25 --ancien <copie d'aa27cf0a>` et `--compter` ; `verite-194.mjs` ; `cartes-194.mjs` ; `gestes-194.mjs` ; `dabord-194.mjs`. Relevés : `releves/t2b3b-*.jsonl`.

- **« Sinon la plus forte » n'est pas toujours ce qui a compté.** Chaque partie gagnée où la carte nommerait une coupe est rejouée sans elle. Celle qui a pris les derniers S : 22 fois sur 22, Azur n'est plus à ta merci.
  La plus forte, quand ce n'est pas elle : 13 fois sur 15 ; deux fois (trancher, graines 4 et 9), Azur y passe quand même, une fois plus tôt. La carte dit donc l'heure et les S de la plus forte, sans dire « ce qui a compté ».
- **Ce que l'écran ne voit pas, il ne le dit plus.** « Tu tenais 2 flocons, Azur aucun » était faux quand elle tenait un flocon dans l'ombre : la carte dit « Azur ne mangeait plus sur aucun », que la règle garantit.
- **Aucune image ne dit à coup sûr si un pas de merci était de la faim** : une coupe tombe entre deux images, le dernier flocon se vide au tic même, la dernière cellule meurt à ce pas. Sur 400 parties, trois cartes mêlaient à tort faim et pression. La règle le compte maintenant.
- **Une Morsure prenait 2 S qu'elle venait de faire tomber** (assaut, graine 264) : la moitié de la matière d'une cellule blessée tombe au sol avant sa mort. Le sol se lit maintenant avant les blessures.
- **Le détour ne se perd jamais au temps** : la règle tranche au tic 6 290, avant la fin. Sa phrase était déjà vraie, rien n'y change.
- **[D'abord] ralentit presque toujours** : 485 épingles neuves sur 497 au premier pouls, 4 qui ne ralentissent ni au premier ni au second. Une épingle déjà posée : 311 sur 313. Le mot ne se dit que si l'autre bras a reçu au moins vingt pointes au dernier pouls. Tenir, Morsure et Relier n'ont pas été mesurés, ils ne se disent pas.

**Les façons de perdre au temps**, comptées avant d'écrire, 106 parties perdues (graines 1 à 40) : un trait de Lame l'affamait à la fin, 21 ; tu avais tenu son dernier flocon, 3 ; elle l'avait gagné à 3:00 ou plus tard sans que tu le tiennes, 50 ; son cœur posé sur son flocon, 6 ; vu, pas de trait à l'écran, 3 ; jamais vu, 21 ; plus de flocon à la fin, 2.
**Le geste, joué dans la partie même**, sur les 98 défaites des graines 221 à 260 : le journal rejoué, avec ce seul geste de plus.

| geste | tient | ce qui est mesuré |
|---|---|---|
| « Tranche à la Lame… » | 4 sur 4 | à ta merci 6,2 s plus tard ; 17 sur 21 aux graines 1 à 40 |
| « repose un Appel dessus » | 8 sur 8 | ce flocon ne la nourrit plus à la fin ; ce seul Appel ne gagne aucune des huit parties |
| « Prends-le avant elle » | 56 sur 59 | ce flocon ne la nourrit plus à la fin ; 18 parties gagnées par ce seul Appel ; trois échecs : attendre 222, attendre3 222, trancher 228 |
| « Son cœur est posé dessus » | 2 sur 2 | à ta merci ; 4 sur 6 aux graines 1 à 40 |
| « Pose un Appel vers elle » | 9 sur 9 | son cœur se voit ; un trait l'affame alors 8 fois sur 9 |
| « Tu ne voyais pas son cœur… » | 13 sur 16 | son cœur se voit ; jamais pour vivres 221, attendre3 221 et 259 |

## 4. Vu sur la vraie page

| taille | vu |
|---|---|
| 1400 × 966 | la carte d'une partie perdue au temps, les bulles de [D'abord] et sa ligne à la feuille ; console vide (`captures/194b/contact-1400-temps-ecoule.jpg`) |
| 823 × 707 | les mêmes ; la Menace à la reprise, « dans 0:04 », pareille à la partie qui continue ; [Confirmer] relance le temps, et le laisse arrêté si le joueur l'avait arrêté (`contact-823-menace-a-la-reprise.jpg`) |
| 390 × 844 | la carte perdue tient ; les bulles aussi ; « en sauve 1 à toi » à l'aperçu d'une vraie coupe, trancher, graine 1, tic 2 303 (`contact-390-en-sauve.jpg`) |

## 5. Essais et mutations

- Neufs, vus échouer avant leur code : `coups-194` (16), `coupes-carte-194` (7), `temps-194` (14), `restes-194` (11). `gardes-194` (6) : le code était juste, chacun vu échouer sous sa mutation. `verite-194` (5) : écrit après, il rejoue les cartes que le juge avait trouvées fausses. `sondes-t2b3b` : cinq fumées. T5, T13, T14, T15 et T17 sont dans `coups-194`.
- `tools/sondes/mutations-t2b3b.mjs` : **122 mutations, 122 prises**, dont 13 pour la décision 195 (L) (`releves/t2b3b-mutations.jsonl`). A3, A12, E6, F11, H3 et J5 survivaient d'abord : les essais ont été complétés. Vingt et un motifs d'outils d'avant suivent le code neuf (157 K2, 159 B5, 160 V2, 162 T4, 163b I1 et treize J, s1c C5, s2c1 F1, s2c3 A3), tous pris.
- **Essais d'avant changés, leur forme d'avant et la décision citées dans chacun.** (d) : `compte-163`, `sondes-163b` (graine 251 au lieu de 4 : la coupe de la graine 4 n'avait pas pris ses derniers S), `fin-contact-s1`. (e) : `fin-contact-s1`, `coeur-azur-s1`. (f) : `apercu-172` (« à toi » se dit aussi des cellules sauvées), `corrections-s2c1` (la bulle prévient), `ressenti-s1` (un sort qui épargne porte une cible négative, comme la règle l'écrit).
  Le champ 54 de plus : `trame`, `trame-format`, `trame-j2`, `trame-s1`, `trame-acte2-i2`, `lecteur-trame`, `lecteur-trame-acte2`, `partie`, `perf-j2`, `ui-u1`, `victoires-v1`, `vivres-s1`, `autodigestion-acte2`. Aucun essai sauté ni affaibli.
- La trame fait 79·N + 18 284 octets, 36 de plus. Champ 22, bit 11 (`FANTOME_SAUVEE`) ; champ 24, cible négative d'un sort qui épargne ; champ 47, `VO_FAIMS`. `docs/v2/trame.md` et `modele.md` § 3.32 le disent.

## 6. Ce qui reste

- **Un geste n'est pas une victoire promise** (§ 3) : la carte dit ce qui a manqué, et le geste change bien cela. Reposer un Appel sur son dernier flocon le lui reprend 8 fois sur 8, et n'a gagné aucune partie à lui seul : elle en trouve un autre.
  « Prends-le » échoue 3 fois sur 59, et l'Appel vers elle ne montre pas son cœur 3 fois sur 16.
- **Dix formes ne sont sorties d'aucune des 600 parties** : « dévorée », « aussi (− 12 S) », « n'a tué aucune cellule », « Ta coupe de 5:10 lui a ôté… » d'une vieille sauvegarde, « posé sur l'un d'eux », « tu pressais le cœur d'Azur depuis », « venait de perdre son dernier flocon », « ou pressée au cœur que »,
  « était sans flocon ou le cœur pressé », « son cœur est mort avant ton choix ». Leurs essais les tiennent, sur des images fabriquées ; le juge ne les a pas lues d'une vraie partie.
- **À 390 px, l'aperçu de six lignes couvre une demi-ligne du Carnet** ; il le faisait déjà pour une Morsure.
- **La carte dit « 5 s » quand la plaque dit « 0:04 »** : deux arrondis d'avant ce lot.
- **La réunion** (195 e) : `coups` garde le champ 54, `comptes` (l'autre moitié de T2b-3) prend 55, `cheminsPoussee` (T2b-1a) prend 56 ; la trame ferait 79·N + 18 700 octets, et les essais de taille se refont une fois.
  Se croisent aussi : `trame.js`, `lecteur-trame.js`, `corps.js` et `fabrique-trame.mjs` avec les deux ; `monde.js` et `ressenti.js` avec T2b-3 ; `fantome.js`, `partie.js` et `hud.js` avec T2b-1a. Dans `fantome.js`, `bits` passe ici à `Uint16Array` (bit 11) : à garder.
  Le seuil de 3 S est écrit ici dans `fins.js` (`MORSURE_DITE`) : celui de 194 (b), `BAISSE`, est dans `gain.js`, sur l'autre branche. Un seul nombre pour les deux, à la réunion.

## 7. Décision 195, points b et c (cahier du J3, § 0.77)

| point | avant | maintenant |
|---|---|---|
| (b) une Morsure | dite dès 1 S | à partir de 3 S ; en dessous, seulement si elle a pris les derniers S d'Azur : c'est alors son heure et ses S que la carte dit, pas ceux d'une autre aussi petite |
| (c) sous un geste | les trois façons de gagner, à toutes les cartes perdues | le but en une phrase courte ; rien quand la phrase dit déjà les 6 s ou ta merci |

- **(b) ne change qu'une carte sur les 600** : assaut, graine 228. Elle disait la Morsure de 9:10, qui avait pris 1 S sans vider Azur ; elle dit celle de 9:11, qui a pris le dernier. Les 27 autres cartes qui ont cette ligne passent 3 S.
- **(c) change 310 des 321 cartes perdues** : 295 disent le but sous le geste, 15 disaient déjà les 6 s ou ta merci. Les 11 autres n'ont pas de geste et gardent les trois façons.
- **Jugé de nouveau, sans le code de l'écran** : 35 parties perdues, trois au plus par façon de perdre, **0 phrase fausse** (`releves/t2b3b-verite-195.jsonl`). Le juge refuse maintenant deux conseils, une carte perdue sans but, et une Morsure de moins de 3 S qui n'a pas pris les derniers S.
  `t2b3b-verite.jsonl` garde les cartes d'avant 195 : les 600 parties n'ont pas été rejouées, seules ces deux lignes changent.
- **Vu sur la vraie page**, Premier contact perdu au temps : le but tient sur une ligne à 1400 × 966 et à 823 × 707, sur deux à 390 × 844 ; console vide. `captures/194b/contact-1400-temps-ecoule.jpg` est refaite, la même partie et les mêmes gestes.
- **Essais d'avant changés**, forme d'avant et décision citées : `temps-194`, `fin-contact-s1`, `coeur-azur-s1`, `verite-194` (c) ; `coupes-carte-194` (b). Neuf : `carte-195` (6), cinq vus échouer avant le code ; le sixième garde les cartes sans geste.
