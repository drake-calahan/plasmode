// Décision 245 (d) du J3 (cahier, § 0.127), lot T2b-15 : « L'épingle 2 passe d'abord » portait le numéro d'avant une renumérotation, et la phrase est restée treize secondes après que le bras était reparti (une Route et un Appel, l'Appel
// arrivé : la Route, restée seule, avait repris ses numéros de jalons). Partout où l'écran nomme l'épingle qui passe d'abord, le numéro est celui que l'épingle montre au même instant, et le mot part avec sa cause : à la carte, à la souris,
// dans la feuille, dans la ligne du bas et dans la bulle de la première fois. Mutations : tools/sondes/mutations-t2b15.mjs, N1 à N14.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { avecAnnonces } from '../src/interface/carnet.js';
import { creerPremieres, SIGNES_DITS } from '../src/interface/premieres.js';
import { feuilleDe } from '../src/interface/hud.js';
import { ligneUsure } from '../src/interface/textes/ressenti.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe } from './aides/signes-206.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const POULS = 60, T = F.TYPES_EPINGLE, net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const MIEN = { numero: 3, x: 80, y: 52, t0: 100, type: T.etendue }, AUTRE = { ...MIEN, numero: 5, x: 52, y: 80 }, UNE = { ...MIEN, numero: 1, x: 30, y: 30 }, NOTIONS = ['appel', 'poussee', 'priorite', 'tenir', 'coupe', 'morsure'];
const bras = n => [...goutte(52, 52), ...segment(55, 52, 60 + n, 52)], barre = [...segment(61, 48, 61, 56)].map(([a, b]) => [a, b, 2]);
const ordre = ({ o = T.prendre ?? 2, dabord = 0, servie = 3, tenues = 0, sans = 0 } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = o; l[F.OR_DABORD] = dabord; l[F.OR_SERVIE] = servie; l[F.OR_TENUES] = tenues; l[F.OR_SANS_PROGRES] = sans; l[F.OR_JALON] = 0; l[F.OR_NB_JALONS] = 0; l[F.OR_SEUIL] = 1; l[F.OR_RESTE] = 300 - sans; return l; };
function lire({ corps = bras(0), etrangers = [], ordres, epingles, tic }) { const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles, jetons: { libres: 1 }, tic, s1: { ordres, porteeLame: 0 }, j2: codeAzur(corps.length, etrangers.length) })); v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; }); return v; }
// l'autre prend le sucre et avance ; le bras 3, lui, n'en reçoit pas
const elle = t => ordre({ servie: 40, tenues: Math.floor((t - 300) / 5) }), DEUX = t => ({ epingles: [MIEN, AUTRE], ordres: [ordre({ servie: 0 }), elle(t)] }), TROIS = t => ({ epingles: [UNE, MIEN, AUTRE], ordres: [ordre({ servie: 9, tenues: t }), ordre({ servie: 0 }), elle(t)] }), SEULE = () => ({ epingles: [MIEN], ordres: [ordre()] });
/** Une partie sans navigateur : une trame par tic depuis 300, la ligne du bas avec, et l'écran quand on le demande. `pas(t)` : ce que porte la trame du tic t. */
function partie(pas) {
  const r = creerRessenti(), carnet = avecAnnonces({ avancer() {}, trame() {}, ligne: () => null }); let tic = 299, v = null;
  const jusque = fin => { while (tic < fin) { tic++; v = lire({ tic, ...pas(tic) }); r.trame(v); carnet.trame(v, tic / 10); for (const a of r.annonces()) if (a.cle === 'arret') carnet.annoncer(a, tic / 10); } return P; };
  const P = { jusque, ligne: () => net(carnet.avancer(tic / 10)?.texte), forte: () => net(r.modele.services.find(s => s.numero === 3)?.mot), fond: () => r.modele.causes.find(c => c.numero === 3) ?? null, page: (o = {}) => pageDe(v, { ressenti: r, ...o }),
    dits(o = {}) { const q = P.page(o), m = q.signes.pose.find(s => s.genre === 'bras' && s.numero === 3) ?? null; return { carte: net(m?.texte), signe: m === null ? '' : net(q.signes.phraseSous(m.x, m.y)), souris: net(q.au(80, 52)), feuille: net(feuilleDe(v, { genre: 'epingle', numero: 3 }, { notions: NOTIONS, actes: [], arrets: r.modele.arrets, causes: r.modele.causes }).pourquoi.join(' ')), forte: P.forte(), ligne: P.ligne(), tetes: q.s.epingles.map(e => e.chiffre), q }; } };
  return P;
}
const NOMMEE = /(?:Appel|épingle) (\d) (?:passe )?d'abord/, numerosDits = d => [d.carte, d.signe, d.souris, d.feuille, d.forte, d.ligne].map(t => NOMMEE.exec(t)?.[1] ?? null), D_ABORD = /(?:passe|\d|autre Appel|autre épingle) d'abord/;

