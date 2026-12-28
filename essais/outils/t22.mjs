// node essais/outils/t22.mjs NOM LIEU HATE PLANS A B K : les graines A+K, A+K+4, … ≤ B ; à lancer depuis l'arbre jugé
import { pathToFileURL } from 'node:url';
const { jouer } = await import(pathToFileURL(process.cwd() + '/tools/sondes/ouvertures-207.mjs').href);
const [,, nom, lieu, hate, plans, A, B, K] = process.argv;
for (const plan of plans.split(',')) for (let g = Number(A) + Number(K); g <= Number(B); g += 4) {
  try {
    const r = jouer('sans', plan, g, { lieu: JSON.parse(lieu), hate: JSON.parse(hate) });
    console.log(JSON.stringify({ bras: nom, plan, graine: g, etat: r.etat, cause: r.cause, tic: r.tic, ordres: r.ordres, coupes: r.coupes, siennes: r.siennes, refus: r.refus, t22: r.t22, merci: r.merci.length, parees: r.parees }));
  } catch (e) { console.log(`@echec ${nom} ${plan} ${g} ${String(e.stack).slice(0, 300).replace(/\n/g, ' ')}`); }
}
