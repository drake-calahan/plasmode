# Contre-épreuve de la tâche E4 du J3 (E4-1)

**Tâche éprouvée.** Le lot E4 (partie 3 § 2.8, § 31 du modèle, rang 12 du § 7.1 ; ordre I2b → E2 → E4, décision 95),
livré en partie : sites d'organe (naissance à 300 tics, maturité, cartes, construction, étiolement, champ 41), Nourrir
d'abord (Appel de soin, plancher mC 0,8), `vouer` (raison 31), Citerne (perte de P 0,0085, mordue), Sphincter (`fermer`,
`ouvrir`), scores des sites écrits par la passe des structures ; J3-53 points 1 à 7 sur 9. Rapport de l'auteur :
lot-e4.md. Commits (`git log --oneline ce483f8..b079a57`) :
- c3e045e et 89d1fd0, essais seuls (organes.test.mjs neuf ; refontes citées de commandes, commandes-j2, trame-format,
  trame-j2, trame-acte2-i2, etat, arene-acte2 A1 (8) ; fumée de mutations-e4) ;
- 075ed23, code (organes/, structures/scores.js, commandes, contact, intention, transport, veines, tissu, trame,
  chargeur, arène, tools/sondes/mutations-e4.mjs) ;
- 60d102d, essai seul (fumée de scores-e4) ; 032629d, code (le tic n'alloue plus) ; e15e53a, la sonde ;
- b36327c, documents (modele.md § 3.21, trame.md) ; c25a172 et b079a57, rapport et registres.

`git show --stat` le montre : les commits d'essai ne touchent que tests/, les commits de code que src/ et tools/. Aucun
fichier de lieu ni de données n'est touché (`git diff --stat ce483f8 b079a57 -- assets src/interface src/jeu src/rendu`
vide).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'E4.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) : /tmp/contre-e4 à b079a57 (copie propre : npm
test, verifier, registres, sondes) ; /tmp/ce4-c3e045e, /tmp/ce4-89d1fd0, /tmp/ce4-60d102d, /tmp/ce4-075 (ordre
essai/code) ; /tmp/ce4-mut à b079a57 (mutations, une à la fois, fichier rendu après chacune ; `git status --short` vide à
la fin). Mes scripts restent au scratchpad de la session, dossier `ce4/` : `mutations-ce4.mjs` (CE1 à CE6),
`sonde1.mjs` (Citerne hors tissu organe, point d'appel absent), `sonde2.mjs` et `sonde3.mjs` (plancher mC 0,8). Tout se
joue au conteneur, **sous charge** (4 cœurs partagés), sous `nice -n 19`, au plus 2 processus lourds à la fois.

**Verdict : tenu.** Chaque critère que l'auteur porte est reproduit : J3-53 points 1 à 7 (12 essais sur 12), laissé « en
cours » à bon droit (points 8 et 9 non faits) ; la mutation nommée M1 et les 11 autres de la sonde, prises avec les mêmes
comptes ; A1 (8) ; npm test (1 956 essais, seuls les six de la dette échouent, de même en CI) ; verifier code 0 ;
allocations et sonde des scores retrouvées au chiffre près ; registres ok. Chaque essai précède son code et a été vu en
échec. Aucun défaut bloquant ni majeur. **Cinq mineurs (m1 à m5)** : deux de mes mutations survivent (le plancher mC 0,8
et le facteur du Sphincter dans les veines), les effets d'un organe touchent toute l'empreinte et non le seul tissu
organe, la Citerne n'agit pas sans le point d'appel du chargeur, et la lecture de ρ_src s'écarte de la définition de la
conception sans le dire.

## 1. Critères portés, rejoués

| Point | Verdict | Constat |
|---|---|---|
| J3-53 points 1 à 7 (`tests/organes.test.mjs`) | tenu | 12 essais sur 12 dans la suite complète à b079a57 (12 lignes `ok … J3-53`). Point 2, clause « les cellules visent mC 0,8 » : l'essai ne la garde pas (m1), mais je l'ai reproduite par ma sonde 3 (§ 4) |
| J3-53 points 8 et 9 ; seuil 9 sur 9 | tenu (non atteint, déclaré) | Non écrits ; criteres.json : J3-53 « en cours », valeur « points 1 à 7 sur 9 » ; `verif-j3 --registre --cahier` ok |
| Mutation nommée « E4, maturité qui baisse sous Nourrir d'abord » (partie 3 § 6.1) | tenu | M1 : 1 échec sur 12, J3-53 (2) |
| Mutations M1 à M12 de l'auteur | tenu | `node tools/sondes/mutations-e4.mjs /tmp/ce4-mut --json` (lancé depuis /tmp/contre-e4) : 12 sur 12 prises, code 0 ; M5 3 échecs, M10 2, les autres 1 : les comptes de lot-e4.md § 5.1 |
| Notion des commandes neuves dans NOTION_DE_COMMANDE, cas dans A1 (8) (décision 90 e) | tenu | `ok 95 - A1 (8)` dans la suite ; vouer → la notion de sa carte, fermer et ouvrir → sphincter, soin → soin |
| npm test : seuls les six de la dette échouent | tenu | `time nice -n 19 npm test` à b079a57 : 1 956 essais, 1 950 passent, 6 échouent : n° 421, 422, 535, 537, 538, 1852. Aucun intermittent d'allocation. 14 min 39 s réel, 41 min 21 s de processeur (sous charge) |
| CI | tenu | Run 49084484616 (Vérification, b079a57), job 150986682646, journal relu par `gh api …/actions/jobs/150986682646/logs` : `# tests 1956`, `# pass 1950`, `# fail 6`, les mêmes six (421, 422, 535, 537, 538, 1852). Le run de poussée 49084482042 était encore en cours à l'écriture |
| npm run verifier code 0 | tenu | « vérification : 217 fichiers, syntaxe correcte », code 0 ; `mutations-e4.mjs --verifier` code 0 |
| Allocations après 032629d | tenu | `node --expose-gc tools/alloc.mjs --scene partie --graine 1 --chauffe 2000 --tics 5000 --profil 0` : 23 960 octets pour 180 événements, 0 ramassage ; `--scene explo --graine 8` : 264 octets pour 3 événements, 0 ramassage. Les trois essais d'allocation de tic.test passent dans la suite (n° 1733 à 1735) |
| Sonde des scores | tenu | `node tools/sondes/scores-e4.mjs --graines=7,8 --tics=6000` : graine 7, 108 cellules, 2 Troncs, aucun siteMur, ρ_src moyenne 0,2462, max 0,4138 (20 relevés) ; graine 8, 85 cellules, 2 Troncs, aucun siteMur, ρ_src 0,2841 et 0,4984 (32 relevés) ; ρ_pont et ρ_moy à 0. Les chiffres du rapport |
| Registres | tenu | `verif-j3 --taches` : ok, aucune violation, attente « E4-1 : aucune contre-épreuve inscrite » avant cette ligne ; `--registre --cahier` : ok, 114 critères |
| Poussée | tenu | `git ls-remote origin refs/heads/j3` : b079a57 |

## 2. Ordre essai/code

Chaque copie posée au commit, les essais joués là :
- c3e045e : `tests/organes.test.mjs` échoue à l'import (`ERR_MODULE_NOT_FOUND … organes/sites-organe.js`) ; commandes,
  commandes-j2, trame-format, trame-acte2-i2 : 4 échecs sur 33 (tables closes sur 30 et 14, champ 41 à 0) ;
- 89d1fd0 : organes, etat, trame-j2 : 3 échecs sur 25 (etat : exclusions de champs absents ; trame-j2 : 46 événements) ;
- 60d102d : la fumée de scores-e4 échoue (1 sur 1, module absent) ;
- 075ed23 : les trois essais `allocations` de tests/tic.test.mjs échouent (3 sur 3) ; ils précèdent le correctif 032629d
  (essais existants, écart 5 de lot-e4.md, déclaré).

Aucun essai n'est touché après le premier commit de code. Les refontes (commandes, commandes-j2, trame-format, trame-j2,
trame-acte2-i2, etat, arene-acte2) ajoutent les codes neufs et citent chacune la forme d'avant ; aucune assertion n'est
retirée ni affaiblie (la colonne piste du champ 41 à −1 est la lettre de la partie 3 § 5.4).

