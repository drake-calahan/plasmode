// Pilote de peau de la v2 : à chaque tic logique, il traduit le corps logique en petites textures à la résolution de la maille,
// et règle les agents de src/sim.js (SimPeau). La matière visible est la traînée d'agents Physarum libres, ceux de la v1 (trois
// capteurs, rotation vers la piste la plus forte, dépôt, diffusion, évaporation). Le corps logique ne sert qu'à trois choses :
//   le masque     aucun agent ni dépôt hors des cellules vivantes ; les agents renaissent dans le corps ;
//   l'attrait     un faible biais vers les veines, qui croît avec D : les troncs deviennent des faisceaux denses, les capillaires
//                 des réseaux fins ; le tissu garde une dentelle sans direction. L'attrait oriente les agents, il ne se voit pas ;
//   le flux       il module la vitesse et le dépôt des agents : ils vont plus vite vers l'aval, et le pouls (une onde qui part
//                 de l'amont à chaque battement) avive leur dépôt sur son passage.
// Rien n'est peint par-dessus : la composition (src/render.js) montre la piste telle quelle, avec la courbe de tons de la v1.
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
//   dentelle RGBA8   R présence (1 pour une cellule vivante, quelle que soit sa biomasse ; lissée dans le temps) · G amplitude de veine (la
//                    plus forte veine qui touche la cellule, selon D^(1/4) ; sert aux outils de banc) · B amplitude × niveau · A présence du tissu
//   onde     R32F    distance (unités de monde) parcourue par le flux net depuis l'amont : le pouls la descend
//   forme    RGBA8   R l'organisme de la cellule (1 à 4 ; étendu de deux cellules autour du corps), G sa souche (champ 23) ; B, A à 128
// plus quelques nombres par pas (this.P) : le masque, l'attrait, les naissances et les réglages des agents, la boîte englobante,
// le pouls et son onde, les ondes de l'affichage.
//
// Les ondes : la maille n'a que huit directions ; montrée telle quelle, elle donne l'allure d'un circuit imprimé. L'affichage la
// courbe par quatre ondes de cisaillement tirées à la graine (des vagues transverses, qui plient les droites sans les épaissir ni
// les amincir) : deux courtes dont le vecteur d'onde suit un axe de la maille (elles plient les courses le long des axes), deux longues
// qui suivent les diagonales (elles plient les courses diagonales, deux fois plus longues, sans gêner les premières). Un point affiché q
// montre le point logique versLogique(q) = q + ecart(q) ; versEcran en est l'inverse exact (Newton). La carte graphique fait le même
// calcul (ONDES_GLSL, src/sim.js) : l'interface (un clic, une cible, un grain) passe par ces deux fonctions pour pointer la bonne cellule.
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
// la B-spline cubique, en une dimension (les outils de banc lisent l'amplitude de veine avec elle)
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
  jeune: 40,          // tics pendant lesquels une cellule neuve est « jeune » (les agents y naissent plus volontiers : le front s'allume) ;
                      // 12 jusqu'au lot P du J2 : la pointe s'éteignait après 1 s (C7, J2-76 : 0,33 de sa lumière de 1 s à 3 s)
  barreau: 50,        // la gaine d'un tronc : une arête dont les deux bouts touchent (à une cellule près) une veine tant de fois plus forte
                      // qu'elle n'est pas montrée comme une veine (les capillaires qui doublent un tronc) ; leurs cellules restent du tissu
  creteMin: 0.3, creteMax: 1.45, creteExp: 1.1,   // amplitude de veine (dentelle.G, pour les outils de banc) : celle d'une veine dont la
                                                  // ligne de niveau B(creteMax) passerait à creteMin + (creteMax − creteMin) × a^creteExp
  // ---- les ondes : la maille courbée à l'affichage ----
  courbe: 1,          // 0 : la maille telle quelle ; 1 : courbée
  ondeAxe: [3.0, 3.9, 0.68],     // ondes d'axe : longueur d'onde (cellules) tirée dans [a, b], cisaillement (amplitude × nombre d'onde)
  ondeDiag: [8.5, 9.8, 0.44],    // ondes de diagonale : de même
  ondeBiais: 4,       // écart (degrés) tiré à la graine entre la direction d'une onde et son axe ou sa diagonale
  // ---- le pouls ----
  periode: 360,       // pas de peau par battement (6 s), quand le corps ne dit pas la période de ses organismes (champ 23)
  tonGenou: 0.55, tonPente: 0.25, tonVeine: [0.1, 0.25],
                      // J2-71 (lot P du J2) : au-dessus du genou (densité affichée d, 0 à 1), la lumière de la matière monte pente fois
                      // moins vite (genou 1 : la matière telle qu'elle était) ; tonVeine [de, à] : le genou ne vaut que sur les veines,
                      // en plein au-dessus de la force « à » (corps.G), pas du tout sous « de » ([0, 0] : partout). Essais du lot P
                      // (shots/p71-essai-*, téléphone, tirage 0) : sur toute la matière (0,7 ; 0,2) les très clairs du tronc franc
                      // tombent à 0,27 mais le tissu à 0,04 ; sur les veines seules (0,55 ; 0,25 ; [0,1 ; 0,25]) le tronc franc passe
                      // de 0,37 à 0,68 à 0,15 à 0,36 (J2-71 : 0,429 au plus) et le tissu reste à 0,19 à 0,29
  stries: { azur: 1, pas: 0.6, angle: 22.5, force: 0.35 },
                      // peau par souche (cahier du J2, § 7.8) : les stries fines d'Azur (souche 2), de pas cellules, à angle degrés de
                      // l'axe x (loin des axes et des diagonales de la maille, que C1 juge), qui ôtent jusqu'à force de la densité
  biaisFlux: 0.6,     // dissymétrie du battement du courant : il bat, faiblit au creux, mais pousse toujours vers l'aval
  onde: { longueur: 40, vitesse: 22, nettete: 6, depot: 0.4, eclat: 1.5 },
                      // l'onde du pouls, qui descend le flux net à chaque battement : longueur d'onde (unités de monde), vitesse (unités/s),
                      // netteté (exposant : des fronts brefs), surcroît de dépôt des agents sur son passage, éclat dans la composition
                      // (comme la v1 : 1,5 × pulsation × densité) ; elle s'éteint au creux du battement
  // ---- le masque : où la matière peut être ----
  masque: { cellule: 0.45, lien: 0.4, tronc: 1.6, seuils: [0.08, 0.6] },
                      // lot P du J2 : tronc 1,4 ôte le pixel sur 10 000 de matière au-delà de 1,5 cellule (C4, J2-73), mais C5 tombe
                      // à 577 s de 1,91 à 2,24 à 1,53 à 1,69 (5 tirages, shots/pf-crit-tel-*) : 1,6 est gardé
                      // disque de rayon cellule (cellules) autour de chaque cellule vivante, bande de demi-largeur lien entre deux cellules
                      // vivantes voisines (diagonales comprises : les chaînes en escalier sont des cordons, pas des perles), élargie de
                      // tronc × niveau le long des veines ; le rayon est borné à 1,95 cellule (la passe champ) : un tronc franc fait
                      // presque 4 cellules de large et ne déborde jamais de plus de 1,45 cellule du carré de sa cellule (C4 : 1,5).
                      // seuils [a, b] : l'élargissement vaut 0 sous le niveau a et tout au-dessus de b (en douceur) ; [0, 0] : le niveau.
                      // [0,08 ; 0,6] (essais m) : les capillaires ne s'élargissent plus, les troncs de 300 s (niveau 0,4 à 0,6)
                      // presque tout de suite (C5 à 300 s)
  // ---- l'attrait des veines (invisible : il oriente les agents) ----
  attrait: { fine: 0, largeur: 0.55, poids: 0.6, plateau: 0.8 },
                      // hauteur sur l'axe de la veine la plus fine (1 pour un tronc franc), demi-largeur du profil (cellules, plus
                      // tronc × niveau), poids dans ce que flaire un agent (sa piste y vaut au plus log(1 + saturation) ≈ 0,83),
                      // plateau : part de la demi-largeur où le profil est plat (0 : une cloche (1 − u²)², qui rassemble les agents sur
                      // l'axe ; au-dessus, une bande à bords raides : les agents y restent sans converger, la dentelle s'y forme).
                      // Passe 5 (essais l) : une bande plus plate (0,8 au lieu de 0,6) étale les agents jusqu'au bord du masque ;
                      // les cellules au flanc des troncs portent alors de la matière (C3). Plus large (0,7), elle élargit aussi les
                      // capillaires et C5 tombe à 1,2 à 300 s
  // ---- les naissances : la densité d'agents voulue ----
  densite: 0.25,      // agents par texel de piste là où le poids de naissance vaut 1 (la piste a le texel de la v1 à l'écran)
  poids: { tissu: 2.2, fine: 1.5, tronc: 6 },
                      // poids de naissance : sur le tissu, sur l'axe de la veine la plus fine, d'un tronc franc (selon l'attrait). Des
                      // troncs moins peuplés (poids 3, essais h et i) gagnent des mailles sur un corps figé, mais en partie vivante ils
                      // s'amincissent à 300 s (C5 de 1,17 à 1,46) et le tissu perd de la matière (C3) : le poids 6 reste
  // ---- les agents : ceux de la v1 (src/game.js, baseTraits ; src/sim.js), mesurés à l'écran. Vitesse (unités par seconde) et
  // portée du capteur sont en unités de la v1 : le pilote les multiplie par ech (la longueur de la v2 qui fait à l'écran les pixels
  // d'une unité de la v1, voir src/v2/demo.js), et la piste de la v2 a le texel de la v1 à l'écran. Angle, virage, agitation,
  // saturation et évaporation sont ceux de la v1. La v1 telle quelle (vitesse 62, capteur 11, diffusion 0,42) remplit les veines
  // de la v2, qui n'ont que 1 à 4 cellules de large, d'un boudin plein (essais c et d, tools/banc/peau-essais.json : trous des troncs
  // 4,6 % de leur enveloppe contre 6,5 % ici, tissu à 0,54 de luminance contre 0,59) ; un capteur et une vitesse moitié moindres,
  // une diffusion de 0,1, gardent des mailles dans ces veines étroites, avec les murs et la lumière de la v1. mur : ce que lit un
  // capteur hors du masque ; à −60 (un mur qu'on fuit de loin) les agents désertent la demi-cellule du bord du masque et les cellules
  // de tissu au bord du corps restent vides (C3) ; à −0,3 ils longent le bord comme un vide et l'y tapissent (essais j et k :
  // tissu porté de 0,973 à 0,991 au pire de trois essais, C5 inchangé) ----
  agent: { vitesse: 29, capteur: 5, angle: 0.55, virage: 0.42, agitation: 0.12, saturation: 1.3, vie: 6, mur: -0.3 },
  decay: 0.90, diff: 0.1,    // évaporation (celle de la v1) et diffusion de la piste, par pas
  hors: 0,            // hors du masque, la piste garde cette part par pas (0 : rien ne reste hors du corps)
  halo: 0.8,          // portée du halo hors du masque (cellules) : il s'y éteint peu à peu, et rien au-delà (C4 : 1,5 cellule au plus) ;
                      // 1 jusqu'au lot P du J2 (halo jusqu'à 1,79 cellule à 577 s, shots/p0-halo-tel-*)
  depot: 0.15,        // dépôt d'un agent par pas, en part de la saturation
  depotFlux: 0,       // le flux module le dépôt : au plein débit net, un agent dépose (1 + depotFlux) fois plus (les troncs luisent)
  biaisCap: 0.2,      // le flux net tire le cap des agents vers l'aval (au plus fort du battement, en part du virage)
  elan: 0.45,         // un agent qui va vers l'aval va d'autant plus vite (au plein débit, au plus fort du battement), vers l'amont moins vite
  // ---- la population (aucune mesure : un modèle, voir _naissances) ----
  remplir: 0.6,       // temps (s) pour combler un manque
  plein: 0.9,         // au-delà de cette part des places, la demande est réduite (et le pilote le dit : mesures.echelle)
  marge: 1.25, margeFixe: 0.004,   // places actives : la population voulue × marge + une part fixe de toutes les places
  pleine: 0,                       // banc : 1 rend toutes les places actives (le pire cas du coût) ; les naissances suivent, la population reste la même
  sursautNaissance: 60,            // les naissances sont jusqu'à tant de fois plus probables sur une cellule jeune : une pointe neuve s'allume en 1 s
  eclatFront: 1.5, dureeFront: 6,  // un agent né sur une cellule jeune dépose (1 + eclatFront × (1 − âge / dureeFront)) fois plus : la pointe s'allume
                                   // (lot P du J2, essais shots/p7-essai-* : 3 et 1,2 s éteignaient la pointe après 1 s ; 1,5 et 6 s, avec
                                   // jeune 40, la gardent de 1,02 à 1,14 fois sa lumière de 1 s jusqu'à 3 s, allumée à 80 % en 0,75 s)
                                   // à 80 % du tissu mûr en 0,5 s (C7 ; à 0, 0,72 à 0,76 à 1 s : les agents de la passe 5 vont trois fois plus vite)
};

