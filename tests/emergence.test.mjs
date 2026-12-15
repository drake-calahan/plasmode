// Émergence (cahier des charges, § 6, test 4), sur les scènes de référence, 5 graines chacune. Les seuils viennent des
// expériences du prototype « morphologie » (exp-cordon, exp-exploration, exp-famine), refaites sur 5 graines avec le
// prototype lancé à la même convergence que le portage (P="tol=1e-5", consigne 10 e) ; chaque seuil cite la valeur du
// prototype et laisse une marge. La coupe contournée par une boucle est dans coupe.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre } from '../src/logique/monde.js';
import { sceneCordon, sceneReference, creerJoueurPrototype, sceneDeuxNutriments } from '../src/logique/scenes.js';
import { CORPS_J2 } from './aides.mjs';
import { section, dMax, reliesEpais, geodesique, partInterieure, SEUIL } from './mesures.mjs';

const GRAINES = [1, 2, 3, 4, 5];
const SECTIONS = [36, 45, 54];

/**
 * Joue 120 s d'une scène du cordon. `une` : l'instant à partir duquel chacune des trois sections n'est plus traversée
 * que par une seule veine épaisse ; largeur moyenne des sections et cellules à 120 s ; ce que chaque gisement a perdu
 * entre 110 et 120 s (sucre par seconde).
 */
function jouerCordon(scene) {
  const { monde, org } = scene, L = monde.L;
  const reste = (gx, gy) => { let s = 0; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) s += monde.reserve[0][(gy + y) * L + gx + x]; return s; };
  let une = 0, avantLoin = 0, avantCoeur = 0;
  for (let t = 1; t <= 1200; t++) {
    avancer(monde);
    if (t % 10) continue;
    const s = t / 10;
    if (Math.max(...SECTIONS.map(x => section(monde, org, x).veines)) !== 1) une = s + 1;
    if (s === 110) { avantLoin = reste(68, 20); avantCoeur = reste(22, 20); }
  }
  const largeur = SECTIONS.reduce((somme, x) => somme + section(monde, org, x).largeur, 0) / 3;
  return { une, largeur, cellules: org.n, extraitLoin: (avantLoin - reste(68, 20)) / 10, extraitCoeur: (avantCoeur - reste(22, 20)) / 10 };
}

// La scène du cordon ne tire rien au hasard qui compte (aucune pointe servie, maille exacte) : toutes les graines y
// donnent la même partie, au bit près (test suivant). Les deux tests du cordon jouent donc une seule partie (graine 7), comme
// l'expérience 1a du prototype. Avec le bruit des longueurs d'arêtes tiré à la graine (bruitLongueur 0,15, graines 1 à
// 5), les parties varient, mais les sections gardent plus d'une veine épaisse au-delà de 120 s dans 9 parties sur 10 :
// les seuils du prototype, mesurés sur la maille exacte, ne s'y appliquent pas.
test('émergence : la scène du cordon ne dépend pas de la graine (mêmes mesures et même corps au bit près à 120 s, graines 1, 2 et 7)', () => {
  // (la note des pointes, elle, dépend de la graine, mais aucune pointe n'est servie dans le cordon)
  const corps = monde => [monde.proprio, monde.m, monde.D, monde.empreinte, monde.phi[0], monde.provision[0], monde.reserve[0]];
  for (const deuxGisements of [false, true]) {
    const s7 = sceneCordon({ graine: 7, deuxGisements }), r7 = jouerCordon(s7);
    for (const graine of [1, 2]) {
      const s = sceneCordon({ graine, deuxGisements }), r = jouerCordon(s);
      assert.deepEqual(r, r7, `graine ${graine}`);
      assert.deepEqual(corps(s.monde), corps(s7.monde), `graine ${graine}`);
    }
  }
});

