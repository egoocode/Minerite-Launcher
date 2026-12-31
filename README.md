# Minerite Launcher

[![CI](https://github.com/egoocode/Minerite-Launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/egoocode/Minerite-Launcher/actions/workflows/ci.yml)
[![Dernière version](https://img.shields.io/github/v/release/egoocode/Minerite-Launcher?label=version)](https://github.com/egoocode/Minerite-Launcher/releases/latest)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

Launcher Windows de **Minerite** (`play.minerite.fr`), un serveur Minecraft français
de minage : connexion Microsoft, installation du jeu et accès direct au serveur.

![Écran d'accueil du launcher Minerite](docs/launcher.png)

## Fonctionnalités

- **Connexion Microsoft**, avec plusieurs comptes.
- **Java intégré** : rien à installer à côté.
- **Installation automatique** de Fabric, des mods et du pack de textures du serveur.
- **Gestion des packs et des mods** depuis l'interface.
- **Réglages** : mémoire, résolution, dossier du jeu, arguments JVM.
- **Présence Minerite** : un indicateur en jeu signale les joueurs qui utilisent le launcher.

## Installation

1. Télécharge `Minerite.Launcher.Setup.exe` depuis la
   [dernière version](https://github.com/egoocode/Minerite-Launcher/releases/latest).
2. Lance l'installeur, puis connecte ton compte Microsoft.
3. Clique sur **Jouer**.

Il faut un compte possédant Minecraft: Java Edition.

## Contenu du dépôt

Ce dépôt contient le code du **service de présence** et distribue les installeurs du
launcher. Le code source de l'application n'y est pas encore publié.

| Fichier | Rôle |
| --- | --- |
| [`server.js`](server.js) | Service de présence (Node.js, WebSocket) |
| [`test/`](test) | Tests automatisés |

## Service de présence

Le mod client du launcher se connecte au service, qui diffuse à tous la liste des joueurs
connectés. Le serveur Minecraft n'a rien à installer et rien n'est stocké sur disque.

### Développement

Node.js 20 ou plus récent est requis.

```bash
npm ci
npm test
npm start
```

Le service écoute sur le port `10000`, ou sur celui de la variable `PORT`.

### Protocole

| Point d'accès | Description |
| --- | --- |
| `GET /health` | État du service : `{"ok":true,"players":0}` |
| `WS /presence` | Canal de présence, messages JSON de 4 Kio maximum |

Le client s'annonce :

```json
{ "type": "hello", "uuid": "…", "name": "Pseudo", "title": "Guide" }
```

À chaque arrivée ou départ, le service envoie la liste complète :

```json
{ "type": "roster", "players": [{ "uuid": "…", "name": "Pseudo", "title": "Guide", "badge": "minerite" }] }
```

Les identités sont déclarées par le client et ne sont pas vérifiées : la présence est
purement cosmétique et ne doit servir à accorder aucun droit.

### Déploiement sur Render

| Réglage | Valeur |
| --- | --- |
| Root Directory | *(vide)* |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/health` |

## Licence

Le code de ce dépôt est distribué sous licence [MIT](LICENSE).

Minerite est un projet indépendant, ni approuvé par Mojang ou Microsoft, ni associé à eux.
