Documentation API Garmin : https://developer.garmin.com/gc-developer-program/personal/swagger-docs/

Données disponibles :
   - Toutes les activités
   - VFC pour toutes les dates (vérifier le contenu)
   - Données de sommeil (vérifier le contenu)
   - Nombre de pas quotidient
   - Body batterie

Stack technique: 
- Angular pour l’interface, compilé en fichiers statiques.
- Electron 45 (Node V24.24.0) pour héberger l’interface et gérer la fenêtre, l’installation et le cycle de vie de l’application.
- Java lancé comme processus local par Electron au démarrage. Il expose une petite API HTTP accessible uniquement sur le PC.
- SQLite, lue et écrite par Java, pour les données locales.  Stockez la base dans %LOCALAPPDATA%, jamais dans le dossier d’installation.

Démarrage local/dev : 
   - npm start
   - npm run electron
   - mvnw spring-boot:run