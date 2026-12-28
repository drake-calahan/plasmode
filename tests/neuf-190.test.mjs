// Décision 190 du J3 (cahier, § 0.72), points (a) et (b) : ce que le sixième joueur neuf a lu de faux sur ses Appels (docs/v2/s1/neuf-s1-1-f.md, point 6, 2).
// « N'avance plus : il attend du sucre » s'écrivait à 0:05 pendant que le bras avançait, et quand la vraie cause était son propre [D'abord].
// (c) Une bulle posée sur « Poussée d'Azur dans 2 s » cachait le temps de l'adversaire.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2i.mjs. Mesure contre le monde : tools/sondes/sucre-190.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { feuilleDe, modeleHud, disposition } from '../src/interface/hud.js';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { lireLieu } from '../tools/automates/scriptes.mjs';

const AZUR = 2, W = 104, net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const TETE = [66, 52], APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, AUTRE = { numero: 5, x: 52, y: 80, t0: 160, type: F.TYPES_EPINGLE.etendue };
const CORPS = [...goutte(52, 52), ...segment(55, 52, ...TETE)];   // un bras droit vers l'est ; sa tête en (66, 52), l'Appel en (80, 52)
const BARRE = segment(67, 48, 67, 56).map(([x, y]) => [x, y, AZUR]);
// (`servie` : les pointes que l'épingle a servies depuis un pouls ; aucune, sauf où un essai le dit)
const ordre = ({ o = 2, dabord = 0, servie = 0, sans = 0, reste = 240 } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[0] = o; l[1] = dabord; l[2] = servie; l[3] = 0; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = 1; l[16] = reste; return l; };
/** Une trame au tic `tic` ; `ordres` : une ligne du champ 50 par épingle ; `visent` : les pointes qui visent une plaie (PL_PLAIE). */
function lire(tic, { corps = CORPS, etrangers = [], plaies = [], visent = [], epingles = [APPEL], ordres = epingles.map(() => ordre()) } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles, jetons: { libres: 1 }, tic, s1: { ordres },
    j2: { ...codeAzur(corps.length, etrangers.length), mercisCicatrices: [...Array.from({ length: 4 }, () => [F.VIDE, 0, 0, 0]), ...plaies] } }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; });
  for (const [x, y] of visent) v.porteeLame[y * W + x] |= F.PL_PLAIE;
  return v;
}
const plus = n => ({ corps: [...CORPS, ...(n > 0 ? segment(67, 52, 66 + n, 52) : [])] });
/** Les états du bras, chacun depuis son tic, tenus jusqu'au tic `fin` : `[tic, le mot de l'étiquette de l'épingle `numero`]` à chaque changement, le temps d'une plaie à part. */
function mots(etats, fin, { r = creerRessenti(), numero = 3 } = {}) {
  const L = []; let mot;
  for (let tic = etats[0][0]; tic <= fin; tic++) {
    r.trame(lire(tic, etats.filter(([t]) => t <= tic).at(-1)[1]));
    const s = r.modele.services.find(q => q.numero === numero), m = (s?.mot ?? null) === null ? null : net(s.mot).replace(/ \d+:\d\d$/, '');
    if (m !== mot) { L.push([tic, m]); mot = m; }
  }
  return L;
}
const SUCRE_DIT = 'il attend du sucre', BARRE_DIT = 'Azur lui barre le passage', PLAIE_DIT = 'une plaie l\'arrête encore';

// ---------------------------------------------------------------- (a) « il attend du sucre » : dix secondes sans progrès

test('190 (a) : « il attend du sucre » se dit après dix secondes sans avancer ; les autres causes, après cinq', () => {
  assert.deepEqual(mots([[300, {}]], 410), [[300, null], [400, SUCRE_DIT]]);
  assert.deepEqual(mots([[300, { etrangers: BARRE }]], 360), [[300, null], [350, BARRE_DIT]]);
  assert.deepEqual(mots([[300, { visent: [TETE], plaies: [[...TETE, 3, 900]] }]], 360), [[300, null], [350, PLAIE_DIT]]);
});

test('190 (a) : un bras qui pousse lentement, une cellule toutes les neuf secondes, n\'attend rien ; dix secondes après sa dernière cellule, si', () => {
  assert.deepEqual(mots([[300, plus(0)], [390, plus(1)], [480, plus(2)], [570, plus(3)]], 675), [[300, null], [670, SUCRE_DIT]]);
  // le compte de la règle (OR_SANS_PROGRES, relevé tous les dix tics) ne le dit pas plus tôt : l'écran a vu avancer le bras
  assert.deepEqual(mots([[300, plus(0)], [350, { ...plus(1), ordres: [ordre({ sans: 140 })] }]], 455), [[300, null], [450, SUCRE_DIT]]);
});

test('190 (a) : une épingle que l\'écran voit pour la première fois (une partie reprise) garde le temps que la règle a compté', () => {
  const reprise = sans => mots([[300, { ordres: [ordre({ sans })] }]], 330); assert.deepEqual(reprise(100), [[300, SUCRE_DIT]]); assert.deepEqual(reprise(90), [[300, null], [310, SUCRE_DIT]]);
  // le jalon suivant d'une Route est une autre cible : son compte repart, celui de la règle aussi
  const route = x => ({ epingles: [{ ...APPEL, x, type: F.TYPES_EPINGLE.route }], ordres: [ordre({ o: F.TYPES_EPINGLE.route })] });
  assert.deepEqual(mots([[300, route(80)], [350, route(84)]], 455), [[300, null], [450, 'elle attend du sucre']]);
});

test('190 (a) : quand ce qui l\'arrêtait finit, le mot d\'avant s\'efface ; « il attend du sucre » ne prend sa place que dix secondes après son dernier progrès', () => {
  // (et la plus fréquente des huit dernières secondes, comme tout premier mot)
  assert.deepEqual(mots([[300, { etrangers: BARRE }], [360, {}]], 405), [[300, null], [350, BARRE_DIT], [370, null], [400, SUCRE_DIT]]);
});

// (190-1) Dix secondes seules laissaient 20,1 % de mots suivis d'une avance en deux secondes, graines 11 à 30 : une pointe servie mange encore, sa cellule vient. Le champ 50 le dit.
test('190 (a) : un bras dont une pointe est servie n\'attend pas de sucre, il pousse : le mot attend qu\'aucune ne le soit depuis un pouls, ou dix-huit secondes ; écrit, il reste jusqu\'à ce que le bras avance', () => {
  const servie = n => ({ ordres: [ordre({ servie: n })] });
  assert.deepEqual(mots([[300, servie(3)]], 485), [[300, null], [480, SUCRE_DIT]], 'toujours servie');
  assert.deepEqual(mots([[300, servie(3)], [430, servie(0)]], 440), [[300, null], [430, SUCRE_DIT]], 'plus servie à treize secondes');
  assert.deepEqual(mots([[300, servie(0)], [410, servie(3)], [470, { ...servie(3), ...plus(1) }]], 480), [[300, null], [400, SUCRE_DIT], [475, null]], 'servie de nouveau, puis il avance');
  // une autre cause n'attend pas : une pointe servie bute aussi sur une rivale
  assert.deepEqual(mots([[300, { ...servie(3), etrangers: BARRE }]], 355), [[300, null], [350, BARRE_DIT]]);
  // là où la règle ne compte pas ses pointes servies (−1), l'étiquette se tait et la feuille garde les dix secondes
  { const r = creerRessenti(), causes = fin => { mots([[300, servie(-1)]], fin, { r }); return r.modele.arrets.map(a => [a.cause, a.t0]); }; assert.deepEqual(causes(405), [['sucre', 400]]); }
});

// (décision 225 f, lot T2b-4) « Il attend du sucre » et « l'épingle 2 passe d'abord » disent le même manque, une pointe que rien ne sert ; laquelle, ce qu'une autre épingle vient de
// recevoir le décide. Quand l'un remplaçait l'autre juste avant l'heure, chacun se comptait seul, et le mot attendait encore jusqu'à quatre secondes que le neuf soit le plus fréquent
test('225 (f) : le manque de sucre se compte d\'une seule pièce ; quand une autre épingle se met à manger, le mot naît à dix secondes et non quatre secondes plus tard', () => {
  const autre = n => ({ epingles: [APPEL, AUTRE], ordres: [ordre({ servie: 0 }), ordre({ servie: n })] });
  assert.deepEqual(mots([[300, autre(0)], [395, autre(40)]], 445), [[300, null], [400, 'l\'épingle 2 passe d\'abord']], 'l\'autre mange depuis une demi-seconde');
  assert.deepEqual(mots([[300, autre(40)], [395, autre(0)]], 445), [[300, null], [400, SUCRE_DIT]], 'l\'autre ne mange plus');
  // une cause d'un autre remède, elle, se mesure toujours à chacune des deux : devant une plaie, le bras le dit dès qu'elle l'a arrêté plus souvent que le sucre, et plus souvent que l'autre
  assert.deepEqual(mots([[300, autre(0)], [365, autre(40)], [385, { ...autre(40), visent: [TETE], plaies: [[...TETE, 3, 900]] }]], 425), [[300, null], [414, PLAIE_DIT]]);
  // (décision 233 a) barré, il attend en plus un pouls sans pas libre ; le dernier est au tic 384. Forme d'avant, qui faisait ici la preuve de la ligne d'au-dessus : « Azur lui barre le passage » dès le tic 414
  assert.deepEqual(mots([[300, autre(0)], [365, autre(40)], [385, { ...autre(40), etrangers: BARRE }]], 450), [[300, null], [444, BARRE_DIT]]);
  // et un mot déjà écrit tient son pouls, puis cède à la plus fréquente des deux, comme avant : il ne change pas à chaque bouchée de l'autre
  assert.deepEqual(mots([[300, autre(0)], [450, autre(40)]], 500), [[300, null], [400, SUCRE_DIT], [489, 'l\'épingle 2 passe d\'abord']]);
});

