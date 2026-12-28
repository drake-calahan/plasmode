# Reprise du lot T2b-30 : une erreur ne laisse plus le joueur devant une image figée (décision 275)

Le lot est arrêté, pas livré. La branche `claude/t2b-30` part de v2 = d4fdbbe8. Elle ne doit pas être réunie : son essai de page est rouge, exprès.

## Ce qui est fait

- **La Fusion (275 g).** Après une Fusion, un Appel du joueur qui visait le cœur de la rivale le cherchait encore alors qu'il n'existait plus. L'étape levait une erreur à chaque tic : la partie restait bloquée. L'Appel redevient ordinaire (`src/logique/fusion.js`), avec son essai dans `tests/fusion.test.mjs`. Aucun lieu d'aujourd'hui ne mène à ce cas : seul un lieu qui laisse viser un cœur par un Appel (`appelDroit`) y mène. **Il manque sa mutation.**
- **L'essai de la vraie page**, `tools/sondes/butee-275.mjs`, écrit d'abord et rouge. Il provoque une erreur dans la page servie et regarde ce que le joueur a devant lui. Vu rouge sur le cas `tic` à 390 × 844 ; les autres cas ne sont pas encore joués.
  `node tools/sondes/butee-275.mjs [--tailles …] [--cas seule,tic,dessin,revient,reprise,sans] [--sortie dossier]`

## Ce qui reste à coder

1. `src/jeu/butee.js`, sans page : il compte les erreurs, avec leur étape (tic ou dessin). Panneau si la même erreur revient au même tic, ou s'il y en a trois en dix secondes (100 tics). Une erreur seule va à la console, rien d'autre. `sain(tic)` : cent tics sans erreur. `revenue` : le même message moins de 200 tics après une reprise. Le détail garde la pile réduite aux `src/…js:ligne`.
2. `src/interface/panneau-erreur.js` et `src/interface/textes/erreur.js` : « Le jeu a buté sur une erreur », [Reprendre à 7:40], [Recommencer le lieu], [Titre], [Copier le détail]. Du HTML simple avec son propre style, pour s'ouvrir même si le reste est cassé. Boutons de 48 px au moins, foyer dans le panneau, le reste inerte.
3. `principal.js` : un `try` autour de `imageDe`, avec l'étape. La sauvegarde ne se fait que si `butee.sain(vue.tic)`, pour ne pas garder l'état qui bute. [Reprendre] recharge la page sur la partie gardée. [Recommencer le lieu] passe par `recharger('jeu', seance.graineSeule())`, pas par `seance.rejouer()`. L'échec de `demarrer()` ouvre le même panneau. Clé de session : `plasmode.v2.butee`.
4. `enregistrement.js` : garder la sauvegarde présente et la précédente (`gardee()`, `oublierQueue()`, `reculer(T)`), pour reculer si l'erreur revient après la reprise.
5. La version écrite dans le détail : le nom du cache du service worker, sinon `version.json`, sinon « locale ».
6. Une erreur dans un geste (un clic) n'arrête pas le jeu : elle n'est pas comptée.

À lire avant de coder : les essais de `creerEnregistrement`, `mise-a-jour.js`, les essais des textes.

## La recherche des objets morts, arrêtée

La question : quand ce qu'un ordre, un siège ou une merci tient meurt à l'instant même, une étape lève-t-elle une erreur ? L'outil est sur la branche `essais/s1-lieu` (`essais/morts/vises.mjs`, `essais/outils/vises.sh`). Il prend une copie de la partie, tue ce qui est tenu, joue seize tics, puis remet la partie d'avant. Le passage du banc a été arrêté avant la fin (52277284418).

| Code | Parties | Essais | Erreurs |
|---|---|---|---|
| Témoin : v2 d'avant T2b-23, Premier contact | 106 | 13 460 | 12, toutes la panne connue du siège (`noterFaims`, `coups.js`) |
| v2 (d4fdbbe8), Premier contact, quatre joueurs | 187 | 26 242 | 0 |
| v2, L'éveil et La lampe | 160 | 7 644 | 0 |
| v2, Carmin et Dédale, Appels qui visent un cœur | 79 | 10 230 | 0 |

Ce que cela dit : la recherche sait retrouver la panne du siège, et cette panne n'est plus là. Ce que cela ne dit pas : elle **n'a pas retrouvé la panne de la Fusion**, qui existe pourtant dans ce code. Zéro erreur ne prouve donc rien pour les Fusions, ni pour les genres peu tirés (siège et merci : quelques dizaines d'essais chacun). Les plans à trancher n'ont que quatre parties.

Pour reprendre : tirer d'abord des Fusions avec un Appel sur le cœur jusqu'à retrouver la panne sur d4fdbbe8, puis seulement chercher ailleurs. Relus à la main et déjà gardés contre un objet absent : `troc.js`, `contact.js`, `marques.js`, `expression.js`.
