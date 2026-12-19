/*
  Fiches apprentis (page cours/fiches.html, réservée au professeur).
  Le professeur colle son listing ; la page donne à chaque apprenti un code (ex. BTS1P2-07KX) et
  imprime une fiche nominative avec un QR code qui ouvre missions/index.html?code=…
  Les NOMS ne quittent jamais ce navigateur : ils sont gardés dans le localStorage de cet ordinateur
  (clé maths-sciences.fiches) et peuvent être exportés / importés en CSV. Seul le code part en ligne,
  quand l'apprenti envoie une mission. Le tableau des résultats affiche les noms à partir de cette liste locale.
*/
(function () {
  const CLE = "maths-sciences.fiches";
  const LETTRES = "ABCDEFGHJKLMNPQRSTUVWXYZ"; /* sans I ni O, faciles à confondre avec 1 et 0 */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lireTout = () => { try { return JSON.parse(localStorage.getItem(CLE) || "{}"); } catch (e) { return {}; } };
  const ecrireTout = (o) => localStorage.setItem(CLE, JSON.stringify(o));
  const propre = (s) => String(s || "").toUpperCase().normalize("NFD").replace(/[^A-Z0-9]/g, "");
  const lien = (code) => new URL("../missions/index.html?code=" + encodeURIComponent(code), location.href).href;
  const adresseCourte = () => new URL("../missions/", location.href).href.replace(/^https?:\/\//, "");

  /* Une ligne du listing → un nom. Accepte « NOM Prénom », « NOM;Prénom », « NOM<tab>Prénom » (copie de tableur). */
  const nomsDe = (texte) => texte.split(/\r?\n/).map((l) => l.split(/\t|;/).map((x) => x.trim()).filter(Boolean).slice(0, 2).join(" "))
    .map((l) => l.replace(/\s+/g, " ").trim()).filter((l) => l && !/^(nom|noms|élève|eleve|apprenti)s?( pr[ée]nom)?$/i.test(l));

  function nouveauCode(groupe, n, pris) {
    let c;
    do { c = groupe + "-" + String(n).padStart(2, "0") + LETTRES[Math.floor(Math.random() * 24)] + LETTRES[Math.floor(Math.random() * 24)]; } while (pris.has(c));
    pris.add(c); return c;
  }

  window.fichesApprentis = function (deconnexion) {
    const zone = document.getElementById("content");
    let groupeVu = Object.keys(lireTout()).sort().pop() || "";

    function afficher() {
      const tout = lireTout(), groupes = Object.keys(tout).sort(), g = tout[groupeVu];
      zone.innerHTML = `
        <div class="barre-compte"><span>🔓 Connecté</span><a class="bouton discret" href="pilotage.html">🎛️ Pilotage des missions</a><a class="bouton discret" href="missions.html">📊 Résultats des missions</a><button type="button" class="bouton discret" id="deco">Se déconnecter</button></div>
        <div class="note-locale">🔒 <b>Les noms restent sur cet ordinateur.</b> Ils sont enregistrés dans ce navigateur seulement, jamais sur Internet. En ligne, seul le code circule.
          Pense à <b>exporter</b> chaque liste (fichier CSV) pour la garder, ou pour l'utiliser sur un autre ordinateur.</div>

        <section class="section">
          <h2>Créer ou compléter une liste</h2>
          <form id="f-liste" class="ajout-corps carte-f" novalidate>
            <div class="ajout-ligne2">
              <label>Classe<input name="classe" placeholder="BTS1" maxlength="6" required value="${esc(g ? g.classe : "")}"></label>
              <label>Période<input name="periode" placeholder="P2" maxlength="3" value="${esc(g ? g.periode : "")}"></label>
            </div>
            <p class="aide">Nouvelle période = nouveaux codes (ex. P1, P2, P3). Garde la même classe et la même période pour ajouter des noms : les codes déjà donnés ne changent pas.</p>
            <label>Listing (un apprenti par ligne, ou copié depuis un tableur : NOM et Prénom)<textarea name="listing" rows="8" placeholder="DUPONT Marie&#10;MARTIN Lucas&#10;…"></textarea></label>
            <button type="submit" class="bouton">Créer les codes</button>
            <p class="erreur" role="alert"></p>
          </form>
        </section>

        <section class="section">
          <h2>Listes sur cet ordinateur <span class="compte">${groupes.length}</span></h2>
          <div class="outils">
            ${groupes.length ? `<label>Liste <select id="groupe">${groupes.map((k) => `<option value="${esc(k)}">${esc(tout[k].classe)}${tout[k].periode ? " · " + esc(tout[k].periode) : ""} (${tout[k].eleves.length})</option>`).join("")}</select></label>` : ""}
            <label class="bouton discret fichier">⬆ Importer un CSV<input type="file" id="importer" accept=".csv,text/csv"></label>
          </div>
          ${g ? `
          <div class="outils">
            <button type="button" class="bouton" id="imprimer">🖨️ Imprimer les ${g.eleves.length} fiches</button>
            <button type="button" class="bouton discret" id="exporter">⬇ Exporter (CSV)</button>
            <button type="button" class="bouton discret" id="supprimer">🗑 Supprimer cette liste</button>
          </div>
          <div class="tableau-defile"><table class="resultats">
            <thead><tr><th>N°</th><th>Nom</th><th>Code</th><th></th></tr></thead>
            <tbody>${g.eleves.map((e, k) => `<tr><td>${k + 1}</td><td>${esc(e.nom)}</td><td><b>${esc(e.code)}</b></td>
              <td><button type="button" class="suppr" data-k="${k}" title="Retirer cet apprenti de la liste">🗑</button></td></tr>`).join("")}</tbody>
          </table></div>
          <h3 class="sous-titre exo">Aperçu d'une fiche</h3>` : `<div class="vide">Aucune liste pour le moment. Colle ton listing ci-dessus, ou importe un CSV exporté auparavant.</div>`}
        </section>`;
      document.getElementById("deco").onclick = deconnexion;
      const sel = document.getElementById("groupe");
      if (sel) { sel.value = groupeVu; sel.onchange = () => { groupeVu = sel.value; afficher(); }; }
      document.getElementById("f-liste").addEventListener("submit", creer);
      document.getElementById("importer").addEventListener("change", importer);
      if (g) {
        document.getElementById("imprimer").onclick = () => { planche(g); window.print(); };
        document.getElementById("exporter").onclick = () => exporter(g);
        document.getElementById("supprimer").onclick = () => {
          if (!confirm(`Supprimer la liste ${g.classe} ${g.periode} de cet ordinateur ? (Exporte-la d'abord si tu veux la garder.)`)) return;
          const t = lireTout(); delete t[groupeVu]; ecrireTout(t); groupeVu = Object.keys(t).sort().pop() || ""; afficher();
        };
        zone.querySelectorAll(".resultats .suppr").forEach((b) => b.onclick = () => {
          const t = lireTout(), e = t[groupeVu].eleves[Number(b.dataset.k)];
          if (!confirm(`Retirer ${e.nom} (${e.code}) de la liste ?`)) return;
          t[groupeVu].eleves.splice(Number(b.dataset.k), 1); ecrireTout(t); afficher();
        });
        planche(g, true);
      } else document.getElementById("planche").innerHTML = "";
    }

    function creer(ev) {
      ev.preventDefault();
      const f = ev.target, err = f.querySelector(".erreur");
      const classe = propre(f.classe.value), periode = propre(f.periode.value), groupe = classe + periode;
      if (!classe) { err.textContent = "Indique la classe (ex. BTS1)."; return; }
      if (groupe.length > 8) { err.textContent = "Classe + période : 8 caractères au plus (ex. BTS1 et P2)."; return; }
      const noms = nomsDe(f.listing.value);
      if (!noms.length) { err.textContent = "Colle au moins un nom dans le listing."; return; }
      const t = lireTout(), g = t[groupe] || { classe, periode, cree: new Date().toISOString(), eleves: [] };
      const pris = new Set(g.eleves.map((e) => e.code)), connus = new Set(g.eleves.map((e) => e.nom.toLowerCase()));
      let n = g.eleves.reduce((m, e) => Math.max(m, parseInt(e.code.split("-")[1], 10) || 0), 0), ajout = 0;
      noms.forEach((nom) => { if (connus.has(nom.toLowerCase())) return; connus.add(nom.toLowerCase()); g.eleves.push({ nom, code: nouveauCode(groupe, ++n, pris) }); ajout++; });
      if (n > 99) { err.textContent = "99 apprentis au plus par liste."; return; }
      t[groupe] = g; ecrireTout(t); groupeVu = groupe; afficher();
      if (!ajout) zone.querySelector("#f-liste .erreur").textContent = "Ces noms sont déjà dans la liste : rien n'a changé.";
    }

    function exporter(g) {
      const lignes = [["nom", "code", "classe", "periode"], ...g.eleves.map((e) => [e.nom, e.code, g.classe, g.periode])];
      const csv = "\ufeff" + lignes.map((l) => l.map((x) => /[;"\n]/.test(x) ? `"${String(x).replace(/"/g, '""')}"` : x).join(";")).join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      a.download = `codes-${g.classe}${g.periode ? "-" + g.periode : ""}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
    }

    async function importer(ev) {
      const fic = ev.target.files[0]; if (!fic) return;
      const lignes = (await fic.text()).replace(/^\ufeff/, "").split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(";").map((x) => x.replace(/^"|"$/g, "").replace(/""/g, '"').trim()));
      const t = lireTout(); let n = 0;
      lignes.forEach(([nom, code, classe, periode]) => {
        if (!nom || !/^[A-Z0-9]{1,8}-[A-Z0-9]{1,6}$/.test(code || "")) return; /* saute l'en-tête et les lignes invalides */
        const groupe = code.split("-")[0];
        const g = t[groupe] || (t[groupe] = { classe: classe || groupe, periode: periode || "", cree: new Date().toISOString(), eleves: [] });
        if (!g.eleves.some((e) => e.code === code)) { g.eleves.push({ nom, code }); n++; }
        groupeVu = groupe;
      });
      ecrireTout(t); afficher();
      alert(n ? `${n} apprenti(s) importé(s).` : "Aucune ligne valide dans ce fichier (colonnes attendues : nom;code;classe;periode).");
    }

    /* Fiches à imprimer : 4 par page A4. En aperçu, une seule. */
    function planche(g, apercu) {
      const site = adresseCourte();
      const fiche = (e) => {
        const qr = qrcode(0, "M"); qr.addData(lien(e.code)); qr.make();
        return `<div class="fiche">
          <div class="fiche-tete">Mathématiques · Missions à distance</div>
          <div class="fiche-nom">${esc(e.nom)}</div>
          <div class="fiche-classe">${esc(g.classe)}${g.periode ? " · période " + esc(g.periode) : ""}</div>
          <div class="fiche-qr">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true, alt: "QR code de " + e.code })}</div>
          <div class="fiche-code">${esc(e.code)}</div>
          <div class="fiche-url">${esc(site.replace(/\/$/, ""))}</div>
          <ol class="fiche-mode">
            <li><b>Téléphone :</b> flashe le QR code avec l'appareil photo.</li>
            <li><b>Ordinateur :</b> tape l'adresse ci-dessus, puis ton code.</li>
          </ol>
          <div class="fiche-pied">Garde cette fiche jusqu'à la fin de la période. Ton code est personnel.</div>
        </div>`;
      };
      document.getElementById("planche").innerHTML = (apercu ? g.eleves.slice(0, 1) : g.eleves).map(fiche).join("");
      document.getElementById("planche").classList.toggle("apercu", !!apercu);
    }
    window.addEventListener("afterprint", () => { const t = lireTout(); if (t[groupeVu]) planche(t[groupeVu], true); });
    afficher();
  };
})();
