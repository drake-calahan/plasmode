// PLASMODE v2 — écrire une partie en octets et la relire.
//
// Le format, version 1 (entiers en petit-boutiste) :
//   0    « PLSM »
//   4    u32  numéro de version du format
//   8    u32  taille totale du fichier, somme de contrôle comprise
//   12   u32  taille de la description, en octets (au plus 8 Mio)
//   16   la description : l'instantané en JSON (UTF-8), où chaque tableau typé est remplacé par un renvoi
//        { "$tableau": { "type": "Float64Array", "longueur": 384, "position": 0 } } (longueur en éléments, position en
//        octets depuis le début de la zone des tableaux), puis des zéros jusqu'au multiple de 8 suivant
//   la zone des tableaux : leurs octets bout à bout, dans l'ordre de la description, chacun à partir d'un multiple de 8
//   les 4 derniers octets : u32  somme de contrôle de tout ce qui précède (l'empreinte FNV-1a de logique/alea.js)
// Le bourrage (après la description, après chaque tableau) s'écrit à zéro et ne se lit pas : il ne porte rien, pas plus
// que les espaces ou l'écriture des nombres que le JSON permet. Le décodeur vérifie la structure (chaque octet a sa
// place, les tableaux se suivent sans trou ni chevauchement), pas que le fichier soit celui qu'encoder aurait écrit.
// Ce que JSON ne sait pas écrire porte une marque : { "$nombre": "NaN" | "Infinity" | "-Infinity" | "-0" } garde les
// nombres non finis et −0 des données simples (JSON les changerait en null ou en 0), et un objet de l'instantané dont la
// seule clé commence par « $ » s'écrit { "$objet": { … } }, pour ne pas passer pour une marque.

//
// (J2, cahier du jalon 2, § 3.8 ; lot C2) Le conteneur de la partie de la page, version 2, petit-boutiste :
//   0    « PLSM »
//   4    u32  versionConteneur = 2
//   8    u32  longueur totale, en octets
//   12   u32  somme vérifiée de tout ce qui suit l'en-tête (octets 16 à la fin ; l'empreinte FNV-1a de logique/alea.js)
//   16   le bloc de campagne, 58 octets (disposition du § 3.8 : ecrireBlocCampagne de campagne.js)
//   74   le tampon de copierEtat tel quel (l'état creux, dont l'en-tête porte le nom du lieu, la graine, le tic, le pic et
//        versionEtat = VERSION_CREUX de creux.js, 3 depuis la décision 91 a, 4 depuis le lot C1 du J3 (champs de
//        l'acte II), 5 depuis le lot R5 (prise par paire), 6 depuis le lot S1-1a (service des épingles) ; les états de
//        version 1 à 5 se relisent),
//        jusqu'à la fin
// encoderPartie l'écrit, decoderPartie le relit ; decoderPartie relit aussi la version 1 du J1 (la description
// { format : 'creux', nom, tic, octets } d'encoder) : campagne au rang 0, rien de porté.
import { empreinte } from '../logique/alea.js';
import { ecrireBlocCampagne, lireBlocCampagne, TAILLE_BLOC_CAMPAGNE } from './campagne.js';
import { enteteCreux } from './creux.js';

const SIGNATURE = [0x50, 0x4C, 0x53, 0x4D], VERSION = 1, ENTETE = 16;
const PROFONDEUR_MAX = 64;              // niveaux de listes et d'objets imbriqués, à l'écriture comme à la lecture
const TAILLE_MAX = 256 * 1024 * 1024;   // octets : la plus grande partie écrite, la plus grande entrée de comprimer, et la borne par défaut de decomprimer
// octets : la plus grande description, à l'écriture comme à la lecture. Les tableaux typés ne coûtent en mémoire que leur
// taille, mais du JSON relu peut en coûter une vingtaine de fois la sienne (« [{},{},…] ») : sans borne à part, une
// partie piégée sous TAILLE_MAX épuise le tas. La description d'une vraie partie, surtout faite du journal des commandes
// (une cinquantaine d'octets par commande), pèse 28 Kio pour 600 commandes et 270 Kio pour 6 000 : la borne en laisse
// passer 180 000 environ.
const DESCRIPTION_MAX = 8 * 1024 * 1024;
const TYPES = new Map([Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array,
  Float64Array, BigInt64Array, BigUint64Array, globalThis.Float16Array].filter(Boolean).map(Type => [Type.name, Type]));
