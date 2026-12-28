// Décision 194 (a, b) du J3 (cahier, § 0.76) : d'où vient le gain du joueur, où il va, et pourquoi il baisse. La vérité est lue dans le monde, tic par tic, sans rien du code de
// l'écran : les cumuls de la règle (corps.js, CUMULS ; contact.js, etatJ2.contact), les cellules qui maigrissent, celles qui meurent et la règle qui les tue. Chaque pouls est un
// livre de comptes, en S, dont la somme est la variation de matière du corps (le chiffre du panneau, à l'arrondi près) :
//   f<n>     le flocon n, ce que les cellules du joueur en ont tiré ; `sol` : les restes au sol repris (une plaie, une cellule morte) ;
//   veines, tissu, pompe   l'Entretien ; `combat` : le sucre que ses cellules brûlent à se battre (la demande du contact) ;
//   maigre   la part brûlée des cellules reliées qui maigrissent, jeûnent ou meurent de maigreur ; `delie` : la même, d'un morceau coupé des cœurs ; `rendue` : d'une branche rétractée ;
//   mordu    ce que les rivales lui prennent au contact ; `pris` : ce qu'il leur prend ;
//   coupe, coupeElle, scalpel, lampe   la matière des cellules ôtées par sa coupe, par celle d'une rivale, par l'observateur (son scalpel, sa lampe) ; `abattue` : une cellule usée jusqu'à la mort, sans voisine ; `isolee` : une autre, sans voisine ;
//   coeur    les pas ordonnés du cœur (2 S) ; `lobe` : le trésor d'un cœur fondu, sans place ; `coeurMort` : le trésor d'un cœur mort, tombé au sol ;
//   sel, gene   (acte II) les cellules que le sel ronge ; le prix d'une carte exprimée ;  `autre` : le reste (nul, sinon la sonde a un trou, ou une carte brûle du sucre).
//
//   nice -n 10 node tools/sondes/gain-194.mjs <plan | detour | lampe | neuf-e | …> <a-b> [--fin=6000] > pouls.jsonl        un pouls par ligne
import { pathToFileURL } from 'node:url';
import { journal, mondeDe } from '../../src/jeu/partie.js';
import { auDeces } from '../../src/logique/monde.js';
import { matiereOrganisme } from '../../src/logique/bilan.js';
import { plafondCoeur } from '../../src/logique/coeur.js';
import { prixExpression } from '../../src/logique/evolution/expression.js';
import { TERRITOIRE } from '../../src/logique/territoire.js';
import { CAUSES_RUPTURE as C } from '../../src/logique/trame-format.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan, PLANS } from './plans-contact.mjs';

const J = 1, POULS = 60, somme = l => { let s = 0; for (const x of l) s += x; return s; };
const NOMS = Object.fromEntries(Object.entries(C).map(([n, c]) => [c, n]));
/** Ce qu'un tic change au livre, terme par terme ; `positif` : une entrée. */
export const ENTREES = Object.freeze(['sol', 'pris', 'apporte']);

