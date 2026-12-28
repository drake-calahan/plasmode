// Décision 274 du cahier du J3 (lot T2b-23 ; elle complète 260 d et 262) : « pendant sa merci, son cœur ne meurt de rien d'autre que du choix du joueur ». Dix-huit secondes promises, dix-huit secondes tenues.
// Forme d'avant : le contact seul ne l'usait plus (260 d). Un cœur affamé qui se rendait à 0,108 mourait d'usure 3,1 s plus tard (seuil 0,080), la merci levée, la partie perdue
// (Premier contact, complet5SansPrise, graine 552, tics 3962 à 3993).
// Un essai par cause de mort d'une cellule de cœur, toutes celles de src/logique : la pression (la tienne, celle d'une troisième rivale), l'usure et la faim, le Phage, la coupe, le scalpel et la
// lampe, Dévorer par une autre, et la fonte d'un cœur provisoire. Pour la garde contre ta seule pression : tests/merci-tient-260.test.mjs.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b23.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, creerMonde, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { coeursProvisoires, placerCoeur } from '../src/logique/coeur.js';
import { enterrer, releverMorts } from '../src/logique/croissance.js';
import { etapeContacts, REGLAGE_CONTACT, CONTACT } from '../src/logique/contact.js';
import { COUPE, couperEtranger } from '../src/logique/coupe.js';
import { PHAGE, enterrerPhage, installerPhage, marquerMortsPhage } from '../src/logique/rivales/phage.js';
import { configurerObservateur, effetsDates, finDeRonde } from '../src/logique/observateur.js';
import { aMerci, finirMercis, traiter, MERCI } from '../src/logique/traiter.js';

const W = 30, H = 15, ix = (x, y) => y * W + x, COEUR = ix(10, 7), FORT = 40, FIN = 1 + MERCI.duree;
/** Toi (1) en x 3..9 ; Azur (2) : son cœur en (10, 7) et sa colonne x = 10, ou lui seul ; une troisième (3) en x 11..16. Son cœur est à ta merci jusqu'à FIN, sauf `libre`. */
function scene({ seul = false, masse = 1, libre = false, notions = null, actes = [] } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 2 }), S = { gExploratrice: 0 }; installerRegles(monde, { structures: false }); monde.etat.acte = 1; monde.notions = notions; monde.etatJ2.lieu.actes = actes;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: S }), b = creerCorps(monde, { nom: 'azur', surcharges: S }), c = creerCorps(monde, { nom: 'tierce', surcharges: S }); b.etatJ2.souche = 2; c.etatJ2.souche = 3;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) { const i = ix(x, y), org = x <= 9 ? a : x === 10 ? b : c; if (seul && org !== a && i !== COEUR) continue; naitre(monde, org, i, org === b ? masse : 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  placerCoeur(monde, a, ix(4, 7)); placerCoeur(monde, b, COEUR); if (!seul) placerCoeur(monde, c, ix(15, 7));
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; c.revele[i] = 1; }
  if (!libre) rendre(monde, 0, 1); monde.tic = 1; return { monde, a, b, c };
}
/** Le cœur de rang `h` d'Azur à la merci de `o`, sur la ligne `a` : ouverte au tic 1. */
function rendre(monde, a, o, h = 0) { Object.assign(monde.etatJ2.mercis[a], { org: 2, coeur: h, attaquant: o, fin: FIN, compte: MERCI.pas, siege: 0, redescend: 0 }); }
const vit = s => s.b.etat.coeurs.length > 0 && s.b.etat.coeurs[0].cellule === COEUR && s.monde.proprio[COEUR] === 2, perdu = s => s.monde.evenements.some(e => e.type === 'coeurPerdu' && e.org === 2);
const morts = s => { releverMorts(s.monde); marquerMortsPhage(s.monde); enterrer(s.monde); enterrerPhage(s.monde); };
/** Un pas de contact où la troisième livre `F` sur sa colonne x = 11. */
function pousseeDeLaTierce(s, F) {
  const { monde, a, b, c } = s, garde = { ...REGLAGE_CONTACT }; for (const o of [a, b, c]) o.livre.fill(0); for (let y = 5; y <= 9; y++) if (monde.proprio[ix(11, y)] === 3) c.livre[ix(11, y)] = F;
  monde.travail.sK[0].fill(0); Object.assign(REGLAGE_CONTACT, { r0: CONTACT.r0, kC: CONTACT.kC, mordant: 1, paroiPerte: 0 }); try { etapeContacts(monde); } finally { Object.assign(REGLAGE_CONTACT, garde); }
}

