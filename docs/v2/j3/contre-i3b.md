# Contre-épreuve du lot I3b (tâche I3-2)

Agent des contre-épreuves, qui n'a écrit aucun commit d'I3b. Lot éprouvé : bb79bb0 à d65fcbc sur `j3` (décision 106 h,
rang 16 bis), rapport de l'auteur `docs/v2/j3/lot-i3b.md`. Copie propre : `git worktree add --detach /tmp/contre-i3b
d65fcbc` ; copie jetable pour l'ordre des commits et les mutations : un second worktree détaché (`/tmp/contre-i3b-avant`),
remis à chaque fois au texte de son commit (`git status --short` vide après chaque mutation).

Toutes les mesures de temps sont **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds), sans
verdict de temps.

**Verdict : tenu.** Chaque critère porté est reproduit. Deux défauts mineurs restent (§ 5), aucun bloquant ni majeur.

## 1. Ordre des commits : l'essai d'abord, vu échouer

`git log -p 903c905..d65fcbc` : trois paires, chaque essai commis seul (tests/ seulement) avant son code.

| Paire | Essais | Code | Rejoué au commit des essais (code d'avant) |
|---|---|---|---|
| A | bb79bb0 (gestes-acte2, refus-acte2) | ff6246f | `nice -n 19 node --test tests/gestes-acte2.test.mjs tests/refus-acte2.test.mjs` : 20 essais, 2 échecs. J3-91 (96 g) : « couloir horizontal : 3 sur 13 touchers… » ; J3-95 (106 d) : « refus 31 : a3 = 1, le joueur ». L'essai de n1 passe : le code était juste (§ 2). |
| B | a904f18 (phage-site-ecran neuf, observer-acte2 refondu) | 7bec0a5 | `node --test tests/phage-site-ecran.test.mjs tests/observer-acte2.test.mjs` : 9 essais, 5 échecs (J3-90 m1, voile « undefined tics sur 60 », glyphe, observer, comparaison au monde). |
| C | eae69e1 (automate-ecran-sites neuf) | 40cffb8 | `node --test tests/automate-ecran-sites.test.mjs` : 4 essais, 4 échecs. |

3213f91 n'ajoute que la sonde, sa fumée, des motifs suivis dans deux sondes d'autres lots, un en-tête de commentaire et
l'essai « J3-89 (lot I3b, ajout après la sonde) » (écart E2 de l'auteur, § 4).

Aucun essai affaibli : `git diff 903c905 d65fcbc -- tests/ | grep '^-'` ne rend que quatre lignes, chacune remplacée par une
forme plus stricte et citée en commentaire (la trame fabriquée d'observer-acte2 gagne le Phage et les sites ; les trois
événements fabriqués de refus-acte2 gagnent `a3: 1`, exigé par l'errata 106 d).

## 2. Critères portés, rejoués

| Critère | Ma commande | Constat | Verdict |
|---|---|---|---|
| n1 de contre-i3-b (feuille du site mûr), mutation X1 | sonde de l'auteur sur la copie jetable (§ 3) | X1 : 1 échec sur 16 (« J3-88 (suivi, contre-i3-b n1) ») ; l'essai passe à bb79bb0 sur le code d'avant | reproduit |
| 96 (g) : aimant à 14 px, ≥ 12 sur 13 sur le couloir d'une case à ± 12 px | mon script `aimant-96g.mjs` (hors dépôt : il refait le banc de l'essai, camera 104 × 104, 823 × 707, boîte (52, 52, 50)), touchers de −16 à +16 px par 1 px, sur deux couloirs horizontaux et un vertical | échelle 7,070 px par cellule ; après ff6246f : 13 sur 13 aux ± 12 px par pas de 2 sur les trois couloirs, et juste sur tout −16 … +16 ; à bb79bb0 : 3 sur 13 (justes de −3 à +3 px seulement) | reproduit |
| 106 (d) : refus 29 à 32, a3 = organisme | essais refus-acte2 ; lecture de trame.js et commandes.js | `refuser` publie toujours `org` ; `coder` écrit `org` en a3 pour 29 à 32, l'épingle sinon ; le contrôle n'annonce que a3 = 1. T1, T2 pris | reproduit |
| Rendu du Phage (champ 40) | phage-site-ecran ; sonde P1 à P4 ; ma mutation M3 | voile à ι, 1 les 6 premiers tics du pouls à ι > 0,5, sous les trois lentilles | reproduit |
| Glyphe du site | phage-site-ecran ; G1 à G3 ; ma mutation M2 | germe en tirets, mûr plein, organe rempli | reproduit |
| observer() du Phage, des sites, de la feuille du site ou de l'organe | phage-site-ecran, observer-acte2 ; O1 | lu de la trame seule (lecteur-trame, vue-ecran, feuilleDe) | reproduit |
| Lignes 40, 41 et 96 (f) calculées par tools/grandeurs.mjs | phage-site-ecran (scène du Phage jusqu'au tic 900) ; Q1 à Q5, W1, W2, W4, L1 ; ma mutation M1 | 0 écart ; chaque grandeur faussée relevée ; `acte2()` lit le monde (org.sitesOrgane, monde.iota, org.retenue, reserve), pas les fonctions qui écrivent la trame | reproduit |
| Cas de jouerJ2 (vouer, fermer, ouvrir, Soin, Passer) | automate-ecran-sites ; J1 à J7 | 4 sur 4 en échec à eae69e1, passent à 40cffb8 | reproduit |
| NOTION_DE_COMMANDE et A1 (8) | lecture de tools/arene-acte2.mjs l. 100 à 112 et de tests/arene-acte2.test.mjs l. 193 à 223 | vouer par sa carte, fermer et ouvrir (sphincter), Appel de soin (soin), bouche, déjà présents depuis E4 et E4b ; aucune commande de notion neuve dans le lot | reproduit |
| Sonde dans tools/sondes et sa fumée | fumée dans npm test ; `node tools/sondes/mutations-i3b.mjs <dépôt> --verifier` | 29 motifs, chacun trouvé 1 fois, code 0 ; la sonde refuse le dépôt lui-même (code 2, vu en la lançant depuis la copie) | reproduit |
| npm test, verifier | § 6 | seuls les six de la dette échouent ; verifier code 0 | reproduit |
| Registres | `node tools/verif-j3.mjs --taches`, `--registre` | ok ; I3-2 en attente de sa contre-épreuve ; 114 critères | reproduit |

## 3. Mutations

### 3.1 La sonde de l'auteur

`nice -n 19 node tools/sondes/mutations-i3b.mjs /tmp/contre-i3b-avant` (lancée depuis la copie propre, sur la copie jetable
à d65fcbc) : **29 sur 29 prises**, code 0, 91 s sous charge. Mêmes comptes que le rapport : X1, A1, A2 1 sur 16 ; T1 2 sur
4, T2 1 sur 4 ; P1 à P4, G1 à G3, Q1 à Q5, W2, W4 1 sur 5 ; W1 2 sur 5 ; O1 4 sur 10 ; L1 2 sur 5 ; J1 à J7 1 sur 4. Chaque
mutation nomme un essai précis en échec (aucune prise par un fichier qui ne compile plus).

- Premier passage de l'auteur : la sonde à 31 mutations n'est pas dans l'historique. J'en reproduis ce qui se rejoue :
  sur une copie jetable de 40cffb8, `--seules=W2,W4` : W2 et W4 survivent (0 sur 4) ; l'essai ajouté à 3213f91 les prend
  (ci-dessus).
- O2 et W3, dites équivalentes et ôtées : appliquées à la main sur d65fcbc, elles survivent (O2 : 0 sur 10, phage-site-ecran
  et observer-acte2 ; W3 : 0 sur 5). La raison donnée se lit au code : `siteDe` sans `sortie` rend un objet et des listes
  neufs (vue-ecran.js l. 580 à 582) ; `ajouterReserve` écrit la somme de la réserve dans `fiche.reste` (sol.js l. 211 à
  213).

### 3.2 Motifs suivis dans les sondes d'autres lots (écart E1)

`node tools/sondes/mutations-i2b.mjs /tmp/contre-i3b-avant --seules=C2,V1` et `mutations-i3.mjs … --seules=C4` : les trois
sont « prises ». Mais **C2 est prise parce que le fichier muté ne compile plus** : « 1 échec(s) sur 1 ; not ok 1 -
tests/gestes-acte2.test.mjs ». Appliquée à la main, la mutation donne `SyntaxError: Unexpected token 'else'` (le
remplacement pose un bloc `{ … }` devant le `else` de la ligne suivante). Défaut m1 (§ 5). La propriété est bien gardée :
une forme qui compile (`i` remplacé par la cellule sous le doigt quand l'aimant ne trouve rien) fait échouer 2 essais sur
16 de gestes-acte2 (J3-91 « hors du corps » et J3-91 96 g). V1 et C4 nomment des essais précis.

### 3.3 Mes mutations

Dans la copie jetable à d65fcbc, une à la fois, le fichier rendu ensuite :

| Id | Genre | Mutation | Essais | Résultat |
|---|---|---|---|---|
| M1 | signe | tools/grandeurs.mjs l. 629 : `colonie += reserve[i]` → `colonie -= reserve[i]` | phage-site-ecran | prise, 2 sur 5 (J3-89 96 f et J3-89 ajout après la sonde) |
| M2 | ordre | ecran-j2.js : `ctx.stroke()` avant le remplissage de l'organe | phage-site-ecran | prise, 1 sur 5 (J3-88 glyphe) |
| M2b | oubli | ecran-j2.js l. 255 : le remplissage de l'organe ôté (redit G2) | phage-site-ecran | prise, 1 sur 5 |
| M3 | oubli d'état | lentilles.js l. 718 : `tronquer(T.cellules, n)` ôté de couchesPhage (les cases du voile d'un appel restent au suivant) | phage-site-ecran | prise, 1 sur 5 (J3-95 annonce du Phage : la trame sans Phage montre encore le voile) |
| M4 | ordre (égalité) | selection.js l. 290 : à égalité, le plus grand indice (`c < meilleure` → `c > meilleure`) | gestes-acte2 | **survit**, 0 sur 16 : défaut m2 (§ 5) |

Les mutations que le cahier nomme au critère (X1 pour n1 ; l'aimant ôté pour 96 g) sont dans la sonde : prises (§ 3.1).

## 4. Lecture du diff

- **Données d'un lieu** : aucune (`git diff --stat 903c905 d65fcbc` ne touche pas `src/logique/lieux/`).
- **Règle neuve** : la seule écriture de la logique est l'errata 106 (d) (trame.js), décidé. Le reste est l'interface et
  les outils. Les Choix (clignotement 6 tics à ι > 0,5, couleurs, glyphe, aimant depuis un mur et égalité au plus petit
  indice, condition « toujours », forme de la décision de Soin) sont déclarés au § 5 de lot-i3b.md, pour le directeur.
- **Lecture de l'état logique par l'écran** : aucune. observer.js, lentilles.js, ecran-j2.js et automates/ecran.js ne lisent
  que la vue (lecteur-trame, vue-ecran) ; `VOCATIONS_SITE` vient de lecteur-trame.js. tests/frontiere.test.mjs passe dans
  npm test. Seul tools/grandeurs.mjs lit le monde, et c'est son rôle (décision 96 f).
- **Relevés** : chaque nombre du § 4 de lot-i3b.md que je pouvais rejouer l'est (sonde, 3 sur 13, échelle 7,07, essais en
  échec par paire, npm test) ; « 27 sur 31 » du premier passage ne se rejoue pas tel quel (sonde d'alors hors historique),
  seule sa part W2/W4 l'est (§ 3.1).
- **E2 (essai écrit après le code)** : « J3-89 (lot I3b, ajout après la sonde) » garde l'outil (tools/grandeurs.mjs), pas
  une règle ; il échoue sous W2, W4 et ma M1. Déclaré, comme 288e193 au lot I3 ; au directeur de l'excuser comme 105 (g).
- **E3** : l'en-tête d'automate-ecran-sites change en commentaire seulement ; aucune assertion ôtée.
- **E4** : `comparerActe2` lit un champ absent comme null. Comme `acte2()` rend toujours `phage` et `sites`, un observer()
  qui les perdrait reste relevé (« phage » : true contre false) ; la tolérance ne vaut que quand les deux côtés manquent.
- Observation 106 (d), point 6 du rapport : confirmée à la lecture. `coder` (trame.js l. 182) écarte les événements des
  organismes 2 à 4 ; dans la trame du joueur, a3 d'un refus 29 à 32 vaut 1 (ou 0 pour un refus sans organisme, que
  `refuser` ne produit pas : commandes.js l. 97 et 98).

## 5. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur), tools/sondes/mutations-i2b.mjs, C2 (motif suivi par I3b à 3213f91).** Le remplacement ne compile pas
  (`SyntaxError: Unexpected token 'else'`) ; la sonde la compte « prise » sur l'échec du fichier entier, sans qu'aucun essai
  ne juge la mutation. Reproduction : appliquer le remplacement de C2 à src/interface/controle.js, puis `node
  tests/gestes-acte2.test.mjs`. Attendu : un remplacement qui compile, par exemple
  `i = (k => k >= 0 ? k : Math.floor(w.y) * vue.W + Math.floor(w.x))(celluleCorpsAimantee(…))`, qui fait échouer 2 essais
  sur 16 (mesuré) ; et, dans les sondes, une prise comptée seulement si un essai nommé échoue.
- **m2 (mineur), src/interface/selection.js l. 290, celluleCorpsAimantee.** Le Choix « à égalité, le plus petit indice »
  n'est gardé par aucun essai : M4 survit (0 sur 16). Reproduction : `c < meilleure` → `c > meilleure`, puis
  `node --test tests/gestes-acte2.test.mjs`. Attendu : un essai où le toucher est à égale distance de deux cellules du corps
  (par exemple entre deux couloirs parallèles séparés d'une case vide) et qui exige la cellule de plus petit indice, si le
  directeur garde ce Choix.

## 6. npm test, verifier, CI

- `nice -n 19 npm test` dans la copie propre à d65fcbc : 2 178 essais, 2 172 passent, 6 échouent, 1 203 s (20 min 3 s,
  sous charge). Les six de la dette : 444 (coupe de tronc contournée), 445 (vraie boucle), 562 (exploration clairsemée), 564
  et 565 (famines du tiers lointain), 2049 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun
  intermittent R2.
- `nice -n 19 npm run verifier` : code 0, 9 s ; « vérification : 223 fichiers, syntaxe correcte » ; « recalages : 1 lieu
  livré, 0 clé changée, toutes inscrites ».
- `node tools/verif-j3.mjs --taches` à d65fcbc : ok, attentes P0-2 et I3-2 ; `--registre` : ok, 114 critères.
- CI, relue par `gh api` : run 49269603438 (push de d65fcbc), job 151584150687, journal : « # tests 2178 », « # pass
  2172 », « # fail 6 », les mêmes six (444, 445, 562, 564, 565, 2049). Le run précède cette contre-épreuve ; il confirme le
  compte de l'auteur sur une autre machine.

## 7. Au directeur

- m1 et m2 à corriger au prochain lot qui touche ces fichiers (ou par une reprise courte), essai d'abord pour m2 si le
  Choix de l'égalité est gardé.
- E2 (essai de l'outil écrit après le code, vu échouer sous W2 et W4) : à excuser ou non, comme 105 (g).
- Les Choix du § 5 de lot-i3b.md restent à trancher ; je n'en ai trouvé aucun qui change une règle ou une donnée de lieu.
