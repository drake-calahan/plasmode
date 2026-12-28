# Dette de départ du jalon 3 (J3-112, rang P0)

Registre de la dette que le J3 reçoit du J2, tenu par le lot P0 (cahier du J3, § 7.1, partie 5 § 8.2 ; critère J3-112,
« au rang P0, la dette de départ est inscrite »). Source : § 0.1 du cahier du J3, « Mise à jour du directeur (11/12,
fermeture du J2) », qui l'emporte sur les paragraphes qui le suivent ; décision 93 du cahier du J2 (§ 0.28) ; arbitrages
1, 2 et 3 du § 0.8 du cahier du J3. Tête lue : `j3` = b63cc08 (fusion du J2 dans v2, PR 3 ; j2 = 61fcf38).

Chaque point porte sa décision d'origine, le lot du J3 qui le reprend et sa date. « Entrée » est la date à laquelle le
point entre au registre (11/12/2026, fermeture du J2) ; « échéance » est le rang ou le jalon au plus tard auquel il doit
être levé ou arrêté par le directeur. À Z1, la dette est vide ou arrêtée par le directeur (J3-112).

## 1. Les échecs de `npm test` au départ

Recompte du lot P0 (décision 3 du § 0.3, adoptée au § 0.8) : `nice -n 19 npm test` lancé seul sur b63cc08, le 11/12/2026,
de 07:16 à 07:29 (UTC), 803 s sous charge (la charge est celle de `npm test` lui-même : 0,00 au départ, 3,9 à la fin) :
**1 472 essais, 1 466 passent, 6 échouent, 0 sauté, 0 todo, 0 annulé**. Les six sont la dette nommée, et rien d'autre.
L'intermittent R2 n'est pas tombé dans ce passage.

| N° (recompte P0) | Essai | Fichier | Décision d'origine | Cause écrite | Lot du J3 | Entrée | Échéance |
|---|---|---|---|---|---|---|---|
| 322 | émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) | tests/emergence.test.mjs | 64 (d) du J2 (régression du pavage centré, gardé) | propriété d'émergence comparée au prototype graine par graine ; régression du pavage centré (décision 64) | aucun lot du J3 ne la porte (voir § 5) ; Z1 | 11/12/2026 | Z1 : levée ou arrêtée par le directeur |
| 323 | émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) | tests/emergence.test.mjs | 31 (a) du J2 (dette du J1) | dette du J1 reprise sous les règles du J2 (§ 3.10.3 du cahier du J2), non levée | idem | 11/12/2026 | Z1 |
| 410 | émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (boîte ronde sans joueur, 600 s ; pointes du délié dégelées, delieGele = 0) | tests/emergence.test.mjs | 64 (d) du J2 | propriété d'émergence comparée au prototype ; régression du pavage centré | idem | 11/12/2026 | Z1 |
| 412 | émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche dans chaque graine, et 0,03 au moins sous lui en moyenne (graines 1 à 5) | tests/emergence.test.mjs | 31 (b) du J2 (dette du J1) | dette du J1 (§ 3.10.11 et économie du cahier du J2), non levée | idem | 11/12/2026 | Z1 |
| 413 | émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche dans chaque graine, et 0,03 au moins sous lui en moyenne (graines 1 à 20) | tests/emergence.test.mjs | 31 (c) du J2 (dette du J1) | idem | idem | 11/12/2026 | Z1 |
| 1414 | trésor : à deux nutriments, le cœur prélève chacun pour lui-même ; à 600 s, le trésor atteint au moins la base de non-régression prise à 05807ab (graines 1 à 3) | tests/tresor.test.mjs | 31 (d) du J2 (dette du J1) | bissection écrite dans l'essai : passe à a7ef05d, échoue dès 05807ab (lot 0a du J2, tâche 2 : migration de faim, cœur tué, provisoire) ; aucune sous-règle seule ne la fait passer | idem | 11/12/2026 | Z1 |

Les numéros sont ceux du recompte (ils glissent quand des essais s'ajoutent : 322, 323, 410, 412, 413 et 1412 au
troisième contrôle final du J2, sur 1 470 essais). Un échec se reconnaît à son nom, pas à son numéro.

### L'intermittent R2 d'allocation

