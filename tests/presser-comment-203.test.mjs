// Décision 203 (d) du J3 (cahier § 0.85 ; « Azur se lit »), 203-3, la proposition et la feuille. « Presse son cœur » est une des trois façons de gagner, et rien ne disait comment
// (défaut 5 du joueur neuf : la feuille d'Azur touchée sur son cœur parlait d'une cellule à l'autre bout de son corps, défaut 13). La carte du carnet et la feuille du cœur disent
// maintenant où envoyer, combien de cellules, combien de secondes, avec le geste que la mesure donne pour le meilleur : un Appel contre lui et une Morsure, ensemble
// (tools/sondes/geste-presser-203.mjs, 429 minutes rejouées). La feuille d'une part grise promise porte son compte à rebours, celle d'un second cœur dit ce qu'il nourrit.
// Rien de plus : chaque ligne prend la place d'une autre. Mutations : tools/sondes/mutations-t2b5.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { feuilleDe } from '../src/interface/hud.js';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { LIGNES_ACTE_I, texteLigne } from '../src/interface/textes/acte1.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, E = F.ETATS_SECOND, net = t => t.replaceAll('\u00a0', ' ');
// son cœur en (72, 52), son corps vers la droite ; une part grise de 36 cellules plus bas ; ton bras arrive par la gauche
const bloc = (x0, y0, l, h) => { const c = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + l; x++) c.push([x, y]); return c; };
const COEUR = [72, 52], ELLE = segment(71, 52, 84, 52), PART = bloc(70, 60, 6, 6), BRAS = [...goutte(52, 52), ...segment(55, 52, 70, 52), [70, 51], [70, 53]];
const part = (o = {}) => [AZUR, o.etat ?? E.attend, o.x ?? 72, o.y ?? 62, o.tic ?? 280, o.n ?? 36, o.entiere ?? 1, o.coupee ?? 0];
/** `presse` : [cellules à toi, force, tenue] de la cellule (71, 52) d'Azur, ou null ; `loin` : la cellule la plus pressée du front est ailleurs (84, 52). */
function lire({ tic = 100, compte = 0, presse = [2, 12, 16], reste = 300, faim = 0, voile = false, merci = false, seconds = [], gris = PART, loin = false, gisements = [] } = {}) {
  const passe = presse !== null && presse[1] > presse[2] ? 1 : 0;
  const j2 = { ...codeAzur(BRAS.length, ELLE.length, { merci }), voies: [compte, 6, ELLE.length, reste === 0 ? F.VO_ASSIEGEE : 0] };
  if (loin) { j2.contactIndices = [[52 * W + 84]]; j2.contactForces = [[0.05, 0.30]]; }
  const l = F.creerLecteur().lire(trameEveil({ corps: BRAS, etrangers: [...ELLE, ...gris].map(([x, y]) => [x, y, AZUR]), coeurs: [{ x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }], gisements, taches: [], epingles: [], jetons: { libres: 2 }, tic,
    delie: { n: 0, x: 0 }, j2, s1: { vivres: [voile ? -1 : COEUR[0], voile ? -1 : COEUR[1], reste, reste > 0 ? 1 : 0, faim, 0], presse: presse === null || voile ? [-1, -1, -1, -1, -1, -1] : [71, 52, ...presse, passe], seconds } }));
  l.revele.fill(1); for (const [x, y] of gris) l.cellules[F.CE_LARGEUR * (y * W + x) + F.CE_SAT] = F.SAT_LAMBEAU;
  return l;
}
const pourquoi = (o, [x, y]) => feuilleDe(lire(o), { genre: 'rivale', org: AZUR, x, y }, { notions: ['morsure'], u1: true }).pourquoi.map(net);
// (refondu, lot T2b-7, décisions 210-1 et 212 a : le compte redescend, et un ordre posé sur son cœur le suit. Formes d'avant : « Presse-le 6 s de suite : un Appel contre lui et une Morsure,
// ensemble. », et à la carte « un Appel contre lui »)
const GESTE = 'Presse-le 6 s : un Appel et une Morsure posés sur lui le suivent tant que tu le vois. Une seconde sans pression en retire une. D\'ordinaire, il faut 2 ou 3 cellules à toi contre la même des siennes.';

