# Seconde contre-épreuve de la tâche S1-2c1, après ses corrections (décision 70 f)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2c1. Tête éprouvée : `claude/barre-ordres` = 79c5b066, seize commits après
f003d028 (`contre-s1-2c1.md`, renvoyé). Copie propre : `/tmp/contre-s1-2c1-b` ; l'historique et les mutations se jouent dans des copies
jetables. Tout est joué **sous charge** (4 cœurs partagés, `nice -n 19`). Aucune mesure de temps.

**Verdict : tenu.** Les cinq défauts (D1, D2, D3, m1, m2) sont corrigés, aucun n'a été refusé, et chaque correction est reproduite. Aucun
défaut bloquant ni majeur ne reste. Deux mineurs neufs (n1, n2), à prendre avec la tâche suivante ; ils ne demandent pas de troisième passe.

## 1. Défaut par défaut

| Défaut | Avant, rejoué à f003d028 | Après, à 79c5b066 | Verdict |
|---|---|---|---|
| **D1**, la bulle dit l'inverse | « Servir d'abord », la priorité ôtée, aucune ligne | « Déjà servie d'abord : ne plus l'être », puis « Cette épingle ne passe plus d'abord. » Capture à 823 × 707 regardée : bulle entière, hors du panneau de l'objectif | tenu |
| **D2**, la question perdue | `null` après la pioche, sans un mot | la même question est là. Au hasard, § 3 : 778 questions perdues sur 2 000 suites avant, **0 sur 9 000** après. La fiche de l'objectif aussi (perdue avant, rendue après) | tenu |
| **D3**, une Route alloue | 49 octets par dessin sans Route, 297 avec | **49 dans les deux cas**. Neuf états d'ordre mesurés : 81 à 769 avant, 49 au plus après, comme au repos | tenu |
| **m1**, un second jeton | deux `appeler` pour [D'abord], deux pour [Tenir] | un seul pour chacun ; l'ordre arrive à l'Appel déjà parti. Mais voir n1 | tenu |
| **m2**, sept règles sans essai | X2, X4, X7, X9, X11, X12, X13 survivaient | les sept prises ; X4 cite sa forme d'avant | tenu |

La règle gardée pour D1 (redonner « d'abord » l'ôte) est celle du § 2.2 du cahier du sprint : la commande « le retire si l'épingle le porte
déjà ». Ce n'est donc pas un refus.

D3, l'essai versé : la variante « route » d'`allocations-ecran.mjs` donne 74,8 octets par redessin (trames 1 000) et 77,0 (trames 400), 0
ramassage, seuil 96 ; à son commit d'essai (41a8b845), 4 617 et 11 ramassages. Il est vert dans la CI.

## 2. Essais avant le code

Aucun commit d'essais ne touche `src/` ; les 16 commits portent les deux lignes de fin ; `git diff --stat f003d028..79c5b066 -- src/logique` : vide.

| Essais | Échecs à leur commit | Au commit du code |
|---|---|---|
| fae4e4b5 (D1, m1) | 12 sur 12 | 46027da5 : 12 sur 12 verts |
| 84bc10a9 (D2) | 5 sur 17 | 14766152 : 17 sur 17 |
| f272c3cf (D2) | 1 sur 18 | 1cf60346 : 18 sur 18 |
| 41a8b845, 23fc2033 (D3) | hors du seuil ; 1 sur 26 | 4abf1bcf : dans le seuil ; 26 sur 26 |
| 5e9678ae, 5ef774f9 (suite de D1) | 1 sur 20, puis 2 sur 21 | 5f3e7bf2 : 21 sur 21 |
| fe45e9ca (m2) | aucun, le code était juste : nés verts, comme dit | prouvés par leurs mutations |

## 3. Suite complète, sondes et page

- **CI**, lue par `gh api`, run 51635593055 au commit 79c5b066 : 3 226 essais, 3 220 réussis, 6 échecs (678, 679, 851, 853, 854, 2985), **la
  dette nommée seule**, aucun intermittent. Run 51629879358, à 65454908 : les mêmes.
- **`npm run verifier`** : code 0. Les 50 sondes `mutations-*.mjs --verifier` : code 0.
- **Vraie page** (Chromium du conteneur, graine 1). Barre aux deux lieux et aux trois tailles, que l'auteur n'avait pas rejouée : 45 et 72
  relevés, **identiques au relevé versé, au pixel** ; cases de 72, 56 et 56 px, 0 qui bouge, 0 coupé. Gestes : Premier contact à 823 × 707, 29
  ordres sur 29 ; Le détour à 369 × 905, 23 sur 23 ; mêmes comptes, mêmes suites et mêmes commandes. 0 erreur de console.
- **Au hasard, autour d'une question ouverte** : pioche, Azur à merci, addition, glisser perdu ou annulé, zoom, pause, lentille, Pouls, fenêtre
  perdue, une à six fois ; la fiche de l'objectif en plus dans 3 000 des 9 000 suites. 0 question perdue.
- **Au hasard, en vraie partie** (Premier contact, quatre moments, trois graines) : 292 [D'abord] et 104 [Tenir] donnés à la pause. Tous les
  Tenir se posent. 43 [D'abord] sont refusés et l'écran le dit (raison 35, déjà là). Sept autres posent leur épingle à la cellule touchée, à une
  ou deux cellules du flocon que la bulle nomme, et elle passe bien d'abord. Les deux se voyaient déjà, à l'identique, à f003d028.

## 4. Mutations

Celles de l'auteur : **91 sur 91 prises**. La 92e, H1, jouée à part : 3 221 octets par redessin pour un seuil de 96, prise.

Les miennes, 24, contre neuf fichiers d'essais (180 essais) : 14 prises, 10 survivent. Les six qui ont un effet, rejouées ensemble contre les 56
fichiers d'essais qui touchent le contrôle ou le dessin (641 essais) : toujours 0 échec.

| Mutation | Sort |
|---|---|
| Y2, Y4, Y19 (D2) : la question revient pendant un glisser ; la Route remplacée se tait ; T ne vise pas la question recouverte | prises |
| Y6, Y7 (D1) : « d'abord » ôté se dit encore donné à la pause ; la trame suivante ne décide plus | prises |
| Y8, Y10, Y11, Y12, Y18 (m1) : deux « d'abord » promis ; l'Appel sous verrou oublié ; « d'abord » à l'épingle qui s'en va ; Tenir redonné ; la goutte cherchée du mauvais côté | prises |
| Y14, Y23 (bulle), Y15, Y17 (Route) : le mauvais côté ; loin du point ; la queue du chemin d'avant ; le chemin jamais refait | prises |
| **Y1, Y9, Y16, Y20, Y21, Y24** | **survivent, avec un effet visible : n2** |
| Y3, Y5, Y13, Y22 | survivent ; aucun effet trouvé (Y3 : la garde est redondante, armer un ordre abandonne la question) |

## 5. Défauts

**n1, mineur : [Tenir] sur ton corps peut partir sur un Appel au sol voisin.** `src/interface/ordres.js`, `viserTenir`. Né de la correction de m1.
La goutte d'un Appel se dessine au-dessus de sa cellule, donc parfois sur ton corps. Tant que cet Appel est en route (à la pause, noté, ou
sous le verrou d'une épingle remplacée), [Tenir] visé là le prend, sans regarder si sa cible peut être tenue. La bulle dit « Tenir ce bras » ;
le bras ne reçoit rien. L'ordre va au sol et la règle le refuse (« Ton corps n'est pas encore à cette épingle : attends qu'il y arrive. »).
Vu sur une vraie partie (Premier contact, graine 1, tic 161 ; corps [19, 58], sol [19, 60]) : refus au 2e tic à la pause ; en jeu, avec une
épingle remplacée, au 52e. À f003d028, Tenir se posait en (19, 58).

```js
import { banc } from './tests/aides/ordres-s2c1.mjs';   // à la racine : node --input-type=module -e "…"
const b = banc({ monde: { jetons: { libres: 2 } } }); b.glisser([56, 52], [60, 54]);   // l'Appel au sol, à la pause
b.ordre('tenir'); b.survol([60, 52]); console.log(b.etat().visee.mot, b.etat().visee.x, b.etat().visee.y); b.clic([60, 52]); console.log(b.soumis);
// 79c5b066 : Tenir ce bras 60 54, un seul `appeler` ; f003d028 : Tenir ce bras 60 52, et `appeler` … ordre: 'tenir' en (60, 52)
```

Pourquoi mineur, alors que la nature est celle de D1 : il faut un Appel posé une ou deux cellules sous ton corps, encore en route, et viser juste
sa goutte. Compté à quatre moments de la partie : 0,04 à 0,08 % des couples sol et corps. Rien n'est perdu en silence, et l'ordre se redonne.
Attendu : `viserTenir` ne prend l'Appel en route que si `tenirConvient(vue, a.x, a.y)`, comme pour une épingle posée ; sinon Tenir part sur le corps
visé. Un essai.

**n2, mineur : six règles des corrections sans essai qui les garde** (§ 4). Le code est juste ; ce que la mutation donnerait :

| Mutation | `src/interface/` | Le code muté | Effet, vu sur le banc |
|---|---|---|---|
| Y24 | `controle.js`, `rendreTenir` | la ligne `if (appelEnRoute(d.x, d.y) !== null) …` ôtée | un Tenir promis à un Appel sous verrou prend un second jeton : m1 revient par cette porte |
| Y21 | `controle.js`, `oublierDabord` | la ligne `if (dabordPromis()) appelsDus = …` ôtée | un Appel noté reprend « d'abord » à l'épingle qui l'a reçu après lui |
| Y20 | `controle.js`, `rendreDabord` | `&& porteuse() !== n` ôté | « d'abord » promis est ôté à l'épingle qui le porte déjà |
| Y1 | `controle.js`, `case 'objectif'` | `garderQuestion()` devient `question = null` | la fiche de l'objectif perd la question sans un mot : D2 revient par cette porte |
| Y9 | `controle.js`, `rendreTenir` | `if (v.tic < d.tic) continue;` ôté | un Tenir promis part dans la partie suivante |
| Y16 | `trace-ordres.js`, `mesuresDe` | `M.e !== e` devient `M.e === 0` | les jalons gardent leur taille quand l'échelle de l'écran change |

Attendu : un essai pour chacune ; Y24 et Y1 d'abord, qui gardent une correction de la première contre-épreuve.

**Remarque, sans défaut** : l'essai de fumée de `tests/sondes-s2c1.test.mjs` a changé de titre (il nomme F, G, H et X en plus) sans citer
l'ancien. Il vérifie plus qu'avant ; le citer à la prochaine retouche.

## 6. Au directeur

Des cinq points du rapport (§ 8), aucun ne bloque. Mon avis :
1. *Redonner « d'abord » l'ôte* : garder, c'est la règle écrite, et l'écran la dit avant et après.
2. *[Tenir] sur une épingle « d'abord » perd la priorité sans mot* : d'accord avec la proposition, la redonner à la nouvelle épingle. La règle du
   § 2.2 la fait tomber (« remplacée »), mais l'écran ne le dit pas.
3. *Un ordre neuf remplace la question recouverte* : l'écran ne le dit que pour une Route. Le dire aussi pour les autres serait dans l'esprit
   du critère 1 ; à la base, c'était déjà muet.

## 7. Ce que je n'ai pas rejoué

Les quatre autres tables de gestes (l'auteur les a rejouées). La suite complète, lue dans la CI. L'essai d'allocations en entier : ses variantes « route » et
sans panneau à la main, le reste dans la CI. Les allocations du navigateur lui-même : la toile des essais est muette. Mes mutations n'ont vu ni
les automates ni `verifier-ecran`.
