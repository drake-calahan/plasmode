// Décisions 182 (b), (c), 191 (b) du cahier du J3 (lot T2b-1a), l'écran de la Poussée : la trame porte son chemin (champ 56), l'aperçu montre celui que la règle
// prendra, cellule par cellule, avec son prix ; pendant la Poussée il se remplit ; un refus dit ce qui bloque et quoi faire, avant de payer.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1a.mjs.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur, empreintePartie } from '../src/jeu/partie.js';
import { lancerFantome, ecrireFantome, annulerFantome } from '../src/jeu/fantome.js';
import { prixCellule } from '../src/logique/poussee.js';
import { modeleHud, disposition, texteFantome, zoneFantome } from '../src/interface/hud.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { ordresDans, tracerOrdres } from '../src/interface/trace-ordres.js';
import { cellulesDePoussee, refusPoussee } from '../src/interface/offre.js';
import { texteRefus, coutPoussee } from '../src/interface/textes/ressenti.js';
import { finir } from './aides/duel.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { banc } from './aides/ordres-s2c1.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { lireLieu } from '../tools/automates/scriptes.mjs';

const W = 104, R = F.RAISONS, { pousser } = F.COMMANDES, net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)];
const COEUR = { x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }, ACTES = ['appel', 'poussee', 'priorite', 'tenir', 'coupe', 'morsure'];
const lire = (o = {}) => F.creerLecteur().lire(trameEveil({ corps: CORPS, coeurs: [COEUR], epingles: [APPEL], jetons: { libres: 1 }, tic: 300, j2: codeAzur(CORPS.length, 0), ...o }));
/** Écrit dans la trame `v` la ligne `ligne` du champ 56 : le chemin `cellules`, dont `faites` sont nées ; un refus et son détail. */
function poser(v, ligne, { cellules = [], faites = 0, raison = 0, detail = 0, epingle = 3 } = {}) {
  const P = v.cheminsPoussee, b = ligne * F.PP_LARGEUR;
  P.fill(0, b, b + F.PP_LARGEUR);
  P[b + F.PP_EPINGLE] = epingle; P[b + F.PP_N] = cellules.length; P[b + F.PP_FAITES] = faites; P[b + F.PP_PRIX] = 1000 * F.PRIX_CELLULE; P[b + F.PP_FIN] = 360; P[b + F.PP_RAISON] = raison; P[b + F.PP_DETAIL] = detail;
  cellules.forEach(([x, y], k) => { P[b + F.PP_PREMIER + k] = y * W + x; });
  return v;
}
const DROIT = segment(67, 52, 74, 52);   // huit cellules devant la tête du bras
const camera = () => { const c = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(c, 1400, 966); poserBoite(c, { cx: 52, cy: 52, rayon: 50 }); return c; };

// ---------------------------------------------------------------- la trame : le champ 56

/** Premier contact, un Appel vers le bas du lieu, un trésor plein, joué `t` tics. */
function contact(t = 300, tresor = 40) {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), m = mondeDe(P), H = m.organismes[1].etat.coeurs[0], c = H.cellule, x = c % m.L, y = (c / m.L) | 0;
  soumettreJoueur(P, { type: 'appeler', x: x < m.L / 2 ? x + 24 : x - 24, y: y < m.H / 2 ? y + 14 : y - 14 });
  avancerPartie(P, t, { auDela: true }); H.tresor[0] = tresor;
  return { P, m, lecteur: F.creerLecteur(), epingle: m.organismes[1].etat.intentions[0].n };
}
const vueDe = (s, lit) => { const t = prendreTrame(s.P), v = lit(s.lecteur.lire(t.buffer)); rendreTrame(s.P, t.buffer); return v; };
const ligneLue = (v, l) => { const b = l * F.PP_LARGEUR, P = v.cheminsPoussee, n = P[b + F.PP_N]; return { epingle: P[b + F.PP_EPINGLE], n, faites: P[b + F.PP_FAITES], prix: P[b + F.PP_PRIX], paye: P[b + F.PP_PAYE], fin: P[b + F.PP_FIN], raison: P[b + F.PP_RAISON], detail: P[b + F.PP_DETAIL], cellules: Array.from(P.subarray(b + F.PP_PREMIER, b + F.PP_PREMIER + n)) }; };
const VIDE = { epingle: 0, n: 0, faites: 0, prix: 0, paye: 0, fin: 0, raison: 0, detail: 0, cellules: [] };

