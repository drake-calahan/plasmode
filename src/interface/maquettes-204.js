// PLASMODE v2 — les maquettes de la décision 204 (e) du J3 (cahier, § 0.86) : « la carte se lit d'un coup d'œil ». Trois façons de dire ce que la carte écrit aujourd'hui,
// dessinées pour de bon sur la vraie page, au banc seulement (`&banc&maquette=A`, B ou C ; window.__v2.maquette('B') en change sans rejouer). Le jeu publié ne charge pas ce fichier.
//   A : des marques seules, sans un mot ni un chiffre ;   B : les mêmes marques, un chiffre court, et une seule alerte écrite ;   C : les phrases d'aujourd'hui, trois au plus.
// Une marque ronde parle de toi, une marque en losange parle d'Azur. Un anneau qui se vide est un temps qui court. Rien n'est lu que la trame et le ressenti.
import { versEcranDans } from './camera.js';
import { epinglesRivales, placeEpingleRivale, poussees } from './vue-ecran.js';
import { motEpingleRivale, motPoussee } from './annonces.js';
import { soucheDe } from './lentilles.js';
import { TETE_EPINGLE, RAYON_TETE, SOMMET_EPINGLE, SOMMET_JALON } from './selection.js';
import { insecable } from './textes/typographie.js';
import { JOUEUR, SO_LIGNES, GENRES_INTENTION as G, PP_N, PP_FAITES, CONTACT_SANS_PERTE } from './lecteur-trame.js';

const OR = '#ffd84a', BLEU = '#5fc8ff', GRIS = '#d3cfe6', ORANGE = '#ff9d3c', ROUGE = '#ff5a3c', BLANC = '#fdfaf0', NOIR = 'rgba(6, 8, 4, 0.92)', TAU = 2 * Math.PI;
const POULS = 60, TELEGRAPHE = 60, PRES = 6;
const rivale = o => o > JOUEUR && o <= SO_LIGNES;

// ---------------------------------------------------------------- les signes, dans un carré de −1 à 1
const ligne = (c, ...P) => { c.moveTo(P[0], P[1]); for (let k = 2; k < P.length; k += 2) c.lineTo(P[k], P[k + 1]); };
const goutte = c => { c.moveTo(0, -0.95); c.bezierCurveTo(0.35, -0.35, 0.68, 0, 0.68, 0.32); c.arc(0, 0.32, 0.68, 0, Math.PI); c.bezierCurveTo(-0.68, 0, -0.35, -0.35, 0, -0.95); };
const coeur = c => { c.moveTo(0, 0.85); c.bezierCurveTo(-1.25, 0, -0.95, -0.85, -0.42, -0.8); c.bezierCurveTo(-0.15, -0.78, 0, -0.55, 0, -0.38); c.bezierCurveTo(0, -0.55, 0.15, -0.78, 0.42, -0.8); c.bezierCurveTo(0.95, -0.85, 1.25, 0, 0, 0.85); };
/** Chaque signe : `trait`, ce qui se trace ; `plein`, ce qui se remplit. */
const SIGNES = {
  // un bras qui attend du sucre : une goutte vide
  attend: { trait: goutte },
  // coupé de ton cœur : un lien rompu
  coupe: { trait: c => { ligne(c, -1, 0, -0.35, 0); ligne(c, 0.35, 0, 1, 0); ligne(c, -0.3, -0.75, -0.05, -0.25); ligne(c, 0.05, 0.25, 0.3, 0.75); } },
  // une plaie : une couture
  plaie: { trait: c => { ligne(c, -0.95, 0, 0.95, 0); for (const x of [-0.55, 0, 0.55]) ligne(c, x, -0.5, x, 0.5); } },
  // le passage est barré : une flèche contre une barre
  barre: { trait: c => { ligne(c, -0.95, 0, 0.25, 0); ligne(c, -0.2, -0.45, 0.25, 0, -0.2, 0.45); ligne(c, 0.75, -0.85, 0.75, 0.85); } },
  mur: { trait: c => { ligne(c, -0.95, 0, 0, 0); ligne(c, -0.4, -0.4, 0, 0, -0.4, 0.4); ligne(c, 0.35, -0.85, 0.35, 0.85); ligne(c, 0.8, -0.85, 0.8, 0.85); } },
  // il s'use au contact : une pointe ébréchée
  use: { trait: c => ligne(c, -0.95, -0.55, -0.2, -0.55, 0.15, -0.2, -0.15, 0.05, 0.4, 0.3, -0.1, 0.55, -0.95, 0.55) },
  // un autre passe d'abord : une pause
  pause: { trait: c => { ligne(c, -0.35, -0.7, -0.35, 0.7); ligne(c, 0.35, -0.7, 0.35, 0.7); } },
  // il n'avance plus
  arret: { trait: c => ligne(c, -0.6, -0.6, 0.6, -0.6, 0.6, 0.6, -0.6, 0.6, -0.6, -0.6) },
  coeur: { plein: coeur }, coeurVide: { trait: coeur },
  // un reste sans cœur : un cœur brisé
  brise: { trait: c => { coeur(c); ligne(c, 0.12, -0.42, -0.22, -0.08, 0.18, 0.18, -0.05, 0.6); } },
  // sa coupe : une paire de ciseaux ouverte
  ciseaux: { trait: c => { ligne(c, -0.35, 0.3, 0.75, -0.95); ligne(c, 0.35, 0.3, -0.75, -0.95); c.moveTo(-0.18, 0.62); c.arc(-0.48, 0.62, 0.3, 0, TAU); c.moveTo(0.78, 0.62); c.arc(0.48, 0.62, 0.3, 0, TAU); } },
  // sa Poussée : deux chevrons
  pousse: { trait: c => { ligne(c, -0.7, -0.7, 0, 0, -0.7, 0.7); ligne(c, 0.05, -0.7, 0.75, 0, 0.05, 0.7); } },
  // sa Morsure : des mâchoires
  mord: { trait: c => { ligne(c, -0.95, -0.75, -0.6, -0.1, -0.3, -0.65, 0, -0.1, 0.3, -0.65, 0.6, -0.1, 0.95, -0.75); ligne(c, -0.95, 0.75, -0.6, 0.15, -0.3, 0.7, 0, 0.15, 0.3, 0.7, 0.6, 0.15, 0.95, 0.75); } },
  // elle vient manger : une goutte pleine
  mange: { plein: goutte },
  // sa coupe est parée : un bouclier
  pare: { trait: c => { ligne(c, -0.75, -0.75, 0.75, -0.75, 0.75, 0); c.bezierCurveTo(0.75, 0.5, 0.3, 0.8, 0, 0.95); c.bezierCurveTo(-0.3, 0.8, -0.75, 0.5, -0.75, 0); c.closePath(); } },
};
const ARRETS = { coupe: 'coupe', plaie: 'plaie', rivale: 'barre', mur: 'mur', usure: 'use', dabord: 'pause', sucre: 'attend' };
const INTENTIONS = new Map([[G.coupeEtrangere, 'ciseaux'], [G.poussee, 'pousse'], [G.morsure, 'mord'], [G.appelGisement, 'mange']]);

