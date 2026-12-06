// Pilote de peau de la v2 (« dentelle vivante sous enveloppe ») : à chaque tic logique, il traduit le corps logique en petites
// textures à la résolution de la maille, et règle les agents de src/sim.js (SimPeau). La forme, la hiérarchie et l'éclat moyen
// de la matière sont une fonction déterministe du corps (le « lit », que la carte graphique tire de ces textures) ; la
// texture de la matière vient d'agents Physarum à la façon de la v1, les tisserands, qui vivent dans le lit et y tissent une
// dentelle toujours changeante ; de rares porteurs filent vers l'aval dans les veines, chacun un grain de lumière.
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
//                    de Dvis à Dfort), partie décimale = débit net signé (0,5 : nul ; au-dessus : de la cellule vers sa voisine)
//   flux     RGBA8   RG direction du flux net qui traverse la cellule (128 = nul) · B son intensité · A jeunesse (255 à la naissance, 0 après)
//   dentelle RGBA8   R présence (1 pour une cellule vivante, quelle que soit sa biomasse ; lissée dans le temps) · G amplitude de crête des
//                    veines (la carte graphique en tire, par B-spline, une crête dont la demi-largeur suit D^(1/4)) · B amplitude × niveau de la
//                    veine (0 à 1, force) · A présence du tissu (cellule vivante sans crête de veine)
//   forme    RGBA8   gardée pour les outils (toujours 128) : la forme est analytique (voir « les ondes »)
// plus quelques nombres par pas (this.P) : la densité voulue du lit, les réglages et les naissances des deux classes d'agents, la
// boîte englobante, le pouls, les ondes, la composition.
//
// Les ondes : la maille n'a que huit directions ; montrée telle quelle, elle donne l'allure d'un circuit imprimé. L'affichage la
// courbe par quatre ondes de cisaillement tirées à la graine (des vagues transverses, qui plient les droites sans les épaissir ni
// les amincir). Un point affiché q montre le point logique versLogique(q) = q + ecart(q) ; versEcran en est l'inverse exact (Newton).
// La carte graphique fait le même calcul (ONDES_GLSL, src/sim.js) : l'interface (un clic, une cible, un grain) passe par ces deux
// fonctions pour pointer la bonne cellule.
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
// la B-spline cubique, en une dimension (la carte graphique lit les textures de la maille avec elle)
function bspline(x) { x = x < 0 ? -x : x; return x < 1 ? 2 / 3 - x * x + 0.5 * x * x * x : x < 2 ? (2 - x) * (2 - x) * (2 - x) / 6 : 0; }

