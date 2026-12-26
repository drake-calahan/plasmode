# Joueur neuf du lot S1-1 (S1-14)

Commit joué : 6ce0a90, dans une copie propre. Trois lieux, à 1 400 × 966, en gestes : Éveil (trois parties), Le détour (deux),
Premier contact (deux). Tout est joué et mesuré **sous charge** (`nice -n 19`, machine partagée).

**En bref. Le lot est renvoyé : les deux réponses de la décision 154 (k) sont « oui ».** Le cœur part seul, et un Appel se perd
sans un mot quand une feuille est ouverte. Les sept parties sont pourtant gagnées, Premier contact deux fois sur deux
(4:23 et 5:16), et je sais dire comment. De S1-14, je manque aussi le seuil des causes : 17 coups expliqués sur 24, soit 71 % pour 80 %.

Le verbatim parle de « six parties » ; il y en a sept, car Éveil graine 11 a été rejoué pour ouvrir la seconde campagne. Je ne l'ai pas corrigé.

Ordre suivi : j'ai joué, puis écrit le § 1, et seulement ensuite compté et ouvert le code et les rapports de lot. Avant de jouer,
j'avais lu le § 4.9 du cahier (les seuils) et vu des titres de tâches ; ils ne disaient ni les défauts ni la façon de gagner.

## 1. Verbatim, écrit avant tout chiffre et avant d'ouvrir le code

### Ce que je ressens

« Les premières secondes sont belles : une goutte jaune, un flocon, je tire un trait et elle y va. J'ai compris le geste tout de suite, et la forme du corps qui pousse vers l'épingle me donne envie de regarder. Puis j'attends. À Éveil, je pose deux épingles et il n'y a plus rien à décider pendant presque une minute ; au Détour, j'ai passé la moitié de la partie à regarder un décompte.

Le scalpel du Détour est le meilleur moment : je sais où, je sais quand, je sais pourquoi, et j'ai un vrai plan (faire un second chemin avant la coupe). Quand la coupe tombe et que l'autre chemin tient, je suis contente. Mais j'ai passé la partie à recoudre des bouts qui ne voulaient pas se toucher. Mon bras s'arrête à deux doigts de l'autre, l'épingle s'efface comme si c'était fait, et le trou est toujours là. À la fin il ne se passe plus rien : deux prélèvements sur deux, la barre ne bouge plus, et d'un coup c'est gagné.

Premier contact est le lieu où je me suis sentie jouer. Azur vient chez moi, je lui prends ses flocons, je rentre dans son cercle, je mords, le compteur 2/6, 5/6 monte, et le choix final arrive avec le temps arrêté. Je sais que j'ai gagné et je sais comment. Mais dans le cercle, quand ça mord des deux côtés, l'écran se couvre de « ta cellule tombe dans 1 pouls » et de « Rompu ici », et le bandeau d'Azur cache l'endroit exact où l'on se bat. Là, je clique au jugé.

Le cœur m'agace : il part tout seul, il revient, il dit qu'il a faim alors que mes comptes sont au vert. »

### Ce que je n'ai pas compris

- « Pourquoi mon cœur est affamé alors que l'écran dit + 11 S par pouls. Sa feuille dit « Cœur affamé » et « Surplus du pouls : + 17 S », sans lien entre les deux, et ne dit ni qu'il va partir, ni où. »
- « Pourquoi le même geste n'a rien fait une fois sur deux quand une feuille était ouverte. »
- « Pourquoi une épingle disparaît quand mon corps arrive à côté d'elle, alors que je voulais que mes deux bras se touchent. »
- « Rompu ici : capillaire trop fin. Je vois la croix, je ne vois pas la cassure, et je ne sais pas ce que j'aurais dû faire pour l'éviter. »
- « La Poussée confirmée sur une épingle que je vois, et le jeu répond « Cette épingle n'est plus là ». Elle est là, je la vois. »
- « La coupe à la Lame : on me montre un aperçu chiffré, je confirme, et on me répond « Refus : hors du territoire ». Pourquoi me l'avoir proposée ? »
- « Ce que veulent dire Artère, Tronc, Pont, Charnière, Avancée, Fourche : les mots passent et s'en vont. « Cœur très remplaçable » sur la carte de fin, pareil. »
- « Le petit point bleu près d'une épingle, à Premier contact. »
- « Après le second prélèvement, ce qu'il manque pour gagner, et combien de temps. »
- « Trois coups de scalpel », dit le carnet, après le premier.

