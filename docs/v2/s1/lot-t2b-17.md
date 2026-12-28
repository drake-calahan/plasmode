# Lot T2b-17 : le doigt obtient ce qu'il touche

Décisions 240 (c), 244, 245 (c) et 249 (b), § 0.122, § 0.126, § 0.127 et § 0.131 du cahier. Une seule règle change, celle de [Relier] sans Appel libre (§ 5), dans un commit à part. Tout le reste est à l'écran.

**Verdict.**
- **[Relier] sans Appel libre ne fait perdre personne** : 995 parties gagnées avant, 1 018 après, sur 1 200 (§ 5).
- **Poussée et reprise d'une épingle, du premier coup** : 86 et 88 % pour la Poussée, 92 et 94 % pour la reprise, à 390 et à 823, avec 8 px d'erreur ; borne 80 %. Avant : 20, 34, 50 et 60 % (§ 1).
- **Aucun ordre ne part plus souvent à une autre cible.** La feuille d'une autre épingle s'ouvre moins souvent qu'avant : 23 fois au lieu de 40 à 390, sur 2 418 touchers (§ 1).
- **« Relier » sans aucun ordre dit toujours pourquoi** : 34, 48 et 97 fois à 1400, 823 et 390, toutes avec leur phrase (§ 1).
- **Nos outils touchent pour de vrai** : appui, appui long, glissement, pincement (§ 2).
- **Les cinq points de 245 (c)** sont tenus, et ce que les pages au vrai doigt ont montré en plus (§§ 3 et 4).

## 1. La loupe ne s'ouvre que si elle a quelque chose à demander (240 c)

**Le relevé d'abord.** À 390 de large, huit pixels d'erreur, le doigt sur la tête d'une épingle à lui : la loupe s'ouvrait 39 fois sur 100. Elle hésitait entre l'épingle et le corps d'Azur dessous (429 loupes sur 953), entre l'épingle et une structure, entre son cœur et sa propre structure (1 268 fois). Son premier choix était le bon à chaque fois, sauf entre deux épingles : là, une fois sur deux. Le reste, la feuille ouverte l'offre déjà, en puces.

**La règle.** La loupe s'ouvre quand deux choses proches donnent des ordres différents : deux épingles de deux cases, une épingle à lui et une d'Azur. Son cœur et la goutte d'une de ses épingles s'ouvrent du premier toucher ; le reste est en puces dans la feuille.

Premier contact, graines 501 à 520, 40 parties pour les gestes, 60 pour les touchers, 8 px d'erreur, du premier coup :

| | 390, avant | 390, après | 823, avant | 823, après |
|---|---|---|---|---|
| Poussée, par la tête de l'épingle | 20 % | **86 %** | 34 % | **88 %** |
| reprise d'une épingle | 50 % | **93 %** | 60 % | **94 %** |
| la tête d'une épingle ouvre sa feuille | 61 % | 95 % | 63 % | 97 % |
| sa case | 51 % | 91 % | 56 % | 93 % |
| son cœur | 29 % | 96 % | 53 % | 97 % |

- À 1400 rien ne bouge : 98 % avant, 99 % après pour la tête.
- **La coupe et la parade restent à 100 sur 100**, aux trois tailles, à 0 et à 8 px (504 traits, 373 parades).
- **La mauvaise épingle**, au premier toucher ou au second, dans la loupe : 40 puis 23 fois à 390, 25 puis 15 à 823, 42 puis 27 à 1400.
- **Un écart, à dire** : au seul premier toucher d'une reprise, une autre épingle répond 5 fois au lieu de 4 à 390, 3 au lieu de 2 à 823, sur 429. Avant, la loupe s'ouvrait à cet instant.
- Au Détour et à La lampe (24 parties chacun) : reprise à 390, 57 puis 97 % et 85 puis 94 %. Poussée à 390 : au Détour 28 sur 163 puis 43 sur 51 ; à La lampe 44 sur 80 puis **47 sur 62, 76 %**, sous la borne, qui parlait de Premier contact. Les 15 qui manquent sont la loupe entre deux épingles de deux cases, celle qu'on veut garder. Le nombre de Poussées essayées baisse d'une version à l'autre : la partie que joue l'automate a changé, le compte avant et après ne porte pas sur les mêmes instants.
- **Relier** : 34, 48 et 97 paires de touchers sans ordre (avant : 43, 53, 111), chacune avec sa phrase, et les deux bras touchés portent « 1 » et « 2 ».