/** Une vraie partie de `lieu`, `ordres` : [[tic, commande], …] ; `voir(v, modele, m)` après chaque tic jusqu'à `fin`. */
function jouer(lieu, graine, ordres, fin, voir) {
  const P = creerPartie(lireLieu(lieu), { graine }), m = mondeDe(P), lecteur = F.creerLecteur(), r = creerRessenti(); let k = 0;
  while (m.tic < fin) {
    while (k < ordres.length && ordres[k][0] <= m.tic) { const c = ordres[k++][1]; soumettreJoueur(P, typeof c === 'function' ? c(m) : c); }
    if (avancerPartie(P, 1) === 0) break;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer); r.trame(v); voir(v, r.modele, m, r); rendreTrame(P, t.buffer);
  }
}
const vers = (x, y) => ({ type: 'appeler', x, y, typeAppel: 'etendue' });

test('190 (a) : aux dix premières secondes de vraies parties, deux Appels posés au départ, aucun mot « sucre » (l\'écran le disait à 0:05, son bras avançait dans la seconde)', () => {
  let tics = 0; const tot = [];
  for (const graine of [1, 2, 5]) jouer('contact', graine, [[0, vers(47, 55)], [0, vers(34, 36)]], 100, (v, modele, m) => { tics++; for (const a of modele.arrets) if (a.cause === 'sucre') tot.push([graine, m.tic, a.numero]); });
  assert.ok(tics >= 290, `${tics} tics`); assert.deepEqual(tot, []);
});

// ---------------------------------------------------------------- (b) [D'abord] est une cause

// l'Appel 3 ne reçoit rien, l'Appel 5 porte « d'abord » : il est l'épingle 2 des feuilles
const DEUX = { epingles: [APPEL, AUTRE], ordres: [ordre({ servie: 0 }), ordre({ dabord: 1, servie: 40 })] };
const DABORD_DIT = 'l\'épingle 2 passe d\'abord', OPTIONS = ['appel', 'poussee', 'priorite', 'tenir', 'coupe', 'morsure'];

test('190 (b) : une épingle qui passe derrière celle qui porte « d\'abord » le dit après cinq secondes, par son numéro ; celle-là ne le dit pas d\'elle-même', () => {
  assert.deepEqual(mots([[300, DEUX]], 420), [[300, null], [350, DABORD_DIT]]); conforme(DABORD_DIT);
  // (servie, elle n'attend du sucre qu'à dix-huit secondes : 190 (a), plus haut ; la première forme de cet essai l'attendait à dix)
  assert.deepEqual(mots([[300, DEUX]], 485, { numero: 5 }), [[300, null], [480, SUCRE_DIT]], 'elle passe d\'abord et n\'avance pas : du sucre');
  assert.deepEqual(mots([[300, { ...DEUX, ordres: [ordre(), ordre({ dabord: 1 })] }]], 405, { numero: 5 }), [[300, null], [400, SUCRE_DIT]], 'elle passe d\'abord, rien ne la sert : du sucre, elle n\'est pas derrière elle-même');
  // (la décision écrivait « que rien ne sert ») derrière elle, une épingle reçoit encore des miettes, 1 à 15 pointes par pouls contre 80 à 200 dans de vraies parties : elle
  // passe après, tout autant ; servie autant ou plus que l'autre, non ; −1 : la trame ne sait pas ce qui la sert
  // (décision 208, lot T2b-4 ; causes-208) sans « d'abord » nulle part, celle que rien ne sert passe après aussi, et le dit à dix secondes : dans le monde, 9 de ces bras sur 10 ont du
  // sucre à leur pointe, et c'est une autre qui est mieux placée ; forme d'avant : « il attend du sucre »
  assert.deepEqual(mots([[300, { ...DEUX, ordres: [ordre({ servie: 15 }), ordre({ dabord: 1, servie: 80 })] }]], 420), [[300, null], [350, DABORD_DIT]]);
  assert.deepEqual(mots([[300, { ...DEUX, ordres: [ordre({ servie: 40 }), ordre({ dabord: 1, servie: 40 })] }]], 485), [[300, null], [480, SUCRE_DIT]]);
  assert.deepEqual(mots([[300, { ...DEUX, ordres: [ordre({ servie: 0 }), ordre({ servie: 40 })] }]], 420), [[300, null], [400, DABORD_DIT]]);
  assert.deepEqual(mots([[300, { ...DEUX, ordres: [ordre({ servie: -1 }), ordre({ dabord: 1, servie: -1 })] }]], 420), [[300, null]], 'sans le service de la trame, aucun mot de service');
});

test('190 (b) : la septième cause vient après l\'usure et avant le sucre', () => {
  assert.deepEqual(mots([[300, { ...DEUX, etrangers: BARRE }]], 360), [[300, null], [350, BARRE_DIT]]);
  assert.deepEqual(mots([[300, { ...DEUX, corps: [...CORPS, [67, 52]], etrangers: [[68, 53, AZUR]] }], [301, { ...DEUX, etrangers: [[68, 53, AZUR]] }]], 351).at(-1), [350, 'ce bras s\'use contre Azur']);
  // un remède à elle : dès que la cause vraie en demande un autre, elle cède aux conditions de 187 (a), et de même quand [D'abord] est retiré
  assert.deepEqual(mots([[300, DEUX], [380, { ...DEUX, visent: [TETE], plaies: [[...TETE, 3, 900]] }]], 390).at(-1), [385, PLAIE_DIT]);
  // (décision 233 a) la voie barrée, après un pouls sans pas libre : le dernier est au tic 379. Forme d'avant : au tic 385
  assert.deepEqual(mots([[300, DEUX], [380, { ...DEUX, etrangers: BARRE }]], 460).at(-1), [439, BARRE_DIT]);
  assert.deepEqual(mots([[300, DEUX], [355, { ...DEUX, ordres: [ordre({ servie: 5 }), ordre({ servie: 40 })] }]], 482).slice(-2), [[355, null], [480, SUCRE_DIT]]);   // (décision 278 b) il part au tic où plus rien ne passe avant lui ; forme d'avant : au tic 370
});

