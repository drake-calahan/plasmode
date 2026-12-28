// PLASMODE v2 — la page du jeu (cahier du J1, § 3.2, § 3.8, § 3.9 et § 7.7, lot C).
// Démarrage : GL, profil de qualité, peau (le pilote de src/v2/peau.js et SimPeau), rendu. Puis la carte de titre, les
// entrées (src/interface/ecoute.js), et la boucle de chaque image :
//   horloge → tics de partie (chacun publie sa trame) → lecteur → adaptateur et pilote (peau.tic) → pas de peau (60 par
//   seconde) → image (composition, surcouche 2D, écran).
// Le coût du tic plus celui du pilote est mesuré et passé à l'horloge. Les premières apparitions prennent leur image pour
// la planche datée de la carte de fin. Ni le cœur ni le Lobe gras ne vont à la peau : la surcouche (lentilles.js) les montre.
//
// (J2, cahier du jalon 2, § 7.10, tâche 2 ; lot C2) La page joue la campagne de l'acte I (src/jeu/page.js : la séance,
// ses cartes, ses pauses ; src/interface/ecran-j2.js : les places neuves du HUD). Un lieu suivant, [Rejouer] et [Rejouer
// l'acte] rechargent la page avec le bloc de campagne (sessionStorage) : la maille change d'un lieu à l'autre. Pendant la
// pause du fantôme ou de la pioche, aucun tic : le fantôme (ou le fantôme de carte) reçoit le budget de l'image.
//
// Adresses :
//   index.html                la page du jeu : la campagne de l'acte I (carte de titre, [Commencer] ou [Continuer])
//   index.html?banc&lieu=detour|…&campagne=1&automate=scripte|…&fantome=local|complet&graine=n
//                             (J2, § 3.9) un lieu seul, ou la campagne (&campagne=1 : cartes et entrées comme la page) ;
//                             &automate=scripte : le Scripté du lieu joue ; &robot=1 : le Scripté conseille sans jouer
//                             (window.__v2.conseil, que le robot du banc rejoue en gestes, tools/banc/jalon2.mjs)
//   index.html?mesure         la page de mesure (src/jeu/mesure.js, § 3.9)
//   index.html?banc&...       le mode banc (§ 3.9) : source, graine, bruit, automate | journal, vitesse (0 : seul __v2.avancer
//                             fait avancer le temps), temps=tics (l'affichage compte en tics joués), auDela, reprendre ;
//                             ni carte ni entrée ; &sauver=0 : pas de sauvegarde tous les 100 tics (seulement __v2.sauver())
//   &f=0|1|2                  cran de finesse du profil (défaut 1) ; &profil=n ; &touch ; &pc
//   &fil=1                    (J3, lot C4, § 5.5) au banc du J1 seulement : la logique tourne dans un Worker de module
//                             (fil-logique.js, par portail.js et pilote-fil.js) ; l'horloge reste ici et demande avancer(n) ;
//                             si le Worker ne se crée pas, repli au fil principal et événement filIndisponible (décision 12) ;
//                             &fil=0 ou rien : le fil principal (défaut). En mode fil : ni sauvegarde ni reprise, ni empreintes
//                             tous les 10 tics ; __v2.avancer, journal et empreinte rendent des promesses.
// window.__v2 (avancer, info, capture, journal, empreintes, sauver ; au J2 fantome, pioche, campagne, observer, conseil,
// jusquaConseil) sert au banc, en lecture et pour le temps ; window.__errs recueille les erreurs (index.html).
import { createGL } from '../gl.js';
import { SimPeau, setWorldSize } from '../sim.js';
import { Renderer } from '../render.js';
import { pickProfile, Governor } from '../quality.js';
import { Peau } from '../v2/peau.js';
import {
  creerPartie, soumettreJoueur, retirerJoueur, avancerPartie, prendreTrame, rendreTrame, etatPartie, journal, restaurerPartie,
  empreintePartie, mesuresPartie, republierTrame,
} from './partie.js';
import { lireAdresse, budgetImage, creerSeance, crochetsBanc, creerConseil, creerAutomateMonde, chargerChiffresPioche, chargerContres, fantomeCarteDe, LIEUX_ECRAN_ACTE_II, LIEUX_BANC_ACTE_II, sauvegardeLieu, refusSauver, ecranDuLieu, seuilPoussee, reglesPage, decideAuChargement, creerTempsAffiche } from './page.js';
import { LIEUX_ACTE_I, LIEUX_CAMPAGNE, ecrireBlocCampagne, TAILLE_BLOC_CAMPAGNE } from './campagne.js';
import { creerHorloge, regler, ralentir, avancerHorloge, vitesseEffective, vitesseChoisie, ecartAffiche } from './horloge.js';
import { creerEnregistrement } from './enregistrement.js';
import { creerRencontres } from '../interface/rencontres.js';
import { creerPremieres } from '../interface/premieres.js';
import { boutsDuFilet, filetAvecBulle, filetUtile, prisesDuFilet } from '../interface/filet-coeur.js';
import { avecAttente, ligneDuBas, bulleQuiReste } from '../interface/ligne-bas.js';
import { creerPropositions, occupe } from '../interface/propositions.js';
import { creerCalme } from '../interface/calme.js';
import { creerStockage, supportNavigateur } from './stockage.js';
import { creerLecteur, PROPRIO_MUR, VIDE, BP_STOCK_P, EP_LIGNES, EP_LARGEUR, ST_LIGNES, ST_LARGEUR, ST_NUMERO, ST_X, ST_Y } from '../interface/lecteur-trame.js';
import { creerAdaptateur } from '../peau/adaptateur.js';
import { masqueMurs } from '../peau/murs.js';
import { creerCamera, redimensionner, poserBoite, ajusterPalier, versEcran } from '../interface/camera.js';
import { creerControle } from '../interface/controle.js';
import { ecouter } from '../interface/ecoute.js';
import { casesBarre, ordreEnCours } from '../interface/ordres.js';
import { creerHud, gardeForte, modeleHud, creerEmergences, placeCarnet, placeLigneLibre, placesActe2, placesBandeau, placesOuvertes, revenuMonte, laisserHater } from '../interface/hud.js';
import { creerLentilles, etiquettesScene, zonesMenace, placesDatees, rectanglesToile } from '../interface/lentilles.js';
import { creerSurvol } from '../interface/survol.js';
import { creerRaccourcis } from '../interface/raccourcis.js';
import { creerCarnet, creerCarnetActe1, creerCarnetActe2, avecAnnonces, memoireLocale } from '../interface/carnet.js';
import { creerRessenti, direRessenti } from '../interface/ressenti.js';
import { creerSignes, ecarterDuCoeur } from '../interface/signes.js';
import { lieuUsure } from '../interface/lieu-usure.js';
import { creerReperes, creerSortie } from '../interface/reperes.js';
import { creerCompteDedale } from '../interface/compte-dedale.js';
import { creerEcranJ2, carnetMontre } from '../interface/ecran-j2.js';
import { zoneNeutre } from '../interface/feuille-doigt.js';
import { suivreMiseAJour } from './mise-a-jour.js';
import { annonce, coeurCouvert, couvrants, creerBulleCede, creerHauteurFeuille, creerVueFeuille, traitAnnonce } from '../interface/vue-feuille.js';
import { distancesCorps, floconsFin, marquesDe, coeursVivants, creerSuiviAzur, suivreAzur, repereAzur } from '../interface/vue-ecran.js';
import { politiqueEveil } from '../interface/automates/politique-eveil.js';
import { politiqueMinimale } from '../interface/automates/politique-minimale.js';
import { creerAutomateEcran } from '../interface/automates/ecran.js';
import { decide } from '../interface/automates/scripte.js';
import { ouvrirPortail, choisirFil } from './portail.js';
import { creerPiloteFil, POLITIQUES_BANC } from './pilote-fil.js';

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
 * murs : (lot P1, décision 122 a) le masque des murs intérieurs de la trame (masqueMurs, src/peau/murs.js), que la peau
 * dessine en rocher ; null : aucun (la mesure du banc, les scènes sans lieu).
 */
