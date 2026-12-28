// PLASMODE v2 — la traduction des gestes : une machine à états pure.
// Elle reçoit des entrées normalisées (pointeurs, molette, touches, tic de chaque image) et émet des gestes : des objets
// simples { type, … } en pixels CSS de l'écran. Aucun accès au navigateur ni à une horloge : toutes les durées viennent
// des horodatages reçus (millisecondes), et les mêmes entrées donnent toujours les mêmes gestes.
//
// Les états (un seul geste de pointeur à la fois ; un debut reçoit toujours exactement une fin ou un annule) :
//   repos      aucun contact suivi ; une souris ou un stylet sans bouton y survole (survol, survol:repos, survol:fin) ; le
//              repos du survol, comme l'appui long, tolère un déplacement sous le jeu
//   appui      un contact posé, pas encore décidé : relâché, c'est un toucher ; sorti du jeu, un glisser ; tenu jusqu'à
//              dureeLecture (doigt et stylet, constaté par tic), une lecture
//   intention  glisser parti du corps du joueur (intention:debut, intention:bouge, puis intention:fin ou intention:annule)
//   vue        glisser parti du vide, ou bouton droit ou du milieu de la souris tenu (vue:debut, vue:bouge, vue:fin)
//   vide       (sprint S1, § 3.2, option videSansVue) glisser gauche de la souris parti hors du corps : il ne bouge pas la vue
//              (vide:debut, vide:bouge, puis vide:fin ou vide:annule) ; l'appelant dit pourquoi il ne donne rien
//   lecture    la loupe suit le contact jusqu'à sa levée (lecture:debut, lecture:bouge, lecture:fin)
//   coupe      (J2, option coupe) glisser au bouton droit de la souris quand coupe.droit() est vrai, ou tout glisser quand
//              coupe.armee() est vrai (la Lame armée) : coupe:debut, coupe:bouge, puis coupe:fin ou coupe:annule ; le
//              segment va du point d'appui au point de levée
//   pincement  deux doigts, ou deux stylets : la vue suit leur milieu (vue:bouge) et zoome du rapport de leurs écarts
//              (vue:zoom) ; tant qu'un contact est suivi, un contact d'un autre genre (la souris près d'un doigt, une paume
//              sous le stylet) est ignoré
//   attente    des contacts restent posés mais ne font plus rien tant que tous ne sont pas levés (après un pincement,
//              après Escape, qui ferme le geste ouvert ou, pendant un appui, l'abandonne et émet action annuler)
// La molette, les touches de zoom et les actions directes émettent vue:zoom et vue:bouge sans ouvrir de geste.
// vue:zoom { facteur, x, y } porte toujours un point de l'écran : celui du curseur, du milieu des doigts ou de l'action
// directe, et, pour un zoom qui n'en a pas (touches, bouton, molette sans position), le centre que donne l'option centre().
// Une seule convention pour déplacer la vue : vue:bouge { dx, dy }, deplacer(dx, dy) et deplacement() disent tous le
// glissement de l'image à l'écran (le point saisi suit le doigt) ; pour voir plus haut, au doigt comme à la flèche du
// haut, l'image descend : dy > 0.
//
// Les entrées :
//   pointeur({ phase: 'bas' | 'bouge' | 'haut' | 'annule', id, x, y, t, genre: 'doigt' | 'souris' | 'stylet', bouton, maj })
//     maj : Maj tenue, que la machine ne lit pas (le contrôle : un clic y pose un jalon) ;
//     bouton : celui qui s'enfonce pour 'bas' (0 gauche, 1 milieu, 2 droit), celui qui est tenu pour 'bouge' (−1 : aucun).
//     Un contact s'ouvre par 'bas' et se ferme par 'haut' ou 'annule', quel que soit le bouton relâché. Sans contact,
//     'annule' dit que le pointeur qui survolait est parti. La souris et le stylet bougent aussi sans contact : pour eux, un
//     'bouge' sans aucun bouton tenu (−1) dit que la levée s'est perdue (boîte de dialogue, capture perdue) ; le contact est
//     annulé, comme par 'annule', et le pointeur survole.
//   molette({ x, y, dy, mode: 'pixel' | 'ligne' | 'page', t, ctrl })   zoome autour de (x, y), ou de centre() sans position
//                                                                       finie ; t et ctrl ne comptent pas
//   touche({ phase: 'bas' | 'haut', code, t, repete, maj })            rend true si la table connaît ce code ; maj : Maj tenue
//   tic(t)       à chaque image : lui seul constate l'appui long et le repos du survol
//   annuler(t)   perte de focus, page cachée : tout se ferme, les contacts et les touches tenues sont oubliés
// Une entrée qui n'est pas un objet (absente, null, un nombre…) est ignorée ; aucune entrée ne lève d'exception.
// Les gestes d'une entrée sont livrés à emettre une fois l'entrée entièrement traitée : emettre peut donc rappeler la
// machine (annuler(), zoomer()…) sans la surprendre au milieu d'une transition.

