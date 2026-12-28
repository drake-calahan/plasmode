// PLASMODE v2 — stabilité des structures sur le corps porté (cahier des structures, § 5.5 ; consignes 3, 4, 5 f et h).
//
//   node tools/stabilite-structures.mjs [--scene jeu|obstacle] [--graines 7,8,9,10,11] [--secondes 600] [--bruit 0]
//                                       [--debut 30] [--param nom=valeur]...   (paramètres des structures, ex. sursis=3)
//
// Rejoue chaque partie (joueur scripté) et mesure, à chaque passe après `debut` secondes :
//   - graphe : nombre moyen de nœuds et sa variation absolue moyenne d'une passe à la suivante ;
//   - persistance du squelette, dans les deux sens : part des cellules du squelette de t+1 qui étaient (à une cellule
//     près) dans celui de t, et part de celles de t qui sont encore dans celui de t+1 ; pour le réglage retenu et pour la
//     base « seuil seul » (seuilBas = seuilHaut : sans hystérésis, sans fermeture, sans élagage ni fusion), extraite sur
//     le même monde à la même passe avec son propre masque ;
//   - suivi : structures annoncées, finies, part des fins de moins de 15 s, renaissances (une structure finit et une du
//     même type est annoncée au même endroit — 30 % de ses cellules à une cellule près — moins de 20 s après) ;
//   - clignotement d'affichage : sorties de la liste visible (lireStructures) et retours de la même identité avant sa fin
//     (sursis, mémoire latente), durée des absences (passes), retours par vie (une vie : une annonce, ou un nom repris
//     après la fin) ; à part, les noms repris après la fin (la même structure revient : « retour » après « fin », nom
//     réservé par memoireNom) et leur absence ; part des passes d'affichage où la structure n'est pas observée (en
//     sursis). Décision 8 d du directeur : un nom repris après une fin publiée et une absence d'au moins 30 s est une
//     vie neuve, pas un clignotement ; un nom repris après moins de 30 s d'absence compte donc comme un retour. L'absence
//     est comptée de deux façons : hors de la liste visible (« liste ») et depuis la dernière observation (« vue », celle
//     de l'événement « retour », plus longue du sursis) ; retours/vie suit l'absence publiée (vue), entre parenthèses
//     la lecture la plus stricte (liste) ;
//   - contradictions affichées (passes × paires) : un pont et une boucle visibles qui partagent des cellules ; une
//     charnière et une boucle visibles dont l'une est en sursis, la boucle passant par le nœud de la charnière (une de ses
//     cellules à au plus 2 cellules de la cellule de la charnière ou, sur un gisement, de l'une des cellules du gisement :
//     la cellule du nœud d'un gisement est le centre du disque, les segments d'une boucle qui le traverse commencent à son
//     bord) ; un tronc et une empreinte visibles qui partagent des cellules. Une charnière et une boucle observées toutes
//     deux ne se contredisent pas (un nœud peut séparer des gisements et être sur un cycle) : comptées à part ;
//   - événements par minute, par poids.
// Les fins sont lues dans les événements (durée = dernière observation − naissance).

import { avancer } from '../src/logique/monde.js';
import { lireStructures, parametresStructures, PARAMETRES, TYPES } from '../src/logique/structures/index.js';
import { creerTravail } from '../src/logique/structures/travail.js';
import { preparer } from '../src/logique/structures/installation.js';
import { extraire } from '../src/logique/structures/extraction.js';
import { NE } from '../src/logique/structures/etat.js';
import { sceneJeu, sceneObstacle } from '../tests/aides-structures.mjs';
import { pathToFileURL } from 'node:url';

/**
 * Relevé des retours dans la lecture stricte (R3, cahier du jalon 2, § 0.2) : un nom repris moins de `nouvelleVie`
 * secondes après sa sortie de la liste visible est un retour, qu'il revienne de sa mémoire latente ou après sa fin (nom
 * réservé) ; repris plus tard, c'est une vie neuve. L'absence est le temps passé hors de la liste : du tic de la dernière
 * passe où le nom était visible à celui où il l'est de nouveau, moins une passe. `passe(tic, visibles)` reçoit à chaque
 * passe la liste visible ({ id, type }) ; `bilan()` rend, par type, { vies, retours, parVie }.
 */
