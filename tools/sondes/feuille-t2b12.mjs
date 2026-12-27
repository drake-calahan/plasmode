// Lot T2b-12, point 3 (docs/v2/s1/lot-t2b-12.md) : la part du trait qu'une feuille annonce et que cette feuille couvre, à Premier contact, aux trois tailles de la vraie page.
//   nice -n 19 node tools/sondes/feuille-t2b12.mjs <a-b> [--json] [--palier=2] [--glisse]
// --palier=2 : la carte à deux fois la taille, centrée sur ce que l'ordre vise ; --glisse : la règle de la décision 226 b (src/interface/vue-feuille.js) ; sans elle, celle d'avant (garderAuDessus).
// Une partie de l'automate à l'écran jusqu'à 1:00, 2:00, 3:00 ou 4:00 selon la graine ; puis des ordres tirés au sort, chacun à deux secondes de l'autre : deux Appels et leur Poussée, une Route, un Relier,
// le cœur envoyé ailleurs, la Lame en travers d'un bras. À chacun, à chaque taille, un contrôle neuf ouvre la feuille par le même toucher qu'un joueur, la vue finit de glisser, et le trait se lit à l'écran.
// Une ligne par feuille : { graine, tic, taille, quoi, long : le trait en px, couvert : sa part sous la feuille et sa bande, panneau : sa part sous un panneau ou un bouton, hors : sa part hors de la fenêtre,
//   epingle : la pointe ou la tête de l'épingle est couverte, glisse : de combien la vue a bougé, en px, feuille : la hauteur de la feuille, contenu : celle que ses lignes demandent }.
//   cadre : le rectangle du trait et de son épingle, tête comprise, en px (gauche, haut, droite, bas) ; grand : aucune place de la carte ne montrerait tout le trait hors de la feuille et des panneaux ;
//   retour : la feuille fermée, de combien la vue est loin de son départ, en px.
// Les hauteurs du texte sont estimées (JEU, LETTRE), sans navigateur ; la vraie page les vérifie.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { lancerFantome, ecrireFantome, annulerFantome } from '../../src/jeu/fantome.js';
import { creerAlea } from '../../src/logique/alea.js';
import * as F from '../../src/interface/lecteur-trame.js';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran, allerAuPalier, echellePalier } from '../../src/interface/camera.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { ordresDans } from '../../src/interface/trace-ordres.js';
import { TETE_EPINGLE } from '../../src/interface/selection.js';
import { disposition, modeleHud, zoneFantome } from '../../src/interface/hud.js';
import { casesBarre } from '../../src/interface/ordres.js';
import { annonce, couvrants, creerVueFeuille, resserrer, zoneCarte } from '../../src/interface/vue-feuille.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { journalDe } from './plaie-211.mjs';

export const TAILLES = Object.freeze([[1400, 966], [823, 707], [390, 844]]);
/** L'Objectif et l'Économie à leur taille vraie, `[l, h]`, lue sur la vraie page (partie 15, à 2:00) : ils grandissent avec leurs lignes, et la place de la disposition est plus petite. */
const VRAIES = { 1400: { objectif: [300, 308], economie: [375, 303] }, 823: { objectif: [262, 214], economie: [277, 231] } };
const INSTANTS = [600, 1200, 1800, 2400], PAS = 20, LETTRE = 6.6, INTERLIGNE = 17, LOIN = 25, PRES = 8;
const centre = (camera, x, y) => versEcran(camera, x + 0.5, y + 0.5);
/** La boîte du lieu, comme la page (boiteDe). */
function boite(vue) {
  let n = 0, sx = 0, sy = 0, r2 = 0; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] !== F.PROPRIO_MUR) { n++; sx += i % vue.W + 0.5; sy += Math.floor(i / vue.W) + 0.5; }
  const cx = sx / n, cy = sy / n; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] !== F.PROPRIO_MUR) r2 = Math.max(r2, (i % vue.W + 0.5 - cx) ** 2 + (Math.floor(i / vue.W) + 0.5 - cy) ** 2);
  return { cx, cy, rayon: Math.sqrt(r2) + 0.5 };
}
const lignes = (texte, l, e) => String(texte ?? '').split('\n').reduce((n, t) => n + Math.max(1, Math.ceil([...t].length * LETTRE * e / Math.max(1, l))), 0);
/** La hauteur que demande la feuille `f` (modeleHud) : son titre et ses lignes, sur deux colonnes au paysage, l'une sous l'autre au portrait ; ses boutons au portrait. */
export function hauteurContenu(f, d, bande = false) {
  const e = d.e ?? 1, l = d.places.feuille.l - 28, col = (T, w) => (T.length === 0 ? 0 : (INTERLIGNE * e + 6) + T.reduce((n, t) => n + lignes(t, w, e) * INTERLIGNE * e, 0)), nb = bande ? 0 : Math.max(f.decisions?.length ?? 0, f.decision ? 1 : 0), boutons = nb > 3 && !d.portrait ? Math.ceil(nb / 2) : nb;
  if (d.portrait) return Math.round(20 + col(f.vu, l) + (f.pourquoi.length > 0 ? 10 + col(f.pourquoi, l) : 0) + (boutons > 0 ? 10 + Math.ceil(boutons / 3) * 54 + 23 : 0));
  const w = l - (boutons > 0 ? (nb > 3 ? 240 : 110) : 0) - 28;
  return Math.round(20 + Math.max(col(f.vu, w / 3), col(f.pourquoi, 2 * w / 3), boutons > 0 ? INTERLIGNE * e + 6 + boutons * 48 + (boutons - 1) * 6 : 0));
}
const dans = (p, q) => q !== null && p.x >= q.x && p.x < q.x + q.l && p.y >= q.y && p.y < q.y + q.h;
/** Les points de la ligne brisée `T` ([[x, y], …], en px), un par px. */
function semer(T) {
  const P = []; for (let k = 1; k < T.length; k++) { const [a, b] = [T[k - 1], T[k]], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y))); for (let i = 0; i < n; i++) P.push({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }); }
  if (T.length > 0) P.push(T.at(-1)); return P;
}

