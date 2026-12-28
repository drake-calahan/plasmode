# Lot T2b-28 : un Appel qui attend son tour ne s'éteint pas, et l'écran ne dit plus « passe d'abord » à tort (décisions 278 a, b, d et 276 d, cahier du J3)

**Non réuni à v2, à décider : la règle fait gagner moins un des joueurs simulés, le Scripté à l'écran (§ 3).** La trace d'une épingle éteinte (278 c) n'est pas commencée (§ 6).

## 1. Ce qui change

- **La règle (278 a).** Tant qu'une autre épingle à toi reçoit plus de dix fois les pointes d'un Appel, ou porte « d'abord », ses trente secondes attendent, même devant une plaie. Jugé une fois par seconde (`intention.js`, `releverAttentes`). Azur garde l'ancienne règle, et la Morsure aussi.
- **L'écran répète (278 b).** La logique met dans la trame le numéro de l'épingle qui passe devant. « L'épingle 2 passe d'abord » ne s'écrit que si ce numéro est là, et part au tic où il part. Sinon, l'écran dit la vraie cause, souvent le sucre.
- **La part qui vit seule (278 d).** L'Appel qu'elle atteint s'use trente secondes, comme avant. Dès qu'il arrive : « Cette part vit seule : touche-la pour la recoudre. »
- **À la moitié de ses trente secondes**, un bras dont l'écran n'a rien dit dit sa cause.
- **Devant une plaie (276 d)**, la fiche dit « Une plaie l'arrête encore 0:10 », et non « ton bras y arrive ».

## 2. Les nombres : 1 900 parties, Premier contact, graines 501 à 600

« Avant » est v2 (c2386c43), « après » ce lot réuni à v2 (d5735a15). La tête a depuis une correction sans effet sur le jeu : vingt parties rejouées, mêmes empreintes.

| | les dix-huit, avant | après | trois Appels toujours, avant | après |
|---|---|---|---|---|
| Appels posés | 14 154 | 13 052 | 1 994 | 1 513 |
| arrivés | 7 067 | 7 282 | 655 | 668 |
| **éteints** | **5 981 (42 %)** | **4 554 (35 %)** | 1 192 (60 %) | 682 (45 %) |
| dernier mot : « passe d'abord » | 597 | 8 | 180 | 1 |
| la cause jamais dite en trente secondes | 901 | 76 | 279 | 6 |
| parties gagnées | 698 | 721 | 32 | 29 |

| borne | résultat | |
|---|---|---|
| 0 phrase « passe d'abord » fausse (278 b) | 0, sur 899 960 tics d'attente chez les dix-huit et 185 450 chez l'autre | tenue |
| aucune attente de plus de 90 s sans que l'écran l'ait redit (273 e) | 26 s au pire | tenue |
| pas plus de parties perdues que gagnées, à la marge près (273 e) | + 103, − 80 : + 1,3 point, marge 1,5 | tenue |
| 0 Appel éteint sans un mot (278 e) | 76, et 6 | **manquée** |
| 0 éteint dont le dernier mot était « passe d'abord » (278 e) | 8, et 1 | **manquée** |

- **Les deux bornes manquées ont la même origine** : la sonde ne trouve aucune cause à ces Appels. Dans les 9 cas, l'attente était finie depuis 1 à 18 secondes et l'écran n'avait rien dit d'autre depuis. Pourquoi ils n'avancent pas n'est pas cherché.
- **« Sans un mot » veut dire sans la cause.** La carte écrivait déjà « S'éteint dans N s » pendant les dix dernières secondes. Le 893 du cahier, 901 ici, se lit ainsi.
- **Un sursis court existe** : 30 Appels s'éteignent moins de deux secondes après la fin de leur attente, 73 moins de cinq.
- **Par joueur, la règle n'aide pas tout le monde** : les deux joueurs qui posent trois Appels et attendent gagnent 16 et 26 fois au lieu de 6 et 10 ; `ordres`, qui suit l'écran, 59 au lieu de 68 (+ 12, − 21, marge 11 points).

