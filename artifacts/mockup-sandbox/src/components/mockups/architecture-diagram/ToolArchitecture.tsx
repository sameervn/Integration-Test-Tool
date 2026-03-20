import { useEffect, useRef, useState } from "react";

const diagram = `graph TB
    subgraph ENTRY["<b>Dashboard</b>"]
        D1["KPI Cards\nSimulations · Success Rate · Duration · Test Cases"]
        D2["System Connectivity\nDB · GitHub · Test Mgmt · AI Model"]
        D3["Recent Activity & Quick Actions"]
    end

    subgraph COMPARE["<b>Payload Compare</b>"]
        C1["Side-by-Side Diff\nJSON · XML · YAML · Text"]
        C2["Auto-Format · Minify · Validate"]
        C3["Upload · Paste · Swap · Copy"]
    end

    subgraph TESTCASES["<b>Test Cases</b>"]
        TC1["S/4HANA Standard\n16 cases · 8 SAP modules"]
        TC2["XSD / WSDL\nAuto-generate from schema"]
        TC3["Design Spec\n.docx · .pptx · .md · .csv"]
        TC4["Migration\nSaved payloads & uploads"]
    end

    subgraph SIMULATION["<b>E2E Simulation</b>"]
        S1["10 Enterprise Systems\nSAP · Salesforce · Oracle · Workday · etc."]
        S2["6 Middleware Options\nMuleSoft · Boomi · SAP CPI · IBM ACE · Azure · WSO2"]
        S3["6-Step Flow\nPrepare → Validate → Transform → Route → Receive → ACK"]
        S4["Live System Connect\nBearer · Basic · API Key · OAuth"]
    end

    subgraph MIGRATION["<b>Migration Test</b>"]
        M1["Multi-Platform Support\nSAP CPI · MuleSoft · Boomi · IBM ACE · Azure · WSO2"]
        M2["Source & Target Tenants\nDual payload fetch - incoming & outgoing"]
        M3["Message Log Browser\nOData / REST API fetch"]
        M4["4-Quadrant Compare\nSrc In/Out vs Tgt In/Out"]
    end

    subgraph ANALYTICS["<b>Analytics</b>"]
        A1["Overview\nCharts · Success rates · Duration trends"]
        A2["Systems & Interfaces\nPair breakdown · Usage stats"]
        A3["Test Cases & Migrations\nModule coverage · Platform pairs · iFlow usage"]
    end

    subgraph SUPPORT["<b>Support Features</b>"]
        SF1["AI Assistant\nContext-aware floating chatbot"]
        SF2["Settings\nAI Model · DB · Integrations · Alerts"]
        SF3["Notifications\nEmail · Slack · Teams · Webhook"]
    end

    subgraph BACKEND["<b>Backend Services</b>"]
        B1["Express Proxy\n/api/proxy · /api/proxy/binary"]
        B2["OAuth Token Fetch & CORS Bypass"]
    end

    subgraph STORAGE["<b>Client Storage</b>"]
        ST1["localStorage\nSettings · Analytics · Test Cases · Connections"]
        ST2["sessionStorage\nCross-page payload transfer"]
    end

    ENTRY -->|Navigate| COMPARE
    ENTRY -->|Navigate| TESTCASES
    ENTRY -->|Navigate| SIMULATION
    ENTRY -->|Navigate| ANALYTICS

    TESTCASES -->|"Send to Simulate"| SIMULATION
    TESTCASES -->|"Send to Migration"| MIGRATION
    TESTCASES -->|"Send to Compare"| COMPARE

    SIMULATION -->|"Compare Payloads"| COMPARE
    SIMULATION -->|"Track Results"| ANALYTICS

    MIGRATION -->|"Compare In/Out"| COMPARE
    MIGRATION -->|"Save as Test Case"| TESTCASES
    MIGRATION -->|"Track Results"| ANALYTICS

    SIMULATION -->|"External Calls"| BACKEND
    MIGRATION -->|"Tenant API Calls"| BACKEND

    SIMULATION -.->|Persist| STORAGE
    MIGRATION -.->|Persist| STORAGE
    ANALYTICS -.->|Read| STORAGE
    SUPPORT -.->|Read/Write| STORAGE

    style ENTRY fill:#DBEAFE,stroke:#2563EB,stroke-width:2px
    style COMPARE fill:#E0E7FF,stroke:#4F46E5,stroke-width:2px
    style TESTCASES fill:#F0FDF4,stroke:#16A34A,stroke-width:2px
    style SIMULATION fill:#FFF7ED,stroke:#EA580C,stroke-width:2px
    style MIGRATION fill:#FDF4FF,stroke:#9333EA,stroke-width:2px
    style ANALYTICS fill:#FEF2F2,stroke:#DC2626,stroke-width:2px
    style SUPPORT fill:#F0F9FF,stroke:#0284C7,stroke-width:2px
    style BACKEND fill:#F1F5F9,stroke:#64748B,stroke-width:2px
    style STORAGE fill:#FEFCE8,stroke:#CA8A04,stroke-width:2px
`;

