// Décision 205 (c) du cahier du J3 (§ 0.87), critère 205-1 (docs/v2/s1/lot-t2b-1c.md ; sa fumée : tests/sondes-t2b1c.test.mjs) : l'aperçu d'un Appel est-il le passage que la pose trace ?
//
//   nice -n 19 node tools/sondes/apercu-205.mjs points [<a-b>] [--lieux eveil,detour,contact,lampe] [--json]
//   nice -n 19 node tools/sondes/apercu-205.mjs image [--images 3000] [--tours 5] [--json]
//
// - points : dans une partie qui se joue (des Appels et des rétractations tirés au sort, un morceau délié un instant sur deux), à cinq instants, dix cellules visées au hasard, une sur deux près d'une rivale
//   s'il s'en montre une, où l'écran poserait un Appel (cibleAppel, sans aimant). L'aperçu se lit de la trame seule (passage-appel.js) ; l'Appel se pose sur une jumelle de la partie, par la commande du joueur, au tic suivant. `memes` : les
//   mêmes sommets, tous. `bras` : de combien de cases la cellule qui sert l'Appel, une fois posé, est loin de celle d'où part l'aperçu. Cinq graines font 1 000 points.
// - image : ce que coûte une image pendant qu'on vise (le contrôle, puis la toile des marques, sans la peinture) là où l'Appel va droit, et la même sans l'aperçu ; un tic toutes les six images, la
//   cible change de cellule à chaque image, le pire. La vraie image a aussi le corps, le panneau et la peinture : la part de l'aperçu y est plus petite.
import { pathToFileURL } from 'node:url';
import { avancerJumelle, avancerPartie, copierDans, creerJumelle, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { soumettre } from '../../src/logique/monde.js';
import { creerAlea } from '../../src/logique/alea.js';
import { creerLecteur, PS_SOMMETS, PL_SANS_APPEL, JOUEUR, PROPRIO_LIBRE, PROPRIO_MUR } from '../../src/interface/lecteur-trame.js';
import { apercuAppel } from '../../src/interface/passage-appel.js';
import { cibleAppel } from '../../src/interface/selection.js';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { creerLentilles } from '../../src/interface/lentilles.js';
import { disposition } from '../../src/interface/hud.js';
import { lireLieu } from '../automates/scriptes.mjs';

export const LIEUX = Object.freeze(['eveil', 'detour', 'contact', 'lampe']);
const INSTANTS = [63, 304, 1205, 2406, 3607], PAR_INSTANT = 10, PRES = 12;

/** Une cellule où l'écran poserait un Appel neuf, tirée au sort, et son type ; `pres` : à PRES cases au plus d'une rivale que la trame montre, s'il y en a une. */
function viser(v, alea, pres = false) {
  const R = []; if (pres) for (let i = 0; i < v.N; i++) if (v.proprio[i] > JOUEUR && v.proprio[i] !== PROPRIO_MUR) R.push(i);
  for (;;) {
    const r = R.length > 0 ? R[alea.entier(R.length)] : -1, x = r < 0 ? alea.entier(v.W) : r % v.W + alea.entier(2 * PRES + 1) - PRES, y = r < 0 ? alea.entier(v.H) : Math.floor(r / v.W) + alea.entier(2 * PRES + 1) - PRES;
    if (!(x >= 0 && y >= 0 && x < v.W && y < v.H) || v.proprio[y * v.W + x] !== PROPRIO_LIBRE) continue;
    const c = cibleAppel(v, x + 0.5, y + 0.5, 10, 0, { x: x + 0.5, y: y + 0.5 });
    if (c !== null) return c;
  }
}
/** Les points d'une partie : `{ lieu, graine, tic, x, y, sommets, memes, bras, sans }` ; `sans` : ses cellules du joueur d'où ne part aucun Appel ; `limite` : l'aperçu dit « à la limite de ta portée » ; `refus` : l'ordre refusé, ou déjà atteint, un autre point le remplace. */
export function comparer(nom, graine, { instants = INSTANTS, par = PAR_INSTANT } = {}) {
  const P = creerPartie(lireLieu(nom), { graine }), J = creerJumelle(P), m = mondeDe(P), alea = creerAlea(1000 * graine + LIEUX.indexOf(nom)), lecteur = creerLecteur(), S = new Int32Array(2 * PS_SOMMETS), points = [];
  const libres = () => m.organismes[1].etat.jetons.filter(j => j.etat === 0).length, duCorps = () => { const o = m.organismes[1]; return o.liste[alea.entier(o.n)]; };
  for (let k = 0; k < instants.length; k++) {
    while (m.tic < instants[k]) {
      if (m.tic % 50 === 10) {
        const t = prendreTrame(P), v = t === null ? null : lecteur.lire(t.buffer);
        if (v !== null) {
          // un Appel de plus tant qu'il en reste un pour l'essai ; sinon une branche à rétracter (la règle refuse celle d'un Appel ou d'un cœur)
          if (libres() > 1) { const c = viser(v, alea); soumettreJoueur(P, { type: 'appeler', x: c.x, y: c.y, typeAppel: c.typeAppel }); } else for (let n = 0; n < 8; n++) { const i = duCorps(); soumettreJoueur(P, { type: 'rendre', x: i % m.L, y: (i - i % m.L) / m.L }); }
          rendreTrame(P, t.buffer);
        }
      }
      // un instant sur deux, un morceau délié autour d'une cellule du corps (la moitié au plus), et des branches qui se rétractent : les cellules d'où ne part aucun Appel
      if (m.tic === instants[k] - 1 && k % 2 === 1) {
        const i = duCorps(), o = m.organismes[1]; let n = 0; for (let a = 0; a < o.n && 2 * n < o.n; a++) { const c = o.liste[a]; if (Math.max(Math.abs(c % m.L - i % m.L), Math.abs((c / m.L | 0) - (i / m.L | 0))) <= 6) { m.tDelie[c] = m.tic; n++; } }
        for (let n = 0; n < 40; n++) { const c = duCorps(); soumettreJoueur(P, { type: 'rendre', x: c % m.L, y: (c - c % m.L) / m.L }); }
      }
      if (avancerPartie(P, 1, { auDela: true }) === 0) return points;
      evenements(P);
      const r = m.tic === instants[k] ? null : prendreTrame(P); if (r !== null) rendreTrame(P, r.buffer);
    }
    const t = prendreTrame(P), v = lecteur.lire(t.buffer);
    let sans = 0; for (let i = 0; i < v.N; i++) if ((v.porteeLame[i] & PL_SANS_APPEL) !== 0) sans++;
    for (let q = 0, r = 0; q < par && r < 20 * par; r++) {
      const c = viser(v, alea, r % 2 === 1), n = apercuAppel(v, c.x, c.y, S), p = { lieu: nom, graine, tic: m.tic, x: c.x, y: c.y, sommets: Math.abs(n) / 2, sans, ...(n < 0 ? { limite: true } : {}) };
      copierDans(J, P); const o = J.monde.organismes[1], avant = o.etat.numeroIntention;
      if (o.etat.jetons.every(j => j.etat !== 0)) Object.assign(o.etat.jetons[0], { etat: 0, fin: -1 });   // (un Appel libre de plus : la pose se juge, pas le jeton)
      soumettre(J.monde, { org: 1, type: 'appeler', x: c.x, y: c.y, typeAppel: c.typeAppel }); avancerJumelle(J, 1);
      const e = o.etat.intentions.find(a => a.n > avant);
      if (e === undefined) p.refus = true;   // trop loin, déjà là, ou atteint aussitôt : aucun passage, un autre point
      else { p.memes = e.passage.every((x, r) => x === S[r]); p.bras = Math.max(Math.abs(e.tete % m.L - S[0]), Math.abs(Math.floor(e.tete / m.L) - S[1])); q++; }
      points.push(p);
    }
    rendreTrame(P, t.buffer);
  }
  return points;
}
/** Le résumé : par lieu et en tout, les points posés, les mêmes, ceux dont le passage tourne, ceux pris pendant qu'une cellule du joueur ne sert aucun Appel, et l'écart du bras (le plus grand, et la part à plus de deux cases) ; `refuses`, les points que la règle refuse, `promis`, ceux d'entre eux que l'aperçu promettait quand même, et `limiteRefus`, ceux où il disait « à la limite de ta portée » ; `limite`, les points posés où il le disait aussi. */
export function resumerPoints(L) {
  const un = l => { const p = l.filter(x => x.refus !== true), non = l.filter(x => x.refus === true); return { refuses: non.length, promis: non.filter(x => x.sommets > 1 && x.limite !== true).length, limiteRefus: non.filter(x => x.limite === true).length, limite: p.filter(x => x.limite === true).length, points: p.length, memes: p.filter(x => x.memes).length, tournent: p.filter(x => x.sommets > 2).length, sans: p.filter(x => x.sans > 0).length, bras: p.reduce((n, x) => Math.max(n, x.bras), 0), brasLoin: p.filter(x => x.bras > 2).length, refus: l.length - p.length }; };
  return { ...Object.fromEntries([...new Set(L.map(x => x.lieu))].map(n => [n, un(L.filter(x => x.lieu === n))])), tout: un(L) };
}

/** Une image pendant qu'on vise, à Premier contact : `{ avec, sans, rapport }`, en microsecondes, la médiane de `tours` tours de `images` images chacun, alternés. */
export function couterImage({ images = 3000, tours = 5, graine = 1, tic = 1500, armer = true } = {}) {
  const source = lireLieu('contact'), P = creerPartie(source, { graine }), b = source.murs.boiteRonde, d = disposition(1400, 966, { j2: true, u1: true }), trames = [];
  for (const [t, x, y] of [[10, 45, 61], [10, 70, 42]]) { avancerPartie(P, t - mondeDe(P).tic); soumettreJoueur(P, { type: 'appeler', x, y, typeAppel: 'etendue' }); }
  while (mondeDe(P).tic < tic + 60) { if (avancerPartie(P, 1) === 0) break; const t = prendreTrame(P); if (t === null) continue; if (t.tic >= tic) trames.push(t.buffer.slice(0)); rendreTrame(P, t.buffer); }
  const bras = droit => {
    const camera = creerCamera({ largeur: source.largeur, hauteur: source.hauteur, j2: true }); redimensionner(camera, 1400, 966, d.marges); poserBoite(camera, { cx: b.cx + 0.5, cy: b.cy + 0.5, rayon: b.rayon + 0.5 });
    const ctl = creerControle({ camera, notions: source.notions, priorite: true, coeurFixe: true, appelDroit: droit }), toile = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }), lecteur = creerLecteur();
    let t = 0;
    return n => {
      ctl.trame(lecteur.lire(trames[0])); if (armer && ctl.etat().arme !== 'dabord') ctl.bouton('ordre', 'dabord');
      let vises = 0; const t0 = performance.now();
      for (let k = 0; k < n; k++) {
        const v = k % 6 === 0 ? lecteur.lire(trames[(k / 6) % trames.length]) : null; if (v !== null) ctl.trame(v);
        const a = 0.37 * k, r = 10 + 30 * ((k * 0.013) % 1), q = versEcran(camera, b.cx + r * Math.cos(a), b.cy + r * Math.sin(a));
        t += 16; ctl.gestes.pointeur({ phase: 'bouge', id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: -1 }); ctl.image(t, 0.016);
        const e = ctl.etat(); if (e.visee?.trait) vises++;
        toile.dessiner(lecteurVue(lecteur, trames, k), e, camera, { largeur: 1400, hauteur: 966, u1: true, eviter: [], eviterRessenti: [] });
      }
      return { us: 1000 * (performance.now() - t0) / n, vises };
    };
  };
  const vues = new Map();
  function lecteurVue(l, T, k) { const r = Math.floor(k / 6) % T.length; let v = vues.get(l); if (v === undefined || v.r !== r) { v = { r, vue: l.lire(T[r]) }; vues.set(l, v); } return v.vue; }
  const avec = bras(true), sans = bras(false), A = [], B = []; let vises = 0;
  avec(images); sans(images);
  for (let k = 0; k < tours; k++) { const x = avec(images), y = sans(images); A.push(x.us); B.push(y.us); vises += x.vises; if (y.vises !== 0) throw new Error('un trait sans la donnée du lieu'); }
  const median = l => [...l].sort((x, y) => x - y)[l.length >> 1], a1 = x => Math.round(10 * x) / 10;
  return { images: images * tours, vises, avec: a1(median(A)), sans: a1(median(B)), rapport: Math.round(1000 * median(A) / median(B)) / 1000 };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [quoi, ...reste] = process.argv.slice(2), opt = (n, d) => { const k = reste.indexOf(`--${n}`); return k < 0 ? d : reste[k + 1]; }, json = reste.includes('--json');
  const lieux = opt('lieux', LIEUX.join(',')).split(','), [a, b] = (/^\d+-\d+$/.test(reste[0] ?? '') ? reste[0] : '1-5').split('-').map(Number);
  if ((quoi !== 'points' && quoi !== 'image') || lieux.some(l => !LIEUX.includes(l)) || !(a >= 1 && b >= a)) { console.error('usage : apercu-205.mjs points [<a-b>] [--lieux eveil,detour,contact,lampe] [--json] | image [--images n] [--tours n] [--json]'); process.exit(2); }
  if (quoi === 'image') { const r = { quoi, ...couterImage({ images: Number(opt('images', 3000)), tours: Number(opt('tours', 5)) }) }; console.log(json ? JSON.stringify(r) : `une image qui vise : ${r.avec} µs avec l'aperçu, ${r.sans} sans, × ${r.rapport} (${r.vises} traits en ${r.images} images)`); process.exit(0); }
  const L = [];
  for (const l of lieux) for (let g = a; g <= b; g++) L.push(...comparer(l, g));
  if (json) for (const p of L) console.log(JSON.stringify(p));
  const R = resumerPoints(L); (json ? console.error : console.log)(JSON.stringify(R));
  process.exit(R.tout.memes === R.tout.points ? 0 : 1);
}
