// PLASMODE v2 — le tic au Worker contre le tic au fil principal (cahier du J3, partie 1 § 5.5 ; lot C4 ; J3-14 c).
//   node tools/perf.mjs --fil --scene grandCorps --K 2 --cellules 5000 [--graine 1] [--chauffe 600] [--tics 600]
//                       [--executions 5]
// La scène grandCorps (100 × 100, `cellules` cellules nourries, K nutriments) est créée par partie.js derrière le portail
// (portail.js) : en mode « fil », dans un Worker de node:worker_threads (tools/fil-node.mjs, fil-logique.js) ; en mode
// « local », au fil principal. Chaque exécution est une paire : les deux modes l'un après l'autre (l'ordre alterne d'une
// paire à l'autre), chacun `chauffe` tics puis `tics` tics mesurés, un avancer(1) par tic (comme la page à 10 tics par
// seconde). Le temps d'un tic est celui d'avancerPartie, mesuré là où la partie tourne (le Worker, ou le fil principal) ;
// la durée murale de chaque demande (aller et retour du message compris) est relevée à côté. Rapport par paire :
// moyenne au Worker / moyenne au fil principal ; la médiane des paires est le chiffre (route 3 du § 2.1 : rapport entrelacé).
// Moins de 4 900 cellules vivantes à la fin d'une mesure : refusée (code 1). Charge relevée avant et après ; au-delà de 3
// (garde de la route 3), deux séries : si leurs médianes diffèrent de plus de 0,05, aucun verdict.
// Verdict (J3-14 c) : ≤ 1,15 « tenu sous charge » ; de 1,15 à 1,5 « au directeur » ; au-delà de 1,5 « plafond de vitesse ».
// Sortie : une ligne JSON. Les temps du conteneur sont « sous charge, sans valeur de coût » : seul le rapport compte.
import { loadavg } from 'node:os';
import { ouvrirPortail } from '../src/jeu/portail.js';
import { filNode } from './fil-node.mjs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';

const mediane = v => { const t = [...v].sort((a, b) => a - b), m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
const moyenne = v => v.reduce((a, b) => a + b, 0) / v.length;
const p99 = v => { const t = [...v].sort((a, b) => a - b); return t[Math.min(t.length - 1, Math.floor(0.99 * t.length))]; };

/** Une mesure dans un mode : `{ tics, moyenne, p99, murale, cellules, tic }` (ms par tic). */
export async function mesurerMode(mode, { K, cellules, graine, chauffe, tics }) {
  const portail = await ouvrirPortail({ mode, fabrique: filNode });
  if (portail.mode !== mode) throw new Error(`le portail s'est ouvert en mode ${portail.mode} au lieu de ${mode}`);
  try {
    await portail.creer({ scene: 'grandCorps', cellules, K }, { graine });
    const durees = [], murales = [];
    let derniere = null;
    for (let i = 0; i < chauffe + tics; i++) {
      const t0 = performance.now();
      const r = await portail.avancer(1);
      const t1 = performance.now();
      if (r.joues !== 1) throw new Error(`mode ${mode} : la partie s'arrête au tic ${i}`);
      if (i >= chauffe) { durees.push(r.duree); murales.push(t1 - t0); }
      if (r.trame !== null) {
        if (derniere !== null) portail.rendre(derniere.buffer);
        derniere = r.trame;
      }
    }
    const vue = creerLecteur().lire(derniere.buffer);
    let vivantes = 0;
    for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === 1) vivantes++;
    return { tics: durees.length, moyenne: moyenne(durees), p99: p99(durees), murale: moyenne(murales), cellules: vivantes, tic: vue.tic };
  } finally { await portail.fermer(); }
}

async function serie(o) {
  const paires = [];
  for (let k = 0; k < o.executions; k++) {
    const ordre = k % 2 ? ['fil', 'local'] : ['local', 'fil'], m = {};
    for (const mode of ordre) {
      m[mode] = await mesurerMode(mode, o);
      if (m[mode].cellules < 4900) {
        const e = new Error(`mesure refusée : ${m[mode].cellules} cellules vivantes au tic ${m[mode].tic} (mode ${mode}), moins de 4 900`);
        e.refus = true;
        throw e;
      }
    }
    paires.push({ ordre: ordre.join('→'), fil: m.fil, local: m.local, rapport: m.fil.moyenne / m.local.moyenne, rapportMural: m.fil.murale / m.local.murale });
  }
  return { paires, mediane: mediane(paires.map(p => p.rapport)), medianeMurale: mediane(paires.map(p => p.rapportMural)) };
}

/** Le verdict de J3-14 (c) sur une médiane de rapports. */
export function verdictFil(m) { return m <= 1.15 ? 'tenu sous charge' : m <= 1.5 ? 'au directeur' : 'plafond de vitesse'; }

/** tools/perf.mjs --fil : `o` porte scene, Kj, cellules, graine, chauffe, tics, executions (et executionsDonnees). */
export async function mesurerFil(o) {
  if (o.scene !== 'grandCorps') { console.error(`perf --fil : seule la scène grandCorps se mesure (--scene grandCorps), pas « ${o.scene} »`); process.exitCode = 2; return; }
  const p = {
    K: o.Kj ?? 2, cellules: o.cellules ? o.cellules[0] : 5000, graine: o.graine ?? 1,
    chauffe: o.chauffe ?? 600, tics: o.tics ?? 600, executions: o.executionsDonnees ? o.executions : 5,
  };
  const avant = loadavg()[0];
  const series = [];
  try {
    series.push(await serie(p));
    if (avant > 3 || loadavg()[0] > 3) series.push(await serie(p));   // garde de la route 3 : deux séries
  } catch (e) {
    if (e.refus) { console.error(e.message); process.exitCode = 1; return; }
    throw e;
  }
  const apres = loadavg()[0];
  const ecart = series.length === 2 ? Math.abs(series[0].mediane - series[1].mediane) : 0;
  const verdict = ecart > 0.05 ? 'sans verdict' : verdictFil(series.length === 2 ? Math.max(series[0].mediane, series[1].mediane) : series[0].mediane);
  console.log(JSON.stringify({
    mesure: 'J3-14 (c) : tic au Worker (node:worker_threads) / tic au fil principal',
    scene: { scene: 'grandCorps', K: p.K, cellules: p.cellules, graine: p.graine }, chauffe: p.chauffe, tics: p.tics, executions: p.executions,
    series, ecartSeries: series.length === 2 ? ecart : null, verdict, charge: { avant, apres }, note: 'sous charge, sans valeur de coût',
  }));
}