test('182 (c) : le champ 56 porte deux chemins, la Poussée en cours et l\'aperçu ; 240 octets de plus', () => {
  const d = F.disposition(104, 104), p = d.parties.cheminsPoussee;
  // refondu à la réunion de T2b (décision 195 (e), cahier du J3, § 0.77 : `coups` garde le champ 54, `comptes` le 55, `cheminsPoussee` prend 56 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « […], [54, 'Int32', 2, 30, 240]); » et « 79 * 104 * 104 + 18248 + 240 »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « d.champs.at(-1).numero, p.type »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 79 * 104 * 104 + 18460 + 240); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.deepEqual([d.champs.at(-1).numero, p.type, p.lignes, p.largeur, p.octets], [56, 'Int32', 2, 30, 240]); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 79 * 104 * 104 + 18460 + 240); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets ; à la décision 218 (lot T2b-10), 57 après eux : la place se lit depuis le champ 55 (forme d'avant : « d.champs.at(-3).numero »)
  assert.deepEqual([d.champs[d.champs.findIndex(c => c.numero === 55) + 1].numero, p.type, p.lignes, p.largeur, p.octets], [56, 'Int32', 2, 30, 240]);
  assert.equal(p.decalage + p.octets, 79 * 104 * 104 + 18460 + 240);
  assert.equal(F.PP_LARGEUR, F.PP_PREMIER + F.PP_CELLULES);
});

test('182 (c) : l\'aperçu montre le chemin que la règle prend ; pendant la Poussée, la trame le remplit cellule par cellule, et la fin l\'efface', () => {
  const s = contact(), avant = empreintePartie(s.P), c = { type: 'pousser', epingle: s.epingle };
  const A = lancerFantome(s.P, c, { mode: 'complet' }); assert.equal(A.refus, 0); ecrireFantome(s.P, A);
  const vu = vueDe(s, v => ({ cours: ligneLue(v, 0), apercu: ligneLue(v, 1) })), prix = Math.round(1000 * prixCellule(s.m.organismes[1]));
  assert.deepEqual(vu.cours, VIDE); assert.equal(prix, 1000 * F.PRIX_CELLULE, 'l\'écran connaît le prix de la règle');
  assert.ok(vu.apercu.n >= 5, `${vu.apercu.n} cellules`); assert.deepEqual([vu.apercu.epingle, vu.apercu.faites, vu.apercu.prix, vu.apercu.raison], [s.epingle, 0, prix, 0]);
  finir(A); annulerFantome(A); ecrireFantome(s.P, A); assert.deepEqual(vueDe(s, v => ligneLue(v, 1)), VIDE, 'l\'aperçu fermé, son chemin aussi'); assert.equal(empreintePartie(s.P), avant, 'l\'aperçu ne change pas la partie');
  soumettreJoueur(s.P, c);
  const M = s.m, T0 = M.tic; let dernier = -1, plein = false;
  for (let t = 0; t < 62; t++) {
    avancerPartie(s.P, 1, { auDela: true });
    const l = vueDe(s, v => ligneLue(v, 0));
    if (t === 0) { assert.deepEqual(l.cellules, vu.apercu.cellules, 'le chemin de l\'aperçu'); assert.deepEqual([l.epingle, l.fin, l.prix], [s.epingle, T0 + 60, prix]); }
    if (t < 59) {
      assert.ok(l.n > 0 && l.faites >= dernier, `tic ${t}`); dernier = l.faites;
      if (l.faites < l.n) assert.notEqual(M.proprio[l.cellules[l.faites]], 1, `tic ${t} : la suivante n'est pas née`); else plein = true;
      assert.ok(l.paye <= prix * l.faites, `tic ${t} : payé ${l.paye}, ${l.faites} cellules`);
    }
    else assert.deepEqual(l, VIDE, `tic ${t} : la Poussée est finie`);
  }
  assert.ok(plein, 'le chemin s\'est rempli');
});

