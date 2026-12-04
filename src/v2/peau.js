// Pilote de peau de la v2 : à chaque tic logique, il traduit le corps logique en quatre petites textures à la
// résolution de la maille, que la matière lumineuse (les agents de src/sim.js, SimPeau) vient habiller.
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
//   corps   RGBA8   R biomasse affichée · G force de veine au sommet (la plus forte arête qui touche la cellule) · B satisfaction · A nourriture restante
//   aretes  RGBA32F une valeur par arête avant (est, sud, sud-est, sud-ouest) : partie entière = force (0 : pas une veine ; 1 à 255 : D^(1/4)
//                   de Dvis à Dfort), partie décimale = débit net signé (0,5 : nul ; au-dessus : de la cellule vers sa voisine)
//   flux    RGBA8   RG direction du flux net qui traverse la cellule (128 = nul) · B son intensité · A jeunesse (255 à la naissance, 0 après)
//   forme   RGBA8   RG déplacement affiché du centre de la cellule (128 = aucun ; ±127 = ±0,5 cellule) : la maille n'a que huit directions,
//                   la peau courbe ce qu'elle montre (veines lissées le long de leurs chaînes, ondulation et tremblé tirés à la graine) ;
//                   tout ce qui est dessiné (tissu, veines, nourriture) et tout ce que les agents lisent passe par la même forme
// plus quelques nombres par pas (this.P) : boîte englobante, probabilités de naissance, dépôts, pouls.
//
// Le débit affiché est un débit net : la moyenne glissante (tauFlux) du débit signé de chaque arête. Le corps du prototype bat
// (son pouls pousse et aspire le sucre dans les troncs) : le signe instantané d'un tronc près du cœur change presque à chaque tic,
// alors que son sens net est stable. La peau montre le sens net, et bat à son propre pouls (60 tics, calé sur tick).

const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1], LEN = [1, 1, Math.SQRT2, Math.SQRT2];
const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];

