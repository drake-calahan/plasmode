# Seconde contre-épreuve de la tâche R3 du J3 (R3-1)

**Tâche éprouvée.** Les corrections de R3 après sa première contre-épreuve (contre-r3.md, commit 2fd47fd, « non tenu » :
majeur M1, mineurs m1 à m4). Rapport de l'auteur : lot-r3.md § 8. Commits, dans l'ordre
(`git log --oneline 2fd47fd..260d311`) :
- 4367ccf, essais seuls (`tests/lichen.test.mjs` : M1, C3, m1, m2, m3) ;
- bc21b83, code (`src/logique/coupe.js`, `src/logique/rivales/rivale.js`, `docs/v2/modele.md` § 3.24) ;
- c04742f, essai seul (la fumée de `mutations-r3.mjs` dans `tests/outils-diagnostic.test.mjs`, refondue de 17 à 21, forme
  d'avant citée) ;
- 39ca49b, outil (`tools/sondes/mutations-r3.mjs` : L10 et L14 suivent le code, L18 à L21 ajoutées) ;
- b131a88, registres (`criteres.json`, `criteres.md`, `taches.md`) ;
- 260d311, rapport (`lot-r3.md` § 8).

`git show --stat` le montre : 4367ccf ne touche que `tests/lichen.test.mjs` (97 lignes ajoutées, 2 changées : les deux
lignes d'import) ; bc21b83 ne touche que les deux fichiers de code et `modele.md` ; c04742f que la fumée ; 39ca49b que la
sonde. Chacun des six messages finit par les deux lignes demandées. Aucun ancien essai n'est retiré ni affaibli.

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante ; décision
103 : « R3 (Lichen, avec 102 f et 102 i) → R4 (Phage) → … ». J'ai cherché aux § 0.10 à 0.18 (décisions 66 à 103) ce qui
trancherait les points que l'auteur porte au directeur (ordre garde du gué et sort, Pacte du point 5, seuil de la veine,
coupe du gué sans acceptation) : rien ne les tranche. Les décisions 102 (f) et (i) portent sur R3, mais sur le pouls de
120 tics et les mineurs de contre-r2, pas sur ces points. La partie 2 § 2.3 (l. 3535-3536 du cahier) reste le seul texte :
« prend le créneau d'action du Lichen à sa première décision du pouls, et passe avant tout autre candidat » ; « Elle ne se
fait pas si le Lichen n'a pas de jeton libre ; le refus n'est pas publié (règle du lieu, pas une commande) ». L'auteur ne
refuse aucun défaut.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R3.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-r3-b, à 260d311 : la copie propre (npm test, verifier, registres, sonde de jeu) ;
- /tmp/contre-r3-b-mut, à 260d311 : la copie jetable des mutations, une à la fois, chaque fichier rendu après
  (`git status --short` vide après chaque série) ;
- /tmp/contre-r3-b-av, à 2fd47fd : le code d'avant les corrections, pour rejouer la reproduction de M1 ;
- /tmp/contre-r3-b-essai, à 4367ccf, puis à bc21b83, c04742f et 39ca49b : l'ordre essai puis code.

Mes sondes restent au scratchpad de la session, dossier `contre-r3-b/` : `repro-m1.mjs`, `muter.mjs` (X1 à X7), les
relevés `npmtest.log`, `verifier.log`, `mutations-auteur.jsonl`, `lichen-r3.jsonl`, `ci.log`. Toute durée est prise au
conteneur, **sous charge** (4 cœurs partagés), sous `nice -n 19`, avec au plus 2 processus lourds à la fois.

**Verdict : tenu.** M1 est corrigé à la racine : une commande `couper` ne peut plus atteindre la coupe sans acceptation,
quel que soit le champ qu'elle porte ; je l'ai rejoué avec `gue: true`, `gue: 1`, `gue: 'oui'` et deux autres noms de
champ, pour le joueur et au nom du Lichen. L'essai de M1 a été vu en échec sur le code d'avant, et il échoue sous la forme
du défaut. m1, m2 et m3 ont leur essai, et chacun échoue sous la mutation que la première contre-épreuve avait vue
survivre. m4 est inscrit au registre. Les 21 mutations de l'auteur sont prises, et mes 7 aussi. `npm test` donne 2 007
essais : seuls les six de la dette échouent. La CI de 260d311 rend les mêmes six. `npm run verifier` sort en code 0, et
les registres sont justes. La sonde de jeu rend les empreintes de lot-r3.md § 5.2 à l'identique. Aucun défaut ne reste ;
deux remarques vont au directeur (§ 6).

## 1. Les défauts de la première contre-épreuve

| Défaut | Reproduction rejouée | Essai, vu en échec avant le code | Mutation de la correction | Verdict |
|---|---|---|---|---|
| M1 (majeur) : `couper` avec `gue: true` saute l'acceptation | sur 2fd47fd : `gue true : [["coupe",13]] Lichen 49 -> 36`, et au nom du Lichen loin de son corps `[["coupe",18]] joueur 258 -> 240` ; sur 260d311 : `[["refus","hors territoire"]]`, 49 → 49 et 258 → 258, pour `gue` à `true`, `1`, `'oui'` et pour les champs `regleDuLieu`, `regle` | à 4367ccf (essais neufs, code d'avant) : `not ok 1`, message `gue true : [["coupe",13]]` ; `not ok 2` (C3) ; `# tests 5`, `# pass 3`, `# fail 2` ; à bc21b83 : `# pass 5` | X1 (forme du défaut, `coupeEtrangere(monde, c, c.gue === true)`) : 1 échec sur 48 (lichen et rivale), l'essai M1 ; X2 (la file atteint la coupe sans acceptation) : 2 sur 48 ; X3 (la coupe du gué rendue à l'exécuteur, donc à l'acceptation) : 2 sur 48, dont J3-21 (5) ; X7 (une marque `c.gue = true` laissée sur la commande de travail) : 1 sur 48, l'essai C3 ; L21 de l'auteur : 1 sur 14 | corrigé |
| m1 : l'ordre garde du gué puis sort n'était gardé par aucun essai | — (essai manquant) | l'essai passe au code (le code suivait déjà la lecture du lot) ; il fixe : télégraphe de coupe au tic 2, sort au tic 12 | X4 (C2 : la garde déplacée juste avant `calculerCandidats`) : 1 sur 48, l'essai m1 ; L18 : 1 sur 14 | corrigé (le sens de l'ordre reste au directeur, § 6) |
| m2 : la garde, notion coupe fermée, n'était pas éprouvée | — (essai manquant) | passe au code ; témoin notion ouverte : télégraphe au tic 2 | X5 (C5 : `!notionOuverte(monde, 'coupe') ||` ôté de `gardeDuGue`) : 1 sur 48, l'essai m2 ; L19 : 1 sur 14 | corrigé |
| m3 : `trame.js` (case du télégraphe à `Math.floor`) sans essai | — (essai manquant) | passe au code | X6 (C7 : `revele[t.y * W + t.x]`) : 1 sur 48, l'essai m3 ; L20 : 1 sur 14 | corrigé |
| m4 : J3-21 « passe » sans dire que le Pacte du point 5 est posé à la main | `grep '"J3-21"' docs/v2/j3/criteres.json` | — (registre) | — | corrigé : la valeur dit « réserve (contre-r3, m4) : le Pacte du point 5 est posé à la main (lichen.etatJ2.pacte = { fin: 1e6 }… », et le rejeu au lot R7 est porté au directeur |

Les essais de m1, m2 et m3 ne pouvaient pas échouer sur le code, qui était juste : c'est ce que dit l'auteur, et c'est ce
que la première contre-épreuve demandait (des essais qui gardent un comportement). Je les ai donc éprouvés par leur
mutation, une à la fois. L'essai de C3 (la commande de travail n'a que les champs d'une commande `couper`) échouait sur le
code d'avant (le champ `gue` en plus). Il échoue aussi sous X2, X3 et X7.

## 2. Les refus de l'auteur

Aucun. Le rapport des corrections a `"refuses": []`, et lot-r3.md § 8 traite les cinq défauts.

## 3. Ordre essai puis code, et mutations

### 3.1 Ordre essai puis code

- 4367ccf (essais seuls, code d'avant) : `node --test --test-name-pattern="contre-r3" tests/lichen.test.mjs` : `not ok 1`
  (M1), `not ok 2` (C3), `ok 3` à `ok 5` ; `# tests 5`, `# pass 3`, `# fail 2`. C'est le compte du message de 4367ccf.
- bc21b83 (code) : même commande, `# tests 5`, `# pass 5`, `# fail 0`.
- c04742f (fumée refondue, outil d'avant) : `node --test --test-name-pattern="mutations-r3" tests/outils-diagnostic.test.mjs`
  : `not ok 1`, `# pass 0`, `# fail 1`. La forme d'avant (`Array.from({ length: 17 }, …)`) est citée en commentaire, et le
  nom de l'essai est gardé.
- 39ca49b (outil) : même commande, `ok 1`.

### 3.2 Mutations

De l'auteur, dans /tmp/contre-r3-b-mut (260d311) : `nice -n 19 node tools/sondes/mutations-r3.mjs /tmp/contre-r3-b-mut
--json`, code 0, **21 sur 21 prises** sur 14 essais (L2, L4, L14, L15 : 2 échecs ; les autres : 1). Chaque motif est
trouvé une fois.

À moi (`muter.mjs`, sur `tests/lichen.test.mjs` et `tests/rivale.test.mjs`, 48 essais), une à la fois :

| Mutation | Genre | Échecs | Essais en échec |
|---|---|---|---|
| X1 : `couperEtranger` repasse `c.gue === true` (la forme du défaut M1) | condition | 1 | M1 |
| X2 : `couperEtranger` sans acceptation (la file atteint la coupe du gué) | condition | 2 | M1, C3 |
| X3 : l'échéance du gué appelle `executer` au lieu de `couperDuGue` | oubli | 2 | J3-21 (5), C3 |
| X4 : la garde du gué après le sort (C2) | ordre | 1 | m1 |
| X5 : la garde ne lit plus la notion coupe (C5) | oubli | 1 | m2 |
| X6 : `trame.js` lit la case du télégraphe sans arrondi (C7) | valeur | 1 | m3 |
| X7 : l'échéance laisse `c.gue = true` sur `cCouper` | oubli d'état | 1 | C3 |

Toutes sont prises. `git status --short` est vide après chaque série.

## 4. Suite complète, vérificateur, registres, sonde, CI

- `nice -n 19 npm test` (copie propre, 260d311) : `# tests 2007`, `# pass 2001`, `# fail 6`, `duration_ms 1222467` (sous
  charge). Les six échecs sont ceux de la dette, et eux seuls : 426 et 427 (coupe de tronc contournée, vraie boucle), 540
  (exploration clairsemée), 542 et 543 (les deux famines du tiers lointain), 1900 (« trésor : à deux nutriments … base de
  non-régression prise à 05807ab »). Aucun échec d'allocation.
- CI de 260d311 (run 49123866635, push ; job 151111073103, lu par `gh api …/actions/jobs/151111073103/logs`) : `# tests
  2007`, `# pass 2001`, `# fail 6`, les mêmes numéros (426, 427, 540, 542, 543, 1900). Le run du même commit en
  `pull_request` (49123871715) est aussi en échec ; je n'ai lu que le journal du run de push.
- `nice -n 19 npm run verifier` : code 0 (« 6 actes, un épilogue, 23 lieux » ; « recalages : 0 lieu livré, 0 clé
  changée » ; « vérification : 219 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --registre` : `"ok":true`, 114 critères (passe 9, a faire 77, en cours 27, echoue 1).
- `node tools/verif-j3.mjs --taches` : `"ok": true`, aucune violation ; R3-1 attendait sa seconde contre-épreuve (« non
  tenu »), que cette ligne inscrit.
- Sonde de jeu (`nice -n 19 node tools/sondes/lichen-r3.mjs --graines 1-10 --tics 6000 --json`, code 0) : les dix
  empreintes de lot-r3.md § 5.2, à l'identique (3011994065, 75788011, 1462467376, 3405556606, 782436956, 701095984,
  2248266228, 4064897163, 3450897703, 1911706573). Bilan : part du joueur 0,9, 0 coupe du gué, D max 1 318,3 pour un seuil
  de 1 800, 0 Morsure, 0 Dévorer. La correction ne change donc rien au jeu.

## 5. Défauts

Aucun.

## 6. Remarques et points au directeur

1. **L'ordre garde du gué puis sort (m1).** L'essai neuf et L18 fixent la lecture du lot : la garde prend le créneau à la
   première décision du pouls, et le sort vient à la décision suivante. Elle s'appuie sur la partie 2 § 2.3 : « passe
   avant tout autre candidat ». Un sort n'est pas un candidat au sens du calcul des candidats : le texte se lit dans les
   deux sens. Aucune décision jusqu'à la 103 ne tranche. Je rejoins l'auteur : c'est au directeur de dire l'ordre. S'il
   tranche l'inverse, l'essai et L18 se refondent en citant leur forme.
2. **Les autres refus de la coupe du gué sont publiés.** Je ne l'ai vu qu'à la lecture du code, sans le rejouer, et ce
   n'est pas un défaut des corrections : le comportement existait déjà à f0aa116. `couperDuGue` passe par le même corps
   que la coupe d'une commande. Seuls le jeton et la notion sont relus sans rien publier, à l'échéance (`rivale.js`
   l. 534). Les autres refus de `coupeEtrangere` publient donc toujours un événement `refus`, même pour la coupe du gué :
   « cible invalide » (`coupe.js` l. 220), « verrou » (l. 227), « cœur » (l. 283). Le cahier (partie 2 § 2.3) ne dit « le
   refus n'est pas publié » qu'à la suite du cas sans jeton, mais en donne la raison générale : « règle du lieu, pas une
   commande ». En partie, la sonde compte 0 refus du Lichen sur 10 graines (`refus2` à 0). Je propose que le directeur dise
   si tout refus de la coupe du gué est muet. Si oui, la correction irait au lot qui rejoue la garde sur Mer de sel (L5),
   l'essai d'abord.
3. Je rejoins les autres points de l'auteur : le Pacte du point 5 de J3-21 à rejouer au lot R7 avec un vrai Pacte signé
   par Traiter. La garde ne coupe jamais en partie, faute de veine à D ≥ 1 800 (D max 1 318,3, rejoué ici) : il faut une
   décision sur le seuil ou la cible avant la Mer de sel. Enfin, il reste à adopter la règle « coupe du gué sans
   acceptation », qui passe désormais par l'entrée propre `couperDuGue`.

## 7. Limites

Les mutations ne portent que sur les lignes des corrections et sur les quatre mutations survivantes de contre-r3. Je n'ai
pas rejoué la première contre-épreuve en entier (J3-21 points 1 à 6, 102 f, 102 i). Seuls ont changé `coupe.js`,
`rivale.js` (l'échéance du gué et `cCouper`) et les essais. La suite complète, la CI et la sonde à empreintes identiques
couvrent le reste.
