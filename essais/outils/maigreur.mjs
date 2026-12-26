// brouillon : à chaque « Des cellules maigrissent » neuf, la partie est copiée puis rejouée avec chaque geste, sans autre ordre du joueur
const T = process.cwd() + '/';
const [{ creerLivre }, { partieEcranJ2 }, { joueurDePlan, PLANS }, partie, { creerRessenti }, { creerLecteur }, { lireLieu }, { lireStructures }, { FAMILLES }] = await Promise.all([
  import(T + 'tools/sondes/gain-194.mjs'), import(T + 'tools/arene-ecran.mjs'), import(T + 'tools/sondes/plans-contact.mjs'), import(T + 'src/jeu/partie.js'), import(T + 'src/interface/ressenti.js'),
  import(T + 'src/interface/lecteur-trame.js'), import(T + 'tools/automates/scriptes.mjs'), import(T + 'src/logique/structures/api.js'), import(T + 'src/interface/textes/gain.js')]);
const { mondeDe, copierEtat, tailleEtat, restaurerPartie, avancerPartie, prendreTrame, rendreTrame, evenements } = partie;
const [quoi, ab, ...reste] = process.argv.slice(2), [a, b = a] = ab.split('-').map(Number), PAR = Number(reste.find(x => x.startsWith('--par='))?.slice(6) ?? 3), APRES = 12, REACTION = 40;
const plan = Object.hasOwn(PLANS, quoi), lieuNom = plan ? 'contact' : quoi, lieu = lireLieu(lieuNom);
const net = t => (t ?? '').replaceAll('\u00a0', ' ');

function gestes(m, fonte) {
  const org = m.organismes[1], L = m.L, c = org.etat.coeurs[0]?.cellule ?? -1, E = org.etat.intentions; let s = 0, x = 0, y = 0;
  for (let i = 0; i < m.N; i++) if (fonte[i] > 0) { s += fonte[i]; x += fonte[i] * (i % L); y += fonte[i] * ((i / L) | 0); }
  if (!(s > 0) || c < 0) return null; x /= s; y /= s;
  // la cellule qui fond la plus proche du centre de la fonte ; la fonte moyenne vue de chaque flocon
  let ici = -1, d0 = 1e9; for (let i = 0; i < m.N; i++) if (fonte[i] > 0 && m.proprio[i] === 1) { const d = Math.hypot(i % L - x, ((i / L) | 0) - y); if (d < d0) { d0 = d; ici = i; } }
  const G = []; for (let g = 1; g < m.etat.gisements.length; g++) {
    const f = m.etat.gisements[g]; if (!f || (m.etat.gisementsReveles[g] & 1) === 0) continue; let miennes = 0, reste = 0; for (let i = 0; i < m.N; i++) if (m.gisement[i] === g) { if (m.proprio[i] === 1) miennes++; reste += m.reserve[0][i]; }
    let dm = 0; for (let i = 0; i < m.N; i++) if (fonte[i] > 0) dm += fonte[i] * Math.hypot(i % L - f.x, ((i / L) | 0) - f.y); G.push({ g, x: f.x, y: f.y, miennes, reste, d: dm / s });
  }
  G.sort((p, q) => p.d - q.d); const plein = G.filter(f => f.reste > 5), libre = plein.filter(f => f.miennes === 0), tenu = plein.filter(f => f.miennes > 0);
  const S = [], n = lireStructures(m, org, S), B = []; for (let q = 0; q < n; q++) { let w = 0, coeur = false; for (let k = 0; k < S[q].nCellules; k++) { w += fonte[S[q].cellules[k]]; if (org.etat.coeurs.some(H => H.cellule === S[q].cellules[k])) coeur = true; } if (!coeur) B.push({ id: S[q].id, w: w / s, n: S[q].nCellules }); }
  B.sort((p, q) => q.w - p.w);
  const ep = E.filter(e => e.x >= 0 && e.n > 0).map(e => ({ n: e.n, type: e.type, x: e.x, y: e.y, d: Math.hypot(e.x - x, e.y - y) })).sort((p, q) => p.d - q.d);
  const appel = (X, Y, o = {}) => ({ type: 'appeler', org: 1, x: X, y: Y, ...o }), loin = ep.at(-1);
  return { x: +x.toFixed(1), y: +y.toFixed(1), coeur: [c % L, (c / L) | 0], n: org.n, flocons: G.map(f => [f.g, f.miennes, Math.round(f.reste), +f.d.toFixed(1)]), dCoeur: +Math.hypot(x - c % L, y - ((c / L) | 0)).toFixed(1), epingles: ep, branche: B[0] ?? null, C: {
    attendre: [],
    appel: libre[0] ? [appel(libre[0].x, libre[0].y)] : null,
    appelTenu: tenu[0] ? [appel(tenu[0].x, tenu[0].y)] : null,
    appelIci: ici >= 0 ? [appel(ici % L, (ici / L) | 0)] : null,
    tenir: ici >= 0 ? [appel(ici % L, (ici / L) | 0, { ordre: 'tenir' })] : null,
    tenirFlocon: tenu[0] ? [appel(tenu[0].x, tenu[0].y, { ordre: 'tenir' })] : null,
    rentrer: B[0] && B[0].w > 0.15 ? [{ type: 'rendre', org: 1, structure: B[0].id }] : null,
    rappeler: ep[0] ? [{ type: 'rappeler', org: 1, epingle: ep[0].n }] : null,
    toutRappeler: ep.length > 0 ? ep.map(e => ({ type: 'rappeler', org: 1, epingle: e.n })) : null,
    place: libre[0] && loin && !ep.some(e => Math.hypot(e.x - libre[0].x, e.y - libre[0].y) < 4) ? [{ type: 'rappeler', org: 1, epingle: loin.n }, appel(libre[0].x, libre[0].y)] : null,
  } };
}

