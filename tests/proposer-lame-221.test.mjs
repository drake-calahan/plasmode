// Décision 221 (b) du J3 (cahier, § 0.103), lot T2b-10 : quand l'écran sait qu'une coupe à portée affame son cœur (« ne mangera plus »), il la propose, et le joueur simulé `ordres` la joue.
// Le trait se cherche sur ce que la trame montre, et rien d'autre : le chemin de ce qui nourrit son cœur (champ 57), les cellules vues d'Azur, où la Lame porte (champ 53), un Appel libre.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b10.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { traitQuiAffame, TRAIT_MIN, CASES_TRAIT } from '../src/interface/coupe-proposee.js';
import { PROPOSITIONS, PAS_PROPOSITION, DUREE_PROPOSITION, REVIENT_LAME, creerPropositions, proposer } from '../src/interface/propositions.js';
import { coupeDuTrait, refusCoupe, surLaLame, traitALaPortee } from '../src/interface/offre.js';
import { TEXTES_PROPOSITIONS } from '../src/interface/textes/ordres.js';
import { filetAvecBulle } from '../src/interface/filet-coeur.js';
import { SIGNE_REPAS } from '../src/interface/premieres.js';
import { creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, versEcranDans } from '../src/interface/camera.js';
import { COULEURS_LAME } from '../src/interface/trace-lame.js';
import { creerPartie, avancerPartie, journal, mondeDe, prendreTrame, rendreTrame, republierTrame } from '../src/jeu/partie.js';
import { lancerFantome, ecrireFantome, annulerFantome } from '../src/jeu/fantome.js';
import { naitre } from '../src/logique/corps.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { vueDe } from './aides/viser-163.mjs';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { suivreEcran, coupeSansLire, REACTION } from '../tools/sondes/suivre-ecran.mjs';

const AZUR = 2, NOTIONS = ['appel', 'coupe', 'morsure'], net = t => (t ?? '').replaceAll('\u00a0', ' ');
/** Premier contact au tic 1 300, où deux flocons nourrissent Azur, le sien (4) et celui du centre (3) ; `vides` : ceux qu'on vide ; `vue` : ce que le joueur voit ; `k` : une cellule du joueur est
 * posée au plus près de la k-ième case du bras, depuis son flocon (null : aucune). */
function scene({ vides = [4], voit = () => true, k = 14, libres = null, pont = null } = {}) {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), m = mondeDe(P); avancerPartie(P, 1300, { auDela: true });
  const L = m.L, coeur = m.organismes[AZUR].etat.coeurs[0].cellule, moi = m.organismes[1], r = moi.revele, lecteur = F.creerLecteur();
  for (let i = 0; i < m.N; i++) if (vides.includes(m.gisement[i])) m.reserve[0][i] = 0;
  const reveler = () => { for (let i = 0; i < m.N; i++) r[i] = voit(i, coeur) ? 1 : 0; };
  const s = { P, m, L, coeur, lire: f => { let t = prendreTrame(P); if (t === null) { republierTrame(P); t = prendreTrame(P); } const v = f(lecteur.lire(t.buffer)); rendreTrame(P, t.buffer); return v; } };
  reveler(); republierTrame(P); s.bras = s.lire(brasDe);
  if (k !== null && s.bras !== undefined) {
    const x = s.bras[k] % L, y = (s.bras[k] / L) | 0; let pose = -1;
    for (let d = 1; d <= 3 && pose < 0; d++) for (let v = -d; v <= d && pose < 0; v++) for (let u = -d; u <= d && pose < 0; u++) { const j = (y + v) * L + x + u; if (m.proprio[j] === 0 && m.mur[j] === 0) pose = j; }
    assert.ok(pose >= 0); naitre(m, moi, pose, 1); s.pose = pose;
  }
  if (pont !== null) pont(s);
  if (libres === 0) for (const j of moi.etat.jetons) { j.etat = 2; j.fin = m.tic + 600; }
  reveler(); republierTrame(P);
  return s;
}
/** Le plus long des chemins de son repas, de son flocon au cœur. */
function brasDe(v) {
  const l = [];
  for (let r = 0; r < F.RF_LIGNES; r++) { const b = r * F.RF_LARGEUR; if (v.repasFlocons[b + F.RF_NUMERO] < 0) continue; const c = []; for (let i = v.repasFlocons[b + F.RF_CELLULE]; ;) { c.push(i); const p = v.repas[i] & F.RP_MASQUE; if (p === F.RP_COEUR) break; i += F.PAS_X[p - 1] + v.W * F.PAS_Y[p - 1]; } l.push(c); }
  return l.sort((a, b) => b.length - a.length)[0];
}
const trait = s => s.lire(v => { const t = traitQuiAffame(v); return t === null ? null : { ...t, coupe: { ...t.coupe }, refus: refusCoupe(v, t.coupe) }; });
/** La phrase que la Lame dit de cette coupe, à l'aperçu. */
function phrase(s, c) { const A = lancerFantome(s.P, c, { mode: 'complet' }); ecrireFantome(s.P, A); const q = s.lire(v => v.repasPhrase[0]); annulerFantome(A); ecrireFantome(s.P, A); return [A.refus, q]; }

