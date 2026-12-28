// Décision 155 (d) du cahier du J3, défaut D3 du joueur neuf de S1-1 (docs/v2/s1/neuf-s1-1.md) : [Poussée] était offerte sur
// une Morsure, avec un aperçu chiffré, puis toujours refusée (« Cette épingle n'est plus là ») ; et « Trésor plein : dépense-le
// (Poussée) » se montrait sans une épingle qui puisse la recevoir. La règle générale : l'offre et l'aperçu lisent le même refus
// que la commande. Une décision offerte et active n'est jamais refusée ; un aperçu dont la commande serait refusée se ferme et
// dit le refus, au lieu d'un chiffre et d'un [Confirmer]. Trames fabriquées, puis des parties jouées des quatre lieux de l'acte I.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { segmentCoupe, refusCoupe } from '../src/interface/offre.js';
import { modeleHud, disposition, feuilleDe } from '../src/interface/hud.js';
import { REFUS_ECRAN, texteRefus, causeBouton } from '../src/interface/textes/ressenti.js';
import { bouton as texteBouton } from '../src/interface/textes/acte1.js';
import { lancerFantome, ecrireFantome, annulerFantome } from '../src/jeu/fantome.js';
import { prendreTrame, rendreTrame, avancerPartie, creerPartie, mondeDe } from '../src/jeu/partie.js';
import { seuilPoussee } from '../src/jeu/page.js';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { TYPES } from '../src/logique/structures/types.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], AZUR = [...segment(72, 70, 84, 70)].map(([x, y]) => [x, y, 2]);
const ACTE = ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir'];
const APPEL = { numero: 3, x: 60, y: 40, t0: 100, type: 2 }, MORSURE = { numero: 4, x: 78, y: 70, t0: 100, type: 5 }, D = disposition(823, 707);
const COEUR = { x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }, { pousser, couper } = F.COMMANDES, R = F.RAISONS;

function banc({ monde = {}, notions = ACTE, seuil = 5, retouche = () => {} } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const soumis = [], lances = [], annules = [], lecteur = creerLecteur();
  const ctl = creerControle({ camera, notions, priorite: true, seuilPoussee: seuil, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c), annulerFantome: () => annules.push(1) });
  let t = 1000, tic = 300;
  const b = {
    ctl, soumis, lances, annules,
    trame(o = {}) { tic++; b.vue = lecteur.lire(trameEveil({ corps: CORPS, etrangers: AZUR, coeurs: [COEUR], epingles: [APPEL, MORSURE], jetons: { libres: 1 }, tic, j2: codeAzur(CORPS.length, AZUR.length), ...monde, ...o })); retouche(b.vue); ctl.trame(b.vue); return b; },
    clic([x, y]) {
      const q = versEcran(camera, x + 0.5, y + 0.5);
      for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += 40; ctl.image(t, 0.04); }
      t += 600; ctl.image(t, 0.04); return b;
    },
    // Tab choisit l'épingle suivante, Entrée ouvre sa feuille : au clavier, sans la loupe que la rivale sous la Morsure ouvrirait
    ouvrir(numero) { for (const code of ['Tab', 'Tab', 'Enter']) { if (ctl.etat().epingle === numero && code === 'Tab') continue; ctl.gestes.touche({ phase: 'bas', code, t }); ctl.gestes.touche({ phase: 'haut', code, t }); t += 40; } return b; },
    hud: () => modeleHud({ vue: b.vue, etat: ctl.etat(), camera, disposition: D, notions, seuilPoussee: seuil }),
    decision: nom => b.hud().feuille.decisions.find(d => d.nom === nom),
  };
  return b.trame();
}

test('155 (d), D3 : la feuille d\'une Morsure n\'offre ni [Poussée] ni [D\'abord], et leurs touches n\'y donnent rien ; [Lever] et [Remplacer] restent', () => {
  const b = banc().ouvrir(4);
  assert.deepEqual([b.ctl.etat().feuille?.genre, b.ctl.etat().feuille?.numero], ['epingle', 4]);
  assert.deepEqual(b.hud().feuille.decisions.map(d => d.nom), ['lever', 'remplacerEpingle']);
  assert.equal(b.ctl.bouton('poussee'), false); assert.equal(b.ctl.bouton('dabord'), false); assert.equal(b.ctl.bouton('tenir'), false);
  assert.deepEqual([b.lances, b.soumis], [[], []]);
});

