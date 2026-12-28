// Tâche S1-2e (décision 172 c) : ce que les captures de la vraie page ont montré et que les essais ne voyaient pas (docs/v2/s1/captures/s1-2e/, ses deux
// parties du § 4 de docs/v2/s1/neuf-s1-1-e.md rejouées à 1400 × 966 et à 390 × 844). Relevé avant : « Ton cœur a faim : il part vers ce qui te nourrit »
// écrit sur le mot « vide » de son flocon (graine 21, 2:38 ; graine 22, 2:54) ; « Reste d'Azur » sans rien qui montre le reste ; « Ton corps a grandi de
// 2 cellules : Entretien − 2 S », quand ses veines épaissies coûtaient ; « Rompu ici : usé au contact d'Azur » contre un reste gris ; au téléphone, « Tronc » et « Artère » par-dessus la cause.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerLentilles, etiquettesScene } from '../src/interface/lentilles.js';
import { motArret } from '../src/interface/textes/ressenti.js';
import { SOUCHE_AZUR } from '../src/logique/rivales/azur.js';
import { creerHud, disposition, modeleHud, pucesEcran } from '../src/interface/hud.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, TAILLES = [[1400, 966], [390, 844]], net = t => t.replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const coupent = (a, b) => Math.min(a.x + a.l / 2, b.x + b.l / 2) - Math.max(a.x - a.l / 2, b.x - b.l / 2) > 1 && Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2) > 1;
/** La toile de la page à cette taille, comme principal.js la dessine : `dessiner(v, modèle)` rend la scène. */
function toileDe([L, H], v) {
  const d = disposition(L, H, { u1: true, j2: true }), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), toile = creerDocument().createElement('canvas');
  redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 57, cy: 57.5, rayon: 50 });
  toile.getContext('2d').measureText = t => ({ width: 8 * t.length });
  const lentilles = creerLentilles({ toile, densite: () => 1 });
  return { camera, d, ctx: toile.getContext('2d'), dessiner: (w, modele) => lentilles.dessiner(w, { lentille: 0 }, camera, { largeur: L, hauteur: H, echelle: d.e, u1: d.u1 === true, ressenti: modele }) };
}
/** Sa partie (celle du cinquième joueur neuf, ou du quatrième) : le ressenti nourri à chaque tic depuis `de`, `voir(v, modèle)` tous les `pas` tics. */
function suivre(graine, de, fin, pas, voir, joueur = 'e') {
  const lecteur = F.creerLecteur(), r = creerRessenti();
  rejouerNeuf(graine, { joueur, fin: fin + 1, suivre(m, P) {
    if (m.tic - 1 < de) return;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer); r.trame(v);
    if ((v.tic - de) % pas === 0) voir(v, r.modele);
    rendreTrame(P, t.buffer);
  } });
}
// des points de la flèche, cinq par pas
const points = f => { const l = []; for (let k = 1; k <= f.pas; k++) for (let e = 0; e <= 4; e++) l.push([f.px[k - 1] + (f.px[k] - f.px[k - 1]) * e / 4, f.py[k - 1] + (f.py[k] - f.py[k - 1]) * e / 4]); return l; };
const motsDe = s => [...(s.fleche?.texte ? [s.fleche] : []), ...s.ressenti.etiquettes, ...(s.objectif && !s.objectif.etiquette.cachee ? [s.objectif.etiquette] : []), ...(s.azur && !s.azur.etiquette.cachee ? [s.azur.etiquette] : [])];

test('captures s2e : aucun mot de la carte ne se pose sur le « vide » d\'un flocon, et la cause de la marche du cœur reste écrite', () => {
  for (const [graine, de, fin] of [[21, 1500, 1900], [22, 1600, 2000]]) {
    let pages = null; const vus = TAILLES.map(() => ({ vides: 0, marches: 0, dites: 0 }));
    suivre(graine, de, fin, 10, (v, m) => {
      pages ??= TAILLES.map(t => toileDe(t, v));
      pages.forEach((p, k) => {
        const s = p.dessiner(v, m), ou = `graine ${graine}, tic ${v.tic}, ${TAILLES[k].join(' × ')}`;
        for (const f of s.flocons) if (f.mot !== null) { vus[k].vides++; const b = { x: f.x, y: f.y, l: f.motL, h: f.motH }; for (const e of motsDe(s)) assert.ok(!coupent(e, b), `${ou} : « ${net(e.texte)} » sur « vide »`); }
        if (s.fleche?.trait) { vus[k].marches++; if (s.fleche.texte !== '') vus[k].dites++; }
      });
    });
    for (const [k, o] of vus.entries()) { assert.ok(o.vides >= 15 && o.marches >= 10, `${graine} ${TAILLES[k]} ${JSON.stringify(o)}`); assert.ok(o.dites >= 0.9 * o.marches, `${graine}, ${TAILLES[k].join(' × ')} : dite ${o.dites} fois sur ${o.marches}`); }
  }
});

