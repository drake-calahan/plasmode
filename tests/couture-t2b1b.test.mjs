// Lot T2b-1b, point 4 (décisions 190 et 191 c du cahier du J3) : un Appel posé sur la croix d'une rupture recoud. Le sixième joueur neuf a touché deux
// fois le trou que le scalpel venait d'ouvrir (Le détour, graine 31, tics 3664 et 3794) : l'Appel y envoyait un seul bras, et le trou restait.
// - la croix « Rompu ici », et le trou devant un bras arrivé, trouvent les deux bras de part et d'autre (src/interface/couture.js) et demandent à
//   l'aperçu de Relier si un passage les joint ;
// - un toucher ouvre une feuille : le passage tracé, ses cellules, son prix, [Relier] et [Appel ici] ; un glisser montre le passage et le pose ;
// - si Relier ne peut pas, l'Appel ordinaire part, comme avant, et l'écran dit pourquoi le trou restera ;
// - une épingle, un cœur, une rivale sous le doigt passent avant la croix ; un lieu sans Relier garde l'Appel.
// Forme d'avant (172 b, 2) : « Un mot qui n'ouvre rien (« Rompu ici », « il reste un trou ») n'avale pas un ordre : le toucher va à ce qui est dessous ».
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerLecteur, CAUSES_RELIER } from '../src/interface/lecteur-trame.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { versEcran } from '../src/interface/camera.js';
import { texteCoutureRefusee } from '../src/interface/textes/ordres.js';
import { echelleEcran } from '../src/interface/echelle.js';
import { apercuRelier } from '../src/interface/relier.js';
import { couture } from '../src/interface/couture.js';
import { lireLieu } from './aides/s1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { banc, resume, TOUT } from './aides/ordres-s2c1.mjs';

const W = 104, net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const TAILLES = [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt']];
/** Une boucle ouverte : le bras du haut fait le tour et revient en (70, 58), celui du bas s'arrête en (64, 58) ; cinq cellules libres, la croix au milieu. */
const HAUT = [...segment(55, 50, 80, 50), ...segment(80, 51, 80, 58), ...segment(70, 58, 79, 58)], AU_LOIN = [...segment(70, 58, 80, 58), ...segment(80, 50, 80, 57)], BAS = [...segment(55, 54, 64, 54), ...segment(64, 55, 64, 58)];
const BOUCLE = [...goutte(52, 52), ...HAUT, ...BAS], ROMPU = [...goutte(52, 52), ...BAS, ...AU_LOIN], CROIX = [67, 58], PASSAGE = [[70, 58], [69, 58], [68, 58], [67, 58], [66, 58], [65, 58], [64, 58]];
const MUR = segment(66, 51, 66, 72).map(([x, y]) => [x, y, 255]);
const coupure = ([x, y]) => [{ type: 'rupture', a1: 1, a2: y * W + x, a3: 4 }];
const deux = p => [p.a, p.b].sort((a, b) => a[0] - b[0]);
/** Le banc des gestes : le bras se rompt à la croix (l'écran n'en montre une que si une part de cinq cellules s'en détache, 190 e), le trou s'élargit, et la croix
 * est posée comme la page la pose. */
function scene({ corps = ROMPU, monde = {}, croix = CROIX, notions = TOUT, ...plus } = {}) {
  const b = banc({ notions, monde: { corps, structures: [], epingles: [], ...monde }, ...plus }), r = creerRessenti(), e = plus.largeur ? echelleEcran(plus.largeur, plus.hauteur) : 1;
  b.poser = (o = {}) => {
    b.trame({ corps, structures: [], epingles: [], ...monde, ...o }); r.trame(b.vue);
    b.toile = placerRessenti(r.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length, echelle: e }); b.ctl.etiquettes(null, { ressenti: b.toile }, null);
    return b;
  };
  b.poser(); b.poser({ corps: [...ROMPU, ...PASSAGE.slice(1, -1).filter(([x]) => x !== croix[0])], etrangers: [], evenements: coupure(croix) }); assert.equal(r.modele.ruptures.length, 1); b.poser();
  b.feuille = (l = plus.largeur ?? 823, h = plus.hauteur ?? 707) => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(l, h, { j2: true, u1: true }), notions }).feuille;
  return b;
}

