// J2-30 « Fantôme local » et le temps de calcul du fantôme complet de J2-31 (cahier du jalon 2, § 2.3 D, § 6.3 ; lot F).
//
//   nice -n 19 node tools/fantome-local.mjs --scene duelMiroir --graines 1-100 [--actes couper,etrangere,pousser,mordre]
//        [--marges 12,16,20] [--celluleMax 1500] [--tics 60] [--sortie fichier.json]
//   node tools/fantome-local.mjs --agreger a.json b.json ...
//   nice -n 19 node tools/fantome-local.mjs --temps [--cellules 7000] [--K 1] [--fois 3] [--part 0.65]
//
// Cas tirés (graine × acte) : l'état est celui de la scène (duelMiroir : un Appel de chaque organisme vers le centre au
// tic 0 ; contact : la scène telle quelle) au tic t = 600 + (hash32(graine) mod 1 801), un tic tiré de la graine ;
// chaque acte de la liste y est essayé : couper (ta coupe, à travers ton corps, aux 6/10 de l'axe du cœur vers ta cellule
// la plus lointaine), etrangere (la coupe étrangère sur Azur, du bord de ton corps à travers le sien), rendre (ta
// structure visible de plus grand numéro), pousser (un Appel posé vers le gisement libre le plus proche, puis la
// Poussée), mordre (la cellule d'Azur révélée la plus proche de toi), traiter (Dévorer). Un acte refusé ou sans objet
// (aucune structure, aucune cellule d'Azur révélée, trésor vide) n'est pas un cas : il est compté à part. Le fantôme
// local et le fantôme complet calculent l'addition du pouls suivant ; le cas tient si chaque terme (Revenu, Entretien,
// Pertes, Échanges, Surplus) est à 10 % près du complet, ou à 1 S près sous 10 S (seuil du critère). Règle D13 (§ 2.1) :
// la part des cas tenus, intervalle de Wilson à 95 %, 100 cas par acte portés à 240 si l'intervalle contient 0,95.
//
// --temps : la scène disque (cellules, K), 30 tics de chauffe, puis le fantôme complet sans commande et le fantôme local
// d'une coupe (aux `part` du rayon ; lancerFantome, avancerFantome jusqu'à la fin, budget illimité), chacun chronométré
// `fois` fois ; rend chaque durée, la médiane, la région du local et la charge de la machine (os.loadavg) avant et après. Les temps pris hors de la fenêtre P12 sont « sous charge » (§ 8).
import { writeFileSync, readFileSync } from 'node:fs';
import { loadavg } from 'node:os';
import { creerPartie, avancerPartie, soumettreJoueur, soumettreAutomate, mondeDe } from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, resultatFantome, annulerFantome } from '../src/jeu/fantome.js';
import { lireStructures } from '../src/logique/structures/index.js';
import { tresorMinPoussee } from '../src/logique/poussee.js';

const args = process.argv.slice(2);
const opt = (nom, defaut) => { const a = args.indexOf('--' + nom); return a >= 0 ? args[a + 1] : defaut; };
const TERMES = ['revenu', 'entretien', 'pertes', 'echanges', 'surplus'];
// le mélange entier de src/v2/reseau.js (hash32), pour tirer le tic de l'état de chaque graine
const hash32 = (i, seed) => { let h = Math.imul(i ^ seed, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE3D); h ^= h >>> 16; return h >>> 0; };

export function wilson(k, n, z = 1.959964) {
  if (n === 0) return [0, 1];
  const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, e = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [Math.max(0, c - e), Math.min(1, c + e)];
}

// un terme tient : à 10 % près du complet, ou à 1 S près quand le complet est sous 10 S
export function tient(local, complet) {
  const ac = Math.abs(complet), d = Math.abs(local - complet);
  return ac < 10 ? d <= 1 : d <= 0.1 * ac;
}

function finir(F) { for (let a = 0; a < 100000; a++) if (avancerFantome(F, 1e9).fini) return; throw new Error('fantôme sans fin'); }

function etat(scene, graine) {
  const P = creerPartie({ scene }, { graine });
  if (scene === 'duelMiroir') { soumettreJoueur(P, { type: 'appeler', x: 59, y: 59 }); soumettreAutomate(P, 2, { type: 'appeler', x: 60, y: 59 }); }
  const t = 600 + (hash32(graine, 3030) % 1801);
  avancerPartie(P, t, { auDela: true });
  return { P, t };
}

const dist2 = (L, i, j) => { const dx = i % L - j % L, dy = ((i / L) | 0) - ((j / L) | 0); return dx * dx + dy * dy; };