**Vu, pas corrigé** : deux épingles à deux cases voisines. Dans la loupe, la tête de l'une ouvre parfois l'autre, 28 à 33 fois sur 175. La même chose avant ce lot.

## 2. L'outil touche pour de vrai

`tools/conteneur.mjs` envoyait des événements de souris en mode tactile. Il envoie maintenant de vrais touchers : appui, appui long, glissement, pincement. Les pages du § 6 ont été jouées avec lui.

## 3. Les cinq points de 245 (c)

| demandé | ce que fait l'écran |
|---|---|
| toucher son cœur ouvre sa feuille | du premier toucher, sans loupe ; sa structure est une puce de la feuille |
| l'appui long lit et ne choisit jamais | sur tous les boutons de l'écran : il écrit ce que fait le bouton (« Fermer : pour presser, un toucher bref. »). La souris et le clavier pressent comme avant |
| le revenu se ferme en retouchant sa case | oui ; d'une autre feuille, la case l'ouvre |
| un choix fait à l'arrêt se reprend | rien ne part tant que le jeu est arrêté. Le dernier choix part à la reprise ; revenu au réglage d'avant, rien ne part |
| la fin du verrou est écrite où l'écran l'annonce | dans le refus, en secondes, les mêmes qu'au panneau, et elles baissent |

Et de 240 (c) : à la Lame, un trait tracé à travers les ciseaux d'Azur pare, dans les deux sens. Si le cœur d'Azur arrête la Lame d'un bout, la coupe part de l'autre. 746 sur 746 sans erreur du doigt (736 avant), 94 à 96 % à 8 px (89 avant).

## 4. Trouvé en jouant au vrai doigt

- **Glisser la vue, une feuille ouverte** : la feuille se ferme et la vue suit, du même geste. Avant, il en fallait deux.
- **Au téléphone, son cœur se cachait sous un bouton flottant.** La carte glisse au plus court pour l'en sortir, en moins d'un quart de seconde. Jamais sous le doigt, ni pendant une feuille, une question, un aperçu ou un ordre armé ; jamais si le joueur l'a mis lui-même hors de l'écran.
- **« Aucun Appel » couvrait les boutons.** Il s'écrit dessous. Il se tait quand une feuille, une question ou la ligne du carnet se lit au même endroit, et quand il n'y a plus rien à envoyer.
- **Le panneau du revenu, au téléphone du dédale**, prend la hauteur de ce qu'il dit, au-dessus des boutons, sur le disque.
- **« Coupe ici » passait sous les quatre coins** de ce que la phrase du bas désigne (227). Il s'écrit à côté.
- **La flèche de la sortie** ne se pose plus sur les puces ni sur le stock de l'acte II.
- **Quatre puces** à une feuille : l'épingle d'Azur garde la sienne.
- **La tige d'un signe barrait la bulle** d'une croix ouverte. Elle attend que la feuille se ferme.

**Vu, pas corrigé** : la carte de lecture de l'appui long se pose sur l'OBJECTIF à 390, et sur la flèche de la sortie à 823, tant que le doigt reste posé. Déjà ainsi avant ce lot.

## 5. [Relier] sans Appel libre (249 b)

Commit à part, 3a84ecf6, qui se retire seul.

**La règle.** Sans Appel libre, [Relier] prend celui d'une épingle du joueur posée sur la part qu'il recoud, la plus proche du milieu du passage. L'aperçu le dit avant de confirmer : « Relier : l'Appel 1 recoud ce bras. », puis « L'Appel 1 quitte sa cible : le passage tient tant qu'il y reste. »

