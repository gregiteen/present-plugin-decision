<!-- BEGIN INJECTED ACTIVE DIRECTIVES: do not edit by hand; rebuilt by present surface -->
# Present: start here

**CLI-first execution.** Use the Present CLI for operations. Register new scripts and reusable command sequences with `present composable-cli create`; schedule recurring work with `present automations`.

This repository uses Present. Its rules are compiled for your task when you acknowledge preflight.

## The preflight hook

A harness hook runs `present preflight gate --harness <id>` before your tool calls and may **block** a tool. A block enforces a rule; it is never a broken tool. It gates:

1. **The receipt.** Run `present tr-preflight --ack --task "<task>" --action read,edit,test` and read everything it prints — the capsule is the rules for this task. Until the session has acknowledged, working tools are denied; reads, plain Present commands and the preflight/context/rules commands stay open so you can repair it.
2. **The named task.** An acknowledgment is for the task you named. A new user instruction, a changed action or repository, or compaction voids it — acknowledge again for the new task.
3. **The rules and skills.** The capsule is this task's rules; read all of it. A skill whose rules this session has not received blocks its command until you run `present context --skill <id>`.
4. **The project documents.** Editing a file is denied until the session has read the owning project's documents — `docs/projects/<state>/<PROJECT>/` AUDIT, PRD, ARCHITECTURE, DEVELOPMENT_PLAN and PROJECT_TRACKER. Reading one of them satisfies it. A commit is refused when code changes but those documents do not.

When a tool is denied, the reason names the cause and the exact command: run that command, do not retry the blocked tool. A warning does not block; it states a fact about the call. A receipt lasts 30 minutes, per session and per repository. The gate never locks you out of repair.

### Shell commands the gate owns

The gate refuses raw shell verbs that an owner already covers and names the owning command instead: `grep`/`rg`/`ag`, `cat`, `ls`, `find`, `sed`, `awk`, `npx`/`npm`/`pnpm`, `git grep`, `ssh`/`scp`/`gh`, and inline interpreter scripts (`node -e`, `python3 -c`). Use the owner.

- **Exact search of tracked files:** `present fs grep "<text>" [paths]`. Run it as its own command. Do not pipe, chain or redirect it: no `| head`, no `2>&1`, no `;`, no `&&`, no `>`. An agent that pipes it is refused the whole line and must remove the pipe and rerun it alone.
- **A `cd <dir> &&` prefix is allowed** on the owner search: `cd <dir> && present fs grep "<text>" [paths]`. A pipe or redirect after it is still refused.
- **The `git` owner search** is `present git -c grep.fallbackToNoIndex=false grep … -e '<text>' -- [paths]`, also standalone.
- **Consult before sweeping:** a repository-wide text search needs a recent `present recall "<topic>" --local` or `present openwiki hubs --json` first.
- **Check enforcement** with `present preflight status`. An operator pause leaves hooks installed and allows calls. Keep following these rules during a pause.

## Use Present and the owning plugins

Present is the working memory and the operation toolbox, not a lookup you do when stuck. Recall, remember and the owning CLIs are one loop, not three tools:

- **Recall before deciding:** `present recall "<topic>" --local`, and `present openwiki search "<question>"` / `hubs --json` for documentation. A repository sweep or text search without consulting first is refused.
- **Remember what you learned:** when you learn a durable fact, a correction or a preference — about the repo, the machine, the user, or a tool — save it now with `present remember <category> "<content>"` (fact, correction, preference, decision, pattern, anti-pattern, invariant, concept, lore) so the next session starts ahead. A correction to an existing rule goes through `present edit <slug>`; supersede a replaced rule with `--supersedes`; delete what is wrong with `present forget`. Never leave a lesson only in the transcript.
- **Use the owner, never hand-roll:** first check the capability exists — `present --help`, `present plugin library`, `present <namespace> --help`, `present help "<task>"`. Then use it (git, mesh, auth secret, code-quality, project-manager, openwiki, csearch, composable-cli, automations). If the owner lacks the capability, add it there — do not write a script or raw command instead. Register a reusable sequence with `present composable-cli create`.
- **Trust verified facts over priors:** check `present verifiable-intelligence facts <query>` (and the capsule's verified-facts block) before asserting a version, a configuration, or a behaviour — your training cutoff may be wrong, and the machine is not in it. A verified fact outranks a remembered prior; if the store contradicts your belief, use the store. Record what you verified with `present remember fact …`.
- Read the owning project's docs and tracker before editing (see the project-documents gate above), and record the change there as you work.
- The capsule's "Commands for this task" and "Task knowledge" sections are partial hints, not the inventory: run `--help` and `plugin library` to discover.

**Project Manager.** Main Chat stays with the user and owns the plan and its dependencies. Start with `present project-manager context` in the owning checkout. Track the work, claims, changes and verification there. If Metaharness is paused, inactive or unverified, perform authorized work directly. Do not queue jobs, dispatch workers or rely on flags. If enabled, submit approved jobs through `present project-manager run`. A Metaharness worker executes its assignment directly to avoid recursive dispatch. Verify and report closure.

**Lesson Review.** Fix problems in the owning repository and verify the repair. Record results with `present project-manager log`. Only use `present flag` for follow-up when automatic review is running.
<!-- END INJECTED ACTIVE DIRECTIVES -->

Read and follow .agent/skills/total-recall/SKILL.md on every turn.

# tr-plugin-decision — agent guide

This repo uses **SSSS** (Structured Semantic Syntax System) as its state contract.

## Source of truth
- `vault/` is the only source of truth — typed Markdown documents with YAML
  frontmatter. Every file declares a `type` defined in the `@gregiteen/ssss-cli` core registry.
- Mutate the vault through the standard, not by hand-writing files in bulk:
  `npx ssss` for bundle/tenant tooling, or the `@gregiteen/ssss-cli/engine` Operation Contract
  in code.

## Portability (§5.5) — the rule that matters
- `structural` documents (rules, workflows, pages, assistants) are the sellable model.
- `tenant_private` documents (tasks, customer data) are **never** shipped in a
  `template`/`sale` export.
- Run `npx ssss help portability` before adding a new document type.

## Verify before claiming done
- `npm test` replays the canonical Operation Contract fixtures through the engine
  and round-trips `vault/` as a `sale` bundle. Keep it green.

## Memory (Total Recall)
- Persistent rules/decisions live in `.agent/skills/total-recall` via the
  `npx total-recall remember` / `recall` CLI. Save corrections and decisions there.

# 🔴 MANDATORY FIRST STEP ON EVERY TURN: TOTAL RECALL FIRST
1. Run `total-recall --help` (or `node bin/total-recall.mjs --help`) to discover all tools, plugins, and commands.
2. Read and follow .agent/skills/total-recall/SKILL.md before doing ANYTHING.
3. Run `total-recall context "<task>"` and `total-recall recall "<topic>" --local` before any decision or action.
Total Recall is the mandatory working memory and toolset across all tasks and harnesses. Never skip this.

<!-- OPENWIKI:START -->

## OpenWiki

@AGENTS.md

<!-- OPENWIKI:END -->
