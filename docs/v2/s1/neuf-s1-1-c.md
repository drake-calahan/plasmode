# Joueur neuf du lot S1-1, troisième passage (version en ligne au 24/12, avant les décisions 160 et 162)

Quatre parties : Éveil 11 (gagnée, 1:52), Le détour 11 (gagnée, 10:29), Premier contact 11 (gagnée, 4:38, Dévorer), Premier contact 12 (gagnée, 5:55, Épargner).

**Ce que je savais avant de jouer.** Je n'étais pas tout à fait neuf : ma consigne m'avait déjà donné les mots « Azur, une adversaire », « Appel », « morsure », « coupe », « faim », « un cœur qui marche seul après une annonce claire ». À Premier contact 12, je savais déjà gagner grâce à la partie 11. Les points 1 à 3 ont été écrits avant d'ouvrir releve.jsonl, journal.jsonl et le code. Le carnet n'a pas été retouché.

Les captures citées sont dans `captures/neuf-s1-1-c/`, sous le nom `<lieu>_<numéro>_<sujet>.jpg`. Les heures sont celles du temps écoulé.

---

## 1. Verbatim

### Ce que je ressens
- Éveil : c'est facile et joli. Je glisse, ça pousse, je gagne en deux minutes. Je n'ai pas compris le quart des mots, mais ça ne m'a pas gêné.
- Le détour : le cercle rouge « Le scalpel coupera ici dans 2:59 » est la meilleure chose du jeu. Je sais où, quand, et quoi faire. J'ai eu un vrai plaisir quand la coupe est tombée et que mon corps a tenu par l'autre côté.
- Premier contact : au début c'est tendu et bien. Puis ça devient confus. Au contact d'Azur, six étiquettes se recouvrent et je ne sais plus qui mord qui. J'ai passé la moitié de la partie à me battre à la porte, pour finir par comprendre que son flocon se vidait tout seul. J'ai gagné, mais les deux fois j'ai eu l'impression d'avoir gagné à côté de ce que je faisais.

### Ce que je n'ai pas compris
- « S », « Tronc », « Étoile », « Fourche », « Humeur », « Vigilance », « Profil », « cœur remplaçable ».
- La Poussée. L'écran me répète « Trésor plein : dépense-le (Poussée) ». Je l'ai fait plusieurs fois : mon trésor tombe à zéro, une étiquette dit « 0 S », et presque jamais je ne vois mon bras avancer.
- Qui mord qui. « 3 cellules mordues, toutes à toi », « 7 cellules mordues, dont 5 à toi » : est-ce le prix de ma morsure, ou une attaque d'Azur ?
- Pourquoi ma force est passée de 26 à −7 contre elle.
- « Coupe d'Azur dans 5 s » : six annonces en deux parties, jamais un effet que j'aie pu voir. Je ne sais pas si elle rate, si je l'ai évitée, ni comment l'éviter.
- La barre jaune sous l'objectif : elle avance, elle recule, je n'ai jamais su ce qu'elle mesure.
- Pourquoi mon trésor reste à 11 pendant 35 secondes quand l'écran annonce +8 à +10 S par pouls.

### Ce que j'aurais voulu faire et n'ai pas pu
- Voir combien il restait dans le flocon d'Azur. C'est LA donnée qui décide de la partie ; je ne l'ai trouvée qu'à 5:35 de la seconde partie, en survolant le flocon par hasard. Au doigt, sur un téléphone, je ne l'aurais jamais eue.
- Couper à la porte quand je veux : « Trop loin pour couper » alors que le trait touche presque mon corps. Je ne vois pas la zone permise.
- Entrer dans son cercle. Ni l'Appel, ni la Poussée, ni la Morsure ne m'y ont fait entrer.
- Appeler « le flocon » et pas « l'endroit où je croyais le flocon ».
- Voir mon propre nombre de cellules à côté du sien.

---

## 2. Deux questions

