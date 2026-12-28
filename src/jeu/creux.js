// PLASMODE v2 — l'état d'une partie au format creux (cahier du jalon 1, § 3.3 et § 3.8), que copierEtat (partie.js) écrit
// dans un tampon préalloué, sans allocation, et que restaurerPartie relit. Il garde :
// - les champs déclarés du monde et des organismes, chacun sous la forme d'une carte de bits (une par valeur : 1 si elle
//   diffère de la valeur par défaut du champ) suivie des seules valeurs qui en diffèrent : les champs des cellules
//   vivantes, les champs non nuls des cellules libres (cicatrices) et le sol en plages de zéros y passent sans cas à part ;
// - org.liste dans son ordre exact ;
// - l'état simple (monde.etat, org.P, org.etat, file d'attente et journal du monde, journal de la partie), écrit valeur par
//   valeur (nombre, texte, booléen, null, indéfini, liste, objet simple, tableau typé) ;
// - un en-tête : signature, version, longueur écrite, nom du lieu (32 caractères au plus), graine, tic, pic.
// Petit-boutiste. La taille au plus (tailleCreux) est fixe pour une maille : les champs y comptent en entier, l'état simple
// pour ETAT_SIMPLE_MAX octets (au-delà, copierEtat lève une RangeError).
//
// Version 2 (cahier du jalon 2, § 3.3 et § 3.7) : l'état du J2 s'ajoute, monde.etatJ2 après le journal de la partie,
// org.etatJ2 après org.etat, et les champs j2 parmi les tableaux déclarés. Un état de version 1 (J1) se relit : il n'a ni
// ces racines ni ces champs, que restaurer remplit de leurs valeurs de chargement.
//
// Version 3 (décision 91 a du cahier du jalon 2) : le travail gardé (monde.gardes, travailGarde de monde.js : `sK`, la
// satisfaction de chaque nutriment au dernier transport, lue au tic suivant) suit les tableaux déclarés, sous la même forme
// creuse (défaut 0). Un état de version 1 ou 2 se relit : il ne l'a pas, et restaurer le met à 0. L'empreinte ne le lit pas.
//
// Version 4 (cahier du jalon 3, partie 1 § 5.2 ; lot C1, J3-02) : les champs de l'acte II (déclarés j3 : typeTissu,
// mtEcart) prennent leur place parmi les tableaux déclarés. Un état de version 1 à 3 se relit : il ne les a pas, et
// restaurer les met à leur valeur de chargement.

export const SIGNATURE_CREUX = 0x45534c50;   // « PLSE »
//
// Version 5 (cahier du jalon 3, décision 101 e ; lot R5) : org.etatJ2.prise devient par paire (5 nombres, indice =
// l'organisme qui a pris). La forme de l'état simple ne change pas (il s'écrit valeur par valeur) : la version dit
// seulement qu'un état de version 1 à 4 porte un seul nombre, que restaurer remet à l'indice du joueur (corps.js).

//
// Version 6 (sprint S1, docs/v2/s1/SPEC.md § 2 ; lot S1-1a) : les champs d'organisme du service des épingles (déclarés s1 :
// epingleDabord, tenuesEpingles, sansProgres… corps.js) prennent leur place parmi les tableaux déclarés, qui sont rangés
// sans leur nom. Un état de version 1 à 5 se relit : il ne les a pas, et restaurer les met à leur valeur de chargement.

export const VERSION_CREUX = 6;
const VERSIONS_LUES = [1, 2, 3, 4, 5, 6];
/** Place réservée à l'état simple (octets). */
export const ETAT_SIMPLE_MAX = 1 << 20;
const NOM_MAX = 32, ENTETE = 16 + 2 * NOM_MAX + 16;

// étiquettes des valeurs de l'état simple
const V_NULL = 0, V_FAUX = 1, V_VRAI = 2, V_NOMBRE = 3, V_TEXTE = 4, V_LISTE = 5, V_OBJET = 6, V_INDEFINI = 7;
const V_F64 = 8, V_F32 = 9, V_I32 = 10, V_U32 = 11, V_I16 = 12, V_U16 = 13, V_I8 = 14, V_U8 = 15;
const TYPES = [Float64Array, Float32Array, Int32Array, Uint32Array, Int16Array, Uint16Array, Int8Array, Uint8Array];
const OCTETS = [8, 4, 4, 4, 2, 2, 1, 1];

