# Second contrôle final du jalon 2

**Verdict : non fermable.** Second contrôle final, 11/12/2026, sur j2 à 4ba0478 (copie propre :
`git worktree add --detach /tmp/controle2-j2 j2`). Le contrôleur n'a rien codé ni mesuré dans le jalon. Il a rejoué les
tests, J2-38, les trois campagnes, la sauvegarde, J2-51 et l'arène de J2-53. Il a aussi relancé J2-45 sur le code final,
par une fusion de j2 dans `essais/moteurs-j2`. Toute durée prise au conteneur est **sous charge** : `nice -n 19`,
4 cœurs partagés, d'autres travaux en cours.

Les trois gardes de la décision 91 tiennent, chacune rejouée sur le code final :
- la **sauvegarde** : J2-46 dans npm test, et six sauvegardes du contrôleur, contre-exemple du premier contrôle compris ;
- **J2-45** : run 48705969850, vert, sur ecf73be = 4ba0478 plus le seul workflow d'essai ;
- **J2-38** : 40 victoires sur 40, dans le seuil de chaque lieu.

La fermeture tombe pourtant sur la règle de la décision 91 (e) : le J2 se ferme quand (a) et (b) sont faits et
contre-éprouvés, et que chaque critère manqué restant est couvert par (c) ou (d). Ce n'est pas le cas, pour quatre
raisons :

1. **J2-33 (ablation) est manqué, et aucune décision écrite ne le couvre.** Il était manqué au premier contrôle, hors
   (a) et (b) de La lampe (décision 89 d). Les batteries l'ont envoyé au directeur (nuit 1, point 5). La décision 91 ne le
   cite nulle part : ni en (a), ni en (b), ni en (c), ni en (d). L'agrégat de la nuit 3 le rend encore `passe: false`,
   sur les parties de J2-32, sans ses variantes propres.
2. **La décision 91 (b) n'est pas faite entière, et sa dernière forme n'est pas contre-éprouvée.** Elle dit : « l'expert
   apprend `rendre`, les crans qui font des boucles, et le cran à l'Ouvrage ». Le rapport du lot écrit lui-même « les
   crans qui font des boucles : **non fait** » (lot-d91b.md, table « Fait » et majeur 1), et le propose au directeur pour
   la décision 91 (c). Cette proposition n'est pas une décision écrite. De plus, la contre-épreuve d91b a rendu
   « renvoyé » (dbaf5f6). Les corrections qui ont suivi (b9c8ec7, 4ba0478) n'ont pas été contre-éprouvées à leur tour.
3. **Deux règles de geste sont entrées dans j2 sans décision du directeur.** Le défaut mineur 4 de contre-d91a les
   relève :
   - l'Appel sur le sol d'un gisement au bord du corps (2c96fc3) ;
   - J2-55 et J2-57 mesurés à l'appui long pour toute structure du joueur (variante B, 851804e). La variante A laisse
     2 399 sur 2 400 au portrait.

   Le cahier n'a aucune décision 92 qui les confirme ou les retire.
4. **La pioche du § 1 et du § 5.6 n'est pas faite.** Le § 1 demande que chaque carte porte son revers écrit, ses
   chiffres d'arène, sa planche A/B et son aperçu. Or `piocheModele` (src/interface/hud.js, ligne 321) ne donne que `nom`
   et `fantome`, et `grep -rn revers src/interface` ne trouve rien. C'est le défaut 8 du premier contrôle. Aucune
   décision ne le traite ni ne le renvoie.

À ces quatre raisons s'ajoute un point de lettre, à trancher en une ligne. J2-63b (budget du pilote, au banc) n'est pas
nommé par la décision 90 (h), qui écrit « J2-61 à J2-63, J2-62b ». Il n'est couvert que par lecture ; dans le doute, il
est compté non couvert.

## Tests et vérification