test('155 (d) : sur un Appel, [Poussée] est grisée quand la commande serait refusée, la feuille dit la même cause que le refus, et le bouton la redit sans aperçu ; sinon elle ouvre son aperçu', () => {
  const cas = [
    ['aucun Appel libre', { jetons: { libres: 0 } }, 5, R.aucunJeton],
    ['trésor sous le seuil du lieu', { coeurs: [{ ...COEUR, tresor: [4, 0, 0] }] }, 5, R.tresorVide],
    ['une Poussée déjà en route', { retouche: v => v.poussees.set([1, 0, 3, 20, 340]) }, 5, R.verrou],
    ['trésor de 4, seuil de 1 (Carmin)', { coeurs: [{ ...COEUR, tresor: [4, 0, 0] }] }, 1, 0],
    ['tout est là', {}, 5, 0],
  ];
  for (const [nom, { retouche, ...monde }, seuil, raison] of cas) {
    const b = banc({ monde, seuil, retouche }).clic([60, 40]), d = b.decision('poussee'), dit = b.hud().feuille.pourquoi.join('\n');
    assert.ok(d, `${nom} : la décision est là`);
    if (raison === 0) { assert.notEqual(d.inactif, true, nom); assert.equal(b.ctl.bouton('poussee'), true, nom); assert.deepEqual(b.lances, [{ type: 'pousser', epingle: 3 }], nom); continue; }
    const cause = texteRefus(pousser, raison, seuil);
    assert.doesNotMatch(cause, /^Refus/, `${nom} : une cause écrite`);
    assert.equal(d.inactif, true, nom); assert.ok(dit.includes(causeBouton(texteBouton('poussee'), cause)), `${nom} : « ${dit} » dit « ${cause} »`);   // (157 i) sous le nom du bouton
    assert.equal(b.ctl.bouton('poussee'), false, nom); assert.deepEqual(b.lances, [], nom);
    assert.equal(b.hud().refus?.texte, cause, `${nom} : le bouton pressé redit la cause`);
  }
});

test('155 (d) : [Tenir] est grisé, avec sa cause, là où l\'ordre serait refusé (un point du sol) ; actif sur un flocon où le corps est', () => {
  const b = banc().clic([60, 40]);
  assert.equal(b.decision('tenir').inactif, true);
  assert.ok(b.hud().feuille.pourquoi.includes(causeBouton('Tenir', texteRefus(F.COMMANDES.remplacer, R.ordreInvalide))), b.hud().feuille.pourquoi.join('\n'));
  assert.equal(b.ctl.bouton('tenir'), false); assert.deepEqual(b.soumis, []);
  const f = banc({ monde: { epingles: [{ numero: 3, x: 68, y: 52, t0: 100, type: 1 }] } }).clic([68, 52]);
  assert.notEqual(f.decision('tenir').inactif, true); assert.equal(f.ctl.bouton('tenir'), true); assert.equal(f.soumis[0]?.ordre, 'tenir');
});

test('155 (d) : « Trésor plein : dépense-le (Poussée) » ne se montre que si une épingle posée peut la recevoir', () => {
  // (T2b-12, 4 : l'alerte lit aussi la ligne du Trésor ; forme d'avant : le compte des pouls seul, « v.budget[F.BP_PLEIN] = 3 », à côté d'un Trésor à 30 sur 60)
  const plein = v => { v.budget[F.BP_PLEIN] = 3; v.coeurs[F.CO_TRESOR] = v.coeurs[F.CO_PLAFOND]; };
  const dit = (monde, retouche = plein) => banc({ monde, retouche }).hud().bandeau.economie?.plein ?? null;
  assert.match(dit({}) ?? '', /Poussée/, 'un Appel posé, un jeton libre, le trésor : la Poussée est possible');
  assert.equal(dit({ epingles: [MORSURE] }), null, 'une Morsure seule');
  assert.equal(dit({ epingles: [] }), null, 'aucune épingle');
  assert.equal(dit({ jetons: { libres: 0 } }), null, 'aucun jeton libre');
  assert.equal(dit({}, v => { plein(v); v.poussees.set([1, 0, 3, 20, 340]); }), null, 'une Poussée déjà en route');
});

