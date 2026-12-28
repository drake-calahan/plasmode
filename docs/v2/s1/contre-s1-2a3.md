# Contre-épreuve de la tâche S1-2a3 : un Relier tient, un cœur affamé va où on lui dit

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2a3. Tête éprouvée : `j3` = 0084620c, dix-sept commits après 1cba65ad. Copie propre :
`/tmp/contre-s1-2a3` ; l'historique et les mutations se jouent dans une seconde copie jetable. Tout est joué **sous charge** (4 cœurs partagés,
`nice -n 19`) ; aucun temps n'est jugé.

**Verdict : renvoyé, pour un seul point.** Le critère « un cœur pressé et affamé se dégage en 6 s, 8 fois sur 10 » (164 g) est manqué : 58 sur 77,
75,3 %. L'auteur l'a mesuré juste et l'a dit ; la décision 165 (e), écrite depuis, en donne le remède et le confie aux corrections de cette tâche.
**Tout le reste est reproduit**, chiffre pour chiffre. Aucun défaut bloquant ; un majeur (D1), cinq mineurs (m1 à m5).

## 1. Critère par critère

« Identique » : mes lignes et celles du relevé publié sont les mêmes, durées ôtées.

| Critère | Valeur rejouée | Relevé | Verdict |
|---|---|---|---|
| (f) passage ouvert 90 s après la jonction, 8 sur 10 | **45 sur 49** (Détour 39 sur 40, Premier contact 6 sur 9) | Détour identique ; Contact : m3 | tenu |
| (f) coupure sans parade, − 25 % | 408 → **96,5** tics (− 76,3 %) ; baisse 11 fois, monte 6, égale 3 | identique (41 lignes) | tenu |
| (f) dépense en hausse (médianes) | 1 570 → **1 600** S | identique | tenu à la lettre ; plus jugé (165 f) |
| (f) 1 victoire perdue sur 20 au plus | **0** (19 et 19) | identique | tenu |
| (f) S1-20 au Détour, sur la coupure | − 76,3 % pour 5 % | identique | tenu |
| (f) Dédale, 1 cas utile sur 10 | **88 sur 236** ; par la vraie règle, § 2 | identique (240 lignes) | tenu |
| (f) avec la parade (information) | 5 → 0 tic, 2 178,5 → 2 012 S, 20 et 20 victoires | identique (41 lignes) | reproduit |
| (g) autant de pas avec l'ordre, 5 graines | 9 → 25, 15 → 27, 18 → 27, 14 → 20, 19 → 23 | identique | tenu |
| (g) **cœur pressé et affamé dégagé en 6 s, 8 sur 10** | **58 sur 77** (siège 36 sur 46, annonce 22 sur 31) | identique (246 lignes) | **manqué** (D1) |
| (g) table 162-1 | 1, 4, 19, 13, 11 | identique ; les 100 parties aussi à celles de S1-2a2 | tenu |
| (g) politique d'écran, 19 sur 20 | **20 sur 20** | identique, et au relevé de la décision 162 | tenu |
| (g) J2-38 : Éveil, Détour, Premier contact, La lampe | 10 sur 10 chacun | identique | tenu |
| (g) lieux `coeurFixe` à l'octet | 0 écart sur 30 parties, contre les relevés d'avant la tâche | | tenu |
| Dédale (J3-68), Route au dédale (S1-17) | 10 sur 10, médiane 5 550, au plus 5 950 ; 4 560 contre 4 715, 2 Appels, 0 refus | identiques | tenu |

**« Ou éloigne-le » ne revient pas à la ligne du sort** : vérifié, aucun mot de l'écran n'a changé.

## 2. Au-delà des critères

**Le Dédale jugé par la vraie règle.** « Un couple de bouts passe toute la règle », dit le rapport ; la sonde refait la règle sans déplacer les bouts,
ce que `jugerRelier` fait. Aux graines 1 à 4 (88 cas utiles), le couple de la sonde n'est accepté que 17 fois sur 29. Mais en essayant une cellule sur
deux des deux parts, **50 cas sur 88 (57 %)** sont acceptés : la conclusion est juste, et même prudente.

**Parties au hasard.** Deux sondes à moi, ordres tirés au sort, reprises comparées à la partie à chaque tic.