export const REGLAGES_PEAU = {
  // ---- lecture du corps ----
  Dvis: 3,            // conductance à partir de laquelle une arête est une veine
  Dfort: 1500,        // conductance d'un tronc franc : force 1 (le prototype « morphologie » va jusqu'à Dmax = 3 600 ; ses troncs passent 1 000)
  Qref: 3,            // débit net qui donne la pleine vitesse d'écoulement
  tauFlux: 2,         // temps (s) de la moyenne glissante du débit signé (le sens net d'une veine)
  grainMax: 60,       // quantité d'un grain plein, par cellule
  traitK: 0.11,       // demi-largeur du trait de secours (débogage, bouton « Veines »), en cellules, par unité de D^(1/4)
  monte: 0.7, tombe: 0.6,   // lissage de la biomasse et de la présence affichées, par tic : part du chemin faite en montant, part gardée en tombant
  seuilCorps: 0.06,   // biomasse affichée sous laquelle une cellule qui meurt est éteinte
  jeune: 12,          // tics pendant lesquels une cellule neuve est « jeune » (le front s'allume)
  barreau: 50,        // la gaine d'un tronc : une arête dont les deux bouts touchent (à une cellule près) une veine tant de fois plus forte
                      // qu'elle n'est pas montrée comme une veine (les capillaires qui doublent un tronc) ; leurs cellules restent du tissu
  // ---- la crête des veines (dentelle.G) : demi-largeur vue, en cellules, d'une veine de force a : creteMin + (creteMax − creteMin) × a^creteExp ----
  creteMin: 0.3, creteMax: 1.45, creteExp: 1.1,
  creteDiag: 0.32,    // une veine en diagonale prête cette part de son amplitude aux deux coins de son carré (sans quoi la B-spline l'amincit)
  // ---- les ondes : la maille courbée à l'affichage ----
  courbe: 1,          // 0 : la maille telle quelle ; 1 : courbée
  ondeK: 0.30,        // cisaillement de chaque onde (amplitude × nombre d'onde) : la somme des quatre reste sous √2, l'affichage ne se replie jamais
  ondeL: [9, 14],     // longueurs d'onde (cellules), tirées dans cet intervalle
  // ---- le pouls ----
  periode: 360,       // pas de peau par battement (6 s)
  biais: 1.0,         // dissymétrie du va-et-vient des porteurs : 1 = toujours vers l'aval (ils filent à la systole, s'arrêtent presque au creux)
  biaisFlux: 0.6,     // la même pour la dérive de la dentelle : elle bat, recule un peu au creux, mais avance vers l'aval
  // ---- le lit : la densité de matière voulue (l'éclat moyen ; la dentelle des tisserands n'en donne que la texture) ----
  litTronc: 1.8,      // un tronc franc
  litFine: 0.75,      // la veine la plus fine, en part du tronc franc (le niveau de la veine passe de l'un à l'autre)
  litTissu: 0.3,      // le tissu (biomasse pleine ; 55 % à biomasse nulle : une cellule vivante n'est jamais vide) : une membrane sombre,
                      // pour que la largeur vue d'une veine soit la sienne (l'écran comprime les écarts d'éclat : gamma 1/2,2)
  sursaut: 1.6,       // le front : une cellule neuve s'allume d'autant de plus (sa jeunesse s'éteint en `jeune` tics) ; à 0,8, une pointe
                      // neuve plafonnait à 76 % de l'éclat d'un tissu mûr au rendu logiciel (85 % sur la carte graphique)
  // ---- les tisserands (agents Physarum, comme la v1) ----
  tisseDensite: 2.0,  // tisserands par texel de piste dans le lit (la v1 en a de l'ordre de 1 à 2 par texel dans son corps)
  tisse: { vitesse: 50, capteur: 4, angle: 0.65, virage: 0.45, agitation: 0.15, saturation: 0.7, attrait: 0, vie: 6, aligne: 0.12 },
  decay: 0.90, diff: 0.42,   // évaporation et diffusion de leur piste, par pas (celles de la v1)
  hors: 0.5,          // hors du lit, la piste garde cette part par pas
  biaisCap: 0.25,     // le flux net tire leur cap vers l'aval (au plus fort du battement, en part du virage)
  derive: 12,         // et fait dériver toute la dentelle vers l'aval, au plein débit (unités de monde par seconde)
  // ---- les porteurs : un grain de lumière chacun, qui file vers l'aval sur l'axe des veines ----
  porteurEcart: 26,   // un porteur tous les tant d'unités de monde le long d'un tronc franc
  rhoFine: 0.35,      // part de cette densité dans la plus fine des veines
  vitessePorteur: 42, // au plein débit, à la systole (unités/s) ; 3 au creux
  viePorteur: 6,      // durée de vie moyenne (s) ; il meurt aussi une fois livré, au bout de sa veine
  porte: { capteur: 6, angle: 0.6, virage: 0.5, seuil: 0.3 },   // suivi de la crête ; livré quand l'intérieur de la veine tombe sous seuil
  grainTaille: 4,     // diamètre d'un grain (unités de monde) : au moins 4 pixels au téléphone
  grainEclat: 0.4,
  fxDecay: [0.87, 0.955, 0.90, 0.93], fxDiff: 0.40,   // r : la traîne d'un grain (une comète de 6 à 8 unités)
  // ---- la population (aucune mesure : un modèle, voir _naissances) ----
  partPorteurs: 0.03, // part des places réservées aux porteurs (fixée par le tempérament de chaque place)
  remplir: 0.6,       // temps (s) pour combler un manque
  plein: 0.9,         // au-delà de cette part des places d'une classe, la demande est réduite (et le pilote le dit : mesures.echelle)
  marge: 1.25, margeFixe: 0.004,   // places actives : la population voulue × marge + une part fixe de toutes les places
  pleine: 0,                       // banc : 1 rend toutes les places actives (le pire cas du coût) ; les naissances suivent, la population reste la même
  sursautNaissance: 2,             // les naissances sont tant de fois plus probables sur une cellule jeune (le front se peuple vite)
  // ---- la composition ----
  plancherVeine: 0.4, plancherTissu: 0.22,    // part de la densité voulue qui reste là où la piste est nulle (veines : la corde)
                                              // et entre les brins (tissu : la membrane)
  seuil: 0.65,        // un brin : là où la piste passe tant de fois sa moyenne locale
  douceur: 0.18,      // demi-largeur du bord des brins (en part de la moyenne locale), en plus de l'anticrénelage
  moyenne: 14,        // échelle (unités de monde) de la moyenne locale de la piste
  confiance: [0.05, 0.22],   // moyenne locale (en part de la piste attendue) sous laquelle la texture s'efface au profit d'un remplissage uni
  bordVeine: 0.35, bordTissu: 0.35,   // le contour vivant : le bord du tissu glisse d'au plus 0,8 × bord cellules (celui des veines, en part
                                      // de leur demi-largeur : 0,8 × bord cellules pour la plus grosse), vers l'extérieur là où la piste
                                      // dépasse sa moyenne proche, vers l'intérieur là où elle lui manque
  bordEchelle: 4,                     // échelle (unités de monde) de cette moyenne proche
};