test('190 (b) : le numéro est celui des feuilles à cet instant ; la carte, la feuille et le carnet le disent, avec quoi faire, une seule fois', () => {
  const r = creerRessenti(), L = [], lu = (tic, o) => { const v = lire(tic, o); r.trame(v); for (const a of r.annonces()) if (a.cle === 'arret') L.push(net(a.texte)); return v; };
  let v; for (let tic = 300; tic <= 350; tic++) v = lu(tic, DEUX);
  const s = r.modele.services.find(q => q.numero === 3); assert.deepEqual(s.mots.map(net), [`1 · ${DABORD_DIT}`]); assert.deepEqual(s.motsNus.map(net), ['L\'épingle 2 passe d\'abord']);
  assert.deepEqual(L, ['Ton Appel vers la droite n\'avance plus : l\'épingle 2 passe d\'abord.']); L.forEach(conforme);
  const feuille = feuilleDe(v, { genre: 'epingle', numero: 3 }, { notions: OPTIONS, actes: [], arrets: r.modele.arrets }).pourquoi.map(net);
  assert.equal(feuille[0], 'L\'épingle 2 passe d\'abord. Retire-lui [D\'abord], ou attends qu\'elle arrive.'); conforme(feuille[0]);
  assert.equal(feuille.filter(t => /passe d'abord/.test(t)).length, 1, feuille.join(' | '));
  // une épingle posée avant les deux se lève : celle qui passe d'abord change de numéro, le mot aussi, au tic même
  const u = creerRessenti(), avant = { ...APPEL, numero: 1, x: 24, y: 52 }, trois = { epingles: [avant, APPEL, AUTRE], ordres: [ordre({ servie: 0 }), ordre({ servie: 0 }), ordre({ dabord: 1, servie: 40 })] };
  assert.deepEqual(mots([[300, trois], [355, DEUX]], 356, { r: u }), [[300, null], [350, 'l\'épingle 3 passe d\'abord'], [355, DABORD_DIT]]);
});

test('190 (b) : derrière une épingle « d\'abord », le temps d\'une épingle ne court pas (154 g) : rien n\'annonce qu\'elle s\'éteint', () => {
  const tard = { ...DEUX, ordres: [ordre({ servie: 0, sans: 200, reste: 120 }), ordre({ dabord: 1, servie: 40 })] }, r = creerRessenti(); for (let tic = 300; tic <= 350; tic++) r.trame(lire(tic, tard));
  const s = r.modele.services.find(q => q.numero === 3); assert.deepEqual([s.use, s.mots.map(net)], [null, [`1 · ${DABORD_DIT}`]]);
  // celle qui passe d'abord, elle, s'éteint
  const elle = { ...DEUX, ordres: [ordre({ servie: 0 }), ordre({ dabord: 1, servie: 40, sans: 200, reste: 120 })] }, q = creerRessenti(); for (let tic = 300; tic <= 301; tic++) q.trame(lire(tic, elle));
  assert.match(net(q.modele.services.find(k => k.numero === 5).use), /^Ton Appel s'éteint dans 0:12/);
});

test('190 (b) : éteinte, elle le dit au passé', async () => {
  const { motArretPasse, ligneUsure } = await import('../src/interface/textes/ressenti.js');
  // (décision 245 d, lot T2b-15) sans numéro : les épingles ont pu changer de rang depuis ; forme d'avant : « l'épingle 2 passait d'abord »
  assert.equal(net(motArretPasse({ cause: 'dabord', rang: 2 })), 'une autre épingle passait d\'abord'); assert.equal(net(ligneUsure(5, 0, { cause: 'dabord', rang: 2 })), 'Ton Appel vers la droite s\'est éteint : une autre épingle passait d\'abord.');
});

test('190-2 : dans de vraies parties, deux Appels et [D\'abord] à l\'un : l\'autre dit « l\'épingle passe d\'abord », jamais « sucre », tant que l\'épingle qui passe d\'abord est là', () => {
  let dits = 0; const faux = [];
  for (const [lieu, graine, a, b] of [['contact', 5, vers(47, 55), vers(34, 36)], ['contact', 9, vers(34, 40), vers(47, 55)], ['detour', 31, vers(30, 40), vers(74, 40)]]) {
    let derriere = 0;   // l'Appel qui passe après, et depuis combien de tics
    jouer(lieu, graine, [[0, a], [0, b], [60, m => ({ type: 'prioriser', epingle: m.organismes[1].etat.intentions[1].n })]], 700, (v, modele, m) => {
      const I = m.organismes[1].etat.intentions, d = m.organismes[1].epingleDabord[0], e = I.find(q => q.n !== d); derriere = d !== 0 && e !== undefined ? derriere + 1 : 0;
      const q = e === undefined ? undefined : modele.arrets.find(w => w.numero === e.n); if (derriere < 80 || q === undefined) return;
      if (q.cause === 'sucre') { if (faux.length < 9) faux.push([lieu, graine, m.tic]); } else if (q.cause === 'dabord') { dits++; assert.equal(q.rang, I.findIndex(w => w.n === d) + 1); }
    });
  }
  assert.deepEqual(faux, []); assert.ok(dits >= 150, `${dits} tics`);
});

// ---------------------------------------------------------------- (c) aucun compte à rebours de l'adversaire sous une bulle

const TAILLES = [[1400, 966], [823, 707], [390, 844]], G = F.GENRES_INTENTION, S_ = F.GENRES_ANNONCE.prelevement;
const couvert = (b, q) => Math.max(0, Math.min(b.x + b.l, q.x + q.l) - Math.max(b.x, q.x)) * Math.max(0, Math.min(b.y + b.h, q.y + q.h) - Math.max(b.y, q.y));
/** Une trame où Azur annonce `annonce` ([genre, x, y, tic]) et où un scalpel vise `scalpel` ([x, y]). */
const datee = ({ annonce = null, scalpel = null, tic = 300 } = {}) => {
  const v = F.creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: [[70, 60, AZUR], [71, 60, AZUR]], epingles: [], jetons: { libres: 1 }, tic, s1: { ordres: [] },
    j2: { ...codeAzur(CORPS.length, 2), ...(annonce ? { intentionsAutres: [[2, annonce[0], annonce[1], annonce[2], 0, annonce[3]]] } : {}), ...(scalpel ? { annonces: [[S_, 200, 1000, 1100, 0, scalpel[1] * W + scalpel[0], scalpel[1] * W + scalpel[0] + 1, 3, 0, 0, 0, 0]] } : {}) } }));
  v.revele.forEach((_, i) => { v.revele[i] = 1; }); return v;
};
const page = async ([l, h]) => {
  const { casesBarre } = await import('../src/interface/ordres.js'), d = disposition(l, h, { j2: true, u1: true, barre: casesBarre(OPTIONS) }), camera = creerCamera({ largeur: W, hauteur: W, j2: true });
  redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 }); return { d, camera };
};
const bulleSur = (x, y, id = 'tenir') => ({ id, titre: '', texte: 'Ce bras s\'amincit : tiens-le', partante: false, bouton: null, ancre: { genre: 'monde', x, y, place: null } });

test('190 (c) : aux trois tailles, où que soient la bulle et l\'annonce, une bulle ne couvre ni « Poussée d\'Azur dans 2 s » ni « Scalpel 0:12 »', async () => {
  const { placesDatees } = await import('../src/interface/lentilles.js'); assert.equal(typeof placesDatees, 'function', 'lentilles.js : placesDatees, pas encore');
  for (const taille of TAILLES) {
    // au téléphone, la bulle a sa place sous le disque, sauf quand une feuille l'a prise
    // (refondu, décisions 206 d et 208 b 4 : la bulle est à la ligne du bas, les annonces lues ici sont donc au bas du disque ; forme d'avant : six points au milieu, [30, 30] à [78, 56], la bulle à côté)
    const { d, camera } = await page(taille), etat = taille[0] === 390 ? { feuille: { genre: 'bilan' } } : {}; let avant = 0; const mal = [];
    for (const [ax, ay] of [[52, 92], [40, 90], [62, 92], [46, 84], [70, 88], [56, 80]]) for (const [dx, dy] of [[-6, -9], [0, -4], [4, 5], [10, -8], [14, 0], [-12, 6]]) for (const scalpel of [false, true]) {
      const v = datee(scalpel ? { scalpel: [ax + dx, ay + dy] } : { annonce: [G.poussee, ax + dx, ay + dy, 320] }), D = placesDatees(v, camera, d.e, []); assert.equal(D.length, 1, `${scalpel ? 'scalpel' : 'annonce'} ${ax + dx}, ${ay + dy}`);
      const pose = datees => modeleHud({ vue: v, etat, camera, disposition: d, notions: OPTIONS, bulle: bulleSur(ax, ay), datees }).bulle;
      if (couvert(pose(undefined), D[0]) > 0) avant++;
      if (couvert(pose(D), D[0]) > 0) mal.push([ax, ay, dx, dy, scalpel]);
    }
    assert.ok(avant >= 3, `${taille} : sans la règle, ${avant} fois couverte`); assert.deepEqual(mal, [], taille.join(' × '));
  }
});

test('190 (c) : une bulle déjà posée s\'en va ailleurs à l\'image où l\'annonce arrive dessous ; le modèle repris d\'une image à l\'autre aussi', async () => {
  const { placesDatees } = await import('../src/interface/lentilles.js'), { versEcran } = await import('../src/interface/camera.js');
  for (const taille of TAILLES) {
    const { d, camera } = await page(taille), sortie = {}, D = [], image = v => ({ ...modeleHud({ vue: v, camera, disposition: d, notions: OPTIONS, bulle: bulleSur(66, 52), datees: placesDatees(v, camera, d.e, D) }, sortie).bulle });
    const a = image(datee({ tic: 299 })), b = image(datee({ tic: 300 })); assert.deepEqual([b.x, b.y], [a.x, a.y], 'elle tient sa place');
    // la cellule dont le mot s'écrirait au milieu de la bulle
    let sous = null; for (let y = 6; y < 102 && sous === null; y++) for (let x = 6; x < 98; x++) { const p = versEcran(camera, x + 0.5, y + 0.5); if (Math.abs(p.x - a.x - a.l / 2) < 8 && Math.abs(p.y - 18 - a.y - a.h / 2) < 8) { sous = [x, y]; break; } }
    if (sous === null) { assert.equal(taille[0], 390, `${taille} : la bulle est sur le disque`); continue; }   // au téléphone, elle est sous le disque : rien ne s'y écrit
    const v = datee({ annonce: [G.coupe, ...sous, 340], tic: 301 }), c = image(v), q = placesDatees(v, camera, d.e, [])[0];
    assert.ok(couvert(a, q) > 0, `${taille} : le témoin, l'annonce est sous la bulle`); assert.equal(couvert(c, q), 0, taille.join(' × '));
  }
});