| | Relier (Détour, Contact, La lampe, Dédale ; 8 parties) | Cœur affamé (Contact, Dédale ; 8 parties) |
|---|---|---|
| Ordres | 158 Relier demandés, 42 pris, 37 jonctions, 26 levés tenus | 242 ordres, 200 pas gratuits (130 sous 2 S), 467 payés |
| Reprises qui s'écartent | **0 sur 190** ; copies : 0 sur 190 | **0 sur 147** |
| Aperçu contre règle | **0 écart sur 664 paires** | |
| Règles | 0 passage tenu usé, 0 `relie` redit, 0 chemin rompu ou trop long | 0 double pas, 0 pas gratuit hors du rythme, 0 pas payé par un cœur affamé, 0 trésor négatif |

## 3. Essais avant le code, et mutations

| Essais → code | Échecs aux essais | Échecs au code |
|---|---|---|
| 97fa9032 → 6ba12dc6 (relier-s1, alloc-s1) et f6d5ae93 (sonde) | 10 sur 27 ; 1 sur 8 ; 4 fumées sur 5 | 0 |
| 4b2985f9 → 69b8bbe9 (deplacer-coeur, deplacer-acte1, fantome-acte2) et 1de67b16, ebfb37be (sondes) | 4 sur 11 ; 1 sur 6 ; 1 sur 10 ; 3 fumées sur 3 | 0 |
| 5272cbe7, 84ae2f13 | nés verts, dits tels ; pris par B3 et G8 | |

Aucun commit d'essais ne touche `src/` ni `tools/`. Les messages portent les deux lignes de fin. Les essais refondus citent leur ancienne forme.

**Celles de l'auteur** : `mutations-s2a3.mjs`, **31 sur 31 prises** ; `--verifier` : code 0 pour les 52 outils de mutations.

**Les miennes**, quinze : neuf prises, six survivent (m1).

| Mutation | Sort |
|---|---|
| Signe : la descente accélérée au lieu de ralentie (Z1) ; la faim comptée quand le cœur est nourri (Z9) ; un bout mort jugé à l'envers (Z14) | prises |
| Ordre : `tenu` écrit avant ce qui le remet à 0 (Z3) | prise |
| Oubli d'état : l'usure (Z4), le compte des cellules poussées (Z12), `OR_RESTE` (Z13), les deux bouts du masque (Z2), le second bout de l'épingle (Z15) | prises |
| Z5, Z6, Z7, Z8, Z10, Z11 | **survivent** |

## 4. Suite complète

Lue par `gh api`, job 159776613395 du run 51687222090, **à 0084620c** : 3 215 essais, 3 209 passent, **6 échouent**, aucun sauté. Ce sont les six de la
dette nommée : coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, trésor à deux nutriments. Aucun
intermittent. Mêmes chiffres au run 51680526511 (970f38d0). Le run 51671898901 (ebfb37be) : 3 213, 8 échecs, comme dit. `npm run verifier`, ici :
code 0, 247 fichiers.

## 5. Défauts

### D1, majeur : pressé et affamé, le cœur se dégage 75 fois sur 100, non 80

- *Où* : `src/logique/coeur.js`, `avancerDeplacements`. Un pas gratuit attend la fin du pouls, jusqu'à 6 s : tout le délai du critère.
- *Reproduire* : `node tools/sondes/coeur-presse-s1.mjs --graines 1-10 --joueurs attendre,attendre3,vivres,trancher,assaut --expose`. Dégagés quand le
  premier pas tombe dans les 3 s : 38 sur 45 ; plus tard : 20 sur 32. L'ordre aide déjà : sans lui, 45 sur 77 et 26 cœurs perdus ; avec lui, 58 et 11.
- *Attendu* : décision 165 (e), pas gratuit d'un par seconde tant qu'une rivale presse, critère 165-2. La condition y est celle du siège ou de son
  annonce ; ce n'est pas celle que l'auteur a mesurée (un autre corps à 6 cellules : 78 sur 78, relevé relu, non rejoué). Elle est donc à remesurer.

### m1, mineur : six gardes sans essai

Le code est juste. Ces mutations changent le jeu et passent `relier-s1`, ou les trois fichiers du cœur.