test('221 (b) : une coupe à portée après laquelle son cœur ne mange plus : l\'écran la trouve, sur le chemin du repas ; la règle l\'accepte, et la Lame y dit « ne mangera plus »', () => {
  let n = 0;
  for (const k of [6, 14, 22, 30]) {
    const s = scene({ k }), t = trait(s); if (t === null) continue; n++;
    assert.equal(t.refus, 0); assert.equal(t.coupe.type, 'couper'); assert.equal(t.coupe.cible, AZUR); assert.ok(s.bras.includes(t.y * s.L + t.x), `case ${k} : le milieu du trait est sur le chemin`);
    assert.deepEqual(phrase(s, t.coupe), [0, F.PHRASES_LAME.plus], `case ${k}`);
  }
  assert.ok(n >= 3, `${n} traits`);
});
test('221 (b) : rien si un autre flocon le nourrit encore, si la Lame n\'y porte pas, sans Appel libre, son cœur caché, ou s\'il ne mange déjà plus', () => {
  assert.notEqual(trait(scene()), null, 'le témoin');
  assert.equal(trait(scene({ vides: [] })), null, 'il a deux flocons'); assert.equal(trait(scene({ k: null })), null, 'trop loin');
  assert.equal(trait(scene({ libres: 0 })), null, 'sans Appel'); assert.equal(trait(scene({ voit: (i, c) => i !== c })), null, 'caché'); assert.equal(trait(scene({ vides: [3, 4] })), null, 'affamé');
});
/** La case du trait la plus proche de celle du chemin : la lumière se réduit autour d'elle. */
const milieuDe = ({ coupe: c, x, y }) => { let r = null, d = Infinity; for (let k = 0; k <= 40; k++) { const a = Math.round(c.x0 + (c.x1 - c.x0) * k / 40), b = Math.round(c.y0 + (c.y1 - c.y0) * k / 40), e = Math.hypot(a - x, b - y); if (e < d) { d = e; r = { x: a, y: b }; } } return r; };
// (décision 236 c, vu sur quarante et une propositions : treize traits de moins de quatre cases, deux de zéro ; la bulle disait « Coupe ici » et rien n'était dessiné)
test('236 (c) : un trait proposé fait 24 px au moins, prolongé dans son axe tant que la coupe reste la même, dans les deux sens ; s\'il ne peut pas l\'être, rien n\'est proposé', () => {
  assert.equal(TRAIT_MIN, 24); assert.ok(CASES_TRAIT * 3.6 >= TRAIT_MIN - 1e-9, 'à 390 px, toute la carte à l\'écran : 3,6 px la case'); let courts = 0, vus = 0; const long = c => Math.hypot(c.x1 - c.x0, c.y1 - c.y0);
  for (const k of [6, 14, 22, 30]) {
    const s = scene({ k }), sombre = (v, t, garde) => { for (let i = 0; i < v.N; i++) if (Math.hypot(i % v.W - t.x, Math.floor(i / v.W) - t.y) > garde) v.porteeLame[i] = 0; };   // (la lumière réduite autour de la case du chemin : ce que le bord d'un corps donne)
    s.lire(v => {
      const p = traitQuiAffame(v), t = p === null ? null : milieuDe(p); if (t === null) return; vus++;
      for (const garde of [0, 1, 1.5, 2, 3]) for (const echelle of [3.6, 5.73, 8.9]) {
        const Z = v.porteeLame.slice(); sombre(v, t, garde); const q = traitQuiAffame(v, null, echelle);
        if (q !== null) {
          const c = q.coupe, l = long(c); assert.ok(l * echelle >= TRAIT_MIN - 1e-9, `${k}, ${garde}, ${echelle} : ${(l * echelle).toFixed(1)} px`); if (garde <= 1) courts++;
          for (const d of [c, { ...c, x0: c.x1, y0: c.y1, x1: c.x0, y1: c.y0 }]) { const m = traitALaPortee(v, d); assert.ok(surLaLame(m, q.x, q.y), 'la part qui coupe prend le chemin'); assert.equal(refusCoupe(v, d, q.x, q.y), 0); assert.equal(coupeDuTrait(v, d).cible, AZUR); }
        }
        v.porteeLame.set(Z);
      }
      // une autre lumière sur son axe, des deux côtés : prolongé, il couperait là-bas : rien, ou un trait qui n'y va pas
      const Z = v.porteeLame.slice(); sombre(v, t, 0); for (let i = 0; i < v.N; i++) { const d = Math.max(Math.abs(i % v.W - t.x), Math.abs(Math.floor(i / v.W) - t.y)); if (d === 2 || d === 3) v.porteeLame[i] = Z[i] | F.PL_TRAIT; }
      const q = traitQuiAffame(v, null, 3.6); if (q !== null) for (const d of [q.coupe, { ...q.coupe, x0: q.coupe.x1, y0: q.coupe.y1, x1: q.coupe.x0, y1: q.coupe.y0 }]) assert.ok(surLaLame(traitALaPortee(v, d), q.x, q.y)); v.porteeLame.set(Z);
    });
  }
  assert.ok(vus >= 3 && courts >= 6, `${vus} scènes, ${courts} traits courts prolongés`);
});
test('236 (c) : la page donne son échelle : le trait se prolonge quand la carte est petite ; il n\'y a pas de « Coupe ici » sans trait', () => {
  const s = scene(), Q = creerPropositions({ notions: NOTIONS }), t = milieuDe(trait(s)), voir = (tic, etat, echelle) => s.lire(v => { for (let i = 0; i < v.N; i++) if (Math.hypot(i % v.W - t.x, Math.floor(i / v.W) - t.y) > 1) v.porteeLame[i] = 0; v.tic = tic; const ctx = { etat, echelle }; Q.avancer(tic / 10, ctx); Q.trame(v, tic / 10, ctx); return Q.trait(v, etat, echelle); });
  for (const k of [5, 10, 15, 20]) voir(k, {}, 3.6); assert.equal(Q.proposition()?.id, 'lame'); const l = c => Math.hypot(c.x1 - c.x0, c.y1 - c.y0), c = voir(25, {}, 3.6); assert.ok(l(c) * 3.6 >= TRAIT_MIN); const d = voir(40, { lame: true }, 9); assert.ok(l(d) * 9 >= TRAIT_MIN && l(d) < l(c), `${l(c)} puis ${l(d)}`);
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /contexte\.echelle = camera\.echelle/);
});
test('221 (b), 217-2 : le trait ne sort que de ce que l\'écran montre : un détour caché autour de lui n\'y change rien ; vu, il se tait ou en trouve un autre', () => {
  const pont = s => {
    const { m, L, bras } = s, a = bras[7], b = bras[21], az = m.organismes[AZUR], y0 = Math.min((a / L) | 0, (b / L) | 0) - 5, l = [];   // un pont par-dessus la coupe : cinq cases plus haut, d'une case du bras à une autre
    for (const c of [a, b]) for (let y = y0; y < ((c / L) | 0); y++) l.push(y * L + c % L); for (let x = Math.min(a % L, b % L); x <= Math.max(a % L, b % L); x++) l.push(y0 * L + x);
    for (const c of l) if (m.proprio[c] === 0 && m.mur[c] === 0) naitre(m, az, c, 1);
  };
  const sans = scene({ voit: (i, c) => i === c }), cache = trait(scene({ voit: (i, c) => i === c, pont }));
  assert.notEqual(cache, null); assert.deepEqual(cache, trait(sans));
  const s = scene({ pont }), t = trait(s); if (t !== null) assert.deepEqual(phrase(s, t.coupe), [0, F.PHRASES_LAME.plus]);
  assert.notDeepEqual(t, trait(scene()), 'le détour vu compte');
});
test('221 (b) : un flocon que tu n\'as pas vu, mais dont la carte montre le chemin, compte : une coupe qui le laisse ne se propose pas', () => {
  // (la sonde s'y était trompée : le champ 7 ne porte que les flocons révélés, le champ 57 montre tous ceux qui le nourrissent)
  const s = scene({ vides: [], voit: (i, c) => i === c }); assert.equal(s.lire(v => [0, 1].every(r => v.repasFlocons[r * F.RF_LARGEUR] >= 0)), true); assert.equal(trait(s), null);
});
// (refondu, lot T3-5, décision 261 b et f : deux lignes la suivent dans la table, son bit ne bouge pas. Forme d'avant : « à la fin de la table », PROPOSITIONS.at(-1), huit lignes)
test('221 (b) : la proposition : sa case est la Lame, elle bat ; « Coupe ici », ce que ça fait, et son prix ; la huitième de la table', () => {
  const p = PROPOSITIONS[7]; assert.deepEqual([p.id, p.ordre, p.bouton, p.notion, PROPOSITIONS.length], ['lame', 'lame', null, 'coupe', 10]); assert.equal(net(p.texte), 'Coupe ici : son cœur ne mangera plus · 1 Appel'); assert.equal(p.texte, TEXTES_PROPOSITIONS.lame);
  const s = scene(), t = trait(s), q = s.lire(v => proposer(v, {}, { notions: NOTIONS })); assert.deepEqual([q.id, q.ordre, q.x, q.y], ['lame', 'lame', t.x, t.y]);
  assert.equal(s.lire(v => proposer(v, {}, { notions: ['appel', 'morsure'] })), null, 'un lieu sans Lame'); const u = scene({ k: null }); assert.equal(u.lire(v => proposer(v, {}, { notions: NOTIONS })), null);
});
test('221 (b) : elle paraît à la seconde lecture, s\'en va quand la Lame est armée ou que sa cause part ; et revient, une fois sa cause tue, REVIENT_LAME secondes après', () => {
  const s = scene(), u = scene({ k: null }), Q = creerPropositions({ notions: NOTIONS }), lire = (sc, tic, etat = {}) => sc.lire(v => { v.tic = tic; Q.avancer(tic / 10, { etat }); Q.trame(v, tic / 10, { etat }); return Q.proposition()?.id ?? null; });
  let t = 0; const suite = (sc, n, etat) => Array.from({ length: n }, () => lire(sc, t += PAS_PROPOSITION, etat));
  const un = suite(s, 8); assert.ok(un.indexOf('lame') >= 1 && un.indexOf('lame') <= 3, un.join()); assert.equal(lire(s, t += 5, { lame: true }), null, 'la Lame armée, elle a servi'); assert.ok(suite(s, 6).every(x => x === null), 'désarmée, elle ne se redit pas aussitôt');
  suite(u, 4); assert.ok(suite(s, 2 * (REVIENT_LAME - 10)).every(x => x === null), 'avant l\'heure'); assert.ok(suite(s, 40).includes('lame'), 'elle revient');
  const R = creerPropositions({ notions: NOTIONS }); let n = 0, avant = null; for (let k = 1; k <= 2 * (DUREE_PROPOSITION + REVIENT_LAME) + 20; k++) { const id = s.lire(v => { v.tic = PAS_PROPOSITION * k; R.avancer(v.tic / 10, { etat: {} }); R.trame(v, v.tic / 10, { etat: {} }); return R.proposition()?.id ?? null; }); if (id === 'lame' && avant !== 'lame') n++; avant = id; }
  assert.equal(n, 1, 'sa cause jamais tue, une seule fois');
  assert.ok(REVIENT_LAME >= DUREE_PROPOSITION);
});
test('221 (b), 224 (e) : le trait proposé se dessine avec sa bulle, puis reste tant que la Lame est armée ; ni sans l\'une ou l\'autre, ni pendant l\'aperçu d\'une coupe, ni sans trait à trouver', () => {
  const s = scene(), t = trait(s).coupe, u = scene({ k: null }), Q = creerPropositions({ notions: NOTIONS }), voir = (sc, tic, etat) => sc.lire(v => { v.tic = tic; Q.avancer(tic / 10, { etat }); Q.trame(v, tic / 10, { etat }); const c = Q.trait(v, etat); return c === null ? null : [c.x0, c.y0, c.x1, c.y1]; }), T = [t.x0, t.y0, t.x1, t.y1];
  assert.equal(voir(s, 5, {}), null); for (const k of [10, 15, 20]) voir(s, k, {}); assert.equal(Q.proposition()?.id, 'lame'); assert.deepEqual(voir(s, 25, {}), T, 'avec sa bulle');
  assert.deepEqual(voir(s, 30, { lame: true }), T, 'la Lame armée'); assert.equal(Q.proposition(), null); assert.deepEqual(voir(s, 600, { lame: true, ruban: { genre: 'lame' } }), T, 'tant qu\'elle l\'est, sous le doigt aussi');
  assert.equal(voir(s, 605, { lame: true, fantome: { type: 'couper' } }), null, 'l\'aperçu montre la sienne'); assert.equal(voir(s, 610, {}), null, 'désarmée'); assert.equal(voir(u, 620, { lame: true }), null, 'rien à couper');
  const sans = creerPropositions({ notions: ['appel'] }); assert.equal(s.lire(v => sans.trait(v, { lame: true })), null, 'un lieu sans Lame');
});
// (refondu, décision 244 : plein. Forme d'avant : des tirets vifs, que quatre lecteurs sur quatre ont pris pour ceux d'un bras à recoudre)
test('221 (b), 244 : à l\'écran, le trait proposé est plein entre deux barres, du milieu d\'une case au milieu d\'une autre ; la page le lui donne', () => {
  const s = scene(), t = trait(s).coupe, document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, d = { j2: true, u1: true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const camera = creerCamera({ largeur: s.L, hauteur: s.m.H }); redimensionner(camera, 1400, 966, { haut: 0, bas: 0, gauche: 0, droite: 0 }); hud.disposer(1400, 966, d); ecran.disposer(1400, 966, d);
  const image = trait => s.lire(v => { const J2 = role(hud.racine, 'couches-j2').getContext('2d'); J2.appels.length = 0; ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, v, camera, { lentille: 0, lame: false, fantome: null }, { trait }); return J2.appels.map(a => [...a]); });
  assert.equal(image(null).some(a => a[1] === COULEURS_LAME.trait), false); const l = image(t); let tirets = null, vif = false, p = null; const traits = [];
  for (const a of l) { if (a[0] === 'setLineDash') tirets = a[1]; else if (a[0] === '=strokeStyle') vif = a[1] === COULEURS_LAME.trait; else if (a[0] === 'moveTo') p = [a[1], a[2]]; else if (a[0] === 'lineTo' && vif) traits.push({ de: p, a: [a[1], a[2]], tirets: tirets.length > 0 }); }
  const px = (x, y) => { const q = { x: 0, y: 0 }; versEcranDans(camera, x + 0.5, y + 0.5, q); return [q.x, q.y]; }, pres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1;
  assert.equal(traits.length, 3); assert.deepEqual(traits.map(q => q.tirets), [false, false, false]); assert.ok(pres(traits[0].de, px(t.x0, t.y0)) && pres(traits[0].a, px(t.x1, t.y1)));
  for (const [k, bout] of [[1, traits[0].de], [2, traits[0].a]]) assert.ok(pres([(traits[k].de[0] + traits[k].a[0]) / 2, (traits[k].de[1] + traits[k].a[1]) / 2], bout), 'une barre à chaque bout');
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /entreeLentilles\.trait = rencontres \? propositions\.trait\(vue, etat, camera\.echelle\) : null[\s\S]+optionsEcranJ2\.trait = entreeLentilles\.trait;/);
});
test('221 (b) et 218 (b) : le filet se montre avec elle, comme avec sa première fois ; une autre bulle, ou une bulle qui part, ne l\'appelle pas', () => {
  assert.equal(filetAvecBulle({ id: 'lame', partante: false }), true); assert.equal(filetAvecBulle({ id: 'signe-repas', signe: SIGNE_REPAS, partante: false }), true);
  for (const b of [null, { id: 'route', partante: false }, { id: 'signe-mange', signe: SIGNE_REPAS - 1, partante: false }, { id: 'lame', partante: true }, { id: 'signe-repas', signe: SIGNE_REPAS, partante: true }]) assert.equal(filetAvecBulle(b), false);
});
test('221 (b) : qui suit l\'écran la joue, REACTION tics après l\'avoir vue : son cœur ne mange plus', () => {
  const s = scene(), S = suivreEcran('contact', { suit: true }), mange = () => s.lire(v => v.repasFlocons[F.RF_NUMERO] >= 0); let avant = null;
  for (let k = 0; k < 60; k++) { if (avancerPartie(s.P, 1, { auDela: true }) !== 1) break; S.suivre(s.P); s.lire(v => S.voir(v)); const q = S.propositions[0]; if (q?.fait === 'fait' && avant === null) avant = k; if (avant !== null && k > avant + 2) break; }
  assert.deepEqual([S.propositions[0]?.id, S.propositions[0]?.fait], ['lame', 'fait']); assert.ok(S.propositions[0].suivi - S.propositions[0].tic >= REACTION); assert.equal(mange(), false); assert.deepEqual(S.refus, {});
});
test('217-3 (218), le témoin : au même tic que qui suit l\'écran, au même prix, la Lame du même joueur qui ne lit pas l\'annonce ; « proche », en travers, au plus près de son cœur ; « hasard », le même tirage pour la même graine', () => {
  const jouer = aveugle => { const s = scene(), S = suivreEcran('contact', { suit: true, aveugle, graine: 7 }), l = []; for (let k = 0; k < 40 && l.length === 0; k++) { avancerPartie(s.P, 1, { auDela: true }); S.suivre(s.P, []); s.lire(v => S.voir(v)); l.push(...journal(s.P).filter(e => e.commande.type === 'couper').map(e => ({ ...e.commande, tic: e.tic }))); } return [l[0], S.propositions[0]]; };
  const [lit, p] = jouer(null), [proche, q] = jouer('proche'), [hasard] = jouer('hasard'), [encore] = jouer('hasard'), bouts = c => [c.x0, c.y0, c.x1, c.y1];
  assert.equal(p.fait, 'fait'); assert.deepEqual([q.tic, q.suivi, q.fait], [p.tic, p.suivi, 'fait']); assert.deepEqual([proche.tic, hasard.tic], [lit.tic, lit.tic]); assert.deepEqual(bouts(hasard), bouts(encore)); assert.notDeepEqual(bouts(proche), bouts(hasard));
  // sur un bras droit, son cœur en (76, 60), la Lame éclairée de x = 83 à 85 : la plus proche est (83, 60), et le trait va en travers, de haut en bas
  const v = fabrique(); assert.deepEqual(coupeSansLire(v, 'proche'), { type: 'couper', x0: 83, y0: 54, x1: 83, y1: 66, cible: AZUR });
  for (const d of [0.1, 0.4, 0.9]) { const c = coupeSansLire(v, 'hasard', () => d); assert.equal(refusCoupe(v, c), 0); assert.equal(traitALaPortee(v, c), c); }
  v.porteeLame.fill(0); assert.equal(coupeSansLire(v, 'proche'), null, 'hors de portée');
});

