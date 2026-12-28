// La barre d'ordres réunie au reste (tâche S1-2c2 ; décisions 166 a à d et 164 h du cahier du J3, contre-s1-2c1-b.md, n1 et n2) : un ordre armé
// lève le doute, un ordre refusé dit sa cause là où le doigt est, et aucun ordre donné ne se perd ni ne change de cible sans un mot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerHud, modeleHud, disposition } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { scene } from '../src/interface/lentilles.js';
import { STYLE_BARRE } from '../src/interface/barre.js';
import { OR_ORDRE, OR_DABORD, OR_SERVIE, OR_LARGEUR, TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { tracerVisee } from '../src/interface/trace-ordres.js';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { bancPartie } from './aides/partie-s2c1.mjs';
import { banc, resume, appeler, TOUT, AZUR, EPINGLE, SECONDE, DEPART, FLOCON, NU, TACHE, CORPS_NU, JALONS, LOIN, MUR, CORPS } from './aides/ordres-s2c1.mjs';

const net = t => (t ?? null) === null ? null : t.replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const mot = b => net(b.etat().visee?.mot), message = b => b.etat().message?.cle ?? null, A = c => appeler(c, 'etendue');
const prioriser = epingle => ({ type: 'prioriser', epingle }), devenirTenir = (epingle, [x, y]) => ({ type: 'remplacer', epingle, x, y, ordre: 'tenir' });
const modele = (b, o = {}) => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, true, false), notions: TOUT, ...o });
/** La croix menée à la cellule `c`, une par une. */
function mener(b, [x, y]) {
  if (b.etat().croix === null) b.touche('KeyC');
  for (let k = 0; k < 200 && (b.etat().croix.x !== x || b.etat().croix.y !== y); k++) { const { x: a, y: o } = b.etat().croix; b.touche(a !== x ? (a < x ? 'ArrowRight' : 'ArrowLeft') : o < y ? 'ArrowDown' : 'ArrowUp'); }
  assert.deepEqual(b.etat().croix, { x, y }); return b;
}
const pose = (numero, [x, y], type = 0) => ({ numero, x, y, type, t0: 100 });
/** Le champ 50 : l'épingle de rang `d` passe d'abord. */
const ordres = d => ({ ordres: Array.from({ length: 6 }, (_, r) => { const l = new Array(OR_LARGEUR).fill(0); l[OR_ORDRE] = TYPES_EPINGLE.etendue; l[OR_DABORD] = r === d ? 1 : 0; l[OR_SERVIE] = r === d ? 1 : 0; return l; }) });

// ---------------------------------------------------------------- 166 (a) : un ordre armé lève le doute

// Azur borde le flocon (69, 52) du banc, sans le couvrir : autour, des points où le doigt est aux deux
const BORD = [...AZUR, ...segment(70, 49, 75, 49), ...segment(74, 50, 74, 53)].map(([x, y]) => [x, y, 2]);
const POINTS = []; for (let y = 47; y <= 53; y += 0.5) for (let x = 67; x <= 75; x += 0.5) POINTS.push([x + 0.01, y + 0.01]);

