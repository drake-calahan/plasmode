// Le joueur naïf de Premier contact à l'écran (lot V1 du sprint S1, décision 148 a du cahier du J3) : un joueur qui fait
// ce que l'écran lui dit, et rien de plus. La ligne de début du lieu (textes/acte1.js, contact.debut) dit « Azur, la
// rivale, vit derrière l'anneau. Elle peut te mordre et te délier. Mords-la jusqu'à son cœur : à ta merci, choisis
// Dévorer ou Épargner. » ; l'écran montre Azur par son anneau bleu et son étiquette, sur la cellule de son corps la plus
// proche de son centre (celluleAzur, U1-10), ou par un repère en pointillé sur son départ tant qu'elle n'est pas révélée
// (lentilles.js, U1e). (Lot S1-1b du sprint S1, décision 153 a : cette ligne dit depuis « Prive-la de flocons, 6 s de
// suite : à ta merci, choisis … ». Le naïf garde ses règles, écrites sur l'ancienne, pour que S1-11 et S1-16 se comparent
// aux relevés d'avant.) Le naïf ne lit que la vue observée (vue-observee.js, refaite de la sortie d'observer()) ; il ne
// coupe pas, ne pousse pas, ne règle rien.
// À chaque décision (tic 0, fins de pouls ; scripte.js) :
//   1. un cœur d'Azur à sa merci (champ 28, attaquant le joueur) : Traiter, avec l'acte de son option (une fois) ;
//   2. il se nourrit comme on pose « un objectif » : sans épingle d'Appel posée hors du repère, un jeton libre va au flocon
//      révélé le plus riche non tenu (Appel de gisement), sinon au centre de la tache la plus riche (Appel d'étendue) ;
//   3. Azur pas encore vue : un Appel sur son repère (son départ, l'option `repere`), une fois ;
//   4. Azur vue, par jeton libre : une Morsure (variante « etiquette ») sur la cellule que l'écran désigne (l'étiquette
//      d'Azur), sinon sur la cellule d'Azur la plus proche d'elle qu'il n'a pas encore mordue ; (variante « contact ») sur
//      la cellule d'Azur au contact de son corps la plus proche de l'étiquette, sinon comme « etiquette ».
// Avec l'option `tenir` (sprint S1, lot S1-1b, S1-16 b), un ordre de plus, entre 3 et 4 : Azur vue, aucune épingle Tenir
// posée et un jeton libre, Tenir sur le flocon révélé, non vide, où il a une cellule, le plus proche de l'étiquette d'Azur
// (celui qu'elle voudrait reprendre). Cette épingle ne compte pas pour se nourrir (2).
// Le Choix de la variante « contact » : un joueur qui mord là où ses deux corps se touchent, ce que fait un joueur qui
// voit qu'une Morsure loin de son corps ne mord rien.
import { VIDE, JOUEUR, ME_ORG, ME_ATTAQUANT, ME_LIGNES, MC_LARGEUR, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_LARGEUR, GI_LIGNES } from '../../src/interface/lecteur-trame.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { decide, jetonsLibres, gisementLePlusRiche, tacheLaPlusRiche, centreGisement, centreTache } from '../../src/interface/automates/scripte.js';
import { distancesCorps, tenirConvient } from '../../src/interface/vue-ecran.js';

/** La souche d'Azur (champ 23) ; le départ d'Azur (contact.json, rivales[0].depart), où l'écran pose son repère. */
export const SOUCHE_AZUR = 2, REPERE_AZUR = Object.freeze({ x: 92, y: 57 });

/**
 * Le naïf : `{ decider(o, sortie), memoire }`, à passer à creerAutomateEcran({ decider, parGestes: true }) ; `variante` :
 * 'etiquette' (défaut) ou 'contact' ; `acte` : 'epargner' (défaut) ou 'devorer' ; `tenir` : faux par défaut.
 */
