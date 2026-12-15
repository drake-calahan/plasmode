# Lot U1c du J3 — étape u1c du lot U1 (bulles de première rencontre, Azur nommée, feuille Dévorer / Épargner)

Branche `ui-u1`, partie de 00c8cc9 (contre-épreuve d'u1b). Source : l'audit de conception (`audit-design.md`, § 3.5,
§ 3.8, § 4 et § 5, tâches U1-9 à U1-11, dans l'ordre du § 5) et ses maquettes (`maquettes/detour-1-debut-823`,
`detour-2-scalpel-823`, `detour-4-pc-milieu-1400`, `contact-1-azur-823`, `contact-2-merci-823`), dans le dossier de
travail `plasmode-v2/travail/ui-u1/` du projet ; décisions 125 c et 125 d (bulles : une à la fois, une fois par
campagne, gardées dans l'état de l'écran et la sauvegarde). Chaque tâche : l'essai sous Node d'abord, vu échouer et
commis seul, puis le code dans un autre commit, puis le banc rejoué sur des lieux nommés, ses captures regardées et
comparées à la maquette. Interface seulement : aucun fichier de `src/logique` ne change (`git diff --stat 00c8cc9..HEAD` :
`src/interface/{ecran-j2,hud,lentilles,rencontres,vue-ecran}.js`, `src/interface/textes/acte1.js`,
`src/jeu/{enregistrement,principal}.js`, `tools/banc/ui-u1-captures.mjs` et des essais). L'écran ne lit que la trame
(`tests/frontiere.test.mjs` passe).

## 1. Fait

| Tâche | Essai (vu échouer) | Code | Ce qui change |
|---|---|---|---|
| U1-9 | 204e867 (`rencontres.js` absent, ERR_MODULE_NOT_FOUND ; `'bulle'` absent des places du banc), corrigé avant le code en c883e94 | 7b9154b | Module neuf `src/interface/rencontres.js` : les sept bulles du § 3.5 (objectif du lieu, épingle, menace, Cœur repu, Délié, Pont, Azur), chacune déclenchée par la trame seule (champs 3, 9, 11, 13, 14, 15, 23, 26) ; une à la fois, dans l'ordre de `BULLES` quand plusieurs tombent ensemble ; une seule fois par campagne (masque `vues()`) ; fermée par la croix, le premier geste sur la chose (sa feuille ouverte ; l'objectif au premier Appel) ou `DUREE_BULLE` = 10 s d'écran. Textes dans `textes/acte1.js` (`BULLES_TEXTES`, `BULLES_OBJECTIF`) aux mots de l'audit ; le titre de la bulle d'objectif est le nom du lieu lu par `nomLieu` (`textes/campagne.js` seul nomme les lieux, essai I5). `hud.js` : `placeBulle` (270 px × e, six places autour de la chose, hors des panneaux fixes, trait crème vers elle ; le Délié sous l'Économie, sans trait), rendu DOM (titre, texte, croix « × », trait), sous u1 seulement. `enregistrement.js` : `rencontres()` et `noterRencontres()` (clé `plasmode.v2.rencontres.<nom>` de la mémoire locale, effacée avec la sauvegarde ; le conteneur PLSM ne change pas). `principal.js` : lues à chaque trame et à [Commencer], avancées à chaque image, notées à chaque bulle ; pas d'acte II. |
| U1-9 (banc) | aff23ce (« 823 × 707 : la bulle (444, 310, 270 × 96) sur la pierre ou le corps »), corrigé avant le code en 3dbb283 (seuls les murs du dedans de la boîte ronde comptent) | 8716399 | Venu du premier banc (`detour-04`, `-06`, `-18` : la bulle sur la pierre ou sur le corps) : `placeBulle` essaie six côtés à trois écarts (28, 70, 112 px × e) et prend la première place qui ne couvre ni le point, ni un panneau fixe, ni une étiquette de la toile, ni un mur du dedans de la boîte, ni le corps (un relevé par cellule de la toile) ; sinon celle qui en couvre le moins ; une bulle posée garde sa place tant qu'elle reste libre. |
| U1-9 (banc) | e8e53ba (« 823 × 707 : la bulle (308, 72, 270 × 96) sur l'Économie élargie (523, 8, 292 × 156) ») | c474c2f | Venu du banc de Premier contact (`u1-10/contact-10` à `-14` : 5 chevauchements `economie`/`bulle`, 20 × 38 px) : le panneau Économie, ancré à droite, s'élargit vers la gauche pour la puce Délié au-delà de sa place nominale ; `largeurEconomie` estime sa largeur vraie depuis ses lignes et `placeBulle` compte ce rectangle. |
| U1-10 | 12e8d25 (`celluleAzur` absent de `vue-ecran.js`, SyntaxError à l'import), corrigé avant le code en 59eee85 (la ligne d'Azur au champ 23 est VIDE au tic 1) | e553526 | `vue-ecran.js` : `celluleAzur(vue)`, la cellule révélée d'Azur la plus proche du centre de ses cellules révélées (−1 sans elle). `lentilles.js` : sous u1, `scene()` rend l'anneau bleu `#6cb2ff` (rayon 15 px × e, trait 3 px sur un liseré sombre de 7 px) et l'étiquette « Azur » à sa droite (plaque bleue, texte `#04121f`), comptée par `etiquettesScene` (les puces et la bulle l'évitent). La bulle « Azur, la rivale » s'ancre sur la même cellule. |
| U1-11 | 94291e4 (0 sur 4 : « la feuille dit ses cartes : undefined », « STYLE porte : … », « null !== '1' »), corrigé avant le code en 23e3489 (`relever()` prend un texte) | ec18293 | Sous u1, la feuille Traiter devient deux cartes côte à côte : `textes/acte1.js` `feuilleTraiterCartes` (titre « Le cœur d'Azur ne tient plus · 0:18 », ligne « Azur : 26 cellules · Trésor 2 S · Humeur − 1 », effets « Toute Azur meurt et tombe au sol en lysat. Le laborantin le saura : Vigilance + 4 au lieu suivant. » et « Humeur d'Azur − 1 → 3. Tes Morsures sur elle sont levées ; elle reviendra. ») et `ARRET_CHOISIS` (« Temps arrêté : choisis ») ; `hud.js` (`feuilleJ2` reçoit `u1` et `pause` de `modeleJ2` ; feuille de style `data-cartes` : deux colonnes égales, bords 2 px `#ff6a4d` et `#6cb2ff`, nom à `--t-gros`, effet à `--t` `#c9c1ab`, titres de section cachés) ; `ecran-j2.js` (entête en tête de la feuille : titre gras et badge or « ❚❚ Temps arrêté : choisis » tant que le temps est arrêté). Hors de u1 rien ne change (`hud-j2.test.mjs`, `ecran-j2.test.mjs` inchangés). |
| banc | — | 1ead12d | `tools/banc/ui-u1-captures.mjs` : une capture `feuille-traiter` à la première image où la feuille Traiter est ouverte (le banc ne la prenait pas : la merci ne paraissait que sous la carte de fin). |

