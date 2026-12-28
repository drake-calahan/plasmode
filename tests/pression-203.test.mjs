// Décision 203 (d) du J3 (cahier § 0.85 ; « Azur se lit »), 203-3, côté écran. Le joueur neuf (défaut 5) a pressé le cœur d'Azur par hasard : son compte est monté à 4 sur 6, puis il
// est parti sans un mot quand Azur l'a coupé. L'étiquette du cœur d'Azur dit maintenant où en est le compte, et un anneau de six parts le montre ; sans compte, tes cellules collées
// à lui, ta force contre sa tenue ; quand le compte retombe, la cause, trois secondes. Rien de plus sur la carte : c'est la même étiquette, à la place de son Humeur.
// La vérité de chaque mot : tools/sondes/verite-203.mjs, sur 160 parties. Mutations : tools/sondes/mutations-t2b5.mjs.
// (décision 241 e, lot T2b-16) Ta force qui manque se dit « ta force 12, il en faut 17 », une de plus que sa tenue ; formes d'avant, ici : « Cœur d'Azur : ta force 12, sa tenue 16 », « Il redescend : ta force 12, sa tenue 16 ».
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { DUREE_CHUTE } from '../src/interface/pression.js';
import { vifAuPortrait } from '../src/interface/vivres-azur.js';
import * as T from '../src/interface/textes/ressenti.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, net = t => (t === null || t === undefined ? t : t.replaceAll('\u00a0', ' '));
// son cœur en (72, 52), son corps vers la droite ; ton bras arrive par la gauche, trois cellules contre (71, 52)
const COEUR = [72, 52], ELLE = segment(71, 52, 84, 52), BRAS = [...goutte(52, 52), ...segment(55, 52, 70, 52), [70, 51], [70, 53]], CONTRE = [[70, 51], [70, 52], [70, 53]];
/** `presse` : [cellules, force, tenue] de la cellule (71, 52) d'Azur ; `compte` : les pas de suite ; `reste` : ce qui reste à manger à son cœur. */
function lire({ tic = 100, compte = 0, presse = [3, 12, 16], coeur = COEUR, reste = 300, corps = BRAS, elle = ELLE, contre = [71, 52], merci = false, voile = false, seconds = [], ...o } = {}) {
  const passe = presse !== null && presse[1] > presse[2] ? 1 : 0;
  const l = F.creerLecteur().lire(trameEveil({ corps, etrangers: elle.map(([x, y]) => [x, y, AZUR]), coeurs: [{ x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }], gisements: [], taches: [], epingles: [], jetons: { libres: 2 }, tic, delie: { n: 0, x: 0 },
    j2: { ...codeAzur(corps.length, elle.length, { merci }), voies: [compte, 6, elle.length, reste === 0 ? F.VO_ASSIEGEE : 0] }, s1: { vivres: [voile ? -1 : coeur[0], voile ? -1 : coeur[1], reste, reste > 0 ? 1 : 0, 0, 0], presse: presse === null || voile ? [-1, -1, -1, -1, -1, -1] : [...contre, ...presse, passe], seconds }, ...o }));
  l.revele.fill(1); return l;
}
const suite = trames => { const r = creerRessenti(); for (const t of trames) r.trame(lire(t)); return r; }, mot = r => net(r.modele.pression.texte);
const PRESSE = { presse: [3, 17, 16] };
function dessiner(v, r, [L, H] = [1400, 966], ctx = null, u1 = true) {
  const c = creerCamera({ largeur: W, hauteur: W, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: 60, cy: 52, rayon: 30 });
  return creerLentilles({ toile: { getContext: () => ctx, width: 0, height: 0 }, densite: () => 1 }).dessiner(v, { lentille: 0 }, c, { largeur: L, hauteur: H, u1, azur: { x: 85, y: 52 }, ressenti: r.modele, eviter: [], eviterRessenti: [] });
}

test('203-3 : tes cellules contre son cœur, sans le presser : ta force et sa tenue ; pressé : le compte ; sans tes cellules : rien', () => {
  assert.equal(mot(suite([{}])), 'Entoure son cœur : ta force 12, il en faut 17'); assert.equal(mot(suite([{ presse: null }])), ''); assert.equal(mot(suite([{ voile: true }])), '');
  for (let k = 1; k < 6; k++) { const r = suite([{ ...PRESSE, compte: k }]); assert.equal(mot(r), `Cœur d'Azur pressé : ${k}/6`); assert.deepEqual([r.modele.pression.compte, r.modele.pression.pas], [k, 6]); }
  // le siège : il ne mange plus, sans qu'une cellule à toi le touche
  assert.equal(mot(suite([{ presse: null, reste: 0, compte: 3 }])), 'Cœur d\'Azur sans flocon : 3/6');
  // à six, il est à ta merci
  assert.equal(mot(suite([{ ...PRESSE, compte: 6, merci: true }])), 'Cœur d\'Azur à ta merci');
  // avant le premier compte, son cœur ne mange plus : la phrase du panneau suffit
  assert.equal(mot(suite([{ presse: null, reste: 0, compte: 0 }])), '');
});

