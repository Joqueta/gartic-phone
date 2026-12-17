const { randomUUID } = require("crypto");
const { CLIENT, SERVER, send, sendError } = require("./protocol");

const PSEUDO_MAX_LENGTH = 20;
const MIN_PLAYERS = 2;

const PHASE = {
  LOBBY: "lobby",
  PLAYING: "playing",
  RESULTS: "results",
};

class Room {
  constructor() {
    this.players = new Map();
    this.phase = PHASE.LOBBY;
    this.order = [];
  }

  handleMessage(ws, type, payload) {
    if (type === CLIENT.JOIN) {
      return this.join(ws, payload);
    }

    const player = this.getPlayer(ws);
    if (!player) {
      return sendError(ws, "Vous devez d'abord rejoindre la partie.");
    }

    switch (type) {
      case CLIENT.READY:
        return this.setReady(player, payload);
      default:
        return sendError(ws, `Type de message inconnu : ${type}`);
    }
  }

  handleDisconnect(ws) {
    const player = this.getPlayer(ws);
    if (!player) return;

    this.players.delete(player.id);
    console.log(`[room] ${player.pseudo} est parti (${this.players.size} joueur(s))`);
    this.broadcastLobbyState();

    this.tryStartGame();
  }

  join(ws, payload) {
    if (ws.playerId) {
      return sendError(ws, "Vous avez déjà rejoint la partie.");
    }

    const pseudo = typeof payload.pseudo === "string" ? payload.pseudo.trim() : "";
    if (!pseudo) {
      return sendError(ws, "Le pseudo est obligatoire.");
    }
    if (pseudo.length > PSEUDO_MAX_LENGTH) {
      return sendError(ws, `Le pseudo ne doit pas dépasser ${PSEUDO_MAX_LENGTH} caractères.`);
    }
    if (this.isPseudoTaken(pseudo)) {
      return sendError(ws, "Ce pseudo est déjà pris.");
    }

    const player = {
      id: randomUUID(),
      pseudo,
      ready: false,
      connected: true,
      waiting: this.phase !== PHASE.LOBBY,
      ws,
    };

    this.players.set(player.id, player);
    ws.playerId = player.id;

    console.log(`[room] ${pseudo} a rejoint (${this.players.size} joueur(s))`);
    send(ws, SERVER.WELCOME, { playerId: player.id });
    this.broadcastLobbyState();
  }

  setReady(player, payload) {
    if (this.phase !== PHASE.LOBBY) {
      return sendError(player.ws, "La partie a déjà commencé.");
    }
    if (typeof payload.ready !== "boolean") {
      return sendError(player.ws, "Le champ ready doit être true ou false.");
    }

    player.ready = payload.ready;
    console.log(`[room] ${player.pseudo} est ${player.ready ? "prêt" : "pas prêt"}`);
    this.broadcastLobbyState();
    this.tryStartGame();
  }

  tryStartGame() {
    if (this.phase !== PHASE.LOBBY) return;

    const active = this.activePlayers();
    if (active.length < MIN_PLAYERS) return;
    if (!active.every((p) => p.ready)) return;

    this.startGame(active);
  }

  startGame(active) {
    this.phase = PHASE.PLAYING;
    this.order = shuffle(active.map((p) => p.id));

    const names = this.order.map((id) => this.players.get(id).pseudo).join(", ");
    console.log(`[room] la partie démarre avec ${names}`);
    this.broadcastLobbyState();

  }

  activePlayers() {
    return [...this.players.values()].filter((p) => p.connected && !p.waiting);
  }

  getPlayer(ws) {
    return ws.playerId ? this.players.get(ws.playerId) : undefined;
  }

  isPseudoTaken(pseudo) {
    const wanted = pseudo.toLowerCase();
    for (const p of this.players.values()) {
      if (p.pseudo.toLowerCase() === wanted) return true;
    }
    return false;
  }

  publicPlayers() {
    return [...this.players.values()].map(({ id, pseudo, ready, connected, waiting }) => ({
      id,
      pseudo,
      ready,
      connected,
      waiting,
    }));
  }

  broadcast(type, payload) {
    for (const p of this.players.values()) {
      if (p.connected) send(p.ws, type, payload);
    }
  }

  broadcastLobbyState() {
    this.broadcast(SERVER.LOBBY_STATE, {
      phase: this.phase,
      players: this.publicPlayers(),
    });
  }
}

function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

module.exports = { Room, PHASE };