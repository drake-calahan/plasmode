# Lot T3-2 : un bras se rend par le bout (décision 242 b du cahier du J3)

Tête du code : `claude/t3-2`, avec v2 (3333e0ca, sortie 25) et T2b-10 (a5ad778b).

**En bref.** En ligne, [Rétracter] sur une forme (Tronc, Pont, Artère…) cassait le bras 139 fois sur 156 : il fondait partout à la fois, sa racine lâchait, et le reste mourait avec son sucre. L'aperçu annonçait 7 057 S en tout ; le corps en perdait 931.
Avec ce lot, aucun bras n'est rompu par l'ordre, et le corps reçoit 7 146 S pour 6 938 annoncés. Deux joueurs neufs sur trois l'avaient payé : 56 S promis et 61 perdus, 63 promis et 95 perdus.

## 1. Ce qui change pour le joueur

- **Un bras se rend du bout vers le cœur**, dans tous les lieux, quelle que soit la façon de le désigner. Une cellule attend que celles qui sont plus loin soient parties : son sucre passe de proche en proche jusqu'au corps.
- **On peut rendre un seul côté.** Quand le cœur a avancé, le même Tronc passe devant et derrière lui.
  - Touché loin du cœur, [Rétracter] ne rend que ce côté. La feuille le dit : « Ton cœur est sur ce bras : [Rétracter] ne rend que le côté touché. »
  - L'aperçu aussi : « Rétracter : 22 cellules te rendent 18 S en 18 s, de ce côté de ton cœur ».
  - Touché contre le cœur, le bouton n'est pas là, et la feuille dit où toucher : « Ton cœur est là. Pour rendre un côté de ce bras, touche-le plus loin de lui. » Avant, il manquait sans un mot.
- **L'aperçu ne promet plus le sucre d'une part coupée du cœur.** Elle fond, mais rien n'en revient : il annonce 0 S.
- **L'aperçu ne commence plus par « Pertes : 3 S de plus ».** Ce nombre se lisait comme une perte à chaque pouls, et contredisait les 18 S rendus. C'était la chair qui brûle en fondant (un cinquième du bras) pendant le premier pouls, déjà ôtée des 18 S.
- **Il prévient quand le bras te nourrit** : « Ce bras te nourrit : ton Revenu baissera. » Rien quand il ne mange pas.

![L'aperçu d'un seul côté, au dédale, à 823 × 707](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t3-2/dedale-un-cote-823.jpg)

## 2. La borne

« Sur 200 parties, aucune rupture causée par l'ordre, et le sucre rendu à 10 % près de l'aperçu, 95 fois sur 100. »

Cinq lieux, 40 graines chacun, 3701 à 3740. Le joueur scripté joue jusqu'à un tic tiré au sort ; un doigt touche alors une cellule du corps, et [Rétracter] part. Les deux jeux reçoivent le même ordre au même tic. Cinq parties sur 200 n'ont rien trouvé à rendre.

| | en ligne | T3-2 | borne |
|---|---|---|---|
| bras rompus par l'ordre, sur 156 désignés par leur forme | 139 | **0** | 0 |
| rendu à 10 % près de l'aperçu, sur ces 156 | 10 | **154** | |
| le même compte avec les 39 bras morts, sur 195 | 49 (25 %) | **193 (99 %)** | 95 % |
| sucre annoncé, au total des 156 | 7 057 S | 6 938 S | |
| sucre rendu, au total | −931 S | **7 146 S** | |
| tombé au sol | 8 222 S | 22 S | |
| temps pour que tout ait fondu, en médiane | 14,6 s | 16,2 s | |

- « Rendu » : ce que la fonte a recyclé, moins ce que les cellules mortes ont laissé au sol. Il est négatif en ligne, parce qu'une cellule coupée laisse aussi tomber le sucre qu'elle transportait.
- L'annonce baisse un peu de 7 057 à 6 938 S : 22 des 156 ordres ne prennent plus qu'un côté du cœur, et deux parts étaient déjà coupées.
- Les 39 bras morts, désignés par une cellule, partaient déjà par le bout (T2b-1b) : rien n'y change.
- **Les deux qui manquent.** À Carmin, graine 3734, une rivale a usé le bras pendant qu'il fondait : 42 S annoncés, 26 rendus. C'est juste, la règle n'y touche pas. Au dédale, graine 3704, la partie finit avant les 18 s : il n'y a rien à mesurer.

