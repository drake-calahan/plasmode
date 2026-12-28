// Aide des essais (lot T2b-28, décision 278 a du J3) : dans l'essai qui l'importe, l'usure d'un Appel compte comme avant la décision, même quand une autre épingle passe d'abord.
//
// Un essai qui rejoue une partie donnée (celle d'un joueur neuf, d'un journal, la graine et le tic d'un relevé) garde une règle ou une phrase, pas l'usure : sous la règle neuve, un Appel de plus vit, le
// corps va ailleurs, et l'instant qu'il regarde n'arrive plus. Il le garde ici tel quel, sous l'usure où il a été vu, comme contact-avant-253.mjs le fait du lieu. Ce qui juge le jeu livré (le Scripté et
// J2-38, les campagnes, la page, l'arène à l'écran), et ce qui juge l'usure ou « passe d'abord », ne l'importe pas.
//
// À importer en premier : ce processus et ceux qu'il lance lisent src/logique/intention.js sans l'appel du relevé (releverAttentes), et rien d'autre ne change. Une table de mutations lit le fichier tel
// qu'il est écrit, pour y trouver ses motifs. Les modules d'un essai sont tous lus avant que le premier s'exécute : l'essai se relance donc une fois, avec cette aide chargée avant lui, et rend le résultat.
import { registerHooks } from 'node:module';
import { spawnSync } from 'node:child_process';

const INTENTION = /\/src\/logique\/intention\.js$/, APPEL = 'if (org.id === 1) releverAttentes(monde, org, E);';
registerHooks({
  load(url, contexte, suite) {
    const r = suite(url, contexte); if (!INTENTION.test(url.split('?')[0])) return r;
    const texte = String(r.source instanceof Uint8Array ? Buffer.from(r.source) : r.source); if (texte.split(APPEL).length !== 2) throw new Error('attente-avant-278 : l\'appel du relevé n\'est plus là, une fois, dans intention.js');
    return { ...r, source: texte.replace(APPEL, '') };
  },
});
if (!(process.env.NODE_OPTIONS ?? '').includes(import.meta.url)) {
  process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ''} --import=${import.meta.url}`.trim();
  process.exit(spawnSync(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit' }).status ?? 1);
}
