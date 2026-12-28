// Décision 266 (c) du cahier du J3 (§ 0.148, lot T2b-22) : [Poussée] dit vrai. Trésor plein, le bouton s'allumait et 88 Poussées sur 100 se refusaient : le chemin bouché ne se lisait qu'à l'aperçu. La trame
// porte maintenant, par épingle, ce que la règle répondrait (champ 63, `refusPoussees`) : le bouton se grise avec cette raison, et « Trésor plein » ne propose plus une Poussée refusée. Le même champ porte
// ce que [Hâter] demande : son taux (`tauxHate`), et la case par où une plaie se touche (`plaiesTouchees`).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b22.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { appelerEpingle, TYPE_ETENDUE } from '../src/logique/intention.js';
import { cicatriser } from '../src/logique/coupe.js';
import { creerEcrivain, ecrireTrame, PERIODE_REFUS } from '../src/logique/trame.js';
import { creerDistances, DIAGONALE, LOIN } from '../src/logique/distances.js';
import { creerAlea } from '../src/logique/alea.js';
import { jugerChemin, retracerPoussee, parLesMurs } from '../src/logique/chemin-poussee.js';
import { creerPartie, avancerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur, empreintePartie } from '../src/jeu/partie.js';
import { refusPoussee, detailPoussee, pousseePossible } from '../src/interface/offre.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { banc, EPINGLE, TOUT } from './aides/ordres-s2c1.mjs';
import { lireLieu } from '../tools/automates/scriptes.mjs';

const R = F.RAISONS, W = 60, H = 40, ix = (x, y) => y * W + x, net = t => t.replaceAll('\u00a0', ' ');
const bloc = (x0, x1, y0, y1) => { const l = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) l.push([x, y]); return l; };
/** Un corps de 5 × 5 autour de (10, 20), des Appels en `cibles`, une rivale sur `rival` ; la trame qui s'en écrit. */
function scene({ cibles = [[30, 20]], rival = [], murs = [], tresor = 15, libres = 1 } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1 }); installerRegles(monde, { structures: false }); monde.etat.acte = 1; monde.etatJ2.lieu.hater = 75;
  for (const [u, v] of murs) monde.mur[ix(u, v)] = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }); for (const [u, v] of bloc(8, 12, 18, 22)) naitre(monde, a, ix(u, v), 1); placerCoeur(monde, a, ix(10, 20)); a.etat.coeurs[0].tresor[0] = tresor;
  if (rival.length > 0) { const b = creerCorps(monde, { nom: 'azur' }); for (const [u, v] of rival) naitre(monde, b, ix(u, v), 1); placerCoeur(monde, b, ix(...rival[0])); }
  composerCorps(monde); while (a.etat.jetons.length < cibles.length + libres) { a.etat.jetons.push({ ...a.etat.jetons[0] }); a.etatJ2.jetons.push({ ...a.etatJ2.jetons[0] }); }
  a.etat.jetons.length = cibles.length + libres;
  for (const [x, y] of cibles) appelerEpingle(monde, a, x, y, TYPE_ETENDUE);
  const tampon = new ArrayBuffer(F.tailleTrame(W, H)), E = creerEcrivain(monde, [tampon]), lecteur = F.creerLecteur();
  return { monde, a, lire: () => { ecrireTrame(E, 0); return lecteur.lire(tampon); } };
}
const dit = (v, r) => Array.from(v.refusPoussees.subarray(r * F.PD_LARGEUR, (r + 1) * F.PD_LARGEUR));
/** Ce que la règle répond à une Poussée vers l'épingle n, jouée dans le monde m : [raison, détail], ou [0, ses cellules]. */
function reponse(m, n) { m.evenements.length = 0; m.executeurs.pousser(m, { type: 'pousser', org: 1, epingle: n }); const e = m.evenements[0]; return e.type === 'refus' ? [e.code, e.detail ?? 0] : [0, e.cellules]; }
const plaie = (monde, ...c) => { monde.travail.coupees.set(c); cicatriser(monde, c.length); };

