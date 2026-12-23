# Lot S1-1e du sprint S1 : politiques, banc et clôture du lot S1-1

Cahier du sprint S1 (`docs/v2/s1/SPEC.md`), § 4.3, paire E ; décisions 153 (f) et 154 (b, j, k, o, p) (§ 0.36 du cahier du J3).
Base : `j3` = 5308715. Tout le travail est sur `j3`, essais d'abord (vus échouer), puis code. Toutes les mesures sont prises
**sous charge** : 4 cœurs partagés, `nice -n 19`. Aucune mesure de coût, aucun run de CI. Le bilan du lot entier est dans
`docs/v2/s1/lot-s1-1.md`.

**En bref.**

| Point | Verdict | Valeur |
|---|---|---|
| La politique à l'écran lit le trait de service | **fait** | elle ne lit que l'écran ; champ 50 refait depuis `epingles[].service` |
| S1-12, acte I et Dédale | **tenu** | Scripté 10 sur 10 à chacun des cinq lieux ; inerte 0 |
| 154 o.3, Le détour, S1-10 | **3,56 %** (5,7 % à S1-1f, pour 5 %) | gagné par la politique seule ; la cause reste (§ 5, 1) |
| 154 o.4, La lampe à l'écran, graine 7 | **gagnée** | écran 30 sur 30, graines 1 à 30 |
| 154 o.2, ligne d'état sous Morsures seules | **fait** | « Aucun Appel : mordre n'attire pas ton corps. Touche un endroit pour l'y envoyer. » |
| 154 o.5, essai des fichiers de lieu | **fait, plus étroit que la décision** | `tests/politiques-s1e.test.mjs` : `usureMorsure` n'est exigée que sous `service: "relatif"` ; Carmin et Le dédale gardent le jeton de leurs Morsures en T1 (accepté, 154 r.1) |
| 154 p.4, bulle du Délié (n3) | **fait** | S1-05 : 0 manquement, 153 relevés, vrais dessins |
| m1 à m3 de contre-v1.md ; n1, n2 de contre-s1-1f-b.md | **faits** | § 1.3 |
| Banc « Montrer au client » | **fait** | 15 captures, regardées (§ 3) |
| Deux défauts trouvés au banc | **corrigés** | § 1.2 |
| Suite complète, seule sur la machine | **6 échecs, ceux de la dette** (2 956 essais) | § 4 |

**Personne n'a encore joué cette version.** Le joueur neuf (S1-14) passe après cette tâche.

## 1. Fait

### 1.1 Les politiques (chaque étape changée est un Choix)

`observer()` rend maintenant, pour chaque épingle, ce que l'écran dessine : trait plein ou « en attente », « d'abord », « s'use dans N ».

| Politique | Étape | Avant | Maintenant (Choix) |
|---|---|---|---|
| Le détour (`politique-detour.js`) | la Poussée de la parade | vers l'épingle la plus proche du flocon riche | la plus proche **parmi celles qui avancent** ; aucune : il attend |
| La lampe (`politique-lampe.js`) | 5, la Poussée du cœur repu | l'épingle la plus proche de la tache riche | la même restriction |
| La lampe | 4, un Appel est à sa cible | au point exact | à 3 cellules près : le doigt pose l'épingle à côté |
| La lampe | 4, une épingle usée | oubliée ; son gisement reste « appelé » 600 tics | son jeton est dû, une fois ; son gisement redevient libre |

- Pourquoi : une Poussée vers une épingle qui n'avance pas ne la fait pas venir, et suspend son usure. C'était la cause de 154 (o) 3.
- **Éveil et Premier contact ne changent pas.** Une tolérance pareille à celle de La lampe, essayée à Premier contact, ne gagnait rien.
- Aucune donnée de lieu ne change. `src/logique/` non plus : les parties d'avant se rejouent telles quelles.
- Limite connue : la politique ne touche jamais « d'abord » (`prioriser` refuse une Morsure, et aucune étape n'en a besoin).

### 1.2 L'écran

- **Mordre n'attire pas le corps** (o.2) : la ligne d'état le dit quand seules des Morsures sont posées.
- **La bulle du Délié** (n3) cherche sa place comme les autres quand un panneau est ouvert sous l'Économie.
- **Défaut trouvé sur une capture** : un refus, gardé 9 s, se lisait encore sur la carte de fin (Premier contact, graine 1 :
  « Refus : hors du territoire » sur « Acte I · Jour 3 »). Il se tait maintenant sous une carte pleine (b87d153, 4c80be6).
