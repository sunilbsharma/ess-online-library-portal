# Azure Debug Plan

> This plan is the source of truth for generating the
> VS Code debug setup in this workspace.
>
> **Status:** Implemented
> **Execution Mode:** Guided
> **Created:** 2026-12-15T08:06:26+05:30
> **Last Updated:** 2026-12-15T10:20:00+05:30
>
> <!-- Guided Mode (default) - hand-holds the user through review and approval before generating. -->

---

## Prerequisites

| Tool / Extension | Category | Service(s) | Installed | Version |
|------------------|----------|------------|-----------|---------|
| Node.js | Runtime | online-library-portal | ✅ | v26.15.0; Vite 5 requires Node 18+ |
| npm | Package manager | online-library-portal | ✅ | 11.21.3 |
| Microsoft Edge | Browser | online-library-portal | ✅ | 159.0.4402.55 |

> ✅ Prerequisite resolved: Node.js v26.15.0 satisfies the Vite 5 Node 18+ requirement.

---

## Debug Configurations

> ⚠️ **Scope note:** `.azure/project-plan.md` describes an Azure Functions API and MCP service, but their service roots and manifests are not present in the workspace scan. This plan covers only the runnable portal currently present. Add the missing services and rerun planning before generating a compound backend/frontend configuration.

| Generate | Debug Config Name | Service Label | Service Root | Project Type | Runtime | Version | Azure Dependencies |
|----------|--------------------|---------------|--------------|--------------|---------|---------|---------------------|
| [x] | Online Library Portal (debug) | Online Library Portal | ./services/online-library-portal | frontend-spa | node-ts | 26.x (Node 18+ requirement satisfied) | — |

<details>
<summary>ℹ️ Project Type Descriptions</summary>

| Project Type | Description |
|-------------|-------------|
| frontend-spa | Single-page React application served by Vite and debugged in a browser |

</details>

---

## Orchestrator

| Orchestrator | Container Runtime | Compose Command | Description |
|-------------|-------------------|-----------------|-------------|
| Not required | — | — | The detected portal has no Azure dependencies that require local emulator containers |

---

## Emulators

| Dependent Service | Emulator | Purpose |
|-------------------|----------|---------|
| — | None | No Azure service dependency or emulator requirement was detected in the portal |

---

## Architecture Diagram

The portal runs under Vite and currently uses an in-memory mock API client; no backend or Azure service is present in the detected workspace.

```mermaid
graph LR
    Portal["Online Library Portal<br/>Vite dev server"]
```

---

## Convenience Scripts

No additional convenience scripts are needed for the detected portal. Its existing `npm run dev`, `npm run build`, and `npm run preview` scripts are defined in `services/online-library-portal/package.json`.

---

## Debug Configuration Checklist

✅ Online Library Portal (debug) — Vite 5.4.21 ready signal observed; `http://localhost:5173/` returned HTTP 200.

> ✅ Final teardown — Temporary Vite process stopped and port 5173 confirmed free.
