# Cours interactifs : fichiers communs

Les cours (avec corrigés) ne sont pas dans ce dépôt public : chacun est une ligne de la table
Supabase `public.cours_pages`. Pour qu'une ligne reste légère (quelques dizaines de Ko), tout ce
qui ne contient aucune réponse est servi une seule fois depuis ce dépôt :

| Fichier | Rôle |
|---|---|
| `assets/cours/cours-interactif.css` | mise en page A4, boutons, réponses, projection |
| `assets/cours/cours-interactif.js` | moteur : en-tête, pied de page, réponses à dévoiler, graphiques animés, mode projection, couleur des réponses |
| `assets/illustrations/*.svg` | logo, pictogrammes, engins, schémas (réutilisables d'un cours à l'autre) |

## Gabarit d'un cours

```html
<!DOCTYPE html>
<html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Titre du cours</title>
<link rel="stylesheet" href="https://puy-de-code.github.io/maths-sciences/assets/cours/cours-interactif.css">
</head><body>
  … barre d'outils, <section class="page">…</section> …
  <img src="https://puy-de-code.github.io/maths-sciences/assets/illustrations/tracteur.svg" alt="Tracteur">
<script>
window.COURS = {
  titre: "Titre affiché en haut de chaque page",
  entete: "Niveau <b>Première Bac Pro</b> · Thème · Calculatrice NumWorks",
  graphes: function (lin, C) { return { /* repères et calques des réponses */ }; }
};
</script>
<script src="https://puy-de-code.github.io/maths-sciences/assets/cours/cours-interactif.js"></script>
</body></html>
```

Règles :
- Pas d'image en `data:…base64` dans un cours : déposer l'image dans `assets/illustrations/`
  (SVG optimisé avec `svgo --multipass -p 2`) et la référencer par son adresse.
- Ce qui révèle une réponse (données des graphiques, textes de correction) reste dans le cours,
  donc dans Supabase, jamais dans ce dépôt.
- Exemple complet : le cours « Statistiques à deux variables » (slug `statistiques-deux-variables`).

## Cours ou exercice corrigé

La colonne `categorie` de `cours_pages` vaut `cours` (par défaut) ou `exercice`. Les lignes
`exercice` s'affichent dans la sous-section « Exercices corrigés » de la page Cours, rangées par
classe ; le formulaire « Ajouter ou remplacer un cours » propose le choix (champ Rubrique).
Une correction interactive d'exercice suit le même gabarit qu'un cours.

## Couleur des réponses

Le moteur ajoute dans la barre d'outils un menu « Réponses » : orange de la charte (`#f37825`,
par défaut), orange foncé, bleu de la charte, rouge, vert foncé, vert d'origine, noir, ou toute
autre couleur. Le choix est mémorisé sur l'appareil (`localStorage`, clé
`maths-sciences.couleurReponses`) et vaut pour tous les cours. Dans le CSS, la couleur est la
variable `--rep` : l'utiliser pour tout nouvel élément de réponse au lieu d'un vert fixe.
Les tracés des graphiques gardent leurs couleurs propres (elles distinguent des séries).
