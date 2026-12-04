// Pilote de peau de la v2 (piste C, « dentelle procédurale ») : à chaque tic logique, il traduit le corps logique en petites
// textures à la résolution de la maille. La structure de la matière n'est plus tissée par des agents : la composition
// (src/render.js, drawPeau) la dessine elle-même, une dentelle cellulaire posée sur un champ lisse du corps. Les agents de
// src/sim.js (SimPeau) ne sont plus que des porteurs de lumière épars, qui filent dans les veines vers l'aval.
//
// Sens unique : la peau lit la logique, la logique ne lit jamais la peau. Rien ici ne lit la carte graphique,
// et rien ici n'écrit dans le corps logique (tests/peau.test.mjs le vérifie). Ce module n'a pas besoin de WebGL :
// il remplit des tableaux, que SimPeau.televerser() envoie tels quels.
//
// Ce que le pilote lit du corps (et rien d'autre ; voir docs/v2/peau.md, « le corps vu par la peau ») :
//   W, H        taille de la maille
//   tick        numéro du tic (cale le pouls : 60 tics = 6 s)
//   alive[i]    non nul si la cellule i = y × W + x est vivante (un drapeau 0/1 ou le numéro de son organisme)
//   m[i]        biomasse de la cellule, 0 à 1
//   D[4i + k]   conductance des 4 arêtes « avant » de la cellule : k = 0 est, 1 sud, 2 sud-est, 3 sud-ouest (0 = pas d'arête)
//   Q[4i + k]   débit de l'arête (≥ 0) ; son sens se lit sur phi
//   phi[i]      concentration : le débit va de la cellule la plus concentrée vers la moins concentrée
//   sat[i]      satisfaction de la cellule, 0 à 1 (facultatif)
//   food[i]     nourriture restante sur la cellule (facultatif)
//
// Ce qu'il écrit (W × H texels chacune, une ligne de texture par ligne de cellules) :
//   corps    RGBA8   R biomasse affichée · G force de veine au sommet (la plus forte arête qui touche la cellule) · B satisfaction · A nourriture restante
//   aretes   RGBA32F une valeur par arête avant (est, sud, sud-est, sud-ouest) : partie entière = force (0 : pas une veine ; 1 à 255 : D^(1/4)
//                    de Dvis à Dfort), partie décimale = débit net signé (0,5 : nul ; au-dessus : de la cellule vers sa voisine). Les porteurs
//                    de lumière y lisent les veines qu'ils suivent.
//   flux     RGBA8   RG direction du flux net qui traverse la cellule (128 = nul) · B son intensité · A jeunesse (255 à la naissance, 0 après)
//   dentelle RGBA8   R présence (1 pour une cellule vivante, quelle que soit sa biomasse ; lissée dans le temps) · G amplitude de crête des
//                    veines (la composition en tire, par B-spline, une crête dont la demi-largeur suit D^(1/4)) · B amplitude × niveau de la
//                    veine (0 à 1, force) · A présence du tissu (cellule vivante sans crête de veine)
//   orient   RGBA8   amplitude de crête répartie sur les quatre directions des veines (est, sud, sud-est, sud-ouest) : la dentelle des
//                    veines s'étire le long de la direction dominante
//   forme    RGBA8   gardée pour les outils (toujours 128) : la forme de la piste C est analytique (voir « les ondes »)
// plus quelques nombres par pas (this.P) : boîte englobante, porteurs de lumière, pouls, temps d'écoulement, ondes.
//
// Les ondes : la maille n'a que huit directions ; montrée telle quelle, elle donne l'allure d'un circuit imprimé. L'affichage la
// courbe par quatre ondes de cisaillement tirées à la graine (des vagues transverses, qui plient les droites sans les épaissir ni
// les amincir). Un point affiché q montre le point logique versLogique(q) = q + ecart(q) ; versEcran en est l'inverse exact (Newton).
// La composition et les porteurs de lumière font le même calcul sur la carte graphique (ONDES_GLSL, src/sim.js) : l'interface
// (un clic, une cible, un grain) passe par ces deux fonctions pour pointer la bonne cellule.
//
// Le débit affiché est un débit net : la moyenne glissante (tauFlux) du débit signé de chaque arête. Le corps du prototype bat
// (son pouls pousse et aspire le sucre dans les troncs) : le signe instantané d'un tronc près du cœur change presque à chaque tic,
// alors que son sens net est stable. La peau montre le sens net, et bat à son propre pouls (60 tics, calé sur tick).

const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1], LEN = [1, 1, Math.SQRT2, Math.SQRT2];