test('155 (d) : [Rétracter] nomme la structure de la feuille même quand une autre porte son numéro : son identifiant part, et non un numéro que la commande refuse (16)', () => {
  assert.deepEqual([...F.PREFIXES_STRUCTURE], TYPES.map(t => t.prefixe), 'les préfixes de la trame sont ceux de la logique');
  const T = { numero: 7, t: 'tronc', cellules: segment(57, 52, 62, 52) }, B = { numero: 7, t: 'boucle', cellules: segment(64, 52, 66, 52) };
  for (const [structures, attendu] of [[[T], 7], [[T, B], 'T7']]) {
    const b = banc({ monde: { structures, epingles: [] } }).clic([59, 52]);
    assert.equal(b.ctl.etat().feuille?.t, F.TYPES_STRUCTURE.tronc);
    assert.equal(b.ctl.bouton('retracter'), true); assert.deepEqual(b.lances, [{ type: 'rendre', structure: attendu, x: 59, y: 52 }]);   // (T3-2, 242 b) sa cellule touchée. Forme d'avant : sans x ni y
  }
});

test('155 (d) : [Trancher] n\'est offerte sur une structure que si une veine passe sous sa puce ; sans elle, le bouton ne faisait rien, sans un mot', () => {
  const structures = [{ numero: 7, t: 'tronc', cellules: segment(57, 52, 62, 52) }];
  const noms = (nom, retouche) => { const b = banc({ monde: { structures, epingles: [] }, retouche }).clic([59, 52]); assert.equal(b.ctl.etat().feuille?.t, F.TYPES_STRUCTURE.tronc, nom); return b.hud().feuille.decisions.map(d => d.nom); };
  assert.ok(noms('une veine', v => { v.veines.fill(0); for (let x = 55; x < 66; x++) v.veines[(52 * v.W + x) * F.VE_LARGEUR + F.VE_D + F.ARETE_DX.findIndex((dx, k) => dx === 1 && F.ARETE_DY[k] === 0)] = 3; }).includes('trancher'));
  assert.ok(!noms('aucune', v => v.veines.fill(0)).includes('trancher'));
});

// ---------------------------------------------------------------- l'aperçu

const lire = (P, lecteur, f) => { const t = prendreTrame(P); try { return f(lecteur.lire(t.buffer)); } finally { rendreTrame(P, t.buffer); } };

test('155 (d) : l\'aperçu publie le refus que la commande aurait (champ 45 : son code et sa raison) ; une commande acceptée n\'y écrit rien', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 11 }), lecteur = creerLecteur(), M = mondeDe(P);
  avancerPartie(P, 300);
  const c = M.organismes[2].etat.coeurs[0].cellule, x = c % M.L, y = (c - c % M.L) / M.L;
  for (const [commande, code, raison] of [
    [{ type: 'couper', cible: 2, x0: x - 3, y0: y, x1: x + 3, y1: y }, couper, R.horsTerritoire],
    [{ type: 'pousser', epingle: 99 }, pousser, R.epingleInconnue],
    [{ type: 'regler', parametre: 'cran', valeur: 2 }, 0, 0],
  ]) {
    const S = lancerFantome(P, commande, { mode: 'local' }); ecrireFantome(P, S);
    lire(P, lecteur, v => assert.deepEqual([v.apercuActe[F.AA_CODE], v.apercuActe[F.AA_RAISON]], [code, raison], JSON.stringify(commande)));
    annulerFantome(S); ecrireFantome(P, S);
    lire(P, lecteur, v => assert.equal(v.apercuActe[F.AA_CODE], 0, 'annulé : 0'));
  }
});