// (refondu à S1-2c3, décision 172 b, 1) forme d'avant : le glisser y posait l'Appel à tous les points (`1, 'appeler', 'gisement'`) ; là où la peau d'Azur et
// ton corps sont à 2,25 cellules du doigt, il ouvre la feuille d'Azur, [Appel au flocon] d'abord, et le bouton donne le même ordre
test('166 (a) : un toucher au repos y ouvre la feuille d\'Azur ; [D\'abord] armé y prend le flocon, comme [Tenir], et la bulle le dit avant ; un glisser y pose l\'Appel, son ruban le nomme', () => {
  const ecarts = []; let douteux = 0, demandes = 0;
  for (const genre of ['souris', 'doigt']) for (const p of POINTS) {
    const repos = banc({ genre, monde: { etrangers: BORD } }); repos.clic(p); const f = repos.etat().feuille;
    if (f?.genre !== 'rivale' || f.sol?.dabord !== true) continue;
    douteux++; assert.deepEqual(repos.soumis, [], 'au repos, rien ne se pose');
    const d = banc({ genre, monde: { etrangers: BORD } }); d.ordre('dabord'); if (genre === 'souris') d.survol(p); const dit = genre === 'souris' ? mot(d) : 'Prendre ce flocon d\'abord'; d.clic(p);
    const g = banc({ genre, monde: { etrangers: BORD } }); g.glisser(DEPART, p);
    if (g.soumis.length === 0) { demandes++; assert.equal(resume(g), 'feuille rivale'); assert.equal(g.ctl.bouton('appelFlocon'), true, `${p} (${genre})`); }
    // ton corps tient ce flocon : [Tenir] armé y va aussi, à la cellule que la feuille offrait
    const t = banc({ genre, monde: { etrangers: BORD } }); t.ordre('tenir'); t.clic(p); assert.deepEqual([t.soumis, resume(t)], [[appeler([f.sol.cible.x, f.sol.cible.y], 'gisement', 'tenir')], 'repos'], `Tenir, ${genre} ${p}`);
    const fait = [d.soumis.length, d.soumis[0]?.typeAppel, dit, resume(d), g.soumis.length, g.soumis[0]?.type, g.soumis[0]?.typeAppel];
    try { assert.deepEqual(fait, [1, 'gisement', 'Prendre ce flocon d\'abord', 'repos', 1, 'appeler', 'gisement']); } catch { ecarts.push(`${p} (${genre}) : ${JSON.stringify(fait)}`); }
  }
  assert.ok(douteux >= 15, `${douteux} points douteux`); assert.deepEqual(ecarts, []); assert.ok(demandes >= 1 && demandes < douteux / 2, `${demandes} glissers demandés`);
});

test('166 (a), 164 (a) et 161 (j) : à la croix, sans ordre armé, la bulle d\'un point douteux dit « Ouvrir sa feuille », ce qu\'Entrée fait ; un ordre armé y prend le flocon', () => {
  const vus = { feuille: 0, prendre: 0 };
  for (let y = 48; y <= 53; y++) for (let x = 68; x <= 74; x++) {
    const b = mener(banc({ monde: { etrangers: BORD } }), [x, y]), bulle = mot(b); b.touche('Enter');
    const doute = b.etat().feuille?.genre === 'rivale' && b.etat().feuille.sol?.dabord === true;
    if (b.etat().feuille?.genre === 'rivale') assert.equal(bulle, 'Ouvrir sa feuille', `${x}, ${y}`); else if (b.soumis.length > 0) assert.equal(bulle, b.soumis[0].typeAppel === 'gisement' ? 'Prendre ce flocon' : 'Explorer jusqu\'ici', `${x}, ${y}`);
    if (!doute) { if (b.soumis.length > 0) vus.prendre++; continue; }
    vus.feuille++;
    const d = banc({ monde: { etrangers: BORD } }); d.ordre('dabord'); mener(d, [x, y]); assert.equal(mot(d), 'Prendre ce flocon d\'abord'); d.touche('Enter'); assert.equal(d.soumis[0]?.typeAppel, 'gisement');
  }
  assert.ok(vus.feuille >= 3 && vus.prendre >= 3, JSON.stringify(vus));
});

// ---------------------------------------------------------------- 166 (b) : refusé, et pourquoi

