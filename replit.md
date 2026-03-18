# Integration Test Tool (GyanX.AI)

An enterprise integration test tool for payload comparison, test case generation, and E2E system simulation.

## Features

### Dashboard (/)
- KPI cards: Total Simulations, Success Rate, Avg Duration, Test Cases count
- System Connectivity status: Database, GitHub, Test Management, AI Model (from settings)
- Recent Simulations list (last 8 runs with status, duration, timestamps)
- Top Integration Paths with success rate bars
- Quick Action cards linking to Compare, Test Cases, Simulation, Analytics
- Refresh button to reload live data

### Compare (/compare)
- Compare payloads in JSON, XML, YAML, and Plain Text formats
- Auto-format (beautify) and minify payloads
- Side-by-side diff view with additions/deletions highlighting
- Format auto-detection on paste
- Validation indicators per panel
- Copy/paste/upload/clear/swap actions
- File upload and drag-and-drop support
- Responsive layout (stacked on mobile, side-by-side on desktop)

### Test Cases (/test-cases)
- Four tabs: **S/4HANA Standard**, **XSD/WSDL**, **Design Spec**, **Migration**
- **S/4HANA Standard**: 16 predefined test cases across 8 SAP modules (SD, MM, FI, HR, PP, QM, WM, BP)
  - Covers Order-to-Cash, Procure-to-Pay, Master Data, Record-to-Report, Plan-to-Produce, etc.
  - IDoc XML and OData JSON formats with realistic sample payloads
  - Filter by module, direction (Inbound/Outbound), and search
  - Tags, scenario labels, and expected response payloads where applicable
- **XSD/WSDL**: Upload schema files to auto-generate XML test cases
  - XSD: generates Standard, Minimal, and Full variants per root element
  - WSDL: generates SOAP request/response envelopes per operation
  - Smart sample data based on element names and types
  - Filter test cases by category (request/response/element)
- **Design Spec**: Upload or paste design specification documents
  - Auto-extracts interface definitions, message types, and field mappings
  - Generates test case payloads (XML or JSON) from spec content
  - Supports .md, .txt, .csv, .docx (Word), and .pptx (PowerPoint) files
- **Migration**: Test cases saved from the Migration Test page or uploaded sample files
  - "Save as Test Case" button on Migration page saves fetched payloads with metadata
  - Upload sample XML/JSON/YAML files directly as test cases
  - Shows platform, iFlow name, timestamp, message status for each case
  - Individual delete and "Clear All" controls
  - Stored in localStorage (`migration-test-cases` key)
- All tabs support: expand/collapse, copy, download, send to Compare, **send to E2E Simulation**, **send to Migration Test**
- Two simulation targets: "E2E Simulation" and "Migration Test" buttons on every test case
- Drag-and-drop file upload support

### E2E Simulation (/simulation)
- Simulate end-to-end message flow between enterprise systems
- 10 systems: SAP ERP, Salesforce, Oracle EBS, Workday, ServiceNow, REST API, SOAP Service, Kafka, AWS SQS/SNS, Database
- **Data Format Selection**: each system has specific data formats (e.g., SAP: IDoc, BAPI/RFC, OData, Proxy/ABAP, REST API; Salesforce: REST API, SOAP API, Bulk API, Streaming/CDC, Composite; etc.)
  - Format dropdown appears below system select showing format name and protocol
  - Selecting a format filters available sample payloads to match
  - Format info is included in simulation step details (serialization, transformation, routing)
- Standard sample payloads per system (IDocs, SOAP envelopes, REST JSON, events, etc.)
- Animated step-by-step simulation: Prepare → Validate → Transform → Route → Receive → Acknowledge
- Automatic payload transformation between formats (XML↔JSON, XML↔XML, JSON↔JSON)
- **Middleware Interface** (optional): toggle on to route through a middleware layer
  - 6 middleware options: MuleSoft, Dell Boomi, SAP CPI, IBM ACE, Azure Integration, WSO2
  - Interface validation: connectivity, format conversion, field mapping coverage, business key mapping, numeric precision, date format, error handling, message tracking
  - Field mapping panel: extracts fields from source payload, generates source→target mappings with status (mapped/default/unmapped)
  - Validation failures stop the simulation and show error state
  - Warnings are surfaced in the validation report and ACK
  - Middleware steps: Receive → Interface Validate → Field Map & Transform → Route to Target
- Visual progress bar with system badges (and middleware badge when enabled)
- Expand each step to inspect payload with line numbers
- Copy payload from any step
- "Compare Payloads" sends source + transformed payload to Compare page
- **Manual Payload Input**: Upload File (.xml/.json/.txt/.csv/.yaml/.yml) or Paste payload directly
  - Paste panel with textarea, "Use Payload" / "Cancel" buttons
  - File upload via hidden input with Upload button
  - Both methods set custom-payload with source tracking (system/paste/upload)
