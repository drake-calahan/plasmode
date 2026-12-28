// Décision 244 du J3 (cahier, § 0.126), lot T2b-10 : quatre lecteurs neufs sur huit images disent d'où mange le cœur d'Azur 22 fois sur 32, borne 26. Deux causes. La feuille disait « elle cherche un
// flocon » pendant qu'elle en mangeait un, et le flocon sous son cœur n'avait aucune marque ; en plein combat, le bout du filet était sous deux mots orange. Dans le même lot : le trait proposé est plein
// (proposer-lame-221), il ne passe pas sur ton corps quand il peut l'éviter, la carte de lecture de son cœur se pose contre lui, et la ligne de la Lame dit le geste et ses deux prix.
// Décision 246 (§ 0.128) : le second test, 32 sur 32, et une phrase encore.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b10.mjs.
import './aides/contact-avant-266.mjs';   // (décision 266 : les parties qu'il rejoue ont été vues sur le lieu d'avant, sans [Hâter], le Trésor à 0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { SORTI, boutsDuFilet, filetUtile, prisesDuFilet, tracerFilet } from '../src/interface/filet-coeur.js';
import { CONTRE_COEUR, CARTE_LARGEUR, disposition, feuilleDe, modeleHud } from '../src/interface/hud.js';
import { creerSignes } from '../src/interface/signes.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerSuiviVivres, suivreVivres, vifAuPortrait, vivresAuPanneau } from '../src/interface/vivres-azur.js';
import { paradeAnnonce } from '../src/interface/textes/parades.js';
import { LIGNES_ACTE_I, texteLigne } from '../src/interface/textes/acte1.js';
import { doigt, vueDe } from './aides/viser-163.mjs';
import { cameraDe, pageDe, toileQuiNote } from './aides/signes-206.mjs';
import { descriptionEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { decrireManques, relever } from './aides/lexique.mjs';
import { traitQuiAffame } from '../src/interface/coupe-proposee.js';
import { surLaLame } from '../src/interface/offre.js';
import { BORNE_244, mesurerBouts, reunir, surLePoint } from '../tools/sondes/bouts-244.mjs';

const AZUR = 2, W = 104, COEUR = [76, 60], TAILLES = [[1400, 966], [823, 707], [390, 844]], net = t => (t ?? '').replaceAll('\u00a0', ' '), un = ([x, y]) => y * W + x;
const conforme = t => assert.deepEqual(relever(t), [], decrireManques(t, relever(t)));
const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], ELLE = [...goutte(...COEUR, 20), ...segment(76, 60, 92, 60), ...segment(76, 60, 76, 74)].map(([x, y]) => [x, y, AZUR]);
const pas = ([x, y], [u, w]) => { for (let q = 0; q < 8; q++) if (x + F.PAS_X[q] === u && y + F.PAS_Y[q] === w) return q + 1; throw new Error('pas une voisine'); };
/** Une page où son cœur mange par `chemins`, chacun du flocon au cœur ; `gisements` : les flocons, le k-ième chemin mange au numéro 3 + k ; `reste`, `faim`, `voile` : le champ de ses vivres. */
function vue({ chemins = [], gisements = [], reste = 154, faim = 0, voile = false, corps = CORPS, epingles = [], tic = 300, phrase = F.PHRASES_LAME.rien } = {}) {
  const repas = {}; for (const c of chemins) c.forEach((q, k) => { repas[un(q)] = k === c.length - 1 ? F.RP_COEUR : pas(q, c[k + 1]); });
  const v = vueDe(descriptionEveil({ corps, etrangers: ELLE, gisements, taches: [], epingles, coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic, j2: codeAzur(corps.length, ELLE.length),
    s1: { vivres: [...(voile ? [-1, -1] : COEUR), reste, reste > 0 ? 1 : 0, faim, 0], repas, repasPhrase: phrase, repasFlocons: chemins.map((l, r) => [4 + r, un(l[0]), -1]) } }));
  v.revele.fill(1); return v;
}
const SOUS = [COEUR], LOIN = segment(92, 60, 76, 60), BAS = segment(76, 74, 76, 60), flocon = (numero, x, y) => ({ numero, x, y, reste: 154, resteInitial: 400, rayon: 5 });

