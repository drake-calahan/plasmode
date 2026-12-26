// Décision 190 (c) du J3 (cahier, § 0.72) : une bulle couvre-t-elle un compte à rebours de l'adversaire ? Le sixième joueur neuf a vu « Ce bras s'amincit : tiens-le »
// posée sur « Poussée d'Azur dans 2 s ». La partie est jouée par l'automate à l'écran (partieEcranJ2) ; à chaque trame, la page est refaite sans navigateur, comme
// principal.js la fait : le ressenti, les premières rencontres, les propositions, la toile (lentilles.js), puis le modèle du HUD, qui pose la bulle. Le joueur est
// supposé au repos et ne ferme rien : c'est la borne haute des bulles montrées.
//
//   nice -n 19 node tools/sondes/bulles-190.mjs [--lieux contact,detour] [--graines 1-10] [--tailles 1400x966,823x707,390x844] [--copie <arbre>] [--detail] [--json]
//
//   --copie : l'arbre dont l'écran est jugé (par défaut celui-ci) ; la partie est jouée par cet arbre-ci, dont la logique est la même.
// Critère 190-3, Premier contact, graines 1 à 10, aux trois tailles : `couvertes`, les images où la bulle couvre une étiquette datée d'une rivale (« Coupe d'Azur dans
// 6 s ») ou la plaque d'un scalpel (« Scalpel 2:59 »), aucune. `images` : celles où une bulle est montrée ; `datees` : celles où une étiquette datée l'est aussi.
import { fileURLToPath, pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';

export const TAILLES = Object.freeze([[1400, 966], [823, 707], [390, 844]].map(Object.freeze));
const ICI = new URL('../../', import.meta.url), REPOS = Object.freeze({ jusquici: null });

/** Les modules de l'écran de l'arbre `copie` (une URL). */
export async function chargerEcran(copie = ICI) {
  const M = {};
  for (const f of ['hud', 'camera', 'lentilles', 'ressenti', 'rencontres', 'propositions', 'annonces', 'vue-ecran', 'ordres']) Object.assign(M, await import(new URL(`src/interface/${f}.js`, copie).href));
  return Object.assign(M, await import(new URL('src/jeu/page.js', copie).href));
}
/** Les boîtes centrées des étiquettes datées d'une rivale à cette image, puis des plaques des scalpels et des lampes, où l'écran du J2 les trace : chacune porte son temps. */
export function boitesDatees(M, vue, camera, echelle) {
  const R = { n: 0, lignes: [] }, L = []; M.epinglesRivales(vue, R);
  const B = M.boitesAnnonces(vue, camera, echelle, M.largeurTexte, M.soucheDe, []); let k = 0;
  // les mots des rivales d'abord, une boîte par ligne qui a un mot (boitesAnnonces)
  for (let r = 0; r < R.n; r++) { const l = R.lignes[r], mot = M.motEpingleRivale(vue, l, M.soucheDe(vue, l.org)); if (mot === null) continue; const b = B[k++]; if (l.decompte >= 0) L.push({ mot, x: b.x, y: b.y, l: b.l, h: b.h }); }
  for (const m of M.couchesJ2(vue, REPOS, camera, { solidite: 0, echelle }).menaces) L.push({ mot: m.etiquette, x: m.plaque.x, y: m.plaque.y, l: m.plaque.l, h: m.plaque.h });
  return L;
}
/** Les px² de la boîte centrée `q` sous la bulle `b` (son coin haut gauche, sa largeur, sa hauteur). */
export const couvert = (b, q) => Math.max(0, Math.min(b.x + b.l, q.x + q.l / 2) - Math.max(b.x, q.x - q.l / 2)) * Math.max(0, Math.min(b.y + b.h, q.y + q.h / 2) - Math.max(b.y, q.y - q.h / 2));

/** L'écran d'un lieu, à chaque taille, une trame après l'autre : `{ voir(vue), bilan }`. */
export function suivreBulles(M, lieu, tailles = TAILLES) {
  const L = lireLieu(lieu), notions = [...L.notions, ...(L.aides ?? [])], ressenti = M.creerRessenti(), rencontres = M.creerRencontres({ lieu, notions }), propositions = M.creerPropositions({ notions }), lieuEcran = M.ecranDuLieu(L), b = L.murs.boiteRonde;
  const ctx = { etat: REPOS, rencontre: false, carte: false };
  const E = tailles.map(([l, h]) => {
    const d = M.disposition(l, h, { j2: true, u1: true, barre: M.casesBarre(notions) }), camera = M.creerCamera({ largeur: L.largeur, hauteur: L.hauteur, j2: true });
    M.redimensionner(camera, l, h, d.marges); M.poserBoite(camera, { cx: b.cx + 0.5, cy: b.cy + 0.5, rayon: b.rayon + 0.5 });
    const eviter = ['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
    return { d, camera, eviter, toile: M.creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }), sortie: {}, etiquettes: [], menaces: [], datees: [] };
  });
  const bilan = tailles.map(t => ({ taille: t.join('x'), images: 0, datees: 0, couvertes: 0, pire: 0, cas: [] }));
  return { bilan, voir(vue) {
    const t = vue.tic / 10; ressenti.trame(vue);
    rencontres.trame(vue, t, REPOS, ressenti.modele.arrets); ctx.rencontre = rencontres.montree(); propositions.trame(vue, t, ctx); propositions.avancer(t, ctx); rencontres.avancer(t, propositions.proposition() !== null);
    const bulle = propositions.proposition() ?? rencontres.bulle(); if (bulle === null) return;
    E.forEach((e, k) => {
      let m = null, D = [];
      const avantTrace = s => {
        e.etiquettes = M.etiquettesScene(s, e.etiquettes, true); e.menaces = M.zonesMenace(s, e.menaces); D = boitesDatees(M, vue, e.camera, e.d.e);
        m = M.modeleHud({ vue, etat: REPOS, temps: t, camera: e.camera, disposition: e.d, etiquettes: e.etiquettes, menaces: e.menaces, notions, actes: L.actes, lieuEcran, bulle, sorts: ressenti.modele.sorts, gain: ressenti.modele.gain, arrets: ressenti.modele.arrets, datees: M.placesDatees?.(vue, e.camera, e.d.e, e.datees) }, e.sortie);
        return m.emergences;
      };
      e.toile.dessiner(vue, REPOS, e.camera, { largeur: e.camera.largeurEcran, hauteur: e.camera.hauteurEcran, echelle: e.d.e, u1: e.d.u1 === true, azur: lieuEcran.azur, ressenti: ressenti.modele, eviter: e.eviter, eviterRessenti: e.eviter, avantTrace });
      if (m.bulle === null) return;
      const R = bilan[k]; R.images++; if (D.length > 0) R.datees++;
      const pire = D.map(q => [couvert(m.bulle, q), q]).sort((p, q) => q[0] - p[0])[0]; if (pire === undefined || pire[0] <= 0) return;
      R.couvertes++; R.pire = Math.max(R.pire, Math.round(100 * pire[0] / (pire[1].l * pire[1].h))); if (R.cas.length < 20) R.cas.push([vue.tic, bulle.id, pire[1].mot, Math.round(100 * pire[0] / (pire[1].l * pire[1].h))]);
    });
  } };
}
/** Une partie d'écran de `lieu`, à la graine `graine` : le bilan de chaque taille. */
export function bullesDe(M, lieu, graine, { tailles = TAILLES, duree = null } = {}) {
  const S = suivreBulles(M, lieu, tailles); partieEcranJ2(lieu, graine, { duree, voir: S.voir });
  return S.bilan.map(b => ({ lieu, graine, ...b }));
}
/** Le résumé des bilans `L`, par taille. */
export function resumer(L) {
  const R = {}; for (const b of L) { const r = R[b.taille] ??= { parties: 0, images: 0, datees: 0, couvertes: 0 }; r.parties++; for (const k of ['images', 'datees', 'couvertes']) r[k] += b[k]; }
  return { resume: true, ...R };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, json = args.includes('--json'), detail = args.includes('--detail');
  const g = /^(\d+)-(\d+)$/.exec(opt('graines', '1-10')), tailles = opt('tailles', TAILLES.map(t => t.join('x')).join(',')).split(',').map(t => t.split('x').map(Number));
  if (g === null || tailles.some(t => t.length !== 2 || !t.every(n => n > 0))) { console.error('usage : node tools/sondes/bulles-190.mjs [--lieux contact,detour] [--graines 1-10] [--tailles 1400x966,823x707,390x844] [--copie <arbre>] [--detail] [--json]'); process.exit(2); }
  const copie = opt('copie', null), M = await chargerEcran(copie === null ? ICI : pathToFileURL(`${copie.replace(/\/$/, '')}/`)), L = [];
  for (const lieu of opt('lieux', 'contact').split(',')) for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const b of bullesDe(M, lieu, k, { tailles })) {
    L.push(b); const { cas, ...r } = b; if (json) console.log(JSON.stringify(b)); else { console.log(JSON.stringify(r)); if (detail) for (const c of cas) console.log(`  ${JSON.stringify(c)}`); }
  }
  console.log(JSON.stringify(resumer(L)));
}
