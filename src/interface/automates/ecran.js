// PLASMODE v2 — l'automate à l'écran (cahier du J1, § 2.2 ; J1-11, J1-14). Il suit la politique du scripté d'Éveil sur
// observer(vue, ecran) seulement (deciderEcran : les règles de politiqueEveil, lues sur ce que l'écran montre), et agit
// par gestes passés au contrôle, au palier × 1 : un glisser depuis la cellule du corps la plus proche de la cible, des
// touchers, et le remplacement par la question puis un toucher sur l'épingle. Chaque point de geste est bruité de ± 12 px
// par axe (x et y tirés chacun uniformément à graine dans [−12 ; +12] px, un carré : la lecture de « ± 12 px » arrêtée par
// le directeur le 06/12, forme 'carre' par défaut ; la lecture en disque reste disponible, forme 'disque'). Une commande mal
// produite est jouée telle quelle ; un état resté ouvert par un geste mal produit (feuille, question, loupe) est fermé par
// Échap avant le geste suivant.
//
// (J2, I7, décision 90 d) Dans les lieux du J2 (option `lieu`), la politique est celle du Scripté du lieu réécrite sur
// observer() (politiques-ecran.js), et chaque commande se joue par les gestes de l'écran au contrôle (jouerJ2) : l'Appel
// par un glisser depuis le corps, ou un toucher sur une cellule de son corps qui porte un gisement (décision 90 a), et tant
// que le ruban annonce Relier ou Tenir (décision 161 d) le doigt bouge encore avant de lâcher (reprises) ; le
// remplacement par le glisser puis l'épingle choisie dans la question ; Lever et Poussée ici par la feuille de l'épingle ;
// Rétracter par la feuille de la structure ; le cran par le bouton Pouls ; la coupe d'un pont par [Trancher] dans sa
// feuille, une autre coupe par la Lame armée et un glisser ; la Morsure par un glisser relâché sur une cellule d'Azur à 2
// cellules au moins de son bord (décision 90 c) ; Traiter par sa feuille ; la pioche par la carte puis [Prendre], ou
// [Passer] (lot I3b) ; vouer, fermer et ouvrir par la feuille du site ou de l'organe, le Soin par [Nourrir d'abord] (lot
// I3b, décision 106 h) ; (lot I4c, décision 141 d) Troc, Tribut, Pacte et Fusionner par la feuille de la rivale (le Troc
// confirmé à l'aperçu de son champ 45, ATTENTE_APERCU trames au plus), Accepter par l'épingle avec proposition à sa place
// dessinée (décision 141 c). Chaque
// acte à fantôme est confirmé par [Confirmer] quand le fantôme est celui voulu (sinon annulé, et le geste refait, 3 fois au
// plus) ; un toucher qui ouvre la loupe est suivi d'un toucher sur l'image de la cible dans la loupe ; une feuille ouverte
// sur une autre cible que la voulue passe par ses puces, puis est fermée et le toucher refait (3 fois au plus) ; un Appel
// manqué est refait (3 fois au plus). La géométrie des gestes se lit sur la carte d'observer(), jamais sur la trame.
import { observer } from '../observer.js';
import { versEcran } from '../camera.js';
import { LOIN, placeEpingleRivale } from '../vue-ecran.js';
import { JOUEUR, PROPRIO_LIBRE, VOCATIONS_SITE, GENRES_INTENTION, COMMANDES } from '../lecteur-trame.js';
import { decide } from './scripte.js';
import { creerPolitiqueEcran, LIEUX_ECRAN_J2 } from './politiques-ecran.js';
import { CRANS_RETENUE, MONTANTS_ECHANGE } from '../textes/acte2.js';

/**
 * (J2, I7) La notion de chaque commande (§ 3.4 ; les noms des notions du monde : 'rendre' pour Rétracter) : l'automate à
 * l'écran ne joue que les commandes des notions ouvertes du lieu.
 */
export const NOTIONS_COMMANDES = Object.freeze({
  appeler: 'appel', remplacer: 'appel', rappeler: 'appel', couper: 'coupe', regler: 'cran', rendre: 'rendre', pousser: 'poussee',
  mordre: 'morsure', traiter: 'traiter',
  // (J3, lot I2b, partie 5 § 5.3) l'acte II : les notions de la partie 4 (provisoires) ; deplacerCoeur est l'identifiant
  // du code (DA-9) ; ambition se lit « aide ambition » (DA-8). Les gestes de vouer, fermer et ouvrir sont venus au lot I3b
  // (jouerJ2 ; vouer porte la notion de sa carte, notionCommande) ; ceux d'accepter, ambition et exprimer viennent avec
  // leurs écrans (lot I4).
  retenue: 'retenue', vouer: 'citerne', fermer: 'sphincter', ouvrir: 'sphincter', deplacerCoeur: 'deplacerCoeur',
  accepter: 'troc', ambition: 'ambition', exprimer: 'exprimer',
  // (sprint S1, docs/v2/s1/SPEC.md § 2.2) l'épingle « d'abord »
  prioriser: 'priorite',
  // (sprint S1, lot S1-1b, § 2.6) appeler et remplacer portent la notion tenir avec l'ordre « tenir » (notionDeCommandeEcran)
});
/** La notion d'une commande (son type) ; null pour une commande sans notion. */
export const notionDe = type => NOTIONS_COMMANDES[type] ?? null;
// la notion d'un réglage : le cran, la Curiosité ou la Garde, selon ce qu'il règle
// (lot I3b, décision 90 e, comme NOTION_DE_COMMANDE de tools/arene-acte2.mjs) vouer porte la notion de sa carte (une
// vocation : citerne, bouche, sphincter…) ; l'Appel de soin, la notion soin
// (lot I4c, décision 141 d, comme notionDeCommande de tools/arene-acte2.mjs, lots R6 à R8) l'acte troc de traiter porte la
// notion troc, les actes tribut, pacte et fusionner la leur ; forme d'avant : traiter portait la notion traiter, tout acte
const ACTES_DE_NOTION = Object.freeze(['troc', 'tribut', 'pacte', 'fusionner']);
/** La notion d'une commande `c` à l'écran, son ordre, son acte et son réglage compris. */
export const notionDeCommandeEcran = c => notionCommande(c);
// (tâche S1-2a1, § 2.8) appeler avec l'ordre « route » porte la notion route ; (158 d) avec « relier », la notion relier
const notionCommande = c => ((c.type === 'appeler' || c.type === 'remplacer') && c.ordre === 'tenir' ? 'tenir' : c.type === 'appeler' && (c.ordre === 'route' || c.ordre === 'relier') ? c.ordre : c.type === 'traiter' && ACTES_DE_NOTION.includes(c.acte) ? c.acte
  : c.type === 'regler' && (c.curiosite !== undefined || c.reglage === 'curiosite') ? 'curiosite'
  : c.type === 'regler' && (c.garde !== undefined || c.reglage === 'garde') ? 'garde'
    : c.type === 'vouer' && typeof c.carte === 'string' ? c.carte
      : c.type === 'appeler' && c.typeAppel === 'soin' ? 'soin' : notionDe(c.type));