test('captures s2e : un anneau gris montre le reste que le mot nomme, le mot caché ou dit par le combat compris', () => {
  const p = { restes: 0, tus: 0 };
  suivre(22, 1640, 1900, 10, (v, m) => {
    const { dessiner, camera, ctx } = toileDe(TAILLES[0], v); ctx.appels.length = 0; const s = dessiner(v, m).ressenti;
    assert.equal(s.restes.length, m.restes.length);
    m.restes.forEach((o, k) => {
      const c = versEcran(camera, o.x + 0.5, o.y + 0.5), a = s.restes[k]; p.restes++; if (!s.etiquettes.some(e => e.genre === 'reste')) p.tus++;
      assert.ok(Math.hypot(a.x - c.x, a.y - c.y) < 1 && a.r >= 8, `tic ${v.tic}`);
      assert.ok(ctx.appels.some(q => q[0] === 'arc' && Math.hypot(q[1] - c.x, q[2] - c.y) < 1 && q[3] === a.r), `tic ${v.tic} : tracé`);
    });
  });
  assert.ok(p.restes >= 15 && p.tus >= 1, JSON.stringify(p));
});

// refondu à la décision 184 (d), cahier du J3, § 0.66 : le nombre est la part de ce qui est nommé. Forme d'avant : toute la hausse de l'Entretien (la.total - p.total)
// refondu à la décision 194 (b), cahier du J3, § 0.76 : les veines, ou les cellules, sont nommées quand elles font les deux tiers de la hausse ; sinon « Ton corps coûte plus », et toute la hausse.
// Formes d'avant : la moitié, et le silence sinon ; « Ton corps a grandi de 13 cellules : Entretien − 3 S par pouls », « Tes veines ont épaissi : Entretien − 2 S par pouls »
test('captures s2e : dans ses deux parties, ce que l\'Économie dit d\'un Entretien qui monte est ce que la trame en montre (champ 29) : les veines, les cellules, ou les deux', () => {
  const dits = {};
  for (const [graine, fin] of [[21, 3600], [22, 3200]]) {
    const pouls = [];
    suivre(graine, 60, fin, 1, (v, m) => {
      if (v.tic % 60 !== 59) return;
      let n = 0; for (let i = 0; i < v.N; i++) if (v.proprio[i] === F.JOUEUR) n++;
      const combat = Math.max(0, v.lignes[2] - v.tableauBord[F.TB_ENTRETIEN_VEINES] - v.tableauBord[F.TB_ENTRETIEN_TISSU]);
      pouls.push({ n, total: v.lignes[2] + v.lignes[3] - combat, veines: v.tableauBord[F.TB_ENTRETIEN_VEINES], tissu: v.tableauBord[F.TB_ENTRETIEN_TISSU] });
      const t = net(m.gain.texte), ou = `graine ${graine}, tic ${v.tic} : « ${t} »`, q = /^(Ton corps a grandi|Tes veines ont épaissi|Ton corps coûte plus) : − (\d+) S$/.exec(t);
      if (q === null || m.gain.cause.p !== Math.floor((v.tic + 1) / 60)) return;
      // (refait à la décision 199 a, 2 : vraie de bout en bout depuis le pouls d'avant, ou depuis celui d'avant encore ; forme d'avant : celui d'avant encore seulement)
      dits[q[1]] = (dits[q[1]] ?? 0) + 1; const la = pouls.at(-1), vraie = p => {
        const dv = la.veines - p.veines, dt = la.tissu - p.tissu, tout = la.total - p.total;
        if (Number(q[2]) !== Math.max(1, Math.round(q[1] === 'Tes veines ont épaissi' ? dv : q[1] === 'Ton corps a grandi' ? dt : tout))) return false;
        return q[1] === 'Tes veines ont épaissi' ? 3 * dv >= 2 * tout : q[1] === 'Ton corps a grandi' ? 3 * dt >= 2 * tout && la.n > p.n : 3 * dv < 2 * tout && (3 * dt < 2 * tout || la.n <= p.n);
      };
      assert.ok(vraie(pouls.at(-2)) || vraie(pouls.at(-3)), ou);
    });
  }
  assert.ok(Object.values(dits).reduce((s, x) => s + x, 0) >= 4 && dits['Tes veines ont épaissi'] >= 1, JSON.stringify(dits));
});

