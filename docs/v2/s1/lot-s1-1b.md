# Lot S1-1b du sprint S1 : le siège sans brèche, la riposte, Tenir, et le moyen de la merci à l'écran

Cahier du sprint S1 (`docs/v2/s1/SPEC.md`), § 4.3, paires B et T, § 2.6 (réduit), § 2.7, § 2.9, § 2.10 ; décisions 151, 152
et 153 (§ 0.34 et suivants du cahier du J3). Base : `j3` = 8460d6e. Tout le travail est sur `j3`, essais d'abord (vus
échouer), puis code. Toutes les parties sont jouées **sous charge** : 4 cœurs partagés, `nice -n 19`, deux processus lourds
au plus. Aucune mesure de coût. Aucun run de CI.

**En bref.**

| Point | Verdict | Valeur |
|---|---|---|
| Siège sans brèche à Premier contact (§ 2.9) | **fait** | donnée `siege` « sansBreche » |
| S1-11, sans la riposte | **tenu** | naïf 10 mercis sur 10 (≥ 7) ; écran 10 victoires sur 10 (≥ 9) ; inerte 0 merci |
| S1-15, riposte d'Azur (§ 2.10) | **non tenu, règle non adoptée**, au directeur | naïf 10 sur 10 à × 1,5, × 2 et × 3 (il faut 5 à 8) ; elle ne se déclenche jamais |
| Tenir (§ 2.6, § 2.7), touche T, [Tenir], disque de Z | **fait** | notion `tenir` ouverte à Premier contact |
| S1-16 (b), naïf avec et sans Tenir | **publié**, au directeur | sans Tenir 10 sur 10 ; **avec Tenir 7 sur 10** |
| J2-41, le Scripté sans coupe (151 e) | **non tenu**, au directeur | 2 graines sur 20 (il en faut 16) : sans couper, la merci vient plus tôt |
| Journal sans champ `ordre` | **tenu** | rejoué au bit près |
| S1-12 (Premier contact, La lampe), S1-13 (règles B et T) | **tenus** | 15 sur 15 chacun ; essais |
| Décision 153 a, b et c | **faite, avec un écart de texte** | « rester au contact de son cœur » n'est pas dans la règle : je ne l'ai pas écrit (§ 4) |

En clair : Premier contact se gagne maintenant par le siège, même par le joueur naïf, et l'écran le dit. En revanche
**aucun des trois compléments attendus ne rend le lieu plus riche** : la riposte ne joue pas, Tenir dessert le naïf, et la
coupe n'est plus nécessaire.

## 1. Fait

### 1.1 Les règles

- **Siège (§ 2.9).** `siege` ∈ {« breche », « sansBreche »} à l'objectif rivale ; sans donnée, « breche », la règle d'avant.
  En « sansBreche », un pas compte pour le joueur, contre la souche visée, quand elle n'a aucune cellule sur un gisement non
  vide. Six pas font la merci ; un pas manqué remet le compte à 0.
- **Riposte (§ 2.10).** Donnée `riposte10`, en dixièmes (10 à 100) car les nombres d'un lieu sont entiers et le Choix A5
  prévoit × 1,5. La règle est codée et éprouvée ; **aucun lieu ne porte la donnée**.
- **Ordre (§ 2.6 réduit).** `appeler` et `remplacer` acceptent `ordre` ∈ {absent, « defaut », « tenir »}. Tout autre ordre,
  le sol libre ou un gisement sans cellule à soi : refus 34 « ordre invalide ». Notion fermée : refus 1, avant le 34 (151 f).
- **Tenir (§ 2.7).** Épingle de type 6 ; un jeton pris tant qu'elle tient ; ni atteinte, ni usée ; [Lever] verrouille le jeton
  60 tics. Sur le corps : dans Z (disque euclidien de rayon 6, murs ignorés), les veines descendent 4 fois moins vite ; rien
  d'autre (la parade aux coupes est en T2). Sur un gisement à soi : elle attire tant qu'il n'est pas tenu, puis garde
  l'attrait à portée de la cible (151 c). Code : `src/logique/tenir.js`.
