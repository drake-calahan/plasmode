// Sprint S1, lot S1-2, tâche S1-2c3 (décisions 158 b, d, 161 a à e, 164 f et g, 165 et 169 b du cahier du J3) : les cases [Relier] et [Cœur].
// Le joueur a écrit : « on pose que 2 objectif et on attend, je n'ai pas vu comment intimer une stratégie » ; « plus de control ».
// - Relier : deux touchers sur ton corps ; le premier bras reste marqué, l'aperçu montre le passage que la règle prendra et sa longueur ;
//   chaque refus se dit en mots, là où l'on touche ; pendant la pousse, le passage et son avancement ; ouvert, il tient, et l'écran le dit ;
// - Cœur : les cellules permises s'éclairent, un toucher ouvre l'aperçu avec le prix et la durée, [Confirmer] l'envoie.
// Avant : ces deux cases n'avaient que leur place (S1-2c1) ; un Relier ne se donnait par aucun geste. Mutations : tools/sondes/mutations-s2c3.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as TEXTES from '../src/interface/textes/ordres.js';
import { texteGeste, texteRefus } from '../src/interface/textes/ressenti.js';
import { COMMANDES, RAISONS, CAUSES_RELIER, GENRES_ANNONCE } from '../src/interface/lecteur-trame.js';
import { apercuRelier, RELIER_MAX } from '../src/interface/relier.js';
import { refusPoussee, refusTenir, JAMAIS } from '../src/interface/offre.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { scene, creerLentilles } from '../src/interface/lentilles.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { versEcran } from '../src/interface/camera.js';
import { PRIX_PAS_COEUR } from '../src/logique/coeur.js';
import { corpsAtteint, TETE_JALON } from '../src/interface/selection.js';
import { aideGestes } from '../src/interface/textes/acte2.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { creerDocument } from './aides/dom.mjs';
import { banc, resume, TOUT, NU, CORPS_NU } from './aides/ordres-s2c1.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { bancBras, relier, relierPose, mur, DEUX_BRAS, DETACHES, HAUT, BAS, MILIEU } from './aides/relier-s2c3.mjs';

const W = 104, net = t => ((t ?? null) === null ? null : t.replaceAll('\u00a0', ' ').replaceAll('’', '\''));
const mot = b => net(b.etat().visee?.mot), message = b => b.etat().message?.cle ?? null;
const modele = (b, o = {}) => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, true, false), notions: TOUT, ...o });
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
/** La croix menée à la cellule `c`, par cinq puis par une ; rend le nombre de touches. */
function mener(b, [x, y]) {
  let n = 0; if (b.etat().croix === null) { b.touche('KeyC'); n++; }
  for (let k = 0; k < 200 && (b.etat().croix.x !== x || b.etat().croix.y !== y); k++, n++) {
    const dx = x - b.etat().croix.x, dy = y - b.etat().croix.y, d = dx !== 0 ? dx : dy;
    b.touche(`${Math.abs(d) >= 5 ? 'Shift+' : ''}${dx !== 0 ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : dy > 0 ? 'ArrowDown' : 'ArrowUp'}`);
  }
  assert.deepEqual(b.etat().croix, { x, y }); return n;
}
/** La page dessinée : la scène de la toile, avec l'état du contrôle. */
const toile = b => scene(b.vue, b.etat(), b.camera, { mesurer: t => 7 * t.length, sortie: {} });
/** Les étiquettes du ressenti pour les trames `ts` lues à la suite, et les annonces de la dernière. */
function dit(b, ...ts) {
  const r = creerRessenti(); let v = null;
  for (const t of ts) { b.trame(t); v = b.vue; r.trame(v); }
  return { mots: placerRessenti(r.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length }).etiquettes.map(e => ({ texte: net(e.texte), alerte: e.alerte, genre: e.genre })), carnet: r.annonces().map(a => net(a.texte)), modele: r.modele };
}

// ---------------------------------------------------------------- la table

test('161 (a) : une case s\'ajoute par une ligne de données — le contrôle et la barre n\'ont de cas ni pour la Route, ni pour Relier ; la Lame, la seule dont la règle précède la barre', () => {
  for (const f of ['controle.js', 'barre.js']) {
    const src = readFileSync(new URL(`../src/interface/${f}`, import.meta.url), 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).map(l => l.replace(/\s\/\/.*$/, '')).join('\n');
    const cas = src.match(/'(route|relier|tenir|dabord)'(?= *\?| *\)| *&&| *\|\|)/g) ?? [];
    assert.deepEqual(cas.filter(c => /route|relier/.test(c)), [], f);
  }
});

// ---------------------------------------------------------------- Relier : le geste

test('161 (b), 158 (d) : Relier — deux touchers, à la souris, au doigt, au glisser et au clavier ; un Appel ; l\'ordre vaut une fois', () => {
  for (const genre of ['souris', 'doigt']) {
    const b = bancBras({ genre }); assert.ok(b.ordre('relier')); assert.equal(resume(b), 'relier 0');
    b.clic(HAUT); assert.deepEqual([resume(b), b.soumis, b.etat().jalons], ['relier 1', [], [HAUT]], genre);
    b.clic(BAS); assert.deepEqual([b.soumis, resume(b)], [[relier(HAUT, BAS)], 'repos'], genre);
    b.trame(); b.clic(NU); assert.equal(b.soumis[1].ordre, undefined, 'le toucher suivant est un Appel');
  }
  // le glisser donne l'ordre armé (161 b) : d'un bras à l'autre, deux bouts d'un seul geste
  const g = bancBras(); g.ordre('relier'); g.clic(HAUT); g.glisser([56, 52], BAS); assert.deepEqual(g.soumis, [relier(HAUT, BAS)]);
  // au clavier : R, la croix sur chaque bras, Entrée sur chacun ; R une seconde fois désarme
  const k = bancBras(); k.touche('KeyR'); assert.equal(resume(k), 'relier 0'); k.touche('KeyR'); assert.equal(resume(k), 'repos'); k.touche('KeyR');
  mener(k, HAUT); k.touche('Enter'); assert.deepEqual([resume(k), k.soumis], ['relier 1', []]);
  mener(k, BAS); k.touche('Enter'); assert.deepEqual([k.soumis, resume(k)], [[relier(HAUT, BAS)], 'repos']);
  // à côté du bras, à l'aimant du doigt : le bras
  const d = bancBras({ genre: 'doigt' }); d.ordre('relier'); d.clic([70.5, 46.6]).clic([70.5, 59.4]); assert.deepEqual(d.soumis, [relier(HAUT, BAS)]);
});

