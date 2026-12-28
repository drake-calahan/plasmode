// J3-22 Le Phage (cahier du J3, partie 2 § 2.4 et § 4 ; § 20 du modèle de la conception ; lot R4).
// Mesure : sur la scène neuve scenePhage({ graine, sphincter }) (src/logique/scenes.js) : un organisme en ligne de 40
// cellules sur une colonie infectée, avec ou sans un Sphincter fermé à la cellule 20 (fabriqué par le drapeau de la
// partie 3). Six points au cahier, graines 1 à 10, 10 sur 10 :
//   1. à chaque tic et sur chaque cellule, Σ q_e ≤ ι_i·σ_i à 1e-12 ;
//   2. ι ∈ [0 ; 1] après chaque tic ;
//   3. la matière est exacte, et la ligne « Mort par Phage » égale la matière des cellules mortes du Phage ;
//   4. une cellule à ι > 0,5 pendant 30 tics de suite meurt au 30e ; une cellule qui repasse à ι ≤ 0,5 au 29e ne meurt pas ;
//   5. avec le Sphincter fermé, ι en aval (cellules 21 à 40) reste sous 0,05 à partir de 3 pouls (180 tics) après la
//      fermeture ;
//   6. deux processus donnent la même empreinte de ι et de tPhage à 1 200 tics.
// Et le contrat de la partie 2 § 5 : `phage.source` du JSON d'un lieu (chargerLieu), champ 40 de la trame (round(255·ι)
// sur les cellules révélées au joueur, 0 ailleurs), événement mortPhage {cellules} (une fois par pouls où il y en a).
//
// Lectures du lot R4 (Choix portés au directeur, docs/v2/j3/lot-r4.md) :
// - point 1 : la sortie infectée de la cellule i (Σ q_e, monde.travail.phage.qSortant) est bornée par ι_i·σ_i (ι lu par
//   la propagation, σ du début du transport), et Σ q_e recalculé ici de la règle (F_e lus dans monde.travail.fluxSortant,
//   f_i = min(1 ; O_i/σ_i)) l'est aussi ; l'étiquette reçue par toutes les cellules n'excède pas l'étiquette envoyée ;
//   et chaque arête emporte au plus ι_i·F_e (q_e = ι_i·F_e·σ_i·f_i/O_i, et σ_i·f_i ≤ O_i) ;
// - point 3 : la tolérance de la matière exacte est celle des essais de matière du J3 (1e-12 en relatif, par nutriment,
//   à chaque tic) ; « les cellules mortes du Phage » sont les cellules qui meurent avec tPhage ≥ 30 (relevées au crochet
//   auDeces de monde.js, avant que leurs champs ne soient remis à zéro), leur matière celle de mourirAuSol (corps.js) ;
// - point 4 : ι est posé à la main sur une cellule de l'aval (la 35, puis la 36), avant chaque tic, loin de l'infection
//   (qui n'y arrive pas avant le tic 400 : point 5, témoin) ; on vérifie qu'après chaque tic ι y est bien > 0,5 ;
// - point 5 : la fermeture est au tic 0 (scenePhage) ; « en aval », les cellules 21 à 40 que l'organisme tient. Le
//   témoin sans Sphincter doit, lui, passer 0,05 en aval, sinon le point ne dit rien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { avancer, matiere, auDeces } from '../src/logique/monde.js';
import { scenePhage, LIGNE_PHAGE } from '../src/logique/scenes.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { tailleTrame, disposition, EVENEMENTS } from '../src/logique/trame-format.js';
import { PHAGE, marquerMortsPhage, travailPhage, cumulerFlux, preparerPhage, propagerPhage } from '../src/logique/rivales/phage.js';
import { naitre } from '../src/logique/corps.js';
import { FACTEUR_FERME, FACTEUR_OUVERT } from '../src/logique/organes/organes.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const GRAINES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TICS = 1200;

// la matière d'une cellule qui meurt au sol (forme de mourirAuSol, corps.js), nutriment k
function matiereCellule(monde, org, i, k) {
  const P = org.P, mi = monde.m[i], vi = monde.vol[i];
  return P.composition[k] * mi + monde.mtEcart[k][i] + (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];
}

