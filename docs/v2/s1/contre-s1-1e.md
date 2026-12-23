# Contre-épreuve de la tâche S1-1e

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-1e. Tête éprouvée : `j3` = 6ce0a90, quatorze commits après 5308715.
Copie propre : `/tmp/contre-s1-1e` ; le rejeu de l'historique et les mutations se jouent dans deux autres copies jetables. Tout est
joué **sous charge** (`nice -n 19`). Aucun run de CI, aucune mesure de coût.

**Verdict : tenu.** Chaque critère mesuré par l'auteur est reproduit, au chiffre près. Aucun défaut bloquant ni majeur. Cinq mineurs
(n1 à n5). **n1 est à corriger avant de montrer les captures au client** : une légende dit ce que l'image ne montre pas.

## 1. Critère par critère

Commandes du rapport, relancées à 6ce0a90. Les relevés sont comparés à ceux de l'auteur, durées ôtées.

| Critère | Ma valeur | Relevé versé | Verdict |
|---|---|---|---|
| S1-01, S1-02 | 53 gestes, 0 sans retour, 0 sans effet, 0 défaut des cinq familles, 0 bouton hors de la fenêtre (vrais dessins) | même compte | tenu |
| S1-03, S1-06, S1-07 | 43 coups (18 fins, 6 scalpels, 19 déliés), 0 sans lieu ou cause ; pouls égaux 360 sur 360 et pertes dites 360 sur 360, soit 120 par graine ; 0 mot interdit | identique | tenu |
| S1-04 | 26 essais sur 26 | | tenu |
| S1-05 | 153 relevés, 1 948 boutons, 0 texte coupé, 0 manquement (vrais dessins) | même compte | tenu |
| S1-08 | 29 tics ; 10 sur 10 ; A usée 0 | identique | tenu |
| S1-09 | 62 essais sur 62 | | tenu |
| S1-10, écran | Éveil 0 ; Le détour 3,56 % (une partie monte à 9,54 %) ; Premier contact 0 ; La lampe 0,09 % ; Dédale 0 | identique | tenu, voir § 6 |
| S1-10, Scripté au Dédale | 0 usée sur 87 | identique | tenu |
| S1-11 | naïf 8 (perd 7 et 10) ; écran 9 (perd 5) ; naïf avec Contact 9 ; inerte 0 | identique | tenu |
| S1-12 | Scripté 10 sur 10 aux cinq lieux ; inerte 0 partout | identique | tenu |
| S1-13 | 76 essais sur 76 | | tenu |
| S1-16 (b) | naïf avec Tenir 7 (perd 4, 5, 8) ; 6 303 cellules perdues contre 735 | identique | tenu |
| S1-14, S1-15, S1-16 (a) et (c) | non mesurés ; l'auteur le dit | | non vérifiable ici |

Écran, graines 11 à 30 : Le détour 19 sur 20 (2,81 %), La lampe 20 sur 20 (0,03 %) ; identiques.

Deux affirmations sans relevé versé, rejouées à 5308715, avant le lot :
- Le détour, graines 16 à 30 : 11 victoires sur 15. Confirmé (14 sur 15 après ; seule la 17 perd).
- La lampe, graine 7 : perdue au tic 4 795. Confirmé (gagnée après).

**Suite complète** à 6ce0a90 : 2 956 essais, 2 950 passent, 6 échouent (601, 602, 770, 772, 773, 2725), les six de la dette nommée.
Aucun intermittent. 4 311 s sous charge, mes mesures tournant en même temps. `npm run verifier` : code 0.

## 2. Essais avant le code

Rejoués commit par commit.

| Essais | Échecs | Code | Échecs |
|---|---|---|---|
| 0360100 | 11 | 33db303 | 0 |
| 8dc28b3 (essais seuls : quatre mutations survivaient) | 0 | | |
| b87d153 | 1 | 4c80be6 | 0 |
| f4f344e | 1 | 06ca724 | 0 |

Aucun commit d'essais ne touche `src/`, aucun commit de code ne touche `tests/`. Les quatorze messages portent les deux lignes de fin.

## 3. Lecture du diff

- `src/logique/` et les fichiers de lieu : inchangés. Aucune règle neuve.
- La politique ne lit que l'écran : le trait vient d'`observer()`, jamais de l'état logique.
- Trois essais refondus, forme d'avant citée. Aucun n'est affaibli ; 8dc28b3 en renforce d'autres.
- Aucune donnée personnelle dans le diff.
- Captures : 15 versées, toutes regardées, 0 erreur de page. Les légendes sont justes, sauf celle de `tenu-01` (n1). Les deux gênes
  déclarées par l'auteur sur `use-01` se voient bien.

## 4. Mutations

