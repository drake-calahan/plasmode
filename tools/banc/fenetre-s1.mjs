// PLASMODE v2 — le banc de la fenêtre du sprint S1 (lot S1-1d ; docs/v2/s1/SPEC.md § 3.5, critère S1-05) : la vraie page, dans
// Chromium sans tête (tools/conteneur.mjs). Une partie d'un lieu par le Scripté, des instants (instantsFenetre : le début, le
// milieu, une feuille ouverte au milieu ; puis, corrections après contre-s1-1d, D1 et D2, où [Pouls] existe : le panneau Pouls
// ouvert, un cran choisi, un cran refusé sous le verrou) ; à chacun la fenêtre passe par les trois tailles (1400 × 966, 823 × 707, 369 × 905), et on relève
// chaque bouton visible (sa boîte dans la fenêtre) et les places du HUD qui se chevauchent (RELEVE et chevauchements de
// ui-u1-captures.mjs). Joué par `node tools/verifier-ecran.mjs --fenetre` (tools/verifier-ecran.mjs), ou à la main :
//   LIEU=carmin SORTIE=/tmp/carmin.json node tools/conteneur.mjs tools/banc/fenetre-s1.mjs --largeur 1400 --hauteur 966 \
//     --requete "mute&touch&banc&campagne=1&lieu=carmin&graine=1&vitesse=0&temps=tics&dpr=0.4&automate=scripte"
// « temps=tics » (corrections de S1-1f, m6) : le temps d'affichage est celui des tics joués ; sans lui, une bulle de 10 s était
// encore là ou non selon la vitesse du rendu. Où [Pouls] existe, chaque bulle venue avant le milieu est relevée, le panneau Pouls ouvert
// (« bulle <id> ») : sans cela, compté en tics, le banc ne les montrait plus ensemble. CAPTURES=dossier garde les images. Aucune durée n'est mesurée : le rendu est logiciel.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELEVE, chevauchements } from './ui-u1-captures.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const TAILLES = Object.freeze([[1400, 966], [823, 707], [369, 905]]);
export const LIEUX_FENETRE = Object.freeze(['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale']);
/** Le tic du milieu : la moitié de la durée du lieu, ou plus tôt là où le Scripté finit avant elle. */
export const MILIEU = Object.freeze({ eveil: 800, detour: 2700, contact: 1500, lampe: 3000, carmin: 3600, dedale: 3000 });

/** Les instants relevés à un lieu ; Éveil n'a ni réglage, ni bouton [Pouls]. */
export const instantsFenetre = lieu => ['debut', 'milieu', 'feuille', ...(lieu === 'eveil' ? [] : ['pouls', 'pouls-choix', 'pouls-refus'])];

/**
 * Les fautes d'un relevé : `{ boutons, hors: [bouton hors de la fenêtre], debords: [bouton dont le texte sort de sa boîte],
 * chevauchements }`. `texte` : le haut et le bas du texte du bouton (px de la fenêtre), sans lui il n'est pas jugé.
 */
export function fautesFenetre({ boutons, places, largeur, hauteur }) {
  const hors = boutons.filter(b => b.x < -0.5 || b.y < -0.5 || b.x + b.l > largeur + 0.5 || b.y + b.h > hauteur + 0.5);
  const debords = boutons.filter(b => b.texte && (b.texte.haut < b.y - 1 || b.texte.bas > b.y + b.h + 1));
  return { boutons: boutons.length, hors, debords, chevauchements: chevauchements(places) };
}

const BOUTONS = `[...document.querySelectorAll('button')].filter(e => { if (!e.getClientRects().length) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none') return false; } return true; })
  .map(b => { const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const t = g.getBoundingClientRect();
    return { nom: (b.dataset.nom || b.dataset.role || b.innerText.trim().slice(0, 30)) + (b.dataset.parametre ? ' ' + b.dataset.parametre + ' ' + b.dataset.valeur : ''), x: r.x, y: r.y, l: r.width, h: r.height, texte: t.height > 0 ? { haut: t.top, bas: t.bottom } : null }; })`;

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
  const cliquer = sel => a.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
  const bulleVue = () => lire(`(() => { const b = document.querySelector('[data-role=bulle]'); return b && b.getClientRects().length ? b.getAttribute('data-id') : null; })()`);
  const feuille = () => lire('window.__v2.controle().feuille?.genre ?? null'), vues = new Set();
  for (let k = 0; k < 400 && await tic() < but; k++) {
    await a.eval('window.__v2.avancer(5)');
    // (corrections de S1-1f, m6) chaque bulle à sa venue, le panneau Pouls ouvert sous elle : une bulle dure 100 tics, un pas en fait 50
    if (instantsFenetre(LIEU).includes('pouls')) {
      const id = await bulleVue();
      if (id !== null && !vues.has(id) && await feuille() === null) {
        await cliquer('[data-role=pouls]'); await image();
        if (await feuille() === 'pouls' && await bulleVue() === id) { vues.add(id); await relever(`bulle ${id}`); }
        if (await feuille() === 'pouls') { await cliquer('[data-role=pouls]'); await image(); }
      }
    }
    // une carte ou une feuille qui met en pause (la merci d'Azur) se ferme ; une carte de fin arrête la partie
    if (await lire('window.__v2.controle().pause && window.__v2.controle().feuille !== null')) await a.key('keyDown', 'Escape', 'Escape', 27);
    if (await lire('window.__v2.campagne()?.enJeu === false')) break;
  }
  await relever('milieu');
  await a.eval('window.__v2.automate(false)');
  const p = await lire('(() => { const c = window.__v2.observer().coeur; return c ? window.__v2.versEcran(c.x + 0.5, c.y + 0.5) : null; })()');
  if (p) { await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y); await a.mouse('mouseReleased', p.x, p.y); await image(); }
  await relever('feuille');
  if (instantsFenetre(LIEU).includes('pouls')) {
    // le bouton [Pouls], puis un cran que le lieu n'a pas (jamais le cran tenu), puis un autre sous le verrou
    const choisir = () => cliquer('[data-role=crans] button[data-parametre=cran][data-courant="0"]');
    await a.eval(`(() => { const f = () => window.__v2.controle().feuille; if (f() !== null && f().genre !== 'pouls') document.querySelector('[data-role=pouls]').click(); })()`); await image();
    if (await lire('window.__v2.controle().feuille?.genre !== "pouls"')) { await cliquer('[data-role=pouls]'); await image(); }
    await relever('pouls');
    await choisir(); await image(); await relever('pouls-choix');
    await a.eval('window.__v2.avancer(7)'); await image();
    await choisir(); await image(); await a.eval('window.__v2.avancer(0.2)'); await image(); await relever('pouls-refus');
  }
  writeFileSync(env.SORTIE, JSON.stringify(releves, null, 1));
  return { releves: releves.length };
}
