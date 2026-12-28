# Lot T2b-22 : le Trésor sert (décisions 260 b, 266, 270 et 277, cahier du J3)

Deux joueurs neufs de Premier contact avaient un Trésor plein et aucun Appel libre : ils attendaient. Ce lot leur donne un achat : **[Hâter]**, qui paie en S pour finir plus tôt un compte à rebours. Il fait aussi dire vrai au bouton [Poussée].

@@ISSUE@@

## 1. La règle

- **Ce qui se hâte** : un Appel qui revient ([Lever], [Remplacer], une Poussée, une Lame ou une parade), une épingle qui se pose, une plaie qu'une de tes cellules touche. Une Morsure n'a pas de fin : aucun bouton.
- **Le prix** : 0,75 S par seconde ôtée, partout, plaie comprise (277 a). 14 S pour une Lame entière, au plus tout ton Trésor.
- **Si le Trésor ne suffit pas** : il paie une part, et le reste court. Sous 1 S, le bouton est grisé et dit pourquoi.
- **Où** : Premier contact seul, par la donnée `hater` de son lieu. Aucune rivale ne hâte. Les autres lieux ne sont pas mesurés.
- Modèle : § 3.34 ; commande 20 ; événement `hate` ; champ de trame 63.

### Essayé, puis retiré

- **8 S au départ** (266 b) : dépensés tôt en Poussée, ils aidaient surtout le joueur qui ne coupe pas. Écart de la Lame sur 200 parties : 35 ± 13 sur v2, 21 ± 11 avec eux seuls. C'est la cause la plus probable, pas une preuve.
- **Un prix à part pour une plaie** (270 a) : 0,75, 1 et 1,25 S donnaient un écart de 24, 22 et 13 ; il en fallait 26. `haterPlaie` n'est plus dans le code.
- **Le réglage gardé est choisi parmi six**, sur les graines 5001 à 5100 et 501 à 600. Son avance y est flattée.

## 2. Ce que l'écran dit

- **Le bouton [Hâter]** est là où l'écran comptait déjà l'Appel qui revient. Avant l'appui, il dit ce qu'il ôte et ce qu'il prend : « 18 s → 0 s », « − 14 S » ; s'il ne paie qu'une part, « tout ton Trésor ».
- **Au téléphone debout**, il est dans la bande des fiches. Les trois gouttes restent entières. Après une fiche, il attend une seconde : un doigt qui visait la fiche ne le presse pas. À 320 × 568, la place manque : pas de bouton.
- **La fiche d'une plaie** s'ouvre d'un toucher sur son sol haché, si ton corps la touche : [Appel ici] d'abord (271), puis [Hâter]. La fiche de la croix d'un bras coupé l'offre aussi, après [Relier] et [Appel ici] : à 390, la croix couvre presque toute sa plaie. Le compte court dans le bouton sans le refaire : un appui commencé avant la seconde qui change compte encore.
- **Ce que la fiche coûte** : un Appel posé sur une plaie que ton corps touche demande un toucher de plus.
- **Un double appui** ne paie qu'une fois : cinq tics de garde.
- **Un aperçu ouvert se ferme** quand tu hâtes : son prix ne serait plus vrai.
- **« 1 coupé, −1 S › »** flottait sans cadre au téléphone debout, sur v2 aussi. Il a maintenant le cadre des boutons (277 e).
- **Le prix n'est pas une perte** : le détail du gain le dit payé par ton Trésor. Il s'écrivait « Pris par Azur » pendant le lot ; corrigé.
- Un compte est neuf à l'écran : celui d'un Appel pris par la Lame ou par une Poussée. Il n'était montré nulle part.

Images aux trois tailles : dossier du projet, `travail/t2b/t2b-22/images/`.

## 3. [Poussée] dit vrai

Le bouton s'allumait et la règle refusait. La trame porte maintenant la réponse de la règle elle-même (champ 63). Le chemin est relu un tic sur cinq : la réponse a donc quatre tics de retard au plus. Sur la graine 502 :

| joueur | allumé à tort | grisé à tort | tics lus |
|---|---|---|---|
| `vivres` | 16 | 11 | 7 365 |
| `trancher` | 4 | 0 | 4 231 |
| `assaut` | 4 | 1 | 5 882 |

## 4. Les parties

Dix-huit joueurs simulés, par paires, contre v2 (d4fdbbe8). Le joueur qui hâte lit l'écran : sans Appel libre et avec un geste en tête, il hâte celui qui revient le plus tôt, ou la plaie qui ferme son bras.

### Pour voir que rien ne casse, 5001 à 5100

| gagnées sur 100 | v2 | le lot | par paires |
|---|---|---|---|
| `complet` | 94 | 98 | +5 −1 |
| … sans la Lame | 73 | 78 | +11 −6 |
| … sans aller au cœur | 60 | 57 | +5 −8 |
| … sans la seconde prise | 59 | 69 | +19 −9 |
| `ordresEtat`, qui suit tout l'écran | 66 | 68 | +9 −7 |
| `ordres`, qui pare | 48 | 54 | +13 −7 |
| le raid | 47 | 55 | +15 −7 |
| `vivres` | 26 | 33 | +13 −6 |
| `trancher` | 16 | 14 | +6 −8 |
| `assaut` | 19 | 26 | +13 −6 |
| `assaut` qui suit l'écran | 44 | 51 | +14 −7 |
| `trancher` qui suit | 28 | 25 | +5 −8 |
| un flocon à la fois | 35 | 42 | +12 −5 |
| le centre d'abord | 44 | 42 | +10 −12 |
| attendre | 1 | 1 | +0 −0 |
| attendre, trois Appels | 4 | 5 | +1 −0 |
| attendre, qui suit | 4 | 4 | +0 −0 |
| attendre, trois Appels, qui suit | 13 | 16 | +4 −1 |

- **Aucune borne ne casse.** Sur les 1 800 paires : 681 gagnées, puis 738 (+155 −98).
- **Écart de la Lame** : 20 (+21 −1), contre 21 sur v2. `complet` gagne 30 de plus qu'`ordresEtat`.
- 2,3 hâtes par partie, 27,5 S. Presque toutes ferment une plaie : 4 061 sur 4 156. L'Appel que la Lame a pris n'est hâté que 93 fois.
- Aucun [Hâter] d'une rivale.

### Le jugement, 5101 à 5200, lu une fois

@@JUGEMENT@@

## 5. Coût, essais, mutations

@@COUT@@

## 6. Ce qui reste ouvert

- **Le Trésor plein et rien à acheter** : au réglage, il reste plein environ la moitié du temps. [Hâter] ne règle pas cela (266 g).
- **Deux joueurs neufs** doivent encore y jouer : rien ici ne dit ce qu'un humain en fait.
- **La fiche d'une plaie suit T2b-25 et T2b-26** (dans v2, c2386c43) : [Appel ici] y passe par leur règle, en premier, et gris quand la règle le refuserait.
- **Le champ de trame 62** est réservé à Carmin (T3-6) : la table saute de 61 à 63 jusque-là.
- **Le joueur simulé qui hâte** (`hater-266.mjs` et le banc) est hors du dépôt : `travail/t2b/t2b-22/scripts/` du dossier du projet.
- **T2b-21** attend : `reprise-t2b-21.md`.
