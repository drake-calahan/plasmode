# Contre-épreuve de la tâche C1d du J3 (C1-7, décisions 77 et 78 f)

Agent des contre-épreuves, qui n'a écrit aucun commit de C1d. Copie propre : `git worktree add --detach /tmp/contre-c1d
52784d1` ; copies jetables à part (`/tmp/cc1d-a` à 826727f, `/tmp/cc1d-b` à 20f2b75, `/tmp/cc1d-i`, `-ii`, `-iii` pour les
candidats, `/tmp/cc1d-m` et `/tmp/cc1d-x` pour les mutations, toutes à 52784d1 sauf les deux premières), une mutation à
la fois, remise à l'état commis après chacune, toutes retirées à la fin. Toutes les durées sont **sous charge** (4 cœurs
partagés, `nice -n 19`, au plus 2 processus lourds) et ne font pas verdict. Pièces lues : § 0.12 (décisions 76 à 79) du
cahier du J3, et en particulier la décision 77 ; lot-c1.md § 12.5 à § 12.10 et § 13 ; contre-c1c.md (m1 à m4) ; le diff
0ebaaa5..52784d1 ligne à ligne. Aucun run de CI dans C1d (budget.md : 0) : aucun journal à recompter. Mes sondes sont au
scratchpad de la session, dossier `cc1d` (`ma-sonde.mjs`, `patch.py`, `muts.sh`) ; la source de `ma-sonde.mjs` et de
`patch.py` est en annexe, pour que mes chiffres se rejouent depuis le dépôt seul (esprit de la décision 78 f ; ma tâche
ne m'autorise à écrire au dépôt que ce rapport et le registre).

**Verdict : tenu.** Chaque critère porté par C1d est reproduit, avec mes propres sondes et mes propres copies des
candidats : la sonde au dépôt rend le § 12.5 à l'identique ; aucun des trois candidats de la décision 77 ne tient les
quatre jugements, et l'arrêt avec retour au directeur est celui que la décision prescrit ; l'essai de la grandeur de
l'appétit prend sa mutation nommée ; aucun fichier de `src/` ne change. Aucun défaut bloquant ni majeur ; un mineur (m1 :
l'essai de fumée de gaine-candidat ne lit que le texte réécrit, deux mutations de l'outil qui faussent la mesure y
survivent). Le lot C1 reste ouvert sur la gaine, comme le dit lot-c1.md § 13.6.

## 1. Suite, vérificateur, registre, branche

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète à 52784d1 | `nice -n 19 npm test` (dans /tmp/contre-c1d) | 1 652 essais, 1 646 réussis, 6 échecs, exactement la dette nommée : 350 (coupe de tronc contournée), 351 (vraie boucle), 448 (exploration clairsemée), 450 et 451 (famines du tiers lointain, graines 1 à 5 et 1 à 20), 1561 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2 ; 0 skipped, 0 todo ; 757 s sous charge (mes sondes tournaient en même temps) | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 (« vérification : 192 fichiers, syntaxe correcte ») | tenu |
| J3-111 avant ma ligne | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et C1-7 (« aucune contre-épreuve inscrite ») ; excusées 09a7fe2 (69 f) et 7ece9fa (74 a) | tenu |
| Tête poussée | `gh api repos/drake-calahan/plasmode/branches/j3 --jq .commit.sha` | 52784d134b63… = tête locale | tenu |
| Messages de commit | `git log --format=%B 0ebaaa5..52784d1` | 5 commits, titres « v2 : », chacun fini par les deux lignes demandées (5 et 5) ; aucun autre identifiant de modèle dans les messages ni le diff | tenu |
| src/ intact | `git diff 0ebaaa5..52784d1 --stat -- src` | vide ; aucune donnée de lieu, aucun criteres.json touché | tenu |

## 2. Essais d'abord (historique)

Ordre lu dans `git log -p 0ebaaa5..52784d1` : 826727f (essais seuls : tests/changement-type, tests/outils-diagnostic) →
f2cb971 (tools/sondes/gaine.mjs seul) ; 20f2b75 (essais seuls : tests/outils-diagnostic) → 1011270 (tools/sondes seuls) ;
52784d1 (documents). La seule ligne retirée des essais est l'import de `node:fs`, étendu à `mkdirSync` (20f2b75) : aucun
essai affaibli, renommé ni retiré.

| Commit | Rejoué | Constat | Verdict |
|---|---|---|---|
| 826727f | `node --test --test-name-pattern="gaine\|décision 77" tests/outils-diagnostic.test.mjs tests/changement-type.test.mjs` dans /tmp/cc1d-a | fumée de la sonde en échec : « Cannot find module '/tmp/cc1d-a/tools/sondes/gaine.mjs' » (`tools/sondes/` n'existe pas) ; l'essai de l'appétit passe (garde d'une règle déjà écrite, écart 2 déclaré) | tenu |
| 20f2b75 | `node --test tests/outils-diagnostic.test.mjs` dans /tmp/cc1d-b | 2 échecs sur 9 : « fumée : tools/sondes/gaine-candidat.mjs … » et « fumée : tools/sondes/gaine.mjs bande (--court) rend grenierT … » (« tic 99 : undefined ») | tenu |
| 52784d1 | même fichier dans /tmp/contre-c1d | 9 sur 9 | tenu |

## 3. Lecture du diff

- **tests/changement-type.test.mjs** (+24) : un essai neuf (décision 77, m1 de contre-c1c) qui lit `travail.dT[0]` après
  un transport d'une cellule seule en demande d'organe, sans croissance, avec et sans périssable, contre
  `(0,5·m / (1 − perte·dt)) / tauTissu` à 1e-12. Aucune ligne d'un autre essai ne change.
- **tests/outils-diagnostic.test.mjs** (+96, −1) : trois essais de fumée (sonde, gaine-candidat, grenierT de la bande) ;
  ils lisent la forme et les inclusions des colonnes, le refus du dépôt et le texte réécrit, pas une mesure (voir m1).
- **tools/sondes/gaine.mjs** : lecture seule de l'état logique (`proprio`, `D`, `Qm`, `typeTissu`, `grenierT`,
  `lireStructures`) ; aucune lecture par l'écran, aucune écriture d'état hors `REGLAGE_CONTACT.mordant = 0`, posé comme dans
  les essais de J3-04. Les scènes sont celles de tests/tissus-passifs.test.mjs (posées avec les structures, sauf
  `--sans-structures`) ; la partie d'Éveil omet la commande refusée du tic 151 de tests/partie.test.mjs (comme la sonde
  de C1c) : ma sonde la joue, et rend les mêmes chiffres (§ 4).
- **tools/sondes/gaine-candidat.mjs** : réécrit `tissusPassifs` d'une copie (refuse le dépôt de l'outil, code 2) ; (i),
  (ii) : q = D / max(25 ; Dmax/x), Dmax des arêtes internes de l'organisme au passage ; (iii) : q = D / 25 dans l'empreinte
  d'un tronc visible, 0 ailleurs ; |Qm| ôté. Lu contre la décision 77 : conforme. Le reste (entrée q > 1, qualité des
  voisines, priorités, retour) intact.
- **docs** : lot-c1.md § 13, une ligne C1-7 et le hash 0ebaaa5 reporté dans taches.md, une ligne de budget (0 run).
- Aucune règle neuve, aucune donnée de lieu changée. Les propositions A, B, C et la lecture corrigée du § 12.6 vont au
  directeur (§ 13.6), rien n'est appliqué en silence.

## 4. Critères et mesures rejoués (sondes et copies à moi)

Deux voies indépendantes. (a) La sonde du dépôt, `nice -n 19 node tools/sondes/gaine.mjs <copie> tout|scenes`. (b) Ma
sonde, `nice -n 19 node ma-sonde.mjs <copie> bande|plaque|eveil` (annexe ; écrite sans relire celle du dépôt : Dmax et les
critères relevés depuis toute la maille, gaines réelles lues sur `typeTissu`, Éveil avec la commande du tic 151), sur des
copies des candidats (i) et (ii) réécrites par mon propre `patch.py` (annexe), et (iii) par l'outil du dépôt (lu ligne à
ligne, § 3).

| Point | Mesure de l'auteur | Mesure rejouée | Verdict |
|---|---|---|---|
| Sonde du dépôt contre la sonde de C1c (78 f) | colonnes du § 12.5 identiques | `diff` des colonnes 1 à 9 (scène, tic, n, Dmax, ancien, règle 73 d, Drel, \|Qm\|, D25) et des deux parts d'arêtes contre `c1c/sonde-de-scenes.txt` et `sonde-de-eveil.txt` : vides, 43 lignes | tenu |
| Critères égaux sur j3 et dans les trois copies | colonnes 1 à 15 égales | `diff` des colonnes 1 à 15 de la sonde du dépôt, j3 contre chaque copie : vides | tenu |
| (i), bande nourrie, gaines réelles | 6 à 7 sur 8 (7 à 20 des 30 échantillons de 3 000 tics) | ma sonde, ma copie : 6 à 7 aux tics 99 à 899 ; histogramme sur 3 000 tics {6 : 10, 7 : 20} | tenu : (1) échoue |
| (ii), bande nourrie, gaines réelles | 4 à 5 (5 aux tics 99 et 899) ; sur 3 000 tics, 4 à 7, 5 à 20, 6 à 3 | 4 à 5, 5 aux tics 99 et 899 ; histogramme {4 : 7, 5 : 20, 6 : 3} | tenu : (1) échoue |
| (iii), bande nourrie | 0 | 0 sur 30 échantillons | tenu |
| Autres scènes (front d'une colonne, adossé, plaque, disque), gaines réelles | (i) 0 à 5, 5 à 8, 4 à 7, 13 ; (ii) 0 à 4, 4, 2 à 4, 5 à 13 ; (iii) 0 partout | sonde du dépôt sur mes copies (`--sans-structures`) : les mêmes plages ; ma sonde, plaque : (i) 4 à 7, (ii) 2 à 4, (iii) 0 | tenu |
| Éveil, critère, part des cellules du corps | (i) 18,3 à 46,7 % ; (ii) 8,7 à 24,4 % (9,9 / 8,9 / 8,7 % aux tics 599 / 2 399 / 2 699) ; (iii) 0 à 30,9 % (0 % au tic 299, 9,2 % au tic 2 999) | ma sonde : les dix échantillons du tableau du § 13.3 au dixième près, (i) 46,7 18,3 26,6 28,2 41,2 36,0 31,5 22,6 18,8 24,2 ; (ii) 24,4 9,9 17,7 14,1 19,6 23,4 19,2 8,9 8,7 15,0 ; (iii) 0,0 15,5 30,4 23,5 30,9 26,1 20,0 16,4 11,6 9,2 ; troncs 0 au tic 299 | tenu : (2) tient pour (i), échoue pour (ii) et (iii) |
| (3) et (4), tests/tissus-passifs.test.mjs dans chaque copie | (i) 20/20, (ii) 20/20, (iii) 19/20 (point 4) | `nice -n 19 node --test --test-concurrency=1 tests/tissus-passifs.test.mjs` : (i) 20/20, (ii) 20/20 (mes copies), (iii) 19/20, échec « J3-04, point 4 : une plaque dont les arêtes ont D > 25 devient gaine au premier passage » | tenu |
| Aucun candidat ne tient ; arrêt et retour au directeur | tableau du § 13.3 | (i) manque (1) ; (ii) manque (1) et (2) ; (iii) manque (2) et (4) : la décision 77 prescrit l'arrêt, aucune règle n'est écrite (`src` intact) | tenu |
| (1) et (2) incompatibles pour D > max(25 ; Dmax/x) | x < 2 et x > 2 exigés | le critère croît avec x (le seuil baisse) ; mesuré : à x = 2, bande 5 sur 8 (tics 99, 899) et Éveil 8,7 % (tic 2 699). La conclusion vaut aux tics échantillonnés, et pour (1) sur le critère, que les gaines réelles suivent ici (la gaine ne change ni D ni Qm : colonnes 1 à 15 égales) | tenu |
| Seuils hors décision Dmax/2,5 et Dmax/3 | bande 5 à 6 ; Éveil 10,9 à 27,9 % et 11,6 à 33,3 % (avec la qualité des voisines) | `--diviseur=2.5` et `=3`, colonne cxQ : bande 5 à 6 et 5 à 6 ; Éveil 10,9 à 27,9 % et 11,6 à 33,3 % (sans la qualité : 11,6 à 28,8 % et 13,0 à 33,3 %) | tenu |
| Bande nourrie, 3 000 tics, greniers | 0 sous j3, (i), (ii), (iii) ; grenierT au tic 2 999 : 1 450 et 1 550 aux bouts, 10 à 20 au milieu ; au tic 1 999 : 450 0 0 0 0 40 40 550 | ma sonde, j3 et mes trois copies : 0 grenier ; grenierT au tic 2 999 : 1450 20 10 10 10 20 20 1550 ; au tic 1 999 : 450 0 0 0 0 40 40 550 ; sous (iii), aucune gaine et aucun grenier. Les voisines des bouts n'ont jamais passé 40 aux échantillons (q ≤ 0,07, Q < 0,2) : l'inhibition latérale les retient, comme l'écrit le § 13.4 | tenu |
| j3 (règle de C1b), gaines | bande 8 ; front 0 à 6 ; adossé 6 à 11 ; plaque 7 à 9 ; disque 13 | les mêmes (sonde du dépôt sur /tmp/contre-c1d) ; ma sonde : bande 8 aux tics 99 à 899, 7 ou 8 sur 3 000 tics | tenu |
| Règle de C1b à Éveil (proposition C) | 35 à 82 % | colonne « ancien » : 37/45 = 82,2 % à 48/138 = 34,8 % | tenu |
| Appétit de type sous sa mutation | 0,05088540606554041 contre 0,050087151643860316 | la même valeur (mutation nommée, § 5) | tenu |

## 5. Mutations

`muts.sh` dans /tmp/cc1d-m (52784d1), une à la fois, `nice -n 19 node --test --test-concurrency=1` sur le fichier qui
garde le code muté, remise à l'état commis par `git checkout -- .` après chacune ; sans mutation : 27 essais
(changement-type et outils-diagnostic), 0 échec.

| Mutation | Origine | Fichier d'essai | Résultat |
|---|---|---|---|
| `perteK` au lieu de `perte·dt` à l'appel de l'appétit (transport.js, `fPerte === null ? perteK : …`) | décision 77 | changement-type (18) | prise, 1 : « J3-03, décision 77 : … », « appétit de type 0.05088540606554041 contre 0.050087151643860316 » |
| signe : `1 + perte·dt` au lieu de `1 − perte·dt` à l'appel de l'appétit | à moi | changement-type | prise, 2 (« décision 73 (a) : … chantier qui vaut exactement le manque » et l'essai de 77 : 0.049913… contre 0.050087…) |
| ordre : les branches du seuil de gaine-candidat permutées (`Dmax/x > 25 ? 25 : Dmax/x`, donc D > min(25 ; Dmax/x)) | à moi | outils-diagnostic (9) | **survit** (m1). La mesure change : copie (i) faite par l'outil muté, ma sonde, bande 7 à 8 gaines aux tics 99 à 899 au lieu de 6 à 7 |
| oubli d'état : Dmax de gaine-candidat jamais remis à 0 (déclaré au niveau du module de la copie : maximum de toute la partie) | à moi | outils-diagnostic | **survit** (m1). La mesure change : copie (i), bande 5 à 7 aux tics 99 à 899 (3 à 7 sur 3 000 tics) ; adossé 3 à 4 au lieu de 5 à 8 ; plaque 0 à 4 au lieu de 4 à 7 |
| le refus du dépôt ôté (gaine-candidat) ; nommée par l'auteur, non jouée par lui (écart 3 du § 13.7) | auteur | outils-diagnostic | prise, 1 (« fumée : tools/sondes/gaine-candidat.mjs … refuse le dépôt lui-même … ») ; jouée dans la copie jetable, la réécriture n'y touche que la copie, rendue ensuite |

Les mutations des outils que l'auteur dit prises (seuils c1/c2 permutés, c3 hors des troncs, scène oubliée, diviseur de
(ii) écrit 4, |Qm| gardé, grenierT sur 7 cellules) n'ont pas été rejouées une à une ; leurs essais (inclusions c2 ⊂ c1,
c3 ⊂ troncs, liste des scènes, `!/Dmax \/ 4/` pour ii, `!includes('Qm0[e] * iQ')`, longueur 8) les lisent à la lettre.

## 6. Défauts

Aucun bloquant, aucun majeur. Un mineur :

- **m1.** L'essai de fumée de `tools/sondes/gaine-candidat.mjs` ne lit que le texte réécrit (présence de `Dmax / 4`,
  absence du terme en Qm, syntaxe) : deux mutations plausibles de l'outil, qui faussent la mesure des gaines réelles, le
  passent (§ 5 : D > min(25 ; Dmax/x) au lieu de max ; Dmax jamais remis à 0). Les chiffres du § 13.3 ne sont pas en
  cause : je les reproduis avec des copies réécrites par mon propre patch. Mais un outil versé « pour que les gaines
  réelles se rejouent depuis le dépôt seul » doit être gardé sur ce qu'il mesure. Attendu : un essai qui joue la copie
  réécrite sur une petite scène dessinée et lit un compte de gaines connu à un tic (par exemple la bande nourrie, 100
  tics : (i) 7 au tic 99 contre 8 sous la règle de C1b ; (ii) 5), ou qui appelle `tissusPassifs` réécrit sur un corps où
  Dmax/4 < 25 < D et un autre où 25 < D < Dmax/4. À faire avec la tâche qui tranchera la gaine.

Remarques sans défaut : le § 13.4 dit « q au plus 0,08 » aux voisines des bouts ; aux échantillons de 100 tics, je lis au
plus 40/600 = 0,07 (le maximum entre deux échantillons n'est pas relevé) : la conclusion ne change pas. La sonde d'Éveil
omet la commande refusée du tic 151 ; elle ne change rien (ma sonde la joue, mêmes chiffres).

## 7. Au directeur (inchangé par cette contre-épreuve)

Je reproduis le tableau qui arrête la décision 77 : (i) manque (1) de 2 à 3 cellules, (ii) manque (1) et (2), (iii) manque
(2) et (4) ; (1) et (2) ne tiennent pas ensemble pour D > max(25 ; Dmax/x) aux tics échantillonnés. Les propositions A, B
et C (lot-c1.md § 13.6) restent à trancher ; la lecture corrigée du § 12.6 (aucun grenier dans la bande nourrie, même
sans gaine) est reproduite. Le lot C1 n'est pas fermé ; m1 peut se faire dans la tâche courte qui suivra la décision.

## Annexe : mes sondes

`ma-sonde.mjs` (lecture seule de l’état logique ; `node ma-sonde.mjs <racine> bande|plaque|eveil`) :

```js
// Contre-épreuve de C1d : ma propre sonde, écrite sans relire tools/sondes/gaine.mjs.
// Usage : node ma-sonde.mjs <racine> bande|eveil|plaque
// bande : la bande nourrie de J3-04 (12 × 5, x = 2..9, y = 2), montage des essais (sans structures), 3 000 tics ;
//   tous les 100 tics : gaines réelles (type 6), greniers (5), cellules dont une arête interne passe D > max(25, Dmax/4)
//   et D > max(25, Dmax/2), Dmax relevé arête par arête depuis la liste des arêtes de la maille.
// eveil : les commandes de tests/partie.test.mjs (y compris le refus du tic 151), part des cellules du corps dont une
//   arête interne passe chaque seuil, et cellules dans un tronc visible, tous les 300 tics.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [R, quoi] = process.argv.slice(2);
const im = f => import(pathToFileURL(`${R}/src/${f}`).href);
const { creerMonde, avancer, arete } = await im('logique/monde.js');
const { installerRegles } = await im('logique/regles.js');
const { creerCorps, naitre } = await im('logique/corps.js');
const { poserGisement } = await im('logique/sol.js');
const { placerCoeur } = await im('logique/coeur.js');
const { REGLAGE_CONTACT } = await im('logique/contact.js');
const { lireStructures } = await im('logique/structures/api.js');

