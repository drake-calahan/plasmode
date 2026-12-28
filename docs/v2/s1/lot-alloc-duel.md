# Lot alloc-duel : l'essai du budget d'allocation qui échouait par moments

## Le fait

« J2-43 b : le tic seul tient son budget d'allocation » (`tests/perf-j2.test.mjs`) échouait par moments : 9 des 60 vérifications
achevées avant ce lot (depuis le 24/12 à 9 h 27), 7 sur duelMiroir (61 784 à 69 320 octets pour 48 436) et 2 sur contact (47 664 et 47 904 pour
26 528) ; ici, 2 passes sur 20 sur duelMiroir. Rien entre les deux paquets : une passe verte de duelMiroir fait de 23 640 à 29 272 octets.

## La cause

C'est le jeu. À chaque tic où un cœur du joueur a faim, la trame appelle `coeurIrait` (coeur.js, pour le champ 48), qui lisait
`org.etat.baryPoids`, un champ à virgule. Tant qu'une fonction est interprétée, chaque lecture d'un tel champ fabrique un nombre en
boîte de 16 octets. Le moment des compilations, pendant la chauffe, décide de son sort :

- **vert** : `ecrireEcheances` est optimisée seule, assez tard pour y incorporer `coeurIrait` ; la lecture n'alloue plus ;
- **rouge** : `ecrireJ3` se désoptimise (« wrong map ») et se recompile tôt. Elle absorbe `ecrireEcheances` alors que `coeurIrait`
  n'a presque pas servi (« no feedback vector ») : l'appel reste hors ligne, et la fonction interprétée jusque vers le tic 6 490.

| mesure sur la base 793778c0, l'espace jeune relevé à chaque tic sans rien allouer | résultat |
|---|---|
| ce qui sépare une passe rouge d'une verte | 16 octets par tic sur 2 150 tics environ, par blocs de 60 tics (un pouls de faim), arrêt quand `coeurIrait` est optimisée |
| 36 passes tracées (`--trace-opt --trace-deopt`) | 15 avec cette désoptimisation d'`ecrireJ3`, toutes rouges ; 21 sans elle, toutes vertes sauf une, d'une autre cause (à la fin) |
| `coeurIrait` forcée interprétée, base puis remède | duelMiroir 66 880 puis 27 400 octets ; contact 74 888 puis 17 184 |

**Écarté.** L'outil : une autre sonde trouve les mêmes octets, `tools/alloc.mjs` n'a pas changé. Les compilations qui finissent dans la
fenêtre : 100 à 4 000 octets chacune, vertes et rouges pareilles. Une désoptimisation tardive : aucune dans la fenêtre. La seule
compilation concurrente : sans elle, 5 passes sur 7 sont rouges ; elle change les chances, elle n'est pas la seule source du tirage.

## Le remède

`coeurIrait` ne lit plus `baryPoids`. La condition était déjà portée par `cibleMigration`, qu'elle appelle : sans absorption, aucune
distance n'est finie, et elle rend la cellule du cœur. Seuil, chauffe et essai du budget inchangés.

## La preuve

- L'essai neuf (c9ec3e72, commis avant le code) prend `coeurIrait` au pire, jamais optimisée : 80 000 octets pour 5 000 appels avant,
  moins de 5 000 exigés. Un témoin y lit le même champ et doit être vu ; le corps sans absorption y est aussi.
- À mauvais tirage égal (`ecrireJ3` désoptimisée), la base donne de 58 144 à 66 392 octets (15 passes), le remède de 25 568 à 31 952 (13 passes).
- L'outil officiel après le remède, sur duelMiroir : 20 passes une à la fois, 0 rouge (24 288 à 30 984) ; 6 sans compilation concurrente,
  0 rouge ; 20 deux à la fois, **1 rouge** d'une autre cause (ci-dessous), les autres de 23 640 à 28 608.
- La partie est la même : 12 parties (contact et duelMiroir, graines 1 à 3, chaque trame comparée ; lieux Détour, Contact et Lampe au
  Scripté, graines 1 et 2) donnent les mêmes empreintes qu'à la base. 214 essais sur 214 (cœurs, trame, pouls, déterminisme, budgets).
- Intégration continue de 9bd30e00 : les six échecs de la dette connue, les mêmes qu'à la base ; 3 112 essais passent sur 3 118.

## Ce qui reste : une seconde cause, bien plus rare, non corrigée

La passe rouge fait 1 200 568 octets. Une passe du même ordre (610 448) a été prise sur la **base**, avec ses traces : ce n'est pas le remède.
Même mécanisme, autres fonctions : `longueurSegment` (structures/extraction.js) et `ligne` (structures/autres.js), d'ordinaire
incorporées, restent hors ligne et interprétées pendant des dizaines ou des centaines de passes des structures. Forcées interprétées, elles
redonnent les octets de la passe fautive : 944 et 464 aux tics 2 001 et 2 003, 9 168 + 464 = 9 632 au tic 2 133. Que la passe à
1 200 568, non tracée, vienne des deux mêmes fonctions est probable, pas démontré.

- **Fréquence** : 2 passes sur 137 ici, base et remède confondus ; aucune de ces 60 vérifications de l'intégration continue.
- **Pourquoi pas ici** : ces fonctions calculent des décimaux par nature, il n'y a pas de lecture à ôter. Sans aucune incorporation, le jeu
  alloue 9,5 Mo en 1 000 tics : tout le tic compte sur elle.
- **Piste** : leur faire lire des tableaux et non l'objet de travail (comme `ecrireSection`, décision 91 b), et les amener à être
  optimisées seules pendant la chauffe des structures. Cela touche le temps de départ du jeu : une décision à part.
