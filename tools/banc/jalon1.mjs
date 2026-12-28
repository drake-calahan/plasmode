// Banc du jalon 1 (cahier du J1, § 2.3 et § 7.7, lot C) : la page du jeu jouée au vrai navigateur.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\jalon1.mjs -Requete "mute&etape=depart"
// L'étape se lit dans l'adresse (&etape=...), chacune tient en moins de 2 minutes :
//   depart          la page démarre sans erreur, la carte de titre, puis la goutte après [Commencer]
//   j1-19           J1-19 par vrais événements : à la souris (1 280 × 720), ou au toucher avec &doigt (823 × 707,
//                   densité 2 ; (T2b-26) &doigt=390x844, une autre taille) ; captures à 0, 60, 180 et 360 s (ou sur la carte de fin) : vue simple, lentille Flux,
//                   carte de lecture
//   j1-05b          J1-05b : les parties de J1-05a (Éveil, scripté, graines 1 à 3) rejouées par journal en mode banc,
//                   sauvegardées au tic 2 000, reprises dans une page neuve, menées à 4 800 tics
//   j1-22           J1-22 : le pilote sur le disque de 2 000 cellules, graine 1, 3 000 tics, 3 fois
//   j1-24           J1-24 : Éveil joué par le scripté à × 4, 3 600 tics (&essai=n pour numéroter l'une des 3 parties)
//   puce            la puce « Tronc » d'une première apparition et l'étiquette de la flèche de faim (second contrôle du
//                   lot C, point 4) : Éveil, scripté, graine 1, au téléphone (823 × 707, densité 2, &dpr=1 possible),
//                   captures aux tics 1 150, 1 200 et 1 250 ; rend la place et la boîte de chaque puce d'apparition
// Les entrées passent par le navigateur (CDP : souris, toucher, clavier) ; window.__v2 ne sert qu'à lire et au temps.
const attendre = ms => new Promise(r => setTimeout(r, ms));

