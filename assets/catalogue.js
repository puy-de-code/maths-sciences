/*
  CATALOGUE DU SITE — c'est le seul fichier à modifier pour ajouter du contenu.

  Pour ajouter un élément :
  1. Déposer le fichier (HTML ou PDF) dans le dossier de la rubrique : maths/, sciences/ ou simulations/.
  2. Ajouter une ligne dans la liste « elements » de la rubrique, avec :
       type  : "cours", "mission", "quiz", "simulation" ou "document"
               (une mission est rangée dans missions/ : fichier "../missions/nom.html")
       titre : le titre affiché
       desc  : une courte description
       niveau: "1re Bac Pro", "Terminale Bac Pro", "BTS", "BTS 2e année"…
               → la page est découpée par classe, déduite du niveau : 3e prépa-métiers, CAP,
                 2de / 1re / Terminale Bac Pro, BTS (une seule section, toutes années).
                 Un niveau « Bac Pro » sans classe précise va dans une section « Bac Pro ».
       section : (facultatif) pour forcer la section : "3pm", "cap", "2bp", "1bp", "tbp", "bacpro" ou "bts"
       icone : un emoji
       fichier : le nom du fichier (sans le nom du dossier)
       fiche : (facultatif) le PDF qui accompagne l'élément — un bouton « Fiche PDF »
               s'affiche alors sur la même ligne

  Chaque page est découpée en une section par classe ; une section n'apparaît que si elle contient
  au moins un élément. Dans une section, les lignes sont rangées par type (Cours, Quiz, Simulation,
  Document) et chaque ligne affiche son type. Préciser la classe dans « niveau ».

  Poids des fichiers : images d'en-tête à 3× leur taille affichée au plus (≈ 300 px),
  photos en JPEG ; dans les fiches PDF, logos à ~300-350 dpi (pas d'image de 1 000 px et plus).
*/
window.CATALOGUE = {
  maths: {
    nom: "Mathématiques",
    logo: "assets/logo-maths.jpg",
    resume: "Suites, fonctions, probabilités, équations différentielles",
    citation: "L'essence des mathématiques réside dans sa liberté · Georg Cantor",
    elements: [
      { type: "quiz", titre: "Les suites arithmétiques", desc: "Raison, formule explicite u_n = u1 + (n-1)r, applications", niveau: "1re Bac Pro", icone: "📐", fichier: "quiz-suites-arithmetiques.html" },
      { type: "quiz", titre: "Suites arithmétiques : croissantes ou décroissantes", desc: "Signe de la raison r, sens de variation, cas concrets", niveau: "1re Bac Pro", icone: "📈", fichier: "quiz-suites-arithmetiques-sens.html" },
      { type: "mission", titre: "Dérivation — mission 1 : pente, nombre dérivé, tangente", desc: "Travail à distance, 10 min, après les activités 0 et 1 du cours · résultats envoyés au professeur", niveau: "BTS", icone: "🎯", fichier: "../missions/derivation-1.html" },
      { type: "quiz", titre: "Équations différentielles d'ordre 1", desc: "Solution homogène, solution particulière, condition initiale", niveau: "BTS", icone: "🌡️", fichier: "quiz-edo-maintenance.html" },
      { type: "quiz", titre: "Fonctions du second degré", desc: "Sommet, racines, signe, solveur — pelleteuse, freinage, génératrice", niveau: "BTS", icone: "🚜", fichier: "quiz-second-degre-bts.html" },
      { type: "quiz", titre: "Fonction exponentielle", desc: "Usure d'une lame, décharge d'un condensateur, solveur", niveau: "BTS", icone: "⚙️", fichier: "quiz-exponentielle-bts.html" },
      { type: "quiz", titre: "Probabilités conditionnelles", desc: "Arbre pondéré, tableau de Karnaugh, renversement du conditionnement", niveau: "BTS 2e année", icone: "🎲", fichier: "quiz-probabilites-conditionnelles-bts.html" }
    ]
  },

  sciences: {
    nom: "Sciences physiques",
    logo: "assets/logo-sciences.jpg",
    resume: "Mécanique, électricité, fluides",
    citation: "Donnez-moi un point d'appui et je soulèverai le monde · Archimède",
    elements: [
      { type: "quiz", titre: "Poids et masse", desc: "Distinction masse/poids, relation P = m×g, unités N et kg", niveau: "1re Bac Pro", icone: "⚖️", fichier: "quiz-poids-masse.html" },
      { type: "quiz", titre: "La poussée d'Archimède", desc: "Formule, flottaison, applications — bateaux, sous-marins", niveau: "1re Bac Pro", icone: "🧪", fichier: "quiz-archimede.html" }
    ]
  },

  simulations: {
    nom: "Simulations — Modélisations",
    logo: null,
    resume: "Expériences virtuelles : mesures, tableaux et graphiques",
    citation: "Tous les modèles sont faux, mais certains sont utiles · George Box",
    elements: [
      { type: "simulation", titre: "Le stock de l'entrepôt avant les fêtes", desc: "Fonction de degré 3 : dérivée, tableau de variation, capacité et stock de sécurité", niveau: "Terminale Bac Pro", icone: "📦", fichier: "simulation-stock-entrepot.html", fiche: "fiche-stock-entrepot.pdf" },
      { type: "simulation", titre: "Probabilités conditionnelles : les 200 fiches d'intervention", desc: "Tableau d'effectifs, « sachant que », Karnaugh et arbre pondéré, bilan des notations", niveau: "BTS", icone: "🗂️", fichier: "simulation-fiches-interventions.html", fiche: "fiche-maintenance-engins.pdf" },
      { type: "simulation", titre: "Probabilités conditionnelles : les flexibles hydrauliques du magasin", desc: "Traduire les données, Karnaugh en probabilités, arbre pondéré, inverser la condition (partie C)", niveau: "BTS", icone: "🛢️", fichier: "simulation-flexibles-hydrauliques.html", fiche: "fiche-maintenance-engins.pdf" },
      { type: "simulation", titre: "Probabilités conditionnelles : les deux pompes d'une pelle hydraulique", desc: "Arbre pondéré, Karnaugh en probabilités, « au moins une » ou « les deux », inverser la condition, bilan (partie D)", niveau: "BTS", icone: "🏗️", fichier: "simulation-pompes-pelle.html", fiche: "fiche-maintenance-engins.pdf" },
      { type: "simulation", titre: "Loi binomiale : du pile ou face au contrôle qualité", desc: "Pièce, arbre pondéré, histogramme, planche de Galton, lots de batteries", niveau: "BTS", icone: "🪙", fichier: "simulation-loi-binomiale.html" },
      { type: "simulation", titre: "Le camion-nacelle de l'éclairage public", desc: "Vérin, stabilisateurs et plaques de répartition : vérifier ses calculs de pression", niveau: "1re Bac Pro", icone: "🚚", fichier: "simulation-nacelle.html", fiche: "fiche-nacelle.pdf" },
      { type: "simulation", titre: "Pression et force pressante", desc: "Masses et mousse : découvrir p = F/S ; vérin hydraulique : F = p × S", niveau: "1re Bac Pro", icone: "🧽", fichier: "simulation-pression.html" },
      { type: "simulation", titre: "Loi de Boyle-Mariotte", desc: "Seringue ou vérin : relever p et V, tracer p en fonction de 1/V", niveau: "1re Bac Pro", icone: "💉", fichier: "simulation-boyle-mariotte.html" }
    ]
  },

  /* Rubrique à accès réservé : les cours ne sont PAS listés ici (ce fichier est public).
     Ils sont rangés dans Supabase (table cours_pages) et s'affichent après connexion sur cours/index.html. */
  cours: {
    nom: "Cours",
    logo: null,
    protege: true,
    resume: "Cours, corrections guidées et fiches Culture sciences à projeter en classe",
    citation: "Enseigner, c'est apprendre deux fois · Joseph Joubert",
    elements: []
  }
};
