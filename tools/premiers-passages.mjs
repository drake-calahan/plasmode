// PLASMODE v2 — premiers passages du lot 0b (cahier du jalon 2, § 7.3, tâche 7), publiés sans valeur de verdict (§ 0.6,
// décision 22 : le verdict est celui de L, avec l'expert).
//
//   nice -n 19 node tools/premiers-passages.mjs --cadran [--graines 1-5] [--sortie f.jsonl]
//       J2-16 (cadran), J2-17 (croisements de coupe), J2-18 (b) (vie des Boucles au Franc) et J2-22 (Murray), joués par
//       le joueur scripté de la place de référence (option cran), 6 000 tics par partie. Par graine : Calme sans coupe,
//       avec coupes, avec la seule coupe du tic 3 000 ; Franc sans coupe ; Fort sans coupe et avec coupes.
//   nice -n 19 node tools/premiers-passages.mjs --scenes [--graines 1-5] [--duree 6000] [--sortie f.jsonl]
//       J2-18 (a) (part des structures vivant 300 tics ou plus) et (c), J2-19 (a) (retours des Troncs, lecture stricte)
//       et J2-21 (types visibles aux tics 1 200, 3 000 et 4 800), sur les scènes reference (partie, joueur scripté),
//       jeu et obstacle (tests/aides-structures.mjs, joueur scripté).
//   node tools/premiers-passages.mjs --agreger f1.jsonl,f2.jsonl
//
// Choix de l'outil (au directeur, rapport du lot 0b) :
//  - la notion coupe est ouverte dans toutes les parties de --cadran (l'arène coupe, pas le joueur ; la place de
//    référence de partie.js n'ouvre que appel et visee) ; elle ne sert qu'aux coupes de l'arène ;
//  - la coupe vise le Pont visible de plus grand Σ flux (attribut flux du Pont, Σ|Qm| de son segment) sur les 600 tics
//    d'avant, échantillonné tous les 10 tics ; segment perpendiculaire au squelette à la puce (cellule de l'empreinte la
//    plus proche du barycentre, comme trame.js), de puce − 2·n à puce + 2·n, n la normale unitaire, arrondi aux
//    cellules ; la direction du squelette est l'axe principal des cellules de l'empreinte à au plus 3 cellules de la
//    puce ;
//  - revenu : le cumul extrait de l'organisme 1 (tous nutriments), par pouls (60 tics) et sur 6 000 tics ;
//  - vie d'une structure : de son tic d'annonce (depuis) à sa dernière observation (vu), par identité ; une vie coupée
//    par la fin de la partie compte pour sa durée observée (Choix 13).

import { readFileSync, appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, evenements, etatPartie, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';
import { avancer } from '../src/logique/monde.js';
import { lireStructures, tableauDeBord } from '../src/logique/structures/index.js';
import { murrayMonde, mediane } from './murray.mjs';
import { releveRetours } from './stabilite-structures.mjs';
import { sceneJeu, sceneObstacle } from '../tests/aides-structures.mjs';

const COUPES = [1200, 2400, 3600, 4800], DUREE = 6000, POULS = 60;

/** Le segment de coupe d'une structure visible : perpendiculaire au squelette à sa puce, de puce − 2n à puce + 2n. */
export function segmentCoupe(cellules, L) {
  let sx = 0, sy = 0; const n = cellules.length;
  for (let a = 0; a < n; a++) { sx += cellules[a] % L; sy += (cellules[a] / L) | 0; }
  let puce = -1, bd = Infinity;
  for (let a = 0; a < n; a++) {
    const i = cellules[a], dx = (i % L) * n - sx, dy = ((i / L) | 0) * n - sy, d = dx * dx + dy * dy;
    if (d < bd || (d === bd && i < puce)) { bd = d; puce = i; }
  }
  const px = puce % L, py = (puce / L) | 0;
  let mx = 0, my = 0, c = 0;
  for (let a = 0; a < n; a++) { const x = cellules[a] % L - px, y = ((cellules[a] / L) | 0) - py; if (x * x + y * y <= 9) { mx += x; my += y; c++; } }
  mx /= c; my /= c;
  let xx = 0, xy = 0, yy = 0;
  for (let a = 0; a < n; a++) { const x = cellules[a] % L - px, y = ((cellules[a] / L) | 0) - py; if (x * x + y * y <= 9) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; } }
  const th = 0.5 * Math.atan2(2 * xy, xx - yy), tx = Math.cos(th), ty = Math.sin(th), nx = -ty, ny = tx;
  return { puce, x0: Math.round(px - 2 * nx), y0: Math.round(py - 2 * ny), x1: Math.round(px + 2 * nx), y1: Math.round(py + 2 * ny) };
}

