// J3, lot T3-5, décision 261 (f) : toucher la case de son propre cœur arrête son ordre. C'est la règle depuis J3-83, et rien ne le disait : un doigt tombé à côté laissait le cœur sur place jusqu'à la fin (cinq parties
// d'automate perdues ainsi, docs/v2/s1/lot-t3-5.md, § 7). L'aperçu le dit avant, une ligne le dit après, « Ton cœur s'arrête ici », et son bouton [Repartir] redonne le même ordre, d'un toucher.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t35.mjs (série F).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerPropositions, proposer, DUREE_PROPOSITION } from '../src/interface/propositions.js';
import { feuilleCoeurActe2 } from '../src/interface/textes/acte2.js';
import { avancerPartie, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { banc, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { lieuDedale } from '../tools/verif-dedale.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('\u2019', '\''), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques?.(t, m)); };
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], LA = [52, 52], CIBLE = [60, 52];
/** Le champ 60 : son ordre en cours vers `cible`, dans son corps ; rien sans elle. */
function trajet(cible, etat = F.ETATS_TRAJET.va) { const l = new Array(F.TJ_LARGEUR).fill(0); if (cible === null) return [l]; l[F.TJ_ETAT] = etat; l[F.TJ_X] = cible[0]; l[F.TJ_Y] = cible[1]; l[F.TJ_PAS] = cible[0] - LA[0]; for (let k = 0; k < l[F.TJ_PAS]; k++) l[F.TJ_PREMIER + Math.floor(k / F.PAS_PAR_ENTIER)] |= F.PAS_X.findIndex((v, a) => v === 1 && F.PAS_Y[a] === 0) << (3 * (k % F.PAS_PAR_ENTIER)); return [l]; }
const page = (o = {}) => banc({ ...o, monde: { corps: CORPS, etrangers: [], epingles: [], jetons: { libres: 3 }, structures: [], s1: { trajets: trajet(CIBLE) }, ...o.monde } });
const TOUCHER = { type: 'deplacerCoeur', coeur: 0, x: LA[0], y: LA[1] }, REPART = { type: 'deplacerCoeur', coeur: 0, x: CIBLE[0], y: CIBLE[1] }, ARRET = { coeur: 0, x: LA[0], y: LA[1], vers: { x: CIBLE[0], y: CIBLE[1] } };
/** Le geste qui l'arrête : [Cœur], sa propre case, [Confirmer]. */
const arreter = b => { assert.ok(b.ordre('coeur')); b.clic(LA); assert.deepEqual(b.lances.at(-1), TOUCHER); assert.ok(b.ctl.bouton('confirmer')); assert.deepEqual(b.soumis.at(-1), TOUCHER); return b; };
const SANS = { s1: { trajets: trajet(null) } };

test('261 (f) : l\'aperçu le dit avant [Confirmer] ; sans ordre en cours, il dit comme avant qu\'il y est déjà', () => {
  const f = (ordre, o = {}) => feuilleCoeurActe2({ tresor: 12, plafond: 150, repu: false, faim: 0, surplus: 3, ordre, apercu: { pas: 0, restants: 0, duree: 1, cout: 0, auDela: 0, coeur: 1, ...o } }), dit = q => net(q.pourquoi.at(-1));
  assert.equal(dit(f(8)), 'Déplacement du cœur 1 : il s\'arrête ici, son ordre s\'efface'); assert.equal(net(f(8).trajet), 'il s\'arrête ici, son ordre s\'efface'); conforme(dit(f(8)));
  assert.equal(dit(f(0)), 'Déplacement du cœur 1 : il y est déjà'); assert.equal(dit(f(8, { auDela: 4 })), 'Déplacement du cœur 1 : il attend ici que ton corps avance : encore 4 pas');
  // la page entière, au geste du joueur
  const b = page(); b.ordre('coeur'); b.clic(LA); b.trame({ j3: { ...codeAzur(CORPS.length, 0).j3, apercuActe: [F.COMMANDES.deplacerCoeur, LA[1] * 104 + LA[0], 0, 0, 1, 1, 0, 0] } });
  const lignes = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707), notions: TOUT }).feuille.pourquoi.map(net); assert.ok(lignes.some(t => /^Déplacement.* : il s'arrête ici, son ordre s'efface$/.test(t)), lignes.join('\n'));
});