// hachage entier → [0, 1) (le hasard de la forme : tiré à la graine, le même d'un lancement à l'autre)
function hache(x, y, s) {
  let h = Math.imul((x * 374761393 + y * 668265263) ^ s, 0x9E3779B1);
  h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE3D); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// la B-spline cubique, en une dimension (la composition lit les textures de la maille avec elle)
function bspline(x) { x = x < 0 ? -x : x; return x < 1 ? 2 / 3 - x * x + 0.5 * x * x * x : x < 2 ? (2 - x) * (2 - x) * (2 - x) / 6 : 0; }

export const REGLAGES_PEAU = {
  // ---- lecture du corps ----
  Dvis: 3,            // conductance à partir de laquelle une arête est une veine
  Dfort: 1500,        // conductance d'un tronc franc : force 1 (le prototype « morphologie » va jusqu'à Dmax = 3 600 ; ses troncs passent 1 000)
  Qref: 3,            // débit net qui donne la pleine vitesse d'écoulement
  tauFlux: 2,         // temps (s) de la moyenne glissante du débit signé (le sens net d'une veine)
  grainMax: 60,       // quantité d'un grain plein, par cellule
  traitK: 0.11,       // demi-largeur du trait d'une veine (porteurs de lumière : leur tube), en cellules, par unité de D^(1/4)
  monte: 0.7, tombe: 0.6,   // lissage de la biomasse et de la présence affichées, par tic : part du chemin faite en montant, part gardée en tombant
  jeune: 12,          // tics pendant lesquels une cellule neuve est « jeune » (le front s'allume)
  barreau: 50,        // la gaine d'un tronc : une arête dont les deux bouts touchent (à une cellule près) une veine tant de fois plus forte
                      // qu'elle n'est pas montrée comme une veine (les capillaires qui doublent un tronc) ; leurs cellules restent du tissu
  // ---- la crête des veines (dentelle.G) : demi-largeur vue, en cellules, d'une veine de force a : creteMin + (creteMax − creteMin) × a^creteExp ----
  creteMin: 0.34, creteMax: 1.2, creteExp: 1.1,
  creteDiag: 0.32,    // une veine en diagonale prête cette part de son amplitude aux deux coins de son carré (sans quoi la B-spline l'amincit)
  // ---- les ondes : la maille courbée à l'affichage ----
  courbe: 1,          // 0 : la maille telle quelle ; 1 : courbée
  ondeK: 0.24,        // cisaillement de chaque onde (amplitude × nombre d'onde) : la somme des quatre reste sous √2, l'affichage ne se replie jamais
  ondeL: [9, 14],     // longueurs d'onde (cellules), tirées dans cet intervalle
  // ---- le pouls ----
  periode: 360,       // pas de peau par battement (6 s)
  biais: 1.0,         // dissymétrie du va-et-vient des porteurs de lumière : 1 = toujours vers l'aval (ils filent à la systole, s'arrêtent presque au creux)
  biaisFlux: 0.6,     // la même pour l'écoulement de la dentelle : elle bat, recule un peu au creux, mais avance vers l'aval
  tirets: 0.9,        // vitesse de la vague du trait de secours (débogage), en arêtes par seconde au plus fort du battement
  // ---- les porteurs de lumière (les seuls agents) ----
  capacite: 200000,   // unités de matière que 2 097 152 agents savent représenter (fixe le nombre d'agents par unité de matière)
  capaciteExposant: 0.3,
  porteurEcart: 26,   // un porteur tous les tant d'unités de monde le long d'un tronc franc (moins dans les veines fines)
  rhoFine: 0.25,      // part de cette densité dans la plus fine des veines
  tubeK: 1.0, tubeM: 0.5,    // demi-largeur du tube que suivent les porteurs : tubeK × demi-largeur du trait + tubeM (unités de monde)
  portee: 2.4,        // un porteur s'accroche à une veine jusqu'à cette distance, en demi-largeurs de tube
  remplirPoids: 0, remplirHasard: 0.35,     // aux carrefours : poids du remplissage de chaque veine (aucun : la dentelle ne dépose rien), du tirage au sort
  vieTransport: 7,    // durée de vie moyenne d'un porteur (s) ; il meurt aussi une fois livré, au bout de sa veine
  remplir: 0.6,       // temps (s) pour combler un manque de porteurs
  plein: 0.85,        // au-delà de cette part des places occupées, la densité baisse
  marge: 1.4, margeFixe: 0.004,    // places actives : la population voulue × marge + une part fixe de toutes les places
  transport: { vitesse: 46, capteur: 7, angle: 0.55, virage: 0.42, faim: 0.10, regen: 1.2, repulsion: 0.0, agitation: 0.06, saturation: 2.2, attrait: 1 },
  lent: 3, cours: 30, coursGrain: 70,   // sur une veine : vitesse plancher ; vitesse au plein débit (unités/s)
  virageVeine: 0.9,   // virage maximal par pas pour suivre une veine
  accroche: 1.6,      // attrait des veines pour un porteur égaré
  mortDehors: 1.0, mortEgare: 1.0, seuilCorps: 0.06,   // faim hors du corps, faim d'un porteur loin de toute veine, biomasse sous laquelle on est dehors
  hors: 0.9,          // évaporation supplémentaire de la piste hors du corps, par pas
  decay: [0.90, 0.90], diff: 0.42,
  fxDecay: [0.87, 0.955, 0.90, 0.93], fxDiff: 0.40,   // r : la traîne d'un porteur (une comète de 6 à 8 unités), g : braises
  grainTaille: 4,     // diamètre d'un porteur (unités de monde) : au moins 4 pixels au téléphone
  grainEclat: 0.9,
  // ---- la dentelle (composition) ----
  dentTissu: 10,      // taille d'une cellule de la dentelle du tissu (unités de monde ; une cellule de la maille en fait 8)
  dentVeine: 6.0,     // taille, en travers, d'une cellule de la dentelle des veines (serrée)
  dentEtire: 2.2,     // étirement de la dentelle des veines le long de leur direction
  ecoule: 1.6,        // durée (s) d'une phase de la carte de flux à deux phases (la dentelle est remise en place, en fondu, à chaque phase)
  avance: 22,         // chemin fait par la dentelle des veines pendant une phase, au plein débit (unités de monde)
  vagueL: 150,        // longueur de la vague qui court vers l'aval (unités de monde)
  vagueV: 3,          // sa vitesse : tant de longueurs par battement de temps d'écoulement
};

