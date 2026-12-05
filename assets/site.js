/* Affichage du site à partir de assets/catalogue.js */
(function () {
  const TYPES = [
    { cle: "cours", titre: "Cours", un: "cours", plusieurs: "cours" },
    { cle: "quiz", titre: "Quiz", un: "quiz", plusieurs: "quiz" },
    { cle: "simulation", titre: "Simulations", un: "simulation", plusieurs: "simulations" },
    { cle: "document", titre: "Documents", un: "document", plusieurs: "documents" }
  ];
  const RUBRIQUES = ["maths", "sciences", "simulations"];

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Petit pictogramme pour la rubrique Simulations (droite d'ajustement + points) */
  const PICTO_SIMU =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<path d="M8 6 V56 H58" fill="none" stroke="#284678" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M10 52 L56 12" stroke="#f37825" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="20" cy="42" r="3.5" fill="#284678"/><circle cx="30" cy="35" r="3.5" fill="#284678"/>' +
    '<circle cx="39" cy="26" r="3.5" fill="#284678"/><circle cx="50" cy="18" r="3.5" fill="#284678"/></svg>';

  function compter(elements) {
    return TYPES.map((t) => {
      const n = elements.filter((e) => e.type === t.cle).length;
      return n ? `<span class="puce">${n} ${n > 1 ? t.plusieurs : t.un}</span>` : "";
    }).join("");
  }

  /* Page d'accueil */
  window.afficherAccueil = function () {
    const zone = document.getElementById("content");
    zone.innerHTML = RUBRIQUES.map((cle) => {
      const r = window.CATALOGUE[cle];
      const visuel = r.logo ? `<img src="${r.logo}" alt="">` : PICTO_SIMU;
      return `
        <a class="boite${cle === "simulations" ? " orange" : ""}" href="${cle}/index.html">
          <div class="boite-titre">${esc(r.nom)}</div>
          <div class="boite-corps">
            <div class="logo">${visuel}</div>
            <div>
              <p>${esc(r.resume)}</p>
              <div class="puces">${compter(r.elements)}</div>
            </div>
          </div>
        </a>`;
    }).join("");
  };

  /* Page d'une rubrique */
  window.afficherRubrique = function (cle) {
    const r = window.CATALOGUE[cle];
    const zone = document.getElementById("content");
    /* Une seule liste pour la rubrique ; chaque ligne indique son type (Quiz, Cours…) */
    const ordre = (e) => TYPES.findIndex((t) => t.cle === e.type);
    const libelle = (e) => { const t = TYPES.find((x) => x.cle === e.type); return t ? t.un.charAt(0).toUpperCase() + t.un.slice(1) : ""; };
    const els = r.elements.slice().sort((a, b) => ordre(a) - ordre(b));
    const contenu = (e) => `
          <div class="ico" aria-hidden="true">${e.icone || ""}</div>
          <div class="txt"><span class="type type-${esc(e.type)}">${libelle(e)}</span><h3>${esc(e.titre)}</h3><p>${esc(e.desc)}</p></div>
          <div class="niv">${esc(e.niveau)}</div>`;
    /* Si l'élément a une fiche PDF, elle s'affiche sur la même ligne (bouton à droite) */
    const lignes = els.map((e) => e.fiche ? `
        <div class="item avec-fiche">
          <a class="item-lien" href="${esc(e.fichier)}">${contenu(e)}
          </a>
          <a class="fiche" href="${esc(e.fiche)}" target="_blank" rel="noopener" title="Fiche élève (PDF) : ${esc(e.titre)}"><span aria-hidden="true">📄</span> Fiche PDF</a>
        </div>` : `
        <a class="item" href="${esc(e.fichier)}">${contenu(e)}
        </a>`).join("");
    zone.innerHTML = els.length
      ? `<div class="liste">${lignes}</div>`
      : `<div class="vide">Aucun contenu disponible pour le moment.</div>`;
    const picto = document.getElementById("picto");
    if (picto) picto.innerHTML = PICTO_SIMU;
    const pied = document.getElementById("citation");
    if (pied) pied.textContent = r.citation;
  };
})();
