// Sonde du lot T2b-22 (décision 266 du cahier du J3) : le joueur qui dépense son Trésor. Il lit l'écran, jamais la règle : le bouton [Hâter] (interface/hater.js : l'Appel, le prix, une part ou tout), la réponse de
// [Poussée] (champ 63), le Trésor écrit ; il envoie ce que le bouton enverrait (controle.js) :
//   hate   : 'jamais' ; 'utile' : sans Appel libre, quand son plan, l'écran qu'il suit ou des ciseaux annoncés lui demandent un geste, il presse [Hâter], REACTION tics après l'avoir lu, si le compte finit et si l'Appel
//            redevient libre ; et sur la plaie qui ferme la pointe d'un de ses bras ; 'toujours' : dès que le bouton dit que le compte finit ;
//   part   : true : il presse aussi quand son Trésor n'en paie qu'une part ;
//   pousse : 'plein' : la Poussée sur le bras le plus loin de son cœur, quand son Trésor est plein ; 'debut' : la même dès qu'elle s'allume, dans les trente premières secondes ;
//   plaie  : false : il ne hâte jamais une plaie.
// Sur un code sans champ 63 (le témoin), aucun bouton : il ne hâte pas.
import { soumettreJoueur } from '../../src/jeu/partie.js';
import { jetonsLibres } from '../../src/interface/automates/scripte.js';
import { coupeAnnoncee, parade } from '../../src/interface/parer.js';
import { traitQuiAffame } from '../../src/interface/coupe-proposee.js';
import { refusPoussee } from '../../src/interface/offre.js';
import { lireTresor, distancesCorps } from '../../src/interface/vue-ecran.js';
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, CO_LIGNES, CO_LARGEUR, CO_X, MC_LARGEUR, CI_PREMIERE, CI_LIGNES, PL_PLAIE, PL_SOL_EN_PLAIE, JOUEUR, VIDE, RAISONS } from '../../src/interface/lecteur-trame.js';
const { offreHate, offreDuCompte } = await import('../../src/interface/hater.js').catch(() => ({ offreHate: () => null, offreDuCompte: () => null }));

export const REACTION = 20;
/** Sous ce reste (tics), rien ne se hâte : le temps de le lire, c'est fini. */
const COURT = 20, COURT_PLAIE = 60;
const coeurJ = v => { for (let r = 0; r < CO_LIGNES; r++) if (v.coeurs[r * CO_LARGEUR + CO_X] >= 0) return r; return -1; };

/** La plaie qui ferme une pointe de ses bras : son rang au champ 28 (le cercle le plus proche, celui dont l'écran dit le temps) ; −1. */
export function plaieQuiFerme(v) {
  const T = v.mercisCicatrices, W = v.W; let vive = false;
  for (let r = 0; r < CI_LIGNES; r++) { const b = (CI_PREMIERE + r) * MC_LARGEUR; if (T[b] !== VIDE && T[b + 3] > v.tic) vive = true; }
  if (!vive) return -1;
  for (let i = 0; i < v.N; i++) {
    if (v.proprio[i] !== JOUEUR || (v.porteeLame[i] & PL_PLAIE) === 0) continue;
    const x = i % W, y = (i - x) / W;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const j = i + dy * W + dx; if (v.proprio[j] === JOUEUR || (v.porteeLame[j] & PL_SOL_EN_PLAIE) === 0) continue;
      let q = -1, pres = Infinity; const px = x + dx, py = y + dy;
      for (let r = 0; r < CI_LIGNES; r++) { const b = (CI_PREMIERE + r) * MC_LARGEUR, d = Math.max(0, Math.hypot(px - T[b] - 0.25, py - T[b + 1] - 0.25) - T[b + 2]); if (T[b] !== VIDE && (d < pres || (d === pres && T[b + 3] > T[(CI_PREMIERE + q) * MC_LARGEUR + 3]))) { pres = d; q = r; } }
      if (q >= 0 && T[(CI_PREMIERE + q) * MC_LARGEUR + 3] > v.tic) return q;
    }
  }
  return -1;
}