**Une partie de mon corps a-t-elle bougé sans que je l'aie demandé ? OUI.**
- Le cœur, annoncé (à compter à part) : Premier contact 11 à 0:50 (`contact-11_019`) et 4:16 (`contact-11_182`) ; Premier contact 12 à 0:58 (`contact-12_010`) et 4:46 (`contact-12_153`). Annonces claires, avec une flèche.
- Le cœur, NON annoncé dans ce sens : Premier contact 12, de 2:00 à 2:21. La flèche « Ton cœur → ce qui te nourrit » montre la droite, et le rond recule vers la gauche, vers mon flocon de départ (`contact-12_030`, puis `contact-12_049`, même cadrage). Rien ne l'explique.
- Le cœur, annoncé et pas parti : Premier contact 12 à 4:16, « il part dans 1 pouls » (`contact-12_125`). À 4:27 il n'a pas bougé (`contact-12_143`), à 4:33 on me dit « dans 2 pouls » (`contact-12_145`).

**Un Appel a-t-il été refusé, perdu ou posé ailleurs que là où je visais, sans que je sache pourquoi ? OUI.**
- Le détour 11, vers 3:00 : Appel à gauche du flocon riche, posé (`detour-11_044`), disparu dix secondes plus tard (`detour-11_045`). Je ne sais toujours pas pourquoi.
- Premier contact 11, 2:27 : « Ton corps y est déjà : vise un endroit qu'il n'a pas atteint », alors que j'avais visé un sol nu (`contact-11_064`).
- Premier contact 11, 3:02 : un coup de Lame est devenu un Appel sous Azur, et l'Appel que je voulais, vers le flocon du haut, n'existe pas (`contact-11_112`).
- Premier contact 11, 3:12 : Appel vers (945,425) jamais apparu, sans message (`contact-11_121`). J'ai compris trente secondes plus tard : une feuille était ouverte, le premier toucher ne fait que la fermer.
- À part, cause comprise mais visée trahie, dans les quatre parties : l'Appel posé sur l'odeur vise le sol, et le vrai flocon apparaît à côté (`eveil-11_019`, `detour-11_062`, `contact-12_155`).

---

## 3. Tous les coups subis

« Cause sue » dit ce que je croyais savoir en jouant, avant toute vérification. Un « non » veut dire que je n'avais pas de cause ou que je n'en étais pas sûr. Les pertes que je me suis infligées en confirmant un aperçu chiffré (Lame, Morsure) sont listées à part.