// joue TICS tics de scenePhage et relève les points 1, 2, 3 et 5
function jouer(graine, sphincter) {
  const { monde, org, cellules } = scenePhage({ graine, sphincter });
  const K = monde.K, depart = [], pireMatiere = new Array(K).fill(0);
  for (let k = 0; k < K; k++) depart.push(matiere(monde, k));
  const mortes = new Array(K).fill(0);
  let nMortes = 0;
  auDeces(monde, (m, o, i) => {
    if (m.tPhage[i] < PHAGE.tics) return;
    nMortes++;
    for (let k = 0; k < K; k++) mortes[k] += matiereCellule(m, o, i, k);
  });
  let pire1 = -Infinity, pire1Regle = -Infinity, pireArete = -Infinity, pireEtiquette = -Infinity, hors = 0, horsDetail = null;
  let aval = 0, avalTic = -1, avalMax = 0, cellulesEvenement = 0, evenements = 0;
  for (let t = 1; t <= TICS; t++) {
    avancer(monde);
    const W = monde.travail.phage, fs = monde.travail.fluxSortant, io = monde.iota;
    // point 1
    let envoye = 0, recu = 0;
    for (let i = 0; i < monde.N; i++) {
      const s = W.sigmaAvant[i], li = W.iotaLu[i];
      pire1 = Math.max(pire1, W.qSortant[i] - li * s);
      let O = 0; for (let d = 0; d < 8; d++) O += fs[8 * i + d];
      if (s > 0 && O > 0) { const f = Math.min(1, O / s); let q = 0; for (let d = 0; d < 8; d++) q += li * s * f * fs[8 * i + d] / O; pire1Regle = Math.max(pire1Regle, q - li * s); }
      // q_e de chaque arête tel que la propagation l'envoie (ι lu × F_e × la part c_e/F_e) : jamais plus que ι_i·F_e
      for (let d = 0; d < 8; d++) { const F = fs[8 * i + d]; if (F > 0) pireArete = Math.max(pireArete, li * F * W.part[i] - li * F); }
      envoye += W.qSortant[i]; recu += W.qEntrant[i];
    }
    pireEtiquette = Math.max(pireEtiquette, recu - envoye);
    // point 2
    for (let i = 0; i < monde.N; i++) { const v = io[i]; if (!(v >= 0 && v <= 1)) { hors++; if (horsDetail === null) horsDetail = { t, i, v }; } }
    // point 3
    for (let k = 0; k < K; k++) pireMatiere[k] = Math.max(pireMatiere[k], Math.abs(matiere(monde, k) - depart[k]) / depart[k]);
    // point 5 (et le témoin)
    if (t >= 180) {
      for (let n = 20; n < 40; n++) { const i = cellules[n]; if (monde.proprio[i] === org.id) { aval = Math.max(aval, io[i]); } }
      if (avalTic < 0 && aval >= 0.05) avalTic = t;
    }
    avalMax = Math.max(avalMax, aval);
    for (const e of monde.evenements) if (e.type === 'mortPhage') { evenements++; cellulesEvenement += e.cellules; assert.equal(e.tic % 60, 59, 'mortPhage : à la fin d\'un pouls'); }
    monde.evenements.length = 0;
  }
  const ligne = new Array(K).fill(0);
  for (let id = 1; id < monde.organismes.length; id++) { const o = monde.organismes[id]; for (let k = 0; k < K; k++) ligne[k] += o.etatJ2.mortPhage[k]; }
  return { pire1, pire1Regle, pireArete, pireEtiquette, hors, horsDetail, pireMatiere, depart, mortes, nMortes, ligne, aval: avalMax, avalTic, evenements, cellulesEvenement };
}

const parties = new Map();
function partie(graine, sphincter) {
  const cle = `${graine}/${sphincter}`;
  if (!parties.has(cle)) parties.set(cle, jouer(graine, sphincter));
  return parties.get(cle);
}

