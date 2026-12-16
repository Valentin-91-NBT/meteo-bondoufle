# Station météo Bondoufle — PWA

## Contenu
- `index.html`, `styles.css`, `app.js` : interface et logique de la station.
- `manifest.json` : configuration installable PWA.
- `sw.js` : cache de l'application pour ouverture hors connexion (les données météo et le radar nécessitent Internet).
- `icons/` : icônes SVG.

## Installation sur Android
1. Héberger le contenu du dossier sur un site HTTPS (par exemple GitHub Pages, Netlify ou un hébergement personnel).
2. Ouvrir l'adresse HTTPS dans Chrome sur la tablette Android.
3. Utiliser le menu Chrome > **Installer l'application** ou **Ajouter à l'écran d'accueil**.
4. Lancer l'application depuis son icône. Pour un affichage mural, passer la tablette en paysage et activer le mode écran toujours allumé / épinglage d'application selon le modèle.

Un service worker et l'installation PWA nécessitent HTTPS (ou localhost pour les tests).

## Localisation
Coordonnées configurées : Bondoufle, Essonne (approx. 48.616, 2.378). Pour affiner au niveau exact de la maison, modifier `LAT` et `LON` au début de `app.js`.

## Sources et limites
- Prévisions : Open-Meteo, actualisation automatique toutes les 10 minutes.
- Radar : RainViewer, rafraîchissement des métadonnées toutes les 5 minutes. Les images disponibles et leur historique dépendent de la couverture radar et du service.
- Fond de carte : OpenStreetMap.
- Le radar montre les images disponibles et ne garantit pas une prévision de pluie future. Si RainViewer expose une couche `nowcast`, elle est ajoutée à la chronologie.
- L'API RainViewer gratuite est prévue pour un usage personnel/éducatif et demande une attribution visible. Vérifier ses conditions si le projet est partagé ou utilisé commercialement.

## Dépannage
- Si le radar est vide : vérifier la connexion Internet et recharger l'application.
- Si l'installation n'apparaît pas : vérifier que le site est en HTTPS.
- Si l'app ne se met pas à jour après modification : fermer l'app, recharger Chrome, ou supprimer les données du site pour réinitialiser le cache.
- Mise à jour de la station météo Bondoufle
