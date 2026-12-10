# Lot C2 du jalon 2 : page, sauvegarde et banc

Rapport du lot C2 (cahier du jalon 2, § 7.10), branche j2-page, base 55aad02 (tête de j2). Toutes les durées de ce
rapport sont prises au conteneur partagé (4 cœurs, `nice -n 19`, d'autres travaux en cours, charge 2,7 à 6,1) : elles sont
**sous charge** et n'ont pas valeur de verdict. Les images du conteneur (Chromium sans tête, rendu logiciel SwiftShader,
tools/conteneur.mjs) sont fidèles ; leurs temps ne valent rien.

## Fait

| Tâche | État | Commits |
|---|---|---|
| 1. Sauvegarde (J2-46) | **faite** : essais d'abord, vus en échec, puis le code | f8e5d17 (essais), 302a163 (code) |
| 2. Page et campagne jouée (J2-37, page) | **faite** : essais d'abord, vus en échec, puis le code | c08c5d5, 9cf5c50 (essais), 7f226f9 (code) |
| 3. Robots (J2-60) | **outil écrit et joué au conteneur** ; J2-60 **non tenu** (voir plus bas) | bc07b70, 6c2669c |
| 4. Passages finaux (J2-62, J2-62b, J2-63, J2-45, J2-61 final, rejeu du J1) | **non faite** : banc du PC injoignable (décision 67), workflow « moteurs » lancé seulement depuis main | aucun |
| 5. Captures désignées | **prises en partie** : 11 sur 12, dont 2 à reprendre (voir la table des captures) | 6c2669c |

## Fichiers

- `src/jeu/sauvegarde.js` (neuf) : conteneur PLSM 2 du § 3.8 (`encoderPartie`, `decoderPartie`, en-tête, version,
  longueur, somme, bloc de campagne de 58 octets, tampon de `copierEtat` tel quel) ; relit la version 1 du J1.
