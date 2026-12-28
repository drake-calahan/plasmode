// PLASMODE v2 — harnais des moteurs, partie J2 (cahier du jalon 2, J2-45 ; § 7.10, tâche 4 ; décision 90 h). Comme
// harnais.js, il ne touche à aucune API de Node ni du navigateur : le même fichier tourne sous Node (tools/moteurs/node.mjs
// --j2) et dans Chromium, Firefox et WebKit (tools/moteurs/navigateurs.mjs --j2).
//
// Il rejoue graine et journal (D9) des journaux du lot L : tests/donnees/j2-<lieu>-g<n>.json (le Scripté des lieux 2 à 4)
// et j2-campagne-g<n>.json (la campagne jouée par les Scriptés d'Éveil à La lampe, lieu après lieu, l'état porté composé
// par finirLieu comme sur la page). Chaque partie se joue deux fois (deux chargements, chacun sur sa copie du lieu) ; ses
// empreintes de chaque seconde sont comparées entre les chargements et à celles que le journal a enregistrées. Au milieu de
// chaque partie (la seconde pleine la plus proche de la moitié), l'état est écrit dans le conteneur de la page (copierEtat,
// encoderPartie avec le bloc de la campagne) ; reprendreJ2, appelé dans une page neuve (ou un fil neuf sous Node), relit ce
// conteneur, restaure la partie et la rejoue jusqu'au bout : ses empreintes doivent être les mêmes.
import {
  creerPartie, avancerPartie, empreintePartie, etatPartie, copierEtat, tailleEtat, restaurerPartie,
} from '../../src/jeu/partie.js';
import { creerCampagne, finirLieu } from '../../src/jeu/campagne.js';
import { encoderPartie, decoderPartie } from '../../src/jeu/sauvegarde.js';

const TICS_SECONDE = 10;
const copie = v => JSON.parse(JSON.stringify(v));
const texte = v => JSON.stringify(v === undefined ? null : v);

// ---------------------------------------------------------------- base 64 (les octets passent d'une page à l'autre)

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Octets (Uint8Array) en texte base 64. */
export function versBase64(octets) {
  let s = '';
  const n = octets.length;
  for (let i = 0; i < n; i += 3) {
    const a = octets[i], b = i + 1 < n ? octets[i + 1] : 0, c = i + 2 < n ? octets[i + 2] : 0;
    s += ALPHABET[a >> 2] + ALPHABET[((a & 3) << 4) | (b >> 4)];
    s += i + 1 < n ? ALPHABET[((b & 15) << 2) | (c >> 6)] : '=';
    s += i + 2 < n ? ALPHABET[c & 63] : '=';
  }
  return s;
}

/** Texte base 64 en octets (Uint8Array neuf). */
export function depuisBase64(s) {
  const valeur = new Int16Array(128).fill(-1);
  for (let k = 0; k < 64; k++) valeur[ALPHABET.charCodeAt(k)] = k;
  let fin = s.length;
  while (fin > 0 && s[fin - 1] === '=') fin--;
  const n = Math.floor(fin * 3 / 4), o = new Uint8Array(n);
  let acc = 0, bits = 0, j = 0;
  for (let i = 0; i < fin; i++) {
    const v = valeur[s.charCodeAt(i)];
    if (v < 0) throw new Error(`moteurs : caractère base 64 invalide à ${i}`);
    acc = (acc << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; o[j++] = (acc >> bits) & 255; }
  }
  return o;
}

// ---------------------------------------------------------------- les parties

// les blocs d'un fichier de journal : un seul pour un lieu, un par lieu joué pour une campagne
function blocs(fichier) {
  const d = fichier.donnees;
  if (Array.isArray(d.lieux)) return d.lieux.map(b => ({ cle: `${fichier.nom}/${b.rang}-${b.lieu}`, b }));
  return [{ cle: fichier.nom, b: d }];
}

const ticSauvegarde = n => TICS_SECONDE * Math.floor(n / (2 * TICS_SECONDE));

// un chargement : la partie du bloc `b` créée sur une copie du lieu, jouée `n` tics ; empreinte de chaque seconde ; au tic
// `tSauve` (avant de le jouer), l'état copié ; au bout du journal (n = duree), la pioche rejouée et l'issue lue
function charger(lieu, b, porte, n, tSauve) {
  const P = creerPartie(copie(lieu), { graine: b.graine, porte, journal: b.journal }), empreintes = [];
  let etat = null;
  for (let t = 0; t < n; t++) {
    if (t === tSauve) { const tampon = new Uint8Array(tailleEtat(P)), k = copierEtat(P, tampon.buffer); etat = tampon.subarray(0, k); }
    avancerPartie(P, 1);
    if (t % TICS_SECONDE === TICS_SECONDE - 1) empreintes.push(empreintePartie(P));
  }
  let issue = null, empreinteFin = null;
  if (n === b.duree) {
    avancerPartie(P, 1);   // la partie finie : le choix de la pioche inscrit au journal se rejoue, aucun tic de plus
    issue = copie(etatPartie(P)); empreinteFin = empreintePartie(P);
  }
  return { P, empreintes, etat, issue, empreinteFin };
}

const premierEcart = (a, b) => {
  const n = Math.max(a.length, b.length);
  for (let s = 0; s < n; s++) if (a[s] !== b[s]) return s;
  return -1;
};