// (vraie page de S1-2c3) Un bras fait une cellule dans les règles et jusqu'à quatre à l'image (98 pixels jaunes sur 100 à 2,04 cellules au plus de la plus proche ;
// viser-163.mjs, VISER=peau QUI=toi) : à la souris, aimantée de 3 px, un toucher sur le bras dessiné, à côté de sa cellule, répondait « touche un de tes bras »
// de 29 à 50 fois sur 100. Ton corps se vise là où il est dessiné, comme une rivale (163 a) ; la croix vise sa cellule.
test('163 (a), 161 (b, d) : à la souris, ton corps se vise là où il est dessiné — Relier, Cœur, Tenir, et le départ d\'un glisser ; plus loin, le sol ; la croix, sa cellule', () => {
  const pres = [70.5, 47.5], pres2 = [70.5, 58.5], loin = [70.5, 48.5];   // à 1,5 et 2,5 cellules du bord de sa cellule
  const r = bancBras(); r.ordre('relier'); r.clic(pres); assert.deepEqual([resume(r), r.etat().jalons], ['relier 1', [HAUT]]); r.clic(pres2); assert.deepEqual(r.soumis, [relier(HAUT, BAS)]);
  const c = bancBras(); c.ordre('coeur'); c.clic(pres); assert.deepEqual(c.lances, [{ type: 'deplacerCoeur', coeur: 0, x: HAUT[0], y: HAUT[1] }]);
  const f = bancBras(); f.clic([52, 52]); assert.ok(f.ctl.bouton('deplacerCoeur')); f.clic(pres); assert.deepEqual(f.lances, [{ type: 'deplacerCoeur', coeur: 0, x: HAUT[0], y: HAUT[1] }], 'depuis la feuille du cœur');
  const t = bancBras(); t.ordre('tenir'); t.clic(pres); assert.deepEqual(t.soumis.map(o => [o.ordre, o.x, o.y]), [['tenir', ...HAUT]]);
  const g = bancBras(); g.glisser(pres, BAS); assert.deepEqual(g.soumis, [relier(HAUT, BAS)], 'le glisser parti du bras dessiné');
  // (refondu, décision 230 a, lot T3-1 : plus loin, [Cœur] vise le sol touché. Forme d'avant : « ['coeur', 'coeurCorps'] » dans la liste qui suit)
  const s = bancBras(); s.ordre('coeur'); s.clic(loin); assert.deepEqual([s.soumis, s.lances], [[], [{ type: 'deplacerCoeur', coeur: 0, x: 70, y: 48 }]]);
  const z = bancBras(); z.ordre('coeur'); mener(z, [70, 47]); z.touche('Enter'); assert.deepEqual(z.lances, [{ type: 'deplacerCoeur', coeur: 0, x: 70, y: 47 }], 'à la croix, la cellule sous elle');
  for (const [nom, cle] of [['relier', 'relierCorps'], ['tenir', 'tenirCible']]) {
    const b = bancBras(); b.ordre(nom); b.clic(loin); assert.deepEqual([b.soumis, b.lances, message(b)], [[], [], cle], nom);
    const k = bancBras(); k.ordre(nom); mener(k, [70, 47]); k.touche('Enter'); assert.deepEqual([k.soumis, k.lances, message(k)], [[], [], cle], `${nom}, à la croix`);
  }
});

test('161 (b), (j) : la ligne d\'aide et la bulle disent le geste, le premier bras marqué, puis le passage et sa longueur, avant le second toucher', () => {
  const aide = b => net(TEXTES.aideOrdre(b.etat())?.texte);
  const b = bancBras(); b.ordre('relier');
  assert.equal(aide(b), 'Relier : touche un premier bras · 1 Appel');
  b.survol(HAUT); assert.equal(mot(b), 'Premier bras'); assert.deepEqual([b.etat().visee.x, b.etat().visee.y, b.etat().visee.refus], [...HAUT, false]);
  b.clic(HAUT); assert.equal(aide(b), 'Premier bras marqué : touche le second · 1 Appel');
  b.survol(BAS); assert.equal(mot(b), 'Relier · 14 cellules');
  assert.deepEqual(b.etat().visee.chemin, apercuRelier(b.vue, HAUT, BAS).chemin, 'le passage que la règle prendra');
  // la toile : le premier bras marqué, le passage en pointillés jusqu'au second
  const s = toile(b).ordres, p = b.ecran(HAUT);
  assert.deepEqual(s.jalons.map(j => [j.rang, j.genre]), [[1, 'pose'], [2, 'vise']]); assert.ok(Math.hypot(s.jalons[0].x - p.x, s.jalons[0].y - p.y) < 1);
  assert.deepEqual(s.chemins.map(c => [c.genre, c.n]), [['esquisse', 16]]); assert.equal(net(s.bulle.texte), 'Relier · 14 cellules');
  // hors du second bras, le premier reste marqué
  b.survol([90, 52]); assert.deepEqual(toile(b).ordres.jalons.map(j => [j.rang, j.genre]), [[1, 'pose']]);
  for (const t of [aide(b), 'Premier bras', 'Relier · 14 cellules', net(TEXTES.bulleRelier(1))]) conforme(t);
  assert.equal(net(TEXTES.bulleRelier(1)), 'Relier · 1 cellule');
});

