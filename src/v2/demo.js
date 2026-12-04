// Page d'essai de la peau (v2.html) : le corps logique du prototype (src/v2/reseau.js, scénario des neuf grains) tourne
// à 10 tics par seconde dans une boîte ronde ; le pilote (src/v2/peau.js) le décrit à la carte graphique ; les agents
// (SimPeau, src/sim.js) l'habillent ; la composition (Renderer.drawPeau, src/render.js) dessine le tout.
//
// Sens unique : logique → pilote → carte graphique. Les seules lectures de la carte graphique sont les outils de banc
// en bas de ce fichier (compter, sonder, mesurer), et rien de ce qu'ils lisent ne retourne à la logique.
//
// Adresse : v2.html?auto          le joueur scripté du prototype tient la barre (sinon : un clic pose la cible)
//           &touch | &profil=1|2  profil téléphone (Fluide) ou ordinateur (Éblouissant) ; par défaut selon l'appareil
//           &aw=512&ah=512&r=0.75 nombre d'agents (largeur × hauteur de leur texture) et finesse de la piste
//           &f=0|1|2              cran de finesse du profil (défaut 1)
//           &dpr=1.5              densité d'écran à simuler ; &t=300 : partir de la 300e seconde ; &pause
//           &toile=823x707        impose la définition de la toile (pour comparer un coût à la v1 à définition égale)
import { createGL } from '../gl.js';
import { SimPeau, setWorldSize } from '../sim.js';
import { Renderer } from '../render.js';
import { pickProfile } from '../quality.js';
import { creerScenario, NEUF_GRAINS } from './scenario.js';
import { Peau, REGLAGES_PEAU } from './peau.js';

const q = new URLSearchParams(location.search);
const num = (k, d) => (q.has(k) && q.get(k) !== '' && isFinite(Number(q.get(k))) ? Number(q.get(k)) : d);
const TOUCH = q.has('touch') || (!q.has('pc') && matchMedia('(pointer: coarse)').matches);
const PROF = pickProfile(num('profil', 0), TOUCH);
const AG = PROF.agents[Math.max(0, Math.min(2, num('f', 1)))];
const CELL = 8;                               // unités de monde par cellule de la maille

const canvas = document.getElementById('c');
const gl = createGL(canvas);
let sc = creerScenario(NEUF_GRAINS), M = sc.monde;
sc.scripte = q.has('auto');
setWorldSize(M.W * CELL, M.H * CELL);
const sim = new SimPeau(gl, num('aw', AG[0]), num('ah', AG[1]), num('r', AG[2]), { W: M.W, H: M.H, cell: CELL });
const peau = new Peau({ W: M.W, H: M.H, cell: CELL, agents: sim.N, finesse: sim.finesse });
const ren = new Renderer(gl, canvas, { peau: true });
ren.setLite(PROF.lite); ren.bloomMips = PROF.bloomMips;
function palette() {
  ren.deep.set([0.26, 0.09, 0.00, 0.20, 0.07, 0.00]);      // cordons, voile : l'or de la v1
  ren.mid.set([1.00, 0.60, 0.05, 0.90, 0.50, 0.05]);
  ren.hot.set([1.00, 0.95, 0.62, 1.00, 0.86, 0.50]);
}
palette();

// la boîte ronde, en unités de monde ; la caméra la cadre
const DISQUE = new Float32Array([(NEUF_GRAINS.centre[0] + 0.5) * CELL, (NEUF_GRAINS.centre[1] + 0.5) * CELL, (NEUF_GRAINS.rayon + 0.5) * CELL, 1]);
const vue = { x: DISQUE[0], y: DISQUE[1], zoom: 1 };
const E = { pouls: peau.P.pouls, trait: peau.P.trait, disque: DISQUE, cible: new Float32Array(4), voir: new Float32Array([peau.P.secours, 1, 1, 1]) };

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
  sc = creerScenario(NEUF_GRAINS); M = sc.monde; sc.scripte = !!auto;
  sim.clear(); peau.vivant.fill(0); peau.tic(M, true); sim.televerser(peau);
  temps = 0; sous = 0; sale = true;
}

