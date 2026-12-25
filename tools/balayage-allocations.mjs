// PLASMODE v2 — balayage des allocations d'un redessin de l'écran (arbitrages du directeur sur le cinquième contrôle du lot
// C, 08/12 à 4 h 45, point 4 : limite finale). Pour chaque fenêtre de 100 trames de la partie d'Éveil du journal j1-01-g1
// (première trame de 200 à 1 800, par pas de 100) et chaque variante connue (sans panneau ; carte de lecture au centre et
// sur un flocon, au doigt et à la souris ; question ; feuille ; trois Routes, tracée, en attente et posée), la mesure de tests/aides/allocations-ecran.mjs, chacune
// dans son processus (les mêmes drapeaux que l'essai ecran-allocations). Limite : au plus 256 octets par redessin avec un
// panneau, 96 sans panneau, 0 ramassage. npm test ne garde que les fenêtres 400 et 1 000 ; ce balayage est une batterie
// hors npm test.
//
//   node tools/balayage-allocations.mjs [--fenetres 200-1800] [--pas 100] [--parallele 4] [--variantes aucun,question,…]
// Une ligne JSON par mesure { variante, debut, parRedessin, ramassages, seuil, passe }, puis une ligne de bilan
// { mesures, echecs, pireAvec, pireSans, decision } (le pire de chaque famille, avec sa variante et sa fenêtre). Une
// fenêtre dure environ 4 s par variante : le balayage complet (136 mesures) se lance en tranches de fenêtres sur une
// machine chargée (par exemple --fenetres 200-700, 800-1300, 1400-1800).
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const SEUIL_SANS_PANNEAU = 96, SEUIL_AVEC_PANNEAU = 256;
export const VARIANTES = Object.freeze([
  ['aucun', '', []],
  ['lecture-centre-doigt', 'lecture', []],
  ['lecture-centre-souris', 'lecture', ['--souris']],
  ['lecture-flocon-doigt', 'lecture', ['--sur', 'flocon']],
  ['lecture-flocon-souris', 'lecture', ['--sur', 'flocon', '--souris']],
  ['question', 'question', []],
  ['feuille', 'feuille', []],
  ['route', '', ['--route']],   // (contre-s1-2c1.md, D3) sans panneau : le seuil de 96 octets
  ['relier', '', ['--relier']],   // (tâche S1-2c3) un Relier posé, un parti, le Cœur armé et ses cellules éclairées : le même seuil
]);
const AIDE = fileURLToPath(new URL('../tests/aides/allocations-ecran.mjs', import.meta.url));

/** Une mesure : la ligne JSON de allocations-ecran.mjs (2 000 redessins, --court). */
export function mesurer(panneau, options, debut) {
  return new Promise((resoudre, rejeter) => {
    execFile(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', '--min-semi-space-size=64', AIDE, '2000',
      ...(panneau ? [panneau] : []), ...options, '--debut', String(debut), '--court'],
    { encoding: 'utf8', timeout: 110000 }, (erreur, sortie, erreurs) => (erreur ? rejeter(new Error(`${erreur.message}\n${erreurs}`)) : resoudre(JSON.parse(sortie.trim().split('\n')[0]))));
  });
}

async function principal() {
  const args = process.argv.slice(2);
  const valeur = (nom, defaut) => { const i = args.indexOf(nom); return i < 0 ? defaut : args[i + 1]; };
  const [a, b] = valeur('--fenetres', '200-1800').split('-').map(Number);
  const pas = Number(valeur('--pas', 100)), parallele = Math.max(1, Number(valeur('--parallele', 4)));
  const choisies = valeur('--variantes', null)?.split(',');
  const variantes = VARIANTES.filter(([nom]) => !choisies || choisies.includes(nom));
  const travaux = [];
  for (let debut = a; debut <= (b ?? a); debut += pas) for (const v of variantes) travaux.push([v, debut]);
  const resultats = [];
  let suivant = 0;
  async function ouvrier() {
    while (suivant < travaux.length) {
      const [[nom, panneau, options], debut] = travaux[suivant++];
      const m = await mesurer(panneau, options, debut);
      const seuil = panneau ? SEUIL_AVEC_PANNEAU : SEUIL_SANS_PANNEAU;
      const r = { variante: nom, debut, parRedessin: Math.round(m.parRedessin * 100) / 100, ramassages: m.ramassages, seuil, passe: m.parRedessin <= seuil && m.ramassages === 0 };
      resultats.push(r);
      console.log(JSON.stringify(r));
    }
  }
  await Promise.all(Array.from({ length: parallele }, ouvrier));
  const pire = l => l.reduce((p, r) => (p === null || r.parRedessin > p.parRedessin ? r : p), null);
  const avec = resultats.filter(r => r.seuil === SEUIL_AVEC_PANNEAU), sans = resultats.filter(r => r.seuil === SEUIL_SANS_PANNEAU);
  const echecs = resultats.filter(r => !r.passe);
  const resume = r => (r ? { variante: r.variante, debut: r.debut, parRedessin: r.parRedessin } : null);
  console.log(JSON.stringify({ mesures: resultats.length, echecs: echecs.length, ramassages: resultats.reduce((s, r) => s + r.ramassages, 0),
    pireAvec: resume(pire(avec)), pireSans: resume(pire(sans)), decision: echecs.length === 0 ? 'passe' : 'echoue' }));
  if (echecs.length) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await principal();
