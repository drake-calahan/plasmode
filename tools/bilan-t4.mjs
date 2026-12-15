// PLASMODE v2 — le bilan de la tâche T4 du J3 (décision 67), lu sur le relevé du run d'essais de la branche
// essais/contact-2026-12-11 (`node tools/releve-ci.mjs --run <id> --sortie docs/v2/j3/batteries/t4-2026-12-11/`).
// Lecture seule : il ne joue aucune partie. Rangé sous docs/v2/j3/batteries/t4-2026-12-11/ par T4 (a4e93a9), passé sous
// tools/ par la décision 74 (e) du J3, avec son essai de fumée (tests/outils-diagnostic.test.mjs).
//   node tools/bilan-t4.mjs [dossier du relevé ; docs/v2/j3/batteries/t4-2026-12-11/ par défaut]
// Essais : S0 (Scripté de j3), S1 (décision 67 a telle qu'écrite), P1 (proposition, hors décision), à la fin de j3 (7 200) ;
// F60 et F54 : fin datée à 6 000 et à 5 400, Scripté de j3. Règle 67 (b) : (1) borne basse de Wilson à 95 % de « privé
// perd » ≥ 0,80 ; (2) J2-38 10 sur 10 (graines 1 à 10) ; (3) aucune des campagnes 1 à 10 arrêtée à Premier contact par la
// fin datée.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { wilson } from './arene.mjs';

const D = process.argv[2] ?? new URL('../docs/v2/j3/batteries/t4-2026-12-11/', import.meta.url).pathname;
const lignes = {};
for (const f of readdirSync(D).filter(f => f.startsWith('c-') && f.endsWith('.jsonl'))) {
  const essai = f.slice(2).split('~')[0];
  for (const t of readFileSync(join(D, f), 'utf8').split('\n').filter(Boolean)) {
    const l = JSON.parse(t); if (l.resume || l.type === 'resume') continue;
    (lignes[essai] ??= []).push(l);
  }
}
const de = (e, c, v) => (lignes[e] ?? []).filter(l => l.critere === c && (v === undefined || l.variante === v)).sort((a, b) => a.graine - b.graine);
const camp = e => (lignes[e] ?? []).filter(l => l.critere === 'campagne');
const r3 = x => +x.toFixed(3);
const issueContact = (e, g) => { const v = camp(e).filter(l => l.campagne === g); const c = v.find(l => l.lieu === 'contact'); return c ? (c.gagne ? `gagne ${c.ticGagne}` : `${c.issue.cause} ${c.issue.tic}`) : (v.length ? `arrêtée avant (${v.at(-1).lieu} ${v.at(-1).issue.cause})` : 'absente'); };
const sortie = { a: {}, b: {} };

// (a) J2-38 sur 100 graines et campagnes 1 à 10, même run
for (const e of ['S0', 'S1', 'P1']) {
  const s = de(e, 'J2-38', 'scripte'), dix = s.filter(l => l.graine <= 10);
  sortie.a[e] = {
    parties: s.length, victoires: s.filter(l => l.gagne).length, avant6000: s.filter(l => l.gagne && l.ticGagne < 6000).length,
    dix: `${dix.filter(l => l.gagne && l.ticGagne < 6000).length}/${dix.length}`,
    dixDetail: dix.map(l => [l.graine, l.gagne ? l.ticGagne : l.issue.cause]),
    pasAvant6000: s.filter(l => !(l.gagne && l.ticGagne < 6000)).map(l => [l.graine, l.gagne ? l.ticGagne : `${l.issue.cause} ${l.issue.tic}`]),
    campagnes: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, issueContact(e, i + 1)])),
  };
}
// graines où S1 ou P1 diffère de S0 (avant 6 000)
const parG = e => Object.fromEntries(de(e, 'J2-38', 'scripte').map(l => [l.graine, l.gagne && l.ticGagne < 6000]));
for (const e of ['S1', 'P1']) {
  const a = parG('S0'), b = parG(e);
  sortie.a[e].gagneesEnPlus = Object.keys(b).filter(g => b[g] && !a[g]).map(Number);
  sortie.a[e].perduesEnPlus = Object.keys(b).filter(g => !b[g] && a[g]).map(Number);
}

