// PLASMODE v2 — le portail de la partie (cahier du J3, partie 1 § 5.5 ; lot C4). Côté fil principal, il reprend l'API de
// partie.js en asynchrone, par messages au fil de la logique (fil-logique.js) : creer, restaurer, avancer (n tics, la
// trame du dernier rendue par transfert), rendre (le tampon revient au fil), soumettre, instantane, etatCreux (la
// sauvegarde, § 3.8), empreinte, journal, etat, porte (porteePartie), republier, choisirCarte, le fantôme et la jumelle
// (qui vivent dans le fil). L'horloge reste sur le fil principal : elle demande avancer(n) et le fil joue n tics.
//
// Deux modes : « fil » (la logique dans un Worker) et « local » (la même API sur partie.js, dans le fil principal ; c'est
// le repli et la comparaison de J3-14 c). Repli (décision ouverte 12, adoptée au § 0.8) : si la création du Worker lève,
// s'il signale une erreur avant de répondre, ou s'il ne répond pas au premier message dans `attente` ms, le portail passe
// au mode local et publie l'événement d'interface `filIndisponible` (sans code de trame, DA-6) ; il n'y a pas de version
// classique du Worker. `?fil=0` garde le fil principal (choisirFil).
//
// Le portail ne lit ni le DOM ni la fenêtre : il est testé sous Node (tests/fil-logique.test.mjs), avec le Worker de
// node:worker_threads (tools/fil-node.mjs) ; au navigateur, la fabrique est filNavigateur.
import {
  creerPartie, restaurerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, soumettreAutomate, instantanePartie,
  empreintePartie, journal, etatPartie, porteePartie, republierTrame, choisirCarte, mesuresPartie, tailleEtat, copierEtat,
  creerJumelle, copierDans, avancerJumelle,
} from './partie.js';
import { lancerFantome, avancerFantome, resultatFantome, ecrireFantome, annulerFantome } from './fantome.js';
import { empreinteMonde } from '../logique/monde.js';

/** L'attente du premier message du fil, en ms, avant le repli. */
export const ATTENTE_FIL = 5000;

/** La fabrique du fil au navigateur : un Worker de module sur fil-logique.js, enveloppé en { envoyer, ecouter, erreur, fermer }. */
export function filNavigateur() {
  const w = new Worker(new URL('./fil-logique.js', import.meta.url), { type: 'module' });
  return {
    envoyer: (m, t) => w.postMessage(m, t),
    ecouter: f => w.addEventListener('message', e => f(e.data)),
    erreur: f => { w.addEventListener('error', e => f(e && e.message ? e.message : 'erreur du Worker')); w.addEventListener('messageerror', () => f('message illisible')); },
    fermer: () => w.terminate(),
  };
}

/**
 * Le mode demandé par l'adresse (URLSearchParams) : 'local' pour fil=0, 'fil' pour fil=1, `defaut` sinon.
 */
export function choisirFil(params, defaut) {
  const v = params && typeof params.get === 'function' ? params.get('fil') : null;
  return v === '0' ? 'local' : v === '1' ? 'fil' : defaut;
}

/**
 * Ouvre un portail. `mode` : 'fil' (par défaut) ou 'local' ; `fabrique` : la fonction qui crée le fil (filNavigateur par
 * défaut) ; `surEvenement(e)` reçoit les événements d'interface ({ type: 'filIndisponible', raison }) ; `attente` : ms.
 * Rend une promesse du portail (son `mode` dit où tourne la logique).
 */
export async function ouvrirPortail({ mode = 'fil', fabrique = filNavigateur, surEvenement = null, attente = ATTENTE_FIL } = {}) {
  if (mode === 'local') return portailLocal();
  const indisponible = raison => { if (typeof surEvenement === 'function') surEvenement({ type: 'filIndisponible', raison: String(raison) }); return portailLocal(); };
  let fil;
  try { fil = fabrique(); } catch (e) { return indisponible(e && e.message ? e.message : e); }
  const p = portailFil(fil);
  try {
    await p.bonjour(attente);
    return p;
  } catch (e) {
    try { fil.fermer(); } catch { /* déjà fermé */ }
    return indisponible(e && e.message ? e.message : e);
  }
}

// ---------------------------------------------------------------- mode fil

