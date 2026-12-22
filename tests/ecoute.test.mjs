import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ecouter } from '../src/interface/ecoute.js';
import { creerGestes } from '../src/interface/gestes.js';

// Une fausse cible d'événements. Elle tient ses écouteurs comme la page (un écouteur ne se pose qu'une fois et se retire
// avec la même fonction et la même phase de capture) et sait leur envoyer un événement, qu'elle rend pour qu'on l'examine.
function fausseCible(membres = {}) {
  const ecouteurs = [];
  const capture = options => options === true || !!(options && options.capture);
  const rang = (type, f, options) => ecouteurs.findIndex(e => e.type === type && e.f === f && capture(e.options) === capture(options));
  return {
    ecouteurs,
    addEventListener(type, f, options) { if (rang(type, f, options) < 0) ecouteurs.push({ type, f, options }); },
    removeEventListener(type, f, options) { const i = rang(type, f, options); if (i >= 0) ecouteurs.splice(i, 1); },
    envoyer(type, champs = {}) {
      const e = { type, timeStamp: 0, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; }, ...champs };
      for (const ecouteur of ecouteurs.filter(x => x.type === type)) ecouteur.f(e);
      return e;
    },
    ...membres,
  };
}

// La scène : un élément de 823 × 707 posé en (100, 40) dans la page, sa fenêtre et son document, et une machine. Par défaut,
// la machine est un témoin qui note les entrées qu'elle reçoit et ne connaît que trois touches.
function scene(gestes) {
  const captures = [], recu = [];
  const element = fausseCible({
    cadre: { left: 100, top: 40, width: 823, height: 707 },
    getBoundingClientRect() { return this.cadre; },
    setPointerCapture(id) { captures.push(id); },
  });
  const page = fausseCible({ hidden: false }), fenetre = fausseCible({ document: page });
  const temoin = {
    pointeur: e => { recu.push(['pointeur', e]); }, molette: e => { recu.push(['molette', e]); },
    touche: e => { recu.push(['touche', e]); return ['Space', 'KeyW', 'Tab'].includes(e.code); }, annuler: t => { recu.push(['annuler', t]); },
  };
  const retirer = ecouter(element, gestes ?? temoin, { fenetre });
  return { element, fenetre, page, captures, retirer, releve: () => recu.splice(0) };
}
const pointeur = (pointerType, pointerId, clientX, clientY, timeStamp = 0, button = 0, buttons = 1) => ({ pointerType, pointerId, clientX, clientY, timeStamp, button, buttons });
const doigt = (...champs) => pointeur('touch', ...champs), souris = (...champs) => pointeur('mouse', 1, ...champs);