test('158 (d) : chaque refus en mots, là où l\'on touche — deux bras différents, un mur, trop loin et le nombre, déjà reliés de près, deux bras détachés ; l\'ordre reste armé, le premier bras aussi', () => {
  const C = CAUSES_RELIER, cas = [
    [C.bras, {}, HAUT, [72, 45], 'Choisis deux bras différents'],
    [C.mur, { etrangers: mur() }, HAUT, BAS, 'Un mur : aucun passage entre ces deux bras'],
    [C.loin, { etrangers: mur(DEUX_BRAS, 57) }, HAUT, BAS, null],
    [C.pres, {}, [56, 45], HAUT, 'Ces deux bras sont déjà reliés de près'],
    [C.detache, { corps: DETACHES }, HAUT, BAS, 'Ces deux bras ne tiennent plus à ton cœur'],
  ];
  for (const genre of ['souris', 'doigt', 'croix']) for (const [cause, monde, a, z, phrase] of cas) {
    const b = bancBras({ genre: genre === 'croix' ? 'souris' : genre, monde }), vu = `cause ${cause} (${genre})`; b.ordre('relier');
    const donner = c => { if (genre === 'croix') { mener(b, c); b.touche('Enter'); } else b.clic(c); };
    donner(a); assert.equal(resume(b), 'relier 1', vu); donner(z);
    const n = apercuRelier(b.vue, a, z), texte = phrase ?? `Trop loin : ${n.cellules} cellules, ${RELIER_MAX} au plus`;
    assert.equal(n.refus.cause, cause, vu); if (phrase === null) assert.ok(n.cellules > RELIER_MAX, vu);
    assert.deepEqual([b.soumis, resume(b), b.etat().jalons, message(b)], [[], 'relier 1', [a], 'relier'], vu);
    assert.deepEqual([mot(b), b.etat().visee.refus, b.etat().visee.x, b.etat().visee.y], [texte, true, ...z], vu);
    assert.equal(net(b.ligne()), `${texte}.`, vu); assert.equal(modele(b).refusMuet, true, 'la bulle le dit déjà : la ligne du haut le garde à qui n\'écoute que l\'écran');
    conforme(texte);
  }
});

test('166 (a), (b) : Relier ne vise que ton corps — le sol, un mur, un flocon, une rivale le disent, et rien n\'est marqué', () => {
  for (const [c, cle] of [[NU, 'relierCorps'], [MILIEU, 'relierCorps']]) { const b = bancBras(); b.ordre('relier'); b.clic(c); assert.deepEqual([b.soumis, resume(b), message(b), mot(b)], [[], 'relier 0', cle, 'Rien à relier ici']); }
  assert.equal(net(texteGeste({ cle: 'relierCorps' })), 'Relier vise ton corps : touche un de tes bras.');
  const r = banc(); r.ordre('relier'); r.clic([78, 70]); assert.deepEqual([r.soumis, resume(r), message(r)], [[], 'relier 0', 'rivale']); assert.equal(mot(r), 'C\'est Azur : touche un de tes bras');
  assert.equal(net(r.ligne()), 'C\'est Azur : touche un de tes bras.');
});

test('155 (b) : le premier bras marqué ne se perd pas sans un mot — la case, [Appel], Échap ou une autre case le disent ; mort pendant la visée, il s\'oublie et l\'ordre reste armé', () => {
  for (const [faire, apres] of [[b => b.ordre('relier'), 'repos'], [b => b.ordre('appel'), 'repos'], [b => b.touche('Escape'), 'repos'], [b => b.ordre('tenir'), 'tenir'], [b => b.ctl.bouton('annulerOrdre'), 'repos']]) {
    const b = bancBras(); b.ordre('relier'); b.clic(HAUT); faire(b); assert.deepEqual([b.soumis, resume(b), message(b)], [[], apres, 'relierRange'], String(faire));
  }
  assert.equal(net(texteGeste({ cle: 'relierRange' })), 'Relier annulé : rien n\'est parti.');
  // Retour arrière reprend le premier bras, comme un jalon
  const r = bancBras(); r.ordre('relier'); r.clic(HAUT); assert.equal(r.touche('Backspace'), true); assert.deepEqual([resume(r), message(r)], ['relier 0', null]);
  const b = bancBras(); b.ordre('relier'); b.clic(HAUT); b.trame({ corps: DEUX_BRAS.filter(([x, y]) => !(y === 45 && x > 62)) });
  assert.deepEqual([resume(b), message(b)], ['relier 0', 'relierPerdu']); assert.equal(net(texteGeste({ cle: 'relierPerdu' })), 'Ton premier bras n\'est plus là : touches-en un autre.');
  b.trame(); b.clic(HAUT).clic(BAS); assert.deepEqual(b.soumis, [relier(HAUT, BAS)]);
});

test('161 (c), (g) : un Relier sans Appel libre — la question ; l\'épingle choisie se lève et le Relier part au jeton rendu ; un jeton libéré le fait partir ; Échap garde le premier bras', () => {
  const epingles = [{ numero: 3, x: 40, y: 30, t0: 100 }], ouvrir = () => { const b = bancBras({ monde: { jetons: { libres: 0 }, epingles } }); b.ordre('relier'); b.clic(HAUT).clic(BAS); assert.deepEqual([resume(b), b.soumis], ['question', []]); return b; };
  let b = ouvrir(); b.clic([40, 30]); assert.deepEqual(b.soumis, [{ type: 'rappeler', epingle: 3 }], 'remplacer ne pose pas de Relier (158 d)'); assert.equal(message(b), 'appelDu');
  b.trame({ jetons: { libres: 0 }, epingles: [] }); b.trame({ jetons: { libres: 1 }, epingles: [] }, null, 60); assert.deepEqual(b.soumis[1], relier(HAUT, BAS));
  b = ouvrir(); b.trame({ jetons: { libres: 1 } }); assert.deepEqual(b.soumis, [relier(HAUT, BAS)]); assert.deepEqual([resume(b), message(b)], ['repos', 'ordreServi']);
  b = ouvrir(); b.touche('Escape'); assert.deepEqual([resume(b), b.etat().jalons, message(b)], ['relier 1', [HAUT], 'relierGarde']);
  assert.equal(net(texteGeste({ cle: 'relierGarde' })), 'Aucune épingle remplacée : ton premier bras reste marqué, touche le second.');
  b = ouvrir(); b.clic([20, 30]); assert.deepEqual([resume(b), message(b)], ['relier 1', 'relierGarde'], 'le sol touché aussi');
});

