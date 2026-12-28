# Joueur neuf, lot V1 : Premier contact

Décision 148 (e), § 0.33 du cahier du J3. Ni le lieu ni son écran ne sont de moi. J'ai joué avant de lire le code.
Copie propre : `git worktree add --detach /tmp/neuf-v1 0912212`, retirée à la fin.

**Verdict : renvoyé.** J'ai perdu trois parties sur trois. J'ai compris *quoi* viser, la merci, mais pas *comment* y
arriver. Une seule merci est venue, et j'y suis arrivé par une piste que l'écran ne donne pas (§ 3).

## 1. Comment j'ai joué

- **Page :** `index.html?mute&banc&campagne=1&lieu=contact&graine=G&vitesse=0&dpr=0.5&profil=1&f=0`, avec une
  séance `seanceBanc` dans sessionStorage puis un rechargement. Seul le lieu dans l'adresse ouvre Éveil.
- **Navigateur :** Chromium sans tête par Playwright, à 1400 × 966. Je l'ai piloté par un petit serveur HTTP à moi
  (clic, appui, glisser, molette, touche, avancer, capture). Il n'a aucun moyen de lire l'état du jeu : je n'ai décidé que
  sur les captures.
- **Temps :** il n'avance que par `window.__v2.avancer(s)`, par pas de 1 à 30 s, comme dans les bancs. J'ai regardé
  (outil Read) au moins une capture toutes les 30 s de jeu : 132 captures en tout.
- **Rendu :** `profil=1&f=0` est un contournement pour SwiftShader. Sans lui, une capture prend de 50 à plus de 590 s ;
  avec lui, environ 0,1 s (conteneur, 4 cœurs partagés, sous charge). La peau est plus pauvre, mais les panneaux, les
  feuilles et les étiquettes sont les mêmes.
- **Aveu :** le rapport JSON de l'auteur du lot était joint à ma tâche, et il nomme « le siège » et la brèche coupée. Je
  ne suis donc pas un joueur tout à fait vierge. Je n'ai pensé à couper Azur dans la brèche qu'en me souvenant de ce
  rapport. L'écran ne m'y a pas conduit (§ 2.1, à 3:58).

## 2. Les parties

### 2.1 Partie 1 (graine 1) : perdue, « Temps écoulé », reste 9

Ce que l'écran m'a dit au départ ([p1-02](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p1-02-debut.jpg)) :

- L'Objectif : « Épargner ou dévorer : mets son cœur à ta merci (pression 0 sur 6) · ou ne lui laisse aucune cellule
  (reste 40) · À 0:00, le lieu est perdu ».
- À 0:01, la bulle : « Azur, la rivale, vit derrière l'anneau. Elle peut te mordre et te délier. Mords-la jusqu'à son
  cœur : à ta merci, choisis Dévorer ou Épargner. »

**Ce que j'ai compris :** il faut mordre Azur jusqu'à son cœur, et la pression mesure ces morsures.

**Ce qui m'a trompé :**

- **1:24, le glisser.** Mon glisser depuis le corps vers Azur a souvent déplacé la vue au lieu de mordre (quatre essais
  sur cinq). Le bord du corps où commencer est mal défini à la souris.
- **1:24, l'aperçu de Morsure.** Quand le glisser marche, la barre affiche « + 23 − 8 − 1 ± 0 = + 14 · 2 meurent ·
  0 tombent [Confirmer] », avec une marque rouge sur *mes* cellules
  ([p1-21](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p1-21-morsure-bouton.jpg)). Le mot Morsure n'y est pas. J'y ai lu une coupe de ma propre
  veine et j'ai annulé deux fois. La carte des gestes ne parle de [Confirmer] que pour la Lame.
- **Le nombre de cellules.** La feuille d'Azur dit « 6 cellules » quand l'Objectif dit « reste 92 ». Plus tard, elle dit
  65 contre 81 ([p1-29](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p1-29-feuille.jpg)), puis 50 contre 57. Je ne savais pas lequel croire.
