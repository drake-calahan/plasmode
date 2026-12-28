// Tâche S1-2c2 : les mots de l'écran (décisions 164 h et 166 g du cahier du J3, § 0.46 et 0.47). L'écran disait « jeton » là où tout le reste
// dit « Appel » ; un deux-points commençait une ligne de la carte de début de Premier contact ; « Azur a dévoré ton cœur » taisait
// sa cause ; les mots de la barre d'ordres manquaient au lexique. Mutations : tools/sondes/mutations-s2c2.mjs.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerDocument, role, chercher } from './aides/dom.mjs';
import { creerHud, modeleHud, disposition } from '../src/interface/hud.js';
import { creerEcranJ2, carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { insecable } from '../src/interface/textes/typographie.js';
import { LEXIQUE, TERMES } from '../src/interface/textes/lexique.js';
import { rangLieu, CAMPAGNE } from '../src/interface/textes/campagne.js';
import { LIGNES_ACTE_I } from '../src/interface/textes/acte1.js';
import { casesBarre } from '../src/interface/ordres.js';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { vueDe, doigt, pageDe } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';
import { phrases, chaines, sourceDe, FICHIERS } from './aides/textes-ecran.mjs';

const conforme = t => { const m = relever(t.replaceAll('\u00a0', ' ')); assert.deepEqual(m, [], decrireManques(t, m)); };
const ORDINAIRE = / [;:!?»]|« /;

test('164 (h) : l\'écran ne dit jamais « jeton » au joueur : c\'est un Appel', async () => {
  const dites = await phrases(); assert.ok(dites.length > 900, `${dites.length} phrases relevées`);
  assert.deepEqual(dites.filter(p => /\bjetons?\b/i.test(p.texte)).map(p => `${p.ou} : ${p.texte}`), []);
  // celles qu'aucun appel n'atteint : le source
  const ecrites = FICHIERS.flatMap(f => chaines(sourceDe(f)).filter(c => /\bjetons?\b/i.test(c.texte.replace(/\$\{[^}]*\}/g, ''))).map(c => `${f}:${c.ligne} : ${c.texte}`));
  assert.deepEqual(ecrites, []);
});

test('164 (h) : pendant « Remplacer quelle épingle ? », l\'écran dit « Un Appel se libère en 6 s », et le bandeau compte les Appels', () => {
  const b = banc(); b.trame({ jetons: { libres: 0 } }); b.clic([40, 30]);
  const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, { j2: true, u1: true }), notions: TOUT });
  assert.ok(m.question, 'la question est ouverte'); assert.equal(m.question.texte, 'Remplacer quelle épingle ?');
  assert.equal(m.question.annonce, 'Un Appel se libère en 6 s'); conforme(m.question.annonce);
  b.trame({ jetons: { libres: 1, verrous: [{ fin: 340 }] } });
  const n = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, { j2: true, u1: true }), notions: TOUT });
  assert.match(n.bandeau.decompte, /^Appel libre dans /);
});

/** Tout ce qu'un élément montre de texte, nœud par nœud. */
const ecrits = racine => chercher(racine, () => true).flatMap(e => e.tagName === 'STYLE' ? [] : e.childNodes?.length > 0 || e.children?.length > 0 ? [] : [e.textContent]).filter(t => typeof t === 'string' && t !== '');

test('166 (g) : une espace insécable avant « : ; ? ! » dans toute la liste des textes, une fois passée à l\'écran', async () => {
  const dites = await phrases();
  let avec = 0;
  for (const p of dites) { const t = insecable(p.texte); if (ORDINAIRE.test(p.texte)) avec++; assert.ok(!ORDINAIRE.test(t), `${p.ou} : ${t}`); assert.equal(t.replaceAll('\u00a0', ' '), p.texte.replaceAll('\u00a0', ' '), 'rien d\'autre ne change'); }
  assert.ok(avec > 150, `la liste mord : ${avec} phrases en avaient une ordinaire`);
});

test('166 (g) : chaque écriture de l\'écran passe par là, au DOM et sur les deux toiles', () => {
  const dossier = new URL('../src/interface/', import.meta.url), nues = [];
  for (const f of readdirSync(dossier).filter(f => f.endsWith('.js'))) readFileSync(new URL(f, dossier), 'utf8').split('\n').forEach((l, k) => {
    const c = l.replace(/^\s*\/\/.*$/, '').replace(/^\s*\*.*$/, '').replace(/\/\*.*?\*\//g, '').replace(/ \/\/ .*$/, '');
    for (const m of c.matchAll(/\.textContent = ([^;]+)|createTextNode\(([^;]+)\)|\bfillText\(([^;]+)\)|\bn\.data = ([^;]+)/g)) {
      const quoi = (m[1] ?? m[2] ?? m[3] ?? m[4]).trim();
      if (/^''/.test(quoi) || /^insecable\(/.test(quoi) || quoi === 'STYLE' || /^CHIFFRES\[/.test(quoi)) continue;
      nues.push(`${f}:${k + 1} : ${quoi.slice(0, 60)}`);
    }
  });
  assert.deepEqual(nues, []);
});

test('166 (g) : vus à l\'écran — cartes de début et de fin de chaque lieu, gestes, feuilles, réponses et toiles : aucune ligne ne peut commencer par « : ; ? ! »', () => {
  const document = creerDocument(), b = banc(), controle = b.ctl, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const o = { j2: true, u1: true, barre: casesBarre(TOUT) }; hud.disposer(823, 707, o); ecran.disposer(823, 707, o);
  let lus = 0, doubles = 0;
  const lire = ou => { for (const t of ecrits(document.body)) { lus++; if (/\u00a0[;:!?]/.test(t)) doubles++; assert.ok(!ORDINAIRE.test(t), `${ou} : « ${t} »`); } };
  const image = () => { const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, o), notions: TOUT }); hud.image(m); ecran.image(m, b.vue, b.camera, b.etat(), {}); };
  CAMPAGNE.forEach((l, rang) => {
    for (const cause of ['objectif', 'finDatee', 'plusDeCellule', 'plusDeCoeur']) { ecran.fin({ genre: 'lieu', victoire: cause === 'objectif', rang, cause, tic: 2541, pic: 170, boutons: ['rejouer'], choix: null, azur: null }); lire(`fin ${l.lieu} ${cause}`); }
  });
  ecran.aide(() => {}, TOUT); lire('gestes'); ecran.cacher();
  for (const f of [() => b.ordre('dabord'), () => b.clic([40, 30]), () => b.ordre('route'), () => b.clic([76, 40]), () => b.clic([8, 70]), () => b.touche('Escape'), () => b.touche('Escape'), () => b.clic([60, 40]), () => b.trame({ jetons: { libres: 0 } }), () => b.clic([30, 30])]) { f(); image(); lire(f.toString()); }
  assert.ok(lus > 400 && doubles > 40, `${lus} textes lus, ${doubles} avec une insécable`);
});

