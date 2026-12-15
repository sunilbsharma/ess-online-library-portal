# Project Plan

**Status**: In Progress
**Created**: 2026-12-13
**Mode**: NEW

---

## 1. Project Overview

**Goal**: Build an accessible online library portal for members and staff, with catalogue search, three-loan circulation limits, holds, renewals, returns, staff administration, and a multilingual multimodal assistant grounded in catalogue data and approved policies.

**App Type**: SPA + API

**API Login**: Yes

**Mode**: NEW

**Deployment Plan**: No deployment plan found

---

## 2. Backend — Azure Functions

| Component | Technology |
|-----------|-----------|
| **Language** | C# |
| **Runtime** | .NET |
| **Framework** | Azure Functions |
| **Package Manager** | dotnet (NuGet) |
| **Test Runner** | xUnit |
| **Mocking Library** | NSubstitute |
| **Test Command** | dotnet test |
| **Orchestration** | docker-compose |

The library application API owns transactional catalogue, copy, member, loan, hold, and staff-circulation operations. SQL is the source of truth. Azure AI Search receives catalogue projections and serves large-catalogue search. Azure Blob Storage stores book covers and approved policy documents.

Enforce at most three active loans per member. Issue, renew, return, and hold operations must validate eligibility and return the shared error contract for conflicts or forbidden actions. Search indexing must be eventual-consistency aware so API writes remain authoritative.

---

## 3. Library Assistant — Azure Functions

| Component | Technology |
|-----------|-----------|
| **Language** | TypeScript |
| **Runtime** | Node |
| **Framework** | Azure Functions |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |
| **Orchestration** | docker-compose |

The assistant MCP server provides authenticated MCP tools that call the library application APIs. Responses are multilingual and may accept multimodal inputs, but generated answers must be grounded only in indexed catalogue records and approved policy documents. Azure OpenAI supplies the hosted language model; Blob-hosted documents and Azure AI Search retrieval provide approved context.

---

## 4. Frontend — Web App

| Component | Technology |
|-----------|-----------|
| **Language** | TypeScript |
| **Framework** | React + Vite |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |

The responsive portal provides member and staff experiences, accessible catalogue discovery, loan and hold management, and an embedded assistant.

---

## 5. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|------------|---------------------|----------------------|----------------|
| Azure SQL | Primary source of truth for catalogue, copies, members, loans, holds, and staff circulation | `ConnectionStrings:AppDb` | `Server=localhost,1433;Database=online-library;...` | Essential |
| Azure AI Search | Indexed catalogue search and grounded assistant retrieval | `AISearch:Endpoint`, `AISearch:ApiKey` | No emulator; use Azurite-independent mock endpoint | Essential |
| Azure Blob Storage | Book covers and approved policy documents | `ConnectionStrings:Storage` | `UseDevelopmentStorage=true` | Essential |
| Azure OpenAI | Hosted multilingual and multimodal assistant model | `OpenAI:Endpoint`, `OpenAI:ApiKey` | No local emulator; use a test adapter | Essential |
| Azure Functions Storage | Storage dependency associated with both Azure Functions apps | `ConnectionStrings:Storage` | `UseDevelopmentStorage=true` | Essential |

---

## 6. Prerequisites

Identify the required tools and inventory their status before scaffolding.

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Node.js | frontend, library-mcp | ✅ | v14.20.0 |
| npm | frontend, library-mcp | ✅ | 6.14.17 |
| .NET SDK | library-api | ✅ | 9.0.300; incompatible with the plan's required .NET 10 target |
| Azure Functions Core Tools | library-api, library-mcp | ❓ | Not confirmed on PATH |

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Docker | Azure SQL, Azure AI Search mocks, Azure Blob Storage, Azure Functions Storage | ❓ | Not confirmed |
| Docker Compose | Azure SQL, Azure Blob Storage | ❓ | Not confirmed |
| Edge | frontend | ✅ | 134.0.3124.68 detected at the local Edge installation |
| `ms-azuretools.vscode-azurefunctions` | library-api, library-mcp | ✅ | 1.23.0 |

---

## 7. Design System & UI

**Component Library**: Fluent UI v9

**Style Direction**: Modern, trustworthy public-library experience with calm blue and warm amber accents, clear data density, rounded 10px surfaces, restrained elevation, and strong keyboard and screen-reader affordances.

**Typography**: Segoe UI Variable, Segoe UI, system-ui

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#145DA0` | Library navigation, primary actions, active catalogue filters |
| `accent`  | `#D97706` | Holds, featured recommendations, attention accents |
| `surface` | `#F5F8FC` | Portal and card backgrounds |
| `text`    | `#172033` | Catalogue, loan, policy, and form text |
| `muted`   | `#64748B` | Metadata, timestamps, availability captions |
| `border`  | `#CBD5E1` | Dividers, inputs, cards, and tables |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Catalogue | `/` | Search and filter the indexed library catalogue | header, nav, sidebar, main, card-list, actions |
| Member Home | `/member` | Summarize current loans, holds, and recommended catalogue titles | header, nav, main, kpi, grid, card-list |
| My Loans | `/member/loans` | Renew, return, and review active loans | header, nav, sidebar, main, table, action-bar |
| Holds | `/member/holds` | View, change, and cancel hold requests | header, nav, sidebar, main, table, actions |
| Library Assistant | `/assistant` | Ask grounded catalogue and policy questions in multiple languages | header, nav, sidebar, main, split(main|assistant), form |
| Staff Circulation | `/staff/circulation` | Issue, renew, return, and manage member circulation | header, nav, sidebar, main, table, form, action-bar |

