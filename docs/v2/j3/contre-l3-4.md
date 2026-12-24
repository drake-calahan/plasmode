# Contre-épreuve du lot L3, tâche 4 (Carmin, politique écran ; J3-81, J3-90, J3-100 ; décision 144 d)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot L3. Copie propre : `git worktree add --detach
/tmp/contre-l3-4 c4174ce` (la tête du lot, 8b6bb34..c4174ce) ; copies jetables : `/tmp/contre-l34-avant` (5b6a0fe : les
essais de la tâche sur le code de 8b6bb34, `git diff --stat HEAD` vide après `git checkout 8b6bb34 -- src tools`) et
`/tmp/contre-l34-mut` (c4174ce, pour les mutations ; `git status --short` vide après chaque passe). Toutes les durées
sont **sous charge** (4 cœurs partagés avec la file du J4, `nice -n 19`, deux processus lourds au plus).

**Verdict : non tenu**, pour un défaut majeur (M1) : l'essai « J3-90, Carmin » passe sans pouvoir échouer sur le champ
38, que le Scripté lit à 98 tics de la graine 1 sans que l'écran le montre à un seul. Tout le reste du rapport de
l'auteur est reproduit, aux trois mineurs près (m1 à m3).

## 1. Ce qui est reproduit

| Point | Ma commande | Constat |
|---|---|---|
| Essais d'abord | `git log` : 5b6a0fe (22:06:36, six fichiers de tests/ seuls, 331 lignes ajoutées, 0 ôtée) avant 1c84458 (22:08:43, src/ et tools/) | l'ordre tient ; aucun fichier de src/ ni de tools/ dans 5b6a0fe |
| Vus en échec | dans `/tmp/contre-l34-avant`, `nice -n 19 node --test --test-name-pattern="Carmin\|L3-4\|livré ou non\|144\|l34"` sur les six fichiers | 16 essais, 6 passent, 10 échouent : les dix nommés au rapport (§ 1.6) |
| Même motif sur le code | idem dans `/tmp/contre-l3-4` (c4174ce) | 16 essais, 16 passent (le rapport dit 19 sur 19 à 1c84458 : m1) |
| Suite complète | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` à c4174ce | 2 579 essais, 2 573 passent, 6 échouent, code 1, 29 min 39 s réel : n° 522, 523, 648, 650, 651 et 2368, les six de la dette, seuls ; aucun échec d'allocation R2 |
| CI de la poussée | `gh api …/actions/runs/50552755950` puis `…/actions/jobs/155985309855/logs` | run terminé (failure) : 2 579 essais, 2 573 passent, 6 échouent, les mêmes six numéros |
| `npm run verifier` | `nice -n 19 npm run verifier` | code 0 ; « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « 231 fichiers, syntaxe correcte » |
| `npm run verifier-ecran` | `nice -n 19 npm run verifier-ecran` | code 0 ; « carmin : pas encore livré (lot L3) » ; Le dédale gagné au tic 5760, manquées 0, refus notion 0 ; 9,1 s réel |
| Carmin non livré | `nice -n 19 node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-2.jsonl docs/v2/j3/verif-carmin-l3-3.jsonl` | « passe » faux : J3-64 0 victoire sur 10 (stockInsuffisant 10), J3-70 absent ; aucune ligne « Livraisons », `LIEUX_ECRAN_ACTE_II` reste `['dedale']` |
| Ombre, graines 1 à 10 | `nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 1-5 --json` et `--graines 6-10` en même temps (1 min 50 s et 1 min 54 s réel) | 490 décisions (38, 30, 21, 85, 100, 54, 31, 50, 28, 53), 0 écart |
| Par gestes, Carmin posé livré | idem | 0 gagnée sur 10 (graine 1 plusDeCellule au tic 6 062, les autres stockInsuffisant au tic 7 200) ; 0 commande directe ; 0 refus « notion fermée » ; Retenue soumise 17, jouée 17 ; manquées remplacer 65, appeler 3, rendre 1 ; Appeler soumis plus que joués à chaque graine ; seuils tenus 0 sur 10 — la table du § 3 de lot-l3-4.md, ligne pour ligne |
| Option cran 2 (D2) | `nice -n 19 node tools/sondes/carmin-ecran-l34.mjs --graines 1-1 --options '{"cran":2}' --json` (24,4 s réel) | 15 décisions, 1 écart, premier au tic 659 |
| Mutations du lot | `nice -n 19 node tools/sondes/mutations-l34.mjs /tmp/contre-l34-mut --json` (1 min 38 s réel) | 17 sur 17 prises, code 0 : L1 et L2 2/3 ; C1, N1, P1, G1, F1, S1 à S4, A1 1/1 ; E1, V1 à V4 1/2 |
| M7 de mutations-i5d (E5) | `git diff e0cec3c^ e0cec3c` (motif suivi, ancienne forme citée) ; `nice -n 19 node tools/sondes/mutations-i5d.mjs /tmp/contre-l34-mut --seules=M6,M7,M12` (14,9 s réel) | M6, M7, M12 prises (3 sur 3) ; sur le code de 8b6bb34, le motif neuf ne se trouve pas (`--verifier --seules=M7` : « motif trouvé 0 fois ») : il suit bien le code |
| Registres | `node tools/verif-j3.mjs --taches`, `--registre` ; `node tools/verifier-recalages.mjs` | `--taches` ok, L3-4 en attente (« aucune contre-épreuve inscrite ») ; `--registre` ok, 114 critères ; recalages : 0 clé changée |
| Données de lieu | `git diff --stat 8b6bb34 c4174ce` | 22 fichiers, aucun fichier de données de lieu ni de src/logique ; criteres.json : valeurs de J3-81, J3-90, J3-99, J3-100, états inchangés (« en cours ») |
| Tests affaiblis | `git diff --numstat 8b6bb34 c4174ce -- tests` | six fichiers, lignes ajoutées seulement (0 ôtée) |
| Commits | `git log --format=%B 8b6bb34..c4174ce` | six titres « v2 : », six fois les deux lignes de fin ; aucun autre identifiant de modèle |