test('émergence : un tronc net relie deux gisements servis (bande de 11 cellules entre deux gisements, cœur sur l\'un)', () => {
  {
    const graine = 7, scene = sceneCordon({ graine, deuxGisements: true }), r = jouerCordon(scene), m = `graine ${graine} : ${JSON.stringify(r)}`;
    // prototype : une seule veine épaisse sur les trois sections dès 80 s ; largeur 5,00 à 60 s, 3,67 à 120 s ;
    // les deux gisements servis (2,3 et 2,6 de sucre par seconde à 120 s) ; 221 cellules sur 572 à 120 s
    assert.ok(r.une <= 90, m);
    assert.ok(r.largeur <= 5, m);
    assert.ok(r.extraitLoin >= 1 && r.extraitCoeur >= 1, m);
    assert.ok(r.cellules <= 0.45 * 572, m);
    // le tronc est fait de veines épaisses d'un gisement à l'autre : depuis le cœur, il atteint le gisement lointain
    assert.deepEqual(reliesEpais(scene.monde, scene.org).gisements, [1, 2], m);
  }
});

test('émergence : le tissu inutile se résorbe (le cordon de 11 cellules de large devient un tronc et sa gaine)', () => {
  {
    const graine = 7, r = jouerCordon(sceneCordon({ graine })), m = `graine ${graine} : ${JSON.stringify(r)}`;
    // prototype : une seule veine épaisse dès 81 s, largeur 3,33 à 120 s (≤ 3,5 dès 95 s), 175 cellules sur 572 à 120 s.
    // Règle du cahier (morts en deux phases, lues sur l'état du début de l'étape, sans effet d'ordre ; cahier du jalon 1,
    // § 7.4, tâche 6) : une seule veine à 91 s, largeur 3,667, 177 cellules ; le prototype enchaîne ses morts dans l'ordre
    // du balayage, d'où l'écart (établi par mutation au lot 0b). Arbitrage 3 du directeur sur le lot 0b : l'implémentation
    // suit le texte (vérifiée par le correcteur), et le seuil se recale avec les marges de l'ancien seuil sur le prototype,
    // +11 % sur l'instant (81 → 90 ; 91 → 101) et +5 % sur la largeur (3,33 → 3,5 ; 3,667 → 3,85).
    assert.ok(r.une <= 101, m);
    assert.ok(r.largeur <= 3.85, m);
    assert.ok(r.cellules <= 0.35 * 572, m);
  }
});

