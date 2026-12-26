# Lot 163 A : viser juste (décision 163 du cahier du J3, § 0.45, points a à e)

Le joueur : « toujours les mêmes soucis, des bras qui partent sans contrôle de ma part, plus de contrôle, les Appels ne marchent plus sans
explication ». Ce lot ne touche que l'écran : aucune règle de la logique ne change. Toutes les mesures de temps ou de page ci-dessous ont été faites
**sous charge** (quatre cœurs partagés, rendu logiciel).

## Pourquoi la Morsure partait en Appel

Les ordres ratés du joueur neuf, rejoués à la même place sur la vraie page, au code d'avant (e3cfe3af). La décision en annonce six ; sa liste en compte
sept, tous rejoués : **0 bon sur 7**.

| graine, heure | geste | Azur la plus proche, là où elle est dessinée | ton corps | ce qui est parti |
|---|---|---|---|---|
| 13, 2:09 | glisser | 1,00 cellule | 11,9 | Appel en (71, 56) |
| 13, 2:10 | glisser | 1,07 | 9,2 | Appel en (69, 58), retenu faute de jeton |
| 13, 2:37 | glisser | 1,07 | 10,7 | Appel en (79, 57) |
| 14, 4:00 | glisser | 1,25 | 9,5 | Appel en (67, 41) |
| 14, 4:07 | glisser | 0,57 | 6,4 | Appel en (66, 43) |
| 14, 4:07 | toucher | 0,66 | 8,2 | Appel noté en (67, 44), pas de feuille |
| 14, 4:20 | glisser | 0,60 | 10,0 | Appel en (69, 46) |

**La cause supposée par la décision n'est pas la bonne.** Le cercle de tolérance d'avant (155 g) n'aurait sauvé aucun de ces ordres : il entourait le
centre du corps d'Azur, à 134 à 211 px du doigt, pour un rayon d'une vingtaine de px ; et son cœur n'était vu dans aucun des sept cas. La vraie cause : la règle
lisait la cellule exacte sous le doigt (glisser), ou à 3 px près à la souris (toucher), soit 0,23 cellule, alors que la peau dessine un fil d'une
cellule large de presque quatre. Le joueur visait du bleu ; la cellule dessous était vide.

## Ce qui change

- **(a) Azur se vise là où on la voit.** Une seule fonction, `rivaleVisee` (`src/interface/visee.js`), est lue par le glisser, par le ruban et par le toucher :
  l'écran ne peut plus annoncer une chose et en faire une autre. Elle est visée à 2,25 cellules (`PORTEE_PEAU`), ou à l'aimant du doigt si c'est plus. Passent
  avant elle : une épingle, un cœur, un site, une cellule à toi plus proche, un flocon dont la cellule dessinée sous le doigt est libre.
- **Le ruban d'une Morsure écrit « Morsure ».** Il écrivait « Appel », même quand le relâcher mordait : vu sur la page, plus ancien que ce lot.
- **(b) Un flocon couvert par Azur** : sa feuille offre [Appel au flocon], vers la cellule libre du flocon la plus proche de son centre ; s'il n'en reste aucune, le bouton est
  gris et la feuille dit « Flocon couvert par Azur : mords-la d'abord. »
- **(c) Toucher un mot, c'est toucher ce qu'il nomme** (`src/interface/etiquettes.js`, liste plus bas). Le mot sans feuille ouvre sa carte de lecture. Jamais un Appel dessous.
  La partie arrêtée, une puce comme « Veine en déclin » ne s'efface plus : elle expirait en temps réel pendant la pause, et le toucher suivant tombait sur la carte.
