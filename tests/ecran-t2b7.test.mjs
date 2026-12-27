// Lot T2b-7 (décisions 210 et 212 du cahier du J3), côté écran et côté trame. Ce que l'écran dit des quatre règles :
// - 210-1 : le compte de son cœur ne retombe plus à zéro, il redescend d'un pas par seconde sans pression ; l'étiquette, le panneau et la feuille disent « il redescend », jamais
//   « pressé ». Le champ 47 le porte (VO_REDESCEND). Forme d'avant : « Retour à 0 : … » à tout pas sans pression.
// - 210-2 : tes cellules qui touchent le cœur lui-même comptent au champ 58. Forme d'avant : la feuille disait « Rien ne presse son cœur. » pendant que tu le touchais.
// - 212 (a) : un ordre qui suit son cœur porte un petit cœur sur la tête de son épingle (champ 50, OR_SUIT), et sa feuille le dit ; hors de vue, l'écran le dit une fois.
// - 210-3 : la part que tu touches ne compte plus à rebours, son second cœur attend.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b7.mjs.
// (décision 241 e, lot T2b-16) Ta force qui manque se dit « ta force 12, il en faut 17 », une de plus que sa tenue ; formes d'avant, ici : « Cœur d'Azur : ta force 12, sa tenue 16 », « Il redescend : ta force 12, sa tenue 16 ».
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { installerService, appelerEpingle } from '../src/logique/intention.js';
import { noterVisee } from '../src/logique/viser-coeur.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { DUREE_CHUTE } from '../src/interface/pression.js';
import { disposition, modeleHud, feuilleDe, questionDe } from '../src/interface/hud.js';
import { vifAuPortrait } from '../src/interface/vivres-azur.js';
import { causeContact } from '../src/interface/textes/fins.js';
import * as T from '../src/interface/textes/ressenti.js';
import * as A from '../src/interface/textes/acte1.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, net = t => (t === null || t === undefined ? t : t.replaceAll('\u00a0', ' '));
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); assert.doesNotMatch(t, /—|–/); };
/** Écrits ici, l'essai ne les lit pas dans le code. */
const REDESCEND = 256, SUIT = 13;

// ---------------------------------------------------------------- la trame

/** Azur, son cœur en (30, 20), 5 × 5 cellules autour ; le joueur, cœur en (6, 20), voit tout. */
function monde1() {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), ix = (x, y) => y * monde.L + x;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  const bloc = (org, x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) naitre(monde, org, ix(x, y), 1); };
  bloc(azur, 28, 18, 5, 5); bloc(joueur, 4, 18, 5, 5); placerCoeur(monde, azur, ix(30, 20)); placerCoeur(monde, joueur, ix(6, 20));
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } } }); monde.etatJ2.lieu.conduite = 1;
  installerService(monde, { service: 'relatif', usure: 300 }); joueur.revele.fill(1);
  return { monde, joueur, azur, ix };
}
const vueDe = s => { const tampon = new ArrayBuffer(F.tailleTrame(s.monde.L, s.monde.H)), E = creerEcrivain(s.monde, [tampon]); ecrireTrame(E, 0); return creerLecteur().lire(tampon); };

test('210-1, trame : le champ 47 dit que le compte redescend (VO_REDESCEND, 256), sans toucher aux pas de faim ; docs/v2/trame.md le dit', () => {
  assert.equal(F.VO_REDESCEND, REDESCEND);
  assert.equal(F.faimsDe(-1), -1, 'hors de l\'objectif rivale');
  for (let f = -1; f <= 9; f++) for (const autres of [0, F.VO_BRECHE, F.VO_ASSIEGEE, F.VO_BRECHE | F.VO_ASSIEGEE]) for (const r of [0, REDESCEND]) assert.equal(F.faimsDe(((f + 1) << F.VO_FAIMS) | autres | r), f, `${f} pas de faim, ${autres}, ${r}`);
  const s = monde1(), l = s.monde.etatJ2.mercis[0], siege = () => vueDe(s).voies[F.VO_SIEGE] & REDESCEND;
  assert.equal(siege(), 0, 'aucun compte'); Object.assign(l, { org: 2, coeur: 0, attaquant: 1, fin: -1, compte: 3, siege: 0, redescend: 0 }); assert.equal(siege(), 0, 'il monte');
  l.redescend = 1; assert.deepEqual([siege(), vueDe(s).voies[F.VO_PRESSION]], [REDESCEND, 3]);
  // deux cœurs : le plus long compte parle ; le compte d'une autre attaquante, ou contre toi, ne dit rien ici
  Object.assign(s.monde.etatJ2.mercis[1], { org: 2, coeur: 1, attaquant: 1, fin: -1, compte: 5, redescend: 0 }); assert.equal(siege(), 0); s.monde.etatJ2.mercis[1].org = 1; s.monde.etatJ2.mercis[1].attaquant = 2; assert.equal(siege(), REDESCEND);
  const doc = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8'); for (const mot of ['VO_REDESCEND', 'OR_SUIT', 'coeurHorsDeVue']) assert.ok(doc.includes(mot), `trame.md dit ${mot}`);
});

