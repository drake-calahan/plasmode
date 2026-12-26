// Cahier du jalon 1, § 7.4, tâche 6 : les étapes à effet sur le monde jouent au même tic pour tous. Chaque étape lit
// l'état du début de l'étape et toute somme sur les organismes se fait par numéro croissant : l'ordre de service des
// organismes (la rotation) ne change aucun résultat. Pointes servies par tic de naissance (la cellule i note ses voisines
// aux tics où tic − ne0 ≡ 0 mod 4) ; à égalité exacte de la meilleure note, aucune voisine n'est choisie. Croissance en
// deux phases (demandes, puis la cellule va au plus grand min_k chantier/comp_k ; à égalité exacte, elle reste vide).
// Morts en deux phases (une voisine qui meurt au même tic ne reçoit rien). Une cellule coupée laisse du mucus. La passe
// des structures de l'organisme o a lieu aux tics ≡ 2o − 1 (mod 10).
// Tâche 7 : le cap continu (interrupteur capContinu) garde la symétrie miroir ; le test miroir tourne interrupteur éteint
// puis allumé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, empreinteMonde, ordre, arete, soumettre, rangerAnnonces } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { evaluerPointes } from '../src/logique/pointes.js';
import { bourgeonner, releverMorts, enterrer } from '../src/logique/croissance.js';
import { sceneDeuxOrganismes, sceneContact, sceneDuelMiroir } from '../src/logique/scenes.js';
import { lireStructures } from '../src/logique/structures/api.js';
import { parametres } from '../src/logique/parametres.js';
import { E_PASSE } from '../src/logique/structures/etat.js';

// b = 0 (pas de bruit de longueur), bruit des pointes nul, solveur à 1e-12, aucune exploratrice (aucune candidate)
const FIXE = { wBruit: 0, tolerance: 1e-12, phiExploratrice: 1e9 };
// direction miroir (x → −x) de chaque direction d : 0 E, 1 O, 2 S, 3 N, 4 SE, 5 NO, 6 SO, 7 NE
const MIROIR_D = [1, 0, 2, 3, 6, 7, 4, 5];
const AXE = 16, LM = 33, HM = 15;
const proche = (a, b) => Math.abs(a - b) <= 1e-9 * (1 + Math.abs(a));

/** Valeurs de départ d'une cellule, symétriques par rapport à la colonne AXE. */
function remplirCellule(monde, org, x, y) {
  const i = y * monde.L + x, v = 1 + 0.05 * Math.abs(x - AXE) + 0.03 * y;
  if (!naitre(monde, org, i, v)) throw new Error(`(${x}, ${y}) non libre`);
  monde.phi[0][i] = 0.6 + 0.02 * Math.abs(x - AXE); monde.provision[0][i] = 0.3 * v;
}
/** Une pointe prête qui vise sa voisine `d`, sans être notée à ce tic (ne0 = −1), chantier 1,5 × prix. */
function pointePrete(monde, org, x, y, d) {
  const i = y * monde.L + x;
  monde.front[i] = 1; monde.bdir[i] = d; monde.ne[i] = -1; monde.chantier[0][i] = 1.5 * org.P.composition[0] * org.P.mNeuve;
}

/**
 * État miroir à un organisme (33 × 15, axe x = 16) : un rectangle x 9..23, y 3..11, le cœur en (16, 4), des murs en
 * (16, 6) et (16, 8) ; la cellule (16, 7) est libre et deux pointes prêtes, (15, 7) et (17, 7), la demandent ensemble
 * (naissance disputée : égalité exacte des chantiers) ; trois cellules voisines meurent, (15, 10), (16, 10), (17, 10)
 * (partage des mortes : chacune donne à ses seules voisines vivantes).
 */
function miroirUn(surcharges = FIXE) {
  const monde = creerMonde({ largeur: LM, hauteur: HM, graine: 4 });
  installerRegles(monde, { structures: false });
  const L = monde.L; monde.mur[6 * L + AXE] = 1; monde.mur[8 * L + AXE] = 1;
  const org = creerCorps(monde, { surcharges });
  for (let y = 3; y <= 11; y++) for (let x = 9; x <= 23; x++) if (!monde.mur[y * L + x] && !(x === AXE && y === 7)) remplirCellule(monde, org, x, y);
  placerCoeur(monde, org, 4 * L + AXE);
  pointePrete(monde, org, 15, 7, 0); pointePrete(monde, org, 17, 7, 1);
  for (const x of [15, 16, 17]) monde.m[10 * L + x] = 0.5 * org.P.mMort;
  mucusMiroir(monde);
  // (16, 3), sur l'axe, au bord : son nord bloqué par du mucus frais, cap vers le nord ; nord-est et nord-ouest, seules
  // admises, sont à égalité exacte (même note ; même |e + cap × u| avec le cap continu) : aucune n'est choisie
  monde.mucus[2 * L + AXE] = 0.9; monde.capY[3 * L + AXE] = -256;
  return { monde, orgs: [org], miroirOrg: [0, 1] };
}

/**
 * État miroir à deux organismes : l'un à l'ouest (x 9..15), l'autre son image à l'est (x 17..23, cellules créées dans
 * l'ordre miroir), séparés par une colonne de murs en x = 16 percée en (16, 7) ; chacun a son cœur, (12, 7) et (20, 7),
 * et une pointe prête vers le trou, qu'ils demandent ensemble.
 */
function miroirDeux(surcharges = FIXE) {
  const monde = creerMonde({ largeur: LM, hauteur: HM, graine: 4 });
  installerRegles(monde, { structures: false });
  const L = monde.L;
  for (let y = 1; y < HM - 1; y++) if (y !== 7) monde.mur[y * L + AXE] = 1;
  const a = creerCorps(monde, { surcharges }), b = creerCorps(monde, { surcharges });
  for (let y = 3; y <= 11; y++) for (let x = 9; x <= 15; x++) { remplirCellule(monde, a, x, y); remplirCellule(monde, b, 2 * AXE - x, y); }
  placerCoeur(monde, a, 7 * L + 12); placerCoeur(monde, b, 7 * L + 20);
  pointePrete(monde, a, 15, 7, 0); pointePrete(monde, b, 17, 7, 1);
  mucusMiroir(monde);
  return { monde, orgs: [a, b], miroirOrg: [0, 2, 1] };
}

/**
 * Du mucus sur les cellules libres, symétrique par rapport à la colonne AXE (sous mucusBloquant) : les notes des voisines
 * diffèrent, les pointes choisissent (et, cap continu allumé, g n'est pas nul : les cellules notées prennent un cap).
 */
function mucusMiroir(monde) {
  const L = monde.L;
  for (let y = 1; y < monde.H - 1; y++) for (let x = 1; x < L - 1; x++) {
    const i = y * L + x; if (monde.mur[i] || monde.proprio[i]) continue;
    monde.mucus[i] = 0.05 + 0.02 * Math.abs(x - AXE) + 0.015 * y;
  }
}