test('J3-22 (1) : à chaque tic et sur chaque cellule, Σ q_e ≤ ι_i·σ_i à 1e-12 ; l\'étiquette reçue n\'excède pas l\'envoyée (graines 1 à 10, avec et sans Sphincter)', () => {
  for (const g of GRAINES) for (const s of [false, true]) {
    const r = partie(g, s);
    assert.ok(r.pire1 <= 1e-12, `graine ${g}, Sphincter ${s} : Σ q_e − ι·σ = ${r.pire1}`);
    assert.ok(r.pire1Regle <= 1e-12, `graine ${g}, Sphincter ${s} : (règle recalculée) Σ q_e − ι·σ = ${r.pire1Regle}`);
    assert.ok(r.pireEtiquette <= 1e-12, `graine ${g}, Sphincter ${s} : reçu − envoyé = ${r.pireEtiquette}`);
    // (ajout du lot R4 après la mutation nommée par la partie 2 § 6.1 : « f_i ôté de q_e » laisse Σ q_e = ι_i·σ_i, à la
    // borne, et passait les trois assertions d'avant ; elle fait porter à chaque arête plus que son flux)
    assert.ok(r.pireArete <= 1e-12, `graine ${g}, Sphincter ${s} : q_e − ι_i·F_e = ${r.pireArete}`);
  }
});

test('J3-22 (2) : ι ∈ [0 ; 1] après chaque tic, sur toute la maille (graines 1 à 10, avec et sans Sphincter)', () => {
  for (const g of GRAINES) for (const s of [false, true]) {
    const r = partie(g, s);
    assert.equal(r.hors, 0, `graine ${g}, Sphincter ${s} : ${JSON.stringify(r.horsDetail)}`);
  }
});

test('J3-22 (3) : la matière est exacte, et la ligne « Mort par Phage » égale la matière des cellules mortes du Phage (graines 1 à 10)', () => {
  for (const g of GRAINES) for (const s of [false, true]) {
    const r = partie(g, s);
    for (let k = 0; k < 2; k++) {
      assert.ok(r.pireMatiere[k] <= 1e-12, `graine ${g}, Sphincter ${s}, k ${k} : écart relatif de matière ${r.pireMatiere[k]}`);
      // (ajout après contre-r4.md, m3 : avec 1e7 S par case de gisement, la matière de S au départ valait 30 000 086,4 et
      // l'écart relatif de 1e-12 laissait passer 3e-5 S, et une fuite de 1e-9 S par tic ; l'écart se rapporte à une matière
      // à l'échelle de la scène)
      assert.ok(r.depart[k] <= 1000, `graine ${g}, Sphincter ${s}, k ${k} : matière de départ ${r.depart[k]} (au plus 1 000, sinon l'écart relatif est dilué)`);
      assert.ok(Math.abs(r.ligne[k] - r.mortes[k]) <= 1e-9 * Math.max(1, r.mortes[k]), `graine ${g}, Sphincter ${s}, k ${k} : ligne ${r.ligne[k]}, cellules mortes ${r.mortes[k]}`);
    }
    assert.ok(r.nMortes >= 3, `graine ${g}, Sphincter ${s} : des morts du Phage (${r.nMortes})`);
    assert.ok(r.ligne[1] > 0, `graine ${g}, Sphincter ${s} : la ligne « Mort par Phage » compte du P`);
    assert.equal(r.cellulesEvenement, r.nMortes, `graine ${g}, Sphincter ${s} : mortPhage {cellules} compte les morts (${r.evenements} événements)`);
  }
});

