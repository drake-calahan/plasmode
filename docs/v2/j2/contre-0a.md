# Contre-épreuve du lot 0a (tâches 0 et 2 rendues)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E.

- Branche jugée : j2-corps à 7efc9fd. Base : 1b9b754 (tâche 1 fusionnée dans j2).
- Copie propre : `git worktree add --detach /tmp/contre-j2-0a 7efc9fd`. Une seconde copie, à e8f7590 (essais commis, code
  pas encore commis), a servi à voir les essais échouer avant le code et de témoin pour l'allocation.
- Méthode : celle du § 7.1. Chaque chiffre ci-dessous vient d'une commande lancée pour cette contre-épreuve.
- Toutes les mesures ont été prises sous charge : machine cloud à 4 cœurs partagés, `nice -n 19`, charge relevée de 0,5
  à 1,6 par `uptime`. Elles n'ont pas valeur de verdict de temps.

## Verdict : **renvoyé**

Le lot n'est rendu qu'en partie. Les tâches 3 à 10 manquent (le rapport de l'auteur le dit), si bien que la plupart des
critères portés par le lot (§ 7.2) n'ont ni code ni essai :

- J2-05, J2-06, J2-08, J2-09, J2-10, J2-11, J2-13, J2-42, J2-43 et J2-44 ;
- la fonction de relevé de J2-02 b : `releverEpisodes` est encore la souche.

Sur la tâche 2, deux critères portés sont manqués, et je les reproduis : J2-01 c et J2-02 a. `npm test` échoue sur un
cinquième essai en plus des quatre de la dette, ce que la décision 31 interdit. Une mutation de l'état déclaré passe
toute la suite sans la faire échouer.

## Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `nice -n 19 npm test` (dans la copie, 222 s sous charge) | 740 essais, 735 réussis, **5 échecs**, 0 sauté, 0 à faire |
| Vérificateur | `npm run verifier` | passe (143 fichiers, syntaxe correcte) |
| Essais avant le code | à e8f7590 : `node --test tests/contact.test.mjs` ; `node --test --test-name-pattern="J2-04" tests/ordre.test.mjs` | contact.test : le fichier entier échoue (l'import de `CONTACT` manque) ; J2-04 a échoue ; **J2-04 b passe déjà** |
| Percée J2-02 a | mon script `perce.mjs` (scratchpad de cette contre-épreuve) : scène contact, `morsure: [1, 0]`, b = 0,15, graines 1 à 20, 1 200 tics, x0 et percée selon le Choix 9 | reproduit (ci-dessous) |
| Rotation J2-04 b | mon script `rotation.mjs` : duelMiroir, graine 1, b = 0,15, deux Appels au centre ; rotation normale, inversée et décalée | 600 et 6 000 tics (ci-dessous) |
| Reprise au milieu d'un contact | mon script `reprise.mjs` : instantané de la scène contact (graine 1) aux tics 245 et 305, restauré dans un monde neuf (graine 7), 900 tics comparés | 0 écart d'empreinte ; `contactNoue` au même tic des deux côtés |
| Allocation du tic | `node --expose-gc tools/alloc.mjs --scene partie --chauffe 1500 --tics 1500 --profil 0` | 33 592 octets à 7efc9fd contre 33 520 au témoin e8f7590 (11 événements des deux côtés) |

## Verdict par critère

| Critère | Verdict | Constat |
|---|---|---|
| J2-01 a, miroir | tenu | Vert dans `npm test` (essai 116). La mutation M2 (ci-dessous) le fait échouer. Reste ouvert au directeur : la scène miroir ne transfère jamais, et le transfert n'est prouvé que sur un état fabriqué (34 × 15). L'essai a été modifié après son commit (e8f7590), mais avant le code. |
| J2-01 b, matière à 1e-12 | tenu | Vert (essai 117). M1 (le signe d'une part reçue) le fait échouer. |
| J2-01 c, front sur veine | **non reproduit** | `npm test`, essai 118 : « le bord capillaire a perdu 0 cellules en 10 pouls » (seuil 10). Même avec une tenue nulle (mutation M4), le bord perd moins de 10 cellules. |
| J2-01 d, tronc | tenu | Vert (essai 119). M4 (tenue R = 0) le fait échouer, donc l'essai discrimine. |
| J2-01 e, naissance disputée | tenu | Vert (essai 120). M5 (égalité à 0 au lieu de 1e-12) le fait échouer. |
| J2-01 f, champ 21 | tenu | Vert (essai 121). M2 le fait échouer. |
| Souche touchée, `contactNoue` | tenu | Vert (essai 122). M6 (5 pas au lieu de 6) le fait échouer. |
| J2-02 a, percée | **non reproduit** | Parois égales : 1 percée sur 20 (graine 20, 13,15 pouls). Paroi 2 = 1,5 : 1 sur 20 (13,78 pouls). Les 19 autres parties ne percent pas en 1 200 tics. Avec la Morsure des deux corps (le défaut de la scène, `morsure: [1, 1]`) : 0 sur 20. Les chiffres de l'auteur sont reproduits au centième. |
| J2-02 b, fonction de relevé | **non reproduit** | `releverEpisodes` rend toujours `{ episodes: [], figes: [] }`, sans essai (tâche 10 non faite). |
| J2-04 a | tenu | Vert (essai 460). La mutation intégrée (passe déplacée avant les contacts) est jouée par l'essai et détectée. |
| J2-04 b, part de 0a (600 s) | tenu | Sur 6 000 tics : 0 écart d'empreinte entre les trois rotations ; premier pas de contact au tic 851 ; 340 pas de contact ; 5 cellules mortes au contact. Réserve : l'essai de `npm test` (60 s) ne voit **aucun** contact (champ 21 nul sur 600 tics, 0 cédé), et il passait avant le code. |
| J2-05, J2-06, J2-08 a à h, J2-09, J2-10 a à d, J2-11 a et b, J2-13, J2-42, J2-43 a, b et f, J2-44 (critères des tâches 1, 3 à 9) | **non reproduit** | Tâches non faites : aucun code, aucun essai sur cette branche. J2-44 relève de la tâche 1, déjà contre-éprouvée ailleurs : je ne le juge pas ici. |
| Tâche 0, dette des quatre essais | tenu (relevé) | Les quatre essais nommés par la décision 31 échouent tels quels (essais 144, 203, 204 et 709). Aucun n'est touché. Leur verdict attend les tâches 4, 5 et 8. |
| Décision 37 | non vérifiable | Le script de l'auteur est hors dépôt. La cause structurelle est confirmée : `grep -rn "depenser(" src` ne trouve aucun appelant. Les parts au plafond (0,264 en moyenne) ne sont pas rejouées. La Lampe n'existe pas. |
| Empreinte du J1 | tenu | `tests/jumelle.test.mjs` est vert dans `npm test`. |
| `npm test`, règle de la décision 31 | **non reproduit** | 5 échecs, dont J2-01 c, hors de la dette. |
| `npm run verifier` | tenu | Passe. |

## Les tests précèdent-ils le code ?

Lu dans `git log -p` : 43e7355 (essais) → e8f7590 (essai J2-01 a modifié) → 15739a9 (code). Aucun fichier de `src/` n'est
touché avant 15739a9, et aucun essai n'est touché après.

Deux réserves :
- **contact.test.mjs** n'a été vu échouer que par l'import manquant (`CONTACT`), pas assertion par assertion. Mes
  mutations M1, M2, M4, M5 et M6 suppléent pour a, b, d, e, f et la souche touchée.
- **J2-04 b passait avant le code.** L'auteur le dit ; c'est une garde de rotation.

## Mutations

Chaque mutation est appliquée dans la copie propre, avec `perl`, puis l'essai est lancé et le fichier restauré par
`git checkout`. Le script est `muter.sh`, dans le scratchpad de cette contre-épreuve.

| # | Genre | Mutation (src/logique/contact.js) | Essais qui échouent |
|---|---|---|---|
| M1 | signe | `monde.provision[k][i] += q` → `-= q` (part reçue par l'attaquante) | J2-01 b |
| M2 | ordre | `livre.fill(0)` remonté avant la phase 1 | J2-01 a, b, f |
| M3 | oubli d'état déclaré | les paires nouées passent de `org.etatJ2.noues` (déclaré) à `monde.travail.noues` (Int32Array, non déclaré) | **aucun** (contact, ordre, etat, determinisme, jumelle, monde, sauvegarde, partie : 103 réussis ; seul J2-01 c échoue, comme avant la mutation) |
| M4 | (contrôle de J2-01 d) | tenue `R` multipliée par 0 | J2-01 a, d |
| M5 | seuil | `EGALITE_NAISSANCE = 1e-12` → `0` | J2-01 e |
| M6 | seuil | `PAS_TOUCHEE = 6` → `5` | souche touchée |

M3 survit à toute la suite, alors que le défaut est réel. Avec M3, `reprise.mjs` (instantané au tic 305) republie
`contactNoue` au tic 311 dans la partie reprise, et pas dans la partie continue. Le code rendu, lui, déclare bien cet
état : sans mutation, 0 écart et le même `contactNoue`. Aucun essai ne prend d'instantané au milieu d'un contact :
`sceneContact` et `sceneDuelMiroir` ne sont employées que par contact.test et ordre.test, et jamais avec `instantane`.

## Lecture du diff (1b9b754..7efc9fd, src/)

- **Déterminisme.** Ni `Math.random` ni `Date`. Les ordres sont fixés : organismes croissants, `org.liste`, voisines 0
  à 7. Le reste des parts va à la dernière attaquante, de façon déterministe.
- **Allocations.**
  - Les tableaux sont posés à l'installation : `gC`, `cF`, `cK`, `cA`, `cDm`, `cQ`, `cListe`, `paires`, `valeurOrg`,
    `contactTenue`, `contactPression`.
  - Aucun objet n'est créé dans le tic hors de `publier`.
  - Mesuré sur la scène partie : +72 octets par 1 500 tics contre le témoin (33 592 contre 33 520).
  - La scène contact n'a pas été mesurée (`alloc.mjs` n'a pas d'option pour elle, tâche 9).
- **État caché.**
  - `livre`, `pasContactSuite` et `contactN` sont déclarés (tâche 1). `etatJ2.contact` et `etatJ2.noues` sont dans
    l'état simple du J2.
  - `monde.contactTenue` et `monde.contactPression` (champ 34) ne sont pas déclarés : c'est la Divergence de l'auteur.
    Une partie reprise a un champ 34 nul jusqu'au pas de contact suivant. Cet état ne touche pas la logique, mais il
    touche la trame.
  - `valeurOrg` est remis à −1 après chaque passe de naissances.
- **Tests affaiblis.** e8f7590 retire de la scène miroir l'assertion « le tic de contact a fait perdre de la matière » et
  la reporte sur un état fabriqué. Le cahier (J2-01 a) n'exige pas de transfert dans la scène elle-même, mais la
  modification d'un essai commis doit passer par le directeur. Aucun essai du J1 n'est touché, ni seuil recalé.
- **Paramètres.**
  - `MIROIR_FIXE.phiExploratrice = 1e9` sort des BORNES de parametres.js (max 1,5), sans contrôle.
  - Son commentaire renvoie à tests/ordre.test.mjs, qui ne l'emploie pas.
  - `etatJ2.morsure` passe de 1 à 0 par défaut.
- **Règles.**
  - La demande lit φ au début du tic (« au tic précédent »).
  - La consommation κ est lue sur φ*, multipliée par theta, brûlée en L2 et mise au livre.
  - F = livre/(10·dt), f = F/k, N = Σf − F et R = r0·m·paroi·(0,5 + s), divisée par 2 en diastole.
  - Δm = min(m ; kC·(N − R)). Les parts sont calculées sur l'état figé, puis appliquées.
  - Les morts sont en deux phases, sans refuge.
  - Tout est conforme au § 3.10.1, sous les Choix déclarés.

## Défauts

1. **Bloquant. Tâches 3 à 10 absentes.** Constat : `src/logique/territoire.js`, `poussee.js`, `rendre.js` et `traiter.js`
   n'ont pas de règle ; `releverEpisodes` est une souche. Reproduction : `git diff --stat 1b9b754 7efc9fd`, où seuls
   contact, transport, croissance, bilan, corps, regles, scenes et trame sont touchés. Attendu : les tâches 3 à 10 du
   § 7.2 et leurs critères.
2. **Majeur. J2-01 c manqué.** Reproduction : `nice -n 19 npm test`, essai 118 : « le bord capillaire a perdu 0 cellules
   en 10 pouls ». Attendu : au moins 10.
3. **Majeur. J2-02 a manqué.** Reproduction : `nice -n 19 node perce.mjs /tmp/contre-j2-0a 1 0` donne 1 sur 20 ; avec
   `1.5 0`, 1 sur 20. Attendu : une percée moyenne entre 5 et 15 pouls sur les 20 graines, et 1,5 fois plus avec la
   paroi 1,5. Le repli r0 puis kC n'a pas suffi (mesures de l'auteur, non rejouées) ; c'est au directeur.
4. **Majeur. `npm test` échoue hors de la dette.** Reproduction : `nice -n 19 npm test` donne 5 échecs (essais 118, 144,
   203, 204, 709). Attendu : au plus les quatre de la décision 31.
5. **Majeur. Aucun essai ne protège l'état du contact à la reprise.** Reproduction : la mutation M3 ne fait échouer aucun
   essai, alors que `reprise.mjs` montre un `contactNoue` republié. Attendu : un essai d'instantané et de restauration au
   milieu d'un contact (scène contact, entre deux pas, livre plein), qui compare l'empreinte et les événements (§ 8,
   déterminisme : tout état neuf déclaré).
6. **Mineur. L'essai J2-04 b sur 60 s ne voit aucun contact.** Reproduction : `rotation.mjs 600` donne un premier contact
   à −1 et 0 cédé ; il passait avant le code. Attendu : la garde de 60 s du cahier, plus une variante qui contienne des
   pas de contact (par exemple la scène contact). Le 600 s est tenu (0 écart, contact dès le tic 851).
7. **Mineur. Mesures de l'auteur hors dépôt.** `perce.mjs`, `cout.mjs`, `sonde*.mjs` et `mesures/*.jsonl` sont absents
   de la branche : J2-02 a, le repli et la décision 37 ne se rejouent pas par les commandes du rapport. J'ai écrit mes
   propres scripts pour J2-02 a.
8. **Mineur. `MIROIR_FIXE.phiExploratrice = 1e9` hors des BORNES**, et son commentaire est faux. Lecture de
   src/logique/scenes.js:381 et src/logique/parametres.js:134.

## Au directeur

- **Les arbitrages demandés par l'auteur sont nécessaires avant toute reprise** :
  - le puits en deux phases (J2-01 c, J2-02 a) ;
  - la veine tenue pour J2-01 c ;
  - le cas fabriqué pour J2-01 a ;
  - l'acte ≥ 1.
  
  Ma mesure ajoute un fait : même avec une tenue nulle (M4), J2-01 c reste sous le seuil. La force (κ, donc F) est trop
  faible, pas la tenue. Le repli « r0 » du § 2.4 ne peut donc pas suffire seul.
- **Proposition** : renvoyer le lot à sa tâche 2, pour l'essai de reprise du défaut 5 et l'arbitrage du puits, puis aux
  tâches 3 à 10. La prochaine contre-épreuve rejouera les critères restés verts.
