# Lot T2b-11 : ce que le huitième joueur neuf a ressenti (rapport du joueur neuf, § 1 et § 6)

Cinq défauts de l'écran, pris dans le rapport du huitième joueur neuf. Aucune règle ne change : ce lot ne touche aucun fichier de `src/logique`.

**Verdict.**
- **Une épingle qu'on vient de poser se lève**, encore en pointillés (§ 1).
- **Une Route qui s'efface dit pourquoi**, et ce qui manquait ; son second trait part de son propre bras (§ 2).
- **Échap ferme « Gestes »**, et la Lentille s'éteint au premier appui (§ 3).
- **La carte de fin du Détour raconte la partie jouée** : ce que chaque coupe du scalpel a trouvé, et le geste qui a recousu (§ 4). Jugée contre le monde, chez ceux qui agissent et chez ceux qui attendent : 159 lignes, une seule contestée.
- **Les attentes du Détour, mesurées** : 202 s par partie chez l'automate, 366 s d'un seul tenant dans la partie du joueur neuf. Une seule proposition, chiffrée, à trancher à part (§ 5).

## 1. L'épingle en pointillés

Avant : toucher l'épingle qu'on vient de poser ouvrait « Remplacer quelle épingle ? », ou disait « Un Appel part déjà vers ce flocon. » Rien ne permettait de la reprendre.

Maintenant : la toucher ouvre sa feuille, « Cette épingle n'est pas encore posée. », ce qu'elle attend, et [Lever].
- Elle se touche aux mêmes places qu'une épingle posée : le même toucher ouvre la même feuille avant et après sa pose, tout contre le cœur aussi (essai dans `viser-dessin-157`).
- Notée sans Appel libre, elle s'oublie, rien n'était parti. Partie, sa levée la suit dès qu'elle se pose ; la feuille le dit : « Tu l'as levée : elle s'en va dès qu'elle se pose. »
- Posée pendant qu'on lit, sa feuille devient celle de l'épingle.
- Une épingle déjà posée passe toujours avant.

## 2. La Route qu'un autre bras finit

Avant : deux Routes au même flocon ; la droite arrive, les deux épingles s'effacent, sans un mot. Et le second trait de la gauche partait du bras droit.

Maintenant :
- au bout de son bras : « Route finie : 3 cellules trop courte » ; au carnet : « Route finie : un autre bras est arrivé le premier. Celle-ci reste 3 cellules trop courte. » ;
- son second trait part du bras qui a passé le premier jalon. Ce bras mort, il part du plus près, comme avant ;
- arrivée par son propre bras, elle s'efface sans un mot, comme avant.

**Corrections au rapport du joueur neuf.** Il manquait 3 cellules à sa Route, pas 4. Son second chemin s'est rompu à 7:50, pas à 8:18 : à 7:50, une cellule meurt au ras du cœur ; à 8:17, le bras rompu maigrit, c'est ce qu'il a vu.

**Jugé contre le monde** (`tools/sondes/fin-t2b11.mjs`), deux Routes tirées au sort au même flocon, 40 graines : 25 Routes finies par un autre bras, 25 dites ; 37 arrivées par leur propre bras, aucune phrase. Le nombre tombe toujours entre le plus court chemin vers l'autre bras et le chemin vers le flocon.

## 3. Échap et la Lentille

- Échap ferme « Gestes » et la page du carnet, et le jeu derrière ne la reçoit pas. La carte du titre revient.
- Avant, chaque appui sur Lentille passait à la suivante : l'éteindre ouvrait d'abord un second état. Maintenant, allumée, elle s'éteint au premier appui. Un appui de plus dans la seconde et demie ouvre la suivante ; plus tard, la même se rallume. Le texte de « Gestes » le dit.

## 4. La carte de fin du Détour

Avant : « Le flocon riche est resté relié après les 2 prélèvements. », la même carte pour toutes les parties. Maintenant, une ligne par coupe du scalpel dont il y a quelque chose à dire. Dans sa partie :

> À 6:00, le scalpel a coupé ton bras : ton passage de 4:03 l'a contourné, et rien ne s'est détaché.
>
> À 9:00, le scalpel a détaché 85 cellules : le second chemin qui les tenait s'était rompu à 7:50. À 9:15, ta Poussée a recousu les 82 qui restaient.

Une coupe qui n'a rien détaché et qu'aucun chemin n'a contournée ne dit rien. Quand rien ne montre quel geste a recousu, la carte dit « elles se sont recousues », sans nommer personne.