// L'exploration sans cible, graine par graine contre le prototype à la même convergence (cellules à 300 s et à 600 s,
// graines 1 à 5), puis des seuils proches des mesures des deux modèles.
// Jusqu'à 300 s, les deux modèles jouent la même partie : cellules à 8 % près, même morceau du cœur (62 et 67 cellules
// pour les graines 1 et 2 dans l'un comme dans l'autre), cœur sur la même case. À 600 s, les graines 3, 4 et 5 restent à
// 7 % près ; les graines 1 et 2 ne se comparent plus une à une : leur partie se partage entre deux issues selon des
// détails de calcul qui ne changent aucune règle. Le portage lui-même finit la graine 2 à 156 cellules (2,8 %) avec le
// préconditionneur de Jacobi, à 237 (4,3 %) sans départ extrapolé, à 212 (3,8 %) par défaut ; le prototype finit la
// graine 1 à 247 cellules (4,5 %) à sa tolérance par défaut, à 156 à 162 de 10⁻⁶ à 3·10⁻⁴. Le portage y prend l'issue
// large (253 et 212 cellules, contre 162 et 145). Ni les détritus repris (richesseDetritus 0 : mêmes nombres) ni le
// passage du cœur dans le plus grand morceau (coeurMorceau 0 : 233 et 209) n'en sont la cause.
// Contre-épreuve : des blocs d'inhibition de 11 cellules au lieu de 16 (deux fois plus d'exploratrices) passaient les
// anciens seuils (couverture ≤ 0,06, intérieures ≤ 0,2, densité ≤ 0,25) ; ils échouent ici (graine 2 à −16 % à 300 s,
// graines 4 et 5 à +28 % et +31 %, 184 et 164 cellules à 600 s).
// [cellules à 300 s, cellules à 600 s] du prototype final, P="tol=1e-5", graines 1 à 5 (boîte ronde, 9 grains, sans joueur)
// Bissection (correction 4 du lot A, point 6, copies jetables) : passe à a7ef05d (77 cellules à 300 s, graine 2), échoue
// dès 05807ab (lot 0a, tâche 2 : coeurs[], corps délié, cœur provisoire ; 57) et à chaque commit essayé ensuite (54 à
// 6cb0382). Aucune option déclarée ne la rend : coeurMorceau 0 et faimCoeur −1 donnent les mêmes cellules ; sans les
// pointes gelées ni l'absorption coupée du délié (règles sans option, essayées par mutation), 61 à 300 s et 157, 48, 27,
// 119, 124 à 600 s : la partie se défait en déliés. Seuil inchangé : au directeur.
// Bissection à l'intérieur de 05807ab (correction 5 du lot A, point 4) : le corps délié seul l'explique ; sans délié
// (tDelie toujours −1 dans composerCorps, copie jetable) l'essai passe à 05807ab (77 cellules à 300 s, graine 2 ; 229,
// 206, 16, 115, 90 à 600 s), et non sans cœur provisoire, sans migration de faim ou avec le cœur tué replacé (57).
// Cette sous-règle n'explique pas les trois autres essais : pas d'option, au directeur.
// Arbitrage 2 du directeur sur la correction 5 (07/12, 18 h 45) : la cause est démontrée, une règle voulue du J1 (les
// pointes gelées du corps délié, sans lesquelles l'essai passe : bissection à l'intérieur de 05807ab, correction 5,
// point 4 ; à HEAD, copie jetable de la correction 6). L'essai juge une propriété du réseau du prototype, qui n'a pas de
// corps délié : sa scène, et elle seule, neutralise cette règle par l'option déclarée delieGele = 0 (valeur du jeu : 1 ;
// modele.md, § 3.9). Seuils et graines inchangés. La mesure avec les règles du jeu (delieGele = 1) est publiée, sans seuil.
const EXPLO_PROTO = { 1: [63, 162], 2: [76, 145], 3: [52, 15], 4: [61, 115], 5: [52, 95] };
const ISSUES_PARTAGEES = [1, 2];
/** Joue l'exploration sans cible d'une graine (600 s) ; rend, à 300 et à 600 s, cellules, couverture, intérieures et densité. */
function jouerExploration(graine, surcharges) {
  const { monde, org } = sceneReference({ graine, surcharges });
  let libres = 0; for (let i = 0; i < monde.N; i++) if (!monde.mur[i]) libres++;
  const r = [];
  for (const s of [300, 600]) {
    for (let t = 0; t < 3000; t++) avancer(monde);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a], x = i % monde.L, y = (i / monde.L) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    r.push({ s, n: org.n, couverture: org.n / libres, interieure: partInterieure(monde, org), densite: org.n / ((x1 - x0 + 1) * (y1 - y0 + 1)) });
  }
  return r;
}
test('émergence : l\'exploration sans cible reste clairsemée, graine par graine comme le prototype (boîte ronde sans joueur, 600 s ; pointes du délié dégelées, delieGele = 0)', () => {
  // la mesure avec les règles du jeu (delieGele = 1), publiée sans seuil
  console.log(`exploration, règles du jeu (delieGele = 1), cellules à 300 et 600 s : ${GRAINES.map(g => `${g} : ${jouerExploration(g, {}).map(x => x.n).join('/')}`).join(' ; ')}`);
  for (const graine of GRAINES) {
    const proto = EXPLO_PROTO[graine];
    for (const { s, n, couverture, interieure, densite } of jouerExploration(graine, { delieGele: 0 })) {
      const m = `graine ${graine}, ${s} s : ${n} cellules (prototype ${proto[s / 300 - 1]}), couverture ${couverture.toFixed(4)}, intérieures ${interieure.toFixed(3)}, densité ${densite.toFixed(3)}`;
      assert.ok(n > 0, m);
      // la même partie que le prototype à 300 s (portage : de −3 % à +8 %), et à 600 s quand l'issue n'est pas partagée
      // (portage : de 0 à +7 %)
      if (s === 300) assert.ok(Math.abs(n - proto[0]) <= 0.15 * proto[0], m);
      else if (!ISSUES_PARTAGEES.includes(graine)) assert.ok(n <= 1.5 * proto[1], m);
      // prototype à la même convergence : couverture au plus 2,9 % (4,5 % à sa tolérance par défaut), au plus 11 % de
      // cellules intérieures (13 %), au plus 16 % de son rectangle englobant occupé (18 %) ; portage : au plus 4,6 %,
      // 10 % et 18 % (4,8 %, 10 % et 18 % avec Jacobi ou sans départ extrapolé)
      assert.ok(couverture <= 0.05, m);
      assert.ok(interieure <= 0.15, m);
      assert.ok(densite <= 0.22, m);
    }
  }
});

