// essai « savoir, avant de couper, si son cœur mangera encore » (décision 217 b) : la sonde de vérité, avant tout écran. --plans, --graines
// À chaque instant relevé (toutes les 10 s dès 30 s), si l'écran dit que son cœur mange et qu'un trait de la Lame est accepté, trois traits au hasard qui traversent un bras d'elle
// (« bras » : le milieu sur elle, les deux bouts hors d'elle), celui que l'automate choisirait (« visée »), et, chez les joueurs qui coupent, leurs vraies coupes (« jouée »).
// La phrase se lit sur la trame seule ; la vérité, sur une jumelle entière (Azur y décide) où le trait est joué, puis 30 tics.
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { mondeDe, creerJumelle, copierDans, avancerJumelle, empreintePartie } from '../../src/jeu/partie.js';
import { soumettre } from '../../src/logique/monde.js';
import { empreinteMonde } from '../../src/logique/monde.js';
import { coeurCompte, vivresDuCoeur } from '../../src/logique/traiter.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { coupeQuiAffame, coupeQuiPrive } from '../../src/interface/automates/coupe-affame.js';
import { refusCoupe } from '../../src/interface/offre.js';
import { coeurAzur, distancesCorps, gisementDe } from '../../src/interface/vue-ecran.js';
import { RAISONS, PROPRIO_MUR, VI_FLOCONS, VI_RESTE, VI_COEUR, JE_LIBRES } from '../../src/interface/lecteur-trame.js';
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), duree = lire('duree', null), PAS = +lire('pas', 100), TIRES = +lire('tires', 3), T3 = 30;
const NORMALES = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]], AZUR = 2;
let hasard = 1; const tirer = n => { hasard = (Math.imul(hasard, 1103515245) + 12345) >>> 0; return (hasard >>> 8) % n; };