export class Peau {
  // maille : { W, H, cell } ; agents : nombre de places ; finesse : texels de piste par unité de monde ; graine : le hasard de la forme
  constructor({ W, H, cell = 8, agents = 1048576, finesse = 1, graine = 1 }, reglages = {}) {
    this.W = W; this.H = H; this.N = W * H; this.cell = cell;
    this.agents = agents; this.finesse = finesse; this.graine = graine | 0;
    this.R = { ...REGLAGES_PEAU, ...reglages, transport: { ...REGLAGES_PEAU.transport, ...(reglages.transport || {}) } };
    const N = this.N;
    this.corps = new Uint8Array(N * 4); this.aretes = new Float32Array(N * 4); this.flux = new Uint8Array(N * 4);
    this.dentelle = new Uint8Array(N * 4); this.orient = new Uint8Array(N * 4);
    this.forme = new Uint8Array(N * 4).fill(128);
    this.version = 0;                         // augmente à chaque tic : SimPeau sait qu'il faut téléverser
    this.mAff = new Float32Array(N);          // biomasse affichée (lissée)
    this.pres = new Float32Array(N);          // présence affichée (lissée)
    this.vivant = new Uint8Array(N);          // état au tic précédent, pour dater les naissances
    this.ne = new Int32Array(N).fill(-100000);
    this.sommet = new Uint8Array(N); this.fx = new Float32Array(N); this.fy = new Float32Array(N);
    this.qNet = new Float32Array(N * 4);      // débit signé moyen de chaque arête (le sens net)
    this.dmax = new Float32Array(N); this.fort = new Float32Array(N);   // conductance de la plus forte veine d'un sommet, et de son voisinage
    this.amp = new Float32Array(N);           // amplitude de crête de chaque cellule (la plus forte veine qui la touche, ou dont elle est un coin)
    this.niv = new Float32Array(N);           // niveau (force 0..1) de cette veine
    this.dir = new Float32Array(4 * N);       // poids des quatre directions de veine
    this.sens = new Float32Array(N);          // sens du flux net le long de la veine dominante (−1..1, rapporté à la direction de sa classe)
    this.ampAff = new Float32Array(N);        // amplitude de crête affichée (lissée dans le temps)
    this.tic0 = 0; this.sous = 0; this.phase = 0; this.tiret = 0; this.flot = 0;   // flot : temps d'écoulement (s), voir pas()
    this.est = [0, 0];                        // porteurs que le pilote estime vivants (un modèle, pas une mesure)
    this.actifs = agents;                     // places actives (la fenêtre que SimPeau traite)
    this.mesures = { cellules: 0, veines: 0, chaines: 0, surfaceVeines: 0, surfaceTissu: 0, demande: [0, 0], echelle: [1, 1], k: [0, 0] };
    this.P = {
      dt: 1 / 60, classe: 1,
      boite: new Float32Array([0, 0, W * cell, H * cell]),
      naitre: new Float32Array(4),            // probabilité de naissance : porteurs, (voile : 0) ; sursaut au front ; part des porteurs (1)
      veine: new Float32Array(4),             // tube : demi-largeur de base, pente (× force), densité relative de la veine la plus fine, portée d'accroche
      trait: new Float32Array(4),             // trait de secours : demi-largeur de base, pente (× force)
      pouls: new Float32Array(4),             // battement de l'écoulement, battement des porteurs, phase des tirets, systole (0..1)
      flot: new Float32Array(4),              // temps d'écoulement accumulé (en phases de la carte de flux), phase du pouls, vague (phase accumulée), -
      ondes: new Float32Array(16),            // quatre ondes : nombre d'onde (kx, ky, par unité de monde), phase, amplitude (unités de monde)
      traitA: new Float32Array(8), traitB: new Float32Array(8), traitC: new Float32Array(8),
      cours: new Float32Array(4), mort: new Float32Array(4), hors: 0.8,
      actifs: agents,
      front: 0, bord: 0,
      remplir: new Float32Array(4),
      secours: 0,                             // le trait de secours ne sert plus qu'au débogage (bouton « Veines »)
      dep: new Float32Array(4), decay: new Float32Array(4), diff: this.R.diff,
      fxDecay: new Float32Array(4), fxDiff: this.R.fxDiff, fxK: 1,
      grain: new Float32Array(4),             // part des porteurs, taille du point (texels), éclat, -
      dent: new Float32Array(4),              // composition : seuil de crête, taille de la dentelle du tissu, des veines, étirement
      dent2: new Float32Array(4),             // composition : avance par phase, longueur et vitesse de la vague, mode (0 : jeu)
    };
    this._ondes();
    this.regler();
  }

