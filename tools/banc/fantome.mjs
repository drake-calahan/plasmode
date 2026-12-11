// Banc du fantôme au substitut (cahier du jalon 2, J2-62 ; lot F, tâche 4) : tools/banc/fantome.html au profil du
// substitut du téléphone (processeur ralenti × 4 par CDP, 823 × 707 en densité 2, tactile). L'état se prépare sans
// ralenti ; seuls les actes se mesurent ralentis. Chiffres « substitut ».
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\fantome.mjs -Page tools/banc/fantome.html -Requete "mute&etape=d4000" -Largeur 823 -Hauteur 707
// Étapes (&etape=…) : d4000, d7000 (10 coupes, régions de 1 000 à 1 500 cellules), duel (duelMiroir, 2 actes de chaque
// type) ; &ralenti=… (4 par défaut), &marge=…, &mode=…, &tics=…. Rend chaque acte (mural, calcul, images, budget moyen par image,
// rendu, période), le pire et la médiane du mural, et une capture (shots/banc-fantome-<etape>.jpg).
const attendre = ms => new Promise(r => setTimeout(r, ms));

export default async (a) => {
  const ici = new URL(await a.eval('location.href'));
  const etape = ici.searchParams.get('etape') || 'd4000', rate = Number(ici.searchParams.get('ralenti') || 4);
  await a.send('Emulation.setDeviceMetricsOverride', { width: 823, height: 707, deviceScaleFactor: 2, mobile: true });
  await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  // la page se recharge sous ce profil ; l'état se prépare sans ralenti
  await a.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await a.send('Page.reload', {});
  await attendre(1500);
  let pret = false;
  for (let k = 0; k < 240 && !pret; k++) { pret = await a.eval('!!(window.__fantomeBanc && window.__fantomeBanc.pret)'); if (!pret) await attendre(250); }
  if (!pret) return { etape, erreur: 'page non prête', texte: await a.eval('document.body.innerText.slice(0, 500)') };
  const info = JSON.parse(await a.eval('JSON.stringify({ cellules: __fantomeBanc.cellules, actes: __fantomeBanc.actes, regions: __fantomeBanc.regions })'));
  await a.send('Emulation.setCPUThrottlingRate', { rate });
  const actes = JSON.parse(await a.eval('__fantomeBanc.mesurer().then(r => JSON.stringify(r))'));
  await a.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await a.shot('banc-fantome-' + etape);
  const parType = {};
  for (const x of actes) (parType[x.type] ??= []).push(x.mural);
  const resume = Object.fromEntries(Object.entries(parType).map(([t, v]) => { const s = [...v].sort((p, q) => p - q); return [t, { n: v.length, pire: s[s.length - 1], mediane: s[(s.length - 1) >> 1] }]; }));
  const moy = k => +(actes.reduce((s, x) => s + x[k], 0) / Math.max(1, actes.length)).toFixed(3);
  return { substitut: rate === 4, ralenti: rate, etape, ...info, resume, calculMoyen: moy('calcul'), budgetMoyen: moy('budgetMoyen'), renduMoyen: moy('rendu'), periodeMoyenne: moy('periode'), actes };
};
