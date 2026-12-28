# Lot T3-1 : au dédale, ton cœur va où tu le mets (décisions 230, 231, 239, 242, 243 et 245, cahier du J3, § 0.112 à § 0.127)

Tête du code : `claude/t3-1`, 38e23b10, avec v2 (44bfe19e, sortie 24).

**En bref.** En ligne, trois parties du dédale, trois perdues. Avec ce lot, quatre joueurs neufs, quatre victoires, avec 2:04, 3:38, 3:44 et 4:35 d'avance. « La route », qui ne lit que l'écran et le regarde une fois par minute, gagne 79 fois sur 80, contre 61 avant.
Le cœur s'envoie d'un coup jusqu'à la sortie, attend son corps au lieu d'oublier son ordre, et court dès qu'il a 2 S. L'écran dit combien de pas il reste, à quelle allure il va, et pourquoi.

## 1. Ce qui change pour le joueur

**Dans tous les lieux**
- **Un ordre du cœur ne tombe plus sans un mot** (230 b). Son bras se retire, la cible sort du corps : l'ordre reste. Il finit par « Ton cœur est arrivé. », par « Ton cœur s'arrête : plus de chemin. », ou par le joueur.
- **On l'envoie plus loin que son corps** (230 a, 231 a) : sur tout sol sans mur qu'un passage relie au corps, d'après ce que l'écran montre. Une rivale cachée n'y ferme rien et ne se trahit pas. Trait plein dans le corps, tirets au-delà. Au bout, « Ton cœur attend que ton corps avance ».
- **Coupé de son corps, il le dit** : « Ton cœur est coupé de ton corps. [Relier] : touche les deux bords du trou. », ou « Touche l'autre part pour la recoudre. » là où [Relier] ne peut rien. Avant, il disait attendre un corps qui n'arriverait jamais ; deux parties de Premier contact en sont mortes (§ 6).
- Un toucher à côté prend le sol relié le plus proche, à 24 px au plus (230 h).

