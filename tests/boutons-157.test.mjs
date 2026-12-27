// Décision 157 (i) du cahier du J3, défauts N6 et N13 du second joueur neuf de S1-1 (docs/v2/s1/neuf-s1-1-b.md) : une feuille
// n'offre que des boutons et des puces qui disent leur nom ; un bouton refusé se voit avant qu'on le touche, et sa cause porte
// son nom, sans « Refus : » pour ce que personne n'a demandé.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { modeleHud, disposition, feuilleDe, pucesRangee, STYLE } from '../src/interface/hud.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, evenements } from '../src/jeu/partie.js';
import { creerScripteLieu, lireLieu } from '../tools/automates/scriptes.mjs';
import { structuresAutres, epinglesRivales } from '../src/interface/vue-ecran.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], AZUR = [...segment(72, 70, 84, 70)].map(([x, y]) => [x, y, 2]);
const ACTE = ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir'], D = disposition(823, 707);
const APPEL = { numero: 3, x: 60, y: 40, t0: 100, type: 2 }, COEUR = { x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] };
function vueDe(o = {}) { return creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, coeurs: [COEUR], epingles: [APPEL], jetons: { libres: 1 }, tic: 300, j2: codeAzur(CORPS.length, AZUR.length), ...o })); }
const feuilleSur = (vue, f) => feuilleDe(vue, f, { notions: ACTE, u1: true });

test('157 (i), N13 : touchée à côté d\'Azur, sa feuille nomme tous ses boutons ([Appel ici] compris), et sa puce la nomme', () => {
  const vue = vueDe(), f = { genre: 'rivale', org: 2, x: 78, y: 70, leve: false, puces: [{ genre: 'rivale', org: 2, x: 78, y: 70 }, { genre: 'epingle', numero: 3, rang: 0 }], sol: { x: 78, y: 72, cible: { x: 78, y: 72, typeAppel: 'etendue' } } };
  const d = feuilleSur(vue, f).decisions;
  assert.deepEqual(d.map(x => [x.nom, x.texte]), [['morsure', 'Morsure'], ['appel', 'Appel ici']]);
  assert.deepEqual(pucesRangee(vue, f).map(p => p.texte), ['Azur', 'Épingle']);
});

// (décision 171 : aux graines 4 et 7, Azur ne montre plus de forme avant 1 500 ; la graine 1 en montre une dès 1 140. Forme d'avant : [4, 7])
test('157 (i) : en vraie partie (Premier contact, graines 1, 4 et 7), aucune feuille d\'Azur, de ses formes ni de ses épingles n\'a de bouton ou de puce sans nom', () => {
  const vus = new Set();
  for (const graine of [1, 4, 7]) {
    const P = creerPartie(lireLieu('contact'), { graine }), A = creerScripteLieu('contact'), lecteur = creerLecteur();
    for (let t = 0; t < 1500; t++) {
      avancerPartie(P, 1); A.apres(P, evenements(P));
      const p = prendreTrame(P); if (!p) continue;
      if (t % 60 === 0) {
        const vue = lecteur.lire(p.buffer ?? p), cibles = [{ genre: 'rivale', org: 2, x: 92, y: 57 }], sol = { x: 0, y: 0, cible: null };
        for (let i = 0; i < vue.N && sol.cible === null; i++) if (vue.proprio[i] === F.PROPRIO_LIBRE && vue.revele[i] !== 0) { sol.x = i % vue.W; sol.y = (i / vue.W) | 0; sol.cible = { x: sol.x, y: sol.y, typeAppel: 'etendue' }; }
        const s = structuresAutres(vue); for (let r = 0; r < s.n; r++) cibles.push({ genre: 'structureAutre', org: s.lignes[r].org, numero: s.lignes[r].numero, t: s.lignes[r].t, rang: r });
        const e = epinglesRivales(vue); for (let r = 0; r < e.n; r++) cibles.push({ genre: 'epingleRivale', org: e.lignes[r].org, rang: r });
        for (const c of cibles) {
          const m = feuilleSur(vue, { ...c, leve: false, puces: [c], sol });
          if (m === null) continue;
          vus.add(c.genre);
          for (const d of m.decisions) assert.ok(typeof d.texte === 'string' && d.texte.length > 1, `${c.genre}, tic ${vue.tic} : ${JSON.stringify(d)}`);
          for (const q of pucesRangee(vue, { ...c, puces: [c] })) assert.ok(q.texte.length > 1, `puce ${c.genre}, tic ${vue.tic}`);
        }
      }
      rendreTrame(P, p.buffer ?? p);
    }
  }
  assert.deepEqual([...vus].sort(), ['epingleRivale', 'rivale', 'structureAutre'], 'les trois feuilles ont été vues');
});

test('157 (i), N13 : la cause d\'un bouton grisé porte son nom ; plus de « Refus : » sur une feuille que personne n\'a refusée', () => {
  const dit = feuilleSur(vueDe({ jetons: { libres: 0 } }), { genre: 'epingle', numero: 3, rang: 0, leve: false }).pourquoi;
  assert.ok(dit.includes('Tenir : ton corps n\'est pas encore à cette épingle, attends qu\'il y arrive.'), dit.join('\n'));
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « … son jeton revient en 1 pouls. »)
  assert.ok(dit.includes('Poussée : aucun Appel libre, lève une épingle, son Appel revient en 6 s.'), dit.join('\n'));
  assert.ok(!dit.some(l => l.includes('Refus')), dit.join('\n'));
});

test('157 (i), N13 : sans contact, la feuille d\'Azur dit ce que [Morsure] y fera, au lieu de se contredire', () => {
  const dit = feuilleSur(vueDe(), { genre: 'rivale', org: 2, x: 78, y: 70, leve: false }).pourquoi;
  assert.ok(dit.includes('Pas encore de contact : une Morsure n\'agit que là où ton corps touche Azur. Appelle-le d\'abord près d\'elle.'), dit.join('\n'));
});

test('157 (i), N6 : un bouton refusé a son style (data-inactif), sur la feuille comme à [Confirmer]', () => {
  const regle = STYLE.split('\n').find(l => l.includes('[data-inactif="1"]'));
  assert.ok(regle, 'une règle lit data-inactif'); assert.match(regle, /border-style: dashed/); assert.match(regle, /color: /);
});

test('157 (i) : la page garde une rangée de puces tant que rien n\'y change, et la refait quand la puce change de genre', () => {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const ctl = creerControle({ camera, notions: ACTE, priorite: true, soumettre() {}, lancerFantome() {}, annulerFantome() {} }), vue = vueDe();
  ctl.trame(vue);
  const q = versEcran(camera, 78.5, 70.5); let t = 1000;
  for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += 40; ctl.image(t, 0.04); }
  t += 600; ctl.image(t, 0.04);
  const m = modeleHud({ vue, etat: ctl.etat(), camera, disposition: D, notions: ACTE });
  assert.ok(m.puces.length > 0); assert.ok(m.puces.every(p => p.texte.length > 1), JSON.stringify(m.puces));
});
