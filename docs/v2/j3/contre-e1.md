# Contre-épreuve de la tâche E1 du J3, première partie (E1-1, J3-40)

Agent des contre-épreuves, qui n'a écrit aucun commit d'E1. Copie propre : `git worktree add --detach /tmp/contre-e1
1f0b783` ; copies jetables à part : une copie de 1f0b783 hors de git (mutations, une à la fois, fichier rendu à son texte
commis après chacune par `git checkout`) et un worktree promené de commit en commit (essais d'abord). Toutes les durées
sont **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds : la suite complète a tourné pendant
mes mutations) et ne font pas verdict. Pièces lues : § 0.9 à § 0.13 du cahier du J3 (décisions 58 à 83), § 2.4 (J3-40),
partie 3 § 2.1, § 2.2, § 2.4, § 2.10, § 5.1 à § 5.4, § 7.2 (lot E1 et sa mutation nommée), § 8 et partie 5 § 9 ;
lot-e1.md ; taches.md ; le diff 8bc957e..1f0b783 ligne à ligne (10 commits). Mes sondes (`sonde-scripte.mjs`,
`sonde-scripte-org.mjs`, `alloc-horloge.mjs`, `alloc-fonctions.mjs`, `muter.sh`) sont au scratchpad de la session,
dossier `ce1` ; elles ne sont pas versées (décision 81 b : les sondes des contre-épreuves n'y sont pas tenues).

**Verdict : non tenu (renvoyé).** Chaque critère porté par E1-1 est reproduit : la suite (1 733 essais, seuls les six de
la dette échouent), le vérificateur, le registre ; J3-40 (1) et (2) ; (3), (4) et (5) pour l'Horloge interne seule,
comme le rapport le dit ; les essais vus en échec avant leur code ; la mutation nommée du lot prise, et une seconde forme
d'elle à moi prise aussi ; mes trois mutations (signe, ordre, oubli d'état) prises. Mais **un défaut majeur reste
(D1)** : les sources de chocs branchées par b6de0c5 (la lampe en octants et en disque, observateur.js ; la coupe
étrangère, coupe.js) n'ont aucun essai. Les trois mutations qui les ôtent passent 76 essais sur 76, et aucun essai de la
suite ne porte l'allèle hors de `tests/alleles-acte2.test.mjs`, qui appelle `chocSubi` à la main. Ma sonde montre
pourtant qu'elles jouent pour de bon (§ 4) : sans elles, l'allèle n'a aucun effet en partie. **Trois mineurs (m1 à m3)
et une remarque (n1).**

