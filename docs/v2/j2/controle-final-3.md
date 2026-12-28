# Troisième contrôle final du jalon 2

**Verdict : non fermable**, pour un seul point, de lettre : la dernière phrase de la décision 92 (c), « Le § 5 et le
lexique des gestes les écrivent », n'est pas faite. Tout le reste de la décision 92 est fait et contre-éprouvé, les gardes
tiennent sur le code final, et chaque critère non tenu du second contrôle est couvert par une décision écrite.

Troisième contrôle final, 11/12/2026, sur j2 à 7f12dee (copie propre : `git worktree add --detach /tmp/controle3-j2 j2`).
Le contrôleur n'a rien codé ni mesuré dans le jalon. Il n'a pas rejoué les batteries (décision 92 g). Il a rejoué :
npm test, npm run verifier, J2-38, trois sauvegardes de son choix, J2-45 (fusion de j2 dans `essais/moteurs-j2`), et trois
mutations du code de la décision 92. Il a aussi regardé les neuf captures de la pioche. Toute durée prise au conteneur est
**sous charge** : `nice -n 19`, 4 cœurs partagés, d'autres travaux en cours.

## Ce qui empêche la fermeture

**Décision 92 (c), dernière phrase.** Les deux règles de geste sont confirmées (§ 0.27) et prises par npm test. Mais ni le
§ 5 ni le lexique des gestes ne les écrivent :
- le cahier n'a pas changé depuis la décision 92 : les deux copies sont identiques (`diff -q` du bloc-notes et du
  montage). La décision 92 n'a pas de ligne *Appliquée* ;
- le § 6.1 (« Les gestes des notions de l'acte I ») n'a ni l'Appel par toucher sur un flocon au bord du corps, ni l'appui
  long qui ouvre la feuille ;
- la ligne « Toucher une structure, un cœur ou une cellule d'une rivale » du § 6.2 donne toujours « Sa feuille »,
  sans l'exception du gisement ;
- le lexique (`src/interface/textes/lexique.js`, annexe [lexique] de la révision 3) n'a pas de famille des gestes ;
- le texte écrit par le lot, `AIDE_GESTES` (`src/interface/textes/acte1.js`, ligne 63), n'est lu que par
  `tests/textes-j2.test.mjs` : aucun fichier de `src/` ne l'importe, et aucun écran ne le montre.

Le lot ne pouvait pas écrire le cahier : c'est le texte du directeur. Le point ne se lève donc que par lui, de l'une de ces
deux façons :
- écrire les deux règles au § 6.1 et au § 6.2, avec une ligne *Appliquée* sous la décision 92 ;
- ou dire par écrit que le texte du § 0.27 et `AIDE_GESTES` suffisent, et si l'aide doit avoir un écran (proposition 2 de
  lot-d92.md).

Dans le doute, le contrôleur compte ce point comme non fait : la décision 92 (g) demande que (c) soit fait. Rien d'autre ne
manque à la règle de la décision 92 (g).

## Tests et vérification

| Commande | Résultat |
|---|---|
| `nice -n 19 npm test` (copie propre, 7f12dee) | **1 470 essais, 1 464 passent, 6 échouent**, 0 sauté, 0 todo ; 835 s (13 min 55 s de mur) sous charge. Les six échecs sont la dette nommée : n° 322 coupe de tronc contournée ; n° 323 vraie boucle ; n° 410 exploration clairsemée ; n° 412 et 413 les famines du tiers lointain ; n° 1412 « trésor : à deux nutriments … base de non-régression prise à 05807ab ». L'intermittent R2 « aucun compilateur » n'est pas tombé. |
| Les six, rejoués seuls (`nice -n 19 node --test --test-name-pattern=… tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs`) | 6 essais, 6 échouent, aucun autre ; 54,9 s sous charge |
| `nice -n 19 npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « vérification : 183 fichiers, syntaxe correcte » ; code 0 |
| « Vérification » sur GitHub, run 48727389520 (e68f72a = 7f12dee plus le seul workflow d'essai), journal du job 149788127672 relu par `gh api` | `# tests 1470`, `# pass 1464`, `# fail 6` ; les six « not ok » sont ceux de la dette nommée |