  // (re)calcule ce qui ne dépend que des réglages ; à rappeler après avoir changé this.R
  regler(reglages) {
    if (reglages) { for (const k of Object.keys(reglages)) { if (k === 'transport') Object.assign(this.R[k], reglages[k]); else this.R[k] = reglages[k]; } }
    const R = this.R, P = this.P, c = this.cell;
    if (reglages && ('courbe' in reglages || 'ondeK' in reglages || 'ondeL' in reglages)) this._ondes();
    this.rVis = Math.sqrt(Math.sqrt(R.Dvis)); this.rFort = Math.sqrt(Math.sqrt(R.Dfort));
    P.trait[0] = R.traitK * c * this.rVis; P.trait[1] = R.traitK * c * (this.rFort - this.rVis);
    P.veine[0] = R.tubeK * P.trait[0] + R.tubeM; P.veine[1] = R.tubeK * P.trait[1]; P.veine[2] = R.rhoFine; P.veine[3] = R.portee;
    P.classe = 1;                             // toutes les places sont des porteurs (plus de voile)
    const t = R.transport;
    P.traitA[0] = t.vitesse; P.traitA[1] = t.capteur; P.traitA[2] = t.angle; P.traitA[3] = t.virage;
    P.traitB[0] = t.faim; P.traitB[1] = t.regen; P.traitB[2] = R.vieTransport; P.traitB[3] = t.repulsion;
    P.traitC[0] = t.agitation; P.traitC[1] = t.saturation; P.traitC[2] = R.accroche; P.traitC[3] = t.attrait;
    for (let k = 4; k < 8; k++) { P.traitA[k] = P.traitA[k - 4]; P.traitB[k] = P.traitB[k - 4]; P.traitC[k] = P.traitC[k - 4]; }
    P.cours[0] = R.lent; P.cours[1] = R.cours; P.cours[2] = R.coursGrain; P.cours[3] = R.virageVeine;
    P.remplir[0] = 1; P.remplir[1] = R.remplirPoids; P.remplir[2] = R.remplirHasard;
    P.front = 0; P.bord = 0;
    P.mort[0] = R.mortDehors; P.mort[1] = R.mortEgare; P.mort[2] = R.seuilCorps; P.mort[3] = 0; P.hors = R.hors;
    P.decay[0] = R.decay[0]; P.decay[1] = R.decay[1]; P.decay[2] = 0.9; P.decay[3] = 0.9; P.diff = R.diff;
    P.fxDecay.set(R.fxDecay); P.fxDiff = R.fxDiff;
    this.capacite = R.capacite * Math.pow(Math.max(1, this.agents) / 2097152, R.capaciteExposant);
    this.agentsParMatiere = this.agents / this.capacite;
    // amplitude de crête voulue pour une demi-largeur h (cellules) : la B-spline d'une chaîne droite d'amplitude A vaut A × B(h) à h
    // de son axe ; la crête se voit au-dessus de seuilCrete = B(creteMax) (amplitude 1 pour la plus grosse veine)
    this.seuilCrete = bspline(R.creteMax);
    P.dent[0] = this.seuilCrete; P.dent[1] = R.dentTissu; P.dent[2] = R.dentVeine; P.dent[3] = R.dentEtire;
    P.dent2[0] = R.avance; P.dent2[1] = R.vagueL; P.dent2[2] = R.vagueV;
    this._naissances();
  }

