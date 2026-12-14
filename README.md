# Email & Document Intelligence — Frontend

Web interface for the AI-Powered Email-to-Answer Document Intelligence system. Built with React 19, TypeScript, Vite, Tailwind CSS v4, TanStack React Query, and Axios, this application lets a local operator upload `.eml` email batches, monitor malware scanning and PDF extraction pipelines, inspect extracted tables and charts side-by-side with source PDFs, and query documents using verified Retrieval-Augmented Generation (RAG) citations.

---

## 1. Project Overview

The frontend acts as the interactive operator workspace for an asynchronous email and PDF intelligence backend. Users drop one or more `.eml` email files into the inbox uploader, track security and extraction stages automatically via background polling, inspect page-by-page extraction output (narrative blocks, structured financial and general tables preserving `[EMPTY]`, `[MISSING]`, `0`, and `-`, charts, and embedded images), and ask natural-language questions that link every cited claim (`[S1]`, `[S2]`, ...) directly back to the exact document page.

The current implementation is intentionally scoped as a **single-user, authentication-free local operator interface** paired with the backend's `REQUIRE_AUTH=false` mode (`tenantId: "local:org"`, `ownerId: "local:operator"`).

---

## 2. Key Features

- **Live System Overview Dashboard:** Displays backend health (`GET /api/health` polled every 30 seconds), email/attachment/document totals, status breakdown counts (Completed, Processing, Failed), and recent uploaded emails.
- **Drag-and-Drop Batch `.eml` Uploader:** Supports up to 20 `.eml` files per request (up to 60 MB per file), client-side extension/size pre-validation, file removal before upload, `autoProcess` toggle, upload progress tracking, partial batch (`HTTP 207`) reporting, and full validation failure (`HTTP 422`) itemization.
- **Inbox & Email Provenance Viewer:** Lists emails, displays full MIME headers (`From`, `To`, `Cc`, subject, received timestamp), shows attachment security scan (`PENDING`, `SCANNING`, `CLEAN`, `INFECTED`, `ERROR`) and approval statuses, allows manual processing (`sync=false` queued or on-demand) and safe deletion.
- **Documents Library & Embedded PDF Viewer:** Filterable and searchable document list paired with a dedicated viewer embedding the streamed PDF (`/api/documents/:id/file`), processing job history, chunk/page statistics, retry controls, and `?page=N` deep linking.
- **Structured Extraction & Table Fidelity Viewer:** Page-filtered extraction inspection displaying page classification badges, confidence metrics, narrative text, financial and non-financial tables with explicit badges for `[EMPTY]`, `[MISSING]`, `0`, and `-`, plus streamed chart and embedded image previews.
- **AI Document Chat with Citations & Numerical Grounding:** Supports global corpus queries, document-scoped chat (`/documents/:id/chat`), content-type filters (`NARRATIVE`, `FINANCIAL_TABLE`, `CHART`, `IMAGE`), page filters, honest answer verification badges (`isVerified`, `isCitationValid`, `insufficientEvidence`, `generationUnavailable`, provider and reranking strategy), interactive citation cards linking directly to `/documents/:id/extracted?page=N`, and deterministic financial calculation breakdown cards.

---

## 3. Technology Stack

| Layer | Technology / Package | Version (per `package.json`) |
| --- | --- | --- |
| UI Framework | React & React DOM | `^19.3.1` |
| Language | TypeScript | `~6.0.3` |
| Build Tool & Dev Server | Vite & `@vitejs/plugin-react` | `^8.4.0` / `^6.3.0` |
| Styling | Tailwind CSS (`@tailwindcss/vite`) | `^4.0.0` |
| Routing | `react-router-dom` | `^7.0.0` |
| Server State & Caching | `@tanstack/react-query` | `^5.0.0` |
| HTTP Client | `axios` | `^1.0.0` |
| Icons | `lucide-react` | `^0.468.0` |
| Linting | ESLint (`typescript-eslint`, `react-hooks`, `react-refresh`) | `^10.15.0` |

---

## 4. Application Architecture

The frontend is organized into a thin routing/layout shell (`src/app/`), typed API service clients (`src/services/`), reusable UI primitives (`src/components/`), and domain-aligned feature modules (`src/features/`).

### Application & API Communication Flow

