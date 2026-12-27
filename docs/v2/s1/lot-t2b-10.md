# Lot T2b-10 : la carte dit d'où mange son cœur, et par où le couper (décisions 217 b, 218, 221 b, 223, 224 et 227, cahier du J3)

*Rapport en cours. Le § 4 est écrit et poussé avant l'ouverture des graines 2401 à 2600.*

## 4. Le jugement de 217-3, écrit avant d'ouvrir les graines (décision 227)

La question : la phrase et le trait que l'écran propose servent-ils à quelque chose, face à un joueur qui coupe de lui-même ?

**Le lecteur.** Le joueur du plan (`vivres`, `trancher` ou `assaut`), qui trace en plus le trait que l'écran propose, deux secondes après l'avoir vu, si un Appel est libre.

**Le naïf.** Le même joueur du même plan, sur la même graine. Il ne lit rien de ce que l'écran propose.

- *Quand* : il regarde deux fois par seconde. Dès que le cœur d'Azur est en vue, qu'une cellule d'Azur est à portée de sa Lame et qu'un Appel est libre, il coupe.
- *Où* : à la cellule d'Azur à portée la plus proche de son cœur, en travers de la ligne qui va du cœur à elle. Le trait est aussi long que la lumière le permet, douze cases de chaque côté au plus, comme le trait proposé. Il ne passe jamais sur le cœur, qui arrêterait la Lame.
- *Combien* : au plus autant de coupes que le lecteur en a tracé dans la même partie. Le lecteur joue donc d'abord.
- *Entre deux coupes* : aucun délai.

Le code : `suivreEcran(…, { naif: { coupes, repit: 0 } })` et `coupeSansLire(vue, 'proche')`, dans `tools/sondes/suivre-ecran.mjs`. La commande : `node tools/sondes/plans-contact.mjs --plans … --suit --naif 0 --graines 2401-2600`.

**Le réglage, sur les graines 501 à 600** (100 graines, trois joueurs). Un seul réglage restait libre, le délai entre deux coupes : 0, 10 ou 30 secondes. Les trois donnent les mêmes 300 parties, parce que le lecteur ne trace jamais plus d'une coupe par partie. On garde le plus simple, sans délai.

| joueur | lecteur | naïf | le lecteur gagne, le naïf perd | l'inverse | coupes, chacun |
|---|---|---|---|---|---|
| vivres | 86 | 86 | 0 | 0 | 21 |
| trancher | 66 | 60 | 6 | 0 | 29 |
| assaut | 98 | 87 | 11 | 0 | 52 |
| **ensemble** | **250 sur 300** | **233 sur 300** | **17** | **0** | 102 |

**La règle.** Les trois joueurs réunis, test des signes sur les paires qui diffèrent, p < 0,05 en faveur du lecteur. Graines 2401 à 2600, lues une fois. S'il y a moins de six paires différentes, 2801 à 3000 s'ouvrent une fois et les deux se réunissent.
Si le lecteur ne bat pas le naïf, le trait proposé s'en va, et l'écran dit seulement le moment.

**Publié à côté, sans borne** : le même joueur qui coupe au même moment que le lecteur, mais au plus près du cœur d'Azur. Il a le moment de l'écran, pas l'endroit. Au tri : + 4 − 0 pour le lecteur (p = 0,125).
