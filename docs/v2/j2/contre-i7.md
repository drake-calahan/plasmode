# Contre-épreuve du lot I7 du jalon 2 (automate à l'écran, gestes, robot)

Contre-épreuve du lot I7 (cahier du jalon 2, décision 90 a à f, § 0.25), branche j2, tête 36e4e6c (base 1994c00). Je
n'ai pas écrit ce lot. J'ai tout rejoué dans une copie propre (`git worktree add --detach /tmp/contre-I7 36e4e6c`), les
essais vus en échec dans une copie par commit d'essai, et les mutations dans une seconde copie jetable
(`/tmp/mut-I7`, remise à zéro par `git checkout -- .` après chaque mutation). Les durées sont prises au conteneur
partagé (4 cœurs, `nice -n 19`, jusqu'à deux calculs lourds à la fois) : elles sont **sous charge** et ne valent pas
verdict.

**Verdict : renvoyé.** Les mesures du lot se reproduisent à l'unité près : J2-36 (Détour 86, Premier contact 82,
La lampe 80 sur 100, garde-fou 9/10 partout), l'ombre (6 tics sur 416 au Détour), l'arène de J2-60 et le robot souris.
`npm test` rend exactement la dette nommée, chaque essai neuf échoue avant son code. Trois points restent :
- une mutation d'ordre sur la coupe à la Lame survit, alors qu'un essai dit garder ce comportement (défaut majeur) ;
- les relevés du conteneur au paysage et au portrait, sur lesquels reposent les points 2 et 3 « Au directeur », ont été
  pris avec un robot d'avant. Rejoués avec le robot final, ils changent nettement ;
- J2-60 reste non tenu, comme l'auteur l'écrit : des gestes n'inscrivent pas leur commande.

## Ce que j'ai rejoué

