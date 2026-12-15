// PLASMODE v2 — la scène à trois souches de J3-23 (a) (cahier du J3, partie 2 § 2.5 et § 4 ; lot R1) et sa partie jouée.
//
// Scène (Choix du lot R1, au rapport lot-r1.md ; refondue après la contre-épreuve, D1 de contre-r1.md) : la boîte de
// duelMiroir (sceneDuelMiroir, nourrie), à l'acte II ; le joueur (organisme 1) part de l'ouest, Azur (organisme 2, souche
// 2, drapeau rivale) de l'est, Carmin (organisme 3, souche 3, drapeau rivale) d'une goutte de 40 cellules en (87, 68), au
// sud de la goutte d'Azur (91, 60), posée sur un gisement de départ comme les deux autres (rayon 2, 230 par cellule, sans
// tache) : les deux rivales se touchent dès les premiers pouls. Le joueur est le joueur scripté à intentions de scenes.js.
// Aucun lieu de l'acte II à trois souches n'est livré (L'étau est au lot L7) : la scène en tient lieu.
// Décision 102 (h) du J3, lot R5 : les deux rivales sont posées par marquerRivale (rivales/carmin.js), donc avec la vraie
// Carmin (pouls de 30 tics, réfractaire 15). Forme d'avant (lots R1 à R4) : « azur.etatJ2.souche = 2 ;
// azur.etatJ2.rivale = true » et « carmin.etatJ2.souche = 3 ; carmin.etatJ2.rivale = true », par le seul drapeau : Carmin
// y battait à 60 tics (lot-r2.md § 5, écart 2). L'option `pouls60` rend cette forme (sondes et mesures de comparaison).
// Forme d'avant (lot R1, 4693a80) : la goutte de Carmin en (60, 100), au sud, loin d'Azur ; sur 6 000 tics les deux rivales
// ne se touchaient jamais (aucun candidat sur une autre rivale, graines 1 à 4 : contre-r1.md § 2.2), et la partie
// n'éprouvait pas ce que R1 ajoute. Elle reste jouable par `cx`, `cy` (et par la ligne de commande).
//
// Partie jouée (`jouer`) : T tics ; après chaque tic où les rivales décident (≡ 2 mod 10), la sortie de deciderRivales
// (monde.travail.decisionRivale : genre, x, y, cible, tEffet, x1, y1, acte par rivale) est relevée et éprouvée :
// - la feuille de la rivale (champ 25 de la trame, écrite par trame.js) porte ses g_0 à g_4, le genre (0 si elle n'agit
//   pas), la cible (x, y), U et le prix, et U = utilite(g, poidsRivale, prix) ;
// - aucune action sur une cellule que la rivale ne voit pas (`horsVue`), pour toute action qui vise une cellule : Appel
//   d'étendue (la cellule visée), Appel de gisement et Poussée (le gisement révélé quand l'épingle est sur un gisement,
//   sinon la cellule), Appel de flair (la tache du gisement, seule chose qu'elle en perçoit : le gisement doit en avoir
//   une), Morsure et sort (la cellule visée, la cellule du cœur), coupe étrangère (les cellules de la cible sur le
//   segment). Rétracter (ses propres structures) et le cran ne visent aucune cellule. Forme d'avant : l'Appel d'étendue,
//   l'Appel de flair et la Poussée n'étaient pas regardés (contre-r1.md, D1) ;
// - les actions sur une autre rivale, par genre (`surRivaleParGenre`), et les candidats de Morsure et de coupe étrangère
//   par cible (`candidats`), relus par candidatsRivale après chaque décision, sur l'état d'après (la relecture ne change
//   rien au monde : mêmes empreintes qu'une partie sans relecture, rapport lot-r1.md § 8) ;
// - le Front commun (lot R5) : ses entrées et sorties publiées, et les décisions prises quand il est actif ;
// - l'empreinte de la suite des décisions (FNV-1a 32 bits sur les entiers de sortie) et celle du monde à la fin.
// Lancée seule : node tests/aides/trois-souches.mjs [T] [graine] [cx cy] [pouls60|-] [raids] → une ligne JSON (deux
// processus comparés par le test ; `raids`, lot R9, J3-38 (d)).
import { fileURLToPath } from 'node:url';
import { avancer, empreinteMonde } from '../../src/logique/monde.js';
import { sceneDuelMiroir, creerJoueurIntentions, QUANTITE_GOUTTE_NOURRIE } from '../../src/logique/scenes.js';
import { creerCorps, naitre } from '../../src/logique/corps.js';
import { placerCoeur } from '../../src/logique/coeur.js';
import { gisementRevele, poserGisement, recalculerOdeur } from '../../src/logique/sol.js';
import { creerEcrivain, ecrireTrame } from '../../src/logique/trame.js';
import { tailleTrame, GENRES_INTENTION as G, FE_LARGEUR } from '../../src/logique/trame-format.js';
import { utilite, poidsRivale, PHASE_RIVALES, candidatsRivale, listeCandidats } from '../../src/logique/rivales/rivale.js';
import { marquerRivale } from '../../src/logique/rivales/carmin.js';