// La famine, jouée 240 s en entier dans chaque graine (une version précédente s'arrêtait à la moitié des cellules perdue,
// vers 179 s : l'assertion de +180 s n'était évaluée que sur 2 graines). Ce qui est robuste : les veines fines meurent
// d'abord (+90 s : survie 0,08 à 0,24 contre 0,82 à 0,87 pour les cellules à veine épaisse, graines 1 à 10). L'effet de
// la distance au cœur est faible : à +180 s, le tiers lointain survit moins que le proche dans chacune des graines 1 à 5
// (écart 0,05 à 0,08), mais pas dans les graines 7, 8 et 9 (0,41 contre 0,38, 0,42 contre 0,35, 0,44 contre 0,43), ni
// dans le prototype sur la graine 7 (0,44 contre 0,41) ; en moyenne sur 5 graines, à +210 et +240 s, le tiers lointain
// est sous le proche sur les graines 1 à 5 comme sur les graines 6 à 10.
// Reste du contrôle du corps (cahier du jalon 1, § 7.3) : l'essai passe aux graines 1 à 20 sans s'affaiblir ; un critère qui
// n'y tient pas devient une mesure publiée au rapport du lot 0a (docs/v2/j1/lot-0a.md), et le directeur tranche. Sur 20
// graines, la base du lot (ac0e1e2) manque déjà « le tiers lointain sous le proche à +180 s, graine par graine » (graines 7,
// 8, 9, 13, 17 et 19) ; avec les cœurs du jalon 1 (migration de faim, cœur tué qui ne renaît pas : 15 cœurs sur 20 meurent
// pendant la famine), elle manque aussi l'écart moyen de 0,03 à +180 s (0,021). Sur les graines 1 à 20, ces deux critères
// sont écrits à part, tels quels, en mesure publiée (essai joué et affiché à chaque fois ; il était marqué « todo »
// jusqu'à l'arbitrage 2 du directeur sur le rapport de correction du corps, qui refuse la marque) ; l'essai d'avant le lot, sur les graines 1 à 5, reste une assertion entière (aucun critère n'est affaibli), comme
// tous les autres critères, sur les 20 graines et sur les 5 premières.
// Bissection (correction 4 du lot A, point 6) : les graines 1 à 5 passent à a7ef05d (lointain / proche 0,368/0,417 à
// 0,352/0,432), échouent dès 05807ab (lot 0a, tâche 2 ; graine 1 0,397/0,395) et à chaque commit essayé ensuite. Options
// déclarées essayées : coeurMorceau 0 (graine 1 0,389/0,360), faimCoeur −1 (0,415/0,344), les deux (chaque graine passe,
// écart moyen 0,030 au lieu de 0,03 au moins, à l'arrondi près : échoue). Seuil inchangé : au directeur.
// Bissection à l'intérieur de 05807ab (correction 5 du lot A, point 4) : graines 1 à 5, le cœur tué jamais replacé
// l'explique ; replacé sur la cellule aux plus grosses veines (comme replacerCoeur à a7ef05d, copie jetable) l'essai
// passe à 05807ab ; sans délié, sans provisoire, sans migration de faim ou à l'onde globale il échoue (graine 1
// 0,397/0,395) ; délié et cœur tué neutralisés ensemble, écart moyen 0,026 : échoue. Graines 1 à 20 : aucune sous-règle
// seule ne le rend (graine 6 0,41/0,34 avec les deux). Pas d'option, au directeur.
// Arbitrage 2 du directeur sur la correction 5 (07/12, 18 h 45) : une option déclarée devait neutraliser, dans cette seule
// scène, la règle nommée par la bissection à l'intérieur de 05807ab (le cœur tué non replacé). À HEAD (correction 6,
// copies jetables), cette règle ne joue plus dans la scène : depuis le refuge du cœur (59bc60c), aucun cœur n'est tué
// pendant la famine des graines 1 à 5 (0 coeurPerdu ; refuges dès +135,4 s en graine 4, et dès +87,7 s en graine 16), et le
// cœur replacé sur la cellule aux plus grosses veines (à sa mort, refuge compris ou non) donne des survies identiques au
// bit près (graine 1 0,4019/0,3952 ; moyennes 0,3942/0,3740). Les autres sous-règles essayées à HEAD ne le rendent pas
// non plus : delieGele 0 (0,3804/0,3782), délié retiré (tDelie toujours −1) seul, avec faimCoeur −1, et avec coeurMorceau 0
// en plus (tiers lointain vide, NaN, en graine 3), faimCoeur −1 (0,3842/0,3750), coeurMorceau 0, les deux, absorption
// rendue au délié, retenueLobe 0 et détresse éteinte (inchangées). Une option sans effet n'est pas posée : l'essai reste
// sur les règles du jeu, rouge, seuil et graines inchangés.
// Arbitrage 3 du directeur sur la correction 5 (graines 1 à 20 ; le cœur bouge avec la migration de faim) : vérifié à la
// correction 6, la distance de l'essai n'est pas prise depuis le départ. « Lointain » et « proche » sont les tiers de la
// distance géodésique dans le corps (pas droits 1, diagonales 1,4 ; tests/mesures.mjs, geodesique) aux cellules des cœurs
// tels qu'ils sont au début de la famine (org.etat.coeurs, relu à 420 s, après la migration d'avant la famine), comme
// le cahier le fait pour J1-06. Rien n'est donc changé : seuil et graines inchangés, l'essai reste rouge avec sa mesure
// (correction 6 : moyennes 0,392/0,379 à +180 s ; lointain au-dessus du proche dans 11 graines sur 20 : 1, 2, 4, 5, 8, 9,
// 13, 14, 16, 19, 20).
const GRAINES_FAMINE = Array.from({ length: 20 }, (_, a) => a + 1);
let famine = null;
/** Joue la famine de chaque graine (une fois pour les deux essais qui suivent) ; rend les survies mesurées. */
function mesurerFamine() {
  if (famine) return famine;
  famine = [];
  for (const graine of GRAINES_FAMINE) {
    const { monde, org } = sceneReference({ graine }), joueur = creerJoueurPrototype(monde, org);
    for (let t = 0; t < 4200; t++) { joueur.tic(); avancer(monde); }
    // à 420 s, toute la nourriture disparaît et le joueur se tait (exp-famine.mjs)
    soumettre(monde, { type: 'viser', org: org.id, x: -1, y: -1 });
    for (let k = 0; k < monde.K; k++) monde.reserve[k].fill(0);
    // distance au cœur le plus proche : un corps séparé du cœur de départ qui a reçu un cœur provisoire (graine 16 depuis
    // le lot 0b, tâche 6 : coupé du cœur de départ à 331 s, cœur provisoire à 349 s) est mesuré depuis son propre cœur ; avec
    // le seul cœur de départ, ses 583 cellules étaient hors d'atteinte, le tiers lointain vide et sa survie NaN
    const n0 = org.n, cellules = Array.from(org.liste.subarray(0, n0)), geo = geodesique(monde, org, org.etat.coeurs.map(c => c.cellule));
    const dist = i => geo[i] < 0 ? Infinity : geo[i], tri = cellules.map(dist).sort((a, b) => a - b), d1 = tri[(n0 / 3) | 0], d2 = tri[(2 * n0 / 3) | 0];
    const tiers = cellules.map(i => dist(i) <= d1 ? 0 : dist(i) <= d2 ? 1 : 2), epaisse = cellules.map(i => dMax(monde, i) >= SEUIL ? 1 : 0);
    const survie = (groupes, g) => { let n = 0, v = 0; cellules.forEach((i, a) => { if (groupes[a] !== g) return; n++; if (monde.proprio[i] === org.id) v++; }); return v / n; };
    const r = { graine, moitie: -1, vus: 0, tard: {} };
    for (let t = 1; t <= 2400; t++) {
      avancer(monde);
      if (t % 10) continue;
      if (r.moitie < 0 && org.n <= n0 / 2) r.moitie = t / 10;
      // prototype (5 graines), à +90 s : survie des cellules à veines fines 0,10 à 0,23, à veine épaisse 0,81 à 0,83
      if (t === 900) { r.fine = survie(epaisse, 0); r.epais = survie(epaisse, 1); r.vus++; }
      // prototype (5 graines), à +180 s : survie du tiers lointain 0,24 à 0,43, du tiers proche 0,39 à 0,48
      // (lointain en dessous dans chaque graine)
      if (t === 1800) { r.loin = survie(tiers, 2); r.proche = survie(tiers, 0); r.vus++; }
      if (t === 2100 || t === 2400) { r.tard[t] = [survie(tiers, 2), survie(tiers, 0)]; r.vus++; }
    }
    famine.push(r);
  }
  return famine;
}
const moy = l => l.reduce((s, v) => s + v, 0) / l.length;