// ---------------------------------------------------------------- C2 : la feuille dit vrai
const premiere = (v, [x, y] = COEUR) => net(feuilleDe(v, { genre: 'rivale', org: AZUR, x, y }, { notions: ['morsure'], u1: true }).pourquoi[0]), CHERCHE = 'Azur a faim : elle cherche un flocon.';
test('244 (C2) : un flocon nourrit son cœur : la feuille d\'Azur dit d\'où il mange, et combien, qu\'elle ait faim ou non ; elle ne dit pas qu\'elle en cherche un', () => {
  for (const faim of [0, 1]) {
    assert.equal(premiere(vue({ chemins: [SOUS], faim })), 'Son cœur mange ici : encore 154 S.', 'touchée sur son cœur, sur son flocon');
    assert.equal(premiere(vue({ chemins: [SOUS], faim }), [88, 60]), 'Son cœur mange au bout du filet bleu : encore 154 S.', 'touchée ailleurs, « ici » serait faux');
    assert.equal(premiere(vue({ chemins: [LOIN], faim })), 'Son cœur mange au bout du filet bleu : encore 154 S.'); assert.equal(premiere(vue({ chemins: [SOUS, LOIN], faim })), 'Son cœur mange aux bouts du filet bleu : encore 154 S.');
  }
  for (const o of [{ chemins: [SOUS] }, { chemins: [LOIN] }, { chemins: [LOIN, BAS] }]) conforme(premiere(vue(o)));
});
test('244 (C2) : « elle cherche un flocon » ne se dit que si aucun ne le nourrit ; son cœur hors de vue mange peut-être : la feuille n\'en dit rien', () => {
  assert.equal(premiere(vue({ reste: 0, faim: 1 })), CHERCHE); assert.notEqual(premiere(vue({ reste: 0, faim: 0 })), CHERCHE, 'repue');
  assert.doesNotMatch(premiere(vue({ voile: true, faim: 1, reste: 40 }), [88, 60]), /cherche|mange/); assert.equal(premiere(vue({ voile: true, faim: 1, reste: 0 }), [88, 60]), CHERCHE);
});
test('244 (C2) : sa feuille ouverte, où qu\'on l\'ait touchée, la carte montre le filet ; une autre feuille, non', () => {
  const v = vue({ chemins: [LOIN], epingles: [{ numero: 3, x: 50, y: 52, t0: 100, type: 0 }] }), d = doigt(v, { genre: 'doigt', camera: { cx: 68, cy: 56, echelle: 6.5, palier: 1 }, page: {} });
  for (const c of [COEUR, [88, 60], [76, 72]]) { const t = d.toucher(d.ecran(...c)); assert.equal(t.etat.feuille?.genre, 'rivale', c.join()); assert.equal(filetUtile(v, t.ctl.etat()), true, c.join()); }
  const moi = d.toucher(d.ecran(48, 52)); assert.notEqual(moi.etat.feuille?.genre, 'rivale'); assert.equal(filetUtile(v, moi.ctl.etat()), false);
});

