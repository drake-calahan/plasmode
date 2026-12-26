// essai T2b-7 (212) : les mêmes minutes (la partie est jouée sans volet) ; à chacune, son Appel et sa Morsure posés sur le cœur vu d'Azur, 90 s, sous chaque jeu de volets ; ce que fait l'épingle, et pourquoi il rate
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, tailleEtat } from '../../src/jeu/partie.js';
import { reglerVolets } from '../../src/logique/traiter.js';
import { VI_X, VI_Y } from '../../src/logique/trame-format.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';
const JOUEUR = 1, AZUR = 2, DUREE = 900, V8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), cases = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
function gestes(v, cx, cy) {
  const W = v.W, mien = [], libres = [], siennes = [], h = [cx, cy];
  for (let i = 0; i < v.N; i++) if (v.proprio[i] === JOUEUR) mien.push([i % W, (i / W) | 0]);
  const corps = c => Math.min(...mien.map(m => loin(m, c)));
  for (let y = cy - 8; y <= cy + 8; y++) for (let x = cx - 8; x <= cx + 8; x++) { const p = v.proprio[y * W + x]; if (p === 0) libres.push([x, y]); if (p === AZUR && cases([x, y], h) === 1) siennes.push([x, y]); }
  libres.sort((a, b) => loin(a, h) - loin(b, h) || corps(a) - corps(b)); siennes.sort((a, b) => corps(a) - corps(b));
  const A = libres[0] ?? null, M = siennes[0] ?? null, appel = c => ({ type: 'appeler', x: c[0], y: c[1], typeAppel: 'etendue' }), mordre = c => ({ type: 'mordre', cible: AZUR, x: c[0], y: c[1] });
  return { ecart: +corps(h).toFixed(1), G: { rien: [], cote: A && M && [appel(A), mordre(M)], sur: [appel(h), mordre(h)], appel: [appel(h)], mord: [mordre(h)] } };
}
function rejouer(lieu, T0, commandes, tic, volets) {
  reglerVolets(volets);
  const P = restaurerPartie(lieu, T0, { queue: commandes.map(c => ({ tic, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P), L = m.L;
  const r = { merci: null, compte: 0, fin: '', refus: 0, d0: null, dMin: 999, touche: 0, premier: null, presse: 0, coupes: 0, bouge: 0, hors: 0, usee: null, usees: 0, morsureUsee: null, vu: 0, pres: 0, pas: 0 };
  let coeur = -1; const F = m.travail.contactPression, R = m.travail.contactTenue, mien = i => m.proprio[i] === JOUEUR, nums = new Set(); let pose = null;
  while (m.tic < tic + DUREE && m.etat.lieu.issue.etat === 'enCours' && r.merci === null) {
    if (avancerPartie(P, 1) === 0) break; const t = m.tic - 1 - tic, moi = m.organismes[JOUEUR];
    if (t === 0) { for (const e of moi.etat.intentions) if (e.t0 === tic) nums.add(e.n); pose = nums.size; }
    for (const e of evenements(P)) { if (e.type === 'refus' && e.org === JOUEUR) r.refus++; if (e.type === 'coupe' && e.org === JOUEUR) r.coupes++; if (e.type === 'coeurHorsDeVue') r.hors++; if (e.type === 'epingleUsee' && nums.has(e.epingle)) { r.usee ??= t; } if (e.type === 'morsureUsee' && nums.has(e.epingle)) r.morsureUsee ??= t; }
    for (const l of m.etatJ2.mercis) if (l.org === AZUR && l.attaquant === JOUEUR) { if (l.compte > r.compte) r.compte = l.compte; if (l.fin >= 0) r.merci ??= t; }
    for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q);
    if ((m.tic - 1) % 10 !== 1) continue;
    r.pas++;
    const az = m.organismes[AZUR], H = az?.etat.coeurs.find(c => c.provisoire !== 1 && c.cellule >= 0); if (!H) continue;
    if (coeur >= 0 && coeur !== H.cellule) r.bouge++; coeur = H.cellule;
    const cx = coeur % L, cy = (coeur / L) | 0; let d = 999;
    for (let a = 0; a < moi.n; a++) { const i = moi.liste[a]; if (m.tDelie[i] < 0) d = Math.min(d, loin([i % L, (i / L) | 0], [cx, cy])); }
    r.d0 ??= +d.toFixed(1); if (d < r.dMin) r.dMin = +d.toFixed(1);
    if (moi.revele[coeur] === 1) for (const e of moi.etat.intentions) if (nums.has(e.n)) { r.vu++; if (cases([e.x, e.y], [cx, cy]) <= 1) r.pres++; }
    let touche = false, presse = false;
    for (const [x, y] of [[0, 0], ...V8]) { const j = coeur + x + y * L; if (m.proprio[j] !== AZUR) continue; if (V8.some(([a, b]) => mien(j + a + b * L))) { touche = true; if (F[j] > R[j] && R[j] > 0) presse = true; } }
    if (touche) { r.touche++; r.premier ??= t; } if (presse) r.presse++;
  }
  r.fin = m.etat.lieu.issue.etat; r.poses = pose; r.restent = m.organismes[JOUEUR].etat.intentions.filter(e => nums.has(e.n)).map(e => e.type);
  return r;
}
const lire = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; };
const [a, b = a] = lire('graines', '1').split('-').map(Number), lieu = lireLieu('contact'), jeux = lire('volets', '0:cote,s:sur').split(',').map(s => s.split(':'));
for (const plan of lire('plans', 'assaut').split(',')) for (let g = a; g <= b; g++) {
  const cas = []; let P0 = null; reglerVolets('');
  partieEcranJ2('contact', g, { decider: joueurDePlan(plan), suivre: P => { P0 = P; }, voir: v => {
    if (v.tic % 600 !== 599 || !(v.vivres[VI_X] >= 0)) return;
    const m = mondeDe(P0), G = gestes(v, v.vivres[VI_X], v.vivres[VI_Y]), T0 = new ArrayBuffer(tailleEtat(P0)); copierEtat(P0, T0);
    cas.push({ tic: v.tic, tm: m.tic, ...G, libres: m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length, T0 });
  } });
  for (const { T0, G, tm, ...x } of cas) console.log(JSON.stringify({ plan, g, ...x, r: Object.fromEntries(jeux.map(([v, k]) => [v + ':' + k, G[k] === null ? null : rejouer(lieu, T0, G[k], tm + 5, v)])) }));
}
