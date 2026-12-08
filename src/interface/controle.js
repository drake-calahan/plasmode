// PLASMODE v2 — le contrôle du J1 (cahier du J1, § 6) : les gestes deviennent des commandes du § 3.4, des changements de
// vue et des états de l'écran, avec la caméra et la trame, jamais le monde.
//
// Le contrôle crée la machine à gestes (gestes.js, table TOUCHES_J1) et la tient : la page passe `controle.gestes` à
// ecouter() et appelle `trame(vue)` à chaque trame lue, `image(t, secondes)` à chaque image. Il rend ses commandes à
// `soumettre(commande)` (sans org : partie.js l'ajoute), et la vitesse choisie à `regler(vitesse)` (0, 1, 2 ou 4) et
// `ralentir(oui)` (Maj tenue), que la page branche sur l'horloge.
//
// Les quatre états (§ 6.4) : feuille, question (« Remplacer quelle épingle ? »), loupe (de sélection), pause. Quand
// plusieurs sont présents, le plus haut décide : loupe, puis question, puis feuille. La table état × geste :
//   glisser depuis le corps       rien : Appel ; sans jeton libre, la question ; sinon : ferme l'état, sans commande
//   toucher le sol, une tache,    rien : Appel par toucher ; feuille : la ferme ; question : l'annule ;
//   un flocon révélé              loupe : choisit sous le doigt dans la loupe (dehors : la ferme)
//   toucher une épingle           rien : sa feuille ; feuille : la ferme ; question : remplacer cette épingle par la cible
//                                 du glisser ; loupe : la choisit
//   toucher une structure, le     rien : sa feuille, ou la loupe (deux candidats, cellule de moins de 8 px) ; feuille : la
//   cœur                          ferme ; question : l'annule ; loupe : choisit sous le doigt
//   + ou −                        change de palier ; la feuille et la question restent ; la loupe se ferme
//   Temps, Lentille               agissent dans tous les états
// Dans la loupe, « sous le doigt » est la forme dessinée la plus proche du doigt, à l'aimant près, à l'échelle de la loupe
// (sousLeDoigt de selection.js) ; sans forme sous le doigt, le toucher vaut celui du sol, du flocon ou de la tache.
// Toucher son propre corps hors de toute cible ne produit rien : sur son corps, seul un flocon révélé est une cible (l'Appel
// sur lui, dans le cercle que la lentille en dessine), et l'aimant n'y attire pas. Une puce ouvre son candidat ; toucher
// la puce ouverte passe au suivant. Échap ferme l'état le plus haut. Les boutons de l'écran (hud.js) passent par bouton(nom, k) : en plus des
// boutons de coin et de la feuille, l'épingle choisie dans la question et la puce qui nomme une structure.
import { creerGestes, TOUCHES_J1 } from './gestes.js';
import {
  versMonde, versEcran, zoomer as zoomerCamera, deplacer as deplacerCamera, changerPalier, allerAuPalier, palierProche, dansMarges,
  garderAuDessus, animer,
} from './camera.js';
import { selectionner, sousLeDoigt, cibleAppel, loupeOuverte, surCorps, memeCible, ligneStructure, floconDessine, PUCES } from './selection.js';
import { jetonsVus, gisementDe } from './vue-ecran.js';
import { JOUEUR, PROPRIO_MUR, VIDE, EP_NUMERO, EP_LARGEUR, EP_LIGNES, CO_X, CO_LARGEUR, ST_LARGEUR, ST_TYPE } from './lecteur-trame.js';

/** Le rayon du cadre de la loupe de sélection, en pixels, et son grossissement. */
export const LOUPE_RAYON = 80, LOUPE_FACTEUR = 2;
/** La hauteur de la feuille du bas, au plus (§ 5.6). */
export const HAUTEUR_FEUILLE = 200;
/** La vitesse de la vue aux flèches, ZQSD ou WASD, en pixels par seconde. */
export const VITESSE_CLAVIER = 600;
/** Les vitesses du bouton Temps et des touches 1, 2 et 3. */
export const VITESSES = Object.freeze([1, 2, 4]);
/** Le nombre de lentilles du J1 : aucune (0) et Flux (1). */
export const LENTILLES = 2;

const AIMANT_DOIGT = 14, AIMANT_SOURIS = 3;   // rayonDoigt et rayonSouris de gestes.js
const CRAN_PALIER = 100 * 0.002;              // un cran de molette de 100 px (ou une touche de zoom) : un palier