// (lot I3b) le nom de la carte de code `code` (champ 41 : le code de la vocation, VOCATIONS_SITE)
const NOMS_CARTES = Object.freeze(Object.fromEntries(Object.entries(VOCATIONS_SITE).map(([n, c]) => [c, n])));

/** Au plus 2 Appels à la fois ; le meilleur candidat remplace l'épingle la plus faible s'il la dépasse d'au moins 50 %. */
export const APPELS_MAX = 2, MARGE_REMPLACEMENT = 1.5;
/** Le bruit des points de geste, en px (rayon du disque). */
export const BRUIT_GESTES = 12;
/**
 * (Lot I4c) Le Troc lancé (T4) attend l'aperçu de son champ 45 pour [Confirmer] (le y envoyé est celui de l'aperçu) : au
 * plus ATTENTE_APERCU trames après celle de la décision ; un refus prévu, ou l'attente passée, annule le fantôme.
 */
export const ATTENTE_APERCU = 10;
const POULS = 60, FIN_DE_POULS = 59;

const dansDisque = (x, y, cx, cy, r) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r;

/**
 * Les décisions du scripté d'Éveil sur ce que l'écran montre (`o` : la sortie d'observer), écrites dans `sortie` (vidée
 * d'abord), aux formes du § 3.4 ; rend leur nombre (0 hors des fins de pouls). Les règles sont celles de politiqueEveil :
 * candidats (flocons révélés non vides, ni épinglés ni à centre occupé), note reste/(1 + d), tache non épinglée la plus
 * proche à défaut, 2 Appels au plus, règle des 50 % sans jeton libre ; à égalité, le plus petit numéro.
 */
export function deciderEcran(o, sortie) {
  sortie.length = 0;
  if (o.tic % POULS !== FIN_DE_POULS) return 0;
  const epinglee = (cx, cy, r) => o.epingles.some(p => dansDisque(p.x, p.y, cx, cy, r)) || o.jetons.attentes.some(a => dansDisque(a.x, a.y, cx, cy, r))
    || sortie.some(c => dansDisque(c.x, c.y, cx, cy, r));
  // la note d'un flocon ; une distance hors d'atteinte vaut celle de la trame (LOIN), comme dans politiqueEveil
  const note = f => f.reste / (1 + (Number.isFinite(f.distance) ? f.distance : LOIN / 5));
  const meilleur = () => {
    let m = null, nm = 0;
    for (const f of o.flocons) {
      if (!(f.reste > 0) || f.distance === 0 || epinglee(f.x, f.y, f.rayon)) continue;
      const n = note(f);
      if (m === null || n > nm || (n === nm && f.numero < m.numero)) { m = f; nm = n; }
    }
    return m;
  };
  const tacheProche = () => {
    let m = null;
    for (const t of o.taches) {
      if (epinglee(t.cx, t.cy, t.rayon)) continue;
      if (m === null || t.distance < m.distance || (t.distance === m.distance && t.numero < m.numero)) m = t;
    }
    return m;
  };
  const libres = o.jetons.libres, actifs = o.epingles.length + o.jetons.attentes.length;
  for (let places = Math.min(libres, APPELS_MAX - actifs); places > 0; places--) {
    const f = meilleur();
    if (f) { sortie.push({ type: 'appeler', x: f.x, y: f.y, typeAppel: 'gisement' }); continue; }
    const t = tacheProche();
    if (!t) break;
    sortie.push({ type: 'appeler', x: t.cx, y: t.cy, typeAppel: 'etendue' });
  }
  if (libres > 0) return sortie.length;
  const f = meilleur();
  if (!f) return sortie.length;
  let faible = null, nf = 0;
  for (const p of o.epingles) {
    const g = p.cible.genre === 'flocon' ? o.flocons.find(x => x.numero === p.cible.numero) : null, n = g ? note(g) : 0;
    if (faible === null || n < nf || (n === nf && p.numero < faible.numero)) { faible = p; nf = n; }
  }
  if (faible && note(f) >= MARGE_REMPLACEMENT * nf) sortie.push({ type: 'remplacer', epingle: faible.numero, x: f.x, y: f.y });
  return sortie.length;
}

// Le générateur à graine des gestes (mulberry32, comme creerAlea de la logique, que l'interface n'importe pas).
function creerHasard(graine) {
  let a = graine | 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}


/**
 * (J2, décision 90 c) La cellule de l'organisme `org` la plus proche de (x, y) dont tout le voisinage à r cellules est à
 * lui (r = 2 : à 2 cellules au moins de son bord ; puis r = 1), sur la carte d'observer() `{ W, H, proprio }` (tableaux
 * typés ou simples) ; à égalité, le plus petit indice ; (x, y) s'il n'y en a pas. Là vise la Morsure : un geste bruité de
 * ± 12 px (2 cellules au palier × 1) y retombe encore sur la rivale.
 */