/** Écarts à la symétrie miroir (au plus `max`) : champs de cellule et d'arête, champs et état des organismes. */
function ecartsMiroir({ monde, orgs, miroirOrg }, max = 12) {
  const { L, H, front } = monde, mi = i => ((i / L) | 0) * L + (2 * AXE - i % L), e = [];
  const noter = (quoi, a, b) => { if (e.length < max) e.push(`${quoi} : ${a} contre ${b}`); };
  for (const ch of monde.champs) {
    if (ch.nom === 'pos') continue;   // (rang dans org.liste : l'ordre de création n'est pas une donnée du miroir)
    const tableaux = ch.nutriment ? monde[ch.nom] : [monde[ch.nom]];
    for (const t of tableaux) for (let y = 1; y < H - 1; y++) for (let x = 1; x < L - 1; x++) {
      const i = y * L + x, j = mi(i);
      if (ch.par === 'arete') {
        for (let k = 0; k < 4; k++) {
          // l'arête vers l'est de i a pour image l'arête vers l'ouest de j, rangée chez sa voisine et orientée en sens
          // inverse : le flux signé (Qm) change de signe ; les autres gardent leur sens
          const s = ch.nom === 'Qm' && k === 0 ? -1 : 1, a = t[4 * i + k], b = s * t[arete(monde, j, MIROIR_D[2 * k])];
          if (!proche(a, b)) noter(`${ch.nom} arête ${k} de (${x}, ${y})`, a, b);
        }
        continue;
      }
      let a = t[i], b = t[j];
      if (ch.nom === 'proprio') b = miroirOrg[b];
      else if (ch.nom === 'dir') b = b < 8 ? MIROIR_D[b] : b;
      // le cap (cx, cy) a pour image (−cx, cy) ; l'écart, un produit vectoriel cap × u, change de signe
      else if (ch.nom === 'capX' || ch.nom === 'ecart') b = -b;
      else if (ch.nom === 'bdir' || ch.nom === 'dirige') { if (front[i] !== 1) continue; if (ch.nom === 'bdir') b = MIROIR_D[b]; }
      if (!proche(a, b)) noter(`${ch.nom} en (${x}, ${y})`, a, b);
    }
  }
  for (const org of orgs) {
    const im = monde.organismes[miroirOrg[org.id]];
    // (un champ d'organisme du J2 qui n'est pas par cellule, humeur, genome, marques… : comparé case à case, sans miroir)
    for (const ch of monde.champsOrganisme) if (org[ch.nom].length !== monde.N) {
      for (let c = 0; c < org[ch.nom].length; c++) if (!proche(org[ch.nom][c], im[ch.nom][c])) noter(`${ch.nom} de ${org.id} case ${c}`, org[ch.nom][c], im[ch.nom][c]);
    }
    for (const ch of monde.champsOrganisme) if (org[ch.nom].length === monde.N) for (let i = 0; i < monde.N; i++) {
      const x = i % L; if (x === 0 || x === L - 1) continue;
      if (!proche(org[ch.nom][i], im[ch.nom][mi(i)])) noter(`${ch.nom} de ${org.id} en ${i}`, org[ch.nom][i], im[ch.nom][mi(i)]);
    }
    const comparer = (u, v, chemin) => {
      if (typeof u === 'number') { const w = /cellule$/.test(chemin) && u >= 0 ? mi(u) : u; if (!proche(w, v)) noter(`état ${chemin}`, w, v); return; }
      if (u === null || typeof u !== 'object') { if (u !== v) noter(`état ${chemin}`, u, v); return; }
      for (const cle of Object.keys(u)) comparer(u[cle], v[cle], `${chemin}.${cle}`);
    };
    comparer(org.etat, im.etat, `${org.id}`);
  }
  return e;
}

test('un tic depuis un état miroir (b = 0, bruit nul, solveur à 1e-12) rend un état symétrique à 1e-9 : naissance disputée, partage des mortes ; cap continu éteint, puis allumé', () => {
  // (éteint : les surcharges de toujours, sans l'interrupteur ; allumé : capContinu = 1)
  for (const surcharges of [FIXE, { ...FIXE, capContinu: 1 }]) for (const creer of [miroirUn, miroirDeux]) {
    const s = creer(surcharges), { monde } = s, L = monde.L, quoi = `${creer.name}, cap continu ${surcharges.capContinu ? 'allumé' : 'éteint'}`;
    const nCaps = () => { let n = 0; for (let i = 0; i < monde.N; i++) if (monde.capX[i] !== 0 || monde.capY[i] !== 0) n++; return n; }, caps0 = nCaps();
    assert.deepEqual(ecartsMiroir(s), [], `${quoi} : l'état de départ est miroir`);
    avancer(monde);
    assert.deepEqual(ecartsMiroir(s), [], `${quoi} : l'état après un tic est miroir`);
    assert.equal(monde.proprio[7 * L + AXE], 0, `${quoi} : la cellule disputée reste vide (égalité exacte des chantiers)`);
    assert.equal(monde.front[7 * L + 15], 0, `${quoi} : la pointe de l'ouest cesse d'être une pointe`);
    assert.equal(monde.front[7 * L + 17], 0, `${quoi} : celle de l'est aussi`);
    if (creer === miroirUn) for (const x of [15, 16, 17]) {
      assert.equal(monde.proprio[10 * L + x], 0, `(${x}, 10) est morte`); assert.equal(monde.mucus[10 * L + x], 1);
    }
    if (creer === miroirUn) assert.equal(monde.front[3 * L + AXE], 0, `${quoi} : (16, 3), nord-est et nord-ouest à égalité exacte, n'en choisit aucune`);
    // allumé, les cellules notées à ce tic ont pris un cap ; éteint, aucune
    const caps = nCaps();
    if (surcharges.capContinu) assert.ok(caps > 20, `${quoi} : ${caps} cellules ont un cap`); else assert.equal(caps, caps0, quoi);
  }
});

test('rotation : inverser ou décaler l\'ordre de service laisse l\'empreinte identique au bit près sur 600 s (deux organismes, b = 0,15)', () => {
  const variantes = [[1, 0], [-1, 0], [1, 1]];
  const parties = variantes.map(([sens, decalage]) => {
    const p = sceneDeuxOrganismes({ graine: 3, bruitLongueur: 0.15 });
    p.monde.sensRotation = sens; p.monde.decalageRotation = decalage;
    return p;
  });
  assert.equal(parties[0].monde.bruitLongueur, 0.15);
  // le crochet change bien l'ordre de service : au tic 0, 1 puis 2 ; inversé ou décalé d'un cran, 2 puis 1
  assert.deepEqual(parties.map(p => ordre(p.monde, []).map(o => o.id)), [[1, 2], [2, 1], [2, 1]]);
  let contacts = 0;
  for (let t = 1; t <= 6000; t++) {
    for (const p of parties) { for (const j of p.joueurs) j.tic(); avancer(p.monde); }
    // les mêmes événements, dans le même ordre
    const ev = parties.map(p => JSON.stringify(p.monde.evenements));
    assert.equal(ev[1], ev[0], `tic ${t} : événements, rotation inversée`); assert.equal(ev[2], ev[0], `tic ${t} : événements, rotation décalée`);
    for (const p of parties) p.monde.evenements.length = 0;
    if (t % 600 !== 0) continue;
    const e = parties.map(p => empreinteMonde(p.monde));
    assert.equal(e[1], e[0], `tic ${t} : empreinte, rotation inversée`); assert.equal(e[2], e[0], `tic ${t} : empreinte, rotation décalée`);
    const { monde } = parties[0], [a] = parties[0].orgs;
    for (let k = 0; k < a.n; k++) { const i = a.liste[k]; for (let d = 0; d < 8; d++) if (monde.proprio[i + monde.voisin[d]] === 2) { contacts++; break; } }
  }
  assert.ok(contacts > 0, 'les deux corps se touchent (des naissances se disputent entre organismes)');
});

// Sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 2, S1-13) : les règles du service relatif, de la prise, de l'usure et de
// « d'abord » jouent par organisme et par numéro d'épingle croissants : la rotation ne change rien.
test('rotation (S1) : service relatif, prise, usure et d\'abord — mêmes événements et même empreinte dans les trois ordres de service, 240 s', async () => {
  const { installerService, appelerEpingle, leverTout } = await import('../src/logique/intention.js');
  const variantes = [[1, 0], [-1, 0], [1, 1]];
  const parties = variantes.map(([sens, decalage]) => {
    const p = sceneDeuxOrganismes({ graine: 3, bruitLongueur: 0.15 }), m = p.monde, L = m.L;
    // un enclos fermé loin des deux corps : l'épingle qu'il cache s'use
    for (let y = 2; y <= 6; y++) for (let x = 2; x <= 6; x++) if (x === 2 || x === 6 || y === 2 || y === 6) m.mur[y * L + x] = 1;
    installerService(m, { service: 'relatif', usure: 300 });
    m.sensRotation = sens; m.decalageRotation = decalage;
    return p;
  });
  const types = new Set();
  for (let t = 1; t <= 2400; t++) {
    for (const p of parties) {
      if (t === 100) for (const org of p.orgs) {
        // les épingles des joueurs scriptés de la scène, puis celles de l'essai : une vers l'autre corps, une dans l'enclos
        leverTout(p.monde, org); for (const j of org.etat.jetons) { j.etat = 0; j.fin = -1; j.x = -1; j.y = -1; j.type = 0; }
        const autre = p.orgs.find(o => o !== org), c = autre.liste[0], L = p.monde.L;
        appelerEpingle(p.monde, org, c % L, Math.floor(c / L), 2); appelerEpingle(p.monde, org, 4, 4, 2);
        org.epingleDabord[0] = org.etat.intentions[0].n;
      }
      avancer(p.monde);
    }
    const ev = parties.map(p => JSON.stringify(p.monde.evenements));
    assert.equal(ev[1], ev[0], `tic ${t} : événements, rotation inversée`); assert.equal(ev[2], ev[0], `tic ${t} : événements, rotation décalée`);
    for (const e of parties[0].monde.evenements) types.add(`${e.type} ${e.org}`);
    for (const p of parties) p.monde.evenements.length = 0;
    if (t % 200 !== 0) continue;
    const e = parties.map(p => empreinteMonde(p.monde));
    assert.equal(e[1], e[0], `tic ${t} : empreinte, rotation inversée`); assert.equal(e[2], e[0], `tic ${t} : empreinte, rotation décalée`);
  }
  assert.ok(types.has('epingleUsee 1') && types.has('epingleUsee 2'), 'les deux organismes ont usé leur épingle de l\'enclos');
});

// Sprint S1, tâche S1-2a1 (docs/v2/s1/SPEC.md § 2.8) : la Route joue par organisme et par numéro d'épingle croissants, comme les
// autres épingles : son passage d'un jalon au suivant, son couloir et sa fin ne dépendent pas de l'ordre de service.
test('rotation (S1, Route) : deux corps, une Route chacun, un Appel et « d\'abord » — mêmes événements, mêmes jalons et même empreinte dans les trois ordres de service, 240 s', async () => {
  const { installerService, appelerEpingle, leverTout, jugerJalons, poserRoute } = await import('../src/logique/intention.js');
  const parties = [[1, 0], [-1, 0], [1, 1]].map(([sens, decalage]) => {
    const p = sceneDeuxOrganismes({ graine: 3, bruitLongueur: 0.15 }), m = p.monde;
    installerService(m, { service: 'relatif', usure: 300 }); m.sensRotation = sens; m.decalageRotation = decalage;
    return p;
  });
  const rangs = new Set();
  for (let t = 1; t <= 2400; t++) {
    for (const p of parties) {
      if (t === 100) for (const org of p.orgs) {
        leverTout(p.monde, org); for (const j of org.etat.jetons) { j.etat = 0; j.fin = -1; j.x = -1; j.y = -1; j.type = 0; }
        // la Route va du bout du corps vers l'autre corps, puis au sud ; ses jalons, à 6 cellules l'un de l'autre
        const m = p.monde, L = m.L, autre = p.orgs.find(o => o !== org), sens = autre.liste[0] % L > org.liste[0] % L ? 1 : -1;
        let bout = org.liste[0]; for (let a = 0; a < org.n; a++) if (sens * (org.liste[a] % L - bout % L) > 0) bout = org.liste[a];
        const x = bout % L, y = (bout - x) / L, v = jugerJalons(m, org, [[x + 6 * sens, y], [x + 6 * sens, y + 6], [x, y + 12]]);
        assert.equal(v.rang, 0, `${v.raison}, jalon ${v.rang}`); poserRoute(m, org, v.jalons);
        appelerEpingle(m, org, x - 20 * sens, y, 2); org.epingleDabord[0] = org.etat.intentions[0].n;
      }
      avancer(p.monde);
    }
    const ev = parties.map(p => JSON.stringify([p.monde.evenements, p.orgs.map(o => o.etat.intentions)]));
    assert.equal(ev[1], ev[0], `tic ${t} : événements et épingles, rotation inversée`); assert.equal(ev[2], ev[0], `tic ${t} : événements et épingles, rotation décalée`);
    for (const o of parties[0].orgs) for (const q of o.etat.intentions) if (q.type === 4) rangs.add(`${o.id} ${q.jalon}`);
    for (const p of parties) p.monde.evenements.length = 0;
    if (t % 200 !== 0) continue;
    const e = parties.map(p => empreinteMonde(p.monde));
    assert.equal(e[1], e[0], `tic ${t} : empreinte, rotation inversée`); assert.equal(e[2], e[0], `tic ${t} : empreinte, rotation décalée`);
  }
  assert.ok(rangs.has('1 2') && rangs.has('2 2'), `les deux corps ont passé un jalon : ${[...rangs]}`);
});