test('T2b-1b, 4 : la couture trouve les deux bras de part et d\'autre de la croix, et le passage est celui de Relier', () => {
  const b = scene({ corps: BOUCLE }), c = couture(b.vue, ...CROIX);
  assert.deepEqual([c.x, c.y, c.refus, c.cellules], [...CROIX, null, 5]); assert.deepEqual(deux(c), [[64, 58], [70, 58]]);
  assert.deepEqual(c.chemin.map(i => [i % W, Math.floor(i / W)]).sort((p, q) => q[0] - p[0]), PASSAGE); assert.deepEqual(apercuRelier(b.vue, c.a, c.b).chemin, c.chemin);
  // une cellule seule au milieu du trou n'est pas un bras : la même paire
  const seule = scene({ corps: [...ROMPU, [67, 61]] }), d = couture(seule.vue, ...CROIX); assert.deepEqual(deux(d), [[64, 58], [70, 58]]);
  const eclat = scene({ corps: [...ROMPU, [67, 60], [67, 61]] }), f = couture(eclat.vue, ...CROIX); assert.deepEqual(deux(f), [[64, 58], [70, 58]], 'un éclat de deux cellules non plus');
  // une part détachée de cinq cellules en est un, plus proche que le bras du haut
  const part = couture(scene({ corps: [...goutte(52, 52), ...BAS, ...segment(69, 58, 74, 58)] }).vue, ...CROIX); assert.deepEqual([deux(part), part.refus], [[[64, 58], [69, 58]], null]);
});

test('T2b-1b, 4 : un seul bras près de la croix, rien à joindre ; un mur entre les deux, la cause de Relier', () => {
  assert.equal(couture(scene({ corps: [...goutte(52, 52), ...BAS] }).vue, ...CROIX), null);
  // le mur part du dessous de la boucle : le passage le contourne, trop long pour Relier
  const mur = scene({ corps: BOUCLE, monde: { etrangers: MUR } }), c = couture(mur.vue, ...CROIX);
  assert.equal(c.refus.cause, CAUSES_RELIER.loin); assert.ok(c.cellules > 20); assert.deepEqual(deux(c), [[64, 58], [70, 58]]);
  // un mur si long que le corps fait un plus court chemin que le passage : pour Relier, les deux bras sont déjà reliés
  const long = scene({ corps: BOUCLE, monde: { etrangers: segment(66, 51, 66, 95).map(([x, y]) => [x, y, 255]) } }); assert.equal(couture(long.vue, ...CROIX).refus.cause, CAUSES_RELIER.pres);
});

test('T2b-1b, 4 : la croix d\'une coupure du corps et le trou devant un bras portent une couture ; la croix d\'une rivale morte, non', () => {
  const b = scene(), p = versEcran(b.camera, 67.5, 58.5);
  assert.deepEqual(b.toile.coutures.map(k => [k.x, k.y, Math.round(k.px), Math.round(k.py)]), [[67, 58, Math.round(p.x), Math.round(p.y)]]);
  const r = creerRessenti(); r.trame(b.vue); r.modele.ruptures.length = 0; r.modele.ruptures.push({ x: 40, y: 40, texte: 'Azur est morte', t0: b.vue.tic });
  const s = placerRessenti(r.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length });
  assert.equal(s.croix.length, 1); assert.deepEqual(s.coutures, []);
  r.modele.ruptures.length = 0; r.modele.trous.push({ x0: 64, y0: 58, x1: 70, y1: 58, x: 67, y: 58, n: 5, texte: 'il reste un trou de 5 cellules', t0: b.vue.tic });
  assert.deepEqual(placerRessenti(r.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length }).coutures.map(k => [k.x, k.y]), [[67, 58]]);
});

test('T2b-1b, 4 : toucher la croix ouvre sa feuille aux trois tailles — le passage tracé, ses cellules, son prix, [Relier] puis [Appel ici] ; rien ne part avant', () => {
  for (const [largeur, hauteur, genre] of TAILLES) {
    const b = scene({ largeur, hauteur, genre, monde: { gisements: [] } }), e = echelleEcran(largeur, hauteur), q = b.ecran(CROIX);
    b.clicEn({ x: q.x + 6 * e, y: q.y - 4 * e });                    // sur la croix dessinée, à côté de sa cellule
    assert.deepEqual([resume(b), b.soumis], ['feuille rupture', []], `${largeur} × ${hauteur}`);
    const f = b.feuille(), v = b.etat().visee;
    assert.deepEqual(f.decisions.map(d => [d.nom, net(d.texte), d.inactif ?? false]), [['recoudre', 'Relier', false], ['appel', 'Appel ici', false]]);
    assert.deepEqual([v.nom, net(v.mot), v.refus, v.chemin.length], ['relier', 'Relier · 5 cellules', false, 7]); assert.deepEqual(v.depart.length, 1);
    const dit = net([...f.vu, ...f.pourquoi].join(' | ')); assert.match(dit, /5 cellules/); assert.match(dit, /1 Appel/); assert.match(dit, /sur une plaie fraîche, ils attendent/); for (const t of [...f.vu, ...f.pourquoi]) conforme(t);
    assert.ok(b.ctl.bouton('recoudre')); assert.equal(resume(b), 'repos');
    const [c] = b.soumis; assert.deepEqual([b.soumis.length, c.type, c.ordre], [1, 'appeler', 'relier']); assert.deepEqual([[c.x, c.y], [c.x2, c.y2]].sort((p, r) => p[0] - r[0]), [[64, 58], [70, 58]]);
  }
});