/** Les cellules du joueur reliées à un de ses cœurs en ce moment (huit voisins, jamais par le coin d'une rivale) ; monde.tDelie, lui, attend le tic suivant quand le scalpel vient de passer. */
export function relieesDe(m) {
  const v = new Uint8Array(m.N), pile = m.organismes[J].etat.coeurs.map(H => H.cellule), a = i => m.proprio[i], L = m.L; for (const c of pile) v[c] = 1;
  while (pile.length > 0) { const i = pile.pop(), x = i % L, y = (i / L) | 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const X = x + p, Y = y + q, j = Y * L + X; if (X < 0 || Y < 0 || X >= L || Y >= m.H || v[j] === 1 || a(j) !== J || (p !== 0 && q !== 0 && (a(y * L + X) > J || a(Y * L + x) > J))) continue; v[j] = 1; pile.push(j); } }
  return v;
}
/** Le livre de comptes d'une partie : `tic(P)` après chaque tic joué ; `pouls` : une ligne par pouls. `sur` : ({ m, org, la }) à chaque fin de pouls. */
export function creerLivre({ sur = null } = {}) {
  let m = null, mAvant = null, pAvant = null, dAvant = null, rAvant = null, cum = null, morts = [], L = {}, lieux = {}, resteAvant = null, deces = {}, tresorAvant = 0, tresors = [], solAvant = null, versCoeur = 0, nAvant = 0, evs = [], retenu = {}, cotes = {}, dernier = -1, versee = 0, poussee = 0, phiMax = 0;
  const pouls = [];
  const ajouter = (k, x, i = -1, poids = Math.abs(x)) => {
    if (!(Math.abs(x) > 0)) return; L[k] = (L[k] ?? 0) + x;
    if (i >= 0) { const l = lieux[k] ??= [0, 0, 0]; l[0] += poids; l[1] += poids * (i % m.L); l[2] += poids * ((i / m.L) | 0); situer(k, i, poids); }
  };
  // le côté d'une perte, vu du premier cœur où il est à la fin du pouls (il a pu marcher) : sa part dans chacune des huit directions (0 : la droite, 2 : le bas)
  const situer = (k, i, poids) => { const c = cotes[k] ??= new Map(); c.set(i, (c.get(i) ?? 0) + poids); };
  const octants = h => Object.fromEntries(Object.entries(cotes).map(([k, c]) => { const S = [0, 0, 0, 0, 0, 0, 0, 0]; if (h >= 0) for (const [i, p] of c) S[(Math.round(Math.atan2(((i / m.L) | 0) - ((h / m.L) | 0), i % m.L - h % m.L) / (Math.PI / 4)) + 8) % 8] += p; return [k, S]; }));
  const cumuls = org => { const c = org.etat.cumul, x = org.etatJ2.contact; return { l0: c.extraitGisement[0], ex: c.extrait[0], ent: c.entretien[0], pompe: c.pompe[0], per: c.pertes[0], faim: c.faim[0] + c.perissable[0], trop: c.tropPlein[0] + c.gaspille[0], det: c.detritus[0], dep: c.depense[0], brule: x.brule[0], recu: x.recu[0], cede: x.cede[0], coeur: c.coeur[0], ap: (org.etatJ2.apporte ?? [0])[0], ech: (org.etatJ2.echange ?? [0])[0], sorti: m.etatJ2.sorti[0], sel: org.etatJ2.autodigestion[0] }; };
  function garder(org) {
    mAvant.set(m.m); pAvant.set(m.proprio); dAvant.set(m.tDelie); rAvant.set(m.rendue); cum = cumuls(org); tresors = org.etat.coeurs.map(H => H.tresor[0]); tresorAvant = tresors[0] ?? 0; if (m.K > 1) solAvant.set(m.reserve[0]);
  }
  return { pouls, tic(P) {
    const monde = mondeDe(P), org = monde.organismes[J]; if (!org || (m === monde && monde.tic === dernier)) return; dernier = monde.tic;   // (une partie finie ne joue plus)
    if (m !== monde) {
      m = monde; mAvant = new Float64Array(m.N); pAvant = new Uint8Array(m.N); dAvant = new Int32Array(m.N); rAvant = new Uint8Array(m.N); solAvant = new Float64Array(m.N);
      resteAvant = m.etat.gisements.map(g => g?.initial ?? 0);
      auDeces(m, (mm, o, i) => { if (o.id === J) morts.push([i, mm.travail.rupture.etat[1]]); });
      nAvant = org.n; garder(org); if (m.tic === 0) return;
    }
    { const x = (m.etatJ2.poussees ?? []).reduce((q, p) => q + (p.org === J ? p.paye : 0), 0); poussee += x > versee ? x - versee : x < versee ? x : 0; versee = x; }   // ce que sa Poussée a pris au Trésor (182 a) ; une autre repart de zéro
    const t = m.tic - 1, T = m.travail, K = org.P, c = cumuls(org), d = {}; for (const k in c) d[k] = c[k] - cum[k];
    // --- le revenu, flocon par flocon : le poids de chaque cellule est ce qu'elle a absorbé à ce tic (dans un lieu à deux nutriments, où ce poids les compte tous : le sucre que son sol a perdu)
    // (les cellules que la lampe brûle meurent avant de boire)
    // (T3-6 : au contact, un reste tombe tous les dix tics sur la cellule qui boit, et son sol gagne plus qu'il ne perd ; ce qu'elle a absorbé à ce tic le remplace alors. Forme d'avant : elle comptait pour rien, et
    // un flocon disputé à Carmin perdait 0,02 à 0,07 S par pouls, donnés aux autres)
    const lampe = m.evenements.some(e => e.tic === t && e.type === 'intervention' && e.genre === 2), par = new Map(), pris = i => (m.K > 1 ? (solAvant[i] > 0 && m.reserve[0][i] > solAvant[i] ? T.absorbe[i] * m.dt / org.P.poidsFlux[0] : solAvant[i] - m.reserve[0][i]) : T.absorbe[i]); let total = 0;
    for (let i = 0; i < m.N; i++) if (pAvant[i] === J && m.gisement[i] !== 0 && (!lampe || m.proprio[i] === J) && pris(i) > 0) { const g = m.gisement[i] - 1; par.set(g, (par.get(g) ?? 0) + pris(i)); total += pris(i); }
    for (const [g, x] of par) ajouter(`f${g}`, d.l0 * x / total);
    ajouter('sol', d.ex - d.l0); if (total === 0) ajouter('autre', d.l0); ajouter('apporte', d.ap); ajouter('echange', d.ech); ajouter('depense', -d.dep);
    // --- l'entretien
    ajouter('combat', -d.brule); ajouter('pompe', -d.pompe); ajouter('corps', -(d.ent - d.brule));   // (veines et tissu se partagent à la fin du pouls)
    // --- les pertes : d'abord ce qui sort d'un coup, puis la part brûlée du tissu qui fond, cellule par cellule
    let per = d.per; const ev = m.evenements.filter(e => e.tic === t);
    // (l'observateur passe après l'écriture du bilan, au dernier tic du pouls : le chiffre du panneau ne le compte qu'au pouls suivant)
    // (un scalpel, ou une carte exprimée ; la lampe, elle, brûle au début du tic)
    for (const k in retenu) { ajouter(k, -retenu[k].x); for (const [i, q] of retenu[k].prises) situer(k, i, q); } retenu = {};
    const prises = d.sorti > 0 ? morts.filter(([, x]) => x === C.prelevement || lampe).map(([i]) => [i, mAvant[i]]) : [];   // (les cellules que l'observateur a ôtées)
    const apresBilan = (k, x) => { per -= x; if (t % POULS === POULS - 1) retenu[k] = { x, prises: k === 'scalpel' ? prises : [] }; else { ajouter(k, -x); if (k === 'scalpel') for (const [i, q] of prises) situer(k, i, q); } };
    if (d.sorti > 0) { if (lampe) { ajouter('lampe', -d.sorti); per -= d.sorti; for (const [i, q] of prises) situer('lampe', i, q); } else apresBilan('scalpel', d.sorti); }
    if (ev.some(e => e.type === 'expression' && e.org === J)) { const { k, quantite: q } = prixExpression(m.etat.acte ?? 1); if (k === 0 && tresorAvant - org.etat.coeurs[0].tresor[0] > q / 2) apresBilan('gene', q); }
    if (d.sel > 0) { ajouter('sel', -d.sel); per -= d.sel; }
    if (ev.some(e => e.type === 'coeurDeplace' && e.org === J && e.cause === 'commande') && per >= 2 && tresorAvant - (org.etat.coeurs[0]?.tresor[0] ?? 0) > 1) { ajouter('coeur', -2); per -= 2; }
    const famille = i => (rAvant[i] === 1 ? 'rendue' : dAvant[i] >= 0 ? 'delie' : 'maigre'), kM = m.dt / K.tauTissu, comp = K.composition[0], perdu = 1 - K.recyclage;
    const W = [], F = []; let sW = 0, sF = 0; const mort = new Map(morts);
    // (T2b-1c, troisième réunion) un tissu qui fond dans le territoire d'une autre fond une fois et demie plus vite (l'attrition, territoire.js), et sous la lampe selon elle : son poids aussi. Avant,
    // le livre l'oubliait ; depuis que l'Appel va droit chez Azur, un morceau coupé y pesait un cinquième de trop peu
    const ailleurs = i => { const q = m.territoire[i]; return (q !== 0 && q !== 255 && q !== J ? TERRITOIRE.attrition : 1) * (m.lampe[i] === 0 ? 1 : m.lampe[i] / 10); };
    for (let i = 0; i < m.N; i++) {
      if (pAvant[i] !== J) continue;
      const mi = mAvant[i], cause = mort.get(i);
      let w = cause === undefined || cause === C.atrophie || cause === C.usure || cause === C.morsure ? (rAvant[i] === 1 ? mi * 0.2 : Math.max(0, mi - (cause === undefined ? m.cible[i] : 0)) * perdu * ailleurs(i)) * kM * comp : 0;
      if (cause === C.atrophie || cause === C.usure || cause === C.morsure) w += perdu * comp * Math.min(mi, K.mMort);
      if (w > 0) { W.push([i, w]); sW += w; }
      const f = cause === undefined ? Math.max(0, 1 - m.sat[i] / K.sFaim) * mi : 0; if (f > 0) { F.push([i, f]); sF += f; }
    }
    if (sW > 0) for (const [i, w] of W) ajouter(famille(i), -per * w / sW, i); else ajouter('autre', -per);
    if (sF > 0) for (const [i, f] of F) ajouter(famille(i), -d.faim * f / sF, i); else ajouter('autre', -d.faim);
    // --- la matière laissée au sol : le trésor d'un cœur mort ; puis la règle qui a tué la cellule la nomme
    for (const e of ev) if (e.type === 'coeurPerdu' && e.org === J) { const x = Math.min(d.det, tresors[e.coeur] ?? 0); ajouter('coeurMort', -x, e.cellule); d.det -= x; }
    if (d.det > 0) { const q = morts.filter(([, x]) => x === C.coupe || x === C.coupeEtrangere), l = q.length > 0 ? q : morts; if (l.length === 0) ajouter('autre', -d.det); for (const [i, x] of l) ajouter(x === C.coupe ? 'coupe' : x === C.coupeEtrangere ? 'coupeElle' : x === C.usure || x === C.morsure ? 'abattue' : 'isolee', -d.det / l.length, i); }
    ajouter('lobe', -d.trop);
    // --- le contact : ce qu'elles lui prennent, là où il perd ; ce qu'il leur prend
    if (d.cede > 0) { const Q = []; let s = 0; for (let i = 0; i < m.N; i++) if (pAvant[i] === J && T.cK[i] > 0 && T.cDm[i] > 0) { Q.push([i, T.cDm[i]]); s += T.cDm[i]; } if (s > 0) for (const [i, q] of Q) ajouter('mordu', -d.cede * q / s, i); else ajouter('mordu', -d.cede); }
    ajouter('pris', d.recu);
    versCoeur += d.coeur; { const H = org.etat.coeurs[0]; if (H) phiMax = Math.max(phiMax, m.phi[0][H.cellule]); } for (const [, x] of morts) deces[NOMS[x] ?? 'autre'] = (deces[NOMS[x] ?? 'autre'] ?? 0) + 1;
    for (const e of ev) if (['coupe', 'rupture', 'delie', 'recousu', 'poussee', 'coeurDeplace', 'coeurRepu', 'gisementEpuise', 'epingleAtteinte', 'gisementAtteint'].includes(e.type) && (e.org === undefined || e.org === J || e.attaquant === J)) evs.push([t, e.type, e.cause ?? e.gisement ?? e.cellules ?? e.org ?? 0, e.attaquant ?? 0]);
    morts = [];
    if (t % POULS === POULS - 1) {
      const B = org.etat.bilan, H = org.etat.coeurs[0], h = H ? H.cellule : -1, V = org.apercus, fl = {};
      matiereOrganisme(m, org);
      // l'entretien du corps, partagé entre ses veines et son tissu comme la règle le partage (apercus.js : TB_ENTRETIEN_VEINES, TB_ENTRETIEN_TISSU)
      const ev = V[6], et = V[7], corps = L.corps ?? 0; delete L.corps; if (ev + et > 0) { L.veines = corps * ev / (ev + et); L.tissu = corps * et / (ev + et); } else L.tissu = corps;
      const lie = relieesDe(m), G = m.etat.gisements; for (let g = 1; g < G.length; g++) { let miennes = 0, leurs = 0, reste = 0, pleines = 0, coupees = 0; for (let i = 0; i < m.N; i++) if (m.gisement[i] === g) { if (lie[i] === 1) { miennes++; if (m.reserve[0][i] > 0) pleines++; } else if (m.proprio[i] === J) coupees++; else if (m.proprio[i] > 1) leurs++; reste += m.reserve[0][i]; } fl[g - 1] = [+(L[`f${g - 1}`] ?? 0).toFixed(2), +(resteAvant[g] - reste).toFixed(2), +reste.toFixed(1), miennes, leurs, pleines, coupees]; resteAvant[g] = reste; }
      let mobile = 0, prov = 0, chan = 0, bio = 0, del = 0; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; mobile += (K.capacite[0] * m.m[i] + K.capaciteVeine[0] * m.vol[i]) * m.facteurC[i] * m.phi[0][i]; prov += m.provision[0][i]; chan += m.chantier[0][i]; bio += m.m[i]; if (m.tDelie[i] >= 0) del++; }
      const o = {}; for (const k in L) if (Math.abs(L[k]) >= 0.005) o[k] = +L[k].toFixed(3);
      const ou = {}; for (const k in lieux) if (lieux[k][0] > 0.2) ou[k] = [Math.round(lieux[k][1] / lieux[k][0]), Math.round(lieux[k][2] / lieux[k][0])];
      const la = { t, terme: [B.termes[0], B.termes[1], B.termes[2], B.termes[3]], s: B.surplus[0], net: +somme(Object.values(L)).toFixed(3), L: o, ou, cotes: octants(h), n: org.n, dn: org.n - nAvant, del, stock: { mobile: +mobile.toFixed(1), prov: +prov.toFixed(1), chan: +chan.toFixed(1), tissu: +(bio * K.composition[0]).toFixed(1) },
        coeur: H ? { x: h % m.L, y: (h / m.L) | 0, tresor: +H.tresor[0].toFixed(2), plafond: plafondCoeur(m, org, 0, 0), repu: H.repu[0], faim: H.faim, phi: +m.phi[0][h].toFixed(3), phiMax: +phiMax.toFixed(3), pris: +versCoeur.toFixed(2), autres: +org.etat.coeurs.slice(1).reduce((x, c) => x + (c ? c.tresor[0] : 0), 0).toFixed(2) } : null, fl, deces, ev: evs, poussee: +poussee.toFixed(2) };
      pouls.push(la); if (sur !== null) sur({ m, org, la }); L = {}; lieux = {}; cotes = {}; deces = {}; versCoeur = 0; nAvant = org.n; evs = []; poussee = 0; phiMax = 0;
    }
    garder(org);
  } };
}

