# Protocole WebSocket

Tous les messages sont du JSON de la forme :

```json
{ "type": "nom_du_message", "payload": { } }
```

Le serveur fait autorité : il décide des étapes, des timers et de l'attribution des chaînes. Le client envoie des actions et affiche ce que le serveur lui dit.


---

## Client → Serveur

### `join`
Rejoindre la partie.

```json
{ "type": "join", "payload": { "pseudo": "Alice" } }
```

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `pseudo` | string | oui | 1 à 20 caractères, unique (sans tenir compte des majuscules) |
| `playerId` | string | non | (J6) renvoyé lors d'une reconnexion pour retrouver sa place |
| `roomCode` | string | non | (J7, bonus) code de la room à rejoindre |

### `ready`
Se déclarer prêt ou pas prêt (seulement dans le lobby).

```json
{ "type": "ready", "payload": { "ready": true } }
```

### `submit`
Envoyer sa réponse pour l'étape en cours.

```json
{ "type": "submit", "payload": { "content": "chat" } }
```

- Étape `word` ou `guess` : `content` est un texte.
- Étape `draw` : `content` est l'image en dataURL (`data:image/jpeg;base64,...`).

### `new_round`
Lancer une nouvelle manche depuis l'écran des résultats.

```json
{ "type": "new_round", "payload": {} }
```

---

## Serveur → Client

### `welcome`
Réponse à un `join` réussi. Le client garde le `playerId` dans le `localStorage`.

```json
{ "type": "welcome", "payload": { "playerId": "3f2c9a1e-..." } }
```

### `lobby_state`
Envoyé à tous les joueurs à chaque changement de la liste (arrivée, départ, prêt, déconnexion).

```json
{
  "type": "lobby_state",
  "payload": {
    "phase": "lobby",
    "players": [
      { "id": "3f2c...", "pseudo": "Alice", "ready": true, "connected": true, "waiting": false },
      { "id": "8b1d...", "pseudo": "Bob", "ready": false, "connected": true, "waiting": false }
    ]
  }
}
```

- `phase` : `lobby`, `playing` ou `results`.
- `connected: false` : joueur déconnecté, en délai de grâce (J6).
- `waiting: true` : joueur arrivé pendant une manche, il jouera la suivante.

### `step_start`
Début d'une étape, envoyé individuellement à chaque joueur.

```json
{
  "type": "step_start",
  "payload": {
    "step": 1,
    "totalSteps": 4,
    "kind": "draw",
    "input": "chat",
    "deadline": 1766000000000
  }
}
```

| Champ | Description |
|---|---|
| `step` | numéro de l'étape, à partir de 0 |
| `totalSteps` | nombre total d'étapes (= nombre de joueurs) |
| `kind` | `word` (étape 0), puis `draw` et `guess` en alternance |
| `input` | ce que le joueur doit traiter : `null` pour `word`, un texte pour `draw`, un dataURL pour `guess` |
| `deadline` | timestamp en millisecondes (heure du serveur) de fin de l'étape |

Le client calcule le temps restant à partir de `deadline`. Il n'a pas de timer indépendant.

### `step_progress`
Envoyé à tous à chaque soumission.

```json
{ "type": "step_progress", "payload": { "submittedCount": 2, "total": 4 } }
```

### `results`
Fin de la manche : une chaîne par mot de départ.

```json
{
  "type": "results",
  "payload": {
    "chains": [
      [
        { "author": "Alice", "kind": "word", "content": "chat" },
        { "author": "Bob", "kind": "draw", "content": "data:image/jpeg;base64,..." },
        { "author": "Chloé", "kind": "guess", "content": "tigre" }
      ]
    ]
  }
}
```

### `error`
Une action a été refusée.

```json
{ "type": "error", "payload": { "message": "Ce pseudo est déjà pris." } }
```

---

## Rotation des chaînes

Avec N joueurs dans la manche (ordre mélangé au démarrage), il y a N chaînes et N étapes.

À l'étape `k`, le joueur d'indice `i` travaille sur la chaîne `(i + k) % N`.

- Étape 0 : chaque joueur écrit le mot de départ de sa propre chaîne.
- Étapes suivantes : chaque joueur reçoit le dernier élément d'une autre chaîne.
- Au bout de N étapes, chaque joueur est passé une seule fois sur chaque chaîne.
