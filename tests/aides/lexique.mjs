// Relevé du lexique : ce qu'un texte montré au joueur emploie hors de la liste close de src/interface/textes/lexique.js.
// Sert au test du lexique (tests/lexique.test.mjs) et au test des textes de chaque lieu, qui y passe tous ses textes.
//
// relever(texte, { carnet, cartes }) rend la liste des manquements, vide si le texte est conforme :
// - « renommage » : une forme refusée de RENOMMAGE, en mot entier, première lettre en majuscule ou en minuscule, hors des
//   tournures permises (sauf) ; « Autotomie » n'est permise que si `cartes` (cartes de la pioche et du génome) ;
// - « hors-lexique » : un mot à majuscule au milieu d'une phrase qui n'est pas un terme du lexique, ni son pluriel en s
//   ou en x (« Deux Appels au plus. ») ; les termes de plusieurs mots sont lus d'abord (« Cœur repu », « Le grand bac »,
//   et leur pluriel sur le premier mot ou sur le premier et le dernier : « Cœurs affamés »), puis chaque mot, en entier
//   ou par morceaux autour d'une apostrophe ou d'un trait d'union (« d'Éveil » : Éveil) ; un mot qui porte un chiffre
//   (T1, CH2) est un nom de structure ou un nombre, pas un mot ;
// - « carnet » (seulement si `carnet` : voix du laborantin, pages et apartés) : un terme de INTERDITS_CARNET, au singulier
//   ou au pluriel, première lettre en majuscule ou en minuscule.
// Une phrase commence au début du texte, après un retour à la ligne, ou après . ! ? … suivis d'un blanc ; les guillemets,
// parenthèses, crochets et tirets d'ouverture ne comptent pas. Espaces insécables et espaces ordinaires se valent.

import { TERMES, RENOMMAGE, INTERDITS_CARNET } from '../../src/interface/textes/lexique.js';

const LETTRE = '\\p{L}\\p{M}\\p{N}';
const BLANC = '[\\s\\u00a0\\u202f]+';
const echapper = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Motif d'une forme : mot entier, première lettre dans les deux casses (sauf deuxCasses faux), blancs quelconques, apostrophes droites ou courbes. */
function motif(forme, suffixe = '', deuxCasses = true) {
  const t = forme.split(/\s+/).map(m => echapper(m).replace(/'/g, '[\'’]')).join(BLANC);
  const premiere = forme[0], autres = t.slice(echapper(premiere).length);
  const classe = !deuxCasses || premiere.toLowerCase() === premiere.toUpperCase() ? echapper(premiere) : `[${premiere.toUpperCase()}${premiere.toLowerCase()}]`;
  return new RegExp(`(?<![${LETTRE}])${classe}${autres}${suffixe}(?![${LETTRE}])`, 'gu');
}
/** Plages [début, fin[ de toutes les occurrences d'une expression. */
const plages = (texte, re) => [...texte.matchAll(re)].map(m => [m.index, m.index + m[0].length]);
const dedans = (p, liste) => liste.some(([a, b]) => p[0] >= a && p[1] <= b);

const REFUS = RENOMMAGE.flatMap(r => r.refuses.map(f => typeof f === 'string' ? { forme: f, sauf: [], cartes: false, unique: r.unique }
  : { forme: f.forme, sauf: f.sauf || [], cartes: !!f.cartes, unique: r.unique }))
  .map(f => ({ ...f, re: motif(f.forme), reSauf: f.sauf.map(s => motif(s, '', false)) }));   // une tournure permise s'écrit comme dans la liste

const normaliser = s => s.replace(/’/g, '\'');
const SIMPLES = new Set(TERMES.filter(t => !/\s/.test(t)).map(normaliser));
// termes de plusieurs mots, les plus longs d'abord (« Appel de route » avant « Appel »)
const pluriel = m => /[sxz]$/.test(m) ? m : m + 's';
const variantes = t => {
  const m = t.split(/\s+/), premier = [pluriel(m[0]), ...m.slice(1)], deux = [...premier.slice(0, -1), pluriel(m[m.length - 1])];
  return [m, premier, deux];
};
const COMPOSES = TERMES.filter(t => /\s/.test(t)).sort((a, b) => b.length - a.length || (a < b ? -1 : 1))
  .flatMap(variantes)
  .map(m => new RegExp(`(?<![${LETTRE}])${m.map(x => echapper(x).replace(/'/g, '[\'’]')).join(BLANC)}(?![${LETTRE}])`, 'gu'));
/** Vrai si le mot est un terme simple du lexique ou son pluriel en s ou en x. */
const terme = mot => { const n = normaliser(mot); return SIMPLES.has(n) || (/[sx]$/.test(n) && SIMPLES.has(n.slice(0, -1))); };
const INTERDITS = INTERDITS_CARNET.map(t => ({ terme: t, re: motif(t, t.endsWith('eau') ? '[sx]?' : 's?') }));

const majuscule = c => c !== c.toLowerCase() && c === c.toUpperCase();
/** Vrai si le mot qui commence en `i` ouvre une phrase. */
function debutDePhrase(texte, i) {
  let j = i - 1;
  while (j >= 0 && /[\s\u00a0\u202f«»"“”()[\]—–-]/u.test(texte[j]) && texte[j] !== '\n') j--;
  return j < 0 || texte[j] === '\n' || /[.!?…]/.test(texte[j]);
}

/**
 * Les manquements au lexique d'un texte : [{ regle: 'renommage' | 'hors-lexique' | 'carnet', forme, position, unique? }].
 * @param {string} texte
 * @param {{ carnet?: boolean, cartes?: boolean }} [options]
 */
export function relever(texte, { carnet = false, cartes = false } = {}) {
  const manques = [];
  for (const f of REFUS) {
    if (f.cartes && cartes) continue;
    const permises = f.reSauf.flatMap(re => plages(texte, re));
    for (const p of plages(texte, f.re)) if (!dedans(p, permises)) manques.push({ regle: 'renommage', forme: texte.slice(p[0], p[1]), position: p[0], unique: f.unique });
  }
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
