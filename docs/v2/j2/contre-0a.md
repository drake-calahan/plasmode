# Contre-épreuve du lot 0a, troisième passage (08/12, soir)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b,
R et E. Les contre-épreuves précédentes sont aux commits f832813, 9e80aca et 589ea01 ; celle-ci les remplace.

- Branche jugée : j2-corps à **b96daae**. Commits jugés : `git log 589ea01..b96daae`, 17 commits sans fusion, de
  c1c6027 à b96daae.
- Copie propre : `git worktree add --detach /tmp/contre-j2-0a b96daae`. Deux autres copies jetables ont servi :
  - `/tmp/contre-j2-0a-bis`, pour rejouer chaque commit d'essais sur le code de son parent ;
  - `/tmp/contre-j2-0a-mut`, pour les mutations ; chaque fichier y est remis en place par `git checkout` après l'essai.
- Méthode : celle du § 7.1. Chaque chiffre ci-dessous vient d'une commande lancée pour cette contre-épreuve. Les
  scripts sont dans le scratchpad de la session (`c0a3/`) :
  - `muter.sh` applique une mutation par `perl`, vérifie que le fichier a changé, lance les essais, remet le fichier ;
  - `toutes.sh`, puis une seconde salve, donnent les 15 mutations du tableau plus bas ;
  - `trame-chauffe.mjs` compare octet pour octet les trames de deux parties identiques dans un même processus (la
    première porte la chauffe des structures de trame.js, la seconde non) ;
  - `c0a3-debits.mjs` compare, à chaque fin de pouls d'Éveil (journal j1-01-g1, 3 000 tics), le débit lu dans
    `fiche.reste` (ceffa9e) à l'ancienne somme sur les cellules du gisement ;
  - `budget.sh` lance alloc.mjs et desopt.mjs sur les scènes contact et duelMiroir.
- **Toutes les mesures sont sous charge** : machine cloud à 4 cœurs partagés, `nice -n 19`, charge relevée de 1,2 à 6,7
  par `uptime`. Aucun temps ci-dessous n'a valeur de verdict.

## Verdict : **renvoyé**

Ce passage tient ce qu'il annonce. Son rapport est exact sur chaque chiffre que j'ai rejoué : la suite donne les mêmes
18 échecs, J2-42 les mêmes valeurs, le budget d'allocation est tenu et le biais vaut 99 sur 200. Les essais neufs ont
été commis avant leur code et vus en échec, ou ce sont des gardiens que mes mutations font tomber. Les 15 mutations que
j'ai jouées sont toutes prises.

Le lot n'est pourtant pas rendu, pour trois raisons :

1. **`npm test` échoue sur 18 essais**, dont 14 hors de la dette (décision 31).
   - Le pavage centré (c8c7827), Choix de ce passage, en fait échouer 4 : le cœur repu, J1-04a à trois organismes,
     tresor-croissance, et la dette (a), qui était verte juste avant lui.
   - Le J1 régresse toujours : le journal de J1-01, la sauvegarde du J1 et J1-04a.
2. **Des critères portés restent manqués** : J2-01 c, J2-01 d, J2-02 a, J2-06 (deux seuils) et J2-43 b (la
   désoptimisation). L'auteur le dit et renvoie chacun au directeur. Je reproduis chaque échec.
3. **Trois tâches restent ouvertes** :
   - la décision 45 : l'aperçu de Rétracter au champ 29 et le d_r par pouls ;
   - l'essai de J2-13 au tic qui suit une mort par contact ;
   - le défaut 8 de la contre-épreuve d'avant (J2-05 incomplet).

Je ne trouve aucun défaut neuf du modèle dans ce passage.

## Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `nice -n 19 node --test --test-reporter=spec "tests/**/*.test.mjs"` (5 min 9 s sous charge) | 1 071 essais : 1 053 réussis, **18 échecs**, 0 sauté, 0 à faire, 0 annulé. Ce sont les 18 noms du rapport de l'auteur. |
| Vérificateur | `npm run verifier` | « vérification : 159 fichiers, syntaxe correcte » |
| Fichiers du lot, un par un | `nice -n 19 node --test tests/<f>.test.mjs` | Réussis sur le total : contact 19/21 (J2-01 c et d rouges) ; ordre 20/20 ; poussee 6/6 ; rendre 9/11 (J2-06) ; coupe-etrangere 9/9 ; coeur-tue 7/7 ; traiter 11/11 ; humeur 5/5 ; territoire 6/6 ; matiere-acte1 9/9 ; trame-j2 10/10 ; commandes-j2 5/5 ; jumelle 6/7 (versionEtat 1) ; frontiere 14/14 ; accus-flux 4/4 ; pavage 15/15 ; morsure 4/4. |
| J2-02 a | `node tools/percee.mjs --json` | 0 percée sur 20 (force 0, souche 2, paroi 1) |
| J2-42 | `nice -n 19 node tools/puits-seuil.mjs --graines 1-20 --tics 6000` | Le plus grand \|écart[S]\| vaut 1,188e-10 S, la moyenne −9,594e-12 S, et aucune partie ne dépasse 0,1 S. Ce sont les chiffres de l'auteur. |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` | contact : 9 160 octets, puis 10 888 au second lancer, pour un seuil de 18 732 : **tenu**, 0 ramassage. duelMiroir : 1 096 octets pour un seuil de 16 484 : **tenu**, 0 ramassage. |
| J2-43 b, désoptimisations | `nice -n 19 node tools/desopt.mjs --scene contact\|duelMiroir --tics 6000` | contact : 0. duelMiroir : **3**, deux fois sur deux : `ecrireStructures` vers les tics 1 800 et 3 100, `etapeObjectifs` vers le tic 5 000. |
| Biais (décision 44) | `nice -n 19 node tools/biais-position.mjs --graines 1-50`, puis `51-125` et `126-200` | 0,46 [0,33 ; 0,596] ; 0,5067 [0,396 ; 0,617] ; 0,5067 [0,396 ; 0,617]. Soit 23 + 38 + 38 = **99/200 = 0,495**, le chiffre de l'auteur. |
| Trame : chauffe des structures | `node c0a3/trame-chauffe.mjs <copie> duelMiroir\|contact 3`. Une trace posée dans la copie bis montre que la chauffe a bien lieu. | 0 octet différent sur 3 trames, dans les deux scènes : la chauffe ne touche pas la trame. |
| Débits des gisements (ceffa9e) | `node c0a3-debits.mjs <copie -mut instrumentée>` | 254 fins de pouls de gisement comparées, écart maximal **0** : la lecture de `fiche.reste` égale l'ancienne somme. |
| Attribution des échecs neufs | Les essais en cause rejoués à 0277494, c8c7827, ba75051 et b96daae (copie bis) | Le cœur repu, J1-04a à trois organismes et tresor-croissance sont verts à 0277494 et rouges dès c8c7827 (le pavage centré). La dette (a) aussi : verte à 0277494, rouge à c8c7827. |

## Verdict par critère