const extraitTotal = org => { const e = org.etat.cumul.extrait; let s = 0; for (let k = 0; k < e.length; k++) s += e[k]; return s; };

/** Une partie de la place de référence, joueur scripté, cran bloqué ; coupes aux tics `coupes`. */
function partieCadran(graine, cran, coupes, { murray = false } = {}) {
  const t0 = performance.now();
  const P = creerPartie({ scene: 'reference', joueur: true, cran }, { graine });
  const m = mondeDe(P), org = m.organismes[1];
  if (Array.isArray(m.notions) && !m.notions.includes('coupe')) m.notions = [...m.notions, 'coupe'];
  const sortie = [], flux = new Map(), boucles = new Map(), revenu = [], coupesFaites = [];
  let prec = 0, j16 = null, j22 = null, perdu = null;
  for (let t = 0; t < DUREE; t++) {
    avancerPartie(P, 1, { auDela: true });
    const ev = evenements(P), tic = m.tic;
    for (const e of ev) if (e.type === 'coupe' && e.org === 1 && coupesFaites.length && coupesFaites[coupesFaites.length - 1].cellules === null) coupesFaites[coupesFaites.length - 1].cellules = e.cellules;
    if (tic % POULS === 0) { const x = extraitTotal(org); revenu.push(x - prec); prec = x; }
    if (tic % 10 === 0) {
      const n = lireStructures(m, org, sortie);
      for (let k = 0; k < n; k++) {
        const s = sortie[k];
        if (s.type === 'pont') { let l = flux.get(s.id); if (!l) flux.set(s.id, l = []); l.push([tic, s.a.flux]); }
        if (s.type === 'boucle') { const b = boucles.get(s.id); if (!b) boucles.set(s.id, { depuis: s.depuis, vu: s.vu }); else { b.vu = Math.max(b.vu, s.vu); b.depuis = Math.min(b.depuis, s.depuis); } }
      }
    }
    if (tic === 3000) {
      const tb = tableauDeBord(m, org, {});
      j16 = { ponts: tb.fragilite, boucles: tb.cycles, cellules: org.n };
      if (murray) { const r = murrayMonde(m, org); j22 = { jonctions: r.jonctions, exclues: r.exclues, alphas: r.alphas, mediane: r.mediane }; }
    }
    if (coupes.includes(tic)) {
      // le Pont visible de plus grand Σ flux sur les 600 tics d'avant
      const n = lireStructures(m, org, sortie); let cible = null, best = -1;
      for (let k = 0; k < n; k++) {
        const s = sortie[k]; if (s.type !== 'pont') continue;
        let somme = 0; for (const [u, f] of flux.get(s.id) || []) if (u > tic - 600) somme += f;
        if (somme > best || (somme === best && s.numero < cible.numero)) { best = somme; cible = s; }
      }
      if (cible) {
        const seg = segmentCoupe(Array.from(cible.cellules), m.L);
        soumettreJoueur(P, { type: 'couper', x0: seg.x0, y0: seg.y0, x1: seg.x1, y1: seg.y1 });
        coupesFaites.push({ tic, pont: cible.id, sommeFlux: best, ...seg, cellules: null });
      } else coupesFaites.push({ tic, pont: null });
    }
    if (etatPartie(P).etat === 'perdu') { perdu = tic; break; }
  }
  const vies = [...boucles.values()].map(b => b.vu - b.depuis);
  return { cran, coupes, tic: m.tic, perdu, revenuTotal: extraitTotal(org), revenu, j16, j22, coupesFaites, boucles: vies, cellules: org.n, temps: (performance.now() - t0) / 1000 };
}