- **(d) La Lame armée, le trait commence où le doigt se pose**, sous l'Objectif, la Menace, l'Économie, la Légende, une bulle, la ligne du carnet ou celle d'un refus. Un bouton reste un bouton.
- **(e) [D'abord] sur un Appel seul** est gris : « Un seul Appel : tout y va déjà. » La feuille dit le vrai prix de la Poussée : « Poussée : coûte 15 S, tout le Trésor de ton cœur. »

**Un Appel tout près d'Azur reste possible** : le sol nu à plus de 2,25 cellules d'elle prend l'Appel ; plus près, son ruban dit « Morsure » avant qu'on relâche, et le toucher ouvre sa
feuille, où [Appel ici] vise le point touché. Au doigt et au palier le plus large du portrait (3,48 px par cellule), l'aimant de 14 px l'emporte et porte à 4,5 cellules.

## La demi-largeur de la peau

`VISER=peau` : distance de chaque pixel bleu à la cellule d'Azur la plus proche, en cellules ; trois scènes de Premier contact, trois paliers de zoom, deux écrans.

| 98 pixels bleus sur 100 sont à moins de | fil mince | masse épaisse, ses fils | front au contact, ses fils | plus grande distance vue |
|---|---|---|---|---|
| 1400 × 966 (8,62 ; 12,92 ; 17,23 px par cellule) | 1,94 ; 1,91 ; 1,92 | 1,94 ; 2,09 ; 2,23 | 1,94 ; 2,05 ; 2,14 | 2,61 |
| 390 × 844 (3,48 ; 10,44 ; 13,91) | 1,87 ; 1,93 ; 1,94 | 1,93 ; 2,17 ; 2,10 | 2,00 ; 2,12 ; 2,21 | 2,73 |

`PORTEE_PEAU` = 2,25 : le plus petit quart de cellule qui couvre 98 pixels sur 100 partout. La fourchette de la décision était 1,5 à 2,5.

## Les critères

**163-1, atteint.** La vraie page, 200 points tirés sur la peau bleue visible et 200 sur le sol nu à plus de 3 cellules d'elle, dans trois scènes de Premier contact, au palier du milieu ;
chaque point est joué deux fois, un glisser du corps relâché là et un toucher. « Morsures / feuilles d'Azur » sur 200 (seuil : 196) ; « à côté » : les points bleus qui reviennent à autre chose qu'elle
(décision 163 a : épingle, flocon libre, cellule à toi plus proche), joués et comptés en plus des 200.

| scène | 1400 × 966, avant | après | à côté | 390 × 844, avant | après | à côté |
|---|---|---|---|---|---|---|
| fil mince | 72 / 114 | **200 / 200** | 6 flocon, 1 épingle | 64 / 200 | **200 / 200** | 29 épingle |
| masse épaisse | 94 / 126 | **200 / 200** | 1 flocon, 3 toi | 74 / 189 | **197 / 197** | 5 flocon, 5 épingle, 1 toi |
| front au contact | 81 / 104 | **198 / 198** | 2 flocon | 62 / 190 | **199 / 199** | 7 flocon, 5 épingle, 1 toi |
| le sol nu, les trois scènes | 0 / 0 | **0 / 0** | | 0 / 0 | **0 / 0** | |

Les six points manqués sont des pixels bleus à 2,26 à 2,40 cellules de sa plus proche cellule, au-delà de la portée. En 390, les 29 épingles du fil mince sont presque toutes une même annonce d'Azur, posée sur ce fil.
Commande : `VISER=points POINTS=200 node tools/conteneur.mjs tools/sondes/viser-163.mjs --page index.html --images finies --attente 4000 --largeur 1400 --hauteur 966 --requete
"mute&banc&campagne=1&vitesse=0&sauver=0&reprendre=1&dpr=1&pc"` (portrait : `--largeur 390 --hauteur 844`, `touch` au lieu de `pc`), sous charge. Avant : la même sonde sur une copie
d'e3cfe3af. Après : à ba0753b1 pour les deux premières scènes de 1400 × 966, à 2cf67178 pour les autres ; entre les deux, seules les puces d'une feuille de ton corps ont changé.

*Ajout de la réunion 164 (n1 de `contre-163a.md`).* Deux nombres manquaient ici. **Un point bleu sous une épingle ne donne pas une Morsure au glisser, mais un Appel** (18 des 29 points « épingle » du
fil mince en portrait), et la mesure n'avait pas été faite au palier où une partie commence en portrait. Mesuré par la contre-épreuve, tous les points bleus comptés : au palier le plus large de 390 × 844,
**176 Morsures sur 352 glissers au fil mince (50 %), 187 sur 225 à la masse (83 %)** ; au palier du milieu, 91 à 96 % ; à 1400 × 966, 96 à 98 %. Une épingle y prend le doigt à 22 px, soit 6 cellules.
Et la première passe du fil mince à 1400 × 966, sans point mis à part, avait donné 191 Morsures sur 200. Ce que le glisser doit faire sous une épingle est au directeur (`contre-163a.md`, § 7).

**163-2, atteint : 7 sur 7** (0 sur 7 avant), même commande avec `VISER=rates`, sous charge. Les six glissers donnent une Morsure en (72, 56), (69, 59), (78, 58), (65, 41), (66, 44) et (69, 47), et le ruban
le disait avant le relâcher ; le toucher ouvre la feuille d'Azur. Rejoué aussi en essai, sur les trames de ces parties (`tests/viser-163.test.mjs`, premier essai).

**163-3, atteint.** L'automate à l'écran joue l'Éveil et le Détour, graines 1 à 8, en paysage et à la souris : 32 journaux identiques à l'octet avant et après (sha256 `1155a6d7…fbc56e` des deux fichiers).
Commande : `node tools/sondes/journaux-163.mjs --lieux eveil,detour --graines 1-8 --profils paysage,souris`, sous charge. Avec `--etiquettes`, où le doigt de l'automate rencontre aussi les mots de la carte (c), 3 parties du
Détour sur 32 changent (graine 7 en paysage et à la souris, graine 3 à la souris) : un geste tombé sur un mot n'y pose plus d'Appel. Les 32 sont gagnées au même tic qu'avant.

**163-4 et 163-5** sont au lot B ; **163-6** (le joueur neuf) vient après la tranche 2.

## Les mots posés sur la carte (c)

Avant, seuls « Azur » (153 e), les puces, la Légende et l'Économie prenaient le doigt ; tous les autres le laissaient passer, et un toucher y posait un Appel.
Un essai par mot (`tests/etiquettes-163.test.mjs`), et un essai qui échoue si un genre de mot neuf arrive sans sujet.

| le mot | ce qu'il nomme | un toucher, maintenant |
|---|---|---|
| « Coupe d'Azur dans 6 s », « Azur vient manger ici » | l'épingle d'Azur | sa feuille |
| « en attente », « d'abord », « 3 cellules sur 7 », « s'use dans 18 s », « 20 S » (Poussée), le numéro écrit pendant une question | ton épingle | sa feuille ; pendant la question, il la choisit |
| « Ton cœur → flocon », « Cœur affamé », la faim d'un cœur, « Ton cœur est passé ici… », le revenu | ton cœur | sa feuille |
| « 4 cellules usées au contact… », « tombe dans 2 pouls », le Front commun | la rivale au contact | sa feuille |
| le mot d'un site, le nom d'une structure d'autrui | le site, la structure | sa feuille |
| « Veine en déclin » et les autres premières apparitions | ta structure | sa feuille (déjà un bouton ; il ne s'efface plus en pause) |
| « vide », « Objectif », la plaque de menace, « Rompu ici… », un trou, « Coupe d'Azur parée », la Fragilité | un lieu, sans feuille | sa carte de lecture, tenue |
| les chiffres de la lentille Flux | le flocon ou le bras où ils sont écrits | la carte dessous le reçoit : ils ne cachent que ce qu'ils nomment |
| les panneaux Objectif et Menace, la ligne du carnet, la ligne d'un refus | rien sur la carte | rien : ils prennent le doigt |

## Preuves

- **Essais écrits d'abord, vus en échec sur e3cfe3af** : `tests/viser-163.test.mjs` (8 sur 8 à la première écriture ; 12 maintenant, les quatre ajoutés vus en échec chacun à son tour),
  `tests/etiquettes-163.test.mjs` (11 sur 11), `tests/lame-dabord-163.test.mjs` (6 sur 7, le septième est un garde-fou). Un balayage compare le ruban, le glisser et le toucher, tous les
  0,83 cellule autour des fils, à la souris et au doigt, contre un juge écrit à part dans `tests/aides/viser-163.mjs`.
- **Essais refondus, l'ancienne forme citée dans chacun** : `cercle-azur-155`, `controle-j2`, `ecran-s1f`, `automate-ecran-lieux-j2` (graine 3), `offres-155` et l'aide de J2-55 (`tests/aides/touchers-j2.mjs`).
- **Ce que la suite complète a trouvé.** Au front, le doigt plus près de ton corps que d'Azur, la feuille de ta structure s'ouvrait sans la puce d'Azur : trois touchers sur les 2 000 des parties du Scripté. Corrigé, un essai et une
  mutation (A12) le gardent. J2-55 garde ses deux seuils (95 % et 100 %) : le toucher juste sur une structure d'Azur ouvre maintenant la feuille d'Azur, la structure à un toucher de plus ; deux
  touchers sur 2 000, tombés plus près de ton corps que d'elle, reviennent à ton corps. 155 (d) joue ces puces aussi. La puce gardée change encore le cours de la graine 3
  d'I7 (données d'avant la pousse choisie) : une coupe y atteint le cœur d'Azur, a lieu en deçà de lui et le dit par un refus « cœur » ; I7 la compte à part, comme 155 (d). La suite complète à c631312a : les six essais de la
  dette nommée, et ces deux essais d'I7, refondus depuis.
- **Mutations** : `tools/sondes/mutations-163a.mjs`, 31 mutations, toutes prises. Une survivait à la première passe (le mot d'une annonce passait avant l'épingle ou le cœur dessiné dessous) : un essai ajouté. Les outils des lots 155, 157, S1-1d et S1-1f, dont une ligne citée a bougé, sont remis à jour et rejoués sur ces mutations.
- **L'automate à l'écran vise comme un joueur** : quand il veut un Appel tout près d'Azur, il passe par sa feuille, là où son doigt s'est relevé. Ses parties d'avant
  sont rendues : `neuf-v1` et `victoires-v1` n'ont pas changé d'une ligne.
- **La vraie page** : `index.html` servie telle quelle, 1400 × 966, partie en marche, console, exceptions et requêtes écoutées, sous charge. À l'Éveil, un glisser du corps : l'Appel part (1 ordre au journal).
  À Premier contact, graine 14 à 4:07, un glisser vers le fil d'Azur, le ruban dit « Morsure », la bande [Confirmer] s'ouvre, confirmée la Morsure est au journal ; un toucher au même endroit ouvre alors l'épingle de cette Morsure.
  Aucune exception, aucune erreur de script (le rendu logiciel n'a laissé passer que quelques tics de chaque partie). Une seule requête manque, `assets/arene/contres.json`, que `src/jeu/page.js` attend absente jusqu'au lot E7 (décision 116 e).
- **Captures** (`docs/v2/s1/captures/lot-163a/`, neuf images prises par `VISER=captures`, toutes regardées). Ce qui y gêne encore et ne vient pas de ce lot : en portrait, la ligne du carnet s'écrit sans plaque sur la carte et la
  fin de la feuille d'une épingle est coupée en bas (`390-07-appel-seul.jpg`) ; les défauts 4 à 6 ci-dessous.

## Écarts à la décision

- **163-1, ce qui est compté.** « 98 sur 100 des points bleus » et « passent avant elle » se contredisent là où Azur touche un flocon libre ou une épingle : ces points bleus-là ne lui
  reviennent pas. La sonde les joue et les compte à part, en plus des 200 ; leur nombre est au tableau.
- **163-2, sept ordres** et non six ; la cause écrite à la décision (le cercle de 155 g) ne tient pas.
- **Une cellule d'Azur sous une épingle** : le toucher ouvre l'épingle, le glisser la mord, comme avant. À côté d'elle, sous
  la même épingle, le glisser part en Appel et son ruban le dit (ajout de la réunion 164, ci-dessous).
- **Au bord d'un flocon**, la cellule lue sous le doigt est celle qui y est dessinée ; la peau courbée la décale de 0,2 cellule au plus de celle des règles.
- **(c), « ce qu'elle nomme »** : un mot sans feuille (« vide », « Rompu ici ») ouvre sa carte de lecture, tenue tant que le doigt ou la souris est près. La décision ne disait pas quoi faire pour ceux-là.
- **(d)** : la Lame armée traverse aussi l'Économie, la Légende et la bulle, qui se touchent d'ordinaire. Le trait raté du joueur neuf (13, 4:24) partait de sous l'Économie.
- **La cause d'un bouton gris** est écrite à la suite de son nom (forme 157 i) : la feuille dit « D'abord : un seul Appel, tout y va déjà. » La phrase exacte de la décision est sur la ligne de refus, quand on presse.

## Au directeur

1. **Viser juste ne suffit pas : ces Morsures n'agissent pas encore.** Une Morsure ne mord que là où ton corps touche Azur, et elle n'attire pas ton corps (154 o). Les six glissers ratés
   partaient tous à 8 à 12 cellules de leur cible. Rejoués avec la Morsure que l'écran donne maintenant (`tools/sondes/morsure-loin-163.mjs`) : cinq prennent un jeton (à la sixième,
   aucun n'était libre), et pour quatre des cinq la partie est, 15 s plus tard, la même cellule pour cellule que sans l'ordre. La bande [Confirmer] n'en dit rien : « Morsure · Revenu + 10 ·
   Entretien − 9 … jeton pris tant qu'elle mord » (`390-02-morsure.jpg`). La feuille d'Azur le dit : « Pas encore de contact : une Morsure n'agit que là où ton corps touche Azur. Appelle-le d'abord
   près d'elle. » Proposition : cette phrase sur la bande [Confirmer] quand rien ne touche, avec [Appel ici] à côté. Sans cela, le joueur échange « un bras parti sans moi » contre « un ordre
   qui ne fait rien ».
2. **Trancher un bras d'Azur par sa feuille demande un toucher de plus.** Sa peau passe maintenant devant ses structures : la première feuille est la sienne, le bras est dans la rangée de
   puces. Proposition : poser [Trancher] sur la feuille d'Azur quand le doigt est sur un de ses bras.
3. **Un flocon libre au bord d'Azur prend le doigt avant elle**, c'est la décision ; au doigt bruité de l'automate, un toucher pour mordre peut donc poser un Appel. Mesuré avec la
   politique d'écran livrée à Premier contact, graines 1 à 20, sous charge : 20 gagnées sur 20 avant, 19 après (la graine 11 perd au temps : au tic 2580, son Appel au flocon part vers la cellule voisine), 11 journaux sur 20
   identiques. Le critère 162-2 (9 sur 10 au moins) tient.
4. **La feuille d'une annonce d'Azur ne propose rien.** « Coupe d'Azur dans 6 s » s'ouvre maintenant d'un toucher, et l'on y lit « Pourquoi » suivi de rien (`1400-06-etiquette-touchee.jpg`). Proposition : y écrire
   ce qui la pare (l'annonce sait déjà finir en « Coupe d'Azur parée », 162 f), après l'avoir mesuré.
5. **Deux mots l'un sur l'autre** : « 4 cellules usées au contact… » passe sous « Coupe d'Azur dans 6 s », même image. Ils viennent de deux toiles qui ne se connaissent pas. Plus ancien que ce lot.
6. **Une couleur propre au ruban d'une Morsure** aiderait plus que le mot seul : le ruban est blanc pour tout. À la tranche des lentilles.
7. **La Poussée de l'acte II** peut prendre 60 S (carte) : la trame ne le dit pas, la feuille dit 40 au plus. À publier quand l'acte II prendra cette feuille.

## Ce qui n'est pas fait

- Le toucher qui ferme une feuille ouverte ne fait que cela, même posé sur Azur : il faut toucher deux fois. C'est la règle d'avant, gardée.
- [D'abord] est gris aussi quand un second Appel attend encore son jeton, partie arrêtée : seuls les Appels posés comptent.
- Les panneaux Objectif et Menace prennent le doigt, donc aussi la molette et le survol à leur place.
- 163-6, le joueur neuf : après la tranche 2.