test('190 (c) : seul un temps daté pèse ainsi — ni le reste de ta Poussée ni « Azur vient manger » ; une bulle du bord (sous l\'Économie) cède aussi la place', async () => {
  const { placesDatees } = await import('../src/interface/lentilles.js'), { d, camera } = await page([1400, 966]);
  assert.deepEqual(placesDatees(datee({ annonce: [G.appelGisement, 60, 40, -1] }), camera, d.e, []), []);
  // affamée, elle « vient manger » : une étiquette, sans temps
  { const { boitesAnnonces } = await import('../src/interface/annonces.js'), { soucheDe } = await import('../src/interface/lentilles.js'), faim = datee({ annonce: [G.appelGisement, 60, 40, -1] }); faim.vivres[F.VI_FAIM] = 1;
    assert.equal(boitesAnnonces(faim, camera, d.e, t => 7.5 * t.length, soucheDe, []).length, 1, '« Azur vient manger » s\'écrit'); assert.deepEqual(placesDatees(faim, camera, d.e, []), []); }
  assert.deepEqual(placesDatees(datee(), camera, d.e, [{}, {}]), [], 'la liste reprise ne garde rien d\'avant');
  // (T2b-16, décision 244) Formes d'avant : « Délié : une part de ton corps… »
  const bulle = { id: 'delie', titre: '', texte: 'Bras coupé : la part coupée coûte.', partante: false, bouton: null, ancre: { genre: 'place', x: 0, y: 0, place: 'economie' } }, v = datee(), pose = datees => ({ ...modeleHud({ vue: v, camera, disposition: d, notions: OPTIONS, bulle, datees }).bulle });
  const a = pose([]), q = { x: a.x + 20, y: a.y + 10, l: 150, h: 18 }; assert.equal(couvert(pose([q]), q), 0);
});

test('190 (c) : la page donne au HUD les places des étiquettes datées à chaque image où une bulle, un refus ou un message se montre', async () => {
  const { readFileSync } = await import('node:fs');
  // (la suite n'ouvre pas principal.js : sa ligne s'y lit)
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /entreeHud\.datees = entreeHud\.bulle === null && entreeHud\.etat\.refus === null && entreeHud\.etat\.message === null \? AUCUNE_DATEE : placesDatees\(vue, camera, d\.e, datees\)/);   // (refondu, T2b-2, décision 260 a 2 : le bandeau d'un refus aussi s'en écarte. Forme d'avant : « entreeHud.bulle === null ? »)
});

test('190-3 : dans une vraie partie, Le détour joué par l\'automate à l\'écran, graine 2, jusqu\'à 3:12 : aucune image où une bulle couvre une étiquette datée, aux trois tailles (à 3:00, en 823 × 707, la bulle « Menace » mordait sur « Scalpel 2:59 »)', async () => {
  // (refondu à la décision 182 (a) du J3 : la partie change avec la Poussée du Scripté, qui laisse 299 images de bulle au lieu de 300 passées ; quatre secondes de plus. Forme
  // d'avant : « { duree: 1840 } »)
  // (refondu à la décision 209 du J3 : [D'abord] ne se propose plus, et sa bulle tenait trente de ces images, du tic 465 au tic 494 ; 297 images au lieu de 327. Quatre secondes de
  // plus, les mêmes bornes. Forme d'avant : « jusqu'à 3:04 », « { duree: 1880 } »)
  const { bullesDe, chargerEcran } = await import('../tools/sondes/bulles-190.mjs'), B = bullesDe(await chargerEcran(), 'detour', 2, { duree: 1920 });
  assert.deepEqual(B.map(b => [b.taille, b.couvertes, b.cas]), TAILLES.map(t => [t.join('x'), 0, []])); assert.ok(B.every(b => b.datees >= 30 && b.images > 300), JSON.stringify(B.map(b => [b.images, b.datees])));
});

// ---------------------------------------------------------------- (d) la Poussée vers un bras arrêté

const ARRET = { coupe: {}, plaie: { fin: 420 }, rivale: { org: AZUR }, mur: {}, dabord: { rang: 2 }, usure: { org: AZUR }, sucre: {} };
// (refondu à la décision 182 (a) du J3, § 0.64 : une Poussée fait son chemin sans jeton de plus ni attrait à partager, [D'abord] vers une autre épingle ne l'arrête plus ; forme
// d'avant : « FERMEES = ['coupe', 'plaie', 'rivale', 'mur', 'dabord'] »)
const FERMEES = ['coupe', 'plaie', 'rivale', 'mur'];
const arrete = (cause, numero = 3) => ({ numero, cause, depuis: 250, fin: 0, org: 0, rang: 0, reste: false, route: false, ...ARRET[cause] });
/** Une trame où le cœur est repu, la Poussée permise, avec ces épingles. */
const repue = (epingles, tic = 300) => {
  const v = lire(tic, { epingles }); v.coeurs[F.CO_X] = 52; v.coeurs[F.CO_Y] = 52; v.coeurs[F.CO_REPU] = 1; v.coeurs[F.CO_TRESOR] = 40; return v;
};
const seulRepu = async () => { const { creerRencontres, BULLES } = await import('../src/interface/rencontres.js'); return creerRencontres({ lieu: 'contact', notions: ['poussee'], vues: ((1 << BULLES.length) - 1) & ~(1 << BULLES.indexOf('repu')) }); };

test('190 (d) : la bulle « Cœur repu » ne propose pas de pousser vers une épingle que coupe, plaie, rivale ou mur arrête : elle désigne la suivante, ou attend', async () => {
  const vise = R => { const b = R.bulle(); return b === null ? null : [b.id, b.ancre.x, b.ancre.y]; };
  for (const cause of Object.keys(ARRET)) {
    const R = await seulRepu(); R.trame(repue([APPEL, AUTRE]), 30, {}, [arrete(cause)]);
    assert.deepEqual(vise(R), FERMEES.includes(cause) ? ['repu', AUTRE.x, AUTRE.y] : ['repu', APPEL.x, APPEL.y], cause);
    const S = await seulRepu(); S.trame(repue([APPEL]), 30, {}, [arrete(cause)]);
    if (!FERMEES.includes(cause)) continue;
    assert.equal(vise(S), null, `${cause} : aucune autre épingle`);
    S.trame(repue([APPEL], 310), 31, {}, []); assert.deepEqual(vise(S), ['repu', APPEL.x, APPEL.y], `${cause} : plus rien ne l'arrête, la bulle n'était pas perdue`);
  }
});

test('190 (d) : montrée, la bulle quitte l\'épingle qu\'une cause arrête, pour une autre ou pour rien', async () => {
  const R = await seulRepu(); R.trame(repue([APPEL, AUTRE]), 30, {}, []); assert.equal(R.bulle().ancre.x, APPEL.x);
  R.trame(repue([APPEL, AUTRE], 310), 31, {}, [arrete('plaie')]); assert.deepEqual([R.bulle().ancre.x, R.bulle().ancre.y], [AUTRE.x, AUTRE.y]);
  R.trame(repue([APPEL, AUTRE], 320), 32, {}, [arrete('plaie'), arrete('rivale', 5)]); assert.equal(R.bulle(), null);
});

// (refondu à la décision 182 (b) du J3, § 0.64 : cette Poussée ne part plus et ne coûte rien ; l'aperçu se ferme et la ligne du refus dit la cause, dans les mêmes mots, puis quoi
// faire. Formes d'avant : « l'aperçu d'une Poussée vers une épingle arrêtée dit pourquoi elle n'y poussera rien ; [Confirmer] reste permis », l'alerte rouge au-dessus des chiffres,
// « sans doute rien » d'un bras coupé ou barré ; et « l'alerte s'écrit en rouge, au-dessus des chiffres de l'aperçu, et la bande prend sa hauteur »)
test('190 (d) : ce que le refus d\'une Poussée dit d\'un bras arrêté est ce que son étiquette en dit, mot pour mot, sauf devant une rivale : la Poussée y parle de son chemin', async () => {
  const { motArret, texteRefus } = await import('../src/interface/textes/ressenti.js'), R = F.RAISONS;
  for (const [cause, raison, detail] of [['coupe', R.brasCoupe, 0], ['plaie', R.plaieFraiche, 420], ['rivale', R.rivaleDevant, AZUR], ['mur', R.murDevant, 0]]) {
    const dit = net(texteRefus(F.COMMANDES.pousser, raison, 5, true, null, { detail, tic: 300, souche: AZUR })); conforme(dit);
    // (troisième réunion de T2b, 205 du cahier du J3 : l'Appel contourne maintenant Azur, et la Poussée, qui vise au plus court, se refuse encore devant elle (197 b) : son refus parle de
    // son chemin. Forme d'avant, de la rivale aussi : « Azur lui barre le passage », faux d'un bras qui en fait le tour)
    const cale = cause === 'rivale' ? 'son chemin bute sur Azur' : net(motArret(arrete(cause), 300, AZUR));
    assert.ok(dit.startsWith(`Elle n'y poussera rien : ${cale}. `), `${cause} : ${dit}`); assert.doesNotMatch(dit, /sans doute/);
  }
});

