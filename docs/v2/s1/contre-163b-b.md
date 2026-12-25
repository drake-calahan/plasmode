# Seconde contre-épreuve du lot 163 B, « la vraie cause », après ses corrections (décision 70 f)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot. Tête éprouvée : `claude/cause-juste` = df8284e ; corrections : 7781fa6 à df8284e, après `contre-163b.md` (db24322).
Copie propre : `/tmp/contre-163B-b` ; l'historique, les mutations et la réunion se jouent dans des copies jetables. Tout est joué **sous charge** (`nice -n 19`). La suite complète est lue dans la CI.

**Verdict : tenu.** D2 à D6 sont corrigés, reproduits, et chaque correction a un essai qui échoue sans elle. D1 est refusé à raison : la décision 164 (c) le met dans la réunion, où il est tenu aux deux graines.
Restent deux défauts mineurs (m1, m2). m1 va au directeur : une coupe sans effet peut encore être créditée d'une baisse qu'elle n'a pas causée. Je l'ai provoqué ; aucune des 30 cartes de parties entières
qui nomment une coupe ou une Morsure ne le porte (12 au relevé, 7 avec des coupes au hasard, 11 sur la réunion).

## 1. Les défauts de la première contre-épreuve

| Défaut | Constat | Verdict |
|---|---|---|
| **D1** 163-5, graine 13 | Rejoué à df8284e : coupe au tic 1379, faim au tic 1513, 13,4 s ; ce lot seul n'y est pas. **Refus justifié** : § 0.46, « Points (a) à (e) : la réunion des deux lots 163 » et « (c) […] 163-5 est alors exigé aux deux graines ». Rejoué sur la réunion (`claude/ordre-juste`, 0c0e0b3, qui contient df8284e) : faim **0 s** après la coupe aux deux graines (tics 1379 et 1769), jamais avant ; son essai 163-5 exige les 3 s aux deux ; `vivres-coeur-163` et `faim-coupee-164`, 10 sur 10 | refus justifié |
| **D2** la fausse cause d'une victoire en pressant son cœur | L'appel direct de la première contre-épreuve rend maintenant la seule ligne « Tu as pressé le cœur d'Azur 6 s : à ta merci, tu l'as épargnée. » ; avec `siege: true`, les deux lignes. Trois victoires réelles par la pression (assaut 1 et 14, vivres 11) : la voie seule | corrigé |
| **D3** la coupe qui gagne, tue sous 100 S | Soixante parties rejouées : mon relevé est **identique à l'octet** à `163-cartes.jsonl`. Graine 13 : « ta coupe de 3:42 (− 98 S pour Azur) » ; graine 1 : « 9:25 (− 98 S) ». Sans ligne : 20 victoires par la faim sur 40 (25 avant), aucune où le joueur a coupé Azur. La décision 165 (c) ôte ce plancher : la correction est sa lettre | corrigé |
| **D4** un second cœur pris pour une baisse | L'essai rendait « ta coupe de 4:37 (− 520 S pour Azur) » au commit d'essais, et rien après cda459d | corrigé |
| **D5** sept mutations libres | Un essai chacune ; les sept sont prises (G8, G9, J14, J15, H11, F6, J16), N3 aussi (J10) | corrigé |
| **D6** trois silences du rapport | Les trois sont dits (`lot-163b.md`, « Ce que le rapport taisait »). Le cas sans ligne est tranché depuis par la décision 165 (b), à faire dans la réunion | corrigé |

