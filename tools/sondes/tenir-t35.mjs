// PLASMODE v2 — lot T3-5, décision 254 (c) : au Dédale, un Tenir prend-il le sucre du cœur sous [Garde Forte], et combien ? L'heure « Sorti dans » est-elle juste ? (docs/v2/s1/lot-t3-5.md)
//
//   nice -n 19 node tools/sondes/tenir-t35.mjs <a-b> [--joueurs route,tenir2,…] [--jumeaux [--nomme] | --conseil | --lever]
//   node tools/sondes/tenir-t35.mjs --resume <relevé.jsonl>
//
// « La route » (tools/automates/la-route.mjs) joue le lieu livré ; un joueur neuf de T3-3 y ajoutait deux Tenir sur les flocons de sa route, et les laissait. JOUEURS : combien de Tenir, la Garde, et quand il la
// choisit. Une ligne par partie : etat, tic, `pas` (les tics des pas du premier cœur), `serie`, une ligne par pouls (SERIE), et `heure` ([tic, secondes dites]) à chaque pouls où elle se dit. `--jumeaux` : au premier
// pouls où sa Garde est Forte, ses Routes et ses Appels finis, et un Tenir servi, la même partie est rejouée sans ses Tenir à partir de là (`jumeau` : ses pas, son tic, ses cellules dix pouls plus tard) ; `--nomme` : au premier pouls où le cœur est lent et un Tenir seul servi, à toute Garde.
// `--conseil` : là où l'écran conseille [Garde Forte], quatre pouls au plus par partie, la même partie est rejouée avec elle : ses pas des dix pouls suivants, avec et sans.
// `--lever` (décision 259 b) : là où l'écran nomme un Tenir, quatre pouls au plus par partie, la même partie est rejouée ses Tenir levés : ce que le geste donne, à toute Garde.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { REGLAGES } from '../../src/logique/parametres.js';
import { creerSortie } from '../../src/interface/reperes.js';
import { ALLURES } from '../../src/interface/allure.js';
import { gardeForte } from '../../src/interface/hud.js';
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, OR_ORDRE, OR_SERVIE, OR_LARGEUR, TYPES_EPINGLE, VIDE, CO_TRESOR, BI_REVENU, BI_ENTRETIEN, BI_PERTES, BI_SURPLUS, TB_APERCU_GARDE } from '../../src/interface/lecteur-trame.js';
import { creerLaRoute } from '../automates/la-route.mjs';
import { lieuDedale } from '../verif-dedale.mjs';
import { partieEcranActe2 } from '../verifier-ecran.mjs';

const POULS = 60, FORTE = REGLAGES.garde[0], FAIBLE = REGLAGES.garde[2];
/** `tenir` : au plus tant de Tenir, chacun sur un flocon que son corps touche, sauf celui du départ ; `garde` et `auBout` : ceux de creerLaRoute ; `au` : il choisit [Garde Forte] à ce tic. */
export const JOUEURS = Object.freeze({
  route: {}, forte: { garde: FORTE }, faible: { garde: FAIBLE }, puis: { garde: FORTE, auBout: true },
  tenir1: { tenir: 1 }, tenir2: { tenir: 2 }, forteTenir1: { tenir: 1, garde: FORTE }, forteTenir2: { tenir: 2, garde: FORTE }, puisTenir1: { tenir: 1, garde: FORTE, auBout: true }, puisTenir2: { tenir: 2, garde: FORTE, auBout: true },
  tardTenir2: { tenir: 2, au: 4300 }, tard: { au: 4300 },
});
/** Une ligne de `serie` : le tic, les pas dits, le Trésor en dixièmes de S, ses cellules, Revenu, Entretien, Pertes, surplus, sa Garde est Forte, les pointes servies à ses Tenir, à ses Routes et Appels, l'allure dite, l'heure dite (− 1 : tue), ses pas faits, tout le chemin tenu, et ce que le panneau Pouls promet au cœur sous chaque Garde (S par pouls : Forte, Moyenne). */
export const SERIE = Object.freeze({ tic: 0, pas: 1, tresor: 2, cellules: 3, revenu: 4, entretien: 5, pertes: 6, surplus: 7, forte: 8, tenir: 9, bras: 10, allure: 11, dans: 12, faits: 13, tenu: 14, apForte: 15, apMoyenne: 16 });

