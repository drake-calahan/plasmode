# Contre-épreuve du lot R3 (le Lichen ; décision 102 f et i)

Agent des contre-épreuves, qui n'a écrit aucun commit de R3. Tâche éprouvée : R3-1 (`taches.md`), de 6db4ce8 à f0aa116
(14 commits après 6638172). Copie propre : `git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-r3 f0aa116` ;
copies jetables pour les mutations (`/tmp/contre-r3-mut`, `/tmp/contre-r3-mut2`, à f0aa116) et pour l'ordre et le
relevé de lot-r2 (`/tmp/contre-r3-ordre`, à 38ff1bb, 6db4ce8 puis 6638172). Tout au conteneur, **sous charge** (4 cœurs
partagés, charge relevée 2,85 à 4,20 pendant la suite), `nice -n 19`, au plus deux processus lourds à la fois. Aucun run de
CI dans ce lot ni dans cette contre-épreuve : aucun journal à relire.

**Verdict : non tenu (renvoyé).** Les critères portés sont reproduits (J3-21 six points sur six, point 5 sur 10 graines ;
décision 102 f ; décision 102 i), les 17 mutations de l'auteur sont prises, la suite et le vérificateur donnent ses
chiffres. Mais un défaut **majeur** reste (M1) : le drapeau `gue` que le lot ajoute à la commande `couper` passe par la file
des commandes, et une commande `couper` qui le porte saute l'acceptation territoriale d'une coupe étrangère, pour tout
organisme, joueur compris. Quatre mineurs (m1 à m4).

## 1. Ce qui est rejoué

### 1.1 Suite complète et vérificateur (copie propre, f0aa116)

| Commande | Résultat |
|---|---|
| `nice -n 19 npm test` | `# tests 2002`, `# pass 1996`, `# fail 6`, `# skipped 0`, `# duration_ms 945772` (sous charge). Échecs : 426 et 427 (coupe de tronc contournée, vraie boucle), 540 (exploration clairsemée), 542 et 543 (famine, tiers lointain), 1895 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») : les six de la dette, aucun autre, aucun échec d'allocation |
| idem, essais du lot | ok 250 « J3-20 (partie) » ; ok 573 et 574 (scène de tous les champs) ; ok 974 à 982 (les 9 essais de `tests/lichen.test.mjs`) ; ok 1257, 1260, 1261 (fumées mutations-r2, mutations-r3, lichen-r3) |
| `nice -n 19 npm run verifier` | code 0 ; « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour », « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 219 fichiers, syntaxe correcte » |
| `node tools/verif-j3.mjs --registre` | `"ok":true`, 114 critères (passe 9, a faire 77, en cours 27, echoue 1) |
| `node tools/verif-j3.mjs --taches` (avant cette contre-épreuve) | `"ok":true`, aucune violation ; attentes P0-2 et R3-1 (« aucune contre-épreuve inscrite ») |

### 1.2 Ordre essai puis code (`git log -p 6638172..f0aa116`)

Chaque commit d'essai précède le code qu'il garde : 6db4ce8 (essai) et 7846715 (fumée) avant 6cc0a91 (outil MD) ;
f69d16a, ba2334f, 38ff1bb (essais) avant 70d51b4 (code) ; 188ec87 (fumées) avant 39e3dcb (outils) ; c7fb8ba avant d5f5bd6.
Rejoué dans `/tmp/contre-r3-ordre` :
- à 38ff1bb (essais posés, code absent) : `node --test tests/lichen.test.mjs` échoue à l'import
  (`ERR_MODULE_NOT_FOUND … src/logique/rivales/lichen.js`, `# pass 0`) ; `node --test --test-name-pattern="scène de tous les
  champs : chaque champ" tests/etat.test.mjs` : `not ok 1`, « des exclus ne sont pas dans l'instantané », `# fail 1` ;
- à 6db4ce8 : l'essai « J3-20 (partie) » passe (le code de partie.js existait déjà) ; il est vu échouer sous MD (§ 1.4),
  ce que dit le rapport ;
