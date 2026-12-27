// PLASMODE v2 — parer une coupe annoncée (décision 215 d du cahier du J3, § 0.97, lot T2b-9). La trame montre l'annonce sur la cellule de la rivale qui la porte et le dit par une cible
// négative (champ 24) : tranchée, la coupe tombe (rivales/rivale.js, suivreAnnonces). Ici, le trait de Lame que donne un toucher sur les ciseaux, ou ce qui l'empêche (parade) : le contrôle le
// joue, la feuille, la carte et la ligne du bas en lisent la même réponse ; et ce que l'écran en dit dès l'annonce (creerParades). Des lectures de la trame seule.
import { JOUEUR, IA_ORG, IA_GENRE, IA_X, IA_Y, IA_CIBLE, IA_T_EFFET, IA_LARGEUR, IA_LIGNES, GENRES_INTENTION, JE_LIBRES, RAISONS, SC_ORG, SC_ETAT, SC_X, SC_Y, SC_LARGEUR, SC_LIGNES, ETATS_SECOND } from './lecteur-trame.js';
import { segmentCoupe, refusCoupe, traitALaPortee } from './offre.js';
import { coeurAzur } from './vue-ecran.js';
import { motParade } from './textes/parades.js';
import { REFUS_ECRAN, ligneParade } from './textes/ressenti.js';

/** Le rayon de la Lame (parametres.js, rayonCoupe), et jusqu'où l'on cherche ton corps autour de la cellule à trancher. */
const RAYON = 1.5, AUTOUR = 8;
/** De combien le trait dépasse la cellule visée quand il part de ton corps. */
const AU_DELA = 2;
/** Les inclinaisons essayées, en seizièmes de tour, de la plus droite en travers de son bras à la plus couchée. */
const INCLINAISONS = Object.freeze([0, 1, -1, 2, -2, 3, -3, 4]);

/** La coupe annoncée contre toi qui se tranche : { org, x, y, tEffet }, ou null. */
export function coupeAnnoncee(vue) {
  const T = vue.intentionsAutres;
  if (T !== undefined) for (let b = 0; b < IA_LIGNES * IA_LARGEUR; b += IA_LARGEUR) if (seTranche(T[b + IA_GENRE], T[b + IA_CIBLE])) return { org: T[b + IA_ORG], x: T[b + IA_X], y: T[b + IA_Y], tEffet: T[b + IA_T_EFFET] };
  return null;
}
/** Une annonce de ce `genre` et de cette `cible` (champ 24) est-elle une coupe contre toi, portée par la cellule où elle se montre ? */
export const seTranche = (genre, cible) => genre === GENRES_INTENTION.coupeEtrangere && cible === -JOUEUR;

const dedans = (vue, x, y) => x >= 1 && y >= 1 && x < vue.W - 1 && y < vue.H - 1;
const projection = (c, x, y) => { const u = c.x1 - c.x0, w = c.y1 - c.y0, t = Math.max(0, Math.min(1, ((x - c.x0) * u + (y - c.y0) * w) / (u * u + w * w || 1))); return { t, d: Math.hypot(x - c.x0 - t * u, y - c.y0 - t * w) }; };
// un cœur d'elle arrête la Lame avant la cellule visée : le vrai (champ 51), ou celui d'une part coupée de lui, une fois né (champ 58) ; un trait lu dans l'autre sens peut la prendre
function arretee(vue, c, org, x, y) {
  const t = projection(c, x, y).t, arrete = (u, v) => { const p = projection(c, u, v); return p.d <= RAYON && p.t <= t; }, h = coeurAzur(vue), S = vue.seconds;
  if (h >= 0 && vue.proprio[h] === org && arrete(h % vue.W, Math.floor(h / vue.W))) return true;
  if (S !== undefined) for (let b = 0; b < SC_LIGNES * SC_LARGEUR; b += SC_LARGEUR) if (S[b + SC_ORG] === org && S[b + SC_ETAT] >= ETATS_SECOND.ne && arrete(S[b + SC_X], S[b + SC_Y])) return true;
  return false;
}
const retourne = c => ({ ...c, x0: c.x1, y0: c.y1, x1: c.x0, y1: c.y0 });
/** Ta cellule la plus proche de (x, y), à AUTOUR cellules au plus ; null sans aucune. */
function mienne(vue, x, y) {
  let r = null, d = AUTOUR * AUTOUR + 1;
  for (let v = Math.max(0, y - AUTOUR); v <= Math.min(vue.H - 1, y + AUTOUR); v++) for (let u = Math.max(0, x - AUTOUR); u <= Math.min(vue.W - 1, x + AUTOUR); u++) {
    const e = (u - x) * (u - x) + (v - y) * (v - y); if (e < d && vue.proprio[v * vue.W + u] === JOUEUR) { d = e; r = { x: u, y: v }; }
  }
  return r;
}
/**
 * Le toucher sur les ciseaux de la cellule (x, y) de `org` : `{ commande, raison }`. `commande` : le trait de Lame qui la tranche, quatre cellules de long, en travers de la ligne qui va d'elle à ton
 * corps, ou l'inclinaison la plus proche que la portée accepte ; sinon un trait qui part de ton corps, à travers elle ; null si rien ne la prend. `raison` : 0, elle part ; aucunJeton ; sinon ce
 * qui l'arrête : hors de portée (ou la Morsure qui n'a pas encore pris, offre.js), ou son cœur.
 */
