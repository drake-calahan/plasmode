// Les aperçus de carte et le fantôme de carte (cahier du jalon 2, § 3.10.14 ; J2-28 (f), J2-62b, le calcul ; lot E,
// tâche 4), sur l'état de pause d'un lieu à pioche fabriqué (le lieu de tests/pioche.test.mjs), où l'on pose les cartes
// et l'état à la main :
// - Plasticité : par arête, le signe de ΔD = D*(Q ; μ', Qh') − D (1 hausse, 2 baisse, 3 stable |ΔD| < 1), aux bits 3 à
//   10 du champ 22 (arêtes E, S, SE, SO), et les parts d'arêtes en hausse et en baisse (pioche.apercus) ;
// - Rythme : l'addition du pouls suivant recalculée avec la nouvelle période et le nouveau coût de pompe ;
// - Largeur : les cellules de bord changées (pointes servies au nouveau seuil du front, exploratrices au nouveau bloc) ;
// - Métabolisme : l'écart d'entretien par pouls et l'écart d'extraction ;
// - le fantôme de carte : 10 pouls où tout le corps exprime l'allèle, sans onde, dans la jumelle de 0a, avancé par appels
//   qui prennent chacun un budget en millisecondes (horloge injectée) ; aucun appel ne dépasse son budget ; progression
//   publiée ; annulé sans trace.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  creerPartie, avancerPartie, mondeDe, evenements, etatPartie, choisirCarte, empreintePartie, creerJumelle, prendreTrame, rendreTrame, republierTrame,
} from '../src/jeu/partie.js';
import { disposition } from '../src/logique/trame-format.js';
import { blocDe } from '../src/logique/pointes.js';
import { periodeArythmie } from '../src/logique/evolution/alleles.js';
import {
  apercuCarte, calculerApercusCartes, lancerFantomeCarte, avancerFantomeCarte, annulerFantomeCarte, resultatFantomeCarte, POULS_FANTOME,
  progressionCarte,
} from '../src/logique/evolution/apercus-cartes.js';
import { AC_PROGRESSION } from '../src/logique/trame-format.js';

const lieu = () => ({
  nom: 'essai', refLieu: 2000, acte: 1, largeur: 40, hauteur: 40,
  murs: { boiteRonde: { cx: 20, cy: 20, rayon: 18 } }, depart: { x: 20, y: 20 }, goutte: 40,
  gisements: [
    { numero: 0, x: 20, y: 20, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
    { numero: 1, x: 25, y: 20, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 },
  ],
  notions: ['appel'], fin: 4800, objectif: { type: 'flocons', n: 1, exclus: [0] },
  observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [],
});

// la partie du lieu fabriqué, jouée jusqu'à la victoire : la pioche est ouverte, la logique en pause
function enPause(graine = 1) {
  const P = creerPartie(lieu(), { graine });
  mondeDe(P).etatJ2.lieu.pioche = true;
  for (let t = 0; t < 3000 && etatPartie(P).etat === 'enCours'; t++) { avancerPartie(P, 1); evenements(P); }
  assert.equal(etatPartie(P).pioche, true, 'la pioche est ouverte');
  return P;
}
// pose les cartes (locus, allèle) de la pioche
function poser(m, cartes) {
  const C = m.etatJ2.pioche.cartes;
  for (let r = 0; r < C.length; r++) { const c = cartes[r]; C[r].locus = c ? c[0] : -1; C[r].allele = c ? c[1] : -1; C[r].greffe = 0; }
}
// les arêtes (e = 4i + k, k : E, S, SE, SO) de l'organisme 1, admises comme dans veines.js
function aretes(m) {
  const org = m.organismes[1], id = org.id, { proprio, voisin, mur, pasX, pasY } = m, r = [];
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], ca = i + pasX[2 * k], cb = i + pasY[2 * k], pa = proprio[ca], pb = proprio[cb];
      if ((proprio[j] !== id) || ((mur[ca] | mur[cb]) !== 0) || (pa !== 0 && pa !== id) || (pb !== 0 && pb !== id)) continue;
      r.push(4 * i + k);
    }
  }
  return r;
}
const code = d => (Math.abs(d) < 1 ? 3 : d > 0 ? 1 : 2);
const dEtoile = (P, q, mu, Qh) => { const p = Math.pow(q / Qh, mu); return P.Dmin + P.Dmax * p / (1 + p); };

