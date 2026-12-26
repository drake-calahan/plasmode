# Tâche S1-2c3 du sprint S1 : Relier et le Cœur à la barre, les gestes corps à corps, et l'écran qui propose

Branche `claude/barre-ordres`, partie de f776d685 (S1-2c2), sa contre-épreuve en c0c2d318. La tâche écrit les décisions 161 (d, h, k), 158 (d), 164 (f, h) pour Relier et le Cœur, 168 (e),
172 (b), 173 (a), et la mineure m1 de `contre-s1-2c2.md`. Toutes les mesures sont prises **sous charge** (4 cœurs partagés, `nice -n 19`).

**En bref.** Le joueur disait : « on pose que 2 objectif et on attend, je n'ai pas vu comment intimer une stratégie », « toujours des bras qui partent sans controle de ma part », « plus de
control », « les appel ne marchent plus sans explication ».

| Avant | Maintenant |
|---|---|
| Rien ne disait quel ordre répond à quoi | L'écran dit le problème, puis l'ordre, et la case bat six secondes : « Le scalpel va couper ce bras : relie-le à l'autre » (161 h). Une fois par cause et par lieu, jamais deux à la fois, jamais pendant une visée |
| Relier deux bras et déplacer le cœur n'avaient pas de bouton | Deux cases, [Relier] et [Cœur], avec leur prix, leur tracé et leur cause de refus, à la souris, au doigt et au clavier |
| Un Appel posé sur une odeur restait au sol quand le flocon se montrait | Il va au flocon, et le dit : « L'odeur menait ici : ton Appel prend ce flocon » (161 k) |
| Glisser d'un bras à l'autre ne faisait rien, ou un Appel | Relier ; sinon Tenir ; sinon rien, et la cause. Le ruban nomme l'ordre avant qu'on relâche (161 d) |
| Près d'Azur, l'écran choisissait entre « va ici » et « mords » | Il offre les deux, celui que le ruban annonçait en premier (172 b) |
| Après [Appel jusqu'ici], rien ne disait quand mordre | « Ton corps la touche : mords maintenant », avec [Mordre] (168 e) |

Les critères 1 à 4 de 161 sont tenus aux trois tailles (§ 4) ; le cinquième est au joueur neuf. 163-1 passe sous sa borne à la souris, parce que 172 (b) demande au lieu de choisir (§ 7, 6). Vingt points sont au directeur (§ 7).

## 1. Fait, et où

| Point | Ce que l'écran ou la règle fait | Code | Essais |
|---|---|---|---|
| 161 (k) | Un Appel du joueur posé sur une odeur devient un Appel sur le flocon qui se révèle dans sa tache : même numéro, même jeton, « d'abord » gardé, usure remise à zéro. Étape « odeurs » du tic, événement `odeurSuivie` (66). Borné aux lieux qui donnent `pousseChoisie` : un journal d'avant se rejoue au bit près | `src/logique/odeur.js`, `intention.js`, `sol.js`, `trame.js` ; dit par `ressenti.js` | `odeur-s2c3` (9), `ecran-s2c3` |
| 158 (d), 161 (a à c), 164 (f), 165 : [Relier] | Deux touchers : le premier bras marqué « 1 », le tracé du passage et « Relier · 13 cellules » ou la cause du refus. Posé : « 3 cellules sur 13 », puis « passage ouvert », puis « passage ouvert · 2 cellules repoussent ». Tombé : « Passage perdu : un de ses deux bras est mort. Ton Appel est libre. » La Poussée se grise sur un passage plein | table de `ordres.js`, `controle.js`, `trace-ordres.js`, `offre.js`, `textes/ordres.js` | `ordres-s2c3` (27) |
| 161 : [Cœur] | Les cellules où le cœur peut aller s'éclairent ; toucher l'une d'elles ouvre l'aperçu (pas, prix, durée), [Confirmer] l'envoie | les mêmes, `hud.js` | `ordres-s2c3` |
| 161 (d) | Glisser de ton corps à ton corps : Relier, sinon Tenir, sinon rien et la cause. Du corps au sol ou à un flocon : l'Appel, inchangé. Le ruban se tient au-dessus de la goutte du second bras | `controle.js`, `ordres.js`, `lentilles.js` | `gestes-s2c3` (21) |
| 172 (b) | (1) Le doute offre [Appel ici] et [Mordre], jamais l'un sans l'autre. (2) Un mot de la carte n'avale plus un ordre. (3) La place de la croix d'une bulle partie ne prend rien pendant une seconde | `controle.js`, `etiquettes.js`, `hud.js` | `gestes-s2c3`, sur neuf trames des parties 21 et 22 (`tests/donnees/doute-172.json`) |
| 173 (a) | (1) L'étiquette d'Azur ne bouge pas tant que la vue est fixe. (2) « meurent : … » se tait sous « Elle tient ici ». (3) « Azur dévore ton cœur dans 5 s ». (4) Une bulle à la première Morsure, au premier Tenir, au premier Relier | `lentilles.js`, `ecran-j2.js`, `rencontres.js`, `textes/acte1.js` | `affichage-s2c3` (7), `gestes-s2c3` |
| 161 (h), 168 (e) | Six propositions, une ligne chacune dans la table de `propositions.js` ; mémoire gardée avec la sauvegarde. Au portrait, la bulle se tient sous les boutons | `propositions.js`, `barre.js`, `hud.js`, `enregistrement.js`, `principal.js` | `propositions-s2c3` (19) |
| m1 de `contre-s1-2c2` | E1, E2 et E6, trois gardes sans essai | aucun changement | `gestes-s2c3`, `aveux-s2c2` : chacun échoue sous sa mutation |
| Ligne du sort, « ou éloigne-le » | **Déjà fait** par S1-2c2 (169 b). 165-2 est tenu : 77 dégagements sur 77 (`contre-s1-2a3-b.md`) | aucun | aucun |

## 2. Trouvé en regardant, et corrigé (essai vu échouer, puis code)

| Vu | Corrigé | Commits |
|---|---|---|
| À la souris, 29 à 50 % des pixels jaunes de ton corps étaient hors de l'aimant de 3 px : on touchait un bras, l'ordre disait « touche ton corps » (`VISER=peau QUI=toi`) | Ton corps se vise là où il est dessiné, à `PORTEE_PEAU` (2,25 cellules ; 98 % des pixels sont à 1,95 au plus) | 556d12a1, 0450009f |
| La bulle de visée passait sous l'anneau du scalpel, puis sur le point visé, puis sur le passage qu'elle nomme | Trois places corrigées | 83de10de à 856d3b98 |
| Au doigt, un flocon déjà tenu attirait le glisser parti d'un bras voisin : un Appel au lieu d'un Relier | Seul un flocon libre attire à distance ; sous le doigt, l'Appel reste | c75e2f43, 80f55a41, 66a46c3b |
| L'étiquette du ruban couvrait la goutte « 2 » | Elle se tient au-dessus | 22eeb363, 7472fa60 |
| Ton cœur disparaissait sous le tracé d'un passage et sous les cellules éclairées | Il se dessine après | e2f5ef23, 169f37d3 |
| [Cœur] se proposait à un cœur qui marchait déjà sur ordre | Il attend plus d'un pouls d'arrêt | 55f95b5c, 31503735 |
| Au portrait, une proposition comptait, faisait taire le carnet six secondes, et ne se voyait nulle part | Sa bulle se montre sous les boutons et la case bat | eaedbaab à 3e89bcad |
| Au portrait, « Délié : 1 corps délié, −1 S » était coupé : 57 px de texte dans 40 | « Délié, −1 S » | dedb316f, fda6afbd |
| La fenêtre change de taille (un téléphone tourné) : la bulle gardait sa place d'avant, hors de l'écran ; au portrait trapu (707 × 823), elle se posait plus bas que lui | Elle reprend une place à l'écran | 14468a3b, 69b438f5 |
| Les sondes de la décision 163 rejouaient la partie du joueur neuf sous 161 (k) : son corps n'était plus sous son doigt, `VISER=rates` ne prenait plus que 2 ordres sur 7 | Sa partie se rejoue sous la règle de son jour | fe502d7f, bc3bb7c2 |
| 172 (b) fait d'un glisser douteux une feuille : les sondes de 163 la comptaient comme un ordre manqué | Elles la comptent à part, et seulement si elle offre les deux ordres | 95b42240, a9920ff1, 54950970 |
| L'automate à l'écran, qui joue les parties des essais, lâchait son Appel sur son propre corps : 161 (d) en faisait un Relier ou un Tenir que sa politique n'avait pas demandé (3 parties sur 30), ou rien (le Détour, graines 1 et 5). Vu par la CI, deux essais | Il lit le ruban avant de lâcher, comme un joueur, et bouge encore. 30 parties gagnées sur 30 (Le détour, Premier contact, La lampe, graines 1 à 10), aucun ordre non demandé | adc2aba4, 3e55b858, 80af0afd |
| « Passage ouvert » se disait trois fois | Une fois au carnet, et à l'épingle | a28af8bc, c557b4cc |
| Un Relier et un Cœur armés allouaient 938 et 523 octets par image | 76 et 81, sous le seuil de 96 | ad9dd746, 6499ad54 |

## 3. Essais, mutations, refontes

- **Neufs** : 91 essais dans sept fichiers `tests/*-s2c3.test.mjs`, et un dans `automate-ecran-j2`. Chacun a d'abord échoué, dans un commit à lui (le message dit la sortie), sauf les gardes de ce qui existait déjà, prises par une mutation, et trois exceptions (corrigé à S1-2h : contre-s1-2c3, m3) : 6499ad54 porte du code et trois essais, dont un neuf ; 844e8185, du code et ses assertions ; la règle du couloir de [Mordre] (a1c21d43) n'avait pas d'essai, elle a le sien dans `gestes-s2h`.
- **Mutations** : `node tools/sondes/mutations-s2c3.mjs <copie>`, 71 sur 71 prises (`releves/s2c3-mutations.jsonl`). Treize autres outils ont suivi leur ligne ; `--verifier` des 58 outils : chaque motif une fois.
- **Refondus, forme d'avant citée sur place** : `ordre`, `trame-format` (l'étape et l'événement neufs) ; `automates`, `automate-ecran-lieux-j2`, `arrivee-155`, `fin-detour-155`, `obeit-s1f`, `aveux-s2c2`, `captures-s2c2`, `ordres-s2c2`,
  `sondes-163b`, `sondes-164`, `sondes-s1`, `trame-j2` (161 k change le cours des parties de S1) ; `etiquettes-163`, `gardes-164`, `glisser-165`, `viser-163`, `rencontres-u1` (161 d, 172 b, 173 a) ; `corrections-s2c1`, `ecran-j2`,
  `tenir-ecran-s1`, `boutons-u1d`, `carnet-acte2`, `gestes-acte2`. Aucun essai retiré, sauté ni affaibli.
- **Intégration continue** : run 51849873757, sur 64b451dd : 3 660 essais, 3 654 passent, 6 échouent, les six de la dette nommée (deux coupes contournées, exploration clairsemée, deux famines du tiers lointain, trésor à deux nutriments). Le run d'avant,
  51840037002 sur 5aecb03f, en avait deux de plus : I7 et S1 § 2.2 au Détour, corrigés au § 2 (l'automate lit le ruban).
- **Les parties du joueur neuf** se rejouent sous la règle de leur jour : l'étape « odeurs » y est muette (`tests/aides/rejeu-neuf.mjs`, `ordre-164.mjs`). Rejeu des graines 21 et 22 : 149 et 99 gestes, 0 écart.
- **Le journal du cœur à la merci** (scène h de S1-2c2) est refait sous 161 (k) : `tests/donnees/s1-2c3-coeur-merci-g5.json`, par `coeur-merci-s2c3.mjs`.

## 4. Les critères

| Critère | Valeur | Commande |
|---|---|---|
| 161-1, table état × geste refondue, un essai par case | **tenu** : `gestes-s2c3`, `ordres-s2c3` ; aucun geste ne perd un ordre sans un mot | `node --test tests/gestes-s2c3.test.mjs tests/ordres-s2c3.test.mjs` |
| 161-2 et (i), sept cases : aucune ne bouge, ≥ 54 px, 0 panneau coupé | **tenu** : 37 instants (24 au Détour, 13 à Premier contact) à chacune des tailles 1400 × 966, 823 × 707 et 369 × 905 : 0 case bougée, la plus petite de 72, 56 et 56 px, 0 panneau coupé, 0 qui défile, 0 chevauchement, 0 bouton hors de l'écran, 0 cellule du disque sous la barre | `ordres-s2c1.mjs` MODE=barre, LIEU=contact puis detour (`releves/s2c3-barre.jsonl`) |
| 161-3, S1-18 pour Relier et le Cœur, trois tailles, vraie page | **tenu** : à la souris, au doigt, au clavier ; table ci-dessous | `ordres-s2c1.mjs` MODE=gestes SEULES=Relier et Cœur (`releves/s2c3-gestes.jsonl`) |
| 161-4, chaque ligne de (h) vue, jamais deux fois pour la même cause | **tenu** : 22 parties, les cinq lignes vues (d'abord 16, tenir 12, cœur 7, relier 5, route 4), 0 redite | `node tools/sondes/propositions-s2c3.mjs --json` (`releves/s2c3-propositions.jsonl`) |
| 161-5, le joueur neuf | **non mesuré** : à lui | |
| 168 (e), la proposition dans la seconde | **tenu** : des quatre Morsures trop loin, deux arrivent au contact, les deux ont [Mordre] dans la seconde | `node tools/sondes/ordre-164.mjs ratees --json` (`releves/s2c3-ratees.jsonl`) |
| 163-2, les ordres ratés du joueur neuf rejoués à leur place | **tenu** : 7 sur 7 aux trois tailles | `viser-163.mjs` VISER=rates (`releves/s2c3-rates.jsonl`) |
| 164-1, un flocon et Azur sous le même doigt (100 points tirés, le cahier en veut 200) | **tenu** aux trois tailles : 0 Appel posé, 100 feuilles, 100 offrent les deux | `viser-163.mjs` VISER=douteux (`releves/s2c3-viser.jsonl`) |
| 165-1, 390 × 844, palier de départ, 200 glissers par scène : 95 Morsures sur 100 | **tenu** : fil mince 200, masse 200, front 195. À 1400 × 966 : 200, 193, 198 ; à 823 × 707 : 200, 191, 178 (89 sur 100) | `viser-163.mjs` VISER=glissers CRAN=0 |
| 163-1, palier 1, 100 points par scène (le cahier en veut 200) : 98 Morsures et 98 feuilles sur 100, rien au sol nu | feuille d'un toucher : **tenu**, 99 ou 100 partout ; sol nu : **tenu**, 0. Morsure d'un glisser (fil, masse, front) : **tenu** à 390 × 844 (99, 98, 99), **sous la borne** à 1400 × 966 (96, 98, 93) et au front de 823 × 707 (100, 99, 90) : le reste ouvre la feuille des deux ordres que 172 (b) demande (§ 7, 6). Avec elle : 99 ou 100 partout | `viser-163.mjs` VISER=points |
| 161 (k), rien ne change ailleurs | **tenu** : une partie sans odeur touchée, ou sans `pousseChoisie`, au bit près | `node --test tests/odeur-s2c3.test.mjs` |
| Allocations par image, Relier et Cœur armés (seuil 96 octets) | **tenu** : 76,3 et 80,5 | `node --expose-gc --test tests/ecran-allocations.test.mjs` |

S1-18, gestes comptés sur la vraie page (bornes : 3 à la souris, 4 au doigt, possible au clavier). Aucun message d'erreur, aucun dépassement.

| Ordre | Souris | Doigt | Clavier |
|---|---|---|---|
| Relier, deux bras (Le détour et Premier contact, trois tailles) | 3 | 3 | 6 à 8 |
| Relier, glisser d'un bras à l'autre | 1 | 1 | |
| Cœur, une cellule du corps (Premier contact, trois tailles) | 3 | 3 | 6 |
| Appel, toucher ou glisser (Premier contact, 1400 × 966, comme les lignes suivantes) | 1 | 1 | 4 |
| D'abord, une cible neuve ou une épingle posée | 2 | 2 | 5 ou 3 |
| Tenir | 2 | 2 | 3 |
| Route de trois jalons (hors borne : trois touchers sont ses jalons) | 5 ; 3 avec Maj | 5 | 12 |
| Lame | 3 | 3 | 8 |

Relier répare aussi ce que le scalpel coupe : au Détour, la coupure du flocon riche passe de 408 à 96,5 tics (− 76,3 %). Le Scripté gagne Le détour aux graines 1 à 6 sous 161 (k).

## 5. Les captures (`docs/v2/s1/captures/s1-2c3/`)

Seize images de la vraie page, toutes regardées. Rien en console. Critique :

| Image | Ce qu'on voit | Ce qui ne va pas |
|---|---|---|
| `detour-1-propose-relier` | La case bat, la bulle montre le bras | Sa ligne et le panneau Menace disent la même coupe |
| `detour-2-refuse-pierre` | Le tracé rosé contourne la pierre, « Trop loin : 38 cellules, 20 au plus » | La pierre se contourne : la cause dite est la distance, pas le mur. « Un mur : aucun passage » ne vient que si rien ne passe |
| `detour-3-vise-bon` | « 1 », « 2 », « Relier · 13 cellules » | La bulle mord l'anneau de l'objectif |
| `detour-4-pose`, `detour-5-ouvert` | « 3 cellules sur 13 », puis « passage ouvert » | La bulle « Première fois : ton corps pousse un passage ici » est encore là quand il est ouvert. « N cellules sur M » sert aussi à un flocon |
| `contact-1-glisser-ruban` | « Relier · 9 cellules » au-dessus de la goutte 2, avant le relâcher | |
| `contact-2-coeur-arme`, `-3-coeur-apercu` | Les cellules éclairées ; « 31 pas · 62 S, 31 s » | La feuille est presque vide. **La durée ment** quand le prix passe le Trésor (§ 7, 1) |
| `contact-4-coeur-marche` | Le cœur avance | Aucune trace de l'ordre à l'écran (§ 7, 2) |
| `contact-5-propose-dabord`, `-6-propose-tenir` | Deux propositions, tics 230 et 1 550 | |
| `detour-823-propose-relier`, `detour-823-pose` | Tout tient | « vide » est caché par le cœur (d'avant) |
| `detour-390-propose-relier`, `detour-390-refuse`, `contact-390-propose-tenir` | La bulle sous les boutons, la carte entière visible | Le trait passe entre les boutons, une fois sur « − » |

**Rédaction** (design:ux-copy). Les six lignes de propositions sont celles du cahier, mot pour mot. Les refus disent la cause, puis quoi faire ; « Relier » et « Cœur » restent les mêmes mots de la case à la feuille. **Accessibilité**
(design:accessibility-review, WCAG 2.1 AA). Contrastes calculés : bulle 15,40, bulle de visée 15,68, bord du refus 9,17, contour qui bat 12,98. Une proposition est une ligne d'état lue (4.1.3) ; la case bat par un contour, pas par la couleur, et reste
fixe pour qui refuse le mouvement ; cibles de 44 px au moins. Manque : [Mordre] n'est pas atteint par Tab (§ 7, 13). **Critique** (design:design-critique) : la colonne de droite ci-dessus.

## 6. Écarts au cahier

- 161 (h) : [Route] se propose 0 fois au Détour et à Premier contact ; aucun Appel des parties jouées n'y fait plus de deux fois la ligne droite. Vue au Dédale, 4 parties sur 5.
- 161 (e) : L reste la Lame, R est Relier ; la Route a pris J. Le Cœur n'a pas de lettre : C, Entrée deux fois, les flèches, Entrée deux fois.
- La capture demandée « refusé pour un mur » montre un refus dû à la pierre, dit par sa distance (ci-dessus). « Un mur : aucun passage entre ces deux bras » est vu à l'essai (`ordres-s2c3`), pas dans un lieu.

## 7. Au directeur

Chaque point porte ma proposition.

1. **La durée de l'aperçu du Cœur.** Premier contact, graine 14 : « 31 pas · 62 S, 31 s » avec 15 S au Trésor ; ordre au tic 2 090, arrivée vers 2 890, soit 80 s : à court, le cœur s'affame et ne fait plus qu'un pas par pouls. Proposition : « 31 pas · 62 S, tu en as 15 », et la durée au rythme vrai.
2. **La marche ordonnée n'a pas de trace** une fois confirmée : le champ 11 (`CO_CIBLE`) ne dit que la faim. Proposition : y écrire la cible d'un ordre actif ; la flèche existe déjà (172 c 6).
3. **161 (k), deux taches qui se recouvrent** : un flocon qu'une autre de tes épingles prend déjà ne compte pas ; la seconde suit l'autre. Proposition : garder.
4. **161 (k) bornée à `pousseChoisie`**, comme l'Appel « déjà là » (154 f) : sinon 73 essais sur des journaux d'avant S1 changeaient. Proposition : garder.
5. **161 (d), les seuils** : arrivée sur la cellule exacte sous le doigt ; départ à quatre cellules au moins ; un flocon sous le doigt, dans son cercle, ou libre à l'aimant garde l'Appel. Vers une part détachée, Relier l'emporte sur le raccord.
   À 823 × 707 une cellule fait 5,7 px : un Appel visé au ras de ton corps et manqué de 12 px tombe sur lui, et devient Relier, Tenir ou un refus. L'automate, qui ne lisait pas le ruban, y a perdu 2 Appels et posé 3 ordres non voulus en 30 parties.
   Proposition : garder, puisque le ruban nomme l'ordre avant qu'on lâche ; à regarder chez le joueur neuf.
6. **172 (b), les boutons** : [Mordre] seulement quand [Appel ici] est à côté, [Confirmer] sinon ; sans Appel libre dans le doute, la feuille de la rivale. Hors de portée, 164 (b) met [Appel jusqu'ici] devant alors que 172 (b) voudrait l'ordre du ruban : j'ai gardé 164 (b).
   **Et 163-1 contre 172 (b)** : un glisser douteux dont le ruban disait Appel, ou fait sans Appel libre, ouvre une feuille au lieu d'une Morsure ; 163-1 n'a donc plus ses 98 Morsures à la souris (§ 4). Proposition A, la mienne : compter cette feuille comme obéie, puisqu'elle offre les
   deux ordres. Proposition B : garder l'aperçu de la Morsure et y mettre [Appel ici], qui demanderait ensuite quelle épingle remplacer ; un toucher de moins pour qui voulait mordre, un de plus pour qui voulait appeler.
7. **Une proposition, une cause** : j'ai lu « cause » comme la ligne de la table. Deux scalpels au Détour ne la font parler qu'une fois. Proposition : garder, et regarder chez le joueur neuf.
8. **Qui passe devant** : la visée, puis [Mordre], puis la bulle déjà là, puis un danger daté d'Azur, puis les cinq lignes. Proposition : garder.
9. **Les seuils des propositions** : « D'abord » après trois secondes sans service ; une ligne reste trois secondes au moins, sa cause partie ; un cœur est « arrêté » après 70 tics. Proposition : garder.
10. **[Mordre] envoie la Morsure sans aperçu**, puisque l'aperçu a été vu à la demande. Proposition : garder.
11. **[D'abord] se propose sur un Relier plein**, qui n'a plus rien à pousser. Proposition : le griser comme la Poussée.
12. **[Tenir] ne se pose jamais sur l'épingle d'un Relier** ; sur celle d'un Tenir, l'écran dit « déjà tenu ». Proposition : garder.
13. **[Mordre] au clavier.** Le bouton de la bulle n'est pas dans l'ordre de Tab ; au clavier, l'ordre passe par la croix. Proposition : une lettre, avec les raccourcis (T6).
14. **Le battement dure six secondes** ; WCAG 2.2.2 en veut cinq au plus, ou un arrêt. La croix l'arrête, et il est fixe sous `prefers-reduced-motion`. Proposition : garder les six secondes de 161 (h).
15. **La touche J de la Route.** Proposition : garder ; R et L sont à Relier et à la Lame.
16. **Au portrait, les bulles de première rencontre n'existent pas** (U1-9, d'avant), mais elles se comptent comme vues et font taire la ligne du carnet qu'elles redisent. Proposition : les montrer où se tient maintenant celle d'une proposition ; une ligne de code, un essai.
17. **La loupe ne s'ouvre plus sous la croix** du clavier, et la carte de lecture ne s'ouvre plus par un toucher sur ton corps quand un ordre est armé. Proposition : garder.
18. **Une Veine en déclin que l'écran ne nomme pas** quand sa puce n'a pas la place : la proposition « Ce bras s'amincit » parle alors d'un bras sans étiquette, mais son trait le montre.
19. **La bulle « Première fois » d'un Relier** survit à l'ouverture du passage. Proposition : la fermer à l'événement `relie`.
20. **« Trop loin pour mordre » dit de Morsures qui mordront** (§ 6 de `contre-s1-2c2.md`) : quand l'aperçu annonce 0,30 S ou plus, 17 sur 19 mordent en 15 s ; en dessous, 1 sur 25. Rien n'a été changé : aucune décision ne le tranche. Ma proposition : la phrase devient
    « Ton corps y arrive : elle prendra dans 15 s », et l'ordre des boutons reste, puisque la proposition [Mordre] (168 e) rattrape déjà celui qui a choisi [Appel jusqu'ici].

## 8. Limites

Vraie page en rendu logiciel, sans carte graphique, graines 1 et 14. S1-18 se compte à des cibles choisies d'avance par la sonde. Aucun lecteur d'écran n'a été écouté. Aucun joueur neuf n'a essayé cet écran : ni le critère 5 de 161, ni 163-6 ne
sont mesurés ici. Les parties 21 et 22 sont rejouées par leurs trames, pas geste à geste sur la vraie page.
