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

  /* Client Supabase connecté, pour les autres pages réservées (pilotage des missions) */
  window.coursClient = sb;

  /* Page réservée sans base de données (ex. fiches apprentis) : demande seulement la connexion */
  window.coursProtege = async function (zone, suite) {
    if (!(await sessionActive())) return connexion(zone, () => window.coursProtege(zone, suite));
    suite(deconnexion);
  };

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
        <a class="bouton discret" href="pilotage.html">🎛️ Pilotage des missions</a>
        <a class="bouton discret" href="missions.html">📊 Résultats des missions</a>
        <a class="bouton discret" href="rapport.html">📈 Rapports par apprenti</a>
        <a class="bouton discret" href="fiches.html">🪪 Fiches apprentis</a>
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
.coul-barre{position:sticky;top:0;z-index:99;display:flex;justify-content:flex-end;padding:6px 10px;pointer-events:none}
.coul-rep{pointer-events:auto;display:flex;align-items:center;gap:5px;font:700 13px/1.2 "Segoe UI",system-ui,sans-serif;color:#284678;background:#fff;border:1px solid #c9d2df;border-radius:8px;padding:4px 8px;box-shadow:0 1px 4px rgba(0,0,0,.12)}
.coul-rep .pas{width:14px;height:14px;border-radius:50%;background:var(--rep,#f37825);border:1px solid rgba(0,0,0,.25)}
.coul-rep select{font:inherit;color:#284678;border:1px solid #284678;border-radius:6px;padding:2px 4px;background:#fff;cursor:pointer}
.coul-rep input[type=color]{width:30px;height:22px;padding:0 2px;border:1px solid #284678;border-radius:6px;background:#fff;cursor:pointer}
html:not(.rep-niveau) .page.r{--c:var(--rep,#f37825)}
@media print{.coul-barre{display:none}}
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
   sur les pages Réponses, la couleur du niveau (titres, traits, tableaux) devient la couleur choisie.
   « Couleurs du niveau » garde le violet / bleu / vert d'origine. */
(function(){
  var COUL=[["#f37825","Orange charte"],["#c45a12","Orange foncé"],["#284678","Bleu charte"],["#c0392b","Rouge"],["#1e6b3a","Vert foncé"],["#1c1c1c","Noir"]];
  var CLE="maths-sciences.couleurReponses",CLE_NIV="maths-sciences.culture.couleursNiveau";
  var get=function(k){try{return localStorage.getItem(k);}catch(e){return null;}};
  var set=function(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}};
  var lire=function(){return get(CLE_NIV)==="1"?"niveau":(get(CLE)||COUL[0][0]);};
  var appliquer=function(c,memo){
    var niv=c==="niveau";document.documentElement.classList.toggle("rep-niveau",niv);
    if(!niv)document.documentElement.style.setProperty("--rep",c);
    if(memo){set(CLE_NIV,niv?"1":null);if(!niv)set(CLE,c);}
  };
  var lab=document.createElement("label");lab.className="coul-rep";lab.title="Couleur des pages Réponses (mémorisée sur cet appareil)";
  var pas=document.createElement("span");pas.className="pas";
  var sel=document.createElement("select");sel.setAttribute("aria-label","Couleur des réponses");
  var pick=document.createElement("input");pick.type="color";pick.setAttribute("aria-label","Autre couleur des réponses");
  COUL.concat([["niveau","Couleurs du niveau"]]).forEach(function(k){var o=document.createElement("option");o.value=k[0];o.textContent=k[1];sel.appendChild(o);});
  var perso=document.createElement("option");perso.value="perso";perso.textContent="Autre couleur…";sel.appendChild(perso);
  var maj=function(c){var connue=c==="niveau"||COUL.some(function(k){return k[0]===c;});sel.value=connue?c:"perso";if(c!=="niveau")pick.value=c;pick.style.display=connue?"none":"";pas.style.display=c==="niveau"?"none":"";};
  sel.onchange=function(){if(sel.value==="perso"){pick.style.display="";pick.click();return;}appliquer(sel.value,true);maj(sel.value);};
  pick.oninput=function(){appliquer(pick.value,true);};
  pick.onchange=function(){appliquer(pick.value,true);maj(pick.value);};
  lab.appendChild(document.createTextNode("Réponses"));lab.appendChild(pas);lab.appendChild(sel);lab.appendChild(pick);
  var bar=document.createElement("div");bar.className="coul-barre";bar.appendChild(lab);
  document.body.insertBefore(bar,document.body.firstChild);
  var c=lire();appliquer(c,false);maj(c);
  window.addEventListener("storage",function(e){if(e.key===CLE||e.key===CLE_NIV){var v=lire();appliquer(v,false);maj(v);}});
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

  /* ---------- Page cours/missions.html : résultats des missions à distance ----------
     Table missions_resultats : les apprentis ajoutent une ligne à la fin d'une mission (clé publique,
     ajout seul) ; seuls les comptes autorisés aux cours lisent et suppriment. */
  window.missionsResultats = async function () {
    const zone = document.getElementById("content");
    const s = await sessionActive();
    if (!s) return connexion(zone, window.missionsResultats);
    zone.innerHTML = `<p class="chargement">Chargement des résultats…</p>`;
    const { data, error } = await sb.from("missions_resultats").select("*").order("envoye_le", { ascending: false }).limit(2000);
    const barre = `
      <div class="barre-compte">
        <span>🔓 Connecté</span>
        <button type="button" class="bouton discret" id="actualiser">↻ Actualiser</button>
        <a class="bouton discret" href="pilotage.html">🎛️ Pilotage</a>
        <a class="bouton discret" href="rapport.html">📈 Rapports</a>
        <a class="bouton discret" href="fiches.html">🪪 Fiches apprentis</a>
        <button type="button" class="bouton discret" id="deco">Se déconnecter</button>
      </div>`;
    if (error) { zone.innerHTML = barre + `<div class="vide">Impossible de lire les résultats (${esc(error.message)}).</div>`; brancher(); return; }
    if (!data.length) { zone.innerHTML = barre + `<div class="vide">Aucun résultat pour le moment.<br>Les résultats apparaissent ici dès qu'un apprenti appuie sur « Envoyer à mon professeur ».</div>`; brancher(); return; }

    const missions = [...new Set(data.map((r) => r.mission))];
    const classeDe = (code) => code.split("-")[0];
    const etatF = { mission: new URLSearchParams(location.search).get("mission") || missions[0], classe: (new URLSearchParams(location.search).get("classe") || "").toUpperCase(), derniers: true };
    if (!missions.includes(etatF.mission)) etatF.mission = missions[0];
    /* Noms : seulement ceux des fiches enregistrées sur cet ordinateur (jamais en ligne) */
    const NOMS = {};
    try { Object.values(JSON.parse(localStorage.getItem("maths-sciences.fiches") || "{}")).forEach((g) => (g.eleves || []).forEach((e) => { NOMS[e.code] = e.nom; })); } catch (e) {}
    const RESS = { "facile": "😀 facile", "hesite": "🤔 hésité", "pas-compris": "😕 pas compris" };
    const libQ = (d) => d.t || d.q.replace(/-/g, " ");
    /* Titre d'une mission : celui du catalogue (fichier ../missions/<slug>.html), sinon son identifiant */
    const titreM = (slug) => {
      const e = Object.values(window.CATALOGUE || {}).flatMap((r) => r.elements || []).find((x) => String(x.fichier).endsWith("missions/" + slug + ".html"));
      return e ? e.titre : slug;
    };
    const duree = (sec) => sec == null ? "" : sec < 60 ? sec + " s" : Math.floor(sec / 60) + " min" + (sec % 60 && sec < 600 ? " " + String(sec % 60).padStart(2, "0") : "");
    const date = (d) => new Date(d).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

    zone.innerHTML = barre + `
      <div class="filtres">
        <label>Mission <select id="f-mission">${missions.map((m) => `<option value="${esc(m)}">${esc(titreM(m))}</option>`).join("")}</select></label>
        <label>Classe <select id="f-classe"></select></label>
        <label class="case"><input type="checkbox" id="f-derniers" checked> Dernier envoi de chaque apprenti seulement</label>
      </div>
      <div id="vue"></div>`;
    brancher();
    const selM = document.getElementById("f-mission"), selC = document.getElementById("f-classe"), chk = document.getElementById("f-derniers");
    selM.value = etatF.mission;
    const majClasses = () => {
      const cl = [...new Set(data.filter((r) => r.mission === etatF.mission).map((r) => classeDe(r.code)))].sort();
      if (!cl.includes(etatF.classe)) etatF.classe = "";
      selC.innerHTML = `<option value="">Toutes</option>` + cl.map((c) => `<option>${esc(c)}</option>`).join("");
      selC.value = etatF.classe;
    };
    selM.onchange = () => { etatF.mission = selM.value; majClasses(); afficher(); };
    selC.onchange = () => { etatF.classe = selC.value; afficher(); };
    chk.onchange = () => { etatF.derniers = chk.checked; afficher(); };
    majClasses(); afficher();

    function afficher() {
      let lignes = data.filter((r) => r.mission === etatF.mission && (!etatF.classe || classeDe(r.code) === etatF.classe));
      const nbEnvois = lignes.length;
      if (etatF.derniers) { const vu = new Set(); lignes = lignes.filter((r) => !vu.has(r.code) && vu.add(r.code)); }
      lignes.sort((a, b) => a.code.localeCompare(b.code, "fr", { numeric: true }) || b.envoye_le.localeCompare(a.envoye_le));
      const moy = lignes.length ? lignes.reduce((t, r) => t + r.score / r.total, 0) / lignes.length : 0;
      /* Questions qui bloquent : part des apprentis qui ne l'ont pas réussie */
      const qs = {};
      lignes.forEach((r) => (r.detail || []).forEach((d) => { const q = qs[d.q] || (qs[d.q] = { n: 0, ko: 0, ind: 0, h: 0, s: 0, t: libQ(d) }); q.n++; q.s += d.s || 0; if (d.h) q.h++; if (!d.ok) q.ko++; if (d.i) q.ind++; }));
      const blocages = Object.entries(qs).map(([id, q]) => ({ id, ...q }));
      const ress = lignes.reduce((t, r) => { if (r.ressenti) t[r.ressenti] = (t[r.ressenti] || 0) + 1; return t; }, {});
      document.getElementById("vue").innerHTML = `
        <div class="synthese">
          <div><b>${lignes.length}</b> apprenti${lignes.length > 1 ? "s" : ""}<small>${nbEnvois} envoi${nbEnvois > 1 ? "s" : ""}</small></div>
          <div><b>${Math.round(moy * 100)} %</b> de réussite<small>moyenne</small></div>
          <div><b>${ress["pas-compris"] || 0}</b> « pas compris »<small>${ress["hesite"] || 0} hésité · ${ress["facile"] || 0} facile</small></div>
        </div>
        <h3 class="sous-titre exo">Question par question</h3>
        <div class="blocages">${blocages.map((q) => `
          <div class="blocage"><span>${esc(q.t)}</span>
            <span class="jauge" title="${q.n - q.ko} réussite(s) sur ${q.n}"><i style="width:${Math.round(((q.n - q.ko) / q.n) * 100)}%"></i></span>
            <small>${q.n - q.ko}/${q.n} réussi · ${q.ind} indice${q.ind > 1 ? "s" : ""}${q.s ? " · " + duree(Math.round(q.s / q.n)) + " en moy." : ""}${q.h ? " · " + q.h + " ⏱" : ""}</small></div>`).join("")}
        </div>
        <h3 class="sous-titre exo">Apprenti par apprenti</h3>
        <div class="tableau-defile"><table class="resultats">
          <thead><tr><th>Code</th><th>Envoyé</th><th>Score</th><th title="Questions réussies du premier coup">1er coup</th><th>Indices</th><th title="Nouveaux essais avec d'autres nombres">Essais +</th><th>Ressenti</th><th>Durée</th><th>Questions</th><th></th></tr></thead>
          <tbody>${lignes.map((r) => `
            <tr>
              <td><a href="rapport.html?code=${encodeURIComponent(r.code)}" title="Rapport de l'apprenti"><b>${esc(r.code)}</b></a>${NOMS[r.code] ? `<br><small>${esc(NOMS[r.code])}</small>` : ""}</td><td>${date(r.envoye_le)}</td>
              <td class="${r.score / r.total >= 0.75 ? "bien" : r.score / r.total < 0.5 ? "mal" : ""}"><b>${r.score}/${r.total}</b></td>
              <td>${r.premier_coup}</td><td>${r.indices}</td><td>${r.essais_sup}</td>
              <td>${esc(RESS[r.ressenti] || "")}</td><td${r.duree_s != null && r.duree_s < 25 * r.total ? ` class="rapide" title="Très rapide pour ${r.total} questions : à vérifier en classe"` : ""}>${duree(r.duree_s)}${r.duree_s != null && r.duree_s < 25 * r.total ? " ⚠" : ""}</td>
              <td class="pastilles">${(r.detail || []).map((d) => `<span class="${d.ok ? "ok" : "ko"}" title="${esc(libQ(d))} : ${d.ok ? "réussie" : "ratée"}, ${d.e} essai(s)${d.i ? ", indice" : ""}${d.h ? ", temps écoulé" : ""}${d.s != null ? ", " + duree(d.s) : ""}">${d.ok ? "✓" : d.h ? "⏱" : "✗"}</span>`).join("")}</td>
              <td><button type="button" class="suppr" data-id="${r.id}" title="Supprimer cette ligne (par exemple un essai de test)">🗑</button></td>
            </tr>${r.justification ? `<tr class="justif"><td colspan="10">✍️ ${esc(r.justification)}</td></tr>` : ""}`).join("")}
          </tbody></table></div>`;
      document.querySelectorAll(".resultats .suppr").forEach((b) => b.onclick = async () => {
        if (!confirm("Supprimer définitivement cette ligne de résultats ?")) return;
        b.disabled = true;
        const { error } = await sb.from("missions_resultats").delete().eq("id", Number(b.dataset.id));
        if (error) { b.disabled = false; alert("Suppression impossible : " + error.message); return; }
        const i = data.findIndex((r) => r.id === Number(b.dataset.id)); if (i >= 0) data.splice(i, 1);
        afficher();
      });
    }
    function brancher() {
      document.getElementById("deco").onclick = deconnexion;
      const a = document.getElementById("actualiser"); if (a) a.onclick = window.missionsResultats;
    }
  };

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