| Point | Commande (copie propre) | Résultat | Verdict |
|---|---|---|---|
| Ordre des commits | `git log --stat 1994c00..36e4e6c` | Chaque commit d'essai précède son code : 3eaa243 → d7c3ae0 ; 6f09329 → ed5e274 ; 1dac5f2 → 253eb99 ; 253b7e0 → 8bb3b61 ; 822477b → 301363a ; af02a24 → e193087 ; 68be62e → bdc1954 ; f552e05 → d87ccf9 ; 7d456b3 → 92caf15 ; c518b4e → 32e9663 ; 14547e8 → c103a73. Aucun commit de code ne touche un fichier d'essai | tenu |
| Essais vus en échec | une copie détachée par commit d'essai, puis `nice -n 19 node --test <essai>` | 3eaa243 : controle-j2, 2 échecs (90 a, 90 b). 6f09329 : hud-j2, 1 échec (« Flocon d'en face tenu » au lieu de « … après la lampe »). 1dac5f2 : « Cannot find module …/vue-observee.js », et observer-j2 en échec (clé carte). 253b7e0 : « Cannot find module …/robot-ecran.mjs ». af02a24, 68be62e, f552e05, 7d456b3, c518b4e, 14547e8 : chacun rend 1 échec, celui de son essai neuf (n° 4 à 9). 822477b (`--test-name-pattern="graines 3 et 7"`) : « graine 3 : couper 18 décidées, 12 jouées », comme le rapport le dit | tenu |
| Essais repris | `git show 6f09329 1dac5f2` | hud-j2 et observer-j2 citent leur forme d'avant ; l'attente change (texte de la décision 90 f, clé `carte`), sans seuil affaibli | tenu |
| `npm test` | `nice -n 19 npm test` | 1 391 essais : 1 385 réussis, 6 en échec, 615 s sous charge. Les échecs sont les n° 295, 296, 379, 381, 382 et 1333 : coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … base de non-régression prise à 05807ab ». L'intermittent R2 ne paraît pas | tenu |
| `npm run verifier` | `npm run verifier` | « 178 fichiers, syntaxe correcte » | tenu |
| Données des lieux et logique | `git diff --stat 1994c00 36e4e6c` | Aucun fichier de `src/logique/` ni de lieu touché. Seul texte changé : l'objectif abrégé de La lampe (décision 90 f) | tenu |
| J2-36, Le détour (paysage, graines 1 à 100) | `nice -n 19 node tools/arene-ecran.mjs --critere 36 --lieu detour --graines 1-100 --profil paysage --sortie j36-detour-paysage.jsonl` | 86/100, Wilson [0,779 ; 0,915], D13 passe ; garde-fou 9/10 (graine 3 perdue) ; 14 objectifManque. Commandes décidées / jouées : appeler 4 594 / 4 592, remplacer 29 / 28, pousser 179 / 179, regler 11 / 11 ; 3 manques, 4 refus autres, 0 refus de notion ; 346 s | tenu |
| J2-36, Premier contact | idem, `--lieu contact` | 82/100, Wilson [0,733 ; 0,883], D13 passe ; garde-fou 9/10 (graine 4) ; 17 finDatee, 1 plusDeCellule (graine 32). appeler 710 / 689, couper 438 / 303, traiter 57 / 57, rappeler 77 / 77, mordre 129 / 129 ; 156 manques ; 143 refus autres (7 à la graine 3, 8 à la graine 10) ; 348 s | tenu |
| J2-36, La lampe | idem, `--lieu lampe` | 80/100, Wilson [0,711 ; 0,867], D13 passe ; garde-fou 9/10 (graine 8) ; pioche 80 / 80 ; regler 100 / 100 ; appeler 1 037 / 1 034 ; 3 manques ; 199 s. Défaites : **16 plusDeCoeur et 4 finDatee** (graines 8, 16, 34, 89). Le rapport écrit 15 et 5 | tenu (relevé des causes inexact, voir défauts) |
| Raison des 143 refus « horsTerritoire » | — | Le .jsonl ne compte que les refus « autres », sans leur raison : je n'ai pas lu la raison | non vérifiable |
| J2-36, Éveil (en plus : le § 2 du cahier dit « chacun des 4 lieux ») | idem, `--lieu eveil` | 100/100, Wilson [0,963 ; 1], garde-fou 10/10, 0 manque ; 102 s. Le rapport ne mesure pas Éveil | tenu (complément) |
| Ombre : politique à l'écran contre le Scripté, graines 1 à 10 | mon script (bloc-notes, `ombre-ci7.mjs`) : `jouerScripte` avec `envelopper`, qui compare à chaque tic la décision de `creerPolitiqueEcran` sur `observer(vue, { j2: true })` | Le Scripté gagne 30/30. Détour : 410 tics égaux sur 416, et les 6 écarts sont tous un « rendre » absent (graines 3, 4, 5 deux fois, 7, 9). Premier contact : 111/111. La lampe : 101/101 | tenu |
| Coupes de Premier contact, graines 1 à 20 | mon script (`coupes-ci7.mjs`, sur `partieEcranJ2`) | 18 victoires ; couper 74 décidées / 60 jouées ; 32 refus autres ; 14 manques | tenu |
| J2-60 à l'arène | `nice -n 19 node tools/arene-ecran.mjs --critere 60 --campagnes 1-1` | Éveil 1406902068, Le détour 3332643033, Premier contact 3346787159, La lampe 1294738396 : les 4 gagnés ; 15,3 s | tenu |
| J2-60 au conteneur, souris 1 280 × 720 (robot final, comme l'auteur) | `nice -n 19 node tools/conteneur.mjs tools/banc/jalon2.mjs --largeur 1280 --hauteur 720 --attente 3000 --requete "mute&banc&campagne=1&graine=1&vitesse=0&robot=1&forme=souris&profil=1&dpr=0.5&captures=0&verbeux"` | 4 lieux gagnés au 1er essai ; pioche au tic 6 430 ; 0 erreur ; gestes 69 joués / 66 inscrits ; les 3 manqués sont des coupes non produites aux tics 2 759, 2 819 et 2 879. Le bouton du milieu et les flèches bougent la vue. Le glisser droit sur la cellule (49, 57) ouvre un fantôme prêt et inscrit `couper`, vue immobile, et 5 coupes droites sur 5 laissent la vue immobile. Centres de la vue : (52,5 ; 52,5), (59,98 ; 56,24), (85,24 ; 56,24) ; fantôme prêt en 9 images. Le rapport écrit (84,29 ; 56,24) et 7 images, deux valeurs qui dépendent du temps réel ; 347 s | tenu |
| J2-60 au conteneur, tactile paysage 823 × 707, **robot final** (l'auteur l'avait joué avec le robot de 32e9663) | `… --largeur 823 --hauteur 707 --requete "mute&touch&banc&campagne=1&graine=1&vitesse=0&robot=1&doigt&forme=paysage&dpr=0.5&captures=0&verbeux"` | Éveil 1, Le détour 1, **Premier contact 2**, La lampe 1 essais : tout est gagné. Pioche au tic 4 760 ; 0 erreur ; **gestes 107 / 105** (1 Appel à l'Éveil ; 1 coupe non produite au tic 2 759, segment (80, 55)–(80, 58)). Le rapport écrit 164 / 128 et 3 essais à Premier contact, mais avec l'ancien robot. Je n'ai pas lu la cause de la défaite du 1er essai (aucune décision entre les tics 719 et 1 919) ; 446 s | critère « 3 essais » tenu ; relevé de l'auteur non reproduit avec le robot final |
| J2-60 au conteneur, tactile portrait 369 × 905, **robot final** (l'auteur l'avait joué avec le robot de 92caf15) | `… --largeur 369 --hauteur 905 --requete "mute&touch&banc&campagne=1&graine=1&vitesse=0&robot=1&doigt&forme=portrait&captures=0&verbeux"` | 4 lieux gagnés au 1er essai ; pioche au tic 4 690 ; 0 erreur ; **gestes 106 / 86** : Appels de l'Éveil 7, **Appels du Détour 12**, 1 coupe non produite à Premier contact. Le rapport écrit 111 / 88, dont 8 Appels à l'Éveil et 4 au Détour ; 593 s | critère « 3 essais » tenu ; « chaque geste inscrit sa commande » non tenu, comme l'auteur l'écrit |
| Seuils de J2-60 | trois passages ci-dessus | Chaque lieu est gagné en 3 essais au plus, la pioche est prise, la console est vide et la souris tient, sur les trois profils avec le robot final. « Chaque geste inscrit sa commande » est manqué : paysage 2, portrait 20, souris 3 | J2-60 non tenu, ce qui reproduit la conclusion de l'auteur |
| Mesures sur GitHub Actions | — | Le lot n'en publie aucune | sans objet |

## Mutations (copie jetable, chacune défaite après l'essai)

| # | Genre | Mutation | Essai joué | Résultat |
|---|---|---|---|---|
| 1 | signe | Le second toucher de la loupe passe de `l.cx + (p.x − l.x)·facteur` à `l.cx − (…)`, et de même en y (src/interface/automates/ecran.js, toucherCible) | `nice -n 19 node --test tests/automate-ecran-lieux-j2.test.mjs` | **échoue** : graine 7, rappeler 3 décidées et 1 jouée |
| 2 | ordre | La coupe à la Lame part d'abord de l'autre bout : `inverse !== (k % 2 === 1)` devient `inverse === (k % 2 === 1)` (ecran.js, cas `couper`) | idem | **passe : la mutation survit** (5 essais sur 5) |
| 3 | oubli d'état | Le robot ne retient plus l'instant décidé (`vus.add(instant)` retiré, tools/banc/robot-ecran.mjs) | `nice -n 19 node --test tests/robot-ecran-j2.test.mjs` | **échoue** : n° 2, « une seconde lecture du même tic ne décide pas deux fois » |
| 4 (en plus) | oubli | Dans `appelSurCorps`, la ligne `if (c.genre !== 'structure') return false;` est retirée (src/interface/controle.js) | `nice -n 19 node --test tests/controle-j2.test.mjs` | passe. La mutation semble équivalente : un candidat autre qu'une structure (épingle, cœur) est sous le doigt, à distance 0, donc la ligne de distance qui suit le rejette déjà. Ce n'est pas un défaut |

Effet mesuré de la mutation 2 (`coupes-ci7.mjs`, Premier contact, graines 1 à 20) :

| Code | Victoires | couper (décidées / jouées) | Refus autres | Manques |
|---|---|---|---|---|
| sans mutation | 18 | 74 / 60 | 32 | 14 |
| muté | 18 | 81 / 60 | 29 | **21** |

L'essai « … tranchent depuis le bout de la rivale (Premier contact, graines 3 et 7) » ne retient que l'issue (aucun
manque sur ces deux graines). Les trois essais alternent les deux bouts, si bien que le premier tracé peut partir du
mauvais bout sans qu'un essai échoue.

## Lecture du diff

- **Lecture de l'état logique par l'automate.** ecran.js, politiques-ecran.js et vue-observee.js n'importent que
  observer.js, camera.js, vue-ecran.js, lecteur-trame.js, scripte.js et les politiques. Les politiques n'importent que
  lecteur-trame.js, vue-ecran.js et scripte.js. Rien ne vient de `src/logique/`.
- **La carte d'observer().** Elle copie le champ 3 (propriétaire) et le champ 20 (territoire) de la trame. trame.js les
  écrit déjà sous le masque de pénombre (src/logique/trame.js, l. 262 : « propriétaire, territoire et contact, sous le
  masque de pénombre »). La géométrie des gestes se lit sur cette carte et sur l'état du contrôle (`controle.etat()`),
  jamais sur la partie.
- **Allocations par image.** Au J2, `trame()` de l'automate rend tout de suite hors des instants de décision (avant
  l'appel d'observer()). `joues = []` à chaque image existait déjà à 1994c00. Ailleurs, les copies d'observer() (deux
  `Uint8Array.from`) et les `slice`/`forEach` de vue-observee.js n'arrivent qu'aux instants de décision. controle.js et
  gestes.js n'ajoutent aucune allocation au toucher.
