# Contre-épreuve de la tâche S1-2c2, l'écran des ordres réuni au reste (décision 70 f)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2c2. Tête éprouvée : `claude/barre-ordres` = f776d685 ; rapport de l'auteur :
`lot-s1-2c2.md`. Copie propre : `/tmp/contre-s1-2c2` ; l'historique et les mutations se jouent dans des copies jetables. Tout est joué **sous
charge** (4 cœurs partagés, `nice -n 19`). Aucune mesure de temps.

**Verdict : tenu.** Chaque critère porté (166, 168 c et d, 169 b et c, 164 h) est reproduit, avec les commandes du rapport et sur d'autres tirages.
Aucun défaut bloquant ni majeur. Un mineur neuf (m1, trois gardes sans essai ; le code est juste), à prendre en S1-2c3, et un point au directeur (§ 6).

## 1. Les critères

| Critère | Exigé | Rejoué ici | Verdict |
|---|---|---|---|
| 163-1, viser Azur, barre comprise | ≥ 98 sur 100 ; 0 au sol nu | 1400 × 966, le tirage du rapport : 200, 199 et 198 sur 200. Un autre tirage, 100 points par scène : 390 × 844 : 99, 99, 100 ; 823 × 707 : 99, 100, 99. Au sol nu, 0 Morsure et 0 feuille partout | tenu |
| 163-2, les ordres ratés du joueur neuf | 7 sur 7 | 7 sur 7 aux trois tailles | tenu |
| 164-1, le toucher douteux | 0 Appel, une feuille à chaque fois | autre tirage, 100 points par taille : 0 Appel, 100 feuilles, les 100 offrent [Appel au flocon] (en premier : 89, 91, 88) | tenu |
| 164-2, les six Morsures du joueur neuf | mord en 15 s, ou l'écran l'a dit | 2 mordent, 4 dites avant, 0 muette, 0 fausse alerte ; identique au relevé versé | tenu |
| 165-1, le glisser vers un pixel bleu, au palier de départ | ≥ 95 sur 100 | autre tirage, 100 par scène : 100, 99, 99 ; 100, 100, 98 ; 100, 100, 99 (1400, 823, 390). Les 5 manques sur 900 : le ruban disait « Appel » avant qu'on relâche | tenu |
| S1-18, chaque ordre ouvert sauf la Route | ≤ 3 gestes à la souris, ≤ 4 touchers, possible au clavier | 156 relevés (29 à Premier contact et 23 au détour, trois tailles) : mêmes comptes et mêmes commandes que le relevé versé, 0 hors du seuil, 0 erreur de console | tenu |
| Politique d'écran à Premier contact | ≥ 19 sur 20 | 20 sur 20, tics 2 221 à 4 861, médiane 3 041 ; identique au relevé versé, durées ôtées | tenu |
| 168 (c), cent Morsures au contact | muettes ≤ 5 ; avertissement faux ≤ 10 | graines 1 à 10 : 3 et 2, identique au relevé. Quatre autres centaines, graines 11 à 50 : 0 à 2 muettes, 1 à 10 faux (§ 2) | tenu, de justesse à une centaine |
| 168 (d), 169 (b) et (c), 166 (a) à (h), 164 (h) sauf Relier et Cœur | chaque point avec son essai | un essai par point, 67 essais sur 67 verts dans les six fichiers de la tâche ; ce qu'ils disent, lu au code et sur la page | tenu |
| Aucun texte sur un autre, dans les captures de la réunion | 0 | mes 24 captures (huit scènes, trois tailles) : 0 mot couvert, 0 coupé, 0 erreur. Au hasard, § 3 : 0 | tenu |

## 2. 168 (c), sur cinq centaines

`node tools/sondes/ordre-164.mjs contact --points 100 --graines <de>-<à> --json`