test('aperçu de Plasticité : signe de ΔD = D*(Q ; μ\', Qh\') − D par arête, aux bits 3 à 10 ; parts en hausse et en baisse', () => {
  const P = enPause(), m = mondeDe(P), org = m.organismes[1];
  poser(m, [[0, 3], [0, 1], [0, 2], [1, 1]]);   // Tranchante, Maillée, Fidèle, Tachycarde
  const A = aretes(m);
  assert.ok(A.length >= 20, `${A.length} arêtes`);
  // trois arêtes fabriquées pour la Tranchante (μ 2, Qh 3,95) : u = 1, D* = Dmin + Dmax/2
  const [e1, e2, e3] = [A[0], A[5], A[10]], cible = org.P.Dmin + org.P.Dmax / 2;
  for (const e of [e1, e2, e3]) m.Q[e] = 3.95;
  m.D[e1] = cible - 800; m.D[e2] = cible + 900; m.D[e3] = cible + 0.4;
  const N = m.N, bits = new Uint16Array(N).fill(0xffff);
  apercuCarte(m, 0, bits);
  const lu = e => (bits[e >> 2] >> (3 + 2 * (e & 3))) & 3;
  assert.equal(lu(e1), 1, 'hausse'); assert.equal(lu(e2), 2, 'baisse'); assert.equal(lu(e3), 3, 'stable');
  // chaque arête : le code de ΔD calculé ici (pow), à l'arête près ; aucune autre cellule ni aucun autre bit
  const admis = new Set(A);
  let faux = 0;
  for (const e of A) if (lu(e) !== code(dEtoile(org.P, m.Q[e], 2, 3.95) - m.D[e])) faux++;
  assert.ok(faux <= 1, `${faux} arêtes au code faux`);
  for (let i = 0; i < N; i++) {
    assert.equal(bits[i] & ~0x7f8, 0, `bits hors 3 à 10 en ${i}`);
    for (let k = 0; k < 4; k++) if (!admis.has(4 * i + k)) assert.equal((bits[i] >> (3 + 2 * k)) & 3, 0, `arête ${4 * i + k} hors du corps`);
  }
  // une carte d'un autre locus, ou sans carte : rien
  const b2 = new Uint16Array(N).fill(7); apercuCarte(m, 3, b2); assert.ok(b2.every(v => v === 0), 'Tachycarde : aucun bit');
  const b3 = new Uint16Array(N); apercuCarte(m, 4, b3); assert.ok(b3.every(v => v === 0), 'sans carte : aucun bit');
  // les parts, pour chaque carte de Plasticité
  calculerApercusCartes(m);
  const ap = m.etatJ2.pioche.apercus;
  [[0, 2, 3.95], [1, 0.75, 38.9], [2, 1, 15.57]].forEach(([c, mu, Qh]) => {
    let h = 0, b = 0;
    for (const e of A) { const d = dEtoile(org.P, m.Q[e], mu, Qh) - m.D[e]; if (code(d) === 1) h++; else if (code(d) === 2) b++; }
    assert.ok(Math.abs(ap[2 * c] - h / A.length) <= 1 / A.length + 1e-12, `carte ${c} : part en hausse ${ap[2 * c]} contre ${h / A.length}`);
    assert.ok(Math.abs(ap[2 * c + 1] - b / A.length) <= 1 / A.length + 1e-12, `carte ${c} : part en baisse ${ap[2 * c + 1]} contre ${b / A.length}`);
  });
});

test('aperçu de Rythme : l\'addition du pouls suivant recalculée (période, coût de pompe ; Arythmie : veines + 15 %)', () => {
  const P = enPause(), m = mondeDe(P), org = m.organismes[1], B = org.etat.bilan;
  poser(m, [[1, 1], [1, 2], [1, 3]]);
  // les lignes du dernier pouls (sucre) et ses échanges, fabriqués
  const L = [10, 2, 3, 1, 0.5, 0.2, 0.1, 0.3]; for (let l = 0; l < 8; l++) B.lignes[l] = L[l]; B.echanges[0] = -0.4;
  let vol = 0; for (let a = 0; a < org.n; a++) vol += m.vol[org.liste[a]];
  const T = org.P.periodePouls, veines = org.P.entretienVeine[0] * vol * T * m.dt;
  const H = org.etat.coeurs[0];
  const attendu = (T2, c, arythmie) => {
    const r = T2 / T, ent = (L[2] + (arythmie ? 0.15 * veines : 0)) * r + L[3] * c;
    const surplus = (L[0] + L[1]) * r - ent - (L[4] + L[5] + L[6] + L[7]) * r + B.echanges[0] * r;
    return [surplus, -ent];
  };
  calculerApercusCartes(m);
  const ap = m.etatJ2.pioche.apercus;
  const cas = [attendu(30, 2, false), attendu(120, 0.5, false), attendu(periodeArythmie(1, 0, H.rang, m.graine), 1, true)];
  cas.forEach(([s, e], c) => {
    assert.ok(Math.abs(ap[2 * c] - s) < 1e-4, `carte ${c} : surplus ${ap[2 * c]} contre ${s}`);
    assert.ok(Math.abs(ap[2 * c + 1] - e) < 1e-4, `carte ${c} : entretien ${ap[2 * c + 1]} contre ${e}`);
  });
});

