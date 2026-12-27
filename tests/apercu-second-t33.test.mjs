// Lot T3-3, 6 (décision 242 b) : l'aperçu de la Lame annonce le second cœur qui va naître. Le joueur coupait un bras, chez Azur ou chez lui, et n'apprenait qu'après qu'un second cœur y naîtrait. L'aperçu joue
// déjà la coupe pendant un pouls ; quand la règle promet un cœur à la part détachée, il continue derrière sa première ligne jusqu'à la naissance, et ne l'annonce que s'il l'a vue (docs/v2/s1/lot-t3-3.md, § 6).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t33.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, evenements, instantanePartie, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur } from '../src/jeu/partie.js';
import { annulerFantome, avancerFantome, ecrireFantome, FANTOME, lancerFantome } from '../src/jeu/fantome.js';
import { AA_CODE, AA_LARGEUR, COMMANDES, creerLecteur } from '../src/interface/lecteur-trame.js';
import { texteFantome } from '../src/interface/hud.js';
import { secondPromis } from '../src/interface/textes/ressenti.js';
import { decrireManques, relever } from './aides/lexique.mjs';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { partieEcranJ2 } from '../tools/arene-ecran.mjs';
import { joueurDePlan } from '../tools/sondes/plans-contact.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); }, MOI = 1, AZUR = 2, SECOND = /second cœur/;
const lire = (p, F, c) => { ecrireFantome(p, F); const t = prendreTrame(p), v = creerLecteur().lire(t.buffer), r = { A: [...v.apercuActe], l: net(texteFantome(v, c)).split('\n').filter(x => SECOND.test(x)), bits: [...v.fantome], addition: [...v.additionFantome] }; rendreTrame(p, t.buffer); return r; };
/** L'aperçu de cette coupe : au bout du pouls (`tot`), puis fini. */
function apercu(p, c) {
  const F = lancerFantome(p, c), debut = lire(p, F, c); while (!F.fini) avancerFantome(F, 0); const tot = { ...lire(p, F, c), joues: F.joues, suite: F.suite }; let n = 0;
  while (F.suite) { avancerFantome(F, 0); assert.ok(++n < 300, 'la suite finit'); } const r = { refus: F.refus, promis: F.promis, debut, tot, fin: lire(p, F, c), joues: F.joues }; annulerFantome(F); assert.deepEqual(lire(p, F, c).A, Array(AA_LARGEUR).fill(0), 'annulé, plus rien'); return r;
}
/** Ce que le jeu fait de cette coupe, sans un autre geste : dans combien de tics un second cœur naît chez `org` (null : aucun). */
function jeu(p, c, org, duree = 260) { soumettreJoueur(p, c); for (let t = 0; t < duree; t++) { avancerPartie(p, 1); if (evenements(p).some(e => e.type === 'coeurProvisoire' && e.org === org)) return t; } return null; }