## 3. Mutations à moi (copie /tmp/ce4-mut, une à la fois, `tests/organes.test.mjs`)

| Mutation | Fichier | Résultat |
|---|---|---|
| CE1, signe : Citerne mordue, `(1 − ½·ci)` → `(1 + ½·ci)` dans le retrait du stock | contact.js | prise, 1 sur 12 (J3-53 (6) Citerne mordue) |
| CE2, ordre : « site pas mûr » testé avant « verrou » | organes/vouer.js | prise, 1 sur 12 (J3-53 (4)) |
| CE3, oubli d'état : `refaireOrganes` ôté d'`apresRestauration` | organes/sites-organe.js | prise, 1 sur 12 (instantané pris pendant l'effet) |
| CE4, oubli d'état : le compte des pouls sous 0,3 n'est plus remis à 0 | organes/sites-organe.js | prise, 1 sur 12 (J3-53 (5)) |
| CE5, oubli : facteur du Sphincter ôté des veines (g × min(fG_i, fG_j)) | veines.js | **survit**, 0 sur 12 (m2) |
| CE6, oubli : plancher mC 0,8 ôté (`po = 0`) | tissu.js | **survit**, 0 sur 12 (m1) |

## 4. Défauts (tous mineurs)

**m1. La clause « les cellules visent mC 0,8 » de J3-53 (2) n'est pas gardée.** L'essai vérifie `monde.cible[i] ≥ 0,8`
sur le disque nourri ; or toutes les cellules de ce disque visent déjà 0,8 sans soin (`sonde2.mjs` : cible 0,8 pour les
200 cellules aux tics 30, 600 et 1 200, aucune sous 0,8). CE6 survit. Le code est juste : sur la scène de référence à
l'acte II (graine 7, tic 1 200), huit cellules qui visent de 0,14 à 0,49 visent 0,8 trente tics après un Appel de soin,
et de 0,23 à 0,50 sans lui (`sonde3.mjs`). Attendu : refondre la fin de l'essai (forme d'avant citée) sur des cellules
qui visent moins de 0,8 sans soin, comparées à un témoin.

