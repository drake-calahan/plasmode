// Décision 218 (c), critère 217-1 (lot T2b-10, docs/v2/s1/lot-t2b-10.md) : ce que l'aperçu de la Lame dit du cœur d'Azur est-il vrai dans les trois secondes ?
//   node tools/sondes/verite-218.mjs [--graines 501-600] [--plans vivres,trancher,assaut] [--pas 100] [--essais 6] [--fin 1500, un essai court]
// Toutes les dix secondes, si l'écran voit son cœur manger et qu'un Appel est libre : des traits au hasard, le milieu sur une cellule d'elle vue ou montrée, de deux à douze cases de chaque côté,
// dans huit sens, arrêtés où s'arrête la Lame (offre.js), acceptés par l'écran. L'aperçu de la vraie page en dit une phrase, sur une copie de la partie ; puis le trait se joue dans une jumelle entière,
// où Azur décide. À chacune des trois secondes d'après, la règle dit si le cœur mange (vivresDuCoeur), et si le chemin que l'aperçu dessinait est encore entier, d'un flocon qui le nourrit.
// Une ligne par partie : { plan, graine, etat, tic, l: [[tic, phrase (PHRASES_LAME), longueur du trait, mange (un signe par seconde ; « - » : son cœur est mort), le chemin dessiné est juste après une seconde (1, 0 ; −1 sans chemin)]] }.
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { avancerJumelle, copierDans, copierEtat, creerJumelle, mondeDe, prendreTrame, rendreTrame, restaurerPartie, tailleEtat } from '../../src/jeu/partie.js';
import { annulerFantome, ecrireFantome, lancerFantome } from '../../src/jeu/fantome.js';
import { soumettre } from '../../src/logique/monde.js';
import { coeurCompte, vivresDuCoeur } from '../../src/logique/traiter.js';
import { creerLecteur, JE_LIBRES, PAS_X, PAS_Y, RF_APRES, RF_LARGEUR, RF_LIGNES, RF_NUMERO, RP_COEUR, RP_MASQUE, RP_RESTE } from '../../src/interface/lecteur-trame.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { filetDit } from '../../src/interface/filet-coeur.js';
import { refusCoupe, traitALaPortee } from '../../src/interface/offre.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { pathToFileURL } from 'node:url';

const JOUEUR = 1, AZUR = 2, SECONDES = 3, SENS = 8, LONG = [2, 4, 8, 12], TIRAGES = 80, lieu = lireLieu('contact');

/** L'aperçu du trait `c`, sur une copie de la partie, comme la page le demande : la phrase, et le premier chemin qu'il dessine ({ numero, cases }), ou null. */
function apercu(P, c, lecteur) {
  const T = new ArrayBuffer(tailleEtat(P)); copierEtat(P, T); const Q = restaurerPartie(lieu, T), F = lancerFantome(Q, c, { mode: 'local' });
  while (true) { const t = prendreTrame(Q); if (!t) break; rendreTrame(Q, t.buffer); }
  ecrireFantome(Q, F); const t = prendreTrame(Q), v = lecteur.lire(t.buffer), phrase = v.repasPhrase[0]; let chemin = null;
  for (let r = 0; r < RF_LIGNES && chemin === null; r++) {
    let i = v.repasFlocons[r * RF_LARGEUR + RF_APRES]; if (i < 0) continue; const cases = [i];
    for (let q = (v.repas[i] >> RP_RESTE) & RP_MASQUE; q !== RP_COEUR && q !== 0 && cases.length < v.N; q = (v.repas[i] >> RP_RESTE) & RP_MASQUE) { i += PAS_Y[q - 1] * v.W + PAS_X[q - 1]; cases.push(i); }
    chemin = { numero: v.repasFlocons[r * RF_LARGEUR + RF_NUMERO], cases };
  }
  rendreTrame(Q, t.buffer); annulerFantome(F);
  return { phrase, chemin };
}