test('190 (d) : le refus d\'une Poussée se lit en entier sur sa ligne, aux trois tailles, sans rouvrir l\'aperçu', async () => {
  const { creerDocument, role } = await import('./aides/dom.mjs'), { creerHud, placeRefus } = await import('../src/interface/hud.js'), { creerEcranJ2 } = await import('../src/interface/ecran-j2.js');
  for (const taille of TAILLES) {
    const { camera } = await page(taille), document = creerDocument(), etat = { refus: { commande: F.COMMANDES.pousser, raison: F.RAISONS.plaieFraiche, detail: 420, tic: 300 } }, controle = { bouton: () => true, etat: () => etat };
    const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }); hud.disposer(...taille, { u1: true, j2: true });
    const d = ecran.disposer(...taille, { u1: true, j2: true }), v = repue([APPEL]), m = modeleHud({ vue: v, etat, camera, disposition: d, notions: OPTIONS }); hud.image(m); ecran.image(m, v, camera, etat, {});
    const l = role(document.body, 'refus'); assert.equal(l.hidden, false); assert.equal(net(l.textContent), 'Elle n\'y poussera rien : une plaie l\'arrête encore 0:12. Attends, ou appelle d\'un autre côté.');
    assert.equal(role(document.body, 'fantome').hidden, true); const p = placeRefus(d, taille[0]); assert.ok(p.x >= 0 && p.x + p.l <= taille[0] && p.y + p.h <= taille[1] && 3 * p.l >= 7 * l.textContent.length, `${taille} : ${JSON.stringify(p)}, trois lignes au plus`);
  }
});

test('190 (d) : la page donne aux premières rencontres ce qui arrête chaque épingle, celui de la même trame', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /rencontres\.trame\(vue, temps, controle\.etat\(\), ressenti\.modele\.arrets\)/);
});

// ---------------------------------------------------------------- (e) « Rompu ici » ne se dit que pour un morceau de cinq cellules au moins

const C_ = F.CAUSES_RUPTURE, RACINE = [...goutte(52, 52), ...segment(55, 52, 59, 52)], ROMPU = 52 * W + 60;
/** Le corps de RACINE, une cellule morte en (60, 52) (`cellule` −1 : aucune à cette trame), et derrière elle `morceau` ; `evenements` en plus. Rend [croix, lignes du carnet]. */
const rompre = (morceau, { r = creerRessenti(), tic = 300, cause = C_.atrophie, evenements = [], etrangers = [], cellule = ROMPU, coeurs = [{ x: 52, y: 52 }] } = {}) => {
  const corps = [...RACINE, ...morceau], v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles: [], coeurs, jetons: { libres: 1 }, tic, evenements: [...(cellule < 0 ? [] : [{ type: 'rupture', a1: 1, a2: cellule, a3: cause }]), ...evenements], s1: { ordres: [] }, j2: codeAzur(corps.length, etrangers.length) }));
  v.revele.fill(1); r.trame(v);
  return [r.modele.ruptures.filter(c => c.t0 === tic).map(c => net(c.texte)), r.annonces().map(a => net(a.texte))];
};
const FIN = 'Rompu ici : capillaire trop fin', RIEN = [[], []];

test('190 (e) : la croix, la cause et la phrase « Ce qui est au-delà… » ne se disent que si la rupture sépare cinq cellules vivantes ; sinon, rien', () => {
  assert.deepEqual(rompre(segment(61, 52, 65, 52)), [[FIN], [`${FIN}. Ce qui est au-delà n'est plus relié à ton cœur. Pose un Appel dessus : ton corps le recoud.`]]);
  assert.deepEqual(rompre(segment(61, 52, 64, 52)), RIEN);
  assert.deepEqual(rompre([[61, 52]]), RIEN, 'le joueur neuf : 55 cellules, puis 54');
  assert.deepEqual(rompre([]), RIEN);
  for (const cause of Object.values(C_)) { assert.equal(rompre(segment(61, 52, 65, 52), { cause })[0].length, 1, `cause ${cause}`); assert.deepEqual(rompre(segment(61, 52, 64, 52), { cause }), RIEN, `cause ${cause}`); }
});

test('190 (e) : le compte est celui d\'un morceau d\'un seul tenant, par les pas de la règle, et seulement de ce que rien ne relie plus au cœur', () => {
  // deux morceaux de trois et quatre cellules aux deux côtés de la morte : aucun n'en a cinq
  assert.deepEqual(rompre([...segment(61, 51, 61, 49), ...segment(61, 53, 61, 56)]), RIEN);
  // un pas en diagonale dont Azur tient un coin est fermé : trois cellules, puis trois autres
  const coude = [...segment(61, 52, 63, 52), ...segment(64, 53, 66, 53)];
  assert.equal(rompre(coude)[0].length, 1); assert.deepEqual(rompre(coude, { etrangers: [[63, 53, AZUR]] }), RIEN); assert.deepEqual(rompre(coude, { etrangers: [[64, 52, AZUR]] }), RIEN);
  // un second cœur tient le morceau : rien n'est perdu ; et le corps relié qui touche la morte ne compte pas
  assert.deepEqual(rompre(segment(61, 52, 70, 52), { coeurs: [{ x: 52, y: 52 }, { x: 65, y: 52 }] }), RIEN);
});

test('190 (e) : une petite rupture tue ne prend la place de rien : la grande qui suit garde sa ligne, et la part séparée au même pouls ne dit pas « Passage fermé »', () => {
  const r = creerRessenti(); assert.deepEqual(rompre([[61, 52]], { r }), RIEN);
  assert.equal(rompre(segment(61, 52, 70, 52), { r, tic: 301 })[1].length, 1, 'le silence de trente secondes n\'a pas commencé');
  const q = creerRessenti(); rompre([[61, 52]], { r: q }); const [croix, lignes] = rompre([[61, 52]], { r: q, tic: 304, evenements: [{ type: 'delie', a1: 1, a2: 1, a3: 0 }] }); assert.deepEqual([croix, lignes], RIEN);
});

test('190 (e) et S1-03 : une petite rupture tue ne cache pas une grande part séparée dans les dix tics qui suivent (Premier contact, graines 14 et 15, l\'Appel va droit)', () => {
  // avant : toute rupture, dite ou tue, faisait taire « Passage fermé » dix tics ; une cellule tombée au tic 2731 cachait les 46 cellules séparées au tic 2739
  const delie = n => [{ type: 'delie', a1: 1, a2: 2, a3: n }], LIGNE = 'Passage fermé ici : une part de ton corps n\'est plus reliée à ton cœur.';
  const a = creerRessenti(); assert.deepEqual(rompre([[61, 52]], { r: a }), RIEN);
  assert.deepEqual(rompre([[61, 52], ...segment(65, 52, 70, 52)], { r: a, tic: 308, evenements: delie(6), cellule: -1 }), [['Passage fermé ici'], [LIGNE]], 'la part séparée est ailleurs que la cellule tombée');
  // la part que la rupture tue tient en atteint cinq : c'est cette rupture, à sa place et avec sa cause
  const b = creerRessenti(); assert.deepEqual(rompre(segment(61, 52, 64, 52), { r: b }), RIEN);
  const [croix, lignes] = rompre(segment(61, 52, 65, 52), { r: b, tic: 307, evenements: delie(5), cellule: -1 });
  assert.deepEqual(croix, [FIN]); assert.equal(lignes.length, 1); assert.ok(lignes[0].startsWith(`${FIN}. `));
  assert.deepEqual([b.modele.ruptures[0].x, b.modele.ruptures[0].y], [60, 52]);
  // au-delà de dix tics, la petite rupture ne compte plus ; quatre cellules restent tues, et une cellule de plus près d'une grande part déjà séparée aussi (graine 11, plan assaut, tic 1 539)
  const c = creerRessenti(); rompre(segment(61, 52, 64, 52), { r: c }); assert.deepEqual(rompre(segment(61, 52, 65, 52), { r: c, tic: 311, evenements: delie(5), cellule: -1 })[0], ['Passage fermé ici']);
  const d = creerRessenti(); rompre([[61, 52]], { r: d }); assert.deepEqual(rompre([[61, 52], ...segment(65, 52, 68, 52)], { r: d, tic: 308, evenements: delie(4), cellule: -1 }), RIEN);
  const f = creerRessenti(); rompre([[61, 52], ...segment(65, 52, 80, 52)], { r: f }); assert.deepEqual(rompre([[61, 52], ...segment(65, 52, 80, 52)], { r: f, tic: 308, evenements: delie(1), cellule: -1 }), RIEN);
});

