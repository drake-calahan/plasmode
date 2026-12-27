// PLASMODE v2 — toucher « 1 bras coupé · −2 S par pouls » montre où est la part (lot T2b-15 ; réponse du directeur sur les dix-huit secondes d'une croix, décisions 237 b et 238 d du J3). La croix d'une
// rupture s'en va au bout de dix-huit secondes (ressenti.js, DUREE_RUPTURE) ; la part vit encore, et coûte. Ici, sa croix revient, au même tic, en pause aussi : celle qu'elle a encore, ses dix-huit secondes
// remises à neuf, ou une autre entre son bord et ton corps, là où la recoudre. Celle d'un Appel coupé est toujours là (fil-coupe.js) : on la montre. La vue s'y place (controle.js) si elle est hors de l'écran.
// Plusieurs parts : une à chaque toucher, la plus grosse d'abord, celles que l'écran compte (delies.js). Des lectures de la trame seule.
import { JOUEUR, CE_LARGEUR, CE_M } from './lecteur-trame.js';
import { corpsMarque, partsDe } from './route.js';
import { entreLesBords } from './fil-coupe.js';
import { PART_COUPEE, LIGNE_PART } from './textes/ressenti.js';

/** `modele` : celui du ressenti (`ruptures`, `services`) ; `min` : une part de moins de cellules ne se compte pas ; `duree` : tics d'une croix. */
export function creerMontre(modele, min, duree) {
  let faites = [];   // les croix déjà montrées, { x, y, t } : le toucher suivant passe à une autre part
  function parts(vue) {
    const relie = corpsMarque(vue), vus = new Set(), L = [];
    for (let i = 0; i < vue.N; i++) {
      if (vue.proprio[i] !== JOUEUR || relie[i] !== 0 || vus.has(i)) continue;
      const part = partsDe(vue, [i]); let masse = 0; for (const c of part) { vus.add(c); masse += vue.cellules[CE_LARGEUR * c + CE_M]; }
      if (part.length >= min) L.push({ part, masse });
    }
    return L.sort((a, b) => b.masse - a.masse || a.part[0] - b.part[0]);
  }
  // sa croix : celle du trait d'un Appel (`fixe`), celle d'une rupture encore là (`croix`), sinon où en mettre une
  function lieu(vue, { part }) {
    const dedans = c => part.includes(c);
    for (const s of modele.services) { const f = s.coupe ?? null; if (f !== null && dedans(f.bout)) return { x: Math.round(f.x), y: Math.round(f.y), fixe: true, croix: null, numero: s.numero }; }
    for (const o of modele.ruptures) if (o.coupe === true && (o.part ?? []).some(dedans)) return { x: o.x, y: o.y, fixe: false, croix: o };
    const q = entreLesBords(vue, part[0]); return { x: Math.round(q.x), y: Math.round(q.y), fixe: false, croix: null };
  }
  /** Montre la part suivante : `{ x, y }`, la cellule de sa croix ; null, aucune n'est détachée. `dite` (T2b-18) : la croix qui porte « Bras coupé » à l'écran, ou null : le joueur la voit déjà, une autre passe avant elle. */
  return (vue, dite = null) => {
    const t = vue.tic, L = parts(vue); if (L.length === 0) return null;
    for (const p of L) Object.assign(p, lieu(vue, p));
    faites = faites.filter(f => t >= f.t && t - f.t <= duree); const autre = p => dite === null || p.x !== dite.x || p.y !== dite.y; let q = L.find(p => autre(p) && !faites.some(f => f.x === p.x && f.y === p.y)); if (q === undefined) { faites = []; q = L.find(autre) ?? L[0]; }
    faites.push({ x: q.x, y: q.y, t }); for (const o of modele.ruptures) o.montree = false; modele.montree = q.fixe ? { numero: q.numero, jusqua: t + duree } : null;   // (T2b-18) « Bras coupé » va à celle que le joueur demande, dix-huit secondes : signes.js
    if (!q.fixe) {
      const o = q.croix ?? { x: q.x, y: q.y, texte: PART_COUPEE, dit: LIGNE_PART, soi: true, coupe: true }; if (q.croix === null) modele.ruptures.push(o);
      o.t0 = t; o.age = 0; o.part = q.part; o.masse = q.masse; o.montree = true;   // (croix-coupe.js) elle suit cette part, et elle seule
    }
    return { x: q.x, y: q.y };
  };
}
