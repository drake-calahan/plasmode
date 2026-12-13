// PLASMODE v2 — la scène à trois souches de J3-23 (a) (cahier du J3, partie 2 § 2.5 et § 4 ; lot R1) et sa partie jouée.
//
// Scène (Choix du lot R1, au rapport lot-r1.md) : la boîte de duelMiroir (sceneDuelMiroir, nourrie), à l'acte II ; le
// joueur (organisme 1) part de l'ouest, Azur (organisme 2, souche 2, drapeau rivale) de l'est, Carmin (organisme 3, souche
// 3, drapeau rivale) d'une goutte de 40 cellules au sud, en (60, 100), posée sur un gisement de départ comme les deux
// autres (rayon 2, 230 par cellule, sans tache). Le joueur est le joueur scripté à intentions de
// scenes.js. Aucun lieu de l'acte II à trois souches n'est livré (L'étau est au lot L7) : la scène en tient lieu.
//
// Partie jouée (`jouer`) : T tics ; après chaque tic où les rivales décident (≡ 2 mod 10), la sortie de deciderRivales
// (monde.travail.decisionRivale : genre, x, y, cible, tEffet, x1, y1, acte par rivale) est relevée et éprouvée :
// - la feuille de la rivale (champ 25 de la trame, écrite par trame.js) porte ses g_0 à g_4, le genre (0 si elle n'agit
//   pas), la cible (x, y), U et le prix, et U = utilite(g, poidsRivale, prix) ;
// - aucune action sur une cellule que la rivale ne voit pas : Morsure (cellule visée), coupe étrangère (cellules de la
//   cible sur le segment), sort (cellule du cœur), Appel de gisement (gisement révélé) ;
// - l'empreinte de la suite des décisions (FNV-1a 32 bits sur les entiers de sortie) et celle du monde à la fin.
// Lancée seule : node tests/aides/trois-souches.mjs [T] [graine] → une ligne JSON (deux processus comparés par le test).
import { fileURLToPath } from 'node:url';
import { avancer, empreinteMonde } from '../../src/logique/monde.js';
import { sceneDuelMiroir, creerJoueurIntentions, QUANTITE_GOUTTE_NOURRIE } from '../../src/logique/scenes.js';
import { creerCorps, naitre } from '../../src/logique/corps.js';
import { placerCoeur } from '../../src/logique/coeur.js';
import { gisementRevele, poserGisement, recalculerOdeur } from '../../src/logique/sol.js';
import { creerEcrivain, ecrireTrame } from '../../src/logique/trame.js';
import { tailleTrame, GENRES_INTENTION as G, FE_LARGEUR } from '../../src/logique/trame-format.js';
import { utilite, poidsRivale, PHASE_RIVALES } from '../../src/logique/rivales/rivale.js';

/** La scène : { monde, joueur, azur, carmin, script }. */
export function sceneTroisSouches({ graine = 1, cx = 60, cy = 100 } = {}) {
  const { monde, orgs: [joueur, azur] } = sceneDuelMiroir({ graine, nourri: true });
  monde.etat.acte = 2;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  const carmin = creerCorps(monde, { nom: 'carmin' });
  carmin.etatJ2.souche = 3; carmin.etatJ2.rivale = true;
  // sa goutte de départ (comme celles de duelMiroir nourrie : rayon 2, richesse 1,5, odorat 6), sans tache floue
  const g = poserGisement(monde, { k: 0, x: cx, y: cy, rayon: 2, quantite: QUANTITE_GOUTTE_NOURRIE, richesse: 1.5, odorat: 6 });
  monde.etatJ2.sansTache[g] = 1;
  recalculerOdeur(monde);
  // la goutte : les 40 cellules libres les plus proches de (60, 100), par (distance², indice)
  const L = monde.L, libres = [];
  for (let i = 0; i < monde.N; i++) if (!monde.mur[i] && !monde.proprio[i]) libres.push(i);
  const d2 = i => { const dx = i % L - cx, dy = ((i / L) | 0) - cy; return dx * dx + dy * dy; };
  libres.sort((a, b) => d2(a) - d2(b) || a - b);
  for (const i of libres.slice(0, 40)) {
    naitre(monde, carmin, i, 0.6);
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = 0.5; monde.provision[k][i] = 0.5 * carmin.P.capaciteReserve[k] * 0.6; }
  }
  placerCoeur(monde, carmin, cy * L + cx);
  return { monde, joueur, azur, carmin, script: creerJoueurIntentions(monde, joueur) };
}