test('182 (b) : un aperçu refusé porte sa raison et ce qu\'il faut savoir d\'elle (le tic où la plaie se referme, la rivale) ; la Poussée d\'une rivale n\'entre pas au champ 56', () => {
  const s = contact(), { m } = s, o = m.organismes[1], e = o.etat.intentions[0];
  // une plaie sur tout ce qui n'est pas au corps : rien ne naît avant qu'elle se ferme
  for (let i = 0; i < m.N; i++) if (m.mur[i] === 0 && m.proprio[i] === 0) m.cicatrice[i] = m.tic + 200;
  const c = { type: 'pousser', epingle: e.n }, A = lancerFantome(s.P, c, { mode: 'complet' }); ecrireFantome(s.P, A);
  const vu = vueDe(s, v => ({ l: ligneLue(v, 1), raison: v.apercuActe[F.AA_RAISON], code: v.apercuActe[F.AA_CODE] }));
  assert.deepEqual([vu.raison, vu.code, vu.l.raison, vu.l.detail, vu.l.n], [R.plaieFraiche, pousser, R.plaieFraiche, m.tic + 200, 0]);
  annulerFantome(A);
  // la même, soumise : le refus de la trame porte le même détail
  soumettreJoueur(s.P, c); avancerPartie(s.P, 1, { auDela: true });
  const ev = vueDe(s, v => { for (let r = 0; r < F.EV_LIGNES; r++) { const b = r * F.EV_LARGEUR; if (v.evenements[b] === F.EVENEMENTS.refus && v.evenements[b + 1] === pousser) return Array.from(v.evenements.subarray(b + 1, b + 4)); } return null; });
  assert.deepEqual(ev, [pousser, R.plaieFraiche, vu.l.detail]);
  const p = m.etatJ2.poussees[0]; Object.assign(p, { org: 2, coeur: 0, epingle: 1, fin: m.tic + 40, but: 5, n: 3, faites: 0 });
  avancerPartie(s.P, 1, { auDela: true }); assert.deepEqual(vueDe(s, v => ligneLue(v, 0)), VIDE);
});

// ---------------------------------------------------------------- l'écran : le chemin, son prix, le refus

const mesurer = t => 7 * t.length, SANS = { jalons: [], attendus: [] };
/** Les cercles tracés sur une toile, chacun `[plein ou creux, sa couleur, x, y]`. */
function toile() {
  const ronds = [], style = {}; let arcs = [];
  const finir = (genre, cle) => () => { for (const a of arcs) ronds.push([genre, style[cle], ...a]); };
  const ctx = new Proxy({ beginPath: () => { arcs = []; }, arc: (x, y) => { arcs.push([Math.round(x), Math.round(y)]); }, fill: finir('plein', 'fillStyle'), stroke: finir('creux', 'strokeStyle') }, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { style[k] = v; return true; } });
  return { ctx, ronds };
}

test('182 (c) : la carte dessine le chemin de l\'aperçu, une marque par cellule, et son prix au bout ; pendant la Poussée, les cellules nées se remplissent', () => {
  const cam = camera(), ici = ([x, y]) => { const p = versEcran(cam, x + 0.5, y + 0.5); return [Math.round(p.x), Math.round(p.y)]; };
  const apercu = ordresDans({}, poser(lire(), 1, { cellules: DROIT }), { ...SANS, fantome: { type: 'pousser', epingle: 3 } }, cam, mesurer);
  assert.equal(apercu.poussees.length, 1); const a = apercu.poussees[0];
  assert.deepEqual([a.n, a.faites, a.genre], [8, 0, 'apercu']); assert.deepEqual(a.xs.map((x, k) => [Math.round(x), Math.round(a.ys[k])]), DROIT.map(ici));
  assert.equal(net(apercu.bulle.texte), '8 cellules, 6 S'); conforme(apercu.bulle.texte);
  const cours = ordresDans({}, poser(lire(), 0, { cellules: DROIT, faites: 3 }), SANS, cam, mesurer);
  assert.deepEqual(cours.poussees.map(p => [p.n, p.faites, p.genre]), [[8, 3, 'cours']]); assert.equal(cours.bulle, null);
  assert.deepEqual(ordresDans({}, lire(), SANS, cam, mesurer).poussees, [], 'sans Poussée, rien');
  assert.deepEqual(ordresDans({}, poser(lire(), 1, { raison: R.murDevant }), { ...SANS, fantome: { type: 'pousser', epingle: 3 } }, cam, mesurer).poussees, [], 'un refus n\'a pas de chemin');
  for (const [o, pleins] of [[apercu, 0], [cours, 3]]) {
    const t = toile(); tracerOrdres(t.ctx, o, 1);
    const de = genre => t.ronds.filter(r => r[0] === genre && r[1] === '#ffd27a').map(r => r.slice(2));
    assert.deepEqual([de('plein'), de('creux')], [DROIT.slice(0, pleins).map(ici), DROIT.slice(pleins).map(ici)], o.poussees[0].genre);
  }
});