test('227, le joueur naïf : dès que son cœur est en vue, qu\'une de ses cellules est à portée et qu\'un Appel est libre, il coupe au plus près de son cœur, sans rien lire de l\'écran ; `coupes` fois au plus, `repit` tics entre deux', () => {
  const jouer = (naif, o = {}, tics = 40) => {
    const s = scene(o), S = suivreEcran('contact', { suit: false, naif }), t0 = s.m.tic, voulue = s.lire(v => coupeSansLire(v, 'proche'));
    for (let k = 0; k < tics; k++) { avancerPartie(s.P, 1, { auDela: true }); S.suivre(s.P, []); s.lire(v => S.voir(v)); }
    return { S, t0, voulue, l: journal(s.P).filter(e => e.commande.type === 'couper' && e.tic >= t0).map(e => ({ ...e.commande, tic: e.tic })) };
  };
  const { S, t0, voulue, l } = jouer({ coupes: 1, repit: 0 }), bouts = c => [c.x0, c.y0, c.x1, c.y1]; assert.equal(l.length, 1, 'une seule'); assert.ok(l[0].tic <= t0 + PAS_PROPOSITION + 1, `dès qu'il le peut : ${l[0].tic - t0} tics`); assert.deepEqual(bouts(l[0]), bouts(voulue));
  assert.deepEqual(S.naives.length, 1); assert.ok(S.propositions.every(p => p.suivi === null), 'il ne suit rien');
  assert.deepEqual(jouer({ coupes: 0, repit: 0 }).l, [], 'pas plus que le lecteur');
  assert.deepEqual(jouer({ coupes: 2, repit: 0 }, { voit: (i, coeur) => i !== coeur }).l, [], 'son cœur caché'); assert.deepEqual(jouer({ coupes: 2, repit: 0 }, { k: null }).l, [], 'rien à portée'); assert.deepEqual(jouer({ coupes: 2, repit: 0 }, { libres: 0 }).l, [], 'aucun Appel libre');
  const deux = jouer({ coupes: 2, repit: 25 }, {}, 60).l; if (deux.length > 1) assert.ok(deux[1].tic - deux[0].tic >= 25);
});

