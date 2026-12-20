// ============================================================
//  js/auth.js — Gestion de la session utilisateur
//  Inscription, connexion, déconnexion, protection des pages,
//  persistance du token JWT en localStorage.
// ============================================================

// ── Échappement HTML ──────────────────────────────────────────
// À utiliser pour TOUT texte provenant d'un utilisateur (nom, e-mail, message…)
// avant de l'insérer dans du HTML construit avec innerHTML / template strings.
// Sans cela, un nom piégé (« <img src=x onerror=… ») s'exécuterait dans le
// navigateur de l'administrateur qui consulte la liste des inscrits.
if (typeof window.echapperHtml !== "function") {
  window.echapperHtml = function (valeur) {
    return String(valeur ?? "").replace(/[&<>"'`]/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" }[c]
    ));
  };
}

// Adresse web sûre : uniquement http(s):// ou un chemin du site (/...).
// Bloque « javascript: », « data: », etc. dans un lien ou une image venant des données.
if (typeof window.urlSure !== "function") {
  window.urlSure = function (valeur, parDefaut = "") {
    const s = String(valeur ?? "").trim();
    return /^(https?:\/\/|\/(?!\/))/i.test(s) && !/[\s"'<>`]/.test(s) ? s : parDefaut;
  };
}

// ── Clés localStorage ────────────────────────────────────────
const CLE_TOKEN = "ecc_token";
const CLE_USER  = "ecc_user";

// ════════════════════════════════════════════════════════════
//  Session
// ════════════════════════════════════════════════════════════

function sauvegarderSession(token, user) {
localStorage.setItem(CLE_TOKEN, token);
localStorage.setItem(CLE_USER, JSON.stringify(user));
}

function getSession() {
try {
const user = localStorage.getItem(CLE_USER);
if (!user || user === "undefined" || user === "null") return null;
const u = JSON.parse(user);
// Photo enregistrée avec une adresse relative (/uploads/…) : elle est servie par le serveur
// (autre domaine que le site) → on complète l'adresse pour qu'elle s'affiche.
if (u && typeof u.photo_url === "string" && u.photo_url.indexOf("/uploads/") === 0 && window.API_URL) {
u.photo_url = String(window.API_URL).replace(/\/api\/?$/, "") + u.photo_url;
}
return u;
} catch {
// Session locale corrompue (ex: ancienne valeur "undefined" écrite par
// une version antérieure du code) — on la purge immédiatement plutôt
// que de renvoyer null indéfiniment à chaque appel : sans ce nettoyage,
// un utilisateur resterait bloqué avec un token valide mais un profil
// introuvable jusqu'à ce qu'il se déconnecte manuellement.
localStorage.removeItem(CLE_USER);
return null;
}
}

function getToken() {
return localStorage.getItem(CLE_TOKEN) || null;
}

function estConnecte() {
return !!getToken() && !!getSession();
}

function estPremium() {
const user = getSession();
return user?.premium === true;
}

function estAdmin() {
const user = getSession();
return user?.role === "admin";
}

function supprimerSession() {
localStorage.removeItem(CLE_TOKEN);
localStorage.removeItem(CLE_USER);
}

// ════════════════════════════════════════════════════════════
//  Protection des pages
// ════════════════════════════════════════════════════════════

// Redirige vers login si non connecté
function protegerPage() {
if (!estConnecte()) {
const retour = encodeURIComponent(window.location.pathname);
window.location.href = `/auth/login.html?retour=${retour}`;
return false;
}
return true;
}

// Redirige vers le tableau de bord si non admin (jamais vers l'accueil :
// un utilisateur standard qui tente une URL d'admin doit atterrir sur SON
// espace, pas sur une page publique)
function protegerPageAdmin() {
// Un visiteur ne doit rien apprendre sur l'espace d'administration : retour discret à l'accueil
if (!estConnecte()) {
window.location.replace("/");
return false;
}
if (!estAdmin()) {
window.location.replace("/dashboard/index.html");
return false;
}
return true;
}

// Adresse de l'espace d'administration : communiquée par le serveur à l'administrateur
// connecté uniquement (elle n'est écrite dans aucune page publique).
function cheminAdmin() {
try {
const u = JSON.parse(localStorage.getItem("ecc_user") || "null");
const c = u && u.role === "admin" && typeof u.admin_path === "string" ? u.admin_path : "";
return /^\/[a-z0-9-]{8,60}\/$/.test(c) ? c : "";
} catch (e) { return ""; }
}
window.cheminAdmin = cheminAdmin;
// Administrateur déjà connecté avant cette mise à jour : on récupère l'adresse auprès du serveur
(function assurerCheminAdmin() {
try {
const u = JSON.parse(localStorage.getItem("ecc_user") || "null");
if (!u || u.role !== "admin" || cheminAdmin() || !localStorage.getItem("ecc_token")) return;
window.addEventListener("load", async () => {
try {
const d = await apiCall("/auth/me");
if (d && d.user && d.user.admin_path) {
localStorage.setItem("ecc_user", JSON.stringify({ ...u, admin_path: d.user.admin_path }));
location.reload();
}
} catch (e) { /* silencieux */ }
});
} catch (e) {}
})();

// Redirige vers la page Premium si non Premium
function protegerPagePremium() {
if (!estConnecte()) {
window.location.href = "/auth/login.html";
return false;
}
if (!estPremium()) {
window.location.href = "/premium.html?raison=premium-requis";
return false;
}
return true;
}

// ════════════════════════════════════════════════════════════
//  Inscription
// ════════════════════════════════════════════════════════════

async function inscrire(nom, email, password) {
const data = await window.API.Auth.register(nom, email, password);
sauvegarderSession(data.token, data.user);
return data;
}

// ════════════════════════════════════════════════════════════
//  Connexion
// ════════════════════════════════════════════════════════════

async function connecter(email, password) {
const data = await window.API.Auth.login(email, password);
// Si la 2FA est activée sur ce compte, le backend ne renvoie pas encore
// de session — juste un tempToken à vérifier via l'étape 2 (voir
// verifierCode2FA ci-dessous). La page de login gère l'affichage.
if (data.requires2FA) return data;
sauvegarderSession(data.token, data.user);
return data;
}

async function verifierCode2FA(tempToken, { token, codeRecuperation }) {
const data = await window.API.Auth.verifierLogin2FA(tempToken, { token, codeRecuperation });
sauvegarderSession(data.token, data.user);
return data;
}

// ════════════════════════════════════════════════════════════
//  Déconnexion
// ════════════════════════════════════════════════════════════

async function deconnecter() {
try { await window.API.Auth.logout(); } catch {}
supprimerSession();
window.location.href = "/";
}

// ════════════════════════════════════════════════════════════
//  Rafraîchit le profil depuis le serveur
// ════════════════════════════════════════════════════════════

async function rafraichirProfil() {
try {
const data = await window.API.Auth.me();
// Garde-fou : ne jamais persister une session avec un `user` manquant
// ou invalide (réponse serveur malformée, proxy/CDN qui intercepte la
// requête, etc.). Sans ce contrôle, `sauvegarderSession(token, undefined)`
// écrit littéralement la chaîne "undefined" dans localStorage — un état
// corrompu que `getSession()` ne peut plus reparser (JSON.parse échoue),
// ce qui déconnecte silencieusement l'utilisateur au rechargement suivant
// alors que son token reste valide et qu'il n'a rien demandé.
if (!data || !data.user || typeof data.user !== "object") {
console.warn("Profil non rafraîchi : réponse serveur inattendue, session locale conservée telle quelle.");
return getSession();
}
const token = getToken();
sauvegarderSession(token, data.user);
return data.user;
} catch (err) {
console.warn("Impossible de rafraîchir le profil:", err.message);
return getSession();
}
}

// ════════════════════════════════════════════════════════════
//  Mise à jour de la navbar selon l'état de connexion
// ════════════════════════════════════════════════════════════

// ── Redirection après inscription/connexion : uniquement un chemin INTERNE
//    du site (jamais "//site-externe", "https://…" ni "/\\…"), sinon
//    retour au tableau de bord. Empêche une redirection vers un site tiers.
function cheminInterneSur(demande, defaut) {
  const d = String(demande || "");
  if (!d.startsWith("/") || d.startsWith("//") || d.startsWith("/\\") || /[\u0000-\u001f]/.test(d)) return defaut;
  return d;
}

function mettreAJourNavbar() {
const user = getSession();
// Deux zones à synchroniser : la barre desktop (.navbar__actions,
// toujours dans le DOM, visible aussi en mobile en haut de page) ET
// le menu déroulant mobile (#navbar-mobile-actions, dans le panneau
// hamburger). Avant ce correctif, seule la première était mise à
// jour : un utilisateur connecté voyait donc son badge en haut MAIS
// gardait "Connexion / Inscription" codés en dur dès qu'il ouvrait
// le menu mobile, la session réelle n'étant jamais reflétée là.
const zoneDesktop = document.querySelector(".navbar__actions");
const zoneMobile  = document.getElementById("navbar-mobile-actions");
if (!zoneDesktop && !zoneMobile) return;

let htmlDesktop, htmlMobile;
if (user) {
const prenom = String(user.nom || "Mon compte").split(" ")[0];
const badgePremium = user.premium ? '<span class="badge-premium">⭐</span>' : "";
const lienAdmin = estAdmin() && cheminAdmin()
  ? '<a href="' + cheminAdmin() + 'index.html" class="navbar__sous-lien">⚙️ Administration</a>'
  : "";

// Desktop : UN SEUL bouton compact (menu déroulant), quel que soit
// l'état (simple utilisateur, premium, admin) — avant ce correctif,
// jusqu'à 3 boutons séparés ("👤 Nom", "⚙️ Admin", "Déconnexion")
// s'accumulaient côte à côte dans la barre, ce qui la surchargeait
// et pouvait la désaligner selon la largeur d'écran. Réutilise le
// même mécanisme d'ouverture/fermeture que les menus "Concours"/
// "Ressources" (.navbar__groupe), pour un rendu cohérent avec le
// reste de la navbar plutôt qu'un style ad hoc.
htmlDesktop = `<div class="navbar__groupe navbar__groupe--compte">
  <button class="navbar__groupe-btn navbar__compte-btn">
    <span class="navbar__avatar">👤</span> ${echapperHtml(prenom)} ${badgePremium}
    <svg class="navbar__groupe-fleche" viewBox="0 0 24 24" fill="none"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </button>
  <div class="navbar__sous-menu navbar__sous-menu--droite">
    <a href="/dashboard/index.html" class="navbar__sous-lien">🏠 Tableau de bord</a>
    ${lienAdmin}
    <a href="#" onclick="deconnecter(); return false;" class="navbar__sous-lien navbar__sous-lien--danger">🚪 Déconnexion</a>
  </div>
</div>`;

// Mobile : liste à plat (pas de menu déroulant flottant dans le
// panneau hamburger, qui est déjà une liste verticale) — cohérent
// avec le reste du menu mobile.
htmlMobile = `<div style="padding:8px 12px;font-weight:700;font-size:0.9rem;">👤 ${echapperHtml(prenom)} ${badgePremium}</div>
  <a href="/dashboard/index.html" class="btn btn--outline-vert btn--sm w-full">🏠 Tableau de bord</a>
  <button onclick="deconnecter()" class="btn btn--gris btn--sm w-full mt-1">🚪 Déconnexion</button>`;
} else {
htmlDesktop = htmlMobile = `<a href="/auth/login.html"    class="btn btn--outline-vert btn--sm">Connexion</a> <a href="/auth/register.html" class="btn btn--primaire btn--sm">Inscription gratuite</a>`;
}

if (zoneDesktop) zoneDesktop.innerHTML = htmlDesktop;
if (zoneMobile)  zoneMobile.innerHTML  = htmlMobile;

// Le bouton du menu déroulant "Compte" est injecté APRÈS l'attache
// initiale des écouteurs de clic sur les .navbar__groupe existants
// (voir initNavbar() dans main.js, qui ne s'exécute qu'une fois au
// chargement de la page). Sans ce ré-attachement explicite, cliquer
// sur "👤 Prénom" n'ouvrirait jamais son sous-menu, puisque main.js
// ne l'aurait jamais vu exister. window.reattacherMenusNavbar est
// exposé par main.js justement pour ce cas.
if (window.reattacherMenusNavbar) window.reattacherMenusNavbar();

ajouterLiensAdmin();
mettreAJourHeroAccueil(user);
}

// ── Accès à l'administration pour le compte administrateur ──
//    Ajouté EN TÊTE des deux menus de navigation mobiles (menu des pages publiques et menu latéral de
//    l'espace membre), pour être visible sans défiler. Le rôle vient du serveur (rafraîchi à chaque
//    chargement) et le serveur revérifie de toute façon chaque action d'administration.
function ajouterLiensAdmin() {
  const admin = estAdmin() && !!cheminAdmin();
  document.querySelectorAll("[data-lien-admin]").forEach((n) => { if (!admin) n.remove(); });
  if (!admin) return;
  const menu = document.getElementById("menu-mobile");
  if (menu && !menu.querySelector("[data-lien-admin]")) {
    const a = document.createElement("a");
    a.href = cheminAdmin() + "index.html";
    a.className = "btn btn--bleu btn--sm w-full";
    a.setAttribute("data-lien-admin", "");
    a.style.marginBottom = "10px";
    a.textContent = "⚙️ Administration";
    menu.insertBefore(a, menu.firstChild);
  }
  const nav = document.querySelector(".sidebar__nav");
  if (nav && !nav.querySelector("[data-lien-admin]")) {
    const a = document.createElement("a");
    a.href = cheminAdmin() + "index.html";
    a.className = "sidebar__lien";
    a.setAttribute("data-lien-admin", "");
    a.innerHTML = '<span class="sidebar__icone"><span data-icone="bouclier" data-taille="18" style="display:inline-flex;vertical-align:-3px;"></span></span> Administration';
    nav.insertBefore(a, nav.firstChild);
    if (window.initIcones) window.initIcones(a);
  }
}

// ── Boutons d'accueil ("Créer mon compte gratuit" / "Voir les
//    concours") : sur la page d'accueil (#hero-actions), ce bloc
//    était du HTML statique jamais mis à jour selon la session —
//    contrairement à la navbar, un utilisateur connecté continuait
//    donc de voir "Créer mon compte gratuit" au lieu d'un accès
//    direct à son tableau de bord. #hero-actions n'existe que sur
//    index.html : la fonction ne fait rien sur les autres pages.
function mettreAJourHeroAccueil(user) {
const zone = document.getElementById("hero-actions");
if (!zone) return;

if (user) {
zone.innerHTML = `<a href="/cv-generator.html" class="btn btn--primaire btn--lg">Générer mon CV →</a> <a href="/dashboard/index.html" class="btn btn--outline-blanc btn--lg">Mon tableau de bord</a> <a href="/analyse-offre.html" class="btn btn--outline-blanc btn--lg">Analyser une offre (gratuit)</a>`;
} else {
zone.innerHTML = `<a href="/auth/register.html" class="btn btn--primaire btn--lg">Créer mon compte gratuit</a> <a href="#section-services" class="btn btn--outline-blanc btn--lg">Découvrir les services</a> <a href="/auth/login.html" class="pi-hero-connexion">Déjà inscrit ? Se connecter</a>`;
}
}

// ════════════════════════════════════════════════════════════
//  Formulaire d'inscription (page register.html)
// ════════════════════════════════════════════════════════════

function initFormulaireInscription() {
const form = document.getElementById("form-inscription");
if (!form) return;

form.addEventListener("submit", async (e) => {
e.preventDefault();
const btn = form.querySelector('[type="submit"]');

const nom      = form.querySelector("#nom").value.trim();
const email    = form.querySelector("#email").value.trim();
const password = form.querySelector("#password").value;
const confirm  = form.querySelector("#confirm").value;
const errDiv   = document.getElementById("erreur-inscription");

// Validations frontend
if (!nom || !email || !password) {
  errDiv.textContent = "Tous les champs sont requis.";
  errDiv.classList.remove("hidden");
  return;
}
if (password.length < 8) {
  errDiv.textContent = "Le mot de passe doit contenir au moins 8 caractères.";
  errDiv.classList.remove("hidden");
  return;
}
if (password !== confirm) {
  errDiv.textContent = "Les mots de passe ne correspondent pas.";
  errDiv.classList.remove("hidden");
  return;
}

errDiv.classList.add("hidden");
btn.classList.add("btn--chargement");
btn.disabled = true;

try {
  await inscrire(nom, email, password);
  afficherToast("Compte créé ! Consultez votre boîte e-mail pour confirmer votre adresse 🎓", "succes");

  // Redirige vers la page demandée ou le dashboard.
  // Un compte fraîchement créé n'est jamais admin : on ignore tout
  // ?retour= qui pointerait vers /admin/ pour ne jamais y envoyer
  // un nouvel utilisateur, même si l'URL le demande.
  const params  = new URLSearchParams(window.location.search);
  const demande = cheminInterneSur(params.get("retour"), "/dashboard/index.html");
  const retour  = demande.startsWith("/admin/") ? "/dashboard/index.html" : demande;
  setTimeout(() => window.location.href = retour, 1800);

} catch (err) {
  errDiv.textContent = err.message || "Erreur lors de la création du compte.";
  errDiv.classList.remove("hidden");
} finally {
  btn.classList.remove("btn--chargement");
  btn.disabled = false;
}

});
}

// ════════════════════════════════════════════════════════════
//  Formulaire de connexion (page login.html)
// ════════════════════════════════════════════════════════════

function initFormulaireConnexion() {
const form = document.getElementById("form-connexion");
if (!form) return;

// Message si session expirée
const params = new URLSearchParams(window.location.search);
if (params.get("session") === "expiree") {
afficherToast("Votre session a expiré. Reconnectez-vous.", "info");
}

form.addEventListener("submit", async (e) => {
e.preventDefault();
const btn    = form.querySelector('[type="submit"]');
const email  = form.querySelector("#email").value.trim();
const password = form.querySelector("#password").value;
const errDiv = document.getElementById("erreur-connexion");

if (!email || !password) {
  errDiv.textContent = "E-mail et mot de passe requis.";
  errDiv.classList.remove("hidden");
  return;
}

errDiv.classList.add("hidden");
btn.classList.add("btn--chargement");
btn.disabled = true;

try {
  const data = await connecter(email, password);

  if (data.requires2FA) {
    if (typeof window.on2FARequired === "function") {
      window.on2FARequired(data.tempToken);
    }
    return;
  }

  afficherToast("Connexion réussie !", "succes");

  // Un ?retour= vers /admin/ n'est honoré que si ce compte est
  // réellement admin (ex: admin non connecté qui visitait /admin/x).
  // Pour tout le monde d'autre, direction le tableau de bord — jamais
  // l'administration, même si l'URL le demandait.
  const demande = cheminInterneSur(params.get("retour"), "/dashboard/index.html");
  const retour  = (demande.startsWith("/admin/") && !estAdmin())
    ? "/dashboard/index.html"
    : demande;
  setTimeout(() => window.location.href = retour, 800);

} catch (err) {
  errDiv.textContent = err.message || "E-mail ou mot de passe incorrect.";
  errDiv.classList.remove("hidden");
} finally {
  btn.classList.remove("btn--chargement");
  btn.disabled = false;
}

});
}

// ── Exporte en global ─────────────────────────────────────────
window.Auth = {
inscrire, connecter, verifierCode2FA, deconnecter, rafraichirProfil,
getSession, getToken, estConnecte, estPremium, estAdmin,
protegerPage, protegerPageAdmin, protegerPagePremium,
mettreAJourNavbar,
initFormulaireInscription, initFormulaireConnexion,
};

// Alias globaux utilisés dans les onclick HTML
window.deconnecter    = deconnecter;
window.afficherToast  = window.afficherToast || function() {};