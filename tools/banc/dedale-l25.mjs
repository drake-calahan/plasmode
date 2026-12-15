// Lot L2-5 du J3, décision 119 (i) : la carte de titre, l'aide, le carnet (sa ligne, le bouton marqué « page neuve » et
// la page du jour 13) et la carte de fin du Dédale, vus dans Chromium sans tête (tools/conteneur.mjs), hors de toute
// mesure de coût. Le Scripté du lieu joue par la séance (&automate=scripte), au banc (&banc : le temps avance par
// window.__v2.avancer ; &campagne=1 : les cartes de titre et de fin). Le banc ne s'ouvre pas au Dédale avec sa carte de
// titre : le script pose dans sessionStorage le bloc de la séance du Dédale (creerSeance({ lieu: 'dedale', graine: 2,
// titre: true }).bloc(), lu sous Node, 72 octets) avec l'entrée « titre » et le rang joué seul, puis recharge la page,
// comme [Rejouer] (principal.js, recharger). Graine 2 : le premier cul-de-sac (b2) vient dans la partie de la page (au
// tic 5 220 au lot L2-5 ; 5 159 dans jouerScripte, carnet-acte2 (5)). Une pause où le temps ne passe plus est dite au
// rapport ; si la pioche est ouverte, une carte y est prise à la main.
//   node tools/conteneur.mjs tools/banc/dedale-l25.mjs --largeur 823 --hauteur 707 --attente 3000 \
//     --requete "mute&touch&banc&campagne=1&lieu=dedale&graine=2&automate=scripte&vitesse=0&dpr=0.5"
// Les captures vont dans docs/v2/j3/captures/l2-5/ (préfixe : la variable d'environnement CAPTURES_PREFIXE, « paysage »
// par défaut ; le dossier : CAPTURES_DOSSIER, lot P1). Rend un rapport JSON : les captures (nom, quoi, tic, carte montrée, ligne du carnet, marque du bouton),
// les lignes du carnet vues, et les erreurs de la page.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { creerSeance } from '../../src/jeu/page.js';
import { LIEUX_ACTE_I } from '../../src/jeu/campagne.js';

const attendre = ms => new Promise(r => setTimeout(r, ms));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
// (lot P1, 122 c) CAPTURES_DOSSIER : un autre dossier de captures, relatif au dépôt (docs/v2/j3/captures/p1 au lot P1)
const SOUS_DOSSIER = process.env.CAPTURES_DOSSIER || 'docs/v2/j3/captures/l2-5';
const DOSSIER = path.join(racine, SOUS_DOSSIER);
const PREFIXE = process.env.CAPTURES_PREFIXE || 'paysage';

