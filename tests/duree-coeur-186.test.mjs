// Tâche S1-2f (décision 186 a du cahier du J3, § 0.68) : l'aperçu d'un déplacement du cœur dit le prix, ce que tu as, et la durée au rythme vrai.
// Relevé avant : « 31 pas · 62 S, 31 s » pour un cœur qui n'avait que 15 S et mettait plus d'une minute, faute de Trésor ; à Premier contact, un
// cœur affamé annoncé « gratuit » payait 5 pas sur 8 dès qu'il arrivait dans une veine nourrie. La jumelle de l'aperçu continue donc jusqu'à
// l'arrivée (borne : trois minutes), dans le temps des images, comme elle le fait pour une Morsure (décision 168 c).
// 1. Les mots. 2 et 3. La durée et le prix annoncés sont ceux de la partie, Trésor à court compris. 4. Celui qui n'arrive pas, celui qui dure.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2f.mjs. La mesure du critère 186-1 : tools/sondes/duree-coeur-186.mjs.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { COMMANDES } from '../src/logique/commandes.js';
import { distanceDansCorps } from '../src/logique/coeur.js';
import { creerPartie, avancerPartie, mondeDe, soumettreJoueur, empreintePartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { FANTOME, lancerFantome, avancerFantome, resultatFantome, annulerFantome, ecrireFantome } from '../src/jeu/fantome.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { feuilleCoeurActe2 } from '../src/interface/textes/acte2.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerCamera, redimensionner } from '../src/interface/camera.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const lire = chemin => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8')), net = t => t.replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };

// ---------------------------------------------------------------- les mots

test('186 (a) : l\'aperçu dit les pas, le prix, ce que tu as et la durée : « 31 pas · 62 S, tu en as 15 · environ 1 min 20 »', () => {
  const dit = (pas, prix, tresor, duree) => net(feuilleCoeurActe2({ tresor, plafond: 15, repu: false, faim: 0, surplus: 0, apercu: { pas, restants: 4, duree, cout: 1000 * prix, refus: false, coeur: 0 } }).pourquoi.at(-1));
  assert.equal(dit(31, 62, 15, 800), 'Déplacement : 31 pas · 62 S, tu en as 15 · environ 1 min 20');
  assert.equal(dit(3, 6, 15, 30), 'Déplacement : 3 pas · 6 S, tu en as 15 · 3 s');
  assert.equal(dit(13, 0, 1, 800), 'Déplacement : 13 pas · gratuit · environ 1 min 20', 'gratuit, ce qu\'il a ne compte pas');
  assert.equal(dit(8, 6, 0.7, 440), 'Déplacement : 8 pas · 6 S, tu en as 1 · 44 s', 'le Trésor s\'arrondit comme sur la fiche');
  // la durée n'est pas encore sue : ni un nombre faux, ni un prix promis
  assert.equal(dit(31, 62, 15, 0), 'Déplacement : 31 pas · 62 S au plus, tu en as 15 · durée en calcul');
  // (refondu à la décision 197 a : l'ordre donné à un cœur affamé est gratuit jusqu'au bout ; forme d'avant : « gratuit tant qu'il a faim », ici et au-delà de trois minutes)
  assert.equal(dit(27, 0, 0, 0), 'Déplacement : 27 pas · gratuit · durée en calcul');
  // au-delà de trois minutes, et celui qui n'arrive pas
  assert.equal(dit(31, 62, 0, FANTOME.marche), 'Déplacement : 31 pas · 62 S au plus, tu en as 0 · plus de 3 min');
  assert.equal(dit(27, 0, 0, FANTOME.marche), 'Déplacement : 27 pas · gratuit · plus de 3 min');
  // (décision 230 b, lot T3-1 : l'ordre reste, il attend) forme d'avant : « 31 pas · il n'arrivera pas : ce bras se retire avant »
  assert.equal(dit(31, 62, 15, -1), 'Déplacement : 31 pas · ce bras se retire avant : il attendra au bout');
  for (const t of [dit(31, 62, 15, 800), dit(27, 0, 0, 0), dit(31, 62, 0, 1800), dit(31, 62, 15, -1)]) conforme(t);
  // (vu à 390 × 844) la durée ne se coupe pas en deux : « environ 1 » en fin de ligne, « min 30 » dessous
  const brut = feuilleCoeurActe2({ tresor: 15, plafond: 15, apercu: { pas: 31, restants: 4, duree: 900, cout: 62000, refus: false, coeur: 0 } }).pourquoi.at(-1);
  assert.ok(brut.endsWith('environ\u00a01\u00a0min\u00a030'), brut);
});