| N° | Partie | Moment | Coup | Où | Pourquoi, selon moi | Cause sue |
|---|---|---|---|---|---|---|
| D1 | Détour 11 | 1:10 | Bras qui « s'use dans 0:14 », « Veine en déclin » | bras droit | l'épingle 2 passe d'abord, rien ne vient à la 1 | oui |
| D2 | Détour 11 | 2:40 | Flocon « vide », revenu +30 → +22 | flocon de départ | il est épuisé | oui |
| D3 | Détour 11 | 2:50 | « meurent : 2 à toi » à la Poussée | bras vers le flocon riche | je ne sais pas pourquoi pousser tue | non |
| D4 | Détour 11 | 3:50 | Faim : revenu négatif, « Ton cœur ne reçoit rien » | tout le corps | deux flocons presque vides | oui |
| D5 | Détour 11 | 6:00 | Coupe du scalpel | à droite du cœur | annoncée, avec le cercle | oui |
| D6 | Détour 11 | 7:12 | Les deux bras maigrissent | les deux côtés de la boucle | Pouls Calme ne garde qu'un chemin | oui |
| D7 | Détour 11 | 9:00 | Seconde coupe du scalpel | à gauche | annoncée | oui |
| D8 | Détour 11 | 9:30 | Chemin rompu, « 1 corps délié » | bras gauche, entre le flocon vide et le bas | il ne portait plus rien depuis la coupe | oui |
| A1 | Contact 11 | 0:50 | Le cœur part | départ → centre | il suit la nourriture, annoncé | oui |
| A2 | Contact 11 | 2:08 | « 3 cellules mordues, toutes à toi » | flocon du centre | je croyais mordre ; je ne sais pas ce qui a changé | non |
| A3 | Contact 11 | 2:33 | « Passage fermé ici », pince du bas détachée | base de la pince du bas | Azur a mordu la base | oui |
| A4 | Contact 11 | 2:46 | Flocon « vide », revenu à +2 | flocon de départ | épuisé | oui |
| A5 | Contact 11 | 2:46 | « Coupe d'Azur dans 6 s » | étiquette au milieu du tas | ni lieu ni effet connus | non |
| A6 | Contact 11 | 3:12 | « Passage fermé » une seconde fois, corps délié | même pince | je ne sais pas ce qui l'a refermé | non |
| A7 | Contact 11 | 3:18 | « Coupe d'Azur dans 5 s » | près du flocon du centre | ni lieu ni effet connus | non |
| A8 | Contact 11 | 3:47 | « ta cellule tombe dans 3 pouls » | bras à la porte du cercle | pas de cause sûre | non |
| A9 | Contact 11 | 4:03 | « 2 cellules mordues, toutes à toi », ma force −7 | bras à la porte | peut-être mon trésor vidé par la Poussée, pas sûr | non |
| A10 | Contact 11 | 4:16 | Le cœur part | vers la droite | il suit la nourriture, annoncé | oui |
| A11 | Contact 11 | 4:21 | « Coupe d'Azur dans 5 s » | pas de trou vu | aucune idée | non |
| B1 | Contact 12 | 0:58 | Le cœur part | départ → centre | annoncé | oui |
| B2 | Contact 12 | 2:05 | « Passage fermé ici » | sous le flocon du centre | Azur a mordu là | oui |
| B3 | Contact 12 | 2:21 | Le cœur recule à gauche | près du flocon de départ | je ne comprends pas | non |
| B4 | Contact 12 | 2:49 | Flocon « vide » | flocon de départ | épuisé | oui |
| B5 | Contact 12 | 3:03 | Azur mord la racine de mon bras du bas | sous le centre | elle est repassée par un nouveau fil | oui |
| B6 | Contact 12 | 3:53 | « 7 cellules mordues, dont 5 à toi » | porte du cercle | elle ou ma vieille morsure ? | non |
| B7 | Contact 12 | 4:04 | « ta cellule tombe dans 3 pouls » | porte du cercle | pas de cause sûre | non |
| B8 | Contact 12 | 4:04 | « Coupe d'Azur dans 5 s » | bras du bas (638,517) | sans effet vu, je ne sais pas pourquoi | non |
| B9 | Contact 12 | 4:11 | Bras qui « s'use dans 0:05 », Appel épuisé | porte du cercle | Azur bouche la porte (« rien n'y mène ») | oui |
| B10 | Contact 12 | 4:16 | Le cœur « part dans 1 pouls » et ne part pas | départ | je ne sais pas | non |
| B11 | Contact 12 | 4:27 | Solde négatif, revenu 33 → 25 | tout le corps | pas compris | non |
| B12 | Contact 12 | 4:46 | Le cœur part | départ → centre | annoncé, avec une flèche | oui |
| B13 | Contact 12 | 5:07 | « Coupe d'Azur dans 4 s » | bras du bas (688,626) | sans effet vu | non |
| B14 | Contact 12 | 5:31 | « 2 cellules mordues » | porte du cercle | on se touche ; à qui sont les deux, je ne sais pas | non |
| B15 | Contact 12 | 5:40 | « Coupe d'Azur dans 2 s » | bras du bas, même point | sans effet vu | non |

Éveil 11 : aucun coup subi.

**Total avant vérification : 34 coups, 17 causes que je croyais savoir, soit 50 %.**
Par partie : Le détour 11, 7 sur 8 (88 %) ; Premier contact 11, 4 sur 11 (36 %) ; Premier contact 12, 6 sur 15 (40 %). Les deux Premier contact ensemble : 10 sur 26 (38 %).

**Pertes voulues, hors total :** Premier contact 11, Morsure à 1:53 (« 1 à toi ») ; Premier contact 12, Lame à 2:05 (1), 3:08 (3), 4:00 (2), 4:40 (3), 5:31 (1), Morsure à 4:22 (3).

---

## 4. Vérification contre les faits