// La description courte d'un candidat, pour la rangée de puces.
const puceDe = c => c.genre === 'coeur' ? { genre: c.genre, rang: c.rang } : c.genre === 'structure' ? { genre: c.genre, numero: c.numero, t: c.t, rang: c.rang } : { genre: c.genre, numero: c.numero, rang: c.rang };
// Les champs d'identité d'une cible ouverte (une structure se nomme par son numéro et son type t, § 3.5).
const identite = c => c.genre === 'coeur' ? {} : c.genre === 'structure' ? { numero: c.numero, t: c.t } : { numero: c.numero };

/**
 * Crée le contrôle. `camera` : la caméra de l'écran (poserBoite faite) ; `soumettre(commande)`, `regler(vitesse)`,
 * `ralentir(oui)` : les sorties ; `hauteurFeuille` : la place de la feuille du bas (200 px).
 * @returns {{ gestes: object, trame: Function, image: Function, bouton: Function, etat: Function }}
 */
export function creerControle({ camera, soumettre = () => {}, regler = () => {}, ralentir = () => {}, hauteurFeuille = HAUTEUR_FEUILLE } = {}) {
  let vue = null, ticVu = -1;
  let genre = 'doigt';                       // le genre du dernier contact posé : son aimant sert au toucher
  let feuille = null, question = null, loupe = null, ruban = null, lecture = null;
  let vitesse = 1, memoire = 1, lents = 0, lentille = 0;
  let consomme = false;                      // le glisser en cours a fermé un état : il ne fait rien d'autre
  let pincement = false, pinceX = NaN, pinceY = NaN, cumulMolette = 0;
  let enVol = 0;                             // Appels soumis que la trame ne montre pas encore
  let version = 0;                           // change à chaque geste, bouton ou trame reçus : l'écran se refait alors
  const compte = { lectures: 0, ouverturesFlux: 0, appels: 0, remplacements: 0, levees: 0 };
  const jetons = { libres: 0, pris: 0, verrouilles: 0, prochainLibre: -1, attentes: [] };

  const aimant = () => (genre === 'souris' ? AIMANT_SOURIS : AIMANT_DOIGT);
  const centreUtile = () => versEcran(camera, camera.cx, camera.cy);
  // Un glisser part du corps à rayon px au plus d'une cellule du joueur, jamais dans les marges de 58 px (§ 6.2).
  function corpsSous(x, y, rayon) {
    if (!vue || dansMarges(camera, x, y)) return false;
    const w = versMonde(camera, x, y);
    return surCorps(vue, w.x, w.y, rayon / camera.echelle);
  }

  const machine = creerGestes({ touches: TOUCHES_J1, surCorps: corpsSous, emettre: recevoir, centre: centreUtile });
  // La machine que la page écoute : la même, qui note au passage le genre de chaque contact posé.
  const gestes = { ...machine, pointeur(entree) { if (entree && entree.phase === 'bas' && typeof entree.genre === 'string') genre = entree.genre; machine.pointeur(entree); } };

  // ---------------------------------------------------------------- les états

  function fermerHaut() {
    if (loupe) loupe = null;
    else if (question) question = null;
    else if (feuille) feuille = null;
    else if (lecture) lecture = null;
    else return false;
    return true;
  }
  const ouvert = () => loupe !== null || question !== null || feuille !== null;

  function ouvrirFeuille(c, puces) {
    feuille = { genre: c.genre, ...identite(c), rang: c.rang, x: c.x, y: c.y, leve: false, puces: puces.map(puceDe) };
    garderAuDessus(camera, c.x + 0.5, c.y + 0.5, hauteurFeuille);
  }

  function libres() { return vue ? jetonsVus(vue, jetons).libres - enVol : 0; }

  // Un Appel vers la cible : appeler, ou la question s'il ne reste aucun jeton libre (rien n'est remplacé en silence).
  function appel(cible) {
    if (!cible) return;
    if (libres() > 0) { soumettre({ type: 'appeler', x: cible.x, y: cible.y, typeAppel: cible.typeAppel }); enVol++; compte.appels++; }
    else question = { x: cible.x, y: cible.y, typeAppel: cible.typeAppel };
  }

  // Un toucher hors de toute forme, au point du monde w : l'Appel sur le sol, la tache ou le flocon révélé ; rien dehors, sur
  // un mur, ni sur son corps, sauf sur un flocon révélé : une cellule de son disque, ou le cercle que la lentille dessine
  // (rayon + ½, floconDessine) ; sans l'aimant, qui n'attire que depuis le dehors.
  function toucherSol(w, echelle) {
    const x = Math.floor(w.x), y = Math.floor(w.y);
    if (!(x >= 0 && y >= 0 && x < vue.W && y < vue.H)) return;
    const i = y * vue.W + x, p = vue.proprio[i];
    if (p === PROPRIO_MUR) return;
    if (p === JOUEUR) { appel(gisementDe(vue, i) >= 0 ? { x, y, typeAppel: 'gisement' } : floconDessine(vue, w.x, w.y)); return; }
    appel(cibleAppel(vue, w.x, w.y, echelle, aimant()));
  }

  // Un toucher sans état ouvert, au point de l'écran (sx, sy) : la loupe, la feuille du premier candidat, ou le sol.
  function toucherRien(sx, sy) {
    const w = versMonde(camera, sx, sy), sel = selectionner(vue, w.x, w.y, camera.echelle, aimant());
    if (loupeOuverte(sel, camera.echelle)) {
      const r = LOUPE_RAYON;
      loupe = { x: sx, y: sy, cx: Math.min(Math.max(sx, r), Math.max(r, camera.largeurEcran - r)), cy: Math.min(Math.max(sy, r), Math.max(r, camera.hauteurEcran - r)),
        rayon: r, facteur: LOUPE_FACTEUR, candidats: sel.candidats.map(puceDe) };
      return;
    }
    if (sel.candidats.length > 0) { ouvrirFeuille(sel.candidats[0], sel.candidats.slice(0, PUCES)); return; }
    toucherSol(w, camera.echelle);
  }

  function toucher(x, y) {
    if (!vue) return;
    if (loupe) {
      const l = loupe;
      loupe = null;
      if (Math.hypot(x - l.cx, y - l.cy) > l.rayon) return;   // dehors : la loupe se ferme
      // dedans : le point du monde sous le doigt, vu à l'échelle de la loupe
      const w = versMonde(camera, l.x + (x - l.cx) / l.facteur, l.y + (y - l.cy) / l.facteur), echelle = camera.echelle * l.facteur;
      const { choisi, selection } = sousLeDoigt(vue, w.x, w.y, echelle, aimant());
      if (choisi) ouvrirFeuille(choisi, [choisi, ...selection.candidats.filter(c => c !== choisi)].slice(0, PUCES));
      else toucherSol(w, echelle);
      return;
    }
    if (question) {
      const q = question, sel = selectionner(vue, ...monde(x, y), camera.echelle, aimant());
      question = null;
      const c = sel.candidats[0];
      if (c && c.genre === 'epingle') { soumettre({ type: 'remplacer', epingle: c.numero, x: q.x, y: q.y }); compte.remplacements++; }
      return;
    }
    if (feuille) { feuille = null; return; }
    toucherRien(x, y);
  }
  const monde = (x, y) => { const w = versMonde(camera, x, y); return [w.x, w.y]; };

  // ---------------------------------------------------------------- la vue et le temps

  function palier(pas, x, y) { changerPalier(camera, pas, x, y); loupe = null; }

  function basculerPause() {
    if (vitesse > 0) { memoire = vitesse; vitesse = 0; } else vitesse = memoire;
    regler(vitesse);
  }
  function choisirVitesse(v) { vitesse = v; memoire = v; regler(v); }
  function vitesseSuivante() {
    if (vitesse === 0) vitesse = memoire;
    else vitesse = VITESSES[(VITESSES.indexOf(vitesse) + 1) % VITESSES.length];
    memoire = vitesse;
    regler(vitesse);
  }
  function lentilleSuivante() { lentille = (lentille + 1) % LENTILLES; if (lentille === 1) compte.ouverturesFlux++; }

  function action(nom, phase) {
    if (nom === 'lent') {
      if (phase === 'bas') { lents++; if (lents === 1) ralentir(true); }
      else if (phase === 'haut' && lents > 0) { lents--; if (lents === 0) ralentir(false); }
      return;
    }
    if (phase !== 'bas') return;
    if (nom === 'annuler') fermerHaut();
    else if (nom === 'pause') basculerPause();
    else if (nom === 'lentille:suivante') lentilleSuivante();
    else if (nom.startsWith('raccourci:')) {
      const n = Number(nom.slice(10));
      if (n >= 1 && n <= VITESSES.length) choisirVitesse(VITESSES[n - 1]);
    }
  }

  // ---------------------------------------------------------------- les gestes reçus

  function recevoir(g) {
    version++;
    switch (g.type) {
      case 'toucher': toucher(g.x, g.y); break;
      case 'intention:debut':
        consomme = ouvert() && fermerHaut();
        if (!consomme) ruban = { x0: g.x, y0: g.y, x: g.x, y: g.y, valide: false };
        break;
      case 'intention:bouge':
        if (ruban && vue) { const w = versMonde(camera, g.x, g.y); ruban = { x0: g.x0, y0: g.y0, x: g.x, y: g.y, valide: cibleAppel(vue, w.x, w.y, camera.echelle, aimant()) !== null }; }
        break;
      case 'intention:fin':
        if (!consomme && vue) { const w = versMonde(camera, g.x, g.y); appel(cibleAppel(vue, w.x, w.y, camera.echelle, aimant())); }
        ruban = null; consomme = false;
        break;
      case 'intention:annule': ruban = null; consomme = false; break;
      case 'vue:debut': pincement = false; break;
      case 'vue:bouge': deplacerCamera(camera, g.dx, g.dy); break;
      case 'vue:zoom':
        if (machine.etat() === 'pincement') { zoomerCamera(camera, g.facteur, g.x, g.y); pincement = true; pinceX = g.x; pinceY = g.y; loupe = null; }
        else {
          const l = Math.log(g.facteur);
          if (Math.sign(l) !== Math.sign(cumulMolette)) cumulMolette = 0;
          cumulMolette += l;
          if (Math.abs(cumulMolette) >= CRAN_PALIER - 1e-12) { palier(Math.sign(cumulMolette), g.x, g.y); cumulMolette = 0; }
        }
        break;
      case 'vue:fin':
        if (pincement) { allerAuPalier(camera, palierProche(camera), pinceX, pinceY); loupe = null; }
        pincement = false;
        break;
      case 'lecture:debut': case 'lecture:bouge':
        if (g.type === 'lecture:debut') compte.lectures++;
        lecture = { x: g.x, y: g.y, doigt: true };
        break;
      case 'lecture:fin': lecture = null; break;
      case 'survol': if (lecture && !lecture.doigt) lecture = null; break;
      case 'survol:repos': compte.lectures++; lecture = { x: g.x, y: g.y, doigt: false }; break;
      case 'survol:fin': if (lecture && !lecture.doigt) lecture = null; break;
      case 'action': action(g.nom, g.phase); break;
      default: break;
    }
  }

  // ---------------------------------------------------------------- l'interface publique

  /** La vue de la dernière trame lue : les états dont la cible a disparu se ferment (sauf la feuille d'une épingle levée). */
  function trame(v) {
    vue = v; version++;
    if (v.tic !== ticVu) { ticVu = v.tic; enVol = 0; }
    if (feuille && !feuille.leve) {
      if (feuille.genre === 'epingle' && !cherche(v.epingles, EP_LIGNES, EP_LARGEUR, EP_NUMERO, feuille.numero)) feuille = null;
      else if (feuille.genre === 'structure' && ligneStructure(v, feuille.numero, feuille.t) < 0) feuille = null;
      else if (feuille.genre === 'coeur' && v.coeurs[feuille.rang * CO_LARGEUR + CO_X] < 0) feuille = null;
    }
  }
  const cherche = (t, lignes, largeur, colonne, numero) => { for (let r = 0; r < lignes; r++) if (t[r * largeur + colonne] !== VIDE && t[r * largeur + colonne] === numero) return true; return false; };

  /** À chaque image : l'appui long et le repos du survol (instant t, en ms), la vue aux touches tenues, la visée de la caméra. */
  function image(t, secondes) {
    machine.tic(t);
    const d = machine.deplacement(), s = Number.isFinite(secondes) && secondes > 0 ? Math.min(secondes, 0.1) : 0;
    if (s > 0 && (d.x !== 0 || d.y !== 0)) deplacerCamera(camera, d.x * VITESSE_CLAVIER * s, d.y * VITESSE_CLAVIER * s);
    return animer(camera, s);
  }

  /**
   * Les boutons de l'interface : 'plus', 'moins' (paliers), 'pause' et 'vitesse' (les deux moitiés du bouton Temps),
   * 'lentille', 'lever' (le bouton de la feuille d'une épingle), 'bilan' (toucher l'addition), 'puce' (k : la puce k de la
   * rangée ; la puce ouverte, ou k omis : la suivante), 'remplacer' (k : le numéro d'une épingle posée, dans la question :
   * remplacer cette épingle par la cible du glisser), 'structure' (k : le numéro d'une structure, t : son type, la puce qui la nomme à
   * sa première apparition : elle vaut un toucher sur la structure, hors loupe — sa feuille si rien n'est ouvert, sinon
   * l'état le plus haut se ferme, sans commande), 'fermer'. Rend vrai si le bouton a agi.
   */
  function bouton(nom, k, t) {
    version++;
    switch (nom) {
      case 'plus': palier(1); return true;
      case 'moins': palier(-1); return true;
      case 'pause': basculerPause(); return true;
      case 'vitesse': vitesseSuivante(); return true;
      case 'lentille': lentilleSuivante(); return true;
      case 'lever':
        if (!feuille || feuille.genre !== 'epingle' || feuille.leve) return false;
        soumettre({ type: 'rappeler', epingle: feuille.numero }); compte.levees++;
        feuille = { ...feuille, leve: true };
        return true;
      case 'bilan': loupe = null; question = null; feuille = { genre: 'bilan', leve: false, puces: [] }; return true;
      case 'puce': {
        const puces = feuille?.puces;
        if (!puces || puces.length === 0 || !vue) return false;
        const ouverte = puces.findIndex(p => memeCible(p, feuille));
        const n = k === undefined || k === ouverte ? (ouverte + 1) % puces.length : k;
        const p = puces[n];
        if (!p) return false;
        const c = trouver(p);
        if (!c) return false;
        feuille = { genre: c.genre, ...identite(c), rang: c.rang, x: c.x, y: c.y, leve: false, puces };
        return true;
      }
      case 'remplacer': {
        if (!question || !vue || !cherche(vue.epingles, EP_LIGNES, EP_LARGEUR, EP_NUMERO, k)) return false;
        const q = question;
        question = null;
        soumettre({ type: 'remplacer', epingle: k, x: q.x, y: q.y }); compte.remplacements++;
        return true;
      }
      case 'structure': {
        const c = vue ? trouver({ genre: 'structure', numero: k, t }) : null;
        if (!c) return false;
        if (ouvert()) fermerHaut();
        else ouvrirFeuille(c, [c]);
        return true;
      }
      case 'fermer': return fermerHaut();
      default: return false;
    }
  }
  // Le candidat décrit par une puce, relu dans la trame (sa position a pu changer).
  function trouver(p) {
    if (p.genre === 'epingle') {
      for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] === p.numero) return { genre: 'epingle', numero: p.numero, rang: r, x: vue.epingles[r * EP_LARGEUR + 1], y: vue.epingles[r * EP_LARGEUR + 2] };
    } else if (p.genre === 'coeur') {
      if (vue.coeurs[p.rang * CO_LARGEUR + CO_X] >= 0) return { genre: 'coeur', rang: p.rang, x: vue.coeurs[p.rang * CO_LARGEUR], y: vue.coeurs[p.rang * CO_LARGEUR + 1] };
    } else {
      const r = ligneStructure(vue, p.numero, p.t);
      if (r >= 0) return { genre: 'structure', numero: p.numero, t: vue.structures[r * ST_LARGEUR + ST_TYPE] & 15, rang: r, x: vue.structures[r * ST_LARGEUR + 2], y: vue.structures[r * ST_LARGEUR + 3] };
    }
    return null;
  }

  /** L'état de l'écran que lisent le bandeau, les feuilles, les lentilles et observer() : un objet neuf à chaque appel. */
  function etat() {
    return { feuille, question, loupe, ruban, lecture, pause: vitesse === 0, vitesse, lent: lents > 0, lentille, palier: camera.palier ?? 0, ...compte };
  }

  /** Un compteur qui change dès que l'état de l'écran a pu changer (geste, bouton, trame) : la page ne refait la surcouche
   * et le HUD que s'il a bougé (ou la caméra, ou le temps affiché). */
  const versionEtat = () => version;

  /** Une loupe (de sélection ou de lecture) est-elle ouverte ? Elle grossit la peau vivante : l'écran se refait à chaque image. */
  const loupeOuverteEcran = () => loupe !== null || lecture !== null;

  return { gestes, trame, image, bouton, etat, version: versionEtat, loupeOuverte: loupeOuverteEcran };
}
