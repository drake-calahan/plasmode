// Décisions 223 et 224 du J3 (cahier, § 0.105 et § 0.106), lot T2b-10 : la Lame s'arrête où s'arrête ta portée. Le trait du joueur est coupé à sa dernière case éclairée de suite, depuis la
// première ; il n'est jamais refusé pour autant ; ce que l'écran éclaire est ce qui coupe, et le trait dessiné sous le doigt s'arrête au même endroit avant qu'on relâche.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b10.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { coupeDuTrait, refusCoupe, traitALaPortee } from '../src/interface/offre.js';
import { REFUS_ECRAN, texteCoupeRefusee, tousLesTextesDeGeste } from '../src/interface/textes/ressenti.js';
import { aideLame } from '../src/interface/textes/ordres.js';
import { tracerTraitLame } from '../src/interface/trace-lame.js';
import { creerPartie, avancerPartie, mondeDe, prendreTrame, rendreTrame, republierTrame, creerJumelle, copierDans, avancerJumelle, empreintePartie, evenements } from '../src/jeu/partie.js';
import { soumettre } from '../src/logique/monde.js';
import { naitre } from '../src/logique/corps.js';
import { couperEtranger } from '../src/logique/coupe.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { banc } from './aides/ordres-s2c1.mjs';
import { segment } from './aides/eveil-trame.mjs';

const SEUL = { budget: [0, 0, 0, 0, 0, 0, 0, 3] };   // (un lieu à `pousseChoisie` : la zone de la trame porte PL_TRAIT)
const AZUR = 2, R = F.RAISONS, net = t => (t ?? '').replaceAll('\u00a0', ' ');
/** Premier contact au tic 1 300, tout éclairé, et `bras` cellules du joueur posées en ligne vers son corps (le joueur touche le bras d'Azur) ; `pres` : à trois pas de son cœur. */
function scene({ lieu = lireLieu('contact'), tic = 1300, pres = false } = {}) {
  const P = creerPartie(lieu, { graine: 1 }), m = mondeDe(P); avancerPartie(P, tic, { auDela: true });
  const moi = m.organismes[1], az = m.organismes[AZUR], coeur = az.etat.coeurs[0].cellule, L = m.L, hx = coeur % L, hy = (coeur / L) | 0; let pose = -1, d0 = Infinity;
  // une case libre à trois pas d'une cellule d'Azur, loin de son cœur
  for (let i = 0; i < m.N; i++) {
    if (m.proprio[i] !== 0 || m.mur[i]) continue; const x = i % L, y = (i / L) | 0; if (!pres && Math.hypot(x - hx, y - hy) < 10) continue;
    let d = pres ? Math.hypot(x - hx, y - hy) : Infinity; if (!pres) for (let a = 0; a < az.n; a++) d = Math.min(d, Math.hypot(az.liste[a] % L - x, ((az.liste[a] / L) | 0) - y)); if (d >= 1.9 && d < d0) { d0 = d; pose = i; }
  }
  naitre(m, moi, pose, 1); moi.revele.fill(1); republierTrame(P);
  const lecteur = F.creerLecteur();
  return { P, m, L, pose, coeur, lire: f => { republierTrame(P); const t = prendreTrame(P), v = f(lecteur.lire(t.buffer)); rendreTrame(P, t.buffer); return v; } };
}
/** Ce que la règle fait de `c` au tic suivant, dans une jumelle : ses événements de coupe, de refus, d'entaille, ses cellules d'Azur parties, son empreinte. */
function jouer(s, c, org = 1) {
  const J = creerJumelle(s.P); copierDans(J, s.P); const m = J.monde, avant = Uint8Array.from(m.proprio), libres = () => m.organismes[1].etat.jetons.filter(j => j.etat === 0).length, l0 = libres();
  m.evenements.length = 0; soumettre(m, { ...c, org }); couperMaintenant(m, c, org);
  const e = m.evenements.slice(), parties = []; for (let i = 0; i < m.N; i++) if (avant[i] !== 0 && avant[i] !== org && m.proprio[i] !== avant[i]) parties.push(i);
  return { coupe: e.find(x => x.type === 'coupe') ?? null, entaille: e.some(x => x.type === 'entaille'), refus: e.filter(x => x.type === 'refus').map(x => x.code), parties, jetons: l0 - libres() };
}
const couperMaintenant = (m, c, org) => couperEtranger(m, { ...c, org });
const distance = (c, x, y) => { const u = c.x1 - c.x0, w = c.y1 - c.y0, t = Math.max(0, Math.min(1, ((x - c.x0) * u + (y - c.y0) * w) / (u * u + w * w || 1))); return Math.hypot(x - c.x0 - t * u, y - c.y0 - t * w); };
/** Des traits au hasard, d'une case éclairée ou non, de deux à quarante cases, déterministes. */
function traits(v, n) {
  let g = 12345; const de = k => { g = (Math.imul(g, 1103515245) + 12345) >>> 0; return Math.floor((g / 4294967296) * k); }, l = [], zone = []; for (let i = 0; i < v.N; i++) if ((v.porteeLame[i] & 3) !== 0) zone.push(i);
  while (l.length < n) {
    const i = zone[de(zone.length)], x = i % v.W, y = (i - x) / v.W, a = de(628) / 100, r = 2 + de(38), k = de(3) === 0 ? de(12) : 0;
    const c = { type: 'couper', cible: AZUR, x0: Math.round(x - k * Math.cos(a)), y0: Math.round(y - k * Math.sin(a)), x1: Math.round(x + r * Math.cos(a)), y1: Math.round(y + r * Math.sin(a)) };
    if ([c.x0, c.x1].every(q => q >= 0 && q < v.W) && [c.y0, c.y1].every(q => q >= 0 && q < v.H)) l.push(c);
  }
  return l;
}
/** Le premier morceau éclairé, relu ici sans la règle ni l'écran. */
function morceau(v, c) {
  const n = Math.max(1, Math.ceil(2 * Math.max(Math.abs(c.x1 - c.x0), Math.abs(c.y1 - c.y0)))), l = []; for (let s = 0; s <= n; s++) l.push([Math.round(c.x0 + (c.x1 - c.x0) * s / n), Math.round(c.y0 + (c.y1 - c.y0) * s / n)]);
  const lu = l.map(([x, y]) => (v.porteeLame[y * v.W + x] & 3) !== 0), d = lu.indexOf(true); if (d < 0) return null; let f = d; while (lu[f + 1]) f++; return [...l[d], ...l[f]];
}

