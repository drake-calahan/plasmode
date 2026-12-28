// Sonde de la décision 155 (e) du J3 (défaut D4 du joueur neuf de S1-1 : à Premier contact, dans l'anneau de mur, le bandeau d'Azur et
// jusqu'à sept étiquettes couvrent le combat, un flocon et les épingles ; sa fumée : tests/sondes-s1.test.mjs). Elle joue Premier
// contact sans rien changer à la partie, avec les ordres du joueur neuf de la graine 11 (« neuf » : ses gestes relevés à la page, en
// cellules) ou avec le Scripté du lieu, pose toutes les secondes l'écran de la page de 1400 × 966 (la vraie toile, sans dessin), et
// relève :
//   - tombe : les étiquettes « tombe dans N » posées ou cachées, au plus et en moyenne quand il y en a ;
//   - anneauMax : les mêmes, dont la cellule est dans l'anneau de mur du lieu, au plus par image ;
//   - empilees : les images où deux d'entre elles ou plus sont posées ;
//   - azurSur : les images où le bandeau d'Azur couvre une épingle, un flocon ou une cellule du combat, par genre.
//   nice -n 19 node tools/sondes/etiquettes-155.mjs [--joueur neuf|scripte] [--graines a-b] [--detail]
import { fileURLToPath } from 'node:url';
import { avancerPartie, creerPartie, evenements, prendreTrame, rendreTrame, republierTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../../src/interface/camera.js';
import { disposition } from '../../src/interface/hud.js';
import { creerLentilles } from '../../src/interface/lentilles.js';
import { RAYON_TETE, SOMMET_EPINGLE } from '../../src/interface/selection.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { ecranDuLieu } from '../../src/jeu/page.js';
import { CONTACT_SANS_PERTE } from '../../src/logique/trame-format.js';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';

const A = (tic, x, y) => [tic, { type: 'appeler', org: 1, x, y }], M = (tic, x, y) => [tic, { type: 'mordre', org: 1, cible: 2, x, y }];
/** Les ordres du joueur neuf à Premier contact, graine 11 (docs/v2/s1/neuf-s1-1.md, D4), aux cellules sous son doigt. */
export const ORDRES_NEUF = Object.freeze([A(0, 50, 53), A(0, 32, 34), A(300, 49, 58), A(675, 70, 42), A(825, 70, 72), M(1237, 65, 57), A(1437, 69, 76),
  A(1537, 79, 59), M(1792, 87, 55), A(1944, 91, 50), A(2036, 91, 58), A(2718, 58, 51), M(2930, 61, 58)].map(Object.freeze));

const coupe = (E, x0, y0, x1, y1) => E.x - E.l / 2 < x1 && E.x + E.l / 2 > x0 && E.y - E.h / 2 < y1 && E.y + E.h / 2 > y0;

/** L'écran de Premier contact relevé toutes les secondes : `{ joueur, graine, images, combats, tombeMax, tombeMoy, anneauMax, empilees, azur, azurSur, detail }`. */
export function mesurerEtiquettes(graine, { joueur = 'scripte', duree = null, tous = 10 } = {}) {
  const source = lireLieu('contact'), fin = duree ?? source.fin, lecteur = creerLecteur(), ressenti = creerRessenti(), d = disposition(1400, 966, { j2: true, u1: true });
  const camera = creerCamera({ largeur: source.largeur, hauteur: source.hauteur, j2: true }), b = source.murs.boiteRonde, mur = source.murs.anneaux[0];
  redimensionner(camera, 1400, 966, d.marges); poserBoite(camera, { cx: b.cx + 0.5, cy: b.cy + 0.5, rayon: b.rayon + 0.5 });
  const toile = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 });
  const detail = [];
  const relever = P => {
    const prise = prendreTrame(P);
    if (prise === null) return;
    const v = lecteur.lire(prise.buffer);
    ressenti.trame(v);
    if (v.tic % tous === 0) {
      const s = toile.dessiner(v, { lentille: 0 }, camera, { largeur: 1400, hauteur: 966, u1: true, azur: ecranDuLieu(source).azur, ressenti: ressenti.modele, eviter: [], eviterRessenti: [] });
      const posees = s.ressenti.etiquettes.filter(e => e.genre === 'tombe'), E = s.azur && !s.azur.etiquette.cachee ? s.azur.etiquette : null, ech = camera.echelle;
      let combat = false;
      if (E) for (let i = 0; i < v.N && !combat; i++) if (v.contact[i] > 0 && v.contact[i] !== CONTACT_SANS_PERTE && v.contact[i] <= 3) { const p = versEcran(camera, i % v.W, (i - i % v.W) / v.W); combat = coupe(E, p.x, p.y, p.x + ech, p.y + ech); }
      detail.push({ tic: v.tic, anneau: ressenti.modele.tombes.filter(t => Math.hypot(t.x - mur.cx, t.y - mur.cy) <= mur.rayonExterieur).length, tombes: ressenti.modele.tombes.map(t => t.texte), posees: posees.map(e => e.texte), azur: E === null ? null : { x: E.x, y: E.y },
        sur: E === null ? [] : [s.epingles.some(p => coupe(E, p.x - RAYON_TETE, p.y - SOMMET_EPINGLE, p.x + RAYON_TETE, p.y)) && 'epingle', s.flocons.some(f => coupe(E, f.x - f.r, f.y - f.r, f.x + f.r, f.y + f.r)) && 'flocon', combat && 'combat'].filter(Boolean) });
    }
    rendreTrame(P, prise.buffer); republierTrame(P);
  };
  if (joueur === 'scripte') jouerScripte('contact', { graine, source, duree: fin, suivre: relever });
  else {
    const P = creerPartie(source, { graine });
    for (let t = 0, k = 0; t < fin; t++) {
      for (; k < ORDRES_NEUF.length && ORDRES_NEUF[k][0] <= t; k++) soumettreJoueur(P, ORDRES_NEUF[k][1]);
      if (avancerPartie(P, 1) === 0) break;
      evenements(P); relever(P);
    }
  }
  const C = detail.filter(o => o.tombes.length > 0), sur = g => detail.filter(o => o.sur.includes(g)).length;
  return { joueur, graine, images: detail.length, combats: C.length, tombeMax: Math.max(0, ...C.map(o => o.tombes.length)), tombeMoy: C.length ? +(C.reduce((a, o) => a + o.tombes.length, 0) / C.length).toFixed(2) : 0,
    anneauMax: Math.max(0, ...C.map(o => o.anneau)), empilees: detail.filter(o => o.posees.length > 1).length, azur: detail.filter(o => o.azur !== null).length, azurSur: { epingle: sur('epingle'), flocon: sur('flocon'), combat: sur('combat') }, detail };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const Q = process.argv.slice(2), de = (c, x) => { const k = Q.indexOf(c); return k < 0 ? x : Q[k + 1] ?? ''; };
  const joueur = de('--joueur', 'scripte'), g = de('--graines', joueur === 'neuf' ? '11-11' : '1-4').match(/^(\d+)-(\d+)$/);
  if (!g || !['neuf', 'scripte'].includes(joueur)) { console.error('usage : node tools/sondes/etiquettes-155.mjs [--joueur neuf|scripte] [--graines a-b] [--detail]'); process.exit(2); }
  for (let graine = +g[1]; graine <= +g[2]; graine++) {
    const { detail, ...r } = mesurerEtiquettes(graine, { joueur });
    console.log(JSON.stringify(r));
    if (Q.includes('--detail')) for (const o of detail) if (o.tombes.length > 1 || o.sur.length > 0) console.log(JSON.stringify(o));
  }
}