  // force d'une arête de conductance D : 0 si ce n'est pas une veine, sinon 1 à 255 selon D^(1/4)
  force(D) {
    if (!(D >= this.R.Dvis)) return 0;
    const a = (Math.sqrt(Math.sqrt(D)) - this.rVis) / (this.rFort - this.rVis);
    return 1 + Math.round(254 * (a > 1 ? 1 : a));
  }
  // amplitude de crête d'une veine de niveau a (0..1)
  amplitude(a) {
    const R = this.R, h = R.creteMin + (R.creteMax - R.creteMin) * Math.pow(a > 1 ? 1 : a < 0 ? 0 : a, R.creteExp);
    return Math.min(1, this.seuilCrete / bspline(h));
  }

  // ---- les ondes : quatre vagues transverses tirées à la graine ----
  _ondes() {
    const R = this.R, O = this.P.ondes, s = this.graine, c = this.cell;
    for (let j = 0; j < 4; j++) {
      const th = (j + 0.15 + 0.7 * hache(j, 1, s * 977 + 5)) * Math.PI / 4;          // directions réparties sur le demi-tour
      const L = (R.ondeL[0] + (R.ondeL[1] - R.ondeL[0]) * hache(j, 2, s * 977 + 5)) * c;  // longueur d'onde, unités de monde
      const k = 2 * Math.PI / L;
      O[4 * j] = k * Math.cos(th); O[4 * j + 1] = k * Math.sin(th);
      O[4 * j + 2] = 2 * Math.PI * hache(j, 3, s * 977 + 5);
      O[4 * j + 3] = R.courbe * R.ondeK / k;                                           // amplitude : cisaillement ondeK
    }
  }
  // l'écart affiché → logique au point affiché (x, y) (unités de monde) ; out reçoit [dx, dy, ∂dx/∂x, ∂dx/∂y, ∂dy/∂x, ∂dy/∂y]
  ecart(x, y, out = new Float64Array(6)) {
    const O = this.P.ondes;
    out.fill(0);
    for (let j = 0; j < 4; j++) {
      const kx = O[4 * j], ky = O[4 * j + 1], a = O[4 * j + 3]; if (a === 0) continue;
      const kn = Math.hypot(kx, ky), ex = -ky / kn, ey = kx / kn;                      // le déplacement est transverse à l'onde
      const ph = kx * x + ky * y + O[4 * j + 2], sn = Math.sin(ph), cs = Math.cos(ph);
      out[0] += a * ex * sn; out[1] += a * ey * sn;
      out[2] += a * ex * cs * kx; out[3] += a * ex * cs * ky; out[4] += a * ey * cs * kx; out[5] += a * ey * cs * ky;
    }
    return out;
  }
  // le point logique que montre le point affiché (x, y), unités de monde (la composition fait exactement ce calcul)
  versLogique(x, y) { const e = this.ecart(x, y); return [x + e[0], y + e[1]]; }
  // l'inverse : où s'affiche le point logique (x, y) (Newton sur q + ecart(q) = p ; convergence quadratique, au dix-milliardième d'unité)
  versEcran(x, y) {
    let qx = x, qy = y; const e = new Float64Array(6);
    for (let it = 0; it < 12; it++) {
      this.ecart(qx, qy, e);
      const rx = qx + e[0] - x, ry = qy + e[1] - y;
      if (rx * rx + ry * ry < 1e-20) break;
      const a = 1 + e[2], b = e[3], cc = e[4], d = 1 + e[5], det = a * d - b * cc;
      qx -= (d * rx - b * ry) / det; qy -= (a * ry - cc * rx) / det;
    }
    return [qx, qy];
  }

