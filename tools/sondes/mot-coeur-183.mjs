// Décision 183 (d) du J3 (cahier du J3, § 0.65) : ce que la carte dit du cœur qui part, Trésor non vide, est-il vrai ? Les quatre parties de Premier
// contact des joueurs neufs (13 et 14 du quatrième, 21 et 22 du cinquième), rejouées ; une mesure par pouls où ce mot se dit. « Plus rien à manger ici »,
// le mot de 181 (a), est faux quand un flocon que son corps couvre, et qui garde au moins `garni` unités, est à `pres` cellules du cœur ou moins. « Peu
// de sucre arrive ici », le mot de 183 (d), est vrai quand le sucre de la cellule du cœur est sous le seuil de la faim (coeur.js, migrerCoeurs).
//
//   nice -n 19 node tools/sondes/mot-coeur-183.mjs [--garni 30] [--pres 3]
import { pathToFileURL } from 'node:url';
import { creerCamera, poserBoite, redimensionner } from '../../src/interface/camera.js';
import { scene } from '../../src/interface/lentilles.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { lecteurDuMonde, rejouerNeuf } from '../../tests/aides/rejeu-neuf.mjs';

export const PARTIES = [['d', 13], ['d', 14], ['e', 21], ['e', 22]];

/** Une partie : { dits, garni, peu, cas } — pouls où le mot se dit hors du Trésor vide, dont un flocon garni tout près, dont le cœur sans sucre. */
export function compterMot(joueur, graine, { garni = 30, pres = 3, fin = null } = {}) {
  let lire = null, camera = null; const r = creerRessenti(), S = { joueur, graine, dits: 0, garni: 0, peu: 0, cas: [] };
  rejouerNeuf(graine, { joueur, fin, suivre(m) {
    if (m.tic % 60 !== 0) return;   // la faim vient de se compter (tic ≡ 59)
    const org = m.organismes[1]; if (!org) return;
    lire ??= lecteurDuMonde(m); const v = lire(), L = m.L; r.trame(v);
    if (camera === null) { camera = creerCamera({ largeur: v.W, hauteur: v.H }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); }
    const f = scene(v, { lentille: 0 }, camera).fleche, t = [...r.modele.coeurs.map(c => c.texte), ...(f !== null && f.trait ? [f.texte] : [])];
    if (t.length === 0 || t.some(x => /a faim/.test(x.replaceAll('\u00a0', ' ')))) return;
    const c = org.etat.coeurs[0].cellule, F = new Map();
    for (let i = 0; i < m.gisement.length; i++) {
      const n = m.gisement[i]; if (n === 0) continue;
      const q = F.get(n) ?? { reste: 0, d: 1e9, moi: 0 }; F.set(n, q);
      q.reste += m.reserve[0][i]; q.moi += m.proprio[i] === 1 ? 1 : 0;
      q.d = Math.min(q.d, Math.max(Math.abs(i % L - c % L), Math.abs(((i / L) | 0) - ((c / L) | 0))));
    }
    const pris = [...F.values()].filter(q => q.moi > 0 && q.d <= pres && q.reste >= garni);
    S.dits++; if (m.phi[0][c] - org.P.phiCoeur[0] < org.P.faimCoeur) S.peu++;
    if (pris.length > 0) { S.garni++; S.cas.push([v.tic, Math.round(Math.max(...pris.map(q => q.reste)))]); }
  } });
  return S;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opt = (nom, defaut) => { const a = process.argv.indexOf('--' + nom); return a >= 0 ? Number(process.argv[a + 1]) : defaut; };
  const heure = t => `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')}`, T = { dits: 0, garni: 0, peu: 0 };
  for (const [joueur, graine] of PARTIES) {
    const s = compterMot(joueur, graine, { garni: opt('garni', 30), pres: opt('pres', 3) }); for (const k of Object.keys(T)) T[k] += s[k];
    console.log(`graine ${graine} : ${s.dits} pouls dits, ${s.garni} avec un flocon garni tout près, ${s.peu} avec un cœur sans sucre ; ${s.cas.map(([t, q]) => `${heure(t)} (${q})`).join(' ')}`);
  }
  console.log(`total : « Plus rien à manger ici » faux ${T.garni} pouls sur ${T.dits} ; « Peu de sucre arrive ici » vrai ${T.peu} sur ${T.dits}`);
}