test('182 (c) : le devis dit le prix réel, ses cellules et le temps qu\'elles prennent', () => {
  const dit = (cellules, termes = []) => { const v = poser(lire(), 1, { cellules }); v.pause[1] = 2; v.fantome.fill(0); v.additionFantome.fill(0); termes.forEach((x, k) => { v.additionFantome[k] = x; }); return net(texteFantome(v, { type: 'pousser', epingle: 3 })); };
  assert.equal(dit(DROIT), 'Poussée · 8 cellules en 4 s · Trésor : 6 S de moins\nAppel bloqué 6 s');
  assert.equal(dit(segment(67, 52, 81, 52), [3, -1]), 'Poussée · 15 cellules en 6 s · Trésor : 11 S de moins · Revenu + 3 · Entretien : 1 S de plus\nAppel bloqué 6 s');
  for (const t of [dit(DROIT), dit(segment(67, 52, 81, 52), [3, -1])]) conforme(t);
});

test('182 (a) : la feuille dit le prix d\'une cellule et combien le Trésor en paie ; sous trois cellules, [Poussée] est grise', () => {
  const cout = tresor => cellulesDePoussee(lire({ coeurs: [{ ...COEUR, tresor: [tresor, 0, 0] }] }), 3), dit = tresor => net(coutPoussee(cout(tresor)));
  assert.deepEqual([cout(40), cout(5)], [15, 6]);
  assert.equal(dit(40), 'Poussée : 0,75 S la cellule, 15 cellules au plus.'); assert.equal(dit(5), 'Poussée : 0,75 S la cellule, ton Trésor en paie 6.');
  for (const t of [dit(40), dit(5)]) conforme(t);
  const refus = (tresor, seuil) => refusPoussee(lire({ coeurs: [{ ...COEUR, tresor: [tresor, 0, 0] }] }), 3, seuil);
  assert.deepEqual([refus(5, 5), refus(4.9, 5), refus(2.2, 1), refus(2.25, 1)], [0, R.tresorVide, R.tresorVide, 0], 'à l\'acte II, le seuil du lieu est 1 S : trois cellules en demandent 2,25');
  assert.match(net(texteRefus(pousser, R.tresorVide, 1)), /il faut 3 S/);
});

test('182 (b) et 155 (d) : quand ton bras est déjà à l\'épingle, [Poussée] est grise et dit pourquoi ; deux pas au plus, jamais à travers un mur, jamais pour un reste coupé', () => {
  const refus = (x, y, o = {}, agir = () => {}) => { const v = lire({ epingles: [{ ...APPEL, x, y }], ...o }); agir(v); return refusPoussee(v, 3, 5); };
  // la tête du bras est en (66, 52)
  assert.deepEqual([[66, 52], [67, 53], [68, 52], [68, 54], [68, 50]].map(([x, y]) => refus(x, y)), Array(5).fill(R.brasDejaLa));
  assert.deepEqual([[69, 52], [69, 54], [68, 55]].map(([x, y]) => refus(x, y)), [0, 0, 0], 'trois cellules à faire');
  const mur = v => { for (let y = 49; y <= 55; y++) v.proprio[y * W + 67] = F.PROPRIO_MUR; }; assert.equal(refus(68, 52, {}, mur), 0, 'un mur entre les deux');
  // (vu en partie jouée, Le détour, graine 1, tic 3 779 : l'écran refusait « ton bras y est déjà » sur un bras coupé que la règle rejoint en quatorze cellules. Ce
  // bras n'est pas marqué dans la trame, SAT_LAMBEAU ne l'est que pour une rivale : l'écran suit le corps depuis le cœur. Forme d'avant : la marque posée à la main)
  const coupe = v => { for (const x of [59, 60]) for (let y = 50; y <= 54; y++) v.proprio[y * W + x] = 0; }; assert.equal(refus(68, 52, {}, coupe), 0, 'ces cellules ne tiennent plus au cœur');
  const t = net(texteRefus(pousser, R.brasDejaLa)); assert.equal(t, 'Elle n\'y poussera rien : ton bras y arrive. Vise plus loin.');   // (T2b-4, décision 199 d) forme d'avant : « ton bras y est déjà », à côté de « Ton corps n'est pas encore à cette épingle »
});