export class Peau {
  // maille : { W, H, cell } ; agents : nombre de places ; finesse : texels de piste par unité de monde ; graine : le hasard de la forme
  constructor({ W, H, cell = 8, agents = 1048576, finesse = 1, graine = 1 }, reglages = {}) {
    this.W = W; this.H = H; this.N = W * H; this.cell = cell;
    this.agents = agents; this.finesse = finesse; this.graine = graine | 0;
    this.R = { ...REGLAGES_PEAU, ...reglages, tisse: { ...REGLAGES_PEAU.tisse, ...(reglages.tisse || {}) }, porte: { ...REGLAGES_PEAU.porte, ...(reglages.porte || {}) } };
    const N = this.N;
    this.corps = new Uint8Array(N * 4); this.aretes = new Float32Array(N * 4); this.flux = new Uint8Array(N * 4);
    this.dentelle = new Uint8Array(N * 4);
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
    this.ampAff = new Float32Array(N);        // amplitude de crête affichée (lissée dans le temps)
    this.tic0 = 0; this.sous = 0; this.phase = 0; this.flot = 0;   // flot : temps d'écoulement (s), voir pas()
    this.est = [0, 0];                        // tisserands et porteurs que le pilote estime vivants (un modèle, pas une mesure)
    this.actifs = agents;                     // places actives (la fenêtre que SimPeau traite)
    this.mesures = { cellules: 0, veines: 0, surfaceLit: 0, longueurVeines: 0, surfaceNaissance: 0, demande: [0, 0], echelle: [1, 1], k: [0, 0] };
    this.P = {
      dt: 1 / 60, classe: 1,
      boite: new Float32Array([0, 0, W * cell, H * cell]),
      naitre: new Float32Array(4),            // probabilité de naissance par place libre et par pas : tisserands, porteurs ; sursaut au front ; -
      pouls: new Float32Array(4),             // battement de la dérive de la dentelle, battement des porteurs, -, systole (0..1)
      ondes: new Float32Array(16),            // quatre ondes : nombre d'onde (kx, ky, par unité de monde), phase, amplitude (unités de monde)
      dent: new Float32Array(4),              // seuil de crête (B-spline), demi-largeur de la veine la plus fine (cellules), de la plus forte, exposant
      litK: new Float32Array(4),              // densité voulue : tronc franc, part de la veine la plus fine, tissu, sursaut du front
      litP: new Float32Array(4),              // densité voulue la plus forte (le lit est rapporté à elle), part des porteurs dans la veine la plus fine
      tisse: new Float32Array(4),             // tisserands : vitesse, distance du capteur, angle du capteur, virage
      tisse2: new Float32Array(4),            // tisserands : agitation, saturation, attrait du lit, durée de vie
      tisse3: new Float32Array(4),            // tisserands : alignement sur l'axe des veines, -, -, -
      courant: new Float32Array(4),           // biais de cap vers l'aval, dérive vers l'aval, vitesse des porteurs, durée de vie des porteurs
      porte: new Float32Array(4),             // porteurs : capteur de crête, angle, virage, seuil de livraison
      dep: new Float32Array(4), decay: new Float32Array(4), diff: this.R.diff, hors: this.R.hors,
      fxDecay: new Float32Array(4), fxDiff: this.R.fxDiff, fxK: 1,
      grain: new Float32Array(4),             // -, taille du grain (texels), éclat, -
      actifs: agents,
      trait: new Float32Array(4),             // trait de secours (débogage) : demi-largeur de base, pente (× force)
      secours: 0,
      matiere: new Float32Array(4),           // composition : plancher des veines, du tissu, seuil des brins, mode (1 : matière seule, outil de banc)
      moyenne: new Float32Array(4),           // composition : niveau de la pyramide de la moyenne locale, confiance (de x à y), douceur des brins
      bord: new Float32Array(4),              // composition : déplacement du bord des veines, du tissu par la dentelle (cellules) ; niveau de la moyenne proche ; -
    };
    this._ondes();
    this.regler();
  }