// la commande de l'acte sur l'état, ou null (sans objet) ; peut jouer quelques tics (pousser : l'épingle se pose)
function commandeActe(P, acte) {
  const m = mondeDe(P), L = m.L, o1 = m.organismes[1], o2 = m.organismes[2];
  if (!o1 || o1.n === 0) return null;
  const h = o1.etat.coeurs.length ? o1.etat.coeurs[0].cellule : -1;
  switch (acte) {
    case 'couper': {
      if (h < 0) return null;
      const hx = h % L, hy = (h / L) | 0;
      let f = -1, d = -1;
      for (let a = 0; a < o1.n; a++) { const i = o1.liste[a], e = dist2(L, i, h); if (e > d || (e === d && i < f)) { d = e; f = i; } }
      const fx = f % L, fy = (f / L) | 0, cx = Math.round(hx + 0.6 * (fx - hx)), cy = Math.round(hy + 0.6 * (fy - hy));
      const n = Math.hypot(fx - hx, fy - hy) || 1, px = -(fy - hy) / n, py = (fx - hx) / n;
      return { type: 'couper', x0: Math.round(cx - 6 * px), y0: Math.round(cy - 6 * py), x1: Math.round(cx + 6 * px), y1: Math.round(cy + 6 * py) };
    }
    case 'etrangere': {
      if (!o2 || o2.n === 0) return null;
      // la paire (cellule du joueur, cellule d'Azur révélée) la plus proche ; le segment part de la première et traverse
      // Azur de 6 cellules
      let a1 = -1, a2 = -1, d = Infinity;
      for (let a = 0; a < o2.n; a++) { const j = o2.liste[a]; if (!o1.revele[j]) continue; for (let b = 0; b < o1.n; b++) { const i = o1.liste[b], e = dist2(L, i, j); if (e < d) { d = e; a1 = i; a2 = j; } } }
      if (a2 < 0) return null;
      const x0 = a1 % L, y0 = (a1 / L) | 0, x2 = a2 % L, y2 = (a2 / L) | 0, n = Math.hypot(x2 - x0, y2 - y0) || 1;
      return { type: 'couper', cible: 2, x0, y0, x1: Math.round(x2 + 6 * (x2 - x0) / n), y1: Math.round(y2 + 6 * (y2 - y0) / n) };
    }
    case 'rendre': {
      const S = []; const n = lireStructures(m, o1, S);
      if (n === 0) return null;
      let s = S[0]; for (const t of S) if (t.numero > s.numero) s = t;
      return { type: 'rendre', structure: s.numero };
    }
    case 'pousser': {
      if (h < 0 || !(o1.etat.coeurs[0].tresor[0] >= tresorMinPoussee(m, 1))) return null;
      // le gisement non tenu le plus proche du cœur (son centre), ou le centre de la carte
      let x = (L / 2) | 0, y = (m.H / 2) | 0, d = Infinity;
      for (const g of m.etat.gisements) { if (!g || g.reste <= 0) continue; const i = g.y * L + g.x; if (m.proprio[i] === 1) continue; const e = dist2(L, i, h); if (e < d) { d = e; x = g.x; y = g.y; } }
      soumettreJoueur(P, { type: 'appeler', x, y });
      avancerPartie(P, 1, { auDela: true });
      const e = o1.etat.intentions.find(t => t.x === x && t.y === y);
      return e ? { type: 'pousser', epingle: e.n } : null;
    }
    case 'mordre': {
      if (!o2 || o2.n === 0) return null;
      let T = -1, d = Infinity;
      for (let a = 0; a < o2.n; a++) { const j = o2.liste[a]; if (!o1.revele[j]) continue; for (let b = 0; b < o1.n; b++) { const e = dist2(L, o1.liste[b], j); if (e < d || (e === d && j < T)) { d = e; T = j; } } }
      return T < 0 ? null : { type: 'mordre', cible: 2, x: T % L, y: (T / L) | 0 };
    }
    case 'traiter': return o2 && o2.n > 0 ? { type: 'traiter', cible: 2, acte: 'devorer' } : null;
    default: throw new Error(`acte inconnu « ${acte} »`);
  }
}

