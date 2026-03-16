import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowRightLeft,
  Plug,
  Download,
  Upload,
  CheckCircle2,
  XCircle,
  Loader2,
  Server,
  Layers,
  FileText,
  AlertTriangle,
  RefreshCw,
  Trash2,
  Copy,
  CircleDot,
  Terminal,
  Eye,
  Edit3,
  Send,
  Save,
  Info,
  Wrench,
  Zap,
  List,
  Package,
  ArrowRight,
  GripHorizontal,
  Maximize2,
  Minimize2,
} from "lucide-react";

type MiddlewarePlatform = {
  id: string;
  name: string;
  messagesApi: string;
  messagesApiHelp: string;
  payloadSources: string[];
  iflowsApi: string;
  iflowsApiHelp: string;
  sendEndpointPattern: string;
  authTypes: string[];
  defaultAuthType: string;
  messagesMethod?: string;
  iflowsMethod?: string;
  messagesBody?: string;
  iflowsBody?: string;
};

const MIDDLEWARE_PLATFORMS: MiddlewarePlatform[] = [
  {
    id: "sap-cpi",
    name: "SAP CPI / Integration Suite",
    messagesApi: "/api/v1/MessageProcessingLogs?$orderby=LogEnd desc&$top=50&$format=json",
    messagesApiHelp: "OData: /api/v1/MessageProcessingLogs — MessageGuid, IntegrationFlowName, Status, LogStart, LogEnd",
    payloadSources: ["All (try all sources)", "PersistedMessages", "Attachments", "MessageStoreEntries", "DataStoreEntries"],
    iflowsApi: "/api/v1/IntegrationRuntimeArtifacts?$format=json",
    iflowsApiHelp: "OData: /api/v1/IntegrationRuntimeArtifacts — lists deployed runtime artifacts (Id, Name, Version, Type)",
    sendEndpointPattern: "/http/{endpoint}",
    authTypes: ["basic", "oauth-client"],
    defaultAuthType: "basic",
  },
  {
    id: "mulesoft",
    name: "MuleSoft Anypoint",
    messagesApi: "/monitoring/archive/api/v1/events?limit=50&orderByDate=DESC",
    messagesApiHelp: "Set Base URL to Anypoint control plane (e.g., https://anypoint.mulesoft.com).",
    payloadSources: ["All (try all sources)", "payload", "objectStore"],
    iflowsApi: "/apimanager/api/v1/organizations/me/environments/me/apis",
    iflowsApiHelp: "API Manager: lists deployed APIs.",
    sendEndpointPattern: "/api/{endpoint}",
    authTypes: ["bearer", "basic"],
    defaultAuthType: "bearer",
  },
  {
    id: "dell-boomi",
    name: "Dell Boomi",
    messagesApi: "/api/rest/v1/ExecutionRecord/query",
    messagesApiHelp: "Boomi API: POST query for execution records.",
    payloadSources: ["All (try all sources)", "executionRecord", "processLog"],
    iflowsApi: "/api/rest/v1/Process/query",
    iflowsApiHelp: "Boomi API: POST query to list deployed processes.",
    sendEndpointPattern: "/ws/simple/{endpoint}",
    authTypes: ["basic", "api-key"],
    defaultAuthType: "basic",
    messagesMethod: "POST",
    iflowsMethod: "POST",
    messagesBody: JSON.stringify({ QueryFilter: { expression: { operator: "GREATER_THAN_OR_EQUAL", property: "executionTime", argument: [new Date(Date.now() - 7 * 86400000).toISOString()] } } }),
    iflowsBody: JSON.stringify({ QueryFilter: { expression: { operator: "EQUALS", property: "currentVersion", argument: ["true"] } } }),
  },
  {
    id: "ibm-ace",
    name: "IBM App Connect Enterprise",
    messagesApi: "/apiv2/monitor/events?limit=50",
    messagesApiHelp: "ACE Admin REST API: /apiv2/monitor/events",
    payloadSources: ["All (try all sources)", "monitoringEvents", "recordReplay"],
    iflowsApi: "/apiv2/deploy/messageflows",
    iflowsApiHelp: "ACE Admin API: list deployed message flows",
    sendEndpointPattern: "/flow/{endpoint}",
    authTypes: ["basic", "bearer", "api-key"],
    defaultAuthType: "basic",
  },
  {
    id: "azure-integration",
    name: "Azure Integration Services",
    messagesApi: "/providers/Microsoft.Logic/workflows?api-version=2016-06-01",
    messagesApiHelp: "Azure Management API: list Logic Apps workflow runs",
    payloadSources: ["All (try all sources)", "runHistory", "trackedProperties"],
    iflowsApi: "/providers/Microsoft.Logic/workflows?api-version=2016-06-01",
    iflowsApiHelp: "Azure Management API: list Logic Apps",
    sendEndpointPattern: "/triggers/manual/paths/invoke",
    authTypes: ["bearer", "oauth-client"],
    defaultAuthType: "bearer",
  },
  {
    id: "wso2",
    name: "WSO2 Micro Integrator",
    messagesApi: "/management/apis",
    messagesApiHelp: "WSO2 MI Management API: list recent API invocations",
    payloadSources: ["All (try all sources)", "carbonLogs", "analyticsEvents"],
    iflowsApi: "/management/apis",
    iflowsApiHelp: "WSO2 MI Management API: list deployed APIs/proxies",
    sendEndpointPattern: "/services/{endpoint}",
    authTypes: ["basic", "bearer"],
    defaultAuthType: "basic",
  },
];

interface TenantConnection {
  baseUrl: string;
  authType: "none" | "basic" | "bearer" | "api-key" | "oauth-client";
  username: string;
  password: string;
  token: string;
  apiKey: string;
  clientId: string;
  clientSecret: string;
  tokenUrl: string;
  connected: boolean;
  testing: boolean;
  testResult: { success: boolean; message: string } | null;
  savedName: string;
}

interface MessageLog {
  messageGuid: string;
  integrationFlowName: string;
  status: string;
  logStart: string;
  logEnd: string;
  sender: string;
  receiver: string;
  customStatus?: string;
  applicationMessageId?: string;
  raw: Record<string, any>;
}

interface IFlowEntry {
  id: string;
  name: string;
  version?: string;
  type?: string;
  deployedOn?: string;
  endpoint?: string;
}

interface ConsoleEntry {
  timestamp: number;
  level: "info" | "success" | "error" | "warn" | "debug";
  message: string;
  detail?: string;
  fix?: string;
}

const defaultTenantConnection = (): TenantConnection => ({
  baseUrl: "",
  authType: "basic",
  username: "",
  password: "",
  token: "",
  apiKey: "",
  clientId: "",
  clientSecret: "",
  tokenUrl: "",
  connected: false,
  testing: false,
  testResult: null,
  savedName: "",
});

function buildAuthHeaders(conn: TenantConnection): Record<string, string> {
  const h: Record<string, string> = {};
  if (conn.authType === "basic" && conn.username && conn.password) {
    h["Authorization"] = `Basic ${btoa(`${conn.username}:${conn.password}`)}`;
  } else if (conn.authType === "bearer" && conn.token) {
    h["Authorization"] = `Bearer ${conn.token}`;
  } else if (conn.authType === "api-key" && conn.apiKey) {
    h["X-API-Key"] = conn.apiKey;
  }
  return h;
}

async function fetchOAuthToken(tokenUrl: string, clientId: string, clientSecret: string): Promise<string> {
  const resp = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: tokenUrl,
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Authorization": `Basic ${btoa(`${clientId}:${clientSecret}`)}` },
      body: "grant_type=client_credentials",
      timeout: 10000,
    }),
  });
  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  const parsed = JSON.parse(data.body);
  if (parsed.access_token) return parsed.access_token;
  throw new Error("No access_token in OAuth response");
}