test('266 (c) : le champ 63 suit les autres, 120 octets : les deux taux de [Hâter], six réponses de la règle, une case par plaie ; trame.md le dit', () => {
  const N = 104 * 104, d = F.disposition(104, 104), c = d.champs.find(x => x.numero === 63), p = d.parties;
  assert.equal(c.nom, 'hater'); assert.equal(c.longueur, 120);
  assert.deepEqual(['tauxHate', 'refusPoussees', 'plaiesTouchees'].map(k => [p[k].type, p[k].lignes, p[k].largeur]), [['Int32', 1, 2], ['Int32', 6, 2], ['Int32', 16, 1]]);
  assert.equal(F.tailleTrame(104, 104), d.taille); assert.equal(d.taille, 80 * N + 20328);
  const md = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8'); for (const mot of ['| 63 | ', '`tauxHate`', '`refusPoussees`', '`plaiesTouchees`', '80·N + 20 328 octets']) assert.ok(md.includes(mot), mot);
});

test('266 (c) : par épingle, la réponse de la règle à une Poussée : ses cellules, ou sa raison et ce qui bouche', () => {
  const cas = [
    ['libre', {}, s => s, [0, 15]], ['un Trésor qui n\'en paie que huit', { tresor: 6 }, s => s, [0, 8]],
    ['un mur', { murs: bloc(16, 16, 1, 38) }, s => s, [R.murDevant, 0]], ['une rivale', { rival: bloc(15, 18, 1, 38) }, s => s, [R.rivaleDevant, 2]],
    ['une plaie', { murs: [...bloc(13, 50, 17, 17), ...bloc(13, 50, 23, 23)] }, s => plaie(s.monde, ix(15, 18), ix(15, 20), ix(15, 22)), [R.plaieFraiche, 360]],
    ['ton bras y est', { cibles: [[13, 20]] }, s => s, [R.brasDejaLa, 0]], ['aucun Appel libre', { libres: 0 }, s => s, [R.aucunJeton, 0]],
    ['un Trésor bas', { tresor: 2 }, s => s, [R.tresorVide, 0]], ['une Poussée en cours', { libres: 2 }, s => s.monde.executeurs.pousser(s.monde, { type: 'pousser', org: 1, epingle: 1 }), [R.verrou, 0]],
  ];
  for (const [nom, o, agir, attendu] of cas) { const s = scene(o); agir(s); assert.deepEqual(dit(s.lire(), 0), attendu, `${nom} : la trame`); assert.deepEqual(reponse(s.monde, s.a.etat.intentions[0].n), attendu, `${nom} : la règle`); }
  const deux = scene({ cibles: [[30, 20], [13, 20]], libres: 1 }), v = deux.lire(); assert.deepEqual([0, 1, 2].map(r => dit(v, r)), [[0, 15], [R.brasDejaLa, 0], [0, 0]], 'chacune la sienne ; une ligne vide, 0');
  // une réponse gardée d'un tic à l'autre : une épingle qui a changé de place, une plaie qui se ferme, et elle est relue tout de suite
  const s = scene(), e = s.a.etat.intentions[0]; assert.deepEqual(dit(s.lire(), 0), [0, 15]); s.monde.tic = 1; e.x = 13; assert.deepEqual(dit(s.lire(), 0), [R.brasDejaLa, 0], 'déplacée');
  const p = scene({ murs: [...bloc(13, 50, 17, 17), ...bloc(13, 50, 23, 23)] }); plaie(p.monde, ix(15, 18), ix(15, 20), ix(15, 22)); p.monde.tic = 358; assert.deepEqual(dit(p.lire(), 0), [R.plaieFraiche, 360]); p.monde.tic = 360; const lu = dit(p.lire(), 0);
  assert.equal(lu[0], 0, 'la plaie fermée ne refuse plus'); assert.deepEqual(reponse(p.monde, p.a.etat.intentions[0].n), lu);
  const f = scene(); f.monde.notions = ['appel']; assert.deepEqual(dit(f.lire(), 0), [R.notionFermee, 0]); assert.deepEqual(reponse(f.monde, f.a.etat.intentions[0].n), [R.notionFermee, 0], 'un lieu où elle est fermée');
});