test('245 (d) : le numéro est celui que l\'épingle montre au même instant : une épingle d\'avant levée, tout suit au même tic, à la carte, à la souris, dans la feuille et dans la phrase forte ; la ligne du bas ne garde pas l\'ancien', () => {
  const p = partie(t => (t < 480 ? TROIS(t) : DEUX(t))); p.jusque(479); const avant = p.dits(); assert.equal(avant.carte, 'L\'Appel 3 d\'abord'); assert.deepEqual(numerosDits(avant).slice(0, 5), ['3', '3', '3', '3', '3']); assert.deepEqual(avant.tetes, ['1', '2', '3']);
  p.jusque(480); const apres = p.dits(); assert.deepEqual(apres.tetes, ['1', '2']); assert.equal(apres.carte, 'L\'Appel 2 d\'abord'); assert.deepEqual(numerosDits(apres).slice(0, 5), ['2', '2', '2', '2', '2']);
  // la ligne du bas, dite pendant ce temps : elle nomme l'épingle par son numéro, et s'en va avec lui
  const q = partie(t => (t < 420 ? TROIS(t) : DEUX(t))); let dite = null; for (let t = 300; t < 420; t++) { q.jusque(t); if (/passe d'abord/.test(q.ligne())) dite ??= t; } assert.ok(dite !== null, 'la ligne se dit avant');
  assert.equal(NOMMEE.exec(q.ligne())[1], '3'); q.jusque(420); assert.notEqual(NOMMEE.exec(q.ligne())?.[1], '3', q.ligne());
});

test('245 (d) : un arrêt qui hésite entre deux causes ne garde pas l\'ancien numéro : ce que la souris dit d\'un bras se relit à chaque tic', () => {
  // Azur ferme sa voie au tic même où une épingle d'avant se lève : la cause d'avant reste dite un moment, son numéro non
  const p = partie(t => ({ ...(t < 470 ? TROIS(t) : DEUX(t)), ...(t < 470 ? {} : { etrangers: barre }) })); p.jusque(469); assert.deepEqual([p.fond().cause, p.fond().rang], ['dabord', 3]);
  let hesite = 0; for (let t = 470; t < 540; t++) { p.jusque(t); if (p.fond()?.cause !== 'dabord') break; hesite++; assert.equal(p.fond().rang, 2, `${t}`); } assert.ok(hesite > 0, 'elle hésite');
  // celle qui passait d'abord partie au même moment : plus rien ne la nomme
  const q = partie(t => ({ ...(t < 470 ? DEUX(t) : SEULE(t)), ...(t < 470 ? {} : { etrangers: barre }) })); q.jusque(469); assert.equal(q.fond().cause, 'dabord'); q.jusque(470); assert.equal(q.fond().cause, 'rivale');
});

test('245 (d) : une épingle qui ne montre pas de numéro n\'en reçoit pas : pendant qu\'une Route se pose, ses jalons ont les seuls chiffres de la carte, et le mot dit « Un autre Appel d\'abord »', () => {
  const p = partie(DEUX).jusque(400), pose = { etat: { arme: 'route' } }, d = p.dits(pose); assert.ok(d.tetes.every(c => c === ''), 'les têtes se taisent');
  assert.equal(d.carte, 'Un autre Appel d\'abord'); conforme(d.carte); assert.match(d.signe, /[Uu]ne autre épingle passe d'abord/); conforme(d.signe); assert.doesNotMatch(d.signe, /\d/); assert.match(d.souris, /[Uu]ne autre épingle passe d'abord/); assert.doesNotMatch(d.souris, /pingle \d/);
  // une Route ou un Relier
  const R = partie(t => ({ ...DEUX(t), ordres: [ordre({ servie: 0 }), elle(t).with(F.OR_ORDRE, T.relier)] })).jusque(400); assert.equal(R.dits().carte, 'L\'épingle 2 d\'abord'); assert.equal(R.dits(pose).carte, 'Une autre épingle d\'abord'); conforme('Une autre épingle d\'abord');
  // la Route posée, les têtes reprennent leur numéro et le mot le sien, à la même image
  assert.equal(p.dits().carte, 'L\'Appel 2 d\'abord');
});

test('245 (d) : au passé, l\'Appel éteint, elle ne porte plus de numéro : les épingles ont pu changer de rang depuis', () => {
  const t = net(ligneUsure(5, 0, { cause: 'dabord', rang: 2 })); assert.equal(t, 'Ton Appel vers la droite s\'est éteint : une autre épingle passait d\'abord.'); conforme(t);
});

test('245 (d) : le mot part avec sa cause : l\'épingle nommée arrivée ou levée, plus rien ne la nomme au tic même, ni la carte, ni la souris, ni la feuille, ni la ligne du bas', () => {
  // la partie du joueur neuf : la Route n'avance plus, l'Appel 2 arrive au flocon, la Route reste seule
  for (const o of [T.route, 2]) {
    const mien = { ...MIEN, type: o === T.route ? T.route : MIEN.type }, deux = t => ({ epingles: [mien, AUTRE], ordres: [ordre({ o, servie: 0 }), elle(t)] }), seule = () => ({ epingles: [mien], ordres: [ordre({ o })] });
    let dite = 0; { const essai = partie(deux); for (let t = 300; t < 700 && dite === 0; t++) { essai.jusque(t); if (/passe d'abord/.test(essai.ligne())) dite = t; } assert.ok(dite > 0, 'la ligne du bas se dit'); }
    const fin = dite + 10, p = partie(t => (t < fin ? deux(t) : seule())); p.jusque(fin - 1); const avant = p.dits(); for (const k of ['carte', 'souris', 'feuille', 'forte', 'ligne']) assert.match(avant[k], D_ABORD, `${k} : ${avant[k]}`);
    p.jusque(fin); const apres = p.dits(); for (const k of ['carte', 'signe', 'souris', 'feuille', 'forte', 'ligne']) assert.doesNotMatch(apres[k], D_ABORD, `${k} : ${apres[k]}`);
  }
});

test('245 (d) : le mot part avec sa cause : le bras reparti, ou l\'autre épingle qui ne prend plus le sucre, un pouls après au plus, partout', () => {
  let dite = 0; { const essai = partie(DEUX); for (let t = 300; t < 700 && dite === 0; t++) { essai.jusque(t); if (/passe d'abord/.test(essai.ligne())) dite = t; } }
  const fin = dite + 10;
  // il repart : trois cellules par seconde et demie
  const p = partie(t => ({ ...DEUX(t), corps: bras(t < fin ? 0 : 1 + Math.floor((t - fin) / 5)) })); p.jusque(fin - 1); assert.match(p.ligne(), D_ABORD); p.jusque(fin + 20); const a = p.dits(); for (const k of ['carte', 'forte', 'ligne']) assert.doesNotMatch(a[k], D_ABORD, `${k} : ${a[k]}`);
  // une troisième prend le sucre à la place de la deuxième : le numéro de la phrase forte est le sien au tic même
  const TIERS = { ...MIEN, numero: 7, x: 52, y: 24 }, r = partie(t => ({ epingles: [MIEN, AUTRE, TIERS], ordres: [ordre({ servie: 0 }), t < fin ? elle(t) : ordre({ servie: 1 }), t < fin ? ordre({ servie: 1 }) : elle(t)] })); r.jusque(fin - 1); assert.match(r.forte(), /épingle 2 passe/); r.jusque(fin); assert.match(r.forte(), /épingle 3 passe/);
  r.jusque(fin + 25); assert.equal(r.dits().carte, 'L\'Appel 2 d\'abord', 'il ne change pas de nom sous les yeux'); r.jusque(fin + 40); assert.equal(r.dits().carte, 'L\'Appel 3 d\'abord');
  // elles se relaient d'un tic à l'autre, ou une pointe la sert deux tics sur trois pendant que la logique dit qu'elle attend son tour : le même nom, avec son numéro. (Décision 278 b : la marque vaut une seconde entière ; forme d'avant : elle s'en allait et revenait un tic sur trois)
  const s = partie(t => ({ epingles: [MIEN, AUTRE, TIERS], ordres: [ordre({ servie: 0 }), t % 2 === 0 ? elle(t) : ordre({ servie: 1 }), t % 2 === 0 ? ordre({ servie: 1 }) : elle(t)] })), noms = new Set(); for (let t = 360; t < 420; t++) { s.jusque(t); noms.add(s.fond().motif.rang); } assert.equal(noms.size, 1);
  const u = partie(t => ({ epingles: [MIEN, AUTRE], ordres: [ordre({ dabord: -5, servie: t % 3 === 0 ? 0 : 3 }), ordre({ servie: 20, tenues: Math.floor((t - 300) / 5) })] })); u.jusque(359); for (let t = 360; t < 420; t++) { u.jusque(t); assert.deepEqual([u.fond().mot, u.fond().motif.rang], ['dabord', 2], `${t}`); }
  // les deux au même sucre : aucune ne passe d'abord
  const q = partie(t => (t < fin ? DEUX(t) : { epingles: [MIEN, AUTRE], ordres: [ordre(), ordre()] })); q.jusque(fin - 1); assert.match(q.forte(), D_ABORD); q.jusque(fin + POULS); const b = q.dits(); for (const k of ['carte', 'signe', 'souris', 'feuille', 'forte', 'ligne']) assert.doesNotMatch(b[k], D_ABORD, `${k} : ${b[k]}`);
});

test('245 (d) : la ligne du bas qui attendait son tour ne se dit pas après coup : son bras reparti, elle ne vient plus ; et toujours arrêté, elle reste ses six secondes', () => {
  const r = creerRessenti(), A = [], joue = (de, a, pas) => { for (let t = de; t <= a; t++) { r.trame(lire({ tic: t, ...pas(t) })); A.push(...r.annonces().filter(q => q.cle === 'arret')); } }; let t = 300; while (A.length === 0 && t < 700) joue(t, t++, DEUX); assert.equal(A.length, 1); const [a] = A;
  joue(t, t + 50, DEUX); assert.equal(a.tient(), true, 'toujours arrêté'); joue(t + 51, t + 71, u => ({ ...DEUX(u), corps: bras(1 + Math.floor((u - t - 51) / 5)) })); assert.equal(a.tient(), false);
  // un mur, Azur, une plaie : de même, la ligne s'en va quand ce qui arrête n'est plus ce qu'elle dit
  const b = creerRessenti(), B = []; let s = 300; const ferme = u => ({ ...SEULE(), etrangers: barre }); while (B.length === 0 && s < 700) { b.trame(lire({ tic: s, ...ferme(s) })); B.push(...b.annonces().filter(q => q.cle === 'arret')); s++; } assert.match(net(B[0].texte), /Azur lui barre le passage/); assert.equal(B[0].tient(), true);
  // le sucre lui manquait, puis une autre épingle le prend : aucune rivale en cause, avant ni après, et une autre cause
  const c = creerRessenti(), C = [], seul = { ...SEULE(), ordres: [ordre({ servie: 0 })] }; let u = 300; while (C.length === 0 && u < 700) { c.trame(lire({ tic: u, ...seul })); C.push(...c.annonces().filter(q => q.cle === 'arret')); u++; }
  assert.match(net(C[0].texte), /il attend du sucre/); assert.equal(C[0].tient(), true); for (const f = u + 100; u < f; u++) c.trame(lire({ tic: u, ...DEUX(u) })); assert.equal(net(c.modele.services.find(k => k.numero === 3).mot), 'l\'épingle 2 passe d\'abord'); assert.equal(C[0].tient(), false);
  for (const f = s + 30; s < f; s++) b.trame(lire({ tic: s, ...SEULE(), corps: bras(1 + Math.floor((s - f + 30) / 5)) })); assert.equal(B[0].tient(), false);
});

test('245 (d) : la bulle d\'une première fois reprend la phrase de son signe à la même image : la trame a changé, la bulle n\'attend pas la suivante', () => {
  const rang = SIGNES_DITS.indexOf('passe'), P = creerPremieres({ vus: (1 << SIGNES_DITS.length) - 1 & ~(1 << rang) }), la = (texte, dit) => ({ premiers: SIGNES_DITS.map(c => (c === 'passe' ? { genre: 'bras', nom: 'mot', texte, wx: 60, wy: 40 } : null)), phraseDuSigne: () => dit });
  for (let t = 0; t <= 20; t++) P.trame(t, t / 10, la('L\'Appel 3 d\'abord', 'L\'épingle 3 passe d\'abord.')); assert.equal(P.bulle().texte, 'L\'épingle 3 passe d\'abord.');
  // le modèle a une trame d'avance sur l'image : la phrase se tait ; à l'image, en pause ou non, elle vient
  P.trame(21, 2.1, la('L\'Appel 3 d\'abord', null)); const v = P.version(); P.avancer(2.15, true, la('L\'Appel 2 d\'abord', 'L\'épingle 2 passe d\'abord.')); assert.deepEqual([P.bulle().titre, P.bulle().texte], ['L\'Appel 2 d\'abord', 'L\'épingle 2 passe d\'abord.']); assert.notEqual(P.version(), v);
  // le signe parti, la bulle part à la même image
  P.avancer(2.2, true, { premiers: SIGNES_DITS.map(() => null), phraseDuSigne: () => null }); assert.equal(P.bulle(), null);
});