test('190 (e) : dans une vraie partie, Premier contact, plan assaut, graine 8 : cinq petites ruptures se taisent, les cinq de cinq cellules ou plus se disent au tic même, et celle de quatre dès que son morceau en a cinq', async () => {
  const { suivreRuptures } = await import('../tools/sondes/rompu-190.mjs'), { journalDePlan } = await import('../tools/sondes/arret-183.mjs');
  // (refondu, lot T2b-1a, décisions 182 a et 191 a : le même plan, la même graine, une autre partie. Forme d'avant, jusqu'au tic 1 290 : deux ruptures de deux
  // et une cellules tues, [1223, 2] et [1282, 1], puis celle de 25, [1283, 25], dite au tic 1 282)
  // (refondu, décision 197 a et b : encore une autre partie, même plan, même graine. Forme d'avant : [[1233, 16], [1473, 16], [1783, 2], [1903, 7], [1903, 7], [2263, 2],
  // [2263, 2]], dites à [1232, 1472, 1902])
  // (refondu, décision 199 b : l'Appel va droit, la graine 9 n'a plus de petite rupture ; la 8 en a cinq, dont une de quatre cellules au tic 1 271, que son bras fait grandir : dite au tic 1 279, à
  // l'annonce de la part séparée. Forme d'avant : graine 9, [[1233, 16], [1473, 21], [1953, 1], [2105, 1], [2203, 22]], dites à [1232, 1472, 2202])
  const P = creerPartie(lireLieu('contact'), { graine: 8, journal: await journalDePlan('assaut', 8) }), lecteur = F.creerLecteur(), r = creerRessenti(), S = suivreRuptures(), dites = [];
  while (mondeDe(P).tic < 1810 && avancerPartie(P, 1) !== 0) {
    S.voir(P); const t = prendreTrame(P); r.trame(lecteur.lire(t.buffer)); rendreTrame(P, t.buffer);
    for (const c of r.modele.ruptures) if (/^Rompu ici/.test(c.texte) && !dites.includes(c.t0)) dites.push(c.t0);
  }
  assert.deepEqual(S.L.map(o => [o.t, o.taille]), [[1182, 1], [1222, 1], [1272, 4], [1282, 5], [1312, 12], [1382, 12], [1472, 2], [1563, 19], [1803, 1], [1803, 22]]); assert.deepEqual(dites, [1279, 1281, 1311, 1381, 1562, 1802], 'le tic joué, que porte la trame ; le monde, lui, en est déjà au suivant');
});

// ---------------------------------------------------------------- (f) un refus s'efface dès que le geste suivant est accepté

test('190 (f) : un refus s\'en va au geste suivant dès qu\'il est accepté ou que son aperçu s\'ouvre, en pause aussi ; il reste tant qu\'aucun geste ne passe', async () => {
  const { banc, resume, DEPART, NU, EPINGLE, JALONS } = await import('./aides/ordres-s2c1.mjs');
  // « Rien à couper ici : traverse une veine. La Lame reste armée. » : un trait dans le vide ; aucune trame ensuite, comme en pause
  const refuse = (monde = {}) => { const b = banc({ monde }); b.ctl.bouton('lame'); b.glisser([30, 20], [38, 20]); assert.match(b.ligne(), /^Rien à couper ici/); return b; };
  const range = b => { b.touche('Escape'); assert.match(b.ligne(), /^Rien à couper ici/, 'ranger la Lame n\'y change rien'); return b; };
  const suivants = {
    'le trait accepté, son aperçu ouvert': b => { b.glisser([60, 48], [60, 56]); assert.equal(b.lances.length, 1); assert.match(resume(b), /apercu/); },
    'un Appel': b => { range(b).glisser(DEPART, NU); assert.equal(b.soumis.length, 1); },
    'un jalon de Route': b => { range(b).ordre('route'); b.clic(JALONS[0]); assert.equal(resume(b), 'route 1'); },
    'une épingle levée': b => { range(b).clic(EPINGLE); b.ctl.bouton('lever'); assert.deepEqual(b.soumis.map(o => o.type), ['rappeler']); },
    'l\'aperçu d\'une Poussée': b => { range(b).clic(EPINGLE); b.ctl.bouton('poussee'); assert.match(resume(b), /apercu/); },
  };
  for (const [nom, geste] of Object.entries(suivants)) { const b = refuse(); geste(b); assert.equal(b.ligne(), null, nom); }
  // l'Appel accepté qui attend le jeton d'une épingle levée
  const a = refuse({ jetons: { libres: 0 } }); range(a); a.clic(EPINGLE); a.ctl.bouton('lever'); a.ctl.bouton('lame'); a.glisser([30, 20], [38, 20]); range(a).glisser(DEPART, NU); assert.equal(resume(a), 'repos', 'aucune question'); assert.equal(a.etat().refus, null, 'un Appel qui attend son jeton'); assert.match(a.ligne(), /^Appel noté/);
  // refusés, ou sans ordre : la ligne reste, ou le nouveau refus prend sa place
  const c = refuse(); c.glisser([30, 24], [38, 24]); assert.match(c.ligne(), /^Rien à couper ici/); range(c).clic(EPINGLE); assert.match(c.ligne(), /^Rien à couper ici/, 'une feuille ouverte n\'est pas un ordre');
  const d = refuse({ jetons: { libres: 0 } }); range(d).glisser(DEPART, NU); assert.equal(resume(d), 'question'); assert.match(d.ligne(), /^Rien à couper ici/, 'la question n\'a pas encore sa réponse');
});

test('190 (f) : un ordre d\'avant, qui part seul quand son jeton revient, n\'emporte pas un refus plus récent', async () => {
  const { banc, DEPART, NU, EPINGLE } = await import('./aides/ordres-s2c1.mjs'), libres = n => ({ jetons: { libres: n } });
  const b = banc({ monde: libres(0) }); b.clic(EPINGLE); b.ctl.bouton('lever'); b.glisser(DEPART, NU); assert.equal(b.soumis.length, 1, 'l\'Appel attend');
  b.ctl.bouton('lame'); b.glisser([30, 20], [38, 20]); assert.notEqual(b.etat().refus, null);   // (la ligne « Appel noté » passe devant lui)
  b.trame({ ...libres(1), epingles: [{ numero: 9, x: 30, y: 84, t0: 200 }] }); assert.deepEqual(b.soumis.map(o => o.type), ['rappeler', 'appeler'], 'il part'); assert.match(b.ligne(), /^Rien à couper ici/);
});

// ---------------------------------------------------------------- (g) la page « Les gestes »