test('210-2, trame : `presse` lit aussi le cœur lui-même : tes cellules qui le touchent, leur force et sa tenue ; la cellule qui cède le plus l\'emporte', () => {
  const s = monde1(), { monde, joueur, azur, ix } = s, P = monde.travail, presse = () => Array.from(vueDe(s).presse);
  const oter = (x, y) => { const i = ix(x, y); monde.proprio[i] = 0; azur.liste.set(Array.from(azur.liste.subarray(0, azur.n)).filter(j => j !== i)); azur.n--; };
  for (const [x, y] of [[29, 19], [28, 18], [28, 19], [29, 18], [28, 20]]) oter(x, y);
  naitre(monde, joueur, ix(29, 19), 1); // de biais contre son cœur
  const poser = (x, y, force, tenue) => { P.contactPression[ix(x, y)] = force; P.contactTenue[ix(x, y)] = tenue; };
  P.contactTenue.fill(0); assert.deepEqual(presse(), [-1, -1, -1, -1, -1, -1]);
  poser(30, 20, 0.12, 0.1); assert.deepEqual(presse(), [30, 20, 1, 12, 10, 1], 'la diagonale compte');
  poser(29, 20, 0.02, 0.2); assert.deepEqual(presse(), [30, 20, 1, 12, 10, 1]); poser(29, 20, 0.4, 0.2); assert.deepEqual(presse(), [29, 20, 1, 40, 20, 1]);
});

test('212 (a), trame : la colonne OR_SUIT du champ 50 : 1, l\'épingle suit son cœur ; 0, il est sorti de vue ; −1, elle ne suit rien', () => {
  assert.equal(F.OR_SUIT, SUIT);
  const s = monde1(), { monde, joueur } = s, suit = () => { const O = vueDe(s).ordres; return [0, 1, 2].map(r => O[r * F.OR_LARGEUR + SUIT]); };
  assert.deepEqual(suit(), [-1, -1, -1]);
  const a = appelerEpingle(monde, joueur, 30, 20, 2), b = appelerEpingle(monde, joueur, 20, 20, 2);
  assert.ok(a > 0 && b > a); const n = joueur.etat.intentions.map(t => t.n); assert.deepEqual(suit(), [-1, -1, -1], 'posées, elles ne suivent rien');
  noterVisee(joueur, n[0], -1, 2, 0); assert.deepEqual(suit(), [1, -1, -1]); joueur.etatJ2.visees.find(v => v.org === 2).perdu = 1; assert.deepEqual(suit(), [0, -1, -1]);
});

// ---------------------------------------------------------------- l'étiquette, le panneau, la feuille

