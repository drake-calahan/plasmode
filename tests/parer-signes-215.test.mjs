// La parade d'une coupe annoncée (décision 215 d) sur la carte dessinée de T2b-4 (décisions 204 et 206) : les ciseaux portent le geste. Ce que leur signe dit à la souris, au doigt et la
// première fois est ce que dit la ligne du bas ; la carte n'en écrit que l'alerte ; la fin de l'annonce se dit tout de suite, sans attendre les autres lignes ; et le toucher passe avant le
// cœur d'une rivale (220), l'aperçu d'un clic avec lui (211 a). La règle : tests/coupe-paree-215.test.mjs ; le geste : tests/parer-ecran-215.test.mjs.
// Mutations : tools/sondes/mutations-t2b9.mjs, U1 à U13.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerSignes, MUETS } from '../src/interface/signes.js';
import { creerRessenti, direRessenti } from '../src/interface/ressenti.js';
import { creerCarnet, avecAnnonces } from '../src/interface/carnet.js';
import { LEGENDE_SIGNES } from '../src/interface/textes/signes.js';
import { ligneParee } from '../src/interface/textes/ressenti.js';
import { versEcran } from '../src/interface/camera.js';
import { segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt } from './aides/viser-163.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import * as ORDRES from './aides/ordres-s2c1.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), G = F.GENRES_INTENTION, W = 104, FIN = 360, TAILLES = [[1400, 966], [823, 707], [390, 844]];
// au contact, sa cellule (67, 52) porte la coupe ; loin de ton corps, (80, 52)
const PORTEE = [67, 52], LOIN = [80, 52], ELLE = [...AZUR, ...segment(68, 52, 80, 52).map(([x, y]) => [x, y, 2])];
const vue = ({ tic = 300, libres = 1, en = PORTEE, cible = -F.JOUEUR, annonce = true, evenements = [], s1 = {}, ...o } = {}) => lire([], { tic, etrangers: ELLE, jetons: { libres }, evenements, s1, ...o,
  j2: { ...codeAzur(CORPS.length, ELLE.length), contact: () => 0, intentionsAutres: annonce ? [[2, G.coupeEtrangere, en[0], en[1], cible, FIN]] : [] } });
const signe = q => q.signes.pose.find(o => o.genre === 'coupeAzur');

test('215 (d) et 206 : à la souris, au doigt et la première fois, les ciseaux disent la coupe et sa parade du moment, dans les mots de la ligne du bas', () => {
  const dit = o => { const q = pageDe(vue(o)), s = signe(q); assert.ok(s, 'les ciseaux sont là'); assert.deepEqual([s.wx, s.wy], o.en ?? PORTEE); const t = net(q.signes.phraseSous(s.x, s.y)); assert.equal(net(q.signes.phraseDuSigne(s)), t); return t; };
  // (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s », « Coupe d'Azur parée »
  assert.equal(dit({}), 'Azur te coupe dans 6 s. Touche les ciseaux : ta Lame la pare.');
  assert.equal(dit({ libres: 0 }), 'Azur te coupe dans 6 s. Aucun Appel libre pour parer : ton corps se refermera seul.');
  assert.equal(dit({ en: LOIN }), 'Azur te coupe dans 6 s. Trop loin pour ta Lame : ton corps se refermera seul.');
  // aucune cellule ne la porte, ou tu ne la vois pas : la parade d'avant
  assert.equal(dit({ cible: F.JOUEUR }), 'Azur te coupe dans 6 s. Pour la parer, tranche son bras près d\'ici.');
});

test('206 et 215 (d) : la carte n\'écrit que l\'alerte ; le geste est en bas dès l\'annonce, aux trois tailles', () => {
  assert.ok(MUETS.has('parade'));
  for (const [l, h] of TAILLES) for (const libres of [1, 0]) {
    const q = pageDe(vue({ libres }), { l, h }); assert.deepEqual(q.N.mots.map(net), ['Azur te coupe dans 6 s'], `${l}, ${libres}`); assert.deepEqual(q.s.ressenti.etiquettes, []);
  }
  const r = creerRessenti(); r.trame(vue()); assert.deepEqual(r.annonces().filter(a => a.cle === 'coupe').map(a => net(a.texte)), ['Touche les ciseaux : ta Lame la pare.']);
});

test('« Les signes » : les ciseaux sont près de la coupe, plus à sa place : ils sont sur la cellule d\'elle qui la porte (forme d\'avant : « va couper ton corps ici »)', () => {
  assert.equal(net(LEGENDE_SIGNES.find(s => s.cle === 'ciseaux').dit), 'une rivale va couper ton corps près d\'ici.');
});

