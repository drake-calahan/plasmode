// Sonde du lot T2b-22 (décision 260 b du cahier du J3) : le joueur qui dépense son Trésor, et ce que ses minutes deviennent. Il lit l'écran (la vue), jamais la logique :
//   hate   : 'jamais' (le témoin) ; 'utile' : sans Appel libre, quand son plan, l'écran qu'il suit ou des ciseaux annoncés lui demandent un geste, il hâte l'Appel qui revient le plus tôt, si le Trésor affiché
//            le paie, REACTION tics après l'avoir vu ; et la plaie qui ferme la pointe d'un de ses bras ; 'toujours' : il hâte dès qu'il peut payer, qu'il en ait besoin ou non ;
//   pousse : 'plein' : la Poussée sur le bras le plus loin de son Appel, quand « Trésor plein » s'affiche ; 'debut' : la même dès qu'elle s'allume, dans les trente premières secondes (« pres » en plus : sur le bras le plus près du sien) ;
//            « juste » en plus : le bouton dit vrai (le point 2 de 260 b, à faire) : il ne s'allume que si la règle accepterait (pousseeUtile, en attendant que l'écran le porte) ;
//   plaie  : false : il ne hâte jamais une plaie.
import { soumettreJoueur } from '../../src/jeu/partie.js';
import { jetonsLibres } from '../../src/interface/automates/scripte.js';
import { coupeAnnoncee, parade } from '../../src/interface/parer.js';
import { traitQuiAffame } from '../../src/interface/coupe-proposee.js';
import { refusPoussee } from '../../src/interface/offre.js';
import { pousseeUtile } from '../../src/logique/poussee.js';
import { lireTresor, distancesCorps } from '../../src/interface/vue-ecran.js';
import {
  EJ_LARGEUR, JJ_ETAT, JJ_FIN, JJ_CAUSE, JJ_PREMIERE, JJ_LIGNES, JE_PREMIER, JE_LARGEUR, JE_X, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, CO_LIGNES, CO_LARGEUR, CO_X, MC_LARGEUR, CI_PREMIERE, CI_LIGNES,
  PL_PLAIE, PL_SOL_EN_PLAIE, JOUEUR, VIDE, RAISONS,
} from '../../src/interface/lecteur-trame.js';

export const REACTION = 20;
/** Sous ce reste (tics), rien ne se hâte : le temps de le lire, c'est fini. */
const COURT = 20, COURT_PLAIE = 60;

const coeurJ = v => { for (let r = 0; r < CO_LIGNES; r++) if (v.coeurs[r * CO_LARGEUR + CO_X] >= 0) return r; return -1; };
/** Les Appels à compte à rebours, le plus court d'abord : { jeton, reste, sorte } ; `rend` : il redeviendra libre (et non une épingle posée). */
export function comptes(v) {
  const l = [];
  for (let r = 0; r < JJ_LIGNES; r++) {
    const b = EJ_LARGEUR * (JJ_PREMIERE + r), e = v.epinglesJetons[b + JJ_ETAT], fin = v.epinglesJetons[b + JJ_FIN], reste = fin - v.tic;
    if ((e !== 2 && e !== 3) || fin < 0 || reste <= 0) continue;
    l.push({ jeton: r, reste, rend: !(e === 3 && v.jetons[JE_PREMIER + r * JE_LARGEUR + JE_X] >= 0), sorte: e === 3 ? 'verrou' : v.epinglesJetons[b + JJ_CAUSE] === 1 ? 'poussee' : 'lame' });
  }
  return l.sort((a, b) => a.reste - b.reste || a.jeton - b.jeton);
}
/** La plaie qui ferme une pointe de ses bras : { x, y (une de ses cellules), reste } ; null. Le temps est celui que l'écran dit (le cercle du champ 28 le plus proche). */
export function plaieQuiFerme(v) {
  const T = v.mercisCicatrices, W = v.W; let vive = false;
  for (let r = 0; r < CI_LIGNES; r++) { const b = (CI_PREMIERE + r) * MC_LARGEUR; if (T[b] !== VIDE && T[b + 3] > v.tic) vive = true; }
  if (!vive) return null;
  for (let i = 0; i < v.N; i++) {
    if (v.proprio[i] !== JOUEUR || (v.porteeLame[i] & PL_PLAIE) === 0) continue;
    const x = i % W, y = (i - x) / W;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const j = i + dy * W + dx; if (v.proprio[j] === JOUEUR || (v.porteeLame[j] & PL_SOL_EN_PLAIE) === 0) continue;
      let fin = 0, pres = Infinity; const px = x + dx, py = y + dy;
      for (let r = 0; r < CI_LIGNES; r++) { const b = (CI_PREMIERE + r) * MC_LARGEUR, d = Math.max(0, Math.hypot(px - T[b] - 0.25, py - T[b + 1] - 0.25) - T[b + 2]); if (T[b] !== VIDE && (d < pres || (d === pres && T[b + 3] > fin))) { pres = d; fin = T[b + 3]; } }
      if (fin > v.tic) return { x: px, y: py, reste: fin - v.tic };
    }
  }
  return null;
}

