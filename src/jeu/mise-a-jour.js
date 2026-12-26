// PLASMODE v2 — la mise à jour du site (décision 159 a) : la page en ligne vient du cache du service worker (tools/sw.modele.js :
// le cache d'abord, pour jouer hors ligne) ; une nouvelle version publiée s'installe en arrière-plan et ne se voit qu'au
// chargement suivant. Sans suivi, un joueur qui revient joue l'ancienne version tout un lieu, sans le savoir.
//
// index.html écoute le service worker avant ce module et note ses faits dans window.__maj : `avait` (un service worker avait
// déjà la main : le joueur est déjà venu), `charge` (une nouvelle version s'installe), `change` (elle a pris la main), `dire`
// (la fonction à appeler à chaque fait, posée ici). Règles :
// - sur une carte de titre, rien n'est joué : la page se recharge dès que la nouvelle version a pris la main ;
// - [Commencer] ou [Continuer] pendant qu'elle se charge : la page le dit et l'attend, DELAI_MAJ au plus, puis joue ce qu'elle a ;
// - en jeu, rien : le lieu en cours finit sur sa version, et le lieu suivant recharge déjà la page (principal.js, recharger).
// À la première visite (`avait` faux), l'installation du cache n'est pas une mise à jour.

/** L'attente la plus longue d'une nouvelle version après [Commencer] ou [Continuer], en ms. */
export const DELAI_MAJ = 10000;

/**
 * Suit la mise à jour `etat` (window.__maj, ou undefined). `titre()` : la page montre une carte de titre, rien n'est joué ;
 * `recharger()` : la page se recharge, son état gardé ; `montrer()` : dire que la nouvelle version se charge. Rend
 * `{ avantDeJouer }` : une promesse, vraie quand la page peut jouer, fausse quand elle se recharge.
 */
export function suivreMiseAJour(etat, { titre, recharger, montrer, minuterie = (f, ms) => setTimeout(f, ms), annuler = k => clearTimeout(k) }) {
  let attente = null, rechargee = false;
  const finir = joue => { const a = attente; attente = null; annuler(a.minuterie); a.rendre(joue); };
  function voir() {
    if (rechargee || !etat.avait) return;
    if (etat.change && (attente !== null || titre())) {
      rechargee = true;
      if (attente !== null) finir(false);
      recharger();
    } else if (attente !== null && !etat.charge) finir(true);
  }
  if (etat) { etat.dire = voir; voir(); }
  return {
    avantDeJouer() {
      if (rechargee) return Promise.resolve(false);
      if (!etat || !etat.avait || !etat.charge || etat.change) return Promise.resolve(true);
      return new Promise(rendre => {
        if (attente !== null) finir(false);   // (deux touchers : le premier ne joue pas)
        attente = { rendre, minuterie: null };
        attente.minuterie = minuterie(() => { if (attente !== null) finir(true); }, DELAI_MAJ);
        montrer();
      });
    },
  };
}
