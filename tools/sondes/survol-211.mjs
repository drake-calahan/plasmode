// Décision 211 (a) du cahier du J3 (§ 0.93), critères 211-1 et 211-2 (docs/v2/s1/lot-t2b-1d.md ; sa fumée : tests/sondes-t2b1d.test.mjs) : à la souris, le trait paraît-il si et seulement si le
// clic au même point, à la même trame, pose un Appel, et le même ?
//
//   nice -n 19 node tools/sondes/survol-211.mjs points [<a-b>] [--lieux eveil,detour,contact,lampe] [--par 20] [--json]
//   nice -n 19 node tools/sondes/survol-211.mjs image [--images 3000] [--tours 5] [--json]
//
// - points : dans une partie qui se joue (des Appels tirés au sort, des branches qui se rétractent, un morceau délié un instant sur deux, un instant sur trois sans Appel libre), à cinq instants, vingt
//   points de l'écran au hasard : deux sur trois à dix cases au plus d'une cellule d'un corps que l'écran montre, d'une épingle ou d'un flocon, un sur trois n'importe où sur la table, murs compris. Le
//   contrôle de la page, avec les mots et les croix que la toile vient de poser : la souris y survole, deux images se font, on lit l'aperçu, qui ne change plus à la suivante ; puis elle clique, et la commande partie se joue sur une
//   jumelle de la partie. Un point sur deux, la souris attend là depuis trois trames, sans bouger. Vingt parties font 2 000 points.
// - image : ce que coûte au contrôle une image pendant que la souris court sur la table, et la même sans le trait (le lieu sans `appelDroit`) ; un tic toutes les six images, et la carte refaite quand la
//   page la referait (`refaites`, la part des images). La vraie page a aussi le corps, les panneaux et la peinture : elle se mesure à part (docs/v2/s1/lot-t2b-1d.md).
import { pathToFileURL } from 'node:url';
import { avancerPartie, copierDans, creerJumelle, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { avancer, soumettre } from '../../src/logique/monde.js';
import { creerAlea } from '../../src/logique/alea.js';
import { creerLecteur, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, GI_LIGNES, GI_LARGEUR, GI_NUMERO, GI_X, GI_Y, VIDE, PROPRIO_LIBRE, PROPRIO_MUR, PS_SOMMETS } from '../../src/interface/lecteur-trame.js';
import { apercuAppel, traitDePassage } from '../../src/interface/passage-appel.js';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { creerLentilles } from '../../src/interface/lentilles.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { disposition } from '../../src/interface/hud.js';
import { lireLieu } from '../automates/scriptes.mjs';

export const LIEUX = Object.freeze(['eveil', 'detour', 'contact', 'lampe']);
const INSTANTS = [63, 304, 1205, 2406, 3607], PAR = 20, PRES = 10, ATTEND = 3, L = 1400, H = 966, GRAINE = 211;

/** Ce que la page met devant une trame : la caméra sur la boîte du lieu, la disposition, et de quoi faire un contrôle neuf. */
function ecranDe(source, vue) {
  let n = 0, sx = 0, sy = 0, r2 = 0;
  for (let i = 0; i < vue.N; i++) if (vue.proprio[i] !== PROPRIO_MUR) { n++; sx += i % vue.W + 0.5; sy += Math.floor(i / vue.W) + 0.5; }
  const cx = sx / n, cy = sy / n;
  for (let i = 0; i < vue.N; i++) if (vue.proprio[i] !== PROPRIO_MUR) r2 = Math.max(r2, (i % vue.W + 0.5 - cx) ** 2 + (Math.floor(i / vue.W) + 0.5 - cy) ** 2);
  const d = disposition(L, H, { j2: true, u1: true }), camera = creerCamera({ largeur: vue.W, hauteur: vue.H, j2: true });
  redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx, cy, rayon: Math.sqrt(r2) + 0.5 });
  const eviter = ['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
  return { camera, d, eviter, neuf: (parti, droit = true) => creerControle({ camera, notions: source.notions, priorite: source.notions.includes('priorite'), coeurFixe: source.coeurFixe === 1, appelDroit: droit && source.appelDroit === 1, soumettre: c => parti.push(c) }) };
}
const toileNeuve = () => creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 });

