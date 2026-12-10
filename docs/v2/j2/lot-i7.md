# Lot I7 du jalon 2 : l'automate à l'écran, ses gestes et le robot

Rapport du lot I7 (cahier du jalon 2, décision 90 a à f, § 0.25), branche j2, base 1994c00. Toutes les durées de ce
rapport sont prises au conteneur partagé (4 cœurs, `nice -n 19`, d'autres travaux en cours) : elles sont **sous charge**
et n'ont pas valeur de verdict. Les images du conteneur (Chromium sans tête, rendu logiciel) sont fidèles ; leurs temps
ne valent rien.

## Fait

| Tâche (décision 90) | État | Commits (essai, puis code) |
|---|---|---|
| (a) Appel sur une cellule de son corps qui porte un gisement | **faite** | 3eaa243, d7c3ae0 |
| (b) jeu du doigt de 4 px Lame armée | **faite** | 3eaa243, d7c3ae0 |
| (f) objectif abrégé de La lampe « Flocon d'en face tenu après la lampe » | **faite** | 6f09329, ed5e274 |
| (d) politiques du J2 de l'automate à l'écran, lues sur observer() seul ; J2-36 ; table J2-52 | **faite** : J2-36 tenu aux trois lieux | 1dac5f2, 253eb99 ; 822477b, 301363a |
| (c) le robot joue l'automate à l'écran ; la Morsure vise une cellule d'Azur à 2 cellules au moins de son bord | **faite** | 253b7e0, 8bb3b61 ; af02a24, e193087 ; 68be62e, bdc1954 ; f552e05, d87ccf9 ; 7d456b3, 92caf15 ; c518b4e, 32e9663 ; 14547e8, c103a73 |
| (e) J2-60 à l'arène (graineDuLieu(1, rang)) et au conteneur sur trois profils | **joué** : arène tenue ; conteneur tenu sauf « chaque geste inscrit sa commande » | voir J2-60 |

## Fichiers

- `src/interface/controle.js` : `appelSurCorps` dans `toucherRien` (J2) ; un toucher sur une cellule de son corps qui porte
  un gisement donne l'Appel « gisement » quand aucune puce n'est à portée de l'aimant (90 a).
- `src/interface/gestes.js` : `JEU_LAME = 4`, option `jeuLame` ; Lame armée, le jeu du doigt est min(4, jeu du doigt) (90 b).
- `src/interface/textes/acte1.js` : objectif abrégé de La lampe (90 f).
- `src/interface/observer.js` : en J2, une clé `carte` {W, H, proprio, territoire, coeurs} ; les structures lues sont celles
  qui portent une puce au J2 (`STRUCTURES_PUCE_J2`).
- `src/interface/selection.js` : `STRUCTURES_PUCE_J2 = [0, 1, 6, 7, 9, 2, 3, 4, 8, 10, 11]` ; `src/interface/hud.js` la reprend.
- `src/interface/automates/vue-observee.js` (neuf) : rebâtit, à partir de la seule sortie d'observer(), une vue à la forme de
  celle des Scriptés.
- `src/interface/automates/politiques-ecran.js` (neuf) : joue politiqueDetour, politiqueContact et politiqueLampe sur cette vue.
- `src/interface/automates/ecran.js` : option `lieu` ; gestes du J2 (`jouerJ2`) : loupe (second toucher sur l'image de la
  cible dans la loupe), puces parcourues pour ouvrir la feuille voulue, Appel refait jusqu'à 3 fois (toucher si la cible est
  sur le corps, puis glissers), coupe à la Lame partant du bout qui appartient à la cible (l'autre bout à l'essai suivant),
  Morsure par la feuille de la rivale puis [Morsure] (glisser en repli), `export function auCoeurDe(C, org, x, y)` (rayon 2,
  puis 1, sinon le point) ; le bilan compte les commandes décidées, jouées et manquées.
- `src/jeu/principal.js` : `window.__v2.jusquaDecision(borne = 600)` ; `&automate=ecran` passe `lieu: LIEUX_ACTE_I[rangJ2]` ;
  drapeau `controleAJour` : jusquaDecision passe d'abord au contrôle la trame qu'il n'a pas lue (celle du tic 0).
