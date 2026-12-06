// Les cœurs (cahier du jalon 1, § 7.3, tâche 2) : coeurs[] à la place de org.etat.coeur, battement par cœur, corps
// délié, cœur provisoire et fonte, cœur tué qui ne renaît jamais, migration de faim, refus partiel de couper.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere, soumettre } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { placerCoeur, celluleCoeur, plafondCoeur, composerCorps } from '../src/logique/coeur.js';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { releverMorts, enterrer } from '../src/logique/croissance.js';

/** Un rectangle de cellules (x0..x1, y0..y1), nourri (φ, réserve au niveau ψ, biomasse m). */
function rectangle(monde, org, x0, y0, x1, y1, { phi = 1, psi = 1, m = 1 } = {}) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * monde.L + x;
    if (!naitre(monde, org, i, m)) continue;
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = phi; monde.provision[k][i] = org.P.capaciteReserve[k] * m * psi; }
  }
}
const ecartRelatif = (a, b) => Math.abs(a - b) / Math.abs(b);
// sans exploratrices (et sans intention) : aucune pointe ne pousse, les corps des essais gardent leur forme
const FIGE = { gExploratrice: 0 };
const jusquA = (monde, tic) => { while (monde.tic <= tic) avancer(monde); };
const annonces = (monde, type) => monde.evenements.filter(e => e.type === type);

test('cœurs : un corps coupé en deux garde son cœur dans son morceau, même petit, et l\'autre morceau devient délié', () => {
  const monde = creerMonde({ largeur: 40, hauteur: 12, graine: 2 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: FIGE }), L = monde.L;
  rectangle(monde, org, 2, 4, 30, 6);
  placerCoeur(monde, org, 5 * L + 4);
  const c0 = celluleCoeur(org);
  avancer(monde);
  soumettre(monde, { type: 'couper', org: org.id, x0: 9, y0: 1, x1: 9, y1: 10 });
  jusquA(monde, 9);                                         // la coupe au tic 1, le corps recomposé au tic 9
  assert.equal(celluleCoeur(org), c0, 'le cœur reste dans son morceau');
  assert.equal(org.etat.coeurs.length, 1);
  const petit = [], grand = [];
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; (i % L < 9 ? petit : grand).push(i); }
  assert.ok(petit.length >= 12 && petit.length < grand.length / 2, `${petit.length} cellules avec le cœur, ${grand.length} sans`);
  assert.ok(petit.every(i => monde.tDelie[i] === -1), 'le morceau du cœur n\'est pas délié');
  assert.ok(grand.every(i => monde.tDelie[i] === 9), 'l\'autre morceau est délié au tic 9');
  assert.ok(grand.every(i => monde.corps[i] === monde.corps[grand[0]]) && monde.corps[c0] !== monde.corps[grand[0]], 'deux corps');
  const d = annonces(monde, 'delie');
  assert.deepEqual(d.map(e => [e.tic, e.org, e.cellules]), [[9, org.id, grand.length]], 'delie publié une fois');
  assert.equal(d[0].corps, monde.corps[grand[0]]);
  jusquA(monde, 29);
  assert.equal(annonces(monde, 'delie').length, 1, 'pas de nouvelle annonce pour un corps déjà délié');
});

test('cœurs : un cœur tué sans relais met son trésor au sol, matière exacte, et ne réapparaît pas en 600 tics', () => {
  const monde = creerMonde({ largeur: 21, hauteur: 21, graine: 3 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: FIGE }), L = monde.L;
  rectangle(monde, org, 8, 8, 12, 12);
  placerCoeur(monde, org, 10 * L + 10);
  for (let t = 0; t < 30; t++) avancer(monde);
  const c = celluleCoeur(org), H = org.etat.coeurs[0];
  H.tresor[0] = 25;                                         // un trésor (pris à un gisement fictif : la matière part d'ici)
  monde.m[c] = org.P.mMort / 2;                             // sa cellule meurt au tic suivant (étape des morts)
  const depart = matiere(monde, 0), sol0 = monde.reserve[0][c];
  avancer(monde);
  assert.equal(monde.proprio[c], 0, 'la cellule du cœur est morte');
  assert.equal(org.etat.coeurs.length, 0, 'plus de cœur');
  assert.ok(monde.reserve[0][c] - sol0 >= 25 - 1e-12, `le trésor est au sol (${monde.reserve[0][c] - sol0})`);
  assert.ok(monde.richesse[0][c] >= 2, 'richesse au moins 2');
  assert.ok(ecartRelatif(matiere(monde, 0), depart) <= 1e-12, 'matière exacte');
  assert.deepEqual(annonces(monde, 'coeurPerdu').map(e => [e.tic, e.org, e.coeur, e.cellule]), [[30, org.id, 0, c]]);
  // une cellule de l'organisme naît sur sa case : elle n'est pas un cœur, et aucun cœur ne renaît en 600 tics
  naitre(monde, org, c, 0.5);
  for (let t = 0; t < 600; t++) { avancer(monde); assert.equal(org.etat.coeurs.length, 0, `tic ${monde.tic - 1}`); }
  assert.equal(monde.tissu[c] | 0, 0);
  assert.equal(annonces(monde, 'coeurProvisoire').length + annonces(monde, 'coeurDeplace').length, 0);
});