test('190 (g) : la page « Les gestes » a [Fermer] dans une tête qui reste en haut, avant tout le reste ; elle s\'ouvre en haut, sur les ordres de la barre', async () => {
  const { creerDocument, chercher, role } = await import('./aides/dom.mjs'), { creerHud, STYLE } = await import('../src/interface/hud.js'), { creerEcranJ2 } = await import('../src/interface/ecran-j2.js');
  const { creerRaccourcis } = await import('../src/interface/raccourcis.js'), { creerSeance } = await import('../src/jeu/page.js'), { LIEUX_ACTE_I } = await import('../src/jeu/campagne.js');
  const LIEUX = Object.fromEntries([...LIEUX_ACTE_I, 'dedale'].map(n => [n, lireLieu(n)]));
  const document = creerDocument(), controle = { bouton: () => true, raccourcis: () => true }, hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle, actions: { raccourcis: creerRaccourcis({ controle, memoire: { lire: () => null, ecrire: () => {} } }) } });
  const ouvrir = lieu => { const t = creerSeance({ lieux: LIEUX, lieu, titre: true }).carteTitre(); ecran.titre(t); chercher(role(document.body, 'titre-j2'), e => e.getAttribute && e.getAttribute('data-nom') === 'gestes')[0].declencher('click'); return role(document.body, 'aide-gestes'); };
  const gestes = c => chercher(c, e => e.getAttribute && e.getAttribute('data-role') === 'geste').map(e => e.getAttribute('data-geste'));
  // les ordres de la barre d'abord, dans l'ordre de ses cases ; l'Éveil, sans barre, garde le sien
  // (refondu à la tâche T2b-20, décision 260 e : déplacer la vue vient après les ordres de la barre ; forme d'avant : « 'lame', 'appelFlocon' »)
  assert.deepEqual(gestes(ouvrir('dedale')).slice(0, 7), ['barre', 'appel', 'route', 'relier', 'lame', 'vue', 'appelFlocon']);
  assert.deepEqual(gestes(ouvrir('detour')).slice(0, 4), ['barre', 'appel', 'route', 'relier']);
  assert.deepEqual(gestes(ouvrir('eveil')), ['appel', 'vue', 'appelFlocon', 'feuille', 'lire', 'croix']);   // (T2b-20, décision 260 e ; forme d'avant : sans « vue »)
  // la tête : le titre et [Fermer], le seul ; elle vient la première, les lignes ensuite, le choix des raccourcis à la fin
  const carte = ouvrir('dedale'), tete = carte.children[0], fermer = chercher(carte, e => e.getAttribute && e.getAttribute('data-nom') === 'fermer');
  assert.equal(tete.getAttribute('data-role'), 'aide-tete'); assert.equal(fermer.length, 1); const dans = (e, x) => e === x || chercher(e, y => y === x).length === 1; assert.ok(dans(tete, fermer[0]) && dans(tete, role(carte, 'aide-titre')));
  // (T2b-4, décision 206 b, 5 : « Les signes », leur titre et leurs lignes, viennent sous les gestes ; forme d'avant : les raccourcis au rang 2)
  const rang = r => carte.children.findIndex(e => dans(e, role(carte, r))); assert.deepEqual([rang('aide-tete'), rang('geste'), rang('signes-titre'), rang('signe'), rang('raccourcis')], [0, 1, 2, 3, 4]);
  // la tête ne défile pas avec la page, et le bouton y fait 44 px au moins
  const regle = sel => { const r = STYLE.split('\n').filter(l => l.startsWith(`${sel} {`)); assert.equal(r.length, 1, sel); return r[0]; };
  assert.match(regle('.hud .cartePleine .tete'), /position: sticky; top: 0;/); assert.match(regle('.hud .cartePleine[data-role="aide-gestes"]'), /padding-top: 0;/, 'le navigateur compte la marge de la carte : la tête s\'arrêtait 48 px plus bas'); assert.match(regle('.hud .cartePleine .tete'), /background: #/); assert.match(regle('.hud .cartePleine .tete button'), /position: absolute;[^}]*right: \d+px/);
  assert.ok(Number(/min-height: (\d+)px/.exec(regle('.hud .cartePleine button'))[1]) >= 44); assert.ok(!/min-height/.test(regle('.hud .cartePleine .tete button')));
  // rouverte après avoir défilé, elle repart du haut
  carte.scrollTop = 400; fermer[0].declencher('click'); assert.equal(ouvrir('dedale').scrollTop, 0);
});

// ---------------------------------------------------------------- (h) quatre lignes

test('190 (h) : toucher son cœur là où il est fixe répond « Ton cœur est fixe dans ce lieu. », par sa feuille et par l\'appui long', async () => {
  const { banc, resume, TOUT } = await import('./aides/ordres-s2c1.mjs'), FIXE = 'Ton cœur est fixe dans ce lieu.', FERME = TOUT.filter(n => n !== 'deplacerCoeur'), COEUR = [52.1, 52.1];
  const ligne = b => { const l = b.ligne(); return l === null ? null : net(l); }, toucher = o => { const b = banc(o); b.clic(COEUR); return b; };
  const d = toucher({ notions: FERME, coeurFixe: true }); assert.equal(ligne(d), FIXE); assert.notEqual(resume(d), 'repos', 'la feuille ou la loupe s\'ouvre comme avant'); conforme(FIXE);
  // au doigt, sa feuille aussi, du premier coup (refondu, lot T2b-17, décision 245 c ; forme d'avant : une loupe d'abord, et le cœur choisi dedans) ; et l'appui long
  const g = banc({ notions: FERME, coeurFixe: true, largeur: 390, hauteur: 844, genre: 'doigt' }); g.clic(COEUR); assert.equal(resume(g), 'feuille coeur'); assert.equal(ligne(g), FIXE);
  const l = banc({ notions: FERME, coeurFixe: true, largeur: 390, hauteur: 844, genre: 'doigt' }); l.p('bas', l.ecran(COEUR)); for (let k = 0; k < 8; k++) l.attendre(100); assert.notEqual(resume(l), 'repos'); assert.equal(ligne(l), FIXE); l.p('haut', l.ecran(COEUR));
  // (ajouté, lot T2b-20) la loupe s'ouvre encore entre ton cœur et la puce d'une structure plus près du doigt (décision 245 c) : elle le dit, et le cœur choisi dedans aussi. Depuis T2b-17, plus aucun essai n'y passait
  const p = banc({ notions: FERME, coeurFixe: true, largeur: 390, hauteur: 844, genre: 'doigt', monde: { structures: [{ numero: 4, t: 'delta', x: 57, y: 52, cellules: [[57, 52], [58, 52]] }] } }), q = p.ecran([56, 52]); p.clicEn(q);
  assert.equal(resume(p), 'loupe'); assert.equal(ligne(p), FIXE); for (let k = 0; k < 200 && ligne(p) !== null; k++) p.attendre(100); assert.equal(ligne(p), null, 'la ligne s\'éteint');
  const u = p.etat().loupe, c = p.ecran(COEUR); p.clicEn({ x: u.cx + (c.x - u.x) * u.facteur, y: u.cy + (c.y - u.y) * u.facteur }); assert.equal(resume(p), 'feuille coeur'); assert.equal(ligne(p), FIXE);
  // à côté du cœur, là où il se déplace (La lampe, Premier contact, même fixe), et là où il marche de lui-même (Carmin) : pas un mot de plus
  const autre = banc({ notions: FERME, coeurFixe: true }); autre.clic([62, 52]); assert.notEqual(ligne(autre), FIXE);
  assert.equal(ligne(toucher({ notions: TOUT, coeurFixe: true })), null); assert.equal(ligne(toucher({ notions: FERME, coeurFixe: false })), null);
  // la page donne la donnée du lieu au contrôle ; (refondu, lot T2b-1a, décision 191 a) la barre n'en a plus besoin, les pas d'un cœur affamé étant
  // gratuits dans tous les lieux. Forme d'avant : « au contrôle comme à la barre », deux fois dans principal.js
  const { readFileSync } = await import('node:fs'); assert.equal((readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8').match(/coeurFixe: lieu\.coeurFixe === 1/g) ?? []).length, 1);
  assert.deepEqual(['eveil', 'detour', 'contact', 'lampe'].map(n => { const u = lireLieu(n); return u.coeurFixe === 1 && ![...u.notions, ...(u.aides ?? [])].includes('deplacerCoeur'); }), [true, true, false, false]);
});

test('190 (h) : l\'aperçu d\'une coupe qui tue dit que rien ne pousse sur la plaie 0:36, tes bras non plus ; le temps est celui de la règle', async () => {
  const { texteFantome } = await import('../src/interface/hud.js'), { COUPE } = await import('../src/logique/coupe.js'), { duree } = await import('../src/interface/textes/eveil.js');
  const PLAIE = `Rien ne pousse sur la plaie ${duree(COUPE.dureeCicatrice)}, tes bras non plus`; assert.match(PLAIE, /0:36/);
  const dit = (c, morts, pret = 2) => { const v = lire(300, { etrangers: BARRE }); v.pause[1] = pret; v.additionFantome.fill(0); v.additionFantome[F.AF_MEURENT] = morts.length; for (const [x, y] of morts) v.fantome[y * W + x] = 1; return net(texteFantome(v, c)); };
  const couper = { type: 'couper', x0: 67, y0: 47, x1: 67, y1: 57 };
  // chez une rivale comme chez soi, à la dernière ligne
  assert.equal(dit({ ...couper, cible: AZUR }, [[67, 50], [67, 51]]).split('\n').at(-1), PLAIE); assert.equal(dit(couper, [[60, 52]]).split('\n').at(-1), PLAIE); conforme(PLAIE);
  // une entaille ne tue rien et n'ouvre pas de plaie ; une Morsure et une Poussée non plus ; tant que l'aperçu se calcule, rien n'est promis
  for (const t of [dit(couper, []), dit({ type: 'mordre', cible: AZUR, x: 67, y: 50 }, [[67, 50]]), dit({ type: 'pousser', epingle: 3 }, [[60, 52]]), dit(couper, [[60, 52]], 1)]) assert.doesNotMatch(t, /plaie/);
});

test('190 (h) et 244 : l\'aperçu d\'[Épargner] dit ce que son bouton annonce, « Elle ne t\'en veut plus » ou « de − 10 à + 3 » à l\'acte II, et non l\'écart d\'un pouls', async () => {
  const { texteFantome } = await import('../src/interface/hud.js'), { feuilleTraiterCartes, humeurEpargnee } = await import('../src/interface/textes/acte1.js'), { consequencesFantome } = await import('../src/interface/textes/ressenti.js');
  const dit = (humeur, ecart, c = { type: 'traiter', acte: 'epargner', cible: AZUR }, acte2 = false) => {
    const v = F.creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: BARRE, tic: 300, j2: { ...codeAzur(CORPS.length, BARRE.length, { merci: true }), souches: [[1, 1, 60, 0, 0, 0, 1, CORPS.length, 0, 0], [2, 2, 54, 0, 0, humeur, 9, BARRE.length, 5000, 2000]] } }));
    v.pause[1] = 2; v.additionFantome.fill(0); v.additionFantome[F.AF_HUMEUR] = ecart; if (acte2) { v.relations = new Int32Array(F.RL_LIGNES * F.RL_LARGEUR); v.relations[(AZUR - 2) * F.RL_LARGEUR + F.RL_PACTE] = 600; } return net(texteFantome(v, c));
  };
  // le joueur neuf, tic 3892 : « de − 10 à + 3 » au bouton, « Humeur + 12 » à l'aperçu, + 3 dans la partie (+ 2 à la fin : elle chevauche ton corps)
  for (const [h, ecart, texte] of [[-10, 12, 'de − 10 à + 3'], [-10, 2, 'de − 10 à + 3'], [-1, 4, 'de − 1 à + 3'], [2, 3, 'de + 2 à + 5'], [3, 0, 'de + 3 à + 6']]) {
    // (T2b-16, décision 244) forme d'avant, à l'acte I aussi : « Humeur de − 10 à + 3 », et « Son Humeur passe de − 10 à + 3 » au bouton
    assert.equal(/Azur ne t'en veut plus(?= ·|$)/.test(dit(h, ecart)), h <= -5, dit(h, ecart)); assert.doesNotMatch(dit(h, ecart), /Humeur/); assert.equal(/^Elle ne t'en veut plus/.test(net(feuilleTraiterCartes({ souche: AZUR, humeur: h }).effets.epargner)), h <= -5);
    assert.ok(net(feuilleTraiterCartes({ souche: AZUR, humeur: h, acte2: true }).effets.epargner).includes(`passe ${texte}`)); for (const t of [dit(h, ecart, undefined, true), net(consequencesFantome({ humeur: ecart, humeurVa: humeurEpargnee(h) }))]) assert.match(t, new RegExp(`Humeur ${texte.replaceAll('+', '\\+')}(?= ·|$)`));
  }
  // (244) les autres actes : le seuil que leur écart passe ; forme d'avant : « Humeur − 3 », à toute Humeur
  const couper = { type: 'couper', x0: 67, y0: 47, x1: 67, y1: 57, cible: AZUR }; assert.match(dit(-3, -3, couper), /Azur t'en voudra/); for (const h of [-1, -8]) assert.doesNotMatch(dit(h, -3, couper), /en voudra|Humeur/); conforme(dit(-10, 12)); conforme(dit(-3, -3, couper));
});

