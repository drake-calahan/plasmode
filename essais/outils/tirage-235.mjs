// Le tirage du test de lecture de 235 : les états de tirage.md, cherchés dans des parties, sans une image.
//   node tirage.mjs <dépôt> <sortie.json> [candidats par état]
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const R = pathToFileURL(process.argv[2] + '/').href, N = +(process.argv[4] ?? 4);
const { partieEcranJ2 } = await import(R + 'tools/arene-ecran.mjs'), { joueurDePlan } = await import(R + 'tools/sondes/plans-contact.mjs'), { journal } = await import(R + 'src/jeu/partie.js');
const { traitQuiAffame } = await import(R + 'src/interface/coupe-proposee.js'), { filetDit } = await import(R + 'src/interface/filet-coeur.js'), { coeurAzur } = await import(R + 'src/interface/vue-ecran.js'), { coupeAnnoncee } = await import(R + 'src/interface/parer.js');
const { JE_LIBRES, RF_LIGNES, RF_LARGEUR, RF_NUMERO } = await import(R + 'src/interface/lecteur-trame.js');
const ECHELLE = { 1400: 8.9, 390: 3.53 }, TAILLE = { E1: 1400, E2: 390, E3: 1400, E4: 390, E5: 1400, E6: 390, E7: 1400, E8: 390 }, ETATS = Object.keys(TAILLE);
const VUES = [545, 565, 578, 580, 589], plan = g => ['assaut', 'trancher', 'vivres'][g % 3];
const aCote = (c, x, y) => { let d = Infinity; for (let k = 0; k <= 100; k++) d = Math.min(d, Math.hypot(c.x0 + (c.x1 - c.x0) * k / 100 - x, c.y0 + (c.y1 - c.y0) * k / 100 - y)); return d; };
function etats(v) {
  const l = {}, nourri = coeurAzur(v) >= 0 && filetDit(v), libre = v.jetons[JE_LIBRES] > 0, a = coupeAnnoncee(v), traits = v.traitsAnnonces.some(x => x >= 0); if (!nourri) return l;
  let repas = 0; for (let r = 0; r < RF_LIGNES; r++) if (v.repasFlocons[r * RF_LARGEUR + RF_NUMERO] >= 0) repas++;
  const t = { 1400: traitQuiAffame(v, null, ECHELLE[1400])?.coupe ?? null, 390: traitQuiAffame(v, null, ECHELLE[390])?.coupe ?? null };
  l.E1 = t[1400] !== null && a === null && !traits; l.E2 = l.E4 = t[390] !== null && a === null && !traits; l.E3 = t[1400] !== null && a !== null && aCote(t[1400], a.x, a.y) <= 8; l.E5 = l.E1 && repas >= 2;
  l.E6 = l.E8 = t[390] === null && libre; l.E7 = t[1400] === null && libre; return l;
}
const C = Object.fromEntries(ETATS.map(e => [e, []])), parties = [];
for (let g = 542; g <= 600 && ETATS.some(e => C[e].length < N); g++) {
  if (VUES.includes(g)) continue; let P = null; const suite = {}, vus = {}, ici = [];
  partieEcranJ2('contact', g, { duree: 6000, decider: joueurDePlan(plan(g)), suivre: p => { P = p; }, voir: v => { if (v.tic < 600 || v.tic % 5 !== 0) return; const l = etats(v); for (const e of ETATS) { suite[e] = l[e] ? (suite[e] ?? 0) + 1 : 0; if (suite[e] === 3 && vus[e] === undefined) { vus[e] = v.tic; ici.push(e); } } } });
  const ordres = journal(P).map(e => [e.tic, e.commande]); parties.push({ graine: g, plan: plan(g), instants: vus, ordres }); for (const e of ici) C[e].push([g, plan(g), vus[e]]); console.error(g, plan(g), JSON.stringify(vus));
}
writeFileSync(process.argv[3], JSON.stringify({ taille: TAILLE, candidats: C, parties }));
for (const e of ETATS) console.log(e, TAILLE[e], C[e].map(q => q.join(' ')).join(' | '));