- `src/jeu/enregistrement.js` : bloc de campagne (`campagne` lu à chaque sauvegarde), `suspendre(oui)` / `suspendu()` (aucune
  sauvegarde pendant une pause de fantôme ou de pioche : l'état d'avant l'acte est gardé), `charger({ lieux })` rend
  aussi la campagne.
- `src/jeu/page.js` (neuf) : l'adresse (`lireAdresse` : ?banc, &lieu, &campagne, &automate, &fantome, &graine), le
  budget par image (`budgetImage` : l'intervalle moins le rendu, au moins 8 ms), la séance de campagne (`creerSeance` :
  carte de titre, pause du fantôme et de la pioche sans tic, cartes de fin de lieu et d'acte, [Continuer], [Rejouer],
  [Rejouer l'acte] à la graine + 1 par la décision 77 g, fantôme de carte), les crochets du banc (`crochetsBanc` :
  fantome, pioche, campagne, observer) et le conseil des Scriptés (`creerConseil`).
- `src/jeu/mesure.js` : `ETAPES_NEUVES`, `mesurerEtapes` (part de chaque étape neuve du tic), `mesurerFantome` (temps
  du fantôme local ou complet à budget donné) ; ?mesure y ajoute une section Premier contact.
- `src/interface/ecran-j2.js` (neuf) : le rendu DOM et toile des modèles du lot I (menace, bouton Pouls et ses crans,
  Lame, feuille des décisions du J2, boîte du fantôme, pioche et fantôme de carte, cartes de titre, de fin de lieu et de
  fin d'acte), et la toile `couches-j2` (bits du fantôme, couches de la lentille Solidité). Hors de la liste de fichiers
  du § 7.10 : le lot I a livré les modèles sans leur rendu (voir « Au directeur »).
- `src/jeu/principal.js` : la page du J2 branchée sur la séance, l'écran du J2 et les crochets ; `window.__v2` gagne
  fantome, pioche, campagne, observer, conseil, jusquaConseil, corpsProche, structure, epingles.
- `tools/banc/jalon2.mjs` (neuf) : robot tactile et robot souris de J2-60, captures désignées.
- Essais : `tests/sauvegarde-j2.test.mjs` (6 essais), `tests/aides/allocations-sauvegarde-j2.mjs`,
  `tests/page-j2.test.mjs` (12 essais).
- `index.html` : inchangé ; il charge déjà `src/jeu/principal.js` (ligne 33), que la page du J2 prolonge.

## Essais vus en échec d'abord

- f8e5d17 : `nice -n 19 node --test tests/sauvegarde-j2.test.mjs` échoue à l'import : « The requested module
  '../src/jeu/sauvegarde.js' does not provide an export named 'ENTETE_CONTENEUR' » (tests 1, pass 0, fail 1).
- c08c5d5 : `nice -n 19 node --test tests/page-j2.test.mjs` échoue à l'import : « Cannot find module
  '/home/user/plasmode-j2c/src/jeu/page.js' » (tests 1, pass 0, fail 1).
- Après le code : `nice -n 19 node --test tests/sauvegarde-j2.test.mjs` : 6 essais, 6 réussis ;
  `nice -n 19 node --test tests/page-j2.test.mjs tests/frontiere.test.mjs` : 26 essais, 26 réussis (dernier passage, après
  les retouches de principal.js du banc).

## Passage final des essais

- `nice -n 19 npm test` (tête 6c2669c sauf l'essai I5 : le passage a démarré avant 45b6ffc ; sous charge, d'autres
  travaux en cours, charge 7 à 9) : **1 359 essais, 1 351 réussis, 8 en échec**. Les échecs : n° 288, 289 (coupe de tronc,
  vraie boucle), 364 (exploration clairsemée), 366, 367 (famine du tiers lointain), 1301 (trésor à deux nutriments, base
  prise à 05807ab), tous admis ; n° 1137 (R2 « aucun compilateur ne compile preparer »), rejoué seul :
  `nice -n 19 node --test --test-name-pattern="R2 : la passe n'alloue rien après la 300e" tests/structures-moteur.test.mjs`
  → 17 essais, 17 réussis ; n° 148 (I5), causé par mon mesure.js et réparé en 45b6ffc (écart 9), rejoué seul :
  `nice -n 19 node --test tests/carnet-acte1.test.mjs` → 9 essais, 9 réussis.
- Après 45b6ffc : `nice -n 19 node --test tests/page-j2.test.mjs tests/frontiere.test.mjs tests/sauvegarde-j2.test.mjs`
  → 32 essais, 32 réussis.
- `npm run verifier` : « vérification : 176 fichiers, syntaxe correcte », code de sortie 0.

## Critères portés

| Critère | Valeur | Commande | Verdict |
|---|---|---|---|
| J2-46 Sauvegarde et reprise | 6 essais sur 6 : conteneur PLSM 2 ; dans chaque lieu 10 tics tirés, copierEtat puis restaurerPartie, 600 tics rejoués, même empreinte ; sauvegarde du J1 relue (rang 0, rien de porté) ; copierEtat n'alloue rien, tailleEtat fixe (200 copies par lieu, processus à part) ; enregistrement avec bloc ; aucune sauvegarde pendant une pause | `nice -n 19 node --test tests/sauvegarde-j2.test.mjs` | **tenu** |
| J2-37 (page) | campagne de graine 1 jouée par la séance sur les journaux du Scripté : victoire → [Continuer] → lieu suivant, état porté égal à porteePartie de la partie finie, [Rejouer] à la victoire, pioche en pause sans aucun tic (ticsPendantPioche 0), carte « Fin de l'acte I », [Rejouer l'acte] à la graine 2 ; défaite au Détour (inerte) → [Rejouer] seul, essais 1, empreinte du tic 0 | `nice -n 19 node --test tests/page-j2.test.mjs` | **tenu** (sous Node ; la page au navigateur : voir J2-60) |
| Budget du fantôme par image (D8 amendée, décision 23) | essai 2 : max(8, intervalle − rendu) ; essais 6 et 7 : budget passé au fantôme (25 puis 8 ms) et au fantôme de carte (40 puis 8 ms), tic inchangé pendant la pause | idem | **tenu** sous Node |
| ?mesure : étapes neuves et fantôme local | Premier contact, graine 1, après 60 tics, 600 tics mesurés : tic moyen 0,449 ms ; parts lieu 0,13 %, contacts 0,81 %, territoires 3,49 %, rivales 27,55 %, finDePouls 0,26 %, observateur 0,20 % ; fantôme local (appel étendu en 40,40, budget 8 ms) prêt en 90,0 / 46,8 / 23,6 ms (7, 6, 3 images), complet 18,1 ms (2 images) — **sous charge** | `nice -n 19 node <scratchpad>/mesure-c2.mjs` (mesurerEtapes, mesurerFantome) | mesure publiée, sans seuil |
| J2-60 Robot tactile et robot souris | paysage 823 × 707, portrait 369 × 905, souris 1 280 × 720 : campagne finie sur les trois, chaque lieu en 2 essais au plus, pioche ouverte et carte prise, aucune erreur de console, souris sans conflit ; gestes inscrits au journal 99/112 et 68/83 (paysage, deux passages), 50/131 (portrait), 94/98 (souris) | `nice -n 19 node tools/conteneur.mjs tools/banc/jalon2.mjs …` (lignes de la section J2-60) | **non tenu** |
| J2-62, J2-62b, J2-63 | non mesurés (banc du PC et substitut injoignables, décision 67) | — | **restent** |
| J2-45 (moteurs) | non joué : le workflow « moteurs » ne se déclenche que depuis main | — | **reste** |
| J2-61 (final) | non joué : se juge sur la page du jeu au banc du PC | — | **reste** |

## J2-60 au conteneur

Quatre campagnes de l'acte I (deux au paysage), graine 1, jouées par `tools/banc/jalon2.mjs` au conteneur (vitesse 0 : le temps passe par
`window.__v2.jusquaConseil`, les gestes par de vrais événements CDP). Chaque ligne vient du rapport JSON du robot.

| Profil | Commande (au conteneur) | Lieux (essais, issue) | Pioche | Console | Gestes joués / inscrits au journal | Durée murale |
|---|---|---|---|---|---|---|
| tactile paysage 823 × 707 | `nice -n 19 node tools/conteneur.mjs tools/banc/jalon2.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&graine=1&vitesse=0&robot=1&doigt&forme=paysage&dpr=0.5"` | Éveil 1 gagné, Le détour 2 gagné, Premier contact 1 gagné, La lampe 1 gagnée ; carte « Fin de l'acte I » | ouverte, carte 0 prise (tic 5 910) | aucune erreur | 112 / 99 (13 manqués : 10 Appels, 3 Morsures devenues des Appels) | 660 s |
| tactile paysage, second passage (paysage-2, robot de 6c2669c) | idem | Éveil 1, Le détour 1, Premier contact 1, La lampe 3, tous gagnés ; fin de l'acte | ouverte, carte prise (tic 6 180) | aucune erreur | 83 / 68 (15 manqués : 13 Appels, 1 Morsure devenue un Appel, 1 Poussée non produite) | 666 s |
| tactile portrait 369 × 905 | idem, `--largeur 369 --hauteur 905`, `&forme=portrait`, sans `&dpr` | Éveil 1, Le détour 1, Premier contact 2, La lampe 1, tous gagnés ; fin de l'acte | ouverte, carte prise (tic 5 450) | aucune erreur | 131 / 50 (81 manqués : 37 Appels, 42 coupes, 1 Poussée et 1 Traiter non produits) | 2 583 s |
| souris 1 280 × 720 | `--largeur 1280 --hauteur 720`, `&forme=souris&profil=1&dpr=0.5`, sans touch ni doigt | Éveil 1, Le détour 1, Premier contact 1, La lampe 2, tous gagnés ; fin de l'acte | ouverte, carte 0 prise (tic 5 380) | aucune erreur | 98 / 94 (4 Appels manqués) | 387 s |

Souris : bouton du milieu (glisser de 640,360 à 560,320) et flèche droite tenue 0,4 s bougent la vue (centre 52,5 ; 52,5 →
59,98 ; 56,24 → 80,55 ; 56,24) ; le glisser au bouton droit en travers du corps à Premier contact (cellule 25,57) ouvre le
fantôme de la coupe (prêt en 5 images, budget moyen 108 ms par image, sous charge), [Confirmer] inscrit `couper` au journal,
et la vue ne bouge pas (centre et échelle égaux avant et après) : **aucun conflit relevé**.

Seuils de J2-60 : chaque lieu gagné en 3 essais au plus : **tenu** sur les trois profils (au plus juste : La lampe en 3
essais au second passage paysage) ; pioche ouverte et carte
choisie : **tenu** ; aucune erreur de console : **tenu** ; souris (Trancher au bouton droit sans bouger la vue, la vue au
milieu et aux flèches) : **tenu** ; **chaque geste inscrit sa commande au journal : manqué** (paysage 13 puis 15, portrait 81,
souris 4 gestes sans commande). J2-60 n'est donc **pas tenu**. Les manques, lus dans la trace du robot (`&verbeux`) :
- un Appel sur une cellule de son propre corps (le Scripté appelle un gisement qu'il couvre) : au toucher, le corps est un
  candidat de la sélection, et la feuille ou la loupe s'ouvre au lieu de l'Appel (controle.js, toucherRien puis
  toucherSol) ; au glisser, le point visé est sur le corps. Je n'ai pas trouvé de geste de l'écran qui donne cet Appel ;
- un Appel dont le point visé est collé au corps : le glisser ne dépasse pas le jeu du doigt (10 px) ou tombe sur le corps ;
  le robot part désormais d'une cellule du corps à 5 cellules au moins du point visé, ce qui a réduit ces manques ;
- au portrait, les coupes du Scripté à Premier contact sont courtes (3 cellules, environ 10 px à cette échelle) : le
  glisser après [Lame] n'ouvre pas le fantôme de la coupe ; le Scripté a joué 49 coupes et le robot en a produit 7 ;
- une Morsure dont le point visé, bruité de ± 12 px, tombe hors d'Azur devient un Appel (paysage, 3 fois).

Ce qui ne vient pas du cahier, et que le directeur doit voir :
- **Rendu allégé.** Au rendu logiciel, la page à 1 280 × 720 en profil Éblouissant met 44 s à répondre à une lecture
  (sonde du 10/12, `sonde.mjs`) ; à 823 × 707 en densité 1, quatre passages paysage du robot (versions de travail, traces
  `paysage-bloque*.log` du bloc-notes) se sont arrêtés sur une page sans réponse : trois au Détour aux tics 3 299, 3 359
  et 3 419, un à Éveil au tic 1 799 (le fil de la page ne répondait plus, ni au profileur V8) ; en densité 0,5, les deux
  passages paysage sont allés au bout. Le
  paysage et la souris ont donc tourné en `&dpr=0.5`, et la souris en profil Fluide (`&profil=1`) ; le portrait en densité
  1. Les images restent fidèles en contenu, à demi-résolution pour le paysage et la souris.
- **La politique jouée.** Le cahier veut « la politique de l'automate à l'écran par window.__v2.observer() ». L'automate à
  l'écran (src/interface/automates/ecran.js, que je ne touche pas) ne joue que l'Appel, le remplacement et la politique
  d'Éveil ; le robot joue donc le conseil du Scripté du lieu, calculé par la page sur la trame (`&robot=1`,
  `window.__v2.conseil`), sans le jouer. L'arène n'a pas vérifié d'avance que cet automate gagne les graines
  graineDuLieu(1, rang) : la campagne de graine 1 a été gagnée telle quelle par les trois robots.
- **Le bruit des gestes** suit hash32(essai, tic, rang du point) (± 12 px par axe) ; le point de départ d'un glisser (sur le
  bord du corps) n'en porte qu'un quart, pour que le doigt se pose sur le corps.