export class Peau {
  // maille : { W, H, cell } ; agents : nombre de places ; finesse : texels de piste par unité de monde ; graine : le hasard de la forme ;
  // ech : longueur (unités de la v2) qui fait à l'écran les pixels d'une unité de la v1 (vitesse et capteur des agents)
  constructor({ W, H, cell = 8, agents = 1048576, finesse = 1, graine = 1, ech = 1 }, reglages = {}) {
    this.W = W; this.H = H; this.N = W * H; this.cell = cell;
    this.agents = agents; this.finesse = finesse; this.graine = graine | 0; this.ech = ech > 0 ? ech : 1;
    this.R = JSON.parse(JSON.stringify(REGLAGES_PEAU));
    this._fondre(reglages);
    const N = this.N;
    this.corps = new Uint8Array(N * 4); this.aretes = new Float32Array(N * 4); this.flux = new Uint8Array(N * 4);
    this.dentelle = new Uint8Array(N * 4);
    this.onde = new Float32Array(N);         // distance parcourue par le flux net depuis l'amont (unités de monde), lissée dans le temps
    // forme : R l'organisme de la cellule (étendu de deux cellules autour du corps : la marge du masque), G sa souche ; B, A à 128
    this.forme = new Uint8Array(N * 4).fill(128);
    for (let i = 0; i < N; i++) { this.forme[4 * i] = 0; this.forme[4 * i + 1] = 0; }
    // par organisme (1 à 4) : souche, période (tics) et phase (tic du début du dernier battement), lus du corps (champ 23)
    this.soucheOrg = new Uint8Array(5); this.periodeOrg = new Int32Array(5); this.phaseOrg = new Int32Array(5);
    this.version = 0;                         // augmente à chaque tic : SimPeau sait qu'il faut téléverser
    this.mAff = new Float32Array(N);          // biomasse affichée (lissée)
    this.pres = new Float32Array(N);          // présence affichée (lissée)
    this.vivant = new Uint8Array(N);          // état au tic précédent, pour dater les naissances
    this.ne = new Int32Array(N).fill(-100000);
    this.sommet = new Uint8Array(N); this.fx = new Float32Array(N); this.fy = new Float32Array(N);
    this.qNet = new Float32Array(N * 4);      // débit signé moyen de chaque arête (le sens net)
    this.dmax = new Float32Array(N); this.fort = new Float32Array(N);   // conductance de la plus forte veine d'un sommet, et de son voisinage
    this.amp = new Float32Array(N);           // amplitude de veine de chaque cellule (la plus forte veine qui la touche)
    this.niv = new Float32Array(N);           // niveau (force 0..1) de cette veine
    this.ampAff = new Float32Array(N);        // amplitude affichée (lissée dans le temps)
    // l'onde du pouls : les cellules vivantes, leurs voisines en amont (au plus 8), la distance brute de ce tic
    this.liste = new Int32Array(N); this.amont = new Int32Array(N * 8); this.nAmont = new Uint8Array(N); this.dist = new Float32Array(N);
    this.tic0 = 0; this.sous = 0; this.phase = 0; this.flot = 0;
    this._bx0 = 0; this._by0 = 0; this._bx1 = -1; this._by1 = -1;   // boîte où forme a été écrite au tic précédent   // flot : temps d'écoulement (s), voir pas()
    this.est = 0;                             // agents que le pilote estime vivants (un modèle, pas une mesure)
    this.actifs = agents;                     // places actives (la fenêtre que SimPeau traite)
    this.mesures = { cellules: 0, veines: 0, surface: 0, poids: 0, demande: 0, echelle: 1, k: 0, onde: 0 };
    this.P = {
      dt: 1 / 60,
      boite: new Float32Array([0, 0, W * cell, H * cell]),
      naitre: new Float32Array(4),            // probabilité de naissance par place libre et par pas ; -, sursaut au front, -
      pouls: new Float32Array(4),             // battement du courant (−1..1, vers l'aval au-dessus de 0), -, -, systole (0..1)
      ondes: new Float32Array(16),            // quatre ondes : nombre d'onde (kx, ky, par unité de monde), phase, amplitude (unités de monde)
      masque: new Float32Array(4),            // rayon d'une cellule, demi-largeur d'un lien, élargissement d'un tronc franc (cellules), -
      attrait: new Float32Array(4),           // hauteur de la veine la plus fine, demi-largeur du profil (cellules), poids, -
      poids: new Float32Array(4),             // poids de naissance : tissu, veine la plus fine, tronc franc, -
      elargi: new Float32Array(2),            // l'élargissement selon le niveau : nul sous [0], plein au-dessus de [1] (masque.seuils)
      agent: new Float32Array(4),             // vitesse, distance du capteur, angle du capteur, virage
      agent2: new Float32Array(4),            // agitation, saturation, durée de vie, ce que lit un capteur hors du masque
      courant: new Float32Array(4),           // biais de cap vers l'aval, élan vers l'aval, -, -
      pulsation: new Float32Array(4),         // l'onde du pouls : nombre d'onde (par unité), phase (ω t), netteté, amplitude (0 au creux)
      pulsK: new Float32Array(4),             // surcroît de dépôt sur l'onde, éclat dans la composition, -, -
      dep: new Float32Array(4), decay: new Float32Array(4), diff: this.R.diff, hors: this.R.hors, halo: this.R.halo,
      actifs: agents,
      trait: new Float32Array(4),             // trait de secours (débogage) : demi-largeur de base, pente (× force)
      secours: 0,
      matiere: new Float32Array(4),           // composition : échelle de la v1 (ech, les ombres), -, -, mode (1 : matière seule, outil de banc)
      // peau par souche, par organisme o (rang o − 1) : battement (−1..1, la période et la phase de o, champ 23), systole² (l'amplitude
      // de l'onde du pouls de o), souche (1 joueur, 2 Azur ; la palette), force des stries ; et le pas et l'angle des stries
      battements: new Float32Array(4), systoles: new Float32Array(4), souches: new Float32Array(4), stries: new Float32Array(4),
      strie: new Float32Array(4),
      tons: new Float32Array(4),              // genou et pente des tons de la matière (J2-71), veines visées (de, à)
    };
    this._ondes();
    this.regler();
  }

