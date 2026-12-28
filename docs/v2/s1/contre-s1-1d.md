# Contre-épreuve de la tâche S1-1d (paire D du lot S1-1, l'écran du ressenti ; décisions 151 g, 152, 153 d et e)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-1d. Tête éprouvée : `j3` = 789d1a8, base da4c979, 34 commits.
Copie propre : `git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-s1-1d 789d1a8`. Les mutations, le rejeu commit
par commit, mon banc et la base se jouent dans quatre autres copies jetables. Rien n'a changé dans `src/`, `tests/` ni `tools/`.
Tout est joué **sous charge** (4 cœurs, `nice -n 19`). Aucune mesure de coût, aucun run de CI.

**Verdict : renvoyé.** Toutes les commandes du rapport rendent ses chiffres. Mais le panneau Pouls au portrait (369 × 905), que
son banc n'ouvre jamais, manque deux points portés :

- **D1** : au Dédale et à Carmin, sa dernière rangée de crans sort de la fenêtre et ses textes se chevauchent (S1-05). Au Dédale,
  c'est ce lot qui l'a cassé.
- **D2** : à cette taille, il n'écrit jamais « en cours », « au prochain pouls » ni « verrouillé · n pouls » (§ 3.3 point 10), et
  le refus y renvoie pourtant.

Aucun défaut bloquant ; deux majeurs (D1, D2) ; quatre mineurs (m1 à m4). Le reste du lot tient.

## 1. Critères rejoués

| Point | Commande (`nice -n 19 node …`) | Constat | Verdict |
|---|---|---|---|
| S1-01, S1-02 | `tools/banc/gestes-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graine 3` | 55 gestes, 0 sans retour, 0 sans effet ; Morsure 1 sur 1, Coupe 2, Poussée 2, cran 3, colonie 2 | tenu |
| S1-03 | `tools/sondes/ecran-s1.mjs`, six lieux graine 1 ; détour, contact, carmin graines 1 à 3 | 0 coup sans lieu ou sans cause ; événements 3, 7, 10 et 11 sur trames fabriquées seulement, comme le rapport le dit | tenu |
| S1-04 | `--test tests/gestes-s1.test.mjs` | 17 sur 17 ; mais m1 et m2 | tenu |
| S1-05 | `tools/verifier-ecran.mjs --fenetre`, puis mon banc (§ 2) | la commande : 54 relevés, 466 boutons, 0 manquement. Panneau Pouls ouvert : 6 boutons hors de la fenêtre, 1 chevauchement | **non reproduit** (D1) |
| S1-06 | `ecran-s1`, Carmin, graines 1 à 3 | 120 pouls égaux sur 120, 120 pertes sur 120, carte de fin juste | tenu |
| S1-07 | idem, six lieux | 0 mot interdit | tenu |
| S1-08 | `tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30`, puis `--dabord` | premier pas de B : 29 tics en médiane ; B avant A : 10 sur 10 | tenu |
| S1-09 | `--test tests/pouls-s1.test.mjs tests/dabord-s1.test.mjs tests/ressenti-s1.test.mjs` | passent | tenu |
| § 2.11, scalpel daté | `ressenti-s1`, Le détour, graines 1 à 5 | aucun décompte sans annonce, à ± 1 tic du coup | tenu |
| § 3.3, point 10 | mon essai aux trois tailles (§ 2) | juste en paysage, absent au portrait | **non reproduit** (D2) |
| § 3.3, points 1, 4, 5, 6, 7, 8 | essais du lot et leurs 40 mutations (§ 4) | passent ; toutes prises | tenu |

Les sept fichiers d'essais du lot (`gestes-s1`, `ressenti-s1`, `fenetre-s1`, `ecran-s1`, `sondes-s1`, `pouls-s1`, `dabord-s1`) :
111 sur 111.

**Suite complète**, `nice -n 19 npm test` à 789d1a8 : 2 865 essais, 2 859 passent, 6 échouent, les six de la dette nommée (590,
591, 735, 737, 738, 2634). Aucun intermittent. 2 142 s sous charge. L'auteur ne l'avait pas rejouée après 0c413c4 : c'est fait.
`npm run verifier` : code 0.

## 2. Mon banc : le panneau Pouls

J'ai ajouté au banc `fenetre-s1`, dans une copie jetable, deux instants (le panneau Pouls ouvert au milieu du lieu, puis un geste
raté) et six places que `ROLES_PLACES` ne nomme pas (`refus`, `stock-portrait`, `icones`, `fantome`, `question`, `nutriments`).
Six lieux, trois tailles, graine 1. À Carmin, il compte aussi « economie / nutriments » à chaque relevé en paysage : je l'écarte,
la case des nutriments est dessinée dans le panneau d'économie. Le même banc est passé sur da4c979 à La lampe, Carmin et Le dédale.

