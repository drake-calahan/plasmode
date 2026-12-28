// PLASMODE v2 — ce que l'écran dit d'une partie entière, sans navigateur (sprint S1, lot S1-1d ; docs/v2/s1/SPEC.md § 5, S1-03,
// S1-06 et S1-07). La partie est jouée par le Scripté du lieu (tools/automates/scriptes.mjs), ou laissée seule ; à chaque
// trame, les modules mêmes de la page (lecteur-trame, ressenti, carnet et ses annonces, rencontres, hud, carte de fin) sont
// nourris comme dans src/jeu/principal.js, et la sonde relève :
// - S1-07 : tous les textes rendus (bandeau, panneaux, feuilles ouvertes une à une toutes les 5 s, bulles, carnet, ressenti,
//   carte de fin) et ceux qui portent un mot interdit ;
// - S1-06 (Carmin) : à chaque fin de pouls, le P stocké au bandeau, au panneau Objectif et au champ 49, la perte affichée ;
//   à la fin, celui de la carte ;
// - S1-03 : chaque coup subi (`cause`), son tic, le tic où son lieu est à l'écran et celui où sa cause est écrite. Une part déliée de moins de cinq
//   cellules n'en est pas un (décision 190 e : l'écran ne dit rien d'elle) ; la sonde les compte à part, `petits`.
//
// Usage : node tools/sondes/ecran-s1.mjs [--lieux a,b] [--graines 1-3] [--joueur scripte|seul] [--duree 7220] [--json]
//   Une ligne par partie. Code 1 si un mot interdit, un écart de P ou un coup sans cause ; 2 pour un usage refusé.
import { fileURLToPath } from 'node:url';
import { realpathSync } from 'node:fs';
import * as F from '../../src/interface/lecteur-trame.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerRessenti, ROMPU_MIN } from '../../src/interface/ressenti.js';
import { corpsMarque } from '../../src/interface/route.js';
import { creerCarnet, creerCarnetActe1, creerCarnetActe2, avecAnnonces } from '../../src/interface/carnet.js';
import { creerRencontres } from '../../src/interface/rencontres.js';
import { modeleHud, disposition, feuilleDe } from '../../src/interface/hud.js';
import { creerCamera, redimensionner } from '../../src/interface/camera.js';
import { creerSuiviAzur, suivreAzur, coeursVivants, marquesDe } from '../../src/interface/vue-ecran.js';
import { carteFinLieuModele } from '../../src/interface/ecran-j2.js';
import { ecranDuLieu } from '../../src/jeu/page.js';
import { LIEUX_CAMPAGNE } from '../../src/jeu/campagne.js';
import { CAMPAGNE } from '../../src/interface/textes/campagne.js';
import { prendreTrame, rendreTrame, republierTrame } from '../../src/jeu/partie.js';
import { jouerScripte, SCRIPTES, lireLieu } from '../automates/scriptes.mjs';

/** Les mots interdits du critère S1-07, chacun avec le nom du cahier. */
export const INTERDITS = Object.freeze([
  ['Fin datée', /Fin datée/], ['Vigilance n/m', /Vigilance \d+\/\d+/], ['lysat', /lysat/i], ['ronde sans « sur 4 »', /\brondes?\b(?! \d sur 4)/i],
  ['Voracité', /Voracité/], ['U −', /\bU [−-]/], ['addition sans mots', /^[+−±] ?\d+( (= )?[+−±] ?\d+)+$/],
]);
/** (Décision 258 a) Dans un lieu dont la rivale n'est pas Azur, un signe ou une phrase écrits pour elle ne portent pas son nom. */
export const SANS_AZUR = ['Azur hors de ses lieux', /Azur/];
/** Le délai du critère S1-03, en tics. */
export const DELAI = 10;
/** Les genres de coup que la sonde relève (S1-03) : le numéro est celui de ressenti.md § 2.1. */
export const COUPS = Object.freeze({ delie: 1, scalpel: 2, azur: 3, tenue: 5, pourri: 6, raid: 7, relais: 8, fin: 9, sort: 10 });