test('155 (d) : un aperçu dont la commande serait refusée se ferme à la trame qui le dit : ni chiffre, ni [Confirmer] ; la ligne dit le refus, et rien n\'est soumis', () => {
  const b = banc().clic([60, 40]);
  assert.equal(b.ctl.bouton('poussee'), true);
  b.trame({ j3: { apercuActe: [pousser, 0, 0, 0, 0, 0, 0, R.tresorVide] } });
  assert.equal(b.ctl.etat().fantome, null); assert.equal(b.annules.length, 1); assert.equal(b.ctl.bouton('confirmer'), false);
  const m = b.hud();
  assert.equal(m.fantome, null); assert.equal(m.refus?.texte, texteRefus(pousser, R.tresorVide)); assert.equal(m.feuille?.genre, 'epingle', 'la feuille reste');
  assert.deepEqual(b.soumis, []);
});

// ---------------------------------------------------------------- toutes les décisions offertes, dans des parties jouées

// ce qu'un joueur peut toucher sur cette trame : [x, y] de chaque épingle, cœur, structure, cellule et structure d'une rivale
function touchables(v) {
  const l = [];
  for (let r = 0; r < F.EP_LIGNES; r++) { const b = r * F.EP_LARGEUR; if (v.epingles[b + F.EP_NUMERO] !== F.VIDE) l.push([v.epingles[b + F.EP_X], v.epingles[b + F.EP_Y]]); }
  for (let r = 0; r < F.CO_LIGNES; r++) { const b = r * F.CO_LARGEUR; if (v.coeurs[b + F.CO_X] >= 0) l.push([v.coeurs[b + F.CO_X], v.coeurs[b + F.CO_Y]]); }
  for (let r = 0; r < F.ST_LIGNES; r++) { const b = r * F.ST_LARGEUR; if (v.structures[b + F.ST_NUMERO] > 0) l.push([v.structures[b + F.ST_X], v.structures[b + F.ST_Y]]); }
  const rivales = []; for (let i = 0; i < v.N; i++) if (v.proprio[i] >= 2 && v.proprio[i] <= 4 && v.revele[i]) rivales.push(i);
  for (let k = 0; k < rivales.length; k += Math.max(1, Math.floor(rivales.length / 6))) l.push([rivales[k] % v.W, Math.floor(rivales[k] / v.W)]);
  for (let r = 0; r < F.SA_LIGNES; r++) { const b = r * F.SA_LARGEUR; if (v.structuresAutres[b + F.SA_ORG] > 0) l.push([v.structuresAutres[b + F.SA_X], v.structuresAutres[b + F.SA_Y]]); }
  const bord = rivales.filter(i => v.proprio[i + 1] === 0 && v.revele[i + 1]);   // à côté d'elle, le sol : [Appel]
  for (let k = 0; k < bord.length; k += Math.max(1, Math.floor(bord.length / 4))) l.push([bord[k] % v.W + 1, Math.floor(bord[k] / v.W)]);
  return l;
}

const toucher = (ctl, q) => { for (const phase of ['bas', 'haut']) ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t: phase === 'bas' ? 1000 : 1040, genre: 'souris', bouton: 0 }); };
// chaque point touchable, puis le même avec la puce de chaque structure d'une rivale que sa feuille nomme : [x, y] et [x, y, puce]
const chemins = (points, feuilleEn) => points.flatMap(p => [p, ...(feuilleEn(...p)?.puces ?? []).flatMap((q, k) => k > 0 && q.genre === 'structureAutre' ? [[...p, k]] : [])]);
// tes épingles qui attirent (Appels et Routes), et les cellules libres du flocon de numéro `n` : lues sur la trame, sans l'écran
const attirent = v => { let n = 0; for (let r = 0; r < F.EP_LIGNES; r++) { const b = r * F.EP_LARGEUR; if (v.epingles[b + F.EP_NUMERO] !== F.VIDE && [F.TYPES_EPINGLE.gisement, F.TYPES_EPINGLE.etendue, F.TYPES_EPINGLE.route].includes(v.epingles[b + F.EP_TYPE])) n++; } return n; };
const libresDu = (v, n) => { let c = 0; for (let r = 0; r < F.GI_LIGNES; r++) { const b = r * F.GI_LARGEUR; if (v.gisements[b + F.GI_NUMERO] === n) for (let i = 0; i < v.N; i++) if (v.proprio[i] === 0 && Math.hypot(i % v.W - v.gisements[b + F.GI_X], Math.floor(i / v.W) - v.gisements[b + F.GI_Y]) <= F.rayonDe(v.gisements[b + F.GI_TENU_RAYON])) c++; } return c; };