- `tools/banc/robot-ecran.mjs` (neuf) : `creerRobotEcran().decider(o, lieu, essai)` sur la sortie d'observer() relue en JSON,
  une décision par instant ; `oublierPioche()`.
- `tools/banc/jalon2.mjs` : le robot lit observer() et avance par jusquaDecision (plus de conseil des Scriptés) ;
  ouvrirFeuille (loupe et boutons `data-puce`, 3 essais) pour rappeler, pousser, rendre ; `inscrit(type, avant)` ; Appel par
  glisser si le toucher sur le corps n'inscrit rien ; une vue bougée revient ; Morsure et Traiter par la feuille de la rivale
  touchée au cœur d'Azur (`auCoeurDe`) ; [Confirmer] n'attend plus un fantôme absent (3 lectures « aucun », 450 ms).
- `tools/arene-ecran.mjs` : `partieEcranJ2`, `PROFILS_J2`, `agreger36`, `campagneEcran` ; `--critere 36`, `--critere 60`,
  `--agreger36`.
- Essais : `tests/controle-j2.test.mjs` (2 essais neufs), `tests/hud-j2.test.mjs` (repris), `tests/observer-j2.test.mjs`
  (repris), `tests/automate-ecran-lieux-j2.test.mjs` (neuf), `tests/robot-ecran-j2.test.mjs` (neuf).

Essais repris, avec leur forme d'avant citée dans le fichier :
- `tests/hud-j2.test.mjs` : l'objectif abrégé attendu passe de « Flocon d'en face tenu » à « Flocon d'en face tenu après la
  lampe » (décision 90 f).
- `tests/observer-j2.test.mjs` : la liste des clés d'observer() en J2 gagne `carte`.

## Essais vus en échec

Chaque essai a été commité seul et vu en échec avant le code (sortie gardée au bloc-notes du lot).

| Essai | Échec vu | Commande |
|---|---|---|
| 90 (a) : toucher sur une cellule du corps qui porte un gisement donne l'Appel « gisement » | not ok (aucun Appel) | `node --test tests/controle-j2.test.mjs` |
| 90 (b) : Lame armée, jeu de 4 px | not ok (aucune coupe courte) | idem |
| 90 (f) : objectif abrégé de La lampe | not ok (« Flocon d'en face tenu ») | `node --test tests/hud-j2.test.mjs` |
| 90 (d) : observer J2 avec carte, politique d'ombre égale au Scripté, partieEcranJ2 gagne la graine 1 de chaque lieu | not ok (vue-observee.js manque, observer() sans carte) | `node --test tests/automate-ecran-lieux-j2.test.mjs tests/observer-j2.test.mjs` |
| 90 (d) : gestes, Premier contact graines 3 et 7, aucun manque | not ok (graine 3 : couper 18 décidées, 12 jouées) | `nice -n 19 node --test tests/automate-ecran-lieux-j2.test.mjs` |
| 90 (c) : robot sur observer() relu en JSON, auCoeurDe, jusquaDecision, plus de conseil | not ok (robot-ecran.mjs manque) | `node --test tests/robot-ecran-j2.test.mjs` |
| 90 (c) : ouvrir la feuille voulue par la loupe et les puces, vue posée au tic 0 | not ok (aucune ouvrirFeuille) | idem |
| 90 (c) : Appel au glisser si le toucher n'inscrit rien, vue bougée qui revient | not ok | idem |
| 90 (c) : trame du tic 0 passée au contrôle avant la première décision | not ok (jusquaDecision ne la passe pas) | idem |
| 90 (c) : Morsure par la feuille de la rivale | not ok (Morsure au glisser seulement) | idem |
| 90 (c) : pas d'attente de 30 s d'un fantôme absent | not ok | idem |
| 90 (c) : Traiter par la feuille de la rivale | not ok (Traiter non produit au portrait, tic 2 759) | idem |

## Mesures avec commandes

Toutes sous charge.

**Ombre (décisions de l'automate à l'écran contre le Scripté, même partie, graines 1 à 10).**
- Le Scripté gagne les 30 parties.
- Décisions égales à chaque tic de décision, sauf le « rendre » d'une Veine en déclin au Détour : 6 tics sur 416 (graines 3,
  4, 5 deux fois, 7, 9).