// Lot S1-1c (§ 2.16 et § 2.17, S1-13) : les ruptures sont dans les événements comparés ; le budget, hors de l'empreinte, se
// compare à part.
test('rotation (S1-1c) : scène contact (Morsure du corps 2) — mêmes ruptures et même budget du pouls dans les trois ordres de service, 90 s', () => {
  const parties = [[1, 0], [-1, 0], [1, 1]].map(([sens, decalage]) => {
    const p = sceneContact({ graine: 1, morsure: [0, 1], bruitLongueur: 0.15 }); p.monde.sensRotation = sens; p.monde.decalageRotation = decalage; return p;
  });
  // (la scène coupe le corps du joueur au milieu, une fois : une rupture au moins)
  let ruptures = 0, pouls = 0;
  for (let t = 1; t <= 900; t++) {
    for (const p of parties) {
      if (t === 300) { const a = p.orgs[0], L = p.monde.L; let y0 = 1e9, y1 = -1, x = 0, x1 = 0, xc = a.etat.coeurs[0].cellule % L;
        for (let k = 0; k < a.n; k++) { const i = a.liste[k]; if (Math.abs(i % L - xc) > Math.abs(x1)) x1 = i % L - xc; y0 = Math.min(y0, Math.floor(i / L)); y1 = Math.max(y1, Math.floor(i / L)); }
        x = xc + Math.trunc(x1 / 2); soumettre(p.monde, { type: 'couper', org: 1, x0: x, y0: y0 - 1, x1: x, y1: y1 + 1 }); }
      avancer(p.monde);
    }
    const r = parties.map(p => JSON.stringify(p.monde.evenements.filter(e => e.type === 'rupture')));
    assert.equal(r[1], r[0], `tic ${t}, rotation inversée`); assert.equal(r[2], r[0], `tic ${t}, rotation décalée`);
    ruptures += JSON.parse(r[0]).length;
    for (const p of parties) p.monde.evenements.length = 0;
    if (t % 60 !== 0) continue;
    const b = parties.map(p => p.orgs[0].etatJ2.budget);
    assert.deepEqual(b[1], b[0], `tic ${t} : budget, rotation inversée`); assert.deepEqual(b[2], b[0], `tic ${t} : budget, rotation décalée`);
    if (b[0][0] !== 0) pouls++;
  }
  assert.ok(ruptures >= 1 && pouls >= 5, `${ruptures} ruptures, ${pouls} pouls à revenu`);
});

test('rangerAnnonces : les événements publiés depuis e0 sont rangés par organisme croissant, ceux d\'un même organisme dans leur ordre', () => {
  const monde = creerMonde({ largeur: 8, hauteur: 8 });
  monde.evenements.push({ type: 'avant', org: 9, n: 0 });
  for (const [org, n] of [[2, 1], [1, 1], [2, 2], [1, 2], [3, 1]]) monde.evenements.push({ type: 'x', org, n });
  rangerAnnonces(monde, 1);
  assert.deepEqual(monde.evenements.map(e => [e.org, e.n]), [[9, 0], [1, 1], [1, 2], [2, 1], [2, 2], [3, 1]]);
});

/** Une petite maille vide (24 × 14) à un ou deux organismes, sans les structures. */
function petiteMaille(n = 1, surcharges = FIXE) {
  const monde = creerMonde({ largeur: 24, hauteur: 14, graine: 9 });
  installerRegles(monde, { structures: false });
  const orgs = []; for (let k = 0; k < n; k++) orgs.push(creerCorps(monde, { surcharges }));
  return { monde, orgs, c: (x, y) => y * monde.L + x };
}

test('pointes : la cellule i note ses voisines aux tics où tic − ne0 ≡ 0 (mod 4) ; une cellule née au tic t note au tic t + 4', () => {
  const { monde, orgs: [org], c } = petiteMaille();
  const ligne = []; for (let x = 4; x <= 11; x++) { naitre(monde, org, c(x, 6), 1); ligne.push(c(x, 6)); }
  ligne.forEach((i, a) => { monde.ne[i] = a + 1; monde.front[i] = 2; });
  for (let T = 8; T < 12; T++) {
    monde.tic = T; evaluerPointes(monde);
    // notées depuis le tic 8 : celles dont un tic T' de 8 à T vérifie T' − ne0 ≡ 0 (mod 4)
    const notees = ligne.filter(i => monde.front[i] !== 2).map(i => monde.ne[i]);
    const attendu = ligne.map(i => monde.ne[i]).filter(ne => { for (let T2 = 8; T2 <= T; T2++) if ((T2 - ne) % 4 === 0) return true; return false; });
    assert.deepEqual(notees, attendu, `tic ${T}`);
  }
  // à la fin, chaque cellule a été notée une fois, à son tic
  assert.ok(ligne.every(i => monde.front[i] !== 2));
  // une naissance au tic t : front 2 (née, pas encore notée) jusqu'à sa première note, au tic t + 4
  const { monde: m2, orgs: [o2], c: c2 } = petiteMaille();
  naitre(m2, o2, c2(5, 6), 1); placerCoeur(m2, o2, c2(5, 6));
  const p = c2(5, 6), j = c2(6, 6);
  m2.tic = 3; m2.ne[p] = 3; m2.front[p] = 1; m2.bdir[p] = 0; m2.chantier[0][p] = 2 * o2.P.composition[0] * o2.P.mNeuve;
  bourgeonner(m2);
  assert.equal(m2.proprio[j], o2.id); assert.equal(m2.ne[j], 3); assert.equal(m2.front[j], 2);
  for (const T of [4, 5, 6]) { m2.tic = T; evaluerPointes(m2); assert.equal(m2.front[j], 2, `pas notée au tic ${T}`); }
  m2.tic = 7; evaluerPointes(m2); assert.notEqual(m2.front[j], 2, 'notée au tic 7');
});

test('pointes : à égalité exacte de la meilleure note, aucune voisine n\'est choisie', () => {
  const { monde, orgs: [org], c } = petiteMaille();
  const i = c(10, 6); naitre(monde, org, i, 1); monde.ne[i] = 0;
  // seule, sans direction de naissance ni bruit : ses huit voisines ont la même note
  evaluerPointes(monde); assert.equal(monde.front[i], 0, 'huit voisines à égalité : aucune choisie');
  // née vers le nord : le nord a la prime d'inertie, seul
  monde.dir[i] = 3; evaluerPointes(monde); assert.equal(monde.front[i], 1); assert.equal(monde.bdir[i], 3);
  // le nord fermé par un mur : nord-est et nord-ouest à égalité (wInertie / 2)
  monde.mur[c(10, 5)] = 1; evaluerPointes(monde); assert.equal(monde.front[i], 0, 'nord-est et nord-ouest à égalité : aucune choisie');
});

