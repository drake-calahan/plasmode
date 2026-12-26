# Lot S1-2i : ce qui est faux à l'écran part avant la mise en ligne (décision 190, points a à h, cahier du J3, § 0.72)

Le sixième joueur neuf (`neuf-s1-1-f.md`) a lu des phrases fausses : « il attend du sucre » dès la première seconde, « Rompu ici » pour une cellule, une Poussée proposée vers un bras coupé.
Elles sont parties. Quatre défauts vus aux captures de la clôture (`lot-s1-2d.md`) sont corrigés avec elles.

**Verdict.** (a) à (h) sont faits. 190-1, 190-2 et 190-3 sont tenus. **La décision s'est trompée quatre fois, la mesure a tranché** (§ 3) : dix secondes ne suffisent pas pour « sucre » ;
« Elle n'y poussera rien » n'est vrai que d'une plaie ; une plaie dure 0:36, pas 0:30 ; une épingle qui passe après reçoit encore un peu.
Rien dans `src/logique` : `git diff claude/t2a -- src/logique` est vide, les bornes de parties de la réunion restent celles de la réunion.

## 1. Ce qui change

| point | avant | maintenant |
|---|---|---|
| (a) sucre | « il attend du sucre » après cinq secondes sans avancer, dès 0:05 | après **dix** ; après **dix-huit** si une pointe de l'épingle est servie : une cellule vient. Les autres causes gardent cinq |
| (b) [D'abord] | l'épingle qui passe après disait « il attend du sucre » | septième cause : « L'épingle 2 passe d'abord. Retire-lui [D'abord], ou attends qu'elle arrive. », à la carte, à la feuille et au carnet |
| (c) comptes à rebours | « Poussée d'Azur dans 2 s » et « Scalpel 2:59 » sous une bulle | ils pèsent comme un panneau : la bulle va ailleurs, même déjà posée |
| (d) Poussée | la bulle « Cœur repu » la proposait vers un bras coupé ; l'aperçu n'en disait rien | ni coupe, ni plaie, ni rivale, ni mur, ni [D'abord] ; l'aperçu dit la cause en rouge, au-dessus du prix : « Elle n'y poussera rien : une plaie l'arrête encore 0:12 ». [Confirmer] reste permis |
| (e) rupture | croix, cause et phrase pour une seule cellule morte | seulement si cinq cellules vivantes au moins sont séparées |
| (f) refus | « Trop loin pour couper » restait 9 s, et toute la pause, au-dessus d'une coupe acceptée | il s'en va dès que le geste suivant est accepté ou que son aperçu s'ouvre |
| (g) « Les gestes » | [Fermer] sous le bas de l'écran ; la page rouverte restait défilée | [Fermer] en haut à droite, 48 px, dans une tête qui ne défile pas ; les ordres de la barre d'abord ; elle s'ouvre toujours en haut |
| (h) cœur fixe | le toucher ne répondait rien | « Ton cœur est fixe dans ce lieu. » |
| (h) Lame | l'aperçu ne disait pas la plaie | « Rien ne pousse sur la plaie 0:36, tes bras non plus », si la coupe tue |
| (h) « Empreinte » | une puce que rien n'ouvrait | elle ne s'affiche plus |
| (h) [Épargner] | « Humeur + 12 » à l'aperçu, « de − 10 à + 3 » au bouton | « Humeur de − 10 à + 3 » aux deux : c'est ce que la règle pose |
| (h) « Ton Appel » (Carmin, et 823 px) | la bulle « ton corps pousse vers cette épingle » restait après l'arrivée, et sous une épingle barrée par Azur | elle s'en va quand le bras arrive ou que quelque chose l'arrête ; l'étiquette et la feuille disent la cause |
| (h) téléphone | son trait traversait le bouton Pause | il part du haut du bouton |
| (h) Le dédale | Entrée, des jalons posés, disait « Rien n'est visé » | elle envoie la Route, comme J |

## 2. Les critères

| critère | borne | avant | livré | verdict |
|---|---|---|---|---|
| **190-1** mots « sucre » suivis d'une avance dans les 2 s, vivres et assaut, graines 11 à 30 | moins de 10 % | dix secondes seules : 40 sur 199, 20,1 % | **13 sur 143, 9,1 %** (vivres 9 sur 109, assaut 4 sur 34) | tenu |
| la même, graines neuves 31 à 50, jugée une seule fois | moins de 10 % | | **9 sur 155, 5,8 %** (4 sur 109, 5 sur 46) | tenu |
| **190-1** mots « sucre » avant 0:10 | 0 | 30 (cinq secondes, graines 1 à 6) | **0** sur les quarante graines | tenu |
| **190-2** deux Appels, [D'abord] à l'un | l'autre dit ce mot, jamais « sucre » | | trois parties, deux lieux | tenu |
| **190-3** images où une bulle couvre un compte à rebours | 0 | Le détour, graines 1 à 4 : 1 en 1400 × 966, 220 en 823 × 707, 0 au téléphone | **0** sur 11 510 images par taille, dont 2 780 datées ; Premier contact et Le détour, graines 1 à 10 | tenu |
| **183-1** cause écrite juste, trancher, vivres, assaut, graines 101 à 110 | 90 % | 429 tranches sur 468, 91,7 % | **426 sur 468, 91,0 %** | tenu, trois tranches de moins (§ 3) ; par `arret-183.mjs`, 426 sur 472, 90,3 % |
| 187-1 (1), (2), (3), (4), les mêmes parties | 0 ; 2 % ; 0 ; 1 % | 2 ; 1,96 % ; 0 ; 0 | 2 ; 2,09 % ; 0 ; 0 | (1) et (2) non tenus, comme à S1-2g |
| mots écrits, les mêmes parties | | 779 | 560 | un quart de mots en moins |

`node tools/sondes/sucre-190.mjs <plan> <a-b>` ; `bulles-190.mjs` ; `arret-183.mjs` et `arret-187.mjs <plan> 101-110`. Pour l'avant : l'`arret.js` d'edcbd7f6 et `--module=avant=<ce fichier>`.
183-1 compte les tranches de sucre sur vingt secondes, les autres sur dix, comme l'écrit (a).

## 3. Ce que la mesure a contredit

- **(a) Dix secondes ne tiennent pas 190-1** : 20,1 % des mots démentis dans les deux secondes. Les 7 % de la décision venaient des graines 4 à 6. Attendre plus n'aide pas : un bras repart sans mémoire
  du temps passé. Ce qui sépare est la pointe servie (champ 50, `OR_SERVIE`) : non servie depuis un pouls, le bras avance dans les deux secondes de 4 à 10 % des fois ; deux pointes servies ou plus, de 25 à 39 %.
  Dix-huit secondes, trois pouls, choisies hors ligne sur les graines 1 à 30 (17,1 % puis 7,1 %), jugées une fois sur 31 à 50. Le prix : entre quinze et dix-huit secondes, une telle épingle dit « il n'avance plus » sans dire pourquoi. De là viennent les trois tranches de moins de 183-1 : l'écran se tait, et le seul mot de la tranche est celui d'une autre cause, vraie quand il a été écrit.
- **(b) « Une épingle que rien ne sert »** : derrière [D'abord], elle reçoit encore 1 à 15 pointes par pouls, contre 80 à 200, et l'écran disait toujours « sucre ». La règle livrée : servie moins que celle qui passe d'abord.
- **(d) « Elle n'y poussera rien » n'est vrai que d'une plaie.** `poussee-190.mjs`, trois plans, graines 1 à 8, l'ordre joué puis non joué : une cellule de plus en six secondes pour 0 plaie sur 26, mais 18 bras coupés sur 110
  et 2 barrés sur 33. L'aperçu dit « rien » pour une plaie, « sans doute rien » pour les autres causes, et « rien d'abord » si la plaie se ferme pendant la Poussée. L'usure (12 sur 61) et le sucre (6 sur 12) n'ont pas de ligne rouge.
- **(e) Ce que le seuil retire**, compté avant de coder (`rompu-190.mjs`, graines 1 à 10) : 115 ruptures sur 181, dont 82 d'une seule cellule ; vivres 23 sur 40, assaut 65 sur 105, Le détour 27 sur 36.
  Les 66 qui restent séparent cinq cellules ou plus. « Passage fermé ici » (la part séparée) n'a pas de seuil : la décision n'en parle pas.
  S1-03 (« chaque coup a son lieu et sa cause ») comptait ces petites parts ; il ne compte plus que cinq cellules et plus : 38 coups sur 18 parties, 0 muet, et six parts de trois cellules tues.
- **(h) La plaie dure 0:36**, et non 0:30 (`COUPE.dureeCicatrice`, 360 tics ; un essai compare). **L'Humeur vraie est celle du bouton** : au tic du choix elle passe de − 10 à + 3 ; l'aperçu écrivait l'écart d'un pouls joué, où Azur, qui touche ton corps, en perd 1.

## 4. Vu sur la vraie page

Mêmes gestes, même graine, avant (4ba48a18) et après. Au Détour 31 et à Premier contact 31 et 32, les parties du joueur neuf rejouées : les commandes des deux journaux sont identiques. Les captures ne sont pas au dépôt.

| point | lieu, graine, taille, tic | avant | après |
|---|---|---|---|
| (a) | Le détour 31, 1400 × 966, 105 | « Ton Appel vers le bas à gauche n'avance plus : il attend du sucre. », le bras avance | rien |
| (b) | Premier contact 5, 1400 × 966, 180 | « Il attend du sucre », à la carte et à la feuille | « L'épingle 2 passe d'abord », et « Retire-lui [D'abord], ou attends qu'elle arrive. » |
| (c) | Le détour 2, 823 × 707, 1 830 | la bulle mord sur « Scalpel 2:56 » | la bulle est sous le scalpel, la plaque entière ; elle couvre la moitié de « Objectif · flocon riche », que le panneau dit aussi |
| (d) | Premier contact 32, 1400 × 966, 3 090 | l'aperçu : le prix seul | « Elle n'y poussera sans doute rien : ce bras est coupé de ton cœur », en rouge |
| (e) | le même ; Le détour 31, 3 664 | trois « Rompu ici : usé par un reste d'Azur » ; « Rompu ici : capillaire trop fin », tout le corps tenant par l'autre chemin | rien |
| (g) | trois tailles | [Fermer] à 1 061 px pour un écran de 966, à 1 070 pour 844 | à 8 px du haut ; il se touche aux trois tailles ; rouverte, la page est en haut |
| (h) | Premier contact 5, 390 × 844, 11 | le trait de la bulle traverse le bouton [+] | il part du haut du bouton |
| (h) | Premier contact 5, trois tailles, 301 | | « Rien ne pousse sur la plaie 0:36, tes bras non plus » tient dans la bande de l'aperçu |

## 5. Essais et mutations

- `tests/neuf-190.test.mjs`, 36 essais, chacun vu échouer avant son code ; `tests/sondes-s2i.test.mjs`, cinq fumées.
- `tools/sondes/mutations-s2i.mjs` : **65 mutations, 65 prises** (`releves/s2i-mutations.jsonl`). B2 et C3 survivaient d'abord : deux essais ajoutés (08fa4744). Les motifs de tous les autres outils se lisent une seule fois.
- **Essais d'avant changés, leur forme d'avant et la décision citées dans chacun.** (a), (b) : `arret-183`, `arret-187`, `mots-186`, `ressenti-s1`, `sondes-s1`. (e) : `ressenti-s1`, `usure-163`, `captures-s2e`, `causes-184`, `ecran-s1` (S1-03, vu rouge à la CI de 4476e117).
  (g) : `carnet-acte2`, `boutons-u1d`, `ecran-j2`. (h) : `ressenti-s1`, `puces-j2`, `scripte-ecran-j2`, `propositions-s2c3`. Motifs suivis dans `mutations-157`, `mutations-s2e` et `mutations-s2f`. Aucun essai sauté ni affaibli.

## 6. Ce qui reste

- **« Empreinte » ouvrait la feuille du Tronc** : je n'ai pas reproduit pourquoi. La puce est retirée, rien ne pouvant l'ouvrir. Boucle, Pont, Charnière, Fourche et Isthme ont la même puce, sans feuille à eux ; à voir en T2b-4.
- **Trop de mots à la fois sur la carte** : cinq étiquettes sur le front à Premier contact, tic 3 090 (T2b-4).
- **Une petite part compte encore au panneau** : « 1 corps délié », quelques secondes, sans rien sur la carte. Le panneau dit vrai ; la décision ne parle que de la croix et de la phrase.
- **(g) reste un mur de texte** : les images sont à T6.
- **Une bulle de moins** : la bulle « Ton Appel » s'en va sans dire la cause ; elle est à l'étiquette et à la feuille. Une bulle qui la redirait ferait une phrase de plus au même endroit.
- « À part, en mesure : le cœur » n'est pas de ce lot (décision 191).
