// Décision 204 (e) du J3 (cahier, § 0.86), lot T2b-4 : les points laissés à ce lot par 192 (e), 193 (c), 195 (g), 197 (f), 199 (d) et 203 (b), un essai par point.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { scene, creerLentilles } from '../src/interface/lentilles.js';
import { feuilleDe, pucesEcran, texteFantome, modeleHud, disposition, STYLE } from '../src/interface/hud.js';
import { COULEURS_LUMIERE } from '../src/interface/lumiere-lame.js';
import * as CAM from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { suivreCompte, creerSuiviCompte } from '../src/interface/ce-qui-a-compte.js';
import { ligneCompte, ligneCoupes } from '../src/interface/textes/fins.js';
import { ligneForce } from '../src/interface/textes/acte1.js';
import { partageGain, phraseCause } from '../src/interface/textes/gain.js';
import * as TR from '../src/interface/textes/ressenti.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, cameraDe, pageDe, toileQuiNote } from './aides/signes-206.mjs';
import { jouer, pouls, corpsSur, GISEMENTS } from './aides/gain-194.mjs';
import { carte } from './aides/carte-194.mjs';

const { creerCamera, redimensionner, poserBoite, garderAuDessus, animer, versEcran, viser } = CAM, { COMMANDES: CO, RAISONS: RA } = F;
const net = t => (t ?? '').replaceAll('\u00a0', ' '), L = 104, { TYPES_EPINGLE: TE, TYPES_STRUCTURE: TS } = F;
const ordre = ({ o = 2, dabord = 0, servie = 3, jalons = [], courant = 1 } = {}) => {
  const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = o; l[F.OR_DABORD] = dabord; l[F.OR_SERVIE] = servie; l[F.OR_TENUES] = 0; l[F.OR_SANS_PROGRES] = 0; l[F.OR_JALON] = courant; l[F.OR_NB_JALONS] = jalons.length;
  jalons.forEach(([x, y], k) => { l[F.OR_X1 + 2 * k] = x; l[F.OR_X1 + 2 * k + 1] = y; }); return l;
};