/** Un point de l'écran : une fois sur trois n'importe où sur la table, sinon à PRES cases au plus d'un corps, d'une épingle ou d'un flocon. */
function tirer(vue, camera, alea, k) {
  const C = [];
  if (k % 3 !== 0) {
    const quoi = alea.entier(3);
    if (quoi === 0) for (let i = 0; i < vue.N; i++) { if (vue.proprio[i] !== PROPRIO_LIBRE && vue.proprio[i] !== PROPRIO_MUR) C.push([i % vue.W, Math.floor(i / vue.W)]); }
    if (quoi === 1) for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (vue.epingles[b + EP_NUMERO] !== VIDE) C.push([vue.epingles[b + EP_X], vue.epingles[b + EP_Y]]); }
    if (C.length === 0) for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (vue.gisements[b + GI_NUMERO] !== VIDE) C.push([vue.gisements[b + GI_X], vue.gisements[b + GI_Y]]); }
  }
  for (;;) {
    const o = C.length > 0 ? C[alea.entier(C.length)] : null, a = alea.entier(10000) / 5000 - 1, b = alea.entier(10000) / 5000 - 1;
    if (o !== null && a * a + b * b > 1) continue;
    const p = o === null ? versEcran(camera, (a + 1) * vue.W / 2, (b + 1) * vue.H / 2) : versEcran(camera, o[0] + 0.5 + PRES * a, o[1] + 0.5 + PRES * b), x = Math.round(p.x), y = Math.round(p.y);
    if (x >= 0 && y >= 0 && x < L && y < H) return { x, y };
  }
}
const nombre = P => { const n = P.indexOf(-1); return n < 0 ? P.length : n; };
const pareils = (a, b) => (a ?? []).length === b.length && b.every((x, k) => x === a[k]);

/**
 * Les points d'une partie : `{ lieu, graine, tic, x, y, attend, paraît, mot, fait, pose, faux }`. `fait` : ce que le clic a fait ('appel', 'note', 'question', ou ce qui s'est ouvert ou dit) ;
 * `pose` : l'Appel est au monde (ou 'refus' et sa raison, 'atteint' : ton corps tenait déjà la cible) ; `faux` : ce qui sépare l'aperçu du clic, null si rien.
 */