/** Une partie, ses ordres tirés au sort, et chaque feuille mesurée. */
export function mesurer(graine, palier = 1, { glisse = false } = {}) {
  const source = lireLieu('contact'), fin = INSTANTS[graine % 4], { ordres } = journalDe('contact', graine, null, fin), P = creerPartie(source, { graine, journal: ordres }), m = mondeDe(P), o1 = m.organismes[1], alea = creerAlea(12000 + graine), lecteur = F.creerLecteur(), R = creerRessenti(), S = [];
  const notions = [...source.notions, ...(source.aides ?? [])], barre = casesBarre(notions); let vue = null, derniere = null;
  const tic = n => { for (let k = 0; k < n; k++) { if (avancerPartie(P, 1, { auDela: true }) === 0) return; evenements(P); const t = prendreTrame(P); if (t === null) continue; R.trame(vue = lecteur.lire(t.buffer)); derniere = t.buffer.slice(0); rendreTrame(P, t.buffer); } };
  const relire = () => { const t = prendreTrame(P); if (t === null) return vue; derniere = t.buffer.slice(0); rendreTrame(P, t.buffer); vue = lecteur.lire(derniere); R.trame(vue); return vue; };
  while (m.tic < fin && vue?.issue === undefined) { const a = m.tic; tic(1); if (m.tic === a) return S; }
  const L = m.L, xy = i => [i % L, Math.floor(i / L)];
  /** Ouvre par `geste(c, ecran)` ce qui annonce, à chaque taille ; `lire(camera, o)` : le trait et son épingle à l'écran. */
  const voir = (quoi, geste, lire, ou) => {
    for (const [l, H] of TAILLES) {
      const d = disposition(l, H, { j2: true, u1: true, barre }), q0 = VRAIES[l], vraie = (n, droite) => { const p = d.places[n], [L0, h] = q0[n]; return { x: droite ? p.x + p.l - L0 : p.x, y: p.y, l: L0, h }; }, camera = creerCamera({ largeur: vue.W, hauteur: vue.H, j2: true }); redimensionner(camera, l, H, d.marges); poserBoite(camera, boite(vue)); if (palier > 1) { const q = centre(camera, ...xy(ou)); allerAuPalier(camera, palier, q.x, q.y); camera.cible = null; camera.echelle = echellePalier(camera, palier); camera.cx = xy(ou)[0] + 0.5; camera.cy = xy(ou)[1] + 0.5; } let fantome = null, t = 1000;
      const c = creerControle({ camera, notions, actes: source.actes, priorite: true, appelDroit: source.appelDroit === 1, hauteurFeuille: () => (glisse ? NaN : d.hauteur - d.places.feuille.y), lancerFantome: k => { fantome = lancerFantome(P, { ...k }, { mode: 'complet' }); ecrireFantome(P, fantome); } });
      if (q0 !== undefined) d.vraies = { change: false, objectif: vraie('objectif', false), menace: { x: 0, y: 0, l: 0, h: 0 }, economie: vraie('economie', true) };
      const M = creerVueFeuille({ camera }); M.suivre(c.gestes);
      // ce que la page fait à chaque image (principal.js, ecran) : la feuille prend la hauteur de son contenu, puis la carte glisse
      const poser = () => { const e = c.etat(); if (glisse) resserrer(d, Infinity); const h = modeleHud({ vue, etat: e, camera, disposition: d, notions, actes: source.actes, priorite: true }), E = d.e ?? 1; if (h.fantome) d.bandeFantome = lignes(h.fantome.texte, (d.portrait ? d.places.feuille.l : d.places.puces.l) - 130 * E, E) * INTERLIGNE * E + 12;
        if (glisse) { if (h.feuille !== null && !h.question) resserrer(d, d.portrait && h.fantome ? d.bandeFantome : hauteurContenu(h.feuille, d, !!h.fantome)); M.voir(annonce({ etat: e, vue, scene: { ordres: ordresDans({}, vue, e, camera, x => 8 * x.length, E) }, services: R.modele.services, camera, d, m: h })); } return h; };
      const suite = () => { c.trame(vue); for (let k = 0; k < 90; k++) { t += 16; c.image(t, 0.016); M.image(t); if (glisse && k % 15 === 0) poser(); } };
      const p = { d, genre: d.portrait ? 'doigt' : 'souris', a: (x, y) => centre(camera, x, y),
        clic: q => { for (const phase of ['bas', 'haut']) { t += 40; c.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: p.genre, bouton: 0 }); } suite(); }, glisse: (a, b) => { const g = (phase, q) => { t += 30; c.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: p.genre, bouton: 0 }); }; g('bas', a); for (let k = 1; k <= 6; k++) g('bouge', { x: a.x + (b.x - a.x) * k / 6, y: a.y + (b.y - a.y) * k / 6 }); g('haut', b); suite(); } };
      suite(); const depart = { cx: camera.cx, cy: camera.cy };
      if (geste(c, p) === false) { S.push({ graine, tic: m.tic, taille: l, quoi, rate: c.etat().refus !== null && c.etat().refus !== undefined ? 'refusée' : c.etat().feuille?.genre ?? (c.etat().loupe ? 'loupe' : 'rien') }); continue; }
      if (fantome !== null) relire(); suite();
      const e = c.etat(), h = poser(), f = d.places.feuille, z = lire(camera, ordresDans({}, vue, e, camera, x => 8 * x.length, d.e ?? 1), e);
      if (fantome !== null && !h.fantome) S.push({ graine, tic: m.tic, taille: l, quoi, rate: 'refusée' });
      else if (z !== null) {
        const E = d.e ?? 1; let bande = null, feuille = h.feuille !== null ? { ...f } : null;
        if (h.fantome) { bande = zoneFantome(d, {}); if (d.portrait && glisse) feuille = null; else if (d.portrait && feuille !== null) { feuille.y = Math.max(f.y, bande.y + bande.h); feuille.h = Math.max(0, f.y + f.h - feuille.y); } }
        const T = semer(z.trait), B = [...z.trait, ...z.epingle], cadre = [Math.min(...B.map(q => q.x)), Math.min(...B.map(q => q.y)), Math.max(...B.map(q => q.x)), Math.max(...B.map(q => q.y))].map(Math.round), part = g => (T.length === 0 ? 0 : Math.round(1000 * T.filter(g).length / T.length) / 1000), sous = q => dans(q, feuille) || dans(q, bande), Q = d.places, coins = ['objectif', ...(h.menace || !glisse ? ['menace'] : []), 'economie', ...(d.panneaux ? [] : ['addition', 'tresor']), 'pouls', 'lentille', 'moins', 'plus', 'pause', 'vitesse', 'barre'].map(n => (d.vraies?.[n]?.h > 0 ? d.vraies[n] : Q[n])).filter(Boolean);
        S.push({ graine, tic: m.tic, taille: l, quoi, long: T.length, couvert: part(sous), panneau: part(q => !sous(q) && coins.some(r => dans(q, r))), hors: part(q => q.x < 0 || q.y < 0 || q.x >= l || q.y >= H), epingle: z.epingle.some(sous), glisse: Math.round(Math.hypot(camera.cx - depart.cx, camera.cy - depart.cy) * camera.echelle), feuille: feuille === null ? 0 : feuille.h, bande: bande === null ? 0 : Math.round(bande.h), cadre, contenu: h.feuille === null ? 0 : hauteurContenu(h.feuille, d, !!h.fantome) });
        const r = S.at(-1), Z = zoneCarte(d), caches = [...couvrants(d, h), ...coins], loge = (dx, dy) => [...z.epingle, ...T].every(q => { const p = { x: q.x + dx, y: q.y + dy }; return p.x >= Z.x0 && p.y >= Z.y0 && p.x < Z.x1 && p.y < Z.y1 && !caches.some(o => dans(p, o)); });
        r.grand = true; for (let dx = -l; dx <= l && r.grand; dx += 10) for (let dy = -H; dy <= H && r.grand; dy += 10) if (loge(dx, dy)) r.grand = false;
        if (glisse) { r.glisse226 = true; for (let k = 0; k < 6 && (c.etat().feuille || c.etat().fantome); k++) c.bouton('fermer'); suite(); r.retour = Math.round(Math.hypot(camera.cx - depart.cx, camera.cy - depart.cy) * camera.echelle); }
      }
      if (fantome !== null) { annulerFantome(fantome); ecrireFantome(P, fantome); relire(); }
    }
  };
  // ---------------------------------------------------------------- les ordres
  const corps = () => Array.from(o1.liste.subarray(0, o1.n)), pas = (a, b) => Math.hypot(a % L - b % L, Math.floor(a / L) - Math.floor(b / L));
  const libre = de => { for (let k = 0; k < 4000; k++) { const i = alea.entier(m.N); if (m.proprio[i] !== 0 || m.mur[i] !== 0) continue; const D = Math.min(...de.map(j => pas(i, j))); if (D >= PRES && D <= LOIN) return i; } return -1; };
  // une cellule derrière Azur : la ligne droite depuis la cellule du corps la plus proche en croise une
  const derriere = () => { for (let k = 0; k < 6000; k++) { const i = alea.entier(m.N); if (m.proprio[i] !== 0 || m.mur[i] !== 0) continue; let a = -1; for (const j of corps()) if (a < 0 || pas(i, j) < pas(i, a)) a = j; const D = pas(i, a); if (D < PRES || D > LOIN) continue;
    for (let q = 1; q < D; q++) if (m.proprio[Math.round(Math.floor(a / L) + (Math.floor(i / L) - Math.floor(a / L)) * q / D) * L + Math.round(a % L + (i % L - a % L) * q / D)] > 1) return i; } return -1; };
  const lever = () => { for (const e of o1.etat.intentions.slice()) soumettreJoueur(P, { type: 'rappeler', epingle: e.n }); tic(80); };
  const poser = c => { const a = o1.etat.numeroIntention; soumettreJoueur(P, c); tic(PAS); return o1.etat.intentions.find(e => e.n > a) ?? null; };
  const ouvrir = n => (c, p) => { const r = [0, 1, 2, 3, 4, 5].map(k => k * F.EP_LARGEUR).find(b => vue.epingles[b + F.EP_NUMERO] === n); if (r === undefined) return false; const x = vue.epingles[r + F.EP_X], y = vue.epingles[r + F.EP_Y];
    for (const dy of [TETE_EPINGLE, 0, TETE_EPINGLE + 5]) { const q = p.a(x, y); p.clic({ x: q.x, y: q.y - dy }); const f = c.etat().feuille; if (f?.genre === 'epingle' && f.numero === n) return true; for (let k = 0; k < 4 && (c.etat().feuille || c.etat().loupe || c.etat().question); k++) c.bouton('fermer'); } return false; };
  const bouts = (camera, x, y) => { const q = centre(camera, x, y); return [q, { x: q.x, y: q.y - TETE_EPINGLE }]; };
  const service = n => camera => { const s = R.modele.services.find(q => q.numero === n); if (s === undefined) return null; const l = [s.x0, s.y0, ...(s.detour ?? []), s.x1, s.y1], T = []; for (let k = 0; k < l.length; k += 2) T.push(centre(camera, l[k], l[k + 1])); return { trait: T, epingle: bouts(camera, s.x1, s.y1) }; };
  const chemins = (genres, e) => (camera, o) => { const T = o.chemins.filter(c => genres.includes(c.genre)); if (T.length === 0) return null; const l = T.sort((a, b) => b.n - a.n)[0]; return { trait: l.xs.map((x, k) => ({ x, y: l.ys[k] })), epingle: bouts(camera, e.x, e.y) }; };
  lever();
  for (let k = 0; k < 4; k++) { const i = k < 2 ? libre(corps()) : derriere(), dit = k < 2 ? '' : ' derrière Azur'; if (i < 0) continue; const [x, y] = xy(i), e = poser({ type: 'appeler', x, y, typeAppel: 'etendue' }); if (e === null) continue;
    voir(`appel${dit}`, ouvrir(e.n), service(e.n), i); voir(`poussee${dit}`, (c, p) => ouvrir(e.n)(c, p) && c.bouton('poussee') && c.etat().fantome !== null, service(e.n), i); lever(); }
  { const a = libre(corps()), b = a < 0 ? -1 : libre([a]); if (b >= 0) { const e = poser({ type: 'appeler', ordre: 'route', jalons: [xy(a), xy(b)] }); if (e !== null) voir('route', ouvrir(e.n), chemins(['route', 'attente'], e), b); lever(); } }
  for (let k = 0; k < 12; k++) { const C = corps(), a = C[alea.entier(C.length)], b = C[alea.entier(C.length)]; if (pas(a, b) < 10) continue; const e = poser({ type: 'appeler', ordre: 'relier', x: a % L, y: Math.floor(a / L), x2: b % L, y2: Math.floor(b / L) }); if (e === null) continue; voir('relier', ouvrir(e.n), chemins(['passage', 'ouvert', 'pousse'], e), a); lever(); break; }
  { const C = corps(), h = o1.etat.coeurs[0].cellule, loin = C.filter(i => pas(i, h) >= 8), i = loin.length > 0 ? loin[alea.entier(loin.length)] : -1;
    if (i >= 0) voir('coeur', (c, p) => { c.bouton('ordre', 'coeur'); p.clic(p.a(...xy(i))); return c.etat().fantome?.type === 'deplacerCoeur'; }, (camera, o, e) => { const a = xy(h), b = [e.fantome.x, e.fantome.y]; return { trait: [centre(camera, ...a), centre(camera, ...b)], epingle: [centre(camera, ...b)] }; }, i); }
  { const C = corps(), h = o1.etat.coeurs[0].cellule, loin = C.filter(i => pas(i, h) >= 6), i = loin.length > 0 ? loin[alea.entier(loin.length)] : -1;
    if (i >= 0) voir('lame', (c, p) => { const [x, y] = xy(i); for (const [u, v] of [[0, 4], [4, 0], [3, 3], [3, -3]]) { c.bouton('ordre', 'lame'); p.glisse(p.a(x - u, y - v), p.a(x + u, y + v)); if (c.etat().fantome?.type === 'couper') return true; } return false; }, (camera, o, e) => ({ trait: [centre(camera, e.fantome.x0, e.fantome.y0), centre(camera, e.fantome.x1, e.fantome.y1)], epingle: [] }), i); }
  return S;
}
const rang = (T, q) => { const t = [...T].sort((a, b) => a - b); return t.length === 0 ? null : t[Math.min(t.length - 1, Math.floor(q * t.length))]; };
/** Par taille et par ordre : { n, mediane, p95, max, epingles, glisse, vide : les px de feuille sans rien dedans }. */
export function resumer(L) {
  const T = {}; for (const [taille] of TAILLES) for (const quoi of ['appel', 'poussee', 'appel derrière Azur', 'poussee derrière Azur', 'route', 'relier', 'coeur', 'lame', 'tous']) {
    const l = L.filter(r => r.rate === undefined && r.taille === taille && (quoi === 'tous' || r.quoi === quoi)); if (l.length === 0) continue; const c = l.map(r => r.couvert);
    T[`${taille} ${quoi}`] = { n: l.length, mediane: rang(c, 0.5), p95: rang(c, 0.95), max: Math.max(...c), touches: l.filter(r => r.couvert > 0).length, epingles: l.filter(r => r.epingle).length, panneau: rang(l.map(r => r.panneau), 0.95), hors: rang(l.map(r => r.hors), 0.95), glisse: rang(l.map(r => r.glisse), 0.5), vide: rang(l.map(r => Math.max(0, r.feuille - r.contenu)), 0.5) };
  }
  return T;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const q = /^(\d+)-(\d+)$/.exec(process.argv[2] ?? ''); if (q === null) { console.error('usage : node tools/sondes/feuille-t2b12.mjs <a-b> [--json]'); process.exit(2); }
  const L = [], glisse = process.argv.includes('--glisse'), palier = Number(/--palier=(\d)/.exec(process.argv.join(' '))?.[1] ?? 1); for (let g = +q[1]; g <= +q[2]; g++) for (const r of mesurer(g, palier, { glisse })) { L.push(r); if (process.argv.includes('--json')) console.log(JSON.stringify(r)); }
  if (!process.argv.includes('--json')) { console.table(resumer(L)); console.log(`${L.filter(r => r.rate).length} feuilles qui ne s'ouvrent pas par ce toucher`); }
}