| Commande | Résultat |
|---|---|
| `nice -n 19 npm test` (copie propre, 4ba0478) | **1 459 essais, 1 453 passent, 6 échouent**, 0 sauté, 0 todo ; 793,6 s sous charge. Les six échecs sont exactement la dette nommée (décisions 31 et 64 d) : n° 319 coupe de tronc contournée ; 320 vraie boucle ; 405 exploration clairsemée ; 407 et 408 famines du tiers lointain ; 1401 « trésor : à deux nutriments … base de non-régression prise à 05807ab ». L'intermittent R2 « aucun compilateur » n'est pas tombé. |
| Les six, rejoués seuls (`node --test --test-name-pattern=… tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs`) | 6 essais, 6 échouent, aucun autre ; 50,3 s sous charge |
| `nice -n 19 npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 182 fichiers, syntaxe correcte » |
| Vérification sur GitHub, run 48705969917 (ecf73be), journal relu par `gh api` | `# tests 1459`, `# pass 1453`, `# fail 6` ; les six « not ok » sont ceux de la dette nommée |

Le contrôleur n'a sauté, renommé ni retiré aucun essai. Il n'a modifié aucun fichier du dépôt hors de ce rapport. Sa seule
poussée hors de j2 est la fusion ecf73be sur `essais/moteurs-j2`, qui ne sera jamais fusionnée (décision 90 h).

## Rejeux du contrôleur

### J2-38

Commande : Scripté par `jouerScripte` (tools/automates/scriptes.mjs), graines 1 à 10, options par défaut. Script du
contrôleur `j238.mjs`, 91 s sous charge.

| Lieu | Gagnées | Tics de victoire | Seuil (J2-38, décision 87 c) |
|---|---|---|---|
| Éveil | 10/10 | 1 450, 1 530, 1 380, 1 790, 1 790, 1 590, 1 550, 1 530, 1 530, 1 490 | (hors J2-38) |
| Le détour | 10/10 | 6 290 pour toutes | évaluation du tic 6 290 |
| Premier contact | 10/10 | 4 020, 3 240, 2 940, 3 060, **3 420**, 3 120, 3 240, 2 940, 4 620, 2 940 | avant 6 000 |
| La lampe | 10/10 | 4 520, 4 820, 4 500, 4 600, 4 580, 5 060, 4 530, 4 470, 4 870, 4 590 | avant 6 000 |

**J2-38 tenu.** La graine 5 de Premier contact passe de 6 330 au premier contrôle à 3 420 (étape 4 bis, 1cf60c7). La nuit 3
donne aussi 10 sur 10 dans chaque lieu (agrégat relu, voir plus bas).

### Campagnes 1 à 3

Commande : `nice -n 19 node tools/journaux-j2.mjs --campagne --graine n`, 123 s sous charge. Les trois sorties sont
identiques octet pour octet (`cmp`) à tests/donnees/j2-campagne-g1, g2 et g3.json.