test('J3-22 (4) : une cellule à ι > 0,5 pendant 30 tics de suite meurt au 30e ; une cellule qui repasse à ι ≤ 0,5 au 29e ne meurt pas (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    const { monde, org, cellules } = scenePhage({ graine: g });
    const a = cellules[34], b = cellules[36];   // les cellules 35 et 37
    for (let t = 1; t <= 30; t++) {
      monde.iota[a] = 1;
      monde.iota[b] = t === 29 ? 0 : 1;
      avancer(monde);
      if (t < 30) {
        assert.equal(monde.proprio[a], org.id, `graine ${g} : la cellule 35 vit après ${t} tics`);
        assert.ok(monde.iota[a] > PHAGE.seuil, `graine ${g}, tic ${t} : ι de la cellule 35 > 0,5 (${monde.iota[a]})`);
        assert.equal(monde.tPhage[a], t, `graine ${g} : tPhage de la cellule 35 après ${t} tics`);
      }
      if (t !== 29) assert.ok(monde.iota[b] > PHAGE.seuil, `graine ${g}, tic ${t} : ι de la cellule 37 > 0,5 (${monde.iota[b]})`);
    }
    assert.equal(monde.proprio[a], 0, `graine ${g} : la cellule 35 meurt au 30e tic`);
    assert.equal(monde.proprio[b], org.id, `graine ${g} : la cellule 37 (ι ≤ 0,5 au 29e) vit`);
    assert.equal(monde.tPhage[b], 1, `graine ${g} : tPhage de la cellule 37 repart de 0 au 29e`);
    assert.ok(org.etatJ2.mortPhage[0] > 0 && org.etatJ2.mortPhage[1] > 0, `graine ${g} : la cellule 35 est à la ligne « Mort par Phage »`);
  }
});

// (ajout du lot R4, après les mutations P8, P9 et P13 de tools/sondes/mutations-r4.mjs : le seuil est strict, ι = 0,5 ne
// compte pas ; l'essai d'avant, qui pose ι à la main avant le tic, ne peut pas tenir ι = 0,5 exactement après le tic)
test('J3-22 (4, seuil) : marquerMortsPhage — ι = 0,5 remet tPhage à 0 ; ι > 0,5 au 30e tic de suite marque la cellule', () => {
  const { monde, cellules } = scenePhage({ graine: 1 });
  avancer(monde);
  const a = cellules[30], b = cellules[31], W = monde.travail.phage;
  monde.iota[a] = 0.5; monde.tPhage[a] = 29;
  monde.iota[b] = 0.5000001; monde.tPhage[b] = 29;
  marquerMortsPhage(monde);
  assert.equal(monde.tPhage[a], 0, 'ι = 0,5 : tPhage revient à 0');
  assert.equal(monde.tPhage[b], 30, 'ι > 0,5 : tPhage à 30');
  assert.equal(W.nMorts, 1); assert.equal(W.morts[0], b, 'la cellule à 30 tics est marquée, et elle seule');
  assert.equal(monde.travail.mourante[b], 1); assert.equal(monde.travail.mourante[a], 0);
  monde.travail.mourante[b] = 0; W.nMorts = 0;
});

// (ajout du lot R4, après les mutations P2 et P16 de tools/sondes/mutations-r4.mjs : dans scenePhage, les seules cases du
// gisement sont les trois sources ; ici les sources sont déplacées au bout de la ligne, et la colonie n'a plus que des
// absorbeuses)
test('J3-22 (source) : les trois sources sont à ι = 1 ; une cellule qui absorbe sur le gisement de la source prend ι ≥ 0,5', () => {
  const { monde, cellules } = scenePhage({ graine: 1 });
  const Ph = monde.etatJ2.phage;
  Ph.source = [cellules[35], cellules[36], cellules[37]];
  avancer(monde);
  for (const i of Ph.source) assert.ok(monde.iota[i] > 0.9, `source ${i} : ι ${monde.iota[i]}`);
  let absorbeuses = 0;
  for (let n = 0; n < 3; n++) {
    const i = cellules[n];
    if (monde.travail.absorbe[i] > 0) { absorbeuses++; assert.ok(monde.iota[i] >= 0.45, `cellule ${n + 1} absorbe : ι ${monde.iota[i]}`); }
  }
  assert.ok(absorbeuses > 0, 'des cellules absorbent sur la colonie');
  assert.equal(monde.iota[cellules[20]], 0, 'loin de tout : ι = 0');
});