Refontes d'essais existants : `tests/banc-ui-u1.test.mjs` (deux lignes ajoutées par 204e867 : `'bulle'` attendu parmi
les places relevées) ; aucun autre essai existant n'est touché. Aucun essai n'est sauté, affaibli, renommé ni retiré. Les
trois corrections d'essai avant code (c883e94, 3dbb283, 59eee85, 23e3489) citent leur forme d'avant dans le commit, et
23e3489 aussi dans l'essai.

## 2. Non fait

- **La bulle n'évite pas les puces d'apparition du DOM** (« Pont », « Artère »…) : elles sont posées après la bulle
  (`pucesEcranDans`, qui évite les places fixes mais pas la bulle). Sur `u1-9/detour-10-bulle-pont`, la bulle couvre le
  bord droit de la puce « Pont » d'une dizaine de pixels (le mot reste lisible). À reprendre avec U1-12 (ordre de
  priorité des étiquettes), essai d'abord.
- **L'étiquette « Cœur d'Azur · 0:17 » sur la toile** (maquette `contact-2-merci-823`) n'existe pas : ni l'audit (§ 5,
  U1-11 : « `hud.js` (`feuilleJ2` …), `textes/acte1.js` ») ni une tâche ne la nomme ; le décompte est dans le titre de la
  feuille. Choix, § 7.
- **Pas de banc 1400 × 966 du Détour pour les bulles** : la place à e = 1,35 est essayée sous Node (essais « au Détour,
  la bulle de l'objectif … en 823 × 707 et 1400 × 966 » et « la bulle évite … l'Économie élargie ») ; Premier contact est
  passé au banc en 1400 × 966 (§ 4, § 5).