  _fondre(reglages) {
    for (const k of Object.keys(reglages || {})) {
      const v = reglages[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && this.R[k] && typeof this.R[k] === 'object' && !Array.isArray(this.R[k])) Object.assign(this.R[k], v);
      else this.R[k] = Array.isArray(v) ? v.slice() : v;
    }
  }

  // (re)calcule ce qui ne dépend que des réglages ; à rappeler après avoir changé this.R
  regler(reglages) {
    if (reglages) this._fondre(reglages);
    const R = this.R, P = this.P, c = this.cell, a = R.agent;
    if (reglages && ('courbe' in reglages || 'ondeAxe' in reglages || 'ondeDiag' in reglages || 'ondeBiais' in reglages)) this._ondes();
    this.rVis = Math.sqrt(Math.sqrt(R.Dvis)); this.rFort = Math.sqrt(Math.sqrt(R.Dfort));
    P.trait[0] = R.traitK * c * this.rVis; P.trait[1] = R.traitK * c * (this.rFort - this.rVis);
    this.seuilCrete = bspline(R.creteMax);
    P.masque[0] = R.masque.cellule; P.masque[1] = R.masque.lien; P.masque[2] = R.masque.tronc; P.masque[3] = 0;
    const sl = R.masque.seuils || [0, 0]; P.elargi[0] = sl[0]; P.elargi[1] = sl[1];
    P.attrait[0] = R.attrait.fine; P.attrait[1] = R.attrait.largeur; P.attrait[2] = R.attrait.poids; P.attrait[3] = R.attrait.plateau;
    P.poids[0] = R.poids.tissu; P.poids[1] = R.poids.fine; P.poids[2] = R.poids.tronc; P.poids[3] = 0;
    P.agent[0] = a.vitesse * this.ech; P.agent[1] = a.capteur * this.ech; P.agent[2] = a.angle; P.agent[3] = a.virage;
    P.tons[0] = R.tonGenou; P.tons[1] = R.tonPente; P.tons[2] = R.tonVeine[0]; P.tons[3] = R.tonVeine[1];
    P.agent2[0] = a.agitation; P.agent2[1] = a.saturation; P.agent2[2] = a.vie; P.agent2[3] = a.mur ?? -60;
    P.courant[0] = R.biaisCap; P.courant[1] = R.elan; P.courant[2] = 0; P.courant[3] = 0;
    P.pulsation[0] = 2 * Math.PI / R.onde.longueur; P.pulsation[2] = R.onde.nettete;
    P.pulsK[0] = R.onde.depot; P.pulsK[1] = R.onde.eclat;
    // dépôt d'un agent par pas : à la densité voulue (densite agents par texel, poids 1) et sans diffusion, la piste vaudrait
    // depot × saturation × densite / (1 − decay)
    P.dep[0] = R.depot * a.saturation; P.dep[1] = R.depotFlux; P.dep[2] = R.eclatFront || 0; P.dep[3] = R.dureeFront || 1;
    P.decay[0] = R.decay; P.decay[1] = 0; P.decay[2] = 0; P.decay[3] = 0; P.diff = R.diff; P.hors = R.hors; P.halo = R.halo ?? 1;
    P.matiere[0] = this.ech;
    this._naissances();
  }