test('T2b-1b, 4 : [Appel ici] pose l\'Appel ordinaire à l\'endroit touché ; Échap ferme sans rien envoyer', () => {
  const b = scene(); b.clic(CROIX); assert.ok(b.ctl.bouton('appel'));
  assert.deepEqual([resume(b), b.soumis], ['repos', [{ type: 'appeler', x: 67, y: 58, typeAppel: 'etendue' }]]);
  // à l'aimant d'un doigt d'un flocon, le bouton dit où l'Appel ira
  const g = scene({ largeur: 390, hauteur: 844, genre: 'doigt' }); g.clic(CROIX); assert.deepEqual(g.feuille().decisions.map(d => [d.nom, net(d.texte)]), [['recoudre', 'Relier'], ['appelFlocon', 'Appel au flocon']]);
  assert.ok(g.ctl.bouton('appelFlocon')); assert.deepEqual([g.soumis.length, g.soumis[0].typeAppel, resume(g)], [1, 'gisement', 'repos']);
  const a = scene(); a.clic(CROIX); a.touche('Escape'); assert.deepEqual([resume(a), a.soumis, a.etat().visee], ['repos', [], null]);
});

test('T2b-1b, 4 : un glisser jusqu\'à la croix montre le passage et son compte, puis le pose ; à côté d\'elle, un Appel', () => {
  const b = scene(), d = b.ecran([60, 54]), f = b.ecran(CROIX);
  b.p('bas', d); for (let k = 1; k <= 5; k++) { b.attendre(20); b.p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 }); } b.attendre(20);
  assert.deepEqual([b.etat().ruban.genre, b.etat().ruban.valide, net(b.etat().visee.mot), b.etat().visee.chemin.length], ['relier', true, 'Relier · 5 cellules', 7]);
  b.p('haut', f); b.attendre(10);
  assert.deepEqual(b.soumis.map(c => c.ordre), ['relier']);
  const a = scene(); a.glisser([60, 54], [67, 68]); assert.deepEqual(a.soumis, [{ type: 'appeler', x: 67, y: 68, typeAppel: 'etendue' }]);
});

test('T2b-1b, 4 : si Relier ne peut pas, l\'Appel ordinaire part et l\'écran dit pourquoi — un mur, un seul bras —, au toucher comme au glisser', () => {
  // (décision 237 b : la croix d'une rupture ne reste que si une part est détachée ; forme d'avant : `corps: BOUCLE`, d'un seul morceau, puis `[...goutte(52, 52), ...BAS]`, sans part) la part usée jusqu'à deux cellules n'est plus un bras
  const USEE = [...goutte(52, 52), ...BAS, [70, 58], [71, 58]];
  const cas = [[{ corps: ROMPU, monde: { etrangers: segment(66, 36, 66, 72).map(([x, y]) => [x, y, 255]) } }, /^Trop loin : \d+ cellules, 20 au plus\. Ton Appel y va seul\.$/], [{ corps: USEE }, /^Un seul bras ici : rien à relier\. Ton Appel y va\.$/]];
  for (const [o, dit] of cas) for (const geste of ['clic', 'glisser']) {
    const b = scene(o); if (geste === 'clic') b.clic(CROIX); else b.glisser([60, 54], CROIX);
    assert.deepEqual([resume(b), b.soumis], ['repos', [{ type: 'appeler', x: 67, y: 58, typeAppel: 'etendue' }]], geste); assert.match(net(b.ligne()), dit); conforme(b.ligne());
  }
  // sans Appel libre, l'écran demande lequel remplacer : il ne dit pas que l'Appel y va
  const q = scene({ corps: USEE, monde: { jetons: { libres: 0 }, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }] } }); q.clic(CROIX); assert.equal(resume(q), 'question'); assert.doesNotMatch(net(q.ligne()), /Ton Appel y va/);
  for (const cause of Object.values(CAUSES_RELIER)) conforme(texteCoutureRefusee(cause, 27, true));
});

