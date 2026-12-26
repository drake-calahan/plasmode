// (banc) tout l'état du monde à chaque tic, en un crc32 enchaîné : la même suite sur deux têtes = le même monde tic pour tic (ce que compare etat-identique.mjs)
import { crc32 } from 'node:zlib';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { joueurDePlan } from './plans-contact.mjs';
const lire = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; };
const [a, b = a] = lire('graines', '1').split('-').map(Number), plan = lire('plans', 'vivres');
const typer = (_, x) => (ArrayBuffer.isView(x) ? [x.constructor.name, ...x] : x instanceof Map ? ['Map', ...x] : x instanceof Set ? ['Set', ...x] : typeof x === 'number' && !Number.isFinite(x) ? String(x) : x);
const octets = t => new Uint8Array(t.buffer, t.byteOffset, t.byteLength);
function etat(m, h) {
  h = crc32(JSON.stringify([m.tic, m.alea.etat, m.brule, m.apporte, m.etat, m.etatJ2], typer), h);
  const lire = x => { for (const u of ArrayBuffer.isView(x) ? [x] : x) h = crc32(octets(u), h); };
  for (const c of m.champs) lire(m[c.nom]);
  for (let id = 1; id < m.organismes.length; id++) { const o = m.organismes[id]; for (const c of m.champsOrganisme) lire(o[c.nom]); lire(o.liste.subarray(0, o.n)); h = crc32(JSON.stringify([o.n, o.P, o.etat, o.etatJ2], typer), h); }
  return h;
}
for (let g = a; g <= b; g++) {
  let h = 0, n = 0, cellules = 0; const jalons = [];
  const p = partieEcranJ2('contact', g, { decider: joueurDePlan(plan), suivre: P => { const m = mondeDe(P); h = etat(m, h); n++; cellules += m.organismes[1].n; if (n % 600 === 0) jalons.push(h); } });
  console.log(JSON.stringify({ plan, graine: g, tics: n, h, cellules, jalons, issue: p.issue.etat, fin: p.issue.tic }));
}
