// J1-14 Couverture des décisions (cahier du J1, § 3.7, § 4.7 ; B5) : observer(vue, ecran) rend ce que l'écran montre ; à
// chaque ancrage (départ, intentionAtteinte, gisementRevele après le tic 0, remplacer, coeurRepu, coeurAffame, lieuGagne),
// chaque grandeur de la décision ouverte est présente et égale à sa valeur calculée, avec la même définition, sur ce qui
// a fait la trame (ici la description d'une trame fabriquée ; sur les parties réelles, le monde, au lot C). L'automate à
// l'écran décide sur observer seulement, comme politiqueEveil sur la trame, et joue ses décisions par gestes au contrôle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { observer } from '../src/interface/observer.js';
import { creerAutomateEcran, deciderEcran } from '../src/interface/automates/ecran.js';
import { politiqueEveil } from '../src/interface/automates/politique-eveil.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { descriptionEveil, trameEveil, goutte, segment, W, H } from './aides/eveil-trame.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

// ---------------------------------------------------------------- les valeurs attendues, tirées de la description

// La distance d'écran (§ 2.2) recalculée ici, à part de vue-ecran.js : Dijkstra, pas 5 et 7, murs et cellules étrangères
// bloquants, diagonale fermée par un coin bloquant ; en cellules.
function distanceEcran(d, x, y) {
  const N = W * H, dist = new Float64Array(N).fill(Infinity), fait = new Uint8Array(N), P = d.proprio;
  const tas = [];
  const pousser = (c, v) => { tas.push([v, c]); let k = tas.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (tas[p][0] <= tas[k][0]) break; [tas[p], tas[k]] = [tas[k], tas[p]]; k = p; } };
  const tirer = () => { const h = tas[0], fin = tas.pop(); if (tas.length) { tas[0] = fin; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = k; if (a < tas.length && tas[a][0] < tas[m][0]) m = a; if (b < tas.length && tas[b][0] < tas[m][0]) m = b; if (m === k) break; [tas[m], tas[k]] = [tas[k], tas[m]]; k = m; } } return h; };
  for (let i = 0; i < N; i++) if (P[i] === 1) { dist[i] = 0; pousser(i, 0); }
  while (tas.length) {
    const [v, c] = tirer();
    if (fait[c]) continue;
    fait[c] = 1;
    const cx = c % W, cy = (c - cx) / W;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [-1, 1], [1, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || P[ny * W + nx] > 1) continue;
      if (dx && dy && (P[cy * W + nx] > 1 || P[ny * W + cx] > 1)) continue;
      const nv = v + (dx && dy ? 7 : 5);
      if (nv < dist[ny * W + nx]) { dist[ny * W + nx] = nv; pousser(ny * W + nx, nv); }
    }
  }
  return dist[y * W + x] / 5;
}
const touche = (d, g) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4 && d.proprio[(g.y + dy) * W + g.x + dx] === 1) return true; return false; };

// Un monde d'Éveil vers le tic 700 : un bras vers F1 (atteint, tenu), la tache de F2 avec une épingle, F4 en tache, F3
// en tache riche ; une épingle sur le sol, un jeton verrouillé, le cœur affamé qui vise F1.
const CORPS = [...goutte(52, 52, 60), ...segment(55, 52, 68, 52), ...segment(55, 51, 68, 51), ...segment(55, 53, 68, 53), [67, 50], [68, 50], [69, 52], [70, 52], [69, 51], [69, 53]];
const MONDE = {
  tic: 719, corps: CORPS,
  gisements: [
    { numero: 0, x: 52, y: 52, reste: 140, resteInitial: 299, debit: 3.5, tenu: 0 },
    { numero: 1, x: 68, y: 52, reste: 181.5, resteInitial: 234, debit: 4.25, tenu: 1 },
  ],
  taches: [{ numero: 2, cx: 74, cy: 28, rayon: 8, classe: 1 }, { numero: 3, cx: 12, cy: 50, rayon: 8, classe: 2 }, { numero: 4, cx: 26, cy: 79, rayon: 8, classe: 1 }],
  epingles: [{ numero: 4, x: 74, y: 28, type: 'etendue', t0: 600 }, { numero: 5, x: 40, y: 70, type: 'etendue', t0: 640 }],
  jetons: { libres: 0, verrous: [{ fin: 760, x: -1, y: -1 }] },
  coeurs: [{ x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], repu: [true, false, false], faim: 3, cible: [66, 52] }],
  bilan: { S: { revenu: 21.4, entretien: -14.2, pertes: -3.1, echanges: 0, surplus: 4, arrondi: 0.3, ecart: 0 } },
  delie: { n: 1, x: 2.5 }, objectif: { id: 1, progres: 1, cible: 3, fin: 4800 },
  structures: [{ numero: 7, t: 'tronc', cellules: segment(56, 52, 66, 52) }],
};
const lire = o => creerLecteur().lire(trameEveil(o));
const ECRAN = { camera: null, feuille: null, question: null, loupe: null, pause: false, lentille: 0, vitesse: 1, vitesseEffective: null, ligne: null };