  // Un tic logique vient de passer : relit le corps et refait les textures.
  // net : sans lissage (départ, saut dans le temps) ; la matière se remet alors en place d'un coup.
  tic(corps, net = false) {
    const { W, H, N, R } = this, c = this.cell;
    const alive = corps.alive, m = corps.m, D = corps.D, Q = corps.Q, phi = corps.phi, sat = corps.sat, food = corps.food;
    const tick = corps.tick | 0;
    const tc = this.corps, ta = this.aretes, tf = this.flux, td = this.dentelle, to = this.orient, mAff = this.mAff, pres = this.pres;
    const sommet = this.sommet, fx = this.fx, fy = this.fy, qNet = this.qNet, amp = this.amp, ampAff = this.ampAff, niv = this.niv, dir = this.dir, sens = this.sens;
    sommet.fill(0); fx.fill(0); fy.fill(0); amp.fill(0); niv.fill(0); dir.fill(0); sens.fill(0);
    const P = this.P, w0 = P.veine[0], w1 = P.veine[1], aF = net ? 1 : Math.min(1, 0.1 / Math.max(0.1, R.tauFlux));
    let veines = 0, surfV = 0, cellules = 0;
    // 0. la plus forte veine de chaque sommet, puis de son voisinage (3 × 3) : pour reconnaître la gaine des troncs
    const dmax = this.dmax, fort = this.fort, Dv = R.Dvis, kB = R.barreau, beta = R.creteDiag;
    dmax.fill(0);
    for (let i = 0; i < N; i++) {
      if (!alive[i]) continue;
      for (let k = 0; k < 4; k++) { const d = D[4 * i + k]; if (!(d >= Dv)) continue; const j = i + DX[k] + W * DY[k]; if (d > dmax[i]) dmax[i] = d; if (d > dmax[j]) dmax[j] = d; }
    }
    if (kB > 0) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; let f = 0;
      for (let dy = -W; dy <= W; dy += W) { const a = dmax[i + dy - 1], b = dmax[i + dy], cc = dmax[i + dy + 1]; if (a > f) f = a; if (b > f) f = b; if (cc > f) f = cc; }
      fort[i] = f;
    }
    // une contribution de crête à la cellule i : amplitude A, niveau a, direction k, sens s (−1..1)
    const crete = (i, A, a, k, s) => {
      if (i < 0 || i >= N) return;
      dir[4 * i + k] += A;
      if (A > amp[i]) { amp[i] = A; niv[i] = a; sens[i] = s; }
    };
    // 1. les arêtes : force, débit net signé ; ce qu'elles donnent aux sommets, au flux des cellules et à la crête
    for (let i = 0; i < N; i++) {
      const e = 4 * i;
      if (!alive[i]) { ta[e] = ta[e + 1] = ta[e + 2] = ta[e + 3] = 0.5; qNet[e] = qNet[e + 1] = qNet[e + 2] = qNet[e + 3] = 0; continue; }
      cellules++;
      for (let k = 0; k < 4; k++) {
        const d = D[e + k];
        if (!(d > 0)) { ta[e + k] = 0.5; qNet[e + k] = 0; continue; }
        const j = i + DX[k] + W * DY[k], inst = phi[i] >= phi[j] ? Q[e + k] : -Q[e + k];
        let qs = qNet[e + k]; qs = qs === 0 ? inst : qs + aF * (inst - qs); qNet[e + k] = qs;
        const ux = DX[k] / LEN[k] * qs, uy = DY[k] / LEN[k] * qs;
        fx[i] += ux; fy[i] += uy; fx[j] += ux; fy[j] += uy;
        let A = this.force(d);
        if (A > 0 && kB > 0 && kB * d < (fort[i] < fort[j] ? fort[i] : fort[j])) A = 0;
        if (A === 0) { ta[e + k] = 0.5; continue; }
        const qa = qs < 0 ? -qs : qs;
        let qn = Math.sqrt(qa / R.Qref); if (qn > 1) qn = 1;
        const qsg = qs < 0 ? -qn : qn;
        ta[e + k] = A + 0.5 + 0.49 * qsg;
        if (A > sommet[i]) sommet[i] = A;
        if (A > sommet[j]) sommet[j] = A;
        const a = (A - 1) / 254, Am = this.amplitude(a);
        crete(i, Am, a, k, qsg); crete(j, Am, a, k, qsg);
        if (k >= 2) {                                   // une diagonale prête une part de son amplitude aux deux coins de son carré
          const x = i % W;
          if (k === 2) { if (x + 1 < W) crete(i + 1, beta * Am, a, k, qsg); crete(i + W, beta * Am, a, k, qsg); }
          else { if (x > 0) crete(i - 1, beta * Am, a, k, qsg); crete(i + W, beta * Am, a, k, qsg); }
        }
        veines++; surfV += LEN[k] * c * 2 * (w0 + w1 * a) * (R.rhoFine + (1 - R.rhoFine) * a);
      }
    }
    // 2. les cellules : biomasse et présence affichées, sommet, satisfaction, grain ; flux net, jeunesse ; crête ; boîte englobante
    let x0 = W, y0 = H, x1 = -1, y1 = -1, surfT = 0;
    for (let i = 0; i < N; i++) {
      const b = 4 * i, v = alive[i] ? 1 : 0;
      if (v && !this.vivant[i]) this.ne[i] = net ? -100000 : tick;
      this.vivant[i] = v;
      let a = mAff[i], p = pres[i];
      if (v) { const cible = m[i] > 1 ? 1 : m[i]; a = net ? cible : a + (cible - a) * R.monte; p = net ? 1 : p + (1 - p) * R.monte; }
      else { a = net ? 0 : a * R.tombe; p = net ? 0 : p * R.tombe; }
      if (a < 0.004) a = 0;
      if (p < 0.004) p = 0;
      mAff[i] = a; pres[i] = p;
      tc[b] = Math.round(255 * a);
      tc[b + 1] = sommet[i];
      tc[b + 2] = v && sat ? Math.round(255 * (sat[i] > 1 ? 1 : sat[i] < 0 ? 0 : sat[i])) : 255;   // hors du corps : neutre, pour ne pas ternir le bord
      tc[b + 3] = food ? Math.round(255 * Math.min(1, food[i] / R.grainMax)) : 0;
      const f = Math.sqrt(fx[i] * fx[i] + fy[i] * fy[i]) * 0.5;
      if (f > 1e-9) { let qn = Math.sqrt(f / R.Qref); if (qn > 1) qn = 1; const k = 63.5 / f; tf[b] = Math.round(128 + fx[i] * k); tf[b + 1] = Math.round(128 + fy[i] * k); tf[b + 2] = Math.round(255 * qn); }
      else { tf[b] = 128; tf[b + 1] = 128; tf[b + 2] = 0; }
      const age = tick - this.ne[i];
      const jeune = v && age < R.jeune ? 1 - age / R.jeune : 0;
      tf[b + 3] = Math.round(255 * jeune);
      // la crête (amplitude, niveau) et ses directions. Elle ne dépend pas de la présence : une cellule morte porte la crête qui la
      // touche (le coin du carré d'une diagonale, le bord d'un tronc). Lissée comme la présence : monte vite, s'éteint en 2 s
      let A = ampAff[i];
      A = net ? amp[i] : amp[i] >= A ? A + (amp[i] - A) * R.monte : Math.max(amp[i], A * R.tombe);
      if (A < 0.004) A = 0;
      ampAff[i] = A;
      td[b] = Math.round(255 * p);
      td[b + 1] = Math.round(255 * A);
      td[b + 2] = Math.round(255 * A * niv[i]);
      td[b + 3] = A > 0 ? 0 : Math.round(255 * p);      // le tissu : la présence des cellules vivantes que ne traverse aucune veine
      const sd = dir[b] + dir[b + 1] + dir[b + 2] + dir[b + 3];
      if (sd > 0 && A > 0) { const k = 255 * A / sd; to[b] = Math.round(dir[b] * k); to[b + 1] = Math.round(dir[b + 1] * k); to[b + 2] = Math.round(dir[b + 2] * k); to[b + 3] = Math.round(dir[b + 3] * k); }
      else { to[b] = to[b + 1] = to[b + 2] = to[b + 3] = 0; }
      if (p > 0.02) { const x = i % W, y = (i - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; surfT += a * c * c; }
    }
    // la boîte englobante du corps (maille logique), élargie de deux cellules : la crête lissée déborde d'autant
    if (x1 < 0) { P.boite[0] = 0; P.boite[1] = 0; P.boite[2] = c; P.boite[3] = c; }
    else { const bx0 = Math.max(0, x0 - 2), by0 = Math.max(0, y0 - 2), bx1 = Math.min(W, x1 + 3), by1 = Math.min(H, y1 + 3); P.boite[0] = bx0 * c; P.boite[1] = by0 * c; P.boite[2] = (bx1 - bx0) * c; P.boite[3] = (by1 - by0) * c; }
    const M = this.mesures; M.cellules = cellules; M.veines = veines; M.surfaceVeines = surfV; M.surfaceTissu = surfT;
    this.tic0 = tick; this.sous = 0;
    if (net) { this.est[0] = 0; this.est[1] = 0; }
    this._naissances(0.1);
    this.version++;
  }

