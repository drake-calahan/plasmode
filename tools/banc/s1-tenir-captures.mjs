// Banc du lot S1-1b du sprint S1 (docs/v2/s1/SPEC.md § 2.6, § 2.7, § 3.2 et § 3.3 ; décision 151 a) : Tenir à Premier
// contact, joué par de vrais gestes (souris et touche T du navigateur). Captures : le glisser sur son corps, T pressée (le
// ruban et le disque de Z sous le doigt) ; l'épingle Tenir posée, son disque ; sa feuille ; la feuille d'un Appel posé sur
// un flocon, avec [Tenir] ; un Tenir visé sur le sol libre, refusé en mots.
//   node tools/conteneur.mjs tools/banc/s1-tenir-captures.mjs --largeur 1400 --hauteur 966 --attente 3000 \
//     --requete "mute&touch&banc&campagne=1&lieu=contact&graine=1&vitesse=0&dpr=0.5"
//   environnement : SORTIE (docs/v2/s1/captures), PREFIXE (« tenir-1400 »).
// Chaque capture : <PREFIXE>-<nn>-<quoi>.png ; <PREFIXE>-releve.json : le tic, la feuille, les textes de la feuille, de
// l'annonce et des boutons montrés, les épingles du champ 9 vues par observer(). Aucune durée n'est une mesure.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seanceBanc, graineDeRequete } from './seance-banc.mjs';
import { LIEUX_ACTE_I } from '../../src/jeu/campagne.js';
import { nomCapture } from './ui-u1-captures.mjs';

const attendre = ms => new Promise(r => setTimeout(r, ms));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export default async (a) => {
  const env = process.env, SORTIE = path.resolve(racine, env.SORTIE || 'docs/v2/s1/captures'), PREFIXE = env.PREFIXE || 'tenir';
  let numero = 1;
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const cliquer = sel => a.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || !e.getClientRects().length) return false; e.click(); return true; })()`);
  const lireLieu = nom => JSON.parse(readFileSync(path.join(racine, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
  const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lireLieu(n)]));
  const etat = () => lire(`(() => {
    const vis = e => !!e && !e.hidden && e.getClientRects().length > 0;
    const textes = [...document.querySelectorAll('.hud .feuille, .hud .annonce, .hud [data-role=annonce], .hud [data-role=carnet], .hud [data-role=objectif]')].filter(vis).map(e => (e.dataset.role || e.className) + ' : ' + e.innerText.trim().replace(/\\n+/g, ' | '));
    const c = window.__v2.controle ? window.__v2.controle() : null, o = window.__v2.observer();
    return { tic: window.__v2.info().tic, feuille: c && c.feuille ? c.feuille : null, epingles: o ? o.epingles ?? null : null, textes };
  })()`);
  const rapport = { graine: graineDeRequete(await lire('location.search')), captures: [], erreurs: [] };
  mkdirSync(SORTIE, { recursive: true });
  async function prendre(quoi, nom) {
    await attendre(700);
    const r = await a.send('Page.captureScreenshot', { format: 'png' }), fichier = nomCapture(PREFIXE, numero++, nom);
    writeFileSync(path.join(SORTIE, fichier), Buffer.from(r.result.data, 'base64'));
    rapport.captures.push({ fichier, quoi, ...await etat() });
    console.error(`capture ${fichier}`);
  }
  const ecran = (x, y) => lire(`(() => { const p = window.__v2.versEcran(${x} + 0.5, ${y} + 0.5); return { x: p.x, y: p.y }; })()`);
  const touche = async (t, code, vk) => { await a.key('keyDown', t, code, vk); await a.key('keyUp', t, code, vk); await attendre(200); };
  /** Glisse de (x0, y0) à (x1, y1) (cellules) ; `pendant` : ce qu'on fait avant de relâcher. */
  async function glisser(x0, y0, x1, y1, pendant = null) {
    const p = await ecran(x0, y0), q = await ecran(x1, y1);
    await a.move(p.x, p.y); await a.mouse('mousePressed', p.x, p.y); await attendre(60);
    for (let i = 1; i <= 12; i++) { await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x + (q.x - p.x) * i / 12, y: p.y + (q.y - p.y) * i / 12, button: 'left', buttons: 1 }); await attendre(16); }
    if (pendant) await pendant();
    await a.mouse('mouseReleased', q.x, q.y); await attendre(300); journal(`glissé de (${x0}, ${y0}) à (${x1}, ${y1})`);
  }
  const toucher = async (x, y) => { const p = await ecran(x, y); await a.click(p.x, p.y); await attendre(400); };
  const t0 = Date.now(), journal = m => console.error(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${m}`);
  const avancer = async s => journal(`tic ${await a.eval(`window.__v2.avancer(${s})`)}`);

  const seance = seanceBanc({ requete: await lire('location.search'), lieux, lieu: 'contact' });
  await a.eval(seance.script);
  await attendre(6000);
  await cliquer('[data-role=titre-j2] button[data-nom=commencer]'); await attendre(800);
  journal('le lieu commence');
  const D = lieux.contact.depart, G = lieux.contact.gisements;
  await avancer(60);
  const T = { x: D.x + 2, y: D.y - 8 };
  // un Appel sur le flocon 1, puis un Tenir sur son corps, à 8 cellules du cœur vers ce flocon (graine 1 : le bras du corps y est au tic 620)
  await glisser(D.x, D.y, G[1].x, G[1].y); await avancer(2);
  await glisser(D.x, D.y, T.x, T.y, async () => { await touche('t', 'KeyT', 84); await prendre('le glisser sur son corps, T pressée : ruban et disque de Z', 'glisser-T'); });
  await avancer(8);
  await prendre('l\'épingle Tenir posée sur le corps, son disque', 'posee');
  await toucher(T.x, T.y); await prendre('la feuille de l\'épingle Tenir', 'feuille-tenir');
  await touche('Escape', 'Escape', 27);
  await toucher(G[1].x, G[1].y); await prendre('la feuille de l\'Appel sur le flocon', 'feuille-appel');
  await touche('Escape', 'Escape', 27);
  // Tenir sur le sol libre, loin du corps : refusé
  await glisser(D.x, D.y, D.x, D.y + 40, () => touche('t', 'KeyT', 84)); await avancer(0.3);
  await prendre('Tenir visé sur le sol libre : le refus en mots', 'refus');
  rapport.erreurs = await lire('window.__errs || []');
  writeFileSync(path.join(SORTIE, `${PREFIXE}-releve.json`), JSON.stringify(rapport, null, 1));
  return { captures: rapport.captures.length, erreurs: rapport.erreurs.length };
};