test('203-3, la carte du carnet : « presse son cœur » dit combien de temps et avec quoi', () => {
  const l = LIGNES_ACTE_I.find(q => q.id === 'contact.faim'), t = texteLigne(l, {});
  assert.equal(net(t), 'Contre Azur, trois moyens. Prends-lui la place, tranche son bras, ou presse son cœur 6 s : un Appel sur lui, 2 ou 3 cellules, une Morsure.');
  assert.deepEqual(relever(t), [], decrireManques(t, relever(t)));
});

test('203-3, la feuille de son cœur : tes cellules contre lui, leur force et sa tenue, puis le geste ; à la place de la cellule la plus pressée du front et de son tempérament', () => {
  assert.deepEqual(pourquoi({ loin: true }, COEUR), ['À son cœur : 2 cellules à toi, ta force 12 contre sa tenue 16.', GESTE]);
  assert.deepEqual(pourquoi({ presse: [1, 5, 16] }, COEUR), ['À son cœur : 1 cellule à toi, ta force 5 contre sa tenue 16.', GESTE]);
  assert.deepEqual(pourquoi({ presse: null, loin: true }, COEUR), ['Rien ne presse son cœur.', GESTE]);
  // le compte court : où il en est, et ce qui le tient
  assert.deepEqual(pourquoi({ presse: [3, 19, 16], compte: 4 }, COEUR), ['À son cœur : 3 cellules à toi, ta force 19 contre sa tenue 16 : 4 s sur 6.', GESTE]);
  assert.deepEqual(pourquoi({ presse: null, reste: 0, compte: 3 }, COEUR), ['Son cœur n\'a plus de flocon : 3 s sur 6.', GESTE]);
  // la cellule pressée est tombée au pas qu'elle a fait compter, ou il a retrouvé à manger entre deux pas : le compte seul
  assert.deepEqual(pourquoi({ presse: null, compte: 3 }, COEUR), ['Son cœur : 3 s sur 6.', GESTE]);
  // sa faim reste dite d'abord (refondu, décision 244 : quand aucun flocon ne le nourrit)
  assert.deepEqual(pourquoi({ faim: 1, reste: 0 }, COEUR).slice(0, 2), ['Azur a faim : elle cherche un flocon.', 'À son cœur : 2 cellules à toi, ta force 12 contre sa tenue 16.']);
});

test('203-3, la feuille de son cœur : à deux cellules de lui au plus, et seulement s\'il est vu ; ailleurs, et à merci, la feuille d\'avant', () => {
  for (const c of [[73, 52], [74, 52], [71, 52]]) assert.equal(pourquoi({}, c)[0], 'À son cœur : 2 cellules à toi, ta force 12 contre sa tenue 16.', c.join());
  for (const [o, c] of [[{ loin: true }, [75, 52]], [{ loin: true, voile: true }, COEUR], [{ loin: true, compte: 6, merci: true }, COEUR]]) {
    const p = pourquoi(o, c); assert.ok(!p.some(t => /À son cœur|Presse-le/.test(t)), p.join(' | ')); assert.ok(p.some(t => /^Là où tu la presses le plus : ta force 30 contre sa tenue 5/.test(t)), p.join(' | '));   // (199 d ; forme d'avant : « Au contact », d'une cellule que tu ne touches pas)
  }
});