// ---------------------------------------------------------------- 246 : une chose, une phrase
// Au second test, 32 sur 32 ; cinq fois, un lecteur a trouvé que « Azur a faim : plus que 196 S », en haut, disait le contraire de la feuille, « Son cœur mange ici : encore 196 S. »
// (refondu, décision 253 d : l'état d'Azur, plus son sucre. Forme d'avant : « Son cœur mange : encore 196 S »)
test('246 : tant qu\'un flocon la nourrit, le panneau et la barre du téléphone disent qu\'un seul flocon le nourrit, même affamée, même quand il reste peu ; plus rien : « ne mange plus »', () => {
  const bandeau = (o, [l, h]) => { const v = vue(o), d = disposition(l, h, { j2: true, u1: l > h, portraitU1: l <= h }); v.objectif[F.OB_ID] = F.OBJECTIFS.rivale; v.objectif[F.OB_FIN] = 6000; v.voies.set([0, 6, 47, o.reste === 0 ? F.VO_ASSIEGEE : 0]); if (o.touche) v.presse[F.PR_CELLULES] = 1;
    const s = creerSuiviVivres(); suivreVivres(v, s); const p = modeleHud({ vue: v, etat: {}, camera: cameraDe(v, l, h), disposition: d }, {}).bandeau.panneau; vivresAuPanneau(v, s, p); return [net(p.condition), net(vifAuPortrait(v, p, {}).texte)]; };
  for (const t of TAILLES) for (const faim of [0, 1]) for (const reste of [1, 12, 196]) assert.deepEqual(bandeau({ chemins: [SOUS], reste, faim }, t), ['Prive-la de flocons, 6 s de suite. Un seul flocon nourrit son cœur.', 'Azur a un flocon, rien ne presse son cœur'], `${t[0]}, faim ${faim}`);   // (refondu, décision 260 d : la barre dit les deux voies ; forme d'avant : « Le cœur d'Azur mange sur un seul flocon »)
  // (la réunion de T2b-23) ton corps touche le sien sans l'entourer encore : la barre garde la phrase de 246
  for (const t of TAILLES) for (const faim of [0, 1]) for (const reste of [1, 12, 196]) assert.equal(bandeau({ chemins: [SOUS], reste, faim, touche: true }, t)[1], 'Le cœur d\'Azur mange sur un seul flocon', `${t[0]}, faim ${faim}, contre lui`);
  assert.deepEqual(bandeau({ reste: 0, faim: 1 }, TAILLES[0]), ['Son cœur ne mange plus : 6 s de suite (0/6)', 'Le cœur d\'Azur ne mange plus : 0 s sur 6']);
});
test('246 : tant qu\'un flocon la nourrit, rien d\'autre à l\'écran ne dit qu\'elle a faim : ni sa feuille, ni celle de l\'endroit où elle va manger, ni la ligne du carnet qui vient alors', () => {
  const v = vue({ chemins: [LOIN], faim: 1, reste: 196 }), dits = [...feuilleDe(v, { genre: 'rivale', org: AZUR, x: 88, y: 60 }, { notions: ['morsure'], u1: true }).pourquoi, ...paradeAnnonce(0, 1, true), texteLigne(LIGNES_ACTE_I.find(l => l.id === 'contact.faim'), {})];
  assert.ok(dits.length >= 4); for (const t of dits) assert.doesNotMatch(t, /faim|affam/, t);
  assert.equal(net(paradeAnnonce(0, 1, true)[0]), 'Elle vient manger ici.'); assert.equal(net(paradeAnnonce(0, 1, false)[0]), 'Son corps pousse vers cette épingle.'); paradeAnnonce(0, 1, true).forEach(conforme); conforme(dits.at(-1));
});

