// La ligne d'une coupe annoncée, sous les yeux du joueur (décision 215 d, réunion de T2b-9 et de T2b-4). Depuis 206 et 208 b 4, la carte n'écrit plus le geste et les bulles se posent à la ligne du bas, qui
// attend. Vu sur la vraie page, à la première coupe de la partie : « Cœur repu » puis « Flèche bleue » tenaient la place, « Touche les ciseaux » n'a paru qu'à deux secondes de la coupe, et « Pas de
// coupe » vingt-cinq secondes après elle. Une coupe annoncée n'a que six secondes : ce qui la dit, et ce qui dit sa fin, passe devant les bulles, dont le temps attend.
// Mutations : tools/sondes/mutations-t2b9.mjs, V1 à V11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerCarnet, avecAnnonces } from '../src/interface/carnet.js';
import { avecAttente, ligneDuBas } from '../src/interface/ligne-bas.js';
import * as BAS from '../src/interface/ligne-bas.js';
const bulleQuiReste = BAS.bulleQuiReste;
import { creerRessenti } from '../src/interface/ressenti.js';
import { CAUSES_RUPTURE } from '../src/interface/lecteur-trame.js';
import { mesurerCarte, chargerEcran204 } from '../tools/sondes/carte-204.mjs';
import { CORPS, lire } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), src = n => readFileSync(new URL(`../${n}`, import.meta.url), 'utf8');
const GESTE = 'Touche les ciseaux : ta Lame la pare.', REPU = { id: 'repu' }, CISEAUX = { id: 'signe-ciseaux' };

test('215 (d) : une ligne qui presse passe devant une bulle de première rencontre et la première fois d\'un signe ; celle des ciseaux, qui dit la même chose, reste ; les autres lignes attendent la bulle, comme avant', () => {
  const c = avecAttente(avecAnnonces(creerCarnet())); let vraie = true; c.commencer(0);
  const voir = (t, bulle) => { c.avancer(t); const b = bulleQuiReste(c, bulle); return [b?.id ?? null, net(ligneDuBas(c, b, t)?.texte)]; };
  c.annoncer({ cle: 'usure', texte: 'Une épingle est usée.' }, 1); assert.deepEqual(voir(1, REPU), ['repu', '']);
  c.annoncer({ cle: 'coupe', texte: GESTE, presse: true, tient: () => vraie }, 2);
  assert.deepEqual(voir(2, REPU), [null, GESTE]); assert.deepEqual(voir(3, { id: 'signe-recule' }), [null, GESTE]); assert.deepEqual(voir(4, CISEAUX), ['signe-ciseaux', '']); assert.deepEqual(voir(5, REPU), [null, GESTE]);
  vraie = false; assert.deepEqual(voir(6, REPU), ['repu', ''], 'elle n\'est plus vraie : la bulle revient'); assert.deepEqual(voir(7, null), [null, 'Une épingle est usée.']);
  assert.deepEqual([bulleQuiReste(null, REPU), bulleQuiReste(c, null)], [REPU, null], 'sans carnet, ou sans bulle');
});

test('215 (d) : la coupe tombée se dit tout de suite, elle aussi, comme la parée, et chaque fois : Azur attend vingt-quatre secondes entre deux ; une autre rupture attend son tour, et se tait trente secondes', () => {
  const corps = CORPS.filter(([x, y]) => x !== 58 || y !== 52), casse = cause => ({ type: 'rupture', a1: 1, a2: 52 * 104 + 58, a3: cause });
  const rompt = cause => { const r = creerRessenti(), dit = (tic, evenements = []) => { r.trame(lire([], { corps, tic, evenements })); return r.annonces().filter(a => a.cle.startsWith('rupture')); }; dit(359); return [dit(360, [casse(cause), casse(cause)]), dit(600, [casse(cause)])]; };
  const [c, d] = rompt(CAUSES_RUPTURE.coupeEtrangere), [u, w] = rompt(CAUSES_RUPTURE.usure);
  assert.deepEqual([c.length, d.length, u.length, w.length], [1, 1, 1, 0], 'deux cellules du même coup : une phrase');
  // (T2b-16, décision 244) Formes d'avant : « Rompu ici : coupe d'une rivale »
  for (const l of [...c, ...d]) { assert.match(l.texte, /^Rompu ici : une rivale t'a coupé/); assert.equal(l.presse, true); } assert.match(u[0].texte, /^Rompu ici/); assert.notEqual(u[0].presse, true);
});

test('215 (d) : la vraie partie d\'un joueur neuf, image par image : tant que sa première parade n\'est pas faite, chaque coupe annoncée a sa phrase en bas ; sa fin s\'y lit dans la seconde', async () => {
  // (refondu, décision 266 b : le Trésor part de 8 S, la partie de la graine 3 change, et sa coupe du tic 1 710 prend trois cellules sans rien détacher : « Azur a coupé : tu perds 3 cellules. », la fin que
  // fin-coupe-215 garde. Forme d'avant : sans elle)
  const M = await chargerEcran204(), FIN = /Tu as paré|Pas de coupe|n'a pas coupé|Pas d'autre coupe|une rivale t'a coupé|Azur a coupé : tu perds \d+ cellules?\./; let annonces = 0, fins = 0;
  for (const g of [2, 3]) {
    let la = false, sue = false, finie = -1;
    mesurerCarte(M, 'trancher', g, { tailles: [[1400, 966]], fin: 1750, signes: true, suivre({ vue, signes, ligne, bulle }) {
      const dit = net(bulle?.texte ?? ligne?.texte), ici = signes.pose.some(o => o.genre === 'coupeAzur');
      if (ici && !sue) { if (!la) annonces++; assert.match(dit, /Touche les ciseaux : ta Lame la pare\.$/, `graine ${g}, tic ${vue.tic}`); }
      if (la && !ici) finie = vue.tic; la = ici;
      if (finie >= 0 && !ici && vue.tic - finie === 5) { fins++; assert.match(dit, FIN, `graine ${g}, tic ${vue.tic}`); if (/Tu as paré/.test(dit)) sue = true; }
    } });
  }
  assert.ok(annonces >= 3 && fins >= 3, `${annonces} annonces, ${fins} fins`);
});

test('215 (d) : la page et la sonde d\'écran cèdent la place par la même règle, et arrêtent le temps de la bulle', () => {
  for (const f of ['src/jeu/principal.js', 'tools/sondes/carte-204.mjs']) { const s = src(f); assert.ok(/propositions\.proposition\(\) \?\? bulleQuiReste\(carnet, rencontres\.bulle\(\) \?\? /.test(s), f); assert.ok(/rencontres\.avancer\([^;]*cede\(rencontres\.bulle\(\)\)/.test(s), f); assert.ok(/premieres\.avancer\([^;]*cede\(premieres\.bulle\(\)\)/.test(s), f); }
});
