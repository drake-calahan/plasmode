# Contre-épreuve de la tâche I3 du J3 (I3-1 : site, organe, pioche passable, refus 29 à 31)

**Tâche éprouvée.** Le lot I3, arrêté après la paire 3 et la décision 96 (d) ; rapport de l'auteur : lot-i3.md. Commits,
dans l'ordre (`git log --oneline e0b9a55..b74166b`) :
- 6c2f076 et 4b6ab06, essais seuls (J3-85 (40, 41), 97 e ; lecteur-j2 refondu, forme d'avant citée) ; 66c1e43, code ;
- 534b1da, essais seuls (J3-88 site et organe, J3-91 vouer, Sphincter, Soin, J3-96 (a)) ; ebd9489, code (avec deux
  corrections de l'aide de test, formes d'avant citées : écart 1 du rapport) ;
- 22db0ac, essais seuls (Passer, cartes de greffe, refus 29 à 31) ; 98edc3a, code ;
- bd59acd, essais seuls (96 d) ; 42a6a0f, essai J3-96 (a) refondu (k2 = 1, forme d'avant citée) ; d125668, code ;
- 7171f32, fumée de la sonde ; 288e193, essai ajouté après la sonde (S2) ; 3175754, tools/sondes/mutations-i3.mjs ;
- b74166b, rapport et registres (lot-i3.md, taches.md, criteres.json, criteres.md, budget.md, trame.md, et un commentaire
  de src/logique/trame-format.js).

`git diff --stat e0b9a55 b74166b` : 28 fichiers, 1 574 lignes ajoutées, 65 ôtées. Aucun fichier de données de lieu
(`src/logique/lieux/`) ne change ; dans src/logique, seuls trame-format.js (constantes, commentaires) et trame.js
(décision 97 e, nombre de cartes du champ 30) changent.

**Cadre.** Cahier du J3 : décisions 96 (d), (f), (g), (h), (j), 97 (e), 99 et 103 ; partie 5 § 2.3 (feuilles du site, de
l'organe et de la pioche passable), § 3.1, § 3.3, § 3.4, § 8.2 (« I3 | site, germe, organe, vouer, Sphincter, Nourrir
d'abord ; pioche passable, greffes, refus 29 à 31 ; rendu du Phage (champ 40) | J3-85 (40, 41), J3-88, J3-91, J3-95
(partiel), J3-96 ») ; critères J3-85, J3-88, J3-91, J3-92, J3-95, J3-96 (§ 10.A et § 10.B). Aucun de ces critères ne
nomme de mutation pour I3 (la mutation nommée de J3-92 vise l'étape 3 du Troc, lot I4).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I3.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-i3, à b74166b : la copie propre (npm test, verifier, registres) ;
- /tmp/contre-i3-mut, à b74166b : la copie jetable des mutations, une à la fois, chaque fichier rendu après (`git status
  --short` vide après chaque passe) ; aussi posée à chaque commit d'essai pour l'ordre essai puis code.

Toute durée est prise au conteneur, **sous charge** (4 cœurs partagés), sous `nice -n 19`, au plus 2 processus lourds à
la fois ; aucune n'a de verdict de temps. Mes sondes restent au scratchpad de la session, dossier `ci3/`
(`mut-moi.py`, `suivi.mjs`, `lex.mjs`, `lex2.mjs`).

**Verdict : renvoyé** (« non tenu » au registre). Les critères portés comme atteints se reproduisent par leurs essais et
par mes commandes ; chaque essai a été commis avant son code et je l'ai vu échouer avant le code ; les 17 mutations de
l'auteur sont prises ; `npm test` donne 2 050 essais et seuls les six de la dette échouent, en local comme en CI. Mais un
défaut majeur reste, **D1** : le suivi de la feuille par sa ligne du champ 41 (passage de « site » à « organe » quand le
site est voué, fermeture quand sa piste change), que lot-i3.md § 1.2 donne pour fait, n'a aucun essai. Ma mutation
d'oubli d'état (C5) survit, comme C6. Sept mineurs s'y ajoutent (m1 à m7).

## 1. Ce qui est reproduit

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `nice -n 19 npm test` à b74166b (copie propre ; charge 0,54 au départ, puis mes mutations en parallèle) | 2 050 essais : 2 044 passent, 6 échouent, 0 annulé, 0 sauté, 0 à faire ; 1 117 s réel, sous charge. Les six échecs sont la dette nommée : 426 (coupe de tronc contournée), 427 (vraie boucle), 540 (exploration clairsemée), 542 et 543 (famines du tiers lointain), 1943 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 | tenu |
| CI de la tête | `gh api …/actions/runs?head_sha=b74166b…`, puis `…/actions/jobs/151189984384/logs` | run 49148592674 (poussée, « Vérification »), job 151189984384 : `# tests 2050`, `# pass 2044`, `# fail 6`, les mêmes six numéros ; « vérification : 220 fichiers, syntaxe correcte » ; le job échoue par les six de la dette seuls. Le run 49148596151 (demande de fusion) était encore en cours à la fin de cette contre-épreuve | tenu |
| `npm run verifier` | `nice -n 19 npm run verifier` | code 0 ; « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 220 fichiers, syntaxe correcte » ; 7,5 s réel, sous charge | tenu |
| Essais du lot | `nice -n 19 node --test tests/<fichier>` à b74166b | trame-acte2-i3 5, feuilles-acte2 23, gestes-acte2 12, fantome-acte2 7, pioche-acte2 3, refus-acte2 2 : 0 échec ; lecteur-j2 8, hud-j2 14, controle-j2 23 : 0 échec ; frontiere 16, trame-format 8, criteres-j3 8 : 32 sur 32, comme le § 7 du rapport | tenu |
| Ordre essai puis code | `node --test` des fichiers de chaque commit d'essai, à ce commit (copie jetable) | 6c2f076 : trame-acte2-i3 5 échecs sur 5 ; 4b6ab06 : lecteur-j2 1 sur 8 ; 534b1da : 12 sur 39 (fantome, feuilles, gestes), comme le rapport ; 22db0ac : pioche-acte2 3 sur 3, refus-acte2 en échec d'import (`DUREE_REFUS` absent), soit 4 essais en échec pour node (m5) ; bd59acd : 2 sur 30 ; 42a6a0f : fantome-acte2 2 sur 7 (avant d125668) ; 7171f32 : outils-diagnostic 1 sur 48. 288e193 passe sur le code et échoue sous S2 (§ 2.1) | tenu (m5) |
| Essais refondus | `git show 4b6ab06 42a6a0f d125668 ebd9489 -- tests tools` | lecteur-j2 : l'attente gagne greffe 0 et case −1, forme d'avant citée ; fantome-acte2 : k2 de 0 à 1 dans deux assertions (décision 96 d), formes d'avant citées ; motif K7 de mutations-i1 suivi, forme d'avant citée ; ebd9489 : bouton de bancSites qui passe k, et la grille d'un seul bouton comptée sur une colonne (forme d'avant citée). Rejouée avec l'écart de 6 px de la colonne vide (`gap: 6px` de hud.js l. 1543), l'essai de hauteur passe encore (1 sur 1). Aucun seuil affaibli, aucun essai ôté ni renommé | tenu |
| Données des lieux, règles | `git diff --stat e0b9a55 b74166b -- src/logique/` | trame-format.js et trame.js seuls ; aucun JSON de lieu, aucune règle de jeu. Le compte des cartes du champ 30 (« locus ≥ 0 ou greffe > 0 ») est la lettre de la partie 3 § 5.4 (cahier l. 4196) | tenu |
| Frontière | lecture de src/interface (diff) ; `tests/frontiere.test.mjs` | l'écran ne lit que la trame (lecteur-trame.js) ; la table d'exclusion est recopiée (EXCLUSIONS_ECRAN) et comparée à greffes.js par un essai | tenu |
| Décision 97 (e) | trame-acte2-i3 n° 4 ; ma mutation C8 | champ 30 : 8 + case, numéro ; événement expression : a2 = 8 + case, a3 = numéro ; a2 et a3 permutés : l'essai échoue (1 sur 5) | tenu |
| J3-85 (40, 41) | trame-acte2-i3 (5) ; S5 | iotaDe égale round(255·ι)/255 sur les cellules révélées et tenues, 0 ailleurs (scenePhage, 120 tics) ; siteDe égale la ligne de la logique ; aucune partie de lieu (aucun lieu livré) | tenu, sur scène |
| J3-88 (site, organe, carte de greffe) | feuilles-acte2, pioche-acte2 ; S5, P3 à P6, D2 | chaque nombre de la feuille égale le champ 41 ; cartes selon les notions ; [Nourrir d'abord] grisé sans jeton ; 200 et 344 px ; lexique : rien hors du lexique dans les feuilles, ni dans « Refus : … », « Exclue avec … », les effets des vocations (`lex.mjs`, 114 textes). Réserve : m3 | tenu (m3) |
| J3-91 (vouer 3, Sphincter 3, Soin 2, Passer 1) | gestes-acte2, pioche-acte2 ; S1 à S4, P1, P2 ; mes C1, C3 | la commande égale champ par champ ; touchers ≤ 3, 3, 2, 1 ; Passer sur trames fabriquées seulement (dit au rapport). Réserves : D1, m1 | tenu (D1, m1) |
| J3-95 (29 à 31), partiel | refus-acte2 ; R1 à R3 | 31 venu d'une partie (scène 'phage', germe fabriqué, vouer, un tic) ; 29 et 30 de trames fabriquées (écart déclaré) ; 16 px à l'image qui suit le tic, au paysage et au portrait ; retiré après 90 tics. Registre « en cours » | tenu pour ce que le lot porte (m2) |
| J3-96 (a) vouer, fermer, ouvrir | fantome-acte2 n° 6 ; S6 | 7 cas : champ 45 en calcul et prêt égal à [code, cible, site, effet, 0, 0, 0, refus] où effet et refus viennent de l'exécution au tic suivant ; site absent : cible −1, « invalide » | tenu |
| Décision 96 (d) | fantome-acte2 n° 7, feuilles-acte2 n° 23 ; D1, D2 | k2 = rang + 1 en calcul et prêt ; « Déplacement du cœur n : … » ; k2 à 0 : non nommé | tenu |
| Décision 96 (j) | `git merge-base --is-ancestor` | 71c8d99 et acfb514 sont des ancêtres de b74166b (« l'automate appelle observer() avec le fantôme, les notions et le nutriment choisi ») | tenu |
| Ce qui n'est pas fait (§ 2 du rapport) | lecture du diff | rendu du Phage, glyphe du site, observer() site et Phage, grandeurs 40/41 et 96 (f), 96 (g), automate jouerJ2 : rien dans le code, comme le rapport le dit. NOTION_DE_COMMANDE (tools/arene-acte2.mjs l. 82 à 89) porte déjà soin (par appeler), vouer (la notion de sa carte, décision 90 e) et sphincter (fermer, ouvrir) ; pas `pioche` | conforme au rapport |
| Signatures des commits | `git log --format=… e0b9a55..b74166b` | 14 commits, chacun avec les deux lignes d'attribution ; titres « v2 : » ; aucun nom de personne ni d'appareil dans le diff | tenu |
| Registres | `node tools/verif-j3.mjs --registre`, `--criteres-md`, `--taches` | `--registre` : ok, 114 critères (9 passent, 30 en cours, 74 à faire, 1 échoue) ; `--criteres-md` ne change rien ; `--taches` : **ok faux**, violation « commit hors tâche » b74166b (m4) | m4 |
| Jeu de non-régression 253 sur 254 ; 21 min 51 s | — | état intermédiaire du travail de l'auteur, et durée sous charge : je ne peux pas les rejouer | non vérifiable |

## 2. Mutations

Dans /tmp/contre-i3-mut (copie jetable de b74166b), une à la fois, le fichier rendu après chaque passe.

### 2.1 Celles de l'auteur

`nice -n 19 node tools/sondes/mutations-i3.mjs /tmp/contre-i3-mut` : **17 prises sur 17**, aux nombres du rapport.
`--verifier` trouve chaque motif une fois (i3 : 17 ; i1 : 25 ; i2 : 15 ; i2b : 22 ; code 0 pour chacune).

| Id | Essais en échec |
|---|---|
| S1, S2, S3, S4 | 1 sur 12 chacune (gestes-acte2 ; S2 par l'essai 288e193) |
| S5 | 2 sur 23 (feuilles-acte2) |
| S6 | 1 sur 7 (fantome-acte2) |
| P1, P2, P3, P4, P5 | 1 sur 3 chacune (pioche-acte2) |
| P6 | 2 sur 3 |
| R1 | 1 sur 2 (refus-acte2) |
| R2, R3 | 2 sur 2 |
| D1 | 2 sur 7 (fantome-acte2) |
| D2 | 1 sur 23 (feuilles-acte2) |

### 2.2 Les miennes

`python3 ci3/mut-moi.py` (les essais du lot qui touchent le fichier muté, sous `nice -n 19`).

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| C1 | signe | `cibleSoin` prend la cellule la plus loin de la place (`d > dMin`) | prise, 1 sur 12 (Soin) |
| C2 | signe | le disque du site décalé d'une cellule (`x − l.x + 0,5`) | prise, 6 sur 35 |
| C3 | ordre | les sites avant les cœurs dans la sélection | prise, 1 sur 35 (sélection) |
| C4 | ordre | l'annonce garde le premier refus du tic, pas le dernier | **survit**, 0 sur 2 (m2) |
| C5 | oubli d'état | la feuille ne passe plus de « site » à « organe » quand le site est voué | **survit**, 0 sur 37 (D1) |
| C6 | oubli d'état | la feuille ne se ferme plus quand la piste de sa ligne change | **survit**, 0 sur 35 (D1) |
| C7 | oubli | [Prendre] gris à la pioche passable (état 3 ôté) | prise, 2 sur 17 |
| C8 | ordre | événement expression d'une greffe : a2 et a3 permutés | prise, 1 sur 5 |
| C9 | oubli | [Fermer] ou [Ouvrir] permis sur un Sphincter qui n'est pas actif | **survit**, 0 sur 12 (m1) |
| C10 | oubli | [Nourrir d'abord] permis sur un site déjà sous Nourrir d'abord | **survit**, 0 sur 12 (m1) |

Mes trois mutations désignées (un signe : C1 ; un ordre : C3 ; un oubli d'état : C5) : C5 survit.

Le code de C5 et C6 est juste à la lecture et à l'essai : `node ci3/suivi.mjs /tmp/contre-i3` (contrôle réel, trames
fabriquées, feuille ouverte sur le site mûr de la ligne 1) écrit « vouée (état 2) : organe 1 piste 2 », puis « piste
changée : null » ; sous C5, la même sonde écrit « vouée (état 2) : site 1 piste 2 ». C'est l'essai qui manque.

## 3. Défauts

### D1 (majeur) : le suivi de la feuille par sa ligne du champ 41 n'a aucun essai

lot-i3.md § 1.2 : « la feuille suit sa ligne du champ 41 : elle se ferme si le site disparaît ou si sa piste change, et
passe de « site » à « organe » quand le site est voué ». Le code est à controle.js (trame, branche `feuille.genre ===
'site' || 'organe'`). Aucun essai ne le joue : ma mutation d'oubli d'état C5 (le passage à « organe » ôté) survit à
feuilles-acte2, gestes-acte2 et refus-acte2 (0 sur 37), et C6 (la fermeture au changement de piste ôtée) survit aussi
(0 sur 35). Conséquence sous C5 : après [Confirmer] d'un vœu, le contrôle garde une feuille « site » que hud.js ne sait
plus montrer (feuilleJ2 rend null pour un site voué), et rien ne le voit.

Attendu : un essai d'abord, vu échouer sous C5 et sous C6 : une feuille ouverte sur un site mûr, puis une trame où sa
ligne passe à l'état 2 (la feuille devient celle de l'organe, mêmes numéro et piste), puis une trame où la piste change
(la feuille se ferme) ; ajouter C5 et C6 à tools/sondes/mutations-i3.mjs.

### m1 : deux gardes du contrôle écrites au rapport n'ont pas d'essai

lot-i3.md § 1.2 : « [Fermer] et [Ouvrir] ne passent que pour un Sphincter actif » et [Nourrir d'abord] « est refusé …
sur un site déjà soigné ». C9 (l'état actif ôté de la garde) et C10 (le soin en cours ôté) survivent, 0 sur 12. La
logique refuse aussi (« invalide » pour un Sphincter non actif) et la feuille ne montre pas ces boutons, d'où « mineur ».
Attendu : deux cas dans gestes-acte2 (un Sphincter en construction, un site au drapeau SG_SOIN), vus échouer sous C9 et
C10.

### m2 : « le dernier refus du tic » n'est pas tenu par un essai

lot-i3.md § 1.3 : « le contrôle garde le dernier refus du tic ». C4 (le premier gardé) survit : refus-acte2 ne pose qu'un
refus par trame. Attendu : une trame à deux refus annoncés (par exemple 29 puis 31), l'annonce dit le second.

### m3 : « Exclue avec Métabolisme » ne nomme pas l'allèle qui exclut la Symbiose

La Symbiose (greffe 3) est exclue avec le Phototrophe, allèle (4, 3) (greffes.js l. 13 et l. 54 ; alleles.js l. 74). Le
revers dit `exclueAvec(nomCarte(4, 3))`, et `nomCarte(4, 3)` rend « Métabolisme » seul : NOMS_ALLELES de
textes/acte1.js n'a que les allèles 1 et 2 du locus 4 (`node ci3/lex2.mjs` : « Exclue avec Métabolisme »). Le mot
« Phototrophe » est au lexique (lexique.js l. 79). L'essai pioche-acte2 n° 2 l'entérine
(`assert.equal(w.cartes[2].revers, A2.exclueAvec(nomCarte(4, 3)))`). Attendu : « Exclue avec Métabolisme · Phototrophe »
(le nom de l'allèle de l'acte II), et l'essai qui le dit en clair.

### m4 : `verif-j3 --taches` est rouge à b74166b

`node tools/verif-j3.mjs --taches` à b74166b : `"ok": false`, violation « commit hors tâche » b74166b. Le commit du
rapport touche src/logique/trame-format.js (un commentaire du champ 45), il compte donc comme commit de code, et la
ligne I3-1 de taches.md n'a pas de hash en « Dernier commit » (« la tête de j3 au commit du rapport lot-i3.md (après
3175754) »). À e0b9a55, à 4fb20ba (R4) et à 2a31c3c (I2b), le même outil rend `ok: true`. Le verdict de la ligne,
« à contre-éprouver », n'est pas une valeur de la forme du registre (« rendue » ou « au directeur »). Attendu : le
commentaire dans un commit de code, ou le hash du dernier commit dans la ligne, et `--taches` vert (hors l'attente de
cette contre-épreuve).

### m5 : relevé « 5 sur 5 » de 22db0ac

Le commit et le rapport disent « vus échouer (5 sur 5) ». Node rapporte 3 sur 3 pour pioche-acte2 et 1 sur 1 pour
refus-acte2, qui échoue à l'import (« does not provide an export named 'DUREE_REFUS' ») : ses deux essais n'ont pas été
vus échouer sur leurs assertions avant le code. R1 à R3 les prennent ensuite, d'où « mineur ». Attendu : l'écrire tel que
node le rend (« 4 en échec, dont un fichier en échec d'import »).

### m6 : les lignes neuves d'I3 de J3-92 ne sont ni faites ni dites

J3-92 (« Lot : I4 (Troc), I1 à I3 (lignes neuves) ») et le § 3.3 de la partie 5 (« Les gestes neufs sans étape
(Retenue, vouer, Sphincter, … [Passer]) s'ajoutent en lignes de la table du J2 ») : tests/controle-acte2.test.mjs
n'existe pas, et le § 2 de lot-i3.md, qui liste ce qui n'est pas fait, ne nomme pas J3-92. Attendu : le dire au § 2 (ou
les lignes, essai d'abord).

### m7 : deux Choix de l'écran ne sont pas portés au directeur

DUREE_REFUS = 90 tics (l'annonce d'un refus) et RAYON_SITE = 1 cellule (le disque de sélection d'un site) sont des
valeurs posées par le lot, écrites au § 1 mais absentes du § 5 « Au directeur ». Attendu : les nommer au § 5 comme
Choix.

## 4. Remarques sans défaut

- « Aucun run de CI » (budget.md, lot-i3.md § 4) se lit pour les batteries : la poussée a bien lancé la vérification
  (run 49148592674), qui confirme npm test.
- La lecture « piste 0 = ligne vide » (siteDe) est un Choix de l'écran, porté au directeur (lot-i3.md § 5, point 3) et
  écrit dans trame.md ; la logique écrit −1 pour une ligne vide et numérote ses pistes à partir de 1 (fabriquerSite pose
  −1, sites-organe.js l. 336).
- `apercuActe` (fantome.js) pose `acteK1` et `acteX`, que `creerContexte` ne déclare pas (seul `acteK2` y est ajouté) :
  la forme de l'objet change au premier lancement. Sans effet mesuré ici.

## 5. Ce qu'il faut pour une seconde contre-épreuve

1. D1 : l'essai du suivi de la feuille (site → organe, piste changée), vu échouer sous C5 et C6, puis C5 et C6 dans
   mutations-i3.mjs.
2. m1 à m3 : essais d'abord (C9, C10, deux refus au même tic, revers du Phototrophe), puis le code de m3.
3. m4 à m7 : registres et rapport.

## 6. Commandes

```
git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-i3 b74166b
git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-i3-mut b74166b
cd /tmp/contre-i3 && nice -n 19 npm test ; nice -n 19 npm run verifier
node tools/sondes/mutations-i3.mjs . --verifier   # idem i1, i2, i2b
nice -n 19 node tools/sondes/mutations-i3.mjs /tmp/contre-i3-mut
python3 ci3/mut-moi.py                             # C1 à C10, dans /tmp/contre-i3-mut
node ci3/suivi.mjs /tmp/contre-i3                  # le suivi de la feuille, code juste
node tools/verif-j3.mjs --taches | --registre | --criteres-md
gh api repos/drake-calahan/plasmode/actions/runs?head_sha=<b74166b complet>
gh api repos/drake-calahan/plasmode/actions/jobs/151189984384/logs
```