test('T3-3, 6 : dans ton corps, au dédale : l\'aperçu annonce un second cœur, et son heure, quand la coupe en fait naître un, et se tait quand elle n\'en fait naître aucun', () => {
  let ph = null; jouerScripte('dedale', { graine: 3862, duree: 1801, suivre: Q => { if (mondeDe(Q).tic === 1800) ph = instantanePartie(Q); } });
  const neuve = () => restaurerPartie(lireLieu('dedale'), structuredClone(ph)), p = neuve(), m = mondeDe(p), o = m.organismes[MOI], L = m.L, compte = { dits: 0, tus: 0 };
  for (let a = 0; a < o.n && compte.dits + compte.tus < 12; a += 9) {
    const i = o.liste[a], x = i % L, y = (i - i % L) / L, c = { type: 'couper', cible: MOI, x0: x - 2, y0: y, x1: x + 2, y1: y }, r = apercu(p, c); if (r.refus !== 0) continue;
    const vrai = jeu(neuve(), c, MOI);
    assert.deepEqual(r.debut.l, [], 'pas encore'); assert.deepEqual(r.tot.l, [], 'ni au bout du pouls'); assert.equal(r.tot.joues, FANTOME.tics); assert.deepEqual([r.fin.bits, r.fin.addition], [r.tot.bits, r.tot.addition], 'le reste de l\'aperçu ne bouge pas');
    if (vrai === null) { compte.tus++; assert.deepEqual(r.fin.l, [], `${x}, ${y}`); assert.deepEqual(r.fin.A, Array(AA_LARGEUR).fill(0)); if (r.promis === 0) assert.equal(r.tot.suite, false, 'rien à attendre'); continue; }
    compte.dits++; assert.deepEqual(r.fin.A, [COMMANDES.couper, MOI, vrai, 0, 0, 0, 0, 0], `${x}, ${y}`); assert.deepEqual(r.fin.l, [`Dans ${Math.round(vrai / 10)} s, ton second cœur naît dans la part coupée`]);
  }
  assert.ok(compte.dits >= 4 && compte.tus >= 4, JSON.stringify(compte)); assert.equal(m.tic, mondeDe(neuve()).tic, 'la partie n\'a pas bougé');
});
test('T3-3, 6 : promis au bout du pouls, puis pas né : rien ne s\'annonce ; et une naissance que l\'aperçu local taisait, φ figé hors de sa région, s\'annonce', () => {
  const photoDe = (graine, tic) => { let r = null; partieEcranJ2('dedale', graine, { duree: tic + 1, suivre: Q => { if (mondeDe(Q).tic === tic) r = instantanePartie(Q); } }); return () => restaurerPartie(lireLieu('dedale'), structuredClone(r)); };
  const A = photoDe(3854, 1010), a = { type: 'couper', cible: MOI, x0: 65, y0: 65, x1: 67, y1: 67 }, r = apercu(A(), a); assert.ok(r.promis > 0 && r.tot.suite, 'promis'); assert.equal(jeu(A(), a, MOI), null, 'aucun ne naît'); assert.deepEqual(r.fin.l, []); assert.deepEqual(r.fin.A, Array(AA_LARGEUR).fill(0));
  const B = photoDe(3848, 3010), b = { type: 'couper', cible: MOI, x0: 32, y0: 60, x1: 34, y1: 58 }, q = apercu(B(), b), vrai = jeu(B(), b, MOI); assert.equal(typeof vrai, 'number'); assert.equal(q.fin.A[2], vrai); assert.equal(q.fin.l.length, 1);
});
let photo = null;
const contact = () => { if (photo === null) partieEcranJ2('contact', 3861, { decider: joueurDePlan('assaut'), duree: 2211, suivre: Q => { if (mondeDe(Q).tic === 2210) photo = instantanePartie(Q); } }); return restaurerPartie(lireLieu('contact'), structuredClone(photo)); };
const NAIT = { type: 'couper', cible: AZUR, x0: 73, y0: 54, x1: 73, y1: 58 }, TOUCHEE = { type: 'couper', cible: AZUR, x0: 72, y0: 56, x1: 76, y1: 56 };
test('T3-3, 6 : chez Azur : le second cœur et son heure ; la part que tu touches n\'en fait aucun tant que tu y es, et l\'aperçu le dit ; ce que tu ne vois pas, ou qu\'une autre rivale touche, ne promet rien', () => {
  const a = apercu(contact(), NAIT), vrai = jeu(contact(), NAIT, AZUR); assert.equal(typeof vrai, 'number'); assert.deepEqual(a.fin.A, [COMMANDES.couper, AZUR, vrai, 0, 0, 0, 0, 0]);
  assert.deepEqual(a.tot.l, []); assert.deepEqual(a.fin.l, [`Dans ${Math.round(vrai / 10)} s, un second cœur d'Azur naît dans la part coupée`]); assert.equal(a.joues, vrai + 1);
  const b = apercu(contact(), TOUCHEE); assert.equal(b.fin.A[AA_CODE], COMMANDES.couper); assert.equal(b.fin.A[3], 1); assert.deepEqual(b.fin.l, ['Part coupée : tu bloques son second cœur tant que tu la touches']); assert.equal(b.tot.suite, false); assert.deepEqual(b.tot.l, b.fin.l, 'dès le pouls'); assert.equal(jeu(contact(), TOUCHEE, AZUR, vrai + 1), null, 'et le jeu tient parole');
  // la même coupe, au dernier tic du pouls : la part entière dans l'ombre ; puis une part à qui le contact vient de rendre son attente, et rien du joueur contre elle
  const dernier = (c, faire) => { const p = contact(), F = lancerFantome(p, c); while (F.temoin + F.joues < 2 * FANTOME.tics - 1) avancerFantome(F, 0); faire(F.jumelle.monde); while (!F.fini || F.suite) avancerFantome(F, 1000); const r = lire(p, F, c); annulerFantome(F); return r; };
  assert.deepEqual(dernier(NAIT, () => {}).l, a.fin.l); const muet = Array(AA_LARGEUR).fill(0);
  const cacher = m => { const R = m.organismes[MOI].revele; for (let i = 0; i < m.N; i++) if (m.proprio[i] === AZUR && m.tDelie[i] >= 0) R[i] = 0; }; assert.deepEqual(dernier(NAIT, cacher).A, muet, 'dans l\'ombre');
  const autre = m => { const o = m.organismes[AZUR]; for (let k = 0; k < o.n; k++) if (m.tDelie[o.liste[k]] >= 0) m.tDelie[o.liste[k]] = m.tic - 1; }; assert.deepEqual(dernier(NAIT, autre).A, muet, 'une autre la touche');
});
test('T3-3, 6 : la ligne, bord par bord : en calcul, une coupe qui ne promet rien, chez toi, chez Azur, chez Carmin, l\'arrondi, un autre acte', () => {
  const vue = (A, pret = 2) => ({ tic: 0, N: 0, proprio: [], fantome: [], additionFantome: new Float32Array(8), pause: [0, pret, 1000, A[0]], repasPhrase: [0], organismes: null, apercuActe: Int32Array.from(A) });
  const c = { type: 'couper', cible: MOI }, dit = (A, pret, q = c) => net(texteFantome(vue(A, pret), q)).split('\n').filter(x => SECOND.test(x)), K = COMMANDES.couper;
  assert.deepEqual(dit([K, MOI, 189, 0, 0, 0, 0, 0]), ['Dans 19 s, ton second cœur naît dans la part coupée']); assert.deepEqual(dit([K, MOI, 184, 0, 0, 0, 0, 0]), ['Dans 18 s, ton second cœur naît dans la part coupée']);
  assert.deepEqual(dit([K, MOI, 189, 0, 0, 0, 0, 0], 1), [], 'en calcul'); assert.deepEqual(dit([K, MOI, 0, 0, 0, 0, 0, 0]), []); assert.deepEqual(dit([0, 0, 0, 0, 0, 0, 0, 0]), []); assert.deepEqual(dit([COMMANDES.mordre, 2, 189, 0, 0, 0, 0, 0]), [], 'le champ d\'un autre acte');
  assert.equal(net(secondPromis(1, 18)), 'Dans 18 s, un second cœur d\'Azur naît dans la part coupée'); for (const t of [secondPromis(0, 18), secondPromis(1, 18), secondPromis(2, 18), secondPromis(1, 18, true)]) conforme(t);
});