## 1. Suite, vérificateur, registres, branche

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Branche | `git ls-remote origin j3` | 1f0b783, la tête locale de /home/user/plasmode-j3 | tenu |
| Suite complète | `time nice -n 19 npm test` (copie propre à 1f0b783) | 1 733 essais, 1 727 passent, 6 échouent, 0 annulé, 0 sauté, 0 todo ; les six de la dette exactement (numéros de ce passage) : 360 et 361 (coupe de tronc contournée, vraie boucle), 463 (exploration clairsemée), 465 et 466 (famines du tiers lointain, 5 et 20 graines), 1641 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2 ; 13 min 53 s réel, 35 min 20 s de processeur | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 196 fichiers, syntaxe correcte » ; code 0 | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` | `"ok": true`, 114 critères : 5 passés, 5 en cours, 104 à faire | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et E1-1 (« aucune contre-épreuve inscrite » : celle-ci) | tenu |
| J3-40, fichier entier | `time nice -n 19 node --test tests/alleles-acte2.test.mjs` | 10 sur 10 ; 7,0 s réel, 7,5 s de processeur (≈ 0,002 heure-cœur, sous la borne de 0,05) | tenu |
| Commits | `git log --format=%B 8bc957e..1f0b783` | 10 commits, titres « v2 : », les deux lignes de fin dans chacun (10 sur 10) ; l'amendement de 958d474 est au reflog, avant la poussée | tenu |

## 2. Essais d'abord (historique)

`git show --stat` de chaque commit : les commits d'essai (237e0a0, 1acb48a, 958d474, 2bd9108, ce35015, b2ec413) ne
touchent que `tests/` ; les commits de code (688d335, bfe614f, b6de0c5) ne touchent aucun essai ; 1f0b783 ne touche que
`docs/`. Rejoué dans un worktree promené :

| Essai → code | Au commit d'essai | Au commit de code |
|---|---|---|
| 237e0a0 → 688d335 (alleles-acte2, genome, pioche, hud-j2) | 4 fichiers sur 4 en échec : « Cannot find module …/evolution/greffes.js » (1), « does not provide an export named 'LOT_PREMIERE_PIOCHE' » (3) | 45 sur 45 (avec etat) |
| 1acb48a (essai corrigé) | mêmes 4 échecs | — |
| 958d474 → 688d335 et bfe614f (glyphes, etat) | 2 sur 13 : « Cannot find module …/evolution/glyphes.js » ; etat : « des exclus ne sont pas dans l'instantané » | etat dans les 45 de 688d335 ; glyphes vert dans la suite complète à 1f0b783 |
| 2bd9108, b2ec413 → b6de0c5 (Horloge interne) | « Cannot find module …/evolution/regles-propres.js » | 10 sur 10 |

Les essais de l'Horloge n'ont été vus en échec que sur l'import manquant, jamais sur leur comportement ; les mutations du
§ 3 montrent qu'ils mordent. Les trois refontes du J2 (genome, pioche, hud-j2) et l'ajout d'`organismes[].greffes` aux
exclus d'etat.test.mjs citent leur forme d'avant ; aucune assertion n'est retirée sans être reportée sur
`LOT_PREMIERE_PIOCHE` (la première pioche reste celle du J2, § 2.5 de la partie 3).

## 3. Mutations (copie jetable de 1f0b783, une à la fois)

| Mutation | Fichier | Essais joués | Résultat |
|---|---|---|---|
| Nommée (§ 7.2) : « Horloge interne qui ne gèle pas si le choc est annulé », forme de l'auteur (gel désactivé) | regles-propres.js | alleles-acte2 | prise : 2 sur 10, (3) et (5) |
| Nommée, forme à moi : le gel ne part que si le choc vient au tic même (`chocs[2·type + 1] === t`) | regles-propres.js | alleles-acte2 | prise : 2 sur 10, (3) et (5) |
| Signe (à moi) : mC × 1,5 au lieu de × 0,5 dans la zone | tissu.js | alleles-acte2 | prise : 1 sur 10, (3) |
| Ordre (à moi) : t2 écrit avant de passer en t1 (`C[b + 1] = t; C[b] = C[b + 1]`) | regles-propres.js | alleles-acte2 | prise : 3 sur 10, (3), (3) ± 60, (5) |
| Oubli d'état (à moi) : `manques` non remis à 0 au 2e choc | regles-propres.js | alleles-acte2 | prise : 1 sur 10, (3) ± 60 |
| Pointes non gelées au transport | transport.js | alleles-acte2 | prise : 1 sur 10 |
| Gain photo non divisé sous la Pigmentée | alleles.js | alleles-acte2 | prise : 1 sur 10 |
| Facteur de greffe posé au lieu de multiplié (Arborescence × Arythmie) | greffes.js | alleles-acte2 | prise : 1 sur 10 |
| Exclusion lue dans un seul sens | greffes.js | alleles-acte2 | prise : 1 sur 10 |
| Reproduction lue au locus 6 dans le champ 23 | trame.js | glyphes | prise : 1 sur 5 |
| Jeu d'avant E1 non complété au sauvage | corps.js | alleles-acte2 | prise : 1 sur 10 |
| Égalité de s_c départagée par la dernière famille | glyphes.js | glyphes | prise : 1 sur 5 |
| Deux chocs au même tic comptés pour deux | regles-propres.js | alleles-acte2 | prise : 1 sur 10 |
| Avance du gel 61 au lieu de 60 | regles-propres.js | alleles-acte2 | prise : 1 sur 10 |
| Gel de 118 ou de 122 tics | regles-propres.js | alleles-acte2 | prises : 1 sur 10 chacune |
| **Gel de 119 ou de 121 tics** | regles-propres.js | alleles-acte2 | **survivent** (m1) |
| **L'horloge gardée quand l'allèle n'est plus porté** | regles-propres.js | alleles-acte2 | **survit** (m2) |
| **Choc de lampe en octants ôté** (laborantin) | observateur.js | alleles-acte2, observateur, coupe-etrangere, lampe-s8s, verif-lampe | **survit, 76 sur 76** (D1) |
| **Choc de lampe en disque ôté** (bruler) | observateur.js | mêmes 76 | **survit** (D1) |
| **Choc de coupe étrangère ôté** | coupe.js | mêmes 76 | **survit** (D1) |

Les mutations de D1 survivent à toute la suite, et non aux seuls 76 essais joués : `chocSubi` rend tout de suite sans
l'allèle, et aucun essai hors d'alleles-acte2 ne pose Mémoire 2 (`grep -rn "L_MEMOIRE\|genome\[5\]" tests/` : glyphes
seulement, sans monde) ; aucune souche d'un lieu n'est mutée au J3 (§ 2.10, toutes sauvages) et la première pioche ne
tire pas dans l'acte II.

## 4. Mes propres mesures

- **Les sources jouent en partie** (`sonde-scripte.mjs` : le Scripté du lieu, l'organisme porte Mémoire 2 dès le tic 1 ;
  matière relevée par k à chaque tic). La lampe, graines 1 à 6 : un choc de lampe au tic 3 599 dans chaque partie, aucune
  horloge posée (une seule lampe avant la victoire, de 4 550 à 5 020), matière ≤ 1,5e-15. Contact, Azur porteur
  (`ORG=2 sonde-scripte-org.mjs … contact 2`) : coupes étrangères aux tics 2 220, 2 460, 2 700, 2 940, 3 180 ; quatre
  horloges posées (prevu 2 700, 2 940, 3 180, 3 420 ; zone [78, 53, 82, 60]), 357 tics gelés, premier gel relevé au tic
  2 641 (= prevu − 60, plus le tic joué), matière 1,4e-15. Le branchement marche donc ; il n'est gardé par rien.
- **Le placement de l'état** (écart 3 de lot-e1.md) : `chocs` et `horloge` remis sous `etatJ2.evolution` dans une copie
  jetable, `node --test tests/journaux-j2.test.mjs` : 4 échecs sur 6 (J2-45, détour, contact, lampe, campagne). La raison
  de l'auteur est reproduite.
- **Allocation** : les fonctions neuves appelées seules (chocSubi, horlogeInterne, horlogeGele, zoneGel ; 200 000 tics
  simulés, horloge posée et gels répétés) : 2 912 octets jeunes en tout, soit rien par appel ; tenu. Sur la scène de
  référence entière, Horloge active contre le même monde sans l'allèle : 1 593 contre 1 585 octets par tic (fond du
  joueur scripté et des événements), un tic à 15,7 Kio avec l'Horloge (tic 4 962, rejoué deux fois, non attribué) ;
  ce second relevé ne fait pas verdict (non vérifiable à cette échelle).
- **Les 41 places** : le tableau du § 2.2 compte 25 grandeurs neuves (evitementMucus en deux, habGain et habPerte, trois
  drapeaux de greffe, plafondTresor et poussee) : 16 + 25 = 41, comme le dit l'auteur ; chaque valeur sauvage et chaque
  valeur d'allèle ou de greffe du code égale celle du tableau (relu ligne à ligne). Les numéros de souche (2 Azur, 3
  Carmin, 4 Lichen) et l'ordre des familles du contre (0 Réseau … 5 Apprentissage, marques.js l. 39) sont ceux du code.
- **Lecture du diff** : aucune donnée de lieu changée (aucun fichier `src/logique/lieux/` ni `assets/`), rien dans
  `src/interface/` (aucune lecture de l'état logique par l'écran), ni Date ni Math.random dans les fichiers neufs, aucun
  seuil d'essai recalé. Les règles neuves sont celles du § 2.2 ; ce que le cahier ne tranche pas est écrit en Choix
  (écart 4) et va au directeur.

## 5. Défauts

### D1 (majeur) : les sources de chocs de l'Horloge interne n'ont aucun essai

- **Constat.** b6de0c5 ajoute trois appels de `chocSubi` dans le code du jeu : laborantin (lampe en octants, zone =
  rectangle des cellules éclairées), bruler (lampe en disque, zone = carré du disque), couperEtranger (coupe ou entaille
  d'une rivale, zone = segment élargi du rayon de coupe). Les essais de J3-40 (3) appellent `chocSubi` à la main ; aucun
  essai ne passe par ces appels. Le rapport les donne pour livrés (« Sources de chocs branchées ») et leurs zones sont
  des Choix envoyés au directeur (écart 4), sans mesure.
- **Reproduction.** Dans une copie de 1f0b783, ôter l'un des trois appels (`if (n > 0) chocSubi(…)` dans laborantin,
  `chocSubi(…)` dans bruler, `chocSubi(monde, q, CHOCS.coupe, …)` dans couperEtranger), puis `nice -n 19 node --test
  tests/alleles-acte2.test.mjs tests/observateur.test.mjs tests/coupe-etrangere.test.mjs tests/lampe-s8s.test.mjs
  tests/verif-lampe.test.mjs` : 76 sur 76 dans les trois cas.
- **Attendu** (§ 9.1 de la partie 5 : « Chaque test est écrit avant son code, vu en échec et commis avant lui »).
  Des essais seuls, dans `tests/alleles-acte2.test.mjs` : une lampe en octants et une lampe en disque sur un corps qui
  porte l'allèle notent un choc de type lampe au tic de l'intervention, deux lampes posent l'horloge avec la zone du
  Choix ; une coupe et une entaille d'une rivale sur ce corps notent un choc de coupe, avec sa zone ; rien sans l'allèle.
  Vus en échec sur une copie sans les trois appels, commis seuls ; les trois mutations ci-dessus doivent échouer.

### Mineurs

- **m1 : la durée du gel n'est tenue qu'à un tic près.** Gel de 119 ou de 121 tics : 10 sur 10 ; 118 et 122 sont pris.
  L'essai (3) lit les pointes jusqu'au tic 3 059 et `horlogeGele` au tic 3 061 ; il faudrait lire le gel aux tics 3 059
  (encore gelé) et 3 060 (dégelé), et les pointes au premier tic dégelé.
- **m2 : « sans lui, l'horloge s'efface » n'est gardé par rien.** La ligne `if (porteHorloge(org) === 0) { effacer(H);
  return; }` ôtée : 10 sur 10. C'est un des Choix de l'écart 4 ; un essai le garde (allèle ôté pendant une horloge posée :
  plus de gel, état remis à sa valeur de chargement).
- **m3 : trois écarts au contrat ne sont pas dans « Au directeur ».** Le § 6 de lot-e1.md demande les 41 places, les
  greffes, la première pioche et les Choix de l'Horloge, mais pas : l'état hors d'`etatJ2.evolution` (§ 5.2 de la
  partie 3 l'y range ; écart 3, raison reproduite au § 4), les deux nombres de plus de l'horloge (`finGel`, `gelDe`,
  absents de la liste du § 5.2), le gel des pointes au transport au lieu de l'étape 5 (§ 5.3 ; écart 5). Ils sont écrits
  avec leur raison, mais un changement de contrat va au directeur.

### Remarque

- **n1 : la place `horloge` du jeu n'a pas de lecteur.** Le § 2.2 la veut « drapeau de règle » ; la règle lit le génome
  (`porteHorloge`), donc l'Horloge joue sur tout le corps dès que le génome change au paiement, sans attendre l'onde.
  C'est dit en Choix (« tant que le génome porte Mémoire 2 ») ; à confirmer avec l'écart 4.

## 6. Au directeur (de cette contre-épreuve)

1. D1 renvoie la tâche : essais des trois sources de chocs d'abord, puis seconde contre-épreuve, avant la seconde partie
   d'E1 (décision 83 : chaque tâche corrigée reçoit sa seconde contre-épreuve avant la suivante).
2. Les écarts 1 à 6 de lot-e1.md sont reproduits tels qu'écrits (41 places comptées au tableau, état hors d'evolution
   justifié par 4 échecs de J2-45) ; m3 ajoute à la liste de l'auteur l'état hors d'evolution, `finGel` et `gelDe`, et le
   gel au transport.

## 7. Heures-cœur

≈ 0,8 heure-cœur au conteneur (une suite complète, 35 min de processeur ; 25 mutations sur un ou cinq fichiers ;
journaux du J2 une fois ; l'historique, 5 passages ; mes sondes, une quinzaine de parties de lieu), estimée des durées ×
processus ; 0 run de CI, 0 heure-cœur au plafond.
