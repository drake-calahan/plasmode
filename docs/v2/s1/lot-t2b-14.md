# Lot T2b-14 : l'étiquette d'un aperçu, une coupe après une autre, les bulles qui ne sont plus vraies

Trois points vus sur la sortie 23. Aucune règle ne change : ce lot ne touche aucun fichier de `src/logique`.

**Verdict.**
- **Dans un aperçu, le prix ne couvre plus aucun mot**, ni aucun signe : il en couvrait dans plus d'un aperçu sur quatre (§ 1).
- **Après une vraie coupe, l'écran ne dit plus « Pas de coupe »** : « Pas d'autre coupe : Azur a perdu ce bout de bras. » (§ 2).
- **Une bulle de première fois se ferme quand ce qu'elle décrit n'est plus vrai.** La règle vaut pour toutes, plus seulement pour trois (§ 3).

## 1. L'étiquette du prix

Un aperçu de Poussée toutes les trois secondes, une image par taille, la même partie avant et après. Graines 1 à 20.

| aperçus où l'étiquette du prix couvre un mot | 1400 × 966 | 823 × 707 | 390 × 844 |
|---|---|---|---|
| ceux qui agissent, 60 parties, 1 666 aperçus : avant | 447 | 492 | 526 |
| plus d'un tiers du mot | 175 | 202 | 308 |
| après | **0** | **0** | **0** |
| celui qui attend, 20 parties, 138 aperçus : avant | 4 | 16 | 14 |
| après | **0** | **0** | **0** |

Les plus couverts : « Bras coupé », « Tu perds ici », « Appel s'éteint », « Coupe d'Azur ». Elle passait aussi sur une marque sans mot, 256, 307 et 309 fois ; après, 0.

**La règle.** L'étiquette du prix prend sa place d'abord, comme un panneau. Un signe se pose ailleurs, ou se tait tant que l'aperçu dure. L'aperçu fermé, il revient.

**La cause.** Un signe garde sa place une seconde de jeu avant de céder. Un aperçu met la partie en pause : la seconde ne passait jamais.

**Le prix.** Un mot écrit juste avant l'aperçu se tait dans 100, 122 et 88 aperçus sur 1 318, 1 318 et 1 310 ; avant, 71, 72 et 65. Chez celui qui attend : 1, avant comme après.

Un cœur ou une épingle d'Azur juste sous l'étiquette se cache aussi : l'étiquette est pleine, il n'en restait qu'un bout. Les étiquettes d'une visée, qui suivent la souris, ne changent rien : un signe ne fuit pas le doigt.

## 2. Une coupe annulée, après une vraie

Avant, sur 40 graines : ceux qui agissent, 120 parties, 426 vraies coupes, 138 annonces tombées, dont **11 à moins de dix secondes d'une vraie coupe**, dans 9 parties. Ceux qui attendent, 80 parties : 69 coupes, 15 tombées, aucune si près. Le cas est rare, mais il tombe quand on regarde sa plaie. Après, les onze disent « Pas d'autre coupe » : neuf avec le bout de bras perdu, deux sans la raison.

| ce que dit la trame | moins de dix secondes après une vraie coupe | sinon, comme avant |
|---|---|---|
| le bout de bras d'Azur est mort | Pas d'autre coupe : Azur a perdu ce bout de bras. | Pas de coupe : Azur a perdu ce bout de bras. |
| Azur s'est éloignée | Pas d'autre coupe : Azur n'est plus assez près. | Pas de coupe : Azur n'est plus assez près. |
| elle ne le dit pas | Pas d'autre coupe. | Azur n'a pas coupé : elle n'a rien tranché. |

- « Vraie coupe » : la même rivale t'a pris des cellules. Une coupe qui n'a rien pris ne compte pas.
- Une coupe que tu as parée garde sa phrase : « Coupe d'Azur parée ».
- « Azur renonce » serait faux : elle n'a rien décidé, elle a perdu de quoi couper.

**Relu dans le monde**, graines 1 à 10 : ceux qui agissent, 40 parties, 179 annonces, 711 relectures, **0 fausse** ; celui qui attend, 10 parties, 17 annonces, 72 relectures, 0 fausse.

## 3. Les bulles de première fois

Avant, trois bulles sur quatorze se fermaient quand elles cessaient d'être vraies : « Ton Appel », celle d'un Relier, « Cœur repu ». Les autres restaient leurs dix secondes. Graines 1 à 40, la part du temps d'une bulle où elle dit une chose fausse :

| avant | à × 1 | à × 2 | à × 4 |
|---|---|---|---|
| ceux qui agissent, 120 parties : « Délié » | 8 % | 15 % | 39 % |
| « Pont » | 4 % | 4 % | 32 % |
| « Tu mords » | 2 % | 8 % | 13 % |
| ceux qui attendent, 80 parties : « Délié » | 14 % | 21 % | 34 % |
| « Pont » | 5 % | 4 % | 23 % |
| **après, toutes les bulles** | **0** | **0** | **0** |

« Après », à un détail près : la bulle « Délié » part parfois un dixième de seconde après la couture (13 fois à chaque vitesse, sur 200 parties).

**La règle.** À chaque trame, l'écran relit ce que dit chaque bulle, montrée ou en attente. Ce n'est plus vrai : elle s'en va. Trois ne changent jamais et restent : l'objectif, Azur, Carmin. Un essai tient la liste : une bulle neuve doit y dire ce qui la rend fausse.

