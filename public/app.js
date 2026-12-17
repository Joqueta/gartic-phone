let socket = connect();

const screenPseudo = document.getElementById("screen-pseudo");
const screenLobby = document.getElementById("screen-lobby");
const errorEl = document.getElementById("error");
const playersEl = document.getElementById("players");

function connect() {
  const ws = new WebSocket("ws://" + location.host);

  ws.onmessage = function (event) {
    const message = JSON.parse(event.data);

    switch (message.type) {
      case "welcome":
        onWelcome(message.payload);
        break;
      case "lobby_state":
        onLobbyState(message.payload);
        break;
      case "error":
        onError(message.payload);
        break;
    }
  };

  ws.onclose = function () {
    if (socket !== ws) return;
    playersEl.innerHTML = "";
    showPseudo();
    showError("Tu es déconnecté.");
  };

  return ws;
}

function send(type, payload) {
  socket.send(JSON.stringify({ type: type, payload: payload }));
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
}

function showPseudo() {
  screenLobby.classList.add("hidden");
  screenPseudo.classList.remove("hidden");
}

function showLobby() {
  screenPseudo.classList.add("hidden");
  screenLobby.classList.remove("hidden");
  errorEl.classList.add("hidden");
}

function onWelcome(payload) {
  localStorage.setItem("playerId", payload.playerId);
  showLobby();
}

function onLobbyState(payload) {
  playersEl.innerHTML = "";

  for (let i = 0; i < payload.players.length; i++) {
    const player = payload.players[i];
    const li = document.createElement("li");
    li.textContent = player.pseudo;
    playersEl.appendChild(li);
  }

  showLobby();
}

function onError(payload) {
  showError(payload.message);
}

document.getElementById("join-form").onsubmit = function (event) {
  event.preventDefault();
  const pseudo = document.getElementById("pseudo").value.trim();

  if (socket.readyState === WebSocket.OPEN) {
    send("join", { pseudo: pseudo });
    return;
  }

  socket = connect();
  socket.onopen = function () {
    send("join", { pseudo: pseudo });
  };
};

document.getElementById("leave-button").onclick = function () {
  socket.close();
};