test('cœurs : un corps délié de 30 cellules sur un gisement reçoit un cœur provisoire au 180e tic, qui fond dans le corps qu\'il rejoint', () => {
  const monde = creerMonde({ largeur: 44, hauteur: 14, graine: 4 });
  installerRegles(monde);
  monde.etat.acte = 1;
  const L = monde.L;
  for (let y = 0; y < monde.H; y++) monde.mur[y * L + 15] = 1;   // un mur sépare les deux corps
  const org = creerCorps(monde, { surcharges: FIGE });
  poserGisement(monde, { k: 0, x: 6, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 0, x: 24, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
  rectangle(monde, org, 3, 4, 9, 8);                        // le corps du cœur : 35 cellules
  rectangle(monde, org, 20, 4, 25, 8);                      // le corps sans cœur : 30 cellules, sur un gisement
  placerCoeur(monde, org, 6 * L + 6);
  const depart = matiere(monde, 0);
  jusquA(monde, 9);
  const delie = org.liste.subarray(0, org.n).filter(i => i % L >= 16);
  assert.equal(delie.length, 30);
  assert.ok(delie.every(i => monde.tDelie[i] === 9), 'délié au tic 9');
  jusquA(monde, 188);
  assert.equal(org.etat.coeurs.length, 1, 'pas de cœur provisoire avant 180 tics');
  jusquA(monde, 189);
  assert.equal(org.etat.coeurs.length, 2, 'un cœur provisoire au tic 9 + 180');
  const P = org.etat.coeurs[1], pc = P.cellule;
  assert.equal(P.provisoire, 1); assert.ok(pc % L >= 16, 'sur le corps délié');
  assert.equal(P.prochain, org.etat.coeurs[0].prochain, 'le prochain battement du cœur de départ');
  assert.deepEqual([0, 1, 2].map(k => plafondCoeur(monde, org, k, 1)), [40, 20, 15]);
  assert.equal(monde.tissu[pc], 1);
  const ev = annonces(monde, 'coeurProvisoire');
  assert.deepEqual(ev.map(e => [e.tic, e.org, e.coeur, e.cellule]), [[189, org.id, 1, pc]]);
  // la cellule de plus grand vol du corps délié (départage par indice)
  let meilleure = -1;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (i % L >= 16 && (meilleure < 0 || monde.vol[i] > monde.vol[meilleure] || (monde.vol[i] === monde.vol[meilleure] && i < meilleure))) meilleure = i; }
  assert.ok(monde.vol[pc] === monde.vol[meilleure], `vol ${monde.vol[pc]} contre ${monde.vol[meilleure]}`);
  assert.ok(delie.every(i => monde.proprio[i] !== org.id || monde.tDelie[i] === -1), 'le corps a retrouvé un cœur');
  // les deux corps se rejoignent : le cœur provisoire fond, son trésor passe au cœur de départ
  for (let t = 0; t < 300; t++) avancer(monde);
  const tresor = P.tresor[0], avant0 = org.etat.coeurs[0].tresor[0];
  assert.ok(tresor > 0, `le cœur provisoire a prélevé (${tresor})`);
  const tic = monde.tic;
  for (let x = 10; x <= 19; x++) { const i = 6 * L + x; monde.mur[i] = 0; if (monde.proprio[i] === 0) { naitre(monde, org, i, 1); monde.phi[0][i] = 1; } }
  const ponts = matiere(monde, 0);
  while (monde.tic % 10 !== 0 || monde.tic === tic) avancer(monde);   // jusqu'au tic ≡ 9 suivant, joué
  assert.equal(org.etat.coeurs.length, 1, 'le cœur provisoire a fondu');
  assert.equal(monde.tissu[pc] | 0, 0, 'sa cellule redevient tissu');
  const f = annonces(monde, 'coeurFondu');
  assert.deepEqual(f.map(e => [e.org, e.coeur, e.recoit]), [[org.id, 1, 0]]);
  assert.ok(org.etat.coeurs[0].tresor[0] >= Math.min(60, avant0 + tresor) - 1e-9, 'le trésor passe au cœur de départ, jusqu\'au plafond');
  assert.ok(ecartRelatif(matiere(monde, 0), ponts) <= 1e-12 && ponts > depart, 'matière exacte');
});

test('cœurs : 3 pouls affamés, puis un pas par pouls, jamais plus', () => {
  const monde = creerMonde({ largeur: 40, hauteur: 9, graine: 5 });
  installerRegles(monde);
  // phiCoeur au-dessus du sucre du corps : le cœur a faim dès le premier pouls, le corps reste nourri
  const org = creerCorps(monde, { surcharges: { ...FIGE, phiCoeur: [3] } }), L = monde.L;
  rectangle(monde, org, 2, 3, 36, 5);
  placerCoeur(monde, org, 4 * L + 5);
  const E = org.etat;
  E.baryPoids = 1; E.baryX = 33; E.baryY = 4;               // le barycentre au bout est du corps (sans absorption, il y reste)
  const pas = [];
  let c = celluleCoeur(org);
  for (let t = 0; t < 420; t++) {
    avancer(monde);
    const n = celluleCoeur(org);
    if (n !== c) { pas.push([monde.tic - 1, n % L - c % L, ((n / L) | 0) - ((c / L) | 0)]); c = n; }
  }
  // faim au tic 59 (1), 119 (2), 179 (3) : premier pas au tic 179, puis un par pouls
  assert.deepEqual(pas.map(p => p[0]), [179, 239, 299, 359, 419]);
  assert.ok(pas.every(([, dx, dy]) => Math.max(Math.abs(dx), Math.abs(dy)) === 1 && dx === 1), JSON.stringify(pas));
  assert.deepEqual(annonces(monde, 'coeurAffame').map(e => [e.tic, e.coeur]), [[179, 0]], 'une annonce au premier pas de l\'épisode');
  assert.deepEqual(annonces(monde, 'coeurDeplace').map(e => [e.tic, e.coeur, e.cause]), pas.map(p => [p[0], 0, 'faim']));
  assert.equal(E.coeurs[0].faim, 7);
  // repli : pasFaim = 30, un pas aux tics ≡ 29 et ≡ 59
  const m2 = creerMonde({ largeur: 40, hauteur: 9, graine: 5 });
  installerRegles(m2);
  const o2 = creerCorps(m2, { surcharges: { ...FIGE, phiCoeur: [3], pasFaim: 30 } });
  rectangle(m2, o2, 2, 3, 36, 5); placerCoeur(m2, o2, 4 * L + 5);
  o2.etat.baryPoids = 1; o2.etat.baryX = 33; o2.etat.baryY = 4;
  const tics = []; let c2 = celluleCoeur(o2);
  for (let t = 0; t < 300; t++) { avancer(m2); const n = celluleCoeur(o2); if (n !== c2) { tics.push(m2.tic - 1); c2 = n; } }
  assert.deepEqual(tics, [179, 209, 239, 269, 299]);
});

test('cœurs : un tic de morts depuis un état miroir rend un état symétrique à 1e-9', () => {
  const monde = creerMonde({ largeur: 21, hauteur: 15, graine: 6 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: FIGE }), L = monde.L, cx = 10, cy = 7;
  rectangle(monde, org, 4, 4, 16, 10);
  placerCoeur(monde, org, cy * L + cx);
  const miroir = i => (i / L | 0) * L + (2 * cx - i % L);
  // un état symétrique par rapport à la colonne du cœur
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a], x = i % L, y = (i / L) | 0, v = 1 + 0.1 * Math.abs(x - cx) + 0.07 * y;
    monde.m[i] = v; monde.phi[0][i] = 0.5 + 0.03 * Math.abs(x - cx); monde.provision[0][i] = 0.2 * v; monde.chantier[0][i] = 0.01 * y;
  }
  org.etat.coeurs[0].tresor[0] = 12;
  // meurent : le cœur et deux paires de cellules miroir, aucune voisine d'une autre (une voisine qui meurt au même tic, et
  // les morts en deux phases qui la font ne rien recevoir, sont la tâche 6 du lot 0b : cahier du jalon 1, § 7.4)
  const mortes = [cy * L + cx, 5 * L + 6, 5 * L + 14, 9 * L + 9, 9 * L + 11];
  for (const i of mortes) monde.m[i] = 0;
  const depart = matiere(monde, 0);
  releverMorts(monde); enterrer(monde);
  monde.tic = 9; composerCorps(monde);
  assert.ok(ecartRelatif(matiere(monde, 0), depart) <= 1e-12, 'matière exacte');
  assert.equal(org.etat.coeurs.length, 0);
  const champs = [['proprio', monde.proprio], ['m', monde.m], ['phi', monde.phi[0]], ['provision', monde.provision[0]], ['chantier', monde.chantier[0]],
    ['reserve', monde.reserve[0]], ['richesse', monde.richesse[0]], ['mucus', monde.mucus], ['tDelie', monde.tDelie]];
  for (const [nom, t] of champs) for (let y = 0; y < monde.H; y++) for (let x = 0; x < L; x++) {
    const i = y * L + x, j = miroir(i);
    assert.ok(Math.abs(t[i] - t[j]) <= 1e-9 * (1 + Math.abs(t[i])), `${nom} en (${x}, ${y}) : ${t[i]} contre ${t[j]}`);
  }
});