/**
 * L'heure que l'écran disait avant T3-5 (« Sorti dans 1 min 20 », décision 243, retirée par la décision 254 c, 3) : `heure(tic, sortie, pas)`, à chaque trame, `sortie` celle de creerSortie et `pas` les tics des pas faits ; les
 * secondes d'ici à la sortie au rythme des trois derniers pouls, relues une fois par pouls, quand ton corps tient tout son chemin depuis cinq pouls et qu'il court depuis un pouls, ou que son Trésor est vide ; − 1 : tue. Un Tenir qui prend le sucre se disait « Trésor vide », ou, dix pouls durant, « ton bras est arrivé ».
 */
export function creerHeure() {
  let tenuDe = -1, courtDe = -1, bras = -1, couru = -1, pouls = -1, dans = -1;
  return (tic, q, pas) => {
    if (!q.tenu || q.allure === ALLURES.rien) { tenuDe = -1; dans = -1; } else if (tenuDe < 0) tenuDe = tic;
    if (q.allure !== ALLURES.court && q.allure !== ALLURES.vite) courtDe = -1; else { couru = tic; if (courtDe < 0) courtDe = tic; }
    if (q.allure === ALLURES.bras) bras = tic;
    if (Math.floor(tic / POULS) === pouls) return dans; pouls = Math.floor(tic / POULS);
    const vide = q.allure === ALLURES.vide || ((q.allure === ALLURES.tenir || q.allure === ALLURES.tenirs) && !(bras > couru && tic - bras <= 10 * POULS)), n = tenuDe >= 0 && tic - tenuDe >= 5 * POULS && (courtDe >= 0 ? tic - courtDe >= POULS : vide) ? entre(pas, tic - 3 * POULS, tic) : 0;
    dans = n > 0 && q.pas > 0 ? Math.round(q.pas * 3 * POULS / (10 * n)) : -1; return dans;
  };
}

/** Une partie de `joueur` : sa ligne. `sans` : à ce tic, il lève ses Tenir et n'en pose plus ; `forteA` : à ce tic, il choisit [Garde Forte]. */
export function jouer(graine, joueur, { sans = null, forteA = null, duree = null, lieu = lieuDedale(), detail = false } = {}) {
  const J = JOUEURS[joueur], S = creerSortie(lieu.objectif.zone), heure = creerHeure(), route = creerLaRoute({ regard: 60, garde: J.garde ?? null, auBout: J.auBout === true }), o = { joueur, graine, sans, etat: null, tic: null, pas: [], serie: [], heure: [] };
  let P = null, x = -1, y = -1;
  const decider = (e, sortie) => {
    route(e, sortie); const tenus = e.epingles.filter(p => p.type === 'tenir');
    if (forteA !== null && e.tic >= forteA && Math.abs(e.apercus.reglages.phiCoeur - FORTE) > 1e-3) sortie.push({ type: 'regler', parametre: 'garde', valeur: FORTE });
    if (J.au !== undefined && e.tic >= J.au && e.apercus.verrou <= e.tic && Math.abs(e.apercus.reglages.phiCoeur - FORTE) > 1e-3) sortie.push({ type: 'regler', parametre: 'garde', valeur: FORTE });
    if (sans !== null && e.tic >= sans) { for (const p of tenus) sortie.push({ type: 'rappeler', epingle: p.numero }); return sortie.length; }
    if ((J.tenir ?? 0) > tenus.length && e.jetons.libres > 0 && !sortie.some(c => c.type === 'appeler')) {
      const C = e.carte, f = e.flocons.filter(q => q.numero !== 0 && q.reste > 40 && !e.epingles.some(p => p.x === q.x && p.y === q.y) && autour(C, q)).sort((a, b) => b.reste - a.reste)[0];
      if (f !== undefined) sortie.push({ type: 'appeler', ordre: 'tenir', typeAppel: 'gisement', x: f.x, y: f.y });
    }
    return sortie.length;
  };
  const p = partieEcranActe2({ source: lieu, graine, decider, duree,
    suivre(Q, ev) { P = Q; for (const e of ev) if (e.type === 'coeurDeplace' && e.org === 1 && (e.coeur ?? 0) === 0) o.pas.push(mondeDe(Q).tic); },
    suivreTrame(vue) {
      const q = S.lire(vue), m = mondeDe(P), h = m.organismes[1]?.etat.coeurs[0]; if (q === null || !h) return; const dans = heure(vue.tic, q, o.pas); if (vue.tic % POULS !== 0) return;
      let tenir = 0, bras = 0; for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE) { const t = vue.ordres[r * OR_LARGEUR + OR_ORDRE], s = Math.max(0, vue.ordres[r * OR_LARGEUR + OR_SERVIE]); if (t === TYPES_EPINGLE.tenir) tenir += s; else bras += s; }
      const B = vue.bilan, n = k => Math.round(10 * B[k]) / 10; x = h.cellule; y = m.organismes[1].n;
      o.serie.push([vue.tic, q.pas, Math.round(10 * vue.coeurs[CO_TRESOR]), y, n(BI_REVENU), n(BI_ENTRETIEN), n(BI_PERTES), n(BI_SURPLUS), gardeForte(vue) ? 1 : 0, tenir, bras, q.allure, dans, o.pas.length, q.tenu ? 1 : 0, n1(vue.tableauBord[TB_APERCU_GARDE]), n1(vue.tableauBord[TB_APERCU_GARDE + 1])]); if (dans >= 0) o.heure.push([vue.tic, dans]);
    } });
  o.etat = p.gagne ? 'gagne' : p.issue.etat; o.tic = p.ticGagne ?? p.issue.tic ?? duree; if (detail) o.fin = { cellule: x, n: y }; return o;
}
// son corps touche-t-il le flocon `q` (une de ses cellules à deux pas de lui) ?
function autour(C, q) { for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (C.proprio[(q.y + v) * C.W + q.x + u] === 1) return true; return false; }

