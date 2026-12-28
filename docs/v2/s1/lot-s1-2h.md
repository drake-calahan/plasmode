# Tâche S1-2h du sprint S1 : un Appel ne va pas de lui-même sous une lampe (décision 188)

Branche `claude/barre-ordres`, partie de c1f91d88 (même `src` que 2e3c600f). La tâche écrit la décision 188 (§ 0.70 du cahier), points (a) à (d), prise après la contre-épreuve de
S1-2c3 (`contre-s1-2c3.md`). Le point (e) ne change rien : six seuils gardés, et l'ordre des lignes a maintenant son essai.

**En bref.** À La lampe, un Appel posé sur une odeur emmenait le corps sous la lampe que le laborantin venait d'annoncer. Il reste maintenant où le joueur l'a posé, et la partie
retrouve sa durée d'avant : 4 520 tics au lieu de 4 940. Le doigt sur une pierre près d'Azur, l'écran n'ouvre plus de Morsure sans [Appel ici] : 0 sur 3 328, contre 1 215. Les cinq critères sont tenus.

## Au directeur : trois précisions sur la condition

La condition de 188 (a) est vraie à chaque révélation vue, et elle est écrite telle quelle. Trois cas à confirmer :

1. **La lampe à deux octants du Dédale et de Carmin n'est pas concernée.** Elle n'a pas de place à l'écran et ne brûle rien : 161 (k) y reste entière. Dans six parties du joueur scripté
   (graines 1 à 3 de chaque lieu), 19 Appels suivent un flocon, aucun pendant qu'une lampe est annoncée ou allumée.
2. **Un flocon révélé au tic même de l'annonce serait encore suivi**, parce que l'étape des odeurs passe avant celle du laborantin. Lu dans le code, pas vu en partie : à La lampe l'annonce
   est au tic 1 799, et la première révélation du flocon visé au tic 2 217.
3. **La place se juge cellule par cellule.** Un flocon à cheval sur le bord du disque serait encore suivi, sur une cellule hors de la lampe. À La lampe le cas n'existe pas : le flocon
   visé, de rayon 2, tient tout entier dans le disque, de rayon 4.

## 1. Fait, et où

| Point | Avant | Maintenant | Code | Essais |
|---|---|---|---|---|
| 188 (a) | L'Appel suivait le flocon révélé, même sous une lampe annoncée | Une cellule dans le disque d'une lampe annoncée ou allumée ne se vise pas. L'épingle reste où elle est, et l'écran ne dit pas qu'elle a suivi. Lampe éteinte ou lieu sans lampe : comme avant | `sousLampe` (`observateur.js`), `floconSuivi` (`odeur.js`) | `odeur-s2h`, 6 |
| 188 (b), m1 | Le doigt sur une pierre : la Morsure s'ouvrait sans [Appel ici] | La cellule de l'Appel se cherche depuis la cellule d'Azur que la Morsure vise | `appelProche` (`controle.js`) | `gestes-s2h`, 2 |
| 188 (b), l'autre moitié de m1 | Le doigt sur une pierre, sans Morsure sous lui : « mur », et rien n'était offert | La feuille d'Azur s'ouvre avec les deux ordres, et le ruban ne se dit plus refusé | `relacher`, `majRuban` (`controle.js`) | les mêmes |
| 188 (c), m2 | Cinq gardes sans essai | Un essai chacune, vu échouer sous sa mutation | aucun changement | `odeur-s2h` (X13, X22, X23), `gestes-s2h` (X9, X20) |
| 188 (d), m3 et m4 | Une phrase fausse au rapport, une ligne trop courte au registre | Les trois exceptions sont dites (`lot-s1-2c3.md`, § 3) ; la ligne va jusqu'à 4b9bdea3 | aucun | aucun |

La troisième ligne va un peu plus loin que la lettre de 188 (b), qui ne parle que de la Morsure : c'est le même défaut, vu depuis la même pierre.

## 2. Les critères

« Avant 161 (k) » est b409c283, le parent de 880fcc62, joué dans une copie d'archive, sur les mêmes graines et avec le même automate à l'écran.