## Captures

Prises par `tools/banc/jalon2.mjs` au conteneur (rendu logiciel), graine 1, dans `docs/v2/j2/captures/` (commit 6c2669c).
Le paysage fait 823 × 707, le portrait 369 × 905, la souris 1 280 × 720 ; le paysage et la souris en densité 0,5 (le
canevas du jeu est à demi-résolution, le texte de la page non). Ce que j'y vois, image ouverte une à une ; le verdict reste
au contradicteur au banc.

| N° | Fichier | Passage, tic | Ce qu'elle montre | Défauts vus |
|---|---|---|---|---|
| 1 | c2-1-detour-paysage.png | paysage-2, 0 | carte « Acte I · Jour 2 · Le détour », « Un chemin ou deux ? », [Commencer] | le bandeau derrière la carte garde l'objectif d'Éveil (« Flocons tenus 0/1 000 ») |
| 2 | c2-2-detour-paysage.png | passage paysage antérieur, en densité 1 (fichier de 11 h 45 ; les passages paysage-1 et paysage-2 n'ont pas revu l'Anneau) | puce « Anneau » sur le corps, étiquette « Cœur affamé → flocon », ligne du carnet « Elle a fait le tour de la pierre. », bilan « + 17 − 7 − 1 ± 0 = + 9 » | **conseil du cadran absent** ; objectif d'Éveil au bandeau ; capture désignée **incomplète** |
| 3 | c2-3-detour-paysage.png | paysage-2, 3 179 | fantôme de la Poussée en pause : « + 31 − 21 − 7 ± 0 = + 3 · 4 meurent · 0 tombent », [Confirmer], épingle et feuille (Vu, Pourquoi), marque du Scalpel en tirets rouges | « Scalpel » écrit sur « Cœur repu » en haut à gauche |
| 4 | c2-4-contact-paysage.png | paysage-2, 1 679 | Premier contact noué, Solidité : territoires aux contours rouge et bleu, « tombe dans 1 pouls », Lentille en surbrillance, aparté de la Morsure au carnet, « Délié : 1 corps délié, −1 S » | « tombe dans 1 pouls » collé à la puce « Artère » |
| 5 | c2-5-contact-portrait.png | portrait, 2 039 | Lame armée, fantôme de la coupe : « + 22 − 15 − 5 − 3 = − 1 · 10 meurent · 63 tombent », [Confirmer], puce « Fourche » | moitié basse de l'écran vide ; objectif d'Éveil au bandeau |
| 6 | — | — | **non prise** : aucun des trois passages n'a joué Traiter (Premier contact gagné par la Morsure) | — |
| 7 | c2-7-lampe-portrait.png | portrait, 4 199 | bouton Pouls ouvert, trois rangées (Calme/Franc/Fort ; Curiosité 0/1/2 ; Garde Forte/Moyenne/Faible) et leurs aperçus | texte des crans hors de leurs cases (« exploratrices ») ; ligne de la menace sous Lentille, Pouls et Lame |
| 8 | c2-8-lampe-portrait.png | portrait, 2 219 | ligne du carnet « Je règle la lampe… », ligne « Lampe » en haut à gauche | **ni marqueur de menace ni secteurs en tirets visibles** ; « Lampe » écrit sur « Cœur repu » ; capture désignée **à reprendre** |
| 9 | c2-9-lampe-paysage.png | paysage-2, 6 180 | pioche : « Choisis une règle », 4 cartes (Rythme · Tachycarde, Largeur · Tranchante, Largeur · Fidèle, Rythme · Fidèle), [Fantôme 10 pouls] sur chacune, [Prendre] | les cartes ne portent que leur nom ; la ligne du profil dit 0 % partout alors que la carte de fin dit 15 / 62 / 23 % (voir « Au directeur ») |
| 10 | c2-10-lampe-portrait.png | portrait, 5 450 | la même pioche au portrait | mêmes défauts |
| 11 | c2-11-lampe-paysage.png | paysage-2, 6 180 | « Fin de l'acte I », « Azur dévorée », « Réseau 15 % · Prédation 0 % · Alliance 0 % · Exploration 62 % · Sobriété 23 % · Apprentissage 0 % », « En attente : Rythme · Tachycarde · son prix : 80 S au trésor de Carmin », [Rejouer l'acte] | objectif d'Éveil au bandeau, derrière le voile |
| 12 | c2-12-contact-souris.png | souris, 59 | glisser au bouton droit en travers du corps (cellule 25,57) : fantôme de la coupe « + 7 − 1 − 27 ± 0 = − 21 · 18 meurent · 0 tombent », vue inchangée | la coupe a lieu au tic 59, sur un corps encore petit : pas « en travers d'une veine » d'un réseau formé |
| (3) | c2-3-detour-souris.png | souris, 3 119 | Poussée en pause, « + 31 − 20 − 7 ± 0 = + 4 · 3 meurent · 0 tombent » | témoin, hors liste |
| (3) | c2-3-lampe-portrait.png | portrait, 4 259 | Poussée en pause, « + 11 − 8 − 3 ± 0 = ± 0 · 5 meurent · 0 tombent », feuille ouverte | texte du carnet sous les boutons ; témoin, hors liste |