// hachage entier → [0, 1) (le hasard de la forme : tiré à la graine, le même d'un lancement à l'autre)
function hache(x, y, s) {
  let h = Math.imul((x * 374761393 + y * 668265263) ^ s, 0x9E3779B1);
  h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE3D); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export const REGLAGES_PEAU = {
  // ---- lecture du corps ----
  Dvis: 3,            // conductance à partir de laquelle une arête est une veine (trait de secours, agents de transport)
  Dfort: 1500,        // conductance d'un tronc franc : force 1 (le prototype « morphologie » va jusqu'à Dmax = 3 600 ; ses troncs passent 1 000)
  Qref: 3,            // débit net qui donne la pleine vitesse d'écoulement
  tauFlux: 2,         // temps (s) de la moyenne glissante du débit signé (le sens net d'une veine)
  grainMax: 60,       // quantité d'un grain plein, par cellule
  traitK: 0.11,       // demi-largeur du trait d'une veine, en cellules, par unité de D^(1/4) (comme le rendu du prototype)
  monte: 0.7, tombe: 0.6,   // lissage de la biomasse affichée, par tic : part du chemin faite en montant, part gardée en tombant
  jeune: 12,          // tics pendant lesquels une cellule neuve est « jeune » (le front s'allume)
  barreau: 50,        // la gaine d'un tronc : une arête dont les deux bouts touchent (à une cellule près) une veine tant de fois plus forte
                      // qu'elle n'est pas montrée comme une veine. Ce sont les capillaires qui doublent un tronc : barreaux d'une échelle,
                      // rail parallèle. Leurs cellules restent du tissu, sous le voile (0 : toutes les arêtes sont montrées)
  // ---- la forme : la maille courbée à l'affichage ----
  courbe: 1,          // 0 : la maille telle quelle (huit directions, ce que montrait la passe 1) ; 1 : la forme courbée
  ondule: 0.30,       // ondulation lente (cellules) : un champ de bruit lisse de longueur d'onde onduleL, tiré à la graine
  onduleL: 10,        // longueur d'onde de l'ondulation (cellules) : les longues droites de la maille deviennent des courbes lâches
  tremble: 0.15,      // tremblé propre à chaque cellule (cellules) : casse la régularité des mailles et des deltas
  chaineK: 0.5,       // un sommet est sur une chaîne si ses deux plus fortes veines l'emportent (la troisième < chaineK × la deuxième)
  lisseIt: 3, lisseK: 0.5,   // lissage le long des chaînes : nombre de passes, part du chemin vers le milieu de ses deux voisines
  rails: 0.4,         // deux chaînes parallèles à moins de 2,3 cellules l'une de l'autre se rapprochent chacune d'autant (cellules) : à
                      // l'écran elles ne font plus qu'un tronc large, au lieu de deux traits côte à côte comme les pistes d'un circuit
  suitGaine: 0.6,     // les cellules qui bordent une chaîne suivent son lissage (la gaine suit le tronc)
  courbeMax: 0.4,     // déplacement maximal d'un centre de cellule (cellules)
  courbeSuit: 0.3,    // part du chemin faite par tic vers la nouvelle forme (pas de saut quand une veine naît ou meurt)
  // ---- le pouls ----
  periode: 360,       // pas de peau par battement (6 s)
  biais: 1.0,         // dissymétrie du va-et-vient des grains de lumière : 0 = aller-retour égal, 1 = toujours vers l'aval (ils
                      // marquent le sens : ils filent à la systole et s'arrêtent presque au creux, sans jamais revenir)
  biaisFlux: 0.6,     // la même pour le gros de la matière : elle bat, recule un peu au creux, mais avance vers l'aval (tools/banc/
                      // peau-flux.mjs, 577 s, téléphone : part nette du déplacement 0,76 ; elle était de 0,30 avec 0,25 et biais 0,6)
  tirets: 0.9,        // vitesse de la vague du trait de secours, en arêtes par seconde au plus fort du battement
  // ---- la matière ----
  capacite: 200000,   // unités de matière que 2 097 152 agents savent représenter (fixe le nombre d'agents par unité de matière)
  capaciteExposant: 0.3,   // avec moins d'agents, chacun représente moins de matière que la simple règle de trois : la capacité
                           // suit (agents / 2 097 152)^0,3 ; un téléphone garde assez d'agents par unité de surface pour tisser sa dentelle
  partTransport: 0.7, // part des places d'agents réservées au transport (les cordons) ; le reste fait le voile
  rhoVeine: 2.2,      // matière par unité de surface dans le tube d'un tronc franc (la piste vaut environ 1,1 fois cette densité)
  rhoFine: 0.12,      // part de cette densité dans la plus fine des veines
  rhoVoile: 0.20,     // matière par unité de surface sur le tissu (biomasse 1)
  tubeK: 1.6, tubeM: 0.5,    // demi-largeur du tube que suivent les agents : tubeK × demi-largeur du trait + tubeM (unités de monde)
                      // Ces trois-là font la hiérarchie : un tronc large et plein, un capillaire fin et pâle, un tissu en membrane
                      // (tools/banc/peau-hierarchie.mjs, 577 s, téléphone : largeur vue tronc / capillaire 1,24 à 1,29 avec 0,35 / 0,32 / 1,0)
  portee: 2.4,        // un agent de transport s'accroche à une veine jusqu'à cette distance, en demi-largeurs de tube
  remplirPoids: 1.5,  // aux carrefours : poids du remplissage de chaque veine (sa piste rapportée à la densité voulue)
  remplirHasard: 0.35,     // et poids du tirage au sort qui départage
  vieTransport: 7, vieVoile: 9,    // durée de vie moyenne d'un agent (s) : la matière se renouvelle et suit le corps
  remplir: 0.6,       // temps (s) pour combler un manque d'agents (un front qui pousse, un départ)
  plein: 0.85,        // au-delà de cette part des places occupées, la densité baisse et chaque agent dépose davantage
  marge: 1.4, margeFixe: 0.01,     // places actives : la population voulue × marge + une part fixe de toutes les places
  front: 12,          // sursaut de naissances sur les cellules jeunes (un front qui pousse s'allume en une seconde)
  attraitFront: 0,    // et attrait de ces cellules pour le voile (0,8 l'y faisait courir, mais il désertait alors les cordons mûrs, éteints)
  bordVoile: 0.3,     // aversion du voile pour le bord du tissu (biomasse affichée sous 0,4) : la dentelle ne longe plus le bord en liseré
                      // et remplit les lobes ; à 0,8 les cordons fins s'éteignent. Elle croît avec le nombre d'agents : nulle à 262 144 et
                      // moins (avec si peu d'agents, ce sont les brins qui longent le bord qui dessinent les cordons fins), pleine à 2 097 152
  // ---- agents : vitesse, capteurs (comme la v1 : distance, angle, virage), faim, goût pour sa propre piste (attrait), etc. ----
  transport: { vitesse: 46, capteur: 7, angle: 0.55, virage: 0.42, faim: 0.10, regen: 1.2, repulsion: 0.0, agitation: 0.10, saturation: 2.2, attrait: 1 },
  voile: { vitesse: 36, capteur: 4, angle: 0.60, virage: 0.50, faim: 0.10, regen: 1.0, repulsion: 0.35, agitation: 0.25, saturation: 0.55, attrait: 1 },
  lent: 4, cours: 30, coursGrain: 95,   // sur une veine : vitesse plancher, vitesse du gros des agents et des grains au plein débit (unités/s)
  virageVeine: 0.9,   // virage maximal par pas pour suivre une veine
  accroche: 1.6,      // attrait des veines pour un agent de transport égaré
  mortDehors: 1.0, mortEgare: 1.0, seuilCorps: 0.06,   // faim hors du corps, faim d'un agent de transport loin de toute veine, biomasse sous laquelle on est dehors
  balance: 10,        // vitesse à laquelle le flux du tissu balance le voile, au plus fort du battement (unités/s)
  hors: 0.9,          // évaporation supplémentaire de la piste hors du corps, par pas
  // ---- piste ----
  decay: [0.90, 0.90], diff: 0.42,
  fxDecay: [0.84, 0.955, 0.90, 0.93], fxDiff: 0.45,
  // ---- grains de lumière ----
  grainEcart: 6,      // un porteur naît tous les grainEcart (unités de monde) le long d'un tronc franc ; il vit peu : il meurt une fois livré
  grainTaille: 1.5,   // diamètre d'un grain (unités de monde)
  grainEclat: 1.0,
};