test('266 (c) : dans une vraie partie, la trame dit à chaque tic ce que la règle répondrait, ou ce qu\'elle répondait il y a moins d\'une demi-seconde ; l\'écrire ne change pas la partie', () => {
  assert.equal(PERIODE_REFUS, 5);
  const lieu = lireLieu('contact'), P = creerPartie(lieu, { graine: 5 }), Q = creerPartie(lieu, { graine: 5 }), lecteur = F.creerLecteur(), suite = new Map(), m = mondeDe(P), org = m.organismes[1]; let lus = 0, allumes = 0, refuses = 0, perimes = 0;
  // la commande même, jouée dans la partie puis défaite : ce qu'elle a changé reprend sa valeur, et l'empreinte de la fin le vérifie
  function juste(n) {
    const ev = m.evenements.splice(0), J = [org.etat.jetons, org.etatJ2.jetons, m.etatJ2.poussees], avant = J.map(l => l.map(o => ({ ...o, ...(o.chemin ? { chemin: Array.from(o.chemin) } : null) }))), flux = org.etatJ2.accusFlux.depense, r = reponse(m, n);
    J.forEach((l, a) => l.forEach((o, k) => { const { chemin, ...champs } = avant[a][k]; Object.assign(o, champs); if (chemin) for (let c = 0; c < chemin.length; c++) o.chemin[c] = chemin[c]; })); org.etatJ2.accusFlux.depense = flux; m.evenements.length = 0; m.evenements.push(...ev); return r;
  }
  const donner = c => { soumettreJoueur(P, c); soumettreJoueur(Q, c); };
  for (let t = 0; t < 1500; t++) {
    if (t % 50 === 0) for (const [x, y] of [[49, 57], [80, 50]].slice(org.etat.intentions.length)) donner({ type: 'appeler', x, y }); if (t === 1350) donner({ type: 'pousser', epingle: org.etat.intentions[0]?.n ?? 1 }); if (t % 100 === 99) for (const X of [m, mondeDe(Q)]) X.organismes[1].etat.coeurs[0].tresor[0] = 15;
    avancerPartie(P, 1); avancerPartie(Q, 1); const f = prendreTrame(P), v = lecteur.lire(f.buffer);
    if (t >= 750) org.etat.intentions.forEach((e, r) => {
      const oui = juste(e.n), lu = dit(v, r), h = suite.get(e.n) ?? []; h.push(JSON.stringify(oui)); if (h.length > PERIODE_REFUS) h.shift(); suite.set(e.n, h); if (t < 755) return; lus++; if (lu[0] === 0) allumes++; else refuses++;
      if (JSON.stringify(lu) !== JSON.stringify(oui)) { perimes++; assert.ok(h.includes(JSON.stringify(lu)), `tic ${t}, épingle ${e.n} : ${lu} au lieu de ${oui}`); }
    });
    rendreTrame(P, f.buffer);
  }
  assert.ok(allumes > 500 && refuses > 100 && perimes > 0, `${allumes} allumés, ${refuses} grisés, ${perimes} périmés`); assert.ok(perimes < 0.05 * lus, `${perimes} sur ${lus}`);
  assert.equal(empreintePartie(P), empreintePartie(Q));
});