test('T2b-1b, 4 : ce qui passe avant la croix — une épingle, une rivale vive sous le doigt ; un lieu sans Relier garde l\'Appel ; refermée, la croix ne répond plus', () => {
  const e = scene({ monde: { epingles: [{ numero: 3, x: 67, y: 58, t0: 100 }] } }); e.clic(CROIX); assert.equal(resume(e), 'feuille epingle');
  const a = scene({ monde: { etrangers: segment(66, 58, 68, 58).map(([x, y]) => [x, y, 2]) } }); a.clic(CROIX); assert.equal(resume(a), 'feuille rivale');
  const s = scene({ notions: TOUT.filter(n => n !== 'relier') }); s.clic(CROIX); assert.deepEqual([resume(s), s.soumis.length], ['repos', 1]);
  const f = scene(); f.poser({ corps: [...ROMPU, ...PASSAGE.slice(1, -1)] }); f.clic(CROIX); assert.notEqual(resume(f), 'feuille rupture'); assert.deepEqual(f.soumis, [], 'c\'est ton corps : aucun Appel');
  // à côté d'elle, refermée : le sol prend son Appel, sans un mot de rupture
  const g = scene({ genre: 'doigt' }); g.poser({ corps: [...ROMPU, ...PASSAGE.slice(1, -1)] }); g.clic([CROIX[0], CROIX[1] + 1.85]); assert.deepEqual(g.soumis.map(c => c.type), ['appeler']); assert.doesNotMatch(net(g.ligne()), /relier|bras|Ton Appel y va/);
  // (décision 237 b, T2b-16) son corps est revenu sur la croix, et une part reste détachée : la croix est encore là, et elle ne répond plus ; avant, la partie d'un seul morceau de `g` suffisait, et sa croix s'en va maintenant d'elle-même
  const h = scene({ genre: 'doigt' }); h.poser({ corps: [...ROMPU, ...PASSAGE.slice(3, -1)] }); h.clic([CROIX[0], CROIX[1] + 1.85]); assert.deepEqual(h.soumis.map(c => c.type), ['appeler']); assert.doesNotMatch(net(h.ligne()), /relier|bras|Trop loin|Ton Appel y va/);
  // la feuille ouverte se ferme quand les deux bras se joignent
  const j = scene(); j.clic(CROIX); assert.equal(resume(j), 'feuille rupture'); j.poser({}, null); assert.equal(resume(j), 'feuille rupture'); for (let k = 0; k < 12; k++) j.poser({ corps: [...ROMPU, ...PASSAGE.slice(1, -1)] }); assert.equal(resume(j), 'repos');
});

// (refondu, décision 199 (b) : il a joué avant que l'Appel aille droit, et sa partie se rejoue sans `appelDroit`. Forme d'avant : `lireLieu('detour')`, tel quel)
// (ses ordres, joués un tic avant lui : à son tic même, la Route de ce lot tient déjà le flocon et le scalpel tombe ailleurs)
test('T2b-1b, 4 : les ordres du sixième joueur neuf, tic 3664 — la logique accepte la couture de la croix du scalpel et joint les deux bras ; l\'Appel posé sur elle les laisse ouverts', () => {
  const D = JSON.parse(readFileSync(new URL('./donnees/detour-31.json', import.meta.url), 'utf8')), { appelDroit, ...LIEU31 } = lireLieu('detour'), finir = mode => {
    const P = creerPartie(LIEU31, { graine: 31 }), M = mondeDe(P); let k = 0, croix = null;
    while (M.tic < 3664) { while (k < D.journal.length && D.journal[k].tic <= M.tic + 1) soumettreJoueur(P, structuredClone(D.journal[k++].commande)); avancerPartie(P, 1); for (const e of evenements(P)) if (e.type === 'rupture' && e.org === 1) croix = [e.cellule % M.L, Math.floor(e.cellule / M.L)]; }
    const t = prendreTrame(P), c = couture(creerLecteur().lire(t.buffer), ...croix); rendreTrame(P, t.buffer);
    assert.deepEqual([croix, c.refus], [[62, 23], null]);
    soumettreJoueur(P, mode === 'appel' ? { type: 'appeler', x: 62, y: 25, typeAppel: 'etendue' } : { type: 'appeler', ordre: 'relier', x: c.a[0], y: c.a[1], x2: c.b[0], y2: c.b[1] });
    let relie = -1, refus = 0;
    for (let n = 0; n < 450 && relie < 0; n++) { avancerPartie(P, 1); for (const e of evenements(P)) { if (e.type === 'relie') relie = M.tic; if (e.type === 'refus') refus++; } }
    // le chemin par le corps, d'un bras à l'autre : en moins de 24 pas, ils sont joints
    const L = M.L, a = c.a[1] * L + c.a[0], b = c.b[1] * L + c.b[0], vus = new Map([[a, 0]]), file = [a];
    for (const i of file) { const d = vus.get(i); if (d < 24) for (const w of [-1, 1, -L, L, -L - 1, -L + 1, L - 1, L + 1]) if (M.proprio[i + w] === 1 && !vus.has(i + w)) { vus.set(i + w, d + 1); file.push(i + w); } }
    return { joints: vus.has(b), refus };
  };
  assert.equal(appelDroit, 1); assert.deepEqual([finir('appel'), finir('couture')], [{ joints: false, refus: 0 }, { joints: true, refus: 0 }]);
});