test('J1-14 : observer rend la forme du § 3.7 (jetons, épingles, flocons, taches, cœur, bilan, Délié, objectif, structures, ligne)', () => {
  const o = observer(lire(MONDE), { ...ECRAN, ligne: { cle: 'coeurRepu', texte: 'x' } });
  for (const k of ['tic', 'jetons', 'epingles', 'flocons', 'taches', 'coeur', 'bilan', 'delie', 'objectif', 'structures', 'ligne']) assert.ok(k in o, k);
  assert.equal(o.tic, 719);
  // (S1-1e ; forme d'avant : ['age', 'cible', 'numero', 'type', 'x', 'y']) `service`, le trait de l'épingle, null sans la règle du S1
  assert.deepEqual(Object.keys(o.epingles[0]).sort(), ['age', 'cible', 'numero', 'service', 'type', 'x', 'y']);
  for (const k of ['numero', 'x', 'y', 'reste', 'resteInitial', 'debit', 'tenu', 'distance']) assert.ok(k in o.flocons[0], k);
  for (const k of ['numero', 'cx', 'cy', 'rayon', 'classe', 'distance']) assert.ok(k in o.taches[0], k);
  for (const k of ['x', 'y', 'tresor', 'plafond', 'repu', 'affame', 'cible']) assert.ok(k in o.coeur, k);
  for (const k of ['progres', 'cible', 'resteTics']) assert.ok(k in o.objectif, k);
  assert.deepEqual(o.ligne, { cle: 'coeurRepu', texte: 'x' });
  assert.deepEqual(o.structures.map(s => [s.numero, s.nom]), [[7, 'Tronc']]);
  assert.deepEqual(o.delie, { n: 1, x: 2.5 });
  assert.deepEqual(o.objectif, { progres: 1, cible: 3, resteTics: 4800 - 719 });
});