test('émergence : la famine rétracte d\'abord les veines fines, et vide le tiers lointain avant le proche en moyenne à +210 et +240 s (240 s joués en entier, graines 1 à 20)', () => {
  const r = mesurerFamine();
  assert.equal(r.length, GRAINES_FAMINE.length);
  for (const x of r) {
    assert.equal(x.vus, 4, `graine ${x.graine} : chaque mesure est faite`);
    assert.ok(x.fine <= 0.4 * x.epais, `graine ${x.graine}, +90 s : survie veines fines ${x.fine.toFixed(2)}, veine épaisse ${x.epais.toFixed(2)}`);
    // prototype (5 graines) : moitié des cellules perdue en 168 à 185 s, une rétraction progressive
    assert.ok(x.moitie >= 140 && x.moitie <= 220, `graine ${x.graine} : moitié des cellules perdue en ${x.moitie} s`);
  }
  for (const t of [2100, 2400]) for (const groupe of [r, r.filter(x => GRAINES.includes(x.graine))]) {
    const l = moy(groupe.map(x => x.tard[t][0])), p = moy(groupe.map(x => x.tard[t][1]));
    assert.ok(l < p, `survie moyenne à +${t / 10} s, graines ${groupe.map(x => x.graine).join(',')} : lointain ${l.toFixed(3)}, proche ${p.toFixed(3)}`);
  }
});