test('190 (h) : la puce « Empreinte », que rien n\'ouvre, ne s\'affiche plus ; un robot qui lit l\'écran ne la voit pas non plus', async () => {
  const { creerEmergences } = await import('../src/interface/hud.js'), { observer } = await import('../src/interface/observer.js');
  const v = F.creerLecteur().lire(trameEveil({ corps: [...CORPS, ...segment(68, 44, 72, 44), ...segment(56, 60, 60, 60)], tic: 300, structures: [{ numero: 9, t: 'empreinte', cellules: segment(68, 44, 72, 44) }, { numero: 4, t: 'pont', cellules: segment(56, 60, 60, 60) }] }));
  const E = creerEmergences({ j2: true }); E.trame(v, 30); assert.deepEqual(E.actives(v, 30, null).map(p => p.nom), ['Pont']); assert.deepEqual(E.planche().map(p => p.nom), ['Pont']);
  assert.deepEqual(observer(v, { j2: true }).structures.map(s => s.nom), ['Pont']);
});

// ---------------------------------------------------------------- (h) les captures de la clôture (docs/v2/s1/lot-s1-2d.md, § 4)

const POUSSE = 'Ton Appel : ton corps pousse vers cette épingle.';
/** Les rencontres et ce qui arrête chaque épingle, une trame après l'autre : `[id, texte]` de la bulle montrée, ou null. */
async function rencontrer(lieu = 'contact') {
  const { creerRencontres } = await import('../src/interface/rencontres.js'), R = creerRencontres({ lieu, notions: ['appel', 'poussee'] }), r = creerRessenti();
  return { R, dit(tic, o = {}) { const v = lire(tic, o); r.trame(v); R.trame(v, tic / 10, {}, r.modele.arrets); const b = R.bulle(); return b === null ? null : [b.id, net(b.texte)]; } };
}

test('190 (h), la clôture : la bulle « Ton Appel : ton corps pousse vers cette épingle » s\'en va quand le bras arrive, quand l\'épingle n\'est plus là, et quand quelque chose l\'arrête', async () => {
  const arrive = { corps: [...CORPS, ...segment(67, 52, 80, 52)] };
  { const { dit } = await rencontrer(); assert.deepEqual(dit(300), ['epingle', POUSSE]); assert.deepEqual(dit(320, plus(5)), ['epingle', POUSSE]); assert.equal(dit(321, arrive), null, 'arrivé'); assert.equal(dit(330, arrive), null); }
  { const { dit } = await rencontrer(); assert.deepEqual(dit(300), ['epingle', POUSSE]); assert.equal(dit(301, { epingles: [], ordres: [] }), null, 'levée, ou éteinte'); }
  // arrêté, l'étiquette et la feuille disent la cause ; la bulle ne dit plus que ton corps pousse
  { const { dit } = await rencontrer(); let b = null; for (let t = 300; t < 350; t++) b = dit(t, { etrangers: BARRE }); assert.deepEqual(b, ['epingle', POUSSE]); assert.notEqual(dit(350, { etrangers: BARRE })?.[0], 'epingle', 'Azur lui barre le passage'); }
  // un Appel arrivé ou arrêté avant qu'elle vienne ne la dit pas : l'Appel suivant l'aura
  { const { dit, R } = await rencontrer(); assert.equal(dit(300, arrive), null); assert.equal(R.vues(), 0); assert.deepEqual(dit(301, { ...arrive, epingles: [APPEL, AUTRE] }), ['epingle', POUSSE]); }
  { const { dit, R } = await rencontrer(); assert.notEqual(dit(300, { etrangers: BARRE, ordres: [ordre({ sans: 60 })] })?.[0], 'epingle'); assert.equal(R.vues() & 2, 0, 'celle de l\'Appel n\'est pas comptée vue'); }
  // en attente derrière une autre bulle, elle ne vient plus si le bras est arrivé entre-temps
  { const { dit, R } = await rencontrer(), loin = { etrangers: [[90, 90, AZUR]] }; assert.equal(dit(300, { ...loin, epingles: [], ordres: [] })?.[0], 'azur'); assert.equal(dit(301, loin)?.[0], 'azur'); assert.equal(dit(302, { ...loin, ...arrive })?.[0], 'azur'); R.fermer(); assert.equal(R.bulle(), null); assert.equal(R.vues() & 2, 0); }
  // une Route est encore en chemin à son jalon ; l'autre épingle qui arrive ne la ferme pas
  { const { dit } = await rencontrer(), route = { ...arrive, epingles: [{ ...APPEL, type: F.TYPES_EPINGLE.route }], ordres: [ordre({ o: F.TYPES_EPINGLE.route })] }; assert.equal(dit(300, route)?.[0], 'epingle'); assert.equal(dit(301, route)?.[0], 'epingle'); }
  { const { dit } = await rencontrer(), deux = { epingles: [AUTRE, APPEL] }; assert.deepEqual(dit(300, deux), ['epingle', POUSSE]); assert.deepEqual(dit(301, { ...deux, ...arrive }), ['epingle', POUSSE]); }
});

// (retiré, décisions 206 d et 208 b 4 : « au téléphone, le trait d'une bulle ne traverse aucun bouton ». Une bulle n'a plus de trait ; ce qu'elle désigne est entouré de quatre coins, tests/bulles-208.test.mjs)

test('190 (h), la clôture : Entrée envoie la Route comme J, dès qu\'un jalon est posé et que rien n\'est visé ; sans jalon, elle dit comment viser', async () => {
  const { banc, resume, route, JALONS } = await import('./aides/ordres-s2c1.mjs'), dire = b => b.etat().message?.cle ?? b.etat().message ?? null;
  const armer = n => { const b = banc(); b.touche('KeyJ'); for (const j of JALONS.slice(0, n)) b.clic(j); return b; };
  { const b = armer(2); assert.deepEqual(b.soumis, []); b.touche('Enter'); assert.deepEqual(b.soumis, [route(JALONS.slice(0, 2))]); assert.equal(resume(b), 'repos'); }
  // un seul jalon : la même réponse que J, la Route reste armée
  { const b = armer(1), j = armer(1); b.touche('Enter'); j.touche('KeyJ'); assert.deepEqual([b.soumis, dire(b), resume(b)], [[], dire(j), resume(j)]); assert.equal(dire(b), 'routeCourte'); }
  { const b = armer(0); b.touche('Enter'); assert.deepEqual([b.soumis, dire(b)], [[], 'croixDabord']); }
});