Bilan : 11 des 12 captures désignées existent (la 2 incomplète, la 8 sans ce qu'elle doit montrer) ; la 6 manque. Aucune n'a la v1
à côté (le § 7.10 ne le demande pas pour c2).

## Écarts

1. **Essai corrigé après son commit (tâche 1).** Dans sauvegarde-j2.test.mjs, un compte de tics faux (121 au lieu de
   120) a été corrigé dans le commit du code (302a163) : erreur de l'essai, pas recalage d'un seuil.
2. **Essai du bloc changé avant le code (tâche 2, 9cf5c50).** L'essai commis en c08c5d5 relisait le bloc d'un lieu joué
   seul au rang 1 avec une porte nulle, ce que la disposition du bloc (§ 3.8 : porte nulle au seul rang 0) ne permet pas ;
   il passe désormais par une vraie entrée de lieu (Éveil gagné puis [Continuer]). Changé avant le code, commis à part.
3. **Assertion de l'état porté corrigée (7f226f9).** J2-37 comparait la porte de la campagne après finirLieu (composée) à
   `porteApres` du journal, qui est porteePartie de la partie finie ; l'assertion compare désormais porteePartie(S.partie())
   à `porteApres` avant [Continuer], et la porte composée est vérifiée à l'entrée du lieu suivant contre `porte`.
4. **Assertion du profil de la carte de fin corrigée (b00f952).** Mon essai fixait le profil de la carte « Fin de l'acte I »
   aux 12 compteurs de la campagne, d'où « undefined 0 % » six fois à l'écran (capture c2-11 du premier passage). Un essai
   neuf (19ca720, vu en échec : actual 12, expected 6) demande les 6 parts de fin en millièmes ; l'assertion d'avant est
   corrigée pour comparer à profilFin du profil porté.
5. **Rendu du J2 écrit au lot C2.** src/interface/ecran-j2.js n'est pas dans la liste de fichiers du § 7.10 ; sans lui, la
   page n'avait aucun rendu des modèles du lot I (menace, Pouls, Lame, feuille du J2, fantôme, pioche, cartes).
6. **Robot.** Conseil du Scripté au lieu de l'automate à l'écran ; vérification d'arène préalable non faite ; rendu en
   densité 0,5 (paysage, souris) et profil Fluide (souris) au conteneur ; chiffres de temps sans valeur (voir J2-60).
7. **Captures en plus.** Le robot a aussi pris la capture 3 (fantôme de la Poussée) au portrait (c2-3-lampe-portrait) et à
   la souris (c2-3-detour-souris) ; elles ne remplacent pas la désignée (paysage) et restent comme témoins.
8. **index.html** n'est pas modifié : il charge déjà principal.js, qui porte la page du J2.
9. **Essai I5 cassé par mon code, puis réparé (45b6ffc).** Le premier passage complet de `npm test` a fait échouer
   l'essai n° 148 (I5 : aucun nom de lieu de l'acte I hors du lexique) : src/jeu/mesure.js écrivait « Premier contact »
   en clair. Le nom vient désormais de CAMPAGNE (textes/campagne.js) ; l'essai n'est pas touché.