  // Modèle de population des porteurs de lumière (aucune mesure : le pilote ne sait que ce que dit la logique).
  // Chaque place morte tire un point au hasard dans la boîte englobante et naît là, dans le tube d'une veine, avec une probabilité
  // k × (rhoFine + (1 − rhoFine) × force) ; k est réglé pour que les naissances compensent les morts et comblent un manque en « remplir » secondes.
  _naissances(dt = 0) {
    const R = this.R, P = this.P, M = this.mesures;
    const boite = P.boite[2] * P.boite[3];
    // un porteur tous les porteurEcart le long d'un tronc franc : surfaceVeines compte 2 × demi-largeur du tube × densité relative
    const demande = M.surfaceVeines / (2 * (P.veine[0] + P.veine[1]) * R.porteurEcart);
    const voulu = Math.min(this.agents, R.marge * demande + R.margeFixe * this.agents);
    if (voulu > this.actifs || voulu < 0.85 * this.actifs) this.actifs = voulu;
    P.actifs = this.actifs;
    const places = this.actifs;
    let d = demande, echelle = 1;
    if (d > R.plein * places) { echelle = R.plein * places / d; d = R.plein * places; }
    let est = Math.min(this.est[0], d * 1.1, places);
    const mortes = Math.max(places - est, 0.05 * places);
    const naissances = d / (R.vieTransport * 60) + Math.max(0, d - est) / (R.remplir * 60);    // par pas
    let k = M.surfaceVeines > 0 ? naissances * boite / (mortes * M.surfaceVeines) : 0;
    let fait = naissances; if (k > 1) { fait = naissances / k; k = 1; }
    if (dt > 0) est += fait * 60 * dt - est * dt / R.vieTransport;
    this.est[0] = est < 0 ? 0 : est; this.est[1] = 0;
    M.demande[0] = d; M.demande[1] = 0; M.echelle[0] = echelle; M.echelle[1] = 1; M.k[0] = k; M.k[1] = 0;
    P.naitre[0] = k; P.naitre[1] = 0; P.naitre[2] = 0; P.naitre[3] = 1;   // toutes les places sont des porteurs
    P.dep[0] = 0; P.dep[1] = 0;                                         // la dentelle ne vient pas de leur piste : ils ne déposent que leur lumière
    const f2 = this.finesse * this.finesse;
    const taille = Math.max(1, Math.min(8, Math.round(R.grainTaille * this.finesse)));
    P.grain[0] = 1; P.grain[1] = taille; P.grain[2] = R.grainEclat; P.grain[3] = 0;
    P.fxK = f2;
  }

