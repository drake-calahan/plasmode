// Fourchettes des critères de la peau sur n tirages (cahier du J2, § 2.3 H : « chaque critère à moins de 10 % de son seuil a
// sa fourchette sur au moins 5 tirages »). Lit les sorties JSON des scripts du banc (une par tirage, rangées dans shots/) et
// rend, par critère, instant et classe, le pire et le meilleur, le seuil, « tenu » (la fourchette entière du bon côté) et
// « proche » (à moins de 10 % du seuil).
//   node tools/banc/peau-fourchettes.mjs crit <profil> fichier…     sorties de peau-criteres.mjs …&court (C1, C3, C4, C5, C6,
//                                                                    agents hors des cellules vivantes)
//   node tools/banc/peau-fourchettes.mjs dent <profil> fichier…     sorties de dentelle-court.mjs (C2, très clairs de J2-71)
// profil : tel, bas ou pc (les seuils de C2 et de J2-71 en dépendent : téléphone et cran bas contre la v1 du téléphone).
import { readFileSync } from 'node:fs';
import { fourchette, presDuSeuil, jugerFront } from './peau-mesures.mjs';

// J2-70 : seuils absolus tirés des médianes de la v1 (docs/v2/peau.md) ; J2-71 : très clairs ≤ 1,5 fois la v1
export const SEUILS_C2 = {
  tel: { lum: 0.608, clairs: 0.190, parois: [6.9, 15.5], part: 0.043, taille: [172, 388], clairsMax: 0.429 },
  pc: { lum: 0.561, clairs: 0.175, parois: [1.3, 3], part: 0.013, taille: [99, 223], clairsMax: 0.395 },
};
SEUILS_C2.bas = SEUILS_C2.tel;

const lire = f => { const t = readFileSync(f, 'utf8').replace(/^﻿/, ''); const i = t.indexOf('{'); return JSON.parse(t.slice(i, t.lastIndexOf('}') + 1)); };
const ligne = (nom, valeurs, seuil, sens) => {
  const f = fourchette(valeurs), r = x => (x === null ? null : +x.toFixed(4));
  const tenu = f.min === null ? false : Array.isArray(seuil) ? f.min >= seuil[0] && f.max <= seuil[1] : sens === '>=' ? f.min >= seuil : f.max <= seuil;
  const proche = Array.isArray(seuil) ? presDuSeuil(f, seuil[0], '>=') || presDuSeuil(f, seuil[1], '<=') : presDuSeuil(f, seuil, sens);
  return { critere: nom, min: r(f.min), max: r(f.max), n: f.n, seuil, tenu, proche };
};

/** Les lignes des critères mesurés par peau-criteres.mjs (&court), d'une liste de sorties (un objet par tirage). */
export function lignesCriteres(sorties) {
  const out = [], instants = Object.keys(sorties[0].instants);
  for (const t of instants) {
    const v = sorties.map(s => s.instants[t]);
    if (v[0].C1 !== undefined) out.push(ligne(`C1 ${t} s`, v.map(x => x.C1), 0.37, '<='));
    if (v[0].C3) {
      out.push(ligne(`C3 tissu ${t} s`, v.map(x => x.C3.image[0]), 0.99, '>='));
      out.push(ligne(`C3 veines ${t} s`, v.map(x => x.C3.image[1]), 0.99, '>='));
      out.push(ligne(`C3 distance ${t} s`, v.map(x => x.C3.image[2]), 1.5, '<='));
      out.push(ligne(`C4 matière au-delà de 1,5 cellule ${t} s`, v.map(x => x.C3.C4[0]), 0, '<='));
      out.push(ligne(`agents hors des cellules vivantes ${t} s`, v.map(x => x.C3.horsCorps), 0.2, '<='));
    }
    if (v[0].C5) out.push(ligne(`C5 ${t} s (pire des phases)`, v.map(x => Math.min(...x.C5)), Number(t) >= 577 ? 1.6 : 1.5, '>='));
    if (v[0].C6) {
      out.push(ligne(`C6 ${t} s (pire)`, v.map(x => Math.max(...x.C6.map(p => p[1] ?? 0))), 1.6, '<='));
      out.push(ligne(`C6 ${t} s troncs mesurés (sur 5)`, v.map(x => Math.min(...x.C6.map(p => p[3]))), 5, '>='));
    }
  }
  return out;
}

/** Les lignes de C2 et des très clairs (J2-71) d'une liste de sorties de dentelle-court.mjs, pour un profil. */
export function lignesDentelle(sorties, profil) {
  const S = SEUILS_C2[profil], out = [], etats = Object.keys(sorties[0].etats);
  for (const classe of ['tout', 'tissu', 'veines', 'troncs', 'franc']) {
    const v = k => sorties.flatMap(s => etats.map(e => { const c = s.etats[e][classe]; return c ? c[k] : null; }));
    out.push(ligne(`C2 ${classe} luminance`, v(0), S.lum, '>='));
    out.push(ligne(`C2 ${classe} très clairs`, v(1), S.clairs, '>='));
    out.push(ligne(`J2-71 ${classe} très clairs`, v(1), S.clairsMax, '<='));
    out.push(ligne(`C2 ${classe} parois (px)`, v(2), S.parois));
    out.push(ligne(`C2 ${classe} part des trous`, v(3), S.part, '>='));
    out.push(ligne(`C2 ${classe} taille des trous (px)`, v(4), S.taille));
  }
  return out;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const [mode, profil, ...fichiers] = process.argv.slice(2);
  const sorties = fichiers.map(lire);
  if (mode === 'front') {                                   // C7 (J2-76) : chaque fichier est une poussée suivie (peau-front.mjs)
    const j = jugerFront(sorties.map(s => s.serie || []));
    console.log(`${j.tenu ? 'tenu ' : 'MANQUE'}  C7 : ${j.allumees} allumées sur ${j.poussees} ; garde au pire ${j.gardeMin === null ? '-' : j.gardeMin.toFixed(3)} (seuil 0,8, 3 poussées au moins)`);
    for (const [k, g] of j.garde.entries()) console.log(`  ${fichiers[k].split(/[\\/]/).pop()} : allumée à ${(sorties[k].allume80 ?? '-')} s ; garde ${g.map(x => x.toFixed(2)).join(' ')}`);
    process.exit(0);
  }
  const lignes = mode === 'dent' ? lignesDentelle(sorties, profil) : lignesCriteres(sorties);
  for (const l of lignes) console.log(`${l.tenu ? 'tenu ' : 'MANQUE'}${l.proche ? ' proche' : '       '}  ${l.critere} : ${l.min} à ${l.max} (n ${l.n}) ; seuil ${JSON.stringify(l.seuil)}`);
}
