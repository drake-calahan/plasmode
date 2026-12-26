// Sonde du sprint S1, tâche S1-2a1 (docs/v2/s1/SPEC.md § 2.8 ; S1-17 et la part Route de S1-20 ; décision 158 c ; rapport
// docs/v2/s1/lot-s1-2a1.md ; sa fumée : tests/sondes-s1.test.mjs) : la Route change-t-elle la partie, ses refus disent-ils leur
// jalon, combien le corps pousse-t-il loin d'elle, et que coûte-t-elle ? Quatre modes :
//
//   nice -n 19 node tools/sondes/route-s1.mjs --fourche --lieu detour|lampe|dedale [--graines 1-20] [--options sans,est]
//     [--duree n] [--sortie f.jsonl] [--json]
//   node tools/sondes/route-s1.mjs --agreger f.jsonl [g.jsonl …]      (S1-20 ; code 1 si un lieu ne tient pas)
//   node tools/sondes/route-s1.mjs --refus n --lieu … [--graines a-b] (S1-17, « refus nommé avec son rang, n sur n »)
//   nice -n 19 node tools/sondes/route-s1.mjs --couloir 3,6,10,sans --lieu detour|dedale [--graines a-b]
//   node tools/sondes/route-s1.mjs --cout n --lieu detour|dedale [--graines a-b]
//
// --fourche, le test de fourche du plan pour un ordre (S1-20 : « l'ordre contre son absence, graines appariées, métrique du
// lieu ») : le Scripté du lieu joue la même graine sans Route (« sans »), et avec une Route à la place d'un de ses Appels, le jeton
// de cet Appel, tout le reste à l'identique (OPTIONS) :
//   Le détour : l'Appel du tic 0 vers la tache riche (F3, derrière la roche) devient une Route jusqu'à elle, par l'est (F2, puis le
//     coin de la roche) ou par l'ouest (F1, où va déjà son premier Appel, puis l'autre coin) ;
//   La lampe : l'Appel de l'étape 4 (à la première annonce d'une lampe ; politique-lampe.js), devant la vis, devient une Route au même
//     point par F2 (« est »), ou fait le tour du disque annoncé par F2 et finit derrière lui (« tour », ajoutée après la lecture de
//     « est », dont le bras arrive au bord du disque avant la lampe et brûle : rapport, § 3.2) ; si le Scripté n'a plus de jeton (il y remplace une épingle), il la lève et la Route part au jeton rendu ;
//   Le dédale : l'option `route` de son Scripté, une Route de 4 jalons au tic 0 (politique-dedale.js).
// Tant que la Route court, les Appels du Scripté à DOUBLON cellules de son dernier jalon ne se soumettent pas : son jeton y va déjà.
// Une ligne par partie : score (§ 2.1 du cahier du J2, la métrique du lieu : 1 + part du temps restant à la victoire, sinon
// l'avancement), biomasse vivante finale, ticGagne, cible (premier tic d'une seconde où F3 ou G3, le gisement du but, est tenu),
// (T2b-1b) à La lampe, but { touche : le tic où le corps relié à son cœur de départ touche le garde-manger, que la victoire demande ; tenus : les
// évaluations, après la lampe, où ce corps tient le flocon du but ; coupe : le tic où une part coupée s'est fait un second cœur } ;
// appels et commandes du joueur, route { pose, jalons, passages, fin, issue (atteinte, usee, null si elle court encore), refus }.
// jugerFourche (S1-20, « l'ordre contre son absence ») : chaque Route seule contre « sans » (paires) ; l'écart des deux moyennes de score,
// en part de la plus haute, dépasse 5 %, et aucune des deux n'est la meilleure dans plus de 70 % des graines (à score égal, la
// biomasse départage ; égales, aucune ne l'emporte). Le lieu tient (`tient`) si chaque Route mesurée tient. `ecart`, `meilleure` et `part`,
// au premier rang, réunissent toutes les options, comme tools/fourche.mjs : publiés sans verdict depuis D2 de contre-s1-2a1.md, car
// deux Routes qui perdent se partagent leurs graines et cachent que « sans » l'emporte (La lampe : part 65 % réunies, 85 % et 80 % seules).
// Sans verdict aussi : `cibles`, la médiane des tics où le gisement du but est tenu, et `cible` de chaque paire, le même jugement sur ce
// tic (le plus tôt gagne ; jamais tenu vaut la fin du lieu).
//
// --refus : n Routes au sort par graine (2 à 4 jalons, 25 à 70 cellules de l'un à l'autre) sur la partie au tic 240 ; la commande et
// l'aperçu (src/interface/route.js) disent-ils le même refus, avec son rang et sa raison ? accords (n), refusees, nommes (refusées
// dont l'événement porte un rang de 1 à 4), horsDePortee.
//
// --couloir : combien naît-il de cellules loin de la Route ? Le corps se fait deux bras (deux Appels, 900 tics), tout est levé, puis une
// Route part du premier bras et finit près du second (SCENES). Le rayon du couloir (RAYON_ROUTE au jeu) est remplacé dans le travail
// du monde ; « sans » : la carte entière, la Route attire de partout. nees : les cellules nées pendant qu'elle court ; loin : la part de
// celles qui sont à plus de LOIN_ROUTE (12) cellules de son chemin entier ; jalons : le tic (depuis la pose) de chaque passage ;
// fin : celui de sa fin (null : usée ou pas finie en 3 000 tics). « --sans-droit » : la règle d'avant la décision 199 (b), un lieu sans `appelDroit`.
//
// --cout : sur la même scène, une Route de 3 jalons, n fois chacun, en millisecondes (médiane, p95) : apercu, l'aperçu de l'écran
// (à chaque mouvement du pointeur qui change de cellule) ; jugement, celui de ses jalons par la commande ; champRoute, le champ de
// son dernier jalon (à la pose et à chaque passage) ; champAppel, celui d'un Appel au même endroit, pour comparer. intacte : l'empreinte de
// la partie n'a pas changé. Une machine partagée le dit « sous charge ».
import { readFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creerPartie, avancerPartie, evenements, soumettreJoueur, mondeDe, prendreTrame, rendreTrame, empreintePartie } from '../../src/jeu/partie.js';
import { creerDistances, PAS, LOIN } from '../../src/logique/distances.js';
import { gisementTenu } from '../../src/logique/coeur.js';
import { goal } from '../../src/logique/lieux/objectifs.js';
import { creerLecteur, EP_NUMERO, EP_TYPE, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, JE_LIBRES, TYPES_EPINGLE, VIDE } from '../../src/interface/lecteur-trame.js';
import { apercuRoute } from '../../src/interface/route.js';
import { champDeRoute } from '../../src/logique/route.js';
import { jugerJalons } from '../../src/logique/intention.js';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';
import { scoreLieu } from '../arene-j2.mjs';

