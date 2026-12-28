// PLASMODE v2 — décision 254 (b) 1 du cahier du J3 (§ 0.136), lot T2b-20 : au téléphone, une fiche montre ses boutons.
// Au portrait, la feuille, la question et l'aperçu d'un acte (le devis) sont des fiches du bas de l'écran. Tout y tient sous la rangée Lentille, Pouls, zoom : la fiche s'y pose, comme avant. Sinon elle monte
// depuis la barre d'ordres, couvre cette rangée entière, et la carte au-dessus seulement si ses boutons le demandent. La pause et la vitesse restent par-dessus : le contenu en fait le tour (un flottant vide à
// leur place, `--trou-y`, `--trou-l`, `--trou-b`). Les boutons viennent d'abord, sous la première ligne ; le texte après, à faire défiler s'il est long. Relevé avant et après : docs/v2/s1/lot-t2b-20.md.

/** px : ce qu'une fiche haute montre au moins, boutons ou non (son titre et deux lignes) ; ses bords ; l'écart entre son contenu et la pause ; le jeu au-dessus de la barre d'ordres */
export const FICHE_BASSE = 128, TETE = 10, BORD = 14, JEU_TROU = 8, SUR_BARRE = 6;
const TOURS = 24, PAS = 12, SUITE = 14;   // essais au plus ; px d'un essai au suivant ; px d'une ligne coupée, sous le dernier bouton : il reste à lire

/**
 * La hauteur d'une fiche. `Z` : { bas : où elle finit ; haut : celui des rangées de boutons qu'elle peut couvrir ; trou : celui de la pause ; b : le côté d'un bouton }. `mesurer(y)` : ce que tient la fiche quand la
 * pause y creuse un trou à `y` px de son haut (null : aucun), { contenu, boutons : le bas du dernier }. `haute` : elle est déjà montée, elle ne redescend pas. Rend { h, trou }, trou null sous la rangée.
 */
export function hauteurAuDoigt(Z, mesurer, haute = false, R = { h: 0, trou: null }) {
  const sous = Z.bas - Z.trou - Z.b, sur = Z.bas - Z.haut;
  if (!haute) { const q = mesurer(null); if (q.contenu <= sous) { R.h = q.contenu; R.trou = null; return R; } }
  // elle ne fait que grandir : le trou descend dans la fiche à mesure, et finit sous ses boutons
  const faut = h => { const q = mesurer(h - (Z.bas - Z.trou)), suite = q.contenu > q.boutons + TETE + SUITE ? SUITE : 0; return Math.max(sur, q.boutons > 0 ? q.boutons + TETE + suite : 0, Math.min(q.contenu, FICHE_BASSE)); };
  let h = sur, v = faut(h); for (let k = 0; k < TOURS && v > h; k++) { h = v; v = faut(h); }
  for (; v < h; v += PAS) if (faut(v) <= v) { h = v; break; }   // le trou descendu sous les boutons, il en fallait moins
  R.h = h; R.trou = h - (Z.bas - Z.trou); return R;
}

const px = v => `${Math.round(v)}px`, fond = e => { const n = (e.offsetTop ?? 0) + (e.offsetHeight ?? 0); return Number.isFinite(n) ? n : 0; };
const variable = (e, nom, v) => { if (typeof e.style.setProperty === 'function') e.style.setProperty(nom, v); else e.style[nom] = v; };
/**
 * Une fiche du portrait, l'élément `e` : `poser(d, neuve)`, une fois écrite, la mesure et la pose ; sans changement elle ne fait que lire. `neuve` : une autre fiche que l'image d'avant, elle s'ouvre par le haut.
 * `moins` : sa hauteur la plus petite. Rend { y, h, trou }, ou null sans mise en page (hors d'un navigateur).
 */