/** La scène : { monde, joueur, azur, carmin, script }. */
export function sceneTroisSouches({ graine = 1, cx = 87, cy = 68, pouls60 = false, raids = false } = {}) {
  const { monde, orgs: [joueur, azur] } = sceneDuelMiroir({ graine, nourri: true });
  monde.etat.acte = 2;
  const carmin = creerCorps(monde, { nom: 'carmin' });
  if (pouls60) { azur.etatJ2.souche = 2; azur.etatJ2.rivale = true; carmin.etatJ2.souche = 3; carmin.etatJ2.rivale = true; }
  else { marquerRivale(azur, 2); marquerRivale(carmin, 3); }
  // sa goutte de départ (comme celles de duelMiroir nourrie : rayon 2, richesse 1,5, odorat 6), sans tache floue
  const g = poserGisement(monde, { k: 0, x: cx, y: cy, rayon: 2, quantite: QUANTITE_GOUTTE_NOURRIE, richesse: 1.5, odorat: 6 });
  monde.etatJ2.sansTache[g] = 1;
  recalculerOdeur(monde);
  // la goutte : les 40 cellules libres les plus proches de (cx, cy), par (distance², indice)
  const L = monde.L, libres = [];
  for (let i = 0; i < monde.N; i++) if (!monde.mur[i] && !monde.proprio[i]) libres.push(i);
  const d2 = i => { const dx = i % L - cx, dy = ((i / L) | 0) - cy; return dx * dx + dy * dy; };
  libres.sort((a, b) => d2(a) - d2(b) || a - b);
  for (const i of libres.slice(0, 40)) {
    naitre(monde, carmin, i, 0.6);
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = 0.5; monde.provision[k][i] = 0.5 * carmin.P.capaciteReserve[k] * 0.6; }
  }
  placerCoeur(monde, carmin, cy * L + cx);
  // (lot R9, J3-38 (d) : l'option `raids` pose raids: { desRonde: 1 } au lieu, comme le chargeur, pour que le raid de
  // Carmin puisse jouer dans la partie à trois souches. Lot R9b, m7 de contre-r9.md : il n'y en joue aucun, raidsAnnonces
  // 0 en 6 000 tics ; « raids ouverts » dit que la règle le permet, non qu'un raid a lieu. Le raid joué à deux processus
  // est celui de tests/aides/raid-processus.mjs.)
  if (raids) monde.etatJ2.lieu.raids = { desRonde: 1 };
  return { monde, joueur, azur, carmin, script: creerJoueurIntentions(monde, joueur) };
}

// les cellules (x, y) du segment (x0, y0)–(x1, y1), pas d'un demi au plus
function segment(x0, y0, x1, y1, f) {
  const n = 2 * Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let t = 0; t <= n; t++) f(Math.round(x0 + (x1 - x0) * t / n), Math.round(y0 + (y1 - y0) * t / n));
}