async function getAuthHeaders(conn: TenantConnection): Promise<Record<string, string>> {
  const h = buildAuthHeaders(conn);
  if (conn.authType === "oauth-client" && conn.clientId && conn.clientSecret && conn.tokenUrl) {
    const token = await fetchOAuthToken(conn.tokenUrl, conn.clientId, conn.clientSecret);
    h["Authorization"] = `Bearer ${token}`;
  }
  return h;
}

async function proxyRequest(baseUrl: string, path: string, headers: Record<string, string>, method: string = "GET", body?: string): Promise<any> {
  const url = baseUrl.replace(/\/+$/, "") + path;
  const reqHeaders = { ...headers };
  if (!reqHeaders["Accept"]) reqHeaders["Accept"] = "application/json";
  if (method === "POST" && body && !reqHeaders["Content-Type"]) reqHeaders["Content-Type"] = "application/json";
  const payload: any = { url, method, headers: reqHeaders, timeout: 20000 };
  if (method !== "GET" && body) payload.body = body;
  const resp = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  if (data.status >= 400) throw new Error(`HTTP ${data.status} ${data.statusText || ""}: ${(data.body || "").slice(0, 500)}`);
  return { body: data.body, status: data.status, statusText: data.statusText, contentType: data.contentType, headers: data.headers, elapsed: data.elapsed };
}

async function proxySendWithCsrf(
  baseUrl: string,
  path: string,
  payload: string,
  headers: Record<string, string>,
  contentType: string,
  addLog: (e: Omit<ConsoleEntry, "timestamp">) => void,
): Promise<any> {
  const url = baseUrl.replace(/\/+$/, "") + path;

  addLog({ level: "debug", message: "Step 1: Fetching CSRF token...", detail: `GET ${url} with X-CSRF-Token: Fetch` });
  const csrfResp = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url,
      method: "GET",
      headers: { ...headers, "X-CSRF-Token": "Fetch", "Accept": "application/json" },
      timeout: 15000,
    }),
  });
  const csrfData = await csrfResp.json();

  let csrfToken = "";
  let cookies = "";
  if (csrfData.headers) {
    csrfToken = csrfData.headers["x-csrf-token"] || csrfData.headers["X-CSRF-Token"] || csrfData.headers["X-Csrf-Token"] || "";
    cookies = csrfData.headers["set-cookie"] || csrfData.headers["Set-Cookie"] || "";
  }

  if (csrfToken && csrfToken !== "Required") {
    addLog({ level: "debug", message: `CSRF token obtained: ${csrfToken.slice(0, 12)}...`, detail: `Cookies: ${cookies ? "present" : "none"}` });
  } else {
    addLog({ level: "warn", message: "CSRF token not returned or marked 'Required'", detail: "Proceeding with POST anyway. If 403 persists, check CSRF protection settings." });
  }

  const sendHeaders: Record<string, string> = {
    ...headers,
    "Content-Type": contentType,
    "Accept": "application/json, application/xml, text/plain, */*",
  };
  if (csrfToken && csrfToken !== "Required") {
    sendHeaders["X-CSRF-Token"] = csrfToken;
  }
  if (cookies) {
    sendHeaders["Cookie"] = cookies;
  }

  addLog({ level: "debug", message: "Step 2: Sending POST with CSRF token...", detail: `Headers: Authorization, Content-Type=${contentType}${csrfToken ? ", X-CSRF-Token" : ""}${cookies ? ", Cookie" : ""}` });

  const resp = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url,
      method: "POST",
      headers: sendHeaders,
      body: payload,
      timeout: 30000,
    }),
  });
  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  return { body: data.body, status: data.status, contentType: data.contentType, elapsed: data.elapsed };
}

async function proxySend(baseUrl: string, path: string, payload: string, headers: Record<string, string>, contentType: string): Promise<any> {
  const url = baseUrl.replace(/\/+$/, "") + path;
  const resp = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url,
      method: "POST",
      headers: { ...headers, "Content-Type": contentType, "Accept": "application/json, application/xml, text/plain, */*" },
      body: payload,
      timeout: 30000,
    }),
  });
  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  return { body: data.body, status: data.status, contentType: data.contentType, elapsed: data.elapsed };
}

async function proxyGetBinary(baseUrl: string, path: string, headers: Record<string, string>): Promise<{ base64: string; contentType: string; size: number; status: number }> {
  const url = baseUrl.replace(/\/+$/, "") + path;
  const resp = await fetch("/api/proxy/binary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, method: "GET", headers, timeout: 30000 }),
  });
  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  if (data.status >= 400) throw new Error(`HTTP ${data.status} ${data.statusText}`);
  return data;
}

function base64ToText(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder("utf-8").decode(bytes);
}

async function tryUnzip(b64: string): Promise<string> {
  try {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    if (bytes[0] === 0x50 && bytes[1] === 0x4B) {
      const { default: JSZip } = await import("jszip");
      const zip = await JSZip.loadAsync(bytes);
      const fileNames = Object.keys(zip.files);
      if (fileNames.length === 0) throw new Error("Empty zip");
      return await zip.files[fileNames[0]].async("string");
    }
    if (bytes[0] === 0x1F && bytes[1] === 0x8B) {
      const ds = new DecompressionStream("gzip");
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const reader = ds.readable.getReader();
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      const total = chunks.reduce((s, c) => s + c.length, 0);
      const result = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) { result.set(c, offset); offset += c.length; }
      return new TextDecoder("utf-8").decode(result);
    }
    return base64ToText(b64);
  } catch {
    return base64ToText(b64);
  }
}

function formatTimestamp(ts: string): string {
  if (!ts) return "-";
  try { return new Date(ts).toLocaleString(); } catch { return ts; }
}

function statusBadgeVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  const s = status?.toUpperCase() || "";
  if (s === "COMPLETED" || s === "SUCCESS") return "default";
  if (s === "FAILED" || s === "ERROR") return "destructive";
  return "secondary";
}

const SAVED_CONNECTIONS_KEY = "migration-tenant-connections";

function saveTenantConnection(name: string, platformId: string, role: string, conn: TenantConnection) {
  const all = JSON.parse(localStorage.getItem(SAVED_CONNECTIONS_KEY) || "{}");
  all[`${platformId}-${role}`] = { name, baseUrl: conn.baseUrl, authType: conn.authType, username: conn.username, tokenUrl: conn.tokenUrl, clientId: conn.clientId };
  localStorage.setItem(SAVED_CONNECTIONS_KEY, JSON.stringify(all));
}

function loadTenantConnection(platformId: string, role: string): Partial<TenantConnection> | null {
  const all = JSON.parse(localStorage.getItem(SAVED_CONNECTIONS_KEY) || "{}");
  return all[`${platformId}-${role}`] || null;
}

