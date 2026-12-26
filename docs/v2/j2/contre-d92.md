# Contre-épreuve de la décision 92 (c), (d) et (f) du jalon 2

Contre-épreuve du lot d92 (rapport docs/v2/j2/lot-d92.md), faite par un agent qui n'en est pas l'auteur, dans une copie
propre de j2 au commit 390f0ed (`git worktree add --detach /tmp/contre-d92 390f0ed`), avec une seconde copie jetable
pour les essais sur les commits d'avant et les mutations. Base du lot : ed13854. Toutes les durées sont prises au
conteneur partagé (`nice -n 19`, d'autres travaux en cours) : elles sont **sous charge** et ne valent pas verdict.

**Verdict : tenu.** Chaque critère que le rapport porte comme atteint est reproduit. Le seul critère que le rapport porte
comme non atteint (le texte des gestes « là où le jeu les montre ») l'est bien : il va au directeur, avec quatre autres
points. Les défauts trouvés sont tous mineurs.

## Vérifications

| Point | Verdict | Constat (commande) |
|---|---|---|
| npm test au code final | tenu | `nice -n 19 npm test` : 1 470 essais, 1 463 passent, 7 échouent, 793 s sous charge. Ce sont les six dettes nommées (coupe de tronc contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … 05807ab »), plus le R2 « la passe n'alloue rien … quand le moteur ne compile pas la copie des attributs (lier) » de tests/structures-moteur.test.mjs (225 passes allouent encore, 12 256 octets). Rejoué seul (`node --test --test-name-pattern="ne compile pas la copie" tests/structures-moteur.test.mjs`), ce R2 passe : c'est bien l'intermittent permis. |
| npm run verifier | tenu | « vérification : 183 fichiers, syntaxe correcte », code 0. |
| Ni la logique ni les lieux ne changent | tenu | `git diff ed13854 390f0ed -- src/logique` : 0 ligne. tests/frontiere.test.mjs passe dans npm test. |
| Essai d'abord (git log -p) | tenu | Chaque essai est commis seul avant son code : bce997b ; 463d0f2 ; 762c19e → 3ab5fb2 ; e8081c4 → c16143d ; dc148f3 → a33cd63 ; 5440d65 → 3938416. 7152843 (commentaire et rapport) et 50bd82d (outil de banc) n'ont pas de code de jeu. Chaque message a le titre « v2 : » et les deux lignes de fin (boucle sur `git rev-list ed13854..390f0ed`). |
| Essais vus en échec avant leur code | tenu | Rejoués sur les commits d'essai : textes-j2 à 762c19e, 1 échec (« AIDE_GESTES, gelée ») ; pioche-chiffres à e8081c4, le fichier échoue (outil absent) ; à dc148f3, hud-j2 échoue au chargement, controle-j2 a 1 échec (essai 12), ecran-j2 2 échecs (essais 6 et 7) ; à 5440d65, ecran-j2 1 échec (essai 7). hud-j2 et pioche-chiffres n'échouent qu'au chargement (import absent), pas assertion par assertion. |
| (c) Règle 2c96fc3 prise par npm test | tenu | `git show 2c96fc3 \| git apply -R` sur le code final : controle-j2 échoue à l'essai 20 (« sur une cellule du sol d'un gisement révélé, au bord du corps … »), 22 passent. |
| (c) Règle 851804e (appui long) prise par npm test | tenu | Le `controle.js` de 88d4f6c^ sous les essais de 463d0f2 : l'essai 18 échoue sur « appui long en (58, 52) » (avec 16, 17, 19 et 20, déjà là). |
| (c) Texte des gestes écrit là où le jeu les montre | tenu (non atteint, comme le dit le rapport) | AIDE_GESTES existe dans textes/acte1.js. Aucun fichier de src/ ne l'importe hors de sa définition, et aucun écran ne la montre. Le cahier n'a pas changé : la copie du scratchpad et celle du montage sont identiques (`diff -q`). Le § 6.2 écrit toujours « Toucher une structure … : Sa feuille ». Voir défaut 4 et « Au directeur ». |
| (f) 1. Mutation de signe de procheVivante prise | tenu | `d2 > r2` → `d2 < r2` (ligne 335 de controle.js) : au code final, l'essai 22 (x = 84) échoue. Sur ed13854, la même mutation passait tout controle-j2 (20 sur 20) : l'essai neuf est celui qui la prend. |
| (f) 2. Commande de J2-38 | tenu | La commande corrigée, `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-2 --sortie … ; node tools/arene.mjs --agreger …`, rend 2 parties gagnées sur 2, aux tics 4 020 (graine 1) et 3 240 (graine 2), en 9 s sous charge. L'ancienne (`node tools/arene-j2.mjs --critere J2-38 --graines 1-1`) sort en code 0 sans rien écrire. |
| (f) 3. Commentaire versionEtat | tenu | sauvegarde.js, ligne 28 : « versionEtat = VERSION_CREUX de creux.js, 3 depuis la décision 91 a ; les états de version 1 à 3 se relisent ». |
| (d) Relevés de GitHub Actions | tenu | Le run 48710017245 (« Essais », push sur essais/batteries-j2, 1e2f10b, success) a 13 tâches : le plan et 12 essais en succès, un par variante. J'ai relu les 12 journaux par `gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs` : 240 lignes « @@ c-… » et 12 résumés de 20 parties. Les 240 lignes sont **identiques**, champ à champ, à docs/v2/j2/batteries/d92-J2-27-run48710017245.jsonl (0 absente, 0 différente). Somme des `temps` des résumés : 2 735,0 s, soit 0,76 heure-cœur. Voir défaut 1 pour la commande citée. |
| (d) Code joué sur GitHub | tenu | `git diff 390f0ed 1e2f10b -- src tools` ne diffère que par les crochets ESSAI_* de partie.js, inertes sans variable (aucun `ESSAI_` dans les journaux), et par les `export` d'arene-j2-suite.mjs. |
| (d) Rejeu de graines à moi | tenu | Au conteneur, sur le code final : Nappe, graine 7, `nice -n 19 node tools/arene.mjs --critere J2-27 --lieu reference --variante nappe --graines 7-7` (11 s sous charge) ; Charognard, graine 13 (9 s). t300, t600, t900 et l'empreinte sont identiques aux relevés de GitHub. |
| (d) Table recalculée sans l'outil | tenu | Un calcul à moi (moyenne sur les graines 1 à 20 de allèle − sauvage, lu dans le jsonl) contre assets/pioche/chiffres.json : 99 valeurs, 0 écart au-dessus de 0,0006. La table porte `graines: [1, 20]`, sa commande, ses relevés et ses planches. `node tools/pioche-cartes.mjs table` réécrit un fichier identique à l'octet (`git status` vide). |
| (d) Planches A/B | tenu | `nice -n 19 node tools/pioche-cartes.mjs planches --graine 1 --tic 3000` (17 s sous charge) réécrit les 22 PNG identiques à l'octet (md5 comparés). Pour chacune des 11 cartes, A et B diffèrent. |
| (d) Revers contre alleles.js | tenu | Relus un à un contre ALLELES et SAUVAGE. Par exemple, Tachycarde : période de 30 tics contre 60, pompe × 2 ; Arythmie : 40 + h mod 41 tics, soit 4 à 8 s, et entretien des veines × 1,15 ; Fermentation : entretien 0,0085 contre 0,010 (− 15 %), extraction 0,24 contre 0,3 (− 20 %). Les 11 noms de `nomCarte` suivent ALLELES. |
| (d) Côté des planches de la carte en grand | tenu | Mon script (la vue d'essai de hud-j2, `piocheModele`, focus 0 à 3) : paysage 293, 311, 311, 311 px ; portrait 160 px ; souris 324 px ; vignettes 158 et 166 px au paysage, 120 et 138 px au portrait. Mêmes valeurs que le rapport. |
| Trois mutations à moi | tenu | (1) **Signe** : la table prend sauvage − allèle (pioche-cartes.mjs) ; pioche-chiffres échoue à l'essai 1. (2) **Ordre** : Fermentation et Charognard échangés dans NOMS_ALLELES ; hud-j2 échoue aux essais 10 et 11. (3) **Oubli d'état** : [Fermer] ou Échap rend vrai sans remettre `pioche.grande` à faux ; controle-j2 échoue à l'essai 12. |
| Robot J2-60, paysage 823 × 707 | tenu | Commande du rapport, 541 s sous charge : les 4 lieux gagnés au premier essai ; pioche au tic 4 580, carte 0 ouverte en grand (`pioche.grande` vrai) puis prise ; erreurs [] ; fini vrai ; 105 gestes joués, 103 inscrits. Mêmes chiffres que le rapport. |
| Robot J2-60, souris 1 280 × 720 | tenu | 423 s sous charge : les 4 lieux au premier essai ; pioche au tic 6 430, carte 0 en grand puis prise ; erreurs [] ; 66 joués, 66 inscrits. Mêmes chiffres que le rapport. |
| Robot J2-60, portrait 369 × 905 | tenu (pioche) | 1 230 s sous charge, en même temps que la souris : les 4 lieux gagnés (Le détour et La lampe au 2e essai) ; pioche au tic 4 850, carte 0 en grand puis prise ; erreurs [] ; fini vrai. **192 gestes joués, 152 inscrits** (40 manques). Le rapport donnait 120 et 78, et 4 980 pour la pioche : au portrait, la partie du robot n'est pas la même d'un passage à l'autre. Le critère de la pioche (finie, sans erreur) tient ; l'écart des gestes du portrait reste ouvert (au directeur 3 de lot-d92). |
| Captures regardées | tenu | J'ai regardé d92-carte-b-paysage, d92-pioche-portrait, d92-carte-b-portrait, d92-fin-paysage, d92-pioche-souris, ainsi que ma propre d92-carte-b-souris. Elles disent ce que le rapport décrit : la table 5 / 10 / 15 min d'Arythmie (− 14, − 64, − 47 ; − 47, − 132, − 99 ; + 33, + 215, + 185), qui est celle de chiffres.json ; les deux corps côte à côte, B cerclée ; [Fermer] ; le revers sur la carte de fin. Au portrait, le dernier « % » du profil touche le haut des cartes. Mes captures du robot ne sont pas identiques à l'octet à celles de l'auteur (rendu logiciel des agents) ; elles ne sont pas commises. |
| Run « Vérification » sur 1e2f10b | tenu | Job 149730654690 (run 48710017200) : « # tests 1464, # pass 1458, # fail 6 ». Les six échecs sont les six dettes nommées. |
| Lecture de l'état logique par l'automate à l'écran | tenu | Le lot ne touche ni automates/ecran.js ni observer.js. Le robot du banc lit `pioche.grande` dans l'état du contrôle (interface), pas dans la logique. |

## Lecture du diff

- **controle.js** : `grande` et `planche` naissent avec la pioche. 'carte' ouvre en grand, 'planche' bascule, 'fermer' et
  Échap passent par fermerHaut. Hors pioche, 'planche' rend faux, et un essai le vérifie.
- **hud.js** : `piocheModele` refait à chaque image les objets des cartes (contenuCarte, légendes, chiffres) tant que la
  pioche est ouverte. C'est la Divergence du lot I (« refaits à chaque image »), étendue ; le jeu est en pause. ecran-j2.js
  ne refait le DOM que si la clé change (cleCartes, cleGrande). Rien n'est alloué dans le tic logique.
- **Essais refondus** : deux assertions de hud-j2 (les noms faux) et une d'ecran-j2 (la vignette). Chacune garde sa forme
  d'avant en commentaire. Aucun essai n'est retiré ni sauté. La ligne d'en-tête d'ecran-j2 est complétée, pas retirée.
- **Données** : seule la table des cartes (assets/pioche/chiffres.json) change, comme la décision 92 (d) le demande.
  Aucune donnée de lieu ne change. La clé `critere900` quitte la table, et son jugement reste écrit dans alleles.md.
- **Aucun relevé inventé** : les relevés de GitHub, la table, deux graines rejouées et les 22 planches se retrouvent, comme
  le montre le tableau ci-dessus.

## Défauts (tous mineurs)

1. **Commande citée pour les 2 735 s** (lot-d92.md, Mesures, « Arène J2-27 sur GitHub Actions »). La commande citée est
   `gh api …/runs/48710017245/jobs`, mais ce point ne donne que le mur des tâches : 866 s pour les 12 essais, chaque tâche
   jouant 4 tranches de 5 graines en parallèle. Les 2 735 s sont la somme des `temps` des parties, lue dans les résumés
   (« @@ resume.txt ») des journaux. Si l'on compte l'occupation des machines, 866 s × 4 tranches donnent environ 0,96
   heure-cœur. Les deux lectures restent au-dessus de 0,5 et très loin des 40. Attendu : nommer la source des 2 735 s
   (journaux, `temps` des résumés) et donner les deux chiffres.
2. **Accord des aperçus** (textes/acte1.js, `apercuCarte`). `apercuCarte(2, 1, 1)` écrit « bord : 1 cellules gagnées,
   1 perdues ». La capture de la souris porte « 0 cellules gagnées, 2 perdues ». Attendu : le singulier pour 0 et 1.
3. **L'essai des planches ne lit pas l'image** (tests/pioche-chiffres.test.mjs, essai 3). Il ne vérifie que l'existence et
   la taille. Une planche B tirée du sauvage, ou d'un autre tic, passerait. Les planches d'aujourd'hui sont justes : je les
   ai refaites identiques à l'octet. Attendu : comparer l'image de l'outil à celle du dépôt, ou au moins vérifier que B
   diffère de A.
4. **Le texte des deux règles de geste n'est nulle part où on le lit** (décision 92 c, « Le § 5 et le lexique des gestes
   les écrivent »). AIDE_GESTES n'est montrée par aucun écran, et le cahier n'a pas changé : le § 6.1 et le § 6.2 n'ont
   ni l'Appel sur un flocon au bord du corps ni l'appui long de la feuille. Le rapport le dit lui-même (« au directeur 2 »).
   C'est au directeur d'écrire le cahier ; je ne le compte pas contre le lot.