// (vu sur la vraie page, 390 × 844 : la bande de l'aperçu prend la moitié de la fiche, et « 29 pas · 42 S, tu en as 15 · environ 1 min 30 », sous « Pourquoi »,
// passait sous les boutons d'ordre : le joueur confirmait sans l'avoir lu)
test('186 (a) : au portrait, la bande de l\'aperçu dit elle-même les pas, le prix et la durée, au-dessus de ce que le pouls perd ; ailleurs, la fiche seule le dit', () => {
  const modele = ([L, H], duree, c = { type: 'deplacerCoeur', coeur: 0, x: 60, y: 52 }) => {
    const corps = [...goutte(52, 52), ...segment(55, 52, 66, 52)], j3 = { apercuActe: [COMMANDES.deplacerCoeur, 52 * 104 + 60, 29, 4, 1, duree, 42000, 0] };
    const v = creerLecteur().lire(trameEveil({ corps, tic: 300, coeurs: [{ x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0] }], epingles: [{ numero: 3, x: 66, y: 52, t0: 100, type: 1 }], j3, j2: { pause: [1, duree === 0 ? 1 : 2, 1000, COMMANDES.deplacerCoeur] } }));
    const k = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(k, L, H);
    const m = modeleHud({ vue: v, etat: { feuille: { genre: 'coeur', rang: 0, cible: 'choisie' }, fantome: c }, camera: k, disposition: disposition(L, H, { j2: true, u1: true, portraitU1: true }), notions: ['appel', 'poussee', 'deplacerCoeur'] });
    return [net(m.fantome.texte), net(m.feuille.pourquoi.at(-1))];
  };
  const ligne = '29 pas · 42 S, tu en as 15 · environ 1 min 30';
  for (const taille of [[1400, 966], [823, 707], [390, 844]]) {
    const [bande, fiche] = modele(taille, 900), ou = taille.join(' × '); assert.equal(fiche, `Déplacement du cœur 1 : ${ligne}`, ou);
    if (taille[0] > taille[1]) { assert.ok(!/ pas · /.test(bande), `${ou} : ${bande}`); continue; }
    assert.equal(bande.split('\n')[0], ligne, ou); assert.ok(bande.split('\n').length > 1, `${ou} : ce que le pouls perd reste dit`); conforme(bande);
    assert.equal(modele(taille, 0)[0].split('\n')[0], '29 pas · 42 S au plus, tu en as 15 · durée en calcul', 'dès le calcul');
    assert.ok(!/ pas · /.test(modele(taille, 900, { type: 'pousser', epingle: 3 })[0]), 'l\'aperçu d\'un autre ordre');
  }
});

// ---------------------------------------------------------------- la partie et l'aperçu

const lecteur = creerLecteur();
const acte = (P, G) => { for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer); ecrireFantome(P, G); const q = prendreTrame(P), a = Array.from(lecteur.lire(q.buffer).apercuActe); rendreTrame(P, q.buffer); return a; };
const couloir = tresor => () => { const P = creerPartie(lieuCouloir(), { graine: 1 }); avancerPartie(P, 300); mondeDe(P).organismes[1].etat.coeurs[0].tresor[0] = tresor; return P; };
// (le journal s'arrête au tic lu : plus aucun ordre du joueur ensuite, ce que l'aperçu suppose)
const contact = tic => () => { const J = lire('./donnees/s1-2f-coeur-duree-g1.json').journal, P = creerPartie(lire('../src/logique/lieux/contact.json'), { graine: 1, journal: J.filter(o => o.tic < tic) }); avancerPartie(P, tic, { auDela: true }); return P; };
/** La dernière cellule du corps (par indice) à `d` pas du cœur, et l'ordre qui l'y mène. */
function ordre(P, d) {
  const m = mondeDe(P), org = m.organismes[1], c = org.etat.coeurs[0].cellule; let t = -1;
  for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && distanceDansCorps(m, org, c, i) === d) t = i;
  assert.ok(t >= 0, `une cellule à ${d} pas`); return { type: 'deplacerCoeur', coeur: 0, x: t % m.L, y: Math.floor(t / m.L) };
}
/** Ce que l'aperçu annonce, une fois su : [tics, S], après avoir fini à un pouls comme les autres ; la partie n'a pas bougé. */
function annonce(P, c) {
  const avant = empreintePartie(P), G = lancerFantome(P, c, { mode: 'complet' }); assert.equal(G.refus, 0);
  while (!avancerFantome(G, 0).fini); assert.equal(G.joues, FANTOME.tics, 'fini à un pouls'); const R = JSON.stringify(resultatFantome(G)); let n = 0;
  while (acte(P, G)[F.AA_Y] === 0 && n++ < 3 * FANTOME.marche) assert.equal(avancerFantome(G, 0).fini, true, 'l\'aperçu reste fini');
  const a = acte(P, G); assert.equal(JSON.stringify(resultatFantome(G)), R, 'ce qui meurt au pouls reste ce qui meurt au pouls');
  const k = G.jumelle.monde.tic; avancerFantome(G, 0); assert.equal(G.jumelle.monde.tic, k, 'une fois la durée sue, la jumelle s\'arrête');
  annulerFantome(G); assert.equal(empreintePartie(P), avant, 'la partie n\'a pas bougé'); return a;
}
/** Le même ordre joué dans la partie : [tics vécus, S brûlé par ses pas, arrivé]. */
function vecu(P, c) {
  const m = mondeDe(P), org = m.organismes[1], H = org.etat.coeurs[0], t = c.y * m.L + c.x, e = m.etapes.find(x => x.nom === 'coeurs'), f = e.fonction; let S = 0, n = 0;
  e.fonction = w => { const p = org.etat.cumul.pertes[0], q = H.cellule; f(w); if (H.cellule !== q) S += Math.min(2, org.etat.cumul.pertes[0] - p); };
  soumettreJoueur(P, c); do { avancerPartie(P, 1); n++; } while (H.cellule !== t && H.deplacement.actif !== 0 && n < 3000);
  return [n, S, H.cellule === t];
}