| Graines | Mordent | Refusées et dites | **Muettes** (≤ 5) | **« Elle tient ici » faux** (≤ 10) | « Trop loin » faux |
|---|---|---|---|---|---|
| 1 à 10 (le rapport) | 57 | 13 | 3 | 2 | 2 |
| 11 à 20 | 66 | 16 | 0 | 6 | 10 |
| 21 à 30 | 60 | 18 | 0 | 1 | 0 |
| 31 à 40 | 69 | 12 | 2 | 5 | 4 |
| 41 à 50 | 50 | 12 | 2 | 10 | 2 |
| **Les 500** | 302 | 71 | **7** | **24** | 18 |

« L'avertissement » de 168 (c) est « Elle tient ici : ajoute une Poussée » : il tient son seuil dans chaque centaine. La sonde
le compte « faux » dès que la Morsure prend quoi que ce soit : sur ces 24, **2** seulement prennent une cellule (0,30 S ou plus) ; les autres prennent moins, et la phrase
est juste au sens de la décision. Le rapport écrit « 4 faux » en y ajoutant « Trop loin » (164 b). À ce compte-là, deux centaines passent dix (16 et 12) et la moyenne est de 8,4 : le « 4 » du rapport est exact,
mais c'est un bon tirage. Voir § 6.

## 3. Essais, suite complète, sondes et page

- **CI** au commit f776d685, journal relu par `gh api` (course 51779074648, tâche 160073999272) : 3 562 essais, 3 556 verts, 6 rouges (764, 765, 967, 969, 970, 3279), **la
  dette nommée seule**, 0 sauté, aucun intermittent ; J2-43 b est vert.
- **`npm run verifier`** : code 0, 260 fichiers. Les 57 outils `mutations-*.mjs --verifier` : code 0. `verif-j3 --taches` : 63 violations, 23 excusées, comme dit ; `--registre` : vert.
- **Essais avant le code.** 64 commits hors fusion : aucun ne touche `src/` et `tests/` à la fois, aucun ne touche `src/logique/` ni un lieu. Les 72 commits portent les deux lignes de fin.
  À leur commit, rejoués : 059cdc0c 12 échecs sur 19 (et 2, 1, 2 dans les fichiers refondus) ; e6b3dff7 12 sur 12 et 1 ; faabdcfa 1 ; b6926966 7 sur 9 ; fc2ddeef 6 sur 7 ; 1c32cd84 7 sur 7 ;
  bfd215d9 3 ; ca58e82c 4 ; d39ff982 1 ; 2874c15e 1 ; b25e2eb8 1 ; 72b28744 1 ; 134161f3 1 ; f62eca46 1. Tous verts à la tête.
- **Diff lu ligne à ligne.** Aucun essai sauté, affaibli ni retiré ; chaque essai refondu cite sa forme d'avant ; les 16 commits inscrits au titre de 166 (h) sont tous des fusions.
  8bf00a72 et a2a55f14 refondent des essais après leur code (l'espace insécable, « Appel ») : le rapport le dit au § 6.
- **Relevés versés**, recomptés : tous conformes aux nombres du rapport.
- **Au hasard, la bulle contre l'ordre** (trames fabriquées, souris, doigt et croix, trois tailles, 0 à 2 Appels libres) : sur 12 000 [D'abord] et [Tenir], **0 écart** entre ce que la bulle dit et ce que
  l'ordre fait. Un refus se dit une fois, dans la bulle (2 336) ou sur la ligne du haut (4 307), jamais deux, jamais zéro.
- **Au hasard, les questions** : 6 259 posées sur 3 000 suites, 2 838 remplacées par un ordre neuf, **0 perdue sans un mot** ; la Lame rangée est toujours dite.
- **Au hasard, les mots de la carte** (deux vraies parties, 504 vues, trois tailles, 1 117 mots) : **0 mot sur un autre**.
- **Regardées** : huit captures versées et huit des miennes, avec la réponse sous le doigt, la question et sa cible, la Morsure qui tient, le cœur à merci aux trois tailles. Rien que le § 5 du rapport ne dise déjà.

## 4. Mutations

Celles de l'auteur : **86 sur 86 prises** (`mutations-s2c2.mjs`, rejouées une à une).

Les miennes, 14, contre les cinq fichiers de la tâche (65 essais) : 10 prises, 4 survivent. Les survivantes, rejouées contre un cercle plus large (19 fichiers du contrôle, 281 essais, pour E1 et E6 ; 12 du
fantôme, 134 essais, pour E2 et E4) : toujours 0 échec.