### Ce que j'aurais voulu faire et que je n'ai pas pu

- « Dire à un bras de rejoindre l'autre. Je n'ai que « va à cet endroit », et cet endroit s'efface trop tôt. »
- « Garder mon cœur sur son flocon, ou lui dire où aller. »
- « Accélérer quand il n'y a rien à décider, ou avoir autre chose à décider pendant que ça pousse. »
- « Voir ce que je mords dans le cercle d'Azur, et choisir ma cible sans la deviner sous les étiquettes. »
- « Couper Azur d'un trait de Lame quand elle passait devant moi. »

### Les deux questions, par oui ou non

1. **Une partie de ton corps a-t-elle bougé sans que tu l'aies demandé ? Oui.** Le cœur, dans les trois lieux et dans les six parties.
2. **Un Appel a-t-il été refusé ou perdu sans que tu saches pourquoi ? Oui.** À Éveil, un glisser du corps vers une tache, une feuille d'épingle étant ouverte : la feuille se ferme, aucune épingle, aucun mot. Le même glisser, refait aussitôt, pose l'Appel. Arrivé une seconde fois à Premier contact, par un toucher sur un flocon.

## 2. Les deux réponses, et ce qui les prouve

Les captures sont dans `captures/neuf-s1-1/`.

### 2.1 Une partie du corps a bougé sans que je l'aie demandé : oui

Le cœur, dans les trois lieux. Reproduit à part à Éveil, deux Appels posés au tic 0, puis aucun ordre :

| Graine | Cœur avant | Cœur après | Tics |
|---|---|---|---|
| 11 | (52, 52) | (57, 53) | ~543 à 793 |
| 5 | (52, 52) | (57, 51) | 368 à 618 |

