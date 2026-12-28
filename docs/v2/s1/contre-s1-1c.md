# Contre-épreuve de la tâche S1-1c (paire C du lot S1-1, décisions 151 i, 152 et 153 d)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-1c. Tête éprouvée : `j3` = 8519377, base 7ce1f57, 26 commits.
Copie propre : `git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-s1-1c 8519377`. Les mutations, le rejeu
commit par commit et la base se jouent dans trois autres copies jetables. Rien n'a changé dans `src/`, `tests/` ni `tools/`.
Tout est joué **sous charge** (4 cœurs, `nice -n 19`). Aucune mesure de coût, aucun run de CI.

**Verdict : tenu.** Chaque critère porté est reproduit et chaque relevé versé est retrouvé ligne à ligne. Aucun défaut
bloquant ni majeur ; quatre mineurs (m1 à m4). Le plus utile à corriger est m1 : dix de mes mutations de `rupture.js` et de ses
appels passent tous les essais, dont cinq rendent des ruptures fausses ou manquées en jeu. S1-02, S1-03 et S1-06 ne sont pas
jugés ici : ils se lisent à l'écran, au lot S1-1d.

## 1. Critères rejoués

| Point | Commande (`nice -n 19 node …`) | Constat | Verdict |
|---|---|---|---|
| § 2.15, refus | `--test tests/refus-s1.test.mjs` | 8 sur 8 : 17 sous 5 S, état intact ; à 5 S elle part ; rivale et raid à 3 S inchangés ; toute raison a un code | tenu |
| § 2.16, `rupture` | `--test tests/rupture-s1.test.mjs`, et mon oracle (§ 2) | 17 sur 17 ; 0 manquée et 0 fausse en jeu | tenu |
| § 2.16, faim (champ 48) | `--test tests/pouls-s1.test.mjs` | aucune marche non annoncée ; mais m2 | tenu |
| § 2.17, budget (champ 49) | idem | 7 sur 7 ; P stocké égal à la grandeur de l'objectif sur 7 200 tics | tenu |
| Poussées sous 5 S | `tools/sondes/poussees-s1c.mjs --journaux`, puis `--scriptes --graines 1-10` | 7 Poussées, 0 sous 5 S ; 51 au Scripté (Le détour 43, La lampe 8), 0 refusée, 15 S au moins | tenu |
| Ruptures en jeu | `tools/sondes/ruptures-s1c.mjs --graines 1-10` | 368 ruptures ; 340 `delie` sur 347 appariés ; 7 sans, tous à Premier contact ; 24 sans `delie` | tenu |
| S1-12, J1-01 et J1-02 | `tools/arene.mjs --critere 1`, puis `2`, `--graines 1-10` | passent ; tic 1 242 en moyenne | tenu |
| S1-12, J2-38 | `tools/sondes/j238-eveil.mjs 1 10` ; `tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10` | 10 sur 10 aux quatre lieux | tenu |
| S1-12, J2-39 | `--critere J2-39 --lieu <lieu> --variante inerte --graines 1-10` | 0 victoire sur 10 aux trois lieux | tenu |
| S1-12, J3-68 | `tools/verif-dedale.mjs --variante complet --graines 1-10` | 10 sur 10, tics 5 760 à 7 100 | tenu |
| S1-11 rejoué | `tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs naif,ecran,inerte --json` | naïf 10 et 10, écran 10 et 10, inerte 0 | tenu |
| Parties d'avant | `tools/sondes/empreintes-s1c.mjs` sur 7ce1f57, puis sur la tête `--sans tresorMinJoueur`, graines 1 à **5** | 30 parties, six lieux, 227 empreintes : identiques (`cmp`) | tenu |
| S1-13 | `ordre`, `alloc-s1`, `tic`, `perf-j2`, dans la suite complète | passent | tenu |

**Relevés versés** (`docs/v2/s1/releves/s1c-*`) contre mes parties : les quinze relevés de jeu sont égaux ligne à ligne, hors
temps de calcul ; les deux relevés d'empreintes aussi.

**Suite complète**, `nice -n 19 npm test` à 8519377 : 2 776 essais, 2 770 passent, 6 échouent, les six de la dette nommée (589,
590, 721, 723, 724, 2546). Aucun intermittent. 2 098 s sous charge. `npm run verifier` : code 0.