for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) {
  hasard = g; let P = null, J = null, D = null, fidele = 0, mesures = 0; const lignes = [], base = joueurDePlan(plan), lue = creerVueObservee(), file = [], pere = [], sortie2 = new Int32Array(2);
  let derniere = null, vus = null;
  // le corps vu de son cœur, sans les cellules ôtées : { mange (une case de flocon non vide est vue sous lui), chemin, cache (il touche une case jamais vue), somme (le S vu sous lui) }
  function lireCorps(v, coeur, ote) {
    const W = v.W, H = v.H, Q = v.proprio, org = Q[coeur]; vus ??= new Uint8Array(v.N); vus.fill(0); file.length = 0; file.push(coeur); vus[coeur] = 1;
    let cache = 0, fin = -1, somme = 0;
    const ferme = i => Q[i] !== 0 && Q[i] !== org && !ote[i];
    for (let k = 0; k < file.length; k++) {
      const i = file[k], x = i % W, y = (i - x) / W; if (v.resteSol[i] > 0 && gisementDe(v, i) >= 0) { somme += v.resteSol[i]; if (fin < 0) fin = i; }
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        const c = x + p, d = y + q, j = d * W + c; if ((p === 0 && q === 0) || c < 0 || d < 0 || c >= W || d >= H || vus[j] === 1) continue;
        if (p !== 0 && q !== 0 && (ferme(y * W + c) || ferme(d * W + x))) continue;
        if (v.revele[j] === 0 && Q[j] !== PROPRIO_MUR) { cache++; continue; }
        if (Q[j] !== org || ote[j] === 1) continue; vus[j] = 1; file.push(j); pere[j] = i;
      }
    }
    const chemin = []; if (fin >= 0) for (let i = fin; ; i = pere[i]) { chemin.push(i); if (i === coeur) break; }
    return { chemin, cache, somme, n: file.length, fin };
  }
  const nourri = m => { const o = m.organismes[AZUR], cs = o.etat.coeurs; let r = 0; for (let h = 0; h < cs.length; h++) if (coeurCompte(cs, h)) { vivresDuCoeur(m, o, cs[h].cellule, sortie2); if (sortie2[0] === 0) return 0; r |= sortie2[1]; } return r === 0 ? -1 : r; };   // les flocons ; 0 : un cœur ne mange plus ; -1 : plus de cœur
  function juger(v, c, genre) {
    const m0 = mondeDe(P), coeur = coeurAzur(v), avant = [], V = v.vivres; J ??= creerJumelle(P); copierDans(J, P); const m = J.monde;
    for (let i = 0; i < v.N; i++) if (v.proprio[i] === AZUR) avant.push(i);
    const nd = m.organismes[AZUR].n; soumettre(m, { ...c, org: 1 }); avancerJumelle(J, 1);
    const ote = new Uint8Array(v.N); let tuees = 0; for (const i of avant) if (m.proprio[i] !== AZUR) { ote[i] = 1; tuees++; }
    const a0 = coeur < 0 ? null : lireCorps(v, coeur, new Uint8Array(v.N)), l = coeur < 0 ? null : lireCorps(v, coeur, ote);
    // la phrase : 0 le cœur n'est pas vu ; 1 ne mangera plus ; 2 mangera encore, par là ; 3 peut-être
    const phrase = coeur < 0 ? 0 : ote[coeur] === 1 ? 4 : l.fin >= 0 ? 2 : l.cache > 0 ? 3 : 1;
    // la vérité : corps recomposés à chaque seconde (composerCorps, tic de reste 9) ; on lit la règle elle-même juste après, trois fois
    const f0 = nourri(m0); let jamais = 1, toujours = 1, f10 = 0, f30 = 0, chemin = -1; const lus = [];
    for (let t = 1; t <= T3; t++) {
      if (t > 1) avancerJumelle(J, 1); if (m.tic % 10 !== 0 && t !== T3) continue;   // (juste après composerCorps)
      const f = nourri(m); lus.push(f); if (f > 0) jamais = 0; else toujours = 0;
      if (lus.length === 1) { f10 = f; if (l !== null && l.chemin.length > 0) { const lab = m.corps[coeur], z = m.gisement[l.fin]; chemin = f > 0 && z > 0 && (f >> (z - 1) & 1) === 1 && l.chemin.every(i => m.proprio[i] === AZUR && (m.corps[i] === lab || m.corps[i] === 0)) ? 1 : 0; } }
      if (t === T3) f30 = f;
    }
    lignes.push([v.tic, genre, phrase, tuees, f0, jamais, toujours, f10, f30, chemin, l === null ? -1 : l.chemin.length, V[VI_RESTE], a0 === null ? -1 : Math.ceil(a0.somme), a0 === null ? -1 : a0.cache, l === null ? -1 : l.cache, l === null ? -1 : l.n, nd, avant.length, coeur, c.x0, c.y0, c.x1, c.y1]);
  }
  const mangeDit = v => v.vivres[VI_COEUR] >= 0 && v.vivres[VI_RESTE] > 0 && v.vivres[VI_FLOCONS] > 0;
  const p = partieEcranJ2('contact', g, { duree: duree === null ? null : +duree,
    decider: (o, s) => { const n = base(o, s); if (derniere !== null) for (const c of s) if (c.type === 'couper' && c.cible === AZUR && mangeDit(derniere)) juger(derniere, c, 2); return n; },
    suivre: q => { P = q; },
    voir: v => {
      derniere = v; if (v.tic < 300 || v.tic % PAS !== 50 || !mangeDit(v)) return; const W = v.W, H = v.H, Q = v.proprio, L = [];
      if (mesures++ === 0) { J ??= creerJumelle(P); copierDans(J, P); fidele = empreinteMonde(J.monde) === empreintePartie(P) ? 1 : 0; }
      for (let i = 0; i < v.N; i++) if (Q[i] === AZUR) {
        const x = i % W, y = (i - x) / W;
        for (const [nx, ny] of NORMALES) {
          const c = { type: 'couper', x0: Math.round(x - 2 * nx), y0: Math.round(y - 2 * ny), x1: Math.round(x + 2 * nx), y1: Math.round(y + 2 * ny), cible: AZUR };
          if (c.x0 < 0 || c.y0 < 0 || c.x1 < 0 || c.y1 < 0 || c.x0 >= W || c.x1 >= W || c.y0 >= H || c.y1 >= H || Q[c.y0 * W + c.x0] === AZUR || Q[c.y1 * W + c.x1] === AZUR) continue;
          const r = refusCoupe(v, c); if (r === 0 || r === RAISONS.aucunJeton) L.push(c);
        }
      }
      if (L.length === 0) return;
      const libres = v.jetons[JE_LIBRES]; if (libres <= 0) return;   // sans Appel libre, l'écran n'offre pas la Lame
      for (let k = 0; k < TIRES; k++) juger(v, L[tirer(L.length)], 1);
      const coeur = coeurAzur(v); if (coeur >= 0) { D ??= new Int32Array(v.N); distancesCorps(v, D); const r = coupeQuiAffame(v, coeur, D), c = r.coupe ?? coupeQuiPrive(v, coeur, D).coupe; if (c !== null) juger(v, c, 0); }
    } });
  console.log(JSON.stringify({ essai: 'coupe', plan, graine: g, ...p.issue, fidele, mesures, l: lignes }));
}