## 2. Mes mutations (copie jetable `/tmp/contre-l34-mut`, une à la fois, texte rendu après chaque passe)

Script au bloc-notes (`mesmut.mjs`), essais lancés : `--test-name-pattern="vue observée\), Carmin|J3-90, Carmin"` sur
tests/donnees-lus.test.mjs, ou `--test-name-pattern=144` sur tests/page-acte2.test.mjs et tests/ecran-j2.test.mjs ;
58,6 s réel.

| Id | Mutation | Résultat |
|---|---|---|
| X1 (signe) | vue-observee.js : piste des lignes vides du champ 41 à +1 au lieu de −1 | prise, 1 sur 3 (« J3-81 (vue observée), Carmin : sites et organes ») |
| X2 (ordre) | page.js : `['rejouerActe', 'continuer']` sur la carte « Fin de l'acte I » | prise, 1 sur 2 (« Décision 144 (d) : la campagne passe… ») |
| X3 (oubli d'état) | page.js : `continuer()` depuis « Fin de l'acte I » sans `etat = 'titre'` | prise, 1 sur 2 (même essai) |
| X4 (valeur) | politiques-ecran.js : `vo.noterRetenue(sortie[k].gisement, 1)` (le cran décidé oublié) | **survit**, 0 sur 3 (m2) |
| X5 (signe) | vue-observee.js : `IA_T_EFFET` opposé | prise, 1 sur 3 (« … les épingles des rivales (24) ») |

## 3. Défauts

### M1 (majeur) — l'essai « J3-90, Carmin » ne peut pas échouer sur le champ 38

Le cahier (partie 5, J3-90) : « chaque champ lu au tic t doit figurer dans `observer(vue, écran)` de ce tic, sous une
lentille ou une feuille ouverte à cet ancrage. **Seuil** : aucun champ lu hors de l'écran. » Et partie 5 § 5.2 : « Une
grandeur qu'un Scripté lit et que la table n'a pas fait échouer J3-81 (partie 4) et J3-90 (cette partie) : il faut soit
l'afficher (lot I), soit l'ôter du Scripté (lot L). »

Le champ 38 (Retenue) est porté par la ligne `retenue` de la table (src/interface/grandeurs-affichees.js l. 34 :
`condition: 'feuille du gisement', chemin: 'acte2.feuille.gisement'`). L'essai (tests/donnees-lus.test.mjs l. 146, titre
« … sa grandeur est dans observer() du même tic ») lit `vus.get(tic)[cle(grandeurDe(c).chemin)]` (l. 164), où `cle`
(l. 32) ne garde que la clé de premier niveau : `acte2`, toujours présente. La condition « feuille du gisement ouverte »
n'est jamais regardée.

