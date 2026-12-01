# Atelier

Carnet de contenu installable comme une app sur iPhone. Les notes sont conservées dans le navigateur de l’appareil. L’analyse vidéo utilise l’offre gratuite de Gemini et nécessite une clé API Google AI Studio personnelle.

## Sauvegarde et mises à jour

Chaque ajout ou changement est enregistré automatiquement dans le stockage local du navigateur. Les idées et la clé Gemini ne sont pas dans le code du dépôt, ne sont pas envoyées à GitHub et ne sont pas supprimées par une mise à jour de l’app. Les noms de stockage `atelier-content-v1` et `atelier-gemini-key-v1` doivent rester stables ; si le format des données change, migrer les idées au lieu de réinitialiser le stockage. Les caches de fichiers de l’app peuvent être renouvelés sans toucher aux données locales. L’export JSON contient les idées, jamais la clé Gemini.

Sans synchro, les données sont locales à cet appareil et à cette installation Safari. Sur iPhone, un onglet Safari, l’app ajoutée à l’écran d’accueil et le navigateur intégré d’une autre app (Messages, Instagram…) ont chacun leur propre stockage : des idées notées dans l’un n’apparaissent pas dans l’autre. Active la synchro pour éviter ça.

## Synchro entre appareils

1. Crée un jeton GitHub classique avec uniquement la case `gist` : [github.com/settings/tokens/new?scopes=gist](https://github.com/settings/tokens/new?scopes=gist&description=Atelier%20synchro).
2. Dans l’app, ouvre `···`, colle le jeton dans **Synchro entre appareils** et touche **Activer la synchro**.
3. Fais la même chose dans chaque endroit où tu utilises Atelier (Safari, app de l’écran d’accueil, ordinateur).

Les idées sont enregistrées dans un Gist privé de ton compte (`atelier.json`, description « Atelier — sauvegarde des idées »). Ne supprime pas ce Gist. La synchro se fait à l’ouverture, à chaque modification et quand l’app repasse au premier plan. Les idées de chaque appareil sont fusionnées : aucune n’est écrasée par une liste vide, et la version modifiée en dernier gagne. Les suppressions sont propagées aux autres appareils. Le jeton reste dans le navigateur de l’appareil et n’est jamais exporté.

## Dictée avec l’IA

Avec une clé Gemini enregistrée, la dictée n’utilise plus la reconnaissance vocale de Safari : l’app enregistre ta voix, l’envoie à Gemini 3.8 Flash, qui comprend l’argot, les anglicismes et les noms de marques, puis supprime le fichier temporaire.

- **Dicter plusieurs idées** (accueil) : touche, dis toutes tes idées à la suite, puis touche encore. Chaque idée est séparée, titrée et rangée par thème. **Annuler** les retire toutes.
- **Dicter** (fiche « Capturer une idée ») : touche, parle, puis **Terminer**. Le texte est ajouté dans la fiche pour que tu le corriges avant d’enregistrer.

Les commandes vocales (**Parler à Atelier**, **Parler pour cette idée**) passent aussi par Gemini : touche, parle, touche encore. Le français et l’anglais mélangés sont transcrits mot pour mot, sans traduction. Un enregistrement est limité à 8 minutes. La reconnaissance vocale de Safari n’est plus utilisée : sans clé Gemini, l’app ouvre les options pour en ajouter une.

## Commandes vocales

Sur l’accueil, appuie sur **Parler à Atelier**, autorise le micro si Safari le demande, puis enchaîne les commandes. Appuie encore sur le bouton pour arrêter l’écoute. Par exemple :

- « Ajoute une idée : trois looks pour l’automne »
- « J’ai publié la vidéo sur le skincare »
- « J’ai déjà fait cette idée » pour la ranger dans **Terminées**
- « Supprime cette idée » pour la retirer ; le bouton **Annuler** permet de la restaurer
- « Montre les idées à tourner », « affiche les publiées », « ouvre les options »

Dans une fiche ouverte, **Parler pour cette idée** applique les commandes à cette fiche. Si la reconnaissance vocale du navigateur n’est pas disponible, l’app ouvre une zone où tu peux dicter avec le micro du clavier iPhone.

## Publier gratuitement avec GitHub Pages

1. Crée un dépôt GitHub public nommé `atelier` et téléverse les fichiers de ce dossier à la racine.
2. Dans **Settings → Pages**, choisis **Deploy from a branch**, la branche `main` et le dossier `/ (root)`, puis enregistre.
3. Quand GitHub Pages a terminé, ouvre l’adresse `https://TON-PSEUDO.github.io/atelier/` dans Safari sur l’iPhone.
4. Dans Safari, touche **Partager → Sur l’écran d’accueil**.

Si le dépôt porte un autre nom, le chemin de l’adresse changera aussi. GitHub Pages fournit une URL HTTPS, nécessaire pour le micro et l’installation PWA.

## Analyse IA gratuite

1. Crée une clé depuis [Google AI Studio](https://aistudio.google.com/app/apikey) et ne configure pas la facturation si tu veux rester à 0 €.
2. Dans l’app, ouvre `···`, colle la clé et enregistre-la sur cet appareil. Elle ne sera pas exportée dans la sauvegarde JSON ni publiée dans le dépôt.
3. Dans une nouvelle idée, choisis **Analyser une vidéo avec l’IA**, puis sélectionne le fichier vidéo depuis Photos ou Fichiers.

L’app envoie la vidéo à Gemini 3.8 Flash, demande un titre, un thème et un résumé, puis supprime le fichier temporaire de l’API après l’analyse. L’offre gratuite a des quotas susceptibles de changer. Les données envoyées à l’offre gratuite peuvent être utilisées par Google pour améliorer ses produits : évite les vidéos confidentielles ou non destinées à un service externe.

## À propos des liens sociaux

TikTok et Instagram ne donnent pas directement le fichier vidéo à l’app via leur lien. L’app conserve le lien dans l’idée, mais pour analyser les scènes et la voix, sélectionne le fichier vidéo original dans Photos ou Fichiers et colle le lien dans le même formulaire pour le garder avec l’idée.

## Sauvegarde

Dans le menu `···`, exporte les idées au format JSON. Pour retrouver le carnet sur un autre appareil, importe ce fichier sur celui-ci.