test('155 (d), 158 (d) : le Relier refusé par la règle après coup dit la même cause que l\'aperçu, non celle de Tenir', () => {
  const refuse = (raison, a3) => { const b = bancBras(); b.ordre('relier'); b.clic(HAUT).clic(BAS); b.trame({ evenements: [{ type: 'refus', a1: COMMANDES.appeler, a2: raison, a3 }] }); return net(b.ligne()); };
  assert.equal(refuse(RAISONS.ordreInvalide, 1 + 16 * CAUSES_RELIER.mur), 'Un mur : aucun passage entre ces deux bras.');
  assert.equal(refuse(RAISONS.ordreInvalide, 1 + 16 * CAUSES_RELIER.pres), 'Ces deux bras sont déjà reliés de près.');
  assert.equal(refuse(RAISONS.jalonHorsDePortee, 27), 'Trop loin : 27 cellules, 20 au plus.');
  // un Tenir ou une Route refusés gardent leur phrase
  const b = banc(); b.ordre('tenir'); b.clic(CORPS_NU); b.trame({ evenements: [{ type: 'refus', a1: COMMANDES.appeler, a2: RAISONS.ordreInvalide, a3: 1 }] });
  assert.equal(net(b.ligne()), net(texteRefus(COMMANDES.appeler, RAISONS.ordreInvalide)));
});

// ---------------------------------------------------------------- Relier : le passage qui se pousse, puis qui tient

test('161 (c), 164 (f) : posé, le passage se voit entier avec ce qui est fait — les cellules poussées en plein, le reste en pointillés ; parti, il se dessine dès l\'image qui suit', () => {
  const b = bancBras(); b.ordre('relier'); b.clic(HAUT).clic(BAS);
  let s = toile(b).ordres; assert.deepEqual(s.chemins.map(c => [c.genre, c.n]), [['attendue', 16]], 'il part : son chemin');
  assert.deepEqual(s.jalons.map(j => [j.rang, j.genre]), [[1, 'attendu'], [2, 'attendu']], 'et ses deux bouts, comme ceux d\'une Route partie');
  const pose = (o = {}) => { const q = bancBras(), { corps, epingles, s1, chemin, n } = relierPose({ vue: q.vue, ...o }); q.trame({ corps, epingles, s1 }); return { q, chemin, n, c: toile(q).ordres.chemins }; };
  // cinq cellules sur quatorze : deux depuis un bout et trois depuis l'autre
  const p = pose({ poussees: 5 });
  assert.deepEqual(p.c.map(c => [c.genre, c.n]), [['passage', 16], ['pousse', 4], ['pousse', 3]]);
  const xy = (q, i) => q.ecran([i % W, (i - (i % W)) / W]), la = xy(p.q, p.chemin[0]);
  assert.ok(Math.hypot(p.c[1].xs[0] - la.x, p.c[1].ys[0] - la.y) < 1, 'la première pousse part du premier bras');
  // ouvert : un seul trait plein ; deux cellules mortes au milieu se voient
  assert.deepEqual(pose({ manquent: [], tenu: 1 }).c.map(c => [c.genre, c.n]), [['ouvert', 16]]);
  assert.deepEqual(pose({ manquent: [7, 8], tenu: 1 }).c.map(c => [c.genre, c.n]), [['passage', 16], ['ouvert', 7], ['ouvert', 7]]);
});

// (vraie page, Premier contact, graine 14, tic 2180) le cœur en marche passait sur le passage ouvert : le trait plein le cachait, et l'on ne savait plus où il était
test('161 (c), 157 (m) : ton cœur se voit sur le tracé d\'un ordre, dans l\'éclairage de [Cœur] aussi ; les épingles et les jalons restent au-dessus de lui', () => {
  const dessiner = q => { const t = creerDocument().createElement('canvas'), ctx = t.getContext('2d'); ctx.measureText = m => ({ width: 7 * m.length }); const s = creerLentilles({ toile: t, densite: () => 1 }).dessiner(q.vue, q.etat(), q.camera, { largeur: 823, hauteur: 707, u1: true }); return { s, A: ctx.appels }; };
  const q = bancBras(), p = relierPose({ vue: q.vue, manquent: [], tenu: 1 }), milieu = p.chemin[p.chemin.length >> 1];
  q.trame({ corps: p.corps, epingles: p.epingles, s1: p.s1, coeurs: [{ x: milieu % W, y: (milieu - milieu % W) / W }] });
  for (const arme of [null, 'coeur']) {
    if (arme !== null) q.ordre(arme);
    const { s, A } = dessiner(q), c = s.coeurs[0], coeur = A.findLastIndex(a => a[0] === 'arc' && a[1] === c.x && a[2] === c.y && a[3] === c.r); assert.ok(coeur >= 0);
    const xs = s.ordres.chemins[0].xs, bout = A.findLastIndex(a => (a[0] === 'moveTo' || a[0] === 'lineTo') && a[1] === xs[0]); assert.ok(bout >= 0, 'le tracé se dessine'); assert.ok(coeur > bout, 'le cœur passe après le tracé');
    if (arme !== null) assert.ok(coeur > A.findLastIndex(a => a[0] === 'rect'), 'et après l\'éclairage');
    const e = s.epingles[0]; assert.ok(coeur < A.findLastIndex(a => a[0] === 'arc' && a[1] === Math.round(e.x)), 'avant l\'épingle');
  }
  q.ordre('relier'); q.clic(HAUT); const { s, A } = dessiner(q), c = s.coeurs[0]; assert.equal(s.ordres.jalons.length, 1);
  assert.ok(A.findLastIndex(a => a[0] === 'arc' && a[1] === c.x && a[2] === c.y && a[3] === c.r) < A.findLastIndex(a => a[0] === 'fillText' && a[1] === '1'), 'avant le numéro d\'un jalon');
});