/** (Décision 190 e) Les cellules vivantes de la plus grande part du joueur qu'aucun de ses cœurs ne tient, par les huit pas (deux parts qui ne se touchent que d'un coin en font une). */
export function plusGrandePart(vue) {
  const { W, H, N, proprio } = vue, vu = Uint8Array.from(corpsMarque(vue)); let mieux = 0;
  for (let i = 0; i < N; i++) {
    if (proprio[i] !== F.JOUEUR || vu[i] !== 0) continue;
    const l = [i]; vu[i] = 1;
    for (const c of l) for (let y = Math.max(0, Math.floor(c / W) - 1); y <= Math.min(H - 1, Math.floor(c / W) + 1); y++) for (let x = Math.max(0, c % W - 1); x <= Math.min(W - 1, c % W + 1); x++) { const j = y * W + x; if (proprio[j] === F.JOUEUR && vu[j] === 0) { vu[j] = 1; l.push(j); } }
    mieux = Math.max(mieux, l.length);
  }
  return mieux;
}

// les textes d'un modèle rendu, sans ses codes (id, genre, clé…)
const SANS_TEXTE = new Set(['id', 'cle', 'genre', 'lieu', 'nom', 'etat', 'ton', 'cause', 'voix', 'place', 'ancre', 'role']);
export function textesDe(v, prendre, n = 0) {
  if (typeof v === 'string') { if (v !== '') prendre(v); } else if (v && typeof v === 'object' && !ArrayBuffer.isView(v) && n < 8) for (const c in v) if (!SANS_TEXTE.has(c)) textesDe(v[c], prendre, n + 1);
}

// les feuilles qu'un joueur peut ouvrir sur cette trame : une par chose vue
function feuillesDe(vue) {
  const l = [{ genre: 'bilan' }, { genre: 'observateur' }, { genre: 'objectif' }], L = vue.W;
  for (let r = 0; r < F.EP_LIGNES; r++) { const n = vue.epingles[r * F.EP_LARGEUR + F.EP_NUMERO]; if (n !== F.VIDE) l.push({ genre: 'epingle', numero: n }); }
  for (let r = 0; r < F.CO_LIGNES; r++) if (vue.coeurs[r * F.CO_LARGEUR + F.CO_X] >= 0) l.push({ genre: 'coeur', rang: r });
  for (let r = 0; r < F.ST_LIGNES; r++) { const b = r * F.ST_LARGEUR; if (vue.structures[b + F.ST_NUMERO] > 0) l.push({ genre: 'structure', numero: vue.structures[b + F.ST_NUMERO], t: vue.structures[b + F.ST_TYPE] & 15 }); }
  for (let r = 0; r < F.GI_LIGNES; r++) { const b = r * F.GI_LARGEUR; if (vue.gisements[b + F.GI_NUMERO] >= 0) l.push({ genre: 'gisement', rang: r, numero: vue.gisements[b + F.GI_NUMERO], x: vue.gisements[b + F.GI_X], y: vue.gisements[b + F.GI_Y] }); }
  for (let org = 2; org <= 4; org++) { const i = vue.proprio.indexOf(org); if (i >= 0) l.push({ genre: 'rivale', org, x: i % L, y: (i - i % L) / L }); }
  for (let r = 0; r < F.SG_LIGNES; r++) { const b = r * F.SG_LARGEUR; if (vue.sitesOrgane && vue.sitesOrgane[b] > 0) l.push({ genre: vue.sitesOrgane[b + F.SG_ETAT] <= F.ETATS_SITE.mur ? 'site' : 'organe', rang: r, x: vue.sitesOrgane[b + F.SG_X], y: vue.sitesOrgane[b + F.SG_Y] }); }
  return l;
}

