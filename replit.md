# Integration Test Tool (GyanX.AI)

## Overview
GyanX.AI is an enterprise integration test tool designed to streamline and enhance the testing of complex system integrations. It provides capabilities for payload comparison, intelligent test case generation, and end-to-end system simulation. The tool aims to simplify the validation of data flows across diverse enterprise applications like SAP, Salesforce, Oracle EBS, and various middleware platforms. Its core purpose is to accelerate integration development cycles, improve data consistency, and ensure robust system interoperability, ultimately reducing integration errors and improving deployment confidence for businesses.

## User Preferences
I prefer clear, concise explanations and direct answers. For development, I favor an iterative approach, with changes explained before implementation. Please ensure all code is well-documented, and adhere to best practices. Do not make changes to files within the `server/` directory without explicit instruction.

## System Architecture
The application is primarily a frontend-only tool built with **React**, **TypeScript**, **Tailwind CSS**, and **shadcn/ui**, providing a modern and responsive user interface.

**UI/UX Decisions:**
- **Dashboard:** Features KPI cards, system connectivity status, recent simulation lists, and quick action cards for navigation.
- **Payload Comparison:** Offers side-by-side diff viewing with syntax highlighting for JSON, XML, YAML, and Plain Text, including auto-formatting and validation.
- **Test Case Generation:** Supports generating test cases from various sources:
    - **S/4HANA Standard:** Predefined test cases across SAP modules with realistic sample payloads.
    - **XSD/WSDL:** Generates XML/SOAP test cases from schema definitions, including smart sample data.
    - **Design Spec:** Extracts interface definitions from documents (.md, .txt, .csv, .docx, .pptx) to generate test payloads.
    - **Migration:** Saves fetched payloads from migration tests or allows direct file uploads.
- **E2E Simulation:**
    - Simulates message flows between 10 different enterprise systems (e.g., SAP ERP, Salesforce, Kafka).
    - Supports specific data formats per system (e.g., IDoc, OData for SAP; REST API, SOAP API for Salesforce).
    - Features animated step-by-step simulation with automatic payload transformation.
    - Optional middleware simulation (MuleSoft, SAP CPI, etc.) with interface validation, field mapping, and error reporting.
    - Allows manual payload input via paste or file upload.
    - Connects to client systems for loading live data with configurable authentication and connection saving.
- **Analytics:** Provides comprehensive dashboards across Overview, Systems, Interfaces, Test Cases, and Migrations, tracking simulation metrics, success rates, and trends.
- **Migration Test:**
    - Supports multiple middleware platforms (SAP CPI, MuleSoft, Dell Boomi).
    - Configurable source and target tenant connections with authentication.
    - Fetches Message Processing Logs and message payloads via platform-specific APIs.
    - Supports dual payload fetch (incoming and outgoing) for detailed comparison.
    - Provides a comparison panel for source and target payloads.
- **Settings:** Configurable AI model, backend database, GitHub integration, test cycle management tools, notifications, and alerts.

**Technical Implementations:**
- **Backend Proxy:** A minimal Express.js backend provides `/api/proxy`, `/api/proxy/test`, and `/api/proxy/binary` endpoints to handle external system connectivity, bypassing CORS restrictions and enabling secure binary payload fetching. This is the only backend component; the tool is otherwise frontend-only.
- **State Management & Persistence:** LocalStorage is utilized for persisting application settings, analytics data, and connection configurations, ensuring user preferences and historical data are retained across sessions. SessionStorage is used for temporary data passing between pages (e.g., payloads for comparison).
- **Diffing:** Uses the `diff` package for side-by-side payload comparison.
- **Schema Parsing:** Browser's native `DOMParser` is used for XSD/WSDL parsing.
- **Document Parsing:** `mammoth` for Word (.docx) and `jszip` for PowerPoint (.pptx) content extraction.
- **YAML Support:** `js-yaml` library for YAML parsing and serialization.
- **AI Assistant:** A floating chatbot provides local pattern matching for answering queries about analytics, test cases, integrations, and navigation, without relying on external AI APIs.

## External Dependencies
- **GitHub:** For integration with version control systems (repo, branch, OAuth).
- **Test Management Tools:** HP ALM/QC, Jira Xray/Zephyr, Azure DevOps, TestRail, qTest, PractiTest, TestLink, Rally, SpiraTest for test cycle management.
- **Notification Services:** Email, Slack, Microsoft Teams, Webhook for alerts and notifications.
- **AI Models:** Supports integration with OpenAI, Anthropic, Google AI, Azure, and local AI models (configurable).
- **Databases (Backend):** Configurable for PostgreSQL, MySQL, MSSQL, Oracle, MongoDB, SQLite (though the tool itself is frontend-only, these are listed in settings for potential future backend integration or configuration).
- **Middleware Platforms:** MuleSoft, Dell Boomi, SAP CPI, IBM ACE, Azure Integration, WSO2 (for E2E simulation and Migration Testing).