test('166 (b) : [D\'abord] ou [Tenir] touché sur Azur seule reste refusé et armé ; la bulle dit que c\'est Azur et quoi toucher, en une ligne ; la réponse dite à un lecteur d\'écran aussi', () => {
  const DIT = { dabord: 'C\'est Azur : touche une épingle ou un flocon', tenir: 'C\'est Azur : touche ton corps ou un flocon tenu' };
  for (const [ordre, dit] of Object.entries(DIT)) for (const genre of ['souris', 'doigt']) for (const p of [[78, 70], [78.5, 71.9]]) {
    const b = banc({ genre }); b.ordre(ordre); if (genre === 'souris') { b.survol(p); assert.equal(mot(b), dit, `${ordre} ${p}`); }
    b.clic(p); assert.deepEqual([b.soumis, resume(b), b.etat().visee?.refus, mot(b)], [[], ordre, true, dit], `${ordre} ${genre} ${p}`);
    assert.equal(net(b.ligne()), `${dit}.`); assert.ok(!dit.includes('\n') && dit.length <= 48);
  }
});

// ---------------------------------------------------------------- 164 (h) : le refus dit une fois à l'œil, toujours au lecteur d'écran

test('164 (h) : la ligne de refus du haut se tait quand la bulle dit la cause sous le doigt ; le texte reste dans le modèle, pour un lecteur d\'écran ; sans bulle, ou quand elle ne dit pas la cause, la ligne se montre', () => {
  const muet = b => modele(b).refusMuet;
  const CAS = [
    ['Azur', b => { b.ordre('dabord'); b.clic([78, 70]); }, true], ['un seul Appel', b => { b.trame({ epingles: [pose(3, EPINGLE)] }); b.ordre('dabord'); b.clic(EPINGLE); }, true],
    ['jalon trop loin', b => { b.ordre('route'); b.clic(JALONS[0]); b.clic(LOIN); }, true], ['jalon dans un mur', b => { b.ordre('route'); b.clic(MUR); }, true],
    ['Tenir sur le sol nu : « Rien à tenir ici » ne dit pas pourquoi', b => { b.ordre('tenir'); b.clic(TACHE); }, false], ['un glisser au mur, sans bulle', b => { b.glisser(DEPART, MUR); }, false],
  ];
  for (const [nom, faire, attendu] of CAS) for (const genre of ['souris', 'doigt']) {
    const b = banc({ genre }); faire(b); assert.ok(modele(b).refus !== null && modele(b).refus.texte.length > 10, nom); assert.equal(muet(b), attendu, `${nom} (${genre})`);
  }
  // à la croix aussi ; et la bulle partie, la ligne ne revient pas dire la même chose
  const c = banc(); c.ordre('dabord'); mener(c, [78, 70]); c.touche('Enter'); assert.equal(muet(c), true);
  const d = banc(); d.ordre('dabord'); d.clic([78, 70]); d.survol(NU); assert.equal(muet(d), true, 'la souris partie');
});

test('164 (h), WCAG 4.1.3 : muette, la ligne de refus se cache à l\'œil et reste dans la page avec son texte ; la bulle partie, elle se voit de nouveau', () => {
  const document = creerDocument(), b = banc(), hud = creerHud({ document, racine: document.body, controle: b.ctl }), ecran = creerEcranJ2({ document, hud: hud.racine, controle: b.ctl }), d = { j2: true, u1: true };
  hud.disposer(823, 707, d); ecran.disposer(823, 707, d);
  const montrer = () => { const m = modele(b); hud.image(m); ecran.image(m, b.vue, b.camera, {}, {}); return role(document.body, 'refus'); };
  b.ordre('dabord'); b.clic([78, 70]); let e = montrer();
  assert.ok(visible(e) && !e.hidden && e.style.display !== 'none' && e.style.visibility !== 'hidden', 'dans la page'); assert.equal(e.getAttribute('role'), 'status');
  assert.match(net(e.children[0].textContent), /^C'est Azur : touche une épingle ou un flocon\.$/); assert.equal(e.style.clipPath, 'inset(50%)', 'cachée à l\'œil');
  b.ordre('dabord'); b.glisser(DEPART, MUR); e = montrer();
  assert.ok(visible(e)); assert.equal(e.style.clipPath, '');
  // (refondu, T2b-2, décision 260 a 2 : muette ou non, elle ne prend jamais le doigt. Forme d'avant : « pointerEvents » 'none' une fois muette, '' sinon)
  for (const s of [e, e.children[0]]) assert.doesNotMatch(s.style.cssText ?? '', /pointer-events:auto/);
});