test('aperçu de Largeur : les cellules de bord changées (seuil du front, bloc des exploratrices)', () => {
  const P = enPause(), m = mondeDe(P), org = m.organismes[1], E = org.etat, Pp = org.P;
  poser(m, [[2, 1], [2, 2], [2, 3]]);   // Filamenteuse, Nappe, Éclaireuse
  // aucune pointe, sauf celles qu'on fabrique
  for (let a = 0; a < org.n; a++) m.front[org.liste[a]] = 0;
  E.smax = 5; E.phiMoy = 0.5;
  const seuil = E.smax - (Pp.largeur0 + Pp.largeur1 * E.phiMoy);
  const phi = m.phi[0], cellules = org.liste.slice(0, org.n);
  // quatre pointes dirigées, aux notes sous la meilleure de 0,3, 1, 2 et 3
  const notes = [0.3, 1, 2, 3];
  notes.forEach((d, r) => { const i = cellules[r]; m.front[i] = 1; m.dirige[i] = 1; m.score[i] = E.smax - d; phi[i] = Pp.phiPointe + 5; });
  // deux exploratrices candidates (non dirigées) d'un même bloc de 16, dans deux blocs de 10 différents
  let x1 = -1, x2 = -1;
  for (let a = 4; a < org.n && x2 < 0; a++) for (let b = a + 1; b < org.n; b++) {
    const i = cellules[a], j = cellules[b];
    if (blocDe(m, i, Pp.bloc) === blocDe(m, j, Pp.bloc) && blocDe(m, i, 10) !== blocDe(m, j, 10)) { x1 = i; x2 = j; break; }
  }
  assert.ok(x2 >= 0, 'deux cellules du même bloc courant, de deux blocs de 10');
  for (const i of [x1, x2]) { m.front[i] = 1; m.dirige[i] = 0; phi[i] = Pp.phiExploratrice + 5; }
  const servie = (sc, s) => sc >= s;
  const ecart = (l0, l1) => {
    const s2 = E.smax - (l0 + l1 * E.phiMoy); let g = 0, p = 0;
    for (const d of notes) { const a = servie(E.smax - d, seuil), b = servie(E.smax - d, s2); g += !a && b ? 1 : 0; p += a && !b ? 1 : 0; }
    return [g, p];
  };
  calculerApercusCartes(m);
  const ap = m.etatJ2.pioche.apercus;
  assert.deepEqual([ap[0], ap[1]], ecart(0.2, 1), 'Filamenteuse');
  assert.deepEqual([ap[2], ap[3]], ecart(1, 3), 'Nappe');
  assert.deepEqual([ap[4], ap[5]], [1, 0], 'Éclaireuse : une exploratrice de plus (deux blocs de 10 au lieu d\'un bloc courant)');
});

test('aperçu de Métabolisme : écart d\'entretien par pouls, écart d\'extraction', () => {
  const P = enPause(), m = mondeDe(P), org = m.organismes[1], B = org.etat.bilan;
  poser(m, [[4, 1], [4, 2]]);   // Fermentation, Charognard
  const L = [10, 2, 3, 1, 0.5, 0.2, 0.1, 0.3]; for (let l = 0; l < 8; l++) B.lignes[l] = L[l];
  let bio = 0; for (let a = 0; a < org.n; a++) bio += m.m[org.liste[a]];
  const T = org.P.periodePouls, e = org.P.entretien[0];
  calculerApercusCartes(m);
  const ap = m.etatJ2.pioche.apercus;
  const dE = (e * 0.0085 / 0.01 - e) * bio * T * m.dt;
  assert.ok(Math.abs(ap[0] - dE) < 1e-5, `Fermentation, entretien ${ap[0]} contre ${dE}`);
  assert.ok(ap[0] < 0, 'la Fermentation entretient moins');
  assert.ok(Math.abs(ap[1] - L[0] * (0.24 / 0.3 - 1)) < 1e-5, `Fermentation, extraction ${ap[1]}`);
  assert.equal(ap[2], 0, 'Charognard : entretien inchangé');
  assert.ok(Math.abs(ap[3] - L[1] * 0.5) < 1e-5, `Charognard, détritus de richesse 1,5 : ${ap[3]}`);
});