export class Peau {
  // maille : { W, H, cell } ; agents : nombre de places ; finesse : texels de piste par unité de monde ; graine : le hasard de la forme
  constructor({ W, H, cell = 8, agents = 1048576, finesse = 1, graine = 1 }, reglages = {}) {
    this.W = W; this.H = H; this.N = W * H; this.cell = cell;
    this.agents = agents; this.finesse = finesse; this.graine = graine | 0;
    this.R = { ...REGLAGES_PEAU, ...reglages, transport: { ...REGLAGES_PEAU.transport, ...(reglages.transport || {}) }, voile: { ...REGLAGES_PEAU.voile, ...(reglages.voile || {}) } };
    const N = this.N;
    this.corps = new Uint8Array(N * 4); this.aretes = new Float32Array(N * 4); this.flux = new Uint8Array(N * 4); this.forme = new Uint8Array(N * 4);
    this.version = 0;                         // augmente à chaque tic : SimPeau sait qu'il faut téléverser
    this.mAff = new Float32Array(N);          // biomasse affichée (lissée)
    this.vivant = new Uint8Array(N);          // état au tic précédent, pour dater les naissances
    this.ne = new Int32Array(N).fill(-100000);
    this.sommet = new Uint8Array(N); this.fx = new Float32Array(N); this.fy = new Float32Array(N);
    this.qNet = new Float32Array(N * 4);      // débit signé moyen de chaque arête (le sens net)
    this.dmax = new Float32Array(N); this.fort = new Float32Array(N);   // conductance de la plus forte veine d'un sommet, et de son voisinage
    // la forme : deux plus fortes veines de chaque sommet (pour les chaînes), déplacements
    this.v1 = new Int32Array(N); this.v2 = new Int32Array(N); this.w1 = new Float32Array(N); this.w2 = new Float32Array(N); this.w3 = new Float32Array(N);
    this.chaine = new Int32Array(N); this.estChaine = new Uint8Array(N);
    this.formeBase = new Float32Array(2 * N); this.lisse = new Float32Array(2 * N); this.lisseT = new Float32Array(2 * N);
    this.gaine = new Float32Array(3 * N); this.formeAff = new Float32Array(2 * N); this.rail = new Float32Array(3 * N);
    this.tic0 = 0; this.sous = 0; this.phase = 0; this.tiret = 0;
    this.est = [0, 0];                        // agents que le pilote estime vivants, par classe (un modèle, pas une mesure)
    this.actifs = agents;                     // places actives (la fenêtre que SimPeau traite)
    this.mesures = { cellules: 0, veines: 0, chaines: 0, surfaceVeines: 0, surfaceTissu: 0, demande: [0, 0], echelle: [1, 1], k: [0, 0] };
    this.P = {
      dt: 1 / 60, classe: this.R.partTransport,
      boite: new Float32Array([0, 0, W * cell, H * cell]),
      naitre: new Float32Array(4),            // probabilité de naissance : transport, voile ; sursaut au front ; part des porteurs de grains
      veine: new Float32Array(4),             // tube : demi-largeur de base, pente (× force), densité relative de la veine la plus fine, portée d'accroche
      trait: new Float32Array(4),             // trait de secours : demi-largeur de base, pente (× force)
      pouls: new Float32Array(4),             // battement du gros de la matière, battement des grains, phase de la vague du trait, systole (0..1)
      traitA: new Float32Array(8), traitB: new Float32Array(8), traitC: new Float32Array(8),
      cours: new Float32Array(4), mort: new Float32Array(4), hors: 0.8,
      actifs: agents,                         // places actives : SimPeau ne traite que les premières lignes qui les contiennent
      front: 0, bord: 0,                      // voile : attrait des cellules jeunes, aversion pour le bord du tissu
      remplir: new Float32Array(4),           // aux carrefours : piste voulue sur l'axe d'un tronc franc, poids du remplissage, du hasard
      secours: 0.4,                           // éclat conseillé du trait de secours : d'autant plus fort que les agents sont rares
      dep: new Float32Array(4), decay: new Float32Array(4), diff: this.R.diff,
      fxDecay: new Float32Array(4), fxDiff: this.R.fxDiff, fxK: 1,
      grain: new Float32Array(4),             // part des porteurs, taille du point (texels), éclat, -
    };
    this._formeBase();
    this.regler();
  }