export function mesurer(plan, graine, { pas = 100, essais = 6, fin = null } = {}) {
  let P = null, J = null, h = graine >>> 0; const l = [], S = new Int32Array(2), lecteur = creerLecteur(), tirer = n => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) % n; };
  const juger = (v, c) => {
    const { phrase, chemin } = apercu(P, c, lecteur), coeur = coeurAzur(v); let mange = '', juste = -1;
    J ??= creerJumelle(P); copierDans(J, P); const m = J.monde; soumettre(m, { ...c, org: JOUEUR });
    for (let s = 1; s <= SECONDES; s++) {
      avancerJumelle(J, 10); const cs = m.organismes[AZUR].etat.coeurs, k = cs.findIndex((q, a) => coeurCompte(cs, a) && Math.hypot((q.cellule % m.L) - (coeur % m.L), ((q.cellule / m.L) | 0) - ((coeur / m.L) | 0)) <= 4);
      if (k < 0) { mange += '-'; continue; } vivresDuCoeur(m, m.organismes[AZUR], cs[k].cellule, S); mange += S[0] > 0 ? '1' : '0';
      if (s === 1 && chemin !== null) juste = chemin.cases.at(-1) === coeur && ((S[1] >> (chemin.numero - 1)) & 1) === 1 && chemin.cases.every(i => m.proprio[i] === AZUR) ? 1 : 0;
    }
    l.push([v.tic, phrase, +Math.hypot(c.x1 - c.x0, c.y1 - c.y0).toFixed(1), mange, juste]);
  };
  const p = partieEcranJ2('contact', graine, { duree: fin, decider: joueurDePlan(plan), suivre: q => { P = q; }, voir: v => {
    if (v.tic < 300 || v.tic % pas !== 0 || !filetDit(v) || v.jetons[JE_LIBRES] <= 0 || mondeDe(P).tic - 1 !== v.tic) return;
    const lieux = []; for (let i = 0; i < v.N; i++) if (v.proprio[i] === AZUR || (v.repas[i] & RP_MASQUE) !== 0) lieux.push(i);
    for (let k = 0, n = 0; k < TIRAGES && n < essais && lieux.length > 0; k++) {
      const i = lieux[tirer(lieux.length)], x = i % v.W, y = (i - x) / v.W, a = Math.PI * tirer(SENS) / SENS, d = LONG[tirer(LONG.length)], ux = Math.round(d * Math.cos(a)), uy = Math.round(d * Math.sin(a));
      const e = { type: 'couper', x0: x - ux, y0: y - uy, x1: x + ux, y1: y + uy, cible: AZUR }; if (Math.min(e.x0, e.y0, e.x1, e.y1) < 0 || Math.max(e.x0, e.x1) >= v.W || Math.max(e.y0, e.y1) >= v.H) continue;
      const q = traitALaPortee(v, e); if (q === null || refusCoupe(v, q) !== 0) continue;
      juger(v, { type: 'couper', x0: q.x0, y0: q.y0, x1: q.x1, y1: q.y1, cible: AZUR }); n++;
    }
  } });
  return { plan, graine, ...p.issue, l };
}
/** Combien de fois chaque phrase est vraie : « plus », il ne mange à aucune des trois secondes ; « encore », il mange à la première et à la troisième, et le chemin dessiné est juste. */
export function resumer(L) {
  const r = { resume: true, parties: L.length, plus: 0, plusVrai: 0, encore: 0, encoreVrai: 0, cheminJuste: 0, autres: {} };
  for (const { l } of L) for (const [, phrase, , mange, juste] of l) {
    if (phrase === 1) { r.plus++; if (!mange.includes('1')) r.plusVrai++; } else if (phrase === 2) { r.encore++; if (mange[0] === '1' && mange.at(-1) === '1') r.encoreVrai++; if (juste === 1) r.cheminJuste++; } else r.autres[phrase] = (r.autres[phrase] ?? 0) + 1;
  }
  return r;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501-600').split('-').map(Number), L = [];
  for (const plan of lire('plans', 'vivres,trancher,assaut').split(',')) for (let g = a; g <= b; g++) { L.push(mesurer(plan, g, { pas: +lire('pas', 100), essais: +lire('essais', 6), fin: lire('fin', null) === null ? null : +lire('fin') })); console.log(JSON.stringify(L.at(-1))); }
  console.log(JSON.stringify(resumer(L)));
}