export default async (a) => {
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const etat = () => lire(`(() => {
    const c = document.querySelector('[data-role=carnet]'), b = document.querySelector('[data-role=carnet-page]');
    const v = window.__v2.campagne();
    return { tic: window.__v2.info().tic, carnet: c && !c.hidden ? c.textContent.trim() : '', carte: v ? v.carte : null, etat: v ? v.etat : null,
      bouton: b ? { montre: !b.hidden, marque: b.getAttribute('data-marque'), texte: b.textContent } : null };
  })()`);
  const cliquer = sel => a.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
  const rapport = { captures: [], lignes: [], fin: null };
  const t0 = Date.now(), journal = m => console.error(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${m}`);
  async function prendre(nom, quoi) {
    journal(`capture ${nom}`);
    mkdirSync(DOSSIER, { recursive: true });
    await attendre(800);
    const r = await a.send('Page.captureScreenshot', { format: 'png' });
    const fichier = `${PREFIXE}-${nom}.png`;
    writeFileSync(path.join(DOSSIER, fichier), Buffer.from(r.result.data, 'base64'));
    const e = await etat();
    // (lot P1, 122 c) la pioche visible ou non (elle et ses parents sans hidden) à chaque capture
    const piocheVue = await lire(`(() => { let x = document.querySelector('[data-role=pioche]'); if (!x) return null; for (; x; x = x.parentElement) if (x.hidden) return false; return true; })()`);
    rapport.captures.push({ fichier: path.join(SOUS_DOSSIER, fichier), quoi, tic: e.tic, carte: e.carte, carnet: e.carnet, bouton: e.bouton, piocheVue });
  }
  // 0. le bloc de la séance du Dédale, l'entrée « titre », la graine jouée seule ; la page se recharge sur la carte de titre
  const lireLieu = nom => JSON.parse(readFileSync(path.join(racine, 'src', 'logique', 'lieux', `${nom}.json`), 'utf8'));
  const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale'].map(n => [n, lireLieu(n)]));
  const bloc = Buffer.from(creerSeance({ lieux, lieu: 'dedale', graine: 2, titre: true }).bloc()).toString('base64');
  await a.eval(`(() => { sessionStorage.setItem('plasmode.v2.bloc', ${JSON.stringify(bloc)}); sessionStorage.setItem('plasmode.v2.entree', 'titre'); sessionStorage.setItem('plasmode.v2.seul', '2'); location.reload(); return true; })()`);
  await attendre(6000);
  // 1. la carte de titre, puis l'aide des gestes ([Gestes]), puis [Fermer] et [Commencer]
  for (let k = 0; k < 40 && (await etat()).carte !== 'titre'; k++) await attendre(250);
  await prendre('1-titre', 'carte de titre du Dédale');
  await cliquer('[data-role=titre-j2] button[data-nom=gestes]');
  await prendre('2-aide', 'aide des gestes du Dédale (Déplacer le cœur, vouer, soin)');
  // l'aide déborde-t-elle ? sa hauteur, celle de la fenêtre ; puis la carte défilée jusqu'en bas ([Fermer])
  rapport.aide = await lire(`(() => { const c = document.querySelector('[data-role=aide-gestes]'); return { hauteur: c.scrollHeight, fenetre: c.clientHeight }; })()`);
  await a.eval(`(() => { const c = document.querySelector('[data-role=aide-gestes]'); c.scrollTop = c.scrollHeight; return true; })()`);
  await prendre('2b-aide-bas', 'aide des gestes défilée jusqu\'à [Fermer]');
  await cliquer('[data-role=aide-gestes] button[data-nom=fermer]');
  await attendre(300);
  await cliquer('[data-role=titre-j2] button[data-nom=commencer]');
  await attendre(800);
  // 2. le jeu, 1 s à la fois, jusqu'à la marque « page neuve » (le premier cul-de-sac)
  let derniere = '', marque = false, ligneVue = false;
  for (let s = 0; s < 800; s++) {
    await a.eval('window.__v2.avancer(2)');
    await attendre(30);
    if (s % 20 === 0) journal(`tic ${(await etat()).tic}`);
    const e = await etat();
    if (e.carnet !== derniere) { rapport.lignes.push({ tic: e.tic, carnet: e.carnet }); derniere = e.carnet; }
    if (!ligneVue && e.carnet && e.tic > 30) { ligneVue = true; await prendre('3-carnet-ligne', 'une ligne du carnet de l\'acte II en jeu'); }
    if (e.bouton && e.bouton.marque) { marque = true; await prendre('4-page-neuve', 'le bouton du carnet marqué « page neuve » (premier cul-de-sac)'); break; }
    if (e.carte === 'fin') break;
  }
  // 3. la page du carnet, ouverte par le bouton ; [Fermer]
  if (marque) {
    await cliquer('[data-role=carnet-page]');
    await prendre('5-page', 'la page du jour 13, ouverte par le bouton du carnet');
    await cliquer('[data-role=page-carnet] button[data-nom=fermer]');
    await attendre(300);
  }
  // 4. jusqu'à la carte de fin ; [Carnet] y rouvre la page
  let ticAvant = -1, immobile = 0;
  for (let s = 0; s < 800; s++) {
    const e = await etat();
    if (e.carte === 'fin') break;
    // le temps ne passe plus : une pause (la pioche) ; elle est dite au rapport, et une carte est prise à la main si le
    // Scripté ne l'a pas prise
    immobile = e.tic === ticAvant ? immobile + 1 : 0; ticAvant = e.tic;
    if (immobile === 3) {
      const p = await lire('window.__v2.pioche()');
      rapport.pause = { tic: e.tic, pioche: p, campagne: await lire('window.__v2.campagne()') };
      journal(`pause au tic ${e.tic} : ${JSON.stringify(p).slice(0, 300)}`);
      if (p && p.ouverte) {
        await prendre('5b-pioche', 'la pioche ouverte (pause), avant une carte prise à la main');
        await cliquer('button.cartePioche');
        await attendre(500);
        rapport.pause.prise = await cliquer('button[data-nom=prendre]');
      }
    }
    if (immobile > 40) break;
    await a.eval('window.__v2.avancer(10)');
    await attendre(30);
    if (s % 10 === 0) journal(`tic ${e.tic}`);
  }
  const e = await etat();
  if (e.carte === 'fin') {
    await prendre('6-fin', 'carte de fin du Dédale (avec [Carnet] si la page s\'est ouverte)');
    if (await cliquer('[data-role=fin-j2] button[data-nom=carnet]')) {
      await prendre('7-fin-page', 'la page du jour 13 rouverte depuis la carte de fin');
      await cliquer('[data-role=page-carnet] button[data-nom=fermer]');
      await attendre(300);
      rapport.fin = { retour: (await etat()).carte };
    } else rapport.fin = { retour: null, carnetSurFin: false };
  } else rapport.fin = { carte: e.carte, tic: e.tic };
  rapport.erreurs = await lire('window.__errs || []');
  return rapport;
};
