# Echoes of Night — Online Multiplayer prototype

## What is included
- Browser-based 3D forest prototype.
- Online room codes.
- Two selectable teams (A and B).
- No hard-coded team/player-count cap; practical capacity depends on the Render instance and network.
- Player movement synchronization and shared page collection state.

## Run locally
1. Install Node.js 18 or newer.
2. In this folder run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000` in two or more browser windows.
5. Create a room in one window; join with the room code in the others.

## Deploy to Render
1. Push the contents of this folder to a new GitHub repository.
2. In Render choose **New > Web Service** and connect the repository.
3. Runtime: Node. Build command: `npm install`. Start command: `npm start`.
4. Deploy. Open the Render URL; create a room and share the generated code.

Render Web Services support WebSockets. Keep the service running while playing.

## Prototype limitations
This is an early multiplayer prototype, not a production-ready competitive game. It has no accounts, matchmaking, moderation, anti-cheat, persistent stats, voice chat, or server-authoritative movement/monster simulation. The room server relays player coordinates and page collection events; use trusted friends while testing. "Unlimited" means no fixed team-size setting in the game UI, not literally infinite capacity. Real capacity is limited by hosting resources and should be load-tested before public launch.