```mermaid
flowchart LR
    User["Local Operator (Browser)"] --> Router["React Router (AppRouter)"]
    Router --> Layout["AppLayout (Sidebar + Topbar + Health Poller)"]

    subgraph Pages["Feature Modules (src/features)"]
        Dash["DashboardPage (/)"]
        Inbox["InboxUploadPage (/inbox)"]
        EmailDet["EmailDetailPage (/inbox/:emailId)"]
        Docs["DocumentsListPage (/documents)"]
        Viewer["DocumentViewerPage (/documents/:id)"]
        Ext["ExtractedContentPage (/documents/:id/extracted)"]
        Chat["DocumentChatPage (/chat & /documents/:id/chat)"]
    end

    Layout --> Pages
    Pages --> RQ["TanStack React Query (QueryClient)"]
    RQ --> API["Axios Client (src/services/* -> baseURL: /api)"]
    API -->|Vite Dev Proxy /api| Backend["Backend Express API (http://localhost:3000)"]
```

### Operator Navigation & Verification Workflow

```mermaid
flowchart TD
    Upload["Inbox (/inbox): Drag & Drop .eml Batch"] -->|autoProcess=true| Status["Poll Email & Attachment Scan Status"]
    Status --> Detail["Email Details (/inbox/:emailId): Verify CLEAN / APPROVED"]
    Detail -->|Click View Document| DocView["Document Viewer (/documents/:id): Embedded PDF & Job History"]
    DocView --> Extracted["Extracted Content (/documents/:id/extracted?page=N): Tables, Charts, Images"]
    DocView --> DocChat["Document AI Chat (/documents/:id/chat)"]
    Extracted --> DocChat
    DocChat -->|Click Citation Card S1..Sn| SourceJump["Jump to Exact Page (/documents/:id/extracted?page=N)"]
```

---

## 5. Project Folder Structure

```text
frontend/
├── index.html
├── package.json
├── eslint.config.js
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── public/
│   ├── favicon.svg
│   └── icons.svg
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── App.css
    ├── index.css
    ├── app/
    │   ├── AppLayout.tsx              # Responsive sidebar drawer, header, health status indicator
    │   ├── queryClient.ts             # Shared React Query defaults
    │   └── router.tsx                 # BrowserRouter route definitions
    ├── components/
    │   ├── ConfirmDialog.tsx          # Modal confirmation prompt (e.g. delete email)
    │   ├── EmptyState.tsx             # Empty list/filter fallback state
    │   ├── ErrorBanner.tsx            # Normalized API error banner
    │   ├── LoadingSkeleton.tsx        # Loading placeholder blocks
    │   ├── PlaceholderPage.tsx        # Generic fallback container
    │   └── StatusBadge.tsx            # Color-coded status pills
    ├── features/
    │   ├── inbox/
    │   │   ├── DashboardPage.tsx      # System health, aggregate counts, recent emails
    │   │   ├── EmlUploader.tsx        # Multi-EML drag-and-drop uploader (max 20 files, 60 MB)
    │   │   ├── InboxUploadPage.tsx    # Uploader + live-polling email inbox table
    │   │   └── EmailDetailPage.tsx    # Headers, body preview, attachment statuses, actions
    │   ├── evidence/
    │   │   ├── DocumentsListPage.tsx  # Searchable/filterable documents index
    │   │   ├── DocumentViewerPage.tsx # Embedded PDF viewer, status/chunk stats, job history
    │   │   ├── ExtractedContentPage.tsx # Page navigator, narrative, tables, charts, images
    │   │   ├── TablePreviewCard.tsx   # Structured table renderer ([EMPTY]/[MISSING]/0/-)
    │   │   └── AssetPreviewCard.tsx   # Authenticated-scope chart & image preview cards
    │   └── answers/
    │       ├── DocumentChatPage.tsx   # Global & document-scoped Q&A workspace
    │       ├── CitationCard.tsx       # Source card ([S#]) with deep link to source page
    │       └── FinancialGroundingPanel.tsx # Direct, derived, and ungrounded number audit panel
    ├── services/
    │   ├── api.ts                     # Shared Axios instance (/api) + error normalizer
    │   ├── emails.api.ts              # Email upload, list, detail, process, delete calls
    │   ├── documents.api.ts           # Document list, status, extraction, retry, asset URL helpers
    │   └── questions.api.ts           # POST /api/questions/ask call
    ├── types/
    │   └── api.ts                     # Shared TypeScript interfaces matching backend DTOs
    └── utils/
        └── format.ts                  # Byte size, date/time, and status tone formatters
```

---

## 6. Frontend Pages and Routing

Routes are defined in `src/app/router.tsx` inside `<AppLayout />` (no route guards or auth gates):

