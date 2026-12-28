// morts.mjs <racine> <lieu> <a-b> [pas] : des cellules tombent au hasard sous le seuil de mort, à toutes les phases du tic (un cœur, une forme, la cible d'une épingle, une rivale entière) ; quelle étape lève une erreur ?
// Comme la page, on rappelle le même tic après une erreur : `revient` si elle se répète trois fois. Une ligne JSON par partie.
const D = new URL(process.argv[2].replace(/\/?$/, '/'), 'file:///').href, J = await import(D + 'src/jeu/partie.js'), { jouerScripte } = await import(D + 'tools/automates/scriptes.mjs'), Q = await import(D + 'tools/sondes/joueurs-207.mjs').catch(() => null);
const L = await import(D + 'src/interface/lecteur-trame.js'), { creerRessenti } = await import(D + 'src/interface/ressenti.js');
const nom = process.argv[3], [a, b = a] = process.argv[4].split('-').map(Number), pas = +(process.argv[5] ?? 1);
const hasard = g => { let s = (g * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
for (let g = a; g <= b; g += pas) {
  const R = hasard(g + 7919), F = { coeur: 0, forme: 0, epingle: 0, rivale: 0, bras: 0 }; let prochain = 200 + Math.floor(R() * 2500), P0 = null, sous = null; const lecteur = L.creerLecteur(), ecran = creerRessenti(); let errEcran = null;
  const suivre = P => {
    P0 = P; const m = J.mondeDe(P); sous = m.tic; if (m.tic < prochain) return; prochain = m.tic + 1 + Math.floor(R() * 200);
    const O = m.organismes.filter(o => o && o.n > 0); if (O.length === 0) return; const o = O[Math.floor(R() * O.length)], tue = i => { if (m.proprio[i] === o.id) m.m[i] = 0.02; }, autour = (i, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const j = i + y * m.L + x; if (j >= 0 && j < m.N) tue(j); } }, t = R(), cs = o.etat.coeurs.filter(c => c.cellule >= 0);
    if (t < 0.45 && cs.length > 0) { if (o.joueur && cs.length === 1 && R() < 0.9) return; const c = cs[Math.floor(R() * cs.length)].cellule; autour(c, R() < 0.5 ? 1 : 2); F.coeur++; }
    else if (t < 0.65) { const S = []; for (let k = 0; k < o.n; k++) if (m.structure !== undefined && m.structure[o.liste[k]] !== 0) S.push(o.liste[k]); if (S.length > 0) { autour(S[Math.floor(R() * S.length)], 1); F.forme++; } }
    else if (t < 0.8) { const E = o.etat.intentions; if (E.length > 0) { const e = E[Math.floor(R() * E.length)]; autour(e.y * m.L + e.x, 2); F.epingle++; } }
    else if (t < 0.83 && !o.joueur) { for (let k = 0; k < o.n; k++) tue(o.liste[k]); F.rivale++; }
    else { const i = o.liste[Math.floor(R() * o.n)]; if (cs.some(c => Math.max(Math.abs(c.cellule % m.L - i % m.L), Math.abs(Math.floor(c.cellule / m.L) - Math.floor(i / m.L))) <= 4)) return; autour(i, 3); F.bras++; }
  };
  const erreurs = []; let fin = null;
  const noter = (e, ou) => { const pile = String(e.stack).split('\n').slice(1).map(x => x.trim()).filter(x => x.includes('/src/')).slice(0, 3).map(x => x.replace(/file:\/\/.*\/src\//, 'src/').replace(/^at /, '')); erreurs.push({ ou, tic: J.mondeDe(P0).tic, mod: J.mondeDe(P0).tic % 10, message: String(e.message).slice(0, 160), pile }); };
  try { if (nom.startsWith('contact:')) Q.mesurerPlan(nom.slice(8), g, { relever: P => suivre(P) }); else jouerScripte(nom, { graine: g, suivre }); fin = J.etatPartie(P0); }
  catch (e) { if (P0 === null) { console.log(JSON.stringify({ lieu: nom, graine: g, avant: String(e.stack).slice(0, 400) })); continue; } noter(e, 'partie'); let n = 0; const t0 = J.mondeDe(P0).tic; for (let k = 0; k < 3; k++) { try { J.avancerPartie(P0, 1); break; } catch { n++; } } erreurs[0].revient = n === 3; erreurs[0].repart = J.mondeDe(P0).tic - t0; }
  console.log(JSON.stringify({ lieu: nom, graine: g, tic: P0 === null ? null : J.mondeDe(P0).tic, morts: F, erreurs }));
}