/** Joue `lieu` et rend le relevé de la partie (voir l'en-tête). */
export function jouerEcran(lieu, { graine = 1, joueur = 'scripte', duree = 7220, feuilles = 50, largeur = 1400, hauteur = 966 } = {}) {
  const donnees = lireLieu(lieu), rang = LIEUX_CAMPAGNE.indexOf(lieu), acteII = CAMPAGNE[rang].acte === 2, notions = donnees.notions ?? [], actes = donnees.actes;
  const lieuEcran = ecranDuLieu(donnees), lecteur = creerLecteur(), ressenti = creerRessenti(lieuEcran), suivi = creerSuiviAzur();
  const ctx = { notions }, base = rang > 0 ? (acteII ? creerCarnetActe2 : creerCarnetActe1)({ lieu }) : creerCarnet({ memoire: null });
  const carnet = avecAnnonces(base), rencontres = creerRencontres({ vues: 0, lieu, notions });
  const camera = creerCamera({ largeur: donnees.largeur ?? 104, hauteur: donnees.hauteur ?? 104, j2: true }), d = disposition(largeur, hauteur, { j2: true, u1: true, portraitU1: true });
  redimensionner(camera, largeur, hauteur);
  const releve = { lieu, graine, joueur, trames: 0, textes: 0, interdits: [], stock: { pouls: 0, egaux: 0, pertes: 0, pertesDites: 0, carte: null }, coups: [], petits: [] };
  const textes = new Set(), sortie = {}, enAttente = [];
  let avant = { delie: 0, vue: null }, derniere = null, pic = 0, prelevements = new Set();
  let courante = {};
  const prendre = t => textes.add(t);
  const coup = (genre, tic, lieuVu, causeVue) => enAttente.push({ genre, tic, lieu: lieuVu() ? tic : null, cause: causeVue() ? tic : null, lieuVu, causeVue });
  function suivre(P, ev) {
    const prise = prendreTrame(P);
    if (prise === null) return;
    const vue = lecteur.lire(prise.buffer), tic = vue.tic, temps = tic / 10;
    suivreAzur(vue, suivi);
    if (rang > 0) carnet.trame(vue, temps, ctx); else carnet.trame(vue, temps, { lentille: 0 });
    ressenti.trame(vue);
    for (const a of ressenti.annonces()) carnet.annoncer(a, temps);
    rencontres.trame(vue, temps, {}, ressenti.modele.arrets); rencontres.avancer(temps);
    const ligne = carnet.ligne(), bulle = rencontres.bulle();
    const m = modeleHud({ vue, etat: {}, ligne, temps, camera, disposition: d, notions, actes, lieuEcran, bulle, sorts: ressenti.modele.sorts, venues: ressenti.modele.venues }, sortie);
    releve.trames++; pic = Math.max(pic, vue.proprio.reduce((s, x) => s + (x === F.JOUEUR ? 1 : 0), 0));
    const R = ressenti.modele, dites = [...ressenti.annonces().map(a => a.texte)];
    const menace = m.menace, ici = t => R.ruptures.some(c => c.t0 >= t - DELAI);

    // S1-07
    // l'addition du bandeau n'est pas rendue quand le panneau Économie la dit (paysage)
    const cachee = d.panneaux && !d.portrait ? m.bandeau.addition : null;
    if (cachee !== null) m.bandeau.addition = '';
    textesDe(m, prendre); if (cachee !== null) m.bandeau.addition = cachee;
    textesDe(R, prendre); textesDe(dites, prendre); if (ligne) prendre(ligne.texte); if (bulle) textesDe(bulle, prendre);
    if (tic % feuilles === feuilles - 1) for (const f of feuillesDe(vue)) textesDe(feuilleDe(vue, f, { notions, actes, u1: true }), prendre);

    // S1-06
    if (lieuEcran.objectif && tic % 60 === 59) {
      const E = m.bandeau.economie, G = vue.budget, p = Math.floor(G[F.BP_STOCK_P]), q = lieuEcran.objectif.quantite, S = releve.stock;
      S.pouls++;
      const dit = d.portrait ? m.bandeau.acte2.stock : null;
      if ((dit !== null ? dit.texte : E.stockP) === `P stocké ${p}` && (m.bandeau.panneau.etape === `Manque ${q - p} P` || (p >= q && m.bandeau.panneau.etape === 'Stock tenu'))) S.egaux++;
      if (G[F.BP_POURRI_P] > 0) { S.pertes++; if ((dit !== null ? dit.pourri : E.pourri) !== null) S.pertesDites++; }
    }

    courante = {
      menace, dites, annonce: false, sort: false, raid: false, azur: (courante.azur ?? false) || dites.some(t => /Azur est morte ici/.test(t)),
    };
    for (let r = 0; r < F.AN_LIGNES; r++) { const b = r * F.AN_LARGEUR; if (vue.annonces[b + F.AN_GENRE] === F.GENRES_ANNONCE.prelevement && vue.annonces[b + F.AN_C0] >= 0) courante.annonce = true; }
    for (let r = 0; r < F.IA_LIGNES; r++) { const b = r * F.IA_LARGEUR, g = vue.intentionsAutres[b + 1]; if (vue.intentionsAutres[b] !== F.VIDE && vue.intentionsAutres[b + 2] >= 0) { if (g === F.GENRES_INTENTION.sort) courante.sort = true; if (g === F.GENRES_INTENTION.raid) courante.raid = true; } }
    // S1-03 : les coups de cette trame, puis ceux qui attendent leur lieu ou leur cause
    const etiquette = t => R.ruptures.some(c => c.t0 >= t - DELAI && c.texte !== 'Rompu ici');
    if (vue.delieN > 0 && avant.delie === 0) {
      const cellules = plusGrandePart(vue);
      if (cellules >= ROMPU_MIN) coup('delie', tic, () => ici(tic), () => etiquette(tic)); else releve.petits.push({ tic, cellules });
    }
    for (const e of ev) {
      if (e.type === 'annonce' && e.genre === F.GENRES_ANNONCE.prelevement) { prelevements.add(e.tEffet); coup('scalpel', tic, () => courante.annonce, () => /^Scalpel dans /.test(courante.menace?.titre ?? '')); }
      if (e.type === 'coeurSuccede' && (e.org ?? 1) === F.JOUEUR) coup('relais', tic, () => R.ruptures.some(c => c.texte === 'Ton cœur est mort ici' && c.t0 >= tic - DELAI), () => courante.dites.some(t => /prend le relais/.test(t)));
      if (e.type === 'sortAnnonce' && e.acte === 'devorer' && e.cible === F.JOUEUR) coup('sort', tic, () => courante.sort, () => /va dévorer ton cœur/.test(courante.menace?.titre ?? ''));
      if (e.type === 'raidAnnonce') coup('raid', tic, () => courante.raid, () => /^Raid/.test(courante.menace?.titre ?? ''));
      if (e.type === 'organismeMort' && e.org === suivi.org && suivi.choix === 'aucune') coup('azur', tic, () => R.ruptures.some(c => /morte ici/.test(c.texte)), () => courante.azur);
    }
    for (let k = enAttente.length - 1; k >= 0; k--) {
      const c = enAttente[k];
      if (c.lieu === null && c.lieuVu()) c.lieu = tic;
      if (c.cause === null && c.causeVue()) c.cause = tic;
      if ((c.lieu !== null && c.cause !== null) || tic - c.tic > DELAI) { enAttente.splice(k, 1); releve.coups.push({ genre: c.genre, tic: c.tic, lieu: c.lieu, cause: c.cause }); }
    }
    avant = { delie: vue.delieN };
    derniere = { stockP: vue.budget[F.BP_STOCK_P], bandeau: m.bandeau.economie?.stockP ?? null, profil: marquesDe(vue).profil, coeurs: coeursVivants(vue) };
    rendreTrame(P, prise.buffer);
    if (joueur === 'scripte') republierTrame(P);   // la trame que le Scripté lit après nous
  }
  const partie = jouerScripte(lieu, { graine, duree, suivre });
  for (const c of enAttente) releve.coups.push({ genre: c.genre, tic: c.tic, lieu: c.lieu, cause: c.cause });
  releve.coups.sort((a, b) => a.tic - b.tic);
  // la carte de fin, comme finJ2 de principal.js
  const issue = partie.issue;
  releve.issue = { etat: issue.etat, cause: issue.cause ?? null, tic: issue.tic };
  if (issue.etat !== 'enCours') {
    const c = carteFinLieuModele({ rang, cause: issue.etat === 'gagne' ? 'objectif' : issue.cause, tic: issue.tic, pic, choix: suivi.choix, marques: ressenti.modele.marques, profil: derniere.profil, coeurs: derniere.coeurs, stockP: lieuEcran.objectif ? derniere.stockP : undefined });
    textesDe(c, prendre); releve.carte = c;
    if (lieuEcran.objectif) releve.stock.carte = c.lignes.some(l => l.startsWith(`${derniere.bandeau} sur `));
    releve.coups.push({ genre: 'fin', tic: issue.tic, lieu: issue.tic, cause: c.lignes.length > 3 && c.titre !== 'Fin datée' ? issue.tic : null });
  }
  releve.textes = textes.size;
  const defendus = donnees.rivales?.some(r => (r.souche ?? r) === 'azur' || r.souche === F.SOUCHE_AZUR) ?? false ? INTERDITS : acteII ? [...INTERDITS, SANS_AZUR] : INTERDITS;
  for (const t of textes) for (const [nom, re] of defendus) if (re.test(t)) releve.interdits.push({ mot: nom, texte: t });
  Object.defineProperty(releve, 'tous', { value: textes, enumerable: false });
  return releve;
}
/** Les coups d'un relevé sans lieu ou sans cause dans le délai. */
export const coupsMuets = r => r.coups.filter(c => c.lieu === null || c.cause === null || c.lieu - c.tic > DELAI || c.cause - c.tic > DELAI);