### Sample Content

```
Catalogue — books:
| Title | Author | Format | Availability |
| The Midnight Library | Matt Haig | Print | 3 copies available |
| Braiding Sweetgrass | Robin Wall Kimmerer | Print | 1 copy available |
| Sapiens: A Brief History of Humankind | Yuval Noah Harari | eBook | 18 licenses available |
| The Anthropocene Reviewed | John Green | Audiobook | 6 copies available |

Member Home — member: Maya Chen · active-loans: 2 · holds-ready: 1
| Current loan | Due date | Status |
| The Midnight Library | 2026-12-21 | Due in 8 days |
| Braiding Sweetgrass | 2026-12-28 | Renewable |

My Loans — loans:
| Title | Copy ID | Due date | Status | Action |
| The Midnight Library | ML-20418 | 2026-12-21 | Due in 8 days | Renew |
| Braiding Sweetgrass | BS-11742 | 2026-12-28 | Renewable | Renew |

Holds — holds:
| Title | Queue position | Pickup location | Status | Action |
| The Anthropocene Reviewed | 1 of 4 | Central Library | Awaiting copy | Cancel hold |
| Sapiens: A Brief History of Humankind | 2 of 3 | Riverside Branch | Waiting | Change pickup |

Library Assistant — conversation: "How many books can I borrow?" · "Is Braiding Sweetgrass available?" · "What is the renew rule?"

Staff Circulation — member: Maya Chen · member ID: M-10482 · active loans: 2 / 3
| Member copy | Action | Status |
| ML-20418 | Return | Checked out |
| BS-11742 | Renew | Eligible |
```

---

## 8. Project Structure

```
project-root/
├── .azure/
│   └── project-plan.md
├── .env.example
├── .gitignore
├── package.json
├── services/
│   ├── online-library-api/
│   │   ├── host.json
│   │   ├── local.settings.json
│   │   ├── online-library-api.csproj
│   │   ├── src/
│   │   │   ├── Functions/
│   │   │   ├── Services/
│   │   │   ├── Data/
│   │   │   └── Errors/
│   │   └── tests/
│   ├── online-library-mcp/
│   │   ├── host.json
│   │   ├── local.settings.json
│   │   ├── package.json
│   │   ├── src/
│   │   └── tests/
│   ├── online-library-portal/
│   │   ├── package.json
│   │   ├── vite.config.ts
│   │   └── src/
│   │       ├── api/
│   │       ├── components/
│   │       ├── pages/
│   │       └── hooks/
│   └── shared/
│       ├── types/
│       └── schemas/
├── docker-compose.yml
└── README.md
```

---

## 9. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|-------------|--------------|-------------|
| 1 | GET | `/api/health` | API health check | — | `{ status, services }` | 200, 503 |
| 2 | GET | `/api/catalogue/search?q={term}` | Search indexed catalogue | — | `{ items, total }` | 200, 422 |
| 3 | GET | `/api/catalogue/books/{id}` | Get catalogue record and copy availability | — | `{ book, copies }` | 200, 404 |
| 4 | POST | `/api/member/loans/{copyId}/issue` | Issue a copy to an eligible member | `{ memberId }` | `{ loan }` | 201, 422, 409 |
| 5 | POST | `/api/member/loans/{loanId}/renew` | Renew an eligible loan | — | `{ loan }` | 200, 422, 409 |
| 6 | POST | `/api/member/loans/{loanId}/return` | Return an active loan | — | `{ loan, copy }` | 200, 404 |
| 7 | POST | `/api/member/holds` | Place a hold | `{ memberId, bookId, pickupLocationId }` | `{ hold }` | 201, 422, 409 |
| 8 | PATCH | `/api/member/holds/{holdId}` | Change pickup or hold details | `{ pickupLocationId }` | `{ hold }` | 200, 404, 422 |
| 9 | DELETE | `/api/member/holds/{holdId}` | Cancel a hold | — | `{ status }` | 200, 404 |
| 10 | POST | `/api/assistant/chat` | Grounded multilingual or multimodal chat | `{ message, attachments?, conversationId }` | `{ answer, citations }` | 200, 422, 503 |
| 11 | POST | `/api/staff/members/{memberId}/loans/{copyId}/issue` | Staff-issued loan | `{ staffId }` | `{ loan }` | 201, 422, 409 |
| 12 | GET | `/api/staff/members/{memberId}` | Staff member and circulation summary | — | `{ member, loans, holds }` | 200, 404 |

---

## 10. Next Steps

1. Run **azure-project-scaffold** to execute this plan
2. Run **azure-project-integrate** to wire the frontend to live data, smoke-test the backend, and create the migrations
3. Run **azure-debug-plan** → **azure-debug-generate** for Docker emulators and VS Code debugging
4. Run the **azure-deploy** agent when ready; it uses **azure-app-onboard** for architecture, cost estimation, IaC generation, provisioning, and health verification