function mesurer() {
  const scene = opt('scene', 'duelMiroir'), [g0, g1] = opt('graines', '1-100').split('-').map(Number);
  const actes = opt('actes', 'couper,etrangere,pousser,mordre').split(',');
  const marges = String(opt('marges', opt('marge', 12))).split(',').map(Number);
  const celluleMax = Number(opt('celluleMax', 1500)), tics = Number(opt('tics', 60));
  const cas = [];
  for (let g = g0; g <= g1; g++) {
    for (const acte of actes) {
      const { P, t } = etat(scene, g);
      const c = commandeActe(P, acte);
      if (c === null) { cas.push({ graine: g, acte, t, sansObjet: true }); continue; }
      const F = lancerFantome(P, c, { mode: 'complet' });
      // refusé : le code que rend la poignée, ou un refus de la même commande publié au tic de l'acte (une notion fermée
      // est refusée sans organisme : org 0)
      const ev = F.jumelle.monde.evenements.find(e => e.type === 'refus' && e.commande === c.type && (e.org === 1 || e.org === 0));
      const refus = F.refus || (ev ? ev.code : 0);
      finir(F);
      const complet = { ...resultatFantome(F).addition };
      // un fantôme local par marge, sur le même état et le même complet
      const locaux = {};
      for (const marge of marges) {
        const G = lancerFantome(P, c, { mode: 'local', marge, celluleMax, tics });
        const mode = G.mode, cellules = G.regionCellules;
        finir(G);
        const local = { ...resultatFantome(G).addition };
        annulerFantome(G);
        locaux[marge] = { mode, cellules, local, tient: TERMES.every(k => tient(local[k], complet[k])) };
      }
      cas.push({ graine: g, acte, t, refus, commande: c, complet, locaux });
    }
  }
  return { scene, marges, celluleMax, tics, cas };
}

function resumer(cas) {
  const actes = [...new Set(cas.map(c => c.acte))], marges = [...new Set(cas.flatMap(c => c.locaux ? Object.keys(c.locaux) : []))], r = {};
  for (const a of actes) {
    const l = cas.filter(c => c.acte === a && !c.sansObjet && !c.refus);
    r[a] = { cas: l.length, sansObjet: cas.filter(c => c.acte === a && c.sansObjet).length, refuses: cas.filter(c => c.acte === a && c.refus).length };
    for (const m of marges) {
      const v = l.map(c => c.locaux[m]), k = v.filter(x => x.tient).length, loc = v.filter(x => x.mode === 'local');
      r[a]['marge ' + m] = { tenus: k, part: l.length ? +(k / l.length).toFixed(4) : null, wilson: wilson(k, l.length).map(x => +x.toFixed(4)),
        locaux: loc.length, complets: v.length - loc.length, cellulesMax: loc.reduce((s, x) => Math.max(s, x.cellules), 0),
        cellulesMoy: loc.length ? +(loc.reduce((s, x) => s + x.cellules, 0) / loc.length).toFixed(1) : null };
    }
  }
  return r;
}

function temps() {
  const cellules = Number(opt('cellules', 7000)), K = Number(opt('K', 1)), fois = Number(opt('fois', 3)), part = Number(opt('part', 0.65));
  const P = creerPartie({ scene: 'disque', cellules, K }, { graine: 1 });
  avancerPartie(P, 30, { auDela: true });
  const m = mondeDe(P), o = m.organismes[1], L = m.L, h = o.etat.coeurs[0].cellule, hx = h % L, hy = (h / L) | 0;
  // la coupe du fantôme local : verticale, aux `part` du rayon, à droite du cœur ; la scène disque ferme toutes les
  // notions, ouvertes ici dans la jumelle seule (copierDans ne copie pas les notions ; la partie n'est jamais jouée)
  let R = 0; for (let a = 0; a < o.n; a++) { const i = o.liste[a]; R = Math.max(R, Math.hypot(i % L - hx, ((i / L) | 0) - hy)); }
  const cx = Math.round(hx + part * R), coupe = { type: 'couper', x0: cx, y0: hy - Math.round(R), x1: cx, y1: hy + Math.round(R) };
  const F0 = lancerFantome(P, null, { mode: 'complet' }); F0.jumelle.monde.notions = null; annulerFantome(F0);
  const charge0 = loadavg()[0];
  const mesure = (commande, mode) => {
    const durees = []; let region = 0, effectif = mode, refus = 0;
    for (let f = 0; f < fois; f++) {
      const t0 = performance.now();
      const F = lancerFantome(P, commande, { mode });
      finir(F);
      durees.push(+(performance.now() - t0).toFixed(1));
      region = F.regionCellules; effectif = F.mode; refus = F.refus;
      annulerFantome(F);
    }
    const tri = [...durees].sort((a, b) => a - b);
    return { mode: effectif, region, refus, durees, mediane: tri[(tri.length - 1) >> 1] };
  };
  const complet = mesure(null, 'complet'), local = mesure(coupe, 'local');
  return { cellules, K, vivantes: o.n, fois, complet, local, charge: [charge0, loadavg()[0]].map(x => +x.toFixed(2)) };
}

if (args.includes('--agreger')) {
  const cas = args.slice(args.indexOf('--agreger') + 1).flatMap(f => JSON.parse(readFileSync(f, 'utf8')).cas);
  console.log(JSON.stringify(resumer(cas), null, 1));
} else if (args.includes('--temps')) {
  console.log(JSON.stringify(temps()));
} else {
  const r = mesurer();
  if (opt('sortie')) writeFileSync(opt('sortie'), JSON.stringify(r));
  console.log(JSON.stringify(resumer(r.cas), null, 1));
}