test('croissance en deux phases : la cellule va au plus grand chantier ; à égalité exacte, elle reste vide (un ou deux organismes)', () => {
  const prix = o => o.P.composition[0] * o.P.mNeuve;
  for (const deux of [false, true]) for (const [fa, fb] of [[1.2, 1.6], [1.6, 1.2], [1.4, 1.4]]) for (const tic of [0, 1]) {
    const { monde, orgs, c } = petiteMaille(deux ? 2 : 1);
    const ob = orgs[0], oa = deux ? orgs[1] : orgs[0];
    // la pointe de l'est (b) est créée avant celle de l'ouest (a) : servie la première dans l'ancien ordre
    const b = c(7, 6), a = c(5, 6), j = c(6, 6);
    naitre(monde, ob, b, 1); naitre(monde, oa, a, 1);
    for (const [i, d, f, o] of [[a, 0, fa, oa], [b, 1, fb, ob]]) { monde.front[i] = 1; monde.bdir[i] = d; monde.chantier[0][i] = f * prix(o); }
    // (au tic 0, l'ancien ordre servait l'organisme 1 le premier ; au tic 1, l'organisme 2)
    monde.tic = tic; bourgeonner(monde);
    const quoi = `${deux ? 'deux organismes' : 'un organisme'}, chantiers ${fa} et ${fb}, tic ${tic}`;
    if (fa === fb) {
      assert.equal(monde.proprio[j], 0, `${quoi} : la cellule reste vide`);
      assert.equal(monde.front[a], 0); assert.equal(monde.front[b], 0);
      assert.equal(monde.chantier[0][a], fa * prix(oa)); assert.equal(monde.chantier[0][b], fb * prix(ob));
      continue;
    }
    const [g, og, d, fg, p, fp] = fa > fb ? [a, oa, 0, fa, b, fb] : [b, ob, 1, fb, a, fa];
    assert.equal(monde.proprio[j], og.id, `${quoi} : née du plus gros chantier`);
    assert.equal(monde.dir[j], d); assert.equal(monde.m[j], og.P.mNeuve);
    assert.ok(Math.abs(monde.chantier[0][j] - (fg - 1) * prix(og)) < 1e-15, 'la neuve reçoit le reste du chantier');
    assert.equal(monde.chantier[0][g], 0);
    assert.equal(monde.front[p], 0, 'la perdante cesse d\'être une pointe'); assert.equal(monde.chantier[0][p], fp * prix(og), 'et garde son chantier');
  }
});

test('croissance en deux phases : une naissance dont le pas en diagonale a pour coin une cellule née au même tic d\'un autre organisme n\'a pas lieu, quel que soit l\'ordre de service', () => {
  for (const tic of [0, 1]) {
    const { monde, orgs: [o1, o2], c } = petiteMaille(2);
    const p1 = c(5, 5), p2 = c(6, 6), j1 = c(6, 5), j2 = c(7, 5);
    naitre(monde, o1, p1, 1); naitre(monde, o2, p2, 1);
    monde.front[p1] = 1; monde.bdir[p1] = 0; monde.chantier[0][p1] = 2 * o1.P.composition[0] * o1.P.mNeuve;   // vers l'est : (6, 5)
    monde.front[p2] = 1; monde.bdir[p2] = 7; monde.chantier[0][p2] = 2 * o2.P.composition[0] * o2.P.mNeuve;   // vers le nord-est : (7, 5), coins (7, 6) et (6, 5)
    monde.tic = tic; bourgeonner(monde);
    assert.equal(monde.proprio[j1], o1.id, `tic ${tic} : la naissance droite a lieu`);
    assert.equal(monde.proprio[j2], 0, `tic ${tic} : la naissance en diagonale, fermée par la neuve de l'autre, n'a pas lieu`);
    assert.equal(monde.front[p2], 0);
  }
});

/** Un rectangle x0..x1, y0..y1 à valeurs variées (pour des parts distinctes), le cœur au milieu. */
function rectangleVarie(monde, org, x0, y0, x1, y1) {
  const L = monde.L;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * L + x; naitre(monde, org, i, 1 + 0.1 * x + 0.01 * y);
    monde.phi[0][i] = 0.5 + 0.01 * x; monde.provision[0][i] = 0.2 + 0.003 * x * y; monde.chantier[0][i] = 0.01 * y;
  }
}

test('morts en deux phases : une cellule entourée donne à ses seules voisines vivantes, en parts égales ; une voisine qui meurt au même tic ne reçoit rien', () => {
  const { monde, orgs: [org], c } = petiteMaille();
  rectangleVarie(monde, org, 3, 3, 12, 9); placerCoeur(monde, org, c(5, 5));
  const mortes = [c(7, 6), c(8, 6), c(9, 6)], P = org.P, L = monde.L;
  for (const i of mortes) monde.m[i] = 0.5 * P.mMort;
  const prov0 = Float64Array.from(monde.provision[0]), recu = new Float64Array(monde.N);
  for (const i of mortes) {
    const vivantes = [];
    for (let d = 0; d < 8; d++) { const j = i + monde.voisin[d]; if (monde.proprio[j] === org.id && !mortes.includes(j)) vivantes.push(j); }
    const mi = monde.m[i], total = P.recyclage * P.composition[0] * mi + (P.capacite[0] * mi + P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i] + monde.provision[0][i] + monde.chantier[0][i];
    for (const j of vivantes) recu[j] += total / vivantes.length;
  }
  releverMorts(monde); enterrer(monde);
  for (const i of mortes) assert.equal(monde.proprio[i], 0);
  for (let i = 0; i < monde.N; i++) {
    if (monde.proprio[i] !== org.id) continue;
    assert.ok(Math.abs(monde.provision[0][i] - prov0[i] - recu[i]) <= 1e-12, `(${i % L}, ${(i / L) | 0}) : reçu ${monde.provision[0][i] - prov0[i]}, attendu ${recu[i]}`);
  }
  // deux cellules seules, voisines, qui meurent au même tic : aucune n'a de voisine vivante, chacune met tout à son sol
  const { monde: m2, orgs: [o2], c: c2 } = petiteMaille();
  rectangleVarie(m2, o2, 3, 3, 12, 9); placerCoeur(m2, o2, c2(5, 5));
  const u = c2(17, 6), v = c2(18, 6);
  for (const i of [u, v]) { naitre(m2, o2, i, 0.5 * o2.P.mMort); m2.provision[0][i] = 0.7; m2.phi[0][i] = 0.4; }
  const tout = i => o2.P.composition[0] * m2.m[i] + (o2.P.capacite[0] * m2.m[i] + o2.P.capaciteVeine[0] * m2.vol[i]) * m2.phi[0][i] + m2.provision[0][i] + m2.chantier[0][i];
  const attendu = [tout(u), tout(v)], r0 = [m2.reserve[0][u], m2.reserve[0][v]];
  releverMorts(m2); enterrer(m2);
  [u, v].forEach((i, k) => {
    assert.ok(Math.abs(m2.reserve[0][i] - r0[k] - attendu[k]) <= 1e-12, `cellule ${k} : au sol ${m2.reserve[0][i] - r0[k]}, attendu ${attendu[k]}`);
    assert.ok(m2.richesse[0][i] >= 1); assert.equal(m2.mucus[i], 1);
  });
});

