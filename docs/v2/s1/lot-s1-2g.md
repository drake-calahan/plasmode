# Lot S1-2g : un mot qui se trompe de remède cède (décision 187, points a et b, cahier du J3, § 0.69)

Un Appel arrêté disait la bonne cause au tic où il l'écrivait, puis la gardait six secondes, même devenue fausse : « Azur lui barre le passage » quand le bras venait
d'être coupé. Maintenant, dès que la cause vraie demande autre chose au joueur, elle prend la place. Le temps d'une plaie se relit à chaque tic.

**Verdict.** 187-2, 187-3 et 187-4 sont tenus. **187-1 ne l'est pas entièrement** : (3) et (4) tiennent sur les graines 101 à 110 ; (1) échoue sur un Appel de trente
parties, et (2) y est à 2,04 % pour 2 % au plus. Aucune règle du monde ne change : rien dans `src/logique`.

## 1. Ce qui change

- `src/interface/arret.js` : les causes se rangent par remède, comme la décision l'écrit. Une cause d'un autre remède, vraie sans interruption depuis **une demi-seconde**
  (la décision disait une seconde, § 3), prend la place d'un mot écrit depuis deux secondes. Sans cause, le mot s'efface de même. Même remède : rien ne change.
- Le temps d'une plaie se relit à chaque tic, même quand le bras vient d'être coupé. De deux plaies l'une sur l'autre, c'est celui de la dernière à se fermer.
- `tests/arret-187.test.mjs`, dix essais ; M7 est dans `causes-184`, M13 dans `apercu-172`. Trois essais d'`arret-183` et un de `mots-186` sont refondus, leur forme d'avant citée.
- `tools/sondes/arret-187.mjs` mesure 187-1 à 187-3 contre une vérité lue dans le monde, celle de la seconde contre-épreuve, sans le code de l'écran.

## 2. Les critères

Trancher, vivres, assaut. La variante a été choisie sur les graines 91 à 100, puis jugée une seule fois sur 101 à 110 et sur 111 à 120. Une ligne par plan :
`node tools/sondes/arret-187.mjs <plan> 101-110`. Pour l'avant, copier l'`arret.js` de 2e3c600f dans `src/interface/arret-avant.js` et ajouter `--module=avant=<ce fichier>`.

| critère | borne | avant, 101-110 | une seconde (la décision) | **une demi-seconde (livré)** | livré, 111-120 (avant) | verdict |
|---|---|---|---|---|---|---|
| 187-1 (1) suites de plus de 3 s d'un autre remède | 0 | 87 | 2 | **2**, le même Appel | 0 (46) | **non tenu** |
| 187-1 (2) tics d'un autre remède | 2 % | 4 874 sur 71 330, 6,83 % | 1 854 sur 65 829, 2,82 % | **1 315 sur 64 518, 2,04 %** | 706 sur 59 011, 1,20 % (4,31 %) | **non tenu**, de 25 tics |
| 187-1 (3) mots de moins de 2 s, l'épingle vivante | 0 | 0 | 0 | **0** | 1 (1), voir § 5 | tenu |
| 187-1 (4) temps d'une plaie faux | 1 % | 57 sur 4 183, 1,36 % | 27 sur 4 886, 0,55 % | **0 sur 4 995** | 0 sur 3 448 (1,74 %) | tenu |
| 187-3 cause écrite juste (183-1) | 90 %, sans baisse | 528 sur 581, 90,9 % | 541, 93,1 % | **539, 92,8 %** | 504 sur 535, 94,2 % (92,1 %) | tenu |
| 187-3 mots écrits | + 20 % | 681 | 758, + 11,3 % | **782, + 14,8 %** | 669, + 13,8 % (588) | tenu |

- La sonde de S1-2e (`arret-183.mjs`), sur les mêmes parties de 101 à 110 : 183-1 passe de 527 à 538 sur 584, de 90,2 à 92,1 %.
- Par plan, (2) sur 101 à 110 : assaut 1,94 %, vivres 1,61 %, **trancher 3,14 %** ; sur 111 à 120 : 0,91 %, 1,13 %, 2,20 %.
- Un mot reste alors que le bras avance déjà ou est arrivé : 13,4 % des tics avant, 4,6 % après.
- **187-4** : `node tools/sondes/mutations-s2e.mjs <copie> --seules=K1,…,K7` ; les sept mutations meurent, et les neuf autres de la série K aussi. Relevé des 55 sabotages
  des séries F, H et K : `releves/s2g-mutations.jsonl` ; un seul survit, F21, qui n'est pas de ce lot (§ 6).