| Critère (§ 7.2 et décisions 43 à 46) | Verdict | Constat |
|---|---|---|
| J2-01 a, b, e, f, souche touchée, reprise | tenu | Verts. |
| Morsure par numéro d'organisme (essai gardien neuf) | tenu | Vert. Ma mutation « Morsure-souche » le fait échouer, avec l'essai du couloir de morsure.test : l'épingle y est comparée à la souche au lieu du numéro. |
| J2-01 c | **non reproduit** | 0 cellule perdue en 10 pouls, pour un seuil de 10. Au directeur (décision 43). |
| J2-01 d | **non reproduit** | Le tronc perd 2 cellules (cédé : 0,771). Au directeur. |
| J2-02 a | **non reproduit** | 0 percée sur 20. Au directeur. |
| J2-02 b, fonction de relevé | tenu | Code inchangé depuis 589ea01 ; ses essais de contact.test sont verts. |
| J2-04 a, b | tenu | ordre.test : 20 sur 20. |
| J2-05 | tenu en partie | 6 essais verts, dont les deux neufs du cœur tué pendant la Poussée : ils échouaient à 589ea01 (2 sur 6). Mes mutations « reste perdu » et « rang » les font échouer chacune. Deux assertions restent sans essai (défaut 8 de la contre-épreuve d'avant) : le puits rallumé sur un cœur repu, et l'épingle d'Azur posée 60 tics avant. |
| J2-06 : refus, branche, `rendue` | tenu | Verts. |
| J2-06 : part rendue 0,760 et résorption 0,570 | **non reproduit** | 0,74468 et 0,50172. Les seuils du cahier sont en conflit : au directeur. Aucun seuil n'est recalé. |
| J2-08 a à g | tenu | Verts. L'essai neuf « reprise entre deux coupes » est pris par la mutation E1 (le verrou rangé dans `monde.travail`). |
| J2-08 h | tenu | Vert. La fixation (Azur de souche 2) ne retire rien : ma mutation « H-brèche » (brecheE jamais posé) le fait échouer. |
| J2-09 | tenu | coeur-tue : 7 sur 7. |
| J2-10 a à d | tenu | traiter : 11 sur 11. L'essai neuf de la merci sur l'état figé est pris par la mutation O (la merci évaluée après les morts). La mutation S (pression nette inversée) en fait échouer 4. |
| J2-11 a, b | tenu | humeur : 5 sur 5. L'essai neuf est pris par la mutation O1 (le retour placé avant les pertes du pouls). |
| J2-13, invariant et lignes | tenu | matiere-acte1 : 9 sur 9. Ma mutation d'ordre « Or-credit » fait échouer 18 essais de matière, dont les 6 de J2-13. |
| J2-13, au tic qui suit une mort par contact | **non reproduit** | Toujours aucun essai : l'auteur le dit, et `grep "mort par contact" tests/` ne trouve rien. |
| Compteurs `accusFlux` (J2-23, J2-24) | tenu | accus-flux : 4 sur 4. Ils échouaient 4 sur 4 à 1314023, avant fe98a8d. Les mutations « Flux-issue » et « Etat-prelev » sont prises. |
| J2-42 | tenu (publication) | Reproduit au chiffre près. L'écart reste sous 0,1 S : aucune variante n'est due. |
| J2-43 a, sur les scènes | tenu | Inchangé depuis 589ea01. |
| J2-43 b, allocation | tenu | Tenu sur les deux scènes ; l'essai 52ecf38 aussi. Avant le code, à c8c7827, je mesure 401 416 octets sur contact : l'essai y était rouge. Réserve (défaut 7) : sur duelMiroir, la fenêtre mesurée est en partie un monde vide. |
| J2-43 b, désoptimisations | **non reproduit** | 3 sur duelMiroir, deux fois sur deux. À dd4709a, avant bf66170, j'en compte 5 : la chauffe en a retiré deux. Au directeur. |
| J2-43 f | non vérifiable | La mesure est à faire hors charge, au banc. |
| J2-44 | tenu | trame-j2, commandes-j2 et frontiere sont verts. jumelle n'échoue que sur la sauvegarde de versionEtat 1. |
| Décision 44 : pavage symétrique | tenu (la règle), **Choix au directeur** | La forme centrée n'est pas celle que décrit la décision, qui pave depuis chaque bord. pavage.test : 15 sur 15. L'essai neuf 0277494 échouait à f836394 (1 sur 15). Ma mutation « Pav-centre » (bandes non décalées) fait échouer 8 cas. |
| Décision 44 : p avant et après, sur 200 parties | tenu | Après : 99/200 = 0,495, reproduit tranche par tranche. Avant (ccbe6de) : 114/200, chiffre de l'auteur au passage précédent, que je n'ai pas rejoué ici. |
| Décision 44 : critères du J1 rejoués | **non reproduit** | Le journal de J1-01 et la sauvegarde de versionEtat 1 ne se rejouent plus à l'identique. J1-04a à trois organismes est rouge. |
| Décision 45 : aperçu de Rétracter au champ 29, d_r par pouls | **non reproduit** | Non faits. La ligne Éclaireuse de branchements.test reste rouge. |
| `npm test` : au plus les quatre essais de la dette | **non reproduit** | 14 échecs hors de la dette. |
| `npm run verifier` | tenu | Passe. |
| Essais écrits d'abord et vus en échec | tenu, avec réserve | Voir le tableau suivant. Deux réserves : 49cc23d (etat.test) est commis après son code, et 0277494 change la scène d'un essai de frontiere qui était rouge. |

## Les essais précèdent-ils le code ?

Chaque commit d'essais est rejoué dans la copie bis, sur le code de son parent.

| Commit d'essais | Essais lancés | Sur le code d'avant | Commit du code |
|---|---|---|---|
| c1c6027 | poussee, traiter, humeur, coupe-etrangere, contact (Morsure) | poussee : 2 sur 6 en échec. Les autres sont des gardiens, verts : traiter 11, humeur 5, coupe-etrangere 9, Morsure 1. Chacun est pris par sa mutation (O, O1, E1, Morsure-souche). | f836394 |
| 0277494 | pavage, frontiere (souches neutres) | pavage : 1 sur 15 en échec. frontiere : vert sur la scène en miroir ; l'ancien essai était rouge à 589ea01. | c8c7827 |
| 52ecf38 | perf-j2 (allocation J2-43 b) | alloc.mjs à c8c7827 : 401 416 octets sur contact, seuil manqué | 305deff, ceffa9e, 1314023, ba75051 |
| 0e661a6 | accus-flux | 4 sur 4 en échec (à 1314023) | fe98a8d |
| 452f220 | perf-j2 (désoptimisation) | desopt.mjs à dd4709a : 5 sur duelMiroir | bf66170, 6d7d9fe (toujours rouge) |
| 49cc23d | etat (« scène de tous les champs », rendu plus strict) | Rouge à 0e661a6, vert à fe98a8d, mais commis **après** fe98a8d | — |

## Mutations

Chaque mutation est appliquée dans la copie `-mut` à b96daae. L'essai est lancé, puis le fichier est remis en place.

| # | Genre | Mutation | Essais qui échouent |
|---|---|---|---|
| S-debits | **signe (à moi)** | lieux/regle.js, `debits` : `avant - r` devient `r - avant` | regle-lieu « débit du dernier pouls et tenu de chaque gisement » |
| Or-credit | **ordre (à moi)** | transport.js : `crediterTresor` appelé avant `T.credit[0] = q` | 18 essais, dont J2-13 (6), J1-04a, l'identité du transport, le recalcul, la matière, J1-27 (2), le trésor à deux nutriments et le cœur repu |
| D-accus | **oubli d'état déclaré (à moi)** | corps.js : `accusFlux` porté par le prototype de `etatJ2`, hors des clés copiées | jumelle « état déclaré neuf » et jumelle « copierDans n'alloue rien » (plus versionEtat 1, déjà rouge) |
| O | ordre (refaite) | contact.js : `evaluerMercis` après les morts du pas | traiter « la merci se lit sur l'état figé » |
| O1 | ordre (refaite) | humeur.js : le retour de fin de ronde avant les pertes du pouls | humeur « fin de ronde … depuis H = 0 » |
| E1 | état (refaite) | coupe.js : `derniereCoupe` rangé dans `monde.travail` | coupe-etrangere « reprise entre deux coupes » |
| S | signe (refaite) | traiter.js : pression nette inversée | traiter, 4 essais |
| Pou-reste-perdu | correction f836394 | coeur.js : le reste de la Poussée n'est pas versé au sol | poussee « le cœur meurt pendant la Poussée » |
| Pou-rang | correction f836394 | coeur.js : la ligne ne suit pas le rang de son cœur | poussee « un cœur de rang plus petit meurt » |
| Pav-centre | essai refondu (pavage) | pointes.js : bandes non décalées de la moitié du reste | pavage, 8 cas |
| Front-rivale | essai refondu (frontiere) | rivale.js : `deciderRivale` rend 1 pour une non-rivale | frontiere « chaque souche rend sa valeur neutre » |
| H-brèche | essai refondu (J2-08 h) | coupe.js : `brecheE` jamais posé | J2-08 h |
| Etat-prelev | essai refondu (etat) | coeur.js : le prélèvement n'avance plus | etat « scène de tous les champs », accus-flux (2) |
| Flux-issue | correction fe98a8d | coeur.js : `fluxOuvert` rend toujours 1 | accus-flux « rien ne se compte après l'issue » |
| Morsure-souche | gardien c1c6027 | intention.js : l'épingle comparée à la souche du propriétaire | contact « Morsure par la commande mordre … souche 2 ou 3 », le couloir de morsure.test (plus J2-01 c et d, déjà rouges) |

Les 15 mutations sont prises.

## Lecture du diff (589ea01..b96daae, src/ et tools/ ; 12 fichiers, +195 −45)

- **Déterminisme.**
  - Le code neuf n'utilise ni `Math.random` ni `Date`.
  - La chauffe de trame.js (`chaufferStructures`) tient un drapeau de module, posé une fois par processus. La sonde
    `trame-chauffe.mjs` montre qu'elle ne change aucun octet de la trame. C'est un état de module hors du monde, sans
    effet sur la partie, mais il mérite d'être noté.
  - `debits` lit désormais `fiche.reste`, que l'étape « gisements » recompte au même tic. La sonde le montre égal à
    l'ancienne somme (écart 0 sur 254 fins de pouls).
  - Le pavage centré ne calcule qu'en entiers. `nombreBlocsAxe` dimensionne le transport.
- **Allocations.**
  - `monde.travail.credit`, un Float64Array de 2 posé à l'installation, remplace les nombres passés en argument.
  - `prendreTrame` rend un objet par tampon, réutilisé. J'ai lu les appelants (`principal.js`, `mesure.js`,
    `partie-peau.js` et les outils) : aucun ne garde une prise au-delà de son `rendreTrame`.
  - 8·μ est calculé en place dans veines.js. À la lecture, c'est la même règle que `huitiemes` (alea.js).