- **Connect to Client Systems**: "Load from System" (sender) and "Connect to {System}" (receiver) buttons open connection dialogs
  - Configure endpoint URL, HTTP method, authentication (None/Bearer/Basic/API Key/OAuth Client Credentials), custom headers, request body
  - OAuth Client Credentials: token URL, client ID, client secret fields; auto-fetches token via /api/proxy before requests
  - Client secrets are NOT persisted to localStorage (session-only)
  - Test connectivity before loading data
  - Load live data from external systems via backend proxy (avoids CORS)
  - Preview loaded response data with line numbers
  - Use loaded data as simulation payload
  - Save/load connection configurations per system (persisted in localStorage)
- Cancellation on selection change or component unmount
- **Simulation tracking**: each completed/failed simulation is recorded to localStorage for analytics

### Analytics (/analytics)
- Dashboard with 5 tabs: **Overview**, **Systems**, **Interfaces**, **Test Cases**, **Migrations**
- **Overview**: total simulations, success/failure counts, success rate, avg duration, charts by system, message type, payload format, middleware usage, timeline
- **Systems**: system involvement counts, system pair breakdown with success/failure rates
- **Interfaces**: per-interface usage stats with avg duration, message type distribution, middleware breakdown
- **Test Cases**: S/4HANA test case counts by module, direction, format, and scenario; module detail cards
- **Migrations**: migration test KPIs (total, success, failure, avg duration), platform pair breakdown, iFlow usage, payload format distribution, migration timeline, recent migration test log
- Refresh and Clear History controls (clears both simulation and migration data)
- Data persisted in localStorage (`simulation-analytics` and `migration-analytics` keys)

### Migration Test (/migration)
- **Platform selector**: SAP CPI, MuleSoft Anypoint, Dell Boomi, IBM ACE, Azure Integration Services, WSO2 MI
- **Source & Target Tenant Connections**: configurable base URL + auth (Basic, Bearer, API Key, OAuth Client Credentials)
  - Save/Load connection configs per platform (persisted in localStorage, secrets excluded)
  - Test Connection button with detailed console feedback and fix suggestions
- **Message Processing Logs**: fetches via platform-specific OData/REST APIs
  - SAP CPI: `/api/v1/MessageProcessingLogs` (MessageGuid, IntegrationFlowName, Status, LogStart, LogEnd, Sender, Receiver)
  - Other platforms: mapped to equivalent APIs (Anypoint Monitoring, Boomi ExecutionRecord, etc.)
  - Table view with Message ID, iFlow Name, Status, Timestamp, select action
  - Handles SAP `/Date()` timestamp format
- **Payload Fetch**: downloads payload from selected message via configurable source
  - SAP CPI sources (tried in order): Attachments, MessageStoreEntries, DataStoreEntries
  - Attachments: uses `MessageProcessingLogAttachments` entity set with `__metadata.media_src` for reliable downloads
  - DataStoreEntries: strict matching by MessageId, CorrelationId, or unique iFlow name — never returns unrelated entries
  - Binary payload support: auto-detects ZIP/GZIP, decompresses via JSZip or DecompressionStream
  - Backend `/api/proxy/binary` route returns base64-encoded binary responses
  - Payload viewer with edit mode toggle, copy button
  - Manual paste and file upload alternatives
- **Target iFlows**: fetches deployed iFlows/endpoints from target tenant
  - SAP CPI: `/api/v1/IntegrationRuntimeArtifacts` with ServiceEndpoints for full runtime URLs (with `-rt` host)
  - Search/filter iFlows, select for replay, or enter custom endpoint (full URL or path)
- **Send to Target**: POSTs payload to selected iFlow endpoint on target tenant
  - Content-Type selector: auto-detect, application/xml, application/json, text/xml, text/plain, x-www-form-urlencoded, multipart/form-data
  - Shows HTTP status, response body, elapsed time
  - Captures target response payload for comparison
  - Each send-to-target is recorded as a MigrationRecord in localStorage for analytics tracking
- **Dual Payload Fetch**: fetches both incoming (before mapping) and outgoing (after mapping) payloads from SAP CPI Attachments
  - Identifies payloads by attachment name labels (before/incoming/request vs after/outgoing/response)
  - Falls back to first/last attachment if no labels found
  - Handles partial matches (incoming found but not outgoing, or vice versa)
