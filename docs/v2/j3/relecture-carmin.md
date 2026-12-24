# Relecture neuve de Carmin (décision 146)

Relecteur neuf, même rôle que le second relecteur d'U1 (`ui-u1/relecture-finale-2.md`). Je n'ai écrit aucun commit de
Carmin, de L3 ni d'I5. J'ai joué Carmin (acte II, jour 7, « Que gardes-tu, sachant que ça pourrit ? ») à l'écran, en
gestes seulement, sur une copie propre de `j3` à 8b338f9.

**Verdict : renvoyé.** Deux raisons, chacune suffit :

1. **J3-64 et J3-70 ne tiennent pas.** `lot-l3-6.md`, tableau « En bref » : « J3-64 (complet, graines 1 à 10) |
   **manque** | 0 victoire sur 10, stockInsuffisant 10 » ; « J3-70 (11 à 30, gradient) | **manque** | complet 0 sur 20
   (il en faut 18) » ; puis « **Carmin n'est pas livré.** J3-64 et J3-70 manquent ». La décision 146 demande les deux.
2. **Un joueur neuf ne comprend pas pourquoi il perd.** Dans deux parties sur trois, mon corps a disparu d'un coup
   (« Plus de cellule ») alors que le panneau Menace disait « Carmin peut lancer un raid · Elle coupera un pont vers une
   colonie ». Dans la partie en 823 × 707, j'ai relevé la cause : un **sort Dévorer** de Carmin sur le cœur de mon
   corps, annoncé seulement par une étiquette « dans 6 s » de 14 px sous l'étiquette « Cœur affamé → flocon »
   (captures `823-g26-05`, `823-g26-06`, `823-g26-07`). Ni le panneau Menace, ni une bulle, ni le carnet, ni la carte de
   fin ne le disent. La carte de fin de la partie qui va au bout (graine 3) dit « Stock trop bas » mais pas le stock
   final.

La Retenue se comprend bien. La Citerne se pose facilement grâce à la bulle et au carnet. Le pourrissement du P est
écrit au début de la partie. Ce qui manque surtout, c'est de lire la menace et l'issue de la partie.

Je n'inscris pas la livraison de Carmin : la décision 146 s'applique (« Sinon, la suite s'arrête et les mesures viennent
au directeur »).

## 1. Méthode et limites

- **Page et banc.** J'ai ouvert `index.html` au banc d'I5-carmin, avec Carmin joué seul : requête
  `?mute&pc&profil=1&f=0&banc&campagne=1&lieu=carmin&graine=N&vitesse=0&dpr=0.5`. La séance vient de
  `tools/banc/seance-banc.mjs` (`seanceBanc({ requete, lieux, lieu: 'carmin' })`) et passe par la carte de titre, puis
  [Commencer]. La page tourne dans Chromium sans tête avec Playwright (`/opt/node-tools`, SwiftShader), comme dans
  `tools/conteneur.mjs`. Le temps n'avance que par `window.__v2.avancer(s)` (vitesse 0), par pas de 0,2 à 50 s de jeu.
  Je n'ai pas joué en temps réel. Je ne peux donc rien dire de la lisibilité d'une animation ni de la durée réelle d'un
  télégraphe.
- **Gestes seulement.** Toutes mes décisions passent par la souris de Playwright : glisser depuis le corps (Appel),
  toucher une colonie, un site ou une carte, [Récolter], [Confirmer], la croix d'une bulle, Échap, glisser sur le fond
  (panoramique). J'ai lu l'état par `window.__v2.observer()` pour relever des chiffres (tic, épingles de Carmin, sites,
  trésor), jamais pour décider à la place du joueur.