test('261 (f) : arrêté, une ligne le dit, sur son cœur, avec [Repartir] ; il redonne le même ordre, d\'un toucher, et la ligne s\'en va', () => {
  const b = arreter(page()); assert.deepEqual(b.etat().arrete, ARRET); assert.equal(resume(b), 'repos');
  assert.equal(proposer(b.vue, b.etat(), { notions: TOUT }), null, 'la commande n\'est pas encore lue : il va toujours');
  b.trame(SANS); const p = proposer(b.vue, b.etat(), { notions: TOUT }); assert.deepEqual([p.id, p.ordre, p.bouton, net(p.texte), p.x, p.y], ['arrete', null, 'repartir', 'Ton cœur s\'arrête ici', ...LA]); conforme(p.texte);
  const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707), notions: TOUT, bulle: { id: p.id, titre: '', texte: p.texte, ordre: null, bouton: p.bouton, numero: 0, partante: false, ancre: { genre: 'monde', x: p.x, y: p.y, place: null } } });
  assert.equal(m.bulle?.bouton, 'repartir'); const n = b.soumis.length;
  assert.ok(b.ctl.bouton('repartir')); assert.deepEqual(b.soumis.slice(n), [REPART]); assert.equal(b.etat().arrete, null); assert.equal(proposer(b.vue, b.etat(), { notions: TOUT }), null);
  assert.equal(b.ctl.bouton('repartir'), false, 'une fois'); assert.equal(b.soumis.length, n + 1);
});

test('261 (f) : rien quand il n\'avait pas d\'ordre, quand il va ailleurs, quand il a quitté cette case ; un autre ordre l\'oublie ; dans un lieu où l\'on ne le déplace pas, rien', () => {
  const sans = arreter(page({ monde: SANS })); assert.equal(sans.etat().arrete, null); assert.equal(sans.ctl.bouton('repartir'), false);
  const b = page(); b.ordre('coeur'); b.clic([63, 52]); b.ctl.bouton('confirmer'); assert.deepEqual([b.soumis.at(-1).x, b.etat().arrete], [63, null]);
  const c = arreter(page()); c.trame({ ...SANS, coeurs: [{ x: 54, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }] }); assert.equal(proposer(c.vue, c.etat(), { notions: TOUT }), null, 'la faim l\'a fait partir');
  const d = arreter(page()); d.trame(SANS); d.ordre('coeur'); d.clic([63, 52]); d.ctl.bouton('confirmer'); assert.equal(d.etat().arrete, null); assert.equal(d.ctl.bouton('repartir'), false);
  const e = arreter(page()); e.trame(SANS); assert.equal(proposer(e.vue, e.etat(), { notions: TOUT.filter(n => n !== 'deplacerCoeur') }), null);
  const g = arreter(page()); g.trame({ ...SANS, coeurs: [] }); assert.equal(proposer(g.vue, g.etat(), { notions: TOUT }), null); assert.equal(g.ctl.bouton('repartir'), false, 'son cœur est mort');
});

test('261 (f) : elle répond à ton geste : elle passe devant un autre conseil et devant un danger, dure six secondes, et se redit à chaque arrêt', () => {
  const P = creerPropositions({ notions: TOUT }); let t = 0; const b = page();
  const lire = (n, o = {}, ctx = {}) => { const v = []; for (let k = 0; k < n; k++) { b.trame(o, null, 5); t += 0.5; P.avancer(t, { etat: b.etat(), ...ctx }); P.trame(b.vue, t, { etat: b.etat(), ...ctx }); v.push(P.proposition()?.id ?? null); } return v; };
  assert.deepEqual(lire(2), [null, null]); arreter(b); assert.deepEqual(lire(1, SANS, { rencontre: true }), ['arrete'], 'dès la première lecture, devant une première rencontre');
  const vus = lire(30, SANS); assert.equal(vus.filter(x => x === 'arrete').length, 2 * DUREE_PROPOSITION - 1); assert.ok(vus.slice(12).every(x => x === null), 'une fois par arrêt');
  b.ctl.bouton('repartir'); assert.deepEqual(lire(4).filter(Boolean), []); arreter(b); assert.equal(lire(1, SANS)[0], 'arrete', 'un second arrêt');
  // [Repartir] la ferme aussitôt
  b.ctl.bouton('repartir'); assert.equal(lire(1)[0], null);
  // un [Tenir] à lever attend : la ligne posée cède à celle qui répond au geste
  const TENIR = { epingles: [{ numero: 4, x: 60, y: 52, t0: -1000, type: F.TYPES_EPINGLE.tenir }] }, Q = creerPropositions({ notions: TOUT }), c = page({ monde: TENIR }); let u = 0;
  const voir = (n, o = {}) => { let id = null; for (let k = 0; k < n; k++) { c.trame(o, null, 5); u += 0.5; Q.avancer(u, { etat: c.etat() }); Q.trame(c.vue, u, { etat: c.etat() }); id = Q.proposition()?.id ?? null; } return id; };
  assert.equal(voir(3), 'lever'); arreter(c); assert.equal(voir(1, SANS), 'arrete');
});

