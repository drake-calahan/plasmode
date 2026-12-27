// Tâche S1-2f (décision 186 b du cahier du J3, § 0.68) : le champ 52 donne aussi le chemin d'un déplacement ordonné, par les fonctions de sa
// marche (coeur.js, avancerDeplacements), et l'écran le trace. Relevé avant : [Déplacer le cœur] confirmé, plus rien à l'écran ne disait où il
// allait ; affamé, il portait même « Ton cœur ne reçoit rien », et la proposition « rapproche-le du flocon » (muette depuis la décision 209) pendant qu'il attendait son sucre.
// 1. La règle : chaque pas de la partie est le premier pas annoncé, jusqu'à l'arrivée. 2. Le champ 11 garde la faim. 3 à 5. Les mots, la flèche.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2f.mjs. L'état identique : tools/sondes/etat-identique.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { distanceDansCorps } from '../src/logique/coeur.js';
import { creerPartie, avancerPartie, mondeDe, soumettreJoueur, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { scene } from '../src/interface/lentilles.js';
import { marcheDuCoeur } from '../src/interface/vue-ecran.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { conseilCoeur } from '../src/interface/propositions.js';
import { feuilleDe, modeleHud, disposition } from '../src/interface/hud.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { cellulesDuChemin, cheminLu, ligneDuChemin } from './aides/chemin-coeur.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('\u2019', '\''), lireLieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const cameraDe = (v, L = 1400, H = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H }); redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
const JOURNAL = JSON.parse(readFileSync(new URL('./donnees/s1-2f-coeur-duree-g1.json', import.meta.url), 'utf8')).journal;

// ---------------------------------------------------------------- la règle

// (décision 197 a : `deplacement.actif` vaut 2 pour un ordre gratuit jusqu'au bout ; formes d'avant : « === 1 »)
/** Un déplacement ordonné à `d` pas, au tic `tic` : voir(v, monde) à chaque trame, jusqu'à l'arrivée ou l'arrêt. */
function mener(nom, tic, d, voir, prep = () => {}) {
  const P = creerPartie(lireLieu(nom), { graine: 1, ...(nom === 'contact' ? { journal: JOURNAL.filter(o => o.tic < tic) } : {}) });
  if (nom !== 'contact') { const g = lireLieu(nom).gisements[1]; soumettreJoueur(P, { type: 'appeler', x: g.x, y: g.y, typeAppel: 'etendue' }); }
  avancerPartie(P, tic, { auDela: true });
  const m = mondeDe(P), org = m.organismes[1], H = org.etat.coeurs[0]; let t = -1; prep(m, org, H);
  for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && distanceDansCorps(m, org, H.cellule, i) === d) t = i;
  assert.ok(t >= 0, `${nom} : une cellule à ${d} pas`); soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: t % m.L, y: Math.floor(t / m.L) });
  const lecteur = F.creerLecteur(); for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer);
  for (let k = 0; k < 700 && (k === 0 || H.deplacement.actif !== 0); k++) { avancerPartie(P, 1); const q = prendreTrame(P); voir(lecteur.lire(q.buffer), m, [t % m.L, Math.floor(t / m.L)]); rendreTrame(P, q.buffer); }
  return { m, H, t };
}