// (ajout du lot R4, après la mutation P6 de tools/sondes/mutations-r4.mjs : dans scenePhage, le flux qui compte va vers le
// cœur, à l'est ; un flux vers l'ouest perdu ne s'y voit pas)
test('J3-22 (flux) : cumulerFlux range F > 0 du côté de a vers b, et F < 0 du côté de b vers a, en matière par tic', () => {
  const { monde, cellules } = scenePhage({ graine: 1 });
  travailPhage(monde);
  const fs = monde.travail.fluxSortant, i = cellules[10], j = cellules[11], d = monde.voisin.indexOf(j - i), dt = monde.dt;
  const liste = Int32Array.from([i, j]), ea = Int32Array.from([0]), eb = Int32Array.from([1]), eg = Float64Array.from([2]);
  fs.fill(0);
  cumulerFlux(monde, liste, 1, ea, eb, eg, Float64Array.from([0.7, 0.2]));
  assert.ok(Math.abs(fs[8 * i + d] - dt * 2 * 0.5) < 1e-15, `de a vers b : ${fs[8 * i + d]}`);
  fs[8 * i + d] = 0;
  cumulerFlux(monde, liste, 1, ea, eb, eg, Float64Array.from([0.2, 0.7]));
  assert.ok(Math.abs(fs[8 * j + (d ^ 1)] - dt * 2 * 0.5) < 1e-15, `de b vers a : ${fs[8 * j + (d ^ 1)]}`);
  assert.equal(monde.voisin[d ^ 1], i - j);
  fs[8 * j + (d ^ 1)] = 0;
  assert.ok(fs.every(v => v === 0), 'rien d\'autre');
});

test('J3-22 (5) : avec le Sphincter fermé, ι en aval (cellules 21 à 40) reste sous 0,05 à partir de 180 tics après la fermeture ; sans Sphincter, il passe 0,05 (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    const s = partie(g, true), t = partie(g, false);
    assert.ok(s.aval < 0.05, `graine ${g} : ι en aval, Sphincter fermé : ${s.aval} (passe 0,05 au tic ${s.avalTic})`);
    assert.ok(t.aval >= 0.05, `graine ${g} : témoin sans Sphincter, ι en aval ${t.aval}`);
  }
});