- **Rendu allégé.** En SwiftShader, le profil PC (2 M d'agents) est inutilisable : un appel dure plusieurs minutes et
  les captures expirent. J'ai donc joué avec `profil=1&f=0&dpr=0.5` (profil Fluide, finesse 0). Le HUD est le même, mais
  la matière est moins fine que sur un vrai poste. Les mesures ont été faites **sous charge** : machine partagée, tous
  les fils de Chromium sous `nice 19`.
- **Parties jouées** (deux graines, deux tailles) :
  - **Graine 3, 1400 × 966, partie jusqu'au bout (12:00)**. Appels sur C1 puis G1, [Récolter] sur C1, Citerne au premier
    site mûr, Appel tardif vers C2 puis [Récolter] sur C2. Issue : **« Stock trop bas »**, perdue au tic 7 200. Aucun
    raid de toute la partie.
  - **Graine 26, 1400 × 966**. Appels sur C1, C2 (encore cachée) et G1, [Récolter] sur C1, Citerne au premier site mûr.
    Issue : **« Plus de cellule » à 9:37**, perdue. La partie s'est arrêtée entre deux relevés (tics 4 513 et 5 772),
    sans aucun changement du panneau Menace ni aucune bulle. Je n'ai pas relevé la cause.
  - **Graine 26, 823 × 707**, partie nouvelle. Appels sur C1 et G1, panoramique pour sortir C1 de sous le panneau
    Menace, [Récolter] sur C1, Appel vers C2 au tic 2 212, Citerne au tic 3 215. Relevé tous les 50 tics à partir du
    tic 3 215. Issue : **« Plus de cellule » à 8:47** (tic 5 272), perdue. Au tic 5 215, Carmin portait une épingle de
    genre `sort` sur (20, 32), avec un effet au tic 5 272 et un décompte de 57. La partie finit au tic même de l'effet.
    Dans `src/logique/rivales/rivale.js` (l. 584-585), un `sort` est `devorer` ou `epargner`.
- **Aucune fin gagnée.** Le jeu ne l'a pas permis à mes gestes. C'est cohérent avec `lot-i5-carmin-b.md` (« aucune
  partie ne gagne Carmin (0 sur 60 à la page, 0 à l'arène) ») et avec J3-64 (0 sur 10).
- **Captures.** J'en ai pris 26 et je les ai toutes regardées. Elles sont dans
  `docs/v2/j3/captures/relecture-carmin/`, réduites à 256 couleurs. Les noms ont la forme `<largeur>-g<graine>-NN-<moment>.png`.
- **Relevé automatique du DOM**, sur la carte de titre, la feuille d'une colonie, la feuille d'un site et la carte de fin
  dans les deux tailles. Il cherche les textes de moins de 14 px, les textes coupés ou hors de l'écran, et les éléments
  `[data-role]` qui se recouvrent. Résultat : **aucun texte sous 14 px**. Un seul texte hors de l'écran : le bouton
  `P − 1` / `P + 4` du bandeau (voir § 5). Les chevauchements relevés ne viennent que de la carte de fin modale. Ce
  relevé ne voit ni les étiquettes dessinées sur la carte ni les marqueurs : je les ai relevées à l'œil.
- **Bulles de première rencontre.** Elles sont gardées d'une partie à l'autre. La partie en 823 × 707 n'en montre donc
  aucune : je les ai vues dans les parties en 1400 × 966.

## 2. Mes réponses de joueur neuf

### Sais-tu à chaque instant ce que tu dois faire et où tu en es ?

**Ce que je dois faire : oui, dès 0:00.** Le panneau Objectif dit « Stocke 100 P · 2 colonies à plus de 60 P ». La
ligne du carnet au tic 2 dit « Il te faut 100 P en stock et tes 2 colonies au-dessus de 60 P à la fin de la ronde 4. Le
P pourrit : garde-le dans une Citerne. » (`1400-g26-01`, `823-g26-01`).

**Où j'en suis : non.**

- La case du bandeau dit « 0 P » toute la partie. Pendant ce temps, l'Objectif dit « Manque 86 P » à 0:00, puis 53, 62,
  67, 61… (`1400-g26-01`, `823-g26-02`), et la barre part de 14 % à 0:00.
- Dans le code (`hud.js`, `panneauStock`), le « stock » de l'Objectif est la somme du P des cellules et du trésor des
  cœurs. La case du bandeau, elle, ne montre que le trésor. Un joueur voit donc deux nombres de P qui ne s'accordent
  jamais, et ne sait pas lequel compte.
- La décision 145 h demandait aussi « 0 % à 0:00 ».
- « Fin de la ronde 4 » : le mot « ronde » n'est expliqué nulle part, alors que l'Objectif compte en « Temps restant ».
- Les colonies : à 0:00, aucune n'est marquée. Survoler C1 donne « Tache petite : son reste est caché ». C2 reste
  invisible tant que le corps n'arrive pas près d'elle, et rien ne dit qu'il faut la chercher au sud.

### Sais-tu ce qui te menace et quand ?

**Avant 6:00 : oui.** Le panneau Menace est daté dès 0:00 : « Carmin : raids dans 6:00 · Elle coupera un pont vers une
colonie. Un second chemin te la garde. »

**Après 6:00 : non.**

- Le panneau passe à « Carmin peut lancer un raid », sans date, et ne change plus jusqu'à la fin dans les trois
  parties (`1400-g26-10`, `823-g26-05`).
- Je n'ai vu **aucun raid annoncé** (pas de « Raid en préparation », pas de télégraphe de 180 tics comme dans la
  chronique du § 3.1).
- En revanche, en 823 × 707, Carmin m'a **dévoré** :
  - l'annonce tient en une étiquette « dans 6 s » posée sur un point bleu ;
  - l'étiquette « Cœur affamé → flocon » la recouvre en partie (`823-g26-05`) ;
  - 5 s plus tard, le corps entier disparaît (`823-g26-06`, `823-g26-07`).
- La menace écrite (« elle coupera un pont ») ne parle jamais de Dévorer. Le second chemin qu'elle conseille ne m'aurait
  pas sauvé.
- Carmin elle-même :
  - elle est invisible jusqu'à 6:52 en graine 3 et jusqu'à 5:22 en graine 26 (bulle « PREMIÈRE RENCONTRE | Carmin,
    l'autre culture. Son Trésor n'a pas de plafond ; elle lance des raids. ») ;
  - dans cette bulle, son trait montre un point où je ne vois que 2 cellules, presque rien (`1400-g26-07`) ;
  - son corps n'est jamais nommé sur la carte ;
  - ses épingles et son sort sont dessinés en **points bleus**, la couleur d'Azur (`1400-g26-11`, `823-g26-05`), alors
    que la décision 145 h veut Carmin « distinct du bleu d'Azur ».

### À quoi servent la Retenue et la Citerne, et comment les poser ?

**La Retenue : compris.**

- La bulle (« Colonie : du P qui repousse. Ta Retenue règle ce que tu y prends. Touche-la : [Récolter] la garde,
  [Piller] la vide. ») et la feuille de la colonie suffisent (`1400-g26-02`, `1400-g26-03`).
- La feuille a trois crans chiffrés (« Cueillir ≤ 2 P par pouls, équilibre 105 P · Récolter ≤ 4 P par pouls, équilibre
  80 P · Piller sans plafond, aucun équilibre ») et une ligne « Pourquoi » (« Au rythme prévu, la colonie tient à 80 P.
  Elle ne devient jamais lysat. »).
- **Le cran par défaut est Piller.** En 823 × 707, sans que j'aie rien choisi, la feuille disait déjà « Retenue Piller :
  prévu 9,4 P par pouls. Au rythme prévu, aucun équilibre : la colonie se vide. Lysat dans 13 pouls. » (`823-g26-03`).
  Un joueur qui ne touche pas la colonie la détruit, alors que l'objectif exige qu'elle tienne au-dessus de 60 P.
- Le mot « lysat » n'est pas expliqué.

**La Citerne : posée sans peine, effet invisible.**

- La bulle (« Ce site mûr peut devenir une Citerne : le P y pourrit deux fois moins vite. Touche-le, la carte Citerne,
  puis [Confirmer]. ») et la ligne du carnet guident les trois gestes (`1400-g26-04` à `1400-g26-06`, `823-g26-04`).
- L'aperçu avant [Confirmer] (« + 5 − 6 − 1 ± 0 = − 2 · 2 meurent · 0 tombent ») est exactement l'économie d'avant :
  la Citerne n'y coûte rien et n'y gagne rien.
- La carte dit « stock × 4 », que rien n'explique.
- Une fois posée, la Citerne n'est pas marquée sur la carte. La case « 0 P » reste à 0 et la phrase « Elle a fait une
  poche. Ce qu'elle y garde tourne moins vite. » n'arrive qu'à la fin du chantier (35 s plus tard en 823 × 707).
- Je n'ai jamais vu de P entrer dans la Citerne.

### Sais-tu que le P pourrit ?

**Oui, mais par deux textes seulement** :

- la ligne du carnet au tic 2 (« Le P pourrit : garde-le dans une Citerne ») ;
- la légende de la lentille Besoins (« −9,9 % de P perdu par pouls, hors Citerne / −5 % dans une Citerne »), qu'il faut
  aller ouvrir.

Pendant la partie, rien ne montre le P qui se perd. L'aide [Gestes] décrit la feuille de la colonie et le site mûr sans
nommer ni la Retenue ni la Citerne (`1400-g3-02`).

### Sais-tu pourquoi tu as gagné ou perdu ?

**Non.**

- « Stock trop bas · Moins de 100 P en stock à la fin de la ronde 4 » (`1400-g3-07`) ne dit ni combien j'avais, ni où
  le P est parti. L'Objectif affichait « Manque 86 P » à 0:00 comme à 12:00.
- « Plus de cellule » (`1400-g26-12`, `823-g26-07`) ne dit ni que Carmin m'a dévoré, ni ce qui l'a permis.
- Le dernier carnet, « Ce qu'elle gardait n'a pas tenu. », est ambigu : « elle » est tantôt mon corps (la narratrice),
  tantôt Carmin (Menace : « Elle coupera un pont »).

## 3. Défauts relevés (du plus gênant au moins gênant)

| n° | gravité | défaut | captures |
|---|---|---|---|
| 1 | bloquant | J3-64 et J3-70 manquent (`lot-l3-6.md`) : la décision 146 ne permet pas la livraison | — |
| 2 | bloquant | Mort par Dévorer de Carmin sans avertissement lisible. Le panneau Menace reste « peut lancer un raid · coupera un pont ». Le seul signe est « dans 6 s » sur un point bleu, sous l'étiquette « Cœur affamé → flocon ». La carte de fin « Plus de cellule » n'en dit rien | `823-g26-05`, `823-g26-06`, `823-g26-07`, `1400-g26-12` |
| 3 | majeur | Après 6:00, la Menace n'est plus datée (« Carmin peut lancer un raid ») jusqu'à la fin. Dans les trois parties, la Menace n'annonce aucun raid et je n'en ai vu aucun | `1400-g26-10`, `1400-g3-07` |
| 4 | majeur | Deux stocks de P qui ne s'accordent pas : case « 0 P » contre « Manque 86 P » et une barre à 14 % à 0:00 (145 h : « 0 % à 0:00 ») ; la carte de fin ne dit pas le stock final | `1400-g26-01`, `823-g26-01`, `1400-g3-07` |
| 5 | majeur | La Retenue par défaut est Piller : une colonie atteinte et laissée seule devient lysat (« Lysat dans 13 pouls ») | `823-g26-03`, `1400-g26-03` |
| 6 | majeur | Toucher la croix d'une bulle pose aussi un Appel sur le sol dessous. Au tic 3 369, après la croix de la bulle « Délié », une épingle « Cible : sol · âge 0:00 » est apparue en (87, 61), à l'endroit de la croix, et a pris le dernier jeton | `1400-g26-08`, `1400-g26-09` |
| 7 | majeur | En 823 × 707, le panneau Menace couvre C1 dès 0:00, puis son Pont et le haut du corps pendant la conquête de C1 ; il faut faire un panoramique pour toucher la colonie | `823-g26-02` |
| 8 | majeur | Les épingles et le sort de Carmin sont des points bleus, la couleur d'Azur (145 h : « distinct du bleu d'Azur »). Le corps de Carmin n'est jamais nommé sur la carte | `1400-g26-11`, `823-g26-05` |
| 9 | mineur | Colonies non marquées à 0:00 ; C2 cachée jusqu'à ce que le corps la touche ; aucun texte ne dit où chercher la seconde | `1400-g26-01`, `1400-g26-04` |
| 10 | mineur | La colonie tenue survolée se lit « Flocon petit, tenu : 110 S restent / 5 S par pouls » : une colonie de P appelée flocon et comptée en S | `1400-g3-03` |
| 11 | mineur | L'aperçu de la Citerne ne montre ni coût ni gain ; « stock × 4 » n'est pas expliqué ; la Citerne posée n'est pas marquée | `1400-g26-06`, `823-g26-04` |
| 12 | mineur | Étiquettes de la carte chevauchées : « Artère » et « Veine en déclin » sous le panneau Menace ; « Cœur affamé → flocon » sur les anneaux de C1 et G1, sur « dans 6 s » et sur le pont | `1400-g3-05`, `1400-g3-06`, `1400-g26-02`, `823-g26-05` |
| 13 | mineur | Le bouton du bandeau `P − 1` / `P + 4` sort de l'écran à droite : x de 1 396 à 1 444 en 1400 × 966 (on en voit un trait), centre en x = 847 pour 823 px de large | toutes les captures 1400 et 823 |
| 14 | mineur | La feuille de C2, partagée avec Carmin, donne le même « équilibre 105 P » (puis 116) aux trois crans, sans dire que Carmin y boit aussi | (graine 3, tic 5 621) |
| 15 | mineur | La bulle « PREMIÈRE RENCONTRE » de Carmin pointe vers deux cellules à peine visibles | `1400-g26-07` |

## 4. Textes coupés, sous 14 px, chevauchés ; mots non expliqués

- **Sous 14 px** : aucun dans le DOM, dans les deux tailles. Les étiquettes de la carte (« dans 6 s », « Cœur affamé →
  flocon », « Empreinte ») ne sont pas dans le DOM : le canevas les dessine, et mon relevé ne les mesure pas.
- **Coupés ou hors de l'écran** : le bouton `P − 1` / `P + 4` du bandeau (défaut 13). Dans la feuille d'une colonie,
  « Gisement de P · reste 120 P » se casse en « reste 120 / P » en 1400 × 966 et en « Gisement de / P · reste 75 / P »
  en 823 × 707 (`1400-g26-03`, `823-g26-03`) : c'est lisible, mais le retour à la ligne tombe avant l'unité.
- **Chevauchés** : défaut 12, et en 823 × 707 le panneau Menace couvre C1 (défaut 7).
- **Mots du lexique jamais expliqués à l'écran**, du plus gênant au moins gênant :
  1. « ronde » (« fin de la ronde 4 »), alors que l'Objectif compte en temps ;
  2. « lysat » (« Lysat dans 13 pouls ») ;
  3. « stock × 4 » (carte Citerne) ;
  4. « Trésor » (« Son Trésor n'a pas de plafond ») ;
  5. « Tronc », « Artère », « Veine en déclin », « Charnière », « Fragment », « Empreinte » (étiquettes de structure) ;
  6. « pouls » comme unité de temps ;
  7. « S » (ni la case « 0 S » ni « 1 S par pouls » ne disent ce qu'est le S) ;
  8. « Fragilité 1,00 » (lentille Solidité) ;
  9. l'addition du bandeau « + 14 − 3 ± 0 ± 0 = + 11 », dont les termes ne sont nommés que sur la carte de fin
     (« Revenu · Entretien · Pertes · Échanges ») et dans l'infobulle ;
  10. « ♥ 0 ○ 0 », expliqués seulement par l'infobulle.
- **Ambiguïté** : « Elle » désigne mon corps dans le carnet (« Elle a trouvé la colonie. Elle y boit. ») et Carmin dans
  la Menace (« Elle coupera un pont »).

## 5. J3-64 et J3-70

Je cite `docs/v2/j3/lot-l3-6.md`, la dernière vérification de Carmin. `lot-i5-carmin-b.md` et la seconde
contre-épreuve d'I5-carmin-b n'ont pas changé la logique de Carmin.

- J3-64 : **manque**, « 0 victoire sur 10, stockInsuffisant 10 ».
- J3-70 : **manque**, « complet 0 sur 20 (il en faut 18) ».
- J3-35 (raid, parade) : « publié seulement » ; « graines 1 à 10 : 0 raid dans les deux bras ». Cela concorde avec ce que
  j'ai vu : aucun raid joué.

## 6. Au directeur (propositions, rien d'appliqué)

Aucune règle ni donnée n'a été changée. Ce qu'un joueur neuf demanderait, à trancher par décision :

- (a) **Dévorer et Menace.** Un sort de Carmin sur le joueur passe par le panneau Menace : titre daté (« Carmin te dévore
  dans 0:06 »), ligne qui dit quoi faire, Lampe jamais devant. La carte de fin dit la cause (« Dévoré par Carmin »). À
  trancher aussi : Carmin doit-elle pouvoir dévorer le joueur dans ce lieu, alors que la chronique du § 3.1 ne parle que
  de raids sur un pont ?
- (b) **Raid daté après 6:00** (« Raid en préparation » avec son tic), ou une Menace qui dit pourquoi il n'y a pas de raid.
- (c) **Un seul stock de P à l'écran** : la case du bandeau et l'Objectif comptent la même chose, la barre est à 0 % à
  0:00 comme le veut la décision 145 h, et la carte de fin dit « Stock : n P sur 100 ».
- (d) **Retenue par défaut à Récolter**, ou une bulle qui avertit dès que Piller vide une colonie de l'objectif.
- (e) **La croix d'une bulle mange le toucher** : il ne pose pas d'Appel (essai d'abord).
- (f) **En portrait, la Menace ne couvre pas le corps au départ** : caméra décalée ou panneau replié.
- (g) **Épingles et sort de Carmin en rouge carmin**, et le nom « Carmin » posé sur son corps.
- (h) Mineurs 9 à 15 du § 3 et lexique du § 4.

## 7. Vérifications de fin

Faites dans le dépôt de travail après la copie de ce rapport et des captures, sous `nice -n 19`, une à la fois, le
navigateur du banc arrêté. Ce rapport ne change aucun fichier de `src/`, `tests/` ni `tools/`.

- `npm test` à 8b338f9 plus ce rapport : 2 627 essais, 2 621 passent, **6 échouent**, tous de la dette nommée :
  - 555, coupe de tronc contournée ;
  - 556, vraie boucle ;
  - 683, exploration clairsemée ;
  - 685 et 686, les deux famines du tiers lointain ;
  - 2410, « trésor : à deux nutriments … base de non-régression prise à 05807ab ».

  Aucun intermittent d'allocation.
- `npm run verifier` : code 0 (« documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; recalages :
  1 lieu livré, 0 clé changée, toutes inscrites ; vérification : 231 fichiers, syntaxe correcte »).