/** Les options de la fourche par lieu : « sans », et les jalons d'une Route (null au dernier : la cible de l'Appel qu'elle remplace). */
export const OPTIONS = Object.freeze({
  detour: { sans: null, est: [[80, 38], [68, 64], null], ouest: [[37, 32], [45, 64], null] },
  lampe: { sans: null, est: [[74, 62], null], tour: [[74, 62], [68, 80], [57, 87]] },
  dedale: { sans: null, route: 'politique' },
});
/**
 * (T2b-1b, décision 192 c) La Route de La lampe faisait perdre le Scripté. Les variantes qui cherchent pourquoi, hors du verdict de S1-20 ; à la main :
 * --options sans,est,libre,attend,ouest. `libre` : la même Route, sans retenir les Appels du Scripté près de son bout ; `attend` : le Scripté garde
 * l'Appel qui attend devant la lampe, et la Route part quand elle s'éteint, à la place de l'Appel d'alors ; `ouest` : la Route au même endroit et au
 * même tic que « est », par le garde-manger (F6, le flocon caché que la victoire demande d'avoir touché) au lieu de F2 ; `fil` : la même, droit
 * devant, par un point du chemin que prend l'Appel.
 */
export const VARIANTES = Object.freeze({
  lampe: {
    libre: { jalons: [[74, 62], null], libre: true }, attend: { jalons: [[74, 62], null], apres: true },
    ouest: { jalons: [[46, 64], null] }, ouestLibre: { jalons: [[46, 64], null], libre: true }, fil: { jalons: [[57, 50], null] },
  },
});
const varianteDe = (lieu, option) => { const o = OPTIONS[lieu][option] !== undefined ? OPTIONS[lieu][option] : VARIANTES[lieu]?.[option]; return Array.isArray(o) ? { jalons: o } : o; };
/** Le tic où la première lampe s'éteint (3 600 + 720 : lampe.json, observateur), d'où part la Route de la variante « attend ». */
const APRES_LAMPE = 4320;
/** Le gisement du but de chaque lieu (numéro du lieu). */
const BUT = 3;
/** Un Appel du Scripté à ce nombre de cellules du dernier jalon d'une Route qui court ferait double emploi avec elle. */
export const DOUBLON = 3;
/** Part d'écart et part de victoires de S1-20 (docs/v2/s1/SPEC.md ; celles de J2-35). */
export const ECART_FOURCHE = 0.05, PART_FOURCHE = 0.7;
/** Une cellule née à plus de 12 cellules du chemin (deux fois le rayon du couloir du jeu) est loin de la Route. */
export const LOIN_ROUTE = 12;
/** Les scènes du couloir : les deux Appels des bras, puis la Route. */
export const SCENES = Object.freeze({
  detour: { bras: [[37, 32], [80, 38]], jalons: [[45, 48], [45, 66], [57, 72], [76, 60]] },
  dedale: { bras: [[76, 62], [48, 62]], jalons: [[76, 76], [62, 84], [46, 78], [40, 62]] },
});

