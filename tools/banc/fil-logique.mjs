// Le banc du fil de la logique (cahier du J3, partie 1 § 5.5 ; lot C4 ; J3-13 b et J3-14 c).
//   node tools/conteneur.mjs tools/banc/fil-logique.mjs --requete mute --largeur 400 --hauteur 300
// (au conteneur, la peau en rendu logiciel tient le fil principal : une petite toile, &f=0 et &dpr=0.5 laissent la page
// répondre ; au banc du PC, la taille par défaut)
// Variables (le conteneur ne passe pas d'arguments au script) :
//   FIL_GRAINES=1,2,3   FIL_JALONS=600,3000,6000   FIL_AUTOMATE=minimal
//   FIL_RATIO=0 | k     k > 0 : au lieu des empreintes, le rapport des temps du tic Worker / fil principal sur la scène
//                       grandCorps (FIL_K=2, FIL_CELLULES=5000), FIL_CHAUFFE=600 tics puis FIL_MESURE=600 tics mesurés, k paires
//                       entrelacées (l'ordre alterne), médiane ; refus sous 4 900 cellules vivantes (J3-14).
// Empreintes (J3-13 b) : pour chaque graine, la page du banc du J1 (?banc&source=reference&automate=…&vitesse=0&auDela=1)
// est chargée en ?fil=1 (la logique dans un Worker de module) puis en ?fil=0 (le fil principal) ; window.__v2.avancer mène
// la partie aux jalons et __v2.empreinteTrame() rend le SHA-256 de la trame présente. Sous Node, la boucle du J1 (un tic, la
// trame lue, la politique aux tics de décision) donne la référence. Les trois doivent être égales à chaque jalon.
// Rend un objet JSON ; lève si une empreinte diffère, si le fil n'est pas un Worker (repli), ou sous 4 900 cellules.
// Les temps sont ceux du conteneur, « sous charge, sans valeur de coût » (route 3 du § 2.1 : seul le rapport compte).
import { createHash } from 'node:crypto';
import { loadavg } from 'node:os';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { distancesCorps } from '../../src/interface/vue-ecran.js';
import { POLITIQUES_BANC } from '../../src/jeu/pilote-fil.js';

const liste = (v, d) => (v ? v.split(',').map(Number) : d);
const GRAINES = liste(process.env.FIL_GRAINES, [1, 2, 3]);
const JALONS = liste(process.env.FIL_JALONS, [600, 3000, 6000]);
const AUTOMATE = process.env.FIL_AUTOMATE || 'minimal';
const RATIO = Number(process.env.FIL_RATIO || 0);
const K = Number(process.env.FIL_K || 2), CELLULES = Number(process.env.FIL_CELLULES || 5000);
const CHAUFFE = Number(process.env.FIL_CHAUFFE || 600), MESURE = Number(process.env.FIL_MESURE || 600);
const TOILE = process.env.FIL_TOILE ?? 'f=0&dpr=0.5';
const hache = u8 => createHash('sha256').update(u8).digest('hex');
const mediane = v => { const t = [...v].sort((a, b) => a - b), m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };

/** La référence sous Node : la boucle du J1 (principal.js, jouerTic et decider), les empreintes de trame aux jalons. */
export function empreintesNode(graine, jalons, automate = AUTOMATE) {
  const P = creerPartie({ scene: 'reference', joueur: false }, { graine });
  const politique = POLITIQUES_BANC[automate] || null;
  const lecteur = creerLecteur(), sortie = [];
  let distances = null, prise = null;
  const r = {};
  while (true) {
    if (avancerPartie(P, 1, { auDela: true }) === 0) break;
    const t = prendreTrame(P);
    if (prise !== null) rendreTrame(P, prise.buffer);
    prise = t;
    const vue = lecteur.lire(t.buffer);
    if (politique !== null && vue.tic % politique.periode === politique.reste) {
      if (distances === null || distances.length < vue.N) distances = new Int32Array(vue.N);
      distancesCorps(vue, distances);
      const n = politique.f(vue, distances, sortie);
      for (let a = 0; a < n; a++) soumettreJoueur(P, sortie[a]);
    }
    if (jalons.includes(vue.tic)) r[vue.tic] = hache(new Uint8Array(t.buffer));
    if (vue.tic >= jalons[jalons.length - 1]) break;
  }
  return r;
}