5. **Le branchement de la page n'a pas d'essai** (src/jeu/principal.js). Aucun essai ne nomme `chargerChiffresPioche`,
   `chiffresPioche` ni `fantomeCarte` (recherche dans tests/ et tests/aides/). Inverser l'ordre « carte puis fermer » de
   [Fantôme 10 pouls], ou oublier de passer la table, ne ferait échouer aucun essai. Seules les captures du robot montrent
   les chiffres sur la carte en grand. Attendu : un essai de page (ou du banc) qui lit la table sur la carte en grand.
6. **La carte en grand laisse voir les petites cartes au travers.** Fond `rgba(24,20,15,0.98)` ; la planche A est à
   l'opacité 0,55. Sur d92-carte-b-souris et d92-carte-b-paysage, les noms et revers des petites cartes se devinent sous la
   table et sous la planche A. C'est de la lisibilité, pas un recouvrement. Attendu : un fond opaque.
7. **Pré-existant, hors du lot** : à la souris, la rangée des 5 cartes n'est pas centrée (environ 248 px à gauche, 50 px à
   droite, sur d92-pioche-souris). `cartesPioche` n'est pas touché par ce lot.

## Au directeur

Je reprends les six points « Au directeur » de lot-d92.md : décision 49 jamais appliquée, AIDE_GESTES sans écran, gestes
du portrait, pioche au portrait, boucle du robot, flèches du champ 22. Mes mesures y ajoutent ceci :