test('158 (d), 164 (f), 165 : le mot de l\'épingle — « 8 cellules sur 14 », puis « passage ouvert », puis « passage ouvert · 2 cellules repoussent » ; jamais « en attente » une fois ouvert', () => {
  const b = bancBras(), service = o => dit(b, relierPose({ vue: bancBras().vue, ...o })).mots.filter(e => e.genre === 'service').map(e => e.texte);
  assert.deepEqual(service({ poussees: 8 }), ['8 cellules sur 14']); assert.deepEqual(service({ poussees: 0 }), ['0 cellule sur 14']);
  assert.deepEqual(service({ manquent: [], tenu: 1 }), ['passage ouvert']);
  assert.deepEqual(service({ manquent: [7, 8], tenu: 1 }), ['passage ouvert · 2 cellules repoussent']); assert.deepEqual(service({ manquent: [7], tenu: 1 }), ['passage ouvert · 1 cellule repousse']);
  // à côté d'un autre Appel qui attend, chacun porte son numéro
  const p = relierPose({ vue: b.vue, manquent: [], tenu: 1 }); p.epingles.push({ numero: 9, x: 30, y: 84, t0: 200 }); p.s1.ordres[1] = [2, 0, 0, 0, 0, 1, 1];
  const mots = dit(b, p).mots.filter(e => e.genre === 'service').map(e => e.texte); assert.deepEqual(mots.sort(), ['1 · passage ouvert', '2 · en attente']);
});

// (vraie page de S1-2c3 ; forme d'avant : la phrase entière 3 s sur la carte aussi, sous le mot de l'épingle qui dit déjà « passage ouvert » : la même chose trois fois à l'écran)
test('164 (f) : le passage ouvert se dit une fois au carnet — « il tient tant que cet Appel y reste » —, la carte n\'a que le mot de l\'épingle ; la feuille le redit, et l\'avancement ; jamais « boucle fermée »', () => {
  const b = bancBras(), p = relierPose({ vue: b.vue, manquent: [], tenu: 1 }), milieu = p.chemin[p.chemin.length >> 1];
  const phrase = 'Passage ouvert : il tient tant que cet Appel y reste';
  const d = dit(b, relierPose({ vue: bancBras().vue, poussees: 13 }), { ...p, evenements: [{ type: 'relie', a1: 5, a2: 1, a3: milieu }] });
  assert.deepEqual(d.mots.filter(e => e.genre === 'paree'), []); assert.deepEqual(d.mots.filter(e => /ouvert/i.test(e.texte)).map(e => e.texte), ['passage ouvert']); assert.deepEqual(d.carnet, [`${phrase}.`]);
  const feuille = o => { const q = bancBras(), t = relierPose({ vue: q.vue, ...o }); q.trame(t); q.clicEn({ x: q.ecran(t.epingles[0].x !== undefined ? [t.epingles[0].x, t.epingles[0].y] : HAUT).x, y: q.ecran([t.epingles[0].x, t.epingles[0].y]).y }); assert.equal(q.etat().feuille?.genre, 'epingle'); const f = modele(q).feuille; return { q, vu: f.vu.map(net), pourquoi: f.pourquoi.map(net), decisions: f.decisions.map(x => x.nom), f }; };
  let f = feuille({ poussees: 8 }); assert.match(f.vu[0], /^Relier : 8 cellules sur 14 · âge /); assert.ok(f.decisions.includes('lever')); assert.ok(!f.decisions.includes('tenir'), 'un Relier tient déjà son passage');
  f = feuille({ manquent: [], tenu: 1 }); assert.match(f.vu[0], /^Relier : passage ouvert · âge /); assert.ok(f.pourquoi.includes(`${phrase}.`), JSON.stringify(f.pourquoi));
  f = feuille({ manquent: [7, 8], tenu: 1 }); assert.match(f.vu[0], /^Relier : passage ouvert · 2 cellules repoussent · âge /);
  for (const t of [...f.vu, ...f.pourquoi, phrase, ...d.carnet]) { assert.doesNotMatch(t, /boucle fermée/i); conforme(t); }
});

test('157 (h), 164 (f) : l\'Appel d\'un Relier se compte et se remplace comme les autres — la question le nomme, [Lever] le rend', () => {
  const b = bancBras(), p = relierPose({ vue: b.vue, manquent: [], tenu: 1 }); b.trame({ ...p, jetons: { libres: 0 } }); b.glisser([52, 46], NU);
  assert.equal(resume(b), 'question'); const q = modele(b).question.epingles.map(e => net(e.texte)); assert.equal(q.length, 1); assert.match(q[0], /^Cible 1 : ton passage/, q[0]);
  b.ctl.bouton('remplacer', 5); assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 5, x: NU[0], y: NU[1] }]);
  const l = bancBras(); l.trame(p); l.clic([p.epingles[0].x, p.epingles[0].y]); l.ctl.bouton('lever'); assert.deepEqual(l.soumis, [{ type: 'rappeler', epingle: 5 }]);
});

test('165 : une Poussée vers un passage ouvert et plein ne pousserait rien — grisée, elle dit pourquoi ; ses cellules qui repoussent, ou un passage qui se pousse, la prennent', () => {
  const cas = o => { const b = bancBras({ monde: { coeurs: [{ x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }] } }), p = relierPose({ vue: b.vue, ...o }); b.trame(p); return { b, p, refus: refusPoussee(b.vue, 5) }; };
  assert.equal(cas({ poussees: 6 }).refus, 0); assert.equal(cas({ manquent: [7], tenu: 1 }).refus, 0);
  const { b, p, refus } = cas({ manquent: [], tenu: 1 }); assert.ok(refus > 0); assert.equal(net(texteRefus(COMMANDES.pousser, refus)), 'Ce passage est déjà ouvert et plein, rien n\'y pousserait.');
  b.clic([p.epingles[0].x, p.epingles[0].y]); const f = modele(b).feuille, d = f.decisions.find(x => x.nom === 'poussee');
  assert.equal(d?.inactif, true); assert.ok(f.pourquoi.map(net).includes('Poussée : ce passage est déjà ouvert et plein, rien n\'y pousserait.'), JSON.stringify(f.pourquoi));
  assert.equal(b.ctl.bouton('poussee'), false); assert.deepEqual([b.lances, b.soumis], [[], []]); assert.match(net(b.ligne()), /^Ce passage est déjà ouvert et plein/);
  assert.equal(refusTenir(b.vue, 5), JAMAIS, 'Tenir n\'a pas de sens sur un passage qui tient');
});