export function creerHater(source, { hate = 'jamais', pousse = null, plaie = true, part = false } = {}, { memoire = {}, propositions = [] } = {}) {
  const seuil = source?.tresorMinJoueur ?? 5, JO = {}, PO = {};
  let P = null, vu = null, vuP = null, dernierP = -Infinity, D = new Int32Array(0), rang = -1, lameVeut = false, poussable = null;
  const m = { tics: 0, plein: 0, sansAppel: 0, pleinSans: 0, liees: 0, riches: 0, pleinRien: 0, bouton: 0, boutonPart: 0, plaies: 0, payable: null, hates: [], pressees: [], poussees: [], depenseHate: 0, rivales: 0 }, refus = {};
  // la Poussée allumée (son bouton dit oui) sur le bras le plus loin de son cœur
  function aPousser(v) {
    let mieux = null, d = 0, calcule = false; if (D.length !== v.N) D = new Int32Array(v.N);
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR, n = v.epingles[b + EP_NUMERO]; if (n === VIDE || refusPoussee(v, n, seuil) !== 0) continue;
      if (!calcule) { distancesCorps(v, D); calcule = true; }
      const e = D[v.epingles[b + EP_Y] * v.W + v.epingles[b + EP_X]]; if (mieux === null || e > d) { mieux = n; d = e; }
    }
    return mieux;
  }
  return {
    partie(p, ev) {
      P = p;
      for (const e of ev) {
        if (e.type === 'hate') { if (e.org !== JOUEUR) m.rivales++; m.hates.push([e.tic ?? p.monde.tic, e.sorte, e.tics, e.prix]); m.depenseHate += e.prix; }
        if (e.type === 'poussee' && e.org === JOUEUR) m.poussees.push(p.monde.tic);
        if (e.type === 'refus' && e.org === JOUEUR && (e.commande === 'hater' || e.commande === 'pousser')) { const k = `${e.commande} : ${e.raison}`; refus[k] = (refus[k] ?? 0) + 1; }
      }
    },
    voir(v) {
      const r = coeurJ(v), plein = r >= 0 && lireTresor(v, r).plein, libres = jetonsLibres(v), dix = v.tic % 10 === 0;
      if (dix) { rang = plaie ? plaieQuiFerme(v) : -1; lameVeut = libres === 0 && hate === 'utile' && memoire.trait === true && traitQuiAffame(v) !== null; poussable = aPousser(v); }
      const J = offreHate(v, JO), i = rang >= 0 && v.plaiesTouchees !== undefined ? v.plaiesTouchees[rang] : -1, fin = rang >= 0 ? v.mercisCicatrices[(CI_PREMIERE + rang) * MC_LARGEUR + 3] : -1;
      const S = i >= 0 && fin - v.tic >= COURT_PLAIE ? offreDuCompte(v, fin, PO, 1) : null, bon = o => o !== null && o.s > 0 && (o.entier || part) && o.fin - v.tic >= COURT;
      m.tics++; if (plein) m.plein++; if (libres === 0) m.sansAppel++; if (plein && libres === 0) m.pleinSans++; if (J !== null) { m.bouton++; if (J.s > 0 && !J.entier) m.boutonPart++; } if (S !== null) m.plaies++;
      const depense = bon(J) || bon(S) || poussable !== null; if (libres === 0 && !depense) { m.liees++; if (plein) m.riches++; } if (plein && !depense) m.pleinRien++;
      if (depense && m.payable === null) m.payable = v.tic;
      if (hate !== 'jamais') {
        let veut = null;
        if (hate === 'toujours') veut = bon(J) ? J : bon(S) ? S : null;
        else {
          const q = propositions.at(-1), a = coupeAnnoncee(v), pare = libres === 0 && memoire.pare === true && a !== null && parade(v, a.org, a.x, a.y).raison === RAISONS.aucunJeton;
          const demande = libres === 0 && (memoire.veut === true || (q !== undefined && q.fait === 'attend un jeton') || lameVeut || pare);
          if (demande && bon(J) && !J.pose) veut = J; else if (bon(S) && !demande) veut = S;
        }
        if (veut === null) vu = null;
        else {
          const cle = veut === J ? `j${J.jeton}` : `p${rang}`; if (vu?.cle !== cle) vu = { cle, tic: v.tic };
          if (v.tic - vu.tic >= REACTION) {
            vu = null; const c = veut === J ? { type: 'hater', jeton: J.jeton, s: J.s } : { type: 'hater', x: i % v.W, y: (i - i % v.W) / v.W, s: S.s };
            m.pressees.push([v.tic, veut === J ? 'J' : 'P', veut.s, veut.avant, veut.apres]); soumettreJoueur(P, c);
          }
        }
      }
      if (pousse !== null) {
        const n = poussable !== null && ((pousse.includes('plein') && plein) || (pousse.includes('debut') && v.tic < 300)) ? poussable : null;
        if (n === null) vuP = null; else { if (vuP === null) vuP = v.tic; if (v.tic - vuP >= REACTION && v.tic - dernierP >= 60) { vuP = null; dernierP = v.tic; soumettreJoueur(P, { type: 'pousser', epingle: n }); } }
      }
    },
    bilan() {
      let trou = 0, a = 0; for (const e of P.journal) { if (e.tic - a > trou) trou = e.tic - a; a = e.tic; } if (m.tics - a > trou) trou = m.tics - a;
      const types = {}; for (const e of P.journal) { const k = e.commande.type; types[k] = (types[k] ?? 0) + 1; }
      return { ...m, depenseHate: +m.depenseHate.toFixed(2), trou, ordres: P.journal.length, types, refus };
    },
  };
}
