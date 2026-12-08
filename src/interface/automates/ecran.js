// PLASMODE v2 — l'automate à l'écran (cahier du J1, § 2.2 ; J1-11, J1-14). Il suit la politique du scripté d'Éveil sur
// observer(vue, ecran) seulement (deciderEcran : les règles de politiqueEveil, lues sur ce que l'écran montre), et agit
// par gestes passés au contrôle, au palier × 1 : un glisser depuis la cellule du corps la plus proche de la cible, des
// touchers, et le remplacement par la question puis un toucher sur l'épingle. Chaque point de geste est bruité de ± 12 px
// par axe (x et y tirés chacun uniformément à graine dans [−12 ; +12] px, un carré : la lecture de « ± 12 px » arrêtée par
// le directeur le 06/12, forme 'carre' par défaut ; la lecture en disque reste disponible, forme 'disque'). Une commande mal
// produite est jouée telle quelle ; un état resté ouvert par un geste mal produit (feuille, question, loupe) est fermé par
// Échap avant le geste suivant.
import { observer } from '../observer.js';
import { versEcran } from '../camera.js';
import { LOIN } from '../vue-ecran.js';
import { JOUEUR } from '../lecteur-trame.js';

/**
 * (J2, I7) La notion de chaque commande (§ 3.4 ; les noms des notions du monde : 'rendre' pour Rétracter) : l'automate à
 * l'écran ne joue que les commandes des notions ouvertes du lieu.
 */
export const NOTIONS_COMMANDES = Object.freeze({
  appeler: 'appel', remplacer: 'appel', rappeler: 'appel', couper: 'coupe', regler: 'cran', rendre: 'rendre', pousser: 'poussee',
  mordre: 'morsure', traiter: 'traiter',
});
/** La notion d'une commande (son type) ; null pour une commande sans notion. */
export const notionDe = type => NOTIONS_COMMANDES[type] ?? null;
// la notion d'un réglage : le cran, la Curiosité ou la Garde, selon ce qu'il règle
const notionCommande = c => (c.type === 'regler' && (c.curiosite !== undefined || c.reglage === 'curiosite') ? 'curiosite'
  : c.type === 'regler' && (c.garde !== undefined || c.reglage === 'garde') ? 'garde' : notionDe(c.type));

/** Au plus 2 Appels à la fois ; le meilleur candidat remplace l'épingle la plus faible s'il la dépasse d'au moins 50 %. */
export const APPELS_MAX = 2, MARGE_REMPLACEMENT = 1.5;
/** Le bruit des points de geste, en px (rayon du disque). */
export const BRUIT_GESTES = 12;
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
 * Crée l'automate à l'écran sur un contrôle (creerControle) et sa caméra (au palier × 1). `graine` : celle du bruit ;
 * `bruit` : l'amplitude du bruit en px (0 : gestes exacts) ; `forme` : 'carre' (chaque axe dans ± bruit, la lecture
 * retenue par le directeur) ou 'disque' (rayon bruit) ; `genre` : le pointeur ('doigt' : aimant de 14 px).
 * (J2, I7) `notions` : les notions ouvertes du lieu (null : le J1) — l'observateur lu est celui du J2, et une décision
 * d'une notion fermée n'est pas jouée ; `decider(o, sortie)` : la politique, deciderEcran par défaut (celle d'Éveil ; les
 * lieux du J2 passent la leur après la fusion de L).
 * La page, l'arène ou un test appellent `trame(vue)` à chaque trame lue, après controle.trame(vue).
 * @returns {{ trame: Function, decisions: Function, gestes: Function }}
 */
export function creerAutomateEcran({ controle, camera, graine = 1, bruit = BRUIT_GESTES, genre = 'doigt', forme = 'carre', notions = null, decider = deciderEcran } = {}) {
  const hasard = creerHasard(graine), decisions = [], j2 = Array.isArray(notions);
  let t = 0, joues = [];
  // le bruit des gestes (arbitrage du directeur sur le rapport du lot B, 06/12) : par axe, x et y tirés chacun uniformément
  // dans [−bruit ; +bruit] (forme « carre », la lecture retenue) ; « disque » : uniforme dans le disque de rayon bruit
  const point = (x, y) => {
    const p = versEcran(camera, x + 0.5, y + 0.5);
    if (forme === 'carre') return { x: p.x + bruit * (2 * hasard() - 1), y: p.y + bruit * (2 * hasard() - 1) };
    const r = bruit * Math.sqrt(hasard()), a = 2 * Math.PI * hasard();
    return { x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) };
  };
  const pointeur = (phase, p) => controle.gestes.pointeur({ phase, id: 1, x: p.x, y: p.y, t, genre, bouton: 0 });
  const attendre = ms => { t += ms; controle.image(t, ms / 1000); };
  function glisser(a, b) {
    pointeur('bas', a);
    for (let k = 1; k <= 5; k++) { attendre(30); pointeur('bouge', { x: a.x + (b.x - a.x) * k / 5, y: a.y + (b.y - a.y) * k / 5 }); }
    pointeur('haut', b); attendre(20);
    joues.push({ genre: 'glisser', de: a, vers: b });
  }
  function toucher(p) { pointeur('bas', p); attendre(50); pointeur('haut', p); attendre(50); joues.push({ genre: 'toucher', p }); }
  function fermer() {
    for (let k = 0; k < 4; k++) {
      const e = controle.etat();
      if (!e.feuille && !e.question && !e.loupe) return;
      controle.gestes.touche({ phase: 'bas', code: 'Escape', t, repete: false }); controle.gestes.touche({ phase: 'haut', code: 'Escape', t, repete: false });
      joues.push({ genre: 'touche', code: 'Escape' });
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

  return {
    trame(vue) {
      joues = [];
      const e = controle.etat();
      const o = observer(vue, { camera, feuille: e.feuille, question: e.question, loupe: e.loupe, pause: e.pause, lentille: e.lentille, vitesse: e.vitesse, vitesseEffective: null, ligne: null, j2 });
      decider(o, decisions);
      // (J2) les seules notions ouvertes : une décision d'une notion fermée n'est pas jouée
      if (j2) { let n = 0; for (const d of decisions) if (notions.includes(notionCommande(d))) decisions[n++] = d; decisions.length = n; }
      if (decisions.length === 0) return 0;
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
  };
}
