// PLASMODE v2 — sondes de la tâche C1b (lot-c1.md § 10.5 et § 10.6), versées au dépôt par la décision 81 (b) du cahier
// du J3 (portée de la décision 78 f : toute sonde dont un rapport du J3 cite les chiffres est au dépôt, avec un essai de
// fumée, tests/outils-diagnostic.test.mjs). Réécrites d'après les sondes d'origine de C1b, retrouvées au scratchpad de
// la session (mesures-j304.mjs, grenier.mjs, grenier2.mjs, blocage.mjs, blocage2.mjs ; hors dépôt) : mêmes scènes, mêmes
// tics, mêmes lignes de texte ; seul le dépôt lu devient un argument (deux d'entre elles lisaient un chemin écrit en dur).
//
// Usage : node tools/sondes/tissus-c1b.mjs [<dépôt>] [j304|grenier|grenier2|blocage|blocage2|tout] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de la sonde) ; les chiffres du § 10.5 de lot-c1.md
//   se rejouent sur une copie de 6504be4 (git worktree add --detach <copie> 6504be4), le code de C1b ; à une tête plus
//   récente, les règles ont changé depuis (décisions 73 a, b, c, e et 80) et les chiffres aussi.
//   j304 : (a) le front mince du point 1 de J3-04 (tic de la demande de cuirasse, tic des 6 cuirasses), (b) le front
//   épais (corps de 1, 2, 3 et 5 colonnes : cellules au contact, cuirasses, Q des cellules du front), (c) la bande nourrie
//   sans montage (première gaine, gaines au tic 300, D max, usage min) ;
//   grenier : la bande de 8 cellules sur un gisement de rayon 5, usage des 8 cellules tous les 50 tics (700 tics) ;
//   grenier2 : la bande hors gisement, à côté d'un gisement d'une cellule, usage et biomasse tous les 100 tics (900 tics),
//   puis l'usage le plus haut après le tic 100 ;
//   blocage : la bande avec un cœur qui demande l'organe au tic 10, sans puis avec le périssable de P (3 000 tics) :
//   premier organe, tous, chantier / manque de la cellule 3 au tic 1 000 ;
//   blocage2 : la même bande sous le périssable, tous les 250 tics (1 500 tics) : biomasse, φP, sP, chantier de P,
//   manque, P du sol, réserve de P de la cellule 3 ;
//   tout : les cinq, dans cet ordre. --json : une ligne JSON par ligne de texte (mêmes valeurs, non arrondies).
// Lecture seule de l'état ; aucune règle n'est changée (REGLAGE_CONTACT.mordant = 0 pour j304, comme la sonde d'origine).
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const options = args.filter(a => a.startsWith('--')), pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const quoi = pos[1] ?? 'tout';
const MODES = ['j304', 'grenier', 'grenier2', 'blocage', 'blocage2'];
if (![...MODES, 'tout'].includes(quoi) || !options.every(o => o === '--json') || pos.length > 2) {
  console.error('usage : node tools/sondes/tissus-c1b.mjs [<dépôt>] [j304|grenier|grenier2|blocage|blocage2|tout] [--json]');
  process.exit(2);
}
const json = options.includes('--json');
const src = f => pathToFileURL(`${R}/src/${f}`).href;
const { creerMonde, avancer } = await import(src('logique/monde.js'));
const { installerRegles } = await import(src('logique/regles.js'));
const { creerCorps, naitre } = await import(src('logique/corps.js'));
const { poserGisement } = await import(src('logique/sol.js'));
const { placerCoeur } = await import(src('logique/coeur.js'));
const { REGLAGE_CONTACT } = await import(src('logique/contact.js'));

// une ligne : le texte de la sonde d'origine, ou l'objet en JSON
const dire = (texte, objet) => console.log(json ? JSON.stringify(objet) : texte);

