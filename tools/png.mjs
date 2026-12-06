// Écriture d'images PNG (RVB, 8 bits) sans dépendance : filtre nul sur chaque ligne, compression zlib de Node.
//   import { encoderPNG, ecrirePNG } from './png.mjs'
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const TABLE_CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
function crc(octets) { let c = -1; for (let i = 0; i < octets.length; i++) c = TABLE_CRC[(c ^ octets[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function morceau(type, donnees) {
  const o = Buffer.alloc(12 + donnees.length);
  o.writeUInt32BE(donnees.length, 0); o.write(type, 4, 'ascii'); donnees.copy(o, 8);
  o.writeUInt32BE(crc(o.subarray(4, 8 + donnees.length)), 8 + donnees.length);
  return o;
}

/** Encode une image RVB (`rvb` : largeur × hauteur × 3 octets, ligne par ligne) en PNG ; rend un Buffer. */
export function encoderPNG(largeur, hauteur, rvb) {
  if (rvb.length !== largeur * hauteur * 3) throw new RangeError('png : taille des pixels incohérente');
  const brut = Buffer.alloc((largeur * 3 + 1) * hauteur);
  for (let y = 0; y < hauteur; y++) { brut[y * (largeur * 3 + 1)] = 0; Buffer.from(rvb.buffer, rvb.byteOffset + y * largeur * 3, largeur * 3).copy(brut, y * (largeur * 3 + 1) + 1); }
  const entete = Buffer.alloc(13);
  entete.writeUInt32BE(largeur, 0); entete.writeUInt32BE(hauteur, 4); entete[8] = 8; entete[9] = 2;   // 8 bits, RVB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), morceau('IHDR', entete), morceau('IDAT', deflateSync(brut, { level: 6 })), morceau('IEND', Buffer.alloc(0))]);
}

/** Écrit une image RVB dans le fichier `chemin` (les dossiers manquants sont créés). */
export function ecrirePNG(chemin, largeur, hauteur, rvb) {
  mkdirSync(path.dirname(chemin), { recursive: true });
  writeFileSync(chemin, encoderPNG(largeur, hauteur, rvb));
}
