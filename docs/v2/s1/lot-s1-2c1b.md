# Tâche S1-2c1b du sprint S1 : la barre d'ordres sur la logique des ordres et sur la décision 163

Branche `claude/barre-ordres`, partie de 004957ee (S1-2c1 tenue). Trois fusions, dans l'ordre demandé : `origin/j3` (S1-2a2, Relier et Déplacer le cœur ;
décisions 159, 160, 162), `claude/viser-juste` (163, lot A), `claude/cause-juste` (163, lot B). Rien de neuf à l'écran : ni Relier, ni [Cœur], ni les
points de 164 (h) qui ne sont pas des conflits. Toutes les mesures sont prises **sous charge** (4 cœurs partagés, `nice -n 19`).

**En bref.** 18 conflits (7, 10 et 1), les deux règles gardées dans chacun. Le texte fusionné ne suffisait pas : trois règles tenaient chacune sur leur branche et se
contredisaient ensemble, sans aucun conflit de git. Elles sont accordées, essais d'abord.

| Ce qui se contredisait | Maintenant |
|---|---|
| [D'abord] ou [Tenir] armé, touché sur Azur, posait un Appel ou prenait un flocon là où un toucher au repos ouvre sa feuille | `rivaleVisee` (163 a) répond aussi à l'ordre armé, à sa bulle et à la croix : refus à sa place, l'ordre reste armé |
| La case [D'abord] acceptait un Appel seul, le bouton de la feuille le refusait (163 e) | une seule fonction, `refusDabord`, pour la case, F, le bouton et deux touchers ; la bulle dit « Un seul Appel : tout y va déjà » |
| Azur à merci en lambeaux (163 f à k) derrière un flocon qui prend le doigt avant elle (163 a) : l'automate à l'écran ne la traitait plus | il vise là où elle est la plus épaisse (164 a) |

## 1. Les commits

| Commit | Contenu |
|---|---|
| 7483cf8f | fusion de `j3` à 7fc2cf3b : 7 fichiers en conflit |
| 481ef9ff | fusion de `claude/viser-juste` à 47a1f115 : 10 |
| 1155836a | fusion de `claude/cause-juste` à a387f05f : 1, le registre |
| fe2a3cc4 | essai D2 de S1-2c1, rejoué sur la partie de son journal (§ 3) |
| 63c35dfc, 6377f260 | essais `barre-163`, vus échouer : 7 sur 8, puis 9 sur 11 |
| a4c2dc2c | code : la barre sous la décision 163 |
| b012a68c | mutations V1 à V15 |
| 23ab5818, 3314d9e2, 8c47b335 | 164 (a), l'automate : essai vu échouer, code, mutations V16 à V18 |
| 266c25e9 | essai `route-ecran-s2c1` refondu (§ 3) ; après lui, plus aucun code du jeu |
| b79ae72a, 43528bdd ; f6359faa, ae644831 | deux sondes remises d'aplomb, essai vu échouer puis code (§ 4) |

`j3` a avancé pendant la tâche (1cba65ad) : deux commits, un rapport, un registre, `modele.md` et deux relevés, aucun code. Ils ne sont pas repris ; ils entreront à la prochaine fusion.

## 2. Les conflits non évidents

**Fusion 1, `j3`.**

| Fichier | Les deux côtés | Choix |
|---|---|---|
| `route.js` | La barre calcule le corps relié dans des tampons repris (aucune allocation par image, D3) ; `j3` exporte `corpsRelie(vue)`, qui rend une liste, à `relier.js` et à la politique du Dédale | Les deux, un seul calcul : `corpsRelieDans(vue, t)` pour l'aperçu, `corpsRelie(vue)` en rend une **copie**, puisque ses deux lecteurs la gardent pendant que les tampons se reprennent |
| `tests/boutons-u1d` | L'aide de Premier contact : lignes de 161 d'un côté, [Déplacer le cœur] de 158 (e) de l'autre | Une liste, les deux formes d'avant citées |
| `tests/route-s1` | Un essai de D3 et six gardes de m4 au même endroit | Tous gardés |
| `mutations-s2a1` | Motifs A3 à A5 récrits par la barre ; A6 à A8 ajoutés par `j3` | Les huit, A4 sur le nouveau nom |

**Fusion 2, `claude/viser-juste`.**

| Endroit | Les deux côtés | Choix |
|---|---|---|
| `controle.js`, `mettreDabord` | 163 (e) refuse sur un Appel seul ; la barre envoie par `prioriser(numero)`, qui dit si l'ordre met ou ôte « d'abord » (D1) | Le refus d'abord, l'envoi de la barre ensuite |
| `controle.js`, « d'abord » promis à une cible neuve | La barre l'envoie quand l'épingle est posée ; 163 (e) le refuserait si elle est seule | Il part même seul : la bulle l'a promis, et un Appel peut suivre. C'est la seule exception à 163 (e) |
| `controle.js`, question ouverte et mot touché | 163 (c) ouvre ce que le mot nomme ; D2 dit qu'aucune question ne se perd | Le mot s'ouvre, la question est gardée et revient. Repris tel quel, le côté de 163 (c) la perdait |
| `controle.js`, survol au repos | 161 (b) : un ordre armé a sa bulle là ; 163 (c) : une carte tenue y reste | L'une ou l'autre fait taire la carte de lecture |
| `controle.js`, à chaque image | La carte tenue suit son lieu ; la question revient, la visée se refait | Les trois, dans cet ordre ; aucune ne lit ce que l'autre écrit |
| `ressenti.js`, mot d'une épingle | Plus haut au-dessus d'un jalon de Route ; ses arguments de 163 (c) | Les deux |
| `mutations-s1d` | G8 récrite par la barre, G9 par 163 (c) | Une de chaque côté |

**Fusion 3, `claude/cause-juste`.** Un conflit, le registre : l'union. Les fichiers que git a réunis seul (`trame.js`, `rivale.js`, `hud.js`, `ressenti.js`, les textes) ont été
relus des deux côtés. `livraisons-acte1.json` ne change pas : le vérificateur le trouve juste (« recalages : 1 lieu livré, 4 clés changées, toutes inscrites »).
`conduite: 1` reste à `contact.json`.

**Trois choix faits en accordant la barre** (a4c2dc2c), à confirmer :

1. *La croix du clavier lit aussi `rivaleVisee`.* Une cellule libre à moins de 2,25 cellules d'Azur ouvre donc sa feuille, au clavier comme à la souris. « Une seule fonction dit ce que vise un point. »
2. *Mais elle ne lit aucun mot*, ni une étiquette ni « Azur » : elle est dessinée sur une cellule, elle vise cette cellule (161 e). La souris, elle, lit les mots (163 c).
3. *« Seul » compte les Appels en route*, ceux que la trame ne montre pas encore : partis à la pause, ou en attente d'un jeton (160 a). Sans cela, deux Appels posés à la pause
   donnaient « Un seul Appel ».

## 3. Ce qui a cassé, et pourquoi

| Essai | Cause | Réponse |
|---|---|---|
| `ordres-s2c1`, six essais ; `corrections-s2c1`, un | Le banc n'avait qu'une épingle, et 163 (e) refuse « d'abord » sur un Appel seul | Une seconde épingle, à l'écart. Forme d'avant : la seule épingle 3. Décisions 161 et 163 (e) |
| `corrections-s2c1`, la question recouverte en vraie partie (D2) | L'essai attend qu'Azur tombe à merci dans le journal `j2-contact-g1`. Sous `conduite: 1` (162), elle n'y tombe plus, des tics 0 à 6 000 | L'essai rejoue la partie de son journal, sans la donnée `conduite` : les sept fenêtres de merci y sont celles d'avant, au tic près. Forme d'avant : le lieu livré |
| `route-ecran-s2c1`, le premier essai (vu à la CI : 2 au lieu de 1) | Il comptait sur l'unique épingle du banc | Il écrit maintenant son épingle lui-même. Les attentes ne changent pas |
| `automate-ecran-lieux-j2`, Premier contact à la graine 1 ; `victoires-v1`, la fumée de `merci-contact-v1` | **Pas la barre** : 163 A et B réunis, voir dessous | 164 (a), un essai vu échouer, puis le code |

**La partie perdue.** L'automate à l'écran perdait Premier contact au temps, graine 1. Rejoué à chaque étape : gagné au tic 2 940 après la première fusion et après la deuxième, perdu
après la troisième, et perdu de la même façon à 26807277, la réunion des deux lots 163 sans la barre. Azur tombe à merci au tic 2 921, en lambeaux ; sa première
cellule, (68, 36), est seule au bord d'un flocon libre, qui prend le doigt avant elle. La décision 164 (a) permet à l'automate de viser « la cellule la plus épaisse d'Azur au lieu de la première
(c'est ce que fait un œil) » : j'ai écrit cette phrase-là, et rien d'autre de 164. Quand Azur a un carré plein, rien ne change. La graine 1 est de nouveau gagnée au tic 2 940.

## 4. Les chiffres rejoués

| Quoi | Avant les fusions | Ici | Commande |
|---|---|---|---|
| Suite complète, CI, course 51669330041 à 266c25e9 (tout le code du jeu) | S1-2c1 : 3 220 sur 3 226, la dette | **3 387 sur 3 393** ; les six échecs sont la dette nommée (719, 720, 897, 899, 900, 3115), aucun intermittent. À b7f48930, course 51683131413 : **3 389 sur 3 395**, les mêmes six (le trésor y est 3117) | « Vérification » |
| Politique d'écran à Premier contact, graines 1 à 20 | 163 A : 19 sur 20 ; 163 B : 20 | **20 sur 20**, entre les tics 2 280 et 4 920 | `node tools/sondes/merci-contact-v1.mjs --graines 1-20 --joueurs ecran --json` ; `releves/s2c1b-ecran-contact.jsonl` |
| 163-2, les sept ordres ratés du joueur neuf, vraie page | 163 A : 7 sur 7 | **7 sur 7** | `VISER=rates node tools/conteneur.mjs tools/sondes/viser-163.mjs …` (lot-163a.md) |
| 163-1, un fil mince d'Azur, vraie page, 1400 × 966 | 163 A : 200 Morsures et 200 feuilles sur 200, 0 au sol nu | **200 et 200 sur 200, 0 et 0 au sol nu**. En plus, 49 points à un flocon ou à une épingle, qui passent avant elle (7 au lot 163 A) : les lots réunis, son fil n'est plus tout à fait le même à ce tic | `SCENES=0 VISER=points POINTS=200 …`, la même ; `releves/s2c1b-points.jsonl` |
| S1-18, gestes comptés, 1400 × 966 | Appel 1, D'abord 2, Tenir 2, Lame 3, Route de 3 en 5, de 4 en 6 | **les mêmes**, 52 ordres partis sur 52 (29 à Premier contact, 23 au Détour ; souris, doigt, clavier), 0 erreur de console | `LIEU=contact MODE=gestes …` (lot-s1-2c1.md) ; `releves/s2c1b-gestes.jsonl` |
| Mutations de la barre sous 163 | — | V1 à V18, **18 prises sur 18** | `node tools/sondes/mutations-s2c1.mjs <copie> --seules=V1,…` |
| Motifs de tous les outils de mutations | 50 outils | **54 outils, 1 483 motifs, 0 écart** | `for f in tools/sondes/mutations-*.mjs; do node $f . --verifier; done` |
| `J2-43 b`, `duelMiroir`, rouge à deux des cinq premières courses du lot (51663566906 : 69 320 octets pour 48 436 ; 51685149889 : 67 664), rejoué seul (164 e) | intermittent connu, rouge aussi sur `j3` (à 123beef6) et `claude/cause-juste` (à dd578fea) | **vert à chaque passe**, une après la première, trois après la seconde. Vert à 51683131413, même code | `node --test --test-name-pattern="J2-43 b" tests/perf-j2.test.mjs` |
| Fichiers d'essais touchés par un côté, joués ici | — | 55 fichiers entiers verts ; les trois qui ne l'étaient pas sont au § 3 ou dessous | `node --test tests/<fichier>.test.mjs` |
| `npm run verifier` | 248 fichiers | **256 fichiers**, code 0 | |

`ecran-allocations` perd ici douze de ses dix-sept essais au délai de 110 s par variante, machine chargée, comme au lot d'avant. Une variante perdue, lancée seule : 105,9 octets par redessin,
0 ramassage. La CI le joue entier, et le passe aux cinq courses.

**Deux sondes ne mesuraient plus ce qu'elles disent**, corrigées, essais vus échouer d'abord :

- `viser-163.mjs` (b79ae72a, puis 43528bdd) rejoue des pixels relevés sur une page sans barre. La barre prend le bas de l'écran, la carte est plus haute et plus petite, et le même pixel tombe deux ou trois
  cellules plus loin : 3 ordres sur 7. Le doigt est maintenant rendu au lieu que le joueur montrait. Les six Morsures tombent sur les cellules du lot 163 A, sauf une, sur sa voisine : (66, 40) pour (65, 41).
- `ordres-s2c1.mjs` (f6359faa, puis ae644831) comptait un Appel sans jeton libre : depuis la décision 162, le Scripté de Premier contact donne ses trois Appels dès l'ouverture, et chaque ordre neuf ouvrait la question. Elle en lève un
  avant de compter.

## 5. La vraie page

Chromium du conteneur, 1400 × 966, graine 1, à la souris. Une case, un ordre, la commande lue au journal. Console : **0 erreur** aux deux lieux.

| Lieu | Geste | Ce qui part |
|---|---|---|
| Premier contact | un toucher sur la carte | `appeler` |
| | [D'abord] sur ce seul Appel | rien ; bulle « Un seul Appel : tout y va déjà », l'ordre reste armé |
| | [D'abord] sur une cible neuve | `appeler`, puis `prioriser 2` |
| | [Tenir] sur son corps | `appeler`, ordre `tenir` |
| | [Route], deux jalons, [Envoyer], réponse à la question | `rappeler 3`, puis `appeler`, ordre `route` |
| | [Lame], un trait, [Confirmer] | `couper` |
| | [D'abord] sur le mot écrit au-dessus de l'épingle 2 | `prioriser 2` |
| | Azur visible, même point au repos, puis [D'abord] et [Tenir] armés | sa feuille ; puis aucune commande, les deux restent armés |
| Le détour | [D'abord] sur une cible neuve ; [Route], trois jalons | `appeler` et `prioriser 2` ; `appeler`, ordre `route` |

**Critique des 11 captures** (`docs/v2/s1/captures/s1-2c1b/`), toutes regardées. Les deux règles se lisent : le refus est à l'endroit touché, la case reste dorée. Ce qui ne va pas :

| Défaut | Gravité | Vue |
|---|---|---|
| Pendant « Remplacer quelle épingle ? », chaque épingle dit son numéro deux fois dès qu'une attend (« 2 » et « 2 · d'abord »). D'avant cette tâche | moyenne | contact-1400-3 |
| Le refus en haut de l'écran redit la bulle (164 h) | moyenne | contact-1400-1 |
| [D'abord] sur Azur dit « Rien à servir ici » et « D'abord vise une épingle ou une cible » : la raison, « Azur n'est pas une cible », n'est pas dite | moyenne | contact-1400-8 |
| « 3 S » s'écrit sur « d'abord », à la même épingle (164 h). Vu en rejouant 163-2, graine 13 à 2:09 ; pas de capture gardée | moyenne | — |
| « 3 · en attente » est posé sur un flocon entre deux jalons ; « Ton cœur ne reçoit rien » et « Rompu ici » s'empilent sur le corps | moyenne | contact-1400-4, -5 |
| Une bulle de première rencontre couvre une puce de la feuille d'Azur ; au Détour, elle couvre la Route et ses jalons (164 h) | moyenne | contact-1400-7, detour-1400-2 |

## 6. Pour la tâche suivante (S1-2c2)

- **Ouvrir [Relier]** : dans `ordres.js`, passer `ecrite` à vrai, écrire son `aide` et sa `viser(c)`. Sa place est déjà réservée, dès Le détour. `viser` reçoit maintenant deux entrées de plus : `rivale`, celle que vise
  ce point ou `null`, et `autres`, les Appels en route. Un bout de Relier sur Azur se refuse par `rivale`, pas par la cellule.
- **Ce que l'écran doit savoir de la règle** : `lot-s1-2a2.md`, § 8. L'aperçu est `apercuRelier` (`src/interface/relier.js`) ; il lit `corpsRelie(vue)`, qui alloue : l'appeler au changement de cellule, pas à chaque
  image. 164 (f) change la règle (l'Appel reste, « Passage ouvert ») : lire S1-2a3 avant d'écrire les mots.
- **164 (h) déjà vrai** : la case [D'abord] et le bouton gris. **Tout le reste de (h) reste à faire**, avec n1 et n2 de `contre-s1-2c1-b.md`, qui n'ont pas bougé.
- **Le banc des essais** (`tests/aides/ordres-s2c1.mjs`) a deux épingles, 3 et 9. Un essai qui veut un Appel seul l'écrit : `trame({ epingles: […] })`. `bancPartie` accepte `sans: ['conduite']`.
- **La réunion avec `claude/ordre-juste`** (164 a à e, vue à 1c865936). `git merge-tree` y donne neuf fichiers en conflit : `automates/ecran.js`, `controle.js`, `hud.js`, `intention.js`, `trame.js`, `jalon2.mjs`,
  `mutations-157.mjs`, `viser-163.mjs`, le registre. Trois ne se règlent pas en prenant les deux côtés :
  - *La visée de l'automate* : les deux branches l'ont écrite, avec le même diagnostic (graine 1, un éclat seul au bord d'un flocon). Garder **la leur**, `plusEpaisse` : elle s'écarte aussi du corps du joueur, ce que leur feuille à
    deux gestes demande. Retirer alors `mince` d'`auCoeurDe` et de `jalon2.mjs`, V16 à V18, et ramener l'essai « 164 (a) et I7 (90 c) » de `robot-ecran-j2` à la leur.
  - *Le toucher douteux* (164 a) passe par une seconde fonction, `toucherDouteux` : au repos, au clavier et sous une question. Leur branche n'a pas d'ordre armé : dire ce que lui et sa bulle font là, essai d'abord.
  - *Entrée* : ici elle vise à la croix quand un ordre est armé, là-bas elle suit le premier bouton de l'aperçu, « Appel jusqu'ici » si la Morsure est trop loin. Garder les deux.
- Deux défauts d'avant cette tâche, trouvés et non corrigés : l'aide de l'ordre armé laisse passer le toucher sous son texte (`.aideOrdre .dit`), l'ordre part vers une cellule qu'on ne voit pas ; et tant qu'aucun bouton de
  souris n'a été pressé, la bulle d'un ordre armé emploie l'aimant du doigt.

## 7. Au directeur

1. **Écart : un point de 164 (a) écrit ici.** La tâche demandait de ne rien écrire de neuf ; sans lui, la réunion des deux lots 163 fait perdre à l'automate une partie qu'il gagnait, et un essai de S1 échoue. Proposition : le
   garder ici jusqu'à la réunion, puis prendre `plusEpaisse` de `claude/ordre-juste` (§ 6).
2. **La croix et la peau d'Azur** (§ 2, choix 1). Proposition : garder. L'autre choix, la croix ne vise que sa cellule, rendrait un Appel possible au clavier là où la souris ouvre une feuille.
3. **[D'abord] ou [Tenir] touché sur Azur** : refus, l'ordre reste armé. Proposition de mots, avec (h) : « Azur n'est pas à servir : touche une épingle ou un flocon ».
4. **Un jalon de Route sur Azur** reste accepté, comme 161 (c) l'écrit : la Route ne lit pas `rivaleVisee`. Proposition : garder, une Route peut viser derrière elle.
5. **L'aide de l'ordre armé** : la traiter comme une plaque, où un toucher ne traverse pas. Même règle pour le survol : le genre est celui du pointeur qui survole.
6. **Le journal `j2-contact-g1`** date d'avant `conduite` : il ne montre plus une partie du lieu livré. Proposition : enregistrer une partie neuve où Azur tombe à merci, et y ramener l'essai D2.
7. **Le registre du J3** (`node tools/verif-j3.mjs --taches`) reste rouge, comme avant : 69 violations, contre 85 sur `j3` et 70 à 004957ee. Huit sont nouvelles : trois sont mes trois fusions (règle « fusion »), à excuser par une
   ligne du directeur comme en 129 (a) ; les cinq autres viennent des lots fusionnés. `--registre` est vert.

**Limites.** Vraie page en rendu logiciel, une graine. Le doigt et le clavier n'y ont été rejoués que par S1-18, à 1400 × 966 ; le portrait et 823 × 707, par les essais seuls. De 163-1, une scène
sur trois est rejouée, à une taille ; `visee.js` est, à l'octet près, celui du lot 163 A. Après b7f48930, dernière course citée, les commits ne touchent que ce rapport et un relevé. Aucun joueur neuf n'a essayé la barre avec la décision 163.
