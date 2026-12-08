// Page d'essai de la peau (v2.html) : le corps logique du prototype (src/v2/reseau.js, scénario des neuf grains) tourne
// à 10 tics par seconde dans une boîte ronde ; le pilote (src/v2/peau.js) le décrit à la carte graphique ; les agents
// (SimPeau, src/sim.js) l'habillent ; la composition (Renderer.drawPeau, src/render.js) dessine le tout.
//
// Sens unique : logique → pilote → carte graphique. Les seules lectures de la carte graphique sont les outils de banc
// en bas de ce fichier (compter, sonder, mesurer), et rien de ce qu'ils lisent ne retourne à la logique.
//
// Adresse : v2.html?auto          le joueur scripté du prototype tient la barre (sinon : un clic pose la cible)
//           &touch | &profil=1|2  profil téléphone (Fluide) ou ordinateur (Éblouissant) ; par défaut selon l'appareil
//           &aw=512&ah=512     nombre d'agents (largeur × hauteur de leur texture) ; &fin=0.94 texels de piste par unité
//           &f=0|1|2              cran de finesse du profil (défaut 1)
//           &dpr=1.5              densité d'écran à simuler ; &t=300 : partir de la 300e seconde ; &pause ; &tirage=1 : autre hasard des agents
//           &toile=823x707        impose la définition de la toile (pour comparer un coût à la v1 à définition égale)
//           &partie=reference|disque|contact|duelMiroir (&graine=n, &cellules=2000) : la peau habille une partie du jeu, vue par
//                                 sa trame (src/v2/partie-peau.js) ; &graine=n change aussi la graine du scénario des neuf grains
import { createGL } from '../gl.js';
import { SimPeau, setWorldSize } from '../sim.js';
import { Renderer } from '../render.js';
import { pickProfile } from '../quality.js';
import { creerScenario, NEUF_GRAINS } from './scenario.js';
import { Peau, REGLAGES_PEAU } from './peau.js';
import { creerScenarioPartie, sourceDePartie } from './partie-peau.js';
import { rapportChapelet } from '../../tools/banc/peau-mesures.mjs';   // C6 (J2-75) : le repli sur le plus long tronçon (banc)

const q = new URLSearchParams(location.search);
const num = (k, d) => (q.has(k) && q.get(k) !== '' && isFinite(Number(q.get(k))) ? Number(q.get(k)) : d);
const TOUCH = q.has('touch') || (!q.has('pc') && matchMedia('(pointer: coarse)').matches);
const PROF = pickProfile(num('profil', 0), TOUCH);
const CRAN = Math.max(0, Math.min(2, num('f', 1))), AG = PROF.agents[CRAN];
// L'échelle de la v1 à l'écran. À la même définition, la v1 montre son monde à z1 pixels par unité, la v2 le sien à z2 (sa boîte
// ronde remplit la toile) : 0,786 contre 0,987 au téléphone (toile 823 × 707), 0,735 contre 0,873 à l'ordinateur (1264 × 625).
// ECH = z1/z2 convertit une longueur de la v1 en unités de la v2 qui font les mêmes pixels. La piste de la v2 prend, à l'écran, le
// texel de la v1 du même cran (R de src/quality.js, texels par unité de la v1) : finesse = R / ECH texels par unité de la v2 ; les
// agents prennent la vitesse et la portée de capteur de la v1 × ECH (src/v2/peau.js). Les profils de src/quality.js, communs à la
// v1, ne changent pas ; &fin= impose une finesse (texels par unité), &r= l'ancien budget de texels de la v1, &ech= une autre échelle
const ECH_V1 = { mobile: 0.786 / 0.987, pc: 0.735 / 0.873 };
const ECH = num('ech', ECH_V1[PROF.key] || ECH_V1.pc);
const CELL = 8;                               // unités de monde par cellule de la maille

const canvas = document.getElementById('c');
const gl = createGL(canvas);
const PARTIE = q.get('partie');
const DEF = q.has('graine') ? { ...NEUF_GRAINS, graine: num('graine', NEUF_GRAINS.graine) } : NEUF_GRAINS;
const scenario = () => (PARTIE ? creerScenarioPartie(sourceDePartie(PARTIE, q), num('graine', 1)) : creerScenario(DEF));
let sc = scenario(), M = sc.monde;
sc.scripte = q.has('auto');
setWorldSize(M.W * CELL, M.H * CELL);
const sim = new SimPeau(gl, num('aw', AG[0]), num('ah', AG[1]), num('r', 1.5), { W: M.W, H: M.H, cell: CELL, finesse: q.has('r') ? 0 : num('fin', AG[2] / ECH) });
const peau = new Peau({ W: M.W, H: M.H, cell: CELL, agents: sim.N, finesse: sim.finesse, ech: ECH });
sim.frame = 4099 * Math.max(0, Math.floor(num('tirage', 0)));   // &tirage=n : une autre suite de hasard des agents (même corps, même affichage)
const ren = new Renderer(gl, canvas, { peau: true });
ren.setLite(PROF.lite); ren.bloomMips = PROF.bloomMips;
function palette() {
  ren.deep.set([0.26, 0.09, 0.00]);      // l'or de la v1, tel quel
  ren.mid.set([1.00, 0.60, 0.05]);
  ren.hot.set([1.00, 0.95, 0.62]);
}
palette();

// la boîte ronde, en unités de monde ; la caméra la cadre
const DISQUE = PARTIE ? new Float32Array([sc.boite.cx * CELL, sc.boite.cy * CELL, sc.boite.rayon * CELL, 1])
  : new Float32Array([(NEUF_GRAINS.centre[0] + 0.5) * CELL, (NEUF_GRAINS.centre[1] + 0.5) * CELL, (NEUF_GRAINS.rayon + 0.5) * CELL, 1]);
const vue = { x: DISQUE[0], y: DISQUE[1], zoom: 1 };
const E = { pulsation: peau.P.pulsation, pulsK: peau.P.pulsK, ondes: peau.P.ondes, matiere: peau.P.matiere, trait: peau.P.trait, disque: DISQUE, cible: new Float32Array(4), voir: new Float32Array([peau.P.secours, 1, 1, 1]) };

function cadrer() {
  const base = Math.min(canvas.width, canvas.height) / (2 * DISQUE[2] + 36);
  ren.view[0] = vue.x; ren.view[1] = vue.y; ren.view[2] = base * vue.zoom;
  sale = true;
}
function fit() {
  let dpr = Math.min(num('dpr', window.devicePixelRatio || 1), PROF.dprCap);
  const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight;
  const px = cw * ch * dpr * dpr;
  if (px > PROF.maxPx) dpr *= Math.sqrt(PROF.maxPx / px);
  let w = Math.max(2, Math.round(cw * dpr)), h = Math.max(2, Math.round(ch * dpr));
  const tq = /^(\d+)x(\d+)$/.exec(q.get('toile') || '');
  if (tq) { w = Number(tq[1]); h = Number(tq[2]); }
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ren.resize(); cadrer();
}

// ---- le temps : un pas de peau tous les 1/60 s, un tic logique tous les 6 pas ----
let temps = 0, sous = 0, pause = q.has('pause'), pilote = false, acc = 0, dernier = 0, ips = 60, sale = true, images = 0, pasFaits = 0;
const cpu = { logique: 0, pilote: 0, tics: 0 };     // temps passé par le processeur dans la logique et dans le pilote
function pas() {
  if (sous === 0) { const t0 = performance.now(); sc.tic(); const t1 = performance.now(); peau.tic(M); cpu.logique += t1 - t0; cpu.pilote += performance.now() - t1; cpu.tics++; }
  sous = (sous + 1) % 6;
  peau.pas(); sim.televerser(peau); sim.step(peau.P);
  temps += 1 / 60; pasFaits++;
}
// saute dans le temps : la logique seule avance, puis la peau repart de zéro sur le corps tel qu'il est devenu
function sauter(secondes) {
  const n = Math.round(secondes * 10);
  for (let i = 0; i < n; i++) sc.tic();
  sim.clear(); peau.tic(M, true); sim.televerser(peau);
  sous = 0; temps += n / 10; sale = true;
  return M.tick;
}
// repart du début du scénario (pour des essais rejouables : la logique est déterministe, deux départs donnent la même partie)
function recommencer(auto = sc.scripte) {
  sc = scenario(); M = sc.monde; sc.scripte = !!auto;
  sim.clear(); peau.vivant.fill(0); peau.tic(M, true); sim.televerser(peau);
  temps = 0; sous = 0; sale = true;
}

function rendre() {
  ren.clearSprites();
  for (let g = 0; g < sc.grains.length; g++) {
    const [gx, gy, gr] = sc.grains[g], reste = sc.reste(g), touche = sc.touche(g);
    const k = 0.25 + 0.75 * reste, [sx, sy] = peau.versEcran((gx + 0.5) * CELL, (gy + 0.5) * CELL);
    ren.sprite(sx, sy, (gr + 2.4) * CELL, 0, 0.30 * k, 0.52 * k, 0.28 * k, 1 - reste, g * 1.7, 1, touche ? 1 : 0, 0);
  }
  // la cible : un anneau froid (la composition le trace par-dessus la matière, sur 1,6 pixel au moins), qui tranche sur l'or
  const c = sc.visee ? sc.visee : sc.cible >= 0 ? sc.grains[sc.cible] : null;
  if (c) {
    const [x, y] = peau.versEcran((c[0] + 0.5) * CELL, (c[1] + 0.5) * CELL), r = sc.visee ? 2.6 * CELL : (sc.grains[sc.cible][2] + 3.2) * CELL;
    ren.sprite(x, y, r * 1.25, 2, 0.45, 0.85, 1.0, 0, 1, sc.visee ? 0.8 : 0.3);
    E.cible[0] = x; E.cible[1] = y; E.cible[2] = r; E.cible[3] = sc.visee ? 1 : 0.35;
  } else E.cible[3] = 0;
  ren.drawPeau(sim, temps, E);
  images++;
}