test('choisirCarte { focus } : l\'aperçu de la carte en focus passe au champ 22 (bits 3 à 10), les aperçus au champ 30', () => {
  const P = enPause(), m = mondeDe(P);
  poser(m, [[0, 3], [1, 1], [2, 2], [4, 1]]);
  choisirCarte(P, { focus: 0 });
  // (le lecteur du J1 ne lit pas les champs du J2 : ils se lisent par la disposition de trame-format.js)
  const t = prendreTrame(P), d = disposition(m.L, m.H);
  const vue = (nom, T) => new T(t.buffer, d.parties[nom].decalage, d.parties[nom].nombre);
  const v = { fantome: vue('fantome', Uint16Array), apercusCartes: vue('apercusCartes', Float32Array) };
  const attendu = new Uint16Array(m.N); apercuCarte(m, 0, attendu);
  let diff = 0; for (let i = 0; i < m.N; i++) if ((v.fantome[i] & 0x7f8) !== attendu[i]) diff++;
  assert.equal(diff, 0, 'champ 22 : les bits de la carte en focus');
  assert.ok(attendu.some(x => x !== 0), 'au moins une arête annoncée');
  for (let c = 0; c < 8; c++) assert.ok(Math.abs(v.apercusCartes[c] - m.etatJ2.pioche.apercus[c]) < 1e-5, `champ 30, aperçu ${c}`);
  rendreTrame(P, t.buffer);
});

// (refondu au second passage du J2, décision 47 du directeur, § 0.9 : « pioche.progression sort de l'empreinte (état de
// l'aperçu, non de la partie) ». Ancienne règle : la progression publiée dans m.etatJ2.pioche.progression, que la partie
// gardait jusqu'au toucher ; règle neuve : publiée par progressionCarte(monde), hors de l'état de la partie, dont
// l'empreinte ne bouge pas pendant le fantôme, ni après lui)
test('fantôme de carte : 10 pouls dans la jumelle, tout le corps exprime l\'allèle sans onde ; budget par appel tenu ; progression publiée hors de la partie (décision 47)', () => {
  const P = enPause(), m = mondeDe(P), org = m.organismes[1];
  poser(m, [[0, 3], [1, 1], [2, 2], [4, 1]]);
  const J = creerJumelle(P), e0 = empreintePartie(P), mu0 = org.P.mu, D0 = Float64Array.from(m.D);
  assert.equal(POULS_FANTOME, 10);
  assert.equal(lancerFantomeCarte(J.monde, m, 3), null, 'Métabolisme : pas de fantôme');
  const h = lancerFantomeCarte(J.monde, m, 0);
  const jo = J.monde.organismes[1];
  assert.equal(jo.P.mu, 2, 'la jumelle exprime la Tranchante dans tout le corps');
  assert.equal(jo.P.Qh, 3.95);
  assert.equal(jo.etatJ2.onde.depart, -1, 'sans onde');
  assert.equal(jo.etatJ2.expressionEnAttente, null);
  assert.equal(org.P.mu, mu0, 'la partie garde son jeu');
  // horloge fabriquée : chaque lecture avance de 1,5 ms (une lecture par tic, et une au début de l'appel)
  let t = 0, lectures = 0; const horloge = () => { lectures++; t += 1.5; return t; };
  let appels = 0, r, avant = 0;
  do {
    const t0 = t, l0 = lectures;
    r = avancerFantomeCarte(h, 8, horloge); appels++;
    assert.ok(t - t0 <= 8 + 1.5, `appel ${appels} : ${t - t0} ms d'horloge`);
    const fait = lectures - l0 - 1;
    assert.ok(fait >= 1, 'au moins un tic par appel');
    assert.ok(1.5 * fait <= 8, `appel ${appels} : ${fait} tics de 1,5 ms dans un budget de 8 ms`);
    assert.ok(r.progression > avant, 'la progression avance'); avant = r.progression;
    assert.equal(progressionCarte(m), r.progression, 'progression publiée (progressionCarte, champ 30)');
    assert.equal(m.etatJ2.pioche.progression, 0, 'hors de l\'état de la partie');
    assert.equal(empreintePartie(P), e0, `appel ${appels} : l'empreinte de la partie ne bouge pas (décision 47)`);
    assert.equal(m.tic, mondeDe(P).tic, 'aucun tic de la partie');
  } while (!r.fini && appels < 10000);
  assert.equal(r.fini, true); assert.equal(r.progression, 1);
  assert.equal(J.monde.tic, m.tic + 60 * POULS_FANTOME, '10 pouls de 60 tics');
  const R = resultatFantomeCarte(h);
  assert.equal(R.pouls, POULS_FANTOME);
  // le code de chaque arête du fantôme : celui de D au bout du fantôme moins D au départ
  let faux = 0;
  for (const e of aretes(m)) { const c = (R.bits[e >> 2] >> (3 + 2 * (e & 3))) & 3; if (c !== code(J.monde.D[e] - D0[e])) faux++; }
  assert.equal(faux, 0);
  assert.ok(Number.isFinite(R.surplus) && Number.isFinite(R.cellules));
  // la partie n'a pas changé ; un toucher efface la progression : aucune trace
  assert.equal(m.D.every((d, e) => d === D0[e]), true);
  assert.equal(empreintePartie(P), e0, 'fini sans trace dans la partie');
  annulerFantomeCarte(h);
  assert.equal(progressionCarte(m), 0);
  assert.equal(empreintePartie(P), e0, 'annulé sans trace');
});