/** Le premier pouls où un Tenir est servi, ses Routes et ses Appels finis, le cœur en route ; sous [Garde Forte] seulement si `forte`. */
export const croisee = (o, forte = true) => o.serie.find(s => (!forte || s[SERIE.forte] === 1) && s[SERIE.tenir] > 0 && s[SERIE.bras] === 0 && s[SERIE.allure] > 0 && s[SERIE.pas] > 12)?.[0] ?? null;
/** Le premier pouls où l'écran nommera Tenir : le cœur est lent, un Tenir est servi, aucun autre bras ne pousse ; à toute Garde. */
export const nomme = o => o.serie.find(s => s[SERIE.tenir] > 0 && s[SERIE.bras] === 0 && [2, 3, 9, 10].includes(s[SERIE.allure]) && s[SERIE.pas] > 12)?.[0] ?? null;
const n1 = x => Math.round(10 * x) / 10;
const entre = (T, a, b) => T.filter(t => t > a && t <= b).length;

const centile = (v, q) => { const s = [...v].sort((a, b) => a - b); return s.length === 0 ? null : s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
/** Les pouls où l'écran conseille [Garde Forte] (hud.js, conseilSortie) : son bras prend le sucre, ou tout le chemin est tenu et le cœur va moins d'un pas par seconde ; quatre au plus, étalés. */
export function conseils(o, n = 4) {
  const S = o.serie.filter(s => s[SERIE.forte] === 0 && s[SERIE.pas] > 6 && (s[SERIE.allure] === 1 || (s[SERIE.tenu] === 1 && [2, 3, 4, 9, 10].includes(s[SERIE.allure]))));
  return S.length <= n ? S : Array.from({ length: n }, (_, k) => S[Math.floor((k + 0.5) * S.length / n)]);
}
/** Les pouls où l'écran nomme un Tenir (allures 9 et 10), quatre au plus, étalés. */
export function nommes(o, n = 4) {
  const S = o.serie.filter(s => s[SERIE.pas] > 6 && (s[SERIE.allure] === ALLURES.tenir || s[SERIE.allure] === ALLURES.tenirs));
  return S.length <= n ? S : Array.from({ length: n }, (_, k) => S[Math.floor((k + 0.5) * S.length / n)]);
}
/** Ce que [Garde Forte] (`lever` : ses Tenir levés) change au conseil `s` : les pas de chacun des dix pouls suivants, sans elle (`sans`) et avec (`avec`). */
function essayer(graine, joueur, o, s, lever = false) {
  const de = s[SERIE.tic], t = jouer(graine, joueur, { ...(lever ? { sans: de } : { forteA: de }), duree: de + 660 }), pouls = T => Array.from({ length: 10 }, (_, k) => entre(T, de + 60 * k, de + 60 * (k + 1)));
  const k = o.serie.indexOf(s);
  return { joueur, graine, de, ligne: s, ...(lever ? { avantLignes: o.serie.slice(Math.max(0, k - 2), k + 1) } : {}), promesses: o.serie.slice(Math.max(0, k - 2), k + 1).map(q => q[SERIE.apForte]), avant: entre(o.pas, de - 60, de), avant3: entre(o.pas, de - 180, de), sans: pouls(o.pas), avec: pouls(t.pas), fin: [o.tic, t.etat === 'gagne' ? t.tic : null], ligneApres: t.serie.find(q => q[0] === de + 180) ?? null };
}

/** Le résumé, par joueur : parties, gagnées, tic médian. `jumeaux` : ses pas en cinq et dix pouls, avec et sans ses Tenir. `heure` : combien de lectures, la part juste à 30 % près, et par secondes qui restaient. */
export function resumer(T) {
  const R = {};
  for (const j of new Set(T.filter(t => t.sans === null).map(t => t.joueur))) {
    const L = T.filter(t => t.joueur === j && t.sans === null), G = L.filter(t => t.etat === 'gagne'), H = G.flatMap(t => t.heure.map(([q, s]) => [s, (t.tic - q) / 10])), juste = h => h.filter(([s, v]) => Math.abs(s - v) <= 0.3 * v).length, tranche = (a, b) => { const h = H.filter(([, v]) => v >= a && v < b); return [juste(h), h.length]; };
    R[j] = { parties: L.length, gagnees: G.length, tic: centile(G.map(t => t.tic), 0.5), heure: { lues: H.length, justes: H.length === 0 ? null : Math.round(1000 * juste(H) / H.length) / 10, a20: tranche(0, 20), a60: tranche(20, 60), a120: tranche(60, 120), plus: tranche(120, 1e9), muettes: L.filter(t => t.heure.length === 0).length } };
    const D = L.filter(t => t.jumeau); if (D.length > 0) R[j].jumeaux = { parties: D.length, cinq: [centile(D.map(t => entre(t.pas, t.jumeau.de, t.jumeau.de + 300)), 0.5), centile(D.map(t => entre(t.jumeau.pas, t.jumeau.de, t.jumeau.de + 300)), 0.5)], dix: [centile(D.map(t => entre(t.pas, t.jumeau.de, t.jumeau.de + 600)), 0.5), centile(D.map(t => entre(t.jumeau.pas, t.jumeau.de, t.jumeau.de + 600)), 0.5)],
      plusVite: D.filter(t => entre(t.jumeau.pas, t.jumeau.de, t.jumeau.de + 600) > entre(t.pas, t.jumeau.de, t.jumeau.de + 600)).length, moinsVite: D.filter(t => entre(t.jumeau.pas, t.jumeau.de, t.jumeau.de + 600) < entre(t.pas, t.jumeau.de, t.jumeau.de + 600)).length, gagnees: [D.filter(t => t.etat === 'gagne').length, D.filter(t => t.jumeau.etat === 'gagne').length], tic: centile(D.filter(t => t.etat === 'gagne' && t.jumeau.etat === 'gagne').map(t => t.jumeau.tic - t.tic), 0.5) };
  }
  return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--resume') { console.log(JSON.stringify(resumer(readFileSync(process.argv[3], 'utf8').trim().split('\n').map(l => JSON.parse(l))), null, 1)); process.exit(0); }
  const Q = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(Q[0] ?? ''), k = Q.indexOf('--joueurs'), joueurs = (k < 0 ? 'route' : Q[k + 1]).split(',');
  if (g === null || joueurs.some(j => !Object.hasOwn(JOUEURS, j))) { console.error('usage : node tools/sondes/tenir-t35.mjs <a-b> [--joueurs route,tenir2] [--jumeaux [--nomme] | --conseil | --lever]'); process.exit(2); }
  for (let n = Number(g[1]); n <= Number(g[2]); n++) for (const j of joueurs) {
    const o = jouer(n, j); if (Q.includes('--conseil')) { for (const s of conseils(o)) console.log(JSON.stringify(essayer(n, j, o, s))); continue; }
    if (Q.includes('--lever')) { for (const s of nommes(o)) console.log(JSON.stringify(essayer(n, j, o, s, true))); continue; }
    if (Q.includes('--jumeaux')) { const de = Q.includes('--nomme') ? nomme(o) : croisee(o); if (de !== null) { const t = jouer(n, j, { sans: de }); o.jumeau = { de, etat: t.etat, tic: t.tic, pas: t.pas.filter(q => q > de), cellules: t.serie.find(s => s[0] === de + 600)?.[3] ?? null }; } }
    console.log(JSON.stringify(o));
  }
}