async function charger(a, origine, requete) {
  await a.send('Page.navigate', { url: `${origine}/index.html?${requete}${TOILE ? '&' + TOILE : ''}` });
  for (let i = 0; i < 600; i++) {
    await a.sleep(100);
    let pret = false;
    try { pret = await a.eval('!!(window.__v2 && window.__v2.info)'); } catch { pret = false; }
    if (pret) {
      // au conteneur, la peau en rendu logiciel prend tout le processus de la carte : une image par seconde laisse passer
      // les messages du fil et les tics du fil principal (FIL_IMAGES=1 garde la cadence de la page) ; rien ne change à la
      // logique ni aux trames
      if (process.env.FIL_IMAGES !== '1') await a.eval('window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 1000), 1');
      return;
    }
  }
  throw new Error(`la page ne s'ouvre pas en 60 s : ${requete} (${await a.eval('(window.__errs || []).join(" | ")')})`);
}
async function mener(a, tic) {
  const present = await a.eval('window.__v2.info().tic');
  if (tic > present) await a.eval(`Promise.resolve(window.__v2.avancer(${(tic - present) / 10})).then(t => t)`);
  return a.eval('window.__v2.info().tic');
}
async function modeFil(a) { return a.eval('window.__v2.info().fil ? window.__v2.info().fil.mode : null'); }

export default async a => {
  const origine = await a.eval('location.origin');
  const chargeAvant = loadavg()[0];
  if (RATIO > 0) {
    const paires = [];
    for (let k = 0; k < RATIO; k++) {
      const ordre = k % 2 ? ['1', '0'] : ['0', '1'], m = {};
      for (const fil of ordre) {
        await charger(a, origine, `banc&mute&source=grandCorps&K=${K}&cellules=${CELLULES}&vitesse=0&auDela=1&sauver=0&graine=1&fil=${fil}`);
        const mode = await modeFil(a);
        if (mode !== (fil === '1' ? 'fil' : 'local')) throw new Error(`?fil=${fil} : la logique tourne en mode ${mode}`);
        await mener(a, CHAUFFE);
        await a.eval('window.__v2.vider()');
        const t0 = Date.now();
        const tic = await mener(a, CHAUFFE + MESURE);
        const info = await a.eval('window.__v2.info()');
        if (info.cellules < 4900) throw new Error(`?fil=${fil} : ${info.cellules} cellules vivantes au tic ${tic} (moins de 4 900 : mesure refusée)`);
        m[fil] = { tic, cellules: info.cellules, ticMoy: info.mesures.tic.moy, ticP99: info.mesures.tic.p99, n: info.mesures.tic.n, murale: Date.now() - t0 };
      }
      paires.push({ ordre: ordre.join('→'), fil: m['1'], principal: m['0'], rapport: m['1'].ticMoy / m['0'].ticMoy, rapportMural: m['1'].murale / m['0'].murale });
    }
    return {
      mesure: 'J3-14 (c) : rapport des temps du tic, Worker / fil principal, Chromium sans tête (sous charge, sans valeur de coût)',
      scene: { scene: 'grandCorps', K, cellules: CELLULES }, chauffe: CHAUFFE, mesures: MESURE, paires,
      mediane: mediane(paires.map(p => p.rapport)), medianeMurale: mediane(paires.map(p => p.rapportMural)),
      charge: { avant: chargeAvant, apres: loadavg()[0] },
    };
  }
  const resultats = [];
  let egal = true;
  for (const graine of GRAINES) {
    const node = empreintesNode(graine, JALONS, AUTOMATE);
    const page = {};
    for (const fil of ['1', '0']) {
      await charger(a, origine, `banc&mute&source=reference&automate=${AUTOMATE}&vitesse=0&auDela=1&sauver=0&graine=${graine}&fil=${fil}`);
      const mode = await modeFil(a);
      if (mode !== (fil === '1' ? 'fil' : 'local')) throw new Error(`?fil=${fil} : la logique tourne en mode ${mode}`);
      page[fil] = { mode, empreintes: {} };
      for (const j of JALONS) {
        const tic = await mener(a, j);
        if (tic !== j) throw new Error(`?fil=${fil}, graine ${graine} : tic ${tic} au lieu de ${j}`);
        page[fil].empreintes[j] = await a.eval('window.__v2.empreinteTrame()');
      }
      page[fil].erreurs = await a.eval('(window.__errs || []).join(" | ")');
      page[fil].evenements = await a.eval('window.__v2.info().fil.evenements');
    }
    for (const j of JALONS) {
      const ok = page['1'].empreintes[j] === node[j] && page['0'].empreintes[j] === node[j];
      if (!ok) egal = false;
      resultats.push({ graine, tic: j, node: node[j].slice(0, 16), fil: page['1'].empreintes[j].slice(0, 16), principal: page['0'].empreintes[j].slice(0, 16), egal: ok });
    }
    resultats.push({ graine, erreurs: { fil: page['1'].erreurs, principal: page['0'].erreurs }, evenements: page['1'].evenements });
  }
  const sortie = { mesure: 'J3-13 (b) : empreintes de trame, Worker de module (?fil=1), fil principal (?fil=0) et Node', automate: AUTOMATE, graines: GRAINES, jalons: JALONS, resultats, egal, charge: { avant: chargeAvant, apres: loadavg()[0] } };
  if (!egal) throw new Error(`empreintes différentes : ${JSON.stringify(sortie)}`);
  return sortie;
};