export function auCoeurDe(C, org, x, y) {
  for (let r = 2; r >= 1; r--) {
    let m = -1, dm = Infinity;
    for (let j = 0; j < C.H; j++) for (let i = 0; i < C.W; i++) {
      if (C.proprio[j * C.W + i] !== org) continue;
      const d = (i - x) * (i - x) + (j - y) * (j - y);
      if (d >= dm) continue;
      let plein = true;
      for (let b = -r; b <= r && plein; b++) for (let a = -r; a <= r; a++) {
        const u = i + a, w = j + b;
        if (u < 0 || w < 0 || u >= C.W || w >= C.H || C.proprio[w * C.W + u] !== org) { plein = false; break; }
      }
      if (plein) { dm = d; m = j * C.W + i; }
    }
    if (m >= 0) return { x: m % C.W, y: (m - (m % C.W)) / C.W };
  }
  return { x, y };
}
/**
 * (Décision 164 a) La cellule la plus épaisse de l'organisme `org`, `{ x, y }` : celle qui a le plus de cellules à lui et le moins à ton
 * corps autour d'elle (à 2 cellules, les plus proches comptant double) ; à égalité, le plus petit indice ; null s'il n'en a pas. Là
 * s'ouvre la feuille d'une rivale : c'est ce que vise un œil. Avant, auCoeurDe depuis sa première cellule : un éclat seul au bord d'un
 * flocon (Premier contact, graine 1, tic 2938), où le doigt bruité posait un Appel.
 */
export function plusEpaisse(C, org) {
  let m = -1, mieux = -Infinity;
  for (let j = 0; j < C.H; j++) for (let i = 0; i < C.W; i++) {
    if (C.proprio[j * C.W + i] !== org) continue;
    let n = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
      const u = i + a, w = j + b, p = u < 0 || w < 0 || u >= C.W || w >= C.H ? 0 : C.proprio[w * C.W + u];
      if (p === org) n += 3 - Math.max(Math.abs(a), Math.abs(b)); else if (p === JOUEUR) n -= 3 - Math.max(Math.abs(a), Math.abs(b));
    }
    if (n > mieux) { mieux = n; m = j * C.W + i; }
  }
  return m < 0 ? null : { x: m % C.W, y: (m - (m % C.W)) / C.W };
}

// (S1-2c3, décision 161 d) les ordres d'un glisser de ton corps à ton corps, tels que le ruban les nomme
const CORPS_A_CORPS = Object.freeze(['relier', 'tenir']);
/**
 * Crée l'automate à l'écran sur un contrôle (creerControle) et sa caméra (au palier × 1). `graine` : celle du bruit ;
 * `bruit` : l'amplitude du bruit en px (0 : gestes exacts) ; `forme` : 'carre' (chaque axe dans ± bruit, la lecture
 * retenue par le directeur) ou 'disque' (rayon bruit) ; `genre` : le pointeur ('doigt' : aimant de 14 px).
 * (J2, I7) `notions` : les notions ouvertes du lieu (null : le J1) — l'observateur lu est celui du J2, et une décision
 * d'une notion fermée n'est pas jouée ; `decider(o, sortie)` : la politique, deciderEcran par défaut (celle d'Éveil ; les
 * lieux du J2 passent la leur après la fusion de L).
 * La page, l'arène ou un test appellent `trame(vue)` à chaque trame lue, après controle.trame(vue).
 * @returns {{ trame: Function, decisions: Function, gestes: Function }}
 */