**Méthode.** Après les parties et après les points 1 à 3, j'ai ouvert releve.jsonl, journal.jsonl et le code joué (`4cf15a4`). J'ai rejoué mes gestes dans une page neuve pour récupérer le journal des commandes, puis rejoué ces commandes sous Node, avec le moteur du jeu. Mes cellules tombent juste partout : 277 secondes comparées sur Premier contact 11, 355 sur Premier contact 12, 629 sur Le détour 11, aucun écart. Deux réserves pour Premier contact 12 : le rejeu en page divergeait à 4:27 (un Appel tombé une case à côté) et j'ai corrigé ce point à la main ; la coordonnée de ma Lame de 5:31 a été retrouvée par recherche, et le total d'Azur s'écarte ensuite d'au plus 4 cellules.

### Premier contact 11 : l'enchaînement réel
- Azur part sur un seul flocon, celui de son cercle : 520 S. Elle a 13 cellules dessus toute la partie et **n'en touche jamais un autre**. Son cœur reste entre (88,57) et (92,57), sur ce flocon ou à son bord.
- Je tiens le haut gauche à 0:54, le centre à 1:35, le haut droit à 3:09, le bas à 4:35. Mon départ est épuisé à 2:41.
- Contact à 1:45. Je perds 13 cellules au contact dans toute la partie : 5 près du centre (1:51 à 2:10), 8 à la porte (3:51 à 4:06). Azur n'a jamais lancé de Morsure : c'est l'usure ordinaire du contact.
- Ma Lame de 3:32 tue 4 cellules et en délie 24.
- Azur annonce 4 coupes (2:45, 3:16, 3:48, 4:19). Les 4 sont refusées à l'échéance, « aucun jeton ». Je n'avais pas noté celle de 3:48.
- Son flocon s'épuise à 4:30,9. Elle est à merci à 4:36,1. Je la dévore à 4:37.

**« Comment on bat Azur » : confirmé.** La règle est bien celle-là : aucune de ses cellules sur un flocon non vide pendant six pas de suite. Il manque une seconde voie, que l'écran ne dit pas : presser une voisine de son cœur plus fort qu'elle ne tient. En revanche « je la mords et je la tranche pour qu'elle n'en atteigne pas d'autre » n'était pas nécessaire (voir plus bas).

**« Pourquoi ma partie s'est terminée ainsi » : confirmé.** Le centre à 1:35, la Lame à 3:32, le haut vers 3:07, le flocon vide à 4:31, le compteur de 0 à 6 : tout est juste, à deux secondes près. « Il s'est vidé tout seul » est juste. À « je ne sais pas si mes morsures ont accéléré ça », je n'ai pas de réponse propre : retirer la Morsure du rejeu décale les épingles suivantes et fait échouer d'autres ordres.

### Premier contact 12 : l'enchaînement réel
- Même histoire : 520 S sous Azur, 13 cellules dessus, jamais un autre flocon. Son cœur reste entre (90,57) et (92,57) **toute la partie**.
- Je tiens le centre à 1:02, le haut droit à 1:57, le bas à 2:40, le haut gauche à 5:23.
- Son flocon baisse de 2,1 S par seconde jusqu'à 2:05, puis de 1,1 à 1,2 après ma première Lame : une Azur plus petite mange moins vite. Il reste 111 S à 4:00, 48 à 5:00, 5,5 à 5:40, rien à 5:48,9. À merci à 5:54,1, épargnée à 5:55,1.
- Mes six Lames tuent 34 cellules d'Azur (2, 3, 4, 10, 9, 6) et **aucune à moi** sur le coup.
- Azur annonce 4 coupes (4:02, 4:33, 5:04, 5:35), toutes refusées « aucun jeton ». Elle ne lance aucune Morsure. Je ne perds que 3 cellules au contact.

**« Comment on bat Azur » : juste sur la règle, faux sur un point.** J'ai écrit : « Ce n'est pas la séparer de son cœur qui compte : je l'ai fait à 4:04 ». C'est faux. Son cœur était sur son flocon, dans le cercle. J'ai pris l'anneau bleu « Azur » pour son cœur ; il marque seulement la cellule visible la plus proche du centre de ce que je vois d'elle. Et « la recouper dès qu'elle en sort » n'est pas « le moyen qui a marché ».