/**
 * La table par défaut des touches : `code` (la place de la touche, quelle que soit la disposition du clavier) → action.
 * La machine exécute elle-même 'deplacer:gauche|droite|haut|bas' (faire voir ce côté du monde ; lues par deplacement()),
 * 'zoom:plus|moins' (un cran de vue:zoom autour de centre()) et 'annuler' (ferme le geste ouvert, s'il y en a un) ; elle
 * émet toutes les autres, et 'annuler' quand aucun geste n'est ouvert : action { nom, phase }.
 */
export const TOUCHES = Object.freeze({
  ArrowLeft: 'deplacer:gauche', KeyA: 'deplacer:gauche', ArrowRight: 'deplacer:droite', KeyD: 'deplacer:droite',
  ArrowUp: 'deplacer:haut', KeyW: 'deplacer:haut', ArrowDown: 'deplacer:bas', KeyS: 'deplacer:bas',
  Equal: 'zoom:plus', NumpadAdd: 'zoom:plus', Minus: 'zoom:moins', NumpadSubtract: 'zoom:moins',
  Space: 'pause', Escape: 'annuler', Tab: 'lentille:suivante',
  Digit1: 'raccourci:1', Digit2: 'raccourci:2', Digit3: 'raccourci:3', Digit4: 'raccourci:4', Digit5: 'raccourci:5',
  Digit6: 'raccourci:6', Digit7: 'raccourci:7', Digit8: 'raccourci:8', Digit9: 'raccourci:9',
});

/**
 * La table du J1 (cahier du J1, § 6.5), refondue au sprint S1 (docs/v2/s1/SPEC.md § 3.2) : celle du socle, où Tab passe à
 * l'épingle suivante (avec Maj, la précédente : l'action porte `maj: true`), plus V (la lentille suivante, à la place de Tab),
 * B (l'action « lent », × 0,5 tant qu'elle est tenue, à la place de Maj), F (« d'abord »), Suppr (lever) et Entrée (ouvrir la
 * feuille de l'épingle choisie, ou confirmer) ; (S1-2c1, décision 161 e) C, la croix de visée. Chaque action part à l'appui (phase 'bas') et au relâchement (phase 'haut'). La
 * page la passe à creerGestes ; la table du socle reste telle quelle.
 */
export const TOUCHES_J1 = Object.freeze({ ...TOUCHES, Tab: 'epingle:suivante', KeyV: 'lentille:suivante', KeyB: 'lent', KeyF: 'dabord', Delete: 'lever', Enter: 'valider', KeyC: 'croix' });

/**
 * La table du J2 (cahier du jalon 2, § 6.1 et § 5.3) : celle du J1, plus L (arme ou désarme la Lame) et P (ouvre et ferme
 * le panneau Pouls), émises comme actions. (S1-2c1) Le contrôle y ajoute les touches des cases de la barre d'ordres (ordres.js, CASES).
 */
