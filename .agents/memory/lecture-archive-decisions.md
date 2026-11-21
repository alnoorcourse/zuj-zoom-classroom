---
name: Lecture archive boundaries
description: Product decisions for keeping lecture recordings private while avoiding a migration of the live classroom.
---

The lecture archive is an additive subsystem: use verified Replit identity, PostgreSQL archive metadata, and private App Storage. Do not replace the classroom's existing login/session flow. Students may access recordings only when their email appears in the matching lecture attendance history; teachers may access their own recordings.

**Why:** The user approved adding cloud archive prerequisites in parallel while preserving the running classroom and its current account flow.

**How to apply:** Keep archive authentication and recording permissions separate from classroom Socket.IO sessions. Never publish recording objects publicly or change the live classroom's JSON data model to support the archive.