// ---- mesures-j304.mjs : (a) délai du paiement de la cuirasse ; (b) front épais : Q et cuirasses ; (c) gaine spontanée
function j304() {
  const avant = REGLAGE_CONTACT.mordant;
  REGLAGE_CONTACT.mordant = 0;
  function scene(W, H, A, B) {
    const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
    for (let i = 0; i < W * H; i++) monde.mur[i] = 1;
    for (const [x, y] of [...A, ...B]) monde.mur[y * W + x] = 0;
    installerRegles(monde, { structures: false }); monde.etat.acte = 2;
    for (const [x, y] of [...A, ...B]) for (let k = 0; k < 2; k++) poserGisement(monde, { k, x, y, rayon: 0, quantite: 50, richesse: 1.5, odorat: 0 });
    const mk = (nom, cel, joueur) => {
      const org = creerCorps(monde, { nom, joueur, surcharges: { gExploratrice: 0, perte: [0, 0] } });
      if (!joueur) org.etatJ2.souche = 3;
      const cs = cel.map(([x, y]) => y * W + x);
      for (const i of cs) { naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.phi[1][i] = 1; }
      placerCoeur(monde, org, cs[0]);
      return { org, cs };
    };
    return { monde, a: mk('a', A, true), b: mk('b', B, false) };
  }
  { // (a) le front mince du point 1
    const A = [], B = []; for (let y = 2; y <= 7; y++) A.push([2, y]); for (let y = 1; y <= 8; y++) B.push([3, y]);
    const { monde, a } = scene(6, 10, A, B);
    let tD = -1, tC = -1;
    for (let t = 0; t < 600 && tC < 0; t++) {
      avancer(monde); monde.evenements.length = 0;
      if (tD < 0 && a.cs.some(i => monde.typeCible[i] === 2)) tD = monde.tic - 1;
      if (a.cs.every(i => monde.typeTissu[i] === 2)) tC = monde.tic - 1;
    }
    const prem = a.cs.map(i => monde.typeTissu[i]);
    dire(`(a) front mince : demande au tic ${tD}, les 6 cuirasses au tic ${tC} (délai ${tC - tD} tics) ; types ${prem.join('')}`,
      { mode: 'j304', partie: 'a', demande: tD, cuirasses: tC, delai: tC - tD, types: prem });
  }
  // (b) front épais : corps 1 en bloc de L colonnes (x de 2 à L+1), y de 2 à 7 ; rivale en colonne x = L+2, y de 1 à 8
  for (const larg of [1, 2, 3, 5]) {
    const A = [], B = []; for (let y = 2; y <= 7; y++) for (let x = 2; x < 2 + larg; x++) A.push([x, y]); for (let y = 1; y <= 8; y++) B.push([2 + larg, y]);
    const { monde, a } = scene(larg + 5, 10, A, B);
    for (let t = 0; t < 400; t++) { avancer(monde); monde.evenements.length = 0; }
    const front = a.cs.filter(i => monde.stress[i] >= 180), cu = front.filter(i => monde.typeTissu[i] === 2 || monde.typeCible[i] === 2);
    const T = monde.travail, Qs = front.map(i => {
      let s = 0, mn = 1, n = 0;
      for (let d = 0; d < 8; d++) { const j = i + monde.voisin[d]; if (monde.proprio[j] !== a.org.id) continue; const v = Math.min(1, T.qCuirasse[j]); s += v; mn = Math.min(mn, v); n++; }
      return n ? 0.65 * s / n + 0.35 * mn : 0;
    });
    dire(`(b) épaisseur ${larg} : ${front.length} cellules au contact (stress ≥ 180), ${cu.length} cuirasses ou demandes ; Q des cellules du front : ${Qs.map(q => q.toFixed(3)).join(' ')}`,
      { mode: 'j304', partie: 'b', epaisseur: larg, contact: front.length, cuirasses: cu.length, Q: Qs });
  }
  { // (c) gaine spontanée : la bande nourrie de 8 cellules, sans montage
    const A = []; for (let x = 2; x <= 9; x++) A.push([x, 2]);
    const { monde, a } = scene(12, 5, A, []);
    let t6 = -1, Dmax = 0;
    for (let t = 0; t < 300; t++) { avancer(monde); monde.evenements.length = 0; if (t6 < 0 && a.cs.some(i => monde.typeTissu[i] === 6)) t6 = monde.tic - 1; }
    for (let e = 0; e < monde.D.length; e++) if (monde.D[e] > Dmax) Dmax = monde.D[e];
    const umin = Math.min(...a.cs.map(i => monde.usage[i])), g = a.cs.filter(i => monde.typeTissu[i] === 6).length;
    dire(`(c) bande nourrie sans montage : première gaine au tic ${t6}, ${g}/8 gaines au tic 300, D max ${Dmax.toFixed(1)}, usage min ${umin.toFixed(3)}`,
      { mode: 'j304', partie: 'c', premiereGaine: t6, gaines: g, Dmax, usageMin: umin });
  }
  REGLAGE_CONTACT.mordant = avant;
}