test('fantôme de carte : un toucher pendant le calcul l\'annule sans trace ; le fantôme suivant repart de l\'état de la partie', () => {
  const P = enPause(), m = mondeDe(P);
  poser(m, [[1, 1], [2, 1]]);
  const J = creerJumelle(P), e0 = empreintePartie(P);
  let t = 0; const horloge = () => (t += 1);
  const h = lancerFantomeCarte(J.monde, m, 1);
  avancerFantomeCarte(h, 8, horloge); avancerFantomeCarte(h, 8, horloge);
  assert.ok(progressionCarte(m) > 0 && progressionCarte(m) < 1);
  assert.equal(empreintePartie(P), e0, 'en cours : l\'empreinte de la partie ne bouge pas (décision 47)');
  annulerFantomeCarte(h);
  assert.equal(progressionCarte(m), 0);
  assert.equal(empreintePartie(P), e0, 'aucune trace');
  const r = avancerFantomeCarte(h, 8, horloge);
  assert.equal(r.fini, false, 'un fantôme annulé ne reprend pas'); assert.equal(progressionCarte(m), 0);
  // un fantôme neuf de la même carte, avec une horloge réelle (pas de limite de temps vérifiée ici) : même résultat que
  // la jumelle avancée tic par tic depuis l'état de la partie
  const h2 = lancerFantomeCarte(J.monde, m, 1);
  let r2; do r2 = avancerFantomeCarte(h2, 50, () => Number(process.hrtime.bigint()) / 1e6); while (!r2.fini);
  const a = resultatFantomeCarte(h2).surplus;
  const h3 = lancerFantomeCarte(J.monde, m, 1);
  let r3; do r3 = avancerFantomeCarte(h3, 8, horloge); while (!r3.fini);
  assert.equal(resultatFantomeCarte(h3).surplus, a, 'déterministe, quel que soit le découpage en appels');
  // un fantôme fini laisse sa progression (1) jusqu'au choix suivant, hors de la partie, qui reste en pause
  assert.equal(progressionCarte(m), 1);
  const e1 = empreintePartie(P);
  assert.equal(e1, e0, 'un fantôme fini ne laisse aucune trace dans la partie (décision 47)');
  assert.equal(avancerPartie(P, 1), 0); assert.equal(empreintePartie(P), e1, 'la pioche ouverte, la partie reste en pause');
  annulerFantomeCarte(h3);
  assert.equal(empreintePartie(P), e0, 'le toucher efface la progression : aucune trace');
});

// Décision 47 : la progression du fantôme de carte, hors de l'état de la partie, reste montrée au champ 30 de la trame
// (apercusCartes[AC_PROGRESSION]) ; trame.js la lit par progressionCarte (branchement du lot 0a).
test('fantôme de carte : la trame republiée pendant le calcul montre la progression au champ 30 (décision 47)', () => {
  const P = enPause(), m = mondeDe(P);
  poser(m, [[1, 1], [2, 1]]);
  const J = creerJumelle(P);
  let t = 0; const horloge = () => (t += 1);
  const h = lancerFantomeCarte(J.monde, m, 1);
  avancerFantomeCarte(h, 8, horloge); avancerFantomeCarte(h, 8, horloge);
  const p = progressionCarte(m);
  assert.ok(p > 0 && p < 1);
  republierTrame(P);
  const tr = prendreTrame(P), d = disposition(m.L, m.H);
  const ac = new Float32Array(tr.buffer, d.parties.apercusCartes.decalage, d.parties.apercusCartes.nombre);
  assert.ok(Math.abs(ac[AC_PROGRESSION] - p) < 1e-6, `champ 30 : ${ac[AC_PROGRESSION]} au lieu de ${p}`);
  rendreTrame(P, tr.buffer);
  annulerFantomeCarte(h);
});
