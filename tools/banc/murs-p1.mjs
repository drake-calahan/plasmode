// Lot P1 du J3, décision 122 (b) : les murs à l'écran, vus dans Chromium sans tête (tools/conteneur.mjs), hors de toute
// mesure de coût. Pour chaque lieu (Premier contact, Le détour, Le dédale ; l'Éveil et La lampe en témoins, sans mur
// intérieur), la page est chargée au banc sans carte (&banc : le temps avance par window.__v2.avancer ; le Scripté du lieu
// joue par la séance), une capture au tic 0 puis une en jeu ; à chacune, le relevé des murs à la cellule près
// (window.__v2.releveMurs : la composition dessinée avec et sans les murs au même instant, l'écart au centre affiché de
// chaque cellule). Les captures vont dans docs/v2/j3/captures/p1/ (préfixe : CAPTURES_PREFIXE, « paysage » par défaut).
//   node tools/conteneur.mjs tools/banc/murs-p1.mjs --largeur 823 --hauteur 707 --attente 3000 \
//     --requete "mute&touch&banc&lieu=contact&graine=1&automate=scripte&vitesse=0&dpr=0.5"
// Options par l'environnement : MURS_LIEUX (liste, « contact,detour,dedale,eveil,lampe » par défaut), MURS_SECONDES (le
// temps joué avant la capture en jeu, 120 par défaut), MURS_REQUETE (la fin de l'adresse, après &lieu=…).
// Rend un rapport JSON : par lieu, les captures (fichier, tic), les relevés (murs, vus, manques, enTrop, et ceux qui ne
// sont pas au bord d'un mur : manquesDedans, enTropDedans) et les erreurs.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const attendre = ms => new Promise(r => setTimeout(r, ms));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = path.join(racine, 'docs', 'v2', 'j3', 'captures', 'p1');
const PREFIXE = process.env.CAPTURES_PREFIXE || 'paysage';
const LIEUX = (process.env.MURS_LIEUX || 'contact,detour,dedale,eveil,lampe').split(',');
const SECONDES = Number(process.env.MURS_SECONDES || 120);
const REQUETE = process.env.MURS_REQUETE || 'graine=1&automate=scripte&vitesse=0&dpr=0.5';

export default async (a) => {
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const t0 = Date.now(), journal = m => console.error(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${m}`);
  const rapport = { lieux: [] };
  mkdirSync(DOSSIER, { recursive: true });
  async function prendre(nom) {
    await attendre(800);
    const r = await a.send('Page.captureScreenshot', { format: 'png' });
    const fichier = `${PREFIXE}-${nom}.png`;
    writeFileSync(path.join(DOSSIER, fichier), Buffer.from(r.result.data, 'base64'));
    return path.join('docs/v2/j3/captures/p1', fichier);
  }
  const resume = r => ({ toile: r.toile, seuil: r.seuil, murs: r.murs, vus: r.vus, manques: r.manques.length, enTrop: r.enTrop.length, hors: r.hors,
    manquesDedans: r.manques.filter(q => !q[3]).length, enTropDedans: r.enTrop.filter(q => !q[3]).length,
    exemplesManques: r.manques.slice(0, 8), exemplesEnTrop: r.enTrop.slice(0, 8) });
  for (const [k, lieu] of LIEUX.entries()) {
    journal(`lieu ${lieu}`);
    await a.eval(`(() => { location.href = location.pathname + '?mute&touch&banc&lieu=${lieu}&${REQUETE}'; return true; })()`);
    await attendre(4000);
    for (let n = 0; n < 120 && !(await a.eval('!!(window.__v2 && window.__v2.releveMurs)')); n++) await attendre(500);
    const L = { lieu, captures: [], releves: [] };
    L.tic0 = await lire('window.__v2.info().tic');
    L.releves.push({ tic: L.tic0, ...resume(await lire('window.__v2.releveMurs()')) });
    L.captures.push({ fichier: await prendre(`${k + 1}-${lieu}-tic0`), tic: L.tic0 });
    // en jeu : SECONDES de jeu, par pas de 10 s
    for (let s = 0; s < SECONDES; s += 10) { await a.eval('window.__v2.avancer(10)'); await attendre(50); }
    for (let n = 0; n < 20; n++) { await a.eval('window.__v2.avancer(0)'); await attendre(100); }
    const tic = await lire('window.__v2.info().tic');
    L.releves.push({ tic, ...resume(await lire('window.__v2.releveMurs()')) });
    L.captures.push({ fichier: await prendre(`${k + 1}-${lieu}-jeu`), tic });
    L.erreurs = await lire('window.__errs || []');
    journal(`${lieu} : ${JSON.stringify(L.releves.map(r => [r.tic, r.murs, r.vus, r.manques, r.manquesDedans, r.enTrop, r.enTropDedans]))}`);
    rapport.lieux.push(L);
  }
  return rapport;
};