export const TOUCHES_J2 = Object.freeze({ ...TOUCHES_J1, KeyL: 'lame', KeyP: 'pouls', KeyT: 'tenir' });

const ECART_MIN = 8;                            // px : en deçà, l'écart d'un pincement compte pour 8
const ZOOM_MAX = 4;                             // un vue:zoom ne dépasse jamais × 4 ni ÷ 4
const LIGNE = 16, PAGE = 400, CRAN_MAX = 400;   // px : ce que valent une ligne et une page de molette, et la borne d'un cran
const ZOOM_PAR_PIXEL = 0.002;                   // un cran ordinaire de 100 px zoome de exp(0,2), soit 22 %
const CRAN = Math.exp(100 * ZOOM_PAR_PIXEL);    // ce que vaut une touche de zoom
// ce qu'émet un geste que l'on quitte sans l'accomplir
const FERMETURES = { intention: 'intention:annule', vue: 'vue:fin', pincement: 'vue:fin', lecture: 'lecture:fin', coupe: 'coupe:annule', vide: 'vide:annule' };
const fini = Number.isFinite;
// Une entrée (ou les options) est un objet ; toute autre valeur, null compris, compte pour une entrée absente.
const objet = e => typeof e === 'object' && e !== null;
// Les genres qui pincent : deux doigts, ou deux stylets ; jamais la souris, qui n'a qu'un contact, ni un genre inconnu.
const tactile = genre => genre === 'doigt' || genre === 'stylet';
/** (J2, décision 90 b) Le jeu du doigt Lame armée, en px (10 px sinon). */
export const JEU_LAME = 4;

// Les genres qui bougent aussi sans contact, et seuls à survoler : la souris et le stylet (un doigt n'existe qu'au contact).
const survolant = genre => genre === 'souris' || genre === 'stylet';

/**
 * Crée la machine à gestes. Options : `surCorps(x, y, rayon)` dit si le point de l'écran touche le corps du joueur (par
 * défaut : jamais) ; `emettre(geste)` reçoit chaque geste ; `jeuDoigt` (10 px) et `jeuSouris` (4 px), déplacement en deçà
 * duquel un appui n'est pas un glisser ; `jeuLame` (4 px), le jeu du doigt Lame armée (J2, décision 90 b : une coupe
 * courte au portrait ouvre son fantôme) ; `videSansVue` (faux ; S1, § 3.2) : à la souris, le glisser gauche parti hors du
 * corps ne bouge pas la vue (état vide) ; `dureeLecture` (350 ms) ; `rayonDoigt` (14 px) et `rayonSouris` (3 px), passés à
 * surCorps ; `dureeRepos` (350 ms) d'immobilité avant survol:repos ; `touches` (table code → action) ; `centre()` rend
 * `{ x, y }`, le point de l'écran autour duquel se fait un zoom qui n'a pas de point à lui (touches de zoom, zoomer() sans
 * point, molette sans position) : le centre de la zone utile, que seul l'appelant connaît (par défaut le coin haut-gauche,
 * (0, 0)) ; s'il ne rend pas de point fini, un tel zoom n'est pas émis. Le stylet prend le jeu et le rayon du doigt.
 * @returns {{ pointeur: Function, molette: Function, touche: Function, tic: Function, annuler: Function,
 *   zoomer: Function, deplacer: Function, deplacement: () => { x: number, y: number }, etat: () => string }}
 */