| Route | Component | Responsibility |
| --- | --- | --- |
| `/` | `DashboardPage` | Aggregates live counts from `/health`, `/emails`, and `/documents`, shows recent EML uploads, and provides quick navigation to Inbox, Documents, and AI Chat. |
| `/inbox` | `InboxUploadPage` | Hosts `EmlUploader` and the inbox email table with automatic polling while emails are queued/processing, manual `Process` trigger, and email deletion. |
| `/inbox/:emailId` | `EmailDetailPage` | Displays full email headers (`From`, `To`, `Cc`), attachment security (`scanStatus`), approval (`approvalStatus`), linked canonical `Document` links, and reprocessing/delete controls. |
| `/documents` | `DocumentsListPage` | Lists canonical PDF documents with text search, status filtering, page/table/chart/image counts, and direct links to Viewer, Extracted Content, and Chat. |
| `/documents/:id` | `DocumentViewerPage` | Embeds `/api/documents/:id/file` in a browser PDF `<iframe>` (honoring `?page=N` `#page=N` fragments), shows extraction/embedding chunk progress, ProcessingJob history, and retry actions. |
| `/documents/:id/extracted` | `ExtractedContentPage` | Loads page-scoped extraction (`?page=N`), renders page classification/confidence, narrative sections, `TablePreviewCard` rows, and `AssetPreviewCard` chart/image streams. |
| `/documents/:id/chat` | `DocumentChatPage` | Scopes Q&A to a specific document UUID (`routeDocumentId`), allowing content-type/page filtering, citation inspection, and direct links back to cited pages. |
| `/chat` | `DocumentChatPage` | Global Q&A mode across all accessible documents (`local:org` / `local:operator`), with an optional document selector dropdown. |
| `*` | `<Navigate to="/" replace />` | Redirects unmatched paths to the Dashboard. |

---

## 7. API Integration

All HTTP calls go through `apiClient` in `src/services/api.ts`:

- **Base URL & Timeouts:** `baseURL: "/api"`, default timeout `60,000 ms` (`120,000 ms` for EML uploads and Q&A requests; `180,000 ms` for synchronous/manual email processing).
- **Authentication-Free Header Model:** No bearer tokens, cookies, localStorage auth tokens, or request interceptors are attached. All requests rely on backend `REQUIRE_AUTH=false` local operator scoping.
- **Error Normalization:** `normalizeApiError()` converts Axios responses into `ApiClientError(message, status, fieldErrors)` so UI forms can highlight field-level validation failures (`HTTP 400`) and service limits (`HTTP 429`, `HTTP 503`).
- **Batch Upload Handling (`src/services/emails.api.ts`):**
  - Sends single files under the `"email"` multipart field or multiple files under `"emails"`.
  - Reports byte upload progress via Axios `onUploadProgress`.
  - Accepts `HTTP 201` (all succeeded), `HTTP 207` (partial batch success/failure), and parses `HTTP 422` payloads cleanly so rejected `.eml` items appear inline per filename rather than crashing the form.
- **Direct Media / PDF URLs (`src/services/documents.api.ts`):**
  - `getDocumentFileUrl(documentId)` → `/api/documents/:id/file`
  - `getDocumentAssetUrl(documentId, assetType, key)` → `/api/documents/:id/assets/:assetType/:key`

---

## 8. State Management and Data Fetching

- **Server State (`src/app/queryClient.ts`):** Managed exclusively via TanStack React Query with global defaults: `staleTime: 15_000`, `retry: 1`, `refetchOnWindowFocus: false`, and mutation `retry: 0`.
- **Adaptive Background Polling:**
  - `AppLayout` and `DashboardPage` poll `["system", "health"]` every `30,000 ms`.
  - `InboxUploadPage`, `EmailDetailPage`, `DocumentsListPage`, `DocumentViewerPage`, and `ExtractedContentPage` conditionally enable `refetchInterval` (e.g., every `4,000 ms`) while records remain in `UPLOADED`, `PENDING`, `SCANNING`, or `PROCESSING`, automatically stopping polling once settled.
- **Cache Invalidation:** Mutations (`uploadEmlFiles`, `processEmail`, `deleteEmail`, `retryDocumentProcessing`) invalidate `["emails"]`, `["emails", emailId]`, `["documents"]`, and `["documents", id, "status"]`.
- **Client UI State:** Managed with local React `useState` hooks inside individual pages/components (upload queue, drag state, filter dropdowns, chat turn history, modal dialogs). No Redux/Zustand store is used.

---

## 9. UI Components and Design Approach

The UI prioritizes high-density clarity and auditability over decorative styling:

- **Tailwind CSS v4 & Lucide React:** Neutral slate palette (`bg-slate-50`, crisp `border-slate-200` cards) with status-coded badges in `StatusBadge.tsx` (`COMPLETED`/`CLEAN`/`APPROVED` emerald, `PROCESSING`/`QUEUED` blue, `PENDING` amber, `FAILED`/`INFECTED`/`REJECTED` rose).
- **Table & Financial Evidence Fidelity (`TablePreviewCard.tsx`, `FinancialGroundingPanel.tsx`):**
  - Visually distinguishes `0`, `-`, `[EMPTY]`, and `[MISSING]` cells rather than coercing blanks or zeroes into empty strings.
  - Displays `verifiedCalculations`, `directFigures`, `derivedFigures`, and `ungroundedFigures` explicitly from the RAG verification payload.
  - Never marks an unverified or quota-degraded answer as verified (`generationUnavailable` and `isVerified === false` always surface dedicated warning banners).