export function creerMoteur({ canvas, W, H, graine = 1, ech = 0.9, cran = CRAN, profil = PROF, boite, murs = null }) {
  const AG = profil.agents[cran];
  const gl = createGL(canvas);
  setWorldSize(W * CELL, H * CELL);
  const sim = new SimPeau(gl, AG[0], AG[1], 1.5, { W, H, cell: CELL, finesse: num('fin', AG[2] / ech) });
  const peau = new Peau({ W, H, cell: CELL, agents: sim.N, finesse: sim.finesse, graine, ech });
  if (murs !== null) sim.setMurs(murs);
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
  // (J3, lot C4) la scène de la mesure du tic au Worker (J3-14) : 100 × 100, 5 000 cellules, K = 2
  if (nom === 'grandCorps') return { scene: 'grandCorps', cellules: num('cellules', 5000), K: num('K', 2) };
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

// (J2) les données des quatre lieux de l'acte I ; (lot I5-dédale) et des lieux de l'acte II livrés à l'écran (Le dédale)
// (lot I5-carmin) et du lieu de l'acte II joué seul au banc (LIEUX_BANC_ACTE_II : Carmin, &banc&lieu=carmin)
async function chargerLieux(seul = null) {
  const banc = seul !== null && LIEUX_BANC_ACTE_II.includes(seul) ? [seul] : [];
  const l = await Promise.all([...LIEUX_ACTE_I, ...LIEUX_ECRAN_ACTE_II, ...banc].map(async nom => {
    const r = await fetch(new URL(`../logique/lieux/${nom}.json`, import.meta.url));
    if (!r.ok) throw new Error(`lieu « ${nom} » introuvable (${r.status})`);
    return [nom, await r.json()];
  }));
  return Object.fromEntries(l);
}
// (J2) le passage d'un rechargement à l'autre : le bloc de campagne en base 64, l'entrée ('titre' | 'jeu'), la graine du
// lieu joué seul au banc
const SESSION = { bloc: 'plasmode.v2.bloc', entree: 'plasmode.v2.entree', seul: 'plasmode.v2.seul', reprendre: 'plasmode.v2.reprendre' };
function lireSession(k) { try { const v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return v; } catch { return null; } }
const versBase64 = o => btoa(String.fromCharCode(...o));
const deBase64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
function blocDe(campagne) { const b = new Uint8Array(TAILLE_BLOC_CAMPAGNE); ecrireBlocCampagne(campagne, new DataView(b.buffer), 0); return b; }

async function demarrer() {
  const toile = document.getElementById('c'), toile2d = document.getElementById('lentilles'), racine = document.getElementById('jeu');
  const adresse = lireAdresse(location.search);
  // (J2) la page joue la campagne ; au banc, un lieu (&lieu) ou la campagne (&campagne=1) ; sinon le banc du J1
  const J2 = !BANC || adresse.lieu !== null || adresse.campagne;
  const ROBOT = BANC && q.get('robot') === '1', CARTES = !BANC || adresse.campagne;
  // les entrées du contrôle passent à la séance hors banc, en campagne, au robot et pour l'automate à l'écran (ses gestes)
  const ENTREES = !BANC || adresse.campagne || ROBOT || adresse.automate === 'ecran';
  const nomSource = J2 ? null : BANC ? (q.get('source') || 'eveil') : 'eveil';
  const lieux = J2 ? await chargerLieux(BANC ? adresse.lieu : null) : null;
  // (J2, décision 92 d) les chiffres d'arène des cartes de la pioche (page.js ; null s'ils manquent)
  const chiffresPioche = J2 ? await chargerChiffresPioche() : null;
  // (lot I4, décision 116 e) la table des contre-allèles (J3-26), null tant qu'assets/arene/contres.json manque
  const contres = J2 ? await chargerContres() : null;
  const source = J2 ? null : await sourceDe(nomSource);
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
  // (J3, lot C4) &fil=1 au banc du J1 : le portail du fil de la logique ; repli au fil principal s'il ne s'ouvre pas
  const evenementsFil = [];
  let portail = null;
  if (!J2 && BANC && choisirFil(q, 'local') === 'fil') {
    portail = await ouvrirPortail({ mode: 'fil', surEvenement: e => { evenementsFil.push(e); (window.__errs || []).push(`fil : ${e.type} (${e.raison})`); } });
    if (portail.mode !== 'fil') portail = null;
  }
  const FIL = portail !== null;
  const automateBanc = BANC && !journalBanc.length ? adresse.automate : 'inerte';

  // la sauvegarde (§ 3.8) : IndexedDB et localStorage, sous try/catch ; au J2, celle de la campagne, avec son bloc
  let memoire = null; try { memoire = globalThis.localStorage; memoire.getItem('plasmode'); } catch { memoire = null; }
  let stockage = null; try { if (globalThis.indexedDB) stockage = creerStockage(supportNavigateur()); } catch { stockage = null; }
  let seance = null;
  const enreg = creerEnregistrement({ stockage, memoire, nom: J2 ? 'acte1' : (source.nom || source.scene), campagne: J2 ? () => seance.campagne() : null });
  const sauverPeriodique = !(BANC && q.get('sauver') === '0');   // &sauver=0 (banc) : seules les sauvegardes forcées (sauver())

  // (J2) la séance : reprise de la sauvegarde, bloc d'un rechargement, ou séance neuve
  const blocSession = J2 ? lireSession(SESSION.bloc) : null, entree = J2 ? lireSession(SESSION.entree) : null;
  const seulSession = J2 ? lireSession(SESSION.seul) : null, reprendreSession = J2 && lireSession(SESSION.reprendre) === '1';
  const journalDu = rang0 => (journalBanc.length ? r => (r === rang0 ? journalBanc : []) : null);
  if (J2 && (reprendreSession || (BANC && q.get('reprendre') === '1'))) {
    const r = await enreg.charger({ lieux });
    if (r && lieux[r.nom]) {
      let queue = r.queue;
      if (journalBanc.length) queue = queue.concat(journalBanc.filter(e => e.tic >= r.tic));
      seance = creerSeance({ lieux, bloc: blocDe(r.campagne), partie: restaurerPartie(lieux[r.nom], r.sauvegarde, { queue }), fantome: adresse.fantome, contres });
    }
  }
  if (J2 && seance === null && blocSession) {
    seance = creerSeance({ lieux, bloc: deBase64(blocSession), titre: entree === 'titre', fantome: adresse.fantome, seul: seulSession ? Number(seulSession) : null, contres });
  }
  if (J2 && seance === null) {
    seance = creerSeance({ lieux, graine: adresse.graine, campagne: adresse.campagne, lieu: adresse.lieu, titre: CARTES, fantome: adresse.fantome,
      journal: journalDu(adresse.lieu ? LIEUX_CAMPAGNE.indexOf(adresse.lieu) : 0), contres });
  }
  const lieu = J2 ? lieux[LIEUX_CAMPAGNE[seance.rang()]] : null, rangJ2 = J2 ? seance.rang() : -1;
  // (lot I5-dédale) un lieu de l'acte II : pas de sauvegarde périodique, ni à l'entrée, ni à la page cachée (Choix C5 : le
  // conteneur de l'acte II et la reprise sont de J3-99, avec I5-etau ; la sauvegarde du J2 n'en relit pas le rang) ; la règle
  // est celle de page.js (sauvegardeLieu, essayée sous Node : reprise après la contre-épreuve, m1)
  // (lot I5-carmin, décision 144 c) la grammaire d'U1 (panneaux Objectif et Menace, bulles, légendes, boutons signe et mot) :
  // l'acte I, et Carmin ; Le dédale garde l'écran de son I5. (Lot I5-carmin-b, m2 de contre-i5-carmin) la règle est celle
  // de page.js (reglesPage, essayée sous Node) : acte II, U1, bulles, lieuEcran et panneaux d'U1 en portrait (145 h, D8)
  const regles = reglesPage({ j2: J2, rang: rangJ2 });
  const acteII = regles.acteII;
  const U1 = regles.u1;
  const sauveLieu = !J2 || sauvegardeLieu(rangJ2), sauverLieu = sauverPeriodique && sauveLieu;
  // (J2) les notions du lieu : au contrôle du J2 dès Le détour ; Éveil garde la table du J1 (§ 1 : rien ne change)
  const notions = J2 && rangJ2 > 0 ? [...lieu.notions, ...(lieu.aides || [])] : null;
  const actes = J2 && Array.isArray(lieu.actes) ? lieu.actes : [];
  const solidite = J2 && lieu.lentilles.includes('solidite') ? 2 : J2 && lieu.lentilles.includes('soliditeReduite') ? 1 : 0;
  const besoins = J2 && lieu.lentilles.includes('besoins');   // (J3, § 2.2) la lentille Besoins, ouverte à Carmin
  // (lot I2) la lentille Traces, ouverte à Mer de sel, complétée au Dédale
  const traces = J2 && (lieu.lentilles.includes('traces') || lieu.lentilles.includes('tracesComplete'));
  // rechargement de la page sur le bloc de la séance (lieu suivant, [Rejouer], [Rejouer l'acte], [Continuer] du titre)
  function recharger(entreeNeuve, seul = null) {
    try {
      sessionStorage.setItem(SESSION.bloc, versBase64(seance.bloc())); sessionStorage.setItem(SESSION.entree, entreeNeuve);
      if (seul !== null) sessionStorage.setItem(SESSION.seul, String(seul));
    } catch { /* sans sessionStorage, la page repart de la carte de titre */ }
    location.reload();
  }

  // la partie
  let P = null, prise = null, vue = null, net = true, trames = 0;
  // (lot U1e, décision 138 c) le choix fait sur Azur, suivi de trame en trame pour la carte de fin de Premier contact
  const suiviAzur = creerSuiviAzur();
  // (I7) le contrôle a-t-il lu la trame présente ? Celle du tic 0, prise au démarrage d'un lieu (ou par remplacer()), ne
  // lui passe pas
  let controleAJour = false;
  const lecteur = creerLecteur();
  async function reprise() {
    const r = await enreg.charger();
    if (!r) return null;
    let queue = r.queue;
    if (journalBanc.length) queue = queue.concat(journalBanc.filter(e => e.tic >= r.tic));
    return restaurerPartie(source, r.sauvegarde, { queue });
  }
  // (J3, lot C4) en mode fil, la partie vit dans le Worker : le pilote reçoit ses trames (la politique du banc y décide)
  let pilote = null, apresTrameFil = null;
  const signalerFil = e => { (window.__errs || []).push(`fil : ${e && e.message ? e.message : e}`); };
  if (J2) P = seance.partie();
  else if (FIL) {
    pilote = creerPiloteFil({
      portail, politique: POLITIQUES_BANC[automateBanc] || null, auDela, signaler: signalerFil,
      surTrame: (v, p) => { vue = v; prise = p; trames++; suivreAzur(v, suiviAzur); if (apresTrameFil !== null) apresTrameFil(); },
    });
    await pilote.demarrer(source, { ...options, journal: journalBanc });
  } else {
    P = BANC && q.get('reprendre') === '1' ? await reprise() : null;
    if (P === null) P = creerPartie(source, { ...options, journal: journalBanc });
  }
  // une trame avant tout : le tic 0 joué (la goutte posée, la pénombre levée) ; sans lui rien ne se montre
  // (une partie reprise en pause de pioche ou finie ne joue pas de tic : sa trame est republiée) ; en mode fil, le pilote
  // l'a déjà reçue
  if (!FIL && (avancerPartie(P, 1, { auDela }) === 0 || !prendre())) { republierTrame(P); prendre(); }

  function prendre() {
    const t = prendreTrame(P);
    if (t === null) return false;
    if (prise !== null) rendreTrame(P, prise.buffer);
    prise = t; vue = lecteur.lire(t.buffer); trames++; suivreAzur(vue, suiviAzur);
    return true;
  }

  // la caméra, l'écran, le contrôle
  const W = vue.W, H = vue.H, boite = boiteDe(vue);
  // (I8) une caméra du J2 à la page du J2 : les paliers du portrait (§ 5.7)
  const camera = creerCamera({ largeur: W, hauteur: H, j2: J2 });
  const horloge = creerHorloge({ dt: 0.1, ticsMax: 2 });
  // (décision 226 b) une feuille prend la hauteur de son contenu, et la carte glisse pour montrer le trait qu'elle annonce (vue-feuille.js)
  const GLISSE = J2, vueFeuille = creerVueFeuille({ camera, reduit: () => matchMedia('(prefers-reduced-motion: reduce)').matches });
  // (S1-2c1, décision 161 a) les places de la barre d'ordres, gardées du chargement du lieu à sa fin ; [] à l'Éveil
  const barre = casesBarre(notions);
  const controle = creerControle({
    ...(GLISSE ? { hauteurFeuille: () => NaN } : null),   // (226 b) la carte glisse sous une feuille par vue-feuille.js, et le contrôle ne la bouge plus de lui-même (camera.js, garderAuDessus). Forme d'avant : la distance du bas de l'écran au haut de la feuille, barre comprise
    coeurFixe: lieu.coeurFixe === 1,   // (190 h) toucher un cœur que rien ne déplace le dit
    coeurCourt: lieu.coeurCourt === 1,   // (230 c) là où ses pas se paient même s'il a faim, l'écran ne dit pas « gratuit »
    motSous: (x, y) => (signesMontres ? signes.phraseSous(x, y) : null),   // (204-4, 211 a) la souris lit un signe posé sur le sol nu, non le sol nu
    montrerPart: v => ressenti.montrerPart(v, signes?.croixDite() ?? null),   // (T2b-15) toucher « 1 bras coupé » : la croix de la part revient
    montrerUsure: v => lieuUsure(v, ressenti.modele.gain.cause),   // (251 c, 4) toucher « Usé contre un bras coupé d'Azur » y mène
    couverte: (x, y) => mImage !== null && entreeHud.disposition !== null && couvrants(entreeHud.disposition, { ...mImage, feuille: null, question: null, fantome: null, puces: [] }).some(r => x > r.x - 12 && x < r.x + r.l + 12 && y > r.y - 12 && y < r.y + r.h + 12),   // sans la feuille : le toucher la ferme
    appelDroit: lieu.appelDroit === 1,   // (205 c) l'aperçu d'un Appel montre le passage que la pose tracera
    seuilPoussee: seuilPoussee(lieu),   // (155 d) l'offre lit le seuil du lieu, comme la commande
    camera,
    // (J2) la commande du joueur passe par la séance : le choix de la pioche par choisirCarte
    soumettre: c => { if (!ENTREES) return; if (J2) seance.soumettre(c); else if (FIL) portail.soumettre(c).catch(signalerFil); else soumettreJoueur(P, c); },
    juger: (c, sans) => (J2 ? seance.juger(c, sans) : null),   // (254 b 4) la réponse de la règle au toucher, à l'arrêt comme en marche
    // un ordre annulé avant son tic quitte la partie ; au fil de la logique (banc du J1), la file est de l'autre côté : faux, et l'épingle se lève une fois posée
    retirer: c => ENTREES && (J2 ? seance.retirer(c) : !FIL && retirerJoueur(P, c)),
    regler: v => regler(horloge, v),
    ralentir: o => ralentir(horloge, o),
    notions, actes, solidite, besoins, traces, priorite: J2 && Array.isArray(lieu.notions) && lieu.notions.includes('priorite'),
    lancerFantome: c => { if (J2) seance.lancerFantome(c); },
    annulerFantome: () => { if (J2) seance.annulerFantome(); },
    confirmerFantome: c => { if (J2) seance.confirmerFantome(c); },
    choisirCarte: choix => { if (J2) seance.choisir(choix); },
  });
  if (GLISSE) vueFeuille.suivre(controle.gestes);
  // (J2) le carnet d'un lieu de l'acte I après Éveil (carnet.js, creerCarnetActe1), à la forme du carnet du J1 ; (lot
  // I5-dédale) celui d'un lieu de l'acte II (creerCarnetActe2)
  // (sprint S1, lot S1-1d, § 3.3 point 6) avec les annonces du ressenti : une rupture, une épingle usée, le relais d'un cœur
  // (206 d) et l'attente : une bulle prend sa place, la ligne a son temps ensuite (ligne-bas.js)
  const carnet = avecAttente(avecAnnonces(J2 && rangJ2 > 0 ? (() => {
    const c = (acteII ? creerCarnetActe2 : creerCarnetActe1)({ lieu: LIEUX_CAMPAGNE[rangJ2] }), ctx = { notions };
    // (lot L2-5, 119 c) page() : la page du lieu ouverte par son événement (le carnet de l'acte I n'en a pas : null) ;
    // (m3 de contre-l2-5.md) pageVue() : la même, sans copie, pour l'appel de chaque image
    return { commencer(t) { c.avancer(t); }, trame(v, t) { c.trame(v, t, ctx); }, avancer: t => c.avancer(t), reprendre: t => c.reprendre(t), ligne: () => c.ligne(), page: () => (typeof c.page === 'function' ? c.page() : null), pageVue: () => (typeof c.pageVue === 'function' ? c.pageVue() : null), fin() {} };
  })() : Object.assign(creerCarnet({ memoire: memoireLocale() }), { page: () => null, pageVue: () => null })));
  // (lot U1e, décision 138 a) ce que l'écran sait des données du lieu dès le tic 0 (les menaces datées), à l'acte I seulement
  const lieuEcran = regles.lieuEcran ? ecranDuLieu(lieu) : null;
  // (lot S1-1d, § 3.3) le ressenti : ce que chaque trame lue dit au carnet et à la toile (ressenti.js)
  const ressenti = creerRessenti(lieuEcran);
  function lireCarnet() {
    carnet.trame(vue, temps, controle.etat());
    direRessenti(ressenti, vue, carnet, temps);
  }
  // (lot U1c du J3, U1-9) les bulles de première rencontre de la campagne, à l'acte I (J2 hors acte II) : la liste des vues
  // relue de l'enregistrement, réécrite à chaque bulle qui vient (une bulle vue reste vue après rechargement)
  const rencontres = regles.rencontres ? creerRencontres({ vues: enreg.rencontres(), lieu: LIEUX_CAMPAGNE[rangJ2], notions, seuilPoussee: seuilPoussee(lieu) }) : null;
  // (S1-2c3, décisions 161 h et 168 e) et les propositions de l'écran, une fois par cause dans ce lieu (la même mémoire) ; au plus un message à
  // la fois : qui passe devant est écrit en tête de propositions.js. Le contexte est repris d'une image à l'autre. (Décision 186 f) Au portrait
  // comme en paysage, une bulle de première rencontre se voit, et la proposition l'attend.
  // (T2b-4, 206 b 5) et la phrase de chaque signe de la carte, la première fois qu'il se montre
  const premieres = creerPremieres({ vus: enreg.signes() });
  const lieuJoue = LIEUX_CAMPAGNE[rangJ2], propositions = creerPropositions({ notions: rencontres ? notions : null, vues: rencontres ? enreg.propositions(lieuJoue) : 0 });
  const contexte = { etat: null, rencontre: false, carte: false, echelle: 0 };
  // (T3-3, décision 242 c) rien de neuf depuis deux pouls : le bouton du temps propose × 4 (calme.js) ; sa phrase, une fois dans la campagne, a sa place dans la mémoire des propositions, sous le nom « calme »
  const calme = rencontres ? creerCalme({ dite: enreg.propositions('calme') > 0 }) : null; let calmeNote = calme === null || calme.dite();
  // (T3-3, décision 250 d et e) au banc au rythme des tics, le temps de l'écran s'arrête déjà avec le jeu, et la vitesse y reste à 0 : la pause n'y retient rien de plus
  const EN_TICS = BANC && q.get('temps') === 'tics', auTemps = e => (EN_TICS && e.pause === true ? { ...e, pause: false } : e);
  const arrete = e => auTemps(e).pause === true || !!e.fantome || !!e.pioche;   // le jeu est arrêté : la ligne du carnet attend
  const contexteEcran = () => { contexte.etat = auTemps(controle.etat()); contexte.rencontre = rencontres !== null && rencontres.montree(); contexte.carte = finMontree; contexte.echelle = camera.echelle; return contexte; };
  const cede = b => b !== null && bulleQuiReste(carnet, b) === null;   // (215 d) la bulle cachée par la ligne d'une coupe annoncée ne vieillit pas
  let rencontresNotees = rencontres ? rencontres.vues() : 0, propositionsNotees = propositions.vues(), signesNotes = premieres.vus();
  function lireRencontres() {
    if (rencontres === null) return;
    rencontres.trame(vue, temps, controle.etat(), ressenti.modele.arrets);
    propositions.trame(vue, temps, contexteEcran());
    const v = rencontres.vues(), p = propositions.vues();
    if (v !== rencontresNotees) { rencontresNotees = v; enreg.noterRencontres(v); }
    if (p !== propositionsNotees) { propositionsNotees = p; enreg.noterPropositions(lieuJoue, p); }
    if (signesMontres) premieres.trame(vue.tic, temps, signes, carnet.ligne() === null);
    noterPremieres();
    controle.calme(calme.trame(vue, propositions.proposition() !== null || rencontres.montree() || premieres.bulle() !== null || carnet.ligne() !== null, occupe(contexte.etat), ressenti.modele.arrets.length));
  }
  function noterPremieres() { const s = premieres.vus(); if (s !== signesNotes) { signesNotes = s; enreg.noterSignes(s); } }
  let enJeu = BANC && !CARTES, finMontree = false;
  const hud = creerHud({
    document, racine, controle, toiles: [toile, toile2d],
    commencer: () => { hud.cacher(); commencer(); },
    continuer: async () => { hud.cacher(); const R = await reprise(); if (R) remplacer(R); commencer(); },
    rejouer: () => { try { sessionStorage.setItem('plasmode.v2.rejouer', '1'); } catch { /* rien */ } enreg.effacer(); location.reload(); },
    fermerBulle: () => { if (propositions.proposition() !== null) propositions.fermer(); else if (rencontres && rencontres.montree()) rencontres.fermer(); else if (calme !== null && calme.bulle() !== null) calme.fermer(); else { premieres.fermer(); noterPremieres(); } },
  });
  // (J2) window.__v2.fantome, pioche, campagne, observer (page.js)
  const crochets = J2 ? crochetsBanc({
    seance, vue: () => vue,
    ecran: () => { const e = controle.etat(); return { camera, feuille: e.feuille, question: e.question, loupe: e.loupe, pause: e.pause, lentille: e.lentille, vitesse: e.vitesse, vitesseEffective: null, ligne: null }; },
  }) : null;
  // (J2) l'écran du J2 : places neuves, cartes de la campagne ; ses actions passent par la séance
  const ecranJ2 = J2 ? creerEcranJ2({
    document, hud: hud.racine, controle,
    actions: {
      // (décision 159 a) une nouvelle version du site qui se charge est attendue avant de jouer (mise-a-jour.js)
      commencer: async () => { if (!(await maj.avantDeJouer())) return; ecranJ2.cacher(); seance.commencer(); commencer(); },
      // (rechargée par la nouvelle version, la page reprend aussi la partie : la session est lue à ce rechargement-là)
      reprendre: async () => { const joue = await maj.avantDeJouer(); try { sessionStorage.setItem(SESSION.reprendre, '1'); } catch { /* rien */ } if (joue) location.reload(); },
      continuer: () => { seance.continuer(); recharger('titre'); },
      rejouer: () => { const g = seance.graineSeule(); seance.rejouer(); recharger('jeu', g); },
      rejouerActe: () => { seance.rejouerActe(); enreg.effacer(); recharger('titre'); },
      // (décision 92 d) [Fantôme 10 pouls] met la carte au focus sans l'ouvrir en grand : sa barre et son résultat
      // s'écrivent sur la petite carte (page.js, essayé : décision 93 c du J2)
      fantomeCarte: fantomeCarteDe(controle, seance),
      annulerFantomeCarte: () => seance.annulerFantomeCarte(),
      progression: () => (vue && vue.pioche ? progressionVue() : 0),
      raccourcis: creerRaccourcis({ controle }),   // (S1-2c2, 164 h) les raccourcis d'une lettre, coupés ou non, à la page des gestes
    },
  }) : null;
  zoneNeutre(hud.racine);   // (260 e) au doigt, le vide d'une fiche n'appuie sur aucun bouton
  // (T2b-4, décision 206) les signes de la carte ; au banc, `&signes=0` rend les mots d'avant
  const signes = J2 ? creerSignes() : null, reperes = J2 ? creerReperes() : null;   // (230 e, lot T3-1) ton cœur et la sortie, par-dessus tout
  let signesMontres = signes !== null && !(BANC && q.get('signes') === '0');
  const progressionVue = () => { const H = crochets ? crochets.pioche() : null; return H ? H.progression : 0; };
  const lentilles = creerLentilles({ toile: toile2d }), survol = creerSurvol({ racine, sous: toile2d });   // (décision 211 a) l'aperçu du clic, à la souris, a ses toiles à lui
  const hauteurFeuille = GLISSE ? creerHauteurFeuille({ racine: hud.racine }) : null;
  let d = null, feuilleNeuve = false;
  function disposer() {
    const w = Math.max(1, racine.clientWidth || innerWidth), h = Math.max(1, racine.clientHeight || innerHeight);
    // (lot U1a, U1-2) la disposition u1 (panneaux Objectif et Menace en haut à gauche) à l'acte I ; l'acte II garde la sienne
    d = hud.disposer(w, h, { u1: U1, portraitU1: regles.portraitU1, barre, carnetPage: carnetMontre(rangJ2) });
    if (ecranJ2 && notions) d = ecranJ2.disposer(w, h, { u1: U1, portraitU1: regles.portraitU1, rang: rangJ2, barre });   // (J2) les places du J2 (la feuille du portrait sous les boutons)
    else if (ecranJ2) ecranJ2.placerRefus(d, w);   // (lot S1-1d) à l'Éveil, la réponse d'un geste raté a sa place aussi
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
  // (lot P1, décision 122 a) les murs intérieurs de la trame du tic 0, dessinés en rocher par la peau ; refaits à la reprise
  const masque = new Uint8Array(W * H);
  const M = creerMoteur({ canvas: toile, W, H, graine: FIL ? graine : P.graine, ech, boite, murs: masqueMurs(vue, masque) });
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
    j2: J2 && rangJ2 > 0,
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
  const automate = automateBanc;
  const politique = automate === 'eveil' ? { f: politiqueEveil, periode: 60, reste: 59 } : automate === 'minimal' ? { f: politiqueMinimale, periode: 10, reste: 9 } : null;
  // (J2) &automate=scripte : le Scripté du lieu joue par la séance ; &robot=1 : il conseille seulement (window.__v2.conseil)
  // (J2, § 3.9) &automate=expert|novice : l'expert du § 2.2 lit le monde et joue par la séance, au journal (page.js) ;
  // &automate=ecran : l'automate à l'écran (ecran.js) lit observer() et joue par gestes au contrôle de la page (la politique
  // du lieu : celle du Scripté réécrite sur observer() aux lieux 2 à 4, décision 90 d ; celle d'Éveil sinon)
  if (J2 && BANC && automate === 'joueur') (window.__errs || []).push("banc : l'automate « joueur » est celui du J1, sans lieu du J2");
  const automateMonde = J2 ? creerAutomateMonde(automate) : null;
  const automateEcran = J2 && automate === 'ecran' ? creerAutomateEcran({ controle, camera, graine: adresse.graine, notions, lieu: LIEUX_CAMPAGNE[rangJ2] }) : null;
  const conseil = J2 && (automate === 'scripte' || ROBOT) ? creerConseil(LIEUX_CAMPAGNE[rangJ2]) : null;
  let conseilVu = { tic: -1, commandes: [] };
  let distances = null;
  const sortie = [];
  let automateActif = true;   // (S1-1d) le banc des gestes coupe le Scripté pour jouer à la main (__v2.automate)
  function decider() {
    if (!automateActif) return;
    if (conseil !== null) {
      const dec = conseil.decider(vue, seance.pause() === 'pioche');
      if (dec === null) return;
      if (ROBOT) { if (dec.length) conseilVu = { tic: vue.tic, commandes: dec }; return; }
      for (const c of dec) seance.soumettre(c);
      return;
    }
    if (politique === null || vue.tic % politique.periode !== politique.reste) return;
    if (distances === null || distances.length < vue.N) distances = new Int32Array(vue.N);
    distancesCorps(vue, distances);
    const n = politique.f(vue, distances, sortie);
    for (let a = 0; a < n; a++) soumettreJoueur(P, sortie[a]);
  }
  // (lot I5-carmin-b, D1 d'I5-carmin, décision 145 h) le Scripté décide sur la trame du tic 0, prise au chargement, comme
  // l'arène : ses commandes passent au tic 1 (decideAuChargement de page.js) ; une partie reprise plus tard, non
  if (decideAuChargement(conseil, vue)) decider();
  // (J2) la trame republiée pendant une pause (fantôme, pioche) : le contrôle, le carnet et l'écran la lisent
  function lirePause() {
    if (!prendre()) return false;
    // (lot P1, décision 122 c) le Scripté choisit sa carte (la trame se republie, partie.js choisirCarte) : la trame est
    // relue avant que le contrôle la lise ; sinon, la carte de fin montrée dans la même image, il gardait la pioche
    if (conseil !== null && seance.pause() === 'pioche') { decider(); prendre(); }
    controle.trame(vue); controleAJour = true; lireCarnet(); emergences.trame(vue, temps); lireRencontres();
    return true;
  }

  // les mesures (§ 3.9, J1-22, J1-24) et les empreintes du banc
  const S = { tic: creerSerie(), pilote: creerSerie(), image: creerSerie(), surcouche: creerSerie(), ticPilote: creerSerie(), ticsImage: creerSerie() };
  const secondes = [];   // par seconde réelle : { images, ticPiloteMoyParImage, ticsMax, pire image }
  let seconde = { t0: 0, images: 0, tp: 0, ticsMax: 0, imagePire: 0 };
  const empreintes = [];
  const affiche = creerTempsAffiche(EN_TICS);   // (corrections de S1-1f, m6) au banc, en tics
  let temps = 0;   // secondes d'affichage depuis le départ

  const soumettreAutomatePage = c => seance.soumettre(c);
  // un tic de partie et ce qui le suit (trame, lecteur, automate, écran, adaptateur, pilote, sauvegarde)
  function jouerTic() {
    const t0 = maintenant();
    if (automateMonde !== null) automateMonde.jouer(P, soumettreAutomatePage);
    if (avancerPartie(P, 1, { auDela }) === 0) return -1;
    const t1 = maintenant();
    if (!prendre()) return -1;
    decider();
    temps = affiche.tic(vue.tic);
    controle.trame(vue); controleAJour = true; lireCarnet(); emergences.trame(vue, temps); lireRencontres();
    if (automateEcran !== null) automateEcran.trame(vue);
    const t2 = maintenant();
    peau.tic(adaptateur.remplir(vue), net); net = false;
    const t3 = maintenant();
    if (sauverLieu) enreg.apresTic(P);
    // la copie de la sauvegarde (copierEtat, tous les 100 tics) tourne sur le fil : elle compte dans le coût du tic où
    // elle tombe, donc dans l'image et dans le coût passé à l'horloge (§ 3.8, J1-24)
    const t4 = maintenant();
    S.tic.noter(t1 - t0); S.pilote.noter(t3 - t2); S.ticPilote.noter(t1 - t0 + t3 - t2 + t4 - t3);
    if (BANC && vue.tic % 10 === 9) empreintes.push({ tic: vue.tic, empreinte: empreintePartie(P) });
    return t1 - t0 + t3 - t2 + t4 - t3;
  }
  // (J3, lot C4) en mode fil : ce qui suit chaque trame reçue du Worker (la politique a déjà décidé dans le pilote) ; le
  // coût passé à l'horloge est celui du fil principal (écran, adaptateur, pilote de la peau), le tic tourne dans le Worker
  let coutFil = 0;
  function traiterTrameFil() {
    const t2 = maintenant();
    temps = affiche.tic(vue.tic);
    controle.trame(vue); controleAJour = true; lireCarnet(); emergences.trame(vue, temps); lireRencontres();
    peau.tic(adaptateur.remplir(vue), net); net = false;
    const t3 = maintenant();
    S.pilote.noter(t3 - t2); coutFil += t3 - t2;
  }
  // une demande de n tics au Worker ; le temps de chaque tic est celui que le Worker mesure (avancerPartie)
  async function avancerFil(n) {
    coutFil = 0;
    const r = await pilote.avancer(n);
    for (let i = 0; i < r.joues; i++) S.tic.noter(r.duree / r.joues);
    if (r.joues) S.ticPilote.noter(r.duree / r.joues + coutFil / r.joues);
    fin();
    return r;
  }
  function remplacer(R) {
    if (prise !== null) { rendreTrame(P, prise.buffer); prise = null; }
    P = R; net = true; controleAJour = false;
    avancerPartie(P, 0);
    if (!prendre()) { avancerPartie(P, 1, { auDela }); prendre(); }
    M.sim.setMurs(masqueMurs(vue, masque));   // (lot P1, décision 122 a) les murs de la partie reprise
    peau.tic(adaptateur.remplir(vue), true); net = false;
  }
  function commencer() {
    enJeu = true;
    // (S1-1d, § 3.2) la trame du tic 0 au contrôle : le premier geste agit sans attendre le premier tic
    if (!controleAJour) { controle.trame(vue); controleAJour = true; }
    ressenti.trame(vue);   // (lot S1-1d) les traits de service et les sites dès la trame du tic 0
    carnet.commencer(temps);
    lireRencontres();   // (U1-9) la trame du tic 0 : la bulle de l'objectif dès l'entrée
    // (décision 94 f du J3, lot I2b) les événements du portail (filIndisponible), publiés avant la partie : au carnet du J1
    if (typeof carnet.evenement === 'function') for (const e of evenementsFil) carnet.evenement(e, temps);
    regler(horloge, BANC ? vitesseBanc() : 1);
    // (J2) la sauvegarde à l'entrée du lieu (§ 4.6)
    if (J2 && sauverLieu) enreg.sauver(P).catch(() => {});
  }
  function vitesseBanc() { const v = num('vitesse', 1); return [0, 1, 2, 4].includes(v) ? v : 1; }

  // la carte de fin (hors banc)
  function fin() {
    if (J2) return finJ2();
    if (BANC || finMontree) return;
    const e = FIL ? pilote.etat() : etatPartie(P);
    if (e.etat === 'enCours') return;
    finMontree = true;
    // les flocons de l'objectif (F0 exclu), pas tous les gisements tenus
    const { tenus, cible } = floconsFin(vue);
    hud.fin({ cause: e.cause, tics: e.tic + 1, pic: e.pic, tenus, cible }, emergences.planche());
    enreg.effacer();
  }

  // (J2) la carte de fin du lieu ou de l'acte, dès que la séance la rend (hors pause de pioche)
  function finJ2() {
    if (finMontree) return;
    const carte = seance.issue();
    if (carte === null) return;
    finMontree = true;
    if (!CARTES) return;
    enJeu = false;
    // (lot U1e, décision 138 c) la carte de fin de Premier contact dit le choix fait sur Azur, suivi de trame en trame
    // (la dernière trame seule ne le dit plus après Dévorer : la ligne d'Azur au champ 23 est vide)
    if (compteDedale !== null) compteDedale.trame(vue, sortieDuLieu.lire(vue), gardeForte(vue));   // (T3-3) la dernière trame, que l'écran n'a pas encore montrée
    if (carte.genre === 'acte') { ecranJ2.finActe(carte); enreg.effacer(); } else ecranJ2.fin({ ...carte, choix: suiviAzur.choix, azur: suiviAzur, marques: ressenti.modele.marques, detour: ressenti.modele.detour, dedale: compteDedale, profil: marquesDe(vue).profil, coeurs: coeursVivants(vue), stockP: lieuEcran !== null && lieuEcran.objectif && vue.budget ? vue.budget[BP_STOCK_P] : undefined });
  }

  // La surcouche (lentilles.js) et le HUD : ils ne se refont que si ce qu'ils montrent a pu changer depuis la dernière
  // fois — une trame lue, un geste ou un bouton (controle.version), la caméra, le temps affiché (au quart de seconde : les
  // décomptes et la durée des puces), la ligne du carnet, la vitesse — ou si une loupe grossit la peau vivante. Sinon
  // l'image garde la surcouche déjà dessinée et le HUD déjà posé : aucune allocation, aucun travail. `forcer` les refait.
  // Rend l'instant où la surcouche est finie (le HUD suit).
  const cle = new Float64Array(13), cleNeuve = new Float64Array(13);
  let ligneVue = null;
  function ecran(forcer, ts) {
    // (S1-2c1, 161 i) un ordre armé fait taire la ligne du carnet, dont l'aide prend la place, et la bulle de première rencontre
    // (206 d, 208 b 4) sinon la bulle passe devant la ligne, qui attend ; (215 d) pas devant celle d'une coupe annoncée. Forme d'avant : la ligne ne se taisait que sous une proposition, ou si la bulle la disait déjà
    const etat = controle.etat(), vise = ordreEnCours(etat), bulleVue = rencontres && !vise ? propositions.proposition() ?? bulleQuiReste(carnet, rencontres.bulle() ?? premieres.bulle()) ?? calme.bulle() : null;
    const dite = ligneDuBas(carnet, bulleVue, temps, acteII && ((!!etat.feuille && !(etat.feuille.genre === 'bilan' && revenuMonte(d))) || !!etat.question), arrete(etat)), ligne = vise ? null : dite;   // (230 h) à l'acte II, elle ne monte plus sur la carte au-dessus d'une feuille : elle attend
    const choisie = vitesseChoisie(horloge), effective = vitesseEffective(horloge);
    cleNeuve[0] = trames; cleNeuve[1] = controle.version(); cleNeuve[2] = camera.cx; cleNeuve[3] = camera.cy; cleNeuve[4] = camera.echelle;
    cleNeuve[5] = camera.largeurEcran; cleNeuve[6] = camera.hauteurEcran; cleNeuve[7] = Math.floor(temps * 4);
    cleNeuve[8] = choisie; cleNeuve[9] = ecartAffiche(choisie, effective) ? Math.round(effective * 10) : -1; cleNeuve[10] = enJeu ? 1 : 0; cleNeuve[11] = ligne ? ligne.fin : -1;
    cleNeuve[12] = rencontres ? rencontres.version() + 65536 * (propositions.version() + 65536 * (premieres.version() + calme.version())) : 0;   // (U1-9) une bulle qui vient ou s'en va, (161 h) une proposition, (206 b 5) la phrase d'un signe
    // (corrections de S1-1f, m6) et un panneau dont la taille mesurée change sous une bulle (ecran-j2.js) : la bulle le quitte
    let pareil = !forcer && !feuilleNeuve && ligne === ligneVue && !controle.loupeOuverte() && d.vraies?.change !== true;
    for (let k = 0; pareil && k < 13; k++) pareil = cle[k] === cleNeuve[k];
    if (pareil) { survol.image(etat, camera, d.e, entreeLentilles.eviterRessenti, sceneVue); return ts; }
    cle.set(cleNeuve); ligneVue = ligne;
    if (hauteurFeuille !== null) hauteurFeuille.avant(d, etat);   // (226 b)
    // (les entrées de la surcouche et du HUD sont reprises d'un redessin à l'autre, comme le modèle : un redessin n'alloue
    // rien, arbitrage du 08/12, J1-21)
    const actives = emergences.actives(vue, temps, ligne, etat.pause);
    vitesseEcran.choisie = choisie; vitesseEcran.effective = ecartAffiche(choisie, effective) ? effective : null;
    entreeLentilles.largeur = camera.largeurEcran; entreeLentilles.hauteur = camera.hauteurEcran; entreeLentilles.emergences = actives;
    entreeLentilles.echelle = d.e;   // (lot U1a, U1-1) les étiquettes de la toile à l'échelle de l'écran
    entreeLentilles.sansTombe = solidite === 2 && etat.lentille === 2;   // (S1-1d) la Solidité complète écrit déjà « tombe dans N »
    entreeLentilles.u1 = d.u1 === true;   // (lot U1c, U1-10) Azur nommée sur la toile, à l'acte I
    // (lot U1e, 138 b) son repère avant qu'elle soit révélée ; (corrections d'U1e, m1 de contre-u1e) plus après Dévorer ou
    // sa mort, que le suivi d'Azur sait (sa ligne du champ 23 est alors vide)
    entreeLentilles.azur = lieuEcran !== null ? repereAzur(vue, suiviAzur, lieuEcran.azur) : null; entreeLentilles.coeurPerdu = suiviAzur.perdu.ou;
    // (décision 91 a, c2-8) l'étiquette du cœur affamé évite le bandeau : ses places, reprises à chaque disposition
    if (dEvitee !== d) {
      dEvitee = d; entreeLentilles.eviter = [];
      for (const k of BANDEAU) if (d.places[k]) entreeLentilles.eviter.push(d.places[k]);
    }
    // (260 a, 4) avant tout ce qui se pose à cette image : les gouttes que le losange de son cœur écarte, et sa place, qu'aucun mot de la carte ne prend
    const coeurLa = signesMontres && ecarterDuCoeur(camera, vue, etat, ressenti.modele, suiviAzur.perdu.ou, d.e, placeCoeurAzur); if (!signesMontres) camera.ecarts = null;   // au banc, sans les signes : rien à écarter
    // (lot S1-1d) les étiquettes du ressenti évitent aussi les boutons de coin et la ligne du carnet montrée
    entreeLentilles.eviterRessenti.length = 0; if (coeurLa) entreeLentilles.eviterRessenti.push(placeCoeurAzur);
    placesBandeau(entreeLentilles.eviter, d, mImage?.objectifPlie, entreeLentilles.eviterRessenti);
    for (const k of COINS) if (d.places[k]) entreeLentilles.eviterRessenti.push(d.places[k]);
    // (230 e) les repères prennent leur place les premiers, hors de tout panneau. (Tâche T2b-20, 254 b 6) Seul ce qui ne s'en va pas de l'écran déplace la flèche de la sortie : le bandeau, les boutons, les panneaux
    // mesurés, l'acte II ; forme d'avant : une bulle, une ligne, un refus ou une feuille la chassaient aussi, au milieu du dédale. La bulle et la ligne laissent voir l'ouverture (gardeSortie)
    entreeHud.versSortie = sortieDuLieu !== null ? sortieDuLieu.lire(vue) : null; if (compteDedale !== null) compteDedale.trame(vue, entreeHud.versSortie, gardeForte(vue));
    if (signesMontres) {
      entreeReperes.durs.length = 0; for (const r of entreeLentilles.eviterRessenti) entreeReperes.durs.push(r); placesOuvertes(d, RIEN_OUVERT, entreeReperes.durs); if (mImage !== null) placesActe2(mImage.bandeau, entreeReperes.durs);
      entreeReperes.vue = vue; entreeReperes.sortie = entreeHud.versSortie !== null && entreeHud.versSortie.pas > 0 ? entreeHud.versSortie : null; entreeReperes.e = d.e; entreeReperes.largeur = camera.largeurEcran; entreeReperes.hauteur = camera.hauteurEcran; entreeReperes.jalons = etat.jalons ?? null; entreeReperes.bande = etat.fantome ? d.bande : null;
      reperes.poser(entreeReperes);
    }
    gardeSortie = signesMontres ? reperes.garde : null;
    // (lot S1-1d, § 3.5) la ligne du carnet hors des épingles et des croix ; sous une feuille ou une question, sa place
    entreeHud.placeLigne = ligne && d.places.carnet && !etat.feuille && !etat.question ? placeLigneLibre(d, vue, camera, ressenti.modele.ruptures, gardeSortie, ligne, placeLigneVue) : null;
    entreeLentilles.carnet = entreeHud.placeLigne ?? (ligne && d.places.carnet ? placeCarnet(d, etat, placeLigneMontee) : null);   // l'étiquette de l'objectif la cède aussi ; montée au-dessus d'une fiche (réunion de T2a)
    if (mImage !== null && entreeLentilles.carnet !== null) laisserHater(d, mImage, entreeLentilles.carnet);   // (270 d) là où [Hâter] la fait monter, les étiquettes la lui cèdent aussi
    if (vise && d.places.aide) entreeLentilles.carnet = d.places.aide;
    if (bulleVue !== null) entreeLentilles.carnet = (mImage !== null ? mImage.bulle : null) ?? d.places.carnet ?? null;   // (208 b 4) la bulle, là où elle était à l'image d'avant : les étiquettes la lui cèdent
    if (entreeLentilles.carnet !== null) entreeLentilles.eviterRessenti.push(entreeLentilles.carnet);
    if (d.ligneDite) entreeLentilles.eviterRessenti.push(d.ligneDite);   // (211) ce que dit l'écran, écrit sur la table : un refus, ou « Aucun Appel : … » au portrait (ecran-j2.js)
    placesOuvertes(d, etat, entreeLentilles.eviterRessenti); if (mImage !== null) placesActe2(mImage.bandeau, entreeLentilles.eviterRessenti);   // (S1-2c2) la bande de l'aperçu, la feuille, la question ; (T2b-17) les puces et le stock de l'acte II
    // (230 e) les mots de la carte leur laissent leur place
    entreeLentilles.organe = (ligne !== null && ORGANE_CONSEILLE.has(ligne.id)) || (bulleVue !== null && bulleVue.id === 'citerne');
    if (signesMontres) { for (let k = 0; k < reperes.coeurs.length; k++) entreeLentilles.eviterRessenti.push(reperes.coeurs[k]); if (reperes.sortie.vue) entreeLentilles.eviterRessenti.push(reperes.sortie.boite); }
    // (décision 244) le point de chaque flocon qui nourrit son cœur, au bout du filet, quand il se montre : une place gardée, pour les mots des trois toiles et la carte de lecture
    const montreFilet = filetUtile(vue, etat, filetAvecBulle(bulleVue)); entreeSignes.bouts.length = 0; if (montreFilet) { boutsDuFilet(entreeSignes.bouts, vue, camera, d.e); for (const p of entreeSignes.bouts) entreeLentilles.eviterRessenti.push(p); }
    // (décision 227) le mot sous le doigt évite aussi les signes de l'image d'avant et leurs tiges, tracés par-dessus
    // (décision 236 c) et « Coupe ici », contre le trait que l'écran propose
    entreeLentilles.trait = rencontres ? propositions.trait(vue, etat, camera.echelle) : null; const ecrit = etat.ruban || entreeLentilles.trait !== null;   // (221 b)
    entreeLentilles.eviterRuban.length = 0; if (ecrit) { for (const p of entreeLentilles.eviterRessenti) entreeLentilles.eviterRuban.push(p); if (signesMontres) signes.prises(entreeLentilles.eviterRuban); }
    // et, s'il reste une place, le filet de ce qui nourrit son cœur, tracé par-dessus aussi
    entreeLentilles.eviterFilet.length = 0; if (ecrit && montreFilet) { for (const p of entreeLentilles.eviterRuban) entreeLentilles.eviterFilet.push(p); prisesDuFilet(entreeLentilles.eviterFilet, d.e); }
    entreeHud.vue = vue; entreeHud.etat = etat; entreeHud.ligne = ligne; entreeHud.temps = temps; entreeHud.disposition = d; entreeHud.emergences = actives;
    entreeHud.bulle = bulleVue; entreeHud.signes = signesMontres ? signes : null; entreeLentilles.muets = signesMontres ? signes.muets : null;
    // (lot U1d, U1-12) le modèle du HUD est fait entre la scène et son tracé (avantTrace) : les puces évitent les étiquettes
    // fortes de la toile, et les chiffres de la lentille cèdent aux puces avant d'être tracés
    sceneVue = lentilles.dessiner(vue, etat, camera, entreeLentilles);
    survol.image(etat, camera, d.e, entreeLentilles.eviterRessenti, sceneVue, true);
    const tl = maintenant();
    const m = mImage;
    hud.image(m);
    if (ecranJ2) {
      optionsEcranJ2.solidite = solidite; optionsEcranJ2.besoins = besoins; optionsEcranJ2.traces = traces; optionsEcranJ2.muets = entreeLentilles.muets; optionsEcranJ2.premiere = filetAvecBulle(bulleVue);   // (218 b, 221 b) le filet se montre avec sa ligne
      optionsEcranJ2.trait = entreeLentilles.trait;   // (221 b) la coupe que l'écran propose, dessinée
      controle.proposer(optionsEcranJ2.trait);   // (236 d) et que le tracé du doigt suit
      optionsEcranJ2.mot = sceneVue.motRuban;   // (227) le mot sous le doigt, que cette toile couvrirait
      optionsEcranJ2.carteResultat = J2 ? seance.texteResultatCarte() : null;
      ecranJ2.image(m, vue, camera, etat, optionsEcranJ2);
      if (signesMontres) { entreeSignes.vue = vue; entreeSignes.d = d; entreeSignes.m = m; entreeSignes.s = sceneVue; entreeSignes.temps = temps; entreeSignes.feuille = etat.feuille; entreeSignes.vuAu = suiviAzur.perdu.au; if (signes.image(ecranJ2.contexte(), entreeSignes) > 0) hud.image(m); reperes.tracer(ecranJ2.contexte()); }   // (228 c) un signe neuf a ôté le nom d'une structure ; (230 e) les repères par-dessus
      // (lot L2-5, 119 c) le bouton du carnet de l'acte II et sa marque « page neuve » ; (m3 de contre-l2-5.md) sans
      // allocation : l'entrée est reprise d'une image à l'autre, et pageVue() rend la page sans copie
      entreeCarnet.rang = rangJ2; entreeCarnet.page = carnet.pageVue();
      ecranJ2.carnet(entreeCarnet);
    }
    // (226 b) la feuille écrite prend sa hauteur ; ce que l'écran annonce, à la vue de cette image
    if (GLISSE) { feuilleNeuve = hauteurFeuille.image(d, m, etat, instantImage); vueFeuille.voir(annonce({ etat, vue, scene: sceneVue, services: ressenti.modele.services, camera, d, m }), coeurCouvert(d, vue, camera, etat)); }
    return tl;
  }
  // (lot U1d, U1-12) entre la scène et son tracé : les étiquettes de la toile que les puces évitent (les fortes en tête :
  // menace, objectif, cœur, Azur), les zones des menaces que la carte de lecture et le panneau Pouls évitent, puis le
  // modèle du HUD ; rend les puces, auxquelles les chiffres de la lentille cèdent (une fonction et des listes reprises)
  const datees = [], AUCUNE_DATEE = Object.freeze([]), bulleCede = creerBulleCede();
  let mImage = null, sceneVue = null;   // sceneVue : la scène du dernier tracé, lue par le banc (__v2.dessins)
  function avantTrace(s) {
    entreeHud.etiquettes = etiquettesScene(s, entreeHud.etiquettes, true);
    entreeHud.menaces = zonesMenace(s, entreeHud.menaces);
    // (décision 190 c) là où l'autre toile écrit le temps d'un geste d'Azur ou d'un scalpel : la bulle n'y va pas ; (260 a, 2) un refus non plus
    entreeHud.datees = entreeHud.bulle === null && entreeHud.etat.refus === null && entreeHud.etat.message === null ? AUCUNE_DATEE : placesDatees(vue, camera, d.e, datees);
    // (226 b) ni le trait qu'une feuille ouverte annonce ; faute de place, elle attend que la feuille se ferme
    const A = GLISSE && entreeHud.bulle !== null ? traitAnnonce({ etat: entreeHud.etat, vue, scene: s, services: ressenti.modele.services, camera }) : null;
    entreeHud.bulle = bulleCede.avant(A, entreeHud.bulle, datees, gardeSortie);
    // (corrections d'U1e, M1 de contre-u1e) les flocons de la scène, que la carte de lecture et sa loupe évitent (la liste
    // de la scène, reprise d'une image à l'autre)
    entreeHud.flocons = s.flocons ?? entreeHud.flocons;
    controle.etiquettes(s.azur ?? null, s, ecranJ2 ? ecranJ2.mots() : null);   // (S1-1d, 153 e) le mot « Azur » et son anneau : une cible du toucher ; (163 c) les autres mots aussi
    mImage = modeleHud(entreeHud, sortieHud); bulleCede.apres(A, mImage, d === null ? null : d.places.feuille, gardeSortie);
    return mImage.emergences;
  }
  const placeCoeurAzur = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }, vitesseEcran = { choisie: 1, effective: null }, entreeLentilles = { largeur: 0, hauteur: 0, emergences: null, eviter: [], echelle: 1, u1: false, azur: null, coeurPerdu: -1, avantTrace, ressenti: ressenti.modele, eviterRessenti: [], eviterRuban: [], eviterFilet: [], trait: null, carnet: null, sansTombe: false, muets: null, organe: false }, sortieHud = {};
  const entreeSignes = { vue: null, camera, d: null, m: null, s: null, temps: 0, feuille: null, modele: ressenti.modele, mots: ecranJ2 ? ecranJ2.mots() : null, noter: ecranJ2 ? ecranJ2.noter : null, bouts: [] };   // reprise d'une image à l'autre
  let gardeSortie = null; const RIEN_OUVERT = Object.freeze({});   // (254 b 6) l'ouverture du dédale et sa flèche, à laisser voir
  const COINS = ['lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'barre', 'carnetPage'];
  // (lot U1d, U1-12) l'Économie de la disposition u1 aussi
  const BANDEAU = ['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie'];   // les places du bandeau, que la toile évite
  let dEvitee = null, instantImage = 0;
  const optionsEcranJ2 = { solidite: 0, besoins: false, traces: false, carteResultat: null, muets: null, premiere: false, trait: null, mot: null };   // repris d'un redessin à l'autre (contre-épreuve du lot C2)
  const entreeCarnet = { rang: -1, page: null };   // reprise d'une image à l'autre (m3 de contre-l2-5.md)
  const entreeHud = { vue: null, etat: null, ligne: null, temps: 0, vitesse: vitesseEcran, camera, disposition: null, emergences: null, etiquettes: [], menaces: [], datees: [], flocons: [], notions, actes: notions ? actes : undefined, chiffresPioche, lieuEcran, seuilPoussee: seuilPoussee(lieu), sorts: ressenti.modele.sorts, gain: ressenti.modele.gain, arrets: ressenti.modele.arrets, causes: ressenti.modele.causes, pression: ressenti.modele.pression, placeLigne: null, suiviAzur, signes: null, versSortie: null };
  const sortieDuLieu = lieuEcran !== null && lieuEcran.sortie ? creerSortie(lieuEcran.sortie) : null, entreeReperes = { vue: null, camera, sortie: null, e: 1, largeur: 0, hauteur: 0, durs: [], jalons: null, bande: null };   // (230 e)
  const compteDedale = sortieDuLieu !== null ? creerCompteDedale() : null;   // (T3-3) ce que la carte de fin du Dédale dira
  const ORGANE_CONSEILLE = new Set(['dedale.siteMur', 'carmin.siteMur']);   // les lignes du carnet qui conseillent un organe : « mûr » s'écrit alors sur la carte
  const placeLigneVue = { x: 0, y: 0, l: 0, h: 0, ligne: null, d: null }, placeLigneMontee = { x: 0, y: 0, l: 0, h: 0 };

  // la boucle
  peau.tic(adaptateur.remplir(vue), true); net = false;
  let dernier = 0, coutTic = 0, acc = 0, rendu = 0;
  const imagePause = { intervalle: 0, rendu: 0 };   // (J2) l'image passée à la séance pendant une pause (reprise)
  // (J3, lot C4) en mode fil : le temps d'image s'accumule pendant qu'une demande est au Worker (au plus 0,25 s)
  let rdtFil = 0;
  if (FIL) apresTrameFil = traiterTrameFil;
  function image(now) {
    requestAnimationFrame(image);
    const ti = maintenant();
    const rdt = dernier ? Math.min(0.25, (now - dernier) / 1000) : 0; dernier = now;
    temps = affiche.image(rdt);
    if (regulateur && enJeu) gov.sample(rdt);
    // les tics dus
    let tp = 0, joues = 0;
    // (J2) la pause du fantôme ou de la pioche : aucun tic ; le fantôme reçoit le temps de l'image moins le rendu (au
    // moins 8 ms, § 6.3), la trame republiée est lue ; la sauvegarde attend la fin de la pause (enregistrement.js)
    const pause = J2 && enJeu ? seance.pause() : null;
    if (J2) enreg.suspendre(pause !== null);
    if (pause !== null) {
      imagePause.intervalle = rdt * 1000; imagePause.rendu = rendu;
      const t0 = maintenant();
      seance.image(imagePause);
      tp = maintenant() - t0;
      lirePause();
      fin();
    } else if (enJeu && FIL) {
      rdtFil = Math.min(0.25, rdtFil + rdt);
      if (!pilote.occupe()) {
        const n = avancerHorloge(horloge, rdtFil, coutTic); rdtFil = 0;
        if (n > 0) avancerFil(n).then(r => { if (r.joues) coutTic = coutTic ? 0.8 * coutTic + 0.2 * coutFil / r.joues : coutFil / r.joues; }, signalerFil);
      }
    } else if (enJeu) {
      const n = J2 ? seance.ticsPermis(avancerHorloge(horloge, rdt, coutTic)) : avancerHorloge(horloge, rdt, coutTic);
      for (let i = 0; i < n; i++) { const c = jouerTic(); if (c < 0) break; tp += c; joues++; }
      if (joues) coutTic = coutTic ? 0.8 * coutTic + 0.2 * tp / joues : tp / joues;
      // fin de partie : les événements restants arrivent dans des trames du même état
      if (!joues && prendre()) { controle.trame(vue); controleAJour = true; lireCarnet(); emergences.trame(vue, temps); lireRencontres(); }
      fin();
    }
    S.ticsImage.noter(joues);
    // l'écran
    controle.image(now, rdt); instantImage = now; if (GLISSE) vueFeuille.image(now);
    carnet.avancer(temps);
    // (S1-2c1, 161 i) son temps attend la fin de l'ordre, (S1-2c3, 161 h) celle d'une proposition, et (226 b) la fermeture d'une feuille dont elle couvrirait le trait
    if (rencontres) { const e = auTemps(controle.etat()); propositions.avancer(temps, contexteEcran()); rencontres.avancer(temps, e.pause || ordreEnCours(e) || propositions.proposition() !== null || cede(rencontres.bulle()) || bulleCede.cede()); premieres.avancer(temps, e.pause || ordreEnCours(e) || rencontres.montree() || propositions.proposition() !== null || cede(premieres.bulle()) || bulleCede.cede(), signesMontres ? signes : null); calme.avancer(temps, e.passer, e.passe, ordreEnCours(e)); if (!calmeNote && calme.dite()) { calmeNote = true; enreg.noterPropositions('calme', 1); } }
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
    rendu = tf - ti - tp;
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
  const cacher = () => { if (FIL || !sauveLieu) return; try { enreg.cacher(P); } catch { /* gardé */ } };
  addEventListener('pagehide', cacher);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cacher(); });
  if (ENTREES) ecouter(toile, controle.gestes, { fenetre: window });

  // (décision 159 a) la nouvelle version du site : sur la carte de titre, la page se recharge dessus ; le bloc de la campagne
  // (un lieu suivant, pas encore commencé) passe par la session, comme au changement de lieu ; sans lui, la carte de titre
  // retrouve la sauvegarde
  const maj = suivreMiseAJour(BANC || !J2 ? undefined : window.__maj, {
    titre: () => seance.etat() === 'titre' && !enJeu,
    recharger: () => { if (blocSession) recharger('titre'); else location.reload(); },
    montrer: () => ecranJ2.miseAJour(),
  });

  // le départ : la carte de titre, ou la partie (banc, ou [Rejouer])
  let rejouer = false; try { rejouer = sessionStorage.getItem('plasmode.v2.rejouer') === '1'; sessionStorage.removeItem('plasmode.v2.rejouer'); } catch { /* rien */ }
  if (J2) {
    // (J2) la carte de titre du lieu ([Continuer] : la sauvegarde de la campagne), ou le lieu tout de suite (rechargement
    // de [Rejouer], reprise, banc sans carte)
    hud.cacher();
    if (BANC) { const v = num('vitesse', 1); if (v === 0.5) { regler(horloge, 1); ralentir(horloge, true); } else regler(horloge, vitesseBanc()); }
    if (seance.etat() === 'titre') ecranJ2.titre(seance.carteTitre(), { sauvegarde: !blocSession && !BANC && enreg.aSauvegarde() });
    else if (CARTES) { ecranJ2.pageDonnee(rangJ2); commencer(); }
  } else if (BANC) {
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
      // (J3, lot C4) en mode fil : une promesse du tic, après la demande en cours s'il y en a une
      if (FIL) {
        return (async () => {
          while (pilote.occupe()) await new Promise(r => setTimeout(r, 1));
          if (n > 0) await avancerFil(n);
          fin();
          peau.tic(adaptateur.remplir(vue), true);
          return vue.tic;
        })();
      }
      // (J2) ni pendant une pause, ni hors du jeu (carte de titre ou de fin) ; (lot V1, joueur neuf, m4) ni au-delà du tic où
      // le contrôle met le jeu en pause (la merci : temps arrêté, feuille Dévorer / Épargner) — au banc (vitesse 0), la pause
      // du contrôle n'arrêtait pas les tics demandés, et 18 s de merci passaient sans choix ; controle.etat().pause le dit
      const pauseAvant = controle.etat().pause;
      for (let i = 0; i < n; i++) {
        if (J2 && (!enJeu || seance.ticsPermis(1) === 0)) break;
        if (jouerTic() < 0) break;
        fin();
        if (!pauseAvant && controle.etat().pause) break;
      }
      if (J2) fin();
      peau.tic(adaptateur.remplir(vue), true);
      return vue.tic;
    },
    /** (J2) Le fantôme : `{ statut, mode, duree, images, budget, budgetMoyen }` (page.js). */
    fantome: () => (crochets ? crochets.fantome() : null),
    /** (J2) La pioche : `{ ouverte, cartes, focus, progression, budget, budgetMoyen, duree, fantome }`. */
    pioche: () => (crochets ? crochets.pioche() : null),
    /** (J2) La campagne : `{ rang, lieu, graine, essais, porte, etat }`, et la carte montrée. */
    campagne: () => (crochets ? { ...crochets.campagne(), carte: ecranJ2.carteMontree(), enJeu } : null),
    /** (J2) observer(vue, écran) : ce que l'écran montre. */
    observer: () => (crochets ? crochets.observer() : null),
    /** (J2, &robot=1) Les commandes que le Scripté a décidées à sa dernière décision, `{ tic, commandes }`, sans les jouer. */
    /** (S1-1d) Coupe (faux) ou rend (vrai) le Scripté de &automate=scripte : le banc des gestes mène la partie, puis joue à la main. */
    automate(actif) { automateActif = actif === true; return automateActif; },
    /** (S1-1d) La vue de la trame présente, en lecture, pour les sondes qui tournent dans la page. */
    vue: () => vue,
    conseil: () => ({ tic: conseilVu.tic, commandes: conseilVu.commandes.map(c => ({ ...c })) }),
    /**
     * (J2, &robot=1) Joue les tics jusqu'à une décision neuve du Scripté (au plus `borne` tics), une pause ou la fin :
     * `{ tic, conseil, pause, etat }`. Le robot joue ensuite le conseil en gestes.
     */
    jusquaConseil(borne = 600) {
      const t0 = conseilVu.tic;
      for (let i = 0; i < borne; i++) {
        if (!enJeu || seance.ticsPermis(1) === 0 || conseilVu.tic !== t0) break;
        if (jouerTic() < 0) break;
        fin();
      }
      fin();
      peau.tic(adaptateur.remplir(vue), true);
      return { tic: vue.tic, conseil: conseilVu.tic !== t0 ? conseilVu : null, pause: seance.pause(), etat: seance.etat() };
    },
    /**
     * (J2, I7, décision 90 c) Joue les tics jusqu'au prochain instant de décision de l'automate à l'écran (le tic 0, une fin
     * de pouls : decide de scripte.js ; au plus `borne` tics), une pause ou la fin : `{ tic, decision, pause, etat }`. Le
     * robot lit alors observer() et joue sa décision en gestes. La trame présente passe d'abord au contrôle s'il ne l'a pas
     * lue (celle du tic 0, prise au démarrage d'un lieu ou par remplacer()).
     */
    jusquaDecision(borne = 600) {
      if (!controleAJour) { controle.trame(vue); controleAJour = true; }
      for (let i = 0; i < borne; i++) {
        if (!enJeu || seance.ticsPermis(1) === 0) break;
        if (jouerTic() < 0) break;
        fin();
        if (decide(vue.tic)) break;
      }
      fin();
      peau.tic(adaptateur.remplir(vue), true);
      return { tic: vue.tic, decision: decide(vue.tic), pause: seance.pause(), etat: seance.etat() };
    },
    info() {
      const e = FIL ? pilote.etat() : etatPartie(P), t = S.tic.resume(), ti = S.ticsImage.resume();
      let cellules = 0; for (let i = 0; i < vue.N; i++) cellules += vue.proprio[i] === 1 ? 1 : 0;
      return {
        tic: vue.tic, cellules, objectif: { id: vue.objectif[0], progres: vue.objectif[1], cible: vue.objectif[2], finTics: vue.objectif[3] },
        issue: e, enJeu, fin: finMontree,
        mesures: {
          tic: { moy: t.moy, p99: t.p99, pire: t.pire, n: t.n }, pilote: S.pilote.resume().moy, pilotePire: S.pilote.resume().pire,
          ticPilote: S.ticPilote.resume(), image: S.image.resume().moy, imageP99: S.image.resume().p99,
          surcouche: S.surcouche.resume(), ticsParImage: { moy: ti.moy, max: ti.pire }, vitesseEffective: vitesseEffective(horloge),
          tramesSautees: (FIL ? pilote.mesures() : mesuresPartie(P)).tramesSautees, copie: enreg.mesures().copie, secondes: secondes.slice(),
          crans: { res: crans.res(), fx: crans.fx(), finesse: crans.finesse }, profil: PROF.key, cran: CRAN, toile: [toile.width, toile.height],
          agents: M.sim.N, ech: +ech.toFixed(3), piste: [M.sim.TW, M.sim.TH],
        },
        // (J3, lot C4) où tourne la logique, et les événements du portail (filIndisponible)
        fil: { mode: FIL ? 'fil' : J2 ? 'seance' : 'local', evenements: evenementsFil.slice() },
      };
    },
    /** Vide les mesures (le banc mesure à partir d'un instant choisi). */
    vider() { for (const k in S) S[k].vider(); secondes.length = 0; },
    capture() { M.dessiner(temps); return toile.toDataURL('image/jpeg', 0.9); },
    /**
     * (Lot P1, décision 122 b) Le relevé des murs à l'écran, à la cellule près : la composition est dessinée deux fois au même
     * instant, avec les murs puis sans eux (la texture vidée, puis remise) ; au centre affiché de chaque cellule de la maille
     * qui tombe dans la toile, l'écart de couleur entre les deux images (moyenne des trois canaux, de 0 à 1). Rend
     * `{ W, H, toile, seuil, murs, vus, manques, enTrop, hors }` (et `ecarts`, l'écart de chaque cellule, −1 hors de la toile,
     * sur demande) : `murs` le nombre de cellules du masque dans la toile, `vus` celles dont l'écart dépasse `seuil`,
     * `manques` (mur sans écart) et `enTrop` (écart hors d'un mur) en listes [x, y, écart, bord] (`bord` : une des quatre
     * voisines est de l'autre sorte, mur contre non-mur), `hors` les cellules hors de la toile. Le seuil de 0,01 (un écart
     * de 1 %) : relevé du lot P1, lot-p1.md § 2. Diagnostic de banc : rien n'en est lu par le jeu.
     */
    releveMurs(seuil = 0.01, { ecarts = false } = {}) {
      const gl = M.gl, w = toile.width, h = toile.height, A = new Uint8Array(w * h * 4), B = new Uint8Array(w * h * 4);
      M.dessiner(temps); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, A);
      M.sim.setMurs(new Uint8Array(W * H));
      M.dessiner(temps); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, B);
      M.sim.setMurs(masqueMurs(vue, masque));
      M.dessiner(temps);
      const k = w / camera.largeurEcran, mg = camera.marges;
      const ux = mg.gauche + (camera.largeurEcran - mg.gauche - mg.droite) / 2, uy = mg.haut + (camera.hauteurEcran - mg.haut - mg.bas) / 2;
      const r = { W, H, toile: [w, h], seuil, murs: 0, vus: 0, manques: [], enTrop: [], hors: 0 };
      const E = ecarts ? new Array(W * H).fill(-1) : null;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = camera.ondes.versAffiche(x + 0.5, y + 0.5);
        const sx = Math.round((ux + (p[0] - camera.cx) * camera.echelle) * k), sy = Math.round((uy + (p[1] - camera.cy) * camera.echelle) * k);
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) { r.hors++; continue; }
        const o = ((h - 1 - sy) * w + sx) * 4, e = (Math.abs(A[o] - B[o]) + Math.abs(A[o + 1] - B[o + 1]) + Math.abs(A[o + 2] - B[o + 2])) / (3 * 255);
        if (E !== null) E[y * W + x] = +e.toFixed(4);
        const i = y * W + x, mur = masque[i] === 255, vu = e > seuil;
        const bord = (x > 0 && masque[i - 1] !== masque[i]) || (x < W - 1 && masque[i + 1] !== masque[i])
          || (y > 0 && masque[i - W] !== masque[i]) || (y < H - 1 && masque[i + W] !== masque[i]);
        if (mur) r.murs++;
        if (vu && mur) r.vus++;
        if (mur && !vu) r.manques.push([x, y, +e.toFixed(4), bord]);
        if (!mur && vu) r.enTrop.push([x, y, +e.toFixed(4), bord]);
      }
      if (E !== null) r.ecarts = E;
      return r;
    },
    /**
     * J1-21 : `n` images enchaînées sans tic, chacune un pas de peau, la composition, l'attente de la carte (lecture d'un
     * pixel : la carte a fini la composition), la surcouche 2D et le HUD. Rend en ms, par image : { image: { moy, p99, pire }
     * (la somme des cinq), pas, composition, attente, surcouche: { moy, p99 }, hud: { moy, p99 }, surcoucheHud: { moy, p99 } }.
     * `forcer` (vrai par défaut) redessine la surcouche et le HUD à chaque image ; faux, ils ne se refont que si ce qu'ils
     * montrent a changé, comme dans la boucle de la page.
     * (lot U1d, m5 de contre-u1d.md) Depuis U1d, `modeleHud` tourne dans `avantTrace`, au milieu de `lentilles.dessiner` :
     * son coût compte dans `surcouche`, plus dans `hud` (qui ne garde que `hud.image` et l'écran du J2). `image` et
     * `surcoucheHud` ne changent pas de sens ; un relevé de `surcouche` ou de `hud` d'avant U1d ne se compare pas tel quel
     * à un relevé d'après.
     */
    chronoImage(n = 60, forcer = true) {
      const im = creerSerie(), pp = creerSerie(), co = creerSerie(), at = creerSerie(), sc = creerSerie(), hu = creerSerie(), sh = creerSerie(), px = new Uint8Array(4), gl = M.gl;
      for (let k = 0; k < n; k++) {
        const t0 = maintenant();
        M.pas(); temps = affiche.image(1 / 60);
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
    journal: () => (FIL ? portail.journal() : journal(P)),
    empreintes: () => empreintes.slice(),
    // (lot L2-5, 119 e) refusSauver : le mode fil, et l'acte II ; la forme d'avant, qui ne refusait qu'en mode fil, est
    // citée dans l'essai page-acte2 (5 b)
    sauver: () => { const refus = refusSauver({ fil: FIL, j2: J2, rang: rangJ2 }); return refus ? Promise.reject(new Error(refus)) : enreg.sauver(P).then(() => enreg.derniere()); },
    /** (J3, lot C4) L'empreinte de la partie (empreintePartie), en promesse dans les deux modes. */
    empreinte: () => (FIL ? portail.empreinte() : Promise.resolve(empreintePartie(P))),
    /** (J3, lot C4, J3-13 b) Le SHA-256 (hexadécimal) des octets de la trame présente, en promesse. */
    async empreinteTrame() {
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(prise.buffer).slice()));
      return Array.from(h, o => o.toString(16).padStart(2, '0')).join('');
    },
    camera: () => ({ cx: camera.cx, cy: camera.cy, echelle: camera.echelle, marges: { ...camera.marges }, largeur: camera.largeurEcran, hauteur: camera.hauteurEcran }),
    controle: () => controle.etat(),
    /** (S1-1d, S1-01 à S1-05) Ce que la dernière image a tracé sur la toile, en px : le trait du geste, les traits de service, les
     * croix, les ondes, les glyphes de site, les étiquettes du ressenti, et tous les rectangles d'étiquette (rectanglesToile) ; `mots` : ceux de la toile du J2,
     * centrés (S1-2c2). */
    dessins() {
      const s = sceneVue, r = s ? s.ressenti : null;
      return !s ? null : { ruban: s.ruban ? { ...s.ruban } : null, traits: r ? r.traits : [], croix: r ? r.croix : [], ondes: r ? r.ondes : [], glyphes: r ? r.glyphes : [],
        etiquettes: r ? r.etiquettes : [], cachees: r ? r.cachees : 0, azur: s.azur ? { ...s.azur, etiquette: { ...s.azur.etiquette } } : null, menaces: s.menaces ? s.menaces.length : 0,
        attendus: s.attendus.map(a => ({ ...a })), rectangles: rectanglesToile(s, mImage ? mImage.emergences : []),
        mots: ecranJ2 ? ecranJ2.mots().filter(m => m.l > 0).map(m => ({ ...m })) : [] };
    },
    /** Le point de l'écran (px CSS) où se montre le point (x, y) de la maille (cellules). */
    versEcran: (x, y) => versEcran(camera, x, y),
    /** (J2) La cellule du corps la plus proche de (x, y) (cellules), à `dmin` cellules au moins s'il en est une, et sa place à
     * l'écran, ou null : le départ d'un glisser (un départ collé au point visé ne passe pas le jeu du doigt). */
    corpsProche(x, y, dmin = 0) {
      let m = -1, dm = Infinity, m2 = -1, dm2 = Infinity;
      for (let i = 0; i < vue.N; i++) {
        if (vue.proprio[i] !== 1) continue;
        const cx = i % vue.W, cy = (i - cx) / vue.W, dd = (cx - x) ** 2 + (cy - y) ** 2;
        if (dd < dm) { dm = dd; m = i; }
        if (dd >= dmin * dmin && dd < dm2) { dm2 = dd; m2 = i; }
      }
      if (m2 >= 0) m = m2;
      if (m < 0) return null;
      const cx = m % vue.W, cy = (m - cx) / vue.W, p = versEcran(camera, cx + 0.5, cy + 0.5);
      return { x: cx, y: cy, ex: p.x, ey: p.y };
    },
    /** (J2) La structure de numéro `numero` (champ 15) : sa cellule de squelette et sa place à l'écran, ou null. */
    structure(numero) {
      const S = vue.structures;
      for (let r = 0; r < ST_LIGNES; r++) {
        const b = r * ST_LARGEUR;
        if (S[b + ST_NUMERO] !== numero) continue;
        const x = S[b + ST_X], y = S[b + ST_Y], p = versEcran(camera, x + 0.5, y + 0.5);
        return { x, y, ex: p.x, ey: p.y };
      }
      return null;
    },
    /** Les épingles de la trame et leur place à l'écran. */
    epingles() {
      const l = [], e = vue.epingles;
      for (let r = 0; r < EP_LIGNES; r++) { const o = EP_LARGEUR * r; if (e[o] === VIDE) continue; const p = versEcran(camera, e[o + 1] + 0.5, e[o + 2] + 0.5); l.push({ numero: e[o], x: e[o + 1], y: e[o + 2], type: e[o + 3], ex: p.x, ey: p.y }); }
      return l;
    },
  };
  if (BANC && J2) Object.assign(window.__v2, {
    /** (T2b-4) Les signes de la carte : 0, les mots d'avant ; 1, les signes ; la même image se redessine. */
    signes(g) { signesMontres = g > 0; ecran(true, maintenant()); return signes.pose; },
    /** (T2b-4) Joue la partie jusqu'au tic `jusque`, chaque ordre `[tic, commande]` donné à son tic ; avec `&temps=tics`, le carnet et les bulles vivent au rythme du joueur. */
    rejouer(ordres, jusque) {
      for (let k = 0; vue.tic < jusque && enJeu;) { const t = etatPartie(P).tic + 1; while (k < ordres.length && ordres[k][0] < t) k++; for (; k < ordres.length && ordres[k][0] === t; k++) seance.soumettre(ordres[k][1]); if (jouerTic() < 0) break; fin(); carnet.avancer(temps); propositions.avancer(temps, contexteEcran()); if (rencontres) { rencontres.avancer(temps, propositions.proposition() !== null); premieres.avancer(temps, rencontres.montree() || propositions.proposition() !== null); } }
      peau.tic(adaptateur.remplir(vue), true); return vue.tic;
    },
  });
}

if (MESURE) import('./mesure.js').then(m => m.lancerMesure({ creerMoteur, boiteDe, sourceDe })).catch(e => { (window.__errs || []).push(String(e && e.stack || e)); });
else demarrer().catch(e => { (window.__errs || []).push(String(e && e.stack || e)); console.error(e); });