/** (T3-3) Le lieu où se joue `quoi`. */
export const nomDuLieu = quoi => (quoi.startsWith('neuf-') || Object.hasOwn(PLANS, quoi) ? 'contact' : quoi);
/** Une partie de `quoi` (un plan de Premier contact, un lieu, ou « neuf-<lettre> », le journal d'un joueur neuf) : { pouls, issue, journal }. */
export async function livreDe(quoi, graine, { fin = null, voir = null, suivre = null, sur = null } = {}) {
  const l = creerLivre({ sur }); let P0 = null;
  if (quoi.startsWith('neuf-')) {
    const { rejouerNeuf } = await import('../../tests/aides/rejeu-neuf.mjs'), { prendreTrame, rendreTrame } = await import('../../src/jeu/partie.js'), { creerLecteur } = await import('../../src/interface/lecteur-trame.js'), lecteur = creerLecteur();
    rejouerNeuf(graine, { joueur: quoi.slice(5), fin, suivre(m, P) { P0 = P; l.tic(P); if (suivre !== null) suivre(P); for (let q = prendreTrame(P); q; q = prendreTrame(P)) { if (voir !== null && m.tic > 0) voir(lecteur.lire(q.buffer)); rendreTrame(P, q.buffer); } } });
    return { pouls: l.pouls, issue: null, journal: journal(P0) };
  }
  const plan = Object.hasOwn(PLANS, quoi), p = partieEcranJ2(plan ? 'contact' : quoi, graine, { duree: fin, ...(plan ? { decider: joueurDePlan(quoi) } : {}), suivre: P => { P0 = P; l.tic(P); if (suivre !== null) suivre(P); }, voir });
  return { pouls: l.pouls, issue: p.issue, journal: journal(P0) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [quoi, ab] = process.argv.slice(2), g = /^(\d+)(?:-(\d+))?$/.exec(ab ?? ''), fin = Number(process.argv.find(a => a.startsWith('--fin='))?.slice(6) ?? 0) || null;
  if (!quoi || g === null) { console.error('usage : node tools/sondes/gain-194.mjs <plan | lieu | neuf-e> <a-b> [--fin=6000]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2] ?? g[1]); k++) {
    const { creerRessenti } = await import('../../src/interface/ressenti.js'), r = creerRessenti(); let dit = '', dits = [];
    const q = await livreDe(quoi, k, { fin, voir(v) { r.trame(v); const x = (r.modele.gain.texte ?? '').replaceAll('\u00a0', ' '); if (x !== dit) { dit = x; if (x !== '') dits.push([v.tic, x]); } } });
    for (const la of q.pouls) console.log(JSON.stringify({ quoi, graine: k, ...la, dit: dits.filter(x => x[0] > la.t - 60 && x[0] <= la.t).map(x => x[1]) }));
    console.log(JSON.stringify({ quoi, graine: k, fin: true, issue: q.issue, ordres: q.journal.map(o => [o.tic, o.commande?.type ?? o.type]) }));
  }
}