export function creerHater(source, { hate = 'jamais', pousse = null, plaie = true } = {}, { memoire = {}, propositions = [] } = {}) {
  const cent = source?.hater ?? null, sansAppel = source?.pousseeLibre === 1, prix = reste => cent * reste / 1000, seuil = source?.tresorMinJoueur ?? 5;
  let P = null, vu = null, vuP = null, dernierP = -Infinity, D = new Int32Array(0), plaieIci = null, lameVeut = false, poussable = null;
  const m = { tics: 0, plein: 0, sansAppel: 0, pleinSans: 0, liees: 0, riches: 0, plaies: 0, payable: null, hates: [], poussees: [], depenseHate: 0, tresor: [], rev: 0, choix: [0, 0, 0], choixPlein: [0, 0, 0], choixSans: [0, 0, 0], premier: [null, null] }, refus = {};
  const envoyer = c => { soumettreJoueur(P, c); };
  // la Poussée allumée (son bouton dit oui) sur le bras le plus loin de son Appel ; sans Appel libre, si le lieu la rend sans Appel
  let vraies = 0;   // les Poussées que la règle accepterait à cet instant (la mesure des choix, et le bouton qui dit vrai)
  const accepte = n => { const org = P.monde.organismes[JOUEUR], e = org.etat.intentions.find(q => q.n === n); return e !== undefined && pousseeUtile(P.monde, org, e); };
  function aPousser(v) {
    vraies = 0; let mieux = null, d = 0; if (D.length !== v.N) D = new Int32Array(v.N);
    let calcule = false;
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR, n = v.epingles[b + EP_NUMERO]; if (n === VIDE) continue;
      const non = refus1(v, n); if (non !== 0) continue;
      if (P !== null) { const oui = accepte(n); if (oui) vraies++; else if (pousse !== null && pousse.includes('juste')) continue; }
      if (!calcule) { distancesCorps(v, D); calcule = true; }
      const e = D[v.epingles[b + EP_Y] * v.W + v.epingles[b + EP_X]]; if (mieux === null || (pousse !== null && pousse.includes('pres') ? e < d : e > d)) { mieux = n; d = e; }
    }
    return mieux;
  }
  const libresAvec = { jetons: new Int32Array(25) };
  function refus1(v, n) {
    if (!sansAppel || jetonsLibres(v) > 0) return refusPoussee(v, n, seuil);
    libresAvec.jetons.set(v.jetons); libresAvec.jetons[0] = 1; const w = Object.create(v); Object.defineProperty(w, 'jetons', { value: libresAvec.jetons }); return refusPoussee(w, n, seuil);
  }
  return {
    partie(p, ev) {
      P = p;
      for (const e of ev) {
        if (e.type === 'hate') { m.hates.push([e.tic ?? p.monde.tic, e.sorte, e.tics]); m.depenseHate += e.prix; }
        if (e.type === 'poussee' && e.org === JOUEUR) m.poussees.push(p.monde.tic);
        if (e.type === 'refus' && e.org === JOUEUR && (e.commande === 'hater' || e.commande === 'pousser')) { const k = `${e.commande} : ${e.raison}`; refus[k] = (refus[k] ?? 0) + 1; }
      }
    },
    voir(v) {
      const r = coeurJ(v), T = r < 0 ? { t: 0, plein: false } : lireTresor(v, r), tresor = T.t, plein = T.plein, libres = jetonsLibres(v), dix = v.tic % 10 === 0;
      const C = comptes(v), payables = cent === null ? [] : C.filter(c => c.reste >= COURT && prix(c.reste) <= tresor);
      if (dix) { plaieIci = plaieQuiFerme(v); lameVeut = libres === 0 && hate === 'utile' && memoire.trait === true && traitQuiAffame(v) !== null; vraies = 0; poussable = tresor >= seuil && (libres > 0 || sansAppel) ? aPousser(v) : null; }
      const plaiePaye = cent !== null && plaie && plaieIci !== null && plaieIci.reste >= COURT_PLAIE && prix(plaieIci.reste) <= tresor;
      m.tics++; if (plein) m.plein++; if (libres === 0) m.sansAppel++; if (plein && libres === 0) m.pleinSans++; if (plaieIci !== null) m.plaies++;
      const depense = payables.length > 0 || plaiePaye || poussable !== null;
      if (libres === 0 && !depense) { m.liees++; if (plein) m.riches++; }
      if (depense && m.payable === null) m.payable = v.tic;
      // les choix vrais de l'instant : les Poussées que la règle accepterait, les comptes à rebours qu'il peut payer, la plaie
      const nc = Math.min(2, vraies + payables.length + (plaiePaye ? 1 : 0)); m.choix[nc]++; if (plein) m.choixPlein[nc]++; if (libres === 0) m.choixSans[nc]++;
      if (nc >= 1 && m.premier[0] === null) m.premier[0] = v.tic; if (nc >= 2 && m.premier[1] === null) m.premier[1] = v.tic;
      if (v.tic % 100 === 0) m.tresor.push(tresor);
      // hâter
      if (cent !== null && hate !== 'jamais') {
        let veut = null;
        if (hate === 'toujours') veut = payables[0] ?? (plaiePaye ? plaieIci : null);
        else {
          const rend = payables.find(c => c.rend) ?? null, q = propositions.at(-1);
          const a = coupeAnnoncee(v), pare = libres === 0 && memoire.pare === true && a !== null && parade(v, a.org, a.x, a.y).raison === RAISONS.aucunJeton;
          const demande = libres === 0 && (memoire.veut === true || (q !== undefined && q.fait === 'attend un jeton') || lameVeut || pare);
          if (demande && rend !== null) veut = rend; else if (plaiePaye && !demande) veut = plaieIci;
        }
        if (veut === null) vu = null;
        else {
          const cle = veut.jeton !== undefined ? `j${veut.jeton}` : 'p'; if (vu?.cle !== cle) vu = { cle, tic: v.tic };
          if (v.tic - vu.tic >= REACTION) { vu = null; envoyer(veut.jeton !== undefined ? { type: 'hater', jeton: veut.jeton } : { type: 'hater', x: veut.x, y: veut.y }); }
        }
      }
      // pousser
      if (pousse !== null) {
        const n = poussable !== null && ((pousse.includes('plein') && plein) || (pousse.includes('debut') && v.tic < 300)) ? poussable : null;
        if (n === null) vuP = null; else { if (vuP === null) vuP = v.tic; if (v.tic - vuP >= REACTION && v.tic - dernierP >= 60) { vuP = null; dernierP = v.tic; envoyer({ type: 'pousser', epingle: n }); } }
      }
    },
    bilan() {
      // les ordres du joueur au journal : la plus longue attente entre deux, du premier au dernier tic joué
      let trou = 0, a = 0; for (const e of P.journal) { if (e.tic - a > trou) trou = e.tic - a; a = e.tic; } if (m.tics - a > trou) trou = m.tics - a;
      const types = {}; for (const e of P.journal) { const k = e.commande.type; types[k] = (types[k] ?? 0) + 1; }
      return { ...m, depenseHate: +m.depenseHate.toFixed(2), trou, ordres: P.journal.length, types, tics10: P.journal.slice(0, 6).map(e => e.tic), refus };
    },
  };
}
