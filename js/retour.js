// Bouton « retour » (flèche en haut à gauche) : revient à la page précédente, sinon à l'accueil.
// Affiché sur toutes les pages sauf l'accueil. Aucune logique métier, simple navigation.
(function () {
  try {
    if (document.querySelector(".btn-retour") || window.__btnRetour) return; window.__btnRetour = true;
    const p = location.pathname.replace(/\/+$/, "");
    // Pas de flèche sur l'accueil, la 404 et le tableau de bord principal (le « retour » y ramènerait à la connexion).
    if (p === "" || p === "/index.html" || p === "/404.html" || p === "/dashboard" || p === "/dashboard/index.html") return;
    const css = document.createElement("style");
    css.textContent = ".btn-retour{position:fixed;left:12px;top:calc(var(--navbar-h,70px) + 10px);z-index:900;width:40px;height:40px;border-radius:50%;border:1px solid #d9e6dd;background:#fff;color:#14532d;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.14);padding:0;transition:transform .15s,background .15s}.btn-retour:hover{background:#f0f9f2;transform:translateX(-2px)}.btn-retour:focus-visible{outline:3px solid #f5a623;outline-offset:2px}.btn-retour svg{width:22px;height:22px}@media print{.btn-retour{display:none}}";
    document.head.appendChild(css);
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn-retour"; b.setAttribute("data-garde-ok", "");
    b.setAttribute("aria-label", "Retour à la page précédente"); b.title = "Retour";
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.addEventListener("click", function () {
      let memeSite = false;
      try { memeSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
      if (memeSite && history.length > 1) history.back(); else location.href = "/";
    });
    const ajouter = () => document.body.appendChild(b);
    if (document.body) ajouter(); else document.addEventListener("DOMContentLoaded", ajouter);
  } catch (e) { /* facultatif */ }
})();