const NOMBRES = new Map([['NaN', NaN], ['Infinity', Infinity], ['-Infinity', -Infinity], ['-0', -0]]);
// Les octets des tableaux sont copiés tels qu'ils sont en mémoire : c'est le petit-boutiste du format sur toutes les
// machines du jeu (x86, ARM). Une machine gros-boutiste est refusée plutôt que d'écrire des fichiers faux.
const PETIT_BOUTISTE = new Uint8Array(Uint16Array.of(1).buffer)[0] === 1;
const GROS_BOUTISTE = 'sauvegarde : cette machine range ses nombres en gros-boutiste, le format ne la prend pas en charge';

const aligner = n => n + (-n & 7);
const estOctets = v => ArrayBuffer.isView(v) && v[Symbol.toStringTag] === 'Uint8Array';   // un Buffer de Node en est un
// Un tableau dont le tampon a été transféré (à un worker, par exemple) reste un tableau, mais vide et sans octet lisible :
// toute vue sur ce tampon lève une erreur du moteur. On le reconnaît à cela, sur tous les moteurs.
const detache = t => { try { new Uint8Array(t.buffer, 0, 0); return false; } catch { return true; } };
// Les octets que reçoit `fonction` : un Uint8Array dont le tampon est lisible.
function verifierOctets(octets, fonction) {
  if (!estOctets(octets)) throw new TypeError(`sauvegarde : ${fonction} attend des octets (un Uint8Array)`);
  if (detache(octets)) throw new TypeError(`sauvegarde : ${fonction} a reçu des octets illisibles (leur tampon a été transféré)`);
}
const genre = v => v !== null && typeof v === 'object' ? Object.getPrototypeOf(v)?.constructor?.name ?? 'objet' : typeof v;
const tronque = (n, total) => new Error(`sauvegarde : fichier tronqué (${n} octets${total ? ` sur ${total}` : ''})`);
const incoherente = detail => new Error(`sauvegarde : description incohérente (${detail})`);
const depasse = borne => new RangeError(`sauvegarde : plus de ${borne} octets une fois décomprimé`);
const tropGrande = taille => `sauvegarde : description trop grande (${taille} octets, au plus ${DESCRIPTION_MAX})`;

/**
 * Écrit un instantané (nombres, textes, booléens, null, listes, objets simples, tableaux typés) en octets. Refuse, en
 * disant où, ce qui ne s'écrit pas (TypeError), une imbrication de plus de 64 niveaux, une description de plus de 8 Mio
 * et une partie de plus de 256 Mio (RangeError).
 */
export function encoder(instantane) {
  if (!PETIT_BOUTISTE) throw new Error(GROS_BOUTISTE);
  const tableaux = [], chemin = [];   // chemin : les clés et indices qui mènent à la valeur en cours (pour les erreurs)
  let zone = 0;                       // taille de la zone des tableaux
  const lieu = () => chemin.length ? chemin.map((c, i) => typeof c === 'number' ? `[${c}]` : i ? `.${c}` : c).join('') : 'la racine';
  // la valeur telle que JSON l'écrira
  function decrire(v, profondeur) {
    if (typeof v === 'string' || typeof v === 'boolean' || v === null) return v;
    if (typeof v === 'number') return Number.isFinite(v) && !Object.is(v, -0) ? v : { $nombre: Object.is(v, -0) ? '-0' : String(v) };
    if (typeof v === 'object') {
      if (ArrayBuffer.isView(v) && TYPES.has(v[Symbol.toStringTag])) {
        if (detache(v)) throw new TypeError(`sauvegarde : valeur non enregistrable à ${lieu()} (${genre(v)} détaché : son tampon a été transféré)`);
        const renvoi = { $tableau: { type: v[Symbol.toStringTag], longueur: v.length, position: zone } };
        tableaux.push({ octets: new Uint8Array(v.buffer, v.byteOffset, v.byteLength), position: zone });
        zone = aligner(zone + v.byteLength);
        return renvoi;
      }
      const liste = Array.isArray(v), prototype = Object.getPrototypeOf(v);
      if (liste || prototype === Object.prototype || prototype === null) {
        if (profondeur >= PROFONDEUR_MAX)
          throw new RangeError(`sauvegarde : imbrication de plus de ${PROFONDEUR_MAX} niveaux à ${lieu()} (une structure qui se contient elle-même ?)`);
        if (liste) {
          const sortie = new Array(v.length);
          for (let i = 0; i < v.length; i++) { chemin.push(i); sortie[i] = decrire(v[i], profondeur + 1); chemin.pop(); }
          return sortie;
        }
        // sans prototype, une clé « __proto__ » est une clé comme une autre
        const cles = Object.keys(v), sortie = Object.create(null);
        for (const cle of cles) { chemin.push(cle); sortie[cle] = decrire(v[cle], profondeur + 1); chemin.pop(); }
        return cles.length === 1 && cles[0][0] === '$' ? { $objet: sortie } : sortie;
      }
    }
    throw new TypeError(`sauvegarde : valeur non enregistrable à ${lieu()} (${genre(v)})`);
  }
  const description = new TextEncoder().encode(JSON.stringify(decrire(instantane, 0)));
  if (description.length > DESCRIPTION_MAX) throw new RangeError(tropGrande(description.length));
  const debut = aligner(ENTETE + description.length), fin = debut + zone, total = fin + 4;
  if (total > TAILLE_MAX) throw new RangeError(`sauvegarde : partie trop grande (${total} octets, au plus ${TAILLE_MAX})`);
  const octets = new Uint8Array(total), vue = new DataView(octets.buffer);
  octets.set(SIGNATURE);
  vue.setUint32(4, VERSION, true); vue.setUint32(8, total, true); vue.setUint32(12, description.length, true);
  octets.set(description, ENTETE);
  for (const t of tableaux) octets.set(t.octets, debut + t.position);
  vue.setUint32(fin, empreinte(octets.subarray(0, fin)), true);
  return octets;
}