- De l'auteur : `mutations-s1e.mjs`, 34 sur 34 prises. R3 (`mutations-i3`) et M8 (`mutations-p1`) prises.
- À moi : 19. **12 prises**, dont le signe (tête de l'épingle), l'ordre (épingles usées lues trop tard) et l'oubli d'état (`usant` jamais
  vidé). **7 survivent** :

| Mutation | Effet en jeu (La lampe à l'écran, graines 1 à 10) |
|---|---|
| Z27, étape 5 : sans épingle qui avance, la Poussée est perdue | le tic de victoire change à 9 graines sur 10 ; toutes gagnées |
| Z7, étape 5 : pousse vers la plus proche, même en attente | la graine 9 gagne 20 tics plus tôt ; toutes gagnées |
| Z8, étape 0 : le rappel exige la cellule exacte | aucun |
| Z9, garde-manger : exige la cellule exacte | aucun |
| Z6, `atteintes + dus` | aucun |
| Z14, une épingle pèse plus qu'un panneau pour la bulle | non mesuré ; aucun essai ne le voit |
| Z15, la bulle du Délié ne garde pas sa place d'avant | non mesuré ; aucun essai ne le voit |

## 5. Défauts neufs, tous mineurs

**n1. `tenu-01` ne montre pas la riposte.** `lot-s1-1e.md` § 3 la présente comme « un bras tenu sous la riposte ». Capture rejouée : le
siège tient au tic 2 785 (« Elle est sans flocon », 1/6), mais il est rompu au tic 2 805, celui de l'image, où l'Objectif dit « Prive-la de
flocons : 6 s de suite (0/6) ». Or `riposter` (`src/logique/rivale.js`) ne joue que si Azur est assiégée. La riposte est donc
allumée par le banc, mais ne joue pas à cet instant. De plus, le § 4.3 du cahier demande « un gisement tenu à Premier contact » : c'est ce que montre `tenu-02`
(« Tenir : flocon de classe riche »), et la colonne « Demandé » du rapport écrit autre chose.
Attendu : légende corrigée (« un gisement tenu, au contact d'Azur »), ou capture reprise pendant le siège.

**n2. « La bulle évite maintenant toutes les épingles du joueur » est vrai pour une partie des bulles seulement.** Trois épingles au
hasard, 1 000 tirages ; une place libre existait dans chaque cas compté.

| Bulle | 1400 × 966 | 823 × 707 |
|---|---|---|
| du Délié | 58 couvrent une épingle | 138 |
| du scalpel | 0 | 14 |

Avant 06ca724, la bulle du scalpel en couvrait 20 à 30 % : le progrès est réel. Cause : dans `src/interface/hud.js`, `chercherPlace`
appelle `couvertureBulle` avec une vue nulle, donc sans les épingles ; de même pour la bulle du Délié.
Attendu : passer la vue dans les deux cas, avec un essai ; ou restreindre la phrase du rapport.

**n3. Gardes sans essai.** Z7 et Z27 touchent l'étape 5 de La lampe, un Choix annoncé par le lot. Z8, Z9, Z14 et Z15 aussi sont sans
essai ; Z6 est marginale. Attendu : un essai pour chacune des six premières.

**n4. L'essai de 154 (o) 5 est plus étroit que la décision.** Elle demande `usureMorsure` là où la Morsure est ouverte ; l'essai ne l'exige
que sous `service: "relatif"`. Carmin et Le dédale ouvrent la Morsure sans `usureMorsure`, et passent. La restriction est
raisonnable (`charger.js` refuse `usureMorsure` sans « relatif ») et le titre de l'essai la dit, mais le rapport écrit « fait » sans la
signaler. Attendu : l'écart écrit au rapport, et tranché par le directeur.

**n5. La ligne de S1-1e au registre déclare un mauvais intervalle de commits.** `docs/v2/j3/taches.md` donne f4f344e comme « Premier
commit » et 06ca724 comme « Dernier commit ». Le premier est en fait 0360100, et 805d0c6 vient après. `node tools/verif-j3.mjs --taches`
(J3-111) rend donc neuf « commit hors tâche » de S1-1e. Avec 0360100 et 805d0c6, dans une copie jetable, ces neuf disparaissent
(27 violations, puis 18). Le code reste 1 : les 18 autres précèdent ce lot. Le rapport ne parle pas de cette commande.
Attendu : les deux colonnes corrigées. Je ne l'ai pas fait : c'est la ligne de l'auteur.

## 6. Au directeur

1. **n4** : la restriction de l'essai vous convient-elle ? Si oui, les Morsures de Carmin et du Dédale gardent leur jeton en T1.
2. **S1-10 au Détour passe par la politique, pas par la règle.** L'auteur le dit. Un joueur qui pousse vers une épingle en attente garde
   le défaut. 154 (o) 3 reste « non atteint à S1-1f », à remesurer en T2.
3. Le détour reste étroit : la graine 17 perd encore, et une partie sur les dix dépasse 9 % d'épingles usées.

4. **J3-111 reste rouge sans S1-1e** : 18 violations plus anciennes (V1, S1-1a, S1-1c, S1-1d, S1-1f, « Appels bloqués », « bras qui
   partent seuls », trois fusions), à corriger au registre ou à inscrire aux exceptions.

## 7. Non vérifié

- Les 12 bruits du doigt de La lampe, graine 7 (aucun relevé versé).
- S1-14 : c'est le joueur neuf, qui passe après cette tâche.
- Un seul navigateur, Chromium sans tête. Aucun téléphone, aucune mesure de fluidité.