### La seconde ligne : « ton Revenu baissera »

Mesurée sur les mêmes 200 parties, un pouls après la fin de la fonte, avec l'ordre contre sans l'ordre. 194 bras se mesurent ; 125 mangeaient quand l'ordre est parti. Relevé [t32-termes](releves/t32-termes.jsonl).

| la ligne | juste | borne | |
|---|---|---|---|
| « ton Revenu baissera » | **123 fois sur 125** (98 %) | 95 % | gardée |
| « ton gain baissera » | 115 sur 125 (92 %) | 95 % | écartée : l'Entretien et les Pertes bougent aussi |
| un nombre, tiré de ce que le bras mange à cet instant, à 2 S près | 56 sur 125 (45 %) | 90 % | écarté |
| un nombre, joué sur 24 s au lieu de 6, à 2 S près | 122 sur 125 (98 %) | 90 % | à T3-3 : l'aperçu doit continuer en arrière-plan, comme celui de la Morsure |

Le nombre joué sur 24 s n'est juste que si le joueur ne fait rien d'autre pendant ce temps.

## 3. Ce que la mesure a corrigé

1. **42 S au sol à Premier contact (graine 3729).** Une cellule d'Azur prenait un coin du bras, la diagonale se fermait, et une cellule n'avait plus pour voisine que son égale. Mortes au même tic, la seconde ne léguait à personne. À rang égal, celle qui n'a plus d'appui part maintenant d'abord.
2. **Une part déjà coupée du cœur** (Premier contact 3723, dédale 3724) : l'aperçu annonçait 10 S, il n'en revenait rien.
3. **« De ce côté de ton cœur seulement » sur un bras d'un seul côté.** Sa racine, à deux pas du cœur, comptait pour un autre côté. La phrase était fausse ; vue par l'essai, avant la page.
4. **La phrase du côté ne paraissait jamais** : l'aperçu ne l'écrivait pas dans la trame.
5. **« Pertes : 3 S de plus » n'était pas un effet par pouls**, comme l'écran le laissait croire. Vu en vérifiant ce que ce nombre compte, avant d'écrire « 3 S de moins par pouls », qui aurait été faux.
6. **La sonde lisait l'aperçu du bras entier** quand un seul côté partait. Le premier relevé donnait 171 justes sur 195 ; il était faux, il est remplacé.

## 4. Les autres lieux

- **200 journaux des six lieux**, rejoués dans la version en ligne et dans celle-ci : 195 au bit près. Les 5 autres sont à Carmin, où le joueur scripté rend un bras : tout est pareil jusqu'à ce tic. L'une des cinq, perdue avant, court encore à la fin du journal ; les quatre autres courent encore dans les deux. Relevé [t32-ident](releves/t32-ident.jsonl).
- **Suivre l'écran**, sur la tête réunie avec T2b-10 (cd6b2c67), contre lui seul : 140 parties sur 140 pareilles. À Premier contact, graines 1 à 40, qui suit les ordres proposés gagne 36 fois, qui n'en suit aucun 34, qui suit la Lame 36. Au Détour, graines 1 à 20 : 19. Rejoué contre 6b858f06, où la Lame a changé : les mêmes 140 parties, au même tic. Relevé [t32-suivre](releves/t32-suivre.jsonl).
- **La borne, rejouée sur cette tête réunie** (T2b-10 change Premier contact) : 0 bras rompu par l'ordre sur 155, 193 justes sur 195, 7 035 S annoncés et 7 245 rendus.

- **Les cartes de la pioche.** L'expert de l'arène rend des bras : leurs chiffres et leurs planches changent. Refaits sur les mêmes 240 parties (run 52122184346) ; 14 parties seulement sont restées pareilles. Seize planches sur vingt-deux changent. Vu par la CI, pas par moi : les six lieux n'y suffisaient pas.

## 5. Ce qui n'est pas dans ce lot

