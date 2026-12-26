# Lot T2b-7 : viser son cœur, c'est viser son cœur (décisions 210 et 212, cahier du J3, § 0.92 et § 0.94)

Presser le cœur d'Azur est la seconde façon de gagner, et le meilleur geste y arrivait une fois sur quatre. On croyait le compte en cause.
La mesure a montré autre chose : l'ordre visait une case, et le cœur n'y était plus quand le bras arrivait.

**Verdict. @@VERDICT@@**

## 1. Ce qui change

| où | avant | maintenant |
|---|---|---|
| un Appel ou une Morsure posé sur le cœur d'une rivale | il vise la case où était ce cœur | il suit ce cœur, une fois par seconde au plus, tant que tu le vois ; le passage de l'Appel se retend. Hors de vue, l'épingle reste à la dernière case vue |
| un Appel posé à côté du cœur, un flocon choisi par son bouton, une Route, Relier | leur case | leur case : ils ne suivent rien |
| un pas sans pression | le compte repart de zéro | il perd un pas (210-1). Privée de flocon, rien ne change : six secondes de suite |
| ta cellule touche son cœur lui-même | elle ne compte pas | elle le presse, si sa force dépasse sa tenue, diagonales comprises (210-2) |
| une part détachée que l'adversaire touche | son second cœur naît dix-huit secondes après la coupure | l'attente recommence à chaque seconde de contact (210-3) |
| ton doigt près de son cœur | la cellule la plus proche du doigt, son cœur une fois sur quatre | son cœur, dans l'anneau qui l'entoure (15 px) |
| l'épingle qui suit | un point | un petit cœur dans sa tête. Sa feuille : « Cible : le cœur d'Azur », « Elle suit le cœur d'Azur tant que tu le vois. » |
| le cœur sort de ta vue | rien | « Son cœur est sorti de ta vue », une fois par ordre, à la dernière case vue et au carnet ; l'épingle reprend son point |
| le compte d'Azur | « Retour à 0 : ta force 12, sa tenue 16 » | « Il redescend : ta force 12, sa tenue 16 » ; à l'Objectif, « Le compte redescend : 2 s sur 6 », ou « Son cœur est pressé : 3 s sur 6 » |
| la feuille de son cœur, quand tu le touches | « Rien ne presse son cœur. » | tes cellules contre lui, leur force et sa tenue |
| la part que tu touches | « Un second cœur d'Azur naît ici dans 17 s » | @@CONTACT@@ ; la tienne, touchée par Azur : « Azur touche ta part : son second cœur attend » |

Les règles 210-1, 210-2 et 210-3 valent pour les deux camps. L'ordre qui suit est celui du joueur : un ordre d'Azur sur ton cœur garde sa règle.
Il ne vaut que là où l'Appel va droit (Éveil, Le détour, Premier contact, La lampe) ; Le dédale et Carmin gardent la leur.

## 2. Les critères

Banc distant, Premier contact. Les graines 1801 à 2000 n'avaient jamais été lues ; la lecture était fixée avant.

@@CRITERES@@

Relevés : `releves/t2b7-juge.jsonl`, `-bornes`, `-melee`, `-verite`.

## 3. Volet par volet

Chaque volet se ferme seul dans une copie de réglage ; tous fermés, elle joue la base à l'identique (6 parties, 486 comparaisons, aucun écart).

@@VOLETS@@

## 4. Pourquoi le geste rate encore

@@PARADES@@

## 5. Le savoir : l'épingle ne trahit rien

- Un ordre ne suit un cœur que si sa cellule est révélée au joueur, la règle même par laquelle la carte montre ce cœur.
- Hors de vue, rien de ce que fait le cœur ne bouge l'épingle ni ne se lit dans la trame. S'il meurt caché, l'écran ne le dit pas : la ligne garde « sorti de ta vue ». Un essai compare deux mondes qui ne diffèrent que par ce que fait le cœur caché : les trames sont égales.
- Il revient en vue, l'épingle repart avec lui. Le mot ne revient pas pour le même ordre.
- Mort, ou fondu dans un autre, sous tes yeux : l'épingle devient un ordre ordinaire, à sa case.

## 6. Les essais