test('203-3 : le compte retombe : la cause se dit trois secondes, puis l\'étiquette reprend', () => {
  const avant = { ...PRESSE, compte: 4 }, apres = o => suite([{ ...avant, tic: 100 }, { tic: 110, ...o }]);
  assert.equal(mot(apres({ coeur: [73, 52], contre: [72, 52] })), 'Retour à 0 : son cœur a bougé');
  // Azur a coupé ton bras : tes trois cellules sont là, grises, ou parties
  const sansBras = BRAS.filter(([x]) => x < 64 || x > 66), coupe = [{ type: 'coupe', a1: 1, a2: 3, a3: 0 }];
  assert.equal(mot(apres({ corps: sansBras, evenements: coupe, presse: [3, 0, 16] })), 'Retour à 0 : Azur a coupé ton bras');
  assert.equal(mot(apres({ corps: BRAS.filter(([x]) => x < 64), evenements: coupe, presse: null })), 'Retour à 0 : Azur a coupé ton bras');
  // une coupe ailleurs, tes cellules encore reliées : ce n'est pas elle
  assert.equal(mot(apres({ evenements: coupe })), 'Retour à 0 : ta force 12, il en faut 17');
  assert.equal(mot(apres({ corps: BRAS.filter(([x, y]) => x !== 70 || y === 52), presse: [1, 6, 16] })), 'Retour à 0 : 2 cellules à toi sont tombées');
  assert.equal(mot(apres({ corps: BRAS.filter(([x, y]) => x !== 70 || y !== 53), presse: [2, 6, 16] })), 'Retour à 0 : une cellule à toi est tombée');
  // la cellule d'Azur que tu pressais est tombée : plus rien à presser à cet endroit (refondu, décision 251 c, 3 ; forme d'avant : « la cellule pressée est tombée » : ni à qui, ni quoi faire)
  // (refondu, relecture du 27/12 (249 c) : formes d'avant : « sa cellule que tu pressais est morte, avance », et à la barre « Retour à 0 : sa cellule est morte, avance »)
  assert.equal(mot(apres({ elle: ELLE.slice(1), presse: null })), 'Retour à 0 : la cellule d\'Azur que tu pressais est morte, avance vers son cœur');
  // elle tombe au pas même qui compte : la trame de ce pas ne la montre déjà plus, et le compte retombe au suivant
  assert.equal(mot(suite([{ ...PRESSE, compte: 2 }, { tic: 110, elle: ELLE.slice(1), presse: null, compte: 3 }, { tic: 120, elle: ELLE.slice(1), presse: null }])), 'Retour à 0 : la cellule d\'Azur que tu pressais est morte, avance vers son cœur');
  assert.equal(mot(suite([{ presse: [3, 12, 16] }, { tic: 110, elle: ELLE.slice(1), presse: null, compte: 1 }, { tic: 120, elle: ELLE.slice(1), presse: null }])), 'Retour à 0 : la cellule d\'Azur que tu pressais est morte, avance vers son cœur');
  assert.equal(mot(apres({})), 'Retour à 0 : ta force 12, il en faut 17');
  // le siège levé
  assert.equal(mot(suite([{ presse: null, reste: 0, compte: 4 }, { tic: 110, presse: null, reste: 40 }])), 'Retour à 0 : son cœur mange de nouveau');
  // (au banc, vivres 30 : entre deux pas il a mangé un reste, puis plus rien ; le compte de 4 retombait sans un mot) ; ce qu'il mangeait avant le dernier pas compté n'y est pour rien
  assert.equal(mot(suite([{ presse: null, reste: 0, compte: 4 }, { tic: 102, presse: null, reste: 25, compte: 4 }, { tic: 110, presse: null, reste: 0 }])), 'Retour à 0 : son cœur a encore mangé');
  assert.equal(mot(suite([{ presse: null, reste: 0, compte: 3 }, { tic: 102, presse: null, reste: 25, compte: 3 }, { tic: 110, presse: null, reste: 0, compte: 4 }, { tic: 120, presse: null, reste: 0 }])), '');
  // il a trouvé à manger entre deux pas : le compte est encore là, sans un mot faux
  assert.equal(mot(suite([{ presse: null, reste: 0, compte: 4 }, { tic: 103, presse: null, reste: 40, compte: 4 }])), 'Cœur d\'Azur : 4/6');
  // il sort de ta vue : l'écran ne sait pas, il ne dit rien ; Azur épargnée ou dévorée après la merci : ce n'est pas une chute
  assert.equal(mot(apres({ voile: true })), ''); assert.equal(mot(suite([{ ...PRESSE, compte: 6, merci: true }, { tic: 110 }])), 'Entoure son cœur : ta force 12, il en faut 17');
  // il revient à ta vue une seconde plus tard, ailleurs : la chute d'un cœur caché n'a pas de cause à l'écran
  assert.equal(mot(suite([{ ...avant, tic: 100 }, { tic: 110, voile: true }, { tic: 120, coeur: [73, 52], contre: [72, 52] }])), 'Entoure son cœur : ta force 12, il en faut 17'); assert.equal(mot(suite([{ presse: null, reste: 0, compte: 4 }, { tic: 110, voile: true, reste: 40 }, { tic: 120, presse: null, reste: 40 }])), '');
  // trois secondes, même si le compte repart ; l'anneau, lui, suit le compte
  assert.equal(DUREE_CHUTE, 30);
  const r = apres({}); r.trame(lire({ tic: 120, ...PRESSE, compte: 1 })); assert.deepEqual([mot(r), r.modele.pression.compte], ['Retour à 0 : ta force 12, il en faut 17', 1]);
  r.trame(lire({ tic: 110 + DUREE_CHUTE, ...PRESSE, compte: 3 })); assert.match(mot(r), /^Retour/); r.trame(lire({ tic: 111 + DUREE_CHUTE, ...PRESSE, compte: 3 })); assert.equal(mot(r), 'Cœur d\'Azur pressé : 3/6');
  // une partie recommencée n'est pas une chute
  assert.equal(mot(suite([{ ...avant, tic: 100 }, { tic: 5, presse: null }])), '');
});