export function releveRetours({ dt = 0.1, nouvelleVie = 30 } = {}) {
  const noms = new Map(), parType = {};
  let ticPrec = -1;
  const compte = type => parType[type] || (parType[type] = { vies: 0, retours: 0, parVie: 0 });
  return {
    passe(tic, visibles) {
      const pas = ticPrec < 0 ? 0 : tic - ticPrec;
      for (const s of visibles) {
        const v = noms.get(s.id), c = compte(s.type);
        if (!v) { noms.set(s.id, { dernier: tic }); c.vies++; continue; }
        if (v.dernier !== ticPrec) {
          const absence = (tic - v.dernier - pas) * dt;
          if (absence < nouvelleVie) c.retours++; else c.vies++;
        }
        v.dernier = tic;
      }
      ticPrec = tic;
    },
    bilan() { for (const t in parType) { const c = parType[t]; c.parVie = c.vies ? c.retours / c.vies : 0; } return parType; },
  };
}

const principal = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
const args = principal ? process.argv.slice(2) : [], o = { scene: 'jeu', graines: [7, 8, 9, 10, 11], secondes: 600, bruit: 0, debut: 30, param: {} };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--scene') o.scene = args[++a];
  else if (v === '--graines') o.graines = args[++a].split(',').map(Number);
  else if (v === '--secondes') o.secondes = Number(args[++a]);
  else if (v === '--bruit') o.bruit = Number(args[++a]);
  else if (v === '--debut') o.debut = Number(args[++a]);
  else if (v === '--param') { const [k, x] = args[++a].split('='); o.param[k] = Number(x); }
  else throw new Error(`option inconnue ${v}`);
}
const BASE = { seuilBas: o.param.seuilHaut ?? PARAMETRES.seuilHaut[0], fermeture: 0, pelage: 0, eperon: 0, brinIsole: 0, fusion: -1 };
const DELAI = 200, RECOUVRE = 0.3, NOUVELLE_VIE = 30, iType = nom => TYPES.findIndex(t => t.nom === nom);

// persistance du squelette entre deux passes, dans les deux sens (à une cellule près)
function persistance(N, L) {
  const avant = new Uint8Array(N), apres = new Uint8Array(N), lAvant = new Int32Array(N); let nAvant = 0;
  const pres = (bm, q) => { if (bm[q]) return true; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (bm[q + dy * L + dx]) return true; return false; };
  return {
    s: { av: 0, ar: 0, n: 0 },
    pas(K, nK, compter) {
      for (let a = 0; a < nK; a++) apres[K[a]] = 1;
      if (compter && nAvant && nK) {
        let f = 0, b = 0; for (let a = 0; a < nK; a++) if (pres(avant, K[a])) f++; for (let a = 0; a < nAvant; a++) if (pres(apres, lAvant[a])) b++;
        this.s.av += f / nK; this.s.ar += b / nAvant; this.s.n++;
      }
      for (let a = 0; a < nAvant; a++) avant[lAvant[a]] = 0;
      for (let a = 0; a < nK; a++) { avant[K[a]] = 1; lAvant[a] = K[a]; apres[K[a]] = 0; } nAvant = nK;
    },
  };
}

