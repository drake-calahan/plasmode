// PLASMODE v2 — le banc de la fenêtre du sprint S1 (lot S1-1d ; docs/v2/s1/SPEC.md § 3.5, critère S1-05) : la vraie page, dans
// Chromium sans tête (tools/conteneur.mjs). Une partie d'un lieu par le Scripté, trois instants (le début, le milieu, une
// feuille ouverte au milieu) ; à chacun la fenêtre passe par les trois tailles (1400 × 966, 823 × 707, 369 × 905), et on relève
// chaque bouton visible (sa boîte dans la fenêtre) et les places du HUD qui se chevauchent (RELEVE et chevauchements de
// ui-u1-captures.mjs). Joué par `node tools/verifier-ecran.mjs --fenetre` (tools/verifier-ecran.mjs), ou à la main :
//   LIEU=carmin SORTIE=/tmp/carmin.json node tools/conteneur.mjs tools/banc/fenetre-s1.mjs --largeur 1400 --hauteur 966 \
//     --requete "mute&touch&banc&campagne=1&lieu=carmin&graine=1&vitesse=0&dpr=0.4&automate=scripte"
// CAPTURES=dossier garde les images. Aucune durée n'est mesurée : le rendu est logiciel.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELEVE, chevauchements } from './ui-u1-captures.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const TAILLES = Object.freeze([[1400, 966], [823, 707], [369, 905]]);
export const LIEUX_FENETRE = Object.freeze(['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale']);
/** Le tic du milieu : la moitié de la durée du lieu, ou plus tôt là où le Scripté finit avant elle. */
export const MILIEU = Object.freeze({ eveil: 800, detour: 2700, contact: 1500, lampe: 3000, carmin: 3600, dedale: 3000 });

/** Les fautes d'un relevé : `{ boutons, hors: [bouton hors de la fenêtre], chevauchements }`. */
export function fautesFenetre({ boutons, places, largeur, hauteur }) {
  const hors = boutons.filter(b => b.x < -0.5 || b.y < -0.5 || b.x + b.l > largeur + 0.5 || b.y + b.h > hauteur + 0.5);
  return { boutons: boutons.length, hors, chevauchements: chevauchements(places) };
}

const BOUTONS = `[...document.querySelectorAll('button')].filter(e => { if (!e.getClientRects().length) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none') return false; } return true; })
  .map(b => { const r = b.getBoundingClientRect(); return { nom: b.dataset.nom || b.dataset.role || b.innerText.trim().slice(0, 30), x: r.x, y: r.y, l: r.width, h: r.height }; })`;

export default async function banc(a) {
  const env = process.env, LIEU = env.LIEU, { seanceBanc } = await import('./seance-banc.mjs'), { LIEUX_ACTE_I } = await import('../../src/jeu/campagne.js');
  const lireLieu = nom => JSON.parse(readFileSync(path.join(RACINE, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
  const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lireLieu(n)]));
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const image = () => a.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
  const releves = [];
  await a.eval(seanceBanc({ requete: await lire('location.search'), lieux, lieu: LIEU }).script);
  await attendre(5000);
  async function relever(instant) {
    for (const [l, h] of TAILLES) {
      await a.send('Emulation.setDeviceMetricsOverride', { width: l, height: h, deviceScaleFactor: 1, mobile: false });
      await attendre(300); await image(); await image();
      const r = await lire(RELEVE), v = await lire('({ l: innerWidth, h: innerHeight, tic: window.__v2.info().tic, feuille: window.__v2.controle().feuille?.genre ?? null })');
      releves.push({ lieu: LIEU, instant, taille: `${l} × ${h}`, tic: v.tic, feuille: v.feuille, fenetre: [v.l, v.h], coupes: r.coupes, ...fautesFenetre({ boutons: await lire(BOUTONS), places: r.places, largeur: v.l, hauteur: v.h }) });
      if (env.CAPTURES) {
        mkdirSync(env.CAPTURES, { recursive: true });
        const c = await a.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(path.join(env.CAPTURES, `fenetre-${LIEU}-${instant}-${l}.png`), Buffer.from(c.result.data, 'base64'));
      }
    }
    const [l, h] = TAILLES[0];
    await a.send('Emulation.setDeviceMetricsOverride', { width: l, height: h, deviceScaleFactor: 1, mobile: false }); await attendre(300); await image();
  }
  await a.eval(`document.querySelector('[data-role=titre-j2] button[data-nom=commencer]').click()`); await attendre(600);
  await a.eval('window.__v2.avancer(0.1)');
  await relever('debut');
  const but = Number(env.MILIEU) || MILIEU[LIEU], tic = () => lire('window.__v2.info().tic');
  for (let k = 0; k < 400 && await tic() < but; k++) {
    await a.eval('window.__v2.avancer(5)');
    // une carte ou une feuille qui met en pause (la merci d'Azur) se ferme ; une carte de fin arrête la partie
    if (await lire('window.__v2.controle().pause && window.__v2.controle().feuille !== null')) await a.key('keyDown', 'Escape', 'Escape', 27);
    if (await lire('window.__v2.campagne()?.enJeu === false')) break;
  }
  await relever('milieu');
  await a.eval('window.__v2.automate(false)');
  const p = await lire('(() => { const c = window.__v2.observer().coeur; return c ? window.__v2.versEcran(c.x + 0.5, c.y + 0.5) : null; })()');
  if (p) { await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y); await a.mouse('mouseReleased', p.x, p.y); await image(); }
  await relever('feuille');
  writeFileSync(env.SORTIE, JSON.stringify(releves, null, 1));
  return { releves: releves.length };
}