function graineCadran(graine) {
  const calme = partieCadran(graine, 1, []), calmeC = partieCadran(graine, 1, COUPES), calme3 = partieCadran(graine, 1, [3000]);
  const franc = partieCadran(graine, 2, [], { murray: true });
  const fort = partieCadran(graine, 4, []), fortC = partieCadran(graine, 4, COUPES);
  // J2-17 (b) : plus longue suite de pouls (après la coupe du tic 3 000) où le revenu perd au moins 30 % contre la partie
  // appariée sans coupe
  let suite = 0, plus = 0;
  for (let p = 3000 / POULS; p < Math.min(calme.revenu.length, calme3.revenu.length); p++) {
    const r0 = calme.revenu[p], r1 = calme3.revenu[p];
    if (r0 > 0 && r1 <= 0.7 * r0) { suite++; if (suite > plus) plus = suite; } else suite = 0;
  }
  const resume = x => ({ cran: x.cran, coupes: x.coupes.length, tic: x.tic, perdu: x.perdu, revenuTotal: x.revenuTotal, coupesFaites: x.coupesFaites, cellules: x.cellules, temps: x.temps });
  return {
    passage: 'cadran', graine,
    j16: { calme: calme.j16, franc: franc.j16, fort: fort.j16 },
    j17: {
      sansCoupe: { calme: calme.revenuTotal, fort: fort.revenuTotal, gainCalme: (calme.revenuTotal - fort.revenuTotal) / fort.revenuTotal },
      avecCoupes: { calme: calmeC.revenuTotal, fort: fortC.revenuTotal, gainFort: (fortC.revenuTotal - calmeC.revenuTotal) / calmeC.revenuTotal },
      b: { coupe: calme3.coupesFaites[0], plusLongueSuite: plus },
    },
    j18b: { boucles: franc.boucles, mediane: mediane(franc.boucles) },
    j22: franc.j22,
    parties: [calme, calmeC, calme3, franc, fort, fortC].map(resume),
  };
}

// ---------------------------------------------------------------- scènes : J2-18 (a, c), J2-19 (a), J2-21

const INSTANTS = [1200, 3000, 4800];

function graineScene(scene, graine, duree) {
  const t0 = performance.now();
  let monde, org, tic;
  if (scene === 'reference') {
    const P = creerPartie({ scene: 'reference', joueur: true }, { graine }); monde = mondeDe(P); org = monde.organismes[1];
    tic = () => { avancerPartie(P, 1, { auDela: true }); return etatPartie(P).etat === 'perdu'; };
  } else {
    const s = (scene === 'obstacle' ? sceneObstacle : sceneJeu)({ graine });
    monde = s.monde; org = s.org; const j = s.joueur;
    tic = () => { j.tic(); avancer(monde); return false; };
  }
  const sortie = [], vies = new Map(), R3 = releveRetours({ dt: monde.dt }), types = {};
  let perdu = null;
  for (let t = 0; t < duree; t++) {
    const fin = tic();
    if (monde.tic % 10 === 0) {
      const n = lireStructures(monde, org, sortie);
      R3.passe(monde.tic, sortie);
      for (let k = 0; k < n; k++) {
        const s = sortie[k], v = vies.get(s.id);
        if (!v) vies.set(s.id, { type: s.type, depuis: s.depuis, vu: s.vu }); else { v.vu = Math.max(v.vu, s.vu); v.depuis = Math.min(v.depuis, s.depuis); }
      }
      if (INSTANTS.includes(monde.tic)) types[monde.tic] = [...new Set(sortie.slice(0, n).map(s => s.type))].sort();
    }
    if (fin) { perdu = monde.tic; break; }
  }
  const l = [...vies.values()].map(v => ({ type: v.type, vie: v.vu - v.depuis }));
  const longues = [...vies.values()].filter(v => v.vu - v.depuis >= 300);
  const bilan = R3.bilan(), tr = bilan.tronc || { vies: 0, retours: 0 };
  return {
    passage: 'scenes', scene, graine, tic: monde.tic, perdu,
    j18a: { structures: l.length, au300: longues.length, parType: Object.fromEntries([...new Set(l.map(x => x.type))].map(ty => [ty, { n: l.filter(x => x.type === ty).length, au300: l.filter(x => x.type === ty && x.vie >= 300).length }])) },
    j18c: { suivies300: longues.length, instantMedian300: mediane(longues.map(v => v.depuis + 300)) },
    j19a: { troncsAnnonces: tr.vies, retours: tr.retours, parTronc: tr.vies ? tr.retours / tr.vies : 0 },
    j21: Object.fromEntries(INSTANTS.map(i => [i, types[i] ? { types: types[i], n: types[i].length } : null])),
    cellules: org.n, temps: (performance.now() - t0) / 1000,
  };
}