- **La bulle n'évite pas les marques de la toile autres que les étiquettes** (épingles, cercles) : sur
  `u1-11/1400/contact-07-bulle-azur`, son bord bas couvre le haut d'une épingle. À reprendre avec U1-12.
- **L'allocation d'un redessin avec une bulle ou la feuille en cartes** n'est pas mesurée à part : `tests/ecran-allocations.test.mjs`
  passe (seuils 96 et 256 octets) mais ne pose ni bulle ni u1.

## 3. Écarts à la maquette (et pourquoi)

1. **L'étiquette « Azur » est à droite de l'anneau** (`u1-10/contact-07-bulle-azur`), la maquette `contact-1-azur-823` la
   pose au-dessus à gauche. Elle suit la règle des étiquettes de la toile (à droite de la marque, comme « Objectif ·
   flocon riche » est sous son anneau) et entre dans `etiquettesScene` ; la priorité des étiquettes est U1-12.
2. **L'anneau d'Azur reste tant qu'Azur a une cellule révélée** (sous u1), la maquette ne montre qu'un instant. Il suit la
   cellule la plus proche du centre de ses cellules révélées : sur `u1-11/contact-30-feuille-traiter`, il est sur le cœur
   d'Azur à merci. Choix, § 7.
3. **La bulle de la merci n'existe pas** et la maquette n'en a pas : conforme.
4. **Feuille Traiter** (`u1-11/contact-30-feuille-traiter` contre `contact-2-merci-823`) : même entête, même ligne, mêmes
   cartes et mots ; le titre est à 14 px gras (la maquette semble à 16) pour que titre et badge tiennent sur une ligne en
   823 (estimation 530 px dans 555 avec le badge, § 4) ; le badge n'a pas de fond plein ; la ligne du carnet « Le cœur bleu
   ne tient plus. » n'est pas montrée sous la feuille (règle d'u1b : la ligne se tait sous une feuille ouverte,
   lot-u1b.md § 7, point 1) ; la feuille est à sa place u1 (64, 507, 583 × 200), la maquette à (64, 500, 583 × 207).
5. **« elle reviendra » sans « avec cette Humeur, bornée à + 5 »** : mot pour mot la maquette ; la feuille du J2 (hors u1)
   garde la phrase entière. Choix, § 7.
6. **Bulle d'objectif (Détour)** : à droite de l'anneau d'objectif (`u1-9/detour-04`), la maquette `detour-1-debut-823` la
   pose au-dessus à droite, sur la pierre ; la pierre réelle est plus grande que l'esquisse de la maquette, la bulle l'évite.
7. **Bulle du Délié** sous l'Économie, sans trait (`u1-9/detour-37-bulle-delie`) : comme `detour-4-pc-milieu-1400`.
8. **Le texte de la bulle de la menace lit l'heure qui reste** (« dans 2:59 » au tic 1 800, la même que le panneau
   Menace), et celui du Délié le coût de la trame (« Elle coûte 1 S par pouls » sur `u1-10/contact-18-milieu`, où l'audit
   écrit « 9 S » en exemple).

## 4. Mesures