function genre(t) { for (let g = 0; g < TYPES.length; g++) if (t instanceof TYPES[g]) return g; return -1; }

// Les tableaux déclarés d'un monde, dans l'ordre : { t (le tableau), defaut, g (genre) } ; ceux des organismes à la suite.
function tableauxDe(monde, version = VERSION_CREUX) {
  const l = [];
  for (const c of monde.champs) {
    if ((c.j2 && version < 2) || (c.j3 && version < 4)) continue;   // (un état de version 1 n'a pas les champs du J2, ni un état de version 1 à 3 ceux de l'acte II)
    if (c.nutriment) for (let k = 0; k < monde.K; k++) l.push({ nom: c.nom, k, org: 0, defaut: c.defaut, t: monde[c.nom][k] });
    else l.push({ nom: c.nom, k: -1, org: 0, defaut: c.defaut, t: monde[c.nom] });
  }
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id];
    for (const c of monde.champsOrganisme) if (!((c.j2 && version < 2) || (c.j3 && version < 4) || (c.s1 && version < 6))) l.push({ nom: c.nom, k: -1, org: id, defaut: c.defaut, t: org[c.nom] });
  }
  // le travail gardé (version 3), org −1
  if (version >= 3) for (const nom of monde.gardes) {
    const t = monde.travail[nom];
    if (Array.isArray(t)) for (let k = 0; k < t.length; k++) l.push({ nom, k, org: -1, defaut: 0, t: t[k] });
    else l.push({ nom, k: -1, org: -1, defaut: 0, t });
  }
  for (const e of l) { e.g = genre(e.t); if (e.g < 0) throw new TypeError(`creux : champ ${e.nom} d'un type inconnu`); }
  return l;
}

/** Le nombre d'octets que ecrireCreux écrit au plus pour ce monde (fixe pour une maille et ses règles). */
export function tailleCreux(monde) {
  let n = ENTETE + ETAT_SIMPLE_MAX + 64;
  for (const e of tableauxDe(monde)) n += ((e.t.length + 7) >> 3) + e.t.length * OCTETS[e.g];
  n += (monde.organismes.length - 1) * (4 + 4 * monde.N);
  return n;
}

/**
 * Un écrivain d'état creux pour ce monde (les listes de ses tableaux, faites une fois). ecrire(entete, journalPartie,
 * tampon) écrit l'état dans tampon (ArrayBuffer d'au moins tailleCreux octets) et rend le nombre d'octets écrits.
 */