/**
 * Joue les fichiers de journal ([{ nom, donnees }]) avec les lieux ({ eveil, detour, contact, lampe }, non modifiés) ;
 * `tics` borne chaque partie (version courte des essais). Une campagne s'arrête au premier lieu qui ne va pas au bout.
 * @returns { tics, parties: [{ graine (la clé), lieu, tics, empreintes, chargementsIdentiques, journal: { conforme,
 *   seconde }, issue, empreinteFin, porteConforme? }], sauvegardes: [{ cle, tic, octets (base 64) }] }
 */
export function jouerJ2(lieux, fichiers, { tics = Infinity } = {}) {
  const parties = [], sauvegardes = [];
  for (const f of fichiers) {
    const campagne = Array.isArray(f.donnees.lieux), C = campagne ? creerCampagne({ graine: f.donnees.campagne, lieux }) : null;
    for (const { cle, b } of blocs(f)) {
      const n = Math.min(b.duree, tics), tSauve = ticSauvegarde(n);
      const porte = campagne ? C.porte : b.porte;
      const un = charger(lieux[b.lieu], b, porte, n, tSauve), deux = charger(lieux[b.lieu], b, porte, n, tSauve);
      const ecart = premierEcart(un.empreintes, b.empreintes.slice(0, un.empreintes.length));
      const p = {
        graine: cle, lieu: b.lieu, tics: n, empreintes: un.empreintes,
        chargementsIdentiques: premierEcart(un.empreintes, deux.empreintes) < 0 && un.empreinteFin === deux.empreinteFin,
        journal: { conforme: ecart < 0 && (un.issue === null || (texte(un.issue) === texte(b.issue) && un.empreinteFin === b.empreinteFin)), seconde: ecart },
        issue: un.issue, empreinteFin: un.empreinteFin,
      };
      if (campagne) p.porteConforme = texte(C.porte) === texte(b.porte);
      parties.push(p);
      sauvegardes.push({ cle, tic: tSauve, octets: versBase64(encoderPartie(campagne ? C : creerCampagne({ graine: b.graine }), un.etat)) });
      if (!campagne) continue;
      if (un.issue === null || un.issue.etat === 'enCours') break;
      finirLieu(C, un.P);
    }
  }
  return { tics, parties, sauvegardes };
}

/**
 * Relit chaque sauvegarde de jouerJ2 (dans une page neuve) : decoderPartie, restaurerPartie, la suite du journal rejouée
 * jusqu'au bout de la partie (bornée par `tics` comme dans jouerJ2).
 * @returns { reprises: [{ cle, tic, empreintes (depuis la seconde de la sauvegarde), issue, empreinteFin, campagne? }] }
 */
export function reprendreJ2(lieux, fichiers, sauvegardes, { tics = Infinity } = {}) {
  const parBloc = new Map();
  for (const f of fichiers) for (const x of blocs(f)) parBloc.set(x.cle, { ...x, campagne: Array.isArray(f.donnees.lieux) ? f.donnees.campagne : null });
  const reprises = [];
  for (const s of sauvegardes) {
    const x = parBloc.get(s.cle);
    if (!x) throw new Error(`moteurs : sauvegarde sans journal (${s.cle})`);
    const b = x.b, n = Math.min(b.duree, tics);
    const r = decoderPartie(depuisBase64(s.octets), { lieux });
    if (r.tic !== s.tic || r.nom !== b.lieu) throw new Error(`moteurs : sauvegarde ${s.cle} relue au tic ${r.tic} de « ${r.nom} »`);
    const R = restaurerPartie(copie(lieux[b.lieu]), r.etat, { queue: b.journal.filter(e => e.tic >= s.tic) }), empreintes = [];
    for (let t = s.tic; t < n; t++) {
      avancerPartie(R, 1);
      if (t % TICS_SECONDE === TICS_SECONDE - 1) empreintes.push(empreintePartie(R));
    }
    let issue = null, empreinteFin = null;
    if (n === b.duree) { avancerPartie(R, 1); issue = copie(etatPartie(R)); empreinteFin = empreintePartie(R); }
    const q = { cle: s.cle, tic: s.tic, empreintes, issue, empreinteFin };
    if (x.campagne !== null) {
      const c = r.campagne;
      q.campagne = { rang: c.rang, graine: c.graine, essais: c.essais, porteConforme: texte(c.porte) === texte(b.porte) };
    }
    reprises.push(q);
  }
  return { reprises };
}

/**
 * Porte chaque reprise sur sa partie : relecture = { tic, identique, seconde } (seconde : la première qui diffère, ou −1),
 * identique quand les empreintes, l'issue et l'empreinte finale sont celles du premier chargement (et, pour une campagne,
 * le bloc relu au rang et à l'état porté du journal). Rend `resultat`.
 */
export function fusionnerReprises(resultat, { reprises }) {
  for (const p of resultat.parties) {
    const q = reprises.find(x => x.cle === p.graine);
    if (!q) { p.relecture = { tic: -1, identique: false, seconde: -1 }; continue; }
    const s0 = q.tic / TICS_SECONDE, e = premierEcart(q.empreintes, p.empreintes.slice(s0));
    const fin = texte(q.issue) === texte(p.issue) && q.empreinteFin === p.empreinteFin;
    const bloc = q.campagne === undefined || (q.campagne.porteConforme && q.campagne.rang === Number(p.graine.split('/')[1].split('-')[0]));
    p.relecture = { tic: q.tic, identique: e < 0 && fin && bloc, seconde: e < 0 ? -1 : s0 + e };
  }
  return resultat;
}
