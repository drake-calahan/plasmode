// Outils communs aux essais de peau sur le banc (tools/banc/peau-*.mjs).
// ev(expr) évalue une expression dans la page (une promesse est attendue) et rend sa valeur.
export function outils(a) {
  const ev = async expr => JSON.parse(await a.eval(`Promise.resolve(${expr}).then(v => JSON.stringify(v === undefined ? null : v))`));
  const pret = async () => {
    for (let i = 0; i < 20; i++) { if (await a.eval('!!window.__v2')) return true; await a.sleep(250); }
    return false;
  };
  const erreurs = () => a.eval('JSON.stringify(window.__errs || [])');
  const resume = () => ev('(({ tic, cellules, veines, estimes, agents, toile, piste, profil }) => ({ tic, cellules, veines, estimes, agents, toile, piste, profil }))(__v2.info())');
  // amène la logique à la seconde t (la peau repart de zéro sur le corps tel qu'il est), puis laisse la peau s'installer
  const aller = async (t, pose = 4) => { await ev(`__v2.sauter(${t} - __v2.monde.tick / 10)`); if (pose > 0) await ev(`__v2.avancer(${pose})`); };
  return { ev, pret, erreurs, resume, aller };
}
