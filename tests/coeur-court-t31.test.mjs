// J3, lot T3-1 (décision 230 c) : un cœur affamé qui a de quoi payer court. Clé de lieu `coeurCourt` (0 ou 1), au Dédale seul : tant que le Trésor du cœur ordonné du joueur a de quoi payer un pas
// (2 S), il fait un pas par seconde et le paie, faim ou non ; en dessous, gratuit et au rythme de la marche de faim, sans jamais attendre. Affamé et pressé par une rivale, il court encore gratuitement
// (décision 165 e). Ailleurs, les règles d'avant au bit près.
// Mutations qui doivent faire échouer ces essais : la clé lue comme toujours posée, ou jamais ; le seuil à 0 ou à 4 S ; l'ordre gratuit jusqu'au bout gardé sous la clé ; le pas gratuit au rythme court ; la
// règle étendue aux rivales ; le cœur repu sans Trésor qui attend ; l'affamé pressé qui paie. (tools/sondes/mutations-t31.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import * as COEUR from '../src/logique/coeur.js';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { avancerFantome, ecrireFantome, lancerFantome } from '../src/jeu/fantome.js';
import { creerLecteur, COMMANDES, AA_COUT, AA_K1, AA_Y, TJ_APERCU, TJ_AU_DELA, TJ_COURUS, TJ_LARGEUR } from '../src/interface/lecteur-trame.js';
import { scene } from '../src/interface/lentilles.js';
import { aideOrdre } from '../src/interface/textes/ordres.js';
import { texteLigne } from '../src/interface/textes/acte1.js';
import { LIGNES_ACTE_II, feuilleCoeurActe2 } from '../src/interface/textes/acte2.js';
import { readFileSync } from 'node:fs';
import { feuilleDe, texteFantome } from '../src/interface/hud.js';
import { FANTOME } from '../src/jeu/fantome.js';
import { banc, COEUR as COEUR_ECRAN } from './aides/ordres-s2c1.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { decrireManques, relever } from './aides/lexique.mjs';
import { lireLieu } from './aides/s1.mjs';

