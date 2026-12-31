"use strict";

const http = require("http");
const { WebSocketServer, WebSocket } = require("ws");

const PORT = Number(process.env.PORT || 10000);
const players = new Map();

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function roster() {
  return [...players.values()].map(({ uuid, name, title, badge }) => ({ uuid, name, title, badge }));
}

function broadcastRoster() {
  const message = JSON.stringify({ type: "roster", players: roster() });
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(message);
  }
}

const server = http.createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ ok: true, players: players.size }));
    return;
  }
  response.writeHead(404, { "content-type": "application/json" });
  response.end(JSON.stringify({ error: "not_found" }));
});

const wss = new WebSocketServer({ server, path: "/presence", maxPayload: 4096 });

wss.on("connection", (socket) => {
  let uuid = null;

  // Sans écouteur, une trame invalide ferait tomber tout le processus ; ws ferme déjà la connexion.
  socket.on("error", (error) => console.warn(`Connexion fermée : ${error.message}`));

  socket.on("message", (raw) => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return; }
    if (message?.type !== "hello") return;

    const nextUuid = cleanText(message.uuid, 64);
    const name = cleanText(message.name, 16);
    if (!nextUuid || !name) return;

    if (uuid && uuid !== nextUuid && players.get(uuid)?.socket === socket) players.delete(uuid);
    uuid = nextUuid;
    players.set(uuid, {
      socket,
      uuid,
      name,
      title: cleanText(message.title, 24),
      badge: "minerite"
    });
    broadcastRoster();
  });

  socket.on("close", () => {
    if (uuid && players.get(uuid)?.socket === socket) {
      players.delete(uuid);
      broadcastRoster();
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Minerite presence service listening on port ${PORT}`);
});
