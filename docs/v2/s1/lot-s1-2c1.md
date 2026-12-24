# Tâche S1-2c1 du sprint S1 : la barre d'ordres (écran, première moitié)

Lot S1-2, « des ordres, plus seulement des points » (T2a ; décisions 158, 160 e et 161 du cahier du J3, § 0.40, 0.42 et 0.43). Points de 161
faits ici : (a), (b), (c), (e), (f), (g), (i), (j), pour les ordres dont la règle existe : Appel, D'abord, Tenir, Route, Lame. Branche
`claude/barre-ordres`, partie de `j3` à 330b2be (base des comparaisons : fbbbab4). Essais d'abord, vus échouer, puis code. Toutes les
mesures sont prises **sous charge** (4 cœurs partagés, `nice -n 19`). La logique ne change pas : tout est dans l'écran.

**À quoi cet écran répond.**

| Le joueur a écrit | L'écran |
|---|---|
| « on pose que 2 objectif et on attend, je n'ai pas vu comment intimer une stratégie » | une barre au bas, toujours là dès Le détour : ce qu'on peut ordonner se voit avant d'en avoir besoin |
| « toujours des bras qui partent sans controle de ma part », « plus de control » | un ordre s'arme, montre son effet et son prix avant le toucher, vaut une fois ; la Route se trace point par point et ne part que sur [Envoyer] |
| « les appel ne marchent plus sans explication » | une cible refusée dit pourquoi à l'endroit touché et garde l'ordre ; la question « Remplacer quelle épingle ? » se ferme seule et le dit |

**En bref.**

| Point | Verdict | Valeur |
|---|---|---|
| (a) La barre, une ligne de données par case | **fait** | sept lignes dans `ordres.js` ; [Relier] et [Cœur] ont leur place, vide ; aucun `if` par case dans le contrôle, la disposition ni la toile |
| (b) L'ordre armé | **fait** | doré, `aria-pressed`, ligne du geste et du prix ; une cible refusée le garde |
| (c) La Route, 2 à 4 jalons | **fait** | chemin par `apercuRoute`, jalons numérotés, refus à sa place, [Envoyer], [Annuler], Retour arrière, Maj |
| (e) Le clavier donne tout | **fait** | croix par C, T F J L, Entrée, Maj + Entrée, Suppr, Tab, Échap ; **J** pour la Route (§ 7) |
| (f) Armer ferme la feuille | **fait** | l'ordre part au premier toucher |
| (g) La question se ferme seule | **fait** | Appel, Tenir, Route, Morsure |
| (i) La place | **fait** | critère 2 tenu aux trois tailles (§ 3) |
| (j) Les mots | **fait** | [Envoyer], [Annuler] au lexique ; § 6 |
| 160 (e) : `feuille.leve` ôté, `prendJeton` pour tout ordre | **fait** | |
| S1-18 sur la vraie page | **tenu**, avec une réserve | Appel 1, D'abord 2, Tenir 2, Lame 3 ; Route de 4 en 6 ; une Route de 3 en 5 dépasse la lettre de « chaque ordre ≤ 3 » (§ 3.1) |
| Allocations par image | **aucune de plus**, Route comprise depuis les corrections (§ 8) | au plus 0,25 octet d'écart par redessin avec la base, dans les deux sens (§ 3.3) ; trois Routes à l'écran : 74,8 et 77,0, sous les 96 |
| Suite complète (CI) | **tenue** | 3190 sur 3196 (§ 5) ; après les corrections, 3220 sur 3226 (§ 8) ; les six échecs sont la dette nommée |

## 1. Fait

**La table des cases** (`src/interface/ordres.js`, neuf). Une case est une ligne : nom, mot, signe (tracés SVG), touche, notion, notions qui lui
réservent sa place, prix, aide, visée. Le contrôle, la barre, la disposition et la toile la lisent. La visée est une fonction pure de la trame,
`viser(c)` : le toucher, le glisser, la croix et l'aperçu du survol lisent la même réponse, donc l'écran montre avant ce qu'il fera après.
Ouvrir [Relier] : passer `ecrite` à vrai et écrire son `aide` et sa `viser`. Aucun autre fichier.