test('203-3 : c\'est l\'étiquette de son cœur qui le dit, à la place de l\'Humeur, aux trois tailles ; l\'anneau a six parts, pleines jusqu\'au compte', () => {
  const v = lire({ ...PRESSE, compte: 4 }), r = creerRessenti(); r.trame(v);
  for (const t of [[1400, 966], [823, 707], [390, 844]]) { const s = dessiner(v, r, t); assert.equal(net(s.azur.etiquette.texte), 'Cœur d\'Azur pressé : 4/6'); assert.ok(s.azur.etiquette.x - s.azur.etiquette.l / 2 >= 0 && s.azur.etiquette.x + s.azur.etiquette.l / 2 <= t[0], `${t}`); const q = s.ressenti.pression; assert.deepEqual([q.compte, q.pas, q.seul, q.x, q.y], [4, 6, false, s.azur.x, s.azur.y]); assert.ok(q.tour > s.azur.r); }
  const nu = lire({ presse: null }), q = creerRessenti(); q.trame(nu); const s = dessiner(nu, q); assert.deepEqual([net(s.azur.etiquette.texte), s.ressenti.pression], ['Cœur d\'Azur', null], '(T2b-16, décision 244) forme d\'avant : « Cœur d\'Azur · Humeur − 1 »');
  // le dessin : six arcs de plus autour de lui, quatre à la couleur du joueur
  const arcs = (v, r) => { const j = []; const ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? t => ({ width: 7 * t.length }) : k === 'strokeStyle' ? j.trait : (...a) => { if (k === 'arc') j.push([j.trait, ...a]); }), set: (_, k, x) => { if (k === 'strokeStyle') j.trait = x; return true; } }); const s = dessiner(v, r, [1400, 966], ctx); return j.filter(a => Math.abs(a[1] - s.azur.x) < 1e-6 && Math.abs(a[2] - s.azur.y) < 1e-6 && a[5] - a[4] < Math.PI); };
  const A = arcs(v, r), couleurs = new Set(A.map(a => a[0])); assert.equal(arcs(nu, q).length, 0); assert.equal(couleurs.size, 2, [...couleurs].join()); const par = [...couleurs].map(c => A.filter(a => a[0] === c).length).sort(); assert.deepEqual(par, [4, 6], 'six fonds sombres, quatre pleins');
});

// (vu aux captures du lot, assaut, graine 2, 2:43 : « Azur · Humeur − 3 » couvrait le second cœur au tic même où il naissait)
test('203-1 : l\'étiquette d\'Azur ne couvre ni la marque d\'une part détachée, ni un second cœur', () => {
  const autour = [[78, 52], [66, 52], [72, 46], [72, 58]];
  for (const etat of [F.ETATS_SECOND.attend, F.ETATS_SECOND.ne]) for (const t of [[1400, 966], [823, 707]]) for (const seules of [autour.slice(0, 1), autour.slice(0, 3)]) {
    const o = { ...PRESSE, compte: 4, seconds: seules.map(([x, y], k) => [AZUR, etat, x, y, etat === F.ETATS_SECOND.attend ? 280 - k : 0, 36, 1, 0]) }, v = lire(o), r = creerRessenti(); r.trame(v);
    const s = dessiner(v, r, t), E = s.azur.etiquette, marques = [...s.ressenti.parts, ...s.ressenti.nes]; assert.equal(marques.length, seules.length); assert.equal(E.cachee, false);
    for (const m of marques) assert.ok(Math.abs(E.x - m.x) >= E.l / 2 + m.r || Math.abs(E.y - m.y) >= E.h / 2 + m.r, `${t}, ${etat} : l'étiquette ${JSON.stringify(E)} couvre ${JSON.stringify(m)}`);
  }
});

