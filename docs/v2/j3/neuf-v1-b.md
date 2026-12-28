# Joueur neuf, lot V1 : Premier contact (second joueur)

Décision 148 (e), § 0.33 du cahier du J3. Ni le lieu ni son écran ne sont de moi. J'ai joué avant de lire le code de
Premier contact et avant de lire `neuf-v1.md` (le rapport du premier joueur neuf).
Copie propre : `git worktree add --detach /tmp/neuf-v1-b 7c6c177`, retirée à la fin.

**Verdict : renvoyé.** J'ai gagné une partie sur deux (partie 1, à 9:53), mais par la voie « ne lui laisse aucune
cellule », pas par la merci. J'ai compris *quoi* viser (la merci, puis un choix) mais pas *comment* faire monter la
pression : l'écran ne le dit nulle part (§ 4, défaut 1). La seule merci de mes parties est venue sans que je sache
pourquoi. J'y ai choisi Épargner, et rien n'a été épargné (§ 2.1 et § 3).

## 1. Comment j'ai joué

- **Page :** `index.html?mute&banc&campagne=1&lieu=contact&graine=G&vitesse=0&dpr=0.5&profil=1&f=0`. J'ai mis une séance
  de banc dans sessionStorage, puis rechargé la page pour ouvrir Premier contact.
- **Navigateur :** Chromium sans tête par Playwright, à 1400 × 966. Je l'ai piloté par un petit serveur HTTP à moi
  (clic, appui, glisser, molette, touche, avancer, capture). Ce serveur n'a aucun moyen de lire l'état du jeu : je n'ai
  décidé que sur les captures.
- **Temps :** il n'avance que par `window.__v2.avancer(s)`, comme dans les bancs. Après chaque geste, j'avançais de
  0,1 s, puis je prenais une capture. Entre deux gestes, j'avançais de 5 à 30 s, jamais plus de 30 s sans regarder une
  capture (outil Read). Cela fait 146 captures en jeu : 93 pour la partie 1, 53 pour la partie 2.
- **Rendu :** `profil=1&f=0` est un contournement pour SwiftShader. La peau est plus pauvre, mais les panneaux, les
  feuilles et les étiquettes sont les mêmes. Je n'ai pas mesuré de temps (conteneur à 4 cœurs partagés, sous charge).
- **Aveux.** Je ne suis pas un joueur tout à fait vierge :
  1. Avant de jouer, j'ai lu le § 0.33 (décisions 147 à 150) et le § 0.34 (151 et 152) du cahier. Le § 0.33 (148 a)
     dit en toutes lettres « 6 pas de pression de suite contre une voisine du cœur d'Azur, ou le siège après la brèche
     coupée ». Je savais donc qu'un « siège » existe. L'écran, lui, ne me l'a jamais dit.
  2. Le rapport JSON de l'auteur du lot était joint à ma tâche.
  3. Après avoir joué, pour le diagnostic du § 3 seulement, j'ai utilisé une copie de mon serveur qui lit l'état
     (`page.evaluate`) et une sonde au niveau de la logique. Aucune des deux n'a servi pendant les parties 1 et 2.

## 2. Les parties

### 2.1 Partie 1 (graine 1) : gagnée à 9:53, « Objectif tenu », par zéro cellule