Toutes les commandes tournent sous `nice -n 19`, **sous charge** (un banc et la suite, ou deux bancs, à la fois, plus
d'autres sessions ; charge moyenne de 6 à 10 sur 4 cœurs partagés) : aucune durée n'est une mesure du jeu.

| Quoi | Valeur | Commande |
|---|---|---|
| place de la feuille (u1, `disposition()`) | (64, 507, 583 × 200) à e = 1 ; (80, 696, 1096 × 270) à e = 1,35 | `node -e` sur `disposition(823, 707, { u1: true, j2: true })` et `(1400, 966, …)` |
| feuille Traiter en cartes, estimée (largeurTexte : 8 px par signe à 14 px × e ; mesures de la feuille de style) | 823 × 707 : 187 px dans 200 (effets sur 4 lignes de 249 px), entête 530 px dans 555 ; 1400 × 966 : 215 px dans 270 (3 lignes de 498 px), entête 711 dans 1 068 ; pour les pires chiffres essayés (1 999 cellules, Trésor 199, Humeur − 10, 9:59) | essai U1-11 « … la feuille tient dans HAUTEUR_FEUILLE × e » (`node --test tests/merci-u1.test.mjs`) ; même calcul imprimé par `mesure-cartes.mjs` (copie de l'estimation de l'essai) |
| feuille Traiter au banc (823, pixels de la capture) | bords des cartes de y 572 à 666, x 78 à 350 et 361 à 632 : 41 px libres sous les cartes dans la feuille (bas à 707) ; aucun texte coupé | `python3 -I bords.py u1-11/contact-30-feuille-traiter.png` (pixels `#ff6a4d` et `#6cb2ff`) ; relevé `coupes` du banc |
| plus petit texte au banc, 823 × 707 | 14 px sur toutes les captures : Le détour (38, u1-9), Premier contact (29 à e553526, 31 à 1ead12d) | `LIEU=<lieu> [MILIEU=1500] SORTIE=<dossier> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&lieu=<lieu>&graine=2&automate=scripte&vitesse=0&dpr=0.5"` |
| plus petit texte au banc, 1400 × 966 | 19 px sur les 31 captures de Premier contact (1ead12d) ; 0 texte coupé, 0 chevauchement ; feuille Traiter (80, 696, 1096 × 270), bords des cartes de y 775 à 877 : 89 px libres dessous ; bulle d'Azur (318, 214, 365 × 101) | même banc, `LIEU=contact MILIEU=1500`, `--largeur 1400 --hauteur 966` ; `bords.py` sur `u1-11/1400/contact-30-feuille-traiter.png` |
| textes coupés | 0 sur toutes les captures des trois passages à 823 | relevé `coupes` du banc |
| chevauchements de places (objectif, menace, economie, legende, bulle, carnet, boutons, feuille…) | Le détour à 8716399 : 0 sur 38 ; Premier contact à e553526 : 5 (`economie`/`bulle`, 20 × 38 et 13 × 38 px, `contact-10` à `-14`) ; à 1ead12d (après c474c2f) : 0 sur 31 | relevé `chevauchements` du banc |
| bulles au banc (tic de venue) | Le détour : objectif 0, épingle 60, Pont 560, Cœur repu 1 320, menace 1 800, Délié 3 660 ; Premier contact : épingle 60, Azur 860, Pont 1 160, Délié 1 300, Cœur repu 1 460 ; chacune une seule fois | événements `bulle` du rapport du banc |
| places des bulles (DOM, 823) | Détour : objectif (501, 383, 270 × 94) à droite de l'anneau ; épingle (298, 179, 270 × 75) ; Pont (362, 170) ; repu (450, 202) ; menace (545, 294) ; Délié (545, 172) sous l'Économie ; Premier contact : Azur (432, 155, 270 × 75), Pont (283, 297) puis (283, 146) | relevé `places` du banc |
| essais du lot | rencontres-u1 8, azur-u1 4, merci-u1 4 : 16 sur 16 ; avec les fichiers voisins (ui-u1, hud, hud-j2, ecran-j2, ecran-allocations, banc-ui-u1) 107 sur 107 à c474c2f ; 58 fichiers voisins 533 sur 533 à e553526 ; 16 fichiers voisins 196 sur 196 à ec18293 | `nice -n 19 node --test --test-concurrency=1 tests/<fichiers>` |
| suite complète, vérificateur | voir § 8 | `nice -n 19 npm test`, `nice -n 19 npm run verifier` |

## 5. Captures (regardées une à une)

Chemins sous `docs/v2/j3/ui-u1/captures/`. Banc à 823 × 707 sauf mention, partie du Scripté, graine 2. Les captures
citées ici sont commises ; les autres du même passage restent hors du dépôt (`.gitignore`).

- `u1-9/detour-04-bulle-objectif.png` (8716399, tic 0) : la bulle crème « LE DÉTOUR / Le flocon riche est derrière la
  pierre. Relie-le par un côté, puis par l'autre. » à droite de l'anneau or du flocon riche, son trait court vers le
  centre de l'anneau, la croix en haut à droite ; elle ne couvre ni la pierre ni l'étiquette « Objectif · flocon riche ».
  Comparée à `detour-1-debut-823` : même texte et même bulle, place différente (écart 6).
- `u1-9/detour-06-bulle-epingle.png` (tic 60) : « PREMIÈRE FOIS / Ton Appel : ton corps pousse vers cette épingle. » sous
  l'épingle, à droite, le trait de l'épingle au coin de la bulle ; le carnet (« Le flocon riche est derrière la pierre… ») sous elle,
  sans se toucher.
- `u1-9/detour-10-bulle-pont.png` (tic 560) : « Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est
  derrière se délie. » à droite de la puce « Pont », qu'elle touche de son bord gauche (§ 2).
- `u1-9/detour-14-bulle-repu.png` (tic 1 320) : « Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche une
  épingle pour une Poussée. », trait vers le cœur ; l'Économie montre au même instant la puce « ♥ Cœur repu ».
- `u1-9/detour-18-bulle-menace.png` (tic 1 800) : « Le scalpel coupera ici dans 2:59. Un second chemin autour de la
  pierre te garde relié. » à droite du cercle rouge « ✂ Scalpel 2:59 », le trait vers lui ; le panneau Menace dit la même
  heure. Comparée à `detour-2-scalpel-823` : même texte, même place (sous le cercle, à droite, le trait vers lui).
- `u1-9/detour-37-bulle-delie.png` (tic 3 660) : la bulle Délié sous l'Économie, bord droit aligné, sans trait (comme
  `detour-4-pc-milieu-1400`).