test('165 : la chute d\'un Relier dit sa cause, à sa place et au carnet — un bras mort, plus de chemin libre, trop long — et que l\'Appel est libre', () => {
  const C = CAUSES_RELIER;
  for (const [cause, raison] of [[C.bras, 'un de ses deux bras est mort'], [C.mur, 'plus aucun chemin libre entre tes deux bras'], [C.loin, 'il faudrait plus de 20 cellules pour le refaire']]) {
    const b = bancBras(), p = relierPose({ vue: b.vue, poussees: 6 }), d = dit(b, p, { evenements: [{ type: 'relierTombe', a1: 5, a2: cause, a3: p.chemin[8] }] });
    assert.deepEqual(d.mots.filter(e => e.genre === 'rupture').map(e => [e.texte, e.alerte]), [['Passage perdu ici', true]]);
    assert.deepEqual(d.carnet, [`Passage perdu : ${raison}. Ton Appel est libre.`]); conforme(d.carnet[0]);
  }
});

// ---------------------------------------------------------------- Cœur

test('161 (b), 158 (d) : Cœur armé — la ligne dit le geste et le prix, les cellules que ton cœur atteint s\'éclairent, un toucher ouvre l\'aperçu, [Confirmer] l\'envoie', () => {
  for (const genre of ['souris', 'doigt', 'croix']) {
    const b = bancBras({ genre: genre === 'croix' ? 'souris' : genre }); assert.equal(toile(b).ordres.eclairees, null);
    assert.ok(b.ordre('coeur')); assert.equal(net(TEXTES.aideOrdre(b.etat()).texte), 'Cœur : touche où l\'envoyer, même plus loin que ton corps · 2 S par pas, gratuit s\'il a faim');   // (décision 230 a, lot T3-1) forme d'avant : « touche une cellule éclairée de ton corps »
    // les cellules éclairées sont celles que la commande accepte : tout le corps que le cœur atteint, et (décision 230 a, lot T3-1) d'une autre lueur, le sol qu'un passage y relie : ici, tout ce qui
    // n'est ni un mur, ni une rivale vue. Forme d'avant : « et lui seul », E.n
    const E = toile(b).ordres.eclairees, sien = corpsAtteint(b.vue, 52 * W + 52), enCorps = E.bandes.slice(0, E.nCorps).reduce((n, q, k) => n + (k % 3 === 2 ? q : k % 3 === 1 ? -q : 0), 0); assert.equal(E.n, b.vue.proprio.filter((q, i) => q <= 1 || (q !== 255 && b.vue.revele[i] === 0)).length);
    assert.equal(enCorps, DEUX_BRAS.filter(([x, y]) => sien(y * W + x)).filter((c, k, l) => l.findIndex(d => d[0] === c[0] && d[1] === c[1]) === k).length, genre);
    if (genre === 'souris') { b.survol(HAUT); assert.equal(mot(b), 'Ton cœur ici'); }
    if (genre === 'croix') { mener(b, HAUT); b.touche('Enter'); } else b.clic(HAUT);
    assert.deepEqual([b.lances, b.soumis, resume(b)], [[{ type: 'deplacerCoeur', coeur: 0, x: HAUT[0], y: HAUT[1] }], [], 'apercu + feuille coeur'], genre);
    assert.ok(b.ctl.bouton('confirmer')); assert.deepEqual([b.soumis, resume(b)], [[{ type: 'deplacerCoeur', coeur: 0, x: HAUT[0], y: HAUT[1] }], 'repos'], genre);
  }
});

// (refondu à la tâche S1-2f, décision 186 a : la durée est celle de l'ordre à l'arrivée, et la fiche dit ce que tu as ; formes d'avant :
//  « acte(27, 60, 0) », /27 pas · gratuit, environ 2 min 40/ ; « acte(3, 10, 6000) », /3 pas · 6 S, 3 s/, le deuxième nombre étant le rythme d'un pas)
test('165, 169 (b), 186 (a) : la feuille de l\'aperçu dit le prix, ce que tu as et la durée — « gratuit · environ 2 min 40 », « 6 S, tu en as … · 3 s »', () => {
  const acte = (pas, duree, cout) => { const b = bancBras(); b.ordre('coeur'); b.clic(HAUT); b.trame({ j3: { apercuActe: [COMMANDES.deplacerCoeur, HAUT[1] * W + HAUT[0], pas, 0, 1, duree, cout, 0] } }); return modele(b).feuille.pourquoi.map(net).find(t => /^Déplacement/.test(t)); };
  assert.match(acte(27, 1620, 0), /27 pas · gratuit · environ 2 min 40/); assert.match(acte(3, 30, 6000), /3 pas · 6 S, tu en as \d+ · 3 s/);
});

test('161 (b), 164 (h) : l\'aperçu du Cœur ouvert, sa destination reste marquée sur la carte et nommée, jusqu\'à [Confirmer] ou au refus', () => {
  const b = bancBras(); b.ordre('coeur'); b.clic(HAUT);
  const ouvrir = raison => { b.trame({ j3: { apercuActe: [COMMANDES.deplacerCoeur, HAUT[1] * W + HAUT[0], 12, 9, 1, 10, 24000, raison] } }); return toile(b).ordres; };
  const o = ouvrir(0), p = b.ecran(HAUT);
  assert.deepEqual([o.demande && [o.demande.genre, o.demande.x, o.demande.y], net(o.bulle?.texte), o.bulle?.refus], [['demande', Math.round(p.x), Math.round(p.y)], 'Ton cœur ici', false]);
  assert.equal(o.eclairees, null, 'la destination choisie, les autres cellules s\'éteignent');
  assert.deepEqual([ouvrir(5).demande, toile(b).ordres.bulle], [null, null], 'refusée, elle ne se marque pas');
  ouvrir(0); assert.ok(b.ctl.bouton('confirmer')); b.trame({}); assert.deepEqual([toile(b).ordres.demande, toile(b).ordres.bulle], [null, null]);
});

