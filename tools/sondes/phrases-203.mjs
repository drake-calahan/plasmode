// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-5, « pas une phrase de plus ») : combien de phrases l'écran écrit à la fois sur la carte. Un plan joue Premier
// contact, le ressenti lit chaque trame, et la vraie toile pose la scène deux fois par seconde (sans dessin) à 1400 × 966 et à 390 × 844. Une phrase : un mot posé, pas caché, du
// ressenti, de la flèche du cœur, de l'objectif, d'Azur, d'une menace ou d'une annonce. Rend par partie l'histogramme de leur nombre, aux deux tailles, et le compte par genre.
// Rien d'ici n'est propre à la décision : la même sonde se lance sur la tête d'avant.
//   node tools/sondes/phrases-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { creerCamera, poserBoite, redimensionner } from '../../src/interface/camera.js';
import { disposition } from '../../src/interface/hud.js';
import { creerLentilles } from '../../src/interface/lentilles.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { ecranDuLieu } from '../../src/jeu/page.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';

/** Une partie : { plan, graine, tailles: { '1400': { h: { n: images }, genres: { genre: images }, textes } } }. */
export function mesurerPhrases(plan, graine) {
  const source = lireLieu('contact'), b = source.murs.boiteRonde, r = creerRessenti(), azur = ecranDuLieu(source).azur;
  const T = [[1400, 966, true], [390, 844, false]].map(([l, h, u1]) => {
    const d = disposition(l, h, { j2: true, u1 }), camera = creerCamera({ largeur: source.largeur, hauteur: source.hauteur, j2: true });
    redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: b.cx + 0.5, cy: b.cy + 0.5, rayon: b.rayon + 0.5 });
    return { l, h, u1, camera, toile: creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }), n: {}, g: {} };
  });
  partieEcranJ2('contact', graine, { decider: joueurDePlan(plan), voir: v => {
    r.trame(v); if (v.tic % 5 !== 0) return;
    for (const t of T) {
      const s = t.toile.dessiner(v, { lentille: 0 }, t.camera, { largeur: t.l, hauteur: t.h, u1: t.u1, azur, ressenti: r.modele, eviter: [], eviterRessenti: [] }), G = s.ressenti.etiquettes.map(e => e.genre);
      if (s.fleche && s.fleche.texte !== '') G.push('fleche'); if (s.objectif && !s.objectif.etiquette.cachee) G.push('objectif'); if (s.azur && !s.azur.etiquette.cachee) G.push('azur');
      for (const m of s.menaces ?? []) if (m.etiquette) G.push('menace');
      t.n[G.length] = (t.n[G.length] ?? 0) + 1; for (const g of G) t.g[g] = (t.g[g] ?? 0) + 1;
    }
  } });
  return { plan, graine, tailles: Object.fromEntries(T.map(t => [t.l, { h: t.n, genres: t.g }])) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerPhrases(plan, g)));
}
