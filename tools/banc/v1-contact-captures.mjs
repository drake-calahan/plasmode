// Banc du lot V1 du J3 (décision 148 b et c) : Premier contact joué seul au banc par l'automate à l'écran (&automate=ecran,
// la politique à l'écran du lieu, celle de la sonde tools/sondes/merci-contact-v1.mjs) ; captures à la carte de titre, à
// 0:00 (le panneau Objectif à deux voies), à la première Menace « À ta merci » (la merci annoncée), à la première trame où
// la feuille Dévorer / Épargner est ouverte, aux tics de ARRETS, puis à la carte de fin (gagnée ou perdue selon la graine).
//   node tools/conteneur.mjs tools/banc/v1-contact-captures.mjs --largeur 1400 --hauteur 966 --attente 3000 \
//     --requete "mute&touch&banc&campagne=1&lieu=contact&graine=1&automate=ecran&vitesse=0&dpr=0.5"
//   environnement : SORTIE (docs/v2/j3/captures/v1), PREFIXE (« contact-1400-g1 »), ARRETS (tics, virgules), FIN (tic où le
//   banc s'arrête sans carte de fin ; 6 100), PAS (secondes de jeu par pas, window.__v2.avancer ; 1, soit 10 tics ; un tic
//   par pas dès « (5/6) » au panneau Objectif, jusqu'à la feuille vue ; avant S1-1b, « pression 5 sur 6 »).
// Chaque capture : <PREFIXE>-<nn>-<quoi>.png ; le relevé <PREFIXE>-releve.json porte pour chacune le tic, les textes du
// panneau Objectif, de la Menace et de la carte montrée, la feuille ouverte, et le relevé des chevauchements (ui-u1-captures.mjs).
// Les durées ne sont pas des mesures (rendu logiciel, sous charge).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seanceBanc, graineDeRequete } from './seance-banc.mjs';
import { LIEUX_ACTE_I } from '../../src/jeu/campagne.js';
import { nomCapture, RELEVE, chevauchements } from './ui-u1-captures.mjs';

const attendre = ms => new Promise(r => setTimeout(r, ms));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export default async (a) => {
  const env = process.env, SORTIE = path.resolve(racine, env.SORTIE || 'docs/v2/j3/captures/v1');
  const PREFIXE = env.PREFIXE || 'contact', FIN = Number(env.FIN || 6100), PAS = Number(env.PAS || 1);
  const ARRETS = (env.ARRETS || '').split(',').filter(Boolean).map(Number).sort((x, y) => x - y);
  let numero = 1;
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const cliquer = sel => a.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || !e.getClientRects().length) return false; e.click(); return true; })()`);
  const etat = () => lire(`(() => {
    const vis = e => !!e && !e.hidden && e.getClientRects().length > 0;
    const m = document.querySelector('[data-role=menace]'), o = document.querySelector('[data-role=objectif]');
    const f = document.querySelector('[data-role=fin-j2]'), fa = document.querySelector('[data-role=fin-acte]');
    const v = window.__v2.campagne(), i = window.__v2.info(), c = window.__v2.controle ? window.__v2.controle() : null;
    return { tic: i.tic, menace: vis(m) ? m.textContent.trim() : '', objectif: vis(o) ? o.textContent.trim() : '',
      fin: vis(f) ? f.innerText.trim() : vis(fa) ? fa.innerText.trim() : '',
      feuille: c && c.feuille ? c.feuille.genre : null, pause: c ? !!c.pause : null,
      carte: v ? v.carte : null, enJeu: v ? v.enJeu : null };
  })()`);
  const rapport = { graine: graineDeRequete(await lire('location.search')), captures: [], erreurs: [] };
  const t0 = Date.now(), journal = m => console.error(`[${((Date.now() - t0) / 1000).toFixed(0)} s] contact ${m}`);
  mkdirSync(SORTIE, { recursive: true });
  async function prendre(quoi, nom) {
    await attendre(700);
    const r = await a.send('Page.captureScreenshot', { format: 'png' });
    const fichier = nomCapture(PREFIXE, numero++, nom);
    writeFileSync(path.join(SORTIE, fichier), Buffer.from(r.result.data, 'base64'));
    const e = await etat();
    let releve = null;
    try { releve = await lire(RELEVE); releve.chevauchements = chevauchements(releve.places); } catch (err) { releve = { erreur: String(err) }; }
    rapport.captures.push({ fichier, quoi, ...e, chevauchements: releve && releve.chevauchements });
    journal(`capture ${fichier} (tic ${e.tic})`);
  }
  // la séance : Premier contact seul, la carte de titre d'abord (comme i5-carmin-captures.mjs)
  const lireLieu = nom => JSON.parse(readFileSync(path.join(racine, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
  const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lireLieu(n)]));
  const seance = seanceBanc({ requete: await lire('location.search'), lieux, lieu: 'contact' });
  await a.eval(seance.script);
  await attendre(6000);
  for (let k = 0; k < 60 && (await etat()).carte !== 'titre'; k++) await attendre(250);
  await prendre('carte de titre de Premier contact', 'titre');
  await cliquer('[data-role=titre-j2] button[data-nom=commencer]');
  await attendre(800);
  await prendre('0:00, juste après [Commencer] : le panneau Objectif à deux voies', 'debut');
  let merciVue = false, feuilleVue = false, ticAvant = -1, immobile = 0;
  for (let s = 0; s < 20000; s++) {
    const e = await etat();
    if (e.carte && e.carte !== 'titre' && e.tic > 0 && !e.enJeu) break;
    if (e.tic >= FIN) break;
    immobile = e.tic === ticAvant ? immobile + 1 : 0; ticAvant = e.tic;
    if (immobile > 40) { rapport.bloque = e; break; }
    if (!merciVue && /merci/i.test(e.menace)) { merciVue = true; await prendre(`la Menace annonce la merci : « ${e.menace} »`, 'merci'); }
    if (!feuilleVue && e.feuille === 'traiter') { feuilleVue = true; await prendre(`la feuille Dévorer / Épargner ouverte (pause ${e.pause})`, 'feuille'); }
    while (ARRETS.length && e.tic >= ARRETS[0]) { const t = ARRETS.shift(); await prendre(`arrêt au tic ${e.tic} (ARRETS ${t})`, `tic-${t}`); }
    // la merci ne dure que le temps que l'automate choisisse (quelques tics) : à « (5/6) » et au-delà, le banc
    // avance tic par tic jusqu'à la feuille vue
    const p = /\((\d+)\/(\d+)\)/.exec(e.objectif), fin = p !== null && Number(p[1]) >= Number(p[2]) - 1 && !feuilleVue;
    await a.eval(`window.__v2.avancer(${fin ? 0.1 : PAS})`);
    await attendre(10);
    if (s % 100 === 0) journal(`tic ${e.tic}`);
  }
  await attendre(1500);
  rapport.finale = await etat();
  await prendre(`fin du banc (carte ${rapport.finale.carte}, tic ${rapport.finale.tic})`, 'fin');
  rapport.erreurs = await lire('window.__errs || []');
  writeFileSync(path.join(SORTIE, `${PREFIXE}-releve.json`), JSON.stringify(rapport, null, 1));
  return { captures: rapport.captures.length, merci: merciVue, feuille: feuilleVue, finale: rapport.finale, erreurs: rapport.erreurs.length };
};