- `u1-10/contact-07-bulle-azur.png` (e553526, tic 860) : l'anneau bleu sur la première cellule d'Azur, l'étiquette « Azur »
  à sa droite, la bulle « PREMIÈRE RENCONTRE / Azur, la rivale. Ses fils ne se rejoignent jamais. » au-dessus à droite, son
  trait vers l'anneau. Comparée à `contact-1-azur-823` : même anneau, même bulle, même texte ; étiquette à droite
  (écart 1) ; Azur n'est pas au même endroit (une seule cellule révélée à ce tic dans la partie du banc).
- `u1-10/contact-10-bulle-pont.png` (e553526, tic 1 160) : la bulle du Pont couvre le coin bas gauche du panneau
  Économie, élargi par « ◌ 1 corps délié · ± 0 S par pouls » : le chevauchement relevé, corrigé par c474c2f.
- `u1-10/contact-18-milieu.png` (tic 1 500) : l'anneau et l'étiquette « Azur » suivent Azur, grandie près du corps.
- `u1-11/contact-10-bulle-pont.png` (1ead12d, tic 1 160) : après c474c2f, la bulle du Pont passe sous la puce « Pont »,
  à (283, 297), loin de l'Économie ; elle frôle « Cœur affamé → flocon » sans le couvrir.
- `u1-11/contact-30-feuille-traiter.png` (1ead12d, tic 2 860) : la feuille de la merci : « Le cœur d'Azur ne tient plus ·
  0:17 » en gras, le badge or « ❚❚ Temps arrêté : choisis » à droite, « Azur : 66 cellules · Trésor 15 S · Humeur − 10 »,
  les deux cartes « Dévorer » (bord rouge, « Toute Azur meurt et tombe au sol en lysat. Le laborantin le saura : Vigilance
  + 4 au lieu suivant. ») et « Épargner » (bord bleu, « Humeur d'Azur − 10 → 3. Tes Morsures sur elle sont levées ; elle
  reviendra. »), le bouton de temps sur ▶ (le temps est arrêté). Comparée à `contact-2-merci-823` : mêmes mots et mêmes
  chiffres (0:17, 66 cellules, 15 S, − 10 → 3), même disposition ; écarts 4 et § 2 (pas d'étiquette « Cœur d'Azur · 0:17 »
  sur la toile).
- `u1-11/1400/contact-30-feuille-traiter.png` (1ead12d, 1400 × 966, tic 2 860) : la même feuille à e = 1,35 : titre et
  badge sur une ligne, les effets sur deux lignes par carte, rien de coupé, 89 px libres sous les cartes.
- `u1-11/1400/contact-07-bulle-azur.png` (1400 × 966, tic 860) : anneau bleu, « Azur » à droite, bulle de 365 px au-dessus
  à gauche, trait vers l'anneau ; le bord bas de la bulle couvre le haut d'une épingle (§ 2).

## 6. Lignes de registre à verser (décision 126 : je ne touche pas aux registres)

Pour `docs/v2/j3/taches.md` :