- **À l'écran (§ 3.2, § 3.3).** T pendant le glisser, ou dans les 1,5 s après le relâcher ; [Tenir] sur la feuille d'une
  épingle posée ; le disque de Z sous le doigt puis autour de l'épingle ; refus en mots : « Refus : Tenir vise ton corps ou
  ton flocon ».
- `docs/v2/modele.md`, `docs/v2/trame.md` et `docs/v2/j3/recalages.md` suivent ; Premier contact et La lampe sont relivrés
  (`docs/v2/j3/livraisons-acte1.json`, commit 61db1e0, sans CI).

### 1.2 Les textes de la décision 153

| Où | Avant | Après |
|---|---|---|
| Objectif, but et moyen | « Épargner ou dévorer : mets son cœur à ta merci (pression 0 sur 6) » | « Mets Azur à ta merci, puis choisis », puis « Prive-la de flocons : 6 s de suite (0/6) » ou « Elle est sans flocon : 6 s de suite (3/6) » |
| Objectif, autre voie (en gris) | « ou ne lui laisse aucune cellule (reste 47) » | « ou tue toutes ses cellules (reste 47, dont 32 visibles) » |
| Bulle du départ | « Mords-la jusqu'à son cœur : à ta merci, choisis Dévorer ou Épargner. » | « Prive-la de flocons, 6 s de suite : à ta merci, choisis Dévorer ou Épargner. » |
| Conseil au contact | « Glisse depuis ton corps jusqu'à Azur : une Morsure. … » | « Prive Azur de flocons, 6 s de suite : elle est à ta merci. Glisser de ton corps jusqu'à elle, c'est une Morsure : elle tient un jeton. » |
| Défaite, « Pour gagner : … » | « mets son cœur à ta merci, puis choisis. » | « prive Azur de flocons, 6 s de suite ; à ta merci, choisis. Ou tue toutes ses cellules. » |
| Victoire sans choix | « Azur est épargnée, ou n'a plus de cellule. » | « Azur n'a plus de cellule. » ; avec un choix, sa phrase, déjà là (« Tu as dévoré Azur. ») |
| Feuille de la merci, titre | « Le cœur d'Azur ne tient plus · 0:18 » | « Azur est à ta merci · 0:18 » |
| Feuilles d'Azur | « 32 cellules » | « 32 cellules vues » |

L'état du compte vient de la trame (champ 47), jamais d'un calcul de l'écran. Les formes d'avant exactes sont citées dans les
essais refondus (§ 3.2). Les textes ont été relus avec la compétence design:ux-copy.

### 1.3 Commits (sur `j3`, après 8460d6e)

| Commits | Genre | Contenu |
|---|---|---|
| a796e1c, 3383766 → dd4a034 | essais → code | paire B |
| 8714d8a → ea2cc91 | essai → outil | `merci-contact-v1` : `--siege`, `--riposte10`, cellules perdues |
| 5c8b7aa → 34c973e, 49f30f8, 5ada2d1 | essais → code | J2-41, le Scripté sans coupe |
| 87651eb, 49f30f8 | relevés | S1-11, S1-15, J2-41 |
| 3d6536d, 803ed84, a002f1e → 0b6f6b3 | essais → code | Tenir, la règle |
| f34deec → 367c39d | essais → code | S1-13 étendu : deux allocations trouvées et ôtées |
| b63d421, 9db526c → f573939 | essais → code | Tenir à l'écran |
| c7a183b → 61db1e0, 4c94693 | essai → outil | S1-16 (b) |
| f292396, f5bc39a → dfd0797 | essais → code | décision 153 |
| 99c2b2a | relevés | S1-16 (b), S1-11 et S1-12 après Tenir, relivraison |
| b74b572, e0464cb | outil, essai | `mutations-s1b.mjs` et sa fumée ; la mutation B3, qui survivait, prise |
| 6980563 → 8ce4d57 | essai → code | panneau Objectif : le moyen ressort |
| 2dd0d16, ba2c7e2 | bancs, docs | captures ; `modele.md`, `trame.md` |
| ac556d1 → 959d783, 270143a | essai → code | le refus 34 raccourci (vu sur une capture) |
| f9300aa | captures, registre | huit captures ; `recalages.md` |
| 1ce6b79, 00702fd | outils, registre | motifs de mutation d'anciennes sondes remis à jour (§ 4, 11) ; relivraison comptée sur 10 graines |

