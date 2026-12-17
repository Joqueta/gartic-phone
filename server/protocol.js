const { WebSocket } = require("ws");

const CLIENT = {
  JOIN: "join",
  READY: "ready",
  SUBMIT: "submit",
  NEW_ROUND: "new_round",
};

const SERVER = {
  WELCOME: "welcome",
  LOBBY_STATE: "lobby_state",
  STEP_START: "step_start",
  STEP_PROGRESS: "step_progress",
  RESULTS: "results",
  ERROR: "error",
};

function send(ws, type, payload = {}) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({ type, payload }));
}

function sendError(ws, message) {
  send(ws, SERVER.ERROR, { message });
}

module.exports = { CLIENT, SERVER, send, sendError };
