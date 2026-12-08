// Banc du conseil « tache » (arbitrages du directeur sur le quatrième contrôle du lot C, point 1) : au téléphone (823 × 707,
// densité 2, au doigt), × 1, préférence des conseils effacée, aucune lecture ni Appel vers une tache, F1 ré-épinglé
// toutes les 5 s (le geste fautif que le conseil « tenu » relève). Rend chaque changement de la ligne du carnet, et
// capture la première sortie de « tache », celle de « tenu », le premier retour de « tache » après une autre ligne, et la
// fin (88 s de jeu). « lire » ne doit jamais paraître.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\tache.mjs -Requete "mute"
// `&pref=partie2` (arbitrages du cinquième contrôle du lot C, point 1) : la préférence est posée à l'état que laisse une
// première partie jouée sans Appel vers une tache (["appel","deuxJetons","atteint","lentille"], relevé en Node avec le
// carnet de cette version), plus l'entrée « tache » qu'une version précédente écrivait dès l'affichage : c'est la partie
// rejouée après une défaite. « tache » doit sortir, et « lire » jamais.
const attendre = ms => new Promise(r => setTimeout(r, ms));
export default async (a) => {
  const ici = new URL(await a.eval('location.href')), origine = ici.origin;
  const partie2 = ici.searchParams.get('pref') === 'partie2';   // lu avant de naviguer (l'adresse du jeu ne le porte pas)
  const lire = async expr => JSON.parse(await a.eval(`JSON.stringify((${expr}) ?? null)`));
  await a.send('Emulation.setDeviceMetricsOverride', { width: 823, height: 707, deviceScaleFactor: 2, mobile: true });
  await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const aller = async () => {
    await a.send('Page.navigate', { url: origine + '/index.html?mute&touch' });
    await attendre(2000);
    for (let k = 0; k < 40 && !(await a.eval('!!window.__v2')); k++) await attendre(250);
  };
  await aller();
  const PARTIE2 = JSON.stringify(['appel', 'deuxJetons', 'atteint', 'lentille', 'tache']);
  await a.eval(partie2 ? `try { localStorage.setItem('plasmode.v2.conseils', ${JSON.stringify(PARTIE2)}); } catch (e) {} 1` : "try { localStorage.removeItem('plasmode.v2.conseils'); } catch (e) {} 1");
  await aller();
  const touche = (type, x, y) => a.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }] });
  async function toucher(x, y) { await touche('touchStart', x, y); await attendre(70); await touche('touchEnd', x, y); await attendre(250); }
  async function glisser(x0, y0, x1, y1) {
    await touche('touchStart', x0, y0); await attendre(40);
    for (let i = 1; i <= 14; i++) { await touche('touchMove', x0 + (x1 - x0) * i / 14, y0 + (y1 - y0) * i / 14); await attendre(16); }
    await attendre(40); await touche('touchEnd', x1, y1); await attendre(300);
  }
  const b = await lire(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Commencer' && b.offsetParent !== null); if (!b) return null; const c = b.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; })()`);
  if (b) await toucher(b[0], b[1]);
  await attendre(800);
  const ve = (x, y) => lire(`window.__v2.versEcran(${x}, ${y})`);
  const carnet = () => lire(`(() => { const c = document.querySelector('[data-role=carnet]'); if (!c || c.hidden || c.offsetParent === null) return null; return { texte: c.textContent, voix: c.getAttribute('data-voix') }; })()`);
  const journal = [], vus = { tache: 0, tenu: 0, lire: 0, retour: false };
  const t0 = Date.now();
  let dernierPin = -99, precedent = '', autre = false;
  while (Date.now() - t0 < 88000) {
    const s = (Date.now() - t0) / 1000;
    if (s - dernierPin >= 5) { const c = await ve(52.5, 52.5), f1 = await ve(68.5, 52.5); await glisser(c.x, c.y, f1.x, f1.y); dernierPin = s; }
    const i = await lire('window.__v2.info()');
    const k = await carnet(), texte = k ? k.texte : '';
    if (texte !== precedent) {
      journal.push({ s: Math.round(s * 10) / 10, tic: i.tic, texte });
      const tache = /Une tache/.test(texte), tenu = /déjà tenu/.test(texte), lecture = /Appui long/.test(texte);
      if (tache && vus.tache === 0) await a.shot(`${partie2 ? 'j1-tache-p2' : 'j1-tache'}-sort-${i.tic}`);
      if (tache && autre && !vus.retour) { vus.retour = true; await a.shot(`${partie2 ? 'j1-tache-p2' : 'j1-tache'}-retour-${i.tic}`); }
      if (tenu && vus.tenu === 0) await a.shot(`${partie2 ? 'j1-tache-p2' : 'j1-tache'}-tenu-${i.tic}`);
      if (tache) vus.tache++; if (tenu) vus.tenu++; if (lecture) vus.lire++;
      if (vus.tache > 0 && !tache) autre = true;
    }
    precedent = texte;
    await attendre(700);
  }
  const nom = partie2 ? 'j1-tache-p2' : 'j1-tache';
  await a.shot(`${nom}-fin`);
  return { pref: partie2 ? 'partie2' : 'effacee', preference: await lire("localStorage.getItem('plasmode.v2.conseils')"), vus, journal, erreurs: await lire('window.__errs || []') };
};
