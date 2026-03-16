import { useState, useCallback, useMemo, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowRightLeft,
  Plug,
  Download,
  Upload,
  Play,
  CheckCircle2,
  XCircle,
  Loader2,
  Server,
  Layers,
  FileText,
  Clock,
  AlertTriangle,
  RefreshCw,
  Trash2,
  Copy,
  CircleDot,
  Terminal,
  Eye,
  Edit3,
  Send,
  Search,
  Save,
  ChevronDown,
  ChevronRight,
  Info,
  Wrench,
  Zap,
  Database,
  List,
  Package,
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
    messagesApiHelp: "OData API: /api/v1/MessageProcessingLogs — fields: MessageGuid, IntegrationFlowName, Status, LogStart, LogEnd, Sender, Receiver",
    payloadSources: ["PersistedMessages", "TraceMessages", "Attachments", "MessageStoreEntries"],
    iflowsApi: "/api/v1/IntegrationDesigntimeArtifacts?$format=json",
    iflowsApiHelp: "OData API: /api/v1/IntegrationDesigntimeArtifacts — fields: Id, Name, Version",
    sendEndpointPattern: "/http/{iflowEndpoint}",
    authTypes: ["basic", "oauth-client"],
    defaultAuthType: "basic",
  },
  {
    id: "mulesoft",
    name: "MuleSoft Anypoint",
    messagesApi: "/monitoring/archive/api/v1/events?limit=50&orderByDate=DESC",
    messagesApiHelp: "Anypoint Monitoring API. Set Base URL to your Anypoint control plane (e.g., https://anypoint.mulesoft.com). Fields: messageId, flowName, status.",
    payloadSources: ["payload", "objectStore"],
    iflowsApi: "/apimanager/api/v1/organizations/me/environments/me/apis",
    iflowsApiHelp: "API Manager: lists deployed APIs. Update org/env in Base URL or use /organizations/me shortcut.",
    sendEndpointPattern: "/api/{flowName}",
    authTypes: ["bearer", "basic"],
    defaultAuthType: "bearer",
  },
  {
    id: "dell-boomi",
    name: "Dell Boomi",
    messagesApi: "/api/rest/v1/ExecutionRecord/query",
    messagesApiHelp: "Boomi API: POST query for execution records. Uses POST method automatically. Fields: executionId, processName, status.",
    payloadSources: ["executionRecord", "processLog"],
    iflowsApi: "/api/rest/v1/Process/query",
    iflowsApiHelp: "Boomi API: POST query to list deployed processes.",
    sendEndpointPattern: "/ws/simple/{processId}",
    authTypes: ["basic", "api-key"],
    defaultAuthType: "basic",
    messagesMethod: "POST",
    iflowsMethod: "POST",
    messagesBody: JSON.stringify({ QueryFilter: { expression: { operator: "GREATER_THAN_OR_EQUAL", property: "executionTime", argument: [new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()] } } }),
    iflowsBody: JSON.stringify({ QueryFilter: { expression: { operator: "EQUALS", property: "currentVersion", argument: ["true"] } } }),
  },
  {
    id: "ibm-ace",
    name: "IBM App Connect Enterprise",
    messagesApi: "/apiv2/monitor/events?limit=50",
    messagesApiHelp: "ACE Admin REST API: /apiv2/monitor/events — fields: eventId, flowName, status",
    payloadSources: ["monitoringEvents", "recordReplay"],
    iflowsApi: "/apiv2/deploy/messageflows",
    iflowsApiHelp: "ACE Admin API: list deployed message flows",
    sendEndpointPattern: "/flow/{flowName}",
    authTypes: ["basic", "bearer", "api-key"],
    defaultAuthType: "basic",
  },
  {
    id: "azure-integration",
    name: "Azure Integration Services",
    messagesApi: "/providers/Microsoft.Logic/workflows?api-version=2016-06-01",
    messagesApiHelp: "Azure Management API: list Logic Apps workflow runs",
    payloadSources: ["runHistory", "trackedProperties"],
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
    payloadSources: ["carbonLogs", "analyticsEvents"],
    iflowsApi: "/management/apis",
    iflowsApiHelp: "WSO2 MI Management API: list deployed APIs/proxies",
    sendEndpointPattern: "/services/{apiName}",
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
  description?: string;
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
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      },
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
  const reqHeaders = { ...headers, "Accept": "application/json" };
  if (method === "POST" && body && !reqHeaders["Content-Type"]) reqHeaders["Content-Type"] = "application/json";
  const resp = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, method, headers: reqHeaders, body: method !== "GET" ? body : undefined, timeout: 20000 }),
  });
  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  if (data.status >= 400) throw new Error(`HTTP ${data.status} ${data.statusText}: ${(data.body || "").slice(0, 300)}`);
  return { body: data.body, status: data.status, contentType: data.contentType, elapsed: data.elapsed };
}