Captures 05 et 06 (graine 11). C'est une règle voulue, `faimCoeur` (`docs/v2/modele.md` l. 1803) : après trois pouls sans sucre dans sa
cellule, le cœur marche vers la nourriture. L'écran l'annonce (« affamé 1/3 », « Cœur affamé → flocon », « Le centre se met en
marche vers ce qu'elle mange »). Mais **la cause n'est pas dite** : la feuille montre « Cœur affamé » et « Surplus du pouls : + 17 S »
côte à côte (capture 04). Elle ne dit pas que la faim est celle de sa cellule, ni que le cœur va partir. Et `lot-s1-1.md` affirme : « Le corps ne va
plus que là où le joueur l'envoie. » Pour le cœur, c'est faux.

### 2.2 Un Appel perdu sans que je sache pourquoi : oui

Une feuille ouverte, je glisse de mon corps vers une tache. La feuille se ferme, aucune épingle n'est posée, rien n'est dit. Le même glisser,
refait aussitôt, pose l'Appel (captures 01, 02, 03).

- En jeu : Éveil graine 11, tic 650 (glisser) ; Premier contact graine 23, tic 754 (toucher sur un flocon).
- Reproduit à Éveil, graines 11 et 5 : épingles 1 → 1 feuille ouverte, puis 1 → 2 au même glisser refait.
- Cause : `src/interface/controle.js` l. 11 à 14, « sinon : ferme l'état, sans commande ». Le code fait ce qu'il annonce ; c'est la règle qui perd l'ordre.

## 3. Le questionnaire de S1-14

**(1) Chaque coup subi : où, et pourquoi.** Relevé sur les films (une image toutes les 2,5 s de jeu au plus).

| Coup | Nombre | Où | Pourquoi, avec ce que dit l'écran | Compris |
|---|---|---|---|---|
| Prélèvement (Détour) | 4 | cercle rouge daté | il coupe « le chemin où passe le plus » | 4 |
| Rupture au Détour | 3 | croix « Rompu ici » | « capillaire trop fin » | 3 |
| Délié au Détour | 1 | contour et bulle | suite de la rupture ; la bulle dit « pose un Appel sur elle » | 1 |
| Rupture à Premier contact | 7 | croix | 1 « Passage fermé », 4 « capillaire trop fin », 2 « Morsure » | 7 |
| Cellules perdues au combat | 2 (une par partie) | « ta cellule tombe dans N pouls » | Azur mord | 2 |
| Faim du cœur | 7 (une par partie) | trait depuis le cœur | **je ne sais pas** : mes comptes sont au vert | 0 |
| **Total** | **24** | 24 sur 24 | | **17, soit 71 %** |

La faim est comptée une fois par partie, bien qu'elle revienne souvent. Je compte « capillaire trop fin » comme compris, car la cause est
nommée ; mais je ne sais pas quoi faire pour l'éviter. Si le directeur juge que « affamé » suffit comme cause, le total passe à 24 sur 24.

**(2) Pourquoi une épingle attend.** À Premier contact, je le sais : « Rien ne pousse vers l'épingle 3 : l'épingle 1 passe d'abord »
(capture 17), avec un trait en pointillé et « en attente ». À Éveil et au Détour, la feuille m'a seulement dit « Son jeton est pris tant qu'elle tient. »

**(3) Comment j'ai gagné contre Azur.** Par le siège, les deux fois. J'ai pris les flocons du milieu, je suis entrée dans son anneau, j'ai mordu, et
le compteur « Prive-la de flocons, 6 s de suite » est allé à 6 sur 6 (captures 18 et 19). Une partie finie par Épargner, l'autre par Dévorer.

**(4) Ce que je voulais faire et n'ai pas pu.** Relier deux bras ; garder mon cœur en place ; envoyer une Poussée sur ma Morsure ; trancher Azur à
la Lame ; viser sous les étiquettes ; accélérer quand rien ne se décide.

## 4. Les seuils

| Seuil de S1-14 | Valeur | Verdict |
|---|---|---|
| Premier contact gagné au moins une fois sur deux, avant 10:00 | 2 sur 2, 4:23 et 5:16 | **tenu** |
| la voie est nommée | siège, 6 s sans flocon | **tenu** |
| cause de ≥ 80 % des coups subis | 17 sur 24, 71 % | **non tenu** |
| dit pourquoi une épingle attend | oui, à Premier contact | **tenu** |
| aucune réponse « je ne sais pas pourquoi j'ai perdu » | aucune défaite | **tenu**, sans avoir été mis à l'épreuve |
| 0 geste sans retour sous 1 s | un cas douteux, ci-dessous | **non établi** |
| verbatim publié tel quel | § 1 | **tenu** |
| 154 (k) : deux « non » | deux « oui » | **non tenu : renvoi** |

**Retour des gestes.** 246 gestes au journal, comparés avant et après (texte et image). La réponse est sur l'image qui suit, sauf :

- **1 Appel posé et caché** : Premier contact graine 11, tic 2036. L'épingle tombe sous le bandeau « Azur · Humeur − 10 » et le compteur
  reste à 1 sur l'image suivante (captures 14 et 15). Au film suivant, 2,5 s de jeu plus tard, il est à 0. Je n'ai pas mesuré le délai entre les deux.
- **2 Appels perdus** (§ 2.2) : la feuille se ferme, ce qui est un retour, mais pas celui de l'ordre donné.
- 2 clics à moi sur un fond de carte ou de feuille, sans objet.

Mon pilote attend quatre images et 60 ms avant de photographier : il dit « à l'image suivante », il ne donne pas de millisecondes.

## 5. Les chiffres, face à l'audit

Définitions de `audit.md` § 0. Décision : commande acceptée. Temps mort : plus de 30 s de jeu entre deux décisions.

| Lieu, graine | Issue | Durée | Décisions | par min | Gestes | Temps morts | Part | Épingles max |
|---|---|---|---|---|---|---|---|---|
| Éveil, 11 | gagné | 2:28 | 5 | 2,0 | 16 | 108 s | 73 % | 2 |
| Éveil, 23 | gagné | 2:04 | 5 | 2,4 | 13 | 94 s | 76 % | 2 |
| Éveil, 11 bis | gagné | 2:01 | 4 | 2,0 | 6 | 91 s | 75 % | 2 |
| *Éveil, audit* | *gagné* | *2:50* | *5* | *1,8* | | *130 s* | *76 %* | *2* |
| Le détour, 23 | gagné | 10:29 | 24 | 2,3 | 42 | 462 s | 74 % | 3 |
| Le détour, 11 | gagné | 10:29 | 38 | 3,6 | 61 | 163 s | 26 % | 3 |
| *Le détour, audit* | *gagné* | *10:29* | *13* | *1,2* | | *361 s* | *57 %* | *2* |
| Premier contact, 23 | gagné, Épargner | 4:23 | 16 | 3,7 | 35 | 115 s | 44 % | 3 |
| Premier contact, 11 | gagné, Dévorer | 5:16 | 26 | 4,9 | 73 | 75 s | 24 % | 3 |
| *Premier contact, audit* | *gagné* | *9:54* | *8* | *0,8* | *28* | *540 s* | *91 %* | *2* |

- **Premier contact a changé de nature** : quatre à six fois plus de décisions par minute, deux à quatre fois moins de temps mort, et une victoire comprise.
- **Éveil n'a pas bougé** : trois quarts de temps mort, comme à l'audit.
- **Le détour se gagne à heure fixe** : 10:29 dans mes deux parties et à l'audit. Après le second prélèvement (6:00 + 3:00), il reste 90 s sans compteur ni
  décision utile, la barre d'objectif arrêtée aux deux tiers.
- Trois jetons ne font pas toujours trois actions : à Premier contact, graine 23, deux épingles sur trois sont restées « en attente » plus de 70 s.

Réserve : j'avançais souvent par pas de 15 à 30 s et je décidais à la fin du pas, ce qui pèse sur les intervalles. Le joueur, les graines et la requête (`touch`, pas
`pc&profil=1&f=0`) diffèrent de ceux de l'audit : l'écart de Premier contact est grand, les petits écarts ne prouvent rien.

