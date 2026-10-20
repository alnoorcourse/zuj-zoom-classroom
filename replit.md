# ZUJ Zoom

A virtual classroom for Al-Zaytoonah University of Jordan with teacher/student access, live lessons, chat, participation controls, and saved lecture history.

## Run & Operate

- `pnpm --filter @workspace/zuj-zoom-classroom run dev` — run the classroom preview
- `pnpm --filter @workspace/zuj-zoom-classroom run serve` — run the Express server
- `pnpm run typecheck` — full typecheck across workspace packages
- Runtime storage defaults to `artifacts/zuj-zoom-classroom/data/db.json`; set `DATA_DIR` to move it.

## Stack

- pnpm workspaces and Node.js
- Classroom server: Express 4 + Socket.IO 4
- Client: HTML, CSS, and JavaScript with Tailwind CDN and browser WebRTC

## Where things live

- `artifacts/zuj-zoom-classroom/server.cjs` — classroom API, signaling, and persistence
- `artifacts/zuj-zoom-classroom/public/` — teacher, student, login, and shared browser clients
- `artifacts/zuj-zoom-classroom/data/` — runtime JSON storage; excluded from Git

## Architecture decisions

- The imported Express + Socket.IO app stays together so live-room state and signaling share one process.
- Classroom REST routes use `/classroom-api` because the workspace's shared API service owns `/api`.
- The app persists codes, lecture history, profiles, and sessions as JSON; active room state is memory-only.

## Product

Teachers create and broadcast lecture rooms; students join with a ZUJ student-domain email. Live rooms include video/audio signaling, chat, hand raises, moderation, attendance history, and CSV export.

## User preferences

No additional preferences recorded.

## Gotchas

- Login checks email domain only; it does not verify identity or provide SSO.
- Teacher-hosted peer-to-peer video is intended for small classes (about 10–25 students).
- Restarting the server ends live room state. Use persistent storage for `DATA_DIR` if lecture records must survive deployment restarts.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