export function creerMaquette({ document, apres, genre = '' }) {
  const toile = document.createElement('canvas'); toile.id = 'maquettes'; toile.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; apres.after(toile);
  const p = { x: 0, y: 0 }, xy = new Float64Array(2); let ctx = null, e = 1, camera = null, vue = null, retires = [], gris = [], mode = genre, propose = null, vise = null, tetes = [];
  const ecran = (x, y) => { versEcranDans(camera, 2 * x + 1, 2 * y + 1, p, 0.5); return { x: p.x, y: p.y }; };

  function signe(nom, x, y, r, couleur) {
    const S = SIGNES[nom]; ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); (S.trait ?? S.plein)(ctx);
    ctx.restore(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
    if (S.plein) { ctx.fillStyle = couleur; ctx.fill(); } else { ctx.strokeStyle = couleur; ctx.lineWidth = Math.max(1.8, 2 * e); ctx.stroke(); }
  }
  // les fils se tracent d'abord, les marques et les mots par-dessus
  let fils = [], dessins = [];
  const finir = () => { for (const f of fils) f(); for (const f of dessins) f(); fils = []; dessins = []; };
  // une pastille : ronde, elle parle de toi ; en losange, d'Azur ; `part`, ce qu'il reste du temps (null : aucun temps ne court)
  function pastille(...A) { dessins.push(() => tracerPastille(...A)); }
  function tracerPastille(nom, x, y, r, couleur, { azur = false, part = null, vif = false } = {}) {
    const forme = q => { ctx.beginPath(); if (azur) { ctx.moveTo(x, y - q * 1.28); ctx.lineTo(x + q * 1.28, y); ctx.lineTo(x, y + q * 1.28); ctx.lineTo(x - q * 1.28, y); ctx.closePath(); } else ctx.arc(x, y, q, 0, TAU); };
    ctx.setLineDash([]); forme(r + 3 * e); ctx.fillStyle = NOIR; ctx.fill(); forme(r + 0.5 * e); ctx.strokeStyle = couleur; ctx.lineWidth = (vif ? 2.5 : 1.5) * e; ctx.globalAlpha = part === null ? 1 : 0.35; ctx.stroke(); ctx.globalAlpha = 1;
    if (part !== null) cadran(x, y, (azur ? r * 1.28 : r) + 4.5 * e, part, couleur);
    signe(nom, x, y, r * 0.62, couleur);
  }
  // le temps qui reste : un arc qui se vide, depuis midi
  function cadran(x, y, r, part, couleur) {
    const a = -Math.PI / 2; ctx.setLineDash([]); ctx.lineCap = 'butt';
    ctx.strokeStyle = NOIR; ctx.lineWidth = 6 * e; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = couleur; ctx.lineWidth = 3.2 * e; ctx.beginPath(); ctx.arc(x, y, r, a, a + TAU * Math.max(0.02, Math.min(1, part))); ctx.stroke();
  }
  function chiffre(...A) { dessins.push(() => tracerChiffre(...A)); }
  function tracerChiffre(texte, x, y, couleur = BLANC, taille = 13) {
    ctx.font = `700 ${Math.round(taille * e)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.setLineDash([]);
    ctx.lineJoin = 'round'; ctx.strokeStyle = NOIR; ctx.lineWidth = 4.5 * e; ctx.strokeText(insecable(texte), x, y); ctx.fillStyle = couleur; ctx.fillText(insecable(texte), x, y);
  }

  // le temps d'une cellule qui tombe : un écusson aux bouts ronds, elle est à toi ; aux bouts pointus, à Azur
  function ecusson(...A) { dessins.push(() => tracerEcusson(...A)); }
  function tracerEcusson(texte, x, y, couleur, azur) {
    ctx.font = `700 ${Math.round(13 * e)}px system-ui, sans-serif`; const l = ctx.measureText(texte).width / 2 + 4 * e, h = 9 * e; ctx.setLineDash([]); ctx.beginPath();
    if (azur) { ctx.moveTo(x - l, y - h); ctx.lineTo(x + l, y - h); ctx.lineTo(x + l + h, y); ctx.lineTo(x + l, y + h); ctx.lineTo(x - l, y + h); ctx.lineTo(x - l - h, y); ctx.closePath(); } else { ctx.arc(x + l - 2 * e, y, h, -Math.PI / 2, Math.PI / 2); ctx.arc(x - l + 2 * e, y, h, Math.PI / 2, 1.5 * Math.PI); ctx.closePath(); }
    ctx.fillStyle = NOIR; ctx.fill(); ctx.strokeStyle = couleur; ctx.lineWidth = 1.5 * e; ctx.stroke(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = couleur; ctx.fillText(insecable(texte), x, y + 0.5 * e);
  }

  // ---------------------------------------------------------------- le front : des dents du côté de qui perd (la carte du temps qu'il fait)
  const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  function front() {
    const { proprio: P, contact: K, revele: R, W, N } = vue, dents = [], bords = [], c = camera.echelle; let mieux = -1, azur = -1;
    const perd = i => K[i] > 0 && K[i] !== CONTACT_SANS_PERTE, sienne = (x, j) => x >= 0 && x < W && j >= 0 && j < N && rivale(P[j]) && R[j] === 1;
    for (let i = 0; i < N; i++) {
      if (P[i] !== JOUEUR || R[i] !== 1) continue; const x = i % W, y = (i - x) / W;
      for (let k = 0; k < 8; k++) {
        const [dx, dy] = D8[k], j = i + dy * W + dx; if (!sienne(x + dx, j)) continue;
        // un coin ne compte que si aucun côté ne dit déjà ce contact
        const coin = k > 3; if (coin && (sienne(x + dx, i + dx) || sienne(x, i + dy * W) || P[i + dx] === JOUEUR || P[i + dy * W] === JOUEUR)) continue;
        const n = Math.hypot(dx, dy), m = ecran(x + dx / 2, y + dy / 2), ux = dx / n, uy = dy / n, l = (coin ? 0.36 : 0.5) * c; bords.push([m.x - uy * l, m.y + ux * l, m.x + uy * l, m.y - ux * l]);
        if (perd(i)) dents.push([m, -ux, -uy, BLEU]); if (perd(j)) dents.push([m, ux, uy, OR]);
      }
    }
    for (let i = 0; i < N; i++) if (R[i] === 1 && perd(i)) { if (P[i] === JOUEUR) { if (mieux < 0 || K[i] < K[mieux]) mieux = i; } else if (rivale(P[i]) && (azur < 0 || K[i] < K[azur])) azur = i; }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]); const h = Math.max(8 * e, 1.15 * c), l = Math.max(4.5 * e, 0.55 * c);
    const tracer = (t, k) => { ctx.strokeStyle = k; ctx.lineWidth = t * e; ctx.beginPath(); for (const b of bords) { ctx.moveTo(b[0], b[1]); ctx.lineTo(b[2], b[3]); } ctx.stroke(); };
    const dent = ([m, ux, uy]) => { ctx.beginPath(); ctx.moveTo(m.x - uy * l, m.y + ux * l); ctx.lineTo(m.x + uy * l, m.y - ux * l); ctx.lineTo(m.x + ux * h, m.y + uy * h); ctx.closePath(); };
    tracer(6, NOIR); for (const o of dents) { dent(o); ctx.strokeStyle = NOIR; ctx.lineWidth = 4 * e; ctx.stroke(); } for (const o of dents) { dent(o); ctx.fillStyle = o[3]; ctx.fill(); } tracer(2.2, BLANC);
    return { mieux, azur };
  }
  // la première cellule qui tombe, de chaque côté : un petit cadran (A) ou son chiffre (B), à côté du front, jamais dessus. La trame dit « dans N pouls », arrondi au-dessus :
  // l'écran ne sait donc que « moins de 6 s », « moins de 12 s », « moins de 18 s », et n'écrit rien de plus précis
  const secondes = i => vue.contact[i] * POULS / 10;
  function chute(i, couleur, azur) {
    if (i < 0) return; const x = i % vue.W, q = ecran(x, (i - x) / vue.W), s = secondes(i); if (s > 18) return; const l = (mode === 'B' ? 52 : 20) * e, h = 20 * e, o = calerBoite(q, l, h); if (o === null) return; fil(q, o, h / 2, couleur);
    if (mode === 'B') { ecusson(`< ${s} s`, o.x, o.y, couleur, azur); return; }
    dessins.push(() => { const r = 7 * e, tour = q => { ctx.beginPath(); if (azur) { ctx.moveTo(o.x, o.y - 1.3 * q); ctx.lineTo(o.x + 1.3 * q, o.y); ctx.lineTo(o.x, o.y + 1.3 * q); ctx.lineTo(o.x - 1.3 * q, o.y); ctx.closePath(); } else ctx.arc(o.x, o.y, q, 0, TAU); };
    ctx.setLineDash([]); tour(r + 2 * e); ctx.fillStyle = NOIR; ctx.fill(); tour(r + 1 * e); ctx.strokeStyle = couleur; ctx.lineWidth = 1.5 * e; ctx.stroke(); ctx.fillStyle = couleur; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, r * 0.72, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s / 18)); ctx.closePath(); ctx.fill(); });
  }

  // ---------------------------------------------------------------- la place d'une marque : au plus près de ce qu'elle dit, hors du contact, des épingles et des autres
  let prises = [], touchent = [], poses = [];
  function calerBoite(q, l, h, souhait = null, depuis = -Math.PI / 4) {
    const loin = 1.4 * camera.echelle, libre = o => o.x > l / 2 + 2 && o.y > h / 2 + 2 && o.x < camera.largeurEcran - l / 2 - 2 && o.y < camera.hauteurEcran - h / 2 - 2 && !prises.some(b => coupe({ x: o.x, y: o.y, l, h }, b, 2))
      && !touchent.some(b => { const dx = Math.max(0, Math.abs(b.x - o.x) - l / 2), dy = Math.max(0, Math.abs(b.y - o.y) - h / 2); return dx * dx + dy * dy < loin * loin; });
    const prendre = o => { const b = { x: o.x, y: o.y, l, h }; prises.push(b); poses.push({ genre: 'marque', ...b }); return o; }; for (const o of Array.isArray(souhait) ? souhait : souhait !== null ? [souhait] : []) if (libre(o)) return prendre(o);
    for (let d = 5 * e; d < 220 * e; d += 5 * e) for (let k = 0; k < 24; k++) { const a = depuis + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU / 24, c = Math.cos(a), i = Math.sin(a), o = { x: q.x + c * (d + l / 2), y: q.y + i * (d + h / 2) }; if (libre(o)) return prendre(o); }
    return null;
  }
  const caler = (q, r, souhait = q) => calerBoite(q, 2 * r, 2 * r, souhait);
  // le fil d'une marque à ce qu'elle dit, quand elle a dû s'en écarter
  function fil(...A) { fils.push(() => tracerFil(...A)); }
  function tracerFil(q, o, r, couleur, epais = 1.5) {
    const d = Math.hypot(o.x - q.x, o.y - q.y); if (d < r + 3 * e) return; const x = o.x + (q.x - o.x) * r / d, y = o.y + (q.y - o.y) * r / d;
    ctx.setLineDash([]); for (const [w, k] of [[epais + 2.5, NOIR], [epais, couleur]]) { ctx.strokeStyle = k; ctx.lineWidth = w * e; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x, y); ctx.stroke(); }
    ctx.fillStyle = NOIR; ctx.beginPath(); ctx.arc(q.x, q.y, (epais + 2.2) * e, 0, TAU); ctx.fill(); ctx.fillStyle = couleur; ctx.beginPath(); ctx.arc(q.x, q.y, (epais + 0.7) * e, 0, TAU); ctx.fill();
  }

  // ce que désigne la phrase du bas (« ce bras », « ce pont ») : quatre coins crème autour de lui, à la couleur de la phrase
  function cadre(q) {
    const r = 12 * e, l = 6 * e; dessins.push(() => { ctx.setLineDash([]); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const [w, k] of [[5.5 * e, NOIR], [2.4 * e, '#f1ead6']]) { ctx.strokeStyle = k; ctx.lineWidth = w; ctx.beginPath(); for (const [i, j] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) ligne(ctx, q.x + i * (r - l), q.y + j * r, q.x + i * r, q.y + j * r, q.x + i * r, q.y + j * (r - l)); ctx.stroke(); } });
  }

  // ---------------------------------------------------------------- tes bras
  function bras(modele, flocons) {
    const n = vue.cheminsPoussee[PP_N], R = { n: 0, lignes: [] }; poussees(vue, R); const poussee = new Set(); for (let r = 0; r < R.n; r++) if (R.lignes[r].org === JOUEUR || R.lignes[r].org === undefined) poussee.add(R.lignes[r].epingle);
    for (const o of modele.services) {
      const q = ecran(o.x1, o.y1), haut = o.route ? SOMMET_JALON * e : SOMMET_EPINGLE, a = modele.arrets.find(k => k.numero === o.numero) ?? null;
      const nom = a !== null ? ARRETS[a.cause] : o.etat === 'attente' && !o.dabord ? 'attend' : o.dans !== null ? 'arret' : null, r = 8 * e;
      // ce qu'il a déjà pris : autant de traits autour de sa cible qu'il lui faut de cellules
      const T = /(\d+) cellules? sur (\d+)/.exec(o.garde ?? ''), pris = poussee.has(o.numero) && n > 0 ? [vue.cheminsPoussee[PP_FAITES], n] : T ? [Number(T[1]), Number(T[2])] : null;
      if (pris !== null) { const f = flocons.find(b => Math.hypot(b.x - q.x, b.y - q.y) < b.r); segments(f ? f.x : q.x, f ? f.y : q.y, f ? f.r + 4 * e : 13 * e, pris[0], pris[1]); }
      if (nom !== null) {
        // la marque, et en B son chiffre, d'un seul tenant : à droite de la tête de l'épingle, à gauche, au-dessus ; ailleurs, un fil y ramène
        const court = mode !== 'B' ? null : o.dans !== null ? `${Math.floor(o.dans / 10)} s` : a !== null && a.cause === 'plaie' && a.fin > vue.tic ? `${Math.ceil((a.fin - vue.tic) / 10)} s` : null, k = o.dans !== null ? ORANGE : OR, R0 = r + (o.dans !== null ? 7 : 4) * e, plus = court === null ? 0 : 32 * e;
        const t = { x: q.x, y: q.y - haut * 0.65 }, g = (o.route ? 20 * e : RAYON_TETE + 2 * e) + R0 + 3, w = calerBoite(t, 2 * R0 + plus, 2 * R0, [{ x: t.x + g + plus / 2, y: t.y }, { x: t.x - g - plus / 2, y: t.y }, { x: t.x, y: q.y - haut - R0 - 5 * e }]); if (w === null) continue;
        const cote = w.x >= t.x - 1 ? 1 : -1, c = { x: w.x - cote * plus / 2, y: w.y }; if (Math.hypot(c.x - t.x, c.y - t.y) > g + 4 * e) fil(t, c, r, k); pastille(nom, c.x, c.y, r, k, { part: o.dans !== null ? o.dans / 600 : null }); if (court !== null) chiffre(court, c.x + cote * (R0 + plus / 2), c.y, k);
      }
    }
  }
  function segments(x, y, r, k, n) {
    const m = Math.min(n, 16), pas = TAU / m, jeu = 0.16 * pas; ctx.save(); ctx.setLineDash([]); ctx.lineCap = 'butt';
    for (const o of tetes) if (Math.hypot(o.x - x, o.y - y) < r + 40) { ctx.beginPath(); ctx.rect(0, 0, camera.largeurEcran, camera.hauteurEcran); ctx.moveTo(o.x + RAYON_TETE + 2, o.y - TETE_EPINGLE); ctx.arc(o.x, o.y - TETE_EPINGLE, RAYON_TETE + 2, 0, TAU); ctx.clip('evenodd'); }   // jamais sur la tête d'une épingle
    for (const [l, c] of [[6 * e, NOIR], [3.2 * e, null]]) for (let q = 0; q < m; q++) { const plein = q < Math.round(k * m / n); ctx.strokeStyle = c ?? (plein ? OR : 'rgba(255, 216, 74, 0.28)'); ctx.lineWidth = l; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2 + q * pas + jeu, -Math.PI / 2 + (q + 1) * pas - jeu); ctx.stroke(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- Azur : ce qu'elle annonce, là où ça tombera
  function annoncees() {
    const R = { n: 0, lignes: [] }, L = []; epinglesRivales(vue, R);
    for (let r = 0; r < R.n; r++) { const l = R.lignes[r], nom = INTENTIONS.get(l.genre); if (nom === undefined || (nom === 'mange' && motEpingleRivale(vue, l, soucheDe(vue, l.org)) === null) || (l.decompte < 0 && nom !== 'mange' && nom !== 'mord')) continue; placeEpingleRivale(vue, l, camera.echelle, xy); const q = ecran(xy[0] - 0.5, xy[1] - 0.5); L.push({ nom, ...q, decompte: l.decompte, mot: motEpingleRivale(vue, l, soucheDe(vue, l.org)) }); }
    return L.sort((a, b) => (a.decompte < 0 ? 1e9 : a.decompte) - (b.decompte < 0 ? 1e9 : b.decompte));
  }
  function azur(L, dite) {
    for (const o of L) {
      const date = o.decompte >= 0, couleur = date ? ROUGE : BLEU, r = (date ? 11 : 8) * e, large = r * 1.28 + (date ? 7 : 3) * e, marque = { azur: true, part: date ? o.decompte / TELEGRAPHE : null, vif: date };
      if (o === dite) {   // la seule alerte écrite : sa marque et sa phrase, d'un seul tenant
        ctx.font = `700 ${Math.round(15 * e)}px system-ui, sans-serif`; const l = Math.round(ctx.measureText(insecable(o.mot)).width + 16 * e), S = []; for (let k = 1; k < 16; k++) for (const [i, j] of [[1, -1], [-1, -1], [1, 1], [-1, 1]]) S.push({ x: o.x + i * l / 2, y: o.y + j * (large + 6 * k * e) });   // la marque à l'aplomb du point, sa phrase à côté
        const w = calerBoite(o, 2 * large + l, 2 * large, S, -Math.PI / 2); if (w === null) continue;
        const c = { x: w.x + (w.x >= o.x ? -1 : 1) * l / 2, y: w.y }; fil(o, c, large - 2 * e, couleur, 2.5); const b = { x: w.x + (w.x >= o.x ? 1 : -1) * (large - 4 * e), y: w.y, l, h: 22 * e }; phrase(o.mot, null, b, true); poses.push({ genre: 'mot', texte: o.mot, ...b }); pastille(o.nom, c.x, c.y, r, couleur, marque); continue;
      }
      const w = caler(o, large); if (w === null) continue; fil(o, w, large - 2 * e, couleur, date ? 2.5 : 1.5); pastille(o.nom, w.x, w.y, r, couleur, marque);
      if (date && mode === 'B') chiffre(`${Math.ceil(o.decompte / 10)} s`, w.x + large + 14 * e, w.y, BLANC, 16);
    }
  }

  // ---------------------------------------------------------------- les mots qui restent : leur place, hors du contact, avec un trait jusqu'à ce qu'ils nomment
  function contacts() { const { proprio: P, revele: R, W, N } = vue, L = []; for (let i = 0; i < N; i++) { const o = P[i], moi = o === JOUEUR; if ((!moi && !rivale(o)) || R[i] !== 1) continue; const x = i % W; let t = false; for (let dy = -1; dy <= 1 && !t; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * W + dx; if (x + dx < 0 || x + dx >= W || j < 0 || j >= N || R[j] !== 1) continue; if (moi ? rivale(P[j]) : P[j] === JOUEUR) { t = true; break; } } if (t) L.push(ecran(x, (i - x) / W)); } return L; }
  const coupe = (a, b, m = 0) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 + m && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + m;
  function placer(texte, q, evites, C, loin, pres = 26 * e) {
    ctx.font = `700 ${Math.round(14 * e)}px system-ui, sans-serif`; const l = Math.round(ctx.measureText(insecable(texte)).width + 14 * e), h = Math.round(20 * e), c = camera.echelle, marge = (loin ? PRES + 0.5 : 1.8) * c, L = camera.largeurEcran, H = camera.hauteurEcran; let mieux = null;
    for (let r = pres; r < 420 * e; r += 8 * e) for (let k = 0; k < 24; k++) {
      const a = -Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU / 24, o = { x: Math.round(q.x + Math.cos(a) * (r + l / 2 * Math.abs(Math.cos(a)))), y: Math.round(q.y + Math.sin(a) * (r + h / 2 * Math.abs(Math.sin(a)))), l, h };
      if (o.x - l / 2 < 4 || o.x + l / 2 > L - 4 || o.y - h / 2 < 4 || o.y + h / 2 > H - 4 || evites.some(b => coupe(o, b, 3))) continue;
      if (C.some(b => { const dx = Math.max(0, Math.abs(b.x - o.x) - l / 2), dy = Math.max(0, Math.abs(b.y - o.y) - h / 2); return dx * dx + dy * dy < marge * marge; })) continue;
      mieux = o; r = Infinity; break;
    }
    return mieux;
  }
  function phrase(...A) { dessins.push(() => tracerPhrase(...A)); }
  function tracerPhrase(texte, q, o, alerte) {
    if (o === null) return; if (q !== null) { const ax = Math.max(o.x - o.l / 2, Math.min(o.x + o.l / 2, q.x)), ay = q.y > o.y ? o.y + o.h / 2 : o.y - o.h / 2;
    ctx.setLineDash([]); for (const [w, k] of [[4 * e, NOIR], [1.6 * e, alerte ? ROUGE : BLANC]]) { ctx.strokeStyle = k; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(q.x, q.y); ctx.stroke(); } }
    ctx.fillStyle = alerte ? '#ffe9e2' : 'rgba(6, 10, 4, 0.9)'; ctx.fillRect(o.x - o.l / 2, o.y - o.h / 2, o.l, o.h); if (alerte) { ctx.strokeStyle = ROUGE; ctx.lineWidth = 2 * e; ctx.strokeRect(o.x - o.l / 2, o.y - o.h / 2, o.l, o.h); }
    ctx.font = `${alerte ? 700 : 500} ${Math.round((alerte ? 15 : 14) * e)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = alerte ? '#3a0b00' : '#f2f7ea'; ctx.fillText(insecable(texte), o.x, o.y);
  }
  // ce qu'aucun mot ne couvre : les panneaux, les épingles, les flocons, les cœurs
  function reserves(s, m, d, boites) {
    const R = [...boites], coin = b => { if (b && b.l > 0) R.push({ x: b.x + b.l / 2, y: b.y + b.h / 2, l: b.l, h: b.h }); };
    for (const k of ['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie', 'lentille', 'temps', 'plus', 'moins', 'barre', 'carnetPage']) coin(d.places[k]); if (d.vraies) for (const k of ['objectif', 'menace', 'economie']) { const v = d.vraies[k]; if (v && v.h > 0) coin(v); }
    if (m.carnet) coin(m.carnet.place); if (m.bulle) coin(m.bulle);
    for (const q of s.epingles) R.push({ x: q.x, y: q.y - TETE_EPINGLE / 2, l: 2 * RAYON_TETE + 4 * e, h: SOMMET_EPINGLE + 4 * e }); for (const q of s.ordres?.jalons ?? []) R.push({ x: q.x, y: q.y - SOMMET_JALON * e / 2, l: 40 * e, h: SOMMET_JALON * e + 16 * e });
    for (const f of s.flocons ?? []) R.push({ x: f.x, y: f.y, l: 2 * f.r, h: 2 * f.r }); for (const c of s.coeurs ?? []) R.push({ x: c.x, y: c.y, l: 2 * c.r + 10, h: 2 * c.r + 10 }); if (s.azur) R.push({ x: s.azur.x, y: s.azur.y, l: 1.4 * s.azur.r, h: 1.4 * s.azur.r });
    return R;
  }

  // C : les phrases d'aujourd'hui, trois au plus, une par sujet ; une seule près du contact, jamais dessus
  const FORCE = { intention: 100, tombe: 80, rupture: 72, saut: 70, coeur: 62, faim: 60, usure: 50, trou: 45, paree: 44, reste: 30, mange: 28, azur: 20, service: 12, poussee: 11, objectif: 10, site: 8, vide: 1 };
  function budget(s, m, d) {
    const C = contacts(), R = reserves(s, m, d, []), vus = new Set(), dites = []; let n = m.bulle ? 1 : 0, pres = 0;
    const L = retires.filter(q => !/^\d+$/.test(q.texte)).sort((a, b) => FORCE[b.genre] + (b.alerte ? 5 : 0) - FORCE[a.genre] - (a.alerte ? 5 : 0) || (a.dans ?? 0) - (b.dans ?? 0));
    for (const q of L) {
      if (n >= 3) break; if (vus.has(q.genre) || q.genre === 'vide' || (q.genre === 'reste' && vus.has('tombe') && L.some(o => o.genre === 'tombe' && /reste/.test(o.texte)))) continue;
      const proche = C.some(b => Math.hypot(b.x - q.ax, b.y - q.ay) < PRES * camera.echelle), o = placer(q.texte, { x: q.ax, y: q.ay }, R, C, pres > 0 || !proche); if (o === null) continue;
      vus.add(q.genre); n++; if (proche && pres === 0) pres++; R.push(o); dites.push([q, o]); poses.push({ genre: 'mot', texte: q.texte, ...o });
    }
    for (const [q, o] of dites) phrase('', { x: q.ax, y: q.ay }, o, q.genre === 'intention'); for (const [q, o] of dites) phrase(q.texte, null, o, q.genre === 'intention');
  }

  return {
    toile,
    /** Ce que la dernière image a posé, et la part de la zone de contact (élargie d'une cellule) sous ses mots, puis sous ses marques. */
    releve() {
      if (mode === '') return null; const { W, N, proprio: P, revele: R } = vue, Z = new Set(), c = camera.echelle; for (let i = 0; i < N; i++) { const o = P[i], moi = o === JOUEUR; if ((!moi && !rivale(o)) || R[i] !== 1) continue; const x = i % W; let t = false; for (let k = 0; k < 8; k++) { const [dx, dy] = D8[k], j = i + dy * W + dx; if (x + dx >= 0 && x + dx < W && j >= 0 && j < N && R[j] === 1 && (moi ? rivale(P[j]) : P[j] === JOUEUR)) t = true; } if (t) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) Z.add(i + dy * W + dx); }
      const part = g => { const L = poses.filter(b => b.genre === g); let n = 0, k = 0; for (const i of Z) { const x = i % W, q = ecran(x, (i - x) / W); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { n++; const u = q.x + a * c / 3, v = q.y + b * c / 3; if (L.some(o => Math.abs(o.x - u) < o.l / 2 && Math.abs(o.y - v) < o.h / 2)) k++; } } return n ? Math.round(100 * k / n) : 0; };
      return { mode, avant: retires.map(q => q.texte), mots: poses.filter(b => b.genre === 'mot').map(b => b.texte), marques: poses.filter(b => b.genre === 'marque').length, couvertMots: part('mot'), couvertMarques: part('marque') };
    },
    choisir(g) { mode = g === 'A' || g === 'B' || g === 'C' ? g : ''; }, actif: () => mode !== '',
    /** Entre la scène et son tracé : les mots de la toile s'en vont ; C les garde pour en écrire trois. */
    depouiller(s, h) {
      retires = []; gris = []; if (mode === '') return; const g = (genre, texte, o, ax, ay, plus = {}) => { if (texte) retires.push({ genre, texte: texte.replace(/\u00a0/g, ' '), ax, ay, ...plus }); };
      if (s.ressenti) { for (const q of s.ressenti.etiquettes) g(q.genre, q.texte, q, q.ax, q.ay, { alerte: q.alerte }); s.ressenti.etiquettes.length = 0; gris = s.ressenti.restes.slice(); if (mode !== 'C') s.ressenti.restes.length = 0; }
      if (s.azur && !s.azur.etiquette.cachee) { g('azur', s.azur.texte, null, s.azur.x, s.azur.y); s.azur.etiquette.cachee = true; }
      if (s.objectif && s.objectif.etiquette && !s.objectif.etiquette.cachee) { g('objectif', s.objectif.texte, null, s.objectif.x, s.objectif.y); s.objectif.etiquette.cachee = true; }
      if (s.fleche && s.fleche.texte !== '') { g('coeur', s.fleche.texte, null, s.fleche.x0 ?? s.fleche.x, s.fleche.y0 ?? s.fleche.y); s.fleche.texte = ''; }
      for (const f of s.flocons ?? []) if (f.mot !== null) { g('vide', f.mot, null, f.x, f.y); f.mot = null; } if (Array.isArray(s.vides)) s.vides.length = 0;
      // une bulle ne se pose plus sur la carte : sa phrase va à la ligne du bas, et son bouton reste allumé dans la barre
      propose = null; vise = null; if (mode !== 'C' && h.bulle) { if (h.bulle.ancre && h.bulle.ancre.genre === 'monde') vise = { x: h.bulle.ancre.x, y: h.bulle.ancre.y }; propose = h.bulle.ordre ?? null; h.ligne = { texte: h.bulle.texte, voix: 'conseil', fin: 0 }; h.placeLigne = null; h.bulle = null; }
      h.emergences = [];
    },
    /** Après le modèle du HUD : la case de la barre que proposait la bulle. */
    habiller(m) { if (propose !== null) m.propose = propose; },
    /** Après les deux toiles : les marques, puis les mots qui restent. */
    tracer({ vue: v, camera: cam, d, m, s, modele, densite }) {
      const w = Math.round(cam.largeurEcran * densite), h = Math.round(cam.hauteurEcran * densite); if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; }
      ctx = toile.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h); if (mode === '') return; ctx.setTransform(densite, 0, 0, densite, 0, 0); fils = []; poses = []; dessins = []; vue = v; camera = cam; e = d.e; tetes = s.epingles;
      const L = annoncees();
      if (mode === 'C') {
        for (const o of L) if (o.mot !== null) retires.push({ genre: o.nom === 'mange' ? 'mange' : 'intention', texte: o.mot, ax: o.x, ay: o.y, dans: o.decompte });
        const R = { n: 0, lignes: [] }, q = { x: 0, y: 0, texte: '' }; poussees(vue, R); for (let r = 0; r < R.n; r++) if (motPoussee(vue, camera, e, R.lignes[r], q)) retires.push({ genre: 'poussee', texte: q.texte, ax: q.x, ay: q.y });
        budget(s, m, d); finir(); return;
      }
      const { mieux, azur: sienne } = front(); prises = reserves(s, m, d, []); touchent = contacts();
      /* une seule alerte écrite (B), la plus proche dans le temps à laquelle on peut répondre */ const dite = L.find(o => o.decompte >= 0 && o.mot !== null) ?? null; azur(L.filter(o => o.decompte >= 0), mode === 'B' ? dite : null); chute(mieux, OR, false); chute(sienne, BLEU, true);
      // ton cœur : la goutte vide à côté de lui quand il a faim ou qu'il marche ; le second, un cœur creux
      const faim = (q, nom, n = null) => { const w = caler(q, 10 * e, { x: q.x + 15 * e, y: q.y - 15 * e }); if (w === null) return; fil(q, w, 8 * e, OR); pastille(nom, w.x, w.y, 8 * e, OR); if (n !== null && mode === 'B') chiffre(n, w.x + 18 * e, w.y, OR); };
      for (const o of modele.coeurs) { const second = /[Ss]econd/.test(o.texte); faim(ecran(o.x, o.y), second ? 'coeurVide' : 'attend', second ? '2' : null); }
      if ((retires.some(o => o.genre === 'coeur') || (s.fleche && s.fleche.trait && !s.fleche.repu)) && !modele.coeurs.some(o => !/[Ss]econd/.test(o.texte)) && s.coeurs.length > 0) faim(s.coeurs[0], 'attend');
      bras(modele, s.flocons ?? []);
      for (const q of gris) { const w = caler(q, 14 * e); if (w !== null) { fil(q, w, 11 * e, GRIS); pastille('brise', w.x, w.y, 9 * e, GRIS, { azur: true }); } }
      for (const o of modele.parees) if (/parée/.test(o.texte)) { const q = ecran(o.x, o.y), w = caler(q, 12 * e); if (w !== null) { fil(q, w, 9 * e, OR); pastille('pare', w.x, w.y, 9 * e, OR); } }
      azur(L.filter(o => o.decompte < 0), null);
      if (vise !== null) cadre(ecran(vise.x, vise.y));
      if (s.azur) {   // son cœur : le signe est serti sur l'anneau bleu, du côté où l'on ne se bat pas
        const a = s.azur; let mieux = null, loin = -1; for (let k = 0; k < 12; k++) { const t = -Math.PI / 2 + k * TAU / 12, o = { x: a.x + a.r * Math.cos(t), y: a.y + a.r * Math.sin(t) }, d = Math.min(200, ...touchent.map(b => Math.hypot(b.x - o.x, b.y - o.y)), ...prises.map(b => 6 * Math.max(0, Math.abs(b.x - o.x) - b.l / 2, Math.abs(b.y - o.y) - b.h / 2))) - k * 0.01; if (d > loin) { loin = d; mieux = o; } }
        dessins.push(() => { ctx.fillStyle = NOIR; ctx.beginPath(); ctx.arc(mieux.x, mieux.y, 9.5 * e, 0, TAU); ctx.fill(); signe(a.repere ? 'coeurVide' : 'coeur', mieux.x, mieux.y, 6.5 * e, BLEU); });
      }
      finir();
    },
  };
}