// ---------------------------------------------------------------- agrégation

export function agreger(lignes) {
  const C = lignes.filter(l => l.passage === 'cadran'), S = lignes.filter(l => l.passage === 'scenes');
  const moy = v => { const w = v.filter(x => x !== null && x !== undefined && Number.isFinite(x)); return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null; };
  const r = {};
  if (C.length) {
    const cran = k => ({ ponts: moy(C.map(l => l.j16[k] && l.j16[k].ponts)), boucles: moy(C.map(l => l.j16[k] && l.j16[k].boucles)), cellules: moy(C.map(l => l.j16[k] && l.j16[k].cellules)) });
    const j16 = { calme: cran('calme'), franc: cran('franc'), fort: cran('fort') };
    const s = k => C.reduce((a, l) => a + l.j17[k.split('.')[0]][k.split('.')[1]], 0);
    const Rc = s('sansCoupe.calme'), Rf = s('sansCoupe.fort'), RcC = s('avecCoupes.calme'), RfC = s('avecCoupes.fort');
    const vies = C.flatMap(l => l.j18b.boucles);
    const med22 = C.map(l => l.j22 && l.j22.mediane).filter(x => x !== null && x !== undefined);
    r.cadran = {
      graines: C.map(l => l.graine).sort((a, b) => a - b),
      j16: { ...j16, seuilsLus: { calmePonts095: j16.calme.ponts >= 0.95, francBoucles1: j16.franc.boucles >= 1, fortBoucles3Ponts085: j16.fort.boucles >= 3 && j16.fort.ponts <= 0.85 } },
      j17: {
        sansCoupe: { Rcalme: Rc, Rfort: Rf, gainCalme: (Rc - Rf) / Rf, seuil: 0.10 },
        avecCoupes: { Rcalme: RcC, Rfort: RfC, gainFort: (RfC - RcC) / RcC, seuil: 0.15 },
        appariesSansCoupeCalmeDevant: C.filter(l => l.j17.sansCoupe.gainCalme >= 0.10).length,
        appariesAvecCoupesFortDevant: C.filter(l => l.j17.avecCoupes.gainFort >= 0.15).length,
        b: { moyennePlusLongueSuite: moy(C.map(l => l.j17.b.plusLongueSuite)), seuil: 5, coupesFaites: C.filter(l => l.j17.b.coupe && l.j17.b.coupe.pont).length },
        coupesAvecPont: C.reduce((a, l) => a + l.parties.reduce((b, p) => b + p.coupesFaites.filter(c => c.pont).length, 0), 0),
        coupesDemandees: C.reduce((a, l) => a + l.parties.reduce((b, p) => b + p.coupesFaites.length, 0), 0),
      },
      j18b: { boucles: vies.length, medianeVie: mediane(vies), seuil: 900, grainesSansBoucle: C.filter(l => l.j18b.boucles.length === 0).length },
      j22: { grainesAvecAlpha: med22.length, jonctions: C.reduce((a, l) => a + (l.j22 ? l.j22.jonctions : 0), 0), exclues: C.reduce((a, l) => a + (l.j22 ? l.j22.exclues : 0), 0), medianeDesGraines: mediane(med22), seuil: [2.5, 3.3] },
      perdues: C.reduce((a, l) => a + l.parties.filter(p => p.perdu !== null).length, 0),
      temps: C.reduce((a, l) => a + l.parties.reduce((b, p) => b + p.temps, 0), 0),
    };
  }
  if (S.length) {
    const scenes = [...new Set(S.map(l => l.scene))];
    r.scenes = Object.fromEntries(scenes.map(sc => {
      const l = S.filter(x => x.scene === sc), n = l.reduce((a, x) => a + x.j18a.structures, 0), k = l.reduce((a, x) => a + x.j18a.au300, 0);
      const ta = l.reduce((a, x) => a + x.j19a.troncsAnnonces, 0), rt = l.reduce((a, x) => a + x.j19a.retours, 0);
      const j21 = Object.fromEntries(INSTANTS.map((i, a) => [i, { seuil: [2, 4, 6][a], grainesAtteintes: l.filter(x => x.j21[i] && x.j21[i].n >= [2, 4, 6][a]).length, graines: l.length, moyenne: moy(l.map(x => x.j21[i] ? x.j21[i].n : 0)) }]));
      return [sc, {
        graines: l.map(x => x.graine).sort((a, b) => a - b),
        j18a: { structures: n, au300: k, part: n ? k / n : null, seuil: 0.8 },
        j18c: { suivies300: l.reduce((a, x) => a + x.j18c.suivies300, 0), instantMedian300: mediane(l.map(x => x.j18c.instantMedian300).filter(x => x !== null)) },
        j19a: { troncsAnnonces: ta, retours: rt, parTronc: ta ? rt / ta : null, seuil: 0.2 },
        j21,
        perdues: l.filter(x => x.perdu !== null).length,
        temps: l.reduce((a, x) => a + x.temps, 0),
      }];
    }));
  }
  return r;
}