export function ToolArchitecture() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAndRender = async () => {
      try {
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js";
        script.onload = async () => {
          const mermaid = (window as any).mermaid;
          mermaid.initialize({
            startOnLoad: false,
            theme: "base",
            themeVariables: {
              primaryColor: "#DBEAFE",
              primaryTextColor: "#1E3A5F",
              primaryBorderColor: "#2563EB",
              lineColor: "#94A3B8",
              secondaryColor: "#F0FDF4",
              tertiaryColor: "#FFF7ED",
              fontFamily: "Inter, system-ui, sans-serif",
              fontSize: "12px",
            },
            flowchart: {
              htmlLabels: true,
              curve: "basis",
              padding: 12,
              nodeSpacing: 30,
              rankSpacing: 40,
            },
          });

          if (containerRef.current) {
            try {
              const { svg } = await mermaid.render("mermaid-arch", diagram);
              containerRef.current.innerHTML = svg;
              const svgEl = containerRef.current.querySelector("svg");
              if (svgEl) {
                svgEl.style.maxWidth = "100%";
                svgEl.style.height = "auto";
                svgEl.removeAttribute("width");
              }
              setLoading(false);
            } catch (renderErr: any) {
              setError(renderErr?.message || String(renderErr));
              setLoading(false);
            }
          }
        };
        script.onerror = () => {
          setError("Failed to load Mermaid library");
          setLoading(false);
        };
        document.head.appendChild(script);
      } catch (err: any) {
        setError(err?.message || String(err));
        setLoading(false);
      }
    };
    loadAndRender();
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)",
        padding: "24px",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1400, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div
            style={{
              display: "inline-block",
              background: "#1E3A5F",
              color: "#fff",
              padding: "8px 24px",
              borderRadius: 8,
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: "-0.5px",
              marginBottom: 6,
            }}
          >
            GyanX.AI — Integration Test Tool
          </div>
          <p style={{ fontSize: 13, color: "#64748B", margin: "6px 0 0" }}>
            Architecture & Feature Map
          </p>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            padding: 20,
            boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
            border: "1px solid #e2e8f0",
            overflow: "auto",
            minHeight: 400,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {loading && !error && (
            <div style={{ textAlign: "center", color: "#94A3B8" }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  border: "3px solid #e2e8f0",
                  borderTopColor: "#2563EB",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                  margin: "0 auto 12px",
                }}
              />
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              Rendering diagram...
            </div>
          )}
          {error && (
            <div style={{ color: "#DC2626", textAlign: "center" }}>
              <p style={{ fontWeight: 600 }}>Render Error</p>
              <pre style={{ fontSize: 11, maxWidth: 600, overflow: "auto" }}>{error}</pre>
            </div>
          )}
          <div ref={containerRef} style={{ width: "100%" }} />
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            justifyContent: "center",
            marginTop: 16,
          }}
        >
          {[
            { color: "#DBEAFE", border: "#2563EB", label: "Dashboard" },
            { color: "#E0E7FF", border: "#4F46E5", label: "Compare" },
            { color: "#F0FDF4", border: "#16A34A", label: "Test Cases" },
            { color: "#FFF7ED", border: "#EA580C", label: "E2E Simulation" },
            { color: "#FDF4FF", border: "#9333EA", label: "Migration Test" },
            { color: "#FEF2F2", border: "#DC2626", label: "Analytics" },
            { color: "#F0F9FF", border: "#0284C7", label: "Support" },
            { color: "#F1F5F9", border: "#64748B", label: "Backend" },
            { color: "#FEFCE8", border: "#CA8A04", label: "Storage" },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                fontSize: 11,
                color: "#475569",
                fontWeight: 500,
              }}
            >
              <div
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  background: item.color,
                  border: `2px solid ${item.border}`,
                }}
              />
              {item.label}
            </div>
          ))}
        </div>

        <div
          style={{
            textAlign: "center",
            marginTop: 16,
            fontSize: 11,
            color: "#94A3B8",
          }}
        >
          Solid arrows = navigation / data flow &nbsp;·&nbsp; Dashed arrows = persistence
        </div>
      </div>
    </div>
  );
}
