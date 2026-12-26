import { appendFileSync } from 'node:fs'; import assert from 'node:assert/strict'; import { creerLecteur, EVENEMENTS, COMMANDES, RAISONS, EV_LARGEUR, EV_LIGNES } from '../../src/interface/lecteur-trame.js'; import { partieEcranJ2 } from '../../tools/arene-ecran.mjs'; import { donneesDe } from '../../tools/sondes/usure-s1.mjs';
function partieAuCoeur(graine, donnees) {
  let coeur = 0, avant = 0, dejaLa = 0;
  const r = partieEcranJ2('contact', graine, { source: donneesDe('contact', donnees), voir: vue => {
    let n = 0; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === 2) n++;
    for (let l = 0; l < EV_LIGNES; l++) { const b = l * EV_LARGEUR, E = vue.evenements; if (E[b] === EVENEMENTS.refus && E[b + 1] === COMMANDES.couper && E[b + 2] === RAISONS.coeur && n < avant) coeur++; else if (E[b] === EVENEMENTS.refus && E[b + 1] === COMMANDES.appeler && E[b + 2] === RAISONS.dejaLa) dejaLa++; }
    avant = n;
  } });
  assert.ok(dejaLa <= 1, `graine ${graine} : ${dejaLa} Appels vers un flocon déjà tenu`);
  return { ...r, coeur, dejaLa, refus: { ...r.refus, autres: r.refus.autres - coeur - dejaLa } };
}
const [a,b]=process.argv.slice(2).map(Number); for (let g=a;g<=b;g++){ let o; try { const r=partieAuCoeur(g,'lieu'); o={g,n:r.coupes?.length,refus:r.refus,coupes:r.coupes}; } catch (e) { o={g,e:String(e.message)}; } appendFileSync('out/c-lieux.jsonl',JSON.stringify(o)+'\n'); }
