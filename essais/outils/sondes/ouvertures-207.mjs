// Sonde de la décision 196 du J3 (cahier, § 0.78) : chaque ouverture d'Azur à Premier contact, jouée contre chaque plan de joueur (plans-contact.mjs, à l'écran).
//   node tools/sondes/ouvertures-196.mjs --ouverture centre|chezElle|versToi|tirage|sans --graines 401-420 --plans vivres,trancher,assaut [--fin tic] [--lieu 3.parCellule=100 --nom +riche]
// Une ligne JSON par partie : l'issue, puis ce que fait Azur : ses premiers buts, quand chacun touche puis tient chaque flocon, l'état tous les 600 tics.
import { pathToFileURL } from 'node:url';
import { mesurerPlan } from './joueurs-207.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { vivres } from '../../src/logique/rivales/rivale.js';

const F = [[0, 22, 57], [1, 34, 36], [2, 49, 57], [3, 92, 57], [4, 68, 38], [5, 68, 76]];
/** Le flocon à neuf cellules ou moins de (x, y) (une odeur est floue), sinon l'endroit. */
export const nommer = (x, y) => { let k = null, m = 1e9; for (const [n, fx, fy] of F) { const d = Math.hypot(x - fx, y - fy); if (d < m) { m = d; k = n; } } return m <= 9 ? 'F' + k : `${x},${y}`; };

/** Le relevé d'une partie : `relever(P, ev)` à chaque tic, `r` à la fin. */
export function creerReleve() {
  const r = { buts: [], touche: [{}, {}], tient: [{}, {}], etats: [], sortie: null, merci: [], coupesA: [], coupesJ: [], morsuresA: [], reste: [] }, vus = new Set();
  return {
    r,
    relever(P, ev) {
      const m = mondeDe(P), t = m.tic, az = m.organismes[2], jo = m.organismes[1]; if (!az || !jo) return;
      for (const I of az.etat.intentions) if (!vus.has(I.n)) { vus.add(I.n); if (r.buts.length < 8) r.buts.push([nommer(I.x, I.y), t]); }
      for (const e of ev) {
        if (e.type === 'coeurAMerci') r.merci.push([e.org, t, Math.round(vivres(m, az))]);
        if (e.type === 'coupe') (e.attaquant === 1 ? r.coupesJ : r.coupesA).push(t);
        if (e.type === 'telegraphe' && e.org === 2 && e.genre === 4) r.morsuresA.push(t);
        if (e.type === 'essaiAnnonce') (r.roue ??= []).push([t, 'annonce', e.conduite]);
        if (e.type === 'essaiConduite') (r.roue ??= []).push([t, 'tient', e.conduite]);
        if (e.type === 'telegraphe' && e.org === 2) (r.actes ??= []).push([t, e.genre, nommer(e.x, e.y)]);
        if (e.type === 'essaiDouble') (r.doubles ??= []).push(t);
        if (e.type === 'relie' && e.org === 2) (r.joints ??= []).push(t);
      }
      if (t % 10 !== 0) return;
      if (t % 100 === 0) { const L = m.L, c = az.etat.coeurs?.[0] ?? null; r.reste.push([Math.round(vivres(m, az)), c === null ? null : c.cellule % L, c === null ? null : (c.cellule - c.cellule % L) / L]); }   // tous les dix secondes : ce qui lui reste à manger, et où est son cœur
      const L = m.L;
      if (r.sortie === null) for (let a = 0; a < az.n; a++) if (az.liste[a] % L < 78) { r.sortie = t; break; }
      const bits = [0, 0];
      for (const [n, fx, fy] of F) {
        const c = [0, 0]; let reste = 0;
        for (let y = fy - 2; y <= fy + 2; y++) for (let x = fx - 2; x <= fx + 2; x++) { const i = y * L + x; if (m.gisement[i] === 0) continue; const p = m.proprio[i]; if (p === 1) c[0]++; else if (p === 2) c[1]++; reste += m.reserve[0][i]; }
        for (let o = 0; o < 2; o++) { if (c[o] > 0 && r.touche[o][n] === undefined) r.touche[o][n] = t; if (c[o] >= 8 && r.tient[o][n] === undefined) r.tient[o][n] = t; if (c[o] > 0 && reste > 0) bits[o] |= 1 << n; }
      }
      if (t % 600 === 0) r.etats.push([t, jo.n, bits[0].toString(2).padStart(6, '0'), az.n, bits[1].toString(2).padStart(6, '0'), Math.round(vivres(m, az))]);
    },
  };
}

export function jouer(ouverture, plan, graine, { fin = null, lieu = {}, hate = null } = {}) {
  const source = { ...lireLieu('contact'), ...lieu }, R = creerReleve();
  if (ouverture !== 'sans') source.ouverture = ouverture;
  const p = mesurerPlan(plan, graine, { fin, source, relever: R.relever, hate });
  if (p.versCoeur === undefined && p.propositions.length === 0) delete p.propositions; else p.propositions = p.propositions.map(q => [q.id, q.tic, q.suivi, q.fait]);   // (les plans qui suivent l'écran gardent ce qu'il a dit)
  delete p.refusSuivis;
  return { ouverture, ...p, ...R.r };
}
/** Le lieu changé par `texte`, « numero.champ=valeur » séparés par des virgules (les flocons), ou « breches=x0/y0/x1/y1+... » (celles de l'anneau), pour un lieu à l'essai. */
export function lieuChange(texte) {
  const l = lireLieu('contact'); if (!texte) return {};
  for (const t of texte.split(',')) {
    const [ou, v] = t.split('='), [n, champ] = ou.split('.');
    if (ou === 'breches') l.murs.anneaux[0].breches = v.split('+').map(b => { const [x0, y0, x1, y1] = b.split('/').map(Number); return { x0, y0, x1, y1 }; });
    else l.gisements.find(f => f.numero === Number(n))[champ] = Number(v);
  }
  return { gisements: l.gisements, murs: l.murs };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '401-420').split('-').map(Number), fin = lire('fin', null), lieu = lieuChange(lire('lieu', '')), nom = lire('nom', ''), roue = lire('roue', '');
  if (roue !== '') lieu.roue200 = JSON.parse(roue);   // (décision 200) les réglages d'essai : {"second":1}, {"plaies":[360,240,120],"pres":8,"suite":600}, {"lame":400}
  for (const o of lire('ouverture', 'centre,chezElle,versToi').split(',')) for (const plan of lire('plans', 'vivres,trancher,assaut').split(','))
    for (let g = a; g <= b; g++) { const r = jouer(o, plan, g, { lieu, fin: fin === null ? null : Number(fin) }); r.ouverture += nom; console.log(JSON.stringify(r)); }
}
