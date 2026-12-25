// pourquoi la tête d'une Poussée n'avance pas : node cause.mjs <depot/> <plan> <a-b> ; à chaque tic, l'état de la tête (la cellule du corps la plus proche de l'épingle par un chemin libre)
const [D, plan, ab] = process.argv.slice(2), [a, b] = ab.split('-').map(Number);
const { joueurDePlan } = await import(D + 'tools/sondes/plans-contact.mjs'), { partieEcranJ2 } = await import(D + 'tools/arene-ecran.mjs');
const PJ = await import(D + 'src/jeu/partie.js'), { lireLieu } = await import(D + 'tools/automates/scriptes.mjs');
for (let g = a; g <= b; g++) {
  const J = joueurDePlan(plan); let P0; partieEcranJ2('contact', g, { decider: (o, s) => J(o, s), suivre: P => { P0 = P; } });
  const jr = PJ.journal(P0), P = PJ.creerPartie(lireLieu('contact'), { graine: g, journal: jr }), m = PJ.mondeDe(P), L = m.L; let cur = null;
  const dire = () => { if (cur) console.log(JSON.stringify(cur)); cur = null; };
  while (PJ.avancerPartie(P, 1) !== 0) {
    const p = m.etatJ2.poussees.find(q => q.org === 1); if (!p) { dire(); continue; } const org = m.organismes[1], pin = org.etat.intentions.find(i => i.n === p.epingle); if (!pin) { dire(); continue; }
    if (cur === null || cur.pin !== p.epingle) { dire(); cur = { g, tic: m.tic, pin: p.epingle, type: pin.type, q0: +p.reste.toFixed(1), d0: null, d1: null, etats: {}, tetes: [] }; }
    cur.reste = +p.reste.toFixed(1); const t = p.tete; let e;
    if (t === undefined || t < 0) e = 'aucun chemin'; else { const x = t % L, y = (t - x) / L, d = Math.max(Math.abs(x - pin.x), Math.abs(y - pin.y)); if (cur.d0 === null) cur.d0 = d; cur.d1 = d; if (cur.tetes.at(-1) !== `${x},${y}`) cur.tetes.push(`${x},${y}`);
      const f = m.front[t], age = m.tic - m.ne[t]; e = f === 1 ? (m.dirige[t] === 1 ? 'pointe' : 'pointe non dirigée') : f === 2 || age < 4 ? 'neuve' : 'éteinte';
      if (e === 'éteinte') { let lib = 0, sc = 0; for (let v = 0; v < 8; v++) { const j = t + m.voisin[v]; if (!m.mur[j] && m.proprio[j] === 0) lib++; if (m.cicatrice && m.cicatrice[j]) sc++; } e += ` libres ${lib}`; } }
    cur.etats[e] = (cur.etats[e] ?? 0) + 1;
  }
  dire();
}