## 2. Un oracle à moi pour les ruptures

La sonde du lot apparie `rupture` et `delie`. La mienne ne lit ni l'un ni l'autre pour juger : à chaque tic, elle compare les
cellules du joueur que ses cœurs atteignent avant et après, et demande une `rupture` si un morceau vient d'être coupé au bord
d'une cellule morte à ce tic, aucune sinon.

| Lieu (Scripté) | Graines | `rupture` | Manquées | Fausses | Cellule qui n'est pas morte à ce tic |
|---|---|---|---|---|---|
| Éveil | 1 à 10 | 2 | 0 | 0 | 0 |
| Le détour | 1 à 4 | 111 | 0 | 0 | 0 |
| Premier contact | 1 à 10 | 43 | 0 | 0 | 0 |
| La lampe | 1 à 3 | 10 | 0 | 0 | 0 |
| Le dédale | 1 et 2 | 53 | 0 | 0 | 0 |
| Carmin | 1 et 2 | 70 | 0 | 0 | 0 |

(Pour Éveil, la dernière colonne porte sur les graines 1 à 5.)

**La septième séparation sans mort est datée.** Le rapport laisse la graine 9 de Premier contact « non datée ». C'est bien le même
mécanisme : au tic 978, une cellule d'Azur naît au coin d'un pas en diagonale et sépare une cellule du joueur, pendant qu'une
autre, sans rapport, meurt. Les sept `delie` sans `rupture` ont donc tous cette cause.

L'oracle voit aussi trois séparations sans mort au bord ni naissance au coin : Premier contact, graine 4 au tic 1 629 (57 cellules)
et graine 8 au tic 1 529 (74) ; Le détour, graine 2 au tic 6 099 (une cellule). Leur cause n'est pas établie. Aucune mort ne les
fait : l'absence de `rupture` y suit le cahier.

## 3. Essais avant le code

| Essai | Échecs | Code | Échecs |
|---|---|---|---|
| ca4f6bf, puis c3cfcb3 | 4 sur 7, puis 5 sur 8 | 1bff535 | 0 sur 8 |
| 4b46347, puis 5c59a90 | 12 sur 14, deux fois | 716b11f | 0 sur 14 |
| 9b17516 | 7 sur 7 | 2be7d57 | 0 sur 7 |
| d31aff0 (`alloc-s1`) | **0 sur 2** (m3) | 2be7d57 | 0 sur 2 |
| `tic.test.mjs` à 716b11f | 3 sur 6 | 8b0ac7a | passe dans la suite |

Les 26 messages portent les deux lignes de fin. b5bcf2a et 57ff33b touchent une sonde avec le code ou la documentation, sans
essai mêlé au code. Le titre faux de 0a2b53e est avoué au rapport.

## 4. Mutations

`tools/sondes/mutations-s1c.mjs` : les 26 sont prises, dont les deux que le cahier nomme (P1, le seuil lu pour les rivales ; C1, le
champ 49 décalé). C8 a survécu une fois sur six : son essai mesure des octets alloués, qui varient sous charge.

Les miennes, contre `refus-s1`, `rupture-s1` et `pouls-s1` (32 essais) :

| | Genre | Mutation | Résultat |
|---|---|---|---|
| X1 | signe | trésor strictement au-dessus du seuil | prise |
| X3 | ordre | le crochet des ruptures après celui du cœur | prise |
| X2 | ordre | ruptures cherchées avant les morts de maigreur | prise, par la fumée de `ruptures-s1c` |
| X4 | oubli d'état | le cumul de P pourri repart à chaque restauration | prise |
| X5, X6, X8, X10, X21 | oubli | fin de tic, causes atrophie, Morsure et prélèvement, relais jamais remis à −1 | prises |
| X9, X15, X16, X19, X31 | règle | cause étrangère, morceaux, voisine morte, relais, cœur mort | prises |
| X22 à X29 | champs, raid | colonnes, tic, tri, seuil du raid | prises |
| X11 | oubli | une rivale au coin d'une diagonale ignorée | **survit** ; en jeu 1 manquée, 1 fausse |
| X12 | oubli | un mur au coin ignoré | **survit** ; 1 manquée |
| X13 | règle | une diagonale tenue pour ouverte autour de la cellule morte | **survit** ; 1 manquée |
| X30 | oubli | les pas fermés traversés | **survit** ; 2 manquées |
| X32 | oubli d'état | marques non effacées | **survit** ; 3 fausses |
| X17 | règle | une rupture par morceau, non par cellule morte | **survit** |
| X18, X20 | règle | relais dit sans autre cœur ; relais dit deux fois | **survivent** |
| X7 | oubli | la cause « coupe » reste posée après la coupe | **survit** |
| X14 | règle | cellule morte reprise par une rivale au même tic | **survit** (sans effet vu) |