/** Joue T tics de la scène ; rend le relevé (voir l'en-tête). */
export function jouer({ T = 6000, graine = 1, cx = 87, cy = 68, pouls60 = false, raids = false } = {}) {
  const { monde, script } = sceneTroisSouches({ graine, cx, cy, pouls60, raids });
  const L = monde.L, tampon = new ArrayBuffer(tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]);
  const r = {
    decisions: 0, actions: 0, parGenre: {}, surRivale: 0, surRivaleParGenre: {}, horsVue: 0, horsVueDetail: [], feuilles: 0, feuillesFausses: 0, feuillesDetail: [],
    empreinteDecisions: 0, empreinteFin: 0, cellules: [0, 0, 0],
    // candidats de Morsure et de coupe étrangère : sur le joueur, sur une autre rivale ; décisions qui en ont un sur une
    // autre rivale
    candidats: { morsureJoueur: 0, morsureRivale: 0, coupeJoueur: 0, coupeRivale: 0, decisionsSurRivale: 0 },
    // le Front commun (lot R5, J3-24) : entrées et sorties publiées, décisions prises sous le Front commun actif
    frontCommun: { entrees: 0, sorties: 0, decisionsActif: 0 },
  };
  if (raids) { r.raidsAnnonces = 0; r.raidsFinis = 0; }
  const st = monde.etatJ2.sansTache, lus = [0, 0];
  // la cellule (x, y) est-elle hors de la vue de org ? (un gisement : révélé ou non)
  const horsDeVue = (org, x, y) => {
    if (x < 0 || y < 0 || x >= L || y >= monde.H) return 1;
    const i = y * L + x, k = monde.gisement[i];
    return k !== 0 ? (gisementRevele(monde, k, org) ? 0 : 1) : (org.revele[i] === 1 ? 0 : 1);
  };
  let h = 0x811c9dc5;
  const melanger = v => { h ^= v & 0xffff; h = Math.imul(h, 0x01000193) >>> 0; h ^= (v >>> 16) & 0xffff; h = Math.imul(h, 0x01000193) >>> 0; };
  for (let t = 0; t < T; t++) {
    script.tic();
    const decide = monde.tic % 10 === PHASE_RIVALES, tic = monde.tic;
    avancer(monde);
    for (const e of monde.evenements) if (e.type === 'frontCommun' && e.tic === tic) { if (e.actif === 1) r.frontCommun.entrees++; else r.frontCommun.sorties++; }
    if (raids) for (const e of monde.evenements) if (e.tic === tic && (e.type === 'raidAnnonce' || e.type === 'raidFini')) r[e.type === 'raidAnnonce' ? 'raidsAnnonces' : 'raidsFinis']++;
    if (!decide) continue;
    if (monde.etatJ2.frontCommun.actif === 1) r.frontCommun.decisionsActif++;
    const s = monde.travail.decisionRivale;
    ecrireTrame(E, 0);
    const fe = E.places[0].feuilles;
    let nl = 0;
    for (let o = 2; o <= 3; o++) {
      const org = monde.organismes[o];
      if (!org || org.n === 0) continue;
      r.decisions++; lus[nl++] = o;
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
      if (genre === G.morsure || genre === G.sort || genre === G.coupeEtrangere) {
        if (cible !== 1) { r.surRivale++; r.surRivaleParGenre[genre] = (r.surRivaleParGenre[genre] || 0) + 1; }
      }
      if (genre === G.morsure || genre === G.sort || genre === G.appelEtendue) { if (x < 0 || y < 0 || revele[y * L + x] !== 1) hors++; }
      else if (genre === G.coupeEtrangere) {
        segment(x, y, x1, y1, (X, Y) => { const i = Y * L + X; if (monde.proprio[i] === cible && revele[i] !== 1) hors++; });
      } else if (genre === G.appelGisement) { if (!gisementRevele(monde, cible, org) || horsDeVue(org, x, y)) hors++; }
      else if (genre === G.poussee) hors += horsDeVue(org, x, y);
      else if (genre === G.appelFlair) { if (cible <= 0 || st[cible] === 1) hors++; }
      if (hors > 0) { r.horsVue++; if (r.horsVueDetail.length < 5) r.horsVueDetail.push({ tic, o, genre, x, y, cible, x1, y1 }); }
    }
    // les candidats de chaque rivale qui a décidé, relus sur l'état d'après
    for (let a = 0; a < nl; a++) {
      const o = lus[a], n = candidatsRivale(monde, o), C = listeCandidats(monde), K = r.candidats;
      let surRivale = 0;
      for (let b = 0; b < n; b++) {
        const c = C[b];
        if (c.genre === G.morsure) { if (c.cible === 1) K.morsureJoueur++; else { K.morsureRivale++; surRivale = 1; } }
        else if (c.genre === G.coupeEtrangere) { if (c.cible === 1) K.coupeJoueur++; else { K.coupeRivale++; surRivale = 1; } }
      }
      K.decisionsSurRivale += surRivale;
    }
  }
  r.empreinteDecisions = h; r.empreinteFin = empreinteMonde(monde);
  r.cellules = [1, 2, 3].map(o => monde.organismes[o].n);
  r.periodeCarmin = monde.organismes[3].P.periodePouls;
  return r;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const T = Number(process.argv[2] ?? 6000), graine = Number(process.argv[3] ?? 1);
  const cx = Number(process.argv[4] ?? 87), cy = Number(process.argv[5] ?? 68), pouls60 = process.argv[6] === 'pouls60', raids = process.argv[7] === 'raids';
  console.log(JSON.stringify(jouer({ T, graine, cx, cy, pouls60, raids })));
}