// ---------------------------------------------------------------- C2 : le flocon sous son cœur porte sa marque
function toile() { const { c, N } = toileQuiNote(), remplir = c.fill; let rond = null; N.ronds = []; c.arc = (x, y, r) => { rond = [x, y, r]; }; c.fill = () => { if (rond !== null) N.ronds.push({ x: rond[0], y: rond[1] }); rond = null; remplir(); }; return { c, N }; }
const tracer = (v, camera, e = 1) => { const { c, N } = toile(); tracerFilet(c, v, camera, e); return N; }, centre = (camera, [x, y]) => { const p = versEcran(camera, x + 0.5, y + 0.5); return [Math.round(p.x), Math.round(p.y)]; };
test('244 (C2) : le flocon sous son cœur porte sa marque : un court filet sort de l\'anneau, vers le milieu du flocon, son point au bout ; sans ce milieu, en dessous ; aux trois tailles', () => {
  for (const [l, h] of TAILLES) for (const e of [1, 1.3]) for (const [gisements, sens] of [[[flocon(3, 79, 60)], [1, 0]], [[flocon(3, 74, 58)], [-Math.SQRT1_2, -Math.SQRT1_2]], [[flocon(3, ...COEUR)], [0, 1]], [[], [0, 1]], [[flocon(5, 79, 60)], [0, 1]]]) {
    const v = vue({ chemins: [SOUS], gisements }), camera = cameraDe(v, l, h), N = tracer(v, camera, e), c = centre(camera, COEUR), au = [c[0] + SORTI * e * sens[0], c[1] + SORTI * e * sens[1]], ou = `${l}, ${e}, ${JSON.stringify(gisements)}`;
    assert.equal(N.ronds.length, 1, ou); assert.ok(Math.hypot(N.ronds[0].x - au[0], N.ronds[0].y - au[1]) <= 1.5, `${ou} : ${JSON.stringify(N.ronds[0])}, attendu ${au}`);
    const t = N.traits.flatMap(q => q.chemins).filter(q => q.length === 2); assert.ok(t.length > 0 && t.every(([a, b]) => a.join() === c.join() && b.join() === [N.ronds[0].x, N.ronds[0].y].join()), 'du milieu de son cœur au point');
  }
});
test('244 (C2) : hors de l\'anneau de son cœur et du compte qui l\'entoure ; un point tout près sort du même côté, un point au loin ne bouge pas', () => {
  assert.ok(SORTI >= 13 + 7 + 5, 'le compte est à 20 px au plus, le point en fait 5'); const v0 = vue({ chemins: [LOIN] }), grand = cameraDe(v0), petit = cameraDe(v0, 390, 844);
  assert.deepEqual([tracer(v0, grand).ronds[0].x, tracer(v0, grand).ronds[0].y], centre(grand, LOIN[0]));
  const pres = vue({ chemins: [segment(78, 60, 76, 60)] }), c = centre(petit, COEUR), N = tracer(pres, petit); assert.ok(centre(petit, [78, 60])[0] - c[0] < SORTI, 'le témoin'); assert.ok(Math.abs(N.ronds[0].x - c[0] - SORTI) <= 1 && Math.abs(N.ronds[0].y - c[1]) <= 1, JSON.stringify([N.ronds[0], c]));
  const l = N.traits.flatMap(q => q.chemins).map(q => q.map(p => p.join()).join('>')); assert.ok(l.includes(`${centre(petit, [78, 60])}>${N.ronds[0].x},${N.ronds[0].y}`), 'le filet va jusqu\'à lui');
  assert.ok(prisesDuFilet([]).some(r => Math.abs(r.x + r.l / 2 - N.ronds[0].x) < 6 && Math.abs(r.y + r.h / 2 - N.ronds[0].y) < 6), 'et le mot du trait l\'évite');
  // à l'échelle 1,3 l'anneau grandit d'autant : un point qui en serait dehors à l'échelle 1 en sort aussi
  const x = [77, 78, 79, 80, 81, 82].find(q => { const a = centre(grand, [q, 60])[0] - centre(grand, COEUR)[0]; return a > SORTI && a < 1.3 * SORTI - 2; }), ras = vue({ chemins: [segment(x, 60, 76, 60)] }), g = centre(grand, COEUR); assert.equal(tracer(ras, grand).ronds[0].x, centre(grand, [x, 60])[0]); assert.ok(Math.abs(tracer(ras, grand, 1.3).ronds[0].x - g[0] - 1.3 * SORTI) <= 1);
});