// pour chaque arête (i, d) où i et son voisin sont de l'organisme : D ; on parcourt toute la maille
function compter(monde, org) {
  const id = org.id, N = monde.L * monde.H, pr = monde.proprio, v = monde.voisin;
  const ar = [];
  for (let i = 0; i < N; i++) {
    if (pr[i] !== id) continue;
    for (let d = 0; d < 8; d++) { const j = i + v[d]; if (j < 0 || j >= N || pr[j] !== id) continue; ar.push([i, j, monde.D[arete(monde, i, d)]]); }
  }
  let Dmax = 0; for (const a of ar) Dmax = Math.max(Dmax, a[2]);
  const cel = s => { const S = new Set(); for (const [i, j, D] of ar) if (D > s) { S.add(i); S.add(j); } return S; };
  const s4 = cel(Math.max(25, Dmax / 4)), s2 = cel(Math.max(25, Dmax / 2)), s25 = cel(25);
  let gaines = 0, greniers = 0;
  for (let i = 0; i < N; i++) if (pr[i] === id) { gaines += monde.typeTissu[i] === 6; greniers += monde.typeTissu[i] === 5; }
  return { n: org.n, Dmax, c4: s4.size, c2: s2.size, s25, gaines, greniers };
}

REGLAGE_CONTACT.mordant = 0;
if (quoi === 'bande' || quoi === 'plaque') {
  const A = [];
  let W, H;
  if (quoi === 'bande') { W = 12; H = 5; for (let x = 2; x <= 9; x++) A.push([x, 2]); }
  else { W = 7; H = 7; for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) A.push([x, y]); }
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  for (let i = 0; i < W * H; i++) monde.mur[i] = 1;
  for (const [x, y] of A) monde.mur[y * W + x] = 0;
  installerRegles(monde, { structures: false }); monde.etat.acte = 2;
  const org = creerCorps(monde, { nom: 'b', joueur: true, surcharges: { gExploratrice: 0, perte: [0, 0] } });
  const cs = A.map(([x, y]) => y * W + x);
  for (const i of cs) { naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.phi[1][i] = 1; }
  placerCoeur(monde, org, cs[0]);
  for (const [x, y] of A) for (const k of [0, 1]) poserGisement(monde, { k, x, y, rayon: 0, quantite: 50, richesse: 1.5, odorat: 0 });
  const fin = quoi === 'bande' ? 3000 : 600;
  let maxG = 0, minG = 99; const hist = {};
  for (let t = 0; t < fin; t++) {
    avancer(monde); monde.evenements.length = 0;
    if (monde.tic % 100 === 0) {
      const c = compter(monde, org);
      if (monde.tic <= 900 || quoi === 'plaque') { maxG = Math.max(maxG, c.gaines); minG = Math.min(minG, c.gaines); }
      hist[c.gaines] = (hist[c.gaines] ?? 0) + 1;
      console.log(`${quoi} tic ${monde.tic - 1} n ${c.n} Dmax ${c.Dmax.toFixed(2)} critere/4 ${c.c4} critere/2 ${c.c2} gaines ${c.gaines} greniers ${c.greniers} grenierT ${cs.map(i => monde.grenierT[i]).join(' ')}`);
    }
  }
  console.log(`RESUME ${quoi} gaines (tics 99..899 ou tout) ${minG}..${maxG} ; histogramme sur ${fin} tics ${JSON.stringify(hist)}`);
}
if (quoi === 'eveil') {
  const { creerPartie, soumettreJoueur, avancerPartie, mondeDe } = await im('jeu/partie.js');
  const P = creerPartie(JSON.parse(readFileSync(`${R}/src/logique/lieux/eveil.json`, 'utf8'))), monde = mondeDe(P);
  const C = [[0, { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' }], [150, { type: 'appeler', x: 40, y: 60, typeAppel: 'etendue' }],
    [151, { type: 'appeler', x: 1, y: 1, typeAppel: 'etendue' }], [420, { type: 'rappeler', tout: true }], [480, { type: 'appeler', x: 30, y: 40, typeAppel: 'etendue' }]];
  const sortie = [];
  while (monde.tic < 3000) {
    for (const [t, c] of C) if (t === monde.tic) soumettreJoueur(P, c);
    avancerPartie(P, 1);
    if (monde.tic % 300 === 0) {
      const org = monde.organismes.find(o => o && o.joueur), c = compter(monde, org);
      const tr = new Set(); const n = lireStructures(monde, org, sortie);
      for (let s = 0; s < n; s++) if (sortie[s].type === 'tronc') for (const i of sortie[s].cellules) tr.add(i);
      let c3 = 0; for (const i of tr) if (c.s25.has(i) && monde.proprio[i] === org.id) c3++;
      const pc = x => (100 * x / c.n).toFixed(1);
      console.log(`eveil tic ${monde.tic - 1} n ${c.n} (i) ${c.c4} = ${pc(c.c4)} % ; (ii) ${c.c2} = ${pc(c.c2)} % ; (iii) ${c3} = ${pc(c3)} % ; troncs ${tr.size}`);
    }
  }
}
```

`patch.py` (copies des candidats (i) et (ii) : `python3 patch.py <copie>/src/logique/tissu.js 4|2`) :

```python
import sys
f, div = sys.argv[1], sys.argv[2]
s = open(f).read()
a = "    const org = O[id], liste = org.liste;\n    for (let a = 0; a < org.n; a++) {\n      const i = liste[a], g = usage[i]"
assert s.count(a) == 1
s = s.replace(a, "    const org = O[id], liste = org.liste;\n    let DM = 0;\n    for (let b = 0; b < org.n; b++) { const c = liste[b]; for (let d = 0; d < 8; d++) { if (proprio[c + voisin[d]] !== id) continue; const ee = arete(monde, c, d); if (D[ee] > DM) DM = D[ee]; } }\n    const SEUIL = Math.max(25, DM / " + div + ");\n    for (let a = 0; a < org.n; a++) {\n      const i = liste[a], g = usage[i]")
b = "f = Qm0[e] < 0 ? -Qm0[e] * iQ : Qm0[e] * iQ, v = D[e] * iD, x = f > v ? f : v;"
assert s.count(b) == 1
s = s.replace(b, "x = D[e] / SEUIL;")
open(f, 'w').write(s)
print('ok', div)
```