function rendre() {
  ren.clearSprites();
  for (let g = 0; g < sc.grains.length; g++) {
    const [gx, gy, gr] = sc.grains[g], reste = sc.reste(g), touche = sc.touche(g);
    const k = 0.25 + 0.75 * reste;
    ren.sprite((gx + 0.5) * CELL, (gy + 0.5) * CELL, (gr + 2.4) * CELL, 0, 0.30 * k, 0.52 * k, 0.28 * k, 1 - reste, g * 1.7, 1, touche ? 1 : 0, 0);
  }
  // la cible : un anneau froid (la composition le trace par-dessus la matière, sur 1,6 pixel au moins), qui tranche sur l'or
  const c = sc.visee ? sc.visee : sc.cible >= 0 ? sc.grains[sc.cible] : null;
  if (c) {
    const x = (c[0] + 0.5) * CELL, y = (c[1] + 0.5) * CELL, r = sc.visee ? 2.6 * CELL : (sc.grains[sc.cible][2] + 3.2) * CELL;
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
    `${n(sim.N)} agents (≈ ${n(peau.est[0] + peau.est[1])} en vie) · piste ${sim.TW}×${sim.TH} · ${Math.round(ips)} images/s` +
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
const monde = ev => { const r = canvas.getBoundingClientRect(), k = canvas.width / r.width; return ren.screenToWorld((ev.clientX - r.left) * k, (ev.clientY - r.top) * k); };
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
  const [x, y] = monde(ev), z = Math.max(1, Math.min(10, vue.zoom * Math.exp(-ev.deltaY * 0.0015))), k = vue.zoom / z;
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
// la forme : où s'affiche un point de la maille logique (unités de monde), par la même lecture bilinéaire que la carte graphique
function reel(x, y) {
  const W = M.W, H = M.H, f = peau.forme, gx = x / CELL - 0.5, gy = y / CELL - 0.5;
  const x0 = Math.max(0, Math.min(W - 1, Math.floor(gx))), y0 = Math.max(0, Math.min(H - 1, Math.floor(gy)));
  const x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), fx = Math.max(0, Math.min(1, gx - x0)), fy = Math.max(0, Math.min(1, gy - y0));
  const d = k => { const v = i => (f[4 * i + k] - 128) / 254; return (v(y0 * W + x0) * (1 - fx) + v(y0 * W + x1) * fx) * (1 - fy) + (v(y1 * W + x0) * (1 - fx) + v(y1 * W + x1) * fx) * fy; };
  return [x + d(0) * CELL, y + d(1) * CELL];
}
const centre = i => reel((i % M.W + 0.5) * CELL, (Math.floor(i / M.W) + 0.5) * CELL);
// la piste (cordons, voile) sur la boîte du corps élargie de deux cellules
function lirePiste() {
  const f = sim.finesse, b = peau.P.boite, m = 2 * CELL;
  const x0 = Math.max(0, Math.floor((b[0] - m) * f)), y0 = Math.max(0, Math.floor((b[1] - m) * f));
  const w = Math.min(sim.TW - x0, Math.ceil((b[2] + 2 * m) * f)), h = Math.min(sim.TH - y0, Math.ceil((b[3] + 2 * m) * f));
  const px = new Float32Array(w * h * 4);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sim.trail.a.f); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(x0, y0, w, h, gl.RGBA, gl.FLOAT, px);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  // lecture bilinéaire en un point du monde affiché ; canaux : 0 cordons, 1 voile, -1 les deux
  const lit = (X, Y, k = -1) => {
    const tx = X * f - 0.5 - x0, ty = Y * f - 0.5 - y0, ix = Math.floor(tx), iy = Math.floor(ty);
    if (ix < 0 || iy < 0 || ix >= w - 1 || iy >= h - 1) return 0;
    const fx = tx - ix, fy = ty - iy, o = 4 * (iy * w + ix);
    const v = c => px[o + c] * (1 - fx) * (1 - fy) + px[o + 4 + c] * fx * (1 - fy) + px[o + 4 * w + c] * (1 - fx) * fy + px[o + 4 * w + 4 + c] * fx * fy;
    return k < 0 ? v(0) + v(1) : v(k);
  };
  return { px, x0, y0, w, h, f, lit };
}
// les arêtes du corps, de la plus forte à la plus faible : [D, i, k]
function aretesTriees() {
  const ar = [];
  for (let a = 0; a < M.n; a++) { const i = M.list[a]; for (let k = 0; k < 4; k++) if (M.D[4 * i + k] >= peau.R.Dvis && Math.floor(peau.aretes[4 * i + k]) > 0) ar.push([M.D[4 * i + k], i, k]); }
  return ar.sort((u, v) => v[0] - u[0]);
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
      agents: sim.N, actives: sim.lignes * sim.AW, estimes: peau.est.map(Math.round), demande: m.demande.map(Math.round), echelle: m.echelle.map(v => +v.toFixed(3)),
      profil: PROF.key, toile: [canvas.width, canvas.height], piste: [sim.TW, sim.TH], finesse: +sim.finesse.toFixed(3),
      ips: Math.round(ips), erreurs: window.__errs || [], carte: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'inconnue',
    };
  },
  vue(x, y, zoom = 1) { if (x === undefined) { vue.x = DISQUE[0]; vue.y = DISQUE[1]; vue.zoom = 1; } else { vue.x = x; vue.y = y; vue.zoom = zoom; } cadrer(); },
  voir(o) { if ('secours' in o) E.voir[0] = o.secours; if ('matiere' in o) E.voir[1] = o.matiere; if ('tissu' in o) E.voir[2] = o.tissu; if ('grains' in o) E.voir[3] = o.grains; sale = true; },
  regler(o) { peau.regler(o); return peau.R; },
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
  // coût de chaque passe du pas de peau (agents, dépôt, diffusion), carte graphique comprise, sur l'état présent
  mesurerPasses(n = 120) {
    pilote = true;
    const r = {};
    for (const [nom, bits] of [['agents', 1], ['depot', 2], ['diffusion', 4], ['pas', 7]]) {
      finir(); const t0 = performance.now();
      for (let i = 0; i < n; i++) { peau.pas(); sim.step(peau.P, bits); }
      finir(); r[nom] = +((performance.now() - t0) / n).toFixed(3);
    }
    return r;
  },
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
  // où sont les agents : par classe, dans le corps ou dehors, sur une cellule à veine ou non
  compter() {
    const { A, B } = sim.lireAgents(), W = M.W, H = M.H;
    const r = { transport: 0, voile: 0, dansCorps: 0, horsCorps: 0, transportSurVeine: 0, porteurs: 0, egares: 0 };
    for (let i = 0; i < sim.N; i++) {
      const s = B[4 * i]; if (s < -0.5) continue;
      const x = Math.floor(A[4 * i] / CELL), y = Math.floor(A[4 * i + 1] / CELL), c = x >= 0 && y >= 0 && x < W && y < H ? y * W + x : -1;
      if (s < 0.5) { r.transport++; if (c >= 0 && peau.corps[4 * c + 1] > 0) r.transportSurVeine++; if (B[4 * i + 1] >= 16) r.porteurs++; if (Math.floor(B[4 * i + 1] / 8) % 2 === 1) r.egares++; } else r.voile++;
      if (c >= 0 && M.alive[c]) r.dansCorps++; else r.horsCorps++;
    }
    return r;
  },
  // piste moyenne (cordons, voile) autour d'un point du monde, ou sur une liste de cellules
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
    const p = c(bi), p2 = c(bi + DXk[bk] + W * DYk[bk]);
    return { tronc: [(p[0] + p2[0]) / 2, (p[1] + p2[1]) / 2, +bd.toFixed(1)], front: c(jeune), grain: [(sc.grains[grain][0] + 0.5) * CELL, (sc.grains[grain][1] + 0.5) * CELL, grain], cordon: c(cordon) };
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
  // le courant : déplacement moyen des agents de transport le long du flux local (unités/s, positif vers l'aval) pendant `pas` pas de peau,
  // pour le gros des agents et pour les porteurs de grains de lumière
  async courant(pas = 30) {
    const W = M.W, a = sim.lireAgents(), fx = Float32Array.from(peau.fx), fy = Float32Array.from(peau.fy), phase = peau.phase;
    await this.avancer(pas / 60);
    const b = sim.lireAgents(), part = peau.P.naitre[3], r = { phase: +phase.toFixed(3), agents: 0, n: 0, porteurs: 0, np: 0 };
    for (let i = 0; i < sim.N; i++) {
      if (a.B[4 * i] !== 0 || b.B[4 * i] !== 0 || b.B[4 * i + 2] < a.B[4 * i + 2]) continue;      // agent de transport resté en vie
      const x = Math.floor(a.A[4 * i] / CELL), y = Math.floor(a.A[4 * i + 1] / CELL), c = y * W + x, f = Math.hypot(fx[c], fy[c]);
      if (!(f > 0.02) || peau.corps[4 * c + 1] === 0) continue;
      const d = ((b.A[4 * i] - a.A[4 * i]) * fx[c] + (b.A[4 * i + 1] - a.A[4 * i + 1]) * fy[c]) / f * 60 / pas, w = a.B[4 * i + 3] * 97.13;
      if (w - Math.floor(w) < part) { r.porteurs += d; r.np++; } else { r.agents += d; r.n++; }
    }
    r.agents = +(r.agents / Math.max(1, r.n)).toFixed(2); r.porteurs = +(r.porteurs / Math.max(1, r.np)).toFixed(2);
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
  hierarchie() {
    const W = M.W, DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], L = lirePiste(), ar = aretesTriees(), Dv = peau.R.Dvis;
    const fines = ar.filter(e => e[0] >= 1.5 * Dv && e[0] <= 4 * Dv), cap = [];
    for (let k = 0; k < Math.min(24, fines.length); k++) cap.push(fines[Math.floor(k * fines.length / Math.min(24, fines.length))]);
    rendre();
    const sw = ren.w, sh = ren.h, img = new Uint8Array(sw * sh * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, sw, sh, gl.RGBA, gl.UNSIGNED_BYTE, img);
    const vu = (X, Y) => { const [sx, sy] = ren.worldToScreen(X, Y), x = Math.round(sx), y = Math.round(sh - sy); let l = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= sw || b >= sh) continue; const o = 4 * (b * sw + a); l += (0.3 * img[o] + 0.5 * img[o + 1] + 0.2 * img[o + 2]) / 255; n++; } return l / Math.max(1, n); };
    const mesure = liste => {
      let pic = 0, larg = 0, largC = 0, lum = 0, largV = 0;
      const mi = (pts, pas, fond = 0) => { const p = Math.max(...pts); let n = 0; for (const v of pts) if (v - fond >= (p - fond) / 2) n++; return [p, n * pas]; };
      for (const [, i, k] of liste) {
        const ax = (i % W + 0.5) * CELL, ay = (Math.floor(i / W) + 0.5) * CELL, [rax, ray] = reel(ax, ay), [rbx, rby] = reel(ax + DXk[k] * CELL, ay + DYk[k] * CELL);
        const mx = (rax + rbx) / 2, my = (ray + rby) / 2, l = Math.hypot(rbx - rax, rby - ray) || 1, nx = -(rby - ray) / l, ny = (rbx - rax) / l;
        const pts = [], ptc = [], ptv = [];
        for (let s = -16; s <= 16; s += 0.5) { pts.push(L.lit(mx + nx * s, my + ny * s)); ptc.push(L.lit(mx + nx * s, my + ny * s, 0)); }
        for (let s = -16; s <= 16; s += 1) ptv.push(vu(mx + nx * s, my + ny * s));
        const [p, lg] = mi(pts, 0.5); pic += p; larg += lg; largC += mi(ptc, 0.5)[1];
        largV += mi(ptv, 1, Math.min((ptv[0] + ptv[1]) / 2, (ptv[ptv.length - 1] + ptv[ptv.length - 2]) / 2))[1];
        lum += vu(mx, my);
      }
      const m = Math.max(1, liste.length);
      return { pic: +(pic / m).toFixed(3), largeur: +(larg / m).toFixed(2), largeurCordons: +(largC / m).toFixed(2), vu: +(lum / m).toFixed(3), largeurVue: +(largV / m).toFixed(2), n: liste.length };
    };
    const tronc = mesure(ar.slice(0, 24)), capillaire = mesure(cap);
    const r = (a, b) => +(a / Math.max(0.001, b)).toFixed(2);
    return { phase: +peau.phase.toFixed(3), tronc, capillaire, rapportLargeur: r(tronc.largeur, capillaire.largeur), rapportCordons: r(tronc.largeurCordons, capillaire.largeurCordons), rapportVue: r(tronc.largeurVue, capillaire.largeurVue), rapportVu: r(tronc.vu, capillaire.vu) };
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
  // la matière là où est le corps, et seulement là. tissuSansMatiere : part des cellules de tissu (biomasse affichée > 0,3) dont le
  // centre affiché porte moins du dixième de la piste voulue (1,1 × rhoVoile × biomasse) ; horsCorps : part de la piste totale posée
  // à plus d'une cellule de toute cellule vivante (la forme déplace de moins d'une demi-cellule), et le plus fort texel dehors
  matiere() {
    const L = lirePiste(), { px, x0, y0, w, h, f } = L, W = M.W, H = M.H, rho = 1.1 * peau.R.rhoVoile;
    let tissu = 0, vide = 0;
    for (let a = 0; a < M.n; a++) { const i = M.list[a], b = peau.mAff[i]; if (b <= 0.3) continue; tissu++; const [X, Y] = centre(i); let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += L.lit(X + dx / f, Y + dy / f); if (s / 9 < 0.1 * rho * b) vide++; }
    let tot = 0, dehors = 0, maxDehors = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = 4 * (y * w + x), v = px[o] + px[o + 1]; if (!(v > 0)) continue;
      tot += v;
      const cx = Math.floor((x0 + x + 0.5) / f / CELL), cy = Math.floor((y0 + y + 0.5) / f / CELL);
      let pres = false;
      for (let dy = -1; dy <= 1 && !pres; dy++) for (let dx = -1; dx <= 1; dx++) { const X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && M.alive[Y * W + X]) { pres = true; break; } }
      if (!pres) { dehors += v; if (v > maxDehors) maxDehors = v; }
    }
    return { tissu, tissuSansMatiere: +(vide / Math.max(1, tissu)).toFixed(3), horsCorps: +(dehors / Math.max(1e-9, tot)).toFixed(4), maxDehors: +maxDehors.toFixed(3) };
  },
};
