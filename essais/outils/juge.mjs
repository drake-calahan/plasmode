// juge.mjs <plan> <graine> : la règle de 211 (d) contre celle d'avant, une graine ; une ligne JSON par partie. « avant », « ailleurs » et « tic » ne se jouent que là où la règle a changé quelque chose
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [plan, graine] = process.argv.slice(2), g = +graine, dire = o => console.log(JSON.stringify(o));
const sonde = d => import(pathToFileURL(resolve(d, 'tools/sondes/poussee-211.mjs')).href);
const N = await sonde('.');
if (plan.startsWith('copies:')) dire(await N.copies(plan.slice(7), g));
else {
  const V = await sonde('../base'), r = N.partie(plan, g); dire(r);
  if (r.tours > 0 || r.refaits > 0) dire({ ...V.partie(plan, g), mode: 'avant' });
  if (r.tours > 0) { dire(N.partie(plan, g, { mode: 'ailleurs' })); dire(N.partie(plan, g, { mode: 'tic' })); }
}
