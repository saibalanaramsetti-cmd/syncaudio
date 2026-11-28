# SyncTune — Listen together. Stay in sync.

**SyncTune** is a login-free, collaborative online and offline music-listening Progressive Web App (PWA). Open the app and immediately start listening—no signup, no login, no passwords, and no user accounts required.

---

## Core Listening Modes

1. **Online Group Listening** (`Supabase PostgreSQL` + `Supabase Realtime` + `Private Signed Storage`)
   - Create a private room with a 6-character code and shareable invitation link.
   - Host playback controls (play, pause, seek, next, previous) broadcast in real time.
   - Drift correction (±400 ms tolerance) + server clock offset calibration.
   - Private MP3 uploads (up to 25 MB) accessed via short-lived signed URLs.
   - Shared music queue and real-time room chat.

2. **Offline Personal Music Player** (`IndexedDB` + `HTML5 Audio API` + `Service Worker`)
   - Works 100% without internet after initial load/installation.
   - Multi-file MP3 selection and desktop drag-and-drop.
   - Automatic ID3v2 metadata & embedded album artwork extraction.
   - Search, sort, shuffle, repeat, volume, playlists, and recently played.

3. **Offline Group Listening (Mobile Hotspot / Local Wi-Fi)**
   - **Companion Local Relay Server** (`companion-server/server.mjs`): A zero-dependency Node.js HTTP + RFC 6455 WebSocket server that runs on the host's device over a mobile hotspot or local Wi-Fi. It serves the built PWA (`dist/`), streams host MP3s with HTTP Range support, calibrates device clocks, and syncs playback + chat with zero internet.
   - **Browser-Only WebRTC Peer Sync**: Manual/copy-paste Offer & Answer SDP exchange over local Wi-Fi/hotspot without external STUN/TURN servers.
   - *Honest Limitation*: Standard web browsers cannot independently bind a local LAN HTTP/WebSocket server or auto-discover hotspot peers without a companion process or manual signaling.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide React, React Router
- **Backend / Realtime (Online Mode)**: Supabase PostgreSQL, Supabase Realtime, Supabase Private Storage
- **Offline Persistence**: IndexedDB (`synctune-db`) + PWA Service Worker (`src/workers/service-worker.ts`)
- **Local Hotspot Relay**: Zero-dependency Node.js server (`companion-server/server.mjs`)

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase (Optional — required only for Online Group Listening)
1. Create a free-tier project at [supabase.com](https://supabase.com).
2. Run the SQL migrations in order in the Supabase SQL Editor:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_and_storage.sql`
3. Copy `.env.example` to `.env` and fill in your project URL and **anon** key:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   > Never place your Supabase `service_role` key in frontend `.env` files.

### 3. Run Development Server
```bash
npm run dev
```

### 4. Production Build & Preview
```bash
npm run build
npm run preview
```

---

## Running Offline Hotspot Group Listening

1. Enable a **Mobile Hotspot** on one device and connect friends' devices to that hotspot (or connect all devices to the same local Wi-Fi).
2. Build the frontend once (optional, allows friends to load SyncTune directly from the host IP without internet):
   ```bash
   npm run build
   ```
3. Start the zero-dependency Companion Relay Server on the host:
   ```bash
   npm run companion
   ```
4. The terminal prints your Hotspot/LAN IP (e.g., `http://192.168.43.1:4123` or `http://192.168.137.1:4123`).
5. Open SyncTune → **Hotspot Group** on each device, enter the `<host-ip>:4123`, share MP3s from the host, and listen together in sync.

---

## Privacy & Security Model (Login-Free)

- **No Accounts**: SyncTune generates a random `participantId` (`crypto.randomUUID()`) and stores your temporary display name only in your browser (`localStorage` + `IndexedDB`). Clearing browser data removes this identity.
- **Capability-Based Room Access**: Online rooms are private by default and protected by SHA-256 hashed `invite_token` and `host_token` capability headers (`x-room-token`, `x-host-token`) enforced by Postgres RLS policies.
- **Private Storage**: Uploaded MP3s are stored in a private `room-audio` bucket (25 MB max, MP3 MIME & header validated) and streamed only via temporary signed URLs.

---

## Deployment

Deploy the static `dist/` build to any HTTPS host (Vercel, Netlify, Cloudflare Pages, or GitHub Pages) so PWA installation and Service Workers work in production:
```bash
npm run build
```
Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting provider's environment variables.