// (b) les quatre bras à 6 000 et à 5 400
for (const [e, fin] of [['F60', 6000], ['F54', 5400]]) {
  const prive = de(e, 'J2-33', 'coupe'), nov = de(e, 'J2-32', 'novice'), scr = de(e, 'J2-38', 'scripte'), exp = de(e, 'J2-32', 'expert');
  const perd = prive.filter(l => !l.gagne).length, w = wilson(perd, prive.length);
  const dix = scr.filter(l => l.graine <= 10), dixOk = dix.filter(l => l.gagne).length;
  const arretees = Array.from({ length: 10 }, (_, i) => i + 1).filter(g => { const c = camp(e).find(l => l.campagne === g && l.lieu === 'contact'); return c && !c.gagne && c.issue.cause === 'finDatee'; });
  const bras = (v, nom) => ({ parties: v.length, victoires: v.filter(l => l.gagne).length, intervalle: wilson(v.filter(l => l.gagne).length, v.length).map(r3), nom });
  sortie.b[e] = {
    fin,
    prive: { parties: prive.length, defaites: perd, part: r3(perd / prive.length), wilson: w.map(r3), gagnees: prive.filter(l => l.gagne).map(l => [l.graine, l.ticGagne]) },
    novice: bras(nov, 'J2-32 novice'), scripte: { ...bras(scr, 'J2-38'), perdues: scr.filter(l => !l.gagne).map(l => [l.graine, `${l.issue.cause} ${l.issue.tic}`]) }, expert: { ...bras(exp, 'J2-32 expert'), perdues: exp.filter(l => !l.gagne).map(l => l.graine) },
    j238dix: `${dixOk}/${dix.length}`,
    campagnes: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, issueContact(e, i + 1)])),
    conditions: { wilsonBas080: w[0] >= 0.8, j238dixSurDix: dix.length === 10 && dixOk === 10, aucuneCampagneArretee: arretees.length === 0, arretees },
  };
  sortie.b[e].tient = Object.values(sortie.b[e].conditions).slice(0, 3).every(Boolean);
}
// troncature : l'issue à 5 400 est celle de 6 000 coupée à 5 400 (victoire avant 5 400), graine par graine
{
  const cle = l => `${l.critere}|${l.variante}|${l.graine}`, a = new Map((lignes.F60 ?? []).filter(l => l.critere !== 'campagne').map(l => [cle(l), l]));
  let n = 0, egales = 0; const ecarts = [];
  for (const l of (lignes.F54 ?? []).filter(l => l.critere !== 'campagne')) {
    const m = a.get(cle(l)); if (!m) continue; n++;
    const attendu = m.gagne && m.ticGagne < 5400;
    if (attendu === l.gagne && (!attendu || m.ticGagne === l.ticGagne)) egales++; else ecarts.push(cle(l));
  }
  sortie.troncature = { comparees: n, egales, ecarts: ecarts.slice(0, 20) };
}
// sans troncature à 7 200 : S0 (graines 1 à 100) contre F60 et F54 (Scripté de j3, mêmes graines)
{
  const s0 = new Map(de('S0', 'J2-38', 'scripte').map(l => [l.graine, l]));
  for (const [e, fin] of [['F60', 6000], ['F54', 5400]]) {
    let n = 0, eg = 0;
    for (const l of de(e, 'J2-38', 'scripte')) { const m = s0.get(l.graine); if (!m) continue; n++; const att = m.gagne && m.ticGagne < fin; if (att === l.gagne && (!att || m.ticGagne === l.ticGagne)) eg++; }
    sortie.troncature[`S0->${e}`] = { comparees: n, egales: eg };
  }
}
sortie.regle = sortie.b.F60?.tient ? 6000 : sortie.b.F54?.tient ? 5400 : 'retour au directeur (ni 6 000 ni 5 400 ne tient les trois conditions)';
console.log(JSON.stringify(sortie, null, 1));