- **Robot du banc.** Il lit `observer()` en JSON et ne lit plus `window.__v2.conseil`. En revanche, ses gestes de
  coupe (jalon2.mjs, cas `couper`) tracent toujours de (x0, y0) vers (x1, y1) et ne tentent qu'une fois. Ils ne suivent
  donc pas l'automate de l'arène, qui part du bout de la rivale et fait 3 essais. Ce n'est pas exigé par la décision 90 c,
  qui ne parle que de la Morsure ; je le relève pour la lecture des manques de coupe.
- **Décision 90 (a).** Une structure candidate ne compte que si sa puce est à portée de l'aimant. Sinon, toute cellule
  d'un Tronc qui porte un gisement ouvrirait la feuille. La lecture est sensée, et le rapport la donne (« quand aucune
  puce n'est à portée de l'aimant »), mais elle n'est pas rangée dans ses écarts.

## Défauts

1. **Majeur. Mutation d'ordre non prise (coupe à la Lame depuis le bout de la rivale).**
   - Fichier : tests/automate-ecran-lieux-j2.test.mjs, avec src/interface/automates/ecran.js.
   - Reproduction : dans ecran.js, remplacer `inverse !== (k % 2 === 1)` par `inverse === (k % 2 === 1)`, puis lancer
     `nice -n 19 node --test tests/automate-ecran-lieux-j2.test.mjs`. Les 5 essais passent, alors que les manques passent
     de 14 à 21 sur Premier contact, graines 1 à 20.
   - Attendu : un essai qui retient la géométrie du premier tracé d'une coupe de brèche, ou le nombre de tracés par coupe
     jouée. Le rapport attribue ce comportement à 822477b → 301363a, et cet essai doit échouer quand on mute l'ordre.