// (refondu, décision 251 c, 4 : ce que l'écran nommait « un reste » est « un bras coupé d'Azur » ; formes d'avant : « Rompu ici : usé par un reste d'Azur »)
test('captures s2e : une rupture par l\'usure contre un reste gris le dit, sur la carte et au carnet ; contre une cellule vivante, « d\'Azur »', () => {
  // (refondu, décision 190 e : la rupture sépare cinq cellules, sans quoi l'écran se tait ; forme d'avant : `corps` = CORPS.slice(0, -1), rien derrière la cellule morte)
  const lecteur = F.creerLecteur(), W = 104, corps = [...segment(48, 52, 65, 52), ...segment(67, 51, 71, 51)], i = 52 * W + 66;
  const dit = gris => {
    const r = creerRessenti(); const cellules = segment(67, 52, 72, 52);
    const v = lecteur.lire(trameEveil({ tic: 300, corps, etrangers: cellules.map(([x, y]) => [x, y, AZUR]), j2: codeAzur(corps.length, cellules.length), evenements: [{ type: 'rupture', a1: F.JOUEUR, a2: i, a3: F.CAUSES_RUPTURE.usure }] }));
    for (const [x, y] of cellules) if (gris) v.cellules[F.CE_LARGEUR * (y * v.W + x) + F.CE_SAT] = F.SAT_LAMBEAU;
    r.trame(v); return [net(r.modele.ruptures[0].texte), net(r.annonces().find(a => /^rupture/.test(a.cle)).texte)];
  };
  assert.deepEqual(dit(false), ['Rompu ici : usé au contact d\'Azur', 'Rompu ici : usé au contact d\'Azur. Ce qui est au-delà n\'est plus relié à ton cœur.']);
  assert.deepEqual(dit(true), ['Rompu ici : usé par un bras coupé d\'Azur', 'Rompu ici : usé par un bras coupé d\'Azur. Ce qui est au-delà n\'est plus relié à ton cœur.']);
  for (const t of dit(true)) conforme(t);
});

test('captures s2e : au téléphone aussi, le nom d\'une structure qui apparaît ne se pose pas sur une cause ; sans place, il se cache', () => {
  let causes = 0, temoins = 0, page = null;
  suivre(22, 1500, 1800, 10, (v, m) => {
    page ??= toileDe(TAILLES[1], v); const s = page.dessiner(v, m), E = etiquettesScene(s, []), dits = motsDe(s);
    if (dits.length === 0) return;
    causes++;
    for (const [dx, dy] of [[0, 0], [6, -2], [-8, 1], [14, 3]]) {
      const x = v.coeurs[F.CO_X] + dx, y = v.coeurs[F.CO_Y] + dy, sans = pucesEcran(v, [{ numero: 7, t: 1, rang: 0, nom: 'Tronc', x, y }], page.camera, [], [])[0];
      const boite = b => ({ x: b.x + b.l / 2, y: b.y + b.h / 2, l: b.l, h: b.h });
      if (sans && dits.some(e => coupent(boite(sans.boite), e))) temoins++;
      for (const q of pucesEcran(v, [{ numero: 7, t: 1, rang: 0, nom: 'Tronc', x, y }, { numero: 8, t: 1, rang: 1, nom: 'Artère', x: x + 5, y: y + 2 }], page.camera, E, [])) for (const e of dits) assert.ok(!coupent(boite(q.boite), e), `tic ${v.tic} : « ${q.nom} » sur « ${net(e.texte)} »`);
    }
  });
  assert.ok(causes >= 15 && temoins >= 15, `${causes}, ${temoins}`);
});

