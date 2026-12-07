// PLASMODE v2 — la page du jeu (cahier du J1, § 3.2, § 3.8, § 3.9 et § 7.7, lot C).
// Démarrage : GL, profil de qualité, peau (le pilote de src/v2/peau.js et SimPeau), rendu. Puis la carte de titre, les
// entrées (src/interface/ecoute.js), et la boucle de chaque image :
//   horloge → tics de partie (chacun publie sa trame) → lecteur → adaptateur et pilote (peau.tic) → pas de peau (60 par
//   seconde) → image (composition, surcouche 2D, écran).
// Le coût du tic plus celui du pilote est mesuré et passé à l'horloge. Les premières apparitions prennent leur image pour
// la planche datée de la carte de fin. Ni le cœur ni le Lobe gras ne vont à la peau : la surcouche (lentilles.js) les montre.
//
// Adresses :
//   index.html                la page du jeu (Éveil)
//   index.html?mesure         la page de mesure (src/jeu/mesure.js, § 3.9)
//   index.html?banc&...       le mode banc (§ 3.9) : source, graine, bruit, automate | journal, vitesse (0 : seul __v2.avancer
//                             fait avancer le temps), auDela, reprendre ;
//                             ni carte ni entrée ; &sauver=0 : pas de sauvegarde tous les 100 tics (seulement __v2.sauver())
//   &f=0|1|2                  cran de finesse du profil (défaut 1) ; &profil=n ; &touch ; &pc
// window.__v2 (avancer, info, capture, journal, empreintes, sauver) sert au banc, en lecture ; window.__errs recueille les
// erreurs (index.html).
import { createGL } from '../gl.js';
import { SimPeau, setWorldSize } from '../sim.js';
import { Renderer } from '../render.js';
import { pickProfile, Governor } from '../quality.js';
import { Peau } from '../v2/peau.js';
import {
  creerPartie, soumettreJoueur, avancerPartie, prendreTrame, rendreTrame, etatPartie, journal, restaurerPartie,
  empreintePartie, mesuresPartie,
} from './partie.js';
import { creerHorloge, regler, ralentir, avancerHorloge, vitesseEffective, vitesseChoisie, ecartAffiche } from './horloge.js';
import { creerEnregistrement } from './enregistrement.js';
import { creerStockage, supportNavigateur } from './stockage.js';
import { creerLecteur, PROPRIO_MUR, VIDE, EP_LIGNES, EP_LARGEUR } from '../interface/lecteur-trame.js';
import { creerAdaptateur } from '../peau/adaptateur.js';
import { creerCamera, redimensionner, poserBoite, ajusterPalier, versEcran } from '../interface/camera.js';
import { creerControle } from '../interface/controle.js';
import { ecouter } from '../interface/ecoute.js';
import { creerHud, modeleHud, creerEmergences } from '../interface/hud.js';
import { creerLentilles, etiquettesScene } from '../interface/lentilles.js';
import { creerCarnet, memoireLocale } from '../interface/carnet.js';
import { distancesCorps, floconsFin } from '../interface/vue-ecran.js';
import { politiqueEveil } from '../interface/automates/politique-eveil.js';
import { politiqueMinimale } from '../interface/automates/politique-minimale.js';

const q = new URLSearchParams(location.search);
const num = (k, d) => (q.has(k) && q.get(k) !== '' && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : d);
const BANC = q.has('banc'), MESURE = q.has('mesure');
const TOUCH = q.has('touch') || (!q.has('pc') && matchMedia('(pointer: coarse)').matches);
const PROF = pickProfile(num('profil', 0), TOUCH);
const CRAN = Math.max(0, Math.min(2, num('f', 1)));
export const CELL = 8;   // unités de monde par cellule de la maille (celles de la peau)
// L'échelle de la v1 à l'écran, par pixel de la plus petite dimension de la toile (docs/v2/peau.md, src/v2/demo.js) :
// 0,786 à 707 px au téléphone, 0,735 à 625 px à l'ordinateur. ECH = z1 / z2 (z2 : l'échelle de la v2 au palier × 1).
const Z1 = { mobile: 0.786 / 707, pc: 0.735 / 625 };
const maintenant = () => performance.now();