- **Partie avant d'être lue, elle revient** à la prochaine fois. Lue : quatre secondes à l'écran, la même durée que les phrases de signe (219 c). La croix, son geste, ou ses dix secondes la ferment pour de bon.
- **Elle ne clignote pas** : ses venues s'ajoutent, et elle vient trois fois au plus. Sans cette règle, à × 4, « Délié » venait dix-sept fois dans une partie, et « Cœur repu » onze.
- **« Délié » suit la part qui reste** : l'une recousue, une autre encore déliée, elle va sur l'autre. « Pont » de même.
- **Une bulle qui attend son tour suit ce qu'elle désigne.** Avant, elle gardait la place et le temps du tic où elle s'était mise à attendre : dans l'essai, elle annonçait la coupe dans dix secondes, à cinq secondes de la coupe. Cela valait pour le scalpel, Azur et Carmin.

**Ce qui reste.** À × 4, une chose vraie une demi-seconde montre sa bulle une demi-seconde. « Cœur repu » vient trois fois dans 70 parties sur 175 : on a pu ne pas la lire. Avant, c'était pire : une seule image, et elle comptait comme lue.

## 4. Vu sur la vraie page

Trois tailles, aucune erreur à la console. Images dans le dossier du projet, `travail/t2b14/`.
- **L'aperçu d'une Poussée près d'Azur** (trancher, graine 2) : le prix en clair ; « Bras coupé » se pose plus bas à 1400, « Azur perd ici » plus bas à 390.
- **Une coupe, puis une autre qui tombe** (la même partie, 2:11) : « Pas d'autre coupe : Azur a perdu ce bout de bras. », sous « Azur t'a coupé : − 8 S ».
- **« Délié »** (Le détour, graine 1, à 823) : la bulle est là à 6:18, partie à 6:19, la part recousue.
- **Le cœur d'Azur, vu puis perdu de vue** (attendre3, graine 5 ; assaut, graine 4) : son losange au cœur creux, là où tu l'as vu.

**Vu, pas corrigé** : le mot qui s'écarte du prix peut se poser sur les petits ronds de l'aperçu, ceux des cellules à naître (1400, « Bras coupé »).

## 5. Les essais, les mutations et les lignes touchées

- Trois fichiers neufs, vus échouer avant leur code : `apercu-t2b14` (4 essais), `apres-coupe-t2b14` (4), `bulles-vraies-t2b14` (8). `sondes-t2b14` relit les relevés.
- **Essais changés, forme d'avant citée** : `fin-coupe-215` et `ligne-presse-215` (la phrase après une vraie coupe) ; `carmin-i5` et `carmin-i5b` (la partie d'essai annonçait un site mûr sans le site : la bulle de la Citerne n'y était pas vraie).
- `tools/sondes/mutations-t2b14.mjs` : **44 sur 44 prises**, sur la réunion. Deux avaient d'abord survécu (B8, B17) ; leurs essais sont resserrés.
- Mutations d'avant refaites, prises : 157 P4 ; s2c1 B1 ; s2f F3, F4 ; s2i I3, I5 ; T2b-9 D5, U3, U4, W8, W10, W11 ; T2b-4 X6.
- Les 535 mutations d'avant dont un essai ou un fichier a changé, rejouées : 532 prises. **Les trois autres survivaient déjà sur la sortie 23**, rejouées là aussi : 162 E13 (la carte oublie les flocons d'avant, déjà au registre), s2e F33 (en lieu encombré, la cause se cache au lieu de chercher une rangée de plus), T2b-1c U2 (une petite part séparée se dit après une rupture tue).
- Sonde : `tools/sondes/ecran-t2b14.mjs` (aperçus, lignes, bulles). Ce qui est vrai s'y lit dans la trame et dans le monde, jamais par le code de la bulle.
- Relevés : [aperçus](releves/t2b14-apercus.jsonl), [lignes et bulles](releves/t2b14-lignes.jsonl), [vérité](releves/t2b14-verite.jsonl), [mutations](releves/t2b14-mutations.jsonl).

| fichier | endroit | quoi |
|---|---|---|
| signes.js | `reserver`, une ligne ; l'en-tête | § 1 |
| trace-ordres.js | `ordresDans`, `apercu` | § 1 |
| ressenti.js | `sansCoupe`, `coupeA`, `coupePar`, `APRES_COUPE` | § 2 |
| textes/ressenti.js | `ligneSansSuite` | § 2 |
| rencontres.js | `lire`, `trame`, `suivie`, `montrees`, `LUE` | § 3 |
| vue-ecran.js | `encoreDeliee`, `RELIEES` | § 3 |
| premieres.js | `LUE` vient de rencontres.js | § 3 |

`place-signes.js`, `ligne-bas.js` et `hud.js` ne sont pas touchés.

## 6. Réunion de la sortie 24, avec T2b-13

La branche `claude/t2b-sortie-24` part de ce lot et fusionne `claude/t2b-13` (003792a1). Un seul conflit, dans l'aide `pageDe` des essais : elle garde les deux ajouts. Relus à l'œil : `signes.js`, `premieres.js`, `ressenti.js`, `vue-ecran.js`, que les deux lots ont touchés. Rien ne s'y contredit.

| sur la réunion | ceux qui agissent | celui qui attend |
|---|---|---|
| une coupe annoncée et sa fin | 40 parties, 711 relectures, 0 fausse | 10 parties, 72, 0 |
| causes, états et lignes du Trésor | 12 parties, 259, 595 et 372, 0 fausse | 10 parties, 131, 844 et 143, 0 |
| le prix sur un mot, aux trois tailles | 839 aperçus, 0 | 89, 0 |

- « Azur lui barre le passage » (233 a) : dit 389 fois en 40 parties, 0 fausse.
- 647 mutations de T2b-4, T2b-9, T2b-13 et T2b-14 rejouées : 646 prises. U7 de T2b-13 survivait ; son essai est resserré dans 003792a1.