test('266 (a) et 270 (a) : les taux du lieu, l\'Appel puis la plaie, et par plaie du champ 28 une case qui la touche : celle que [Hâter] prendra ; −1 si ton corps ne la touche pas', () => {
  const s = scene({ tresor: 40 }), m = s.monde; plaie(m, ix(15, 20)); plaie(m, ix(35, 20)); const v = s.lire(), C = v.mercisCicatrices, rang = x => Array.from({ length: F.CI_LIGNES }, (_, r) => r).find(r => C[(F.CI_PREMIERE + r) * F.MC_LARGEUR] === x);
  assert.deepEqual([v.tauxHate[F.TH_APPEL], v.tauxHate[F.TH_PLAIE]], [75, 75], 'sans prix à elle, celui de l\'Appel'); const i = v.plaiesTouchees[rang(15)]; assert.ok(i > 0); assert.equal(m.cicatrice[i], 360); assert.ok(m.voisin.some(d => m.proprio[i + d] === 1)); assert.equal(v.plaiesTouchees[rang(35)], -1);
  assert.equal(v.plaiesTouchees.filter(x => x >= 0).length, 1);
  m.evenements.length = 0; m.executeurs.hater(m, { type: 'hater', org: 1, x: i % W, y: Math.floor(i / W) }); assert.equal(m.evenements[0].type, 'hate'); assert.equal(m.evenements[0].tics, 360);
  const cher = scene(); cher.monde.etatJ2.lieu.haterPlaie = 125; assert.deepEqual(Array.from(cher.lire().tauxHate), [75, 125]);
  const ferme = scene(); delete ferme.monde.etatJ2.lieu.hater; plaie(ferme.monde, ix(15, 20)); const w = ferme.lire(); assert.deepEqual(Array.from(w.tauxHate), [0, 0]); assert.ok(w.plaiesTouchees.every(x => x === -1), 'un lieu sans [Hâter] ne montre rien à toucher');
});

// La réponse se redit deux fois par seconde : ses deux recherches coûtaient plus d'un tic entier de la partie. L'oracle est le calcul entier, sans rien garder ni arrêter.
test('266 (c), le coût : les distances par les murs seuls se gardent par épingle, et se refont dès qu\'un mur change ; elles sont celles du calcul entier', () => {
  const m = scene({ murs: bloc(16, 16, 1, 30) }).monde, D = m.travail.distances, vrai = D.calculer, oracle = creerDistances(W, H); let calculs = 0; D.calculer = function (...a) { calculs++; return vrai.apply(this, a); };
  const juste = c => { oracle.calculer(m.mur, [c]); assert.deepEqual(Array.from(parLesMurs(m, c)), Array.from(oracle.de), `vers ${c}`); }, C = [ix(30, 20), ix(40, 10), ix(20, 35), ix(45, 30)];
  C.forEach(juste); assert.equal(calculs, 4); C.forEach(juste); juste(C[1]); assert.equal(calculs, 4, 'gardées');
  juste(ix(50, 5)); assert.equal(calculs, 5); [C[1], C[2], C[3], ix(50, 5)].forEach(juste); assert.equal(calculs, 5, 'la cinquième prend la place de la plus ancienne'); juste(C[0]); assert.equal(calculs, 6);
  m.mur[ix(16, 31)] = 1; juste(C[2]); juste(C[2]); assert.equal(calculs, 7, 'un mur de plus : refaites, une fois'); m.mur[ix(16, 12)] = 0; juste(C[2]); juste(C[3]); assert.equal(calculs, 9, 'un mur de moins');
});

