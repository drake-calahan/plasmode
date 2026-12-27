// Décision 244 du J3 (cahier, § 0.126), lot T2b-10 : le bout du filet de son cœur, le point de chaque flocon qui le nourrit, est-il sous un mot ? Les quatre lecteurs de l'image C8 n'ont pas su dire d'où
// il mangeait : deux étiquettes orange couvraient les deux points. Ce point est donc une place gardée (boutsDuFilet) ; on compte ici, dans de vraies parties, la Lame en main, ce qu'il en reste.
//
//   nice -n 10 node tools/sondes/bouts-244.mjs [--plans attendre3,vivres,trancher,assaut] [--graines 1-10] [--tailles 1400x966,823x707,390x844] [--fin N] [--pas 10] [--sans-garde] [--json]
//   node tools/sondes/bouts-244.mjs --reunir f.jsonl [g.jsonl …]
//
//   --sans-garde : le témoin, les mêmes images sans la place gardée.
// `points`, un point du filet à une image. `mot`, un mot de la carte passe sur son milieu ; `touche`, sur un bord de sa marque ; `marque`, une pastille ou une flèche sans mot passe sur son milieu ;
// `dits`, les mots qui le font. Borne de 244 : `mot`, 5 fois sur 100 au plus, à chacune des trois tailles.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { chargerEcran204, ecranSansPage, PLANS_204 } from './carte-204.mjs';
import { TAILLES } from './bulles-190.mjs';

export const BORNE_244 = 0.05, LAME_EN_MAIN = Object.freeze({ jusquici: null, lame: true, arme: null, jalons: Object.freeze([]) }), RAYON = 5;
/** Un contexte de toile qui ne trace rien et mesure les mots comme la scène : le mot du trait ne se pose que si la toile se trace. */
export function pinceauMuet(mesurer) {
  const rien = () => {}, degrade = { addColorStop: rien };
  return new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? t => ({ width: mesurer(String(t)) }) : /^create/.test(String(k)) ? () => degrade : rien), set: (o, k, v) => { o[k] = v; return true; } });
}
const sous = (q, x, y, r) => x + r > q.x && x - r < q.x + q.l && y + r > q.y && y - r < q.y + q.h;
/** Ce qui couvre le point (x, y) à cette image : `{ mot, touche, marque }`, les textes puis les signes sans texte ; `e`, l'échelle de l'écran. */
export function surLePoint(textes, signes, x, y, e) {
  const mots = textes.filter(q => sous(q, x, y, 0));
  return { mot: mots, touche: textes.some(q => sous(q, x, y, RAYON * e)), marque: signes.some(o => o.texte === null && o.l > 0 && sous({ x: o.x - o.l / 2, y: o.y - o.h / 2, l: o.l, h: o.h }, x, y, 0)) };
}
export async function mesurerBouts(plan, graine, { tailles = TAILLES, fin = null, pas = 10, garde = true, M = null } = {}) {
  M ??= await chargerEcran204(); const B = tailles.map(t => ({ plan, graine, taille: t.join('x'), garde, images: 0, avecFilet: 0, points: 0, mot: 0, touche: 0, marque: 0, dits: {} })), signesDe = tailles.map(() => []);
  const voir = ecranSansPage(M, { tailles, pas, signes: true, etat: LAME_EN_MAIN, garde, ctx: pinceauMuet(M.largeurTexte), suivre: ({ k, signes }) => { signesDe[k] = signes.pose; }, rendre({ k, textes, d, s, bouts }) {
    const b = B[k]; b.images++; if (bouts.length === 0) return; b.avecFilet++;
    const T = textes.filter(q => !q.horsCarte); if (s.motRuban !== null) T.push({ genre: 'trait', texte: 'Coupe ici', x: s.motRuban.x - s.motRuban.l / 2, y: s.motRuban.y - s.motRuban.h / 2, l: s.motRuban.l, h: s.motRuban.h });
    for (const p of bouts) { const o = surLePoint(T, signesDe[k], p.x + p.l / 2, p.y + p.h / 2, d.e); b.points++; if (o.mot.length > 0) b.mot++; if (o.touche) b.touche++; if (o.marque) b.marque++; for (const q of o.mot) { const m = `${q.genre} : ${q.texte.replace(/\d+/g, 'N')}`; b.dits[m] = (b.dits[m] ?? 0) + 1; } }
  } });
  const p = partieEcranJ2('contact', graine, { duree: fin, decider: joueurDePlan(plan), voir }); for (const b of B) b.issue = p.issue.etat; return B;
}
/** Les bilans réunis par taille : les parts sur 100 points, et les mots qui couvrent le plus. */
export function reunir(L) {
  const T = {}; for (const b of L) { const r = T[`${b.taille}${b.garde ? '' : ' sans garde'}`] ??= { parties: 0, images: 0, avecFilet: 0, points: 0, mot: 0, touche: 0, marque: 0, dits: {} }; r.parties++; for (const k of ['images', 'avecFilet', 'points', 'mot', 'touche', 'marque']) r[k] += b[k]; for (const [m, n] of Object.entries(b.dits)) r.dits[m] = (r.dits[m] ?? 0) + n; }
  const pc = (a, b) => (b > 0 ? Math.round(1000 * a / b) / 10 : null);
  return Object.entries(T).map(([taille, r]) => ({ taille, parties: r.parties, images: r.images, avecFilet: r.avecFilet, points: r.points, mot: pc(r.mot, r.points), touche: pc(r.touche, r.points), marque: pc(r.marque, r.points), tenu: r.points > 0 && r.mot <= BORNE_244 * r.points, dits: Object.entries(r.dits).sort((a, b) => b[1] - a[1]).slice(0, 6) }));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, r = args.indexOf('--reunir'), dire = L => { for (const q of reunir(L)) console.log(JSON.stringify(q)); };
  if (r >= 0) dire(args.slice(r + 1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"plan"')).map(l => JSON.parse(l))));
  else {
    const [a, b = a] = opt('graines', '1-10').split('-').map(Number), tailles = opt('tailles', TAILLES.map(t => t.join('x')).join(',')).split(',').map(t => t.split('x').map(Number)), M = await chargerEcran204(), L = [];
    for (const plan of opt('plans', PLANS_204.join(',')).split(',')) for (let g = a; g <= b; g++) { const q = await mesurerBouts(plan, g, { tailles, fin: opt('fin', null) === null ? null : Number(opt('fin')), pas: Number(opt('pas', 10)), garde: !args.includes('--sans-garde'), M }); L.push(...q); if (args.includes('--json')) for (const c of q) console.log(JSON.stringify(c)); }
    if (!args.includes('--json')) dire(L);
  }
}