| Relevé, panneau Pouls ouvert | da4c979 | 789d1a8 |
|---|---|---|
| Le dédale, 369 × 905 | 9 crans dans la fenêtre, tous lisibles | rangée « Garde » de y 869 à 925 : 3 boutons hors |
| Carmin, 369 × 905 | 3 boutons hors, mêmes places | 3 boutons hors |
| La lampe, 1400 × 966 | rien | Menace / panneau Pouls : 232 × 9 px |
| Éveil, Le détour, Premier contact | non joués | rien |

La base avait à Carmin, en paysage, la case « P + 4 » hors de la fenêtre et une bulle sur le trésor : ce lot les a corrigées.

Après un geste raté, et sur la feuille d'un site (Carmin, Le dédale) : aucun manquement.

Ce que le panneau écrit, dans un DOM d'essai, sous verrou puis après un choix en attente :

| Taille | « verrouillé · n pouls » | « au prochain pouls » | « en cours » |
|---|---|---|---|
| 1400 × 966 et 823 × 707 | oui | oui | oui |
| 369 × 905, acte I et acte II | **non** | **non** | **non** |

## 3. Essais avant le code

Rejoués commit par commit, sur les fichiers d'essais de chaque paire. Aucun commit d'essai ne touche `src/`. Les 34 messages
portent les deux lignes de fin.

| Essais → code | Échecs aux essais | Échecs au code |
|---|---|---|
| 08001bc → 04a32cb | 5, et `gestes-s1` ne se charge pas | 0 sur 37 |
| 7d33d9b, 74edf9b → 1796263 | 22, dont trois fichiers qui ne se chargent pas | 0 sur 196 |
| c434bf6 → ea80100 | 3 | 0 sur 53 |
| 39d2d10 → a626440 | 6 | 0 sur 43 |
| d815be3 → c2c284a | 3 sur 18 | 1 : la fumée de `gestes-s1`, dont le banc arrive à 955a4b6 |
| 99ea9f7 → 008cb69 | 2 | 0 sur 33 |
| 40809bb, ddb2848 → 5de1ada | 3 | 0 sur 37 |
| 0e7f80b, 2abe03c, 2d67197 → 1b2f30e | 16 | 0 sur 49 |
| 3772b34 → 811bdb8 | 5 | 0 sur 70 |
| ac3f9d1 → f7b5d4b | 1 | 0 sur 42 |
| 8acbb6d → e694371 | 1 | 0 sur 38 |
| 9ddb575, 9f4f31c → dd483be | 4 | 0 sur 29 |
| 1b66474 → 8d8f4b4 | 1 | 0 sur 11 |

## 4. Mutations