803ed84 et 9db526c corrigent des essais écrits avant le code (scène ou attente fausse) ; la forme d'avant y est citée.

## 2. Les critères portés

Relevés : `docs/v2/s1/releves/`. Toutes les valeurs sont prises sous charge.

### S1-11, sans la riposte : tenu

`nice -n 19 node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs naif,ecran,inerte --json` (`s1-11.jsonl`)

| Joueur | Mercis | Victoires | Merci, médiane (min à max) | Seuil |
|---|---|---|---|---|
| naïf | **10/10** | 10/10 | 2 551 (2 471 à 4 091) | ≥ 7 mercis |
| politique à l'écran | 10/10 | **10/10** | 3 101 (2 561 à 3 441) | ≥ 9 victoires |
| inerte | **0/10** | 0/10 | — | 0 merci |

Au lot S1-1a, le naïf faisait 0 sur 10. Rejoué après Tenir, l'écran garde les mêmes valeurs (`s1b-merci-apres-tenir.jsonl`).
Le naïf garde ses vieilles règles, écrites sur l'ancien texte, pour rester comparable ; il ne lit pas les textes neufs.

### S1-15, la riposte : non tenue, non adoptée

Même commande avec `--riposte10 15`, `20` ou `30` (`s1-15-riposte*.jsonl`) :

| Riposte | naïf | écran | Appels d'Azur changés par la riposte |
|---|---|---|---|
| sans | 10/10 | 10/10 | — |
| × 1,5 | 10/10 | non joué | 0 |
| × 2 | 10/10 | 10/10 | 0 |
| × 3 | 10/10 | non joué | 0 |

La bande est 5 à 8 (151 b). Les parties sont **identiques** à celles sans riposte : la règle ne se déclenche jamais. Deux
causes, lues dans le code et les relevés : Azur ne vise pas un gisement dont la cellule centrale est au joueur (distance
infinie sur une cellule étrangère) ; et le siège dure 50 à 60 tics avant la merci, alors qu'Azur décide une fois par pouls.

### S1-16 (b), le naïf avec et sans Tenir : publié

`nice -n 19 node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs naif,naifTenir --json` (`s1b-tenir-naif.jsonl`)

| | sans Tenir | avec Tenir |
|---|---|---|
| Victoires | **10/10** | **7/10** (3, 4 et 8 perdues, temps écoulé) |
| Merci, médiane | 2 551 | 3 031 |
| Cellules perdues, médiane | 85 | 490 |

`naifTenir` est le même joueur, qui pose un Tenir (une fois par partie) sur le gisement qu'il a pris. Tenir le dessert : un de ses trois
jetons est immobilisé pour garder ce que personne ne vient reprendre. Avec la riposte × 2, les
mêmes 7 victoires sur 10, et aucune cellule perdue par elle, puisqu'elle ne joue jamais (`s1b-tenir-naif-riposte20.jsonl`). La sonde ne mesure que cet usage de Tenir ; un meilleur usage n'est pas exclu.

### J2-41, la nécessité de la coupe (151 e) : non tenue

`nice -n 19 node tools/arene.mjs --critere J2-41 --lieu contact --variante scripteSansCoupe --graines 1-20`, comparé à
`… --critere J2-38 --lieu contact --variante scripte --graines 1-20`, puis `--agreger` (`s1b-j2-41-contact-sans-coupe.jsonl`,
`s1b-j2-38-contact.jsonl`).