**« Pourquoi ma partie s'est terminée ainsi » : juste sur la fin, faux sur mes coupes.** Le flocon vide à 5:49 et la merci à 5:55 sont exacts. « Vers 3:25 » est trop tard : je tenais les trois flocons dès 2:40. « Je crois que mes coupes ont servi à l'empêcher d'en atteindre un autre » est contredit : sans aucune Lame, elle n'en atteint pas non plus et tombe 25 secondes plus tôt.

### Et si je n'avais pas fait ces gestes ? (simulé sous Node, pas joué)

| Variante | Graine 11 : à merci | Graine 12 : à merci |
|---|---|---|
| Ma partie | 4:36 | 5:54 |
| Sans aucune Lame | 4:29 | 5:29 |
| Sans aucune Poussée | 4:37 | 5:53 |
| Mes deux premiers Appels, puis plus rien | **4:17** | **4:20** |
| Mon premier Appel seul | 4:18 | jamais, perdu |
| Aucun geste | jamais, perdu | jamais, perdu |

Deux Appels posés dans la première minute, puis attendre et cliquer Épargner : gagné à 4:22 dans les deux graines, plus vite que moi. J'ai essayé deux Appels simples au départ (centre et haut gauche) sur les graines 1 à 20 : Azur finit à ma merci 18 fois sur 20, le plus souvent entre 4:04 et 4:30. Tout ce que j'ai vécu comme « le combat » (Lame, Morsure, Poussée, la porte) n'a rien accéléré, et la Lame a retardé la fin.

### Les causes que je croyais savoir

| N° | Ce que je croyais | Ce qui s'est passé | Verdict |
|---|---|---|---|
| D1 | l'épingle 2 passe d'abord | je la lève, l'épingle 1 est servie dans la seconde | juste |
| D2 | flocon épuisé | épuisé à 2:21 | juste |
| D4 | deux flocons presque vides | ils ne donnent plus rien à 14 et 21 S | juste |
| D5, D7 | coupes du scalpel annoncées | 5:59,9 et 8:59,9, 3 cellules chacune | juste (2) |
| D6 | le Pouls Calme ne garde qu'un chemin | les deux flocons du bas étaient épuisés à 6:22 et 6:29 ; en Franc ou en Calme, mon corps fond pareil (200 contre 198 cellules à 8:00) | **faux** |
| D8 | chemin fondu, plus rien n'y passait | rupture par maigreur, à 9:02 et non 9:30 | juste |
| A1, A10 | le cœur suit la nourriture | oui ; à 0:50 il part vers le haut, pas vers le centre | juste (2) |
| A3 | Azur a mordu la base | séparation sans aucune cellule morte | **faux** |
| A4 | flocon épuisé | épuisé à 2:41 | juste |
| B1, B12 | le cœur suit la nourriture | oui | juste (2) |
| B2 | Azur a mordu là | une seule cellule déliée, aucune morte | **faux** |
| B4 | flocon épuisé | épuisé à 2:44 | juste |
| B5 | Azur mord la racine de mon bras | aucune cellule perdue au contact à cet endroit | **faux** |
| B9 | Azur bouche la porte | en partie : la cicatrice de ma propre Lame y interdisait aussi toute naissance jusqu'à 4:35, moi compris | **faux** (incomplet) |

**5 causes sur 17 étaient fausses.** Quatre d'entre elles viennent de Premier contact, et trois sont la même erreur : j'ai vu une morsure d'Azur là où il n'y en avait pas.

**Causes vraiment sues : 12 sur 34, soit 35 %.** Le détour 11 : 6 sur 8. Premier contact 11 : 3 sur 11. Premier contact 12 : 3 sur 15. Les deux Premier contact ensemble : **6 sur 26, soit 23 %**, et ce sont seulement des cœurs qui marchent et des flocons vides. Aucun coup venu du contact avec Azur n'a été compris. J'ai aussi manqué deux annonces de coupe et trois séparations (3:18, 3:24, 3:27 à la graine 11), hors de ce total.