- Premier contact : 111/111 égales ; La lampe : 101/101.
- Commande : un script du bloc-notes (`ombre.mjs`) qui joue `jouerScripte` et compare, à chaque tic de décision, la sortie
  de la politique du Scripté sur sa vue et celle de `politiques-ecran.js` sur `observer()`.

**J2-36 (paysage, graines 1 à 100, règle D13 au seuil 0,5).**
- Commande :
  `nice -n 19 node tools/arene-ecran.mjs --critere 36 --lieu <lieu> --graines 1-100 --profil paysage --sortie j36-<lieu>-paysage.jsonl`,
  puis `node tools/arene-ecran.mjs --agreger36 j36-*-paysage.jsonl`.

| Lieu | Victoires / 100 | Wilson 95 % | D13 | Garde-fou (graines 1-10) | Défaites | Manques (décidées / jouées) | Refus | Durée |
|---|---|---|---|---|---|---|---|---|
| Le détour | 86 | [0,779 ; 0,915] | passe | 9/10 (graine 3 perdue) | 14 objectifManque | 3 : appeler 4 594 / 4 592, remplacer 29 / 28 ; pousser 179/179, regler 11/11 | 0 notion, 4 autres | 278,8 s |
| Premier contact | 82 | [0,733 ; 0,883] | passe | 9/10 (graine 4) | 17 finDatee, 1 plusDeCellule (graine 32) | 156 : couper 438 / 303, appeler 710 / 689 ; traiter 57/57, rappeler 77/77, mordre 129/129 | 143 autres (couper « horsTerritoire ») | 358,7 s |
| La lampe | 80 | [0,711 ; 0,867] | passe | 9/10 (graine 8) | 16 plusDeCoeur, 4 finDatee (graines 8, 16, 34, 89 ; corrigé après contre-épreuve, l'ancienne ligne disait 15 et 5) | 3 : appeler 1 037 / 1 034 ; regler 100/100, pioche 80/80, rappeler 6/6, pousser 4/4 | — | 183,3 s |

- Le Scripté lui-même, sur Premier contact graines 1 à 10, a 11 refus (9 « aucun jeton », 2 « hors territoire »).
- Les 143 refus « horsTerritoire » de l'automate à l'écran viennent des coupes de brèche jouées depuis l'autre bout (voir
  « Au directeur », point 2). Exemples : 7 sur la graine 3, 8 sur la graine 10.
- Repères des Scriptés dans les rapports précédents : Le détour 38/40 (décision 87), La lampe 93/100 (décision 89, complet),
  Premier contact 10/10 (décision 86).

**Coupes de Premier contact, graines 1 à 20 (script `coupes.mjs` du bloc-notes, sur `partieEcranJ2`).**
- Trancher (coupe de pont) : 0 fois ; Lame : 131 fois.
- couper : 74 décidées, 60 jouées.

**J2-60 à l'arène.**
- Commande : `nice -n 19 node tools/arene-ecran.mjs --critere 60 --campagnes 1-1`.
- Résultat :
  - graineDuLieu(1, rang) : Éveil 1406902068, Le détour 3332643033, Premier contact 3346787159, La lampe 1294738396 ;
  - les quatre lieux sont gagnés au premier essai ;
  - fins : Éveil tic 1 730, Le détour 6 290, Premier contact 3 060 (3 manques), La lampe 4 830 ; pioche prise (carte 0) ;
  - 12,6 s.

**Tests du dépôt.**
- `nice -n 19 npm test` : 1 391 essais, 1 385 passent, 6 échouent (512,9 s). Ce sont exactement les six dettes nommées :
  - coupe de tronc contournée ;
  - vraie boucle ;
  - exploration clairsemée ;
  - les deux famines du tiers lointain ;
  - « trésor : à deux nutriments … base de non-régression prise à 05807ab ».