test('266 (c), le coût : la recherche du passage ouvert s\'arrête au corps d\'aujourd\'hui ; jusque là, elle est celle du calcul entier', () => {
  const max = 9, gain = 15, oracle = creerDistances(W, H), ferme = new Uint8Array(W * H);
  function juste(m, a, e, nom) {
    jugerChemin(m, a, e, m.corps[a.etat.coeurs[0].cellule], max, gain, false); const T = m.travail.cheminPoussee, c = e.y * W + e.x;
    for (let i = 0; i < W * H; i++) ferme[i] = m.mur[i] || (m.proprio[i] !== 0 && m.proprio[i] !== a.id) ? 1 : 0; ferme[c] = 0; oracle.calculer(ferme, [c]);
    let d = LOIN; for (let k = 0; k < a.n; k++) d = Math.min(d, oracle.de[a.liste[k]]); assert.equal(T.dOuvert, d, `${nom} : le corps`); const borne = d === LOIN ? LOIN - 1 : d;
    for (let i = 0; i < W * H; i++) if (oracle.de[i] <= borne) assert.equal(T.ouvert[i], oracle.de[i], `${nom}, cellule ${i}`); else assert.ok(T.ouvert[i] === LOIN || (T.ouvert[i] > d && T.ouvert[i] <= d + DIAGONALE), `${nom}, cellule ${i} : ${T.ouvert[i]}, le corps à ${d}`);
  }
  for (const [nom, o] of [['libre', {}], ['une rivale', { rival: bloc(16, 18, 5, 38) }], ['l\'épingle chez elle', { rival: bloc(28, 34, 16, 24) }], ['un mur', { murs: bloc(16, 16, 1, 30) }], ['fermé', { murs: bloc(16, 16, 1, 38) }], ['tout près', { cibles: [[14, 20]] }]]) { const s = scene(o); juste(s.monde, s.a, s.a.etat.intentions[0], nom); }
  // un bras de dix cellules meurt : la recherche suivante part du corps qui reste
  const s = scene({ cibles: [[40, 20]] }), m = s.monde, bras = bloc(13, 22, 20, 20); for (const [u, v] of bras) naitre(m, s.a, ix(u, v), 1); composerCorps(m); juste(m, s.a, s.a.etat.intentions[0], 'avec un bras'); assert.equal(m.travail.cheminPoussee.dOuvert, 18 * 5);
  for (const [u, v] of bras) mourir(m, s.a, ix(u, v)); composerCorps(m); juste(m, s.a, s.a.etat.intentions[0], 'sans lui'); assert.equal(m.travail.cheminPoussee.dOuvert, 28 * 5);
});

test('266 (c), le coût : arrêtée ou entière, la recherche mène au même chemin, tour d\'une rivale compris (211 d), à l\'offre comme en route', () => {
  const alea = creerAlea(266), au = (a, b) => a + Math.floor(alea.suivant() * (b - a + 1)), compte = { tours: 0, refus: 0, droits: 0 }, lit = (m, n) => { const T = m.travail.cheminPoussee; return JSON.stringify([n, T.cause, T.detail, T.dOuvert, n > 0 ? T.depart : -1, Array.from(T.cellules.subarray(0, n))]); };
  for (let k = 0; k < 400; k++) {
    const x = au(15, 24), y = au(12, 19), rival = bloc(x, x + au(1, 4), y, au(21, 28)), murs = alea.suivant() < 0.5 ? [] : bloc(x - 2, x + 3, y - 3, y - 3);
    const s = scene({ cibles: [[au(26, 40), au(12, 28)]], rival, murs }), m = s.monde, e = s.a.etat.intentions[0], D = m.travail.distances, court = D.jusqua; m.etatJ2.lieu.appelDroit = 1;
    const yb = au(18, 22); for (const [u, v] of bloc(13, 12 + au(1, 8), yb, yb)) if (m.proprio[ix(u, v)] === 0) naitre(m, s.a, ix(u, v), 1); composerCorps(m);
    const lab = m.corps[s.a.etat.coeurs[0].cellule], max = au(3, 15), lire = f => { const n = f(m, s.a, e, lab, max, 15, false); return [n, lit(m, n)]; };
    for (const f of [jugerChemin, retracerPoussee]) {
      D.jusqua = court; const [n, dit] = lire(f); D.jusqua = function (b, source, cible) { return court.call(this, b, source, cible, 7 * W * H); }; const [, entier] = lire(f); assert.equal(dit, entier, `${f.name}, scène ${k}`);
      if (f !== jugerChemin) continue; if (n === 0) { compte.refus++; continue; } m.etatJ2.lieu.appelDroit = 0; const [sans] = lire(f); m.etatJ2.lieu.appelDroit = 1; if (sans === 0) compte.tours++; else compte.droits++;
    }
  }
  assert.ok(compte.tours > 50 && compte.refus > 15 && compte.droits > 100, JSON.stringify(compte));
});