// Chaque ancrage, ses grandeurs (§ 3.7) et leurs valeurs attendues, tirées de la description d (même définition).
function attendues(ancrage, d, g) {
  const flocon = f => ({ numero: f.numero, reste: f.reste, distance: distanceEcran(d, f.x, f.y) });
  const tache = t => ({ numero: t.numero, cx: t.cx, cy: t.cy, rayon: t.rayon ?? 8, classe: ['petite', 'moyenne', 'riche'][t.classe ?? 1], distance: distanceEcran(d, t.cx, t.cy) });
  const libres = d.jetons?.libres ?? Math.max(0, 2 - (d.epingles ?? []).length);
  switch (ancrage) {
    case 'depart': return { flocons: d.gisements.map(flocon), taches: d.taches.map(tache), libres };
    case 'intentionAtteinte': return { libres, flocons: d.gisements.map(f => f.numero), taches: d.taches.map(t => t.numero) };
    case 'gisementRevele': return {
      g: flocon(d.gisements.find(f => f.numero === g)), taches: d.taches.map(t => ({ numero: t.numero, classe: tache(t).classe, distance: tache(t).distance })),
      debits: d.gisements.filter(f => f.tenu || touche(d, f)).map(f => ({ numero: f.numero, debit: f.debit ?? 0 })),
    };
    case 'remplacer': return {
      epingles: d.epingles.map(p => {
        const f = d.gisements.find(f => (p.x - f.x) ** 2 + (p.y - f.y) ** 2 <= 4), t = d.taches.find(t => (p.x - t.cx) ** 2 + (p.y - t.cy) ** 2 <= (t.rayon ?? 8) ** 2);
        const cible = f ? { genre: 'flocon', numero: f.numero, reste: f.reste, distance: distanceEcran(d, f.x, f.y) }
          : t ? { genre: 'tache', numero: t.numero, classe: tache(t).classe, distance: tache(t).distance } : { genre: 'sol', distance: distanceEcran(d, p.x, p.y) };
        return { numero: p.numero, age: d.tic - p.t0, cible };
      }),
      finVerrou: Math.min(...(d.jetons?.verrous ?? []).map(v => v.fin).filter(f => f >= 0), Infinity),
    };
    case 'coeurAffame': return {
      surplus: d.bilan.S.surplus, debits: d.gisements.filter(f => f.tenu).map(f => ({ numero: f.numero, debit: f.debit })),
      cible: d.coeurs[0].cible ? { x: d.coeurs[0].cible[0], y: d.coeurs[0].cible[1] } : null,
    };
    default: return {};   // coeurRepu, lieuGagne : aucune grandeur
  }
}
function lues(ancrage, o, g) {
  const parNumero = n => o.flocons.find(f => f.numero === n);
  switch (ancrage) {
    case 'depart': return { flocons: o.flocons.map(f => ({ numero: f.numero, reste: f.reste, distance: f.distance })), taches: o.taches.map(t => ({ numero: t.numero, cx: t.cx, cy: t.cy, rayon: t.rayon, classe: t.classe, distance: t.distance })), libres: o.jetons.libres };
    case 'intentionAtteinte': return { libres: o.jetons.libres, flocons: o.flocons.map(f => f.numero), taches: o.taches.map(t => t.numero) };
    case 'gisementRevele': return {
      g: { numero: g, reste: parNumero(g).reste, distance: parNumero(g).distance }, taches: o.taches.map(t => ({ numero: t.numero, classe: t.classe, distance: t.distance })),
      debits: o.flocons.filter(f => f.tenu || f.touche).map(f => ({ numero: f.numero, debit: f.debit })),
    };
    case 'remplacer': return {
      epingles: o.epingles.map(p => ({ numero: p.numero, age: p.age, cible: p.cible })),
      finVerrou: o.jetons.prochainLibre < 0 ? Infinity : o.jetons.prochainLibre,
    };
    case 'coeurAffame': return { surplus: o.bilan.surplus, debits: o.flocons.filter(f => f.tenu).map(f => ({ numero: f.numero, debit: f.debit })), cible: o.coeur.cible };
    default: return {};
  }
}

test('J1-14 : à chaque ancrage, chaque grandeur de la décision ouverte est présente et égale à sa valeur calculée (trames fabriquées)', () => {
  const depart = { tic: 0, corps: goutte(52, 52), epingles: [], jetons: { libres: 2 } };
  const revele = { ...MONDE, tic: 700, gisements: [...MONDE.gisements, { numero: 2, x: 72, y: 30, reste: 481, resteInitial: 481 }], taches: MONDE.taches.slice(1) };
  const cas = [['depart', depart], ['intentionAtteinte', { ...MONDE, jetons: { libres: 1 }, epingles: [MONDE.epingles[0]] }], ['gisementRevele', revele, 2],
    ['remplacer', MONDE], ['coeurAffame', MONDE], ['coeurRepu', MONDE], ['lieuGagne', MONDE]];
  for (const [ancrage, o, g] of cas) {
    const d = descriptionEveil(o), vue = lire(o), obs = observer(vue, ECRAN);
    assert.deepEqual(lues(ancrage, obs, g), attendues(ancrage, { ...o, ...d, tic: o.tic }, g), ancrage);
  }
  // les grandeurs sont là même quand elles valent zéro : flocon sans débit, tache à distance nulle de rien
  const o = observer(lire(depart), ECRAN);
  assert.ok(o.flocons.every(f => Number.isFinite(f.debit) && typeof f.tenu === 'boolean'));
  assert.equal(o.flocons.find(f => f.numero === 0).distance, 0, 'F0 sous la goutte');
});

// ---------------------------------------------------------------- l'automate à l'écran