## 3. Le seul nombre changé : une demi-seconde au lieu d'une seconde

La règle telle qu'écrite ne passe pas (2). La borne n'a pas bougé et les deux secondes de lecture non plus. Graines 91 à 100, trente parties ; la première ligne est mesurée, les autres simulées sur les mêmes traces :

| attente de la cause vraie | tics d'un autre remède | mots (652 au plus) |
|---|---|---|
| 1 s (la décision) | 2,58 % | 616 |
| 0,7 s | 2,27 % | 637 |
| 0,6 s | 2,05 % | 638 |
| **0,5 s** | **1,84 %** | **642** |
| 0,3 s | 1,66 % | 659, trop |

Où sont les 1 315 tics qui restent, de 101 à 110 : 544 pendant les deux secondes de lecture, 633 pendant la demi-seconde d'attente, 6 à la suite des deux, 132 où l'écran ne voit pas la
cause, dont 95 sur le seul Appel du § 5. Par paire, écrit puis vrai : « coupé » pour le sucre 156, « s'use » pour une plaie 139, « coupé » pour l'usure 125, le sucre pour
« coupé » 120, le sucre pour l'usure 116, « coupé » pour une plaie 101, « s'use » pour « coupé » 96, « s'use » pour le sucre 85.

## 4. Les quatre cas (187-2)

Journaux de la contre-épreuve, rejoués par la logique de leur jour (1b9499cb), avec `--raconter`.

| cas | vrai | avant | après |
|---|---|---|---|
| vivres 92, 3:07 | coupé, devant une plaie neuve de 35 s | « une plaie l'arrête encore » 0:06, puis 0:05… jusqu'à 3:10 | 0:36 au tic même, « coupé » une demi-seconde après |
| vivres 92, 5:37 | coupé, devant une plaie neuve de 35 s | « encore 0:12 », puis moins, jusqu'à ce que l'épingle s'éteigne à 5:41 | 0:36 au tic même, « coupé » une demi-seconde après |
| trancher 91, 6:58 | les deux bras barrés sont coupés à 6:57 | « Azur lui barre le passage » jusqu'à 7:01 | « coupé » une demi-seconde après |
| vivres 95, 7:55 | recousu, il attend du sucre | « coupé » jusqu'à 8:01 | « il attend du sucre » à 7:57, les deux secondes de lecture passées |

## 5. Ce qui reste faux

- **(1), trancher 110, Appel 7, de 4:58 à 5:11.** L'écran dit « s'use », puis « attend du sucre » ; c'est une plaie. Les deux cellules libres devant la tête sont dans la plaie, la
  troisième est à Azur, mais la pointe vise de côté : le bit PL_PLAIE n'est pas posé, et l'écran n'en sait rien. Deviner la plaie par ses cercles (champ 28) a été essayé et
  écarté : il en inventait. Le remède est un second bit au champ 53, écrit par la règle : « aucune cellule libre plus proche, une plaie les ferme ». Il va à T2b (réponse du directeur).
- **Le temps de deux plaies voisines.** Quand la pointe est hors des deux cercles, la trame ne dit pas laquelle elle vise. Cinquième joueur neuf, graine 21, 4:49 : 0:27 écrit pour 0:09, pendant 91 tics.
  Aucun cas dans les soixante parties jugées. Le même bit pourrait porter la réponse.
- **Un mot de 1,2 s** (assaut 120, 7:28), avant comme après : l'Appel est devenu un autre, une cellule plus loin, sous le même numéro ; son mot est parti avec lui.
- Un mot peut maintenant durer moins d'un pouls : 355 sur 782, contre 1 sur 681. C'est ce que la décision demande.

## 6. À savoir

- **F21 survit** (« la cause se pose sur la flèche du cœur en marche ») ; il survivait déjà sur 2e3c600f, où la partie de son essai a changé à la réunion. Rien n'est fait ici : l'essai est dans `captures-s2e`.
- `git diff 006afbaa -- src/logique` n'est pas vide, sans rapport avec ce lot : le commit 9ec8a957 (décision 186 b) y touche `coeur.js`, `trame.js` et `trame-format.js`. La condition de 187 (d) est à relire avec lui.
- Pas fait : (c), gardé tel quel ; le second bit ; « Rien n'y mène » au carnet, déjà signalé par S1-2e.
