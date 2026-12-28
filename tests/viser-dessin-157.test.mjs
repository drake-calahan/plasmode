// Sprint S1, décision 157 (a, b) du J3 : ce qu'un toucher désigne se mesure sur l'écran, à la forme dessinée. La peau courbe
// l'affichage (camera.ondes, docs/v2/peau.md) ; la sélection mesurait ses distances dans la maille, que la courbure étire :
// à la souris, un clic au centre même de la tête d'une épingle la ratait une fois sur quatre et posait un second Appel (second
// joueur neuf, Le détour, graine 4). Les essais des touchers bruités (J1-18, J2-55, J3-93) jouent sur une caméra sans ondes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle } from '../src/interface/controle.js';
import * as C from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { floconDessine, cibleAppel, RAYON_COEUR, TETE_EPINGLE, RAYON_TETE } from '../src/interface/selection.js';
import { Peau } from '../src/v2/peau.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { modeleHud, disposition } from '../src/interface/hud.js';

const { creerCamera, redimensionner, poserBoite, versEcran, pointVise } = C;
const CELL = 8, ACTE_I = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir'];
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)];
const AZUR = [...segment(92, 60, 96, 60)].map(([x, y]) => [x, y, 2]), J2 = codeAzur(CORPS.length, AZUR.length);
const peaux = new Map();
function ondesDe(graine) {
  if (!peaux.has(graine)) peaux.set(graine, new Peau({ W: 104, H: 104, cell: CELL, agents: 1024, finesse: 1, graine }));
  const peau = peaux.get(graine);
  return {
    versLogique: (x, y) => { const l = peau.versLogique(x * CELL, y * CELL); return [l[0] / CELL, l[1] / CELL]; },
    versAffiche: (x, y) => { const a = peau.versEcran(x * CELL, y * CELL); return [a[0] / CELL, a[1] / CELL]; },
  };
}
const ECRANS = [[1400, 966, 'souris'], [823, 707, 'doigt']];
function banc(graine, [l, h, genre], { rayon = 50, cx = 52, cy = 52 } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(camera, l, h); poserBoite(camera, { cx, cy, rayon }); camera.ondes = ondesDe(graine);
  const soumis = [], ctl = creerControle({ camera, notions: ACTE_I, priorite: true, soumettre: c => soumis.push(c), lancerFantome() {}, ralentir() {}, regler() {} });
  const lecteur = creerLecteur();
  let t = 1000, tic = 300;
  return {
    camera, ctl, soumis,
    trame(o = {}) { this.vue = lecteur.lire(trameEveil({ corps: CORPS, etrangers: AZUR, jetons: { libres: 1 }, tic: ++tic, j2: J2, ...o })); ctl.trame(this.vue); return this; },
    fermer() { for (const phase of ['bas', 'haut']) ctl.gestes.touche({ phase, code: 'Escape', t, repete: false }); t += 2000; ctl.image(t, 2); return this; },
    // où la cellule est dessinée : la vue peut avoir bougé (garderAuDessus : une feuille s'ouvre sous l'épingle)
    ou(x, y) { for (let k = 0; k < 200 && camera.cible; k++) C.animer(camera, 0.1); return versEcran(camera, x + 0.5, y + 0.5); },
    toucher(x, y) {
      soumis.length = 0;
      ctl.gestes.pointeur({ phase: 'bas', id: 1, x, y, t, genre, bouton: 0 }); t += 40; ctl.image(t, 0.04);
      ctl.gestes.pointeur({ phase: 'haut', id: 1, x, y, t, genre, bouton: 0 }); t += 40; ctl.image(t, 0.04);
      return ctl.etat();
    },
  };
}
// des cellules du sol nu, loin du corps, d'Azur et des bords
const SOLS = [];
for (let y = 12; y <= 92; y += 5) for (let x = 12; x <= 92; x += 5) if (Math.hypot(x - 52, y - 52) <= 42 && !(Math.abs(y - 52) < 8 && x > 40 && x < 74) && !(x > 84 && y > 52 && y < 68)) SOLS.push([x, y]);