- **Payload Comparison Card**: after fetching payloads and sending to target, shows a comparison panel with 4 payload slots:
  - Source Incoming, Source Outgoing, Target Incoming (sent payload), Target Outgoing (response)
  - Compare buttons: Source In/Out, Target In/Out, Incoming (Source vs Target), Outgoing (Source vs Target)
  - All compare buttons navigate to /compare via sessionStorage
- **Console Panel**: real-time log of all operations with timestamps
  - Levels: info, success, error, warn, debug
  - Error entries include suggested fixes (auth issues, 404s, missing trace config, etc.)
  - Clear button to reset console

### Settings (/settings)
- **General**: AI model configuration (OpenAI, Anthropic, Google AI, Azure, Local), backend database setup (PostgreSQL, MySQL, MSSQL, Oracle, MongoDB, SQLite)
- **Integrations**: GitHub connection (repo, branch, OAuth), test cycle management (HP ALM/QC, Jira Xray/Zephyr, Azure DevOps, TestRail, qTest, PractiTest, TestLink, Rally, SpiraTest)
- **Notifications**: configurable channels (Email, Slack, Microsoft Teams, Webhook) with enable/disable per channel
- **Alerts**: alert rules with trigger events (simulation failure, validation failure, warnings, test generation, connection failure, payload mismatch), severity levels (info/warning/critical), and channel routing
- Settings persisted in localStorage (`app-settings` key) with deep-merge defaults

### AI Assistant (floating chatbot)
- Floating button at bottom-right corner, expands into a chat panel
- GyanX.AI branded with Sparkles icon
- Local pattern matching (no external AI API needed) answers questions about:
  - Simulation analytics (counts, success rates, durations)
  - Migration test results (success/failure, platform pairs)
  - Available test cases, integrations, settings
  - Navigation to any page
- Suggestion chips for common queries
- Action buttons to navigate to relevant pages
- Reads from localStorage analytics data (simulation + migration records)
- Available on all pages via app-layout.tsx

## Architecture
- Backend proxy at `/api/proxy` (POST), `/api/proxy/test` (POST), and `/api/proxy/binary` (POST) for external system connectivity
- Otherwise **frontend-only tool** - no database needed
- Built with React + TypeScript + Tailwind CSS + shadcn/ui
- Diff computation via `diff` package
- YAML support via `js-yaml` package
- XSD/WSDL parsing via browser DOMParser
- Word (.docx) extraction via `mammoth` package
- PowerPoint (.pptx) extraction via `jszip` package

## Key Files
- `client/src/components/app-layout.tsx` - Shared layout with navigation and theme toggle
- `client/src/pages/dashboard.tsx` - Dashboard home page with KPIs, connectivity, activity
- `client/src/pages/compare.tsx` - Payload compare page
- `client/src/pages/test-cases.tsx` - XSD/WSDL test case generator page
- `client/src/pages/simulation.tsx` - E2E system simulation page
- `client/src/lib/diff-utils.ts` - Diff computation, formatting, validation utilities
- `client/src/lib/schema-parser.ts` - XSD/WSDL parsing and test case generation
- `client/src/lib/systems-data.ts` - System definitions, sample payloads, and transformation logic
- `client/src/lib/s4hana-test-cases.ts` - S/4HANA standard test cases and design spec parser
- `client/src/lib/doc-parser.ts` - Word (.docx) and PowerPoint (.pptx) text extraction
- `client/src/pages/migration.tsx` - Migration test page (ERP and Middleware migration)
- `client/src/pages/analytics.tsx` - Analytics dashboard page
- `client/src/pages/settings.tsx` - Settings page (General, Integrations, Notifications, Alerts)
- `client/src/lib/analytics-store.ts` - Simulation and migration tracking and analytics computation (localStorage)
- `client/src/lib/settings-store.ts` - Settings persistence and configuration types (localStorage)
- `client/src/components/ai-assistant.tsx` - Floating AI assistant chatbot component
- `client/src/components/app-sidebar.tsx` - Left sidebar navigation with GyanX.AI branding
- `client/src/components/connection-dialog.tsx` - Connection config dialog for loading live system data
- `client/src/components/middleware-connect-dialog.tsx` - Middleware connection config dialog (MuleSoft, SAP CPI, etc.)
- `server/routes.ts` - Backend API with proxy endpoints for external system connectivity
- `client/src/App.tsx` - Router setup

## Cross-Page Integration
- sessionStorage keys: `compare-left`, `compare-right`, `compare-format` for passing payloads to Compare page
- sessionStorage keys: `simulation-test-payload`, `simulation-test-name` for sending test case payloads to Simulation page

## Running
- `npm run dev` starts the Express + Vite dev server on port 5000