// ---------------------------------------------------------------- ligne de commande

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const o = { graines: [1, 20], duree: DUREE, scenes: ['reference', 'jeu', 'obstacle'] };
  const a = process.argv.slice(2);
  for (let k = 0; k < a.length; k++) {
    const v = a[k];
    if (v === '--cadran') o.mode = 'cadran';
    else if (v === '--scenes') o.mode = 'scenes';
    else if (v === '--scene') o.scenes = a[++k].split(',');
    else if (v === '--graines') { const [x, y] = a[++k].split('-').map(Number); o.graines = [x, y ?? x]; }
    else if (v === '--duree') o.duree = Number(a[++k]);
    else if (v === '--sortie') o.sortie = a[++k];
    else if (v === '--agreger') o.agreger = a[++k].split(',');
    else throw new Error(`premiers-passages : option inconnue ${v}`);
  }
  if (o.agreger) {
    const lignes = o.agreger.flatMap(f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x)));
    console.log(JSON.stringify(agreger(lignes), null, 1));
  } else {
    const ecrire = l => { const s = JSON.stringify(l); if (o.sortie) appendFileSync(o.sortie, s + '\n'); console.log(s.length > 400 ? s.slice(0, 400) + '…' : s); };
    for (let g = o.graines[0]; g <= o.graines[1]; g++) {
      if (o.mode === 'cadran') ecrire(graineCadran(g));
      else if (o.mode === 'scenes') for (const sc of o.scenes) ecrire(graineScene(sc, g, o.duree));
      else throw new Error('premiers-passages : --cadran, --scenes ou --agreger');
    }
  }
}