Les numéros des essais ont glissé depuis le second contrôle (319 → 322, etc.) : le lot d92 a ajouté 11 essais.

## Les gardes

### J2-38

Script du contrôleur (`c3/j238.mjs`) : le Scripté par `jouerScripte` (tools/automates/scriptes.mjs), graines 1 à 10, quatre
lieux, options par défaut ; 102 s sous charge.

| Lieu | Gagnées | Tics de victoire | Seuil (décision 87 c) |
|---|---|---|---|
| Éveil | 10/10 | 1 450, 1 530, 1 380, 1 790, 1 790, 1 590, 1 550, 1 530, 1 530, 1 490 | (hors J2-38) |
| Le détour | 10/10 | 6 290 pour toutes | évaluation du tic 6 290 |
| Premier contact | 10/10 | 4 020, 3 240, 2 940, 3 060, 3 420, 3 120, 3 240, 2 940, 4 620, 2 940 | avant 6 000 |
| La lampe | 10/10 | 4 520, 4 820, 4 500, 4 600, 4 580, 5 060, 4 530, 4 470, 4 870, 4 590 | avant 6 000 |

**J2-38 tenu**, 40 sur 40. Ce sont les tics du second contrôle, au tic près : le lot d92 ne touche pas `src/logique`
(`git diff --stat ed13854 7f12dee -- src/logique` est vide).

### Sauvegarde : trois cas tirés par le contrôleur

Script du contrôleur (`c3/sauvegarde.mjs`). Le tic de chaque cas est tiré au hasard entre 100 et la fin du journal, avec
une graine de tirage prise dans `/dev/urandom` : 1965940530. Pour chaque cas :
1. la partie est rejouée par son journal ;
2. au tic tiré, `copierEtat`, puis le conteneur PLSM (`encoderPartie`), `decoderPartie` et `restaurerPartie` avec la queue
   du journal ;
3. puis 600 tics : la partie restaurée et la partie continue sont comparées **à chaque tic** par `empreintePartie`.

Les lieux et les tics diffèrent de ceux des deux contrôles précédents. 63 s sous charge.

| Cas | Tic tiré | Octets | Commandes du journal dans les 600 tics | Tics égaux | Empreinte au bout des 600 tics |
|---|---|---|---|---|---|
| Campagne j2-campagne-g1, La lampe (état porté) | 942 | 236 476 | 0 | 600/600 | 46998341 (restaurée = continue) |
| Le détour, j2-detour-g1 | 4 119 | 221 536 | 4 | 600/600 | 3308569754 (idem) |
| Campagne j2-campagne-g3, Éveil | 838 | 222 069 | 2 | 600/600 | 2575247833 (idem) |

L'en-tête relu donne chaque fois le bon lieu et le bon tic. Le cas de La lampe ne voit aucune commande dans sa fenêtre :
les deux autres en voient, c'est pourquoi le contrôleur en a tiré trois.

**Témoin.** Le même script, restauré sans la queue du journal (`c3/sauvegarde-temoin.mjs`), décroche :
- au Détour, 21 tics égaux sur 600, premier écart au tic 4 141 ;
- à Éveil, 122 sur 600, premier écart au tic 961.

La comparaison mord donc. **La sauvegarde rend la partie** ; J2-46 passe aussi dans npm test.

### J2-45 sur le code de la décision 92