export function creerFiche(e, moins = 0) {
  const boutons = typeof e.getElementsByTagName === 'function' ? e.getElementsByTagName('button') : [], Z = { bas: 0, haut: 0, trou: 0, b: 0 }, q = { contenu: 0, boutons: 0 }, F = { y: 0, h: 0, trou: null }, R = { h: 0, trou: null };
  let de = null, contenu = -1, dernier = -1;
  const lire = () => { let c = 0, b = 0; for (let k = 0; k < e.children.length; k++) c = Math.max(c, fond(e.children[k])); for (let k = 0; k < boutons.length; k++) b = Math.max(b, fond(boutons[k])); q.contenu = c > 0 ? Math.max(moins, Math.ceil(c) + TETE) : 0; q.boutons = b; return q; };
  const mesurer = y => { creuser(y); return lire(); };
  function creuser(y) {
    e.setAttribute('data-trou', y === null ? '0' : '1'); if (y === null) return;
    // le trou est au bord droit, du haut de la pause à son bas, un peu plus large qu'elle ; compté depuis le contenu
    const a = Math.max(0, y - TETE - JEU_TROU / 2); variable(e, '--trou-y', px(a)); variable(e, '--trou-b', px(Math.max(0, y + Z.b + JEU_TROU / 2 - TETE))); variable(e, '--trou-l', px(2 * Z.b + JEU_TROU - BORD));
  }
  return {
    poser(d, neuve) {
      const P = d.places; if (neuve) { e.scrollTop = 0; F.trou = null; } if (de !== d) { de = d; contenu = -1; F.trou = null; }
      Z.b = P.pause.h; Z.trou = P.pause.y; Z.haut = Math.min(P.lentille.y, P.pause.y); Z.bas = P.barre ? P.barre.y - SUR_BARRE : d.hauteur;
      lire(); if (q.contenu === 0) return null; if (!neuve && q.contenu === contenu && q.boutons === dernier) return F;
      hauteurAuDoigt(Z, mesurer, F.trou !== null, R); creuser(R.trou); lire(); contenu = q.contenu; dernier = q.boutons;
      F.trou = R.trou; F.h = R.h; F.y = R.trou === null ? Z.trou + Z.b : Z.bas - R.h; e.style.top = px(F.y); e.style.height = px(F.h); e.style.maxHeight = ''; e.setAttribute('data-suite', q.contenu > F.h ? '1' : '0'); return F;
    },
    oublier() { contenu = -1; F.trou = null; },
  };
}

/** Au portrait, les décisions d'une feuille passent avant son texte, sous sa première ligne (`titre`) ; au paysage, chacun reprend sa place. */
export function ranger(feuille, { titre, decisions, vu }, portrait) {
  if (!feuille || !vu) return; const enfants = feuille.children, k = Array.prototype.indexOf.call(enfants, decisions), v = Array.prototype.indexOf.call(enfants, vu);
  if (portrait && k > v) { feuille.insertBefore(titre, vu); feuille.insertBefore(decisions, vu); } else if (!portrait && k < v) feuille.appendChild(decisions);
}