// ---------------------------------------------------------------- 199 (d) : jamais deux numérotations
const EPINGLES = [{ numero: 4, x: 60, y: 30, t0: 100 }, { numero: 7, x: 30, y: 60, t0: 160 }], ROUTE = [[40, 30], [30, 30], [22, 40]];
const trois = [...EPINGLES, { numero: 9, x: 22, y: 40, type: TE.route, t0: 200 }];
const vueDe = epingles => lire([], { epingles, s1: { ordres: epingles.map(e => (e.type === TE.route ? ordre({ o: TE.route, jalons: ROUTE, courant: 2 }) : ordre())) } });
const chiffres = (v, etat = {}) => { const s = scene(v, etat, cameraDe(v), { u1: true }); return { epingles: s.epingles.filter(e => !e.attente).map(e => e.chiffre), route: s.ordres.jalons.map(j => j.chiffre), marques: s.marques.map(m => m.texte) }; };
test('199 d : dès deux épingles, la tête de chacune porte le numéro que disent les feuilles ; une seule n\'en a pas besoin', () => {
  assert.deepEqual(chiffres(vueDe(EPINGLES.slice(0, 1))).epingles, ['']); assert.deepEqual(chiffres(vueDe(EPINGLES)).epingles, ['1', '2']);
  // celui des feuilles et de l'épingle « d'abord » : le rang dans la trame
  const v = vueDe(EPINGLES), f = feuilleDe(lire([], { epingles: EPINGLES, s1: { ordres: [ordre({ dabord: 1 }), ordre({ servie: 0 })] } }), { genre: 'epingle', numero: 7, x: 30, y: 60 }, { notions: ['appel'] });
  assert.ok(f.pourquoi.some(l => net(l).includes('l\'épingle 2 : l\'épingle 1 passe d\'abord')), f.pourquoi.join(' | ')); assert.equal(v.epingles[F.EP_LARGEUR + F.EP_NUMERO], 7);
});
test('199 d : la toile écrit le numéro dans la tête de chaque épingle, et Tenir y garde sa forme, une tête carrée ; une seule épingle garde son point', () => {
  const trace = epingles => {
    const v = lire([], { epingles }), { c, N } = toileQuiNote(), ctx = new Proxy(c, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? t => ({ width: 8 * t.length }) : () => {}), set: (o, k, x) => { o[k] = x; return true; } });
    creerLentilles({ toile: { getContext: () => ctx, width: 1400, height: 966 }, densite: () => 1 }).dessiner(v, {}, cameraDe(v), { largeur: 1400, hauteur: 966, u1: true });
    return { chiffres: N.mots.filter(t => /^\d$/.test(t)), carrees: N.formes.filter(f => f.points.length === 5).length };
  };
  assert.deepEqual(trace(EPINGLES), { chiffres: ['1', '2'], carrees: 0 }); assert.deepEqual(trace([EPINGLES[0], { ...EPINGLES[1], type: TE.tenir }]), { chiffres: ['1', '2'], carrees: 1 });
  assert.deepEqual(trace([{ ...EPINGLES[1], type: TE.tenir }]), { chiffres: [], carrees: 0 });
});
test('199 d : une Route posée compte ses jalons tant qu\'elle est seule ; à côté d\'autres épingles, le jalon où elle va porte son numéro d\'épingle, et les autres se taisent', () => {
  assert.deepEqual(chiffres(vueDe([trois[2]])).route, ['1', '2', '3']);
  const t = chiffres(vueDe(trois)); assert.deepEqual(t.epingles, ['1', '2']); assert.deepEqual(t.route, ['', '3', '']);
});
test('199 d : pendant qu\'on pose une Route, ses jalons seuls ont des chiffres ; pendant « Remplacer quelle épingle ? », les épingles seules', () => {
  const v = vueDe(trois), pose = chiffres(v, { arme: 'route', jalons: [[70, 40], [75, 45]] });
  assert.deepEqual(pose.epingles, ['', '']); assert.deepEqual(pose.route, ['', '', '', '1', '2']); assert.deepEqual(pose.marques, []);
  for (const question of [{ type: 'appeler', x: 70, y: 40 }, { type: 'appeler', ordre: 'route', x: 75, y: 45, jalons: [[70, 40], [75, 45]] }]) {
    const q = chiffres(v, { question }); assert.deepEqual(q.marques, ['1', '2', '3']); assert.deepEqual(q.epingles, ['', '']); assert.deepEqual([...new Set(q.route)], [''], JSON.stringify(q.route));
  }
});