## 6. Les défauts

Tics comptés depuis le début du lieu. Aucun n'est bloquant au sens d'une partie perdue ; les deux premiers renvoient le lot.

| N° | Gravité | Constat | Reproduction | Attendu |
|---|---|---|---|---|
| D1 | majeur | un Appel est perdu en silence si une feuille est ouverte | Éveil, graine 11 : poser un Appel, toucher l'épingle, glisser du corps vers une tache. 2 graines sur 2 | l'Appel est posé et la feuille se ferme |
| D2 | majeur | le cœur part seul, et la feuille ne dit pas pourquoi | Éveil, graine 11 ou 5 : deux Appels au tic 0, puis rien ; toucher le cœur | voir § 8, question 1 |
| D3 | majeur | [Poussée] est offerte sur une Morsure, avec un aperçu chiffré, puis toujours refusée : « Cette épingle n'est plus là », alors qu'elle y est | Premier contact, graine 11, tics 1794 et 2501 ; graine 23, tic 2500 : toucher une Morsure posée, [Poussée], [Confirmer]. 3 fois sur 3 (captures 07 à 10) | ne pas l'offrir, ou l'accepter |
| D4 | majeur | dans l'anneau, le bandeau d'Azur et jusqu'à sept étiquettes couvrent le combat, un flocon et les épingles | Premier contact, graine 11, tics 2036 et 2930 (captures 13 à 15) | une étiquette par groupe, le bandeau hors de l'anneau |
| D5 | majeur | au Détour, une épingle « atteinte » s'efface alors que le trou entre deux bras reste | Le détour, graine 11, tics 2450 à 2850 et 3955 à 4205 : 3 à 6 essais pour fermer environ 40 px | un Appel peut viser l'autre bras |
| D6 | mineur | la Lame tracée sur Azur montre un aperçu et [Confirmer], puis « Refus : hors du territoire », sans remède | Premier contact, graine 11, tic 1025 (captures 11 et 12). Vu une fois | refuser au tracé, et dire où couper |
| D7 | mineur | un glisser vers le cercle « Azur » pose un Appel au sol, pas une Morsure | Premier contact, graine 23, tics 1154 et 2490 ; graine 11, tic 1175 | le cercle vaut Azur, ou ne ressemble pas à une cible |
| D8 | mineur | « Trois coups de scalpel » s'affiche après le premier prélèvement ; il y en a deux | Le détour, tic ~3601, les deux graines (capture 16) | « Un coup de scalpel » |
| D9 | mineur | après 2 prélèvements sur 2, rien ne dit qu'il reste 90 s à tenir | Le détour, tics ~5400 à 6290 | un compteur « Reste relié : 1:30 » |

Causes lues dans le code, après le jeu :

- D3 : `src/logique/poussee.js` l. 74 refuse toute Morsure ; `src/interface/hud.js` l. 1392 n'écarte pas ce cas. Pendant ce temps, l'écran répète « Trésor plein : dépense-le (Poussée) ».
- D6 : aucune phrase pour ce refus dans `textes/ressenti.js` ; il retombe sur le mot brut de `textes/acte2.js` l. 161.
- D8 : `src/interface/textes/acte1.js` l. 502.

