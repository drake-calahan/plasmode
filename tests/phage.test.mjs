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
import { PHAGE } from '../src/logique/rivales/phage.js';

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
  let pire1 = -Infinity, pire1Regle = -Infinity, pireEtiquette = -Infinity, hors = 0, horsDetail = null;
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
  return { pire1, pire1Regle, pireEtiquette, hors, horsDetail, pireMatiere, mortes, nMortes, ligne, aval: avalMax, avalTic, evenements, cellulesEvenement };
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

test('J3-22 (5) : avec le Sphincter fermé, ι en aval (cellules 21 à 40) reste sous 0,05 à partir de 180 tics après la fermeture ; sans Sphincter, il passe 0,05 (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    const s = partie(g, true), t = partie(g, false);
    assert.ok(s.aval < 0.05, `graine ${g} : ι en aval, Sphincter fermé : ${s.aval} (passe 0,05 au tic ${s.avalTic})`);
    assert.ok(t.aval >= 0.05, `graine ${g} : témoin sans Sphincter, ι en aval ${t.aval}`);
  }
});

// la partie de tests/aides/phage.mjs dans un processus à part ; rend sa ligne JSON
function jouerAPart(T, graine, sphincter) {
  return new Promise((ok, ko) => {
    const p = spawn('nice', ['-n', '19', process.execPath, fileURLToPath(new URL('./aides/phage.mjs', import.meta.url)), String(T), String(graine), sphincter ? '1' : '0'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
    p.on('close', code => (code === 0 ? ok(JSON.parse(out.trim().split('\n').pop())) : ko(new Error(`code ${code} : ${err}`))));
  });
}

test('J3-22 (6) : deux processus donnent la même empreinte de ι et de tPhage à 1 200 tics (avec et sans Sphincter)', async () => {
  for (const s of [false, true]) {
    const [a, b] = await Promise.all([jouerAPart(TICS, 1, s), jouerAPart(TICS, 1, s)]);
    assert.equal(a.tic, TICS);
    assert.deepEqual(a, b, `Sphincter ${s} : deux processus`);
    assert.ok(a.infectees > 0 && a.max > 0, `Sphincter ${s} : de l'étiquette à 1 200 tics (${a.infectees} cellules)`);
  }
});

const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

test('J3-22 (lieu) : chargerLieu pose le Phage de `phage.source` (trois cellules) ; un lieu sans Phage n\'en a pas', () => {
  const d = lireJSON('eveil');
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
  assert.ok(cellules.length === LIGNE_PHAGE.n);
});
