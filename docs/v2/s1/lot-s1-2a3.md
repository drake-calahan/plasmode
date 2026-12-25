# Tâche S1-2a3 du sprint S1 : un Relier tient tant qu'on le tient, un cœur affamé va où on lui dit (logique)

Décision 164, points (f) et (g), du cahier du J3 (§ 0.46). Base : `j3` = 1cba65ad. Essais d'abord, vus échouer, puis code. Toutes les mesures sont prises
**sous charge** (4 cœurs partagés, `nice -n 19`) ; les tics n'en dépendent pas. **Pas d'écran ici** : S1-2c2.

**En bref.** Les deux règles sont faites. **Relier (f) tient tous ses critères**, réunis comme la décision le demande ; à Premier contact seul, le passage tient
6 fois sur 9. **Le cœur affamé (g) tient les siens, sauf un** : pressé par Azur, il se dégage en 6 s dans 75 % des cas, pour 80 % demandés. « Ou
éloigne-le » ne revient donc pas à la ligne du sort, comme la décision le prévoit. Rien n'a été recalé ; une ligne de plus le porterait à 78 sur 78 (§ 7, 1).

**Après la contre-épreuve et la décision 165, ce dernier point est tenu : 77 sur 77.** Voir le § 9 ; les § 1 à 8 restent ceux du premier rendu, sauf les passages
marqués « corrigé, § 9 ».

## 1. Fait

### 1.1 Relier tient tant qu'on le tient (164 f)

- **La jonction garde l'ordre.** L'épingle et son jeton restent ; l'état porte `tenu` (0 en poussée, 1 une fois ouvert). `relie` se publie au même tic qu'avant.
- **Le passage tient.** Les veines de ses cellules descendent 4 fois moins vite (la règle et le facteur de Tenir), sur ses seules cellules ; une cellule qui meurt attire de
  nouveau et se repousse ; tenu, l'ordre ne s'use plus.
- **[Lever]** rend l'Appel (verrou de 6 s, comme tout Appel levé) et le passage redevient une veine comme une autre.
- **Coupé par une rivale**, le passage se refait de ce qui est poussé ; `tenu` revient à 0, et `relie` se publie de nouveau à la jonction suivante.
- **« Déjà reliés de près »** : refusé quand le chemin par le corps n'est pas plus long que le passage. `DETOUR_MIN` vaut 1 dans la règle et dans l'aperçu ; à égalité, on refuse.
- **La trame** : colonne `OR_TENU` du champ 50 (la case du dernier jalon, libre pour un Relier), `OR_RESTE` à −1 une fois tenu, `relie` avec son second nombre à 1.
- **Les deux bouts dans la Poussée** : déjà faits par les corrections de S1-2a2 (bd3dd915) ; l'essai et la mutation M5 passent sur ce code.
- **Les autres variantes** (règle nue, 1, 3 et 4) restent dans la sonde, hors du jeu.

### 1.2 Un cœur affamé va où on lui dit, gratuitement (164 g)

- **La condition est celle de la marche**, lue par une seule fonction, `pasGratuit` (`coeur.js`) : le cœur du joueur, un lieu sans `coeurFixe`, une faim de 3 pouls. La
  faim est lue sur la cellule que le cœur **quitte**, comptée comme la marche la compte à la fin du pouls : au pouls où elle atteint 3, le pas est gratuit ; nourri là où il est, il paie.
  La marche la recompte ensuite sur la cellule où il arrive : un pas qui mène lui-même au sucre est donc gratuit, et la faim finit là (corrigé, § 9, m2).
- **Le rythme est celui de la marche** : un pas par pouls (6 s), trésor vide ou non.
- **Le prix revient dès que la faim cesse** : 2 S par pas, un pas par seconde (J3-83).
- **L'aperçu lit la même fonction** : coût 0 dans le champ 45 tant que le cœur a faim. La feuille du cœur l'écrit déjà : « coût 0 S ».
- **Les lieux `coeurFixe`** (Éveil, Détour, La lampe) et les rivales ne changent pas.

Documents : `docs/v2/modele.md` (§ 3.9 Déplacer le cœur, § 3.10 Relier, tableaux des commandes et des événements), `docs/v2/trame.md` (champs 45 et 50, événement 64).

## 2. Non fait

