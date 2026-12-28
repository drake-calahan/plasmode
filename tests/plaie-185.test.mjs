// Décision 185 du J3 (cahier, § 0.67) : la règle dit elle-même qu'une plaie arrête une pointe (PL_PLAIE, champ 53 de la trame). Une pointe ne vise qu'une cellule :
// si celle-là est dans une plaie, rien ne pousse, même quand sa voisine est libre ; l'écran voyait la voisine et disait « il attend du sucre ».
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs, série H.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { empreinteMonde } from '../src/logique/monde.js';
import * as F from '../src/logique/trame-format.js';
import { rejouerNeuf, lecteurDuMonde } from './aides/rejeu-neuf.mjs';

const racine = new URL('..', import.meta.url);
// la plaie, relue ici sans la règle (coupe.js) : le champ `cicatrice` du monde porte sa fin, modulo 65 536
const fermeDans = (m, i) => { const c = m.cicatrice[i]; return c === 0 ? 0 : (c - m.tic) & 0xffff; }, enPlaie = (m, i) => { const r = fermeDans(m, i); return r > 0 && r <= 1800; };

test('185 (a) : le bit PL_PLAIE est sur chaque pointe du joueur qui vise une cellule où une plaie refuse la naissance, et nulle part ailleurs ; surtout quand une cellule libre est à côté', () => {
  let lire = null, posees = 0, aCote = 0, fermee = null; const faux = [];
  rejouerNeuf(21, { joueur: 'e', fin: 2560, suivre(m) {
    if (m.tic < 2230 || m.tic % 3 !== 0) return;
    const v = (lire ??= lecteurDuMonde(m))();
    for (let i = 0; i < m.N; i++) {
      const dit = (v.porteeLame[i] & F.PL_PLAIE) !== 0, d = m.bdir[i], vrai = m.proprio[i] === 1 && m.front[i] === 1 && d < 8 && enPlaie(m, i + m.voisin[d]);
      if (dit !== vrai) faux.push([m.tic, i % m.L, (i / m.L) | 0, dit, vrai]);
      if (!dit) continue;
      posees++; if ([...m.voisin].some(k => m.proprio[i + k] === 0 && !m.mur[i + k] && !enPlaie(m, i + k))) aCote++;
    }
    // tant que la coupe n'est pas ouverte (la lampe laisse aussi des plaies), le bit reste, seul (décision 211-5 : avec le sol que la plaie ferme ; forme d'avant : `b & F.PL_PLAIE`)
    if (posees > 0 && fermee === null) { const mots = [...v.porteeLame].map(b => b & (F.PL_PLAIE | F.PL_SOL_EN_PLAIE)), f = m.notions; m.notions = f.filter(n => n !== 'coupe'); fermee = [...lire().porteeLame].every((b, i) => b === mots[i]); m.notions = f; }
  } });
  assert.deepEqual(faux.slice(0, 5), []); assert.equal(fermee, true); assert.ok(posees >= 50 && aCote >= 20, `${posees} posées, ${aCote} à côté d'une cellule libre`);
});

test('185 (b) 1 : écrire la trame ne touche pas à l\'état, à l\'octet, quand une plaie vient de se fermer devant une pointe et que la règle ne l\'a pas encore effacée', () => {
  let lire = null, vieilles = 0;
  rejouerNeuf(21, { joueur: 'e', fin: 2560, suivre(m) {
    let vieille = false;
    for (let a = 0, o = m.organismes[1]; a < o.n && !vieille; a++) { const i = o.liste[a], d = m.bdir[i]; if (m.front[i] === 1 && d < 8) { const j = i + m.voisin[d]; vieille = m.cicatrice[j] !== 0 && !enPlaie(m, j); } }
    if (!vieille) return;
    lire ??= lecteurDuMonde(m); vieilles++;
    const avant = empreinteMonde(m); lire(); assert.equal(empreinteMonde(m), avant, `tic ${m.tic}`);
  } });
  assert.ok(vieilles >= 1, `${vieilles} tics avec une plaie fermée et pas encore effacée`);
});

test('185 (b) 1 : aucune conduite ne lit PL_PLAIE ; l\'écran ne le lit que pour dire ce qui arrête un Appel', () => {
  const L = []; const parcourir = d => { for (const e of readdirSync(new URL(d, racine), { withFileTypes: true })) if (e.isDirectory()) parcourir(`${d}${e.name}/`); else if (/\.m?js$/.test(e.name) && readFileSync(new URL(d + e.name, racine), 'utf8').includes('PL_PLAIE')) L.push(d + e.name); };
  for (const d of ['src/', 'tools/automates/']) parcourir(d);
  assert.deepEqual(L.sort(), ['src/interface/arret.js', 'src/interface/offre.js', 'src/logique/coupe.js', 'src/logique/trame-format.js']);   // (offre.js, 276 d : [Poussée] dit la plaie devant l'épingle)
});
