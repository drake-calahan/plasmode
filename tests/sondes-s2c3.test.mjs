// Tâche S1-2c3 (docs/v2/s1/lot-s1-2c3.md) : les fumées de ses sondes.
import './aides/contact-avant-266.mjs';   // (décision 266 : les parties qu'il rejoue ont été vues sur le lieu d'avant, sans [Hâter], le Trésor à 0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mesurerCoeurMerci } from '../tools/sondes/coeur-merci-s2c3.mjs';
import { propositionsDe, resumer } from '../tools/sondes/propositions-s2c3.mjs';

// (Refait à la décision 186 (i) : sous la conduite de 171, 175 à 179, la partie de la graine 5 n'y arrive plus ; avant, s1-2c3-coeur-merci-g5.json, tic 2 353.
// Refait à la décision 191 (a) : le cœur de Premier contact ne marche que sur ordre, le plan « vivres » n'y arrive plus de 1 à 14 ; avant, s1-2f-coeur-merci-g10.json, tic 3 893.
// Refait aux décisions 197 (a) et (b), même plan : un ordre gratuit le reste jusqu'au bout ; avant, t2b1a-coeur-merci-g12.json, tic 3 623.
// Refait à la décision 199 (b), même plan : l'Appel va droit ; avant, t2b1a-coeur-merci-g13.json, tic 4 233.
// Refait au lot T2b-7, décision 210, même graine et même plan : un compte pressé redescend, il ne repart plus de zéro, et la merci tombe deux secondes plus tôt ; avant, t2b1c-coeur-merci-g6.json, tic 2 123.
// Refait au lot T2b-9, décision 215 (d), même graine et même plan : une coupe d'Azur tombe avec la cellule qui la portait ; avant, t2b7-coeur-merci-g6.json, tic 2 103.
// Refait au lot T3-1, décision 230 (b), même plan : l'ordre du cœur ne tombe plus quand sa cible sort du corps, la graine 6 n'y arrive plus ; avant, t2b9-coeur-merci-g6.json, tic 3 093.
// Refait au lot T2b-2, décision 253 (a), même plan : le nouveau lieu ; avant, t31-coeur-merci-g9.json, tic 3 113)
test('fumée : tools/sondes/coeur-merci-s2c3.mjs refait le journal du cœur à la merci d\'Azur, celui de tests/donnees/t2b2-coeur-merci-g12.json ; arrêtée avant, elle dit « jamais »', () => {
  const garde = JSON.parse(readFileSync(new URL('./donnees/t2b2-coeur-merci-g12.json', import.meta.url), 'utf8')), r = mesurerCoeurMerci(garde.graine, { plan: 'assaut' });
  assert.deepEqual([r.graine, r.ticMerci, r.journal], [garde.graine, garde.ticMerci, garde.journal]);
  assert.deepEqual(mesurerCoeurMerci(5, { fin: 60 }), { graine: 5, ticMerci: null, journal: [] });
});
test('fumée : tools/sondes/propositions-s2c3.mjs suit une partie jouée : la première proposition du Dédale paraît au tic, à la place et pour la durée du relevé ; le résumé les compte par lieu', () => {
  const releve = readFileSync(new URL('../docs/v2/s1/releves/s2c3-propositions.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  // (refondu, décision 209, lot T2b-6 : [D'abord], la première du Détour, se tait ; celle du Dédale est la Route, au tic 65. Forme d'avant : 'detour', les deux fois)
  const garde = releve.find(o => o.lieu === 'dedale' && o.graine === 1 && o.joueur === 'ecran'), premiere = garde.dites[0], r = propositionsDe('dedale', 1, 'ecran', { duree: premiere.tic + 80 });
  assert.deepEqual([r.dites[0].id, r.dites[0].tic, r.dites[0].ici, r.dites[0].s], [premiere.id, premiere.tic, premiere.ici, premiere.s]);
  assert.ok(r.lectures > 0 && r.ms >= 0);
  const R = resumer([r, { ...r, graine: 2, dites: [] }]);
  assert.deepEqual([R['dedale ecran'].parties, R['dedale ecran'][premiere.id], R['dedale ecran'].parPartie], [2, 1, Math.round(r.dites.length / 2 * 10) / 10]);
});
test('fumée : tools/sondes/viser-163.mjs, VISER=peau QUI=toi — les pixels jaunes de ton corps, à ta cellule la plus proche ; le relevé tient sous PORTEE_PEAU (98 sur 100), et l\'aimant de la souris en laissait plus d\'un sur quatre', async () => {
  const { PORTEE_PEAU } = await import('../src/interface/visee.js'), lire = f => readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.match(lire('../tools/sondes/viser-163.mjs'), /process\.env\.QUI === 'toi'/);
  const l = lire('../docs/v2/s1/releves/s2c3-peau-toi.jsonl').trim().split('\n').map(x => JSON.parse(x)); assert.ok(l.length >= 6);
  for (const o of l) { assert.equal(o.qui, 'toi'); assert.ok(o.tout.q98 <= PORTEE_PEAU && o.fil.q98 <= PORTEE_PEAU, o.scene); assert.ok(o.manques > 0.25, o.scene); }
});
// (Refondu à la décision 186 (i) : Azur y rejoue ses ordres de ce jour-là, `azurDe`. Forme d'avant : `jouerSaPartie(P, tic, O, jeu)`, sa conduite décidait)
// (VISER=rates sur la vraie page, 1400 × 966 : 2 ordres sur 7 au lieu de 7 ; sous 161 k ses Appels suivaient les odeurs, et son doigt partait d'à côté de son corps)
test('les sondes de la décision 163 rejouent la partie du joueur neuf sous la règle de son jour : à chacun de ses ordres ratés, le corps qu\'il avait à l\'écran', async () => {
  const { RATES, azurDe, ordresAvant, jouerSaPartie } = await import('../tools/sondes/viser-163.mjs'), { rejouerNeuf, rendreAzur } = await import('./aides/rejeu-neuf.mjs'), { lireLieu } = await import('./aides/s1.mjs');
  const jeu = { ...await import('../src/jeu/partie.js'), rendreAzur }, lire = f => readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.equal(typeof jouerSaPartie, 'function', 'viser-163.mjs : jouerSaPartie, pas encore');
  for (const [graine, tic] of new Map(RATES.map(r => [r.graine, r.tic]))) {
    const P = jeu.creerPartie(lireLieu('contact'), { graine }); jouerSaPartie(P, tic, ordresAvant(graine, tic), jeu, azurDe(graine));
    const m = jeu.mondeDe(P), sien = jeu.mondeDe(rejouerNeuf(graine, { fin: tic })); assert.equal(m.tic, tic);
    assert.equal(m.proprio.reduce((n, p, i) => n + (p !== sien.proprio[i] ? 1 : 0), 0), 0, `graine ${graine}, tic ${tic} : des cellules d'écart`);
  }
  // la page et les deux autres sondes passent par elle, ou par sa règle ; le journal d'une autre partie se rejoue sous la règle d'aujourd'hui
  assert.match(lire('../tools/sondes/viser-163.mjs'), /\(\$\{jouerSaPartie\}\)\(P, /); assert.match(lire('../tools/sondes/morsure-loin-163.mjs'), /jouerSaPartie\(P, r\.tic, /);
  for (const f of ['cause-163', 'morsure-loin-163', 'ordre-164']) assert.match(lire(`../tools/sondes/${f}.mjs`), /rendreAzur/);
  assert.match(lire('../tools/sondes/cause-163.mjs'), /e\.nom === 'odeurs'/);
});
// (165-1 rejoué, front au contact, 1400 × 966 : 91 Morsures sur 100, et sept feuilles que la sonde comptait comme des ordres manqués)
test('165-1 et 172 (b), fumée de viser-163.mjs, VISER=glissers : la feuille qu\'ouvre un glisser douteux compte à part si elle offre les deux ordres, celui du ruban d\'abord ; jamais comme une Morsure', async () => {
  const { douteOffert } = await import('../tools/sondes/viser-163.mjs'), f = o => ({ feuille: 'rivale', deux: true, dabord: false, ...o });
  assert.equal(typeof douteOffert, 'function', 'viser-163.mjs : douteOffert, pas encore');
  assert.deepEqual([douteOffert('morsure', f()), douteOffert('appel', f({ dabord: true }))], [true, true]);
  assert.equal(douteOffert('morsure', f({ dabord: true })), false, 'le ruban disait Morsure, la feuille met l\'Appel d\'abord');
  assert.equal(douteOffert('appel', f()), false); assert.equal(douteOffert('morsure', f({ deux: false })), false, 'la feuille d\'un toucher, sans l\'Appel');
  assert.equal(douteOffert('morsure', f({ feuille: null })), false);
  const src = readFileSync(new URL('../tools/sondes/viser-163.mjs', import.meta.url), 'utf8');
  assert.match(src, /deux: !!\(e\.feuille && e\.feuille\.sol && e\.feuille\.sol\.proche && e\.feuille\.sol\.cible\)/); assert.match(src, /morsures: bilan\.bleu\.glisser\.morsure \?\? 0, doutes, /);
});
// (lot T2b-4, décision 206 d : la bulle est en bas) P19 et P22 sont sorties avec leur code ; les relevés, d'avant, les gardent ; forme d'avant : suite('P', 24) entière, et les relevés égaux à la liste
// refondu à la tâche S1-2h (décision 188 a à c : O9 à O15, G14 à G16, P23 et P24 s'ajoutent) ; forme d'avant : suite('O', 8), suite('G', 13), suite('P', 22), et le seul relevé s2c3-mutations.jsonl
test('fumée : tools/sondes/mutations-s2c3.mjs porte l\'odeur suivie (O), Relier (R), le Cœur (C), les gestes directs (G), ce qui entoure les ordres (A) et les propositions (P) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-s2c3.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const lire = t => t.trim().split('\n').map(x => JSON.parse(x)), l = lire(r.stdout), suite = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`), sorties = ['P19', 'P22'], ids = [...suite('O', 15), ...suite('R', 14), ...suite('C', 6), ...suite('G', 16), ...suite('A', 7), ...suite('P', 24).filter(p => p !== 'P16' && p !== 'P17'), ...suite('B', 1)].filter(i => !sorties.includes(i));
  assert.deepEqual(l.map(m => m.id), ids); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-s2c3.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  // (P16 et P17 ôtées, lot T2b-6 : [Cœur] se tait)
  const releve = ['s2c3', 's2h'].flatMap(q => lire(readFileSync(new URL(`../docs/v2/s1/releves/${q}-mutations.jsonl`, import.meta.url), 'utf8')));
  assert.deepEqual(releve.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(releve.map(m => m.id)), new Set([...ids, ...sorties]));
});