test('203-3 : au téléphone, qui n\'a ni l\'anneau ni l\'étiquette, le compte entoure un cercle à lui, et la condition du bandeau cède sa place à ta force, puis à la cause', () => {
  const v = lire({ ...PRESSE, compte: 4 }), r = creerRessenti(); r.trame(v); const s = dessiner(v, r, [390, 844], null, false); assert.equal(s.azur, null); assert.deepEqual([s.ressenti.pression.seul, s.ressenti.pression.compte], [true, 4]);
  // un second cœur d'Azur se voit : le vrai aussi, sans compte ; sinon rien de plus
  const nu = { presse: null }, q = suite([nu]); assert.equal(dessiner(lire(nu), q, [390, 844], null, false).ressenti.pression, null);
  const N = { ...nu, seconds: [[AZUR, F.ETATS_SECOND.ne, 82, 52, 0, 0, 0, 0]] }, n = suite([N]), z = dessiner(lire(N), n, [390, 844], null, false).ressenti; assert.deepEqual([z.pression.seul, z.pression.pas, z.nes.length], [true, 0, 1]); assert.equal(dessiner(lire(N), n).ressenti.pression, null, 'ailleurs, son anneau est déjà là');
  const vif = t => { const r = suite(t), v = lire(t.at(-1)), o = vifAuPortrait(v, { progres: 0, alerte: false, condition: '' }, {}, r.modele.pression); return [net(o.texte), o.alerte]; };
  assert.deepEqual(vif([{}]), ['Entoure son cœur : ta force 12, il en faut 17', false]); assert.deepEqual(vif([{ ...PRESSE, compte: 4 }]), ['Le cœur d\'Azur est pressé : 4 s sur 6', false]); assert.deepEqual(vif([nu]), ['Azur a un flocon, rien ne presse son cœur', false]);   // (refondu, décision 260 d : les deux voies en état ; forme d'avant : « Le cœur d'Azur mange sur un seul flocon ») (refondu, décision 253 d : l'état, plus le sucre ; forme d'avant : « Son cœur mange : encore 300 S ») (refondu, décision 246 : la même phrase partout. Forme d'avant : « Le cœur d'Azur mange : encore 300 S »)
  assert.deepEqual(vif([{ ...PRESSE, compte: 4 }, { tic: 110 }]), ['Retour à 0 : ta force 12, il en faut 17', true]);
  // (251 c, 3) sa cellule est morte : la barre a la forme courte, l'étiquette la phrase entière
  assert.deepEqual(vif([{ ...PRESSE, compte: 2 }, { tic: 110, elle: ELLE.slice(1), presse: null }]), ['À 0 : cellule d\'Azur morte, vise son cœur', true]);
});

test('203-3 : les mots sont ceux de l\'écran, et tiennent au téléphone', () => {
  const textes = [T.coeurPresse(2, 4, 6), T.coeurAffame(2, 4, 6), T.coeurCompte(2, 4, 6), T.coeurAMerci(2), T.coeurTient(2, 12, 16), ...['bouge', 'coupe', 'cedee', 'mange', 'encore'].map(c => T.compteRetombe(c, 2)), T.compteRetombe('tombe', 2, 1), T.compteRetombe('tombe', 2, 3), T.compteRetombe('force', 2, 12, 16)], COURTS = textes.map(t => (t === T.compteRetombe('cedee', 2) ? T.compteRetombe('cedee', 2, 0, 0, 0, true) : t));
  // (refondu, décision 251 c, 3 : la phrase entière est à la souris et au carnet, sa forme courte à la barre ; la borne juge ce que la barre écrit)
  for (const t of textes) { const q = relever(t); assert.deepEqual(q, [], decrireManques(t, q)); assert.doesNotMatch(t, /—|–/); }
  // (241 e) quarante-cinq signes au plus ; forme d'avant : quarante-deux. Mesuré dans la vraie page à 390 : ils tiennent sur les deux lignes de la barre, et elle ne grandit pas
  assert.notDeepEqual(COURTS, textes); for (const t of COURTS) { const q = relever(t); assert.deepEqual(q, [], decrireManques(t, q)); assert.ok(t.length <= 45, `${t.length} signes : ${t}`); assert.doesNotMatch(t, /—|–/); }
});