test('186 (b) : le champ 52 porte le chemin d\'un déplacement ordonné : jusqu\'à sa cible, dans le corps, et chaque pas de la partie est le premier annoncé', () => {
  let avant = null, pas = 0, trames = 0;
  // (décision 191 a : le cœur de Premier contact ne marche plus de lui-même ; l'essai partait du tic 1 470, où le bras se retire désormais avant l'arrivée)
  // (décision 199 b : les Appels vont droit, la partie change ; c'est du tic 900 que le bras se retire avant l'arrivée, et du tic 1 470 qu'il tient. Forme d'avant : 900)
  const { H, t } = mener('contact', 1470, 12, (v, m, cible) => {
    const x = v.coeurs[F.CO_X], y = v.coeurs[F.CO_Y], l = cheminLu(v.chemins, 0, x, y);
    if (avant !== null && (avant.x !== x || avant.y !== y)) { assert.deepEqual([x, y], avant.l[1], `tic ${v.tic} : le pas annoncé`); pas++; }
    if (x !== cible[0] || y !== cible[1]) {
      trames++; assert.deepEqual(l.at(-1), cible, `tic ${v.tic} : il finit où le joueur l'envoie`);
      assert.equal(l.length - 1, distanceDansCorps(m, m.organismes[1], y * v.W + x, cible[1] * v.W + cible[0]), 'le plus court dans le corps');
      for (const [i, j] of l) assert.equal(v.proprio[j * v.W + i], F.JOUEUR);
      assert.equal(v.chemins[F.CM_PREMIER] & F.CM_ORDONNE, F.CM_ORDONNE, 'marqué ordonné');
      assert.deepEqual([v.coeurs[F.CO_CIBLE_X], v.coeurs[F.CO_CIBLE_Y]], [-1, -1], 'le champ 11 garde son sens : la cible de la faim');
    } else assert.equal(l.length, 0, 'arrivé, plus de chemin');
    avant = { x, y, l };
  });
  assert.equal(H.cellule, t, 'il arrive'); assert.ok(pas >= 10 && trames > 100, `${pas} pas, ${trames} trames`);
});

test('186 (b) : à La lampe, où le cœur ne marche pas de lui-même, sans un S pour payer, le chemin est là quand même ; sans ordre, une marche de faim n\'est pas marquée', () => {
  // (décision 191 a : depuis, les pas d'un cœur affamé sont gratuits partout ; l'essai laissait celui-ci avoir faim et il ne partait pas. Il n'a plus faim ici)
  let vues = 0;
  mener('lampe', 605, 6, v => { if (vues++ < 200) assert.deepEqual([v.chemins[F.CM_PAS], v.chemins[F.CM_PREMIER] & F.CM_ORDONNE], [6, F.CM_ORDONNE], `tic ${v.tic}`); }, (m, org, H) => { org.P.prelevement[0] = 0; org.P.faimCoeur = -1e9; H.tresor[0] = 0; H.faim = 0; });
  assert.ok(vues >= 200);
  // (décision 191 a : Premier contact dit « coeurFixe » ; la marche de faim se lit dans le même lieu sans ce champ, comme au Dédale et à Carmin)
  const P = creerPartie({ ...lireLieu('contact'), coeurFixe: 0 }, { graine: 1, journal: JOURNAL }), lecteur = F.creerLecteur(); let faim = 0;
  for (let k = 0; k < 1300; k++) { avancerPartie(P, 1, { auDela: true }); const q = prendreTrame(P); if (!q) continue; const v = lecteur.lire(q.buffer), ordonne = mondeDe(P).organismes[1].etat.coeurs[0].deplacement.actif !== 0; if (v.chemins[F.CM_PAS] > 0 && !ordonne) { faim++; assert.equal(v.chemins[F.CM_PREMIER] & F.CM_ORDONNE, 0, `tic ${v.tic}`); } rendreTrame(P, q.buffer); }
  assert.ok(faim > 50, `${faim} trames de marche de faim`);
});

// ---------------------------------------------------------------- l'écran

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(66, 52, 66, 40)];
/** Un cœur en (52, 52) que le joueur envoie en (66, 40) ; `n` : ne garder que les n premiers pas du chemin. */
function vueOrdonnee(o = {}, n = null) {
  const v = F.creerLecteur().lire(trameEveil({ corps: CORPS, tic: 300, bilan: { S: { surplus: 20 } }, coeurs: [{ x: 52, y: 52, tresor: [10, 0, 0], plafond: [60, 0, 0], ...o }] }));
  const l = ligneDuChemin(cellulesDuChemin(v, [52, 52], [66, 40]).slice(0, n === null ? undefined : n + 1)); l[F.CM_PREMIER] |= F.CM_ORDONNE; v.chemins.set(l, 0); return v;
}