// ---- grenier.mjs : la bande sur un gisement de rayon 5, trésor du cœur posé, usage tous les 50 tics
function grenier() {
  const W = 12, H = 5, monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  for (let i = 0; i < W * H; i++) monde.mur[i] = 1;
  const cs = []; for (let a = 0; a < 8; a++) { const i = 2 * W + 2 + a; monde.mur[i] = 0; cs.push(i); }
  installerRegles(monde, { structures: false }); monde.etat.acte = 2;
  poserGisement(monde, { k: 0, x: 5, y: 2, rayon: 5, quantite: 50, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 1, x: 5, y: 2, rayon: 5, quantite: 50, richesse: 1.5, odorat: 0 });
  const org = creerCorps(monde, { nom: 'b', joueur: true, surcharges: { gExploratrice: 0, perte: [0, 0] } });
  for (const i of cs) { naitre(monde, org, i, 0.8); monde.phi[0][i] = 1.5; monde.phi[1][i] = 1.5; monde.provision[0][i] = 0.8 * 1.5; monde.provision[1][i] = 0.8 * 1.5; }
  placerCoeur(monde, org, cs[0]);
  const h = org.etat.coeurs[0]; h.tresor[0] = 120; h.tresor[1] = 60;
  for (let t = 0; t < 700; t++) {
    avancer(monde);
    if (t % 50 === 9) dire([t, 'n', org.n, 'usage', cs.map(i => monde.usage[i].toFixed(3)).join(' '), 'm', monde.m[cs[3]].toFixed(3), 'repu', h.repu.join(',')].join(' '),
      { mode: 'grenier', t, n: org.n, usage: cs.map(i => monde.usage[i]), m: monde.m[cs[3]], repu: [...h.repu] });
  }
}

// ---- grenier2.mjs : la bande hors gisement, à côté d'un gisement d'une cellule en (5, 5)
function grenier2() {
  const W = 12, H = 7, monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  for (let i = 0; i < W * H; i++) monde.mur[i] = 1;
  const cs = []; for (let a = 0; a < 8; a++) { const i = 2 * W + 2 + a; monde.mur[i] = 0; cs.push(i); }
  const gi = 5 * W + 5; monde.mur[gi] = 0;
  installerRegles(monde, { structures: false }); monde.etat.acte = 2;
  poserGisement(monde, { k: 0, x: 5, y: 5, rayon: 0, quantite: 50, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 1, x: 5, y: 5, rayon: 0, quantite: 50, richesse: 1.5, odorat: 0 });
  const org = creerCorps(monde, { nom: 'b', joueur: true, surcharges: { gExploratrice: 0, perte: [0, 0] } });
  const m0 = 0.8;   // (la sonde d'origine le lisait en argument, 0,8 par défaut ; le rapport cite 0,8)
  for (const i of cs) { naitre(monde, org, i, m0); monde.phi[0][i] = 1; monde.phi[1][i] = 1; monde.provision[0][i] = m0 * 1.5; monde.provision[1][i] = m0 * 1.5; }
  placerCoeur(monde, org, cs[0]);
  const h = org.etat.coeurs[0]; h.tresor[0] = 120; h.tresor[1] = 60;
  dire(['gis', monde.gisement[gi], 'S', String(monde.sol?.[0]?.[gi])].join(' '), { mode: 'grenier2', gisement: monde.gisement[gi] });
  let maxU = 0;
  for (let t = 0; t < 900; t++) {
    avancer(monde); monde.evenements.length = 0;
    if (t > 100) for (const i of cs) if (monde.usage[i] > maxU) maxU = monde.usage[i];
    if (t % 100 === 9) dire([t, 'n', org.n, 'usage', cs.map(i => monde.usage[i].toFixed(3)).join(' '), 'm', cs.map(i => monde.m[i].toFixed(2)).join(' '), 'tres', h.tresor.map(x => x.toFixed(1)).join(',')].join(' '),
      { mode: 'grenier2', t, n: org.n, usage: cs.map(i => monde.usage[i]), m: cs.map(i => monde.m[i]), tresor: [...h.tresor] });
  }
  dire(['maxU', maxU].join(' '), { mode: 'grenier2', maxU });
}

