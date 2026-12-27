cat > /tmp/ch.mjs <<'X'
// chercher.mjs <plan> <graine> [tics forcés, a,b,c] : les instants d'une partie qui montrent ce que le troisième passage doit montrer, et leurs réponses vraies
const R = process.cwd(), { mesurerCarte, chargerEcran204, cellulesDeContact } = await import(R + '/tools/sondes/carte-204.mjs'), { verites, reponses } = await import(R + '/tools/sondes/verites-204.mjs');
const [plan, g, forces = ''] = process.argv.slice(2), graine = Number(g), M = await chargerEcran204(), depuis = new Map(), sens = new Map(), I = [];
const SIG = M.creerSignes().premiers.length;
const suivre = ({ vue, signes, ressenti }) => {
  const t = vue.tic, F = [], c = { t, tour: 0, deux: 0, odeur: 0, ordre: 0, second: 0, part: 0, compte: 0, presse: 0, bras: 0, signes: [], n: signes.pose.length };
  for (const o of signes.pose) {
    c.signes.push(o.genre === 'combat' ? (o.azur ? 'F-' : 'F+') : `${o.genre}:${o.nom}`);
    if (o.genre === 'combat') { const a = sens.get(o.cle); if (a !== undefined && a.azur !== o.azur) a.tour = t; if (a === undefined) sens.set(o.cle, { azur: o.azur, tour: -1, nee: t }); else a.azur = o.azur; const q = sens.get(o.cle); F.push({ x: o.x, y: o.y, tour: q.tour, nee: q.nee, va: o.va, azur: o.azur }); }
    if (o.genre === 'ordreAzur' && vue.proprio[o.wy * vue.W + o.wx] === 1) c.ordre++;
    if (o.genre === 'secondCoeur') c.second++; if (o.genre === 'part') c.part++; if (o.texte !== null) c.compte++; if (o.genre === 'bras') c.bras++;
  }
  c.contacts = cellulesDeContact(vue).length;
  for (const f of F) if (!f.va && f.tour >= 0 && t - f.tour >= 5 && t - f.tour <= 20) c.tour++;
  for (let i = 0; i < F.length; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(F[i].x - F[j].x, F[i].y - F[j].y); if (d < 260 && t - F[i].nee >= 10 && t - F[j].nee >= 10) c.deux = Math.max(c.deux, F[i].azur !== F[j].azur ? 2 : 1); }
  const o = signes.premiers[SIG - 1]; if (o !== null) c.odeur = 1; if (ressenti.pression && ressenti.pression.compte > 0) c.presse = 1;
  I.push(c);
};
const r = mesurerCarte(M, plan, graine, { tailles: [[1400, 966]], fin: 5000, signes: true, suivre }), fin = r.issue.tic;
const bons = I.filter(c => c.contacts > 0 && c.t >= 1200 && c.t % 10 === 0 && c.t < fin - 210), pris = [];
const prendre = (quoi, f, n) => { let k = 0, avant = -900; for (const c of bons) { if (k >= n) break; if (!f(c) || c.t - avant < 700 || pris.some(p => Math.abs(p.t - c.t) < 150)) continue; pris.push({ ...c, quoi }); avant = c.t; k++; } };
if (forces !== '') for (const t of forces.split(',').map(Number)) { const c = I.find(q => q.t === t); if (c && t < fin - 210) pris.push({ ...c, quoi: 'force' }); else console.log(JSON.stringify({ plan, graine, t, quoi: 'force', fin })); }
prendre('tour', c => c.tour > 0, 2); prendre('deux', c => c.deux === 2, 2); prendre('ordre', c => c.ordre > 0, 1); prendre('odeur', c => c.odeur > 0 && c.n >= 3, 1); prendre('second', c => c.second > 0, 1); prendre('part', c => c.part > 0, 1); prendre('presse', c => c.presse > 0, 1); prendre('autre', c => c.compte > 0, 1);
for (const c of pris) { let v = null; try { v = verites(plan, graine, c.t); } catch (e) { v = null; } if (v === null || !v.bras) continue; console.log(JSON.stringify({ plan, graine, ...c, fin, rep: reponses(v).map(q => ({ q: q.q, dit: q.dit, dans: q.dans, coupe: q.coupe, morsures: q.morsures?.map(m => m.secondes), ou: q.ou })), v })); }
X
printf '%s\n' "vivres 58 2650" "assaut 48 3880" "assaut 51 3700" "assaut 22 2990" "vivres 19 2940" "vivres 25 3460" "assaut 3 4450" "vivres 6 1440" "trancher 45 2050" "assaut 61 2650" "vivres 62 3250" "assaut 15 2400" | xargs -P 4 -L1 bash -c 'node /tmp/ch.mjs $0 $1 $2 > out/h-$0-$1.txt'; cat out/h-*.txt > out/c-instants-vieux.jsonl
