/*
  Moteur des missions à distance (voir assets/missions/LISEZMOI.md).
  Une page de mission définit window.MISSION puis charge ce fichier.
  L'apprenti tape son code (ex. BTS1-07), répond aux questions (correction immédiate, indice,
  nouvel essai avec d'autres nombres), écrit une courte justification, puis envoie son bilan :
  une ligne dans la table Supabase public.missions_resultats (ajout seul avec la clé publique,
  lecture réservée au professeur).
*/
(function () {
  const SUPABASE_URL = "https://ggyuqlrqveuohkmuugcs.supabase.co";
  const SUPABASE_CLE = "sb_publishable_mT_-VQujFonVn-MOQneApw_8GscK7Of";
  const CLE_CODE = "maths-sciences.mission.code";
  const CLE_ATTENTE = "maths-sciences.mission.attente";
  const CLE_FAITES = "maths-sciences.missions.faites";
  const M = window.MISSION;
  const zone = document.getElementById("mission");
  const barre = document.getElementById("progression");

  const { R } = window.Mission;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lireNombre = (s) => {
    const t = String(s).replace(/\s/g, "").replace(/[−–]/g, "-").replace(",", ".").replace(/[€%]$/, "");
    return t === "" || !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? NaN : Number(t);
  };
  const egal = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
  const lire = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const ecrire = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };

  /* ---------- État ---------- */
  const etat = {
    code: "", debut: 0, i: 0, ctx: {}, resultats: M.etapes.map((e) => ({ id: e.id, ok: false, essais: 0, indices: 0, horsTemps: 0, temps: 0 })),
    justification: "", ressenti: null, minuteur: null
  };
  const arreterMinuteur = () => { if (etat.minuteur) { clearInterval(etat.minuteur); etat.minuteur = null; } };
  const mmss = (t) => Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  const nbEtapes = M.etapes.length + 3; /* code + étapes + justification + bilan */
  const avancer = (n) => { barre.style.width = Math.round((n / nbEtapes) * 100) + "%"; window.scrollTo({ top: 0, behavior: "smooth" }); };
  const contexte = (nom, neuf) => {
    if (!nom) return null;
    if (neuf || !etat.ctx[nom]) etat.ctx[nom] = M.contextes[nom](R);
    return etat.ctx[nom];
  };

  /* Code apporté par le QR code de la fiche (?code=BTS1P2-07KX) : mémorisé sur l'appareil */
  const codeUrl = (new URLSearchParams(location.search).get("code") || "").trim().toUpperCase();
  if (/^[A-Z0-9]{1,8}-[A-Z0-9]{1,6}$/.test(codeUrl)) ecrire(CLE_CODE, codeUrl);

  /* ---------- Écran 1 : le code ---------- */
  function ecranCode() {
    avancer(0);
    zone.innerHTML = `
      <div class="partie">Avant de commencer</div>
      <p class="enonce">${M.consigne}</p>
      <form id="f-code" novalidate>
        <label class="enonce" for="code"><b>Ton code apprenti</b> (donné par ton professeur)</label>
        <div class="champs"><input id="code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="BTS1-07" style="width:9em" value="${esc(lire(CLE_CODE) || "")}"></div>
        <p class="aide">Forme : classe, tiret, numéro. Exemple : BTS1-07.</p>
        <p class="erreur" id="err-code" role="alert"></p>
        <div class="boutons"><button class="btn orange" type="submit">Commencer la mission</button></div>
      </form>`;
    const f = document.getElementById("f-code");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const c = f.code.value.trim().toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z0-9]{1,8}-[A-Z0-9]{1,6}$/.test(c)) { document.getElementById("err-code").textContent = "Ce code n'a pas la bonne forme. Exemple : BTS1-07."; return; }
      etat.code = c; ecrire(CLE_CODE, c); etat.debut = Date.now();
      etat.i = 0; ecranEtape(false);
    });
  }

  /* ---------- Écrans des questions ---------- */
  function ecranEtape(neuf) {
    const def = M.etapes[etat.i], res = etat.resultats[etat.i];
    const ctx = contexte(def.contexte, neuf);
    const q = def.gen(R, ctx);
    res.essais++;
    avancer(etat.i + 1);
    let indiceVu = false, fini = false, choix = null;
    const t0 = Date.now(), chrono = q.chrono || def.chrono || 0;
    const champs = q.champs ? `<div class="champs">${q.champs.map((c, k) =>
      `${c.avant || ""}<input data-k="${k}" inputmode="decimal" autocomplete="off" aria-label="${esc(c.label || "Réponse")}">${c.apres || ""}`).join("")}</div>` : "";
    const options = q.choix ? `<div class="options">${q.choix.options.map((o, k) =>
      `<button type="button" class="option" data-k="${k}">${o}</button>`).join("")}</div>` : "";
    zone.innerHTML = `
      <div class="partie">${esc(def.partie)} · question ${etat.i + 1} sur ${M.etapes.length}${res.essais > 1 ? " · nouvel essai" : ""}</div>
      ${q.contexte ? `<div class="contexte">${q.contexte}</div>` : ""}
      <p class="enonce">${q.enonce}</p>
      ${chrono ? `<div class="chrono" id="chrono" role="timer"><span>⏱</span><b id="chrono-t">${mmss(chrono)}</b><span class="chrono-barre"><i id="chrono-b"></i></span></div>` : ""}
      <form id="f-q" novalidate>${champs}${options}
        <p class="erreur" id="err-q" role="alert"></p>
        <div id="retour"></div>
        <div class="boutons" id="actions">
          ${q.indice ? `<button type="button" class="btn second" id="b-indice">💡 Indice</button>` : ""}
          <button type="submit" class="btn">Vérifier</button>
        </div>
      </form>`;
    const f = document.getElementById("f-q"), retour = document.getElementById("retour"), actions = document.getElementById("actions");
    const entrees = [...f.querySelectorAll("input")];
    if (entrees[0] && window.matchMedia("(pointer: fine)").matches) entrees[0].focus();
    f.querySelectorAll(".option").forEach((b) => b.addEventListener("click", () => {
      if (fini) return;
      choix = Number(b.dataset.k);
      f.querySelectorAll(".option").forEach((x) => x.classList.toggle("choisie", x === b));
    }));
    const bi = document.getElementById("b-indice");
    if (bi) bi.addEventListener("click", () => {
      if (indiceVu) return;
      indiceVu = true; res.indices++; bi.disabled = true;
      retour.insertAdjacentHTML("beforebegin", `<div class="encart indice">💡 ${q.indice}</div>`);
    });
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (fini) return;
      const err = document.getElementById("err-q");
      let juste;
      if (q.champs) {
        const vals = entrees.map((x) => lireNombre(x.value));
        if (vals.some(isNaN)) { err.textContent = "Écris un nombre dans chaque case (par exemple −3 ou 2,5)."; return; }
        const bons = vals.map((v, k) => egal(v, q.champs[k].attendu));
        entrees.forEach((x, k) => { x.classList.add(bons[k] ? "bon" : "faux"); x.readOnly = true; });
        juste = bons.every(Boolean);
      } else {
        if (choix === null) { err.textContent = "Choisis une réponse."; return; }
        juste = choix === q.choix.bonne;
        f.querySelectorAll(".option").forEach((x, k) => {
          x.disabled = true;
          if (k === q.choix.bonne) x.classList.add("bon"); else if (k === choix) x.classList.add("faux");
        });
      }
      err.textContent = "";
      conclure(juste, false);
    });
    /* Fin de la question : juste, faux, ou temps écoulé */
    function conclure(juste, tropTard) {
      fini = true; arreterMinuteur();
      res.temps += Math.round((Date.now() - t0) / 1000);
      if (juste) res.ok = true;
      if (tropTard) {
        res.horsTemps++;
        entrees.forEach((x) => { x.readOnly = true; });
        f.querySelectorAll(".option").forEach((x, k) => { x.disabled = true; if (k === q.choix.bonne) x.classList.add("bon"); });
        const bi2 = document.getElementById("b-indice"); if (bi2) bi2.disabled = true;
      }
      const attendu = q.champs ? `<br>Réponse attendue : <b>${q.solution}</b>` : "";
      retour.innerHTML = juste
        ? `<div class="encart bon">✓ Juste !<br>${q.correction}</div>`
        : `<div class="encart faux">${tropTard ? "⏱ Temps écoulé ! Cette question est un automatisme : avec de l'entraînement, elle se fait en moins de " + Math.floor(chrono / 60) + " min" + (chrono % 60 ? " " + String(chrono % 60).padStart(2, "0") : "") + "." : "✗ Pas tout à fait."}${attendu}<br>${q.correction}</div>`;
      const dernier = etat.i === M.etapes.length - 1;
      actions.innerHTML = juste
        ? `<button type="button" class="btn orange" id="b-suite">${dernier ? "Dernière étape →" : "Question suivante →"}</button>`
        : `<button type="button" class="btn second" id="b-suite">Passer</button>
           <button type="button" class="btn orange" id="b-essai">🔁 Nouvel essai avec d'autres nombres</button>`;
      document.getElementById("b-suite").onclick = suivant;
      const be = document.getElementById("b-essai");
      if (be) be.onclick = () => ecranEtape(true);
      actions.querySelector(".orange").focus({ preventScroll: true });
    }
    /* Chrono (seulement sur les questions qui en ont un) */
    if (chrono) {
      const lt = document.getElementById("chrono-t"), lb = document.getElementById("chrono-b"), boite = document.getElementById("chrono");
      arreterMinuteur();
      etat.minuteur = setInterval(() => {
        const reste = Math.max(0, chrono - Math.floor((Date.now() - t0) / 1000));
        lt.textContent = mmss(reste);
        lb.style.width = (100 * reste / chrono) + "%";
        boite.classList.toggle("urgent", reste <= 15);
        if (reste === 0 && !fini) conclure(false, true);
      }, 250);
    }
  }
  function suivant() {
    arreterMinuteur();
    etat.i++;
    if (etat.i < M.etapes.length) ecranEtape(false); else ecranJustification();
  }

  /* ---------- Justification écrite ---------- */
  function ecranJustification() {
    avancer(M.etapes.length + 1);
    const J = M.justification, ctx = contexte(J.contexte, false), j = J.gen(ctx);
    zone.innerHTML = `
      <div class="partie">Justifier</div>
      ${j.contexte ? `<div class="contexte">${j.contexte}</div>` : ""}
      <p class="enonce">${j.enonce}</p>
      <textarea id="justif" maxlength="1500" placeholder="Écris ta réponse en une ou deux phrases."></textarea>
      <p class="erreur" id="err-j" role="alert"></p>
      <div id="modele"></div>
      <div class="boutons" id="actions"><button type="button" class="btn" id="b-comparer">Comparer avec la correction</button></div>`;
    const t = document.getElementById("justif");
    document.getElementById("b-comparer").onclick = () => {
      if (t.value.trim().length < 15) { document.getElementById("err-j").textContent = "Écris au moins une phrase complète avant de comparer."; return; }
      document.getElementById("err-j").textContent = "";
      etat.justification = t.value.trim(); t.readOnly = true;
      document.getElementById("modele").innerHTML = `<div class="encart modele"><b>Une réponse possible :</b><br>${j.modele}${j.rappel ? "<br><br>" + j.rappel : ""}</div>`;
      document.getElementById("actions").innerHTML = `<button type="button" class="btn orange" id="b-bilan">Voir mon bilan →</button>`;
      document.getElementById("b-bilan").onclick = ecranBilan;
    };
  }

  /* ---------- Bilan et envoi ---------- */
  function ecranBilan() {
    avancer(nbEtapes);
    const r = etat.resultats, score = r.filter((x) => x.ok).length;
    const indices = r.reduce((s, x) => s + x.indices, 0), sup = r.reduce((s, x) => s + x.essais - 1, 0);
    zone.innerHTML = `
      <div class="bilan">
        <div class="partie">Bilan de la mission</div>
        <div class="score">${score} / ${r.length}</div>
        <div class="stats">${indices} indice${indices > 1 ? "s" : ""} utilisé${indices > 1 ? "s" : ""} · ${sup} nouvel${sup > 1 ? "s" : ""} essai${sup > 1 ? "s" : ""}</div>
        <p class="enonce"><b>Comment ça s'est passé ?</b></p>
        <div class="ressenti">
          <button type="button" class="option" data-v="facile">😀 Facile</button>
          <button type="button" class="option" data-v="hesite">🤔 J'ai hésité</button>
          <button type="button" class="option" data-v="pas-compris">😕 Je n'ai pas compris</button>
        </div>
        <p class="erreur" id="err-b" role="alert"></p>
        <div class="boutons" style="justify-content:center"><button type="button" class="btn orange" id="b-envoyer">📨 Envoyer à mon professeur</button></div>
        <div class="recap">${M.etapes.map((e, k) => `<div><span class="${r[k].ok ? "ok" : "ko"}">${r[k].ok ? "✓" : "✗"}</span> ${esc(e.titre)}${r[k].essais > 1 ? ` · ${r[k].essais} essais` : ""}${r[k].indices ? " · indice" : ""}${r[k].horsTemps ? " · temps écoulé" : ""}</div>`).join("")}</div>
      </div>`;
    zone.querySelectorAll(".ressenti .option").forEach((b) => b.addEventListener("click", () => {
      etat.ressenti = b.dataset.v;
      zone.querySelectorAll(".ressenti .option").forEach((x) => x.classList.toggle("choisie", x === b));
    }));
    document.getElementById("b-envoyer").onclick = async () => {
      if (!etat.ressenti) { document.getElementById("err-b").textContent = "Choisis d'abord comment ça s'est passé."; return; }
      const ligne = {
        mission: M.slug, code: etat.code, score, total: r.length,
        premier_coup: r.filter((x) => x.ok && x.essais === 1).length,
        indices, essais_sup: sup, ressenti: etat.ressenti,
        duree_s: Math.min(86400, Math.round((Date.now() - etat.debut) / 1000)),
        justification: etat.justification,
        detail: r.map((x, k) => ({ q: x.id, t: M.etapes[k].titre, ok: x.ok, e: x.essais, i: x.indices, h: x.horsTemps, s: x.temps }))
      };
      await envoyer(ligne, document.getElementById("b-envoyer"));
    };
  }

  async function poster(ligne) {
    const rep = await fetch(SUPABASE_URL + "/rest/v1/missions_resultats", {
      method: "POST",
      headers: { apikey: SUPABASE_CLE, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(ligne)
    });
    if (!rep.ok) { const e = new Error("erreur " + rep.status); e.status = rep.status; throw e; }
  }
  async function envoyer(ligne, bouton) {
    const err = document.getElementById("err-b");
    bouton.disabled = true; bouton.textContent = "Envoi…"; err.textContent = "";
    try {
      await poster(ligne);
      ecrire(CLE_ATTENTE, null);
      try { const faites = JSON.parse(lire(CLE_FAITES) || "[]"); if (!faites.includes(M.slug)) { faites.push(M.slug); ecrire(CLE_FAITES, JSON.stringify(faites)); } } catch (e) {}
      zone.querySelector(".boutons").outerHTML = `<p class="envoye">✓ C'est envoyé ! Ton professeur verra ton travail.</p>
        <div class="boutons" style="justify-content:center"><a class="btn second" href="index.html" style="text-decoration:none">Mes missions</a></div>`;
      zone.querySelectorAll(".ressenti .option").forEach((x) => { x.disabled = true; });
    } catch (e) {
      ecrire(CLE_ATTENTE, JSON.stringify(ligne));
      bouton.disabled = false; bouton.textContent = "📨 Réessayer l'envoi";
      err.textContent = "L'envoi n'a pas marché (pas de réseau ?). Ton travail est gardé sur cet appareil : réessaie quand tu as du réseau.";
    }
  }

  /* Un envoi resté en attente (réseau coupé) repart à la prochaine ouverture */
  (async function () {
    const attente = lire(CLE_ATTENTE);
    if (!attente) return;
    try { await poster(JSON.parse(attente)); ecrire(CLE_ATTENTE, null); } catch (e) { if (e.status >= 400 && e.status < 500) ecrire(CLE_ATTENTE, null); /* sinon on réessaiera */ }
  })();

  document.getElementById("titre").textContent = M.titre;
  document.getElementById("sous-titre").textContent = M.sousTitre;
  ecranCode();
})();