// ---- blocage.mjs : une bande de 8 cellules nourrie de S et de P demande l'organe au tic 10 ; avec et sans périssable
// (sansPerte : la perte de l'organisme mise à 0, la ligne dit « perte P 0 » ; sinon la perte de l'organisme, 0,0174)
function blocage() {
  for (const sansPerte of [true, false]) {
    const monde = creerMonde({ largeur: 12, hauteur: 5, graine: 1, nutriments: 2 });
    installerRegles(monde, { structures: false }); monde.etat.acte = 2;
    const org = creerCorps(monde, { nom: 'b', joueur: true, surcharges: sansPerte ? { gExploratrice: 0, perte: [0, 0] } : { gExploratrice: 0 } });
    const cs = []; for (let a = 0; a < 8; a++) { const i = 2 * 12 + 2 + a; naitre(monde, org, i, 1); cs.push(i); }
    poserGisement(monde, { k: 0, x: 5, y: 2, rayon: 4, quantite: 50, richesse: 1.5, odorat: 0 });
    poserGisement(monde, { k: 1, x: 5, y: 2, rayon: 4, quantite: 50, richesse: 1.5, odorat: 0 });
    for (const i of cs) { monde.phi[0][i] = 1; monde.phi[1][i] = 1; }
    placerCoeur(monde, org, cs[0]);
    let premier = -1, tous = -1, ratio = 0;
    for (let t = 0; t < 3000; t++) {
      if (t === 10) for (const i of cs) monde.typeCible[i] = 1;
      avancer(monde);
      const org2 = cs.filter(i => monde.typeTissu[i] === 1).length;
      if (premier < 0 && org2 > 0) premier = t + 1;
      if (tous < 0 && org2 === cs.filter(i => monde.proprio[i] === org.id).length) tous = t + 1;
      if (t === 1000) { const i = cs[3]; ratio = monde.chantier[1][i] / Math.max(1e-300, 0.5 * monde.m[i] - monde.mtEcart[1][i]); }
    }
    const perteP = sansPerte ? 0 : 0.0174;
    dire(`perte P ${perteP} : premier organe au tic ${premier}, toutes au tic ${tous}, chantier/manque de la cellule 3 au tic 1000 : ${ratio}`,
      { mode: 'blocage', perteP, premier, tous, ratio });
  }
}

// ---- blocage2.mjs : la même bande sous le périssable de l'organisme, demande d'organe au tic 10, tous les 250 tics
function blocage2() {
  const monde = creerMonde({ largeur: 12, hauteur: 5, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 2;
  const org = creerCorps(monde, { nom: 'b', joueur: true, surcharges: { gExploratrice: 0 } });
  const cs = []; for (let a = 0; a < 8; a++) { const i = 2 * 12 + 2 + a; naitre(monde, org, i, 1); cs.push(i); }
  poserGisement(monde, { k: 0, x: 5, y: 2, rayon: 4, quantite: 50, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 1, x: 5, y: 2, rayon: 4, quantite: 50, richesse: 1.5, odorat: 0 });
  for (const i of cs) { monde.phi[0][i] = 1; monde.phi[1][i] = 1; }
  placerCoeur(monde, org, cs[0]);
  for (let t = 0; t < 1500; t++) {
    if (t === 10) for (const i of cs) monde.typeCible[i] = 1;
    avancer(monde);
    if ((t + 1) % 250 === 0) {
      const i = cs[3]; let sol = 0; for (let j = 0; j < monde.N; j++) sol += monde.reserve[1][j];
      const manque = 0.5 * monde.m[i] - monde.mtEcart[1][i];
      dire([t + 1, 'n', org.n, 'm', monde.m[i].toFixed(3), 'phiP', monde.phi[1][i].toFixed(4), 'sP', monde.travail.sK[1][i].toFixed(4), 'chanP', monde.chantier[1][i].toFixed(4), 'manque', manque.toFixed(4), 'solP', sol.toFixed(2), 'provP', monde.provision[1][i].toFixed(3)].join(' '),
        { mode: 'blocage2', t: t + 1, n: org.n, m: monde.m[i], phiP: monde.phi[1][i], sP: monde.travail.sK[1][i], chanP: monde.chantier[1][i], manque, solP: sol, provP: monde.provision[1][i] });
    }
  }
}

const F = { j304, grenier, grenier2, blocage, blocage2 };
for (const m of quoi === 'tout' ? MODES : [quoi]) F[m]();