// les 20 parties de tests/aides/phage.mjs (mode serie) dans un processus à part ; rend leur liste
function serieAPart(T) {
  return new Promise((ok, ko) => {
    const p = spawn('nice', ['-n', '19', process.execPath, fileURLToPath(new URL('./aides/phage.mjs', import.meta.url)), 'serie', String(T)], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
    p.on('close', code => (code === 0 ? ok(JSON.parse(out.trim().split('\n').pop())) : ko(new Error(`code ${code} : ${err}`))));
  });
}

// Refondu après contre-r4.md, m1. Forme d'avant (lot R4, 34305c4) : la graine 1 seule, avec et sans Sphincter, deux
// processus (jouerAPart) comparés par leur relevé du tic 1 200 (empreintes de ι, de tPhage et du monde) ; or la règle de
// J3-22 dit graines 1 à 10, et tPhage est nul sur toute la maille au tic 1 200 dans les 20 parties, si bien que son
// empreinte n'éprouvait rien. Forme neuve : graines 1 à 10, avec et sans Sphincter, deux processus (serieAPart) qui
// jouent chacun les 20 parties ; on compare le relevé du tic 1 200 (les assertions d'avant), celui du tic 20 (les trois
// sources y ont tPhage = 20) et la suite des empreintes de ι et de tPhage à chaque tic (tPhage non nul aux tics 1 à 29,
// et, sans Sphincter, de 1 044 à 1 174 selon la graine).
test('J3-22 (6) : deux processus donnent la même empreinte de ι et de tPhage à 1 200 tics (avec et sans Sphincter)', async () => {
  const [A, B] = await Promise.all([serieAPart(TICS), serieAPart(TICS)]);
  assert.equal(A.length, 20, 'graines 1 à 10, sans et avec Sphincter');
  for (let n = 0; n < A.length; n++) {
    const a = A[n], b = B[n], s = a.sphincter, g = a.graine;
    assert.equal(g, 1 + (n >> 1)); assert.equal(s, (n & 1) === 1);
    assert.equal(a.tic, TICS);
    assert.deepEqual(a, b, `graine ${g}, Sphincter ${s} : deux processus`);
    assert.ok(a.infectees > 0 && a.max > 0, `graine ${g}, Sphincter ${s} : de l'étiquette à 1 200 tics (${a.infectees} cellules)`);
    assert.equal(a.t20.tic, 20);
    assert.ok(a.t20.tPhageNonNuls > 0, `graine ${g}, Sphincter ${s} : tPhage non nul au tic 20 (${a.t20.tPhageNonNuls} cellules)`);
    assert.ok(a.ticsTPhage >= 29, `graine ${g}, Sphincter ${s} : tPhage non nul à ${a.ticsTPhage} tics`);
  }
});

const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

test('J3-22 (lieu) : chargerLieu pose le Phage de `phage.source` (trois cellules) ; un lieu sans Phage n\'en a pas', () => {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiPhage'; d.acte = 2; d.nutriments = 2;
  const g = d.gisements[0];
  d.phage = { source: [{ x: g.x - 1, y: g.y }, { x: g.x, y: g.y }, { x: g.x + 1, y: g.y }] };
  const m = chargerLieu(d, { graine: 1 });
  assert.deepEqual(m.etatJ2.phage.source, d.phage.source.map(p => p.y * m.L + p.x));
  assert.ok(m.iota instanceof Float64Array && m.iota.length === m.N, 'le champ iota : Float64 × N');
  assert.ok(m.tPhage instanceof Uint8Array && m.tPhage.length === m.N, 'le champ tPhage : Uint8 × N');
  const e = chargerLieu(lireJSON('eveil'), { graine: 1 });
  assert.equal(e.etatJ2.phage, undefined, 'Éveil : aucun Phage');
});

test('J3-22 (trame) : champ 40 = round(255·ι) sur les cellules révélées du joueur, 0 ailleurs ; événement mortPhage, code 49', () => {
  assert.equal(EVENEMENTS.mortPhage, 49);
  const { monde, org, cellules } = scenePhage({ graine: 1 });
  for (let t = 0; t < 120; t++) { avancer(monde); monde.evenements.length = 0; }
  // (ajout du lot R4, après la mutation P14 de tools/sondes/mutations-r4.mjs : toutes les cellules du joueur sont révélées
  // dans scenePhage ; une cellule infectée est cachée à la main, pour que « révélées » se voie)
  const cachee = cellules.find(i => monde.iota[i] > 0.01);
  assert.ok(cachee !== undefined, 'une cellule infectée');
  org.revele[cachee] = 0;
  const tampon = new ArrayBuffer(tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]), d = disposition(monde.L, monde.H);
  ecrireTrame(E, 0);
  const ph = new Uint8Array(tampon, d.parties.phage.decalage, d.parties.phage.nombre), revele = org.revele;
  let vues = 0, infectees = 0;
  for (let i = 0; i < monde.N; i++) {
    const vue = revele[i] !== 0 && monde.proprio[i] !== 0, attendu = vue ? Math.round(255 * monde.iota[i]) : 0;
    assert.equal(ph[i], attendu, `cellule ${i}`);
    if (vue) vues++;
    if (attendu > 0) infectees++;
  }
  assert.ok(vues > 0 && infectees > 0, `des cellules vues (${vues}) et infectées (${infectees})`);
  assert.equal(ph[cachee], 0, 'une cellule cachée : 0');
  assert.ok(cellules.length === LIGNE_PHAGE.n);
});

// le stock mobile Σ_k (capacite·m + capaciteVeine·vol)·φ de la cellule i (la forme de σ_i du lot R4, lot-r4.md § 4.4),
// recalculé ici
function stockMobile(monde, i) {
  const P = monde.organismes[monde.proprio[i]].P; let t = 0;
  for (let k = 0; k < monde.K; k++) t += (P.capacite[k] * monde.m[i] + P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i];
  return t;
}

