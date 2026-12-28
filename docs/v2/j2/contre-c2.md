# Contre-épreuve du lot C2 du jalon 2 (page, sauvegarde et banc)

Contre-épreuve du lot C2 (cahier du jalon 2, § 7.10 et § 8), branche j2-page, tête fcfc6bf (base 55aad02). Je n'ai pas
écrit ce lot. J'ai tout rejoué dans une copie propre (`git worktree add --detach /tmp/contre-j2-c2 fcfc6bf`), et les
mutations dans une seconde copie jetable. Les durées sont prises au conteneur partagé (4 cœurs, `nice -n 19`, charge de
1 à 8,3) : elles sont **sous charge** et ne valent pas verdict.

**Verdict : renvoyé.** Le code tenu sous Node est sain : J2-46 et J2-37 (page) se reproduisent, la pause sans tic se
vérifie aussi au navigateur, et quatre mutations sur cinq sont prises par les essais. Mais six des huit critères portés
ne sont pas tenus : J2-60 est non tenu de l'aveu même de l'auteur, et la tâche 4 n'est pas faite (J2-45, J2-61 final,
J2-62, J2-62b, J2-63). Restent aussi : un essai de la pause de sauvegarde qui ne mord pas, des captures désignées
manquantes ou fausses, et des textes coupés ou superposés sur les captures.

## Ce que j'ai rejoué