- a0ad17d (code) n'a pas d'essai neuf : il répond à l'échec de la fumée de mutations-r2 (1257), un essai déjà commis ;
  lecture acceptée.
- **Exception** : le changement de `trame.js` (70d51b4 : la case d'un télégraphe lue à `Math.floor` de ses bouts) n'a
  aucun essai, ni avant ni après (mutation C7, § 1.5 ; défaut m3).

### 1.3 J3-21, point par point (la lecture de l'essai, et ce que j'en ai rejoué)

| Point | Rejoué | Constat |
|---|---|---|
| Pouls (102 f) | ok 974 ; L15 prise | 120 tics et réfractaire 60 par `marquerRivale(org, 4)` ; battements 0, 120, …, 480 ; rivale de souche 4 d'un lieu chargé : 5 battements à 120 tics |
| Lieu (chargeur) | ok 975 ; L16, L17 prises | lumière posée (1, 0,4 en Float32), gué posé, valeur10 = 12 refusé |
| 1 | ok 976 ; L2, L4 et ma C4 prises | 0,0015 S à m = 1 (1e-12), rien à m = 0,4, rien au stock mobile |
| 2 | ok 977 ; L3, L5 prises | apporte[0] = sucre du tic à 1e-12, matière exacte à 1e-12 |
| 3 | ok 978 ; L1 prise | 100 décisions où une Morsure d'Azur aurait U > 0 : aucun candidat Morsure du Lichen |
| 4 | ok 979, 980 ; L6, L7 prises | Épargner pour 18 triplets ; Épargner fermé, aucun sort |
| 5 | ok 981 ; L8, L11 à L14, mes C1 et C6 prises | 10 graines sur 10, sur la scène à veine tenue (montage déclaré) ; sous Pacte (posé à la main), aucune coupe |
| 6 | ok 982 ; L9, L10 prises | ni télégraphe, ni refus, ni coupe sans jeton ; jeton perdu avant l'échéance : rien de publié |

La sonde de jeu, rejouée (`nice -n 19 node tools/sondes/lichen-r3.mjs --graines 1-10 --tics 6000 --json`, code 0), rend
exactement le bilan de l'auteur : part du joueur 0,9 (le Lichen gagne une graine), Lichen jamais éteint, sucre moyen
615,287 S (égal à apporte[0] graine par graine, par exemple 450,46452 et 450,46452 à la graine 1), **0 coupe du gué**,
D max du joueur 1 318,3 (seuil 1 800), jeton libre à 162 premières décisions de pouls sur 500, 0 Morsure, 0 Dévorer, 160,5
actions en moyenne. Les chiffres du rapport sur la sonde ne sont donc pas recopiés : ils se rejouent.

### 1.4 Décision 102 (i)

- MD : `nice -n 19 node tools/sondes/mutations-r2.mjs /tmp/contre-r3-mut2 --seules=MD --json` (depuis la copie propre) :
  `"tests":5,"echecs":1,"prise":true`, `not ok 5 - J3-20 (partie)`. Reproduit.
- Relevé de lot-r2.md § 4 point 1 : l'écriture citée (Q5 **et**, dans `pouls.js`, `car` = souche 3 ; période 30 et
  réfractaire 15 si `car`) posée à la main sur 6638172 dans `/tmp/contre-r3-ordre`, puis `nice -n 19 node --test
  --test-concurrency=2` sur les 15 fichiers nommés : `# tests 249`, `# pass 246`, `# fail 3`, not ok 32 (J2-01 a, état
  miroir), 52 (J2-01 Morsure souche 2 ou 3) et 212 (J3-23 (a), 6 000 tics). C'est le relevé de l'auteur ; Q5 seule
  donne 1 sur 249 (contre-r2.md). La copie est rendue (`git checkout -- .`).

### 1.5 Mutations