Il fallait au moins 16 graines sur 20 où la merci vient 5 % plus tard sans coupe, ou bien la défaite. J'en trouve **2** (3 et
18). Sans couper, la merci vient plus tôt (vers le tic 2 570 contre 3 230) : le Scripté passe du temps à ouvrir la brèche. La
phrase de nécessité de `notions.json` (« La coupe l'ouvre en 2 coups… ») n'a plus d'appui à Premier contact ; je ne l'ai pas
changée. L'ancienne ligne de J2-41 (« expert sans Trancher ») n'a pas été rejouée.

### S1-12 : tenu pour les deux lieux touchés

| Critère | Valeur | Relevé |
|---|---|---|
| J2-38, Premier contact, Scripté, graines 1 à 15 | 15/15, médiane 3 240 (2 580 à 3 720) | `s1b-j2-38-contact-apres-tenir.jsonl` |
| J2-38, La lampe, Scripté, graines 1 à 15 | 15/15, médiane 4 460 (4 410 à 4 990) | `s1b-j2-38-lampe.jsonl` |
| J2-39, Premier contact, inerte, graines 1 à 10 | 0 victoire | `s1b-j2-39-contact.jsonl` |

Avant Tenir, sur les graines 1 à 20, le Scripté gagne Premier contact 19 fois ; il perd la graine 18 (« plus de cellule »).
Éveil et Le détour n'ont pas été rejoués : leurs données ne changent pas.

### S1-13 et le journal d'avant : tenus

`nice -n 19 node --test tests/ordre.test.mjs tests/siege-s1.test.mjs tests/tenir-s1.test.mjs tests/alloc-s1.test.mjs` : ordre
des refus, matière exacte, restauration, aucune allocation par passe. Un journal sans champ `ordre` se rejoue au bit près
(`tests/tenir-s1.test.mjs`).

### Mutations

`nice -n 19 node tools/sondes/mutations-s1b.mjs <copie jetable>` : 27 sur 27 prises (B1 à B4, R1 à R3, O1 à O4, T1 à T9, E1,
E2, M1 à M5). B3 (le siège sans brèche compte aussi pour une troisième souche) survivait au premier passage ; l'essai e0464cb
la prend.

### Captures

Chromium sans tête, regardées une à une ; `docs/v2/s1/captures/s1b-*.png`. 0 chevauchement relevé par le banc aux dix étapes
de Premier contact, 0 erreur de page.

- `contact-1400-02-debut` : panneau Objectif à deux voies ; le moyen en clair « (0/6) », l'autre voie en gris.
- `contact-1400-04-feuille`, `contact-823-04-feuille` : « Elle est sans flocon : 6 s de suite (6/6) », la Menace sous
  l'Objectif, la feuille Dévorer / Épargner, « 64 cellules vues » à la feuille et « dont 64 visibles » au panneau. À
  823 × 707, l'Objectif prend neuf lignes et rien ne le couvre.
- `contact-1400-05-fin` : « Objectif tenu… Tu as dévoré Azur. »
- `tenir-823-01-glisser-t` : le ruban « Tenir » et le cercle sous le doigt.
- `tenir-1400-03-feuille-tenir` : « Tenir : ton corps · âge 0:07 / Dans le cercle, tes veines maigrissent 4 fois moins vite. /
  Son jeton est pris tant qu'elle tient. » ; [Lever], [Remplacer].
- `tenir-1400-04-feuille-appel` : la feuille d'un Appel, avec [Lever], [Remplacer], [Tenir], [Poussée].
- `tenir-823-05-refus` : la première capture montrait un refus de 82 caractères par-dessus les deux panneaux ; raccourci
  (essai ac556d1). Il mord encore de 14 px sur la marge vide de l'Objectif, sans toucher à son texte.

Commandes : `node tools/conteneur.mjs tools/banc/s1-tenir-captures.mjs` et `… v1-contact-captures.mjs`, `--largeur 1400
--hauteur 966` puis `823` et `707` (en-têtes des deux bancs). Une première rencontre (bulle) reste ouverte pendant les
captures de Tenir : le banc ne la ferme pas.

## 3. Essais

### 3.1 Vus en échec, avant le code

| Commit | Fichiers | Échec vu |
|---|---|---|
| a796e1c, 3383766 | `siege-s1`, `sondes-s1` | siège, riposte, joueur inerte, `sansS1` |
| 8714d8a, 5c8b7aa | `sondes-s1`, `arene-j2` | options absentes, variante inconnue |
| 3d6536d | `tenir-s1` | 8 sur 8 |
| f34deec | `alloc-s1` | 16 octets par épingle, 768 par pas de contact |
| b63d421 | `tenir-ecran-s1` | 7 sur 7 |
| c7a183b | `sondes-s1` | joueur `naifTenir` inconnu |
| f292396 | `merci-ecran-s1` | 7 sur 8 (le quatrième garde une règle existante) |
| e0464cb | `siege-s1` | sous la mutation B3 |
| 6980563 | `merci-ecran-s1` | panneau sans hiérarchie |
| ac556d1 | `tenir-ecran-s1` | « ordreInvalide : 82 caractères » |

### 3.2 Refondus, forme d'avant citée dans l'essai

`traiter`, `commandes`, `trame-format`, `trame-j2`, `donnees-lieux`, `arene-acte2`, `lexique` (règles de 151) ;
`feuilles-acte2`, `feuilles-u1-acte2`, `hud-j2`, `merci-u1`, `relecture-u1e`, `ui-u1`, `victoires-v1`, `rivale-acte2` (textes
de 153) ; `sauvegarde-j2` (le novice sans coupe joue sous `siege: 'breche'`, car il gagne désormais au tic 2 520 sans elle).
Aucun essai sauté ni retiré.

### 3.3 Suite complète et vérificateur

Lancée sur 270143a (tout le code et les données ; captures, recalages et 1ce6b79 sont arrivés pendant), sous charge :

- `nice -n 19 npm test` : 2 737 essais, 2 729 passent, **8 échouent**, 1 665 s :
  - les six de la dette (587, 588, 719, 721, 722 et 2507 : coupe de tronc contournée, vraie boucle, exploration clairsemée, les
    deux famines du tiers lointain, « trésor : à deux nutriments ») ;
  - **deux nés de ce lot, corrigés après la suite** : 1147 (`juger-mutation` : des sondes de mutations d'anciens lots visaient des
    lignes que ce lot a changées ; 1ce6b79) et 2627 (`verif-j3` : j'avais inscrit 15 parties à la relivraison, le critère
    compte les graines 1 à 10 ; 00702fd).
- Après ces corrections (aucune ligne de `src/`) : `node --test tests/juger-mutation.test.mjs tests/verif-j3.test.mjs`, 32
  passent, 0 échoue. La suite complète n'a pas été rejouée ensuite.
- `npm run verifier` : code 0. Aucun intermittent.

## 4. Écarts

1. **Le texte de 153 (a).** La décision propose « priver Azur de flocons, puis rester au contact de son cœur 6 pas de suite ».
   La règle ne demande ni contact entre les corps ni cœur atteint. L'écran dit donc seulement « Prive-la de flocons : 6 s de
   suite ». Le compte monte aussi par la pression (la Morsure), sans siège ; le texte ne le dit pas.
2. `riposte10`, en dixièmes, au lieu de `riposte` (§ 2.10). La riposte vaut pour tous les Appels d'Azur vers un gisement
   tenu, y compris ses deux autres familles d'Appel.
3. **`tenir` est une aide, pas une notion neuve.** Premier contact a déjà trois notions neuves, le plafond du § 4.1 (J2-50).
4. **Tenir reste ouverte à La lampe**, car une notion ouverte le reste dans les lieux qui suivent (J2-50). Les lieux de
   l'acte II ne l'ont pas (T2).
5. Le bord de Z se lit par la cellule de tête de l'arête. Le disque est dessiné à 6 cellules et demie, pour passer hors des
   cellules prises.
6. Remplacer un Appel par Tenir coûte le verrou de 60 tics, comme tout remplacement. Une épingle Tenir du corps n'a pas de
   Poussée.
7. La lampe a un type d'objectif « tenir », le même nom que la notion : la garde du chargeur ne lit plus ce type (essai).
8. [Tenir] s'affiche aussi sur un flocon pas encore touché ; il est alors refusé en mots.
9. L'épuisement d'un gisement se lit au drapeau écrit tous les 10 tics.
10. « cellules vues » vaut aussi pour les feuilles de l'acte II, et l'objectif abrégé en portrait a changé (« Azur : 6 s sans
    flocon, ou tuée »).
11. Hors demande : `tools/moteurs/lieux-s1.js` retire aussi les données neuves (`sansS1`), pour les journaux gelés ;
    quatre motifs des sondes `mutations-i3b`, `i4` et `i4c` suivent les lignes changées, formes d'avant
    citées ; T1, R2 et A1 rejouées dans une copie, prises.

## 5. Non fait

- Parade de Tenir aux coupes étrangères, Tenir sur un site, Route : T2 (§ 2.6 et § 2.7).
- S1-16 (a). « d'abord » n'a toujours pas de geste (paire D).
- « lysat » reste sur la carte Dévorer (mot à ôter selon S1-07, laissé à ce critère).
- La nécessité écrite de la coupe dans `notions.json` : inchangée, en attente de la décision.

## 6. Au directeur

1. **La riposte (S1-15).** Non adoptée. Propositions, à mesurer : (i) Azur vise la cellule libre la plus proche du gisement
   tenu ; (ii) riposter dès qu'il ne lui reste qu'un gisement ; (iii) allonger le siège (`MERCI.pas`). **Mon avis : (i) et (ii)
   ensemble**, la cause mesurée étant double ; (iii) seul rend la merci plus lente sans donner de réponse à jouer.
2. **Tenir à Premier contact (S1-16 b).** Il fait perdre 3 parties sur 10 au naïf. Tant qu'Azur ne reprend rien, il n'y a rien
   à tenir. Mon avis : garder la règle et l'aide, ne pas la conseiller à l'écran, et rejuger après la riposte.
3. **La coupe (J2-41).** Plus nécessaire à Premier contact. Au choix : (i) la dire « aide » sans nécessité ; (ii) reprendre la
   brèche obligatoire et ne montrer que la jauge (option c de ressenti.md § 6), ce qui défait S1-11 ; (iii) juger la ligne avec
   un autre joueur que le Scripté, qui perd du temps à couper. Mon avis : (i).
4. **Le lieu est-il devenu trop facile ?** Le naïf gagne 10 sur 10 ; la bande du novice de l'acte I est 50 à 80 %. Lié au
   point 1.
5. **Le texte de 153 (a)** : valider la phrase sans « contact de son cœur », ou changer la règle.
6. **Le plafond des trois notions neuves** : garder Tenir en aide, passer à quatre, ou déplacer une notion.
7. **Pour T2** : au champ 24, l'épingle Tenir d'une rivale (type 6) se lirait comme une coupe étrangère. Aucune n'en pose en T1.

## 7. Limites

- Dix graines par joueur pour S1-11, S1-15 et S1-16 (b) ; aucun joueur humain.
- Les captures de Premier contact jouent la graine 1 et la politique à l'écran, une partie par taille.
- L'écran n'a pas joué les ripostes × 1,5 et × 3.
- Aucune mesure de temps par passe ; aucun run de CI ; relivraison au conteneur seulement.
