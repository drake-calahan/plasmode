# Jalon 1 : correction du corps (lots 0a et 0b)

Mesures que les arbitrages du directeur demandent de publier (cahier du jalon 1, fin du § 7.3 et fin du § 7.4), et tri
des essais laissés en échec. Chaque valeur vient d'une commande citée.

## 1. J1-06 : grains tournés (arbitrage 1 du lot 0b)

La partie de référence se joue avec ses grains tournés autour du départ (60, 45) de θ = graine × 137,507 764°
(mod 360°), rayon et quantité inchangés : `sceneReference({ grains })` (GRAINS9 par défaut) et
`node tools/anisotropie.mjs --tourner --graines 1-20 --duree 3000 --json` (b = 0,15, avec le joueur scripté). La
trigonométrie reste dans l'outil (`grainsTournes`).

| graine | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| A4 | 0,379 | 0,791 | 0,494 | 0,653 | 0,341 | 0,537 | 0,120 | 0,455 | 0,247 | 0,383 |
| A8 | 0,329 | 0,573 | 0,199 | 0,667 | 0,775 | 0,471 | 0,547 | 0,682 | 0,552 | 0,497 |
| tronçons | 9 | 9 | 11 | 8 | 10 | 8 | 6 | 10 | 7 | 9 |

| graine | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|
| A4 | 0,349 | 0,358 | 0,485 | 0,388 | 0,402 | 0,201 | 0,903 | 0,622 | 0,891 | 0,570 |
| A8 | 0,247 | 0,322 | 0,879 | 0,378 | 0,395 | 0,363 | 0,678 | 0,048 | 0,730 | 0,327 |
| tronçons | 6 | 11 | 7 | 9 | 9 | 7 | 9 | 10 | 9 | 8 |

- **Tronçons des 20 parties réunis** (172 tronçons, 1 745 cellules) : **A4 = 0,126**, A8 = 0,411.
- **Plancher de bruit** (`plancherBruit` : les mêmes 172 longueurs, directions tirées au hasard, 20 000 tirages fixés) :
  A4 = 0,069, A8 = 0,069 ; A4 ≤ 0,15 dans 97,7 % des tirages.
- **J1-06 (A4 ≤ 0,15 sur l'ensemble) : tenu.** Les troncs ne préfèrent ni les axes ni les diagonales une fois la
  disposition des grains retirée de la mesure. A8 reste six fois au-dessus du plancher : les tronçons suivent les huit
  directions de la maille (la croix), ce que J1-06b traite (cap continu, lot 0b, § 3).
- Par graine, A4 reste au-dessus de 0,15 sauf pour la graine 7 : 6 à 11 tronçons par partie ne mesurent pas une
  direction (plancher de 0,316 à 8 tronçons, lot 0b, § 3).
