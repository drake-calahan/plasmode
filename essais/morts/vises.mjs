// vises.mjs <racine> <lieu> <a-b> [pas] [appelDroit] : à un tic où des étapes rares passent (≡ 9, 0, 1 mod 10), une copie du monde ; on y tue ce que quelque chose tient à l'instant (le cœur d'un siège, d'une
// merci, d'une Poussée ou d'une visée, celui qui presse, le pont d'un raid, une forme, un cœur né d'une coupe, une rivale entière), avec ou sans l'ordre qui le touche au même tic ; seize tics ; puis le monde d'avant revient.
// Une erreur : l'étape, le message, et si le même tic rappelé la lève encore. La partie elle-même ne change pas (son empreinte est comparée à la fin de chaque essai).
const D = new URL(process.argv[2].replace(/\/?$/, '/'), 'file:///').href, J = await import(D + 'src/jeu/partie.js'), M = await import(D + 'src/logique/monde.js'), { jouerScripte } = await import(D + 'tools/automates/scriptes.mjs'), Q = await import(D + 'tools/sondes/joueurs-207.mjs').catch(() => null);
const nom = process.argv[3], [a, b = a] = process.argv[4].split('-').map(Number), pas = +(process.argv[5] ?? 1), DROIT = process.argv[6] === 'droit';
const hasard = g => { let s = (g * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const VIFS = /^(siege|merci|poussee|raid|provisoire|marche|telegraphe|troc|onde)/;   // ce qui ne dure pas : on y essaie plus souvent
function liens(m) {
  const l = [], O = m.organismes, J2 = m.etatJ2, c = (q, h) => O[q]?.etat.coeurs[h]?.cellule ?? -1;
  for (const e of J2.mercis ?? []) if (e.org > 0) { const i = c(e.org, e.coeur), g = e.fin >= 0 ? 'merci' : 'siege'; if (i >= 0) { l.push({ g, q: e.org, i, a: e.attaquant }); if (e.attaquant > 0) l.push({ g: g + ':attaquant', q: e.attaquant, i, r: 5, a: e.attaquant }); } }
  for (const p of J2.poussees ?? []) if (p.org > 0) { const i = c(p.org, p.coeur); if (i >= 0) l.push({ g: 'poussee', q: p.org, i, n: p.epingle }); const e = O[p.org].etat.intentions.find(x => x.n === p.epingle); if (e) l.push({ g: 'poussee:bout', q: p.org, i: e.y * m.L + e.x, r: 3, n: p.epingle }); }
  for (const v of O[1].etatJ2.visees ?? []) if (v.org > 0 && v.coeur >= 0) { const i = c(v.org, v.coeur); if (i >= 0) l.push({ g: 'visee', q: v.org, i, n: v.epingle }); }
  for (const o of O) {
    if (!o || o.n === 0) continue;
    const E = o.etatJ2, cs = o.etat.coeurs; if (o.joueur && cs.length === 1) { /* son dernier cœur : la partie finit, rare */ l.push({ g: 'dernier', q: o.id, i: cs[0].cellule, rare: true }); }
    for (const k of cs) { if (k.cellule < 0) continue; if (k.provisoire === 1) l.push({ g: 'provisoire', q: o.id, i: k.cellule }); else if (cs.length > 1) l.push({ g: 'relais', q: o.id, i: k.cellule }); if (k.cible >= 0) l.push({ g: 'marche', q: o.id, i: k.cellule }); }
    if (E.raid?.phase > 0) { if (E.raid.cellulePont >= 0) l.push({ g: 'raid:pont', q: o.id, i: E.raid.cellulePont, r: 2 }); if (E.raid.cibleX >= 0) l.push({ g: 'raid:cible', q: 1, i: E.raid.cibleY * m.L + E.raid.cibleX, r: 2 }); if (cs[0]?.cellule >= 0) l.push({ g: 'raid:coeur', q: o.id, i: cs[0].cellule }); }
    for (const t of E.telegraphes ?? []) if (t.genre > 0 && t.x >= 0) l.push({ g: 'telegraphe', q: 1, i: t.y * m.L + t.x, r: 2 });
    for (const e of o.etat.intentions) l.push({ g: 'epingle', q: o.id, i: e.y * m.L + e.x, r: 2, n: e.n });
    const C = o.structCellules; if (C !== undefined && C.length > 0) { const v = []; for (let k = 0; k < C.length && k < 4000; k++) if (C[k] > 0 && m.proprio[C[k]] === o.id) v.push(C[k]); if (v.length > 0) l.push({ g: 'forme', q: o.id, v }); }
    if (!o.joueur) { l.push({ g: 'rivale', q: o.id, tout: true }); if (cs[0]?.cellule >= 0) l.push({ g: 'coeur', q: o.id, i: cs[0].cellule }); if (E.trocPropose?.fin >= m.tic) l.push({ g: 'troc', q: o.id, i: E.trocPropose.cellule, r: 2 }); }
    if (E.onde?.depart >= 0 && cs[0]?.cellule >= 0) l.push({ g: 'onde', q: o.id, i: cs[0].cellule });
  }
  return l;
}
// une fois sur quatre, chaque genre a la même chance, puis un lien de ce genre : les genres rares passent aussi
function choisir(l, R) { const G = [...new Set(l.map(x => x.g))], g = G[Math.floor(R() * G.length)], v = l.filter(x => x.g === g); return v[Math.floor(R() * v.length)]; }
function ordres(m, x, R) {
  const o = [], t = R(), i = x.i ?? -1, X = i % m.L, Y = Math.floor(i / m.L);
  if (t < 0.45) return o;
  if (x.g.startsWith('merci')) o.push({ type: 'traiter', org: x.a > 0 ? x.a : 1, cible: x.q === 1 ? 2 : x.q, acte: R() < 0.5 ? 'devorer' : 'epargner' });
  if (x.n > 0) { const org = x.q === 1 || x.g === 'visee' ? 1 : x.q, u = R(); o.push(u < 0.4 ? { type: 'rappeler', org, epingle: x.n } : u < 0.7 ? { type: 'pousser', org, epingle: x.n } : { type: 'remplacer', org, epingle: x.n, x: Math.max(1, X - 6), y: Math.max(1, Y) }); }
  if (i >= 0 && R() < 0.5) o.push({ type: 'couper', org: 1, cible: x.q, x0: X - 2, y0: Y, x1: X + 2, y1: Y });
  if (x.q !== 1 && R() < 0.3) { m.organismes[x.q].humeur[0] = 5; m.organismes[x.q].etatJ2.contactAmi = 5; m.organismes[x.q].etatJ2.derniereMorsure = -9999; o.push({ type: 'traiter', org: 1, cible: x.q, acte: 'fusionner' }); }
  if (i >= 0 && R() < 0.15) o.push({ type: 'rendre', org: x.q, x: X, y: Y });
  if (i >= 0 && R() < 0.15) o.push({ type: 'deplacerCoeur', org: x.q, coeur: 0, x: X, y: Y });
  if (x.q !== 1 && R() < 0.1) { m.organismes[x.q].humeur[0] = 5; o.push(R() < 0.5 ? { type: 'traiter', org: 1, cible: x.q, acte: 'pacte' } : { type: 'traiter', org: 1, cible: x.q, acte: 'tribut', k1: 0, x: 20 }); }
  if (i >= 0 && R() < 0.3) o.push({ type: R() < 0.5 ? 'appeler' : 'mordre', org: 1, cible: x.q, x: X, y: Y });
  return o;
}
for (let g = a; g <= b; g += pas) {
  const R = hasard(g + 104729), F = {}, erreurs = [], vues = new Set(); let P0 = null, essais = 0, sales = 0, prochain = 150, autres = 0;
  const essayer = P => {
    P0 = P; const m = J.mondeDe(P), t10 = m.tic % 10; if (m.tic < prochain || (t10 !== 9 && t10 !== 0 && t10 !== 1 && R() > 0.05) || essais >= 170) return; if (m.etat.lieu?.issue !== undefined && m.etat.lieu.issue.etat !== 'enCours') return;
    if (DROIT) m.etatJ2.lieu.appelDroit = 1;
    const s = M.instantane(m), e0 = M.empreinteMonde(m), ev = m.evenements.length, l = liens(m).filter(x => !x.rare || R() < 0.1); const vif = l.some(x => VIFS.test(x.g)); if (!vif && autres >= 70) { prochain = m.tic + 9; return; } if (!vif) autres++; prochain = m.tic + 1 + Math.floor(R() * (vif ? 24 : 75)); if (l.length === 0) return;
    const deux = R() < 0.3 ? 2 : 1; const x0 = [];
    for (let k = 0; k < deux; k++) {
      const x = choisir(l, R), o = m.organismes[x.q], tue = i => { if (m.proprio[i] === x.q) m.m[i] = 0.02; }; x0.push(x.g); F[x.g] = (F[x.g] ?? 0) + 1;
      for (const c of ordres(m, x, R)) { x0.push(c.acte ?? c.type); try { M.soumettre(m, c); } catch { x0.push('refusé'); } }
      if (x.tout) for (let k2 = 0; k2 < o.n; k2++) tue(o.liste[k2]); else { const i = x.v ? x.v[Math.floor(R() * x.v.length)] : x.i, r = x.r ?? Math.floor(R() * 3); if (R() < 0.85) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) { const j = i + y * m.L + z; if (j >= 0 && j < m.N) tue(j); } }
    }
    essais++;
    try { for (let k = 0; k < 16; k++) M.avancer(m); }
    catch (e) {
      const pile = String(e.stack).split('\n').slice(1).map(u => u.trim()).filter(u => u.includes('/src/')).slice(0, 3).map(u => u.replace(/file:\/\/.*\/src\//, 'src/').replace(/^at /, '')), t = m.tic; let n = 0; for (let k = 0; k < 3; k++) try { M.avancer(m); break; } catch { n++; }
      const c = pile[0] + e.message; if (!vues.has(c) || erreurs.length < 6) { vues.add(c); erreurs.push({ tic: t, apres: t - s.tic, mod: t % 10, liens: x0, message: String(e.message).slice(0, 140), pile, revient: n === 3 }); }
    }
    M.restaurer(m, s); m.evenements.length = Math.min(ev, m.evenements.length); if (M.empreinteMonde(m) !== e0) sales++;
  };
  let mot = null;
  try { if (nom.startsWith('contact:')) Q.mesurerPlan(nom.slice(8), g, { relever: essayer }); else jouerScripte(nom, { graine: g, suivre: essayer }); } catch (e) { mot = String(e.stack).split('\n').slice(0, 4).join(' | ').slice(0, 500); }
  console.log(JSON.stringify({ lieu: nom, graine: g, tic: P0 === null ? null : J.mondeDe(P0).tic, essais, sales, liens: F, erreurs, mot }));
}