| Mutation | Sort |
|---|---|
| Signes : l'aperçu dit « Elle tient ici » quand elle prend (S1) ; la plaque du portrait remonte dans l'alerte (S2) ; les Appels partis s'ajoutent aux libres (S3) | prises |
| Ordres : la question neuve oublie l'ancienne avant de la dire (O1) ; l'aperçu sert Entrée avant l'ordre armé (O2) ; un mot de combat se pose d'abord en grand (O3) ; « cause dite » s'écrit avant le message (O4) | prises |
| Oublis : le mot suivant garde « cause dite » (E3) ; le doigt levé reste posé (E5) ; le choix des raccourcis ne se relit pas (E7) | prises |
| **Oublis : E1, E2, E6** | **survivent, avec un effet visible : m1** |
| Oubli : un aperçu annulé finit son calcul (E4) | survit, sans effet pour le joueur : du calcul en trop |

## 5. Défaut

**m1, mineur : trois gardes neuves sans essai.** Le code est juste ; ce que la mutation donnerait, vu sur le banc :

| Mutation | Le code muté | Effet |
|---|---|---|
| E6 | `src/interface/controle.js`, `refuserIci` : `causeDite = false;` ôté | un refus donné après une cause dite reste caché : [Tenir] sur une feuille est refusé et l'écran ne dit rien. C'est la règle de 164 (h) même |
| E2 | `src/jeu/fantome.js`, au lancement : `F.prise = -1;` ôté | la prise d'une Morsure passe à l'aperçu suivant : « Elle tient ici » s'écrit d'avance pour une Morsure qui prendra 0,4 S, ou le champ 45 le dit d'un Appel |
| E1 | `src/interface/controle.js`, `gestes.annuler` : `contacts.clear();` ôté | un doigt posé quand la fenêtre perd la main, puis la souris : la bulle garde l'aimant du doigt et dit l'inverse du clic à 2 points sur 33 autour d'Azur (166 d) |

```js
import { banc, EPINGLE } from './tests/aides/ordres-s2c1.mjs';   // à la racine : node --input-type=module -e "…"
const b = banc(); b.ordre('dabord'); b.clic([78, 70]); b.ordre('dabord'); b.clic(EPINGLE); b.ctl.bouton('tenir'); console.log(b.etat().refus, b.etat().causeDite);
// f776d685 : { commande: 2, raison: 34, tic: 301 } false ; sous E6 : le même refus, et true, la ligne est cachée
```

Attendu : un essai pour chacune, E6 d'abord.

## 6. Au directeur

Les onze points du rapport sont tranchés par la décision 173. Un point neuf, mesuré au § 2 :

**« Trop loin pour mordre » est dit de Morsures qui mordront, et l'aperçu le sait.** Le cas : aucun Appel libre ; le temps qu'une épingle se lève, le corps recule d'une cellule. L'écran dit « Trop loin »
et propose [Appel jusqu'ici] d'abord. La phrase est vraie à cet instant (164 b), le conseil ne l'est pas toujours : sur 500 Morsures, 44 fois « Trop loin », dont **18 mordent en 15 s**. L'aperçu de cette tâche les sépare :
quand il annonce 0,30 S ou plus, 17 sur 19 mordent ; en dessous, 1 sur 25. Proposition : quand il annonce une cellule ou plus, [Mordre quand même] passe devant, ou la phrase devient « Ton corps y arrive : elle prendra dans 15 s ».
Rien ne presse ; à joindre à S1-2c3, qui touche cette bande (173, point 5).

## 7. Ce que je n'ai pas rejoué

La suite complète, lue dans la CI. Le tirage du rapport à 823 × 707 et à 390 × 844 pour 163-1, 164-1 et 165-1, remplacé par un autre tirage de 100 points. Les courses citées pour les commits d'avant la tête : elles existent,
je ne les ai pas recomptées. Les 56 autres outils de mutations : leurs motifs seulement. Rendu logiciel, aucun lecteur d'écran, aucun joueur neuf.