test('157 a : sur l\'affichage courbé, toucher l\'épingle là où elle est dessinée (tête, bords, corps, pointe) ouvre sa feuille et ne pose rien, à la souris comme au doigt', () => {
  // la goutte dessinée : sa tête (centre à 13 px au-dessus de la pointe, rayon 7) et son corps jusqu'à la pointe
  const points = [[0, -TETE_EPINGLE], [-5, -TETE_EPINGLE], [5, -TETE_EPINGLE], [0, -TETE_EPINGLE - RAYON_TETE + 1], [0, -7], [0, -1]];
  for (const graine of [1, 4, 7]) for (const ecran of ECRANS) {
    const b = banc(graine, ecran); let n = 0; const rates = [];
    for (const [x, y] of SOLS) {
      b.trame({ epingles: [{ numero: 3, x, y, t0: 100 }], gisements: [], taches: [] });
      for (const [dx, dy] of points) {
        const p = b.ou(x, y), e = b.toucher(p.x + dx, p.y + dy); n++;
        if (!(e.feuille?.genre === 'epingle' && e.feuille.numero === 3) || b.soumis.length > 0) rates.push([x, y, dx, dy, b.soumis[0]?.type ?? e.feuille?.genre ?? e.message?.cle ?? 'rien']);
        b.fermer();
      }
    }
    assert.ok(n > 600, `${n} touchers`);
    assert.equal(rates.length, 0, `graine ${graine}, ${ecran} : ${rates.length} touchers ratés sur ${n} ; ${JSON.stringify(rates.slice(0, 5))}`);
  }
});

test('157 a : le cœur se touche dans son disque dessiné ; un point à plus de l\'aimant de lui ne l\'ouvre pas', () => {
  for (const graine of [1, 4, 7]) {
    const b = banc(graine, ECRANS[0]), rates = [];
    for (const [x, y] of SOLS) {
      b.trame({ corps: goutte(x, y, 9), coeurs: [{ x, y }], gisements: [], taches: [], epingles: [] });
      const r = RAYON_COEUR * b.camera.echelle;
      for (let k = 0; k < 8; k++) {
        let p = b.ou(x, y); const c = Math.cos(k * Math.PI / 4), s = Math.sin(k * Math.PI / 4);
        if (b.toucher(p.x + 0.9 * r * c, p.y + 0.9 * r * s).feuille?.genre !== 'coeur') rates.push(['dedans', x, y, k]);
        b.fermer(); p = b.ou(x, y);
        const e = b.toucher(p.x + (r + 6) * c, p.y + (r + 6) * s);
        if (e.feuille?.genre === 'coeur' || e.loupe !== null) rates.push(['dehors', x, y, k]);
        // (Refondu, T2b-11 : une trame neuve entre deux touchers. Forme d'avant : une seule par cœur ; l'Appel du toucher d'à côté, encore en pointillés, se touche désormais, et sa goutte couvre
        // le cœur comme celle d'une épingle posée)
        b.fermer(); b.trame({ corps: goutte(x, y, 9), coeurs: [{ x, y }], gisements: [], taches: [], epingles: [] });
      }
    }
    assert.equal(rates.length, 0, `graine ${graine} : ${rates.length} ratés ; ${JSON.stringify(rates.slice(0, 6))}`);
  }
});

test('157 a : dans le cercle dessiné d\'un flocon, l\'Appel vise ce flocon ; hors du cercle et de l\'aimant, le sol', () => {
  for (const graine of [1, 4, 7]) {
    const b = banc(graine, ECRANS[0]), rates = [];
    for (const [x, y] of SOLS) {
      b.trame({ gisements: [{ numero: 0, x, y, reste: 200, resteInitial: 299 }], taches: [], epingles: [] });
      const G = b.vue.gisements, p = versEcran(b.camera, x + 0.5, y + 0.5);
      assert.deepEqual([G[1], G[2]], [x, y]);
      let r = 0; while (floconDessine(b.vue, x + 0.5 + r + 0.05, y + 0.5) !== null) r += 0.05;   // le rayon du cercle dessiné, en cellules
      for (let k = 0; k < 12; k++) {
        const c = Math.cos(k * Math.PI / 6), s = Math.sin(k * Math.PI / 6), dedans = 0.94 * r * b.camera.echelle;
        b.toucher(p.x + dedans * c, p.y + dedans * s);
        if (b.soumis[0]?.type !== 'appeler' || b.soumis[0].typeAppel !== 'gisement') rates.push(['dedans', x, y, k, b.soumis[0]?.typeAppel ?? 'rien']);
        b.fermer(); b.trame({ gisements: [{ numero: 0, x, y, reste: 200, resteInitial: 299 }], taches: [], epingles: [] });
      }
    }
    assert.equal(rates.length, 0, `graine ${graine} : ${rates.length} ratés ; ${JSON.stringify(rates.slice(0, 6))}`);
  }
});

