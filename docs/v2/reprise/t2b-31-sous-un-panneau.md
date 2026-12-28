# À reprendre : T2b-31, rien d'utile sous un panneau (décisions 276 a, e, f et 279 e, cahier du J3, § 0.158 et § 0.161)

**Rien n'est codé.** Cette page donne les nombres demandés avant le code. Le lot attend la prochaine phase.

**Le défaut vu.** Un joueur neuf, à 823 × 707, a perdu 3 min 20 à Carmin : sa seconde colonie était au départ sous le panneau Menace. En écran couché, `disposition()` (`src/interface/hud.js`) laisse les marges de la carte à 0.

## Ce qui est couvert au départ (276 a)

« Dessous » : le centre est couvert, ou la moitié de la surface.

**Trente graines par lieu, les parties touchées**, par calcul : les places des taches de chaque graine, sous les boîtes des panneaux mesurées une fois sur la vraie page (graine 113, premier instant).

| lieu | 823 × 707 | 844 × 390 | 390 × 844 | 1400 × 966 |
|---|---|---|---|---|
| Éveil | bilan 3, bulle 1 | 0 | 0 | bulle ou carnet 1 |
| Détour | **Menace 14** | bulle ou carnet 13 | 0 | 0 |
| La lampe | Menace 3 | bulle ou carnet 29 | 0 | 0 |
| Premier contact | **Objectif 11** | bulle ou carnet 7 | 0 | 0 |
| Dédale | bulle ou carnet 19, boutons 11 | bulle ou carnet 17, boutons 11, Objectif 5 | boutons 11 | bulle ou carnet 22, boutons 8 |
| **Carmin** | **bilan 29, Menace 17, Objectif 17**, bulle 7 | bulle ou carnet 30 | 0 | bulle ou carnet 14, bilan 4 |

- **Ce sont toujours des taches.** Aucun cœur ni aucun site d'organe n'est couvert au départ.
- **Limite du calcul** : une boîte change un peu de hauteur avec son texte. Une bulle se ferme ; un panneau, non.

**Sur la vraie page** (`tools/banc/couverts-276.mjs`, relevé `../s1/releves/t2b31-couverts.jsonl`, 216 images : graines 1, 88 et 113, trois instants) : à Carmin, à 823 × 707, une tache est sous la Menace à 95 ou 100 % aux trois graines. En cours de partie (1:00), un flocon y est à 100 % aux trois graines, et un site d'organe à la graine 1. À l'Éveil, graine 113, à 1:00, la bulle « L'Appel 1 d'abord » couvre le cœur et un flocon, à 390 × 844 et à 844 × 390.

**Replier la Menace ne suffit pas.** À Carmin, graine 113, la tache (21, 32) a son centre à 181 px de haut ; repliée en une ligne sous l'Objectif, la Menace irait de 154 à 194 px. **Une piste, pas essayée** : cette ligne en haut, entre l'Objectif et le bilan, où il y a 246 px, et un bilan moins haut. La carte n'aurait peut-être pas à rétrécir.

## Les marques à délai déplacées (279 e)

Les ciseaux d'Azur, sur la vraie page, à l'arrêt : une fiche s'ouvre d'un doigt, puis se ferme (`tools/banc/ciseaux-279.mjs`). **Quatre coupes mesurées** à Premier contact, trois à la graine 1 et une à la graine 88, fiche du cœur (relevé `../s1/releves/t2b31-ciseaux.jsonl`). À trois, les ciseaux ne bougent à aucune taille. À la quatrième, graine 1, à 3:06 :

| taille | déplacés à l'ouverture | encore déplacés après la fermeture |
|---|---|---|
| 823 × 707 | 0 px | **358 px** |
| 844 × 390 | **209 px** | **303 px** |
| 390 × 844 | **108 px** | **108 px** |
| 1400 × 966 | 0 px | 0 px |

(La coupe de la graine 88 n'est pas mesurée à 1400 × 966.)

La cellule coupée, elle, n'avait pas bougé à la mesure. Le joueur neuf l'a vu aussi à Carmin, à 1400 × 966 : de (464, 75) à (383, 155). Son toucher à l'ancien endroit a posé un Appel à 31 cellules de son corps, sans un mot. À lire : `placer` (`src/interface/signes.js`), `ciseauxSous` (`src/interface/controle.js`). La décision : la marque ne bouge pas quand une fiche s'ouvre, et son ancien endroit vaut encore une seconde.

## Le reste du lot, pas mesuré

- **276 (e)** : [Confirmer] bouge de 33 px quand l'aperçu s'allonge. Ancrer le bouton, laisser pousser le texte de l'autre côté.
- **276 (f)** : « Appels libres » dit quand revient chaque Appel pris, par une coupe ou une parade comme après [Lever].

**Bornes à tenir** : aucun cœur, flocon, tache ou site sous un panneau ou un bouton au départ et quand la vue se recadre seule, six lieux, quatre tailles ; la carte perd 10 % de sa taille au plus à 823 × 707 ; dans l'ordre, replier, serrer, puis recadrer.