/** Un couloir droit de vingt cellules, tout au corps, le cœur au bout gauche, envoyé au bout droit. `faim` : toujours (5 pouls) ou jamais. */
function couloir({ tresor, faim = true, court = 1, id = 1 } = {}) {
  const W = 24, monde = creerMonde({ largeur: W, hauteur: 3, graine: 1, nutriments: 2, notions: ['appel', 'deplacerCoeur'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 2;
  if (id === 2) { const j = creerCorps(monde, { nom: 'joueur', joueur: true }); naitre(monde, j, monde.L + 22, 1); COEUR.placerCoeur(monde, j, monde.L + 22); }
  const org = creerCorps(monde, { nom: 'essai', joueur: id === 1, surcharges: { gExploratrice: 0 } });
  for (let x = 1; x <= 21; x++) naitre(monde, org, monde.L + x, 1);
  COEUR.placerCoeur(monde, org, monde.L + 1); org.revele?.fill(1);
  const H = org.etat.coeurs[0]; H.tresor[0] = tresor; H.faim = faim ? 5 : 0; org.P.faimCoeur = faim ? 1e9 : -1e9;
  if (court !== null) monde.etatJ2.lieu.coeurCourt = court;
  H.deplacement.actif = COEUR.coeurCourt(monde, org) ? 1 : COEUR.coeurAffame(monde, org, H) ? COEUR.ORDRE_GRATUIT : 1; H.deplacement.x = 21; H.deplacement.y = 1;
  return { monde, org, H };
}
/** Joue l'étape des cœurs pendant `n` tics, dès le tic `t0` : [tic, Trésor après] à chaque pas. */
function marche({ monde, org, H }, n, t0 = 0) {
  const pas = [];
  for (let t = t0; t < t0 + n; t++) { monde.tic = t; if (t % 10 !== 9) continue; const c = H.cellule; COEUR.composerCorps(monde); COEUR.avancerDeplacements(monde); if (H.cellule !== c) pas.push([t, +H.tresor[0].toFixed(6)]); }
  void org; return pas;
}

test('230 (c) : affamé avec 7 S : trois pas payés, un par seconde, puis gratuits, un par pouls ; il n\'attend jamais', () => {
  assert.deepEqual(marche(couloir({ tresor: 7 }), 240), [[9, 5], [19, 3], [29, 1], [59, 1], [119, 1], [179, 1], [239, 1]]);
  assert.deepEqual(marche(couloir({ tresor: 1.99 }), 120), [[59, 1.99], [119, 1.99]]);
  assert.deepEqual(marche(couloir({ tresor: 2 }), 60), [[9, 0], [59, 0]], '2 S paient un pas');
});

test('230 (c) : son Trésor refait, le même ordre repart à un pas par seconde', () => {
  const f = couloir({ tresor: 2 }); marche(f, 60); f.H.tresor[0] = 4;
  assert.deepEqual(marche(f, 60, 60), [[69, 2], [79, 0], [119, 0]]);
});

test('230 (c) : repu, il paie comme avant ; sans Trésor, il va gratuit et lent au lieu d\'attendre', () => {
  assert.deepEqual(marche(couloir({ tresor: 5, faim: false }), 120), [[9, 3], [19, 1], [59, 1], [119, 1]]);
  assert.deepEqual(marche(couloir({ tresor: 5, faim: false, court: null }), 120), [[9, 3], [19, 1]], 'sans la clé, il attend');
});

test('230 (c) : sans la clé, ou à 0, l\'affamé va gratuit et lent, quel que soit son Trésor', () => {
  for (const court of [null, 0]) assert.deepEqual(marche(couloir({ tresor: 40, court }), 120), [[59, 40], [119, 40]], String(court));
});

test('230 (c), 165 e : affamé et pressé par une rivale, il court encore sans payer', () => {
  for (const tresor of [40, 0]) {
    const f = couloir({ tresor }); f.monde.etatJ2.mercis.push({ org: 1, coeur: 0, attaquant: 2, redescend: 0, fin: -1 });
    assert.deepEqual(marche(f, 40), [[9, tresor], [19, tresor], [29, tresor], [39, tresor]]);
  }
});

test('230 (c) : la règle est au joueur seul', () => {
  const f = couloir({ tresor: 3, id: 2 });
  assert.equal(COEUR.coeurCourt(f.monde, f.org), false); assert.deepEqual(marche(f, 120), [[9, 1]], 'une rivale sans Trésor attend');
});

test('230 (c) : coeurCourt est une donnée de lieu, 0 ou 1, au Dédale et à Carmin ; sansS1 l\'ôte ; toute autre valeur est refusée en la nommant', () => {
  for (const nom of ['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin']) assert.equal(lireLieu(nom).coeurCourt, nom === 'dedale' || nom === 'carmin' ? 1 : undefined, nom);   // (Carmin : décision 256, lot T3-6 ; avant, le Dédale seul)
  assert.equal(chargerLieu(lireLieu('dedale'), { graine: 1 }).etatJ2.lieu.coeurCourt, 1);
  const { coeurCourt: _, ...avant } = lireLieu('dedale');
  assert.equal('coeurCourt' in chargerLieu(avant, { graine: 1 }).etatJ2.lieu, false); assert.equal('coeurCourt' in sansS1(lireLieu('dedale')), false);
  for (const v of [2, -1, 0.5, true, '1', null]) assert.throws(() => verifierLieu({ ...avant, coeurCourt: v }), /coeurCourt/, String(v));
});

test('230 (c) : l\'aperçu du Dédale dit ce que la marche fera : les pas payés, leur prix, et la durée, à dix pour cent près', () => {
  const P = creerPartie(lireLieu('dedale'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], H = org.etat.coeurs[0]; avancerPartie(P, 5);
  const L = M.L, hy = Math.floor(H.cellule / L), hx = H.cellule % L; let x = hx; while (M.proprio[hy * L + x + 1] === 1) x++;
  org.P.faimCoeur = 1e9; H.faim = 5; H.tresor[0] = 4; org.P.prelevement[0] = 0;
  const lecteur = creerLecteur(), F = lancerFantome(P, { type: 'deplacerCoeur', coeur: 0, x, y: hy }, { mode: 'complet' }); do avancerFantome(F, 1e9); while (!F.fini || F.suite);
  for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer);
  ecrireFantome(P, F); const v = lecteur.lire(prendreTrame(P).buffer), A = v.apercuActe, n = x - hx;
  assert.ok(n >= 3, 'assez de pas'); assert.equal(A[AA_K1], n); assert.equal(v.trajets[TJ_APERCU * TJ_LARGEUR + TJ_COURUS], 2, 'deux pas payés'); assert.equal(A[AA_COUT], 4000);
  assert.ok(Math.abs(A[AA_Y] - (59 + 60 * (n - 3))) <= 10, `${A[AA_Y]} tics pour ${n} pas`);
});

test('230 (a et d) : envoyé plus loin que son corps, l\'aperçu dit le temps de ses pas dans son corps, pas qu\'il s\'arrête', () => {
  const P = creerPartie(lireLieu('dedale'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], H = org.etat.coeurs[0]; avancerPartie(P, 5);
  const L = M.L, hy = Math.floor(H.cellule / L), hx = H.cellule % L; let x = hx; while (M.proprio[hy * L + x + 1] === 1) x++;
  org.P.faimCoeur = -1e9; H.faim = 0; H.tresor[0] = 60; for (let k = 1; k <= 4; k++) assert.deepEqual([M.mur[hy * L + x + k], M.proprio[hy * L + x + k]], [0, 0], 'du sol libre devant lui');
  const lecteur = creerLecteur(), F = lancerFantome(P, { type: 'deplacerCoeur', coeur: 0, x: x + 4, y: hy }, { mode: 'complet' }); do avancerFantome(F, 1e9); while (!F.fini || F.suite);
  for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer);
  ecrireFantome(P, F); const v = lecteur.lire(prendreTrame(P).buffer), A = v.apercuActe, n = A[AA_K1];
  assert.ok(n >= 3, 'assez de pas'); assert.ok(v.trajets[TJ_APERCU * TJ_LARGEUR + TJ_AU_DELA] > 0, 'il va plus loin que son corps');
  assert.ok(Math.abs(A[AA_Y] - 10 * n) <= 10, `${A[AA_Y]} tics pour ${n} pas, un par seconde`);
});

test('230 (c) : là où il court, l\'écran ne dit plus « gratuit » d\'un pas qui se paie : l\'aide de [Cœur], l\'endroit conseillé, le carnet du Dédale', () => {
  const net = t => t.replaceAll('\u00a0', ' ').replaceAll('\u2019', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
  const aide = coeurCourt => net(aideOrdre({ arme: 'coeur', lame: false, jalons: [], coeurCourt }).texte), courte = aide(true);
  assert.equal(courte, 'Cœur : touche où l\'envoyer, même plus loin que ton corps · 2 S par pas, gratuit et lent sans Trésor'); conforme(courte);
  assert.match(aide(false), /2 S par pas, gratuit s'il a faim$/, 'ailleurs, la règle d\'avant');
  // un cœur affamé au bout d'un bras qui tient un flocon : l'endroit conseillé, sans prix
  const monde = { corps: [...goutte(52, 52), ...segment(56, 52, 76, 52), ...segment(56, 53, 76, 53)], etrangers: [], epingles: [], structures: [], gisements: [{ numero: 4, x: 76, y: 52, reste: 200, resteInitial: 481 }], coeurs: [{ ...COEUR_ECRAN, faim: 4 }] };
  const bulle = coeurCourt => { const b = banc({ monde, coeurCourt }); assert.ok(b.ordre('coeur')); assert.equal(b.etat().coeurCourt, coeurCourt); return net(scene(b.vue, b.etat(), b.camera, { mesurer: t => 7 * t.length, sortie: {} }).ordres.bulle.texte); };
  assert.deepEqual([bulle(true), bulle(false)], ['Ton cœur ici', 'Ton cœur ici · gratuit']);
  const dit = net(texteLigne(LIGNES_ACTE_II.find(l => l.id === 'dedale.faim'), { faim: 1 }));
  assert.equal(dit, 'Ton cœur a faim. Il ne bouge que si tu le mènes : [Déplacer le cœur], même plus loin que ton corps.'); conforme(dit);
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /coeurCourt: lieu\.coeurCourt === 1,/, 'la page donne la règle du lieu');
});

test('230 (c) : au-delà de trois minutes, ce qu\'il paiera n\'est pas su : l\'aperçu dit la règle, pas un prix qu\'il ne paiera pas', () => {
  const net = t => t.replaceAll('\u00a0', ' '), dit = o => net(feuilleCoeurActe2({ tresor: 12, plafond: 60, repu: false, faim: 4, surplus: 0, apercu: { restants: 0, refus: false, coeur: 0, auDela: 0, payes: 6, pas: 60, cout: 120000, court: true, ...o } }).pourquoi.at(-1)).replace('Déplacement : ', '');
  assert.equal(dit({ duree: FANTOME.marche }), '60 pas · 2 S par pas tant que ton Trésor en a, puis gratuit et lent · plus de 3 min');
  assert.equal(dit({ duree: FANTOME.marche, auDela: 30 }), '60 pas · 2 S par pas tant que ton Trésor en a, puis gratuit et lent · plus de 3 min, puis il attend que ton corps avance : encore 30 pas');
  assert.equal(dit({ duree: FANTOME.marche, court: false }), '60 pas · 120 S au plus, tu en as 12 · plus de 3 min', 'ailleurs, il ne va pas plus loin que son Trésor ne paie');
  assert.equal(dit({ duree: 1500, cout: 80000, payes: 40 }), '60 pas · 80 S pour 40, les 20 autres gratuits et lents · environ 2 min 30');
  assert.deepEqual(relever(dit({ duree: FANTOME.marche })), []);
  const b = banc({ monde: { coeurs: [{ ...COEUR_ECRAN, faim: 4, tresor: [12, 0, 0] }], j3: { apercuActe: [10, 52 * 104 + 60, 60, 0, 1, FANTOME.marche, 120000, 0] } } }), f = { genre: 'coeur', rang: 0, cible: 'choisie' };
  b.vue.apercuActe[0] = COMMANDES.deplacerCoeur;
  assert.match(net(feuilleDe(b.vue, f, { notions: ['deplacerCoeur'], coeurCourt: true }).trajet), /tant que ton Trésor en a/, 'la fiche sait la règle du lieu');
  assert.match(readFileSync(new URL('../src/interface/hud.js', import.meta.url), 'utf8'), /coeurCourt = e\.coeurCourt === true/);
});

test('jugement 3 (230 c) : tant que la jumelle calcule, le prix n\'est pas su : là où il court, l\'aperçu dit la règle, pas « gratuit » ; et son gain ne change pas, non son sucre', () => {
  // (un joueur neuf, 11:26 au Dédale) l'aperçu disait « 14 pas · gratuit · durée en calcul », et « effet : ton sucre ne change pas » ; il a payé 78 pas, 2 S chacun.
  const net = t => t.replaceAll('\u00a0', ' '), REGLE = '2 S par pas tant que ton Trésor en a, puis gratuit et lent';
  const dit = o => net(feuilleCoeurActe2({ tresor: 0, plafond: 60, repu: false, faim: 4, surplus: 0, apercu: { restants: -1, refus: false, coeur: 0, auDela: 145, payes: 0, pas: 14, cout: 0, duree: 0, court: true, ...o } }).pourquoi.at(-1)).replace('Déplacement : ', '');
  assert.equal(dit({}), `14 pas · ${REGLE} · durée en calcul, puis il attend que ton corps avance : encore 145 pas`);
  assert.equal(dit({ cout: 28000, auDela: 0 }), `14 pas · ${REGLE} · durée en calcul`, 'ni un prix qu\'il ne paiera peut-être pas');
  // su : il ne paie rien, et c'est vrai ; ailleurs, l'ordre d'un cœur affamé est gratuit jusqu'au bout (197 a)
  assert.equal(dit({ duree: 840, auDela: 0 }), '14 pas · gratuit · environ 1 min 20');
  assert.equal(dit({ court: false, auDela: 0 }), '14 pas · gratuit · durée en calcul');
  assert.deepEqual(relever(dit({})), []);
  // les termes du pouls qui s'arrondissent à zéro ne se disent pas : la phrase est celle du cœur, son trajet se paie au Trésor
  const c = { type: 'deplacerCoeur', coeur: 0, x: 60, y: 52 }, b = banc({ monde: { coeurs: [{ ...COEUR_ECRAN, faim: 4 }], j2: { pause: [1, 2, 1000, COMMANDES.deplacerCoeur] } } });
  for (const [f, attendu] of [[[0, 0, 0, 0], 'effet : ton gain ne change pas'], [[0.3, 0, 0, 0], 'effet : ton gain ne change pas'], [[0, -0.4, 0.2, 0], 'effet : ton gain ne change pas'], [[2, 0, 0, 0], 'effet : Revenu + 2']]) {
    b.vue.additionFantome.fill(0); b.vue.additionFantome.set(f); assert.ok(net(texteFantome(b.vue, c)).split('\n')[0].endsWith(attendu), `${f} : ${net(texteFantome(b.vue, c))}`);
  }
  b.vue.additionFantome.set([0.3, 0, 0, 0]); assert.match(net(texteFantome(b.vue, { type: 'couper', x0: 1, y0: 1, x1: 2, y1: 2 })), /ton sucre ne change pas/, 'un autre acte garde la sienne');
});