export function parade(vue, org, x, y) {
  const m = mienne(vue, x, y), a = m === null ? 0 : Math.atan2(y - m.y, x - m.x), libre = vue.jetons[JE_LIBRES] > 0 ? 0 : RAISONS.aucunJeton;
  let raison = RAISONS.horsTerritoire;
  const essayer = c => {
    if (!dedans(vue, c.x0, c.y0) || !dedans(vue, c.x1, c.y1)) return null;
    // (décision 224 a, c) la Lame s'arrête où s'arrête sa portée : la part qui coupe doit prendre la cellule des ciseaux, et c'est elle qu'un cœur arrête
    for (const q of [c, retourne(c)]) {
      const r = refusCoupe(vue, q, x, y);
      if (r !== 0 && r !== RAISONS.aucunJeton) { if (raison === RAISONS.horsTerritoire && r !== REFUS_ECRAN.courte) raison = r; continue; }
      if (!arretee(vue, traitALaPortee(vue, q), org, x, y)) return { commande: q, raison: libre };
      raison = RAISONS.coeur;
    }
    return null;
  };
  for (const k of INCLINAISONS) { const t = a + Math.PI / 2 + k * Math.PI / 8, r = essayer(segmentCoupe(x, y, Math.cos(t), Math.sin(t), org)); if (r !== null) return r; }
  if (m !== null) {
    const x1 = Math.round(x + AU_DELA * Math.cos(a)), y1 = Math.round(y + AU_DELA * Math.sin(a)), loin = dedans(vue, x1, y1), r = essayer({ type: 'couper', x0: m.x, y0: m.y, x1: loin ? x1 : x, y1: loin ? y1 : y, cible: org });
    if (r !== null) return r;
  }
  return { commande: null, raison };
}

/**
 * Ce que l'écran dit d'une coupe annoncée tant qu'elle court (décision 219 f : devant elle, dix-huit réponses de lecteurs sur trente-deux envoyaient un Appel, aucune ne pensait à la Lame).
 * `trame(vue, souche, tenue)` à chaque trame neuve ; `dits` : le mot de la carte, aux ciseaux, `[{ x, y, texte, court, alerte }]` ; `lignes` : celles que la trame a fait naître pour la ligne du bas.
 * Le geste se dit jusqu'à ta première parade (`paree()`) ; ce qui l'empêche, à chaque annonce ; une même réponse, une fois par annonce.
 */
export function creerParades() {
  const dits = [], lignes = [], deja = new Set(); let sue = false, cle = '', reponse = -1;
  return {
    dits, lignes,
    paree() { sue = true; },
    oublier() { sue = false; cle = ''; reponse = -1; deja.clear(); dits.length = 0; lignes.length = 0; },
    trame(vue, soucheDe) {
      dits.length = lignes.length = 0;
      const c = coupeAnnoncee(vue); if (c === null) { cle = ''; reponse = -1; return; }
      const ici = `${c.org} ${c.tEffet}`, raison = parade(vue, c.org, c.x, c.y).raison;
      if (ici !== cle) { cle = ici; deja.clear(); }
      reponse = raison; if (raison === 0 && sue) return;
      const mot = motParade(raison); dits.push({ x: c.x, y: c.y, texte: mot.texte, court: mot.court, alerte: raison !== 0 });
      // (199 a, 3) la ligne ne reste que tant qu'elle dit vrai ; elle n'attend pas son tour : l'annonce dure six secondes, comme une ligne
      if (!deja.has(raison)) { deja.add(raison); lignes.push({ cle: 'coupe', texte: ligneParade(raison, soucheDe(vue, c.org)), presse: true, tient: () => cle === ici && reponse === raison }); }
    },
  };
}
