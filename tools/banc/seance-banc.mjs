// (Lot I5-carmin-b, décision 145 h, D4 d'I5-carmin) La séance d'un banc de captures, à la graine de sa requête : les bancs
// (ui-u1-captures.mjs, dedale-l25.mjs, i5-carmin-captures.mjs) posent dans sessionStorage le bloc de la séance du lieu et la
// clé « seul », que creerSeance({ bloc, seul }) de src/jeu/page.js lit comme la graine du lieu joué seul. Avant ce lot, deux
// bancs y écrivaient la graine 2 quelle que soit la requête, et ui-u1-captures.mjs y mettait le rang du lieu.
//   graineDeRequete(requete) : la graine de la requête (« &graine=26 »), lue comme lireAdresse de page.js (1 sans elle) ;
//   seanceBanc({ requete, lieux, lieu }) : { graine, bloc (base64), seul (texte), script } ; `script` pose le bloc, l'entrée
//   « titre » et « seul », puis recharge la page (à passer à a.eval).
import { creerSeance, lireAdresse } from '../../src/jeu/page.js';

export function graineDeRequete(requete) {
  const q = String(requete ?? '').replace(/^\?/, '');
  const p = new URLSearchParams(q);
  if (p.has('graine') && p.get('graine') !== '') {
    const g = Number(p.get('graine'));
    if (!(Number.isInteger(g) && g >= 1 && g <= 0xffffffff)) throw new RangeError(`banc : graine « ${p.get('graine')} » (un entier ≥ 1)`);
    return g;
  }
  // sans graine : celle que la page prend (lireAdresse : 1) ; banc posé pour que l'adresse se lise
  return lireAdresse(`banc&${q}`).graine;
}

export function seanceBanc({ requete, lieux, lieu }) {
  const graine = graineDeRequete(requete);
  const bloc = Buffer.from(creerSeance({ lieux, lieu, graine, titre: true }).bloc()).toString('base64'), seul = String(graine);
  const script = `(() => { sessionStorage.setItem('plasmode.v2.bloc', ${JSON.stringify(bloc)}); sessionStorage.setItem('plasmode.v2.entree', 'titre'); sessionStorage.setItem('plasmode.v2.seul', ${JSON.stringify(seul)}); location.reload(); return true; })()`;
  return { graine, bloc, seul, script };
}