- **Source Provenance Cards (`CitationCard.tsx`):** Displays `[S1]`, `[S2]` source badges, document filename, page number, content type, snippet preview, and a clickable link navigating to `/documents/:documentId/extracted?page=N`.

---

## 10. Environment Variables

Inspecting `src/` and `vite.config.ts` confirms the frontend does not currently require `import.meta.env.*` variables. All API calls target relative `/api` paths.

In local development, `vite.config.ts` proxies `/api` to the backend URL:

```ts
server: {
  proxy: {
    '/api': 'http://localhost:3000',
  },
}
```

For production static hosting (`dist/`), configure your web server or reverse proxy (Nginx, Caddy, etc.) to forward `/api/*` requests to your running backend API origin.

---

## 11. Installation and Setup

### Prerequisites

- **Node.js:** v20+ recommended (verified locally on Node.js v24)
- **npm**
- Running **Backend API** (expected on `http://localhost:3000` for local Vite dev proxy)

### Install Dependencies

```bash
cd frontend
npm install
```

---

## 12. Running the Application Locally

Start the backend API first (on port `3000`), then start the Vite development server:

```bash
npm run dev
```

By default, Vite serves the app at `http://localhost:5173` (or run `npx vite --host 127.0.0.1 --port 5173` to bind explicitly to IPv4 loopback).

Available scripts from `package.json`:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Starts Vite development server with HMR and `/api` proxy |
| `npm run lint` | Runs ESLint across all TypeScript/TSX files |
| `npm run build` | Type-checks via `tsc -b` and bundles production assets with Vite |
| `npm run preview` | Serves the built `dist/` bundle locally for preview |

---

## 13. Production Build

Run ESLint and the TypeScript + Vite production build:

```bash
npm run lint
npm run build
```

Verified output artifacts are emitted to `dist/` (`index.html`, CSS, and JS bundles).

---

## 14. Backend Integration

The frontend directly consumes the following backend endpoints via `vite.config.ts` proxy (`/api` → `http://localhost:3000`):

- **Health:** `GET /api/health`
- **Emails:** `POST /api/emails/upload`, `GET /api/emails`, `GET /api/emails/:id`, `POST /api/emails/:id/process`, `DELETE /api/emails/:id`
- **Documents:** `GET /api/documents`, `GET /api/documents/:id`, `GET /api/documents/:id/status`, `GET /api/documents/:id/extraction?page=N`, `GET /api/documents/:id/file`, `GET /api/documents/:id/assets/:assetType/:key`, `POST /api/documents/:id/retry`
- **Question Answering:** `POST /api/questions/ask`

Because the backend scopes documents using `REQUIRE_AUTH=false` (`local:org` / `local:operator`), documents tagged under `legacy:unscoped` on the backend are intentionally hidden from this UI.

---

## 15. Testing, Verification, and Current Limitations

### Verified Checks (Phase 4)

- **ESLint (`npm run lint`):** Passed with `0` errors.
- **TypeScript & Vite Build (`npm run build`):** Passed (`tsc -b && vite build`, `1702` modules transformed in `640ms`).
- **Browser End-to-End Verification Status:** Full interactive Chrome browser testing against live isolated servers was **skipped** during Phase 4 because Chrome remote debugging (`DevToolsActivePort`) was unavailable in the test environment. While backend API contracts serving the frontend were verified (`14/14` backend E2E scenarios passed), **interactive browser clicks, PDF iframe rendering in Chrome, and UI state transitions have not yet been executed end-to-end in a live browser.**

### Current Limitations

- **Authentication-Free Single-User Mode:** No login, logout, user management, or client-side JWT/session handling exists.
- **Hardcoded Dev Proxy Target:** `vite.config.ts` hardcodes `/api` → `http://localhost:3000` without an environment override (`VITE_API_BASE_URL`).
- **No Automated Frontend Unit/Component Tests:** `package.json` includes linting and TypeScript build checks, but no Vitest/Jest or React Testing Library test suite is configured yet.
- **Browser PDF Viewer Dependency:** `DocumentViewerPage` relies on the browser's built-in PDF viewer inside an `<iframe>` rather than a custom `pdf.js` canvas overlay.
- **Chat History Persistence:** Conversation turns live in React component state (`turns`) and clear on page reload or clicking Clear.