// (vu à 2:00, graine 21, à 1400 × 966 : « Tronc » sur la pointe de la flèche, l'instant même où le joueur neuf la croyait aller à droite)
test('captures s2e : le nom d\'une structure ne se pose pas sur la flèche du cœur en marche ; il va à côté, ou se cache', () => {
  for (const taille of TAILLES) {
    let marches = 0, temoins = 0, posees = 0, page = null;
    suivre(21, 1080, 1378, 10, (v, m) => {
      page ??= toileDe(taille, v); const s = page.dessiner(v, m), f = s.fleche; if (!f?.trait) return;
      marches++;
      const X = v.coeurs[F.CO_X], Y = v.coeurs[F.CO_Y], noms = [{ numero: 7, t: 1, rang: 0, nom: 'Tronc', x: X, y: Y }, { numero: 8, t: 1, rang: 1, nom: 'Artère', x: X + 6, y: Y - 3 }];
      const surElle = q => points(f).some(([x, y]) => x > q.boite.x && x < q.boite.x + q.boite.l && y > q.boite.y && y < q.boite.y + q.boite.h);
      if (pucesEcran(v, noms, page.camera, etiquettesScene(s, []), []).some(surElle)) temoins++;
      for (const q of pucesEcran(v, noms, page.camera, etiquettesScene(s, [], true), [])) { posees++; assert.ok(!surElle(q), `${taille.join(' × ')}, tic ${v.tic} : « ${q.nom} » sur la flèche`); }
    });
    // au téléphone, ces deux noms près du cœur n'ont pas de place libre : ils se cachent le temps de la marche
    assert.ok(marches >= 15 && temoins >= 5 && (taille === TAILLES[1] || posees >= 5), `${taille.join(' × ')} : ${marches} marches, ${temoins} témoins, ${posees} noms posés`);
  }
});

// (vu à 2:29 et 2:42, graine 21, à 390 × 844 : la pointe de la flèche sur le « 2 » de « 2 à toi s'usent », puis sur « Ton Appel s'use »)
test('captures s2e : un mot de la carte laisse libre la flèche du cœur en marche tant qu\'une autre place existe, aux deux tailles', () => {
  const compte = TAILLES.map(() => ({ mots: 0, dessus: 0 }));
  for (const [graine, de, fin] of [[21, 1440, 1700], [21, 3480, 3600], [22, 1700, 1800], [22, 2660, 2720]]) {
    let pages = null;
    suivre(graine, de, fin, 10, (v, m) => {
      pages ??= TAILLES.map(t => toileDe(t, v));
      pages.forEach((p, k) => {
        const s = p.dessiner(v, m), f = s.fleche; if (!f?.trait) return;
        for (const e of s.ressenti.etiquettes) { compte[k].mots++; if (points(f).some(([x, y]) => Math.abs(x - e.x) < e.l / 2 && Math.abs(y - e.y) < e.h / 2)) compte[k].dessus++; }
      });
    });
  }
  for (const [k, c] of compte.entries()) assert.ok(c.mots >= 60 && c.dessus === 0, `${TAILLES[k].join(' × ')} : ${c.dessus} mots sur la flèche, de ${c.mots}`);
});

// (Décision 189 a) L'essai ci-dessus ne gardait plus rien de cela depuis la réunion de T2a : dans ces parties-là, un mot d'épingle trouve toujours une autre place,
// et la mutation F21 (« la cause se pose sur la flèche du cœur en marche ») y passait. Ici, la flèche prend toute la place autour de l'épingle.
test('captures s2e : sans autre place que la flèche du cœur en marche, le mot d\'une épingle et celui d\'un reste gris se cachent ; une rupture et un combat s\'y écrivent', () => {
  const [L, H] = TAILLES[1], camera = { largeurEcran: L, hauteurEcran: H, echelle: 3 }, x = L / 2, y = 400, fleche = [{ x, y, l: L, h: 260 }], P = (a, b) => ({ x: a, y: b });
  const vide = { services: [], ruptures: [], ondes: [], usees: [], sites: [], coeurs: [], tombes: [], sauts: [], trous: [], parees: [], restes: [] };
  const service = { numero: 1, rang: 0, x0: x - 60, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, use: null, route: false, texte: '5 cellules sur 8' };
  const mots = { service: { services: [service] }, usure: { services: [{ ...service, use: 4, mots: ['Ton Appel s\'use : 24 s', '4 pouls'] }] }, reste: { restes: [{ x, y, texte: 'Reste d\'Azur', court: null }] },
    rupture: { ruptures: [{ x, y, texte: 'Rompu ici', t0: 0 }] }, tombe: { tombes: [{ x, y, texte: 'Contact', soi: false }] } };
  const poser = (m, o) => placerRessenti({ ...vide, ...m }, camera, P, { mesurer: t => 7 * t.length, ...o });
  for (const [genre, m] of Object.entries(mots)) {
    // rien autour d'elle, puis des flocons partout : son mot se pose toujours ; la flèche partout : il se cache, sauf une alerte
    for (const o of [{}, { evites: fleche, nTrajet: 0 }]) assert.deepEqual(poser(m, o).etiquettes.map(e => e.genre), [genre], `${genre} ${JSON.stringify(o)}`);
    const s = poser(m, { evites: fleche, nTrajet: 1 }), dit = genre === 'rupture' || genre === 'tombe';
    assert.deepEqual([s.etiquettes.map(e => e.genre), s.cachees], dit ? [[genre], 0] : [[], 1], genre);
  }
});