// Des fins de pouls où politiqueEveil a quelque chose à décider.
const FINS = [
  ['jetons libres, F1 candidat', { tic: 59, corps: goutte(52, 52), epingles: [], jetons: { libres: 2 } }],
  ['un jeton libre, F1 épinglé : la tache la plus proche', { tic: 119, corps: goutte(52, 52), epingles: [{ numero: 1, x: 68, y: 52, t0: 0, type: 'gisement' }], jetons: { libres: 1 } }],
  ['sans jeton libre : remplacer l\'épingle sur la tache par F2 (règle des 50 %)', {
    tic: 719, corps: CORPS, gisements: [...MONDE.gisements, { numero: 2, x: 72, y: 30, reste: 481, resteInitial: 481 }],
    taches: MONDE.taches.slice(1), epingles: [{ numero: 4, x: 26, y: 79, t0: 600, type: 'etendue' }, { numero: 5, x: 68, y: 52, t0: 640, type: 'gisement' }], jetons: { libres: 0 },
  }],
  ['un jeton verrouillé attend F2 : F2 compte comme épinglé', {
    tic: 779, corps: CORPS, gisements: [...MONDE.gisements, { numero: 2, x: 72, y: 30, reste: 481, resteInitial: 481 }],
    taches: MONDE.taches.slice(1), epingles: [], jetons: { libres: 1, verrous: [{ fin: 800, x: 72, y: 30, type: 'gisement' }] },
  }],
  ['hors d\'une fin de pouls : rien', { tic: 60, corps: goutte(52, 52), epingles: [], jetons: { libres: 2 } }],
];

test('J1-14 : l\'automate à l\'écran décide sur observer seulement, comme politiqueEveil sur la trame', () => {
  const distances = new Int32Array(W * H);
  for (const [nom, o] of FINS) {
    const vue = lire(o), attendu = [], decide = [];
    politiqueEveil(vue, distancesCorps(vue, distances), attendu);
    deciderEcran(observer(vue, ECRAN), decide);
    assert.deepEqual(decide, attendu, nom);
    if (!nom.startsWith('hors')) assert.ok(attendu.length > 0, `${nom} : une décision`);
  }
});

function banc(o, options = {}) {
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const soumis = [], controle = creerControle({ camera, soumettre: c => soumis.push(c) });
  const automate = creerAutomateEcran({ controle, camera, graine: 1, ...options });
  return { camera, soumis, controle, automate, jouer(etat) { const vue = lire(etat); controle.trame(vue); automate.trame(vue); return vue; } };
}

test('J1-14 : l\'automate joue ses décisions par gestes au contrôle — glisser depuis le corps, question puis toucher sur l\'épingle', () => {
  // sans bruit, les commandes du contrôle sont celles de la politique
  let b = banc(null, { bruit: 0 });
  b.jouer(FINS[0][1]);
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' }, { type: 'appeler', x: 72, y: 30, typeAppel: 'etendue' }]);
  b = banc(null, { bruit: 0 });
  b.jouer(FINS[2][1]);
  assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 4, x: 72, y: 30 }], 'la question, puis l\'épingle touchée');
  assert.equal(b.controle.etat().question, null);
  // le glisser part de la cellule du corps la plus proche de la cible, au palier × 1
  assert.equal(b.camera.palier, 0);
  assert.ok(b.automate.gestes().some(g => g.genre === 'glisser'));
  // avec le bruit de ± 12 px (dans un disque, à graine), les gestes visent toujours les cibles : la commande est jouée telle quelle
  const essais = [];
  for (let graine = 1; graine <= 20; graine++) {
    const c = banc(null, { graine });
    c.jouer(FINS[0][1]);
    essais.push(c.soumis);
    for (const s of c.soumis) assert.equal(s.type, 'appeler');
  }
  const bons = essais.filter(s => s.length === 2 && s[0].typeAppel === 'gisement').length;
  assert.ok(bons >= 18, `${bons}/20 graines : deux Appels, le premier sur F1`);
  // la même graine rend les mêmes gestes
  const x = banc(null, { graine: 7 }), y = banc(null, { graine: 7 });
  x.jouer(FINS[0][1]); y.jouer(FINS[0][1]);
  assert.deepEqual(x.soumis, y.soumis);
  // hors d'une fin de pouls, aucun geste
  const z = banc(null, {});
  z.jouer(FINS[4][1]);
  assert.deepEqual([z.soumis, z.automate.gestes()], [[], []]);
});

// ---------------------------------------------------------------- les parties réelles du lot A

const FICHIERS_A = ['../src/jeu/partie.js', '../src/logique/lieux/eveil.json', process.env.J1_JOURNAL || './donnees/j1-01-g1.json'].map(f => new URL(f, import.meta.url));
// (l'arène des passages finaux, tools/arene-ecran.mjs, rejoue ces essais sur d'autres graines : J1_GRAINE et J1_JOURNAL)
const GRAINE_J1 = Number(process.env.J1_GRAINE || 1);
const manquant = FICHIERS_A.find(u => !existsSync(u));
const raison = manquant ? `les parties du lot A ne sont pas encore là (${manquant.pathname.split('/').slice(-2).join('/')} manque)` : false;