const tombee = (genre = G.coupeEtrangere) => ({ type: 'annonceTombee', a1: 2, a2: PORTEE[1] * W + PORTEE[0], a3: genre });
/** Le carnet, après des trames : ce que dit la ligne du bas à chacune ; `avant` : ce qu'il disait déjà. */
function lignes(trames, avant = []) {
  const c = avecAnnonces(creerCarnet()), r = creerRessenti(); let t = 0; c.commencer?.(0); for (const texte of avant) c.annoncer({ cle: texte, texte }, 0);
  return trames.map(v => { t += 0.1; direRessenti(r, v, c, t); c.avancer(t); return net(c.ligne()?.texte ?? ''); });
}
const SANS = AZUR.filter(([x]) => x !== 67), morte = o => { const l = vue({ annonce: false, ...o }); l.proprio[PORTEE[1] * W + PORTEE[0]] = 0; return l; };
test('215 (d) : la fin d\'une coupe annoncée se dit au tic même, avant les lignes qui attendent, et n\'est dite qu\'une fois', () => {
  assert.ok(SANS.length > 0); const coups = n => ({ s1: { coups: [n, 3 * n, 0, 0] } }), AVANT = ['Un chemin est rompu.', 'Une épingle est usée.'];
  const paree = [vue({ tic: 329, ...coups(0) }), morte({ tic: 330, ...coups(1), evenements: [tombee()] })];
  assert.deepEqual(lignes(paree, AVANT), ['Touche les ciseaux : ta Lame la pare.', 'Tu as paré Azur : elle n\'a rien tranché.']);
  const perdue = [vue({ tic: 329, ...coups(0) }), morte({ tic: 330, ...coups(0), evenements: [tombee()] })];
  assert.deepEqual(lignes(perdue, AVANT)[1], 'Pas de coupe : Azur a perdu ce bout de bras.');
  assert.deepEqual(lignes([vue({ tic: 359 }), vue({ tic: 360, annonce: false, evenements: [tombee()] })], AVANT)[1], 'Azur n\'a pas coupé : elle n\'a rien tranché.');
  assert.deepEqual(['paree', 'perdue', 'loin', ''].map(i => ligneParee(G.coupeEtrangere, 'Mot', i)), ['Mot : elle n\'a rien tranché.', 'Mot.', 'Mot.', 'Mot : elle n\'a rien tranché.']);
  // une Morsure qui n'a pas lieu attend son tour, comme avant
  assert.deepEqual(lignes([vue({ tic: 330, annonce: false, evenements: [tombee(G.morsure)] })], AVANT), ['Un chemin est rompu.']);
});
test('215 (d) : une autre coupe s\'annonce au tic où tu as paré : son alerte d\'abord, puis « parée », qui ne se perd pas', () => {
  const c = avecAnnonces(creerCarnet()), P = 'Tu as paré Azur : elle n\'a rien tranché.', A = 'Aucun Appel libre pour parer.'; let vraie = true; c.commencer?.(0);
  c.annoncer({ cle: 'paree', texte: P, presse: true }, 1); c.annoncer({ cle: 'coupe', texte: A, presse: true, tient: () => vraie }, 1); c.avancer(2); assert.equal(c.ligne().texte, A);
  vraie = false; c.avancer(3); assert.equal(c.ligne().texte, P);
  // une alerte que la suivante remplace ne revient pas
  const d = avecAnnonces(creerCarnet()); d.commencer?.(0); d.annoncer({ cle: 'coupe', texte: A, presse: true, tient: () => true }, 1); d.annoncer({ cle: 'coupe', texte: 'Touche les ciseaux : ta Lame la pare.', presse: true, tient: () => true }, 2); d.avancer(9); assert.notEqual(d.ligne()?.texte, A);
});