// (S1-18 ; WCAG 2.1.1) 161 (e) ne donne pas de touche à [Cœur] (C est la croix) : sans elle, aucun bouton du jeu n'étant au Tab, le clavier ne pouvait pas le déplacer
test('161 (e), S1-18 : le Cœur au clavier — C pose la croix sur lui, Entrée ouvre sa feuille, Entrée encore choisit [Déplacer le cœur], les flèches, Entrée, Entrée confirme ; la page des gestes le dit', () => {
  const b = bancBras(); b.touche('KeyC'); b.touche('Enter'); assert.deepEqual([resume(b), b.lances], ['feuille coeur', []]);
  b.touche('Enter'); assert.equal(b.etat().feuille?.cible, 'attente'); assert.ok(toile(b).ordres.eclairees?.n > 0, 'les cellules permises s\'éclairent');
  mener(b, HAUT); b.touche('Enter'); assert.deepEqual(b.lances, [{ type: 'deplacerCoeur', coeur: 0, x: HAUT[0], y: HAUT[1] }]);
  b.touche('Enter'); assert.deepEqual(b.soumis, [{ type: 'deplacerCoeur', coeur: 0, x: HAUT[0], y: HAUT[1] }]);
  // la croix ailleurs : Entrée y donne un toucher, comme avant ; et sans la notion, la feuille du cœur n'a pas ce bouton
  const c = bancBras(); c.touche('KeyC'); c.touche('Enter'); mener(c, [90, 90]); c.touche('Enter'); assert.notEqual(c.etat().feuille?.cible, 'attente');
  const f = bancBras({ notions: TOUT.filter(n => n !== 'deplacerCoeur') }); f.touche('KeyC'); f.touche('Enter'); f.touche('Enter'); assert.deepEqual([f.lances, f.soumis, f.etat().feuille?.cible ?? null], [[], [], null]);
  const aide = Object.fromEntries(aideGestes(TOUT)); assert.match(aide.croix, /Deux fois sur ton cœur : \[Déplacer le cœur\]/); assert.match(aide.relier, /^Relier : touche deux de tes bras/);
  conforme(aide.relier); assert.equal(Object.fromEntries(aideGestes(['appel'])).relier, undefined);
});

// (vraie page de S1-2c3, Premier contact au tic 1502) un Tronc passe sous le cœur : la loupe s'ouvrait sous la croix, et Entrée, encore, la rouvrait sans
// fin ; la croix vise une cellule, sans aimant : rien à grossir. Les autres formes de la cellule restent en puces sur la feuille
test('161 (e), S1-18 : la croix n\'ouvre pas la loupe — un Tronc sous le cœur, Entrée ouvre la feuille du cœur, l\'autre forme en puce ; au doigt aussi, du premier coup', () => {
  const monde = { structures: [{ numero: 2, t: 'tronc', cellules: [[51, 52], [52, 52], [53, 52]] }] };
  // (refondu, lot T2b-17, décisions 240 c et 245 c : le doigt sur son cœur ouvre sa feuille, le Tronc en puce. Forme d'avant : « au doigt, deux formes serrées ouvrent la loupe »)
  const d = bancBras({ monde }); d.clic([52, 52]); assert.deepEqual([d.etat().loupe, resume(d)], [null, 'feuille coeur']); assert.ok(d.etat().feuille.puces.some(q => q.genre === 'structure'));
  const b = bancBras({ monde }); b.touche('KeyC'); b.touche('Enter'); assert.deepEqual([b.etat().loupe, resume(b)], [null, 'feuille coeur']);
  assert.ok(b.etat().feuille.puces.some(q => q.genre === 'structure'), 'le Tronc garde sa puce');
  b.touche('Enter'); assert.equal(b.etat().feuille?.cible, 'attente'); mener(b, HAUT); b.touche('Enter'); b.touche('Enter');
  assert.deepEqual(b.soumis, [{ type: 'deplacerCoeur', coeur: 0, x: HAUT[0], y: HAUT[1] }]);
});

// (vraie page de S1-2c3, Le détour) viser le bras que le scalpel va couper est le geste que l'écran propose : l'anneau et la plaque de l'annonce,
// tracés par-dessus la toile, barraient la bulle (« Trop loin : 38 cellules » illisible)
test('161 (i) : la bulle d\'un ordre visé dans l\'anneau du scalpel se pose au-dessus ou au-dessous de lui et de sa plaque, jamais dessous eux', () => {
  const peinte = (cible, armer) => {
    const b = bancBras(), i = HAUT[1] * W + HAUT[0];
    b.trame({ tic: 300, j2: { ...codeAzur(60, 13), annonces: [[GENRES_ANNONCE.prelevement, 280, 420, 480, 0, ...HAUT, 3, i, i + 1, i + 2, 0]] } });
    armer(b); b.survol(cible);
    const s = scene(b.vue, b.etat(), b.camera, { mesurer: t => 7 * t.length, sortie: {}, u1: true });
    return { B: s.ordres.bulle, Z: s.menaces[0].zone, yVise: s.ordres.yVise };
  };
  const coupent = ({ B, Z }) => Math.abs(B.x - Z.x) < (B.l + Z.l) / 2 && Math.abs(B.y - Z.y) < (B.h + Z.h) / 2;
  for (const armer of [b => b.ordre('coeur'), b => b.ordre('relier'), b => { b.ordre('relier'); b.clic(BAS); }]) {
    const p = peinte(HAUT, armer); assert.ok(p.B !== null); assert.equal(coupent(p), false, JSON.stringify(p));
    assert.ok(Math.abs(p.B.y - p.Z.y) < p.Z.h / 2 + p.B.h + 12, 'elle reste contre lui');
  }
  const loin = peinte(BAS, b => b.ordre('coeur')); assert.equal(coupent(loin), false);
  // (vraie page, Le détour au tic 2500) le second bras visé au bord de la zone : la bulle, poussée contre elle, couvrait le « 2 » et le bout du passage
  for (let k = -10; k <= 10; k++) for (const armer of [b => b.ordre('coeur'), b => { b.ordre('relier'); b.clic(BAS); }]) {
    const p = peinte([HAUT[0], HAUT[1] + k], armer), dy = Math.abs(p.B.y - p.yVise) - p.B.h / 2;
    assert.equal(coupent(p), false, `à ${k}`); assert.ok(dy >= TETE_JALON, `à ${k} : le point visé est à ${dy} px de la bulle`);
  }
});