```
| tâche | U1 | U1c : étape u1c du lot U1 (audit de conception, § 5, U1-9 à U1-11) : U1-9 bulles de première rencontre (rencontres.js : objectif, épingle, menace, Cœur repu, Délié, Pont, Azur ; une à la fois, une fois par campagne, gardées dans la sauvegarde ; placées hors des panneaux, de la pierre, du corps et des étiquettes de la toile, l'Économie à sa largeur vraie) ; U1-10 Azur nommée (anneau et étiquette bleus sur la cellule révélée d'Azur, bulle ancrée dessus) ; U1-11 feuille Traiter en deux cartes Dévorer / Épargner avec leur effet, « Temps arrêté : choisis » ; banc : bulle relevée, capture feuille-traiter. Non fait : la bulle n'évite pas les puces d'apparition (U1-12), étiquette « Cœur d'Azur · 0:17 » | agent du lot U1c | 204e867 | 1ead12d (et le commit du rapport) | — | à contre-éprouver | au directeur : lot-u1c.md § 7 | docs/v2/j3/ui-u1/lot-u1c.md |
```

Pour `criteres.json` / `criteres.md` : aucun critère J3-nn n'est nommé par l'audit pour U1-9 à U1-11 ; je n'en ajoute
pas. Si le directeur en veut : « U1-9 : une bulle de première rencontre ne sort qu'une fois par campagne et une à la
fois », commande `node --test tests/rencontres-u1.test.mjs`, état passe, commit c474c2f ; « U1-11 : la feuille Traiter
sous u1 tient dans HAUTEUR_FEUILLE × e », commande `node --test tests/merci-u1.test.mjs`, état passe, commit ec18293.

## 7. Au directeur (Choix, avec proposition)

1. **Les textes des bulles sont neufs** (§ 3.5 : « elles passent au directeur avec les lignes de carnet ») : les sept
   textes de `BULLES_TEXTES` sont ceux de l'audit, mot pour mot, avec deux chiffres lus dans la trame (l'heure du scalpel,
   le coût du Délié). Proposition : les verser avec les lignes du carnet à la relecture de la conception.
2. **La liste des bulles vues est gardée hors du conteneur PLSM** (mémoire locale, clé `plasmode.v2.rencontres.<nom>`,
   effacée avec la sauvegarde), pour ne pas changer la version du conteneur. Proposition : garder ; la mettre dans le
   conteneur à son prochain changement de version.
3. **La bulle de l'objectif n'existe qu'au Détour** : l'audit ne donne que son texte (« par exemple »). Proposition : un
   texte par lieu, à écrire par la conception (`BULLES_OBJECTIF`, une ligne par lieu).
4. **La bulle du Cœur repu attend la notion Poussée** (son texte nomme la Poussée : règle du § 3.8, « un bouton nommé doit
   être visible au moment où la phrase le nomme »). Proposition : garder.
5. **La bulle se ferme au premier geste sur la chose** : j'ai pris l'ouverture de la feuille de la chose (épingle,
   observateur, cœur, bilan, structure, rivale) et, pour l'objectif, le premier Appel. Proposition : garder.
6. **L'anneau d'Azur reste tant qu'Azur a une cellule révélée** (sous u1), ancré sur la cellule la plus proche du centre de
   ses cellules révélées. Proposition : garder pendant l'acte I ; à U1-12, le mettre dans l'ordre de priorité (« Azur »
   après « cœur »).
7. **« Cœur d'Azur · 0:17 » sur la toile** (maquette `contact-2-merci-823`) : non fait (§ 2). Proposition : une étiquette
   de la toile sur le cœur d'une rivale à merci, au champ 28, avec U1-12, essai d'abord.
8. **« elle reviendra » sans « avec cette Humeur, bornée à + 5 »** (maquette) : la borne ne se lit plus sous u1. Proposition :
   garder la phrase courte de la maquette dans la carte ; dire la borne dans la feuille de la rivale (U1-13).
9. **Le titre de la feuille en cartes à 14 px** (et non 16) pour tenir sur une ligne avec le badge en 823. Proposition :
   garder.

## 8. Suite complète, vérificateur

| Quoi | Valeur | Commande |
|---|---|---|
| suite complète, à 1ead12d | 2 252 essais, 2 246 passent, 6 échouent : les six de la dette (coupe de tronc contournée, 453 ; vraie boucle, 454 ; exploration clairsemée, 573 ; les deux famines du tiers lointain, 575 et 576 ; « trésor : à deux nutriments … base de non-régression prise à 05807ab », 2093 ; numéros décalés de 4 depuis u1b par les essais neufs placés avant eux) ; aucune allocation R2 intermittente | `nice -n 19 npm test` (1 116 s, sous charge) |
| vérificateur, à 1ead12d | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée, toutes inscrites » ; « 226 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