// (refondu, décision 260 a, 4 : sur le losange, c'est lui ; les ciseaux sont dessinés hors de lui. Forme d'avant : la cellule de la coupe, sous le losange, tranchait)
test('215 (d), 220 et 260 (a, 4) : les ciseaux contre son cœur se dessinent hors de lui, et le doigt sur eux tranche ; sur le losange, sa feuille, que la coupe soit annoncée ou non', () => {
  const COEUR = [68, 52, 200, 3, 0, 0];
  for (const taille of TAILLES) for (const genre of ['souris', 'doigt']) {
    const page = o => { const signes = creerSignes(), d = doigt(vue({ s1: { vivres: COEUR }, ...o }), { taille, genre, page: { signes } }), de = g => signes.pose.find(q => q.genre === g); return { d, c: de('coupeAzur'), l: de('coeurAzur') }; }, { d, c, l } = page({}), ou = `${taille[0]}, ${genre}`;
    assert.ok(Math.abs(c.x - l.x) >= (c.l + l.l) / 2 || Math.abs(c.y - l.y) >= (c.h + l.h) / 2, `${ou} : les ciseaux et leur mot ne touchent pas le losange`);
    const r = d.toucher([c.x, c.y]); assert.deepEqual([r.soumis.map(q => q.type), r.etat.feuille], [['couper'], null], ou);
    for (const [q, m] of [[d, l], [page({ annonce: false }).d, l]]) { const t = q.toucher([m.x, m.y]); assert.deepEqual([t.soumis, t.etat.feuille?.genre], [[], 'rivale'], ou); }
  }
});
test('215 (d) et 206 : toucher leur signe, écarté de la cellule, fait le même geste ; sans Appel libre, rien ne part et la ligne dit pourquoi', () => {
  for (const genre of ['souris', 'doigt']) for (const libres of [1, 0]) {
    const signes = creerSignes(), d = doigt(vue({ libres }), { genre, page: { signes } }), s = signes.pose.find(o => o.genre === 'coupeAzur'), [x, y] = d.ecran(...PORTEE); assert.ok(Math.hypot(s.x - x, s.y - y) > 20, 'le signe est à côté');
    const r = d.toucher([s.x, s.y]); assert.deepEqual([r.soumis.map(c => c.type), r.etat.feuille], [libres ? ['couper'] : [], null], `${genre}, ${libres}`); if (!libres) assert.equal(net(r.hud().refus?.texte), 'Aucun Appel libre pour parer.');
  }
});

// le banc des ordres (823 × 707), un bras d'elle vers ton cœur : `en`, son bout, porte la coupe
const bancCoupe = (en, vers, { libres = 1, annonce = true } = {}) => { const e = [...ORDRES.AZUR, ...segment(...en, ...vers).map(([x, y]) => [x, y, 2])];
  return ORDRES.banc({ appelDroit: true, monde: { etrangers: e, jetons: { libres }, j2: { ...codeAzur(ORDRES.CORPS.length, e.length), contact: () => 0, intentionsAutres: annonce ? [[2, G.coupeEtrangere, ...en, -F.JOUEUR, FIN]] : [] } } }); };
test('215 (d) : la loupe ouverte sur ton corps, le doigt sur les ciseaux, dehors ou dedans, tranche du premier toucher ; sans Appel libre, la ligne dit pourquoi', () => {
  for (const libres of [1, 0]) {
    const b = bancCoupe([46, 58], [46, 70], { libres }); b.clic([65.5, 52.5]); assert.equal(ORDRES.resume(b), 'loupe'); b.clic([46, 58]);
    assert.deepEqual([ORDRES.resume(b), b.soumis.map(c => c.type)], ['repos', libres ? ['couper'] : []]); if (!libres) assert.equal(net(b.ligne()), 'Aucun Appel libre pour parer.');
  }
  // dedans, sur les ciseaux grossis, le même geste
  for (const libres of [1, 0]) {
    const b = bancCoupe([69, 55], [69, 69], { libres }); b.clic([65.5, 52.5]); const l = b.etat().loupe, q = b.ecran([69, 55]), p = { x: l.cx + (q.x - l.x) * l.facteur, y: l.cy + (q.y - l.y) * l.facteur }; assert.ok(Math.hypot(p.x - l.cx, p.y - l.cy) < l.rayon); b.clicEn(p);
    assert.deepEqual([ORDRES.resume(b), b.soumis.map(c => c.type)], ['repos', libres ? ['couper'] : []]); if (!libres) assert.equal(net(b.ligne()), 'Aucun Appel libre pour parer.');
  }
  // l'annonce finie, le même toucher ne fait que fermer la loupe
  const b = bancCoupe([46, 58], [46, 70], { annonce: false }); b.clic([65.5, 52.5]); b.clic([46, 58]); assert.deepEqual([ORDRES.resume(b), b.soumis], ['repos', []]);
});
test('215 (d) et 211 (a) : la souris sur les ciseaux ne montre aucun trait d\'Appel, là où le clic tranche ; à côté, l\'aperçu revient et le clic appelle', () => {
  let tranche = 0, appelle = 0;
  for (let y = 52; y < 64; y++) for (let x = 64; x < 78; x++) {
    const b = bancCoupe([70, 58], [70, 69]); b.survol([x, y]); const v = b.etat().visee; b.clic([x, y]); const t = b.soumis[0]?.type;
    if (t === 'couper') { tranche++; assert.equal(v, null, `(${x}, ${y})`); } else if (t === 'appeler') { appelle++; assert.equal(v?.nom, 'appel', `(${x}, ${y})`); } else assert.equal(v, null, `(${x}, ${y})`);
  }
  assert.ok(tranche >= 5 && appelle > 50, `${tranche}, ${appelle}`);
});