test('157 a : pointVise rend le point du monde de versMonde et le point affiché ; sans ondes, ils se confondent et les mesures ne changent pas', () => {
  const b = banc(4, ECRANS[0]).trame({ gisements: [{ numero: 0, x: 30, y: 40, reste: 200, resteInitial: 299 }], taches: [], epingles: [] });
  const v = pointVise(b.camera, 500, 300), q = b.camera.ondes.versAffiche(v.x, v.y);
  assert.ok(Math.abs(q[0] - v.ax) < 1e-4 && Math.abs(q[1] - v.ay) < 1e-4, 'le point affiché du point logique');
  assert.equal(v.echelle, b.camera.echelle);
  delete b.camera.ondes;
  const l = pointVise(b.camera, 500, 300);
  assert.deepEqual([l.x, l.y, l.versAffiche], [l.ax, l.ay, null]);
  for (let k = 0; k < 40; k++) {
    const x = 26 + k * 0.21, y = 37.3 + k * 0.13, w = { x, y, ax: x, ay: y, versAffiche: null, echelle: 9 };
    assert.deepEqual(floconDessine(b.vue, x, y, w), floconDessine(b.vue, x, y));
    assert.deepEqual(cibleAppel(b.vue, x, y, 9, 3, w), cibleAppel(b.vue, x, y, 9, 3));
  }
});

test('157 a : dans la loupe, qui grossit la carte, la tête de l\'épingle se touche là où elle est dessinée', () => {
  for (const graine of [1, 4, 7]) {
    const b = banc(graine, [823, 707, 'souris']), rates = []; let n = 0;
    for (const [x, y] of SOLS) {
      // deux épingles à deux cases qui se touchent, l'une au-dessus de l'autre : la loupe s'ouvre (refondu, lot T2b-17, décision 240 c : une épingle et le bras sous elle ne l'ouvrent plus. Forme d'avant :
      // « une épingle sur un bras du corps : deux candidats serrés, la loupe s'ouvre »)
      const bras = segment(x - 4, y, x + 4, y);
      b.trame({ corps: bras, coeurs: [{ x: x - 4, y }], epingles: [{ numero: 3, x, y, t0: 100 }, { numero: 4, x, y: y + 1, t0: 100 }], gisements: [], taches: [], structures: [{ numero: 9, t: 0, c: 0, cellules: bras }] });
      const p = versEcran(b.camera, x + 0.5, y + 0.5), l = b.toucher(p.x, p.y).loupe;
      if (l) {
        n++;
        const e = b.toucher(l.cx + (p.x - l.x) * l.facteur, l.cy + (p.y - TETE_EPINGLE - l.y) * l.facteur);
        if (!(e.feuille?.genre === 'epingle' && e.feuille.numero === 3) || b.soumis.length > 0) rates.push([x, y, b.soumis[0]?.type ?? e.feuille?.genre ?? 'rien']);
      }
      b.fermer();
    }
    assert.ok(n > 50, `la loupe s'ouvre (${n})`);
    assert.equal(rates.length, 0, `graine ${graine} : ${rates.length} ratés sur ${n} ; ${JSON.stringify(rates.slice(0, 6))}`);
  }
});

