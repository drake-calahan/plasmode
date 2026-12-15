// PLASMODE v2 — diagnostic de l'essai « la coupe d'une vraie boucle est contournée » (tests/coupe.test.mjs ; arbitrage 5
// du directeur sur la correction 2 du lot A). Outil hors logique : il rejoue l'essai pour une graine dans le dépôt
// RACINE (une copie jetable d'un autre commit, par exemple), publie l'instant et la boucle choisis, les empreintes du monde
// toutes les 50 s (pour dater une divergence entre deux versions), la hausse du flux sur la route de contournement contre
// le seuil (10 % du flux coupé), la livraison, et le plus grand corps délié pendant les 30 s jouées depuis l'instantané
// (une règle du délié ne peut agir sur l'expérience que s'il y en a un). « toutes » : chaque boucle candidate du même
// instantané, au même critère.
//
//   nice -n 19 node tools/boucle-diag.mjs [RACINE] [graine] [toutes]
const R = process.argv[2] && !/^\d+$/.test(process.argv[2]) ? process.argv[2] : new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const args = process.argv.slice(R === process.argv[2] ? 3 : 2);
const graine = Number(args[0] ?? 1), TOUTES = args[1] === 'toutes';
const { avancer, soumettre, instantane, restaurer, empreinteMonde } = await import(R + '/src/logique/monde.js');
const { sceneReference, creerJoueurPrototype } = await import(R + '/src/logique/scenes.js');
const M = await import(R + '/tests/mesures.mjs');
const RAYON = 1.6, SECONDES = 30, ROUTE_MAX = 20, SEUIL = M.SEUIL;
const moyenne = (l, a, b) => { let s = 0; for (let k = a; k <= b; k++) s += l[k]; return s / (b - a + 1); };
function jouer(photo, coupe, routes) {
  const s = sceneReference({ graine }); restaurer(s.monde, photo);
  const j = creerJoueurPrototype(s.monde, s.org);
  if (coupe) { s.org.P.rayonCoupe = RAYON; soumettre(s.monde, { type: 'couper', org: s.org.id, x0: coupe.x0, y0: coupe.y0, x1: coupe.x1, y1: coupe.y1 }); }
  const livre = [0], flux = routes.map(r => new Float64Array(r ? r.length : 0)), relies = {};
  let avant = s.org.etat.cumul.coeur[0], delies = 0;
  for (let t = 1; t <= SECONDES * 10; t++) {
    j.tic(); avancer(s.monde);
    if (t === 1 || t === 100 || t === 300) relies[t / 10] = M.reliesEpais(s.monde, s.org).gisements;
    if (t % 10) continue;
    let d = 0; for (let a = 0; a < s.org.n; a++) if (s.monde.tDelie[s.org.liste[a]] >= 0) d++; if (d > delies) delies = d;
    const c = s.org.etat.cumul.coeur[0]; livre.push(c - avant); avant = c;
    routes.forEach((r, k) => { if (r) r.forEach(([x, dd], e) => { flux[k][e] += Math.abs(M.fluxVers(s.monde, x, dd)) / SECONDES; }); });
  }
  return { livre, flux, relies, delies, coupe: s.monde.evenements.find(e => e.type === 'coupe') };
}
function hausse(c, k, temoin, coupe) { let h = -Infinity; for (let e = 0; e < c.route.length; e++) h = Math.max(h, coupe.flux[k][e] - temoin.flux[k][e]); return h; }
const { monde, org } = sceneReference({ graine }), joueur = creerJoueurPrototype(monde, org);
let t = 0, cand = null, instant = 0; const emp = [];
for (const s of [420, 450, 480, 510, 540, 570, 600]) {
  for (; t < s * 10; t++) { joueur.tic(); avancer(monde); if ((t + 1) % 500 === 0) emp.push(`${(t + 1) / 10}:${empreinteMonde(monde)}`); }
  cand = M.boucleEtPont(monde, org, RAYON, ROUTE_MAX); instant = s;
  console.log(`${s} s : boucle ${cand.boucle ? `(${cand.boucle.x0},${cand.boucle.y0})-(${cand.boucle.x1},${cand.boucle.y1}) flux ${cand.boucle.flux.toFixed(3)} route ${cand.boucle.route.length}` : '—'} ; pont ${cand.pont ? `(${cand.pont.x0},${cand.pont.y0})` : '—'} ; cellules ${org.n}`);
  if (cand.boucle && cand.pont) break;
}
console.log('empreintes', emp.join(' '));
const photo = instantane(monde), routes = [cand.boucle.route, cand.pont.route];
const temoin = jouer(photo, null, routes), b = jouer(photo, cand.boucle, routes);
const h = hausse(cand.boucle, 0, temoin, b);
console.log(`instant ${instant} s ; boucle (${cand.boucle.x0},${cand.boucle.y0})-(${cand.boucle.x1},${cand.boucle.y1}) : hausse ${h.toFixed(3)} pour ${cand.boucle.flux.toFixed(3)} (seuil ${(0.1 * cand.boucle.flux).toFixed(3)}) ; livraison ${(moyenne(b.livre, 1, 10) / moyenne(temoin.livre, 1, 10)).toFixed(3)} / ${(moyenne(b.livre, 11, 30) / moyenne(temoin.livre, 11, 30)).toFixed(3)} ; coupe ${b.coupe.cellules} cellules ; délié au plus ${b.delies} cellules (témoin ${temoin.delies}) ; gisements déliés ${[0.1, 10, 30].map(s => temoin.relies[s].filter(g => !b.relies[s].includes(g)).length).join('/')}`);
console.log('route', JSON.stringify(cand.boucle.route.map(([x, d]) => [x % monde.L, (x / monde.L) | 0, d])), 'flux témoin', Array.from(temoin.flux[0]).map(v => v.toFixed(3)).join(' '), 'coupée', Array.from(b.flux[0]).map(v => v.toFixed(3)).join(' '));
if (TOUTES) {
  // toutes les boucles candidates du même instantané (dans l'ordre de boucleEtPont), même critère de flux
  const L = monde.L, id = org.id, rel0 = M.reliesEpais(monde, org).gisements, c = org.etat.coeurs[0].cellule, cx = c % L, cy = (c / L) | 0, l = [];
  const nourrie = i => { for (let k = 0; k < monde.K; k++) if (monde.reserve[k][i] > 0) return true; return false; };
  const ar = (i, d) => 4 * i + (d >> 1);
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; for (const d of [0, 2, 4, 6]) { const j = i + monde.voisin[d], s = ar(i, d); if (monde.proprio[j] !== id || monde.D[s] < SEUIL || nourrie(i) || nourrie(j)) continue; if (Math.max(Math.abs(i % L - cx), Math.abs(((i / L) | 0) - cy)) <= 3) continue; l.push([Math.abs(monde.Qm[0][s]), i, j]); } }
  l.sort((p, q) => q[0] - p[0] || p[1] - q[1] || p[2] - q[2]);
  let n = 0;
  for (const [q, i, j] of l) {
    const x0 = i % L, y0 = (i / L) | 0, x1 = j % L, y1 = (j / L) | 0, masque = M.zoneCoupe(monde, org, x0, y0, x1, y1, RAYON);
    const rel = M.reliesEpais(monde, org, masque).gisements; if (rel0.some(g => !rel.includes(g))) continue;
    const bb = M.boutsDuTronc(monde, org, i, j, masque);
    const route = bb.amont >= 0 && bb.aval >= 0 ? M.routeEpaisse(monde, org, bb.amont, bb.aval, masque) : null;
    if (!route || route.length > ROUTE_MAX) continue;
    const cc = { x0, y0, x1, y1, flux: q, route }, tt = jouer(photo, null, [route]), cb = jouer(photo, cc, [route]);
    const hh = hausse(cc, 0, tt, cb);
    console.log(`  boucle ${++n} (${x0},${y0})-(${x1},${y1}) flux ${q.toFixed(3)} route ${route.length} : hausse ${hh.toFixed(3)} (${(hh / q).toFixed(3)} du flux coupé) ${hh >= 0.1 * q ? 'contournée' : 'NON'}`);
    if (n >= 8) break;
  }
}
