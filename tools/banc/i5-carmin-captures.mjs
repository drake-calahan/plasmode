// Banc du lot I5-carmin (décision 144 c) : Carmin joué seul au banc par le Scripté (LIEUX_BANC_ACTE_II de page.js), à la
// grammaire d'U1 ; captures à la carte de titre, à 0:00, à chaque bulle de première rencontre, au changement de titre du
// panneau Menace (raid daté, raid possible, raid annoncé, raid en cours), aux tics de ARRETS, puis à la carte de fin.
//   node tools/conteneur.mjs tools/banc/i5-carmin-captures.mjs --largeur 1400 --hauteur 966 --attente 3000 \
//     --requete "mute&touch&banc&campagne=1&lieu=carmin&graine=26&automate=scripte&vitesse=0&dpr=0.5"
//   environnement : GRAINE (2), SORTIE (docs/v2/j3/captures/i5-carmin), PREFIXE (« carmin-1400 »), ARRETS (tics, virgules),
//   FIN (tic où le banc s'arrête s'il n'y a pas de carte de fin avant ; 7 300) ; BESOINS (tic : la lentille Besoins, index 3,
//   par le bouton Lentille comme ui-u1-captures.mjs, une capture, puis retour à « aucune »).
//   PAS (secondes de jeu par pas du banc, window.__v2.avancer ; 2, soit 20 tics) ; JOURNAL=1 avec &journal=<fichier> dans la
//   requête (sans &campagne ni &automate) : la partie rejoue ce journal, sans carte de titre (voir plus bas).
// Les durées ne sont pas des mesures (rendu logiciel, sous charge).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { creerSeance } from '../../src/jeu/page.js';
import { LIEUX_ACTE_I } from '../../src/jeu/campagne.js';
import { nomCapture, RELEVE, chevauchements } from './ui-u1-captures.mjs';