- `npm run verifier` : OK (« 178 fichiers, syntaxe correcte »).

## Table J2-52

Pour chaque étape du Scripté, l'automate à l'écran la joue-t-il par un geste de l'écran, d'après observer() seul ? Comptes
pris sur J2-36 (graines 1 à 100, paysage) : décidées / jouées.

| Lieu | Étape du Scripté | Jouée à l'écran | Preuve |
|---|---|---|---|
| Le détour | 1, 2, 2bis, 2ter, 5 (Appels) | oui | appeler 4 594 / 4 592 |
| Le détour | 3 (Poussée) | oui | pousser 179 / 179 |
| Le détour | 4 (régler) | oui | regler 11 / 11 |
| Le détour | remplacer | oui | 29 / 28 |
| Le détour | 6 (rendre la Veine en déclin) | **non** | Le type 12 n'a pas de puce et n'est pas sélectionnable, donc observer() ne le montre pas. Voir l'ombre : 6 tics de décision sur 416. |
| Premier contact | 1, 2, 2bis, 5 (Appels) | oui | appeler 710 / 689 |
| Premier contact | 2ter (rappeler, mordre) | oui | rappeler 77 / 77, mordre 129 / 129 |
| Premier contact | 6 (Morsure) | oui | mordre (idem) |
| Premier contact | 7 (Traiter) | oui | traiter 57 / 57 |
| Premier contact | 4 (coupe de brèche à la Lame) | **en partie** | couper 438 / 303 ; le tracé doit croiser une veine (voir « Au directeur », point 2) |
| Premier contact | 4 (coupe de pont par Trancher) | non vue | 0 occurrence sur les graines 1 à 20 |
| La lampe | 1, 1bis, 2 (Appels) | oui | appeler 1 037 / 1 034 |
| La lampe | 3 (rappeler) | oui | 6 / 6 |
| La lampe | 4 (régler, Appel) | oui | regler 100 / 100 |
| La lampe | 5 (Poussée) | oui | pousser 4 / 4 |
| La lampe | parade (décision 89 b) | oui | par regler et appeler, comptés ci-dessus |
| La lampe | 6 (pioche) | oui | pioche 80 / 80 |
| La lampe | curiosité (régler avec une option ≠ 1) | non exercée | l'option n'est pas tirée dans J2-36 |

## J2-60 au conteneur

- Une campagne de l'acte I, graine 1, jouée par `tools/banc/jalon2.mjs` au conteneur :
  - vitesse 0 ;
  - le temps passe par `window.__v2.jusquaDecision` ;
  - les décisions viennent du robot de l'automate à l'écran (`robot-ecran.mjs`) sur observer() ;
  - les gestes sont de vrais événements CDP.
- Densités de lot-c2.md.
- Chaque ligne vient du rapport JSON du robot et de sa trace `&verbeux`.

| Profil (robot) | Commande (au conteneur) | Lieux (essais, issue) | Pioche | Console | Gestes joués / inscrits | Durée murale |
|---|---|---|---|---|---|---|
| tactile paysage 823 × 707 (robot final, rejoué à a3c61c2 après contre-épreuve) | `nice -n 19 node tools/conteneur.mjs tools/banc/jalon2.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&graine=1&vitesse=0&robot=1&doigt&forme=paysage&dpr=0.5&captures=0&verbeux"` | Éveil 1, Le détour 1, Premier contact 2, La lampe 1 : tous gagnés | carte 0 prise (tic 4 760) | aucune erreur | 107 / 105. Manqués : 1 coupe de brèche non produite (Premier contact, tic 2 759) ; 1 Appel à l'Éveil (tic 419, geste produit, rien d'inscrit) | 434 s |
| tactile portrait 369 × 905 (robot final, rejoué à a3c61c2 après contre-épreuve) | idem, `--largeur 369 --hauteur 905`, `&forme=portrait`, sans `&dpr` | Éveil 1, Le détour 1, Premier contact 1, La lampe 1 : tous gagnés | carte 0 prise (tic 4 690) | aucune erreur | 106 / 87. Manqués : Appels (6 Éveil, 12 Le détour), 1 coupe de brèche non produite (Premier contact, tic 3 839) | 542 s |
| souris 1 280 × 720 (robot de c103a73, final) | `--largeur 1280 --hauteur 720 --requete "mute&banc&campagne=1&graine=1&vitesse=0&robot=1&forme=souris&profil=1&dpr=0.5&captures=0&verbeux"` | Éveil 1, Le détour 1, Premier contact 1, La lampe 1 : tous gagnés | carte 0 prise (tic 6 430) | aucune erreur | 69 / 66. Les 3 manqués sont des coupes de brèche (tics 2 759, 2 819, 2 879) | 368 s |