| Ce qui échoue | Signature | Décision d'origine | Lot du J3 | Entrée | Échéance |
|---|---|---|---|---|---|
| un des essais « R2 : la passe n'alloue rien après la 300e … » de tests/structures-moteur.test.mjs (voir ci-dessous) | « 16 octets par passe au lieu de 0 » : « médiane 16 octets par passe sans événement », ou « 225 passes sans événement sur 264 allouent encore après la 300e (12256 octets en tout) » | 93 (d) du J2 (« l'intermittent R2 d'allocation (16 octets/passe, 2 fois sur 12 runs de la CI, passé au run jumeau du même commit) ») ; décisions 48, 60, 70 et 74 (g) du J2 pour l'essai lui-même | ~~premier lot du corps du J3 : C1 (rang 3), qui le diagnostique et le corrige (§ 0.1 du cahier du J3)~~ ; **Z1** (décision 84 c du J3, 12/12) | 11/12/2026 | ~~C1 ; le lot C4 attend que la liste des échecs soit arrêtée (décision 3)~~ ; **Z1** |

Relevé de la CI (journaux des tâches « Vérification » lus par `gh api`, 83 runs du 10/12 19:07 au 11/12 06:58, toutes
branches) : 80 runs à 6 échecs (la dette), **3 runs à 7 échecs**, chacun sur un essai R2 différent, chacun vert au run
jumeau du même commit. Au commit de départ b63cc08, trois runs de plus (11/12, lancés vers 07:15 UTC) : `j3` 48734538977 et `v2`
48734366717 à 6 échecs, `v2` 48734413082 à 7 (un quatrième essai R2 encore différent), soit **4 runs sur 86** :

| Run (job) | Commit | Essai R2 tombé | Message |
|---|---|---|---|
| 48641671592 (149492596325) | fcdbaab | R2 : … quand aucun compilateur ne compile distancesSites (décision 60) | 225 passes sans événement sur 264 allouent encore après la 300e (12256 octets en tout) |
| 48708845401 (149726763318) | 7152843 | R2 : … quand reconnaitre n'est jamais compilée (décision 60) | médiane 16 octets par passe sans événement |
| 48715679860 (149749481622) | 3938416 | R2 : … quand la boucle des cellules de l'Empreinte n'est ni compilée ni fondue (décision 60) | 225 passes sans événement sur 264 allouent encore après la 300e (12256 octets en tout) |
| 48734413082 (149811216547) | b63cc08 (`v2`, après la fusion) | R2 : … quand aucun compilateur ne compile boucles (décision 60), n° 1234 | 535 passes sans événement sur 590 allouent encore après la 300e (66688 octets en tout) ; 16 o dès la passe 344, puis 80, 112… 384 o |

Recompte au conteneur et série de dix : voir le rapport du lot (docs/v2/j3/lot-p0.md, § 1).

## 2. Passe de conception de l'acte I (P0-2)

Décision 2 du § 0.8 (adoptée, précisée) : tâche P0-2, sans code dans `j3`, essais sur `essais/lampe-3` partie de `j3`,
mesures sur le moteur des essais (GitHub Actions) ; la refonte retenue passe par une décision du directeur, puis une tâche
de `j3` avant L3. Un autre agent la fait ; le lot P0 n'y touche pas.