Mesure (script au bloc-notes `lecture38.mjs` : `jouerScripte('carmin', { graine: 1, duree: 7220 })`, la vue du Scripté
enveloppée d'un Proxy qui note, à chaque tic, si la clé `retenue` est lue et si `observer(vue, { j2: true }).acte2.feuille
.gisement` est non nul) :

```
{"graine":1,"ticsOuRetenueLue":98,"dontFeuilleGisementOuverte":0,"decisions":38,…}
```

Le Scripté lit le champ 38 à 98 tics ; l'écran ne le montre à aucun. La vue observée le lui rend quand même, du cran que
la politique a noté elle-même (`noterRetenue`, politiques-ecran.js l. 63) : c'est le Choix D2 que l'auteur porte au
directeur, et que le registre de J3-90 écrit (« le cran sans feuille ouverte est celui que la politique a noté »). Mais
l'essai, lui, est vert et son titre affirme le contraire de la mesure : c'est le cas même où le § 5.2 veut un échec, et
la ligne J3-90 de Carmin passe pour reproduite alors que son seuil ne tient pas.

Ce n'est pas une lecture de l'état logique (la frontière tient : essai « livré ou non », mutation F1 prise) : la
politique se souvient de ce qu'elle a décidé, comme un joueur. Le défaut est la fidélité de l'essai.

- **Reproduction** : `nice -n 19 node lecture38.mjs 1` (ci-dessus) contre l'essai n° 609 vert de la suite ; X4 (m2)
  montre aussi que la valeur du cran noté n'est pas regardée.
- **Attendu** : l'essai J3-90 de Carmin regarde le chemin entier (ou la condition de la ligne) ; les lectures du champ 38
  hors feuille ouverte sont comptées et nommées comme l'exception du Choix D2, en attente du directeur, au lieu d'être
  vertes en silence ; ou bien le directeur tranche D2 (afficher le cran, lot I ; ou l'ôter du Scripté, lot L) avant que
  la ligne de Carmin ne passe. La forme de l'essai du Dédale (même `cle`) est à relire de même, sans être fautive
  aujourd'hui : ses champs sont montrés sans condition.

### m1 (mineur) — « 19 sur 19 » non reproduit

La commande du § 1.6 de lot-l3-4.md, sur les six fichiers, rend 16 essais à c4174ce (16 passent), non 19. Les 10 échecs
sur 16 avant le code sont reproduits. Attendu : le compte du rapport, ou la commande qui donne 19.

### m2 (mineur) — le cran noté n'est pas vérifié

X4 (la politique note toujours le cran 1, quel qu'il soit) survit : sous les options par défaut, le Scripté ne décide que
le cran 1. N1 (aucune note) est prise, la valeur non. Attendu : un essai qui pose une Retenue d'un autre cran (option
`cran: 0` ou `2`) et lit ce cran au champ 38 de la vue observée.

### m3 (mineur) — D2 vérifiée, à garder au directeur

L'écart de l'option cran 2 (1 au tic 659, graine 1) est reproduit. Avec M1, il dit la même chose : la vue observée ne
connaît le cran que par la feuille ou par la note. Rien à corriger dans le code sans décision.

## 4. Lecture du diff (src/, tools/, tests/, docs/)

- politique-carmin.js : `LU` et `COMMANDES_CARMIN` seuls ajoutés, aucune ligne de décision changée ; l'essai « L3-4 »
  relit chaque `{ type: '…'` de la source.
- politiques-ecran.js : Carmin dans `LIEUX_ECRAN_ACTE2` et `COMMANDES_SCRIPTE_ACTE2` ; la note des Retenues (M1, D2).
- vue-observee.js : champs 24, 38, 41 rebâtis d'`observer()` seul (`o.rivales[].epingles`, `o.acte2.feuille`,
  `o.acte2.sites`) ; aucune lecture de src/logique (essai de frontière, F1). Le champ 38 garde aussi le dernier cran vu à
  la feuille (V2) ou noté (V3, N1).
- page.js : `livres`, `suivantLivre`, `aSuivre`, `continuer()` depuis « Fin de l'acte I ». Lecture E1/D3 (« premier rang
  non livré ») cohérente avec « aucun rang ne saute un lieu non livré » ; la campagne réelle ne change pas (défaut
  `LIEUX_ECRAN_ACTE_II`). À la décision du directeur (D3).
- ecran-j2.js, textes/acte2.js : [Continuer] sur la carte de l'acte si offert ; `A_SUIVRE = 'À suivre'` (D4).
- scriptes.mjs : `envelopper` ôté avant le Scripté de Carmin (option inconnue refusée) ; sans effet sur les autres.
- verifier-ecran.mjs : `POLITIQUES_ECRAN_ACTE2.carmin`, `manquesTypes` ; Carmin non livré n'est pas joué (essai et
  sortie de l'outil).
- mutations-i5d.mjs : motif M7 suivi, ancienne forme citée en commentaire (E5) ; M7 prise.
- Aucune donnée de lieu, aucune règle de la logique, aucun relevé recopié : les chiffres des §§ 3 et 6 de lot-l3-4.md
  sont ceux que mes passes rendent.
- D1 (65 Remplacer sans geste) : reproduit (§ 1) ; `controle.js` ne soumet `remplacer` que dans la question, quand aucun
  jeton n'est libre (l. 271 et 633). Au directeur, inchangé.

## 5. Copies

`git worktree remove --force` de `/tmp/contre-l3-4`, `/tmp/contre-l34-avant` et `/tmp/contre-l34-mut` à la fin.