test('J1-14 : graine 1 de J1-01 — aux ancrages, les grandeurs de la décision ouverte sont présentes', { skip: raison }, async () => {
  const partie = await import(FICHIERS_A[0]);
  // (S1 § 0.4 : le journal gelé du dépôt se rejoue sans les données S1 du lieu, un journal neuf de l'arène (J1_JOURNAL) sur le lieu
  // livré ; ancienne forme : le lieu livré dans les deux cas)
  const livre = JSON.parse(readFileSync(FICHIERS_A[1], 'utf8')), lieu = process.env.J1_JOURNAL ? livre : sansS1(livre), donnees = JSON.parse(readFileSync(FICHIERS_A[2], 'utf8'));
  const journal = Array.isArray(donnees) ? donnees : donnees.journal;
  const remplacements = new Set(journal.filter(e => e.commande?.type === 'remplacer').map(e => e.tic));
  const p = partie.creerPartie(lieu, { graine: GRAINE_J1, journal }), lecteur = creerLecteur();
  const vus = new Set();
  for (let tic = 0; tic < 4800 && partie.etatPartie(p).etat === 'enCours'; tic++) {
    partie.avancerPartie(p, 1);
    for (let pris = partie.prendreTrame(p); pris; pris = partie.prendreTrame(p)) {
      const vue = lecteur.lire(pris.buffer), o = observer(vue, ECRAN), E = vue.evenements, types = new Set();
      for (let r = 0; r < 32; r++) types.add(E[4 * r]);
      const ancrages = [vue.tic === 0 && 'depart', types.has(4) && 'intentionAtteinte', vue.tic > 0 && types.has(1) && 'gisementRevele',
        remplacements.has(vue.tic) && 'remplacer', types.has(9) && 'coeurRepu', types.has(7) && 'coeurAffame', types.has(20) && 'lieuGagne'].filter(Boolean);
      for (const a of ancrages) {
        vus.add(a);
        assert.ok(Number.isInteger(o.jetons.libres) && Array.isArray(o.flocons) && Array.isArray(o.taches) && Array.isArray(o.epingles), a);
        for (const f of o.flocons) assert.ok(Number.isFinite(f.reste) && Number.isFinite(f.distance) && Number.isFinite(f.debit), `${a} : flocon ${f.numero}`);
        for (const t of o.taches) assert.ok(typeof t.classe === 'string' && Number.isFinite(t.distance), `${a} : tache ${t.numero}`);
        for (const e of o.epingles) assert.ok(Number.isFinite(e.age) && e.cible && Number.isFinite(e.cible.distance), `${a} : épingle ${e.numero}`);
        assert.ok(o.coeur && Number.isFinite(o.bilan.surplus), a);
      }
      partie.rendreTrame(p, pris.buffer);
    }
  }
  assert.ok(vus.has('depart') && vus.has('intentionAtteinte'), [...vus].join(', '));
});

test('J1-11 : l\'automate à l\'écran joue la graine 1 d\'Éveil par le contrôle (essai court ; la part de victoires passe par l\'arène)', { skip: raison }, async () => {
  const partie = await import(FICHIERS_A[0]);
  const lieu = JSON.parse(readFileSync(FICHIERS_A[1], 'utf8'));
  const p = partie.creerPartie(lieu, { graine: 1 }), lecteur = creerLecteur();
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  let appels = 0;
  const controle = creerControle({ camera, soumettre: c => { if (c.type === 'appeler') appels++; partie.soumettreJoueur(p, c); } });
  const automate = creerAutomateEcran({ controle, camera, graine: 1 });
  for (let tic = 0; tic < 2400 && partie.etatPartie(p).etat === 'enCours'; tic++) {
    partie.avancerPartie(p, 1);
    for (let pris = partie.prendreTrame(p); pris; pris = partie.prendreTrame(p)) {
      const vue = lecteur.lire(pris.buffer);
      controle.trame(vue); automate.trame(vue);
      partie.rendreTrame(p, pris.buffer);
    }
  }
  assert.ok(appels > 0, 'des Appels joués par gestes');
});