test('une cellule coupée met tout au sol : richesse ≥ 1, mucus 1', () => {
  const { monde, orgs: [org], c } = petiteMaille();
  rectangleVarie(monde, org, 3, 3, 12, 9); placerCoeur(monde, org, c(4, 4));
  avancer(monde);
  soumettre(monde, { type: 'couper', org: org.id, x0: 9, y0: 2, x1: 9, y1: 10 });
  avancer(monde);
  let coupees = 0;
  for (let y = 3; y <= 9; y++) { const i = c(9, y); if (monde.proprio[i] === 0) { coupees++; assert.equal(monde.mucus[i], 1, `(9, ${y}) : mucus`); assert.ok(monde.richesse[0][i] >= 1); } }
  assert.ok(coupees >= 5, `${coupees} cellules coupées`);
});

test('structures : la passe de l\'organisme o a lieu, d\'un seul tenant, aux tics ≡ 2o − 1 (mod 10)', () => {
  const monde = creerMonde({ largeur: 40, hauteur: 20, graine: 2 });
  installerRegles(monde);
  const orgs = [1, 2, 3].map(() => creerCorps(monde, { surcharges: FIXE }));
  orgs.forEach((o, k) => { for (let y = 8; y <= 11; y++) for (let x = 4 + 12 * k; x <= 9 + 12 * k; x++) naitre(monde, o, y * monde.L + x, 1); placerCoeur(monde, o, 9 * monde.L + 6 + 12 * k); });
  const passes = orgs.map(() => []);
  for (let t = 0; t < 30; t++) {
    const avant = orgs.map(o => o.structEtat[E_PASSE]);
    avancer(monde);
    orgs.forEach((o, k) => { if (o.structEtat[E_PASSE] !== avant[k]) passes[k].push(t); });
  }
  assert.deepEqual(passes, [[1, 11, 21], [3, 13, 23], [5, 15, 25]]);
});

// --- cap continu (cahier du jalon 1, § 7.4, tâche 7) ---
// Chaque cellule porte un cap (cx, cy) entier, de norme 256 ou nul, et un écart entier e. À chaque note, g = Σ_v (sc_v −
// sc_min)·u_v sur les voisines admises (notes sans inertie, u_v le pas (dx, dy) vers v) ; si g ≠ 0, le cap tourne d'un
// quart vers 256·g/|g| puis revient à la norme 256 (un cap nul prend rnd(256·g/|g|)). La voisine retenue est, parmi celles
// où cap·u_v > 0, celle qui minimise |e + cap × u_v| ; à égalité, la plus forte note ; à égalité encore, aucune. La cellule
// née prend le cap de sa mère et l'écart e + cap × u_v.
const CAP = { ...FIXE, capContinu: 1 };
const rnd = x => Math.sign(x) * Math.floor(Math.abs(x) + 0.5) + 0;   // (+ 0 : jamais −0)
const U = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [-1, 1], [1, -1]];

test('cap continu : l\'interrupteur vaut 0 (éteint, par défaut) ou 1', () => {
  assert.equal(parametres().capContinu, 0);
  assert.equal(parametres({ capContinu: 1 }).capContinu, 1);
  assert.throws(() => parametres({ capContinu: 2 }), /capContinu vaut 0 ou 1/);
  assert.throws(() => parametres({ capContinu: 0.5 }), /capContinu vaut 0 ou 1/);
});

test('cap continu : deux voisines miroir à égalité exacte ne sont pas choisies ; un écart non nul les départage ; l\'inertie ne joue plus', () => {
  const { monde, orgs: [org], c } = petiteMaille(1, CAP);
  const i = c(10, 6); naitre(monde, org, i, 1); monde.ne[i] = 0;
  // le nord bloqué par du mucus frais (au-dessus de mucusBloquant) : il n'est pas admis, et ne ferme pas les diagonales
  // nord-est et nord-ouest comme le ferait un mur à leur coin
  monde.mucus[c(10, 5)] = 0.9;
  monde.capX[i] = 0; monde.capY[i] = -256;      // cap vers le nord
  monde.dir[i] = 7;                             // née vers le nord-est : l'ancienne inertie donnerait le nord-est
  evaluerPointes(monde);
  assert.equal(monde.front[i], 0, 'nord-est et nord-ouest : |e + cap × u| = 256 pour les deux, même note : aucune choisie');
  assert.deepEqual([monde.capX[i], monde.capY[i]], [0, -256], 'toutes les notes égales : g = 0, le cap ne bouge pas');
  monde.ecart[i] = 10; evaluerPointes(monde);
  assert.equal(monde.front[i], 1); assert.equal(monde.bdir[i], 5, 'écart 10 : le nord-ouest (|10 − 256| < |10 + 256|)');
  monde.ecart[i] = -10; evaluerPointes(monde);
  assert.equal(monde.front[i], 1); assert.equal(monde.bdir[i], 7, 'écart −10 : le nord-est');
});

test('cap continu : la voisine retenue minimise |e + cap × u| parmi celles où cap·u > 0 ; la note ne fait que départager', () => {
  const { monde, orgs: [org], c } = petiteMaille(1, CAP);
  const i = c(10, 6); naitre(monde, org, i, 1); monde.ne[i] = 0;
  // du mucus sur les voisines (sous mucusBloquant) : note = −wMucus × mucus, la meilleure à l'est ; nord et sud, nord-est
  // et sud-est, nord-ouest et sud-ouest à égalité : g est vers l'est
  const mucus = [0, 0.45, 0.3, 0.3, 0.1, 0.4, 0.4, 0.1];
  for (let d = 0; d < 8; d++) monde.mucus[i + monde.voisin[d]] = mucus[d];
  monde.capX[i] = 256; monde.capY[i] = 0; monde.ecart[i] = 200;
  evaluerPointes(monde);
  assert.deepEqual([monde.capX[i], monde.capY[i]], [256, 0], 'g vers l\'est : le cap reste (256, 0)');
  // candidates (cap·u > 0) : l'est |200|, le sud-est |200 + 256|, le nord-est |200 − 256|
  assert.equal(monde.front[i], 1); assert.equal(monde.bdir[i], 7, 'le nord-est, et non l\'est à la meilleure note');
  assert.equal(monde.score[i], -2 * monde.mucus[i + monde.voisin[7]], 'la note retenue est celle du nord-est, sans inertie');
  monde.ecart[i] = 0; evaluerPointes(monde);
  assert.equal(monde.bdir[i], 0, 'écart nul : l\'est');
  // l'est et le nord-est à égalité d'écart (e = 128) : la plus forte note, l'est
  monde.ecart[i] = 128; evaluerPointes(monde);
  assert.equal(monde.bdir[i], 0, 'écart 128 : |128| = |128 − 256|, l\'est a la meilleure note');
});