- **3:38, l'épingle de Morsure.** L'épingle posée par [Morsure] sur le cœur d'Azur s'ouvre en « Cible : sol · âge 0:44 »
  ([p1-33](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p1-33-epingle.jpg)). Je ne la distingue pas d'un Appel. « Remplacer quelle épingle ? » ne
  montre lui aussi que des épingles « sol ».
- **3:58, la pression.** Après deux Morsures confirmées et une Poussée, la pression reste à 0 sur 6. **Rien à l'écran ne
  dit ce qui la fait monter.**
- **La Lame.** Armée et tirée en travers du cordon bleu, elle ne marque que mes cellules (« 5 meurent · 3 tombent »).
  Plus tard, toucher le cœur d'Azur a ouvert une autre feuille, « Artère d'Azur · longueur 40 … [Trancher] »
  ([p1-45](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p1-45-trancher.jpg)). Je ne l'ai vue qu'une fois. Une fois confirmée, rien de visible.
- **Lentille Solidité.** Les textes s'y chevauchent (« ton Artère s 1 pouls »), et la feuille Pouls recouvre la carte de
  la lentille ([p1-48](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p1-48-lentille.jpg), [p1-49](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p1-49-pouls.jpg)).
- **Les logements d'Appels.** Ils passent de 4 à 3, puis à 2 (vers 5:19), sans aucun message.

**La fin.** Mon corps s'est installé dans la brèche et sur le flocon de l'anneau, et Azur a fondu de 97 à 9 en
4 minutes, trop tard. La carte de fin ([p1-80](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p1-80-carte-fin.jpg)) dit : « Temps écoulé · Pic de
cellules : 164 · Azur n'a été ni épargnée ni dévorée. · Pour gagner : mets son cœur à ta merci, puis choisis. » Le
sous-titre : « La bleue tient toujours sa part de la boîte. » Elle répète l'objectif sans dire le remède.

### 2.2 Partie 2 (graine 2) : perdue, « Temps écoulé », reste 3

Mon plan, tiré de la partie 1 (et du rapport, voir l'aveu) : aller tout de suite à la brèche et au flocon de l'anneau,
couper l'artère d'Azur et l'affamer.

- **0:00.** Deux touchers sur le sol ne posent rien, sans message. Après 1 s de jeu, les mêmes touchers posent les
  épingles ([p2-01](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p2-01-debut.jpg)). C'est peut-être un effet du banc (vitesse 0, première trame pas
  encore prise) ; je ne l'ai pas vérifié en jeu réel.
- **4:48.** Pression 1 sur 6, pour la première fois. Le flocon de l'anneau est épuisé (cercle pointillé), le cœur
  d'Azur est hors de l'anneau, mon corps est dans la brèche. Aucun message ne dit pourquoi la pression monte.
- **4:18.** Pression 6 sur 6 ([p2-24](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p2-24-0518.jpg)). Une carte rouge « À TA MERCI · Azur à ta
  merci, encore 0:02 · Choisis Dévorer ou Épargner avant la fin. » La feuille « Le cœur d'Azur ne tient plus · 0:02 ·
  [Temps arrêté : choisis] » avec ses deux cartes, Dévorer et Épargner. **L'écran de merci est clair.**
- **Ma faute.** Mon pas de 30 s a sauté la fenêtre de 18 s. En jeu réel, le temps s'arrête à la merci :
  `src/interface/controle.js:578` appelle `if (vitesse > 0) basculerPause();`. Au banc, avec vitesse 0, rien ne
  s'arrête, et `__v2.avancer` avance quand même. C'est une faute de méthode de ma part, pas un défaut du jeu. J'aurais dû
  passer au pas d'une seconde dès que la pression a quitté 0. L'auteur l'écrit aussi (écart 2 de lot-v1.md).
- **3:48, après la fenêtre** ([p2-26](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p2-26-feuille-choix.jpg), montage
  [m5](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/m5-merci.jpg)) :
  - la carte « À ta merci » a disparu et la pression est retombée à 0 ;
  - mais la feuille reste ouverte, à « 0:00 », et dit toujours « Temps arrêté : choisis » alors que le temps tourne ;
  - j'ai touché Épargner : un aperçu « + 10 − 8 − 2 + 1 = + 1 · 8 meurent · 0 tombent [Confirmer] » est venu, je l'ai
    confirmé ([p2-28](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p2-28-confirme.jpg)), et rien ne s'est passé, sans aucun message de refus.