test('155 (d) : dans les quatre lieux de l\'acte I joués par leur Scripté, aucune décision active d\'une feuille ouverte n\'est refusée par la commande qu\'elle donne, et aucune décision grisée ne passerait', { timeout: 900000 }, () => {
  const vues = new Map(), refusees = [];
  // (refondu, lot T2b-1a, décision 182 b : ce qui bouche le chemin d'une Poussée se cherche sur toute la carte, et l'aperçu, gratuit, le dit ; la feuille ne grise d'avance
  // que « ton bras y est déjà », qu'elle lit de la trame. Forme d'avant : aucun refus d'une Poussée offerte, sa règle n'en ayant pas d'autre que ceux de la trame)
  const CHEMIN = [R.brasCoupe, R.plaieFraiche, R.rivaleDevant, R.murDevant], bouches = new Map();
  let auCoeur = 0, grisees = 0, seuls = 0, courtes = 0;
  for (const lieu of ['eveil', 'detour', 'contact', 'lampe']) {
    const donnees = lireLieu(lieu), notions = [...donnees.notions, ...donnees.aides], seuil = seuilPoussee(donnees), lecteur = creerLecteur(), L = donnees.largeur ?? 104, H = donnees.hauteur ?? 104;
    const camera = creerCamera({ largeur: L, hauteur: H }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: L / 2, cy: H / 2, rayon: Math.max(L, H) / 2 });
    jouerScripte(lieu, { graine: 1, duree: 5000, suivre(P, ev, tic) {
      if (tic % 60 !== 59) return;
      lire(P, lecteur, v => {
        // refondu (décision 163 a : la peau d'une rivale passe devant ses structures, dont la feuille s'ouvre par sa puce) : chaque point
        // est joué au toucher, puis par la puce de chaque structure d'une rivale que la feuille ouverte nomme. Ancienne forme :
        //   for (const [x, y] of touchables(v)) { for (let k = 0; k < 8; k++) {
        for (const [x, y, puce = -1] of chemins(touchables(v), (px, py) => { const q = versEcran(camera, px + 0.5, py + 0.5), ctl = creerControle({ camera, notions, soumettre: () => {}, lancerFantome: () => {} }); ctl.trame(v); toucher(ctl, q); return ctl.etat().feuille; })) {
          for (let k = 0; k < 8; k++) {
            const lances = [], soumis = [], ctl = creerControle({ camera, notions, actes: donnees.actes, priorite: notions.includes('priorite'), seuilPoussee: seuil, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) });
            ctl.trame(v);
            const q = versEcran(camera, x + 0.5, y + 0.5);
            toucher(ctl, q); if (puce >= 0) assert.equal(ctl.bouton('puce', puce), true, `${lieu}, tic ${v.tic} : la puce ${puce}`);
            const f = ctl.etat().feuille; soumis.length = 0;
            if (f === null) break;
            const toutes = feuilleDe(v, f, { notions, actes: donnees.actes, u1: true, seuilPoussee: seuil })?.decisions ?? [], offertes = toutes.filter(d => d.inactif !== true), d = offertes[k];
            // et l'inverse : une décision grisée l'est à raison, la commande la refuserait
            if (k === 0) for (const g of toutes) if (g.inactif === true) {
              // (décision 163) deux boutons gris par l'écran seul, la logique n'ayant rien à refuser : [D'abord] sur le seul Appel qui
              // attire (e : tout y va déjà), [Appel au flocon] quand la rivale le couvre tout entier (b)
              if (g.nom === 'dabord' && attirent(v) === 1) { seuls++; continue; }
              if (g.nom === 'appelFlocon') { assert.equal(libresDu(v, f.sol.flocon), 0, `${lieu}, tic ${v.tic} : [Appel au flocon] gris, plus une cellule libre`); continue; }
              const e = v.epingles, b = f.genre === 'epingle' ? [...Array(F.EP_LIGNES).keys()].find(r => e[r * F.EP_LARGEUR + F.EP_NUMERO] === f.numero) * F.EP_LARGEUR : 0;
              const c = g.nom === 'poussee' ? { type: 'pousser', epingle: f.numero } : g.nom === 'dabord' ? { type: 'prioriser', epingle: f.numero } : g.nom === 'tenir' ? { type: 'remplacer', epingle: f.numero, x: e[b + F.EP_X], y: e[b + F.EP_Y], ordre: 'tenir' } : segmentCoupe(f.x, f.y, f.nx, f.ny, f.org);
              const S = lancerFantome(P, c, { mode: 'complet', tics: 1 }), reste = S.jumelle.monde.proprio[f.y * v.W + f.x] === f.org; annulerFantome(S); grisees++;
              // (lot T2b-2, le Scripté va à son cœur, décision 253) [Trancher] gris par l'écran seul aussi : « trop courte ici » (décision 224 a), la règle prendrait le trait et l'Appel, sans prendre la cellule de la puce
              if (S.refus === 0 && g.nom === 'trancher' && refusCoupe(v, c, f.x, f.y) === REFUS_ECRAN.courte) { courtes++; assert.ok(reste, `${lieu}, tic ${v.tic} : [Trancher] dit la Lame trop courte, et elle prend la cellule (${f.x}, ${f.y})`); continue; }
              if (S.refus === 0) refusees.push(`${lieu}, tic ${v.tic}, ${f.genre}.${g.nom} : grisée, et la commande passerait`);
            }
            if (d === undefined) break;
            assert.equal(ctl.bouton(d.nom, d.k), true, `${lieu}, tic ${v.tic}, ${f.genre} : [${d.nom}] offerte, le bouton agit`);
            const c = lances[0] ?? soumis[0];
            vues.set(`${f.genre}.${d.nom}`, (vues.get(`${f.genre}.${d.nom}`) ?? 0) + 1);
            if (c === undefined) continue;   // elle ouvre une autre feuille, ou attend une cible
            const S = lancerFantome(P, c, { mode: 'complet', tics: 1 });
            // deux refus que la trame ne laisse pas prévoir : la coupe arrêtée au cœur, qui a lieu en deçà de lui ; et le cœur sous
            // l'empreinte de deux formes (le champ 4 n'en nomme qu'une). L'aperçu dit le second (essais ci-dessus)
            if (S.refus === R.coeur && (c.type === 'couper' || c.type === 'rendre')) auCoeur++;
            else if (c.type === 'pousser' && CHEMIN.includes(S.refus)) {
              bouches.set(S.refus, (bouches.get(S.refus) ?? 0) + 1); assert.equal(soumis.length, 0, `${lieu}, tic ${v.tic} : un chemin bouché ne coûte rien, seul l'aperçu est parti`);
              assert.doesNotMatch(texteRefus(F.COMMANDES.pousser, S.refus), /^Refus/, `${lieu}, tic ${v.tic} : l'aperçu dit ce qui bouche (${S.refus})`);
            } else if (S.refus !== 0) refusees.push(`${lieu}, tic ${v.tic}, ${f.genre}.${d.nom} : ${JSON.stringify(c)} refusée (${S.refus})`);
            annulerFantome(S);
          }
        }
      });
    } });
  }
  assert.deepEqual(refusees, []); assert.ok(grisees > 0, `${grisees} décisions grisées essayées`); assert.ok(seuls > 0, `${seuls} fois [D'abord] gris sur un seul Appel`); assert.ok(courtes > 0, `${courtes} fois [Trancher] gris, la Lame trop courte`);
  const boucheesEnTout = [...bouches.values()].reduce((a, b) => a + b, 0); assert.ok(boucheesEnTout < vues.get('epingle.poussee') / 2, `${boucheesEnTout} Poussées bouchées sur ${vues.get('epingle.poussee')} offertes`);
  assert.doesNotMatch(texteRefus(F.COMMANDES.rendre, R.coeur), /^Refus/); assert.ok(auCoeur <= [...vues.values()].reduce((a, b) => a + b, 0) / 20, `${auCoeur} refus au cœur, l'exception reste rare`);
  for (const cle of ['epingle.lever', 'epingle.dabord', 'epingle.poussee', 'structure.retracter', 'structure.trancher', 'rivale.morsure', 'structureAutre.appel']) assert.ok(vues.get(cle) > 0, `la décision ${cle} a été essayée (${[...vues].map(x => x.join(' ')).join(', ')})`);
});