const COEUR = [72, 52], ELLE = segment(71, 52, 84, 52), BRAS = [...goutte(52, 52), ...segment(55, 52, 70, 52), [70, 51], [70, 53]];
/** `presse` : [cellules, force, tenue] ; `compte`, `baisse` : le compte et s'il redescend ; `faims` : ses pas de faim, comptés par la règle (−1 : inconnus). */
function lire({ tic = 100, compte = 0, baisse = false, presse = [3, 12, 16], coeur = COEUR, reste = 300, corps = BRAS, elle = ELLE, contre = [71, 52], voile = false, seconds = [], epingles = [], ordres, faim = 0, faims = -1, ...o } = {}) {
  const passe = presse !== null && presse[1] > presse[2] ? 1 : 0;
  const l = creerLecteur().lire(trameEveil({ corps, etrangers: elle.map(([x, y]) => [x, y, AZUR]), coeurs: [{ x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }], gisements: [], taches: [], epingles, jetons: { libres: 2 }, tic, delie: { n: 0, x: 0 },
    j2: { ...codeAzur(corps.length, elle.length), voies: [compte, 6, elle.length, (reste === 0 ? F.VO_ASSIEGEE : 0) | (baisse ? REDESCEND : 0) | ((faims + 1) << F.VO_FAIMS)] },
    s1: { vivres: [voile ? -1 : coeur[0], voile ? -1 : coeur[1], reste, reste > 0 ? 1 : 0, faim, 0], presse: presse === null || voile ? [-1, -1, -1, -1, -1, -1] : [...contre, ...presse, passe], seconds, ...(ordres === undefined ? {} : { ordres }) }, ...o }));
  l.revele.fill(1); return l;
}
const suite = trames => { const r = creerRessenti(); for (const t of trames) r.trame(lire(t)); return r; }, mot = r => net(r.modele.pression.texte);
const FORT = [3, 17, 16], coupe = [{ type: 'coupe', a1: 1, a2: 3, a3: 0 }], SANS_BRAS = BRAS.filter(([x]) => x < 64);

test('210-1 : le compte redescend : l\'étiquette dit « Il redescend » et la cause, tant qu\'il descend ; à zéro, « Retour à 0 »', () => {
  const pas = [{ presse: FORT, compte: 4 }, { tic: 110, corps: SANS_BRAS, evenements: coupe, presse: null, compte: 3, baisse: true }], r = suite(pas);
  assert.equal(mot(r), 'Il redescend : Azur a coupé ton bras'); assert.deepEqual([r.modele.pression.compte, r.modele.pression.chute], [3, true], 'l\'anneau suit le compte');
  // il descend encore, sans rien contre lui : la même cause ; puis zéro
  for (let k = 2; k > 0; k--) { r.trame(lire({ tic: 140 - 10 * k, corps: SANS_BRAS, presse: null, compte: k, baisse: true })); assert.equal(mot(r), 'Il redescend : Azur a coupé ton bras', `à ${k}`); }
  r.trame(lire({ tic: 140, corps: SANS_BRAS, presse: null })); assert.equal(mot(r), 'Retour à 0 : Azur a coupé ton bras');
  r.trame(lire({ tic: 140 + DUREE_CHUTE + 1, corps: SANS_BRAS, presse: null })); assert.equal(mot(r), '');
  // il descend et tu le touches de nouveau, trop faible : c'est ta force qui manque maintenant
  const q = suite(pas); q.trame(lire({ tic: 120, compte: 2, baisse: true })); assert.equal(mot(q), 'Il redescend : ta force 12, il en faut 17');
  // son cœur bouge ailleurs pendant qu'il descend : la première cause reste
  const u = suite(pas); u.trame(lire({ tic: 120, coeur: [73, 52], corps: SANS_BRAS, presse: null, compte: 2, baisse: true })); assert.equal(mot(u), 'Il redescend : Azur a coupé ton bras');
});