**m2. Le facteur du Sphincter dans les veines n'est gardé par aucun essai.** L'essai du point 7 lit g dans le système du
transport seulement ; CE5 (facteur ôté de veines.js) survit. Or le § 31 du modèle renvoie au § 9 (veines) pour g_e × 0,02,
et la veine de l'arête (Qm, débit, D) se règle sur ce g : sans lui, un Sphincter fermé garde ses veines et son débit, que
lit ρ_pont. Attendu : un essai sur Qm ou le débit des arêtes du site, fermé contre ouvert.

**m3. Les effets d'un organe actif touchent toute l'empreinte, pas le seul tissu organe.** Le § 31 du modèle (« Un organe
agit sur les cellules de tissu organe de son site ») ; `refaireOrganes` marque toutes les cellules de l'empreinte
(citerne, facteurG, plancher) sans lire `typeTissu`. `sonde1.mjs` : Citerne active fabriquée sur dix cellules de tissu
ordinaire (type 0) : perte de P 0,0085 et plancher 1 sur ces cellules. Entre 80 % et 100 % construit, jusqu'à 20 % des
cellules en profitent. Ni écrit au directeur ni essayé (l'essai pose le tissu organe partout). Attendu : lire le tissu, ou
porter le Choix au directeur.

**m4. Sans le point d'appel du chargeur, une Citerne active ne change pas la perte de P.** `tauxPerteCiterne` n'est posé
que par `chargerLieu` pour un lieu qui liste `citerne` dans ses notions (et par l'essai, qui le passe à la scène). Dans
un monde aux notions toutes ouvertes (`monde.notions === null`, scènes, sonde scores-e4), `citerne` est ouverte, un site
peut être voué et devenir actif, mais `sonde1.mjs` sans l'option donne une perte de 0,0174 sur ses cellules. Attendu :
poser le point d'appel dès que la notion est ouverte, ou refuser la vocation sans lui ; le dire dans modele.md.

**m5. La lecture de ρ_src s'écarte de la définition de la conception sans le dire.** La partie 3 § 2.8 renvoie aux
« Définitions de la conception (l. 394 à 406) » ; la révision 3, l. 396 : « ρ_src | Part du flux entrant du site qui
vient des gisements » ; l. 398 : « ρ_flux | Part du flux de l'organisme qui traverse la structure ». Le code (scores.js)
prend pour ρ_src le plus fort débit d'une arête de l'empreinte rapporté au débit puisé, ce qui est la lecture de ρ_flux.
Le rapport porte bien la lecture au directeur, avec la mesure (aucun site mûr en 6 000 tics), mais la dit « non tranchée
par le cahier » sans citer la définition dont elle s'écarte. ρ_pont (« revenu perdu si le pont est coupé / revenu
total ») est lu de même par la part de débit. Attendu : le dire au directeur avec la définition citée.

## 5. Lecture du diff

- Aucune donnée de lieu changée, aucune lecture de l'état logique par l'écran (aucun fichier d'interface touché).
- Table des vocations éligibles (`ELIGIBLES`) conforme au § 2.8, rang par rang contre `TYPES` (tronc 0 … isthme 11).
- Codes 16 à 18, raison 31, événements 50 à 55, champ 41 (32 × 16, colonnes et drapeaux) : conformes à la partie 3 § 5.4
  à § 5.6 ; `siteNe` porte `typeStructure` au lieu de `type` (écart 2 de lot-e4.md, déclaré : `publier` écraserait le
  type de l'événement).
- Ordre de fin de pouls : `etapeExpression`, `majSitesOrgane`, puis `evaluerMarques` (partie 3 § 5.3).
- Plancher mC 0,8 dans un organe actif (point 9 « au directeur » de lot-e4.md) : ce n'est pas une règle neuve, la
  révision 3 l. 1546 le dit (« 0,8 pour cœur, organe actif, soin »).
- Aucun nom de personne ni d'appareil dans le diff.

## 6. Au directeur

- m1 à m4 : à corriger avant Carmin (L3), qui offre la Citerne : un essai neuf pour m1 et m2, une décision ou un essai
  pour m3, le point d'appel pour m4.
- m5 : la décision sur la lecture des scores précède J3-54 ; avec la lecture livrée, aucun site ne mûrit sur la scène de
  référence en 6 000 tics (reproduit).
- Les points 8 et 9 de J3-53 (lot E4b proposé) restent à placer ; J3-53 reste « en cours ».

## 7. Commandes

```
git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-e4 b079a57
cd /tmp/contre-e4 && time nice -n 19 npm test ; nice -n 19 npm run verifier
node tools/sondes/mutations-e4.mjs /tmp/ce4-mut --json ; node tools/sondes/mutations-e4.mjs /tmp/contre-e4 --verifier
node <scratchpad>/ce4/mutations-ce4.mjs /tmp/ce4-mut
node <scratchpad>/ce4/sonde1.mjs /tmp/contre-e4 ; sonde2.mjs ; sonde3.mjs
nice -n 19 node --expose-gc tools/alloc.mjs --scene partie|explo --graine 1|8 --chauffe 2000 --tics 5000 --profil 0
nice -n 19 node tools/sondes/scores-e4.mjs --graines=7,8 --tics=6000
node tools/verif-j3.mjs --taches ; --registre --cahier <cahier du J3>
gh api repos/drake-calahan/plasmode/actions/runs?head_sha=b079a57… ; gh api …/actions/jobs/150986682646/logs
```