| Campagne | Éveil | Le détour | Premier contact (sort d'Azur porté) | La lampe |
|---|---|---|---|---|
| g1 | 1 410 | 6 290 | 6 380 (**eteinte**, Humeur −8) | 4 680 |
| g2 | 1 360 | 6 290 | 3 060 (devoree, −10) | 4 490 |
| g3 | 1 710 | 6 290 | 3 420 (devoree, −10) | perdue, plusDeCoeur (défaite connue, décision 89 g) |

En g1, Azur meurt sans merci : elle est maintenant portée « eteinte », et non plus « dévorée » comme au premier contrôle
(J2-53).

### Sauvegarde : le contre-exemple du premier contrôle, et quatre sauvegardes du contrôleur

Script du contrôleur `sauvegarde.mjs`, 146 s sous charge. Pour chaque cas :
1. la partie est rejouée par son journal ;
2. au tic t, `copierEtat`, puis le conteneur PLSM (`encoderPartie`), `decoderPartie` et `restaurerPartie` avec la queue
   du journal ;
3. puis 600 tics : la partie restaurée et la partie continue sont comparées **à chaque tic** par `empreintePartie`.

| Cas | Tic sauvé | Octets | Tics égaux | Empreinte au bout des 600 tics |
|---|---|---|---|---|
| Premier contact, j2-contact-g1 (contre-exemple du premier contrôle) | 2 700 | 391 814 | 600/600 | 2035429510 (restaurée = continue) |
| idem | 3 000 | 393 095 | 600/600 | 1378603135 (idem) |
| Le détour, j2-detour-g3 (après le premier prélèvement) | 5 143 | 228 029 | 600/600 | 3373918187 (idem) |
| Premier contact, j2-contact-g2 | 2 917 | 380 791 | 600/600 | 613636344 (idem) |
| La lampe, j2-lampe-g2 | 4 103 | 242 965 | 600/600 | 264641378 (idem) |
| Campagne j2-campagne-g2, Premier contact (état porté) | 2 461 | 391 860 | 600/600 | 4029805046 (idem) |

Au premier contrôle, les tics 2 700 et 3 000 rendaient 3165269432 et 356134084 au lieu de ces empreintes. **La
sauvegarde rend la partie.** L'essai J2-46 refondu (10 tics sur toute la partie dans chaque lieu, 10 sur une campagne)
passe dans npm test.

### J2-45 sur le code final

Le dernier run de `essais/moteurs-j2` avant ce contrôle était 48672978583 (48ebe62 = 2c96fc3 plus le workflow d'essai).
Relu par `gh api` : succès ; comparer-j2 donne `"parties": 21, "identiques": true, "ecarts": []` ; Chromium joue 4
parties en 269,4 s. Ce run précède la décision 91 (b), qui touche des modules du tic (lignes.js, extraction.js, coeur.js,
suivi.js, tableau.js : J2-43 b). Le contrôleur a donc fusionné j2 (4ba0478) dans `essais/moteurs-j2` (ecf73be ;
`git diff --stat 4ba0478 ecf73be` : `.github/workflows/essais-moteurs.yml` seul) et poussé.

Run **48705969850**, « Moteurs (essais) » : `success` sur ses 10 tâches. Journaux relus par `gh api`.

- **navigateurs-j2.** Chromium 131 (225,2 s), Firefox 132 (262,7 s) et WebKit 18.2 (80,9 s) jouent chacun les 4 parties
  de j2-campagne-g1. Chaque partie donne « chargements identiques, journal conforme, relecture … identique ». Les
  empreintes de fin sont 2023774043, 603235545, 1949507377 et 2334929952, les mêmes que dans le run 48672978583.
- **node-j2 22 et 24.** 21 lignes « conforme » chacun, aucune « DIFFÉRENTE ».
- **comparer-j2.** `"parties": 21`, secondes `[377,977 ; 313,164 ; 225,174 ; 262,716 ; 80,931]`, `"identiques": true`,
  `"ecarts": []`.

**J2-45 tenu**, dans la forme de la décision 91 (a) : une partie par lieu dans les navigateurs, tous les journaux sous
Node. Les durées sont celles des machines de GitHub.

### J2-51 (passage d'arène)

Commande : `nice -n 19 node tools/grandeurs.mjs --lieu <lieu> --graine g --comparer`, graines 1 à 10 des 4 lieux,
202 s sous charge. Ancrages : Éveil 57, Le détour 130, Premier contact 61, La lampe 50. **0 écart.**

### J2-53 (arène, 20 campagnes du Symbiote et 20 du Prédateur)

Commande : `nice -n 19 node tools/arene.mjs --critere J2-53 --lieu campagne --variante symbiote|predateur --graines 1-20`,
puis `--agreger`. L'arène de J2-53 n'avait pas été rejouée depuis la nuit 2, où la graine 1 du Symbiote écrivait « Elle
a dévoré la bleue ».

- Verdict de l'agrégat : `passe: true`, 0,090 heure-cœur sous charge.
- Symbiote : 13 campagnes finies sur 20. La graine 1 finit maintenant sur le sort « eteinte ». `avecDevor: []`.
- Prédateur : 13 finies. `avecEpargn: []`.
- Les 7 campagnes non finies, les mêmes graines dans les deux variantes : Premier contact perdu aux graines 4, 9, 10, 13
  et 19, Le détour à la graine 15, La lampe à la graine 3.

**J2-53 tenu**, dans npm test et à l'arène.

## Critères

« Batteries » renvoie à docs/v2/j2/batteries.md. Le contrôleur a relu ces relevés sans rejouer les parties. Il a refait
lui-même l'agrégat de la nuit 3 (`node tools/arene.mjs --agreger docs/v2/j2/batteries/n3-*.jsonl`), qui rend les mêmes
verdicts que la table « Nuit 3 ». Les colonnes « décision » citent le texte qui couvre un critère non tenu.

| Critère | État | Preuve |
|---|---|---|
| J2-01, J2-04, J2-05, J2-06, J2-08, J2-09, J2-10, J2-11 | tenu | npm test à 4ba0478, essais verts |
| J2-02 a | dette nommée | décision 74 |
| J2-02 b | tenu | nuit 3 : 11 épisodes, 0 figé |
| J2-03 | tenu (forme de la décision 91 b) | même souche : 128/240 [0,470 ; 0,595] et 111/240 [0,401 ; 0,526] (agrégat refait). C'est une course, sans contact ni merci. Le duel à souches 1 et 3 reste à 46 et 47 sur 100, « porter à 240 », et n'est pas jugé (décision 91 b). |
| J2-07 | renvoyé à la passe de conception (91 c, « ce qui manque encore après (b) ») | perte −0,288, −0,056, +0,128 |
| J2-12 a à f | tenu | npm test ; batteries (J2-12 a : 0 Boucle) |
| J2-12 g | au banc (91 d) | pas de fenêtre P12 |
| J2-13, J2-14, J2-15 | tenu | batteries (J2-15 dans la forme de la décision 89 c) ; npm test |
| J2-16, J2-17, J2-18 b, J2-22, J2-26, J2-32, J2-34 | renvoyé à la passe de conception (91 c, après (b)) | nuit 3 : Franc 0,01, Fort 0,03 ; (a) −0,315 ; 119 Boucles, vie médiane 140 ; α 3,441 ; cran 4 nulle part ; experts 72, 29, 89, 79 ; Ouvrage 0/100 |
| J2-18 a | renvoyé (91 c, nommé) | 0,621 |
| J2-19 a, b | tenu | a : 0,141 (agrégat refait) ; b : lot 0b |
| J2-20 | tenu | npm test |
| J2-21, J2-23 et J2-24, J2-25, J2-27, J2-28 f | renvoyé (91 c, nommés) | J2-23 tenu (0,588) ; J2-24 : Détour 0,725, Premier contact 0,354 ; les autres : batteries |
| J2-28 a à e, J2-29 | tenu | npm test |
| J2-30 | tenu (forme de la décision 50) | npm test |
| J2-31 | au banc (91 d) | temps mural au PC non mesuré |
| **J2-33** | **manqué, non couvert** | nuit 1 : une notion sur sept tient (seule Traiter) ; agrégat de la nuit 3 : `passe: false`. La décision 91 n'en dit rien. La décision 89 d ne couvre que (a) et (b) de La lampe. |
| J2-35, J2-40, J2-41 | renvoyé (91 c, nommés) | batteries |
| J2-36 | tenu | nuit 3 : 100, 82, 86, 80 ; garde-fou 10, 9, 9, 9 |
| J2-37 | tenu | npm test |
| J2-38 | **tenu** | rejeu du contrôleur, 40/40 ; nuit 3 : 10/10 partout |
| J2-39 | tenu | nuit 3 : 0/30 |
| J2-42 | tenu (publication) | agrégat : écart moyen 1,6·10⁻¹¹ S au Fort, seuil 0,1 |
| J2-43 a, c à g | au banc (91 d) | tous sous charge |
| J2-43 b | renvoyé (91 c, après (b)) | 620, 305,5, 556,6 octets par tic, pour des seuils de 12 à 17 octets par tic (85 200, 59 848, 66 896 octets sur 5 000 tics) |
| J2-44 | tenu | npm test, batteries |
| J2-45 | **tenu** | run 48705969850 sur ecf73be (code final) : 5 environnements identiques, journaux conformes, relectures identiques |
| J2-46 | **tenu** | npm test (essai refondu), plus 6 sauvegardes du contrôleur : 600 tics sur 600 égaux |
| J2-50, J2-52 | tenu | npm test |
| J2-51 | tenu | rejeu du contrôleur, 298 ancrages, 0 écart |
| J2-53 | tenu | npm test ; arène rejouée : `avecDevor: []`, `avecEpargn: []` |
| J2-54, J2-56 | tenu | npm test |
| J2-55, J2-57 | tenu, avec une règle de geste sans décision | npm test : 2 400 / 2 400 à l'appui long pour toute structure (variante B, 851804e) ; variante A, 2 399 / 2 400 au portrait (lot-d91a.md) ; défaut 3 ci-dessous |
| J2-58 | tenu | npm test (ECOURTEES vide, puce de 3 s au moins) |
| J2-60 | au banc (90 h) | au conteneur, contre-d91a : 4 lieux gagnés en 2 essais au plus, 139 joués et 120 inscrits au portrait. Le seuil « chaque geste inscrit » n'y tient pas. |
| J2-61, J2-62, J2-62b, J2-63 | au banc (90 h) | non mesurés au banc |
| J2-63b | au banc, **non nommé par 90 h** | 90 h écrit « J2-61 à J2-63, J2-62b » ; à confirmer par écrit |
| J2-70 à J2-79 | au banc (90 h) | dernières mesures du lot P : J2-70, 72, 73 (C4), 74, 75, 76, 77 et 78 manqués |
| J2-80 | renvoyé (91 c, après (b)) | Premier contact : Scripté 17/20, aléatoire 8/20 (agrégat refait) |
| Les six essais | dette nommée | décisions 31 et 64 d ; rejoués seuls, 6 échecs |

## Points du § 1

| Point | État |
|---|---|
| 1. Une campagne enchaîne les quatre lieux puis la pioche | tenu sous Node : campagnes g1 et g2 jusqu'à la pioche ; g3 perd La lampe, défaite connue (89 g). Tenu aussi aux navigateurs du run 48705969850 (campagne g1). Aperçu, PC, téléphone : au banc (90 h). |
| 2. Chaque lieu gagné par ses moyens, perdu par les siens ; [Rejouer] | **non tenu** : J2-32, J2-41 (renvoyés, 91 c) et **J2-33, non couvert** |
| 3. Sauvegarde rechargée au même tic, campagne comprise | **tenu** (J2-45, J2-46, six sauvegardes du contrôleur) |
| 4. Carnet des jours 1, 2, 3 et 5 ; la page 5 suit le sort d'Azur | **tenu** (J2-53, npm test et arène ; g1 « éteinte ») |
| 5. Carte de fin : l'allèle choisi et son prix | tenu (`ligneAttenteFin` : « En attente : … · son prix : 80 S au trésor de Carmin »). Le revers demandé par les § 4.6 et § 5.6 manque. La pioche (revers, chiffres d'arène, planche A/B, aperçu) n'est **pas faite**, sans décision (raison 4). |
| 6. Bandes de l'arène ; robot tactile au banc | bandes non tenues (J2-32, renvoyé 91 c) ; robot : au banc (90 h) |
| 7. Dette de la peau soldée | au banc (90 h : au plus tard à l'entrée du J4) |

## Défauts

1. **Bloquant (règle 91 e)** : J2-33 manqué sans décision écrite qui le couvre. Reproduction :
   `node tools/arene.mjs --agreger docs/v2/j2/batteries/n3-*.jsonl` donne `J2-33 … passe: false` ; batteries.md, nuit 1,
   « J2-33 Ablation » (cran 52/100, Poussée 44/100, Trancher 46/100, Morsure 13/100, Curiosité 188/240 défaites
   privées) ; aucune mention de J2-33 dans le § 0.26. Attendu : J2-33 renvoyé ou tranché par une décision écrite.
2. **Bloquant (règle 91 e)** : la décision 91 (b) n'est pas faite entière. « Les crans qui font des boucles » sont
   écrits non faits (lot-d91b.md), et les corrections d'après la contre-épreuve (b9c8ec7, 4ba0478) ne sont pas
   contre-éprouvées. Reproduction : `git log --oneline dbaf5f6..4ba0478` ne montre aucune contre-épreuve. Attendu : une
   décision qui renvoie ce point à la passe de conception, ou sa réalisation, puis une contre-épreuve des corrections.
3. **Majeur** : deux règles de geste sont dans j2 sans décision, l'Appel sur le sol d'un gisement au bord du corps et
   l'appui long pour la feuille de toute structure du joueur. Reproduction : `git show 2c96fc3`, `git show 851804e` ;
   contre-d91a.md, défaut 4. Attendu : une décision du directeur qui les confirme, ou leur retrait.
4. **Majeur** : les cartes de la pioche ne portent ni revers, ni chiffres d'arène, ni planche A/B, ni aperçu (§ 1,
   § 5.6), et la carte de fin n'a pas de revers (§ 4.6). Reproduction : `grep -n piocheModele -A9 src/interface/hud.js`
   et `grep -rn revers src/interface` (rien). Attendu : les cartes du § 5.6, ou une décision qui les renvoie.
5. **Mineur** : J2-63b n'est pas nommé par la décision 90 (h). Attendu : une ligne du directeur.
6. **Mineurs, hérités de contre-d91a et non corrigés** :
   - la mutation de signe de `procheVivante` n'est prise par aucun essai : `grep -n "84" tests/controle-j2.test.mjs`
     ne trouve pas le tracé en x = 84 demandé ;
   - lot-d91a.md, ligne 204, cite toujours `node tools/arene-j2.mjs --critere J2-38 --graines 1-20`, qui n'écrit rien ;
   - src/jeu/sauvegarde.js, lignes 27 et 28, dit encore « versionEtat = 2 ».

## Restes et points au directeur

1. **Ce qu'il faut pour fermer** : une décision écrite sur J2-33, sur « les crans qui font des boucles » de 91 (b), sur
   les deux règles de geste, sur la pioche du § 5.6, et une ligne pour J2-63b. Puis une contre-épreuve des corrections
   d91b. Rien d'autre ne manque à la règle 91 (e) : la sauvegarde, J2-45 et J2-38 tiennent sur le code final.
2. **Proposition du contrôleur, à trancher par le directeur** :
   - J2-33 rejoint la passe de conception (91 c), avec J2-41, dont il partage la cause : cran, Poussée et Morsure ne sont
     pas nécessaires sur les données d'aujourd'hui ;
   - les crans qui font des boucles rejoignent J2-16, J2-18 b et J2-34, comme le propose lot-d91b.md (point 7) ;
   - la pioche du § 5.6 est faite au J2 (interface seule, sans donnée de lieu), ou renvoyée par écrit avec la carte de
     fin.
3. **Dette nommée inchangée** : les six essais (décisions 31 et 64 d), J2-02 a (décision 74), (a) et (b) de La lampe
   (décision 89 d).
4. **Au banc** (décisions 90 h et 91 d) : J2-12 g, J2-31, J2-43 a et c à g, J2-60 à J2-63, J2-62b, J2-70 à J2-79 (et
   J2-63b, voir le défaut 5), au plus tard à l'entrée du J4.
5. **Renvoyés à la passe de conception de l'acte I** (91 c) : J2-07, J2-16, J2-17, J2-18 a et b, J2-21, J2-22, J2-23 et
   J2-24, J2-25, J2-26, J2-27, J2-28 f, J2-32, J2-34, J2-35, J2-40, J2-41, J2-43 b, J2-80, mesures publiées dans
   batteries.md (nuit 3).

## Ce qui a servi

Les scripts du contrôleur sont dans le bloc-notes de la session, non commis :
- `c2/j238.mjs` : J2-38 ;
- `c2/sauvegarde.mjs` : les six sauvegardes ;
- `c2/j251.sh` : J2-51.

Toutes les autres commandes sont citées plus haut. La branche `essais/moteurs-j2` porte la fusion ecf73be (run
48705969850).