// L'essai d'avant le lot, tel quel, sur ses graines (1 à 5) : à +180 s, le tiers lointain survit au plus comme le proche
// dans chaque graine, et 0,03 au moins sous lui en moyenne.
test('émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche dans chaque graine, et 0,03 au moins sous lui en moyenne (graines 1 à 5)', () => {
  const r = mesurerFamine().filter(x => GRAINES.includes(x.graine)), loin = r.map(x => x.loin), proche = r.map(x => x.proche);
  assert.equal(r.length, GRAINES.length);
  console.log(`famine, graines 1 à 5, +180 s (lointain / proche) : ${r.map(x => `${x.graine} : ${x.loin.toFixed(4)} / ${x.proche.toFixed(4)}`).join(' ; ')} ; moyennes ${moy(loin).toFixed(4)} / ${moy(proche).toFixed(4)}`);
  for (const x of r) assert.ok(x.loin <= x.proche, `graine ${x.graine}, +180 s : survie tiers lointain ${x.loin.toFixed(3)}, proche ${x.proche.toFixed(3)}`);
  // prototype : 0,36 contre 0,43 en moyenne sur les 5 graines
  assert.ok(moy(loin) <= moy(proche) - 0.03, `survie moyenne à +180 s : lointain ${moy(loin).toFixed(3)}, proche ${moy(proche).toFixed(3)}`);
});

