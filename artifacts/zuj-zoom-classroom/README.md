# ZUJ Zoom (MVP Demo)

Virtual classroom for Al-Zaytoonah University of Jordan (Express + Socket.io + Tailwind CDN).

## Run in this Replit project
Start the **ZUJ Zoom** web artifact and open its preview over HTTPS so camera and microphone permissions work.

## Run locally
    npm install
    npm start        # http://localhost:3000

## Try it
1. Teacher: log in with any email NOT ending in @std-zuj.edu.jo (e.g. dr@zuj.edu.jo).
   Create a code (e.g. "Nursing Fundamentals", "Section 10", code skk7) and press "Start broadcast".
2. Student (second window/browser): log in with an email ending in @std-zuj.edu.jo, enter the code skk7.
3. Teacher presses "End stream" -> students are removed, the lecture is saved under History
   (attendance %, join/leave times, hand raises, chat messages) with CSV export.

## Storage
Lecture codes, lecture history, profile photos and login sessions are saved to data/db.json
(set DATA_DIR to change the folder). Replit's Run mode keeps this file; autoscale Deployments
have a temporary filesystem, so use a Reserved VM deployment (or an external database) to keep data.
Live room state (who is online right now) is in memory only.

## MVP notes
Login is domain matching only (@std-zuj.edu.jo for students), no SSO/verification.
Video is peer-to-peer with the teacher as hub: fine for ~10-25 students per lecture.

## Live media
- Microphone and camera access are requested when joining; the microphone uses browser echo cancellation, noise suppression, and automatic gain control.
- Screen sharing requires browser support for `getDisplayMedia`. Unsupported mobile browsers can share a public document/page link instead.
- Audio output switching depends on `HTMLMediaElement.setSinkId`; many mobile browsers do not expose earpiece routing.
- WebRTC currently uses STUN only, without a TURN relay. Restrictive networks may prevent peer-to-peer media connections.
- The whiteboard annotations are live overlays and are not saved with lecture history.
