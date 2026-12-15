# Lot L du jalon 2 : lieux, campagne, automates et arène

Rapport du lot L (cahier du jalon 2, § 7.7), tenu sur la branche j2 (décision du directeur : pas de branche j2-lieux).
Chaque tâche y ajoute sa section datée.

## Tâche 0 (09/12) : suites du contact, décision 74 (c), (d), (f) et (g)

Point de départ : j2 à 6aa9ecb (corps stabilisé, septième contre-épreuve « tenu »). Portée : la décision 74 du § 0.14,
points (c), (d), (f) et (g), et rien d'autre. Les points (a), (b) et (e) ne demandent rien ici : (b) et (e) se jouent aux
tâches 7 et 9 du lot.

### Ce qui est fait

| Point | État | Commits |
|---|---|---|
| (d) estimateur de Morsure sur REGLAGE_CONTACT, perte divisée par paroi^e | **fait**, essai d'abord | d26056a (essai), ba65c98 (code) |
| (f) renommages permis | **fait** (2 essais) | 97da7e6 |
| (g) message d'échec de R2 | **fait** (message seul) | c0522ea |
| (c) assertion directe de tenue dans J2-01 d | **non commis : l'assertion échoue au point adopté**, pas seulement sous R = 0 ; mesures ci-dessous, au directeur | aucun |

### Fichiers et API

- `src/logique/rivales/estimateurs.js` : `voraciteMorsure` (interne, appelée par `estimer` pour le genre Morsure) lit
  `REGLAGE_CONTACT` (import de `../contact.js`) : r0, kC, mordant, le bit 2 de force (f_ij = F_i sans division par k_i,
  comme contact.js) et paroiPerte (e). La forme estimée sur 10 pouls (60 pas de contact) devient :
  g_V = 0,5 × Σ couloir min(m_j ; 60·kC·max(0 ; N^M_j − F_j − R_j)/paroi^e) × (1 + Σ_k réserve_k/m_j), avec
  F_i = mordant·γM·max(0 ; φ_S,i − φM), F_j = mordant·γ·max(0 ; φ_S,j − φM), R_j = r0·m_j·paroi·(0,5 + s_j).
  γ, γM et φM restent lus dans les données des rivales (`DONNEES_RIVALES.estimateurs.contact`). Aucune signature
  exportée ne change ; aucun état neuf ; aucune allocation ajoutée (six constantes locales par appel).
- `tests/estimateurs.test.mjs` : un essai neuf, « estimateurs, décision 74 (d) : Morsure — g_V suit REGLAGE_CONTACT (r0,
  kC, mordant, force, paroiPerte) et divise la perte par paroi^e ».
- `tests/contact.test.mjs` : deux noms changés (point (f)), corps des essais inchangés.
- `tests/structures-moteur.test.mjs` : la partie mesurée relève les passes non nulles ; les messages d'échec des essais R2
  les listent (point (g)).

### (d) L'estimateur de Morsure des rivales (défaut 25)

Essai d'abord (d26056a), sur un état fabriqué : deux cellules d'Azur (φ 1,3) contre deux cellules du joueur (m 20,
s 0,5, réserve 0,5, paroi 1,5, φ 0,3). Il juge g_V :
- au point adopté, valeur écrite : 0,5 × 2 × (60 × 0,667 × (4 − 3)/2,25) × 1,025 = 18,2313 ;
- sous 20 réglages (paroiPerte 0, 1, 2 × mordant 1, 2, 4 × force 0, 2, et deux autres points r0, kC), contre la même forme
  écrite dans l'essai ; au moins 12 réglages où la Morsure gagne (17 sur 20 ici, dont 15 où la perte est bornée par
  m = 20 : la division par la paroi y est jugée surtout par le point adopté et par les réglages non bornés) ;
- au point du cahier (r0 1, kC 0,1, mordant 1, force 0, paroiPerte 0), sur l'état du cas du lot R (m 1, paroi 1) : la
  formule d'avant, 1,5 ;
- le réglage en jeu est rendu à la fin.

Vu en échec sous la formule d'avant (à d26056a) : « g_V au point adopté : 0 au lieu de 18.231333333333335 ».
Commande : `nice -n 19 node --test --test-name-pattern="74 \(d\)" tests/estimateurs.test.mjs`.

Après le code (ba65c98) : tests/estimateurs.test.mjs, 12 sur 12 ; azur, frontière, morsure, rivale et alloc-rares,
65 sur 65 (`nice -n 19 node --test tests/azur.test.mjs tests/frontiere.test.mjs tests/morsure.test.mjs
tests/rivale.test.mjs tests/alloc-rares.test.mjs`, 96 s sous charge).

Preuve par mutation (copie jetable de ba65c98, une mutation à la fois, même commande) : les quatre sont prises.

| Mutation dans voraciteMorsure | Message de l'essai |
|---|---|
| sans `/ pe` (perte non divisée par la paroi) | « g_V au point adopté : 20.5 au lieu de 18.231333333333335 » |
| sans `mordant` sur F_i | « g_V au point adopté : 0 au lieu de 18.231333333333335 » |
| division par k_i toujours (bit 2 de force ignoré) | « g_V sous {"r0":0.1,"kC":0.667,"force":2,"mordant":1,"paroiPerte":0} : 0 au lieu de 20.5 » |
| `C.r0` (donnée du cahier) au lieu de REGLAGE_CONTACT.r0 | « g_V au point adopté : 0 au lieu de 18.231333333333335 » |

L'essai du lot R (« estimateurs : Morsure — g_R = prise × 1 ou 0,5 ; g_V = 0,5 × Σ couloir min(m ; 60·kC·max(0 ; N^M −
R)) × matière/m ») reste tel quel et vert : sur son état (m 1), la perte est bornée par m sous l'ancienne forme comme sous
la nouvelle (1,5 dans les deux cas).

### (f) Renommages

Deux essais de tests/contact.test.mjs, corps inchangés, ancien nom gardé en commentaire dans l'essai :

| Ancien nom | Nouveau nom |
|---|---|
| J2-01 f : « tombe dans N pouls » (champ 21) vaut ceil(m/(6·kC·(N − R))) à chaque pas de contact ; 255 au contact sans perte ; 0 ailleurs | J2-01 f : « tombe dans N pouls » (champ 21) vaut ceil(paroi^e·m/(6·kC·(N − R))) à chaque pas de contact ; 255 au contact sans perte ; 0 ailleurs |
| décision 68 (c), grille : REGLAGE_CONTACT.mordant vaut 1 (le cahier) ; à mordant 2 la force F_i double (N_j suit, f_ij = 2·F_i/k_i) ; la matière reste exacte | décision 68 (c), grille : REGLAGE_CONTACT.mordant vaut 2 (le point adopté, décision 71 ; 1 au cahier) ; à mordant 2 la force F_i double (N_j suit, f_ij = 2·F_i/k_i) ; la matière reste exacte |

Les deux sont verts sous leur nouveau nom (`nice -n 19 node --test --test-name-pattern="J2-01 f|68 \(c\), grille"
tests/contact.test.mjs`).

### (g) Le message d'échec de R2

La partie mesurée (`PARTIE`) relève, hors des fenêtres de mesure (comme `sans.push`), les paires (numéro de passe, octets)
des passes sans événement comptées qui allouent ; elle les rend dans son JSON (`listeNonNuls`). Les douze assertions
« passes … allouent encore après la 300e » ajoutent « passes non nulles après la 300e (numéro : octets) : … », et les
quatre assertions de la médiane ajoutent la liste de toutes les passes non nulles. Aucun seuil, aucun montage, aucune
mesure ne change.

Vu sur une copie jetable de c0522ea où `passeDuTic` (structures/installation.js) alloue un tableau à une passe sur 97
après la 400e : « 5 passes sans événement sur 590 allouent encore après la 300e (760 octets en tout) ; passes non nulles
après la 300e (numéro : octets) : 485 : 336 o, 486 : 40 o, 679 : 128 o, 776 : 128 o, 873 : 128 o ». Commande :
`nice -n 19 node --test --test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs`.

### (c) J2-01 d, l'assertion directe de tenue : elle ne tient pas au point adopté

L'assertion écrite comme la décision la dit : dans J2-01 d, à chaque pas de contact (tic ≡ 2 après `avancer`, comme
J2-01 f), pour chaque cellule de la veine imposée (y = 10, x de xV à 54, corps 2) au contact (champ 21 non nul),
`monde.contactTenue[i] > monde.contactPression[i]`, et au moins une cellule jugée. Le texte exact de l'essai est en bas de
cette section.

- **Sous R = 0** (copie jetable, `let R = 0 * m[j]` dans contact.js) : elle tombe, « tic 202, veine (28, 10) au contact :
  tenue R 0 ≤ pression N 0.05704101569647549 ».
- **Au point adopté, sans mutation** (6aa9ecb, comme à ba65c98) : **elle tombe aussi**, « tic 212, veine (28, 10) au
  contact : tenue R 0.030498175979932374 ≤ pression N 0.0752545652083828 ».

Elle n'est donc pas commise : J2-01 d deviendrait un septième échec de `npm test`, hors de la dette nommée. Le seuil n'est
pas touché ; rien n'est recalé.

Mesures (sonde ci-dessous, la scène de J2-01 d sur 1 200 tics après le premier contact ; « jugées » = paires (cellule
de la veine au contact, pas) ; sous charge, sans effet sur ces valeurs, la logique étant déterministe) :

| Graine | Réglage | xV | jugées | R ≤ N | colonnes fautives | N ≤ 0 | perte estimée de la veine (S) | cellules de la veine mortes |
|---|---|---|---|---|---|---|---|---|
| 1 | point adopté | 28 | 56 | 3 (tics 212, 262, 272) | 28 seule | 21 | 0,091 | 0 |
| 1 | r0 = 0 | 28 | 46 | 8 | 28 seule | 38 | 0,343 | 0 |
| 2 | point adopté | 30 | 91 | 29 | 30, 31, 34, 35 | 24 | 2,283 | 1 |
| 2 | r0 = 0 | 30 | 116 | 82 | 30 à 47 | 38 | 3,214 | 2 |
| 3 | point adopté | 35 | 51 | 0 | — | 44 | 0 | 0 |
| 3 | r0 = 0 | 35 | 92 | 12 | 42 à 44 | 80 | 0,139 | 0 |

(« r0 = 0 » : REGLAGE_CONTACT.r0 posé à 0 avant la scène ; sur la graine 1, la sonde sous la mutation de contact.js rend
les mêmes 46 paires et 8 fautes.) Commandes : `nice -n 19 node <sonde>/tenue.mjs /home/user/plasmode-j2 <graine>` et
`nice -n 19 node <sonde>/perte.mjs /home/user/plasmode-j2 <graine> [r0]`.

Lecture :
1. Au point adopté, la cellule de tête de la veine (x = xV, au front, m 0,49 à 0,51 sur la graine 1) a une tenue
   r0·m·paroi·(0,5 + s) de 0,03 à 0,06, sous une pression de 0,06 à 0,13 : elle perd un peu de matière à trois pas, ne
   meurt pas, et J2-01 d (« aucune cellule perdue ») reste vrai. La veine ne tient donc pas « par R > N à chaque pas ».
2. Ce qui tient la veine, à ce point, est surtout sa propre force : N_j = Σ f_ij − F_j est négatif ou nul sur 21 des 56
   paires au point adopté, et sur 38 des 46 sous r0 = 0 (graine 1). C'est pourquoi la mutation R = 0 ne tue aucune cellule
   de la veine sur la graine 1 (défaut 21, puis 24).
3. La tenue compte quand même : la perte estimée de la veine est 3,8 fois plus grande sous r0 = 0 sur la graine 1 (0,343
   contre 0,091 S), 1,4 fois sur la graine 2, et passe de 0 à 0,139 S sur la graine 3.

Texte de l'assertion essayée (dans J2-01 d, à la place de la boucle `while (monde.tic < t0 + 1200)`) :

```js
  let auContact = 0, tenues = 0;
  const tenir = () => {
    for (let x = xV; x <= 54; x++) {
      const i = 10 * L + x; if (monde.proprio[i] !== 2 || monde.contactN[i] === 0) continue;
      const R = monde.contactTenue[i], Np = monde.contactPression[i];
      assert.ok(R > Np, `tic ${monde.tic}, veine (${x}, 10) au contact : tenue R ${R} ≤ pression N ${Np}`); tenues++;
    }
  };
  while (monde.tic < t0 + 1200) { avancer(monde); if (veineAuContact()) auContact++; if (monde.tic % 10 === 2) tenir(); }
  // puis, après « la veine imposée a été au contact » :
  assert.ok(tenues >= 1, `cellules de la veine au contact jugées sur leur tenue : ${tenues}`);
```

Sonde `tenue.mjs` (la scène et la fenêtre de J2-01 d ; `perte.mjs` est la même, qui somme en plus
kC·max(0 ; N − R)/paroi^e sur les paires jugées et compte les cellules de la veine mortes, avec r0 en troisième argument) :

```js
const racine = process.argv[2], graine = +(process.argv[3] || 1);
const { avancer } = await import(racine + '/src/logique/monde.js');
const { sceneContact } = await import(racine + '/src/logique/scenes.js');
const { monde, orgs } = sceneContact({ graine, veine: 400, tenirVeine: true, veineFront: true, morsure: [1, 0], attaque: 1, couloir: true });
const L = monde.L;
const touche = () => { const o = orgs[0]; for (let a = 0; a < o.n; a++) for (let d = 0; d < 8; d++) if (monde.proprio[o.liste[a] + monde.voisin[d]] === 2) return true; return false; };
while (!touche()) { avancer(monde); monde.evenements.length = 0; }
const t0 = monde.tic;
let xV = 999; for (let x = 1; x < L; x++) if (monde.proprio[10 * L + x] === 2) { xV = x; break; }
let jugees = 0, fautes = 0;
while (monde.tic < t0 + 1200) {
  avancer(monde); monde.evenements.length = 0;
  if (monde.tic % 10 !== 2) continue;
  for (let x = xV; x <= 54; x++) {
    const i = 10 * L + x; if (monde.proprio[i] !== 2 || monde.contactN[i] === 0) continue;
    jugees++; if (!(monde.contactTenue[i] > monde.contactPression[i])) fautes++;
  }
}
console.log(JSON.stringify({ graine, t0, xV, jugees, fautes }));
```

### npm test et npm run verifier

Commandes : copie extraite du commit (`git archive <sha> | tar -x`), puis, par tranche de fichiers
(`find tests -name "*.test.mjs" | sort`, une tranche = les fichiers de rang ≡ n modulo le nombre de tranches),
`nice -n 19 node --test --test-reporter=tap <fichiers>` ; les échecs sont les lignes `^not ok` des sorties, triées.

- **Avant** (6aa9ecb, 8 tranches, charge de 0,25 à 5,45, sous charge) : **1 179 essais, 1 173 réussis, 6 échecs**,
  0 sauté, 0 à faire. Durées : 168 et 188 s (tranches 0 et 1, jouées ensemble), puis 147, 73, 91, 64, **239** et 47 s.
- **Après** (c0522ea, le dernier commit de code ; le commit de ce rapport ne touche que lot-l.md ; 12 tranches, charge
  de 1,52 à 4,46, sous charge) : **1 180 essais, 1 174 réussis, 6 échecs**, 0 sauté, 0 à faire. Durées : 41, 54, 144,
  49, 107, 111, 138, 69, 48, 49, **206** et 50 s. L'essai de plus est celui de la décision 74 (d), vert.
- La liste des échecs est **identique nom pour nom** avant et après (`diff` vide) : ce sont les 6 de la dette nommée
  (décision 64 d) :
  - « émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) » ;
  - « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) » ;
  - « émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (boîte ronde sans joueur,
    600 s ; pointes du délié dégelées, delieGele = 0) » ;
  - « émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche dans chaque graine, et 0,03 au moins
    sous lui en moyenne (graines 1 à 5) », et la même « (graines 1 à 20) » ;
  - « trésor : à deux nutriments, le cœur prélève chacun pour lui-même ; à 600 s, le trésor atteint au moins la base de
    non-régression prise à 05807ab (graines 1 à 3) ».
- Verts après, sous leur nom : l'essai de la décision 74 (d), J2-01 f et décision 68 (c) (nouveaux noms), R2 « une
  partie neuve » et les autres essais R2.

`npm run verifier` (après) : « vérification : 166 fichiers, syntaxe correcte ».

### Écarts

1. **(c) non livré** : l'assertion de la décision échoue au point adopté (ci-dessus). Elle n'est pas commise, pour ne pas
   ajouter un échec à `npm test` ; rien n'est affaibli ni recalé.
2. **(g) étendu à tous les essais R2 du fichier** (seize messages : douze « après la 300e », quatre médianes), et non au
   seul « une partie neuve » : ils partagent la même partie mesurée, et le message ne change ni seuil ni montage.
3. **(d), choix de lecture** : « lit REGLAGE_CONTACT » est lu comme tous les champs qui entrent dans la perte de
   contact.js : r0, kC, mordant (sur F_i et sur F_j, comme cF = livre × mordant), le bit 2 de force (pas de division par
   k_i) et paroiPerte. Le bit 1 de force (la demande au livre, dans transport.js) n'a pas d'équivalent dans l'estimateur,
   qui estime déjà F par la demande γM·max(0 ; φ − φM) : il n'est pas lu. La diastole (R divisé par 2) n'était pas
   estimée et ne l'est toujours pas. r0 et kC de `DONNEES_RIVALES.estimateurs.contact` ne sont plus lus par l'estimateur
   (γ, γM et φM le sont) ; ils restent dans les données.
4. **Durée des tranches** : avant, en 8 tranches, la tranche 1 a pris 188 s (jouée en même temps que la 0) et la tranche 6, 239 s ; après, en 12 tranches, la tranche 10 a pris
   206 s. Les deux dépassent la borne de 3 minutes par commande (sous une charge de 2 à 5, d'autres agents travaillant
   sur la machine) ; une prochaine passe prendra 16 tranches.

### Au directeur

1. **J2-01 d, décision 74 (c)** : au point adopté, la tête de la veine a R < N à 3 pas sur 56 (graine 1) sans perdre de
   cellule ; la veine tient d'abord par sa propre force (N ≤ 0). L'assertion « R_j > N_j à chaque pas » prend R = 0, mais
   elle tombe aussi sans mutation. Proposition, au choix du directeur :
   (A) **assertion différentielle** dans J2-01 d, sans seuil neuf : la même scène rejouée avec REGLAGE_CONTACT.r0 = 0, la
   perte de la veine au contact (Σ kC·max(0 ; N − R)/paroi^e sur ses cellules au contact) est strictement plus petite au
   point adopté que sous r0 = 0 (graine 1 : 0,091 contre 0,343 S). Sous la mutation R = 0 de contact.js, les deux parties
   sont égales et l'assertion tombe ;
   (B) garder la lettre « R_j > N_j » mais seulement là où la morsure pousse et hors de la cellule de tête (x > xV, N > 0) :
   **elle ne prend plus R = 0** sur la graine 1 (les 8 fautes sous r0 = 0 sont toutes en x = 28), donc à écarter ;
   (C) accepter que J2-01 d ne prouve pas la tenue par R, et l'écrire au § 3.10.1 de modele.md.
   Je propose (A).
2. **Comportement des rivales** : sous l'estimateur corrigé, la Morsure d'une rivale vaut, au point adopté, bien plus
   qu'avant contre une cellule de m élevé (exemple de l'essai : 18,2 au lieu de 0) ; les décisions d'Azur sur Premier
   contact peuvent changer. Les essais de R restent verts ; les vérifications de la tâche 7 (J2-32) et les batteries le
   mesureront.
3. **docs/v2/trame.md, champ 21**, écrit encore « min(254 ; ceil(m/(6·kC·(N − R)))) » sans paroi^e (et lot-0a.md, ligne
   de J2-01 f, de même). Proposition : que le propriétaire de trame.md écrive la formule de la décision 71 ; ce n'est pas
   fait ici (hors de la tâche).
4. **r0 et kC des données des rivales**, que plus rien ne lit dans l'estimateur : proposition, les garder (ce sont les
   constantes du cahier, et l'essai « J2-01 : les constantes du contact sont celles du cahier » garde leur jumeau CONTACT).

## Tâche 1 (09/12) : données et chargeur (§ 7.7, tâche 1)

Point de départ : j2 à 0fa6600 (fin de la tâche 0). Portée : la tâche 1 du § 7.7 seule ; les JSON du § 4, notions.json,
le chargeur (sansTache, brèche, décisions 61, 42 a et 47) ; critère porté : J2-50.

### Ce qui est fait

| Point | État | Commit |
|---|---|---|
| Essais d'abord (tests/donnees-lieux.test.mjs, 18 essais) | vus en échec, commis avant le code | 1fb3eb8 |
| detour.json, contact.json, lampe.json, ajouts à eveil.json, notions.json | **fait** | 5ce94b8 |
| Chargeur : murs (boîte, rectangles, anneaux hors des brèches), sansTache, rivales, plafondActeI (42 a), état du lieu (47, 61), observateur (61) | **fait** | 5ce94b8 |
| Décision 61 : Traiter par une rivale suit les actes du lieu | **fait** | 5ce94b8 |
| Décision 61 : 4 lignes de merci | **déjà vrai** (MERCIS_MAX = ME_LIGNES = 4), gardé par un essai | 5ce94b8 |
| Décision 61 : colonnes 0 à 5 du champ 29 écrites par trame.js | **fait** | 5ce94b8 |
| Décision 61 : pouls de J2-25 | **confirmé existant** : `poulsTire(graine) = 5 + (hash32(graine, 25) % 45)` dans tools/apercus.mjs ; rien n'est changé | aucun |

### Fichiers et API

- `src/logique/lieux/detour.json`, `contact.json`, `lampe.json` (neufs) : le JSON du cahier (§ 4.3, § 4.4, § 4.5), plus
  `"plafondActeI": 15`. La lampe : F6 en (10, 43), 108 S par cellule, 1 404 S, sansTache ; F1, F2, F4, F5 aux valeurs de
  la révision 3.
- `src/logique/lieux/eveil.json` : ajouts `rang 0, plafondActeI 15, aides [], lentilles ["flux"], marquesOffertes [],
  pioche false` (ni `actes` ni `longueurCible10` : les valeurs par défaut de l'état sont celles d'Éveil).
- `src/logique/lieux/notions.json` (neuf) : `{ lieux: [{ nom, neuves, aides, necessite: {notion: phrase}, criteres:
  {notion: [critères]}, regles: {notion: champ du lieu} }] }`. Neuves : eveil appel ; detour cran, poussee (aide rendre) ;
  contact coupe, morsure, traiter ; lampe curiosite (aide garde).
- `src/logique/lieux/charger.js` : `export function verifierNotions(table)` (refuse plus de 3 neuves par lieu, une phrase,
  un critère ou une règle manquants, une règle qui ne nomme pas un champ du lieu, une notion qui se referme ou déjà
  ouverte) ; `verifierLieu` valide en plus aides, actes, rectangles, anneaux, brèches, rang, marquesOffertes,
  longueurCible10, pioche, rivales, sansTache ; `chargerLieu` ouvre notions ∪ aides, rastérise les murs avant les
  gisements, pose `etatJ2.sansTache[numero + 1] = 1`, passe `{ plafondActeI }` à creerCorps, pose les rivales (goutte,
  cœur, 2 jetons, génome sauvage, révélation), copie rang, actes, brèche, pioche, marquesOffertes et longueurCible10 dans
  `monde.etatJ2.lieu`, appelle `configurerObservateur(monde, d.observateur ?? null, { vigilanceDepart, refLieu })`.
- `src/logique/corps.js` : `etatJ2.lieu` par défaut `{ rang 0, actes ['devorer', 'epargner'], breche null, pioche false,
  marquesOffertes [], longueurCible10 35 }`.
- `src/logique/traiter.js` : `export function acteOuvert(monde, acte)` (une liste vide ouvre les deux actes, comme avant).
- `src/logique/rivales/rivale.js` : le sort annoncé suit les actes ouverts ; l'Épargner d'une rivale à l'échéance est
  refusé (« notion fermée ») si l'acte est fermé.
- `src/logique/trame.js` : champ 29, colonnes 0 à 5 = `S[E_TB + M.{cout, longueur, detour, fragilite, dependanceCoeur,
  maillage}]`, −1 avant la première passe ; docs/v2/trame.md le dit.
- `src/logique/lieux/regle.js` : l'objectif déclaré ne porte plus de clé `n` de valeur undefined (voir Écarts, 1).