### Les « non » du tableau, après lecture

| N° | Cause réelle |
|---|---|
| A2, A8, A9, B6, B7, B14 | usure du contact, des deux côtés à la fois ; Azur ne « mord » pas. Ma force vient de la nourriture présente dans mes cellules au contact |
| A5, A7, A11, B8, B13, B15 | coupes refusées, « aucun jeton » ; les 5 cellules perdues à 4:20 (graine 11) sont mortes de maigreur au bout de mon bras |
| A6 | séparation sans mort au contact ; deux cellules maigres meurent au même instant, cause probable |
| B3 | la branche du haut où marchait mon cœur a fondu ; il est revenu prendre celle du bas |
| B10 | ma Poussée avait vidé le trésor, d'où l'annonce ; le trésor est remonté et l'annonce est tombée sans le dire |
| D3, B11 | non établi |

**Limites.** Les variantes sont des simulations, avec le moteur du jeu mais sans l'écran. Je n'ai pas trouvé pourquoi le Trésor est resté à 11 pendant 35 secondes à la graine 12.

---

## 5. Les défauts, du plus grave au moins grave

**Graves : ils m'ont fait croire quelque chose de faux, ou caché ce qui décide de la partie**

1. **« Coupe d'Azur dans N s » n'arrive jamais.** 8 annonces en deux parties, 8 refus « aucun jeton », aucun message. `contact-11_122`, `contact-11_200`, `contact-12_119`, `contact-12_158`. *Reproduire* : tenir le centre et regarder la carte à partir de 2:45 (graine 11) ou 4:02 (graine 12). *Attendu* : une coupe qui tombe, ou « Azur renonce ». Une menace qui n'arrive jamais apprend à ignorer les menaces.
2. **Ce qui reste dans le flocon d'Azur décide de la partie, et l'écran ne le montre pas.** Il faut survoler le flocon, une fois révélé : je l'ai fait par hasard à 5:35. La carte de fin ne dit pas non plus pourquoi elle était à ma merci. `contact-12_179`, `contact-12_189`, `contact-11_208`. *Reproduire* : jouer sans survoler. *Attendu* : le reste affiché sur le flocon ou dans l'objectif, et « son flocon s'est vidé » sur la carte de fin.
3. **Le combat que l'écran met en avant ne sert pas, et la Lame retarde la victoire.** Deux Appels suffisent (point 4). `contact-12_073`, `contact-12_173`. *Reproduire* : graine 11, Appels en (49,58) et (29,35) au départ, attendre 4:17, Épargner (simulé, à vérifier en page). *Attendu* : que mes gestes contre Azur comptent, ou que l'écran me dise qu'attendre suffit.
4. **L'anneau bleu « Azur » passe pour son cœur.** Il se déplace avec ce que je vois d'elle ; la phrase de fin « Elle s'est arrêtée au bord du cœur bleu » m'a confirmé dans l'erreur. `contact-12_114`, `contact-12_189`. *Reproduire* : trancher à la porte, anneau dehors ; le compteur reste à 0/6. *Attendu* : une légende, ou un signe distinct pour le vrai cœur.
5. **On ne sait pas qui mord qui.** « 7 cellules mordues, dont 5 à toi » et « Passage fermé ici » se lisent comme une attaque d'Azur, qui n'a jamais mordu. « Meurent : 2 à toi » dans l'aperçu de la Lame se lit comme une coupe de mon corps, alors que la carte de fin dit « gagné sans couper ton corps ». `contact-11_048`, `contact-11_067`, `contact-12_031`, `contact-12_104`, `contact-12_112`. *Reproduire* : rester au contact une minute. *Attendu* : « le contact use », et « Azur te barre le passage ».
6. **Des Appels disparaissent sans un mot.** Une feuille est ouverte, ou la Lame est rangée : le premier toucher est avalé, et un trait de Lame est devenu un Appel. `contact-11_112`, `contact-11_121`, `detour-11_044` puis `detour-11_045`. *Reproduire* : ouvrir une feuille, toucher le sol. *Attendu* : l'Appel posé, ou un message.
7. **L'Appel posé sur l'odeur vise le sol, pas le flocon.** Le bras passe à côté quand le flocon apparaît ; vu dans les quatre parties. `eveil-11_019`, `detour-11_062`, `contact-12_155`. *Reproduire* : appeler au milieu d'une tache floue. *Attendu* : que l'Appel glisse sur le flocon révélé.
8. **« Trésor plein : dépense-le (Poussée) » conseille un geste sans effet visible.** Le trésor est versé au cœur, parfois à cinquante cellules du bras poussé ; l'étiquette dit « 0 S ». `contact-12_092`. *Reproduire* : pousser une épingle loin du cœur. *Attendu* : voir où va le trésor, ou un aperçu « ton cœur est trop loin ».

