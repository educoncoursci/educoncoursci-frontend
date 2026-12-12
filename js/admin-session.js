// ============================================================
//  js/admin-session.js — Espace d'administration : déconnexion automatique
//  après 30 minutes sans activité (souris, clavier, toucher, défilement),
//  même si plusieurs onglets sont ouverts. Le serveur applique la même règle
//  de son côté : ce script ne remplace rien, il évite de laisser une
//  session ouverte sur un écran oublié.
// ============================================================
(function () {
  "use strict";
  var LIMITE_MS = 30 * 60 * 1000;
  var CLE = "ecc_admin_activite";

  function maintenant() { return Date.now(); }
  function lire() { try { return Number(localStorage.getItem(CLE)) || 0; } catch (e) { return 0; } }
  var dernierEcrit = 0;
  function noter() {
    var t = maintenant();
    if (t - dernierEcrit < 10000) return; // une écriture toutes les 10 s au plus
    dernierEcrit = t;
    try { localStorage.setItem(CLE, String(t)); } catch (e) {}
  }
  function deconnecter() {
    try {
      localStorage.removeItem("ecc_token");
      localStorage.removeItem("ecc_user");
      localStorage.removeItem(CLE);
    } catch (e) {}
    location.replace("/auth/login.html?session=expiree");
  }
  function verifier() {
    var derniere = lire();
    if (derniere && maintenant() - derniere > LIMITE_MS) deconnecter();
  }

  noter();
  ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "click"].forEach(function (ev) {
    window.addEventListener(ev, noter, { passive: true });
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) verifier(); });
  window.addEventListener("pageshow", verifier);
  setInterval(verifier, 15000);
})();
