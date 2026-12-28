# Contre-épreuve de la tâche S1-1b (paires B et T du lot S1-1, décision 153)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-1b. Tête éprouvée : `j3` = 30588e4, base 8460d6e, 39 commits.
Copie propre : `git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-s1-1b 30588e4`. Les mutations, le rejeu
commit par commit et les comparaisons à la base se font dans trois autres copies jetables. Rien n'a changé dans `src/`,
`tests/` ni `tools/`. Tout est joué **sous charge** (4 cœurs, `nice -n 19`). Pendant une partie de la suite, trois files ont
tourné au lieu de deux. Aucune mesure de coût, aucun run de CI.

**Verdict : tenu.** Toutes les valeurs du rapport sont reproduites, ligne à ligne. Aucun défaut bloquant ni majeur ; trois
mineurs (m1 à m3). **S1-15 et la ligne neuve de J2-41 ne sont pas atteints** : le rapport le dit, et la décision 151 (b, e)
les renvoie dans ce cas au directeur. « Tenu » veut dire ici : fait comme demandé et rapporté exactement, pas que ces deux
seuils passent.

## 1. Critères rejoués

| Critère | Commande | Constat | Verdict |
|---|---|---|---|
| S1-11 | `tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs naif,ecran,inerte,naifTenir,naifContact --json` | naïf 10 mercis sur 10 (médiane 2 551) ; écran 10 victoires sur 10 (3 101) ; inerte 0 ; `naifContact`, que le cahier nomme et que le rapport ne joue pas : 10 sur 10 (2 581) | tenu |
| S1-15, riposte | même sonde, `--riposte10 15`, `20`, `30` | naïf 10 sur 10 aux trois facteurs, parties égales à celles sans riposte ; hors de la bande 5 à 8 | seuil non atteint, comme annoncé |
| S1-15, ligne de J2-41 | `tools/arene.mjs --critere J2-41 --lieu contact --variante scripteSansCoupe --graines 1-20` contre J2-38 | 2 graines sur 20 (3 et 18), il en faut 16 | seuil non atteint, comme annoncé |
| S1-16 (b) | la première sonde, `naif` et `naifTenir`, sans puis avec riposte × 2 | 10 sur 10 sans Tenir, 7 sur 10 avec (3, 4 et 8 perdues) ; aucun seuil posé | publié, reproduit |
| S1-12, J2-38 | `tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte` | Premier contact 15/15 (19/20 sur 1 à 20, graine 18 perdue) ; La lampe 15/15 | tenu |
| S1-12, J2-39 | `--critere J2-39 --lieu contact --variante inerte --graines 1-10` | 0 gagnée sur 10 | tenu |
| S1-12, J1-01, J1-02 | `tools/arene.mjs --critere 1`, puis `2`, graines 1 à 10 | passent (tic 1 242 en moyenne) | tenu |
| S1-13 | `node --test` sur les neuf fichiers du rapport (`ordre`, `siege-s1`, `tenir-s1`, `alloc-s1`, `tenir-ecran-s1`, `merci-ecran-s1`, `sondes-s1`, `juger-mutation`, `verif-j3`) | 101 sur 101 | tenu |
| 153 (a, b, c) | `tests/merci-ecran-s1.test.mjs`, captures regardées | textes conformes à la règle ; mais m1 | tenu |

**Relevés versés** (`docs/v2/s1/releves/`) contre mes parties, champ par champ, hors temps : `s1b-merci-apres-tenir` 20 sur 20,
`s1b-tenir-naif` 20, `s1b-tenir-naif-riposte20` 10, `s1b-j2-41-contact-sans-coupe` 20, `s1b-j2-38-contact` 20,
`s1b-j2-38-contact-apres-tenir` 15, `s1b-j2-38-lampe` 15, `s1b-j2-39-contact` 10. `s1-11` (30 lignes) et `s1-15-riposte*`
(40 lignes) ne diffèrent que par `tenirPosees`, champ ajouté à la sonde après eux.

**Rien d'autre n'a bougé.** Le code de 30588e4 sous les données de lieu de 8460d6e, contre 8460d6e : empreintes égales pour
Le détour, Premier contact et La lampe (Scripté, graines 1 à 8) ; pour Éveil (graines 1 à 10) les deux sorties sont
identiques ; pour Le dédale, `verif-dedale.mjs --variante complet`, les graines 1 et 2 finissent aux mêmes empreintes.

**Suite complète**, `nice -n 19 npm test` à 30588e4 : 2 737 essais, 2 731 passent, 6 échouent, les six de la dette nommée (587,
588, 719, 721, 722, 2507). Aucun intermittent. 2 331 s sous charge. Le rapport n'avait pas rejoué la suite après ses deux
dernières corrections : c'est fait. `npm run verifier` : code 0.

## 2. Essais avant le code

Chaque commit rejoué dans une copie jetable :

| Essai | Échecs | Code | Échecs |
|---|---|---|---|
| a796e1c, puis 3383766 | 8 sur 28, deux fois | dd4a034 | 0 sur 28 |
| 8714d8a | 1 sur 9 | ea2cc91 | 0 |
| 5c8b7aa | 2 sur 2 | 34c973e | 0 |
| 3d6536d ; 803ed84 ; a002f1e | 8 sur 8 ; 11 sur 30 ; 12 sur 50 | 0b6f6b3 | 0 sur 50 |
| f34deec | 1 sur 26 | 367c39d | 0 |
| b63d421 ; 9db526c | 9 sur 25 ; 8 sur 15 | f573939 | 0 sur 33 |
| c7a183b | 1 sur 10 | 61db1e0, puis 4c94693 | 1, puis 0 |
| f292396 ; f5bc39a | 7 sur 8 ; 15 sur 60 | dfd0797 | 0 sur 72 |
| 6980563 | 1 sur 9 | 8ce4d57 | 0 |
| ac556d1 | 1 sur 8 | 959d783 | 0 |