**Souris.**
- Le bouton du milieu et la flèche droite bougent la vue. Centres successifs : (52,5 ; 52,5), (59,98 ; 56,24), (84,29 ; 56,24).
- Le glisser au bouton droit en travers du corps à Premier contact (cellule 49,57) :
  - ouvre le fantôme de la coupe (prêt en 7 images) ;
  - [Confirmer] inscrit `couper` ;
  - la vue reste immobile.

**Seuils de J2-60.**
- Chaque lieu gagné en 3 essais au plus : **tenu** sur les trois profils. Premier contact a pris 2 essais au paysage (robot
  final ; 3 avec le robot de 32e9663).
- Pioche ouverte et carte prise : **tenu**.
- Aucune erreur de console : **tenu**.
- Souris : **tenu**.
- **Chaque geste inscrit sa commande : manqué** (robot final : paysage 2, portrait 19, souris 3 ; avec les robots d'avant,
  paysage 36 et portrait 23).
- J2-60 n'est donc **pas tenu**.
- Comparaison avec lot-c2.md : paysage 112 / 99, portrait 131 / 50, souris 98 / 94.

**Lecture des manques dans la trace `&verbeux`.**
- **Coupes de brèche** (la plupart des manques au paysage et à la souris) :
  - le Scripté coupe le segment (80,55)–(80,58), qui traverse les cellules vides de la brèche ; Azur est à x ≥ 81 ;
  - le tracé ne croise aucune veine vivante, donc le contrôle n'ouvre pas de fantôme (`coupeTracee` exige `premiereVivante`) ;
  - la logique, elle, coupe dans `rayonCoupe` du segment ;
  - robot final : 1 coupe non produite au paysage (tic 2 759), 1 au portrait (tic 3 839), 3 à la souris ; avec le robot de
    32e9663, le paysage en avait 32, et ses deux premiers essais de Premier contact avaient été perdus pendant que ces
    coupes n'étaient pas produites (tics 4 499 à 4 739 au premier essai).