  // force d'une arête de conductance D : 0 si ce n'est pas une veine, sinon 1 à 255 selon D^(1/4)
  // la part de l'élargissement d'un tronc franc que reçoit une veine de niveau a (0..1) : celle du champ (src/sim.js, elargi)
  elargi(a) {
    const s = this.R.masque.seuils || [0, 0];
    if (!(a > 0)) return 0;
    if (!(s[1] > s[0])) return a;
    const t = Math.min(1, Math.max(0, (a - s[0]) / (s[1] - s[0])));
    return t * t * (3 - 2 * t);
  }
  force(D) {
    if (!(D >= this.R.Dvis)) return 0;
    const a = (Math.sqrt(Math.sqrt(D)) - this.rVis) / (this.rFort - this.rVis);
    return 1 + Math.round(254 * (a > 1 ? 1 : a));
  }
  // amplitude de veine d'un niveau a (0..1) (outils de banc)
  amplitude(a) {
    return Math.min(1, this.seuilCrete / bspline(this.demiLargeur(a)));
  }
  // demi-largeur (cellules) associée à un niveau a (outils de banc)
  demiLargeur(a) {
    const R = this.R;
    return R.creteMin + (R.creteMax - R.creteMin) * Math.pow(a > 1 ? 1 : a < 0 ? 0 : a, R.creteExp);
  }