- **État caché.**
  - `accusFlux` est dans `etatJ2`, qui est déclaré. Ma mutation D-accus montre qu'il est gardé.
  - Le reste de la Poussée qui tombe au sol passe par `cumul.detritus` et `richesse`. Les deux essais de la Poussée
    tiennent la matière à 1e-12.
- **Tests affaiblis.**
  - Aucun seuil n'est recalé : J2-06 garde 0,760 et 0,570, J2-01 c garde 10, J2-43 b garde 16 384 + 100 + 1 024.
  - Aucun essai n'est retiré, sauté ou renommé.
  - Trois fixations changent :
    - l'aide `scene` de coupe-etrangere (option `souche`, défaut inchangé) ;
    - l'aide de traiter (`mFront`, dont le défaut vaut `mAzur`) ;
    - frontiere, jouée sur la scène contact en miroir.

    Mes mutations H-brèche et Front-rivale montrent que ces essais mordent encore. frontiere passe parce que
    l'organisme 2 n'y est plus une rivale, et non parce que rivale.js serait redevenue une souche : c'est au directeur
    de le confirmer.
- **Règles.**
  - Le reste d'une Poussée dont le cœur est tué tombe au sol avec le trésor : Choix de l'auteur, au directeur.
  - Le pavage centré n'est pas la forme décrite par la décision 44 : Choix, au directeur.
  - La Morsure vise un numéro d'organisme. Le refus du défaut 6 de la contre-épreuve d'avant repose sur la table du
    § 3.4 (« une cellule vivante de l'organisme cible »), et il est fondé : ma sonde d'alors passait la souche comme
    cible. La tournure du § 3.10.1 (« qui vise cette souche ») reste à corriger par le directeur.
  - expression.js (lot E) est touché d'une ligne, comme le nomme le § 7.2, tâche 8. L'auteur le dit.

## Défauts

1. **Bloquant. `npm test` échoue hors de la dette (décision 31, § 8).**
   - Reproduction : la suite donne 18 échecs. Quatre sont de la dette, de (a) à (d). Voici les 14 autres :
     - le journal de J1-01 ;
     - la décision 45, ligne de l'Éclaireuse ;
     - le cœur repu ;
     - J2-01 c et J2-01 d ;
     - la coupe de tronc contournée ;
     - le délié de la contre-épreuve ;
     - l'exploration clairsemée ;
     - restaurerPartie, versionEtat 1 ;
     - J1-04a à trois organismes ;
     - J2-43 b (la désoptimisation) ;
     - J2-06 (deux essais) ;
     - tresor-croissance.
   - Le pavage centré (c8c7827) fait échouer le cœur repu, J1-04a à trois organismes et tresor-croissance, et fait
     repasser la dette (a) au rouge. Ces quatre essais sont verts à 0277494 et rouges à c8c7827.
   - Attendu : au plus les quatre essais de la dette, et aucun critère du J1 qui régresse (§ 8). À défaut, un arbitrage
     écrit du directeur sur le pavage et les données figées.
2. **Majeur. Contact : J2-01 c, J2-01 d et J2-02 a manqués.**
   - Reproduction : `npm test` (0 cellule perdue, puis un tronc qui perd 2 cellules) ; `node tools/percee.mjs --json`
     (0 percée sur 20).
   - Attendu : ces assertions, ou l'arbitrage de la décision 43.
3. **Majeur. J2-06 : deux seuils manqués** (0,74468 pour 0,760 ; 0,50172 pour 0,570).
   - Reproduction : `node --test tests/rendre.test.mjs`.
   - Attendu : l'arbitrage du conflit de seuils du cahier.
4. **Majeur. J2-43 b : trois désoptimisations sur duelMiroir après le 1 000e tic.**
   - Reproduction : `nice -n 19 node tools/desopt.mjs --scene duelMiroir --tics 6000`, deux fois sur deux.
     `ecrireStructures` est désoptimisée aux tics 1 800 et 3 100, `etapeObjectifs` au tic 5 000.
   - Attendu : aucune désoptimisation, ou l'arbitrage que propose l'auteur (garder le budget d'allocation tenu, traiter
     la désoptimisation au passage suivant).
5. **Majeur. Restes non faits.**
   - Lesquels :
     - la décision 45 : l'aperçu de Rétracter au champ 29 et le d_r par pouls ;
     - l'essai de J2-13 au tic qui suit une mort par contact ;
     - les deux assertions de J2-05 sans essai (défaut 8 de la contre-épreuve d'avant).
   - Reproduction : le rapport de l'auteur les range dans « Restent à faire ». `grep "mort par contact" tests/` ne
     trouve rien, et la ligne Éclaireuse de branchements.test est rouge.
   - Attendu : faits, ou reportés par écrit.
6. **Mineur. Un essai commis après son code.** 49cc23d (etat.test, rendu plus strict) suit fe98a8d. Il est rouge à
   0e661a6 et vert à fe98a8d, donc il mord. Mais l'historique ne le montre pas vu en échec avant le code.
7. **Mineur. La mesure d'allocation de duelMiroir porte en partie sur un monde vide.**
   - Constat : la seconde mesure de `alloc.mjs --scene duelMiroir` n'a ni naissance ni mort, avec « de 0 à 98
     cellules ». Le corps du joueur est mort vers le tic 5 000, et le budget y est tenu sans effort.
   - Attendu : le dire au rapport, ou mesurer sur une scène dont le corps vit pendant toute la fenêtre.

## Au directeur

1. **Pavage (décision 44).**
   - La forme centrée, Choix de ce passage, donne 99/200 = 0,495 [0,426 ; 0,564]. Je reproduis ce chiffre.
   - Elle guérit cinq essais et en fait échouer quatre, dont la dette (a).
   - Le journal j1-01-g1 et la sauvegarde de versionEtat 1 restent rouges sous l'une et l'autre forme.
   - L'auteur propose de garder la forme centrée, de réenregistrer les données figées et de confier chaque essai à
     graine fixe à son lot. Je n'ai rien contre, mais il faut votre décision écrite.
2. **Décision 43** (J2-01 c, J2-01 d, J2-02 a) et **J2-06** : rien n'a changé, à trancher avec la grille et les seuils.
3. **J2-43 b** : l'allocation est tenue, la désoptimisation non. L'auteur propose de garder la chauffe sans piste
   confirmée et de traiter la désoptimisation au passage suivant : il faut votre accord.
4. **Choix de ce passage** :
   - le reste de la Poussée tombe au sol à la mort de son cœur ;
   - le pavage prend la forme centrée ;
   - frontiere est jouée sur la scène en miroir.
5. **Morsure** : la cible est un numéro d'organisme (§ 3.4). Je retire mon défaut 6 du passage d'avant, qui reposait
   sur une sonde passant la souche. Reste à corriger la tournure du § 3.10.1.
6. **Proposition.**
   - Après vos arbitrages 1 à 3, renvoyer le lot pour les restes du défaut 5.
   - Puis une contre-épreuve courte, qui rejoue la suite, les 15 mutations ci-dessus et `desopt.mjs`.