test('210-1 : il remonte : plus un mot de la chute, au pas même ; et un compte qui redescend sans cause vue ne se dit jamais « pressé »', () => {
  const r = suite([{ presse: FORT, compte: 4 }, { tic: 110, compte: 3, baisse: true }]); assert.equal(mot(r), 'Il redescend : ta force 12, il en faut 17');
  r.trame(lire({ tic: 120, presse: FORT, compte: 4 })); assert.equal(mot(r), 'Cœur d\'Azur pressé : 4/6'); assert.equal(r.modele.pression.chute, false);
  // la page s'ouvre pendant qu'il descend ; ou la chute a commencé pendant qu'il était caché
  assert.equal(mot(suite([{ presse: null, compte: 3, baisse: true }])), 'Cœur d\'Azur : 3/6');
  assert.equal(mot(suite([{ presse: FORT, compte: 4 }, { tic: 110, voile: true, compte: 3, baisse: true }, { tic: 120, coeur: [73, 52], presse: null, compte: 2, baisse: true }])), 'Cœur d\'Azur : 2/6');
  // un pas de faim, et il mange de nouveau au même tic (vivres, graine 19, tic 5 801) : le compte, sans rien de « pressé » ; pressé et sans rien à manger, « sans flocon » ; sans la donnée de la règle, ce qui lui reste décide
  assert.equal(mot(suite([{ presse: null, reste: 0, faims: 0 }, { tic: 101, presse: null, reste: 1, compte: 1, faims: 1 }])), 'Cœur d\'Azur : 1/6'); assert.equal(mot(suite([{ presse: FORT, reste: 0, compte: 2, faims: 2 }])), 'Cœur d\'Azur sans flocon : 2/6');
  assert.equal(mot(suite([{ presse: FORT, compte: 3, faims: 2 }, { tic: 110, presse: FORT, compte: 4, faims: 2 }])), 'Cœur d\'Azur pressé : 4/6'); assert.equal(mot(suite([{ presse: null, reste: 1, compte: 1 }])), 'Cœur d\'Azur pressé : 1/6');
  // de deux pas d'un coup (le siège levé, la pression reste) : il redescend, il n'est pas à zéro
  assert.equal(mot(suite([{ presse: null, reste: 0, compte: 5 }, { tic: 110, presse: null, reste: 40, compte: 2, baisse: true }])), 'Il redescend : son cœur mange de nouveau');
  // (refondu, relecture du 27/12 (249 c) : « cellule d'Azur morte, vise son cœur » à la barre, sur deux lignes : son début y est plus court ; formes d'avant : « Il redescend : sa cellule est morte, avance », 44 signes)
  // (refondu, décision 251 c, 3 : « sa cellule que tu pressais est morte, avance » à la souris et au carnet, sa forme courte à la barre ; la borne juge ce que la barre écrit. Forme d'avant : « la cellule pressée est tombée », partout)
  for (const c of ['bouge', 'coupe', 'cedee', 'mange', 'encore', 'tombe', 'force']) for (const n of [0, 3]) for (const court of [false, true]) { const t = T.compteRetombe(c, 2, 3, 16, n, court); conforme(t); const bref = court && c === 'cedee'; assert.match(t, bref ? (n > 0 ? /^Il baisse : / : /^À 0 : /) : n > 0 ? /^Il redescend : / : /^Retour à 0 : /); if (court || c !== 'cedee') assert.ok(t.length <= (bref ? 47 : 44), `${t.length} : ${t}`); }
});

const panneau = o => { const [L, H] = [1400, 966], vue = lire({ objectif: { id: F.OBJECTIFS.rivale, fin: 6000 }, ...o }), c = creerCamera({ largeur: W, hauteur: W, j2: true }), d = disposition(L, H, { j2: true, u1: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 60, cy: 52, rayon: 40 });
  return modeleHud({ vue, etat: {}, camera: c, disposition: d, }, {}).bandeau.panneau; };