- **La fin.** La pression n'est jamais revenue au-dessus de 0. La carte de fin ([p2-34](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p2-34-fin.jpg))
  est la même qu'en partie 1, avec un pic de 170.

### 2.3 Partie 3 (graine 2 rejouée) : perdue

J'ai rejoué les gestes de la partie 2 pour revoir la fenêtre au pas d'une seconde. La partie a divergé dès la Morsure
(épingle posée ailleurs), et la pression est restée à 0. Reste 38 à 0:18, pic 166. Je ne compte pas cette partie parmi
les deux demandées : elle n'apprend rien de neuf.

## 3. Bilan du joueur

- **Ce que j'ai compris de l'objectif.** Il y a deux voies : mettre son cœur à ta merci, ou ne lui laisser aucune
  cellule. La merci ouvre un choix, Dévorer ou Épargner. C'est clair dès 0:01.
- **Ce qui m'a manqué.** *Comment* monter la pression. L'écran pousse à mordre (la bulle « Mords-la jusqu'à son cœur »,
  le conseil « Glisse depuis ton corps jusqu'à Azur : une Morsure »). Mordre n'a jamais fait bouger la pression, en
  six Morsures sur deux parties. La seule montée est venue après une coupe dans la brèche et le flocon de l'anneau
  épuisé, et rien ne l'annonçait.
- **Ce qui m'a trompé.** L'aperçu de Morsure sans son nom ; l'épingle de Morsure qui s'affiche « Cible : sol » ; les deux
  nombres de cellules ; la feuille de merci qui reste ouverte après la fin et accepte un choix qui ne compte pas.

Le critère « gagner une partie et comprendre l'objectif sans lire le code » n'est pas tenu.

## 4. Après lecture : l'écran ou la règle ?

J'ai lu ensuite lot-v1.md, `src/logique/traiter.js`, `src/logique/coupe.js` (brèche), `src/interface/controle.js` et
`src/interface/textes/acte1.js` et `fins.js`.

**Ce que fait la règle** (`traiter.js`, l. 3-12 et 98) :

- **La pression par contact.** Elle compte 1 par pas quand, près du cœur d'Azur, la force nette du joueur dépasse la
  tenue. lot-v1.md mesure que le naïf qui suit l'écran n'y arrive jamais : 0 merci sur 10, compte maximal 1 sur 6.
- **Le siège** (décision 86 a). Un pas compte aussi quand deux conditions sont réunies :
  - le joueur a coupé une cellule d'Azur dans la brèche de l'anneau (`etatJ2.brecheC`, `coupe.js:269-275`) ;
  - Azur est assiégée : aucune de ses cellules n'est sur un flocon dont la réserve n'est pas vide (`assiegee`,
    `traiter.js:57`).

  C'est ce que j'ai fait en partie 2 (Trancher, puis le flocon de l'anneau épuisé), et c'est la voie des 9 mercis sur 10
  de la sonde de l'auteur.

| Incompréhension | Cause | Pièce |
|---|---|---|
| Ne pas savoir comment monter la pression | **Écran** d'abord : le siège (VO_SIEGE, `trame.js:547`) est dans la trame mais pas à l'écran, et la bulle comme le conseil disent « mords ». **Règle** aussi : la voie par Morsure n'aboutit pas (naïf 0 sur 10). C'est D2 et D3 de lot-v1.md. | `textes/acte1.js:159, 166-167, 454, 458` ; `traiter.js:98` |
| La fenêtre de merci sautée | **Mon outil** : au banc, vitesse 0, pas de pause (`controle.js:578`) | — |
| Feuille de merci ouverte après la fin, choix confirmé sans effet ni refus | **Écran** : rien ne ferme la feuille `traiter` quand la merci est levée (`merciLeve`), et `case 'devorer': case 'epargner':` (`controle.js:727-729`) lance la commande sans tester `aMerci`. La logique la refuse (refus 14, « pas à merci », `traiter.js:18`), mais je n'ai vu aucun message. | `controle.js:567-579, 727-729` |
| Aperçu de Morsure sans le mot Morsure | **Écran** | barre d'aperçu (hud) |
| Épingle de Morsure « Cible : sol » | **Écran** | feuille d'épingle |
| Feuille « 6 cellules » contre Objectif « reste 92 » | **Écran et trame** : VO_RESTE compte aussi les cellules non révélées (D4 de lot-v1.md) | `trame.js` (VO_RESTE) |
| Glisser depuis le corps qui déplace la vue | **Écran** (seuil de départ du glisser à la souris) | `controle.js` |
| Logements d'Appels qui changent sans message ; chevauchements de la Lentille Solidité | **Écran** | hud |

## 5. Les textes (compétence ux-copy)

Ce sont des propositions de textes neufs, à décider par le directeur. Je ne les ai pas mises dans le code. Une
proposition demande d'afficher VO_SIEGE : c'est D3 de lot-v1.md, déjà au directeur.

### 5.1 Objectif

- **Aujourd'hui :** « Épargner ou dévorer : mets son cœur à ta merci (pression n sur 6) / ou ne lui laisse aucune
  cellule (reste n) / À 0:00, le lieu est perdu. »
- **Problème :** il dit le but, pas le moyen. « Pression » n'est défini nulle part.
- **Proposé :**
  - « Mets le cœur d'Azur à ta merci (pression n sur 6) »
  - « Pour la presser : coupe-la dans la brèche ☐ · prive-la de flocons ☐ »
  - « ou ne lui laisse aucune cellule (reste n) »
  - « À 0:00, le lieu est perdu. »

  Les deux cases se cochent par les bits VO_BRECHE et VO_ASSIEGEE de la trame. « Épargner ou dévorer » passe à la merci,
  où il sert.

| Option | Texte de la ligne du moyen | Ton | Pour |
|---|---|---|---|
| A | Pour la presser : coupe-la dans la brèche ☐ · prive-la de flocons ☐ | consigne | le panneau, avec l'état |
| B | Coupe sa veine dans la brèche, puis prends-lui ses flocons. | consigne | une bulle ou un conseil sans état |
| C | Assiège-la : brèche coupée, flocons pris. | bref | le portrait (823 px) |

### 5.2 Bulle du début (`contact.debut`)

- **Aujourd'hui :** « … Mords-la jusqu'à son cœur : à ta merci, choisis Dévorer ou Épargner. »
- **Problème :** elle pousse vers la voie qui ne marche pas pour un débutant.
- **Proposé :** « Azur vit derrière l'anneau. Coupe sa veine dans la brèche et prends-lui ses flocons : son cœur cédera.
  Alors, choisis Dévorer ou Épargner. »

### 5.3 Menace à la merci

- **Aujourd'hui :** « À ta merci · Azur à ta merci, encore 0:18 · Choisis Dévorer ou Épargner avant la fin. »
- **Constat :** c'est clair. Seul défaut : « avant la fin » ne dit pas ce qui arrive après.
- **Proposé :** « Azur à ta merci · 0:18 » puis « Choisis en bas : Dévorer ou Épargner. À 0:00, elle se relève. »

### 5.4 Feuille Dévorer / Épargner

- **Constat :** le titre, la ligne et les deux cartes sont clairs ([p2-24](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1/p2-24-0518.jpg)).
- **À changer :**
  - Quand la merci est levée, la feuille doit se fermer, ou dire « Trop tard : Azur s'est relevée. » au lieu de
    « 0:00 · Temps arrêté : choisis ».
  - Une carte touchée hors merci ne doit pas montrer d'aperçu à confirmer.
  - Le badge « Temps arrêté : choisis » pourrait devenir « Pause : choisis, puis reprends », qui dit aussi comment sortir.
  - L'aperçu qui suit le toucher d'une carte devrait nommer l'acte : « Épargner Azur · … [Confirmer] ».

### 5.5 Carte de fin (perdue par le temps)

- **Aujourd'hui :** « Temps écoulé · Azur n'a été ni épargnée ni dévorée. · Pour gagner : mets son cœur à ta merci, puis
  choisis. »
- **Problème :** « Pour gagner » répète l'objectif, il ne donne pas le remède.
- **Proposé :** « Pour gagner : coupe Azur dans la brèche et prends-lui ses flocons ; son cœur cédera, puis choisis. »
- **Si une merci a eu lieu sans choix :** « Son cœur a cédé à 4:18, mais tu n'as pas choisi à temps. » C'est le cas de ma
  partie 2. Il faudrait que la carte lise l'événement `merciLeve`.

### 5.6 Petits textes

- **Barre d'aperçu de Morsure :** « Morsure · + 23 − 8 − 1 ± 0 = + 14 · 2 meurent · 0 tombent [Mordre] ».
- **Feuille d'une épingle de Morsure :** « Morsure sur Azur · âge 0:44 » au lieu de « Cible : sol ».
- **Logements d'Appels qui changent :** une ligne au carnet, « Un logement d'Appel en moins : … » (la cause est à
  décider, je ne la connais pas).

## 6. Défauts reproductibles

| Gravité | Défaut | Reproduction | Attendu |
|---|---|---|---|
| bloquant | Rien à l'écran ne dit comment monter la pression ; la bulle et le conseil disent « mords », ce qui n'aboutit pas | Graine 1 ou 2, suivre la bulle : 4 Morsures confirmées, pression 0 sur 6 jusqu'à 0:00 | Une ligne du moyen (siège : brèche, flocons), § 5.1 et § 5.2 |
| majeur | Feuille de merci ouverte après la fin, avec « 0:00 · Temps arrêté : choisis » ; Épargner y montre un aperçu, et [Confirmer] ne fait rien sans message | Graine 2, merci à 4:18 ; en jeu réel, [Jouer] sans choisir, attendre 18 s, toucher Épargner puis [Confirmer] | Feuille fermée, ou « Trop tard », et aucun acte proposé hors merci |
| majeur | L'aperçu de Morsure ne nomme pas la Morsure et marque mes cellules ; je l'ai pris pour une coupe | Graine 1, toucher Azur, [Morsure] | « Morsure · … [Mordre] » |
| mineur | Épingle de Morsure affichée « Cible : sol » | Graine 1, toucher l'épingle posée par [Morsure] | « Morsure sur Azur » |
| mineur | Feuille d'Azur et Objectif donnent deux nombres de cellules (6 contre 92) | Graine 1 à 8:36, toucher Azur | Un seul compte, ou deux mots différents (D4) |
| mineur | Glisser depuis le corps à la souris : déplace la vue (4 essais sur 5) | Graine 1 à 1:24, glisser de (880,522) vers Azur | Le glisser part du corps visible |
| mineur | Lentille Solidité : textes chevauchés ; la feuille Pouls couvre la carte de lentille | Graine 1, Lentille deux fois, puis Pouls | Pas de chevauchement |
| mineur | Logements d'Appels de 4 à 2 sans message | Graine 1, vers 5:19 | Une ligne qui le dit |
| outil | `__v2.avancer` traverse la pause de merci au banc (vitesse 0) | Banc vitesse 0, avancer 30 s à pression 5 | Le banc s'arrête à la merci, ou le dit |

## 7. Captures

Elles sont sous `captures/neuf-v1/`, à 1400 × 966, en JPEG :

| Capture | Ce qu'elle montre |
|---|---|
| p1-02 | début |
| p1-21 | aperçu de Morsure |
| p1-29 | feuille d'Azur |
| p1-33 | épingle « sol » |
| p1-45 | Trancher |
| p1-48, p1-49 | Lentille et Pouls |
| p1-80 | carte de fin |
| p2-01 | début de la partie 2 |
| p2-24 | merci |
| p2-26 | feuille à 0:00 |
| m5-merci | montage, avant et après la fenêtre |
| p2-28 | Épargner confirmé sans effet |
| p2-34 | carte de fin |

Les 132 captures, le pilote et les notes de jeu sont restés hors du dépôt.
