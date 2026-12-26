# Lot T2b-3a : le gain dit où il va, et pourquoi il baisse (décision 194, points a, b et c, cahier du J3, § 0.76)

Le panneau Économie montrait un chiffre. Il dit maintenant, dessous, ce que ton corps en fait, ou ce qui l'a fait chuter ; il dit ce que fait ton Trésor ; il s'ouvre sur ses Pertes, une à une, avec leur côté.
Rien de neuf sur la carte, ni au carnet.

**Verdict.** (a), (b) et (c) sont faits. 194-1, 194-2 et 194-3 sont tenus, jugés une seule fois sur les graines 211 à 220. **La mesure a contredit la décision cinq fois** (§ 3).
**Quatre défauts trouvés après le jugement, hors de ce qu'il compte, et corrigés** (§ 4) : à La lampe, l'écran accusait le scalpel ; un côté sur seize était faux sur la feuille ; au pouls où le scalpel prend, le corps « gardait du sucre ».
Le jugement est celui de 65d5cc1f. Le code livré, rejoué sur les mêmes graines, rend les mêmes nombres ; sur des graines neuves, 221 à 230, sept plans et lieux, il tient aussi (§ 2).

## 1. Ce qui change

| point | avant | maintenant |
|---|---|---|
| (a) sous le chiffre | rien | six états : « Ton corps grandit : + 4 cellules », « garde du sucre », « épaissit », « tient », « maigrit : − 3 cellules », « puise dans son sucre » |
| (a) Trésor | « Trésor 7 / 15 S » | « Trésor monte à », « baisse à », « reste à 7 / 15 S » ; « Trésor 7 / 15 S : rien n'y arrive » quand le gain est positif et que ton cœur n'a pas de quoi le remplir. Au téléphone, sans le mot Trésor, et « reste à » au lieu de « rien n'y arrive » : la feuille le dit |
| (b) chute de 3 S ou plus en deux pouls | une ligne au carnet, pour un flocon vide ou l'Entretien | la cause la plus lourde et sa part, sous le chiffre, en rouge : « Flocon de départ vide : − 9 S », « Azur t'a coupé : − 20 S », « Des cellules maigrissent : − 4 S ». Deux pouls au moins, cinq au plus après la chute |
| (b) hausse | rien | seulement si ton Appel t'a mené à ce flocon : « Flocon riche te nourrit : + 8 S » |
| (c) panneau | il s'ouvrait sans le dire | « Détail › », 44 px ; la rangée du téléphone porte « › » |
| (c) feuille | l'addition | la phrase entière et son conseil, où va le gain, puis le Revenu flocon par flocon, l'Entretien, les Pertes nommées une à une (« · coupe d'Azur : 20 S, vers la droite »), les Échanges |
| carnet | « Ton flocon … est vide : − n S par pouls » | rien : la phrase est au panneau |

**La trame ne portait pas de quoi dire une cause vraie.** Le champ 18 donne huit lignes ; il manquait ce que chaque flocon donne au joueur (une rivale mange au même), et la part de chaque perte. Champ 54, « Comptes du gain » :
44 nombres, **176 octets** (`src/logique/comptes.js`, `docs/v2/trame.md`). La trame fait 79·N + 18 424 octets. Chaque nombre est compté là où la règle prend le sucre. Aucune règle ne les lit.

**Aucune partie ne change** : onze parties, état comparé octet par octet (`etat-identique.mjs --hors=comptes`), aucun écart ; quinze autres (Premier contact, Le détour, La lampe, Le dédale, Carmin), même empreinte finale.
**Tic médian en mêlée** : 0,991 fois celui d'avant (de 0,968 à 1,008 sur 21 essais) ; tic et lecture ensemble, 1,001. La borne est 1,10. Le code des règles n'a pas changé depuis cette mesure. À l'écran, `gain.js` prend 0,3 ms une fois par pouls, 0,07 ms deux autres fois, presque rien le reste du temps.

## 2. Les critères

La vérité est tenue par `tools/sondes/gain-194.mjs`, tic par tic, dans le monde, sans rien du code de l'écran. `tools/sondes/juger-194.mjs` lit le texte affiché et le compare à ce livre.

| critère | borne | graines 1 à 40 (réglage) | graines 211 à 220, une seule fois | verdict |
|---|---|---|---|---|
| **194-1** chutes de 3 S ou plus dont la cause est écrite dans les deux pouls | 90 % | 982 sur 986 | **304 sur 305, 99,7 %** (vivres 102 sur 102, trancher 91 sur 91, assaut 111 sur 112) | tenu |
| **194-2** cette cause est la plus lourde | 90 % | 1 582 sur 1 585 | **477 sur 477** ; sa part à 1 S près, 477 sur 477 | tenu |
| **194-2** une cause qui n'existe pas | 0 | 0 | **0** | tenu |
| **194-3** mots de plus sur la carte | 0 | | **0** : six parties entières, 1400 × 966, 10 018 mots de la carte et du carnet, les mêmes, sauf sept lignes de carnet en moins | tenu |
| les mots du corps, les mots du Trésor | | | 1 477 sur 1 477 ; 1 305 sur 1 305 | justes |

La seule manquée (assaut 214, tic 4 919) : le chiffre passe de 4 à 1 S, mais rien n'a baissé de plus de 0,4 S. C'est l'arrondi des quatre termes. L'écran se tait.

Hors de Premier contact, et le code livré rejoué partout. Les côtés et l'état du corps ont été corrigés en regardant ces graines-ci : ce tableau est un réglage, pas un jugement.

| lieu | chutes écrites | cause la plus lourde | hausses | corps | Trésor | côtés |
|---|---|---|---|---|---|---|
| Premier contact, vivres | 167 sur 167 | 271 sur 271 | 34 sur 34 | 777 sur 777 | 705 sur 705 | 611 sur 611 |
| Premier contact, trancher | 172 sur 172 | 271 sur 271 | aucune | 903 sur 903 | 501 sur 501 | 595 sur 595 |
| Premier contact, assaut | 213 sur 214 | 342 sur 342 | aucune | 988 sur 988 | 1 143 sur 1 143 | 931 sur 931 |
| Le détour | 229 sur 230 | 383 sur 383 | 18 sur 18 | 1 236 sur 1 236 | 820 sur 820 | 868 sur 868 |
| La lampe | 146 sur 149 | 203 sur 203 | 80 sur 80 | 1 008 sur 1 008 | 1 404 sur 1 404 | 817 sur 817 |
| Le dédale | 221 sur 222 | 394 sur 394 | 13 sur 13 | 1 642 sur 1 642 | 1 809 sur 1 809 | 635 sur 635 |
| Carmin | 159 sur 165 | 252 sur 253 | 10 sur 10 | 1 830 sur 1 830 | 2 347 sur 2 347 | 527 sur 527 |

Graines 1 à 10 et 211 à 220, vingt parties par ligne. Une cause qui n'existe pas : 0.

**Le code livré, sur des graines jamais lues, 221 à 230, une seule fois, les sept plans et lieux** : chutes écrites **665 sur 665** ; la plus lourde **1 052 sur 1 058** ; une cause qui n'existe pas **0** ; hausses 109 sur 109 ;
corps 4 027 sur 4 027 ; Trésor 4 399 sur 4 399 ; côtés **2 414 sur 2 416**. Les six : quatre égalités à moins de 0,05 S, et deux où une cellule usée jusqu'à la mort compte à part (§ 7).
Les deux côtés faux sont ceux d'un même pouls (vivres 222, tic 2 759) : une cellule mangée en dix tics a pesé plus que celle qui tenait depuis soixante.

Les côtés : celui qu'écrit la feuille, avec ses deux voisins, porte la moitié au moins de la perte vraie.

## 3. Ce que la mesure a contredit

Quarante parties, 3 053 pouls, comptés avant d'écrire une phrase.

- **« Presque tout devient des cellules » : non.** Un gain positif va au tissu pour 44 à 58 %, au sucre des veines et aux chantiers pour 22 à 28 %, aux réserves des cellules pour 16 à 24 %, au Trésor pour 2 à 4 %.
- **« Ton corps grandit, tient, ou maigrit » ne suffit pas.** Le gain est positif et le corps perd des cellules dans 18 à 24 % des pouls : « grandit » serait faux. D'où six états, le nombre de cellules quand c'est lui qui bouge.
- **Un flocon qui donne moins n'est pas épuisé, trois fois sur quatre.** Tes cellules y sont pleines et boivent moins : « donne moins ». « Se vide » n'est écrit que si des cellules n'y trouvent plus de sucre.
- **La première cause n'est pas un flocon** : ce sont les cellules qui maigrissent, 119 chutes sur 367. Puis le combat 63, l'Entretien 46, la coupe d'Azur 43, un flocon plein 43, un flocon qui se vide 14, vide 11, le scalpel 11.
- **Une hausse causée par une Morsure est trop rare** : cinq en quarante parties. Elle n'a pas de phrase. Seul un Appel, une Route ou un Tenir en a une.

Le Trésor reste figé avec un gain positif dans 38 à 44 % des pouls ; dans 99 % d'entre eux, le cœur n'a pas assez de sucre (φ de 0,6 ou moins). C'est ce que dit « ton corps boit le sucre avant ton cœur ».

## 4. Quatre défauts trouvés après le jugement

Le jugement ne lisait que Premier contact, et ni les côtés ni l'état du corps au pouls d'un scalpel. En jugeant les autres lieux, puis la feuille :

- **La lampe passait pour le scalpel.** « Le scalpel t'a pris : − 33 S » pendant que la lampe brûlait (graines 3, 7 et 8). Le prix d'une carte et le sel passaient pour de la maigreur, le Trésor d'un cœur mort pour de l'usure. Trois colonnes de plus au champ 54 ; ce que l'écran ne sait pas nommer se tait au panneau, et la feuille l'écrit « autres pertes ».
- **Le côté des cellules qui maigrissent était faux dix-neuf fois sur 308.** Il comparait deux fins de pouls, et comptait les cellules coupées. Il est lu trois fois par pouls, sur les cellules reliées, vu du cœur où il est maintenant ; il ne se dit qu'à partir de 2 S et des trois quarts de la perte. Le même calcul sert à l'usure.
- **Le scalpel et une carte prennent juste après le bilan.** Le chiffre disait + 3 S, « Ton corps garde du sucre », et douze S venaient de partir. À ce pouls et au suivant, la rangée ne dit que ce que les cellules ont fait.
- **Huit cellules de moins, et « Ton corps tient »** (Le détour 10) : le tissu n'avait presque pas bougé, les Trésors avaient tout pris. Il maigrit dès qu'il perd des cellules et du tissu.

## 5. Vu sur la vraie page

Premier contact 5 et La lampe 3, joués à la main du pilote, console lue : aucune erreur.

| lieu, taille, instant | ce que le joueur lit |
|---|---|
| Premier contact 5, trois tailles, 0 à 150 s | « Ton corps grandit : + 6 cellules », « Trésor 0 / 15 S : rien n'y arrive », puis « Flocon de départ vide : − 12 S » ; la feuille s'ouvre dessus |
| La lampe 3, 823 × 707, 345 s | « Flocon du bas à droite coupé de toi : − 4 S » |
| La lampe 3, 1400 × 966, 370 s | − 66 S par pouls, « Brûlé par la lampe : − 64 S » ; 823 × 707 : − 62 et − 66 S ; téléphone : « − 72 S » dans l'addition, sous la Menace |
| La lampe 3, 823 × 707, 390 s | « Second cœur fondu : − 39 S » |
| La lampe 3, téléphone, 400 s | la feuille : « Des cellules maigrissent, surtout vers le bas : 2 S de moins », « Mal nourries, elles brûlent leur matière. », puis le Revenu et ses trois flocons |

Trouvé là : au téléphone, « Brûlé par la lampe : − » finissait une ligne et « 72 S » commençait l'autre. Le signe, le nombre et le S ne se séparent plus.

Le panneau prend une rangée de plus, aux trois tailles : 246 × 140 au lieu de 241 × 120 en 823 × 707, 332 × 186 en 1400 × 966 ; au téléphone, la rangée est sous l'addition, 40 px. Il s'élargit pour une cause longue ; la bulle le sait.
Les captures ne sont pas au dépôt.

## 6. Essais et mutations

- `tests/comptes-194.test.mjs`, huit essais (le champ 54 contre le livre du monde, dans cinq parties) ; `tests/gain-194.test.mjs`, 27 essais (les parties jugées par le monde, puis chaque phrase sur des pouls fabriqués) ; `tests/sondes-t2b3a.test.mjs`, une fumée. Chacun vu échouer avant son code.
- `tools/sondes/mutations-t2b3a.mjs` : **276 mutations, 276 prises** (`releves/t2b3a-mutations.jsonl`), une par règle et une par phrase. Neuf survivaient aux premiers passages : huit essais refaits ou ajoutés, un test redondant ôté du code. Le relevé du jugement : `releves/t2b3a-juger.jsonl`.
- **Essais d'avant changés, leur forme d'avant et la décision citées dans chacun.** `gain-172` (six), `causes-184` (d, h) et `captures-s2e` (3, 10) : la cause est au panneau, plus au carnet, et nomme plus que deux causes. `ui-u1` (U1-5) : le panneau fait 246 px au lieu de 212.
  Quatorze essais de trame suivent le champ 54 et la taille : `trame`, `trame-format`, `trame-j2`, `trame-s1`, `trame-acte2-i2`, `lecteur-trame`, `lecteur-trame-acte2`, `partie`, `perf-j2`, `ui-u1`, `autodigestion-acte2`, `victoires-v1`, `vivres-s1`, `etat`. Aucun sauté ni affaibli.
- Deux essais ont corrigé mes mots, sans être touchés : 186-4 (« s'épuise » est devenu « se vide ») et I5 (« La lampe t'a brûlé », le nom du lieu, est devenu « Brûlé par la lampe »).
- Motifs suivis dans `mutations-s2e`, `mutations-s2c2`, `mutations-s1c` et `mutations-l1`, rejouées : toutes prises, sauf F33 de `mutations-s2e`, qui survivait déjà avant ce lot (vérifié sur aa27cf0a).

## 7. Ce qui reste

- **Une cause peut ne peser que 1 S** pour une chute de 3 : plusieurs petites baisses s'ajoutent. La phrase est vraie, elle n'explique pas tout.
- **Une cellule usée jusqu'à la mort, sans voisine, est à la ligne « cellules isolées mortes »**, pas à l'usure : la trame ne les sépare pas. Deux causes sur 1 058 en changent. Il faudrait une colonne de plus, quatre octets.
- **Au téléphone, « rien n'y arrive » n'est que sur la feuille** : la place manque à côté des trois pastilles.
- **Un flocon sans direction à lui est « un flocon »** : deux flocons du même côté ne se distinguent pas par un mot. La feuille non plus ne dit pas lequel.
- **Lichen et Troc** (acte II, hors des lieux livrés) font entrer ou sortir du sucre que le champ 54 ne compte pas : les comptes ne tombent pas juste, et l'écran se tait.
- **Le numéro du champ a changé à la réunion** (décision 195 e, § 0.77) : `coups` (T2b-3b) garde le champ 54, `comptes` est le 55 (§ 8). Partout au-dessus, « champ 54 » et « 79·N + 18 424 octets » disent la branche d'avant la réunion.

## 8. La réunion avec T2b-3b, et la décision 198 (b, d, e)

**La réunion.** T2b-3b (d7ec1b2e) est reçu dans claude/t2b-3 par une fusion, ffb18bdc. `coups` garde le champ 54, 36 octets ; `comptes` est le champ 55, 176 octets, à 79·N + 18 284. La trame fait **79·N + 18 460 octets** : 872 924 à Éveil, 1 045 144 à 114 × 114.
Les essais de taille ont été refondus une fois, leur forme d'avant citée. `etat-identique.mjs` n'a plus qu'une option, `--hors=coups,comptes`. Les deux relevés sont hors de l'empreinte (`modele.md` § 3.32 et § 3.33).
Huit parties rejouées contre aa27cf0a, 1 200 tics chacune : aucun écart d'état.
Les collisions que Git ne voit pas, trouvées : deux essais qui lisaient « le dernier champ », la liste des parties de `trame-format`, une mutation de T2b-3b (A13) et une de S1-1c (C5) sur l'empreinte. Rien dans `hud.js`, `ressenti.js`, `corps.js` et `fins.js` : les deux lots n'y touchent pas les mêmes règles.

| point | avant | maintenant |
|---|---|---|
| (b) la ligne d'outil | « écart 0,0 S · arrondi 0,0 S », en bas de la feuille, et avant le premier pouls | rien ; sans ligne à y dire, « Pourquoi » s'ôte. Les deux mots quittent le lexique. Le compte juste reste dans `bilan`, `matiere-acte1` et `gain-194` |
| (d) l'état du corps sous une cause | toujours dit | dit s'il va dans le sens de la cause |
| (e) le seuil de 3 S | `BAISSE` dans `gain.js`, `MORSURE_DITE` dans `fins.js` | `SEUIL_DIT`, dans `textes/gain.js`, lu par les deux |

**Le sens d'une cause (d).** Sous une chute : « maigrit » et « puise dans son sucre ». Sous une hausse : « grandit », « épaissit », « garde du sucre ». Quand c'est ton corps qui coûte plus, il a grandi, ou ses veines ont épaissi : « grandit » et « épaissit », jamais « maigrit ».
« Tient » ne se dit que sans cause. Le panneau ne change pas : il disait déjà l'un ou l'autre.

**La capture n'était pas un cas rare.** Sept plans et lieux, graines 231 à 233, 21 parties : une cause est écrite à 630 pouls ; la feuille disait l'état à contresens à **328** d'entre eux, plus d'un sur deux. **0 maintenant**, 302 états dits, tous justes.
Sur la tête réunie, les mêmes 21 parties : 185 chutes sur 185 ont leur cause, 294 sur 294 la plus lourde, hausses 32 sur 32. C'est un réglage, pas un jugement.

- Essais : `tests/gain-198.test.mjs`, cinq, vus échouer (f7d3e246). Changés, forme d'avant et décision citées : `gain-194` (la feuille, la suite d'une cause sans conseil), `hud` (B2), `lexique`, `coups-194` et `comptes-194` (les numéros).
- `juger-194.mjs` compte maintenant `sousCause`, `sousDites` et `contraires`, et juge l'état que dit la feuille, pas seulement celui du panneau.
- Mutations : quatorze de plus (R), H10 refaite, toutes prises : **290 sur 290**. R12 survivait d'abord, l'essai (e) a été complété. Rejouées pour la réunion : A13, C5, L1 et L2 de `mutations-t2b3b`, G2 de `mutations-s2e`, prises ; U4 de `mutations-i4c`, dont ma ligne de `hud.js` avait pris le motif (deux essais rouges à la CI de 023bb3f3), refaite et prise.
  Au banc distant, les deux lots entiers sur la tête réunie : **290 sur 290 et 122 sur 122**.
