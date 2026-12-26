# Contre-épreuve de l'étape u1c du lot U1 (bulles de première rencontre, Azur nommée, feuille Dévorer / Épargner)

Tâche éprouvée : U1c, tâches U1-9 à U1-11 de l'audit de conception (`audit-design.md` § 3.5, § 3.8 et § 5), sur `ui-u1`,
de 00c8cc9 (contre-épreuve d'u1b) à 87853eb (rapport `lot-u1c.md`). Cadre : décisions 125 à 127 (§ 0.25 du cahier du
J3) et 126 (quatre étapes, chacune auteur, contre-épreuve, correction et seconde contre-épreuve). Agent : l'agent des
contre-épreuves, qui n'a écrit aucun commit d'u1c.

Copies de travail :
- `/tmp/contre-u1c` (`git worktree add --detach`, à 87853eb, retirée à la fin) : copie propre (npm test, verifier, bancs) ;
- `/tmp/contre-u1c-hist` (même façon, retirée à la fin) : chaque commit d'essai rejoué seul (`git checkout <commit>`), puis
  la copie jetable des mutations (script `muter.mjs` du dossier de travail : une substitution exacte, refusée si le texte
  muté ne se lit pas une fois et une seule, restaurée après chaque passage), la sonde du masque des bulles (m6) et le
  registre jetable de J3-111 (§ 7).

Toutes les commandes sous `nice -n 19`, **sous charge** (4 cœurs partagés avec d'autres sessions, charge moyenne de 4 à
7,5) : aucune durée ci-dessous n'est une mesure du jeu. Aucun run de CI lancé ni lu (le lot n'en cite aucun).

**Verdict : tenu.** Chaque critère porté est reproduit : l'ordre essai / code des cinq paires (16 commits), 16 essais sur
16 dans les trois fichiers neufs, la suite complète avec les seuls six échecs de la dette, le vérificateur, la place de la
feuille et l'estimation de sa hauteur sous Node au pixel près, les bords des cartes au pixel sur les deux captures
commises, et deux bancs rejoués à 87853eb (Le détour 823 × 707, Premier contact 823 × 707 avec `MILIEU=1500`) : 68
captures, plus petit texte 14 px, 0 texte coupé, 0 chevauchement de places, chaque bulle une seule fois, aux tics du
rapport. Sur 30 mutations, 27 sont prises ; les trois survivantes révèlent des essais plus faibles que ce qu'ils disent
(m1 à m3), pas un code faux. Aucun défaut bloquant ni majeur. Restent six mineurs (m1 à m6), trois remarques de forme, et
les neuf Choix de l'auteur, que je reprends au § 6 avec mon avis.

## 1. Ordre des commits : chaque essai précède son code