/**
 * Relit des octets écrits par `encoder`. Refuse (Error, en français) une signature fausse, une version inconnue, un
 * fichier tronqué ou trop long, une somme de contrôle fausse, une description trop grande (avant de la décoder),
 * illisible ou incohérente ; ne rend jamais une partie incomplète. Rien ne se réserve d'après une longueur annoncée :
 * les tableaux relus tiennent dans le fichier.
 */
export function decoder(octets) {
  verifierOctets(octets, 'decoder');
  if (!PETIT_BOUTISTE) throw new Error(GROS_BOUTISTE);
  const n = octets.length, vue = new DataView(octets.buffer, octets.byteOffset, n);
  for (let i = 0; i < 4 && i < n; i++) if (octets[i] !== SIGNATURE[i]) throw new Error('sauvegarde : signature fausse, ce n\'est pas une partie de PLASMODE');
  if (n < 8) throw tronque(n);
  const version = vue.getUint32(4, true);
  if (version !== VERSION) throw new Error(`sauvegarde : version du format inconnue (${version})`);
  if (n < ENTETE + 4) throw tronque(n);
  const total = vue.getUint32(8, true);
  if (n < total) throw tronque(n, total);
  if (n > total) throw new Error(`sauvegarde : fichier trop long (${n} octets, ${total} annoncés)`);
  const fin = n - 4;
  if (vue.getUint32(fin, true) !== empreinte(octets.subarray(0, fin))) throw new Error('sauvegarde : somme de contrôle fausse, le fichier est abîmé');
  const tailleDescription = vue.getUint32(12, true), debut = aligner(ENTETE + tailleDescription);
  if (debut > fin) throw new Error('sauvegarde : description hors du fichier');
  if (tailleDescription > DESCRIPTION_MAX) throw new Error(tropGrande(tailleDescription));
  let valeur;
  try { valeur = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(octets.subarray(ENTETE, ENTETE + tailleDescription))); }
  catch (e) { throw new Error('sauvegarde : description illisible (JSON ou UTF-8 invalide)', { cause: e }); }

  const zone = octets.subarray(debut, fin);
  let attendu = 0;   // position du prochain tableau : ils se suivent dans l'ordre de la description, sans trou ni chevauchement
  function lire(v, profondeur) {
    if (v === null || typeof v !== 'object') return v;
    const cles = Array.isArray(v) ? null : Object.keys(v);
    if (!cles || cles.length !== 1 || cles[0][0] !== '$') return contenu(v, profondeur);
    const marque = cles[0], r = v[marque];
    if (marque === '$tableau') return tableau(r);
    if (marque === '$nombre' && NOMBRES.has(r)) return NOMBRES.get(r);
    if (marque === '$objet' && r !== null && typeof r === 'object' && !Array.isArray(r)) return contenu(r, profondeur);
    throw incoherente(`marque « ${marque.slice(0, 40)} » inconnue ou mal remplie`);
  }
  // une liste ou un objet, relus en place (un objet de JSON.parse porte « __proto__ » en propre : l'affectation le garde)
  function contenu(o, profondeur) {
    if (profondeur >= PROFONDEUR_MAX) throw new Error(`sauvegarde : imbrication de plus de ${PROFONDEUR_MAX} niveaux dans la description`);
    if (Array.isArray(o)) for (let i = 0; i < o.length; i++) o[i] = lire(o[i], profondeur + 1);
    else for (const cle of Object.keys(o)) o[cle] = lire(o[cle], profondeur + 1);
    return o;
  }
  // un tableau typé : vérifié avant d'être réservé, puis copié (il a son propre tampon, aligné)
  function tableau(r) {
    const Type = r !== null && typeof r === 'object' ? TYPES.get(r.type) : undefined;
    if (!Type) throw incoherente('type de tableau inconnu');
    if (!Number.isSafeInteger(r.longueur) || r.longueur < 0) throw incoherente('longueur de tableau invalide');
    if (r.position !== attendu) throw incoherente(`tableau attendu à la position ${attendu}`);
    const taille = r.longueur * Type.BYTES_PER_ELEMENT;
    if (attendu + taille > zone.length) throw incoherente('tableau hors de la zone des tableaux');
    const t = new Type(r.longueur);
    new Uint8Array(t.buffer).set(zone.subarray(attendu, attendu + taille));
    attendu = aligner(attendu + taille);
    return t;
  }
  const instantane = lire(valeur, 0);
  if (attendu !== zone.length) throw incoherente('des octets de la zone des tableaux ne sont désignés par aucun renvoi');
  return instantane;
}