// ---------------------------------------------------------------- ce qui se referme en une naissance n'est pas coupé (217-1 : vraie 98 fois sur 100)
const W = 104, COEUR = [76, 60], BRAS = segment(76, 60, 90, 60), un = ([x, y]) => y * W + x;
/** Azur mange par un bras droit, de (90, 60) à son cœur ; la Lame porte sur trois colonnes, autour de (84, 60). `plus` : d'autres cellules d'elle ; `flocon` : un flocon plein, { x, y, rayon } ; `moi`, `murs` : tes cellules, des murs. */
function fabrique({ plus = [], flocon = null, moi = [], murs = [] } = {}) {
  const l = [...BRAS].reverse(), repas = {}; l.forEach((q, k) => { repas[un(q)] = k === l.length - 1 ? F.RP_COEUR : 2; });   // (le pas vers l'ouest : PAS_X[1], plus un)
  const elle = [...BRAS, ...plus].map(([x, y]) => [x, y, AZUR]), corps = [...goutte(40, 52), ...moi];
  const v = vueDe(descriptionEveil({ corps, etrangers: elle, gisements: flocon === null ? [] : [{ numero: 5, reste: 200, resteInitial: 400, ...flocon }], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300,
    j2: codeAzur(corps.length, elle.length), s1: { vivres: [...COEUR, 200, 1, 0, 0], repas, repasPhrase: F.PHRASES_LAME.rien, repasFlocons: [[4, un(l[0]), -1]] } }));
  v.revele.fill(1); for (const q of murs) v.proprio[un(q)] = F.PROPRIO_MUR; v.porteeLame.fill(0); for (let y = 54; y <= 66; y++) for (let x = 83; x <= 85; x++) v.porteeLame[un([x, y])] |= F.PL_TRAIT; return v;
}
test('221 (b), 217-1 : un flocon à une case de ce qui reste, un bout d\'elle à une case libre, une diagonale que tient une cellule à toi : une naissance les rejoint, l\'écran ne promet rien ; à deux cases de plus, ou fermé par un mur, il promet', () => {
  const dit = o => traitQuiAffame(fabrique(o)) !== null; assert.equal(dit({}), true, 'le témoin');
  const rayon = 2, ras = COEUR[1] - 1 - rayon; assert.deepEqual([dit({ flocon: { x: 78, y: ras, rayon } }), dit({ flocon: { x: 78, y: ras - 2, rayon } })], [false, true], 'un flocon');
  // un second bras contourne la coupe par le haut, jusqu'au bout qui mange ; son pied est à `trou` cases du corps qui reste
  const detour = trou => [...segment(78, 60 - 1 - trou, 78, 50), ...segment(78, 50, 90, 50), ...segment(90, 50, 90, 60)]; assert.deepEqual([dit({ plus: detour(0) }), dit({ plus: detour(1) }), dit({ plus: detour(2) })], [false, false, true], 'un bout d\'elle');
  // le bout qui mange, sous la pénombre : la carte montre son chemin, et un bras d'elle, vu, en est à une case libre
  const ombre = trou => { const v = fabrique({ plus: [...segment(76, 59, 76, 50), ...segment(76, 50, 90, 50), ...segment(90, 50, 90, 60 - 1 - trou)] }); for (let x = 87; x <= 90; x++) { v.proprio[un([x, 60])] = F.PROPRIO_LIBRE; v.revele[un([x, 60])] = 0; } return traitQuiAffame(v) !== null; };
  assert.deepEqual([ombre(1), ombre(3)], [false, true], 'dans l\'ombre');
  // un bras part du cœur en diagonale : la règle le dit coupé de lui tant que ses deux coins sont pris ; tes cellules peuvent mourir, un mur non
  const biais = [...segment(75, 59, 75, 50), ...segment(75, 50, 90, 50), ...segment(90, 50, 90, 60)]; assert.deepEqual([dit({ plus: biais, moi: [[76, 59], [75, 60]] }), dit({ plus: biais, murs: [[76, 59], [75, 60]] })], [false, true], 'une diagonale');
});
// (refondu, décision 236 c : un trait trop court se prolonge dans l'ombre pour se voir. Forme d'avant : toutes ses cases à portée, toujours)
test('221 (b), 236 (c) : le trait proposé coupe d\'un bout à l\'autre : ses cases, lues par demi-pas comme la règle les lit, sont toutes à portée ; ou, prolongé, une seule part éclairée, la même dans les deux sens, prend son chemin', () => {
  const entier = (v, t) => {
    const c = t.coupe, court = traitALaPortee(v, c); if (court === c) return true; const e = traitALaPortee(v, { ...c, x0: c.x1, y0: c.y1, x1: c.x0, y1: c.y0 }), long = q => Math.hypot(q.x1 - q.x0, q.y1 - q.y0);
    return surLaLame(court, t.x, t.y) && surLaLame(e, t.x, t.y) && Math.hypot(e.x0 - court.x1, e.y0 - court.y1) < 1.5 && Math.hypot(e.x1 - court.x0, e.y1 - court.y0) < 1.5 && long(court) < CASES_TRAIT && long(c) < CASES_TRAIT + 2.5;
  };
  for (const k of [6, 10, 14, 18, 22, 26, 30]) { const s = scene({ k }), t = trait(s); if (t !== null) assert.equal(s.lire(v => entier(v, t)), true, `case ${k}`); }
  // un escalier de lumière : ses cases se touchent par les coins, le demi-pas entre deux tombe dans l'ombre
  const v = fabrique(); v.porteeLame.fill(0); for (const q of [[83, 61], [84, 60], [85, 59]]) v.porteeLame[un(q)] = F.PL_TRAIT; const t = traitQuiAffame(v); if (t !== null) assert.ok(entier(v, t));
  // quatre cases éclairées en travers de son bras : le trait de la première à la dernière sort de la lumière en route, celui de deux d'entre elles, non
  const w = fabrique(); w.porteeLame.fill(0); for (const q of [[80, 60], [80, 61], [80, 62], [81, 63]]) w.porteeLame[un(q)] = F.PL_TRAIT; const q = traitQuiAffame(w); assert.notEqual(q, null); assert.ok(entier(w, q));
});
