# Payload Compare

A client-side payload comparison and test case generation tool.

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

## Architecture
- **Frontend-only tool** - no database or backend API needed
- Built with React + TypeScript + Tailwind CSS + shadcn/ui
- Diff computation via `diff` package
- YAML support via `js-yaml` package
- XSD/WSDL parsing via browser DOMParser

## Key Files
- `client/src/components/app-layout.tsx` - Shared layout with navigation and theme toggle
- `client/src/pages/compare.tsx` - Payload compare page
- `client/src/pages/test-cases.tsx` - XSD/WSDL test case generator page
- `client/src/lib/diff-utils.ts` - Diff computation, formatting, validation utilities
- `client/src/lib/schema-parser.ts` - XSD/WSDL parsing and test case generation
- `client/src/App.tsx` - Router setup

## Running
- `npm run dev` starts the Express + Vite dev server on port 5000