test('cap continu : un cap nul prend rnd(256·g/|g|) ; un cap non nul tourne d\'un quart vers 256·g/|g| puis revient à la norme 256', () => {
  const { monde, orgs: [org], c } = petiteMaille(1, CAP);
  const i = c(10, 6); naitre(monde, org, i, 1); monde.ne[i] = 0;
  const mucus = [0.05, 0.4, 0.15, 0.45, 0, 0.35, 0.25, 0.3];
  for (let d = 0; d < 8; d++) monde.mucus[i + monde.voisin[d]] = mucus[d];
  const sc = U.map((_, d) => -2 * monde.mucus[i + monde.voisin[d]]), min = Math.min(...sc);
  let gx = 0, gy = 0; for (let d = 0; d < 8; d++) { gx += (sc[d] - min) * U[d][0]; gy += (sc[d] - min) * U[d][1]; }
  const gn = Math.hypot(gx, gy), tx = 256 * gx / gn, ty = 256 * gy / gn;
  evaluerPointes(monde);
  assert.deepEqual([monde.capX[i], monde.capY[i]], [rnd(tx), rnd(ty)], 'cap nul : rnd(256·g/|g|)');
  monde.capX[i] = 0; monde.capY[i] = -256; evaluerPointes(monde);
  let cx = rnd(0 + (tx - 0) / 4), cy = rnd(-256 + (ty + 256) / 4); const n = Math.hypot(cx, cy); cx = rnd(256 * cx / n); cy = rnd(256 * cy / n);
  assert.deepEqual([monde.capX[i], monde.capY[i]], [cx, cy], 'depuis le nord : un quart du chemin vers g, puis la norme 256');
  assert.ok(Math.abs(Math.hypot(cx, cy) - 256) < 1);
  // la voisine retenue : parmi cap·u > 0, la plus petite |e + cap × u| (e = 0)
  let best = -1, bv = Infinity;
  for (let d = 0; d < 8; d++) { if (cx * U[d][0] + cy * U[d][1] <= 0) continue; const v = Math.abs(cx * U[d][1] - cy * U[d][0]); if (v < bv) { bv = v; best = d; } }
  assert.equal(monde.bdir[i], best);
});

test('cap continu : la cellule née prend le cap de sa mère et l\'écart e + cap × u', () => {
  const { monde, orgs: [org], c } = petiteMaille(1, CAP);
  const p = c(10, 6); naitre(monde, org, p, 1); placerCoeur(monde, org, p);
  monde.front[p] = 1; monde.bdir[p] = 7; monde.ne[p] = -1; monde.chantier[0][p] = 2 * org.P.composition[0] * org.P.mNeuve;
  monde.capX[p] = 81; monde.capY[p] = -243; monde.ecart[p] = 17;
  bourgeonner(monde);
  const j = c(11, 5);
  assert.equal(monde.proprio[j], org.id, 'née au nord-est');
  // u = (1, −1) : cap × u = 81 × (−1) − (−243) × 1 = 162
  assert.deepEqual([monde.capX[j], monde.capY[j], monde.ecart[j]], [81, -243, 17 + 162]);
  // une cellule morte rend son cap et son écart à zéro (valeur par défaut d'un champ de cellule)
  mourir(monde, org, j);
  assert.deepEqual([monde.capX[j], monde.capY[j], monde.ecart[j]], [0, 0, 0]);
});

// ---- Ordre du tic du J2 (cahier du jalon 2, § 3.2) ----

test('ordre du J2 : les étapes neuves à leur place, avec leurs congruences (§ 3.2)', () => {
  const monde = creerMonde({ largeur: 30, hauteur: 20, graine: 3 });
  installerRegles(monde);
  const etapes = monde.etapes.map(e => e.nom);
  // (lot C1 du J3, seconde partie, J3-04 : l'étape tissusPassifs du bloc 1/s, après les intentions ; forme d'avant : la
  // même liste sans elle, 'intentions' suivie de 'contacts')
  // (refondu à la tâche S1-2c3, décision 161 k du J3 : l'étape « odeurs », après les morts ; forme d'avant : la même liste
  // sans elle, « 'enterrer', 'coeurs', 'mucus' »)
  // (refondu au lot T2b-7, décision 212 a du J3 : l'étape « viser » du bloc 1/s, avant les intentions ; forme d'avant : la
  // même liste sans elle, « 'gisements', 'intentions' »)
  assert.deepEqual(etapes, ['jetons', 'commandes', 'lieu', 'pouls', 'pointes', 'transport', 'veines', 'tissu', 'croissance', 'morts',
    'enterrer', 'odeurs', 'coeurs', 'mucus', 'gisements', 'viser', 'intentions', 'tissusPassifs', 'contacts', 'structuresDues', 'structures', 'territoires', 'rivales',
    'objectifs', 'bilans', 'finDePouls', 'observateur']);
  const e = nom => monde.etapes.find(x => x.nom === nom);
  assert.deepEqual([e('viser').periode, e('viser').phase], [10, 9], 'les épingles posées sur un cœur, au bloc 1/s (tic ≡ 9)');
  assert.deepEqual([e('tissusPassifs').periode, e('tissusPassifs').phase], [10, 9], 'tissus passifs au bloc 1/s (tic ≡ 9)');
  assert.deepEqual([e('contacts').periode, e('contacts').phase], [10, 1], 'contacts au tic ≡ 1');
  assert.deepEqual([e('finDePouls').periode, e('finDePouls').phase], [60, 59], 'expression, marques, aperçus et Humeur en fin de pouls');
  assert.equal(e('lieu').periode, 1); assert.equal(e('observateur').periode, 1);
});

test('ordre du J2 : avec deux organismes, la passe de l\'organisme 1 suit les contacts du tic ≡ 1, celle du 2 tombe au tic ≡ 3 ; territoires après chaque passe, rivales au tic ≡ 2o (J2-04)', () => {
  const { monde } = sceneDeuxOrganismes({ graine: 3 });
  const vus = [];
  for (const nom of ['contacts', 'structures', 'territoires', 'rivales']) {
    const x = monde.etapes.find(s => s.nom === nom), f = x.fonction;
    x.fonction = m => { vus.push([m.tic, nom]); return f(m); };
  }
  for (let t = 0; t < 20; t++) avancer(monde);
  const au = tic => vus.filter(v => v[0] === tic).map(v => v[1]);
  assert.deepEqual(au(1).filter(n => n !== 'rivales'), ['contacts', 'structures', 'territoires']);
  assert.deepEqual(au(11).filter(n => n !== 'rivales'), ['contacts', 'structures', 'territoires']);
  assert.ok(au(3).includes('structures') && au(3).includes('territoires') && !au(3).includes('contacts'));
  assert.ok(!au(2).includes('contacts'));
});

/**
 * J2-04 a sur la scène contact : relève, à chaque tic ≡ 1 (mod 10), les cellules de l'organisme 1 que le contact tue, ce
 * que voit la passe de l'organisme 1 (propriétaire de ces cellules quand elle commence) et les empreintes des structures
 * qu'elle observe ; `muter` déplace la passe (structuresDues, structures) avant les contacts.
 */