// (ajout après contre-r4.md, m2 : la mutation C8 (ι non remis à 0 à la mort) et la mutation C9 (tPhage de même)
// survivaient à tous les essais ; ι et tPhage sont des champs vivants, « 0 à la naissance et à la mort », lot-r4.md § 1.2)
test('J3-22 (mort, repousse) : une cellule morte du Phage a ι = 0 et tPhage = 0 ; repoussée à la même place, elle repart de 0 (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    const { monde, org, cellules } = scenePhage({ graine: g });
    const a = cellules[34];
    for (let t = 1; t <= 30; t++) { monde.iota[a] = 1; avancer(monde); }
    assert.equal(monde.proprio[a], 0, `graine ${g} : la cellule 35 meurt au 30e tic`);
    assert.equal(monde.iota[a], 0, `graine ${g} : ι de la cellule morte`);
    assert.equal(monde.tPhage[a], 0, `graine ${g} : tPhage de la cellule morte`);
    assert.ok(naitre(monde, org, a, 1), `graine ${g} : la cellule 35 repousse`);
    assert.equal(monde.iota[a], 0, `graine ${g} : ι de la cellule repoussée`);
    assert.equal(monde.tPhage[a], 0, `graine ${g} : tPhage de la cellule repoussée`);
    avancer(monde);
    assert.equal(monde.proprio[a], org.id, `graine ${g} : la cellule repoussée vit un tic de plus`);
    assert.equal(monde.tPhage[a], 0, `graine ${g} : tPhage de la cellule repoussée après un tic (ι = ${monde.iota[a]})`);
    assert.ok(monde.iota[a] <= PHAGE.seuil, `graine ${g} : ι de la cellule repoussée après un tic : ${monde.iota[a]}`);
  }
});

// (ajout après contre-r4.md, m2 : la mutation C11 (σ_i pris à la fin du transport) survivait ; elle laisse Σ q_e intact
// tant que O_i < σ_i, mais change σ_i,reste = σ_i − O_i, donc le mélange)
test('J3-22 (σ) : σ_i est le stock mobile du début du transport, σ_j,nouveau celui de sa fin ; le mélange les lit (Choix du lot, lot-r4.md § 4.4)', () => {
  // 1. dans une partie : l'étape « transport » enveloppée, le stock relevé avant et après elle
  {
    const { monde } = scenePhage({ graine: 1 });
    const e = monde.etapes.find(x => x.nom === 'transport'), f = e.fonction;
    const avant = new Map(), apres = new Map();
    e.fonction = m => {
      avant.clear(); apres.clear();
      const o = m.organismes[1];
      for (let a = 0; a < o.n; a++) avant.set(o.liste[a], stockMobile(m, o.liste[a]));
      f(m);
      for (let a = 0; a < o.n; a++) apres.set(o.liste[a], stockMobile(m, o.liste[a]));
    };
    let differents = 0;
    for (let t = 1; t <= 60; t++) {
      avancer(monde); monde.evenements.length = 0;
      const W = monde.travail.phage;
      for (const [i, s] of avant) {
        assert.ok(Math.abs(W.sigmaAvant[i] - s) <= 1e-12 * Math.max(1, s), `tic ${t}, cellule ${i} : σ du début ${W.sigmaAvant[i]}, attendu ${s}`);
        const sn = apres.get(i);
        assert.ok(Math.abs(W.sigmaApres[i] - sn) <= 1e-12 * Math.max(1, sn), `tic ${t}, cellule ${i} : σ de la fin ${W.sigmaApres[i]}, attendu ${sn}`);
        if (Math.abs(s - sn) > 1e-6) differents++;
      }
    }
    assert.ok(differents > 0, 'le transport change σ (sinon l\'essai ne dit rien)');
  }
  // 2. propagerPhage seul : le transport déplace F de S de la cellule i à sa voisine j ; ι_i et ι_j se calculent de σ du
  // début (reste) et de σ de la fin (dénominateur ; σ_j,nouveau = σ_j,reste + c, les deux lectures du dénominateur
  // s'accordent)
  {
    const { monde, cellules } = scenePhage({ graine: 1 });
    avancer(monde); monde.evenements.length = 0;
    const i = cellules[25], j = cellules[26], d = monde.voisin.indexOf(j - i), P = monde.organismes[monde.proprio[i]].P;
    assert.ok(d >= 0);
    assert.equal(monde.travail.organes.facteurG[i], 1); assert.equal(monde.travail.organes.facteurG[j], 1);
    monde.iota[i] = 0.6; monde.iota[j] = 0.2;
    preparerPhage(monde);
    const sAi = stockMobile(monde, i), sAj = stockMobile(monde, j);
    assert.equal(monde.travail.phage.sigmaAvant[i], sAi);
    const qi = P.capacite[0] * monde.m[i] + P.capaciteVeine[0] * monde.vol[i], qj = P.capacite[0] * monde.m[j] + P.capaciteVeine[0] * monde.vol[j];
    const F = 0.3 * qi * monde.phi[0][i];
    monde.phi[0][i] -= F / qi; monde.phi[0][j] += F / qj;
    monde.travail.fluxSortant[8 * i + d] = F;
    propagerPhage(monde);
    const sNi = stockMobile(monde, i), sNj = stockMobile(monde, j);
    const croitre = v => v + PHAGE.taux * v * (1 - v) * monde.dt;
    const resteI = sAi - F, attenduI = croitre(0.6 * resteI / Math.max(sNi, resteI));
    const attenduJ = croitre((0.2 * sAj + 0.6 * F) / Math.max(sNj, sAj + F));
    assert.ok(Math.abs(monde.iota[i] - attenduI) <= 1e-12, `ι_i ${monde.iota[i]}, attendu ${attenduI}`);
    assert.ok(Math.abs(monde.iota[j] - attenduJ) <= 1e-12, `ι_j ${monde.iota[j]}, attendu ${attenduJ}`);
  }
});