Aucun état neuf hors de `etatJ2.lieu` (déclaré, à sa valeur de chargement pour Éveil) ; aucune allocation par tic
ajoutée (les colonnes sont écrites dans le Float32Array de la trame).

### Essais vus en échec

À 1fb3eb8 (essais seuls) : le fichier tombe à l'import (« does not provide an export named 'verifierNotions' »). Avec un
`verifierNotions` vide ajouté dans une copie jetable : **16 échecs sur 18** ; restent verts l'essai 13 (neutralité de
l'empreinte d'Éveil, un garde) et l'essai 16 (4 lignes de merci, déjà vrai). Commande : `nice -n 19 node --test
tests/donnees-lieux.test.mjs`.

Après (5ce94b8) : **18 sur 18**, 10 s sous charge (charge 4,64).

Mutations (copie jetable de 5ce94b8, une à la fois, même commande) : toutes prises.

| Mutation | Essai qui tombe |
|---|---|
| trame.js sans trois des six colonnes | 18 (colonnes 0 à 5) |
| rivale.js d'avant | 17 (Traiter d'une rivale) |
| regle.js d'avant (clé n undefined) | 15 (instantané par JSON) |
| charger.js sans sansTache | 11 (La lampe) |
| charger.js sans plafondActeI | 10 (plafond de l'acte I) |
| charger.js sans copie des actes | 12 (état du lieu copié) |

### Critères

| Critère | Valeur | Intervalle | Charge | Commande |
|---|---|---|---|---|
| J2-50 : au plus 3 notions neuves par lieu, phrase, critère, règle existante | 1, 2, 3, 1 neuves ; refus d'une 4e, d'une phrase manquante, d'une notion qui se referme | ≤ 3 | — | essais 1 à 4 |
| J2-50 : notions ouvertes cumulées | eveil 1, detour 3 (+ rendre), contact 6 (+ rendre), lampe 7 (+ rendre, garde) | égal à la table | — | essai 3 |
| Matière, 300 tics par lieu | écart ≤ 1e-12 | 1e-12 | — | essai 15 |
| Déterminisme et reprise (instantané par JSON, copierEtat) | empreintes égales | égalité | — | essai 15 |
| Empreinte d'Éveil | inchangée (journal j1-01-g1 rejoue) | égalité | — | essai 13 |
| Colonnes 0 à 5 du champ 29 | égales au tableau de bord, 5 mesures définies à 1 200 tics (journal j1-01-g1) | ≥ 3 définies | — | essai 18 |

### npm test et npm run verifier

Même méthode que la tâche 0, en 16 tranches (`nice -n 19 node --test --test-reporter=tap`).

- **Avant** (0fa6600, sous charge, de 0,33 à 4,40) : **1 180 essais, 1 174 réussis, 6 échecs**, 0 sauté. Durées de 9 à
  170 s, toutes sous 3 minutes.
- **Après** (5ce94b8, sous charge, de 1,35 à 3,60) : **1 198 essais, 1 192 réussis, 6 échecs**, 0 sauté. Durées de 11 à
  161 s. Les 18 essais de plus sont ceux de tests/donnees-lieux.test.mjs.
- Liste des échecs **identique** (`diff` vide) : les 6 de la dette (coupe de tronc contournée, coupe d'une vraie boucle,
  exploration clairsemée, famine graines 1 à 5, famine graines 1 à 20, trésor à deux nutriments).

`npm run verifier` (après) : « vérification : 166 fichiers, syntaxe correcte ».

### Écarts

1. **regle.js touché** (hors de la liste de la tâche) : `installerLieu` copiait `n: o.n`, undefined pour les objectifs
   relie, rivale et tenir ; JSON retire cette clé, et l'empreinte d'un instantané restauré changeait (detour :
   2937296055 au lieu de 1177675666). La clé n'est plus écrite sans valeur ; la comparaison `progres >= n` reste fausse
   comme avant. L'empreinte d'Éveil ne bouge pas (les clés sont triées).
2. **Montage de l'essai 18 changé après son commit** : sans commande, Éveil ne définit qu'une mesure à 1 200 tics ; il
   rejoue le journal j1-01-g1. Le seuil (3 mesures) n'a pas changé.
3. Les objectifs relie, rivale et tenir ne sont que chargés : leur évaluation est la tâche 2.

### Au directeur

1. **Aides** : ouvertes comme notions (monde.notions = notions ∪ aides). Proposition : garder.
2. **Notions d'une rivale** : seulement validées comme sous-ensemble des notions du lieu, sans état par organisme.
   Proposition : garder jusqu'à ce qu'une rivale ait besoin d'une notion que le joueur n'a pas.
3. **Rivales** : curiositeDepart s'applique aussi à elles ; jetons forcés à 2 ; génome sauvage seul (un autre est
   refusé). Proposition : garder, le cahier ne donnant rien d'autre.
4. **Sort d'une rivale sous un acte fermé** : l'autre acte s'il est ouvert, aucun sort si les deux sont fermés.
   Proposition : garder.
5. **« Liste vide = les deux actes »** gardée (traiter.js) ; detour.json porte `actes: []`, donc les deux actes y sont
   ouverts, alors que traiter n'y est pas ouvert. Proposition : sans effet tant que traiter est fermé ; sinon, lire []
   comme « aucun acte » à la tâche où Traiter entre au Détour.
6. **Format de notions.json** (criteres et regles à côté de necessite). Proposition : garder.
7. **−1 pour une mesure indéfinie** au champ 29 : lentilles.js (Number.isFinite) afficherait −1 pour la Fragilité.
   Proposition : que le lot I lise −1 comme « indéfini ».
8. **F4 et F5 à 7 S par cellule** : ne se règlent pas par pas entiers de 10 %. Proposition : le traiter à la tâche 7.

## Tâche 2 (09/12) : objectifs et goal() (§ 7.7, tâche 2)

Point de départ : j2 à b01780f (fin de la tâche 1). Portée : la tâche 2 du § 7.7 seule ; la règle des objectifs du
§ 3.10.9, goal() et estimerAvancement de chaque type ; critère porté : la victoire de J2-10 (d).

### Ce qui est fait

| Point | État | Commit |
|---|---|---|
| Essais d'abord (tests/objectifs.test.mjs, 21 essais) | vus en échec (21 sur 21 sous le stub), commis avant le code | 402248a |
| goal(monde, o, objectif) de chaque type : flocons, relie, rivale, tenir, ouvrage, duel | **fait** | fd8c847 |
| Règle des objectifs dans l'étape : fenêtres du Détour et défaite cause 4 (objectifManque), pic de c_A à chaque tic, victoire de Premier contact par extinction ou par la merci, tenir à La lampe, ronde de l'ouvrage | **fait** | fd8c847 |
| estimerAvancement(lieu, etat, commande, H) de chaque type | **fait** (Choix d'estimation : voir Au directeur, 5) | fd8c847 |
| État neuf déclaré (etatObjectif.pic, d0, serie), seulement pour les types du J2 ; brecheE et brecheC remis à 0 par installerLieu | **fait** | fd8c847 |
| Étape des objectifs sans allocation hors événements (contact, lampe, detour, tics 400 à 1 200) | **fait** : évaluation en entiers, chauffe au premier lieu chargé | fd8c847 |
| Deux échecs nés de fd8c847, vus à la première passe « après » (souches de frontiere.test.mjs ; J2-43 b, désoptimisation de chercherPremierTronc) | **corrigés** | 7762665 |
| Cible 1 000 du champ 14 pour les types 2 à 5 (§ 3.5) | **non fait** (trame.js, hors de la tâche) : voir Au directeur, 7 | aucun |

### Fichiers et API

- `src/logique/lieux/objectifs.js` (le stub neutre de la tâche 1, réécrit) :
  - `goal(monde, o = 1, objectif)` → `{ id, avancement, progres, cible }` (objet neuf ; hors du tic). id : OBJECTIFS de
    trame-format.js (1 à 5), 6 pour le duel ; flocons : progrès et cible du J1 (tenus, n) ; autres : progrès =
    floor(1 000 × avancement) en entiers, cible 1 000.
  - `estimerAvancement(lieu, etat, commande, H)` → avancement estimé à H pouls (0 à 1), pour l'expert.
  - `milliemes(p, q)` → ⌊1 000·p/q⌋ en entiers (dichotomie, aucun nombre à virgule).
  - `declarerObjectif(o)`, `preparerObjectif(monde, L)` (installerLieu), `suivreObjectif(monde, L)` (pic de c_A, à
    chaque tic), `evaluerObjectif(monde, L, org)` → 0, 1 (victoire) ou 2 (défaite « objectif manqué »), progrès rangé
    en millièmes dans etatObjectif.progres ; `EVALUATIONS_RONDE = 180`.
- `src/logique/lieux/regle.js` : l'objectif déclaré d'un type du J2 passe par declarerObjectif ; installerLieu appelle
  preparerObjectif ; l'étape appelle suivreObjectif après les défaites ; l'évaluation, après le compte des flocons
  tenus, appelle evaluerObjectif (1 : victoire, 2 : défaite `objectifManque`) ; la victoire est sortie dans
  `gagner(monde, L, id, progres)`. `estimerAvancement(null, null, null, H)` rend 0 (valeur neutre des souches). Pour l'allocation : `debits` relève aussi les gisements non vides
  (`monde.travail.lieuPlein`, entiers) et l'évaluation les lit au lieu de `G[g].reste` ; le tableau `tenu` est créé
  d'entiers (il était de décimaux) et copié dans `monde.travail.lieuTenu`, que lit evaluerObjectif.
- `src/logique/lieux/chauffe-objectifs.js` (neuf) : `chaufferObjectifs()` (une fois par processus), `chauffeObjectifs()`
  → `{ faite, scenes, tics, victoires, defaites }` (11 scènes, 6 600 tics, 61 victoires, 24 défaites), `CHAUFFE_TICS =
  600`. Dix petits lieux (un par type et par gisement, tenu ou non) chargés par chargerLieu et un monde fait à la main,
  joués ensemble tic par tic par l'étape seule, issues remises à « en cours », premier tronc tenu pour vu
  (chercherPremierTronc ne tourne pas) ; leurs mondes sont jetés.
- `src/logique/lieux/charger.js` : `chargerLieu` appelle `chaufferObjectifs()` en premier.

État neuf : `etatObjectif.pic` (rivale), `d0` (tenir), `serie` (ouvrage) ; Éveil garde `['progres', 'depuis',
'compte']` (essai 1). Travail neuf (hors état) : `monde.travail.objectifs`, `lieuTenu`, `lieuPlein`.

### Essais vus en échec

À 402248a (essais seuls, code de b01780f) : **21 échecs sur 21**, tous par assertion (aucune erreur d'import), dont
les trois essais d'allocation (115, 125 et 75 tics sur 800 qui allouent, sur contact, lampe et detour). Commande :
`timeout 170 nice -n 19 node --test tests/objectifs.test.mjs`.

Après (fd8c847, puis 7762665) : **21 sur 21** (même commande).

L'allocation, pas à pas (sonde des essais 19 à 21 lancée seule ; sous charge, de 1 à 7) :
1. code neuf, sans chauffe : 113 tics sur 800 allouent sur contact (288 octets à chaque tic jusqu'au tic 497, debits
   interprété ; puis 112 à chaque évaluation, la lecture des décimaux G[g].reste et tenu[g]) ;
2. le tableau tenu, de décimaux, se lisait en boîte, et un progrès calculé dessus (250 × 0,0) rendait décimaux les champs
   d'etatObjectif (vu par `%DebugPrint` : `#progres: <HeapNumber 0.0>`) : copie entière lieuTenu ;
3. une chauffe sur des mondes faits à la main désoptimisait au premier tic d'un vrai lieu (« wrong map ») : chauffe par
   chargerLieu ; lancée à la création de la partie depuis la chauffe de l'évolution, puis désoptimisée par les mondes
   de la chauffe du corps : un monde fait à la main ajouté aux dix lieux ;
