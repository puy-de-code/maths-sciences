/*
  Pilotage des missions (page cours/pilotage.html, réservée au professeur).
  Table Supabase public.missions_planning : une ligne = une mission ouverte pour un groupe
  (groupe = partie du code apprenti avant le tiret, ex. BTS1P2), avec date d'ouverture,
  date limite et un interrupteur ouverte / fermée. « Mes missions » (côté apprenti) ne montre que
  les missions ouvertes pour le groupe de l'apprenti.
  Suivi : on croise les résultats (missions_resultats) avec la liste des fiches gardée sur cet
  ordinateur (noms jamais en ligne) pour savoir qui a fait la mission et qui relancer.
*/
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const jour = (d) => { const x = d || new Date(); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const dansJours = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return jour(d); };
  const dateFr = (d) => d ? new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) : "";
  const listes = () => { try { return JSON.parse(localStorage.getItem("maths-sciences.fiches") || "{}"); } catch (e) { return {}; } };
  const TYPES = { mission: "Missions (résultats envoyés au professeur)", quiz: "Quiz", simulation: "Simulations", document: "Documents" };
  const activites = () => window.activitesSite().map((a) => ({ ...a, slug: a.cle }));

  function etat(p) {
    const auj = jour();
    if (!p.active) return { cle: "fermee", txt: "Fermée" };
    if (p.ouverture && p.ouverture > auj) return { cle: "programmee", txt: "Programmée · ouvre " + dateFr(p.ouverture) };
    if (p.limite && p.limite < auj) return { cle: "terminee", txt: "Terminée le " + dateFr(p.limite) };
    return { cle: "ouverte", txt: "Ouverte" + (p.limite ? " · jusqu'au " + dateFr(p.limite) : "") };
  }

  window.pilotageMissions = function (deconnexion) {
    const sb = window.coursClient, zone = document.getElementById("content");
    const ouverts = new Set(); /* panneaux « qui relancer » dépliés */

    async function charger() {
      zone.innerHTML = `<p class="chargement">Chargement du planning…</p>`;
      const [pl, rs] = await Promise.all([
        sb.from("missions_planning").select("*").order("ouverture", { ascending: false, nullsFirst: false }),
        sb.from("missions_resultats").select("mission,code,score,total,envoye_le").order("envoye_le", { ascending: false }).limit(5000)
      ]);
      afficher(pl, rs);
    }

    function afficher(pl, rs) {
      const cat = activites(), L = listes();
      const groupesConnus = [...new Set([...Object.keys(L), ...(pl.data || []).map((p) => p.groupe)])].sort();
      const titre = (slug) => (cat.find((m) => m.slug === slug) || { titre: slug }).titre;
      const barre = `<div class="barre-compte"><span>🔓 Connecté</span>
        <a class="bouton discret" href="missions.html">📊 Résultats</a>
        <a class="bouton discret" href="fiches.html">🪪 Fiches apprentis</a>
        <button type="button" class="bouton discret" id="deco">Se déconnecter</button></div>`;
      if (pl.error) { zone.innerHTML = barre + `<div class="vide">Impossible de lire le planning (${esc(pl.error.message)}).</div>`; document.getElementById("deco").onclick = deconnexion; return; }

      /* Dernier envoi de chaque code, par mission */
      const fait = {};
      (rs.data || []).forEach((r) => { const k = r.mission + "|" + r.code; if (!fait[k]) fait[k] = r; });

      const carte = (p) => {
        const e = etat(p), liste = L[p.groupe];
        const suivi = (cat.find((m) => m.slug === p.mission) || {}).type === "mission";
        const eleves = liste && suivi ? liste.eleves : null;
        const envois = Object.values(fait).filter((r) => r.mission === p.mission && r.code.split("-")[0] === p.groupe);
        const codesFaits = new Set(envois.map((r) => r.code));
        const n = eleves ? eleves.length : null, nf = eleves ? eleves.filter((x) => codesFaits.has(x.code)).length : envois.length;
        const pct = n ? Math.round((100 * nf) / n) : 0;
        const aRelancer = eleves ? eleves.filter((x) => !codesFaits.has(x.code)) : [];
        const enRetard = (r) => p.limite && r.envoye_le.slice(0, 10) > p.limite;
        const cle = p.id;
        return `<div class="pl-carte ${e.cle}">
          <div class="pl-tete">
            <div><span class="pl-groupe">${esc(p.groupe)}</span>${liste ? `<small> ${esc(liste.classe)}${liste.periode ? " · " + esc(liste.periode) : ""}</small>` : ""}</div>
            <span class="pl-etat">${esc(e.txt)}</span>
          </div>
          <div class="pl-dates">
            <label>Ouverture<input type="date" data-id="${p.id}" data-champ="ouverture" value="${esc(p.ouverture || "")}"></label>
            <label>Date limite<input type="date" data-id="${p.id}" data-champ="limite" value="${esc(p.limite || "")}"></label>
          </div>
          <div class="pl-suivi">
            ${!suivi ? `<small>Pas de suivi : cette activité n'envoie pas de résultats (seules les missions le font).</small>` : n ? `<span class="jauge" title="${nf} sur ${n}"><i style="width:${pct}%"></i></span><b>${nf} / ${n}</b> ont envoyé la mission`
                : `<b>${nf}</b> envoi${nf > 1 ? "s" : ""} <small>(importe la liste de fiches ${esc(p.groupe)} sur cet ordinateur pour voir qui manque)</small>`}
          </div>
          <div class="pl-actions">
            <button type="button" class="bouton discret" data-basculer="${p.id}">${p.active ? "🔒 Fermer" : "🔓 Rouvrir"}</button>
            ${eleves ? `<button type="button" class="bouton discret" data-deplier="${cle}">${ouverts.has(cle) ? "▴" : "▾"} Qui relancer (${aRelancer.length})</button>` : ""}
            ${suivi ? `<a class="bouton discret" href="missions.html?mission=${encodeURIComponent(p.mission)}&classe=${encodeURIComponent(p.groupe)}">📊 Résultats</a>` : `<a class="bouton discret" href="../${esc((cat.find((m) => m.slug === p.mission) || {}).url || "")}" target="_blank" rel="noopener">👁 Voir</a>`}
            <button type="button" class="suppr" data-suppr="${p.id}" title="Retirer cette classe du planning">🗑</button>
          </div>
          ${eleves && ouverts.has(cle) ? `<div class="pl-liste">
            ${aRelancer.length ? `<p><b>À relancer :</b></p><ul>${aRelancer.map((x) => `<li>${esc(x.nom)} <small>${esc(x.code)}</small></li>`).join("")}</ul>
              <button type="button" class="bouton discret" data-copier="${cle}">📋 Copier la liste</button>` : `<p>✓ Tout le monde a envoyé la mission.</p>`}
            ${eleves.some((x) => codesFaits.has(x.code)) ? `<p><b>Ont envoyé :</b></p><ul>${eleves.filter((x) => codesFaits.has(x.code)).map((x) => {
              const r = envois.find((y) => y.code === x.code);
              return `<li>${esc(x.nom)} <small>${r.score}/${r.total} · ${new Date(r.envoye_le).toLocaleDateString("fr-FR")}${enRetard(r) ? " · ⏰ après la date limite" : ""}</small></li>`;
            }).join("")}</ul>` : ""}
          </div>` : ""}
        </div>`;
      };

      /* Toutes les missions, puis les autres activités déjà données à au moins une classe */
      const parMission = cat.map((m) => ({ ...m, lignes: (pl.data || []).filter((p) => p.mission === m.slug) }))
        .filter((m) => m.type === "mission" || m.lignes.length);
      zone.innerHTML = barre + `
        <section class="section">
          <h2>Donner une activité à une classe</h2>
          <form id="f-ouvrir" class="ajout-corps carte-f" novalidate>
            <label>Activité<select name="mission">${Object.entries(TYPES).map(([t, lib]) => {
              const els = cat.filter((m) => m.type === t);
              return els.length ? `<optgroup label="${esc(lib)}">${els.map((m) => `<option value="${esc(m.slug)}">${esc(m.titre)} (${esc(m.niveau)})</option>`).join("")}</optgroup>` : "";
            }).join("")}</select></label>
            <label>Classe et période (début du code, ex. BTS1P2)
              <input name="groupe" list="groupes" placeholder="BTS1P2" autocapitalize="characters" required>
              <datalist id="groupes">${groupesConnus.map((g) => `<option value="${esc(g)}">`).join("")}</datalist></label>
            <div class="ajout-ligne2">
              <label>Ouverture<input type="date" name="ouverture" value="${jour()}"></label>
              <label>Date limite<input type="date" name="limite" value="${dansJours(7)}"></label>
            </div>
            <p class="aide">Seules les <b>missions</b> renvoient les résultats et permettent de savoir qui relancer ; un quiz, une simulation ou un document apparaît simplement dans la liste de l'apprenti. Les apprentis de cette classe verront l'activité dans « Mes missions » à partir de la date d'ouverture. Après la date limite, elle reste visible mais marquée « en retard ».</p>
            <button type="submit" class="bouton">Donner à la classe</button>
            <p class="erreur" role="alert"></p>
          </form>
        </section>
        ${parMission.map((m) => `
        <section class="section">
          <h2>${m.type !== "mission" ? `<span class="type type-${esc(m.type)}">${esc(m.type)}</span> ` : ""}${esc(m.titre)} <span class="compte">${m.lignes.length} classe${m.lignes.length > 1 ? "s" : ""}</span></h2>
          ${m.lignes.length ? `<div class="pl-grille">${m.lignes.map(carte).join("")}</div>` : `<div class="vide">Ouverte pour aucune classe : les apprentis ne la voient pas dans « Mes missions ».</div>`}
        </section>`).join("")}`;

      document.getElementById("deco").onclick = deconnexion;
      const f = document.getElementById("f-ouvrir");
      f.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const err = f.querySelector(".erreur"), btn = f.querySelector("button");
        const groupe = f.groupe.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (!groupe || groupe.length > 8) { err.textContent = "Indique la classe et la période comme au début des codes (ex. BTS1P2)."; return; }
        if (f.ouverture.value && f.limite.value && f.limite.value < f.ouverture.value) { err.textContent = "La date limite est avant la date d'ouverture."; return; }
        btn.disabled = true;
        const { error } = await sb.from("missions_planning").upsert({ mission: f.mission.value, groupe, ouverture: f.ouverture.value || null, limite: f.limite.value || null, active: true }, { onConflict: "mission,groupe" });
        btn.disabled = false;
        if (error) { err.textContent = "Échec : " + error.message; return; }
        charger();
      });
      zone.querySelectorAll(".pl-dates input").forEach((i) => i.addEventListener("change", async () => {
        const { error } = await sb.from("missions_planning").update({ [i.dataset.champ]: i.value || null }).eq("id", Number(i.dataset.id));
        if (error) { alert("Date non enregistrée : " + error.message); }
        charger();
      }));
      zone.querySelectorAll("[data-basculer]").forEach((b) => b.onclick = async () => {
        const p = pl.data.find((x) => x.id === Number(b.dataset.basculer));
        b.disabled = true;
        const { error } = await sb.from("missions_planning").update({ active: !p.active }).eq("id", p.id);
        if (error) alert("Échec : " + error.message);
        charger();
      });
      zone.querySelectorAll("[data-suppr]").forEach((b) => b.onclick = async () => {
        if (!confirm("Retirer cette classe du planning de la mission ? Les résultats déjà envoyés sont conservés.")) return;
        const { error } = await sb.from("missions_planning").delete().eq("id", Number(b.dataset.suppr));
        if (error) alert("Échec : " + error.message);
        charger();
      });
      zone.querySelectorAll("[data-deplier]").forEach((b) => b.onclick = () => {
        const k = Number(b.dataset.deplier); ouverts.has(k) ? ouverts.delete(k) : ouverts.add(k); afficher(pl, rs);
      });
      zone.querySelectorAll("[data-copier]").forEach((b) => b.onclick = async () => {
        const noms = [...b.parentElement.querySelectorAll("ul")[0].querySelectorAll("li")].map((li) => li.firstChild.textContent.trim());
        try { await navigator.clipboard.writeText(noms.join("\n")); b.textContent = "✓ Copiée"; } catch (e) { b.textContent = "Copie impossible"; }
      });
    }
    charger();
  };
})();