Le dernier run de `essais/moteurs-j2` était 48705969850, sur ecf73be (4ba0478 plus le workflow d'essai). Il précède le code
de la décision 92, qui touche `src/` (`src/interface/controle.js`, `hud.js`, `ecran-j2.js`, `textes/acte1.js`,
`src/jeu/principal.js`, et un commentaire de `src/jeu/sauvegarde.js`). Le contrôleur a donc :
- fusionné j2 (7f12dee) dans une copie de `essais/moteurs-j2` (copie `/home/user/controle3-moteurs`, détachée) ;
- poussé e68f72a (`git diff --stat 7f12dee e68f72a` : `.github/workflows/essais-moteurs.yml` seul).

Run **48727389535**, « Moteurs (essais) » : `success` sur ses 10 tâches. Journaux relus par `gh api`.
- **navigateurs-j2** : Chromium 131.0.6778.33 (job 149788128045), Firefox 132.0 (149788128120) et WebKit (149788128139)
  jouent chacun les 4 parties de j2-campagne-g1. Chaque partie écrit « chargements identiques, journal conforme,
  relecture … identique ». Les empreintes de fin sont 2023774043, 603235545, 1949507377 et 2334929952, les mêmes que dans
  les runs 48672978583 et 48705969850.
- **node-j2 22 et 24** (149788127739, 149788128008) : 21 lignes « conforme » chacun, 0 « DIFFÉRENTE ».
- **comparer-j2** (149792234528) : `"parties": 21`, `"identiques": true`, `"ecarts": []`.

**J2-45 tenu**, dans la forme de la décision 91 (a). Les durées sont celles des machines de GitHub.

## La décision 92, point par point

| Point | État | Preuve |
|---|---|---|
| (a) J2-33 rejoint 91 (c) | **décision écrite** ; mesures publiées | batteries.md, nuit 1, « J2-33 Ablation » ; nuit 3 (J2-32 novice). Écart relevé par contre-d91b-corrections.md (mineur 2) : la nuit 3 n'a pas de part « privé » pour J2-33, et la nuit 1 précède `rendre`. C'est un écart pour la passe de conception, pas une condition de fermeture. |
| (b) Crans qui font des boucles, J2-16, J2-18 b, J2-34, régression du Détour, `rendre` gardé | **fait et contre-éprouvé** | contre-d91b-corrections.md (681bcfe, 7f12dee) : verdict « tenu », deux mineurs de document. `rendre` reste appris (`src/jeu/automates/expert.js`, lignes 20, 43 et 72). La régression 42 → 29 sur 100 est publiée (lot-d91b.md, ligne 154). |
| (c) Deux règles de geste confirmées | règles **faites et contre-éprouvées** | contre-d92.md : sans 2c96fc3, controle-j2 échoue à l'essai 20 ; le `controle.js` de 88d4f6c^ fait échouer l'essai 18 (« appui long en (58, 52) »). Les deux essais passent dans le npm test du contrôleur. |
| (c) « Le § 5 et le lexique des gestes les écrivent » | **non fait** | voir « Ce qui empêche la fermeture » |
| (d) Cartes : nom, revers, chiffres à 300, 600 et 900 s, planche A/B, aperçu, [Fantôme 10 pouls] ; carte de fin avec revers et prix | **fait et contre-éprouvé** | contre-d92.md, verdict « tenu » : 240 relevés de GitHub identiques au jsonl ; table recalculée sans écart ; planches refaites à l'octet ; robot J2-60 aux trois profils. Mes trois mutations, plus bas. Mes neuf captures, plus bas. |
| (d) Chiffres produits par un outil, relus par npm test, GitHub Actions au-delà de 0,5 heure-cœur | **fait** | `tools/pioche-cartes.mjs` ; `assets/pioche/chiffres.json` ; `tests/pioche-chiffres.test.mjs` passe ; run 48710017245 (0,76 heure-cœur de calcul, environ 0,96 d'occupation selon contre-d92, défaut 1) |
| (d) Rien de la logique ni des lieux ne change | **tenu** | `git diff --stat ed13854 7f12dee -- src/logique` vide ; `tests/frontiere.test.mjs` passe |
| (e) J2-63b au banc daté de 90 (h) | **décision écrite** | § 0.27 |
| (f) Trois mineurs de contre-d91a | **faits et contre-éprouvés** | contre-d92.md : la mutation `d2 > r2` → `d2 < r2` fait échouer l'essai x = 84 ; la commande corrigée de J2-38 gagne 2 sur 2 ; le commentaire de `sauvegarde.js` (ligne 28) est corrigé |

### Les mutations du contrôleur

Dans une copie jetable (`/tmp/controle3-mut`, retirée à la fin), un fichier changé à la fois, l'essai rejoué, puis le
fichier remis :

| Mutation | Essai qui la prend |
|---|---|
| `hud.js` ligne 385 : la carte « Fin de l'acte I » perd le revers de l'allèle en attente | hud-j2, n° 9 « I3 : la carte « Fin de l'acte I » — … son revers et son prix » : 12 passent, 1 échoue |
| `controle.js` ligne 643 : le toucher de la planche la remet à A au lieu de basculer | controle-j2, n° 12 « décision 92 (d), § 5.6 : … toucher la planche bascule A et B … » : 34 passent, 1 échoue (controle-j2 et ecran-j2 ensemble) |
| `assets/pioche/chiffres.json` : t300 et t900 de Largeur · Nappe échangés | pioche-chiffres, n° 1 « la table des chiffres d'arène est celle que l'outil tire des relevés » : 2 passent, 1 échoue |

### Les captures de la pioche, regardées

Neuf fichiers `docs/v2/j2/captures/d92-{pioche,carte-b,fin}-{paysage,portrait,souris}.png` (823 × 707, 369 × 905,
1 280 × 720). Le contrôleur les a regardés un à un.
- **Pioche.**
  - Paysage : « Choisis une règle », le profil des marques, puis 4 cartes. Chaque carte porte le nom, le revers, l'aperçu
    en ocre, une vignette et [Fantôme 10 pouls]. [Prendre] est seul en bas.
  - Portrait : 2 cartes par rangée.
  - Souris : 5 cartes.
- **Carte ouverte en grand.** Elle porte :
  - le nom, le revers et l'aperçu ;
  - la table 5 / 10 / 15 min, qui pour Arythmie est celle de `chiffres.json` (cellules − 14, − 64, − 47 ; S du corps
    − 47, − 132, − 99 ; S aux flocons + 33, + 215, + 185) ;
  - les deux corps côte à côte, « A · sauvage » estompé et « B · Arythmie » cerclé ;
  - [Fermer], avec [Prendre] dessous.
- **Fin de l'acte I.**
  - Le sort d'Azur : « Azur éteinte » au paysage, « Azur dévorée » au portrait et à la souris.
  - Le profil et « En attente : Rythme · Arythmie · son prix : 80 S au trésor de Carmin ».
  - Le revers, puis [Rejouer l'acte].

Ce qui se voit et reste à reprendre (mineurs, aucun n'empêche de lire ni de choisir) :
- au portrait, le dernier « % » du profil, seul sur sa troisième ligne, touche le haut des cartes ;
- au portrait, la carte en grand laisse environ 350 px vides sous [Fermer] ;
- au portrait, la carte de fin coupe « 80 S » entre deux lignes (« son prix : 80 » / « S au trésor de Carmin ») ;
- la carte en grand laisse deviner au travers les noms et les revers des petites cartes (paysage, souris) ;
- les vignettes des petites cartes montrent toutes la planche A, c'est-à-dire la même image du sauvage : elles ne
  distinguent pas les cartes (proposition de contre-d92 : montrer B) ;
- à la souris, la rangée des 5 cartes n'est pas centrée (pré-existant) ;
- l'aperçu n'accorde pas : « bord : 0 cellules gagnées » (paysage, souris), et `apercuCarte(2, 1, 1)` rend « 1 cellules
  gagnées, 1 perdues » ;
- la planche B porte une petite croix blanche au bord gauche du disque, aux trois profils. Le rapport ne la nomme pas, et
  le contrôleur n'en a pas lu la cause.

## La table du second contrôle, ligne à ligne

Chaque ligne non tenue doit être couverte par une décision écrite : 89 d, 90 h, 91 c, 91 d, 92 a, 92 b, 92 e, ou la dette
nommée.

| Critère | État au second contrôle | Aujourd'hui | Couverture |
|---|---|---|---|
| J2-01, J2-04, J2-05, J2-06, J2-08, J2-09, J2-10, J2-11 | tenu | tenu (npm test à 7f12dee) | — |
| J2-02 a | dette nommée | inchangé | décision 74, rappelée par 90 (g) comme dette déjà nommée |
| J2-02 b | tenu | inchangé (batteries non rejouées, 92 g) | — |
| J2-03 | tenu (forme 91 b) | inchangé | — |
| J2-07 | renvoyé | inchangé | 91 (c), « ce qui manque encore après (b) » |
| J2-12 a à f | tenu | tenu | — |
| J2-12 g | au banc | inchangé | 91 (d) |
| J2-13, J2-14, J2-15 | tenu | tenu | — |
| J2-16, J2-18 b, J2-34 | renvoyé | inchangé | 91 (c) après (b), **nommés par 92 (b)** |
| J2-17, J2-22, J2-26, J2-32 | renvoyé | inchangé | 91 (c), « ce qui manque encore après (b) » |
| J2-18 a | renvoyé | inchangé | 91 (c), nommé |
| J2-19 a, b ; J2-20 | tenu | tenu | — |
| J2-21, J2-23 et J2-24, J2-25, J2-27, J2-28 f | renvoyé | inchangé ; pour J2-27 (c), les chiffres d'arène sont maintenant publiés dans chiffres.json et alleles.md | 91 (c), nommés |
| J2-28 a à e, J2-29, J2-30 | tenu | tenu | — |
| J2-31 | au banc | inchangé | 91 (d) |
| **J2-33** | manqué, **non couvert** | inchangé | **92 (a)** : couvert |
| J2-35, J2-40, J2-41 | renvoyé | inchangé | 91 (c), nommés |
| J2-36, J2-37, J2-39, J2-42, J2-44 | tenu | tenu | — |
| J2-38 | tenu | **tenu**, 40/40 (rejeu du contrôleur) | — |
| J2-43 a, c à g | au banc | inchangé | 91 (d) |
| J2-43 b | renvoyé | inchangé | 91 (c), après (b) |
| J2-45 | tenu | **tenu**, run 48727389535 sur le code de la décision 92 | — |
| J2-46 | tenu | **tenu**, npm test et trois sauvegardes du contrôleur | — |
| J2-50, J2-51, J2-52, J2-53, J2-54, J2-56 | tenu | tenu (npm test ; J2-51 et J2-53 : arène non rejouée, aucun fichier de `src/logique` changé) | — |
| J2-55, J2-57 | tenu, avec une règle de geste sans décision | tenu ; la règle est confirmée | **92 (c)** pour la règle ; l'écriture au § 5 manque (voir plus haut) |
| J2-58 | tenu | tenu | — |
| J2-60 | au banc | inchangé. Au conteneur (lot d92 et contre-d92), la pioche se finit sans erreur aux trois profils. Au portrait, il y a 120 gestes joués pour 78 inscrits, ou 192 pour 152 : le seuil « chaque geste inscrit » n'y tient pas | 90 (h) |
| J2-61, J2-62, J2-62b, J2-63 | au banc | inchangé | 90 (h) |
| J2-63b | au banc, **non nommé** | inchangé | **92 (e)** : couvert |
| J2-70 à J2-79 | au banc | inchangé | 90 (h) |
| J2-80 | renvoyé | inchangé | 91 (c), après (b) |
| (a) et (b) de La lampe | dette nommée | inchangé | 89 (d) |
| Les six essais | dette nommée | 6 échecs, rejoués seuls | décisions 31 et 64 d |

**Chaque critère non tenu est couvert par une décision écrite.** Les deux trous du second contrôle sont fermés : J2-33 par
92 (a) et J2-63b par 92 (e).

### Les points du § 1

| Point | État |
|---|---|
| 1. Campagne des quatre lieux puis la pioche | tenu sous Node et aux navigateurs (run 48727389535, campagne g1) ; le robot finit la pioche aux trois profils au conteneur (lot d92, contre-d92) ; au banc : 90 (h) |
| 2. Chaque lieu gagné et perdu par ses moyens | non tenu (J2-32, J2-33, J2-41) ; couvert par 91 (c) et 92 (a) |
| 3. Sauvegarde au même tic, campagne comprise | **tenu** |
| 4. Carnet des jours 1, 2, 3 et 5 | tenu (J2-53, npm test) |
| 5. Carte de fin : l'allèle choisi et son prix | **tenu**, avec le revers (captures d92-fin-*, essai hud-j2 n° 9) |
| 6. Bandes de l'arène ; robot au banc | bandes : 91 (c) ; robot : 90 (h) |
| 7. Dette de la peau | 90 (h), au plus tard à l'entrée du J4 |

## Défauts

1. **Majeur, bloquant par la règle 92 (g)** : la décision 92 (c) n'est pas faite entière. Ni le § 5 ni le lexique des
   gestes n'écrivent les deux règles, et `AIDE_GESTES` n'est montrée par aucun écran.
   - *Reproduction* : `diff -q` des deux copies du cahier (identiques) ; `sed -n 3324,3376p` du cahier (§ 6.1 et § 6.2) ;
     `grep -rn AIDE_GESTES src tools tests` : la définition et `tests/textes-j2.test.mjs` seuls.
   - *Attendu* : l'écriture du directeur, ou sa ligne qui dit que le § 0.27 suffit.
2. **Majeur, hors du champ de la décision 92 (g), au directeur** : la décision 49 (noms adoptés : Prendre → Exprimer,
   Fantôme 10 pouls → Lire, exploratrice → Avancée, Poussée ici → Poussée, Rejouer l'acte → Rejouer) n'est pas appliquée.
   - *Constat* : `RENOMMAGES_ARRETES` est vide (`src/interface/textes/acte1.js`, ligne 46), et les captures montrent
     [Prendre], [Fantôme 10 pouls] et [Rejouer l'acte]. La décision 92 (d), plus récente, écrit elle-même
     « [Fantôme 10 pouls] ». Les deux textes se contredisent pour ce bouton.
   - *Attendu* : une ligne du directeur, puis le lot que propose lot-d92.md (au directeur 1).
3. **Mineurs, hérités de contre-d92 et non corrigés** (aucun commit de code depuis 390f0ed) :
   - la source des 2 735 s de lot-d92.md est mal nommée ;
   - l'aperçu n'accorde pas (« 1 cellules ») ;
   - l'essai des planches ne lit pas l'image ;
   - `chargerChiffresPioche`, `chiffresPioche` et `fantomeCarte` n'ont pas d'essai (`grep` dans tests/ : rien) ;
   - la carte en grand n'est pas opaque ;
   - à la souris, la rangée des cartes n'est pas centrée.
4. **Mineurs, vus sur les captures** :
   - « 80 S » coupé entre deux lignes sur la carte de fin au portrait ;
   - les vignettes des petites cartes toutes identiques (planche A) ;
   - le profil qui touche les cartes au portrait ;
   - la croix blanche de la planche B, cause non lue.
5. **Mineur, au directeur (contre-d91b-corrections, mineur 2)** : pour J2-33, la décision 92 (a) cite comme base les
   nuits 1 et 3. Or la nuit 3 ne publie pas de part « privé », et la nuit 1 précède `rendre`.

## Restes et points au directeur

1. **Pour fermer** : écrire les deux règles de geste au § 6.1 et au § 6.2, ou dire par écrit que le § 0.27 suffit (défaut
   1). Le contrôleur ne voit rien d'autre à la règle 92 (g) :
   - les gardes tiennent sur le code final : npm test, J2-38 40/40, J2-45 au run 48727389535, sauvegarde 600/600 sur trois
     cas tirés ;
   - (b), (d) et (f) sont faits et contre-éprouvés ;
   - chaque critère non tenu est couvert.
2. **Décision 49** (défaut 2) : à trancher avec le libellé de la décision 92 (d).
3. **Dette nommée inchangée** : les six essais (décisions 31 et 64 d), J2-02 a (décision 74), (a) et (b) de La lampe
   (décision 89 d).
4. **Au banc** (décisions 90 h, 91 d, 92 e), au plus tard à l'entrée du J4 : J2-12 g, J2-31, J2-43 a et c à g, J2-60 à
   J2-63, J2-62b, J2-63b, J2-70 à J2-79.
5. **Renvoyés à la passe de conception de l'acte I** (91 c, 92 a, 92 b), mesures publiées dans batteries.md et
   lot-d91b.md : J2-07, J2-16, J2-17, J2-18 a et b, J2-21, J2-22, J2-23 et J2-24, J2-25, J2-26, J2-27, J2-28 f, J2-32,
   J2-33, J2-34, J2-35, J2-40, J2-41, J2-43 b, J2-80, les crans qui font des boucles, la régression du Détour avec
   `rendre`.
6. **Points ouverts de lot-d92.md et contre-d92.md**, que le contrôleur reprend sans les trancher :
   - les gestes du portrait (78 ou 152 inscrits) ;
   - la pioche au portrait ;
   - la boucle du robot ;
   - les flèches du champ 22, cachées par la pioche plein écran ;
   - les vignettes qui montrent A ;
   - les chiffres sur la seule carte en grand, à ratifier.

## Ce qui a servi

Les scripts du contrôleur sont dans le bloc-notes de la session, sous `c3/`, et ne sont pas commis :
- `j238.mjs` : J2-38 ;
- `sauvegarde.mjs` et `sauvegarde-temoin.mjs` : les trois sauvegardes et leur témoin ;
- sorties : `j238.txt`, `sauvegarde.txt`, `sauvegarde-temoin.txt`, `mutations.txt`, `npmtest.log`, `six.log` ;
- journaux du run 48727389535 : `j245/`.

Commandes :

```
git -C /home/user/plasmode-j2 worktree add --detach /tmp/controle3-j2 j2
nice -n 19 npm test ; nice -n 19 npm run verifier
nice -n 19 node --test --test-name-pattern="coupe de tronc est contournée|coupe d'une vraie boucle est contournée|exploration sans cible reste clairsemée|famine, à \+180 s, le tiers lointain|base de non-régression prise à 05807ab" tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs
nice -n 19 node c3/j238.mjs /tmp/controle3-j2
nice -n 19 node c3/sauvegarde.mjs /tmp/controle3-j2 1965940530
git worktree add --detach /home/user/controle3-moteurs origin/essais/moteurs-j2 ; git merge --no-ff 7f12dee ; git push origin HEAD:essais/moteurs-j2
gh api repos/drake-calahan/plasmode/actions/runs/48727389535/jobs ; gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs
gh api repos/drake-calahan/plasmode/actions/jobs/149788127672/logs
```

La seule poussée hors de j2 est la fusion e68f72a sur `essais/moteurs-j2`, qui ne sera jamais fusionnée (décision 90 h).
Le contrôleur n'a sauté, renommé ni retiré aucun essai, et n'a changé aucun fichier du dépôt hors de ce rapport. Aucun
élément de la mémoire n'a servi.
