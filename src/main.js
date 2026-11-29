// PLASMODE : boucle principale, états du jeu, entrées, liaison simulation / rendu / son / interface.
import { createGL } from './gl.js';
import { Sim, SIM_W, SIM_H } from './sim.js';
import { Renderer } from './render.js';
import { Game, PALETTES, PHAGE_PALETTE, makeAI } from './game.js';
import { KINDS } from './hosts.js';
import { LEVELS, ACTS, randomLevel, demoLevel, RIVALS } from './levels.js';
import { MUTATIONS, playerTraits, playerPalette, draft } from './mutations.js';
import { AudioEngine } from './audio.js';
import { UI, ORGANS, stars } from './ui.js';
import { pickProfile, Governor } from './quality.js';

window.__errs = [];
addEventListener('error', e => window.__errs.push(String(e.message)));
addEventListener('unhandledrejection', e => window.__errs.push(String(e.reason)));

// ---- sauvegarde ----
const SAVE_KEY = 'plasmode.save.v1';
const defaults = () => ({ unlocked: 0, picks: {}, best: {}, done: {}, bestRun: 0, opts: { vol: 0.8, music: 0.8, diff: 1, quality: 2, bloom: 1, shake: 1, fps: 0, profile: 0 } });
let save = defaults();
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) { save = { ...defaults(), ...s, opts: { ...defaults().opts, ...(s.opts || {}) } }; } } catch (e) { /* sauvegarde illisible : on repart de zéro */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* stockage indisponible */ } };
// une campagne finie avant l'ajout de nouveaux lieux : le lieu suivant s'ouvre
while (save.unlocked < LEVELS.length - 1 && save.done[LEVELS[save.unlocked].id]) save.unlocked++;

// ---- moteur ----
const canvas = document.getElementById('c');
const q = new URLSearchParams(location.search);
// lancé par Jouer.bat (petit serveur local) ou servi en ligne ; souris ou doigts
const LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname) && !q.has('enligne');
const VERSION = '1.5.1';
const TOUCH = q.has('touch') || (!q.has('souris') && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
if (TOUCH) document.body.classList.add('touch');
const PHONE = TOUCH && Math.min(innerWidth, innerHeight) < 600;
// profil de qualité (src/quality.js) : Éblouissant sur ordinateur, Fluide au doigt, ou celui choisi dans les Réglages
let PROF = pickProfile(save.opts.profile, TOUCH);
// première visite en profil Fluide : on part d'une finesse plus basse, le réglage reste libre ensuite
if (PROF.key === 'mobile' && !localStorage.getItem(SAVE_KEY)) save.opts.quality = PHONE ? 0 : 1;
let gl, sim, ren, game;
try {
  gl = createGL(canvas);
  // qualité : [agents en largeur, en hauteur, finesse de la piste]
  const AG = PROF.agents[save.opts.quality] || PROF.agents[2];
  sim = new Sim(gl, Number(q.get('aw') || AG[0]), Number(q.get('ah') || AG[1]), Number(q.get('r') || AG[2]));
  ren = new Renderer(gl, canvas);
  ren.setLite(PROF.lite); ren.bloomMips = PROF.bloomMips;
  game = new Game(sim);
} catch (e) {
  document.body.innerHTML = `<div style="padding:60px;font:18px/1.6 Segoe UI;color:#eee;max-width:760px">PLASMODE ne peut pas démarrer : ${e.message}.<br>Le jeu a besoin de WebGL2 avec rendu en virgule flottante. Mets à jour le pilote graphique ou lance le jeu dans Chrome ou Edge.</div>`;
  throw e;
}
for (let s = 0; s < 4; s++) { ren.deep.set(game.pal(s).deep, s * 3); ren.mid.set(game.pal(s).mid, s * 3); ren.hot.set(game.pal(s).hot, s * 3); }
const audio = new AudioEngine();
audio.muted = q.has('mute');
const ui = new UI(document.getElementById('ui'), act, n => audio.play(n));
ren.flowVis = TOUCH ? 0.45 : 1;   // au doigt, les filets de courant restent discrets : la matière doit primer
const applyOpts = () => { audio.setVolume(save.opts.vol); audio.setMusic(save.opts.music); ren.bloomK = [0.3, 0.55, 0.85][save.opts.bloom]; dbg.style.display = save.opts.fps ? 'block' : 'none'; };
const dbg = document.createElement('div'); dbg.id = 'dbg'; document.body.appendChild(dbg);

let forced = null, resK = 1;   // resK : finesse du dessin, abaissée en jeu si la cadence chute
function fit() {
  // on plafonne le nombre de pixels dessinés : un téléphone à très haute densité n'a pas à tout calculer
  let dpr = Math.min(window.devicePixelRatio || 1, PROF.dprCap);
  const maxPx = PROF.maxPx * resK * resK; if (innerWidth * innerHeight * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (innerWidth * innerHeight));
  const w = forced ? forced[0] : Math.round(innerWidth * dpr), h = forced ? forced[1] : Math.round(innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ren.resize();
}
addEventListener('resize', () => {
  fit();
  // l'écran change de taille (plein écran, pliage) : la boîte rapprochée se recadre
  if (typeof fillZ !== 'undefined' && fillZ > 1 && mode === 'play' && Math.abs(cam.z - fillZ) < 0.02) { const z = fillZoom(); if (z > 1) cam.z = fillZ = z; }
}); fit();
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 600); });

// ---- état ----
let mode = 'title';            // title | brief | play | pause | ending | result
let level = null, levelIdx = -1, pending = null;
let endTimer = 0, endWin = false;
let shake = 0, flash = 0, zoomPulse = 0;
const waves = [];              // ondes de choc : { x, y, r, c:[r,g,b], age, dur }
let hintQueue = [], hintShown = new Set(), asideQueue = [], asideGap = 0, slow = 0;
let demoTimer = 0;

const input = { x: innerWidth / 2, y: innerHeight / 2, l: false, r: false, shift: false, radius: 150, mode: 0, all: false };
let auto = null, wx = SIM_W / 2, wy = SIM_H / 2, pen = null, penSpeed = 0, gesture = null, gestureFrom = null, hoverNode = null;
const cam = { x: SIM_W / 2, y: SIM_H / 2, z: 1, hz: 2.1, hk: 0 };
const keys = new Set();

let lastTouch = -1e9;
const fromTouch = () => performance.now() - lastTouch < 900;
canvas.addEventListener('mousemove', e => { if (fromTouch()) return; input.x = e.clientX; input.y = e.clientY; });
addEventListener('mousemove', e => { if (fromTouch()) return; input.x = e.clientX; input.y = e.clientY; });
canvas.addEventListener('mousedown', e => { if (fromTouch()) return; audio.start(); if (e.button === 0) input.l = true; if (e.button === 2) input.r = true; });
addEventListener('mousedown', () => audio.start(), { capture: true });
addEventListener('mouseup', e => { if (fromTouch()) return; if (e.button === 0) input.l = false; if (e.button === 2) input.r = false; });
addEventListener('blur', () => { input.l = input.r = input.shift = false; keys.clear(); if (mode === 'play' && !window.__noBlurPause) act('pause'); });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => {
  e.preventDefault();
  if (mode !== 'play' && mode !== 'watch') return;
  if (e.ctrlKey || mode === 'watch') {
    // zoom autour du curseur : le point sous la souris reste sous la souris
    const dpr = canvas.width / innerWidth, before = ren.screenToWorld(e.clientX * dpr, e.clientY * dpr);
    if (mode === 'play' && game.hosts.on && game.hosts.ctrl) { cam.hz = Math.max(1.2, Math.min(3.4, cam.hz * (e.deltaY > 0 ? 0.87 : 1.15))); return; }
    const nz = Math.max(1, Math.min(3.2 * ((level && level.world) || 1), cam.z * (e.deltaY > 0 ? 0.87 : 1.15)));
    const sc = ren.baseScale() * nz;
    cam.x = before[0] - (e.clientX * dpr - canvas.width / 2) / sc; cam.y = before[1] - (e.clientY * dpr - canvas.height / 2) / sc; cam.z = nz;
  } else input.radius = Math.max(45, Math.min(440 * ((level && level.world) || 1), input.radius * (e.deltaY > 0 ? 0.88 : 1.14)));
}, { passive: false });
addEventListener('keydown', e => {
  audio.start();
  if (e.key === 'Shift') input.shift = true;
  keys.add(e.code);
  if (e.code === 'Tab' || (mode === 'play' && e.code.startsWith('Arrow'))) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Escape') { if (mode === 'watch') toTitle(); else if (mode === 'play') act('pause'); else if (mode === 'pause') act('resume'); else if (ui.current === 'options' || ui.current === 'help') act(optFrom); else if (['levels', 'brief', 'interlude', 'carnet', 'strains'].includes(ui.current)) act('title'); }
  if ((e.key || '').toLowerCase() === 'c' && (mode === 'play' || mode === 'watch' || mode === 'pause')) capture();
  if (mode === 'play') {
    const k = (e.key || '').toLowerCase();
    if (e.code === 'Space') { e.preventDefault(); game.useSurge(); }
    if (k === 'e') game.useToxin(wx, wy);
    if ((k === 'a' || k === 'q') && !(game.hosts.on && !game.hosts.passive)) game.useBud(wx, wy);
    // hôtes : Tab change de corps, F poste ou rappelle la meute
    if (game.hosts.on && !game.hosts.passive) {
      if (e.code === 'Tab') { if (!game.hosts.switchNext()) audio.play('deny'); }
      if (e.code === 'KeyF' && game.hosts.had) game.hosts.postOne();
      if (e.code === 'KeyG' && game.hosts.had) game.hosts.recall();
      if (e.code === 'KeyR') game.hosts.useLure();
    }
    // organes : le curseur sur un de ses nœuds, puis 1, 2, 3 (ou X pour retirer)
    if (hoverNode) {
      const pick = e.code === 'Digit1' ? 'epine' : e.code === 'Digit2' ? 'sporange' : e.code === 'Digit3' ? 'ganglion' : e.code === 'Digit4' ? 'oeil' : (k === 'x' || e.code === 'Digit0') ? null : undefined;
      if (pick !== undefined && (pick === null ? hoverNode.organ : game.unlock.includes(pick))) { if (!game.setOrgan(hoverNode, pick)) audio.play('deny'); }
    }
    if (k === 'p') act('pause');
    if (k === 'h') document.getElementById('hud').classList.toggle('on');
  }
});
addEventListener('keyup', e => { if (e.key === 'Shift') input.shift = false; keys.delete(e.code); });