- **Appels du portrait** (robot final : 6 à l'Éveil, 12 au Détour) : à cette échelle, le point visé reste collé au corps ou
  sous le jeu du doigt. Au Détour, 10 des 12 visent le gisement (37, 32) que le corps couvre : le toucher sur le corps
  (décision 90 a) n'inscrit rien (une fois, il ouvre une feuille), puis les glissers de repli non plus. L'Éveil est joué
  par la politique du J1 (`deciderEcran`), que ce lot n'a pas touchée.
- **Traiter** (1 au paysage, 1 au portrait) : avant c103a73, le robot ne passait pas par la feuille de la rivale. Le passage
  à la souris, fait avec c103a73, n'en a plus.
- **La lampe au portrait** : **gagnée au premier essai**. La perte vue au lot C2 ne se reproduit pas, et la cause n'a donc
  pas pu être lue.

## Écarts

- observer() en J2 gagne la clé `carte` et les structures à puce du J2. C'est nécessaire pour que les politiques du J2 lisent
  territoire, propriétaires et cœurs sans la vue des Scriptés.
- La vue observée met `AN_T_ANNONCE` au tic d'effet annoncé (`tEffet`), seule donnée qu'observer() en donne.
- L'automate refait ses gestes :
  - l'Appel jusqu'à 3 fois ;
  - l'ouverture des feuilles jusqu'à 3 fois ;
  - la Morsure passe d'abord par la feuille de la rivale.
  Le cahier ne le prévoit pas : c'est le geste d'un joueur qui reprend un geste manqué.
- `&robot=1` calcule encore le conseil du Scripté, qui n'est plus lu.
- Le rapport d'origine avait joué les trois profils avec trois états du robot (92caf15, 32e9663, c103a73). Après la
  contre-épreuve, le paysage et le portrait ont été rejoués avec le robot final : les lignes ci-dessus sont celles-là.

## Au directeur

1. **Veine en déclin (type 12) au Détour** : elle n'a ni puce ni feuille, donc l'étape 6 du Scripté (« rendre ») ne se joue
   pas à l'écran (6 tics de décision sur 416). Deux voies :
   - donner au type 12 une puce et une feuille avec [Rétracter] ;
   - ou retirer l'étape 6 de ce qu'on attend de l'écran. J2-36 au Détour tient sans elle : 86/100.
   Je propose la première.
2. **Coupe de brèche à Premier contact** : la logique coupe dans `P.rayonCoupe` du segment, alors que l'écran exige que le
   tracé croise une veine vivante. Le Scripté trace sa coupe dans les cellules vides de la brèche. Mesures :
   - J2-36 : 135 coupes sur 438 non jouées et 143 refus « horsTerritoire » ; les 436 coupes à la Lame des graines 1 à
     100 ont des murs (255) à leurs deux bouts ;
   - au conteneur, robot final : 1 manque au paysage (Premier contact gagné en 2 essais), 1 au portrait, 3 à la souris.
   Deux voies :
   - `coupeTracee` accepte une veine dans `P.rayonCoupe` du tracé, comme la logique ;
   - ou le Scripté trace sa coupe de brèche à travers des cellules d'Azur.
   Je propose la première, qui rend l'écran fidèle à la règle.
3. **Appels manqués au portrait** : avec le robot final, il reste 18 Appels sans commande au portrait (12 au Détour, dont
   10 sur le gisement (37, 32) que le corps couvre, touché selon la décision 90 a ; 6 à l'Éveil, joué par `deciderEcran`
   du J1) et 1 au paysage (Éveil). Il faut une décision sur un geste d'Appel à l'échelle du portrait (jeu du doigt,
   aimant), ou sur la politique de l'Éveil à l'écran.
4. **J2-60** : le seuil « chaque geste inscrit sa commande » n'est pas tenu (robot final : 2, 19 et 3 gestes sans
   commande). Les autres seuils le sont. Après les points 2 et 3, il faut rejouer les trois profils.

## Corrections après contre-épreuve

Contre-épreuve : docs/v2/j2/contre-i7.md (19cdf95), verdict « renvoyé ». Trois défauts, tous trois reproduits et
corrigés. Mesures sous charge (4 cœurs partagés, `nice -n 19`, deux calculs lourds au plus à la fois).

**1. Majeur : la mutation d'ordre de la coupe à la Lame survivait.**
- Reproduction : l'essai « … tranchent depuis le bout de la rivale (Premier contact, graines 3 et 7) » ne retient que
  l'issue. Les trois tracés d'une coupe alternent les deux bouts, donc un premier tracé parti du mauvais bout est rattrapé
  au suivant.
- Lecture : sur les graines 1 à 100 de J2-36, les 436 coupes à la Lame ont un mur (255) à leurs deux bouts, le segment
  (80, 55)–(80, 58) du Scripté. La branche « bout de la cible » ne joue donc jamais : le premier tracé part de (x0, y0),
  l'ordre du segment du Scripté. Graines 1 à 20 (script `mesure.mjs` du bloc-notes, sur `partieEcranJ2`) : 74 coupes,
  60 jouées, 131 tracés ; 47 tracés réussis sur 96 partis de (x0, y0), 13 sur 35 partis de (x1, y1). D'où les 14 manques
  contre 21 sous la mutation.
- Essai d'abord (0bb2bad, l'ancien essai reste tel quel) : « I7 (90 d) : chaque coupe à la Lame trace d'abord depuis le
  bout de la cible, sinon depuis (x0, y0) (Premier contact, graines 3 et 7) ». Pour chaque coupe à la Lame du bilan, il
  vérifie le bout de départ du premier tracé, 1 à 3 tracés, et la coupe jouée. Vu en échec avant le code : « graine 3 :
  aucune coupe à la Lame au bilan ».