// ---------------------------------------------------------------- le moteur de la peau

/**
 * GL, SimPeau, pilote et rendu pour une maille W × H, sur `canvas`. ech : l'échelle des agents (src/v2/demo.js).
 * Rend { gl, sim, peau, ren, E, pas(), dessiner(temps), boite } ; boite : la boîte ronde des murs { cx, cy, rayon } (cellules).
 */
export function creerMoteur({ canvas, W, H, graine = 1, ech = 0.9, cran = CRAN, profil = PROF, boite }) {
  const AG = profil.agents[cran];
  const gl = createGL(canvas);
  setWorldSize(W * CELL, H * CELL);
  const sim = new SimPeau(gl, AG[0], AG[1], 1.5, { W, H, cell: CELL, finesse: num('fin', AG[2] / ech) });
  const peau = new Peau({ W, H, cell: CELL, agents: sim.N, finesse: sim.finesse, graine, ech });
  const ren = new Renderer(gl, canvas, { peau: true });
  ren.setLite(profil.lite); ren.bloomMips = profil.bloomMips;
  ren.deep.set([0.26, 0.09, 0.00]); ren.mid.set([1.00, 0.60, 0.05]); ren.hot.set([1.00, 0.95, 0.62]);   // l'or de la v1
  const disque = new Float32Array([boite.cx * CELL, boite.cy * CELL, boite.rayon * CELL, 1]);
  const E = { pulsation: peau.P.pulsation, pulsK: peau.P.pulsK, ondes: peau.P.ondes, matiere: peau.P.matiere, trait: peau.P.trait, disque, cible: new Float32Array(4), voir: new Float32Array([peau.P.secours, 1, 1, 1]) };
  return {
    gl, sim, peau, ren, E, boite, ag: AG,
    /** Un pas de peau (1/60 s). */
    pas() { peau.pas(); sim.televerser(peau); sim.step(peau.P); },
    /** La composition, à l'instant `temps` (s). */
    dessiner(temps) { ren.clearSprites(); ren.drawPeau(sim, temps, E); },
  };
}

/** La boîte ronde d'une trame : le centre et le rayon (cellules, coordonnées de la caméra) des cellules hors des murs. */
export function boiteDe(vue) {
  const W = vue.W, H = vue.H, pr = vue.proprio;
  let n = 0, sx = 0, sy = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pr[y * W + x] !== PROPRIO_MUR) { n++; sx += x + 0.5; sy += y + 0.5; }
  const cx = n ? sx / n : W / 2, cy = n ? sy / n : H / 2;
  let r2 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pr[y * W + x] !== PROPRIO_MUR) r2 = Math.max(r2, (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2);
  return { cx, cy, rayon: Math.sqrt(r2) + 0.5 };
}

/** La source d'une partie d'après l'adresse (mode banc) : un lieu (chargé), ou une scène. */
async function sourceDe(nom) {
  if (nom === 'reference') return { scene: 'reference', joueur: q.get('automate') === 'joueur' };
  if (nom === 'disque') return { scene: 'disque', cellules: num('cellules', 2000), K: num('K', 1) };
  const r = await fetch(new URL('../logique/lieux/eveil.json', import.meta.url));
  if (!r.ok) throw new Error(`lieu « eveil » introuvable (${r.status})`);
  return r.json();
}

// ---------------------------------------------------------------- statistiques des temps

function creerSerie(taille = 1 << 14) {
  const v = new Float32Array(taille);
  let n = 0, somme = 0, pire = 0;
  return {
    noter(x) { v[n % taille] = x; n++; somme += x; if (x > pire) pire = x; },
    resume() {
      const k = Math.min(n, taille);
      if (!k) return { moy: 0, p99: 0, pire: 0, n: 0 };
      const t = Array.from(v.subarray(0, k)).sort((a, b) => a - b);
      return { moy: somme / n, p99: t[Math.min(k - 1, Math.floor(0.99 * k))], pire, n };
    },
    vider() { n = 0; somme = 0; pire = 0; },
  };
}

