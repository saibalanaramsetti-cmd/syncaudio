# Working of This Project — SyncTune Architecture & Tech Stack

**SyncTune** (*"Listen together. Stay in sync."*) is a login-free, real-time collaborative music-listening Progressive Web App (PWA) designed so friends can play the same MP3 tracks simultaneously across multiple phones and laptops.

---

## 1. Technologies Used (What, Why & How)

### Frontend
- **React 19 + TypeScript** (`src/pages/`, `src/components/`, `src/context/SyncTuneContext.tsx`)
  - **Why:** Fast component-based UI with strict compile-time type safety so state, audio, and database payloads stay bug-free.
  - **How:** `SyncTuneProvider` holds the global audio engine, active room state, temporary identity, and sync loop so switching between pages (**Online Room**, **Shared Queue**, **Room Chat**, **Dashboard**) never stops the music.
- **Vite 6** (`vite.config.ts`)
  - **Why:** Instant local dev server (`--host` for phone testing) and fast production bundling into `dist/`.
- **Tailwind CSS v4 + Lucide React** (`src/index.css`)
  - **Why:** Rapid dark glassmorphism styling (`#09090d` background, violet/purple accents, responsive mobile + desktop layouts) and crisp vector icons.
- **React Router v7** (`src/App.tsx`)
  - **Why:** Client-side navigation across **Home**, **Dashboard**, **Online Room**, **Shared Queue**, **Room Chat**, and **Settings**, supported by `vercel.json` and `public/_redirects` for direct invite links.
- **HTML5 Audio API + Media Session API** (`src/hooks/useAudio.ts`)
  - **Why:** Native browser MP3 streaming without heavy third-party audio libraries, plus OS lock-screen controls.
  - **How:** Attaches a hidden `playsinline` `<audio>` element to `document.body`, waits for `loadedmetadata` before seeking on mobile, and registers `navigator.mediaSession` metadata and `play`/`pause` handlers so phones keep playing when tabs switch or the screen turns off.
- **ID3v2 Metadata & MP3 Validator** (`src/utils/audioMetadata.ts`)
  - **Why:** Extracts song title, artist, album, duration, and embedded album artwork directly in the browser before uploading, while enforcing the 25 MB limit and checking MP3/ID3 header bytes.

### Backend & Real-Time Layer (Supabase Free Tier)
- **Supabase PostgreSQL + Capability-Based RLS** (`supabase/migrations/001_initial_schema.sql`, `002_rls_and_storage.sql`)
  - **Why:** Free managed Postgres database without requiring user accounts or a custom backend server.
  - **How:** Instead of user login, rooms use a 6-character code (`invite_token_hash`) and a separate 48-character `host_token_hash` checked via `x-room-token` and `x-host-token` HTTP headers in Row-Level Security (RLS) policies. Only the host can control playback or delete the room.
- **Supabase Realtime (WebSocket Broadcast)** (`src/hooks/useRoom.ts`)
  - **Why:** Sub-50 ms real-time messaging across all connected phones and laptops.
  - **How:** Broadcasts `playback`, `queue_changed`, `chat_message`, `room_closed`, and `sync_ping`/`sync_pong` clock calibration packets directly over the room WebSocket channel, while Postgres stores the state for late joiners.
- **Supabase Private Storage (`room-audio` bucket)** (`src/services/tracks.ts`, `src/services/rooms.ts`)
  - **Why:** Shared cloud MP3 hosting so friends don't need the file on their own phone.
  - **How:** MP3s are stored in a private bucket (`room-audio/<room_id>/<track_id>.mp3`) and streamed using temporary 1-hour signed URLs (`createSignedUrl`). When the host clicks **End Room**, `closeOnlineRoom` deletes the files from Storage and deletes the room from Postgres.

### Browser Persistence & PWA
- **localStorage + IndexedDB** (`src/services/storage.ts`)
  - **Why:** Remembers your random `participantId`, temporary display name, and active room credentials without any login or database user profile.
- **Service Worker + Web App Manifest** (`src/workers/service-worker.ts`, `public/manifest.webmanifest`)
  - **Why:** Makes SyncTune installable as a PWA on phones and desktops while bypassing audio streams and Supabase APIs from UI caching.

---

## 2. Website Architecture

```text
+-------------------------------------------------------------------+
|                        USER'S BROWSER (PWA)                       |
|                                                                   |
|  UI Pages (Home, Dashboard, OnlineRoom, SharedQueue, Chat)        |
|        |                                                          |
|        v                                                          |
|  SyncTuneContext (Global State: Identity, Audio, Room, Sync)      |
|   |-- useAudio.ts (HTML5 <audio> + MediaSession lock-screen)      |
|   |-- usePlaybackSync.ts (40ms micro-nudge 0.95x/1.05x + seek)    |
|   |-- useRoom.ts (Realtime WebSocket + Host 1s heartbeat)         |
|   +-- storage.ts (localStorage/IndexedDB anonymous identity)      |
+------------------------+-------------------------+----------------+
                         |                         |
       WebSocket (Realtime Broadcast)      HTTPS REST + Signed URLs
       sync_ping/pong, playback,           (x-room-token, x-host-token)
       chat, queue_changed, room_closed            |
                         |                         |
                         v                         v
+-------------------------------------------------------------------+
|                        SUPABASE BACKEND                           |
|                                                                   |
|  Realtime Server       PostgreSQL + RLS         Private Storage   |
|  - Room WebSocket      - rooms                  - room-audio/     |
|  - Instant Broadcast   - room_members             <room>/<id>.mp3 |
|                        - tracks, queue          - 25MB MP3 limit  |
|                        - playback_state         - Signed URLs     |
|                        - messages                                 |
+-------------------------------------------------------------------+
```

### End-to-End Request Flow
1. **Open Site (Zero Login):** Browser loads the React app from Vercel/Netlify and generates a random `participantId` in `localStorage`.
2. **Create / Join Room:**
   - **Host** creates a room → gets a 6-character code (`code`) + private `hostToken`.
   - **Friends** enter the 6-character code → `join_room_by_code` RPC verifies the code hash and adds them to `room_members`.
3. **Clock Sync:** Each friend's browser sends `sync_ping` packets to the host over WebSocket, measures round-trip time, and locks onto the host's clock.
4. **Upload & Play:** Host uploads an MP3 → validated (≤ 25 MB, MP3 header) → stored in `room-audio` → added to `queue`. When Host presses **Play**, all devices fetch a signed URL, seek to the exact timestamp, and stay within **±40 ms** via the host's 1-second heartbeat.
5. **Auto-Advance & Cleanup:** When a track ends, the host automatically advances to the next track in `queue`. When the host clicks **End Room**, `room_closed` disconnects all devices at once and deletes the room's MP3s and database rows.