// (vraie page, Le détour au tic 2500) le premier bras est au-dessus du second : la bulle, au-dessus du point visé, cachait le passage qu'elle nomme
test('161 (b) : la bulle de Relier ne couvre pas le passage — sous le second bras quand le premier est au-dessus, au-dessus sinon', () => {
  for (const [de, a] of [[HAUT, BAS], [BAS, HAUT]]) {
    const b = bancBras(); b.ordre('relier'); b.clic(de); b.survol(a);
    const { bulle: B, chemins } = toile(b).ordres, c = chemins[0], sous = [];
    assert.equal(net(B.texte), 'Relier · 14 cellules');
    for (let k = 0; k < c.n; k++) if (Math.abs(c.xs[k] - B.x) < B.l / 2 && Math.abs(c.ys[k] - B.y) < B.h / 2) sous.push(k);
    assert.deepEqual(sous, [], `de ${de} à ${a} : ${sous.length} cellules sur ${c.n} sous la bulle`);
  }
});

test('161 (b) : les nombres que les mots de Relier et du Cœur disent sont ceux de la règle', () => {
  // (l'écran n'importe pas la logique : architecture.md ; les deux nombres y sont recopiés, comme ceux de textes/ressenti.js)
  assert.ok(net(TEXTES.AIDES.coeur({ prix: 0 })).includes(`${PRIX_PAS_COEUR} S par pas`), TEXTES.AIDES.coeur({ prix: 0 }));
  assert.ok(net(TEXTES.texteRelierRefuse(CAUSES_RELIER.loin, 23)).includes(`23 cellules, ${RELIER_MAX} au plus`));
});

test('161 (b), 164 (h) : hors de ce que ton cœur atteint — un mur, Azur — la cause se dit là où l\'on touche, l\'ordre reste armé', () => {
  // (refondu, décision 230 a, lot T3-1 : le sol et une part détachée se visent, le cœur va au plus près et attend ; un mur, non. Forme d'avant : « [[{}, NU], [{ corps: DETACHES }, HAUT]] », tous deux refusés)
  for (const [monde, c] of [[{}, NU], [{ corps: DETACHES }, HAUT]]) { const b = bancBras({ monde }); b.ordre('coeur'); b.clic(c); assert.deepEqual([b.lances, message(b)], [[{ type: 'deplacerCoeur', coeur: 0, x: c[0], y: c[1] }], null]); }
  for (const c of [[10, 12], [94, 94]]) {
    const b = bancBras({}); assert.equal(b.vue.proprio[c[1] * W + c[0]], 255); b.ordre('coeur'); b.clic(c);
    assert.deepEqual([b.lances, resume(b), message(b), mot(b), b.etat().visee.refus], [[], 'coeur', 'coeurCorps', 'Ton cœur ne va pas ici', true], JSON.stringify(c));
  }
  assert.equal(net(texteGeste({ cle: 'coeurCorps' })), 'Ton cœur ne peut pas aller là : aucun passage n\'y mène.');   // (décision 230 a, lot T3-1) forme d'avant : « Trop loin : ton cœur n'atteint que les cellules éclairées. Touche l'une d'elles. »
  const r = banc(); r.ordre('coeur'); r.clic([78, 70]); assert.deepEqual([r.lances, resume(r), message(r)], [[], 'coeur', 'rivale']); assert.equal(mot(r), 'C\'est Azur : touche une cellule éclairée');
  conforme(texteGeste({ cle: 'coeurCorps' })); conforme(mot(r));
});

test('157 (m) : deux cœurs — Cœur prend celui dont le corps contient la cellule, le plus proche ; jamais le second cœur né d\'une coupe', () => {
  const deux = [{ x: 52, y: 45, tresor: [30, 0, 0], plafond: [60, 0, 0] }, { x: 52, y: 60, tresor: [30, 0, 0], plafond: [60, 0, 0] }];
  for (const [c, rang] of [[HAUT, 0], [BAS, 1]]) { const b = bancBras({ monde: { coeurs: deux } }); b.ordre('coeur'); b.clic(c); assert.equal(b.lances[0]?.coeur, rang, JSON.stringify(c)); }
  const b = bancBras({ monde: { corps: DETACHES, coeurs: [{ x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }, { x: 72, y: 45, tresor: [1, 0, 0], plafond: [60, 0, 0], provisoire: true }] } });
  // (décision 230 a, lot T3-1) le premier cœur y va aussi près qu'il peut. Forme d'avant : « [[], 'coeurCorps'] »
  b.ordre('coeur'); b.clic(HAUT); assert.deepEqual([b.lances, message(b)], [[{ type: 'deplacerCoeur', coeur: 0, x: HAUT[0], y: HAUT[1] }], null]);
});

test('161 (e), (j) : ni « 1 Appel » ni un début de ligne par « · » ne se coupe dans les aides neuves ; [Annuler] reste à la Route ; tous les textes neufs sont du lexique', () => {
  for (const [arme, jalons] of [['relier', []], ['relier', [HAUT]], ['coeur', []]]) {
    const a = TEXTES.aideOrdre({ arme, lame: false, jalons }); assert.equal(a.annuler, false, arme); assert.doesNotMatch(a.texte, / ·/, arme); if (arme === 'relier') assert.match(a.texte, /1\u00a0Appel/); conforme(a.texte);
  }
  for (const t of TEXTES.tousLesTextesDOrdre()) conforme(t);
});