## 3. Le Scripté à l'écran gagne moins

Il n'est pas parmi les dix-huit. C'est un essai de la suite qui l'a montré.

| Premier contact, même code, avec et sans la règle | sans | avec | gagnées, perdues |
|---|---|---|---|
| graines 1 à 40 | 34 | 25 | + 3, − 12 |
| graines 501 à 600 | 83 | 71 | + 11, − 23 |
| les 140 | 117 | 96 | + 14, − 35 : − 15 points, marge 9,5 |

- **Au-delà de la marge.** La cause n'est pas démontrée. Une piste : un Appel qui attend garde son jeton, que ce joueur ne peut plus poser ailleurs.
- **Un essai reste rouge exprès** : `automate-ecran-lieux-j2`, ligne 114, veut quatre victoires sur les graines 1 à 5 ; il y en a trois. Son seuil n'est pas baissé.
- Rien n'est réglé : la phase se ferme.

## 4. Essais et mutations

- Neufs : `attendre-278`, `ecran-278`, et un essai du Relier dans `relier-s1`. Sur l'ancien code, 17 des 19 premiers échouaient ; les deux autres gardent ce qui ne change pas.
- Mutations : `tools/sondes/mutations-t2b28.mjs`, 31, toutes prises (quatre survivaient au premier passage). Onze d'anciennes tables, réparées, sont prises aussi. Quatre dont le code n'existe plus sont retirées : `157` N3, `s2i` B2, `t2b4` R3 et R4. Relevé : `releves/t2b-28-mutations.jsonl`.
- **Des essais d'avant rejouaient des parties entières que la règle change.** Douze les rejouent sous l'ancienne usure, par `tests/aides/attente-avant-278.mjs`, comme `contact-avant-253` le fait du lieu : **ils ne jugent donc plus ces parties sous la règle neuve.** Les autres ont changé de graine ou de tic, et disent leur forme d'avant.
- Trouvé en route, pas de ce lot : la ligne du gain nomme parfois mal la cause d'une chute. `vivres`, graines 1 à 12 : 3 chutes mal nommées sans la règle, 2 avec ; à la graine 20, avec la règle, 3 sur 9. L'essai `gain-194` passe de la graine 20 à la 3.
- **Suite entière sur 48926fb1** : 5 712 essais, 5 705 passent. Sept échecs : l'essai du § 3, et les six dettes admises (`tresor` 167 ; `emergence` 125, 242, 254 ; `coupe` 28, 141).
- Une erreur de ce lot, corrigée : la marque faisait allouer de la mémoire à chaque seconde (`alloc-s1`).

## 5. Vu, et pas vu

Vraie page, graine 88 : l'épingle 3 attend plus d'une minute sans s'éteindre, « 2 d'abord » écrit, puis elle est servie et arrive ; images à 1400, 823 et 390. Ni la plaie ni la part seule n'ont été vues en vraie page : leurs essais seuls les gardent.

Relevé : `releves/t2b-28-parties.jsonl`. Par partie : issue, tic de fin, Appels posés, Appels éteints ; puis les 140 du Scripté, issue et tic.

## 6. Pour reprendre

1. **Décider du § 3** avant de réunir ce lot : garder la règle telle quelle, ou l'essayer autrement (le jeton rendu pendant l'attente, une attente bornée). Mesurer avec le Scripté à l'écran en plus des dix-huit : l'outil est `essais/outils/arene.sh`, branche `essais/s1-lieu`.
2. **Les 82 Appels sans cause dite et les 9 au mot périmé** : trouver ce qui les arrête, puis le dire.
3. **La trace (278 c)**, rien d'écrit. Un état de l'écran, pas de la logique : l'événement `epingleUsee` est déjà lu par `ressenti.js`, avec la cause. [Relancer] doit être gris quand la règle le refuserait : réutiliser le refus déjà calculé pour `appel-ici.js` (`refusIci`, `refusElle` et `refusVers`, dans `controle.js`), sans en écrire un second. [Recoudre] est offert pour une part seule. Images à 390 et à 823 × 707.