export function creerEcrivainCreux(monde) {
  const tableaux = tableauxDe(monde), vues = new WeakMap();
  let dv = null, octets = null, o = 0, fin = 0;
  // passage d'un nombre à virgule par un Float64Array : son écriture ne met pas le nombre en boîte, même avant que le
  // moteur n'optimise le code qui le lit (une plateforme gros-boutiste inverse l'ordre des octets)
  const S = new Float64Array(1), SB = new Uint8Array(S.buffer);
  const PETIT = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  const B = PETIT
    ? oo => { octets[oo] = SB[0]; octets[oo + 1] = SB[1]; octets[oo + 2] = SB[2]; octets[oo + 3] = SB[3]; octets[oo + 4] = SB[4]; octets[oo + 5] = SB[5]; octets[oo + 6] = SB[6]; octets[oo + 7] = SB[7]; return oo + 8; }
    : oo => { octets[oo] = SB[7]; octets[oo + 1] = SB[6]; octets[oo + 2] = SB[5]; octets[oo + 3] = SB[4]; octets[oo + 4] = SB[3]; octets[oo + 5] = SB[2]; octets[oo + 6] = SB[1]; octets[oo + 7] = SB[0]; return oo + 8; };

  const depasse = () => { throw new RangeError(`creux : l'état dépasse la place réservée (${fin} octets)`); };
  const place = n => { if (o + n > fin) depasse(); };
  const u8 = v => { place(1); dv.setUint8(o, v); o += 1; };
  const u32 = v => { place(4); dv.setUint32(o, v, true); o += 4; };
  function texte(s) { const n = s.length; u32(n); place(2 * n); for (let a = 0; a < n; a++) { dv.setUint16(o, s.charCodeAt(a), true); o += 2; } }
  function brut(t, g) {
    const n = t.length; u32(n); place(n * OCTETS[g]);
    for (let a = 0; a < n; a++) ecrireType(g, t[a]);
  }
  function ecrireType(g, v) {
    switch (g) {
      case 0: dv.setFloat64(o, v, true); o += 8; break;
      case 1: dv.setFloat32(o, v, true); o += 4; break;
      case 2: dv.setInt32(o, v, true); o += 4; break;
      case 3: dv.setUint32(o, v, true); o += 4; break;
      case 4: dv.setInt16(o, v, true); o += 2; break;
      case 5: dv.setUint16(o, v, true); o += 2; break;
      case 6: dv.setInt8(o, v); o += 1; break;
      default: dv.setUint8(o, v); o += 1; break;
    }
  }
  // L'écriture générique d'une valeur. Elle n'alloue rien, sauf pour lire un nombre à virgule rangé dans un objet ou une
  // liste (le moteur le met alors en boîte) : les écrivains compilés ci-dessous font ces lectures-là.
  function valeur(v, profondeur) {
    if (profondeur > 64) throw new RangeError('creux : état simple imbriqué de plus de 64 niveaux');
    if (v === null) { u8(V_NULL); return; }
    if (v === undefined) { u8(V_INDEFINI); return; }
    const t = typeof v;
    if (t === 'boolean') { u8(v ? V_VRAI : V_FAUX); return; }
    if (t === 'number') { place(9); dv.setUint8(o, V_NOMBRE); dv.setFloat64(o + 1, v, true); o += 9; return; }
    if (t === 'string') { u8(V_TEXTE); texte(v); return; }
    if (t !== 'object') throw new TypeError(`creux : valeur non enregistrable (${t})`);
    if (Array.isArray(v)) { u8(V_LISTE); const n = v.length; u32(n); for (let a = 0; a < n; a++) valeur(v[a], profondeur + 1); return; }
    if (ArrayBuffer.isView(v)) { const g = genre(v); if (g < 0) throw new TypeError('creux : tableau typé non enregistrable'); u8(V_F64 + g); brut(v, g); return; }
    u8(V_OBJET);
    let n = 0;
    for (const cle in v) if (Object.prototype.hasOwnProperty.call(v, cle)) n++;
    u32(n);
    for (const cle in v) if (Object.prototype.hasOwnProperty.call(v, cle)) { texte(cle); valeur(v[cle], profondeur + 1); }
  }
  // Points d'entrée des écrivains compilés : ils passent et reçoivent la position o.
  const V = (v, oo, profondeur) => { o = oo; valeur(v, profondeur); return o; };
  const T = (s, oo) => { o = oo; texte(s); return o; };
  let aRecompiler = false;
  const echec = () => { aRecompiler = true; };
  // vrai si v est un objet simple dont les clés propres énumérées sont exactement K, dans cet ordre (sans allocation)
  function cles(v, K) {
    if (v === null || typeof v !== 'object' || Array.isArray(v) || ArrayBuffer.isView(v)) return false;
    let i = 0;
    for (const cle in v) if (Object.prototype.hasOwnProperty.call(v, cle)) { if (i >= K.length || cle !== K[i]) return false; i++; }
    return i === K.length;
  }

  // Un écrivain compilé pour une racine de l'état simple (monde.etat, org.P…) : du code qui lit chaque clé connue par son
  // nom, de sorte que le moteur lise les nombres à virgule sans boîte. Il écrit exactement les octets de valeur() ; une
  // clé ajoutée ou retirée, une liste d'une autre longueur, une valeur d'un autre type passent par valeur() (et la racine
  // est recompilée à l'appel suivant). Sans Function (politique de sécurité du navigateur), tout passe par valeur().
  function compiler(exemple) {
    const consts = [], fonctions = [];
    // une fonction par objet ou liste (de petites fonctions, que le moteur optimise vite), qui rend la position o
    function fonction(v, d) {
      const i = fonctions.length;
      fonctions.push('');
      let nv = 0;
      const c = code(v, 'r', d);
      fonctions[i] = `function f${i}(r, dv, o, fin) {\n${c}return o;\n}\n`;
      return i;
      function code(v, x, d) {
        if (typeof v === 'number') {
          return `if (typeof ${x} === 'number') { if (o + 9 > fin) depasse(); dv.setUint8(o, ${V_NOMBRE}); S[0] = ${x}; o = B(o + 1); } else o = V(${x}, o, ${d});\n`;
        }
        if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v) || d >= 64) return `o = V(${x}, o, ${d});\n`;
        if (x !== 'r') return `o = f${fonction(v, d)}(${x}, dv, o, fin);\n`;
        if (Array.isArray(v)) {
          const n = v.length;
          if (v.every(e => typeof e === 'number')) {
            const e = `v${nv++}`;
            return `if (Array.isArray(r)) { const n = r.length; if (o + 5 + 9 * n > fin) depasse(); dv.setUint8(o, ${V_LISTE}); dv.setUint32(o + 1, n, true); o += 5;\n` +
              `for (let a = 0; a < n; a++) { const ${e} = r[a]; if (typeof ${e} === 'number') { dv.setUint8(o, ${V_NOMBRE}); S[0] = ${e}; o = B(o + 1); } else o = V(${e}, o, ${d + 1}); } } else o = V(r, o, ${d});\n`;
          }
          if (n > 64) return `o = V(r, o, ${d});\n`;
          let c = `if (Array.isArray(r) && r.length === ${n}) { if (o + 5 > fin) depasse(); dv.setUint8(o, ${V_LISTE}); dv.setUint32(o + 1, ${n}, true); o += 5;\n`;
          for (let a = 0; a < n; a++) { const y = `v${nv++}`; c += `{ const ${y} = r[${a}];\n${code(v[a], y, d + 1)}}\n`; }
          return c + `} else o = V(r, o, ${d});\n`;
        }
        const K = [];
        for (const cle in v) if (Object.prototype.hasOwnProperty.call(v, cle)) K.push(cle);
        const k = consts.length; consts.push(K);
        let c = `if (cles(r, C[${k}])) { if (o + 5 > fin) depasse(); dv.setUint8(o, ${V_OBJET}); dv.setUint32(o + 1, ${K.length}, true); o += 5;\n`;
        for (let a = 0; a < K.length; a++) {
          const y = `v${nv++}`;
          c += `o = T(C[${k}][${a}], o);\n{ const ${y} = r[${JSON.stringify(K[a])}];\n${code(v[K[a]], y, d + 1)}}\n`;
        }
        return c + `} else { echec(); o = V(r, o, ${d}); }\n`;
      }
    }
    fonction(exemple, 0);
    try {
      const f = new Function('C', 'V', 'T', 'cles', 'echec', 'depasse', 'S', 'B', `${fonctions.join('')}return f0;`);
      return f(consts, V, T, cles, echec, depasse, S, B);
    } catch (e) {
      if (!(e instanceof EvalError)) throw e;
      return (r, d, oo) => V(r, oo, 0);
    }
  }
  // les racines de l'état simple, dans l'ordre d'écriture, et leurs écrivains
  const racines = (journalPartie) => {
    const l = [monde.etat, monde.attente, monde.journal, journalPartie, monde.etatJ2];
    for (let id = 1; id < monde.organismes.length; id++) l.push(monde.organismes[id].P, monde.organismes[id].etat, monde.organismes[id].etatJ2);
    return l;
  };
  let ecrivains = null;

  // un tableau déclaré : carte de bits des valeurs différentes du défaut, puis ces valeurs (une fonction par type de
  // tableau, pour que la lecture des éléments reste d'un seul type)
  // (un zéro négatif diffère du défaut 0 : il est gardé tel quel ; la carte est écrite octet par octet)
  function creuxF64(t, defaut) {
    const n = t.length, nb = (n + 7) >> 3;
    place(nb + n * 8);
    let c = o; o += nb;
    for (let a0 = 0; a0 < n; a0 += 8, c++) {
      const a1 = a0 + 8 < n ? a0 + 8 : n;
      let m = 0;
      for (let a = a0; a < a1; a++) { const v = t[a]; if (v !== defaut || (v === 0 && 1 / v < 0)) { m |= 1 << (a - a0); dv.setFloat64(o, v, true); o += 8; } }
      dv.setUint8(c, m);
    }
  }
  function creuxF32(t, defaut) {
    const n = t.length, nb = (n + 7) >> 3;
    place(nb + n * 4);
    let c = o; o += nb;
    for (let a0 = 0; a0 < n; a0 += 8, c++) {
      const a1 = a0 + 8 < n ? a0 + 8 : n;
      let m = 0;
      for (let a = a0; a < a1; a++) { const v = t[a]; if (v !== defaut || (v === 0 && 1 / v < 0)) { m |= 1 << (a - a0); dv.setFloat32(o, v, true); o += 4; } }
      dv.setUint8(c, m);
    }
  }
  function creuxI32(t, defaut) {
    const n = t.length, nb = (n + 7) >> 3;
    place(nb + n * 4);
    let c = o; o += nb;
    for (let a0 = 0; a0 < n; a0 += 8, c++) {
      const a1 = a0 + 8 < n ? a0 + 8 : n;
      let m = 0;
      for (let a = a0; a < a1; a++) { const v = t[a]; if (v !== defaut) { m |= 1 << (a - a0); dv.setInt32(o, v, true); o += 4; } }
      dv.setUint8(c, m);
    }
  }
  function creuxU32(t, defaut) {
    const n = t.length, nb = (n + 7) >> 3;
    place(nb + n * 4);
    let c = o; o += nb;
    for (let a0 = 0; a0 < n; a0 += 8, c++) {
      const a1 = a0 + 8 < n ? a0 + 8 : n;
      let m = 0;
      for (let a = a0; a < a1; a++) { const v = t[a]; if (v !== defaut) { m |= 1 << (a - a0); dv.setUint32(o, v, true); o += 4; } }
      dv.setUint8(c, m);
    }
  }
  function creuxI16(t, defaut) {
    const n = t.length, nb = (n + 7) >> 3;
    place(nb + n * 2);
    let c = o; o += nb;
    for (let a0 = 0; a0 < n; a0 += 8, c++) {
      const a1 = a0 + 8 < n ? a0 + 8 : n;
      let m = 0;
      for (let a = a0; a < a1; a++) { const v = t[a]; if (v !== defaut) { m |= 1 << (a - a0); dv.setInt16(o, v, true); o += 2; } }
      dv.setUint8(c, m);
    }
  }
  function creuxU16(t, defaut) {
    const n = t.length, nb = (n + 7) >> 3;
    place(nb + n * 2);
    let c = o; o += nb;
    for (let a0 = 0; a0 < n; a0 += 8, c++) {
      const a1 = a0 + 8 < n ? a0 + 8 : n;
      let m = 0;
      for (let a = a0; a < a1; a++) { const v = t[a]; if (v !== defaut) { m |= 1 << (a - a0); dv.setUint16(o, v, true); o += 2; } }
      dv.setUint8(c, m);
    }
  }
  function creuxI8(t, defaut) {
    const n = t.length, nb = (n + 7) >> 3;
    place(nb + n * 1);
    let c = o; o += nb;
    for (let a0 = 0; a0 < n; a0 += 8, c++) {
      const a1 = a0 + 8 < n ? a0 + 8 : n;
      let m = 0;
      for (let a = a0; a < a1; a++) { const v = t[a]; if (v !== defaut) { m |= 1 << (a - a0); dv.setInt8(o, v); o += 1; } }
      dv.setUint8(c, m);
    }
  }
  function creuxU8(t, defaut) {
    const n = t.length, nb = (n + 7) >> 3;
    place(nb + n * 1);
    let c = o; o += nb;
    for (let a0 = 0; a0 < n; a0 += 8, c++) {
      const a1 = a0 + 8 < n ? a0 + 8 : n;
      let m = 0;
      for (let a = a0; a < a1; a++) { const v = t[a]; if (v !== defaut) { m |= 1 << (a - a0); dv.setUint8(o, v); o += 1; } }
      dv.setUint8(c, m);
    }
  }
  const CREUX = [creuxF64, creuxF32, creuxI32, creuxU32, creuxI16, creuxU16, creuxI8, creuxU8];
  for (const x of tableaux) x.ecrire = CREUX[x.g];

  function ecrire(entete, journalPartie, tampon) {
    if (!(tampon instanceof ArrayBuffer)) throw new TypeError('creux : le tampon est un ArrayBuffer');
    let v = vues.get(tampon);
    if (v === undefined) { v = { dv: new DataView(tampon), octets: new Uint8Array(tampon) }; vues.set(tampon, v); }
    dv = v.dv; octets = v.octets; fin = tampon.byteLength; o = 0;
    place(ENTETE);
    dv.setUint32(0, SIGNATURE_CREUX, true); dv.setUint32(4, VERSION_CREUX, true); dv.setUint32(8, 0, true);
    const nom = entete.nom, ln = nom.length < NOM_MAX ? nom.length : NOM_MAX;
    dv.setUint32(12, ln, true);
    for (let a = 0; a < NOM_MAX; a++) dv.setUint16(16 + 2 * a, a < ln ? nom.charCodeAt(a) : 0, true);
    const e = 16 + 2 * NOM_MAX;
    dv.setInt32(e, entete.graine, true); dv.setInt32(e + 4, entete.tic, true); dv.setInt32(e + 8, entete.pic, true); dv.setUint32(e + 12, 0, true);
    o = ENTETE;
    // le monde : nombres, état simple
    place(8 * (3 + 2 * monde.K) + 8);
    dv.setFloat64(o, monde.dt, true); dv.setFloat64(o + 8, monde.bruitLongueur, true);
    dv.setInt32(o + 16, monde.graine, true); dv.setInt32(o + 20, monde.tic, true); dv.setFloat64(o + 24, monde.alea.etat, true);
    o += 32;
    for (let k = 0; k < monde.K; k++) { dv.setFloat64(o, monde.brule[k], true); o += 8; }
    for (let k = 0; k < monde.K; k++) { dv.setFloat64(o, monde.apporte[k], true); o += 8; }
    if (ecrivains === null || aRecompiler) { ecrivains = racines(journalPartie).map(compiler); aRecompiler = false; }
    o = ecrivains[0](monde.etat, dv, o, fin);
    o = ecrivains[1](monde.attente, dv, o, fin);
    o = ecrivains[2](monde.journal, dv, o, fin);
    o = ecrivains[3](journalPartie, dv, o, fin);
    o = ecrivains[4](monde.etatJ2, dv, o, fin);
    for (let id = 1; id < monde.organismes.length; id++) {
      const org = monde.organismes[id], r = 2 + 3 * id;
      texte(org.nom); u8(org.joueur ? 1 : 0);
      o = ecrivains[r](org.P, dv, o, fin);
      o = ecrivains[r + 1](org.etat, dv, o, fin);
      o = ecrivains[r + 2](org.etatJ2, dv, o, fin);
      const n = org.n, l = org.liste; u32(n); place(4 * n);
      for (let a = 0; a < n; a++) { dv.setInt32(o, l[a], true); o += 4; }
    }
    // les tableaux déclarés
    for (let a = 0; a < tableaux.length; a++) { const x = tableaux[a]; x.ecrire(x.t, x.defaut); }
    dv.setUint32(8, o, true);
    const n = o; dv = null; octets = null;
    return n;
  }
  return { ecrire };
}