Ce que l'écran m'a dit au départ ([p1-00](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-00-titre.jpg), carte de titre « Dévorer ou
épargner ? » sur l'Objectif) :

- l'Objectif : « Épargner ou dévorer : mets son cœur à ta merci (pression 0 sur 6) · ou ne lui laisse aucune cellule
  (reste 40) · Temps restant 10:00 · À 0:00, le lieu est perdu » ;
- la ligne du début (`contact.debut`, `src/interface/textes/acte1.js:454`, citée ici depuis le code) : « Azur, la rivale, vit derrière l'anneau. Elle peut te mordre et te délier.
  Mords-la jusqu'à son cœur : à ta merci, choisis Dévorer ou Épargner. »

**Ce que j'ai compris :** il faut mordre Azur jusqu'à son cœur, et la pression compte ces morsures.

**Ce qui m'a manqué ou trompé :**

- **Vers 1:48, le glisser.** Mon glisser depuis mon corps vers Azur a déplacé la vue au lieu de mordre
  ([p1-17](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-17-morsure-geste.jpg)). J'ai trouvé ensuite le chemin qui marche : toucher Azur, puis
  le bouton [Morsure], puis [Confirmer]. C'est le D7 du lot, encore ouvert.
- **Vers 3:29, l'étiquette.** J'ai touché l'étiquette « Azur » en croyant viser Azur. Le jeu a posé un Appel à cet
  endroit, et cela m'a coûté un jeton ([p1-45](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-45-clic-label.jpg)).
- **Vers 3:40, la Poussée.** Son aperçu donne un bilan chiffré, mais pas le nom de l'acte
  ([p1-51](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-51-poussee.jpg)). L'aperçu de la Morsure, lui, est nommé.
- **De 1:49 à 6:20, la pression.** J'ai confirmé plusieurs Morsures et des Poussées. L'Objectif est resté à « pression
  0 sur 6 » tout du long. Rien ne m'a dit pourquoi.
- **De 6:20 à 6:27, la merci.** La pression est passée de 0 à 6 en 5,6 s, sans geste de ma part (sorties de
  `__v2.avancer` : le pas s'est arrêté au tic 3861, sur la pause de la merci). L'écran a montré la Menace « À ta merci ·
  Azur à ta merci, encore 0:18 · Choisis Dévorer ou Épargner avant la fin. », la feuille « Le cœur d'Azur ne tient plus
  · 0:18 » et « Temps arrêté : choisis » ([p1-71](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-71-a-ta-merci.jpg)). Je ne savais pas ce que
  j'avais fait pour en arriver là. Mon corps avait fini par couper et entourer la zone d'Azur, mais l'écran ne disait
  pas que c'était la cause.
- **À 6:27, Épargner.** J'ai touché la carte Épargner. L'aperçu affichait « Épargner · + 27 − 18 − 43 ± 0 = − 34 · 15
  meurent · 12 tombent [Confirmer] » ([p1-72](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-72-epargner.jpg)). J'ai confirmé. Une capture
  0,1 s plus tard ([p1-73](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-73-confirme-epargner.jpg)) :
  - la Menace avait disparu ;
  - l'Objectif était revenu à « pression 0 sur 6 (reste 46) » ;
  - aucune annonce, aucune carte de fin.

  Trois secondes plus tard : « Pertes − 42 » et « Appels libres : 2 »
  ([p1-76](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-76-apres3s.jpg)). La feuille d'Azur disait encore « Humeur − 10 »
  ([p1-78](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-78-tap-azur.jpg)). Azur n'avait donc pas été épargnée, et rien ne me l'a dit.
- **De 6:40 à 9:53, la fin.** Faute de mieux, j'ai continué à mordre et à pousser. Le reste est tombé à 19 à 9:33
  ([p1-90](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-90-t9m33.jpg)), puis à 0. Carte de fin : « Objectif tenu · Durée 9:53 · Pic de
  cellules : 349 · Azur est épargnée, ou n'a plus de cellule. » ([p1-91](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-91-fin.jpg)). La carte
  ne dit pas laquelle des deux voies j'ai prise. Je n'ai su qu'en lisant le code (§ 3) que c'était la seconde.

### 2.2 Partie 2 (graine 2) : perdue, « Temps écoulé », reste 19

- **De 0:00 à 2:08.** J'ai placé deux Appels et trouvé un flocon. J'ai ouvert la feuille d'Azur : « 11 cellules »,
  alors que l'Objectif disait « reste 82 » ([p2-08](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-08-feuille.jpg)). Puis j'ai fait une Morsure.
  Son aperçu est bien nommé ([p2-09](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-09-apercu.jpg)).
- **Vers 3:25, l'étiquette encore.** J'ai touché l'étiquette « Azur », et le jeu a posé un Appel
  ([p2-18](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-18-tap-etiquette.jpg)).
- **À 4:02, une Morsure sans jeton.** Le bandeau disait « Appels libres : 0 ». J'ai touché Azur, puis [Morsure]. L'aperçu
  complet est venu, avec [Confirmer] ([p2-22](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-22-morsure-0jeton.jpg),
  [p2-23](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-23-conf-0jeton.jpg)). J'ai confirmé. Une seconde plus tard, il n'y avait ni épingle ni
  message ([p2-24](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-24-apres-1s.jpg)). Avec un Appel au même état, le jeu demande « Remplacer
  quelle épingle ? ».
- **De 4:02 à 4:10, l'épingle perdue.** J'ai levé une épingle, puis refait la Morsure. Cette fois, elle a été posée
  ([p2-29](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-29-conf.jpg)). À 4:10, l'épingle de Morsure n'était plus là et le bandeau disait
  « Appels libres : 1 », sans aucun message ([p2-30](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-30-t4m10.jpg)).
- **De 4:10 à 5:10, un toucher pris par mon corps.** J'ai touché le cœur d'Azur à un endroit que mon corps recouvrait. Le
  jeu a ouvert la feuille de mon Artère ([p2-31](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-31-appel.jpg)). Mon clic suivant a ouvert un
  aperçu sans nom : « + 14 − 8 − 2 ± 0 = + 4 · 7 meurent · 51 tombent »
  ([p2-36](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-36-apercu.jpg)). Je ne savais pas quel acte j'allais confirmer. J'ai annulé avec
  Échap.
- **Vers 6:25, la Poussée.** L'épingle disait « Cible : Morsure sur Azur · âge 2:05 »
  ([p2-42](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-42-epingle.jpg)). J'ai lancé une Poussée, dont l'aperçu n'avait pas de nom
  ([p2-43](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-43-poussee.jpg)). Après elle, l'épingle de Morsure avait disparu
  ([p2-44](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-44-t6m50.jpg)).
- **De 8:05 à 9:20.** Le reste est passé de 32 à 19, alors que presque aucun bleu n'était visible
  ([p2-50](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-50-t8m55.jpg)). Je ne savais plus où mordre.
- **À 10:00, la défaite.** « Temps écoulé · Durée 10:00 · Pic 295 · Azur n'a été ni épargnée ni dévorée. · Pour
  gagner : mets son cœur à ta merci, puis choisis. ». Sous-titre : « La bleue tient toujours sa part de la boîte. »
  ([p2-52](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-52-t9m45.jpg)). La carte répète le but, mais pas le moyen.

En tout, j'ai confirmé 5 Morsures et 1 Poussée. La pression est restée à 0 pendant les 10:00 de la partie.

### 2.3 Bilan du joueur, avant toute lecture

| Question | Réponse de l'écran |
|---|---|
| Quoi viser ? | Compris : la merci, puis Dévorer ou Épargner ; ou zéro cellule. |
| Comment faire monter la pression ? | **Pas compris.** La bulle et le conseil disent « mords » ; mordre n'a jamais fait monter la pression. |
| Pourquoi la merci est-elle venue en partie 1 ? | Pas compris. Rien n'a été annoncé avant la Menace. |
| Mon Épargner a-t-il marché ? | Non, et sans message. Je l'ai su par l'Humeur restée à − 10. |
| Comment ai-je gagné ? | Je ne le savais pas : la carte de fin dit « épargnée, ou n'a plus de cellule ». |

## 3. L'Épargner de la partie 1 : ce qui est établi et ce qui ne l'est pas

Après la partie, j'ai lu `src/logique/lieux/objectifs.js:179` :

```js
if (az === null || az.n === 0 || az.etatJ2.epargnee === true) { issue = 1; progres = 1000; }
```

Si l'Épargner avait pris, la partie aurait été gagnée au pas suivant, avec la carte « Tu as épargné Azur. »
(`victoireLieu`, `src/interface/textes/fins.js`). Elle ne l'a pas été. La victoire de 9:53 vient donc de `az.n === 0`.

**Reproduction contrôlée (copie de diagnostic, graine 1).** J'ai mené la partie par l'automate à l'écran jusqu'à la
merci (tic 2871). J'ai pris la feuille ([diag-01](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/diag-01-feuille.jpg)) et l'aperçu « Épargner ·
+ 23 − 16 − 5 ± 0 = + 2 · 9 meurent · 0 tombent [Confirmer] » ([diag-02](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/diag-02-apercu.jpg)). Puis
j'ai refait ma suite exacte : carte, `avancer(0.1)`, [Confirmer], `avancer(0.1)`, `avancer(1)`. Résultat : gagnée au
tic 2880, « Objectif tenu · Durée 4:48 · Tu as épargné Azur. » ([diag-04](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/diag-04-1s.jpg)). J'ai
refait la même suite après [Rejouer] : gagnée de même au tic 2880.

**Sonde au niveau de la logique** (politique à l'écran avec le sort Épargner, par ses gestes ; commande lancée de
`/tmp/neuf-v1-b`, sous charge) :

```
node .../scratchpad/neuf-b/sonde/epargner.mjs epargner 1-3
{"graine":1,"ticMerci":2572,"epargnee":2581,"humeurApres":3,"issue":{"etat":"gagne","cause":"objectif","tic":2580},...}
{"graine":2,"ticMerci":2882,"epargnee":2941,"humeurApres":3,"issue":{"etat":"gagne","cause":"objectif","tic":2940},...}
{"graine":3,"ticMerci":3272,"epargnee":3301,"humeurApres":3,"issue":{"etat":"gagne","cause":"objectif","tic":3300},...}
```

**Conclusion.** Épargner, fait par l'écran, gagne le lieu. L'échec de ma partie 1 est **non reproduit**. J'ai tenté de
rejouer la partie 1 commande par commande, mais le rejeu a divergé d'un tic vers le tic 1116, et la merci n'est jamais
revenue. J'ai abandonné.

**Hypothèse (non prouvée).** L'en-tête de `src/logique/traiter.js` dit : « une ligne dont le cœur est mort […] est
libérée, avec merciLeve si la merci était active », et `traiter` refuse « pas à merci » (14) sans cœur vivant à merci.
L'aperçu de p1-72 annonçait « 15 meurent · 12 tombent » autour du cœur. Si le cœur visé est mort au pas où j'ai
confirmé, la commande a été refusée (14). Or ce refus n'est pas annoncé : `RAISONS_ANNONCEES` ne couvre que les
raisons 21 à 32 (`src/interface/textes/acte2.js:223`). Cela collerait avec ce que j'ai vu : Menace levée, aucun
message. Je ne l'ai pas prouvé.

## 4. Après lecture : l'écran ou la règle ?

J'ai lu `traiter.js`, `objectifs.js`, `regle.js`, `trame.js` (`ecrireVoies`), `contact.json`, `commandes.js`,
`controle.js`, `hud.js`, `textes/acte1.js`, `textes/fins.js` et `textes/acte2.js`, puis `lot-v1.md` et `neuf-v1.md`.

| Incompréhension | Écran ou règle | Pourquoi |
|---|---|---|
| Mordre ne fait pas monter la pression | **Écran, et un peu la règle** | La règle a deux voies (en-tête de `traiter.js`). La première demande une force nette des miennes plus grande que la tenue, contre une voisine du cœur ; l'auteur la mesure presque jamais atteinte (`lot-v1.md` § 1.2 : politique naïve 0 merci sur 10). La seconde, le siège, compte un pas quand la brèche est coupée (`brecheC = 1`) et qu'aucune cellule d'Azur ne touche un flocon non vide. L'écran ne nomme ni la brèche ni les flocons. La bulle (`acte1.js:454`) et le conseil (`acte1.js:458`) disent « mords ». |
| La pression passe de 0 à 6 en 5,6 s sans geste | **Écran** | C'est la voie du siège : 6 pas de suite, 1 par seconde. Le compteur est le même (`VO_PAS`), mais rien ne dit que c'est un siège ni ce qui le tient. |
| Épargner confirmé, rien n'arrive | **Non reproduit** ; s'il s'agit du refus 14, **écran** | Le refus « pas à merci » est muet (§ 3). La règle qui lève la merci à la mort du cœur peut être juste, mais le joueur doit le lire. |
| Morsure sans jeton : aperçu, [Confirmer], puis rien | **Écran** | Dans `controle.js`, le cas `'morsure'` lance l'aperçu sans regarder `libres()`. La logique refuse « aucun jeton » (`commandes.js:317`), et ce refus n'est pas annoncé. |
| Aperçus sans nom (Poussée, Rétracter, Trancher) | **Écran** | `nomActeFantome` (`hud.js`) ne nomme que mordre, dévorer et épargner. |
| Toucher le cœur d'Azur ouvre mon Artère | **Écran** | Mon corps recouvre l'endroit, et la sélection le prend en premier. |
| L'étiquette « Azur » n'est pas une cible | **Écran** | Toucher l'étiquette pose un Appel. |
| « 11 cellules » sur la feuille, « reste 82 » à l'Objectif | **Écran** | La feuille compte les cellules vues ; l'Objectif lit `VO_RESTE = az.n`, cachées comprises (D4 du lot). |
| La carte de victoire ne dit pas la voie | **Écran** | `victoireLieu` sait si le choix a été fait ; sinon elle prend la phrase générique « Azur est épargnée, ou n'a plus de cellule. » |
| La carte de défaite ne dit pas le moyen | **Écran** | `POUR_GAGNER.contact` = « mets son cœur à ta merci, puis choisis. » |
| Le glisser déplace la vue | **Écran** | D7 du lot, toujours ouvert. |
| Épingle de Morsure disparue à 4:10 | **Non établi** | Je n'ai pas cherché la cause. Le défaut est l'absence de message. |
| La Poussée a pris l'épingle de Morsure | **Règle**, observation | Je ne le compte pas comme défaut. |

## 5. Les textes (compétence ux-copy)

Contexte : joueur neuf, au milieu d'une partie de 10:00 ; le temps est arrêté pendant la merci. Ton du jeu :
tutoiement, phrases courtes, un peu de récit. Contraintes : le panneau Objectif fait environ 280 px de large et coupe
déjà « (pression 6 sur 6) » sur deux lignes ([p1-71](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-71-a-ta-merci.jpg)).

### 5.1 Objectif

Texte actuel : « Épargner ou dévorer : mets son cœur à ta merci (pression 0 sur 6) · ou ne lui laisse aucune cellule
(reste 47) · Temps restant 3:33 · À 0:00, le lieu est perdu. »

**Texte recommandé**

- **Titre :** Mets Azur à ta merci, puis choisis
- **Moyen :** Coupe la brèche et prive-la de flocons : 6 s de suite (0/6)
- **Ou :** ou tue toutes ses cellules (reste 47, cachées comprises)
- **Pied :** Temps restant 3:33 · À 0:00, le lieu est perdu.

**Autres textes possibles**

| Option | Texte | Ton | Pour quand |
|---|---|---|---|
| A | « Coupe la brèche et prive-la de flocons : 6 s de suite (0/6) » | Direct | Le siège est la voie voulue (9 mercis sur 10 de la politique à l'écran, `lot-v1.md` § 1.2). |
| B | « Pèse sur son cœur, ou assiège-la : brèche coupée, sans flocon (0/6) » | Complet | Le directeur veut nommer les deux voies (refus de D6). |
| C | « Assiège Azur 6 s : brèche coupée, sans flocon (0/6) » | Court | Le panneau doit tenir sur une ligne. |

**Pourquoi.** « Pression » est un mot de règle, et l'écran ne dit pas ce qui la fait monter. Le joueur lit « mords » et
mord. Le texte doit donner le geste : couper la brèche et priver Azur de flocons. Il doit aussi donner l'unité :
« 6 s de suite », pas « 6 ». Enfin, « reste 47 » doit dire qu'il compte aussi les cellules cachées, sinon il dément
la feuille.

### 5.2 Menace à la merci

Texte actuel : « À TA MERCI · Azur à ta merci, encore 0:18 · Choisis Dévorer ou Épargner avant la fin. »

**Texte recommandé :** « À TA MERCI · Azur est à ta merci · 0:18 · Choisis Dévorer ou Épargner : les deux gagnent le
lieu. Sinon, elle se relève. »

| Option | Texte | Ton | Pour quand |
|---|---|---|---|
| A | « Azur est à ta merci · 0:18 · Les deux choix gagnent le lieu. » | Rassurant | Premier lieu, joueur qui hésite. |
| B | « Azur est à ta merci · 0:18 · Choisis, sinon elle se relève. » | Urgent | Lieux suivants. |
| C | « Azur plie · 0:18 · Dévore-la ou épargne-la. » | Récit | Si le jeu veut moins de mots de règle. |

**Pourquoi.** « Avant la fin » ne dit pas ce qui arrive après. Le joueur doit aussi savoir que les deux choix gagnent :
la feuille ne le dit pas, et j'ai hésité.

### 5.3 Feuille Dévorer / Épargner

Texte actuel : titre « Le cœur d'Azur ne tient plus · 0:18 » ; ligne « Azur : 32 cellules · Trésor 0 S · Humeur − 10 » ;
carte Dévorer « Toute Azur meurt en lysat. Le laborantin qui t'observe le saura : Vigilance + 4, il interviendra plus
tôt. » ; carte Épargner « Son Humeur passe de − 10 à + 3 : plus haute, plus elle te ménage. Tes Morsures sont levées ;
elle reviendra. »

**Texte recommandé**

- **Titre :** Azur est à ta merci · 0:18
- **Ligne :** Azur : 32 cellules vues sur 47 · Humeur − 10
- **Dévorer :** Tu gagnes le lieu. Azur meurt en lysat. Le laborantin le voit : Vigilance + 4.
- **Épargner :** Tu gagnes le lieu. Azur vit ; son Humeur passe de − 10 à + 3. Tes Morsures sur elle sont levées.
- **Message si le choix est refusé (nouveau) :** « Trop tard : le cœur d'Azur ne tient plus à ta merci. Remets-la à ta
  merci pour choisir. »

| Option | Texte (carte Épargner) | Ton | Pour quand |
|---|---|---|---|
| A | « Tu gagnes le lieu. Azur vit ; son Humeur passe de − 10 à + 3. » | Clair | Par défaut. |
| B | « Elle vit et s'en souviendra : Humeur + 3. Tu gagnes le lieu. » | Récit | Si l'Humeur est déjà connue du joueur. |
| C | « Gagne le lieu en l'épargnant (Humeur + 3). » | Bouton | Si la carte devient un bouton. |

**Pourquoi.** Le titre doit garder le même mot que la Menace (« à ta merci »), et non une seconde formule. Chaque carte
doit commencer par l'issue (« Tu gagnes le lieu »), puis donner le prix. Un refus doit dire ce qui s'est passé,
pourquoi, et quoi faire : c'est la règle des messages d'erreur, et c'est ce qui m'a manqué en partie 1.

### 5.4 Cartes de fin

Textes actuels : en victoire sans choix, « Azur est épargnée, ou n'a plus de cellule. » ; en défaite, « Azur n'a été
ni épargnée ni dévorée. · Pour gagner : mets son cœur à ta merci, puis choisis. »

**Texte recommandé**

- **Victoire par zéro cellule :** « Azur n'a plus de cellule. »
- **Victoire par choix :** « Tu as épargné Azur. » / « Tu as dévoré Azur. » (déjà en place pour Épargner).
- **Défaite :** « Azur n'a été ni épargnée ni dévorée. Pour gagner : coupe la brèche et prive-la de flocons 6 s ; à ta
  merci, choisis. Ou tue ses 19 dernières cellules. »

| Option | Texte (défaite) | Ton | Pour quand |
|---|---|---|---|
| A | « Pour gagner : coupe la brèche et prive-la de flocons 6 s, puis choisis. » | Conseil | Par défaut. |
| B | « Il lui restait 19 cellules. Coupe la brèche pour l'assiéger. » | Bilan | Si la partie a été proche. |
| C | « Ta pression n'a jamais dépassé 0 sur 6. Coupe la brèche pour l'assiéger. » | Diagnostic | Si la pression est restée nulle, comme dans ma partie 2. |

**Pourquoi.** Une carte de victoire doit dire ce qui s'est passé, pas lister deux possibilités. Une carte de défaite
doit donner le moyen, pas répéter le but : « mets son cœur à ta merci » était déjà affiché pendant 10:00, et ne m'a pas
aidé.

### 5.5 Notes pour la traduction

- « À ta merci » est une locution. En anglais, « at your mercy » marche ; dans d'autres langues, il faut un équivalent,
  pas un mot à mot.
- Le même mot doit servir partout : « à ta merci » dans l'Objectif, la Menace, la feuille et les cartes. Le jeu dit
  aujourd'hui aussi « le cœur ne tient plus ».
- Gardez le tutoiement et l'espace insécable avant « : ». Gardez le vrai signe moins (−) dans « − 10 ».
- « 6 s » est une durée de jeu (6 pas). Si une langue compte en « pas », gardez le même mot que le compteur.
- Prévoyez 30 % de texte en plus, surtout dans le panneau Objectif, qui coupe déjà en français.

## 6. Défauts reproductibles

| # | Gravité | Fichier | Constat | Reproduction | Attendu |
|---|---|---|---|---|---|
| 1 | bloquant | `src/interface/textes/acte1.js` (454, 458, 159 à 167) | Rien à l'écran ne dit comment faire monter la pression ni ce qu'est le siège. La bulle et le conseil disent « mords ». | Graine 2, 10:00 de jeu : 5 Morsures, 1 Poussée, pression 0 tout du long ([p2-52](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-52-t9m45.jpg)). Graine 1 : 0 → 6 en 5,6 s sans geste ([p1-71](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-71-a-ta-merci.jpg)). | Une ligne « moyen » dans l'Objectif (§ 5.1) et un conseil qui nomme la brèche et les flocons. C'est le D6 du lot, que l'auteur a refusé et qui est chez le directeur. |
| 2 | majeur | `src/interface/controle.js` (cas `'morsure'`), `src/interface/textes/acte2.js:223` | Avec 0 Appel libre, [Morsure] donne l'aperçu et [Confirmer], puis rien : ni épingle ni message. Le refus « aucun jeton » n'est pas annoncé. | Graine 2, « Appels libres : 0 », toucher Azur, [Morsure], [Confirmer], avancer 1 s ([p2-22](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-22-morsure-0jeton.jpg), [p2-24](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-24-apres-1s.jpg)). | La question « Remplacer quelle épingle ? », comme pour l'Appel, ou un bouton grisé avec la raison. |
| 3 | majeur | `src/interface/hud.js` (`nomActeFantome`) | Les aperçus de la Poussée, de Rétracter et de Trancher n'ont pas de nom. | Toucher un tronçon, [Poussée] ([p1-51](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-51-poussee.jpg), [p2-43](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-43-poussee.jpg)) ; aperçu sans nom « … 51 tombent » ([p2-36](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-36-apercu.jpg)). | Chaque aperçu commence par le nom de l'acte, comme « Épargner · … ». |
| 4 | majeur | `src/interface/textes/acte2.js:223` (`RAISONS_ANNONCEES`) | Les refus 14 (« pas à merci ») et « aucun jeton » ne sont pas annoncés. Un choix à la merci peut donc échouer sans message. | Lecture du code (raisons 21 à 32 seulement). Le cas de ma partie 1 (p1-72 à p1-78) est **non reproduit** (§ 3). | Un message qui dit ce qui s'est passé, pourquoi et quoi faire (§ 5.3). |
| 5 | mineur | `src/interface/textes/fins.js` (`VICTOIRES.contact`) | La victoire par zéro cellule dit « Azur est épargnée, ou n'a plus de cellule. » | Graine 1, gagner par zéro cellule ([p1-91](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-91-fin.jpg)). | « Azur n'a plus de cellule. » |
| 6 | mineur | `src/interface/textes/fins.js` (`POUR_GAGNER.contact`) | La carte de défaite répète le but sans donner le moyen. | Graine 2, laisser finir le temps ([p2-52](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-52-t9m45.jpg)). | § 5.4. |
| 7 | mineur | feuille d'Azur et Objectif (D4) | La feuille dit 11, 44 ou 37 cellules ; l'Objectif dit reste 82, 83 ou 66. | Graine 2, toucher Azur ([p2-08](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-08-feuille.jpg)). | « 11 cellules vues sur 82 », ou « reste 82, cachées comprises ». |
| 8 | mineur | sélection (`src/interface/controle.js`) | Toucher le cœur d'Azur sous mon corps ouvre la feuille de mon Artère. | Graine 2, entre 4:10 et 4:45 ([p2-31](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-31-appel.jpg)). | La rivale passe avant mon propre tronçon quand le toucher tombe sur son cœur. |
| 9 | mineur | étiquettes de la scène | L'étiquette « Azur » n'est pas une cible : la toucher pose un Appel et prend un jeton. | Graine 2 vers 3:25 ([p2-18](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-18-tap-etiquette.jpg)) ; graine 1 vers 3:29 ([p1-45](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-45-clic-label.jpg)). | Toucher l'étiquette sélectionne Azur. |
| 10 | mineur | épingles | Une épingle de Morsure disparaît sans message. | Graine 2, de 4:02 à 4:10 ([p2-29](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-29-conf.jpg) → [p2-30](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-30-t4m10.jpg)). | Une ligne qui dit pourquoi l'épingle est levée. |
| 11 | mineur | `src/interface/controle.js` (D7) | Glisser depuis mon corps vers Azur déplace la vue. | Graine 1 vers 1:48 ([p1-17](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-17-morsure-geste.jpg)). | Le glisser part du corps quand il commence dessus. D7 du lot, encore ouvert. |

## 7. Corrections de l'auteur vérifiées

| Point | Verdict | Constat |
|---|---|---|
| Aperçu de la Morsure nommé (M2) | tenu | « Morsure · … » ([p2-09](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-09-apercu.jpg), [p2-22](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-22-morsure-0jeton.jpg)). |
| Épingle « Morsure sur Azur » (m1) | tenu | « Cible : Morsure sur Azur · âge 2:05 » ([p2-42](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p2-42-epingle.jpg)). |
| Jeton de Morsure compté une fois (m2) | tenu | Le bandeau a montré deux cases pendant les deux parties. |
| `__v2.avancer` arrêté à la pause de la merci | tenu | Arrêt au tic 3861 (partie 1) et au tic 2871 (diagnostic). |
| Feuille Traiter fermée à la levée de la merci (M1) | non vérifiable | Je n'ai jamais laissé une merci se lever. |
| Légende de la Lentille hors de la feuille (m3) | tenu | Légende en bas à droite, sans chevauchement ([p1-52](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-52-solidite.jpg)). |
| Épargner par l'écran gagne le lieu | tenu en contrôle ; non reproduit pour ma partie 1 | § 3 : diagnostic gagné au tic 2880 (deux fois), sonde gagnée graines 1 à 3. |
| Gagner avant 10:00 | tenu | Partie 1, 9:53 ([p1-91](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/j3/captures/neuf-v1-b/p1-91-fin.jpg)). |
| Objectif compris sans lire le code | non tenu | Je n'ai connu le siège que par le cahier, jamais par l'écran. |

## 8. Verdict

**Renvoyé.** J'ai gagné une partie avant 10:00, mais par zéro cellule, sans comprendre comment mettre Azur à ma
merci. Le défaut 1 est bloquant : c'est le même que celui du premier joueur neuf. Les défauts 2 à 4 font qu'un geste
confirmé peut ne rien faire, sans un mot. Le reste est mineur.

## 9. Captures

Toutes sous `captures/neuf-v1-b/`, à 1400 × 966, en JPEG (qualité 82) :

- Partie 1 : `p1-00-titre`, `p1-17-morsure-geste`, `p1-45-clic-label`, `p1-51-poussee`, `p1-52-solidite`,
  `p1-71-a-ta-merci`, `p1-72-epargner`, `p1-73-confirme-epargner`, `p1-76-apres3s`, `p1-78-tap-azur`, `p1-90-t9m33`,
  `p1-91-fin`.
- Partie 2 : `p2-08-feuille`, `p2-09-apercu`, `p2-18-tap-etiquette`, `p2-22-morsure-0jeton`, `p2-23-conf-0jeton`,
  `p2-24-apres-1s`, `p2-29-conf`, `p2-30-t4m10`, `p2-31-appel`, `p2-36-apercu`, `p2-42-epingle`, `p2-43-poussee`,
  `p2-44-t6m50`, `p2-50-t8m55`, `p2-52-t9m45`.
- Diagnostic : `diag-01-feuille`, `diag-02-apercu`, `diag-04-1s`.
