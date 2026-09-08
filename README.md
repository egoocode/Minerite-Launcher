# Service de présence Minerite

Service WebSocket utilisé par les launchers Minerite pour partager les badges
et titres entre les joueurs qui l'utilisent. Le serveur Minecraft n'a rien à installer.

## Render

- **Root Directory** : `presence-service`
- **Build Command** : `npm install`
- **Start Command** : `npm start`
- **Environment Variables** : aucune

Une fois déployé, utilise l'URL Render fournie (par exemple
`https://minerite-presence.onrender.com`). Le launcher utilisera l'équivalent
WebSocket : `wss://minerite-presence.onrender.com/presence`.

## Vérification

Ouvre `/health` après le déploiement. La réponse doit contenir `"ok":true`.
