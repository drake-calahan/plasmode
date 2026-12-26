// PLASMODE v2 — la sonde du lot I5-dédale du J3 (cahier du jalon 3, partie 5 § 4 et § 10.C, J3-98 pour Le dédale ;
// décision 44 : chaque texte neuf a son événement d'ancrage mesuré sur les parties du Scripté), versée au dépôt par les
// décisions 78 (f) et 86 (j). Pour chaque graine et chaque variante du Scripté du Dédale (complet ; autoCoupe ; sansDeplacer,
// options du lot L2), la partie est jouée par jouerScripte avec le carnet de l'acte II (creerCarnetActe2) nourri d'une trame
// par tic, comme à la page : aux tics où le Scripté décide (tic 0, fins de pouls, pioche ouverte), la trame qu'il lit
// (option `envelopper`) ; aux autres, une trame prise par la sonde (prendreTrame, rendue aussitôt). En parallèle, les
// événements bruts de la partie (evenements) disent quand chaque ligne doit sortir (`attendues`) ; la partie finie, le carnet
// avance jusqu'à ce que sa file soit vide.
//
// Usage : nice -n 19 node tools/sondes/carnet-dedale-i5.mjs [--graines a-b] [--variantes complet,autoCoupe,sansDeplacer]
//         [--duree t]
//   (graines 1-10, les trois variantes, 7 300 tics par défaut). Une ligne JSON par partie : graine, variante, issue (etat,
//   cause, tic, pic), ancrages (id → tic de son premier événement), sorties (les lignes du carnet, dans l'ordre), debuts
//   (secondes), page13 (le tic où la page du jour 13 s'ouvre, ou null), conforme (les sorties sont les ancrages, chacune une
//   fois, jamais avant son événement), secondes ; puis { resume }. Les temps sont mesurés sous charge.
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { prendreTrame, rendreTrame, etatPartie } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { decide } from '../../src/interface/automates/scripte.js';
import { creerCarnetActe2, CULS_DE_SAC_DEDALE, DUREE_LIGNE } from '../../src/interface/carnet.js';
import { LIGNES_ACTE_II } from '../../src/interface/textes/acte2.js';
import { jouerScripte } from '../automates/scriptes.mjs';

const DEDALE = JSON.parse(readFileSync(new URL('../../src/logique/lieux/dedale.json', import.meta.url), 'utf8'));
const NOTIONS = Object.freeze([...DEDALE.notions, ...(DEDALE.aides ?? [])]);
/** Les variantes du Scripté du Dédale (options de creerMemoireDedale, lot L2). */
export const VARIANTES = Object.freeze({ complet: {}, autoCoupe: { autoCoupe: true }, sansDeplacer: { sansDeplacer: true } });

/**
 * Les lignes du Dédale attendues d'après les événements bruts de la partie (`evenements` : ceux d'evenements(P), dans
 * l'ordre des tics) et le tic de la première trame (`premier`) : id → tic du premier événement de son ancrage (la règle
 * d'ANCRAGES_ACTE_II, écrite ici une seconde fois sur les événements bruts, pour la confronter au carnet).
 */
export function attendues(evenements, premier = 0) {
  const a = {};
  const poser = (ids, tic) => { for (const id of ids) if (a[id] === undefined) a[id] = tic; };
  if (premier !== null) poser(['dedale.debut'], premier);
  for (const e of evenements) {
    if (e.type === 'coeurAffame' && e.org === 1) poser(['dedale.faim'], e.tic);   // (décision 191 a ; avant : coeurDeplace, cause faim)
    else if (e.type === 'coeurDeplace' && e.cause === 'commande') poser(['dedale.marche'], e.tic);
    else if (e.type === 'gisementAtteint' && e.org === 1 && CULS_DE_SAC_DEDALE.includes(e.numero)) poser(['dedale.culDeSac.aparte', 'dedale.culDeSac.conseil'], e.tic);
    else if (e.type === 'retracte' && e.org === 1) poser(['dedale.rendu.aparte', 'dedale.rendu.conseil'], e.tic);
    else if (e.type === 'siteMur' && e.org === 1) poser(['dedale.siteMur'], e.tic);
    else if (e.type === 'lieuGagne') poser(['dedale.gagne'], e.tic);
    else if (e.type === 'lieuPerdu') poser(['dedale.perdu'], e.tic);
  }
  // l'ordre des lignes de LIGNES_ACTE_II
  const r = {};
  for (const l of LIGNES_ACTE_II) if (a[l.id] !== undefined) r[l.id] = a[l.id];
  return r;
}

/**
 * Joue Le dédale à la graine `graine` avec le Scripté (options `options`, données
 * `source`, celles du lieu livré par défaut) et le carnet de l'acte II nourri d'une trame par
 * tic. Rend `{ historique, ancrages, issue, page13, sorties }` : historique, les lignes sorties ({ id, voix, texte, debut }) ;
 * ancrages, attendues(…) ; page13, le tic où la page du jour 13 s'ouvre (carnet.page()), ou null.
 */
export function jouerAvecCarnet(graine, { options = {}, duree = 7300, source = null } = {}) {
  const lecteur = creerLecteur(), carnet = creerCarnetActe2({ lieu: 'dedale' }), ctx = { notions: NOTIONS }, bruts = [];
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
  const r = jouerScripte('dedale', { graine, duree, options: { ...options, envelopper }, suivre, ...(source === null ? {} : { source }) });
  // la partie finie : la file du carnet se vide
  carnet.avancer(dernier + DUREE_LIGNE * (LIGNES_ACTE_II.length + 1));
  const historique = carnet.historique, p = carnet.page();
  return {
    historique, sorties: historique.map(h => h.id), ancrages: attendues(bruts, premier), issue: r.issue,
    page13: p === null ? null : Math.round(p.temps * 10),
  };
}

/** Les sorties sont les ancrages, chacune une fois, jamais avant son événement, les lignes l'une après l'autre. */
function conforme(r) {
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
  const o = { graines: [1, 10], variantes: Object.keys(VARIANTES), duree: 7300 };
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
  const resume = { parties: 0, gagnees: 0, perdues: 0, conformes: 0, page13: 0, lignes: {}, sousCharge: true };
  for (let g = o.graines[0]; g <= o.graines[1]; g++) {
    for (const v of o.variantes) {
      const t0 = Date.now(), r = jouerAvecCarnet(g, { options: VARIANTES[v], duree: o.duree });
      const ok = conforme(r);
      console.log(JSON.stringify({
        graine: g, variante: v, issue: { etat: r.issue.etat, cause: r.issue.cause ?? null, tic: r.issue.tic, pic: r.issue.pic },
        ancrages: r.ancrages, sorties: r.sorties, debuts: r.historique.map(h => h.debut), page13: r.page13, conforme: ok,
        secondes: (Date.now() - t0) / 1000,
      }));
      resume.parties++;
      if (r.issue.etat === 'gagne') resume.gagnees++; else if (r.issue.etat === 'perdu') resume.perdues++;
      if (ok) resume.conformes++;
      if (r.page13 !== null) resume.page13++;
      for (const id of r.sorties) resume.lignes[id] = (resume.lignes[id] ?? 0) + 1;
    }
  }
  console.log(JSON.stringify({ resume }));
}