**La table état × geste** en tête de `controle.js`, refondue, la forme d'avant citée dessous : dix états (repos, feuille, question, loupe,
aperçu, Lame, Tenir, D'abord, Route, pioche) et l'esquisse d'une Route avec ses jalons, contre sept gestes. Un essai par geste joue chacun des
onze états et compare la commande, l'état d'arrivée et le message. La croix, les cases et les touches ont leurs essais à part.

**Règles précisées en l'écrivant** (à relire au § 7) : un ordre armé survit au panneau Pouls, à la feuille Traiter ouverte par l'écran et à
la pioche ; une Route dont la question est refusée revient en esquisse, armée ; à 4 jalons, un cinquième toucher dit « Route complète » et ne
part pas ; deux jalons au moins.

**La Route posée se lit et se touche** (`trace-ordres.js`, neuf). Le chemin du corps au dernier jalon, plein quand une cellule la sert, en tirets
quand elle attend ; jalon passé coché, courant plein, suivants creux. La petite épingle blanche et le trait droit d'un Appel, qui couvraient le rang et
traversaient les murs, ne se dessinent plus pour elle. Toucher le rang de n'importe quel jalon restant ouvre sa feuille (« Route : jalon 2 sur
3 »). Le corps pousse : le chemin est refait toutes les dix tics.

**Une seule consigne à la fois.** La ligne d'aide prend la place de la ligne du carnet ; pendant un ordre, le carnet, la bulle de première
rencontre et « Aucun Appel : ton corps attend » se taisent.

**Corrigé sur la vraie page**, chaque fois par un essai vu en échec d'abord : le rang d'un jalon couvert par une épingle ; un toucher sur ce
rang qui posait un Appel à côté ; la bulle « Rien à tenir ici » qui s'en allait au clic ; « 1 » et « Appel » coupés en bout de ligne ; une bonne
nouvelle en rouge de refus ; la question dont le troisième choix se coupait à 823 × 707 ; la consigne de la Route pliée en deux lignes ; une
ligne qui commençait par « · » ; la bulle de visée écrite sur « Objectif · flocon riche » ; au portrait, la ligne du carnet écrite sur les
boutons pendant la question.

**Non fait**, de la tâche suivante : (d) les gestes directs, (h) les propositions de l'écran, (k) l'Appel qui suit le flocon, [Relier] et [Cœur].
Critères 4 et 5 de 161 : de la tâche suivante. Aucune mesure de temps sur un vrai écran tactile.

## 2. Fichiers

| Rôle | Fichiers |
|---|---|
| Neufs, écran | `src/interface/ordres.js` (la table), `barre.js` (le DOM), `trace-ordres.js` (la toile), `textes/ordres.js` (les mots) |
| Écran, jeu | `controle.js`, `hud.js`, `ecran-j2.js`, `lentilles.js`, `gestes.js`, `ecoute.js`, `camera.js`, `selection.js`, `rencontres.js`, `ressenti.js`, `src/jeu/principal.js` ; textes `acte1`, `acte2`, `eveil`, `lexique`, `ressenti`, `typographie` |
| Essais neufs | `ordres-s2c1`, `barre-s2c1`, `route-ecran-s2c1`, `sondes-s2c1` ; aides `ordres-s2c1.mjs`, `barre-s2c1.mjs` |
| Essais refondus, forme d'avant citée | `boutons-u1d`, `carmin-i5b`, `carnet-acte2`, `controle`, `ecran-j2`, `gestes-j1`, `gestes-s1`, `hud`, `lexique`, `ordres-155` ; `rencontres-u1` : un essai de plus |
| Outils | `tools/sondes/ordres-s2c1.mjs` et `mutations-s2c1.mjs` (neufs, essais de fumée dans `sondes-s2c1`) ; motifs remis à jour : `mutations-157`, `-160`, `-s1d`, `-s1f` |
| Preuves | `docs/v2/s1/captures/s1-2c1/` (33 JPEG, 139 Ko au plus ; et une des corrections, § 8), `docs/v2/s1/releves/s2c1-barre.jsonl`, `s2c1-gestes.jsonl` |