// Fait passer des octets dans un flux de compression ou de décompression. Rend ce qui en sort, précédé de `entete`
// octets libres ; au-delà de `borne` octets produits, s'arrête et refuse.
async function transformer(octets, flux, borne, entete) {
  const lecteur = new Blob([octets]).stream().pipeThrough(flux).getReader(), morceaux = [];
  let total = 0;
  for (;;) {
    let lu;
    try { lu = await lecteur.read(); } catch (e) { throw new Error('sauvegarde : données comprimées illisibles', { cause: e }); }
    if (lu.done) break;
    total += lu.value.length;
    if (total > borne) { lecteur.cancel().catch(() => {}); throw depasse(borne); }
    morceaux.push(lu.value);
  }
  const sortie = new Uint8Array(entete + total);
  let p = entete;
  for (const m of morceaux) { sortie.set(m, p); p += m.length; }
  return sortie;
}

/**
 * Comprime des octets avec CompressionStream('deflate-raw') quand il existe (premier octet : 1), sinon les rend tels
 * quels (premier octet : 0). Refuse (RangeError) plus de 256 Mio, que `decomprimer` refuserait avec sa borne par défaut :
 * tout ce qu'il écrit se relit.
 */
export async function comprimer(octets) {
  verifierOctets(octets, 'comprimer');
  if (octets.length > TAILLE_MAX) throw new RangeError(`sauvegarde : plus de ${TAILLE_MAX} octets à comprimer (decomprimer ne les relirait pas)`);
  let flux = null;
  try { flux = new globalThis.CompressionStream('deflate-raw'); } catch { /* absent, ou sans « deflate-raw » : tels quels */ }
  if (!flux) { const sortie = new Uint8Array(1 + octets.length); sortie.set(octets, 1); return sortie; }
  const sortie = await transformer(octets, flux, Infinity, 1);   // deflate ne grossit presque pas une entrée déjà bornée
  sortie[0] = 1;
  return sortie;
}

/**
 * Rend les octets que `comprimer` a reçus. N'en produit jamais plus de `borne` (par défaut 256 Mio, la plus grande partie
 * qu'`encoder` écrit) : une archive piégée est refusée (RangeError) sans faire réserver la mémoire sans fin.
 */
export async function decomprimer(octets, borne = TAILLE_MAX) {
  verifierOctets(octets, 'decomprimer');
  if (!Number.isSafeInteger(borne) || borne < 1) throw new RangeError('sauvegarde : la borne de décompression est un nombre entier d\'octets, au moins 1');
  if (octets.length === 0) throw new Error('sauvegarde : rien à décomprimer');
  const mode = octets[0], donnees = octets.subarray(1);
  if (mode === 0) { if (donnees.length > borne) throw depasse(borne); return new Uint8Array(donnees); }
  if (mode !== 1) throw new Error(`sauvegarde : compression inconnue (${mode})`);
  let flux;
  try { flux = new globalThis.DecompressionStream('deflate-raw'); }
  catch { throw new Error('sauvegarde : ce navigateur ne sait pas décomprimer cette partie (deflate-raw)'); }
  return transformer(donnees, flux, borne, 0);
}

// ---------------------------------------------------------------- le conteneur de version 2 (J2, § 3.8)

/** La version du conteneur de la partie (§ 3.8) et la taille de son en-tête (magie, version, longueur, somme). */
export const VERSION_CONTENEUR = 2, ENTETE_CONTENEUR = 16;