test('186 (a) : la durée et le prix annoncés sont ceux que la partie donne, le Trésor plein ou à court', () => {
  const vus = [];
  for (const [nom, faire, d] of [['couloir, Trésor plein', couloir(34), 6], ['couloir, à court', couloir(3), 6]]) {
    const c = ordre(faire(), d), a = annonce(faire(), c), [n, S, la] = vecu(faire(), c);
    assert.equal(la, true, nom); assert.deepEqual([a[F.AA_CODE], a[F.AA_K1], a[F.AA_Y], a[F.AA_COUT]], [COMMANDES.deplacerCoeur, d, n, Math.round(1000 * S)], nom); vus.push(n);
  }
  assert.ok(vus[1] > vus[0], `à court, il attend son sucre : ${vus}`);
});

// (refondu à la décision 197 a : l'ordre donné à un cœur affamé est gratuit jusqu'au bout. Forme d'avant : « un cœur affamé puis nourri paie une partie de ses pas », aux tics 1 200 et 900,
// 0 S < prix < 2 S le pas ; c'est maintenant le cas de l'ordre donné sans faim, que la faim rattrape : tics 2 100 et 1 950)
// (refondu, décision 199 b : les Appels vont droit, la partie du journal change ; ce que chaque essai demande est inchangé. Formes d'avant : affamé, [1200, 8] et [900, 12] ; sans faim,
// [2100, 12] et [1950, 12] ; le bras qui se retire, [1470, 12])
test('197 (a), 186 (a) : à Premier contact, l\'ordre donné à un cœur affamé puis nourri en route est annoncé gratuit et l\'est jusqu\'à l\'arrivée ; à court, la durée est à 20 % près', () => {
  for (const [tic, d] of [[1950, 8], [1800, 12]]) {
    const c = ordre(contact(tic)(), d), a = annonce(contact(tic)(), c), [n, S, la] = vecu(contact(tic)(), c);
    assert.deepEqual([la, S, a[F.AA_COUT]], [true, 0, 0], `tic ${tic}`); assert.ok(Math.abs(a[F.AA_Y] - n) <= 0.2 * n, `tic ${tic} : ${a[F.AA_Y]} tics annoncés, ${n} vécus`);
    assert.ok(n < 60 * d, `nourri en route, il ne marche plus au pas de la faim : ${n} tics pour ${d} pas`);
  }
});

test('186 (a) : à Premier contact, un cœur sans faim que la faim rattrape en route paie une partie de ses pas ; la durée est à 20 % près', () => {
  for (const [tic, d] of [[2280, 12], [2340, 12]]) {
    const c = ordre(contact(tic)(), d), a = annonce(contact(tic)(), c), [n, S, la] = vecu(contact(tic)(), c);
    assert.equal(la, true); assert.ok(Math.abs(a[F.AA_Y] - n) <= 0.2 * n, `tic ${tic} : ${a[F.AA_Y]} tics annoncés, ${n} vécus`);
    assert.ok(S > 0 && S < 2 * d, `une partie des pas : ${S} S pour ${d} pas`); assert.ok(Math.abs(a[F.AA_COUT] / 1000 - S) <= 4, `tic ${tic} : ${a[F.AA_COUT]} contre ${S} S`);
    assert.ok(n > 1.5 * 10 * d, `bien plus qu'un pas par seconde : ${n} tics`);
  }
});

test('186 (a) : un déplacement que son bras quitte avant l\'arrivée se dit ; un cœur qui n\'a rien pour payer dure « plus de 3 min », et l\'aperçu s\'arrête là', () => {
  // (décision 191 a : le cœur ne marche plus de lui-même ; le bras qui se retire est celui du tic 1 470, l'essai le prenait au tic 900)
  const c = ordre(contact(1050)(), 8), a = annonce(contact(1050)(), c), [, , la] = vecu(contact(1050)(), c);
  assert.deepEqual([la, a[F.AA_Y]], [false, -1]);
  // le même couloir, sans revenu pour ce cœur : son plafond à zéro S par pouls
  const sec = () => { const P = couloir(1)(); mondeDe(P).organismes[1].P.prelevement[0] = 0; mondeDe(P).organismes[1].P.faimCoeur = -1e9; return P; };
  const s = ordre(sec(), 6), l = annonce(sec(), s); assert.deepEqual([l[F.AA_Y], l[F.AA_COUT]], [FANTOME.marche, 12000]); assert.equal(FANTOME.marche, 1800, 'trois minutes');
});
