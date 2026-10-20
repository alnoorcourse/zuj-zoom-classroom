---
name: Web preview routing
description: Routing lesson for imported standalone web servers in this Replit project.
---

Use a registered web artifact service for visitor-facing routes. A process started with a standalone workflow can listen on its expected port yet still return proxy 404/502 responses if it is not represented by an artifact service.

**Why:** The imported ZUJ Zoom server started successfully as a custom workflow but was not reachable in the Replit preview until it ran under the artifact-owned web service.

**How to apply:** When importing Express or Socket.IO apps, bind the server to the artifact service's configured port and verify through the preview proxy, rather than relying only on a successful local port check.