test('cœurs : le refus partiel de couper coupe en deçà du cœur, jamais le cœur', () => {
  const monde = creerMonde({ largeur: 30, hauteur: 12, graine: 7 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: FIGE }), L = monde.L;
  rectangle(monde, org, 3, 3, 26, 8);
  placerCoeur(monde, org, 5 * L + 15);
  const c = celluleCoeur(org), depart = matiere(monde, 0);
  soumettre(monde, { type: 'couper', org: org.id, x0: 2, y0: 5, x1: 27, y1: 5 });
  avancer(monde);
  assert.equal(celluleCoeur(org), c, 'le cœur vit'); assert.equal(monde.proprio[c], org.id);
  const r = org.P.rayonCoupe;
  for (let y = 3; y <= 8; y++) for (let x = 3; x <= 26; x++) {
    const i = y * L + x, pres = Math.abs(y - 5) <= r;
    // en deçà du cœur (projection avant la sienne) et près du segment : coupé ; au-delà : intact
    if (pres && x < 15) assert.equal(monde.proprio[i], 0, `(${x}, ${y}) coupé`);
    else if (x >= 15) assert.equal(monde.proprio[i], org.id, `(${x}, ${y}) intact`);
  }
  const coupe = annonces(monde, 'coupe');
  assert.equal(coupe.length, 1); assert.equal(coupe[0].partiel, 1); assert.ok(coupe[0].cellules > 0);
  assert.deepEqual(annonces(monde, 'refus').map(e => [e.commande, e.org, e.raison]), [['couper', org.id, 'cœur']]);
  assert.ok(ecartRelatif(matiere(monde, 0), depart) <= 1e-12);
  // une coupe qui ne touche pas le cœur : pas de refus
  soumettre(monde, { type: 'couper', org: org.id, x0: 20, y0: 2, x1: 20, y1: 9 });
  avancer(monde);
  assert.equal(annonces(monde, 'coupe')[1].partiel, 0); assert.equal(annonces(monde, 'refus').length, 1);
});

