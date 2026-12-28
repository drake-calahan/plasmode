// T2b-2, décision 260 (a, 6) : l'âge de ce que dit la ligne du bas, dans de vraies parties, une image par tic. Une phrase naît au tic de son événement ; elle peut attendre son tour (une autre phrase tient la
// ligne) et la fin d'une bulle ou d'une feuille. Vu par deux joueurs neufs : « une plaie l'arrête encore 0:33 », quinze secondes en retard, et « Tu as paré Azur » douze secondes après la parade.
//   nice -n 10 node tools/sondes/ligne-260.mjs <plan,plan|scripte> <a-b> [lieu]
// Une ligne par partie : `cles`, par sorte de phrase : `n` nées, `dites`, `ages` à leur première image (s), `reprise`, l'âge à la dernière image où elle est revenue après une absence d'une seconde au
// moins ; `nombre`, les images où un nombre écrit n'est plus celui de l'instant depuis plus d'une seconde.
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { chargerEcran204, ecranSansPage } from './carte-204.mjs';

export async function mesurerLigne(plan, graine, { lieu = 'contact', duree = null, taille = [1400, 966], pas = 1, voir = null } = {}) {
  const M0 = await chargerEcran204(), nees = [], cles = {}; let tic = 0, avant = null, images = 0, pleines = 0, nombre = 0; const fautes = [];
  const M = { ...M0, creerRessenti: (...a) => { const r = M0.creerRessenti(...a), lire = r.annonces.bind(r); return Object.assign(Object.create(r), { annonces() { const L = lire(); for (const o of L) if (!nees.some(q => q.a === o)) nees.push({ a: o, tic, dite: -1, vue: -1, retour: 0, texteNe: o.texte }); return L; } }); } };
  const suivre = ({ k, vue, ligne, bulle, ressenti }) => {
    if (k !== 0) return; images++; if (ligne === null) { avant = null; return; } pleines++;
    const q = nees.find(o => o.a === ligne.source) ?? null, ne = q !== null ? q.tic : ligne.ne ?? null, age = ne === null ? 0 : (vue.tic - ne) / 10;
    const c = cles[ligne.cle ?? ligne.id] ??= { n: 0, dites: 0, ages: [], reprise: 0 };
    if (q !== null) { if (q.dite < 0) { q.dite = vue.tic; } else if (vue.tic - q.vue >= 10) q.retour = age; q.vue = vue.tic; }
    else if (avant !== ligne.id) { c.dites++; c.ages.push(age); }
    if (/\d/.test(ligne.texte)) { const vrai = q !== null && typeof q.a.relire === 'function' ? q.a.relire() : null; if (vrai !== null ? vrai !== ligne.texte : /encore |dans \d|part dans/i.test(ligne.texte) && ligne.source !== undefined && age > 1) { nombre++; if (fautes.length < 5) fautes.push([vue.tic, age, ligne.texte]); } }
    avant = ligne.id; voir?.({ vue, ligne, bulle, age, ressenti });
  };
  const ecran = ecranSansPage(M, { lieu, tailles: [taille], signes: true, serre: pas, pas: 1e9, suivre, rendre() {} });
  const p = partieEcranJ2(lieu, graine, { duree, ...(plan === 'scripte' ? {} : { decider: joueurDePlan(plan) }), voir: vue => { tic = vue.tic; ecran(vue); } });
  for (const q of nees) { const c = cles[q.a.cle] ??= { n: 0, dites: 0, ages: [], reprise: 0 }; c.n++; if (q.dite >= 0) { c.dites++; c.ages.push((q.dite - q.tic) / 10); c.reprise = Math.max(c.reprise, q.retour); } }
  return { quoi: 'ligne', plan, graine, lieu, issue: p.issue.etat, images, pleines, nombre, fautes, cles };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , plans = '', graines = '', lieu = 'contact'] = process.argv, q = /^(\d+)-(\d+)$/.exec(graines); if (q === null) { console.error('usage : node tools/sondes/ligne-260.mjs <plans> <a-b> [lieu]'); process.exit(2); }
  for (const plan of plans.split(',')) for (let g = +q[1]; g <= +q[2]; g++) console.log(JSON.stringify(await mesurerLigne(plan, g, { lieu })));
}
