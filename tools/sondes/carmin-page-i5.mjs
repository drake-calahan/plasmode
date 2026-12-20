// Sonde du lot I5-carmin (décisions 78 f et 86 j : une sonde dont un chiffre est cité vit dans tools/sondes/, avec sa
// fumée dans tests/carmin-i5.test.mjs (11)) : Carmin joué seul par le Scripté de la page (creerConseil de page.js, sur la
// trame lue, comme principal.js), graine par graine ; une ligne JSON par partie (raids annoncés, issue, premiers
// événements du joueur), puis le résumé.
//   node tools/sondes/carmin-page-i5.mjs [--graines 1-60] [--fin 7300] [--decision0] [--journal <fichier>]
//   --decision0 : le Scripté décide aussi sur la trame du tic 0, comme à l'arène (tools/automates/scriptes.mjs) ; sans
//   elle, comme la page : principal.js joue le tic 0 au chargement, sans décision (la page et l'arène divergent dès là) ;
//   --journal : écrit le journal des commandes de la dernière graine ([{ tic, commande }]), que la page rejoue au banc
//   (&journal=…, tools/banc/i5-carmin-captures.mjs, JOURNAL=1).
// Sous charge : les durées ne sont pas des mesures de coût.
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { creerSeance, creerConseil } from '../../src/jeu/page.js';
import { avancerPartie, prendreTrame, rendreTrame, etatPartie, evenements, journal } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { LIEUX_ACTE_I } from '../../src/jeu/campagne.js';

const lireLieu = n => JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${n}.json`, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lireLieu(n)]));
const JOUEUR = 1, COLONIES = [7, 8];

/** Une partie de Carmin seul à la graine `graine`, le Scripté de la page jusqu'au tic `fin` (ou l'issue). */
export function jouerPage(graine, { fin = 7300, decision0 = false } = {}) {
  const s = creerSeance({ lieux: LIEUX, lieu: 'carmin', graine });
  const P = s.partie(), C = creerConseil('carmin'), L = creerLecteur();
  let prise = null, vue = null;
  const prendre = () => {
    const t = prendreTrame(P);
    if (t === null) return false;
    if (prise !== null) rendreTrame(P, prise.buffer);
    prise = t; vue = L.lire(t.buffer);
    return true;
  };
  const raids = [], fins = [], premiers = [];
  let erreur = null, pioches = 0;
  try {
    for (let k = 0; k < 4 * fin; k++) {
      if (s.pause() === 'pioche') {
        // la pioche : le Scripté choisit sur la trame republiée (principal.js, lirePause) ; sinon elle passe
        pioches++;
        if (prendre()) { const d = C.decider(vue, true); if (d) for (const c of d) s.soumettre(c); }
        if (s.pause() === 'pioche') s.choisir({ passer: true });
        continue;
      }
      if (avancerPartie(P, 1) === 0) break;
      for (const e of evenements(P)) {
        if (e.type === 'raidAnnonce') raids.push({ tic: e.tic, pont: e.pont, tEffet: e.tEffet });
        else if (e.type === 'lieuGagne' || e.type === 'lieuPerdu') fins.push([e.type, e.tic]);
        else if (premiers.length < 6 && ((e.type === 'gisementAtteint' && e.org === JOUEUR && COLONIES.includes(e.numero))
          || (e.type === 'siteMur' && e.org === JOUEUR) || (e.type === 'organeActif' && e.org === JOUEUR))) premiers.push([e.type, e.tic]);
      }
      if (!prendre()) break;
      const d = vue.tic === 0 && !decision0 ? null : C.decider(vue, false);
      if (d) for (const c of d) s.soumettre(c);
      const e = etatPartie(P);
      if ((e.etat !== 'enCours' && !e.pioche) || e.tic >= fin) break;
    }
  } catch (err) { erreur = String(err && err.message ? err.message : err); }
  const e = etatPartie(P);
  const commandes = journal(P).map(x => { const { org, ...c } = x.commande; void org; return { tic: x.tic, commande: c }; });
  return { graine, tic: e.tic, etat: e.etat, cause: e.cause ?? null, raids, fins, premiers, pioches, erreur, commandes };
}

function principal(argv) {
  const o = { graines: '1-60', fin: '7300', decision0: false, journal: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--decision0') o.decision0 = true;
    else if (a === '--graines' || a === '--fin' || a === '--journal') o[a.slice(2)] = argv[++i];
    else throw new Error(`option inconnue : ${a}`);
  }
  const [g0, g1] = o.graines.split('-').map(Number), fin = Number(o.fin);
  const resume = { parties: 0, raids: 0, gagnees: 0, perdues: 0, avantFin: 0, erreurs: 0, decision0: o.decision0, sousCharge: true };
  let derniere = null;
  for (let g = g0; g <= (Number.isFinite(g1) ? g1 : g0); g++) {
    const r = jouerPage(g, { fin, decision0: o.decision0 });
    derniere = r;
    const { commandes, ...ligne } = r;
    console.log(JSON.stringify({ ...ligne, commandes: commandes.length }));
    resume.parties++;
    if (r.raids.length) resume.raids++;
    if (r.fins.some(f => f[0] === 'lieuGagne')) resume.gagnees++;
    if (r.fins.some(f => f[0] === 'lieuPerdu')) resume.perdues++;
    if (r.fins.some(f => f[1] < 7200)) resume.avantFin++;
    if (r.erreur) resume.erreurs++;
  }
  if (o.journal && derniere) writeFileSync(o.journal, JSON.stringify(derniere.commandes));
  console.log(JSON.stringify({ resume }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) principal(process.argv.slice(2));