test('pour-s1-2c, 166 (g) : la carte de début de Premier contact ne coupe plus « 6 s de suite : à ta merci » avant son deux-points', () => {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(1400, 966, { u1: true, j2: true }); ecran.disposer(1400, 966, { u1: true, j2: true });
  const l = CAMPAGNE[rangLieu('contact')], b = banc(), debut = LIGNES_ACTE_I.find(x => x.id === 'contact.debut').texte;
  assert.match(debut, /6 s de suite : à ta merci/);
  // la ligne du carnet qui ouvre le lieu, puis sa carte de titre, dont la page porte la même phrase
  hud.image(modeleHud({ vue: b.vue, etat: b.etat(), ligne: { voix: 'conseil', texte: debut }, camera: b.camera, disposition: disposition(1400, 966, { j2: true, u1: true }), notions: TOUT }));
  const dit = ecrits(role(document.body, 'carnet')).join('\n'); assert.match(dit, /suite\u00a0: à ta merci/, dit); assert.ok(!ORDINAIRE.test(dit), dit);
  ecran.titre({ titre: l.titre ?? 'Premier contact', question: 'Dévorer ou épargner ?', page: { titre: 'Jour 3 : elle', texte: debut }, notions: TOUT });
  const t = ecrits(document.body).join('\n'); assert.match(t, /épargner\u00a0\?/); assert.ok(!ORDINAIRE.test(t), t);
});

const CORPS = [...goutte(52, 52), ...segment(55, 52, 62, 52)], AZUR = segment(74, 60, 92, 60).map(([x, y]) => [x, y, 2]);
test('166 (g) : « Azur a dévoré ton cœur » dit sa cause à la carte de fin, et son nombre est celui de la règle', () => {
  for (const pas of [4, 6, 9]) for (const cause of ['plusDeCellule', 'plusDeCoeur']) {
    const s = creerSuiviAzur(), trame = (tic, evenements = []) => suivreAzur(vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [], tic, evenements, objectif: { id: F.OBJECTIFS.rivale, fin: 6000 }, j2: { ...codeAzur(CORPS.length, AZUR.length), voies: [0, pas, 40, 0] } })), s);
    trame(300); trame(310, [{ type: 'devore', a1: F.JOUEUR, a2: 2 }]);
    const carte = { genre: 'lieu', victoire: false, rang: rangLieu('contact'), cause, tic: 2541, pic: 170, boutons: ['rejouer'], choix: null, azur: s }, lignes = carteFinLieuModele(carte).lignes;
    assert.ok(lignes.some(l => new RegExp(`Azur a pressé ton cœur ${pas} s, puis l'a dévoré`).test(l)), `${cause}, ${pas} : ${lignes.join(' | ')}`);   // (refondu, lot T2b-7, décision 210-1. Forme d'avant : « 4 s de suite, puis l'a dévoré »)
  }
});

test('164 (h) : les mots de la barre d\'ordres (lot-s1-2c1 § 6) sont au lexique, avec « Passage ouvert » ; ceux de Relier et du Cœur viendront avec leurs cases', () => {
  const C = LEXIQUE['Commandes et boutons'];
  for (const t of ['Ordres', 'D\'abord', 'Prendre', 'Explorer', 'Servir d\'abord', 'Tenir ce bras', 'Tenir ce flocon', 'Rien à tenir ici', 'Passage ouvert', 'Tenir', 'Route', 'Envoyer', 'Annuler']) assert.ok(C.includes(t), t);
  assert.ok(LEXIQUE['Écrans'].includes('jalon'), 'jalon');
  for (const t of ['Ordres', 'D\'abord', 'Passage ouvert']) assert.ok(TERMES.includes(t));
  conforme('Ta case D\'abord est armée. Passage ouvert.'); conforme('La case Explorer.');
});

test('164 (h), 166 (g) : sur la toile aussi, ce qui s\'écrit garde son deux-points avec son mot', () => {
  const vue = vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [{ numero: 3, x: 60, y: 44, t0: 100 }], tic: 300, j2: codeAzur(CORPS.length, AZUR.length) }));
  const b = doigt(vue, { camera: { cx: 60, cy: 52, rayon: 40 } });
  const p = pageDe(vue, b.camera, { modele: m => { m.parees.push({ x: 60, y: 50, texte: 'Parée : elle ne coupe plus', t0: 300, age: 0 }); } });
  const e = p.ecrits.find(x => /Parée/.test(x.texte)); assert.ok(e); assert.equal(e.texte, 'Parée\u00a0: elle ne coupe plus');
});