Aucune commande neuve : `NOTION_DE_COMMANDE` ne change pas (la Route y est depuis S1-2a1). Un journal d'avant se rejoue au bit près :
aucun fichier de `src/logique` n'est touché.

## 3. Mesures

Toutes **sous charge**, sur la vraie page (Chromium du conteneur, graine 1), au code de 8f0218b2 (`src` n'a pas changé depuis). Relevés :
`docs/v2/s1/releves/s2c1-barre.jsonl` et `s2c1-gestes.jsonl`.

| Critère | Seuil | Valeur | Verdict | Commande |
|---|---|---|---|---|
| 161-1, table état × geste | un essai par case | 7 gestes × 11 états, aucun ordre perdu sans un mot | tenu | `node --test tests/ordres-s2c1.test.mjs` |
| 161-2, plus petite cible | ≥ 54 px (72 à 1 400) | **72** ; **56** ; **56** px (cases 108 × 72, 80 × 56, 87 × 56) | tenu | `LIEU=contact MODE=barre SORTIE=f node tools/conteneur.mjs tools/sondes/ordres-s2c1.mjs --images finies --largeur 1400 --hauteur 966 --requete "mute&touch&banc&campagne=1&lieu=contact&graine=1&vitesse=0&temps=tics&dpr=0.4&automate=scripte"` (et `detour`) |
| 161-2, aucune case qui bouge | 0 | **0** : 15 instants à Premier contact, 24 au Détour, du début à la fin de la partie du Scripté | tenu | la même |
| 161-2, panneau coupé | 0 | **0** ; 0 panneau qui défile, 0 chevauchement, 0 hors fenêtre, question ouverte comprise | tenu | la même |
| 161 (i), le disque au-dessus de la barre | toute cellule | vue entière : 0 cellule sous la barre ; au plus fort zoom, la croix mène la plus basse (57, 112) à y 606, 451 et 267 px, barre à 894, 651 et 849 (Le détour) | tenu | la même |
| 161-3, S1-18 | § 3.1 | § 3.1 | tenu, réserve | `LIEU=detour MODE=gestes TAILLE=0 …` (0, 1, 2 : les trois tailles) |
| S1-18, clavier seul | possible | Appel, D'abord, Tenir, Route, Lame et Lever partent ; Tab passe par les épingles 1, 2, 3 | tenu | la même |
| Scriptés et automates | gagnent encore | 59 essais sur 59 : arène à l'écran, robot du banc et parties par gestes, dont Le dédale aux graines 1 et 9 et la graine 1 de chaque lieu du J2 | tenu | `node --test tests/automate-ecran-*.test.mjs tests/robot-ecran-j2.test.mjs tests/scripte-ecran-j2.test.mjs tests/tenir-ecran-s1.test.mjs tests/observer.test.mjs` |
| Console de la vraie page | 0 erreur | **0**, sur les six parties des captures (42 lectures) et dans les huit relevés de la sonde | tenu | champ `erreurs` des relevés |

### 3.1 S1-18, gestes comptés sur la vraie page

Mêmes nombres aux trois tailles, au Détour et à Premier contact (Tenir et la Lame n'existent qu'à Premier contact). Compte pour un : un appui de
pointeur, sur une case ou sur la carte ; une touche ; une flèche tenue. Maj, qui se tient, ne compte pas.

| Ordre | Souris | Doigt | Clavier | Seuil |
|---|---|---|---|---|
| Appel, toucher ; glisser | 1 ; 1 | 1 ; 1 | 4 | 3 ; 4 |
| D'abord, sur une cible neuve | 2 | 2 | 5 | 3 ; 4 |
| Tenir | 2 | 2 | 3 | 3 ; 4 |
| Lame ([Confirmer] compris) | 3 | 3 | 8 | 3 ; 4 |
| D'abord, sur une épingle posée | 2 | 2 | 3 | 3 ; 4 |
| Lever une épingle posée | 2 | 2 | 2 | 3 ; 4 |
| Route de 3 jalons | **5** ; 3 avec Maj | **5** | 12 | — |
| Route de 4 jalons | 6 ; 4 avec Maj | 6 | 15 | 6 |

**Réserve.** Lu à la lettre, « chaque ordre en ≤ 3 gestes » vaut aussi pour la Route : une Route de 3 jalons par la barre en demande 5 (la case, trois
jalons, [Envoyer] ou le dernier jalon retouché). Le même critère en permet 6 à 4 jalons ; je lis donc la Route hors de la première phrase. Au
clavier le critère ne demande que « possible » : la croix prend une ou deux flèches tenues par point.

### 3.2 Places des cases

| Taille | Le détour (3 cases) | Premier contact (5 cases, 2 places vides) |
|---|---|---|
| 1400 × 966 | x 475, 589, 703 ; y 894 | x 304, 418, 532, 646, 988 ; y 894 |
| 823 × 707 | x 243, 329, 415 ; y 651 | x 107, 193, 279, 365, 623 ; y 651 |
| 369 × 905 | x 2, 95, 188 ; y 849 | rang 1 : x 2, 95, 188, 281, y 787 ; rang 2 : Lame, x 188, y 849 |

Sept cases de 54 px ne tiennent pas sur 369 px (52,7 px chacune sans trou) : deux rangs au portrait dès que le lieu en réserve plus de
quatre. Autres fenêtres essayées (700 × 483, 1024 × 768, 390 × 844, 360 × 640, 844 × 390, 768 × 1024, 1920 × 1080, relevé à la main) : cases de 56 à
80 px, aucune hors de la fenêtre.

### 3.3 Allocations d'un redessin (octets, 2 000 redessins, 0 ramassage partout)

`node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64 tests/aides/allocations-ecran.mjs 2000 [panneau] --debut N --court`
(le cœur de `tests/ecran-allocations.test.mjs`, seuils 96 sans panneau, 256 avec).

| Panneau | Trames 1 000 : base, puis ici | Trames 400 : base, puis ici |
|---|---|---|
| aucun | 90,5 ; 90,7 | 92,5 ; 92,5 |
| lecture au centre | 113,9 ; 113,9 | 114,4 ; 114,4 |
| lecture sur un flocon | 177,5 ; 177,5 | 166,6 ; 166,6 |
| question | 107,2 ; 107,4 | 78,3 ; 78,3 |
| feuille | 175,6 ; 175,3 | 118,8 ; 118,8 |

L'écart, 504 octets sur 2 000 redessins, va dans les deux sens. **Corrigé après la contre-épreuve** : cette table n'avait ni Route ni ordre armé, et une
Route allouait 248 octets de plus par image. La variante « Route » et ses mesures sont au § 8 (D3). L'essai lui-même dépasse
ici ses 110 s par variante quand la machine est chargée (8 des 14 variantes) ; ses mesures, prises une à une, sont celles de la table, et la CI le joue.

## 4. Essais et mutations

**Vus en échec avant le code** (réussis ; échecs) : `ordres-s2c1` 1 ; 38, `barre-s2c1` 1 ; 14 (bf15ceab) ; `route-ecran-s2c1` 2 ; 4
(8a76e51d) ; ligne du carnet et rang d'un jalon 6 ; 1 (5b7e3cc9) ; touche J 51 ; 3 (98ca06c6) ; bulle « Cœur repu » 10 ; 1 (ec075f4c) ; bulle
refusée et prix 39 ; 2 (f16d151a) ; une consigne à la fois 15 ; 2 (aa9aacf6) ; question entière et consigne sur une ligne 17 ; 2 (b34e34f9) ;
« · » en tête de ligne 41 ; 1 (49adfb88) ; bulle sur l'étiquette 8 ; 1 (240173dc) ; ligne du carnet au portrait 27 ; 1 (b8b378c2). Un
extrait : `not ok 3 - critère 2, 161 (g)… 369 × 905, detour, portraitU1 false, question : la ligne du carnet sur lentille : [{"x":8,"y":425,"l":353,"h":72},{"x":0,"y":449,"l":56,"h":56}]`.

**Mutations** : `tools/sondes/mutations-s2c1.mjs`, 61, **61 prises**. Sept survivaient au premier passage (l'Appel sur un flocon déjà appelé, la pioche qui
laisse armer, la vue qui ignore la barre, le rang d'un jalon sous la bulle et sous la ligne, deux règles de la page) : essais resserrés dans
cc115a62, nés verts puisque le code était juste. Mutations d'autres lots au motif déplacé, rejouées et prises : 157 H3, K3, P3 ; 160 J1 à J4 ; s1d G2, G8,
E3, E5 ; s1f C3, D3. `for f in tools/sondes/mutations-*.mjs; do node $f . --verifier; done` : aucun écart.

## 5. Suite complète

Lue dans la CI de GitHub, run « Vérification » 51573584536, au commit 7ee7a230 (tout le code, les essais et les outils ; après lui, seulement
des documents, des captures et des relevés) : **3196 essais, 3190 réussis, 6 échecs**, les six de la dette nommée et eux seuls (651, 652, 824, 826,
827, 2957 : coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, trésor à deux nutriments). Aucun
intermittent. `ecran-allocations` y passe entier. Le run d'avant (51569420594, à 1ffdc788) avait en plus la fumée de `mutations-s2c1`, qui comptait encore
six mutations D et huit E au lieu de sept et dix : corrigée dans b5c76462.

`npm run verifier` : 248 fichiers, syntaxe correcte, documents à jour.

## 6. Les mots, l'accessibilité, le dessin

**Ligne pour le § 1 du cahier du J1** (compétence design:ux-copy : le verbe d'abord, la cause puis le remède, un mot par chose) :

> Ordres (la barre, dite par un lecteur d'écran) · Appel, D'abord, Tenir, Route, Relier, Cœur, Lame (les cases) · Envoyer, Annuler (la Route) · jalon
> (un point d'une Route, numéroté) · Prendre, Explorer (dans la bulle de visée seulement : « Prendre ce flocon », « Explorer jusqu'ici ») ·
> « Servir d'abord », « Tenir ce bras », « Tenir ce flocon », « Rien à tenir ici », « Jalon 2 · 23 cellules », « Jalon 3 : un mur » ; depuis les corrections, « Déjà
> servie d'abord : ne plus l'être », et la réponse « Cette épingle ne passe plus d'abord. »

`Envoyer` et `Annuler` sont entrés à `textes/lexique.js` ; tous les textes neufs passent au relevé du lexique et des espaces insécables.

**Accessibilité** (design:accessibility-review, WCAG 2.1 AA). Tenu : barre `role="toolbar"` nommée ; boutons à mot visible, `aria-pressed`,
`aria-keyshortcuts` ; aide et refus dits (`role="status"`) ; armé = bord de 3 px, gras et fond, pas la couleur seule ; [Annuler] 44 px ; aucune animation ;
`forced-colors`. Contrastes calculés : mots 15,7:1, case armée 8,0, aide 16,4, bord 4,5, bord armé 6,7, refus 9,2 ; le tracé doré sur le corps doré ne fait
que 1,2 et tient par son liseré noir (11,4). **Reste** : les cases ne se prennent pas par Tab (S1-18 le réserve aux épingles) ; les raccourcis d'une lettre ne se
coupent pas (WCAG 2.1.4, comme avant ce lot) ; la bulle de visée et la croix sont sur la toile, qu'un lecteur d'écran ne lit pas ; aucun essai avec un vrai
lecteur d'écran.

**Critique des 33 captures** (design:design-critique), toutes regardées, au code de 8f0218b2.

*Ce qui marche.* La case armée se voit d'abord ; la consigne et le prix tiennent sur une ligne juste au-dessus ; plein, creux et coché se distinguent
sans légende ; le refus est à l'endroit touché ; rien ne bouge d'une image à l'autre.

| Ce qui ne va pas encore | Gravité | Vue |
|---|---|---|
| Le message de refus du haut couvre le corps au Détour, à 823 surtout, et redit la bulle | moyenne | detour-823-2 |
| À Premier contact le vide de [Relier] et [Cœur] isole [Lame] et décentre la barre ; au portrait elle est seule sur son rang | moyenne, jusqu'à la tâche suivante | contact-1400-1, contact-369-1 |
| Pendant la question d'un Appel, rien ne marque sur la carte la cible demandée ; et l'écran dit « jeton » là où tout le reste dit « Appel » (d'avant) | moyenne | contact-1400-3 |
| Au portrait, le jalon visé passe à demi sous l'étiquette de l'objectif ; la bulle couvre le corps quand on vise près de lui | moyenne | detour-369-3, -1 |
| La bulle de première rencontre d'une Route dit « Ton Appel : ton corps pousse vers cette épingle » | faible | detour-1400-5 |
| Un trait de bulle traverse l'étiquette de l'objectif (d'avant) | faible | detour-1400-4 |
| La consigne de la Lame prend trois lignes au portrait, coupée après « chez » | faible | contact-369-5 |

## 7. Au directeur

**Écarts, à confirmer.**
1. *La touche de la Route est J.* 161 (e) n'en nomme aucune ; G, écrite d'abord, est « Échéance suivante » au § 3.2 du cahier du sprint.
2. *Deux rangs au portrait* dès cinq places réservées (§ 3.2). L'autre choix, cinq cases sur sept visibles, romprait l'ordre fixe.
3. *Le portrait de l'acte II* : la feuille passe de 160 à 154 px, et « Remplacer quelle épingle ? » y défile, comme avant ce lot. [Carnet] passe au bout de la barre.
4. *D'abord sur une cible neuve* pose un Appel qui passe d'abord dès que son épingle est posée : un jeton, un geste. 161 (b) ne parlait que des épingles.
5. *Tenir sur un flocon déjà épinglé* change son ordre sans jeton de plus. *T dans les 1,5 s après un glisser* garde son sens de S1-1b.
6. *Au repos, le survol de la souris ne montre pas de bulle* : la carte de lecture y vient déjà.
7. *[Lame] pendant un aperçu* ferme l'aperçu sans armer la Lame ; un second toucher l'arme.
8. *« Aucun Appel : ton corps attend » se tait* pendant un ordre armé : deux consignes à la fois se contredisaient.

**À trancher**, avec une proposition.
1. *S1-18 et la Route* (§ 3.1) : écrire « chaque ordre sauf la Route ».
2. *Le message du haut pendant un ordre* : le taire quand la bulle dit déjà la cause à l'endroit touché, et le garder pour un lecteur d'écran.
3. *La barre décentrée* : la laisser si [Relier] et [Cœur] arrivent avant la publication ; sinon, publier les deux ensemble.
4. *La question* : marquer sa cible sur la carte, et y écrire « un Appel se libère dans 1 pouls » au lieu de « jeton libre dans 1 pouls ».
5. *Une bulle de première rencontre prend le toucher d'une cible qu'elle couvre* (relevé par la sonde, d'avant). Proposition : seule sa croix prend le toucher.
6. *Bulle de première rencontre d'une Route* : « Ta Route : ton corps gagne ce jalon, puis le suivant », avec (h).
7. *Raccourcis d'une lettre* (WCAG 2.1.4) : un réglage pour les couper, à l'écran des options.

**Limites.** La vraie page est jouée dans le Chromium du conteneur, sans carte graphique, au doigt simulé ; graine 1. Premier contact et Le détour ont leur
partie entière à la sonde ; La lampe, Le dédale et Carmin n'ont que les essais de disposition. Le critère 5 (un joueur neuf emploie trois ordres sans qu'on
les nomme) n'a pas été essayé.

## 8. Corrections après contre-épreuve

Contre-épreuve : `docs/v2/s1/contre-s1-2c1.md`, tête bb519178, verdict **renvoyé** (D1, D2, D3 majeurs ; m1, m2 mineurs). Les cinq défauts se
reproduisent : **tous corrigés, aucun refusé**. Essais d'abord, vus échouer, commis seuls ; ceux de m2 naissent verts, puisque le code était juste,
et sont prouvés par leurs mutations. Aucun fichier de `src/logique` n'est touché. Toutes les mesures : **sous charge**.

| Défaut | Correction | Preuve |
|---|---|---|
| **D1** la bulle dit « Servir d'abord » quand le toucher l'ôte | La visée lit le champ 50 (`OR_DABORD`). Sur l'épingle qui passe déjà d'abord, ou sur son flocon : « Déjà servie d'abord : ne plus l'être » ; l'ordre donné : « Cette épingle ne passe plus d'abord. » De même par F, par la feuille, par deux touchers, et à la pause, où la trame ne montre pas encore l'ordre | essais fae4e4b5, 4 échecs ; code 46027da5 ; mutations F1 à F3 |
| **D1, suite** : à 823 × 707, le panneau de l'objectif cachait le début de cette bulle | Trouvé en relisant D1 sur la vraie page. La bulle de visée et la cause d'un jalon refusé évitent les panneaux, les boutons, la barre et la ligne d'aide : elles glissent de côté, ou passent de l'autre côté du point | essais 5e9678ae, 5ef774f9, 2 échecs ; code 5f3e7bf2 ; mutations F9 à F12 ; capture `corrections-823-deja-dabord.jpg` |
| **D2** la question se perd sans un mot | Ce que l'écran ouvre par-dessus elle (pioche, Azur à merci, addition, objectif) la garde ; elle revient dès que rien ne la couvre, et son ordre part s'il y a un jeton. Un glisser perdu la rend aussi. L'Appel, Tenir, D'abord, la Route et la Morsure suivent la même règle | essais 84bc10a9, 5 échecs, dont une vraie partie ; f272c3cf, 1 échec ; code 14766152, 1cf60346 ; mutations G1 à G10 |
| **D3** une Route alloue par image | Aucune fonction ni liste n'y naît plus par image, ses chemins s'écrivent dans des listes gardées, la toile reçoit des entiers. `ordresDans` ne fait plus calculer la réponse entière de `apercuRoute` : `cheminRouteDans` n'écrit que le chemin | essais 41a8b845, 23fc2033 ; code 4abf1bcf ; variante « route » de `allocations-ecran.mjs` ; mutations H1, H2 |
| **m1** un second jeton à la pause | [D'abord] et [Tenir] visent aussi l'Appel déjà parti, ou noté en attente d'un jeton : il reçoit l'ordre à sa première trame, comme T juste après le relâcher | essais fae4e4b5, 8 échecs ; code 46027da5 ; mutations F4 à F8 |
| **m2** sept règles sans essai | X4 : la première étiquette se compare au dernier tracé de l'ordre, forme d'avant citée. Un essai pour X2, X7, X9, X11, X12 et X13 | essais fe45e9ca ; les sept mutations prises |

**Sorties d'échec**, une par défaut majeur :

```
D1  not ok 1 - … + "Servir d'abord"   - "Déjà servie d'abord : ne plus l'être"
D2  not ok 1 - … + null, 'repos'      - { typeAppel: 'etendue', x: 40, y: 30 }, 'question'
D3  {"panneau":"aucun","route":[3,9],"debut":1000,…,"parRedessin":4674.208,"ramassages":11}   (seuil 96, 0 ramassage)
```

**Les scripts de la contre-épreuve, rejoués au code final.** D1 : la bulle, puis `prioriser` et sa ligne. D2 : la question est là après la pioche. m1 : un
seul `appeler` pour [D'abord] comme pour [Tenir]. D3 : 49,136 octets par dessin avec une Route comme
sans (avant : 297 et 49). Avec une bulle de visée, 49,136 aussi (81 avant 5f3e7bf2).

**Allocations avec trois Routes à l'écran** (une posée, une qui attend le tic suivant, une qu'on trace ; `--route`), octets par redessin :

| Fenêtre | Sans Route | Trois Routes, avant | Trois Routes, après |
|---|---|---|---|
| trames 1 000 | 90,8 | 4 674, 11 ramassages | **74,8**, 0 ramassage |
| trames 400 | 92,5 | 4 317, 11 ramassages | **77,0**, 0 ramassage |

La vue de cet essai avance d'un tic par image : ses chemins s'y refont une image sur dix, bien plus souvent qu'en jeu, et les 4 674 octets comprennent ce calcul. La
moyenne plus basse avec les Routes que sans n'a pas été expliquée ; je ne la compte pas comme un gain. L'essai entier, lancé ici sous charge, perd cinq de ses seize
variantes au délai de 110 s ; mesurées une à une, elles tiennent, et la CI le joue entier. **Limite** : la toile est muette, comme dans tout cet essai ; ce que le
navigateur alloue lui-même n'est pas mesuré.

**Trouvé en corrigeant**, chacun avec son essai : « d'abord » donné à une cible neuve se perdait quand la question remplaçait une épingle, qui ne renaît
qu'au bout de 60 tics ; un Tenir promis prenait la place d'une question ouverte ; la Lame se rangeait et l'aperçu se fermait sans un mot quand l'écran
s'ouvrait de lui-même. La table en tête de `controle.js` a deux lignes de plus, pour l'écran qui s'ouvre de lui-même et pour l'addition ou l'objectif touchés.

**Mutations** : `mutations-s2c1.mjs` en porte 92, dont 31 neuves (F 12, G 10, H 2, X 7). **91 jouées, 91 prises.** La dernière, H1, demande l'essai des allocations,
trop long ici sous charge : mesurée à la main, elle donne 3 221 octets par redessin contre 74,8, pour un seuil de 96. X2 survivait au premier essai écrit pour elle (à
gauche, la vue rattrape la croix avant le second pas) : il joue maintenant les quatre directions. Les 61 d'avant ont été rejouées à db4843ef ; après le placement de
la bulle, E9, D2, T1 et X4 de nouveau. Motifs déplacés dans d'autres sondes, rejoués et pris : `mutations-s1d` G8, `-s2a1` A1, A3, A4, A5. De `mutations-160`, les
14 qui touchent le contrôle ou les visées : prises. Les 50 sondes `--verifier` : code 0.

**Rejoué sur la vraie page** (Chromium du conteneur, graine 1) : les six tables de S1-18. Au code de db4843ef, Premier contact à 1400 × 966 (29 ordres sur 29)
et Le détour à 369 × 905 (23 sur 23) ; au code final, 65454908, Premier contact à 823 × 707 et 369 × 905 (29 et 29), Le détour à 1400 × 966 et 823 × 707 (23 et
23). Les 156 ordres partent, avec les mêmes comptes et les mêmes suites de gestes qu'au relevé d'avant ; 0 erreur de console. Au code de 5f3e7bf2, la bulle de D1
regardée à 823 × 707 et 369 × 905, une Route tracée à 1400 × 966. Le relevé de la barre au pixel n'a pas été rejoué.

**Suite complète**, lue dans la CI (« Vérification »). Au commit 65454908, qui porte tout le code et tous les essais, run 51629879358 : 3 226 essais, 3 220 réussis,
6 échecs, qui sont les six de la dette nommée ; aucun intermittent. Au commit db4843ef, avant le placement de la bulle, run 51624557947 : 3 218 sur 3 224, les mêmes
six. Les commits d'après n'ajoutent que des documents. `npm run verifier` : code 0.

**Au directeur.**
1. *[D'abord] sur l'épingle qui l'est déjà* : je garde la règle du § 2.2 du cahier du sprint, elle l'ôte, et l'écran le dit avant et après. L'autre choix, ne rien
   faire, demanderait une décision.
2. *[Tenir] sur une épingle qui passe d'abord* la remplace, et « d'abord » se perd avec elle, sans que l'écran le dise (la règle, § 2.2). Proposition : le contrôle le
   redonne à la nouvelle épingle, comme il sait déjà le faire pour un Appel qui part.
3. *La question revient* plutôt que de dire « Ordre annulé » : la contre-épreuve laissait le choix. Un ordre neuf qui demande lui aussi une épingle prend sa place.
4. *La Lame armée se range*, et le dit, quand la pioche ou Azur à merci s'ouvre ; Tenir, D'abord et la Route restent armés. 161 (a) dit que sa règle n'a pas
   changé. Proposition : la garder armée comme les autres.
5. *Décision 163 (e)*, qui n'est pas sur cette branche : à la fusion, « d'abord » sur un Appel seul (bouton gris) est à accorder avec la case [D'abord].