| Mutation | Ce qu'aucun essai ne voit |
|---|---|
| Z5, le second bout mort d'un passage tenu n'est jamais regardé (`etatDuChemin`) | la mort du second bout avec son bras |
| Z6, `relie` se redit quand un passage tenu se referme par le corps (`avancerRelier`) | l'événement, une seule fois |
| Z8, un passage tenu refait à plus de 20 cellules est gardé (`refaireChemin`) | l'écart 5 du rapport : il tombe, cause 3 |
| Z7, la faim lue au rythme de `pasFaim`, non du pouls (`faimDuTic`) | une période de pouls changée par une évolution : les deux valent 60 au départ |
| Z10, la gratuité lue sur la cellule d'arrivée (`avancerDeplacements`) | m2 |
| Z11, l'aperçu lit la faim du premier cœur (`fantome.js`) | un corps à deux cœurs |

Les cinq de n2 (`contre-s1-2a2-b.md`) survivent encore, rejouées à 970f38d0 par sa contre-épreuve ; n1 est inchangé (`copierDansValeur`, relu). La
décision 165 (g) les confie déjà aux corrections.

### m2, mineur : un pas gratuit qui mène au sucre n'est pas celui que dit `modele.md`

`modele.md` (§ 3.9) et le rapport (§ 1.2) écrivent : « la faim lue est celle que la migration comptera au même tic : au pouls qui le rassasie, le pas est
payé ». La faim est lue sur la cellule de départ, puis comptée sur celle d'arrivée. Quand le pas mène lui-même à une cellule nourrie, il est gratuit et la
faim compte 0 : 3 fois sur 200 au hasard, dont une où le cœur n'avait que 2 pouls de faim (Dédale, graine 1, tic 2 159). La règle me paraît bonne ainsi ;
la phrase et un essai doivent le dire.

### m3, mineur : la tenue publiée n'est pas celle de la tête

`s2a3-tenue.jsonl` a été pris avec (f) seul. À Premier contact, graine 4, il porte deux lignes de trop (tics 4 140 et 5 220) : f6d5ae93 les rend, 1de67b16 et
0084620c non. Poses 87 → 85, usées 19 → 18 ; **aucun chiffre de critère ne change**. À refaire, ou à dire.

### m4, mineur : trois chiffres du rapport

- L'écart médian de dépense, « − 21 S », compte une partie sans mesure. Sur les 19 paires comparables : **− 42 S** (monte 7, baisse 10, égale 2).
- « Passe toute la règle », au Dédale (§ 2).
- « 80 instants, dont 14 communs aux 87 d'avant » : des mêmes relevés, je compte 82, 16 et 89.

### m5, mineur : une fusion poussée avec ses marqueurs de conflit

37d0de04 laisse trois marqueurs dans `taches.md` ; 0084620c les ôte et son message le dit. `verif-j3 --taches` garde ce commit comme une violation « fusion »,
la seule que la tâche ajoute.

## 6. Lecture du diff

Aucune donnée de lieu n'a changé, ni aucune règle hors de 164 (f) et (g) et des écarts dits au § 6 du rapport. Aucun essai sauté
ni retiré ; six essais refondus changent de titre avec leur règle, et citent leur ancienne forme. L'écran ne lit pas l'état logique : l'aperçu lit la trame, le
fantôme lit `pasGratuit` du côté de la logique. Aucun nom de personne ni d'appareil.

J3-90 : le seuil reste à 20 décisions, mais se lit sur deux graines (11 et 12) au lieu d'une. C'est un plancher plus bas par graine, compensé par une seconde partie
soumise aux mêmes vérifications. Dit par l'auteur ; je l'accepte.

## 7. Au directeur

1. **Rien de neuf à trancher.** 165 (e), (f), (g) et (h) répondent aux questions de l'auteur et aux mineurs de S1-2a2.
2. **Aux corrections de S1-2a3** : D1 selon 165 (e), n1 et n2 selon 165 (g), l'outil selon 165 (h) ; j'y ajoute m1 à m4.
3. **37d0de04** : l'inscrire aux exceptions du registre demande une décision ; 165 (d) n'y met que 4ab3d8f0.

## 8. Non vérifié

- La vraie page : la tâche n'a pas d'écran ; aucun navigateur lancé ici, sauf la politique d'écran, qui se joue sans page.
- La proposition de l'auteur (78 sur 78) : relevé relu, code non rejoué, puisque 165 (e) prend une autre condition.
- Le cœur d'un corps à plusieurs cœurs, et une période de pouls changée : lus, jamais joués.