// ---------------------------------------------------------------- 166 (c) et (d) : Entrée, la plaque de l'aide, l'aimant du survol

test('166 (c) : Entrée va à la croix quand un ordre est armé, l\'aperçu ouvert se ferme comme sous tout ordre donné ; sans ordre armé, au premier bouton de l\'aperçu', () => {
  const merci = { apercu: b => { b.clic([78, 70]); assert.ok(b.ctl.bouton('morsure')); assert.match(resume(b), /^apercu/); return b; } };
  const sans = merci.apercu(mener(banc(), NU)); sans.touche('Enter'); assert.ok(sans.soumis.length === 1 && !sans.soumis.some(c => c.x === NU[0] && c.y === NU[1]), JSON.stringify(sans.soumis));
  // un ordre armé, la croix posée, puis Azur à merci : sa feuille s'ouvre d'elle-même, un de ses actes ouvre son aperçu
  const b = banc(); b.ordre('dabord'); mener(b, NU);
  b.trame({ evenements: [{ type: 'coeurAMerci', a1: 0, a2: 2, a3: 1 }], j2: codeAzur(CORPS.length, AZUR.length, { merci: true }) });
  assert.equal(b.etat().feuille?.genre, 'traiter'); assert.ok(b.ctl.bouton('epargner')); assert.ok(b.etat().fantome !== null && b.etat().arme === 'dabord');
  b.touche('Enter'); assert.deepEqual([b.soumis, b.etat().fantome, b.etat().arme], [[A(NU)], null, null]);
});

test('166 (d) : l\'aide d\'un ordre armé est une plaque — un toucher sur son texte ne va pas à la carte ; ses bords et les trous de la barre le laissent passer', () => {
  const regle = s => STYLE_BARRE.split('\n').find(l => l.startsWith(`${s} {`)) ?? '';
  assert.match(regle('.hud .aideOrdre .dit'), /pointer-events: auto/); assert.doesNotMatch(regle('.hud .aideOrdre'), /pointer-events: auto/);
});

test('166 (d) : l\'aimant est celui du pointeur qui survole, dès le premier survol — la bulle avant tout clic dit ce que le clic fera, pour la souris comme après un doigt', () => {
  const ecarts = []; let fins = 0;
  for (let y = 66; y <= 74; y += 0.25) for (const avant of [null, 'doigt']) {
    const p = [84.75, y + 0.01], b = banc({ genre: avant ?? 'souris' });
    if (avant) { b.clic(EPINGLE); b.attendre(600); b.ctl.bouton('fermer'); b.genre('souris'); }
    b.ordre('dabord'); b.survol(p); const dit = mot(b); b.clic(p); const fait = b.soumis.length > 0 ? 'Explorer ici d\'abord' : 'C\'est Azur : touche une épingle ou un flocon';
    if (b.soumis.length > 0) fins++;
    if (dit !== fait) ecarts.push(`${p} après ${avant} : dit ${dit}, fait ${fait}`);
  }
  assert.ok(fins >= 8, `${fins} Appels`); assert.deepEqual(ecarts, []);
});

// ---------------------------------------------------------------- 164 (h) : [Tenir] garde « d'abord », la question dit ce qu'elle remplace