## Restes

- **Tâche 4, passages finaux** : J2-62 (fantôme local au substitut, Le détour et Premier contact, 10 actes de chaque type,
  régions de 1 000 à 1 500 cellules), J2-62b (fantôme de carte au substitut et au PC, Plasticité, Rythme et Largeur, graines
  1 à 3 de La lampe, budget moyen publié), J2-63 (Le détour à × 4 au substitut, 6 min), J2-61 (final, sur la page),
  J2-45 (workflow « moteurs »), rejeu de non-régression du J2 et du J1 (dont J1-06 en R9, partie de référence aux grains
  tournés, graines 1 à 20, 3 000 tics). Il faut : le banc du PC et le substitut du téléphone joignables (décision 67) et
  tools/banc.ps1 ; pour J2-45, la partie J2 du workflow « moteurs » déclenchée depuis main (ou une branche que le
  workflow accepte) sur les journaux tests/donnees/j2-<lieu>-g<n>.json et j2-campagne-g<n>.json. La page porte déjà ce
  qu'il faut : ?mesure (étapes neuves, fantôme local), `window.__v2.fantome()` (statut, durée, images, budget moyen),
  `window.__v2.pioche()` (progression du fantôme de carte), `&fantome=local|complet`, `&automate=scripte`.
- **J2-60 au banc** : les trois robots à refaire au banc du PC (densité réelle, profil Éblouissant à la souris), et les
  gestes manqués à traiter (voir « Au directeur »).