// ---- au doigt ----
// un doigt : appeler et tracer (ou repousser si la pastille Repousser est armée) ; deux doigts : zoomer et faire glisser la vue ;
// dans le corps d'un hôte, le pouce gauche tient un manche virtuel
const fingers = new Map();
const touch = { repel: false, all: false, stick: null, pinch: null, pinched: false, t0: 0 };
const stickEl = document.createElement('div'); stickEl.id = 'stick'; stickEl.innerHTML = '<i></i>'; document.body.appendChild(stickEl);
function syncFingers() {
  const n = fingers.size, pts = [...fingers.values()];
  if (n === 0) { input.l = input.r = false; touch.pinch = null; touch.pinched = false; }
  // après un pincement, le doigt qui reste ne trace pas : il faut tout relever avant un nouveau geste
  else if (n === 1) { input.x = pts[0].x; input.y = pts[0].y; input.l = !touch.repel && !touch.pinched; input.r = touch.repel && !touch.pinched; touch.pinch = null; }
  else {
    input.l = input.r = false; touch.pinched = true;
    const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2, d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
    const hosted = mode === 'play' && game.hosts.on && game.hosts.ctrl;
    if (!touch.pinch) touch.pinch = { d, z: hosted ? cam.hz : cam.z, mx, my, cx: cam.x, cy: cam.y };
    const k = d / touch.pinch.d, sc = ren.baseScale() * cam.z * innerWidth / canvas.width;
    if (hosted) cam.hz = Math.max(1.2, Math.min(3.4, touch.pinch.z * k));
    else if (mode === 'play' || mode === 'watch') { cam.z = Math.max(1, Math.min(3.2 * ((level && level.world) || 1), touch.pinch.z * k)); cam.x = touch.pinch.cx - (mx - touch.pinch.mx) / sc; cam.y = touch.pinch.cy - (my - touch.pinch.my) / sc; }
  }
}
// le navigateur ne doit rien faire de ces doigts : ni défilement, ni zoom de page, ni rafraîchissement
for (const ev of ['touchstart', 'touchmove', 'touchend']) canvas.addEventListener(ev, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
// plein écran : redemandé à chaque lieu (le doigt qui ouvre le lieu suffit), sinon la barre d'état chevauche le jeu
let askedFull = false;
function goFull() {
  if (askedFull || !TOUCH || document.fullscreenElement || document.webkitFullscreenElement) return; askedFull = true;
  const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
  if (rq) Promise.resolve(rq.call(el, { navigationUI: 'hide' })).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
}
addEventListener('pointerup', e => { if (e.pointerType === 'touch') goFull(); }, { capture: true });
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return;
  lastTouch = performance.now(); audio.start();
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sans capture, le doigt reste suivi tant qu'il est sur la toile */ }
  const hosted = mode === 'play' && game.hosts.on && !game.hosts.passive && game.hosts.ctrl;
  if (hosted && !touch.stick && e.clientX < innerWidth * 0.32 && e.clientY > innerHeight * 0.3) {
    touch.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 };
    stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px'; stickEl.classList.add('on'); stickEl.firstChild.style.transform = 'translate(-50%, -50%)';
    return;
  }
  // un geste en cours ne se laisse pas interrompre : un second contact (paume, autre pouce, bord de la main qui tient
  // l'appareil) est ignoré dès que le premier doigt trace ou est posé depuis un instant, ou s'il est large comme une paume ;
  // un pincement, ce sont deux doigts posés presque ensemble
  if (fingers.size >= 1 && (touch.drawing || performance.now() - touch.t0 > 250 || (e.width || 0) > 60)) return;
  if (fingers.size === 0) { touch.drawing = false; touch.x0 = e.clientX; touch.y0 = e.clientY; touch.t0 = performance.now(); }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); syncFingers();
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'touch') return;
  lastTouch = performance.now();
  if (touch.stick && touch.stick.id === e.pointerId) {
    const R = Math.max(46, innerHeight * 0.11); let dx = (e.clientX - touch.stick.ox) / R, dy = (e.clientY - touch.stick.oy) / R; const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    touch.stick.dx = l < 0.18 ? 0 : dx; touch.stick.dy = l < 0.18 ? 0 : dy;
    stickEl.firstChild.style.transform = `translate(calc(-50% + ${dx * R}px), calc(-50% + ${dy * R}px))`;
    return;
  }
  if (fingers.has(e.pointerId)) {
    if (fingers.size === 1 && !touch.drawing && Math.hypot(e.clientX - touch.x0, e.clientY - touch.y0) > 14) touch.drawing = true;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); syncFingers();
  }
});
const fingerUp = e => {
  if (e.pointerType !== 'touch') return;
  lastTouch = performance.now();
  if (touch.stick && touch.stick.id === e.pointerId) { touch.stick = null; stickEl.classList.remove('on'); return; }
  fingers.delete(e.pointerId); if (fingers.size === 0) touch.drawing = false; syncFingers();
};
canvas.addEventListener('pointerup', fingerUp); canvas.addEventListener('pointercancel', fingerUp);
// les pastilles du bas et la bulle des organes répondent au doigt (et à la souris)
document.getElementById('ui').addEventListener('click', e => {
  const tip = e.target.closest('[data-organ]');
  if (tip && mode === 'play' && hoverNode) { const o = tip.dataset.organ === 'x' ? null : tip.dataset.organ; if (o === null ? hoverNode.organ : game.unlock.includes(o)) { if (!game.setOrgan(hoverNode, o)) audio.play('deny'); } return; }
  const ab = e.target.closest('.ab'); if (!ab) return;
  const k = ab.dataset.ab;
  if (k === 'pause') { if (mode === 'play') act('pause'); return; }
  if (mode !== 'play') return;
  if (k === 'attract') touch.repel = false;
  else if (k === 'repel') touch.repel = !touch.repel;
  else if (k === 'all') touch.all = !touch.all;
  else if (k === 'surge') game.useSurge();
  else if (k === 'toxin') game.useToxin(wx, wy);
  else if (k === 'bud') game.useBud(wx, wy);
  else if (k === 'tab') { if (!game.hosts.switchNext()) audio.play('deny'); }
  else if (k === 'order') { if (game.hosts.had && !game.hosts.postOne()) game.hosts.recall(); }
  else if (k === 'lure') game.hosts.useLure();
  else if (k === 'view') { cam.z = cam.z > 1.04 ? 1 : Math.max(fillZ, 1); }
  else if (k === 'map') { if (keys.has('KeyV')) keys.delete('KeyV'); else keys.add('KeyV'); }
  for (const el of document.querySelectorAll('.ab')) { const a = el.dataset.ab; if (a === 'repel') el.classList.toggle('armed', touch.repel); if (a === 'all') el.classList.toggle('armed', touch.all); if (a === 'map') el.classList.toggle('armed', keys.has('KeyV')); if (a === 'view') el.classList.toggle('armed', cam.z <= 1.04); }
});