export function creerNaifContact({ variante = 'etiquette', acte = 'epargner', repere = REPERE_AZUR, tenir = false } = {}) {
  if (variante !== 'etiquette' && variante !== 'contact') throw new RangeError(`naïf de Premier contact : variante « ${variante} »`);
  const vo = creerVueObservee();
  let distances = new Int32Array(0);
  const memoire = { variante, acte, appel: false, traite: false, mordues: new Set(), morsures: 0, tenues: 0 };
  function decider(o, sortie) {
    sortie.length = 0;
    if (!decide(o.tic)) return 0;
    const v = vo.lire(o), P = v.proprio, W = v.W, H = v.H;
    const riv = (o.rivales ?? []).find(r => r.souche === SOUCHE_AZUR), az = riv ? riv.org : 2;
    // 1. la merci
    if (!memoire.traite) {
      const M = v.mercisCicatrices;
      for (let r = 0; r < ME_LIGNES; r++) {
        const b = r * MC_LARGEUR;
        if (M[b + ME_ORG] !== VIDE && M[b + ME_ORG] === az && M[b + ME_ATTAQUANT] === JOUEUR) { memoire.traite = true; sortie.push({ type: 'traiter', cible: az, acte }); return sortie.length; }
      }
    }
    let libres = jetonsLibres(v);
    if (distances.length < v.N) distances = new Int32Array(v.N);
    distancesCorps(v, distances);
    // 2. se nourrir : une épingle d'Appel hors du repère, sinon un Appel au flocon le plus riche ou à la tache la plus riche
    let nourrie = false, tenue = false;
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR;
      if (v.epingles[b + EP_NUMERO] !== VIDE && v.epingles[b + EP_TYPE] === TYPES_EPINGLE.tenir) { tenue = true; continue; }
      if (v.epingles[b + EP_NUMERO] !== VIDE && !(v.epingles[b + EP_X] === repere.x && v.epingles[b + EP_Y] === repere.y)) nourrie = true;
    }
    if (!nourrie && libres > 0) {
      const g = gisementLePlusRiche(v, sortie);
      if (g >= 0) { const c = centreGisement(v, g); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--; }
      else {
        const t = tacheLaPlusRiche(v, distances, sortie);
        if (t >= 0) { const c = centreTache(v, t); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'etendue' }); libres--; }
      }
    }
    // les cellules d'Azur vues, et l'étiquette (la plus proche de leur centre ; celluleSouche de vue-ecran.js)
    let n = 0, sx = 0, sy = 0;
    for (let i = 0; i < v.N; i++) if (P[i] === az) { const x = i % W; n++; sx += x; sy += (i - x) / W; }
    // 3. Azur pas encore vue : l'Appel sur son repère
    if (n === 0) {
      if (!memoire.appel && libres > 0) { memoire.appel = true; sortie.push({ type: 'appeler', x: repere.x, y: repere.y, typeAppel: 'etendue' }); }
      return sortie.length;
    }
    const mx = sx / n, my = sy / n;
    let etiquette = -1, d2e = Infinity;
    for (let i = 0; i < v.N; i++) {
      if (P[i] !== az) continue;
      const x = i % W, dx = x - mx, dy = (i - x) / W - my, d = dx * dx + dy * dy;
      if (d < d2e) { d2e = d; etiquette = i; }
    }
    const ex = etiquette % W, ey = (etiquette - ex) / W;
    // 3 bis. (option `tenir`) le flocon tenu le plus proche de l'étiquette
    if (tenir && !tenue && libres > 0) {
      const G = v.gisements;
      let m = -1, dm = Infinity;
      for (let r = 0; r < GI_LIGNES; r++) {
        const b = r * GI_LARGEUR;
        if (G[b + GI_NUMERO] < 0 || !(G[b + GI_RESTE] > 0) || !tenirConvient(v, G[b + GI_X], G[b + GI_Y])) continue;
        const d = (G[b + GI_X] - ex) ** 2 + (G[b + GI_Y] - ey) ** 2;
        if (d < dm) { dm = d; m = b; }
      }
      if (m >= 0) { memoire.tenues++; sortie.push({ type: 'appeler', x: G[m + GI_X], y: G[m + GI_Y], typeAppel: 'gisement', ordre: 'tenir' }); libres--; }
    }
    const auContact = i => {
      const x = i % W, y = (i - x) / W;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const u = x + a, w = y + b;
        if ((a !== 0 || b !== 0) && u >= 0 && w >= 0 && u < W && w < H && P[w * W + u] === JOUEUR) return true;
      }
      return false;
    };
    // 4. les Morsures, une par jeton libre
    while (libres > 0) {
      let cible = -1, dc = Infinity;
      const chercher = contact => {
        for (let i = 0; i < v.N; i++) {
          if (P[i] !== az || memoire.mordues.has(i) || (contact && !auContact(i))) continue;
          const x = i % W, dx = x - ex, dy = (i - x) / W - ey, d = dx * dx + dy * dy;
          if (d < dc) { dc = d; cible = i; }
        }
      };
      if (variante === 'contact') chercher(true);
      if (cible < 0) chercher(false);
      if (cible < 0) break;
      memoire.mordues.add(cible); memoire.morsures++;
      sortie.push({ type: 'mordre', cible: az, x: cible % W, y: (cible - (cible % W)) / W });
      libres--;
    }
    return sortie.length;
  }
  return { decider, memoire };
}