**Au dédale**
- **Il court dès que son Trésor a 2 S** : un pas par seconde, 2 S le pas, même affamé. Dessous, un pas gratuit toutes les six secondes (clé de lieu `coeurCourt`, 230 c).
- **Rien ne part seul** (230 f) : Curiosité au plus bas au départ, [D'abord] et [Tenir] à la barre, usure à 300 tics. L'Appel droit n'y est pas : il y fait perdre (239, § 6).
- **L'Objectif dit ce qui compte** : « Encore 142 pas jusqu'à la sortie », puis l'allure et sa cause (243). Dans une partie jouée à la main à 823 × 707, dans cet ordre :
  1. « Cœur lent : ton bras prend le sucre. Il courra quand ton bras sera arrivé. »
  2. « Ton bras est arrivé : ton cœur va courir. »
  3. « Ton cœur court : 1 pas toutes les 2 secondes. »
  4. « Sorti dans 50 s »
  5. « Ton cœur court : 1 pas par seconde. »
- **L'heure de sortie** ne paraît que si le corps tient tout le chemin depuis cinq pouls (243, 2). Plus tôt, elle serait fausse (§ 3).
- **La feuille du cœur** dit la même chose, avec le choix et son prix : « [Garde Forte] : il va plus vite tout de suite, ton bras pousse moins. »
- **Au panneau Pouls**, chaque Garde dit ce qu'elle fait : « ton cœur d'abord », « partage », « ton corps d'abord ». Au téléphone aussi, pour les trois réglages (245).
- **Un seul compte de pas**, celui du chemin que le cœur suit (242 a, 4). Un joueur neuf lisait 97 à l'Objectif et 105 à la souris, au même instant.
- **Un prix jamais « gratuit » tant qu'il se calcule** : « 2 S par pas tant que ton Trésor en a, puis gratuit et lent ».
- Le cœur porte son signe, la sortie une flèche qu'aucun panneau ne couvre, et « N sur 10 » ne s'écrit que sur le site touché (230 e).
- **À 390, l'Objectif se plie** au premier ordre : « Encore 142 pas · 10:57 », puis « Cœur lent : ton bras prend le sucre ». Il garde sa moitié d'écran, à côté de la Menace (245). Un toucher le rouvre. « Sorti dans… » ne se lit que déplié.

![À 823, la cause et le choix](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t3-1/dedale-coeur-lent-823.jpg)
![À 390, l'Objectif plié](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t3-1/dedale-objectif-plie-390.jpg)

**Ailleurs, des phrases fausses** (230 g) : la lampe du dédale ne « brûle » plus rien ; le second cœur de Carmin porte son nom ; une carte sans planche n'affiche plus d'image cassée.

## 2. Les jugements, écrits avant toute mesure

| | borne | mesuré |
|---|---|---|
| 1. Scripté du dédale, graines 1 à 10 ; attendre | 10 sur 10 ; 0 sur 40 | 10 sur 10, et 10 sur 10 par sa Route ; 0 sur 40 |
| 2. « La route », un regard par minute, 3201 à 3280 | 56 sur 80, et mieux qu'avant par paires | **79 contre 61**, p = 0,00004 |
| 2. un regard par pouls | pas moins qu'avant | 79 contre 72, p = 0,039 |
| 3. trois joueurs neufs sur la vraie page | deux gagnent | **trois**, et rien n'est parti sans eux ; un quatrième, au doigt, gagne aussi |
| 4. les autres lieux | journaux au bit près, sauf là où un ordre tombait | 180 parties, 13 écarts, tous à Premier contact après un ordre tombé |

Un ordre de cœur par partie, aucun perdu (jugement 2, publié sans borne).

**Les durées annoncées** (230 d). À corps égal, erreur médiane 0, et 0 au 95e centile. Dans la partie jouée, où le corps change pendant la marche : médiane 0, et 35 % au 95e centile.

**Le coût** : le tic 1,001 fois celui d'avant, la lecture 0,995, les deux 1,006 ; quatre parties, places alternées.

## 3. La Garde, l'allure et l'heure (242, 243)

« La route », graines 3661 à 3700, un regard par minute, quatre façons de tenir la Garde.

| Garde | gagnées | contre Moyenne, par paires |
|---|---|---|
| Moyenne d'un bout à l'autre | 39 sur 40 | |
| Forte dès l'ordre du cœur | 40 | 8 s plus tôt, 25 fois sur 39 ; à huit minutes, 31 cellules et 30 S de moins |
| Faible | 40 | 64 s plus tard, jamais plus tôt |
| Moyenne, puis Forte quand le bras est à la sortie | 40 | **15 s plus tôt, 39 fois sur 39, sans rien coûter** |

Tant que le bras pousse, la Garde est un échange. Une fois le bras arrivé, Forte est toujours meilleure : le dire va à T3-3.

**Ce que l'Objectif dit est vrai.** Les mêmes 160 parties, l'écran relu à chaque trame ; elles finissent au même tic qu'avant ces phrases.

| phrase, à Garde Moyenne | vraie |
|---|---|
| « Cœur lent : ton bras prend le sucre » | 6 722 sur 6 766 |
| « Cœur lent : ton Trésor est presque vide » | 63 sur 63 |
| « Ton bras est arrivé : ton cœur va courir » | 42 sur 42 |
| « 1 pas toutes les 2 secondes » | 263 sur 265 |
| « 1 pas par seconde » | 363 sur 365 |

- **La cause aussi.** La Route levée à 2, 4 et 6 minutes, 40 parties chaque fois : le cœur va plus vite 120 fois sur 120 (22 pas contre 10, 28 contre 14, 35 contre 18).
- **L'heure**, à trente secondes près : 277 sur 282 à Garde Moyenne, 226 sur 228 avec Forte à l'arrivée, **443 sur 568 à Garde Faible** : l'allure y change souvent.
- **L'heure au rythme des dix derniers pouls ne se code pas** : fausse de 358 s à deux minutes, de 348 s à quatre, de 211 s à six. À deux et à quatre minutes, elle aurait dit « trop tard » dans 39 parties gagnées sur 39.

## 4. Les deux défauts du téléphone (245 a)

Le quatrième joueur neuf, à 390 × 844, a gagné parce qu'il a lu : [Garde Forte] prise, effet vu en dix secondes. Deux choses l'ont gêné.

- **Le panneau Pouls donnait les prix, jamais l'effet.** Il a payé « Fort » pour rien. Chaque réglage dit maintenant son prix sur une ligne et son effet sur deux, celui en cours et sous le verrou aussi. « par pouls » passe à droite de la ligne « en cours ». Le panneau ne prend qu'un pixel de plus, 269 au lieu de 268. À Carmin, où rien ne pousse seul, la Curiosité garde ses deux chiffres.
- **La Menace couvrait la ligne de l'allure** dès 6:00 : plié, l'Objectif prenait la largeur de son texte. Il garde sa moitié d'écran, et le texte passe à la ligne. Le panneau Pouls ouvert le plie aussi, le temps qu'il est là.

Vu sur la vraie page, graine 65, la Menace là, l'Objectif avec ses phrases les plus longues (px, de gauche à droite, puis de haut en bas) :

| taille | Objectif | Menace |
|---|---|---|
| 390 × 844, plié | 8 à 191, 124 à 217 | 199 à 382, 124 à 275 |
| 390 × 844, ouvert | 8 à 191, 124 à 336 | la même |
| 823 × 707 | 8 à 270, 8 à 160 | 8 à 270, 168 à 283 |
| 1400 × 966 | 12 à 312, 12 à 293 | 12 à 312, 304 à 483 |

À 823 et à 1400, le bas de l'Objectif est mesuré à chaque image, et la Menace se pose dessous. Quatre consoles vides.

![À 390, l'effet de chaque réglage, l'Objectif à côté de la Menace](https://raw.githubusercontent.com/drake-calahan/plasmode/c2386c434a2068ad48caf25b438f541a48dda9d2/docs/v2/s1/captures/t3-1/dedale-pouls-390.jpg)

**Reste** : à 390, la réponse d'un geste (« Aucun Appel : ton corps attend… ») se pose sur le bas des boutons [Lentille], [Pouls] et [pause], le temps qu'elle se lise. C'est ainsi depuis S1-1d.

## 5. Où le compte de pas n'est pas le même

- Avant l'ordre, l'Objectif dit le plus court chemin : 151 à la graine 7, puis 152 une fois l'ordre donné.
- Envoyé à un endroit encore dedans, sa flèche et sa feuille comptent jusque-là, l'Objectif jusqu'à la sortie.
- La barre sous l'Objectif garde le plus court chemin. Elle ne porte aucun nombre.
- Quand le corps change sous son trajet, un ou deux pas de plus ne se disent pas ; un détour se dit.

## 6. Questions ouvertes, et ce qui a été essayé

- **L'Appel droit au dédale** (230 f, retiré par 239) : il rompt le bras d'une cellule de large dans 46 parties gagnées sur 76, et dans 43 des 44 perdues. Une Route, une fois sur 117. Question close (243). Tout morceau détaché d'au moins cinq cellules s'est dit à l'écran, 456 sur 456.
- **Premier contact** : 3 parties gagnées de plus et 7 de moins sur 240 paires, p = 0,34. Aucun cœur pris par une rivale, avant comme après. Les sept rejouées n'ont pas de cause commune. Dans deux parties (Scripté 3575, écran 3616), le cœur est mort coupé d'un corps qu'il attendait, sans que l'écran le dise. Rejouées, elles le disent aux tics 3 136 et 4 084 ; les morts étaient aux tics 4 575 et 4 650.
- **La lampe** : 240 paires, aucun changement.
- **La carte au téléphone** perd de 12 à 62 px de diamètre, à cause des deux rangées de boutons : accepté.
- Les sites d'organe mûrissent plus tard au dédale : à la graine 1, le premier au tic 3 659 au lieu de 2 519. L'usure de la Morsure n'y a pas d'effet mesuré.
- Un joueur neuf a lu « 3 pas, 4 S, 10 s » pour 3 pas gratuits en 17,5 s. **Cause non trouvée.**
- `expert.js` borne encore ses pas par la moitié du Trésor : l'automate ne sait pas courir comme le joueur.
- Le compte du trajet s'écarte du vrai de 1 à 2 pas en médiane ; l'ancien, de 0 à 3 pour « la route », et de 12 chez un joueur neuf.

## 7. Les essais, les sondes et les relevés

- Essais neufs, vus échouer avant leur code : `ordre-coeur-t31`, `ordre-coeur-ecran-t31`, `coeur-court-t31`, `phrases-t31`, `reperes-t31`, `rien-seul-t31`, `objectif-plie-t31`, `coeur-coupe-t31`, `allure-t31`. `sondes-t31` relit les relevés.
- Essais d'avant changés, leur forme d'avant et la décision citées dans le fichier : ceux de 3de9762e, 8ae00058, 3b1c97d0 et 16e39bad, et l'aide `demande` de `fenetre-s1`. Aucun sauté.
- `tools/sondes/mutations-t31.mjs` : **157 sur 157 prises** : 146 sur la réunion, 11 pour 245 et la place du cœur. Huit avaient d'abord survécu parmi celles de 242 et 243, trois autres après elles ; leurs essais sont resserrés.
- Mutations d'avant dont le motif a changé, refaites et prises : 36, dont W17 et S10 de `mutations-t2b4` et T25 de `mutations-t2b3a`, que la CI de 42d95246 a trouvées sans leur motif (relevé [t31-mutations-refaites](releves/t31-mutations-refaites.jsonl)).
- Sondes : `route-t31` et l'automate `la-route`, `duree-t31`, `journaux-lieux`, `regles-t31`, `bras-t31`, `coeur-loin-t31`, `garde-t31`, `allure-t31`. Relevés : `releves/t31-*.jsonl`.
- Trouvé en jouant, pas par les essais : « Cœur lent » restait écrit derrière la carte de fin, le cœur sorti ; la ligne du carnet disait « Il ne bouge que si tu le mènes » pendant qu'il marchait.

| fichier | quoi |
|---|---|
| `logique/coeur.js`, `commandes.js` | la cible hors du corps, l'attente, les fins d'un ordre, le pas payé d'un affamé |
| `logique/trame.js`, `trame-format.js` | champ 60 `trajets` : `TJ_AU_DELA`, l'état « attend » (voir `docs/v2/trame.md`) |
| `logique/lieux/dedale.json` | les clés (voir `docs/v2/j3/recalages.md`) |
| `interface/allure.js` | neuf : l'allure, sa cause et l'heure |
| `interface/reperes.js` | neuf : le compte, la flèche de la sortie, le signe du cœur |
| `interface/vue-ecran.js` | `coeurAttendCorps`, `coeurCoupe`, `bornerTrajets` |
| `interface/hud.js`, `controle.js`, `ecran-j2.js` | l'Objectif, plié ou non ; la feuille ; le panneau Pouls |
| `interface/signes.js` | la place du signe de ton cœur ; le second cœur d'une rivale |

**Réunion de v2 (sortie 24).** Cinq conflits. Un seul de sens : le signe du second cœur d'une rivale garde sa souche (230 g) et son rang (232 d), dans `signes.js`.

**Un rouge de la réunion : 219 d, l'épingle d'Azur contre ses ciseaux.** La cause n'est ni la souche ni le rang. Ce lot avait agrandi la place gardée autour de ton cœur ; les ciseaux d'Azur montaient de 8 px. La sortie 24 a rendu son épingle bleue plus petite. Chacun des deux seul laisse l'essai vert ; ensemble, l'épingle reparaissait. La place gardée est maintenant celle du signe, sans plus : la scène est celle de v2, au pixel près. Revenir à la place de v2 aurait posé des signes sur ton cœur, dans 14 places d'Azur sur 625 à 1400, et 32 à 390 ; il n'y en a aucune. Un essai neuf le garde.
