"use strict";

const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { spawn } = require("node:child_process");
const path = require("node:path");
const { WebSocket } = require("ws");

const PORT = 18099;
const ALICE = { type: "hello", uuid: "uuid-alice", name: "Alice", title: "Guide" };
let server;

before(async () => {
  server = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ["ignore", "pipe", "inherit"]
  });
  await once(server.stdout, "data");
});

beforeEach(() => waitForPlayers(0));
after(() => server.kill());

async function connect(t) {
  const socket = new WebSocket(`ws://127.0.0.1:${PORT}/presence`);
  socket.on("error", () => {});
  t.after(() => socket.terminate());
  await once(socket, "open");
  return socket;
}

async function nextRoster(socket) {
  const [raw] = await once(socket, "message", { signal: AbortSignal.timeout(2000) });
  return JSON.parse(raw.toString()).players;
}

async function health() {
  const response = await fetch(`http://127.0.0.1:${PORT}/health`);
  return response.json();
}

async function waitForPlayers(count) {
  const deadline = Date.now() + 2000;
  while ((await health()).players !== count) {
    assert.ok(Date.now() < deadline, `${count} joueur(s) attendu(s)`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

test("diffuse la liste à l'arrivée puis au départ d'un joueur", async (t) => {
  const observer = await connect(t);
  const alice = await connect(t);

  const joined = nextRoster(observer);
  alice.send(JSON.stringify(ALICE));
  assert.deepEqual(await joined, [
    { uuid: "uuid-alice", name: "Alice", title: "Guide", badge: "minerite" }
  ]);

  const left = nextRoster(observer);
  alice.close();
  assert.deepEqual(await left, []);
});

test("tronque les champs trop longs", async (t) => {
  const socket = await connect(t);
  const roster = nextRoster(socket);
  socket.send(JSON.stringify({ ...ALICE, name: "a".repeat(50), title: "b".repeat(50) }));
  const [player] = await roster;
  assert.equal(player.name.length, 16);
  assert.equal(player.title.length, 24);
});

test("ignore les messages invalides sans fermer la connexion", async (t) => {
  const socket = await connect(t);
  for (const raw of ["null", "42", "pas du json", '{"type":"autre"}', '{"type":"hello"}']) {
    socket.send(raw);
  }
  const roster = nextRoster(socket);
  socket.send(JSON.stringify(ALICE));
  assert.equal((await roster).length, 1);
});

test("survit à une trame WebSocket corrompue", async (t) => {
  const socket = await connect(t);
  const closed = once(socket, "close");
  socket._socket.write(Buffer.from([0xff, 0xff, 0, 0, 0, 0]));
  await closed;
  assert.equal((await health()).ok, true);
});

test("rejette un message de plus de 4 Kio", async (t) => {
  const socket = await connect(t);
  const closed = once(socket, "close");
  socket.send("x".repeat(5000));
  const [code] = await closed;
  assert.equal(code, 1009);
});