- **Défaut trouvé au banc des gestes** : au Détour, graine 3, la bulle « Ton Appel » couvrait une autre épingle du joueur. Le toucher
  fermait la bulle au lieu d'ouvrir la feuille. La bulle ancrée à la carte évite maintenant les autres épingles du joueur (celles du Délié et du scalpel depuis les
  finitions de T1, § 7) : 63 cas couverts sur 972
  avant, 0 après (f4f344e, 06ca724).

### 1.3 Les mineurs

| Mineur | Fait |
|---|---|
| m1 (contre-v1.md), taille du banc de V1 | textes de `lot-v1.md` et de la sonde corrigés (1dc838c) |
| m2, m3 (contre-v1.md), garde `fin > tic` et ordre des menaces | essai dans `ecran-s1e`, mutations X2, X2s, X2r et M3 prises |
| n1 (contre-s1-1f-b.md), un essai retouché dans un commit de code | dit dans `lot-s1-1f.md` (1dc838c) |
| n2, six gardes sans essai | essais, mutations L4 à L6, L9, L13 à L15 prises |
| n3 | § 1.2 |

### 1.4 Commits (sur `j3`, après 5308715)

| Essais → code | Contenu |
|---|---|
| 0360100 → 33db303 | trait de service, politiques, ligne d'état, bulle du Délié |
| 8dc28b3 | essais : quatre mutations survivaient |
| b87d153 → 4c80be6 | un refus sous la carte de fin |
| f4f344e → 06ca724 | la bulle évite les épingles |
| 02fe73e, d207f1b, 805d0c6 | outils : `mutations-s1e.mjs`, `t1-captures.mjs`, `conteneur.mjs --images finies`, motifs de R3 (i3) et M8 (p1) |
| 1dc838c, 74c8a6d, 12c10ef | textes, relevés, captures |

## 2. Les critères, rejoués

Relevés : `docs/v2/s1/releves/s1e-*`. Les parties sont jouées à 8dc28b3 ; depuis, seuls `hud.js` et `ecran-j2.js` ont changé.
S1-01 à S1-07 sont mesurés à 06ca724, le code livré. Toutes les commandes sous `nice -n 19`, toutes sous charge.

| Critère | Seuil | Valeur | À S1-1f | Commande |
|---|---|---|---|---|
| S1-01 | 100 % au tic 0, 0 muet | **53 sur 53**, 0 muet | 55 sur 55 (S1-1d) | `IMAGES=finies node tools/banc/gestes-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graine 3` |
| S1-02 | ≤ 5 % ; 0 des cinq | **0 sur 53** ; 0 des cinq | 0 sur 55 | la même |
| S1-03 | 11 sur 11 | **0 coup sans lieu ou cause**, 18 parties, 43 coups | tenu à S1-1d | `node tools/sondes/ecran-s1.mjs --lieux eveil,detour,contact,lampe,carmin,dedale --graines 1-3 --json` |
| S1-04 | n sur n | **26 essais sur 26** ; 8 gestes du banc | tenu | `node --test tests/gestes-s1.test.mjs` |
| S1-05 | 0 manquement | **0** sur 153 relevés et 1 948 boutons ; 0 texte coupé | 0, dessins WebGL coupés | `IMAGES=finies node tools/verifier-ecran.mjs --fenetre --json` |
| S1-06 | n sur n | **120 pouls sur 120**, 120 pertes dites sur 120, graines 1 à 3 | tenu | celle de S1-03 |
| S1-07 | 0 | **0 mot interdit** | 0 | celle de S1-03 |
| S1-08 | ≤ 50 tics ; ≥ 9 | **29 tics** ; **10 sur 10** ; A usée 0 | 29 ; 10 | `node tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30`, puis `--dabord` |
| S1-09 | n sur n | **62 essais sur 62** | verts | `node --test tests/pouls-s1.test.mjs tests/dabord-s1.test.mjs tests/trame-s1.test.mjs tests/ressenti-s1.test.mjs` |
| S1-10, écran | ≤ 5 % | Éveil 0 ; **Le détour 3,56** ; Premier contact 0 ; La lampe 0,09 ; Dédale 0 | Détour 5,7 | `node tools/sondes/usure-s1.mjs --lieux … --graines 1-10 --causes --json` |
| S1-10, Scripté au Dédale | 0 sur 86 | **0 sur 87** | 0 sur 87 | la même, `--joueur scripte` |
| S1-11, naïf | ≥ 7 mercis | **8** (perd 7 et 10) | 8 | `node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs ecran,naif,naifTenir,naifContact,inerte --json` |
| S1-11, écran | ≥ 9 victoires | **9** (perd 5) | 9 | la même |
| S1-11, inerte | 0 merci | **0** | 0 | la même |
| S1-12, J1-01, J2-38 | au moins comme avant | **10 sur 10** à chacun des quatre lieux | 10 | `node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10` ; `--critere 1` ; `node tools/sondes/j238-eveil.mjs 1 10` |
| S1-12, J1-02, J2-39 | 0 victoire | **0** partout | 0 | `--critere 2` ; `--critere J2-39 --variante inerte` |
| S1-12, J3-68 | 10 | **10 sur 10**, tics 5 330 à 6 090 | 10 | `node tools/verif-dedale.mjs --variante complet --graines 1-10` |
| S1-13 | n sur n | **76 essais sur 76** | verts | `node --test tests/{ordre,tic,alloc-s1,siege-s1,tenir-s1,appels-s1}.test.mjs` |
| S1-16 (b), naïf avec Tenir | publié | **7** (perd 4, 5, 8) ; 6 303 cellules perdues, contre 735 sans Tenir | 7 | celle de S1-11 |