// ---------------------------------------------------------------- l'écran

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, COEUR = { x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0] };
const AZUR = goutte(90, 60), lire = (refus, o = {}) => F.creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, coeurs: [COEUR], epingles: [APPEL], jetons: { libres: 1 }, tic: 300, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0 }, s1: { refusPoussees: [refus], budget: [0, 0, 0, 0, 3] }, ...o }));

const camera = () => { const c = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(c, 1400, 966); poserBoite(c, { cx: 52, cy: 52, rayon: 50 }); return c; };

test('266 (c) : l\'écran lit la réponse de la règle ; ce qu\'elle accepte s\'allume, même là où l\'écran seul l\'aurait refusée ; sans réponse, il lit comme avant', () => {
  for (const code of [R.rivaleDevant, R.murDevant, R.brasCoupe, R.brasSeRetracte, R.plaieFraiche]) assert.equal(refusPoussee(lire([code, 2]), 3), code);
  assert.deepEqual(detailPoussee(lire([R.rivaleDevant, 2]), 3), 2); assert.equal(refusPoussee(lire([0, 9]), 3), 0);
  const pres = { epingles: [{ ...APPEL, x: 68 }] }; assert.equal(refusPoussee(lire([0, 3], pres), 3), 0, 'la règle l\'accepte'); assert.equal(refusPoussee(lire([0, 0], pres), 3), R.brasDejaLa, 'aucune réponse');
  assert.equal(pousseePossible(lire([R.rivaleDevant, 2])), false); assert.equal(pousseePossible(lire([0, 9])), true);
});

test('266 (c) : le bouton grisé dit la raison de la règle : la rivale par son nom, la plaie par son temps ; pressé, il la redit et rien ne part', () => {
  const feuille = v => modeleHud({ vue: v, etat: { feuille: { genre: 'epingle', numero: 3 } }, camera: camera(), disposition: disposition(1400, 966, { j2: true, u1: true }), notions: ['appel', 'poussee'] }).feuille;
  const de = refus => { const f = feuille(lire(refus)), b = f.decisions.find(x => x.nom === 'poussee'); return [b.inactif === true, f.pourquoi.map(net).find(t => t.startsWith('Poussée')) ?? null]; };
  assert.equal(de([0, 9])[0], false);
  const rivale = de([R.rivaleDevant, 2]); assert.equal(rivale[0], true); assert.match(rivale[1], /^Poussée : elle n'y poussera rien, son chemin bute sur Azur/);
  const p = de([R.plaieFraiche, 420]); assert.equal(p[0], true); assert.match(p[1], /une plaie l'arrête encore 0:12/); assert.equal(de([R.murDevant, 0])[0], true);
  const presse = refus => { const b = banc(); b.trame({ s1: { refusPoussees: [refus, [0, 9]] } }); b.clic(EPINGLE); const n = b.soumis.length + b.lances.length, pris = b.ctl.bouton('poussee'), m = modeleHud({ vue: b.vue, etat: b.ctl.etat(), camera: b.camera, disposition: disposition(823, 707, { j2: true, u1: true }), notions: TOUT }); return [pris, b.soumis.length + b.lances.length - n, m.refus === null ? null : net(m.refus.texte)]; };
  assert.deepEqual(presse([0, 9]), [true, 1, null]); const [pris, n, texte] = presse([R.rivaleDevant, 2]); assert.deepEqual([pris, n], [false, 0]); assert.match(texte, /son chemin bute sur Azur/); assert.match(presse([R.plaieFraiche, 420])[2], /une plaie l'arrête encore 0:1[12]/);
});

test('266 (c) : « Trésor plein » ne propose une Poussée que si la règle en accepte une', () => {
  const plein = v => (v.budget[F.BP_PLEIN] = 3, 0) || net(modeleHud({ vue: v, camera: camera(), disposition: disposition(1400, 966, { j2: true, u1: true }), notions: ['appel', 'poussee'] }).bandeau.economie.plein ?? '');
  assert.match(plein(lire([0, 9])), /^Trésor plein : touche une épingle, puis \[Poussée/); assert.equal(plein(lire([R.rivaleDevant, 2])), '');
});
