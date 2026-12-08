// PLASMODE v2 — la politique « le plus proche, flocons tenus compris » de la mesure de difficulté de l'Éveil (arbitrages du
// directeur sur le second contrôle du lot C, point 3), rejouée par les vraies commandes de partie.js (soumettreJoueur :
// appeler), sous les limites d'un joueur (2 jetons, verrous, portée, refus). Elle ne lit que tableau() (ce que montre
// l'écran) : toutes les 3 s (tic % 30 = 29), chaque jeton libre va à la chose visible non épinglée la plus proche du cœur,
// flocon révélé non vide (tenu ou non) ou tache, au toucher bruité de ±2 cellules (générateur du joueur, graine distincte
// de celle du monde) ; typeAppel « gisement » si la case tombe dans un flocon révélé. `--sauf-tenus` : la même, qui
// ignore les flocons marqués tenus (le geste que le conseil « tenu » enseigne). Aucune règle ni aucun paramètre du jeu
// n'est touché ; le carnet n'y joue aucun rôle (un automate ne lit pas les conseils).
//
// Le carnet de l'écran (carnet.js) lit les trames de chaque partie, comme la page (une lecture faite, Flux jamais ouvert) :
// chaque ligne dit au bout de combien de secondes de jeu sont sortis les deux gestes (tache, tenu ; null : jamais), le tic
// de la première sortie de « tenu » (ticTenu) et le nombre de ses sorties (il peut revenir : troisième contrôle, point 1).
//
// `--lectures 0` : l'écran n'a fait aucune lecture (le conseil « lire » arrive à 60 s) ; `--sans-tache` : la politique
// n'appelle jamais une tache (le geste du conseil « tache » n'est pas fait). Avec elles, la mesure du point 1 des
// arbitrages du quatrième contrôle : entre la première sortie de « tache » et son geste (ou la fin de la partie), la part du
// temps où « tache » est affiché (partTache) et celle de « lire » (partLire), par partie, et au pire dans le bilan.
//
// Arbitrages du cinquième contrôle du lot C (08/12, 4 h 45, point 3) : le seuil de 60 % se juge avec la politique « sauf
// flocons tenus » (--sauf-tenus --sans-tache --lectures 0), qui isole le geste « tache » : le bilan porte alors `seuil`
// (0,6), `decision` (« passe » si partTacheMin ≥ 0,6 et partLireMax = 0). Avec la politique « flocons tenus compris », la
// part de « tache » et celle de « tache » + « tenu » (partTacheTenu : les deux gestes qui manquent à ce joueur) sont
// publiées sans seuil. `--memoire partagee` : les parties se suivent avec une seule mémoire des conseils (un joueur qui
// rejoue ; point 1 : « tache » n'est retenu qu'au geste), au lieu d'une mémoire vide par partie.
//
//   node tools/difficulte-proche.mjs [--graines 1-50] [--sauf-tenus] [--lectures 0] [--sans-tache] [--memoire partagee]
// Une ligne JSON par partie, puis une ligne de bilan : { politique, parties, victoires, wilson, ticMedian, causes, … }.
import { readFileSync } from 'node:fs';
import { creerPartie, soumettreJoueur, avancerPartie, etatPartie, tableau, evenements, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCarnet } from '../src/interface/carnet.js';

const args = process.argv.slice(2);
const ig = args.indexOf('--graines'), graines = (ig >= 0 ? args[ig + 1] : '1-50').split('-').map(Number);
const saufTenus = args.includes('--sauf-tenus'), sansTache = args.includes('--sans-tache');
const il = args.indexOf('--lectures'), lectures = il >= 0 ? Number(args[il + 1]) : 1;
const im = args.indexOf('--memoire'), partagee = im >= 0 && args[im + 1] === 'partagee';
const SEUIL_TACHE = 0.6;
// une mémoire des conseils (comme la préférence locale) : neuve à chaque partie, ou partagée par toutes
const memoireNeuve = () => { const m = new Map(); return { lire: k => (m.has(k) ? m.get(k) : null), ecrire: (k, v) => { m.set(k, v); } }; };
const memoireCommune = memoireNeuve();
const LIEU = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
const d2 = (a, b, c, d) => (a - c) ** 2 + (b - d) ** 2;
const Z = 1.959963984540054;
function wilson(k, n) {
  const p = k / n, z2 = Z * Z, d = 1 + z2 / n, c = (p + z2 / (2 * n)) / d, h = (Z / d) * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
  return [Math.max(0, c - h), Math.min(1, c + h)].map(x => Math.round(x * 1000) / 10);
}
const mediane = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };

const lignes = [];
for (let g = graines[0]; g <= graines[1]; g++) {
  let s = (g * 7919 + 13) >>> 0;
  const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const P = creerPartie(LIEU, { graine: g }), lecteur = creerLecteur(), memoire = partagee ? memoireCommune : memoireNeuve();
  const carnet = creerCarnet({ memoire }), ecran = { lectures, ouverturesFlux: 0, levees: 0, remplacements: 0 };
  carnet.commencer(0);
  let refus = 0, appels = 0, appelsTenus = 0, appelsTaches = 0, maxTenus = 0;
  for (;;) {
    const n = avancerPartie(P, 1);
    for (const e of evenements(P)) if (e.type === 'refus') refus++;
    for (let t = prendreTrame(P); t; t = prendreTrame(P)) {
      const vue = lecteur.lire(t.buffer);
      carnet.trame(vue, vue.tic / 10, ecran);
      rendreTrame(P, t.buffer);
    }
    const st = etatPartie(P);
    if (st.etat !== 'enCours' || n === 0) break;
    const tb = tableau(P);
    if (!tb || !tb.coeur) continue;
    maxTenus = Math.max(maxTenus, tb.objectif.progres);
    if (tb.tic % 30 !== 29) continue;
    let libres = tb.jetons.libres;
    const pris = [...tb.epingles, ...tb.jetons.attentes], k = (x, y) => d2(x, y, tb.coeur.x, tb.coeur.y);
    while (libres > 0) {
      const libre = (x, y, rr) => !pris.some(p => d2(p.x, p.y, x, y) <= rr * rr);
      const c = [...tb.flocons.filter(f => f.reste > 0 && !(saufTenus && f.tenu) && libre(f.x, f.y, f.rayon)).map(f => [f.x, f.y, f.tenu ? 'tenu' : 'flocon']),
        ...tb.taches.filter(t => !sansTache && libre(t.cx, t.cy, t.rayon)).map(t => [t.cx, t.cy, 'tache'])].sort((a, b) => k(a[0], a[1]) - k(b[0], b[1]))[0];
      if (!c) break;
      const x = c[0] + Math.round(r() * 4 - 2), y = c[1] + Math.round(r() * 4 - 2);
      const typeAppel = tb.flocons.some(f => d2(f.x, f.y, x, y) <= f.rayon * f.rayon) ? 'gisement' : 'etendue';
      soumettreJoueur(P, { type: 'appeler', x, y, typeAppel });
      appels++; if (c[2] === 'tenu') appelsTenus++; if (c[2] === 'tache') appelsTaches++;
      pris.push({ x, y }); libres--;
    }
  }
  const st = etatPartie(P), h = carnet.historique(), sortie = cle => h.find(x => x.cle === cle)?.debut ?? null;
  const l = { graine: g, etat: st.etat, cause: st.cause, tic: st.tic, maxTenus, appels, appelsTenus, appelsTaches, refus, tache: sortie('tache'), tenu: sortie('tenu'),
    ticTenu: sortie('tenu') === null ? null : Math.round(sortie('tenu') * 10), sortiesTenu: h.filter(x => x.cle === 'tenu' && !x.reprise).length };
  // la part du temps entre la première sortie de « tache » et son geste (ou la fin) où chaque conseil est affiché
  if (l.tache !== null) {
    const a = l.tache, b = carnet.gesteTache() ?? st.tic / 10, part = cle => {
      let t = 0;
      for (const x of h) if (x.cle === cle) t += Math.max(0, Math.min(b, x.fin) - Math.max(a, x.debut));
      return b > a ? Math.round(t / (b - a) * 1000) / 1000 : null;
    };
    const parts = {}; let occupe = 0;   // le temps de chaque ligne dans la fenêtre, et celui où la ligne est vide
    for (const x of h) { const t = Math.max(0, Math.min(b, x.fin) - Math.max(a, x.debut)); parts[x.cle] = Math.round(((parts[x.cle] ?? 0) + t) * 10) / 10; occupe += t; }
    parts.vide = Math.round((b - a - occupe) * 10) / 10; l.parts = parts;
    Object.assign(l, { gesteTache: carnet.gesteTache(), fenetre: Math.round((b - a) * 10) / 10, partTache: part('tache'), partLire: part('lire'),
      partTacheTenu: b > a ? Math.round((part('tache') + part('tenu')) * 1000) / 1000 : null });
  }
  // « lire » montré avant le geste de « tache » (ou jusqu'à la fin, sans geste), quand une tache existait (point 2)
  const geste = carnet.gesteTache() ?? Infinity;
  l.lireAvantGeste = Math.round(h.filter(x => x.cle === 'lire').reduce((t, x) => t + Math.max(0, Math.min(geste, x.fin, st.tic / 10) - x.debut), 0) * 10) / 10;
  lignes.push(l);
  console.log(JSON.stringify(l));
}
const gagnees = lignes.filter(l => l.etat === 'gagne'), causes = {};
for (const l of lignes) if (l.etat !== 'gagne') causes[l.cause] = (causes[l.cause] ?? 0) + 1;
const avecPart = lignes.filter(l => l.partTache != null);
const partTacheMin = Math.min(...avecPart.map(l => l.partTache)), partLireMax = Math.max(...avecPart.map(l => l.partLire));
const juge = saufTenus && sansTache && lectures === 0;   // la politique qui juge le seuil (point 3 du cinquième contrôle)
console.log(JSON.stringify({
  politique: (saufTenus ? 'le plus proche, sauf flocons tenus' : 'le plus proche, flocons tenus compris') + (sansTache ? ', sans tache' : ''), lectures,
  memoire: partagee ? 'partagee' : 'neuve',
  partTacheMin, partTacheMediane: mediane(avecPart.map(l => l.partTache)), partLireMax,
  partTacheTenuMin: Math.min(...avecPart.map(l => l.partTacheTenu)), partTacheTenuMediane: mediane(avecPart.map(l => l.partTacheTenu)),
  lireAvantGesteMax: Math.max(...lignes.map(l => l.lireAvantGeste)),
  ...(juge ? { seuil: SEUIL_TACHE, decision: avecPart.length === lignes.length && partTacheMin >= SEUIL_TACHE && partLireMax === 0 ? 'passe' : 'echoue' } : {}),
  parties: lignes.length, victoires: gagnees.length, wilson: wilson(gagnees.length, lignes.length), ticMedian: mediane(gagnees.map(l => l.tic)),
  causes, conseilTache: lignes.filter(l => l.tache !== null).length, conseilTenu: lignes.filter(l => l.tenu !== null).length,
  sortieTache: mediane(lignes.filter(l => l.tache !== null).map(l => l.tache)), sortieTenu: mediane(lignes.filter(l => l.tenu !== null).map(l => l.tenu)),
  ticTenuMedian: mediane(lignes.filter(l => l.ticTenu !== null).map(l => l.ticTenu)), ticTenuMax: Math.max(...lignes.filter(l => l.ticTenu !== null).map(l => l.ticTenu)),
  appelsMoyens: Math.round(lignes.reduce((a, l) => a + l.appels, 0) / lignes.length), appelsTenusMoyens: Math.round(lignes.reduce((a, l) => a + l.appelsTenus, 0) / lignes.length),
}));