- **Gestes du portrait.** Mon passage donne 192 joués et 152 inscrits, celui du rapport 120 et 78, et les essais par lieu
  diffèrent. Le portrait n'est donc pas rejouable à l'identique d'un passage à l'autre. Un seuil sur ce rapport demande
  plusieurs passages, ou un robot sans bruit.
- **Les vignettes des petites cartes montrent toutes le sauvage (A)** tant que la planche n'est pas basculée : les cinq
  se ressemblent (capture de la souris). Proposition : la petite carte montre B, l'allèle, et A reste dans la carte en
  grand. Cela demande une décision, car le § 5.6 dit « toucher la planche bascule A et B ».
- **Les chiffres d'arène ne sont que sur la carte en grand** (écart du rapport). Je le tiens pour conforme à la lettre de
  la décision 92 (d), puisque c'est la même carte ouverte, mais c'est au directeur de le ratifier.

## Commandes

```
git -C /home/user/plasmode-j2 worktree add --detach /tmp/contre-d92 390f0ed
nice -n 19 npm test ; nice -n 19 node --test --test-name-pattern="ne compile pas la copie" tests/structures-moteur.test.mjs
nice -n 19 npm run verifier
gh api "repos/drake-calahan/plasmode/actions/runs/48710017245/jobs?per_page=100"
gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs           # 12 essais ; 149730654690 pour la Vérification
nice -n 19 node tools/arene.mjs --critere J2-27 --lieu reference --variante nappe --graines 7-7 --sortie …
nice -n 19 node tools/arene.mjs --critere J2-27 --lieu reference --variante charognard --graines 13-13 --sortie …
nice -n 19 node tools/pioche-cartes.mjs planches --graine 1 --tic 3000 ; node tools/pioche-cartes.mjs table
nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-2 --sortie … ; … --agreger …
nice -n 19 node tools/conteneur.mjs tools/banc/jalon2.mjs --largeur 823 --hauteur 707 --attente 3000 --requete "mute&touch&banc&campagne=1&graine=1&vitesse=0&robot=1&doigt&forme=paysage&dpr=0.5&captures=d92&verbeux"
  (souris : --largeur 1280 --hauteur 720, "mute&banc&campagne=1&graine=1&vitesse=0&robot=1&forme=souris&profil=1&dpr=0.5&captures=d92&verbeux" ;
   portrait : --largeur 369 --hauteur 905, &forme=portrait, sans &dpr)
mutations : copie jetable /tmp/contre-d92-t, un fichier changé par sed, l'essai du fichier rejoué, puis git checkout
```

Aucun élément de la mémoire n'a servi à cette contre-épreuve.
