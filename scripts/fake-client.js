const readline = require("readline");
const { WebSocket } = require("ws");

const pseudo = process.argv[2] || `Bot${Math.floor(Math.random() * 1000)}`;
const url = process.env.WS_URL || "ws://localhost:3000";

const ws = new WebSocket(url);

ws.on("open", () => {
  console.log(`[${pseudo}] connecté à ${url}`);
  ws.send(JSON.stringify({ type: "join", payload: { pseudo } }));
});

ws.on("message", (raw) => {
  const { type, payload } = JSON.parse(raw);
  console.log(`[${pseudo}] <- ${type}`, JSON.stringify(payload));
});

ws.on("close", () => {
  console.log(`[${pseudo}] déconnecté`);
  process.exit(0);
});

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", (line) => {
  if (line.trim()) ws.send(line.trim());
});