**Jugée contre le monde** (décision 213 a), sans le code de l'écran. Une part recousue par « ta Poussée », « ton passage » ou « ton Appel » se juge en rejouant la partie sans ce geste.

| joueur | parties | lignes | fausses | coupes tues |
|---|---|---|---|---|
| le huitième joueur neuf | 1 | 2 | 0 | 0 |
| l'automate | 20 | 32 | 1 | 0 |
| il relie ses bras | 20 | 29 | 0 | 0 |
| il recoud ce qui tombe | 20 | 31 | 0 | 0 |
| deux Routes, puis rien | 40 | 41 | 0 | 0 |
| **ceux qui agissent** | 101 | 135 | **1** | **0** |
| **ceux qui attendent** (aucun ordre après 3:00) | 20 | 24 | **0** | **0** |

La seule contestée : l'automate, graine 12. « Ta Poussée » a bien fait la cellule qui rejoint, mais sans elle un Appel la faisait au même tic. La condition écrite avant la compte fausse ; elle reste comptée. « Coupes tues » : celles qui détachent cinq cellules ou plus sans que la carte le dise.

**Trouvé sur la vraie page, corrigé** : l'automate, graine 1. La carte disait « Le flocon riche est resté relié après les 2 prélèvements. », puis, dessous, « le scalpel a détaché 30 cellules, et le flocon riche avec ». La première phrase, d'avant ce lot, était fausse. Quand une coupe a détaché le flocon, elle devient « Détaché par le scalpel, le flocon riche a été relié de nouveau à temps. » ; la règle ne donne la victoire que si c'est vrai. C'est le cas de 17 parties de l'automate sur 20. Au carnet, « Le flocon derrière la pierre est resté relié. » garde le même défaut ; je ne l'ai pas touché.

**Trouvé en jugeant** : l'automate à l'écran refait tout seul un geste qu'il a manqué. Un joueur qui attend, joué par lui, n'attendait donc pas toujours. La ligne « ceux qui attendent » de 211-6 en était faussée ; elle est corrigée dans [lot-t2b-1d.md](lot-t2b-1d.md), § 9.

## 5. Les attentes du Détour, mesurées

À chaque seconde, la sonde (`tools/sondes/attentes-t2b11.mjs`) dit si un geste peut encore servir. Une attente : 20 secondes de suite au moins sans qu'il le puisse.

| | un ordre avance | un geste servirait | rien à faire | déjà gagné | en attentes |
|---|---|---|---|---|---|
| le huitième joueur neuf (Le détour, 629 s) | 257 s | 1 s | 282 s | 89 s | **366 s** |
| l'automate, graines 1 à 20 | 273 s | 131 s | 143 s | 82 s | **202 s** |
| il relie ses bras, graines 1 à 20 | 274 s | 108 s | 157 s | 81 s | **196 s** |

- Le joueur neuf disait 200 s d'attente. C'est 366 s d'un seul tenant, de 4:24 à 10:29. Son dernier ordre nécessaire est celui de 3:05 : sans aucun des suivants, il gagne aussi.
- « Déjà gagné » est certain : une seule seconde tenue après la dernière coupe suffit à la règle (décision 87 b). Sa victoire était écrite à 9:00, et la partie a duré jusqu'à 10:29.
- « Rien à faire » ne l'est pas avant la première coupe : sans plus aucun ordre, le flocon ne tient à la coupe que 29 fois sur 46. Après, si : 44 sur 49, puis 84 sur 84.
- Ses deux autres parties, à Premier contact : la plus longue sans geste dure 54 s dans l'une et 48 s dans l'autre, au tout début, et il ne s'en plaint pas. **C'est un défaut du Détour, pas du jeu.**

**La proposition, une seule** : après la dernière coupe, la partie se gagne dès que le flocon riche a tenu 20 secondes de suite. Sinon, la règle d'aujourd'hui, à la fin.

| tenu de suite | secondes rendues, l'automate | il relie ses bras | parties dont l'issue change |
|---|---|---|---|
| 1 s | 82 | 81 | 0 |
| **20 s** | **63** | **63** | **0** |
| 30 s | 53 | 53 | 0 |

