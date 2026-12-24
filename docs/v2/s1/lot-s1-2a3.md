# Tâche S1-2a3 du sprint S1 : un Relier tient tant qu'on le tient, un cœur affamé va où on lui dit (logique)

Décision 164, points (f) et (g), du cahier du J3 (§ 0.46). Base : `j3` = 1cba65ad. Essais d'abord, vus échouer, puis code. Toutes les mesures sont prises
**sous charge** (4 cœurs partagés, `nice -n 19`) ; les tics n'en dépendent pas. **Pas d'écran ici** : S1-2c2.

**En bref.** Les deux règles sont faites. **Relier (f) tient tous ses critères**, réunis comme la décision le demande ; à Premier contact seul, le passage tient
6 fois sur 9. **Le cœur affamé (g) tient les siens, sauf un** : pressé par Azur, il se dégage en 6 s dans 75 % des cas, pour 80 % demandés. « Ou
éloigne-le » ne revient donc pas à la ligne du sort, comme la décision le prévoit. Rien n'a été recalé ; une ligne de plus le porterait à 78 sur 78 (§ 7, 1).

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
  faim lue est celle que la marche comptera au même tic : au pouls qui le rassasie, le pas est payé ; à celui où elle atteint 3, il est gratuit.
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
| Dépense de S, le même joueur | en hausse (médiane) | **1 570 → 1 600 S** ; écart médian, partie par partie : − 21 S | **tenu** à la lettre, fragile | la même |
| Victoires perdues, lien levé 30 s après le prélèvement | 1 sur 20 au plus | **0** (19 et 19 victoires) | **tenu** | la même |
| S1-20 au Détour, jugé sur la durée de coupure | la métrique change de plus de 5 % | − 76,3 % | **tenu** | la même |
| Le dédale : cas utiles acceptés à 1 fois | 1 sur 10 au moins | **88 sur 236 (37 %)** ; 3 sur 248 à 2 fois | **tenu : l'ordre y reste ouvert** | `node tools/sondes/relier-s1.mjs --longueurs --lieux dedale --graines 1-10` |
| Avec la parade du Scripté | rien n'est exigé | coupure 5 → 0 tic ; dépense 2 178,5 → 2 012 S ; 20 et 20 victoires | pour information | la première, sans `--sans-parade` |

- **À Premier contact, le passage tient 6 fois sur 9**, sous le seuil si on le juge seul. Les trois autres : un corps affamé (faim de 23 à 38 pouls, graine 7) dont le passage meurt et se
  repousse sans fin ; un bout mort avec tout son bras (graine 8), qui fait tomber l'ordre et rend l'Appel ; un passage mort au tic 1 200 (graine 10). Le flux n'y suffit plus à rien.
- **La boucle, elle, n'est fermée que 23 fois sur 49** : l'ancien bras lâche, comme prévu. L'écran ne doit donc jamais dire « Boucle fermée ».
- **La dépense : tenue à la lettre, pas dans l'ensemble.** La médiane des vingt parties monte de 30 S ; mais partie par partie, elle monte 7 fois, baisse 10 fois, ne bouge pas 3 fois, et l'écart médian
  est de − 21 S. Un Relier ne coûte donc pas plus de S en général ; ce qu'il coûte, c'est un Appel.
- **La coupure baisse dans 11 parties, monte dans 6, ne bouge pas dans 3** (aucun Relier posé). La pire : graine 1, de 10 à 547 tics.
- **Le dédale.** Un cas est accepté si un couple de bouts passe toute la règle : 20 cellules au plus, et un corps plus long que le passage. C'est la mesure de S1-2a2. En ne lisant que le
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
2. **La dépense du Relier** : le critère, écrit sur les médianes, est tenu de 30 S ; en écarts appariés il serait manqué (− 21 S). Si le but était « il faut que ce choix coûte », c'est l'Appel gardé qui coûte, et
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