Laissés à T3-3, pour ne pas retarder la sortie :
- le nombre de la seconde ligne, qui l'ouvre ;
- le conseil du cul-de-sac. Il est écrit (`dedale.culDeSac.conseil`) et ne paraît pas ; d'autres annonces passent devant, la cause exacte n'est pas trouvée ;
- l'aperçu de la Lame qui annonce le second cœur à naître. Ce qu'on sait : il naît au bout de 180 tics, dans une part déliée de 30 cellules ou plus, qui touche un flocon non vide ;
- à 390, « Aucun Appel : ton corps attend… » couvre la première ligne de l'aperçu de [Rétracter], comme celui du cœur.

**Une réserve.** Sur les 69 bras qui ne mangent pas eux-mêmes, 13 font quand même baisser le Revenu de plus de 2 S par pouls, jusqu'à 13. L'écran n'en dit rien, comme avant.

Les rivales, l'expert et les automates ne disent pas quelle cellule ils touchent : ils rendent la forme entière, comme avant, mais par le bout.

## 6. Les essais, les sondes et les relevés

- Essais neufs, vus échouer avant leur code : `rendre-bout-t32` (9), `rendre-ecran-t32` (5). `sondes-t32` relit les relevés.
- Essais d'avant changés, leur forme d'avant citée dans le fichier : `rendre` (J2-06 : des rangs au lieu de 1 partout), `branche-t2b1b`, `controle-j2` et `offres-155` (la cellule touchée part avec la forme) ; `branche-t2b1b` et `mots-208` (la phrase de l'aperçu). Aucun sauté. Puis `hud-j2` (décision 92 d) : il porte en dur les chiffres d'une carte de la pioche, Maillée ; sa table refaite les change, la CI l'a vu, pas moi. Recalculés depuis le relevé des 240 parties ; aucune autre valeur d'arène n'est écrite en dur dans `tests/`.
- « Coupe ici » était barré par les quatre coins de ce que la phrase du bas désigne : le commit 9db3afab de T2b-17 est pris ici, avec son essai.
- `tools/sondes/mutations-t32.mjs` : **40 sur 40 prises**. Deux avaient d'abord survécu (P9 et F2) ; leurs essais sont resserrés.
- Mutations d'avant dont le motif a changé, refaites et prises : E18 et E20 de `mutations-t2b1b`, M12 de `mutations-t2b4`, et F5 de `mutations-t2b1b` pour la phrase neuve ; K3 de `mutations-157`, et B4, B18, B19 de `mutations-t2b9`, dont T2b-10 a déplacé le code (relevé [t32-mutations-refaites](releves/t32-mutations-refaites.jsonl)).
- Sonde : `tools/sondes/rendre-t32.mjs`, relevé [t32-rendre](releves/t32-rendre.jsonl).
- Coût, contre T2b-10 seul, à Premier contact en pleine mêlée, douze paires sur trois graines : un tic coûte 1,006 fois celui d'avant (de 0,998 à 1,017), lire la trame 1,000 fois (de 0,970 à 1,026). Relevé [t32-cout](releves/t32-cout.jsonl).

| fichier | quoi |
|---|---|
| `logique/rendre.js` | les rangs de toute branche, le côté touché, l'aperçu |
| `logique/branche.js` | `pasDuCoeur`, `coteDuCoeur`, `RAYON_COEUR` = 2 pas |
| `logique/croissance.js` | `retenir` : à rang égal, celle qui n'a plus d'appui d'abord |
| `jeu/fantome.js` | l'aperçu lit la règle au lieu de la refaire ; champ 45, k2 à 1 quand un seul côté se rend, y à 1 quand le bras mange (`docs/v2/trame.md`) |
| `interface/branche.js`, `controle.js` | la cellule touchée de la forme, gardée avec la feuille |
| `interface/hud.js`, `textes/ordres.js` | les quatre phrases ; l'aperçu de [Rétracter] ne donne plus les quatre termes du premier pouls |
| `assets/pioche/`, `tools/pioche-cartes.mjs` | les chiffres et les planches des cartes, refaits |

Aucun champ neuf dans la trame, aucune clé de lieu.
