# Payload Compare

A client-side payload comparison and developer tooling app.

## Features

### Compare (/)
- Compare payloads in JSON, XML, YAML, and Plain Text formats
- Auto-format (beautify) and minify payloads
- Side-by-side diff view with additions/deletions highlighting
- Format auto-detection on paste
- Validation indicators per panel
- Copy/paste/upload/clear/swap actions
- File upload and drag-and-drop support
- Responsive layout (stacked on mobile, side-by-side on desktop)

### Test Cases (/test-cases)
- Upload XSD or WSDL schema files
- Auto-parses schema to generate sample XML test cases
- XSD: generates Standard, Minimal, and Full variants per root element
- WSDL: generates SOAP request/response envelopes per operation
- Smart sample data based on element names and types
- Filter test cases by category (request/response/element)
- Expand/collapse individual or all test cases
- Copy, download, or send test cases directly to the Compare page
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
- **Connect to Client Systems**: "Load from System" (sender) and "Connect to {System}" (receiver) buttons open connection dialogs
  - Configure endpoint URL, HTTP method, authentication (None/Bearer/Basic/API Key), custom headers, request body
  - Test connectivity before loading data
  - Load live data from external systems via backend proxy (avoids CORS)
  - Preview loaded response data with line numbers
  - Use loaded data as simulation payload
  - Save/load connection configurations per system (persisted in localStorage)
- Cancellation on selection change or component unmount

## Architecture
- Backend proxy at `/api/proxy` (POST) and `/api/proxy/test` (POST) for external system connectivity
- Otherwise **frontend-only tool** - no database needed
- Built with React + TypeScript + Tailwind CSS + shadcn/ui
- Diff computation via `diff` package
- YAML support via `js-yaml` package
- XSD/WSDL parsing via browser DOMParser

## Key Files
- `client/src/components/app-layout.tsx` - Shared layout with navigation and theme toggle
- `client/src/pages/compare.tsx` - Payload compare page
- `client/src/pages/test-cases.tsx` - XSD/WSDL test case generator page
- `client/src/pages/simulation.tsx` - E2E system simulation page
- `client/src/lib/diff-utils.ts` - Diff computation, formatting, validation utilities
- `client/src/lib/schema-parser.ts` - XSD/WSDL parsing and test case generation
- `client/src/lib/systems-data.ts` - System definitions, sample payloads, and transformation logic
- `client/src/components/connection-dialog.tsx` - Connection config dialog for loading live system data
- `client/src/components/middleware-connect-dialog.tsx` - Middleware connection config dialog (MuleSoft, SAP CPI, etc.)
- `server/routes.ts` - Backend API with proxy endpoints for external system connectivity
- `client/src/App.tsx` - Router setup

## Cross-Page Integration
- sessionStorage keys: `compare-left`, `compare-right`, `compare-format` for passing payloads to Compare page

## Running
- `npm run dev` starts the Express + Vite dev server on port 5000