// (Décision 183, critère 183-1 : « portent à l'écran la cause ») Vu sur la vraie page à 390 × 844, partie 13 du quatrième joueur neuf : la plaie de 3 min 12
// arrêtait son Appel, l'écran le savait, et son mot, sans place entre l'anneau de l'Objectif et « Ton cœur part manger », se cachait seize secondes de suite.
test('captures s2e : la cause d\'un Appel arrêté est écrite sur la carte, aux deux tailles, même quand son lieu est encombré', () => {
  let pages = null; const vus = TAILLES.map(() => ({ arrets: 0, plaies: 0, sans: [] }));
  suivre(13, 1400, 2540, 10, (v, m) => {
    pages ??= TAILLES.map(t => toileDe(t, v));
    pages.forEach((p, k) => {
      const L = p.dessiner(v, m).ressenti.etiquettes.filter(e => e.genre === 'usure').map(e => net(e.texte).toLowerCase());
      for (const a of m.arrets) {
        const mot = net(motArret(a, v.tic, SOUCHE_AZUR)).toLowerCase(), i = L.findIndex(e => e.includes(mot));
        vus[k].arrets++; if (a.cause === 'plaie') vus[k].plaies++;
        if (i >= 0) L.splice(i, 1); else vus[k].sans.push(`${v.tic} : ${mot}`);
      }
    });
  }, 'd');
  for (const [k, o] of vus.entries()) {
    assert.ok(o.arrets >= 60 && o.plaies >= 25, `${TAILLES[k].join(' × ')} : ${o.arrets} arrêts, ${o.plaies} par une plaie`);
    assert.ok(o.sans.length <= 0.01 * o.arrets, `${TAILLES[k].join(' × ')} : ${o.sans.length} causes sans place sur ${o.arrets} : ${o.sans.slice(0, 12).join(' ; ')}`);
  }
});

// refondu à la décision 194 (b) : la rangée dit toute chute, ce qu'un Appel apporte, ou où en est le corps ; sa couleur suit ce qu'elle dit. Formes d'avant : la classe « alerte » d'un flocon
// vide, sans elle pour « Ton corps a grandi »
test('captures s2e : à l\'Économie, une chute a sa couleur, une hausse la sienne ; où en est le corps n\'est ni l\'une ni l\'autre', () => {
  const v = F.creerLecteur().lire(trameEveil({ tic: 300, bilan: { S: { revenu: 20, entretien: -16, pertes: -2 } } })), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  const d = disposition(1400, 966, { j2: true, u1: true }), doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle: { bouton: () => true } }); hud.disposer(1400, 966, { u1: true });
  const ton = (texte, t) => { hud.image(modeleHud({ vue: v, etat: {}, camera, disposition: d, notions: ['morsure'], gain: { texte, ton: t, cause: null, tresor: 0, feuille: null, version: 1 } })); return role(hud.racine, 'economie-cause').getAttribute('data-ton'); };
  assert.equal(ton('Flocon de départ vide : − 12 S', 'perte'), 'perte'); assert.equal(ton('Flocon riche te nourrit : + 8 S', 'hausse'), 'hausse'); assert.equal(ton('Ton corps grandit : + 4 cellules', 'etat'), 'etat');
});