- **53 gestes au lieu de 55.** Les deux absents, « sans Appel libre » à Premier contact, ne se jouent que si tous les Appels sont pris.
  Un Appel restait libre dans cette partie. Leur refus reste couvert par `tests/gestes-s1.test.mjs`.
- **S1-03** : ces parties ne montrent que trois sortes de coup (18 fins, 6 scalpels, 19 branches déliées). Les huit autres
  tiennent sur trames fabriquées, essais et captures, comme à S1-1d (`tests/ecran-s1.test.mjs`, `tests/ressenti-s1.test.mjs`).
- **S1-05 vaut enfin avec les vrais dessins** : le banc attend la fin de chaque image (`--images finies`).
- **Écran, au-delà de la graine 10** : Le détour, graines 11 à 30, 19 sur 20 (perd 17), 2,81 % ; La lampe 20 sur 20, 0,03 %.
  Relevés `s1e-usure-ecran-detour-11-30.jsonl` et `s1e-usure-ecran-lampe-11-30.jsonl`. Pendant le réglage, Le détour est passé de
  11 à 14 victoires sur 15 aux graines 16 à 30, qui n'ont pas servi à choisir (relevé d'avant non versé).
- **La lampe, graine 7**, gagne aux 12 bruits du doigt essayés (0 à 14 px). Elle se perdait dès 11 px avant (relevé non versé).
- **Carmin** (non livré, sans usure en T1) : 22,2 %, 0 victoire à l'écran ; le Scripté y perd aussi (72, 79 et 78 P sur 100).

## 3. Les captures

`docs/v2/s1/captures/t1/`, 1400 × 966, Chromium sans tête, vrais dessins WebGL, 0 erreur de page. Toutes regardées.
Commande : `node tools/conteneur.mjs tools/banc/t1-captures.mjs --images finies …` (en-tête du fichier).

| Demandé | Fichier | Ce qu'on y voit |
|---|---|---|
| deux épingles servies et leurs traits | `epingles-01-deux-servies` | Éveil : deux épingles, un trait plein du corps à chacune, « Appels libres : 0 » |
| une épingle qui s'use | `use-01-une-epingle-s-use` | Le détour : « s'use dans 0:15 » sur une épingle, trait orange |
| scalpel possible, puis daté | `scalpel-01-possible`, `scalpel-02-date` | « Scalpel possible à 6:00 », puis « Scalpel dans 2:58 », cercle rouge sur le corps et bulle |
| un Délié avec sa croix | `scalpel-03-delie-croix` | croix, « Rompu ici : capillaire trop fin », puce « 1 corps délié », ligne du carnet |
| un gisement tenu à Premier contact | `tenu-01-bras-tenu-riposte`, `tenu-02-feuille-tenir` | un gisement tenu, au contact d'Azur, « ta cellule tombe dans 2 pouls » ; sa feuille. (Forme d'avant : « un bras tenu sous la riposte » ; le siège est rompu à cet instant, donc la riposte ne joue pas : n1 de `contre-s1-1e.md`) |
| la feuille gisement | `gisement-01-feuille-gisement` | Carmin : « Gisement de P · reste 120 P », trois crans, [Appel] |
| la merci d'Azur par le siège | `merci-01-merci` | siège 6 sur 6, « Azur à ta merci, encore 0:18 », Dévorer ou Épargner |
| les cartes de fin | `merci-02-carte-de-fin`, `fin-*` | quatre victoires de l'acte I, plus une défaite qui dit pourquoi et comment gagner |

- **La riposte de `tenu-01` est allumée par le banc** (`riposte10`, × 2) **mais ne joue pas à l'instant de l'image** : Azur n'y est pas assiégée. Aucun lieu livré ne la porte.
- **Premier contact, graine 5**, se gagne au navigateur alors que la sonde la perd. La sonde joue en 823 × 707, la capture en 1400 × 966 ; je n'ai
  pas cherché plus loin.