// ---------------------------------------------------------------- C8 : une place gardée
test('244 (C8) : le point de chaque flocon est une place : une boîte autour de lui, à la trame et à la vue de l\'image, avant même qu\'il soit tracé ; aucune quand rien ne le nourrit', () => {
  const v = vue({ chemins: [LOIN, BAS] }), camera = cameraDe(v), B = boutsDuFilet([], v, camera, 1), p = [LOIN, BAS].map(c => centre(camera, c[0])); assert.equal(B.length, 2);
  B.forEach((b, k) => { assert.deepEqual([b.x + b.l / 2, b.y + b.h / 2], p[k]); assert.ok(b.l === b.h && b.l >= 14 && b.l <= 24, `${b.l} px`); });
  camera.cx += 5; const apres = boutsDuFilet([], v, camera, 1); assert.deepEqual([apres[0].x + apres[0].l / 2, apres[0].y + apres[0].h / 2], centre(camera, LOIN[0]), 'la vue a bougé');
  assert.deepEqual(boutsDuFilet([], vue({ reste: 0 }), camera, 1), []);
});
test('244 (C8) : aucun mot ne s\'y pose : le mot d\'un bras qui s\'éteint quitte la place d\'un point, à l\'image même, sans attendre sa seconde ; et il n\'y revient pas', () => {
  // un bras qui finit, son mot au plus près de son épingle ; puis le point du filet vient là où il est
  const v = vue({ chemins: [LOIN] }), signes = creerSignes(), perd = m => { m.services.length = 0; m.services.push({ numero: 7, x0: 58, y0: 52, x1: 62, y1: 40, etat: 0, dans: 70, use: 0.5, dabord: false, route: false, type: 0, coupe: null, detour: null, cause: 'usure', mots: null, texte: null }); };
  const page = (bouts, tic) => pageDe({ ...v, tic }, { signes, modele: perd, bouts, temps: 30 }), mot = q => q.signes.pose.find(o => o.genre === 'bras' && o.texte !== null) ?? null;
  const a = mot(page([], 300)); assert.notEqual(a, null, 'le témoin : son mot est écrit'); const la = { x: a.x - 8, y: a.y - 8, l: 16, h: 16 }, dessus = o => Math.abs(o.x - la.x - 8) < (o.l + 16) / 2 && Math.abs(o.y - la.y - 8) < (o.h + 16) / 2; assert.ok(dessus(a));
  const b = mot(page([la], 300)); assert.notEqual(b, null, 'il a une autre place'); assert.equal(dessus(b), false, 'à l\'image même'); const c = mot(page([la], 330)); assert.equal(dessus(c), false);
});
test('244 (C8) : la page le donne aux signes, aux mots du ressenti, au mot du trait et à la carte de lecture, quand le filet se montre et seulement alors', () => {
  const page = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(page, /const montreFilet = filetUtile\(vue, etat, filetAvecBulle\(bulleVue\)\); entreeSignes\.bouts\.length = 0; if \(montreFilet\) \{ boutsDuFilet\(entreeSignes\.bouts, vue, camera, d\.e\); for \(const p of entreeSignes\.bouts\) entreeLentilles\.eviterRessenti\.push\(p\); \}/);
  assert.ok(page.indexOf('const montreFilet') < page.indexOf('entreeLentilles.eviterRuban.push(p)') && page.indexOf('const montreFilet') < page.indexOf('lentilles.dessiner(vue, etat, camera, entreeLentilles)'), 'avant que rien ne se pose');
});

