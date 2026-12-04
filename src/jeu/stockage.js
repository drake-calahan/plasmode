// PLASMODE v2 — ranger des parties (des octets) sous des noms.
// Un support est un objet aux quatre méthodes asynchrones ecrire(cle, octets), lire(cle) (null ou undefined s'il n'y a
// rien), supprimer(cle) et lister() ; deux supports : la mémoire (essais) et IndexedDB (le navigateur). Le stockage
// vérifie ce qui entre et ce qui sort, et copie les octets dans les deux sens : rien n'est partagé avec l'appelant.

const estOctets = v => ArrayBuffer.isView(v) && v[Symbol.toStringTag] === 'Uint8Array';   // un Buffer de Node en est un
// Un tableau dont le tampon a été transféré (à un worker, par exemple) reste un tableau, mais vide et sans octet lisible :
// toute vue sur ce tampon lève une erreur du moteur. On le reconnaît à cela, sur tous les moteurs.
const detache = t => { try { new Uint8Array(t.buffer, 0, 0); return false; } catch { return true; } };
function verifierCle(cle) {
  if (typeof cle !== 'string' || cle === '') throw new TypeError('stockage : une clé est un texte non vide');
}

/** Le stockage des parties sur `support`. Toutes ses méthodes sont asynchrones. */
export function creerStockage(support) {
  return {
    /** Range une copie des octets sous `cle`, à la place de ce qui y était. */
    async ecrire(cle, octets) {
      verifierCle(cle);
      if (!estOctets(octets)) throw new TypeError('stockage : on ne range que des octets (un Uint8Array)');
      if (detache(octets)) throw new TypeError('stockage : ces octets sont illisibles (leur tampon a été transféré)');
      await support.ecrire(cle, new Uint8Array(octets));
    },
    /** Les octets rangés sous `cle`, ou null. */
    async lire(cle) {
      verifierCle(cle);
      const octets = await support.lire(cle);
      if (octets === undefined || octets === null) return null;
      if (!estOctets(octets)) throw new Error(`stockage : ce qui est rangé sous « ${cle} » n'est pas une suite d'octets`);
      if (detache(octets)) throw new Error(`stockage : ce qui est rangé sous « ${cle} » est illisible (son tampon a été transféré)`);
      return new Uint8Array(octets);
    },
    /** Retire ce qui est rangé sous `cle` ; ne fait rien s'il n'y a rien. */
    async supprimer(cle) {
      verifierCle(cle);
      await support.supprimer(cle);
    },
    /** Les clés rangées, triées. */
    async lister() {
      return [...await support.lister()].sort();
    },
  };
}

/** Un support en mémoire, pour les essais : il disparaît avec la page. */
export function supportMemoire() {
  const parties = new Map();
  return {
    async ecrire(cle, octets) { parties.set(cle, octets); },
    async lire(cle) { return parties.get(cle) ?? null; },
    async supprimer(cle) { parties.delete(cle); },
    async lister() { return [...parties.keys()]; },
  };
}

/**
 * Le support du navigateur : la base IndexedDB « plasmode », magasin « parties », ouverte au premier usage. C'est le
 * seul endroit du jeu qui touche à `indexedDB`. Reste à valider sur une vraie page.
 */
export function supportNavigateur() {
  let ouverture = null;   // la base, une fois ouverte ; un échec d'ouverture n'est pas retenu : l'usage suivant réessaie
  const base = () => ouverture ??= new Promise((resoudre, rejeter) => {
    const requete = indexedDB.open('plasmode', 1);
    requete.onupgradeneeded = () => requete.result.createObjectStore('parties');
    requete.onsuccess = () => {
      const bd = requete.result;
      bd.onversionchange = () => { bd.close(); ouverture = null; };   // une autre page met la base à jour : lui laisser la place
      resoudre(bd);
    };
    requete.onerror = () => rejeter(requete.error);
  }).catch(erreur => { ouverture = null; throw erreur; });
  // une requête sur le magasin ; son résultat une fois la transaction achevée (donc les écritures faites)
  async function faire(mode, requete) {
    const bd = await base();
    return new Promise((resoudre, rejeter) => {
      const transaction = bd.transaction('parties', mode), r = requete(transaction.objectStore('parties'));
      transaction.oncomplete = () => resoudre(r.result);
      transaction.onerror = transaction.onabort = () => rejeter(r.error ?? transaction.error);
    });
  }
  return {
    async ecrire(cle, octets) { await faire('readwrite', magasin => magasin.put(octets, cle)); },
    lire: cle => faire('readonly', magasin => magasin.get(cle)),
    async supprimer(cle) { await faire('readwrite', magasin => magasin.delete(cle)); },
    lister: () => faire('readonly', magasin => magasin.getAllKeys()),
  };
}