**Moyens : ils m'ont fait perdre du temps ou douter**

9. **La cicatrice de la Lame me bloque aussi.** Rien ne pousse à 3 cellules pendant 36 s, moi compris ; le grand rond pointillé n'est expliqué nulle part. `contact-12_126`. *Reproduire* : trancher à la porte, puis y envoyer un bras. *Attendu* : le dire dans l'aperçu.
10. **« Trop loin pour couper » sans montrer la zone permise.** Le message rouge couvre l'endroit et dit « La Lame reste armée » alors que le bouton est revenu à « Lame ». `contact-11_106`, `contact-12_129`, `contact-12_134`. *Reproduire* : trancher à 10 px de son corps. *Attendu* : la zone éclairée quand la Lame est armée.
11. **Annonces du cœur fausses ou incomplètes.** « Il part dans 1 pouls » à 4:16, il ne part qu'à 4:46 ; de 2:00 à 2:21 il recule alors que la flèche montre l'avant. `contact-12_125`, `contact-12_143`, `contact-12_030`, `contact-12_049`. *Reproduire* : pousser tout le trésor, attendre un pouls. *Attendu* : « finalement il reste ».
12. **« Elle relie 0 gisement » alors que le compteur reste à 0/6.** `contact-12_134`. *Reproduire* : armer la Lame sur le morceau d'Azur dans le cercle. *Attendu* : un texte qui ne contredit pas l'objectif, et « flocon » plutôt que « gisement ».
13. **« Pas encore de contact » alors que les corps se touchent**, et que l'aperçu de la Morsure compte des morts. `contact-12_094`. *Reproduire* : ouvrir la feuille d'Azur à la porte, vers 3:31. *Attendu* : la même réponse aux deux endroits.
14. **La barre jaune n'est pas expliquée.** Elle mêle les pertes d'Azur, le siège et l'humeur ; à 0:30 elle est à 15 % sans que j'aie rien fait. `contact-12_006`. *Attendu* : une légende, ou l'enlever.
15. **« Ton corps y est déjà » sur un sol nu.** `contact-11_064`. *Reproduire* : graine 11, à 2:20, appeler deux fois en (61,60). *Attendu* : montrer quel endroit est déjà pris.
16. **« Elle prépare : Appel » sur la feuille, « Coupe d'Azur dans 5 s » sur la carte**, au même instant. `contact-12_116`. *Attendu* : une seule réponse.
17. **Étiquettes les unes sur les autres au contact ; flocon et épingle cachés sous le panneau Objectif.** `contact-11_077`, `contact-11_118`, `contact-12_155`. *Reproduire* : appeler vers le haut gauche. *Attendu* : un panneau qui s'écarte.
18. **Pouls et Lentille ne sont jamais signalés.** La Lentille montre pourtant le reste des flocons, l'information du défaut 2. `detour-11_054`, `detour-11_105`. *Attendu* : une phrase la première fois qu'ils servent.

**Mineurs**