test('274, une troisième rivale : elle presse son cœur à mort pendant ta merci, sa cellule ne perd rien ; sans ta merci, elle le tue', () => {
  const s = scene({ masse: 0.2 }); pousseeDeLaTierce(s, FORT); assert.equal(vit(s), true); assert.equal(s.monde.m[COEUR], 0.2); assert.equal(s.monde.proprio[ix(10, 6)], 0, 'témoin : sa voisine tombe');
  const t = scene({ masse: 0.2, libre: true }); pousseeDeLaTierce(t, FORT); assert.equal(vit(t), false, 'témoin');
  const p = scene({ masse: 0.2 }); p.b.etatJ2.pacte = { fin: 9999 }; pousseeDeLaTierce(p, FORT); assert.equal(p.monde.travail.unPacte, 1); assert.equal(vit(p), true, 'sous un Pacte signé depuis, de même');
});

test('274, l\'usure et la faim : un cœur presque vide, sans voisine, tient les dix-huit secondes ; à la fin, sans choix, il meurt', () => {
  const s = scene({ seul: true, masse: 0.1 }), { monde } = s; monde.provision[0][COEUR] = 0; monde.phi[0][COEUR] = 0; const depart = matiere(monde, 0);
  let sousLeSeuil = 0; while (monde.tic < FIN - 1) { avancer(monde); assert.equal(vit(s), true, `tic ${monde.tic}`); sousLeSeuil += monde.m[COEUR] <= s.b.P.mMort ? 1 : 0; }
  assert.ok(sousLeSeuil > 60, `témoin : ${sousLeSeuil} tics sous le seuil de mort`); assert.ok(monde.m[COEUR] > 0); assert.equal(aMerci(monde, 2, 1), true); assert.equal(perdu(s), false);
  assert.ok(Math.abs(matiere(monde, 0) - depart) < 1e-9, 'la matière se garde');
  for (let k = 0; k < 3; k++) avancer(monde); assert.equal(vit(s), false, 'ton temps passé, il suit son sort');
});

test('274, l\'usure : là où tu ne pourrais pas choisir, ou sans ta merci, il meurt comme avant', () => {
  for (const [dit, o, avant] of [['sans merci', { libre: true }], ['la merci d\'une autre', { libre: true }, s => rendre(s.monde, 0, 3)], ['un compte qui n\'est pas une merci', {}, s => { s.monde.etatJ2.mercis[0].fin = -1; }],
    ['la notion traiter est fermée', { notions: ['appel'] }], ['déjà épargnée, et Dévorer fermé', { actes: ['epargner'] }, s => { s.b.etatJ2.epargnee = true; }]]) {
    const s = scene({ seul: true, masse: 0.05, ...o }); avant?.(s); morts(s); assert.equal(vit(s), false, dit);
  }
  const s = scene({ seul: true, masse: 0.05 }); morts(s); assert.equal(vit(s), true, 'témoin');
});

test('274, l\'usure : quand il a une voisine plus épaisse, il s\'y réfugie comme avant, et ta merci le suit', () => {
  const s = scene(), { monde, b } = s; monde.m[COEUR] = 0.05; morts(s); assert.equal(monde.proprio[COEUR], 0, 'sa cellule est morte'); assert.notEqual(b.etat.coeurs[0].cellule, COEUR); assert.equal(aMerci(monde, 2, 1), true);
  monde.tic++; finirMercis(monde); assert.equal(aMerci(monde, 2, 1), true);
});

test('274, le Phage : la cellule de son cœur, infectée depuis trente tics, attend ton choix ; sa voisine infectée meurt', () => {
  const s = scene({ seul: true }), { monde } = s; naitre(monde, s.b, ix(12, 7), 1); installerPhage(monde, { source: [{ x: 20, y: 2 }, { x: 21, y: 2 }, { x: 22, y: 2 }] });
  const infecter = () => { for (const i of [COEUR, ix(12, 7)]) { if (monde.proprio[i] === 0) continue; monde.iota[i] = 1; monde.tPhage[i] = PHAGE.tics; } }; infecter(); const m = matiere(monde, 0); morts(s);
  assert.equal(vit(s), true); assert.equal(monde.proprio[ix(12, 7)], 0, 'témoin'); assert.equal(monde.etatJ2.phage.morts, 1, 'le relevé du Phage ne compte que la morte'); assert.ok(Math.abs(matiere(monde, 0) - m) < 1e-9);
  finirMercis(Object.assign(monde, { tic: FIN })); infecter(); morts(s); assert.equal(vit(s), false, 'ta merci passée');
});