- L'automate attend 138 s au lieu de 202, un tiers de moins. Le joueur neuf gagne 70 s, et garde son moment préféré, la Poussée de 9:13.
- Vingt secondes, pas une : une coupe qu'on vient de subir doit encore faire peur.
- Ce que cela coûte : une donnée du lieu et sa lecture dans la logique ; J2-38 (la victoire au tic 6 290), les essais de la règle (155 g) ; la ligne de l'objectif, « Reste relié : 1:30 », qui demande aujourd'hui plus que la règle.
- Écartées : dire « rien à faire, accélère » avant la première coupe serait faux une fois sur trois ; avancer les coupes change les rondes de tout le lieu.

**Rien de cela n'est dans ce lot.**

## 6. Vu sur la vraie page

Trois tailles : 1400 × 966, 823 × 707 et 390 × 844. Aucune erreur à la console. Images dans le dossier du projet, `travail/t2b11/`.
- **Premier contact, graine 15** : l'épingle posée puis retouchée, sa feuille, [Lever] ; Échap sur « Gestes » ; la Lentille allumée puis éteinte ; une Poussée vers un point derrière Azur, avant, 6 s et 20 s après : le bras fait le tour, et le trait passe par ses cellules. Vingt secondes après, Azur lui barre de nouveau le passage : l'avance dure quelques secondes.
- **Le détour, graine 45** : ses deux Routes rejouées à la main. À quelques ordres près, la gauche y finit 4 cellules trop courte au lieu de 3 ; l'étiquette et le carnet le disent.
- **La carte de fin**, à 390 × 844 : les lignes tiennent, les boutons restent à l'écran.

## 7. Les essais, les mutations et les lignes touchées

- Quatre fichiers neufs, vus échouer avant leur code : `tests/attendue-t2b11.test.mjs` (11 essais), `gestes-t2b11` (3), `route-t2b11` (3), `fin-detour-t2b11` (4). `tests/sondes-t2b11.test.mjs` relit les sondes et les relevés. La partie du joueur neuf se rejoue dans `tests/aides/detour-45.mjs`.
- **Essais changés, forme d'avant citée** : `controle`, `controle-j2`, `lentille-traces`, `lentilles-acte2` (chaque appui sur Lentille passait à la suivante) ; `survol-211` (le message « Un Appel part déjà vers ce flocon. » est devenu la feuille) ; `viser-dessin-157` (deux touchers d'affilée au même point : le second ouvre la feuille de l'épingle qui part, l'essai recadre entre les deux) ; `lexique`, par les textes neufs.
- `tools/sondes/mutations-t2b11.mjs` : **58 sur 58 prises**. Cinq ont d'abord survécu (A5, A7, D8, D10, D17) : des essais neufs les prennent.
- Mutations d'avant refondues, prises : 155 D5b, 157 H4, 164 F3, s2a1 A2, t2b1d S15. S15 a survécu une fois à sa refonte, sur la réunion : un essai de garde la prend.
- Relevés : [phrases](releves/t2b11-phrases.jsonl), [attentes](releves/t2b11-attentes.jsonl), [mutations](releves/t2b11-mutations.jsonl).

Lignes touchées dans les fichiers où travaille T2b-4 :

| fichier | endroit | quoi |
|---|---|---|
| controle.js | deux imports ; deux constantes ; `leveesDues` et sa part d'`aRevenir` ; après `enRoute`, sept fonctions de l'épingle en route ; une ligne dans la fermeture d'une feuille, une dans `lireUnique`, une dans `lireRien`, deux à la trame, une dans l'action `lever` | l'épingle en pointillés (§ 1) |
| controle.js | `lentilleSuivante` devient `toucherLentille`, et ses deux appels | la Lentille (§ 3) |
| hud.js | un import ; un cas de la feuille, `attendue` | § 1 |
| ecran-j2.js | la ligne de `carteFinLieuModele` qui appelle `lignesFin` | § 4 |
| ressenti.js | trois imports ; `detour` dans le modèle ; `intentionAtteinte` ; `suivreRoutes` et `routeFinie` ; deux appels par trame | §§ 2 et 4 |
| trace-ordres.js | `memoChemin.avant`, son usage, et sa ligne dans les Routes | le second trait (§ 2) |
| textes/ordres.js | `feuilleAttendue`, et sa ligne au lexique | § 1 |
| textes/ressenti.js | `dejaAppele` ôté ; `routeCourte`, `ligneRouteFinie` | §§ 1 et 2 |
| textes/fins.js | `lignesDetour`, `DETOUR_REPRIS`, et trois lignes de `lignesFin` | § 4 |
| textes/acte1.js | la phrase « lire » des gestes | § 3 |

`lentilles.js` n'est pas touché.