test('210-1 : le panneau et la barre du téléphone disent où en est le compte, et qu\'il redescend ; le siège garde « de suite »', () => {
  const v = (...a) => A.voiesRivale(...a).condition, b = (...a) => net(A.conditionBreve(...a));
  // (compte, pas, reste, visibles, sansFlocon, mange, redescend)
  assert.equal(v(3, 6, 47, 47, false, 165, false), 'Son cœur est pressé : 3 s sur 6'); assert.equal(v(3, 6, 47, 47, false, 165, true), 'Le compte redescend : 3 s sur 6');
  assert.equal(v(3, 6, 47, 47, true, 0, false), 'Son cœur ne mange plus : 6 s de suite (3/6)'); assert.equal(v(3, 6, 47, 47, true, 0, true), 'Son cœur ne mange plus : 6 s de suite (3/6)');
  assert.equal(b(3, 6, false, 165, false), 'Le cœur d\'Azur est pressé : 3 s sur 6'); assert.equal(b(3, 6, false, 165, true), 'Le compte redescend : 3 s sur 6');
  for (const t of [v(3, 6, 47, 47, false, 165, false), v(3, 6, 47, 47, false, 165, true)]) conforme(t);
  // de la trame à l'écran
  const vif = o => net(vifAuPortrait(lire(o), { progres: 0, alerte: false, condition: '' }, {}, null).texte); assert.equal(vif({ presse: FORT, compte: 2 }), 'Le cœur d\'Azur est pressé : 2 s sur 6'); assert.equal(vif({ compte: 2, baisse: true }), 'Le compte redescend : 2 s sur 6');
  // tous ses pas sont de la faim, et il vient de retrouver à manger : le compte attend le pas suivant ; rien ne le presse, l'écran ne dit que le nombre
  assert.equal(net(panneau({ presse: null, reste: 40, compte: 5, faims: 5 }).condition), 'Son cœur : 5 s sur 6'); assert.equal(vif({ presse: null, reste: 40, compte: 5, faims: 5 }), 'Le cœur d\'Azur : 5 s sur 6'); assert.equal(vif({ presse: FORT, compte: 5, faims: 4 }), 'Le cœur d\'Azur est pressé : 5 s sur 6');
  assert.equal(net(panneau({ compte: 2, baisse: true }).condition), 'Le compte redescend : 2 s sur 6'); assert.equal(net(panneau({ presse: FORT, compte: 2 }).condition), 'Son cœur est pressé : 2 s sur 6');
});

const pourquoi = (o, [x, y] = COEUR) => feuilleDe(lire(o), { genre: 'rivale', org: AZUR, x, y }, { notions: ['morsure'], u1: true }).pourquoi.map(net);
test('210 et 212, la feuille de son cœur : le compte qui redescend, et le geste : posés sur lui, un Appel et une Morsure le suivent', () => {
  const GESTE = pourquoi({})[1]; assert.equal(GESTE, 'Presse-le 6 s : un Appel et une Morsure posés sur lui le suivent tant que tu le vois. Une seconde sans pression en retire une. D\'ordinaire, il faut 2 ou 3 cellules à toi contre la même des siennes.'); conforme(GESTE);
  assert.equal(pourquoi({ presse: [3, 19, 16], compte: 4 })[0], 'À son cœur : 3 cellules à toi, ta force 19 contre sa tenue 16 : 4 s sur 6.');
  assert.equal(pourquoi({ presse: [2, 9, 16], compte: 3, baisse: true })[0], 'À son cœur : 2 cellules à toi, ta force 9 contre sa tenue 16 : 3 s sur 6, le compte redescend.');
  assert.equal(pourquoi({ presse: null, compte: 3, baisse: true })[0], 'Rien ne presse son cœur : 3 s sur 6, le compte redescend.'); assert.equal(pourquoi({ presse: null })[0], 'Rien ne presse son cœur.');
  // la cellule pressée est tombée au pas qu'elle a fait compter : il ne redescend pas encore
  assert.equal(pourquoi({ presse: null, compte: 3 })[0], 'Son cœur : 3 s sur 6.');
  for (const o of [{ presse: [2, 9, 16], compte: 3, baisse: true }, { presse: null, compte: 3, baisse: true }]) conforme(pourquoi(o)[0]);
  const carte = net(A.texteLigne(A.LIGNES_ACTE_I.find(q => q.id === 'contact.faim'), {})); assert.equal(carte, 'Contre Azur, trois moyens. Prends-lui la place, tranche son bras, ou presse son cœur 6 s : un Appel sur lui, 2 ou 3 cellules, une Morsure.');
});

