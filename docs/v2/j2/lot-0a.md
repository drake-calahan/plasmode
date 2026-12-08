# Lot 0a « corps de l'acte I » (tâches 0 et 2 à 10) — rapport

Branche j2-corps, base 1b9b754 (tâche 1 fusionnée dans j2). Cahier : jalon 2, § 0.8 (décisions 31 à 42), § 3, § 7.2,
§ 8. Tous les temps de ce rapport sont pris **sous charge** (conteneur à 4 cœurs, `nice -n 19`).

## État du lot, en bref

- **Faites** : tâche 0 (dette des quatre essais, décision 37) et tâche 2 (le contact), chacune avec ses essais écrits
  d'abord, vus échouer et commis avant le code.
- **Non faites** : tâches 3 à 10 (territoire et Humeur, coupes, Poussée, Rendre, Merci/Traiter/cœur tué, matière de
  l'acte I, outils de coût, relevé de J2-02b). Le commit « v2 : palier 2 du lot 0a » (après la tâche 4) n'existe donc
  pas. La raison est le temps de la session, pas un blocage : la tâche 2 a demandé plus de mesures que prévu (deux
  critères manqués, ci-dessous, et le repli de J2-02 essayé en entier). Les décisions 38 et 42 (b à e : `--temoin-partie`,
  la règle des champs x, y dans architecture.md) relèvent des tâches 8 et 9 et ne sont pas faites.
- **Critères de la tâche 2** : J2-01 a, b, d, e, f et J2-04 a, b (sur 60 s) tenus ; **J2-01 c manqué** et **J2-02 a
  manqué** avec les constantes du cahier ; le repli r0 puis kC ne suffit pas (au directeur, ci-dessous).
- `npm test` final (15739a9 + ce rapport) : 740 essais, 735 réussis, **5 échecs** : les 4 de la dette (décision 31) et
  J2-01 c. `npm run verifier` passe.

## Tâche 0 — la dette des quatre essais du J1 (décision 31)

Relevé de départ, sur 1b9b754 (`nice -n 19 npm test`, 3 min 12 s sous charge ; 730 essais, 726 réussis, 4 échecs, 0 sauté,
0 à faire). Les quatre échecs sont les essais nommés par la décision 31, et eux seuls :

| Essai | Valeur relevée | Règle du J2 qui le reprend | Tâche où la règle entre |
|---|---|---|---|
| (a) coupe d'une vraie boucle contournée (5 graines) | graine 1 en échec (510 s, boucle (85, 66)-(86, 67) : + 0,006 de flux sur la route pour 0,252 coupé ; seuil 0,025) ; graines 2 à 5 contournées | § 3.10.3 : « ta coupe » laisse une cicatrice (aucune naissance à ≤ 3 cellules pendant 360 tics) | 4 |
| (b) famine, graines 1 à 5 | lointain / proche à +180 s : 0,4019/0,3952 ; 0,4245/0,3907 ; 0,3268/0,3750 ; 0,3786/0,3563 ; 0,4390/0,3527 ; moyennes 0,3942/0,3740 | § 3.10.11 : corps recomposés à chaque tic, correction de matière par corps | 8 |
| (c) famine, graines 1 à 20 | moyennes 0,392/0,379 ; lointain au-dessus du proche dans 11 graines (1, 2, 4, 5, 8, 9, 13, 14, 16, 19, 20) | idem | 8 |
| (d) trésor à deux nutriments (base 05807ab) | graine 1 : 5,25 et 276,75 pour la base 10,41 et 346,74 | § 3.10.11 et l'économie (correction par corps ; un trésor dépensé par la Poussée) | 5 et 8 |

Aucune des règles qui les reprennent n'existait avant ce lot : chaque essai est rejoué après la tâche qui pose sa règle
(commande de rejeu : `nice -n 19 node --test --test-name-pattern="<début du nom>" tests/<fichier>.test.mjs`), et le
verdict est écrit à la section finale de cette tâche, avec la cause mesurée et la sous-règle si l'essai reste rouge.
Aucun des quatre n'est touché.

## Décision 37 — la part de la croissance payée par le trésor

Mesure du 08/12 sur 1b9b754 (script hors dépôt, mêmes boucles que tools/arene.mjs ; sous charge, sans temps) :
- **Éveil, scripté (politiqueEveil), graines 1 à 10, 2 400 tics** : dépense du trésor 0,000 S dans chaque graine, matière
  construite 307,7 à 365,8 S : part de la croissance payée par le trésor **0** ; part des tics où le trésor de coeurs[0]
  est à son plafond (15 S) : 0,229 ; 0,341 ; 0,364 ; 0,243 ; 0,271 ; 0,000 ; 0,318 ; 0,391 ; 0,323 ; 0,155 (moyenne 0,264).
- **Partie de référence, joueur prototype, graines 1 à 10, 6 000 tics** : dépense 0 dans chaque graine (construit 2 034,6
  à 2 282,3 S) ; la scène est hors lieu (acte 0), le trésor n'a pas de plafond : temps au plafond 0.
- La Lampe n'existe pas encore (lot L) : elle n'est pas mesurée ici.
- Cause, structurelle : sous les règles du J1, rien ne sort du trésor vers le corps (`depenser` n'a aucun appelant ; le
  trésor ne quitte un cœur que vers le sol, à sa mort, ou vers un autre cœur, à la fonte). Sous les règles du J2 de ce
  lot, la seule sortie vers le corps est la Poussée (§ 3.10.4 : le trésor versé au stock de la cellule du cœur), qui
  dépend d'une commande. Sans Poussée jouée, la part reste nulle par construction.
- **Au directeur (avant le lot E)** : la part est nulle tant que personne ne pousse ; elle se mesurera sur les parties de
  l'expert (lot L, J2-23 : dépense/prélèvement) une fois la Poussée posée (tâche 5). Proposition : accepter le constat
  pour les scènes et les automates sans Poussée, et juger l'économie sur J2-23 et J2-24.

## Tâche 2 — le contact (§ 3.10.1)

### Ce qui est fait

- `src/logique/contact.js` : la demande γ (point d'appel `demandeContact`), la naissance disputée (`arbitrageNaissance`),
  l'étape 11 au tic ≡ 1 (`etapeContacts` : forces sur l'état figé, transferts calculés sur l'état figé puis appliqués,
  morts sans refuge, livre remis à 0, souche touchée, `contactNoue`), le champ 21 et la tenue/pression du champ 34.
- `src/logique/transport.js` : γ entre dans le seul système de S (diag += γ, rhs += γ·φM) ; κ = γ·max(0 ; φ* − φM),
  multipliée par theta, est brûlée (L2), comptée à part (`etatJ2.contact.brule`) et mise au livre ; le terme γ·(φ* − φM)
  entre dans l'identité du transport ; sous φM le puits est retenu pour le tic (`retenir`, marque 8), comme les autres
  termes bornés (sans cela le puits rendait γ·(φM − φ*) que la consommation ne compte pas, et la matière par organisme
  dérivait de 4e-7 à 5e-5 en relatif : vu avant la correction).
- `src/logique/croissance.js` : la plus forte demande de chaque organisme pour chaque cellule (`travail.valeurOrg`), tenue
  sans branche ; le contact y lit la meilleure demande des autres organismes.
- `src/logique/bilan.js` : la moitié au sol entre à la ligne L7 ; Échanges = reçu − (cédé − sol) − dépense.
- `src/logique/corps.js` : `etatJ2.morsure` vaut 0 par défaut (la scène contact pose ses options) ; `etatJ2.contact`
  { brule, recu, cede, sol, mortes } et `etatJ2.noues`.
- `src/logique/regles.js` : `installerRegles` pose `demandeContact` et `arbitrageNaissance` (une option `appels` du
  lot les remplace toujours).
- `src/logique/trame.js` : champ 34, tenue R et pression N des cellules au contact.
- `src/logique/scenes.js` : option `miroir` de la scène contact, exploratrices éteintes (`phiExploratrice` 1e9).
- `docs/v2/modele.md`, § 3.12 : la règle écrite.

### API

- `CONTACT` (gelé) = { gamma 0,25, gammaM 2, phiM 0,3, r0 1, kC 0,1 } ; `EGALITE_NAISSANCE` = 1e-12 ;
  `REGLAGE_CONTACT` = { r0, kC } (valeurs en jeu, celles du cahier ; les outils de mesure du repli le changent).
- `installerContacts(monde)` ; `demandeContact(monde, diag, rhs)` ; `arbitrageNaissance(monde, i, o1, o2)` → organisme
  ou 0 ; `etapeContacts(monde)` ; `releverEpisodes(evenements)` → { episodes: [], figes: [] } (souche, tâche 10).
- `monde.contactTenue`, `monde.contactPression` : Float64Array(N), propriétés non énumérables vers
  `monde.travail.contactTenue/contactPression` (non déclarées : l'instantané ne les porte pas).
- `org.etatJ2.contact` { brule[K], recu[K], cede[K], sol[K], mortes } ; `org.etatJ2.noues` (bits par numéro) ; événement
  `contactNoue { org, autre }` (org < autre).

### Essais (écrits d'abord)

- 43e7355 : `tests/contact.test.mjs` (8 essais : constantes, J2-01 a à f, souche touchée) et deux essais ajoutés à
  `tests/ordre.test.mjs` (J2-04 a, b). Vus échouer avant le code : contact.test entier (l'import de `CONTACT` manque),
  J2-04 a en échec ; **J2-04 b passait déjà** avant le code (c'est une garde de rotation : elle tient depuis le J1 et
  doit rester vraie avec le contact).
- e8f7590, avant le commit du code : **J2-01 a précisé**. L'essai d'origine exigeait qu'un tic de contact de la scène
  miroir transfère de la matière ; mesuré : dans la scène miroir, les deux fronts se mordent également et N_j = 0 à
  chaque cellule au contact pendant 1 200 tics (2 cellules au contact, aucun transfert). L'assertion de transfert est
  passée sur un état miroir fabriqué (34 × 15, fronts qui se touchent sur 5 lignes, livre posé), où le pas transfère et
  tue une cellule de chaque côté ; la scène miroir garde toutes ses autres assertions (état miroir à 1e-9 avant et
  après, champ 21 posé, livre remis à 0). C'est une modification d'un essai commis, signalée ici.
- Pendant le code, deux essais du J1 sont tombés puis revenus : `tests/tic.test.mjs` « désoptimisations » (graine 1 et
  commande tardive : « Insufficient type feedback for generic keyed access » dans `demander` au tic 2 800), réparé en
  tenant `valeurOrg` sans branche ; et l'allocation du tic (`node --expose-gc tools/alloc.mjs --scene partie --chauffe
  1500 --tics 1500 --profil 0`) montée de 32 872 à 61 616 octets par 1 500 tics : `second()` dans croissance.js
  calculait des nombres à virgule à chaque naissance, interprétée ; la recherche passe dans `arbitrageNaissance`, qui
  rend o1 tout de suite à l'acte 0 : 33 736 octets (témoin 9b319ca : 32 872).

### Critères

| Critère | Valeur | Seuil | Charge | Commande |
|---|---|---|---|---|
| J2-01 a, miroir | scène miroir : état miroir ≤ 1e-9 avant et après le tic ≡ 1 ; état fabriqué : transfert, 1 morte de chaque côté, miroir ≤ 1e-9 | 1e-9 | sous charge | `node --test --test-name-pattern="J2-01 a" tests/contact.test.mjs` |
| J2-01 b, matière | ≤ 1e-12 à chaque tic sur 1 200 tics, et lignes de chaque organisme (avec reçu − cédé) ≤ 1e-12 ; sol = reçu, cédé = reçu + sol | 1e-12 | sous charge | idem, « J2-01 b » |
| J2-01 c, front sur veine | **0 cellule perdue en 10 pouls** (veine de 900 posée au tic 0 ; elle tombe à 105–120 au premier contact) ; veine tenue à 900 à chaque tic (sonde hors dépôt) : 1 cellule en 10 pouls | ≥ 10 | sous charge | idem, « J2-01 c » ; sonde : scratchpad `sonde6.mjs 900 0 1` |
| J2-01 d, tronc | 0 cellule perdue en 20 pouls (veine 400 posée au tic 0) | 0 | sous charge | idem, « J2-01 d » |
| J2-01 e, naissance disputée | écart 1e-9 : le plus grand gagne ; écarts 4e-13 et 0 : à personne, chantiers intacts | — | — | idem, « J2-01 e » |
| J2-01 f, champ 21 | égal à min(254 ; ceil(m/(6·kC·(N − R)))) à chaque pas ; 255 sans perte ; 0 hors contact | — | — | idem, « J2-01 f » |
| J2-02 a, percée | parois égales : **1 percée sur 20** (13,15 pouls) ; paroi 2 = 1,5 : 1 sur 20 (13,78 pouls) ; les autres parties : aucune percée en 1 200 tics | moyenne dans [5 ; 15] pouls ; × 1,5 | sous charge, 8,1 s les 40 parties | scratchpad `perce.mjs 1 0.1 1 1 20` et `perce.mjs 1 0.1 1.5 1 20` |
| J2-04 a | 0 cellule tuée au contact vue par la passe de l'organisme 1, 0 dans une empreinte observée ; mutation (passe avant les contacts) : des cellules vues | — | sous charge | `node --test --test-name-pattern="J2-04" tests/ordre.test.mjs` |
| J2-04 b | empreinte identique à chaque seconde sur 60 s (duelMiroir, b = 0,15, Appels au centre), rotation inversée et décalée | — | 4,7 s | idem ; 600 s au conteneur : **non mesuré** |

### Repli de J2-02 (§ 6 du cahier : r0 puis kC, par pas de 10 %)

Graines 1 à 20, parois égales, Morsure du corps 1 dès le tic 0, 1 200 tics (`perce.mjs r0 kC 1 1 20`) :

| r0 | kC | percées | moyenne (pouls) |
|---|---|---|---|
| 1 (cahier) | 0,1 | 1/20 | 13,15 |
| 0,9 | 0,1 | 1/20 | 13,08 |
| 0,7 | 0,1 | 1/20 | 12,82 |
| 0,5 | 0,1 | 0/20 | — |
| 0,3 | 0,1 | 0/20 | — |
| 0,1 | 0,1 | 0/20 | — |
| 0,1 | 0,2 | 5/20 | 12,58 |
| 0,1 | 0,5 | 6/20 | 11,25 |
| 0,1 | 1 | 5/20 | 10,36 |
| 0,1 | 2 | 5/20 | 11,16 |

Les pas de r0 sont pris de 0,2 en 0,2 sous 0,9 (pas tous les 10 %). Rien ne suffit : même à r0 = 0,1 et kC = 2, moins
d'un tiers des parties percent. Mesuré dans les sondes : les fronts se touchent sur 2 à 4 cellules seulement (les barres
se résorbent en réseau avant le contact : 108 → 40 cellules par corps sans contact), et la pression N reste de 0,1 à
0,2 S/s, car le puits γM = 2 /s tire φ* près de φM et κ reste petit. **Aucun repli n'est adopté** : `REGLAGE_CONTACT`
garde les valeurs du cahier.

### Coût et allocations

- Coût entrelacé contre le témoin 9b319ca (copie par `git archive`, scratchpad `cout.mjs`, 3 exécutions alternées, 300
  tics de chauffe puis 900 mesurés, sous charge, charge 0,79 → 0,91) : disque de 2 000 cellules (acte 0) 1,254 ms/tic
  contre 1,270 (rapport 0,988) ; scène contact 0,100 contre 0,077 ms/tic (rapport 1,305 : la demande parcourt les 8
  voisines des cellules au-dessus de φM à chaque tic, et l'étape remet ses tableaux à zéro).
- Allocation du tic, scène partie (J1) : 33 736 octets par 1 500 tics contre 32 872 au témoin (mêmes 11 événements).
  La scène contact n'est pas mesurée (alloc.mjs n'a pas d'option `--scene contact` : c'est la tâche 9).
- Empreinte du J1 inchangée (`tests/jumelle.test.mjs` : tic 600 = 1552108506, tic 1 200 = 4252065937).

## Dette du J1 (décision 31) après la tâche 2

`npm test` final : (a) boucle/coupe, (b) famine 1 à 5 et (c) famine 1 à 20 restent rouges, comme à la base ; (d) le
trésor à deux nutriments reste rouge. Aucune règle de la tâche 2 ne les touche (le contact ne joue qu'à l'acte I et
entre deux souches) ; leurs règles sont aux tâches 4, 5 et 8, non faites : ni verdict ni sous-règle à ce jour.

## Écarts et Divergences

- **Choix** : le contact ne joue qu'à l'acte ≥ 1 avec au moins deux organismes (comme le Lobe gras). Sans cela, les
  mondes du J1 à deux organismes (acte 0) changeaient de tic (décision 35).
- **Choix** : le chantier de la cellule mordue reste (le cahier dit « mt, stocks et réserves ») ; une cellule sans cœur
  n'a pas de diastole ; la satisfaction s_j est celle du transport du même tic ; le sol « combat » est un détritus
  ordinaire (point `solDe`, nature 2, neutre).
- **Choix** : « voisine d'une autre souche » par pas ouvert, une diagonale fermée seulement par un mur de coin.
- **Choix** : la morsure de la scène (`morsure : 1`) fait mordre toutes les cellules au contact de l'organisme (les
  couloirs des épingles viennent avec la tâche 4).
- **Divergence** : option `miroir` de la scène contact, `phiExploratrice` = 1e9. Le cahier dit « b = 0, bruit des
  pointes nul, solveur à 1e-12 » ; mesuré, l'élection des exploratrices (blocs de la maille, non symétriques par
  x ↔ 59 − x) rompt la symétrie au tic 233 (écart 2,6e-3 en (12, 8)), avant tout transfert. tests/ordre.test.mjs fait
  de même (FIXE). Fichier d'un autre lot touché : non (scenes.js, tâche 1 de ce lot).
- **Divergence** : la tenue et la pression du champ 34 ne sont pas déclarées (un champ déclaré de plus faisait échouer
  tests/etat.test.mjs, qui exige que chaque champ change dans une scène du J1) : une partie reprise les retrouve au pas
  de contact suivant.
- Essai modifié après son commit : J2-01 a (ci-dessus).
- Aucun nom renommé.

## Au directeur

1. **J2-01 c et J2-02 a manqués avec les constantes du cahier ; le repli r0 puis kC ne suffit pas** (tables ci-dessus).
   Le cahier prévoit alors que le directeur revoie le puits en deux phases. Proposition : que la force parte de la
   demande (γ·(φ_avant − φM)) plutôt que de la consommation résolue, ou que F soit rapportée au nombre de voisines
   mordues sans division par k ; à mesurer sur la même grille avant d'être adopté.
2. **J2-01 c, la veine « imposée »** : la scène pose D au tic 0 seulement ; la veine retombe à environ 110 au contact.
   Proposition : la tenir à D pendant l'essai (option de scène), ce qui ne suffit pas non plus aujourd'hui (1 cellule
   en 10 pouls).
3. **J2-01 a** : la scène miroir ne transfère jamais (fronts symétriques : N = 0). Proposition : accepter le cas fabriqué
   (34 × 15) comme preuve du transfert miroir.
4. **Acte ≥ 1** pour toutes les règles du contact : à confirmer.
5. Tâches 3 à 10 non faites : à rendre à une session suivante, sur cette branche.

## Limites

- J2-04 b n'est mesuré que sur 60 s (npm test) ; les 600 s au conteneur ne sont pas faites.
- `tools/desopt.mjs`, `tools/perf.mjs --scene` et l'allocation de la scène contact ne sont pas mesurés (tâche 9).
- Les sondes et scripts de mesure sont hors dépôt (scratchpad de la session : `perce.mjs`, `cout.mjs`, `sonde*.mjs`) ;
  leurs sorties brutes : `mesures/j2-02a-cahier.jsonl`, `mesures/npm-test-final.txt`.

## Corrections après contre-épreuve

Contre-épreuve : docs/v2/j2/contre-0a.md (commit f832813). Chaque défaut a été rejoué ; un défaut réel a reçu un essai
d'abord, vu échouer et commis avant le code. Commits de la correction : 9288a11 à HEAD de j2-corps (liste au bas de la
section). Mesures de temps : sous charge (conteneur partagé, suites sous `nice -n 19`).

### Défauts corrigés

- **(majeur) Reprise au milieu d'un contact, mutation M3.** Essai neuf dans tests/contact.test.mjs : instantané passé par
  JSON à un tic ≡ 5 après contactNoue, livre plein, restauré dans une scène d'une autre graine, 600 tics comparés
  (événements et empreinte), aucun contactNoue republié, matière cédée pendant la suite. La mutation M3 (paires nouées
  rangées dans monde.travail) le fait échouer : contactNoue republié au tic 261. Commit 9288a11.
- **(mineur) J2-04 b sur 60 s sans contact.** Variante neuve au contact dans tests/ordre.test.mjs : scène contact
  (b = 0,15, morsure [0, 1]), 900 tics, trois rotations, au moins 10 pas de contact et de la matière cédée. Commit 9288a11.
- **(mineur) Scripts de mesure hors dépôt.** tools/percee.mjs rejoue J2-02 a et le repli r0, kC
  (`node tools/percee.mjs --json`). Commit 5965209.
- **(mineur) MIROIR_FIXE.phiExploratrice à 1e9, hors des BORNES.** Essai des BORNES (seule la tolérance du solveur, qui
  n'a pas de bornes, en est exclue), vu échouer sur phiExploratrice ; la scène éteint les exploratrices par
  gExploratrice 0 (Curiosité 0, dans les BORNES) ; commentaire juste. Commits a087b4b, 087e442.
- **(bloquant, en partie) Tâches 3 à 10 absentes.** Faites dans cette correction :
  - tâche 3, territoire et Humeur (J2-11 a, b) : tests/territoire.test.mjs, tests/humeur.test.mjs ; src/logique/territoire.js,
    humeur.js. Commits ca4ed44, 2df7e58, 1a89888 ;
  - tâche 4, coupes (J2-08 a à h) : tests/coupe-etrangere.test.mjs ; src/logique/coupe.js (coupe étrangère, entaille,
    drapeaux E et C, cicatrice de toute coupe par le point naissancePermise, verrou d'une rivale, jeton immobilisé 180
    tics). Commits 5f16ec8, cbef760 ;
  - tâche 4, Morsure (§ 3.4, § 3.10.3) : tests/morsure.test.mjs ; intention.js (poserMorsure, entretenirMorsures,
    couloirs), commandes.js (mordre), contact.js (γM dans le couloir). Commits 2291990, 2bb4d93 ;
  - tâche 5, Poussée (J2-05) : tests/poussee.test.mjs ; src/logique/poussee.js, versement compté dans l'identité du
    transport (transport.js), hK = 0, gd × 3 (pointes.js), reste dans les trésors (corps.js, bilan.js). Commits 4e35c09,
    b6354fa.

### Défauts non corrigés

- **(bloquant, reste) Tâches 6 à 10** : J2-06 (rendre), J2-09, J2-10 a à d (merci, Traiter, cœur tué), J2-13, J2-42,
  J2-43, les outils de budget de la tâche 9 et releverEpisodes (J2-02 b, tâche 10) ne sont pas faits. Le contexte de
  travail de cette correction s'est épuisé avant eux. Pour J2-06, un calcul (node) montre un conflit à trancher avant
  le code : avec τM = 6 s, la branche rend 0,7612 en 180 tics si aucune cellule ne meurt, mais m = 1 passe sous
  mMort = 0,08 au tic 151, et la mort « avec ce recyclage de 0,8 » porte alors la part à 0,80 (hors de 0,760 ± 0,01) ;
  la résorption du J1 (tauTissu 10 s, recyclage 0,6) rend 0,5017 en 180 tics, et non 0,570 (passe sous mMort au tic
  252).
- **(majeur) J2-01 c (0 cellule perdue en 10 pouls) et J2-02 a (1 percée sur 20).** Rejoués : tools/percee.mjs rend 1
  percée (13,15 pouls) à la paroi 1, 1 percée (13,78) à 1,5. Le repli r0 puis kC du § 2.4 est épuisé ; le cahier dit
  qu'ensuite le directeur revoit le puits. Aucune règle n'est inventée ici : au directeur.
- **(majeur) npm test à 5 échecs** : voir le résultat ci-dessous.

### Essais refondus (signalés)

- J2-04 a passe de la graine 1 à la graine 2 (avec le territoire, la graine 1 ne tue plus au contact ; la graine 2
  tue dès le tic 352). jumelle : « territoire à 0 à la création » lu avant le premier tic ; champ couloir ajouté à
  NEUFS. etat : territoire, cicatrice et lignes de cicatrice exigés (la scène les change), couloir en notion d'après.
- Mes essais commis avant le code, corrigés de leur propre géométrie : J2-11 a (cellule de vision), J2-08 b (territoire
  et couloir posés sur la case arrondie du bout, (19, 12) et (19, 17), comme l'essai le dit), J2-08 f ((21, 18) est à
  3,4 cellules de (20, 15) par la distance du § 0 : permise ; (21, 17), à 2,4, refusée).

### Choix de ce lot (au directeur)

Territoire, Humeur et contact seulement à l'acte ≥ 1 avec deux organismes au moins ; territoire de toutes les souches
recalculé à chaque passe, chanfrein nominal ; facteurEntretien multiplie le dépérissement ; squelette = masqueVeine
pour le chevauchement ; case d'un bout de segment = coordonnées arrondies ; verrou de coupe d'une rivale par pouls
⌊tic/60⌋ ; cicatrice à toute coupe, à tout acte, recherche du § 0 bornée à 15 avec murs et cellules vivantes
bloquants, fin modulo 65 536 effacée à la lecture ; une épingle de Morsure n'attire pas les pointes ; gd = terme
d'attrait de la note d'une voisine ; cœur d'une Poussée choisi à vol d'oiseau (5·max + 2·min) ; pas de cœur
non provisoire : refus 5.

### Résultat final

- `npm test` (sous `nice -n 19`) : 769 essais, 764 réussis, 5 échecs : les quatre de la dette (décision 31 : coupe d'une
  vraie boucle contournée, famine graines 1 à 5, famine graines 1 à 20, trésor à deux nutriments) et J2-01 c (au
  directeur, ci-dessus). La cicatrice de toute coupe ne rend pas vert l'essai (a) de la dette.
- `npm run verifier` : « 144 fichiers, syntaxe correcte ».
- Fichiers d'autres lots touchés, là où le cahier les nomme (§ 3.11, tableau des fichiers) : transport.js et pointes.js
  (Poussée), corps.js et bilan.js (reste de la Poussée, champ couloir), contact.js (γM du couloir) ; rivales/azur.js
  n'est pas touché : la règle d'Azur au point naissancePermise reste au lot R, qui devra la composer avec la cicatrice.
