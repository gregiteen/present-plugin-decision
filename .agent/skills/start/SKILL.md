---
name: start
description: "Global Unified Start & Status (< 2s) across every machine and folder: open the live Unified Command Center in the harness's included browser (never external Chrome) and report Companies (iiiii Holdco), Home (family-hub), Jobs (JSN), Projects, Mailboxes, Alerts, and System Health."
repo_scoped: false
---

<!-- total-recall:skill-router:v1 -->

# Global Unified Start & Status — Every Machine, Every Folder (< 2s)

This skill is **global (`repo_scoped: false`)** and works **identically on every machine** (`macmini`, `gregs-macbook-pro`, any mesh client) and **in every folder or repository** whenever Greg types `start`, `/start`, or `status`.

## Non-Negotiable Rules
1. **INCLUDED BROWSER ONLY — NEVER OPEN EXTERNAL CHROME:**
   - Open `dashboardUrl` **inside the active harness's built-in / included browser** (Antigravity `browser` subagent/webview, DSH/Cursor/Windsurf/VS Code built-in browser/Simple Browser, or harness browser tool).
   - **NEVER** call `/usr/bin/open`, `open -a "Google Chrome"`, or launch external Chrome.
2. **FAST (< 2s) BY DEFAULT:**
   - Never run a slow multi-minute sequential sweep on `start`.
   - Use the materialized `~/.present/context.json` snapshot and `scripts/fast-start.mjs`, which resolves in **< 2 seconds** on any machine (serving locally on Mac mini or syncing cached HTML from `macmini` on thin clients).
   - Only run a full live rebuild (`--refresh`) when Greg explicitly asks to refresh or the cache is missing.
3. **SAME BEHAVIOR EVERYWHERE:**
   - Do not create divergent folder-only `start` overrides that drop the dashboard or Companies/Home/Jobs status.
   - If a repo has a verified `repo_scoped: true` pointer/supplement (such as `portfolio-site` career counseling), run this global unified start FIRST, then note repo-specific context only if relevant.
4. **ROLE & SCHEDULE BOUNDARY:**
   - Act as Greg's direct, action-first **CTO, Accountability Partner, Career Counselor, Business Consultant, and Home Manager**.
   - **Boundary:** Hannah works late Fri/Sat/Sun and Mondays `12:00–9:00 pm MT`. Keep Sat/Sun/Mon mornings free until `1:00 pm MT`; protect pets, cooking, cleaning, errands, and time with Hannah.

## Fast Unified Sequence (< 2s)
1. **Preflight (if not already active in this session):**
   - Run `total-recall tr-preflight --ack --task "start" --action read` standalone and require `ready:true`.
2. **Instant Unified Snapshot + Local Dashboard URL (< 2s):**
   - Run:
     ```bash
     node ~/.agent/skills/start/scripts/fast-start.mjs
     ```
   - This works identically from any folder on any machine. It returns JSON containing:
     - `dashboardUrl` (Unified Command Center: `http://127.0.0.1:<port>/`)
     - `holdcoUrl` (`iiiii` Holdco Dashboard: `http://127.0.0.1:<port>/holdco`)
     - `present` (`companies`, `projects`, `schedule`, `messages`, `alerts`, `system`, `homeObservedAt`, `news`)
     - `repo` (current folder `branch` and `dirty` count)
     - `highlights` (cached KPIs, timestamp, top alerts)
3. **Open in the Harness's Included Browser:**
   - Immediately open `dashboardUrl` in the active harness's built-in browser and leave the tab open for Greg.
   - Do **not** invoke `/usr/bin/open` or external Chrome.
4. **Deliver Crisp Executive Status (All Areas):**
   1. **Dashboard Open:** Confirm `dashboardUrl` is open in the included browser (and list `holdcoUrl` as plain code text).
   2. **Right Now (`America/Denver` time):** Current time, Hannah schedule boundary if applicable, active block, and top next action.
   3. **Companies (`iiiii` Holdco):** Operating companies count (`13`), goals/dated targets, pending payment requests, and scope gaps.
   4. **Home (`family-hub`):** Groceries, honey-do, tasks, and calendar freshness (`homeObservedAt`).
   5. **Jobs (`JSN`):** Upcoming schedule count, decisions (`needs_input`), `needs_documents`, and job-mail status.
   6. **Projects (`Project Manager` & Current Repo):** Portfolio totals (`Complete`, `Ready`, `Canceled`, `On hold`) plus current folder branch and dirty file count.
   7. **Mailboxes, Alerts & System Health:** Unread mail count, Operator Alerts count + top items, disk/RAM, and Total Recall Cloud runtime (`cloud.mesh.ultrachat.app:3900`).

## Deeper Operations (On Demand — Only When Requested or Editing Code)
- **Live refresh:** Run `node ~/.agent/skills/start/scripts/fast-start.mjs --refresh` (or click `Refresh briefing` inside the dashboard).
- **Project Manager before code edits:** Load `total-recall context --skill project-management` standalone, run `total-recall project-manager status|plan|board`, inspect unread messages (`project-manager msg list`), read/update the 5 project docs (`AUDIT`, `PRD`, `ARCHITECTURE`, `DEVELOPMENT_PLAN`, `PROJECT_TRACKER`), and record receipts via `total-recall project-manager log`.
- **Topology & Host Rules:** Cloud (`cloud.mesh.ultrachat.app:3900`) is the sole Total Recall HTTP server and daemon. Mac mini (`macmini.mesh.ultrachat.app`) is the sanctioned dev and gate host. Thin clients (MacBook Pro, etc.) never start local server/daemon/tunnel LaunchAgents.
- **Guardrails:** Never invoke native Google Workspace / `personal_context` connectors during MCP sessions; route via Total Recall CLIs. Always pipe immediate EOF to `auth secret set --stdin`. Report breakage immediately and fix at the source.
