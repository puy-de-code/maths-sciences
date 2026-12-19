# Missions à distance

Une mission est un travail court (environ 10 minutes) que l'apprenti fait seul, en entreprise ou chez lui,
sur téléphone ou sur ordinateur. Chaque mission suit une ou deux activités d'un cours interactif.

## Ce que voit l'apprenti

1. Il flashe le QR code de sa **fiche apprenti** : la page `missions/index.html?code=…` mémorise son
   code sur l'appareil et liste les missions (« à faire » / « envoyée »). Sur ordinateur, il va sur
   `missions/` et tape son code. Le code est ensuite pré-rempli dans chaque mission.
2. Il répond aux questions : chrono sur certaines questions seulement (`chrono: 90`, en secondes, sur
   une étape ; à zéro, la question compte comme ratée et il peut faire un nouvel essai), correction immédiate, **un indice** par question, et en cas d'erreur un
   **nouvel essai avec d'autres nombres** (ou « Passer »).
3. Il écrit une courte **justification**, puis la compare à une réponse modèle.
4. Il choisit son **ressenti** (facile, j'ai hésité, pas compris) et appuie sur **Envoyer à mon professeur**.
   Sans réseau, l'envoi est gardé sur l'appareil et repart à la prochaine ouverture d'une mission.

## Fiches apprentis

`cours/fiches.html` (bouton « 🪪 Fiches apprentis », même mot de passe) : le professeur colle son listing,
choisit la classe et la période (ex. `BTS1` et `P2`) et obtient un code par apprenti (ex. `BTS1P2-07KX` :
classe + période, numéro, deux lettres au hasard pour qu'on ne devine pas le code d'un camarade), puis
imprime 4 fiches par page A4 avec le QR code. Nouvelle période = nouveaux codes.
**Les noms ne sont jamais en ligne** : ils restent dans le navigateur de l'ordinateur du professeur
(localStorage, clé `maths-sciences.fiches`), avec export et import CSV. Le tableau des résultats
affiche le nom à côté du code quand la liste est sur cet ordinateur.

## Pilotage

`cours/pilotage.html` (bouton « 🎛️ Pilotage des missions ») : le professeur coche une ou plusieurs activités du site
(mission, mais aussi quiz, simulation ou document du catalogue : colonne `mission` = nom du fichier sans
`.html`) à un groupe ; seules les missions renvoient des résultats. Il ouvre ainsi une activité pour un
groupe (début du code, ex. `BTS1P2`) avec une date d'ouverture et une date limite, la ferme ou la rouvre,
et voit pour chaque classe qui a envoyé la mission et **qui relancer** (noms tirés de la liste des fiches
gardée sur cet ordinateur). Table Supabase `public.missions_planning` : lisible par tous (aucun nom),
modifiable seulement par les comptes de `cours_acces`.
« Mes missions » n'affiche que les missions ouvertes pour le groupe de l'apprenti, la plus urgente
d'abord, avec la date limite ; après la date limite, la mission est marquée « en retard ».
Sans réseau, « Mes missions » montre toutes les missions du catalogue.

### Partie d'un cours privé

Dans le même formulaire du pilotage (tout est donné en une fois, mêmes dates), « ➕ Ajouter une partie d'un cours privé » : choisir un cours (table `cours_pages`), cocher
des pages, garder ou retirer les réponses (les encadrés « À retenir » restent complets). Une partie déjà
créée peut ensuite être cochée comme les autres activités, pour une autre classe. La copie est rangée dans `cours_extraits` (clé `extrait-N`), jamais lisible directement avec
la clé publique : `missions/cours.html?cle=extrait-N` l'obtient par la fonction `extrait_pour_apprenti(cle, code)`,
qui ne la renvoie que si l'extrait est ouvert (planning actif, date d'ouverture passée) pour la classe du code.
Retirer la dernière classe d'un extrait supprime l'extrait.

## Ce que voit le professeur

`cours/missions.html` (bouton « 📊 Résultats des missions » dans la partie Cours, même mot de passe) :
nombre d'apprentis, réussite moyenne, ressentis, réussite question par question, puis une ligne par
apprenti (score, questions réussies du premier coup, indices, essais, durée, justification).
Une durée très courte (moins de 25 s par question) est signalée par ⚠ ; une question perdue au chrono par ⏱.
Un filtre par classe utilise la partie du code avant le tiret. La corbeille supprime une ligne de test.

## Rapports par apprenti

`cours/rapport.html` (bouton « 📈 Rapports ») : par classe, un tableau de tous les apprentis (missions faites,
en retard, non faites, réussite moyenne, temps total, indices, ressenti, nombre d'alertes), export CSV.
`rapport.html?code=…` : le rapport d'un apprenti (résumé, mission par mission avec justification,
réussite et temps par notion, points d'attention), imprimable et exportable. Calculé à partir de
`missions_resultats` et `missions_planning` ; les noms viennent de la liste locale des fiches.

## Fichiers

| Fichier | Rôle |
|---|---|
| `assets/missions/outils.js` | tirages au hasard (`R`), nombres à la française (`nb`), polynômes (`poly`), écriture math (`f`) |
| `assets/missions/mission.js` | moteur : code, questions, indices, nouvel essai, justification, bilan, envoi |
| `missions/index.html` | accueil apprenti : code (venant du QR), liste des missions |
| `cours/fiches.html`, `assets/fiches.js`, `assets/fiches.css` | fiches nominatives avec QR code |
| `assets/vendor/qrcode.js` | générateur de QR code (Kazuhiko Arase, licence MIT) |
| `assets/missions/numworks.js` | bouton « 🧮 Calculatrice NumWorks » (ordinateur seulement) : simulateur officiel intégré dans un panneau à droite (lien « ↗ fenêtre » en secours). À inclure dans chaque mission |
| `missions/calculatrice.html` | page d'intégration officielle NumWorks recopiée avec `lang="fr"` (calculatrice en français) ; si elle cesse de marcher, la recopier depuis https://www.numworks.com/simulator/embed/ et remettre `lang="fr"` |
| `assets/missions/mission.css` | mise en page (téléphone et ordinateur, mode sombre) |
| `missions/<slug>.html` | une mission : `window.MISSION` (voir `missions/derivation-1.html`) |

Base Supabase : table `public.missions_resultats`. Avec la clé publique, on peut seulement **ajouter**
une ligne. Lecture et suppression sont réservées aux comptes de `cours_acces` (comme les cours).

## Écrire une nouvelle mission

Copier `missions/derivation-1.html`, changer `slug` (lettres minuscules, chiffres, tirets), `titre`,
`consigne`, puis les `etapes`. Chaque étape a un `id`, un `titre`, une `partie` (l'activité du cours)
et une fonction `gen(R, contexte)` qui tire de nouveaux nombres et renvoie :

- `enonce` et, si besoin, `contexte` (encadré de la situation) ;
- soit `champs` (cases à remplir, chacune avec `attendu`) et `solution`, soit `choix` (`options`, `bonne`) ;
- `indice` (renvoyer à l'encadré « À retenir » du cours) et `correction`.

Une situation commune à plusieurs questions se déclare dans `contextes` ; un nouvel essai en tire une nouvelle.
Ajouter enfin une ligne `type: "mission"` dans `assets/catalogue.js` (fichier `../missions/<slug>.html`) :
le titre du catalogue sert aussi dans le tableau des résultats.

Les réponses étant calculées dans la page, un apprenti curieux peut les lire dans le code source :
c'est un outil d'entraînement, pas une évaluation notée.