test('164 (h) : [Tenir] posé sur l\'épingle « d\'abord » d\'un flocon tenu, par la case ou par le bouton de sa feuille : la nouvelle passe d\'abord ; une autre épingle garde le sien', () => {
  const monde = { epingles: [pose(3, FLOCON, TYPES_EPINGLE.gisement), pose(9, SECONDE)], s1: ordres(0) }, neuve = [pose(9, SECONDE), pose(12, FLOCON, TYPES_EPINGLE.tenir)];
  const CHEMINS = { case: b => { b.ordre('tenir'); b.clic(FLOCON); }, feuille: b => { b.clic(FLOCON); assert.ok(b.ctl.bouton('tenir')); } };
  for (const [nom, faire] of Object.entries(CHEMINS)) {
    const b = banc({ monde }); faire(b); assert.deepEqual(b.soumis, [devenirTenir(3, FLOCON)], nom); assert.equal(message(b), null);
    // un pouls de verrou, l'épingle attend (champ 10) ; puis elle est là
    b.trame({ epingles: [pose(9, SECONDE)], jetons: { libres: 1, verrous: [{ fin: 361, x: FLOCON[0], y: FLOCON[1], type: TYPES_EPINGLE.tenir }] }, s1: ordres(-1) }, null, 30); assert.equal(b.soumis.length, 1);
    b.trame({ epingles: neuve, s1: ordres(-1) }, null, 30); assert.deepEqual(b.soumis.slice(1), [prioriser(12)], nom);
    const c = banc({ monde: { ...monde, s1: ordres(1) } }); faire(c); c.trame({ epingles: neuve, s1: ordres(0) }, null, 61); assert.deepEqual(c.soumis, [devenirTenir(3, FLOCON)], `${nom}, l'autre garde le sien`);
  }
});
test('164 (h), en vraie partie (Premier contact, graine 1) : à la pause, un flocon tenu reçoit « d\'abord » puis Tenir, la règle sert d\'abord l\'épingle Tenir ; un bras tenu n\'attire pas, il ne passe plus d\'abord et l\'écran le dit', () => {
  const F = [22, 57], b = bancPartie({ tic: 400 }), en = (p, [x, y]) => p.epingles().find(e => e[1] === x && e[2] === y); b.ordre('dabord'); b.clic(F); b.ordre('tenir'); b.clic(F); b.clic([30, 80]); b.jouer(80);
  const e = en(b, F); assert.deepEqual([e[3], b.premiere()], [true, e[0]], JSON.stringify(b.soumis));
  // l'épingle d'un Appel au sol que le corps atteint, le temps que la règle la lève : [Tenir] y garde le bras
  // (S valait [30, 30], sur l'odeur du flocon proche : depuis la décision 161 k cet Appel suit l'odeur et son épingle s'en va)
  const S = [14, 72], c = bancPartie({ tic: 300 }); c.clic([30, 80]); c.ordre('dabord'); c.clic(S); c.jouer(3); const n = en(c, S)[0]; assert.equal(c.premiere(), n);
  for (let t = 0; t < 1600 && c.vue.proprio[S[1] * c.vue.W + S[0]] !== 1; t++) c.jouer(1);
  assert.ok(en(c, S), 'le corps y est, l\'épingle aussi'); c.ordre('tenir'); c.clic(S); assert.deepEqual([c.soumis.at(-1), c.message()], [devenirTenir(n, S), 'dabordOte']); c.jouer(70); assert.deepEqual([en(c, S)?.[3], c.premiere()], [false, 0]);
});

test('164 (h) : un ordre neuf qui prend la place d\'une question recouverte le dit, quel que soit l\'ordre ; sans question à remplacer, rien ne se dit', () => {
  const PREMIERS = { Appel: b => b.glisser(DEPART, NU), 'D\'abord': b => { b.ordre('dabord'); b.clic(NU); }, Tenir: b => { b.ordre('tenir'); b.clic(CORPS_NU); }, Route: b => { b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]); b.ctl.bouton('envoyer'); } };
  for (const [nom, donner] of Object.entries(PREMIERS)) {
    const b = banc({ monde: { jetons: { libres: 0 } } }); donner(b); assert.equal(resume(b), 'question', nom); assert.equal(message(b), null, nom);
    b.glisser(DEPART, TACHE); assert.equal(resume(b), 'question'); assert.deepEqual([b.etat().question.x, b.etat().question.y], [TACHE[0], TACHE[1]]);
    assert.equal(message(b), nom === 'Route' ? 'routeRangee' : 'questionRemplacee', nom); assert.match(net(b.ligne()), nom === 'Route' ? /^Route annulée/ : /^Ordre précédent annulé : celui-ci prend sa place\.$/);
  }
});