const hud = document.getElementById('hud');
function ecrire() {
  if (!hud) return;
  const m = peau.mesures, n = v => Math.round(v).toLocaleString('fr-FR');
  hud.textContent = `PLASMODE v2 · la peau — ${PROF.name}\n` +
    `t ${temps.toFixed(0)} s · tic ${M.tick} · ${M.n} cellules · ${m.veines} veines\n` +
    `${n(sim.N)} agents (≈ ${n(peau.est)} en vie) · piste ${sim.TW}×${sim.TH} · ${Math.round(ips)} images/s` +
    (sc.scripte ? '\njoueur scripté' + (sc.cible >= 0 ? ' → grain ' + sc.cible : '') : sc.visee ? '\ncible posée' : '\nclique pour poser une cible');
}
function image(now) {
  requestAnimationFrame(image);
  const rdt = Math.min(0.1, (now - dernier) / 1000 || 0); dernier = now;
  if (rdt > 0) ips += (1 / rdt - ips) * 0.05;
  let n = 0;
  if (!pause && !pilote) {
    acc += rdt;
    while (acc >= 1 / 60 && n < PROF.maxSteps) { pas(); acc -= 1 / 60; n++; }
    if (acc > 0.1) acc = 0;
  }
  if (n || (sale && !pilote)) { rendre(); sale = false; }
  if (images % 20 === 0 || n === 0) ecrire();
}

// ---- les gestes : un clic pose la cible ; clic droit, Maj+clic ou mode « couper » : la matière meurt sous le doigt ----
let couperMode = false, appui = null;
const ecranMonde = ev => { const r = canvas.getBoundingClientRect(), k = canvas.width / r.width; return ren.screenToWorld((ev.clientX - r.left) * k, (ev.clientY - r.top) * k); };
const monde = ev => peau.versLogique(...ecranMonde(ev));     // le point de la maille que montre le pixel (les ondes courbent l'affichage)
function agir(ev, couper) {
  const [x, y] = monde(ev), cx = x / CELL - 0.5, cy = y / CELL - 0.5;
  if (couper) sc.couper(cx, cy, 4); else { sc.scripte = false; sc.viser(cx, cy); }
  sale = true; boutons();
}
canvas.addEventListener('pointerdown', ev => { appui = { x: ev.clientX, y: ev.clientY, vx: vue.x, vy: vue.y, glisse: false, droit: ev.button === 2 || ev.shiftKey }; canvas.setPointerCapture(ev.pointerId); });
canvas.addEventListener('pointermove', ev => {
  if (!appui) return;
  const dx = ev.clientX - appui.x, dy = ev.clientY - appui.y;
  if (!appui.glisse && dx * dx + dy * dy > 64 && vue.zoom > 1.01) appui.glisse = true;
  if (appui.glisse) { const k = canvas.width / canvas.getBoundingClientRect().width / ren.view[2]; vue.x = appui.vx - dx * k; vue.y = appui.vy - dy * k; cadrer(); }
});
canvas.addEventListener('pointerup', ev => { if (appui && !appui.glisse) agir(ev, appui.droit || couperMode); appui = null; });
canvas.addEventListener('pointercancel', () => { appui = null; });
canvas.addEventListener('contextmenu', ev => ev.preventDefault());
canvas.addEventListener('wheel', ev => {
  ev.preventDefault();
  const [x, y] = ecranMonde(ev), z = Math.max(1, Math.min(10, vue.zoom * Math.exp(-ev.deltaY * 0.0015))), k = vue.zoom / z;
  vue.x = x + (vue.x - x) * k; vue.y = y + (vue.y - y) * k; vue.zoom = z;
  if (z <= 1.001) { vue.x = DISQUE[0]; vue.y = DISQUE[1]; }
  cadrer();
}, { passive: false });
const ACTIONS = {
  auto() { sc.scripte = !sc.scripte; if (sc.scripte) sc.relacher(); },
  couper() { couperMode = !couperMode; },
  veines() { E.voir[0] = E.voir[0] > 0 ? 0 : peau.P.secours; },
  matiere() { E.voir[1] = E.voir[1] > 0 ? 0 : 1; },
  pause() { pause = !pause; },
};
function boutons() {
  const etat = { auto: sc.scripte, couper: couperMode, veines: E.voir[0] > 0, matiere: E.voir[1] > 0, pause };
  for (const b of document.querySelectorAll('#boutons button')) b.classList.toggle('actif', !!etat[b.dataset.a]);
}
for (const b of document.querySelectorAll('#boutons button')) b.addEventListener('click', () => { ACTIONS[b.dataset.a](); sale = true; boutons(); });
addEventListener('keydown', ev => {
  const a = { a: 'auto', x: 'couper', v: 'veines', m: 'matiere', ' ': 'pause' }[ev.key.toLowerCase()];
  if (a) { ACTIONS[a](); sale = true; boutons(); ev.preventDefault(); }
});
addEventListener('resize', fit);

// ---- départ ----
fit();
peau.tic(M, true); sim.televerser(peau);
if (num('t', 0) > 0) sauter(num('t', 0));
boutons();
requestAnimationFrame(image);
if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') setInterval(() => { fetch('/__alive').catch(() => {}); }, 4000);