**De l'auteur** : `nice -n 19 node tools/sondes/mutations-r3.mjs /tmp/contre-r3-mut --json` (code 0 ; `git status`
de la copie vide après) : **17 sur 17 prises**, mêmes comptes que lot-r3.md § 5.1 (L2, L4, L15 : 2 échecs sur 9 ; les
autres : 1). L1 « Morsure du Lichen gardée », nommée par la partie 2 § 6.1, fait échouer « J3-21 (3) ».

**À moi** (script `muter.mjs` de mon bloc-notes, une à la fois dans `/tmp/contre-r3-mut2`, fichiers rendus après chaque
mutation, `node --test --test-concurrency=1`) :

| Id | Genre | Mutation | Essais | Résultat |
|---|---|---|---|---|
| C1 | signe | `sousPacte` lit `p.fin < monde.tic` | lichen | prise, 1 sur 9 (J3-21 (5)) |
| C4 | signe | le sucre retiré de la réserve (`prov[i] -= s`, `total -= s`) | lichen | prise, 2 sur 9 (J3-21 (1), (2)) |
| C2 | ordre | la garde du gué après le sort d'un cœur à merci | lichen, rivale | **survit**, 0 sur 43 (m1) |
| C6 | ordre | départage par l'indice avant la distance au gué | lichen | prise, 1 sur 9 (J3-21 (5)) |
| C3 | oubli d'état | `c.gue` non remis à `false` après la coupe du gué | lichen, rivale, carmin | **survit**, 0 sur 48 (voir M1) |
| C5 | oubli | la garde ne regarde pas la notion coupe à la décision | lichen | **survit**, 0 sur 9 (m2) |
| C7 | oubli | `trame.js` relit la case du télégraphe sans arrondi (forme d'avant) | lichen, trame-j2, lecteur-j2, observer-j2, branchements | **survit**, 0 sur 53 (m3) |

## 2. Lecture du diff

- Aucune donnée de lieu changée : aucun JSON de `src/logique/lieux/` dans le diff ; `CHAMPS_EN_ATTENTE` perd `lumiere` et
  `gue`, avec la forme d'avant citée (le cahier les donne à la partie 2, rang 13).
- Aucun essai affaibli, renommé ni retiré : la fumée de mutations-r2 garde son nom et cite sa forme d'avant (`length: 7`) ;
  `tests/etat.test.mjs` étend la liste des exclus d'un seul champ, forme d'avant citée.
- Aucune lecture de l'état logique par l'écran : `trame.js` est l'écriture de la trame (logique), pas une lecture.
- Règles proposées et non tranchées, toutes portées au directeur par lot-r3.md § 6 (et non cachées) : pouls de garde à
  120 tics, veine sur cellules révélées, départage par l'indice, garde avant le sort, coupe du gué sans acceptation,
  Épargner fermé sans sort (contre la décision 61 pour les autres rivales). Je n'y vois pas de règle neuve cachée, mais
  l'une d'elles est mal branchée (M1).
- `sousPacte` lit `etatJ2.pacte.fin`, que rien ne pose encore (R7) : l'essai le pose à la main.

## 3. Défauts

**M1 (majeur) : une commande `couper` qui porte `gue: true` saute l'acceptation territoriale.** La coupe du gué est une
« règle du lieu, pas une commande » (partie 2 § 2.3), mais le lot la fait passer par l'objet de commande : `coupe.js`,
`couperEtranger`, l. 213 de la tête, `if (c.gue !== true && !acceptee(monde, T, org, c))`. La commande du joueur
`couper` à cible étrangère appelle la même fonction avec l'objet soumis (`commandes.js` l. 212), et `soumettre` garde
tout booléen (`donneesSimples`, `monde.js` l. 324). Reproduction (un script de mon bloc-notes, `node gue-commande.mjs
/tmp/contre-r3`) : `sceneLichen({ graine: 1, notions: ['coupe'] })`, le joueur soumet `{ type: 'couper', org: 1, x0: 54,
y0: 12, x1: 54, y1: 18, cible: 2 }` sur le bord est du Lichen (territoire 2 en (54, 15), à 8 cellules de sa barre), puis
3 tics (`avancer`) en relevant les événements `refus`, `coupe`, `entaille` et `telegraphe` :

```js
const { monde, joueur, lichen } = sceneLichen({ graine: 1, notions: ['coupe'] });
soumettre(monde, { type: 'couper', org: joueur.id, x0: 54, y0: 12, x1: 54, y1: 18, cible: lichen.id, gue: true });
for (let t = 0; t < 3; t++) avancer(monde);   // sans le champ gue : refus « hors territoire »
```

- sans `gue` : `refus:hors territoire`, Lichen 49 → 49 cellules ;
- avec `gue: true` : `coupe:13`, Lichen 49 → 36 cellules.

Toute commande (joueur, automate, journal rejoué) peut ainsi couper n'importe quel corps étranger n'importe où. La
mutation C3 (drapeau non remis à `false` sur l'objet de travail partagé) survit aussi : rien ne garde la frontière entre la
coupe du gué et les autres coupes. **Attendu** : la marque de la coupe du gué ne vient jamais d'une commande (par exemple
`couper` de `commandes.js` refuse ou ignore `gue`, ou la coupe du gué passe par une entrée de `coupe.js` que la file des
commandes n'atteint pas), avec d'abord un essai vu échouer : la commande ci-dessus, avec `gue: true`, est refusée « hors
territoire » et le Lichen garde ses 49 cellules ; l'essai de C3 en plus.

**m1 (mineur) : l'ordre « garde du gué avant le sort » n'est gardé par aucun essai** (C2 survit). Le cahier dit « passe
avant tout autre candidat » ; le lot lit le sort comme un candidat (Choix porté au directeur, lot-r3.md § 6 point 3). Attendu :
un essai où le Lichen tient un cœur à merci à sa première décision du pouls, gué posé, et où la coupe du gué prend le
créneau (ou l'inverse, selon ce que le directeur tranche).

**m2 (mineur) : la garde sans notion coupe n'est pas éprouvée** (C5 survit). Sans le test de `notionOuverte(monde,
'coupe')` à la décision, le Lichen télégraphierait une coupe (événement `telegraphe` publié) qui tomberait à l'échéance.
Attendu : un essai notion coupe fermée, gué posé : ni télégraphe ni refus.

**m3 (mineur) : code sans essai dans `trame.js`** (C7 survit). Le télégraphe de la coupe du gué a des bouts non entiers ;
sans l'arrondi de 70d51b4, il ne paraît pas au champ 24 et le joueur ne voit pas la coupe venir. Aucun essai ne le lit.
Attendu : un essai de trame où le télégraphe de la coupe du gué figure au champ 24, vu échouer sur la forme d'avant.

**m4 (mineur) : J3-21 inscrit « passe » sans dire que le Pacte du point 5 est posé à la main.** `criteres.json` dit le
montage de la veine, pas que `etatJ2.pacte` n'est posé par aucun code avant R7. Attendu : la réserve inscrite, et le point 5
rejoué au lot R7 avec un vrai Pacte.

## 4. Au directeur (je m'associe aux points 1, 2, 4, 6 et 7 de lot-r3.md § 6)

1. La garde du gué ne coupe jamais en partie (sonde rejouée : 0 coupe, D max 1 318,3 contre un seuil de 1 800) : le point 5
   n'est vrai que sur la veine tenue. Sans décision sur le seuil, la Mer de sel (L5) n'aura pas de garde.
2. La coupe du gué sans acceptation : si elle est adoptée, qu'elle soit une entrée propre de la logique, pas un champ de la
   commande `couper` (M1).

## 5. Limites

- Durées sous charge ; aucune mesure de temps n'a valeur de verdict.
- Les échecs de la dette n'ont pas été rejoués seuls ici : ce sont les six numéros attendus, et aucun septième.
- Je n'ai pas cherché d'autres entrées de la file des commandes que `couper` qui liraient un champ neuf de ce lot ; `grep`
  sur le diff n'en montre pas d'autre (`gue` n'est lu que dans `coupe.js` et `rivale.js`).
