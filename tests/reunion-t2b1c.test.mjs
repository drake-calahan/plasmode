// La troisième réunion de T2b (décisions 199 b et 205 c et d du cahier du J3, § 0.87) : l'Appel va droit (T2b-1c) et un bras se rétracte (T2b-1b), dans la même partie. Trois heurts de sens :
// - le bras qui sert un Appel n'est plus toujours le plus près de l'épingle : la règle lui garde son bras tant que l'autre ne l'est pas deux fois plus. « Ce bras ne mène à rien » se jugeait
//   au plus près : l'écran l'aurait dit du bras qui sert, et [Rétracter] l'aurait pris ;
// - un bras qui se rétracte ne pousse plus : un Appel dont le passage en partait attendait qu'il soit fondu. Il part maintenant d'une cellule qui reste ;
// - la Poussée refusée devant Azur disait « Azur lui barre le passage » d'un bras dont le trait en fait le tour : c'est le chemin de la Poussée qui bute.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1c.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { composerCorps } from '../src/logique/coeur.js';
import { soumettre } from '../src/logique/monde.js';
import * as INTENTION from '../src/logique/intention.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { tailleTrame, PS_TETE_X, PS_TETE_Y, RAISONS, COMMANDES } from '../src/logique/trame-format.js';
import { creerCorps } from '../src/logique/corps.js';
import { LOIN } from '../src/logique/distances.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { brancheMorte } from '../src/interface/branche.js';
import { texteRefus } from '../src/interface/textes/ressenti.js';
import { petiteScene, poser, coeurEn } from './aides/s1.mjs';
import { segment } from './aides/eveil-trame.mjs';

const L = 90, H = 70, i = ([x, y]) => y * L + x;
/** Un corps sans flocon, son cœur sur sa première cellule, dans un lieu où l'Appel va droit (sauf `droit` 0) ; aucune cellule ne pousse d'elle-même. */
function scene(corps, { droit = 1, murs = [] } = {}) {
  const s = petiteScene({ L, H, murs }), { monde: m, org } = s;
  m.etatJ2.lieu = { ...m.etatJ2.lieu, pousseChoisie: 1, ...(droit ? { appelDroit: 1 } : {}) };
  poser(m, org, corps); coeurEn(m, org, ...corps[0]); composerCorps(m); org.revele.fill(1);
  INTENTION.installerService(m, { service: 'relatif', usure: 300 });
  s.appeler = (x, y) => { INTENTION.appelerEpingle(m, org, x, y, INTENTION.TYPE_ETENDUE); return org.etat.intentions.at(-1); };
  s.seconde = () => { composerCorps(m); m.tic += 10; INTENTION.verifierIntentions(m); };
  s.commander = c => { const e0 = m.evenements.length; soumettre(m, { org: 1, ...c }); m.etapes.find(e => e.nom === 'commandes').fonction(m); return m.evenements.slice(e0).map(e => [e.type, e.code]); };
  const tampon = new ArrayBuffer(tailleTrame(L, H)), E = creerEcrivain(m, [tampon]), l = creerLecteur();
  s.vue = () => { ecrireTrame(E, 0); return l.lire(tampon); };
  s.rendues = () => { const r = []; for (let c = 0; c < m.N; c++) if (m.rendue[c] !== 0) r.push(c); return r; };
  return s;
}
// un tronc vers l'est ; un bras au nord, en x = 30 ; un autre au sud, en x = 50
const TRONC = segment(10, 34, 60, 34), NORD = segment(30, 20, 30, 33), SUD = segment(50, 35, 50, 48);

// (refondu, décision 257, lot T2b-20 : tout bras se rétracte ; celui qui sert, de l'endroit touché seulement. Forme d'avant : « le bras qui sert un Appel ne se rétracte pas », la règle répondait 18)
test('réunion : le bras qui sert un Appel n\'est pas mort, même si un autre est devenu plus proche de l\'épingle — la règle n\'en rend que ce qui est au-delà de l\'endroit touché, l\'écran ne dit pas qu\'il ne mène à rien ; l\'Appel levé, il part entier', () => {
  const s = scene([...TRONC, ...NORD]), { monde: m, org } = s, e = s.appeler(30, 8);
  const vif = (x, y, haut, ou) => { assert.deepEqual(s.commander({ type: 'rendre', x, y }), [['retracte', undefined]], ou); assert.deepEqual(s.rendues(), segment(30, 20, 30, haut).map(i), ou); m.rendue.fill(0); };
  assert.equal(e.tete, i([30, 20])); vif(30, 24, 24, 'il sert, il est aussi le plus proche');
  // un autre bras passe à neuf cases de l'épingle, à côté du passage : une case y coûte deux fois plus, le bras du passage reste celui de l'Appel
  poser(m, org, [...segment(40, 10, 40, 33), [39, 9]]); s.seconde();
  assert.equal(e.tete, i([30, 20]), 'la règle lui garde son bras'); const v = s.vue(); assert.deepEqual([v.passages[PS_TETE_X], v.passages[PS_TETE_Y]], [30, 20]);
  for (const [x, y, haut] of [[30, 20, 24], [30, 24, 24], [30, 31, 31]]) { assert.equal(brancheMorte(v, x, y), null, `l'écran, (${x}, ${y})`); vif(x, y, haut, `la règle, (${x}, ${y})`); }
  assert.deepEqual(s.rendues(), []);
  INTENTION.leverEpingle(m, org, e.n); s.seconde(); const mort = brancheMorte(s.vue(), 30, 24); assert.ok(mort.length >= 12, `${mort?.length}`);
  assert.deepEqual(s.commander({ type: 'rendre', x: 30, y: 24 }), [['retracte', undefined]]); assert.deepEqual(s.rendues(), [...mort].sort((a, b) => a - b), 'l\'écran et la règle, la même branche');
});