- **« Posée sur la part »** : la cible est au-delà de la coupe, mesurée comme « Bras coupé » la mesure. Pas la branche qu'elle sert : à l'instant de la plainte (graine 6018, assaut, tic 1855), elle partait d'un reste de deux cellules, et n'aurait rien donné.
- **Quelles épingles** : gisement, étendue, Route, Tenir. Jamais une Morsure.
- **Aucun verrou.** L'Appel change de travail, il ne se libère pas.
- **S'il n'y en a aucune sur la part** mais que d'autres sont posées ailleurs, la question « Remplacer quelle épingle ? » reste, comme avant.
- **S'il n'y a que des Morsures**, [Relier] est gris et le dit : « Tes trois Appels mordent : lève une Morsure. »
- Le numéro cité est celui que l'épingle porte sur la carte au même instant, et il se montre tant que la bulle le cite.

**La mesure.** Par paires, 200 graines jamais lues (3901 à 4100), une seule lecture, au lieu servi alors (celui d'avant 253). La règle était écrite avant d'ouvrir : aucun plan n'y perd (p < 0,05), et le total ne baisse pas. **Tenue.**

| gagnées sur 200 | avant | après | paires |
|---|---|---|---|
| assaut | 134 | **148** | +24 −10, p 0,024 |
| raid | 179 | 186 | +11 −4, p 0,12 |
| trancher | 119 | 121 | +14 −12 |
| vivres | 167 | 167 | +8 −8 |
| `ordres` | 196 | 196 | +0 −0 |
| `complet` | 200 | 200 | +0 −0 |
| **ensemble** | 995 | **1 018** | +57 −34 |

- [Relier] sans Appel libre : 1 892 demandes avant, aucune acceptée. Après : 1 607, dont **1 060 acceptées**, deux sur trois. Les autres n'ont aucune épingle posée sur la part.
- La lecture d'essai, 60 graines (501 à 560), disait la même chose : +22 −8.
- Relevé : [le jugement](releves/249-jugement.jsonl).

## 6. Vu sur la vraie page

Premier contact, Le dédale, aux trois tailles, au vrai doigt à 390 : console vide partout. Images dans le dossier du projet, `travail/t2b17/`.

## 7. Les essais, les mutations

- Trois fichiers neufs, vus échouer avant leur code : `doigt-240` (11 essais), `boutons-245` (11), `recoudre-249` (15). `sondes-t2b17` relit les sondes et les bornes.
- **Essais changés, forme d'avant citée** : J2-56 (la vue suit le doigt, une feuille ouverte), J1-17, 190 (h), S1-18, 157 (a), 220 (d) et I7 (son cœur s'ouvre sans loupe). Les parties des automates d'écran ont changé avec la loupe : dix essais relus, leur nombre d'avant cité.
- `tools/sondes/mutations-t2b17.mjs` : **61 sur 61 prises**. Une avait survécu au dernier passage (B9, le chemin du cœur jamais dit tenu) : un essai neuf la prend. `tools/sondes/mutations-249.mjs` : **36 sur 36 prises**.
- Quinze mutations d'autres lots dont le texte ou l'essai a changé, rejouées, prises : 155 D6b ; s1d C5 et G13 ; s1e T6 ; s1f C3 ; s2c1 W7 ; T2b-1b C3 et C9 ; T2b-7 J5, J6 et J8 ; T2b-9 B5 ; T2b-12 H6 ; T3-1 L4 et T9. J8 avait survécu : la nouvelle règle de la loupe avait vidé son essai, un cas de plus la prend.
- Relevés : [la loupe](releves/t2b17-loupe.jsonl), [le doigt](releves/t2b17-doigt.jsonl), [mutations](releves/t2b17-mutations.jsonl), [mutations de 249 b](releves/249-mutations.jsonl).