test('203-1, la feuille d\'une part grise à qui la règle promet un cœur : son compte à rebours, partout sur elle ; une autre part grise, et une part partagée par deux promesses : rien', () => {
  const RESTE = 'Bras coupé d\'Azur : plus rien ne le relie à son cœur.';   // (refondu, décision 251 c, 4 ; forme d'avant : « Reste d'Azur : coupé de son cœur. »)
  // (réunion de T2b-4 : pour Azur, c'est un losange ; forme d'avant : « là où le cercle se vide »)
  for (const c of [[72, 62], [70, 60], [75, 65]]) assert.deepEqual(pourquoi({ seconds: [part()], loin: true }, c), [RESTE, 'Un second cœur d\'Azur naît dans 18 s là où l\'anneau se vide : 36 cellules, il en faut 15.'], c.join());
  assert.deepEqual(pourquoi({ seconds: [part({ entiere: 0 })] }, [72, 62]), [RESTE, 'Un second cœur d\'Azur naît dans 18 s là où l\'anneau se vide.'], 'pas vue entière : pas de compte de cellules');
  assert.deepEqual(pourquoi({ seconds: [part({ etat: E.sansFlocon })] }, [72, 62]), [RESTE, 'Aucun flocon ici : pas de second cœur d\'Azur.']);
  // une autre part grise touche celle-ci, et elle a un flocon : de laquelle est la cellule touchée ? « ici » ne se dit plus (au banc, 7 cellules sur 36 109) ; un flocon vide, ou qu'aucune grise ne couvre, ne change rien
  const collee = { gris: [...PART, [76, 62], [77, 62], [78, 62]], seconds: [part({ etat: E.sansFlocon })] }, F1 = { numero: 1, x: 80, y: 62, reste: 300, resteInitial: 700, rayon: 3 }, ICI = 'Aucun flocon ici : pas de second cœur d\'Azur.';
  assert.ok(!pourquoi({ ...collee, gisements: [F1] }, [73, 62]).includes(ICI));
  for (const g of [{ ...F1, reste: 0 }, { ...F1, x: 90 }]) assert.ok(pourquoi({ ...collee, gisements: [g] }, [73, 62]).includes(ICI));
  const deux = { gris: [...PART, ...bloc(70, 70, 6, 6)], seconds: [part()] }; assert.ok(!pourquoi(deux, [72, 72]).some(t => /second cœur/.test(t)));
  assert.ok(!pourquoi({ seconds: [part({ x: 71 }), part({ x: 75, tic: 250 })] }, [72, 62]).some(t => /second cœur/.test(t)), 'laquelle ? rien n\'est dit');
});

test('203-1, la feuille d\'un second cœur d\'Azur né : ce qu\'il nourrit, et rien de l\'autre bout du front', () => {
  const o = { gris: [], loin: true, seconds: [part({ etat: E.ne, x: 82, y: 52, tic: 0 })] };
  for (const c of [[82, 52], [84, 52]]) assert.deepEqual(pourquoi(o, c), ['Second cœur d\'Azur : il ne nourrit que cette part. Le presser ne met pas Azur à ta merci.']);
  assert.ok(!pourquoi(o, [78, 52]).some(t => /Second cœur/.test(t)));
  // son vrai cœur mort, il compte : le geste, et plus « le presser ne met pas Azur à ta merci »
  for (const c of [[82, 52], [84, 52]]) assert.deepEqual(pourquoi({ ...o, seconds: [part({ etat: E.compte, x: 82, y: 52, tic: 0 })] }, c), [GESTE]);
});

test('203-3, l\'endroit montré : au téléphone, qui n\'a pas d\'anneau à lui, son cœur a son cercle dès qu\'elle a faim', () => {
  const place = o => { const r = creerRessenti(), v = lire(o); r.trame(v); const c = creerCamera({ largeur: W, hauteur: W, j2: true }); redimensionner(c, 390, 844); poserBoite(c, { cx: 60, cy: 52, rayon: 30 });
    return creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }).dessiner(v, { lentille: 0 }, c, { largeur: 390, hauteur: 844, u1: false, azur: { x: 85, y: 52 }, ressenti: r.modele, eviter: [], eviterRessenti: [] }).ressenti.pression; };
  assert.equal(place({ presse: null }), null); const s = place({ presse: null, faim: 1 }); assert.ok(s !== null && s.seul === true && s.pas === 0);
});
