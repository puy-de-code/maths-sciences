/* Outils communs aux missions : tirages au hasard et écriture des nombres à la française.
   Chargé avant le script de la mission (window.Mission). */
(function () {
  const R = {
    ent: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    parmi: (t) => t[Math.floor(Math.random() * t.length)],
    signe: () => (Math.random() < 0.5 ? -1 : 1),
    melange: (t) => { const c = t.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; }
  };
  /* Nombre à la française : virgule décimale, vrai signe moins, arrondi à 10⁻⁶ (évite 0,12000000001) */
  const nb = (n) => (n < 0 ? "−" : "") + String(Math.round(Math.abs(n) * 1e6) / 1e6).replace(".", ",");
  /* Polynôme : poly([[3, "x²"], [-5, "x"], [2, ""]]) → « 3x² − 5x + 2 » */
  const poly = (termes) => {
    let s = "";
    termes.filter(([c]) => c !== 0).forEach(([c, v], i) => {
      const abs = Math.abs(c), coef = abs === 1 && v ? "" : nb(abs);
      s += i === 0 ? (c < 0 ? "−" : "") + coef + v : (c < 0 ? " − " : " + ") + coef + v;
    });
    return s || "0";
  };
  /* Écriture mathématique dans l'énoncé */
  const f = (s) => `<span class="f">${s}</span>`;
  window.Mission = { R, nb, poly, f };
})();