4. sous charge 6,57, 1 lancement sur 30 allouait encore à 15 évaluations (evaluer pas encore recompilé) : l'évaluation
   ne lit plus de décimal (lieuPlein, tenu d'entiers) ; avec `--no-opt`, l'évaluation n'ajoute plus rien à debits ;
5. 42 lancements sur 42 à 0 octet, sous charge 6,9 (6 sondes à la fois, 7 fois) ; après 7762665, 30 sur 30 sous
   charge 6,8 (6 à la fois, 5 fois).

La sonde : la fonction `SONDE` des essais 19 à 21 copiée dans un fichier, lancée par `node --allow-natives-syntax
--expose-internals --no-warnings --input-type=module -e "$(cat sonde)" <lieu>` sous `nice -n 19`.

### Critères

| Critère | Valeur | Intervalle | Charge | Commande |
|---|---|---|---|---|
| J2-10 (d) : Épargner au tic ≡ 52, chevauchement (H_A de +3 à +2 à la fin du pouls) | victoire au tic 60, cause objectif ; matière à 1e-12 | victoire à l'évaluation du tic ≡ 0 suivant | — | essai 13 |
| relie : victoire | tic 5 510, pas avant (en cours à 5 500) | 5 510 | — | essai 7 |
| relie : défaite cause 4 | tic 3 600 au premier manque ; aucun manque hors fenêtre ; 3 650 dans un second montage | premier manque d'une fenêtre | — | essai 8 |
| rivale : formule terme par terme | 1 − 30/35 ; E et C 0,2 ; m = 3 : 0,5 ; m borné à 6 ; H = +2 : 2/3 ; épargnée : 1 | à 1e-12 | — | essai 2 |
| rivale : drapeaux de la brèche | +0,1 à la première entaille, +0,1 au second coup | à 1e-12 | — | essai 4 |
| rivale : c_A0 = pic, E et C remis à 0 à l'entrée et par [Rejouer] | 35 au chargement, 40 après 5 naissances | égalité | — | essais 3 et 5 |
| rivale : victoire par extinction, par Dévorer, par la merci | à l'évaluation suivante (tic 30 pour la merci, Humeur retombée sous +3) | égalité | — | essais 11 et 12 |
| tenir : 1 − d/d0 | d0 = 210 (42 pas, chanfrein, mur contourné) ; 0,5 à 21 cellules ; victoire au tic de l'évaluation tenue | à 1e-12 | — | essais 6 et 9 |
| ouvrage : ronde | victoire au tic 1 790 ; une évaluation manquée au tic 900 : victoire au tic 3 590 | égalité | — | essai 10 |
| goal() de chaque type, estimerAvancement de chaque type | valeurs des essais | à 1e-12 | — | essais 1, 6, 14 à 17 |
| État neuf déclaré | instantané, restaurer et empreinte portent pic, d0, serie ; deux parties de contact et une reprise : même empreinte | égalité | — | essai 18 |
| Zéro allocation par tic hors événements | contact, lampe, detour : 0 tic sur 800 (799 pour lampe : un tic à événement), 80 évaluations | 0 | sous charge 6,8 (30 lancements sur 30) | essais 19 à 21, et la sonde seule |
| Coût de la chauffe, une fois par processus | 135, 148 et 171 ms (3 lancements ; règles déjà installées) | — | sous charge 5,1 à 5,4 | `nice -n 19 node` : installerRegles d'un monde 40 × 40, puis chaufferObjectifs chronométrée |

### npm test et npm run verifier

Même méthode que les tâches 0 et 1 (copie extraite pour l'avant ; `nice -n 19 node --test --test-reporter=tap` par
tranche ; les échecs sont les lignes `^not ok` des sorties, triées).

- **Avant** (b01780f, copie extraite, 16 tranches jouées deux à deux, charge de 0,15 à 5,98, sous charge) : **1 198
  essais, 1 192 réussis, 6 échecs**, 0 sauté, 0 à faire. Durées de 20 à **182 s** : une tranche (la 6) a dépassé les
  3 minutes demandées ; d'où 24 tranches pour l'après.
- **Première passe après** (fd8c847, 24 tranches) : 1 219 essais, **8 échecs** : les 6 de la dette et deux nouveaux,
  « souches (J2, § 3.11) : chaque souche rend sa valeur neutre, et les points d'appel ont la leur »
  (`estimerAvancement(null, null, null, 10)` lisait `null.etat`) et « J2-43 b : aucune désoptimisation après le
  1 000e tic sur les scènes contact et duelMiroir (6 000 tics) » (« chercherPremierTronc vers le tic 1000 (Insufficient
  type feedback for generic named access) », compilé pendant la chauffe sans événement). Corrigés à 7762665 ; les deux
  essais, joués seuls, passent.
- **Après** (7762665, le dernier commit de code ; le commit de ce rapport ne touche que lot-l.md ; 24 tranches jouées
  deux à deux, charge de 1,52 à 6,89, sous charge) : **1 219 essais, 1 213 réussis, 6 échecs**, 0 sauté, 0 à faire.
  Durées de 12 à 164 s, toutes sous 3 minutes. Les 21 essais de plus sont ceux de tests/objectifs.test.mjs.
- Liste des échecs **identique nom pour nom** (`diff` des noms sans numéro, vide) : les 6 de la dette (coupe de tronc
  contournée, coupe d'une vraie boucle, exploration clairsemée, famine graines 1 à 5, famine graines 1 à 20, trésor à
  deux nutriments).

`npm run verifier` (après) : « vérification : 167 fichiers, syntaxe correcte ».

### Écarts

1. **regle.js et charger.js touchés** (hors de la liste de la tâche) : dans l'évaluation du J1, la lecture de
   `G[g].reste` passe par `lieuPlein` (relevé par debits au même tic, même valeur `reste > 0`) et `tenu` est un tableau
   d'entiers ; charger.js appelle la chauffe. L'empreinte d'Éveil ne bouge pas : les journaux du J1 rejouent (npm test).
2. **Fichier neuf** chauffe-objectifs.js, non prévu par la tâche : sans lui, les essais 19 à 21 échouent (debits n'est
   compilé que vers le tic 480 d'une partie).
3. **Champ 14** : la cible reste `objectif.n` (0 pour relie, rivale et tenir ; 9 pour l'ouvrage de la place de
   référence), au lieu de 1 000 (§ 3.5) ; le progrès, lui, est bien en millièmes.
4. **Fin 6 000 de l'ouvrage** (§ 3.10.9) : non posée ; la scène de référence de partie.js n'a pas de fin.

### Au directeur

1. **Ouvrage, rondes alignées** sur celles de l'observateur (tics 1 800·r à 1 800·r + 1 790) ; une ronde commencée
   en cours de route ne compte pas. Proposition : garder.
2. **Avancement 1 sans victoire** : goal() peut rendre 1 sans issue gagnée (rivale à H_A ≥ +3 non épargnée, tenir à
   d = 0 avant l'évaluation, ouvrage tenu avant la fin de la ronde) ; le score d'un lieu perdu (§ 2.1) serait alors 1.
   Proposition : l'arène borne le score d'un lieu non gagné à 0,999.
3. **Fin 6 000 de l'ouvrage** : à poser dans partie.js (scène reference, objectif ouvrage), qui n'est pas au lot L.
   Proposition : le lot qui tient partie.js la pose, avec un essai.
4. **Duel** : id 6, hors de OBJECTIFS et de la trame (la scène duelMiroir n'a pas de règle de lieu). Proposition :
   garder.
5. **Choix des estimations** : un Appel ou une Poussée rapproche le front de v = 3 cellules par pouls (2v sous la
   Poussée), sans dépasser la cible ; le prélèvement annoncé du scalpel compte sur sa zone ; la lampe annoncée réduit de
   moitié l'avance des pouls qui suivent son effet ; la chute d'un pont entaillé au coup suivant lève C. Proposition :
   garder, et les régler au banc de l'expert (tâche de l'expert).
6. **floconTenu publié dans les lieux du J2** (le compte des flocons tourne pour tous les types). Proposition : garder
   (la trame et l'écran en vivent).
7. **Cible du champ 14** : `ob[2] = objectif.n` dans trame.js. Proposition : le lot qui tient la trame du J2 écrit 1 000
   pour les types 2 à 5, avec tests/trame-j2.test.mjs.
8. **Chauffe au premier lieu chargé** : ~150 ms (de 135 à 171, sous charge 5,1 à 5,4) de plus au premier chargerLieu d'un processus. Proposition :
   garder ; ou l'appeler de creerPartie, à côté de chaufferCorps (partie.js n'est pas au lot L).
9. **Fenêtre de l'essai d'allocation** : tics 400 à 1 200, plus tôt que la chauffe de 2 000 tics de J2-43 b
   (tools/alloc.mjs). Proposition : garder cette fenêtre (elle tient, et elle couvre le début des lieux).

## Tâche 3 (09/12) : campagne et état porté (§ 7.7, tâche 3)

Point de départ : j2 à 9d79e29 (fin de la tâche 2). Portée : la tâche 3 du § 7.7 seule ; src/jeu/campagne.js et l'état
porté ; critères portés : J2-37 (sans la page), J2-14 (f), J2-46 (état de campagne).

### Ce qui est fait

| Point | État | Commit |
|---|---|---|
| Essais d'abord (tests/campagne.test.mjs, 7 essais) | vus en échec (7 sur 7 sous la souche), commis avant le code | 4e3a225 |
| Montage de deux essais corrigé avant le code (voir Écarts, 1) | assertions et seuils inchangés | 47ab6d2 |
| creerCampagne, partieDuLieu, finirLieu, rejouer (§ 3.3) | **fait** | 786e42b |
| État porté : marques du lieu remises à 0, sort et Humeur d'Azur reportés d'un lieu sans Azur, état porté gelé | **fait** | 786e42b |
| Bloc de campagne du § 3.8 (ecrireBlocCampagne, lireBlocCampagne) | **fait** (le conteneur PLSM 2 qui le porte reste au lot C2) | 786e42b |

### Fichiers et API

- `src/jeu/campagne.js` (la souche de 0a, réécrite) :
  - `LIEUX_ACTE_I` (inchangé) ; `TAILLE_BLOC_CAMPAGNE = 58`.
  - `creerCampagne({ graine = 1, lieux = null })` → `{ rang: 0, graine, porte: null, essais: 0 }` ; graine entière de 1
    à 2^32 − 1 (RangeError sinon) ; `lieux` (les JSON du § 4 par nom) est gardé dans une propriété non énumérable, hors
    de l'état (il ne se sauve pas).
  - `graineDuLieu(graine, rang)` → `hash32(graine, rang)` de evolution/genome.js, 1 si le hachage rend 0.
  - `partieDuLieu(campagne)` → `creerPartie(lieux[LIEUX_ACTE_I[rang]], { graine: graineDuLieu(graine, rang), porte })` ;
    null au rang 4 (acte fini) ; TypeError si les données du lieu manquent ou ne sont pas celles du rang.
  - `finirLieu(campagne, partie)` : victoire (`etatPartie(partie).etat === 'gagne'`) : porte = porteePartie(partie), les
    7 marques du lieu mises à 0, `azur` repris de l'état porté d'avant si le monde n'a aucun organisme de la souche 2,
    gelé (Object.freeze, tableaux compris), puis rang + 1 ; défaite : essais + 1, rang et porte inchangés ; partie en
    cours : RangeError. Rend la campagne.
  - `rejouer(campagne)` → partieDuLieu(campagne) (même graine, même état porté : même empreinte au tic 0).
  - `ecrireBlocCampagne(campagne, vue, decalage = 0)` → décalage de fin ; `vue` est une DataView ; disposition du
    § 3.8, petit-boutiste : rang Uint8 (0), graine Uint32 (1), essais Uint16 (5, borné à 65 535), génome Uint8 × 8 (7),
    expressionEnAttente Int8 × 2 (15, −1 sans), marques Uint8 × 14 (17), profil Uint16 × 12 (31), sort Uint8 (55 :
    0 aucun, 1 dévorée, 2 épargnée), humeur Int8 (56), devoresAPorter Uint8 (57). Aucune allocation (des setX sur la vue).
  - `lireBlocCampagne(vue, decalage = 0, { lieux = null })` → la campagne (porte null au rang 0, gelée sinon) ;
    RangeError pour un rang au-delà de 4, un sort au-delà de 2, une graine 0 ou une vue trop courte.
- `tests/campagne.test.mjs` (neuf, 7 essais).

Aucun fichier de la logique n'est touché : partie.js (appliquerPorte, porteePartie, de 0a) est employé tel quel. Aucun
état neuf du monde ; aucune allocation par tic (rien n'est ajouté au tic) ; l'état de campagne est le bloc, gardé par
l'essai J2-46 (aller-retour, octet par octet) et par l'essai J2-14 (f) (la campagne relue joue La lampe).

### Essais vus en échec

À 4e3a225 (essais seuls, souche de 0a) : le fichier tombe à l'import (exports graineDuLieu, ecrireBlocCampagne,
lireBlocCampagne, TAILLE_BLOC_CAMPAGNE absents). Avec ces exports ajoutés à vide dans la souche (copie de travail,
remise par `git checkout`) : **7 échecs sur 7** (`partieDuLieu` rend null : « Cannot read properties of null » ;
J2-46 et l'ordre par assertion). Commande : `timeout 170 nice -n 19 node --test tests/campagne.test.mjs`.

Après (786e42b) : **7 sur 7** (même commande).

Mutations (une à la fois dans src/jeu/campagne.js, remis ensuite ; même commande) : toutes prises.

| Mutation | Essai qui tombe |
|---|---|
| marques du lieu portées telles quelles | 2 (état porté) |
| Azur non reportée d'un lieu sans elle | 2 (état porté) |
| devoresAPorter non écrit au bloc | 6 (J2-14 f) et 7 (J2-46) |
| une défaite qui avance aussi | 4 (défaite, [Rejouer]) |
| graine de campagne au lieu de hash32(graine, rang) | 1 (ordre et graines) |
| [Rejouer] qui rend la partie après un tic | 4 (défaite, [Rejouer]) |

### Critères

| Critère | Valeur | Intervalle | Charge | Commande |
|---|---|---|---|---|
| J2-37 : ordre des lieux | eveil, detour, contact, lampe ; égal à CAMPAGNE de textes/campagne.js ; quatre victoires mènent au rang 4, puis plus de lieu | égalité | — | essai 1 |
| J2-37 : graine d'un lieu | hash32(graine, rang) (graine 5, rangs 0 à 3) | égalité | — | essai 1 |
| J2-37 : état porté | génome, expressionEnAttente, marques de la campagne, profil, devoresAPorter appliqués avant le tic 0 et rendus au lieu suivant ; Humeur d'Azur appliquée à Premier contact (4) et ce que le lieu en fait passe (−2) ; sort et Humeur passent Le détour et La lampe, sans Azur | égalité | — | essai 2 |
| J2-37 : état d'entrée | 4 lieux, avec et sans état porté : 40 cellules, trésor 0, 2 jetons libres, E et C à 0, tic 0 | égalité | — | essai 3 |
| J2-37 : défaite, [Rejouer] | défaite : rang 2 gardé, essais 1 puis 2, état porté identique ; [Rejouer] : empreinte du tic 0 de la première entrée, deux fois ; partie en cours refusée | égalité | — | essai 4 |
| Matière avec un état porté (génome non sauvage, Le détour, 300 tics) | écart ≤ 1e-12 | 1e-12 | — | essai 5 |
| J2-14 (f) | dévorée (sauvegarde relue entre les lieux) : devoresAPorter 1 jusqu'au tic 1 799, puis 0 ; points 8, niveau 1, lampe annoncée au tic 1 799 à la Curiosité 0 ; épargnée : points 4, niveau 0 ; écart **4** | égalité à 4 ; ≥ 6 et annonce | — | essai 6 ; sonde ci-dessous |
| J2-46 (état de campagne) | bloc de 58 octets à la disposition du § 3.8, rien écrit hors du bloc, relu à l'identique (rang 3, graine 0xA1B2C3D4, essais 513, humeur −5, sorts 0, 1 et 2, sans expression) ; la campagne relue rend la même partie ; blocs faux refusés | égalité | — | essai 7 |

Sonde de J2-14 (f) (les gestes de l'essai, valeurs imprimées) : `nice -n 19 node sonde-14f.mjs /home/user/plasmode-j2` →
dévorée : victoire de Premier contact au tic 30 (cause objectif), porte.devoresAPorter 1, sort « devoree » ; La lampe :
points 8, niveau 1, devoresAPorter 0, annonce [1 799, genre 2] ; épargnée : victoire au tic 30, sort « epargnee » ; La
lampe : points 4, niveau 0, aucune annonce.

Coût de tests/campagne.test.mjs : 7,1 s (sous charge 2,5 ; `nice -n 19 node --test tests/campagne.test.mjs`), pour
5 + 4 + 8 s au cahier (J2-37, J2-14, J2-46).

### npm test et npm run verifier

Même méthode que les tâches 0 à 2 (copie extraite du commit par `git archive <sha> | tar -x` ; `nice -n 19 node --test
--test-reporter=tap` par tranche, les fichiers de rang ≡ n modulo le nombre de tranches, deux tranches à la fois ; les
échecs sont les lignes `^not ok` des sorties, sans numéro, triées).

- **Avant** (9d79e29, 24 tranches, charge de 0,35 à 4,17, sous charge) : **1 219 essais, 1 213 réussis, 6 échecs**,
  0 sauté, 0 à faire. Durées de 11 à 170 s, toutes sous 3 minutes.
- **Après** (786e42b, le dernier commit de code ; le commit de ce rapport ne touche que lot-l.md ; 32 tranches, charge
  de 1,45 à 4,56, sous charge) : **1 226 essais, 1 220 réussis, 6 échecs**, 0 sauté, 0 à faire. Durées de 1 à 154 s.
  Les 7 essais de plus sont ceux de tests/campagne.test.mjs, verts.
- Liste des échecs **identique nom pour nom** (`diff` vide) : les 6 de la dette nommée (coupe de tronc contournée, coupe
  d'une vraie boucle, exploration clairsemée, famine graines 1 à 5, famine graines 1 à 20, trésor à deux nutriments).

`npm run verifier` (après) : « vérification : 167 fichiers, syntaxe correcte ».

### Écarts

1. **Montage de deux essais changé après leur commit, avant le code** (47ab6d2) : l'essai 4 entrait à Premier contact
   avec le sort « épargnée » porté, ce qui y donne la victoire au tic 0 (appliquerPorte pose epargnee, et goal() la lit) ;
   il entre désormais avec le sort null (Azur non traitée, ce que la campagne donne toujours à cet endroit). L'essai 6
   fabriquait la merci sans contact : porteePartie ne rend « devoree » que pour une Azur touchée (etatJ2.touchees) ; le
   contact fabriqué pose ce bit des deux côtés. Aucune assertion ni seuil changé.
2. **creerCampagne prend `lieux`** (le § 3.3 écrit `creerCampagne({ graine })`) : partieDuLieu a besoin des données des
   lieux, et le module ne lit ni fichier ni réseau ; elles sont gardées hors de l'état (propriété non énumérable).
3. **Exports en plus du § 3.3** : graineDuLieu, TAILLE_BLOC_CAMPAGNE, ecrireBlocCampagne, lireBlocCampagne.
4. **hash32 qui rend 0** : la graine du lieu vaut alors 1 (creerPartie refuse une graine 0).
5. **finirLieu sur une partie en cours** : refusé (RangeError) ; le cahier ne dit que victoire et défaite.

### Au directeur

1. **Marques du lieu** : à la fin d'un lieu gagné, les 7 marques du lieu (plafonnées à 3 par catégorie et par lieu,
   § 3.10.15) sont remises à 0 dans l'état porté ; les 7 de la campagne et le profil passent. Sans cela, les marques d'un
   lieu compteraient contre le plafond du suivant. La partie « lieu » du bloc du § 3.8 vaut donc toujours 0.
   Proposition : garder la règle et la disposition du bloc telles quelles.
2. **Azur dans un lieu sans elle** (Le détour, La lampe) : porteePartie y rendrait sort null et Humeur 0 ; la campagne
   garde ceux du lieu d'avant. Proposition : garder (c'est ce qui laisse la carte « Fin de l'acte I » et la page du
   jour 5 lire le sort d'Azur).
3. **Sort « épargnée » porté à l'entrée de Premier contact** : il donne la victoire au tic 0. La campagne n'y arrive
   jamais (Premier contact est le premier lieu d'Azur, et une victoire fait avancer le rang). Proposition : que la page
   (C2) n'appelle finirLieu qu'à [Continuer] et à la défaite, et que [Rejouer] sur une carte de victoire appelle rejouer
   sans finirLieu.
4. **essais** : cumulés sur la campagne (une victoire ne les remet pas à 0) ; le cahier ne dit rien. Proposition :
   garder (un seul compteur dans le bloc).
5. **[Rejouer l'acte]** (§ 4.6 : Éveil, graine + 1, génome sauvage) : non écrit dans campagne.js (c'est la page).
   Proposition : C2 le fait par `creerCampagne({ graine: graine + 1, lieux })` ; ou L ajoute `rejouerActe` si le
   directeur le veut dans le module.
6. **« Dévorée » par porteePartie** (partie.js, 0a) : Azur sans cellule et touchée ; une Azur morte sans avoir touché le
   joueur ne compterait pas, alors que la page du jour 5 compte toute Azur sans cellule vivante. Proposition : garder
   (la merci, donc Dévorer, suppose le contact).

## Tâche 4 (09/12) : automates expert, inerte, aléatoire et naïf (§ 7.7, tâche 4)

Point de départ : j2 à 3009596 (fin de la tâche 3). Portée : la tâche 4 du § 7.7 seule (expert.test.mjs, inerte ; puis
expert.js, inerte.js ; les constantes ; le coût d'une décision, J2-43 g), plus, pour J2-80 (§ 0.8, décision 36),
l'aléatoire et le naïf. Aucune batterie n'est jouée ici.

### Ce qui est fait

| Point | État | Commit |
|---|---|---|
| Essais d'abord : tests/expert.test.mjs (17 essais), tests/gradient.test.mjs (5 essais), l'aide du relevé (tests/aides/releve.mjs) ; souches neutres | vus en échec (21 sur 22 ; l'essai de l'aide du relevé passe seul), commis avant le code | 7eda1a4 |
| Montage de quatre essais corrigé avant le code (voir Écarts, 1) | assertions et seuils inchangés | a26d9eb |
| expert.js (§ 2.2), inerte.js, aleatoire.js, naif.js | **fait** | e07d6b5 |
| Lectures des objectifs et des estimateurs réordonnées : rien de caché n'est lu (voir Écarts, 2 et 3) | **fait** | e07d6b5 |
| Coût d'une décision de l'expert (J2-43 g) : d_r une fois par décision ; tools/perf.mjs --expert | **mesuré sous charge** (hors fenêtre P12) | 0d08e2f |
| Constantes de l'expert publiées (CONSTANTES_EXPERT) | **publiées**, aucun réglage fait (aucune batterie jouée) | e07d6b5 |

### Fichiers et API

- `src/jeu/automates/expert.js` (la souche, réécrite) :
  - `CONSTANTES_EXPERT` (gelé) : horizon 10, candidatsMax 64, rendreMax 8, mordreMax 8, poidsAvancement 1 000,
    prixJeton 5, prixHumeur 3, humeurCoupe 3, humeurMorsure 2, verrouPouls 1, periode 60.
  - `candidatsExpert(monde, o, options)` → liste neuve de `{ code, cible, acte, commande, est, force, V, dA, dR, dE,
    prix }`, rien (code 0, commande null) en tête, puis rangée par (code de commande, indice de cible, acte), au plus 64.
  - `evaluerExpert(monde, o, options)` → la même liste, V = 1 000 × dA + dR − dE − prix (−Infinity : pas jouable ;
    +Infinity : le retour du cran bloqué) ; d_r calculée une fois (session des estimateurs, fermée à la fin).
  - `choisirExpert(liste)` → le rang du meilleur par (V décroissant, code, indice de cible, acte : Dévorer avant Épargner).
  - `deciderExpert(monde, o, options)` → la commande choisie ou null.
  - `creerExpert(o, options)` → `{ nom: 'expert', o, options, derniereDecision, jouer(partie), avant(), apres(partie) }` :
    une décision à chaque fin de pouls (monde.tic ≡ 0 mod 60, tic > 0), soumise par soumettreAutomate (effet au tic
    suivant, hors du journal du joueur) ; rien quand la partie n'est plus en cours ou que la pioche est ouverte.
  - Options : `horizon` (entier ≥ 1 ; 1 : le novice), `cranBloque` (une valeur du cran), `objectif` (objet d'objectif ;
    `{ type: 'duel' }` pour duelMiroir), `sort` ('devorer' ou 'epargner') ; RangeError sinon.
- `src/jeu/automates/inerte.js` : `creerInerte()` → `{ nom: 'inerte', derniereDecision: null, jouer() → null, avant(),
  apres() }`.
- `src/jeu/automates/aleatoire.js` (neuf) : `GESTE_ALEATOIRE = 100` ; `ciblesVisibles(monde, o)` → `[{ x, y,
  typeAppel }]` (centres des gisements révélés non vides, puis centres des taches visibles) ; `creerAleatoire(o, {
  graine })` (graine entière ≥ 1, RangeError sinon) : un geste aux tics 0 (dans avant), 100, 200…, un Appel sur la cible
  `hache(tic / 100, graine) mod n`, ou, sans jeton libre, remplacer de l'épingle d'Appel la plus ancienne ;
  `derniereDecision` : `{ tic, commande, cibles }`.
- `src/jeu/automates/naif.js` (neuf) : `cibleNaif(monde, o)` → l'Appel du plus proche gisement visible (distance de
  chanfrein depuis les cellules de o) ou null ; `creerNaif(o)` : une décision par fin de pouls, Appels seulement.
- `src/logique/lieux/objectifs.js` : `gisementVu` et `avancementDuelVu` (internes) ; distanceA, tenuVivant,
  estimerCoupe réordonnés ou restreints aux cellules révélées (voir Écarts, 2).
- `src/logique/rivales/estimateurs.js` : conditions réordonnées (révélé d'abord), même résultat (voir Écarts, 3).
- `tools/perf.mjs` : `--expert azur|joueur` (scène dessinée de --rivale) et `--expert contact|duelMiroir` (partie).
- `tests/expert.test.mjs`, `tests/gradient.test.mjs`, `tests/aides/releve.mjs` (neufs). `enveloppe(monde, o)` →
  `{ monde, cachees }` : une vue du monde (Proxy) qui relève chaque lecture, par indice de cellule, d'un champ par
  cellule (proprio, m, sat, tissu, contactN, territoire, ne, gisement, phi, provision, reserve, richesse, D, entaillee)
  en une cellule non révélée à o et hors mur (le sol d'un gisement révélé est permis).

Aucun état neuf du monde : la décision ne change ni l'empreinte ni l'instantané (essai 15) ; les automates jouent hors
du tic (aucune allocation ajoutée au tic) ; matière : la décision n'écrit rien dans le monde.

### Essais vus en échec

À 7eda1a4 (essais et souches neutres) : **21 échecs sur 22** (17 de l'expert et de l'inerte moins l'essai de l'aide du
relevé, qui passe seul ; 5 de gradient.test.mjs). Commandes : `timeout 175 nice -n 19 node --test
tests/expert.test.mjs` et `… tests/gradient.test.mjs`.

Après (0d08e2f) : expert.test.mjs **17 sur 17** (16 s), gradient.test.mjs **5 sur 5** (6 s) ; estimateurs 12 sur 12,
rivale 27 sur 27, objectifs 21 sur 21, frontiere 14 sur 14, azur 8 sur 8, perf-j2 10 sur 10 (mêmes commandes).

### Critères

| Critère | Valeur | Intervalle | Charge | Commande |
|---|---|---|---|---|
| Candidats ≤ 64 dans l'ordre (§ 2.2) | rien en tête ; codes croissants, indices croissants ; 80 gisements révélés → 64 | égalité | — | essais 1 à 3 |
| Valeur V et départage | V d'un Appel à 13 cellules égal à la formule (ΔR = 6·1,5·(10 − 13/3), ΔE = 3·0,6·13, prix = 5·13/3) ; novice ; deux traiter de même V : Dévorer d'abord ; rien avant un réglage nul ; deux Appels égaux : le plus petit indice | 1e-9 | — | essais 4 à 7 |
| Options horizon, cranBloque, objectif, sort | comme le § 2.2 | égalité | — | essais 5, 8 à 10 |
| Aucune lecture de cellule non révélée | 0 lecture relevée : état fabriqué ; Le détour, Premier contact, La lampe à chaque fin de pouls (tous les 300 tics) jusqu'au tic 1 200 ; mêmes valeurs qu'à découvert | 0 | — | essais 11 à 13 |
| Jouer, état neuf, déterminisme | décisions aux tics 60, 120… 1 200, aucune ailleurs ; même empreinte au tic 1 200 sur deux parties | égalité | — | essais 14, 15 |
| J2-03, essai miroir | sur duelMiroir (b = 0) miroir, 3 états : commandes images par x ↔ 119 − x, au moins une non nulle | égalité | — | essai 16 |
| Inerte | aucune commande, aucun refus ; perd Le détour, Premier contact, La lampe | égalité | — | essai 17 |
| J2-80 : aléatoire | gestes aux tics 0, 100… 1 000 ; Appels ou remplacer sur une cible visible ; même graine, même partie ; autre graine, autres gestes ; aucune lecture cachée | égalité | — | gradient, essais 1 à 3 |
| J2-80 : naïf | F2 (tenu en partie) puis F3, puis rien sans jeton ; Appels seulement, à chaque fin de pouls, sur Le détour et La lampe ; aucune lecture cachée | égalité | — | gradient, essais 4, 5 |
| **J2-43 g**, scène dessinée, l'expert joue Azur (5 000 cellules, contre un joueur de 2 000, 37 Ponts dont 20 vus, 38 candidats : 22 Appels, 7 réglages, 8 Morsures) | moyenne **2,00 ms**, p99 2,60, pire **3,45 ms** (90 décisions × 3) ; avant la session des estimateurs : moyenne 23,35, pire 36,24 | ≤ 5 ms en moyenne, ≤ 20 ms au pire | **sous charge**, hors fenêtre P12 (décision 67) : charge 0,82 à 0,83 | `nice -n 19 node tools/perf.mjs --expert azur --decisions 100 --executions 3` |
| J2-43 g, même scène, l'expert joue le joueur (2 000 cellules, 24 candidats) | moyenne 1,63 ms, p99 2,05, pire 2,25 | idem | sous charge : 0,82 | `nice -n 19 node tools/perf.mjs --expert joueur --decisions 60 --executions 3` |
| J2-43 g, Premier contact (l'expert joue le joueur, 7 200 tics, 120 décisions) | moyenne 2,07 ms, p99 2,82, pire 2,91 ; corps de 40 à **324** cellules (5 000 non atteint) | idem | sous charge : 0,42 à 0,85 | `nice -n 19 node tools/perf.mjs --expert contact --executions 3` |
| J2-43 g, duelMiroir nourri (objectif duel, 6 000 tics, 100 décisions) | moyenne 2,36 ms, p99 3,39, pire 3,50 ; corps de 25 à **486** cellules | idem | sous charge : 0,85 à 0,89 | `nice -n 19 node tools/perf.mjs --expert duelMiroir --executions 3` |

Le verdict de J2-43 g reste au banc (fenêtre P12) : ces valeurs sont sous le seuil, mais sous charge.

### npm test et npm run verifier

Même méthode que les tâches 0 à 3 (copie extraite du commit par `git archive <sha> | tar -x` ; `nice -n 19 node --test
--test-reporter=tap` par tranche, les fichiers de rang ≡ n modulo le nombre de tranches, deux tranches à la fois, chacune
sous `timeout 175` ; les échecs sont les lignes `^not ok` des sorties, sans numéro, triées).

- **Avant** (3009596, 40 tranches, charge de 0,28 à 3,44, sous charge) : **1 226 essais, 1 220 réussis, 6 échecs**,
  0 sauté, 0 à faire, 0 annulé. Durées de 2 à 172 s, toutes sous 3 minutes.
- **Après** (0d08e2f, le dernier commit de code ; le commit de ce rapport ne touche que lot-l.md ; 48 tranches, charge
  de 1,22 à 4,19, sous charge) : **1 248 essais, 1 242 réussis, 6 échecs**, 0 sauté, 0 à faire, 0 annulé. Durées de 2
  à 147 s. Les 22 essais de plus sont ceux de tests/expert.test.mjs (17) et tests/gradient.test.mjs (5), verts.
- Liste des échecs **identique nom pour nom** (`diff` vide) : les 6 de la dette nommée (coupe de tronc contournée, coupe
  d'une vraie boucle, exploration clairsemée, famine graines 1 à 5, famine graines 1 à 20, trésor à deux nutriments).
  Aucun échec ajouté.

`npm run verifier` (après, à 0d08e2f) : « vérification : 169 fichiers, syntaxe correcte ».

### Écarts

1. **Montage de quatre essais changé après leur commit, avant le code** (a26d9eb) : (a) l'ordre attendu des Appels de
   gisement contredisait l'énoncé du même essai (par indice de cible : [30, 4] avant [20, 10]) ; (b) F6 (expert) et F5
   (gradient) étaient posés de sorte que le centre de leur tache tombe hors de la maille (en y = 19 et y = 21), où
   aucune tache n'est une cible ; ils sont déplacés (y = 10 et y = 12) ; (c) l'aléatoire joue aussi au tic 1 000, fin de
   la dernière période d'une partie de 1 000 tics (comme l'expert au tic 1 200). Aucune assertion ni seuil changé.
2. **estimerAvancement ne lit que le révélé** (objectifs.js, employé par l'expert seul) : le gisement visé est celui que
   o voit (gisementVu : la cellule révélée, ou le centre d'un gisement révélé) ; le duel est compté sur les cellules des
   autres révélées à o (avancementDuelVu ; 1 quand les autres n'ont plus de cellule) ; estimerCoupe ne compte que les
   cellules d'Azur révélées à celui qui coupe. Le § 2.2 l'impose (aucune cellule non révélée), le § 3.10.9 ne le disait
   pas.
3. **Estimateurs des rivales (lot R) touchés** : conditions réordonnées pour lire `revele` avant `proprio` ou
   `gisement` (calculerDr, distanceRivale, voraciteMorsure, deliees, estimateur de Poussée) ; même résultat (une cellule
   cachée à o n'est jamais à o) ; rivale.test.mjs et estimateurs.test.mjs verts.
4. **Fichiers et exports en plus** : aleatoire.js et naif.js (J2-80, nommés par la décision 36, pas par le § 7.7) ;
   `derniereDecision` sur chaque automate ; `candidatsExpert`, `evaluerExpert`, `choisirExpert`, `deciderExpert`.
5. **tools/automates/automates.mjs inchangé** : sa liste (chronique, eveil, inerte, minimal) est gardée par un essai
   existant ; l'expert et les deux automates de J2-80 n'y sont pas inscrits.

### Au directeur

1. **Lecture des estimateurs par l'expert** (Choix, en tête d'expert.js) : Appel de gisement ΔR = g_V, d'une tache
   ΔR = g_F, ΔE = 3·e·d, prix = 5·min(10 ; t) ; couper ΔR = g_R + g_E, prix 15 + 9 ; mordre ΔR = g_V + g_R, prix
   50 + 60 ; pousser ΔR = g_V + g_E, prix 5 ; rendre ΔR = g_P ; cran ΔR = g_P, ΔE = le prix de l'estimateur ;
   curiosite, garde, traiter : 0 (hors ΔA) ; à l'horizon H, ΔR, ΔE et prix pris à H/10. Proposition : garder jusqu'aux
   batteries, et régler ces constantes là (chaque changement publié).
2. **« Tenu »** pour un Appel de l'expert : une cellule de o sur le gisement ; le naïf, lui, garde un gisement tenu en
   partie (flocons tenus compris) mais écarte un gisement dont le centre est à lui ou déjà épinglé. Proposition : garder.
3. **Duel** : ΔA ne compte que Dévorer à merci (estimerAvancement du § 3.10.9) ; sur duelMiroir l'expert reste donc
   surtout sur ΔR. Proposition : garder pour J2-03, revoir si la bande du duel le demande.
4. **Pioche** : l'expert ne choisit aucune carte ; il ne décide pas tant qu'elle est ouverte. Proposition : la carte
   d'un automate se choisit à l'arène (lot L, tâche des batteries).
5. **J2-43 g à 5 000 cellules sur Premier contact et duelMiroir** : l'expert n'y dépasse pas 324 et 486 cellules ; la
   mesure à 5 000 est faite sur la scène dessinée de --rivale. Proposition : accepter la scène dessinée pour la taille,
   les deux parties pour le reste, et rejouer les quatre commandes dans la fenêtre P12.
6. **Cible hors maille** : une tache dont le centre tombe hors de la maille (ou sur son bord) n'est la cible d'aucun
   automate (comme rivale.js). Proposition : garder ; sinon ramener le centre dans la maille dans `tache`.

## Tâche 5 (09/12) : Scriptés et journaux (§ 7.7, tâche 5)

Point de départ : j2 à 5910e79 (fin de la tâche 4). Portée : la tâche 5 du § 7.7 seule (scriptes.test.mjs d'abord ; les
politiques du Détour, de Premier contact et de La lampe, options `avance` et `curiosite` comprises ; les journaux des
graines 1 à 3 de chaque lieu et des campagnes 1 à 3 ; journaux-j2.test.mjs). Aucune batterie n'est jouée ici ; la
vérification de La lampe (tâche 7) non plus.

### Ce qui est fait

| Point | État | Commit |
|---|---|---|
| Essais d'abord : tests/scriptes.test.mjs (14 essais), avec le harnais tools/automates/scriptes.mjs et les aides src/interface/automates/scripte.js ; politiques neutres à la nouvelle signature | vus en échec (**14 sur 14**), commis avant les politiques | 3e6c9dc |
| politique-detour.js, politique-contact.js, politique-lampe.js (§ 4.3 à § 4.5 ; options avance et curiosite, décisions 25 et 26 a) | **fait**, 14 sur 14 | 50b39ff |
| Essais d'abord : tests/journaux-j2.test.mjs (6 essais) et l'enregistreur tools/journaux-j2.mjs | vus en échec (**6 sur 6**, fichiers absents), commis avant les journaux | 8e8fdcc |
| Journaux des graines 1 à 3 de chaque lieu et des campagnes 1 à 3 (J2-45), 12 fichiers, 136 Kio | **enregistrés**, 6 sur 6 | 6f37d8d |
| J2-38 (graine 1) | Détour et Premier contact **tenus** ; La lampe **manqué** (6 370 ≥ 6 000) | 6f37d8d |
| J2-52 (part de L) | **tenu** sur la graine 1 des trois lieux | 50b39ff |

### Fichiers et API

- `src/interface/automates/scripte.js` (neuf) : ce que les trois Scriptés partagent, sur la vue de la trame seule.
  `decide(tic)` (tic 0 ou tic ≡ 59 mod 60) ; `classeQuantite(q)` (petite < 200 S, moyenne < 1 000, riche au-delà) ;
  `distanceA`, `distanceBloquee` (une cellule bloquée prend la distance de sa voisine la plus proche plus un pas) ;
  `tacheProche`, `tacheLaPlusRiche`, `gisementLePlusRiche` (classe, puis reste, puis numéro), `centreTache`,
  `centreGisement`, `ligneGisement`, `tenu`, `jetonsLibres`, `epingleLaPlusAncienne`, `epingleLaPlusProche`, `repu`,
  `appelOuRemplacement` ; le suivi des Appels atteints : `creerSuivi()` → `{ vues: Int32Array(6), levees, poses }`,
  `suivreAtteintes(vue, suivi)` (épingles vues à la décision d'avant, disparues sans rappel ni remplacement du Scripté,
  plus les Appels posés à la décision d'avant qui n'ont laissé ni épingle neuve ni cible en attente), `finDecision`,
  `lever`.
- Les trois politiques ont la signature de `politiqueEveil` : `politiqueX(vue, distances, sortie, memoire)` remplit
  `sortie` (vidée d'abord) et rend son nombre ; rien hors de `decide(tic)` (sauf la pioche de La lampe).
  - `politique-detour.js` : `CRAN_FRANC = 2`, `DECLIN_MIN = 8`, `F1 = 1`, `creerMemoireDetour()`,
    `politiqueDetour(...)` : étapes 1 à 6 du § 4.3 (tic 0 : tache moyenne la plus proche puis tache riche ; Appel
    atteint : le gisement révélé non tenu le plus riche, sinon la tache la plus riche non épinglée ; cœur repu et jeton
    libre : pousser sur l'épingle la plus proche de la tache riche ; première Boucle : cran 2, une fois ; Délié passé à
    n ≥ 1 : F1 s'il n'est plus tenu ; Veine en déclin d'au moins 8 cellules : rendre, une fois par structure).
  - `politique-contact.js` : `AZUR = 2`, `F2 = 2`, `PORTEE_PONT = 10` (cinquièmes), `COEUR_AZUR = (92, 57)`,
    `ANNEAU_MAX = 16`, `creerMemoireContact({ sort = 'devorer', coeurAzur })` (RangeError pour un autre sort),
    `politiqueContact(...)` : étapes 1 à 7 du § 4.4.
  - `politique-lampe.js` : `GARDE_FAIBLE = 0.8`, `TIC_SANS_LAMPE = 4200`, `AVANCES = ['lampe', 0, 5400]`,
    `octant(dx, dy)` (celui d'observateur.js), `creerMemoireLampe({ curiosite = 1, avance = 'lampe' })` (RangeError
    hors des valeurs permises), `politiqueLampe(...)` : étapes 1 à 6 du § 4.5 ; `avance: 0` joue l'étape 4 au tic 0 à
    la place de l'Appel sur F5, Curiosité laissée à 1 ; `avance: 5400` joue l'étape 4 sur la trame du tic 5 399 (effet
    au tic 5 400) ; sans jeton libre, l'Appel de l'étape 4 remplace l'épingle la plus ancienne ; à l'étape 2, F6
    compris s'il est révélé (départage : quantité, puis numéro) ; pioche ouverte : la carte 0, une fois.
- `tools/automates/scriptes.mjs` (neuf) : `SCRIPTES`, `lireLieu(nom)`, `creerScripteLieu(nom, options)` →
  `{ nom, decisions, memoire, avant, apres }` (prendreTrame au tic 0, aux fins de pouls et pendant la pioche ; la
  politique ; soumettreJoueur, ou choisirCarte pour la pioche ; option `envelopper(vue, tic)` pour le relevé de J2-52) ;
  `jouerScripte(nom, { graine, source, duree, options, suivre, porte })` → `{ P, scripte, ticGagne, issue, empreintes,
  journal, monde }`. Éveil y joue politiqueEveil.
- `tools/journaux-j2.mjs` (neuf) : `PAS = 10`, `DUREE = 7200`, `SEUIL_MATIERE = 1e-12`, `enregistrerLieu(nom, graine,
  { porte, options })`, `journalLieu(nom, graine)`, `journalCampagne(graine)` ; en ligne de commande `--lieu nom` ou
  `--campagne`, `--graine n`, `--sortie f.json`. Format d'un lieu : `{ critere: 'J2-45', lieu, automate: 'scripte',
  options, graine, porte, duree, pas, journal, empreintes (une par seconde), empreinteFin (après la pioche), issue,
  ticGagne, matiere: { ecartMax } }` ; une campagne : `{ critere, campagne, lieux: [bloc + rang, porteApres], rang,
  essais }`, arrêtée à la première défaite.
- `tests/scriptes.test.mjs`, `tests/journaux-j2.test.mjs`, `tests/donnees/j2-{detour,contact,lampe}-g{1,2,3}.json`,
  `tests/donnees/j2-campagne-g{1,2,3}.json` (neufs).

État : aucun fichier de src/logique ni de src/jeu n'est touché (`git diff --stat 5910e79 HEAD` : 20 fichiers, tous
ci-dessus). Les mémoires des Scriptés sont hors du monde (essai 11 : objet neuf à chaque création, sans lien au monde) ;
une politique ne change pas la trame qu'elle lit (chaque décision des essais 1 à 10 le vérifie) ; les Scriptés jouent
hors du tic, au tic 0 et aux fins de pouls seulement (aucune allocation ajoutée au tic). Matière : à chaque seconde de
chaque journal, l'écart relatif le plus grand est 2,57e-15 (contact, graine 3).

### Essais vus en échec

- À 3e6c9dc (essais, harnais et politiques neutres) : **14 échecs sur 14** (`timeout 175 nice -n 19 node --test
  tests/scriptes.test.mjs`). Après (50b39ff) : **14 sur 14** ; avec frontiere.test.mjs et automates.test.mjs, 35 sur 35.
- À 8e8fdcc (essais et enregistreur, sans fichiers) : **6 échecs sur 6** (ENOENT). Après (6f37d8d) : **6 sur 6** en
  70 s sous charge (charge 5,27) (`timeout 175 nice -n 19 node --test tests/journaux-j2.test.mjs`).

### Critères

| Critère | Valeur | Intervalle | Charge | Commande |
|---|---|---|---|---|
| **J2-38, Le détour, graine 1** | gagné à l'évaluation du tic **5 510** (lieuGagne 5 510, 38 commandes) | à 5 510 | — | `nice -n 19 node tools/journaux-j2.mjs --lieu detour --graine 1` ; essai 6 de journaux-j2 |
| **J2-38, Premier contact, graine 1** | gagné au tic **5 430** (3 commandes) | < 6 000 | — | `… --lieu contact --graine 1` ; essai 6 |
| **J2-38, La lampe, graine 1** | gagné au tic **6 370** : **manqué** | < 6 000 | — | `… --lieu lampe --graine 1` |
| J2-38, graines 2 et 3 (publiées, hors seuil de la tâche) | Détour : perdus au tic 3 600 (objectifManque) ; Premier contact : g2 perdu au tic 4 819 (plusDeCellule), g3 perdu au tic 7 199 (finDatee) ; La lampe : g2 perdu au tic 7 199 (finDatee), g3 gagné au tic 6 070 | — | — | `… --graine 2` et `--graine 3` |
| **J2-52**, graine 1 de chaque lieu (part de L) | chaque champ de la vue lu par le Scripté (relevé par un Proxy) figure dans observer(vue, écran) du même tic ; décisions au tic 0 et aux fins de pouls seulement (au moins 40 sur 2 400 tics) ; au tic 0, les Appels aux centres des taches montrées (moyenne puis riche ; La lampe : moyenne puis petite) | aucun champ hors de l'écran | — | essais 12 à 14 de `node --test tests/scriptes.test.mjs` |
| Étapes du § 4.3 à § 4.5 sur trames fabriquées | chaque décision attendue, rien hors du tic 0 et des fins de pouls, options avance (0, 5 400) et curiosite | égalité | — | essais 1 à 10 |
| **J2-45** (part de L : les journaux) | 9 journaux de lieu et 3 de campagne enregistrés ; ceux de graine 1 rejoués à l'identique (une empreinte par seconde, issue, empreinte après la pioche ; campagne : état porté recomposé lieu après lieu) | égalité | sous charge, 70 s (charge 5,27) | `nice -n 19 node --test tests/journaux-j2.test.mjs` |
| Matière (invariant) | au pire **2,57e-15** relatif, à chaque seconde des 16 parties enregistrées | ≤ 1e-12 | — | tools/journaux-j2.mjs (refuse d'écrire au-delà) ; rejeu |
| Campagnes 1 à 3 (publiées) | g1 : Éveil gagné (1 410), Détour gagné (5 510), Premier contact perdu (5 452, plusDeCellule) ; g2 : Éveil gagné (1 370), Détour perdu (3 600) ; g3 : Éveil gagné (1 380), Détour perdu (3 610) ; aucune n'atteint La lampe | — | — | `nice -n 19 node tools/journaux-j2.mjs --campagne --graine n` |

Durées d'enregistrement, sous charge (charge 2,25 à 5) : 13 à 26 s par lieu, 20 à 41 s par campagne.

### npm test et npm run verifier

Même méthode que les tâches 0 à 4 (copie extraite du commit par `git archive <sha> | tar -x` ; `nice -n 19 node --test
--test-reporter=tap` par tranche, les fichiers de rang ≡ n modulo 48, deux tranches à la fois, chacune sous `timeout
175` ; les échecs sont les lignes `^not ok` des sorties, sans numéro, triées).

- **Avant** (5910e79, 48 tranches, charge de 0,52 à 5,75, sous charge) : **1 248 essais, 1 242 réussis, 6 échecs**,
  0 sauté, 0 à faire, 0 annulé. Durées de 1 à 162 s, toutes sous 3 minutes.
- **Après** (6f37d8d, le dernier commit de code et de données ; le commit de ce rapport ne touche que lot-l.md ; 48
  tranches, charge de 1,52 à 4,01, sous charge) : **1 268 essais, 1 262 réussis, 6 échecs**, 0 sauté, 0 à faire, 0
  annulé. Durées de 4 à 145 s. Les 20 essais de plus sont ceux de tests/scriptes.test.mjs (14) et
  tests/journaux-j2.test.mjs (6), verts.
- Liste des échecs **identique nom pour nom** (`diff` vide) : les 6 de la dette nommée (coupe de tronc contournée, coupe
  d'une vraie boucle, exploration clairsemée, famine graines 1 à 5, famine graines 1 à 20, trésor à deux nutriments).
  Aucun échec ajouté.

`npm run verifier` (à 6f37d8d) : « vérification : 171 fichiers, syntaxe correcte ».

### Écarts

1. **Signature des souches changée** : la souche de 0a rendait une commande ou null (`politiqueX(vue, memoire)`) ; les
   politiques prennent celle de `politiqueEveil` (`vue, distances, sortie, memoire`, nombre de commandes), parce qu'une
   fin de pouls en demande souvent plusieurs (étape 1 : deux Appels ; La lampe, étape 4 : garde puis Appel). Les
   mémoires se créent par `creerMemoireDetour`, `creerMemoireContact`, `creerMemoireLampe` (exports en plus).
   frontiere.test.mjs ne liste aucun export requis pour ces fichiers et reste vert.
2. **Le commit des essais porte aussi le harnais et les aides** (3e6c9dc) : tools/automates/scriptes.mjs importe
   `decide` de scripte.js ; sans eux, les essais ne se chargent pas. Les règles des trois lieux sont dans 50b39ff seul.
3. **« Appel atteint » vu par l'écran** : la trame ne porte pas l'événement intentionAtteinte de façon sûre entre deux
   décisions (un Appel posé puis atteint entre deux fins de pouls ne laisse rien). Le Scripté compte une épingle vue à
   la décision d'avant et disparue sans qu'il l'ait rappelée ou remplacée, plus les Appels qu'il a posés à la décision
   d'avant qui n'ont laissé ni épingle neuve ni cible en attente. Un Appel refusé (horsDePortee, vu au Détour, graine 2,
   tics 1 et 60) compte donc aussi : le Scripté le repose à la fin de pouls suivante.
4. **Empreintes de chaque seconde** (J2-45 dit « de chaque seconde ») et non de chaque minute comme j1-01-g1.json ;
   l'empreinte de fin est prise après le choix de la pioche.
5. **tools/automates/automates.mjs inchangé** (sa liste est gardée par un essai) ; les Scriptés des lieux 2 à 4 sont
   dans tools/automates/scriptes.mjs.

### Au directeur

1. **J2-38 manqué à La lampe, graine 1 (6 370 tics)**, et sur la graine 2 (perdue). Le § 4.5 fait jouer cette ligne sur
   les données que la vérification tient (tâche 7, décision 25) ; aucune lampe n'est annoncée et F6 ne se révèle pas sur
   la graine 1. Proposition : la traiter à la tâche 7 par ses leviers dans l'ordre ; aucun essai rouge n'est ajouté à
   npm test (l'essai J2-38 de journaux-j2 ne porte que Le détour et Premier contact).
2. **Graines 2 et 3 : Le détour et Premier contact perdus** (J2-38 porte les graines 1 à 10). Premier contact : le
   Scripté n'a coupé aucun Pont sur les graines 1 à 3 (3 commandes au journal, aucune coupe) ; la graine 1 est gagnée
   quand Azur meurt (organismeMort au tic 5 429). Proposition : mesurer les graines 1 à 10 à la tâche 7, avant toute batterie,
   et revoir la portée de l'étape 4 (Pont à 2 cellules) ou les données si la ligne manque.
3. **graineDuLieu entre en collision** : hash32(graine, rang) ne dépend que de graine XOR rang (mesure : graineDuLieu(1,
   2) = graineDuLieu(2, 1) = graineDuLieu(3, 0) = 3 546 750 422 ; graineDuLieu(g, g) = 1 pour g = 1, 2, 3). Les
   campagnes 1 à 3 rejouent donc les mêmes graines de lieu (le Détour de la campagne 1 est celui de la graine 1). La
   tâche ne touche pas campagne.js. Proposition : graineDuLieu = hash32(graine, rang + 1, une constante) ou un hachage
   qui mélange ses deux arguments ; les journaux de campagne se réenregistrent alors (une commande par graine).
4. **Pioche** : le Scripté de La lampe choisit la carte 0 (Choix : la trame ne porte pas les chiffres d'arène) ; ceux
   du Détour et de Premier contact n'en ouvrent aucune sur les graines jouées (aucun choix au journal). Proposition :
   garder jusqu'à la tâche des batteries.
5. **Le cœur d'Azur** n'est pas dans la trame : le Scripté de Premier contact le lit dans ses options (le départ de la
   rivale, (92, 57) par défaut). Étape 5 : la cellule libre voisine du cœur est cherchée par anneaux de Chebyshev (le
   premier anneau qui en porte une, puis la plus petite distance d'écran, puis le plus petit indice). Proposition :
   garder ; sinon marquer le cœur d'Azur dans la trame (lot I).
6. **« Tic 0 »** : la trame du tic 0, effet au tic 1 ; `avance: 5400` décide sur la trame du tic 5 399 (effet au tic
   5 400). Sans jeton libre, l'Appel de l'étape 4 remplace l'épingle la plus ancienne dans toutes les variantes, pas
   seulement à 5 400. Proposition : garder.
7. **J2-52, correspondance champ → écran** (essais 12 à 14) : proprio et gisements → flocons, taches, epingles, jetons,
   coeurs → cœur, delieN → délié, structures, territoire → territoires, structuresAutres et intentionsAutres →
   rivales, mercisCicatrices → contact, annonces → observateur, pioche ; tic, W, H, N toujours permis ; la distance
   d'écran (distancesCorps) compte comme lue sur proprio. Proposition : que I la relise avec sa part de J2-52.

## Tâche 6 (09/12) : grandeurs des chroniques (§ 7.7, tâche 6)

Point de départ : j2 à 4417ceb (fin de la tâche 5). Portée : la tâche 6 du § 7.7 seule (grandeurs.test.mjs d'abord, puis
tools/grandeurs.mjs par mondeDe ; J2-51, part de l'outil). Le passage d'arène de J2-51 (graines 1 à 10) reste à la tâche 9,
avec J2-40.

### Ce qui est fait

| Point | État | Commit |
|---|---|---|
| Essais d'abord : tests/grandeurs.test.mjs (18 essais), souche neutre de tools/grandeurs.mjs | vus en échec (**18 sur 18**), commis avant le code | e698f93 |
| Montage corrigé avant le code (deux fois ; voir Écarts, 1 et 2) | valeurs du monde fabriqué et assertions inchangées ; 18 sur 18 en échec | da1cfa4, 90d8060 |
| tools/grandeurs.mjs : chaque définition du § 5.8 sur le monde, grandeursDe(partie), comparer(observer, grandeurs), ligne de commande `--comparer` | **fait**, 18 sur 18 | 8b30aba |
| J2-51 (part de l'outil), graine 1 des lieux 1 à 4 aux ancrages des chroniques | **mesuré** : un seul écart, systématique, à Premier contact (voir Au directeur, 1) | 8b30aba |

### Fichiers et API

- `tools/grandeurs.mjs` (neuf). Tout lit le monde, rien n'y écrit ; `o` vaut 1 par défaut ; numéros de gisement du lieu ;
  tic des grandeurs = monde.tic − 1 (`ticDe`).
  - Distance d'écran (§ 2.2) : `distancesOrganisme(monde, o, { masque })` → `{ dist (cinquièmes), bloque }` ;
    `distanceA(monde, o, cellules)` (cellules ; Infinity sans cible ; cible étrangère : voisine + un pas ; mur : jamais) ;
    `distanceGisement(monde, o, n)`, `distanceTache(monde, o, n)` (au centre, « celles du J1 »).
  - `taches(monde, o)`, `tenus(monde, o)` → `{ compte, tenu }`, `flocons(monde, o)` (reste, resteInitial, debit, rayon,
    tenu : ≥ 8 cellules reliées à un cœur non provisoire par les pas ouverts, gisement non vide).
  - `jetons(monde, o)` → `{ libres, pris, verrouilles, immobilises, prochainLibre, finImmobilisation, attentes, causes }` ;
    `epingles(monde, o)` → `[{ numero, x, y, type, age }]`.
  - `structures(monde, o)` → `[{ numero, type, classe, x, y (puce), longueur, sursis, cellules, debit }]` (débit : Σ|Qm|,
    par seconde, sur les arêtes entre deux cellules de l'empreinte) ; `tableau(monde, o)` → `{ fragilite, cran }` ;
    `retracter(monde, o, numero)` → `{ cellules, matiere, rendu = 0,8 × (1 − e^−3) × matiere }` ou null.
  - `bilan`, `coeur` (trésor, plafond par plafondCoeur, repu, faim, provisoire), `apercus` (champ 29 et réglages), `delie`
    (`{ n, cellules, x }`), `observateur` (points, niveau, plafond, finRonde, vigilance, annonces avec secteurs et zone,
    extraction des gisements tenus, lampe `{ cellules, fin }`), `rivales`, `contact(monde, { pour })` (cellules, voisines
    des cœurs des autres, mercis, cicatrices), `territoires(monde, { pour })`, `pioche`, `objectif` (goal()), `fantome(F)`
    (resultatFantome de F aux noms du champ 31).
  - `grandeurs(monde, { o })` (17 clés) ; `grandeursDe(P, options)` = grandeurs(mondeDe(P)).
  - `ANCRAGES` (m:ss des chroniques du § 4 en tics ; Éveil : toutes les 300 tics jusqu'à 1 800, **Choix** de l'outil) ;
    `comparer(o, g, monde)` → `[{ champ, ecran, monde }]` (égalité exacte, à l'arrondi Float32 ou en millièmes).
  - Ligne de commande : `node tools/grandeurs.mjs --lieu <nom> [--graine n] [--tics a,b,…] [--comparer]` : le Scripté du
    lieu joue (tools/automates/scriptes.mjs) ; aux ancrages, les grandeurs, ou, avec --comparer, les écarts entre
    observer(vue, { j2: true }) et le monde, sur une trame écrite par un écrivain à part (la partie et le Scripté n'en
    voient rien).
- `tests/grandeurs.test.mjs` (neuf, 18 essais).

Aucun fichier de src/ n'est touché. Aucun état neuf (essai 18 : empreinte, état et état du J2 inchangés après lecture,
suite de la partie identique à sa jumelle non lue) ; l'outil joue hors du tic (rien n'est ajouté au tic, donc aucune
allocation par tic) ; il n'écrit aucune matière.

### Essais vus en échec

- À e698f93, da1cfa4 et 90d8060 (souche) : **18 échecs sur 18** (`timeout 175 nice -n 19 node --test
  tests/grandeurs.test.mjs`), chacun sur la valeur nulle de la souche.
- Après (8b30aba) : **18 sur 18** ; avec frontiere.test.mjs, 32 sur 32.
- Mutations (copie restaurée ensuite) : coin de diagonale ignoré, gisement vide tenu, cellule étrangère cachée qui bloque,
  débit compté hors de l'empreinte : chacune fait tomber **1** essai.

### Critères

| Critère | Valeur | Intervalle | Charge | Commande |
|---|---|---|---|---|
| Définitions du § 5.8 sur monde fabriqué (valeur exacte) | 18 essais verts : distance 4 ; 4,2 (21/5) ; 6,8 autour d'un mur (34/5) ; 4,8 avec Azur révélée, 4 cachée ; 2 vers une cellule d'Azur ; tenu à 8 cellules, pas à 7, ni coupé du cœur, ni cœur provisoire, ni gisement vide ; débit 4 et 0,75 ; Rétracter 5 cellules, 0,8 × 0,950212931632136 × M ; plafond 15, puis 40 avec une carte en attente ; etc. | égalité | — | `nice -n 19 node --test tests/grandeurs.test.mjs` |
| **J2-51, part de l'outil, graine 1** : écarts observer ↔ monde aux ancrages | Éveil (0 à 1 200, la partie est gagnée avant 1 500) : **0** ; Le détour (13 ancrages) : **0** ; La lampe (7 ancrages) : **0** ; Premier contact (8 ancrages) : **0 sauf** `rivales[2].cellules` de 1 200 à 4 800 (écran 17, 26, 25, 20, 14, 15 ; monde 94, 82, 66, 60, 32, 28) | égalité | Éveil 3 s (charge 2,68) | `nice -n 19 node tools/grandeurs.mjs --lieu <eveil,detour,contact,lampe> --comparer` |
| Ce que les comparaisons ont vu (Le détour) | de 0 à 6 flocons (jusqu'à 5 tenus), 0 à 5 taches, 0 à 5 structures, 0 à 2 épingles, 1 annonce à partir de 3 600 | — | — | script de comptage sur grandeurs() aux ANCRAGES (scratchpad) |

### npm test et npm run verifier

Même méthode que les tâches 0 à 5 (`git archive <sha> | tar -x`, 48 tranches par rang de fichier modulo 48, deux à la
fois, `timeout 175 nice -n 19 node --test --test-reporter=tap`, échecs = lignes `^not ok` sans numéro, triées).

- **Avant** (4417ceb, sous charge 1,39 à 4,90) : **1 268 essais, 1 262 réussis, 6 échecs**, 0 sauté, 0 à faire, 0 annulé ;
  tranches de 3 à 157 s.
- **Après** (8b30aba, le dernier commit de code ; sous charge 1,52 à 4,50) : **1 286 essais, 1 280 réussis, 6 échecs**,
  0 sauté, 0 à faire, 0 annulé ; tranches de 3 à 136 s. Les 18 de plus sont ceux de tests/grandeurs.test.mjs, verts.
- Liste des échecs **identique nom pour nom** (`diff` vide) : les 6 de la dette nommée (coupe de tronc contournée, coupe
  d'une vraie boucle, exploration clairsemée, famine graines 1 à 5, famine graines 1 à 20, trésor à deux nutriments).

`npm run verifier` (à 8b30aba) : « vérification : 172 fichiers, syntaxe correcte ».

### Écarts

1. **Montage corrigé avant le code (da1cfa4)** : mes attentes donnaient aux annonces les noms des observateurs (scalpel,
   laborantin) et un décompte non borné (−2) ; l'écran nomme les genres d'annonce par GENRES_ANNONCE (prelevement, lampe)
   et borne le décompte à 0 ; les épingles et l'action d'une rivale passent du code au nom (appel, morsure). Les valeurs du
   monde fabriqué ne changent pas.
2. **Montage corrigé avant le code (90d8060)** : les naissances révèlent les gisements à moins de 12 cellules (revelerAutour)
   ; deux essais remettent la révélation à zéro après leurs naissances (aide `cacher`).
3. **« Longueur et entretien d'un bras »** n'est pas dans l'outil : le squelette de la dernière passe vit dans les tableaux
   de travail partagés (structures/travail.js, réécrits par la passe de chaque organisme) et l'entretien n'est gardé que
   par organisme (cumul du pouls), pas par cellule. Le refaire ici demanderait d'extraire de nouveau (masqueBrut écrit
   masqueVeine dans le monde) ou un état neuf. Au directeur, 2.
4. **Fantôme** : défini sur la poignée F (fantome(F) = resultatFantome(F)), non sur le monde ; grandeurs() ne le porte
   donc pas (17 clés).
5. **Distances au centre** d'une tache et d'un gisement (§ 4.7 du cahier du jalon 1, « celles du J1 ») ; « la cellule la plus
   proche de la cible » du § 5.8 est appliquée aux cibles faites de cellules (structure, cellules d'Azur). La pénombre
   s'applique : une cellule étrangère ne bloque que si elle est révélée à l'organisme mesuré (option `masque: false`).
6. **Débit d'une structure** : Σ|Qm| à l'état du monde (le Qm de la dernière passe n'est pas gardé) ; en S par seconde, tous
   nutriments. L'écran (observer) n'a pas de champ de débit par structure.
7. **Territoires** : sans masque par défaut (le monde) ; `{ pour: 1 }` donne le masque de l'écran (c'est lui que compare
   --comparer). **Contact** : avec le masque de l'écran par défaut (`pour: 1`).
8. **jetons.pris** : par l'état des jetons ; l'écran compte les épingles posées (Morsure comprise, dont le jeton est
   immobilisé). La comparaison met l'écran en face du nombre d'épingles.

### Au directeur

1. **Cellules d'Azur (champ 23)** : la trame porte les cellules d'Azur **révélées** au joueur, le monde toutes ses
   cellules (Premier contact, graine 1 : 17 contre 94 au tic 1 200). Proposition : la grandeur « Cellules d'Azur » de la
   chronique se lit comme les cellules révélées ; grandeurs.rivales gagne un champ `vues` (essai d'abord) et J2-51 compare
   celui-là ; « cellules » reste la vérité du monde (pour l'objectif et les batteries).
2. **Bras** (Écarts, 3) : proposition, la passe des structures range pour le joueur, par bras (jonction → pointe vivante),
   la longueur en cellules du squelette dans un état déclaré, et la tissu.js cumule l'entretien par cellule sur le pouls ;
   ou bien la ligne « Payer deux bras » du Détour lit ces deux nombres dans la feuille de la structure seulement (champ 15),
   et la grandeur sort de la table du § 5.8. Rien n'est fait sans arbitrage.
3. **Morsure d'une rivale à l'écran** (lu dans le code, non vu en partie) : trame.js écrit au champ 24 le type brut d'une
   épingle de rivale ; une épingle de Morsure (type 5, TYPE_MORSURE) y devient le genre 5, que GENRES_INTENTION nomme
   « poussee ». Proposition : que le lot qui tient trame.js écrive GENRES_INTENTION.morsure (4) pour le type 5, essai
   d'abord ; grandeurs.rivales la nomme déjà « morsure ».
4. **Distance au centre ou à la cellule la plus proche** (Écarts, 5) : proposition, garder le centre pour les taches et les
   gisements (comme l'écran et le J1) et écrire au § 5.8 « jusqu'au centre d'une tache ou d'un gisement, jusqu'à la cellule
   la plus proche d'une structure ou d'un organisme ».
5. **Ancrages d'Éveil** : la chronique du J1 a été recalée (décision 35) ; l'outil prend toutes les 300 tics. Proposition :
   prendre les tics de la chronique recalée (F1 300, F2 700, victoire 1 750) quand I8 fixera la liste.

## Tâche 7, première partie (09/12) : vérification de Premier contact (§ 7.7, tâche 7 ; J2-32 préalable)

Point de départ : j2 à e9931e6 (fin de la tâche 6). Portée : la première vérification de la tâche 7 seule (§ 0.5,
décision 10 ; § 0.6, décision 21 ; § 0.7, décision 26 e ; § 0.14, décision 74 e) : les graines 1 à 5 de Premier contact
jouées par l'expert puis par le novice, instants de l'entaille, de la coupe, de la merci ou de l'extinction publiés. La
vérification de La lampe (seconde partie de la tâche 7) n'est pas jouée ici. **Verdict : manqué**, au directeur avant
J2-32 ; rien n'est recalé.

### Ce qui est fait

| Point | État | Commit |
|---|---|---|
| Essais d'abord : tests/verif-contact.test.mjs (7 essais), souche neutre de tools/verif-contact.mjs | vus en échec (**7 sur 7**), commis avant le code | 2c85326 |
| tools/verif-contact.mjs : relevé, verdict, partie jouée, ligne de commande | **fait**, 7 sur 7 | e4ffa5d |
| Vérification jouée : graines 1 à 5, expert puis novice ; relevés publiés (docs/v2/j2/verif-contact-expert.jsonl, verif-contact-novice.jsonl) | **manquée** (voir Critères et Au directeur) | ff861ab |

### Fichiers et API

- `tools/verif-contact.mjs` (neuf) :
  - `AUTOMATES_CONTACT` (gelé) : `{ expert: 10, novice: 1 }` (horizons, § 2.2) ; `GRAINES_CONTACT` : [1, 2, 3, 4, 5] ;
    `lieuContact()` → l'objet de src/logique/lieux/contact.json.
  - `nouveauReleve()` → `{ ticE, ticC, ticMerci, ticExtinction, ticEntaille, ticCoupe, ticContact, ticTraite (−1),
    acte (null), azurMin (Infinity) }`.
  - `suivreContact(r, monde, evs, azur = 2)` : après chaque tic, au tic joué (monde.tic − 1) : ticE quand
    etatJ2.brecheE passe à 1, ticC quand etatJ2.brecheC passe à 1 (coupe.js) ; ticMerci au premier coeurAMerci dont
    org est Azur et l'attaquant 1 ; ticExtinction quand Azur n'a plus de cellule ; hors verdict, la première entaille et
    la première coupe du joueur sur Azur (dans la brèche ou non), le premier contactNoue, l'acte (devore ou epargne). Le
    premier instant de chaque chose est gardé.
  - `mercieAtteinte(r)` (merci, ou extinction : décision 26 e) ; `extinctionAvantMerci(r)`.
  - `verdictContact(lignes)` → `{ passe, manques: [{ automate, graine, manque }], expert, novice }` (par automate :
    `{ coupes, mercis, extinctions }`) ; RangeError sans les graines 1 à 5 de chaque automate, une fois chacune.
    L'expert : coupe (ticC ≥ 0) et merci atteinte sur chaque graine ; le novice : coupe sur chaque graine, merci sur au
    moins 3 des 5.
  - `jouerContact({ graine, automate, duree = 7200, lieu })` → la ligne d'une partie : le lieu seul, graine n, sans état
    porté ; l'organisme 1 joué par creerExpert(1, { horizon }) ; arrêt à l'issue ou à `duree` ; instants ci-dessus,
    issue, cellules d'Azur (fin, minimum), du joueur, diagnostic des décisions (commandes jouées par type ; décisions où
    une coupe d'un Pont d'Azur ou une Morsure était candidate et jouable, la meilleure V de chacune, par evaluerExpert),
    empreinteFin, matière (écart relatif le plus grand, relevé toutes les 10 tics et à la fin), secondes.
  - Ligne de commande : `nice -n 19 node tools/verif-contact.mjs --automate expert|novice [--graines 1-5] [--duree
    7200] [--sortie f.jsonl]` ; `node tools/verif-contact.mjs --verdict f1.jsonl f2.jsonl` (une ligne par partie, puis le
    verdict en JSON ; code de sortie 1 si manqué).
- `tests/verif-contact.test.mjs` (neuf, 7 essais).
- `docs/v2/j2/verif-contact-expert.jsonl`, `docs/v2/j2/verif-contact-novice.jsonl` (neufs) : les dix lignes.

Aucun fichier de src/ n'est touché. Aucun état neuf : l'essai 7 joue le novice avec relevé et diagnostic et l'expert à
l'horizon 1 seul, sans rien d'autre : même empreinte finale, même nombre de tics ; deux parties de l'outil sont égales
champ pour champ (hors durée de calcul). L'outil joue hors du tic : rien n'est ajouté au tic du monde, donc aucune
allocation par tic. Matière : écart relatif au plus **3,64e-15** sur les dix parties (≤ 1e-12).

### Essais vus en échec

- À 2c85326 (souche neutre) : **7 échecs sur 7** (`timeout 175 nice -n 19 node --test tests/verif-contact.test.mjs`).
- Après (e4ffa5d) : **7 sur 7**, même commande.
- Mutations (copie extraite, restaurée ensuite) : merci comptée sans l'extinction (`mercieAtteinte` sur ticMerci seul) :
  **2** essais tombent ; ticC levé par le drapeau E : **1** essai tombe. La mutation « merci sans le test de
  l'attaquant » ne fait tomber aucun essai : elle est équivalente à Premier contact (une merci sur un cœur d'Azur ne peut
  venir que du joueur, seul autre organisme) ; voir Écarts, 3.

### Critères

Les dix parties, graines 1 à 5 (le lieu seul, `creerPartie(contact, { graine: n })`), instants en tics joués (−1 : jamais) :

| Automate | Graine | E (entaille de la brèche) | C (coupe de la brèche) | Merci | Extinction d'Azur | Issue | Azur fin (min) | Contact noué | Autres |
|---|---|---|---|---|---|---|---|---|---|
| expert | 1 | −1 | −1 | −1 | −1 | perdu, fin datée, 7 199 | 11 (11) | 891 | 97 décisions « rien » sur 119 ; Morsure candidate 46 fois, V max −107,3 ; aucune coupe candidate |
| expert | 2 | −1 | −1 | −1 | −1 | perdu, fin datée, 7 199 | 38 (38) | −1 | une coupe d'Azur hors de la brèche au tic 3 300 (V 32,8), seule fois où une coupe est candidate |
| expert | 3 | −1 | −1 | −1 | −1 | perdu, plus de cœur, 6 733 | 80 (40) | 861 | Morsure candidate 9 fois, V max −106,9 |
| expert | 4 | −1 | −1 | −1 | −1 | perdu, fin datée, 7 199 | 40 (39) | −1 | ni coupe ni Morsure candidate |
| expert | 5 | −1 | −1 | −1 | **5 081** | **gagné**, 5 090 | 0 | 951 | victoire par l'extinction d'Azur ; Morsure candidate 11 fois, V max −108,8 |
| novice | 1 à 5 | idem | idem | idem | idem (5 081 à la graine 5) | idem | idem | idem | **mêmes parties que l'expert** : même empreinte finale sur chaque graine (1 765 297 636, 921 558 070, 740 405 254, 1 901 172 264, 2 588 321 497) ; V des Morsures à un dixième (−10,7…) et de la coupe 28,5 |

| Critère | Valeur | Seuil | Charge | Commande |
|---|---|---|---|---|
| Expert : coupe le pont de la brèche (C à 1) sur chaque graine | **0 sur 5** | 5 sur 5 | sous charge, 2,66 à 2,96 ; 9,4 à 11,3 s par partie | `nice -n 19 node tools/verif-contact.mjs --automate expert --graines g-g --sortie docs/v2/j2/verif-contact-expert.jsonl` (g = 1 à 5) |
| Expert : merci atteinte (ou extinction) avant 7 200 sur chaque graine | **1 sur 5** (graine 5, extinction au tic 5 081, aucune merci) | 5 sur 5 | idem | idem |
| Novice : coupe sur chaque graine | **0 sur 5** | 5 sur 5 | sous charge, 2,91 à 4,84 ; 7,5 à 10,9 s | `… --automate novice … --sortie docs/v2/j2/verif-contact-novice.jsonl` |
| Novice : merci atteinte sur au moins 3 des 5 | **1 sur 5** (graine 5, extinction) | ≥ 3 | idem | idem |
| Verdict (décision 21) | **manqué** : 15 manques nommés | aucun manque | — | `node tools/verif-contact.mjs --verdict docs/v2/j2/verif-contact-expert.jsonl docs/v2/j2/verif-contact-novice.jsonl` (code de sortie 1) |
| Matière des dix parties | au plus 3,64e-15 | ≤ 1e-12 | — | champ `matiere.ecartMax` des relevés |

Mesures de diagnostic, hors verdict (scripts du bloc-notes, non commis ; expert, horizon 10) :

- **Le lien d'Azur dans la brèche n'est presque jamais un Pont** : relevé toutes les 600 tics (graines 1 et 3), Azur tient
  5 à 10 cellules du rectangle de la brèche jusqu'à 4 800 (graine 1) ou 6 600 (graine 3), rangées dans un **Tronc** ; un
  Pont d'Azur n'existe qu'au relevé du tic 1 200 des deux graines. Les cellules de la brèche ne sont révélées au joueur
  qu'à partir de 6 000 (graine 1 : 9 sur 15) et de 4 200 (graine 3 : 2 sur 15). Or le candidat « couper étranger » de
  l'expert (§ 2.2) et l'étape 4 du Scripté (§ 4.4) ne visent qu'un **Pont visible** : la coupe de la brèche n'est
  jamais proposée.
- **L'expert ne mord jamais** : la Morsure, candidate et jouable de 9 à 46 décisions par partie (graines 1, 3 et 5), vaut
  au mieux V ≈ −107 à l'horizon 10 (prix 50 + 3 × 2 × 10 = 110 S, gain ΔR = g_V + g_R de quelques S, ΔA nul) ; « rien »
  (V = 0) l'emporte. La merci (6 pas de contact de suite où une voisine du cœur perd) n'est donc jamais préparée.
- **Le Scripté non plus** : ses journaux de graines 1 à 3 (tests/donnees/j2-contact-g1..3.json, tâche 5), rejoués avec
  suivreContact : E, C et merci jamais ; graine 1 gagnée par l'extinction d'Azur (5 424, lieuGagne 5 430) ; graine 2
  perdue (plus de cellule, 4 819) ; graine 3 perdue (fin datée).

### npm test et npm run verifier

Même méthode que les tâches 0 à 6 (`git archive <sha> | tar -x`, 48 tranches par rang de fichier modulo 48, deux à la
fois, `timeout 175 nice -n 19 node --test --test-reporter=tap`, échecs = lignes `^not ok` sans numéro, triées).

- **Avant** (e9931e6, sous charge 0,29 à 5,15) : **1 285 essais, 1 279 réussis, 6 échecs**, 0 sauté, 0 à faire,
  0 annulé ; tranches de 2 à 149 s.
- **Après** (ff861ab, le dernier commit avant ce rapport ; le commit du rapport ne touche que lot-l.md ; sous charge 1,45
  à 5,01) : **1 292 essais, 1 286 réussis, 6 échecs**, 0 sauté, 0 à faire, 0 annulé ; tranches de 3 à 146 s. Les 7
  essais de plus sont ceux de tests/verif-contact.test.mjs, verts.
- Liste des échecs **identique nom pour nom** (`diff` vide) : les 6 de la dette nommée (coupe de tronc contournée, coupe
  d'une vraie boucle, exploration clairsemée, famine graines 1 à 5, famine graines 1 à 20, trésor à deux nutriments).
  Aucun échec ajouté.

`npm run verifier` (à ff861ab) : « vérification : 173 fichiers, syntaxe correcte ».

### Écarts

1. **Fichiers en plus** : tools/verif-contact.mjs, tests/verif-contact.test.mjs et les deux relevés
   docs/v2/j2/verif-contact-*.jsonl ne sont pas dans la liste des fichiers du § 7.7 ; la tâche 7 demande des
   vérifications « publiées » sans nommer d'outil. tools/arene.mjs n'est pas touché (sa tâche est la 8).
2. **« Instant de la coupe »** pris comme le drapeau C à 1 (le second coup qui ôte une arête d'Azur dans le rectangle de
   la brèche, § 3.10.3 point 5), comme J2-32 l'écrit ; la première coupe du joueur sur Azur ailleurs (graine 2, tic
   3 300) est publiée à part (ticCoupe) et ne compte pas. Instants en tics joués (le tic où la chose arrive).
3. **Mutation équivalente** : l'essai du relevé ne distingue pas « merci donnée par le joueur » de « merci sur Azur par un
   autre organisme », qui n'existe pas à Premier contact (deux organismes) ; aucun essai n'est ajouté après le code.
4. Le diagnostic des décisions (evaluerExpert appelé une fois de plus à chaque fin de pouls) double le coût des
   décisions dans l'outil, pas dans la partie ; il ne change pas la partie (essai 7).

### Au directeur

1. **La vérification de Premier contact est manquée, entièrement** (décision 21 ; décision 74 e) : l'expert et le
   novice ne coupent la brèche sur aucune graine (0 sur 5) et ne mettent jamais Azur à merci ; la seule « merci
   atteinte » est l'extinction d'Azur à la graine 5 (tic 5 081, victoire au tic 5 090). E n'est jamais levé non plus.
   Rien n'est recalé : J2-32 et les batteries de Premier contact attendent l'arbitrage. Les mesures disent trois causes,
   chacune hors de ce que la tâche 7 permet de changer :
   - (a) **pas de Pont à couper** : le lien d'Azur dans la brèche est rangé en Tronc presque tout le temps (un Pont
     n'apparaît qu'au relevé du tic 1 200), et la brèche n'est révélée au joueur que tard (4 200 à 6 000) ; or l'expert
     (§ 2.2) et le Scripté (§ 4.4, étape 4) ne coupent qu'un Pont visible. Proposition : que le candidat « couper
     étranger » de l'expert et l'étape 4 du Scripté visent aussi le squelette d'Azur qui traverse le rectangle `breche`
     de l'objectif (Pont ou Tronc), à la puce ou au milieu du rectangle, sous la même règle d'acceptation (§ 3.10.3) ;
     ou bien que les données du lieu fassent du lien de la brèche un Pont (par exemple A1 et A2 plus loin, que le fil
     soit plus long), ce qui touche J2-32 par le repli « données du lieu » du § 2.4.
   - (b) **l'expert ne mord jamais** : V d'une Morsure ≈ −107 S à l'horizon 10 (prix 50 + 60 S pour un gain de quelques
     S, ΔA nul tant que la merci ne compte pas) ; « rien » gagne. Proposition : soit régler les constantes de l'expert
     (§ 2.2 le permet au lot L avant les batteries, chaque changement publié : prix de la Morsure, ou ΔA qui compte le
     pas de merci vers m/6), soit que le directeur le fasse ; je ne l'ai pas fait, la tâche le renvoyant au directeur.
   - (c) **le Scripté ne coupe pas non plus** (journaux de graines 1 à 3) : sa victoire de la graine 1 (J2-38, 5 430)
     vient de l'extinction d'Azur, non de la merci. La chronique de Premier contact (4:00, 4:30, 7:00, 8:00) n'est donc
     jouée par aucun automate. Proposition : rejouer cette vérification et J2-38 sur Premier contact après l'arbitrage
     de (a) et (b).
2. **Le novice joue les mêmes parties que l'expert** sur les 5 graines (même empreinte finale) : à l'horizon H, ΔR, ΔE et
   prix sont pris à H/10 (Choix de la tâche 4) et ΔA est nul ici, donc l'ordre des candidats ne change pas. Les bandes
   de J2-32 (novice 50 à 80 %, expert au moins 90 %) ne peuvent pas se séparer ainsi. Proposition : trancher la forme du
   novice (par exemple ΔA estimé à 1 pouls mais ΔR, ΔE et prix à leur valeur sur 10 pouls, ou l'inverse), avant J2-32.
3. **Azur s'affaiblit seule** : à la graine 1 elle passe de 97 cellules (1 200) à 11 (7 200) sans être mordue ; à la
   graine 5 et dans le journal du Scripté de graine 1 elle s'éteint (5 081, 5 424). Proposition : le noter pour la
   bande de Premier contact (une victoire par extinction sans jeu de contact compte comme merci par la décision 26 e) et
   le relire avec le revenu d'Azur par la brèche quand (a) sera tranché.

## Tâche 7, seconde partie (09/12) : vérification de La lampe et coût de l'expert (§ 7.7, tâche 7 ; § 4.5 ; décisions 25, 28 et 29 ; J2-43 g)

Point de départ : j2 à e2bb0cb (fin de la première partie de la tâche 7). Portée : la vérification de La lampe seule,
hors campagne, sur les graines 1 à 20, F6 dans les données de base (§ 4.5 : J2-33 privé à 0, J2-15, J2-38, la ligne
« Quand avancer » de J2-41 et la condition de nécessité de F6), les leviers dans l'ordre et les seuls sens écrits
(décision 29), la projection du Choix 59 avant chaque essai ; puis le coût de l'expert reporté sur la table du § 2.1
(J2-43 g). **Verdict : l'essai 1 manque (J2-15, J2-38 et la condition b) ; le levier qui suit est l'échec publié**
(J2-38 et (b) manquent au premier essai, où la hausse de richesse est impossible, et la cause de J2-15 n'a pas de
levier) ; la vérification s'arrête là et revient au directeur. J2-26, ligne Curiosité, n'est pas jouée : aucun essai
n'est retenu. Rien n'est recalé.

### Ce qui est fait

| Point | État | Commit |
|---|---|---|
| Essais d'abord : tests/verif-lampe.test.mjs (17 essais), souche neutre de tools/verif-lampe.mjs | vus en échec (**17 sur 17**), commis avant le code | db711d9 |
| tools/verif-lampe.mjs : données d'un essai, places de F6, partie jouée (sept variantes), branche de J2-15, verdict des cinq lignes, leviers, projection, score de lieu, J2-26 ; ligne de commande | **fait**, 17 sur 17 | 017ffb2 |
| Essai ajouté : F6 révélé au tic de son gisementRevele, avant d'être tenu (graine 9) | vu en échec (**1 sur 1** : l'outil cherchait le numéro 7 du monde) | af34d7b |
| Correctif : evenements() rend les gisements au numéro du lieu (F6 = 6) ; événements pris dès avant le premier tic | **fait**, 18 sur 18 | c5a6a7d |
| Essai 1 (données de base) joué et publié : docs/v2/j2/verif-lampe-e01.jsonl (100 parties), verif-lampe-e01-verdict.jsonl (cinq lignes, coût, levier suivant) | **manqué** : J2-15, J2-38, (b) | 111fc3e |
| Coût de l'expert reporté sur la table du § 2.1 (J2-43 g), mesuré par tools/perf.mjs --expert sur Éveil, Le détour et La lampe | **publié** ci-dessous (Critères) : 13,58 à 40,44 heures-cœur | ce rapport |

### Fichiers et API

- `tools/verif-lampe.mjs` (neuf) :
  - Constantes : `GRAINES_LAMPE` (1 à 20) ; `DONNEES_BASE` = `{ richesse10: 15, pasQuantite: 0, richesseF6: 20, place:
    [10, 43], dureeLampe: 600 }` ; `PLACES_OUEST` (les 16 places du levier 3, région ouest par distance au départ
    décroissante) ; `VARIANTES` (complet, force0, avance0, avance5400 : le Scripté de La lampe, options `curiosite` et
    `avance` ; prive : l'expert à l'horizon 1, Curiosité forcée à 0 ; niche0 à niche2 : l'expert à l'horizon 10,
    Curiosité forcée à 0, 1 et 2) ; `TABLE_SANS_VERIFICATION` = 31,82.
  - `lieuLampe()` ; `distanceChanfrein(dx, dy)` (§ 0) ; `placeValide([x, y])` → `{ tient, manques, segment, F1…F5,
    centre, depart }` (décision 25 : ≥ 20 du segment départ–centre de F3, ≥ 30 de chaque tache F1 à F5) ;
    `regionOuest()` (68 places, (10, 43) au rang 22).
  - `donneesEssai(lieu, donnees)` → le lieu de l'essai (richesse10 de F1, F2, F4 et F5 ; quantités par pas de 10 % ;
    richesse10 et place de F6 ; durée de la lampe) ; RangeError hors des bornes des leviers.
  - `jouerLampe({ graine, variante, donnees, lieu, duree = 7200, fenetre = 1800 })` → une ligne : issue, ticGagne,
    avancement, score de lieu, biomasse, cellules, Curiosité finale, `f6 { ticRevele, ticTenu, distMin }`, ticEtape4,
    `lampe { annonces, interventions }`, `j215` (branche restaurée au tic d'application, sansIntervention, même
    journal, 1 800 tics), `exploratrices { distMin, auReveil }`, empreinteFin, `matiere.ecartMax`, secondes.
  - `verdictLampe(lignes)` → `{ passe, tient { j233, j215, j238, avance0, avance5400, a, b, c }, manques, detail, j215 {
    moyenne, min, max, sansLampe, avecLampe, cause } }` (somme compensée).
  - `prochainEssai(essais, { projection })` → `{ action: 'tenu' | 'essai' | 'echec' | 'directeur', levier, donnees,
    raison }` : leviers 1, 2, 2 bis, 3, Vigilance, échec, directeur (décisions 28 a et 29).
  - `projeter({ joues, prochain, secondesPartie, table })`, `heuresEssai(lignes)`, `scoreLieu(l, fin)` (§ 2.1),
    `nicheCuriosite(lignes)` (J2-26, décision 28 b).
  - Ligne de commande : `nice -n 19 node tools/verif-lampe.mjs --variante v --graines a-b --essai eNN [--richesse10 n]
    [--quantite n] [--richesseF6 n] [--place x,y] [--duree-lampe n] --sortie f.jsonl` ; `--verdict f.jsonl` (code de
    sortie 1 si manqué) ; `--prochain f1.jsonl …` ; `--niches f.jsonl`.
- `tests/verif-lampe.test.mjs` (neuf, 18 essais).
- `docs/v2/j2/verif-lampe-e01.jsonl`, `docs/v2/j2/verif-lampe-e01-verdict.jsonl` (neufs).

Aucun fichier de src/ n'est touché. Aucun état neuf : les essais 14 et 15 jouent chaque variante de l'outil contre
l'automate seul (même empreinte finale, même nombre de tics) ; l'outil joue hors du tic, rien n'est ajouté au tic du
monde, donc aucune allocation par tic. Matière : écart relatif au plus **2,48e-15** sur les 100 parties (≤ 1e-12).

### Essais vus en échec

- À db711d9 (souche neutre) : **17 échecs sur 17** (`timeout 175 nice -n 19 node --test tests/verif-lampe.test.mjs`).
- À af34d7b (essai de la révélation de F6, outil de 017ffb2) : **1 échec sur 18**, l'essai neuf ; à c5a6a7d : 18 sur 18.
- Mutations (copie de travail, restaurée ensuite ; même commande) : seuil de J2-33 à 15 graines, branche de J2-15 sans
  sansIntervention, « Quand avancer » sans les 10 %, (b) compté au tic de l'étape 4 compris, expert absent de la
  variante prive : **1 essai tombe** pour chacune. La mutation « premier essai → échec » supprimé ne fait tomber aucun
  essai : elle est équivalente (le garde « richesse10 déjà à 15 » rend aussi l'échec au premier essai, comme le cahier
  le dit) ; voir Écarts, 4.

### Critères

**Essai 1, données de base** (`DONNEES_BASE` : richesse10 = 15 pour F1, F2, F4 et F5, quantités entières, F6 à (10, 43)
et richesse10 20, lampe de 600 tics ; La lampe seule, hors campagne, graines 1 à 20 ; 100 parties). Projection du
Choix 59 avant l'essai : **32,135** heures-cœur (table écrite 31,82 et l'essai au coût haut de 0,315 ;
`projeter({ prochain: 0.315 })`), sous 40 ; après l'essai, avant le suivant : **32,01** (essai joué 0,096, essai
suivant compté au coût mesuré ; `--prochain`), sous 40.

| Ligne (§ 4.5) | Valeur | Seuil | Verdict | Charge | Commande |
|---|---|---|---|---|---|
| J2-33, novice privé à 0 (expert, horizon 1, Curiosité forcée à 0) | **20 défaites sur 20** (Wilson à 95 % [0,839 ; 1]) | ≥ 16 sur 20 | tient | sous charge, 3,03 ; 3,30 à 8,82 s par partie | `nice -n 19 node tools/verif-lampe.mjs --variante prive --graines 1-10 --essai e01 --sortie …` (puis 11-20) |
| (a) Scripté forcé à 0 (option curiosite : 0) | **perd 20 sur 20** | ≥ 18 | tient | 2,39 ; 2,07 à 6,92 s | `… --variante force0 --graines 1-20 …` |
| (b) Scripté complet : F6 tenu avant l'étape 4 | **0 sur 20** (F6 révélé sur 6 graines, médiane 3 829 ; tenu sur 2, à 4 379 et 4 399, après l'étape 4 au tic 4 199) | ≥ 16 | **manque** | 2,33 ; 2,10 à 7,27 s | `… --variante complet --graines 1-20 …` |
| (c) Novice privé : aucune cellule à 12 cellules ou moins de F6 | **20 sur 20** (plus courte distance 18,2) | ≥ 18 | tient | 3,03 | (parties de J2-33) |
| J2-38 : le Scripté complet gagne avant 6 000 sur chaque graine | **1 sur 20** (graine 7, 5 980) ; 14 victoires, médiane des t_v 6 365, maximum 6 760 ; 6 défaites (2, 12, 13, 19, 20 par la fin datée ; 17, plus de cœur à 5 864) | chaque graine | **manque** | 2,33 | (parties de (b)) |
| J2-41, « Quand avancer », variante du tic 0 (option avance : 0) | **20 sur 20** (aucune victoire) | ≥ 16, perd ou gagne ≥ 10 % plus tard | tient | 2,33 ; 1,95 à 7,15 s | `… --variante avance0 --graines 1-20 …` |
| J2-41, « Quand avancer », variante du tic 5 400 | **20 sur 20** (aucune victoire ; étape 4 au tic 5 399) | ≥ 16 | tient | 2,34 ; 2,29 à 8,08 s | `… --variante avance5400 --graines 1-20 …` |
| J2-15 (branche sans intervention restaurée au tic d'application, 1 800 tics) | **aucune lampe sur 20 graines** : aucune annonce, aucune intervention ; coût non mesurable | au plus 2 graines sans lampe ; moyenne dans [8 %, 12 %] | **manque** (cause : sansLampe) | — | (parties de (b)) |
| Verdict | **manqué** : J2-15, J2-38, (b) | les cinq lignes | — | — | `node tools/verif-lampe.mjs --verdict docs/v2/j2/verif-lampe-e01.jsonl` (code de sortie 1) |
| Levier suivant (décision 29) | **échec** : « j238, b manque au premier essai : la hausse est impossible » | — | arrêt, au directeur | — | `node tools/verif-lampe.mjs --prochain docs/v2/j2/verif-lampe-e01.jsonl` |
| J2-26, ligne Curiosité | **non jouée** (aucun essai retenu) | — | — | — | — |
| Coût de l'essai | **0,0958 heure-cœur** (100 parties, 345 s de calcul) ; moyenne par partie : complet 3,23 s, force0 2,87, avance0 3,31, avance5400 3,37, prive 4,47 | 0,315 au coût haut (§ 2.1) | — | sous charge, 2,33 à 3,03 | somme du champ `secondes` (verdict, `heures`) |
| Matière | au plus **2,48e-15** | ≤ 1e-12 | tient | — | champ `matiere.ecartMax` |

Les cinq variantes tournent trois à la fois au plus (`nice -n 19`, `timeout 175`, 45 à 67 s par lot de 20 ou de 10
parties). La première partie de chaque processus coûte 7 à 9 s (chauffe), d'où les maxima.

**Coût de l'expert (J2-43 g) reporté sur la table du § 2.1.** Une décision de l'expert par pouls (fin datée / 60
décisions par organisme joué), graine 1, 3 exécutions, médiane par décision :

| Lieu | Décisions | Cellules | Moyenne | p99 | Pire | Charge | Commande |
|---|---|---|---|---|---|---|---|
| Éveil | 80 | 40 à 294 | 1,51 ms | 1,88 | 2,75 | sous charge, 2,95 à 3,70 | `nice -n 19 node tools/perf.mjs --expert eveil --executions 3` |
| Le détour | 92 | 23 à 170 | 1,62 ms | 2,17 | 3,27 | sous charge, 2,95 à 3,70 | `… --expert detour …` |
| Premier contact (tâche 4) | 120 | 40 à 324 | 2,07 ms | 2,82 | 2,91 | sous charge, 0,42 à 0,85 | `… --expert contact …` |
| duelMiroir (tâche 4) | 100 | 25 à 486 | 2,36 ms | 3,39 | 3,50 | sous charge, 0,85 à 0,89 | `… --expert duelMiroir …` |
| **La lampe** | 75 | 40 à 102 | **7,18 ms** | 9,22 | 10,29 | sous charge, 2,95 à 3,48 | `… --expert lampe …` |
| La lampe, diagnostic (script du bloc-notes : novice h1 Curiosité 0, graines 1 à 6 ; expert h10 Curiosité 1, graines 1 à 3 ; une exécution) | 74 à 120 | 80 à 118 en moyenne | 6,37 à **8,79 ms** | jusqu'à 14,59 | jusqu'à **19,59** | sous charge, 1,57 à 1,79 | (non commis) |

Report : pour chaque ligne, surcoût = heures de la ligne × part × f, où f = 120 décisions × c / coût d'une partie de
7 200 tics (7,2 s au bas, 10,8 s au haut, § 2.1), c = **3,35 ms au bas** (moyenne des quatre lieux pondérée par leurs
décisions : 80, 92, 120 et 120) et **8,79 ms au haut** (la plus haute moyenne mesurée, La lampe), soit f = 0,0558 et
0,0977 ; la part est le nombre d'organismes joués par l'expert (ou ses variantes : novice, charges fixes, Symbiote,
Prédateur), pondéré par la durée des parties qu'il joue. Le surcoût est un majorant : il suppose que les 15 à 35 % de
la table pour « les automates » ne comptaient pas l'expert, et il ne baisse pas les lignes de Premier contact (× 1,3)
ni du duel (9,6 à 14,4 s).

| Batterie | Part de l'expert | Table, bas | Table, haut | Expert, bas | Expert, haut |
|---|---|---|---|---|---|
| Cadran (expert ; scripté publié) | 0,833 (1 200 000 tics sur 1 440 000) | 0,40 | 0,60 | +0,019 | +0,049 |
| Bandes, novice et expert | 1 | 1,49 | 5,37 | +0,083 | +0,524 |
| Ablation (novice privé) | 1 | 1,42 | 5,11 | +0,079 | +0,499 |
| Ouvrage, expert et charges fixes (l'expert, cran bloqué) | 1 | 0,33 | 1,20 | +0,018 | +0,117 |
| Duel en miroir (deux experts) | 2 | 0,53 | 1,92 | +0,059 | +0,375 |
| Automate à l'écran (Scripté sur observer()) | 0 | 0,75 | 2,69 | 0 | 0 |
| Fourche (l'expert finit le lieu) | 1 | 2,10 | 6,20 | +0,117 | +0,606 |
| Niches des crans | 1 | 0,49 | 0,73 | +0,027 | +0,071 |
| Allèles (expert ; la part scriptée à 300 s comptée à l'expert, majorant) | 1 | 2,25 | 3,37 | +0,126 | +0,329 |
| Rétracter | 1 | 0,12 | 0,18 | +0,007 | +0,018 |
| Croisements de coupe, puits à seuil | 1 | 0,33 | 0,50 | +0,018 | +0,049 |
| Scripté, inerte, chroniques, lampe | 0 | 0,74 | 1,10 | 0 | 0 |
| Aperçus, fantôme local, contact (cas tirés des parties de l'expert, majorant) | 1 | 0,14 | 0,37 | +0,008 | +0,036 |
| Nécessité des notions (J2-41, Scripté) | 0 | 0,23 | 0,35 | 0 | 0 |
| Vérification de La lampe (novice privé : 20 parties sur 105) | 0,19 | 0,21 | 4,41 | +0,002 | +0,082 |
| Vigilance pendant la vérification | 0,19 | 0 | 1,26 | 0 | +0,023 |
| Carnet : campagnes du Symbiote et du Prédateur | 1 | 0,30 | 0,45 | +0,017 | +0,044 |
| Moteurs (Scriptés) | 0 | 0,09 | 0,14 | 0 | 0 |
| Rejeu de non-régression (part moyenne des batteries) | — | 1,03 | 1,54 | +0,050 | +0,121 |
| **Total** | | **13,0** (12,95) | **37,5** | **+0,63 → 13,58** | **+2,94 → 40,44** |

Commande : `node table-expert.mjs 3.35 8.79` (script d'arithmétique du bloc-notes, non commis ; la formule et les
entrées sont celles ci-dessus). Sans la vérification, le haut passe de 31,82 à **34,66** ; la projection du Choix 59
avant l'essai 2, refaite sur ce haut, vaudrait **34,85** heures-cœur (34,66 + 0,096 + 0,096), sous 40. Le haut total
(40,44) dépasse le plafond de 40 de 0,44 : voir Au directeur, 3.

### npm test et npm run verifier

Même méthode que les tâches précédentes (`git archive <sha> | tar -x`, 48 tranches par rang de fichier modulo 48, trois
à la fois, `timeout 175 nice -n 19 node --test --test-reporter=tap`, échecs = lignes `^not ok` sans numéro, triées).

- **Avant** (e2bb0cb, sous charge 1,14 à 7,26) : **1 292 essais, 1 286 réussis, 6 échecs**, 0 sauté, 0 à faire,
  0 annulé ; tranches de 4 à 147 s.
- **Après** (111fc3e, le dernier commit avant ce rapport ; le commit du rapport ne touche que lot-l.md ; sous charge
  1,00 à 5,41) : **1 310 essais, 1 304 réussis, 6 échecs**, 0 sauté, 0 à faire, 0 annulé ; tranches de 4 à 137 s. Les
  18 essais de plus sont ceux de tests/verif-lampe.test.mjs, verts.
- Liste des échecs **identique nom pour nom** (`diff` vide) : les 6 de la dette nommée (coupe de tronc contournée, coupe
  d'une vraie boucle, exploration clairsemée, famine graines 1 à 5, famine graines 1 à 20, trésor à deux nutriments).
  Aucun échec ajouté.

`npm run verifier` (à 111fc3e) : « vérification : 174 fichiers, syntaxe correcte ».

### Écarts

1. **Fichiers en plus** : tools/verif-lampe.mjs, tests/verif-lampe.test.mjs et les deux relevés
   docs/v2/j2/verif-lampe-e01*.jsonl ne sont pas dans la liste des fichiers du § 7.7 ; la tâche demande des essais
   « publiés » sans nommer d'outil. tools/arene.mjs n'est pas touché (sa tâche est la 8).
2. **(c), distance** : « aucune cellule du novice privé ne passe à 12 cellules ou moins de F6 » est lu à la distance du
   § 0 (chanfrein (5·max + 2·min)/5) entre chaque cellule vivante et le centre de F6, relevée à chaque tic.
3. **« Quand avancer »** (décision 26 c) : sur une graine où le Scripté complet perd, la variante ne tient la ligne que si
   elle perd aussi (aucun t_v à comparer) ; J2-33 privé est jugé à 16 sur 20 sans D13 (les 20 graines de vérification
   sont le plan de la décision 25) ; les parties s'arrêtent à l'issue, sauf la fenêtre de 1 800 tics de J2-15 après
   l'application, et la pioche du Scripté prend la carte 0.
4. **Mutation équivalente** : l'essai « premier essai → échec » ne distingue pas les deux chemins qui mènent à l'échec
   (le cas du premier essai et la hausse au-delà de 15) ; aucun essai n'est ajouté après le code.
5. **Projection** : faite avec la table écrite (31,82), le coût mesuré d'une partie (3,23 s, sous la valeur haute
   de 10,8 s, ne la baisse pas) et l'essai joué ; le report du coût de l'expert, fait après l'essai comme la tâche
   l'ordonne, la porterait à 34,85 (voir Critères), toujours sous 40.

### Au directeur

1. **La lampe ne tombe jamais** (J2-15 manque par 20 graines sans lampe sur 20 ; aucune annonce dans aucune des 100
   parties de l'essai 1). Mesure (script de diagnostic du bloc-notes, non commis ; Scripté complet, graines 1 à 12,
   points relevés à chaque fin de ronde) : le joueur n'a que 99 à 178 cellules aux fins de ronde, d'où `part` =
   floor(100·n / (12·max(tous, refLieu = 2000))) = 0 ; l'extraction d'une ronde vaut 204 à 446 S, sous les 750 qui
   donnent un point, d'où 0 ; les points vont donc 8 (vigilanceDepart de lampe.json) → 4 → 2 → 1 et n'atteignent jamais
   le seuil de 6. La chronique du § 4.5 supposait une part visible de 24 % (2 points), soit environ 480 cellules à la fin
   de la première ronde ; le Scripté en a quatre fois moins. Aucun levier de la décision 29 ne touche l'observateur, et
   le repli Vigilance ne joue que si J2-15 manque seule. Proposition : trancher l'une de ces données de La lampe, puis
   rejouer l'essai 1 : refLieu de 2000 à 300 pour La lampe (part = floor(n/36) = 2 à 4 points pour 99 à 178 cellules,
   donc 6 points dès la première fin de ronde) ; ou vigilanceDepart de 8 à 12 (annonce à la première fin de ronde,
   1 799, lampe posée à 3 599, comme dans l'essai 17 de tests/verif-lampe.test.mjs, mais sans lien avec le jeu du
   joueur). Ma préférence va à refLieu, qui garde le sens de la chronique (la lampe répond à la taille visible du
   joueur). Ces deux chiffres sont calculés sur les relevés, non joués.
2. **J2-38 et (b) manquent au premier essai** : le Scripté complet gagne 14 graines sur 20, une seule avant 6 000
   (graine 7, 5 980 ; médiane des t_v 6 365, maximum 6 760) ; F6 n'est tenu avant l'étape 4 (tic 4 199) sur aucune
   graine (seuil 16) : il est révélé sur 6 graines (médiane 3 829) et tenu sur 2 (4 379 et 4 399, après l'étape 4).
   Au tic de la révélation, l'exploratrice la plus proche du centre de F6 est à 12,8 à 13,2 cellules (blocs 17 ou
   25) : la révélation se fait à la limite de la portée ; sur les 14 graines où F6 reste caché, les exploratrices ne
   passent jamais à moins de 14,2 à 24 cellules de son centre. La décision 29 ne laisse que l'échec publié : la hausse de
   richesse10 est impossible depuis 15, et le levier 2 bis (F6 plus riche) ne joue qu'avec (a). Proposition : (i)
   ouvrir le levier 3 (place de F6, région ouest, plus près du départ) aussi pour (b), puisque (b) manque par la
   distance des exploratrices et non par la richesse ; (ii) ou décaler l'étape 4 du Scripté de La lampe à la ronde
   suivante pour qu'elle suive la prise de F6 ; (iii) pour J2-38, l'absence de lampe n'en est pas la cause (sans
   lampe, le joueur n'est pas freiné) : la richesse de base ne suffit pas à gagner avant 6 000 ; rejouer J2-38 après
   l'arbitrage de 1 et de (i) avant tout autre levier.
3. **Coût de l'expert : La lampe est trois fois plus chère que les autres lieux, et le haut de la table passe 40** :
   une décision y coûte 7,18 ms en moyenne (perf.mjs, graine 1) et jusqu'à 8,79 ms (diagnostic), pire 19,59 ms, pour
   un corps de 40 à 174 cellules, contre 1,51 à 2,36 ms ailleurs (Éveil, Le détour, Premier contact, duelMiroir), sous
   charge. Le seuil de J2-43 g (≤ 5 ms en moyenne, ≤ 20 ms au pire) se juge sur Premier contact et duelMiroir et y
   tient sous charge ; La lampe le dépasserait en moyenne. Reportée sur la table du § 2.1, la décision ajoute 0,63
   heure-cœur au bas (13,58) et 2,94 au haut (**40,44**, au-dessus du plafond de 40 du Choix 59 ; 34,66 sans la
   vérification). Le haut est un majorant (coût de La lampe pour tous les lieux, parties au coût haut du cahier alors
   que la partie mesurée de La lampe coûte 3,2 à 4,5 s). Proposition : (i) chercher avant les batteries ce qui coûte
   dans la décision de l'expert à La lampe (pistes non mesurées : La lampe est le seul lieu où la rangée Curiosité
   existe, et elle a six gisements dont un caché) et le ramener vers 2 ms, puis rejouer J2-43 g sur La lampe dans la fenêtre P12 ; (ii)
   en attendant, garder la règle d'arrêt du Choix 59 telle quelle : la projection avant chaque essai (34,85 avant
   l'essai 2 avec ce report) reste sous 40, et la reprojection de J2-43 e sur le tic mesuré devrait baisser la table (la partie mesurée coûte moins que le
   bas du cahier).
4. **Coût d'une partie de La lampe plus bas que le cahier** : 3,23 s en moyenne pour le Scripté complet (2,10 à 7,27 s,
   la première partie de chaque processus portant la chauffe), 4,47 s pour le novice privé, sous charge, contre 7,2 à
   10,8 s au § 2.1. La projection du Choix 59 garde la table écrite (l'outil ne la baisse jamais). Proposition : que la
   reprojection de J2-43 e (dette datée) remplace la table sur le tic mesuré avant la première nuit.
5. **J2-26, ligne Curiosité, n'est pas jouée** : elle ne se joue que sur l'essai retenu, et il n'y en a pas.
   Proposition : la jouer (`--variante niche0|niche1|niche2`, puis `--niches`) sur l'essai que retiendra l'arbitrage
   de 1 et 2.

## Tâche 7, troisième partie (09/12, soir) : décisions 75 à 82 (§ 0.16 et § 0.17), travail en solo

Point de départ : j2 à fb7d54c (contre-épreuve du lot L). Portée : les décisions 75, 76, 77 (a, b), 79, 80, puis les
mesures qui ont mené aux décisions 81 et 82. Le travail s'est fait sans équipe d'agents, à la demande du coordinateur.
**Verdict : aucun des trois lieux qui suivent Éveil n'est jouable au sens de J2-38.** Premier contact et Le détour
entrent à la dette nommée comme bloquants du J2 (décision 81), La lampe les rejoint (décision 82), et une passe de
conception du Scripté est ouverte.

### Ce qui est fait

| Pièce | État | Commits |
|---|---|---|
| Décision 75 : coupe de la brèche quelle que soit la classe du lien (expert, étape 4 du Scripté), Morsure qui compte son pas vers la merci, prix d'une fois du novice | essais d'abord vus en échec, puis code | b0fd7fc, b9d561c |
| Décision 76 : refLieu de La lampe à 300 ; levier 3 ouvert pour (b) ; journaux de La lampe réenregistrés | essais d'abord, donnée, outil, journaux | 1fd4085, e0b280c, 175ed06, 6470b92, 7f11849 |
| Décision 79 (a, b, c) : brèche à 2 cellules ; étape 2 bis du Scripté (bouche de la brèche) ; candidat « appeler la brèche » de l'expert | essais d'abord vus en échec, puis code | ed728ef, ca63ed1 |
| Décision 77 (a) : J2-01 d, assertion différentielle (r0 = 0 contre le point adopté), vue en échec sous R = 0 dans une copie jetable | fait | c65e9fc |
| Décision 77 (b) : graineDuLieu = hache(rang, hache(graine, SEL_LIEU)) ; aucune collision sur 1 000 graines × 4 rangs ; journaux des campagnes 1 à 3 réenregistrés | essai d'abord vu en échec, puis code | 4812ebb, dfab7cb |
| Décision 79 (d) : vérification de la décision 21 et J2-38 du Scripté rejoués, critères inchangés | **manqués**, relevés publiés (docs/v2/j2/verif-contact-d79-expert.jsonl, -novice.jsonl, -scripte.jsonl) ; journaux de Premier contact réenregistrés | 4812ebb, 22ff26e |
| Décision 80 : échelle de La lampe sans arrêt du directeur | 10 essais joués, arrêtée au directeur sur une projection faussée (décision 82) ; essais publiés (verif-lampe-d76-e01.jsonl à -e10.jsonl, verif-lampe-d76-echelle.log) | ce commit |
| J2-38 mesuré sur les graines 1 à 10 d'Éveil et du Détour (jamais fait au-delà de la graine 1 pour Le détour) | Éveil 10 sur 10 ; Le détour **1 sur 10** | mesure, publiée ici |
| Décision 77 (c) à (h) | non commencés | — |

### Mesures

**Premier contact après la décision 79** (j2 à ca63ed1) :

| Joueur | Graines | Victoires | Coupes de la brèche | Mercis |
|---|---|---|---|---|
| expert (H = 10) | 1 à 5 | 1, 3, 4 (4 910, 4 920, 6 000), toutes par l'extinction d'Azur | 0 | 3 (extinction) |
| novice (H = 1) | 1 à 5 | 1 (coupe 2 160, merci 2 621, victoire 2 640), 3 (extinction, 5 240) | 1 | 2 |
| Scripté (J2-38) | 1 à 10 | 1 (4 800), 7 (3 360), 9 (4 260), chaque fois après la coupe de la brèche (4 680, 3 180, 2 040) | 4 | 3 |

Le Scripté perd les graines 2, 4, 6, 8 et 10 par plus de cœur ou plus de cellule (0 à 9 cellules à la fin) et les
graines 3 et 5 à la fin datée. L'approche de la décision 79 sert (les trois victoires suivent une coupe) mais ne suffit
pas. Diagnostic de la graine 2 (scripts du bloc-notes, diag/economie.mjs) : le joueur ne mange que F0 (299 S, vide à
1 500) ; l'Appel d'étendue du tic 0 va au centre de la tache de F1, à 4 cellules du gisement, que le corps ne touche
pas ; l'étape 2 ne vise que F2, si bien que F1 n'est jamais appelé en gisement ; Azur prend F2 à 1 200 sur les 10
graines ; le joueur fond de 114 à 25 cellules sans être mordu.

**Le détour, J2-38, graines 1 à 10** : gagné sur la graine 1 seule (5 510) ; perdu à 3 600 (objectifManque) sur les
graines 2 à 9, par plus de cœur sur la 10. F3 se révèle entre 3 277 et 3 523 sur les graines 2, 3, 4, 6, 8 et 10 (2 337
sur la graine 1), trop tard pour être tenu à 3 600 ; sur les graines 5 et 7 il se révèle plus tôt (2 102, 1 712) mais le
corps, étiré autour de la roche, reste à 110 à 180 cellules et ne le tient pas. Sur la graine 1, un jeton rappelle F2,
déjà touché mais non tenu, à chaque pouls de 1 140 à 3 000 : la victoire de la graine 1 tient en partie à ce jeton
immobilisé, qui laisse la croissance aller vers F3.

**Campagnes 1 à 3** (graine des lieux corrigée) : Éveil gagné, Le détour perdu dans les trois. La collision de l'ancienne
graine cachait ce défaut : la campagne 1 rejouait le Détour de la graine 1, le seul qui se gagne.

**La lampe** (échelle de la décision 80, Scripté complet, 20 graines par essai) :

| Essai | F6 | Victoires | Avant 6 000 | (b) F6 tenu avant l'étape 4 | J2-15, coût moyen | Partie (s) |
|---|---|---|---|---|---|---|
| e01 | (10, 43), base | 1 | 0 | 2 | 1,83 % | 10,4 |
| e02 à e08 | (6, 45) à (7, 42) | 1 | 0 | 0 ou 1 | 1,77 à 1,79 % | 6,0 à 7,6 |
| e09 | (8, 44) | 0 | 0 | 0 | 1,78 % | 6,7 |
| e10 | (7, 41) | 0 | 0 | 1 | 1,80 % | **15,7** |

J2-33 privé, (a), (c) et « Quand avancer » tiennent à chaque essai. La lampe tombe désormais (refLieu 300). L'échelle
s'arrête au directeur après e10 sur la règle du Choix 59 (projection 48,6 heures-cœur), mais le coût de e10 est faussé
par mes propres diagnostics lancés en même temps (décision 82 c).

**Essais de conception en copie jetable** (rien dans le dépôt ; décision 81 b, étape 2) :
- Le détour, V1 (une tache petite n'est jamais appelée ; le jeton reste libre) : la première fenêtre tient sur 5 graines
  sur 10 (contre 1), mais toutes perdent à 5 400 : le second prélèvement coupe le chemin du cœur vers F3. V2 (V1 et un
  Appel qui double le chemin au symétrique de la zone annoncée) : aucun changement, la zone marquée est près du cœur.
- Premier contact, C1 (le jeton revenu va au gisement révélé non tenu le plus riche, F1 compris) : F1 est atteint sur les
  10 graines ; 3 victoires. C2 (C1, et quand Azur tient F2, les épingles posées sur F2 sont levées et l'approche de la
  brèche part tout de suite) : la brèche est coupée sur 7 graines, 3 victoires ; les autres finissent à la fin datée,
  le joueur fondu à 30 à 50 cellules : avec F0 et F1 seuls, son économie ne porte pas la suite (entrer, mordre jusqu'à
  la merci).

### npm test et npm run verifier

Avant (fb7d54c) : 1 311 essais, 6 échecs, la dette nommée. Après (22ff26e, sous charge) : **1 320 essais, 6 échecs**,
exactement la dette nommée (coupe de tronc contournée, coupe d'une vraie boucle, exploration clairsemée, famine 1-5 et
1-20, trésor à deux nutriments). npm run verifier : 174 fichiers, syntaxe correcte. Un vert de npm test ne dit rien de
J2-38 au-delà de la graine 1 : les journaux J2-45 ne portent que les graines 1 à 3, et l'essai J2-38 de journaux-j2 que
la graine 1.

### Écarts

1. Essai de l'étape 2 bis (décision 79 b) corrigé après le code : il attendait aucun Appel quand F2 n'est pas tenu, or
   l'étape 2 y appelle F2 ; l'essai n'affirme plus que l'absence d'Appel sur la bouche.
2. Le premier commit des essais de la décision 76 a été amendé avant le push (l'assertion commune de refLieu manquait).
3. Le détour n'avait été mesuré que sur la graine 1 alors que J2-38 porte les graines 1 à 10 et que la tâche 6 avait vu
   les graines 2 et 3 perdues : faute de pilotage, notée à la décision 81.
4. L'essai 10 de La lampe a tourné sous la charge de mes diagnostics : coût faussé, arrêt de l'échelle non probant
   (décision 82).

### Au directeur

Tranché aux décisions 81 et 82. La passe de conception continue : un Scripté qui tienne l'économie dans les trois
lieux (gisements révélés appelés en gisement, épingles levées quand la cible est prise ou hors d'atteinte, pas de tache
petite), puis, si J2-38 manque encore, les données d'un lieu à la fois (Premier contact : place de F2 et économie de la
maison d'Azur ; Le détour : chemin de F3 au second prélèvement).

## Tâche 7, quatrième partie (09/12, nuit) : passe de conception du Scripté (décision 81 b), décision 83 (§ 0.18)

### Ce qui est fait

- La lampe, deux défauts du Scripté trouvés et corrigés, essais d'abord (3088eef, puis le code) :
  - l'étape 4 retenait la fin la plus lointaine des lampes vues ; une lampe annoncée à chaque ronde la repousse, l'étape
    ne se jouait jamais ; elle se joue maintenant à la fin de la première lampe vue (le texte de l'étape le disait déjà) ;
  - l'étape 2 rappelait à chaque pouls un gisement atteint mais pas tenu (F1, 31 fois sur la graine 1) ; un gisement
    appelé n'est plus rappelé avant 600 tics.
- Le détour et Premier contact : variantes du Scripté et des données essayées en copies jetables du dépôt (aucun
  changement au dépôt) ; résultats ci-dessous.

### Mesures

Graines 1 à 10, J2-38, Scripté du dépôt ou de la copie nommée.

| Lieu | Essai | Victoires | Remarque |
|---|---|---|---|
| La lampe | dépôt avant la décision 83 | 0 ou 1 sur 20 (échelle, décision 82) | jamais avant 6 000 |
| La lampe | étape 4 corrigée | 3 (6 150 à 6 940) | |
| La lampe | étapes 4 et 2 corrigées (dépôt) | 4 (2, 5, 9, 10 ; 6 030 à 6 250) | aucune avant 6 000 : J2-38 manque |
| La lampe | + seconde tache moyenne au lieu de la petite | 2 (5 160, 5 650) | plus mauvais, non retenu |
| Le détour | 12 variantes du Scripté | 3 au mieux | voir le diagnostic |
| Premier contact | F2 en (49, 57), Scripté corrigé à l'essai | 9 | décision 21 manquée : l'expert coupe 1 fois sur 5, toutes ses victoires sont des extinctions |
| Premier contact | F2 en (47, 57) | 9 | l'expert coupe 2 fois sur 5 |
| Premier contact | F2 en (49, 57), maison d'Azur à 55 S par cellule | 1 | l'expert ne gagne aucune graine |

Diagnostic du Détour, sur les cartes du corps aux tics 3 590 et 5 390 (graines 1, 3, 5, 9) : le corps pousse en
filaments d'une cellule ; la zone du scalpel (3 cellules de la chaîne du Tronc ou du Pont de plus fort flux) tranche le
filament ; la cicatrice (rayon 3, 360 tics) couvre toute la fenêtre de 120 tics ; un Appel d'étendue posé à moins de 2 ou
3 cellules du corps est atteint aussitôt sans pousser, donc le Scripté ne bâtit pas de second chemin parallèle à la zone,
et un second bras par l'autre face de la roche n'atteint pas F3 en 1 800 tics. Variantes essayées : second bras au coin
bas de la roche quand F3 est tenu, à la première annonce, ou dès le tic 0 ; second bras en trois étapes le long de la
face ; détour local à 5 ou 6 cellules de la zone ; chemin le moins coûteux du cœur à F3 qui évite la zone (et son
voisinage de 2), en étapes de 6 cellules ; cran Franc dès le tic 0 ; garde contre les Appels vains. Le cran Franc dès le
tic 0 fait passer la première fenêtre sur 6 graines sur 10, mais la seconde coupe tranche toujours.

### Écarts

1. Les essais du Détour se sont faits sur une seule copie modifiée de variante en variante (sauvegardes .v4 à .v11 dans
   la copie), pas en copies séparées : chaque variante cumule les précédentes sauf mention ; les résultats ne sont pas
   indépendants.
2. Les essais ont tourné jusqu'à 6 processus sur 4 cœurs : sans effet sur les issues (logique déterministe), mais aucune
   durée n'est à lire dans ces essais.

### Au directeur

Tranché à la décision 83 : la passe du Scripté ne suffit pas, les trois lieux passent en refonte mesurée, un à la fois
(La lampe, Premier contact, Le détour), en partant d'un relevé de ce que le corps fait vraiment sur chaque carte.

## Tâche 7, cinquième partie (09/12, soir) : refonte de La lampe, restes de la décision 77

Travail en solo. Décisions 82 (c), 84 (cahier, § 0.19) et 77 (c) à (h).

### Restes de la décision 77

| Point | Fait | Essai d'abord, puis code |
|---|---|---|
| (c) score d'un lieu non gagné borné à 0,999 (`scoreLieu`, tools/verif-lampe.mjs ; l'arène n'a pas de score de lieu) | **fait** | verif-lampe.test.mjs, « score de lieu » |
| (d) champ 24 : l'épingle de Morsure d'une rivale (type 5) sous le genre 4 ; champ 14 : cible 1 000 pour les types 2 à 5 ; trame.md : cible du champ 14, champ 21 avec paroi^e | **fait** | trame-j2.test.mjs, deux essais « décision 77 (d) » |
| (e) fin datée à 6 000 de l'Ouvrage (partie.js, `FIN_OUVRAGE`) | **fait** | partie.test.mjs, « décision 77 (e) » |
| (f) grandeurs.rivales : `vues` (cellules révélées au joueur, comme le champ 23) ; J2-51 compare l'écran à `vues` ; le bras rapporté au J3 | **fait** | grandeurs.test.mjs (l'essai des rivales gagne le champ `vues` ; essai neuf « décision 77 (f) ») |
| (g) [Rejouer l'acte] par `creerCampagne({ graine: graine + 1, lieux })` | à la page (C2), rien dans le module | — |
| (h) lentilles.js : une Fragilité −1 n'écrit rien | **fait** | lentilles-j2.test.mjs, « décision 77 (h) » |

Vus en échec avant le code : (c) 1 contre 0,999 ; (d) genre 5 contre 4, cible 0 contre 1 000 ; (e) fin −1 contre 6 000 ;
(f) `vues` absent ; (h) « Fragilité −1,00 » écrit. Après le code : trame-j2, trame, lecteur-j2, observer-j2,
branchements 48 sur 48 ; hud-j2, hud, observer, vue-ecran, automate-ecran-j2 46 sur 46 ; partie et objectifs 34 sur 34 ;
grandeurs 19 sur 19 ; lentilles-j2 et lentilles 14 sur 14.

### Décision 82 (c) : garde-fou du coût

`projeter({ …, secondesAvant })` lève « coût faussé » quand le coût par partie du Scripté complet dépasse le double de la
médiane des essais d'avant ; `--prochain` lui passe le coût de chaque essai joué. Essai d'abord (vu en échec : aucune
levée), puis code : verif-lampe.test.mjs 20 sur 20.

### Relevé de La lampe et F3 (décision 84 a)

Copies jetables du dépôt (scratchpad, `essai-lampe.sh`), Scripté de la décision 83, graines 1 à 10, une donnée à la fois.

| Données | Victoires | Tics de victoire | Lecture |
|---|---|---|---|
| F3 en (57, 100) (dépôt à b9298e4) | 4 | 6 030 à 6 250 | aucune avant 6 000 |
| F3 en (57, 88) | 7 avant 6 000 | | |
| F3 en (57, 84) | 8 | 4 780 à 5 740 | graines 2 et 3 perdues : la pointe d'un filament touche F3 (4 à 5 cellules, 8 exigées), le cœur affamé à 50 cellules ; le second jeton part vers F5 (91 S) |
| F3 en (57, 84), F2 en (54, 58) | 9 | 4 780 à 6 930 | graine 6 perdue, graine 3 après 6 000 ; non retenu |
| **F3 en (57, 80)** | **10** | **4 800 à 5 780** | retenu |

Carte de la graine 2 à F3 en (57, 84), tic 6 600 (outil diag/x-zoom.mjs) : 102 cellules en filaments d'une cellule, du
départ à F1 (40, 40) puis jusqu'à F3 ; F2 (74, 62) jamais touché (révélé à 5 993).

Vérification du § 4.5 à F3 en (57, 80), graines 1 à 20, cinq variantes (avant l'échelle, sous charge d'autres calculs :
les issues sont justes, pas les durées) : J2-38 17 sur 20 (médiane 5 080, au plus 5 780) ; J2-33 privé 20 perdues sur 20 ;
(c) 20 sur 20 ; « Quand avancer » 0 : 17 tenues, 5 400 : 19 ; **(a) 17 perdues sur 20 (18 exigées)** ; **(b) F6 tenu sur
0 graine (révélé sur 4)** ; **J2-15 : coût moyen −1,7 % (de −29 % à +7 %), cause « bas »**.

Fichiers du dépôt : `src/logique/lieux/lampe.json` (F3 y = 80) ; `tools/verif-lampe.mjs` (centres F1 à F5 lus dans
lampe.json) ; `tests/donnees-lieux.test.mjs` et `tests/verif-lampe.test.mjs` (refondés en citant l'ancienne forme) ;
`tests/donnees/j2-lampe-g1.json` à `-g3.json` réenregistrés (gagnés à 5 780, 5 500, 5 060 ; matière ≤ 1,6e-15) ;
journaux-j2.test.mjs 6 sur 6.

### Échelle (décision 84 b)

Copie du dépôt à l'instant du lancement (scratchpad/echelle84), seule sur la machine, trois processus par variante ;
essais publiés en docs/v2/j2/verif-lampe-d84-e01.jsonl à -e06.jsonl et verif-lampe-d84-echelle.log.

| Essai | Donnée | J2-38 | (a) | (b) | J2-15 | Heures-cœur |
|---|---|---|---|---|---|---|
| 1 | données de base, richesse10 de F6 20 | 17 | 17 | 0 (révélé 4) | −1,7 % bas | 0,103 |
| 2 à 6 | richesse10 de F6 21 à 25 (levier 2 bis) | 17 | 17 | 0 | −1,7 % bas | 0,095 à 0,109 |

Issues identiques d'un essai à l'autre : F6 n'est jamais atteint, sa richesse ne change rien. J2-33 privé, (c),
« Quand avancer » tiennent. Fin : échec, levier 2 bis épuisé ; le levier 3 ne joue pas ((c) tient). Projection du Choix 59
à 32,5 heures-cœur, coût par partie 4,0 à 5,0 s (garde-fou 82 c jamais déclenché).

### Sondes de la règle de la lampe (décision 84 c)

Copies jetables du dépôt (scratchpad : `essai-fu.sh`, `essai-kl.sh`, `essai-preavis.sh`, `essai-cible.sh`,
`essai-ckl.sh`, `essai-live.sh`, `essai-rendre.sh`), Scripté complet, graines 1 à 20, une règle à la fois.

| Lampe | J2-38 sur 20 (graines 1 à 10) | J2-15 moyen (min, max) |
|---|---|---|
| écrite : entretien × 4, octants de l'annonce | 17 (10) | −1,7 % (−29 %, +7 %) |
| entretien × 8 | 16 | −0,3 % |
| entretien × 16 | 16 | 0,4 % |
| paire d'octants choisie à la chute (cœur de l'annonce) | 16 (10) | 0,4 % |
| la même, centre au cœur de la chute | 16 (10) | 0,6 % |
| la même, entretien × 16 | 15 (10) | 3,0 % |
| la même, entretien × 25,5 | 14 (9) | 2,3 % |
| absorption coupée sous la lampe | 16 | 0,5 % |
| absorption × 0,5 | 16 | −0,1 % |
| préavis 300 tics | non probant : la chute ne se lit qu'en fin de ronde, aucune lampe ne tombe | |
| absorption coupée, octants choisis à la chute, centre de la chute | 13 (7) | 12,5 % |
| absorption coupée, octants choisis à la chute, centre de l'annonce | 15 (8) | 11,1 % |
| **absorption coupée, octants qui suivent la ronde en cours (centre de l'annonce)** | **14 (7)** | **9,8 % (−14 %, +34 %)** |
| la même, Scripté qui rappelle à chaque changement de secteurs | 9 (5) | 13,4 % |
| la même, Scripté qui rend les structures éclairées | 10 (6) | 6,3 % (branches faussées par les Rétracter rejoués) |

Lecture : l'entretien des 25 à 50 cellules éclairées pèse moins de 1 % du revenu d'une ronde (300 à 400 S), même
multiplié par 25, et le Scripté a quitté les secteurs annoncés quand la lampe tombe. Seule une lampe qui affame mord ;
elle coûte alors au Scripté 2 à 3 graines sur 10, et ni rappeler plus souvent ni Rétracter ne le rattrape.

Contre-épreuve de J2-38 sur la lampe écrite, par le harnais du dépôt (`jouerScripte`, tools/automates/scriptes.mjs, autre
chemin que verif-lampe.mjs) : graines 1 à 10 gagnées aux tics 5 780, 5 500, 5 060, 5 030, 4 890, 4 870, 4 800, 5 760,
5 130 et 5 240, les mêmes que la vérification.

Décision 85 (cahier, § 0.20) : La lampe est jouable au sens de J2-38 sans son défi ; J2-15, (a), (b) et J2-38 sur 20
graines entrent à la dette nommée ; la lampe qui affame est publiée comme candidate, non adoptée, pour la passe de
conception de l'acte I (au plus tard au J3). Suite : Premier contact.

## Tâche 7, sixième partie (09/12, nuit) : Premier contact, relevé

Copies jetables du dépôt à 33d9ba6 (scratchpad : `essai-contact2.sh X P`, `grille-contact.sh`, `azur-seule.mjs`), F2 en
(X, 57) et la réserve d'Azur (F3, parCellule) à P S par cellule. Scripté graines 1 à 10 ; vérification de la décision 21
(verif-contact.mjs, expert et novice, graines 1 à 5).

| F2 x | Azur P | Scripté gagne (sur 10) | Expert : coupes, mercis (extinctions) | Novice : coupes, mercis |
|---|---|---|---|---|
| 49 | 23 | **9** (graine 7 perdue, 4 925 à 5 110) | 1, 5 (5) | 3, 4 |
| 49 | 30 | 7 | 0, 5 (5) | 3, 4 |
| 49 | 40 | 4 | 1, 5 (5) | 4, 3 |
| 51 | 23 | 5 | 2, 3 | 3, 5 |
| 51 | 30 | 3 | 0, 3 | 1, 5 |
| 51 | 40 | 0 | 0, 2 | 1, 4 |
| 53 | 23 | 4 | | |
| 49 | 80 et 120 | 0 (fin datée) | 2, 0 | 2, 1 |

Lecture :
- Azur seule (joueur sans commande, graines 1 et 2) : sa réserve de 299 S s'épuise, son cœur quitte l'anneau (migration
  de faim, (88, 57) puis (76, 57) ou (72, 53)) et elle s'éteint d'elle-même entre 5 400 et 7 200 tics. Aux réserves de
  23 à 40 S, toutes les victoires de l'expert sont des extinctions, sans coupe : la coupe de la brèche n'est presque jamais
  candidate (0 décision sur 5 graines sur 4 à P 23), parce que le joueur n'approche jamais la brèche, et rien ne l'y
  pousse puisqu'Azur meurt seule.
- Azur qui dure (P 80 ou plus, résultats identiques à 80 et 120 : la quantité ne limite plus) : personne ne gagne. La
  merci demande que le joueur presse une voisine du cœur d'Azur six pas de contact de suite (traiter.js), donc qu'il passe
  la brèche et l'emporte dans l'anneau ; aucun automate n'y arrive (expert 0 merci sur 5, Scripté 0 sur 10).
- La graine 7 perdue à P 23 : Azur prend F2 avant le joueur ; le corps du joueur fond (99 cellules au plus) pendant
  qu'Azur extrait F2.

Le lieu n'a donc pas de réglage de données où le combat décide : Azur faible meurt seule, Azur forte ne peut être mise à
merci. La suite est une passe de conception du combat de Premier contact (la merci, l'anneau, la brèche), mesurée.

### Premier contact, géométrie : l'anneau d'Azur rapproché

Copies jetables (scratchpad : `essai-geo.sh D X P`, `essai-entree.sh`) : l'anneau d'Azur (centre, brèche de l'anneau et de
l'objectif, départ d'Azur, F3, et les constantes COEUR_AZUR et BRECHE du Scripté) déplacé de D cellules vers l'ouest ;
réserve d'Azur 23 S. Scripté, graines 1 à 10.

| D | F2 x | Scripté gagne | Défaites |
|---|---|---|---|
| 0 (F2 déplacé seul) | 49 | 9 | 1 plus de cellule (Azur prend F2) |
| 4 | 49 | 6 | 2 cœur tué, 2 fin datée |
| 6 | 49 | 4 | 1 plus de cellule, 1 cœur tué, 4 fin datée |
| 4 | 53 | 2 | 2 plus de cellule, 6 fin datée |
| 6 | 53 | 4 | 3 plus de cellule ou de cœur, 3 fin datée |
| 8 | 57 | 1 | 5 plus de cellule, 1 cœur tué, 3 fin datée |
| 12 | 57 | 1 | 5 cœur tué, 1 plus de cellule, 3 fin datée |
| 12 (réserve 40) | 57 | 0 | |
| 12 (réserve 40) | 49 | 1 | |

À D = 12 (F2 en 57, réserve 23), expert : 1 merci (par extinction) sur 5, 0 coupe ; novice : 2 coupes, 0 merci. Azur
sans la notion de Morsure : mêmes issues aux mêmes tics (le cœur du joueur meurt du contact, pas d'une Morsure ni d'un
Dévorer). Un Scripté qui entre par la brèche quand il n'y a rien à couper (anneau à sa place, réserve 80) : mêmes
issues, ses deux jetons ne se libèrent jamais (épingle de la bouche jamais atteinte).

Lecture : plus le combat est proche, plus Azur gagne ; aucun point ne fait décider le combat en faveur d'un joueur de
référence. Le levier n'est plus dans les données : il est dans la manière dont les automates du joueur se battent (aucun
ne presse le cœur d'Azur), ou dans l'équilibre du contact au cœur.

### Premier contact, la merci par le siège (piste)

Copies jetables (scratchpad : `essai-geo2.sh D X P V`, variable AZ = siege, siege2, siege3). Une seule règle essayée,
la merci (traiter.js, evaluerMercis) : en plus de la pression au cœur, un cœur d'Azur compte vers la merci du joueur
quand la brèche est coupée (brecheC à 1) et qu'aucune cellule d'Azur n'est sur un gisement qui a encore de la matière
(« coupée de tout gisement ») ; mêmes 6 pas, même durée. siege2 : l'estimateur de l'expert (estimerRivale) compte cette
merci quand la coupe ou l'approche de la brèche pose C et qu'Azur n'est pas nourrie. siege3 : en plus, le Scripté
n'appelle plus F2 plus d'une fois par 600 tics s'il n'est pas tenu ; il appelle alors le gisement révélé le plus riche.

| Essai | F2 x, réserve | Scripté gagne | Victoires du Scripté (tics) | Expert coupes, mercis | Novice coupes, mercis |
|---|---|---|---|---|---|
| sans siège | 49, 23 | 9 | 4 870 à 6 580 | 1, 5 (5 extinctions) | 3, 4 |
| siège | 49, 23 | 9 | 1 980 à 2 700 (7 graines), 4 870, 5 630 | 1, 5 | 3, 5 |
| siège, anneau à D = 4 | 49, 23 | 7 | 1 740 à 5 640 | 0, 5 | 3, 3 |
| siege2 | 49, 23 | 9 | | 3, 5 | 4, 5 |
| siege2 | 49, 30 | 9 | 1 980 à 3 420 | 3, 5 | 4, 4 |
| siege2 | 49, 40 | 9 | 2 940 à 6 520 | 4, 5 | 4, 4 |
| siege3 | 49, 40 | 9 (la graine 7 tient jusqu'à la fin datée au lieu de mourir à 4 925) | | 4, 5 | 4, 4 |

Lecture : avec le siège, le Scripté gagne par le combat (couper la brèche, la merci, Dévorer : coupe à 2 640, Dévorer à
2 700 sur la graine 1) au lieu d'attendre la mort d'Azur ; l'expert coupe dès que sa valeur voit la merci. Restent : la
graine 7 du Scripté (ses deux jetons ne reviennent plus après 1 320), une graine de l'expert et une du novice sans
coupe (Azur meurt avant). Pas encore au dépôt : la règle de la merci est commune aux rivales, son changement passe par
le cahier (décision du directeur) et par ses essais d'abord.

Suite (siege4 à siege7, même copie, F2 x 49, réserve de F3 40) : siege4, la boucle de l'étape 2 sert chaque jeton libre
(plus seulement les atteintes) ; siege5, l'étape 2 ter (F2 pris par Azur : rappeler les épingles de F2, mordre ses
cellules au contact), la graine 7 est gagnée : Scripté 10 sur 10. Graine 4 de l'expert : Azur tient la bouche de la
brèche (8 cellules dans la brèche, jusqu'à 49 dehors), l'expert n'a plus d'Appel d'approche (diag : 0 coupe candidate) ;
siege6, les cellules à 2 au plus d'un bout du segment de la coupe deviennent des points d'approche : expert 5 coupes,
5 mercis. Graines 2 et 4 du novice : il choisit la coupe de la brèche à chaque pouls sans jeton libre (27 refus « aucun
jeton ») ; siege7, la coupe sans jeton libre rappelle d'abord l'épingle la plus ancienne : novice 5 coupes, 4 mercis.

### Décision 86 : le siège au dépôt

Cahier, § 0.21, décision 86 (a) à (f) : la règle du siège (traiter.js, `assiegee`), l'estimateur (objectifs.js, cellules
révélées seules : une lecture cachée était relevée par l'essai « aucune lecture de cellule non révélée » sur la copie),
le Scripté (étapes 2 et 2 ter), l'expert (points d'approche, coupe en deux temps) et les données (F2 en (49, 57), F3 à
40 S par cellule). Essais d'abord, vus en échec avant le code : traiter.test.mjs (siège), objectifs.test.mjs (siège de
l'estimateur ; l'essai de la brèche refondé, 0,2 devenu 0,8), expert.test.mjs (points d'approche, coupe en deux temps ;
l'essai 79 (c) refondé, ΔA 0,1 devenu 0,7, le cas nourri garde 0,1), scriptes.test.mjs (étapes 2 et 2 ter),
donnees-lieux.test.mjs (F2 et F3 refondés).

| Mesure (code du dépôt) | Résultat |
|---|---|
| J2-38, Scripté, graines 1 à 10 (harnais jouerScripte) | 10 sur 10 : 4 020, 3 240, 2 940, 3 060, 6 330, 3 120, 3 240, 2 940, 4 620, 2 940 ; 9 par la coupe de la brèche puis Dévorer, la graine 5 par l'extinction d'Azur |
| Décision 21, expert (graines 1 à 5) | 5 coupes, 5 mercis, aucune extinction avant la merci |
| Décision 21, novice (graines 1 à 5) | 5 coupes, 4 mercis (graine 4 perdue à la fin datée) ; verdict : passe |
| Contre-épreuve | les tics du Scripté par jouerScripte sont ceux de la copie jetable (eco.mjs, autre chemin) |
| npm test (1 334 essais) | 7 échecs : les 6 de la dette nommée, et R2 « aucun compilateur » (l'intermittent de la décision 70), rejoué seul 3 fois : passe |

Relevés : docs/v2/j2/verif-contact-d86-expert.jsonl, -novice.jsonl, -scripte.jsonl. Journaux de Premier contact
(tests/donnees/j2-contact-g1 à g3) réenregistrés ; ceux des campagnes ne changent pas (elles s'arrêtent au Détour).
Premier contact sort de la dette bloquante du J2. Le gradient expert, novice, Scripté reste à mesurer aux batteries
(tâche 8).

## Tâche 7, septième partie (10/12, nuit) : Le détour, la parade du second chemin

### Relevé (copie jetable)

Le Scripté de la décision 83 gagnait 1 graine sur 10 (base). Relevé du corps : il pousse en filaments d'une cellule ; le
scalpel tranche donc toujours un chemin unique, et un fil sans débit maigrit et meurt de lui-même (un doublement fait
1 200 tics avant la coupe a souvent disparu quand elle tombe). Le cœur migre par la faim : graine 8, il entre dans la zone
annoncée et la coupe le tue. Graine 7 : le Scripté rend (Rendre) une Veine en déclin qui portait F3, 240 tics avant la
seconde coupe (effondrement de 309 à 95 cellules, plus de cœur). Les fenêtres de 120 tics après chaque coupe se jouent à
pile ou face : le chemin est coupé et la cicatrice interdit la repousse 360 tics.

Essais pas à pas (graines 1 à 20 ; copie expD, drapeaux VD) :

| Essai | Gagnées |
|---|---|
| Un seul contrôle 900 tics après chaque coupe, parade (doubler, réparer), F3 en (57, 72), F1 et F2 à 110 S par cellule | 16 à 18 sur 20, graines perdues changeantes |
| + cœur épargné (H), jeton gardé (P), segment de la plus courte paire (S) | 19 sur 20 |
| + pas de Rendre sous la menace du scalpel (R), règle « une » (au moins une évaluation tenue par fenêtre de 900 tics) | 20 sur 20, puis 20 sur 20 (graines 21 à 40) |
| Sans le cœur épargné (EPARGNE=0) | 19 sur 20 (graine 2 perdue) |
| Joueur naïf (Scripté 83 sans parade), règle « une » | 15 sur 40 |

### Décision 87 au dépôt

Cahier, § 0.22, décision 87 (a) à (e) : scalpel qui épargne une cellule de cœur (observateur.js, `prelever`) ; objectif
relie avec `une` (objectifs.js : evaluerObjectif, etatObjectif.vu, estimerRelie) ; données du Détour ; Scripté avec la
parade (politique-detour.js : étapes 2, 2 bis, 2 ter `paradeDetour`, 6). Essais d'abord, vus en échec avant le code :
observateur.test.mjs (cœur épargné), objectifs.test.mjs (`une`, estimateur), scriptes.test.mjs (4 essais de la parade,
échec 4 sur 4 contre le Scripté de 472ff79), donnees-lieux.test.mjs et journaux-j2.test.mjs refondus (anciennes valeurs
citées).

J2-52 a relevé un défaut des données : à 110 S par cellule (1 430 S), F1 et F2 passaient en tache riche ; le Scripté n'a
plus qu'une tache riche à appeler au tic 0 et la carte ne distingue plus F3. Ramenés à 76 S par cellule (988 S, tache
moyenne ; F3 seule riche), l'essai J2-52 passe sans être touché.

| Mesure (code du dépôt, F1 et F2 à 76) | Résultat |
|---|---|
| J2-38, Scripté, graines 1 à 10 (harnais jouerScripte) | 10 sur 10, toutes à 6 290 |
| Scripté, graines 11 à 20 ; 21 à 40 | 10 sur 10 ; 18 sur 20 (21 et 31 perdent la première fenêtre, à 4 490) |
| Joueur naïf (Scripté de 472ff79, mêmes règles et données), graines 1 à 40 | 22 sur 40 (18 objectifManque) |
| Contre-épreuve : copie jetable à drapeaux, mêmes données, graines 1 à 10 | lignes identiques (issue, tic, révélation de F3, Boucle, pic) |
| Pour mémoire, F1 et F2 à 110 (tache riche) | Scripté 40 sur 40, naïf 15 sur 40 |

Relevés : docs/v2/j2/verif-detour-d87-scripte.jsonl, -naif.jsonl, -contre.log. Journaux du Détour (tests/donnees/
j2-detour-g1 à g3) et des campagnes (j2-campagne-g1 à g3) réenregistrés : les campagnes 1 et 2 gagnent les quatre lieux
de l'acte I ; la campagne 3 gagne Éveil, Le détour et Premier contact et perd La lampe (plus de cœur, 5 228 ; la dette
de la lampe, décision 85). Le détour sort de la dette bloquante du J2. Les
ablations (Poussée, cran) et le gradient expert, novice, Scripté se mesurent aux batteries (tâche 8).

## Tâche 7, huitième partie (10/12) : La lampe, la lampe qui affame et la paillasse

Décision 85 (e) du client : avant le J3, une parade jouable contre la lampe qui affame, ou une lampe réglée autour de 10 %
pour laquelle une parade existe. Les essais ont tourné sur GitHub Actions (branche `essais/lampe-1`, jamais fusionnée :
une copie du dépôt patchée par `essais/outils/patch-lampe.py`, 20 parties en parallèle, résultats lus dans les journaux
des tâches). Critères inchangés.

### Essais (copie patchée)

| Essai (graines) | Scripté avant 6 000 | Coût J2-15 | Lecture |
|---|---|---|---|
| Lampe écrite (1 à 40) | 28 sur 40 | 0,45 % | la lampe ne mord pas |
| Lampe vivante (absorption coupée, octants qui suivent la ronde), avec ou sans parade 83 (1 à 40) | 7 sur 10 (1 à 10) | 10,0 % / 10,4 % | la parade 83 ne change rien |
| + paillasse (disque r 10 au centre de F3) et étape 4 à l'annonce (1 à 40) | 28 sur 40 | 5 % | des graines dérivent loin de F3 |
| + tenue (rappel de F3 quand le corps en est à plus de 4 cellules) (1 à 40) | 34 sur 40, 10 sur 10 (1 à 10) | 6,1 % | jouable |
| même, variante avance0 (1 à 20) | 17 sur 20, médiane 2 390 (Scripté 4 040) | | la course à F3 bat le jeu |
| F3 en y 88 à 100, rayon 3 à 4, 12 à 24 cellules tenues | | | la course domine toujours |
| + objectif gagné après la première lampe (1 à 20) | Scripté 17 à 19 sur 20, avance0 16 sur 20 au même tic | | la course n'est plus en avance |
| idem, durée 600, graines 1 à 100 | 84 sur 100 ; sans parade 86 | 5,1 % ; 7,6 % | J2-15 sous la bande |
| durée 660, 1 à 100 | 84 ; sans parade 87 | 6,3 % ; 8,5 % | |
| **durée 720, 1 à 100** | **84 (10 sur 10 sur 1 à 10, 18 sur 20 sur 1 à 20) ; sans parade 85** | **7,0 % ; 9,2 %** | retenu |
| durée 720, 1 à 20 : avance0, avance5400, force0 | 17 (au tic 4 320), 0, 8 | | |

Lecture : la lampe mord quand elle affame ; la parade qui garde J2-38 est de s'abriter (paillasse, avancer à l'annonce,
tenir F3). Celle de la décision 83 (rappeler, écarter les secteurs) baisse le coût d'un quart (7,0 % contre 9,2 %) sans
changer le compte des victoires. La nécessité de F6 et la course à F3 sont des défauts du lieu que la refonte ne règle
pas : ils vont à la passe de conception de l'acte I (J3).

### Décision 88 au dépôt

Cahier, § 0.23, décision 88 (a) à (e). (a) observateur.js : `facteurAbsorption` (point d'appel neutre du transport,
appels.js et transport.js), `absorption10`, `abri`, octants qui suivent l'extraction de la ronde en cours jusqu'à la chute ;
lampe.json : absorption10 0, abri (57, 80) r 10, durée 720. (b) politique-lampe.js : `avance` 'annonce' par défaut,
tenue (étape 1 bis), option `parade`. (c) objectifs.js : `apres` de l'objectif tenir (lampe.json : 4 320). Outil :
tools/verif-lampe.mjs, variante `sansParade` (J2-15 lu sur elle, coût avec la parade publié dans `detail.parade`), la
durée de base 720, « apres » décalé avec la durée essayée. Essais d'abord, vus en échec avant le code :
observateur.test.mjs, objectifs.test.mjs, scriptes.test.mjs ; refondus (ancienne forme citée) : scriptes.test.mjs,
donnees-lieux.test.mjs, verif-lampe.test.mjs.

Contre-épreuve : le code du dépôt rejoue les lignes de la série d'essais (copie patchée) à l'identique, graines 1 à 10,
Scripté complet et sans parade (issue, tic, coût J2-15 au 1e-4) ; le harnais jouerScripte (autre chemin) rend les mêmes
victoires aux mêmes tics (10 sur 10 ; 8 au tic 4 320, l'objectif « apres », 2 à 5 210). Relevés :
docs/v2/j2/verif-lampe-d88-c1, -c2 (Scripté, graines 1 à 100), -s1, -s2 (sans parade), -avance0, -avance5400, -force0
(graines 1 à 20), -contre.log. Journaux de La lampe, du Détour (l'état déclaré de l'observateur a des champs neufs :
empreintes changées, issues inchangées) et des campagnes réenregistrés : campagnes 1 et 2 gagnent l'acte I (La lampe à
4 320 et 4 940) ; la campagne 3 perd toujours La lampe (plus de cœur, 5 767 ; avant, 5 228), avec l'état porté de Premier
contact. npm test : 1 344 essais, 6 échecs, la dette nommée exacte.

Reste pour l'interface : la paillasse n'est pas encore dessinée à l'écran (le Scripté vise le centre de la tache riche, qu'il voit) ; un joueur humain
doit la voir. À faire avec la page (lot C2) ou au J3.

## Tâche 7, neuvième partie (10/12) : La lampe, la ruée et la lampe qui brûle F3

Demande du client : la ruée directe sur F3 doit coûter nettement plus cher que s'abriter, mesurée comme un joueur à part ;
F6 peut rester en dette si l'on en sait la raison. La ruée est la variante `ruee` (le Scripté, étape 4 au tic 0, sans
parade). Sur les données de la décision 88, elle gagnait 17 sur 20, au tic 4 320 : la paillasse était décorative.

### Essais (copie patchée, branche essais/lampe-2, jamais fusionnée)

Huit familles n'y changent rien ou cassent le jeu (cahier, § 0.24) : sans paillasse, étape 4 à la chute, entretien × 4 à
× 16 ; lampe sur le disque du gisement le plus extrait ; F3 sous couvercle jusqu'à 3 600 ; F3 et F6 tenus ensemble ; F6 à
portée, « F6 puis F3 » ; lampe qui brûle F3 sans cicatrice (la ruée repousse en quelques centaines de tics) ; lampe qui
brûle le chemin direct (la ruée perd, mais le corps coupé de son cœur ne tient plus F3 : 3 à 5 sur 20 pour tous). Cause
commune : l'objectif est une présence sur F3 après un tic, et le corps repousse là où il est déjà.

Ce qui mord : la lampe brûle le disque de F3 (rayon 4) pendant 720 tics, et chaque case brûlée reste stérile 600 tics
après. Essai retenu (attente en (57, 74), appel à 6 cellules au-delà du centre à l'extinction), 100 graines : Scripté 94,
ruée 38, la ruée perd ou gagne 10 % plus tard 73 fois.

F6 (dette, raison mesurée) : la décision 25 le place à 20 cellules au moins de l'axe et à 30 des taches ; les
exploratrices révèlent à 13 cellules environ et le corps passe à 21 en médiane ; F6 n'est révélé que dans 6 parties sur
100, après l'étape 4. Le rapprocher le fait tenir en passant, sans choix.

### Décision 89 au dépôt

Cahier, § 0.24, décision 89 (a) à (f). (a) observateur.js : forme 1 du laborantin (`"forme": "gisement"` dans les données),
disque centré sur le barycentre du gisement de l'objectif, brûlure chaque tic (cœurs épargnés, matière aux pertes, comme
le scalpel), cicatrice `cicatrice` tics après l'extinction, l'annonce porte la cellule visée (c0) ; la forme des octants
reste écrite (forme 0). coupe.js : fenêtre de lecture des cicatrices 1 800 (avant, 360). lampe.json : gisement 3, rayon
4, durée 720, cicatrice 600. (b) politique-lampe.js : point d'attente à rayon + 2 du centre sur l'axe départ–centre, rappel
à l'extinction et appel à rayon + 2 au-delà du centre tant que F3 n'est pas tenu, étape 2 qui n'appelle pas un gisement du
disque avant la première extinction. (c) tools/verif-lampe.mjs : variante `ruee`, ligne « Quand avancer » lue sur elle,
J2-15 refondé (sans parade ≥ 2 × avec, avec ≤ 20 %) ; le défaut `--duree-lampe` de la ligne de commande suit la base
(720 ; il valait encore 600). (f) Trois textes de La lampe (acte1.js). Essais d'abord, vus en échec : observateur.test.mjs
(deux), scriptes.test.mjs (un) ; refondus, ancienne forme citée : donnees-lieux, verif-lampe, carnet-acte1.

Contre-épreuve (le code du dépôt, autre chemin que la copie patchée ; relevés docs/v2/j2/verif-lampe-d89-*.jsonl et
-bilan.txt) :

| Variante (graines) | Victoires | Avant 6 000 | Médiane | Perd ou 10 % plus tard que le Scripté | J2-15 |
|---|---|---|---|---|---|
| Scripté complet (1 à 100) | 93 | 91 (1 à 20 : 20) | 4 660 | | 0,6 % |
| ruée (1 à 100) | 39 | 28 | 5 190 | 84 (1 à 20 : 16) | 39 % |
| sans parade (1 à 20) | 13 | | 5 150 | 13 | 35 % (15 à 69 %) |
| avance0, avec parade (1 à 20) | 19 | | 5 000 | 7 | |
| avance5400 (1 à 20) | 17 | | 6 520 | 20 | |
| Curiosité 0 (1 à 20) | 19 | | 4 630 | | |
| novice privé (1 à 20) | 3 | | | | |

Verdict de l'outil sur les graines 1 à 20 : J2-38, J2-33, J2-15, ruée, avance5400 et (c) tiennent ; (a) et (b) manquent
(dette nommée). Le dépôt fait mieux que la copie patchée (Scripté 93 contre 94 sur 100, mais 20 sur 20 sur les graines 1 à
20 au lieu de 19 ; ruée 39 contre 38, perd ou 10 % plus tard 84 contre 73) ; l'écart vient de l'écriture du Scripté,
qui diffère entre le patch et le dépôt (non analysé plus avant : le dépôt fait foi).

Lecture : arriver tôt au bord ne coûte rien (avance0 gagne 19 fois), entrer sur F3 sous la lampe coûte cher (39 % contre
0,6 %) et fait perdre deux fois sur trois. Le coût avec parade presque nul dit que la parade est une attente, non un
sacrifice : la lampe punit qui l'ignore et ne taxe pas qui la lit.

Journaux réenregistrés : La lampe g1 à g3 (4 520, 4 820, 4 500), Le détour g1 à g3 (l'état déclaré de l'observateur a des
champs neufs : empreintes changées, issues et commandes inchangées), campagnes g1 à g3 : 1 et 2 gagnent l'acte I (La lampe
à 4 680 et 4 490) ; la 3 perd toujours La lampe (plus de cœur, 5 614 ; avant, 5 767), avec l'état porté de Premier
contact.

### Campagne de la graine 3 et joueur qui n'explore pas (décision 89 g, h)

La campagne 3 perd La lampe (plus de cœur, 5 614) sans que le report y soit pour rien : la graine de lieu 1556209771 perd
au même tic hors campagne, sans état porté, sans dévoré à porter, sans marques. Relevé (une ligne toutes les 300 tics) :
vers 3 600 le corps se sépare sans coupe ; le cœur de départ passe dans le morceau le plus grand, à l'est ((50, 22) puis
(73, 32) à (86, 37)) ; le morceau ouest, cœur provisoire, attend au bord, entre sur F3 (25 cellules à 5 099) sans tenir
l'objectif ; la seconde lampe le brûle à 5 399 ; le cœur de départ se réfugie dans un morceau qui maigrit et meurt à 5 614.
Six des sept défaites du Scripté sur 100 graines sont des « plus de cœur » à biomasse de 80 à 107 S.

| Essai (copie jetable ; 8 graines perdues + 2 tardives, graines 1 à 20) | Graines perdues sauvées | 1 à 20 avant 6 000 |
|---|---|---|
| base | 0 sur 8 | 20 (médiane 4 600) |
| Scripté sans autre gisement appelé après l'extinction tant que F3 n'est pas tenu | 0 | 20 |
| Scripté qui appelle le milieu du cœur de départ et de F3 toutes les 300 tics | 1 (fin datée sauvée à 7 170) ; une tardive perdue | 20 |
| règle : le premier cœur provisoire succède au dernier cœur mort | 6 (toutes les « plus de cœur ») ; campagne 3 à 6 810 | 20 (médiane 4 600) |

La succession n'est pas prise : elle donnerait un relais gratuit, notion payée de Trois cœurs. Elle va à la passe de
conception (J3), avec le relais.

Joueur qui n'explore pas : Curiosité 0 gagne 19 sur 20, 60 tics plus tard en médiane, avec le même nombre de lampes que le
Scripté ; rien de ce dont la parade a besoin n'est caché. Piste écrite au cahier (89 h) : F6 garde-manger de l'attente,
sans tache, à portée d'exploratrice du point d'attente, et une famine autour de F3 pendant la lampe ; (a) et (b) refondus
ensemble.