- **Captures** : la 6 (feuille Traiter) manque, la 2 (sans le conseil du cadran) et la 8 (sans marqueur ni secteurs)
  sont à reprendre, la 12 serait meilleure sur un réseau formé ; le verdict du contradicteur au banc reste à rendre sur
  les captures désignées.

## Au directeur

1. **Appel sur un gisement couvert par le corps (lot I, controle.js).** Le Scripté le joue souvent (Éveil, Le détour) ;
   à l'écran, toucher le corps ouvre sa feuille ou la loupe, et glisser vers lui ne fait rien. Proposition : dans
   toucherSol ou sousLeDoigt, un toucher sur une cellule de son corps qui porte un gisement donne l'Appel « gisement »
   quand aucun autre candidat n'est sous le doigt ; ou le Scripté s'abstient de ces Appels (src/interface/automates/, que
   je ne touche pas).
2. **Coupe courte au doigt.** Au portrait, une coupe de 3 cellules (environ 10 px) après [Lame] n'ouvre pas le fantôme :
   le glisser reste sous le jeu du doigt. Proposition : le Scripté ne propose pas de coupe plus courte que le jeu du doigt
   à l'échelle courante, ou la Lame armée prend un jeu plus petit.
3. **L'objectif abrégé du bandeau** reste celui d'Éveil dans les lieux 2 à 4 (« Flocons tenus 250/1 000 hors le premier »
   au Détour, captures c2-1, c2-3, c2-5) : textes/ n'a pas d'objectif abrégé pour « relie », le contact et la lampe. Je
   n'ai pas inventé ces textes. Proposition : le lot I les ajoute à textes/acte1.js, hud.js les choisit selon le lieu.