export function survoler(nom, graine, { instants = INSTANTS, par = PAR } = {}) {
  const source = lireLieu(nom), P = creerPartie(source, { graine }), J = creerJumelle(P), m = mondeDe(P), alea = creerAlea(GRAINE + 1000 * graine + LIEUX.indexOf(nom)), lecteurs = Array.from({ length: ATTEND + 1 }, () => creerLecteur());
  const ressenti = creerRessenti(), toile = toileNeuve(), points = [], o1 = m.organismes[1], libres = () => o1.etat.jetons.filter(j => j.etat === 0).length;
  let ecran = null;
  for (let k = 0; k < instants.length; k++) {
    let films = [];
    while (m.tic < instants[k]) {
      if (m.tic % 50 === 10) {
        // un Appel vers une cellule libre au hasard, tant qu'il en reste un (deux instants sur trois) ; sinon une branche à rétracter
        if (libres() > (k % 3 === 1 ? 0 : 1)) { let i; do i = alea.entier(m.N); while (m.proprio[i] !== 0); soumettreJoueur(P, { type: 'appeler', x: i % m.L, y: Math.floor(i / m.L), typeAppel: 'etendue' }); }
        else for (let n = 0; n < 6; n++) { const i = o1.liste[alea.entier(o1.n)]; soumettreJoueur(P, { type: 'rendre', x: i % m.L, y: Math.floor(i / m.L) }); }
      }
      if (m.tic === instants[k] - 8 && k % 2 === 1) {   // un morceau délié autour d'une cellule du corps, la moitié au plus
        const i = o1.liste[alea.entier(o1.n)]; let n = 0;
        for (let a = 0; a < o1.n && 2 * n < o1.n; a++) { const c = o1.liste[a]; if (Math.max(Math.abs(c % m.L - i % m.L), Math.abs(Math.floor(c / m.L) - Math.floor(i / m.L))) <= 6) { m.tDelie[c] = m.tic; n++; } }
      }
      if (avancerPartie(P, 1, { auDela: true }) === 0) return points;
      evenements(P);
      const t = prendreTrame(P); if (t === null) continue;
      const v = lecteurs[0].lire(t.buffer); ressenti.trame(v);
      if (m.tic >= instants[k] - ATTEND) films.push(t.buffer.slice(0));
      rendreTrame(P, t.buffer);
    }
    const vues = films.map((f, a) => lecteurs[a].lire(f)), der = vues.length - 1, v = vues[der];
    if (ecran === null) { ecran = ecranDe(source, v); ecran.depart = { ...ecran.camera }; }
    const { camera, eviter, neuf, depart } = ecran, options = { largeur: L, hauteur: H, u1: true, eviter, eviterRessenti: eviter, ressenti: ressenti.modele };
    for (let q = 0; q < par; q++) {
      Object.assign(camera, depart);   // (un clic peut déplacer la caméra)
      const p = tirer(v, camera, alea, points.length), attend = q % 2 === 1, parti = [], c = neuf(parti);
      let t = 1000;
      const image = w => { t += 16; c.image(t, 0.016); const s = toile.dessiner(w, c.etat(), camera, options); c.etiquettes(s.azur ?? null, s, null); };
      const pointer = (phase, bouton) => c.gestes.pointeur({ phase, id: 1, x: p.x, y: p.y, t, genre: 'souris', bouton });
      if (attend) { c.trame(vues[0]); image(vues[0]); image(vues[0]); pointer('bouge', -1); for (let a = 0; a <= der; a++) { if (a > 0) c.trame(vues[a]); image(vues[a]); } }
      else { c.trame(v); image(v); image(v); pointer('bouge', -1); image(v); }
      image(v); const e = c.etat().visee; image(v); const stable = c.etat().visee === e;   // (un mot de la carte se pose à l'image : l'aperçu le lit à la suivante, le clic vient après)
      const trait = e !== null && e.nom === 'appel' ? e.trait : null, r = { lieu: nom, graine, tic: m.tic, x: p.x, y: p.y, attend, parait: trait !== null, mot: e?.mot ?? null, limite: e?.limite === true };
      pointer('bas', 0); t += 40; pointer('haut', 0);
      const f = c.etat(), note = f.attendus.find(a => a.genre === 'appel'), but = parti.length > 0 ? parti[0] : note;
      r.fait = parti.length > 0 ? 'appel' : note !== undefined ? 'note' : f.question ? 'question' : f.loupe ? 'loupe' : f.feuille ? `feuille ${f.feuille.genre}` : f.message ? `dit ${f.message.cle}` : 'rien';
      r.pose = null; r.faux = null;
      if (but === undefined) { if (e !== null && e.nom === 'appel' && (e.trait !== null || e.appel !== null)) r.faux = 'un trait sans Appel'; else if ((r.mot === 'Remplacer quelle épingle ?') !== (r.fait === 'question')) r.faux = 'le mot de la question'; }
      else {
        copierDans(J, P); const o = J.monde.organismes[1], avant = o.etat.numeroIntention, S = new Int32Array(2 * PS_SOMMETS);
        if (parti.length === 0) Object.assign(o.etat.jetons.find(j => j.etat !== 0), { etat: 0, fin: -1 });   // (noté : son jeton est revenu)
        const type = parti.length > 0 ? but.typeAppel : e?.appel?.typeAppel ?? 'etendue'; soumettre(J.monde, { org: 1, type: 'appeler', x: but.x, y: but.y, typeAppel: type });
        J.monde.evenements.length = 0; avancer(J.monde);
        const refus = J.monde.evenements.find(a => a.type === 'refus' && a.commande === 'appeler'), pris = o.etat.intentions.find(a => a.n > avant);
        r.pose = pris !== undefined ? 'oui' : refus !== undefined ? `refus ${refus.raison}` : 'atteint';
        r.sommets = Math.abs(apercuAppel(v, but.x, but.y, S)) / 2;
        const cible = e !== null && e.nom === 'appel' && e.appel !== null && e.appel.x === but.x && e.appel.y === but.y;
        if (!cible) r.faux = 'un Appel sans aperçu';
        else if (pris !== undefined) {
          const T = traitDePassage(Int32Array.from(pris.passage), nombre(pris.passage));
          if (e.refus) r.faux = 'dit « Trop loin », posé'; else if (!pareils(e.trait, T) || !pris.passage.every((x, a) => x === S[a])) r.faux = 'un autre passage'; else r.surPlace = T.length === 0;
        } else if (e.trait !== null && !e.limite) r.faux = 'un trait, rien de posé';
        else if (e.trait === null && !e.refus && refus !== undefined && refus.raison !== 'déjà là') r.faux = 'refusé sans un mot';
      }
      if (r.faux === null && !stable) r.faux = 'l\'aperçu clignote';
      points.push(r);
    }
  }
  return points;
}
/** Le résumé, par lieu et en tout. `limite` : les points où l'écran dit « À la limite de ta portée », posés et refusés ; `loin` : « Trop loin », tous refusés ;
 * `surPlace` : posé sur ton corps, sans chemin à montrer ; `dejaLa` : ton corps tient déjà ce flocon, la règle ne pose rien et aucun trait ne paraît. */
