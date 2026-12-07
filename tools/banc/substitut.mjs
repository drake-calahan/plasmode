// Banc du substitut (cahier du J1, J1-21 et J1-23 au substitut, lot C) : le processeur ralenti par CDP
// (Emulation.setCPUThrottlingRate = 4), 823 × 707 en densité 2, tactile (profil du téléphone, &touch). Chiffres « substitut ».
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\substitut.mjs -Requete "mute&etape=reference" -Largeur 823 -Hauteur 707
// Étapes (&etape=…), chacune sous 2 minutes :
//   reference   la partie de référence et son joueur, 3 600 tics : à chaque 600 tics (6 instants), 60 images enchaînées
//               (pas de peau, composition, attente de la carte, surcouche 2D, HUD : __v2.chronoImage, publiés à part ;
//               « force » refait surcouche et HUD à chaque image, « page » comme la boucle de la page) ;
//               la pire de ces « secondes » (60 images, après 90 images de chauffe) est la pire seconde échantillonnée
//   eveil       Éveil joué par le scripté d'Éveil, 4 800 tics (au-delà de la victoire), 8 instants : la moyenne
//   temoin      la v1 (v1.html) au niveau 7, trois organismes, ses 40 premières secondes : à 5, 10, … 40 s de jeu, 60 fois
//               un pas et une image (même toile, même profil tactile) : la moyenne
//   j1-23       le disque de 5 000 cellules à K = 3 : le tic (moyenne, p99, pire) sur 300 tics et l'image, ralentis
// Les tics se jouent sans ralenti (__v2.avancer) ; le ralenti × 4 ne s'applique qu'aux mesures.
const attendre = ms => new Promise(r => setTimeout(r, ms));