// les cellules (x, y) du segment (x0, y0)–(x1, y1), pas d'un demi au plus
function segment(x0, y0, x1, y1, f) {
  const n = 2 * Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let t = 0; t <= n; t++) f(Math.round(x0 + (x1 - x0) * t / n), Math.round(y0 + (y1 - y0) * t / n));
}

/** Joue T tics de la scène ; rend le relevé (voir l'en-tête). */
export function jouer({ T = 6000, graine = 1, cx = 60, cy = 100 } = {}) {
  const { monde, script } = sceneTroisSouches({ graine, cx, cy });
  const L = monde.L, tampon = new ArrayBuffer(tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]);
  const r = {
    decisions: 0, actions: 0, parGenre: {}, surRivale: 0, horsVue: 0, horsVueDetail: [], feuilles: 0, feuillesFausses: 0, feuillesDetail: [],
    empreinteDecisions: 0, empreinteFin: 0, cellules: [0, 0, 0],
  };
  let h = 0x811c9dc5;
  const melanger = v => { h ^= v & 0xffff; h = Math.imul(h, 0x01000193) >>> 0; h ^= (v >>> 16) & 0xffff; h = Math.imul(h, 0x01000193) >>> 0; };
  for (let t = 0; t < T; t++) {
    script.tic();
    const decide = monde.tic % 10 === PHASE_RIVALES, tic = monde.tic;
    avancer(monde);
    if (!decide) continue;
    const s = monde.travail.decisionRivale;
    ecrireTrame(E, 0);
    const fe = E.places[0].feuilles;
    for (let o = 2; o <= 3; o++) {
      const org = monde.organismes[o];
      if (!org || org.n === 0) continue;
      r.decisions++;
      const b = 8 * o, genre = s[b], x = s[b + 1], y = s[b + 2], cible = s[b + 3], x1 = s[b + 5], y1 = s[b + 6];
      melanger(tic); melanger(o); for (let a = 0; a < 8; a++) melanger(s[b + a]);
      // la feuille (champ 25, ligne o − 2), hors des décisions de sort (la feuille garde alors le calcul d'avant)
      if (genre !== G.sort) {
        const F = org.etatJ2.feuille, f = FE_LARGEUR * (o - 2), w = poidsRivale(org);
        r.feuilles++;
        const g = Float64Array.from(F.g), U = utilite(g, w, F.prix);
        const egal = (a, v) => Math.abs(a - Math.fround(v)) <= 1e-6 * Math.max(1, Math.abs(v));
        let ok = Math.abs(U - F.U) <= 1e-9 * Math.max(1, Math.abs(F.U)) && F.genre === genre;
        for (let p = 0; p < 5; p++) ok = ok && egal(fe[f + p], F.g[p]);
        ok = ok && fe[f + 5] === F.genre && egal(fe[f + 6], F.x) && egal(fe[f + 7], F.y) && egal(fe[f + 8], F.U) && egal(fe[f + 9], F.prix);
        if (genre !== 0) ok = ok && F.x === x && F.y === y;
        if (!ok) { r.feuillesFausses++; if (r.feuillesDetail.length < 5) r.feuillesDetail.push({ tic, o, genre, F: { ...F, g: [...F.g] }, ligne: [...fe.subarray(f, f + 10)] }); }
      }
      if (genre === 0) continue;
      r.actions++; r.parGenre[genre] = (r.parGenre[genre] || 0) + 1;
      const revele = org.revele;
      let hors = 0;
      if (genre === G.morsure || genre === G.sort) { if (cible !== 1) r.surRivale++; if (revele[y * L + x] !== 1) hors++; }
      else if (genre === G.coupeEtrangere) {
        if (cible !== 1) r.surRivale++;
        segment(x, y, x1, y1, (X, Y) => { const i = Y * L + X; if (monde.proprio[i] === cible && revele[i] !== 1) hors++; });
      } else if (genre === G.appelGisement) { if (!gisementRevele(monde, cible, org)) hors++; }
      if (hors > 0) { r.horsVue++; if (r.horsVueDetail.length < 5) r.horsVueDetail.push({ tic, o, genre, x, y, cible, x1, y1 }); }
    }
  }
  r.empreinteDecisions = h; r.empreinteFin = empreinteMonde(monde);
  r.cellules = [1, 2, 3].map(o => monde.organismes[o].n);
  return r;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const T = Number(process.argv[2] ?? 6000), graine = Number(process.argv[3] ?? 1);
  console.log(JSON.stringify(jouer({ T, graine })));
}