test('186 (b) : la flèche existe et le dit : « Ton cœur va où tu l\'envoies : 12 pas », repu ou affamé, le long de son chemin ; au téléphone, le mot court', () => {
  for (const o of [{}, { repu: 1 }, { faim: 5 }, { faim: 5, tresor: [0, 0, 0] }]) {
    const v = vueOrdonnee(o, 12), c = cameraDe(v), f = scene(v, { lentille: 0 }, c).fleche, l = cheminLu(v.chemins, 0, 52, 52);
    assert.ok(f, JSON.stringify(o)); assert.deepEqual([f.trait, f.pas, net(f.texte), !!f.repu], [true, 12, 'Ton cœur va où tu l\'envoies : 12 pas', false], JSON.stringify(o));
    for (let k = 0; k <= 12; k++) { const p = versEcran(c, l[k][0] + 0.5, l[k][1] + 0.5); assert.ok(Math.hypot(f.px[k] - p.x, f.py[k] - p.y) <= 0.75, `pas ${k}`); }
    const d = cameraDe(v, 390, 844), g = scene(v, { lentille: 0 }, d).fleche; assert.equal(net(g.texte), 'Ton cœur y va : 12 pas'); assert.ok(g.x - g.l / 2 >= 0 && g.x + g.l / 2 <= 390);
  }
  assert.equal(net(scene(vueOrdonnee({}, 1), { lentille: 0 }, cameraDe(vueOrdonnee())).fleche.texte), 'Ton cœur va où tu l\'envoies : 1 pas');
  for (const t of ['Ton cœur va où tu l\'envoies : 12 pas', 'Ton cœur y va : 12 pas']) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
});

