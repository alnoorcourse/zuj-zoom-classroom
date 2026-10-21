---
name: ZUJ Zoom UI scope
description: User-stated boundary for portal redesign work in the ZUJ Zoom project.
---

When changing ZUJ Zoom's interface, preserve existing backend behavior, the `data/db.json` structure, Socket.IO handlers, and room-code validation unless the user explicitly asks otherwise.

**Why:** The user explicitly required these boundaries while requesting a modern LMS redesign.

**How to apply:** Keep redesign work in the frontend; any new data needed for a view should use additive, read-only endpoints that reuse existing stored data rather than changing persistence or room protocols.