export function creerGestes(options) {
  const {
    surCorps = () => false, emettre: livrer = () => {}, jeuDoigt = 10, jeuSouris = 4, jeuLame = JEU_LAME, dureeLecture = 350,
    rayonDoigt = 14, rayonSouris = 3, dureeRepos = 350, touches = TOUCHES, centre = () => ({ x: 0, y: 0 }), coupe = null, videSansVue = false,
  } = objet(options) ? options : {};
  // (J2) le glisser droit est une coupe ; la Lame armée fait de tout glisser une coupe
  const droitCoupe = () => objet(coupe) && typeof coupe.droit === 'function' && coupe.droit() === true;
  const lameArmee = () => objet(coupe) && typeof coupe.armee === 'function' && coupe.armee() === true;
  let etat = 'repos';
  const contacts = new Map();   // les contacts suivis, deux au plus : id → { x, y, genre }, leur dernière position
  let appui = null;             // l'appui qui a ouvert le geste : { x, y, t, jeu, corps, long }
  let survol = null;            // le pointeur qui survole : { id, x, y, x0, y0, t, repos }
  const tenues = new Map();     // les touches tenues : code → déplacement tenu ou action émise (null : rien à relâcher)
  const file = [];              // les gestes émis, pas encore livrés
  let enLivraison = false;

  const emettre = geste => { file.push(geste); };

  // Livre les gestes en attente, dans l'ordre. Un rappel venu de emettre ajoute les siens au bout de la file en cours.
  // Une exception de emettre remonte à l'appelant ; ce qui n'était pas encore livré l'est à l'entrée suivante.
  function livrerFile() {
    if (enLivraison) return;
    enLivraison = true;
    let n = 0;
    try { while (n < file.length) livrer(file[n++]); } finally { file.splice(0, n); enLivraison = false; }
  }

  // ---------------------------------------------------------------- la vue

  // Les deux actions directes, pour les boutons de l'interface ; tout vue:zoom et tout vue:bouge passe par elles.
  // Tout vue:zoom porte son point en pixels de l'écran : (x, y) s'il est fini, sinon celui que rend centre() ; sans l'un ni
  // l'autre, rien n'est émis (une caméra prendrait un point absent pour le coin (0, 0) sans le savoir).
  function zoomer(facteur, x, y) {
    if (!(facteur > 0)) return;
    const borne = Math.min(ZOOM_MAX, Math.max(1 / ZOOM_MAX, facteur));
    if (borne === 1) return;
    const point = fini(x) && fini(y) ? { x, y } : centre();
    if (objet(point) && fini(point.x) && fini(point.y)) emettre({ type: 'vue:zoom', facteur: borne, x: point.x, y: point.y });
  }

  // (dx, dy) : le glissement de l'image à l'écran, celui du doigt qui la tire (dy > 0 : l'image descend, on voit plus haut).
  function deplacer(dx, dy) {
    if (fini(dx) && fini(dy) && (dx !== 0 || dy !== 0)) emettre({ type: 'vue:bouge', dx, dy });
  }

  // ---------------------------------------------------------------- les pointeurs

  // Quitte le geste en cours sans l'accomplir : l'intention est annulée, la vue ou la lecture se termine.
  function quitter(vers) {
    const fermeture = FERMETURES[etat];
    etat = vers;
    if (fermeture) emettre({ type: fermeture });
  }

  function finirSurvol() {
    if (!survol) return;
    survol = null;
    emettre({ type: 'survol:fin' });
  }

  // Le milieu et l'écart des deux contacts d'un pincement.
  function pince() {
    const [a, b] = contacts.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, ecart: Math.max(ECART_MIN, Math.hypot(b.x - a.x, b.y - a.y)) };
  }

  function poser({ id, x, y, t, genre, bouton = 0 }) {
    const souris = genre === 'souris';
    finirSurvol();
    if (!fini(x) || !fini(y) || (souris && bouton !== 0 && bouton !== 1 && bouton !== 2)) return;
    if (contacts.has(id)) lever(id, true);   // la fin du contact précédent s'est perdue : il est annulé
    if (contacts.size === 2) return;         // deux contacts au plus sont suivis
    if (etat === 'repos' && souris && bouton === 2 && droitCoupe()) {   // (J2) bouton droit : une coupe, d'où que l'on parte
      appui = { x, y, t, jeu: jeuSouris, corps: false, long: false };
      contacts.set(id, { x, y, genre });
      etat = 'coupe';
      emettre({ type: 'coupe:debut', x, y });
    } else if (etat === 'repos' && souris && bouton !== 0) {   // bouton droit ou du milieu : la vue, d'où que l'on parte
      contacts.set(id, { x, y, genre });
      etat = 'vue';
      emettre({ type: 'vue:debut' });
    } else if (etat === 'repos') {
      // (J2, décision 90 b) Lame armée, le doigt glisse dès jeuLame px
      appui = { x, y, t, jeu: souris ? jeuSouris : lameArmee() ? Math.min(jeuLame, jeuDoigt) : jeuDoigt, corps: !!surCorps(x, y, souris ? rayonSouris : rayonDoigt), long: !souris };
      contacts.set(id, { x, y, genre });
      etat = 'appui';
    } else {                                            // un second contact : seuls deux doigts, ou deux stylets, pincent
      const [premier] = contacts.values();
      if (genre !== premier.genre || !tactile(genre)) return;   // la souris près d'un doigt, une paume sous le stylet : ignorés
      contacts.set(id, { x, y, genre });
      if (etat === 'vue') etat = 'pincement';           // le glisser de la vue se poursuit à deux doigts
      else if (etat !== 'attente') { quitter('pincement'); emettre({ type: 'vue:debut' }); }
    }
  }

  function bouger(contact, { x, y }) {
    if (!fini(x) || !fini(y) || (x === contact.x && y === contact.y)) return;
    if (etat === 'pincement') {
      const avant = pince();
      contact.x = x; contact.y = y;
      const apres = pince();
      deplacer(apres.x - avant.x, apres.y - avant.y);        // le milieu emmène la vue,
      zoomer(apres.ecart / avant.ecart, apres.x, apres.y);   // puis le zoom se fait autour de lui : il reste sous les doigts
      return;
    }
    const dx = x - contact.x, dy = y - contact.y;
    contact.x = x; contact.y = y;
    if (etat === 'intention') emettre({ type: 'intention:bouge', x0: appui.x, y0: appui.y, x, y });
    else if (etat === 'coupe') emettre({ type: 'coupe:bouge', x0: appui.x, y0: appui.y, x, y });
    else if (etat === 'vide') emettre({ type: 'vide:bouge', dx, dy });
    else if (etat === 'vue') deplacer(dx, dy);
    else if (etat === 'lecture') emettre({ type: 'lecture:bouge', x, y });
    else if (etat === 'appui' && Math.hypot(x - appui.x, y - appui.y) >= appui.jeu) {   // le jeu se mesure depuis le point d'appui
      if (lameArmee()) {   // (J2) Lame armée : le glisser est une coupe, d'où qu'il parte
        etat = 'coupe';
        emettre({ type: 'coupe:debut', x: appui.x, y: appui.y });
        emettre({ type: 'coupe:bouge', x0: appui.x, y0: appui.y, x, y });
      } else if (appui.corps) {
        etat = 'intention';
        emettre({ type: 'intention:debut', x: appui.x, y: appui.y });
        emettre({ type: 'intention:bouge', x0: appui.x, y0: appui.y, x, y });
      } else if (videSansVue && contact.genre === 'souris') {   // (S1, § 3.2) la souris : la vue est au bouton du milieu
        etat = 'vide';
        emettre({ type: 'vide:debut' });
        emettre({ type: 'vide:bouge', dx: x - appui.x, dy: y - appui.y });
      } else {
        etat = 'vue';
        emettre({ type: 'vue:debut' });
        deplacer(x - appui.x, y - appui.y);   // le premier pas rattrape le doigt : le point saisi reste sous lui
      }
    }
  }

  // Un contact suivi s'en va : son geste s'accomplit (levée) ou se ferme sans s'accomplir (annulation).
  function lever(id, annule) {
    const { x, y } = contacts.get(id);
    contacts.delete(id);
    if (etat === 'appui' && !annule) {
      etat = 'repos';
      emettre({ type: 'toucher', x: appui.x, y: appui.y, surCorps: appui.corps });
    } else if (etat === 'intention' && !annule && Math.hypot(x - appui.x, y - appui.y) >= appui.jeu) {
      etat = 'repos';
      emettre({ type: 'intention:fin', x0: appui.x, y0: appui.y, x, y });
    } else if (etat === 'vide' && !annule) {
      etat = 'repos';
      emettre({ type: 'vide:fin', x0: appui.x, y0: appui.y, x, y });
    } else if (etat === 'coupe' && !annule) {
      etat = contacts.size ? 'attente' : 'repos';
      emettre({ type: 'coupe:fin', x0: appui.x, y0: appui.y, x, y });
    } else quitter(contacts.size ? 'attente' : 'repos');   // d'un pincement, le doigt qui reste ne fait plus rien
  }

  // Un pointeur sans contact suivi : seuls la souris et le stylet survolent, sans bouton tenu, et seulement au repos.
  // Comme l'appui long, le repos se mesure depuis le point où l'immobilité a commencé, au jeu près (celui de la souris, ou
  // du doigt pour le stylet, qui tremble) : en deçà, le survol suit le curseur sans repousser le délai, et une fois le repos
  // annoncé, plus rien n'est émis (un tremblement ne l'interrompt pas) ; au-delà, c'est un mouvement, le délai repart de là.
  function survoler({ phase, id, x, y, t, genre, bouton }) {
    if (phase === 'annule' || (phase === 'bouge' && bouton >= 0)) {   // il est parti, ou il tient un bouton
      if (survol && survol.id === id) finirSurvol();
    } else if (phase === 'bouge' && etat === 'repos' && survolant(genre) && fini(x) && fini(y)) {
      const meme = survol && survol.id === id;
      if (meme && survol.x === x && survol.y === y) return;   // aucun déplacement
      if (meme && Math.hypot(x - survol.x0, y - survol.y0) < (genre === 'souris' ? jeuSouris : jeuDoigt)) {
        if (survol.repos) return;   // le repos annoncé tient
        survol.x = x; survol.y = y;
      } else survol = { id, x, y, x0: x, y0: y, t, repos: false };   // (x0, y0, t) : où et quand l'immobilité a commencé
      emettre({ type: 'survol', x, y });
    }
  }

  function pointeur(entree) {
    if (!objet(entree)) return;
    const { phase, id } = entree, contact = contacts.get(id);
    if (phase === 'bas') poser(entree);
    else if (!contact) survoler(entree);
    else if (phase === 'bouge' && entree.bouton === -1 && survolant(contact.genre)) { lever(id, true); survoler(entree); }   // sa levée s'est perdue
    else if (phase === 'bouge') bouger(contact, entree);
    else if (phase === 'haut') { bouger(contact, entree); lever(id, false); }   // la levée porte le dernier pas
    else if (phase === 'annule') lever(id, true);
  }

  function tic(t) {
    if (etat === 'appui' && appui.long && t - appui.t >= dureeLecture) {
      const [{ x, y }] = contacts.values();
      etat = 'lecture';
      emettre({ type: 'lecture:debut', x, y });
    }
    if (survol && !survol.repos && t - survol.t >= dureeRepos) {
      survol.repos = true;
      emettre({ type: 'survol:repos', x: survol.x, y: survol.y });
    }
  }

  // ---------------------------------------------------------------- la molette et le clavier

  // Le facteur ne dépend que de dy ramené en pixels : ni la position, ni l'instant, ni ctrl (le pincement d'un pavé tactile
  // arrive en petits pas de molette avec ctrl) ne le changent.
  function molette(entree) {
    if (!objet(entree)) return;
    const { x, y, dy, mode } = entree, pas = dy * (mode === 'ligne' ? LIGNE : mode === 'page' ? PAGE : 1);
    const cran = Math.exp(Math.min(CRAN_MAX, Math.abs(pas)) * ZOOM_PAR_PIXEL);
    zoomer(pas < 0 ? cran : 1 / cran, x, y);   // vers le haut on s'approche ; vers le bas, l'inverse exact
  }

  // Une répétition n'est jamais un appui : seul l'appui franc d'une touche non tenue compte.
  // Escape (l'action 'annuler') ferme d'abord le geste ouvert, celui dont l'appelant a reçu le debut ; s'il n'y en a pas, elle
  // est émise comme les autres actions, pour que l'appelant ferme ce qui est ouvert chez lui. Un appui pas encore décidé
  // est abandonné au passage : sa levée ne fera ni toucher, ni glisser, ni lecture.
  function touche(entree) {
    if (!objet(entree)) return false;
    const { phase, code, repete } = entree, nom = touches[code];
    if (typeof nom !== 'string') return false;
    if (phase === 'bas' && !repete && !tenues.has(code)) {
      if (nom.startsWith('deplacer:')) tenues.set(code, nom);
      else if (nom === 'zoom:plus' || nom === 'zoom:moins') { tenues.set(code, null); zoomer(nom === 'zoom:plus' ? CRAN : 1 / CRAN); }
      else if (nom === 'annuler' && FERMETURES[etat]) { tenues.set(code, null); quitter('attente'); }   // d'abord le geste ouvert
      else {
        if (nom === 'annuler' && etat === 'appui') quitter('attente');   // l'appui pas encore décidé n'ouvrait rien : il est abandonné
        tenues.set(code, nom); emettre(entree.maj === true ? { type: 'action', nom, phase: 'bas', maj: true } : { type: 'action', nom, phase: 'bas' });
      }
    } else if (phase === 'haut' && tenues.has(code)) {
      const tenue = tenues.get(code);
      tenues.delete(code);
      if (tenue && !tenue.startsWith('deplacer:')) emettre({ type: 'action', nom: tenue, phase: 'haut' });
    }
    return true;
  }

  // Le glissement de l'image que demandent les touches tenues, de longueur 0 ou 1, dans la convention de deplacer() et de
  // vue:bouge : la flèche du haut fait voir plus haut, donc l'image descend (y = +1), comme sous un doigt qui la tire vers
  // le bas. La boucle le passe tel quel : deplacer(x × vitesse × durée, y × vitesse × durée).
  function deplacement() {
    let gauche = 0, droite = 0, haut = 0, bas = 0;
    for (const nom of tenues.values()) {
      if (nom === 'deplacer:gauche') gauche = 1; else if (nom === 'deplacer:droite') droite = 1;
      else if (nom === 'deplacer:haut') haut = 1; else if (nom === 'deplacer:bas') bas = 1;
    }
    const x = gauche - droite, y = haut - bas, norme = x && y ? Math.SQRT1_2 : 1;
    return { x: x * norme, y: y * norme };
  }

  // Les levées et les relâchements peuvent ne jamais arriver : rien n'attend, tout est oublié.
  function annuler() {
    contacts.clear();
    quitter('repos');
    finirSurvol();
    for (const code of [...tenues.keys()]) touche({ phase: 'haut', code });
  }

  // Une entrée publique : la traiter entièrement, puis livrer ses gestes.
  const traiter = f => (...args) => { try { return f(...args); } finally { livrerFile(); } };
  return {
    pointeur: traiter(pointeur), molette: traiter(molette), touche: traiter(touche), tic: traiter(tic), annuler: traiter(annuler),
    zoomer: traiter(zoomer), deplacer: traiter(deplacer), deplacement, etat: () => etat,
  };
}
