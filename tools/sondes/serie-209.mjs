// essai 209 : une ligne par partie, personne ne suit l'écran ; chaque seconde : [t, cellules, [[épingle, x, y, type, distance de ton corps, sert, d'abord]], [[cœur x, y, faim, trésor, chemin jusqu'au flocon tenu ou -1]], flocons [reste, tenu]]
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { suivreEcran } from './suivre-ecran.mjs';
import { conseilCoeur } from '../../src/interface/propositions.js';
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, EP_TYPE, OR_LARGEUR, OR_SERVIE, OR_DABORD, CO_LIGNES, CO_LARGEUR, CO_X, CO_Y, CO_FAIM, CO_TRESOR, GI_LIGNES, GI_LARGEUR, GI_NUMERO, GI_RESTE, GI_TENU_RAYON, JOUEUR, VIDE } from '../../src/interface/lecteur-trame.js';
const [lieu, graines] = process.argv.slice(2), [a, b = a] = graines.split('-').map(Number);
const distance = (v, x, y) => { let d = 999; for (let i = 0; i < v.N; i++) if (v.proprio[i] === JOUEUR) { const q = Math.max(Math.abs(i % v.W - x), Math.abs(Math.floor(i / v.W) - y)); if (q < d) d = q; } return d; };
for (let g = a; g <= b; g++) {
  const S = suivreEcran(lieu, { suit: false }), l = [];
  const p = partieEcranJ2(lieu, g, { ...(lieu === 'contact' ? { decider: joueurDePlan('vivres') } : {}), suivre: S.suivre, voir: v => {
    S.voir(v); if (v.tic % 10 !== 0) return;
    const E = [], C = [], F = []; let n = 0; for (let i = 0; i < v.N; i++) if (v.proprio[i] === JOUEUR) n++;
    for (let r = 0; r < EP_LIGNES; r++) { const q = r * EP_LARGEUR; if (v.epingles[q + EP_NUMERO] === VIDE) continue; const x = v.epingles[q + EP_X], y = v.epingles[q + EP_Y]; E.push([v.epingles[q + EP_NUMERO], x, y, v.epingles[q + EP_TYPE], distance(v, x, y), v.ordres[r * OR_LARGEUR + OR_SERVIE], v.ordres[r * OR_LARGEUR + OR_DABORD]]); }
    for (let r = 0; r < CO_LIGNES; r++) { const c = r * CO_LARGEUR; if (v.coeurs[c + CO_X] < 0) continue; const q = conseilCoeur(v, r, () => false); C.push([v.coeurs[c + CO_X], v.coeurs[c + CO_Y], v.coeurs[c + CO_FAIM], Math.round(v.coeurs[c + CO_TRESOR]), q === null ? 0 : 1]); }
    for (let r = 0; r < GI_LIGNES; r++) { const q = r * GI_LARGEUR; if (v.gisements[q + GI_NUMERO] >= 0) F.push([v.gisements[q + GI_NUMERO], Math.round(v.gisements[q + GI_RESTE]), v.gisements[q + GI_TENU_RAYON] & 1]); }
    l.push([v.tic / 10, n, E, C, F]);
  } });
  console.log(JSON.stringify({ lieu, graine: g, etat: p.issue.etat, propositions: S.propositions.map(q => [q.id, q.tic, q.x, q.y]), S: l }));
}