const refusDe = ev => ev.filter(e => e.type === 'refus' && e.org === 1);
const biomasse = M => { const o = M.organismes[1]; let s = 0; for (let a = 0; a < o.n; a++) s += M.m[o.liste[a]]; return s; };

// le remplaçant d'un Appel du Scripté par la Route `jalons` (creerScripteLieu, option changer) ; `R` : ce qu'il en a fait. `libre`, `apres` : VARIANTES
function remplacant(lieu, { jalons, libre = false, apres = false }, R) {
  let attente = null;
  const pres = (c, j) => c.type === 'appeler' && Math.max(Math.abs(c.x - j[0]), Math.abs(c.y - j[1])) <= DOUBLON;
  return (commandes, vue, tic) => {
    const E = vue.epingles; let court = false;
    for (let p = 0; p < EP_LIGNES; p++) if (E[p * EP_LARGEUR + EP_NUMERO] !== VIDE && E[p * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.route) court = true;
    let sortie = commandes;
    if (R.jalons === null) {
      // l'Appel à remplacer : au Détour, le second Appel du tic 0 ; à La lampe, celui qui suit la Garde de l'étape 4
      const appels = commandes.filter(c => c.type === 'appeler' || c.type === 'remplacer');
      const garde = commandes.findIndex(c => c.type === 'regler' && c.parametre === 'garde');
      const c = apres ? (tic + 1 >= APRES_LAMPE ? appels.find(k => k.typeAppel === 'etendue') : undefined) : lieu === 'detour' ? (tic === 0 ? appels[1] : undefined) : garde < 0 ? undefined : commandes.slice(garde).find(k => appels.includes(k));
      if (c === undefined) return commandes;
      R.jalons = jalons.map(j => j ?? [c.x, c.y]);
      const ordre = { type: 'appeler', ordre: 'route', x: R.jalons[0][0], y: R.jalons[0][1], jalons: R.jalons };
      if (c.type === 'appeler') { R.pose = tic; return commandes.map(k => (k === c ? ordre : k)); }
      attente = ordre; sortie = commandes.map(k => (k === c ? { type: 'rappeler', epingle: c.epingle } : k));
    } else if (attente !== null && vue.jetons[JE_LIBRES] > 0) { sortie = [attente, ...commandes]; attente = null; R.pose = tic; court = true; }
    const dernier = R.jalons[R.jalons.length - 1];
    return !libre && (court || attente !== null) ? sortie.filter(c => c.ordre === 'route' || !pres(c, dernier)) : sortie;
  };
}

/** Une partie de la fourche (voir l'en-tête). */
export function jouerFourche({ lieu, graine, option, duree = null }) {
  if (!Object.hasOwn(OPTIONS, lieu)) throw new RangeError(`route-s1 : lieu ${lieu} (${Object.keys(OPTIONS).join(', ')})`);
  if (varianteDe(lieu, option) === undefined) throw new RangeError(`route-s1 : option ${option} (${Object.keys(OPTIONS[lieu]).join(', ')})`);
  const t0 = performance.now(), V = varianteDe(lieu, option), jalons = V === null || V === 'politique' ? V : V.jalons, source = lireLieu(lieu);
  const R = { pose: null, jalons: null, passages: [], fin: null, issue: null, refus: 0 }, options = {};
  if (jalons === 'politique') options.route = true; else if (jalons !== null) options.changer = remplacant(lieu, V, R);
  let cible = null, numero = -1, jalon = 0;
  const { objectif } = source, but = { touche: null, tenus: 0, coupe: null };   // (T2b-1b) ce que l'objectif a compté (regle.js, evaluer) : voir l'en-tête
  const r = jouerScripte(lieu, { graine, options, duree: duree ?? source.fin + 10, suivre(P, ev, t) {
    const M = mondeDe(P), org = M.organismes[1], T = org.etat.intentions.find(e => e.type === TYPES_EPINGLE.route);
    if (cible === null && M.tic % 10 === 0 && org.n > 0 && gisementTenu(M, org, BUT + 1)) cible = M.tic;
    if (lieu === 'lampe' && t % 10 === 0 && t > 0 && M.travail.lieuCompte) {
      const { lieuCompte, lieuTenu } = M.travail;
      if (but.touche === null && lieuCompte[objectif.toucher + 1] > 0) but.touche = t;
      if (t >= objectif.apres && lieuTenu[objectif.gisement + 1] !== 0) but.tenus++;
      if (but.coupe === null && org.etat.coeurs.length > 1) but.coupe = t;
    }
    if (T !== undefined && numero < 0) { numero = T.n; jalon = T.jalon; if (R.jalons === null) { R.pose = 0; R.jalons = Array.from({ length: T.jalons.length / 2 - 1 }, (_, k) => T.jalons.slice(2 * k + 2, 2 * k + 4)); } }
    else if (T !== undefined && T.jalon > jalon) { for (; jalon < T.jalon; jalon++) R.passages.push(t); }
    if (numero >= 0 && R.fin === null) for (const e of ev) if (e.org === 1 && e.epingle === numero && (e.type === 'intentionAtteinte' || e.type === 'epingleUsee')) { R.fin = t; R.issue = e.type === 'epingleUsee' ? 'usee' : 'atteinte'; }
    if (R.pose !== null) R.refus += refusDe(ev).filter(e => e.rang !== undefined).length;
  } });
  const commandes = r.journal.filter(j => j.commande.org === undefined || j.commande.org === 1), avancement = goal(r.monde, 1).avancement;
  return {
    critere: 'S1-20', lieu, graine, option, issue: r.issue.etat, ticGagne: r.ticGagne, score: +scoreLieu({ gagne: r.ticGagne !== null, ticGagne: r.ticGagne, fin: source.fin, avancement }).toFixed(4),
    biomasse: +biomasse(r.monde).toFixed(3), cible, appels: commandes.filter(j => j.commande.type === 'appeler' || j.commande.type === 'remplacer').length, commandes: commandes.length,
    ...(lieu === 'lampe' ? { but } : {}), route: jalons === null ? null : R, secondes: +((performance.now() - t0) / 1000).toFixed(1),
  };
}

const moyenne = v => v.reduce((a, b) => a + b, 0) / v.length;
const mediane = v => { const s = v.map(x => x ?? Infinity).sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

/** Deux options face à face sur les mêmes graines ; `valeur` d'une ligne, la plus haute gagne, `departage` à égalité (voir l'en-tête). */
function comparer(A, B, valeur, departage = () => 0) {
  const meilleure = { sans: 0, route: 0 };
  A.forEach((a, g) => { const d = valeur(B[g]) - valeur(a) || departage(B[g]) - departage(a); if (d > 0) meilleure.route++; else if (d < 0) meilleure.sans++; });
  const m = [A, B].map(L => Math.abs(moyenne(L.map(valeur)))), haut = Math.max(...m), ecart = haut > 0 ? (haut - Math.min(...m)) / haut : 0, part = Math.max(meilleure.sans, meilleure.route) / A.length;
  return { ecart: +ecart.toFixed(4), meilleure, part: +part.toFixed(3), tient: ecart > ECART_FOURCHE && part <= PART_FOURCHE };
}

/** S1-20 sur les lignes d'un lieu (voir l'en-tête) ; RangeError si une graine manque à une option ou y est deux fois. */
export function jugerFourche(lignes) {
  const options = [...new Set(lignes.map(l => l.option))], graines = [...new Set(lignes.map(l => l.graine))].sort((a, b) => a - b);
  const de = (o, g) => { const l = lignes.filter(x => x.option === o && x.graine === g); if (l.length !== 1) throw new RangeError(`route-s1 : option ${o}, graine ${g} : ${l.length} lignes`); return l[0]; };
  const meilleure = Object.fromEntries(options.map(o => [o, 0]));
  let egales = 0;
  for (const g of graines) {
    const L = options.map(o => de(o, g)).sort((a, b) => b.score - a.score || b.biomasse - a.biomasse);
    if (L.length > 1 && L[0].score === L[1].score && L[0].biomasse === L[1].biomasse) egales++; else meilleure[L[0].option]++;
  }
  const scores = Object.fromEntries(options.map(o => [o, moyenne(graines.map(g => de(o, g).score))])), v = Object.values(scores), haut = Math.max(...v), ecart = haut > 0 ? (haut - Math.min(...v)) / haut : 0;
  const part = Math.max(...Object.values(meilleure)) / graines.length;
  // (D2 de contre-s1-2a1.md) chaque Route seule contre « sans »
  const { fin } = lireLieu(lignes[0].lieu), L = o => graines.map(g => de(o, g)), routes = options.includes('sans') ? options.filter(o => o !== 'sans') : [];
  const paires = Object.fromEntries(routes.map(o => {
    const { tient: _, ...cible } = comparer(L('sans'), L(o), l => -(l.cible ?? fin));
    return [o, { ...comparer(L('sans'), L(o), l => l.score, l => l.biomasse), cible }];
  }));
  return {
    lieu: lignes[0].lieu, graines: graines.length, scores: Object.fromEntries(options.map(o => [o, +scores[o].toFixed(4)])), ecart: +ecart.toFixed(4), meilleure, egales, part: +part.toFixed(3),
    victoires: Object.fromEntries(options.map(o => [o, graines.filter(g => de(o, g).ticGagne != null).length])), cibles: Object.fromEntries(options.map(o => [o, mediane(graines.map(g => de(o, g).cible))])),
    biomasses: Object.fromEntries(options.map(o => [o, +moyenne(graines.map(g => de(o, g).biomasse)).toFixed(1)])), paires, tient: routes.length > 0 && routes.every(o => paires[o].tient),
  };
}

/** --refus : n Routes au sort sur la partie du lieu (graine, tic 240) ; { accords, refusees, nommes, horsDePortee }. */
export function releverRefus({ lieu, graine, n }) {
  const P = creerPartie(lireLieu(lieu), { graine }), M = mondeDe(P), org = M.organismes[1], r = { critere: 'S1-17', lieu, graine, routes: n, accords: 0, refusees: 0, nommes: 0, horsDePortee: 0, dansUnMur: 0 };
  avancerPartie(P, 240); evenements(P);
  const lecteur = creerLecteur(); let a = 1000 * graine + 7;
  const hasard = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  for (let k = 0; k < n; k++) {
    const jalons = []; let x = org.liste[0] % M.L, y = Math.floor(org.liste[0] / M.L);
    for (let q = 0, nb = 2 + Math.floor(3 * hasard()); q < nb; q++) { const d = 25 + 45 * hasard(), w = 2 * Math.PI * hasard(); x = Math.max(0, Math.min(M.L - 1, Math.round(x + d * Math.cos(w)))); y = Math.max(0, Math.min(M.H - 1, Math.round(y + d * Math.sin(w)))); jalons.push([x, y]); }
    const trame = prendreTrame(P), v = apercuRoute(lecteur.lire(trame.buffer), jalons), n0 = org.etat.numeroIntention;
    rendreTrame(P, trame.buffer);
    soumettreJoueur(P, { type: 'appeler', ordre: 'route', jalons }); avancerPartie(P, 1);
    const dit = refusDe(evenements(P))[0] ?? null;
    if (dit === null ? v.refus === null : v.refus !== null && v.refus.rang === dit.rang && v.refus.code === dit.code) r.accords++;
    if (dit !== null) { r.refusees++; if (dit.rang >= 1 && dit.rang <= 4) r.nommes++; if (dit.code === 33) r.horsDePortee++; else r.dansUnMur++; }
    // (une Route posée est levée, et son jeton rendu : 70 tics)
    if (org.etat.numeroIntention > n0) { soumettreJoueur(P, { type: 'rappeler', tout: true }); avancerPartie(P, 70); evenements(P); }
  }
  return r;
}

/** --couloir : la scène du lieu sous le rayon donné (null : sans couloir). */
export function mesurerCouloir({ lieu, graine, rayon, duree = 3000, droit = true }) {
  if (!Object.hasOwn(SCENES, lieu)) throw new RangeError(`route-s1 : --couloir au lieu ${lieu} (${Object.keys(SCENES).join(', ')})`);
  const source = lireLieu(lieu); if (!droit) delete source.appelDroit;
  const { bras, jalons } = SCENES[lieu], P = creerPartie(source, { graine }), M = mondeDe(P), org = M.organismes[1], L = M.L;
  for (const [x, y] of bras) soumettreJoueur(P, { type: 'appeler', x, y });
  avancerPartie(P, 900); soumettreJoueur(P, { type: 'rappeler', tout: true }); avancerPartie(P, 70); evenements(P);
  M.travail.rayonRoute = rayon ?? M.N;
  const t0 = M.tic; soumettreJoueur(P, { type: 'appeler', ordre: 'route', jalons }); avancerPartie(P, 1);
  const T = org.etat.intentions.find(e => e.type === TYPES_EPINGLE.route), refus = refusDe(evenements(P));
  if (T === undefined) throw new RangeError(`route-s1 : ${lieu}, graine ${graine} : la Route n'est pas posée (${JSON.stringify(refus)})`);
  // la distance de chaque cellule au chemin entier de la Route, celui de l'aperçu
  const origine = [T.jalons[0], T.jalons[1]], chemin = [];
  const calc = creerDistances(M.L, M.H), c = new Int32Array(M.N);
  const points = [origine, ...jalons].map(([x, y]) => y * L + x);
  for (let k = 1; k < points.length; k++) {
    c[0] = points[k]; calc.calculer(M.mur, c, 1, LOIN - 1);
    for (let i = points[k - 1]; ;) { chemin.push(i); if (calc.dist[i] === 0) break; let s = -1; for (let d = 0; d < 8; d++) { const j = i + M.voisin[d]; if (M.mur[j] === 0 && calc.dist[j] < calc.dist[i] && (s < 0 || calc.dist[j] < calc.dist[s])) s = j; } i = s; }
  }
  for (let k = 0; k < chemin.length; k++) c[k] = chemin[k];
  calc.calculer(M.mur, c, chemin.length, LOIN - 1);
  const ecart = Float64Array.from(calc.dist, d => d / PAS), avant = Uint8Array.from(M.proprio, p => (p === 1 ? 1 : 0)), passages = [];
  let nees = 0, loin = 0, fin = null, usee = false, jalon = T.jalon;
  for (let t = 1; t < duree && fin === null && !usee; t++) {
    avancerPartie(P, 1);
    for (const e of evenements(P)) if (e.org === 1 && e.epingle === T.n) { if (e.type === 'intentionAtteinte') fin = M.tic - t0; if (e.type === 'epingleUsee') usee = true; }
    for (; jalon < T.jalon; jalon++) passages.push(M.tic - t0);
    for (let i = 0; i < M.N; i++) { const p = M.proprio[i] === 1 ? 1 : 0; if (p && !avant[i]) { nees++; if (ecart[i] > LOIN_ROUTE) loin++; } avant[i] = p; }
  }
  if (fin !== null) passages.push(fin);
  return { couloir: true, lieu, graine, rayon, nees, loin: nees ? +(loin / nees).toFixed(4) : 0, jalons: passages, fin, usee, cellules: org.n };
}

/** --cout : { apercu, jugement, champRoute, champAppel }, chacun { mediane, p95 } en ms sur `n` appels, après autant pour chauffer. */
export function mesurerCout({ lieu, graine, n }) {
  if (!Object.hasOwn(SCENES, lieu)) throw new RangeError(`route-s1 : --cout au lieu ${lieu} (${Object.keys(SCENES).join(', ')})`);
  if (!(Number.isInteger(n) && n >= 1)) throw new RangeError('route-s1 : --cout n, un entier ≥ 1');
  const { bras } = SCENES[lieu], jalons = SCENES[lieu].jalons.slice(0, 3), P = creerPartie(lireLieu(lieu), { graine }), M = mondeDe(P), org = M.organismes[1];
  for (const [x, y] of bras) soumettreJoueur(P, { type: 'appeler', x, y });
  avancerPartie(P, 900); evenements(P);
  const trame = prendreTrame(P), vue = creerLecteur().lire(trame.buffer), avant = empreintePartie(P), juge = jugerJalons(M, org, jalons);
  if (juge.raison !== null || apercuRoute(vue, jalons).refus !== null) throw new RangeError(`route-s1 : ${lieu}, graine ${graine} : la Route du coût est refusée (${juge.raison})`);
  const J = juge.jalons, nb = J.length / 2 - 1, t = { type: TYPES_EPINGLE.route, x: J[2 * nb], y: J[2 * nb + 1], jalon: nb, jalons: J };
  const portee = org.P.porteeIntention, bornes = Float64Array.of(Math.ceil(portee * PAS), Math.ceil(2 * portee * PAS)), c = M.travail.cibles, facteur = M.bruitLongueur > 0 ? M.facteurLongueur : null;
  const chrono = f => {
    const d = [];
    for (let k = 0; k < 2 * n; k++) { const t0 = performance.now(); f(); if (k >= n) d.push(performance.now() - t0); }
    d.sort((a, b) => a - b);
    return { mediane: +d[n >> 1].toFixed(4), p95: +d[Math.min(n - 1, Math.floor(0.95 * n))].toFixed(4) };
  };
  const r = {
    cout: true, lieu, graine, fois: n, jalons: nb, cellules: org.n,
    apercu: chrono(() => apercuRoute(vue, jalons)), jugement: chrono(() => jugerJalons(M, org, jalons)),
    champRoute: chrono(() => champDeRoute(M, t, bornes)), champAppel: chrono(() => { c[0] = t.y * M.L + t.x; M.travail.distances.calculer(M.mur, c, 1, bornes[1], facteur); }),
  };
  rendreTrame(P, trame.buffer);
  return { ...r, intacte: empreintePartie(P) === avant };
}

function principal(args) {
  const val = (n, d = null) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; }, lieu = val('--lieu'), [a, b] = val('--graines', args.includes('--fourche') ? '1-20' : '1-5').split('-').map(Number);
  const sortie = val('--sortie'), dire = l => { if (sortie !== null) appendFileSync(sortie, JSON.stringify(l) + '\n'); console.log(JSON.stringify(l)); };
  if (args.includes('--agreger')) {
    const L = args.slice(args.indexOf('--agreger') + 1).filter(f => !f.startsWith('--')).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(x => x.trim()).map(x => JSON.parse(x))).filter(l => l.critere === 'S1-20' && !l.resume);
    const V = [...new Set(L.map(l => l.lieu))].map(n => jugerFourche(L.filter(l => l.lieu === n)));
    for (const v of V) console.log(JSON.stringify(v));
    return V.length > 0 && V.every(v => v.tient) ? 0 : 1;
  }
  if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a)) throw new RangeError('route-s1 : --graines a-b');
  if (args.includes('--fourche')) {
    if (!Object.hasOwn(OPTIONS, lieu)) throw new RangeError(`route-s1 : lieu ${lieu} (${Object.keys(OPTIONS).join(', ')})`);
    const options = val('--options', Object.keys(OPTIONS[lieu]).join(',')).split(','), L = [], duree = val('--duree');
    for (let g = a; g <= b; g++) for (const option of options) { const l = jouerFourche({ lieu, graine: g, option, duree: duree === null ? null : Number(duree) }); L.push(l); dire(l); }
    console.log(JSON.stringify({ resume: true, critere: 'S1-20', ...jugerFourche(L) }));
    return 0;
  }
  if (args.includes('--refus')) {
    if (!Object.hasOwn(OPTIONS, lieu)) throw new RangeError(`route-s1 : lieu ${lieu}`);
    let faux = 0;
    for (let g = a; g <= b; g++) { const r = releverRefus({ lieu, graine: g, n: Number(val('--refus')) }); if (r.accords !== r.routes || r.nommes !== r.refusees) faux++; dire(r); }
    return faux === 0 ? 0 : 1;
  }
  if (args.includes('--couloir')) {
    for (let g = a; g <= b; g++) for (const r of val('--couloir').split(',')) dire(mesurerCouloir({ lieu, graine: g, rayon: r === 'sans' ? null : Number(r), droit: !args.includes('--sans-droit') }));
    return 0;
  }
  if (args.includes('--cout')) {
    for (let g = a; g <= b; g++) dire(mesurerCout({ lieu, graine: g, n: Number(val('--cout')) }));
    return 0;
  }
  throw new RangeError('usage : node tools/sondes/route-s1.mjs --fourche | --agreger | --refus n | --couloir r,… | --cout n (voir l\'en-tête)');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = principal(process.argv.slice(2)); } catch (e) { if (!(e instanceof RangeError)) throw e; console.error(e.message); process.exitCode = 2; }
}