function jouer(graine) {
  const scene = o.scene === 'obstacle' ? sceneObstacle : sceneJeu;
  const { monde, org, joueur } = scene({ graine, bruitLongueur: o.bruit, regles: { structures: o.param } });
  const X = monde.travail.structures, Xb = creerTravail(monde, parametresStructures({ ...o.param, ...BASE }));
  const orgB = { id: org.id, P: org.P, etat: org.etat, structEtat: new Float64Array(NE) }, mvB = new Uint8Array(monde.N);
  const pR = persistance(monde.N, monde.L), pB = persistance(monde.N, monde.L);
  const st = TYPES.map(() => ({ annoncees: 0, fins: 0, courtes: 0, vies: 0, renaissances: 0, sorties: 0, retours: 0, absences: [], affiche: 0, sursis: 0, noms: 0, nomsCourts: 0, nomsCourtsVus: 0, absencesNoms: [] }));
  const ev = [0, 0, 0, 0], recentes = [], dernieres = new Map(), vus = new Map(), sortie = [];
  const R3 = releveRetours({ dt: monde.dt });
  const marque = new Int32Array(monde.N), contra = { coupeBoucle: 0, charniereBoucle: 0, charniereBoucleObservees: 0, troncEmpreinte: 0 }; let tampon = 0;
  // cellules du gisement d'une cellule (index refait quand le nombre de gisements change), null hors des gisements
  const L = monde.L, H = monde.H, parGisement = new Map(); let nGis = -1;
  const gisementDe = q => {
    const g = monde.gisement[q]; if (!g) return null;
    const nG = monde.etat.gisements ? monde.etat.gisements.length : 0; if (nG !== nGis) { parGisement.clear(); nGis = nG; }
    let c = parGisement.get(g); if (!c) { c = []; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) c.push(i); parGisement.set(g, c); }
    return c;
  };
  let passes = 0, nN = 0, dN = 0, nPrec = -1, nb = 0;
  for (let t = 1; t <= o.secondes * 10; t++) {
    joueur.tic(); avancer(monde);
    // une mesure toutes les 10 tics ; les événements s'accumulent jusque-là : la passe de l'organisme 1 a lieu aux tics
    // ≡ 1 (mod 10) depuis la tâche 6 du lot 0b, et ses événements étaient jetés avec ceux des autres tics
    if (monde.tic % 10) continue;
    const compter = monde.tic >= o.debut * 10; passes++;
    // base « seuil seul », sur le même monde, avec son propre masque (le monde n'en est pas touché)
    const mv = monde.masqueVeine; monde.masqueVeine = mvB; preparer(monde, Xb, orgB); extraire(monde, Xb); monde.masqueVeine = mv;
    pR.pas(X.K, X.nK, compter); pB.pas(Xb.K, Xb.nK, compter);
    if (compter) { if (nPrec >= 0) { dN += Math.abs(X.nN - nPrec); nN += X.nN; nb++; } nPrec = X.nN; }
    // structures visibles : sorties et retours de l'affichage
    const n = lireStructures(monde, org, sortie), ici = new Set();
    R3.passe(monde.tic, sortie);
    for (let k = 0; k < n; k++) {
      const s = sortie[k], ty = iType(s.type); ici.add(s.id); dernieres.set(s.id, Int32Array.from(s.cellules));
      if (compter) { st[ty].affiche++; if (s.manques > 0) st[ty].sursis++; }
      const v = vus.get(s.id);
      if (!v) { vus.set(s.id, { ty, dernier: passes, vu: passes, dehors: false }); continue; }
      if (v.dehors) {
        if (v.fini) {   // nom repris après la fin ; moins de 30 s d'absence de la liste : un retour (décision 8 d)
          const a = passes - v.dernier - 1, av = passes - v.vu - 1; st[ty].noms++; st[ty].absencesNoms.push(a); v.fini = false;
          if (a * 10 * monde.dt < NOUVELLE_VIE) st[ty].nomsCourts++;
          if (av * 10 * monde.dt < NOUVELLE_VIE) st[ty].nomsCourtsVus++;
        }
        else { st[ty].retours++; st[ty].absences.push(passes - v.dernier - 1); }
        v.dehors = false;
      }
      v.dernier = passes; if (s.manques === 0) v.vu = passes;
    }
    for (const [id, v] of vus) if (!ici.has(id) && !v.dehors && v.dernier === passes - 1) { v.dehors = true; st[v.ty].sorties++; }
    // contradictions affichées : pont et boucle, tronc et empreinte, visibles ensemble sur des cellules communes ; charnière
    // et boucle, l'une en sursis, la boucle passant par le nœud de la charnière (étendu à son gisement)
    if (compter) for (let k = 0; k < n; k++) {
      const p = sortie[k];
      if (p.type === 'charniere') {
        tampon++; const q = p.cellules[0], ext = gisementDe(q) || [q];
        for (const z of ext) {
          const x = z % L, y = (z / L) | 0;
          for (let yy = Math.max(0, y - 2); yy <= Math.min(H - 1, y + 2); yy++) for (let xx = Math.max(0, x - 2); xx <= Math.min(L - 1, x + 2); xx++) marque[yy * L + xx] = tampon;
        }
        for (let j = 0; j < n; j++) {
          const b = sortie[j]; if (b.type !== 'boucle') continue;
          let pres = false; for (const i of b.cellules) if (marque[i] === tampon) { pres = true; break; }
          if (!pres) continue;
          if (p.manques > 0 || b.manques > 0) { contra.coupeBoucle++; contra.charniereBoucle++; } else contra.charniereBoucleObservees++;
        }
        continue;
      }
      const autre = p.type === 'pont' ? 'boucle' : p.type === 'tronc' ? 'empreinte' : null; if (!autre) continue;
      tampon++; for (const i of p.cellules) marque[i] = tampon;
      for (let j = 0; j < n; j++) {
        const b = sortie[j]; if (b.type !== autre) continue;
        let c = 0; for (const i of b.cellules) if (marque[i] === tampon) c++;
        if (c > 0) { if (autre === 'boucle') contra.coupeBoucle++; else contra.troncEmpreinte++; }
      }
    }
    // événements : annonces, fins, renaissances
    for (const e of monde.evenements) {
      if (e.type !== 'structure') continue; ev[e.poids]++;
      if (e.genre === 'fin') {
        const ty = iType(e.structure), s = st[ty]; s.fins++; s.vies += e.duree; if (e.duree < 15) s.courtes++;
        const v = vus.get(e.id); if (v) v.fini = true;
        const cel = new Set(), c = dernieres.get(e.id) || [];
        for (const i of c) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) cel.add(i + dy * monde.L + dx);
        recentes.push({ ty, tFin: monde.tic, cel, n: c.length });
      } else if (e.genre === 'premier' || e.genre === 'naissance') {
        const ty = iType(e.structure); st[ty].annoncees++;
        const p = sortie.slice(0, n).find(s => s.id === e.id); if (!p) continue;
        for (const q of recentes) {
          if (q.ty !== ty || monde.tic - q.tFin > DELAI) continue;
          let c = 0; for (const i of p.cellules) if (q.cel.has(i)) c++;
          if (c >= RECOUVRE * Math.min(p.nCellules, q.n)) { st[ty].renaissances++; break; }
        }
      }
    }
    while (recentes.length && recentes[0].tFin < monde.tic - DELAI) recentes.shift();
    monde.evenements.length = 0;
  }
  return { r3: R3.bilan(), st, ev, contra, minutes: monde.tic * monde.dt / 60, nN: nN / nb, dN: dN / nb, pR: pR.s, pB: pB.s, cellules: org.n };
}

