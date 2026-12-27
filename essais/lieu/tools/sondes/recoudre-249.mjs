// Décision 249 b (cahier du J3, § 0.131) : un plan de joueurs-207.mjs, et le lecteur de S8 par-dessus : REACTION tics après avoir vu une croix que Relier sait recoudre (rupture, bras coupé, trou), il presse
// [Relier]. Sans Appel libre, il le presse aussi : la règle d'avant refuse (« aucun jeton »), celle de 249 b prend l'Appel d'une épingle posée sur la part. Le même joueur contre les deux dépôts : la paire.
// Le passage ouvert depuis REACTION tics, il lève son Relier, comme sa feuille l'explique. Par partie : { recousus: [[tic, libres, accepté]], … } et ce que rend mesurerPlan.
//   node recoudre-249.mjs --plans assaut,vivres --graines 3901-3910 [--sans]
import { pathToFileURL } from 'node:url';
import { soumettreJoueur } from '../../src/jeu/partie.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { couture } from '../../src/interface/couture.js';
import { JE_LIBRES, JOUEUR, EP_NUMERO, EP_LARGEUR, EP_LIGNES, OR_ORDRE, OR_TENU, OR_LARGEUR, TYPES_EPINGLE } from '../../src/interface/lecteur-trame.js';
import { REACTION } from './suivre-ecran.mjs';

const REPIT = 180;   // la même croix ne se represse pas avant trois pouls
export function creerRecoudre() {
  const r = creerRessenti(), recousus = [], vues = new Map(), ouverts = new Map(); let P = null, attend = null;
  return { recousus, partie(p) { P = p; },
    entendre(ev) { if (attend === null) return; for (const e of ev) if (e.org === JOUEUR && e.type === 'refus' && e.commande === 'appeler' && e.raison === 'aucun jeton') attend[2] = 0; attend = null; },
    voir(v) {
      r.trame(v);
      for (let k = 0; k < EP_LIGNES; k++) {
        const n = v.epingles[k * EP_LARGEUR + EP_NUMERO], b = k * OR_LARGEUR; if (!(n > 0) || v.ordres[b + OR_ORDRE] !== TYPES_EPINGLE.relier) continue;
        if (v.ordres[b + OR_TENU] !== 1) { ouverts.delete(n); continue; }
        if (!ouverts.has(n)) ouverts.set(n, v.tic); else if (v.tic - ouverts.get(n) === REACTION) soumettreJoueur(P, { type: 'rappeler', epingle: n });
      }
      if (v.tic % 10 !== 0) return;
      const croix = []; for (const q of r.modele.ruptures) if (q.soi === true) croix.push(q); for (const s of r.modele.services) if ((s.coupe ?? null) !== null) croix.push(s.coupe); for (const q of r.modele.trous ?? []) croix.push(q);
      const ici = new Set();
      for (const q of croix) {
        const x = Math.round(q.x), y = Math.round(q.y), cle = `${x >> 2} ${y >> 2}`; if (ici.has(cle) || v.proprio[y * v.W + x] === JOUEUR) continue; ici.add(cle);
        const vu = vues.get(cle); if (vu === undefined) { vues.set(cle, { t: v.tic, fait: -Infinity }); continue; }
        if (v.tic - vu.t < REACTION || v.tic - vu.fait < REPIT || attend !== null) continue;
        const c = couture(v, x, y); if (c === null || c.refus !== null) continue;
        vu.fait = v.tic; recousus.push(attend = [v.tic, v.jetons[JE_LIBRES], 1]); soumettreJoueur(P, { type: 'appeler', ordre: 'relier', x: c.a[0], y: c.a[1], x2: c.b[0], y2: c.b[1] });
      }
      for (const cle of vues.keys()) if (!ici.has(cle)) vues.delete(cle);
    } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) (async () => {   // (joueurs-207.mjs importe ce fichier : pas d'attente au premier niveau)
  const { mesurerPlan } = await import('./joueurs-207.mjs'), lire = nom => process.argv[process.argv.indexOf(`--${nom}`) + 1], [a, b = a] = lire('graines').split('-').map(Number);
  for (const plan of lire('plans').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerPlan(plan, g, { recoud: !process.argv.includes('--sans') })));
})();
