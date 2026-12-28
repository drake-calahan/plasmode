// PLASMODE v2 — le fil de la logique (cahier du J3, partie 1 § 5.5 ; lot C4 ; J3-13, J3-14, J3-19 point 3). La partie
// (partie.js) vit dans un Worker ; le fil principal la pilote par messages (portail.js) et l'écran ne lit que la trame.
// Ce module n'importe que partie.js et le fantôme (rien de l'interface hors du lecteur de trame que partie.js lit, ni
// window, ni document, ni requestAnimationFrame : tests/frontiere.test.mjs, J3-13 c).
//
// Chargé par `new Worker(new URL('./fil-logique.js', import.meta.url), { type: 'module' })`, il s'installe seul sur la
// portée du Worker. Sous Node, tools/fil-node.mjs l'installe sur le port de node:worker_threads (installerFil).
//
// Messages reçus, chacun { type, id, … } : bonjour ; creer { source, options } ; restaurer { source, sauvegarde, queue } ;
// avancer { n, auDela } ; commande { commande } ; automate { org, commande } ; instantane ; etatCreux ; empreinte ;
// journal ; etat ; porte ; republier ; choisir { choix } ; fantome { op : lancer | avancer | resultat | ecrire | annuler,
// … } ; jumelle { op : creer | copier | avancer | empreinte, … } ; rendre { buffer } (sans réponse).
// Messages rendus : { type : 'reponse', id, valeur }, { type : 'erreur', id, message, nom }, et les trames
// { type : 'trame', id, joues, tic, buffer, etat, mesures, duree } (buffer transféré, null si aucune trame n'est publiée).
//
// Transferts seulement (pas de SharedArrayBuffer : GitHub Pages n'envoie ni COOP ni COEP) : 3 ArrayBuffer de la taille
// de la trame tournent entre les deux fils, un écrit par le fil, un lu par l'écran, un en vol. La trame du dernier tic
// joué est copiée de la partie dans un tampon libre, puis transférée ; l'écran le rend (message rendre). Si aucun tampon
// n'est libre, le fil attend et ne joue pas d'avance : la demande et tout ce qui la suit restent dans la file, dans
// l'ordre d'arrivée (une commande soumise après une avance en attente passe après elle).
//
// Le fantôme vit dans le fil (§ 5.5) : la jumelle aussi ; ses résultats se lisent par message, et sa trame republiée
// par une avance de 0 tic.
import {
  creerPartie, restaurerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, soumettreAutomate, instantanePartie,
  empreintePartie, journal, etatPartie, porteePartie, republierTrame, choisirCarte, mesuresPartie, tailleEtat, copierEtat,
  creerJumelle, copierDans, avancerJumelle,
} from './partie.js';
import { lancerFantome, avancerFantome, resultatFantome, ecrireFantome, annulerFantome } from './fantome.js';
import { empreinteMonde } from '../logique/monde.js';

export const TAMPONS_FIL = 3;

/**
 * Installe le fil sur un port `{ envoyer(message, transferts), ecouter(f) }` : `ecouter` reçoit la fonction qui traite
 * chaque message (ses données). Rend l'objet d'état du fil (pour les essais).
 */
