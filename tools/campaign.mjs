// joue toute la campagne avec le joueur scripté, génome cumulatif ; journal dans shots/campaign.log
import { spawnSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
const order = ['enzymes', 'membrane', 'fertile', 'cils', 'coeur', 'symbiose', 'venin', 'enzymes', 'membrane', 'spores', 'fertile', 'instinct', 'sillon', 'cils', 'coeur', 'symbiose', 'venin'];
const levels = (process.env.LEVELS || '2,3,4,5,6,7,8,9,10,11,12,13').split(',').map(Number);
const log = 'shots/campaign.log';
writeFileSync(log, 'campagne ' + new Date().toISOString() + '\n');
spawnSync('node', ['tools/cdp.mjs', 'tools/t/reload.mjs'], { encoding: 'utf8' });
for (const L of levels) {
  const picks = {}; for (let i = 0; i < L; i++) picks[order[i]] = (picks[order[i]] || 0) + 1;
  const r = spawnSync('node', ['tools/cdp.mjs', 'tools/t/human.mjs'], { encoding: 'utf8', env: { ...process.env, LEVEL: String(L), PICKS: JSON.stringify(picks), MAXT: process.env.MAXT || '480' } });
  appendFileSync(log, `--- boîte ${L + 1} ${JSON.stringify(picks)}\n${r.stdout}${r.stderr}\n`);
}
appendFileSync(log, 'FIN\n');
