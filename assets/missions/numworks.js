/*
  Calculatrice NumWorks intégrée (apprentis sur ordinateur) : le bouton « 🧮 Calculatrice NumWorks »
  ouvre un panneau à droite de la page avec le simulateur officiel, prévu pour être intégré
  (https://www.numworks.com/simulator/embed/, recopiée dans missions/calculatrice.html
  avec lang="fr" pour que la calculatrice soit en français). La page se décale pour que l'exercice reste visible.
  Le simulateur n'est chargé qu'au premier clic, puis gardé (fermer le panneau ne perd pas les calculs).
  Lien « ↗ fenêtre » si l'intégration ne s'affiche pas chez quelqu'un. Rien sur téléphone.
*/
(function () {
  /* Page d'intégration officielle recopiée avec la langue réglée sur le français (missions/calculatrice.html) */
  const URL_EMBED = new URL("../../missions/calculatrice.html", document.currentScript.src).href;
  const URL_FENETRE = "https://www.numworks.com/fr/emulateur/graphique/";
  const ordinateur = window.matchMedia("(pointer: fine) and (min-width: 700px)");

  const st = document.createElement("style");
  st.textContent = `
  .numworks{position:fixed;right:16px;bottom:16px;z-index:60;display:flex;align-items:center;gap:6px;
    font:700 .95rem "Segoe UI",Roboto,sans-serif;color:#fff;background:#c45a12;border:0;border-radius:999px;padding:11px 16px;
    box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer}
  .numworks:hover{background:#f37825}
  .numworks[hidden],.nw-panneau[hidden]{display:none}
  .nw-panneau{position:fixed;top:0;right:0;bottom:0;width:380px;z-index:70;display:flex;flex-direction:column;
    background:#fff;border-left:2px solid #f37825;box-shadow:-4px 0 16px rgba(0,0,0,.15)}
  .nw-tete{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#284678;color:#fff;font:700 .95rem "Segoe UI",Roboto,sans-serif}
  .nw-tete span{flex:1}
  .nw-tete a,.nw-tete button{color:#fff;background:transparent;border:1px solid rgba(255,255,255,.5);border-radius:6px;
    padding:4px 8px;font:600 .85rem "Segoe UI",Roboto,sans-serif;text-decoration:none;cursor:pointer}
  .nw-panneau iframe{flex:1;width:100%;border:0;background:#f4f6f9}
  html.nw-ouvert body{margin-right:380px}
  html.nw-ouvert .numworks{display:none}
  @media (max-width:1050px){html.nw-ouvert body{margin-right:0}}
  @media print{.numworks,.nw-panneau{display:none!important}html.nw-ouvert body{margin-right:0}}`;
  document.head.appendChild(st);

  const b = document.createElement("button");
  b.type = "button"; b.className = "numworks"; b.title = "Afficher la calculatrice NumWorks à côté de l'exercice";
  b.innerHTML = "🧮 <span>Calculatrice NumWorks</span>";

  const p = document.createElement("aside");
  p.className = "nw-panneau"; p.hidden = true; p.setAttribute("aria-label", "Calculatrice NumWorks");
  p.innerHTML = `<div class="nw-tete"><span>🧮 Calculatrice NumWorks</span>
    <a href="${URL_FENETRE}" target="numworks" rel="noopener" title="Si la calculatrice ne s'affiche pas ici">↗ fenêtre</a>
    <button type="button" title="Masquer la calculatrice (tes calculs sont gardés)">✕</button></div>`;

  const ouvrir = (oui) => {
    if (oui && !p.querySelector("iframe")) {
      const f = document.createElement("iframe");
      f.src = URL_EMBED; f.title = "Simulateur NumWorks"; f.allow = "clipboard-write";
      p.appendChild(f);
    }
    p.hidden = !oui;
    document.documentElement.classList.toggle("nw-ouvert", oui);
  };
  b.onclick = () => ouvrir(true);
  p.querySelector("button").onclick = () => ouvrir(false);

  const maj = () => { b.hidden = !ordinateur.matches; if (!ordinateur.matches) ouvrir(false); };
  ordinateur.addEventListener ? ordinateur.addEventListener("change", maj) : ordinateur.addListener(maj);
  document.body.appendChild(b); document.body.appendChild(p);
  maj();
})();