/**
 * Relit l'en-tête d'un état creux : { nom, graine, tic, pic }, ou lève une Error nommée ErreurSauvegarde (signature,
 * version, longueur).
 */
export function enteteCreux(tampon) {
  if (!(tampon instanceof ArrayBuffer) || tampon.byteLength < ENTETE) throw erreur('tampon trop court pour un état de partie');
  const dv = new DataView(tampon);
  if (dv.getUint32(0, true) !== SIGNATURE_CREUX) throw erreur('signature inconnue');
  const version = dv.getUint32(4, true);
  if (!VERSIONS_LUES.includes(version)) throw erreur(`version ${version} inconnue`);
  const total = dv.getUint32(8, true);
  if (total < ENTETE || total > tampon.byteLength) throw erreur('état tronqué');
  const ln = Math.min(dv.getUint32(12, true), NOM_MAX);
  let nom = ''; for (let a = 0; a < ln; a++) nom += String.fromCharCode(dv.getUint16(16 + 2 * a, true));
  const e = 16 + 2 * NOM_MAX;
  // la graine est écrite par setInt32 (mêmes octets) ; relue sans signe : graineDuLieu en donne au-delà de 2^31
  return { nom, graine: dv.getUint32(e, true), tic: dv.getInt32(e + 4, true), pic: dv.getInt32(e + 8, true), total, version };
}

