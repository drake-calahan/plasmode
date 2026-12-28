// Décision 236 (d) du J3 (cahier, § 0.118), lot T2b-10 : ce que l'écran propose, un doigt l'obtient. Une vraie partie de Premier contact, et à des instants pris au passage, la même commande jouée par
// les mains de l'écran (src/interface/controle.js, la carte entière, aux trois tailles) : le trait de la Lame dans les deux sens, les ciseaux de la parade, à 12 px près, le bruit d'un doigt du
// dépôt (tests/aides/touchers.mjs). Borne : tous. Les autres gestes (Relier, le cœur, la Poussée, une épingle) se mesurent avec tools/sondes/doigt-236.mjs ; ils n'ont pas encore de borne.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b10.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mesurer, resumer, TAILLES } from '../tools/sondes/doigt-236.mjs';
import { BRUIT } from './aides/touchers.mjs';

test('236 (d) : dans une vraie partie, le trait proposé et la parade, faits au doigt à 12 px près, rendent la commande du programme, aux trois tailles et dans les deux sens', () => {
  // (T2b-20, décision 260 e : le sol à côté d'Azur ouvre la loupe, les parties de l'automate à l'écran changent) forme d'avant : la graine 504, où une seule coupe se propose maintenant à ces instants ; la 506 en a trois
  const m = mesurer('assaut', 506, { fin: 4200, pas: 300, ecarts: [0, BRUIT], gestesVus: ['coupe', 'parade'] }), c = resumer([m]);
  for (const [l] of TAILLES) for (const ecart of [0, BRUIT]) for (const [geste, n] of [['coupe', 4], ['parade', 2]]) {
    const [pareils, joues] = c[`${geste} ${l} ${ecart}`] ?? [0, 0]; assert.ok(joues >= n, `${geste}, ${l} px : ${joues} joués`);
    assert.equal(pareils, joues, `${geste}, ${l} px, à ${ecart} px près : ${JSON.stringify(m.ecarts.filter(q => q.geste === geste).slice(0, 2))}`);
  }
});
test('236 (d) : la page donne au contrôle le trait qu\'elle dessine, à chaque image', () => {
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /optionsEcranJ2\.trait = [^\n]+\n\s+controle\.proposer\(optionsEcranJ2\.trait\);/);
});
