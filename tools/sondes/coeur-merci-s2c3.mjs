// Tâche S1-2c3 : le journal d'un joueur imprudent, qui mène son cœur au front d'Azur à Premier contact, jusqu'à ce qu'elle annonce
// « Dévorer ». tests/captures-s2c2.test.mjs et la scène h de tools/sondes/viser-163.mjs rejouent ce journal ; une règle qui change la partie
// le périme (décision 161 k) : il se refait ici. Le joueur suit un plan de plans-contact.mjs à l'écran (partieEcranJ2, gestes bruités ;
// « assaut », celui du journal d'avant, gagne depuis 161 k vers le tic 3 000, avant que son cœur arrive au front), mais n'envoie que ses
// Appels : il ne traite jamais le cœur d'Azur ; et il envoie chaque seconde son cœur, au vrai prix, vers la cellule de son corps la plus proche d'une cellule d'Azur.
//   node tools/sondes/coeur-merci-s2c3.mjs [--graines 1-12] [--plan vivres] [--fin 7200] [--journal <fichier>]
// Une ligne par graine : le tic de l'annonce, ou « jamais ». --journal : la partie de la première graine où elle tombe, jusqu'au tic d'après.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, journal as ordresDe, mondeDe, soumettreJoueur } from '../../src/jeu/partie.js';
import { distanceDansCorps } from '../../src/logique/coeur.js';
import { joueurDePlan } from './plans-contact.mjs';

/** Le plan, réduit à ses Appels. */
function appelsSeuls(plan) {
  const decide = joueurDePlan(plan);
  return (o, sortie) => { decide(o, sortie); let n = 0; for (const c of sortie) if (c.type === 'appeler') sortie[n++] = c; sortie.length = n; return n; };
}

const AZUR = 2, JOUEUR = 1, CADENCE = 10;

/** La cellule du corps que le cœur atteint, la plus proche d'une cellule d'Azur ; null s'il n'en a pas de plus proche que la sienne. */
function versElle(M) {
  const { L, N, proprio } = M, h = M.organismes[JOUEUR].etat.coeurs[0], siennes = [];
  for (let i = 0; i < N; i++) if (proprio[i] === AZUR) siennes.push(i);
  let mieux = -1, d2 = Infinity;
  for (let i = 0; i < N; i++) {
    if (proprio[i] !== JOUEUR) continue;
    let m = Infinity;
    for (const j of siennes) { const dx = (i % L) - (j % L), dy = Math.floor(i / L) - Math.floor(j / L), d = dx * dx + dy * dy; if (d < m) m = d; }
    if (m < d2 && distanceDansCorps(M, M.organismes[JOUEUR], h.cellule, i) >= 0) { d2 = m; mieux = i; }
  }
  return mieux < 0 || mieux === h.cellule ? null : { x: mieux % L, y: Math.floor(mieux / L) };
}

/** Une partie : `{ graine, ticMerci, journal }` ; ticMerci null si Azur n'annonce jamais « Dévorer » contre lui. */
export function mesurerCoeurMerci(graine, { fin = 7200, plan = 'vivres' } = {}) {
  let ticMerci = null, ordres = [];
  partieEcranJ2('contact', graine, {
    duree: fin, decider: appelsSeuls(plan),
    suivre: P => {
      const M = mondeDe(P);
      for (const e of evenements(P)) if (ticMerci === null && e.type === 'sortAnnonce' && e.acte === 'devorer' && e.cible === JOUEUR) { ticMerci = M.tic; ordres = ordresDe(P); }
      if (ticMerci !== null || M.tic % CADENCE !== 0) return;
      const c = versElle(M); if (c !== null) soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, ...c });
    },
  });
  return { graine, ticMerci, journal: ordres };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opt = (nom, defaut) => { const k = process.argv.indexOf(nom); return k < 0 ? defaut : process.argv[k + 1]; };
  const [a, b = a] = opt('--graines', '1-12').split('-').map(Number), fin = Number(opt('--fin', 7200)), plan = opt('--plan', 'vivres'), vers = opt('--journal', null);
  for (let g = a; g <= b; g++) {
    const r = mesurerCoeurMerci(g, { fin, plan }); console.log(`graine ${g} : ${r.ticMerci === null ? 'jamais' : `Azur annonce « Dévorer » au tic ${r.ticMerci}, ${r.journal.length} ordres`}`);
    if (vers === null || r.ticMerci === null) continue;
    writeFileSync(vers, `${JSON.stringify({ source: `tools/sondes/coeur-merci-s2c3.mjs --graines ${g} --plan ${plan} --fin ${fin} --journal`, lieu: 'contact', graine: g, ticMerci: r.ticMerci, journal: r.journal })}\n`); break;
  }
}
