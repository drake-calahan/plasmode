// Décision 215 (d) du cahier du J3 (§ 0.97), lot T2b-9, à l'écran : toucher l'annonce d'une coupe d'Azur (ses ciseaux) tranche la cellule qui la porte, tout de suite. Quand ta Lame ne le peut
// pas, l'écran dit pourquoi en une ligne, dès l'annonce si aucun Appel n'est libre ; et il dit ce que l'annonce est devenue. La règle : tests/coupe-paree-215.test.mjs.
// Formes d'avant : le toucher ouvrait la feuille de l'annonce, dont la parade était un conseil (« tranche son bras près d'ici ») ; une annonce tombée se jugeait à l'endroit visé (203 d).
// Mutations : tools/sondes/mutations-t2b9.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti, direRessenti } from '../src/interface/ressenti.js';
import { parade } from '../src/interface/parer.js';
import { TETE_EPINGLE } from '../src/interface/selection.js';
import { traitALaPortee } from '../src/interface/offre.js';
import { creerCarnet, avecAnnonces, DUREE_LIGNE } from '../src/interface/carnet.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt, griser } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, G = F.GENRES_INTENTION, net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const q = relever(t); assert.deepEqual(q, [], decrireManques(t, q)); assert.doesNotMatch(t, /—|–/); };
const MOI = [...goutte(52, 52), ...segment(55, 52, 64, 52)], BRAS = segment(66, 52, 84, 52), P = [66, 52], TIC = 300, FIN = 360;
/** Une trame : ton bras jusqu'en (64, 52), celui d'Azur à partir de (66, 52), l'annonce portée par sa cellule `en` ; `cible` négative : elle se tranche (docs/v2/trame.md, champ 24). */
function lire({ tic = TIC, corps = MOI, elle = BRAS, en = P, fin = FIN, cible = -F.JOUEUR, libres = 2, coupes = 0, annonce = true, autres = [], gris = [], s1 = {}, ...o } = {}) {
  const l = F.creerLecteur().lire(trameEveil({ corps, etrangers: elle.map(([x, y]) => [x, y, AZUR]), gisements: [], taches: [], epingles: [], jetons: { libres }, tic, delie: { n: 0, x: 0 },
    j2: { ...codeAzur(corps.length, elle.length), intentionsAutres: [...(annonce ? [[AZUR, G.coupeEtrangere, en[0], en[1], cible, fin]] : []), ...autres] }, s1: { coups: [coupes, 3 * coupes, 0, 0], ...s1 }, ...o }));
  l.revele.fill(1); return griser(l, gris);
}
const VUE = { camera: { cx: 62, cy: 52, echelle: 13.5, palier: 3 } };
const refus = r => net(r.hud().refus?.texte ?? '');
/** Le trait passe-t-il à une cellule et demie de (x, y), le rayon de la Lame ? */
function passe(c, [x, y]) {
  const u = c.x1 - c.x0, v = c.y1 - c.y0, t = Math.max(0, Math.min(1, ((x - c.x0) * u + (y - c.y0) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - c.x0 - t * u, y - c.y0 - t * v) <= 1.5;
}

test('215 (d) : toucher l\'annonce tranche la cellule qui la porte : un ordre, sans aperçu ni feuille', () => {
  const d = doigt(lire(), VUE), r = d.toucher(d.ecran(...P));
  assert.equal(r.soumis.length, 1); const [c] = r.soumis;
  assert.deepEqual([c.type, c.cible, r.lances.length, r.etat.feuille, r.etat.loupe], ['couper', AZUR, 0, null, null]);
  assert.ok(passe(c, P), 'la Lame passe par elle');
  // au doigt, à côté : le même geste ; une annonce qui ne se tranche pas (cible positive), non : sa feuille, comme avant
  const e = doigt(lire(), { ...VUE, genre: 'doigt' }), [x, y] = e.ecran(...P); assert.equal(e.toucher([x, y - 14]).soumis[0]?.type, 'couper');
  const f = doigt(lire({ cible: F.JOUEUR }), VUE), s = f.toucher(f.ecran(...P)); assert.deepEqual([s.soumis.length, s.etat.feuille?.genre], [0, 'epingleRivale']);
});

const SANS_APPEL = 'Aucun Appel libre pour parer.', TROP_LOIN = 'Trop loin pour ta Lame : elle ne va pas jusqu\'à ces ciseaux.', SON_COEUR = 'Son cœur arrête ta Lame ici.';
test('215 (d) : quand ta Lame ne peut pas, l\'écran dit pourquoi en une ligne, et rien ne part : aucun Appel libre, trop loin, son cœur', () => {
  const dit = (v, en = P) => { const d = doigt(v, VUE), r = d.toucher(d.ecran(...en)); assert.deepEqual([r.soumis.length, r.lances.length, r.etat.feuille], [0, 0, null]); return refus(r); };
  assert.equal(dit(lire({ libres: 0 })), SANS_APPEL);
  assert.equal(dit(lire({ en: [76, 52] }), [76, 52]), TROP_LOIN);
  assert.equal(dit(lire({ s1: { vivres: [66, 52, 200, 3, 0, 0] } })), SON_COEUR);
  for (const t of [SANS_APPEL, TROP_LOIN, SON_COEUR]) conforme(t);
});

// (vu sur la vraie page : la coupe tombée depuis cinq secondes, un Appel revenu, et l'écran disait encore « Aucun Appel libre pour parer »)
test('215 (d), 219 (c) : ce refus ne reste que tant qu\'il est vrai : la coupe tombée ou tranchable, il s\'en va ; un autre refus garde ses neuf secondes', () => {
  const suite = (v, apres, en = P) => { const d = doigt(v, VUE), r = d.toucher(d.ecran(...en)), l = [refus(r)]; for (const w of apres) { r.ctl.trame(w); l.push(refus(r)); } return l; };
  const V = { libres: 0 }, a = tic => ({ ...V, tic });
  assert.deepEqual(suite(lire(V), [lire(a(301)), lire(a(340)), lire({ ...a(341), annonce: false })]), [SANS_APPEL, SANS_APPEL, SANS_APPEL, ''], 'la coupe est tombée');
  assert.deepEqual(suite(lire(V), [lire({ tic: 310, libres: 1 })]), [SANS_APPEL, ''], 'un Appel est revenu : la ligne du bas dit le geste');
  assert.deepEqual(suite(lire({ en: [76, 52] }), [lire({ en: [76, 52], tic: 310 }), lire({ tic: 320 })], [76, 52]), [TROP_LOIN, TROP_LOIN, ''], 'à portée maintenant');
  assert.deepEqual(suite(lire(V), [lire({ ...a(310), en: [76, 52] })]), [SANS_APPEL, ''], 'l\'empêchement change : la ligne du bas dit le neuf');
  // la Lame partie, la règle la refuse : cette ligne répond à un ordre donné, elle reste
  const d = doigt(lire(), VUE), r = d.toucher(d.ecran(...P)); assert.equal(r.soumis.length, 1); r.ctl.trame(lire({ tic: 301, evenements: [{ type: 'refus', a1: F.COMMANDES.couper, a2: F.RAISONS.aucunJeton, a3: 0 }] })); const dite = refus(r); assert.notEqual(dite, '');
  r.ctl.trame(lire({ tic: 345, annonce: false })); assert.equal(refus(r), dite); r.ctl.trame(lire({ tic: 391, annonce: false })); assert.equal(refus(r), '');
});

test('215 (d) : le trait des ciseaux, là où ta Lame porte : en travers de son bras, sinon penché, sinon depuis ton corps ; et dans l\'autre sens si son cœur l\'arrêterait avant elle', () => {
  // ta Lame ne porte qu'aux bouts posés sur `cases` (champ 53) ; le trait passe toujours par la cellule qui porte la coupe
  const trait = (cases, o = {}) => { const v = lire(o); if (cases !== null) { v.porteeLame.fill(0); for (const [x, y] of cases) v.porteeLame[y * W + x] = F.PL_BOUT; } const p = parade(v, AZUR, ...P); if (p.commande !== null) assert.ok(passe(p.commande, P)); return p; };
  const bouts = ({ commande: c }) => [[c.x0, c.y0], [c.x1, c.y1]].map(String).sort();
  assert.deepEqual(bouts(trait([[66, 50], [65, 50]])), ['66,50', '66,54'], 'en travers');
  assert.deepEqual(bouts(trait([[65, 50]])), ['65,50', '67,54']); assert.deepEqual(bouts(trait([[64, 52]])), ['64,52', '68,52'], 'le plus penché');
  const loin = trait([[60, 52]], { corps: MOI.filter(([x]) => x <= 60) }); assert.deepEqual([loin.commande.x0, loin.commande.y0, loin.commande.x1, loin.commande.y1], [60, 52, 68, 52], 'depuis ton corps');
  assert.deepEqual([trait([[90, 20]]).commande, trait([[90, 20]]).raison], [null, F.RAISONS.horsTerritoire]);
  // son cœur en (66, 50) : la Lame part de l'autre bout, et prend la cellule avant lui
  const elle = [...BRAS, [66, 50], [66, 51], [66, 53], [66, 54]], sens = h => trait([[66, 50], [66, 54]], { elle, s1: { vivres: [66, h, 200, 3, 0, 0] } }).commande; assert.deepEqual([sens(50).y0, sens(50).y1], [54, 50]); assert.deepEqual([sens(54).y0, sens(54).y1], [50, 54]);
  // le cœur né d'une part coupée d'elle l'arrête aussi, là où tu le vois (champ 58), que le vrai soit vu ailleurs ou caché
  for (const etat of ['ne', 'compte']) for (const vivres of [[84, 52, 200, 3, 0, 0], [-1, -1, 200, 3, 0, 0]]) {
    const second = h => trait([[66, 50], [66, 54]], { elle, s1: { vivres, seconds: [[AZUR, F.ETATS_SECOND[etat], 66, h, 0, 0, 0, 0]] } }).commande; assert.deepEqual([second(50).y0, second(54).y0], [54, 50], etat);
  }
  const promis = trait([[66, 50], [66, 54]], { elle, s1: { seconds: [[AZUR, F.ETATS_SECOND.attend, 66, 50, 900, 5, 1, 0]] } }).commande; assert.equal(promis.y0, trait([[66, 50], [66, 54]], { elle }).commande.y0, 'un cœur qui n\'est pas né n\'arrête rien');
});

test('224 (a, c) : la Lame s\'arrête où s\'arrête sa portée : le trait des ciseaux est celui dont la part éclairée prend la cellule, et c\'est cette part qu\'un cœur arrête ; sans lui, « trop loin »', () => {
  // éclairé case par case, tout le trait (PL_TRAIT) ; la règle coupe la part de suite depuis le départ (coupe.js, bornee)
  const trait = (cases, o = {}) => { const v = lire(o); v.porteeLame.fill(0); for (const [x, y] of cases) v.porteeLame[y * W + x] = F.PL_TRAIT | F.PL_BOUT; const p = parade(v, AZUR, ...P); if (p.commande !== null) assert.ok(passe(traitALaPortee(v, p.commande), P)); return p; };
  const bouts = ({ commande: c }) => [[c.x0, c.y0], [c.x1, c.y1]].map(String).sort();
  assert.deepEqual(bouts(trait([[66, 50], [64, 52], [65, 52]])), ['64,51', '68,53'], 'en travers, elle s\'arrête deux cases avant');
  assert.deepEqual(bouts(trait([[66, 50], [64, 52], [65, 52]], { elle: [...BRAS, [66, 49], [66, 50], [66, 51]] })), ['64,51', '68,53'], 'une autre cellule d\'elle sous la part éclairée ne suffit pas');
  assert.deepEqual([trait([[66, 50]]).commande, trait([[66, 50]]).raison], [null, F.RAISONS.horsTerritoire]);
  const v = lire(); v.porteeLame.fill(0); v.porteeLame[50 * W + 66] = F.PL_TRAIT | F.PL_BOUT; const d = doigt(v, VUE), r = d.toucher(d.ecran(...P)); assert.deepEqual([r.soumis.length, refus(r)], [0, TROP_LOIN]);
  // son cœur en (66, 49), contre le bout dans l'ombre : la part éclairée part après lui
  const elle = [...BRAS, [66, 49], [66, 50], [66, 51]], c = trait([[66, 51], [66, 52], [66, 53], [66, 54]], { elle, s1: { vivres: [66, 49, 200, 3, 0, 0] } }).commande; assert.deepEqual([c.x0, c.y0, c.x1, c.y1], [66, 50, 66, 54]);
});

test('215 (d) : le même toucher quel que soit l\'état ouvert ; une épingle à toi plus près et un ordre armé passent avant ; deux touchers du même instant, une seule Lame', () => {
  const d = doigt(lire(), VUE), p = d.ecran(...P), type = r => r.soumis.map(c => c.type);
  const feuille = d.toucher(p, (ctl, q) => { const m = d.ecran(52, 52); q('bas', m); q('haut', m); assert.ok(ctl.etat().feuille !== null || ctl.etat().loupe !== null, 'une feuille est ouverte'); });
  assert.deepEqual([type(feuille), feuille.etat.feuille], [['couper'], null]);
  const lame = d.toucher(p, ctl => ctl.bouton('lame')); assert.deepEqual([type(lame), lame.etat.lame], [['couper'], false]);
  const apercu = d.toucher(p, (ctl, q) => { const a = d.ecran(80, 52); q('bas', a); q('haut', a); ctl.bouton('morsure'); assert.equal(ctl.etat().fantome?.type, 'mordre'); }); assert.deepEqual([type(apercu), apercu.etat.fantome], [['couper'], null]);
  // une question est là faute d'Appel libre : la ligne le dit, et la question attend toujours sa réponse
  const plein = doigt(lire({ libres: 0, epingles: [{ numero: 3, x: 40, y: 70, t0: 100 }] }), VUE), question = plein.toucher(p, (ctl, q) => { q('bas', plein.ecran(60, 52)); q('bouge', plein.ecran(61, 58)); q('bouge', plein.ecran(62, 62)); q('haut', plein.ecran(62, 62)); assert.ok(ctl.etat().question); });
  assert.deepEqual([type(question), refus(question), question.etat.question?.y], [[], 'Aucun Appel libre pour parer.', 62]);
  const deux = d.toucher(p, (ctl, q) => { q('bas', p); q('haut', p); }); assert.deepEqual(type(deux), ['couper'], 'en pause, le second toucher n\'en prend pas un second');
  // une épingle à toi, dessinée sous le doigt : la sienne s'ouvre ; l'annonce sous le doigt reste l'annonce
  const e = doigt(lire({ epingles: [{ numero: 3, x: 64, y: 52, t0: 100 }] }), VUE), r = e.toucher(e.ecran(64, 52)); assert.deepEqual([type(r), r.etat.feuille?.genre], [[], 'epingle']);
  assert.deepEqual(type(e.toucher(e.ecran(66, 52))), ['couper']);
  // vue de loin, les deux se touchent presque : sous le doigt, la tienne ; elle ne part pas en Lame
  const l = doigt(lire({ epingles: [{ numero: 3, x: 67, y: 51, t0: 100 }] }), { camera: { ...VUE.camera, echelle: 6 } }); assert.deepEqual(type(l.toucher(l.ecran(67, 51))), []);
  // un ordre armé part où on le donne
  const t = d.toucher(p, ctl => { ctl.bouton('ordre', 'tenir'); assert.equal(ctl.etat().arme, 'tenir'); }); assert.ok(!type(t).includes('couper'));
});

test('236 (d) : les ciseaux gagnent à la précision de ce qui vise : à 12 px d\'eux, un doigt pare, même quand une épingle à toi est sous lui ; la souris, elle, ouvre l\'épingle qu\'elle montre', () => {
  // (relevé : 112 parades sur 15 291, à 8 et 12 px, ouvraient la loupe ou la feuille de l'épingle. Forme d'avant : une épingle à toi dessinée plus près passait avant, au doigt aussi)
  const vue = lire({ epingles: [{ numero: 3, x: 67, y: 51, t0: 100 }] }), voir = { camera: { ...VUE.camera, echelle: 6 } }, d = doigt(vue, { ...voir, genre: 'doigt' }), s = doigt(vue, voir), [x, y] = d.ecran(...P), type = r => r.soumis.map(c => c.type);
  for (let k = 0; k < 8; k++) for (const r of [0, 8, 12]) assert.deepEqual(type(d.toucher([x + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4)])), ['couper'], `${r} px, ${k}`);
  assert.deepEqual(type(d.toucher(d.ecran(67, 51))), ['couper'], 'l\'épingle, à 8,5 px des ciseaux');
  assert.deepEqual(type(s.toucher(s.ecran(67, 51))), [], 'à la souris, l\'épingle');
  // sa tête, au-dessus, reste la sienne : sa feuille, ou la loupe qui la montre d'abord
  const [u, v] = d.ecran(67, 51), tete = d.toucher([u, v - TETE_EPINGLE]); assert.deepEqual([type(tete), tete.etat.feuille?.genre ?? tete.etat.loupe?.candidats[0].genre], [[], 'epingle']);
});
test('215 (d) : l\'appui long ouvre la feuille de l\'annonce : sa parade du moment, et [Trancher], qui fait le même geste', () => {
  const lue = (o, en = P) => { const d = doigt(lire(o), { ...VUE, genre: 'doigt' }), r = d.appuyer(d.ecran(...en)); assert.equal(r.etat.feuille?.genre, 'epingleRivale'); return r; };
  const f = r => r.hud().feuille, dits = r => f(r).pourquoi.map(net), b = r => f(r).decisions.find(q => q.nom === 'trancher');
  const r = lue({}); assert.ok(dits(r).includes('Pour la parer : touche les ciseaux, ta Lame tranche la cellule qui la porte. Elle ne recommence pas ici avant 18 s.'), dits(r).join(' | '));
  dits(r).forEach(conforme); assert.equal(b(r).inactif ?? false, false); assert.notEqual(r.ctl.bouton('trancher'), false); assert.deepEqual(r.soumis.map(c => [c.type, c.cible]), [['couper', AZUR]]);
  const sans = lue({ libres: 0 }); assert.ok(dits(sans).includes('Aucun Appel libre pour parer : laisse-la faire, ton corps se referme seul.')); assert.equal(b(sans).inactif, true); sans.ctl.bouton('trancher'); assert.deepEqual(sans.soumis, []);
  const loin = lue({ en: [76, 52] }, [76, 52]); assert.ok(dits(loin).includes('Trop loin pour ta Lame : laisse-la faire, ton corps se referme seul.')); assert.equal(b(loin).inactif, true);
  // une coupe que sa cellule ne porte pas, ou que tu ne vois pas (cible positive) : la parade d'avant (164 d), sans bouton
  const avant = lue({ cible: F.JOUEUR }); assert.ok(dits(avant).some(t => /^Pour la parer : tranche son bras près d'ici/.test(t))); assert.equal(b(avant), undefined);
  for (const x of [sans, loin]) dits(x).forEach(conforme);
});

// ---------------------------------------------------------------- dès l'annonce (décision 219 f : devant elle, dix-huit réponses de lecteurs sur trente-deux envoyaient un Appel, aucune la Lame)

const GESTE = 'Touche les ciseaux : ta Lame la pare', SANS = 'Aucun Appel libre pour parer', LOIN = 'Trop loin pour ta Lame';
// (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s », « Coupe d'Azur parée »
const SE_PARE = `${GESTE}.`, SE_TAIT = 'Aucun Appel libre pour parer.', DE_LOIN = 'Azur te coupe : trop loin pour ta Lame.', tombee = (en = P, genre = G.coupeEtrangere) => ({ type: 'annonceTombee', a1: AZUR, a2: en[1] * W + en[0], a3: genre });
/** Ce que disent la ligne du bas (à chaque trame où elle naît) et la carte (à la dernière). */
const dire = trames => { const r = creerRessenti(), l = []; let carte = []; for (const t of trames) { r.trame(lire(t)); l.push(...r.annonces().filter(a => a.cle === 'coupe').map(a => [t.tic, net(a.texte)])); carte = r.modele.parades.map(p => [p.x, p.y, net(p.texte)]); } return { lignes: l, carte }; }, lignes = t => dire(t).lignes, carte = t => dire(t).carte;
const PAREE_A_330 = [{ tic: 300 }, { tic: 330, elle: BRAS.slice(3), annonce: false, coupes: 1, evenements: [tombee()] }], AUTRE = { tic: 500, fin: 560, coupes: 1 };
test('215 (d), 219 (f) : dès l\'annonce, la ligne du bas dit le geste, ou pourquoi il n\'est pas possible', () => {
  assert.deepEqual(lignes([{ tic: 299, annonce: false }, { tic: 300 }, { tic: 301 }]), [[300, SE_PARE]]);
  assert.deepEqual(lignes([{ tic: 300, libres: 0 }, { tic: 301, libres: 0 }]), [[300, SE_TAIT]]);
  assert.deepEqual(lignes([{ tic: 300, en: [76, 52] }]), [[300, DE_LOIN]]);
  // ce qui change pendant l'annonce se redit, une fois
  assert.deepEqual(lignes([{ tic: 300 }, { tic: 310, libres: 0 }, { tic: 320 }, { tic: 330, libres: 0 }]), [[300, SE_PARE], [310, SE_TAIT]]);
  // une autre annonce : l'empêchement se dit chaque fois ; le geste, jusqu'à ta première parade
  assert.deepEqual(lignes([{ tic: 300, libres: 0 }, { ...AUTRE, libres: 0 }]), [[300, SE_TAIT], [500, SE_TAIT]]); assert.deepEqual(lignes([{ tic: 300 }, AUTRE]), [[300, SE_PARE], [500, SE_PARE]]);
  assert.deepEqual(lignes([...PAREE_A_330, AUTRE]), [[300, SE_PARE]]); assert.deepEqual(lignes([...PAREE_A_330, { ...AUTRE, libres: 0 }]), [[300, SE_PARE], [500, SE_TAIT]]);
  // une partie recommencée ne se souvient pas de cette parade ; une coupe qu'aucune cellule ne porte, ou qui vise une autre souche : rien
  assert.deepEqual(lignes([...PAREE_A_330, { tic: 40, fin: 100 }]), [[300, SE_PARE], [40, SE_PARE]]);
  assert.deepEqual(lignes([{ tic: 300, cible: F.JOUEUR }]), []); assert.deepEqual(lignes([{ tic: 300, cible: -3 }]), []);
  for (const t of [SE_PARE, SE_TAIT, DE_LOIN]) conforme(t);
});

test('215 (d), 219 (f) : la carte le dit aux ciseaux tant que l\'annonce court, et ce mot se touche comme eux', () => {
  assert.deepEqual(carte([{ tic: 300 }, { tic: 340 }]), [[...P, GESTE]]); assert.deepEqual(carte([{ tic: 300 }, { tic: 340, libres: 0 }]), [[...P, SANS]]); assert.deepEqual(carte([{ tic: 300, en: [76, 52] }]), [[76, 52, LOIN]]);
  assert.deepEqual(carte([{ tic: 300 }, { tic: 340, annonce: false }]), []); assert.deepEqual(carte([...PAREE_A_330, AUTRE]), [], 'le geste est su'); assert.deepEqual(carte([...PAREE_A_330, { ...AUTRE, libres: 0 }]), [[...P, SANS]]);
  const d = doigt(lire(), { ...VUE, page: {} }), e = d.scene.ressenti.etiquettes.find(q => net(q.texte) === GESTE); assert.ok(e, d.scene.ressenti.etiquettes.map(q => q.texte).join(' | '));
  assert.ok(Math.hypot(e.x - d.ecran(...P)[0], e.y - d.ecran(...P)[1]) < 120, 'près d\'eux'); assert.deepEqual(d.toucher([e.x + e.l / 2 - 4, e.y]).soumis.map(c => c.type), ['couper']);
  for (const t of [GESTE, SANS, LOIN]) conforme(t);
});

test('215 (d) : au carnet, elle passe devant ce qui s\'y dit, et s\'efface dès qu\'elle n\'est plus vraie ; la phrase qu\'elle a coupée revient', () => {
  const c = avecAnnonces(creerCarnet()), r = creerRessenti(), voir = (o, t) => { direRessenti(r, lire(o), c, t); c.avancer(t); const l = c.ligne(); return l === null || l === undefined ? '' : net(l.texte); };
  c.commencer?.(0); c.annoncer({ cle: 'rupture', texte: 'Un chemin est rompu.' }, 0); c.annoncer({ cle: 'usure', texte: 'Une épingle est usée.' }, 0);
  assert.equal(voir({ tic: 299, annonce: false }, 1), 'Un chemin est rompu.');
  assert.equal(voir({ tic: 300, libres: 0 }, 2), SE_TAIT); assert.equal(voir({ tic: 320, libres: 0 }, 4), SE_TAIT);
  assert.equal(voir({ tic: 330 }, 5), SE_PARE, 'un Appel est revenu : elle se pare');
  assert.equal(voir({ tic: 340, annonce: false }, 6), 'Un chemin est rompu.', 'elle n\'est plus : la phrase coupée revient');
  assert.equal(voir({ tic: 400, annonce: false }, 6 + DUREE_LIGNE), 'Une épingle est usée.');
});

// ---------------------------------------------------------------- ce qu'elle est devenue

const mots = trames => { const r = creerRessenti(); for (const t of trames) r.trame(lire(t)); return r.modele.parees.map(p => [p.x, p.y, net(p.texte)]); };
const PAREE = [[...P, 'Tu as paré Azur']], PERDUE = [[...P, 'Pas de coupe : Azur a perdu ce bout de bras']], RIEN = [[...P, 'Azur n\'a pas coupé']], COURT = BRAS.slice(3);
test('215 (d) : « parée » quand ta Lame a tué la cellule qui la portait, ou l\'a coupée de son cœur ; sans toi, Azur a perdu ce bout de bras', () => {
  const fin = { tic: 330, elle: COURT, annonce: false, evenements: [tombee()] };
  assert.deepEqual(mots([{ tic: 329 }, { ...fin, coupes: 1 }]), PAREE);
  assert.deepEqual(mots([{ tic: 329 }, fin]), PERDUE, 'sans ta Lame : la faim, ta Morsure');
  assert.deepEqual(mots([{ tic: 310 }, { tic: 311, coupes: 1 }, { tic: 329, coupes: 1 }, { ...fin, coupes: 1 }]), PERDUE, 'ta Lame d\'avant n\'y est pour rien');
  // coupée de son cœur plus loin : elle grise au pas suivant (tic ≡ 9)
  const gris = { tic: 339, elle: BRAS.filter(([x]) => x !== 72), gris: [P], annonce: false, evenements: [tombee()] };
  assert.deepEqual(mots([{ tic: 329 }, { tic: 331, coupes: 1 }, { ...gris, coupes: 1 }]), PAREE); assert.deepEqual(mots([{ tic: 310 }, { tic: 311, coupes: 1 }, { tic: 338, coupes: 1 }, { ...gris, coupes: 1 }]), PERDUE);
  // à l'échéance, sa cellule vivante et reliée : la règle l'a refusée ; tranchée au même tic, parée
  assert.deepEqual(mots([{ tic: 359 }, { tic: 360, annonce: false, evenements: [tombee()] }]), RIEN); assert.deepEqual(mots([{ tic: 359 }, { tic: 360, elle: COURT, annonce: false, coupes: 1, evenements: [tombee()] }]), PAREE);
  // un cœur à toi tout près n'y change rien : l'écran sait pourquoi elle est tombée
  assert.deepEqual(mots([{ tic: 329, coeurs: [{ x: 62, y: 52 }] }, { ...fin, coupes: 1, coeurs: [{ x: 62, y: 52 }] }]), PAREE);
  // un reste gris la portait déjà quand elle s'est annoncée : Azur ne vient pas de le perdre, la règle l'a refusée ; mort, il la fait tomber comme un autre
  const reste = { gris: [P] }; assert.deepEqual(mots([{ tic: 300, ...reste }, { tic: 359, ...reste }, { tic: 360, ...reste, annonce: false, evenements: [tombee()] }]), RIEN);
  assert.deepEqual(mots([{ tic: 300, ...reste }, { tic: 329, ...reste }, fin]), PERDUE); assert.deepEqual(mots([{ tic: 300, ...reste }, { tic: 329, ...reste }, { ...fin, coupes: 1 }]), PAREE);
  conforme(PERDUE[0][2]);
});