// (Arbitrage 2 du directeur sur le rapport de correction du corps, cahier du jalon 1, fin du § 7.4 : un essai qui échoue
// encore ne se marque pas TODO et garde son seuil ; il reste en échec, ses mesures au rapport, docs/v2/j1/correction-corps.md,
// et le directeur tranche au contrôle du lot A. La marque TODO de cet essai est donc retirée, seuil inchangé.)
test('émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche dans chaque graine, et 0,03 au moins sous lui en moyenne (graines 1 à 20)', () => {
  const r = mesurerFamine(), loin = r.map(x => x.loin), proche = r.map(x => x.proche);
  // la mesure publiée : survie des deux tiers à +180 s, graine par graine, et l'écart moyen
  console.log(`famine, +180 s (lointain / proche) : ${r.map(x => `${x.graine} : ${x.loin.toFixed(3)} / ${x.proche.toFixed(3)}`).join(' ; ')} ; moyennes ${moy(loin).toFixed(3)} / ${moy(proche).toFixed(3)}`);
  for (const x of r) assert.ok(x.loin <= x.proche, `graine ${x.graine}, +180 s : survie tiers lointain ${x.loin.toFixed(2)}, proche ${x.proche.toFixed(2)}`);
  // prototype : 0,36 contre 0,43 en moyenne sur les 5 graines
  assert.ok(moy(loin) <= moy(proche) - 0.03, `survie moyenne à +180 s : lointain ${moy(loin).toFixed(3)}, proche ${moy(proche).toFixed(3)}`);
});

// (Refonte du lot C1 du jalon 3, J3-01 et D-1 : la scène pose le corps du J2, CORPS_J2 de tests/aides.mjs, tissu à 0,5 du
// second nutriment, rien ne périt ; forme d'avant : sceneDeuxNutriments({ graine }) avec les valeurs par défaut d'alors,
// les mêmes. La propriété jugée est celle de ce corps ; les seuils ne changent pas.)
test('émergence : avec deux nutriments, le corps relie les gisements de l\'un à ceux de l\'autre (600 s)', () => {
  for (const graine of GRAINES) {
    const { monde, org, joueurs } = sceneDeuxNutriments({ graine, surcharges: CORPS_J2 });
    // l'extrait de la dernière seconde (5 990 à 6 000) : différence des cumuls (les bilans à 1 Hz, qui la portaient, sont
    // retirés du jeu)
    let extraitAvant = null;
    for (let t = 0; t < 6000; t++) { for (const j of joueurs) j.tic(); avancer(monde); if (monde.tic === 5990) extraitAvant = org.etat.cumul.extrait.slice(); }
    const extrait = org.etat.cumul.extrait.map((v, k) => v - extraitAvant[k]);
    const nutriment = n => monde.etat.gisements[n].k, relies = reliesEpais(monde, org).gisements;
    const sucre = relies.filter(n => nutriment(n) === 0).length, second = relies.filter(n => nutriment(n) === 1).length;
    const m = `graine ${graine} : ${org.n} cellules, reliés au cœur par veines épaisses ${sucre} gisements de sucre et ${second} du second nutriment, extrait ${extrait.map(v => v.toFixed(2))}`;
    // (pas de prototype à deux nutriments : seuils pris sous les mesures du portage, 5 graines : 4 et 2 à 4 gisements
    // reliés, extrait 5,7 à 8,3 et 1,9 à 3,2 par seconde)
    assert.ok(sucre >= 3 && second >= 2, m);
    assert.ok(extrait[0] >= 1 && extrait[1] >= 0.5, m);
  }
});
