// Relevé du lexique : ce qu'un texte montré au joueur emploie hors de la liste close de src/interface/textes/lexique.js.
// Sert au test du lexique (tests/lexique.test.mjs) et au test des textes de chaque lieu, qui y passe tous ses textes.
//
// relever(texte, { carnet, cartes }) rend la liste des manquements, vide si le texte est conforme :
// - « renommage » : une forme refusée de RENOMMAGE, en mot entier, première lettre en majuscule ou en minuscule, au
//   singulier ou au pluriel en s ou en x, sur son premier mot pour une forme de plusieurs mots (« deux fronts », « en
//   morceaux », « les points d'articulation », « une marque Mémoire »), hors des tournures permises (sauf), écrites comme
//   dans la liste, au singulier ou au pluriel (« Fronts communs ») ; une variante qui est elle-même un terme de la liste,
//   écrite comme lui, reste permise (« Échanges », la ligne du bandeau, quand « Échange » est refusé) ; « Autotomie »
//   n'est permise que si `cartes` (cartes de la pioche et du génome) ; une forme relevée dans une autre (« Steiner » dans
//   « Jonction de Steiner ») ne l'est qu'une fois ;
// - « hors-lexique » : un mot à majuscule au milieu d'une phrase qui n'est pas un terme du lexique, ni son pluriel en s
//   ou en x (« Deux Appels au plus. ») ; les termes de plusieurs mots sont lus d'abord (« Cœur repu », « Le grand bac »,
//   et leur pluriel sur le premier mot ou sur le premier et le dernier : « Cœurs affamés »), puis chaque mot, en entier
//   ou par morceaux autour d'une apostrophe ou d'un trait d'union (« d'Éveil » : Éveil) ; un mot qui porte un chiffre
//   (T1, CH2) est un nom de structure ou un nombre, pas un mot ;
// - « carnet » (seulement si `carnet` : voix du laborantin, pages et apartés) : un terme de INTERDITS_CARNET, au singulier
//   ou au pluriel, première lettre en majuscule ou en minuscule.
// Une phrase commence au début du texte, après un retour à la ligne, après . ! ? … suivis d'un blanc, et à un guillemet
// ouvrant qui suit un deux-points (« Elle note : « Elle pousse. » ») ; les guillemets, parenthèses, crochets et tirets
// d'ouverture ne comptent pas. Espaces insécables et espaces ordinaires se valent. Un tiret, un deux-points sans guillemet,
// une virgule ou un point-virgule n'ouvrent pas de phrase : un titre et son texte se séparent par un retour à la ligne
// (« Jour 1\nBoîte 7, premier jour. »), pas par un tiret. Un nom de touche au milieu d'une phrase (« Appuie sur Espace »)
// est refusé s'il n'est pas un terme : on le met en tête de phrase (« Tab ou le bouton Lentille : … »).

import { TERMES, RENOMMAGE, INTERDITS_CARNET } from '../../src/interface/textes/lexique.js';

