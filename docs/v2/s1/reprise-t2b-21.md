# T2b-21, « couper compte » : note de reprise (lot non ouvert)

Rien n'est commencé, rien n'est décidé. Cette page dit où reprendre. Décisions : 255 (c), 260 (c), 276 (g), 277 (d), 279 (f), cahier du J3, § 0.137, 0.142, 0.158, 0.159 et 0.161.

## Ce qui est demandé

- **255 (c)** : chercher quand la Lame paie, quand elle coûte, et pourquoi onze parties sur deux cents se perdent en coupant. Rendre deux propositions chiffrées au plus, dont une sans règle neuve. Tri sur 201 à 440 et 501 à 600. Borne : 20 parties d'écart sur 200, par paires, jugée une fois sur 1101 à 1300. Ces graines sont fermées.
- **276 (g)** : au doigt, « Trop loin » et « Tu te coupes » se touchent à trois pixels ; un joueur neuf a raté 9 ordres sur 14 à 823 × 707. Quand le trait est refusé de moins de deux cellules, l'aperçu propose la coupe permise la plus proche, dessinée, à confirmer.
- **279 (f)** : le trait d'une rivale est jugé sur ses deux bouts, celui du joueur est raccourci à deux cellules de son corps. Deux joueurs neufs de Carmin sur trois s'y sont heurtés : sept traits et aucune coupe ; une vingtaine de traits pour cinq coupes. Mesurer la même règle pour les deux, dans les deux sens, avant de proposer.

## Ce qui est mesuré

« Écart de la Lame » : les parties que `complet` gagne en plus de lui-même sans la Lame.

| graines | code | écart sur 200 |
|---|---|---|
| 901 à 1100 (jugement de 255) | place 24 / 65 | 17 (+28 −11), borne manquée |
| 5001 à 5100 et 501 à 600 | v2 avant T2b-23 | 35 ± 13 |
| les mêmes | [Hâter] à 0,75 S/s, sans les 8 S du départ | 31 ± 13 |

- Ces trois lignes n'ont ni le même code ni les mêmes graines : 35 ne dit pas que la borne de 20 passerait aujourd'hui.
- Un S de plus au début aide surtout le joueur qui ne coupe pas (T2b-22 : 21 ± 11 avec 8 S au départ). Tout cadeau donné à tous réduit donc l'écart. C'est une lecture, pas une preuve.
- **T2b-22 est à reprendre avec ce lot** (277 d). Son jugement, sur 5101 à 5200, est manqué : le raid seul gagne 64 parties sur 100, borne 60 (48 sans [Hâter]). L'écart de la Lame y est de 13 sur 100, avec et sans lui. Nombres : `lot-t2b-22.md`, § 4. Ces graines sont lues : il en faudra d'autres.
- Ce qui fait monter le raid est sans doute la plaie hâtée : 3 815 hâtes sur 3 901. À vérifier en premier.

## Où c'est dans le code

- `src/logique/coupe.js` : `toutLeTrait` (le joueur, dans un lieu à `pousseChoisie`), `caseAcceptee`, `acceptee`, et `coupeEtrangere`, qui raccourcit par `morceauAPortee`. Une rivale passe par ses deux bouts seulement, sans raccourci.
- `porteeLame` écrit la zone permise dans la trame (champ 53) ; `src/interface/offre.js` y lit l'aperçu avec le même `morceauAPortee`. La coupe permise la plus proche peut donc se chercher dans l'écran, sans champ neuf. Je ne l'ai pas essayé.

## Par où commencer

1. **La même règle, dans les deux sens, sans rien proposer** : (A) la Lame des rivales raccourcie comme celle du joueur ; (B) celle du joueur jugée sur ses deux bouts et entière, comme celle des rivales. À lire : l'écart de la Lame, les plans seuls, les coupes reçues et données par partie, à Premier contact et à Carmin. B rend un trait long plus fort et peut casser `trancher` ; A affaiblit Azur et peut faire monter tous les plans. Ce sont des attentes, à vérifier.
2. **Les onze défaites en coupant** : rejouer ces graines par paires et noter ce que l'Appel pris 18 s aurait fait.
3. **La visée au doigt** (276 g) : c'est la voie sans règle neuve. Aucun joueur simulé ne vise au doigt : elle se juge avec des joueurs neufs, pas avec l'écart.

## Pièges

- Les journaux gelés se rejouent au bit près : toute règle neuve s'ouvre par une donnée du lieu.
- L'écran annonce le trait des rivales (`trame.js`, `morceauAPortee`) : si A change la règle, le trait annoncé doit changer avec elle.
- Le bon bras se choisit parmi plusieurs : son avance est flattée. Fixer les bornes avant de lire les graines de jugement.
- Le « tri déjà lancé » de 260 (c) : je n'ai pas retrouvé ses relevés.
- Rapports des joueurs neufs de Carmin : `neuf-t36-{a,b,c}.md`, dans le dossier du projet (`travail/t2b/t2b-21/`), hors du dépôt.