test('274, la coupe : le trait s\'arrête avant un cœur, le tien comme celui d\'une troisième ; déjà vrai, merci ou non', () => {
  for (const [org, x0, x1] of [[1, 8, 12], [3, 12, 8]]) for (const libre of [false, true]) {
    const s = scene({ libre }), O = s.monde.organismes[org]; O.etat.jetons.forEach(j => { j.etat = 0; });
    couperEtranger(s.monde, { type: 'couper', org, cible: 2, x0, y0: 7, x1, y1: 7 }); assert.equal(vit(s), true, `coupe de ${org}, ${libre ? 'libre' : 'à merci'} : ${JSON.stringify(s.monde.evenements.slice(-2))}`);
  }
});

const SCALPEL = { type: 'scalpel', annonces: [1799], prelevements: [3599], cellules: 3, cicatrice: { rayon: COUPE.cicatrice / 5, duree: COUPE.dureeCicatrice } };
test('274, le scalpel et la lampe : ils ne prennent que tes cellules à toi ; posés sur son cœur, ils le laissent ; déjà vrai, merci ou non', () => {
  for (const libre of [false, true]) {
    const s = scene({ libre }), { monde } = s, O = monde.etatJ2.observateur, prise = ix(9, 7); configurerObservateur(monde, SCALPEL);
    Object.assign(O.annonces[0], { genre: 1, etat: 0, tEffet: 3599, fin: 3599, n: 2, c0: COEUR, c1: prise, c2: -1 }); monde.tic = 3599; finDeRonde(monde);
    assert.equal(monde.proprio[prise], 0, 'témoin : la tienne sort'); assert.equal(vit(s), true, 'le scalpel');
    const t = scene({ libre }), Q = t.monde.etatJ2.observateur; configurerObservateur(t.monde, SCALPEL); Object.assign(Q, { forme: 1, lampeRayon: 2, lampeCicatrice: 60 });
    Object.assign(Q.annonces[0], { genre: 2, etat: 1, tEffet: 1, fin: 600, cx: 10, cy: 7 }); t.monde.tic = 5; effetsDates(t.monde); assert.equal(t.monde.proprio[prise], 0, 'témoin : la tienne brûle'); assert.equal(vit(t), true, 'la lampe');
  }
});

test('274, Dévorer par une troisième rivale qui l\'a aussi à sa merci : refusé tant que tu peux choisir ; ton choix passe, et le sien ensuite', () => {
  const s = scene(); rendre(s.monde, 1, 3); traiter(s.monde, { type: 'traiter', org: 3, cible: 2, acte: 'devorer' }); assert.equal(vit(s), true); assert.equal(aMerci(s.monde, 2, 3), true, 'elle garde sa merci');
  traiter(s.monde, { type: 'traiter', org: 1, cible: 2, acte: 'devorer' }); assert.equal(s.b.n, 0, 'le tien passe');
  const t = scene({ libre: true }); rendre(t.monde, 1, 3); traiter(t.monde, { type: 'traiter', org: 3, cible: 2, acte: 'devorer' }); assert.equal(t.b.n, 0, 'témoin : sans ta merci, elle dévore');
});

test('274, la fonte : un cœur provisoire à ta merci ne fond pas dans un autre avant ton choix ; un autre qui fond ne lui prend pas sa merci', () => {
  const trois = h => { const s = scene({ libre: true }), { monde, b } = s; b.etat.coeurs[0].provisoire = 1; for (const y of [5, 9]) { b.etat.coeurs.push(nouveauCoeur(monde.K, ix(10, y), 0, 1)); monde.tissu[ix(10, y)] = 1; } for (let y = 5; y <= 9; y++) monde.corps[ix(10, y)] = 1; monde.travail.nCorps = 0; rendre(monde, 0, 1, h); return s; };
  for (const h of [1, 2]) {
    const s = trois(h), H = s.b.etat.coeurs[h]; coeursProvisoires(s.monde); assert.ok(s.b.etat.coeurs.includes(H), `le cœur de rang ${h} attend`); assert.equal(s.b.etat.coeurs.length, 2, 'témoin : l\'autre a fondu');
    finirMercis(Object.assign(s.monde, { tic: 2 })); const l = s.monde.etatJ2.mercis[0]; assert.equal(l.org, 2, 'ta merci tient'); assert.equal(s.b.etat.coeurs[l.coeur], H, 'et c\'est bien lui qu\'elle montre');
  }
  const s = trois(1); s.monde.etatJ2.mercis[0].org = 0; coeursProvisoires(s.monde); assert.equal(s.b.etat.coeurs.length, 1, 'témoin : sans merci, les deux fondent');
});