test('261 (f) : au portrait, une phrase à la fois : « Aucun Appel : ton corps attend… » se tait sous une ligne ou un aperçu, au lieu de s\'écrire dessus', () => {
  const ATTEND = [0, 0, 0, 0, 0, 0, 0, 3], b = arreter(page({ monde: { s1: { trajets: trajet(null), budget: ATTEND } } }));
  const dit = (l, h, o = {}) => { const m = modeleHud({ vue: b.vue, etat: { ...b.etat(), ...o.etat }, camera: b.camera, disposition: disposition(l, h, { j2: true, u1: true }), notions: TOUT, bulle: o.bulle ? { id: 'arrete', titre: '', texte: 'Ton cœur s\'arrête ici', ordre: null, bouton: 'repartir', numero: 0, partante: false, ancre: { genre: 'monde', x: 52, y: 52, place: null } } : null }); if (o.bulle) assert.notEqual(m.bulle, null); return m.etatCorps === null ? null : net(m.etatCorps.texte); };
  const PHRASE = 'Aucun Appel : ton corps attend. Touche un endroit pour l\'y envoyer.', APERCU = { etat: { fantome: { commande: TOUCHER } } };
  assert.equal(dit(390, 844), PHRASE); assert.equal(dit(390, 844, { bulle: true }), null, 'sous la ligne'); assert.equal(dit(390, 844, APERCU), null, 'sous un aperçu');
  // plus large, elle a sa place : rien ne change
  assert.equal(dit(823, 707, { bulle: true }), PHRASE);
});

test('261 (f), sur une vraie partie du Dédale : arrêté par un toucher, il ne bouge plus ; [Repartir] lui rend son ordre, le même', () => {
  const lieu = lieuDedale(), P = creerPartie(lieu, { graine: 4602 }), lecteur = F.creerLecteur(), L = mondeDe(P).L, camera = creerCamera({ largeur: L, hauteur: mondeDe(P).H, j2: true }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: L / 2, cy: L / 2, rayon: L / 2 });
  const ctl = creerControle({ camera, notions: lieu.notions, priorite: true, soumettre: c => soumettreJoueur(P, c), lancerFantome() {}, annulerFantome() {} }); let v = null;
  const tics = n => { for (let k = 0; k < n; k++) { avancerPartie(P, 1); evenements(P); const q = prendreTrame(P); if (q !== null) { v = lecteur.lire(q.buffer.slice(0)); rendreTrame(P, q.buffer); ctl.trame(v); } } }, H = () => mondeDe(P).organismes[1].etat.coeurs[0], ici = () => [H().cellule % L, Math.floor(H().cellule / L)];
  let t = 1000; const toucher = ([x, y]) => { const q = versEcran(camera, x + 0.5, y + 0.5); for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += 40; ctl.image(t, 0.04); } };
  tics(60); const loin = [ici()[0] + 6, ici()[1]]; soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: loin[0], y: loin[1] }); tics(2); assert.ok(H().deplacement.actif !== 0, 'son ordre court');
  ctl.bouton('ordre', 'coeur'); toucher(ici()); assert.ok(ctl.bouton('confirmer')); tics(2); assert.equal(H().deplacement.actif, 0, 'arrêté'); assert.deepEqual(ctl.etat().arrete.vers, { x: loin[0], y: loin[1] });
  assert.equal(proposer(v, ctl.etat(), { notions: lieu.notions })?.id, 'arrete'); assert.ok(ctl.bouton('repartir')); tics(2); const D = H().deplacement; assert.ok(D.actif !== 0); assert.deepEqual([D.x, D.y], loin);
});