// Interrupteur du repli « mort avec un trésor » (cahier du jalon 1, § 7.3, tâche 1, rendreTresor) : après faim_c ≥ 3, le
// cœur rend au plus gCoeur·(φC − φ_c)⁺·dt par tic de son trésor au stock de sa cellule. Éteint par défaut. La quantité est
// celle du pas implicite de la cellule seule, (φC − φ_c)⁺·g·dt·C / (C + g·dt) (coeur.js, rendreTresor : le pas explicite
// porterait la cellule au-dessus de φC, et le cœur reprendrait au tic suivant ce qu'il vient de rendre).
function jouerAffame(rendre) {
  // disque nourri à φ = 0,3, loin sous phiCoeur (1,5 : le pouls n'y porte jamais la cellule du cœur) : le cœur a faim à
  // chaque pouls, et ne prélève rien
  const { monde, org } = sceneDisqueNourri({ graine: 1, phi: 0.3, surcharges: { rendreTresor: rendre, phiCoeur: 1.5 } });
  const H = org.etat.coeurs[0], c = H.cellule, P = org.P, dt = monde.dt, m0 = matiere(monde, 0);
  H.tresor[0] = 30;
  const m1 = matiere(monde, 0), suivi = [];
  for (let t = 0; t < 600; t++) {
    const avant = H.tresor[0], faimAvant = H.faim;
    avancer(monde);
    // le trésor au moment du rendu (étape des cœurs) : celui d'avant le tic, plus le prélèvement du transport
    const cap = P.capacite[0] * monde.m[c] + P.capaciteVeine[0] * monde.vol[c], milieu = avant + org.etat.prelevement[0] * dt, q = milieu - H.tresor[0];
    // φ de la cellule du cœur au moment du rendu : celui d'après, moins ce que le rendu y a mis
    const phiAvant = monde.phi[0][c] - q / cap, gdt = P.prelevement[0] * dt, plafond = P.prelevement[0] * Math.max(0, P.phiCoeur[0] - phiAvant) * dt;
    const attendu = H.faim >= 3 ? Math.min(milieu, Math.max(0, P.phiCoeur[0] - phiAvant) * gdt * cap / (cap + gdt)) : 0;
    suivi.push({ tic: monde.tic - 1, avant, milieu, apres: H.tresor[0], q, faim: H.faim, faimAvant, attendu, plafond, phi: monde.phi[0][c], ecart: ecartRelatif(matiere(monde, 0), m1) });
    assert.equal(H.cellule, c, 'le cœur reste au centre du disque');
  }
  return { suivi, m0, m1 };
}