test('186 (b) : pendant l\'ordre, ni l\'étiquette de la faim, ni sa phrase au carnet et à la fiche ; la fiche dit l\'ordre ; l\'endroit où l\'envoyer ne se marque plus', () => {
  // `surplus` : le corps gagne, ou il perd (survivante B6 de mutations-s2f.mjs : le corps qui gagne n'annonce rien, ordre ou pas)
  for (const [faim, surplus] of [[2, 20], [5, 20], [5, -5]]) {
    const v = vueOrdonnee({ faim, tresor: [0, 0, 0] }), sans = vueOrdonnee({ faim, tresor: [0, 0, 0] }), n = v.chemins[F.CM_PAS]; sans.chemins.fill(0);
    for (const w of [v, sans]) w.bilan[F.BI_SURPLUS] = surplus;
    // la règle date sa faim et ne le fait pas partir d'elle-même : l'ordre le mène (champ 48, tEffet −1)
    for (const w of [v, sans]) w.echeances.set([4, 240, -1, 52, 52, faim], 0);
    if (surplus < 0) assert.equal(marcheDuCoeur(sans, 0), -1, 'sans ordre : il ne reçoit rien'); assert.equal(marcheDuCoeur(v, 0), null);
    const r = creerRessenti(); r.trame(v); assert.deepEqual(r.modele.coeurs.map(c => net(c.texte)), []); assert.ok(!r.annonces().some(a => a.cle === 'faim'));
    const f = feuilleDe(v, { genre: 'coeur', rang: 0 }, { notions: ['deplacerCoeur'] }), t = net([f.pourquoi].flat().join('\n'));
    assert.match(t, new RegExp(`Ton cœur va où tu l'envoies : ${n} pas`)); assert.ok(!/ne reçoit rien|marche vers|va suivre/.test(t), t);
    const g = net([feuilleDe(sans, { genre: 'coeur', rang: 0 }, { notions: ['deplacerCoeur'] }).pourquoi].flat().join('\n')); assert.ok(!/tu l'envoies/.test(g), g);
  }
  // la marque de [Cœur] armé : le même cœur affamé, à plus de huit cellules de son flocon ; l'ordre donné, il attend son sucre sans un pas, et elle ne le conseille plus (décision 209 :
  // la proposition, qui lisait la même condition, se tait. Forme d'avant : ce que dit creerPropositions, ['coeur', null])
  const BRAS = [...goutte(52, 52), ...segment(56, 52, 76, 52), ...segment(56, 53, 76, 53)];
  const loin = ordre => {
    const v = F.creerLecteur().lire(trameEveil({ corps: BRAS, tic: 300, gisements: [{ numero: 4, x: 76, y: 52, reste: 200, resteInitial: 481 }], coeurs: [{ x: 52, y: 52, tresor: [0, 0, 0], plafond: [60, 0, 0], faim: 5 }] }));
    if (ordre) { const l = ligneDuChemin(cellulesDuChemin(v, [52, 52], [66, 52])); l[F.CM_PREMIER] |= F.CM_ORDONNE; v.chemins.set(l, 0); } return v;
  };
  assert.deepEqual([conseilCoeur(loin(false))?.coeur, conseilCoeur(loin(true))], [0, null]);
});

// (vu sur la vraie page, partie du joueur neuf, graine 13 à 4:00 : « Trésor plein : dépense-le (Déplacer le cœur) » pendant trois secondes sous « Trésor 12 / 15 S »,
// le cœur déjà en route vers la cellule où le joueur l'envoyait)
// (refondus, décision 249 c, T2b-19 : la phrase dit le geste, qu'aucun bouton ne nommait ; forme d'avant : « Trésor plein : dépense-le (Déplacer le cœur) »)
test('186 (b) : pendant l\'ordre, « Trésor plein » ne propose plus de déplacer le cœur ; sans ordre, comme avant', () => {
  const plein = (ordre, notions) => {
    const v = vueOrdonnee({ tresor: [60, 0, 0] }); if (!ordre) v.chemins.fill(0); v.budget[F.BP_PLEIN] = 3;
    return net(modeleHud({ vue: v, etat: {}, camera: cameraDe(v), disposition: disposition(1400, 966), notions }).bandeau.economie?.plein ?? null);
  };
  assert.equal(plein(false, ['deplacerCoeur']), 'Trésor plein : déplace ton cœur, 2 S par pas'); assert.equal(plein(true, ['deplacerCoeur']), '');
  assert.equal(plein(true, ['deplacerCoeur', 'exprimer']), plein(false, ['exprimer']), 'les autres gestes restent');
});

// (vu sur la vraie page en recevant T2b-1a, 823 × 707, Premier contact, graine 1 : « Trésor plein : dépense-le (Déplacer le cœur) » à côté de « rapproche ton cœur du flocon, c'est gratuit »)
test('197 (a), la réunion de T2b : un cœur affamé se déplace sans rien payer, « Trésor plein : dépense-le » ne le propose plus ; un cœur qui mange, oui, même à côté d\'un affamé', () => {
  const plein = (faims, notions) => {
    const v = F.creerLecteur().lire(trameEveil({ corps: goutte(52, 52), tic: 300, coeurs: faims.map((faim, k) => ({ x: 52 + 2 * k, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0], faim })) })); v.chemins.fill(0); v.budget[F.BP_PLEIN] = 3;
    return net(modeleHud({ vue: v, etat: {}, camera: cameraDe(v), disposition: disposition(1400, 966), notions }).bandeau.economie?.plein ?? null);
  };
  const DIT = 'Trésor plein : déplace ton cœur, 2 S par pas', N = ['deplacerCoeur'];
  for (const faim of [0, 1, 2]) assert.equal(plein([faim], N), DIT, `${faim} pouls sans sucre : le pas se paie 2 S`);
  for (const faim of [3, 9]) assert.equal(plein([faim], N), '', `${faim} pouls : c'est gratuit`);
  assert.deepEqual([plein([4, 0], N), plein([0, 4], N), plein([4, 4], N)], [DIT, DIT, '']);
  assert.equal(plein([4], [...N, 'exprimer']), plein([4], ['exprimer']), 'les autres gestes restent');
});
