const path = require("path");
const http = require("http");
const express = require("express");
const { WebSocketServer } = require("ws");
const { Room } = require("./Room");
const { sendError } = require("./protocol");

const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.static(path.join(__dirname, "..", "public")));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const room = new Room();

wss.on("connection", (ws) => {
  ws.on("message", (raw) => {
    let message;
    try {
      message = JSON.parse(raw);
    } catch {
      return sendError(ws, "Message invalide (JSON attendu).");
    }

    if (!message || typeof message.type !== "string") {
      return sendError(ws, "Message invalide (champ type manquant).");
    }

    const payload = message.payload && typeof message.payload === "object" ? message.payload : {};
    room.handleMessage(ws, message.type, payload);
  });

  ws.on("close", () => room.handleDisconnect(ws));
});

server.listen(PORT, () => {
  console.log(`Serveur lancé sur http://localhost:${PORT}`);
});