export function resumer(P) {
  const compte = (l, f) => l.reduce((n, p) => n + (f(p) ? 1 : 0), 0), un = l => ({
    points: l.length, justes: compte(l, p => p.faux === null), traits: compte(l, p => p.parait), poses: compte(l, p => p.pose === 'oui'), limite: [compte(l, p => p.limite && p.pose === 'oui'), compte(l, p => p.limite && p.pose !== 'oui')],
    loin: [compte(l, p => p.mot === 'Trop loin' && p.pose === 'oui'), compte(l, p => p.mot === 'Trop loin' && p.pose !== 'oui')], surPlace: compte(l, p => p.surPlace === true), dejaLa: compte(l, p => p.pose === 'atteint' || p.pose === 'refus déjà là'), notes: compte(l, p => p.fait === 'note'), attend: compte(l, p => p.attend) });
  const faits = {}, faux = {}; for (const p of P) { faits[p.fait] = (faits[p.fait] ?? 0) + 1; if (p.faux !== null) faux[p.faux] = (faux[p.faux] ?? 0) + 1; }
  return { ...Object.fromEntries([...new Set(P.map(p => p.lieu))].map(n => [n, un(P.filter(p => p.lieu === n))])), tout: un(P), faits, faux };
}

/** Une image pendant que la souris court, à Premier contact : `{ avec, sans, rapport }`, en microsecondes, la médiane de `tours` tours de `images` images chacun, alternés ; `traits` : la part des images qui portent un trait ; `refaites` : celle où la carte se refait, avec et sans. */
export function couterImage({ images = 3000, tours = 5, graine = 1, tic = 1500 } = {}) {
  const source = lireLieu('contact'), P = creerPartie(source, { graine }), films = [], lecteur = creerLecteur(), ressenti = creerRessenti();
  for (const [t, x, y] of [[10, 45, 61], [10, 70, 42]]) { avancerPartie(P, t - mondeDe(P).tic); soumettreJoueur(P, { type: 'appeler', x, y, typeAppel: 'etendue' }); }
  while (mondeDe(P).tic < tic + 60) { if (avancerPartie(P, 1) === 0) break; const t = prendreTrame(P); if (t === null) continue; if (t.tic >= tic) films.push(t.buffer.slice(0)); rendreTrame(P, t.buffer); }
  const vues = films.map(f => creerLecteur().lire(f)), { camera, eviter, neuf } = ecranDe(source, vues[0]), options = { largeur: L, hauteur: H, u1: true, eviter, eviterRessenti: eviter, ressenti: ressenti.modele }, b = camera.boite;
  for (const v of vues) ressenti.trame(v);
  const bras = droit => {
    const c = neuf([], droit), toile = toileNeuve(); let t = 0, vue1 = null, version = -1;
    return n => {
      let traits = 0, refaites = 0; const t0 = performance.now();
      for (let k = 0; k < n; k++) {
        const v = vues[Math.floor(k / 6) % vues.length]; if (k % 6 === 0) c.trame(v);
        const a = 0.37 * k, r = 10 + 30 * ((k * 0.013) % 1), q = versEcran(camera, b.cx + r * Math.cos(a), b.cy + r * Math.sin(a));
        t += 16; c.gestes.pointeur({ phase: 'bouge', id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: -1 }); c.image(t, 0.016);
        const e = c.etat(); if (e.visee?.trait) traits++;
        if (v === vue1 && c.version() === version) continue;
        vue1 = v; version = c.version(); refaites++; const s = toile.dessiner(v, e, camera, options); c.etiquettes(s.azur ?? null, s, null);
      }
      return { us: 1000 * (performance.now() - t0) / n, traits, refaites };
    };
  };
  const avec = bras(true), sans = bras(false), A = [], B = [], R = [0, 0]; let traits = 0;
  avec(images); sans(images);
  for (let k = 0; k < tours; k++) { const x = avec(images), y = sans(images); A.push(x.us); B.push(y.us); traits += x.traits; R[0] += x.refaites; R[1] += y.refaites; if (y.traits !== 0) throw new Error('un trait sans la donnée du lieu'); }
  const median = l => [...l].sort((x, y) => x - y)[l.length >> 1], a1 = x => Math.round(10 * x) / 10;
  const part = n => Math.round(1000 * n / (images * tours)) / 1000;
  return { images: images * tours, traits: part(traits), refaites: R.map(part), avec: a1(median(A)), sans: a1(median(B)), rapport: Math.round(1000 * median(A) / median(B)) / 1000 };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [quoi, ...reste] = process.argv.slice(2), opt = (n, d) => { const k = reste.indexOf(`--${n}`); return k < 0 ? d : reste[k + 1]; }, json = reste.includes('--json');
  const lieux = opt('lieux', LIEUX.join(',')).split(','), [a, b] = (/^\d+-\d+$/.test(reste[0] ?? '') ? reste[0] : '1-5').split('-').map(Number), par = Number(opt('par', PAR));
  if ((quoi !== 'points' && quoi !== 'image') || lieux.some(l => !LIEUX.includes(l)) || !(a >= 1 && b >= a) || !(par >= 1)) { console.error('usage : survol-211.mjs points [<a-b>] [--lieux eveil,detour,contact,lampe] [--par 20] [--json] | image [--images 3000] [--tours 5] [--json]'); process.exit(2); }
  if (quoi === 'image') { const r = { quoi, ...couterImage({ images: Number(opt('images', 3000)), tours: Number(opt('tours', 5)) }) }; console.log(json ? JSON.stringify(r) : `la souris court : ${r.avec} µs avec le trait, ${r.sans} sans (× ${r.rapport}) ; un trait sur ${r.traits} des images, la carte refaite à ${r.refaites[0]} d'entre elles, ${r.refaites[1]} sans le trait`); process.exit(0); }
  const Q = [];
  for (const l of lieux) for (let g = a; g <= b; g++) Q.push(...survoler(l, g, { par }));
  if (json) for (const p of Q) console.log(JSON.stringify(p));
  const R = resumer(Q); (json ? console.error : console.log)(JSON.stringify(R, null, json ? 0 : 1));
  process.exit(R.tout.justes === R.tout.points ? 0 : 1);
}