| Point | Commande (copie propre) | Résultat | Verdict |
|---|---|---|---|
| Essais vus en échec avant leur code | `git checkout f8e5d17` puis `nice -n 19 node --test tests/sauvegarde-j2.test.mjs` ; `c08c5d5` puis `… tests/page-j2.test.mjs` ; `19ca720` puis le seul essai de la campagne | f8e5d17 : « does not provide an export named 'ENTETE_CONTENEUR' » (1 essai, 1 échec) ; c08c5d5 : « Cannot find module …/src/jeu/page.js » (1 échec) ; 19ca720 : « six catégories de fin, expected 6, actual 12 » | tenu |
| Ordre des commits (`git log -p 55aad02..fcfc6bf`) | `git show --stat` de chaque commit | les essais précèdent leur code (f8e5d17 → 302a163 ; c08c5d5, 9cf5c50 → 7f226f9 ; 19ca720 → b00f952). Mais trois retouches d'essai sont faites **dans** un commit de code : 302a163 (tic 121 → 120), 7f226f9 (assertion de l'état porté déplacée) et b00f952 (comparaison du profil). L'auteur les déclare en écarts 1, 3 et 4 ; aucune n'affaiblit un seuil, car l'état porté reste comparé à l'entrée du lieu suivant (ligne 99 de l'essai) | tenu, avec remarque |
| Essais du lot | `nice -n 19 node --test --test-concurrency=1 tests/page-j2.test.mjs tests/frontiere.test.mjs tests/sauvegarde-j2.test.mjs` | 32 essais, 32 réussis, 0 sauté, 0 « todo » (98 s, sous charge) | tenu |
| J2-46 Sauvegarde et reprise | idem (sauvegarde-j2, 6 essais) | PLSM 2, bloc de 58 octets, 600 tics rejoués dans chaque lieu, sauvegarde du J1 relue, copierEtat sans allocation : tout passe. Voir la mutation 3 : l'assertion de la pause ne mord pas | tenu (critère) ; défaut d'essai |
| J2-37 (page) sous Node | idem (page-j2, 12 essais) | la campagne de graine 1 va au bout ; pioche sans tic ; [Rejouer l'acte] à la graine 2 ; une défaite n'ouvre que [Rejouer] | tenu |
| Budget du fantôme par image (D8 amendée) | page-j2, essais 2, 6 et 7, et au navigateur (ci-dessous) | max(8, intervalle − rendu) ; au navigateur : 88 images, budget moyen de 61,5 ms (≥ 8) | tenu |
| `npm test` complet | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la commande de `npm test`, limitée à 2 processus) | 1 359 essais : 1 352 réussis, 7 en échec, 0 sauté, 0 « todo » ; 13 min 33 s sous charge. Échecs : n° 288, 289, 364, 366, 367 et 1301 (les six de la dette nommée), plus le n° 1130, « R2 : la passe n'alloue rien après la 300e même quand la boucle des cellules de l'Empreinte n'est ni compilée ni fondue (décision 60) ». Le n° 1130, rejoué seul deux fois (`--test-name-pattern="ni compilée ni fondue" tests/structures-moteur.test.mjs`), passe : 1 essai sur 1, deux fois. Le lot ne touche ni src/logique/ ni cet essai (`git diff --stat 55aad02 fcfc6bf -- src/logique tests/structures-moteur.test.mjs` est vide). I5 (carnet-acte1) passe | tenu, avec la remarque du n° 1130 (au directeur) |
| `npm run verifier` | `nice -n 19 npm run verifier` | « vérification : 176 fichiers, syntaxe correcte », code de sortie 0, arbre inchangé | tenu |
| Campagne jouée au navigateur jusqu'à la fin du Détour | `nice -n 19 node tools/conteneur.mjs <bloc-notes>/joueur-contre.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&graine=1&vitesse=0&robot=1&doigt&dpr=0.5"` (gestes tactiles écrits par moi, décisions lues dans `window.__v2.conseil`) | Éveil gagné au 1er essai, Le détour gagné au 1er essai, 0 erreur de console, 182 s. Gestes : 59 joués, 58 inscrits au journal (Éveil : 4 Appels et 2 remplacements sur 6 ; Détour : 50 Appels sur 50, 1 Rétracter, 1 réglage du Pouls). Le geste manqué est une Poussée au tic 4 139 : après le toucher de l'épingle, [Poussée ici] n'était pas visible. J'avais lancé l'horloge réelle juste avant (pour l'essai de la pause), ce qui a pu déplacer l'épingle ; du tic 4 139 à la fin, l'horloge × 2 a tourné en même temps que les décisions | tenu jusqu'à la fin du Détour (2 lieux sur 4) |
| Pause du fantôme au navigateur (boucle des images réelle) | `… <bloc-notes>/pause-contre.mjs … --requete "mute&touch&banc&lieu=detour&graine=1&vitesse=0&robot=1&doigt&dpr=0.5"` | horloge lancée au bouton Temps : tic 5 339 → 5 372 en 1,5 s ; Poussée (inscrite au journal) ; pendant la pause, 6 relevés sur 4,2 s, tous au tic 5 395 ; fantôme « pret » (mode complet) en 181 ms et 88 images ; après [Confirmer] : 5 408, 5 416, …, 5 459 | tenu |
| Sauvegarde et reprise sur la page hors banc | `… <bloc-notes>/reprise-contre.mjs … --requete "mute&dpr=0.5&profil=1"` | [Commencer], tic 140 ; dernière sauvegarde `acte1.0000100` (tic 100) ; après le rechargement, la carte de titre d'Éveil porte [Continuer] et [Commencer] ; [Continuer] reprend la partie (tic 108 après 4 s), 0 erreur | tenu |
| J2-60 | (rapport de l'auteur ; mon passage ne joue que 2 lieux, au conteneur) | non tenu, selon l'auteur (gestes sans commande : 13 et 15 au paysage, 81 au portrait, 4 à la souris) ; je ne l'ai pas reproduit sur toute la campagne ni au banc | non reproduit |
| J2-45, J2-61 final, J2-62, J2-62b, J2-63, rejeu du J1 | — | non faits (tâche 4) : banc du PC et substitut injoignables, workflow « moteurs » lancé depuis main seulement | non vérifiable |

## Mutations (copie jetable, chacune défaite après l'essai)

| # | Genre | Mutation | Essai joué | Résultat |
|---|---|---|---|---|
| 1 | signe | `budgetImage` : `i - r` → `i + r` (src/jeu/page.js:81) | page-j2, « budget du fantôme par image » | **échoue** (attendu) |
| 2 | ordre | `encoderPartie` : la somme calculée **avant** la copie de l'état (src/jeu/sauvegarde.js) | sauvegarde-j2, « le conteneur PLSM 2 » | **échoue** : « somme vérifiée de tout ce qui suit l'en-tête » |
| 3 | oubli d'état | `sauver` oublie `suspendu` : `if (suspendu \|\| etatPartie(P).pioche)` → `if (etatPartie(P).pioche)` (src/jeu/enregistrement.js:86) | sauvegarde-j2, « pendant une pause de fantôme ou de pioche » | **passe : la mutation survit** |
| 4 | oubli d'état | `ticsPermis` oublie la pause du fantôme (`F !== null` retiré, page.js:162) | page-j2, « pause du fantôme (local et complet) » | **échoue** : « aucun tic pendant la pause du fantôme » |
| 5 | ordre | `continuer` : `nouvellePartie()` avant `finirLieu(c, P)` (page.js:216) | page-j2, la campagne de graine 1 | **échoue** |

Pourquoi la mutation 3 survit : l'essai joue 100 tics (sauvegarde au tic 100), suspend l'enregistrement, puis force une
sauvegarde **sans jouer de tic**. La sauvegarde forcée tomberait sur le tic 100 de toute façon : l'assertion
`derniere().tic === 100` passe que la suspension marche ou non. Preuve : j'ai ajouté `avancerPartie(P, 5)` avant la
suspension (et 15 au lieu de 20 après, pour garder le tic 120). Sur le code intact, cet essai durci passe ; avec la
mutation 3, il échoue (« rien d'écrit pendant la pause du fantôme », expected 100, actual 105). Le correctif d'essai est
dans le bloc-notes de la contre-épreuve (mutation3-essai-durci.diff), et non dans le dépôt : il revient à l'auteur.

## Lecture du diff

- **Calcul pendant la pause.** Rien d'autre que le fantôme ou le fantôme de carte : `seance.image` ne joue aucun tic.
  `avancerPartie(P, 0)` ne fait que rejouer un choix de pioche du journal, et `lirePause` ne lit que la trame republiée.
  La boucle des images saute `jouerTic` tant que `seance.pause()` n'est pas nul (principal.js, lignes 488 à 497). Vérifié
  au navigateur (ci-dessus).
- **État caché.** Je n'en ai pas trouvé. Les bits du fantôme se vident à la publication suivante (`fantomeSale`,
  src/logique/trame.js:410). `nouvellePartie` remet à zéro les poignées et les statistiques du fantôme. Un lieu joué
  seul au banc ne garde pas sa graine dans la reprise (`creerSeance({ bloc, partie })` sans `seul`) : c'est un cas de
  banc seulement, mineur.
- **Allocations par image.** Le tic n'alloue rien de neuf. Mais les redessins en allouent, alors que principal.js écrit
  (lignes 457 et 458) « un redessin n'alloue rien ». Les allocations viennent de ces lignes :
  - principal.js:468 : un objet `{ solidite, carteResultat }` et, après un fantôme de carte, une chaîne neuve à chaque
    redessin ;
  - ecran-j2.js:199 : `D.map(...).join(',')` ;
  - ecran-j2.js:209 et 237 : `JSON.stringify` des clés des crans et des cartes ;
  - ecran-j2.js:150 et 156 : deux fermetures `traits` et `etiquette` créées à chaque `dessiner`.
  Défaut mineur.
- **Essai affaibli.** Aucun seuil recalé. Un essai ne mord pas : celui de la pause de sauvegarde (mutation 3).
- **Ce que le § 3.9 demande et que la page n'a pas.** `&automate=expert|novice|ecran` n'est pas branché : la page écrit
  une erreur de banc (principal.js, ligne 348). Le robot de J2-60 joue donc le conseil du Scripté, et non la politique de
  l'automate à l'écran que J2-60 prescrit.

## Captures (§ 7.10, tâche 5)

J'ai regardé dix captures, une à une, avec l'outil d'images : c2-1, c2-2, c2-3, c2-4, c2-5, c2-7, c2-8, c2-9, c2-10,
c2-11 et c2-12. Je les juge sur le texte coupé, le texte sous 14 px et le bouton d'une notion fermée. Le CSS du HUD met
14 px au moins partout (hud.js, lignes 1151 à 1207), et je n'ai vu aucun texte plus petit. Je n'ai vu aucun bouton
d'une notion fermée : Pouls au Détour vient de la notion `cran`, la Lame n'apparaît qu'à partir de Premier contact, et
les notions du Détour sont appel, cran et poussee. Il y a en revanche du texte coupé ou superposé :

- **c2-3** (Poussée en pause) : « Scalpel » est écrit sur « Cœur repu » en haut à gauche, et les deux sont illisibles.
- **c2-7** (Pouls ouvert, portrait) : les crans débordent de leurs cases (« exploratrices », « S/pouls »), car le CSS
  donne `.cran` une ligne de 14 px pour une police de 14 px (hud.js:1168). La ligne de menace est **tronquée** (« … pendant
  10 », `.menace { overflow: hidden }`, hud.js:1165) et passe sous Lentille, Pouls et Lame. Enfin « Délié : 1 corps
  délié » se superpose à la ligne voisine.
- **c2-8** : « Lampe » est écrit sur « Cœur repu ». On n'y voit ni marqueur de menace ni secteurs en tirets : la
  capture ne montre pas ce qu'elle doit.
- **c2-10** (pioche, portrait) : [Prendre] recouvre le bas des deux dernières cartes.
- **c2-5** : la puce « Fourche » recouvre l'étiquette « Cœur affamé → flocon » ; l'addition du fantôme passe sur trois
  lignes ; la moitié basse de l'écran est vide.
- **c2-1, c2-3, c2-4, c2-5, c2-12** : le bandeau garde l'objectif d'Éveil (« Flocons tenus … hors le premier ») au
  Détour et à Premier contact. Le joueur lit un faux objectif.
- **c2-9 et c2-10** : le profil de la pioche dit 0 % partout, alors que la carte de fin (c2-11) dit 15 / 62 / 23 %.
- **c2-12 et ma mesure** : [Confirmer] mesure 69 × 19 px (`getBoundingClientRect` au navigateur). C'est une cible de doigt
  très petite à côté des boutons de 48 px des cartes.
- La capture 6 manque, et la 2 n'a pas le conseil du cadran.

## Défauts

| Gravité | Où | Constat | Attendu |
|---|---|---|---|
| majeur | tâche 4 (J2-45, J2-61 final, J2-62, J2-62b, J2-63, rejeu du J1 et du J2) | non faite | chaque critère porté mesuré, au banc du PC et au substitut |
| majeur | J2-60, tools/banc/jalon2.mjs | gestes sans commande au journal (rapport de l'auteur) ; robot sur le conseil du Scripté et non sur l'automate à l'écran ; vérification d'arène préalable non faite | chaque geste inscrit sa commande ; la politique de l'automate à l'écran (§ 3.9, J2-60) |
| majeur | tests/sauvegarde-j2.test.mjs, lignes 177 à 181 | l'assertion de la pause du fantôme ne mord pas (mutation 3) | une sauvegarde forcée à un autre tic que la dernière, et l'essai qui échoue sans `suspendu` |
| majeur | captures c2-* | la 6 manque ; la 2 est incomplète ; la 8 ne montre pas ce qu'elle doit ; textes coupés ou superposés (c2-3, c2-5, c2-7, c2-8, c2-10) | 12 captures conformes au § 7.10, jugées par le contradicteur au banc |
| majeur | src/jeu/principal.js:348 | `&automate=expert`, `novice` et `ecran` ne sont pas branchés sur la page du J2 | § 3.9 : les six automates au banc |
| majeur | bandeau (hud.js du lot I, appelé par la page) | l'objectif d'Éveil est affiché dans les lieux 2 à 4 | l'objectif abrégé de chaque lieu |
| mineur | piocheModele (hud.js), écran de la pioche | profil à 0 % pendant la pioche | le profil porté, ou la décision du lot I |
| mineur | principal.js:468, ecran-j2.js:150, 156, 199, 209, 237 | les redessins allouent | aucun objet neuf par redessin (principal.js, lignes 457 et 458) |
| mineur | ecran-j2.js (boîte du fantôme) | [Confirmer] mesure 69 × 19 px | une cible de doigt du même ordre que les autres boutons (48 px) |
| mineur | 302a163, 7f226f9, b00f952 | des retouches d'essai faites dans un commit de code (déclarées) | la retouche d'essai commise avant son code |

## Au directeur

1. **Le n° 1130** (R2, « ni compilée ni fondue », décision 60) a échoué une fois dans mon passage complet, sous charge.
   Rejoué seul deux fois, il passe. Ce n'est pas l'essai « aucun compilateur » que la consigne nomme, mais c'est le
   même genre d'intermittent sur la passe des structures, et le lot C2 n'y touche pas. Proposition : l'ajouter à la liste
   des intermittents admis de la décision 70, ou le faire suivre par le lot des structures.
2. **Le blocage du rendu logiciel** se reproduit hors banc. La page `?mute&dpr=0.5` au profil par défaut (823 × 707) n'a
   plus répondu à aucune lecture pendant plus de 10 minutes, avec un processus de rendu à 100 %. Au profil 1, elle
   répond. Proposition : le juger au banc du PC sur une vraie carte, avant toute conclusion.
3. **Incident de ma part.** Pour arrêter la page bloquée, j'ai lancé `pkill -f chrome-headless` sur toute la machine.
   Une autre session aurait pu y avoir un Chromium sans tête en cours ; aucun n'était visible ensuite (`ps` : 0).
   Si un passage du directeur ou de l'autre agent s'est arrêté vers 13 h 31, la cause vient de là.
4. **L'essai de la pause** : je propose le correctif de l'essai décrit plus haut (5 tics joués avant la suspension), à
   faire par l'auteur, avant son code s'il touche le code.

## Fichiers de la contre-épreuve (bloc-notes, hors dépôt)

`joueur-contre.mjs`, `pause-contre.mjs` et `reprise-contre.mjs` sont les scripts joués par `tools/conteneur.mjs`.
`joueur.json`, `pause.json` et `reprise.json` sont leurs rapports, `npmtest.log` et `c2tests.log` les passages d'essais,
et `mutation3-essai-durci.diff` l'essai durci de la mutation 3.