**Retiré.** J'avais noté « Échap ne ferme pas la feuille ». Rejoué sur deux graines, Échap la ferme : c'était mon outil.

**Mes propres erreurs**, non comptées : deux glissers partis à côté du corps (« Pars de ton corps pour appeler », clair), un bouton pris pour un autre,
deux Appels posés par mégarde.

## 7. Critique de design

Méthode : compétence design:design-critique, sur les images vues en jouant. Contrastes non mesurés.

**Première impression.** L'œil va au corps doré, puis aux flocons : c'est juste. On comprend « pousse vers la nourriture » en deux secondes. À Premier contact, le bandeau
bleu d'Azur attire plus que l'action.

| Utilisabilité | Gravité | Recommandation |
|---|---|---|
| Un ordre donné feuille ouverte est perdu (D1) | critique | exécuter l'ordre, puis fermer |
| Un bouton offert, chiffré, puis refusé (D3, D6) | critique | l'aperçu et le refus lisent la même règle |
| Deux bras qui ne se joignent pas (D5) | modéré | viser une cellule de son corps |
| La feuille couvre le bas du lieu et n'a pas de croix | modéré | une croix, et une hauteur ajustée au contenu |
| L'aperçu arrête le temps sans le dire, sans [Annuler] | mineur | « Temps arrêté », comme sur la carte de fin d'Azur |

**Hiérarchie.** Les panneaux Objectif et Menace se lisent d'abord, et c'est bien. Dans l'anneau, tout crie à la fois : cinq fois « ta cellule tombe dans N pouls » ont le même poids que
« Rompu ici » (capture 13). La cause de la faim, elle, n'a pas de place.

**Cohérence.** « Cœur affamé » en alerte à côté de « + 17 S » en vert. « Refus : hors du territoire » parle comme le code, quand les autres refus parlent au joueur. Artère, Tronc, Pont, Charnière, Fourche
passent sans explication durable.

**Accessibilité.** Les boutons font environ 72 × 72 px, c'est assez. Les étiquettes du terrain se recouvrent et deviennent illisibles, à cette taille déjà.

**Ce qui marche.** Le scalpel (où, quand, pourquoi) ; la raison d'une épingle en attente ; « Ton Appel vers l'est s'est épuisé : rien n'y mène » ; « Ton corps y est déjà » ; le compteur du siège ; la carte Dévorer ou Épargner,
temps arrêté.

**Trois priorités.** (1) Ne jamais perdre ni offrir à tort un ordre : D1, D3, D6. (2) Dire la faim du cœur, ou l'ôter. (3) Une seule étiquette par combat dans l'anneau.

## 8. Au directeur

1. **Le cœur qui marche seul.** La règle est voulue, mais elle contredit « le corps n'obéit qu'au joueur ». Deux voies : (a) à l'acte I, le cœur ne bouge que sur ordre ; (b) la règle reste et la feuille le
   dit, par exemple : « Le sucre n'arrive pas jusqu'à ton cœur. Dans 2 pouls, il marchera vers le flocon. » **Je propose (b) d'abord**, car (a) change l'équilibre des trois lieux et n'est pas mesurée. Mais (b)
   seule laisse la première réponse à « oui » : si le « non » est exigé à la lettre, il faut (a).
2. **Une Poussée sur une Morsure.** L'interdire à l'écran suffit à réparer D3. L'accepter répondrait à ce que je voulais faire. Je propose de l'interdire maintenant.
3. **Éveil et la fin du Détour** gardent leurs temps morts. Rien dans ce lot ne les visait ; à inscrire en T2.

## 9. Limites

- Navigateur sans tête, rendu logiciel, `vitesse=0` : le temps n'avançait que sur ma demande. Je n'ai pas joué en temps réel, donc pas éprouvé la pression.
- Un agent, sept parties, deux graines par lieu (11 et 23). C'est un avis, pas une statistique.
- J'ai rejoué mes gestes à l'aveugle pour compter les coups. Le rejeu a divergé des parties (visée différente, donc autres épingles) et je l'ai écarté ; les comptes viennent des films. À la graine 23, ce rejeu perd Le détour au
  tic 4490, avec presque les mêmes gestes : un signe que ce lieu pardonne peu, pas une mesure.
- Le texte de la décision 154 n'est pas dans le dépôt : je l'ai lue par ce qu'en citent la tâche et `lot-s1-1.md`.