export default async (a) => {
  const ici = new URL(await a.eval('location.href'));
  const etape = ici.searchParams.get('etape') || 'reference', origine = ici.origin;
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  const errs = () => lire('window.__errs || []');
  const ralenti = rate => a.send('Emulation.setCPUThrottlingRate', { rate });
  await a.send('Emulation.setDeviceMetricsOverride', { width: 823, height: 707, deviceScaleFactor: 2, mobile: true });
  await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  // &f=… (cran de finesse) et &dpr=… (densité de la toile) imposés passent à la page mesurée, pour comparer les profils
  const imposes = ['f', 'dpr'].filter(k => ici.searchParams.has(k)).map(k => `&${k}=${ici.searchParams.get(k)}`).join('');
  async function aller(chemin, crochet = '__v2', attente = 2500) {
    await a.send('Page.navigate', { url: origine + '/' + chemin + (crochet === '__v2' ? imposes : '') });
    await attendre(attente);
    for (let k = 0; k < 40 && !(await a.eval(`!!window.${crochet}`)); k++) await attendre(250);
  }
  const f3 = v => +Number(v).toFixed(3);

  async function instants(chemin, pas, nombre) {
    await aller(chemin);
    const points = [];
    for (let k = 1; k <= nombre; k++) {
      await ralenti(1);
      await lire(`window.__v2.avancer(${pas / 10})`);
      await attendre(300);
      await ralenti(4);
      await lire('window.__v2.chronoImage(90)');   // chauffe : la carte d'un PC change d'horloge selon la charge
      const m = await lire('window.__v2.chronoImage(60, true)');    // surcouche et HUD refaits à chaque image
      const p = await lire('window.__v2.chronoImage(60, false)');   // comme la page : refaits quand ce qu'ils montrent change
      await ralenti(1);
      const i = await lire('window.__v2.info()');
      const parts = x => ({ image: f3(x.image.moy), p99: f3(x.image.p99), pas: f3(x.pas), composition: f3(x.composition), attente: f3(x.attente), surcouche: f3(x.surcouche.moy), surcoucheP99: f3(x.surcouche.p99), hud: f3(x.hud.moy), hudP99: f3(x.hud.p99) });
      points.push({ tic: i.tic, cellules: i.cellules, force: parts(m), page: parts(p), image: { moy: f3(p.image.moy), p99: f3(p.image.p99), pire: f3(p.image.pire) } });
    }
    const info = await lire('window.__v2.info()');
    const moy = (f) => f3(points.reduce((s, q) => s + f(q), 0) / points.length);
    const resume = k => ({ image: moy(q => q[k].image), pas: moy(q => q[k].pas), composition: moy(q => q[k].composition), attente: moy(q => q[k].attente),
      surcouche: moy(q => q[k].surcouche), surcoucheP99: f3(Math.max(...points.map(q => q[k].surcoucheP99))), hud: moy(q => q[k].hud), hudP99: f3(Math.max(...points.map(q => q[k].hudP99))),
      pireSeconde: f3(Math.max(...points.map(q => q[k].image))) });
    return { points, force: resume('force'), page: resume('page'), pireSeconde: f3(Math.max(...points.map(q => q.page.image))), moyenne: moy(q => q.page.image),
      profil: info.mesures.profil, cran: info.mesures.cran, toile: info.mesures.toile, agents: info.mesures.agents, erreurs: await errs() };
  }

  if (etape === 'reference') return { substitut: true, j1_21_reference: await instants('index.html?mute&touch&banc&source=reference&automate=joueur&graine=1&vitesse=0&sauver=0&auDela=1', 600, 6) };
  if (etape === 'eveil') return { substitut: true, j1_21_eveil: await instants('index.html?mute&touch&banc&source=eveil&automate=eveil&graine=1&vitesse=0&sauver=0&auDela=1', 600, 8) };

  if (etape === 'temoin') {
    await aller('v1.html?mute&touch', '__g', 1500);
    await a.eval('window.__noBlurPause = true; window.__g.start(7); window.__g.skipIntro(); 1');
    const points = [];
    for (let s = 5; s <= 40; s += 5) {
      await ralenti(1);
      await a.eval('window.__g.advance(5).then(() => 1)');
      await ralenti(4);
      const r = await a.eval(`new Promise(res => {
        const g = window.__g, sim = g.sim, ren = g.ren, gl = g.gl, u4 = new Uint8Array(4);
        let P = null, D = null;
        const step = sim.step.bind(sim), draw = ren.draw.bind(ren);
        sim.step = p => { P = p; step(p); }; ren.draw = (...args) => { D = args; draw(...args); };
        const attendre = () => {
          if (!P || !D) return setTimeout(attendre, 20);
          sim.step = step; ren.draw = draw;
          for (let i = 0; i < 90; i++) { step(P); draw(...D); }   // chauffe, comme pour la v2
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, u4);
          const l = [], lp = [], ld = [], la = [];
          for (let i = 0; i < 60; i++) {
            const t0 = performance.now(); step(P);
            const t1 = performance.now(); draw(...D);
            const t2 = performance.now(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, u4);
            const t3 = performance.now(); l.push(t3 - t0); lp.push(t1 - t0); ld.push(t2 - t1); la.push(t3 - t2);
          }
          const m = v => v.reduce((x, y) => x + y, 0) / v.length;
          l.sort((x, y) => x - y);
          res(JSON.stringify({ moy: m(l), p99: l[59], pas: m(lp), dessin: m(ld), attente: m(la), agents: sim.N, toile: [ren.w, ren.h], organismes: (g.info().sp || []).filter(e => e.n > 0).length }));
        };
        attendre();
      })`);
      await ralenti(1);
      const o = JSON.parse(r);
      points.push({ seconde: s, moy: f3(o.moy), p99: f3(o.p99), pas: f3(o.pas), dessin: f3(o.dessin), attente: f3(o.attente), agents: o.agents, toile: o.toile, organismes: o.organismes });
    }
    const moy = k => f3(points.reduce((x, p) => x + p[k], 0) / points.length);
    return { substitut: true, j1_21_temoin: { points, moyenne: moy('moy'), pas: moy('pas'), dessin: moy('dessin'), attente: moy('attente'), seuil: f3(1.3 * moy('moy')) }, erreurs: await errs() };
  }

  if (etape === 'j1-23') {
    await aller('index.html?mute&touch&banc&source=disque&cellules=5000&K=3&graine=1&vitesse=0&sauver=0&auDela=1');
    await lire('window.__v2.avancer(5)');
    await ralenti(4);
    await lire('window.__v2.vider()');
    const t0 = Date.now();
    await lire('window.__v2.avancer(30)');
    const duree = Date.now() - t0;
    const i = await lire('window.__v2.info()');
    const m = await lire('window.__v2.chronoImage(60)');
    await ralenti(1);
    return { substitut: true, j1_23: { cellules: i.cellules, tics: i.mesures.tic.n, tic: { moy: f3(i.mesures.tic.moy), p99: f3(i.mesures.tic.p99), pire: f3(i.mesures.tic.pire) }, pilote: f3(i.mesures.pilote), murMs: duree, image: m.image }, erreurs: await errs() };
  }
  return { erreur: `étape inconnue « ${etape} »` };
};