// capture d'écran (touche C) : l'image du jeu, sans l'interface, enregistrée dans captures/
let capturing = false;
function capture() {
  if (capturing) return; capturing = true;
  render(0);
  canvas.toBlob(async b => {
    try {
      if (LOCAL) { const r = await fetch('/__capture', { method: 'POST', body: b }); if (!r.ok) throw new Error('refus'); const name = await r.text(); ui.hint('Capture enregistrée : captures/' + name, 3500); }
      else { const a = document.createElement('a'), d = new Date(), z = n => String(n).padStart(2, '0'); a.href = URL.createObjectURL(b); a.download = `plasmode-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ui.hint('Capture téléchargée.', 3000); }
      audio.play('click');
    }
    catch (e) { ui.hint('Capture impossible.', 2500); }
    capturing = false;
  }, 'image/png');
}

// ---- événements de partie ----
game.on((type, d) => {
  if (type === 'load') {
    const t = d.level.tint || [1, 1, 1]; tintTo = t;
    ren.dark = !!d.level.dark; ren.floor = d.level.floor === 'chair' ? 4 : d.level.floor === 'road' ? 3 : d.level.floor === 'soil' ? 2 : d.level.floor ? 1 : 0;
    // couleurs : l'emplacement du phage prend sa teinte violette, les autres retrouvent la leur
    for (let k = 0; k < 4; k++) { const pal = game.pal(k); ren.deep.set(pal.deep, k * 3); ren.mid.set(pal.mid, k * 3); ren.hot.set(pal.hot, k * 3); ren.fedFloor[k] = game.species[k].phage ? 1 : 0; }
  }
  const demo = level && level.demo;
  const col = s => game.pal(s).css;
  const at = n => { const [sx, sy] = ren.worldToScreen(n.x, n.y); const k = innerWidth / canvas.width; return [sx * k, sy * k - 34]; };
  if (type === 'capture' && !demo && d.by === 0 && d.node.vent && !hintShown.has('vent')) {
    const pair = game.nodes.find(n => n !== d.node && n.vent === d.node.vent);
    if (pair && pair.owner === 0) { hintShown.add('vent'); ui.banner((level.ventWord && level.ventWord.open) || 'Conduit ouvert', game.pal(0).css); ui.hint((level.ventWord && level.ventWord.both) || 'Les deux bouches d’aération sont à toi : elles sont reliées. Ce qui est nourri d’un côté l’est de l’autre.', 8000); }
    else ui.hint((level.ventWord && level.ventWord.one) || 'Une bouche d’aération. Tiens aussi l’autre bout, et les deux seront reliées par le conduit.', 7000);
  }
  if (type === 'capture' && !demo && d.by === 0 && d.node.carnet && !hintShown.has('carnet')) {
    hintShown.add('carnet'); ui.banner('Le carnet', '#e8dec4'); asideQueue.unshift({ at: 0, text: 'Elle est sur le bureau. Elle est sur le carnet. Elle' }); asideGap = 0.5;
  }
  if (type === 'capture') {
    const c = game.pal(d.by).mid;
    waves.push({ x: d.node.x, y: d.node.y, r: 90, c, age: 0, dur: 0.9 });
    if (demo) return;
    if (d.by === 0) { audio.play('capture'); ui.toast(...at(d.node), d.prev > 0 ? 'Nœud arraché' : 'Nœud relié', col(0)); }
    else if (d.prev === 0) { audio.play('lost'); ui.toast(...at(d.node), 'Nœud perdu', '#ff6a7a'); shake = Math.max(shake, 5); }
    else audio.play('rivalCapture');
  } else if (type === 'sever') {
    if (demo) return;
    if (d.node.owner !== 0) { if (mode === 'play' && game.presence(0, d.node.x, d.node.y, 230) > 400) { audio.play('cut'); ui.toast(...at(d.node), 'Nœud ennemi isolé', col(0)); waves.push({ x: d.node.x, y: d.node.y, r: 60, c: game.pal(0).hot, age: 0, dur: 0.6 }); } return; }
    audio.play('sever'); ui.toast(...at(d.node), 'Veine sectionnée', '#ff8a5a'); shake = Math.max(shake, 4);
  } else if (type === 'reconnect') {
    if (demo || d.node.owner !== 0) return;
    audio.play('reconnect');
  } else if (type === 'eliminated') {
    focus = { x: d.node.x, y: d.node.y };
    waves.push({ x: d.node.x, y: d.node.y, r: 420, c: game.pal(d.species).hot, age: 0, dur: 2.2 });
    waves.push({ x: d.node.x, y: d.node.y, r: 200, c: game.pal(d.by).mid, age: 0, dur: 1.2 });
    if (demo) return;
    shake = Math.max(shake, 16); flash = 1; slow = 1.3; audio.play(d.species === 0 ? 'dead' : 'eliminated');
    if (d.species !== 0 && d.by === 0 && level.act !== 2 && !(level.names && level.names[d.species])) { asideQueue.unshift({ at: 0, text: ['', 'La bleue ne répond plus.', 'La rouge ne répond plus.', 'La verte ne répond plus. La verte.'][d.species] || 'Elle ne répond plus.' }); asideGap = 2.5; }
    if (d.species !== 0) ui.banner(game.nameOf(d.species) + ' s’éteint', col(d.species));
    if (d.species !== 0 && d.by === 0 && !level.free && !level.run) trace.devore++;
  } else if (type === 'surge') { if (d.s === 0 && !demo) { audio.play('surge'); flash = Math.max(flash, 0.5); zoomPulse = 1; game.hosts.sprint = 1.8; } }
  else if (type === 'toxin') { if (!demo) audio.play('toxin'); waves.push({ x: d.x, y: d.y, r: d.r * 1.3, c: d.s === 0 ? [0.9, 1.0, 0.3] : d.s > 3 ? [1.0, 0.25, 0.3] : game.pal(d.s).mid, age: 0, dur: 0.8 }); if (d.s !== 0 && d.s < 4 && !demo && !hintShown.has('rtox')) { hintShown.add('rtox'); ui.hint(game.nameOf(d.s) + ' crache sa toxine sur ce qu’il défend. Recule, puis reviens.', 5000); } }
  else if (type === 'falter') {
    if (!demo && level.rivals && level.rivals[d.species]) { ui.banner(game.nameOf(d.species) + ' chancelle', col(d.species)); audio.play('cut'); if (!hintShown.has('falter')) { hintShown.add('falter'); ui.hint('Une colonie écrasée trop longtemps finit par s’effondrer. Tiens-la sous ta masse.', 6000); } }
  }
  else if (type === 'outbreak') {
    waves.push({ x: d.x, y: d.y, r: 130, c: PHAGE_PALETTE.mid, age: 0, dur: 1.2 });
    if (!demo) {
      audio.play('outbreak'); shake = Math.max(shake, 6);
      const [sx, sy] = ren.worldToScreen(d.x, d.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 40, 'Phage', PHAGE_PALETTE.css);
      if (!hintShown.has('phage')) { hintShown.add('phage'); ui.banner('Infection', PHAGE_PALETTE.css); ui.hint('Le phage court le long des veines et retourne ta matière contre toi. Tranche devant lui au clic droit : sans veine à dévorer, il meurt.', 9000); }
    }
  }
  else if (type === 'sugar') {
    waves.push({ x: d.x, y: d.y, r: 150, c: [0.6, 1.0, 0.6], age: 0, dur: 1.4 });
    if (!demo && !d.quiet) { audio.play('sugar'); const [sx, sy] = ren.worldToScreen(d.x, d.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 44, 'Goutte de sucre', '#b8ffb0'); if (!hintShown.has('sugar')) { hintShown.add('sugar'); ui.hint('Une goutte de sucre vient de tomber : un nœud riche, au premier qui le relie.', 6000); } }
  } else if (type === 'warn') {
    if (!demo) { audio.play('warn'); const [sx, sy] = ren.worldToScreen(d.x, d.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k, (level.labNames && level.labNames.anti) || 'Antibiotique', '#ff6a7a'); if (!hintShown.has('anti')) { hintShown.add('anti'); ui.hint(((level.labNames && level.labNames.anti) || 'Antibiotique') + ' : le cercle rouge va tout dissoudre. Clic droit pour retirer ta matière.', 6000); } }
  }
  else if (type === 'man') {
    if (!demo) { audio.play('dead'); shake = Math.max(shake, 10); ui.banner(d.first ? 'Il est entré' : (d.name || 'Un autre') + ' est là', '#dfe8f0'); if (d.first && !(game.menCfg[0] && game.menCfg[0].hunt)) ui.hint('Le laborantin. Il va de nœud en nœud et les javellise : un nœud arrosé redevient libre, et stérile un moment. Reprends derrière lui, plus vite qu’il ne nettoie.', 10000); }
  } else if (type === 'step') {
    if (d.stomp) waves.push({ x: d.x, y: d.y, r: 120, c: [0.85, 0.9, 1.0], age: 0, dur: 0.5 });
    if (!demo) { audio.play('step'); shake = Math.max(shake, d.stomp ? 7 : 1.6); }
  } else if (type === 'spray') {
    if (!demo) audio.play('spraying');
  } else if (type === 'lapse') {
    if (!demo && d.prev === 0) { const [sx, sy] = ren.worldToScreen(d.node.x, d.node.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 40, 'Nœud épuisé', '#b9a98a'); }
  } else if (type === 'cleaned') {
    waves.push({ x: d.node.x, y: d.node.y, r: 110, c: [0.6, 0.95, 0.9], age: 0, dur: 0.9 });
    if (!demo) { audio.play('lost'); const [sx, sy] = ren.worldToScreen(d.node.x, d.node.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 40, 'Javellisé', '#9ff0e0'); }
  } else if (type === 'manFlee') {
    if (!demo) { audio.play('eliminated'); ui.banner('Il s’enfuit', game.pal(0).css); asideQueue.unshift({ at: 0, text: 'Il y en a partout. Il y en a partout.' }); asideGap = 1; }
  } else if (type === 'manGone') {
    if (!demo) { audio.play('sever'); shake = Math.max(shake, 12); ui.hint('La porte a battu derrière lui, sans se refermer.', 8000); }
  }
  else if (type === 'migrate') {
    waves.push({ x: d.to.x, y: d.to.y, r: 260, c: game.pal(0).hot, age: 0, dur: 1.6 }); waves.push({ x: d.from.x, y: d.from.y, r: 120, c: game.pal(0).mid, age: 0, dur: 1.0 });
    if (!demo) { audio.play('eliminated'); flash = Math.max(flash, 0.8); const [sx, sy] = ren.worldToScreen(d.to.x, d.to.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 60, 'Le cœur migre', col(0)); ui.banner('Exode', col(0)); }
  }
  else if (type === 'organ') {
    if (!demo && d.s === 0) { audio.play(d.organ ? 'organ' : 'click'); const [sx, sy] = ren.worldToScreen(d.node.x, d.node.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 46, d.organ ? ORGANS[d.organ].name + ' en croissance' : 'Organe résorbé', col(0)); }
  } else if (type === 'organReady') {
    waves.push({ x: d.node.x, y: d.node.y, r: 70, c: game.pal(d.node.owner).hot, age: 0, dur: 0.7 });
    if (!demo && d.node.owner === 0) { audio.play('reconnect'); if (d.node.organ === 'ganglion' && !hintShown.has('gang')) { hintShown.add('gang'); ui.hint('Ganglion prêt. Trace un courant en partant de lui : il le retiendra et le rejouera sans fin.', 8000); } }
  } else if (type === 'organLost') {
    if (!demo && d.prev === 0) { const [sx, sy] = ren.worldToScreen(d.node.x, d.node.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 46, ORGANS[d.organ].name + ' détruit', '#ff6a7a'); }
  } else if (type === 'memo') {
    if (!demo && !level.free && !level.run) trace.memo++;
    if (!demo) { audio.play('capture'); const [sx, sy] = ren.worldToScreen(d.node.x, d.node.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 46, 'Courant mémorisé', col(0)); }
  } else if (type === 'spore') {
    if (!demo) audio.play('spore');
  } else if (type === 'sporeLand') {
    waves.push({ x: d.x, y: d.y, r: 60, c: game.pal(d.s).mid, age: 0, dur: 0.6 });
    if (!demo) audio.play('sporeLand');
  } else if (type === 'amoeba') {
    waves.push({ x: d.x, y: d.y, r: 120, c: [0.5, 0.9, 0.85], age: 0, dur: 1.2 });
    if (!demo) { audio.play('warn'); const [sx, sy] = ren.worldToScreen(d.x, d.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 50, (level.labNames && level.labNames.amoeba) || 'Amibe', '#8ff0e0'); if (!hintShown.has('amoeba')) { hintShown.add('amoeba'); ui.hint('Une amibe : elle rampe vers la matière et la dissout. Gave-la d’un seul coup, d’un courant épais, et elle éclate.', 9000); } }
  } else if (type === 'amoebaDead') {
    waves.push({ x: d.x, y: d.y, r: 200, c: [0.6, 1.0, 0.9], age: 0, dur: 1.4 }); waves.push({ x: d.x, y: d.y, r: 90, c: [1.0, 1.0, 0.9], age: 0, dur: 0.7 });
    if (!demo) { audio.play('eliminated'); shake = Math.max(shake, 8); const [sx, sy] = ren.worldToScreen(d.x, d.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 50, (level.labNames && level.labNames.amoebaDead) || 'Amibe éclatée', '#8ff0e0'); }
  }
  else if (type === 'infect') {
    waves.push({ x: d.host.x, y: d.host.y, r: d.host.kind === 'queen' ? 420 : 150, c: game.pal(0).hot, age: 0, dur: d.host.kind === 'queen' ? 2.2 : 1.1 });
    if (!demo) {
      const kd = KINDS[d.host.kind];
      audio.play(d.first || d.host.kind === 'queen' ? 'eliminated' : 'infect'); flash = Math.max(flash, d.first ? 1 : 0.35); shake = Math.max(shake, d.host.kind === 'queen' ? 14 : 4);
      ui.toast(...at(d.host), d.host.kind === 'queen' ? 'La reine est à toi' : d.host.kind === 'soldier' ? 'Soldat contaminé' : d.host.kind === 'person' ? 'Main serrée' : d.host.kind === 'agent' ? 'Agent contaminé' : kd.name + ' contaminée', col(0));
      if (game.hosts.passive) { /* un foyer de plus dans la ville : le toast suffit */ }
      else if (d.first) { ui.banner('Premier hôte', col(0)); slow = 1.2; ui.hint('Elle est à toi. Z Q S D ou les flèches : tu marches. Ton cœur est en elle : la matière naît là où tu vas.', 11000); asideQueue.unshift({ at: 0, text: 'Une fourmi marche de travers.' }); asideGap = 3; }
      else if (d.host.kind === 'queen') ui.banner('La reine', col(0));
      else if (d.host.kind === 'person' || d.host.kind === 'agent') { /* la rue a ses propres conseils */ }
      else if (!hintShown.has('pack')) { hintShown.add('pack'); ui.hint('Un deuxième corps. Tab : passer de l’un à l’autre. F : en laisser un posté ici, il garde ton réseau vivant autour de lui. G : rappeler la meute.', 12000); }
    }
  } else if (type === 'wave') {
    if (!demo) { audio.play('dead'); shake = Math.max(shake, 10); ui.banner(d.first ? 'Ils arrivent' : 'D’autres arrivent', '#dff6f2'); if (d.first) ui.hint('Des agents en combinaison. Leur lance brûle tes corps et ta matière. Ils tournent lentement : contourne-les, et colle-toi à eux par l’arrière. À plusieurs contre un, il cède.', 11000); }
  } else if (type === 'lure') {
    waves.push({ x: d.x, y: d.y, r: game.species[0].traits.lureRange || 700, c: [0.30, 0.18, 0.07], age: 0, dur: 1.3 }); waves.push({ x: d.x, y: d.y, r: 120, c: [1.0, 0.8, 0.4], age: 0, dur: 0.7 });
    if (!demo) audio.play('bud');
  } else if (type === 'manPanic') {
    if (!demo) { audio.play('alarm'); shake = Math.max(shake, 9); ui.banner('Il lâche tout', col(0)); }
  } else if (type === 'manTaken') {
    waves.push({ x: d.man.x, y: d.man.y, r: 700, c: game.pal(0).hot, age: 0, dur: 2.6 }); waves.push({ x: d.man.x, y: d.man.y, r: 260, c: [1, 1, 1], age: 0, dur: 1.2 });
    if (!demo) { audio.play('eliminated'); audio.play('won'); flash = 1.6; shake = 20; slow = 2.2; ui.banner(d.first ? 'Il est à toi' : (d.man.name || 'L’autre') + ' aussi', col(0)); input.radius = 260; }
  } else if (type === 'hostTake') {
    if (!d.prev) input.radius = Math.min(input.radius, 170);
    waves.push({ x: d.host.x, y: d.host.y, r: 90, c: game.pal(0).hot, age: 0, dur: 0.6 });
    if (!demo && d.prev) audio.play('reconnect');
  } else if (type === 'hostOrder') {
    if (!demo) { audio.play('click'); if (d.host) { waves.push({ x: d.host.x, y: d.host.y, r: 70, c: game.pal(0).hot, age: 0, dur: 0.6 }); ui.toast(...at(d.host), 'Corps posté', col(0)); } else ui.banner('La meute revient', col(0)); }
  } else if (type === 'bite') {
    if (!demo && d.heart) { audio.play('alarm'); shake = Math.max(shake, 7); if (!hintShown.has('heartBit')) { hintShown.add('heartBit'); ui.hint('Un soldat déchire ton cœur à terre. Engloutis un corps, vite, ou noie le soldat.', 8000); } }
    else if (!demo) { audio.play('bite'); if (d.host.state === 'mine') { if (d.host === game.hosts.ctrl) { shake = Math.max(shake, 5); if (!hintShown.has('bitten')) { hintShown.add('bitten'); ui.hint('Un soldat te mord. Fuis, ou noie-le sous ta matière : englué assez longtemps, il devient tien. Ta meute mord aussi.', 9000); } } } }
  } else if (type === 'alarm') {
    if (!demo) { audio.play('chitter'); audio.play('alarm'); const [sx, sy] = ren.worldToScreen(d.by.x, d.by.y), k = innerWidth / canvas.width; ui.toast(sx * k, sy * k - 40, 'Alerte', '#ff8a5a'); }
  } else if (type === 'hostKill') {
    waves.push({ x: d.host.x, y: d.host.y, r: 110, c: [1.0, 0.5, 0.2], age: 0, dur: 0.9 });
    if (!demo) { audio.play('sever'); ui.toast(...at(d.host), 'Soldat abattu', col(0)); }
  } else if (type === 'hostDead') {
    waves.push({ x: d.host.x, y: d.host.y, r: 160, c: [1.0, 0.25, 0.2], age: 0, dur: 1.1 });
    if (!demo) { audio.play('lost'); shake = Math.max(shake, d.ctrl ? 12 : 4); ui.toast(...at(d.host), d.ctrl ? 'Ton hôte est mort' : 'Corps perdu', '#ff6a7a'); if (d.ctrl) ui.hint(game.hosts.bodies().length ? 'Le cœur a sauté dans le corps le plus proche.' : 'Ton hôte est mort. Le cœur gît là où il est tombé : engloutis un autre corps avant qu’un soldat ne le trouve.', 8000); }
  } else if (type === 'lay') {
    if (!demo && d.mine) { audio.play('bud'); ui.toast(...at(d.host), 'Elle pond pour toi', col(0)); }
  }
  else if (type === 'deny') { audio.play('deny'); if (d.why === 'bud') ui.hint('Le bourgeon se pose sur ta propre matière.', 3500); }
  else if (type === 'bud') { audio.play('bud'); waves.push({ x: d.x, y: d.y, r: 80, c: game.pal(0).hot, age: 0, dur: 0.8 }); }
  else if (type === 'won' && !demo) {
    mode = 'ending'; endTimer = 4.2; endWin = true; audio.play('won'); ui.banner('Souche dominante', col(0)); document.body.classList.remove('playing');
    // sporulation : chaque nœud tenu éclate à son tour, du cœur vers les extrémités
    const h = game.nodes.find(n => n.isHeart && n.home === 0) || game.nodes[0];
    for (const n of game.nodes) if (n.owner === 0) {
      const dl = Math.hypot(n.x - h.x, n.y - h.y) / 520;
      waves.push({ x: n.x, y: n.y, r: 110, c: game.pal(0).hot, age: -dl, dur: 1.3 });
      waves.push({ x: n.x, y: n.y, r: 240, c: game.pal(0).mid, age: -dl - 0.15, dur: 1.9 });
    }
  }
  else if (type === 'lost' && !demo) { mode = 'ending'; endTimer = 3.4; endWin = false; lostWhy = d.why || 'heart'; document.body.classList.remove('playing'); if (lostWhy === 'fail') { flash = 2.5; shake = 22; audio.play('dead'); ui.banner((level.failText && level.failText.banner) || 'Stérilisation', '#ffffff'); } if (lostWhy === 'host') { flash = 1; shake = 14; audio.play('dead'); ui.banner('Cœur déchiré', '#ff6a7a'); } }
});

// ---- culture sans fin : une suite de boîtes tirées au hasard, de plus en plus dures, avec son propre génome ----
export const STRAINS = {
  p7: { name: 'P-7', text: 'La souche du carnet. Équilibrée, patiente, sans faiblesse marquée.', traits: {}, need: null },
  fouet: { name: 'Fouet', text: 'Rapide, mordante, fragile. Elle vit de vitesse et meurt de s’arrêter.', traits: { speed: 78, attack: 1.15, tough: 0.86, sat: 1.15, hunger: 0.1 }, need: 'carmin' },
  cuirasse: { name: 'Cuirasse', text: 'Lente, épaisse, tenace. Elle avance comme une marée et ne recule pas.', traits: { speed: 50, tough: 1.45, sat: 1.7, attack: 0.95, capBase: 38000 }, need: 'sel' },
};
function runLevel() {
  const r = save.run, d = r.depth;
  const lv = randomLevel(r.seed + d * 7919, d < 3 ? 1 : d < 6 ? 2 : 3, Math.min(3, 1 + d / 4));
  lv.run = true; lv.name = 'Boîte ' + d; lv.sub = 'Culture sans fin · souche ' + STRAINS[r.strain].name;
  return lv;
}

// ---- actions de l'interface ----
let optFrom = 'title';
function startDemo() {
  level = demoLevel(mode === 'watch' ? 3 : 2); levelIdx = -1;
  game.load(level, null);
  demoTimer = 0;
}
// rapprochement qui fait remplir à la boîte la hauteur utile de l'écran (entre le bandeau du haut et les pastilles du bas)
let fillZ = 1, fillTold = false;
function fillZoom() {
  const dishH = ren.baseScale() * SIM_H * innerWidth / canvas.width, z = Math.min(2.2, innerHeight * 0.8 / dishH);
  return z > 1.08 ? z : 1;
}
function begin(lv, idx) {
  level = lv; levelIdx = idx;
  game.difficulty = save.opts.diff;
  game.ease = lv.run || lv.free ? 0 : ((save.fails || {})[lv.id] || 0);
  game.tier = lv.run ? Math.min(12, save.run.depth - 1) : lv.tier !== undefined ? lv.tier : lv.free ? Math.floor(Object.values(save.picks).reduce((a, b) => a + b, 0) / 1.5) : Math.max(0, idx - 2);
  game.playerPal = playerPalette(lv.run ? save.run.picks : save.picks);
  game.load(lv, lv.run ? { ...playerTraits(save.run.picks), ...STRAINS[save.run.strain].traits } : playerTraits(save.picks));
  trace.devore = trace.memo = trace.tranche = 0;
  touch.repel = touch.all = false; touch.stick = null; stickEl.classList.remove('on'); fingers.clear();
  hintQueue = (lv.hints || []).slice(); hintShown = new Set(); asideQueue = (lv.asides || []).slice(); asideGap = 6;
  waves.length = 0; shake = 0; flash = 0;
  input.radius = (lv.host && game.hosts.ctrl ? 170 : 150 * (lv.world || 1)) * (TOUCH ? 1.35 : 1); input.l = input.r = false;
  // écran presque carré (téléphone pliant, tablette) : la boîte, bien plus large que haute, n'y tenait qu'en bandeau ;
  // au doigt, on s'approche pour qu'elle remplisse la hauteur, deux doigts font glisser la vue, une pastille montre toute la boîte
  const fz = TOUCH && !lv.cam && !lv.demo && !lv.host ? fillZoom() : 1;
  askedFull = false;
  document.body.classList.toggle('remplit', fz > 1);
  ui.hide(); ui.hudOn(lv, idx, game.unlock);
  document.body.classList.add('playing');
  audio.setKey(idx < 0 ? Math.floor(Math.random() * 10) : idx);
  cam.z = 1; cam.x = SIM_W / 2; cam.y = SIM_H / 2; cam.hk = 0; cam.hz = 2.1;
  if (fz > 1) { const h = game.nodes.find(n => n.isHeart && n.home === 0); cam.z = fillZ = fz; if (h) { cam.x = h.x; cam.y = h.y; } if (!fillTold) { fillTold = true; hintQueue.push({ at: 3, text: 'La boîte déborde de l’écran : deux doigts font glisser la vue, « Toute la boîte » la montre en entier.' }); } } else fillZ = 1;
  if (lv.cam) { cam.x = lv.cam.x; cam.y = lv.cam.y; cam.z = lv.cam.z; } idleT = 0; hostAuto = null; keys.clear();
  mode = 'play'; ren.fade = 0; introT = 0; focus = null; alarmT = 0;
  audio.play('start');
}
function toTitle() {
  if (swReload) { location.reload(); return; }
  mode = 'title'; ui.hudOff(); document.getElementById('hud').classList.remove('bare'); document.body.classList.remove('playing');
  if (!level || !level.demo) startDemo();
  ui.title(save);
}
// le premier lieu d'un acte s'ouvre sur une page du carnet, qu'on tourne avant la consigne
function openBrief(i) {
  if (needReload) { try { sessionStorage.setItem('plasmode.goto', String(i)); } catch (e) { /* tant pis : on reviendra au titre */ } location.reload(); return; }   // un réglage de finesse attend : il s'applique entre deux lieux, puis on rouvre ce lieu
  const lv = LEVELS[i]; pending = { lv, idx: i }; mode = 'brief';
  const opens = lv.act !== undefined && LEVELS.findIndex(l => l.act === lv.act) === i && ACTS[lv.act].page;
  if (opens) ui.interlude(lv); else ui.brief(lv, i);
}
function act(a, arg) {
  switch (a) {
    case 'title': toTitle(); break;
    case 'watch': mode = 'watch'; ui.hide(); startDemo(); document.getElementById('hud').classList.add('on', 'bare'); document.body.classList.add('playing'); ui.hint('Molette pour zoomer. Échap pour revenir.', 6000); break;
    case 'new': pending = { lv: LEVELS[0], idx: 0 }; mode = 'brief'; ui.brief(LEVELS[0], 0); break;
    case 'continue': { const i = Math.min(save.unlocked, LEVELS.length - 1); pending = { lv: LEVELS[i], idx: i }; mode = 'brief'; ui.brief(LEVELS[i], i); break; }
    case 'levels': mode = 'title'; ui.levels(save); break;
    case 'play': openBrief(Number(arg)); break;
    case 'page': if (pending) ui.brief(pending.lv, pending.idx); break;
    case 'free': {
      // culture sans fin : on reprend la culture en cours, sinon on choisit une souche
      ui.hudOff();
      if (save.run) { const lv = runLevel(); pending = { lv, idx: -1 }; mode = 'brief'; ui.brief(lv, -1, save.run); }
      else { mode = 'title'; ui.strains(STRAINS, save); }
      break;
    }
    case 'strain': { save.run = { depth: 1, picks: {}, strain: arg, seed: 1000 + Math.floor(Math.random() * 9000) }; persist(); act('free'); break; }
    case 'endrun': { delete save.run; persist(); toTitle(); break; }
    case 'go': begin(pending.lv, pending.idx); break;
    case 'retry': if (level.run) { if (save.run) act('free'); else toTitle(); } else begin(level, levelIdx); break;
    case 'next': { const i = levelIdx + 1; if (i < LEVELS.length) { ui.hudOff(); openBrief(i); } else { ui.hudOff(); mode = 'title'; ui.ending(save); } break; }
    case 'pause': if (mode === 'play') { mode = 'pause'; document.body.classList.remove('playing'); ui.pause(level); } break;
    case 'resume': if (mode === 'pause') { mode = 'play'; document.body.classList.add('playing'); ui.hide(); } break;
    case 'options': optFrom = mode === 'pause' ? 'backpause' : 'title'; ui.options(save.opts, optFrom); break;
    case 'backpause': ui.pause(level); break;
    case 'carnet': ui.carnet(save); break;
    case 'help': optFrom = mode === 'pause' ? 'backpause' : 'title'; ui.help(optFrom); break;
    case 'opt': { const [k, v] = arg.split('='); save.opts[k] = Number(v); persist(); applyOpts(); if (k === 'profile' || k === 'quality') applyProfile(); if (!['vol', 'music'].includes(k)) ui.options(save.opts, optFrom); break; }
    case 'mutate': {
      audio.play('mutate');
      if (level.run && save.run) { save.run.picks[arg] = (save.run.picks[arg] || 0) + 1; persist(); ui.result(true, lastStats, null, save, level, false); break; }
      save.picks[arg] = (save.picks[arg] || 0) + 1; persist();
      const hasNext = levelIdx >= 0 && levelIdx + 1 < LEVELS.length;
      if (levelIdx === LEVELS.length - 1) { ui.hudOff(); mode = 'title'; ui.ending(save); }
      else ui.result(true, lastStats, null, save, level, hasNext);
      break;
    }
    case 'reset': if (resetArmed) { save = { ...defaults(), opts: save.opts }; persist(); resetArmed = false; toTitle(); } else { resetArmed = true; const b = document.querySelector('[data-act=reset]'); if (b) b.textContent = 'Cliquer encore pour tout effacer'; } break;
    case 'quit': window.close(); setTimeout(() => { document.body.innerHTML = '<div style="height:100vh;display:flex;align-items:center;justify-content:center;font:200 22px Segoe UI;letter-spacing:.3em;color:#998">TU PEUX FERMER LA FENÊTRE</div>'; }, 300); break;
  }
}
let resetArmed = false, lastStats = null, lostWhy = 'heart';
const trace = { devore: 0, memo: 0, tranche: 0 };

function finish() {
  const me = game.species[0];
  // ce que la souche a fait de sa partie s'ajoute à ce qu'elle est : la fin s'en souviendra
  if (endWin && !level.free && !level.run && !save.done[level.id]) { save.trace = save.trace || { devore: 0, memo: 0, tranche: 0 }; save.trace.devore += trace.devore; save.trace.memo += trace.memo; save.trace.tranche += trace.tranche; }
  trace.devore = trace.memo = trace.tranche = 0;
  const st = { time: game.time, peak: me.peak, nodes: me.nodeCount || 0, record: false, why: endWin ? '' : lostWhy, bodies: game.hosts.on ? game.hosts.bodies().length : undefined };
  let cards = null;
  if (level.run && save.run) {
    // culture sans fin : une victoire fait descendre d'une boîte, une défaite clôt la culture
    st.depth = save.run.depth;
    if (endWin) { cards = draft(save.run.picks, game.unlock, Math.random, 3); save.run.depth++; }
    else { st.reached = save.run.depth - 1; st.runRecord = st.reached > (save.bestRun || 0); save.bestRun = Math.max(save.bestRun || 0, st.reached); delete save.run; }
    persist();
  } else if (!endWin && !level.free) {
    save.fails = save.fails || {}; save.fails[level.id] = (save.fails[level.id] || 0) + 1; persist();
  } else if (endWin && !level.free) {
    if (save.fails) delete save.fails[level.id];
    const first = !save.done[level.id];
    if (!save.best[level.id] || st.time < save.best[level.id]) { st.record = !!save.best[level.id]; save.best[level.id] = st.time; }
    save.done[level.id] = true;
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length - 1, levelIdx + 1));
    // trois étoiles : une quatrième mutation est proposée
    if (first) { const nextUnlock = LEVELS[Math.min(LEVELS.length - 1, levelIdx + 1)].unlock; cards = draft(save.picks, nextUnlock, Math.random, stars(level, st.time) >= 3 ? 4 : 3); }
    persist();
  }
  lastStats = st;
  mode = 'result'; ui.hudOff();
  const hasNext = levelIdx >= 0 && levelIdx + 1 < LEVELS.length;
  if (endWin && !cards && levelIdx === LEVELS.length - 1) ui.ending(save);
  else ui.result(endWin, st, cards, save, level, hasNext);
}

// ---- boucle ----
let last = performance.now(), acc = 0, fps = 60, time = 0, frameNo = 0;
function update() {
  const dpr = canvas.width / innerWidth;
  if (auto) { wx = auto.x; wy = auto.y; input.l = auto.mode > 0; input.r = auto.mode < 0; input.radius = auto.r || input.radius; input.shift = !!auto.all; }
  else [wx, wy] = ren.screenToWorld(input.x * dpr, input.y * dpr);
  const playing = mode === 'play';
  const canA = playing && game.unlock.includes('attract'), canR = playing && game.unlock.includes('repel');
  input.mode = canA && input.l ? 1 : canR && input.r ? -1 : 0;
  input.all = (input.shift || touch.all) && input.mode > 0;
  game.setPlayerWill(wx, wy, input.mode, input.all ? Math.max(input.radius, 300) : input.radius, input.all);
  // tracer : tant que le clic gauche est tenu et que la souris bouge, on peint un courant derrière elle
  if (input.mode > 0) {
    // nouveau geste : l'ancien courant s'efface, mais seulement quand le nouveau commence vraiment à se tracer ;
    // au doigt, un geste repris dans les trois secondes (doigt relevé pour voir, paume qui frôle) prolonge le courant au lieu de l'effacer
    if (!pen) { pen = { x: wx, y: wy, wipe: !(TOUCH && time - gestureEnd < 3) }; gesture = []; gestureFrom = game.nodes.find(n => n.owner === 0 && n.organ === 'ganglion' && n.growing <= 0 && Math.hypot(n.x - wx, n.y - wy) < 75) || null; }   // nouveau geste : l'ancien courant s'efface
    const d = Math.hypot(wx - pen.x, wy - pen.y);
    penSpeed += (d * 60 - penSpeed) * 0.2;
    // au doigt, un pas minimal de 11 px à l'écran : le tremblement d'un doigt posé ou lent ne peint pas de courants
    // dans tous les sens (ils repoussaient la matière et hachaient le tracé)
    const minSeg = TOUCH ? Math.max(4, 11 * dpr / (ren.baseScale() * cam.z)) : 4;
    if (d > minSeg) {
      const sw = Math.max(16, Math.min(60, input.radius * 0.3)) * (TOUCH ? 1.5 : 1);
      if (pen.wipe) { pen.wipe = false; game.wipeFlows(); }
      if (d < 500) { game.stroke(pen.x, pen.y, wx, wy, sw); if (gesture && gesture.length < 70) gesture.push([pen.x, pen.y, wx, wy, sw]); }
      pen.x = wx; pen.y = wy;
    }
  } else {
    // fin du geste : s'il est parti d'un ganglion, celui-ci le retient et le rejouera sans fin
    if (pen && gestureFrom && gesture && gesture.length >= 4) game.memorize(gestureFrom, gesture);
    if (pen) gestureEnd = time;
    pen = null; gesture = null; gestureFrom = null; penSpeed *= 0.8;
  }
  if (input.mode < 0) { game.stroke(wx, wy, wx + 0.01, wy, input.radius * 0.8, true); if (playing && game.presence(0, wx, wy, input.radius * 0.6) > 60) trace.tranche += 1 / 60; }
  {
    const mv = game.hosts.move; mv[0] = 0; mv[1] = 0;
    if (playing && game.hosts.on) {
      if (hostAuto) { const v = typeof hostAuto === 'function' ? hostAuto() : hostAuto; mv[0] = v[0]; mv[1] = v[1]; }
      else {
        if (keys.has('KeyW') || keys.has('ArrowUp')) mv[1] -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) mv[1] += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) mv[0] -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) mv[0] += 1;
        if (touch.stick) { mv[0] += touch.stick.dx; mv[1] += touch.stick.dy; }
      }
      // le petit bruit sec des pattes
      if ((mv[0] || mv[1]) && game.hosts.ctrl && (game.hosts.ctrl.kind === 'ant' || game.hosts.ctrl.kind === 'soldier')) { tickT -= 1 / 60; if (tickT <= 0) { tickT = game.hosts.sprint > 0 ? 0.05 : 0.085; audio.play('tick'); } }
    }
  }
  game.step(1 / 60);

  if (playing) {
    // apartés du laborantin
    asideGap -= 1 / 60;
    if (asideGap <= 0) for (let i = 0; i < asideQueue.length; i++) {
      const h = asideQueue[i];
      if ((h.at !== undefined && game.time >= h.at) || (h.when && h.when(game))) { asideQueue.splice(i, 1); ui.aside(h.text, level.live ? 9000 : 7500, level.liveK ? level.liveK(game) : 0); asideGap = level.live ? 7 : 10; break; }
    }
    // premières boîtes : si rien ne se passe, on rappelle le geste
    if (input.mode !== 0) idleT = game.time;
    if (levelIdx >= 0 && levelIdx <= 1 && game.time - idleT > 16) { idleT = game.time; ui.hint('Clic gauche sur ta matière, puis glisse vers un nœud sans lâcher.', 6000); }
    // un cœur rival assiégé par le joueur : on le signale une fois par cœur
    for (const n of game.nodes) if (n.isHeart && n.home > 0 && n.siege > 0.6 && !hintShown.has('siege' + n.home) && game.presence(0, n.x, n.y, 112) > 300) {
      hintShown.add('siege' + n.home);
      const kk = innerWidth / canvas.width, [sx, sy] = ren.worldToScreen(n.x, n.y);
      ui.toast(sx * kk, sy * kk - 60, 'Cœur étouffé', game.pal(0).css); audio.play('cut');
      if (!hintShown.has('siegeHint')) { hintShown.add('siegeHint'); ui.hint('Un cœur cerné ne se régénère plus. Maintiens la pression, il va tomber.', 6000); }
    }
    if (!hintShown.has('guard')) for (const n of game.nodes) if (n.isHeart && n.home > 0 && n.capBy === 0 && (n.guard || 0) >= 3) {
      hintShown.add('guard'); ui.hint('Ce cœur tient par ses nœuds reliés. Tranche ses veines d’abord, il tombera bien plus vite.', 7000); break;
    }
    // alarme quand le cœur est attaqué
    alarmT -= 1 / 60;
    const heart = game.nodes.find(n => n.isHeart && n.home === 0);
    if (heart && heart.capBy > 0 && heart.prog > 0.05 && alarmT <= 0) { alarmT = 1.4; audio.play('alarm'); if (!hintShown.has('heart')) { hintShown.add('heart'); ui.hint("Ton cœur est attaqué. S'il tombe, tout est perdu."); } }
    if (!hintShown.has('names') && game.time > 5.2) {
      hintShown.add('names');
      const kk = innerWidth / canvas.width;
      for (const n of game.nodes) if (n.isHeart && n.home > 0 && level.rivals && level.rivals[n.home]) {
        const [sx, sy] = ren.worldToScreen(n.x, n.y);
        ui.toast(sx * kk, sy * kk - 60, game.nameOf(n.home), game.pal(n.home).css);
      }
    }
    if (!hintShown.has('contact') && game.combat > 0.12 && game.time > 8) { hintShown.add('contact'); ui.banner('Contact', '#ffd9a0'); audio.play('alarm'); }
    // conseils
    for (let i = 0; i < hintQueue.length; i++) {
      const h = hintQueue[i];
      if ((h.at !== undefined && game.time >= h.at) || (h.when && h.when(game))) { hintQueue.splice(i, 1); ui.hint(h.text); break; }
    }
  }
}

let gestureEnd = -9;
// régulateur de cadence : résolution, puis halo (profil Fluide), puis finesse de la matière au prochain lieu
const gov = new Governor(PROF, {
  res: k => { resK = k; fit(); },
  fx: f => { ren.bloomMips = f >= 2 ? PROF.bloomMips : f === 1 ? Math.min(3, PROF.bloomMips) : 0; },
  finesse: () => { if (save.opts.quality <= 0) return; save.opts.quality--; persist(); needReload = true; ui.hint('La machine peine : la finesse de la matière baissera d’un cran au prochain lieu.', 6000); },
});
function watchPace(rdt) { if (mode === 'play') gov.sample(rdt); }
// changement de profil ou de finesse dans les Réglages : le dessin suit tout de suite, la simulation au prochain lieu
function applyProfile() {
  const np = pickProfile(save.opts.profile, TOUCH);
  if (np !== PROF) { PROF = np; gov.setProfile(np); resK = 1; ren.setLite(np.lite); ren.bloomMips = np.bloomMips; fit(); }
  const AG = PROF.agents[save.opts.quality] || PROF.agents[2];
  needReload = !q.has('aw') && !q.has('r') && (AG[0] !== sim.AW || AG[1] !== sim.AH || AG[2] !== sim.R0);
}
let needReload = false;
function frame(now) {
  const rdt = Math.min(0.1, (now - last) / 1000); last = now;
  watchPace(rdt);
  fps += (1 / Math.max(rdt, 1e-4) - fps) * 0.05;
  time += rdt; frameNo++;
  if (mode !== 'pause') {
    slow = Math.max(0, slow - rdt);
    acc += rdt * (mode === 'ending' ? 0.55 : slow > 0 ? 0.3 : 1);
    let steps = 0;
    while (acc >= 1 / 60 && steps < PROF.maxSteps) { update(); acc -= 1 / 60; steps++; }
    if (acc > 0.1) acc = 0;
  }
  if (mode === 'ending') { endTimer -= rdt; if (endTimer <= 0) finish(); }
  if (level && level.demo) {
    demoTimer += rdt;
    if (!perfChecked && time > 4 && document.hasFocus() && rdt < 0.09) {
      perfN++; perfSum += rdt;
      if (perfN >= 240) {
        perfChecked = true;
        if (perfSum / perfN > 0.024 && save.opts.quality > 0 && !q.has('r')) { save.opts.quality--; persist(); location.reload(); }
      }
    }
    if (game.state !== 'playing' || demoTimer > 200) { if (!demoEnd) demoEnd = time; if (time - demoEnd > 6) { demoEnd = 0; startDemo(); } }
  }
  render(rdt);
  requestAnimationFrame(frame);
}
let callK = 0, tintTo = [1, 1, 1], lapseT = 0, idleT = 0, hostAuto = null, tickT = 0;
let perfChecked = false, perfN = 0, perfSum = 0;
let demoEnd = 0, devView = null, introT = 9, focus = null, focusK = 0, alarmT = 0;

function render(rdt = 1 / 60) {
  // caméra
  shake *= Math.pow(0.0015, rdt); flash *= Math.pow(0.02, rdt); zoomPulse *= Math.pow(0.03, rdt);
  const sk = save.opts.shake ? shake : 0;
  const base = ren.baseScale();
  const breathe = 1 + 0.004 * Math.sin(time * 0.5) + 0.012 * zoomPulse;
  const demo0 = level && level.demo;
  const menuZoom = demo0 && mode !== 'watch' ? 1.06 : 1;
  // hôte piloté : la caméra descend sur lui et le suit, un peu en avant de sa marche
  const hc = level && game.hosts.on && (mode === 'play' || mode === 'pause' || mode === 'ending') ? game.hosts.ctrl : null;
  cam.hk += ((hc ? 1 : 0) - cam.hk) * Math.min(1, rdt * (hc ? 1.3 : 2.5));
  if (hc) {
    const mv = game.hosts.move, la = 90 / cam.hz;
    const tx = hc.x + mv[0] * la, ty = hc.y + mv[1] * la, e = cam.hk * cam.hk * (3 - 2 * cam.hk);
    // V maintenu : vue d'ensemble, le temps de s'orienter
    const over = mode === 'play' && keys.has('KeyV');
    const big = hc.kind === 'man' || hc.kind === 'person' || hc.kind === 'agent';
    const hz = over ? 1 : big ? Math.min(cam.hz, 1.5) : cam.hz;
    cam.z += (1 + (hz - 1) * e - cam.z) * Math.min(1, rdt * (big && !over ? 1.2 : 4));
    const fl = Math.min(1, rdt * (2.2 + 4 * e));
    cam.x += ((over ? SIM_W / 2 : tx) - cam.x) * fl; cam.y += ((over ? SIM_H / 2 : ty) - cam.y) * fl;
    const hw = canvas.width / (2 * base * cam.z), hh = canvas.height / (2 * base * cam.z);
    cam.x = Math.max(Math.min(hw, SIM_W / 2), Math.min(Math.max(SIM_W - hw, SIM_W / 2), cam.x));
    cam.y = Math.max(Math.min(hh, SIM_H / 2), Math.min(Math.max(SIM_H - hh, SIM_H / 2), cam.y));
  } else
  // caméra libre (Ctrl + molette) : glisse quand la souris touche un bord, reste dans la boîte
  if (cam.z > 1.001 && (mode === 'play' || mode === 'watch')) {
    const ex = input.x / innerWidth, ey = input.y / innerHeight, sp = 520 / cam.z * rdt;
    // à la souris, la vue glisse aux bords ; au doigt non (deux doigts la déplacent), sinon le tracé décroche du doigt
    if (!TOUCH) { if (ex < 0.04) cam.x -= sp; else if (ex > 0.96) cam.x += sp; if (ey < 0.05) cam.y -= sp; else if (ey > 0.95) cam.y += sp; }
    const hw = canvas.width / (2 * base * cam.z), hh = canvas.height / (2 * base * cam.z);
    cam.x = Math.max(Math.min(hw, SIM_W / 2), Math.min(Math.max(SIM_W - hw, SIM_W / 2), cam.x));
    cam.y = Math.max(Math.min(hh, SIM_H / 2), Math.min(Math.max(SIM_H - hh, SIM_H / 2), cam.y));
  } else if (!(cam.z > 1.001 && (mode === 'pause' || mode === 'ending'))) { cam.x = SIM_W / 2; cam.y = SIM_H / 2; if (mode !== 'play' && mode !== 'watch' && mode !== 'pause') cam.z = 1; }
  ren.view[0] = cam.x + (Math.random() - 0.5) * sk / cam.z + (demo0 && mode !== 'watch' ? Math.sin(time * 0.05) * 30 : 0);
  ren.view[1] = cam.y + (Math.random() - 0.5) * sk / cam.z;
  ren.view[2] = base * breathe * menuZoom * cam.z;
  // ouverture : on part du cœur, serré, et on recule jusqu'à voir toute la boîte
  if (!demo0 && introT < 4.5) {
    introT += rdt;
    const h = game.nodes.find(n => n.isHeart && n.home === 0);
    if (h) {
      const k = Math.min(1, Math.max(0, (introT - 0.6) / 3.6)), e = k * k * (3 - 2 * k), z0 = 2.6 * ((level && level.world) || 1), z = z0 + (cam.z - z0) * e;
      ren.view[0] = h.x + (cam.x - h.x) * e; ren.view[1] = h.y + (cam.y - h.y) * e; ren.view[2] = base * z * breathe;
    }
  }
  // dénouement : la caméra se penche sur le cœur qui tombe
  focusK += ((mode === 'ending' && focus ? 1 : 0) - focusK) * Math.min(1, rdt * 1.6);
  if (focus && focusK > 0.002) {
    const z = 1 + 0.5 * focusK;
    ren.view[0] += (focus.x - ren.view[0]) * focusK * 0.6; ren.view[1] += (focus.y - ren.view[1]) * focusK * 0.6; ren.view[2] *= z;
  }
  if (devView) { ren.view[0] = devView[0]; ren.view[1] = devView[1]; ren.view[2] = base * devView[2]; }
  ren.flash = flash * 0.5;
  ren.fade += ((mode === 'pause' ? 0.55 : 1) - ren.fade) * Math.min(1, rdt * 2.5);
  ren.aberr = 0.003 + 0.04 * Math.min(1, sk / 16) + 0.012 * game.danger;
  const me = game.species[0];
  for (let s = 0; s < 4; s++) ren.pulse[s] = 1 + (game.species[s].surge > 0 ? 1.5 : 0);
  if (mode === 'ending' && endWin) ren.pulse[0] = 4.5;

  if (level && level.tintAt && (mode === 'play' || mode === 'ending')) tintTo = level.tintAt(game);
  for (let i = 0; i < 3; i++) ren.tint[i] += (tintTo[i] - ren.tint[i]) * Math.min(1, rdt * 1.5);
  callK += ((mode === 'play' ? input.mode : 0) - callK) * Math.min(1, rdt * 8);
  ren.call[0] = wx; ren.call[1] = wy; ren.call[2] = input.all ? Math.max(input.radius, 300) : input.radius; ren.call[3] = Math.abs(callK) < 0.02 ? 0 : callK;
  { const kk = innerWidth / canvas.width; ui.labels((mode === 'play' || mode === 'ending' || mode === 'pause') && level ? level.labels || null : null, (x, y) => { const p = ren.worldToScreen(x, y); return [p[0] * kk, p[1] * kk]; }); }
  ren.eyeN = game.P.eyeN; ren.eyes.set(game.P.eyes);
  ren.front[0] = game.P.front[0]; ren.front[1] = game.P.front[1];
  ren.clearSprites();
  for (let mi = 0; mi < 2; mi++) { const mm = game.men[mi]; if (mm) { ren.man[mi * 4] = mm.x; ren.man[mi * 4 + 1] = mm.y; ren.man[mi * 4 + 2] = mm.angle; ren.man[mi * 4 + 3] = 1; ren.manWalk[mi] = mm.walk; ren.manInf[mi] = mm.host ? 1 : (mm.inf || 0); if (!mm.host && mm.inf > 0.01) ren.sprite(mm.x, mm.y, 130, 0, game.pal(0).mid[0], game.pal(0).mid[1], game.pal(0).mid[2], mm.inf, 0, 1, 1, 0.1); } else { ren.man[mi * 4 + 3] = 0; ren.manInf[mi] = 0; } }
  const demo = level && level.demo;
  for (const n of game.nodes) {
    const col = n.owner >= 0 ? game.pal(n.owner).mid : n.exit ? [0.75, 0.9, 1.0] : [0.30, 0.52, 0.28];
    if (n.exit) { ren.sprite(n.x, n.y, n.r * 3.4, 1, 0.8, 0.92, 1.0, 0, n.phase, 1, 0, 1); }
    if (n.station && !n.vent) { const lk = n.owner === 0 && game.linkedAt(n.x, n.y); ren.sprite(n.x, n.y, n.r * 2.7, 2, 0.8, 0.92, 1.0, 0, lk ? 1 : 0, lk ? 0.9 : 0.45); }
    if (n.vent) ren.sprite(n.x, n.y, n.r * 2.7, 2, 0.55, 0.85, 1.0, 0, n.owner === 0 ? 1 : 0, n.owner === 0 ? 0.9 : 0.45);   // bouche d'aération
    if (n.sterile > 0) ren.sprite(n.x, n.y, n.r * 2.6, 3, 0.55, 0.95, 0.9, 0.55 + 0.25 * Math.sin(time * 6 + n.phase));
    if (n.clean > 0.05 && n.owner === 0) ren.sprite(n.x, n.y, n.r * 3.0, 0, 0.6, 0.95, 0.9, n.clean, n.phase, 1, 1, 1);
    if ((n.kyste || n.exit) && !n.isHeart) { ren.sprite(n.x, n.y, n.r * 2.9, 2, 1.0, 0.9, 0.6, 0, 1, 0.55); if (n.hold > 0.2) ren.sprite(n.x, n.y, n.r * 3.3, 0, 1.0, 0.92, 0.6, Math.min(1, n.hold / ((level.front && level.front.settle) || 18)), n.phase, 1, 1, 1); }
    const cc = n.capBy >= 0 ? game.pal(n.capBy).mid : col;
    const k = n.prog > 0 ? 0.5 : 0;
    if (n.isHeart && n.home === 0 && game.hosts.on && game.hosts.ctrl) continue;   // le cœur est dans l'hôte
    ren.sprite(n.x, n.y, n.r * (n.isHeart ? 2.4 : 2.1), n.isHeart ? 1 : 0, cc[0] * k + col[0] * (1 - k), cc[1] * k + col[1] * (1 - k), cc[2] * k + col[2] * (1 - k),
      n.prog, n.phase, n.owner < 0 || n.connected ? 1 : 0, n.owner >= 0 ? 1 : 0, n.v / 16000);
    // kyste de début de boîte autour des cœurs
    if (n.isHeart && n.home >= 0 && !demo && game.time < (level.shield ?? 70) && Object.keys(level.rivals || {}).length) {
      const kf = Math.min(1, ((level.shield ?? 70) - game.time) / 6);
      ren.sprite(n.x, n.y, 62, 2, col[0], col[1], col[2], 0, 1, 0.5 * kf);
    }
  }
  for (const w of game.warnings) {
    const k = w.t / w.max;
    ren.sprite(w.x, w.y, w.r, 3, 1.0, 0.18, 0.22, 0.98 - 0.9 * ((k * 3) % 1));
    ren.sprite(w.x, w.y, w.r, 2, 1.0, 0.2, 0.25, 0, -1, 0.6 + 0.4 * k);
  }
  // organes
  for (const n of game.nodes) if (n.organ && n.owner >= 0) {
    const oc = game.pal(n.owner).hot, gk = n.growing > 0 ? 1 - n.growing / 7 : 1;
    if (n.organ === 'epine') {
      ren.sprite(n.x, n.y, 46, 7, oc[0], oc[1], oc[2], gk, n.phase, 0);
      if (gk >= 1) ren.sprite(n.x, n.y, 100, 2, oc[0], oc[1], oc[2], 0, 0, 0.22);   // portée du nuage
    } else if (n.organ === 'sporange') ren.sprite(n.x, n.y, 44, 8, oc[0], oc[1], oc[2], gk, n.phase, Math.max(0, 1 - n.cdS / 13));
    else if (n.organ === 'oeil') { ren.sprite(n.x, n.y, 44, 11, oc[0], oc[1], oc[2], gk, n.phase, 0); if (gk >= 1 && n.owner === 0) ren.sprite(n.x, n.y, 440, 2, oc[0], oc[1], oc[2], 0, 0, 0.1); }
    else ren.sprite(n.x, n.y, 44, 9, oc[0], oc[1], oc[2], gk, n.phase, n.memo ? 1 : 0);
  }
  // hôtes : fourmis libres (ambre), contaminées (la couleur de la souche), l'anneau du corps piloté
  ren.hostN = 0;
  if (game.hosts.on) {
    const pm = game.pal(0).mid, ph = game.pal(0).hot, H = game.hosts;
    const order = H.list.slice().sort((p, q) => (q.kind === 'queen' || q === H.ctrl ? 1 : 0) - (p.kind === 'queen' || p === H.ctrl ? 1 : 0));
    for (const c of order) {
      if (c.kind === 'man' && c.viaMan) { if (c === H.ctrl) ren.sprite(c.x, c.y, 120, 2, ph[0], ph[1], ph[2], 0, 1, 0.5); continue; }
      if (c.kind === 'man' || c.kind === 'person' || c.kind === 'agent') {
        // les gens : un passant a la teinte de son manteau, un agent le blanc de sa combinaison, un corps pris la couleur de la souche
        const mine = c.state === 'mine', hue = c.id * 7.0;
        const wild = c.kind === 'agent' ? [0.85, 1.0, 0.98] : [0.42 + 0.3 * Math.abs(Math.sin(hue)), 0.48 + 0.25 * Math.abs(Math.sin(hue * 1.7)), 0.62 + 0.3 * Math.abs(Math.sin(hue * 2.3))];
        const k = mine ? 1 : c.inf;
        if (ren.hostN < 16) { const b = ren.hostN++ * 3; ren.hosts[b] = c.x; ren.hosts[b + 1] = c.y; ren.hosts[b + 2] = c.r * (c === H.ctrl ? 2.0 : 1.35); }
        ren.sprite(c.x, c.y, c.r * 1.9, 13, wild[0] + (pm[0] - wild[0]) * k, wild[1] + (pm[1] - wild[1]) * k, wild[2] + (pm[2] - wild[2]) * k,
          Math.max(0, Math.min(1, c.hp / c.maxHp)) * (1 - 0.5 * c.hurt), c.a, c.leg * 0.45, mine ? 1 : c.inf, c.kind === 'agent' ? 1 : c.kind === 'man' ? 2 : 0);
        if (!mine && c.inf > 0.02) ren.sprite(c.x, c.y, c.r * 2.4, 0, pm[0], pm[1], pm[2], c.inf, c.id * 6, 1, 1, 0.2);
        if (c === H.ctrl) ren.sprite(c.x, c.y, c.r * 2.6, 2, ph[0], ph[1], ph[2], 0, 1, 0.6);
        else if (mine && c.hold) ren.sprite(c.x, c.y, c.r * 2.0, 2, ph[0], ph[1], ph[2], 0, 0, 0.3);
        continue;
      }
      if (ren.hostN < 16) { const b = ren.hostN++ * 3; ren.hosts[b] = c.x; ren.hosts[b + 1] = c.y; ren.hosts[b + 2] = c.r * (c.kind === 'queen' ? 1.7 : c === H.ctrl ? 2.6 : 1.5); }
      const K = KINDS[c.kind], mine = c.state === 'mine', wild = c.kind === 'soldier' ? [1.0, 0.36, 0.16] : c.kind === 'queen' ? [1.0, 0.62, 0.30] : [0.95, 0.60, 0.26];
      const k = mine ? 1 : c.inf, jx = c.hurt > 0 ? (Math.random() - 0.5) * 3 * c.hurt : 0, jy = c.hurt > 0 ? (Math.random() - 0.5) * 3 * c.hurt : 0;
      ren.sprite(c.x + jx, c.y + jy, c.r * 2.15, 12, wild[0] + (pm[0] - wild[0]) * k, wild[1] + (pm[1] - wild[1]) * k, wild[2] + (pm[2] - wild[2]) * k,
        Math.max(0, Math.min(1, c.hp / c.maxHp)) * (1 - 0.5 * c.hurt), c.a, c.leg, mine ? 1 : c.inf, c.kind === 'soldier' ? 1 : c.kind === 'queen' ? 2 : 0);
      if (!mine && c.kind === 'soldier' && H.ctrl) { const dd = Math.hypot(H.ctrl.x - c.x, H.ctrl.y - c.y); if (dd < 760) { const al = H.alarm > 0 ? 1 : 0, k2 = Math.min(1, (760 - dd) / 300); ren.sprite(c.x, c.y, al ? 60 : 340, 2, 1.0, al ? 0.2 : 0.42, al ? 0.15 : 0.18, 0, al ? -1 : 0, (al ? 0.9 : 0.16) * k2); } }
      if (!mine && c.inf > 0.02) ren.sprite(c.x, c.y, c.r * 2.6, 0, pm[0], pm[1], pm[2], c.inf, c.id * 6, 1, 1, 0.2);   // arc de contamination
      if (c === H.ctrl) { ren.sprite(c.x, c.y, c.r * 2.4, 2, ph[0], ph[1], ph[2], 0, 1, 0.75); ren.sprite(c.x, c.y, c.r * 4.2, 1, pm[0], pm[1], pm[2], 0, c.id * 6, 1, 1, 1); }
      else if (mine && c.hold) ren.sprite(c.x, c.y, c.r * 2.0, 2, ph[0], ph[1], ph[2], 0, 0, 0.3);
    }
  }
  if (game.hosts.on && game.hosts.lure) { const lu = game.hosts.lure, k = Math.min(1, lu.t / 1.5); ren.sprite(lu.x, lu.y, 46, 5, 1.0, 0.62, 0.25, k, lu.x * 0.01); ren.sprite(lu.x, lu.y, 30 + 90 * ((time * 0.7) % 1), 2, 1.0, 0.7, 0.3, 0, 0, 0.5 * k * (1 - (time * 0.7) % 1)); }
  // amibes
  for (const a of game.amoebas) ren.sprite(a.x, a.y, a.r * 1.35, 6, 0.45, 0.95, 0.85, Math.min(1, a.indig / 6), a.phase, 0);
  // spores en vol : une trajectoire en cloche
  for (const sp of game.spores) {
    const k = sp.t / sp.dur, pc2 = game.pal(sp.s).hot;
    for (let j = 0; j < 3; j++) {
      const kk = Math.max(0, k - j * 0.05), x = sp.x0 + (sp.x1 - sp.x0) * kk, y = sp.y0 + (sp.y1 - sp.y0) * kk - Math.sin(kk * Math.PI) * 46;
      ren.sprite(x, y, 13 - j * 3, 10, pc2[0], pc2[1], pc2[2], 0);
    }
  }
  // survol d'un de ses nœuds : proposer les organes
  hoverNode = null;
  if (mode === 'play' && ['epine', 'sporange', 'ganglion', 'oeil'].some(o => game.unlock.includes(o))) {
    for (const n of game.nodes) if (n.owner === 0 && !n.isHeart && Math.hypot(n.x - wx, n.y - wy) < n.r * 2.2) { hoverNode = n; break; }
  }
  ui.organTip(hoverNode, hoverNode ? ren.worldToScreen(hoverNode.x, hoverNode.y).map(v => v * innerWidth / canvas.width) : null, game.unlock);
  for (const bd of game.buds) ren.sprite(bd.x, bd.y, 30, 0, 1.0, 0.85, 0.4, bd.life / bd.max, bd.x, 1, 0, 1);
  for (const l of game.lights) if (l.power > 0.05) ren.sprite(l.x, l.y, 46, 4, 1.0, 0.86, 0.55, 0, 0, 0);
  for (const x of game.toxins) { const tc = x.tint || (x.s === 0 ? [0.9, 1.0, 0.25] : x.s > 3 ? [1.0, 0.25, 0.3] : game.pal(x.s).mid); ren.sprite(x.x, x.y, x.r * 1.25, 5, tc[0], tc[1], tc[2], Math.min(1, x.life / 0.8), x.x * 0.01); }
  if (waves.length > PROF.waves) waves.splice(0, waves.length - PROF.waves);   // profil Fluide : moins d'ondes à la fois, les plus anciennes partent
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i]; w.age += rdt;
    if (w.age < 0) continue;
    if (w.age >= w.dur) { waves.splice(i, 1); continue; }
    ren.sprite(w.x, w.y, w.r, 3, w.c[0], w.c[1], w.c[2], w.age / w.dur);
  }
  if (mode === 'play') {
    const pc = input.mode < 0 ? [1.0, 0.45, 0.35] : game.pal(0).hot;
    const rad = input.all ? Math.max(input.radius, 300) : input.radius;
    // au doigt, pas de survol : rien quand le doigt est levé ; posé, le grand cercle d'appel reste à peine visible
    // (il cachait la zone guidée) et seul le trait du courant se lit nettement
    if (!TOUCH) { ren.sprite(wx, wy, rad, 2, pc[0], pc[1], pc[2], 0, input.mode, input.mode !== 0 ? 1 : 0.3); ren.sprite(wx, wy, 7, 3, pc[0], pc[1], pc[2], 0.55); }
    else if (input.mode !== 0) ren.sprite(wx, wy, rad, 2, pc[0], pc[1], pc[2], 0, input.mode, 0.08);
    // la largeur du courant qu'on tracerait, visible dès que le clic gauche est tenu
    if (input.mode > 0) ren.sprite(wx, wy, Math.max(16, Math.min(60, input.radius * 0.3)), 2, pc[0], pc[1], pc[2], 0, 0, 0.9);
  }
  // écran de résultat : la boîte se rejoue en accéléré derrière le panneau
  let lapse = null;
  if (mode === 'result' && game.history.length > 8) {
    lapseT += rdt;
    const n = game.history.length, run = 9, hold = 2.5, t = lapseT % (run + hold);
    lapse = { frames: game.history, f: Math.min(n - 1, t / run * (n - 1)) };
  } else lapseT = 0;
  ren.draw(sim, time, game.P.loss, game.P.lights, game.P.lightsB, game.P.lightN, lapse);

  if (frameNo % 6 === 0) {
    if (mode === 'play' || mode === 'ending') ui.hudUpdate(game, input);
    const rv = [1, 2, 3].map(s => game.species[s].active && game.species[s].alive ? game.species[s].count / 250000 : 0);
    audio.update({ mass: demo ? 0.35 : me.count / 250000, combat: demo ? 0 : game.combat, danger: demo ? 0 : Math.max(game.danger, game.men.length ? 0.35 + 0.25 * game.men.filter(m => m.spray > 0).length : 0), phage: demo ? 0 : (game.species.find(x => x.phage) || { count: 0 }).count / 20000, dark: !demo && !!level.dark, lab: !demo && (level.world || 1) > 1 && level.floor === true, rain: !demo && level.floor === 'road', soil: !demo && level.floor === 'soil', will: mode === 'play' ? input.mode : 0, draw: mode === 'play' ? penSpeed : 0, rivals: demo ? [0.2, 0.2, 0.2] : rv, menu: demo });
    if (save.opts.fps) dbg.textContent = `${fps.toFixed(0)} i/s  ${PROF.name} ${Math.round(resK * 100)}%  ` + game.species.filter(s => s.active).map(s => `${game.pal(s.s).name} ${Math.round(s.count / 1000)}k/${Math.round(s.cap / 1000)}k`).join('  ');
  }
}

// ---- diagnostic (?diag=1) : ce que la carte graphique sait faire, et ce que la simulation produit vraiment sur cet appareil ----
async function diagnostic() {
  const L = [], add = (k, v) => L.push(k + ' : ' + v), tryIt = (k, f) => { try { add(k, f()); } catch (e) { add(k, 'ERREUR ' + e.message); } };
  add('version', VERSION); add('navigateur', navigator.userAgent);
  add('écran', `${innerWidth}x${innerHeight} css, densité ${devicePixelRatio}, toile ${canvas.width}x${canvas.height}, doigt ${TOUCH}, téléphone ${PHONE}, finesse ${save.opts.quality}, profil ${PROF.name}, résolution ${Math.round(resK * 100)} %, halo ${ren.bloomMips}`);
  tryIt('carte', () => { const d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); });
  tryIt('extensions', () => ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'EXT_float_blend', 'OES_texture_float_linear'].map(x => x + '=' + (gl.getExtension(x) ? 'oui' : 'NON')).join(', '));
  tryIt('limites', () => `texture ${gl.getParameter(gl.MAX_TEXTURE_SIZE)}, uniformes fragment ${gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)}, sommet ${gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)}, cibles ${gl.getParameter(gl.MAX_DRAW_BUFFERS)}, textures sommet ${gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)}, point ${gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE).join('-')}`);
  tryIt('précision', () => { const f = (sh, pr) => { const x = gl.getShaderPrecisionFormat(sh, pr); return x.precision + '/' + x.rangeMax; }; return `fragment haute ${f(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)}, moyenne ${f(gl.FRAGMENT_SHADER, gl.MEDIUM_FLOAT)}, sommet haute ${f(gl.VERTEX_SHADER, gl.HIGH_FLOAT)}`; });
  begin(LEVELS[0], 0); introT = 9;
  while (gl.getError() !== gl.NO_ERROR) { /* on vide les erreurs anciennes */ }
  const t0 = performance.now(); let frames = 0; await new Promise(r => { const f = () => { frames++; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
  add('cadence', Math.round(frames / 4) + ' images/s');
  tryIt('erreur GL après 4 s', () => { const e = gl.getError(); return e === gl.NO_ERROR ? 'aucune' : '0x' + e.toString(16); });
  add('agents', `${sim.AW}x${sim.AH} = ${sim.N}, piste ${sim.TW}x${sim.TH}`);
  tryIt('agents lus', () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, sim.agents.a.f);
    gl.readBuffer(gl.COLOR_ATTACHMENT0); const A = new Float32Array(sim.AW * sim.AH * 4); gl.readPixels(0, 0, sim.AW, sim.AH, gl.RGBA, gl.FLOAT, A);
    gl.readBuffer(gl.COLOR_ATTACHMENT1); const B = new Float32Array(sim.AW * sim.AH * 4); gl.readPixels(0, 0, sim.AW, sim.AH, gl.RGBA, gl.FLOAT, B);
    gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let alive = 0, nan = 0, inside = 0, sx = 0, sy = 0; const ex = [], hd = new Set();
    for (let i = 0; i < sim.N; i++) { const sp = B[i * 4]; if (sp > -0.5) { alive++; const x = A[i * 4], y = A[i * 4 + 1]; if (!(x === x) || !(y === y)) nan++; else { sx += x; sy += y; if (x >= 0 && y >= 0 && x <= SIM_W && y <= SIM_H) inside++; } if (hd.size < 4000) hd.add(Math.round(A[i * 4 + 2] * 100)); if (ex.length < 4) ex.push([x, y, A[i * 4 + 2], A[i * 4 + 3], sp].map(v => +(+v).toFixed(1)).join(' ')); } }
    return `vivants ${alive}, caps distincts ${hd.size} (tirage sain : des centaines), hors valeur ${nan}, dans la boîte ${inside}, centre ${alive ? Math.round(sx / alive) + ',' + Math.round(sy / alive) : '-'}, erreur 0x${gl.getError().toString(16)} | ${ex.join(' | ')}`;
  });
  tryIt('densité lue', () => { const D = sim.density; let a = 0, mx = 0, cells = 0; for (let k = 0; k < D.length; k += 4) { a += D[k]; if (D[k] > mx) mx = D[k]; if (D[k] > 0) cells++; } return `somme ${Math.round(a)}, cases ${cells}, maximum ${Math.round(mx)}, compte affiché ${Math.round(game.species[0].count)}, plafond ${Math.round(game.species[0].cap)}`; });
  tryIt('piste lue', () => { gl.bindFramebuffer(gl.FRAMEBUFFER, sim.trail.a.f); gl.readBuffer(gl.COLOR_ATTACHMENT0); const w = Math.min(256, sim.TW), h = Math.min(256, sim.TH), T = new Float32Array(w * h * 4); const hx = Math.round(260 / SIM_W * sim.TW - w / 2), hy = Math.round(360 / SIM_H * sim.TH - h / 2); gl.readPixels(Math.max(0, hx), Math.max(0, hy), w, h, gl.RGBA, gl.FLOAT, T); gl.bindFramebuffer(gl.FRAMEBUFFER, null); let a = 0, mx = 0; for (let k = 0; k < T.length; k += 4) { a += T[k]; if (T[k] > mx) mx = T[k]; } return `autour du cœur : somme ${a.toFixed(1)}, maximum ${mx.toFixed(2)}, erreur 0x${gl.getError().toString(16)}`; });
  add('erreurs de page', window.__errs.length ? window.__errs.join(' | ') : 'aucune');
  mode = 'pause';
  const el = document.createElement('div'); el.id = 'diag';
  el.innerHTML = '<b>PLASMODE · diagnostic</b><pre></pre><button>Copier</button>'; el.querySelector('pre').textContent = L.join(String.fromCharCode(10));
  el.querySelector('button').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(L.join(String.fromCharCode(10))).then(() => { el.querySelector('button').textContent = 'Copié'; }).catch(() => {}); };
  document.body.appendChild(el);
  return L;
}
if (q.has('diag')) setTimeout(() => diagnostic().catch(e => { document.body.insertAdjacentHTML('beforeend', '<div id="diag"><pre>diagnostic impossible : ' + e.message + '</pre></div>'); }), 1500);

if (LOCAL) setInterval(() => { fetch('/__alive').catch(() => {}); }, 4000);
// en ligne : le jeu s'installe et se joue hors connexion
// le jeu installé se sert d'abord de son cache : une nouvelle version arrive en arrière-plan et ne prenait la main
// qu'au lancement suivant. Dès qu'elle est là, on recharge (tout de suite hors d'un lieu, sinon au retour au menu).
let swReload = false;
if (!LOCAL && 'serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (mode === 'play' || mode === 'pause' || mode === 'ending') swReload = true; else location.reload(); });
}
{ const v = document.createElement('div'); v.id = 'ver'; v.textContent = 'v' + VERSION; document.body.appendChild(v); }
applyOpts();
toTitle();
{ let g = null; try { g = sessionStorage.getItem('plasmode.goto'); sessionStorage.removeItem('plasmode.goto'); } catch (e) { /* stockage indisponible */ } if (g !== null && LEVELS[+g] && +g <= save.unlocked) openBrief(+g); }
try { audio.start(); } catch (e) { /* le son démarrera au premier clic */ }
requestAnimationFrame(frame);

// ---- outils de développement (console) ----
window.__bal = []; window.__balDone = true;
window.__runBal = async (levels, picks, cfg, maxT = 360, perLevel = null) => {
  const g = window.__g; window.__balDone = false;
  for (const i of levels) {
    // perLevel : génome attendu à ce stade ({} = aucun) ; sinon picks
    g.start(i, perLevel || picks || {}); if (cfg) g.bot(cfg);
    let t = 0; while (game.state === 'playing' && t < maxT) { await g.advance(10); t += 10; }
    window.__bal.push(i + ':' + game.state + '@' + Math.round(game.time) + ' ' + JSON.stringify(g.info().sp.map(s => [s.s, Math.round(s.n / 1000), s.nodes])));
  }
  window.__balDone = true;
};
window.__g = {
  game, sim, ren, gl, audio, ui, LEVELS, save: () => save,
  view(x, y, z) { devView = x === undefined ? null : [x, y, z]; },
  size(w, h) { forced = w ? [w, h] : null; fit(); },
  auto(a) { auto = a; },
  hostAuto(v) { hostAuto = v || null; },
  hostGo(x, y) { hostAuto = () => { const H = game.hosts; return H.ctrl && Math.hypot(x - H.ctrl.x, y - H.ctrl.y) > 12 ? H.steer(H.ctrl, H.fieldTo(x, y), x, y) : [0, 0]; }; },
  skipIntro() { introT = 9; },
  cam,
  start(i, picks) { window.__noBlurPause = true; if (picks) save.picks = picks; begin(typeof i === 'number' ? LEVELS[i] : i, typeof i === 'number' ? i : -1); },
  bot(cfg) { game.species[0].ai = cfg ? makeAI(cfg) : null; },
  act,
  async advance(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { update(); if (mode === 'ending') { endTimer -= 1 / 60; if (endTimer <= 0) finish(); } if (i % 4 === 3) { gl.flush(); await new Promise(r => setTimeout(r, 0)); } } time += sec; },
  async shot(name, qual = 0.9) { ren.fade = 1; render(); const b = await new Promise(r => canvas.toBlob(r, 'image/jpeg', qual)); await fetch('/__shot/' + name, { method: 'POST', body: b }); return name; },
  info() { return { fps: Math.round(fps), prof: PROF.key, resK: +resK.toFixed(2), fx: gov.fx, mode, t: +game.time.toFixed(1), state: game.state, sp: game.species.filter(s => s.active).map(s => ({ s: s.s, n: Math.round(s.count), cap: Math.round(s.cap), nodes: s.nodeCount, alive: s.alive })) }; },
};
