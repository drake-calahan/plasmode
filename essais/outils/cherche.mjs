import { jouer, juger } from './v194.mjs';
const [,, plan, g] = process.argv, p = jouer(plan, +g), F = p.faits, l = F.toutes.filter(m => { const k = F.pas.findIndex(t => t >= m.tic - 10); return m.tuees > 0 && m.pris === 0 && k >= 0 && F.faim[k] === 1; });
console.log(JSON.stringify({ plan, g: +g, etat: F.etat, carte: p.carte, faux: juger(p).length, apres: l.map(m => [m.tic, m.tuees, F.suite[F.pas.findIndex(t => t >= m.tic)]]) }));
