/*
  Partie « Cours » — accès réservé.
  Le contenu des cours n'est PAS dans ce dépôt (public) : il est rangé dans la base Supabase,
  table public.cours_pages, lisible uniquement par les comptes listés dans public.cours_acces.
  Les fiches Culture sciences sont dans la table public.culture_fiches (même règle d'accès),
  au format HTML compressé gzip + base64 (colonne html_gz).
  La clé ci-dessous est la clé « publishable » : elle est faite pour être publique, la protection
  vient des règles RLS de la base.
*/
(function () {
  const SUPABASE_URL = "https://ggyuqlrqveuohkmuugcs.supabase.co";
  const SUPABASE_CLE = "sb_publishable_mT_-VQujFonVn-MOQneApw_8GscK7Of";
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_CLE, {
    auth: { persistSession: true, storageKey: "maths-sciences-cours" }
  });

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const slugDe = (t) => String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  /* Compte unique du professeur : seul le mot de passe est demandé */
  const COMPTE = "prof-cours@maths-sciences.example";

  async function sessionActive() {
    const { data } = await sb.auth.getSession();
    return data.session;
  }

  /* Formulaire de connexion ; « suite » est rappelée une fois connecté */
  function connexion(zone, suite) {
    zone.innerHTML = `
      <form class="connexion" novalidate>
        <div class="boite-titre">🔒 Accès réservé</div>
        <div class="connexion-corps">
          <input type="hidden" name="email" autocomplete="username" value="${esc(COMPTE)}">
          <label>Mot de passe<input type="password" name="mdp" autocomplete="current-password" inputmode="numeric" required></label>
          <button type="submit" class="bouton">Se connecter</button>
          <p class="erreur" role="alert"></p>
        </div>
      </form>`;
    const f = zone.querySelector("form"), err = f.querySelector(".erreur"), btn = f.querySelector("button");
    f.mdp.focus();
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      err.textContent = "";
      btn.disabled = true; btn.textContent = "Connexion…";
      const { error } = await sb.auth.signInWithPassword({ email: COMPTE, password: f.mdp.value });
      btn.disabled = false; btn.textContent = "Se connecter";
      if (error) { err.textContent = /invalid/i.test(error.message) ? "Mot de passe incorrect." : "Connexion impossible : " + error.message; f.mdp.select(); return; }
      suite();
    });
  }

  async function deconnexion() {
    await sb.auth.signOut();
    location.href = "index.html";
  }

  /* ---------- Page cours/index.html : liste + ajout ---------- */
  window.coursListe = async function () {
    const zone = document.getElementById("content");
    const s = await sessionActive();
    if (!s) return connexion(zone, window.coursListe);
    zone.innerHTML = `<p class="chargement">Chargement des cours…</p>`;
    const { data, error } = await sb.from("cours_pages")
      .select("slug,titre,description,niveau,icone,categorie,maj_le").order("ordre").order("titre");
    const barre = `
      <div class="barre-compte">
        <span>🔓 Connecté</span>
        <button type="button" class="bouton discret" id="deco">Se déconnecter</button>
      </div>`;
    if (error) {
      zone.innerHTML = barre + `<div class="vide">Impossible de lire les cours (${esc(error.message)}).</div>`;
    } else if (!data.length) {
      zone.innerHTML = barre + `<div class="vide">Aucun cours visible avec ce compte.<br>Si des cours existent, ce compte n'a pas encore l'autorisation d'y accéder.</div>`;
    } else {
      const maj = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
      const estExo = (c) => c.categorie === "exercice";
      const ligne = (c) => `
            <a class="item" href="voir.html#${esc(c.slug)}">
              <div class="ico" aria-hidden="true">${esc(c.icone)}</div>
              <div class="txt">${estExo(c) ? `<span class="type type-exercice">Exercice corrigé</span>` : `<span class="type type-cours">Cours</span>`}<h3>${esc(c.titre)}</h3><p>${esc(c.description)}</p></div>
              <div class="niv">${esc(c.niveau)}<br><small>maj ${maj(c.maj_le)}</small></div>
            </a>`;
      /* Cours : mêmes sections par classe que les autres rubriques (1re Bac Pro, BTS…), via site.js */
      const parNiveau = (liste) => (window.SECTIONS_NIVEAU || [{ cle: "tous", titre: "Cours" }]).map((s) => ({
        ...s,
        els: liste.filter((c) => !window.sectionDe || window.sectionDe(c) === s.cle)
      })).filter((s) => s.els.length);
      const sections = parNiveau(data.filter((c) => !estExo(c)));
      /* Sous-section « Exercices corrigés » : une seule section, un sous-titre par classe */
      const exos = data.filter(estExo), exosNiv = parNiveau(exos);
      const entrees = sections.map((s) => ({ cle: s.cle, titre: s.titre, n: s.els.length }));
      if (exos.length) entrees.push({ cle: "exercices", titre: "Exercices corrigés", n: exos.length });
      const sommaire = entrees.length > 1
        ? `<nav class="sommaire" aria-label="Sections">${entrees.map((s) =>
            `<a href="#${s.cle}">${esc(s.titre)} <span class="compte">${s.n}</span></a>`).join("")}</nav>`
        : "";
      zone.innerHTML = barre + sommaire + sections.map((s) => `
        <section class="section" id="${s.cle}">
          <h2>${esc(s.titre)} <span class="compte">${s.els.length} cours</span></h2>
          <div class="liste">${s.els.map(ligne).join("")}
          </div>
        </section>`).join("") + (exos.length ? `
        <section class="section" id="exercices">
          <h2>Exercices corrigés <span class="compte">${exos.length} ${exos.length > 1 ? "exercices" : "exercice"}</span></h2>
          ${exosNiv.map((s) => `<h3 class="sous-titre exo">${esc(s.titre)} <span class="compte">${s.els.length}</span></h3>
          <div class="liste">${s.els.map(ligne).join("")}</div>`).join("")}
        </section>` : "");
    }
    zone.insertAdjacentHTML("beforeend", await sectionCulture());
    zone.insertAdjacentHTML("beforeend", formulaireAjout(data || []));
    document.getElementById("deco").onclick = deconnexion;
    brancherAjout(zone);
  };

  /* ---------- Culture sciences : une fiche par jour (table culture_fiches) ---------- */
  async function sectionCulture() {
    const { data, error } = await sb.from("culture_fiches")
      .select("id,date_fiche,titre,domaine,chapitre,classe").order("date_fiche", { ascending: false });
    if (error) return `<section class="section" id="culture"><h2>Culture sciences</h2><div class="vide">Impossible de lire les fiches (${esc(error.message)}).</div></section>`;
    if (!data.length) return `<section class="section" id="culture"><h2>Culture sciences</h2><div class="vide">Aucune fiche pour le moment.</div></section>`;
    const dateFr = (d) => d.split("-").reverse().join("/");
    const ligne = (f) => `
          <a class="item" href="voir.html#culture-${f.id}">
            <div class="ico" aria-hidden="true">💡</div>
            <div class="txt"><span class="type type-culture">${esc(f.domaine)}</span><h3>${esc(f.titre)}</h3><p>Fiche du ${dateFr(f.date_fiche)} · questions et réponses, 3 niveaux</p></div>
            ${f.classe ? `<div class="niv">${esc(f.classe)}</div>` : ""}
          </a>`;
    /* Chapitres rangés par fiche la plus récente ; « Autre » toujours à la fin */
    const chapitres = [];
    data.forEach((f) => { const c = f.chapitre || "Autre"; if (!chapitres.includes(c)) chapitres.push(c); });
    chapitres.sort((a, b) => (a === "Autre") - (b === "Autre"));
    return `
      <section class="section" id="culture">
        <h2>Culture sciences <span class="compte">${data.length} ${data.length > 1 ? "fiches" : "fiche"}</span></h2>
        <h3 class="sous-titre">La question du jour</h3>
        <div class="liste">${ligne(data[0])}</div>
        ${chapitres.map((c) => {
          const els = data.filter((f) => (f.chapitre || "Autre") === c);
          return `<h3 class="sous-titre">${esc(c === "Autre" ? "Autres sujets" : c)} <span class="compte">${els.length}</span></h3>
        <div class="liste">${els.map(ligne).join("")}</div>`; }).join("")}
      </section>`;
  }

  /* Décompresse une page stockée en gzip + base64 */
  async function degzip(b64) {
    const octets = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const flux = new Blob([octets]).stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(flux).text();
  }

  /* Réponses à dévoiler (comme dans les cours interactifs) : à l'écran, la page Réponses de chaque
     niveau est cachée derrière un bouton « Voir la réponse » ; à l'impression, les 6 pages sortent. */
  const DEVOILER = `<style>
.devoiler{display:flex;justify-content:center;margin:10px 0 18px}
.devoiler button{font:700 15px/1.2 "Segoe UI",system-ui,sans-serif;color:#2f7a4c;background:#fff;border:1.5px solid #2f7a4c;border-radius:999px;padding:8px 18px;cursor:pointer}
.devoiler button:hover{background:#eef6f1}
.devoiler button.ouvert{color:#5a6476;border-color:#c9d2df}
@media screen{.page.r.cachee{display:none}.page.r.vue{animation:apparait .45s ease}}
@keyframes apparait{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@media print{.devoiler{display:none}.page.r.cachee{display:flex}}
.coul-rep{position:fixed;top:8px;right:10px;z-index:99;display:flex;align-items:center;gap:5px;font:700 13px/1.2 "Segoe UI",system-ui,sans-serif;color:#284678;background:#fff;border:1px solid #c9d2df;border-radius:8px;padding:4px 8px;box-shadow:0 1px 4px rgba(0,0,0,.12)}
.coul-rep .pas{width:14px;height:14px;border-radius:50%;background:var(--rep,#f37825);border:1px solid rgba(0,0,0,.25)}
.coul-rep select{font:inherit;color:#284678;border:1px solid #284678;border-radius:6px;padding:2px 4px;background:#fff;cursor:pointer}
.coul-rep input[type=color]{width:30px;height:22px;padding:0 2px;border:1px solid #284678;border-radius:6px;background:#fff;cursor:pointer}
.page.r .rep-c{color:var(--rep,#f37825)!important}
.page.r .rep-b{border-color:var(--rep,#f37825)!important}
@media print{.coul-rep{display:none}}
</style>
<script>
document.querySelectorAll(".page.q").forEach(function(q){
  var r=q.nextElementSibling; if(!r||!r.classList.contains("r"))return;
  var niv=(q.querySelector(".lv")||{}).textContent||""; niv=niv.split("·")[0].trim();
  r.classList.add("cachee");
  var d=document.createElement("div"); d.className="devoiler";
  var b=document.createElement("button"); b.type="button";
  var maj=function(){var c=r.classList.contains("cachee");b.textContent=c?"👁 Voir la réponse"+(niv?" — "+niv:""):"Masquer la réponse";b.classList.toggle("ouvert",!c);};
  b.onclick=function(){r.classList.toggle("cachee");r.classList.add("vue");maj();if(!r.classList.contains("cachee"))r.scrollIntoView({behavior:"smooth",block:"start"});};
  maj(); d.appendChild(b); q.after(d);
});
/* Couleur des réponses (même réglage que les cours interactifs, mémorisé sur l'appareil) :
   les textes et traits verts des pages Réponses prennent la couleur choisie. */
(function(){
  var COUL=[["#f37825","Orange charte"],["#c45a12","Orange foncé"],["#284678","Bleu charte"],["#c0392b","Rouge"],["#1e6b3a","Vert foncé"],["#307048","Vert d’origine"],["#1c1c1c","Noir"]];
  var CLE="maths-sciences.couleurReponses";
  var vert=function(c){var m=/rgba?\((\d+), (\d+), (\d+)(, ([\d.]+))?/.exec(c||"");if(!m||m[5]==="0")return false;var r=+m[1],g=+m[2],b=+m[3];return g>r+25&&g>=b;};
  document.querySelectorAll(".page.r").forEach(function(p){
    var cache=p.classList.contains("cachee");if(cache)p.classList.remove("cachee");
    [p].concat([].slice.call(p.querySelectorAll("*"))).forEach(function(e){var cs=getComputedStyle(e);
      if(vert(cs.color))e.classList.add("rep-c");
      if(vert(cs.borderLeftColor)&&parseFloat(cs.borderLeftWidth)>0||vert(cs.borderTopColor)&&parseFloat(cs.borderTopWidth)>0)e.classList.add("rep-b");});
    if(cache)p.classList.add("cachee");
  });
  var lire=function(){try{return localStorage.getItem(CLE)||COUL[0][0];}catch(e){return COUL[0][0];}};
  var appliquer=function(c,memo){
    document.documentElement.style.setProperty("--rep",c);
    if(memo){try{localStorage.setItem(CLE,c);}catch(e){}}
  };
  var lab=document.createElement("label");lab.className="coul-rep";lab.title="Couleur d’affichage des réponses (mémorisée sur cet appareil)";
  var pas=document.createElement("span");pas.className="pas";
  var sel=document.createElement("select");sel.setAttribute("aria-label","Couleur des réponses");
  var pick=document.createElement("input");pick.type="color";pick.setAttribute("aria-label","Autre couleur des réponses");
  COUL.forEach(function(k){var o=document.createElement("option");o.value=k[0];o.textContent=k[1];sel.appendChild(o);});
  var perso=document.createElement("option");perso.value="perso";perso.textContent="Autre couleur…";sel.appendChild(perso);
  var maj=function(c){var connue=COUL.some(function(k){return k[0]===c;});sel.value=connue?c:"perso";pick.value=c;pick.style.display=connue?"none":"";};
  sel.onchange=function(){if(sel.value==="perso"){pick.style.display="";pick.click();return;}appliquer(sel.value,true);maj(sel.value);};
  pick.oninput=function(){appliquer(pick.value,true);};
  pick.onchange=function(){appliquer(pick.value,true);maj(pick.value);};
  lab.appendChild(document.createTextNode("Réponses"));lab.appendChild(pas);lab.appendChild(sel);lab.appendChild(pick);
  document.body.appendChild(lab);
  var c=lire();appliquer(c,false);maj(c);
  window.addEventListener("storage",function(e){if(e.key===CLE&&e.newValue){appliquer(e.newValue,false);maj(e.newValue);}});
})();
<\/script>`;
  const preparerFiche = (html) => /<\/body>/i.test(html) ? html.replace(/<\/body>/i, DEVOILER + "</body>") : html + DEVOILER;

  /* Ajouter ou remplacer un cours à partir d'un fichier HTML autonome */
  function formulaireAjout(liste) {
    return `
      <details class="ajout">
        <summary>Ajouter ou remplacer un cours</summary>
        <form class="ajout-corps" novalidate>
          <label>Fichier HTML du cours<input type="file" name="fichier" accept=".html,.htm,text/html" required></label>
          <label>Titre<input type="text" name="titre" required></label>
          <label>Description<input type="text" name="description"></label>
          <label>Rubrique<select name="categorie"><option value="cours">Cours</option><option value="exercice">Exercice corrigé</option></select></label>
          <div class="ajout-ligne">
            <label>Niveau<input type="text" name="niveau" placeholder="1re Bac Pro, BTS…"></label>
            <label>Icône<input type="text" name="icone" maxlength="4" placeholder="📘"></label>
          </div>
          <label>Identifiant (adresse de la page)<input type="text" name="slug" pattern="[a-z0-9-]+" list="slugs" required></label>
          <datalist id="slugs">${liste.map((c) => `<option value="${esc(c.slug)}">${esc(c.titre)}</option>`).join("")}</datalist>
          <p class="aide">Un identifiant déjà utilisé remplace le cours existant.</p>
          <button type="submit" class="bouton">Enregistrer</button>
          <p class="erreur" role="alert"></p>
        </form>
      </details>`;
  }
  function brancherAjout(zone) {
    const f = zone.querySelector(".ajout form");
    if (!f) return;
    let slugManuel = false;
    f.slug.addEventListener("input", () => { slugManuel = true; });
    f.titre.addEventListener("input", () => { if (!slugManuel) f.slug.value = slugDe(f.titre.value); });
    f.fichier.addEventListener("change", async () => {
      const fic = f.fichier.files[0]; if (!fic) return;
      const t = (await fic.text()).match(/<title>([^<]*)<\/title>/i);
      if (t && !f.titre.value) { f.titre.value = t[1].trim(); if (!slugManuel) f.slug.value = slugDe(t[1]); }
    });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = f.querySelector(".erreur"), btn = f.querySelector("button");
      err.textContent = "";
      const fic = f.fichier.files[0], slug = f.slug.value.trim();
      if (!fic) { err.textContent = "Choisis un fichier HTML."; return; }
      if (!f.titre.value.trim()) { err.textContent = "Donne un titre."; return; }
      if (!/^[a-z0-9-]+$/.test(slug)) { err.textContent = "Identifiant : lettres minuscules, chiffres et tirets seulement."; return; }
      btn.disabled = true; btn.textContent = "Enregistrement…";
      const { error } = await sb.from("cours_pages").upsert({
        slug, titre: f.titre.value.trim(), description: f.description.value.trim(),
        niveau: f.niveau.value.trim(), icone: f.icone.value.trim(), categorie: f.categorie.value, html: await fic.text(),
        maj_le: new Date().toISOString()
      });
      btn.disabled = false; btn.textContent = "Enregistrer";
      if (error) { err.textContent = "Échec : " + error.message; return; }
      window.coursListe();
    });
  }

  /* ---------- Page cours/voir.html : affichage d'un cours ---------- */
  window.coursVoir = async function () {
    const zone = document.getElementById("lecteur"), titre = document.getElementById("titre-cours");
    const slug = decodeURIComponent(location.hash.slice(1));
    if (!slug) { location.href = "index.html"; return; }
    const s = await sessionActive();
    if (!s) { document.body.classList.remove("plein"); return connexion(zone, () => location.reload()); }
    document.getElementById("deco").hidden = false;
    document.getElementById("deco").onclick = deconnexion;
    let data, error;
    if (/^culture-\d+$/.test(slug)) {
      const r = await sb.from("culture_fiches").select("titre,date_fiche,html_gz").eq("id", Number(slug.slice(8))).maybeSingle();
      error = r.error;
      if (r.data) {
        try {
          data = { titre: "Culture sciences — " + r.data.titre, html: preparerFiche(await degzip(r.data.html_gz)) };
        } catch (e) { error = { message: "fiche illisible (" + e.message + ")" }; }
      }
    } else {
      ({ data, error } = await sb.from("cours_pages").select("titre,html").eq("slug", slug).maybeSingle());
    }
    if (error || !data) {
      document.body.classList.remove("plein");
      zone.innerHTML = `<div class="vide">${error ? "Erreur : " + esc(error.message) : "Ce cours n'existe pas ou n'est pas accessible avec ce compte."}<br><a href="index.html">Retour à la liste des cours</a></div>`;
      return;
    }
    titre.textContent = data.titre;
    document.title = data.titre + " — Cours";
    const url = URL.createObjectURL(new Blob([data.html], { type: "text/html;charset=utf-8" }));
    zone.innerHTML = `<iframe title="${esc(data.titre)}" src="${url}" allow="fullscreen"></iframe>`;
    /* Bouton Imprimer (fiches Culture sciences : A4 paysage, 6 pages) */
    const imp = document.getElementById("imprimer");
    if (imp && slug.startsWith("culture-")) {
      imp.hidden = false;
      imp.onclick = () => zone.querySelector("iframe").contentWindow.print();
    }
  };
  window.addEventListener("hashchange", () => { if (document.getElementById("lecteur")) location.reload(); });
})();