`git log --reverse --name-status 00c8cc9..87853eb` : chaque commit d'essai ne touche que `tests/`, chaque commit de code
que `src/interface/`, `src/jeu/` et `tools/banc/`, le dernier (87853eb) que `docs/`. `git diff --stat 00c8cc9 87853eb --
src/logique` est vide : aucune règle de la logique, aucune donnée de lieu ne change. Pour chaque commit d'essai, à son
arbre : `nice -n 19 node --test tests/rencontres-u1.test.mjs` (et `azur-u1`, `merci-u1`, `banc-ui-u1`, s'ils existent).

| Paire | Essai (seul, `tests/` uniquement) | Échecs à l'essai | Code | Verdict |
|---|---|---|---|---|
| U1-9 | 204e867, corrigé en c883e94 avant le code | à c883e94 : `rencontres-u1` échoue au chargement (fichier entier, `rencontres.js` absent) ; fumée du banc 1 sur 1 (`'bulle'` absent des places) | 7b9154b | tenu |
| U1-10 | 12e8d25, corrigé en 59eee85 avant le code | à 3dbb283 et 59eee85 : `azur-u1` échoue au chargement (`celluleAzur` absent de `vue-ecran.js`) | e553526 | tenu |
| U1-9 (murs, corps, étiquettes) | aff23ce, corrigé en 3dbb283 avant le code | à 3dbb283 : 1 sur 7, « 823 × 707 : la bulle (444, 310, 270 × 96) sur la pierre ou le corps », `murs: 230`, `corps: 0` | 8716399 | tenu |
| U1-11 | 94291e4, corrigé en 23e3489 avant le code | à 23e3489 : 4 sur 4 | ec18293 | tenu |
| U1-9 (Économie élargie) | e8e53ba | 1 sur 8, l'essai neuf | c474c2f | tenu |

- À 87853eb, les trois fichiers passent : 16 sur 16 (rencontres-u1 8, azur-u1 4, merci-u1 4 ; § 2).
- Les quatre corrections d'essai avant code citent leur forme d'avant dans le commit (et 23e3489 aussi dans l'essai) :
  c883e94 (le bandeau lit une vraie trame ; « les assertions ne changent pas » : vrai, `git show c883e94 -- tests` ne
  change que la vue et la caméra) ; 3dbb283 (seuls les murs du dedans de la boîte comptent : le dehors du disque est fait
  de cellules `PROPRIO_MUR`, la vignette ; c'est un essai rendu plus étroit, mais avant le code, et le motif est juste :
  l'essai d'avant ne pouvait passer sur aucune place) ; 59eee85 (la ligne d'Azur au champ 23 est VIDE au tic 1 : l'aide
  pose la ligne ; deux assertions ajoutées) ; 23e3489 (`relever()` prend un texte, non une liste).
- La seule refonte d'un essai existant est `tests/banc-ui-u1.test.mjs` (deux lignes ajoutées : `'bulle'` parmi les
  places relevées). Aucun essai sauté, retiré, renommé ni affaibli après son code.
- Commits : 16 titres « v2 : » ; chaque message finit par les deux lignes exigées. Aucun nom de personne ni d'appareil
  dans les ajouts (`git diff 00c8cc9 87853eb -- . ':!*.png' | grep` sur chemins personnels, adresses et noms d'appareils :
  rien).
- Branche : `gh api repos/drake-calahan/plasmode/branches/ui-u1` rendait 87853eb, la tête éprouvée, avant mon commit.

## 2. Critères portés, rejoués

| Critère porté (rapport de l'auteur) | Ma commande | Constat | Verdict |
|---|---|---|---|
| U1-9 : une bulle à la fois, une seule fois par campagne, gardée dans l'état de l'écran et la sauvegarde (125 d) | `node --test tests/rencontres-u1.test.mjs` ; mutations C2, C3, C4, T1, T2, T4 (§ 3) ; bancs | 8 sur 8. Au banc du Détour : objectif 0, épingle 60, Pont 560, Cœur repu 1 320, menace 1 800, Délié 3 660 ; à Premier contact : épingle 60, Azur 860, Pont 1 160, Délié 1 280, Cœur repu 1 460 ; chacune une fois. La sauvegarde est une clé de la mémoire locale hors du conteneur (Choix 2, § 6) ; l'appel de la page qui l'écrit n'a pas d'essai (m3) | tenu (m3) |
| U1-10 : `scene()` rend l'étiquette « Azur » à la première trame où Azur a une cellule révélée | `node --test tests/azur-u1.test.mjs` ; mutations A1 à A7 ; banc de Premier contact | 4 sur 4 ; au banc, `contact-07-bulle-azur` (tic 860) : anneau et étiquette « Azur », bulle « Première rencontre » ancrée sur la même cellule | tenu (m2) |
| U1-11 : la feuille tient dans `HAUTEUR_FEUILLE × e` | `node --test tests/merci-u1.test.mjs` ; le même calcul refait à part (`node -e`) ; `disposition()` sous Node ; pixels des bords des cartes | place (64, 507, 583 × 200) à e = 1 et (80, 696, 1096 × 270) à e = 1,35 ; estimation 187 px dans 200 et 215 dans 270, entête 530 dans 555 et 711 dans 1 068, comme le rapport ; bords des cartes `#ff6a4d` / `#6cb2ff` de y 572 à 666 (823) et 775 à 877 (1400) : 40 et 88 lignes libres sous la dernière ligne de bord (41 et 89 px comptés jusqu'au bas de l'écran) ; au banc, le DOM de la feuille dit « Le cœur d'Azur ne tient plus · 0:17 », « Temps arrêté : choisis », et les deux effets aux mots du rapport | tenu |
| Seuils § 3.3 et § 3.4 (14 px en 823, 19 en 1400 ; couleurs de l'audit) | bancs ; `STYLE` lu par les essais ; mutations A6, F4 | plus petit texte 14 px sur mes 68 captures en 823 ; les couleurs `#f1ead6`, `#17130c`, `#6cb2ff`, `#04121f`, `#ff6a4d` sont dans `STYLE` ou au dessin (essais, mutations prises). Je n'ai pas rejoué le banc en 1400 : le 19 px de Premier contact en 1400 × 966 est **non reproduit** par moi (les captures commises `u1-11/1400/` le montrent à l'œil) | tenu en 823 ; 1400 non reproduit |
| Aucun chevauchement de places au banc | `LIEU=detour` et `LIEU=contact MILIEU=1500`, 823 × 707, à 87853eb (commande du rapport) | 0 chevauchement sur 37 + 31 captures ; 0 texte coupé. La bulle couvre pourtant le coin de la plaque de l'étiquette d'objectif sur la toile, qui n'est pas une place relevée (m4) | tenu (m4) |
| npm test (seuls les 6 de la dette) et npm run verifier | `nice -n 19 npm test` ; `nice -n 19 npm run verifier` | 2 252 essais, 2 246 passent, 6 échouent : 453, 454, 573, 575, 576 et 2093, les six de la dette (coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2 ; 24 min 0 s sous charge. Vérificateur : code 0, « 226 fichiers, syntaxe correcte » | tenu |
| Poussée de ui-u1 | `gh api …/branches/ui-u1` | 87853eb | tenu |
| Interface seulement, l'écran ne lit que la trame | `git diff --stat 00c8cc9 87853eb -- src/logique` ; lecture de `rencontres.js` ; `tests/frontiere.test.mjs` dans la suite | vide ; `rencontres.js` ne lit que la vue et `controle.etat()` (la feuille ouverte) ; frontière passe | tenu |

Bancs (rapports JSON et captures dans le dossier de travail, hors dépôt) :

```
LIEU=detour SORTIE=<travail>/banc-detour823 nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs \
  --largeur 823 --hauteur 707 --attente 3000 \
  --requete "mute&touch&banc&campagne=1&lieu=detour&graine=2&automate=scripte&vitesse=0&dpr=0.5"
LIEU=contact MILIEU=1500 SORTIE=<travail>/banc-contact823 nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs \
  --largeur 823 --hauteur 707 --attente 3000 \
  --requete "mute&touch&banc&campagne=1&lieu=contact&graine=2&automate=scripte&vitesse=0&dpr=0.5"
```

Places de la bulle relevées au DOM (823 × 707), identiques à celles du rapport : Détour objectif (501, 383, 270 × 94),
épingle (298, 179, 270 × 75), Pont (362, 170), repu (450, 202), menace (545, 294), Délié (545, 172) ; Premier contact
Azur (432, 155, 270 × 75), Pont (283, 297) puis (308, 104) au tic 1 200 (le rapport dit (283, 146) : la place suivante
après que le corps a poussé), Délié (545, 172), repu (283, 137).

## 3. Mutations (copie jetable de 87853eb, une à la fois)

Essais rejoués : `tests/rencontres-u1.test.mjs`, `tests/azur-u1.test.mjs`, `tests/merci-u1.test.mjs` (16 essais) ; pour
C5, aussi `ui-u1`, `page-j2`, `frontiere`, `robot-ecran-j2` et `page-acte2` (les fichiers qui lisent `principal.js`).

| # | Mutation | Origine | Résultat |
|---|---|---|---|
| C1 | signe : le temps du scalpel `tic − tEffet` au lieu de `tEffet − tic` | à moi | prise (textes des bulles) |
| C2 | ordre : la file des bulles parcourue à l'envers | à moi | prise (3 essais) |
| C3 | oubli d'état : la bulle montrée n'est pas marquée vue | à moi | prise |
| C4 | oubli d'état : `effacer()` garde la clé des rencontres | à moi | prise |
| C5 | oubli d'état : la page ne note jamais les vues (`principal.js`, `enreg.noterRencontres` retiré) | à moi | **survit** (89 essais sur 89) : m3 |
| T1 | bulle gardée 20 s au lieu de 10 | essai (en-tête) | prise |
| T2 | la croix ne ferme pas | essai | prise |
| T3 | bulle montrée hors de u1 (acte II) | essai | prise |
| T4 | vues non relues d'une séance à l'autre | essai | prise |
| T5 | panneaux fixes ignorés par `placeBulle` | essai | prise |
| T6 | murs non lus | essai | prise |
| T7 | corps non lu (`Q[i] === JOUEUR` jamais compté) | essai | **survit** : m1 |
| T8 | étiquettes de la toile non lues | essai | prise |
| T9 | l'Économie à sa place nominale | essai | prise |
| T10 | Cœur repu sans attendre la Poussée | à moi | prise |
| T11 | l'objectif ne se ferme pas au premier Appel | à moi | prise |
| A1 | anneau d'Azur hors de u1 | essai | prise |
| A2 | première cellule dans l'ordre de lecture | essai | prise |
| A3 | rayon non mis à l'échelle | essai | prise |
| A4 | étiquette d'Azur absente des étiquettes évitées | essai | prise |
| A5 | anneau sur une cellule d'un autre organisme (la seconde passe de `celluleAzur` prend toute cellule non vide) | essai | **survit** : m2 |
| A6 | liseré noir de l'anneau absent | essai | prise |
| A7 | bulle d'Azur ancrée sur la première cellule lue, non sur celle de l'anneau | essai | prise |
| F1 | cartes hors de u1 | essai | prise |
| F2 | signe de l'Humeur d'après Épargner (`h − 3`) | essai (« un effet sans le chiffre lu ») | prise |
| F3 | « Temps arrêté » quand le temps court | essai | prise (3 essais) |
| F4 | bord d'Épargner rouge | essai | prise |
| F5 | la pause non passée à la feuille | à moi | prise |
| F6 | l'entête de la feuille jamais montrée | à moi | prise |
| F7 | interligne de l'effet à 26 px (la feuille plus haute que sa place) | essai | prise |

Le cahier ne nomme aucune mutation pour U1-9 à U1-11 ; les en-têtes des essais en nomment 22, toutes jouées ci-dessus.
27 prises sur 30 ; les trois survivantes sont au § 5.

## 4. Lecture du diff, ligne à ligne

- `src/interface/rencontres.js` (neuf) : les déclencheurs ne lisent que la vue (champs 3, 9, 11, 13, 14, 15, 23, 26) et la
  feuille ouverte de `controle.etat()` ; une bulle à la fois (`courante`), les autres en attente (`attente`), marquées vues
  quand elles se montrent ; aucune allocation par trame (objets repris). Le bit « objectif » est unique pour la campagne
  (m6).
- `src/interface/hud.js` : `placeBulle` (six côtés, trois écarts, couverture des panneaux, des étiquettes, des murs du
  dedans et du corps ; la place d'avant gardée si libre) ; `largeurEconomie` (estimation à 7,4 px par signe, comme
  `hauteurBulle`) ; `feuilleJ2` sous u1 rend des cartes ; feuille de style des cartes et de la bulle. Hors de u1, rien ne
  change (`m.bulle` vaut null, la feuille Traiter du J2 est rendue comme avant : mutations T3 et F1 prises).
- `src/interface/lentilles.js` : `anneauAzurDans` et son dessin, sous u1 ; l'étiquette « Azur » entre dans
  `etiquettesScene`, mais l'étiquette « Objectif · flocon riche » n'y est pas (m4).
- `src/interface/vue-ecran.js` : `celluleAzur`, deux passes sur la maille, sans objet neuf.
- `src/interface/textes/acte1.js` : les sept textes des bulles, mot pour mot ceux de l'audit (§ 3.5), deux chiffres lus
  dans la trame ; `feuilleTraiterCartes` aux mots de la maquette `contact-2-merci-823` ; l'Humeur d'après Épargner est
  `max(h + 3, 3)`, la règle de `src/logique/traiter.js` l. 177 (`MERCI.epargner = 3`).
- `src/jeu/enregistrement.js` : `rencontres()` / `noterRencontres()`, clé `plasmode.v2.rencontres.<nom>` effacée par
  `effacer()` ; `src/jeu/principal.js` : `nom` vaut `'acte1'` pour toute la campagne du J2 (l. 201), donc « une fois par
  campagne » est bien une fois par campagne ; `effacer()` n'est appelé qu'à la fin de l'acte et à [Rejouer l'acte]
  (l. 341 et 541), jamais à la fin d'un lieu ; la clé du redessin passe de 12 à 13 cases (la version des rencontres).
- `tools/banc/ui-u1-captures.mjs` : `'bulle'` parmi les places relevées, capture de chaque bulle et de la feuille
  Traiter.
- Aucune donnée de lieu, aucune règle neuve de jeu ; aucun relevé du rapport que je n'aie retrouvé, aux réserves du § 2
  (1400 non rejoué) et de la remarque r3.

## 5. Défauts

**m1 (mineur) : l'essai qui dit garder le corps ne le garde pas.**
- Constat : l'en-tête de l'essai « la bulle ne couvre ni un mur, ni le corps, ni une étiquette de la toile » nomme la
  mutation « le corps non lu » ; elle survit (T7). Au tic 1 du Détour, aucune des places candidates de la bulle d'objectif
  ne touche le corps : l'essai n'a échoué, avant le code, que sur les murs (à 3dbb283 : `murs: 230`, `corps: 0`). La part
  « corps » de 8716399, venue des captures `detour-06` et `detour-18` du premier banc, n'est gardée par aucun essai.
- Reproduction : `muter.mjs`, T7 (`if (i >= 0 && Q[i] === JOUEUR) couvre += pas * pas;` → `if (false) …`) : 16 sur 16.
- Attendu : un essai seul, vu échouer sous T7 : une ancre dont la première place candidate libre de panneaux tombe sur des
  cellules `JOUEUR` (par exemple une vue du Détour où l'on pose le corps sous la place « au-dessus à droite »).

**m2 (mineur) : l'essai de `celluleAzur` dit qu'une cellule du joueur au centre ne compte pas, sans en poser une.**
- Constat : `tests/azur-u1.test.mjs`, premier essai : le commentaire « une cellule du joueur au centre exact ne compte
  pas » n'est suivi que de `assert.ok(v.proprio.some(p => p === F.JOUEUR))` ; aucune cellule du joueur n'est posée près du
  centre des cellules d'Azur. La mutation A5 (la seconde passe prend toute cellule non vide) survit.
- Reproduction : `muter.mjs`, A5 (`if (Q[i] !== org) continue;` → `if (Q[i] === 0) continue;`) : 16 sur 16.
- Attendu : poser une cellule `JOUEUR` (ou un mur) au centre exact des cellules d'Azur et attendre toujours une cellule
  d'Azur ; essai seul, vu échouer sous A5.

**m3 (mineur) : la page qui écrit la liste des bulles vues n'a pas d'essai.**
- Constat : `noterRencontres()` est gardé par l'essai de l'enregistrement, mais son appel par la page
  (`principal.js`, `lireRencontres`) ne l'est par rien : sans lui, chaque rechargement remontrerait toutes les bulles, et
  la décision 125 (d) (« gardée dans … la sauvegarde ») ne serait plus tenue en jeu.
- Reproduction : `muter.mjs`, C5 : 89 essais sur 89 dans les huit fichiers qui lisent `principal.js` ou les bulles. À la
  lecture, le code de 87853eb est juste (`rencontresNotees` comparé au masque à chaque trame lue).
- Attendu : un essai de la page (comme `page-j2.test.mjs`) qui lit la mémoire locale après une bulle, ou une fumée du
  banc qui recharge et ne revoit pas la bulle ; à faire avec la correction d'u1c ou à U1d.

**m4 (mineur) : la bulle d'objectif couvre le coin de la plaque « Objectif · flocon riche », et le rapport dit le
contraire.**
- Constat : l'étiquette de l'objectif sur la toile (`anneauObjectifDans`, U1-3) n'entre pas dans `etiquettesScene`
  (`lentilles.js` l. 865 à 874 : flèche, Azur, marques, étiquettes posées) : la bulle ne l'évite que par hasard. Sur
  `u1-9/detour-04-bulle-objectif.png` (commise) et sur ma capture du même tic, le bas gauche de la bulle (x 502 à 520,
  y 469 à 476) est posé sur le haut droit de la plaque or (x 340 à 520, y 469 à 490) : 129 pixels crème dans la plaque.
  Le mot « riche » reste lisible. `lot-u1c.md` § 5 dit : « elle ne couvre ni la pierre ni l'étiquette « Objectif · flocon
  riche » ». Le relevé des chevauchements du banc ne le voit pas : il ne compare que les places du DOM.
- Reproduction : `python3 -I` sur la capture : pixels or (r > 180, 120 < g < 215, b < 130) de la plaque, colonnes 345 et
  495 de y 469 à 490 ; pixels `#f1ead6` dans x 340 à 520, y 469 à 490 : 129, de x 502 à 520 et y 469 à 476.
- Attendu : l'étiquette de l'objectif dans `etiquettesScene` (audit § 3.6 : l'objectif passe avant Azur et les puces),
  essai d'abord (la bulle d'objectif du Détour au tic 1 ne coupe pas la plaque), à la correction d'u1c ou à U1-12 ; et la
  phrase du § 5 du rapport corrigée.

**m5 (mineur) : « Pont (et chaque structure) » : les autres structures de l'acte I n'ont pas de bulle, et le rapport ne le
dit pas.**
- Constat : l'audit (§ 3.5) a une ligne « Pont (et chaque structure) | première puce du type ». `BULLES` n'a que `pont`.
  Au banc du Détour, les puces « Artère » (tic 320), « Tronc » (680) et « Veine en déclin » (1 900) paraissent sans bulle,
  de même à Premier contact (Artère 360, Tronc 1 320, Veine en déclin 2 420). Le rapport parle des « sept bulles du
  § 3.5 » sans relever ce manque ni au § 2 (non fait) ni au § 7 (au directeur). L'audit ne donne aucun texte pour ces
  structures (« depuis `decrire()` », qui ne rend que des mesures : « longueur 12, 31 % du flux ») : les écrire serait
  des textes neufs, donc une décision.
- Reproduction : textes des puces relevés dans les rapports JSON de mes deux bancs (rôles `emergence*`).
- Attendu : au directeur, avec ma proposition : une bulle par type de structure de l'acte I (Artère, Tronc, Veine en
  déclin), textes à écrire par la conception et à faire passer `relever()`, à verser avec ceux du Choix 1 ; ou bien la
  décision que le Pont seul a sa bulle. Dans les deux cas, la ligne au § 2 du rapport.

**m6 (mineur) : un seul bit « objectif » pour toute la campagne : la proposition du Choix 3 ne marcherait pas.**
- Constat : le masque des vues a un bit par entrée de `BULLES`, dont un seul pour l'objectif ; un lieu suivant qui aurait
  son texte dans `BULLES_OBJECTIF` ne montrerait jamais sa bulle une fois celle du Détour vue. Le Choix 3 de l'auteur
  propose justement « un texte par lieu dans `BULLES_OBJECTIF` ».
- Reproduction : sonde `objectif-bit.mjs` (copie jetable, un texte d'essai posé pour `contact`, le gisement visé posé au
  champ 14) : « Détour : bulle objectif ; masque des vues 1 » puis « Premier contact après le Détour : bulle null ;
  campagne neuve : objectif ».
- Attendu : aujourd'hui sans effet (le Détour seul a un texte) ; si le directeur adopte le Choix 3, un bit d'objectif par
  lieu (ou la clé du lieu dans le masque), essai d'abord.

Remarques de forme (sans effet sur le verdict) :
- r1 : `lot-u1c.md` § 1 dit « les trois corrections d'essai avant code » et en liste quatre (c883e94, 3dbb283, 59eee85,
  23e3489).
- r2 : mon banc du Détour à 87853eb a 37 captures (la bulle du Délié est `detour-36`), celui du rapport 38 à 8716399
  (`detour-37`) ; à Premier contact, la bulle du Délié vient au tic 1 280 dans mon passage, 1 300 dans le rapport. Les
  pas du banc ne sont pas fixes (le temps de la page) ; les bulles, leurs textes et leurs places sont les mêmes.
- r3 : le Choix 2 (§ 6) s'écarte de la lettre de 125 (d) ; il est porté au directeur par l'auteur, comme il le faut.

Limites déclarées par l'auteur, retrouvées : la bulle touche la puce « Pont » (`detour-10`) et couvre le haut d'une
épingle en 1400 (`u1-11/1400/contact-07`) ; pas de banc du Détour en 1400 ; l'allocation d'un redessin avec bulle ou
cartes n'est pas mesurée. J'ai aussi sondé sous Node une bulle ancrée sous le bord haut de la feuille ouverte (la feuille
n'est pas dans `PLACES_BULLE`) : en 823 × 707 et 1400 × 966, la bulle se pose au-dessus, sans la couvrir (sonde
`feuille-bulle.mjs`) ; pas de défaut.

## 6. Les Choix de l'auteur (`lot-u1c.md` § 7), avec mon avis

1. Textes des bulles neufs, à verser avec le carnet : d'accord ; ils sont mot pour mot ceux de l'audit (décision 125 c les
   adopte sous réserve de `relever()`, que l'essai fait).
2. Liste des vues hors du conteneur PLSM : c'est un écart à la lettre de 125 (d) (« dans la sauvegarde de campagne (bloc
   d'interface) »), dit au directeur. Avis : acceptable jusqu'au prochain changement de version du conteneur, comme
   proposé ; noter que la clé vit dans la mémoire locale et non dans le stockage de la sauvegarde : sans mémoire locale,
   les bulles reviennent à chaque séance (l'essai l'accepte : « sans mémoire locale : rien, sans erreur »). À trancher.
3. Bulle d'objectif au Détour seul : d'accord sur le fond, mais voir m6 avant d'ajouter des textes.
4. Cœur repu après la Poussée ouverte : d'accord (§ 3.8 de l'audit).
5. Fermeture par la feuille de la chose, l'objectif au premier Appel : d'accord ; la bulle du Cœur repu se ferme à la
   feuille d'une épingle (le geste qu'elle demande), ce qui est cohérent.
6. Anneau d'Azur tant qu'Azur a une cellule révélée : d'accord, à classer à U1-12.
7. « Cœur d'Azur · 0:17 » sur la toile non fait : d'accord pour U1-12, essai d'abord.
8. Borne « + 5 » non dite sous u1 : d'accord avec la maquette ; la borne est une règle que le joueur subit au retour
   d'Azur : la dire à U1-13, comme proposé.
9. Titre de la feuille en cartes à 14 px : d'accord (au seuil de 125 e, mesuré au banc).

## 7. J3-111 et registre

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| J3-111 | `nice -n 19 node tools/verif-j3.mjs --taches --base 63f7fb1` dans la copie jetable à 87853eb (retirée), ce rapport commis en local (commit jetable, non poussé), et sept lignes ajoutées à `taches.md` sans commit : U1a (§ 8.7 de `lot-u1a.md`, dernier commit 79f6638 comme le demande m4 de `contre-u1a-b.md`), `contre-u1a.md` (f2f4511), `contre-u1a-b.md` (227d4a0), U1b (§ 6 de `lot-u1b.md`), `contre-u1b.md` (00c8cc9), U1c (§ 6 de `lot-u1c.md`, telle qu'écrite) et la ligne ci-dessous (avec le commit jetable) | code 1 pour les seules 43 violations « commit absent » de tâches anciennes dont les commits ne sont pas sur `ui-u1` (comme à `contre-u1b.md` § 7) ; 0 violation et 0 attente pour U1a, U1b et U1c ; 0 « commit hors tâche », 0 « essais avant le code », 0 violation de contre-épreuve. La ligne U1c de `lot-u1c.md` (dernier commit 1ead12d, le rapport 87853eb ne touchant que `docs/`) se verse telle quelle | tenu |

Ligne de registre (J3-111, à verser par qui tient les registres, décision 126 ; je ne touche pas à `taches.md`) :

```
| contre-épreuve | U1 | U1c | agent des contre-épreuves (n'a écrit aucun commit d'U1c) | le commit « v2 : contre-épreuve, u1c » (celui de contre-u1c.md, juste après 87853eb, la tête d'U1c) | idem | ordre essai/code rejoué commit par commit : U1-9 rencontres-u1 au chargement et fumée du banc 1 sur 1 à c883e94, 0 à 7b9154b ; U1-10 azur-u1 au chargement à 59eee85, 0 à e553526 ; U1-9 murs 1 sur 7 à 3dbb283 (murs 230), 0 à 8716399 ; U1-11 4 sur 4 à 23e3489, 0 à ec18293 ; U1-9 Économie 1 sur 8 à e8e53ba, 0 à c474c2f. Mutations sur une copie de 87853eb, une à la fois : 27 sur 30 prises (les 22 nommées par les essais, et à moi C1 à C5, T10, T11, F5, F6) ; T7 (corps non lu) survit : m1 ; A5 (anneau sur un autre organisme) survit : m2 ; C5 (la page ne note pas les vues) survit : m3. Bancs rejoués à 87853eb (Le détour 823, Premier contact 823 MILIEU=1500) : 68 captures, 14 px, 0 coupé, 0 chevauchement, chaque bulle une fois aux tics du rapport ; feuille 187/200 et 215/270 estimés, cartes de y 572 à 666 et 775 à 877 au pixel. npm test : 2 252, les six de la dette ; verifier code 0 | tenu (m1 à m3 essais plus faibles que leur en-tête ; m4 bulle sur la plaque de l'objectif, rapport à corriger ; m5 structures autres que le Pont sans bulle, non déclaré ; m6 un seul bit d'objectif par campagne ; au directeur avec les Choix 1 à 9 de lot-u1c.md) | docs/v2/j3/ui-u1/contre-u1c.md |
```
