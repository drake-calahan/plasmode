// Cahier du jalon 2, J2-43 (a) et (b) sur les lieux, avec le Scripté (lot L, tâche 9 ; décision 90 g) : les outils de
// budget jouent les lieux 2 à 4 par leur Scripté (tools/automates/scriptes.mjs), sur des parties courtes (essais sans
// temps : aucune durée n'est jugée ici).
// - tools/perf.mjs --lieu detour|contact|lampe --automate scripte : le Scripté du lieu décide entre les tics chronométrés ;
// - tools/alloc.mjs --lieu <lieu> : la partie du Scripté, d'abord jouée pour tirer son journal, puis rejouée par
//   creerPartie(…, { journal }) (aucun objet du Scripté dans la mesure) ; la fidélité du rejeu est vérifiée (empreinte du
//   monde au dernier tic des deux parties) et le seuil du tic seul se déduit des événements comme sur les scènes ;
// - tools/desopt.mjs --lieu <lieu> : la partie du Scripté sous --trace-deopt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outil = nom => path.join(RACINE, 'tools', nom);
function lancer(args, options = []) {
  const r = spawnSync(process.execPath, [...options, ...args], { encoding: 'utf8', cwd: RACINE, maxBuffer: 1 << 26 });
  assert.equal(r.status, 0, `${args.join(' ')} : ${r.stderr}`);
  return r;
}
const lignesJson = sortie => sortie.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l));

test('perf --lieu <lieu> --automate scripte : le lieu joué par son Scripté, chaque tic rangé et marqué', () => {
  for (const lieu of ['detour', 'contact', 'lampe']) {
    const r = lancer([outil('perf.mjs'), '--lieu', lieu, '--automate', 'scripte', '--tics', '130', '--executions', '1']);
    const l = lignesJson(r.stdout).filter(x => x.mesure === 'partie');
    assert.equal(l.length, 1, lieu);
    const p = l[0];
    assert.equal(p.automate, 'scripte', lieu); assert.equal(p.tics, 130, lieu); assert.equal(p.executions, 1, lieu);
    assert.ok(Number.isInteger(p.decisions) && p.decisions >= 1, `${lieu} : le Scripté a décidé (${p.decisions})`);
  }
});

test('alloc --lieu <lieu> : la partie du Scripté rejouée par son journal, fidèle, et le seuil du tic seul rendu', () => {
  for (const lieu of ['detour', 'contact', 'lampe']) {
    const r = lancer([outil('alloc.mjs'), '--lieu', lieu, '--chauffe', '120', '--tics', '60', '--profil', '0'], ['--expose-gc']);
    assert.match(r.stdout, /le tic seul/, `alloc ${lieu}`);
    const j = r.stdout.match(/journal du Scripté : (\d+) commandes ; rejeu (fidèle|infidèle)/);
    assert.ok(j, `alloc ${lieu} : journal et fidélité du rejeu`);
    assert.ok(Number(j[1]) >= 1, `alloc ${lieu} : le Scripté a commandé`);
    assert.equal(j[2], 'fidèle', `alloc ${lieu} : rejeu`);
    const m = r.stdout.match(/événements du tic seul \(rejeu\) : (\d+) du corps, (\d+) des structures ; seuil \(J2-43 b\) : (\d+) octets/);
    assert.ok(m, `alloc ${lieu} : compte des événements et seuil`);
    assert.equal(Number(m[3]), 16384 + 100 * Number(m[1]) + 1024 * Number(m[2]));
  }
});

test('desopt --lieu <lieu> : la partie du Scripté sous --trace-deopt', async () => {
  const { desoptimisations } = await import('../tools/desopt.mjs');
  for (const lieu of ['detour', 'contact', 'lampe']) assert.ok(Array.isArray(desoptimisations({ lieu, tics: 70, apres: 0 })), `desopt ${lieu}`);
  const r = lancer([outil('desopt.mjs'), '--lieu', 'contact', '--tics', '70', '--apres', '0']);
  assert.match(r.stdout, /^lieu contact \(Scripté\) graine 1, 70 tics : \d+ désoptimisation\(s\) après le tic 0/m);
});