function TenantConnectionPanel({
  label,
  role,
  conn,
  onChange,
  platformId,
  onPlatformChange,
  addLog,
}: {
  label: string;
  role: "source" | "target";
  conn: TenantConnection;
  onChange: (updates: Partial<TenantConnection>) => void;
  platformId: string;
  onPlatformChange: (id: string) => void;
  addLog: (entry: Omit<ConsoleEntry, "timestamp">) => void;
}) {
  const { toast } = useToast();

  const handleTest = useCallback(async () => {
    if (!conn.baseUrl.trim()) { toast({ title: "URL required", variant: "destructive" }); return; }
    onChange({ testing: true, testResult: null });
    addLog({ level: "info", message: `Testing ${label} connection...`, detail: conn.baseUrl });
    try {
      const headers = await getAuthHeaders(conn);
      const testPath = platformId === "sap-cpi" ? "/api/v1/$metadata" : "/";
      const resp = await fetch("/api/proxy/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: conn.baseUrl.replace(/\/+$/, "") + testPath, method: "GET", headers, timeout: 10000 }),
      });
      const data = await resp.json();
      if (data.success) {
        onChange({ testing: false, testResult: { success: true, message: `Connected — ${data.status} (${data.elapsed}ms)` }, connected: true });
        addLog({ level: "success", message: `${label} connected successfully`, detail: `HTTP ${data.status} in ${data.elapsed}ms` });
      } else {
        const msg = data.error || `HTTP ${data.status}`;
        onChange({ testing: false, testResult: { success: false, message: msg }, connected: false });
        addLog({ level: "error", message: `${label} connection failed: ${msg}`, fix: msg.includes("401") || msg.includes("403") ? "Check credentials." : "Verify the base URL." });
      }
    } catch (err: any) {
      onChange({ testing: false, testResult: { success: false, message: err.message }, connected: false });
      addLog({ level: "error", message: `${label} error: ${err.message}` });
    }
  }, [conn, platformId, label, onChange, addLog, toast]);

  const handleSave = useCallback(() => {
    if (!conn.savedName.trim()) { toast({ title: "Enter a connection name", variant: "destructive" }); return; }
    saveTenantConnection(conn.savedName, platformId, role, conn);
    addLog({ level: "info", message: `Saved ${label} connection as "${conn.savedName}"` });
    toast({ title: "Connection saved" });
  }, [conn, platformId, role, label, addLog, toast]);

  const handleLoad = useCallback(() => {
    const saved = loadTenantConnection(platformId, role);
    if (saved) { onChange(saved); addLog({ level: "info", message: `Loaded saved ${label} connection` }); toast({ title: "Connection loaded" }); }
    else toast({ title: "No saved connection found", variant: "destructive" });
  }, [platformId, role, label, onChange, addLog, toast]);

  return (
    <Card className="p-4 space-y-3" data-testid={`panel-${role}-connection`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold">{label}</span>
        </div>
        {conn.connected && (
          <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
          </Badge>
        )}
      </div>

      <div className="space-y-2">
        <div>
          <Label className="text-xs">Middleware Platform</Label>
          <Select value={platformId} onValueChange={onPlatformChange}>
            <SelectTrigger className="mt-1" data-testid={`select-${role}-platform`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MIDDLEWARE_PLATFORMS.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2">
          <Input placeholder="Connection Name" value={conn.savedName} onChange={(e) => onChange({ savedName: e.target.value })} className="flex-1" data-testid={`input-${role}-conn-name`} />
          <Button variant="outline" size="sm" onClick={handleSave} data-testid={`button-${role}-save`}><Save className="w-3.5 h-3.5 mr-1" /> Save</Button>
          <Button variant="outline" size="sm" onClick={handleLoad} data-testid={`button-${role}-load`}><Download className="w-3.5 h-3.5 mr-1" /> Load</Button>
        </div>

        <div>
          <Label className="text-xs">Tenant Base URL</Label>
          <Input
            placeholder={platformId === "sap-cpi" ? "https://<tmn>.hci.sap.hana.ondemand.com" : "https://your-middleware.example.com"}
            value={conn.baseUrl}
            onChange={(e) => onChange({ baseUrl: e.target.value })}
            className="mt-1"
            data-testid={`input-${role}-base-url`}
          />
        </div>

        <div>
          <Label className="text-xs">Authentication</Label>
          <Select value={conn.authType} onValueChange={(v: TenantConnection["authType"]) => onChange({ authType: v })}>
            <SelectTrigger className="mt-1" data-testid={`select-${role}-auth`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No Auth</SelectItem>
              <SelectItem value="basic">Basic Auth (Username/Password)</SelectItem>
              <SelectItem value="bearer">Bearer Token</SelectItem>
              <SelectItem value="api-key">API Key</SelectItem>
              <SelectItem value="oauth-client">OAuth Client Credentials</SelectItem>
            </SelectContent>
          </Select>
          {conn.authType === "basic" && (
            <div className="grid grid-cols-2 gap-2 mt-1.5">
              <Input placeholder="Username" value={conn.username} onChange={(e) => onChange({ username: e.target.value })} data-testid={`input-${role}-username`} />
              <Input type="password" placeholder="Password" value={conn.password} onChange={(e) => onChange({ password: e.target.value })} data-testid={`input-${role}-password`} />
            </div>
          )}
          {conn.authType === "bearer" && (
            <Input type="password" placeholder="Bearer Token" value={conn.token} onChange={(e) => onChange({ token: e.target.value })} className="mt-1.5" data-testid={`input-${role}-token`} />
          )}
          {conn.authType === "api-key" && (
            <Input type="password" placeholder="API Key" value={conn.apiKey} onChange={(e) => onChange({ apiKey: e.target.value })} className="mt-1.5" data-testid={`input-${role}-apikey`} />
          )}
          {conn.authType === "oauth-client" && (
            <div className="space-y-1.5 mt-1.5">
              <Input placeholder="Token URL" value={conn.tokenUrl} onChange={(e) => onChange({ tokenUrl: e.target.value })} data-testid={`input-${role}-token-url`} />
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Client ID" value={conn.clientId} onChange={(e) => onChange({ clientId: e.target.value })} data-testid={`input-${role}-client-id`} />
                <Input type="password" placeholder="Client Secret" value={conn.clientSecret} onChange={(e) => onChange({ clientSecret: e.target.value })} data-testid={`input-${role}-client-secret`} />
              </div>
            </div>
          )}
        </div>

        {conn.testResult && (
          <div className={`flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-md ${conn.testResult.success ? "bg-green-500/10 text-green-700 dark:text-green-400" : "bg-destructive/10 text-destructive"}`}>
            {conn.testResult.success ? <CheckCircle2 className="w-3 h-3 flex-shrink-0" /> : <XCircle className="w-3 h-3 flex-shrink-0" />}
            <span className="truncate">{conn.testResult.message}</span>
          </div>
        )}

        <Button variant="secondary" size="sm" onClick={handleTest} disabled={conn.testing || !conn.baseUrl.trim()} data-testid={`button-${role}-test`}>
          {conn.testing ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Plug className="w-3.5 h-3.5 mr-1" />}
          Test Connection
        </Button>
      </div>
    </Card>
  );
}

function ConsolePanel({ logs, onClear }: { logs: ConsoleEntry[]; onClear: () => void }) {
  const [consoleHeight, setConsoleHeight] = useState(250);
  const [isExpanded, setIsExpanded] = useState(false);
  const dragRef = useRef<{ startY: number; startH: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragRef.current = { startY: e.clientY, startH: consoleHeight };

    const handleMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const delta = dragRef.current.startY - ev.clientY;
      const newH = Math.max(100, Math.min(800, dragRef.current.startH + delta));
      setConsoleHeight(newH);
    };
    const handleUp = () => {
      dragRef.current = null;
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
  }, [consoleHeight]);

  const toggleExpand = useCallback(() => {
    if (isExpanded) {
      setConsoleHeight(250);
      setIsExpanded(false);
    } else {
      setConsoleHeight(600);
      setIsExpanded(true);
    }
  }, [isExpanded]);

  const levelIcon = (level: ConsoleEntry["level"]) => {
    switch (level) {
      case "success": return <CheckCircle2 className="w-3 h-3 text-green-500 flex-shrink-0" />;
      case "error": return <XCircle className="w-3 h-3 text-red-500 flex-shrink-0" />;
      case "warn": return <AlertTriangle className="w-3 h-3 text-yellow-500 flex-shrink-0" />;
      case "debug": return <Terminal className="w-3 h-3 text-blue-400 flex-shrink-0" />;
      default: return <Info className="w-3 h-3 text-blue-500 flex-shrink-0" />;
    }
  };
  const levelBg = (level: ConsoleEntry["level"]) => {
    switch (level) {
      case "error": return "bg-red-500/5 border-red-500/20";
      case "warn": return "bg-yellow-500/5 border-yellow-500/20";
      case "success": return "bg-green-500/5 border-green-500/20";
      default: return "bg-muted/30 border-transparent";
    }
  };

  return (
    <Card className="p-0 overflow-hidden" data-testid="panel-console">
      <div
        className="flex items-center justify-center cursor-ns-resize hover:bg-muted/50 transition-colors border-b select-none"
        onMouseDown={handleDragStart}
        data-testid="console-drag-handle"
      >
        <GripHorizontal className="w-4 h-4 text-muted-foreground/50 my-1" />
      </div>

      <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/20">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Console</span>
          {logs.length > 0 && <Badge variant="secondary" className="text-[10px]">{logs.length}</Badge>}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={toggleExpand} className="h-6 w-6 p-0" data-testid="button-toggle-console-size">
            {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={onClear} className="h-6 text-xs" data-testid="button-clear-console">
            <Trash2 className="w-3 h-3 mr-1" /> Clear
          </Button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="overflow-y-auto p-2"
        style={{ height: `${consoleHeight}px` }}
        data-testid="console-scroll-area"
      >
        {logs.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No console output yet.</p>
        ) : (
          <div className="space-y-1">
            {logs.map((log, idx) => (
              <div key={idx} className={`py-1 px-2 rounded text-xs border ${levelBg(log.level)}`} data-testid={`console-entry-${idx}`}>
                <div className="flex items-start gap-1.5">
                  {levelIcon(log.level)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 flex-wrap">
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      <span className="font-mono break-all">{log.message}</span>
                    </div>
                    {log.detail && <p className="text-[10px] text-muted-foreground mt-0.5 font-mono break-all">{log.detail}</p>}
                    {log.fix && (
                      <div className="flex items-start gap-1 mt-1 text-[10px] text-blue-600 dark:text-blue-400 bg-blue-500/10 px-1.5 py-1 rounded break-all">
                        <Wrench className="w-3 h-3 flex-shrink-0 mt-0.5" />
                        <span>{log.fix}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

const SAP_CPI_PAYLOAD_SOURCES_ORDER = ["PersistedMessages", "Attachments", "MessageStoreEntries", "DataStoreEntries"] as const;

async function fetchCpiPayloadFromSource(
  baseUrl: string,
  messageGuid: string,
  source: string,
  headers: Record<string, string>,
  addLog: (e: Omit<ConsoleEntry, "timestamp">) => void,
  selectedMsg?: MessageLog | null,
): Promise<string | null> {
  const reqHeaders = { ...headers, "Accept": "application/json" };

  if (source === "DataStoreEntries") {
    addLog({ level: "debug", message: "Trying DataStoreEntries (global data stores)...", detail: "/api/v1/DataStoreEntries?$format=json&$top=20&$orderby=DueAt desc" });
    try {
      const result = await proxyRequest(baseUrl, "/api/v1/DataStoreEntries?$format=json&$top=20&$orderby=DueAt desc", reqHeaders);
      const json = JSON.parse(result.body);
      const entries = json?.d?.results || json?.value || [];
      addLog({ level: "debug", message: `DataStoreEntries: found ${entries.length} entries total` });
      if (entries.length === 0) return null;

      let match = entries.find((e: any) => e.MessageId === messageGuid || e.Id === messageGuid);
      if (!match && selectedMsg?.integrationFlowName) {
        match = entries.find((e: any) =>
          (e.IntegrationFlow || "").toLowerCase().includes(selectedMsg.integrationFlowName.toLowerCase()) ||
          (e.DataStoreName || "").toLowerCase().includes(selectedMsg.integrationFlowName.toLowerCase())
        );
      }
      if (!match) match = entries[0];

      const entryId = match.Id || match.id;
      const storeName = match.DataStoreName || match.StoreName || "";
      if (entryId) {
        addLog({ level: "debug", message: `DataStore entry: ${entryId} (store: ${storeName})`, detail: `Fetching $value...` });
        try {
          const binData = await proxyGetBinary(baseUrl, `/api/v1/DataStoreEntries('${entryId}')/$value`, headers);
          const content = await tryUnzip(binData.base64);
          if (content && content.trim().length > 0) {
            addLog({ level: "success", message: `Payload from DataStore "${storeName}" (${content.length.toLocaleString()} chars)`, detail: `Type: ${binData.contentType}, Size: ${binData.size} bytes` });
            return content;
          }
        } catch (binErr: any) {
          addLog({ level: "debug", message: `DataStore $value failed: ${binErr.message}` });
        }
      }
    } catch (err: any) {
      addLog({ level: "debug", message: `DataStoreEntries failed: ${err.message}` });
    }
    return null;
  }

  let listPath = "";
  switch (source) {
    case "PersistedMessages":
      listPath = `/api/v1/MessageProcessingLogs('${messageGuid}')/PersistedMessages?$format=json`;
      break;
    case "Attachments":
      listPath = `/api/v1/MessageProcessingLogs('${messageGuid}')/Attachments?$format=json`;
      break;
    case "MessageStoreEntries":
      listPath = `/api/v1/MessageProcessingLogs('${messageGuid}')/MessageStoreEntries?$format=json`;
      break;
    default:
      listPath = `/api/v1/MessageProcessingLogs('${messageGuid}')/${source}?$format=json`;
  }

  addLog({ level: "debug", message: `Trying ${source}...`, detail: `GET ${listPath}` });
  try {
    const result = await proxyRequest(baseUrl, listPath, reqHeaders);
    addLog({ level: "debug", message: `${source} response: HTTP ${result.status}, ${result.body.length} chars` });

    const json = JSON.parse(result.body);
    const entries = json?.d?.results || json?.value || [];
    addLog({ level: "debug", message: `${source}: ${entries.length} entries found`, detail: entries.length > 0 ? `First entry keys: ${Object.keys(entries[0]).join(", ")}` : "Empty result set" });

    if (entries.length === 0) return null;

    const first = entries[0];
    const entryId = first.Id || first.id || first.MessageStoreId || first.PersistedMessageId || first.AttachmentId;

    if (entryId) {
      let valuePath = "";
      if (source === "PersistedMessages") valuePath = `/api/v1/PersistedMessages('${entryId}')/$value`;
      else if (source === "Attachments") valuePath = `/api/v1/Attachments('${entryId}')/$value`;
      else valuePath = `/api/v1/MessageStoreEntries('${entryId}')/$value`;

      addLog({ level: "debug", message: `Downloading payload: ${valuePath}` });
      try {
        const binData = await proxyGetBinary(baseUrl, valuePath, headers);
        addLog({ level: "debug", message: `Binary response: ${binData.size} bytes, type: ${binData.contentType}` });
        const content = await tryUnzip(binData.base64);
        if (content && content.trim().length > 0) {
          addLog({ level: "success", message: `Payload from ${source} (${content.length.toLocaleString()} chars)`, detail: `Type: ${binData.contentType}, Size: ${binData.size} bytes` });
          return content;
        } else {
          addLog({ level: "debug", message: `${source}: binary content was empty after decode` });
        }
      } catch (binErr: any) {
        addLog({ level: "debug", message: `Binary $value failed for ${source}: ${binErr.message}`, detail: "Trying JSON fallback..." });
        try {
          const jsonPath = source === "PersistedMessages" ? `/api/v1/PersistedMessages('${entryId}')?$format=json`
            : source === "Attachments" ? `/api/v1/Attachments('${entryId}')?$format=json`
            : `/api/v1/MessageStoreEntries('${entryId}')?$format=json`;
          const textResult = await proxyRequest(baseUrl, jsonPath, reqHeaders);
          const textJson = JSON.parse(textResult.body);
          const d = textJson?.d || textJson;
          const body = d?.Body || d?.Payload || d?.MessagePayload || d?.body || d?.payload;
          if (body && body.length > 0) {
            addLog({ level: "success", message: `Payload from ${source} via JSON (${body.length} chars)` });
            return body;
          }
          addLog({ level: "debug", message: `${source}: JSON entity had no Body/Payload field`, detail: `Available fields: ${Object.keys(d || {}).join(", ")}` });
        } catch (jsonErr: any) {
          addLog({ level: "debug", message: `${source} JSON fallback also failed: ${jsonErr.message}` });
        }
      }
    } else if (first.__metadata?.uri) {
      const uri = first.__metadata.uri;
      addLog({ level: "debug", message: `No entry ID found, trying __metadata.uri`, detail: uri });
      const relPath = uri.includes("/api/v1/") ? "/api/v1/" + uri.split("/api/v1/")[1] : uri;
      try {
        const binData = await proxyGetBinary(baseUrl, relPath + "/$value", headers);
        const content = await tryUnzip(binData.base64);
        if (content && content.trim().length > 0) {
          addLog({ level: "success", message: `Payload from ${source} via metadata URI (${content.length} chars)` });
          return content;
        }
      } catch (uriErr: any) {
        addLog({ level: "debug", message: `Metadata URI $value failed: ${uriErr.message}` });
      }
    }

    const inlineBody = first.Body || first.body || first.Payload || first.payload || first.MessagePayload;
    if (inlineBody && inlineBody.length > 0) {
      addLog({ level: "success", message: `Inline payload from ${source} (${inlineBody.length} chars)` });
      return inlineBody;
    }

    if (first.Properties || first.headers || first.Headers) {
      const serialized = JSON.stringify(first, null, 2);
      addLog({ level: "warn", message: `${source}: No payload body found, returning raw entry (${serialized.length} chars)`, detail: "The entry exists but has no Body/Payload field." });
      return serialized;
    }
  } catch (err: any) {
    addLog({ level: "debug", message: `${source} failed: ${err.message}`, detail: err.message.includes("404") ? "Navigation property may not exist for this message" : undefined });
  }
  return null;
}

export default function MigrationPage() {
  const { toast } = useToast();

  const [sourcePlatformId, setSourcePlatformId] = useState("sap-cpi");
  const [targetPlatformId, setTargetPlatformId] = useState("sap-cpi");

  const sourcePlatform = useMemo(() => MIDDLEWARE_PLATFORMS.find((p) => p.id === sourcePlatformId)!, [sourcePlatformId]);
  const targetPlatform = useMemo(() => MIDDLEWARE_PLATFORMS.find((p) => p.id === targetPlatformId)!, [targetPlatformId]);

  const [sourceConn, setSourceConn] = useState<TenantConnection>(() => ({ ...defaultTenantConnection(), authType: "basic" }));
  const [targetConn, setTargetConn] = useState<TenantConnection>(() => ({ ...defaultTenantConnection(), authType: "basic" }));

  const [messages, setMessages] = useState<MessageLog[]>([]);
  const [isFetchingMessages, setIsFetchingMessages] = useState(false);
  const [selectedMessageGuid, setSelectedMessageGuid] = useState<string | null>(null);

  const [payloadContent, setPayloadContent] = useState("");
  const [payloadSource, setPayloadSource] = useState(sourcePlatform.payloadSources[0]);
  const [isFetchingPayload, setIsFetchingPayload] = useState(false);
  const [payloadEditable, setPayloadEditable] = useState(false);
  const [payloadFoundFrom, setPayloadFoundFrom] = useState<string | null>(null);

  const [targetIFlows, setTargetIFlows] = useState<IFlowEntry[]>([]);
  const [isFetchingIFlows, setIsFetchingIFlows] = useState(false);
  const [selectedIFlow, setSelectedIFlow] = useState<string | null>(null);
  const [customEndpoint, setCustomEndpoint] = useState("");
  const [iflowSearch, setIflowSearch] = useState("");

  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ success: boolean; status: number; body: string; elapsed: number } | null>(null);

  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const addLog = useCallback((entry: Omit<ConsoleEntry, "timestamp">) => {
    setConsoleLogs((prev) => [...prev, { ...entry, timestamp: Date.now() }]);
  }, []);

  const handleSourcePlatformChange = useCallback((id: string) => {
    setSourcePlatformId(id);
    setMessages([]);
    setSelectedMessageGuid(null);
    setPayloadContent("");
    setPayloadFoundFrom(null);
    const plat = MIDDLEWARE_PLATFORMS.find((p) => p.id === id)!;
    setPayloadSource(plat.payloadSources[0]);
    setSourceConn((c) => ({ ...defaultTenantConnection(), authType: (plat.defaultAuthType || "basic") as TenantConnection["authType"], savedName: c.savedName }));
    addLog({ level: "info", message: `Source platform changed to ${plat.name}` });
  }, [addLog]);

  const handleTargetPlatformChange = useCallback((id: string) => {
    setTargetPlatformId(id);
    setTargetIFlows([]);
    setSelectedIFlow(null);
    setCustomEndpoint("");
    const plat = MIDDLEWARE_PLATFORMS.find((p) => p.id === id)!;
    setTargetConn((c) => ({ ...defaultTenantConnection(), authType: (plat.defaultAuthType || "basic") as TenantConnection["authType"], savedName: c.savedName }));
    addLog({ level: "info", message: `Target platform changed to ${plat.name}` });
  }, [addLog]);

  const handleFetchMessages = useCallback(async () => {
    if (!sourceConn.baseUrl.trim()) { toast({ title: "Source URL required", variant: "destructive" }); return; }
    setIsFetchingMessages(true);
    addLog({ level: "info", message: `Fetching messages from ${sourcePlatform.name}...`, detail: `API: ${sourcePlatform.messagesApi}` });
    try {
      const headers = await getAuthHeaders(sourceConn);
      const method = sourcePlatform.messagesMethod || "GET";
      const result = await proxyRequest(sourceConn.baseUrl, sourcePlatform.messagesApi, { ...headers, "Accept": "application/json" }, method, sourcePlatform.messagesBody);
      addLog({ level: "debug", message: `Response (${result.elapsed}ms)`, detail: `Status: ${result.status}, ${result.body.length} chars` });

      let parsed: MessageLog[] = [];
      const json = JSON.parse(result.body);

      if (sourcePlatformId === "sap-cpi") {
        const results = json?.d?.results || json?.value || [];
        parsed = results.map((r: any) => ({
          messageGuid: r.MessageGuid || "",
          integrationFlowName: r.IntegrationFlowName || "",
          status: r.Status || "",
          logStart: r.LogStart ? (typeof r.LogStart === "string" && r.LogStart.includes("/Date(") ? new Date(parseInt(r.LogStart.replace(/\/Date\((\d+)\)\//, "$1"))).toISOString() : r.LogStart) : "",
          logEnd: r.LogEnd ? (typeof r.LogEnd === "string" && r.LogEnd.includes("/Date(") ? new Date(parseInt(r.LogEnd.replace(/\/Date\((\d+)\)\//, "$1"))).toISOString() : r.LogEnd) : "",
          sender: r.Sender || "",
          receiver: r.Receiver || "",
          applicationMessageId: r.ApplicationMessageId || "",
          customStatus: r.CustomStatus || "",
          raw: r,
        }));
      } else {
        const items = json?.results || json?.data || json?.value || json?.items || (Array.isArray(json) ? json : []);
        parsed = items.map((r: any) => ({
          messageGuid: r.messageId || r.executionId || r.id || r.MessageGuid || "",
          integrationFlowName: r.flowName || r.processName || r.name || r.IntegrationFlowName || "",
          status: r.status || r.Status || "",
          logStart: r.timestamp || r.executionTime || r.startTime || "",
          logEnd: r.endTime || "",
          sender: r.sender || "",
          receiver: r.receiver || "",
          raw: r,
        }));
      }
      setMessages(parsed);
      addLog({ level: "success", message: `Loaded ${parsed.length} message(s)` });
      if (parsed.length === 0) addLog({ level: "warn", message: "No messages found", fix: sourcePlatform.messagesApiHelp });
    } catch (err: any) {
      addLog({ level: "error", message: `Fetch failed: ${err.message}`, fix: err.message.includes("401") ? "Check credentials." : err.message.includes("404") ? sourcePlatform.messagesApiHelp : "Check base URL and API path." });
      toast({ title: "Failed to fetch messages", description: err.message, variant: "destructive" });
    }
    setIsFetchingMessages(false);
  }, [sourceConn, sourcePlatform, sourcePlatformId, addLog, toast]);

  const selectedMsg = useMemo(() => messages.find((m) => m.messageGuid === selectedMessageGuid), [messages, selectedMessageGuid]);

  const handleFetchPayload = useCallback(async () => {
    if (!selectedMessageGuid) { toast({ title: "Select a message first", variant: "destructive" }); return; }
    setIsFetchingPayload(true);
    setPayloadContent("");
    setPayloadFoundFrom(null);

    try {
      const headers = await getAuthHeaders(sourceConn);
      const isAll = payloadSource.startsWith("All");

      if (sourcePlatformId === "sap-cpi") {
        if (isAll) {
          addLog({ level: "info", message: `Searching ALL payload sources for message ${selectedMessageGuid.slice(0, 16)}...`, detail: `Order: ${SAP_CPI_PAYLOAD_SOURCES_ORDER.join(" → ")}` });
          for (const src of SAP_CPI_PAYLOAD_SOURCES_ORDER) {
            addLog({ level: "info", message: `--- Trying source: ${src} ---` });
            const content = await fetchCpiPayloadFromSource(sourceConn.baseUrl, selectedMessageGuid, src, headers, addLog, selectedMsg);
            if (content) {
              setPayloadContent(content);
              setPayloadFoundFrom(src);
              addLog({ level: "success", message: `Payload found in ${src}!` });
              setIsFetchingPayload(false);
              return;
            }
            addLog({ level: "warn", message: `${src}: No payload found, trying next source...` });
          }
          addLog({
            level: "error",
            message: "No payload found in ANY source (PersistedMessages, Attachments, MessageStoreEntries, DataStoreEntries)",
            fix: "Ensure at least one of these is configured: 1) Persist Message step in iFlow 2) Attachments created by iFlow 3) Data Store Write step 4) Trace enabled on iFlow. Check iFlow configuration in SAP CPI.",
          });
          toast({ title: "No payload found", description: "Searched all 4 sources — none had payload data.", variant: "destructive" });
        } else {
          const actualSource = payloadSource.startsWith("All") ? "PersistedMessages" : payloadSource;
          addLog({ level: "info", message: `Fetching payload from ${actualSource}...`, detail: `Message: ${selectedMessageGuid}` });
          const content = await fetchCpiPayloadFromSource(sourceConn.baseUrl, selectedMessageGuid, actualSource, headers, addLog, selectedMsg);
          if (content) {
            setPayloadContent(content);
            setPayloadFoundFrom(actualSource);
          } else {
            addLog({ level: "error", message: `No payload in ${actualSource}`, fix: `Try "All (try all sources)" to search all available payload sources.` });
            toast({ title: "No payload found", description: `Try "All (try all sources)".`, variant: "destructive" });
          }
        }
      } else {
        const specificSources = isAll ? sourcePlatform.payloadSources.filter((s) => !s.startsWith("All")) : [payloadSource];
        for (const src of specificSources) {
          const path = `/${src}/${selectedMessageGuid}`;
          addLog({ level: "debug", message: `Trying ${src}...`, detail: path });
          try {
            const result = await proxyRequest(sourceConn.baseUrl, path, { ...headers, "Accept": "application/json, application/xml, */*" });
            if (result.body && result.body.trim().length > 0) {
              setPayloadContent(result.body);
              setPayloadFoundFrom(src);
              addLog({ level: "success", message: `Payload from ${src} (${result.body.length} chars)` });
              setIsFetchingPayload(false);
              return;
            }
          } catch (err: any) {
            addLog({ level: "debug", message: `${src} failed: ${err.message}` });
          }
        }
        addLog({ level: "error", message: "No payload found", fix: "Verify the message has payload data available." });
        toast({ title: "No payload found", variant: "destructive" });
      }
    } catch (err: any) {
      addLog({ level: "error", message: `Payload fetch error: ${err.message}`, fix: "Check credentials — OAuth token may have expired." });
      toast({ title: "Error fetching payload", description: err.message, variant: "destructive" });
    }
    setIsFetchingPayload(false);
  }, [selectedMessageGuid, sourceConn, sourcePlatformId, sourcePlatform, payloadSource, selectedMsg, addLog, toast]);

  const handleFetchIFlows = useCallback(async () => {
    if (!targetConn.baseUrl.trim()) { toast({ title: "Target URL required", variant: "destructive" }); return; }
    setIsFetchingIFlows(true);
    addLog({ level: "info", message: `Fetching iFlows from target ${targetPlatform.name}...` });

    try {
      const headers = await getAuthHeaders(targetConn);
      let entries: IFlowEntry[] = [];

      if (targetPlatformId === "sap-cpi") {
        const apis = [
          { path: "/api/v1/IntegrationRuntimeArtifacts?$format=json", label: "IntegrationRuntimeArtifacts (deployed)" },
          { path: "/api/v1/IntegrationDesigntimeArtifacts?$format=json", label: "IntegrationDesigntimeArtifacts (designtime)" },
        ];

        for (const api of apis) {
          try {
            addLog({ level: "info", message: `Trying ${api.label}...`, detail: `GET ${api.path}` });
            const result = await proxyRequest(targetConn.baseUrl, api.path, { ...headers, "Accept": "application/json" });
            addLog({ level: "debug", message: `Response: HTTP ${result.status}, ${result.body.length} chars` });
            const json = JSON.parse(result.body);
            const results = json?.d?.results || json?.value || [];
            addLog({ level: "debug", message: `${api.label}: ${results.length} results` });
            if (results.length > 0) {
              entries = results.map((r: any) => ({
                id: r.Id || r.id || "",
                name: r.Name || r.name || r.Id || "",
                version: r.Version || r.version || "",
                type: r.Type || r.type || "",
                deployedOn: r.DeployedOn || r.deployedOn || "",
              }));
              addLog({ level: "success", message: `Found ${entries.length} artifacts via ${api.label}` });
              break;
            }
          } catch (err: any) {
            addLog({ level: "warn", message: `${api.label} failed: ${err.message}`, detail: err.message.includes("501") ? "501 = API not implemented (common for Designtime). Runtime is the correct endpoint for deployed flows." : undefined });
          }
        }

        if (entries.length === 0) {
          addLog({ level: "warn", message: "No iFlows found via API. Trying ServiceEndpoints...", detail: "GET /api/v1/ServiceEndpoints?$format=json" });
          try {
            const result = await proxyRequest(targetConn.baseUrl, "/api/v1/ServiceEndpoints?$format=json", { ...headers, "Accept": "application/json" });
            const json = JSON.parse(result.body);
            const results = json?.d?.results || json?.value || [];
            if (results.length > 0) {
              entries = results.map((r: any) => ({
                id: r.Id || r.Name || r.Url || "",
                name: r.Name || r.EntryPoints?.[0]?.Url || r.Id || "",
                version: "",
                type: "ServiceEndpoint",
                endpoint: r.EntryPoints?.[0]?.Url || r.Url || "",
              }));
              addLog({ level: "success", message: `Found ${entries.length} service endpoints` });
            }
          } catch (seErr: any) {
            addLog({ level: "debug", message: `ServiceEndpoints also failed: ${seErr.message}` });
          }
        }
      } else {
        const method = targetPlatform.iflowsMethod || "GET";
        const result = await proxyRequest(targetConn.baseUrl, targetPlatform.iflowsApi, { ...headers, "Accept": "application/json" }, method, targetPlatform.iflowsBody);
        const json = JSON.parse(result.body);
        const items = json?.results || json?.data || json?.value || json?.items || (Array.isArray(json) ? json : []);
        entries = items.map((r: any) => ({
          id: r.id || r.Id || r.name || "",
          name: r.name || r.Name || r.flowName || r.processName || r.id || "",
          version: r.version || r.Version || "",
          type: r.type || "",
        }));
      }

      setTargetIFlows(entries);
      if (entries.length > 0) {
        addLog({ level: "success", message: `Found ${entries.length} iFlow(s)/endpoint(s)` });
      } else {
        addLog({ level: "warn", message: "No iFlows found on target", fix: `Ensure artifacts are deployed. You can also enter a custom endpoint path directly (e.g., /http/your_endpoint).` });
      }
    } catch (err: any) {
      addLog({ level: "error", message: `Failed: ${err.message}`, fix: "Check target connection credentials and URL." });
      toast({ title: "Failed to fetch iFlows", description: err.message, variant: "destructive" });
    }
    setIsFetchingIFlows(false);
  }, [targetConn, targetPlatform, targetPlatformId, addLog, toast]);

  const handleSendToTarget = useCallback(async () => {
    if (!payloadContent.trim()) { toast({ title: "No payload to send", variant: "destructive" }); return; }
    const endpoint = customEndpoint.trim() || (selectedIFlow ? targetPlatform.sendEndpointPattern.replace("{endpoint}", selectedIFlow) : "");
    if (!endpoint) { toast({ title: "Select a target iFlow or enter a custom endpoint", variant: "destructive" }); return; }

    setIsSending(true);
    setSendResult(null);
    const contentType = payloadContent.trim().startsWith("<") ? "application/xml" : "application/json";
    addLog({ level: "info", message: `Sending payload to target...`, detail: `Endpoint: ${endpoint}, Type: ${contentType}, ${payloadContent.length} chars` });

    try {
      const headers = await getAuthHeaders(targetConn);
      addLog({ level: "debug", message: `Auth: ${headers["Authorization"] ? headers["Authorization"].slice(0, 20) + "..." : "none"}` });

      let result: any;
      if (targetPlatformId === "sap-cpi") {
        addLog({ level: "info", message: "Using SAP CPI CSRF token flow (Fetch → POST)..." });
        result = await proxySendWithCsrf(targetConn.baseUrl, endpoint, payloadContent, headers, contentType, addLog);
      } else {
        result = await proxySend(targetConn.baseUrl, endpoint, payloadContent, headers, contentType);
      }

      const success = result.status >= 200 && result.status < 300;
      setSendResult({ success, status: result.status, body: result.body || "", elapsed: result.elapsed });
      if (success) {
        addLog({ level: "success", message: `Sent — HTTP ${result.status} (${result.elapsed}ms)`, detail: result.body ? result.body.slice(0, 300) : undefined });
      } else {
        addLog({
          level: "error",
          message: `Send failed — HTTP ${result.status}`,
          detail: result.body?.slice(0, 500),
          fix: result.status === 403 ? "403 Forbidden even with CSRF: 1) Verify user has role ESBMessaging.send (not just read roles). 2) Check if the iFlow endpoint URL is correct (the HTTP adapter address in the iFlow). 3) Ensure the iFlow is deployed and running." :
               result.status === 401 ? "Authentication failed. Token may have expired." :
               result.status === 404 ? `Endpoint not found: ${endpoint}. Verify the iFlow is deployed and the HTTP sender adapter address matches this path.` :
               result.status === 500 ? "Server error on target. Check the target iFlow logs." :
               "Check endpoint path and payload format.",
        });
      }
    } catch (err: any) {
      setSendResult({ success: false, status: 0, body: err.message, elapsed: 0 });
      addLog({ level: "error", message: `Send error: ${err.message}`, fix: "Check network connectivity to target tenant." });
    }
    setIsSending(false);
  }, [payloadContent, customEndpoint, selectedIFlow, targetConn, targetPlatform, targetPlatformId, addLog, toast]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (content) { setPayloadContent(content); setPayloadEditable(true); setPayloadFoundFrom("Upload: " + file.name); addLog({ level: "info", message: `File loaded: ${file.name} (${content.length} chars)` }); }
    };
    reader.readAsText(file);
    e.target.value = "";
  }, [addLog]);

  const filteredIFlows = useMemo(() => {
    if (!iflowSearch.trim()) return targetIFlows;
    const q = iflowSearch.toLowerCase();
    return targetIFlows.filter((f) => f.name.toLowerCase().includes(q) || f.id.toLowerCase().includes(q));
  }, [targetIFlows, iflowSearch]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0">
        <div className="flex items-center gap-3">
          <ArrowRightLeft className="w-5 h-5 text-muted-foreground" />
          <div>
            <h1 className="text-lg font-bold tracking-tight" data-testid="text-migration-title">Migration Test</h1>
            <p className="text-xs text-muted-foreground">Fetch messages from source middleware, replay payloads to target</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline" className="text-[10px]">{sourcePlatform.name}</Badge>
          <ArrowRight className="w-3 h-3" />
          <Badge variant="outline" className="text-[10px]">{targetPlatform.name}</Badge>
        </div>
      </div>

      <ScrollArea className="flex-1 px-6 py-4">
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TenantConnectionPanel
              label="Source Tenant"
              role="source"
              conn={sourceConn}
              onChange={(u) => setSourceConn((c) => ({ ...c, ...u }))}
              platformId={sourcePlatformId}
              onPlatformChange={handleSourcePlatformChange}
              addLog={addLog}
            />
            <TenantConnectionPanel
              label="Target Tenant"
              role="target"
              conn={targetConn}
              onChange={(u) => setTargetConn((c) => ({ ...c, ...u }))}
              platformId={targetPlatformId}
              onPlatformChange={handleTargetPlatformChange}
              addLog={addLog}
            />
          </div>

          <Card className="p-4" data-testid="card-message-logs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <List className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Message Processing Logs</span>
                {messages.length > 0 && <Badge variant="secondary" className="text-[10px]">{messages.length}</Badge>}
              </div>
              <Button variant="secondary" size="sm" onClick={handleFetchMessages} disabled={isFetchingMessages || !sourceConn.baseUrl.trim()} data-testid="button-fetch-messages">
                {isFetchingMessages ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-1" />}
                Fetch Messages
              </Button>
            </div>

            <p className="text-[10px] text-muted-foreground mb-2 flex items-center gap-1">
              <Info className="w-3 h-3" /> {sourcePlatform.messagesApiHelp}
            </p>

            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CircleDot className="w-8 h-8 text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">No message logs loaded</p>
                <p className="text-xs text-muted-foreground mt-0.5">Connect to source and click "Fetch Messages"</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[300px]">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs" data-testid="table-messages">
                    <thead>
                      <tr className="border-b text-left">
                        <th className="py-1.5 px-2 font-semibold text-muted-foreground">Message ID</th>
                        <th className="py-1.5 px-2 font-semibold text-muted-foreground">iFlow Name</th>
                        <th className="py-1.5 px-2 font-semibold text-muted-foreground">Status</th>
                        <th className="py-1.5 px-2 font-semibold text-muted-foreground">Timestamp</th>
                        <th className="py-1.5 px-2 font-semibold text-muted-foreground">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messages.map((msg) => (
                        <tr
                          key={msg.messageGuid}
                          className={`border-b cursor-pointer hover:bg-muted/50 transition-colors ${selectedMessageGuid === msg.messageGuid ? "bg-primary/5" : ""}`}
                          onClick={() => setSelectedMessageGuid(msg.messageGuid)}
                          data-testid={`row-msg-${msg.messageGuid}`}
                        >
                          <td className="py-1.5 px-2 font-mono text-[10px] max-w-[180px] truncate">{msg.messageGuid}</td>
                          <td className="py-1.5 px-2 font-medium max-w-[200px] truncate">{msg.integrationFlowName}</td>
                          <td className="py-1.5 px-2">
                            <Badge variant={statusBadgeVariant(msg.status)} className="text-[10px]">{msg.status}</Badge>
                          </td>
                          <td className="py-1.5 px-2 text-muted-foreground text-[10px]">{formatTimestamp(msg.logEnd || msg.logStart)}</td>
                          <td className="py-1.5 px-2">
                            <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={(e) => { e.stopPropagation(); setSelectedMessageGuid(msg.messageGuid); }}>
                              <Eye className="w-3 h-3 mr-1" /> Select
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ScrollArea>
            )}
          </Card>

          <Card className="p-4" data-testid="card-payload">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Payload</span>
                {selectedMsg && (
                  <span className="text-[10px] text-muted-foreground">
                    {selectedMsg.integrationFlowName} ({selectedMsg.messageGuid.slice(0, 12)}...)
                  </span>
                )}
                {payloadFoundFrom && (
                  <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400">
                    Found in: {payloadFoundFrom}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                <Select value={payloadSource} onValueChange={setPayloadSource}>
                  <SelectTrigger className="w-[210px] h-7 text-xs" data-testid="select-payload-source">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sourcePlatform.payloadSources.map((src) => (
                      <SelectItem key={src} value={src}>{src}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="secondary" size="sm" onClick={handleFetchPayload} disabled={isFetchingPayload || !selectedMessageGuid} data-testid="button-fetch-payload">
                  {isFetchingPayload ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1" />}
                  Fetch Payload
                </Button>
                <label>
                  <input type="file" className="hidden" accept=".xml,.json,.txt,.csv,.yaml,.yml" onChange={handleFileUpload} data-testid="input-upload-payload" />
                  <Button variant="outline" size="sm" asChild>
                    <span><Upload className="w-3.5 h-3.5 mr-1" /> Upload</span>
                  </Button>
                </label>
              </div>
            </div>

            {payloadContent ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px]">{payloadContent.length.toLocaleString()} chars</Badge>
                    <Badge variant="outline" className="text-[10px]">{payloadContent.trim().startsWith("<") ? "XML" : "JSON"}</Badge>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button variant={payloadEditable ? "default" : "outline"} size="sm" className="h-6 text-[10px]" onClick={() => setPayloadEditable((v) => !v)} data-testid="button-toggle-edit">
                      <Edit3 className="w-3 h-3 mr-1" /> {payloadEditable ? "Lock" : "Edit"}
                    </Button>
                    <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => { navigator.clipboard.writeText(payloadContent); toast({ title: "Copied" }); }} data-testid="button-copy-payload">
                      <Copy className="w-3 h-3 mr-1" /> Copy
                    </Button>
                  </div>
                </div>
                {payloadEditable ? (
                  <Textarea value={payloadContent} onChange={(e) => setPayloadContent(e.target.value)} rows={10} className="font-mono text-xs" data-testid="textarea-payload-edit" />
                ) : (
                  <ScrollArea className="max-h-[250px] border rounded-md">
                    <pre className="p-3 text-xs font-mono whitespace-pre-wrap break-all" data-testid="pre-payload-view">{payloadContent}</pre>
                  </ScrollArea>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <Package className="w-8 h-8 text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">No payload loaded</p>
                <p className="text-xs text-muted-foreground mt-0.5">Select a message + Fetch Payload, upload a file, or paste below</p>
              </div>
            )}

            <div className="mt-3 space-y-2">
              <Label className="text-xs">Or paste payload directly</Label>
              <Textarea
                placeholder="Paste XML, JSON payload here..."
                rows={2}
                className="font-mono text-xs"
                onBlur={(e) => {
                  if (e.target.value.trim()) {
                    setPayloadContent(e.target.value);
                    setPayloadEditable(true);
                    setPayloadFoundFrom("Manual");
                    addLog({ level: "info", message: `Manual payload set (${e.target.value.length} chars)` });
                    e.target.value = "";
                  }
                }}
                data-testid="textarea-paste-payload"
              />
            </div>
          </Card>

          <Card className="p-4" data-testid="card-target-iflows">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Target iFlows / Endpoints</span>
                {targetIFlows.length > 0 && <Badge variant="secondary" className="text-[10px]">{targetIFlows.length}</Badge>}
              </div>
              <Button variant="secondary" size="sm" onClick={handleFetchIFlows} disabled={isFetchingIFlows || !targetConn.baseUrl.trim()} data-testid="button-fetch-iflows">
                {isFetchingIFlows ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-1" />}
                Fetch iFlows
              </Button>
            </div>

            <p className="text-[10px] text-muted-foreground mb-2 flex items-center gap-1">
              <Info className="w-3 h-3" /> {targetPlatform.iflowsApiHelp}
            </p>

            {targetIFlows.length > 0 && (
              <div className="mb-2">
                <Input placeholder="Search iFlows..." value={iflowSearch} onChange={(e) => setIflowSearch(e.target.value)} className="text-xs" data-testid="input-search-iflows" />
              </div>
            )}

            {targetIFlows.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">Connect to target and click "Fetch iFlows", or use a custom endpoint path below.</p>
            ) : (
              <ScrollArea className="max-h-[200px]">
                <div className="space-y-1">
                  {filteredIFlows.map((iflow) => (
                    <div
                      key={iflow.id}
                      className={`flex items-center gap-2 py-1.5 px-2.5 rounded-md cursor-pointer transition-colors border ${selectedIFlow === iflow.id ? "bg-primary/5 border-primary/30" : "bg-muted/30 border-transparent hover:bg-muted/50"}`}
                      onClick={() => { setSelectedIFlow(iflow.id); setCustomEndpoint(""); }}
                      data-testid={`row-iflow-${iflow.id}`}
                    >
                      <Zap className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{iflow.name}</p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {iflow.id}{iflow.version ? ` v${iflow.version}` : ""}{iflow.type ? ` · ${iflow.type}` : ""}
                        </p>
                      </div>
                      {selectedIFlow === iflow.id && <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}

            <div className="mt-3 space-y-1.5">
              <Label className="text-xs">Custom Endpoint Path (overrides iFlow selection)</Label>
              <Input placeholder={targetPlatform.sendEndpointPattern} value={customEndpoint} onChange={(e) => setCustomEndpoint(e.target.value)} className="font-mono text-xs" data-testid="input-custom-endpoint" />
              <p className="text-[10px] text-muted-foreground">
                Full URL: {targetConn.baseUrl || "https://..."}{customEndpoint || (selectedIFlow ? targetPlatform.sendEndpointPattern.replace("{endpoint}", selectedIFlow) : targetPlatform.sendEndpointPattern)}
              </p>
            </div>
          </Card>

          <div className="flex items-center justify-between">
            <div className="text-xs text-muted-foreground">
              {payloadContent ? `Payload ready (${payloadContent.length.toLocaleString()} chars)` : "No payload"} · {selectedIFlow ? `Target: ${selectedIFlow}` : customEndpoint ? `Target: ${customEndpoint}` : "No target"}
            </div>
            <Button onClick={handleSendToTarget} disabled={isSending || !payloadContent.trim() || (!selectedIFlow && !customEndpoint.trim())} data-testid="button-send-to-target">
              {isSending ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Send className="w-4 h-4 mr-1.5" />}
              Send to Target
            </Button>
          </div>

          {sendResult && (
            <Card className={`p-4 ${sendResult.success ? "border-green-500/30" : "border-red-500/30"}`} data-testid="card-send-result">
              <div className="flex items-center gap-2 mb-2">
                {sendResult.success ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
                <span className="text-sm font-semibold">{sendResult.success ? "Sent Successfully" : "Send Failed"}</span>
                <Badge variant={sendResult.success ? "default" : "destructive"} className="text-[10px]">HTTP {sendResult.status}</Badge>
                {sendResult.elapsed > 0 && <span className="text-[10px] text-muted-foreground">{sendResult.elapsed}ms</span>}
              </div>
              {sendResult.body && (
                <ScrollArea className="max-h-[150px] border rounded-md">
                  <pre className="p-2 text-xs font-mono whitespace-pre-wrap break-all">{sendResult.body.slice(0, 2000)}</pre>
                </ScrollArea>
              )}
            </Card>
          )}

          <ConsolePanel logs={consoleLogs} onClear={() => setConsoleLogs([])} />
        </div>
      </ScrollArea>
    </div>
  );
}