// les fiches du portrait, et ce qui passe par-dessus ; une carte pleine (fin, titre, aide) garde le dessus de tout
const HAUTE = '.hud[data-fiche="haute"]:not(:has(> .cartePleine:not([hidden])))', TROU = b => `.hud ${b}[data-forme="portrait"][data-trou="1"]::before`;
export const STYLE_DOIGT = `
/* (254 b 1, lot T2b-20) au téléphone, une fiche montre ses boutons : la première ligne, les boutons, puis le texte ; elle fait le tour de la pause */
.hud .feuille-j2[data-forme="portrait"] { display: block; }
.hud .feuille-j2[data-forme="portrait"] h3 { display: none; }
.hud .feuille-j2[data-forme="portrait"][data-titre="1"] section.vu .ligne:first-child { display: none; }
.hud .feuille .fiche-titre { font-weight: 600; margin: 0 0 6px; }
/* (267 d) une colonie de « La moisson » : sa première ligne peut en prendre deux à côté de la pause ; leur place est là d'avance, et presser [Piller] ne déplace aucun bouton sous le doigt */
.hud .feuille .fiche-titre[data-haut="2"] { min-height: calc(34px * var(--e, 1)); }
.hud .feuille-j2[data-forme="portrait"] section.decision > div, .hud .feuille-j2[data-forme="portrait"][data-u1="1"] section.decision > div, .hud .feuille-j2[data-forme="portrait"][data-cartes="1"] section.decision > div { display: block; font-size: 0; }
.hud .feuille-j2[data-forme="portrait"] section.decision .action { display: inline-block; vertical-align: top; margin: 0 6px 6px 0; }
.hud .feuille-j2[data-forme="portrait"][data-cartes="1"] section.decision .action { width: calc(50% - 6px); }
.hud .feuille-j2[data-forme="portrait"] section.pourquoi .ligne:first-child { margin-top: 4px; }
${['.feuille-j2', '.question', '.fantome-j2'].map(TROU).join(', ')} { content: ""; float: right; width: var(--trou-l); height: var(--trou-b); shape-outside: inset(var(--trou-y) 0 0 0); }
.hud .question[data-forme="portrait"] .choix { display: inline-block; width: auto; min-width: 60%; }
.hud .question[data-forme="portrait"][data-trou="1"] .choix { max-width: calc(100% - var(--trou-l)); }
.hud .fantome-j2[data-forme="portrait"] .action { display: inline-block; vertical-align: top; margin: 8px 6px 0 0; }
.hud[data-devis="1"] > .feuille-j2[data-forme="portrait"] { display: none; }
${HAUTE} > .feuille, ${HAUTE} > .question, ${HAUTE} > .fantome-j2 { z-index: 1; }
${HAUTE} > .temps { z-index: 2; }
/* la fiche du premier lieu (l'Éveil, sans l'écran des ordres) : ses parties se suivent au lieu de s'étirer côte à côte, ce qui la montait sur la rangée et mettait [Lever] sous la pause ; son trou est à sa droite */
@media (orientation: portrait) {
.hud .feuille:not([data-forme]) { flex-direction: column; gap: 8px; }
.hud .feuille:not([data-forme]) section { flex: 0 0 auto; }
.hud .feuille:not([data-forme]) h3 { display: none; }
.hud .feuille:not([data-forme]) section.decision { order: 1; }
.hud .feuille:not([data-forme]) section.pourquoi { order: 2; }
.hud .feuille:not([data-forme])[data-trou="1"] { padding-right: calc(14px + var(--trou-l)); }
}
/* la garde d'un second toucher (vue-feuille.js) ne prend pas la pause */
.hud[data-garde="1"] > .temps { z-index: 6; }
${HAUTE}[data-garde="1"] > .temps { z-index: 6; }
`;

const MARGE = 4, FICHES = new Set(['feuille', 'question', 'fantome']);   // px autour d'un bouton où le doigt le prend encore ; les fiches qui la gardent
/**
 * (Décision 260 e) La zone neutre d'une fiche. Le navigateur donne un toucher au bouton le plus proche : jusqu'à 8 px de lui, 14 pour un gros doigt (tools/banc/marge-260.mjs). Un joueur neuf a touché le vide d'une
 * fiche et [Remplacer] a pris son ordre. Sur la `racine` du HUD, avant tout bouton : le clic donné à un bouton d'une fiche, le doigt posé à plus de MARGE px de lui, n'agit pas. La souris, le clavier et les
 * boutons hors d'une fiche ne changent pas.
 */
export function zoneNeutre(racine) {
  let x = 0, y = 0, doigt = false;
  racine.addEventListener('pointerdown', e => { doigt = e.pointerType === 'touch'; x = e.clientX; y = e.clientY; }, true);
  racine.addEventListener('click', e => {
    if (!doigt || !(e.detail > 0)) return; let b = e.target; while (b && b !== racine && b.tagName !== 'BUTTON') b = b.parentNode;
    if (!b || b === racine) return; let f = b.parentNode; while (f && f !== racine && !FICHES.has(f.getAttribute('data-role'))) f = f.parentNode;
    if (!f || f === racine) return; const r = b.getBoundingClientRect();
    if (Math.max(r.left - x, x - r.right, r.top - y, y - r.bottom) > MARGE) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
}