« En jeu » : mon oracle sur la copie mutée, Premier contact graines 2 à 6, Le détour 2 et 3, Le dédale 1. Les dix survivantes
passent aussi `ordre.test.mjs` (S1-1c) et la fumée de `ruptures-s1c` ; X18 n'y touche que le décompte des motifs de `mutations-s1c`.
Elles n'ont pas été jouées contre la suite entière.

## 5. Défauts

- **m1 (mineur), des règles écrites sans essai.** Les dix survivantes ci-dessus. Le code est juste : l'oracle du § 2 le dit en jeu, et
  je l'ai vérifié sur des scènes à moi. Mais aucun essai n'a de mur ni de rivale au coin d'une diagonale, alors que c'est le cas de
  Premier contact, et la phrase de `trame.md` « une cellule morte publie une `rupture` au plus » n'est tenue par rien. *Attendu* :
  un essai par règle. Quatre scènes suffisent aux six principales : un pont qui tourne à angle droit, cellule d'angle affamée,
  avec un mur au coin (X12, X13, X30) ; la même avec une rivale au coin (X11) ; un carrefour entre quatre murs dont la cellule
  centrale détache trois morceaux (X17) ; un corps entier mort au même tic, sans rupture (X18).
- **m2 (mineur), la marche annoncée n'a souvent pas lieu, et le rapport ne le dit pas au directeur.** `trame.md` écrit
  l'exception (cœur déjà au plus près, rien d'absorbé, commande en cours) ; le rapport dit seulement « k sur 3 et tic de la
  marche, au tic où le cœur marche ». Compté sur le champ 48 (Éveil et Premier contact 1 à 10, Le détour et La lampe 1 à 3, Carmin
  1) : **20 premières marches annoncées sur 53 ont lieu**, faim calmée comprise, et 633 des 948 suivantes. À Éveil, 1 sur 11. Dans
  l'autre sens, aucune marche n'est tue. *Attendu* : l'écrire au rapport, et que S1-1d n'affiche pas ce tic comme certain.
- **m3 (mineur), un échec cité ne se reproduit pas.** Le rapport (§ 3.1) et le titre de d31aff0 disent `alloc-s1` vu échouer à
  Carmin. À ce commit il passe, 2 sur 2 : le code qu'il garde n'existe pas encore. L'échec vient d'un état jamais commis.
  L'essai mord pourtant (C7, prise). *Attendu* : dire d'où vient l'échec.
- **m4 (mineur), « 23 journaux gelés ».** Ce sont 23 parties dans 14 fichiers : une campagne en compte une par lieu. *Attendu* :
  corriger le rapport et la ligne du registre.

## 6. Lecture du diff

Aucun essai sauté, retiré ni renommé ; les formes d'avant sont citées. Seule donnée de lieu changée : `tresorMinJoueur` 5 aux quatre
lieux de l'acte I (151 i), inscrite à `recalages.md`. L'écran ne gagne que la lecture des champs 48 et 49 dans
`lecteur-trame.js` : rien n'y lit l'état logique. Le budget est hors de l'empreinte, choix écrit au rapport et gardé par C5.
La cause 0 et le champ 48 écrit à chaque trame s'écartent du cahier : le rapport le dit (§ 4).

## 7. Au directeur

1. **Cause 7, « passage fermé par une rivale »** : je rejoins l'auteur. Elle couvrirait les sept `delie` sans cause sur sept, et
   S1-03 ne peut pas être tenu à Premier contact sans elle. Avec les essais de m1, avant S1-1d.
2. **Faim** : décider ce que l'écran dit quand k vaut 3 et que le cœur ne bouge pas (m2).
3. Trois séparations sans mort ni naissance au coin (§ 2) restent sans cause connue : la cause 7 ne les couvrirait pas forcément.
4. Les autres points du § 6 du rapport restent entiers.
