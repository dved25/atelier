# Atelier

Carnet de contenu installable comme une app sur iPhone. Les notes sont conservées dans le navigateur de l’appareil. L’analyse vidéo utilise l’offre gratuite de Gemini et nécessite une clé API Google AI Studio personnelle.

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
