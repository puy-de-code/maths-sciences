/*
  Rapports par apprenti (page cours/rapport.html, réservée au professeur).
  - Sans paramètre : choix d'une classe (groupe = début du code, ex. BTS1P2), tableau de tous ses apprentis.
  - ?code=BTS1P2-07KX : rapport d'un apprenti (résumé, mission par mission, par notion, alertes).
  Sources : missions_resultats (envois), missions_planning (missions données et dates limites),
  liste des fiches gardée sur cet ordinateur pour les noms (jamais en ligne).
*/
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const auj = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const duree = (s) => s == null ? "—" : s < 60 ? s + " s" : s < 3600 ? Math.floor(s / 60) + " min" + (s % 60 && s < 600 ? " " + String(s % 60).padStart(2, "0") : "") : Math.floor(s / 3600) + " h " + String(Math.round((s % 3600) / 60)).padStart(2, "0");
  const dateFr = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit" });
  const pct = (x) => Math.round(x * 100) + " %";
  const RESS = { "facile": "😀 facile", "hesite": "🤔 hésité", "pas-compris": "😕 pas compris" };
  const listes = () => { try { return JSON.parse(localStorage.getItem("maths-sciences.fiches") || "{}"); } catch (e) { return {}; } };
  const missionsCat = () => window.activitesSite().filter((a) => a.type === "mission");
  const titreM = (slug) => (missionsCat().find((m) => m.cle === slug) || { titre: slug }).titre;
  const groupeDe = (code) => code.split("-")[0];

  /* ---------- Calculs ---------- */
  function bilan(code, envois, planning) {
    const mes = envois.filter((r) => r.code === code);
    const cat = new Set(missionsCat().map((m) => m.cle));
    const donnees = planning.filter((p) => p.groupe === groupeDe(code) && cat.has(p.mission));
    const slugs = [...new Set([...donnees.map((p) => p.mission), ...mes.map((r) => r.mission)])];
    const lignes = slugs.map((slug) => {
      const p = donnees.find((x) => x.mission === slug) || null;
      const tous = mes.filter((r) => r.mission === slug).sort((a, b) => b.envoye_le.localeCompare(a.envoye_le));
      const d = tous[0] || null;
      const retard = d && p && p.limite && d.envoye_le.slice(0, 10) > p.limite;
      const statut = d ? (retard ? "retard" : "faite") : p && p.limite && p.limite < auj() ? "non-faite" : p && p.active ? "a-faire" : "fermee";
      return { slug, titre: titreM(slug), p, d, tous, statut, temps: tous.reduce((t, r) => t + (r.duree_s || 0), 0) };
    }).sort((a, b) => ((a.p && a.p.limite) || "").localeCompare((b.p && b.p.limite) || ""));
    const faites = lignes.filter((l) => l.d);
    const derniers = faites.map((l) => l.d);
    const moy = derniers.length ? derniers.reduce((t, r) => t + r.score / r.total, 0) / derniers.length : null;
    const tempsTotal = mes.reduce((t, r) => t + (r.duree_s || 0), 0);
    const indices = derniers.reduce((t, r) => t + (r.indices || 0), 0);
    const ressCompte = {}; derniers.forEach((r) => { if (r.ressenti) ressCompte[r.ressenti] = (ressCompte[r.ressenti] || 0) + 1; });
    const ress = Object.entries(ressCompte).sort((a, b) => b[1] - a[1])[0];
    /* Par notion (questions des derniers envois) */
    const notions = {};
    derniers.forEach((r) => (r.detail || []).forEach((q) => {
      const n = notions[q.t || q.q] || (notions[q.t || q.q] = { n: 0, ok: 0, s: 0, i: 0, h: 0, mission: r.mission });
      n.n++; if (q.ok) n.ok++; n.s += q.s || 0; if (q.i) n.i++; if (q.h) n.h++;
    }));
    /* Alertes */
    const alertes = [];
    derniers.filter((r) => r.duree_s != null && r.duree_s < 25 * r.total).forEach((r) => alertes.push(`⚠ « ${titreM(r.mission)} » faite en ${duree(r.duree_s)} : très rapide, à vérifier en classe.`));
    derniers.filter((r) => r.indices >= Math.ceil(r.total / 2)).forEach((r) => alertes.push(`💡 ${r.indices} indices sur ${r.total} questions dans « ${titreM(r.mission)} ».`));
    const pc = derniers.filter((r) => r.ressenti === "pas-compris").length;
    if (pc) alertes.push(`😕 « Je n'ai pas compris » sur ${pc} mission${pc > 1 ? "s" : ""}.`);
    const nf = lignes.filter((l) => l.statut === "non-faite").length, nr = lignes.filter((l) => l.statut === "retard").length;
    if (nf) alertes.push(`✗ ${nf} mission${nf > 1 ? "s" : ""} non rendue${nf > 1 ? "s" : ""} après la date limite.`);
    if (nr) alertes.push(`⏰ ${nr} mission${nr > 1 ? "s" : ""} rendue${nr > 1 ? "s" : ""} en retard.`);
    const ratees = Object.entries(notions).filter(([, n]) => n.ok === 0).map(([t]) => t);
    if (ratees.length) alertes.push(`📌 Notion${ratees.length > 1 ? "s" : ""} non réussie${ratees.length > 1 ? "s" : ""} : ${ratees.join(" ; ")}.`);
    return { code, lignes, donnees: lignes.filter((l) => l.p).length, faites: faites.length, retard: nr, nonFaites: nf, moy, tempsTotal, indices, ress: ress ? ress[0] : null, notions, alertes, envois: mes.length };
  }

  const STATUT = { "faite": ["✓ faite", "ok"], "retard": ["⏰ en retard", "moyen"], "non-faite": ["✗ non faite", "ko"], "a-faire": ["à faire", ""], "fermee": ["fermée", ""] };

  function telecharger(nom, lignes) {
    const csv = "\ufeff" + lignes.map((l) => l.map((x) => { const v = String(x ?? ""); return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = nom;
    document.body.appendChild(a); a.click(); a.remove();
  }

  window.rapportsApprentis = async function (deconnexion) {
    const sb = window.coursClient, zone = document.getElementById("content");
    const q = new URLSearchParams(location.search), code = (q.get("code") || "").toUpperCase();
    zone.innerHTML = `<p class="chargement">Chargement…</p>`;
    const [rs, pl] = await Promise.all([
      sb.from("missions_resultats").select("*").order("envoye_le", { ascending: false }).limit(10000),
      sb.from("missions_planning").select("*")
    ]);
    const barre = `<div class="barre-compte noprint"><span>🔓 Connecté</span>
      <a class="bouton discret" href="pilotage.html">🎛️ Pilotage</a><a class="bouton discret" href="missions.html">📊 Résultats</a>
      <button type="button" class="bouton discret" id="deco">Se déconnecter</button></div>`;
    if (rs.error || pl.error) { zone.innerHTML = barre + `<div class="vide">Lecture impossible (${esc((rs.error || pl.error).message)}).</div>`; document.getElementById("deco").onclick = deconnexion; return; }
    const envois = rs.data, planning = pl.data, L = listes();
    const nomDe = (c) => { for (const g of Object.values(L)) { const e = (g.eleves || []).find((x) => x.code === c); if (e) return e.nom; } return ""; };

    if (code) return unApprenti();
    return classe();

    /* ---------- Vue classe ---------- */
    function classe() {
      const groupes = [...new Set([...Object.keys(L), ...envois.map((r) => groupeDe(r.code)), ...planning.map((p) => p.groupe)])].sort();
      let g = (q.get("classe") || "").toUpperCase(); if (!groupes.includes(g)) g = groupes[0] || "";
      const codes = [...new Set([...((L[g] && L[g].eleves) || []).map((e) => e.code), ...envois.filter((r) => groupeDe(r.code) === g).map((r) => r.code)])];
      const bs = codes.map((c) => ({ ...bilan(c, envois, planning), nom: nomDe(c) }))
        .sort((a, b) => (a.nom || a.code).localeCompare(b.nom || b.code, "fr"));
      zone.innerHTML = barre + `
        <div class="filtres noprint">
          <label>Classe <select id="f-g">${groupes.map((x) => `<option${x === g ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label>
          <button type="button" class="bouton discret" id="csv">⬇ Exporter la classe (CSV)</button>
          <button type="button" class="bouton discret" id="imp">🖨️ Imprimer</button>
        </div>
        ${!bs.length ? `<div class="vide">Aucun apprenti pour cette classe.</div>` : `
        <div class="tableau-defile"><table class="resultats">
          <thead><tr><th>Apprenti</th><th>Missions faites</th><th>En retard</th><th>Non faites</th><th>Réussite moy.</th><th>Temps total</th><th>Indices</th><th>Ressenti</th><th>Alertes</th></tr></thead>
          <tbody>${bs.map((b) => `<tr>
            <td><a href="rapport.html?code=${encodeURIComponent(b.code)}"><b>${esc(b.nom || b.code)}</b></a>${b.nom ? `<br><small>${esc(b.code)}</small>` : ""}</td>
            <td>${b.faites} / ${b.donnees || b.faites}</td><td>${b.retard || ""}</td><td class="${b.nonFaites ? "mal" : ""}">${b.nonFaites ? `<b>${b.nonFaites}</b>` : ""}</td>
            <td class="${b.moy == null ? "" : b.moy >= 0.75 ? "bien" : b.moy < 0.5 ? "mal" : ""}"><b>${b.moy == null ? "—" : pct(b.moy)}</b></td>
            <td>${duree(b.tempsTotal)}</td><td>${b.indices}</td><td>${esc(RESS[b.ress] || "")}</td>
            <td>${b.alertes.length ? `<span class="nb-alertes" title="${esc(b.alertes.join("\n"))}">${b.alertes.length}</span>` : ""}</td></tr>`).join("")}
          </tbody></table></div>
        <p class="aide">Clique sur un apprenti pour son rapport détaillé. Les noms viennent de la liste des fiches de cet ordinateur.</p>`}`;
      document.getElementById("deco").onclick = deconnexion;
      document.getElementById("f-g").onchange = (e) => { location.search = "?classe=" + encodeURIComponent(e.target.value); };
      document.getElementById("imp").onclick = () => window.print();
      document.getElementById("csv").onclick = () => telecharger(`rapport-${g}.csv`, [["nom", "code", "missions données", "faites", "en retard", "non faites", "réussite moyenne (%)", "temps total (min)", "indices", "ressenti principal", "alertes"],
        ...bs.map((b) => [b.nom, b.code, b.donnees, b.faites, b.retard, b.nonFaites, b.moy == null ? "" : Math.round(b.moy * 100), Math.round(b.tempsTotal / 60), b.indices, b.ress || "", b.alertes.join(" | ")])]);
    }

    /* ---------- Rapport d'un apprenti ---------- */
    function unApprenti() {
      const b = bilan(code, envois, planning), nom = nomDe(code);
      const notions = Object.entries(b.notions);
      zone.innerHTML = barre + `
        <div class="filtres noprint">
          <a class="bouton discret" href="rapport.html?classe=${encodeURIComponent(groupeDe(code))}">← Toute la classe ${esc(groupeDe(code))}</a>
          <button type="button" class="bouton discret" id="csv">⬇ Exporter (CSV)</button>
          <button type="button" class="bouton discret" id="imp">🖨️ Imprimer</button>
        </div>
        <div class="rapport-tete"><h2>${esc(nom || code)}</h2><span>${nom ? esc(code) + " · " : ""}rapport du ${new Date().toLocaleDateString("fr-FR")}</span></div>
        <div class="synthese">
          <div><b>${b.faites} / ${b.donnees || b.faites}</b> missions faites<small>${b.retard} en retard · ${b.nonFaites} non faite${b.nonFaites > 1 ? "s" : ""}</small></div>
          <div><b>${b.moy == null ? "—" : pct(b.moy)}</b> de réussite<small>moyenne des derniers envois</small></div>
          <div><b>${duree(b.tempsTotal)}</b> de travail<small>${b.envois} envoi${b.envois > 1 ? "s" : ""} · ${b.indices} indice${b.indices > 1 ? "s" : ""}</small></div>
          <div><b>${esc(RESS[b.ress] || "—")}</b><small>ressenti le plus fréquent</small></div>
        </div>
        ${b.alertes.length ? `<div class="alertes"><h3>Points d'attention</h3><ul>${b.alertes.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>` : `<div class="alertes ok">✓ Aucun point d'attention.</div>`}
        <h3 class="sous-titre exo">Mission par mission</h3>
        <div class="tableau-defile"><table class="resultats">
          <thead><tr><th>Mission</th><th>Date limite</th><th>Statut</th><th>Envoyée le</th><th>Score</th><th>1er coup</th><th>Indices</th><th>Essais +</th><th>⏱ perdues</th><th>Temps</th><th>Ressenti</th></tr></thead>
          <tbody>${b.lignes.map((l) => { const d = l.d, st = STATUT[l.statut]; return `<tr>
            <td>${esc(l.titre)}${l.tous.length > 1 ? `<br><small>${l.tous.length} envois</small>` : ""}</td>
            <td>${l.p && l.p.limite ? dateFr(l.p.limite + "T12:00:00") : "—"}</td><td class="st-${st[1]}">${st[0]}</td>
            <td>${d ? dateFr(d.envoye_le) : ""}</td>
            <td class="${d ? (d.score / d.total >= 0.75 ? "bien" : d.score / d.total < 0.5 ? "mal" : "") : ""}">${d ? `<b>${d.score}/${d.total}</b>` : ""}</td>
            <td>${d ? d.premier_coup : ""}</td><td>${d ? d.indices : ""}</td><td>${d ? d.essais_sup : ""}</td>
            <td>${d ? (d.detail || []).filter((x) => x.h).length || "" : ""}</td><td>${d ? duree(d.duree_s) : ""}</td><td>${d ? esc(RESS[d.ressenti] || "") : ""}</td></tr>
            ${d && d.justification ? `<tr class="justif"><td colspan="11">✍️ ${esc(d.justification)}</td></tr>` : ""}`; }).join("") || `<tr><td colspan="11">Aucune mission pour le moment.</td></tr>`}
          </tbody></table></div>
        <h3 class="sous-titre exo">Par notion</h3>
        ${notions.length ? `<div class="blocages">${notions.map(([t, n]) => `
          <div class="blocage"><span>${esc(t)}</span><span class="jauge"><i style="width:${Math.round((100 * n.ok) / n.n)}%"></i></span>
          <small>${n.ok}/${n.n} réussi · ${duree(Math.round(n.s / n.n))}${n.i ? " · indice" : ""}${n.h ? " · ⏱" : ""}</small></div>`).join("")}</div>` : `<div class="vide">Pas encore de mission envoyée.</div>`}`;
      document.getElementById("deco").onclick = deconnexion;
      document.getElementById("imp").onclick = () => window.print();
      document.getElementById("csv").onclick = () => telecharger(`rapport-${code}.csv`, [["mission", "date limite", "statut", "envoyée le", "score", "total", "1er coup", "indices", "essais en plus", "temps (s)", "ressenti", "justification"],
        ...b.lignes.map((l) => { const d = l.d || {}; return [l.titre, l.p && l.p.limite || "", STATUT[l.statut][0], d.envoye_le ? dateFr(d.envoye_le) : "", d.score ?? "", d.total ?? "", d.premier_coup ?? "", d.indices ?? "", d.essais_sup ?? "", d.duree_s ?? "", d.ressenti || "", d.justification || ""]; })]);
    }
  };
})();