test('cœurs : rendreTresor = 1, après 3 pouls de faim le cœur rend au plus gCoeur·(φC − φ_c)⁺·dt par tic au stock de sa cellule ; éteint, il garde son trésor', () => {
  const sans = jouerAffame(0).suivi;
  assert.ok(sans.every(s => s.apres === 30), 'interrupteur éteint : le trésor reste à 30');
  const { suivi } = jouerAffame(1);
  const premier = suivi.findIndex(s => s.q > 0);
  assert.ok(premier > 0, 'le cœur rend son trésor');
  // la faim passe à 3 au tic 179 (fin du 3e pouls) : le rendu commence à ce tic, comme la migration, jamais avant
  assert.ok(suivi.slice(0, premier).every(s => s.faim < 3 || s.faimAvant < 3), `rien n'est rendu avant 3 pouls de faim (premier rendu au tic ${suivi[premier].tic})`);
  assert.equal(suivi[premier].tic, 179);
  for (const s of suivi) {
    assert.ok(s.apres >= 0, `tic ${s.tic} : trésor ${s.apres}`);
    assert.ok(Math.abs(s.q - s.attendu) <= 1e-12 * Math.max(1, s.milieu), `tic ${s.tic} : rendu ${s.q}, attendu ${s.attendu}`);
    assert.ok(s.q <= s.plafond + 1e-12, `tic ${s.tic} : rendu ${s.q} au-delà de g·(φC − φ)⁺·dt = ${s.plafond}`);
    assert.ok(s.phi <= 1.5 + 1e-12, `tic ${s.tic} : le rendu porte la cellule du cœur à φ = ${s.phi}, au-dessus de φC`);
  }
  const fin = suivi[suivi.length - 1];
  console.log(`rendreTresor : trésor 30 → ${fin.apres.toFixed(3)} en 600 tics, premier rendu au tic ${suivi[premier].tic}`);
  assert.ok(fin.apres < 15, `le cœur affamé a rendu au moins la moitié de son trésor (${fin.apres.toFixed(3)} sur 30)`);
  assert.ok(suivi.every(s => s.ecart <= 1e-9), `matière exacte (écart au pire ${Math.max(...suivi.map(s => s.ecart))})`);
});
