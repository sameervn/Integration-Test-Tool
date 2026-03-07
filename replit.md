# Payload Compare

A client-side payload comparison tool that supports multiple formats with side-by-side diff highlighting.

## Features
- Compare payloads in JSON, XML, YAML, and Plain Text formats
- Auto-format (beautify) and minify payloads
- Side-by-side diff view with additions/deletions highlighting
- Format auto-detection on paste
- Validation indicators per panel
- Copy/paste/clear/swap actions
- Dark mode toggle
- Responsive layout (stacked on mobile, side-by-side on desktop)

## Architecture
- **Frontend-only tool** - no database or backend API needed
- Built with React + TypeScript + Tailwind CSS + shadcn/ui
- Diff computation via `diff` package
- YAML support via `js-yaml` package

## Key Files
- `client/src/pages/compare.tsx` - Main compare page with all UI
- `client/src/lib/diff-utils.ts` - Diff computation, formatting, validation utilities
- `client/src/App.tsx` - Router setup

## Running
- `npm run dev` starts the Express + Vite dev server on port 5000