export function installerFil(port) {
  const S = { P: null, libres: [], taille: 0, file: [], F: null, J: null };
  const repondre = (id, valeur) => port.envoyer({ type: 'reponse', id, valeur }, []);
  const echouer = (id, e) => port.envoyer({ type: 'erreur', id, message: String(e && e.message || e), nom: e && e.name || 'Error' }, []);
  const partie = () => { if (S.P === null) throw new Error('fil de la logique : aucune partie (creer d\'abord)'); return S.P; };

  function nouvelle(P) {
    S.P = P; S.F = null; S.J = null;
    // les 3 tampons de transfert, à la taille de la trame de cette maille
    const taille = P.tampons[0].byteLength;
    if (taille !== S.taille) { S.taille = taille; S.libres = []; for (let k = 0; k < TAMPONS_FIL; k++) S.libres.push(new ArrayBuffer(taille)); }
    return { nom: P.nom, graine: P.graine, taille };
  }

  function avancer(m) {
    const P = partie();
    const t0 = performance.now();
    const joues = avancerPartie(P, m.n, { auDela: m.auDela === true });
    const duree = performance.now() - t0;
    const t = prendreTrame(P);
    let buffer = null, tic = -1;
    if (t !== null) {
      buffer = S.libres.pop();
      new Uint8Array(buffer).set(new Uint8Array(t.buffer));
      tic = t.tic;
      rendreTrame(P, t.buffer);
    }
    port.envoyer({ type: 'trame', id: m.id, joues, tic, buffer, etat: etatPartie(P), mesures: mesuresPartie(P), duree }, buffer !== null ? [buffer] : []);
  }

  function fantome(m) {
    const P = partie();
    switch (m.op) {
      case 'lancer': S.F = lancerFantome(P, m.commande ?? null, m.options); return { lance: true };
      case 'avancer': if (S.F === null) throw new Error('fantôme : aucun fantôme lancé'); return avancerFantome(S.F, m.budget);
      case 'resultat': return S.F === null ? null : resultatFantome(S.F);
      case 'ecrire': if (S.F === null) throw new Error('fantôme : aucun fantôme lancé'); ecrireFantome(P, S.F); return true;
      case 'annuler': if (S.F !== null) annulerFantome(S.F); return true;
      default: throw new RangeError(`fantôme : opération inconnue « ${m.op} »`);
    }
  }

  function jumelle(m) {
    const P = partie();
    switch (m.op) {
      case 'creer': S.J = creerJumelle(P); return true;
      case 'copier': if (S.J === null) S.J = creerJumelle(P); copierDans(S.J, P, m.options); return true;
      case 'avancer': if (S.J === null) throw new Error('jumelle : aucune jumelle'); return avancerJumelle(S.J, m.n);
      case 'empreinte': if (S.J === null) throw new Error('jumelle : aucune jumelle'); return empreinteMonde(S.J.monde);
      default: throw new RangeError(`jumelle : opération inconnue « ${m.op} »`);
    }
  }

  function traiter(m) {
    switch (m.type) {
      case 'bonjour': return repondre(m.id, { fil: true });
      case 'creer': return repondre(m.id, nouvelle(creerPartie(m.source, m.options || {})));
      case 'restaurer': return repondre(m.id, nouvelle(restaurerPartie(m.source, m.sauvegarde, { queue: m.queue || [] })));
      case 'avancer': return avancer(m);
      case 'commande': return repondre(m.id, soumettreJoueur(partie(), m.commande));
      case 'automate': return repondre(m.id, soumettreAutomate(partie(), m.org, m.commande));
      case 'instantane': return repondre(m.id, instantanePartie(partie()));
      case 'etatCreux': {
        const P = partie(), tampon = new ArrayBuffer(tailleEtat(P)), n = copierEtat(P, tampon), b = tampon.slice(0, n);
        return port.envoyer({ type: 'reponse', id: m.id, valeur: b }, [b]);
      }
      case 'empreinte': return repondre(m.id, empreintePartie(partie()));
      case 'journal': return repondre(m.id, journal(partie()));
      case 'etat': return repondre(m.id, etatPartie(partie()));
      case 'porte': return repondre(m.id, porteePartie(partie()));
      case 'republier': republierTrame(partie()); return repondre(m.id, true);
      case 'choisir': return repondre(m.id, choisirCarte(partie(), m.choix));
      case 'fantome': return repondre(m.id, fantome(m));
      case 'jumelle': return repondre(m.id, jumelle(m));
      default: throw new RangeError(`fil de la logique : message inconnu « ${m.type} »`);
    }
  }

  // la file : une avance sans tampon libre attend, et tout ce qui la suit avec elle
  function vider() {
    while (S.file.length) {
      const m = S.file[0];
      if (m.type === 'avancer' && S.P !== null && S.libres.length === 0) return;
      S.file.shift();
      try { traiter(m); } catch (e) { echouer(m.id, e); }
    }
  }

  port.ecouter(m => {
    if (m !== null && typeof m === 'object' && m.type === 'rendre') {
      if (m.buffer instanceof ArrayBuffer && m.buffer.byteLength === S.taille && S.libres.length < TAMPONS_FIL) S.libres.push(m.buffer);
    } else S.file.push(m);
    vider();
  });
  return S;
}

// Au navigateur : installé sur la portée du Worker de module (ni fenêtre ni document dans ce fil).
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  installerFil({
    envoyer: (message, transferts) => globalThis.postMessage(message, transferts),
    ecouter: f => globalThis.addEventListener('message', e => f(e.data)),
  });
}