test('164 (h) : [Pouls] range la Lame armée et le dit, comme la pioche et Azur à merci', () => {
  const b = banc(); b.ctl.bouton('lame'); b.ctl.bouton('pouls'); assert.deepEqual([b.etat().lame, message(b)], [false, 'lameRangee']);
  const c = banc(); c.ctl.bouton('pouls'); assert.equal(message(c), null);
});

test('164 (h) : pendant « Remplacer quelle épingle ? », la cible demandée est marquée sur la carte, quel que soit l\'ordre ; la réponse donnée, la marque part', () => {
  const lire = b => scene(b.vue, b.etat(), b.camera, { u1: true }).ordres.demande;
  for (const [nom, donner, c] of [['Appel', b => b.glisser(DEPART, NU), NU], ['Tenir', b => { b.ordre('tenir'); b.clic(CORPS_NU); }, CORPS_NU], ['Morsure', b => b.glisser(DEPART, [78, 70]), [78, 70]]]) {
    const b = banc({ monde: { jetons: { libres: 0 } } }); assert.equal(lire(b), null); donner(b); assert.equal(resume(b), 'question', nom);
    const q = b.ecran(c), d = lire(b); assert.ok(d !== null && Math.hypot(d.x - q.x, d.y - q.y) < 1.5, `${nom} : ${JSON.stringify(d)}`);
    b.ctl.bouton('remplacer', 3); assert.equal(lire(b), null, nom);
  }
  // une Route montre déjà son esquisse
  const r = banc({ monde: { jetons: { libres: 0 } } }); r.ordre('route'); r.clic(JALONS[0]).clic(JALONS[1]); r.ctl.bouton('envoyer'); assert.equal(resume(r), 'question'); assert.equal(lire(r), null); assert.equal(scene(r.vue, r.etat(), r.camera, { u1: true }).ordres.jalons.length, 2);
});

// ---------------------------------------------------------------- n1 : [Tenir] vise ce que la bulle dit

test('n1 (contre-s1-2c1-b.md) : un Appel qui part vers une cellule libre au bord du corps n\'attire pas [Tenir], donné au corps visé ; vers un flocon tenu, il le reçoit', () => {
  const b = banc({ monde: { jetons: { libres: 2 } } }); b.glisser(DEPART, [60, 54]); assert.deepEqual(b.soumis, [A([60, 54])]);
  b.ordre('tenir'); b.survol([60, 52]); assert.equal(mot(b), 'Tenir ce bras'); assert.deepEqual([b.etat().visee.x, b.etat().visee.y], [60, 52]);
  b.clic([60, 52]); assert.deepEqual(b.soumis[1], { ...A([60, 52]), ordre: 'tenir' }); assert.equal(resume(b), 'repos');
});

// ---------------------------------------------------------------- n2 : six gardes sans essai (contre-s1-2c1-b.md, § 3)

