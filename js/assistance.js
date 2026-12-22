/* Encadré d'assistance ProInsertion CI : injecté dans chaque <div data-assistance></div>.
   Aucune logique de paiement ici : simple affichage de contacts. */
(function () {
  var WA = "https://wa.me/message/DJOW5KSIWPTFB1";
  var css = ".pi-aide{--g:#14532d;margin:28px auto 0;max-width:920px;border:1px solid #f3d38a;border-left:6px solid #f5a623;border-radius:16px;background:linear-gradient(135deg,#fffaf0,#fff);padding:22px;display:flex;gap:22px;align-items:center;box-shadow:0 6px 22px rgba(20,83,45,.08);font-family:inherit;color:#1f2937}"
    + ".pi-aide__txt{flex:1;min-width:0}.pi-aide h3{margin:0 0 8px;font-size:1.15rem;color:var(--g);font-weight:800}"
    + ".pi-aide p{margin:0 0 10px;font-size:.93rem;line-height:1.55}.pi-aide ul{list-style:none;margin:0 0 14px;padding:0;font-size:.93rem}"
    + ".pi-aide li{margin:4px 0}.pi-aide a{color:var(--g);font-weight:700;word-break:break-word}"
    + ".pi-aide .pi-aide__btn{display:inline-flex;align-items:center;gap:8px;background:#25D366;color:#fff;text-decoration:none;font-weight:800;font-size:.88rem;padding:12px 18px;border-radius:999px;box-shadow:0 4px 12px rgba(37,211,102,.35);text-align:center}"
    + ".pi-aide .pi-aide__btn:hover{background:#1ebe5a}"
    + ".pi-aide__qr{flex:0 0 190px;text-align:center}.pi-aide__qr img{width:170px;height:170px;display:block;margin:0 auto 8px;background:#fff;padding:6px;border:1px solid #e3e0d8;border-radius:12px;image-rendering:pixelated}"
    + ".pi-aide__qr span{display:block;font-size:.76rem;line-height:1.4;color:#4b5563}"
    + ".pi-faq{max-width:920px;margin:28px auto 0;font-family:inherit}.pi-faq h3{margin:0 0 10px;font-size:1.05rem;color:#14532d;font-weight:800}.pi-faq details{background:#fff;border:1px solid #e3e0d8;border-radius:12px;margin:8px 0;padding:0 16px}.pi-faq summary{cursor:pointer;font-weight:700;font-size:.93rem;padding:13px 0;color:#1f2937}.pi-faq details p{margin:0 0 14px;font-size:.9rem;line-height:1.55;color:#374151}"
    + "@media(max-width:640px){.pi-faq{margin:22px 16px 0}.pi-aide{flex-direction:column;padding:18px;margin:22px 16px 0}.pi-aide__qr{flex:none;width:100%}.pi-aide .pi-aide__btn{width:100%;justify-content:center}}";
  function build() {
    var hosts = document.querySelectorAll("[data-assistance]");
    if (!hosts.length) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var faq = '<section class="pi-faq" aria-label="Questions fréquentes sur le paiement"><h3>Questions fréquentes sur le paiement</h3>'
      + '<details><summary>Quel montant dois-je envoyer ?</summary><p>Le montant exact affiché pour le plan choisi. Un montant différent peut empêcher la vérification de votre paiement.</p></details>'
      + '<details><summary>Où trouver la référence de transaction ?</summary><p>Dans le SMS de confirmation envoyé par votre opérateur après le paiement. Recopiez-la telle qu\'elle est écrite, sans espace en trop.</p></details>'
      + '<details><summary>J\'ai payé mais mon accès n\'est pas activé, que faire ?</summary><p>Vérifiez d\'abord le montant et la référence saisis. Si le problème continue, contactez l\'administration par WhatsApp ou par e-mail en indiquant votre nom, la référence de transaction et une capture du SMS de confirmation.</p></details>'
      + '<details><summary>Je me suis trompé de référence ou de montant.</summary><p>Pas de panique : écrivez à l\'administration avec la référence correcte et la capture du SMS, elle vous aidera à régulariser.</p></details></section>';
    var html = '<section class="pi-aide" aria-label="Assistance">'
      + '<div class="pi-aide__txt"><h3>🆘 Besoin d\'aide pour votre paiement ?</h3>'
      + '<p>Vous rencontrez des difficultés lors du paiement d\'un service sur ProInsertion CI ? Pas d\'inquiétude ! Vous pouvez contacter directement notre administration. Notre équipe reste disponible pour vous accompagner et vous aider à résoudre votre problème.</p>'
      + '<ul><li>✉️ E-mail : <a href="mailto:contact@proinsertionci.org">contact@proinsertionci.org</a></li>'
      + '</ul>'
      + '<a class="pi-aide__btn" href="' + WA + '" target="_blank" rel="noopener noreferrer">💬 CONTACTER L\'ADMINISTRATION SUR WHATSAPP</a></div>'
      + '<div class="pi-aide__qr"><img src="/assets/qr-whatsapp-admin.png" width="170" height="170" alt="QR Code WhatsApp de l\'administration ProInsertion CI" loading="lazy">'
      + '<span>Vous pouvez également scanner ce QR Code pour démarrer directement une conversation avec notre administration sur WhatsApp.</span></div></section>';
    for (var i = 0; i < hosts.length; i++) hosts[i].innerHTML = (hosts[i].hasAttribute("data-faq") ? faq : "") + html;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