const LETTRE = '\\p{L}\\p{M}\\p{N}';
const BLANC = '[\\s\\u00a0\\u202f]+';
const echapper = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bout = m => echapper(m).replace(/'/g, '[\'’]');
/**
 * Motif d'une forme : mot entier, première lettre dans les deux casses (sauf `deuxCasses` faux), blancs quelconques,
 * apostrophes droites ou courbes ; avec `nombre`, le premier mot au singulier ou au pluriel en s ou en x ; `suffixe`
 * s'ajoute à la fin.
 */
function motif(forme, { deuxCasses = true, nombre = false, suffixe = '' } = {}) {
  const mots = forme.split(/\s+/), parties = mots.map(bout);
  if (nombre) parties[0] = mots[0].endsWith('s') ? bout(mots[0].slice(0, -1)) + 's?' : parties[0] + '[sx]?';
  let t = parties.join(BLANC) + suffixe;
  const premiere = forme[0];
  if (deuxCasses && premiere.toLowerCase() !== premiere.toUpperCase()) t = `[${premiere.toUpperCase()}${premiere.toLowerCase()}]${t.slice(1)}`;
  return new RegExp(`(?<![${LETTRE}])${t}(?![${LETTRE}])`, 'gu');
}
/** Plages [début, fin[ de toutes les occurrences d'une expression. */
const plages = (texte, re) => [...texte.matchAll(re)].map(m => [m.index, m.index + m[0].length]);
const dedans = (p, liste) => liste.some(([a, b]) => p[0] >= a && p[1] <= b);

const normaliser = s => s.replace(/’/g, '\'').replace(/[\s\u00a0\u202f]+/g, ' ');
const EXACTS = new Set(TERMES.map(normaliser));
// pluriel d'un mot, et variantes d'un terme de plusieurs mots : tel quel, premier mot au pluriel, premier et dernier
const pluriel = m => /[sxz]$/.test(m) ? m : m + 's';
const variantes = t => {
  const m = t.split(/\s+/), premier = [pluriel(m[0]), ...m.slice(1)], deux = [...premier.slice(0, -1), pluriel(m[m.length - 1])];
  return [m, premier, deux];
};

const REFUS = RENOMMAGE.flatMap(r => r.refuses.map(f => typeof f === 'string' ? { forme: f, sauf: [], cartes: false, unique: r.unique }
  : { forme: f.forme, sauf: f.sauf || [], cartes: !!f.cartes, unique: r.unique }))
  .map(f => ({ ...f, re: motif(f.forme, { nombre: true }),
    // une tournure permise s'écrit comme dans la liste, au singulier ou au pluriel
    reSauf: f.sauf.flatMap(s => variantes(s).map(m => motif(m.join(' '), { deuxCasses: false }))) }));

const SIMPLES = new Set(TERMES.filter(t => !/\s/.test(t)).map(normaliser));
// termes de plusieurs mots, les plus longs d'abord (« Appel de route » avant « Appel »)
const COMPOSES = TERMES.filter(t => /\s/.test(t)).sort((a, b) => b.length - a.length || (a < b ? -1 : 1))
  .flatMap(variantes)
  .map(m => new RegExp(`(?<![${LETTRE}])${m.map(bout).join(BLANC)}(?![${LETTRE}])`, 'gu'));
/** Vrai si le mot est un terme simple du lexique ou son pluriel en s ou en x. */
const terme = mot => { const n = normaliser(mot); return SIMPLES.has(n) || (/[sx]$/.test(n) && SIMPLES.has(n.slice(0, -1))); };
const INTERDITS = INTERDITS_CARNET.map(t => ({ terme: t, re: motif(t, { suffixe: t.endsWith('eau') ? '[sx]?' : 's?' }) }));

const majuscule = c => c !== c.toLowerCase() && c === c.toUpperCase();
/** Vrai si le mot qui commence en `i` ouvre une phrase. */
function debutDePhrase(texte, i) {
  let j = i - 1, blanc = false, guillemet = false;
  for (; j >= 0 && texte[j] !== '\n' && /[\s\u00a0\u202f«»"“”()[\]—–-]/u.test(texte[j]); j--) {
    if (/[\s\u00a0\u202f]/u.test(texte[j])) blanc = true;
    else if (/[«"“]/u.test(texte[j])) guillemet = true;
  }
  if (j < 0 || texte[j] === '\n') return true;
  return (blanc && /[.!?…]/.test(texte[j])) || (guillemet && texte[j] === ':');
}

/**
 * Les manquements au lexique d'un texte : [{ regle: 'renommage' | 'hors-lexique' | 'carnet', forme, position, unique? }].
 * @param {string} texte
 * @param {{ carnet?: boolean, cartes?: boolean }} [options]
 */
export function relever(texte, { carnet = false, cartes = false } = {}) {
  const renommes = [];
  for (const f of REFUS) {
    if (f.cartes && cartes) continue;
    const permises = f.reSauf.flatMap(re => plages(texte, re));
    for (const p of plages(texte, f.re)) {
      const vu = normaliser(texte.slice(p[0], p[1]));
      if (dedans(p, permises) || (vu !== normaliser(f.forme) && EXACTS.has(vu))) continue;
      renommes.push({ regle: 'renommage', forme: texte.slice(p[0], p[1]), position: p[0], unique: f.unique, fin: p[1] });
    }
  }
  // une forme relevée dans une autre ne l'est qu'une fois (« Steiner » dans « Jonction de Steiner »)
  const manques = renommes.filter(m => !renommes.some(n => n.position <= m.position && n.fin >= m.fin
    && n.fin - n.position > m.fin - m.position)).map(({ fin, ...m }) => m);
  const composes = COMPOSES.flatMap(re => plages(texte, re));
  for (const m of texte.matchAll(new RegExp(`[${LETTRE}][${LETTRE}'’-]*`, 'gu'))) {
    const mot = m[0], p = [m.index, m.index + mot.length];
    if (/\p{N}/u.test(mot) || dedans(p, composes) || terme(mot)) continue;
    // morceaux autour d'une apostrophe ou d'un trait d'union : « d'Éveil », « L'Avancée », « Nord-Est »
    let decalage = 0;
    for (const morceau of mot.split(/(['’-])/)) {
      const debut = m.index + decalage; decalage += morceau.length;
      if (!morceau || /['’-]/.test(morceau) || !majuscule(morceau[0]) || terme(morceau)) continue;
      if (debut === m.index && debutDePhrase(texte, debut)) continue;
      manques.push({ regle: 'hors-lexique', forme: morceau, position: debut });
    }
  }
  if (carnet) for (const { re } of INTERDITS) for (const p of plages(texte, re)) manques.push({ regle: 'carnet', forme: texte.slice(p[0], p[1]), position: p[0] });
  return manques.sort((a, b) => a.position - b.position);
}

/** Les manquements d'un texte, lisibles dans un message d'échec. */
export const decrireManques = (texte, manques) => manques.map(m => `${m.regle} : « ${m.forme} »${m.unique ? ` (dire : ${m.unique})` : ''} dans « ${texte} »`).join(' ; ');
