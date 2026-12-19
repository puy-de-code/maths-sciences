/*
  Bouton « 🧮 Calculatrice NumWorks » pour les apprentis sur ordinateur : ouvre le simulateur
  officiel de NumWorks dans une petite fenêtre à côté de la mission. Sur téléphone, le bouton
  n'apparaît pas (l'application NumWorks gratuite ou la vraie calculatrice font l'affaire).
*/
(function () {
  const URL_SIMU = "https://www.numworks.com/emulator/graphing/";
  const ordinateur = window.matchMedia("(pointer: fine) and (min-width: 700px)");
  const b = document.createElement("button");
  b.type = "button"; b.className = "numworks"; b.title = "Ouvrir le simulateur NumWorks officiel dans une fenêtre à côté";
  b.innerHTML = "🧮 <span>Calculatrice NumWorks</span>";
  b.onclick = () => {
    const w = 430, h = 860, x = Math.max(0, (window.screenX || 0) + window.outerWidth - w), y = Math.max(0, window.screenY || 0);
    const f = window.open(URL_SIMU, "numworks", `popup=yes,width=${w},height=${h},left=${x},top=${y}`);
    if (!f) window.open(URL_SIMU, "_blank", "noopener"); /* fenêtres bloquées : nouvel onglet */
  };
  const st = document.createElement("style");
  st.textContent = `.numworks{position:fixed;right:16px;bottom:16px;z-index:50;display:flex;align-items:center;gap:6px;
    font:700 .95rem "Segoe UI",Roboto,sans-serif;color:#fff;background:#c45a12;border:0;border-radius:999px;padding:11px 16px;
    box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer}.numworks:hover{background:#f37825}
    .numworks[hidden]{display:none}@media print{.numworks{display:none}}`;
  document.head.appendChild(st);
  const maj = () => { b.hidden = !ordinateur.matches; };
  ordinateur.addEventListener ? ordinateur.addEventListener("change", maj) : ordinateur.addListener(maj);
  maj();
  document.body.appendChild(b);
})();