// ---------------------------------------------------------------- la page

async function demarrer() {
  const toile = document.getElementById('c'), toile2d = document.getElementById('lentilles'), racine = document.getElementById('jeu');
  const nomSource = BANC ? (q.get('source') || 'eveil') : 'eveil';
  const source = await sourceDe(nomSource);
  const graine = Math.max(1, Math.floor(num('graine', nomSource === 'reference' ? 7 : 1)));
  const options = { graine };
  if (BANC && q.has('bruit')) options.bruitLongueur = num('bruit', 0.15);
  let journalBanc = [];
  if (BANC && q.get('journal')) {
    const r = await fetch(q.get('journal'));
    journalBanc = await r.json();
    if (!Array.isArray(journalBanc)) journalBanc = journalBanc.journal || [];
  }
  const auDela = BANC && q.get('auDela') === '1';
  const nomLieu = source.nom || source.scene;

  // la sauvegarde (§ 3.8) : IndexedDB et localStorage, sous try/catch
  let memoire = null; try { memoire = globalThis.localStorage; memoire.getItem('plasmode'); } catch { memoire = null; }
  let stockage = null; try { if (globalThis.indexedDB) stockage = creerStockage(supportNavigateur()); } catch { stockage = null; }
  const enreg = creerEnregistrement({ stockage, memoire, nom: nomLieu });
  const sauverPeriodique = !(BANC && q.get('sauver') === '0');   // &sauver=0 (banc) : seules les sauvegardes forcées (sauver())

  // la partie
  let P = null, prise = null, vue = null, net = true, trames = 0;
  const lecteur = creerLecteur();
  async function reprise() {
    const r = await enreg.charger();
    if (!r) return null;
    let queue = r.queue;
    if (journalBanc.length) queue = queue.concat(journalBanc.filter(e => e.tic >= r.tic));
    return restaurerPartie(source, r.sauvegarde, { queue });
  }
  P = BANC && q.get('reprendre') === '1' ? await reprise() : null;
  if (P === null) P = creerPartie(source, { ...options, journal: journalBanc });
  // une trame avant tout : le tic 0 joué (la goutte posée, la pénombre levée) ; sans lui rien ne se montre
  avancerPartie(P, 1, { auDela });
  prendre();

  function prendre() {
    const t = prendreTrame(P);
    if (t === null) return false;
    if (prise !== null) rendreTrame(P, prise.buffer);
    prise = t; vue = lecteur.lire(t.buffer); trames++;
    return true;
  }

  // la caméra, l'écran, le contrôle
  const W = vue.W, H = vue.H, boite = boiteDe(vue);
  const camera = creerCamera({ largeur: W, hauteur: H });
  const horloge = creerHorloge({ dt: 0.1, ticsMax: 2 });
  const controle = creerControle({
    camera,
    soumettre: c => { if (!BANC) soumettreJoueur(P, c); },
    regler: v => regler(horloge, v),
    ralentir: o => ralentir(horloge, o),
  });
  const carnet = creerCarnet({ memoire: memoireLocale() });
  let enJeu = BANC, finMontree = false;
  const hud = creerHud({
    document, racine, controle, toiles: [toile, toile2d],
    commencer: () => { hud.cacher(); commencer(); },
    continuer: async () => { hud.cacher(); const R = await reprise(); if (R) remplacer(R); commencer(); },
    rejouer: () => { try { sessionStorage.setItem('plasmode.v2.rejouer', '1'); } catch { /* rien */ } enreg.effacer(); location.reload(); },
  });
  const lentilles = creerLentilles({ toile: toile2d });
  let d = null;
  function disposer() {
    const w = Math.max(1, racine.clientWidth || innerWidth), h = Math.max(1, racine.clientHeight || innerHeight);
    d = hud.disposer(w, h);
    redimensionner(camera, w, h, d.marges);
    return { w, h };
  }
  disposer();
  poserBoite(camera, boite);

  // le moteur de la peau, à l'échelle de la v1 (ECH = z1 / z2, z2 l'échelle de la v2 au palier × 1, en unités de monde)
  const z1 = (Z1[PROF.key] || Z1.pc) * Math.min(camera.largeurEcran, camera.hauteurEcran);
  const ech = num('ech', z1 / (camera.echelle / CELL));
  let resK = 1;
  function ajusterToile() {
    let dpr = Math.min(num('dpr', devicePixelRatio || 1), PROF.dprCap) * resK;
    const cw = camera.largeurEcran, ch = camera.hauteurEcran, px = cw * ch * dpr * dpr;
    if (px > PROF.maxPx * resK * resK) dpr *= Math.sqrt(PROF.maxPx * resK * resK / px);
    const w = Math.max(2, Math.round(cw * dpr)), h = Math.max(2, Math.round(ch * dpr));
    if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; }
  }
  ajusterToile();
  const M = creerMoteur({ canvas: toile, W, H, graine: P.graine, ech, boite });
  M.ren.resize();
  const peau = M.peau, adaptateur = creerAdaptateur(W, H);
  // l'affichage courbé de la peau, pour la surcouche, la sélection et les gestes (camera.js)
  camera.ondes = {
    versLogique: (x, y) => { const l = peau.versLogique(x * CELL, y * CELL); return [l[0] / CELL, l[1] / CELL]; },
    versAffiche: (x, y) => { const a = peau.versEcran(x * CELL, y * CELL); return [a[0] / CELL, a[1] / CELL]; },
  };
  const gov = new Governor(PROF, {
    res: k => { resK = k; ajusterToile(); M.ren.resize(); },
    fx: f => { M.ren.bloomMips = f >= 2 ? PROF.bloomMips : f === 1 ? Math.min(3, PROF.bloomMips) : 0; },
    finesse: () => { crans.finesse++; },
  });
  const crans = { res: () => resK, fx: () => gov.fx, finesse: 0 };
  const regulateur = q.get('regulateur') !== '0';

  // les premières apparitions : leur image est prise juste après la composition suivante
  const demandes = [];
  const emergences = creerEmergences({
    capturer: ({ x, y }) => { const c = document.createElement('canvas'); c.width = 160; c.height = 160; demandes.push({ c, x, y }); return c; },
  });
  function servirDemandes() {
    while (demandes.length) {
      const { c, x, y } = demandes.shift();
      try {
        const k = toile.width / camera.largeurEcran, p = camera.ondes.versAffiche(x + 0.5, y + 0.5);
        const mg = camera.marges, ux = mg.gauche + (camera.largeurEcran - mg.gauche - mg.droite) / 2, uy = mg.haut + (camera.hauteurEcran - mg.haut - mg.bas) / 2;
        const sx = (ux + (p[0] - camera.cx) * camera.echelle) * k, sy = (uy + (p[1] - camera.cy) * camera.echelle) * k, demi = 80 * k;
        const ctx = c.getContext('2d');
        ctx.drawImage(toile, sx - demi, sy - demi, 2 * demi, 2 * demi, 0, 0, 160, 160);
        ctx.drawImage(toile2d, (sx - demi) * toile2d.width / toile.width, (sy - demi) * toile2d.height / toile.height, 2 * demi * toile2d.width / toile.width, 2 * demi * toile2d.height / toile.height, 0, 0, 160, 160);
      } catch { /* l'image manquera à la planche */ }
    }
  }

  // l'automate du banc : une politique de B0 sur la trame de chaque tic joué, avant le tic suivant (§ 3.9), aux tics où
  // l'arène la fait décider (tools/automates/automates.mjs : eveil aux fins de pouls, minimal aux tics ≡ 9 mod 10)
  const automate = BANC && !journalBanc.length ? q.get('automate') || 'inerte' : 'inerte';
  const politique = automate === 'eveil' ? { f: politiqueEveil, periode: 60, reste: 59 } : automate === 'minimal' ? { f: politiqueMinimale, periode: 10, reste: 9 } : null;
  let distances = null;
  const sortie = [];
  function decider() {
    if (politique === null || vue.tic % politique.periode !== politique.reste) return;
    if (distances === null || distances.length < vue.N) distances = new Int32Array(vue.N);
    distancesCorps(vue, distances);
    const n = politique.f(vue, distances, sortie);
    for (let a = 0; a < n; a++) soumettreJoueur(P, sortie[a]);
  }

  // les mesures (§ 3.9, J1-22, J1-24) et les empreintes du banc
  const S = { tic: creerSerie(), pilote: creerSerie(), image: creerSerie(), surcouche: creerSerie(), ticPilote: creerSerie(), ticsImage: creerSerie() };
  const secondes = [];   // par seconde réelle : { images, ticPiloteMoyParImage, ticsMax, pire image }
  let seconde = { t0: 0, images: 0, tp: 0, ticsMax: 0, imagePire: 0 };
  const empreintes = [];
  let temps = 0;   // secondes d'affichage depuis le départ

  // un tic de partie et ce qui le suit (trame, lecteur, automate, écran, adaptateur, pilote, sauvegarde)
  function jouerTic() {
    const t0 = maintenant();
    if (avancerPartie(P, 1, { auDela }) === 0) return -1;
    const t1 = maintenant();
    if (!prendre()) return -1;
    decider();
    controle.trame(vue); carnet.trame(vue, temps, controle.etat()); emergences.trame(vue, temps);
    const t2 = maintenant();
    peau.tic(adaptateur.remplir(vue), net); net = false;
    const t3 = maintenant();
    if (sauverPeriodique) enreg.apresTic(P);
    // la copie de la sauvegarde (copierEtat, tous les 100 tics) tourne sur le fil : elle compte dans le coût du tic où
    // elle tombe, donc dans l'image et dans le coût passé à l'horloge (§ 3.8, J1-24)
    const t4 = maintenant();
    S.tic.noter(t1 - t0); S.pilote.noter(t3 - t2); S.ticPilote.noter(t1 - t0 + t3 - t2 + t4 - t3);
    if (BANC && vue.tic % 10 === 9) empreintes.push({ tic: vue.tic, empreinte: empreintePartie(P) });
    return t1 - t0 + t3 - t2 + t4 - t3;
  }
  function remplacer(R) {
    if (prise !== null) { rendreTrame(P, prise.buffer); prise = null; }
    P = R; net = true;
    avancerPartie(P, 0);
    if (!prendre()) { avancerPartie(P, 1, { auDela }); prendre(); }
    peau.tic(adaptateur.remplir(vue), true); net = false;
  }
  function commencer() {
    enJeu = true;
    carnet.commencer(temps);
    regler(horloge, 1);
  }

  // la carte de fin (hors banc)
  function fin() {
    if (BANC || finMontree) return;
    const e = etatPartie(P);
    if (e.etat === 'enCours') return;
    finMontree = true;
    // les flocons de l'objectif (F0 exclu), pas tous les gisements tenus
    const { tenus, cible } = floconsFin(vue);
    hud.fin({ cause: e.cause, tics: e.tic + 1, pic: e.pic, tenus, cible }, emergences.planche());
    enreg.effacer();
  }

  // La surcouche (lentilles.js) et le HUD : ils ne se refont que si ce qu'ils montrent a pu changer depuis la dernière
  // fois — une trame lue, un geste ou un bouton (controle.version), la caméra, le temps affiché (au quart de seconde : les
  // décomptes et la durée des puces), la ligne du carnet, la vitesse — ou si une loupe grossit la peau vivante. Sinon
  // l'image garde la surcouche déjà dessinée et le HUD déjà posé : aucune allocation, aucun travail. `forcer` les refait.
  // Rend l'instant où la surcouche est finie (le HUD suit).
  const cle = new Float64Array(12), cleNeuve = new Float64Array(12);
  let ligneVue = null;
  function ecran(forcer, ts) {
    const ligne = carnet.ligne(), choisie = vitesseChoisie(horloge), effective = vitesseEffective(horloge);
    cleNeuve[0] = trames; cleNeuve[1] = controle.version(); cleNeuve[2] = camera.cx; cleNeuve[3] = camera.cy; cleNeuve[4] = camera.echelle;
    cleNeuve[5] = camera.largeurEcran; cleNeuve[6] = camera.hauteurEcran; cleNeuve[7] = Math.floor(temps * 4);
    cleNeuve[8] = choisie; cleNeuve[9] = ecartAffiche(choisie, effective) ? Math.round(effective * 10) : -1; cleNeuve[10] = enJeu ? 1 : 0; cleNeuve[11] = ligne ? ligne.fin : -1;
    let pareil = !forcer && ligne === ligneVue && !controle.loupeOuverte();
    for (let k = 0; pareil && k < 12; k++) pareil = cle[k] === cleNeuve[k];
    if (pareil) return ts;
    cle.set(cleNeuve); ligneVue = ligne;
    // (les entrées de la surcouche et du HUD sont reprises d'un redessin à l'autre, comme le modèle : un redessin n'alloue
    // rien, arbitrage du 08/12, J1-21)
    const etat = controle.etat(), actives = emergences.actives(vue, temps, ligne);
    vitesseEcran.choisie = choisie; vitesseEcran.effective = ecartAffiche(choisie, effective) ? effective : null;
    entreeLentilles.largeur = camera.largeurEcran; entreeLentilles.hauteur = camera.hauteurEcran; entreeLentilles.emergences = actives;
    const s = lentilles.dessiner(vue, etat, camera, entreeLentilles);
    const tl = maintenant();
    entreeHud.vue = vue; entreeHud.etat = etat; entreeHud.ligne = ligne; entreeHud.temps = temps; entreeHud.disposition = d; entreeHud.emergences = actives;
    entreeHud.etiquettes = etiquettesScene(s, entreeHud.etiquettes);   // les puces d'apparition évitent les étiquettes de la toile
    hud.image(modeleHud(entreeHud, sortieHud));
    return tl;
  }
  const vitesseEcran = { choisie: 1, effective: null }, entreeLentilles = { largeur: 0, hauteur: 0, emergences: null }, sortieHud = {};
  const entreeHud = { vue: null, etat: null, ligne: null, temps: 0, vitesse: vitesseEcran, camera, disposition: null, emergences: null, etiquettes: [] };

  // la boucle
  peau.tic(adaptateur.remplir(vue), true); net = false;
  let dernier = 0, coutTic = 0, acc = 0;
  function image(now) {
    requestAnimationFrame(image);
    const ti = maintenant();
    const rdt = dernier ? Math.min(0.25, (now - dernier) / 1000) : 0; dernier = now;
    temps += rdt;
    if (regulateur && enJeu) gov.sample(rdt);
    // les tics dus
    let tp = 0, joues = 0;
    if (enJeu) {
      const n = avancerHorloge(horloge, rdt, coutTic);
      for (let i = 0; i < n; i++) { const c = jouerTic(); if (c < 0) break; tp += c; joues++; }
      if (joues) coutTic = coutTic ? 0.8 * coutTic + 0.2 * tp / joues : tp / joues;
      // fin de partie : les événements restants arrivent dans des trames du même état
      if (!joues && prendre()) { controle.trame(vue); carnet.trame(vue, temps, controle.etat()); emergences.trame(vue, temps); }
      fin();
    }
    S.ticsImage.noter(joues);
    // l'écran
    controle.image(now, rdt);
    carnet.avancer(temps);
    // les pas de peau, 60 par seconde
    acc += rdt;
    let pas = 0;
    while (acc >= 1 / 60 && pas < PROF.maxSteps) { M.pas(); acc -= 1 / 60; pas++; }
    if (acc > 0.1) acc = 0;
    // la vue de la composition : le point montré au centre de l'écran, en unités de monde (caméra en cellules)
    const w = camera.largeurEcran, h = camera.hauteurEcran, mg = camera.marges;
    const ux = mg.gauche + (w - mg.gauche - mg.droite) / 2, uy = mg.haut + (h - mg.haut - mg.bas) / 2;
    M.ren.view[0] = (camera.cx + (w / 2 - ux) / camera.echelle) * CELL;
    M.ren.view[1] = (camera.cy + (h / 2 - uy) / camera.echelle) * CELL;
    M.ren.view[2] = camera.echelle / CELL * (toile.width / w);
    M.dessiner(temps);
    const ts = maintenant();
    ecran(false, ts);
    servirDemandes();
    const tf = maintenant();
    S.surcouche.noter(tf - ts);
    S.image.noter(tf - ti - tp);
    // par seconde
    if (!seconde.t0) seconde.t0 = now;
    seconde.images++; seconde.tp += tp; seconde.ticsMax = Math.max(seconde.ticsMax, joues); seconde.imagePire = Math.max(seconde.imagePire, tf - ti);
    if (now - seconde.t0 >= 1000) {
      secondes.push({ tic: vue.tic, images: seconde.images, ticPilote: seconde.tp / seconde.images, ticsMax: seconde.ticsMax, imagePire: +seconde.imagePire.toFixed(2), vitesse: vitesseEffective(horloge) });
      if (secondes.length > 4000) secondes.shift();
      seconde = { t0: now, images: 0, tp: 0, ticsMax: 0, imagePire: 0 };
    }
  }

  // le redimensionnement, la page cachée, les entrées
  addEventListener('resize', () => { disposer(); ajusterPalier(camera); ajusterToile(); M.ren.resize(); });
  const cacher = () => { try { enreg.cacher(P); } catch { /* gardé */ } };
  addEventListener('pagehide', cacher);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cacher(); });
  if (!BANC) ecouter(toile, controle.gestes, { fenetre: window });

  // le départ : la carte de titre, ou la partie (banc, ou [Rejouer])
  let rejouer = false; try { rejouer = sessionStorage.getItem('plasmode.v2.rejouer') === '1'; sessionStorage.removeItem('plasmode.v2.rejouer'); } catch { /* rien */ }
  if (BANC) {
    const v = num('vitesse', 1);
    if (v === 0.5) { regler(horloge, 1); ralentir(horloge, true); } else regler(horloge, [0, 1, 2, 4].includes(v) ? v : 1);
    hud.cacher();
  } else if (rejouer) { hud.cacher(); commencer(); } else hud.titre({ sauvegarde: enreg.aSauvegarde() });
  requestAnimationFrame(image);

  // ---------------------------------------------------------------- crochets du banc (§ 3.9), en lecture
  window.__v2 = {
    /** Joue `secondes` de jeu tout de suite (mode banc), puis la peau repart nette. Rend le tic. */
    avancer(s) {
      const n = Math.round(s * 10);
      for (let i = 0; i < n; i++) if (jouerTic() < 0) break;
      peau.tic(adaptateur.remplir(vue), true);
      return vue.tic;
    },
    info() {
      const e = etatPartie(P), t = S.tic.resume(), ti = S.ticsImage.resume();
      let cellules = 0; for (let i = 0; i < vue.N; i++) cellules += vue.proprio[i] === 1 ? 1 : 0;
      return {
        tic: vue.tic, cellules, objectif: { id: vue.objectif[0], progres: vue.objectif[1], cible: vue.objectif[2], finTics: vue.objectif[3] },
        issue: e, enJeu, fin: finMontree,
        mesures: {
          tic: { moy: t.moy, p99: t.p99, pire: t.pire, n: t.n }, pilote: S.pilote.resume().moy, pilotePire: S.pilote.resume().pire,
          ticPilote: S.ticPilote.resume(), image: S.image.resume().moy, imageP99: S.image.resume().p99,
          surcouche: S.surcouche.resume(), ticsParImage: { moy: ti.moy, max: ti.pire }, vitesseEffective: vitesseEffective(horloge),
          tramesSautees: mesuresPartie(P).tramesSautees, copie: enreg.mesures().copie, secondes: secondes.slice(),
          crans: { res: crans.res(), fx: crans.fx(), finesse: crans.finesse }, profil: PROF.key, cran: CRAN, toile: [toile.width, toile.height],
          agents: M.sim.N, ech: +ech.toFixed(3), piste: [M.sim.TW, M.sim.TH],
        },
      };
    },
    /** Vide les mesures (le banc mesure à partir d'un instant choisi). */
    vider() { for (const k in S) S[k].vider(); secondes.length = 0; },
    capture() { M.dessiner(temps); return toile.toDataURL('image/jpeg', 0.9); },
    /**
     * J1-21 : `n` images enchaînées sans tic, chacune un pas de peau, la composition, l'attente de la carte (lecture d'un
     * pixel : la carte a fini la composition), la surcouche 2D et le HUD. Rend en ms, par image : { image: { moy, p99, pire }
     * (la somme des cinq), pas, composition, attente, surcouche: { moy, p99 }, hud: { moy, p99 }, surcoucheHud: { moy, p99 } }.
     * `forcer` (vrai par défaut) redessine la surcouche et le HUD à chaque image ; faux, ils ne se refont que si ce qu'ils
     * montrent a changé, comme dans la boucle de la page.
     */
    chronoImage(n = 60, forcer = true) {
      const im = creerSerie(), pp = creerSerie(), co = creerSerie(), at = creerSerie(), sc = creerSerie(), hu = creerSerie(), sh = creerSerie(), px = new Uint8Array(4), gl = M.gl;
      for (let k = 0; k < n; k++) {
        const t0 = maintenant();
        M.pas(); temps += 1 / 60;
        const t1 = maintenant(); pp.noter(t1 - t0);
        M.dessiner(temps);
        const t2 = maintenant(); co.noter(t2 - t1);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const t3 = maintenant(); at.noter(t3 - t2);
        const t4 = ecran(forcer, t3); sc.noter(t4 - t3);
        const t5 = maintenant(); hu.noter(t5 - t4); sh.noter(t5 - t3);
        im.noter(t5 - t0);
      }
      const r = im.resume(), s = sc.resume(), h = hu.resume(), b = sh.resume();
      return { image: { moy: r.moy, p99: r.p99, pire: r.pire }, pas: pp.resume().moy, composition: co.resume().moy, attente: at.resume().moy,
        surcouche: { moy: s.moy, p99: s.p99 }, hud: { moy: h.moy, p99: h.p99 }, surcoucheHud: { moy: b.moy, p99: b.p99 }, n,
        profil: PROF.key, cran: CRAN, agents: M.sim.N };
    },
    journal: () => journal(P),
    empreintes: () => empreintes.slice(),
    sauver: () => enreg.sauver(P).then(() => enreg.derniere()),
    camera: () => ({ cx: camera.cx, cy: camera.cy, echelle: camera.echelle, marges: { ...camera.marges }, largeur: camera.largeurEcran, hauteur: camera.hauteurEcran }),
    controle: () => controle.etat(),
    /** Le point de l'écran (px CSS) où se montre le point (x, y) de la maille (cellules). */
    versEcran: (x, y) => versEcran(camera, x, y),
    /** Les épingles de la trame et leur place à l'écran. */
    epingles() {
      const l = [], e = vue.epingles;
      for (let r = 0; r < EP_LIGNES; r++) { const o = EP_LARGEUR * r; if (e[o] === VIDE) continue; const p = versEcran(camera, e[o + 1] + 0.5, e[o + 2] + 0.5); l.push({ numero: e[o], x: e[o + 1], y: e[o + 2], type: e[o + 3], ex: p.x, ey: p.y }); }
      return l;
    },
  };
}

if (MESURE) import('./mesure.js').then(m => m.lancerMesure({ creerMoteur, boiteDe, sourceDe })).catch(e => { (window.__errs || []).push(String(e && e.stack || e)); });
else demarrer().catch(e => { (window.__errs || []).push(String(e && e.stack || e)); console.error(e); });