test('210-1, la carte de fin : « de suite » ne se dit que du siège ; un compte pressé dit jusqu\'où il est monté', () => {
  const az = o => ({ pas: 6, merci: null, devore: false, serie: 4, siege: false, melee: false, flocons: 1, ...o }), dit = (o, fin = null) => net(causeContact('finDatee', az(o), fin));
  assert.equal(dit({}), 'Tu as pressé le cœur d\'Azur jusqu\'à 4 s : il en faut 6.'); assert.equal(dit({ siege: true }), 'Azur n\'a été privée de flocons que 4 s : il en faut 6 de suite.');
  assert.equal(dit({ melee: true }), 'Sans flocon ou le cœur pressé, le compte d\'Azur n\'est monté qu\'à 4 s : il en faut 6.');
  const fin = o => ({ n: 1, depuis: null, dernier: -1, tenu: -1, encore: false, compte: 4, siege: false, melee: false, vu: true, dessus: false, trait: false, ombre: false, ...o });
  assert.match(dit({}, fin()), /^Au temps écoulé, le compte de son cœur était à 4 s : il en faut 6\. Ce qui a manqué : 2 s de plus\. Pour gagner : presse son cœur plus tôt\.$/);   // (T3-3, retouche de la décision 250 ; forme d'avant : « … Presse-le plus tôt. »)
  assert.match(dit({ siege: true }, fin({ siege: true })), /^Au temps écoulé, Azur n'avait plus de flocon depuis 4 s : il en faut 6\./); assert.match(dit({ melee: true }, fin({ melee: true })), /^Au temps écoulé, le compte de son cœur était à 4 s : il en faut 6\./);
  assert.equal(net(causeContact('plusDeCoeur', az({ devore: true }))), 'Azur a pressé ton cœur 6 s, puis l\'a dévoré, et ton corps avec. Pour gagner : tranche à la Lame ce qui presse ton cœur, sans attendre.');   // (T3-3, retouche de la décision 250 ; forme d'avant : « À la Lame, tranche ce qui le presse. »)
  for (const t of [dit({}), dit({ melee: true }), dit({}, fin())]) conforme(t);
});

// ---------------------------------------------------------------- l'épingle qui suit

const EPINGLE = { numero: 7, x: 72, y: 52, t0: 50, type: 'etendue' }, ligne = (type, suit) => { const l = new Array(17).fill(0); l[0] = type; for (let c = 7; c <= 14; c++) l[c] = -1; l[SUIT] = suit; l[16] = 250; return l; };
/** La toile dessinée, ses appels relevés ; `epingles` de la scène. */
function toile(v, [L, H] = [1400, 966]) {
  const c = creerCamera({ largeur: W, hauteur: W, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: 60, cy: 52, rayon: 30 });
  const j = [], ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? t => ({ width: 7 * t.length }) : k === 'fillStyle' ? j.remplir : (...a) => { j.push([k, ...a]); }), set: (_, k, x) => { if (k === 'fillStyle') j.remplir = x; return true; } });
  const r = creerRessenti(); r.trame(v);
  const s = creerLentilles({ toile: { getContext: () => ctx, width: 0, height: 0 }, densite: () => 1 }).dessiner(v, { lentille: 0 }, c, { largeur: L, hauteur: H, u1: L > 500, azur: { x: 85, y: 52 }, ressenti: r.modele, eviter: [], eviterRessenti: [] });
  return { epingles: s.epingles.map(e => e.suit), appels: j, tete: versEcran(c, 72.5, 52.5) };
}
test('212 (a), le signe : l\'épingle qui suit son cœur porte un petit cœur à la place de son point ; perdue de vue, ou posée ailleurs, le point', () => {
  for (const taille of [[1400, 966], [390, 844]]) for (const code of [2, 5]) {
    const v = suit => lire({ epingles: [{ ...EPINGLE, type: code }], ordres: [ligne(code, suit)] }), [oui, perdu, non] = [1, 0, -1].map(k => toile(v(k), taille));
    assert.deepEqual([oui.epingles, perdu.epingles, non.epingles], [[true], [false], [false]]);
    // le point : un arc de 3 px au centre de la tête, 13 px au-dessus ; le cœur : deux arcs de 2 px et une pointe, dedans
    const autour = a => a.appels.filter(q => q[0] === 'arc' && q[3] < 7 && Math.abs(q[1] - oui.tete.x) < 4 && Math.abs(q[2] - (oui.tete.y - 13)) < 4).map(q => q[3]);
    assert.deepEqual(autour(perdu), [3]); assert.deepEqual(autour(non), [3]); assert.deepEqual(autour(oui), [2, 2]);
  }
  // la colonne d'une Route ou d'un Relier est un jalon : jamais un signe
  for (const code of [4, 7]) assert.deepEqual(toile(lire({ epingles: [{ ...EPINGLE, type: code === 4 ? 'route' : 'relier' }], ordres: [ligne(code, 1)] })).epingles.filter(e => e), []);
});
test('212 (a), sa feuille : elle suit le cœur d\'Azur tant que tu le vois ; perdu, elle reste là où tu l\'as vu ; sinon rien de plus', () => {
  const f = suit => feuilleDe(lire({ epingles: [EPINGLE], ordres: [ligne(2, suit)] }), { genre: 'epingle', numero: 7 }, { notions: ['appel'], u1: true }).pourquoi, dit = suit => [f(suit)].flat().map(net);
  assert.equal(dit(1)[0], 'Elle suit le cœur d\'Azur tant que tu le vois.'); assert.equal(dit(0)[0], 'Son cœur est sorti de ta vue : elle reste là où tu l\'as vu.'); assert.ok(!dit(-1).some(t => /cœur/.test(t)));
  conforme(dit(1)[0]); conforme(dit(0)[0]);
  // sa cible, sur sa feuille et à la question « Remplacer quelle épingle ? » : le cœur, pas « sol »
  const v = suit => lire({ epingles: [EPINGLE], ordres: [ligne(2, suit)], tic: 200 }), Q = { x: 40, y: 40, typeAppel: 'etendue' }, c = creerCamera({ largeur: W, hauteur: W, j2: true });
  const vu = suit => net([feuilleDe(v(suit), { genre: 'epingle', numero: 7 }, { notions: ['appel'], u1: true }).vu].flat()[0]).replace(/ · âge.*/, ''), debut = q => q.epingles.map(e => net(e.texte).replace(/ · âge.*/, ''));
  const choix = suit => debut(questionDe(v(suit), Q)), D = disposition(1400, 966, { j2: true, u1: true }), m = modeleHud({ vue: v(1), camera: c, disposition: D }), garde = suit => debut(modeleHud({ vue: v(suit), etat: { question: Q }, camera: c, disposition: D }, m).question);
  assert.deepEqual([1, 0, -1].map(vu), ['Cible : le cœur d\'Azur', 'Cible : son cœur', 'Cible : sol']); for (const k of [1, 0]) conforme(vu(k));
  assert.deepEqual([1, 0, -1].map(choix), [['Cible 1 : le cœur d\'Azur'], ['Cible 1 : son cœur'], ['Cible 1 : sol']]); assert.deepEqual([1, 0, -1].map(garde), [1, 0, -1].map(choix), 'la question gardée aussi');
});