// ---------------------------------------------------------------- 192 (e), 199 (d) : le contact d'une rivale, dit où il est
test('192 e, 199 d : la feuille d\'Azur dit « Au contact » de la cellule touchée ; ailleurs, elle dit que c\'est là où tu la presses le plus', () => {
  const v = lire([], { j2: { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => (x === 67 && y === 52 ? 2 : 0), contactIndices: [[52 * L + 67]], contactForces: [[0.09, 0.12]] } });
  const dit = (x, y) => net(feuilleDe(v, { genre: 'rivale', org: 2, x, y }, { notions: ['morsure'], u1: true }).pourquoi.join(' | '));
  assert.match(dit(67, 52), /Au contact : ta force 12 contre sa tenue 9\. Sa cellule tombe\./);
  assert.match(dit(80, 60), /Là où tu la presses le plus : ta force 12 contre sa tenue 9\. Sa cellule tombe\./); assert.doesNotMatch(dit(80, 60), /Au contact/);
});
test('192 e : une force contraire n\'est jamais un nombre négatif : elle pousse plus fort que toi', () => {
  for (const ici of [true, false]) { const t = net(ligneForce(-0.28, 0.09, ici)); assert.doesNotMatch(t, /[−-]\s?\d/); assert.match(t, /elle pousse plus fort que toi/); assert.match(t, /mords un bras plus fin/i); }
  assert.match(net(ligneForce(0, 0.09)), /ta force 0 contre sa tenue 9/);
});
test('192 e, vu à Carmin sur la vraie page : la case P du panneau a la taille des autres lignes, et la largeur de son texte (« P ± 0 » était à 14 px dans un panneau à 19, collé au bord)', () => {
  const regle = STYLE.split('\n').find(l => l.startsWith('.hud .nutriments[data-panneau="1"] .nutriment {')); assert.ok(regle, 'sa règle');
  assert.match(regle, /font-size: var\(--t, 14px\)/); assert.match(regle, /width: max-content !important/); assert.match(regle, /white-space: nowrap/); assert.match(regle, /min-height: 48px/);
});
test('192 e : l\'intérieur de la zone de la Lame se voit sur le sol : 1,3 pour 1 au moins ; ce que la Lame peut couper reste trois fois plus fort', () => {
  const alpha = c => Number(/([\d.]+)\)$/.exec(c)[1]), canal = c => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const lum = (fond, a) => { const [r, g, b] = fond.map(c => canal(c + a * (255 - c))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, contraste = (fond, a) => (lum(fond, a) + 0.05) / (lum(fond, 0) + 0.05);
  const SOL = [30, 31, 27];   // le sol nu de la carte, relevé à l'image
  assert.ok(contraste(SOL, alpha(COULEURS_LUMIERE.sol)) >= 1.3, `sol ${contraste(SOL, alpha(COULEURS_LUMIERE.sol)).toFixed(2)}`); assert.ok(contraste(SOL, alpha(COULEURS_LUMIERE.bord)) >= 3); assert.ok(alpha(COULEURS_LUMIERE.coupe) >= 3 * alpha(COULEURS_LUMIERE.sol));
});

// ---------------------------------------------------------------- 193 (c) : une forme nommée s'ouvre ; une miette ne se compte pas
const forme = (t, c = 0, numero = 3) => ({ numero, t, c, x: 58, y: 52, longueur: 6, cellules: [[57, 52], [58, 52], [59, 52]] });
const NOMMEES = [[TS.boucle, 0, 'Boucle'], [TS.boucle, 1, 'Anneau'], [TS.pont, 0, 'Pont'], [TS.charniere, 0, 'Charnière'], [TS.fourche, 0, 'Fourche'], [TS.isthme, 0, 'Isthme']];
test('193 c : toucher la puce d\'une Boucle, d\'un Pont, d\'une Charnière, d\'une Fourche ou d\'un Isthme ouvre une feuille qui dit ce que c\'est ; elle se ferme avec la forme', () => {
  for (const [t, c, nom] of NOMMEES) {
    const o = { structures: [forme(t, c)], j2: codeAzur(CORPS.length, AZUR.length) }, v = lire([], o), camera = cameraDe(v), k = creerControle({ camera, soumettre: () => true, notions: ['appel', 'coupe', 'rendre'] });
    k.trame(v); assert.equal(k.bouton('structure', 3, t), true, nom); const f = k.etat().feuille; assert.ok(f !== null, nom); assert.deepEqual([f.genre, f.numero, f.t], ['forme', 3, t]);
    const d = feuilleDe(v, f, { notions: ['appel', 'coupe', 'rendre'], u1: true }); assert.equal(net(d.vu[0]), nom); assert.equal(d.pourquoi.length, 1); assert.ok(d.pourquoi[0].length > 20 && /\.$/.test(d.pourquoi[0]), `${nom} : ${d.pourquoi[0]}`); assert.deepEqual(d.decisions, []);
    k.trame(lire([], { ...o, structures: [], tic: 302 })); assert.equal(k.etat().feuille, null, `${nom} partie`);
  }
});
test('193 c : une part de moins de cinq cellules n\'est pas « 1 corps délié »', () => {
  const de = n => { const part = Array.from({ length: n }, (_, k) => [20 + k, 20]), v = lire([], { corps: [...CORPS, ...part], delie: { n: 1, x: 2 } }), sortie = {}; const m = modeleHud({ vue: v, etat: {}, camera: cameraDe(v), disposition: disposition(1400, 966, { j2: true, u1: true }) }, sortie); return m.bandeau.economie.puces.delie; };
  // (T2b-16, décision 244) Formes d'avant : « 1 corps délié »
  assert.equal(de(4), null); assert.match(net(de(5)), /^1 bras coupé · −2 S par pouls$/);
});

// ---------------------------------------------------------------- 197 (f) : un prix, et « ton sucre ne change pas »
test('197 f : à l\'aperçu d\'un cœur qui part, dont le Trésor paie le trajet, l\'écran dit que ton gain ne change pas, non ton sucre', () => {
  const v = lire([], { j2: { ...codeAzur(CORPS.length, AZUR.length), pause: [[1, 2, 100]], additionFantome: [[0, 0, 0, 0, 0, 0]] } });
  const t = net(texteFantome(v, { type: 'deplacerCoeur', coeur: 0, x: 60, y: 52 })); assert.match(t, /ton gain ne change pas/); assert.doesNotMatch(t, /ton sucre ne change pas/);
});

// ---------------------------------------------------------------- 199 (d) : des conseils possibles, des phrases qui vont ensemble
test('199 d : sans Appel libre, l\'écran ne dit plus « Pose un Appel » ; il dit d\'abord d\'en libérer un', () => {
  const t = 'Seul, il ne pousse plus. Pose un Appel dessus : ton corps le recoud.';
  assert.equal(net(TR.conseilLibre(t, 1, 1)), t); assert.equal(net(TR.conseilLibre(t, 0, 2)), 'Seul, il ne pousse plus. Lève une épingle, puis pose son Appel dessus : ton corps le recoud.');
  assert.equal(net(TR.conseilLibre(t, 0, 0)), 'Seul, il ne pousse plus. Ton Appel revient, pose-le dessus : ton corps le recoud.'); assert.equal(TR.conseilLibre('Ton bras avance.', 0, 2), 'Ton bras avance.');
  // la feuille d'une épingle dont le bras est coupé, la phrase d'une rupture au carnet, la feuille du gain
  const coupe = libres => { const v = lire([], { epingles: EPINGLES, jetons: { libres }, s1: { ordres: [ordre({ servie: 0 }), ordre()] } }), c = { numero: 4, cause: 'coupe', fin: 0, org: 0, rang: 0, reste: false, route: false, place: false }; return net(feuilleDe(v, { genre: 'epingle', numero: 4, x: 60, y: 30 }, { notions: ['appel'], causes: [c], arrets: [c] }).pourquoi.join(' ')); };
  assert.match(coupe(1), /Pose un Appel dessus/); assert.match(coupe(0), /Lève une épingle, puis pose son Appel dessus/); assert.doesNotMatch(coupe(0), /Pose un Appel/);
  const rompu = libres => { const r = creerRessenti(), corps = CORPS.filter(([x, y]) => x !== 58 || y !== 52), o = { corps, jetons: { libres }, epingles: libres > 0 ? [] : EPINGLES }; r.trame(lire([], { ...o, tic: 300 })); r.trame(lire([], { ...o, tic: 301, evenements: [{ type: 'rupture', a1: 1, a2: 52 * L + 58, a3: 1 }] })); return r.annonces().map(a => net(a.texte)).join(' | '); };
  assert.match(rompu(1), /Pose un Appel dessus/); assert.match(rompu(0), /Lève une épingle, puis pose son Appel dessus/);
  const vide = { famille: 0, etat: 0, nom: 'riche', part: 9, lieu: null }; assert.match(net(phraseCause(vide, 1, 2).join(' ')), /Pose un Appel sur un autre flocon/); assert.match(net(phraseCause(vide, 0, 2).join(' ')), /Lève une épingle, puis pose son Appel sur un autre flocon/);
  const gain = libres => { const plein = { flocons: { 0: 14, 1: 9 }, corps: corpsSur([1]), jetons: { libres }, epingles: EPINGLES }; return jouer([pouls(plein), pouls(plein), pouls(plein), pouls({ ...plein, flocons: { 0: 14 }, gisements: GISEMENTS.map(g => (g.numero === 1 ? { ...g, reste: 0 } : { ...g })) })]).at(-1).vu.join(' | '); };
  assert.match(gain(1), /Pose un Appel sur un autre flocon/); assert.match(gain(0), /Lève une épingle, puis pose son Appel sur un autre flocon/); assert.doesNotMatch(gain(0), /Pose un Appel/);
  // à la souris, sur la tête d'une épingle dont le bras est coupé
  const souris = libres => { const v = lire([], { epingles: EPINGLES, jetons: { libres } }), q = pageDe(v, { modele: m => { m.services.push({ numero: 4, rang: 1, x0: 57, y0: 30, x1: 60, y1: 30, etat: 'plein', texte: null, dans: null, type: TE.gisement, garde: null, mot: null, mots: null, route: false }); m.arrets.push({ numero: 4, cause: 'coupe', t0: 250, fin: 0, org: 2, rang: 0, reste: false, route: false, neuf: false }); } }); return net(q.au(60, 30)); };
  assert.match(souris(1), /Pose un Appel dessus/); assert.match(souris(0), /Lève une épingle, puis pose son Appel dessus/);
});
test('199 d : [Tenir] et [Poussée] ne se contredisent plus sur la même feuille : ton bras arrive, il n\'y est pas encore', () => {
  const tenir = TR.texteRefus(CO.remplacer, RA.ordreInvalide), poussee = TR.texteRefus(CO.pousser, RA.brasDejaLa);
  assert.match(net(tenir), /n'est pas encore à cette épingle/); assert.doesNotMatch(net(poussee), /y est déjà/); assert.match(net(poussee), /ton bras y arrive/);
});

// ---------------------------------------------------------------- 199 (d) : la carte de fin compte comme l'écran
test('199 d : la carte de fin date tes coups par le temps qui restait, celui que l\'écran montrait ; sans fin datée, par le temps écoulé', () => {
  const suivi = fin => { const s = creerSuiviCompte(); suivreCompte({ tic: 5000, objectif: Float32Array.from([1, 0, 1, fin, -1, -1]) }, s); return Object.assign(s, { baisse: 12, quand: 3000, coupes: 3, tuees: 20, utiles: 1, forte: 30, forteQuand: 2400 }); };
  const date = suivi(9000), sans = suivi(-1);
  assert.equal(net(ligneCompte(date)), 'Ce qui a compté : ta coupe, quand il restait 10:00 (− 12 S pour Azur).'); assert.equal(net(ligneCompte(sans)), 'Ce qui a compté : ta coupe de 5:00 (− 12 S pour Azur).');
  assert.match(net(ligneCoupes(date)), /Une seule lui a ôté de quoi manger, quand il restait 11:00 \(− 30 S\)\./); assert.match(net(ligneCoupes(sans)), /, à 4:00 \(− 30 S\)\./);
});

test('199 d : ce qui a manqué se date comme l\'écran aussi : les flocons d\'Azur, et le dernier que tu tenais', () => {
  // la fin datée du lieu est au tic 6 000 : la page lit la trame, la carte écrit ce que le compteur montrait (toutes les formes : tests/temps-194.test.mjs, tests/verite-194.test.mjs)
  const dit = fin => net(carte([{ tic: 1, flocons: 1 }, { tic: 2000, flocons: 5 }, { tic: 2100, flocons: 4 }, { tic: 5999, flocons: 4 }].map(t => ({ ...t, objectif: { id: F.OBJECTIFS.rivale, fin } })), { cause: 'finDatee' })[0]);
  assert.match(dit(6000), /^Azur mangeait encore sur un flocon, depuis qu'il restait 6:40\./); assert.match(dit(-1), /^Azur mangeait encore sur un flocon, depuis 3:20\./);
});

// ---------------------------------------------------------------- 199 (d) : la vue redescend
const finir = c => { for (let k = 0; k < 200 && c.cible !== null; k++) animer(c, 0.05); };
test('199 d : la vue, montée pour une feuille, redescend quand elle se ferme ; pas si tu l\'as bougée entre-temps', () => {
  const neuve = () => { const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, 823, 707); poserBoite(c, { cx: 52, cy: 52, rayon: 50 }); return c; };
  const c = neuve(), y0 = c.cy; garderAuDessus(c, 52, 95, 200); finir(c); assert.ok(c.cy > y0 + 1); CAM.redescendre(c); finir(c); assert.ok(Math.abs(c.cy - y0) < 1e-6, `${c.cy}`);
  // deux feuilles de suite : la place d'avant la première
  garderAuDessus(c, 52, 90, 200); finir(c); garderAuDessus(c, 52, 99, 200); finir(c); CAM.redescendre(c); finir(c); assert.ok(Math.abs(c.cy - y0) < 1e-6);
  garderAuDessus(c, 52, 95, 200); finir(c); viser(c, { cx: 40, cy: 40, echelle: c.echelle }); finir(c); CAM.redescendre(c); finir(c); assert.ok(Math.abs(c.cx - 40) < 1e-6 && Math.abs(c.cy - 40) < 1e-6, 'ta vue reste');
  const d = neuve(); CAM.redescendre(d); assert.equal(d.cible, null);
});
test('199 d : au contrôle, fermer la feuille d\'une épingle du bas rend la vue', () => {
  const v = lire([], { epingles: [{ numero: 4, x: 60, y: 98, t0: 100 }], s1: { ordres: [ordre()] } }), camera = cameraDe(v, 823, 707), k = creerControle({ camera, soumettre: () => true, notions: ['appel'] });
  k.trame(v); const y0 = camera.cy, p = versEcran(camera, 60.5, 98.5); for (const [phase, t] of [['bas', 1000], ['haut', 1050]]) { k.gestes.pointeur({ phase, id: 1, x: p.x, y: p.y, t, genre: 'souris', bouton: 0 }); k.image(t, 0.05); } assert.equal(k.etat().feuille?.genre, 'epingle'); for (let i = 0; i < 40; i++) k.image(1100 + 50 * i, 0.05); finir(camera); assert.ok(camera.cy > y0 + 1);
  const haut = camera.cy; assert.ok(haut > y0 + 1);
  // un geste en cours : la vue attend qu'il finisse
  k.gestes.pointeur({ phase: 'bas', id: 2, x: 300, y: 200, t: 3150, genre: 'souris', bouton: 1 }); k.bouton('fermer'); assert.equal(k.etat().feuille, null); for (let i = 41; i < 60; i++) k.image(1100 + 50 * i, 0.05); assert.equal(camera.cy, haut);
  k.gestes.pointeur({ phase: 'haut', id: 2, x: 300, y: 200, t: 4150, genre: 'souris', bouton: 1 }); for (let i = 61; i < 100; i++) k.image(1100 + 50 * i, 0.05); finir(camera); assert.ok(Math.abs(camera.cy - y0) < 1e-6, `${camera.cy} contre ${y0}`);
});

test('199 d, vu par l\'essai de 157 : la vue qui redescend s\'arrête sous le doigt et sous la loupe, puis finit', () => {
  const v = lire([], { epingles: [{ numero: 4, x: 60, y: 98, t0: 100 }], s1: { ordres: [ordre()] } }), camera = cameraDe(v, 823, 707), k = creerControle({ camera, soumettre: () => true, notions: ['appel'] });
  k.trame(v); const y0 = camera.cy, p = versEcran(camera, 60.5, 98.5); let t = 1000; const passer = n => { for (let i = 0; i < n; i++) k.image(t += 50, 0.05); }, doigt = (phase, x, y) => k.gestes.pointeur({ phase, id: 1, x, y, t, genre: 'souris', bouton: 0 });
  doigt('bas', p.x, p.y); passer(1); doigt('haut', p.x, p.y); passer(60); assert.equal(k.etat().feuille?.genre, 'epingle'); const haut = camera.cy;
  k.bouton('fermer'); passer(2); const la = camera.cy; assert.ok(la < haut && la > y0 + 0.1, `en route : ${haut}, ${la}, ${y0}`);
  doigt('bas', 300, 200); passer(5); assert.equal(camera.cy, la, 'le doigt posé, la carte ne glisse plus'); doigt('annule', 300, 200);
  passer(60); assert.ok(Math.abs(camera.cy - y0) < 1e-6, `${camera.cy} contre ${y0}`);
  // une autre visée (le zoom, une proposition) n'attend personne, même celle qui a repris la vue d'une feuille
  doigt('bas', 300, 200); viser(camera, { cx: 40, cy: 60, echelle: camera.echelle }); passer(60); assert.ok(Math.abs(camera.cx - 40) < 1e-6, `${camera.cx}`); doigt('annule', 300, 200);
  camera.avantFeuille = { cx: 52, cy: 52, echelle: camera.echelle, palier: camera.palier, ax: 1, ay: 1, ae: 1 }; viser(camera, { cx: 60, cy: 50, echelle: camera.echelle }); passer(1); doigt('bas', 300, 200); passer(60); assert.ok(Math.abs(camera.cx - 60) < 1e-6, `${camera.cx}`);
});

// ---------------------------------------------------------------- 203 (b)
test('203 b : « 1 S gagné », jamais « Tes 1 S gagnés »', () => {
  assert.deepEqual([partageGain(1, 0), partageGain(1, 1), partageGain(1, 2, true), partageGain(7, 0)].map(net), ['Le S gagné reste dans ton corps.', 'Le S gagné va à ton Trésor.', 'Le S gagné va à tes deux Trésors.', 'Tes 7 S gagnés restent dans ton corps.']);
});
test('203 b : le nom d\'une forme ne se pose pas sur ton cœur, dont il prenait le doigt ; faute d\'une autre place, il y reste', () => {
  const v = lire([], { structures: [{ numero: 1, t: 0, c: 0, x: 52, y: 50, longueur: 9, cellules: [[52, 50]] }] }), camera = cameraDe(v, 823, 966), h = versEcran(camera, 52.5, 52.5), actives = [{ numero: 1, t: 0, rang: 0, nom: 'Veine en déclin', x: 52, y: 50 }];
  const sur = b => Math.min(b.x + b.l, h.x + 22) - Math.max(b.x, h.x - 22) > 0 && Math.min(b.y + b.h, h.y + 22) - Math.max(b.y, h.y - 22) > 0;
  const p = versEcran(camera, 52.5, 50.5), dessus = [{ x: p.x, y: p.y - 60, l: 400, h: 60 }];   // une étiquette au-dessus
  const [q] = pucesEcran(v, actives, camera, dessus, []); assert.ok(q !== undefined); assert.ok(!sur(q.boite), `${q.place} ${JSON.stringify(q.boite)}`);
  // le cœur au-dessus à gauche, un panneau à droite et dessous : le coin libre
  const pres = versEcran(camera, 55.5, 55.5), LOIN = Array.from({ length: 10 }, () => ({ x: -900, y: -900, l: 1, h: 1 })), panneau = { x: pres.x - 80, y: pres.y - 4, l: 400, h: 200 };
  const [w] = pucesEcran(v, [{ ...actives[0], x: 55, y: 55 }], camera, [], [...LOIN, panneau]); assert.equal(w.place, 'dessus-droite'); assert.ok(!sur(w.boite));
});