Neufs : `viser-coeur-212`, `viser-ecran-212`, `merci-210`, `second-210`, `ecran-t2b7`. Ils ont été vus rouges avant leur code. Quelques-uns ont été ajoutés après, pour prendre huit mutations qui survivaient ; chacun a été vu rouge sous sa mutation.
Changés, leur forme d'avant et la décision citées sur place : ceux qui lisaient « Retour à 0 », « de suite », « un Appel contre lui », le compte remis à zéro, l'attente d'une part touchée, les journaux de Premier contact et de la campagne. Aucun sauté ni affaibli.
Mutations : 80 sur 80 prises, plus les 109 de T2b-5 rejouées, toutes prises (`releves/t2b7-mutations.jsonl`).
Suite entière au banc : 4 298 essais ; restent les six échecs connus, et ceux que le clone sans historique du banc ne peut pas passer, verts en local.
Sondes neuves : `suivre-212` (le geste sur son cœur), `garder-212` (la part tenue au contact), `parades-212` (les parades pendant l'annonce). Corrigées : `verite-presser-203`, `verite-feuille-203` et `presser-203`, qui jugeaient pressée une cellule dont la règle ferme la diagonale, et lisaient la tenue du cœur au tic où il meurt.

## 7. Vu sur la vraie page

Trois parties d'automate rejouées aux trois tailles, console vide. Captures : `captures/t2b7/`.
- Assaut, graine 9 : le petit cœur est dans la tête de l'épingle, elle marche avec le cœur, le compte monte à 5 sur 6.
- Assaut, graine 15 : « Il redescend : ta force 0, sa tenue 4 », puis « Son cœur est sorti de ta vue » et l'épingle reprend son point ; le cœur revient, l'épingle repart, et Azur est à merci.
- Trancher, graine 1 : @@PAGE3@@
- Une feuille ouverte à 823 et à 1400 ôte les mots de la carte près d'elle, celui-ci compris. Le carnet le garde, et la feuille de l'épingle le dit. C'était ainsi avant pour tous ces mots.

## 8. Les phrases

- « Il redescend : » et les causes d'avant ; « Le compte redescend : 2 s sur 6 » ; « Son cœur est pressé : 3 s sur 6 » ; « Son cœur : 3 s sur 6 » quand tous ses pas sont de la faim et qu'il mange de nouveau.
- « Elle suit le cœur d'Azur tant que tu le vois. », « Son cœur est sorti de ta vue : elle reste là où tu l'as vu. », « Cible : le cœur d'Azur », « Cible : son cœur », [Appel au cœur].
- « Presse-le 6 s : un Appel et une Morsure posés sur lui le suivent tant que tu le vois. Une seconde sans pression en retire une. D'ordinaire, il faut 2 ou 3 cellules à toi contre la même des siennes. »
- La carte, Azur affamée : « un Appel sur lui, 2 ou 3 cellules, une Morsure » (avant : « contre lui »).
- @@PHRASECONTACT@@
- La fin de partie : « Tu as pressé le cœur d'Azur jusqu'à 4 s : il en faut 6. », « Au temps écoulé, le compte de son cœur était à 4 s : il en faut 6. », « … 6 s de suite sans flocon, ou le cœur pressé 6 s. »

Vérité, relue dans le monde par des sondes qui n'emploient pas le code de l'écran : @@VERITE@@

## 9. Pour la réunion avec T2b-4

T2b-4 redessine ces marques. Ma part, ligne par ligne :

| fichier | ce qui est à moi |
|---|---|
| `lentilles.js` | `o.suit` posé dans `scene` (épingles, et à faux pour celles en attente) ; `petitCoeur`, dessiné à la place du point ; l'import `suitCoeur` |
| `ressenti.js` | `perdus`, la branche de l'événement `coeurHorsDeVue`, `perdus.clear()` au retour en arrière, `part(vue)` |
| `seconds.js` | `attenteEntiere`, `p.touche`, la promesse qui revient avec une date plus tardive, `motDe` |
| `pression.js` | `baisse`, `cause`, `noter`, `forcer`, les pas de faim lus au champ 47 |
| `vivres-azur.js`, `textes/acte1.js` | `sensDuCompte`, et les trois mots du compte à l'Objectif |
| `feuille-azur.js`, `hud.js`, `ecran-j2.js` | les lignes de la feuille d'Azur ; `coeurSuivi`, la cible « cœur », la ligne « Elle suit… » ; le nom du bouton d'aperçu |
| `visee.js`, `controle.js` | `coeurVu`, `surSonCoeur`, `coeurSous` (15 px), [Appel au cœur], l'ordre qui part où est le cœur à cet instant |
| `vue-ecran.js` | `suitCoeur` (champ 50, colonne 13), `toucheur` |
| textes | `ressenti`, `fins`, `eveil`, `acte1` |

Le signe est un petit cœur de 8 px dans une tête de 14 : si T2b-4 change la tête, le signe doit y rester, et rester un signe.

## 10. À savoir

@@SAVOIR@@