test('212 (a), hors de vue : « Son cœur est sorti de ta vue », à la dernière case vue, trois secondes ; une fois au carnet ; deux ordres, un seul mot ; la même épingle, plus jamais', () => {
  const r = creerRessenti(), c = creerCamera({ largeur: W, hauteur: W, j2: true }); redimensionner(c, 823, 707); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  const mots = () => placerRessenti(r.modele, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 8 * t.length }).etiquettes.map(e => net(e.texte)).filter(t => /vue/.test(t));
  const perdu = (...n) => n.map(a1 => ({ type: 'coeurHorsDeVue', a1, a2: 0, a3: 52 * W + 72 })), t = (tic, evenements = []) => { r.trame(lire({ tic, presse: null, voile: true, evenements })); return r.annonces().map(a => net(a.texte)); };
  t(100); const l = t(101, perdu(7, 8)); assert.deepEqual(mots(), ['Son cœur est sorti de ta vue']); assert.deepEqual(l, ['Son cœur est sorti de ta vue : ton ordre reste là où tu l\'as vu.']); for (const x of [...mots(), ...l]) conforme(x);
  const p = r.modele.parees.find(q => /vue/.test(net(q.texte))); assert.deepEqual([p.x, p.y], [72, 52]);
  assert.deepEqual(t(102), []); t(132); assert.deepEqual(mots(), []);
  assert.deepEqual(t(200, perdu(7)), [], 'la même épingle'); assert.deepEqual(mots(), []); assert.deepEqual(t(210, perdu(8)), []); assert.equal(t(220, perdu(9)).length, 1, 'un autre ordre');
  // une partie recommencée : ses numéros repartent
  t(5); assert.equal(t(6, perdu(7)).length, 1);
});

// ---------------------------------------------------------------- la part touchée