- Le relevé d'avant (`163-cartes-avant.jsonl`) et les cartes de la première contre-épreuve à a387f05, faits chacun de leur côté : 43 victoires, aucune différence.
- **La vraie page** (Chromium), les deux parties rejouées jusqu'à leur carte, [Épargner] et [Confirmer] donnés au doigt, console vide : trancher 13 en **390 × 844**, que l'auteur n'avait pas refait
  (« ta coupe de 3:42 (− 98 S pour Azur) », la carte tient à l'écran), et trancher 9 en 1400 × 966 (« ta coupe de 2:37 (− 287 S pour Azur) », voir § 5).
- `src` : deux fichiers changés depuis a387f05, `ce-qui-a-compte.js` et `textes/fins.js`. `src/logique` et `src/jeu` sont identiques : la table 162-1, la politique d'écran, J2-38 et les empreintes de la première contre-épreuve valent encore.

## 2. Essais avant le code, et mutations

7781fa6 ne touche aucun fichier de `src` et précède cda459d. Rejoué sur son arbre : **3 échecs sur 9**, un par défaut (D3, D4, D2), avec les sorties que son message cite. À df8284e : cinq fichiers d'essais du lot, 30 sur 30 ;
`npm run verifier`, 245 fichiers, code correct. Les essais de D5 (3e862f2) passent d'emblée, leur message le dit. Les six messages portent les deux lignes de fin.

- Mutations de l'auteur : les 14 neuves, les 9 de (j) qui datent d'avant, et V1 à V3 de `mutations-160` : **26 sur 26 prises**. Les 39 autres visent des fichiers inchangés depuis la première contre-épreuve, qui les a toutes prises.
- Les miennes, 17, sur `compte-163`, `fin-contact-s1` et `merci-ecran-s1` : **12 prises**. Signes : le cœur changé compte (T1), la borne comprise (T6), la ligne à la pression (T9), une merci au-delà du compte (T11), Morsure et coupe échangées (T16).
  Ordre : le cœur retenu trop tôt (T2). Oublis : le cœur ou les flocons jamais relus (T3, T4), la merci pas au bout (T10). Et T7, T8, T12 (appétit doublé, plancher de 3 S, l'épargne seule). **Cinq survivent** : voir m2.

## 3. La CI

Run 51685807692, df8284e : 3 161 essais, 3 154 passent, **7 échecs**. Six sont la dette nommée (663, 664, 836, 838, 839, 2899). Le septième (1990) est J2-43 b sur `duelMiroir`, 61 784 octets pour 48 436. Ce n'est pas l'intermittent R2 :
la décision 164 (164-4) le met dans la dette comme intermittent, à rejouer seul. Rejoué seul ici : **vert, 3 fois sur 3**. À 3e862f2 : 9 échecs, dont les deux du motif V3 ; ils sont verts depuis 57f36b0.

## 4. Ce qui reste

**m1, mineur : une coupe sans effet peut être créditée d'une baisse qui n'est pas la sienne.** `src/interface/ce-qui-a-compte.js`, `suivreCompte`. La cause est lue à l'heure : toute baisse dans les 10 tics d'une coupe est « la sienne ». Or le cœur d'Azur
perd et retrouve souvent un bras sans coupe ni Morsure (à la graine 9, parce qu'une cellule du joueur meurt puis repousse au coin d'un lien en diagonale). Au plan « vivres », où le joueur ne coupe jamais, 137 baisses de ce genre
en 12 parties ; dans les phases de contact, une toutes les 8 à 9 s. Le défaut était là avant les corrections ; sans plancher, les petites comptent aussi (110 des 186 relevées font moins de 100 S). Reproduire, à la racine du dépôt :

```
node --input-type=module -e "
import { modules } from './tools/sondes/cartes-163.mjs';
const M = await modules(process.cwd()), s = M.suivi.creerSuiviAzur();
M.arene.partieEcranJ2('contact', 3, { decider: M.plans.joueurDePlan('vivres'), voir: v => M.suivi.suivreAzur(v, s), suivre: P => {
  if (M.partie.mondeDe(P).tic === 2177) M.partie.soumettreJoueur(P, { type: 'couper', x0: 54, y0: 32, x1: 58, y1: 36, cible: 2 }); } });
console.log(M.fins.lignesFin('contact', 'objectif', s.choix, s));" x
```

La carte dit « ta coupe de 3:38 (− 353 S pour Azur) ». Sans cette coupe, la même partie perd les mêmes vivres au même tic (2179 : 431 à 78 S), et au tic de la coupe aucun flocon ne quitte le corps de son cœur. La fréquence, mesurée :

| Mesure | Résultat |
|---|---|
| 16 coupes et Morsures réelles des plans trancher et assaut (les 12 dites à la carte, et 4 autres), rejouées sans l'ordre | 15 fois la baisse disparaît ; la seizième (graine 9) est bien coupée au tic même, voir § 5. **0 fausse** |
| Les deux coupes du joueur neuf (2:18 et 2:57), rejouées sans elles | la baisse disparaît : justes |
| Vingt parties entières du plan « vivres », avec 41 coupes au hasard dont 34 sans effet | 7 cartes nomment une coupe, **0 fausse** |
| 93 coupes sans effet ajoutées à un instant quelconque des phases de contact (cinq parties, reprises d'un instantané) | **10 créditées à tort**, 11 % |

Mineur pour cela : il faut une coupe inutile, dans la mauvaise seconde, et plus forte que la vraie. Mais c'est le mal que (j) soigne. Attendu : au directeur, § 6.

**m2, mineur : cinq de mes mutations survivent** ; le code est juste, l'essai manque. T14 et T15 : une partie recommencée garde la dernière coupe, ou le dernier jeton (la page se recharge pour rejouer, la portée est faible). T17 : une mort sous ta Morsure suivie
de sa baisse 10 tics après (la borne n'est essayée que pour la coupe). T5 : ce qu'elle mange compté sur ses flocons d'après la coupe. T13 : son cœur disparu, puis revenu. Attendu : un essai pour T14, T15 et T17 au moins.

## 5. Ce qui est juste à la lettre, et que le directeur doit savoir

- **Trancher 9** : la carte nomme la coupe de 2:37 (− 287 S), pas celle qui gagne. Ce flocon n'était relié à son cœur que depuis 9 tics, et ton corps l'aurait détaché 4 tics plus tard sans la coupe. La victoire, à 8:54, vient de la coupe de 8:43, qui lui prend ses
  77 derniers S. C'est le même cas que la graine 6 de l'auteur (− 55 S à 3:31, victoire à 9:30) : « la plus forte baisse » n'est pas toujours celle qui a compté.
- La limite de D4 que l'auteur déclare est exacte à la lecture du code. Je ne l'ai pas vue en jeu.
- La réunion a pris df8284e (fusion cf4d710). Ses deux fichiers du suivi et des textes sont ceux d'ici : m1 y est aussi. Trancher et assaut y sont rejoués (40 parties) : 11 cartes nomment une coupe ou une Morsure, les 11 sont justes ; à la graine 9, la coupe dite y est la bonne (8:49).
- Remarque de l'auteur sur `plans-contact.mjs` : vraie. `coupes` y compte les coupes que le joueur reçoit, `siennes` celles qu'il donne.

Non vérifié : les 39 mutations dont le code n'a pas changé ; « aucun changement de cœur dans les 10 tics d'une coupe » sur les 60 parties de l'auteur ; une vraie partie où une coupe compte avant une victoire par la pression (cherchée en ajoutant une coupe à trois
victoires par la pression : jamais les deux) ; la page en 823 × 707 ; un joueur humain.

## 6. Au directeur

1. **m1.** Proposition : la logique mesure ce que la coupe prend, au tic où elle tombe (les vivres de son cœur avec et sans les cellules coupées), et la trame le porte ; l'écran cesse de deviner à l'heure. C'est la règle de (i) : « la logique le sait, la trame le porte,
   l'écran n'infère rien ». Une colonne de trame de plus : à décider. À faire dans la réunion ou après elle ; rien n'oblige à retarder la publication.
2. **La coupe dite** (graines 6 et 9). Proposition : celle qui prend ses derniers S avant les 6 s, si elle existe ; sinon la plus forte baisse. Sur les 12 cartes relevées ici, une seule change : la graine 9 dirait 8:43 (− 77 S).
