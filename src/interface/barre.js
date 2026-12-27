// PLASMODE v2 — la barre d'ordres dans la page (tâche S1-2c1 ; décision 161 a, b, c, e, i du cahier du J3) : une case par ligne ouverte de la
// table d'ordres.js, à la place que la disposition lui garde (hud.js, places.cases), et la ligne d'aide de l'ordre armé avec [Annuler]. Elle ne lit
// que l'état du contrôle et ne décide de rien : chaque case appelle controle.bouton. Un élément n'est réécrit que s'il change.
import { CASES, SIGNE_ENVOYER, caseDe, pointsDe } from './ordres.js';
import { insecable } from './textes/typographie.js';
import { NOM_BARRE, ENVOYER, ANNULER, lameSansAppel, aideOrdre } from './textes/ordres.js';

/** Les couleurs de la barre (contrastes essayés : 4,5:1 pour les mots, 3:1 pour les bords ; tests/barre-s2c1.test.mjs). */
export const COULEURS_BARRE = Object.freeze({
  texte: '#f1ead6', fond: '#14110b', texteArmee: '#ffe9bd', fondArmee: '#574310', fondAide: '#0c0b08', lettre: '#d8cfb6', lettreArmee: '#ffe9bd', bord: '#847c69', bordArmee: '#ffd27a',
});
const K = COULEURS_BARRE;
/**
 * La feuille de style de la barre (dans STYLE de hud.js). La case armée a le bord de 3 px et le mot en gras : jamais la couleur seule (WCAG 1.4.1).
 * (S1-2c3, 161 h) La case d'une proposition a un contour hors de sa boîte : ni l'état armé, ni la couleur seule. (Décision 186 f) Il bat cinq secondes, huit
 * battements de 0,625 s (WCAG 2.2.2), puis reste ; immobile pour qui refuse le mouvement. Forme d'avant : il battait tant que la proposition était là, six
 * secondes, ou pour [Mordre] tout le contact.
 */
export const STYLE_BARRE = `
.hud .barreOrdres { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.hud .ordre { position: absolute; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: calc(2px * var(--e, 1)); padding: 0; overflow: hidden; background: ${K.fond}; color: ${K.texte}; border: 1px solid ${K.bord}; border-radius: 10px; --creux: ${K.fond}; touch-action: manipulation; }
.hud .ordre[aria-pressed="true"] { background: ${K.fondArmee}; color: ${K.texteArmee}; border-color: ${K.bordArmee}; border-width: 3px; --creux: ${K.fondArmee}; }
.hud .ordre:active { background: ${K.fondArmee}; }
.hud .ordre .signe { display: block; width: calc(22px * var(--e, 1)); height: calc(22px * var(--e, 1)); }
.hud .ordre .signe svg { display: block; width: 100%; height: 100%; }
.hud .ordre .signe[data-compte="1"] { width: auto; font-size: var(--t, 14px); line-height: calc(22px * var(--e, 1)); font-weight: 600; white-space: nowrap; }
.hud .ordre .mot { display: block; font-size: var(--t, 14px); line-height: calc(17px * var(--e, 1)); white-space: nowrap; }
.hud .ordre[aria-pressed="true"] .mot { font-weight: 700; }
.hud .ordre[data-prive="1"] { border-style: dashed; }
.hud .ordre .touche { position: absolute; right: calc(5px * var(--e, 1)); top: calc(2px * var(--e, 1)); font-size: var(--t, 14px); line-height: calc(16px * var(--e, 1)); font-weight: 600; color: ${K.lettre}; }
.hud .ordre[aria-pressed="true"] .touche { color: ${K.lettreArmee}; right: calc(3px * var(--e, 1)); top: 0; }
.hud .aideOrdre { display: flex; align-items: flex-end; justify-content: center; gap: 8px; }
.hud .aideOrdre .dit { pointer-events: auto; box-sizing: border-box; padding: calc(6px * var(--e, 1)) calc(14px * var(--e, 1)); border-radius: 10px; background: ${K.fondAide}; color: ${K.texte}; font-size: var(--t-titre, 16px); line-height: 1.35; text-align: center; text-wrap: balance; }
.hud .aideOrdre button { flex: none; padding: 0 calc(12px * var(--e, 1)); background: ${K.fond}; color: ${K.texte}; border: 1px solid ${K.bord}; }
@keyframes ordre-propose { from { box-shadow: 0 0 0 2px ${K.bordArmee}; } to { box-shadow: 0 0 0 7px ${K.bordArmee}66; } }
.hud .ordre[data-propose="1"] { border-color: ${K.bordArmee}; box-shadow: 0 0 0 2px ${K.bordArmee}; animation: ordre-propose 0.625s ease-in-out 8 alternate; }
@media (prefers-reduced-motion: reduce) {
  .hud .ordre[data-propose="1"] { animation: none; box-shadow: 0 0 0 4px ${K.bordArmee}; }
}
@media (forced-colors: active) { .hud .ordre[aria-pressed="true"] { border-color: Highlight; } .hud .ordre[data-propose="1"] { outline: 3px solid Highlight; outline-offset: 2px; } }
`;

