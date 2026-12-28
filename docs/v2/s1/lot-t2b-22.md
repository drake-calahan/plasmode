# Lot T2b-22 : le Trésor sert (décisions 260 b, 266, 270 et 277, cahier du J3)

Deux joueurs neufs de Premier contact avaient un Trésor plein et aucun Appel libre : ils attendaient. Ce lot leur donne un achat : **[Hâter]**, qui paie en S pour finir plus tôt un compte à rebours. Il fait aussi dire vrai au bouton [Poussée].

**Issue : le jugement est manqué, le lot ne sort pas** (277 d). Une borne sur quatorze casse : le raid seul gagne 64 parties sur 100, il en fallait 60 au plus. Rien n'a été retouché après la lecture, ni règle, ni borne, ni graine. La branche `claude/t2b-22` est rangée, finie et essayée, à reprendre avec T2b-21 et à juger avec lui. Les graines 5101 à 5200 sont lues.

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

Dix-huit joueurs simulés, par paires, contre v2. Le joueur qui hâte lit l'écran : sans Appel libre et avec un geste en tête, il hâte celui qui revient le plus tôt, ou la plaie qui ferme son bras.

### Pour voir que rien ne casse, 5001 à 5100

Contre v2 (d4fdbbe8).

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

Contre v2 (c2386c43), sur le code réuni avec elle.

| gagnées sur 100 | v2 | le lot | par paires |
|---|---|---|---|
| `complet` | 87 | 89 | +5 −3 |
| … sans la Lame | 74 | 76 | +10 −8 |
| … sans aller au cœur | 54 | 59 | +10 −5 |
| … sans la seconde prise | 61 | 67 | +15 −9 |
| `ordresEtat`, qui suit tout l'écran | 60 | 67 | +15 −8 |
| `ordres`, qui pare | 49 | 53 | +10 −6 |
| le raid | 48 | 64 | +22 −6 |
| `vivres` | 36 | 40 | +9 −5 |
| `trancher` | 17 | 17 | +8 −8 |
| `assaut` | 12 | 18 | +9 −3 |
| `assaut` qui suit l'écran | 46 | 43 | +14 −17 |
| `trancher` qui suit | 32 | 35 | +11 −8 |
| un flocon à la fois | 53 | 50 | +6 −9 |
| le centre d'abord | 50 | 45 | +12 −17 |
| attendre | 1 | 1 | +0 −0 |
| attendre, trois Appels | 7 | 6 | +0 −1 |
| attendre, qui suit | 1 | 1 | +0 −0 |
| attendre, trois Appels, qui suit | 9 | 8 | +1 −2 |

| borne | lu | |
|---|---|---|
| chaque plan seul, 60 au plus | **le raid : 64** ; le plus haut des huit autres : 53 | **manquée** |
| `complet`, 80 au moins | 89 | tient |
| attendre, 10 au plus | 1 | tient |
| écart de la Lame, 10 au moins | 13 (+15 −2), v2 : 13 (+19 −6) | tient ; que [Hâter] ne le réduise pas reste non démontré |
| `complet` sur `ordresEtat`, 10 au moins | 22 (+26 −4) | tient |
| [Hâter] d'une rivale, zéro | 0 sur 1 800 parties | tient |

- **Le raid seul gagne trop** : 48 sur v2, 64 ici, par paires +22 −6. L'écart de la borne est de quatre parties, celui avec v2 est net.
- Sur les 1 800 paires : 697 gagnées, puis 739 (+157 −115).
- 2,2 hâtes par partie, 25,5 S ; 3 815 plaies sur 3 901 hâtes.
- Au réglage, le raid faisait 55. À 0,5 S par seconde, avant le jugement, il cassait déjà, et sans hâter les plaies il ne cassait pas. La plaie hâtée est donc la première piste ; ici, ce n'est pas démontré.
- Une première série de jugement, lancée contre une v2 qui venait de bouger, a été annulée avant la première partie. Aucune graine n'y a été lue.

## 5. Coût, essais, mutations

- **Le tic en mêlée**, contre v2, au banc, deux mesures à chaque fois : ×1,040 et ×1,036 avant la réunion avec c2386c43 ; ×1,089 et ×1,068 après, pour une borne à 1,10. `src/logique` est le même aux deux mesures : l'écart entre elles ne vient pas de la règle. La marge est mince. En moyenne, ×1,02 au plus. La lecture de la trame ne change pas.
- **Suite entière** au banc, sur l'état réuni : 5 738 essais, 5 717 passent. Les 21 autres sont connus : six dettes admises, et quinze que le clone peu profond du banc fait échouer.
- **Trois défauts trouvés par la suite et corrigés** : un essai disait encore 8 S au départ, un autre attendait la liste des fichiers qui lisent le sol d'une plaie, et la mutation G2 survivait depuis que le Trésor part de 0.
- **Mutations** : `tools/sondes/mutations-t2b22.mjs`, 111, toutes prises. Relevé : `releves/t2b22-mutations.jsonl`. Toutes les tables des autres lots se lisent encore.
- **Un essai de T2b-26 suit** : une plaie que ton corps touche a sa fiche, le « sol nu » qu'il compare n'en a donc pas ; forme d'avant citée.
- Parties du jugement et du réglage : `releves/t2b22-jugement.jsonl` et `t2b22-reglage.jsonl`.

## 6. Ce qui reste ouvert

- **Le Trésor plein et rien à acheter** : au réglage, il reste plein environ la moitié du temps. [Hâter] ne règle pas cela (266 g).
- **Aucun joueur neuf** n'y a joué : rien ici ne dit ce qu'un humain en fait.
- **Le raid à 64** : à régler avec T2b-21, sur d'autres graines de jugement.
- **[Poussée] dit vrai** (§ 3) est mêlé à cette branche : il ne dépend pas de [Hâter] et pourrait sortir seul. À décider.
- **La fiche d'une plaie suit T2b-25 et T2b-26** (dans v2, c2386c43) : [Appel ici] y passe par leur règle, en premier, et gris quand la règle le refuserait.
- **Le champ de trame 62** est réservé à Carmin (T3-6) : la table saute de 61 à 63 jusque-là.
- **Le joueur simulé qui hâte** (`hater-266.mjs` et le banc) est hors du dépôt : `travail/t2b/t2b-22/scripts/` du dossier du projet.
- **T2b-21** attend : `reprise-t2b-21.md`.
