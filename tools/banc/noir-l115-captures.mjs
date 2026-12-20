// PLASMODE v2 — lot L11, tâche 5 : les captures de l'écran U1 du Noir (cahier du J4, § 5.2, J4-59 volet 1, J4-61, J4-62,
// J4-64), vues dans Chromium sans tête (tools/conteneur.mjs), hors de toute mesure de coût. Le Noir est lancé seul
// (?lieu=noir, porté type), joué par l'automate de l'adresse (&automate=ecran : la politique à l'écran du Noir, par
// gestes ; &automate=scripte : son Scripté) ; le temps avance par window.__v2.avancer. Quatre moments : 0:00 (la première
// trame), la première calcite vue (observer().actes34.natures), le premier Œil (observer().actes34.oeils ; la logique ne
// l'a pas encore : jamais vu à ce lot, le rapport le dit) et la fin (issue de la partie).
//   SORTIE=docs/v2/j4/captures/l11 NOM=noir-1400 node tools/conteneur.mjs tools/banc/noir-l115-captures.mjs \
//     --largeur 1400 --hauteur 966 --attente 3000 --requete "mute&touch&banc&lieu=noir&graine=4&automate=ecran&vitesse=0&dpr=0.5"
// Chaque capture : <NOM>-<nn>-<quoi>.png ; le rapport JSON (sortie standard) porte pour chacune le tic, la ligne
// d'objectif, la Menace, les textes du panneau Objectif et la bulle montrée.
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nomCapture } from './ui-u1-captures.mjs';

const attendre = ms => new Promise(r => setTimeout(r, ms));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** Le pas du banc (s de jeu par appel d'avancer) et la borne (tics). */
export const PAS = 6, BORNE = 7400;

export default async (a) => {
  const SORTIE = process.env.SORTIE ? path.resolve(racine, process.env.SORTIE) : path.join(racine, 'shots', 'l11'), NOM = process.env.NOM || 'noir';
  mkdirSync(SORTIE, { recursive: true });
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  for (let k = 0; k < 80 && !(await lire('window.__v2 ? true : false')); k++) await attendre(250);
  const rapport = { captures: [], erreurs: await lire('window.__errs || []') };
  let numero = 1;
  const textes = () => lire(`(() => {
    const t = r => { const e = document.querySelector('[data-role=' + r + ']'); return e && e.getClientRects().length ? e.textContent.replace(/\\s+/g, ' ').trim() : ''; };
    return { objectif: t('objectif'), menace: t('menace'), economie: t('economie'), bulle: t('bulle'), addition: t('addition') };
  })()`);
  async function prendre(quoi) {
    await attendre(800);
    const r = await a.send('Page.captureScreenshot', { format: 'png' });
    const fichier = nomCapture(NOM, numero++, quoi);
    writeFileSync(path.join(SORTIE, fichier), Buffer.from(r.result.data, 'base64'));
    const i = await lire('window.__v2.info()'), o = await lire('window.__v2.observer()');
    rapport.captures.push({ fichier, quoi, tic: i.tic, issue: i.issue, cellules: i.cellules, objectif34: o && o.actes34 ? o.actes34.objectif : null, textes: await textes() });
    console.error(`capture ${fichier} (tic ${i.tic})`);
  }
  await prendre('debut');
  let calcite = false, oeil = false;
  for (let k = 0; k < 2000; k++) {
    const tic = await lire(`window.__v2.avancer(${PAS})`);
    const o = await lire('window.__v2.observer()'), i = await lire('window.__v2.info()');
    const a34 = o && o.actes34 ? o.actes34 : null;
    if (!calcite && a34 && a34.natures.some(n => n.nature === 1)) { calcite = true; await prendre('premiere-calcite'); }
    if (!oeil && a34 && a34.oeils.length > 0) { oeil = true; await prendre('premier-oeil'); }
    if (i.issue && i.issue.etat && i.issue.etat !== 'enCours') { await prendre('fin'); break; }
    if (tic >= BORNE) { await prendre('borne'); break; }
  }
  rapport.calcite = calcite; rapport.oeil = oeil; rapport.erreursFin = await lire('window.__errs || []');
  console.log(JSON.stringify(rapport, null, 1));
};