  // ---- les ondes : quatre vagues transverses tirées à la graine (deux d'axe, courtes ; deux de diagonale, longues) ----
  _ondes() {
    const R = this.R, O = this.P.ondes, g = this.graine * 977 + 5, c = this.cell;
    for (let j = 0; j < 4; j++) {
      const axe = j % 2 === 0, [l0, l1, s] = axe ? R.ondeAxe : R.ondeDiag;
      const th = (j * 45 + (hache(j, 1, g) - 0.5) * 2 * R.ondeBiais) * Math.PI / 180;     // 0°, 45°, 90°, 135°, à ondeBiais près
      const L = (l0 + (l1 - l0) * hache(j, 2, g)) * c;                                   // longueur d'onde, unités de monde
      const k = 2 * Math.PI / L;
      O[4 * j] = k * Math.cos(th); O[4 * j + 1] = k * Math.sin(th);
      O[4 * j + 2] = 2 * Math.PI * hache(j, 3, g);
      O[4 * j + 3] = R.courbe * s / k;                                                   // amplitude : cisaillement s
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
  // l'inverse : où s'affiche le point logique (x, y) (Newton sur q + ecart(q) = p, parti de p − ecart(p) ; convergence quadratique)
  versEcran(x, y) {
    const e = new Float64Array(6);
    this.ecart(x, y, e);
    let qx = x - e[0], qy = y - e[1];
    for (let it = 0; it < 16; it++) {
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
    let veines = 0, cellules = 0, poidsVeines = 0;
    // 0. la plus forte veine de chaque sommet, puis de son voisinage (3 × 3) : pour reconnaître la gaine des troncs
    const dmax = this.dmax, fort = this.fort, Dv = R.Dvis, kB = R.barreau;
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
    // 1. les arêtes : force, débit net signé ; ce qu'elles donnent aux sommets, au flux des cellules et à l'amplitude de veine
    const att = R.attrait, ms = R.masque, pw = R.poids, intProfil = att.plateau > 0 ? 1 + Math.min(att.plateau, 1) : 16 / 15;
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
        if (Am > amp[i]) { amp[i] = Am; niv[i] = a; }
        if (Am > amp[j]) { amp[j] = Am; niv[j] = a; }
        veines++;
        // le poids de naissance que porte la veine au-dessus du tissu : son profil d'attrait sur sa longueur (∫ (1 − u²)² du = 16/15
        // × demi-largeur ; un plateau pl : (1 + pl) × demi-largeur)
        const hw = att.largeur + ms.tronc * this.elargi(a);
        poidsVeines += LEN[k] * c * c * intProfil * hw * Math.max(0, pw.fine + (pw.tronc - pw.fine) * a - pw.tissu);
      }
    }
    // 2. les cellules : biomasse et présence affichées, sommet, satisfaction, grain ; flux net, jeunesse ; amplitude ; boîte englobante
    let x0 = W, y0 = H, x1 = -1, y1 = -1, surface = 0, nl = 0;
    const liste = this.liste;
    for (let i = 0; i < N; i++) {
      const b = 4 * i, v = alive[i] ? 1 : 0;
      if (v && !this.vivant[i]) this.ne[i] = net ? -100000 : tick;
      this.vivant[i] = v;
      if (v) liste[nl++] = i;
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
      // l'amplitude de veine (outils de banc) : monte vite, s'éteint en 2 s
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
    // 3. l'onde du pouls : la distance que le flux net a parcourue depuis l'amont, de cellule en cellule, lissée dans le temps
    this._onde(nl, tick, net);
    // la boîte englobante du corps (maille logique), élargie de deux cellules : le masque et les ondes débordent d'autant
    if (x1 < 0) { P.boite[0] = 0; P.boite[1] = 0; P.boite[2] = c; P.boite[3] = c; }
    else { const bx0 = Math.max(0, x0 - 2), by0 = Math.max(0, y0 - 2), bx1 = Math.min(W, x1 + 3), by1 = Math.min(H, y1 + 3); P.boite[0] = bx0 * c; P.boite[1] = by0 * c; P.boite[2] = (bx1 - bx0) * c; P.boite[3] = (by1 - by0) * c; }
    const M = this.mesures; M.cellules = cellules; M.veines = veines;
    M.surface = surface;                                            // l'aire du corps (unités²)
    M.poids = surface * pw.tissu + poidsVeines;                     // ∫ du poids de naissance sur le corps (unités²), à peu près
    this._souches(corps, x0, y0, x1, y1);
    if (sat) this._eteindre(alive, sat, nl);
    this.tic0 = tick; this.sous = 0;
    if (net) this.est = 0;
    this._naissances(0.1);
    this.version++;
  }

  // Peau par souche : la souche, la période et la phase de chaque organisme (corps.souche, periode, phase : le champ 23) ; sans
  // elles (la page d'essai, le corps du J1), l'organisme o a la souche o et le battement d'avant (R.periode pas, calé sur le tic).
  // Puis la texture forme : R l'organisme de la cellule, ou pour une cellule morte celui de la première cellule vivante de ses
  // 8 voisines puis de l'anneau de 2 (ordre fixe), G sa souche. Seule la boîte du corps élargie de 2 cellules est parcourue.
  _souches(corps, x0, y0, x1, y1) {
    const { W, H, N } = this, alive = corps.alive, fo = this.forme, so = this.soucheOrg, pe = this.periodeOrg, ph = this.phaseOrg;
    const per0 = Math.max(1, Math.round(this.R.periode / 6));
    for (let o = 1; o <= 4; o++) {
      const s = corps.souche ? corps.souche[o] : 0, p = corps.periode ? corps.periode[o] : 0;
      so[o] = s > 0 ? s : o; pe[o] = p > 0 ? p : per0; ph[o] = s > 0 && corps.phase ? corps.phase[o] : 0;
    }
    if (this._bx1 >= 0) for (let y = this._by0; y <= this._by1; y++) for (let x = this._bx0; x <= this._bx1; x++) { const b = 4 * (y * W + x); fo[b] = 0; fo[b + 1] = 0; }
    if (x1 < 0) { this._bx1 = -1; return; }
    const bx0 = Math.max(0, x0 - 2), by0 = Math.max(0, y0 - 2), bx1 = Math.min(W - 1, x1 + 2), by1 = Math.min(H - 1, y1 + 2);
    this._bx0 = bx0; this._by0 = by0; this._bx1 = bx1; this._by1 = by1;
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const i = y * W + x;
      let o = alive[i];
      if (!o) for (let r = 1; r <= 2 && !o; r++) for (let dy = -r; dy <= r && !o; dy++) for (let dx = -r; dx <= r; dx++) {
        if (dx > -r && dx < r && dy > -r && dy < r) continue;
        const u = x + dx, v = y + dy;
        if (u < 0 || v < 0 || u >= W || v >= H) continue;
        const a = alive[v * W + u];
        if (a) { o = a; break; }
      }
      if (o > 4) o = 1;
      fo[4 * i] = o; fo[4 * i + 1] = o ? so[o] : 0;
    }
    void N;
  }

  // (décision 163 i du J3) Une cellule éteinte (satisfaction négative : le lambeau d'une rivale) éteint aussi le sol peint de sa souche, à
  // deux cellules ou moins : hors du corps la texture dit 255, et le rendu, qui la lit entre quatre cellules, laissait vifs le bord et les fils
  // minces. Le sol qui touche une cellule nourrie du même organisme reste neutre : c'est le bord d'un corps vivant. Après _souches (forme).
  _eteindre(alive, sat, nl) {
    const { W, H, liste } = this, tc = this.corps, fo = this.forme;
    for (let a = 0; a < nl; a++) {
      const i = liste[a], o = alive[i];
      if (!(sat[i] < 0)) continue;
      const x = i % W, y = (i - x) / W;
      for (let v = Math.max(0, y - 2); v <= Math.min(H - 1, y + 2); v++) for (let u = Math.max(0, x - 2); u <= Math.min(W - 1, x + 2); u++) {
        const j = v * W + u;
        if (alive[j] || fo[4 * j] !== o || tc[4 * j + 2] === 0) continue;
        let nourrie = false;
        for (let q = Math.max(0, v - 1); q <= Math.min(H - 1, v + 1) && !nourrie; q++) for (let p = Math.max(0, u - 1); p <= Math.min(W - 1, u + 1); p++) if (alive[q * W + p] === o && sat[q * W + p] >= 0) { nourrie = true; break; }
        if (!nourrie) tc[4 * j + 2] = 0;
      }
    }
  }

  // la distance de l'onde : le plus court chemin depuis l'amont le long des arêtes où le flux net coule (au-dessus de 2 % de Qref),
  // de la cellule d'où il vient vers celle où il va ; une cellule sans amont est une source (distance 0). Bellman-Ford sur les cellules
  // vivantes : au plus huit balayages alternés, arrêt dès que rien ne bouge ; puis un lissage dans le temps (un tronc qui change de
  // sens ne fait pas sauter l'onde)
  _onde(nl, tick, net) {
    const { W, N, cell: c } = this, liste = this.liste, amont = this.amont, nA = this.nAmont, dist = this.dist, onde = this.onde, qNet = this.qNet;
    const qmin = 0.02 * this.R.Qref, vivant = this.vivant;
    for (let a = 0; a < nl; a++) nA[liste[a]] = 0;
    for (let a = 0; a < nl; a++) {
      const i = liste[a];
      for (let k = 0; k < 4; k++) {
        const q = qNet[4 * i + k]; if (q > -qmin && q < qmin) continue;
        const j = i + DX[k] + W * DY[k]; if (j < 0 || j >= N || !vivant[j]) continue;
        // amont[8 × aval + n] = 8 × amont + k (k dit la longueur de l'arête)
        if (q > 0) { if (nA[j] < 8) amont[8 * j + nA[j]++] = 8 * i + k; }
        else if (nA[i] < 8) amont[8 * i + nA[i]++] = 8 * j + k;
      }
    }
    const INF = 1e9;
    for (let a = 0; a < nl; a++) { const i = liste[a]; dist[i] = nA[i] ? INF : 0; }
    for (let s = 0; s < 8; s++) {
      let change = false;
      for (let b = 0; b < nl; b++) {
        const i = liste[s & 1 ? nl - 1 - b : b], n = nA[i]; if (!n) continue;
        let best = dist[i];
        for (let r = 0; r < n; r++) { const v = amont[8 * i + r], d = dist[v >> 3] + LEN[v & 7] * c; if (d < best) best = d; }
        if (best < dist[i]) { dist[i] = best; change = true; }
      }
      if (!change) break;
    }
    let dm = 0;
    for (let a = 0; a < nl; a++) {
      const i = liste[a]; let d = dist[i]; if (d >= INF) d = 0;          // une boucle que rien n'alimente : pas d'onde
      onde[i] = net || this.ne[i] === tick || onde[i] === 0 ? d : onde[i] + (d - onde[i]) * 0.3;
      if (onde[i] > dm) dm = onde[i];
    }
    this.mesures.onde = dm;
  }

  // Modèle de population (aucune mesure : le pilote ne sait que ce que dit la logique). Chaque place libre tire un point au hasard
  // dans la boîte englobante et y naît avec une probabilité k × poids (le poids de naissance du point, nul hors du masque) ; k est
  // réglé pour que les naissances compensent les morts et comblent un manque en « remplir » secondes. La population voulue :
  // densite agents par texel de piste là où le poids vaut 1. Si les places manquent, la demande est réduite (echelle < 1).
  _naissances(dt = 0) {
    const R = this.R, P = this.P, M = this.mesures, f2 = this.finesse * this.finesse;
    const boite = P.boite[2] * P.boite[3];
    const demande0 = R.densite * f2 * M.poids;
    const voulu = R.pleine ? this.agents : Math.min(this.agents, R.marge * demande0 + R.margeFixe * this.agents);
    if (voulu > this.actifs || voulu < 0.85 * this.actifs) this.actifs = voulu;
    P.actifs = this.actifs;
    const places = this.actifs, vie = R.agent.vie;
    // k reste une probabilité (sous 1 même arrondi en flottant 32 bits) ; sur une cellule jeune, k × poids × (1 + sursaut) peut dépasser 1 :
    // elle naît alors à coup sûr (le sursaut ne compte que lorsque k est petit, c'est-à-dire hors des remplissages)
    const kmax = 0.999;
    let d = demande0, echelle = 1;
    if (d > R.plein * places) { echelle = R.plein * places / d; d = R.plein * places; }
    let est = Math.min(this.est, d * 1.1, places);
    const mortes = Math.max(places - est, 0.05 * places);
    const naissances = d / (vie * 60) + Math.max(0, d - est) / (R.remplir * 60);    // par pas
    let k = M.poids > 0 ? naissances * boite / (mortes * M.poids) : 0;
    let fait = naissances; if (k > kmax) { fait = naissances * kmax / k; k = kmax; }
    if (dt > 0) est += fait * 60 * dt - est * dt / vie;
    this.est = est < 0 ? 0 : est;
    M.demande = d; M.echelle = echelle; M.k = k;
    P.naitre[0] = k; P.naitre[1] = 0; P.naitre[2] = R.sursautNaissance; P.naitre[3] = 0;
  }

  // Un pas de peau (1/60 s) : le pouls avance. À appeler avant SimPeau.step(this.P).
  pas() {
    const R = this.R, P = this.P;
    // chaque organisme bat à sa période et à sa phase (champ 23) ; sans elles, le battement d'avant ; le courant des agents et la
    // phase que lisent les outils suivent l'organisme 1
    const so = this.soucheOrg, pe = this.periodeOrg, ph = this.phaseOrg;
    for (let o = 1; o <= 4; o++) {
      const L = 6 * (pe[o] || 60), k = (((this.tic0 - ph[o]) * 6 + this.sous) % L + L) % L, b = Math.sin(2 * Math.PI * k / L);
      P.battements[o - 1] = b;
      P.systoles[o - 1] = (0.5 + 0.5 * b) * (0.5 + 0.5 * b);
      P.souches[o - 1] = so[o] || o;
      P.stries[o - 1] = so[o] === 2 ? R.stries.azur * R.stries.force : 0;
    }
    P.strie[0] = R.stries.pas * this.cell; P.strie[1] = R.stries.angle * Math.PI / 180;
    const L1 = 6 * (pe[1] || 60), n = (((this.tic0 - ph[1]) * 6 + this.sous) % L1 + L1) % L1;
    this.sous++;
    this.phase = n / L1;
    const s = Math.sin(2 * Math.PI * this.phase);
    P.pouls[0] = (R.biaisFlux + s) / (1 + R.biaisFlux);
    P.pouls[1] = 0;
    P.pouls[2] = 0;
    P.pouls[3] = 0.5 + 0.5 * s;
    // l'onde du pouls : sin(k d − ω t), où t est le temps de jeu (le numéro du pas) ; elle bat avec la systole et s'éteint au creux
    const T = (this.tic0 * 6 + this.sous - 1) / 60, kO = 2 * Math.PI / R.onde.longueur, w = kO * R.onde.vitesse;
    P.pulsation[1] = (w * T) % (2 * Math.PI);
    P.pulsation[3] = P.pouls[3] * P.pouls[3];
    // temps d'écoulement : l'intégrale exacte de pouls[0] depuis le tic 0 (une fonction du seul numéro de pas), pour les outils
    const b = R.biaisFlux, per = R.periode / 60;
    this.flot = (b * T + per / (2 * Math.PI) * (1 - Math.cos(2 * Math.PI * T / per))) / (1 + b);
    return P;
  }
}
