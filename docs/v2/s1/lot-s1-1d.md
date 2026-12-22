# Lot S1-1d du sprint S1 : l'écran du ressenti

Cahier du sprint S1 (`docs/v2/s1/SPEC.md`), § 4.3, paire D ; § 3.2 à § 3.5 et § 2.11 (voie a) ; décisions 151 (g), 152 et 153
(d, part de l'écran, et e). Base : `j3` = da4c979. Tout le travail est sur `j3`, essais d'abord (vus échouer), puis code.
Toutes les mesures sont prises **sous charge** : 4 cœurs partagés, `nice -n 19`. Aucune mesure de coût, aucun run de CI.

**En bref.**

| Critère | Verdict | Valeur |
|---|---|---|
| S1-01, retour à l'image qui suit | **tenu** | 55 gestes sur 55, aux six lieux ; 0 geste muet |
| S1-02, effet voulu à 10 s | **tenu** | 0 geste sur 55 sans effet voulu ; 0 parmi les cinq de ressenti.md |
| S1-03, chaque coup a son lieu et sa cause | **tenu** | 11 sur 11, dont 4 prouvés sur trames fabriquées seulement (3, 7, 10, 11) |
| S1-04, aucun geste perdu | **tenu** | essais 17 sur 17 ; les 8 cas du banc |
| S1-05, tout bouton dans la fenêtre | **tenu** | 466 boutons visibles sur 466 dans la fenêtre, 54 relevés, 0 texte coupé |
| S1-06, une seule grandeur de P | **tenu** | 120 pouls sur 120 égaux, 120 pertes dites sur 120 (Carmin, graines 1 à 3) |
| S1-07, aucun mot du code | **tenu** | 0 mot interdit aux six lieux |
| S1-08, plusieurs points | **tenu** | premier pas de B 29 tics (≤ 50) ; « d'abord » 10 sur 10 (≥ 9) |
| S1-09, trait de service | **tenu** | logique et écran : essais verts |

En clair : un geste a toujours une réponse, et un coup reçu dit où et pourquoi. **Personne n'a encore jugé ces écrans** : ni
joueur neuf, ni navigateur autre que Chromium sans tête. Une phrase retenue par le cahier est
fausse et attend une décision : le « 0:30 » de La lampe (§ 6, 1).

## 1. Fait

### 1.1 Ce que le joueur voit de neuf

- **Scalpel du Détour (§ 2.11, voie a).** Avant l'annonce : « Scalpel possible à 6:00 », sans décompte. À l'annonce :
  « Scalpel dans 3:00 ». Sans annonce au coup suivant, la Menace redit « possible ».
- **Trait de service (point 1).** Trait plein du bord le plus proche à l'épingle servie ; pointillé gris et « en attente »
  sinon ; liseré orange et « s'use dans 0:15 » dès 150 tics sans progrès ; chevron sur « d'abord ». L'épingle usée s'efface
  en 0,5 s et le carnet dit laquelle.
- **Économie (point 4).** « Revenu + 31 · Entretien − 13 · Pertes − 2 · Échanges + 1 » ; un seul « P stocké », celui du champ 49 ; « − 6 P
  pourris » ; trésor plein depuis 2 pouls : une ligne ambre, qui ne nomme que les gestes ouverts dans le lieu.
- **Combat (point 5).** « tombe dans N » (N ≤ 3) sur les cellules de contact ; force et tenue en mots ; trait de coupe,
  cicatrice en tirets pendant 6 pouls ; l'aperçu dit qui meurt, l'Humeur et le jeton ; onde après une Poussée.
- **Ruptures (point 6).** Croix et « Rompu ici : <cause> » pendant 3 pouls, même ligne au carnet au même tic ; « affamé 2/3 »
  sur le cœur ; « Passage fermé ici » pour une séparation sans mort.
- **Sites (7), colonie couverte (8), cran (10).** Glyphe permanent, « 7 sur 10 » puis « mûr », flèche de la bulle. Toucher une
  colonie couverte ouvre sa feuille et ne pose aucun Appel. Le cran choisi est « en cours » à l'image qui suit ; sous
  verrou, le refus est écrit et le panneau dit « verrouillé · 4 pouls ».
- **Gestes (§ 3.2).** Le glisser gauche ne bouge plus la vue ; elle suit le bouton du milieu, les flèches et WASD (ZQSD). Un
  glisser raté dit pourquoi. Tab, Maj + Tab, Entrée, Suppr et F servent les épingles ; V change de lentille, B ralentit. Un
  clic sur une bulle la ferme sans traverser.
- **Refus (153 d).** Chacun est écrit à la trame qui suit, avec sa cause et son remède. Une Morsure sans jeton demande quelle
  épingle remplacer.
- **153 (e).** À la souris, un glisser parti à 14 px du corps ou moins part du corps ; l'étiquette « Azur » et son
  anneau sont une cible ; une cellule d'Azur sous le doigt passe avant le corps du joueur.
- **Textes (§ 3.4) et grammaire U1 au Dédale (§ 3.5).** Les réécritures retenues ; la carte de fin dit les marques et le profil.

### 1.2 Les deux compétences

`design:ux-copy` a fixé la forme « ce qui s'est passé, pourquoi, comment réparer » de chaque refus et geste raté.
`design:accessibility-review` a donné quatre corrections : Tab est rendu au navigateur sans épingle ou feuille ouverte (WCAG 2.1.2) ;
Entrée reste au bouton focalisé ; les refus sont en `role="status"` ; une croix de bulle de 24 px au moins, et toute la bulle ferme.

Contrastes, calculés sur le pire fond (blanc, tissu jaune, sombre) : 6,6 au moins partout, pour 4,5 demandés.

| Texte | Blanc | Jaune | Sombre |
|---|---|---|---|
| étiquettes du ressenti | 13,8 | 15,1 | 18,1 |
| alerte (« affamé », « ta cellule tombe ») | 11,5 | 11,9 | 13,4 |
| P pourri | 6,6 | 7,4 | 9,4 |
| trésor plein | 9,3 | 10,4 | 13,2 |
| refus, geste raté | 6,9 | 8,3 | 11,9 |

### 1.3 Fichiers

- Neufs : `src/interface/ressenti.js`, `src/interface/textes/ressenti.js` ; `tools/banc/gestes-s1.mjs`,
  `tools/banc/fenetre-s1.mjs` ; `tools/sondes/ecran-s1.mjs`, `tools/sondes/mutations-s1d.mjs` (fumées dans
  `tests/sondes-s1.test.mjs`) ; essais `gestes-s1` (17), `ressenti-s1` (42), `fenetre-s1` (11), `ecran-s1` (12).
- Touchés : `src/interface/{carnet,controle,ecoute,ecran-j2,gestes,hud,lentilles,rencontres,selection,vue-ecran}.js`,
  `src/interface/textes/{acte1,acte2,eveil,fins}.js`, `src/jeu/{page,principal}.js`, `tools/banc/jalon1.mjs`,
  `tools/verifier-ecran.mjs` (`--fenetre`), les motifs de `mutations-i4` et `mutations-i5d`.
- `src/logique/`, la trame et les données de lieu ne changent pas : les parties d'avant se rejouent telles quelles.

### 1.4 Commits (sur `j3`, après da4c979)

| Essais → code | Contenu |
|---|---|
| 08001bc → 04a32cb | gestes et refus |
| 7d33d9b, 74edf9b → 1796263 | l'écran du ressenti, écrans refondus |
| c434bf6 → ea80100 | retour immédiat, texte d'une bulle |
| 39d2d10 → a626440 | la fenêtre : [Carnet], portrait |
| d815be3 → c2c284a | `verifier-ecran --fenetre` |
| 99ea9f7 → 008cb69 | Lame armée, cœur repu |
| 40809bb, ddb2848 → 5de1ada | bulle et carnet, cicatrice |
| 955a4b6 | banc `gestes-s1` |
| 0e7f80b, 2abe03c, 2d67197 → 1b2f30e | Azur morte, sort à la Menace, passage fermé, P vers le bas |
| 3772b34 → 811bdb8 | portrait : P stocké ; ligne du carnet |
| ac3f9d1 → f7b5d4b | « 8 sur 8 » |
| 8acbb6d → e694371 | étiquette de l'objectif, mutations |
| 9ddb575, 9f4f31c → dd483be | plaque du geste raté, cran de la Retenue |
| 1b66474 → 8d8f4b4 | la bulle hors de l'aperçu et de la réponse d'un geste ; puis sa fumée |

## 2. Les critères portés

### S1-01 et S1-02 : tenus

`nice -n 19 node tools/banc/gestes-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graine 3` (sous charge) :
55 gestes joués (Éveil 17, Le détour 12, Premier contact 10, La lampe 5, Carmin 5, Le dédale 6), 0 non joué.

- S1-01 : 55 sur 55 ont un retour au tic 0 ; 0 sans retour.
- S1-02 : effet voulu au tic 0 pour 41 gestes, au tic 1 pour 14 ; 0 sans effet (0,0 %, pour 5 % au plus). Les cinq de ressenti.md :
  Morsure 1 sur 1, Coupe 2 sur 2, Poussée 2 sur 2, cran 3 sur 3, colonie 2 sur 2.

Le passage précédent avait manqué S1-01 une fois : un cran de la Retenue ne se pressait qu'au tic 1. Les deux passages d'avant
l'avaient laissé passer, un autre texte changeant par hasard. Corrigé (dd483be), et le banc lit maintenant les boutons pressés.

Écarts 9 et 10 de ressenti.md : le glyphe d'un site et sa feuille au premier toucher sont au banc (Carmin et Le dédale) ;
la flèche de la bulle et les marques de la carte de fin sont dans `tests/ressenti-s1.test.mjs`.

### S1-03 : tenu, 11 sur 11

`nice -n 19 node tools/sondes/ecran-s1.mjs --lieux … --graines …` rejoue les parties du Scripté et compare chaque coup de la
logique à ce que l'écran dit dans les 10 tics. Avec
`--lieux eveil,detour,contact,lampe,carmin,dedale --graines 1-1`, code 0 (sous charge) :

| Lieu | Trames | Textes différents | Coups subis | Sans lieu ou sans cause | Mots interdits |
|---|---|---|---|---|---|
| Éveil | 1 001 | 498 | 0 | 0 | 0 |
| Le détour | 6 291 | 1 494 | 2 scalpels, 1 branche déliée | 0 | 0 |
| Premier contact | 3 301 | 1 552 | 0 | 0 | 0 |
| La lampe | 4 501 | 2 032 | 0 | 0 | 0 |
| Carmin | 7 201 | 3 748 | 3 branches déliées | 0 | 0 |
| Le dédale | 5 771 | 2 401 | 2 branches déliées | 0 | 0 |

Au détour, à Premier contact et à Carmin, graines 2 et 3 : 0 coup sans lieu ou sans cause, 0 mot interdit. Les séparations sans mort de
Premier contact (graines 2 et 5) sont dans `tests/ecran-s1.test.mjs`. Les onze événements :


| # | Événement | Lieu et cause à l'écran | Preuve |
|---|---|---|---|
| 1 | branche déliée (Détour) | croix, « Rompu ici : capillaire trop fin » | parties jouées |
| 2 | scalpel | cible cerclée, « Scalpel dans 3:00 », puis « Rompu ici : scalpel » | parties jouées |
| 3 | Azur sans plus une cellule | « Azur est morte ici » | trame fabriquée |
| 4 | tes morts dans une Morsure | aperçu « meurent : 9 à toi · 5 à Azur », « ta cellule tombe dans 2 pouls » | essai et capture |
| 5 | flocon touché | « 5 sur 8 » sur l'épingle | essai et Éveil joué |
| 6 | Manque de Carmin | « P stocké 58 · − 6 P pourris » | parties jouées |
| 7 | raid | « peut lancer un raid », puis « Raid · 0:18 » et pont cerclé | trame fabriquée |
| 8 | La lampe | « Le laborantin t'observe : 8… » | essai et capture |
| 9 | fin du lieu | plus de « Fin datée » | essai et sonde |
| 10 | sort de Carmin sur un cœur | panneau Menace, temps et parade ouverte | trame fabriquée |
| 11 | relais du cœur | « Ton cœur de l'est est mort de faim ici. Celui de l'ouest prend le relais. » | trame fabriquée |

Les événements 3, 7, 10 et 11 n'arrivent pas dans les parties du Scripté : aucun jeu joué ne les a montrés.

### S1-04 : tenu

`node --test tests/gestes-s1.test.mjs` : 17 sur 17. Au banc : glisser au tic 0, parti à côté, hors du lieu, vers la pierre,
au-delà de la portée, Morsure sans Appel libre, clic sur une bulle, Déplacer le cœur hors d'atteinte. Chacun a son effet ou
son refus nommé ; aucun Appel posé par un clic de bulle.

### S1-05 : tenu

`nice -n 19 node tools/verifier-ecran.mjs --fenetre` (six lieux, début, milieu et feuille ouverte, trois tailles, graine 1) :
54 relevés, 466 boutons visibles, **0 manquement**, 0 texte coupé (sous charge). Le nombre de boutons varie d'un passage à l'autre (466 à
479 sur cinq passages), le résultat non. Au fil des 55 gestes du banc : 0 bouton hors de la fenêtre.

### S1-06 : tenu

Même sonde qu'en S1-03, Carmin, graines 1 à 3 : 120 pouls sur 120 où le bandeau, le panneau et le champ 49 disent la même
valeur ; 120 pertes dites sur 120 ; la carte de fin dit la même valeur. Avant : 74 pertes sur 120 à la graine 6, et une carte
sans P stocké.

### S1-07 : tenu

Même sonde : 0 mot interdit. Avant, un mot par lieu (« ronde » sans « sur 4 »), deux à Carmin. La liste est aussi parcourue
sur tous les textes de geste, de refus et du ressenti, et au portrait (Le détour, Carmin, 1 500 tics).

### S1-08 : tenu (rejoué)

`nice -n 19 node tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30` : premier pas de B,
médiane 29 tics. Avec `--dabord` : B avant A 10 sur 10. La part d'écran (« en attente », feuille, double clic, F) est dans
`gestes-s1` et `ressenti-s1`.

### S1-09 : tenu

`node --test tests/pouls-s1.test.mjs tests/dabord-s1.test.mjs` : 11 sur 11 ; l'essai d'écran de `ressenti-s1` (trait plein,
« en attente », liseré à 150 tics) passe.

### Scalpel daté (§ 4.3)

Le détour, Scripté, graines 1 à 5 (`ressenti-s1`) : annonces aux tics 1 799 et 3 599, prélèvements aux tics 3 599 et 5 399 ;
le décompte ne remonte jamais et tombe à ± 1 tic. Le corps laissé seul n'a qu'une annonce sur cinq graines : ailleurs, « possible ».

### Mutations

`nice -n 19 node tools/sondes/mutations-s1d.mjs <copie jetable>` : **40 sur 40 prises** (B1, G1 à G13, X1 à X9, M1, M2, P1 à P4, E1 à
E11), dont les deux que le § 4.3 nomme pour la paire D : la bulle qui laisse passer le clic, le décompte avant l'annonce. G5, G8 et E8
survivaient au premier passage : trois essais ajoutés (8acbb6d).

### Captures, regardées une à une

Dans `docs/v2/s1/captures/` :

- `s1d-eveil-1400-dabord` : trait plein vers les deux épingles, chevron et « d'abord » sur celle de droite, « affamé 1/3 » sur le cœur.
- `s1d-detour-1400-en-attente` : la troisième épingle en pointillé, « en attente », les deux autres servies ; « Scalpel possible à 6:00 ».
- `s1d-detour-1400-refus-verrou` : « Réglage verrouillé : attends la fin du verrou, écrite au panneau Pouls. » entre les panneaux ; « en cours »
  sur Franc, « verrouillé · 4 pouls ».
- `s1d-detour-1400-scalpel` : « Scalpel dans 1:29 » à la Menace, le cercle sur sa cible, le carnet dit la rupture.
- `s1d-contact-1400-apercu-morsure` : « meurent : 9 à toi · 5 à Azur · Humeur − 3 · jeton pris tant qu'elle mord », la bulle au-dessus.
- `s1d-contact-1400-cicatrice` : après la Coupe, l'arc en tirets entre le corps et Azur ; il est pâle.
- `s1d-contact-823-feuille` : panneaux, feuille et bulle sans chevauchement.
- `s1d-carmin-1400-colonie` : la feuille de la colonie couverte, ses trois crans et [Appel] ; aucun Appel posé.
- `s1d-carmin-823-milieu` : « P stocké 58 − 6 P pourris », « 2 sur 10 » et « 5 sur 10 » sur les sites ; le carnet couvre en partie deux flocons.
- `s1d-carmin-369-milieu` : les mêmes grandeurs au portrait, [Carnet] entre Lame et Zoom.
- `s1d-detour-369-milieu` : « Scalpel 1:29 » cerclé, l'étiquette de l'objectif juste au-dessus de la ligne du carnet.

Trois défauts vus sur captures, puis corrigés avec leur essai : la réponse d'un geste raté dans un coin et sans fond, l'étiquette de
l'objectif sous le carnet, une bulle posée sur « meurent : 9 à toi ».

## 3. Essais

### 3.1 Vus en échec

| Commit | Échec vu |
|---|---|
| 08001bc | 14 sur 15 (`gestes-s1`) |
| 7d33d9b | 23 sur 23, module vide |
| 74edf9b | 22 échecs ou modules sans l'export neuf |
| c434bf6 | 3 sur 3 |
| 39d2d10 | 4 sur 4, et l'addition du portrait |
| d815be3 | `verifierFenetre` et les deux bancs n'existent pas |
| 99ea9f7, 40809bb, ddb2848 | 2 sur 2 chacun |
| 0e7f80b, 2abe03c, 2d67197 | 3 sur 3, 11 sur 13, 2 sur 2 |
| 3772b34 | 5 sur 5 |
| ac3f9d1 | « 10 sur 8 » pour « 8 sur 8 » |
| 8acbb6d | 1 (l'étiquette) ; les trois autres sous leur mutation |
| 9ddb575, 9f4f31c | 2 sur 2 chacun |
| 1b66474 | 1 sur 1 : bulle en (265, 568) sur l'aperçu de la Morsure |

L'essai de 1b66474 parcourait aussi le portrait, où aucune bulle n'existe ; 8d8f4b4 le ramène aux deux tailles du paysage. Il échoue
toujours sans le code.

Le code a aussi fait échouer un essai en place : `ecran-allocations`, 108,5 octets par redessin pour 96. Corrigé à 44,5 (a626440).

### 3.2 Refondus, forme d'avant citée dans l'essai

`boutons-u1d`, `carmin-i5`, `carmin-i5b`, `carnet-acte1`, `carnet-acte2`, `chevauchements-u1`, `controle`, `feuilles-acte2`,
`gestes-j1`, `hud`, `hud-acte2`, `hud-j2`, `lexique`, `menace-u1e`, `merci-u1`, `neuf-v1`, `relecture-u1e`, `rencontres-u1`,
`rivale-acte2`, `textes-eveil`, `textes-j2`, `ui-u1`, `verifier-ecran`. Complétés : `ecoute`, `gestes-acte2`, `sondes-s1`. Aucun essai
sauté ni retiré.

### 3.3 Suite complète et vérificateur

Sous charge, au commit 8d8f4b4 (tout le code du lot) :

- `nice -n 19 npm test` : 2 865 essais, 2 858 passent, **7 échouent**, 1 928 s. Six sont ceux de la dette (590, 591, 735, 737, 738 et 2634 :
  coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments »).
- Le septième (2326) était à moi : la fumée de `mutations-s1d` attendait 38 mutations, il y en a 40. Corrigé au commit suivant, qui ne
  touche que ce fichier ; `node --test tests/sondes-s1.test.mjs` : 18 sur 18. **La suite entière n'a pas été relancée après.**
- `npm run verifier` : code 0. Aucun intermittent d'allocation.

## 4. Écarts

1. **« jeton bloqué 3 pouls »** (§ 3.3, point 5) est faux pour une Morsure : le jeton est pris tant qu'elle mord. L'écran le dit
   ainsi.
2. **« tiens-le ou éloigne-le »** (point 9) nomme des gestes fermés à Carmin. L'écran nomme la parade ouverte dans le lieu.
3. **Pris en avance sur T3** : le sort d'une rivale au panneau Menace, sans lequel S1-03 n'a pas 11 sur 11. Le reste du point 9
   attend T3.
4. **La Morsure sans jeton** lève l'épingle choisie, puis ouvre l'aperçu : la logique n'a pas d'échange pour une Morsure.
5. **Glisser au tic 0** : refusé avec « Un instant : le lieu s'ouvre. », non gardé puis rejoué (le § 3.2 laisse les deux).
6. **« pose un jalon avant (Maj) »** est écrit « pose d'abord un Appel plus près » : la Route est en T2.
7. **[Carnet]** est un cinquième bouton de coin ; le § 3.5 en dit quatre au plus.
8. **[D'abord]** n'est pas sur la feuille d'épingle d'Éveil : F et le double clic y servent.
9. **Une ligne de carnet par cause en 30 s, quatre croix au plus** : Le Détour rompt 27 fois par partie (lot S1-1c).
10. **P arrondi vers le bas** : 99,7 P se lisait « 100 » alors que l'examen le refuse.
11. **Le portrait** ne chiffre plus le surplus de l'addition, faute de place.
12. **« Morsure − 2 »** (point 4) se lit « Pertes » et « Échanges » : le bilan partage une Morsure entre les deux (`modele.md`), et la trame n'a pas de terme à elle.

## 5. Non fait

- Appel au clavier (C), anneau d'ordres, Route, frise : T2. **Un joueur au clavier seul ne peut donc pas poser d'Appel.**
- Moisson, examen et marge de Carmin, « prochain au plus tôt » : T3.

## 6. Au directeur

1. **La lampe : « tiens le flocon riche 0:30 » est faux.** C'est le texte retenu au § 3.4, et l'écran l'écrit. Mais l'objectif du lieu n'a
   pas de durée (`{type: 'tenir', gisement: 3, apres: 4320, toucher: 6}`) : le lieu est gagné dès que le flocon est tenu après
   7:12, une fois le flocon caché touché. Mon avis : ôter « 0:30 » du texte et garder la règle.
2. **Séparation sans mort** (déjà au lot S1-1c). L'écran dit « Passage fermé ici » sans nommer Azur. La cause 7 proposée
   permettrait « fermé par Azur ». Mon avis : l'ajouter en T2.
3. **Quatre boutons de coin au plus, ou cinq ?** [Carnet] couvrait l'Économie ou l'Objectif ; il est passé au coin. Mon avis :
   accepter cinq, puis revoir avec l'anneau d'ordres de T2.
4. **Cicatrices et croix nombreuses.** Après une coupe, plusieurs « Rompu ici : capillaire trop fin » se posent côte à côte. À
   juger par le joueur neuf avant de regrouper.

## 7. Limites

- Une graine par lieu au banc des gestes et à S1-05 ; des automates, aucun joueur humain, aucun lecteur d'écran essayé.
- Le retour immédiat est prouvé pour les gestes du banc, pas pour toutes les commandes de l'acte II (vouer, Sphincter, Troc).
- L'événement 5 ne se dit que sous une épingle. Un flocon touché par le corps seul n'a que « Flocons tenus : k sur 3 ».
- Au portrait du Détour, l'anneau de l'objectif barre « en attente ». À Carmin, la ligne du carnet peut couvrir en partie un flocon.
- Au détour en 1400 × 966, une bulle écartée par un refus touche de quelques pixels le bas de la Menace, plus haute que sa place.
- Après une Poussée sur une épingle « d'abord », les deux étiquettes se couvrent un pouls. Au panneau Pouls de La lampe, « Curiosité 2 » en
  attente remplit sa case à ras.
- La bulle évite l'aperçu et la réponse d'un geste ; rien ne l'écarte encore d'une feuille ouverte.
- Les traces d'avant une reprise de sauvegarde (croix, cicatrices) ne sont pas relues.
- `placerRessenti` alloue à chaque redessin, sous le seuil de J1-21 (`ecran-allocations` passe).
- « affamé 2/3 » suit la logique : la marche annoncée n'a lieu que 20 fois sur 53 (contre-épreuve S1-1c, m2).