export function creerAutomateEcran({ controle, camera, graine = 1, bruit = BRUIT_GESTES, genre = 'doigt', forme = 'carre', notions = null, decider = null, lieu = null, options = {}, parGestes = false } = {}) {
  const hasard = creerHasard(graine), decisions = [], j2 = Array.isArray(notions);
  // (J2) la politique du lieu sur observer() (décision 90 d) ; deciderEcran (Éveil) sinon
  const politiqueJ2 = decider === null && j2 && LIEUX_ECRAN_J2.includes(lieu) ? creerPolitiqueEcran(lieu, options) : null;
  const deciderLieu = decider ?? (politiqueJ2 ? politiqueJ2.decider : deciderEcran);
  // (J3, lot I2b) `parGestes` : la politique passée (`decider`) se joue comme celle d'un lieu du J2, chaque commande par
  // ses gestes (jouerJ2), aux mêmes instants (tic 0, fins de pouls, pioche ouverte) ; les politiques des lieux de l'acte II
  // (lots L, tâche 4) passent par là
  const gestesJ2 = politiqueJ2 !== null || (parGestes === true && j2);
  const bilan = { decidees: {}, jouees: {}, manques: [], coupes: [] };
  let mots = [];   // (décision 163) ce que l'écran a dit à chaque essai de l'Appel en cours, null s'il n'a rien dit
  let t = 0, joues = [];
  // le bruit des gestes (arbitrage du directeur sur le rapport du lot B, 06/12) : par axe, x et y tirés chacun uniformément
  // dans [−bruit ; +bruit] (forme « carre », la lecture retenue) ; « disque » : uniforme dans le disque de rayon bruit
  const bruiter = p => {
    if (forme === 'carre') return { x: p.x + bruit * (2 * hasard() - 1), y: p.y + bruit * (2 * hasard() - 1) };
    const r = bruit * Math.sqrt(hasard()), a = 2 * Math.PI * hasard();
    return { x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) };
  };
  const point = (x, y) => bruiter(versEcran(camera, x + 0.5, y + 0.5));
  const pointeur = (phase, p) => controle.gestes.pointeur({ phase, id: 1, x: p.x, y: p.y, t, genre, bouton: 0 });
  const attendre = ms => { t += ms; controle.image(t, ms / 1000); };
  function touche(code) {
    controle.gestes.touche({ phase: 'bas', code, t, repete: false }); controle.gestes.touche({ phase: 'haut', code, t, repete: false });
    joues.push({ genre: 'touche', code });
  }
  // (sprint S1, lot S1-1b, § 3.2) `tenir` : T pressée avant le relâcher, l'Appel porte l'ordre « tenir »
  // (S1-2c3, décision 161 d) `reprises` : où aller, l'une après l'autre, tant que le ruban annonce Relier ou Tenir et non un Appel
  function glisser(a, b, tenir = false, reprises = []) {
    pointeur('bas', a);
    for (let k = 1; k <= 5; k++) { attendre(30); pointeur('bouge', { x: a.x + (b.x - a.x) * k / 5, y: a.y + (b.y - a.y) * k / 5 }); }
    for (const c of reprises) {
      if (!CORPS_A_CORPS.includes(controle.etat().ruban?.genre)) break;
      b = point(c.x, c.y); attendre(30); pointeur('bouge', b);
    }
    if (tenir) touche('KeyT');
    pointeur('haut', b); attendre(20);
    joues.push({ genre: 'glisser', de: a, vers: b });
  }
  function toucher(p) { pointeur('bas', p); attendre(50); pointeur('haut', p); attendre(50); joues.push({ genre: 'toucher', p }); }
  function fermer() {
    for (let k = 0; k < 4; k++) {
      const e = controle.etat();
      if (!e.feuille && !e.question && !e.loupe && !(j2 && (e.lame || e.fantome))) return;
      touche('Escape');
    }
  }
  // la cellule du corps la plus proche de (x, y), à vol d'oiseau (à égalité, le plus petit indice), ou null
  function depart(vue, x, y) {
    let meilleure = -1, dMin = Infinity;
    for (let i = 0; i < vue.N; i++) {
      if (vue.proprio[i] !== JOUEUR) continue;
      const cx = i % vue.W, cy = (i - cx) / vue.W, d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
      if (d < dMin) { dMin = d; meilleure = i; }
    }
    return meilleure < 0 ? null : { x: meilleure % vue.W, y: Math.floor(meilleure / vue.W) };
  }

  // ---------------------------------------------------------------- (J2) les gestes de chaque commande (décision 90 d)
  const ESSAIS = 3;
  const echelle = () => camera.echelle;
  // la cellule du joueur sur la carte d'observer()
  const aMoi = (C, x, y) => x >= 0 && y >= 0 && x < C.W && y < C.H && C.proprio[y * C.W + x] === JOUEUR;
  // le départ d'un glisser vers (x, y) : la cellule du corps la plus proche à `ecart` cellules au moins (le glisser passe le
  // jeu du doigt), sinon la plus proche ; null sans corps
  function departJ2(C, x, y) {
    const ecart = Math.max(2, Math.ceil(20 / echelle())), e2 = ecart * ecart;
    let m = -1, dm = Infinity, m2 = -1, dm2 = Infinity;
    for (let i = 0; i < C.W * C.H; i++) {
      if (C.proprio[i] !== JOUEUR) continue;
      const cx = i % C.W, cy = (i - cx) / C.W, d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
      if (d < dm) { dm = d; m = i; }
      if (d >= e2 && d < dm2) { dm2 = d; m2 = i; }
    }
    const k = m2 >= 0 ? m2 : m;
    return k < 0 ? null : { x: k % C.W, y: (k - (k % C.W)) / C.W };
  }
  // (S1-2c3, décision 161 d) le centre d'une odeur peut être sous ton corps : un glisser de ton corps à ton corps n'y est plus un Appel (il
  // relie, ou il tient). La cellule libre la plus proche de (x, y), sans ton corps à une cellule d'elle quand il y en a une (le jeu du doigt) ;
  // à égalité, le plus petit indice ; null, aucune
  function solPres(C, x, y) {
    let m = -1, dm = Infinity, m2 = -1, dm2 = Infinity;
    for (let i = 0; i < C.W * C.H; i++) {
      if (C.proprio[i] !== PROPRIO_LIBRE) continue;
      const cx = i % C.W, cy = (i - cx) / C.W, d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
      if (d < dm) { dm = d; m = i; }
      if (d >= dm2) continue;
      let seule = true;
      for (let v = -1; v <= 1 && seule; v++) for (let u = -1; u <= 1 && seule; u++) seule = !aMoi(C, cx + u, cy + v);
      if (seule) { dm2 = d; m2 = i; }
    }
    const k = m2 >= 0 ? m2 : m;
    return k < 0 ? null : { x: k % C.W, y: (k - (k % C.W)) / C.W };
  }
  // les reprises d'un glisser d'Appel, trois au plus : la cible, que le doigt a manquée ; le sol à côté quand elle est sous ton corps
  function reprises(C, d) {
    const c = d.typeAppel !== 'gisement' && aMoi(C, d.x, d.y) ? solPres(C, d.x, d.y) ?? d : d;
    return [c, c, c];
  }
  // un toucher sur la cellule (x, y) ; si la loupe s'ouvre (deux candidats sous le doigt, § 6.4), un second toucher sur
  // l'image de la cellule dans la loupe, bruité de même
  function toucherCible(x, y) {
    toucher(point(x, y)); dansLaLoupe(x, y);
  }
  function dansLaLoupe(x, y) {
    const l = controle.etat().loupe;
    if (!l) return;
    const p = versEcran(camera, x + 0.5, y + 0.5);
    toucher(bruiter({ x: l.cx + (p.x - l.x) * l.facteur, y: l.cy + (p.y - l.y) * l.facteur }));
  }
  // une feuille ouverte d'un toucher sur (x, y), qui doit satisfaire `voulue(feuille)` (ou l'une de ses puces) ; 3 essais,
  // fermée sinon
  function ouvrirFeuille(x, y, voulue) {
    for (let k = 0; k < ESSAIS; k++) {
      fermer();
      toucherCible(x, y);
      let f = controle.etat().feuille;
      if (f && voulue(f)) return true;
      // une autre cible : ses puces (§ 6.3) mènent aux autres candidats du toucher, une à une
      for (let p = 1; f && p < (f.puces?.length ?? 0); p++) {
        if (!bouton('puce')) break;
        f = controle.etat().feuille;
        if (f && voulue(f)) return true;
      }
    }
    fermer();
    return false;
  }
  // [Confirmer] si le fantôme en attente satisfait `voulu`, sinon il est annulé ; rend vrai si la commande est soumise
  function confirmer(voulu) {
    const f = controle.etat().fantome;
    if (!f) return false;
    if (!voulu(f)) { fermer(); return false; }
    const ok = controle.bouton('confirmer');
    joues.push({ genre: 'bouton', nom: 'confirmer' });
    if (controle.etat().pause) { controle.bouton('pause'); joues.push({ genre: 'bouton', nom: 'pause' }); }
    return ok;
  }
  const bouton = (nom, k, v) => { joues.push({ genre: 'bouton', nom }); return controle.bouton(nom, k, v); };

  // (lot I3b) le site de rang `rang` du champ 41 (observer().acte2.sites), ou null
  const siteDeRang = (o, rang) => (o.acte2 ? o.acte2.sites.find(s => s.rang === rang) ?? null : null);
  // (lot I3b) le site d'une décision de soin : `site` (le rang de sa ligne du champ 41) ; sans `site`, celui dont la place
  // est la plus proche de (x, y), à égalité le plus petit rang (Choix du lot I3b) ; null sans site
  function siteSoin(o, d) {
    if (Number.isInteger(d.site)) return siteDeRang(o, d.site);
    let m = null, dm = Infinity;
    for (const s of o.acte2 ? o.acte2.sites : []) {
      const e = (s.x - d.x) * (s.x - d.x) + (s.y - d.y) * (s.y - d.y);
      if (e < dm) { dm = e; m = s; }
    }
    return m;
  }

  // (lot I4c) la place dessinée de l'épingle avec proposition (placeEpingleRivale)
  const placeRivale = new Float64Array(2);
  // (lot I4c) le Troc lancé qui attend l'aperçu de son champ 45 : { d, trames }, ou null
  let attente = null;
  const ATTENDU = 'attendu';
  const voulu = d => f => f.type === 'traiter' && f.cible === d.cible && f.acte === d.acte
    && (d.acte !== 'troc' || (f.k1 === d.k1 && f.x === d.x && f.k2 === d.k2)) && (d.acte !== 'tribut' || (f.k1 === d.k1 && f.x === d.x));
  // (lot I4c, § 3.1 et § 3.2) les actes d'échange de la feuille de la rivale à l'acte II (controle.js) : la feuille de la
  // rivale touchée sur son corps (comme Traiter), puis le Troc : [Troc], [donne k1], [montant x], [demande k2] (le fantôme
  // part, T4) et [Confirmer] à l'aperçu (ATTENDU tant qu'il manque) ; le Tribut : [Tribut], [k1, x] ; le Pacte et la Fusion :
  // leur bouton ; puis [Confirmer]
  function echanger(d, C) {
    const m = MONTANTS_ECHANGE.indexOf(d.x);
    if ((d.acte === 'troc' || d.acte === 'tribut') && (m < 0 || !Number.isInteger(d.k1))) return false;
    const cellule = plusEpaisse(C, d.cible);
    if (!cellule || !ouvrirFeuille(cellule.x, cellule.y, f => f.genre === 'rivale' && f.org === d.cible)) return false;
    if (d.acte === 'troc') {
      if (!bouton('troc') || !bouton('donne', d.k1) || !bouton('montant', m) || !bouton('demande', d.k2)) return false;
      // l'aperçu de ce Troc vient au champ 45 des trames qui suivent son lancement : [Confirmer], grisé d'ici là, attend
      if (!controle.etat().fantome) return false;
      attente = { d, trames: 0 };
      return ATTENDU;
    }
    const ok = d.acte === 'tribut' ? bouton('tribut') && bouton('tributMontant', d.k1 * MONTANTS_ECHANGE.length + m) : bouton(d.acte);
    return ok && confirmer(voulu(d));
  }
  // (lot I4c) une trame pendant l'attente du Troc : [Confirmer] si l'aperçu est là ; un refus prévu à l'aperçu (observer :
  // acte2.fantome), un fantôme parti, ou ATTENTE_APERCU trames passées : annulé, manqué ; rend vrai si l'attente est finie
  function suivreApercu(vue) {
    const d = attente.d, f = controle.etat().fantome;
    attente.trames++;
    let fin = null;
    if (!f || !voulu(d)(f)) fin = false;
    else if (controle.bouton('confirmer')) {
      joues.push({ genre: 'bouton', nom: 'confirmer' });
      if (controle.etat().pause) { controle.bouton('pause'); joues.push({ genre: 'bouton', nom: 'pause' }); }
      fin = true;
    } else {
      const a = observer(vue, { camera, j2, fantome: f, notions }).acte2?.fantome ?? null;
      if ((a !== null && a.code === COMMANDES.traiter && a.cible === d.cible && a.raison !== 0) || attente.trames >= ATTENTE_APERCU) fin = false;
    }
    if (fin === null) return false;
    if (fin) bilan.jouees[d.type] = (bilan.jouees[d.type] ?? 0) + 1;
    else { bilan.manques.push({ tic: vue.tic, type: d.type, commande: { ...d } }); fermer(); }
    attente = null;
    return true;
  }

  // (lot T3-1, décision 230) la Route : sa case de la barre, un toucher par jalon (refait quand l'écran le refuse), puis la même case, qui dit alors [Envoyer] ; 3 essais
  function poserRoute(d) {
    for (let k = 0; k < ESSAIS; k++) {
      fermer(); bouton('annulerOrdre');
      if (!bouton('ordre', 'route')) return false;
      const poses = () => controle.etat().jalons.length;
      for (let n = 0; n < d.jalons.length && poses() === n; n++) for (let e = 0; e < ESSAIS && poses() === n; e++) toucher(point(d.jalons[n][0], d.jalons[n][1]));
      if (poses() === d.jalons.length && bouton('envoyer')) return true;
    }
    bouton('annulerOrdre');
    return false;
  }

  /** Joue la commande `d` par gestes (J2) ; `o` : la sortie d'observer() de la décision. Rend vrai si elle est soumise. */
  function jouerJ2(d, o) {
    const C = o.carte;
    switch (d.type) {
      case 'appeler': {
        if (d.ordre === 'route') return poserRoute(d);
        // (lot I3b) l'Appel de soin : [Nourrir d'abord] sur la feuille du site (siteSoin)
        if (d.typeAppel === 'soin') {
          const s = siteSoin(o, d);
          return s !== null && ouvrirFeuille(s.x, s.y, f => f.genre === 'site' && f.numero === s.rang) && bouton('nourrir');
        }
        // décision 90 (a) : un toucher sur une cellule de son corps qui porte le gisement ; sinon (ou s'il ouvre une
        // feuille), un glisser depuis le corps ; 3 essais
        const avant = controle.etat().appels, de = departJ2(C, d.x, d.y);
        mots = [];
        if (!de) return false;
        for (let k = 0; k < ESSAIS; k++) {
          fermer();
          // (S1-1b) l'ordre Tenir : toujours un glisser, T avant le relâcher
          const corps = d.ordre !== 'tenir' && k === 0 && aMoi(C, d.x, d.y), a = corps ? null : point(de.x, de.y), b = point(d.x, d.y);
          if (corps) toucher(b); else glisser(a, b, d.ordre === 'tenir', d.ordre === 'tenir' ? [] : reprises(C, d));
          if (controle.etat().appels > avant) return true;
          { const q = controle.etat(); mots.push(q.message?.cle ?? q.feuille?.genre ?? q.fantome?.type ?? null); }   // (lot T2b-17) ce que l'écran a répondu : un mot, une feuille ou un aperçu
          // (décision 163 a) le glisser a visé la rivale voisine (une Morsure) : l'Appel passe par sa feuille (154 f), ouverte là même où le
          // doigt s'est relevé ; (réunion de T2a) la loupe, si elle s'ouvre là (un flocon contre la rivale), se lit comme pour tout autre toucher
          if (controle.etat().fantome?.type !== 'mordre' && controle.etat().question?.type !== 'mordre') continue;
          fermer(); toucher(b); dansLaLoupe(d.x, d.y);
          if (controle.etat().appels > avant) return true;
          if (controle.etat().feuille?.genre === 'rivale' && !bouton('appel') && !bouton('appelFlocon')) bouton('appelCoeur');   // (212 a) contre son cœur, le doigt vise son cœur
          if (controle.etat().appels > avant) return true;
        }
        return false;
      }
      case 'remplacer': {
        // (lot I5-carmin-b, décision 145 h, voie P2 du D1 de L3-4) la feuille de l'épingle, [Remplacer], puis le toucher de
        // la cible (un glisser y deviendrait un Appel quand un jeton est libre) ; 3 essais. Sans jeton libre aussi : la
        // question du glisser manquait la cible sur le corps (graine 6 de carmin-ecran-l34, 5 manqués à (20, 32) sous la
        // première forme de ce lot, qui ne prenait la feuille qu'avec un jeton libre). Si la feuille ne s'ouvre pas, la
        // question, comme avant.
        const p = o.epingles.find(q => q.numero === d.epingle);
        // (S1-1b, § 3.2) la même cible avec l'ordre Tenir : [Tenir] sur la feuille de l'épingle
        if (d.ordre === 'tenir') return !!p && p.x === d.x && p.y === d.y && ouvrirFeuille(p.x, p.y, f => f.genre === 'epingle' && f.numero === d.epingle) && bouton('tenir');
        if (p) {
          const avant = controle.etat().remplacements;
          for (let k = 0; k < ESSAIS; k++) {
            if (!ouvrirFeuille(p.x, p.y, f => f.genre === 'epingle' && f.numero === d.epingle) || !bouton('remplacerEpingle')) break;
            toucher(point(d.x, d.y));
            if (controle.etat().remplacements > avant) return true;
          }
          if (o.jetons.libres > 0) return false;
        } else if (o.jetons.libres > 0) return false;
        const de = departJ2(C, d.x, d.y);
        if (!de) return false;
        if (aMoi(C, d.x, d.y)) toucher(point(d.x, d.y)); else glisser(point(de.x, de.y), point(d.x, d.y), false, reprises(C, d));
        return controle.etat().question ? bouton('remplacer', d.epingle) : false;
      }
      case 'rappeler': case 'pousser': {
        const p = o.epingles.find(q => q.numero === d.epingle);
        if (!p || !ouvrirFeuille(p.x, p.y, f => f.genre === 'epingle' && f.numero === d.epingle)) return false;
        if (d.type === 'rappeler') return bouton('lever');
        return bouton('poussee') && confirmer(f => f.type === 'pousser' && f.epingle === d.epingle);
      }
      case 'regler': {
        if (!bouton('pouls')) return false;
        const ok = bouton('cran', d.parametre, d.valeur);
        if (controle.etat().feuille?.genre === 'pouls') bouton('pouls');
        return ok;
      }
      case 'rendre': {
        const s = o.structures.find(q => q.numero === d.structure);
        if (!s || !ouvrirFeuille(s.x, s.y, f => f.genre === 'structure' && f.numero === d.structure)) return false;
        // (T2b-1b, 5) sur un bras qui ne mène à rien, la feuille de la forme rentre le bras entier, par sa cellule
        return bouton('retracter') && confirmer(f => f.type === 'rendre' && (f.structure === d.structure || f.x !== undefined));
      }
      case 'couper': {
        // un pont d'une rivale dont la puce est au milieu du segment : [Trancher] dans sa feuille
        const mx = (d.x0 + d.x1) / 2, my = (d.y0 + d.y1) / 2;
        for (const r of o.rivales ?? []) for (const s of r.structures) {
          if (r.org !== d.cible || Math.abs(s.x - mx) > 0.5 || Math.abs(s.y - my) > 0.5) continue;
          if (!ouvrirFeuille(s.x, s.y, f => f.genre === 'structureAutre' && f.org === r.org && f.numero === s.numero)) continue;
          if (bouton('trancher') && confirmer(f => f.type === 'couper' && f.cible === d.cible)) return true;
        }
        // sinon : la Lame armée, puis un glisser en travers ; le fantôme doit couper la souche voulue
        // (décision 236) la coupe va à la rivale que le tracé croise dans la lumière ; l'aperçu offre l'autre corps, et l'automate le prend quand c'est lui qu'il vise.
        // Forme d'avant : elle frappait la première cellule vivante du tracé : le premier glisser part du bout qui est à la
        // cible sur la carte quand l'autre ne l'est pas, sinon de (x0, y0), l'ordre du segment du Scripté ; puis les bouts
        // alternent. Aux deux bouts de la brèche d'Azur, ce sont des murs (255) : la coupe part de (x0, y0) (graines 1 à
        // 20 : 47 tracés réussis sur 96 depuis (x0, y0), 13 sur 35 depuis (x1, y1)). Chaque coupe à la Lame est gardée au
        // bilan (coupes : segment, propriétaires des bouts, départ du premier tracé, tracés, jouée)
        const proprio = (x, y) => C.proprio[y * C.W + x];
        const cible = d.cible ?? JOUEUR, inverse = proprio(d.x0, d.y0) !== cible && proprio(d.x1, d.y1) === cible;
        const coupe = { tic: o.tic, cible, segment: [d.x0, d.y0, d.x1, d.y1], bouts: [proprio(d.x0, d.y0), proprio(d.x1, d.y1)], premier: null, traces: 0, jouee: false };
        bilan.coupes.push(coupe);
        for (let k = 0; k < ESSAIS; k++) {
          fermer();
          if (!bouton('lame')) return false;
          const de = inverse !== (k % 2 === 1) ? [d.x1, d.y1, d.x0, d.y0] : [d.x0, d.y0, d.x1, d.y1];
          glisser(point(de[0], de[1]), point(de[2], de[3]));
          coupe.traces++;
          if (k === 0) coupe.premier = { x: de[0], y: de[1] };
          const f = controle.etat().fantome; if (f?.type === 'couper' && (f.cible ?? JOUEUR) !== cible) bouton('autreCorps');
          if (confirmer(f => f.type === 'couper' && (f.cible ?? JOUEUR) === (d.cible ?? JOUEUR))) { coupe.jouee = true; return true; }
        }
        return false;
      }
      case 'mordre': {
        // la cellule visée : au cœur d'Azur (décision 90 c) ; la feuille de la rivale touchée là, puis [Morsure] (un glisser
        // relâché à côté d'Azur serait un Appel) ; le glisser seulement si la feuille ne s'ouvre pas
        const c = auCoeurDe(C, d.cible, d.x, d.y);
        if (ouvrirFeuille(c.x, c.y, f => f.genre === 'rivale' && f.org === d.cible)) {
          if (bouton('morsure') && confirmer(f => f.type === 'mordre' && f.cible === d.cible)) return true;
          fermer();
        }
        const de = departJ2(C, c.x, c.y);
        if (!de) return false;
        glisser(point(de.x, de.y), point(c.x, c.y));
        return confirmer(f => f.type === 'mordre' && f.cible === d.cible);
      }
      case 'traiter': {
        if (ACTES_DE_NOTION.includes(d.acte)) return echanger(d, C);
        if (controle.etat().feuille?.genre !== 'traiter') {
          // la feuille de la rivale (touchée là où elle est la plus épaisse), puis [Traiter]
          const cellule = plusEpaisse(C, d.cible);
          if (!cellule || !ouvrirFeuille(cellule.x, cellule.y, f => f.genre === 'rivale' && f.org === d.cible) || !bouton('traiter')) return false;
        }
        return bouton(d.acte) && confirmer(f => f.type === 'traiter' && f.cible === d.cible && f.acte === d.acte);
      }
      // (lot I4c, § 3.2) Accepter : un toucher sur l'épingle avec proposition de la rivale à sa place dessinée (décalée hors
      // de la case de contact, décision 141 c : placeEpingleRivale à l'échelle de la carte, lue sur la carte d'observer()),
      // [Accepter], [Confirmer]
      case 'accepter': {
        const r = (o.rivales ?? []).find(q => q.org === d.rivale), e = r ? r.epingles.find(q => q.genre === 'trocPropose') : undefined;
        if (!e) return false;
        placeEpingleRivale({ W: C.W, N: C.W * C.H, proprio: C.proprio }, { x: e.x, y: e.y, org: d.rivale, genre: GENRES_INTENTION.trocPropose }, echelle(), placeRivale);
        if (!ouvrirFeuille(placeRivale[0] - 0.5, placeRivale[1] - 0.5, f => f.genre === 'epingleRivale' && f.org === d.rivale)) return false;
        return bouton('accepter') && confirmer(f => f.type === 'accepter' && f.rivale === d.rivale);
      }
      // (lot I3b) Passer : [Passer] de la pioche passable (1 toucher) ; sinon la carte, puis [Prendre]
      case 'pioche':
        if (d.passer === true) return bouton('passer');
        return bouton('carte', d.carte) && bouton('prendre');
      // (lot I3b, § 3.1) vouer : toucher la place du site (sa feuille), la carte de ce nom parmi celles de sa ligne du champ
      // 41, [Confirmer] si le fantôme est celui voulu
      case 'vouer': {
        const s = siteDeRang(o, d.site), k = s === null ? -1 : s.cartes.findIndex(c => NOMS_CARTES[c] === d.carte);
        if (k < 0 || !ouvrirFeuille(s.x, s.y, f => f.genre === 'site' && f.numero === d.site)) return false;
        return bouton('vouer', k) && confirmer(f => f.type === 'vouer' && f.site === d.site && f.carte === d.carte);
      }
      // (lot I3b, § 3.1) fermer et ouvrir le Sphincter : toucher la place du site (la feuille de l'organe), [Fermer] ou
      // [Ouvrir], [Confirmer]
      case 'fermer': case 'ouvrir': {
        const s = siteDeRang(o, d.site);
        if (s === null || !ouvrirFeuille(s.x, s.y, f => f.genre === 'organe' && f.numero === d.site)) return false;
        return bouton(d.type === 'fermer' ? 'fermerSphincter' : 'ouvrirSphincter') && confirmer(f => f.type === d.type && f.site === d.site);
      }
      // (J3, lot I2b, partie 5 § 3.1) la Retenue : toucher la source du gisement (sa feuille), puis le bouton du cran
      case 'retenue': {
        const g = o.flocons.find(f => f.numero === d.gisement), nom = CRANS_RETENUE[d.cran];
        if (!g || nom === undefined || !ouvrirFeuille(g.x, g.y, f => f.genre === 'gisement' && f.numero === d.gisement)) return false;
        return bouton(nom);
      }
      // (J3, lot I2b, § 3.3) Déplacer le cœur : toucher le cœur (sa feuille), [Déplacer le cœur], toucher la cible,
      // [Confirmer] si le fantôme est celui voulu (même cœur ; la cible bruitée peut tomber sur une voisine du corps) ; une
      // cible hors du corps (refus écrit, sans fantôme) est refaite ; 3 essais
      case 'deplacerCoeur': {
        const c = C.coeurs[d.coeur];
        if (!c) return false;
        for (let k = 0; k < ESSAIS; k++) {
          const e = controle.etat();
          if (!(e.feuille?.genre === 'coeur' && e.feuille.rang === d.coeur && !e.fantome)
            && !ouvrirFeuille(c.x, c.y, f => f.genre === 'coeur' && f.rang === d.coeur)) return false;
          if (!bouton('deplacerCoeur')) return false;
          toucher(point(d.x, d.y));
          if (confirmer(f => f.type === 'deplacerCoeur' && f.coeur === d.coeur)) return true;
        }
        return false;
      }
      default: return false;
    }
  }

  return {
    trame(vue) {
      joues = [];
      const e = controle.etat();
      // (J2) une décision au tic 0, aux fins de pouls et quand la pioche est ouverte : l'écran n'est observé qu'alors
      // (lot I4c) le Troc lancé attend son aperçu : rien d'autre ne se décide tant qu'il attend
      if (attente !== null && !suivreApercu(vue)) return 0;
      if (gestesJ2 && !decide(vue.tic) && !e.pioche) return 0;
      // (J3, contre-épreuve d'I2b, m7) l'écran complet, comme le contrôle le connaît : le fantôme en attente, les notions et
      // aides du lieu, le nutriment choisi au bandeau (partie 5 § 5.1)
      const o = observer(vue, { camera, feuille: e.feuille, question: e.question, loupe: e.loupe, pause: e.pause, lentille: e.lentille, vitesse: e.vitesse, vitesseEffective: null, ligne: null, j2,
        fantome: e.fantome, notions, nutriment: e.nutriment });
      deciderLieu(o, decisions);
      // (J2) les seules notions ouvertes : une décision d'une notion fermée n'est pas jouée
      // (la pioche n'est pas une notion : elle se joue toujours)
      if (j2) { let n = 0; for (const d of decisions) if (notionCommande(d) === null || notions.includes(notionCommande(d))) decisions[n++] = d; decisions.length = n; }
      if (decisions.length === 0) return 0;
      if (gestesJ2) {
        for (const d of decisions) {
          bilan.decidees[d.type] = (bilan.decidees[d.type] ?? 0) + 1;
          // (lot I4c) un Troc attend son aperçu : la décision suivante du pouls est manquée (son geste annulerait le fantôme)
          if (attente !== null) { bilan.manques.push({ tic: o.tic, type: d.type, commande: { ...d } }); continue; }
          if (d.type !== 'pioche') fermer();
          const r = jouerJ2(d, o);
          if (r === ATTENDU) continue;
          if (r) bilan.jouees[d.type] = (bilan.jouees[d.type] ?? 0) + 1;
          else bilan.manques.push({ tic: o.tic, type: d.type, commande: { ...d }, ...(d.type === 'appeler' && mots.length > 0 ? { mots } : {}) });
          if (d.type !== 'pioche') fermer();
        }
        return decisions.length;
      }
      fermer();
      for (const d of decisions) {
        // (les gestes des commandes du J2 autres que l'Appel viendront avec les politiques des lieux de L)
        if (d.type !== 'appeler' && d.type !== 'remplacer') continue;
        const de = depart(vue, d.x, d.y);
        if (!de) continue;
        glisser(point(de.x, de.y), point(d.x, d.y));
        if (d.type === 'remplacer' && controle.etat().question) {
          const p = o.epingles.find(q => q.numero === d.epingle);
          if (p) toucher(point(p.x, p.y));
        }
        fermer();
      }
      return decisions.length;
    },
    /** Les décisions de la dernière fin de pouls. */
    decisions: () => decisions.slice(),
    /** Les gestes joués au dernier appel de trame. */
    gestes: () => joues.slice(),
    /**
     * (J2) Les commandes décidées et jouées par type, les manquées `[{ tic, type, commande, mots }]` (mots :
     * ce que l'écran a dit à chaque essai d'un Appel), et les coupes à la Lame
     * `[{ tic, cible, segment, bouts, premier, traces, jouee }]`.
     */
    bilan: () => ({ decidees: { ...bilan.decidees }, jouees: { ...bilan.jouees }, manques: bilan.manques.slice(), coupes: bilan.coupes.map(c => ({ ...c, bouts: c.bouts.slice() })) }),
    /** (J2) La politique du lieu (sa mémoire, sa dernière vue observée), ou null. */
    politique: () => politiqueJ2,
  };
}