- Code (a3c61c2) : `bilan().coupes` de l'automate garde, par coupe à la Lame, `{ tic, cible, segment, bouts, premier,
  traces, jouee }`, et `partieEcranJ2` le rend. Le commentaire de `couper` dit maintenant ce que le code fait. Aucun geste
  ni tirage du bruit ne change : graines 1 à 20, 18 victoires, 14 manques, 74 coupes, 60 jouées, 131 tracés, comme avant.
- Mutation rejouée (`inverse !== (k % 2 === 1)` devenu `inverse === …`, puis défaite) :
  `nice -n 19 node --test tests/automate-ecran-lieux-j2.test.mjs` donne 5 essais réussis et 1 en échec, le neuf :
  « graine 3, tic 1739 : … "bouts":[255,255],"premier":{"x":80,"y":58},"traces":3 ».
- Limite : la branche « bout de la cible » (un seul bout à la cible sur la carte) n'est exercée par aucune partie du J2.
  L'essai la décrit, mais aucune coupe ne la parcourt.
- J2-36 à Premier contact, rejoué à a3c61c2 :
  `nice -n 19 node tools/arene-ecran.mjs --critere 36 --lieu contact --graines 1-100 --profil paysage --sortie …` donne
  82/100, Wilson [0,733 ; 0,883], D13 passe, garde-fou 9/10, 17 finDatee et 1 plusDeCellule, 156 manques, couper 438
  décidées et 303 jouées. C'est inchangé. 373 s.

**2. Mineur : les relevés du conteneur au paysage et au portrait venaient de robots d'avant.**
- Rejoués à a3c61c2. Le robot y est celui de c103a73 : `git diff --stat c103a73 HEAD -- tools/ src/` ne touche que
  `ecran.js` (le bilan) et `arene-ecran.mjs`. Commandes de la table J2-60, deux passages en parallèle.
- Paysage : tout est gagné, Premier contact en 2 essais, pioche au tic 4 760, aucune erreur, gestes 107 / 105. Les deux
  manques sont 1 Appel à l'Éveil (tic 419) et 1 coupe non produite (tic 2 759). 434 s. C'est ce que trouve la
  contre-épreuve.
- Portrait : tout est gagné au 1er essai, pioche au tic 4 690, aucune erreur, gestes 106 / 87. Les manques sont 6 Appels à
  l'Éveil, 12 au Détour et 1 coupe non produite (tic 3 839). 542 s.
  - La contre-épreuve trouvait 106 / 86, avec 7 Appels manqués à l'Éveil.
  - L'écart d'un Appel vient du temps réel du conteneur, que le robot attend entre deux lectures. Ces temps sont sans
    valeur (décision 90 e).
- La table J2-60, sa lecture des manques, les écarts et les points 2, 3 et 4 « Au directeur » portent maintenant ces
  chiffres.

**3. Mineur : les causes des défaites de La lampe étaient mal recopiées.**
- `.jsonl` du lot et `.jsonl` de la contre-épreuve, relus chacun par
  `node tools/arene-ecran.mjs --agreger36 …/j36-lampe-paysage.jsonl` et par décompte des causes. Résultat : 16 plusDeCoeur
  et 4 finDatee (graines 8, 16, 34, 89), dans les deux fichiers.
- La table J2-36 est corrigée.

**Vérifications.**
- `nice -n 19 npm test` : 1 392 essais (+1, le neuf), 1 386 réussis, 6 en échec, 509 s. Les échecs sont exactement la
  dette nommée :
  - n° 296 et 297, coupe de tronc contournée et vraie boucle ;
  - n° 380, exploration clairsemée ;
  - n° 382 et 383, les deux famines du tiers lointain ;
  - n° 1334, « trésor : à deux nutriments … base de non-régression prise à 05807ab ».
  L'intermittent R2 ne paraît pas.
- `npm run verifier` : « 178 fichiers, syntaxe correcte ».