test('n2 (Y24) : le Tenir promis à un Appel encore en route attend sa trame, il n\'en part pas un second', () => {
  const b = banc({ monde: { jetons: { libres: 2 } } }); b.clic(FLOCON); b.ordre('tenir'); b.clic(FLOCON); assert.equal(b.soumis.length, 1);
  // l'Appel attend sous un verrou (champ 10) : deux trames sans épingle, des jetons libres
  for (let k = 0; k < 3; k++) b.trame({ jetons: { libres: 1, verrous: [{ fin: 400, x: FLOCON[0], y: FLOCON[1], type: 1 }] } });
  assert.equal(b.soumis.length, 1, JSON.stringify(b.soumis));
  b.trame({ epingles: [pose(3, EPINGLE), pose(9, SECONDE), pose(11, FLOCON, 1)] }); assert.deepEqual(b.soumis.slice(1), [devenirTenir(11, FLOCON)]);
});
test('n2 (Y1) : la fiche de l\'objectif ouverte par-dessus la question la garde ; refermée, la question revient', () => {
  const objectif = { type: 7, valeur: 10, cible: 100, quand: 7200, restant: 6000 };
  const b = banc({ monde: { jetons: { libres: 0 }, objectifActe: objectif } }); b.glisser(DEPART, NU); assert.equal(resume(b), 'question');
  b.vue.objectifActe[0] = 7; if (!b.ctl.bouton('objectif')) assert.fail('la fiche s\'ouvre'); assert.equal(resume(b), 'feuille objectif');
  b.ctl.bouton('objectif'); b.attendre(20); assert.equal(resume(b), 'question'); assert.deepEqual([b.etat().question.x, b.etat().question.y], NU);
});
test('n2 (Y21) : « d\'abord » promis à un Appel noté, puis donné à une épingle posée — l\'Appel noté part sans lui', () => {
  // sans jeton libre, une épingle levée : l'Appel « d'abord » est noté jusqu'à ce que le sien revienne
  const c = banc({ monde: { jetons: { libres: 0 } } }), siens = () => c.soumis.filter(q => q.type === 'prioriser'), appels = () => c.soumis.filter(q => q.type === 'appeler');
  c.clic(EPINGLE); c.ctl.bouton('lever'); c.ordre('dabord'); c.clic(NU); assert.deepEqual([appels(), message(c)], [[], 'appelDu'], 'noté, pas encore parti');
  c.ordre('dabord'); c.clic(SECONDE); assert.deepEqual(siens(), [prioriser(9)]);
  c.trame({ epingles: [pose(9, SECONDE)], jetons: { libres: 1 }, s1: ordres(0) }); assert.deepEqual(appels(), [A(NU)], 'le jeton revenu, il part');
  c.trame({ epingles: [pose(9, SECONDE), pose(14, NU)], jetons: { libres: 0 }, s1: ordres(0) });
  assert.deepEqual(siens(), [prioriser(9)], 'le dernier ordre donné l\'emporte');
});
test('n2 (Y20) : l\'épingle promise « d\'abord » l\'a déjà quand la trame la montre — aucune commande, qui le lui ôterait', () => {
  const b = banc(); b.ordre('dabord'); b.clic(NU); assert.deepEqual(b.soumis, [A(NU)]);
  b.trame({ epingles: [pose(3, EPINGLE), pose(9, SECONDE), pose(12, NU)], s1: ordres(2) }); assert.deepEqual(b.soumis, [A(NU)]);
});
test('n2 (Y9) : une partie neuve oublie le Tenir promis — le tic recule, rien ne part', () => {
  const b = banc({ monde: { jetons: { libres: 2 } } }); b.clic(FLOCON); b.ordre('tenir'); b.clic(FLOCON); assert.equal(b.soumis.length, 1);
  b.trame({ epingles: [pose(1, FLOCON, 1)] }, null, -200); b.trame({ epingles: [pose(1, FLOCON, 1)] }); assert.equal(b.soumis.length, 1, JSON.stringify(b.soumis));
});
test('n2 (Y16) : l\'échelle des textes change (fenêtre ou zoom), la toile refait ses mesures', () => {
  const b = mener(banc(), NU), o = scene(b.vue, b.etat(), b.camera, { u1: true }).ordres, bras = [];
  const ctx = new Proxy({ moveTo: x => bras.push(x) }, { get: (c, n) => c[n] ?? (() => {}), set: () => true });
  const demi = e => { bras.length = 0; tracerVisee(ctx, o, e); return o.croix.x - bras[0]; }; // le bras de la croix, à l'échelle de l'écran
  assert.deepEqual([demi(1), demi(1.5), demi(1)], [17, 26, 17]);
});