- Aucun geste, aucun dessin, aucun texte : S1-2c2.
- « Ou éloigne-le » ne revient pas à la ligne du sort (§ 3.2) : aucun mot de l'écran n'est changé.
- Le Scripté de Premier contact borne encore ses ordres de cœur à ce que son trésor paie (décision 158 e, un essai fixe ce choix). Ce n'est plus nécessaire ; je n'y ai pas touché.
- L'Expert des lieux de l'acte II compte encore 2 S par pas dans ses estimations, faim ou non (`src/jeu/automates/expert.js`).

## 3. Mesures

Toutes **sous charge**. Relevés : `docs/v2/s1/releves/s2a3-*.jsonl`.

### 3.1 Relier (164 f)

| Critère | Seuil | Valeur | Verdict | Commande |
|---|---|---|---|---|
| Passage encore ouvert 90 s après la jonction | 8 sur 10 au moins | **45 sur 49 (91,8 %)** ; Détour 39 sur 40, Premier contact 6 sur 9 | **tenu**, réuni | `node tools/sondes/relier-s1.mjs --tenue --lieux detour,contact --graines 1-10` |
| Coupure du flocon riche, joueur sans parade | − 25 % (médiane) | **408 → 96,5 tics (− 76,3 %)** | **tenu** | `node tools/sondes/relier-s1.mjs --utilite --bras sans,regle --sans-parade --graines 1-20` |
| Dépense de S, le même joueur | en hausse (médiane) | **1 570 → 1 600 S** ; écart médian des 19 paires comparables : − 42 S (corrigé, § 9, m4) | **tenu** à la lettre, fragile | la même |
| Victoires perdues, lien levé 30 s après le prélèvement | 1 sur 20 au plus | **0** (19 et 19 victoires) | **tenu** | la même |
| S1-20 au Détour, jugé sur la durée de coupure | la métrique change de plus de 5 % | − 76,3 % | **tenu** | la même |
| Le dédale : cas utiles acceptés à 1 fois | 1 sur 10 au moins | **88 sur 236 (37 %)** ; 3 sur 248 à 2 fois | **tenu : l'ordre y reste ouvert** | `node tools/sondes/relier-s1.mjs --longueurs --lieux dedale --graines 1-10` |
| Avec la parade du Scripté | rien n'est exigé | coupure 5 → 0 tic ; dépense 2 178,5 → 2 012 S ; 20 et 20 victoires | pour information | la première, sans `--sans-parade` |

- **À Premier contact, le passage tient 6 fois sur 9**, sous le seuil si on le juge seul. Les trois autres : un corps affamé (faim de 23 à 38 pouls, graine 7) dont le passage meurt et se
  repousse sans fin ; un bout mort avec tout son bras (graine 8), qui fait tomber l'ordre et rend l'Appel ; un passage mort au tic 1 200 (graine 10). Le flux n'y suffit plus à rien.