2. **Mineur. Relevés du conteneur pris avec d'anciens états du robot.**
   - Fichier : docs/v2/j2/lot-i7.md (section J2-60 au conteneur, et points 2 et 3 « Au directeur »).
   - Reproduction : rejouer les deux commandes tactiles du rapport sur 36e4e6c. Paysage : 107 / 105 et 2 essais à
     Premier contact, contre 164 / 128 et 3 essais. Portrait : 106 / 86, dont 12 Appels manqués au Détour et 7 à l'Éveil,
     contre 111 / 88 (4 au Détour, 8 à l'Éveil).
   - Attendu : des mesures du robot final, puisque le directeur tranchera sur ces chiffres. Avec le robot final, la coupe
     de brèche coûte 1 manque au paysage, pas 32. Au portrait, ce sont surtout les Appels du Détour qui manquent.
3. **Mineur. Causes des défaites de La lampe mal recopiées.**
   - Fichier : docs/v2/j2/lot-i7.md (table J2-36).
   - Reproduction : `node tools/arene-ecran.mjs --agreger36 j36-lampe-paysage.jsonl`, sur le .jsonl rejoué par la
     commande du rapport, rend 16 plusDeCoeur et 4 finDatee.
   - Attendu : « 16 plusDeCoeur, 4 finDatee », au lieu de « 15 plusDeCoeur, 5 finDatee ».

## Au directeur

- Je confirme les quatre points « Au directeur » de l'auteur sur le fond.
  - La Veine en déclin n'est pas jouée à l'écran : 6 tics sur 416, reproduits.
  - La coupe de brèche de Premier contact (segment (80, 55)–(80, 58)) ne croise aucune veine : encore 1 manque au paysage
    et 3 à la souris, au tic 2 759.
- Les chiffres du conteneur à citer sont ceux du robot final, donnés ci-dessus. Le point 3 (Appels au portrait) touche
  aujourd'hui davantage Le détour (12) que l'Éveil (7).
- J2-36 tient aussi à Éveil : 100/100 sur les graines 1 à 100.