function options(args) {
  const o = { lieux: [...SCRIPTES], graines: [1, 1], joueur: 'scripte', duree: 7220, json: false };
  for (let k = 0; k < args.length; k++) {
    const a = args[k], v = args[k + 1];
    if (a === '--json') o.json = true;
    else if (v === undefined) return null;
    else if (a === '--lieux') { o.lieux = v.split(','); k++; } else if (a === '--joueur') { o.joueur = v; k++; } else if (a === '--duree') { o.duree = Number(v); k++; } else if (a === '--graines') { const m = /^(\d+)-(\d+)$/.exec(v); if (!m) return null; o.graines = [Number(m[1]), Number(m[2])]; k++; } else return null;
  }
  return o.lieux.every(l => SCRIPTES.includes(l)) && ['scripte', 'seul'].includes(o.joueur) && Number.isInteger(o.duree) && o.duree > 0 && o.graines[0] >= 1 && o.graines[1] >= o.graines[0] ? o : null;
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const o = options(process.argv.slice(2));
  if (o === null) { console.error('usage : node tools/sondes/ecran-s1.mjs [--lieux a,b] [--graines 1-3] [--joueur scripte|seul] [--duree n] [--json]'); process.exit(2); }
  let mauvais = 0;
  for (const lieu of o.lieux) for (let g = o.graines[0]; g <= o.graines[1]; g++) {
    const r = jouerEcran(lieu, { graine: g, joueur: o.joueur, duree: o.duree }), muets = coupsMuets(r), S = r.stock;
    if (r.interdits.length > 0 || muets.length > 0 || S.egaux < S.pouls || S.pertesDites < S.pertes || S.carte === false) mauvais++;
    if (o.json) console.log(JSON.stringify({ ...r, muets }));
    else {
      const n = {}; for (const c of r.coups) n[c.genre] = (n[c.genre] ?? 0) + 1;
      console.log(`${lieu} ${g} ${o.joueur} : ${r.trames} trames, ${r.textes} textes, ${r.interdits.length} mot(s) interdit(s)${r.interdits.slice(0, 4).map(i => ` [${i.mot} : ${i.texte.slice(0, 80)}]`).join('')} ; coups ${Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', ') || 'aucun'}, ${r.petits.length} part(s) de moins de cinq cellules, ${muets.length} sans lieu ou sans cause${muets.slice(0, 6).map(c => ` [${c.genre} ${c.tic} lieu ${c.lieu} cause ${c.cause}]`).join('')}${S.pouls > 0 ? ` ; P : ${S.egaux}/${S.pouls} pouls égaux, pertes ${S.pertesDites}/${S.pertes}, carte ${S.carte}` : ''}`);
    }
  }
  process.exit(mauvais > 0 ? 1 : 0);
}