function rejouer(tampon, tic, commandes) {
  const P = restaurerPartie(lieu, tampon, { queue: commandes.map(c => ({ tic: tic + REACTION, commande: c })) }), l = creerLivre(), refus = []; l.tic(P);
  for (let t = 0; t < APRES * 60; t++) { avancerPartie(P, 1); l.tic(P); for (const e of evenements(P)) if (e.type === 'refus' && e.org === 1) refus.push(`${e.commande} : ${e.raison}`); for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer); if (partie.etatPartie(P).etat !== 'enCours') break; }
  return { maigre: l.pouls.map(p => +(p.L.maigre ?? 0).toFixed(2)), s: l.pouls.map(p => p.s), n: l.pouls.map(p => p.n), rendue: +l.pouls.reduce((x, p) => x + (p.L.rendue ?? 0), 0).toFixed(1), tresor: l.pouls.at(-1)?.coeur?.tresor ?? null, tissu: l.pouls.at(-1)?.stock.tissu ?? null, refus: [...new Set(refus)] };
}

for (let graine = a; graine <= b; graine++) {
  const l = creerLivre(), r = creerRessenti(), cas = []; let P0 = null, m60 = null, p60 = null, avant = -99, mA = null, pA = null, pris = 0;
  partieEcranJ2(lieuNom, graine, { ...(plan ? { decider: joueurDePlan(quoi) } : {}), suivre: P => { P0 = P; l.tic(P); }, voir(v) {
    r.trame(v); if (v.tic % 60 !== 59) return; const m = mondeDe(P0), c = r.modele.gain.cause;
    if (m60 !== null) { mA = m60; pA = p60; } m60 = Float64Array.from(m.m); p60 = Uint8Array.from(m.proprio);
    if (c === null || c.famille !== FAMILLES.maigre || c.hausse || mA === null) return; const k = Math.floor(v.tic / 60); if (k - avant < 8) { return; } avant = k; if (pris >= PAR) return; pris++;
    const fonte = new Float64Array(m.N); for (let i = 0; i < m.N; i++) if (pA[i] === 1 && m.rendue[i] === 0 && m.tDelie[i] < 0) fonte[i] = Math.max(0, mA[i] - (m.proprio[i] === 1 ? m.m[i] : 0));
    const g = gestes(m, fonte); if (g === null) return; const T0 = new ArrayBuffer(tailleEtat(P0)); copierEtat(P0, T0); const q = l.pouls.slice(-3).map(p => +(p.L.maigre ?? 0).toFixed(2));
    cas.push({ quoi, graine, t: v.tic, tm: m.tic, dit: net(r.modele.gain.texte), maigreAvant: q, sAvant: l.pouls.slice(-3).map(p => p.s), g, T0 });
  } });
  for (const { T0, g, ...x } of cas) { const { C, ...G } = g, R = {}; for (const k in C) if (C[k] !== null) {
      let q = rejouer(T0, x.tm, C[k]); const l = g.epingles.at(-1);   // sans jeton libre, il déplace l'Appel le plus loin d'elles
      if (q.refus.some(z => z.endsWith('aucun jeton')) && C[k].length === 1 && l) { const { type, ...c } = C[k][0]; q = { ...rejouer(T0, x.tm, [{ type: 'remplacer', epingle: l.n, ...c }]), deplace: l.n }; }
      R[k] = q.refus.length > 0 && q.refus.some(z => !z.endsWith('aucun jeton')) ? { refus: q.refus } : q;
    } console.log(JSON.stringify({ ...x, ...G, R })); }
  if (cas.length === 0) console.log(JSON.stringify({ quoi, graine, rien: true }));
}
