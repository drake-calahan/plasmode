// Sonde du lot I5-carmin (décisions 78 f et 86 j : une sonde dont un chiffre est cité vit dans tools/sondes/, avec sa
// fumée dans tests/carmin-i5.test.mjs (10)) : Carmin joué par le Scripté (lot L3), le carnet de l'acte II nourri d'une
// trame par tic ; une ligne JSON par partie (les lignes attendues d'après les événements bruts, les lignes sorties, leurs
// débuts, l'issue), puis le résumé. Sous charge : les durées ne sont pas des mesures de coût.
//   node tools/sondes/carnet-carmin-i5.mjs [--graines 1-10] [--variantes complet,jardinier,sansCiterne] [--duree 7300]
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { prendreTrame, rendreTrame, etatPartie } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { decide } from '../../src/interface/automates/scripte.js';
import { creerCarnetActe2, COLONIES_CARMIN, DUREE_LIGNE } from '../../src/interface/carnet.js';
import { LIGNES_ACTE_II } from '../../src/interface/textes/acte2.js';
import { VOCATIONS_SITE } from '../../src/logique/trame-format.js';
import { jouerScripte } from '../automates/scriptes.mjs';

const CARMIN = JSON.parse(readFileSync(new URL('../../src/logique/lieux/carmin.json', import.meta.url), 'utf8'));
const NOTIONS = Object.freeze([...CARMIN.notions, ...(CARMIN.aides ?? [])]);
/** Les variantes du Scripté de Carmin (options de creerMemoireCarmin, lot L3). */
export const VARIANTES = Object.freeze({ complet: {}, jardinier: { jardinier: true }, sansCiterne: { sansCiterne: true } });
const offreCiterne = c => [c & 7, (c >> 3) & 7, (c >> 6) & 7].includes(VOCATIONS_SITE.citerne);

/**
 * Les lignes de Carmin attendues d'après les événements bruts de la partie (ceux d'evenements(P), dans l'ordre des tics)
 * et le tic de la première trame : id → tic du premier événement de son ancrage (la règle d'ANCRAGES_ACTE_II, écrite ici
 * une seconde fois sur les événements bruts, pour la confronter au carnet).
 */
export function attendues(evenements, premier = 0) {
  const a = {};
  const poser = (ids, tic) => { for (const id of ids) if (a[id] === undefined) a[id] = tic; };
  if (premier !== null) poser(['carmin.debut'], premier);
  for (const e of evenements) {
    if (e.type === 'gisementAtteint' && e.org === 1 && COLONIES_CARMIN.includes(e.numero)) poser(['carmin.colonie.aparte', 'carmin.colonie.conseil'], e.tic);
    else if (e.type === 'siteMur' && e.org === 1 && offreCiterne(e.cartes) && NOTIONS.includes('citerne')) poser(['carmin.siteMur'], e.tic);
    else if (e.type === 'organeActif' && e.org === 1 && e.vocation === VOCATIONS_SITE.citerne) poser(['carmin.citerne'], e.tic);
    else if (e.type === 'raidAnnonce') poser(['carmin.raid.aparte', 'carmin.raid.conseil'], e.tic);
    else if (e.type === 'lysat') poser(['carmin.lysat'], e.tic);
    else if (e.type === 'lieuGagne') poser(['carmin.gagne'], e.tic);
    else if (e.type === 'lieuPerdu') poser(['carmin.perdu'], e.tic);
  }
  const r = {};
  for (const l of LIGNES_ACTE_II) if (a[l.id] !== undefined) r[l.id] = a[l.id];
  return r;
}

/**
 * Joue Carmin à la graine `graine` avec le Scripté (options `options`) et le carnet de l'acte II nourri d'une trame par
 * tic. Rend `{ historique, sorties, ancrages, issue }`.
 */
export function jouerAvecCarnet(graine, { options = {}, duree = 7300 } = {}) {
  const lecteur = creerLecteur(), carnet = creerCarnetActe2({ lieu: 'carmin' }), ctx = { notions: NOTIONS }, bruts = [];
  let premier = null, dernier = 0;
  const nourrir = lue => {
    if (premier === null) premier = lue.tic;
    dernier = lue.tic / 10;
    carnet.trame(lue, dernier, ctx);
  };
  const suivre = (P, ev) => {
    for (const e of ev) bruts.push(e);
    const e = etatPartie(P);
    if (decide(e.tic) || e.pioche) return;   // la trame de ce tic est celle du Scripté (envelopper)
    const t = prendreTrame(P);
    if (t === null) return;
    nourrir(lecteur.lire(t.buffer));
    rendreTrame(P, t.buffer);
  };
  const envelopper = lue => { nourrir(lue); return lue; };
  const r = jouerScripte('carmin', { graine, duree, options: { ...options, envelopper }, suivre });
  carnet.avancer(dernier + DUREE_LIGNE * (LIGNES_ACTE_II.length + 1));
  const historique = carnet.historique;
  return { historique, sorties: historique.map(h => h.id), ancrages: attendues(bruts, premier), issue: r.issue };
}

/** Les sorties sont les ancrages, chacune une fois, jamais avant son événement, les lignes l'une après l'autre. */
export function conforme(r) {
  const s = r.sorties, k = Object.keys(r.ancrages);
  if (new Set(s).size !== s.length || s.length !== k.length || !k.every(id => s.includes(id))) return false;
  for (let i = 0; i < r.historique.length; i++) {
    const h = r.historique[i];
    if (h.debut < r.ancrages[h.id] / 10) return false;
    if (i > 0 && h.debut < r.historique[i - 1].debut + DUREE_LIGNE) return false;
  }
  return true;
}

function arguments_(argv) {
  const o = { graines: [1, 10], variantes: ['complet'], duree: 7300 };
  for (let k = 0; k < argv.length; k++) {
    if (argv[k] === '--graines') { const [a, b] = argv[++k].split('-').map(Number); o.graines = [a, b ?? a]; }
    else if (argv[k] === '--variantes') o.variantes = argv[++k].split(',');
    else if (argv[k] === '--duree') o.duree = Number(argv[++k]);
  }
  for (const v of o.variantes) if (!VARIANTES[v]) throw new RangeError(`variante inconnue « ${v} » (${Object.keys(VARIANTES).join(', ')})`);
  return o;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = arguments_(process.argv.slice(2));
  const resume = { parties: 0, gagnees: 0, perdues: 0, conformes: 0, lignes: {}, sousCharge: true };
  for (let g = o.graines[0]; g <= o.graines[1]; g++) {
    for (const v of o.variantes) {
      const t0 = Date.now();
      let r;
      try { r = jouerAvecCarnet(g, { options: VARIANTES[v], duree: o.duree }); } catch (err) {
        console.log(JSON.stringify({ graine: g, variante: v, erreur: String(err && err.message || err) }));
        continue;
      }
      const ok = conforme(r);
      console.log(JSON.stringify({
        graine: g, variante: v, issue: r.issue ? { etat: r.issue.etat, cause: r.issue.cause ?? null, tic: r.issue.tic } : null,
        ancrages: r.ancrages, sorties: r.sorties, debuts: r.historique.map(h => h.debut), conforme: ok,
        secondes: (Date.now() - t0) / 1000,
      }));
      resume.parties++;
      if (r.issue && r.issue.etat === 'gagne') resume.gagnees++; else if (r.issue && r.issue.etat === 'perdu') resume.perdues++;
      if (ok) resume.conformes++;
      for (const id of r.sorties) resume.lignes[id] = (resume.lignes[id] ?? 0) + 1;
    }
  }
  console.log(JSON.stringify({ resume }));
}