// ---- pour le banc d'essai (tools/banc/peau-*.mjs) ----
const f4 = new Float32Array(4), u4 = new Uint8Array(4);
// attend que la carte graphique ait vraiment fini (lecture d'un texel de la piste)
function finir() {
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sim.trail.a.f); gl.readBuffer(gl.COLOR_ATTACHMENT0);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, f4);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
}
const cellules = pred => { const l = []; for (let a = 0; a < M.n; a++) if (pred(M.list[a])) l.push(M.list[a]); return l; };
// les ondes : où s'affiche un point de la maille logique (unités de monde), par le même calcul que la carte graphique
function reel(x, y) { return peau.versEcran(x, y); }
const centre = i => reel((i % M.W + 0.5) * CELL, (Math.floor(i / M.W) + 0.5) * CELL);
// la piste des agents (canal R ; G : le masque) sur la boîte du corps élargie de deux cellules
function lirePiste() {
  const f = sim.finesse, b = peau.P.boite, m = 2 * CELL;
  const x0 = Math.max(0, Math.floor((b[0] - m) * f)), y0 = Math.max(0, Math.floor((b[1] - m) * f));
  const w = Math.min(sim.TW - x0, Math.ceil((b[2] + 2 * m) * f)), h = Math.min(sim.TH - y0, Math.ceil((b[3] + 2 * m) * f));
  const px = new Float32Array(w * h * 4);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sim.trail.a.f); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(x0, y0, w, h, gl.RGBA, gl.FLOAT, px);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  // lecture bilinéaire en un point du monde affiché ; canaux : 0 la piste, 1 le masque
  const lit = (X, Y, k = 0) => {
    const tx = X * f - 0.5 - x0, ty = Y * f - 0.5 - y0, ix = Math.floor(tx), iy = Math.floor(ty);
    if (ix < 0 || iy < 0 || ix >= w - 1 || iy >= h - 1) return 0;
    const fx = tx - ix, fy = ty - iy, o = 4 * (iy * w + ix);
    const v = c => px[o + c] * (1 - fx) * (1 - fy) + px[o + 4 + c] * fx * (1 - fy) + px[o + 4 * w + c] * (1 - fx) * fy + px[o + 4 * w + 4 + c] * fx * fy;
    return v(k);
  };
  return { px, x0, y0, w, h, f, lit };
}
// les arêtes du corps, de la plus forte à la plus faible : [D, i, k]
function aretesTriees() {
  const ar = [];
  for (let a = 0; a < M.n; a++) { const i = M.list[a]; for (let k = 0; k < 4; k++) if (M.D[4 * i + k] >= peau.R.Dvis && Math.floor(peau.aretes[4 * i + k]) > 0) ar.push([M.D[4 * i + k], i, k]); }
  return ar.sort((u, v) => v[0] - u[0]);
}
// ---- mesures sur l'image (la matière est la piste des agents, ombrée par la composition) ----
// l'image telle qu'affichée (après halo et étalonnage), en octets RGBA, lignes de bas en haut ; seule : la matière seule sur fond noir
function lireImage(seule = false) {
  const avant = peau.P.matiere[3];
  peau.P.matiere[3] = seule ? 1 : 0;
  rendre();
  const w = ren.w, h = ren.h, px = new Uint8Array(w * h * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  peau.P.matiere[3] = avant;
  // pixel (x, y depuis le haut) -> monde affiché ; et l'inverse
  const z = ren.view[2], vx = ren.view[0], vy = ren.view[1];
  const monde = (x, y) => [vx + (x + 0.5 - w / 2) / z, vy + (y + 0.5 - h / 2) / z];
  const ecran = (X, Y) => [(X - vx) * z + w / 2 - 0.5, (Y - vy) * z + h / 2 - 0.5];
  const at = (x, y) => 4 * ((h - 1 - y) * w + x);
  return { px, w, h, z, monde, ecran, at };
}
const dore = (px, o) => px[o] - px[o + 2] > 25.5 && px[o] > 30.6;          // R − B > 0,10 et R > 0,12 (la règle du verdict de la passe 2)
const lumPx = (px, o) => (0.3 * px[o] + 0.5 * px[o + 1] + 0.2 * px[o + 2]) / 255;
// distance (en cellules) d'un point logique au carré de la cellule vivante la plus proche (au-delà de 3 cellules : 9)
function distCorps(X, Y) {
  const gx = X / CELL, gy = Y / CELL, cx = Math.floor(gx), cy = Math.floor(gy);
  let best = 9;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= M.W || y >= M.H || !M.alive[y * M.W + x]) continue;
    const ex = Math.max(x - gx, 0, gx - x - 1), ey = Math.max(y - gy, 0, gy - y - 1), d = Math.hypot(ex, ey);
    if (d < best) best = d;
  }
  return best;
}
// les chemins des plus gros troncs : depuis les arêtes les plus fortes (deux à deux éloignées), on suit de cellule en cellule
// l'arête voisine la plus forte tant qu'elle garde la moitié de la force de départ ; points logiques (centres des cellules)
function troncs(n = 5, pasMax = 14, garde = 0.5) {
  const W = M.W, DX = [1, 0, 1, -1, -1, 0, -1, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];
  // D de l'arête de la cellule i dans la direction d (0..7)
  const Dd = (i, d) => { if (d < 4) return M.D[4 * i + d]; const j = i + DX[d] + W * DY[d]; return j >= 0 && j < M.W * M.H ? M.D[4 * j + d - 4] : 0; };
  const ar = aretesTriees(), pris = [], out = [];
  for (const [D0, i0, k0] of ar) {
    if (out.length >= n) break;
    const x0 = i0 % W, y0 = Math.floor(i0 / W);
    if (pris.some(([x, y]) => Math.abs(x - x0) + Math.abs(y - y0) < 10)) continue;
    const suivre = (i, dir) => {          // part de i en quittant par dir, rend la liste des cellules visitées
      const l = []; let c = i, d = dir;
      for (let s = 0; s < pasMax; s++) {
        const j = c + DX[d] + W * DY[d]; if (!M.alive[j]) break; l.push(j);
        let bd = -1, bD = 0; for (let e = 0; e < 8; e++) { if (e === (d + 4) % 8) continue; const v = Dd(j, e); if (v > bD) { bD = v; bd = e; } }
        if (bd < 0 || bD < garde * D0) break; c = j; d = bd;
      }
      return l;
    };
    const a = suivre(i0, k0).map(j => j), b = suivre(i0 + DX[k0] + W * DY[k0], (k0 + 4) % 8);
    const chemin = [...b.reverse(), i0, ...a.filter(j => j !== i0)];
    const pts = []; for (const c of chemin) { if (pts.length && pts[pts.length - 1][2] === c) continue; pts.push([(c % W + 0.5) * CELL, (Math.floor(c / W) + 0.5) * CELL, c]); }
    if (pts.length < 4) continue;
    pris.push([x0, y0]); out.push({ D: +D0.toFixed(1), pts });
  }
  return out;
}
window.__v2 = {
  get monde() { return M; }, get scenario() { return sc; }, peau, sim, ren, gl,
  // fait tourner la logique et la peau pendant tant de secondes de jeu, sans attendre l'écran
  async avancer(secondes) {
    pilote = true;
    const n = Math.round(secondes * 60);
    for (let i = 0; i < n; i++) { pas(); if (i % 4 === 3) { gl.flush(); await new Promise(r => setTimeout(r, 0)); } }
    return M.tick;
  },
  sauter(secondes) { pilote = true; return sauter(secondes); },
  // banc : la peau seule tourne pendant tant de secondes, le corps logique figé (pour comparer des réglages sur le même corps)
  async figer(secondes) {
    pilote = true;
    const n = Math.round(secondes * 60);
    for (let i = 0; i < n; i++) { peau.pas(); sim.televerser(peau); sim.step(peau.P); temps += 1 / 60; if (i % 4 === 3) { gl.flush(); await new Promise(r => setTimeout(r, 0)); } }
    return M.tick;
  },
  libre(on = true) { pilote = !on; acc = 0; },
  recommencer(auto = true) { pilote = true; recommencer(auto); return M.tick; },
  async capture(nom, qualite = 0.9) {
    rendre();
    const b = await new Promise(r => canvas.toBlob(r, 'image/jpeg', qualite));
    await fetch('/__shot/' + nom, { method: 'POST', body: b });
    return nom;
  },
  info() {
    const d = gl.getExtension('WEBGL_debug_renderer_info'), m = peau.mesures;
    return {
      tic: M.tick, t: +temps.toFixed(2), cellules: M.n, veines: m.veines, cible: sc.cible, visee: sc.visee, scripte: sc.scripte,
      agents: sim.N, actives: sim.lignes * sim.AW, estimes: Math.round(peau.est), demande: Math.round(m.demande), echelle: +m.echelle.toFixed(3), k: +m.k.toFixed(5),
      profil: PROF.key, toile: [canvas.width, canvas.height], piste: [sim.TW, sim.TH], finesse: +sim.finesse.toFixed(3),
      ips: Math.round(ips), erreurs: window.__errs || [], carte: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'inconnue',
    };
  },
  vue(x, y, zoom = 1) { if (x === undefined) { vue.x = DISQUE[0]; vue.y = DISQUE[1]; vue.zoom = 1; } else { vue.x = x; vue.y = y; vue.zoom = zoom; } cadrer(); },
  voir(o) { if ('secours' in o) E.voir[0] = o.secours; if ('matiere' in o) E.voir[1] = o.matiere; if ('tissu' in o) E.voir[2] = o.tissu; if ('grains' in o) E.voir[3] = o.grains; sale = true; },
  regler(o) { peau.regler(o); return peau.R; },
  // outil de banc : la matière seule (fond noir, sans gélose, grains, cible, verre ni halo), pour les mesures sur l'image
  seule(on = true) { peau.P.matiere[3] = on ? 1 : 0; sale = true; },
  // rétablit les réglages par défaut du pilote, l'éclat des couches et la palette
  defaut() { peau.regler(JSON.parse(JSON.stringify(REGLAGES_PEAU))); E.voir.set([peau.P.secours, 1, 1, 1]); palette(); sale = true; return peau.R; },
  auto(on = true) { sc.scripte = !!on; if (on) sc.relacher(); },
  viser(x, y) { sc.scripte = false; sc.viser(x, y); return sc.visee; },
  couper(x, y, r) { return sc.couper(x, y, r); },
  // ---- diagnostics (lectures de la carte graphique : jamais pour la logique) ----
  // coût d'un pas de peau et d'une image, carte graphique comprise
  mesurer(n = 120) {
    pilote = true;
    finir(); let t0 = performance.now();
    for (let i = 0; i < n; i++) pas();
    finir(); const msPas = (performance.now() - t0) / n;
    t0 = performance.now();
    for (let i = 0; i < n; i++) rendre();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, u4);
    const msImage = (performance.now() - t0) / n;
    // la logique et le pilote : leur temps moyen par tic depuis le dernier appel (mesuré pendant le jeu, sans rien rejouer)
    const n2 = Math.max(1, cpu.tics), msLogique = cpu.logique / n2, msPilote = cpu.pilote / n2;
    cpu.logique = cpu.pilote = cpu.tics = 0;
    return { msPas: +msPas.toFixed(3), msImage: +msImage.toFixed(3), msPilote: +msPilote.toFixed(3), msLogique: +msLogique.toFixed(3), tics: n2 };
  },
  // coût de chaque passe du pas de peau (agents, dépôt, diffusion), carte graphique comprise, sur l'état présent (la logique
  // n'avance pas) ; lit : la passe du lit (une par tic logique, soit un pas sur six) ; parImage : ce que coûte en moyenne la peau
  // à chaque image de jeu (un pas, un sixième de lit) ; image : une image (pyramide de la piste, composition, halo) ;
  // peauParImage = parImage + image, ce qui se compare au pas et à l'image de la v1
  mesurerPasses(n = 120) {
    pilote = true;
    const r = {};
    for (const [nom, bits] of [['agents', 1], ['depot', 2], ['diffusion', 4], ['pas', 7]]) {
      finir(); const t0 = performance.now();
      for (let i = 0; i < n; i++) { peau.pas(); sim.step(peau.P, bits); }
      finir(); r[nom] = +((performance.now() - t0) / n).toFixed(3);
    }
    finir(); let t0 = performance.now();
    for (let i = 0; i < n; i++) sim.faireLit(peau.P);
    finir(); r.lit = +((performance.now() - t0) / n).toFixed(3);
    r.parImage = +(r.pas + r.lit / 6).toFixed(3);
    // l'image seule (pyramide de la piste, composition, halo), sans faire avancer la peau ni la logique
    t0 = performance.now();
    for (let i = 0; i < n; i++) rendre();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, u4);
    r.image = +((performance.now() - t0) / n).toFixed(3);
    r.peauParImage = +(r.parImage + r.image).toFixed(3);
    r.lignes = sim.lignes; r.places = sim.lignes * sim.AW; r.pleine = sim.pleine;
    return r;
  },
  // banc : toutes les places actives (traitées à chaque pas : le pire cas du coût). Le pilote le sait (réglage pleine) : ses
  // naissances sont réglées pour toutes ces places, la population reste celle de la partie
  pleine(on = true) { peau.regler({ pleine: on ? 1 : 0 }); peau._naissances(); return peau.P.actifs; },
  // cadence réelle : la page tourne seule pendant tant de secondes d'horloge
  async cadence(secondes = 4) {
    pilote = false; pause = false; acc = 0;
    await new Promise(r => setTimeout(r, 500));
    const i0 = images, p0 = pasFaits, t0 = performance.now();
    await new Promise(r => setTimeout(r, secondes * 1000));
    const dt = (performance.now() - t0) / 1000;
    pilote = true;
    return { imagesParSeconde: +((images - i0) / dt).toFixed(1), pasParSeconde: +((pasFaits - p0) / dt).toFixed(1) };
  },
  // où sont les agents : dans le corps ou dehors (cellule logique sous leur point affiché), sur une cellule à veine ou non
  compter() {
    const { A, B } = sim.lireAgents(), W = M.W, H = M.H;
    const r = { vivants: 0, dansCorps: 0, horsCorps: 0, surVeine: 0, jeunes: 0 };
    for (let i = 0; i < sim.N; i++) {
      const s = B[4 * i]; if (s < -0.5) continue;
      const [lx, ly] = peau.versLogique(A[4 * i], A[4 * i + 1]);
      const x = Math.floor(lx / CELL), y = Math.floor(ly / CELL), c = x >= 0 && y >= 0 && x < W && y < H ? y * W + x : -1;
      r.vivants++;
      if (c >= 0 && peau.corps[4 * c + 1] > 0) r.surVeine++;
      if (B[4 * i + 1] >= 4) r.jeunes++;
      if (c >= 0 && M.alive[c]) r.dansCorps++; else r.horsCorps++;
    }
    return r;
  },
  // piste moyenne (tisserands, intérieur du lit) autour d'un point du monde, ou sur une liste de cellules
  sonder(x, y, r) { return sim.sonder(x, y, r); },
  suivre(liste) { let a = 0, b = 0; for (const i of liste) { const s = sim.sonder(...centre(i), CELL / 2); a += s[0]; b += s[1]; } const n = Math.max(1, liste.length); return [+(a / n).toFixed(4), +(b / n).toFixed(4)]; },
  reel,
  neesDepuis(tic) { return cellules(i => peau.ne[i] > tic); },
  // ce que l'on voit : luminance moyenne de l'image (0..1) au centre de ces cellules (3 × 3 pixels chacune), et leur biomasse affichée
  lumiere(liste) {
    rendre();
    const w = ren.w, h = ren.h, px = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let l = 0, n = 0, b = 0;
    for (const i of liste) {
      const [sx, sy] = ren.worldToScreen(...centre(i)), x = Math.round(sx), y = Math.round(h - sy);
      b += peau.mAff[i];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const o = 4 * (Y * w + X); l += (0.3 * px[o] + 0.5 * px[o + 1] + 0.2 * px[o + 2]) / 255; n++; }
    }
    return [+(l / Math.max(1, n)).toFixed(4), +(b / Math.max(1, liste.length)).toFixed(3)];
  },
  // quelques lieux remarquables du corps, en unités de monde : la plus grosse veine, la cellule la plus jeune, le grain le plus entouré
  reperes() {
    const W = M.W, DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], c = i => [(i % W + 0.5) * CELL, (Math.floor(i / W) + 0.5) * CELL];
    let bd = 0, bi = 0, bk = 0, jeune = M.list[0], grain = 0, gn = -1;
    for (let a = 0; a < M.n; a++) { const i = M.list[a]; for (let k = 0; k < 4; k++) if (M.D[4 * i + k] > bd) { bd = M.D[4 * i + k]; bi = i; bk = k; } if (peau.ne[i] > peau.ne[jeune]) jeune = i; }
    for (let g = 0; g < sc.grains.length; g++) { const n = cellules(i => { const dx = i % W - sc.grains[g][0], dy = Math.floor(i / W) - sc.grains[g][1]; return dx * dx + dy * dy <= 36 && peau.corps[4 * i + 1] > 0; }).length; if (n > gn) { gn = n; grain = g; } }
    // le cordon : la cellule de tissu la plus éloignée de tout grain (le milieu d'un cordon entre deux grains, ou un bout)
    let cordon = M.list[0], cd = -1;
    for (let a = 0; a < M.n; a++) { const i = M.list[a]; if (peau.mAff[i] < 0.5) continue; let dm = 1e9; for (const [gx, gy] of sc.grains) { const dx = i % W - gx, dy = Math.floor(i / W) - gy; dm = Math.min(dm, dx * dx + dy * dy); } if (dm > cd) { cd = dm; cordon = i; } }
    const p = c(bi), p2 = c(bi + DXk[bk] + W * DYk[bk]), E2 = q => reel(q[0], q[1]);
    // positions affichées (pour cadrer la vue) ; logique : les mêmes lieux dans la maille
    const tronc = E2([(p[0] + p2[0]) / 2, (p[1] + p2[1]) / 2]), gr = [(sc.grains[grain][0] + 0.5) * CELL, (sc.grains[grain][1] + 0.5) * CELL];
    return { tronc: [tronc[0], tronc[1], +bd.toFixed(1)], front: E2(c(jeune)), grain: [...E2(gr), grain], cordon: E2(c(cordon)),
      logique: { tronc: [(p[0] + p2[0]) / 2, (p[1] + p2[1]) / 2], front: c(jeune), grain: gr, cordon: c(cordon) } };
  },
  // la matière se concentre-t-elle sur les grosses veines ? piste moyenne (cordons, voile) sur l'axe des 24 plus grosses veines,
  // de 24 capillaires, au centre de cellules sans veine (tissu), et hors du corps (à 3 cellules au moins de toute cellule vivante)
  contraste() {
    const W = M.W, H = M.H, DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], ar = [];
    for (let a = 0; a < M.n; a++) { const i = M.list[a]; for (let k = 0; k < 4; k++) if (M.D[4 * i + k] >= peau.R.Dvis) ar.push([M.D[4 * i + k], i, k]); }
    ar.sort((u, v) => v[0] - u[0]);
    const moy = pts => { let r = 0, g = 0; for (const [x, y] of pts) { const s = sim.sonder(...reel(x, y), 1.2); r += s[0]; g += s[1]; } const n = Math.max(1, pts.length); return { cordons: +(r / n).toFixed(3), voile: +(g / n).toFixed(3), n: pts.length }; };
    const milieu = ([, i, k]) => [(i % W + 0.5 + DXk[k] / 2) * CELL, (Math.floor(i / W) + 0.5 + DYk[k] / 2) * CELL];
    const tissu = [], hors = [];
    for (let a = 0; a < M.n && tissu.length < 60; a += 3) { const i = M.list[a]; if (peau.corps[4 * i + 1] === 0 && peau.mAff[i] > 0.3) tissu.push([(i % W + 0.5) * CELL, (Math.floor(i / W) + 0.5) * CELL]); }
    for (let y = 3; y < H - 3 && hors.length < 60; y += 4) for (let x = 3; x < W - 3 && hors.length < 60; x += 4) {
      let seul = !M.wall[y * W + x];
      for (let dy = -3; dy <= 3 && seul; dy++) for (let dx = -3; dx <= 3; dx++) if (peau.mAff[(y + dy) * W + x + dx] > 0) { seul = false; break; }
      if (seul) hors.push([(x + 0.5) * CELL, (y + 0.5) * CELL]);
    }
    // capillaires : des veines installées mais fines (D de 1,5 à 4 fois le seuil), 24 prises à intervalles réguliers dans cette bande
    const Dv = peau.R.Dvis, fines = ar.filter(e => e[0] >= 1.5 * Dv && e[0] <= 4 * Dv), cap = [];
    for (let k = 0; k < Math.min(24, fines.length); k++) cap.push(fines[Math.floor(k * fines.length / Math.min(24, fines.length))]);
    return { Dfort: ar.slice(0, 24).map(e => e[0]).reduce((u, v) => u + v, 0) / Math.max(1, Math.min(24, ar.length)), tronc: moy(ar.slice(0, 24).map(milieu)), capillaire: moy(cap.map(milieu)), tissu: moy(tissu), hors: moy(hors) };
  },
  // le courant : déplacement moyen des agents le long du flux net de leur cellule (unités/s, positif vers l'aval) pendant `pas` pas
  // de peau ; sur les veines seulement
  async courant(pas = 30) {
    const W = M.W, a = sim.lireAgents(), fx = Float32Array.from(peau.fx), fy = Float32Array.from(peau.fy), phase = peau.phase;
    await this.avancer(pas / 60);
    const b = sim.lireAgents(), r = { phase: +phase.toFixed(3), agents: 0, n: 0 };
    for (let i = 0; i < sim.N; i++) {
      const s = a.B[4 * i];
      if (s < -0.5 || b.B[4 * i] < -0.5 || b.B[4 * i + 2] < a.B[4 * i + 2]) continue;      // agent resté en vie (le même)
      const [lx, ly] = peau.versLogique(a.A[4 * i], a.A[4 * i + 1]);
      const x = Math.floor(lx / CELL), y = Math.floor(ly / CELL), c = y * W + x, f = Math.hypot(fx[c], fy[c]);
      if (!(f > 0.02) || peau.corps[4 * c + 1] === 0) continue;
      r.agents += ((b.A[4 * i] - a.A[4 * i]) * fx[c] + (b.A[4 * i + 1] - a.A[4 * i + 1]) * fy[c]) / f * 60 / pas; r.n++;
    }
    r.agents = +(r.agents / Math.max(1, r.n)).toFixed(2);
    return r;
  },
  autour(x, y, r) { return cellules(i => { const dx = i % M.W - x, dy = Math.floor(i / M.W) - y; return dx * dx + dy * dy <= r * r; }); },
  // les directions de ce que montrent les cordons : orientation du gradient de leur piste (lissée deux fois sur 3 × 3 texels),
  // pondérée par son carré, sur la boîte du corps. alignes : part à moins de 7,5° d'un axe ou d'une diagonale de la maille
  // (une maille dessinée telle quelle s'en approche de 1 ; des directions quelconques donnent 1/3) ; histogramme par 10°
  directions(canal = 0) {
    const { px, w, h } = lirePiste();
    let T = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) T[i] = px[4 * i + canal];
    const flou = a => { const o = new Float32Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += a[(y + dy) * w + x + dx]; o[y * w + x] = s / 9; } return o; };
    T = flou(flou(T));
    const bins = new Float64Array(18), Q = Math.PI / 4;
    let tot = 0, al = 0;
    for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
      const gx = T[y * w + x + 1] - T[y * w + x - 1], gy = T[(y + 1) * w + x] - T[(y - 1) * w + x], g2 = gx * gx + gy * gy;
      if (!(g2 > 0)) continue;
      let a = Math.atan2(gy, gx); if (a < 0) a += Math.PI; if (a >= Math.PI) a -= Math.PI;
      const d = Math.abs(((a + Q / 2) % Q) - Q / 2);
      tot += g2; if (d < Math.PI / 24) al += g2;
      bins[Math.min(17, Math.floor(a / (Math.PI / 18)))] += g2;
    }
    return { alignes: +(al / Math.max(1e-12, tot)).toFixed(3), histogramme: Array.from(bins, v => +(v / Math.max(1e-12, tot)).toFixed(3)) };
  },
  // la hiérarchie : au milieu des 24 plus grosses veines montrées et de 24 capillaires (D de 1,5 à 4 fois le seuil), profil en
  // travers de la piste (cordons + voile : pic, largeur à mi-hauteur en unités de monde ; cordons seuls : largeur) et de l'image
  // (luminance 0..1 sur l'axe, moyenne sur 3 × 3 pixels ; largeur vue : à mi-hauteur au-dessus du fond pris à ±16 unités)
  // isoles (piste C) : seulement les capillaires loin de toute veine plus forte (aucune cellule à moins de deux cellules de leurs
  // bouts dont l'amplitude de crête dépasse 1,5 fois la leur) : un capillaire couché dans le tube d'un tronc, ou dans l'évasement
  // d'un tronc à un grain, n'a pas de largeur à lui ; la crête lissée d'une cellule porte à deux cellules ; et loin des grains
  // (à plus de 2 cellules de leur bord : là, les veines s'évasent et le grain luit)
  hierarchie(isoles = false, seule = false) {
    const W = M.W, DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], L = lirePiste(), ar = aretesTriees(), Dv = peau.R.Dvis;
    const GR = sc.grains;
    const seul = ([D, i, k]) => { if (!isoles) return true; const j = i + DXk[k] + W * DYk[k], A = 255 * peau.amplitude((peau.force(D) - 1) / 254);
      for (const c of [i, j]) { const cx = c % W, cy = Math.floor(c / W); if (GR.some(([gx, gy, gr]) => Math.hypot(cx - gx, cy - gy) <= gr + 2)) return false; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W || y >= M.H) continue; if (peau.dentelle[4 * (y * W + x) + 1] > 1.5 * A) return false; } }
      return true; };
    const fines = ar.filter(e => e[0] >= 1.5 * Dv && e[0] <= 4 * Dv && seul(e)), cap = [];
    for (let k = 0; k < Math.min(24, fines.length); k++) cap.push(fines[Math.floor(k * fines.length / Math.min(24, fines.length))]);
    // l'image telle qu'affichée (halo compris) ; seule : la matière seule (sans halo, gélose ni grains)
    const sw = ren.w, sh = ren.h;
    let img;
    if (seule) img = lireImage(true).px;
    else { rendre(); img = new Uint8Array(sw * sh * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, sw, sh, gl.RGBA, gl.UNSIGNED_BYTE, img); }
    const vu = (X, Y) => { const [sx, sy] = ren.worldToScreen(X, Y), x = Math.round(sx), y = Math.round(sh - sy); let l = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= sw || b >= sh) continue; const o = 4 * (b * sw + a); l += (0.3 * img[o] + 0.5 * img[o + 1] + 0.2 * img[o + 2]) / 255; n++; } return l / Math.max(1, n); };
    const mesure = liste => {
      let pic = 0, larg = 0, largC = 0, lum = 0, largV = 0, largVC = 0;
      const mi = (pts, pas, fond = 0) => { const p = Math.max(...pts); let n = 0; for (const v of pts) if (v - fond >= (p - fond) / 2) n++; return [p, n * pas]; };
      // piste C : largeur d'un seul tenant autour de l'axe (les voisins qui passent la mi-hauteur ne comptent pas)
      const miC = (pts, pas, fond) => { const c = pts.length >> 1; let p = 0; for (let k = c - 3; k <= c + 3; k++) p = Math.max(p, pts[k]); const s = (p - fond) / 2; let a = c, b = c; while (a > 0 && pts[a - 1] - fond >= s) a--; while (b < pts.length - 1 && pts[b + 1] - fond >= s) b++; return (b - a + 1) * pas; };
      for (const [, i, k] of liste) {
        const ax = (i % W + 0.5) * CELL, ay = (Math.floor(i / W) + 0.5) * CELL, [rax, ray] = reel(ax, ay), [rbx, rby] = reel(ax + DXk[k] * CELL, ay + DYk[k] * CELL);
        const mx = (rax + rbx) / 2, my = (ray + rby) / 2, l = Math.hypot(rbx - rax, rby - ray) || 1, nx = -(rby - ray) / l, ny = (rbx - rax) / l;
        const pts = [], ptc = [], ptv = [];
        for (let s = -16; s <= 16; s += 0.5) { pts.push(L.lit(mx + nx * s, my + ny * s)); ptc.push(L.lit(mx + nx * s, my + ny * s, 0)); }
        for (let s = -16; s <= 16; s += 1) ptv.push(vu(mx + nx * s, my + ny * s));
        const [p, lg] = mi(pts, 0.5); pic += p; larg += lg; largC += mi(ptc, 0.5)[1];
        const fondV = Math.min((ptv[0] + ptv[1]) / 2, (ptv[ptv.length - 1] + ptv[ptv.length - 2]) / 2);
        largV += mi(ptv, 1, fondV)[1]; largVC += miC(ptv, 1, fondV);
        lum += vu(mx, my);
      }
      const m = Math.max(1, liste.length);
      return { pic: +(pic / m).toFixed(3), largeur: +(larg / m).toFixed(2), largeurCordons: +(largC / m).toFixed(2), vu: +(lum / m).toFixed(3), largeurVue: +(largV / m).toFixed(2), largeurVueC: +(largVC / m).toFixed(2), n: liste.length };
    };
    const tronc = mesure(ar.slice(0, 24)), capillaire = mesure(cap);
    const r = (a, b) => +(a / Math.max(0.001, b)).toFixed(2);
    return { phase: +peau.phase.toFixed(3), tronc, capillaire, rapportLargeur: r(tronc.largeur, capillaire.largeur), rapportCordons: r(tronc.largeurCordons, capillaire.largeurCordons), rapportVue: r(tronc.largeurVue, capillaire.largeurVue), rapportVueC: r(tronc.largeurVueC, capillaire.largeurVueC), rapportVu: r(tronc.vu, capillaire.vu) };
  },
  // le chapelet : sur l'axe des 24 plus grosses veines montrées, la piste (cordons + voile, moyenne sur 3 × 3 texels) aux sommets
  // rapportée à celle du milieu des arêtes (1 : un tronc uniforme ; au-dessus, des perles à chaque cellule)
  perles() {
    const W = M.W, DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], L = lirePiste(), ar = aretesTriees().slice(0, 24);
    const lit3 = (X, Y) => { let v = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) v += L.lit(X + dx / L.f, Y + dy / L.f); return v / 9; };
    let s = 0, m = 0;
    for (const [, i, k] of ar) {
      const ax = (i % W + 0.5) * CELL, ay = (Math.floor(i / W) + 0.5) * CELL, A = reel(ax, ay), B = reel(ax + DXk[k] * CELL, ay + DYk[k] * CELL);
      s += (lit3(A[0], A[1]) + lit3(B[0], B[1])) / 2; m += lit3((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
    }
    return +(s / Math.max(1e-9, m)).toFixed(3);
  },
  // ---- piste C : mesures sur l'image ----
  // C1 : orientation du gradient de luminance de la matière seule, pondérée par son carré, dans la boîte ronde. alignes : part à moins
  // de 7,5° d'un axe ou d'une diagonale de la maille (1/3 pour des directions quelconques). flou : 2 passes 3 × 3 (comme
  // directions() sur la piste) ; enveloppe : en plus, un flou d'une cellule (la forme des tubes sans leur dentelle)
  directionsImage() {
    const I = lireImage(true), { px, w, h } = I;
    let L = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) L[y * w + x] = lumPx(px, I.at(x, y));
    const boite = (a, r) => { const o = new Float32Array(w * h), t = new Float32Array(w * h);
      for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w + r; x++) { if (x + r < w && x + r >= 0) s += a[y * w + x + r]; if (x - r - 1 >= 0 && x - r - 1 < w) s -= a[y * w + x - r - 1]; if (x >= 0 && x < w) t[y * w + x] = s / (2 * r + 1); } }
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h + r; y++) { if (y + r < h && y + r >= 0) s += t[(y + r) * w + x]; if (y - r - 1 >= 0 && y - r - 1 < h) s -= t[(y - r - 1) * w + x]; if (y >= 0 && y < h) o[y * w + x] = s / (2 * r + 1); } }
      return o; };
    const mesure = T => {
      const Q = Math.PI / 4, bins = new Float64Array(18); let tot = 0, al = 0;
      const [cx, cy] = I.ecran(DISQUE[0], DISQUE[1]), R = DISQUE[2] * I.z - 4;
      for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R * R) continue;
        const gx = T[y * w + x + 1] - T[y * w + x - 1], gy = T[(y + 1) * w + x] - T[(y - 1) * w + x], g2 = gx * gx + gy * gy;
        if (!(g2 > 0)) continue;
        let a = Math.atan2(gy, gx); if (a < 0) a += Math.PI; if (a >= Math.PI) a -= Math.PI;
        const d = Math.abs(((a + Q / 2) % Q) - Q / 2);
        tot += g2; if (d < Math.PI / 24) al += g2; bins[Math.min(17, Math.floor(a / (Math.PI / 18)))] += g2;
      }
      return { alignes: +(al / Math.max(1e-12, tot)).toFixed(3), histogramme: Array.from(bins, v => +(v / Math.max(1e-12, tot)).toFixed(3)) };
    };
    L = boite(boite(L, 1), 1);
    const r = Math.max(1, Math.round(CELL * I.z / 2));
    return { phase: +peau.phase.toFixed(3), image: mesure(L), enveloppe: mesure(boite(boite(L, r), r)).alignes };
  },
  // C3 et C4 : pour chaque cellule vivante, les pixels qui la montrent (versLogique du pixel tombe dans la cellule) ; vide : aucun
  // pixel doré (R − B > 0,10 et R > 0,12). hors : pixels de matière visible (luminance > 0,06 sur fond noir) à plus de 1,5 cellule
  // du carré de toute cellule vivante. verre : pixels dorés sur le verre de la boîte, image complète (halo compris)
  // C3 (redéfini le 6 décembre, 23 h) et C4. Une cellule vivante porte de la matière si un pixel doré la montre, ou si elle est dans
  // un trou de la dentelle : tous ses pixels non dorés appartiennent à des trous (composantes 4-connexes de pixels non dorés qui ne
  // touchent pas le bord de l'image) d'au plus 6 cellules d'aire. Tissu (aucune veine montrée ne touche la cellule) et veines comptés
  // à part ; et la distance de chaque cellule vivante au pixel doré le plus proche (transformée de distance exacte, en cellules).
  // C4 : matière (luminance > 0,06, matière seule) à plus de 1,5 cellule du carré de toute cellule vivante ; pixels dorés sur le verre.
  // Listes : [x, y, biomasse affichée, sommet, satisfaction, présence, âge en tics, sous un grain ou la cible].
  couverture(seule = true) {
    const I = lireImage(seule), { px, w, h } = I, W = M.W, N = w * h, cel = CELL * I.z, aireMax = 6 * cel * cel, INF = 1e20;
    const G = new Uint8Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dore(px, I.at(x, y))) G[y * w + x] = 1;
    // les trous : composantes de pixels non dorés ; celles qui touchent le bord sont le fond (aire infinie)
    const lab = new Int32Array(N).fill(-1), pile = new Int32Array(N), aires = [];
    for (let i0 = 0; i0 < N; i0++) {
      if (G[i0] || lab[i0] >= 0) continue;
      const k = aires.length; let sp = 0, aire = 0, bord = false; lab[i0] = k; pile[sp++] = i0;
      while (sp > 0) { const i = pile[--sp], x = i % w, y = (i - x) / w; aire++; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) bord = true;
        if (x > 0 && !G[i - 1] && lab[i - 1] < 0) { lab[i - 1] = k; pile[sp++] = i - 1; }
        if (x < w - 1 && !G[i + 1] && lab[i + 1] < 0) { lab[i + 1] = k; pile[sp++] = i + 1; }
        if (y > 0 && !G[i - w] && lab[i - w] < 0) { lab[i - w] = k; pile[sp++] = i - w; }
        if (y < h - 1 && !G[i + w] && lab[i + w] < 0) { lab[i + w] = k; pile[sp++] = i + w; } }
      aires.push(bord ? Infinity : aire);
    }
    // distance (pixels) au pixel doré le plus proche : Felzenszwalb et Huttenlocher, colonnes puis lignes
    const D = new Float64Array(N); for (let i = 0; i < N; i++) D[i] = G[i] ? 0 : INF;
    const n0 = Math.max(w, h), f = new Float64Array(n0), d = new Float64Array(n0), v = new Int32Array(n0), zz = new Float64Array(n0 + 1);
    const ligne = n => { let k = 0; v[0] = 0; zz[0] = -INF; zz[1] = INF;
      for (let q = 1; q < n; q++) { let s2; for (;;) { const p = v[k]; s2 = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p); if (s2 <= zz[k] && k > 0) k--; else break; }
        if (s2 <= zz[k]) { v[0] = q; zz[0] = -INF; zz[1] = INF; k = 0; continue; } k++; v[k] = q; zz[k] = s2; zz[k + 1] = INF; }
      k = 0; for (let q = 0; q < n; q++) { while (zz[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + f[p]; } };
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = D[y * w + x]; ligne(h); for (let y = 0; y < h; y++) D[y * w + x] = d[y]; }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = D[y * w + x]; ligne(w); for (let x = 0; x < w; x++) D[y * w + x] = d[x]; }
    const dores = new Uint16Array(M.W * M.H), horsTrou = new Uint8Array(M.W * M.H), dmin = new Float64Array(M.W * M.H).fill(INF);
    const [x0, y0] = I.ecran(peau.P.boite[0] - 5 * CELL, peau.P.boite[1] - 5 * CELL), [x1, y1] = I.ecran(peau.P.boite[0] + peau.P.boite[2] + 5 * CELL, peau.P.boite[1] + peau.P.boite[3] + 5 * CELL);
    let mat = 0, hors = 0, horsMax = 0;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(h, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, Math.ceil(x1)); x++) {
      const [X, Y] = I.monde(x, y), [lx, ly] = peau.versLogique(X, Y), cx = Math.floor(lx / CELL), cy = Math.floor(ly / CELL), o = I.at(x, y), i = y * w + x;
      if (cx >= 0 && cy >= 0 && cx < W && cy < M.H) { const c = cy * W + cx; if (G[i]) dores[c]++; else if (!(aires[lab[i]] <= aireMax)) horsTrou[c] = 1; if (D[i] < dmin[c]) dmin[c] = D[i]; }
      if (seule && lumPx(px, o) > 0.06) { mat++; const dc = distCorps(lx, ly); if (dc > 1.5) { hors++; horsMax = Math.max(horsMax, dc); } }
    }
    // sous un grain ou la cible (image entière) : le grain teinte la matière de vert et la cible d'un froid bleu, que le test de
    // l'or ne lit plus ; ces cellules sont comptées à part (hg : hors grains et cible)
    const sousGrain = i => { const x = i % W, y = Math.floor(i / W);
      return sc.grains.some(([gx, gy, gr], g) => { const dg = Math.hypot(x - gx, y - gy); return dg <= gr + 3 || (g === sc.cible && dg <= (gr + 3.2) * 1.25 + 1); })
        || (!!sc.visee && Math.hypot(x - sc.visee[0], y - sc.visee[1]) <= 2.6 * 1.25 + 1); };
    let vivantes = 0, tissu = 0, vides = 0, videsTissu = 0, nonPortees = 0, nonPorteesTissu = 0, loin = 0, loinTissu = 0, distMax = 0; const listeVides = [], listeLoin = [];
    let tissuHg = 0, veinesHg = 0, nonTissuHg = 0, nonVeinesHg = 0;
    for (let a = 0; a < M.n; a++) {
      const i = M.list[a], t = peau.corps[4 * i + 1] === 0, dc = Math.sqrt(dmin[i]) / cel, sg = sousGrain(i); vivantes++; if (t) tissu++;
      if (!sg) { if (t) tissuHg++; else veinesHg++; }
      if (dmin[i] < INF) { if (dc > distMax) distMax = dc; if (dc > 1.5) { loin++; if (t) loinTissu++; if (listeLoin.length < 30) listeLoin.push([i % W, Math.floor(i / W), +dc.toFixed(2), peau.corps[4 * i + 1], sg ? 1 : 0]); } }
      if (dores[i]) continue;
      vides++; if (t) videsTissu++;
      if (horsTrou[i] || dmin[i] >= INF) { nonPortees++; if (t) nonPorteesTissu++; if (!sg) { if (t) nonTissuHg++; else nonVeinesHg++; }
        if (listeVides.length < 60) listeVides.push([i % W, Math.floor(i / W), +peau.mAff[i].toFixed(2), peau.corps[4 * i + 1], M.sat ? +M.sat[i].toFixed(2) : null, +peau.pres[i].toFixed(2), M.tick - peau.ne[i], sg ? 1 : 0]); }
    }
    const veines = vivantes - tissu;
    let verre = 0;
    if (!seule) {
      const [cx, cy] = I.ecran(DISQUE[0], DISQUE[1]), R = DISQUE[2] * I.z;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = Math.hypot(x - cx, y - cy); if (r > R + 1.5 && r < R + 40 && dore(px, I.at(x, y))) verre++; }
    }
    return { seule, phase: +peau.phase.toFixed(3), vivantes, tissu, veines, vides, partVides: +(vides / Math.max(1, vivantes)).toFixed(4),
      videsTissu, videsVeines: vides - videsTissu, nonPortees, nonPorteesTissu, nonPorteesVeines: nonPortees - nonPorteesTissu,
      partTissu: +(1 - nonPorteesTissu / Math.max(1, tissu)).toFixed(4), partVeines: +(1 - (nonPortees - nonPorteesTissu) / Math.max(1, veines)).toFixed(4),
      partTissuHg: +(1 - nonTissuHg / Math.max(1, tissuHg)).toFixed(4), partVeinesHg: +(1 - nonVeinesHg / Math.max(1, veinesHg)).toFixed(4), nonPorteesHg: [nonTissuHg, nonVeinesHg],
      distMax: +distMax.toFixed(2), loin, loinTissu, listeLoin, listeVides, matiere: mat, hors, partHors: +(hors / Math.max(1, mat)).toFixed(5), horsMax: +horsMax.toFixed(2), verre };
  },
  // C7 : luminance moyenne (0..1) de tous les pixels qui montrent ces cellules (versLogique du pixel tombe dans la cellule) ;
  // seule : la matière seule sur fond noir (sans gélose, halo ni grains)
  lumiereCellules(liste, seule = true) {
    const I = lireImage(seule), { px, w, h } = I, W = M.W, dans = new Uint8Array(M.W * M.H);
    for (const i of liste) dans[i] = 1;
    let l = 0, n = 0;
    for (const i of liste) {
      const [cx, cy] = peau.versEcran((i % W + 0.5) * CELL, (Math.floor(i / W) + 0.5) * CELL), [sx, sy] = I.ecran(cx, cy), r = Math.ceil(1.5 * CELL * I.z);
      for (let y = Math.max(0, Math.round(sy) - r); y <= Math.min(h - 1, Math.round(sy) + r); y++) for (let x = Math.max(0, Math.round(sx) - r); x <= Math.min(w - 1, Math.round(sx) + r); x++) {
        const [X, Y] = I.monde(x, y), [lx, ly] = peau.versLogique(X, Y), c = Math.floor(ly / CELL) * W + Math.floor(lx / CELL);
        if (c === i) { l += lumPx(px, I.at(x, y)); n++; }
      }
    }
    return +(l / Math.max(1, n)).toFixed(4);
  },
  // C6 (redéfini le 6 décembre, 23 h : « la luminance lissée sur une fenêtre égale à la largeur affichée du tronc, au moins 2 cellules,
  // varie au plus de 1 à 1,6 hors carrefours ») : le long des 5 plus gros troncs (chemins de cellules), luminance de la matière seule
  // moyennée en travers sur ±0,6 cellule ; la largeur affichée du tronc est la médiane, le long du chemin, de la largeur de matière
  // (luminance > 0,06) en travers ; la luminance est lissée le long sur cette largeur (au moins 2 cellules). Carrefours exclus : un
  // point dont la fenêtre touche une cellule du chemin où se croisent au moins trois veines montrées (D ≥ Dvis) ; et loin des grains
  // (> 2 cellules de leur bord). rapport : max/min de la luminance lissée ; rapport95 : 95e sur 5e centile. periodique et periode :
  // le pic d'autocorrélation du profil brut sans sa dérive (voir plus bas) et son décalage en cellules
  chapelet(n = 5, detail = false, fenetreMin = 2) {
    const I = lireImage(true), { px, w, h } = I, liste = troncs(n), out = [], W = M.W;
    const DX = [1, 0, 1, -1, -1, 0, -1, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];
    const montree = (i, d) => { if (d < 4) return M.D[4 * i + d] >= peau.R.Dvis && Math.floor(peau.aretes[4 * i + d]) > 0;
      const j = i + DX[d] + W * DY[d]; return j >= 0 && j < W * M.H && M.D[4 * j + d - 4] >= peau.R.Dvis && Math.floor(peau.aretes[4 * j + d - 4]) > 0; };
    const carrefour = i => { let v = 0; for (let d = 0; d < 8; d++) if (montree(i, d)) v++; return v >= 3; };
    const lumAt = (X, Y) => { const [sx, sy] = I.ecran(X, Y), x = Math.round(sx), y = Math.round(sy); if (x < 0 || y < 0 || x >= w || y >= h) return 0; return lumPx(px, I.at(x, y)); };
    const loinGrains = (X, Y) => sc.grains.every(([gx, gy, gr]) => Math.hypot(X / CELL - gx - 0.5, Y / CELL - gy - 0.5) > gr + 2);
    for (const t of liste) {
      const prof = [], pos = [], cf = [], larg = [];
      t.pts.forEach(([, , c], s) => { if (carrefour(c)) cf.push(s); });
      for (let s = 0; s + 1 < t.pts.length; s++) {
        const [ax, ay] = t.pts[s], [bx, by] = t.pts[s + 1];
        const A = peau.versEcran(ax, ay), B = peau.versEcran(bx, by), L = Math.hypot(B[0] - A[0], B[1] - A[1]), np = Math.max(1, Math.round(L * I.z));
        for (let q = 0; q < np; q++) {
          const u = q / np, lx = ax + (bx - ax) * u, ly = ay + (by - ay) * u;
          pos.push(s + u);
          if (!loinGrains(lx, ly)) { prof.push(null); continue; }
          const [X, Y] = peau.versEcran(lx, ly), nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
          let v = 0, m = 0; for (let k = -6; k <= 6; k++) { v += lumAt(X + nx * k * 0.1 * CELL, Y + ny * k * 0.1 * CELL); m++; }
          prof.push(v / m);
          // largeur de matière en travers : de part et d'autre de l'axe, jusqu'au premier pas sans matière (2,5 cellules au plus)
          let g = 0, dd = 0; for (let k = 0; k <= 25; k++) { if (lumAt(X + nx * k * 0.1 * CELL, Y + ny * k * 0.1 * CELL) > 0.06) g = k; else if (k > g + 2) break; }
          for (let k = 0; k <= 25; k++) { if (lumAt(X - nx * k * 0.1 * CELL, Y - ny * k * 0.1 * CELL) > 0.06) dd = k; else if (k > dd + 2) break; }
          larg.push((g + dd + 1) * 0.1);
        }
      }
      const lt = [...larg].sort((u, v) => u - v), largeur = lt.length ? lt[lt.length >> 1] : 0, demi = Math.max(fenetreMin, largeur) / 2;
      const lisse = [], brut = [];
      for (let q = 0; q < prof.length; q++) {
        if (cf.some(j => Math.abs(pos[q] - j) < demi + 0.5)) continue;
        if (prof[q] !== null) brut.push([pos[q], prof[q]]);
        let v = 0, m = 0, ok = true;
        for (let r = q; r >= 0 && pos[q] - pos[r] <= demi; r--) { if (prof[r] === null) { ok = false; break; } v += prof[r]; m++; }
        for (let r = q + 1; ok && r < prof.length && pos[r] - pos[q] <= demi; r++) { if (prof[r] === null) { ok = false; break; } v += prof[r]; m++; }
        if (ok && pos[q] >= demi && pos[q] <= t.pts.length - 1 - demi) lisse.push(v / m);
      }
      // périodicité : le profil brut (un échantillon par pixel ; carrefours et abords des grains ôtés) moins sa moyenne glissante
      // sur ±4 cellules (la lente dérive de la luminance le long du tronc), puis son autocorrélation r ; periodique est le plus haut
      // maximum local de r entre 0,75 et 4 cellules de décalage, borné par sa hauteur au-dessus du creux qui le précède (des grains
      // régulièrement espacés en font un pic net, vers 1 ; une matière sans motif ou une simple dérive n'en font pas : près de 0)
      let periodique = null, periode = null;
      if (brut.length > 40) {
        const z = I.z * CELL, N = prof.length, v = new Float64Array(N).fill(NaN), d = new Float64Array(N).fill(NaN), R4 = Math.round(4 * z);
        for (let q = 0; q < N; q++) if (prof[q] !== null && !cf.some(j => Math.abs(pos[q] - j) < demi + 0.5)) v[q] = prof[q];
        for (let q = 0; q < N; q++) { if (Number.isNaN(v[q])) continue; let sm = 0, m = 0; for (let r = Math.max(0, q - R4); r <= Math.min(N - 1, q + R4); r++) if (!Number.isNaN(v[r])) { sm += v[r]; m++; } if (m > R4) d[q] = v[q] - sm / m; }
        let var0 = 0, n0 = 0; for (let q = 0; q < N; q++) if (!Number.isNaN(d[q])) { var0 += d[q] * d[q]; n0++; }
        var0 /= Math.max(1, n0);
        const L1 = Math.round(0.75 * z), L2 = Math.round(4 * z), r = new Float64Array(L2 + 2);
        r[0] = 1;
        for (let lag = 1; lag <= L2 + 1; lag++) { let sxy = 0, k = 0; for (let q = 0; q + lag < N; q++) { if (Number.isNaN(d[q]) || Number.isNaN(d[q + lag])) continue; sxy += d[q] * d[q + lag]; k++; } r[lag] = k > 20 && var0 > 0 ? sxy / k / var0 : 0; }
        let best = 0, creux = 1;
        for (let lag = 1; lag <= L2; lag++) {
          creux = Math.min(creux, r[lag]);
          if (lag >= L1 && r[lag] > 0 && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) { const h = Math.min(r[lag], r[lag] - creux); if (h > best) { best = h; periode = +(lag / z).toFixed(2); } }
        }
        if (n0 > 40) periodique = +best.toFixed(3);
      }
      if (lisse.length < 12) {
        // repli du cahier du J2 (J2-75, Choix) : un tronc sans tronçon assez long se mesure sur son plus long tronçon (sans carrefour
        // ni grain) d'au moins deux fois sa largeur, lissé sur sa largeur (tools/banc/peau-mesures.mjs, rapportChapelet)
        const rc = rapportChapelet({ prof, pos, carrefours: cf, largeur, fenetreMin, cellules: t.pts.length });
        out.push({ D: t.D, cellules: t.pts.length, carrefours: cf.length, largeur: +largeur.toFixed(2), px: rc.px, repli: true,
          rapport: rc.rapport === null ? null : +rc.rapport.toFixed(3), rapport95: rc.rapport95 === null ? null : +rc.rapport95.toFixed(3), periodique, periode });
        continue;
      }
      const tri = [...lisse].sort((u, v) => u - v), pc = f => tri[Math.min(tri.length - 1, Math.floor(f * tri.length))];
      const det = detail ? { lisse: lisse.map(v => +v.toFixed(3)), debut: peau.versEcran(t.pts[0][0], t.pts[0][1]), fin: peau.versEcran(t.pts[t.pts.length - 1][0], t.pts[t.pts.length - 1][1]), milieu: peau.versEcran(...t.pts[t.pts.length >> 1].slice(0, 2)) } : {};
      out.push({ ...det, D: t.D, cellules: t.pts.length, carrefours: cf.length, largeur: +largeur.toFixed(2), px: lisse.length, part: +(lisse.length / prof.length).toFixed(2),
        rapport: +(tri[tri.length - 1] / Math.max(1e-3, tri[0])).toFixed(3), rapport95: +(pc(0.95) / Math.max(1e-3, pc(0.05))).toFixed(3), moyenne: +(lisse.reduce((u, v) => u + v, 0) / lisse.length).toFixed(3), periodique, periode });
    }
    const vus = out.filter(e => e.rapport !== null), per = out.filter(e => e.periodique !== null);
    return { phase: +peau.phase.toFixed(3), troncs: out, pire: vus.length ? Math.max(...vus.map(e => e.rapport)) : null, periodiqueMax: per.length ? Math.max(...per.map(e => e.periodique)) : null };
  },
  // C8 : profil de luminance (matière seule) le long du plus gros tronc, et sens du flux net sur ce chemin (+1 : du début vers la fin)
  profilTronc(rang = 0, cellules = null) {
    // rang < 0 : le plus long des cinq plus gros troncs (suivi tant que la veine garde le tiers de sa force), pour un kymographe
    const t = cellules ? { D: 0, pts: cellules.map(c => [(c % M.W + 0.5) * CELL, (Math.floor(c / M.W) + 0.5) * CELL, c]) }
      : rang < 0 ? troncs(5, 24, 0.33).sort((u, v) => v.pts.length - u.pts.length)[0] : troncs(rang + 1)[rang];
    if (!t) return null;
    const I = lireImage(true), { px, w, h } = I, prof = [];
    const lumAt = (X, Y) => { const [sx, sy] = I.ecran(X, Y), x = Math.round(sx), y = Math.round(sy); if (x < 0 || y < 0 || x >= w || y >= h) return 0; return lumPx(px, I.at(x, y)); };
    let flux = 0;
    const W = M.W, DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1];
    for (let s = 0; s + 1 < t.pts.length; s++) {
      const [ax, ay, ca] = t.pts[s], [bx, by, cb] = t.pts[s + 1];
      // débit net signé de l'arête ca -> cb (qNet est rapporté au sens de la direction k, de la cellule i vers sa voisine)
      for (let k = 0; k < 4; k++) { if (ca + DXk[k] + W * DYk[k] === cb) flux += peau.qNet[4 * ca + k]; if (cb + DXk[k] + W * DYk[k] === ca) flux -= peau.qNet[4 * cb + k]; }
      const A = peau.versEcran(ax, ay), B = peau.versEcran(bx, by), L = Math.hypot(B[0] - A[0], B[1] - A[1]), np = Math.max(1, Math.round(L * I.z)), nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
      for (let q = 0; q < np; q++) { const u = q / np, [X, Y] = peau.versEcran(ax + (bx - ax) * u, ay + (by - ay) * u); let v = 0; for (let k = -4; k <= 4; k++) v += lumAt(X + nx * k * 0.1 * CELL, Y + ny * k * 0.1 * CELL); prof.push(+(v / 9).toFixed(4)); }
    }
    return { D: t.D, cellules: t.pts.map(p => p[2]), flux: +flux.toFixed(3), prof, t: +temps.toFixed(3), phase: +peau.phase.toFixed(3) };
  },
  // profils de luminance en travers (diagnostic) : pour chaque [X, Y, nx, ny] (monde affiché, normale unitaire), 33 points de −16 à 16 unités
  profils(liste, seule = false) {
    const I = lireImage(seule), { px, w, h } = I;
    const lumAt = (X, Y) => { const [sx, sy] = I.ecran(X, Y), x = Math.round(sx), y = Math.round(sy); if (x < 0 || y < 0 || x >= w || y >= h) return 0; return lumPx(px, I.at(x, y)); };
    return liste.map(([X, Y, nx, ny]) => { const r = []; for (let s = -16; s <= 16; s++) r.push(+lumAt(X + nx * s, Y + ny * s).toFixed(3)); return r; });
  },
  // dépose une image (lignes de pixels en niveaux de gris 0..1, ou RGB) dans shots/ par la même voie que capture
  async deposer(nom, lignes, echelle = 1) {
    const H = lignes.length, Wd = lignes[0].length, c = document.createElement('canvas'); c.width = Wd * echelle; c.height = H * echelle;
    const g = c.getContext('2d'), im = g.createImageData(Wd * echelle, H * echelle);
    for (let y = 0; y < H * echelle; y++) for (let x = 0; x < Wd * echelle; x++) { const v = lignes[Math.floor(y / echelle)][Math.floor(x / echelle)], o = 4 * (y * Wd * echelle + x); const r = Array.isArray(v) ? v : [v, v, v]; im.data[o] = 255 * Math.min(1, r[0]); im.data[o + 1] = 255 * Math.min(1, r[1]); im.data[o + 2] = 255 * Math.min(1, r[2]); im.data[o + 3] = 255; }
    g.putImageData(im, 0, 0);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
    await fetch('/__shot/' + nom, { method: 'POST', body: b });
    return nom;
  },
  // la piste des tisserands là où est le corps, et seulement là. tissuSansMatiere : part des cellules de tissu (biomasse affichée > 0,3)
  // dont le centre affiché porte moins du dixième de la piste attendue (1 : là où les tisserands sont aussi denses que voulu) ;
  // horsCorps : part de la piste totale posée à plus d'une cellule de toute cellule vivante, et le plus fort texel dehors
  matiere() {
    const L = lirePiste(), { px, x0, y0, w, h, f } = L, W = M.W, H = M.H;
    let tissu = 0, vide = 0;
    for (let a = 0; a < M.n; a++) { const i = M.list[a], b = peau.mAff[i]; if (b <= 0.3) continue; tissu++; const [X, Y] = centre(i); let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += L.lit(X + dx / f, Y + dy / f); if (s / 9 < 0.1) vide++; }
    let tot = 0, dehors = 0, maxDehors = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = 4 * (y * w + x), v = px[o]; if (!(v > 0)) continue;
      tot += v;
      const [lx, ly] = peau.versLogique((x0 + x + 0.5) / f, (y0 + y + 0.5) / f), cx = Math.floor(lx / CELL), cy = Math.floor(ly / CELL);
      let pres = false;
      for (let dy = -1; dy <= 1 && !pres; dy++) for (let dx = -1; dx <= 1; dx++) { const X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && M.alive[Y * W + X]) { pres = true; break; } }
      if (!pres) { dehors += v; if (v > maxDehors) maxDehors = v; }
    }
    return { tissu, tissuSansMatiere: +(vide / Math.max(1, tissu)).toFixed(3), horsCorps: +(dehors / Math.max(1e-9, tot)).toFixed(4), maxDehors: +maxDehors.toFixed(3) };
  },
};
