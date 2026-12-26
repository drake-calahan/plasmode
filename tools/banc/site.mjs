// Essai du site publié, sur la vraie carte graphique : le jeu publié et l'aperçu de la branche v2 (sous /v2/) se chargent-ils,
// en fenêtre de PC et à la taille d'un téléphone tactile, et leurs caches hors connexion cohabitent-ils ? J1-26 (lot C) : après
// la publication de v2, l'aperçu sous /v2/ est le nouveau jeu (nouveauJeu : window.__v2), avec window.__errs vide.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\site.mjs
//   (adresse du site : variable d'environnement PLASMODE_SITE, par défaut le site public du dépôt)
const SITE = (process.env.PLASMODE_SITE || 'https://drake-calahan.github.io/plasmode/').replace(/\/?$/, '/');
const ECRANS = {
  pc: { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false },
  telephone: { width: 823, height: 707, deviceScaleFactor: 2, mobile: true },
};

export default async (a) => {
  const visites = [];
  const visiter = async (nom, chemin, ecran) => {
    const e = ECRANS[ecran], url = SITE + chemin + '?mute' + (e.mobile ? '&touch' : '');
    await a.send('Emulation.setDeviceMetricsOverride', e);
    await a.send('Emulation.setTouchEmulationEnabled', { enabled: e.mobile, maxTouchPoints: e.mobile ? 5 : 1 });
    await a.send('Page.navigate', { url });
    // la page d'avant peut encore répondre un instant : on attend que l'adresse soit la bonne et le chargement fini
    let pret = false;
    for (let k = 0; k < 60 && !pret; k++) { await a.sleep(500); try { pret = await a.eval(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`); } catch (err) { /* contexte en cours de remplacement */ } }
    const v = { nom, url, charge: pret };
    if (!pret) { visites.push(v); return; }
    await a.sleep(2500);
    Object.assign(v, JSON.parse(await a.eval(`(async () => {
      const nav = performance.getEntriesByType('navigation')[0];
      const attendre = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
      const inscriptions = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistrations() : [];
      if ('serviceWorker' in navigator) await attendre(navigator.serviceWorker.ready, 8000);
      const c = document.createElement('canvas'), g = c.getContext('webgl2'), d = g && g.getExtension('WEBGL_debug_renderer_info');
      let version = null; try { version = await (await fetch('version.json', { cache: 'no-store' })).json(); } catch (e) { version = String(e); }
      let manifeste = null; try { manifeste = (await (await fetch('manifest.webmanifest', { cache: 'no-store' })).json()).name; } catch (e) { manifeste = String(e); }
      return JSON.stringify({
        statut: nav ? nav.responseStatus : null, titre: document.title, fenetre: innerWidth + ' × ' + innerHeight, tactile: matchMedia('(pointer: coarse)').matches,
        carte: g ? (d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'inconnue') : 'pas de WebGL2',
        portees: inscriptions.map(r => new URL(r.scope).pathname), pilote: navigator.serviceWorker && navigator.serviceWorker.controller ? new URL(navigator.serviceWorker.controller.scriptURL).pathname : null,
        caches: await caches.keys(), version, manifeste, jeu: !!window.__g, nouveauJeu: !!window.__v2,
      });
    })()`)));
    if (v.jeu) {
      // le jeu de la 1.x expose de quoi le lancer sans les mains ; une page sans ces accroches est seulement capturée
      try {
        await a.eval('window.__noBlurPause = true; window.__g.start(0); window.__g.skipIntro(); 1');
        const t0 = Date.now(); await a.eval('window.__g.advance(4).then(() => 1)'); v.ms_pour_4s_de_jeu = Date.now() - t0;
        await a.sleep(1200);
        const info = JSON.parse(await a.eval('JSON.stringify(window.__g.info())'));
        v.info = { niveau: info.level ?? info.niveau ?? null, biomasse: info.biomass ?? info.biomasse ?? null };
      } catch (err) { v.lancement = 'ERREUR ' + err.message.slice(0, 200); }
    }
    v.erreurs = await a.eval('(window.__errs || []).join(" | ")');
    v.capture = await a.shot('site-' + nom);
    visites.push(v);
  };
  await visiter('publie-pc', '', 'pc');
  await visiter('apercu-pc', 'v2/', 'pc');
  await visiter('publie-telephone', '', 'telephone');
  await visiter('apercu-telephone', 'v2/', 'telephone');
  await visiter('publie-pc-retour', '', 'pc');   // après l'aperçu, le jeu publié a-t-il gardé son cache ?
  await a.send('Emulation.clearDeviceMetricsOverride');
  return { site: SITE, visites };
};