const attendre = ms => new Promise(r => setTimeout(r, ms));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export default async (a) => {
  const env = process.env, GRAINE = Number(env.GRAINE || 2), SORTIE = path.resolve(racine, env.SORTIE || 'docs/v2/j3/captures/i5-carmin');
  const PREFIXE = env.PREFIXE || 'carmin', FIN = Number(env.FIN || 7300), PAS = Number(env.PAS || 2);
  const ARRETS = (env.ARRETS || '').split(',').filter(Boolean).map(Number).sort((x, y) => x - y);
  let BESOINS = env.BESOINS ? Number(env.BESOINS) : -1;
  let numero = 1;
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const cliquer = sel => a.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || !e.getClientRects().length) return false; e.click(); return true; })()`);
  const etat = () => lire(`(() => {
    const m = document.querySelector('[data-role=menace]'), o = document.querySelector('[data-role=objectif]'), c = document.querySelector('[data-role=carnet]');
    const b = document.querySelector('[data-role=bulle]');
    const v = window.__v2.campagne(), i = window.__v2.info();
    return { tic: i.tic, menace: m && !m.hidden && m.getClientRects().length ? m.textContent.trim() : '',
      objectif: o && o.getClientRects().length ? o.textContent.trim() : '', carnet: c && c.getClientRects().length ? c.textContent.trim() : '',
      bulle: b && b.getClientRects().length ? { id: b.getAttribute('data-id'), texte: b.textContent.trim() } : null,
      carte: v ? v.carte : null, etat: v ? v.etat : null, enJeu: v ? v.enJeu : null,
      lentille: window.__v2.controle ? window.__v2.controle().lentille : null };
  })()`);
  const rapport = { graine: GRAINE, captures: [], erreurs: [] };
  const t0 = Date.now(), journal = m => console.error(`[${((Date.now() - t0) / 1000).toFixed(0)} s] carmin ${m}`);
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
  // la séance : Carmin seul, la carte de titre d'abord (comme ui-u1-captures.mjs) ; la clé « seul » de la session porte la
  // graine du lieu joué seul (creerSeance({ bloc, seul }) de page.js : graine = seul), pas son rang
  if (env.JOURNAL !== '1') {
    const lireLieu = nom => JSON.parse(readFileSync(path.join(racine, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
    const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lireLieu(n)]));
    const bloc = Buffer.from(creerSeance({ lieux, lieu: 'carmin', graine: GRAINE, titre: true }).bloc()).toString('base64');
    await a.eval(`(() => { sessionStorage.setItem('plasmode.v2.bloc', ${JSON.stringify(bloc)}); sessionStorage.setItem('plasmode.v2.entree', 'titre'); sessionStorage.setItem('plasmode.v2.seul', '${GRAINE}'); location.reload(); return true; })()`);
    await attendre(6000);
    for (let k = 0; k < 60 && (await etat()).carte !== 'titre'; k++) await attendre(250);
    await prendre('carte de titre de Carmin', 'titre');
    await cliquer('[data-role=titre-j2] button[data-nom=commencer]');
    await attendre(800);
    await prendre('0:00, juste après [Commencer]', 'debut');
  } else {
    // JOURNAL=1 : la requête porte &journal=… (les commandes d'un Scripté rejouées par la partie, automate inerte) ; ni bloc
    // ni carte de titre (le banc d'un lieu seul sans &campagne), la partie est en jeu dès le chargement
    await attendre(3000);
    await prendre('0:00, partie rejouée d\'un journal', 'debut');
  }
  const vues = new Set();
  let menaceAvant = (await etat()).menace.replace(/\d+:\d+/g, '#'), ticAvant = -1, immobile = 0;
  for (let s = 0; s < 20000; s++) {
    const e = await etat();
    if (e.carte && e.carte !== 'titre' && e.tic > 0 && !e.enJeu) break;
    if (e.tic >= FIN) break;
    immobile = e.tic === ticAvant ? immobile + 1 : 0; ticAvant = e.tic;
    if (immobile === 3) {
      const p = await lire('window.__v2.pioche()');
      if (p && p.ouverte) {
        await prendre(`pioche ouverte au tic ${e.tic}`, 'pioche');
        await cliquer('button.cartePioche'); await attendre(400);
        if (!(await cliquer('button[data-nom=prendre]'))) await cliquer('button[data-nom=passer]');
      }
    }
    if (immobile > 40) { rapport.bloque = e; break; }
    if (e.bulle && !vues.has('bulle-' + e.bulle.id)) { vues.add('bulle-' + e.bulle.id); await prendre(`bulle « ${e.bulle.texte} »`, `bulle-${e.bulle.id}`); }
    const forme = e.menace.replace(/\d+:\d+/g, '#');
    if (forme !== menaceAvant) { menaceAvant = forme; await prendre(`le panneau Menace change : « ${e.menace} »`, 'menace'); }
    while (ARRETS.length && e.tic >= ARRETS[0]) { const t = ARRETS.shift(); await prendre(`arrêt au tic ${e.tic} (ARRETS ${t})`, `tic-${t}`); }
    if (BESOINS >= 0 && e.tic >= BESOINS) {
      BESOINS = -1;
      for (let k = 0; k < 4 && (await etat()).lentille !== 3; k++) { if (!(await cliquer('[data-role=lentille]'))) break; await attendre(300); }
      if ((await etat()).lentille === 3) await prendre(`lentille Besoins au tic ${e.tic} (bouton Lentille)`, 'lentille-besoins');
      for (let k = 0; k < 4 && (await etat()).lentille; k++) { if (!(await cliquer('[data-role=lentille]'))) break; await attendre(300); }
    }
    await a.eval(`window.__v2.avancer(${PAS})`);
    await attendre(10);
    if (s % 50 === 0) journal(`tic ${e.tic}`);
  }
  rapport.finale = await etat();
  await prendre(`fin du banc (carte ${rapport.finale.carte}, tic ${rapport.finale.tic})`, 'fin');
  rapport.erreurs = await lire('window.__errs || []');
  writeFileSync(path.join(SORTIE, `${PREFIXE}-releve.json`), JSON.stringify(rapport, null, 1));
  return { captures: rapport.captures.length, finale: rapport.finale, erreurs: rapport.erreurs.length };
};