4. **Textes superposés** vus sur les captures : en haut à gauche, la ligne de menace et une puce s'écrivent l'une sur
   l'autre (« Scalpel » sur « Cœur repu », c2-3 ; « Lampe » sur « Cœur repu », c2-8) ; au portrait, la ligne de la
   menace de lampe passe sous les boutons Lentille, Pouls et Lame (c2-7), et le texte des crans du Pouls sort de leurs
   cases (« exploratrices », c2-7). La disposition des places du J2 (disposition(w, h, { j2 }) du lot I) est à revoir ;
   au portrait, la moitié basse de l'écran reste vide quand rien n'est ouvert (c2-5, c2-8).
5. **La pioche** ne montre que le nom des cartes (pas de revers, ni de chiffres d'arène, ni la planche A/B) : piocheModele
   du lot I ne porte que `nom` et `fantome`. Le texte du résultat d'un fantôme de carte et celui de la boîte du fantôme
   (« addition · N meurent · N tombent ») sont de moi, faute de texte écrit : à valider ou à remplacer par le lot I.
6. **Automates sur la page.** `&automate=expert|novice|ecran` ne sont pas branchés sur la page du J2 (la page le dit par
   une erreur de banc) ; `scripte`, `minimal`, `eveil` et `inerte` le sont.
7. **Blocage du rendu logiciel** au Détour vers le tic 3 300 en densité 1 (trois fois au paysage, et une fois à Éveil) : le fil de la page ne
   répondait plus, même au profileur. Je ne l'ai pas vu en densité 0,5 ni au portrait. À regarder au banc du PC : si le
   blocage existe sur une vraie carte graphique, c'est un défaut de la page ; sinon, c'est SwiftShader.
8. **Éveil dans la campagne** garde le contrôle du J1 (notions nulles au rang 0) : conforme au J1, à confirmer.
9. **Enregistrement** : la sauvegarde périodique copie encore le journal entier tous les 100 tics (allocation hors tic,
   héritée du J1) ; à confirmer ou à passer à un tampon préalloué au prochain lot.
10. **La page recharge entre deux lieux** (mailles de 104 × 104 et 114 × 114 : le moteur de la peau se recrée), le bloc
    de campagne passant par sessionStorage ; [Rejouer l'acte] efface la sauvegarde et repart à la graine + 1 (décision
    77 g).
11. **Profil de la pioche à 0 %.** L'écran de la pioche (c2-9, c2-10) dit « Réseau 0 % · … · Apprentissage 0 % » quand
    la carte de fin, juste après, dit Réseau 15 %, Exploration 62 %, Sobriété 23 % (c2-11) : piocheModele (hud.js, lot I)
    lit le profil des marques de la trame de la partie en cours, la carte de fin le profil porté par la campagne.
    Proposition : la pioche montre le profil porté (la page peut le passer à piocheModele), ou le lot I tranche quel profil
    la pioche doit montrer. Je n'ai rien changé.
