# Lot S1-1 du sprint S1, « ressenti » : bilan de T1

Cahier : `docs/v2/s1/SPEC.md`, § 4.3 ; décisions 151 à 154. Six tâches, a à f, sur `j3`, de 2549a5d à la fin de S1-1e. Ce bilan
reprend chaque critère S1-01 à S1-16 avec la valeur du code livré, mesurée à S1-1e. Tout est mesuré **sous charge** (4 cœurs
partagés, `nice -n 19`). Aucune mesure de coût, aucun run de CI.

**En bref.** Quand le joueur donne un ordre, l'écran répond à l'image suivante ; quand il subit un coup, l'écran dit où et
pourquoi. Le corps ne va plus que là où le joueur l'envoie. Premier contact se gagne par le siège, et l'écran l'explique.

- **Tenus : S1-01 à S1-09, S1-11 à S1-13**, et S1-10 avec le joueur automatique d'aujourd'hui.
- **Non tenu : S1-15** (la riposte d'Azur ne joue jamais). Reportée en T2, comme S1-16 (a) et (c).
- **Pas encore mesuré : S1-14**, le joueur neuf. C'est la seule preuve qui dira si le ressenti est bon. **Personne n'a encore joué.**

## 1. Les tâches

| Tâche | Ce qu'elle apporte | Résultat | Rapport |
|---|---|---|---|
| S1-1a | plusieurs Appels servis à la fois, « d'abord », épingles qui s'usent, 2 à 4 jetons par lieu | tenue | `lot-s1-1a.md` |
| S1-1b | siège sans brèche ; Tenir ; riposte codée mais non livrée | siège et Tenir livrés ; S1-15 et J2-41 non tenus | `lot-s1-1b.md` |
| S1-1c | aucun refus muet ; la cause de chaque rupture ; faim et budget du pouls dans la trame | tenue | `lot-s1-1c.md` |
| S1-1d | l'écran du ressenti : retours, coups subis, fenêtre, P unique, mots | tenue après corrections | `lot-s1-1d.md` |
| S1-1f | le corps n'obéit qu'au joueur (décision 154) ; l'Appel en épingle ; la Morsure s'use | tenue après corrections ; S1-10 au Détour non atteint | `lot-s1-1f.md` |
| S1-1e | politiques qui lisent le trait de service ; deux défauts d'écran corrigés ; banc et clôture | tenue ; contre-épreuve à venir | `lot-s1-1e.md` |

Contre-épreuves : `contre-s1-1a.md`, `-1a-b`, `-1b`, `-1c`, `-1d`, `-1d-b`, `-1f`, `-1f-b`.

## 2. Les critères

Relevés de S1-1e : `docs/v2/s1/releves/s1e-*`. Toutes les commandes sous `nice -n 19`, sous charge.

| Critère | Seuil | Valeur livrée | Verdict | Commande |
|---|---|---|---|---|
| S1-01 retour à l'image qui suit | 100 % au tic 0, 0 muet | 53 gestes sur 53, 0 muet | **tenu** | `IMAGES=finies node tools/banc/gestes-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graine 3` |
| S1-02 effet voulu à 10 s | ≤ 5 % sans effet, 0 des cinq | 0 sur 53, 0 des cinq | **tenu** | la même |
| S1-03 lieu et cause de chaque coup | 11 sur 11 | 11 sur 11 : 3 vus en parties jouées ici (43 coups, 0 sans cause), les autres par essais et captures | **tenu**, dont une part sur trames fabriquées | `node tools/sondes/ecran-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graines 1-3 --json` ; `node --test tests/ecran-s1.test.mjs tests/ressenti-s1.test.mjs` |
| S1-04 aucun geste perdu | n sur n | 26 essais sur 26, 8 gestes du banc | **tenu** | `node --test tests/gestes-s1.test.mjs` |
| S1-05 tout bouton dans la fenêtre | 0 manquement | 0 sur 153 relevés, 1 948 boutons, trois tailles, vrais dessins | **tenu** | `IMAGES=finies node tools/verifier-ecran.mjs --fenetre --json` |
| S1-06 une seule grandeur de P | n sur n | 120 pouls et 120 pertes sur 120, graines 1 à 3 | **tenu** | celle de S1-03 |
| S1-07 aucun mot du code | 0 | 0 aux six lieux | **tenu** | celle de S1-03 |
| S1-08 plusieurs points | ≤ 50 tics ; ≥ 9 sur 10 | 29 tics ; 10 sur 10 | **tenu** | `node tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30`, puis `--dabord` |
| S1-09 trait de service | n sur n | 62 essais sur 62 | **tenu** | `node --test tests/pouls-s1.test.mjs tests/dabord-s1.test.mjs tests/trame-s1.test.mjs tests/ressenti-s1.test.mjs` |
| S1-10 les jetons reviennent, à l'écran | ≤ 5 % par lieu | Éveil 0 ; Le détour 3,56 ; Premier contact 0 ; La lampe 0,09 ; Dédale 0 % | **tenu par la politique neuve ; non atteint à S1-1f (5,7 % au Détour)** : § 3 | `node tools/sondes/usure-s1.mjs --lieux eveil,detour,contact,lampe,dedale,carmin --graines 1-10 --causes --json` |
| S1-10, Scripté au Dédale | 0 usée sur 86 | 0 sur 87 | **tenu** | la même avec `--joueur scripte` |
| S1-11 Azur à merci | naïf ≥ 7 ; écran ≥ 9 ; inerte 0 | 8 ; 9 ; 0 | **tenu**, moins large qu'à S1-1b (10 ; 10 ; 0) | `node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs ecran,naif,naifTenir,naifContact,inerte --json` |
| S1-12 acte I et Dédale | chacun à son seuil | Scripté 10 sur 10 aux cinq lieux ; inerte 0 | **tenu** | `node tools/arene.mjs` (J1-01, J1-02, J2-38, J2-39), `node tools/sondes/j238-eveil.mjs 1 10`, `node tools/verif-dedale.mjs --variante complet --graines 1-10` |
| S1-13 déterminisme, matière, allocation | n sur n | 76 essais sur 76 | **tenu** | `node --test tests/{ordre,tic,alloc-s1,siege-s1,tenir-s1,appels-s1}.test.mjs` |
| S1-14 joueur neuf | gagne Premier contact 1 fois sur 2, nomme ≥ 80 % des causes | — | **non mesuré** : l'agent suivant | — |
| S1-15 défi d'Azur | naïf 5 à 8 | naïf 10 sur 10 à × 1,5, × 2 et × 3 (S1-1b) ; J2-41 : 2 graines sur 20 pour 16 | **non tenu, non adopté**, T2 | celle de S1-11 avec `--riposte10 15`, `20`, `30` |
| S1-16 (a) scène des coupes | n sur n | — | **T2** | — |
| S1-16 (b) naïf avec Tenir | publié, sans seuil | 7 sur 10, contre 8 sans ; 6 303 cellules perdues contre 735 | **publié** | celle de S1-11, `naifTenir` |
| S1-16 (c) pont de Carmin | branche gardée | — | **T2** | — |

S1-15 n'a pas été rejoué depuis S1-1b, donc pas sous « le corps n'obéit qu'au joueur ».

**Suite complète**, seule sur la machine : 2 956 essais, 2 950 passent, **6 échouent**, les six de la dette
nommée (601, 602, 770, 772, 773, 2725) ; aucun intermittent ; 3 470 s sous `nice -n 19`. Code joué : 805d0c6, plus les relevés et captures.
`npm run verifier` : code 0.

## 3. Ce qui n'est pas atteint ou reste fragile

1. **S1-10 au Détour.** S1-1f mesure 5,7 % pour 5 %, écart accepté pour T1 (154 o.3). Les 3,56 % d'aujourd'hui viennent du seul joueur
   automatique, qui ne pousse plus vers une épingle arrêtée. **La cause reste** : une Poussée suspend l'usure. À remesurer en T2.
2. **Premier contact est moins sûr qu'avant S1-1f** : écran 9 (perd 5), naïf 8 (perd 7 et 10). Accepté (154 o.1 et o.2).
3. **Le détour est étroit** : un réglage voisin de la parade du Scripté perd 1 à 5 parties sur 15 (154 o.7). Risque pour le joueur neuf.
4. **Tenir ne sert pas encore** : le naïf perd plus avec que sans.
5. **La coupe n'est plus nécessaire** à Premier contact ; coupe et Tenir y restent des aides (154 j).

## 4. Reporté en T2

La cause 7 d'une rupture, les trois fins de verrou, la riposte d'Azur (voies i et ii), S1-16 (a) et (c), l'accrochage d'un Appel à un passage, une
Morsure qui attire le corps, la remesure de S1-10 au Détour.

## 5. « Montrer au client »

Quinze captures dans `docs/v2/s1/captures/t1/`, 1400 × 966, vrais dessins, décrites une à une dans `lot-s1-1e.md` § 3. Une réserve
à dire avec elles : la riposte de `tenu-01` est forcée par le banc, aucun lieu livré ne l'a.

Le joueur neuf répond aussi aux deux questions de la décision 154 (k) ; un « oui » renvoie le lot.