// ---------------------------------------------------------------- C6 : la carte de lecture de son cœur
test('244 (C6) : la souris sur son cœur, la carte de lecture se pose contre lui, là où elle couvre le moins des deux corps, et jamais sur un point du filet ; la souris qui bouge sur lui ne la déplace pas', () => {
  const [l, h] = TAILLES[0], corps = [...CORPS, ...segment(60, 53, 60, 70), ...segment(79, 64, 92, 64), ...segment(79, 65, 92, 65)], v = vue({ chemins: [LOIN, BAS], corps }), d = disposition(l, h, { j2: true, u1: true }), camera = creerCamera({ largeur: W, hauteur: 104, j2: true });
  redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: 60, cy: 56, rayon: 50 }); const c = centre(camera, COEUR);
  const carte = (dx, dy, sortie) => { const m = modeleHud({ vue: v, etat: { lecture: { x: c[0] + dx, y: c[1] + dy, doigt: false }, surCoeurAzur: true }, camera, disposition: d, notions: ['appel', 'coupe', 'morsure'], signes: { phraseSous: () => 'Cœur d\'Azur. Humeur − 6 envers toi.', pose: [] } }, sortie).lecture; return { x: m.x, y: m.y, l: m.l, h: m.h }; }, e = Math.max(1, d.e);
  const a = carte(0, 0), ecart = Math.hypot(Math.max(a.x - c[0], 0, c[0] - a.x - a.l), Math.max(a.y - c[1], 0, c[1] - a.y - a.h)); assert.equal(a.l, CARTE_LARGEUR); assert.ok(ecart > 15 * e && ecart <= CONTRE_COEUR * e + 1, `à ${ecart.toFixed(0)} px de lui`);
  assert.deepEqual(carte(6, -5), a); assert.deepEqual(carte(-8, 3, {}), a, 'la page qui garde sa carte');
  const cellules = b => { let n = 0; for (let i = 0; i < v.N; i++) { const p = v.proprio[i]; if (p !== 1 && p !== AZUR) continue; const [x, y] = centre(camera, [i % W, Math.floor(i / W)]); if (x > b.x && x < b.x + b.l && y > b.y && y < b.y + b.h) n++; } return n; };
  const avant = { x: c[0] + 16, y: c[1] + 16, l: a.l, h: a.h }; assert.ok(cellules(a) < cellules(avant), `${cellules(a)} cellules sous elle, ${cellules(avant)} à sa place d'avant`);
  for (const b of boutsDuFilet([], v, camera, d.e)) assert.ok(b.x + b.l <= a.x || b.x >= a.x + a.l || b.y + b.h <= a.y || b.y >= a.y + a.h, 'pas sur un point du filet');
  // un flocon tout autour, à son tour : la carte s'en écarte
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12, u = vue({ chemins: [segment(Math.round(76 + 9 * Math.cos(a)), Math.round(60 + 9 * Math.sin(a)), ...COEUR)], corps }), m = modeleHud({ vue: u, etat: { lecture: { x: c[0], y: c[1], doigt: false }, surCoeurAzur: true }, camera, disposition: d, notions: ['appel'], signes: { phraseSous: () => null, pose: [] } }).lecture;
    for (const b of boutsDuFilet([], u, camera, d.e)) assert.ok(b.x + b.l <= m.x || b.x >= m.x + m.l || b.y + b.h <= m.y || b.y >= m.y + m.h, `le flocon à ${15 * k} degrés`);
  }
});
test('244 (C6) : couverte partout, elle va au bord de l\'écran, à la hauteur de son cœur ; ailleurs que sur lui, et au doigt, rien ne change', () => {
  const [l, h] = TAILLES[0], tout = []; for (let y = 20; y < 100; y++) for (let x = 20; x < 100; x++) if (!ELLE.some(q => q[0] === x && q[1] === y) && Math.hypot(x - 76, y - 60) > 5) tout.push([x, y]);
  const lire = (corps, [x, y], sortie = undefined, extra = {}) => { const v = vue({ chemins: [LOIN], corps }), d = disposition(l, h, { j2: true, u1: true }), camera = creerCamera({ largeur: W, hauteur: 104, j2: true }); redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 }); const c = centre(camera, [x, y]);
    return { c, m: modeleHud({ vue: v, etat: { lecture: { x: c[0], y: c[1], doigt: false, ...extra } }, camera, disposition: d, notions: ['appel'], signes: { phraseSous: () => null, pose: [] } }, sortie).lecture }; };
  const { c, m } = lire(tout, COEUR); assert.ok(m.x === l - m.l - 12 || m.x === 12, `au bord : ${m.x}`); assert.ok(m.y < c[1] && m.y + m.h > c[1], 'à sa hauteur');
  const loin = lire(CORPS, [88, 60]); assert.deepEqual([Math.min(Math.abs(loin.m.x - loin.c[0]), Math.abs(loin.m.x + loin.m.l - loin.c[0]))], [16], 'comme avant, à 16 px du pointeur');
  assert.notEqual(lire(CORPS, COEUR, undefined, { doigt: true }).m.loupe, null, 'au doigt, sa loupe');
});