  // Un pas de peau (1/60 s) : le pouls avance, l'écoulement de la dentelle aussi. À appeler avant SimPeau.step(this.P).
  pas() {
    const R = this.R, P = this.P;
    const n = (this.tic0 * 6 + this.sous) % R.periode;
    this.sous++;
    this.phase = n / R.periode;
    const s = Math.sin(2 * Math.PI * this.phase);
    P.pouls[0] = (R.biaisFlux + s) / (1 + R.biaisFlux);
    P.pouls[1] = (R.biais + s) / (1 + R.biais);
    this.tiret += (0.5 + 0.5 * s) * R.tirets / 60; this.tiret -= Math.floor(this.tiret);
    P.pouls[2] = this.tiret;
    P.pouls[3] = 0.5 + 0.5 * s;
    // temps d'écoulement : il avance au rythme du pouls (vite à la systole, un peu en arrière au creux). C'est l'intégrale exacte de
    // pouls[0] depuis le tic 0 (une fonction du seul numéro de pas : la même image au même instant, quel que soit le chemin)
    const T = (this.tic0 * 6 + this.sous - 1) / 60, b = R.biaisFlux, per = R.periode / 60;
    const t = (b * T + per / (2 * Math.PI) * (1 - Math.cos(2 * Math.PI * T / per))) / (1 + b);
    this.flot = t;
    P.flot[0] = (t / R.ecoule) % 4096;        // en phases de la carte de flux
    P.flot[1] = this.phase;
    P.flot[2] = (t / per) % 4096;             // en battements : la vague qui court vers l'aval
    P.flot[3] = 0;
    return P;
  }
}