test('224 (a) : la règle et l\'écran raccourcissent le trait au même endroit, le premier morceau éclairé ; il n\'est jamais refusé, et rien ne meurt au-delà', () => {
  const s = scene(), l = s.lire(v => traits(v, 160).map(c => ({ c, court: traitALaPortee(v, c), attendu: morceau(v, c) }))); let coupes = 0, raccourcis = 0;
  for (const { c, court, attendu } of l) {
    assert.deepEqual([court.x0, court.y0, court.x1, court.y1], attendu, JSON.stringify(c)); assert.equal(court.cible, AZUR);
    const r = jouer(s, c); assert.ok(!r.refus.includes(R.horsTerritoire), JSON.stringify([c, r.refus]));
    if (r.entaille) continue; assert.deepEqual([r.coupe.x0, r.coupe.y0, r.coupe.x1, r.coupe.y1], attendu, JSON.stringify(c)); coupes++;
    if (Math.hypot(attendu[2] - attendu[0], attendu[3] - attendu[1]) < Math.hypot(c.x1 - c.x0, c.y1 - c.y0) - 1) raccourcis++;
    for (const i of r.parties) assert.ok(distance(court, i % s.L, (i / s.L) | 0) <= 1.5, JSON.stringify([c, court, i % s.L, (i / s.L) | 0]));
  }
  assert.ok(coupes >= 100 && raccourcis >= 60, `${coupes} coupes, ${raccourcis} raccourcies`);
});
test('224 (a) : un trait trop long et le même, arrêté à la main au bord de la lumière, font la même coupe au même prix ; hors de toute portée, il se refuse comme avant', () => {
  const s = scene(), l = s.lire(v => traits(v, 90).map(c => [c, traitALaPortee(v, c)]).filter(([, k]) => morceau(v, k).join() === [k.x0, k.y0, k.x1, k.y1].join())); let n = 0;   // (retracé d'une case à l'autre, un trait penché passe parfois par une case de plus)
  assert.ok(l.length >= 60, `${l.length} traits`);
  for (const [c, court] of l) { const a = jouer(s, c), b = jouer(s, { type: 'couper', cible: AZUR, x0: court.x0, y0: court.y0, x1: court.x1, y1: court.y1 }); assert.deepEqual(a, b); assert.equal(a.jetons, 1); n += a.parties.length > 0 ? 1 : 0; }
  assert.ok(n >= 5, `${n} coupes qui prennent`);
  const loin = s.lire(v => { for (let i = 0; i < v.N; i++) { const x = i % v.W, y = (i - x) / v.W, c = { type: 'couper', cible: AZUR, x0: x, y0: y, x1: x + 1, y1: y }; if (v.proprio[i] === AZUR && morceau(v, c) === null) return [c, traitALaPortee(v, c), refusCoupe(v, c)]; } return null; });
  assert.deepEqual(loin.slice(1), [null, R.horsTerritoire]); assert.ok(jouer(s, loin[0]).refus.includes(R.horsTerritoire));
});
test('224 (d) : la coupe d\'une rivale garde toute sa longueur ; dans un lieu sans `pousseChoisie`, celle du joueur aussi, et l\'écran le lit', () => {
  const s = scene(), c = s.lire(v => { for (const q of traits(v, 400)) { const k = traitALaPortee(v, q); if (Math.hypot(q.x1 - q.x0, q.y1 - q.y0) > 12 && Math.hypot(k.x1 - k.x0, k.y1 - k.y0) < 6) return q; } return null; }); assert.notEqual(c, null);
  const { P, m } = s, J = creerJumelle(P); copierDans(J, P); const w = J.monde, az = w.organismes[AZUR]; naitre(w, az, w.proprio.findIndex((p, i) => p === 0 && !w.mur[i] && Math.hypot(i % w.L - c.x0, ((i / w.L) | 0) - c.y0) < 2), 1);
  w.evenements.length = 0; couperMaintenant(w, { ...c, cible: 1 }, AZUR); const e = w.evenements.find(x => x.type === 'coupe'); assert.ok(e, JSON.stringify(w.evenements)); assert.deepEqual([e.x0, e.y0, e.x1, e.y1], [c.x0, c.y0, c.x1, c.y1]);
  const lieu = structuredClone(lireLieu('contact')); delete lieu.pousseChoisie; const u = scene({ lieu }), long = u.lire(v => { for (const q of traits(v, 400)) if (Math.hypot(q.x1 - q.x0, q.y1 - q.y0) > 12 && morceau(v, q) !== null && refusCoupe(v, q) === 0) return [q, traitALaPortee(v, q)]; return null; });
  assert.deepEqual(long[1], long[0]); const r = jouer(u, long[0]); if (!r.entaille) assert.deepEqual([r.coupe.x0, r.coupe.y0, r.coupe.x1, r.coupe.y1], [long[0].x0, long[0].y0, long[0].x1, long[0].y1]); assert.equal(m.etatJ2.lieu.pousseChoisie, 1);
});
// (refondu, I7 : un trait que son cœur arrête avant toute cellule se refuse aussi. Forme d'avant : « ou la règle dit « cœur » », qui laissait partir une coupe pour rien)
test('224 (a) : un trait dont la part éclairée ne touche rien d\'elle ne part pas : l\'écran le dit, l\'Appel reste, la Lame aussi ; et c\'est vrai, la règle n\'y prend rien', () => {
  const s = scene(), touche = (v, c) => v.proprio.some((p, i) => p === AZUR && distance(c, i % v.W, (i / v.W) | 0) <= 1.5), l = s.lire(v => traits(v, 400).filter(c => touche(v, c)).map(c => [c, refusCoupe(v, c)])); let courtes = 0, bonnes = 0;
  for (const [c, r] of l) { const k = jouer(s, c); if (r === REFUS_ECRAN.courte) { courtes++; assert.deepEqual([k.parties.length, k.entaille], [0, false], JSON.stringify(c)); } else { assert.equal(r, 0, JSON.stringify(c)); assert.ok(k.parties.length > 0 || k.entaille, JSON.stringify([c, k])); bonnes++; } }
  assert.ok(courtes >= 8 && bonnes >= 20, `${courtes} et ${bonnes}`);
  assert.equal(net(texteCoupeRefusee(REFUS_ECRAN.courte, true)), 'Ta Lame s\'arrête au bord de la lumière, avant elle : approche ton corps. La Lame reste armée.');
  // à l'écran : ses cellules commencent à dix cases de la lumière, le trait part d'elle
  const b = banc(); b.trame({ etrangers: Array.from({ length: 13 }, (_, k) => [72 + k, 62, AZUR]), s1: SEUL }); b.ordre('lame'); b.glisser([68, 53], [76, 66]);
  assert.equal(b.etat().refus?.raison, REFUS_ECRAN.courte); assert.equal(b.etat().lame, true); assert.deepEqual([b.lances.length, b.soumis.length], [0, 0]);
});
// (vu par l'essai I7, graine 3 du lieu livré, tics 3 960, 4 200 et 4 260) la lumière ne commence qu'à côté de son cœur : il arrête la Lame dès son départ. L'écran disait oui, la règle ne coupait rien et
// gardait un Appel dix-huit secondes, et « Coupe arrêtée au cœur » ne se lisait qu'après
test('224 (a), I7 : un trait que son cœur arrête avant la première cellule ne part pas : l\'écran le dit, et c\'est vrai ; s\'il en prend une avant lui, il part', () => {
  const s = scene({ pres: true }), h = [s.coeur % s.L, (s.coeur / s.L) | 0], l = s.lire(v => traits(v, 500).filter(c => coupeDuTrait(v, c)?.cible === AZUR).map(c => ({ c, r: refusCoupe(v, c), court: traitALaPortee(v, c) }))); let arretees = 0, avant = 0, libres = 0;
  for (const { c, r, court } of l) {
    if (r === REFUS_ECRAN.courte || r === R.horsTerritoire) continue; const k = jouer(s, c), rien = k.parties.length === 0 && !k.entaille;
    assert.equal(r, rien ? R.coeur : 0, JSON.stringify([c, court, h, k])); if (rien) { arretees++; assert.ok(distance(court, ...h) <= 1.5); assert.equal(k.jetons, 1, 'il coûtait un Appel'); } else if (distance(court, ...h) <= 1.5) avant++; else libres++;
  }
  assert.ok(arretees >= 10 && avant >= 5 && libres >= 10, `${arretees}, ${avant}, ${libres}`);
});
test('224 (a), I7 : à l\'écran, ce trait est en tirets sous le doigt, rien ne part, la Lame reste armée et la ligne dit de tracer plus loin de lui ; son second cœur aussi, dès qu\'il est né', () => {
  const colonne = [[69, 51], ...segment(68, 50, 68, 60)].map(([x, y]) => [x, y, AZUR]), DE = [68, 40], A = [68, 64], premiere = b => { let y = 50; while ((b.vue.porteeLame[y * b.vue.W + 68] & 3) === 0) y++; return y; };
  const essai = s1 => { const b = banc(); b.trame({ etrangers: colonne, s1: { ...SEUL, ...s1 } }); b.ordre('lame'); return b; }, y = premiere(essai({}));
  const Z = b => { for (let q = 40; q < 52; q++) b.vue.porteeLame[q * b.vue.W + 68] = 0; return b; };   // la lumière commence à la case 52, dans son bras
  const joue = (s1, sens = [DE, A]) => { const b = Z(essai(s1)); b.glisser(...sens); return b; }; assert.ok(y <= 52);
  assert.equal(joue({}).lances.length, 1, 'le témoin : sans cœur là, il part');
  for (const s1 of [{ vivres: [68, 52, 200, 3, 0, 0] }, { vivres: [69, 51, 200, 3, 0, 0] }, { vivres: [68, 60, 200, 3, 0, 0], seconds: [[AZUR, F.ETATS_SECOND.ne, 68, 52, 0, 0, 0, 0]] }]) {
    const b = joue(s1); assert.deepEqual([b.lances.length, b.soumis.length, b.etat().refus?.raison, b.etat().lame], [0, 0, R.coeur, true], JSON.stringify(s1));
    assert.equal(net(b.ligne()), 'Coupe arrêtée au cœur : trace-la plus loin de lui. La Lame reste armée.');
    const d = b.ecran(DE), f = b.ecran(A); b.p('bas', d); b.attendre(20); b.p('bouge', { x: d.x, y: (d.y + f.y) / 2 }); b.p('bouge', f); assert.equal(b.etat().ruban.valide, false);
    if (s1.seconds === undefined) assert.equal(joue(s1, [A, DE]).lances.length, 1, 'de l\'autre bout, il prend des cellules avant son cœur');
  }
  assert.ok(tousLesTextesDeGeste().includes(texteCoupeRefusee(R.coeur, true)), 'sa phrase est relue avec les autres (lexique, mots du code)');
  assert.equal(joue({ vivres: [68, 60, 200, 3, 0, 0], seconds: [[AZUR, F.ETATS_SECOND.attend, 68, 52, 900, 5, 1, 0]] }).lances.length, 1, 'un cœur qui n\'est pas né n\'arrête rien');
});
test('224 (a) : le bouton [Trancher] et une parade visent une cellule : un trait dont la part éclairée ne la prend pas ne la tranche pas', () => {
  const s = scene(); s.lire(v => { let n = 0; for (const c of traits(v, 200)) { if (refusCoupe(v, c) !== 0) continue; const k = traitALaPortee(v, c); for (let i = 0; i < v.N; i++) { if (v.proprio[i] !== AZUR) continue; const x = i % v.W, y = (i - x) / v.W, prise = distance(k, x, y) <= 1.5; assert.equal(refusCoupe(v, c, x, y), prise ? 0 : REFUS_ECRAN.courte); n++; } } assert.ok(n > 100); });
});