/**
 * Le conteneur PLSM 2 (voir l'en-tête du fichier) : `campagne` ({ rang, graine, porte, essais }, celle de campagne.js) et
 * `etat` (les octets écrits par copierEtat : un Uint8Array, ou un ArrayBuffer pris en entier). Rend un Uint8Array neuf.
 */
export function encoderPartie(campagne, etat) {
  if (!PETIT_BOUTISTE) throw new Error(GROS_BOUTISTE);
  const e = etat instanceof ArrayBuffer ? new Uint8Array(etat) : etat;
  verifierOctets(e, 'encoderPartie');
  const total = ENTETE_CONTENEUR + TAILLE_BLOC_CAMPAGNE + e.length;
  if (total > TAILLE_MAX) throw new RangeError(`sauvegarde : partie trop grande (${total} octets, au plus ${TAILLE_MAX})`);
  const octets = new Uint8Array(total), vue = new DataView(octets.buffer);
  octets.set(SIGNATURE);
  vue.setUint32(4, VERSION_CONTENEUR, true); vue.setUint32(8, total, true);
  ecrireBlocCampagne(campagne, vue, ENTETE_CONTENEUR);
  octets.set(e, ENTETE_CONTENEUR + TAILLE_BLOC_CAMPAGNE);
  vue.setUint32(12, empreinte(octets.subarray(ENTETE_CONTENEUR)), true);
  return octets;
}

/**
 * Relit une partie de la page : le conteneur PLSM 2 d'encoderPartie, ou celui de version 1 du J1 (encoder, description
 * { format : 'creux', nom, tic, octets }). Rend `{ version, campagne, etat, nom, tic }` : campagne relue avec ses `lieux`
 * (au rang 0, rien de porté, graine de l'état, pour la version 1) ; etat, un ArrayBuffer propre pour restaurerPartie.
 * Refuse (Error, en français) une signature fausse, une version inconnue, un fichier tronqué ou trop long, une somme
 * fausse, un bloc de campagne faux ou un état illisible.
 */
export function decoderPartie(octets, { lieux = null } = {}) {
  verifierOctets(octets, 'decoderPartie');
  if (!PETIT_BOUTISTE) throw new Error(GROS_BOUTISTE);
  const n = octets.length, vue = new DataView(octets.buffer, octets.byteOffset, n);
  for (let i = 0; i < 4 && i < n; i++) if (octets[i] !== SIGNATURE[i]) throw new Error('sauvegarde : signature fausse, ce n\'est pas une partie de PLASMODE');
  if (n < 8) throw tronque(n);
  const version = vue.getUint32(4, true);
  if (version === VERSION) {
    const d = decoder(octets);
    if (d === null || typeof d !== 'object' || d.format !== 'creux' || !estOctets(d.octets)) throw incoherente('une partie de version 1 porte { format : « creux », nom, tic, octets }');
    const etat = d.octets.buffer.slice(d.octets.byteOffset, d.octets.byteOffset + d.octets.byteLength), t = enteteCreux(etat);
    const campagne = lireBlocVide(t.graine, lieux);
    return { version, campagne, etat, nom: t.nom, tic: t.tic };
  }
  if (version !== VERSION_CONTENEUR) throw new Error(`sauvegarde : version du format inconnue (${version})`);
  if (n < ENTETE_CONTENEUR) throw tronque(n);
  const total = vue.getUint32(8, true);
  if (n < total) throw tronque(n, total);
  if (n > total) throw new Error(`sauvegarde : fichier trop long (${n} octets, ${total} annoncés)`);
  if (n < ENTETE_CONTENEUR + TAILLE_BLOC_CAMPAGNE) throw tronque(n);
  if (vue.getUint32(12, true) !== empreinte(octets.subarray(ENTETE_CONTENEUR))) throw new Error('sauvegarde : somme de contrôle fausse, le fichier est abîmé');
  const campagne = lireBlocCampagne(vue, ENTETE_CONTENEUR, { lieux });
  const debut = octets.byteOffset + ENTETE_CONTENEUR + TAILLE_BLOC_CAMPAGNE;
  const etat = octets.buffer.slice(debut, octets.byteOffset + n), t = enteteCreux(etat);
  return { version, campagne, etat, nom: t.nom, tic: t.tic };
}

// la campagne d'une partie de version 1 : au rang 0, rien de porté, la graine de l'état
function lireBlocVide(graine, lieux) {
  const v = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE));
  ecrireBlocCampagne({ rang: 0, graine: Number.isInteger(graine) && graine >= 1 ? graine >>> 0 : 1, porte: null, essais: 0 }, v, 0);
  return lireBlocCampagne(v, 0, { lieux });
}