function portailFil(fil) {
  let prochain = 1, mort = null;
  const attentes = new Map();
  const reussir = (id, v) => { const a = attentes.get(id); if (a) { attentes.delete(id); a.ok(v); } };
  fil.ecouter(m => {
    if (m === null || typeof m !== 'object') return;
    if (m.type === 'reponse') reussir(m.id, m.valeur);
    else if (m.type === 'trame') reussir(m.id, { joues: m.joues, trame: m.buffer !== null ? { buffer: m.buffer, tic: m.tic } : null, etat: m.etat, mesures: m.mesures, duree: m.duree });
    else if (m.type === 'erreur') {
      const a = attentes.get(m.id);
      if (a) { attentes.delete(m.id); const e = new Error(m.message); e.name = m.nom || 'Error'; a.ko(e); }
    }
  });
  if (typeof fil.erreur === 'function') {
    fil.erreur(raison => {
      mort = new Error(`fil de la logique : ${raison}`);
      for (const [, a] of attentes) a.ko(mort);
      attentes.clear();
    });
  }
  const demander = (message, transferts = []) => {
    if (mort !== null) return Promise.reject(mort);
    const id = prochain++;
    return new Promise((ok, ko) => { attentes.set(id, { ok, ko }); fil.envoyer({ ...message, id }, transferts); });
  };
  return {
    mode: 'fil',
    bonjour(ms) {
      return new Promise((ok, ko) => {
        const minuterie = setTimeout(() => ko(new Error(`le fil ne répond pas en ${ms} ms`)), ms);
        demander({ type: 'bonjour' }).then(v => { clearTimeout(minuterie); ok(v); }, e => { clearTimeout(minuterie); ko(e); });
      });
    },
    creer: (source, options = {}) => demander({ type: 'creer', source, options }),
    restaurer: (source, sauvegarde, { queue = [] } = {}) => demander({ type: 'restaurer', source, sauvegarde, queue }),
    avancer: (n, { auDela = false } = {}) => demander({ type: 'avancer', n, auDela }),
    rendre(buffer) { if (mort === null && buffer instanceof ArrayBuffer && buffer.byteLength > 0) fil.envoyer({ type: 'rendre', buffer }, [buffer]); },
    soumettre: commande => demander({ type: 'commande', commande }),
    automate: (org, commande) => demander({ type: 'automate', org, commande }),
    instantane: () => demander({ type: 'instantane' }),
    etatCreux: () => demander({ type: 'etatCreux' }),
    empreinte: () => demander({ type: 'empreinte' }),
    journal: () => demander({ type: 'journal' }),
    etat: () => demander({ type: 'etat' }),
    porte: () => demander({ type: 'porte' }),
    republier: () => demander({ type: 'republier' }),
    choisirCarte: choix => demander({ type: 'choisir', choix }),
    fantome: {
      lancer: (commande, options) => demander({ type: 'fantome', op: 'lancer', commande, options }),
      avancer: budget => demander({ type: 'fantome', op: 'avancer', budget }),
      resultat: () => demander({ type: 'fantome', op: 'resultat' }),
      ecrire: () => demander({ type: 'fantome', op: 'ecrire' }),
      annuler: () => demander({ type: 'fantome', op: 'annuler' }),
    },
    jumelle: {
      creer: () => demander({ type: 'jumelle', op: 'creer' }),
      copier: options => demander({ type: 'jumelle', op: 'copier', options }),
      avancer: n => demander({ type: 'jumelle', op: 'avancer', n }),
      empreinte: () => demander({ type: 'jumelle', op: 'empreinte' }),
    },
    async fermer() { mort = mort || new Error('fil de la logique : fermé'); for (const [, a] of attentes) a.ko(mort); attentes.clear(); await fil.fermer(); },
  };
}

// ---------------------------------------------------------------- mode local (le fil principal)

function portailLocal() {
  let P = null, F = null, J = null;
  const partie = () => { if (P === null) throw new Error('fil de la logique : aucune partie (creer d\'abord)'); return P; };
  // chaque appel rend une promesse, comme le mode fil ; une erreur devient un rejet
  const asynchrone = f => (...a) => { try { return Promise.resolve(f(...a)); } catch (e) { return Promise.reject(e); } };
  const nouvelle = Q => { P = Q; F = null; J = null; return { nom: Q.nom, graine: Q.graine, taille: Q.tampons[0].byteLength }; };
  return {
    mode: 'local',
    creer: asynchrone((source, options = {}) => nouvelle(creerPartie(source, options))),
    restaurer: asynchrone((source, sauvegarde, { queue = [] } = {}) => nouvelle(restaurerPartie(source, sauvegarde, { queue }))),
    avancer: asynchrone((n, { auDela = false } = {}) => {
      const Q = partie(), t0 = performance.now();
      const joues = avancerPartie(Q, n, { auDela });
      const duree = performance.now() - t0;
      const t = prendreTrame(Q);
      return { joues, trame: t !== null ? { buffer: t.buffer, tic: t.tic } : null, etat: etatPartie(Q), mesures: mesuresPartie(Q), duree };
    }),
    rendre(buffer) { if (P !== null && P.tampons.includes(buffer)) rendreTrame(P, buffer); },
    soumettre: asynchrone(commande => soumettreJoueur(partie(), commande)),
    automate: asynchrone((org, commande) => soumettreAutomate(partie(), org, commande)),
    instantane: asynchrone(() => instantanePartie(partie())),
    etatCreux: asynchrone(() => { const Q = partie(), tampon = new ArrayBuffer(tailleEtat(Q)), n = copierEtat(Q, tampon); return tampon.slice(0, n); }),
    empreinte: asynchrone(() => empreintePartie(partie())),
    journal: asynchrone(() => journal(partie())),
    etat: asynchrone(() => etatPartie(partie())),
    porte: asynchrone(() => porteePartie(partie())),
    republier: asynchrone(() => { republierTrame(partie()); return true; }),
    choisirCarte: asynchrone(choix => choisirCarte(partie(), choix)),
    fantome: {
      lancer: asynchrone((commande, options) => { F = lancerFantome(partie(), commande ?? null, options); return { lance: true }; }),
      avancer: asynchrone(budget => { if (F === null) throw new Error('fantôme : aucun fantôme lancé'); return avancerFantome(F, budget); }),
      resultat: asynchrone(() => (F === null ? null : resultatFantome(F))),
      ecrire: asynchrone(() => { if (F === null) throw new Error('fantôme : aucun fantôme lancé'); ecrireFantome(partie(), F); return true; }),
      annuler: asynchrone(() => { if (F !== null) annulerFantome(F); return true; }),
    },
    jumelle: {
      creer: asynchrone(() => { J = creerJumelle(partie()); return true; }),
      copier: asynchrone(options => { if (J === null) J = creerJumelle(partie()); copierDans(J, partie(), options); return true; }),
      avancer: asynchrone(n => { if (J === null) throw new Error('jumelle : aucune jumelle'); return avancerJumelle(J, n); }),
      empreinte: asynchrone(() => { if (J === null) throw new Error('jumelle : aucune jumelle'); return empreinteMonde(J.monde); }),
    },
    async fermer() { P = null; F = null; J = null; },
  };
}