  // (re)calcule ce qui ne dépend que des réglages ; à rappeler après avoir changé this.R
  regler(reglages) {
    if (reglages) { for (const k of Object.keys(reglages)) { if (k === 'transport' || k === 'voile') Object.assign(this.R[k], reglages[k]); else this.R[k] = reglages[k]; } }
    const R = this.R, P = this.P, c = this.cell;
    if (reglages && ('ondule' in reglages || 'onduleL' in reglages || 'tremble' in reglages)) this._formeBase();
    this.rVis = Math.sqrt(Math.sqrt(R.Dvis)); this.rFort = Math.sqrt(Math.sqrt(R.Dfort));
    // demi-largeur du trait (unités de monde) : traitK × cell × D^(1/4), D^(1/4) = rVis + force × (rFort − rVis)
    P.trait[0] = R.traitK * c * this.rVis; P.trait[1] = R.traitK * c * (this.rFort - this.rVis);
    P.veine[0] = R.tubeK * P.trait[0] + R.tubeM; P.veine[1] = R.tubeK * P.trait[1]; P.veine[2] = R.rhoFine; P.veine[3] = R.portee;
    P.classe = R.partTransport;
    const cl = [R.transport, R.voile], vie = [R.vieTransport, R.vieVoile];
    for (let s = 0; s < 2; s++) {
      const t = cl[s], b = s * 4;
      P.traitA[b] = t.vitesse; P.traitA[b + 1] = t.capteur; P.traitA[b + 2] = t.angle; P.traitA[b + 3] = t.virage;
      P.traitB[b] = t.faim; P.traitB[b + 1] = t.regen; P.traitB[b + 2] = vie[s]; P.traitB[b + 3] = t.repulsion;
      P.traitC[b] = t.agitation; P.traitC[b + 1] = t.saturation; P.traitC[b + 2] = s === 0 ? R.accroche : 0; P.traitC[b + 3] = t.attrait;
    }
    P.cours[0] = R.lent; P.cours[1] = R.cours; P.cours[2] = R.coursGrain; P.cours[3] = R.virageVeine;
    P.remplir[0] = 1.1 * R.rhoVeine; P.remplir[1] = R.remplirPoids; P.remplir[2] = R.remplirHasard;
    // le trait de secours : 0,62 avec 131 072 agents (téléphone, cran bas), 0,26 avec 2 097 152 (ordinateur)
    { const k = 0.62 - 0.09 * Math.log2(Math.max(1, this.agents) / 131072); P.secours = k > 0.62 ? 0.62 : k < 0.22 ? 0.22 : k; }
    P.front = R.attraitFront; P.bord = R.bordVoile * Math.min(1, Math.max(0, Math.log2(Math.max(1, this.agents) / 262144) / 3));
    P.mort[0] = R.mortDehors; P.mort[1] = R.mortEgare; P.mort[2] = R.seuilCorps; P.mort[3] = R.balance; P.hors = R.hors;
    P.decay[0] = R.decay[0]; P.decay[1] = R.decay[1]; P.decay[2] = 0.9; P.decay[3] = 0.9; P.diff = R.diff;
    P.fxDecay.set(R.fxDecay); P.fxDiff = R.fxDiff;
    this.capacite = R.capacite * Math.pow(Math.max(1, this.agents) / 2097152, R.capaciteExposant);
    this.agentsParMatiere = this.agents / this.capacite;
    this._naissances();
  }