19. « Ta cellule la plus proche est à Infinity cellules » (`contact-12_179`) : la phrase ne prévoit pas un flocon hors d'atteinte. Au même endroit, « pas tenu » veut dire « pas tenu par toi ».
20. « Temps arrêté : choisis » à côté de « encore 0:18 » (`contact-12_184`) ; Humeur « de −10 à +3 » contre « + 12 » (`contact-12_186`).
21. « Aucun Appel : ton corps attend » pendant un remplacement (`contact-12_086`) ; « Aucun Appel libre : lève une épingle » juste après une levée (`contact-11_099`).
22. « Touche une épingle pour la lever » ouvre une feuille (`detour-11_010`) ; le même toucher sur Azur ouvre sa feuille ou pose un Appel (`contact-11_050`) ; survoler son bras affiche « Hors de ton corps » (`eveil-11_023`) ; le départ du glisser ne choisit pas le bras (`detour-11_076`).
23. Mon nombre de cellules n'est affiché nulle part, alors que celui d'Azur l'est. « Tronc », « Étoile », « Humeur », « Vigilance », « cœur remplaçable » ne sont pas expliqués.

**Ce qui marche, à garder.** Le cercle du scalpel et son compte à rebours ; « il reste un trou de 5 cellules » (`detour-11_082`) ; « l'épingle 2 passe d'abord » (`detour-11_019`) ; les aperçus chiffrés avant Lame et Morsure ; la flèche du cœur (`contact-12_153`) ; « Ton Appel vers l'est s'est épuisé : rien n'y mène » (`contact-12_126`) ; « Elle est sans flocon (2/6) » (`contact-12_183`).

---

## 6. Verdict : PAS COMPRIS

| Condition | Résultat |
|---|---|
| Dire comment on bat Azur, dans les deux parties | oui pour la règle ; à la graine 12, une phrase fausse (le cœur) et un moyen faux (la recouper) |
| Dire pourquoi la partie s'est terminée ainsi | oui à la graine 11 ; à la graine 12, la fin est juste, le rôle de mes coupes est faux |
| Connaître la vraie cause d'au moins 80 % des coups | **non : 35 %** (23 % à Premier contact) |
| Les deux réponses du point 2 sont « non » | **non : deux fois « oui »**, même en mettant à part les départs de cœur annoncés |

**Ce qui est acquis.** Le but. J'ai su dire dans les deux parties qu'il faut la laisser six secondes sans flocon plein, et que c'est son flocon vidé qui a tout décidé. Le changement de phrase « Elle est sans flocon (2/6) » est ce qui me l'a appris.

**Ce qui manque.** Comprendre le contact : qui use qui, ce que coupe une coupe, ce que fait une Poussée, où est son cœur. Voir la donnée qui décide, le reste de son flocon. Et savoir qu'attendre suffisait : j'ai gagné deux fois en croyant me battre, alors que mes coups de Lame me retardaient.

---

## 7. Suites données (écrit par l'équipe, pas par le joueur neuf)

| Défaut | Suite |
|---|---|
| 1 (coupe annoncée qui n'arrive jamais), 16 | décision 162 (a, f) : Azur garde l'Appel de ce qu'elle annonce ; une annonce finit par « Coupe d'Azur parée » |
| 2 (le reste de ses flocons) | décision 162 (e) : « Son cœur mange : encore N S », puis « Azur a faim », puis le compte des 6 s ; la carte de fin dit la cause (160) |
| 3 (attendre suffit, la Lame retarde) | décision 162 : attendre gagne 1 fois sur 20 au lieu de 18 ; prendre ses flocons, trancher et presser gagnent chacun plus d'une fois sur deux |
| 4, 12 (où est son cœur) | décision 162 (e) : l'anneau est sur son cœur dès qu'il est vu ; l'aperçu de la Lame dit « Cette coupe affame Azur » quand c'est vrai |
| 5 (qui mord qui) | décision 162 (f) : « usées au contact » hors d'une Morsure |
| 6 (Appels disparus) | décision 160 |
| 7 (l'Appel sur une odeur) | décision 161 (k) : il suit le flocon révélé ; tranche 2 |
| 8, 9, 10, 13, 17, 18, 19 à 23 | tranche 2 (décisions 158, 160 e et 161) |
| 11 (annonces du cœur) | tranche 2, avec l'ordre « Déplacer le cœur » |
| 14 (la barre jaune) | décision 160 : elle ne montre plus que le siège |
| 15 (« ton corps y est déjà » sur un sol nu) | tranche 2 |