function passeApresContacts(muter) {
  // (graine 2 : avec le territoire, tâche 3 du lot 0a, la graine 1 ne tue plus au contact en 1 800 tics ; la graine 2 tue
  // dès le tic 352 ; graine 3 depuis le pavage symétrique des blocs, décision 44 : à la graine 2, aucune passe n'observe de
  // structure aux tics où le contact tue ; à la graine 3, un tic tuant observé, et la mutation voit la cellule tuée)
  // (décision 71 : au point adopté du contact, plus aucune passe n'observe de structure aux tics tuants des graines 1 à 4
  // ni 6 (sonde hors dépôt, d71/j204.mjs) ; la graine 5 en observe une (4 tics tuants), et la mutation y voit 4 cellules
  // tuées, dont une dans une empreinte. Ancien : graine 3 ; nouveau : graine 5 ; assertions inchangées, comme à la décision 44)
  const { monde, orgs } = sceneContact({ graine: 5, morsure: [0, 1] });
  const [a] = orgs, et = monde.etapes, nom = n => et.findIndex(s => s.nom === n);
  if (muter) { const passe = et.splice(nom('structuresDues'), 2); et.splice(nom('contacts'), 0, ...passe); }
  let tuees = null, vuesVivantes = 0, tuant = 0, observees = 0, dansEmpreinte = 0;
  const xC = et[nom('contacts')], fC = xC.fonction, xS = et[nom('structures')], fS = xS.fonction;
  xC.fonction = m => {
    const avant = a.liste.slice(0, a.n); fC(m);
    tuees = avant.filter(i => m.proprio[i] !== a.id);
  };
  // ce que voit la passe de l'organisme 1 au tic ≡ 1 : ses cellules vivantes quand elle commence
  const mortesVues = [];
  xS.fonction = m => { if (m.tic % 10 === 1) mortesVues.push({ tic: m.tic, vivantes: a.liste.slice(0, a.n) }); return fS(m); };
  const sortie = [];
  for (let t = 0; t < 1800; t++) {
    tuees = null;
    avancer(monde);
    if ((monde.tic - 1) % 10 !== 1 || tuees === null || tuees.length === 0) continue;
    tuant++;
    const vue = mortesVues.at(-1);
    if (vue && vue.tic === monde.tic - 1) vuesVivantes += tuees.filter(i => vue.vivantes.includes(i)).length;
    const n = lireStructures(monde, a, sortie);
    for (let s = 0; s < n; s++) if (sortie[s].vu === monde.tic - 1) { observees++; for (const i of tuees) if (sortie[s].cellules.includes(i)) dansEmpreinte++; }
  }
  return { tuant, vuesVivantes, observees, dansEmpreinte };
}

test('J2-04 a : scène contact — à un tic ≡ 1 où le contact tue, la passe de l\'organisme 1 voit le monde après les morts ; mutation : la passe avant les contacts fait échouer l\'essai', () => {
  const r = passeApresContacts(false);
  assert.ok(r.tuant > 0, `des tics ≡ 1 où le contact tue (${r.tuant})`);
  assert.ok(r.observees > 0, `la passe observe des structures à ces tics (${r.observees})`);
  assert.equal(r.vuesVivantes, 0, 'la passe ne voit aucune cellule tuée par le contact du même tic');
  assert.equal(r.dansEmpreinte, 0, 'aucune empreinte ne contient une cellule morte au contact de ce tic');
  const mu = passeApresContacts(true);
  assert.ok(mu.tuant > 0 && mu.vuesVivantes > 0, `mutation : la passe déplacée voit des cellules que le contact tue ensuite (${mu.vuesVivantes})`);
});

test('J2-04 b, variante au contact : scène contact (b = 0,15, Morsure du corps 2), rotation inversée puis décalée sur 900 tics qui comptent des pas de contact avec transfert : empreinte identique à chaque seconde', () => {
  const variantes = [[1, 0], [-1, 0], [1, 1]];
  const parties = variantes.map(([sens, decalage]) => {
    const p = sceneContact({ graine: 1, morsure: [0, 1], bruitLongueur: 0.15 });
    p.monde.sensRotation = sens; p.monde.decalageRotation = decalage;
    return p;
  });
  let pas = 0;
  for (let t = 1; t <= 900; t++) {
    for (const p of parties) avancer(p.monde);
    const ev = parties.map(p => JSON.stringify(p.monde.evenements));
    assert.equal(ev[1], ev[0], `tic ${t} : événements, rotation inversée`); assert.equal(ev[2], ev[0], `tic ${t} : événements, rotation décalée`);
    for (const p of parties) p.monde.evenements.length = 0;
    if (parties[0].monde.tic % 10 === 2 && parties[0].monde.contactN.some(v => v !== 0)) pas++;
    if (t % 10 !== 0) continue;
    const e = parties.map(p => empreinteMonde(p.monde));
    assert.equal(e[1], e[0], `tic ${t} : empreinte, rotation inversée`); assert.equal(e[2], e[0], `tic ${t} : empreinte, rotation décalée`);
  }
  assert.ok(pas >= 10, `des pas de contact (${pas})`);
  assert.ok(parties[0].orgs[0].etatJ2.contact.cede[0] + parties[0].orgs[1].etatJ2.contact.cede[0] > 0, 'de la matière cédée au contact');
});

test('J2-04 b : duelMiroir (b = 0,15), un Appel de chaque organisme vers le centre au tic 0 : rotation inversée puis décalée, empreinte identique à chaque seconde sur 60 s', () => {
  const variantes = [[1, 0], [-1, 0], [1, 1]];
  const parties = variantes.map(([sens, decalage]) => {
    const p = sceneDuelMiroir({ graine: 1, bruitLongueur: 0.15 });
    p.monde.sensRotation = sens; p.monde.decalageRotation = decalage;
    soumettre(p.monde, { type: 'appeler', org: 1, x: 59, y: 60 }); soumettre(p.monde, { type: 'appeler', org: 2, x: 60, y: 60 });
    return p;
  });
  assert.deepEqual(parties.map(p => ordre(p.monde, []).map(o => o.id)), [[1, 2], [2, 1], [2, 1]]);
  for (let t = 1; t <= 600; t++) {
    for (const p of parties) avancer(p.monde);
    const ev = parties.map(p => JSON.stringify(p.monde.evenements));
    assert.equal(ev[1], ev[0], `tic ${t} : événements, rotation inversée`); assert.equal(ev[2], ev[0], `tic ${t} : événements, rotation décalée`);
    for (const p of parties) p.monde.evenements.length = 0;
    if (t % 10 !== 0) continue;
    const e = parties.map(p => empreinteMonde(p.monde));
    assert.equal(e[1], e[0], `tic ${t} : empreinte, rotation inversée`); assert.equal(e[2], e[0], `tic ${t} : empreinte, rotation décalée`);
  }
});