| Critère | Verdict | Nombres |
|---|---|---|
| 188-1, graines 1 à 20 : 20 gagnées, médiane de 4 600 tics au plus | **tenu** | 20 sur 20, médiane 4 520 (c1f91d88 : 19 sur 20, médiane 4 940) |
| 188-1, graines 21 à 40 : autant de gagnées qu'avant 161 (k), médiane à 3 % | **tenu** | 20 sur 20, médiane 4 530, contre 20 sur 20 et 4 520 : +0,2 % (c1f91d88 : 20 sur 20, médiane 4 950) |
| 188-2, J2-38 à La lampe : 10 sur 10 | **tenu** | 10 sur 10, de 4 420 à 4 600 tics, médiane 4 435 |
| 188-3, Premier contact, Éveil et Détour identiques à 2e3c600f | **tenu** | 24 parties, 24 empreintes identiques. En plus, 17 parties de Premier contact comparées à l'octet, tic par tic : aucun écart |
| 188-4, 10 000 glissers près des deux portes : aucune Morsure sans [Appel ici] | **tenu** | 0 sur 3 328 Morsures, et 0 feuille sans Appel sur 734. Les mêmes glissers sur c1f91d88 : 1 215 Morsures et 28 feuilles sans Appel, et 245 refus « mur » |
| 188-5, les cinq mutations meurent | **tenu** | X9, X13, X20, X22, X23 : 5 sur 5 prises. Toute la sonde rejouée sur le nouveau code : 83 sur 83 |

Commandes, dans l'ordre des critères (`nice -n 10` ou plus, machine partagée) :

```
node tools/arene-ecran.mjs --critere 36 --lieu lampe --graines 1-20 --sortie <f>     (puis 21-40)
node tools/arene.mjs --critere J2-38 --lieu lampe --variante scripte --graines 1-10
node tools/sondes/etat-identique.mjs <copie de c1f91d88> <copie de d8a99546> --parties=4
node tools/sondes/pierre-188.mjs --glissers=10000                                    (puis avec <copie de c1f91d88>)
node tools/sondes/mutations-s2c3.mjs <copie jetable>
```

- **188-1** : `releves/s2h-lampe.jsonl` donne les 120 parties : tic, empreinte, et l'Appel qui a suivi le flocon sous la lampe. Il y en a 13 sur 20 puis 9 sur 20 à c1f91d88, et aucun
  maintenant. Ce relevé est joué à daac2d26, qui a le code de (a) sans celui de (b) ; la commande ci-dessus, rejouée sur le code final, rend les mêmes 40 tics et les mêmes
  40 empreintes.
- **188-3** : `releves/s2h-empreintes.jsonl`, graines 1 à 4 : Premier contact par les plans « trancher » et « vivres », Éveil et Détour par le joueur scripté et par l'automate à l'écran.
- **188-4** : `pierre-188.mjs` est neuve. Le doigt se relâche à deux cellules au plus d'une pierre, là où ton corps et Azur sont tous deux à trois cellules d'elle ; 104 trames de vraies parties, trois tailles
  d'écran ; 4 123 relâchés sur la pierre même.
- **188-5** : `releves/s2h-mutations.jsonl`. O9 à O15, G14 à G16, P23 et P24 sont neuves dans `mutations-s2c3.mjs` ; G6 suit sa ligne. L'essai « une partie où aucune tache n'est
  touchée », rouge avant la tâche, n'est jamais le seul à prendre une mutation.

## 3. Essais

- **Neufs** : `odeur-s2h` (9) et `gestes-s2h` (5). Ceux de (a) et (b) ont été vus échouer dans un commit à eux avant le code : a2757c35, 4 sur 6 (les deux autres gardent ce qui ne
  change pas), et 779cf5c2, 2 sur 2. Ceux de (c) passent sur le code d'avant, qui était juste, et échouent sous leur mutation (f68c4ad0).
- **Refondu** : `sondes-s2c3`, qui compte les mutations. Sa forme d'avant et la décision sont citées sur place.
- **`modele.md`**, § 3.10, dit la règle.
- **Intégration continue** : run 51870150693, sur c63a0aaa (le `src` final) : 3 821 essais, 16 échouent, **les mêmes 16** qu'à c1f91d88 avant la tâche (run 51867728553, 3 808 essais). Six
  sont la dette nommée. Huit viennent de la réunion de T2a et passent à eddf8ee8 (`claude/t2a`, run 51867696386). Les deux derniers y échouent encore : « 164 (h) : la bulle de première rencontre »
  (`affichage-s2c2`) et « décision 74 (b) : la ligne du relais » (`textes-j2`). La tâche n'en corrige aucun.

## 4. Ce qui n'est pas fait

- **Huit parties sur quarante durent encore plus de 4 900 tics à La lampe** (graines 3, 7, 8, 29, 36, 38, 39 et 40), sans aucun Appel sous la lampe. Avant 161 (k), sept dépassaient aussi cette
  durée. La cause n'est pas cherchée.
- La réunion avec S1-2f, qui change aussi `controle.js` (`relacher`, `majRuban`), reste à faire.