`tools/sondes/mutations-s1d.mjs` sur une copie jetable : **40 sur 40 prises**, dont les deux que le § 4.3 nomme (B1, une bulle qui
laisse passer le clic ; M1, le décompte avant l'annonce).

Les miennes, 20 : 8 prises, 12 survivent. Les 12, posées ensemble, passent aussi les 121 fichiers d'essais d'interface et de
page (1 351 essais sur 1 351).

| Mutation | Sort |
|---|---|
| Y1, Y2, Y14 (signe) : direction d'une épingle usée, direction du relais, liseré à plus de 150 tics | prises |
| Y3 (ordre) : les cœurs d'avant relus avant les événements | prise |
| Y7, Y17 (oubli d'état) : un ordre montré jamais retiré ; le temps d'une annonce non rendu au carnet | prises |
| Y13, Y15 : un refus sans rapport annoncé ; le panneau tait le verrou | prises |
| Y8 (oubli d'état) : un refus de réglage garde le cran choisi | **survit** |
| Y9 à Y12 : relais, épingle usée, rupture et séparation d'une rivale dits au joueur | **survivent** |
| Y4, Y5, Y6, Y19 (oubli d'état) : silences, croix, marques, étape cochée gardés quand le tic recule | survivent |
| Y16 (ordre) : la page lit les annonces avant la trame, un tic de retard | survit |
| Y18, Y20 : Échap ne lâche plus la Morsure due ; un sort gardé un tic de trop | survivent |

## 5. Défauts

**D1, majeur : au portrait de l'acte II, le panneau Pouls sort de la fenêtre.** `src/interface/hud.js` (`disposition`,
`cransPouls`).
La feuille y a 160 px de haut (y 745 à 905) ; trois rangées de 56 px en demandent 180. La rangée « Garde » finit à y 925, et les
crans ne défilent pas. Leurs textes, plus hauts que 56 px, s'écrivent les uns sur les autres. Carmin avait déjà ce défaut ; Le
dédale l'a reçu ici, avec la grammaire U1 (§ 3.5). Du même relevé, à La lampe en 1400 × 966 : l'Objectif, plus long depuis ce lot,
pousse la Menace sous le panneau Pouls (9 px).
Reproduire : `lieu=dedale`, 369 × 905, bouton [Pouls].
Attendu : les neuf crans dans la fenêtre et lisibles, aucune place couverte ; `verifier-ecran --fenetre` ouvre aussi le panneau
Pouls.

**D2, majeur : au portrait, le panneau Pouls ne dit ni le cran « en cours », ni « au prochain pouls », ni le verrou.**
`src/interface/ecran-j2.js`, l. 513 à 518.
Ces trois lignes ne s'écrivent que si `d.u1`, faux au portrait. Seul un bord plus clair marque le cran. Le refus dit alors :
« Réglage verrouillé : attends la fin du verrou, écrite au panneau Pouls. » Rien n'y est écrit. Le rapport (§ 1.1) annonce
« verrouillé · 4 pouls » sans dire cette limite.
Reproduire : 369 × 905, changer un cran, rouvrir le panneau, en changer un autre.
Attendu : les mots du § 3.3 point 10 aux trois tailles, et un essai au portrait.

**m1, mineur : « il faut 5 S » est faux à Carmin et au Dédale.** `src/interface/textes/ressenti.js`, l. 50.
Ces deux lieux ouvrent la Poussée sans `tresorMinJoueur` : `tresorMinPoussee` y rend 1, et 5 aux quatre autres lieux. Le texte est
celui du § 3.4, à la lettre.
Attendu : le seuil du lieu dans la phrase, ou `tresorMinJoueur` dans les deux lieux (au directeur).

**m2, mineur : en pause, un cran refusé par le verrou se montre accepté.** `src/interface/controle.js`, l. 957.
Sous verrou, le clic met le cran choisi « en cours », « au prochain pouls » (rejoué sur 50 images de la même trame, soit 5 s). Le refus
n'arrive qu'à la reprise. La trame porte pourtant le verrou.
Attendu : le refus nommé dès le clic.

**m3, mineur : douze mutations sans essai, dont un essai qui ne prouve rien et une garde perdue.**
`tests/ressenti-s1.test.mjs`, essai « S1-01, § 3.3 point 10 ».
Il se termine par « le refus ramène le cran tenu », mais il choisit le cran 0, qui n'existe pas (1, 2 ou 4) : le bouton rend faux
et rien n'est soumis. Avec le cran 4, le code est juste. L'ancien essai de la décision 74 (b) vérifiait qu'une succession de
rivale ne dit rien ; la ligne a changé de fichier, la garde n'a pas suivi (Y9).
Attendu : un cran valide ; un essai « d'une rivale, rien » pour relais, usure, rupture et séparation ; un essai où le tic recule.

**m4, mineur : une Morsure due attend sans borne.** `src/interface/controle.js`, `rendreMorsure`.
Après « Remplacer quelle épingle ? », un panneau ouvert la retient. Son message disparaît, et l'aperçu s'ouvre à la fermeture,
600 tics plus tard dans mon essai.
Attendu : une borne en tics, ou l'abandon quand le joueur ouvre autre chose.

## 6. Lecture du diff

- `src/logique/`, la trame et les données de lieu : inchangées. L'écran ne lit pas l'état logique.
- Essais refondus : chacun cite sa forme d'avant, aucun n'est sauté ni retiré. Deux seuils d'essais neufs sont abaissés dans le
  commit de code, et le disent : [Carnet] de 76 à 48 px de large (a626440), la bulle à deux tailles au lieu de trois (8d8f4b4).
- « Azur est morte ici » ne trahit rien : la trame met à 0 la cellule d'une rivale non révélée (`src/logique/trame.js`, l. 330 à 332).
- À × 4, la ligne du carnet (6 s, soit 240 tics) survit à sa croix (180 tics). Pas un défaut.
- Non vérifié : les contrastes annoncés par le rapport ; la feuille d'un gisement au portrait, que mon banc n'atteint pas ; un
  joueur humain.

## 7. Au directeur

1. **Le portrait de l'acte II.** Trois rangées de crans n'y tiennent pas avec leurs mots. Mon avis : rendre au
   panneau Pouls du portrait une feuille plus haute (344 px au Dédale avant ce lot), quitte à couvrir le bas du disque.
2. **m1** : 1 S ou 5 S à l'acte II ? Mon avis : donner le seuil du lieu dans la phrase, sans toucher aux données.
3. Je confirme deux points de l'auteur : « 0:30 » est faux (l'objectif de La lampe n'a pas de durée), et [Carnet] est un cinquième
   bouton de coin, contre le § 3.5.