| Point | Décision d'origine (cahier du J2) | Lot du J3 | Entrée | Échéance |
|---|---|---|---|---|
| J2-23/24, 35, 40, 41, 21, 25, 28 f, 27, 18 a | 91 (c) | P0-2, puis la tâche de refonte de `j3` | 11/12/2026 | avant L3 (rang 21) |
| J2-33 : la part « privé » n'existe qu'à la nuit 1, avant `rendre` (la rejouer sur essais/batteries-j2 si la passe en a besoin) | 92 (a) ; 93 (c) (« part privée de J2-33 à la seule nuit 1 ») | P0-2 | 11/12/2026 | avant L3 |
| Crans qui font des boucles : J2-16, J2-18 b, J2-34 ; régression de l'expert au Détour 42 → 29 sur 100 avec `rendre` | 92 (b) | P0-2 | 11/12/2026 | avant L3 |
| La lampe (a) : Curiosité 0 gagne 19 sur 20 (seuil : perd ou gagne au moins 10 % plus tard sur 18 graines sur 20) | 89 (d) (« dette 85 e » se lit « dette 89 d ») ; piste 89 (h) | P0-2 | 11/12/2026 | avant L3 |
| La lampe (b) : F6 révélé dans 6 parties sur 100, jamais tenu (seuil : tenu pendant la première lampe dans au moins 50 % des parties du Scripté) | 89 (d) ; piste 89 (h) | P0-2 | 11/12/2026 | avant L3 |
| J2-02 a (rapport de contact 1,06 pour 1,5, mesure d'outil, à la dette nommée) | 74 (b) ; 93 (d) | P0-2 (§ 0.1) | 11/12/2026 | avant L3 |
| Campagne de la graine 3 : perd La lampe (corps séparé, cœur de départ mort à 5 614) | 89 (g), (h) | P0-2 (piste (g) : succession d'un cœur provisoire, à arbitrer avec le relais de Trois cœurs) | 11/12/2026 | avant L3 |

## 3. Premier lot d'interface du J3

Donnée à I1, non faite ; passée à la tâche I1b par la décision 82 (k) du cahier du J3. Chaque ligne est faite par la
tâche I1b (colonne « Fait », essai seul puis code ; docs/v2/j3/lot-i1.md, « Seconde partie (I1b) »). Ce que le conteneur
ne voit pas (une vraie page, au PC et au téléphone) va au directeur dans ce rapport.

| Point | Décision d'origine (cahier du J2) | Lot du J3 | Entrée | Échéance | Fait (I1b) |
|---|---|---|---|---|---|
| L'écran de l'aide des gestes (AIDE_GESTES n'a pas d'écran au J2) | 93 (a) | I1 (rang 5), « avec l'accueil de l'acte II » | 11/12/2026 | ≤ fin du J3 (93 a) | ✓ 0a0dc66 / a06eb5d : [Gestes] sur la carte de titre, carte « Les gestes » (Choix) |
| Carte en grand pas opaque | 93 (c) | I1 | 11/12/2026 | I1 | ✓ b3f1b91 / c571836 : fond rgb(24, 20, 15) |
| Rangée des cartes pas centrée à la souris | 93 (c) | I1 | 11/12/2026 | I1 | ✓ 9cdc4ac / 3cb30c8 : 149 px de chaque côté à 1 280 × 720 |
| Essai des planches qui ne lit pas l'image | 93 (c) | I1 | 11/12/2026 | I1 | ✓ 9919683 / 7f779d8 : l'outil refait Arythmie à l'octet ; B ≠ A sur 1 % au moins |
| chargerChiffresPioche et fantomeCarte sans essai | 93 (c) | I1 | 11/12/2026 | I1 | ✓ 78e7806 / 33919ab : les deux dans page.js, essayés |
| « 80 S » coupé, « % » qui touche au portrait | 93 (c) | I1 | 11/12/2026 | I1 | ✓ 0347446, 4ea2e91 / 80e40fb : espaces insécables, en-tête de 77 px au plus (estimé, pas mesuré sur une page) |
| Vignettes toutes en planche A ; croix blanche de la planche B | 93 (c) | I1 | 11/12/2026 | I1 | ✓ 66d7c67 / afc3617 : vignettes en B (Choix) ; 28e71e4 / bfd6bb1 : la croix était celle des intentions de voir.mjs, ôtée |
| Source des 2 735 s ; patch de la sonde du cran non gardé | 93 (c) (nommés par la décision, absents du § 0.1 du cahier du J3) | I1 | 11/12/2026 | I1 | ✓ b6112da : errata de lot-d92.md ; c8ca5db, c6b1ced / 9bfba76 : tools/sondes/sonde-cran-d91b.mjs |

## 4. Banc, daté au plus tard à l'entrée du J4

Arbitrages 1 et 52 du § 0.8 : J2-60 au banc, J2-61 à J2-63 et la peau du J2 sont datés au plus tard à l'entrée du J4 et
rejoués par B1 au retour du banc, d'abord la dette datée du J2, puis les critères du J3.

| Point | Décision d'origine (cahier du J2) | Lot du J3 | Entrée | Échéance |
|---|---|---|---|---|
| J2-60 au banc ; J2-61 à J2-63 ; peau J2-70 à J2-79 | 90 (h) | B1 (rang 34), au retour du banc | 11/12/2026 | ≤ entrée du J4 |
| J2-12 g, J2-31, J2-43 a, J2-43 c à g | 91 (d) | B1 | 11/12/2026 | ≤ entrée du J4 |
| J2-12 g étendu : le candidat raid de Carmin, +0,42 à +0,55 ms par décision (Carmin vers 1,7 ms par décision ; J3-23 (b), lot-r9b.md § 5.2) | 139 (d) du cahier du J3 (proposition b de lot-r9b.md) ; le candidat raid n'est plus optimisé | B1 ; la recherche incrémentale du côté isolé (proposition c) est candidate du lot de coût du J4 | 15/12/2026 | ≤ entrée du J4 |
| J2-63b | 92 (e) | B1 | 11/12/2026 | ≤ entrée du J4 |
| J2-62b | arbitrage 52 du § 0.8 (liste de B1) | B1 | 11/12/2026 | ≤ entrée du J4 |

## 5. Ce que P0 relit sans le rejouer

- **I8 du J2** (arbitrage 1 du § 0.8 : « P0 ne le rejoue pas, il en relit le verdict ») : docs/v2/j2/lot-i8.md, tableau
  « Fait » : J2-51 tenu (40 parties), J2-52 tenu par l'essai de tests/scriptes.test.mjs, J2-53 par
  tests/carnet-acte1.test.mjs, J2-55, J2-57 et J2-58 tenus sur les trames des parties du Scripté, J2-60 joué au conteneur
  (lieux gagnés, gestes manqués relevés) ; la dette du banc qu'il écrit est au § 4. Le troisième contrôle final du J2
  (controle-final-3.md) tient J2-38 (40 sur 40), la sauvegarde (600/600 sur trois cas) et J2-45 (run 48727389535).
- **`j2-page`** est fusionnée (arbitrage 1).
- **Les six essais n'ont pas de lot au J3.** Le § 0.1 les nomme sans lot ; J3-112 demande qu'à Z1 la dette soit vide ou
  arrêtée par le directeur. Le lot P0 les inscrit à Z1 et le dit au directeur (lot-p0.md, « Au directeur »).

## 6. Dette datée inscrite pendant le J3 (tâches T5 et T6)

Inscrite par la tâche T5 (décisions 72 et 74 du § 0.11 du cahier du J3, 12/12). Les mesures sont celles du run
48905713030 (essai P60 : fin de Premier contact à 6 000, Scripté de j3 sous P1 ; relevé dans
docs/v2/j3/batteries/t5-2026-12-12/, bilan par `node tools/bilan-t5.mjs`), sauf la ligne du Détour, dont les chiffres
sont ceux qu'écrit la décision 66 (« candidats de l'expert »). La tâche T6 (décision 76 du § 0.12, 12/12) y ajoute deux
lignes : la ligne de chronique de Premier contact, à côté de la dette Z1 (décision 76 a), et J2-32 à La lampe (décision
76 g).

| Point | Mesure | Décision d'origine (cahier du J3) | Lot du J3 | Entrée | Échéance |
|---|---|---|---|---|---|
| Campagnes qui s'arrêtent encore à Premier contact sous P1 à 6 000 : 9 (Azur prend F2, selon la décision) et 10 (gagnée à 6 360 sous la fin de 7 200, tests/contact-campagnes-72.test.mjs) | campagnes 1 à 8 gagnées à Premier contact ; 9 et 10 : finDatee au tic 5 999 (c-P60~campagne~9.jsonl, c-P60~campagne~10.jsonl) | 72 (condition 3 de la décision 67 b, non abandonnée) | Z1 (contrôle final du J3) | 12/12/2026 | Z1 : le Scripté de Premier contact gagne les campagnes 1 à 10 avant 6 000, ou une décision dit pourquoi pas |
| Chronique de Premier contact (cahier du J2, § du lieu) : la dernière ligne adoptée, « 10:00 \| Sans victoire, la fin datée tombe : défaite \| Fin à 6 000 tics \| Rejouer \| — » | la fin datée est à 6 000 depuis la décision 72 (contact.json) ; la ligne de 12:00 (« fin de la ronde 4 », 7 200 tics) n'était plus vraie ; note datée « décision 76 du J3 » écrite au cahier du J2 copié sous travail/cahiers/ (jalon2.md, après la chronique), la ligne d'origine gardée | 76 (a) (proposée par lot-t5.md § 6.1) | Z1 | 12/12/2026 | Z1 : la chronique jouée au contrôle final suit cette ligne |
| J2-32 de l'expert à Premier contact, fin à 6 000 | 211 victoires sur 240 (0,879 ; Wilson 0,832 à 0,915), sous 0,90 | 72 (« reste dans la dette J2-32 du lot A1 ») | A1 | 12/12/2026 | A1 |
| J2-32 au Détour | novice 8 sur 20, expert 10 sur 20 (chiffres écrits par la décision 66) | 66 (« passe à la dette datée du lot A1 ») ; 74 (e) (mineur m2 de contre-t4.md) | A1 | 12/12/2026 | A1 |
| J2-32 à La lampe (l'expert) | 65 victoires sur 100 avec l'estimation 0,5 × tenir + 0,5 × F6 (56 sur 100 avant ; lot-t2.md § 4.3) | 68 (h) (« passe à la dette datée du lot A1 ; pas d'autre pondération sans mesure ») ; 76 (g) | A1 | 12/12/2026 | A1 |

Pièce datée (décision 74 f) : docs/v2/j2/verif-lampe-d89-prive.jsonl (20 lignes, commise par 011ba8e, décision 89 du J2)
reste telle quelle. Elle précède 9d399f7 (décision 91 b du J2, l'expert apprend rendre et le cran à l'Ouvrage), le
premier commit dont l'expert ne la reproduit plus (bissection de contre-t2-b.md : 2 lignes égales sur 20 à 9d399f7). Elle
ne se rejoue donc pas sur j3 et ne sert de base à aucun essai.