// ------------------------------------------------------------------------------------------------ le trait dessiné

/** Une toile qui note chaque trait : ses points, ses tirets, sa couleur. */
function toile() { const l = []; let p = [], tirets = []; return { l, setLineDash: d => { tirets = d; }, beginPath: () => { p = []; }, moveTo: (x, y) => p.push([x, y]), lineTo: (x, y) => p.push([x, y]), stroke() { l.push({ p, tirets: tirets.length > 0, couleur: this.strokeStyle, epais: this.lineWidth }); } }; }
test('224 (a) : sous le doigt et au clavier, le trait est plein jusqu\'au bord de la lumière, une barre l\'y ferme, la suite est en tirets pâles : l\'endroit même où la Lame s\'arrêtera', () => {
  const b = banc(); b.trame({ etrangers: Array.from({ length: 30 }, (_, k) => [68, 54 + k, AZUR]), s1: SEUL }); b.ordre('lame');
  const d = b.ecran([68, 50]), f = b.ecran([68, 80]); b.p('bas', d); b.attendre(20); b.p('bouge', { x: (d.x + f.x) / 2, y: (d.y + f.y) / 2 }); b.p('bouge', f); const r = b.etat().ruban;
  assert.equal(r.valide, true); assert.ok(r.a > 0 && r.a < 0.5 && r.de === 0, JSON.stringify(r)); const c = traitALaPortee(b.vue, { type: 'couper', cible: AZUR, x0: 68, y0: 50, x1: 68, y1: 80 }); assert.ok(Math.abs(68 + 0 - c.x1) < 1 && Math.abs(50 + 30 * r.a - c.y1) <= 0.5, JSON.stringify([r, c]));
  const t = toile(); tracerTraitLame(t, { x0: 0, y0: 0, x1: 0, y1: 100, de: 0, a: 0.4, valide: true }, 1);
  const pleins = t.l.filter(q => !q.tirets), tirets = t.l.filter(q => q.tirets); assert.ok(pleins.some(q => q.p[0][1] === 0 && q.p.at(-1)[1] === 40), JSON.stringify(t.l)); assert.ok(pleins.every(q => q.p.every(([, y]) => y <= 41))); assert.ok(tirets.every(q => q.p[0][1] >= 40 && q.p.at(-1)[1] === 100) && tirets.length > 0);
  assert.ok(pleins.some(q => q.p.length === 2 && q.p[0][1] === 40 && q.p[1][1] === 40 && q.p[0][0] === -q.p[1][0]), 'la barre, en travers'); const u = toile(); tracerTraitLame(u, { x0: 0, y0: 0, x1: 0, y1: 100, de: 0, a: 1, valide: true }, 1); assert.ok(u.l.every(q => !q.tirets && q.p[0][1] !== q.p.at(-1)[1]), 'entier : ni barre ni tirets');
  // ta portée grandit sous un doigt qui ne bouge pas : à la trame suivante, le trait s'arrête plus loin
  b.trame({ etrangers: Array.from({ length: 30 }, (_, k) => [68, 54 + k, AZUR]), corps: [...Array.from({ length: 15 }, (_, k) => [66, 52 + k])], s1: SEUL }); const plus = b.etat().ruban; assert.ok(plus.a > r.a, JSON.stringify([r, plus]));
  b.p('haut', f); assert.equal(b.lances.length, 1); assert.deepEqual([b.lances[0].y0, b.lances[0].y1], [50, 80], 'la commande garde le trait du doigt : la règle l\'arrête');
});
test('224 (a) : à la croix du clavier, le second bout s\'essaie avant Entrée : le trait s\'arrête au bord de la lumière, comme sous le doigt', () => {
  const b = banc(); b.trame({ etrangers: Array.from({ length: 30 }, (_, k) => [68, 54 + k, AZUR]), s1: SEUL }); b.touche('KeyC'); const va = (x, y) => { for (let k = 0; k < 200; k++) { const c = b.etat().croix, dx = x - c.x, dy = y - c.y; if (dx === 0 && dy === 0) return; b.touche(dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp'); } };
  b.touche('KeyL'); va(68, 50); b.touche('Enter'); assert.equal(b.etat().boutTrait?.y, 50); va(68, 80);
  const t = b.etat().boutTrait, c = traitALaPortee(b.vue, { type: 'couper', cible: AZUR, x0: 68, y0: 50, x1: 68, y1: 80 }); assert.deepEqual([t.x, t.y, t.valide, t.de, t.a], [68, 50, true, c.de, c.a]); assert.ok(t.a < 0.5);
  b.touche('Enter'); assert.equal(b.lances.length, 1); assert.deepEqual([b.lances[0].y0, b.lances[0].y1], [50, 80]);
});
// (refondu, décision 244. Forme d'avant : « Trace dans la lumière : la Lame s'arrête à son bord · gratuit chez toi, 1 Appel chez une rivale » ; l'arrêt se dit quand il arrive, essai plus haut)
test('224 (a), 244 : la ligne de la Lame dit le geste et ses deux prix, et ne dit pas que tout le trait coupe', () => {
  assert.equal(net(aideLame(AZUR)), 'Trace un trait en travers d\'un bras. Le tien : gratuit. Azur : 1 Appel.'); assert.equal(net(aideLame()), 'Trace un trait en travers d\'un bras. Le tien : gratuit. Une rivale : 1 Appel.');
});