const LAME_ARMEE = Object.freeze({ lame: true });   // au survol, sans Appel libre, la ligne du bas dit ce qu'elle dirait de la Lame armée
const SVG = 'http://www.w3.org/2000/svg';
// un signe de la table : ses tracés dans 24 × 24, à la couleur du mot ; sans SVG (un document réduit), rien
function dessiner(document, parent, signe) {
  parent.textContent = '';
  if (typeof document.createElementNS !== 'function') return;
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  for (const t of signe) {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', t.d);
    if (t.t) p.setAttribute('transform', t.t);
    if (t.trait) { p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', String(t.trait)); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); if (t.tirets) p.setAttribute('stroke-dasharray', t.tirets); }
    else if (t.creux) p.setAttribute('style', 'fill: var(--creux)'); else p.setAttribute('fill', 'currentColor');
    s.appendChild(p);
  }
  parent.appendChild(s);
}

/**
 * La barre, dans `parent` (l'élément .hud), avant `avant` s'il est donné. `boutons` : les boutons qui existent déjà et que la barre reprend
 * ({ lame }) ; `placer(element, rect)` de l'appelant. Rend `{ disposer(d, barre), image(etat, cachee, libres, eclaire, propose) }` : `barre`, les places de
 * casesBarre (vide : pas de barre) ; `cachee` : sous la pioche, ou une feuille qui a pris la place de l'aide ; `libres` : les Appels libres (champ 10 ; sans
 * aucun, la case de la Lame est en tirets, et porte « 0 Appel » ou les secondes qui l'en séparent, `attente` (− 1 : aucun compte ne court) ; la ligne du bas le dit aussi, au survol, au clavier et quand on l'arme : 172 c, 208 b, 5, 249 c, 3) ; `eclaire` : la Lame armée éclaire une cellule d'une rivale (184 e) ; `propose` : la case qu'une
 * proposition fait battre, ou null.
 */
export function creerBarre({ document, parent, avant = null, controle, placer, boutons = {} }) {
  const creer = (tag, classe, role, dans) => { const e = document.createElement(tag); if (classe) e.className = classe; if (role) e.setAttribute('data-role', role); if (dans) dans.appendChild(e); return e; };
  const montrer = (e, oui) => { if (e.hidden === oui) e.hidden = !oui; };
  const ecrire = (e, t) => { if (e.texteBarre !== t) { e.texteBarre = t; e.textContent = insecable(t); } };
  const attribut = (e, n, v) => { const c = (e.attributsBarre ??= {}); if (c[n] !== v) { c[n] = v; e.setAttribute(n, v); } };
  const agir = (b, action) => b.addEventListener('click', ev => { if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); if (typeof b.blur === 'function') b.blur(); action(); });

  const racine = creer('div', 'barreOrdres', 'barre-ordres');
  racine.style.cssText = 'pointer-events: none';   // (161 i) les trous entre les cases laissent passer le toucher
  racine.setAttribute('role', 'toolbar'); racine.setAttribute('aria-label', NOM_BARRE);
  const ligne = creer('div', 'place aideOrdre', 'ligne-ordre'), aide = creer('div', 'dit', 'aide-ordre', ligne), annuler = creer('button', null, 'annuler-ordre', ligne);
  aide.setAttribute('role', 'status'); aide.setAttribute('aria-live', 'polite');
  annuler.setAttribute('type', 'button'); annuler.tabIndex = -1; annuler.textContent = insecable(ANNULER);
  annuler.style.minWidth = '44px'; annuler.style.minHeight = '44px';
  agir(annuler, () => controle.bouton('annulerOrdre'));
  if (avant !== null) { parent.insertBefore(racine, avant); parent.insertBefore(ligne, avant); } else { parent.appendChild(racine); parent.appendChild(ligne); }
  racine.hidden = true; ligne.hidden = true;

  // une case : le bouton, son signe, son mot, sa touche
  const faites = new Map();
  let ouvertes = [], presente = false, survolee = null;     // survolee : la case sous la souris, ou qui a le clavier
  function faire(c) {
    const repris = boutons[c.nom] ?? null, b = repris ?? creer('button', null, `ordre-${c.nom}`);
    b.className = 'place ordre'; b.textContent = ''; b.hidden = false;
    b.setAttribute('type', 'button'); b.setAttribute('data-ordre', c.nom); b.tabIndex = -1;
    if (typeof b.removeAttribute === 'function') b.removeAttribute('aria-label');   // le mot de la case est son nom
    if (repris === null) agir(b, () => controle.bouton('ordre', c.nom));
    const signe = creer('span', 'signe', null, b), mot = creer('span', 'mot', null, b), touche = creer('span', 'touche', null, b);
    touche.setAttribute('aria-hidden', 'true'); touche.hidden = true; ecrire(touche, c.lettre ?? ''); ecrire(mot, c.mot); dessiner(document, signe, c.signe);
    const venir = ev => { if (ev?.pointerType !== 'touch') survolee = c.nom; }, partir = () => { if (survolee === c.nom) survolee = null; };
    b.addEventListener('pointerenter', venir); b.addEventListener('focus', venir); b.addEventListener('pointerleave', partir); b.addEventListener('blur', partir);
    racine.appendChild(b);
    return { c, b, signe, mot, touche, envoi: false, lettres: null, prive: null };   // `prive` : ce que dit la case sans Appel libre (lameSansAppel), null sinon
  }
  function disposer(d, barre) {
    const P = d.places;
    presente = Array.isArray(barre) && barre.length > 0 && !!P.cases;
    ouvertes = [];
    for (const c of CASES) {
      const place = presente ? barre.find(x => x.nom === c.nom) : undefined, visible = place !== undefined && place.ouverte === true;
      if (visible && !faites.has(c.nom)) faites.set(c.nom, faire(caseDe(c.nom)));
      const f = faites.get(c.nom);
      if (f === undefined) continue;
      montrer(f.b, visible); if (!visible && survolee === c.nom) survolee = null;
      if (visible) { placer(f.b, P.cases[c.nom]); ouvertes.push(f); }
    }
    if (presente) placer(ligne, P.aide);
    montrer(racine, presente);
    if (!presente) montrer(ligne, false);
  }
  function image(etat, cachee = false, libres = 1, eclaire = 0, propose = null, attente = -1) {
    if (!presente) return;
    montrer(racine, !cachee);
    const arme = etat.lame === true ? 'lame' : etat.arme ?? 'appel', envoi = etat.jalons.length > 0 && pointsDe(arme)?.envoi === true;
    for (const f of ouvertes) {
      const n = f.c.nom, e = envoi && n === arme;
      attribut(f.b, 'aria-pressed', n === arme ? 'true' : 'false');
      attribut(f.b, 'data-propose', n === propose ? '1' : '0');
      if (f.envoi !== e) { f.envoi = e; ecrire(f.mot, e ? ENVOYER : f.c.mot); dessiner(document, f.signe, e ? SIGNE_ENVOYER : f.c.signe); }
      const prive = n === 'lame' && !(libres > 0) ? lameSansAppel(attente) : null;
      attribut(f.b, 'data-prive', prive !== null ? '1' : '0');
      if (f.prive !== prive) {   // (249 c, 3) son compte prend la place de son dessin
        f.prive = prive; attribut(f.signe, 'data-compte', prive !== null ? '1' : '0');
        if (prive !== null) { f.signe.textContent = insecable(prive.compte); f.b.setAttribute('aria-label', prive.nom); } else { dessiner(document, f.signe, f.c.signe); if (typeof f.b.removeAttribute === 'function') f.b.removeAttribute('aria-label'); }
      }
      montrer(f.touche, etat.clavier === true && f.c.lettre !== null);
      // (S1-2c2, 164 h) les raccourcis d'une lettre coupés, la case n'annonce plus la sienne et se prend par Tab
      const lettres = etat.raccourcis !== false;
      if (f.lettres !== lettres) { f.lettres = lettres; f.b.tabIndex = lettres ? -1 : 0; attribut(f.b, 'aria-keyshortcuts', lettres ? f.c.lettre ?? '' : ''); }
    }
    // la ligne d'aide, à la hauteur de celle du carnet ; une feuille ou une question ouverte prend cette place
    const a = cachee || etat.feuille || etat.question ? null : aideOrdre(etat, libres, eclaire, attente) ?? (survolee === 'lame' && !(libres > 0) ? aideOrdre(LAME_ARMEE, 0, 0, attente) : null);
    montrer(ligne, a !== null);
    if (a !== null) { ecrire(aide, a.texte); montrer(annuler, a.annuler); }
  }
  return { disposer, image, racine };
}