// (lot R34b, décision 105 a : l'étiquette du Phage est multipliée par facteurG seulement sur une arête de Sphincter
// fermé (× 0,02) ; sur un Sphincter ouvert, elle suit le flux seul. Avant (lot R4, Choix) : q_e·min(facteurG_i ;
// facteurG_j) sur toute arête, donc × 0,8 sur un Sphincter ouvert)
test('J3-22 (Sphincter, décision 105 a) : l\'étiquette × 0,02 sur une arête de Sphincter fermé ; sur un Sphincter ouvert, elle suit le flux seul', () => {
  const croitre = (monde, v) => v + PHAGE.taux * v * (1 - v) * monde.dt;
  // [facteurG_i, facteurG_j, facteur attendu de l'étiquette]
  const cas = [
    [1, 1, 1], [FACTEUR_OUVERT, FACTEUR_OUVERT, 1], [FACTEUR_OUVERT, 1, 1], [1, FACTEUR_OUVERT, 1],
    [FACTEUR_FERME, FACTEUR_FERME, FACTEUR_FERME], [FACTEUR_FERME, 1, FACTEUR_FERME], [FACTEUR_OUVERT, FACTEUR_FERME, FACTEUR_FERME],
  ];
  for (const [gi, gj, attendu] of cas) {
    const { monde, cellules } = scenePhage({ graine: 1 });
    avancer(monde); monde.evenements.length = 0;
    const i = cellules[25], j = cellules[26], d = monde.voisin.indexOf(j - i), P = monde.organismes[monde.proprio[i]].P;
    const fG = monde.travail.organes.facteurG;
    fG[i] = gi; fG[j] = gj;
    monde.iota[i] = 0.6; monde.iota[j] = 0.2;
    preparerPhage(monde);
    const sAj = stockMobile(monde, j);
    const qi = P.capacite[0] * monde.m[i] + P.capaciteVeine[0] * monde.vol[i], qj = P.capacite[0] * monde.m[j] + P.capaciteVeine[0] * monde.vol[j];
    const F = 0.3 * qi * monde.phi[0][i];
    monde.phi[0][i] -= F / qi; monde.phi[0][j] += F / qj;
    monde.travail.fluxSortant[8 * i + d] = F;
    propagerPhage(monde);
    const sNj = stockMobile(monde, j);
    const attenduJ = croitre(monde, (0.2 * sAj + attendu * 0.6 * F) / Math.max(sNj, sAj + F));
    assert.ok(Math.abs(monde.iota[j] - attenduJ) <= 1e-12, `facteurG ${gi} et ${gj} : ι_j ${monde.iota[j]}, attendu ${attenduJ} (étiquette × ${attendu})`);
  }
});