function proxyGet(baseUrl: string, path: string, headers: Record<string, string>): Promise<any> {
  return proxyRequest(baseUrl, path, headers, "GET");
}

async function proxyPost(baseUrl: string, path: string, body: string, headers: Record<string, string>, contentType?: string): Promise<any> {
  const url = baseUrl.replace(/\/+$/, "") + path;
  const resp = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url,
      method: "POST",
      headers: { ...headers, "Content-Type": contentType || "application/xml", "Accept": "application/json, application/xml, text/plain" },
      body,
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
      const first = fileNames[0];
      return await zip.files[first].async("string");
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
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return ts;
  }
}

function statusColor(status: string): string {
  const s = status?.toUpperCase() || "";
  if (s === "COMPLETED" || s === "SUCCESS" || s === "DONE") return "text-green-600 dark:text-green-400";
  if (s === "FAILED" || s === "ERROR") return "text-red-600 dark:text-red-400";
  if (s === "RETRY" || s === "PROCESSING" || s === "RUNNING") return "text-yellow-600 dark:text-yellow-400";
  if (s === "DISCARDED" || s === "CANCELLED") return "text-orange-600 dark:text-orange-400";
  return "text-muted-foreground";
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
  const key = `${platformId}-${role}`;
  all[key] = { name, baseUrl: conn.baseUrl, authType: conn.authType, username: conn.username, tokenUrl: conn.tokenUrl, clientId: conn.clientId };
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
  platform,
  consoleLogs,
  addLog,
}: {
  label: string;
  role: "source" | "target";
  conn: TenantConnection;
  onChange: (updates: Partial<TenantConnection>) => void;
  platform: MiddlewarePlatform | null;
  consoleLogs: ConsoleEntry[];
  addLog: (entry: Omit<ConsoleEntry, "timestamp">) => void;
}) {
  const { toast } = useToast();

  const handleTest = useCallback(async () => {
    if (!conn.baseUrl.trim()) {
      toast({ title: "URL required", variant: "destructive" });
      return;
    }
    onChange({ testing: true, testResult: null });
    addLog({ level: "info", message: `Testing ${label} connection...`, detail: conn.baseUrl });
    try {
      const headers = await getAuthHeaders(conn);
      const testPath = platform?.id === "sap-cpi" ? "/api/v1/$metadata" : "/";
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
        addLog({
          level: "error",
          message: `${label} connection failed: ${msg}`,
          fix: msg.includes("401") || msg.includes("403")
            ? "Check credentials — verify username/password or OAuth client ID/secret are correct. For SAP CPI, ensure the user has role ESBMessaging.send or similar."
            : msg.includes("timeout")
              ? "Connection timed out — verify the base URL is correct and the tenant is reachable from this network."
              : msg.includes("ENOTFOUND") || msg.includes("getaddrinfo")
                ? "DNS resolution failed — check the hostname in your base URL."
                : "Verify the base URL is correct. Ensure the tenant is running and accessible.",
        });
      }
    } catch (err: any) {
      onChange({ testing: false, testResult: { success: false, message: err.message }, connected: false });
      addLog({
        level: "error",
        message: `${label} connection error: ${err.message}`,
        fix: "Check network connectivity and URL format. Ensure the URL starts with https://.",
      });
    }
  }, [conn, platform, label, onChange, addLog, toast]);

  const handleSave = useCallback(() => {
    if (!platform || !conn.savedName.trim()) {
      toast({ title: "Enter a connection name", variant: "destructive" });
      return;
    }
    saveTenantConnection(conn.savedName, platform.id, role, conn);
    addLog({ level: "info", message: `Saved ${label} connection as "${conn.savedName}"` });
    toast({ title: "Connection saved" });
  }, [conn, platform, role, label, addLog, toast]);

  const handleLoad = useCallback(() => {
    if (!platform) return;
    const saved = loadTenantConnection(platform.id, role);
    if (saved) {
      onChange(saved);
      addLog({ level: "info", message: `Loaded saved ${label} connection` });
      toast({ title: "Connection loaded" });
    } else {
      toast({ title: "No saved connection found", variant: "destructive" });
    }
  }, [platform, role, label, onChange, addLog, toast]);

  return (
    <Card className="p-4 space-y-3" data-testid={`panel-${role}-connection`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold">{label}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {conn.connected && (
            <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400">
              <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
            </Badge>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex gap-2">
          <Input
            placeholder="Connection Name"
            value={conn.savedName}
            onChange={(e) => onChange({ savedName: e.target.value })}
            className="flex-1"
            data-testid={`input-${role}-conn-name`}
          />
          <Button variant="outline" size="sm" onClick={handleSave} data-testid={`button-${role}-save`}>
            <Save className="w-3.5 h-3.5 mr-1" /> Save
          </Button>
          <Button variant="outline" size="sm" onClick={handleLoad} data-testid={`button-${role}-load`}>
            <Download className="w-3.5 h-3.5 mr-1" /> Load
          </Button>
        </div>

        <div>
          <Label className="text-xs">Tenant Base URL</Label>
          <Input
            placeholder={platform?.id === "sap-cpi" ? "https://<tmn>.hci.sap.hana.ondemand.com" : "https://your-middleware.example.com"}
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
  const scrollRef = useRef<HTMLDivElement>(null);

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
    <Card className="p-3" data-testid="panel-console">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Console</span>
          {logs.length > 0 && <Badge variant="secondary" className="text-[10px]">{logs.length}</Badge>}
        </div>
        <Button variant="ghost" size="sm" onClick={onClear} className="h-6 text-xs" data-testid="button-clear-console">
          <Trash2 className="w-3 h-3 mr-1" /> Clear
        </Button>
      </div>
      <ScrollArea className="max-h-[200px]" ref={scrollRef}>
        {logs.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No console output yet. Test connections or fetch messages to see activity.</p>
        ) : (
          <div className="space-y-1">
            {logs.map((log, idx) => (
              <div key={idx} className={`py-1 px-2 rounded text-xs border ${levelBg(log.level)}`} data-testid={`console-entry-${idx}`}>
                <div className="flex items-start gap-1.5">
                  {levelIcon(log.level)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      <span className="font-mono">{log.message}</span>
                    </div>
                    {log.detail && <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">{log.detail}</p>}
                    {log.fix && (
                      <div className="flex items-start gap-1 mt-1 text-[10px] text-blue-600 dark:text-blue-400 bg-blue-500/10 px-1.5 py-1 rounded">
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
      </ScrollArea>
    </Card>
  );
}

function MiddlewareMigrationTab({ platformId }: { platformId: string }) {
  const { toast } = useToast();
  const platform = useMemo(() => MIDDLEWARE_PLATFORMS.find((p) => p.id === platformId)!, [platformId]);

  const [sourceConn, setSourceConn] = useState<TenantConnection>(() => ({ ...defaultTenantConnection(), authType: (platform.defaultAuthType || "basic") as TenantConnection["authType"] }));
  const [targetConn, setTargetConn] = useState<TenantConnection>(() => ({ ...defaultTenantConnection(), authType: (platform.defaultAuthType || "basic") as TenantConnection["authType"] }));

  const [messages, setMessages] = useState<MessageLog[]>([]);
  const [isFetchingMessages, setIsFetchingMessages] = useState(false);
  const [selectedMessageGuid, setSelectedMessageGuid] = useState<string | null>(null);

  const [payloadContent, setPayloadContent] = useState("");
  const [payloadSource, setPayloadSource] = useState(platform.payloadSources[0] || "PersistedMessages");
  const [isFetchingPayload, setIsFetchingPayload] = useState(false);
  const [payloadEditable, setPayloadEditable] = useState(false);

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

  const handleFetchMessages = useCallback(async () => {
    if (!sourceConn.baseUrl.trim()) {
      toast({ title: "Source URL required", variant: "destructive" });
      return;
    }
    setIsFetchingMessages(true);
    addLog({ level: "info", message: `Fetching message logs from ${platform.name}...`, detail: `API: ${platform.messagesApi}` });
    try {
      const headers = await getAuthHeaders(sourceConn);
      const fetchMethod = platform.messagesMethod || "GET";
      const result = await proxyRequest(sourceConn.baseUrl, platform.messagesApi, headers, fetchMethod, platform.messagesBody);
      addLog({ level: "debug", message: `Response received (${result.elapsed}ms)`, detail: `Status: ${result.status}, Size: ${result.body.length} chars` });

      let parsed: MessageLog[] = [];
      const json = JSON.parse(result.body);

      if (platform.id === "sap-cpi") {
        const results = json?.d?.results || json?.value || [];
        parsed = results.map((r: any) => ({
          messageGuid: r.MessageGuid || r.messageGuid || "",
          integrationFlowName: r.IntegrationFlowName || r.integrationFlowName || "",
          status: r.Status || r.status || "",
          logStart: r.LogStart ? (typeof r.LogStart === "string" && r.LogStart.includes("/Date(") ? new Date(parseInt(r.LogStart.replace(/\/Date\((\d+)\)\//, "$1"))).toISOString() : r.LogStart) : "",
          logEnd: r.LogEnd ? (typeof r.LogEnd === "string" && r.LogEnd.includes("/Date(") ? new Date(parseInt(r.LogEnd.replace(/\/Date\((\d+)\)\//, "$1"))).toISOString() : r.LogEnd) : "",
          sender: r.Sender || r.sender || "",
          receiver: r.Receiver || r.receiver || "",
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
          logStart: r.timestamp || r.executionTime || r.startTime || r.LogStart || "",
          logEnd: r.endTime || r.LogEnd || "",
          sender: r.sender || r.Sender || "",
          receiver: r.receiver || r.Receiver || "",
          raw: r,
        }));
      }

      setMessages(parsed);
      addLog({ level: "success", message: `Loaded ${parsed.length} message(s) from ${platform.name}` });
      if (parsed.length === 0) {
        addLog({ level: "warn", message: "No messages found", fix: `Verify the API endpoint returns data. For ${platform.name}: ${platform.messagesApiHelp}` });
      }
    } catch (err: any) {
      addLog({
        level: "error",
        message: `Failed to fetch messages: ${err.message}`,
        fix: err.message.includes("401") ? "Authentication failed. Check credentials." :
             err.message.includes("403") ? "Access denied. Ensure the user has the necessary API roles." :
             err.message.includes("404") ? `API endpoint not found. Verify: ${platform.messagesApiHelp}` :
             `Check the base URL and API path. Expected: ${platform.messagesApiHelp}`,
      });
      toast({ title: "Failed to fetch messages", description: err.message, variant: "destructive" });
    }
    setIsFetchingMessages(false);
  }, [sourceConn, platform, addLog, toast]);

  const handleFetchPayload = useCallback(async () => {
    if (!selectedMessageGuid) {
      toast({ title: "Select a message first", variant: "destructive" });
      return;
    }
    setIsFetchingPayload(true);
    setPayloadContent("");

    let payloadPath = "";
    if (platform.id === "sap-cpi") {
      switch (payloadSource) {
        case "PersistedMessages":
          payloadPath = `/api/v1/MessageProcessingLogs('${selectedMessageGuid}')/PersistedMessages?$format=json`;
          break;
        case "TraceMessages":
          payloadPath = `/api/v1/MessageProcessingLogs('${selectedMessageGuid}')/MessageStoreEntries?$format=json`;
          break;
        case "Attachments":
          payloadPath = `/api/v1/MessageProcessingLogs('${selectedMessageGuid}')/Attachments?$format=json`;
          break;
        case "MessageStoreEntries":
          payloadPath = `/api/v1/MessageProcessingLogs('${selectedMessageGuid}')/MessageStoreEntries?$format=json`;
          break;
        default:
          payloadPath = `/api/v1/MessageProcessingLogs('${selectedMessageGuid}')/PersistedMessages?$format=json`;
      }
    } else {
      payloadPath = `/${payloadSource}/${selectedMessageGuid}`;
    }

    addLog({ level: "info", message: `Fetching payload (${payloadSource})...`, detail: `Message: ${selectedMessageGuid}, Path: ${payloadPath}` });

    try {
      const headers = await getAuthHeaders(sourceConn);

      if (platform.id === "sap-cpi") {
        const result = await proxyGet(sourceConn.baseUrl, payloadPath, headers);
        const json = JSON.parse(result.body);
        const entries = json?.d?.results || json?.value || [];

        if (entries.length === 0) {
          addLog({ level: "warn", message: `No ${payloadSource} entries found for this message`, fix: `Try a different payload source. Available: ${platform.payloadSources.join(", ")}. For trace data, ensure trace is enabled on the iFlow in SAP CPI.` });
          toast({ title: "No payload entries found", description: `Try a different source: ${platform.payloadSources.join(", ")}`, variant: "destructive" });
          setIsFetchingPayload(false);
          return;
        }

        const first = entries[0];
        const entryId = first.Id || first.id || first.MessageStoreId;

        if (entryId) {
          addLog({ level: "debug", message: `Found entry: ${entryId}, fetching binary payload...` });
          let binaryPath = "";
          if (payloadSource === "PersistedMessages") {
            binaryPath = `/api/v1/PersistedMessages('${entryId}')/$value`;
          } else if (payloadSource === "Attachments") {
            binaryPath = `/api/v1/Attachments('${entryId}')/$value`;
          } else {
            binaryPath = `/api/v1/MessageStoreEntries('${entryId}')/$value`;
          }

          try {
            const binData = await proxyGetBinary(sourceConn.baseUrl, binaryPath, headers);
            const content = await tryUnzip(binData.base64);
            setPayloadContent(content);
            addLog({ level: "success", message: `Payload loaded (${content.length.toLocaleString()} chars)`, detail: `Content-Type: ${binData.contentType}, Size: ${binData.size} bytes` });
          } catch (binErr: any) {
            addLog({ level: "warn", message: `Binary fetch failed, trying text...`, detail: binErr.message });
            const textResult = await proxyGet(sourceConn.baseUrl, binaryPath.replace("/$value", "?$format=json"), headers);
            setPayloadContent(textResult.body);
            addLog({ level: "success", message: `Payload loaded as text (${textResult.body.length} chars)` });
          }
        } else {
          const body = first.Body || first.body || first.Payload || JSON.stringify(first, null, 2);
          setPayloadContent(body);
          addLog({ level: "success", message: `Payload extracted inline (${body.length} chars)` });
        }
      } else {
        const result = await proxyGet(sourceConn.baseUrl, payloadPath, headers);
        setPayloadContent(result.body);
        addLog({ level: "success", message: `Payload loaded (${result.body.length} chars)` });
      }
    } catch (err: any) {
      addLog({
        level: "error",
        message: `Failed to fetch payload: ${err.message}`,
        fix: err.message.includes("404") ? `Payload not found. For SAP CPI, check: PersistedMessages requires the message to have been persisted (set in iFlow). TraceMessages requires trace to be enabled. Attachments are only available if the iFlow creates them.` :
             err.message.includes("401") ? "Authentication expired. Re-test the connection." :
             "Check the API endpoint and message ID.",
      });
      toast({ title: "Failed to fetch payload", description: err.message, variant: "destructive" });
    }
    setIsFetchingPayload(false);
  }, [selectedMessageGuid, sourceConn, platform, payloadSource, addLog, toast]);

  const handleFetchIFlows = useCallback(async () => {
    if (!targetConn.baseUrl.trim()) {
      toast({ title: "Target URL required", variant: "destructive" });
      return;
    }
    setIsFetchingIFlows(true);
    addLog({ level: "info", message: `Fetching iFlows/endpoints from target ${platform.name}...`, detail: `API: ${platform.iflowsApi}` });
    try {
      const headers = await getAuthHeaders(targetConn);
      const iflowMethod = platform.iflowsMethod || "GET";
      const result = await proxyRequest(targetConn.baseUrl, platform.iflowsApi, headers, iflowMethod, platform.iflowsBody);
      const json = JSON.parse(result.body);

      let entries: IFlowEntry[] = [];
      if (platform.id === "sap-cpi") {
        const results = json?.d?.results || json?.value || [];
        entries = results.map((r: any) => ({
          id: r.Id || r.id || "",
          name: r.Name || r.name || r.Id || "",
          version: r.Version || r.version || "",
          description: r.Description || "",
        }));
      } else {
        const items = json?.results || json?.data || json?.value || json?.items || (Array.isArray(json) ? json : []);
        entries = items.map((r: any) => ({
          id: r.id || r.Id || r.name || "",
          name: r.name || r.Name || r.flowName || r.processName || r.id || "",
          version: r.version || r.Version || "",
          description: r.description || "",
        }));
      }

      setTargetIFlows(entries);
      addLog({ level: "success", message: `Found ${entries.length} iFlow(s)/endpoint(s) on target` });
      if (entries.length === 0) {
        addLog({ level: "warn", message: "No iFlows found on target", fix: `Ensure iFlows/artifacts are deployed on the target ${platform.name} tenant. API: ${platform.iflowsApiHelp}` });
      }
    } catch (err: any) {
      addLog({
        level: "error",
        message: `Failed to fetch iFlows: ${err.message}`,
        fix: err.message.includes("404") ? `API endpoint not found. For ${platform.name}: ${platform.iflowsApiHelp}` : "Check target connection credentials and URL.",
      });
      toast({ title: "Failed to fetch iFlows", description: err.message, variant: "destructive" });
    }
    setIsFetchingIFlows(false);
  }, [targetConn, platform, addLog, toast]);

  const handleSendToTarget = useCallback(async () => {
    if (!payloadContent.trim()) {
      toast({ title: "No payload to send", variant: "destructive" });
      return;
    }
    const endpoint = customEndpoint.trim() || (selectedIFlow ? platform.sendEndpointPattern.replace("{iflowEndpoint}", selectedIFlow).replace("{flowName}", selectedIFlow).replace("{processId}", selectedIFlow).replace("{apiName}", selectedIFlow) : "");
    if (!endpoint) {
      toast({ title: "Select a target iFlow or enter a custom endpoint", variant: "destructive" });
      return;
    }

    setIsSending(true);
    setSendResult(null);
    const contentType = payloadContent.trim().startsWith("<") ? "application/xml" : "application/json";
    addLog({ level: "info", message: `Sending payload to target...`, detail: `Endpoint: ${endpoint}, Content-Type: ${contentType}, Size: ${payloadContent.length} chars` });

    try {
      const headers = await getAuthHeaders(targetConn);
      const result = await proxyPost(targetConn.baseUrl, endpoint, payloadContent, headers, contentType);
      const success = result.status >= 200 && result.status < 300;
      setSendResult({ success, status: result.status, body: result.body || "", elapsed: result.elapsed });
      if (success) {
        addLog({ level: "success", message: `Message sent successfully — HTTP ${result.status} (${result.elapsed}ms)`, detail: result.body ? `Response: ${result.body.slice(0, 200)}` : undefined });
      } else {
        addLog({
          level: "error",
          message: `Send failed — HTTP ${result.status}`,
          detail: result.body?.slice(0, 500),
          fix: result.status === 401 || result.status === 403 ? "Authentication/authorization error on target. Check credentials and user roles." :
               result.status === 404 ? `Endpoint not found: ${endpoint}. Verify the iFlow is deployed and the endpoint path is correct.` :
               result.status === 500 ? "Internal server error on target. Check the iFlow logs for details." :
               "Check the target endpoint and payload format.",
        });
      }
    } catch (err: any) {
      setSendResult({ success: false, status: 0, body: err.message, elapsed: 0 });
      addLog({ level: "error", message: `Send error: ${err.message}`, fix: "Check network connectivity to the target tenant." });
    }
    setIsSending(false);
  }, [payloadContent, customEndpoint, selectedIFlow, targetConn, platform, addLog, toast]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (content) {
        setPayloadContent(content);
        setPayloadEditable(true);
        addLog({ level: "info", message: `Loaded file: ${file.name} (${content.length} chars)` });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }, [addLog]);

  const filteredIFlows = useMemo(() => {
    if (!iflowSearch.trim()) return targetIFlows;
    const q = iflowSearch.toLowerCase();
    return targetIFlows.filter((f) => f.name.toLowerCase().includes(q) || f.id.toLowerCase().includes(q));
  }, [targetIFlows, iflowSearch]);

  const selectedMsg = useMemo(() => messages.find((m) => m.messageGuid === selectedMessageGuid), [messages, selectedMessageGuid]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TenantConnectionPanel
          label={`Source ${platform.name}`}
          role="source"
          conn={sourceConn}
          onChange={(u) => setSourceConn((c) => ({ ...c, ...u }))}
          platform={platform}
          consoleLogs={consoleLogs}
          addLog={addLog}
        />
        <TenantConnectionPanel
          label={`Target ${platform.name}`}
          role="target"
          conn={targetConn}
          onChange={(u) => setTargetConn((c) => ({ ...c, ...u }))}
          platform={platform}
          consoleLogs={consoleLogs}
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

        {platform.messagesApiHelp && (
          <p className="text-[10px] text-muted-foreground mb-2 flex items-center gap-1">
            <Info className="w-3 h-3" /> {platform.messagesApiHelp}
          </p>
        )}

        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CircleDot className="w-8 h-8 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">No message logs loaded</p>
            <p className="text-xs text-muted-foreground mt-0.5">Connect to source tenant and click "Fetch Messages"</p>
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
                        <Badge variant={statusBadgeVariant(msg.status)} className="text-[10px]">
                          {msg.status}
                        </Badge>
                      </td>
                      <td className="py-1.5 px-2 text-muted-foreground text-[10px]">{formatTimestamp(msg.logEnd || msg.logStart)}</td>
                      <td className="py-1.5 px-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-[10px]"
                          onClick={(e) => { e.stopPropagation(); setSelectedMessageGuid(msg.messageGuid); }}
                          data-testid={`button-select-msg-${msg.messageGuid}`}
                        >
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
                Selected: {selectedMsg.integrationFlowName} ({selectedMsg.messageGuid.slice(0, 12)}...)
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <Select value={payloadSource} onValueChange={setPayloadSource}>
              <SelectTrigger className="w-[180px] h-7 text-xs" data-testid="select-payload-source">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {platform.payloadSources.map((src) => (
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
                <Button
                  variant={payloadEditable ? "default" : "outline"}
                  size="sm"
                  className="h-6 text-[10px]"
                  onClick={() => setPayloadEditable((v) => !v)}
                  data-testid="button-toggle-edit"
                >
                  <Edit3 className="w-3 h-3 mr-1" /> {payloadEditable ? "Lock" : "Edit"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-[10px]"
                  onClick={() => { navigator.clipboard.writeText(payloadContent); toast({ title: "Copied" }); }}
                  data-testid="button-copy-payload"
                >
                  <Copy className="w-3 h-3 mr-1" /> Copy
                </Button>
              </div>
            </div>
            {payloadEditable ? (
              <Textarea
                value={payloadContent}
                onChange={(e) => setPayloadContent(e.target.value)}
                rows={10}
                className="font-mono text-xs"
                data-testid="textarea-payload-edit"
              />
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
            <p className="text-xs text-muted-foreground mt-0.5">Select a message and click "Fetch Payload", or upload a file</p>
          </div>
        )}

        <div className="mt-3 space-y-2">
          <Label className="text-xs">Or paste payload directly</Label>
          <Textarea
            placeholder="Paste XML, JSON payload here..."
            rows={2}
            className="font-mono text-xs"
            onBlur={(e) => { if (e.target.value.trim()) { setPayloadContent(e.target.value); setPayloadEditable(true); addLog({ level: "info", message: `Manual payload set (${e.target.value.length} chars)` }); } }}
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

        {targetIFlows.length > 0 && (
          <div className="mb-2">
            <Input
              placeholder="Search iFlows..."
              value={iflowSearch}
              onChange={(e) => setIflowSearch(e.target.value)}
              className="text-xs"
              data-testid="input-search-iflows"
            />
          </div>
        )}

        {targetIFlows.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No iFlows loaded. Connect to target and click "Fetch iFlows".</p>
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
                    <p className="text-[10px] text-muted-foreground truncate">{iflow.id}{iflow.version ? ` v${iflow.version}` : ""}</p>
                  </div>
                  {selectedIFlow === iflow.id && <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        <div className="mt-3 space-y-1.5">
          <Label className="text-xs">Custom Endpoint (overrides iFlow selection)</Label>
          <Input
            placeholder={platform.sendEndpointPattern}
            value={customEndpoint}
            onChange={(e) => setCustomEndpoint(e.target.value)}
            className="font-mono text-xs"
            data-testid="input-custom-endpoint"
          />
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          {payloadContent ? `Payload ready (${payloadContent.length.toLocaleString()} chars)` : "No payload loaded"} ·{" "}
          {selectedIFlow ? `Target: ${selectedIFlow}` : customEndpoint ? `Target: ${customEndpoint}` : "No target selected"}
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
            <span className="text-sm font-semibold">{sendResult.success ? "Message Sent Successfully" : "Send Failed"}</span>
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
  );
}

export default function MigrationPage() {
  const [selectedPlatform, setSelectedPlatform] = useState("sap-cpi");

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0">
        <div className="flex items-center gap-3">
          <ArrowRightLeft className="w-5 h-5 text-muted-foreground" />
          <div>
            <h1 className="text-lg font-bold tracking-tight" data-testid="text-migration-title">Migration Test</h1>
            <p className="text-xs text-muted-foreground">Fetch messages from source, replay payloads to target middleware</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="px-6 pt-4">
          <div className="flex items-center gap-3 mb-3">
            <Label className="text-sm font-medium">Middleware Platform</Label>
            <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
              <SelectTrigger className="w-[280px]" data-testid="select-platform">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MIDDLEWARE_PLATFORMS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <ScrollArea className="flex-1 px-6 py-4">
          <MiddlewareMigrationTab key={selectedPlatform} platformId={selectedPlatform} />
        </ScrollArea>
      </div>
    </div>
  );
}