export default async (a) => {
  const ici = new URL(await a.eval('location.href'));
  const etape = ici.searchParams.get('etape') || 'depart', origine = ici.origin;
  const doigt = ici.searchParams.has('doigt');
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const errs = () => lire('window.__errs || []');
  async function aller(chemin, attente = 2500) {
    await a.send('Page.navigate', { url: origine + '/' + chemin });
    await attendre(attente);
    for (let k = 0; k < 40 && !(await a.eval('!!window.__v2')); k++) await attendre(250);
  }
  async function bouton(texte) {
    const r = await lire(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(texte)} && b.offsetParent !== null); if (!b) return null; const c = b.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; })()`);
    return r;
  }
  async function role(r) {
    return lire(`(() => { const b = document.querySelector('[data-role=${r}]'); if (!b || b.offsetParent === null) return null; const c = b.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; })()`);
  }
  // gestes : souris ou toucher
  const touche = (type, x, y) => a.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }] });
  async function toucher(x, y) {
    if (doigt) { await touche('touchStart', x, y); await attendre(70); await touche('touchEnd', x, y); }
    else { await a.move(x, y); await a.mouse('mousePressed', x, y); await attendre(40); await a.mouse('mouseReleased', x, y); }
    await attendre(250);
  }
  async function glisser(x0, y0, x1, y1, droit = false) {
    // (T2b-26) au doigt, des pas de 12 px au moins : en rendu logiciel, chacun attend une image, et le jeu prenait les premiers, sous son seuil de glisser, pour un doigt immobile (à 390 × 844)
    const n = doigt ? Math.max(2, Math.min(14, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 12))) : 14;
    if (doigt) {
      await touche('touchStart', x0, y0);
      for (let i = 1; i <= n; i++) { await touche('touchMove', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await attendre(16); }
      await attendre(40); await touche('touchEnd', x1, y1);
    } else {
      const b = droit ? 'right' : 'left', bs = droit ? 2 : 1;
      await a.move(x0, y0); await a.mouse('mousePressed', x0, y0, b, bs); await attendre(40);
      for (let i = 1; i <= n; i++) { await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n, button: b, buttons: bs }); await attendre(16); }
      await a.mouse('mouseReleased', x1, y1, b, bs);
    }
    await attendre(300);
  }
  const versEcran = (x, y) => lire(`window.__v2.versEcran(${x}, ${y})`);
  const nJournal = async () => (await lire('window.__v2.journal()')).length;
  // (T2b-26) un bouton pressé, puis l'état attendu, 20 s au plus : en rendu logiciel, l'image qui le prend peut tarder
  async function presser(r, champ) { const lireChamp = async () => (await lire('window.__v2.controle()'))[champ], avant = await lireChamp(), q = await role(r); if (!q) return avant; await toucher(q[0], q[1]); for (let k = 0; k < 80 && (await lireChamp()) === avant; k++) await attendre(250); return lireChamp(); }
  async function jusquA(tic, borne = 100000) {
    const t0 = Date.now();
    for (;;) { const i = await lire('window.__v2.info()'); if (i.tic >= tic || i.fin || i.issue.etat !== 'enCours' || Date.now() - t0 > borne) return i; await attendre(200); }
  }

  if (etape === 'depart') {
    await attendre(1500);
    const e0 = await errs();
    await a.shot('c-depart-titre');
    const c = await bouton('Commencer');
    if (c) await toucher(c[0], c[1]);
    await attendre(4000);
    await a.shot('c-depart-goutte');
    return { erreurs: e0.concat(await errs()), commencer: !!c, info: (await lire('window.__v2.info()')).tic };
  }

  if (etape === 'j1-19') {
    const nom = doigt ? 'doigt' : 'souris', [largeur, hauteur] = (ici.searchParams.get('doigt') || '823x707').split('x').map(Number);
    if (doigt) {
      await a.send('Emulation.setDeviceMetricsOverride', { width: largeur, height: hauteur, deviceScaleFactor: Number(ici.searchParams.get('dpr')) || 2, mobile: true });   // (T2b-26) &dpr=1 : quatre fois moins de points à peindre sans carte graphique
      await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    } else await a.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    // une partie neuve : la carte de titre, [Commencer]
    await aller(`index.html?mute${doigt ? '&touch' : ''}`);
    const rapport = { gestes: [], captures: [] };
    const c = await bouton('Commencer');
    if (c) await toucher(c[0], c[1]);
    await attendre(800);
    // les trois vues d'un instant : simple, lentille Flux (V ; Tab avant le lot S1-1d), carte de lecture sur le corps
    async function trois(t) {
      const tag = `j1-19-${nom}-${String(t).padStart(3, '0')}`;
      await a.shot(`${tag}-simple`);
      if (doigt) { const l = await role('lentille'); if (l) await toucher(l[0], l[1]); }
      else { await a.key('keyDown', 'v', 'KeyV', 86); await a.key('keyUp', 'v', 'KeyV', 86); }
      await attendre(500);
      await a.shot(`${tag}-flux`);
      if (doigt) { const l = await role('lentille'); if (l) await toucher(l[0], l[1]); }
      else { await a.key('keyDown', 'v', 'KeyV', 86); await a.key('keyUp', 'v', 'KeyV', 86); }
      // la carte de lecture : survol, ou doigt immobile (posé 0,6 s, capture doigt posé)
      const info = await lire('window.__v2.info()');
      const corps = await versEcran(52.5, 52.5);
      let lu = false;
      if (doigt) { await touche('touchStart', corps.x, corps.y); await attendre(700); lu = (await lire('window.__v2.controle()')).lecture !== null; await a.shot(`${tag}-lecture`); await touche('touchEnd', corps.x, corps.y); }
      else { await a.move(corps.x, corps.y); await attendre(700); lu = (await lire('window.__v2.controle()')).lecture !== null; await a.shot(`${tag}-lecture`); await a.move(5, 360); }
      await attendre(300);
      rapport.captures.push({ t, tic: info.tic, lecture: lu, feuille: (await lire('window.__v2.controle()')).feuille !== null });
    }
    await trois(0);
    // (T2b-26) `attendu` : le geste doit inscrire sa commande ; elle peut venir après quelques images lentes, 20 s au plus
    const geste = async (nomG, f, attendu = false) => { const n0 = await nJournal(); await f(); await attendre(400); for (let k = 0; attendu && k < 80 && (await nJournal()) === n0; k++) await attendre(250); const n1 = await nJournal(); rapport.gestes.push({ geste: nomG, commandes: n1 - n0 }); };
    const corps = await versEcran(52.5, 52.5), f1 = await versEcran(68.5, 52.5);
    // 1. glisser vers un flocon
    await geste('glisser vers un flocon', () => glisser(corps.x, corps.y, f1.x, f1.y), true);
    // 2. toucher le sol libre
    const sol = await versEcran(40.5, 36.5);
    await geste('toucher le sol libre', () => toucher(sol.x, sol.y), true);
    // 3. un troisième glisser, puis répondre à « Remplacer quelle épingle ? »
    const f2 = await versEcran(72.5, 30.5);
    await geste('troisième glisser et réponse', async () => {
      await glisser(corps.x, corps.y, f2.x, f2.y);
      for (let k = 0; k < 80 && (await lire("document.querySelector('.question .choix') === null")); k++) await attendre(250);
      rapport.question = (await lire('window.__v2.controle()')).question !== null;
      const ch = await lire(`(() => { const b = document.querySelector('.question .choix'); if (!b) return null; const c = b.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; })()`);
      if (ch) await toucher(ch[0], ch[1]);
      for (let k = 0; ch && k < 80 && (await lire('window.__v2.controle()')).question !== null; k++) await attendre(250);
    }, true);
    // 4. toucher une épingle, puis [Lever]
    await geste('épingle puis [Lever]', async () => {
      const ep = await lire('window.__v2.epingles()');
      if (!ep.length) return;
      await toucher(ep[0].ex, ep[0].ey);
      for (let k = 0; k < 80 && (await lire('window.__v2.controle()')).feuille === null; k++) await attendre(250);
      rapport.feuille = (await lire('window.__v2.controle()')).feuille;
      let l = await bouton('Lever'); for (let k = 0; k < 80 && l === null; k++) { await attendre(250); l = await bouton('Lever'); }
      if (l) await toucher(l[0], l[1]);
      for (let k = 0; l && k < 80 && (await lire('window.__v2.controle()')).feuille !== null; k++) await attendre(250);
      rapport.leve = (await lire('window.__v2.controle()')).feuille;
      // la feuille se ferme comme le ferait un joueur : Échap à la souris, un toucher hors d'elle au doigt
      if (rapport.leve === null) return;   // (T2b-26) [Lever] l'a fermée : un toucher de plus sur le sol serait un Appel
      if (doigt) { const p = await versEcran(52.5, 22.5); await toucher(p.x, p.y); }
      else { await a.key('keyDown', 'Escape', 'Escape', 27); await a.key('keyUp', 'Escape', 'Escape', 27); }
      await attendre(200);
    }, true);
    // 5. le doigt immobile 0,35 s (la loupe de lecture, au pointillé, avec sa carte ; à la souris, le survol) ; `loupe` lit
    // l'état de lecture du contrôle (lecture.doigt), pas la loupe de sélection, relevée à part (loupeSelection)
    await geste('doigt immobile', async () => {
      const p = await versEcran(56.5, 56.5);
      if (doigt) { await touche('touchStart', p.x, p.y); await attendre(500); const c = await lire('window.__v2.controle()'); rapport.loupe = c.lecture !== null && c.lecture.doigt === true; rapport.loupeSelection = c.loupe !== null; await touche('touchEnd', p.x, p.y); }
      else { await a.move(p.x, p.y); await attendre(500); rapport.lectureSurvol = (await lire('window.__v2.controle()')).lecture !== null; await a.move(5, 360); }
    });
    // 6. + puis −
    await geste('+ puis −', async () => {
      rapport.palierPlus = await presser('plus', 'palier');
      rapport.palierMoins = await presser('moins', 'palier');
    });
    // 7. un glisser au bouton droit (souris seulement) : la vue bouge, aucune commande
    if (!doigt) {
      const c0 = await lire('window.__v2.camera()');
      await geste('glisser droit', () => glisser(640, 500, 560, 450, true));
      rapport.vueDroit = { avant: [c0.cx, c0.cy], apres: (({ cx, cy }) => [cx, cy])(await lire('window.__v2.camera()')) };
      // la vue revient au palier × 1 (le bouton −)
      const moins = await role('moins'); if (moins) await toucher(moins[0], moins[1]);
    }
    // 8. × 4 jusqu'à 360 s de jeu, ou la carte de fin
    await presser('vitesse', 'vitesse'); rapport.vitesse = await presser('vitesse', 'vitesse');
    for (const t of [60, 180, 360]) {
      const i = await jusquA(t * 10, 480000);   // (T2b-26) avant : 100 s ; un banc sans carte graphique n'arrivait pas aux tics voulus
      if (i.fin) { await attendre(800); await a.shot(`j1-19-${nom}-fin`); rapport.fin = i.tic; break; }
      await trois(t);
    }
    rapport.erreurs = await errs();
    rapport.journal = await lire('window.__v2.journal()');
    rapport.info = await lire('(({ tic, cellules, issue }) => ({ tic, cellules, issue }))(window.__v2.info())');
    return rapport;
  }

  if (etape === 'j1-05b') {
    const sortie = [];
    for (const g of [1, 2, 3]) {
      const fichier = `tools/banc/journaux/eveil-g${g}.json`;
      const ref = await (await fetch(`${origine}/${fichier}`)).json();
      const base = `index.html?mute&banc&source=eveil&graine=${g}&journal=${encodeURIComponent('/' + fichier)}&auDela=1&sauver=0&vitesse=0`;
      await aller(base);
      await lire('window.__v2.avancer(199.9)');            // le tic 0 est joué au chargement : 1 999 tics de plus
      const t2000 = (await lire('window.__v2.info()')).tic;
      const sauve = JSON.parse(await a.eval('window.__v2.sauver().then(d => JSON.stringify(d))'));
      await lire('window.__v2.avancer(280)');
      const A = await lire('window.__v2.empreintes()');
      await aller(base + '&reprendre=1');
      const tR = (await lire('window.__v2.info()')).tic;
      await lire('window.__v2.avancer(279.9)');
      const B = await lire('window.__v2.empreintes()');
      // B commence au premier tic rejoué ; chaque seconde de B doit valoir celle de A au même tic
      const mA = new Map(A.map(e => [e.tic, e.empreinte]));
      let egales = 0, differentes = 0, premiere = null;
      for (const e of B) { if (!mA.has(e.tic)) continue; if (mA.get(e.tic) === e.empreinte) egales++; else { differentes++; if (premiere === null) premiere = e.tic; } }
      // et la partie sans interruption de la page contre celle de Node (empreintes de chaque minute, tools/arene.mjs)
      let minutesNode = 0, minutesEgales = 0;
      ref.empreintes.forEach((h, k) => { const t = 600 * k + 599; if (mA.has(t)) { minutesNode++; if (mA.get(t) === h) minutesEgales++; } });
      sortie.push({ graine: g, ticSauve: t2000, sauvegarde: sauve, ticRepris: tR, secondesA: A.length, secondesB: B.length, egales, differentes, premiere, dernierB: B.length ? B[B.length - 1].tic : null, minutesNode, minutesEgales });
    }
    return { j1_05b: sortie, erreurs: await errs() };
  }

  if (etape === 'j1-22') {
    const sortie = [];
    for (let essai = 1; essai <= 3; essai++) {
      await aller('index.html?mute&banc&source=disque&cellules=2000&K=1&graine=1');
      await lire('window.__v2.vider()');
      await lire('window.__v2.avancer(300)');
      const m = (await lire('window.__v2.info()')).mesures;
      sortie.push({ essai, tic: m.tic, pilote: m.pilote, pilotePire: m.pilotePire, cellules: (await lire('window.__v2.info()')).cellules });
    }
    return { j1_22: sortie, erreurs: await errs() };
  }

  if (etape === 'j1-24') {
    // la victoire vient vers le tic 1 450 : &auDela=1 mène la partie aux 3 600 tics du critère
    await aller('index.html?mute&banc&source=eveil&graine=1&automate=eveil&vitesse=4&auDela=1');   // sauvegarde tous les 100 tics comprise (§ 3.8)
    await lire('window.__v2.vider()');
    let i; const t0 = Date.now();
    for (;;) { i = await lire('window.__v2.info()'); if (i.tic >= 3599 || Date.now() - t0 > 110000) break; await attendre(500); }
    const m = i.mesures;
    const s = m.secondes.slice(1);   // la première seconde porte le chargement
    const pire = s.reduce((x, e) => Math.max(x, e.ticPilote), 0), moy = s.reduce((x, e) => x + e.ticPilote, 0) / Math.max(1, s.length);
    return { essai: ici.searchParams.get('essai') || 1, tic: i.tic, issue: i.issue, secondes: s.length, ticPiloteParImage: { moy, pireSeconde: pire }, ticsParImageMax: m.ticsParImage.max, ticsParImageMoy: m.ticsParImage.moy, vitesseEffective: s.map(e => e.vitesse), tic_ms: m.tic, pilote: m.pilote, image: m.image, copie: m.copie, crans: m.crans, toile: m.toile, erreurs: await errs() };
  }
  if (etape === 'puce') {
    await a.send('Emulation.setDeviceMetricsOverride', { width: 823, height: 707, deviceScaleFactor: 2, mobile: true });
    await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const dpr = ici.searchParams.get('dpr'), suffixe = dpr ? `-dpr${dpr}` : '';
    await aller(`index.html?mute&touch&banc&source=eveil&automate=eveil&graine=1&vitesse=0&sauver=0${dpr ? `&dpr=${dpr}` : ''}`);
    const vues = [];
    let joue = 0;
    for (const tic of [1150, 1200, 1250]) {
      await lire(`window.__v2.avancer(${(tic - joue) / 10})`); joue = tic;
      await attendre(700);
      await a.shot(`j1-puce-${tic}${suffixe}`);
      const puces = await lire(`[...document.querySelectorAll('[data-role=emergences] [data-numero]')].map(b => { const r = b.getBoundingClientRect(); return { nom: b.textContent, place: b.getAttribute('data-place'), boite: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] }; })`);
      vues.push({ tic: (await lire('window.__v2.info()')).tic, puces });
    }
    return { puce: vues, erreurs: await errs() };
  }
  if (etape === 'mesure') {
    // la page ?mesure en essai court (150 tics par scène, une minute de charge soutenue) : elle va au bout, rend son code
    await a.send('Page.navigate', { url: origine + '/index.html?mesure&court=1&tics=150' });
    const t0 = Date.now();
    let m = null;
    while (!m && Date.now() - t0 < 140000) { await attendre(2000); try { m = await lire('window.__mesure'); } catch { /* page en cours */ } }
    return { mesure: m, erreurs: await errs(), ms: Date.now() - t0 };
  }
  return { erreur: `étape inconnue « ${etape} »` };
};