- Les captures `tenu`, `merci` et `fin` précèdent 06ca724, qui ne change que la place d'une bulle ; trois des cartes de fin
  précèdent aussi 4c80be6, et aucun refus n'y est visible.
- **Deux gênes vues, non corrigées** (`use-01`) : un refus couvre l'étiquette « Scalpel 2:51 » ; « 5 sur 8 » passe sous le cercle de l'Objectif.

## 4. Essais

- **Vus échouer avant leur code** : `politiques-s1e` 6 sur 7 et `ecran-s1e` 3 sur 7 (0360100) ; « un refus : sous la carte, dès qu'elle
  s'ouvre » (b87d153) ; « une bulle ne cache pas une autre épingle » (f4f344e, 63 cas sur 972). Les autres essais de `ecran-s1e`
  couvrent des gardes déjà là : leurs mutations le prouvent.
- **Trois essais refondus, forme d'avant citée** : les clés d'une épingle (`observer`), la table MONTRE (`scriptes`), la ligne d'état sous
  une Morsure seule (`ecran-s1f`).
- **Mutations** : `node tools/sondes/mutations-s1e.mjs <copie>`, 34 sur 34 prises. R3 de `mutations-i3` et M8 de `mutations-p1`,
  dont le texte visé avait changé, sont recalées et prises.
- **Suite complète**, seule sur la machine (154 p.6) : 2 956 essais, 2 950 passent, **6 échouent**, les six de la dette
  nommée (601, 602, 770, 772, 773, 2725) ; aucun intermittent ; 3 470 s sous `nice -n 19`. Code joué : 805d0c6, plus les relevés et captures.
  `npm run verifier` : code 0.

## 5. Au directeur

1. **S1-10 au Détour.** Le 3,56 % vient de la politique, pas de la règle : une Poussée suspend toujours l'usure d'une épingle qui
   n'avance pas. Un joueur qui pousse mal retrouve le 5,7 %. Le registre garde « non atteint » pour S1-1f (154 o.3). À remesurer en T2.
2. **Le détour reste sensible** (154 o.7) : un réglage voisin de la parade du Scripté perd 1 à 5 parties sur 15. C'est un risque pour le joueur
   neuf : s'il perd là, la cause peut être l'étroitesse du lieu, pas son écran.
3. **Premier contact** : écran 9 sur 10, naïf 8 sur 10, acceptés pour T1 (154 o.1, o.2). Restent proposés pour T2 : accrocher un Appel
   à un passage ; une Morsure qui attire le corps.
4. **Tenir dessert toujours le naïf** (7 contre 8, et près de neuf fois plus de cellules perdues). À trancher en T2.
5. **Les deux gênes du § 3** : proposition, la ligne des refus évite les étiquettes de la carte.

## 6. Écarts et limites

- **Registre.** `docs/v2/j3/criteres.json` refuse tout critère hors du cahier du J3 (`tests/criteres-j3.test.mjs`). Les verdicts S1-01 à
  S1-16 sont donc dans `lot-s1-1.md` et `docs/v2/j3/taches.md`.
- Un seul navigateur, Chromium sans tête, dessins calculés par le processeur. Aucun vrai téléphone, aucune mesure de fluidité.
- Ni la politique à l'écran ni le Scripté ne disent si l'écran est clair pour quelqu'un : c'est S1-14.

## 7. Finitions de T1, après la contre-épreuve (directeur, décision 154 q.5 et r)

Sur `claude/s1-finitions`, pendant la partie du joueur neuf, puis versé dans `j3`. Essais d'abord (`tests/finitions-s1.test.mjs`, 4 vus échouer).

| Point | Avant | Maintenant |
|---|---|---|
| n2, bulles sur une épingle (1 000 tirages de trois épingles, à chaque taille) | la bulle du Délié : 74 en 1400 × 966 ; celle du scalpel : 1 | 0 et 0, aux deux tailles, sans couper de panneau |
| q.5, la ligne d'un refus sur « Scalpel 2:51 » | toujours à 96 px du haut | juste au-dessus ou au-dessous de la menace, et la bulle l'évite là où elle est |
| q.5, « 5 sur 8 » sous l'anneau de l'Objectif | écrit dans l'anneau | autour de l'anneau, sans couvrir une épingle ; « s'use dans N » aussi |
| n3 | Z7, Z8, Z9, Z15, Z27 sans essai | un essai chacune, vues prises |

- **Z14** (une épingle pèse plus qu'un panneau) n'a plus d'effet : dès qu'une place proche couvre une épingle ou un panneau, la bulle cherche
  sur l'écran entier une place qui ne couvre ni l'une ni l'autre. Aucun essai ne la prend, et c'est dit ici.
- Les motifs N1, N5, N6 (`mutations-s1e`) et B2 (`mutations-s1f`) suivent le code.
