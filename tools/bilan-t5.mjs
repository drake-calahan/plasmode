// PLASMODE v2 — le bilan de la tâche T5 du J3 (décision 72 : P1 porté dans le Scripté de Premier contact, fin datée à
// 6 000), lu sur le relevé du run d'essais de la branche essais/contact-t5-2026-12-12
// (`node tools/releve-ci.mjs --run <id> --sortie docs/v2/j3/batteries/t5-2026-12-12/`). Lecture seule : il ne joue aucune
// partie. Essai P60 : fin de Premier contact à 6 000, Scripté de j3 (P1) ; bras novice privé de Trancher (J2-33, variante
// coupe), novice (J2-32), Scripté (J2-38), expert (J2-32) ; campagnes 1 à 10.
// Règle de la décision 72 : si la borne basse de Wilson à 95 % de « privé perd » est sous 0,80, ou J2-38 sous 10 sur 10
// (graines 1 à 10), arrêt avant contact.json et retour au directeur avec les tables ; sinon la fin passe à 6 000. Les
// campagnes arrêtées à Premier contact par la fin datée sont la dette Z1 (décision 72), pas une condition.
//   node tools/bilan-t5.mjs [dossier du relevé ; docs/v2/j3/batteries/t5-2026-12-12/ par défaut] [essai ; P60 par défaut]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { wilson } from './arene.mjs';

const D = process.argv[2] ?? new URL('../docs/v2/j3/batteries/t5-2026-12-12/', import.meta.url).pathname;
const ESSAI = process.argv[3] ?? 'P60';
const lignes = [];
for (const f of readdirSync(D).filter(f => f.startsWith(`c-${ESSAI}~`) && f.endsWith('.jsonl'))) {
  for (const t of readFileSync(join(D, f), 'utf8').split('\n').filter(Boolean)) {
    const l = JSON.parse(t); if (l.resume || l.type === 'resume') continue;
    lignes.push(l);
  }
}
const de = (c, v) => lignes.filter(l => l.critere === c && l.variante === v).sort((a, b) => a.graine - b.graine);
const camp = lignes.filter(l => l.critere === 'campagne');
const r3 = x => +x.toFixed(3);
const issueContact = g => {
  const v = camp.filter(l => l.campagne === g), c = v.find(l => l.lieu === 'contact');
  return c ? (c.gagne ? `gagne ${c.ticGagne}` : `${c.issue.cause} ${c.issue.tic}`) : (v.length ? `arrêtée avant (${v.at(-1).lieu} ${v.at(-1).issue.cause})` : 'absente');
};
const bras = v => ({ parties: v.length, victoires: v.filter(l => l.gagne).length, intervalle: wilson(v.filter(l => l.gagne).length, v.length).map(r3) });

const prive = de('J2-33', 'coupe'), nov = de('J2-32', 'novice'), scr = de('J2-38', 'scripte'), exp = de('J2-32', 'expert');
const perd = prive.filter(l => !l.gagne).length, w = wilson(perd, prive.length);
const dix = scr.filter(l => l.graine <= 10), dixOk = dix.filter(l => l.gagne).length;
const nums = [...new Set(camp.map(l => l.campagne))].sort((a, b) => a - b);
const arreteesAuContact = nums.filter(g => { const c = camp.find(l => l.campagne === g && l.lieu === 'contact'); return c && !c.gagne && c.issue.cause === 'finDatee'; });
const sortie = {
  essai: ESSAI,
  prive: { parties: prive.length, defaites: perd, part: prive.length ? r3(perd / prive.length) : null, wilson: w.map(r3), gagnees: prive.filter(l => l.gagne).map(l => [l.graine, l.ticGagne]) },
  novice: bras(nov),
  scripte: { ...bras(scr), perdues: scr.filter(l => !l.gagne).map(l => [l.graine, `${l.issue.cause} ${l.issue.tic}`]) },
  expert: { ...bras(exp), perdues: exp.filter(l => !l.gagne).map(l => l.graine) },
  j238dix: `${dixOk}/${dix.length}`,
  j238dixDetail: dix.map(l => [l.graine, l.gagne ? l.ticGagne : `${l.issue.cause} ${l.issue.tic}`]),
  campagnes: Object.fromEntries(nums.map(g => [g, issueContact(g)])),
  arreteesAuContact,
  conditions: { wilsonBas080: w[0] >= 0.8, j238dixSurDix: dix.length === 10 && dixOk === 10 },
};
sortie.regle = sortie.conditions.wilsonBas080 && sortie.conditions.j238dixSurDix ? '6000' : 'arrêt (décision 72 : Wilson du privé sous 0,80 ou J2-38 sous 10 sur 10)';
console.log(JSON.stringify(sortie, null, 1));