export function erreur(message) { const e = new Error(`sauvegarde : ${message}`); e.name = 'ErreurSauvegarde'; return e; }

/**
 * Relit un état creux écrit pour un monde de mêmes maille et règles que `monde` (qui n'est pas modifié) : rend
 * { nom, graine, tic, pic, journal (celui de la partie), instantane } — un instantané que restaurer (monde.js) accepte.
 */
export function lireCreux(monde, tampon) {
  const en = enteteCreux(tampon), dv = new DataView(tampon, 0, en.total);
  let o = ENTETE;
  const lim = n => { if (o + n > en.total) throw erreur('état tronqué'); };
  const u8 = () => { lim(1); return dv.getUint8(o++); };
  const u32 = () => { lim(4); const v = dv.getUint32(o, true); o += 4; return v; };
  const i32 = () => { lim(4); const v = dv.getInt32(o, true); o += 4; return v; };
  const f64 = () => { lim(8); const v = dv.getFloat64(o, true); o += 8; return v; };
  function texte() { const n = u32(); lim(2 * n); let s = ''; for (let a = 0; a < n; a++) { s += String.fromCharCode(dv.getUint16(o, true)); o += 2; } return s; }
  function lireType(g) {
    switch (g) {
      case 0: { const v = dv.getFloat64(o, true); o += 8; return v; }
      case 1: { const v = dv.getFloat32(o, true); o += 4; return v; }
      case 2: { const v = dv.getInt32(o, true); o += 4; return v; }
      case 3: { const v = dv.getUint32(o, true); o += 4; return v; }
      case 4: { const v = dv.getInt16(o, true); o += 2; return v; }
      case 5: { const v = dv.getUint16(o, true); o += 2; return v; }
      case 6: return dv.getInt8(o++);
      default: return dv.getUint8(o++);
    }
  }
  function valeur() {
    const tag = u8();
    switch (tag) {
      case V_NULL: return null;
      case V_INDEFINI: return undefined;
      case V_FAUX: return false;
      case V_VRAI: return true;
      case V_NOMBRE: return f64();
      case V_TEXTE: return texte();
      case V_LISTE: { const n = u32(), l = []; for (let a = 0; a < n; a++) l.push(valeur()); return l; }
      case V_OBJET: { const n = u32(), r = {}; for (let a = 0; a < n; a++) { const k = texte(); const v = valeur(); Object.defineProperty(r, k, { value: v, enumerable: true, writable: true, configurable: true }); } return r; }
      default: {
        const g = tag - V_F64;
        if (g < 0 || g >= TYPES.length) throw erreur(`valeur d'étiquette ${tag} inconnue`);
        const n = u32(); lim(n * OCTETS[g]);
        const t = new TYPES[g](n); for (let a = 0; a < n; a++) t[a] = lireType(g);
        return t;
      }
    }
  }
  const s = { L: monde.L, H: monde.H, K: monde.K };
  s.dt = f64(); s.bruitLongueur = f64(); s.graine = i32(); s.tic = i32(); s.alea = f64();
  s.brule = []; for (let k = 0; k < monde.K; k++) s.brule.push(f64());
  s.apporte = []; for (let k = 0; k < monde.K; k++) s.apporte.push(f64());
  s.etat = valeur(); s.attente = valeur(); s.journal = valeur();
  const journal = valeur();
  const v2 = en.version >= 2;
  if (v2) s.etatJ2 = valeur();
  s.organismes = [];
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = { id, nom: texte(), joueur: u8() === 1, P: valeur(), etat: valeur() };
    if (v2) org.etatJ2 = valeur();
    const n = u32(); lim(4 * n);
    org.n = n; org.liste = new Int32Array(n);
    for (let a = 0; a < n; a++) { org.liste[a] = dv.getInt32(o, true); o += 4; }
    s.organismes.push(org);
  }
  s.champs = {};
  for (const e of tableauxDe(monde, en.version)) {
    const n = e.t.length, nb = (n + 7) >> 3, carte = o, t = new e.t.constructor(n);
    lim(nb); o += nb;
    if (e.defaut) t.fill(e.defaut);
    for (let a = 0; a < n; a++) if ((dv.getUint8(carte + (a >> 3)) >> (a & 7)) & 1) { lim(OCTETS[e.g]); t[a] = lireType(e.g); }
    if (e.org === 0) { if (e.k < 0) s.champs[e.nom] = t; else (s.champs[e.nom] ??= [])[e.k] = t; }
    else if (e.org < 0) { s.travail ??= {}; if (e.k < 0) s.travail[e.nom] = t; else (s.travail[e.nom] ??= [])[e.k] = t; }
    else s.organismes[e.org - 1][e.nom] = t;
  }
  return { nom: en.nom, graine: en.graine, tic: en.tic, pic: en.pic, journal, instantane: s };
}