  // force d'une arête de conductance D : 0 si ce n'est pas une veine, sinon 1 à 255 selon D^(1/4)
  force(D) {
    if (!(D >= this.R.Dvis)) return 0;
    const a = (Math.sqrt(Math.sqrt(D)) - this.rVis) / (this.rFort - this.rVis);
    return 1 + Math.round(254 * (a > 1 ? 1 : a));
  }

  // la part de la forme qui ne dépend que de la graine : une ondulation lente (bruit de valeur lissé) et un tremblé par cellule
  _formeBase() {
    const { W, H, R } = this, L = Math.max(1, R.onduleL), s = this.graine, f = this.formeBase;
    const lisse = t => t * t * (3 - 2 * t);
    const val = (gx, gy, k) => 2 * hache(gx, gy, s * 31 + k) - 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, u = x / L, v = y / L, ix = Math.floor(u), iy = Math.floor(v), fx = lisse(u - ix), fy = lisse(v - iy);
      for (let k = 0; k < 2; k++) {
        const a = val(ix, iy, k), b = val(ix + 1, iy, k), c = val(ix, iy + 1, k), d = val(ix + 1, iy + 1, k);
        const n = a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
        f[2 * i + k] = 1.4 * R.ondule * n + R.tremble * (2 * hache(x, y, s * 131 + 7 + k) - 1);
      }
    }
  }

  // retient les deux plus fortes veines de chaque sommet, et la force de la troisième
  _voisin(i, j, w) {
    if (w > this.w1[i]) { this.w3[i] = this.w2[i]; this.w2[i] = this.w1[i]; this.v2[i] = this.v1[i]; this.w1[i] = w; this.v1[i] = j; }
    else if (w > this.w2[i]) { this.w3[i] = this.w2[i]; this.w2[i] = w; this.v2[i] = j; }
    else if (w > this.w3[i]) this.w3[i] = w;
  }

  // Un tic logique vient de passer : relit le corps et refait les quatre textures.
  // net : sans lissage (départ, saut dans le temps) ; la matière se remet alors en place d'un coup.
  tic(corps, net = false) {
    const { W, H, N, R } = this, c = this.cell;
    const alive = corps.alive, m = corps.m, D = corps.D, Q = corps.Q, phi = corps.phi, sat = corps.sat, food = corps.food;
    const tick = corps.tick | 0;
    const tc = this.corps, ta = this.aretes, tf = this.flux, mAff = this.mAff, sommet = this.sommet, fx = this.fx, fy = this.fy, qNet = this.qNet;
    sommet.fill(0); fx.fill(0); fy.fill(0); this.w1.fill(0); this.w2.fill(0); this.w3.fill(0);
    const P = this.P, w0 = P.veine[0], w1 = P.veine[1], aF = net ? 1 : Math.min(1, 0.1 / Math.max(0.1, R.tauFlux));
    let veines = 0, surfV = 0, cellules = 0;
    // 0. la plus forte veine de chaque sommet, puis de son voisinage (3 × 3) : pour reconnaître la gaine des troncs
    const dmax = this.dmax, fort = this.fort, Dv = R.Dvis, kB = R.barreau;
    dmax.fill(0);
    for (let i = 0; i < N; i++) {
      if (!alive[i]) continue;
      for (let k = 0; k < 4; k++) { const d = D[4 * i + k]; if (!(d >= Dv)) continue; const j = i + DX[k] + W * DY[k]; if (d > dmax[i]) dmax[i] = d; if (d > dmax[j]) dmax[j] = d; }
    }
    if (kB > 0) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; let f = 0;
      for (let dy = -W; dy <= W; dy += W) { const a = dmax[i + dy - 1], b = dmax[i + dy], c = dmax[i + dy + 1]; if (a > f) f = a; if (b > f) f = b; if (c > f) f = c; }
      fort[i] = f;
    }
    // 1. les arêtes : force, débit net signé ; ce qu'elles donnent aux sommets, au flux des cellules et aux chaînes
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
        ta[e + k] = A + 0.5 + 0.49 * (qs < 0 ? -qn : qn);
        if (A > sommet[i]) sommet[i] = A;
        if (A > sommet[j]) sommet[j] = A;
        const a = (A - 1) / 254;
        this._voisin(i, j, a + 0.02); this._voisin(j, i, a + 0.02);
        veines++; surfV += LEN[k] * c * 2 * (w0 + w1 * a) * (R.rhoFine + (1 - R.rhoFine) * a);
      }
    }
    // 2. les cellules : biomasse affichée, sommet, satisfaction, grain ; flux net, jeunesse ; boîte englobante
    let x0 = W, y0 = H, x1 = -1, y1 = -1, surfT = 0;
    for (let i = 0; i < N; i++) {
      const b = 4 * i, v = alive[i] ? 1 : 0;
      if (v && !this.vivant[i]) this.ne[i] = net ? -100000 : tick;
      this.vivant[i] = v;
      let a = mAff[i];
      if (v) { const cible = m[i] > 1 ? 1 : m[i]; a = net ? cible : a + (cible - a) * R.monte; }
      else a = net ? 0 : a * R.tombe;
      if (a < 0.004) a = 0;
      mAff[i] = a;
      tc[b] = Math.round(255 * a);
      tc[b + 1] = sommet[i];
      tc[b + 2] = v && sat ? Math.round(255 * (sat[i] > 1 ? 1 : sat[i] < 0 ? 0 : sat[i])) : 255;   // hors du corps : neutre, pour ne pas ternir le bord
      tc[b + 3] = food ? Math.round(255 * Math.min(1, food[i] / R.grainMax)) : 0;
      const f = Math.sqrt(fx[i] * fx[i] + fy[i] * fy[i]) * 0.5;
      if (f > 1e-9) { let qn = Math.sqrt(f / R.Qref); if (qn > 1) qn = 1; const k = 63.5 / f; tf[b] = Math.round(128 + fx[i] * k); tf[b + 1] = Math.round(128 + fy[i] * k); tf[b + 2] = Math.round(255 * qn); }
      else { tf[b] = 128; tf[b + 1] = 128; tf[b + 2] = 0; }
      const age = tick - this.ne[i];
      tf[b + 3] = v && age < R.jeune ? Math.round(255 * (1 - age / R.jeune)) : 0;
      if (a > 0.02) { const x = i % W, y = (i - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; surfT += a * c * c; }
    }
    // 3. la forme
    this._forme(net);
    // la boîte englobante du corps, élargie d'une cellule (les naissances y sont tirées ; la forme déplace de moins d'une demi-cellule)
    if (x1 < 0) { P.boite[0] = 0; P.boite[1] = 0; P.boite[2] = c; P.boite[3] = c; }
    else { const bx0 = Math.max(0, x0 - 1), by0 = Math.max(0, y0 - 1), bx1 = Math.min(W, x1 + 2), by1 = Math.min(H, y1 + 2); P.boite[0] = bx0 * c; P.boite[1] = by0 * c; P.boite[2] = (bx1 - bx0) * c; P.boite[3] = (by1 - by0) * c; }
    const M = this.mesures; M.cellules = cellules; M.veines = veines; M.surfaceVeines = surfV; M.surfaceTissu = surfT;
    this.tic0 = tick; this.sous = 0;
    if (net) { this.est[0] = 0; this.est[1] = 0; }
    this._naissances(0.1);
    this.version++;
  }

  // La forme affichée : chaque centre de cellule est déplacé de l'ondulation et du tremblé tirés à la graine ; un sommet de chaîne
  // (ses deux plus fortes veines l'emportent) est en plus lissé vers le milieu de ses deux voisines de chaîne, quelques passes :
  // l'escalier des diagonales devient une droite de biais, un coin droit s'arrondit, et le tremblé des chaînes s'efface (il reste
  // dans les mailles et les deltas, dont il casse la régularité). Les cellules qui bordent une chaîne suivent son lissage.
  _forme(net) {
    const { W, N, R } = this, base = this.formeBase, s = this.lisse, t = this.lisseT, ch = this.chaine, est = this.estChaine;
    const v1 = this.v1, v2 = this.v2, w2 = this.w2, w3 = this.w3, g = this.gaine;
    let n = 0;
    est.fill(0);
    for (let i = 0; i < N; i++) if (w2[i] > 0 && w3[i] < R.chaineK * w2[i]) { ch[n++] = i; est[i] = 1; }
    this.mesures.chaines = n;
    s.fill(0);
    for (let it = 0; it < R.lisseIt; it++) {
      for (let a = 0; a < n; a++) {
        const i = ch[a], p = v1[i], q = v2[i], xi = i % W, yi = (i - xi) / W, xp = p % W, yp = (p - xp) / W, xq = q % W, yq = (q - xq) / W;
        const tx = 0.5 * ((xp - xi) + base[2 * p] + s[2 * p] + (xq - xi) + base[2 * q] + s[2 * q]) - base[2 * i];
        const ty = 0.5 * ((yp - yi) + base[2 * p + 1] + s[2 * p + 1] + (yq - yi) + base[2 * q + 1] + s[2 * q + 1]) - base[2 * i + 1];
        t[2 * i] = s[2 * i] + R.lisseK * (tx - s[2 * i]); t[2 * i + 1] = s[2 * i + 1] + R.lisseK * (ty - s[2 * i + 1]);
      }
      for (let a = 0; a < n; a++) { const i = ch[a]; s[2 * i] = t[2 * i]; s[2 * i + 1] = t[2 * i + 1]; }
    }
    // les rails : un sommet de chaîne qui a, côte à côte (à moins de 2,3 cellules en travers, d'une en long), un sommet non relié d'une
    // chaîne parallèle s'en rapproche, en travers
    if (R.rails > 0) {
      const r = this.rail; r.fill(0);
      const tan = i => { const p = v1[i], q = v2[i], tx = (q % W) - (p % W), ty = ((q - q % W) - (p - p % W)) / W, l = Math.sqrt(tx * tx + ty * ty) || 1; return [tx / l, ty / l]; };
      for (let a = 0; a < n; a++) {
        const i = ch[a], [tx, ty] = tan(i), xi = i % W;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
          if ((dx === 0 && dy === 0) || xi + dx < 0 || xi + dx >= W) continue;
          const j = i + dx + W * dy;
          if (j < 0 || j >= N || !est[j] || j === v1[i] || j === v2[i] || v1[j] === i || v2[j] === i) continue;
          const al = dx * tx + dy * ty, px = dx - al * tx, py = dy - al * ty, pl = Math.sqrt(px * px + py * py);
          if (pl < 0.5 || pl > 2.3 || Math.abs(al) > 1.01) continue;
          const [ux, uy] = tan(j); if (Math.abs(tx * ux + ty * uy) < 0.85) continue;
          r[3 * i] += px / pl; r[3 * i + 1] += py / pl; r[3 * i + 2]++;
        }
      }
      for (let a = 0; a < n; a++) { const i = ch[a]; if (r[3 * i + 2] > 0) { const k = R.rails / r[3 * i + 2]; s[2 * i] += k * r[3 * i]; s[2 * i + 1] += k * r[3 * i + 1]; } }
    }
    // la gaine suit : une cellule hors chaîne reçoit suitGaine × la moyenne du lissage des sommets de chaîne voisins
    g.fill(0);
    for (let a = 0; a < n; a++) {
      const i = ch[a], sx = s[2 * i], sy = s[2 * i + 1];
      for (let d = 0; d < 8; d++) { const j = i + VX[d] + W * VY[d]; if (j < 0 || j >= N || est[j]) continue; g[3 * j] += sx; g[3 * j + 1] += sy; g[3 * j + 2]++; }
    }
    const k = net ? 1 : R.courbeSuit, cmax = R.courbeMax, cb = R.courbe, aff = this.formeAff, fo = this.forme;
    for (let i = 0; i < N; i++) {
      let dx = base[2 * i] + s[2 * i], dy = base[2 * i + 1] + s[2 * i + 1];
      if (g[3 * i + 2] > 0) { dx += R.suitGaine * g[3 * i] / g[3 * i + 2]; dy += R.suitGaine * g[3 * i + 1] / g[3 * i + 2]; }
      dx *= cb; dy *= cb;
      const l = Math.sqrt(dx * dx + dy * dy); if (l > cmax) { dx *= cmax / l; dy *= cmax / l; }
      const ax = aff[2 * i] + (dx - aff[2 * i]) * k, ay = aff[2 * i + 1] + (dy - aff[2 * i + 1]) * k;
      aff[2 * i] = ax; aff[2 * i + 1] = ay;
      fo[4 * i] = Math.max(1, Math.min(255, Math.round(128 + 254 * ax)));
      fo[4 * i + 1] = Math.max(1, Math.min(255, Math.round(128 + 254 * ay)));
      fo[4 * i + 2] = est[i] ? 255 : 0; fo[4 * i + 3] = 0;
    }
  }

  // Modèle de population (aucune mesure : le pilote ne sait que ce que dit la logique).
  // Chaque place morte tire un point au hasard dans la boîte englobante et naît là avec une probabilité k × poids du lieu.
  // k est réglé pour que les naissances compensent les morts de vieillesse et comblent un manque en « remplir » secondes.
  _naissances(dt = 0) {
    const R = this.R, P = this.P, M = this.mesures, apm = this.agentsParMatiere;
    const surface = [M.surfaceVeines, M.surfaceTissu], rho = [R.rhoVeine, R.rhoVoile], vie = [R.vieTransport, R.vieVoile];
    const boite = P.boite[2] * P.boite[3], f2 = this.finesse * this.finesse;
    // la fenêtre de places actives (SimPeau ne traite que celles-là) : de quoi loger la population voulue de chaque classe, avec
    // une marge ; elle s'élargit aussitôt et ne rétrécit qu'au-delà de 15 %. Un petit corps coûte peu à la carte graphique.
    const brut = [rho[0] * surface[0] * apm, rho[1] * surface[1] * apm];
    const voulu = Math.min(this.agents, R.marge * Math.max(brut[0] / R.partTransport, brut[1] / (1 - R.partTransport)) + R.margeFixe * this.agents);
    if (voulu > this.actifs || voulu < 0.85 * this.actifs) this.actifs = voulu;
    P.actifs = this.actifs;
    const places = [this.actifs * R.partTransport, this.actifs * (1 - R.partTransport)];
    for (let s = 0; s < 2; s++) {
      let demande = brut[s], echelle = 1;
      // trop de matière pour les places : la densité baisse, chaque agent dépose davantage, l'éclat reste
      if (demande > R.plein * places[s]) { echelle = R.plein * places[s] / demande; demande = R.plein * places[s]; }
      let est = Math.min(this.est[s], demande * 1.1, places[s]);
      const mortes = Math.max(places[s] - est, 0.05 * places[s]);
      const naissances = demande / (vie[s] * 60) + Math.max(0, demande - est) / (R.remplir * 60);    // par pas
      // par pas, une place morte tombe sur un lieu de poids p avec la probabilité (surface pondérée / boîte)
      let k = surface[s] > 0 ? naissances * boite / (mortes * surface[s]) : 0;
      let fait = naissances; if (k > 1) { fait = naissances / k; k = 1; }
      if (dt > 0) est += fait * 60 * dt - est * dt / vie[s];
      this.est[s] = est < 0 ? 0 : est;
      M.demande[s] = demande; M.echelle[s] = echelle; M.k[s] = k;
      P.naitre[s] = k;
      // dépôt par agent : la piste d'une région à la densité voulue vaut 1,1 × la matière par unité de surface (comme en v1)
      P.dep[s] = 1.1 * (1 - R.decay[s]) * f2 / (apm * echelle);
    }
    P.naitre[2] = R.front;
    // grains de lumière : sur un tronc franc, un porteur tous les grainEcart
    const lin = R.rhoVeine * 2 * (P.veine[0] + P.veine[1]) * apm * M.echelle[0];    // agents par unité de longueur d'un tronc franc
    const part = lin > 0 ? 1 / (R.grainEcart * lin) : 0;
    P.naitre[3] = part > 0.5 ? 0.5 : part;
    P.grain[0] = P.naitre[3];
    const taille = Math.max(1, Math.min(6, Math.round(R.grainTaille * this.finesse)));
    P.grain[1] = taille; P.grain[2] = R.grainEclat; P.grain[3] = 0;
    P.fxK = f2 / (apm * M.echelle[1]);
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
    this.tiret += (0.5 + 0.5 * s) * R.tirets / 60; this.tiret -= Math.floor(this.tiret);
    P.pouls[2] = this.tiret;
    P.pouls[3] = 0.5 + 0.5 * s;
    return P;
  }
}
