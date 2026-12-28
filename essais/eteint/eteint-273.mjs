// eteint-273.mjs <racine> <plans> <a-b> (décision 273 d) : combien d'Appels du joueur s'éteignent, pour quelle cause, et ce que l'écran disait
// Chaque partie est jouée par son joueur simulé (mesurerPlan), puis rejouée depuis son journal, et lue trame par trame par l'écran du jeu (ressenti.js, arret.js). Une ligne JSON par partie.
const D = new URL(process.argv[2].replace(/\/?$/, '/'), 'file:///').href, J = await import(D + 'src/jeu/partie.js'), Q = await import(D + 'tools/sondes/joueurs-207.mjs'), { lireLieu } = await import(D + 'tools/automates/scriptes.mjs');
const L = await import(D + 'src/interface/lecteur-trame.js'), { creerRessenti } = await import(D + 'src/interface/ressenti.js'), F = await import(D + 'src/logique/trame-format.js');
const { passeAvant } = await import(D + 'src/logique/intention.js');   // T2b-28 : la règle, lue dans le monde ; absente du code d'avant
const TYPES = F.TYPES_EPINGLE, NOM = Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [v, k]));
/** La plus longue attente, l'usure, et ce que l'écran dit de chaque épingle, d'un bout à l'autre d'un journal. */
export function relire(source, graine, journal) {
  const P = J.creerPartie(source, { graine, journal }), m = J.mondeDe(P), lecteur = L.creerLecteur(), R = creerRessenti(), vies = new Map(), S = { appels: 0, vies: [], max: 0 }; let avant = 0;
  while (J.avancerPartie(P, 1) !== 0) {
    const t = J.prendreTrame(P); if (!t) break; const v = lecteur.lire(t.buffer); R.trame(v); const E = v.epingles, O = v.ordres, la = new Set();
    for (const e of m.evenements) if (e.org === 1 && (e.type === 'epingleUsee' || e.type === 'intentionAtteinte') && vies.has(e.epingle)) { const q = vies.get(e.epingle); if (e.tic >= avant) q.sort = e.type === 'epingleUsee' ? 'usee' : 'atteinte'; }
    let n = 0; for (let r = 0; r < L.EP_LIGNES; r++) if (E[r * L.EP_LARGEUR + L.EP_NUMERO] !== L.VIDE) n++; if (n > S.max) S.max = n;
    for (let r = 0; r < L.EP_LIGNES; r++) {
      const e = r * L.EP_LARGEUR, b = r * L.OR_LARGEUR, k = E[e + L.EP_NUMERO], o = O[b + L.OR_ORDRE]; if (k === L.VIDE) continue; la.add(k);
      let q = vies.get(k); if (q === undefined) { q = { k, t0: v.tic, x: E[e + L.EP_X], y: E[e + L.EP_Y], type: NOM[E[e + L.EP_TYPE]] ?? E[e + L.EP_TYPE], ordre: o, n, nmax: n, sort: null, dit: null, ditA: 0, attends: 0, attendsA: -1, vraie: {}, h: [], sans: 0, sansMax: 0, sansPlace: 0, plage: 0, plageMax: 0, faux: 0, marque: -1, derriere: 0 }; vies.set(k, q); S.appels++; }
      q.fin = v.tic; q.nmax = Math.max(q.nmax, n); q.n = n; const sans = O[b + L.OR_SANS_PROGRES]; if (sans < q.sans) { q.h.length = 0; q.sansPlace = 0; } q.sans = sans; q.sansMax = Math.max(q.sansMax, sans);
      const a = R.modele.arrets.find(z => z.numero === k), c = R.modele.causes.find(z => z.numero === k), mot = z => (z === undefined || z.cause === null ? null : z.cause === 'dabord' && z.place ? 'place' : z.cause);
      // ce que dit la carte : le mot de son étiquette (arrets), ou l'état écrit à son épingle (causes, mot)
      const dit = mot(a) ?? (c !== undefined && c.mot === 'dabord' ? (c.motif.place ? 'place' : 'dabord') : null); if (dit !== null) { q.dit = dit; q.ditA = v.tic; q.rang = (a?.cause === 'dabord' ? a.rang : c?.motif?.rang) ?? 0; }
      if (passeAvant !== undefined) { const org = m.organismes[1], h = org.etat.intentions.findIndex(z => z.n === k), qui = h < 0 ? 0 : passeAvant(org, h), dits = [a?.cause, c?.cause, c?.mot]; if (qui !== 0) { q.marque = v.tic; q.derriere++; } else if (dits.includes('dabord')) q.faux++; }
      if (dit === 'place') { q.attends++; q.attendsA = v.tic; }
      const vraie = mot(c) ?? 'aucune'; if (sans > 0) { q.h.push(vraie); if (vraie === 'place') q.sansPlace++; }
      // la plus longue attente derrière une autre sans que l'écran l'ait dit
      if (vraie === 'place' && dit !== 'place') { q.plage++; q.plageMax = Math.max(q.plageMax, q.plage); } else q.plage = 0; q.vraie = vraie;
    }
    for (const [k, q] of vies) if (!la.has(k)) {
      const c = {}; for (const z of q.h.slice(-300)) c[z] = (c[z] ?? 0) + 1; const pire = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'aucune';
      S.vies.push({ k, type: q.type, x: q.x, y: q.y, t0: q.t0, fin: q.fin, sort: q.sort ?? 'levee', n: q.n, nmax: q.nmax, dit: q.dit, ditIlYa: q.dit === null ? null : q.fin - q.ditA, attends: q.attends, attendsIlYa: q.attendsA < 0 ? null : q.fin - q.attendsA, vraie: q.vraie, pire, part: +((c.place ?? 0) / Math.max(1, Math.min(300, q.h.length))).toFixed(2), faux: q.faux, derriere: q.derriere, marqueIlYa: q.marque < 0 ? null : q.fin - q.marque, dabord: v.ordres !== undefined && [...Array(L.EP_LIGNES).keys()].some(r => v.epingles[r * L.EP_LARGEUR + L.EP_NUMERO] !== L.VIDE && v.ordres[r * L.OR_LARGEUR + L.OR_DABORD] === 1), muet: q.plageMax }); vies.delete(k);
    }
    avant = v.tic; J.rendreTrame(P, t.buffer);
  }
  for (const [k, q] of vies) S.vies.push({ k, type: q.type, x: q.x, y: q.y, t0: q.t0, fin: q.fin, sort: 'fin', n: q.n, nmax: q.nmax, dit: q.dit, attends: q.attends, muet: q.plageMax, faux: q.faux, derriere: q.derriere });
  return { ...S, etat: J.etatPartie(P).etat, tic: J.etatPartie(P).tic };
}
if (process.argv[3] !== undefined) {
  const [a, b = a] = process.argv[4].split('-').map(Number), pas = +(process.argv[5] ?? 1), source = lireLieu('contact');
  for (const plan of process.argv[3].split(',')) for (let g = a; g <= b; g += pas) {
    let P = null; const p = Q.mesurerPlan(plan, g, { relever: q => { P = q; } }), r = relire(source, g, J.journal(P)); if (r.etat !== p.etat || r.tic !== p.tic) console.error('@echec', plan, g, r.etat, r.tic, p.etat, p.tic);
    console.log(JSON.stringify({ plan, graine: g, ...r }));
  }
}