  // (re)calcule ce qui ne dépend que des réglages ; à rappeler après avoir changé this.R
  regler(reglages) {
    if (reglages) { for (const k of Object.keys(reglages)) { if (k === 'tisse' || k === 'porte') Object.assign(this.R[k], reglages[k]); else this.R[k] = reglages[k]; } }
    const R = this.R, P = this.P, c = this.cell, t = R.tisse, f = this.finesse;
    if (reglages && ('courbe' in reglages || 'ondeK' in reglages || 'ondeL' in reglages)) this._ondes();
    this.rVis = Math.sqrt(Math.sqrt(R.Dvis)); this.rFort = Math.sqrt(Math.sqrt(R.Dfort));
    P.trait[0] = R.traitK * c * this.rVis; P.trait[1] = R.traitK * c * (this.rFort - this.rVis);
    // amplitude de crête voulue pour une demi-largeur h (cellules) : la B-spline d'une chaîne droite d'amplitude A vaut A × B(h) à h
    // de son axe ; la crête se voit au-dessus de seuilCrete = B(creteMax) (amplitude 1 pour la plus grosse veine)
    this.seuilCrete = bspline(R.creteMax);
    P.dent[0] = this.seuilCrete; P.dent[1] = R.creteMin; P.dent[2] = R.creteMax; P.dent[3] = R.creteExp;
    P.litK[0] = R.litTronc; P.litK[1] = R.litFine; P.litK[2] = R.litTissu; P.litK[3] = R.sursaut;
    P.litP[0] = Math.max(R.litTronc, R.litTissu) * (1 + R.sursaut); P.litP[1] = R.rhoFine;
    P.classe = 1 - R.partPorteurs;
    P.tisse[0] = t.vitesse; P.tisse[1] = t.capteur; P.tisse[2] = t.angle; P.tisse[3] = t.virage;
    P.tisse2[0] = t.agitation; P.tisse2[1] = t.saturation; P.tisse2[2] = t.attrait; P.tisse2[3] = t.vie;
    P.tisse3[0] = t.aligne;
    P.courant[0] = R.biaisCap; P.courant[1] = R.derive; P.courant[2] = R.vitessePorteur; P.courant[3] = R.viePorteur;
    P.porte[0] = R.porte.capteur; P.porte[1] = R.porte.angle; P.porte[2] = R.porte.virage; P.porte[3] = R.porte.seuil;
    // dépôt d'un tisserand : la piste moyenne vaut 1 là où ils sont aussi denses que voulu (tisseDensite par texel)
    P.dep[0] = (1 - R.decay) / R.tisseDensite; P.dep[1] = 0;
    P.decay[0] = R.decay; P.decay[1] = 0; P.decay[2] = 0; P.decay[3] = 0; P.diff = R.diff; P.hors = R.hors;
    P.fxDecay.set(R.fxDecay); P.fxDiff = R.fxDiff; P.fxK = f * f;
    P.grain[0] = 0; P.grain[1] = Math.max(1, Math.min(8, Math.round(R.grainTaille * f))); P.grain[2] = R.grainEclat; P.grain[3] = 0;
    P.matiere[0] = R.plancherVeine; P.matiere[1] = R.plancherTissu; P.matiere[2] = R.seuil;
    P.moyenne[0] = Math.max(0, Math.log2(R.moyenne * f)); P.moyenne[1] = R.confiance[0]; P.moyenne[2] = R.confiance[1]; P.moyenne[3] = R.douceur;
    P.bord[0] = R.bordVeine; P.bord[1] = R.bordTissu; P.bord[2] = Math.max(0, Math.log2(R.bordEchelle * f)); P.bord[3] = 0;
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
    return Math.min(1, this.seuilCrete / bspline(this.demiLargeur(a)));
  }
  // demi-largeur vue (cellules) d'une veine de niveau a (0..1)
  demiLargeur(a) {
    const R = this.R;
    return R.creteMin + (R.creteMax - R.creteMin) * Math.pow(a > 1 ? 1 : a < 0 ? 0 : a, R.creteExp);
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
  // le point logique que montre le point affiché (x, y), unités de monde (la carte graphique fait exactement ce calcul)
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
    const tc = this.corps, ta = this.aretes, tf = this.flux, td = this.dentelle, mAff = this.mAff, pres = this.pres;
    const sommet = this.sommet, fx = this.fx, fy = this.fy, qNet = this.qNet, amp = this.amp, ampAff = this.ampAff, niv = this.niv;
    sommet.fill(0); fx.fill(0); fy.fill(0); amp.fill(0); niv.fill(0);
    const P = this.P, aF = net ? 1 : Math.min(1, 0.1 / Math.max(0.1, R.tauFlux));
    let veines = 0, cellules = 0, longueur = 0;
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
    // une contribution de crête à la cellule i : amplitude A, niveau a
    const crete = (i, A, a) => {
      if (i < 0 || i >= N) return;
      if (A > amp[i]) { amp[i] = A; niv[i] = a; }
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
        crete(i, Am, a); crete(j, Am, a);
        if (k >= 2) {                                   // une diagonale prête une part de son amplitude aux deux coins de son carré
          const x = i % W;
          if (k === 2) { if (x + 1 < W) crete(i + 1, beta * Am, a); crete(i + W, beta * Am, a); }
          else { if (x > 0) crete(i - 1, beta * Am, a); crete(i + W, beta * Am, a); }
        }
        veines++; longueur += LEN[k] * c * (R.rhoFine + (1 - R.rhoFine) * a);
      }
    }
    // 2. les cellules : biomasse et présence affichées, sommet, satisfaction, grain ; flux net, jeunesse ; crête ; boîte englobante
    let x0 = W, y0 = H, x1 = -1, y1 = -1, surface = 0;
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
      // la crête (amplitude, niveau). Elle ne dépend pas de la présence : une cellule morte porte la crête qui la touche (le coin du
      // carré d'une diagonale, le bord d'un tronc). Lissée comme la présence : monte vite, s'éteint en 2 s
      let A = ampAff[i];
      A = net ? amp[i] : amp[i] >= A ? A + (amp[i] - A) * R.monte : Math.max(amp[i], A * R.tombe);
      if (A < 0.004) A = 0;
      ampAff[i] = A;
      td[b] = Math.round(255 * p);
      td[b + 1] = Math.round(255 * A);
      td[b + 2] = Math.round(255 * A * niv[i]);
      td[b + 3] = A > 0 ? 0 : Math.round(255 * p);      // le tissu : la présence des cellules vivantes que ne traverse aucune veine
      if (p > 0.02) { const x = i % W, y = (i - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; surface += p * c * c; }
    }
    // la boîte englobante du corps (maille logique), élargie de deux cellules : la crête lissée et les ondes débordent d'autant
    if (x1 < 0) { P.boite[0] = 0; P.boite[1] = 0; P.boite[2] = c; P.boite[3] = c; }
    else { const bx0 = Math.max(0, x0 - 2), by0 = Math.max(0, y0 - 2), bx1 = Math.min(W, x1 + 3), by1 = Math.min(H, y1 + 3); P.boite[0] = bx0 * c; P.boite[1] = by0 * c; P.boite[2] = (bx1 - bx0) * c; P.boite[3] = (by1 - by0) * c; }
    const M = this.mesures; M.cellules = cellules; M.veines = veines;
    M.surfaceLit = surface;                                         // l'aire du lit (unités²) : là où naissent les tisserands
    M.longueurVeines = longueur;                                    // longueur des veines, pondérée comme la naissance des porteurs
    M.surfaceNaissance = longueur * 2 * R.creteMin * c;             // ∫ du poids de naissance des porteurs (voir PEAU_LIT_FS)
    this.tic0 = tick; this.sous = 0;
    if (net) { this.est[0] = 0; this.est[1] = 0; }
    this._naissances(0.1);
    this.version++;
  }

  // Modèle de population (aucune mesure : le pilote ne sait que ce que dit la logique). Chaque place libre tire un point au hasard
  // dans la boîte englobante et y naît avec une probabilité k × poids (tisserand : l'intérieur du lit ; porteur : la crête des veines,
  // un par unité de longueur quelle que soit leur largeur) ; k est réglé, pour chaque classe, pour que les naissances compensent les
  // morts et comblent un manque en « remplir » secondes. La population voulue : tisseDensite tisserands par texel de piste dans le
  // lit, un porteur tous les porteurEcart le long des veines. Si une classe manque de places, sa demande est réduite (echelle < 1).
  _naissances(dt = 0) {
    const R = this.R, P = this.P, M = this.mesures, f2 = this.finesse * this.finesse;
    const boite = P.boite[2] * P.boite[3], pc = R.partPorteurs;
    const demande = [R.tisseDensite * f2 * M.surfaceLit, M.longueurVeines / R.porteurEcart];
    const voulu = R.pleine ? this.agents : Math.min(this.agents, Math.max(R.marge * demande[0] / (1 - pc), R.marge * demande[1] / pc) + R.margeFixe * this.agents);
    if (voulu > this.actifs || voulu < 0.85 * this.actifs) this.actifs = voulu;
    P.actifs = this.actifs;
    const places = [this.actifs * (1 - pc), this.actifs * pc], surf = [M.surfaceLit, M.surfaceNaissance], vie = [R.tisse.vie, R.viePorteur];
    const kmax = 0.999 / (1 + R.sursautNaissance);      // k × (1 + sursaut) reste une probabilité (sous 1 même arrondi en flottant 32 bits)
    for (let s = 0; s < 2; s++) {
      let d = demande[s], echelle = 1;
      if (d > R.plein * places[s]) { echelle = R.plein * places[s] / d; d = R.plein * places[s]; }
      let est = Math.min(this.est[s], d * 1.1, places[s]);
      const mortes = Math.max(places[s] - est, 0.05 * places[s]);
      const naissances = d / (vie[s] * 60) + Math.max(0, d - est) / (R.remplir * 60);    // par pas
      let k = surf[s] > 0 ? naissances * boite / (mortes * surf[s]) : 0;
      let fait = naissances; if (k > kmax) { fait = naissances * kmax / k; k = kmax; }
      if (dt > 0) est += fait * 60 * dt - est * dt / vie[s];
      this.est[s] = est < 0 ? 0 : est;
      M.demande[s] = d; M.echelle[s] = echelle; M.k[s] = k;
      P.naitre[s] = k;
    }
    P.naitre[2] = R.sursautNaissance; P.naitre[3] = 0;
  }

  // Un pas de peau (1/60 s) : le pouls avance. À appeler avant SimPeau.step(this.P).
  pas() {
    const R = this.R, P = this.P;
    const n = (this.tic0 * 6 + this.sous) % R.periode;
    this.sous++;
    this.phase = n / R.periode;
    const s = Math.sin(2 * Math.PI * this.phase);
    P.pouls[0] = (R.biaisFlux + s) / (1 + R.biaisFlux);
    P.pouls[1] = (R.biais + s) / (1 + R.biais);
    P.pouls[2] = 0;
    P.pouls[3] = 0.5 + 0.5 * s;
    // temps d'écoulement : l'intégrale exacte de pouls[0] depuis le tic 0 (une fonction du seul numéro de pas), pour les outils
    const T = (this.tic0 * 6 + this.sous - 1) / 60, b = R.biaisFlux, per = R.periode / 60;
    this.flot = (b * T + per / (2 * Math.PI) * (1 - Math.cos(2 * Math.PI * T / per))) / (1 + b);
    return P;
  }
}