// ---------------------------------------------------------------- C1 : le trait proposé ne passe pas sur ton corps quand il peut l'éviter
test('244 (C1) : à coupe égale, le trait proposé passe du côté où il traverse le moins ton corps : trop court, il se prolonge de l\'autre ; trop long, il s\'arrête avant toi ; il prend les mêmes cellules d\'elle', () => {
  const carre = (x, y) => { const L = []; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (!ELLE.some(q => q[0] === x + a && q[1] === y + b)) L.push([x + a, y + b]); return L; };
  const lire = (chemin, lumiere, moi, echelle = 0) => { const v = vue({ chemins: [chemin], corps: [...CORPS, ...moi] }); v.porteeLame.fill(0); for (const q of lumiere) v.porteeLame[un(q)] = F.PL_TRAIT; const c = traitQuiAffame(v, null, echelle)?.coupe ?? null; assert.notEqual(c, null);
    const sur = o => { const L = []; for (let i = 0; i < v.N; i++) if (v.proprio[i] === o && surLaLame(c, i % W, (i - i % W) / W)) L.push(i); return L; }; return { b: [c.x0, c.y0, c.x1, c.y1], moi: sur(1).length, elle: sur(AZUR) }; };
  // cinq cases éclairées en travers du bras de droite : le trait est trop court, il se prolonge des deux côtés ; ton corps au-dessus, vers le bas ; au-dessous, vers le haut
  const L = segment(84, 58, 84, 62), libre = lire(LOIN, L, []), haut = lire(LOIN, L, carre(84, 55)), bas = lire(LOIN, L, carre(84, 65));
  assert.ok(libre.b[1] < 58 && libre.b[3] > 60, `des deux côtés : ${libre.b}`); assert.ok(haut.b[1] >= 58 && haut.b[3] > 62, `vers le bas : ${haut.b}`); assert.ok(bas.b[1] < 58 && bas.b[3] <= 62, `vers le haut : ${bas.b}`);
  assert.equal(bas.moi, 0); assert.deepEqual(haut.elle, libre.elle); assert.deepEqual(bas.elle, libre.elle);
  // une large lumière en travers du bras du bas, ton corps à sa droite : le trait s'arrête avant lui, et coupe pareil
  const M = []; for (let y = 60; y < 66; y++) for (let x = 70; x < 82; x++) M.push([x, y]); const seul = lire(BAS, M, [], 7.9), pres = lire(BAS, M, carre(82, 63), 7.9), long = b => Math.hypot(b[2] - b[0], b[3] - b[1]);
  assert.ok(pres.moi === 0 && long(pres.b) < long(seul.b), `${seul.b} puis ${pres.b}`); assert.ok(long(pres.b) >= 24 / 7.9 - 1e-9); assert.deepEqual(pres.elle, seul.elle);
});

// ---------------------------------------------------------------- C8, dans la partie de l'image
test('244 (C8) : la partie de l\'image C8 rejouée, la Lame en main, à 390 px : aucun mot sur le point d\'un flocon qui le nourrit ; sans la place gardée, dix fois', async () => {
  const o = { tailles: [TAILLES[2]], fin: 3500, pas: 5 }, [avec] = await mesurerBouts('assaut', 549, o), [sans] = await mesurerBouts('assaut', 549, { ...o, garde: false });
  assert.ok(avec.points > 40, `${avec.points} points`); assert.equal(sans.points, avec.points); assert.equal(avec.mot, 0, `${avec.mot} sur ${avec.points}`);
  // (réunion avec T2b-16, décision 241 : un signe sans mot ne se montre plus, et un mot fuit déjà une croix ; sur cette partie il se pose moins souvent là. Forme d'avant : plus de cinq fois sur cent sans la garde, et cinq au plus avec elle)
  assert.ok(sans.mot >= 8, `sans la garde : ${sans.mot} sur ${sans.points}`);
  const mot = { texte: 'un mot', x: 10, y: 10, l: 40, h: 20 }; assert.deepEqual([surLePoint([mot], [], 30, 20, 1).mot.length, surLePoint([mot], [], 53, 20, 1).mot.length, surLePoint([mot], [], 53, 20, 1).touche, surLePoint([mot], [], 58, 20, 1).touche], [1, 0, true, false]);
  assert.equal(surLePoint([], [{ texte: null, x: 30, y: 20, l: 16, h: 16 }], 30, 20, 1).marque, true); assert.deepEqual(reunir([avec, { ...sans, mot: Math.floor(BORNE_244 * sans.points) + 1 }]).map(r => r.tenu), [true, false]);
});