- **La boucle, elle, n'est fermée que 23 fois sur 49** : l'ancien bras lâche, comme prévu. L'écran ne doit donc jamais dire « Boucle fermée ».
- **La dépense : tenue à la lettre, pas dans l'ensemble.** La médiane des vingt parties monte de 30 S ; mais partie par partie, elle monte 7 fois, baisse 10 fois, ne bouge pas 2 fois, et l'écart médian
  est de − 42 S (corrigé, § 9, m4 : la graine 14, perdue avant la mesure dans les deux bras, n'a pas de dépense). Un Relier ne coûte donc pas plus de S en général ; ce qu'il coûte, c'est un Appel.
- **La coupure baisse dans 11 parties, monte dans 6, ne bouge pas dans 3** (aucun Relier posé). La pire : graine 1, de 10 à 547 tics.
- **Le dédale.** Un cas est accepté si un couple de bouts passe la règle **telle que la sonde la refait** : 20 cellules au plus, et un corps plus long que le passage, sans déplacer les bouts
  comme `jugerRelier` le fait (corrigé, § 9, m4 : par la vraie règle, 57 % aux graines 1 à 4). C'est la mesure de S1-2a2. En ne lisant que le
  passage le plus court de chaque cas, on trouverait 9 sur 236 (3,8 %) : le joueur doit alors écarter ses bouts de la rupture, ce que l'aperçu lui montrera.

### 3.2 Le cœur affamé (164 g)

| Critère | Seuil | Valeur | Verdict | Commande |
|---|---|---|---|---|
| Pas du cœur, sans et avec l'ordre, 3 000 tics, les cellules de la contre-épreuve | au moins autant avec | 9 → **25**, 15 → **27**, 18 → **27**, 14 → **20**, 19 → **23** (graines 1 à 5) | **tenu**, 5 sur 5 | `node tools/sondes/coeur-affame-s1.mjs --graines 1-5` |
| Cœur pressé et affamé, dégagé en 6 s | 8 sur 10 au moins | **58 sur 77 (75,3 %)** ; siège 36 sur 46, annonce 22 sur 31 | **manqué** : les mots ne reviennent pas | `node tools/sondes/coeur-presse-s1.mjs --graines 1-10 --joueurs attendre,attendre3,vivres,trancher,assaut --expose` |
| Table 162-1, 20 graines | attendre 2 au plus, attendre3 5 au plus, vivres 12, trancher 10, assaut 10 au moins | **1, 4, 19, 13, 11** ; les 100 parties identiques, ligne à ligne, à celles de S1-2a2 | **tenue** | `node tools/sondes/plans-contact.mjs --graines 1-20` |
| Politique d'écran à Premier contact | 19 sur 20 au moins | **20 sur 20**, les 20 parties identiques au relevé de la décision 162 | **tenu** | `node tools/sondes/merci-contact-v1.mjs --graines 1-20 --joueurs ecran --json` |
| J2-38 | 10 sur 10 | **10 sur 10** à l'Éveil, au Détour, à Premier contact et à La lampe | **tenu** | `node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10` ; l'Éveil : `node tools/sondes/j238-eveil.mjs 1 10` |
| La lampe | 10 sur 10 | **10 sur 10** | **tenu** | la même, `--lieu lampe` |
| Lieux `coeurFixe` inchangés à l'octet | mêmes tics, mêmes empreintes | **0 écart sur 30 parties** (Éveil, Détour, La lampe : issue, tic, cellules, empreinte) | **tenu** | les mêmes, comparées aux relevés `s2a1-j2-38-eveil`, `s2a2-j2-38-detour` et `s2a2-j2-38-lampe` |
| Le dédale (J3-68) | 10 sur 10 | **10 sur 10**, médiane 5 550 tics, la plus longue 5 950 | **tenu** | `node tools/verif-dedale.mjs --variante complet --graines 1-10`, puis `node tools/verif-j3.mjs --verdict dedale <relevé>` |
| La Route au dédale (S1-17) | 5 % de retard, 4 Appels au plus | sortie au tic **4 560** contre 4 715 (− 3,3 %), **2 Appels**, 0 refus, 10 sur 10 | **tenu** | la même avec `--variante route`, puis `--route <les deux relevés>` |

**Ce qui manque au cœur pressé, c'est le rythme, pas le prix.** Un pas gratuit attend la fin du pouls, jusqu'à 6 s : tout le délai du critère. Dégagés quand le premier pas tombe dans les
3 s : 38 sur 45 (84 %) ; plus tard : 20 sur 32 (62 %). L'ordre aide pourtant : sans lui, 45 sur 77 dégagés et 26 cœurs perdus ; avec lui, 58 et 11.

**Un cœur affamé et riche va maintenant plus lentement qu'avant.** La décision dit « au rythme de cette marche », sans exception : avec 40 S au trésor, il se dégage 57 fois sur 77 ; à un pas par
seconde, payé 2 S, S1-2a2 mesurait 86 sur 86. C'est la seule perte de cette règle ; la proposition du § 7 (1) la supprime.

**Les parties qui changent.** Au dédale, **les dix** : la marche de faim y est ouverte et son Scripté donne des ordres de cœur ; elles finissent de 290 tics plus tôt à 170 plus tard. À
Premier contact, une seule des dix de J2-38 (graine 10) : même victoire, au même tic, une autre empreinte. **Aucune relivraison** : J3-110 ne rouvre un lieu que si ses données changent, et
aucune n'a changé.

**La mise en scène n'est pas la même partie qu'à S1-2a2.** Elle est construite de même, mais la sonde doit taire la faim du cœur au tic où elle lui avance un pas (sinon ce pas-là serait gratuit et lent) ;
les parties divergent alors : 80 instants, dont 14 communs aux 87 d'avant.

## 4. Essais et mutations

| Point | Essais, commis seuls | Vus en échec à leur commit | Essais → code |
|---|---|---|---|
| (f) règle, trame, aperçu | `tests/relier-s1.test.mjs` | 10 échecs sur 27 (« la jonction faite… », « une cellule du passage tenu meurt… », « la descente… », champ 50…) | 97fa9032 → 6ba12dc6 |
| (f) allocation d'un Relier tenu (S1-13) | `tests/alloc-s1.test.mjs` | 1 sur 1 : l'épingle part à la jonction, 56 appels mesurés avec elle pour 1 000 attendus | le même |
| (f) la sonde | `tests/sondes-s1.test.mjs`, fumées `relier-s1` | 4 sur 5 (la cinquième, les coupes serrées, n'a pas changé) | 97fa9032 → f6d5ae93 |
| (g) la règle | `tests/deplacer-coeur.test.mjs` | 4 sur 11, les quatre « 164 g » | 4b2985f9 → 69b8bbe9 |
| (g) l'acte I et l'aperçu | `tests/deplacer-acte1.test.mjs`, `tests/fantome-acte2.test.mjs` | 2 sur 2 | le même |
| (g) les sondes, les mutations | `tests/sondes-s1.test.mjs` | 3 sur 3 | 4b2985f9 → 1de67b16, ebfb37be |
| nés des mutations B3 et G8 | `tests/relier-s1.test.mjs`, `tests/deplacer-coeur.test.mjs` | nés verts ; 1 échec chacun sous sa mutation | 5272cbe7, 84ae2f13 |

**Essais refondus**, chacun avec sa forme d'avant et la décision 164 : dans `relier-s1`, ceux qui fixaient l'épingle partie et le jeton libre à la jonction, et le refus à 2 fois ; dans `sondes-s1`, les
bras de la sonde, `tient` sur les boucles, l'ordre repris par la sonde ; dans `deplacer-coeur` (J3-83) et `deplacer-acte1` (158 e), la scène d'un cœur au trésor vide, dont la faim est maintenant fermée par
son seuil pour garder ce que l'essai vérifie : un cœur sans faim attend d'avoir 2 S.

**Deux de plus, trouvés par la CI** (run 51671898901, vus en échec là) : des relevés de parties du dédale que le pas gratuit change, refondus dans b10dd8f3.
- J3-98 (`carnet-acte2`) : le corps de la graine 2 atteint le cul-de-sac au tic **4 639**, 5 159 avant. C'est la date d'un événement d'une partie, relue sur l'événement brut à la ligne suivante ; pas un seuil.
- J3-90 (`donnees-lus`) : l'essai demande 20 décisions au moins pour que la comparaison dise quelque chose. Le Scripté redonne l'ordre quand son cœur atteint sa cible ; affamé, le cœur l'atteint moins
  souvent, et la graine 1 n'en compte plus que **11**. **Le seuil ne bouge pas** : la graine 2 (12 décisions) se joue en plus, sous les mêmes vérifications, et il se lit sur les deux.

**Mutations** : `tools/sondes/mutations-s2a3.mjs`, **31, toutes prises**. Deux survivaient d'abord, B3 (le passage par le corps repasse par une de ses cellules) et G8 (deux pas de cœur au même tic) ; deux
essais de plus, verts sur le code et vus en échec sous elles (5272cbe7, 84ae2f13), les prennent. Le titre du commit ebfb37be dit 32 : c'est 31. Les outils d'avant dont une ligne visée a changé sont à jour et les
mutations touchées rejouées, toutes prises : `mutations-s2a2` (P4, S1, S2, S6, S7, S9, S11, A2, X11, X12, M1), `mutations-i2` (F2), `mutations-l1` (D83b, D83e). `--verifier` : code 0 pour tous les outils.

**Un piège corrigé.** La sonde d'allocation trouvait 288 octets quand une cellule du passage tenu meurt : du code jamais encore chaud, pas une allocation de la règle. L'essai chauffe ce chemin avant de mesurer ; 0 octet ensuite.

## 5. La suite complète

- **ebfb37be** (tout le code), run 51671898901 : 3 213 essais, 3 205 réussis, 8 échecs. Six sont la dette nommée ; les deux autres sont les relevés du dédale ci-dessus, refondus depuis.
- **970f38d0** (les derniers essais ; après lui, des documents seuls), run 51680526511 : **3 215 essais, 3 209 réussis, 6 échecs : la dette nommée, et rien d'autre**. Aucun intermittent n'a paru.

## 6. Écarts et choix

1. **« Le même rythme » appliqué à la lettre**, même pour un cœur au trésor plein (§ 3.2).
2. **Deux conditions de la marche ne sont pas reprises** : « aucune rivale à 6 cellules » et « l'organisme absorbe ». Elles retiennent le choix autonome du cœur, elles ne disent pas sa faim ; les reprendre
   aurait remis à 2 S le pas d'un cœur pressé, le cas même que (g) veut sauver.
3. **Un pas gratuit qui arrive** laisse l'ordre actif jusqu'à la seconde suivante : sinon la marche ajouterait un second pas au même tic.
4. **Un bout qui meurt avec tout son bras fait tomber l'ordre** (`relierTombe`, cause 1) et rend l'Appel, même tenu : il n'y a plus rien à relier.
5. **Un passage tenu refait à plus de 20 cellules tombe** (cause 3), comme en poussée.
6. **`relie` se publie de nouveau** quand un passage coupé est rouvert.
7. **La colonne `OR_TENU` reprend la case du dernier jalon** (−1 avant pour un Relier) : le champ 50 garde sa taille.
8. **Le masque de descente se pose aussi au Détour et au Dédale**, qui ouvrent Relier sans Tenir. Sans Relier tenu, les parties n'y changent pas : dix du Détour (§ 3.2) et dix du
   Dédale, jouées sur f6d5ae93, le code de (f) seul, sont identiques aux relevés de S1-2a2. Le Dédale change donc par (g) seul.
9. **Une Poussée vers un Relier tenu et plein reste acceptée** : ses cellules n'attirent plus rien, elle ne sert à rien. L'écran peut la griser (§ 8).

## 7. Au directeur

1. **Un cœur pressé et affamé : 75 % au lieu de 80 %. À trancher.** Je propose : *quand un autre corps est à 6 cellules ou moins de lui, ses pas gratuits vont d'un par seconde.* C'est la condition même qui retient déjà sa
   marche de faim (`corpsEtranger`) : là, aucun rythme de marche ne vaut. Une ligne change dans `avancerDeplacements` (`coeur.js`) :
   `if (gratuit ? monde.tic % pasFaim !== pasFaim - 1 && corpsEtranger(monde, c, id) === 0 : …) continue;`
   Mesurée dans une copie jetable, sous charge, par les commandes du § 3.2 : **78 sur 78 dégagés, aucun perdu** (relevé `s2a3-coeur-presse-proposition.jsonl`) ; les cinq graines du cœur affamé tenues, mêmes pas ;
   J2-38 à Premier contact et les dix parties du dédale identiques. Reste à rejouer avant de l'adopter : la table 162-1 et la politique d'écran. L'aperçu devrait alors dire le rythme, qui n'est plus lisible du seul
   coût 0. Si vous l'acceptez, « ou éloigne-le » peut revenir à la ligne du sort.
2. **La dépense du Relier** : le critère, écrit sur les médianes, est tenu de 30 S ; en écarts appariés il serait manqué (− 42 S ; corrigé, § 9, m4). Si le but était « il faut que ce choix coûte », c'est l'Appel gardé qui coûte, et
   c'est vrai à chaque fois. Je propose de ne plus juger la dépense.
3. **Premier contact seul** : 6 passages sur 9 tiennent. Les corps y ont faim. Rien à changer selon moi ; le mot de l'écran, « il tient tant que cet Appel y reste », y est faux une fois sur trois.
   Il faut donc que l'écran dise la chute (`relierTombe`) et le passage qui se repousse (§ 8).
4. **Le Scripté et l'Expert** comptent encore 2 S par pas pour un cœur affamé (§ 2). À corriger si vous voulez que les automates profitent de la règle ; cela changerait leurs parties.

5. **La seconde contre-épreuve de S1-2a2** (`contre-s1-2a2-b.md`, tenue) est arrivée quand cette tâche était finie. Ses deux mineurs, lus et non traités ici, sont proposés aux corrections de S1-2a3 : n1, une copie
   réemployée garde les champs d'une autre épingle, plus fréquent maintenant qu'un Relier garde la sienne, sans effet sur le jeu ; n2, cinq gardes sans essai (Y1, Y4, Y6, Y7, Y10).

## 8. Pour S1-2c2 (l'écran)

- **Relier, l'état.** Champ 50, ligne d'ordre 7 : `OR_TENU` = 1, « Passage ouvert : il tient tant que cet Appel y reste » ; 0, il se pousse (`OR_JALON` cellules sur `OR_NB_JALONS`). `OR_TENU` = 1 avec `OR_JALON` sous `OR_NB_JALONS` :
  des cellules sont mortes et se repoussent. `OR_RESTE` vaut −1 une fois tenu : pas de compte d'usure à montrer.
- **L'Appel reste pris** après la jonction : le compte des Appels libres ne remonte qu'à [Lever]. À dire là où l'Appel se compte.
- **[Lever]** (`rappeler`) : l'Appel revient 6 s plus tard ; le passage n'est plus tenu.
- **Événements.** `relie` (64) : le passage est ouvert, son Appel reste ; il peut revenir après une coupe. `relierTombe` (65) : l'Appel est rendu, avec sa cause.
- **Aperçu** : `apercuRelier` refuse maintenant « de près » à égalité et au-dessous ; même forme qu'avant.
- **Jamais « Boucle fermée »** : l'ancien bras meurt plus d'une fois sur deux.
- **Déplacer un cœur affamé** : champ 45, coût 0 avec des pas = gratuit, **un pas toutes les 6 s** ; coût non nul = 2 S et un pas par seconde. L'aperçu dit le prix au moment du geste ; il peut changer en route,
  dès que le cœur est rassasié. La feuille dit déjà « coût 0 S » ; elle ne dit pas la durée : 27 pas affamés, le flocon de l'est, font 2 min 42.
- **« Ton cœur a faim ici : déplace-le vers le flocon de l'est »** : vrai maintenant à Premier contact ; ne la dire que si l'aperçu vers une cellule de ce flocon passe (code 6, raison 0). **Pas à La lampe** : le cœur y reste en
  place (`coeurFixe`) et ses pas coûtent 2 S. L'Éveil et le Détour n'ouvrent pas ce geste.
- **La ligne du sort** garde « Dégage-le : tranche à la Lame ce qui le presse », sans « ou éloigne-le ».
- **Une Poussée vers un Relier tenu et plein** ne sert à rien : à griser.

## 9. Corrections après contre-épreuve

Contre-épreuve : `contre-s1-2a3.md` (renvoyé, pour D1). Décisions 165 (e), (f), (g), (h) et 168 (f), (g) du cahier du J3 (§ 0.47 et § 0.50). Base : `j3` = 9ea21ef9. Chaque défaut a été rejoué
avant d'être touché ; toutes les mesures sont prises **sous charge**.

**En bref.** D1 est corrigé : un cœur pressé et affamé se dégage **77 fois sur 77** (58 avant). m1, m2, m3, m5, n1, n2 et l'outil sont corrigés. De m4, deux chiffres sont corrigés ; le troisième était juste.

### 9.1 Défaut par défaut

| Défaut | Rejoué | Correction | Preuve |
|---|---|---|---|
| **D1** (majeur), pressé et affamé | 58 sur 77 à 9ea21ef9 | 165 (e) : `coeurPresse` et `rythmePas` (`coeur.js`), lus par la règle et par l'aperçu. Affamé et pressé, un pas gratuit par seconde ; affamé seul, la marche ; pressé sans faim, il paie | § 9.2 ; essais 11c6dad3, 6 échecs, puis code f0a605bc, 0 |
| **m1**, six gardes sans essai | à 9ea21ef9, Z5, Z6, Z8 survivent à `relier-s1`, Z7, Z10, Z11 aux trois fichiers du cœur | un essai pour chacune | 70c80473 (Z5, Z6, Z8) et 11c6dad3 (Z7, Z10, Z11) ; chacune prise |
| **n2**, cinq gardes sans essai | à 9ea21ef9, Y1, Y4, Y6, Y7, Y10 survivent à `relier-s1` | un essai pour chacune | 70c80473 ; chacune prise |
| **n1**, une copie garde les champs d'une autre épingle | l'Appel de la jumelle garde `chemin`, `tenu`, `x2`, `y2` | `copierDansValeur` (`monde.js`) : un objet qui a un champ que sa source n'a pas est remplacé par une copie neuve | essai 546de179, vu échouer ; code 39f333d8 ; essais d'allocation, 34 sur 34 |
| **m2**, le pas gratuit qui mène au sucre | la faim se lit au départ, se compte à l'arrivée | la règle ne change pas ; `modele.md` § 3.9, `trame.md` et le § 1.2 le disent | f0a605bc ; essai « 164 g, m2 » (11c6dad3), pris par Z10 |
| **m3**, le relevé de tenue n'est pas celui de la tête | oui : deux lignes de trop, Premier contact, graine 4 | relevé refait à f0a605bc | 85 poses, 18 usées ; aucun critère ne change : 45 sur 49 |
| **m4**, l'écart médian de dépense | − 42 S sur les 19 paires qui ont une mesure | § 3.1 et § 7 (2) | relu sur `s2a3-utilite.jsonl` : monte 7, baisse 10, égale 2 |
| **m4**, « passe toute la règle » | 17 sur 29 par le couple de la sonde, 50 sur 88 (57 %) en essayant une cellule sur deux | § 3.1 | `jugerRelier` sur les graines 1 à 4 du Dédale, 88 cas |
| **m4**, « 80 instants dont 14 communs aux 87 » | **non reproduit** | aucune : le § 3.2 est juste | § 9.4 |
| **m5**, la fusion poussée avec ses marqueurs | la violation « fusion » de 37d0de04 | inscrite à `EXCEPTIONS_TACHES` par la décision 168 (g) | essais 3eb7e573 et 428ee464, vus échouer ; code 7a353bb5 |
| **165 (h)**, l'outil | 14 lignes « contre-épreuve » | `verif-j3 --taches` lit la dernière contre-épreuve d'une tâche ; « corrections (…) » est une mention, non un code | les mêmes ; 14 → 6, les six de S1-1, anciennes ; 73 violations en tout avant, 64 après, aucune de cette tâche |

### 9.2 Mesures

| Critère | Seuil | Avant | Après | Verdict |
|---|---|---|---|---|
| **165-2**, cœur pressé et affamé dégagé en 6 s | 8 sur 10 | 58 sur 77 ; siège 36 sur 46, annonce 22 sur 31 ; 11 cœurs perdus | **77 sur 77** ; 46 sur 46, 31 sur 31 ; 0 perdu | **tenu** |
| Table 162-1, 20 graines : attendre, attendre3, vivres, trancher, assaut | 2 et 5 au plus ; 12, 10, 10 au moins | 1, 4, 19, 13, 11 | **1, 4, 19, 13, 11** ; les 100 parties identiques | **tenue** |
| Politique d'écran à Premier contact | 19 sur 20 | 20 sur 20 | **20 sur 20**, parties identiques | **tenu** |
| J2-38, Éveil, Détour, La lampe | 10 sur 10 | 10 sur 10 | **10 sur 10** chacun, les 30 parties identiques | **tenu** |
| J2-38, Premier contact | 10 sur 10 | 10 sur 10 | **10 sur 10**, parties identiques | **tenu** |
| Lieux `coeurFixe`, à l'octet | 0 écart | 0 sur 30 | **0 écart sur 30 parties** | **tenu** |
| Cœur affamé, cinq graines (164 g) | au moins autant de pas avec l'ordre | 25, 27, 27, 20, 23 | les mêmes, 16 lignes identiques | **tenu** |
| Tenue d'un passage (164 f) | 8 sur 10 | 45 sur 49 | **45 sur 49** | **tenu** |
| Dédale, complet et Route | 10 sur 10 ; 5 % de retard | 10 sur 10 ; 4 560 contre 4 715 | **10 sur 10**, médiane 5 550 ; 4 560 contre 4 715, 2 Appels ; les 20 parties identiques | **tenu** |

Les commandes sont celles des § 3.1 et § 3.2. Relevés : `s2a3b-coeur-presse.jsonl`, `s2a3-tenue.jsonl` (refait) et `s2a3b-coeur-presse-publiee.jsonl` (§ 9.6). « Identique » : mêmes lignes que les
relevés `s2a3-*`, durées ôtées ; ceux-là restent donc les bons. Pris à f0a605bc (la règle). n1 a changé la copie des parties depuis : J2-38 à Premier contact et la Route au dédale, rejoués à
5cd3ef42, le dernier code, sont identiques.

- **Le dégagement prend 3 s au plus** (30 tics) dans les 77 cas. Avec un trésor plein, 76 sur 77 : la seule perte du § 3.2, un cœur affamé et riche plus lent qu'avant, a disparu.
- **Sans ordre, rien ne change** : 45 dégagés sur 77, comme avant. C'est bien l'ordre du joueur qui sauve le cœur.

### 9.3 Essais et mutations

| Point | Essais → code | Vus en échec |
|---|---|---|
| 165 (e), la règle et l'aperçu | 11c6dad3 → f0a605bc | 3 dans `deplacer-coeur`, 3 dans `fantome-acte2` |
| m1, n2 | 70c80473 et 11c6dad3 | nés verts : le code était juste ; chacun vu en échec sous sa mutation. Celui de Z11 dit aussi le rythme : il est de ceux qui échouaient |
| n1 | 546de179 → 39f333d8 | 1 dans `relier-s1` |
| 165 (h), 168 (g) | 3eb7e573, 428ee464 → 7a353bb5 | 3 sur 28 dans `verif-j3` |
| les sondes | a1b7a93e → 76808067 | 1 dans `sondes-s1` (corrigé en S1-2c2, décision 169 c, n3' : ce rapport disait 2 ; l'autre, la fumée de `coeur-presse`, n'échoue qu'avec les `coeur.js` et `fantome.js` d'avant f0a605bc) |

**Refondus**, chacun avec sa forme d'avant et sa décision : dans `fantome-acte2`, J3-96 (a) et « 164 g », dont la colonne y du champ 45 valait 0 et dit maintenant les tics par pas (165 e) ; dans
`verif-j3`, l'essai qui énumère la table des exceptions (168 g).

**Mutations** : `tools/sondes/mutations-s2a3.mjs`, **54, toutes prises** : les 31 d'avant et 23 neuves (P1 à P9, V3, V4, les six de m1, les cinq de n2, N1). Le titre du commit 76808067 dit 24 : c'est 23.
- P7 (la pression sur le cœur d'une autre rivale fait courir celui du joueur) survivait d'abord : un cas de plus à l'essai du sort annoncé la prend (74342de2, né vert, vu en échec sous elle).
- Sept mutations de l'outil `--taches`, jouées à la main (la mention lue comme un code, la première contre-épreuve tenue au lieu de la dernière, l'entrée 37d0de0 ôtée ou sous une autre règle…) : toutes prises.
- Les outils d'avant qui visent ces lignes : `mutations-l1` (D83a à D83e) et `mutations-i2` (F2, F5), rejoués et pris. D83d survivait : elle appelait la règle aussi au tic ≡ 4, ce qui n'a plus d'effet
  depuis que le rythme se vérifie dans la règle ; elle joue maintenant deux passages au même tic (5cd3ef42). `--verifier` : code 0 pour tous les outils de mutations.

### 9.4 Refusé : les 80 instants

La contre-épreuve compte 82 instants, 16 communs et 89 avant. Rejoué des mêmes relevés, avec la clé joueur, graine, moment et tic : **80, 14 et 87**, comme écrit au § 3.2. La copie « déplacer » de chaque relevé
porte aussi deux lignes de résumé (`resume: true`), une par moment, sans joueur ni tic : les compter comme des instants donne 82 et 89, et les deux passent pour communes, d'où 16.

### 9.5 La suite complète

- **c92e622f** (tout le code et tous les essais ; après lui, ce paragraphe seul), run 51713746958 : **3 230 essais, 3 224 réussis, 6 échecs, aucun sauté : la dette nommée, et rien d'autre**. Aucun intermittent n'a paru.
- cd16c867 (avant le cas de P7 et la forme neuve de D83d), run 51709489524 : les mêmes chiffres, les mêmes six échecs.
- `npm run verifier` : code 0, 247 fichiers.

### 9.6 Choix, dits au directeur

1. **« Pressé » commence au premier pas de contact, non au sixième : c'est un écart à la lettre.** La décision dit « la condition même que la trame publie pour le siège ou son annonce » ; or le champ 28 n'écrit la
   ligne de merci qu'une fois la merci acquise, au sixième pas. J'ai pris la ligne dès son comptage, l'instant « siège » de la mise en scène du critère. L'autre lecture (la merci publiée, ou l'annonce),
   mesurée aussi, tient le critère : **73 sur 77** (94,8 %), mais 4 cœurs assiégés ne se dégagent pas à temps, et 2 d'entre eux meurent. Je propose de garder la première ; `&& M[a].fin >= 0` dans `coeurPresse` rend la seconde.
2. **L'annonce vaut pour tous les cœurs du joueur** : le sort annoncé vise l'organisme, et Dévorer les prend tous.
3. **L'aperçu dit le rythme** : la colonne y du champ 45, libre pour ce geste, porte les tics par pas (10 ou 60). Sans elle, un coût de 0 ne dit pas la durée.
4. **n1 par une copie neuve.** La décision dit que la copie « ôte les champs que la source n'a pas » : je remplace l'objet entier au lieu d'y effacer un champ. La valeur gardée est la même, et les essais d'allocation passent.

### 9.7 Pour S1-2c2 : ce qui change au § 8

- **« Ou éloigne-le » peut revenir à la ligne du sort** : le critère 165-2 est tenu.
- **La durée d'un déplacement** : champ 45, pas × y ÷ 10 secondes. Affamé et tranquille, 27 pas font 2 min 42 ; pressé, 27 s. Le prix et le rythme sont ceux du moment du geste ; ils changent en route si la faim ou le siège cesse.
