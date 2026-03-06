# Pong — Multiplayer

Classic Pong with **local 2-player** (same keyboard) and **online 2-player** (both players join the same game).

## Local 2-Player

1. Open `index.html` in a browser (double-click or `file://`).
2. Click **Start game**.
3. **Player 1:** `W` / `S` — **Player 2:** `↑` / `↓`.
4. First to **7** points wins.

## Online 2-Player

1. **Start the server** (serves the game and WebSocket on one port):

   ```bash
   cd pong
   npm install
   npm start
   ```

2. **Open the game:** Go to **http://localhost:8765** in your browser (two tabs or two devices on the same network).
3. In both tabs: switch to **Online 2P** → leave the server address as-is (or use the host’s IP if on another device) → each tab clicks **Join game**. The first to join becomes Player 1, the second becomes Player 2.
4. When both have joined, you’ll see “Opponent found!” Either player can click **Start game**. Player 1 uses W/S, Player 2 uses ↑/↓.
5. First to **7** points wins.

The server serves the game at `http://localhost:8765` and the WebSocket at `ws://localhost:8765/ws`. If you open the page from the server, the WebSocket URL is filled in automatically.

## Files

- `index.html` — Game UI and logic (local + WebSocket client).
- `server.js` — HTTP server (serves the game) + WebSocket server at `/ws` (authoritative game state).
- `package.json` — Node dependency (`ws`).

## Playing with someone on the same WiFi (LAN)

**On the computer that runs the server (the host):**

1. Start the server: `cd pong` then `npm start`.
2. Find your PC’s IP address on the LAN:
   - **Windows:** Open Command Prompt or PowerShell and run `ipconfig`. Look for **IPv4 Address** under your WiFi adapter (e.g. `192.168.1.105`).
   - **Mac/Linux:** In Terminal run `ifconfig` or `ip addr` and find the inet address for your Wi‑Fi interface (e.g. `192.168.1.105`).
3. (Optional) If the other person cannot connect, allow port **8765** through your firewall:
   - **Windows:** Windows Security → Firewall → Advanced → Inbound rules → New rule → Port → TCP 8765 → Allow.
4. Tell the other person to open in their browser: **http://YOUR_IP:8765**  
   Example: if your IP is `192.168.1.105`, they open **http://192.168.1.105:8765**.

**Both players:** Click **Online 2P** → (the other person uses the server URL shown, e.g. `ws://192.168.1.105:8765/ws`) → **Join game** in both tabs/devices → when you see “Opponent found!”, either can click **Start game**.

## Tips

- **Same PC:** Open http://localhost:8765 in two tabs → Online 2P → both click Join game → either click Start game.
- **Same WiFi:** Host runs the server and shares `http://<host-IP>:8765`; the other opens that URL and both join as above.
