// Capture désignée 2 du § 7.10 (tâche 5) : Le détour à l'Anneau, sa puce, l'aparté et le conseil du cadran, au paysage.
// Le robot de la campagne (jalon2.mjs) ne revoit pas toujours l'Anneau ; ici Le détour seul rejoue le journal d'une
// partie du Scripté (&journal=, tests/donnees/j2-detour-g2.json : Anneau au tic 1 591), une seconde de jeu à la fois, et l'image est prise quand la ligne du carnet porte le conseil du cadran
// (« Au Franc, tes deux chemins tiennent … Bouton Pouls. », textes/acte1.js, detour.boucle.conseil). L'aparté de
// l'Anneau (« Elle a fait le tour de la pierre. ») sort avant lui (une ligne à la fois, carnet.js) : il est pris aussi,
// à part, quand il paraît avec la puce.
//   node tools/conteneur.mjs tools/banc/capture-anneau.mjs --largeur 823 --hauteur 707 --attente 3000 \
//     --requete "mute&touch&banc&lieu=detour&graine=2&journal=/tests/donnees/j2-detour-g2.json&vitesse=0&dpr=0.5"
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const attendre = ms => new Promise(r => setTimeout(r, ms));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = path.join(racine, 'docs', 'v2', 'j2', 'captures');

export default async (a) => {
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const etat = () => lire(`(() => {
    const c = document.querySelector('[data-role=carnet]');
    const puces = [...document.querySelectorAll('.emergences .puce')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim());
    return { tic: window.__v2.info().tic, carnet: c && !c.hidden ? c.textContent.trim() : '', puces, campagne: window.__v2.campagne() };
  })()`);
  async function prendre(nom, quoi) {
    mkdirSync(DOSSIER, { recursive: true });
    await attendre(500);
    const r = await a.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path.join(DOSSIER, nom), Buffer.from(r.result.data, 'base64'));
    const e = await etat();
    return { nom, quoi, tic: e.tic, carnet: e.carnet, puces: e.puces };
  }
  const rapport = { captures: [], lignes: [], fin: null };
  // la carte de titre du lieu, s'il y en a une
  for (let k = 0; k < 20; k++) {
    const e = await etat();
    if (e.campagne && e.campagne.carte === 'titre') {
      await a.eval(`document.querySelector('button[data-nom=commencer]').click()`);
      await attendre(500);
    } else break;
  }
  let vuAparte = false, derniere = '';
  for (let s = 0; s < 400; s++) {
    await a.eval('window.__v2.avancer(1)');
    await attendre(120);
    const e = await etat();
    if (e.carnet !== derniere) { rapport.lignes.push({ tic: e.tic, carnet: e.carnet, puces: e.puces }); derniere = e.carnet; }
    if (!vuAparte && /tour de la pierre/.test(e.carnet) && e.puces.some(p => /Anneau/.test(p))) {
      vuAparte = true;
      rapport.captures.push(await prendre('c2-2-detour-paysage-aparte.png', 'Le détour à l\'Anneau : puce « Anneau » et aparté'));
    }
    if (/Au Franc/.test(e.carnet)) {
      rapport.captures.push(await prendre('c2-2-detour-paysage.png', `Le détour à l'Anneau : conseil du cadran${e.puces.some(p => /Anneau/.test(p)) ? ', puce « Anneau »' : ''}`));
      rapport.fin = 'conseil vu';
      break;
    }
    if (e.campagne && e.campagne.carte === 'fin') { rapport.fin = 'fin du lieu sans conseil du cadran'; break; }
  }
  rapport.erreurs = await lire('window.__errs || []');
  return rapport;
};