test('157 b : toucher un flocon qui porte déjà ton épingle ouvre la feuille de cette épingle, feuille ouverte ou non ; le glisser, lui, pose toujours ; un flocon sans épingle reçoit l\'Appel', () => {
  for (const ecran of ECRANS) {
    const b = banc(4, ecran), gisements = [{ numero: 0, x: 30, y: 40, reste: 200, resteInitial: 299 }, { numero: 1, x: 40, y: 80, reste: 200, resteInitial: 299 }];
    const monde = { gisements, taches: [], epingles: [{ numero: 12, x: 31, y: 41, t0: 100, type: 'gisement' }], jetons: { libres: 2 } };
    let p = b.ou(28.2, 38.4), q = b.ou(40, 80);
    b.trame(monde);
    let e = b.toucher(p.x, p.y);
    assert.deepEqual([e.feuille?.genre, e.feuille?.numero, b.soumis], ['epingle', 12, []], `${ecran} : rien d'ouvert`);
    b.fermer();
    // une autre feuille ouverte (le cœur) : elle se ferme, celle de l'épingle s'ouvre
    const c = b.ou(52, 52);
    e = b.toucher(c.x, c.y); if (e.loupe) { b.fermer(); } else {
      assert.notEqual(e.feuille, null);
      p = b.ou(28.2, 38.4); e = b.toucher(p.x, p.y);
      assert.deepEqual([e.feuille?.genre, e.feuille?.numero, b.soumis], ['epingle', 12, []], `${ecran} : une feuille ouverte`);
      b.fermer();
    }
    q = b.ou(40, 80); b.toucher(q.x, q.y);
    assert.deepEqual([b.soumis[0]?.type, b.soumis[0]?.typeAppel], ['appeler', 'gisement'], `${ecran} : l'autre flocon`);
    // à la pause, la trame ne montre pas encore l'ordre : le second toucher ne le double pas, et le dit ; un jeton qui attend de même. (Refondu, T2b-11 : dans la feuille de
    // l'épingle en route, qui propose de la lever. Forme d'avant, 157 b : la même phrase, en message, `e.message?.cle === 'dejaAppele'`, sans rien à toucher)
    const enRoute = q => { const f = modeleHud({ vue: b.vue, etat: q, camera: b.camera, disposition: disposition(823, 707) }).feuille; assert.equal(f?.vu[0], 'Un Appel part déjà vers ce flocon.'); assert.equal(f.decision?.nom, 'lever'); return q.feuille?.genre; };
    e = b.toucher(q.x, q.y);
    assert.deepEqual([b.soumis, enRoute(e)], [[], 'attendue'], `${ecran} : deux touchers à la pause`); b.fermer();
    b.trame({ ...monde, jetons: { libres: 1, verrous: [{ fin: 9999, x: 40, y: 80, type: 'gisement' }] } });
    q = b.ou(40, 80); e = b.toucher(q.x, q.y);   // (sa feuille a pu déplacer la vue)
    assert.deepEqual([b.soumis, enRoute(e)], [[], 'attendue'], `${ecran} : un jeton qui attend`); b.fermer();
    // une Morsure plantée sur le flocon n'est pas un Appel : l'Appel part
    b.trame({ ...monde, epingles: [{ numero: 13, x: 40, y: 81, t0: 100, type: 5 }] });
    const h = b.ou(38.7, 78.4);
    b.toucher(h.x, h.y);
    assert.deepEqual([b.soumis[0]?.type, b.soumis[0]?.typeAppel], ['appeler', 'gisement'], `${ecran} : la Morsure`);
  }
});

test('T2b-11 : l\'épingle encore en pointillés se touche comme l\'épingle posée au même point ; tout contre le cœur, le même toucher ouvre la même feuille', () => {
  const b = banc(1, ECRANS[0]), n = { coeur: 0, epingle: 0 };
  for (const [x, y] of SOLS.filter((_, k) => k % 4 === 0)) {
    const r = RAYON_COEUR * b.camera.echelle, monde = { corps: goutte(x, y, 9), coeurs: [{ x, y }], gisements: [], taches: [], epingles: [] };
    for (let k = 0; k < 8; k++) for (let j = 0; j < 8; j++) {
      const c = [k, j].map(v => [Math.cos(v * Math.PI / 4), Math.sin(v * Math.PI / 4)]), dans = () => { const p = b.ou(x, y), e = b.toucher(p.x + 0.9 * r * c[1][0], p.y + 0.9 * r * c[1][1]); b.fermer(); return e.loupe ? 'loupe' : e.feuille?.genre; };
      b.trame(monde); b.fermer(); const p = b.ou(x, y); b.toucher(p.x + (r + 6) * c[0][0], p.y + (r + 6) * c[0][1]); const a = b.soumis[0]; b.fermer(); if (a?.type !== 'appeler') continue;
      const enRoute = dans(); b.trame({ ...monde, epingles: [{ numero: 3, x: a.x, y: a.y, t0: 100 }] }); const posee = dans();
      assert.equal(enRoute, posee === 'epingle' ? 'attendue' : posee, `cœur (${x}, ${y}), Appel (${a.x}, ${a.y}), toucher ${j}`); n[posee]++;
    }
  }
  assert.ok(n.coeur > 200 && n.epingle > 50, JSON.stringify(n));
});
