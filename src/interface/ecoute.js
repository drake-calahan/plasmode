// PLASMODE v2 — le branchement de la machine à gestes sur la page.
// Le seul fichier de l'interface qui touche au navigateur, et seulement par l'élément et la fenêtre qu'on lui passe : il se
// charge sous Node et se teste avec de faux objets. Il traduit les événements de la page en entrées normalisées (voir
// gestes.js) : coordonnées en pixels CSS relatives à l'élément, instants en millisecondes (timeStamp : la même horloge que
// celle que requestAnimationFrame donne à la boucle, qui la passe à tic).

// Le bouton tenu pendant un mouvement, d'après `buttons` (1 gauche, 2 droit, 4 milieu, 8 et plus : les autres), numéroté
// comme `button` (0 gauche, 1 milieu, 2 droit, 3 un autre) ; −1 : aucun.
const boutonTenu = b => b & 1 ? 0 : b & 4 ? 1 : b & 2 ? 2 : b ? 3 : -1;

// Une touche frappée avec ctrl, alt ou méta est un raccourci du navigateur ou du système ; une touche frappée dans un champ
// de saisie appartient au champ. Le jeu ne la voit pas.
// Entrée frappée sur un bouton qui a le focus presse ce bouton : elle ne vient pas au jeu (WCAG 2.1.1, lot S1-1d).
const ailleurs = e => e.ctrlKey || e.altKey || e.metaKey
  || (e.code === 'Enter' && !!e.target && e.target.tagName === 'BUTTON')
  || !!e.target && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName));

/**
 * Pose sur la page les écouteurs qui nourrissent la machine à gestes : pointeurs de l'élément (capturés à l'appui),
 * molette (la page ne défile pas), menu contextuel (empêché), clavier, perte de focus et page cachée (tout s'annule).
 * @param {object} element l'élément du jeu (addEventListener, removeEventListener, getBoundingClientRect, setPointerCapture)
 * @param {object} gestes la machine rendue par creerGestes
 * @param {{ fenetre: object }} o la fenêtre (son clavier, sa perte de focus) et, par `fenetre.document`, sa page
 * @returns {() => void} retire tous les écouteurs et annule le geste en cours
 */
export function ecouter(element, gestes, { fenetre }) {
  const page = fenetre.document;
  const pointeur = phase => e => {
    const cadre = element.getBoundingClientRect();   // relu à chaque fois : l'élément a pu bouger
    gestes.pointeur({
      phase, id: e.pointerId, x: e.clientX - cadre.left, y: e.clientY - cadre.top, t: e.timeStamp,
      genre: e.pointerType === 'touch' ? 'doigt' : e.pointerType === 'pen' ? 'stylet' : 'souris',
      bouton: phase === 'bouge' ? boutonTenu(e.buttons) : e.button, ...(e.shiftKey === true ? { maj: true } : null),   // (S1-2c1) Maj + clic : un jalon
    });
  };
  const bas = pointeur('bas');
  const ecouteurs = [
    // capturé, le pointeur reste à l'élément jusqu'à sa levée, même hors de lui ; sans capture, le geste passe quand même
    [element, 'pointerdown', e => { try { element.setPointerCapture(e.pointerId); } catch { /* pointeur déjà parti */ } bas(e); }],
    [element, 'pointermove', pointeur('bouge')],
    [element, 'pointerup', pointeur('haut')],
    [element, 'pointercancel', pointeur('annule')],
    [element, 'pointerleave', pointeur('annule')],   // fin du survol, et fermeture du geste d'un pointeur non capturé qui sort
    [element, 'wheel', e => {
      e.preventDefault();   // ni défilement de la page, ni zoom du navigateur (ctrl + molette, pincement d'un pavé tactile)
      const cadre = element.getBoundingClientRect();
      gestes.molette({
        x: e.clientX - cadre.left, y: e.clientY - cadre.top, dy: e.deltaY,
        mode: e.deltaMode === 1 ? 'ligne' : e.deltaMode === 2 ? 'page' : 'pixel', t: e.timeStamp, ctrl: !!e.ctrlKey,
      });
    }, { passive: false }],
    [element, 'contextmenu', e => e.preventDefault()],
    // seules les touches que la machine connaît sont retirées au navigateur ; un relâchement passe toujours, pour qu'une
    // touche tenue puisse se relâcher
    // (S1-1d, WCAG 2.1.1) une carte pleine montrée (titre, fin) garde Tab et Entrée pour ses boutons
    // (T2b-11) Échap presse le [Fermer] de la carte pleine montrée (« Gestes », la page du carnet), et le jeu derrière ne la reçoit pas ; sans ce bouton, elle vient au jeu
    [fenetre, 'keydown', e => {
      if (e.code === 'Escape' && typeof page.querySelector === 'function') {
        const f = page.querySelector('.cartePleine:not([hidden]) [data-nom="fermer"]');
        if (f) { e.preventDefault(); if (e.repeat !== true) f.click(); return; }
      }
      if ((e.code === 'Tab' || e.code === 'Enter') && typeof page.querySelector === 'function' && page.querySelector('.cartePleine:not([hidden])')) return;
      if (!ailleurs(e) && gestes.touche({ phase: 'bas', code: e.code, t: e.timeStamp, repete: e.repeat === true, ...(e.shiftKey === true ? { maj: true } : null) })) e.preventDefault();
    }],
    [fenetre, 'keyup', e => { gestes.touche({ phase: 'haut', code: e.code, t: e.timeStamp, repete: false }); }],
    [fenetre, 'blur', e => gestes.annuler(e.timeStamp)],
    [page, 'visibilitychange', e => { if (page.hidden) gestes.annuler(e.timeStamp); }],
  ];
  for (const [cible, type, f, options] of ecouteurs) cible.addEventListener(type, f, options);
  return () => {
    for (const [cible, type, f, options] of ecouteurs) cible.removeEventListener(type, f, options);
    gestes.annuler();   // les levées et relâchements en cours n'arriveront plus
  };
}