test('182 (b) : refusé, l\'aperçu se ferme et la ligne dit ce qui bloque et quoi faire ; une plaie compte son temps, une rivale a son nom', () => {
  const cam = camera(), d = disposition(1400, 966, { j2: true, u1: true }), p = versEcran(cam, 80.5, 52.5);
  function refuse(raison, detail) {
    const soumis = [], ctl = creerControle({ camera: cam, notions: ACTES, priorite: true, soumettre: c => soumis.push(c), lancerFantome: () => {}, annulerFantome: () => {} });
    ctl.trame(lire());
    for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: p.x, y: p.y, t: phase === 'haut' ? 1040 : 1000, genre: 'souris', bouton: 0 }); ctl.image(1050, 0.04); }
    assert.equal(ctl.bouton('poussee'), true); assert.equal(ctl.etat().fantome?.type, 'pousser');
    const dit = (tic, apercu) => {
      const v = poser(lire({ tic, ...(apercu ? { j3: { apercuActe: [pousser, 0, 0, 0, 0, 0, 0, raison] } } : {}) }), 1, apercu ? { raison, detail } : { epingle: 0 }); ctl.trame(v);
      const m = modeleHud({ vue: v, etat: ctl.etat(), camera: cam, disposition: d, notions: ACTES }); assert.equal(m.fantome, null, 'l\'aperçu se ferme'); return net(m.refus.texte);
    };
    const t = dit(301, true); assert.deepEqual(soumis, [], 'rien n\'est soumis'); conforme(t);
    return [t, dit(311, false)];
  }
  const net2 = (raison, detail, texte, suite = texte) => assert.deepEqual(refuse(raison, detail), [texte, suite]);
  net2(R.brasDejaLa, 0, 'Elle n\'y poussera rien : ton bras y arrive. Vise plus loin.');
  net2(R.brasCoupe, 0, 'Elle n\'y poussera rien : ce bras est coupé de ton cœur. Relie-le d\'abord.');
  net2(R.plaieFraiche, 421, 'Elle n\'y poussera rien : une plaie l\'arrête encore 0:12. Attends, ou appelle d\'un autre côté.', 'Elle n\'y poussera rien : une plaie l\'arrête encore 0:11. Attends, ou appelle d\'un autre côté.');
  // (refondu, relecture du 27/12 (249 c) : forme d'avant : « Mords-la ou coupe-la. »)
  net2(R.rivaleDevant, 2, 'Elle n\'y poussera rien : son chemin bute sur Azur. Touche-la, puis [Morsure], ou coupe-la avec [Lame].');   // (troisième réunion de T2b, 205 ; forme d'avant : « Azur lui barre le passage », faux d'un bras qui la contourne)
  net2(R.murDevant, 0, 'Elle n\'y poussera rien : un mur l\'arrête. Appelle au coin du mur, puis derrière.');
  net2(R.brasSeRetracte, 0, 'Elle n\'y poussera rien : le bras qui y mène se rétracte. Attends qu\'il soit parti.');   // (réunion de T2b-1b et de T2b-1a, § 0.83 du cahier)
  for (const raison of [R.plaieFraiche, R.rivaleDevant]) { const t = texteRefus(pousser, raison); assert.doesNotMatch(t, /NaN|undefined|0:00/); conforme(t); }   // sans son détail
});

// (vu sur la vraie page, à 1400 et à 823 : la feuille garde l'épingle au-dessus d'elle, mais la bande de l'aperçu se pose encore au-dessus de la feuille : elle couvrait l'épingle et le bout du chemin)
test('182 (c) : au paysage, l\'aperçu de la Poussée laisse voir l\'épingle : la vue monte de la bande qui se pose sur la feuille', () => {
  const PIN = [60, 88];
  for (const [largeur, hauteur] of [[1400, 966], [823, 707]]) {
    const b = banc({ largeur, hauteur, monde: { epingles: [{ numero: 3, x: PIN[0], y: PIN[1], t0: 100 }] } }), d = disposition(largeur, hauteur, { j2: true, u1: true });
    b.clic(PIN); assert.equal(b.etat().feuille?.genre, 'epingle'); b.attendre(1000);
    assert.ok(b.ctl.bouton('poussee')); for (let k = 0; k < 20; k++) b.attendre(100);
    d.bandeFantome = 63; const bande = zoneFantome(d, {}), y = b.ecran(PIN).y;
    assert.ok(y < bande.y, `${largeur} × ${hauteur} : l'épingle à ${Math.round(y)}, la bande à ${Math.round(bande.y)}`);
  }
});