test('ecoute : le module se charge sous Node et n\'atteint la page que par l\'élément et la fenêtre qu\'on lui passe', () => {
  assert.equal(typeof window, 'undefined'); assert.equal(typeof document, 'undefined');   // ce test tourne bien hors d'un navigateur
  assert.equal(typeof ecouter, 'function');
  const code = readFileSync(new URL('../src/interface/ecoute.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /(?<![.\w])(window|document|navigator|performance|localStorage|requestAnimationFrame|setTimeout)\b/);
  assert.doesNotMatch(code, /\bimport\b/, 'il n\'importe rien : la machine lui est passée');
});

test('ecoute : les événements de pointeur deviennent des entrées normalisées, en coordonnées de l\'élément', () => {
  const s = scene();
  s.element.envoyer('pointerdown', doigt(7, 150, 240, 1000));
  s.element.envoyer('pointermove', doigt(7, 160.5, 245, 1016, -1));
  s.element.envoyer('pointerup', doigt(7, 160.5, 245, 1032, 0, 0));
  assert.deepEqual(s.releve(), [
    ['pointeur', { phase: 'bas', id: 7, x: 50, y: 200, t: 1000, genre: 'doigt', bouton: 0 }],
    ['pointeur', { phase: 'bouge', id: 7, x: 60.5, y: 205, t: 1016, genre: 'doigt', bouton: 0 }],
    ['pointeur', { phase: 'haut', id: 7, x: 60.5, y: 205, t: 1032, genre: 'doigt', bouton: 0 }],
  ]);
  s.element.envoyer('pointerdown', doigt(8, 100, 40, 2000)); s.element.envoyer('pointercancel', doigt(8, 90, 30, 2010, 0, 0));
  assert.deepEqual(s.releve(), [
    ['pointeur', { phase: 'bas', id: 8, x: 0, y: 0, t: 2000, genre: 'doigt', bouton: 0 }],
    ['pointeur', { phase: 'annule', id: 8, x: -10, y: -10, t: 2010, genre: 'doigt', bouton: 0 }],
  ]);
  // le genre vient de pointerType ; un type inconnu ou vide compte pour une souris
  for (const [type, genre] of [['touch', 'doigt'], ['mouse', 'souris'], ['pen', 'stylet'], ['', 'souris'], ['constructor', 'souris'], [undefined, 'souris']]) {
    s.element.envoyer('pointerdown', pointeur(type, 3, 200, 200));
    assert.equal(s.releve()[0][1].genre, genre, String(type));
  }
  // le cadre de l'élément est relu à chaque événement : il peut bouger entre deux
  s.element.cadre = { left: 0, top: 300, width: 400, height: 300 };
  s.element.envoyer('pointermove', doigt(7, 150, 340));
  assert.deepEqual(s.releve().map(([, e]) => [e.x, e.y]), [[150, 40]]);
});

test('ecoute : la souris — bouton pressé à l\'appui, bouton tenu pendant le mouvement, sortie de l\'élément', () => {
  const s = scene();
  s.element.envoyer('pointermove', souris(300, 300, 5, -1, 0));   // survol
  s.element.envoyer('pointerdown', souris(300, 300, 5, 2, 2));    // le bouton droit
  s.element.envoyer('pointermove', souris(310, 300, 5, -1, 2));
  s.element.envoyer('pointermove', souris(310, 300, 5, 0, 3));    // le gauche s'ajoute : la page l'annonce par un mouvement
  s.element.envoyer('pointermove', souris(310, 300, 5, 2, 1));    // le droit se relâche, le gauche reste
  s.element.envoyer('pointermove', souris(310, 300, 5, -1, 4));   // le milieu seul
  s.element.envoyer('pointermove', souris(310, 300, 5, -1, 8));   // un autre bouton
  s.element.envoyer('pointerup', souris(310, 300, 5, 0, 0));
  s.element.envoyer('pointerleave', souris(950, 300, 5, -1, 0));
  assert.deepEqual(s.releve().map(([, e]) => [e.phase, e.bouton]),
    [['bouge', -1], ['bas', 2], ['bouge', 2], ['bouge', 0], ['bouge', 0], ['bouge', 1], ['bouge', 3], ['haut', 0], ['annule', -1]]);
});

test('ecoute : le pointeur est capturé à l\'appui ; si la capture échoue, le geste passe quand même', () => {
  const s = scene();
  s.element.envoyer('pointermove', souris(300, 300, 0, -1, 0)); s.element.envoyer('pointerdown', doigt(7, 150, 240));
  s.element.envoyer('pointermove', doigt(7, 160, 240)); s.element.envoyer('pointerup', doigt(7, 160, 240));
  assert.deepEqual(s.captures, [7], 'une capture, à l\'appui seulement');
  s.element.setPointerCapture = () => { throw new Error('pointeur inconnu'); };
  s.releve(); s.element.envoyer('pointerdown', doigt(9, 150, 240));
  assert.deepEqual(s.releve().map(([, e]) => [e.phase, e.id]), [['bas', 9]]);
});

test('ecoute : la molette — position, dy, mode, ctrl ; la page ne défile pas', () => {
  const s = scene();
  const e = s.element.envoyer('wheel', { clientX: 400, clientY: 300, deltaY: -100, deltaMode: 0, ctrlKey: false, timeStamp: 77 });
  assert.deepEqual(s.releve(), [['molette', { x: 300, y: 260, dy: -100, mode: 'pixel', t: 77, ctrl: false }]]);
  assert.equal(e.defaultPrevented, true);
  s.element.envoyer('wheel', { clientX: 100, clientY: 40, deltaY: 3, deltaMode: 1, ctrlKey: true });
  s.element.envoyer('wheel', { clientX: 100, clientY: 40, deltaY: 1, deltaMode: 2, ctrlKey: false });
  s.element.envoyer('wheel', { clientX: 100, clientY: 40, deltaY: 1, deltaMode: 9, ctrlKey: false });
  assert.deepEqual(s.releve().map(([, m]) => [m.dy, m.mode, m.ctrl]), [[3, 'ligne', true], [1, 'page', false], [1, 'pixel', false]]);
  // un écouteur passif ne pourrait pas retenir la page
  assert.equal(s.element.ecouteurs.find(x => x.type === 'wheel').options.passive, false);
});

test('ecoute : le menu contextuel est empêché sur l\'élément', () => {
  const s = scene();
  assert.equal(s.element.envoyer('contextmenu').defaultPrevented, true);
  assert.deepEqual(s.releve(), []);
});

test('ecoute : le clavier — code et répétition ; seules les touches que la machine connaît sont retirées au navigateur', () => {
  const s = scene();
  const evenements = [
    s.fenetre.envoyer('keydown', { code: 'Space', repeat: false, timeStamp: 10 }),
    s.fenetre.envoyer('keydown', { code: 'Space', repeat: true, timeStamp: 20 }),
    s.fenetre.envoyer('keyup', { code: 'Space', repeat: false, timeStamp: 30 }),
    s.fenetre.envoyer('keydown', { code: 'F5', repeat: false, timeStamp: 40 }),
    s.fenetre.envoyer('keyup', { code: 'F5', repeat: false, timeStamp: 50 }),
  ];
  assert.deepEqual(s.releve(), [
    ['touche', { phase: 'bas', code: 'Space', t: 10, repete: false }], ['touche', { phase: 'bas', code: 'Space', t: 20, repete: true }],
    ['touche', { phase: 'haut', code: 'Space', t: 30, repete: false }],
    ['touche', { phase: 'bas', code: 'F5', t: 40, repete: false }], ['touche', { phase: 'haut', code: 'F5', t: 50, repete: false }],
  ]);
  assert.deepEqual([0, 1, 3].map(i => evenements[i].defaultPrevented), [true, true, false], 'Space est au jeu, même répétée ; F5 reste au navigateur');
});

test('ecoute : une touche frappée avec ctrl, alt ou méta, ou dans un champ de saisie, reste au navigateur — son relâchement passe toujours', () => {
  const s = scene();
  const ailleurs = [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { target: { tagName: 'INPUT' } }, { target: { tagName: 'TEXTAREA' } },
    { target: { tagName: 'SELECT' } }, { target: { tagName: 'DIV', isContentEditable: true } }];
  for (const champs of ailleurs) {
    const e = s.fenetre.envoyer('keydown', { code: 'KeyW', repeat: false, ...champs });
    assert.equal(e.defaultPrevented, false); assert.deepEqual(s.releve(), [], JSON.stringify(champs));
    s.fenetre.envoyer('keyup', { code: 'KeyW', ...champs });
    assert.deepEqual(s.releve().map(([, t]) => t.phase), ['haut'], 'une touche tenue doit toujours pouvoir se relâcher');
  }
  // la majuscule ne retire rien au jeu, une cible ordinaire non plus
  for (const champs of [{ shiftKey: true }, { target: { tagName: 'CANVAS' } }, { target: { tagName: 'BODY', isContentEditable: false } }, { target: null }]) {
    const e = s.fenetre.envoyer('keydown', { code: 'KeyW', repeat: false, ...champs });
    assert.equal(e.defaultPrevented, true, JSON.stringify(champs)); assert.equal(s.releve().length, 1);
  }
});

test('ecoute : la perte de focus et la page cachée annulent tout', () => {
  const s = scene();
  s.fenetre.envoyer('blur', { timeStamp: 500 });
  assert.deepEqual(s.releve(), [['annuler', 500]]);
  s.page.hidden = true; s.page.envoyer('visibilitychange', { timeStamp: 600 });
  assert.deepEqual(s.releve(), [['annuler', 600]]);
  s.page.hidden = false; s.page.envoyer('visibilitychange', { timeStamp: 700 });
  assert.deepEqual(s.releve(), [], 'la page qui revient n\'annule rien');
});

test('ecoute : la fonction rendue retire tous les écouteurs et annule le geste en cours', () => {
  const s = scene(), listes = [s.element.ecouteurs, s.fenetre.ecouteurs, s.page.ecouteurs];
  assert.deepEqual(listes.map(l => l.map(e => e.type).sort()), [
    ['contextmenu', 'pointercancel', 'pointerdown', 'pointerleave', 'pointermove', 'pointerup', 'wheel'], ['blur', 'keydown', 'keyup'], ['visibilitychange']]);
  s.element.envoyer('pointerdown', doigt(7, 150, 240)); s.releve();
  s.retirer();
  assert.deepEqual(listes.map(l => l.length), [0, 0, 0]);
  assert.deepEqual(s.releve(), [['annuler', undefined]], 'le geste en cours ne recevrait jamais sa fin : il est annulé');
  s.element.envoyer('pointermove', doigt(7, 300, 240)); s.element.envoyer('wheel', { deltaY: 1 }); s.fenetre.envoyer('keydown', { code: 'Space' });
  s.fenetre.envoyer('blur'); s.page.envoyer('visibilitychange');
  assert.deepEqual(s.releve(), [], 'plus rien n\'arrive à la machine');
  assert.equal(s.element.envoyer('contextmenu').defaultPrevented, false, 'et la page retrouve son menu');
  s.retirer(); assert.deepEqual(s.releve(), [['annuler', undefined]], 'retirer deux fois ne casse rien');
});

test('ecoute : pointerleave — fin du survol, et fermeture du geste d\'un pointeur non capturé qui sort ; son commentaire dit les deux', () => {
  const emis = [], gestes = creerGestes({ surCorps: x => x < 400, emettre: g => emis.push(g) }), s = scene(gestes), releve = () => emis.splice(0);
  // un pointeur sans contact qui sort : fin du survol
  s.element.envoyer('pointermove', souris(700, 300, 0, -1, 0)); s.element.envoyer('pointerleave', souris(950, 300, 10, -1, 0));
  assert.deepEqual(releve(), [{ type: 'survol', x: 600, y: 260 }, { type: 'survol:fin' }]);
  // un contact suivi dont la capture a échoué : sa sortie ferme son geste, puisque sa levée n'arriverait pas à l'élément
  s.element.setPointerCapture = () => { throw new Error('capture refusée'); };
  s.element.envoyer('pointerdown', doigt(3, 150, 240, 20)); s.element.envoyer('pointermove', doigt(3, 250, 240, 30, -1));
  s.element.envoyer('pointerleave', doigt(3, 50, 240, 40, -1));
  assert.deepEqual(releve().map(g => g.type), ['intention:debut', 'intention:bouge', 'intention:annule']); assert.equal(gestes.etat(), 'repos');
  s.element.envoyer('pointerup', doigt(3, 50, 240, 50, 0, 0)); assert.deepEqual(releve(), [], 'la levée tardive ne fait plus rien');
  // le commentaire de l'écouteur dit ces deux effets : qui le croirait réservé au survol pourrait le retirer
  const lignes = readFileSync(new URL('../src/interface/ecoute.js', import.meta.url), 'utf8').split('\n');
  let i = lignes.findIndex(l => l.includes("'pointerleave'"));
  const k = lignes[i].indexOf('//');
  let commentaire = k < 0 ? '' : lignes[i].slice(k);
  while (i > 0 && lignes[i - 1].trim().startsWith('//')) commentaire = `${lignes[--i]} ${commentaire}`;
  assert.match(commentaire, /survol/); assert.match(commentaire, /geste/); assert.match(commentaire, /captur/);
});

test('ecoute : une levée perdue — le mouvement suivant, sans bouton, ferme le geste, puis le pointeur survole', () => {
  const emis = [], gestes = creerGestes({ emettre: g => emis.push(g) }), s = scene(gestes), releve = () => emis.splice(0);
  s.element.envoyer('pointerdown', souris(700, 300, 0, 0, 1)); s.element.envoyer('pointermove', souris(800, 300, 10, -1, 1));
  // le bouton s'est relâché sans que pointerup arrive (boîte de dialogue, capture perdue) : buttons vaut 0 au mouvement suivant
  s.element.envoyer('pointermove', souris(820, 300, 20, -1, 0));
  assert.deepEqual(releve(), [{ type: 'vue:debut' }, { type: 'vue:bouge', dx: 100, dy: 0 }, { type: 'vue:fin' }, { type: 'survol', x: 720, y: 260 }]);
  assert.equal(gestes.etat(), 'repos');
  // de même pour un stylet relevé sans pointerup : il survole
  s.element.envoyer('pointerdown', pointeur('pen', 4, 700, 300, 30, 0, 1)); s.element.envoyer('pointermove', pointeur('pen', 4, 800, 300, 40, -1, 1));
  s.element.envoyer('pointermove', pointeur('pen', 4, 810, 300, 50, -1, 0));
  assert.deepEqual(releve().map(g => g.type), ['survol:fin', 'vue:debut', 'vue:bouge', 'vue:fin', 'survol']); assert.equal(gestes.etat(), 'repos');
});

test('ecoute : de la page aux gestes, avec la vraie machine', () => {
  const emis = [], gestes = creerGestes({ surCorps: x => x < 400, emettre: g => emis.push(g) }), s = scene(gestes), releve = () => emis.splice(0);
  // un doigt touche le point (150, 240) de la page, soit (50, 200) de l'élément ; la page annonce ensuite son départ
  s.element.envoyer('pointerdown', doigt(7, 150, 240, 1000)); s.element.envoyer('pointerup', doigt(7, 150, 240, 1100, 0, 0));
  s.element.envoyer('pointerleave', doigt(7, 150, 240, 1100, 0, 0));
  assert.deepEqual(releve(), [{ type: 'toucher', x: 50, y: 200, surCorps: true }]);
  // un appui long : la boucle du jeu appelle tic
  s.element.envoyer('pointerdown', doigt(8, 150, 240, 2000)); gestes.tic(2350);
  s.element.envoyer('pointermove', doigt(8, 170, 250, 2400, -1)); s.element.envoyer('pointerup', doigt(8, 170, 250, 2500, 0, 0));
  assert.deepEqual(releve(), [{ type: 'lecture:debut', x: 50, y: 200 }, { type: 'lecture:bouge', x: 70, y: 210 }, { type: 'lecture:fin' }]);
  // un doigt que le système reprend (pointercancel) au milieu d'une intention
  s.element.envoyer('pointerdown', doigt(9, 150, 240, 3000)); s.element.envoyer('pointermove', doigt(9, 250, 240, 3016, -1));
  s.element.envoyer('pointercancel', doigt(9, 250, 240, 3032, 0, 0));
  assert.deepEqual(releve().map(g => g.type), ['intention:debut', 'intention:bouge', 'intention:annule']);
  // la souris survole, glisse la vue au bouton droit, relâche hors de l'élément (elle est capturée), puis la page annonce sa sortie
  s.element.envoyer('pointermove', souris(700, 300, 4000, -1, 0));
  s.element.envoyer('pointerdown', souris(700, 300, 4010, 2, 2)); s.element.envoyer('pointermove', souris(1100, 320, 4020, -1, 2));
  s.element.envoyer('contextmenu'); s.element.envoyer('pointerup', souris(1100, 320, 4030, 2, 0)); s.element.envoyer('pointerleave', souris(1100, 320, 4030, -1, 0));
  assert.deepEqual(releve(), [{ type: 'survol', x: 600, y: 260 }, { type: 'survol:fin' }, { type: 'vue:debut' }, { type: 'vue:bouge', dx: 400, dy: 20 }, { type: 'vue:fin' }]);
  assert.deepEqual(s.captures, [7, 8, 9, 1]);
  // un bouton pressé hors de l'élément, puis promené dessus, n'est pas un survol
  s.element.envoyer('pointermove', souris(700, 300, 5000, -1, 1)); s.element.envoyer('pointerup', souris(700, 300, 5010, 0, 0));
  assert.deepEqual(releve(), []);
  // le stylet survole l'écran sans le toucher, puis s'en éloigne
  s.element.envoyer('pointermove', pointeur('pen', 4, 700, 300, 5100, -1, 0)); s.element.envoyer('pointerleave', pointeur('pen', 4, 700, 300, 5110, -1, 0));
  assert.deepEqual(releve(), [{ type: 'survol', x: 600, y: 260 }, { type: 'survol:fin' }]);
  // sans capture, un glisser qui sort de l'élément ne recevrait jamais sa levée : la sortie le ferme
  const capture = s.element.setPointerCapture;
  s.element.setPointerCapture = () => { throw new Error('capture refusée'); };
  s.element.envoyer('pointerdown', souris(700, 300, 5200, 0, 1)); s.element.envoyer('pointermove', souris(800, 300, 5210, -1, 1));
  s.element.envoyer('pointerleave', souris(950, 300, 5220, -1, 1));
  assert.deepEqual(releve().map(g => g.type), ['vue:debut', 'vue:bouge', 'vue:fin']); assert.equal(gestes.etat(), 'repos');
  s.element.envoyer('pointerup', souris(950, 300, 5230, 0, 0)); assert.deepEqual(releve(), [], 'la levée tardive ne fait plus rien');
  s.element.setPointerCapture = capture;
  // la molette zoome autour du curseur
  s.element.envoyer('wheel', { clientX: 400, clientY: 300, deltaY: -100, deltaMode: 0, ctrlKey: false });
  const [zoom] = releve();
  assert.deepEqual([zoom.type, zoom.x, zoom.y, zoom.facteur > 1], ['vue:zoom', 300, 260, true]);
  // le clavier : une touche du jeu est retirée au navigateur, une touche tenue ne survit pas à la perte de focus
  assert.equal(s.fenetre.envoyer('keydown', { code: 'KeyD', repeat: false }).defaultPrevented, true);
  assert.equal(s.fenetre.envoyer('keydown', { code: 'F12', repeat: false }).defaultPrevented, false);
  assert.deepEqual(gestes.deplacement(), { x: -1, y: 0 }, 'KeyD fait voir à droite : l\'image glisse vers la gauche');
  s.element.envoyer('pointerdown', doigt(7, 150, 240, 6000)); s.element.envoyer('pointermove', doigt(7, 300, 240, 6010, -1)); releve();
  s.fenetre.envoyer('blur', { timeStamp: 6020 });
  assert.deepEqual(releve(), [{ type: 'intention:annule' }]); assert.deepEqual(gestes.deplacement(), { x: 0, y: 0 }); assert.equal(gestes.etat(), 'repos');
  // retirer les écouteurs au milieu d'un geste le ferme
  s.element.envoyer('pointerdown', doigt(7, 700, 240, 7000)); s.element.envoyer('pointermove', doigt(7, 800, 240, 7010, -1)); releve();
  s.retirer();
  assert.deepEqual(releve(), [{ type: 'vue:fin' }]); assert.equal(gestes.etat(), 'repos');
});

test('ecoute (sprint S1, lot S1-1d ; WCAG 2.1.1) : Entrée frappée sur un bouton qui a le focus le presse, elle ne vient pas au jeu ; une carte pleine montrée garde Tab et Entrée pour ses boutons ; ailleurs, elles viennent au jeu', () => {
  const s = scene(), bouton = { tagName: 'BUTTON' };
  assert.equal(s.fenetre.envoyer('keydown', { code: 'Enter', target: bouton }).defaultPrevented, false); assert.deepEqual(s.releve(), []);
  s.fenetre.envoyer('keydown', { code: 'Enter', target: { tagName: 'CANVAS' } }); assert.equal(s.releve().length, 1);
  s.page.querySelector = () => ({});
  for (const code of ['Tab', 'Enter']) { assert.equal(s.fenetre.envoyer('keydown', { code }).defaultPrevented, false); assert.deepEqual(s.releve(), [], code); }
  s.page.querySelector = () => null;
  assert.equal(s.fenetre.envoyer('keydown', { code: 'Tab' }).defaultPrevented, true); assert.equal(s.releve().length, 1);
});