test('réunion : un Appel ne part pas d\'un bras qui se rétracte — son passage part de la cellule qui reste la plus proche, et c\'est elle qui le sert', () => {
  const s = scene([...TRONC, ...NORD, ...SUD]), m = s.monde; assert.deepEqual(s.commander({ type: 'rendre', x: 30, y: 24 }), [['retracte', undefined]]);
  const rendues = new Set(s.rendues()); assert.ok(rendues.has(i([30, 20])) && rendues.size >= 12);
  const e = s.appeler(30, 8), depart = i(e.passage.slice(0, 2));
  assert.ok(!rendues.has(depart) && m.proprio[depart] === 1, `le passage part de (${e.passage.slice(0, 2)})`); assert.ok(!rendues.has(e.tete) && m.proprio[e.tete] === 1, `servi depuis ${e.tete % L}, ${Math.floor(e.tete / L)}`);
  // sans bras qui se rétracte, il en serait parti : la même épingle, posée avant
  assert.equal(scene([...TRONC, ...NORD, ...SUD]).appeler(30, 8).tete, i([30, 20]));
});

test('réunion : le bras d\'un Appel posé se rétracte — en une seconde, le passage se refait d\'une cellule qui reste ; il attendait qu\'il soit fondu', () => {
  const s = scene([...TRONC, ...NORD, ...SUD]), m = s.monde, e = s.appeler(30, 8), avant = [...e.passage]; assert.equal(e.tete, i([30, 20]));
  // (une structure se rétracte avec tout ce qui est en aval, épingle ou non : [Rétracter] de sa feuille)
  for (const [x, y] of NORD) m.rendue[i([x, y])] = 1 + (33 - y); s.seconde();
  assert.notDeepEqual(e.passage, avant); assert.equal(m.rendue[i(e.passage.slice(0, 2))], 0, `il part de (${e.passage.slice(0, 2)})`); assert.equal(m.rendue[e.tete], 0);
});

test('réunion : dans un lieu où l\'Appel ne va pas droit, rien ne change — Le dédale et Carmin gardent leur règle (205 e)', () => {
  const s = scene([...TRONC, ...NORD, ...SUD], { droit: 0 }), t = scene([...TRONC, ...NORD, ...SUD], { droit: 0 }); for (const [x, y] of NORD) t.monde.rendue[i([x, y])] = 1;
  s.appeler(30, 8); t.appeler(30, 8); assert.deepEqual(t.org.attrait, s.org.attrait);
});

// Vu sur la vraie page (Premier contact, graine 1) : le trait de l'Appel contournait Azur, et sa Poussée se refusait d'un « Azur lui barre le passage ». La Poussée visait au plus court, murs seuls
// comptés, et se refusait quand ce chemin-là bute (décision 197 b) ; l'Appel, lui, fait le tour. (Refondu, décision 211 d : la Poussée du joueur fait le tour aussi, là où son Appel va droit. Forme
// d'avant : `scene(TRONC)`, où l'Appel va droit, refusait la Poussée, `[['refus', RAISONS.rivaleDevant]]`.) Là où elle se refuse encore, le refus parle du chemin de la Poussée, pas du passage du bras.
test('réunion : l\'Appel contourne Azur, sa Poussée aussi (211 d) ; là où elle bute encore sur elle, le refus dit que c\'est son chemin qui bute, pas que le passage est fermé', () => {
  const avecAzur = o => {
    const s = scene(TRONC, o), { monde: m } = s, azur = creerCorps(m, { nom: 'azur' });
    poser(m, azur, [...segment(66, 10, 66, 50), ...segment(67, 10, 67, 50), ...segment(68, 10, 68, 50)]); coeurEn(m, azur, 66, 10); composerCorps(m);
    const e = s.appeler(80, 34); s.org.etat.coeurs[0].tresor[0] = 50; return { s, m, azur, e, pousser: () => s.commander({ type: 'pousser', epingle: e.n }) };
  };
  const a = avecAzur({}), sommets = a.e.passage.filter(x => x >= 0).length / 2; assert.ok(sommets >= 3, `le passage tourne : ${a.e.passage}`);
  assert.deepEqual(a.pousser().map(([type]) => type), ['poussee']);
  const W = a.m.travail.cheminPoussee, faites = [...W.cellules.subarray(0, W.n)], but = 34 * L + 80; assert.ok(W.n >= 3);
  for (const c of faites) for (let d = 0; d < 8; d++) assert.notEqual(a.m.proprio[c + a.m.voisin[d]], a.azur.id, `(${c % L}, ${Math.floor(c / L)}) touche Azur`);
  assert.ok(W.ouvert[faites.at(-1)] < W.dOuvert && !faites.includes(but), 'il avance par le passage ouvert');
  // l'Appel n'y va pas droit : la règle d'avant
  const b = avecAzur({ droit: 0 }); assert.deepEqual(b.pousser(), [['refus', RAISONS.rivaleDevant]]);
  assert.ok(b.m.travail.cheminPoussee.dOuvert < LOIN, 'un passage reste ouvert');
  const dit = texteRefus(COMMANDES.pousser, RAISONS.rivaleDevant, 0, true, null, { detail: b.azur.id, tic: b.m.tic, souche: 2 }).replaceAll('\u00a0', ' ');
  // (refondu, relecture du 27/12 (249 c) : forme d'avant : « Mords-la ou coupe-la. »)
  assert.equal(dit, 'Elle n\'y poussera rien : son chemin bute sur Azur. Touche-la, puis [Morsure], ou coupe-la avec [Lame].');
});
