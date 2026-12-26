// PLASMODE v2 — l'aperçu du clic, à la souris (décision 211 a du cahier du J3, § 0.93 ; lot T2b-1d) : le trait de l'Appel que le clic poserait, et son mot s'il en a un. Il change à chaque image
// pendant que la souris court. Tracé avec le reste de la carte, il refaisait à chaque fois toute la toile et les panneaux : + 45 % par image sur la vraie page, borne 10 (211-2). Il a donc deux
// toiles à lui : le trait, juste sous celle des lentilles, où se tracent les épingles et les cœurs, qu'il ne peut donc pas couvrir (211-3) ; le mot, juste au-dessus d'elle, à sa taille, et qui se
// déplace sans se réécrire. Elles naissent au premier aperçu : au doigt, il n'y en a jamais. Rien ne se retrace quand rien n'a changé.
import { apercuDuClic } from './passage-appel.js';
import { apercuDans, tracerApercu, tracerPlaque } from './trace-ordres.js';
import { policeToile } from './lentilles.js';

const MARGE = 4;   // px : ce que le bord d'un trait ou d'une plaque prend autour de lui

/**
 * `image(etat, camera, echelle, eviter, scene, refait)` : à chaque image de la page, après ou avant la toile des lentilles. `etat` : celui du contrôle ; `eviter` : les panneaux que le mot évite ; `scene` :
 * la dernière de lentilles.js, dont l'étiquette de l'objectif et les menaces passent avant lui ; `refait` : elle vient d'être refaite. Rend ce qui se montre (apercuDans), ou null.
 */
export function creerSurvol({ racine, sous, document = globalThis.document, densite = () => globalThis.devicePixelRatio || 1 }) {
  const sortie = {}, avances = new Map(), B = { x: 0, y: 0, l: 0, h: 0, texte: '', refus: false };
  let toile = null, mot = null, ctx = null, ctxMot = null, montre = null;
  let vu = null, vx = 0, vy = 0, ve = 0, vl = 0, vh = 0, echelle = 1, d = 1, x0 = 0, y0 = 0, x1 = -1, y1 = -1, texte = '', refus = false, dMot = 0, eMot = 0;
  const mesurer = t => {
    let l = avances.get(t);
    if (l === undefined) { ctxMot.font = policeToile(echelle); const m = ctxMot.measureText(t); l = Math.ceil(m && Number.isFinite(m.width) ? m.width : 8 * t.length) + 8; avances.set(t, l); }
    return l;
  };
  function naitre() {
    toile = document.createElement('canvas'); mot = document.createElement('canvas'); toile.className = 'survol'; mot.className = 'survol-mot';
    toile.style.pointerEvents = mot.style.pointerEvents = 'none';
    Object.assign(mot.style, { inset: 'auto', left: '0', top: '0', display: 'none' });
    racine.insertBefore(toile, sous); racine.insertBefore(mot, sous.nextSibling); ctx = toile.getContext('2d'); ctxMot = mot.getContext('2d');
  }
  function effacer() { if (x1 > x0) { ctx.clearRect(x0, y0, x1 - x0, y1 - y0); x1 = x0; } }
  function cacherMot() { if (mot.style.display !== 'none') mot.style.display = 'none'; }
  // la plaque dans sa toile : réécrite si ses mots, son bord ou l'échelle changent ; sinon, déplacée
  function poserMot(b) {
    if (b.texte !== texte || b.refus !== refus || d !== dMot || echelle !== eMot) {
      texte = b.texte; refus = b.refus; dMot = d; eMot = echelle;
      const l = b.l + 2 * MARGE, h = b.h + 2 * MARGE; B.x = l / 2; B.y = h / 2; B.l = b.l; B.h = b.h; B.texte = texte; B.refus = refus;
      mot.width = Math.ceil(l * d); mot.height = Math.ceil(h * d); mot.style.width = `${l}px`; mot.style.height = `${h}px`;
      ctxMot.setTransform(d, 0, 0, d, 0, 0); ctxMot.font = policeToile(echelle); ctxMot.textAlign = 'center'; ctxMot.textBaseline = 'middle'; tracerPlaque(ctxMot, B, echelle);
    }
    mot.style.transform = `translate(${Math.round(b.x - b.l / 2) - MARGE}px, ${Math.round(b.y - b.h / 2) - MARGE}px)`;
    if (mot.style.display !== '') mot.style.display = '';
  }
  return {
    image(etat, camera, e, eviter, scene = null, refait = false) {
      const v = apercuDuClic(etat.visee);
      if (v === null) { if (vu !== null) { vu = null; effacer(); cacherMot(); montre = null; } return null; }
      const L = camera.largeurEcran, H = camera.hauteurEcran;
      if (!refait && v === vu && camera.cx === vx && camera.cy === vy && camera.echelle === ve && L === vl && H === vh) return montre;
      if (toile === null) naitre();
      const dpr = densite() || 1, l = Math.max(1, Math.round(L * dpr)), h = Math.max(1, Math.round(H * dpr));
      vu = v; vx = camera.cx; vy = camera.cy; ve = camera.echelle; vl = L; vh = H;
      if (e !== echelle) { echelle = e; avances.clear(); }
      if (toile.width !== l || toile.height !== h || d !== dpr) { toile.width = l; toile.height = h; d = dpr; x1 = x0; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; } else effacer();
      montre = apercuDans(sortie, v, scene, camera, mesurer, echelle, eviter);
      if (montre.chemins.length > 0) {
        const c = montre.chemins[0], m = Math.ceil(4 * echelle) + MARGE; let a0 = Infinity, b0 = Infinity, a1 = -Infinity, b1 = -Infinity;
        for (let k = 0; k < c.n; k++) { a0 = Math.min(a0, c.xs[k]); a1 = Math.max(a1, c.xs[k]); b0 = Math.min(b0, c.ys[k]); b1 = Math.max(b1, c.ys[k]); }
        x0 = Math.floor(a0) - m; y0 = Math.floor(b0) - m; x1 = Math.ceil(a1) + m; y1 = Math.ceil(b1) + m; tracerApercu(ctx, montre, echelle);
      }
      if (montre.bulle !== null) poserMot(montre.bulle); else cacherMot();
      return montre;
    },
  };
}