const E = F.ETATS_SECOND, bloc = (x0, y0, l, h) => { const c = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + l; x++) c.push([x, y]); return c; };
const PART = bloc(70, 60, 6, 6), MOI = [...goutte(52, 52), ...segment(55, 52, 64, 52)], VERS = segment(64, 53, 64, 62), CONTRE = [...MOI, ...VERS, ...segment(65, 62, 69, 62)];
/** La part grise d'Azur, promise au tic `promis` ; `corps` : le tien, contre elle ou non. */
function part({ tic = 100, promis = 278, corps = CONTRE, coupee = 1, org = AZUR, etat = E.attend, x = 72, y = 62 } = {}) {
  const gris = org === AZUR ? PART : [], l = creerLecteur().lire(trameEveil({ corps: org === 1 ? [...MOI, ...PART] : corps, etrangers: [...segment(20, 40, 30, 40), ...gris, ...(org === 1 && corps === CONTRE ? segment(76, 62, 80, 62) : [])].map(([x, y]) => [x, y, AZUR]), j2: codeAzur(corps.length, 47),
    coeurs: [{ x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }], gisements: [], taches: [], epingles: [], jetons: { libres: 2 }, tic, delie: { n: 0, x: 0 }, s1: { seconds: [[org, etat, x, y, promis, 36, 1, coupee]] } }));
  l.revele.fill(1); for (const [u, v] of gris) l.cellules[F.CE_LARGEUR * (v * W + u) + F.CE_SAT] = F.SAT_LAMBEAU; return l;
}
const restes = trames => { const r = creerRessenti(); for (const t of trames) r.trame(part(t)); return [...r.modele.restes, ...r.modele.coeurs.filter(c => c.second === true)].map(p => net(p.texte)); };
test('210-3 : la part que tu touches : « Tu bloques son second cœur » (249 a, 2 ; forme d\'avant : « Garde le contact : pas de second cœur ») ; tu la lâches, le compte à rebours reprend ; la tienne, qu\'Azur touche, compte à rebours (215 b)', () => {
  const TOUCHE = 'Tu bloques son second cœur';
  assert.deepEqual(restes([{}]), [TOUCHE]); assert.deepEqual(restes([{}, { tic: 111, promis: 289 }, { tic: 121, promis: 299 }]), [TOUCHE], 'à chaque pas de contact, l\'attente recommence');
  // elle vient d'être coupée, rien ne la touche : le compte à rebours ; lâchée depuis une seconde aussi, même si ton bras revient contre elle entre deux pas
  assert.deepEqual(restes([{ corps: MOI, promis: 279 }]), ['Un second cœur d\'Azur naît ici dans 18 s : 36 cellules, il en faut 15']);
  assert.deepEqual(restes([{}, { tic: 121, promis: 278 }]), ['Un second cœur d\'Azur naît ici dans 16 s : 36 cellules, il en faut 15']);
  // une part que le contact a usée n'a toujours pas de mot
  assert.deepEqual(restes([{ coupee: 0 }]), []);
  // (215 b) forme d'avant, dans le lot : « Azur touche ta part : son second cœur attend » ; la règle ne vaut plus que pour les parts d'Azur
  for (const corps of [CONTRE, MOI]) assert.deepEqual(restes([{ org: 1, corps }]), ['Un second cœur naît ici dans 18 s']);
  conforme(TOUCHE);
});
test('210-3 : la feuille de cette part le dit aussi ; et une part tranchée, perdue puis promise de nouveau pendant que tu la touches, garde son mot', () => {
  const f = o => feuilleDe(part(o), { genre: 'rivale', org: AZUR, x: 72, y: 62 }, { notions: ['morsure'], u1: true }).pourquoi.map(net);
  assert.equal(f({})[1], 'Tant que tu la touches, aucun second cœur n\'y naît.'); assert.match(f({ corps: MOI })[1], /^Un second cœur d'Azur naît dans 18 s/); conforme(f({})[1]);
  assert.deepEqual(restes([{}, { tic: 111, promis: 289, etat: E.sansFlocon, coupee: 0 }, { tic: 131, promis: 309, coupee: 0 }]), ['Tu bloques son second cœur']);
});