if (principal) {
const pc = (a, b) => (b ? `${(100 * a / b).toFixed(1)} %` : '–').padStart(8);
const med = a => { if (!a.length) return '–'; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const tot = TYPES.map(() => ({ annoncees: 0, fins: 0, courtes: 0, vies: 0, renaissances: 0, sorties: 0, retours: 0, absences: [], affiche: 0, sursis: 0, noms: 0, nomsCourts: 0, nomsCourtsVus: 0, absencesNoms: [] }));
const T = { ev: [0, 0, 0, 0], minutes: 0, nN: 0, dN: 0, pRav: 0, pRar: 0, pBav: 0, pBar: 0, n: 0, coupeBoucle: 0, charniereBoucle: 0, charniereBoucleObservees: 0, troncEmpreinte: 0 };
const R3T = {};
const params = Object.entries(o.param).map(([k, v]) => `${k}=${v}`).join(' ');
console.log(`stabilité des structures : scène ${o.scene}, bruitLongueur ${o.bruit}, ${o.secondes} s, mesures après ${o.debut} s${params ? ', ' + params : ''}`);
for (const g of o.graines) {
  const r = jouer(g);
  T.minutes += r.minutes; T.nN += r.nN; T.dN += r.dN; T.n++;
  T.pRav += r.pR.av / r.pR.n; T.pRar += r.pR.ar / r.pR.n; T.pBav += r.pB.av / r.pB.n; T.pBar += r.pB.ar / r.pB.n;
  r.ev.forEach((v, i) => { T.ev[i] += v; });
  r.st.forEach((s, i) => { const x = tot[i]; for (const k of ['annoncees', 'fins', 'courtes', 'vies', 'renaissances', 'sorties', 'retours', 'affiche', 'sursis', 'noms', 'nomsCourts', 'nomsCourtsVus']) x[k] += s[k]; x.absences.push(...s.absences); x.absencesNoms.push(...s.absencesNoms); });
  T.coupeBoucle += r.contra.coupeBoucle; T.charniereBoucle += r.contra.charniereBoucle; T.charniereBoucleObservees += r.contra.charniereBoucleObservees; T.troncEmpreinte += r.contra.troncEmpreinte;
  for (const t in r.r3) { const x = R3T[t] || (R3T[t] = { vies: 0, retours: 0 }); x.vies += r.r3[t].vies; x.retours += r.r3[t].retours; }
  const tr = r.st[iType('tronc')];
  console.log(`graine ${g} : ${r.cellules} cellules à la fin ; nœuds ${r.nN.toFixed(1)} (Δ ${r.dN.toFixed(2)} par passe) ; squelette persistant t→t+1 ${pc(r.pR.av, r.pR.n)}, t+1→t ${pc(r.pR.ar, r.pR.n)} (base seuil seul ${pc(r.pB.av, r.pB.n)}, ${pc(r.pB.ar, r.pB.n)}) ; troncs annoncés ${tr.annoncees}, retours ${tr.retours} ; événements/min ${((r.ev[1] + r.ev[2] + r.ev[3]) / r.minutes).toFixed(2)}`);
}
console.log(`\nTOTAL : ${o.graines.length} parties, ${T.minutes.toFixed(0)} min de jeu`);
console.log(`nœuds par passe ${(T.nN / T.n).toFixed(1)}, variation ${(T.dN / T.n).toFixed(2)} (${(100 * T.dN / T.nN).toFixed(1)} %) ; squelette persistant t→t+1 ${(100 * T.pRav / T.n).toFixed(2)} %, t+1→t ${(100 * T.pRar / T.n).toFixed(2)} % ; base seuil seul ${(100 * T.pBav / T.n).toFixed(2)} %, ${(100 * T.pBar / T.n).toFixed(2)} %`);
console.log('type           annoncées  finies  < 15 s   renaiss.   vie moy. | sorties retours  absence méd.  retours/vie | noms repris (absence méd.) < 30 s liste, vue | affichée sans observation');
TYPES.forEach((ty, i) => {
  const x = tot[i]; if (!x.annoncees && !x.fins) return;
  // décision 8 d : un nom repris après moins de 30 s d'absence est un retour (absence publiée ; entre parenthèses, hors de la liste)
  const rv = (x.retours + x.nomsCourtsVus) / Math.max(1, x.annoncees + x.noms - x.nomsCourtsVus);
  const rl = (x.retours + x.nomsCourts) / Math.max(1, x.annoncees + x.noms - x.nomsCourts);
  console.log(`${ty.nom.padEnd(14)} ${String(x.annoncees).padStart(9)} ${String(x.fins).padStart(7)} ${pc(x.courtes, x.fins)} ${pc(x.renaissances, x.annoncees)} ${(x.fins ? x.vies / x.fins : 0).toFixed(0).padStart(8)} s | ${String(x.sorties).padStart(7)} ${String(x.retours).padStart(7)} ${String(med(x.absences)).padStart(12)}   ${rv.toFixed(2).padStart(4)} (${rl.toFixed(2)}) | ${String(x.noms).padStart(11)} (${String(med(x.absencesNoms)).padStart(4)}) ${String(x.nomsCourts).padStart(8)}, ${String(x.nomsCourtsVus).padStart(3)} | ${pc(x.sursis, x.affiche)}`);
});
console.log(`contradictions affichées (passes × paires) : coupe (pont, charnière) et boucle ${T.coupeBoucle} (dont charnière ${T.charniereBoucle}) ; tronc et empreinte ${T.troncEmpreinte} ; pour mémoire, charnière et boucle observées toutes deux ${T.charniereBoucleObservees}`);
console.log(`événements par minute : ${(T.ev[1] / T.minutes).toFixed(2)} majeurs (poids 1), ${(T.ev[2] / T.minutes).toFixed(2)} normaux, ${(T.ev[3] / T.minutes).toFixed(2)} détails ; ${((T.ev[1] + T.ev[2] + T.ev[3]) / T.minutes).toFixed(2)} en tout`);
console.log('R3, lecture stricte (nom repris moins de 30 s après sa sortie de la liste visible) — retours / vies : ' +
  TYPES.map(t => t.nom).filter(n => R3T[n]).map(n => `${n} ${R3T[n].retours}/${R3T[n].vies} = ${(R3T[n].retours / Math.max(1, R3T[n].vies)).toFixed(2)}`).join(' ; '));
}
