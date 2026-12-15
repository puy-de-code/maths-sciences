/* Affichage du site à partir de assets/catalogue.js */
(function () {
  const TYPES = [
    { cle: "cours", titre: "Cours", un: "cours", plusieurs: "cours" },
    { cle: "quiz", titre: "Quiz", un: "quiz", plusieurs: "quiz" },
    { cle: "simulation", titre: "Simulations", un: "simulation", plusieurs: "simulations" },
    { cle: "document", titre: "Documents", un: "document", plusieurs: "documents" }
  ];
  const RUBRIQUES = ["maths", "sciences", "simulations", "culture-sciences", "cours"];
  /* Sections par classe, dans l'ordre d'affichage. Une section n'apparaît que si elle a au moins un élément.
     « Bac Pro » seul sert aux contenus sans classe précise ; le BTS n'est pas découpé par année. */
  const SECTIONS = [
    { cle: "3pm", titre: "3e prépa-métiers" },
    { cle: "cap", titre: "CAP" },
    { cle: "bacpro", titre: "Bac Pro" },
    { cle: "2bp", titre: "2de Bac Pro" },
    { cle: "1bp", titre: "1re Bac Pro" },
    { cle: "tbp", titre: "Terminale Bac Pro" },
    { cle: "bts", titre: "BTS" }
  ];
  /* Section (classe) d'un élément : champ « section » s'il est donné, sinon déduite du niveau */
  const sectionDe = (e) => {
    if (e.section) return e.section;
    const n = String(e.niveau || "");
    if (/BTS/i.test(n)) return "bts";
    if (/CAP/.test(n)) return "cap";
    if (/3e|3PM|prépa/i.test(n)) return "3pm";
    if (/2de|seconde/i.test(n)) return "2bp";
    if (/1re|1ère|premi[eè]re/i.test(n)) return "1bp";
    if (/tle|terminale/i.test(n)) return "tbp";
    return "bacpro";
  };
  /* Exposés pour cours.js (rubrique Cours, chargée depuis Supabase) */
  window.SECTIONS_NIVEAU = SECTIONS;
  window.sectionDe = sectionDe;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Petit pictogramme pour la rubrique Simulations (droite d'ajustement + points) */
  const PICTO_SIMU =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<path d="M8 6 V56 H58" fill="none" stroke="#284678" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M10 52 L56 12" stroke="#f37825" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="20" cy="42" r="3.5" fill="#284678"/><circle cx="30" cy="35" r="3.5" fill="#284678"/>' +
    '<circle cx="39" cy="26" r="3.5" fill="#284678"/><circle cx="50" cy="18" r="3.5" fill="#284678"/></svg>';

  /* Pictogramme de la rubrique Cours (livre ouvert + cadenas) */
  const PICTO_COURS =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<path d="M6 14 Q19 9 32 15 Q45 9 58 14 V50 Q45 45 32 51 Q19 45 6 50 Z" fill="none" stroke="#284678" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M32 15 V51" stroke="#284678" stroke-width="2.5"/>' +
    '<rect x="38" y="34" width="20" height="16" rx="3" fill="#3c8c5a"/>' +
    '<path d="M42 34 V29 a6 6 0 0 1 12 0 V34" fill="none" stroke="#3c8c5a" stroke-width="3"/>' +
    '<circle cx="48" cy="42" r="2.4" fill="#ffffff"/></svg>';
  window.PICTO_COURS = PICTO_COURS;

  /* Pictogramme de la rubrique Culture sciences (ampoule + point d'interrogation) */
  const PICTO_CULTURE =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<path d="M32 6 a18 18 0 0 1 10 33 v7 H22 v-7 A18 18 0 0 1 32 6 Z" fill="none" stroke="#6b4fa0" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M23 51 H41 M25 57 H39" stroke="#6b4fa0" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M26.5 20 a5.5 5.5 0 1 1 8 5 c-2 1.2 -2.5 2.4 -2.5 4.5" fill="none" stroke="#f37825" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="32" cy="35.5" r="2" fill="#f37825"/></svg>';

  function compter(elements) {
    const parSection = SECTIONS.map((s) => {
      const n = elements.filter((e) => sectionDe(e) === s.cle).length;
      return n ? `<span class="puce o">${esc(s.titre)} : ${n}</span>` : "";
    }).join("");
    const parType = TYPES.map((t) => {
      const n = elements.filter((e) => e.type === t.cle).length;
      return n ? `<span class="puce">${n} ${n > 1 ? t.plusieurs : t.un}</span>` : "";
    }).join("");
    return parSection + parType;
  }

  /* Page d'accueil */
  window.afficherAccueil = function () {
    const zone = document.getElementById("content");
    zone.innerHTML = RUBRIQUES.map((cle) => {
      const r = window.CATALOGUE[cle];
      const visuel = r.logo ? `<img src="${r.logo}" alt="">` : (cle === "cours" ? PICTO_COURS : cle === "culture-sciences" ? PICTO_CULTURE : PICTO_SIMU);
      const puces = r.protege ? '<span class="puce v">🔒 Accès réservé</span>'
        : cle === "culture-sciences" ? '<span class="puce c">💡 Une question par jour</span>'
        : compter(r.elements);
      return `
        <a class="boite${cle === "simulations" ? " orange" : ""}${cle === "cours" ? " vert" : ""}${cle === "culture-sciences" ? " violet" : ""}" href="${cle}/index.html">
          <div class="boite-titre">${esc(r.nom)}</div>
          <div class="boite-corps">
            <div class="logo">${visuel}</div>
            <div>
              <p>${esc(r.resume)}</p>
              <div class="puces">${puces}</div>
            </div>
          </div>
        </a>`;
    }).join("");
  };

  /* Page d'une rubrique */
  window.afficherRubrique = function (cle) {
    const r = window.CATALOGUE[cle];
    const zone = document.getElementById("content");
    /* Une liste par classe (1re Bac Pro, BTS…), rangée par type ; chaque ligne indique son type */
    const ordre = (e) => TYPES.findIndex((t) => t.cle === e.type);
    const libelle = (e) => { const t = TYPES.find((x) => x.cle === e.type); return t ? t.un.charAt(0).toUpperCase() + t.un.slice(1) : ""; };
    const contenu = (e) => `
          <div class="ico" aria-hidden="true">${e.icone || ""}</div>
          <div class="txt"><span class="type type-${esc(e.type)}">${libelle(e)}</span><h3>${esc(e.titre)}</h3><p>${esc(e.desc)}</p></div>
          <div class="niv">${esc(e.niveau)}</div>`;
    /* Si l'élément a une fiche PDF, elle s'affiche sur la même ligne (bouton à droite) */
    const ligne = (e) => e.fiche ? `
        <div class="item avec-fiche">
          <a class="item-lien" href="${esc(e.fichier)}">${contenu(e)}
          </a>
          <a class="fiche" href="${esc(e.fiche)}" target="_blank" rel="noopener" title="Fiche élève (PDF) : ${esc(e.titre)}"><span aria-hidden="true">📄</span> Fiche PDF</a>
        </div>` : `
        <a class="item" href="${esc(e.fichier)}">${contenu(e)}
        </a>`;
    const sections = SECTIONS.map((s) => ({
      ...s,
      els: r.elements.filter((e) => sectionDe(e) === s.cle).sort((a, b) => ordre(a) - ordre(b))
    })).filter((s) => s.els.length);
    const sommaire = sections.length > 1
      ? `<nav class="sommaire" aria-label="Sections">${sections.map((s) =>
          `<a href="#${s.cle}">${esc(s.titre)} <span class="compte">${s.els.length}</span></a>`).join("")}</nav>`
      : "";
    zone.innerHTML = sections.length
      ? sommaire + sections.map((s) => `
      <section class="section" id="${s.cle}">
        <h2>${esc(s.titre)} <span class="compte">${s.els.length} ${s.els.length > 1 ? "contenus" : "contenu"}</span></h2>
        <div class="liste">${s.els.map(ligne).join("")}</div>
      </section>`).join("")
      : `<div class="vide">Aucun contenu disponible pour le moment.</div>`;
    /* Arrivée directe sur une section (ex. maths/index.html#bts) */
    if (location.hash) { const cible = document.getElementById(location.hash.slice(1)); if (cible) cible.scrollIntoView(); }
    const picto = document.getElementById("picto");
    if (picto) picto.innerHTML = PICTO_SIMU;
    const pied = document.getElementById("citation");
    if (pied) pied.textContent = r.citation;
  };

  /* Page Culture sciences : la dernière fiche en tête, puis les fiches rangées par chapitre */
  window.afficherCulture = function () {
    const r = window.CATALOGUE["culture-sciences"];
    const fiches = (window.FICHES_CULTURE || []).slice().sort((a, b) => b.date.localeCompare(a.date));
    const zone = document.getElementById("content");
    const dateFr = (d) => d.split("-").reverse().join("/");
    const ligne = (f) => `
        <a class="item" href="fiches/${encodeURI(f.fichier)}" target="_blank" rel="noopener">
          <div class="ico" aria-hidden="true">💡</div>
          <div class="txt"><span class="type type-culture">${esc(f.domaine)}</span><h3>${esc(f.titre)}</h3><p>Fiche du ${dateFr(f.date)} · questions et réponses, 3 niveaux (PDF)</p></div>
          ${f.classe ? `<div class="niv">${esc(f.classe)}</div>` : ""}
        </a>`;
    if (!fiches.length) { zone.innerHTML = `<div class="vide">Aucune fiche pour le moment.</div>`; return; }
    /* Chapitres rangés par fiche la plus récente ; « Autre » toujours à la fin */
    const chapitres = [];
    fiches.forEach((f) => { const c = f.chapitre || "Autre"; if (!chapitres.includes(c)) chapitres.push(c); });
    chapitres.sort((a, b) => (a === "Autre") - (b === "Autre"));
    const ancre = (c, i) => "ch" + i;
    const sommaire = chapitres.length > 1
      ? `<nav class="sommaire" aria-label="Chapitres">${chapitres.map((c, i) =>
          `<a href="#${ancre(c, i)}">${esc(c === "Autre" ? "Autres sujets" : c)} <span class="compte">${fiches.filter((f) => (f.chapitre || "Autre") === c).length}</span></a>`).join("")}</nav>`
      : "";
    zone.innerHTML = `
      <section class="section" id="derniere">
        <h2>La question du jour</h2>
        <div class="liste">${ligne(fiches[0])}</div>
      </section>` + sommaire + chapitres.map((c, i) => {
        const els = fiches.filter((f) => (f.chapitre || "Autre") === c);
        return `
      <section class="section" id="${ancre(c, i)}">
        <h2>${esc(c === "Autre" ? "Autres sujets" : c)} <span class="compte">${els.length} ${els.length > 1 ? "fiches" : "fiche"}</span></h2>
        <div class="liste">${els.map(ligne).join("")}</div>
      </section>`; }).join("");
    if (location.hash) { const cible = document.getElementById(location.hash.slice(1)); if (cible) cible.scrollIntoView(); }
    const picto = document.getElementById("picto");
    if (picto) picto.innerHTML = PICTO_CULTURE;
    const pied = document.getElementById("citation");
    if (pied) pied.textContent = r.citation;
  };
})();
