// Lot T2b-10 : les nombres du § 5 et du § 3 de docs/v2/s1/lot-t2b-10.md, recomptés depuis les relevés du jugement (graines 2401 à 2600, lues une fois). node tools/sondes/relire-t2b10.mjs
// Sort en 1 si une borne n'est pas tenue : 217-3 (227), 217-1, 191 (d).
import { readFileSync } from 'node:fs';
const lignes = nom => readFileSync(new URL(`../../docs/v2/s1/releves/${nom}`, import.meta.url), 'utf8').trim().split('\n').slice(1).map(x => JSON.parse(x)), J = lignes('t2b10-jugement.jsonl'), V = lignes('t2b10-verite.jsonl');
const TROIS = ['vivres', 'trancher', 'assaut'], gagne = r => r[0] === 'gagne', de = plan => J.filter(p => p.plan === plan), compte = (plan, q) => de(plan).filter(p => gagne(p[q])).length, fautes = [];
const paires = (plan, a, b) => { const L = de(plan); return [L.filter(p => gagne(p[a]) && !gagne(p[b])).length, L.filter(p => !gagne(p[a]) && gagne(p[b])).length]; };
/** Test des signes, des deux côtés, sur `p` paires pour et `m` paires contre. */
const signes = (p, m) => { const n = p + m; if (n === 0) return 1; let c = 1, s = 0; for (let k = 0; k <= Math.min(p, m); k++) { s += c; c = c * (n - k) / (k + 1); } return Math.min(1, 2 * s / Math.pow(2, n)); };
const tenir = (nom, vrai) => { if (!vrai) fautes.push(nom); return vrai ? 'tenu' : 'MANQUÉ'; };
for (const [a, b] of [['lecteur', 'naif'], ['lecteur', 'proche'], ['lecteur', 'seul'], ['naif', 'seul'], ['seul', 'enLigne']]) {
  let P = 0, M = 0; const L = TROIS.map(plan => { const [p, m] = paires(plan, a, b); P += p; M += m; if (a === 'seul') tenir(`${plan} contre la version en ligne`, !(m > p && signes(p, m) < 0.05)); return `${plan} ${compte(plan, a)} contre ${compte(plan, b)}, +${p} -${m}`; });
  console.log(`${a} contre ${b} : ${L.join(' ; ')} ; ensemble +${P} -${M}, p ${signes(P, M).toPrecision(2)}${b === 'naif' ? ' : 217-3 ' + tenir('217-3', P + M >= 6 && P > M && signes(P, M) < 0.05) : ''}`);
}
for (const [plan, borne, sens] of [['vivres', 120, 1], ['trancher', 100, 1], ['assaut', 100, 1], ['attendre3', 50, -1], ['attendre', 20, -1]]) { const n = compte(plan, 'seul'); console.log(`191 (d) ${plan} ${n} sur ${de(plan).length}, ${sens > 0 ? 'au moins' : 'au plus'} ${borne} : ${tenir('191 (d) ' + plan, sens * (n - borne) >= 0)}`); }
const dites = (quand, plan = null) => V.filter(p => plan === null || p.plan === plan).flatMap(p => p.propose.filter(x => x[1] === quand && x[2] !== 'parti')), vraies = l => l.filter(x => !x[2].slice(0, 3).includes('1')).length, somme = (k, plan = null) => V.filter(p => plan === null || p.plan === plan).reduce((n, p) => n + p.apercu[k], 0);
for (const plan of [null, ...TROIS]) {
  const l = [['proposé, tout de suite', vraies(dites(0, plan)), dites(0, plan).length, 98], ['proposé, deux secondes après', vraies(dites(1, plan)), dites(1, plan).length, 98], ['ne mangera plus', somme(1, plan), somme(0, plan), 95], ['mangera encore', somme(3, plan), somme(2, plan), 95], ['le chemin', somme(4, plan), somme(2, plan), 95]];
  console.log(`217-1 ${plan ?? 'ensemble'} : ${l.map(([nom, v, n, borne]) => `${nom} ${v} sur ${n} (${(100 * v / n).toFixed(1)})${plan === null ? ' ' + tenir('217-1 ' + nom, 100 * v >= borne * n) : ''}`).join(' ; ')}`);
}
if (fautes.length > 0) { console.log('manqué : ' + fautes.join(', ')); process.exit(1); }