À 61db1e0, l'échec vient de l'essai, qui lisait mal les lignes de la sonde (4c94693 ne change que lui). 8ce4d57 retouche une
ligne de son essai avec le code (le sélecteur CSS) ; 49f30f8 et 5ada2d1 mêlent outil et essais, sans toucher `src/`.
Les 39 messages portent les deux lignes de fin.

## 3. Mutations

`tools/sondes/mutations-s1b.mjs` : **27 sur 27 prises**, dont celles que le cahier nomme (B1 brèche remise, T1 facteur à 1, R1
riposte hors siège).

Les miennes :

| | Genre | Mutation | Résultat |
|---|---|---|---|
| c1 | signe | Z sans son bord (`>= r2`) | prise |
| c2 | signe | `attireTenir` inversé | prise |
| c3 | signe | mort d'Azur lue à `VO_RESTE <= 0` | prise |
| c14 | signe | le siège compte quand Azur n'est pas assiégée | prise |
| c4 | ordre | la cible de Tenir jugée après la portée et le jeton | prise |
| c5 | ordre | dans `appeler`, l'ordre jugé après la case visée | **survit** (m2) |
| c6 | oubli | `siege` perdue à la déclaration de l'objectif | prise |
| c7 | oubli | `riposte10` perdue au chargement | prise |
| c8 | oubli | cellules tenues d'une Tenir non relevées | prise |
| c9 | oubli | type perdu pendant le verrou du remplacer | prise |
| c13 | oubli | la trame oublie l'état assiégé | prise (`victoires-v1`) |
| c10, c11 | oubli | `pousser`, puis `facteurPoussee`, comptent une Tenir du corps | **survivent** (m2) |
| c12 | oubli | « d'abord » accepté sur une Tenir du corps | **survit** (m2) |

Les quatre survivantes, posées ensemble, laissent passer les 1 313 essais des 99 fichiers qui parlent d'Appel, de Poussée ou de
priorité (hors `emergence`, `arene-j2` et `automate-ecran-lieux-j2`).

## 4. Défauts

- **m1 (mineur), une partie reprise d'avant S1-1b affiche une règle qu'elle ne suit pas.** L'état sauvé garde son objectif sans
  `siege`, donc la règle « breche » (la sauvegarde fait foi, décision 76 h). L'écran, lui, dit toujours « 6 s de suite ». Joué :
  partie de Premier contact sauvée au tic 600 sans la donnée, reprise sous le lieu d'aujourd'hui, Azur privée de flocons 90
  tics : le panneau reste à « Elle est sans flocon : 6 s de suite (0/6) », sans merci. La même partie neuve arrive à (6/6) et à
  la merci. *Attendu* : le texte suit la règle de l'état, ou la reprise prend la donnée neuve, ou l'écart est écrit.
- **m2 (mineur), quatre règles écrites sans essai** : c5, c10, c11 et c12 ci-dessus. Le code est juste (joué : `pousser` et
  `prioriser` sur une Tenir du corps rendent « intention inconnue » ; un ordre inconnu hors de la carte, « ordre invalide »).
  *Attendu* : un essai par règle.
- **m3 (mineur), une des deux causes données à la riposte muette est fausse.** Le rapport (§ 3, S1-15) dit qu'Azur « décide une
  fois par pouls ». Elle décide tous les 10 tics (`rivale.js`, `PHASE_RIVALES`). Compté, riposte × 2, naïf, graines 1 à 10 : 95
  décisions pendant le siège ; 136 candidats Appel, dont 6 seulement sur un gisement tenu par le joueur, tous dans une même
  partie, à utilité négative (−4,63), donc jamais doublés. La cause est le choix des cibles, pas la durée du siège.
  *Attendu* : corriger la phrase, et le § 6, point 1, qui parle d'une « cause mesurée étant double ».

## 5. Lecture du diff

Aucun essai sauté, retiré ni renommé ; les formes d'avant sont citées. Données de lieu changées : `siege` et l'aide `tenir` de
Premier contact (151 a, b), l'aide `tenir` de La lampe (J2-50, signalée), inscrites à `recalages.md`. L'écran lit la trame
(champ 47, champ 23), pas l'état logique. Restaurations jouées : `riposte10` survit à l'état creux, à l'instantané et à la
jumelle ; une Tenir verrouillée garde son type et la partie reprise finit à la même empreinte.

## 6. Au directeur

1. Les points du § 6 du rapport restent entiers. Pour la riposte, m3 affaiblit la proposition (iii), allonger le siège : sans
   cible sur un gisement tenu, un siège plus long n'y change rien. La (i), viser la cellule libre la plus proche, attaque la cause.
2. Le Scripté qui coupe met Azur à merci plus tard que sans couper dans 16 graines sur 20 (égal à la 5, plus tôt aux 3 et 9,
   perdu des deux façons à la 18) : à ce lieu, couper ralentit ce joueur.
3. Non rejoué : l'ancienne ligne de J2-41 (« expert sans Trancher »), ni par le rapport ni ici.
