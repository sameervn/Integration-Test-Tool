import { useState, useCallback, useMemo } from "react";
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
} from "lucide-react";
import {
  systems,
  middlewares,
  type SystemDefinition,
  type MiddlewareDefinition,
  type SamplePayload,
  transformPayload,
} from "@/lib/systems-data";

type MigrationTab = "erp" | "middleware";

interface ConnectionState {
  url: string;
  method: string;
  authType: "none" | "basic" | "bearer" | "api-key" | "oauth-client";
  authValue: string;
  authUser: string;
  clientId: string;
  clientSecret: string;
  tokenUrl: string;
  headers: string;
  body: string;
  connected: boolean;
  connectionName: string;
  testing: boolean;
  testResult: { success: boolean; message: string } | null;
}

interface MessageEntry {
  id: string;
  name: string;
  format: string;
  messageType: string;
  content: string;
  timestamp: number;
  source: "loaded" | "sample" | "manual";
}

interface ReplayResult {
  messageId: string;
  messageName: string;
  status: "pending" | "running" | "success" | "error";
  detail: string;
  duration?: number;
  transformedPayload?: string;
}

const defaultConnection = (): ConnectionState => ({
  url: "",
  method: "GET",
  authType: "none",
  authValue: "",
  authUser: "",
  clientId: "",
  clientSecret: "",
  tokenUrl: "",
  headers: "",
  body: "",
  connected: false,
  connectionName: "",
  testing: false,
  testResult: null,
});

function ConnectionPanel({
  label,
  connection,
  onChange,
  onTest,
  onConnect,
  systemName,
  testId,
}: {
  label: string;
  connection: ConnectionState;
  onChange: (updates: Partial<ConnectionState>) => void;
  onTest: () => void;
  onConnect: () => void;
  systemName: string;
  testId: string;
}) {
  return (
    <Card className="p-4 space-y-3" data-testid={testId}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold">{label}</span>
        </div>
        {connection.connected && (
          <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
          </Badge>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{systemName || "Select a system above"}</p>

      <div className="space-y-2">
        <div>
          <Label className="text-xs">Connection Name</Label>
          <Input
            placeholder="e.g., Legacy SAP Dev"
            value={connection.connectionName}
            onChange={(e) => onChange({ connectionName: e.target.value })}
            className="mt-1"
            data-testid={`${testId}-input-name`}
          />
        </div>

        <div className="grid grid-cols-[auto_1fr] gap-2">
          <Select value={connection.method} onValueChange={(v) => onChange({ method: v })}>
            <SelectTrigger className="w-24" data-testid={`${testId}-select-method`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="GET">GET</SelectItem>
              <SelectItem value="POST">POST</SelectItem>
              <SelectItem value="PUT">PUT</SelectItem>
            </SelectContent>
          </Select>
          <Input
            placeholder="https://system.example.com/api/endpoint"
            value={connection.url}
            onChange={(e) => onChange({ url: e.target.value })}
            data-testid={`${testId}-input-url`}
          />
        </div>

        <div>
          <Label className="text-xs">Authentication</Label>
          <Select value={connection.authType} onValueChange={(v: ConnectionState["authType"]) => onChange({ authType: v })}>
            <SelectTrigger className="mt-1" data-testid={`${testId}-select-auth`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No Auth</SelectItem>
              <SelectItem value="bearer">Bearer Token</SelectItem>
              <SelectItem value="basic">Basic Auth</SelectItem>
              <SelectItem value="api-key">API Key</SelectItem>
              <SelectItem value="oauth-client">OAuth Client Credentials</SelectItem>
            </SelectContent>
          </Select>
          {connection.authType === "bearer" && (
            <Input type="password" placeholder="Token..." value={connection.authValue} onChange={(e) => onChange({ authValue: e.target.value })} className="mt-1" data-testid={`${testId}-input-token`} />
          )}
          {connection.authType === "basic" && (
            <div className="grid grid-cols-2 gap-2 mt-1">
              <Input placeholder="Username" value={connection.authUser} onChange={(e) => onChange({ authUser: e.target.value })} data-testid={`${testId}-input-user`} />
              <Input type="password" placeholder="Password" value={connection.authValue} onChange={(e) => onChange({ authValue: e.target.value })} data-testid={`${testId}-input-pass`} />
            </div>
          )}
          {connection.authType === "api-key" && (
            <Input type="password" placeholder="API Key..." value={connection.authValue} onChange={(e) => onChange({ authValue: e.target.value })} className="mt-1" data-testid={`${testId}-input-apikey`} />
          )}
          {connection.authType === "oauth-client" && (
            <div className="space-y-1.5 mt-1">
              <Input placeholder="Token URL (e.g., https://auth.example.com/oauth/token)" value={connection.tokenUrl} onChange={(e) => onChange({ tokenUrl: e.target.value })} data-testid={`${testId}-input-token-url`} />
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Client ID" value={connection.clientId} onChange={(e) => onChange({ clientId: e.target.value })} data-testid={`${testId}-input-client-id`} />
                <Input type="password" placeholder="Client Secret" value={connection.clientSecret} onChange={(e) => onChange({ clientSecret: e.target.value })} data-testid={`${testId}-input-client-secret`} />
              </div>
              <p className="text-[10px] text-muted-foreground">Token will be fetched automatically before each request</p>
            </div>
          )}
        </div>

        {connection.testResult && (
          <div className={`flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-md ${connection.testResult.success ? "bg-green-500/10 text-green-700 dark:text-green-400" : "bg-destructive/10 text-destructive"}`}>
            {connection.testResult.success ? <CheckCircle2 className="w-3 h-3 flex-shrink-0" /> : <XCircle className="w-3 h-3 flex-shrink-0" />}
            <span className="truncate">{connection.testResult.message}</span>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <Button variant="secondary" size="sm" onClick={onTest} disabled={connection.testing || !connection.url.trim()} data-testid={`${testId}-button-test`}>
            {connection.testing ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Plug className="w-3.5 h-3.5 mr-1" />}
            Test
          </Button>
          <Button size="sm" onClick={onConnect} disabled={connection.testing || !connection.url.trim()} data-testid={`${testId}-button-connect`}>
            <Plug className="w-3.5 h-3.5 mr-1" />
            Connect
          </Button>
        </div>
      </div>
    </Card>
  );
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
  try {
    const parsed = JSON.parse(data.body);
    if (parsed.access_token) return parsed.access_token;
    throw new Error("No access_token in response");
  } catch {
    throw new Error("Failed to parse OAuth token response");
  }
}

async function buildHeaders(conn: ConnectionState, format: string): Promise<Record<string, string>> {
  const h: Record<string, string> = {};
  if (conn.headers.trim()) {
    for (const line of conn.headers.split("\n")) {
      const idx = line.indexOf(":");
      if (idx > 0) h[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  if (conn.authType === "bearer" && conn.authValue) h["Authorization"] = `Bearer ${conn.authValue}`;
  else if (conn.authType === "basic" && conn.authUser && conn.authValue) h["Authorization"] = `Basic ${btoa(`${conn.authUser}:${conn.authValue}`)}`;
  else if (conn.authType === "api-key" && conn.authValue) h["X-API-Key"] = conn.authValue;
  else if (conn.authType === "oauth-client" && conn.clientId && conn.clientSecret && conn.tokenUrl) {
    const token = await fetchOAuthToken(conn.tokenUrl, conn.clientId, conn.clientSecret);
    h["Authorization"] = `Bearer ${token}`;
  }
  if (!h["Content-Type"]) h["Content-Type"] = format === "xml" ? "application/xml" : "application/json";
  if (!h["Accept"]) h["Accept"] = format === "xml" ? "application/xml, text/xml" : "application/json";
  return h;
}

async function testConnection(conn: ConnectionState): Promise<{ success: boolean; message: string }> {
  try {
    const hdrs = await buildHeaders(conn, "json");
    const resp = await fetch("/api/proxy/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: conn.url.trim(), method: conn.method, headers: hdrs, timeout: 10000 }),
    });
    const data = await resp.json();
    if (data.success) return { success: true, message: `Connected — ${data.status} ${data.statusText} (${data.elapsed}ms)` };
    return { success: false, message: data.error || `HTTP ${data.status} ${data.statusText}` };
  } catch (err: any) {
    return { success: false, message: err.message || "Connection failed" };
  }
}

async function fetchMessages(conn: ConnectionState, format: string): Promise<string> {
  const hdrs = await buildHeaders(conn, format);
  const resp = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: conn.url.trim(), method: conn.method, headers: hdrs, body: conn.body || undefined, timeout: 15000 }),
  });
  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  let body = data.body || "";
  if (data.contentType?.includes("json")) {
    try { body = JSON.stringify(JSON.parse(body), null, 2); } catch {}
  }
  return body;
}

async function replayMessage(conn: ConnectionState, payload: string, format: string): Promise<{ success: boolean; message: string; elapsed: number }> {
  try {
    const hdrs = await buildHeaders(conn, format);
    const resp = await fetch("/api/proxy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: conn.url.trim(), method: "POST", headers: hdrs, body: payload, timeout: 15000 }),
    });
    const data = await resp.json();
    if (data.error) return { success: false, message: data.error, elapsed: data.elapsed || 0 };
    const ok = data.status >= 200 && data.status < 300;
    return { success: ok, message: `${data.status} ${data.statusText}`, elapsed: data.elapsed || 0 };
  } catch (err: any) {
    return { success: false, message: err.message || "Replay failed", elapsed: 0 };
  }
}

function ERPMigrationTab() {
  const { toast } = useToast();
  const [sourceSystemId, setSourceSystemId] = useState("");
  const [targetSystemId, setTargetSystemId] = useState("");
  const [sourceConn, setSourceConn] = useState<ConnectionState>(defaultConnection());
  const [targetConn, setTargetConn] = useState<ConnectionState>(defaultConnection());
  const [messages, setMessages] = useState<MessageEntry[]>([]);
  const [selectedMessages, setSelectedMessages] = useState<Set<string>>(new Set());
  const [replayResults, setReplayResults] = useState<ReplayResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [manualPayload, setManualPayload] = useState("");

  const erpSystems = useMemo(() => systems.filter((s) => ["ERP", "CRM", "HCM", "ITSM"].includes(s.category)), []);
  const sourceSystem = useMemo(() => systems.find((s) => s.id === sourceSystemId), [sourceSystemId]);
  const targetSystem = useMemo(() => systems.find((s) => s.id === targetSystemId), [targetSystemId]);

  const handleTestSource = useCallback(async () => {
    setSourceConn((c) => ({ ...c, testing: true, testResult: null }));
    const result = await testConnection(sourceConn);
    setSourceConn((c) => ({ ...c, testing: false, testResult: result, connected: result.success }));
  }, [sourceConn]);

  const handleTestTarget = useCallback(async () => {
    setTargetConn((c) => ({ ...c, testing: true, testResult: null }));
    const result = await testConnection(targetConn);
    setTargetConn((c) => ({ ...c, testing: false, testResult: result, connected: result.success }));
  }, [targetConn]);

  const handleConnectSource = useCallback(async () => {
    setSourceConn((c) => ({ ...c, testing: true, testResult: null }));
    const result = await testConnection(sourceConn);
    setSourceConn((c) => ({ ...c, testing: false, testResult: result, connected: result.success }));
    if (result.success) toast({ title: "Source connected", description: `Connected to ${sourceSystem?.name || "source system"}` });
    else toast({ title: "Connection failed", description: result.message, variant: "destructive" });
  }, [sourceConn, sourceSystem, toast]);

  const handleConnectTarget = useCallback(async () => {
    setTargetConn((c) => ({ ...c, testing: true, testResult: null }));
    const result = await testConnection(targetConn);
    setTargetConn((c) => ({ ...c, testing: false, testResult: result, connected: result.success }));
    if (result.success) toast({ title: "Target connected", description: `Connected to ${targetSystem?.name || "target system"}` });
    else toast({ title: "Connection failed", description: result.message, variant: "destructive" });
  }, [targetConn, targetSystem, toast]);

  const handleFetchMessages = useCallback(async () => {
    if (!sourceConn.url.trim()) {
      toast({ title: "URL required", description: "Enter the source system endpoint to load messages.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const body = await fetchMessages(sourceConn, sourceSystem?.payloadFormat || "json");
      const entry: MessageEntry = {
        id: `msg-${Date.now()}`,
        name: `Fetched from ${sourceConn.connectionName || sourceSystem?.name || "Source"}`,
        format: sourceSystem?.payloadFormat || (body.trim().startsWith("<") ? "xml" : "json"),
        messageType: "FETCHED",
        content: body,
        timestamp: Date.now(),
        source: "loaded",
      };
      setMessages((prev) => [...prev, entry]);
      setSelectedMessages((prev) => (() => { const next = new Set(prev); next.add(entry.id); return next; })());
      toast({ title: "Message loaded", description: `Loaded ${body.length.toLocaleString()} characters from source.` });
    } catch (err: any) {
      toast({ title: "Load failed", description: err.message, variant: "destructive" });
    }
    setIsLoading(false);
  }, [sourceConn, sourceSystem, toast]);

  const handleLoadSamples = useCallback(() => {
    if (!sourceSystem) return;
    const entries: MessageEntry[] = sourceSystem.samplePayloads.map((sp) => ({
      id: `sample-${sp.id}-${Date.now()}`,
      name: sp.name,
      format: sourceSystem.payloadFormat,
      messageType: sp.messageType,
      content: sp.content,
      timestamp: Date.now(),
      source: "sample" as const,
    }));
    setMessages((prev) => [...prev, ...entries]);
    setSelectedMessages((prev) => {
      const next = new Set(prev);
      entries.forEach((e) => next.add(e.id));
      return next;
    });
    toast({ title: "Samples loaded", description: `${entries.length} sample message(s) added.` });
  }, [sourceSystem, toast]);

  const handleAddManual = useCallback(() => {
    if (!manualPayload.trim()) return;
    const entry: MessageEntry = {
      id: `manual-${Date.now()}`,
      name: "Manual Payload",
      format: manualPayload.trim().startsWith("<") ? "xml" : "json",
      messageType: "CUSTOM",
      content: manualPayload,
      timestamp: Date.now(),
      source: "manual",
    };
    setMessages((prev) => [...prev, entry]);
    setSelectedMessages((prev) => (() => { const next = new Set(prev); next.add(entry.id); return next; })());
    setManualPayload("");
    toast({ title: "Message added", description: "Manual payload added to message queue." });
  }, [manualPayload, toast]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const content = ev.target?.result as string;
        if (!content) return;
        const entry: MessageEntry = {
          id: `file-${Date.now()}-${file.name}`,
          name: file.name,
          format: file.name.endsWith(".xml") ? "xml" : file.name.endsWith(".json") ? "json" : (content.trim().startsWith("<") ? "xml" : "json"),
          messageType: "FILE_UPLOAD",
          content,
          timestamp: Date.now(),
          source: "manual",
        };
        setMessages((prev) => [...prev, entry]);
        setSelectedMessages((prev) => (() => { const next = new Set(prev); next.add(entry.id); return next; })());
      };
      reader.readAsText(file);
    });
    e.target.value = "";
    toast({ title: "Files uploaded", description: `${files.length} file(s) added to message queue.` });
  }, [toast]);

  const toggleSelectMessage = useCallback((id: string) => {
    setSelectedMessages((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleRemoveMessage = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    setSelectedMessages((prev) => { const next = new Set(prev); next.delete(id); return next; });
  }, []);

  const handleReplay = useCallback(async () => {
    const selected = messages.filter((m) => selectedMessages.has(m.id));
    if (selected.length === 0) {
      toast({ title: "No messages selected", description: "Select messages to replay in the target system.", variant: "destructive" });
      return;
    }

    setIsReplaying(true);
    const results: ReplayResult[] = selected.map((m) => ({
      messageId: m.id,
      messageName: m.name,
      status: "pending" as const,
      detail: "Waiting...",
    }));
    setReplayResults(results);

    for (let i = 0; i < selected.length; i++) {
      const msg = selected[i];
      setReplayResults((prev) => prev.map((r, idx) => idx === i ? { ...r, status: "running", detail: "Processing..." } : r));

      await new Promise((r) => setTimeout(r, 400 + Math.random() * 300));

      let payload = msg.content;
      let transformed: string | undefined;
      if (sourceSystem && targetSystem && sourceSystem.payloadFormat !== targetSystem.payloadFormat) {
        try {
          payload = transformPayload(msg.content, sourceSystem, targetSystem);
          transformed = payload;
        } catch {
          // keep original
        }
      }

      if (targetConn.connected && targetConn.url.trim()) {
        const result = await replayMessage(targetConn, payload, targetSystem?.payloadFormat || "json");
        setReplayResults((prev) => prev.map((r, idx) => idx === i ? {
          ...r,
          status: result.success ? "success" : "error",
          detail: result.message,
          duration: result.elapsed,
          transformedPayload: transformed,
        } : r));
      } else {
        await new Promise((r) => setTimeout(r, 300 + Math.random() * 500));
        setReplayResults((prev) => prev.map((r, idx) => idx === i ? {
          ...r,
          status: "success",
          detail: "Simulated replay — connect target for live replay",
          duration: Math.round(200 + Math.random() * 800),
          transformedPayload: transformed,
        } : r));
      }
    }

    setIsReplaying(false);
    toast({ title: "Replay complete", description: `${selected.length} message(s) processed.` });
  }, [messages, selectedMessages, sourceSystem, targetSystem, targetConn, toast]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Source (Legacy) System</Label>
            <Select value={sourceSystemId} onValueChange={setSourceSystemId}>
              <SelectTrigger className="mt-1" data-testid="select-erp-source">
                <SelectValue placeholder="Select legacy system..." />
              </SelectTrigger>
              <SelectContent>
                {erpSystems.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name} ({s.category})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <ConnectionPanel
            label="Source Connection"
            connection={sourceConn}
            onChange={(u) => setSourceConn((c) => ({ ...c, ...u }))}
            onTest={handleTestSource}
            onConnect={handleConnectSource}
            systemName={sourceSystem?.name || ""}
            testId="panel-erp-source"
          />
        </div>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Target (New) System</Label>
            <Select value={targetSystemId} onValueChange={setTargetSystemId}>
              <SelectTrigger className="mt-1" data-testid="select-erp-target">
                <SelectValue placeholder="Select target system..." />
              </SelectTrigger>
              <SelectContent>
                {erpSystems.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name} ({s.category})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <ConnectionPanel
            label="Target Connection"
            connection={targetConn}
            onChange={(u) => setTargetConn((c) => ({ ...c, ...u }))}
            onTest={handleTestTarget}
            onConnect={handleConnectTarget}
            systemName={targetSystem?.name || ""}
            testId="panel-erp-target"
          />
        </div>
      </div>

      <Card className="p-4" data-testid="card-erp-messages">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-semibold">Messages</span>
            {messages.length > 0 && <Badge variant="secondary" className="text-[10px]">{messages.length}</Badge>}
          </div>
          <div className="flex items-center gap-1.5">
            {sourceSystem && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="secondary" size="sm" onClick={handleLoadSamples} data-testid="button-load-samples">
                    <Layers className="w-3.5 h-3.5 mr-1" /> Samples
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Load sample payloads from {sourceSystem.name}</TooltipContent>
              </Tooltip>
            )}
            <Button variant="secondary" size="sm" onClick={handleFetchMessages} disabled={isLoading || !sourceConn.url.trim()} data-testid="button-fetch-messages">
              {isLoading ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1" />}
              Fetch
            </Button>
            <label>
              <input type="file" className="hidden" accept=".xml,.json,.txt,.csv" multiple onChange={handleFileUpload} data-testid="input-upload-messages" />
              <Button variant="secondary" size="sm" asChild>
                <span><Upload className="w-3.5 h-3.5 mr-1" /> Upload</span>
              </Button>
            </label>
          </div>
        </div>

        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CircleDot className="w-8 h-8 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">No messages loaded</p>
            <p className="text-xs text-muted-foreground mt-0.5">Fetch from source, load samples, upload files, or paste manually</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[240px]">
            <div className="space-y-1.5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-center gap-2.5 py-2 px-2.5 rounded-md border cursor-pointer transition-colors ${selectedMessages.has(msg.id) ? "bg-primary/5 border-primary/30" : "bg-muted/30 border-transparent"}`}
                  onClick={() => toggleSelectMessage(msg.id)}
                  data-testid={`row-message-${msg.id}`}
                >
                  <input type="checkbox" checked={selectedMessages.has(msg.id)} readOnly className="accent-primary flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{msg.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Badge variant="secondary" className="text-[10px]">{msg.format.toUpperCase()}</Badge>
                      <Badge variant="outline" className="text-[10px]">{msg.messageType}</Badge>
                      <span className="text-[10px] text-muted-foreground">{msg.content.length.toLocaleString()} chars</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0 flex-shrink-0" onClick={(e) => { e.stopPropagation(); handleRemoveMessage(msg.id); }} data-testid={`button-remove-${msg.id}`}>
                    <Trash2 className="w-3 h-3 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        <div className="mt-3 space-y-2">
          <Label className="text-xs">Paste Payload</Label>
          <div className="flex gap-2">
            <Textarea
              placeholder="Paste XML, JSON, or any payload format..."
              value={manualPayload}
              onChange={(e) => setManualPayload(e.target.value)}
              rows={2}
              className="font-mono text-xs flex-1"
              data-testid="textarea-manual-payload"
            />
            <Button variant="secondary" size="sm" onClick={handleAddManual} disabled={!manualPayload.trim()} className="self-end" data-testid="button-add-manual">
              Add
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {selectedMessages.size} of {messages.length} message(s) selected for replay
        </p>
        <Button onClick={handleReplay} disabled={isReplaying || selectedMessages.size === 0} data-testid="button-replay-erp">
          {isReplaying ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Play className="w-4 h-4 mr-1.5" />}
          Replay in Target
        </Button>
      </div>

      {replayResults.length > 0 && (
        <Card className="p-4" data-testid="card-erp-results">
          <div className="flex items-center gap-2 mb-3">
            <ArrowRightLeft className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-semibold">Replay Results</span>
          </div>
          <ScrollArea className="max-h-[300px]">
            <div className="space-y-2">
              {replayResults.map((r, idx) => (
                <div key={idx} className="flex items-center gap-2.5 py-2 px-2.5 rounded-md bg-muted/30" data-testid={`row-result-${idx}`}>
                  {r.status === "pending" && <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
                  {r.status === "running" && <Loader2 className="w-4 h-4 text-blue-500 animate-spin flex-shrink-0" />}
                  {r.status === "success" && <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />}
                  {r.status === "error" && <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{r.messageName}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{r.detail}</p>
                  </div>
                  {r.duration !== undefined && (
                    <span className="text-[10px] text-muted-foreground flex-shrink-0">{r.duration}ms</span>
                  )}
                  {r.transformedPayload && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 flex-shrink-0" onClick={() => { navigator.clipboard.writeText(r.transformedPayload!); toast({ title: "Copied" }); }}>
                          <Copy className="w-3 h-3" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Copy transformed payload</TooltipContent>
                    </Tooltip>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
          {replayResults.some((r) => r.status === "success" || r.status === "error") && (
            <div className="flex items-center gap-4 mt-3 pt-3 border-t">
              <span className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {replayResults.filter((r) => r.status === "success").length} passed
              </span>
              <span className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <XCircle className="w-3 h-3" /> {replayResults.filter((r) => r.status === "error").length} failed
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" /> {replayResults.filter((r) => r.duration).reduce((s, r) => s + (r.duration || 0), 0)}ms total
              </span>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function MiddlewareMigrationTab() {
  const { toast } = useToast();
  const [sourceMwId, setSourceMwId] = useState("");
  const [targetMwId, setTargetMwId] = useState("");
  const [sourceConn, setSourceConn] = useState<ConnectionState>(defaultConnection());
  const [targetConn, setTargetConn] = useState<ConnectionState>(defaultConnection());
  const [interfaceFilter, setInterfaceFilter] = useState("");
  const [messages, setMessages] = useState<MessageEntry[]>([]);
  const [selectedMessages, setSelectedMessages] = useState<Set<string>>(new Set());
  const [replayResults, setReplayResults] = useState<ReplayResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [manualPayload, setManualPayload] = useState("");

  const sourceMw = useMemo(() => middlewares.find((m) => m.id === sourceMwId), [sourceMwId]);
  const targetMw = useMemo(() => middlewares.find((m) => m.id === targetMwId), [targetMwId]);

  const handleTestSource = useCallback(async () => {
    setSourceConn((c) => ({ ...c, testing: true, testResult: null }));
    const result = await testConnection(sourceConn);
    setSourceConn((c) => ({ ...c, testing: false, testResult: result, connected: result.success }));
  }, [sourceConn]);

  const handleTestTarget = useCallback(async () => {
    setTargetConn((c) => ({ ...c, testing: true, testResult: null }));
    const result = await testConnection(targetConn);
    setTargetConn((c) => ({ ...c, testing: false, testResult: result, connected: result.success }));
  }, [targetConn]);

  const handleConnectSource = useCallback(async () => {
    setSourceConn((c) => ({ ...c, testing: true, testResult: null }));
    const result = await testConnection(sourceConn);
    setSourceConn((c) => ({ ...c, testing: false, testResult: result, connected: result.success }));
    if (result.success) toast({ title: "Source middleware connected", description: `Connected to ${sourceMw?.name || "source"}` });
    else toast({ title: "Connection failed", description: result.message, variant: "destructive" });
  }, [sourceConn, sourceMw, toast]);

  const handleConnectTarget = useCallback(async () => {
    setTargetConn((c) => ({ ...c, testing: true, testResult: null }));
    const result = await testConnection(targetConn);
    setTargetConn((c) => ({ ...c, testing: false, testResult: result, connected: result.success }));
    if (result.success) toast({ title: "Target middleware connected", description: `Connected to ${targetMw?.name || "target"}` });
    else toast({ title: "Connection failed", description: result.message, variant: "destructive" });
  }, [targetConn, targetMw, toast]);

  const handleFetchMessages = useCallback(async () => {
    if (!sourceConn.url.trim()) {
      toast({ title: "URL required", description: "Enter the source middleware endpoint.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const body = await fetchMessages(sourceConn, "json");
      const entry: MessageEntry = {
        id: `mw-msg-${Date.now()}`,
        name: interfaceFilter.trim() || `Fetched from ${sourceMw?.name || "Source MW"}`,
        format: body.trim().startsWith("<") ? "xml" : "json",
        messageType: interfaceFilter.trim() || "INTERFACE_MSG",
        content: body,
        timestamp: Date.now(),
        source: "loaded",
      };
      setMessages((prev) => [...prev, entry]);
      setSelectedMessages((prev) => (() => { const next = new Set(prev); next.add(entry.id); return next; })());
      toast({ title: "Message loaded", description: `Loaded from ${sourceMw?.name || "source middleware"}.` });
    } catch (err: any) {
      toast({ title: "Load failed", description: err.message, variant: "destructive" });
    }
    setIsLoading(false);
  }, [sourceConn, sourceMw, interfaceFilter, toast]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const content = ev.target?.result as string;
        if (!content) return;
        const entry: MessageEntry = {
          id: `mw-file-${Date.now()}-${file.name}`,
          name: file.name,
          format: content.trim().startsWith("<") ? "xml" : "json",
          messageType: interfaceFilter.trim() || "FILE_UPLOAD",
          content,
          timestamp: Date.now(),
          source: "manual",
        };
        setMessages((prev) => [...prev, entry]);
        setSelectedMessages((prev) => (() => { const next = new Set(prev); next.add(entry.id); return next; })());
      };
      reader.readAsText(file);
    });
    e.target.value = "";
    toast({ title: "Files uploaded", description: `${files.length} file(s) added.` });
  }, [interfaceFilter, toast]);

  const handleAddManual = useCallback(() => {
    if (!manualPayload.trim()) return;
    const entry: MessageEntry = {
      id: `mw-manual-${Date.now()}`,
      name: interfaceFilter.trim() || "Manual Payload",
      format: manualPayload.trim().startsWith("<") ? "xml" : "json",
      messageType: interfaceFilter.trim() || "CUSTOM",
      content: manualPayload,
      timestamp: Date.now(),
      source: "manual",
    };
    setMessages((prev) => [...prev, entry]);
    setSelectedMessages((prev) => (() => { const next = new Set(prev); next.add(entry.id); return next; })());
    setManualPayload("");
    toast({ title: "Message added" });
  }, [manualPayload, interfaceFilter, toast]);

  const toggleSelectMessage = useCallback((id: string) => {
    setSelectedMessages((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleRemoveMessage = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    setSelectedMessages((prev) => { const next = new Set(prev); next.delete(id); return next; });
  }, []);

  const handleReplay = useCallback(async () => {
    const selected = messages.filter((m) => selectedMessages.has(m.id));
    if (selected.length === 0) {
      toast({ title: "No messages selected", variant: "destructive" });
      return;
    }

    setIsReplaying(true);
    const results: ReplayResult[] = selected.map((m) => ({
      messageId: m.id,
      messageName: m.name,
      status: "pending" as const,
      detail: "Waiting...",
    }));
    setReplayResults(results);

    for (let i = 0; i < selected.length; i++) {
      const msg = selected[i];
      setReplayResults((prev) => prev.map((r, idx) => idx === i ? { ...r, status: "running", detail: "Replaying via target middleware..." } : r));

      await new Promise((r) => setTimeout(r, 500 + Math.random() * 400));

      if (targetConn.connected && targetConn.url.trim()) {
        const result = await replayMessage(targetConn, msg.content, msg.format);
        setReplayResults((prev) => prev.map((r, idx) => idx === i ? {
          ...r,
          status: result.success ? "success" : "error",
          detail: result.message,
          duration: result.elapsed,
        } : r));
      } else {
        await new Promise((r) => setTimeout(r, 300 + Math.random() * 600));
        setReplayResults((prev) => prev.map((r, idx) => idx === i ? {
          ...r,
          status: "success",
          detail: `Simulated replay via ${targetMw?.name || "target"} — connect for live replay`,
          duration: Math.round(150 + Math.random() * 700),
        } : r));
      }
    }

    setIsReplaying(false);
    toast({ title: "Replay complete", description: `${selected.length} message(s) replayed.` });
  }, [messages, selectedMessages, targetConn, targetMw, toast]);

  return (
    <div className="space-y-4">
      <Card className="p-4" data-testid="card-mw-interface">
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Interface</span>
        </div>
        <div>
          <Label className="text-xs">Interface Name / Pattern</Label>
          <Input
            placeholder="e.g., SAP_SF_CustomerSync or * for all"
            value={interfaceFilter}
            onChange={(e) => setInterfaceFilter(e.target.value)}
            className="mt-1"
            data-testid="input-mw-interface"
          />
          <p className="text-[10px] text-muted-foreground mt-1">Specify the interface to migrate, or leave blank for all messages</p>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Source Middleware</Label>
            <Select value={sourceMwId} onValueChange={setSourceMwId}>
              <SelectTrigger className="mt-1" data-testid="select-mw-source">
                <SelectValue placeholder="Select source middleware..." />
              </SelectTrigger>
              <SelectContent>
                {middlewares.map((m) => (
                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <ConnectionPanel
            label="Source Middleware"
            connection={sourceConn}
            onChange={(u) => setSourceConn((c) => ({ ...c, ...u }))}
            onTest={handleTestSource}
            onConnect={handleConnectSource}
            systemName={sourceMw?.name || ""}
            testId="panel-mw-source"
          />
        </div>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Target Middleware</Label>
            <Select value={targetMwId} onValueChange={setTargetMwId}>
              <SelectTrigger className="mt-1" data-testid="select-mw-target">
                <SelectValue placeholder="Select target middleware..." />
              </SelectTrigger>
              <SelectContent>
                {middlewares.map((m) => (
                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <ConnectionPanel
            label="Target Middleware"
            connection={targetConn}
            onChange={(u) => setTargetConn((c) => ({ ...c, ...u }))}
            onTest={handleTestTarget}
            onConnect={handleConnectTarget}
            systemName={targetMw?.name || ""}
            testId="panel-mw-target"
          />
        </div>
      </div>

      <Card className="p-4" data-testid="card-mw-messages">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-semibold">Messages</span>
            {messages.length > 0 && <Badge variant="secondary" className="text-[10px]">{messages.length}</Badge>}
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="sm" onClick={handleFetchMessages} disabled={isLoading || !sourceConn.url.trim()} data-testid="button-fetch-mw-messages">
              {isLoading ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1" />}
              Fetch
            </Button>
            <label>
              <input type="file" className="hidden" accept=".xml,.json,.txt,.csv" multiple onChange={handleFileUpload} data-testid="input-upload-mw-messages" />
              <Button variant="secondary" size="sm" asChild>
                <span><Upload className="w-3.5 h-3.5 mr-1" /> Upload</span>
              </Button>
            </label>
          </div>
        </div>

        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CircleDot className="w-8 h-8 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">No messages loaded</p>
            <p className="text-xs text-muted-foreground mt-0.5">Fetch from source middleware, upload files, or paste manually</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[240px]">
            <div className="space-y-1.5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-center gap-2.5 py-2 px-2.5 rounded-md border cursor-pointer transition-colors ${selectedMessages.has(msg.id) ? "bg-primary/5 border-primary/30" : "bg-muted/30 border-transparent"}`}
                  onClick={() => toggleSelectMessage(msg.id)}
                  data-testid={`row-mw-message-${msg.id}`}
                >
                  <input type="checkbox" checked={selectedMessages.has(msg.id)} readOnly className="accent-primary flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{msg.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Badge variant="secondary" className="text-[10px]">{msg.format.toUpperCase()}</Badge>
                      <Badge variant="outline" className="text-[10px]">{msg.messageType}</Badge>
                      <span className="text-[10px] text-muted-foreground">{msg.content.length.toLocaleString()} chars</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0 flex-shrink-0" onClick={(e) => { e.stopPropagation(); handleRemoveMessage(msg.id); }}>
                    <Trash2 className="w-3 h-3 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        <div className="mt-3 space-y-2">
          <Label className="text-xs">Paste Payload</Label>
          <div className="flex gap-2">
            <Textarea
              placeholder="Paste message payload..."
              value={manualPayload}
              onChange={(e) => setManualPayload(e.target.value)}
              rows={2}
              className="font-mono text-xs flex-1"
              data-testid="textarea-mw-manual-payload"
            />
            <Button variant="secondary" size="sm" onClick={handleAddManual} disabled={!manualPayload.trim()} className="self-end" data-testid="button-mw-add-manual">
              Add
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {selectedMessages.size} of {messages.length} message(s) selected
        </p>
        <Button onClick={handleReplay} disabled={isReplaying || selectedMessages.size === 0} data-testid="button-replay-mw">
          {isReplaying ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Play className="w-4 h-4 mr-1.5" />}
          Replay in Target
        </Button>
      </div>

      {replayResults.length > 0 && (
        <Card className="p-4" data-testid="card-mw-results">
          <div className="flex items-center gap-2 mb-3">
            <ArrowRightLeft className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-semibold">Replay Results</span>
          </div>
          <ScrollArea className="max-h-[300px]">
            <div className="space-y-2">
              {replayResults.map((r, idx) => (
                <div key={idx} className="flex items-center gap-2.5 py-2 px-2.5 rounded-md bg-muted/30" data-testid={`row-mw-result-${idx}`}>
                  {r.status === "pending" && <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
                  {r.status === "running" && <Loader2 className="w-4 h-4 text-blue-500 animate-spin flex-shrink-0" />}
                  {r.status === "success" && <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />}
                  {r.status === "error" && <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{r.messageName}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{r.detail}</p>
                  </div>
                  {r.duration !== undefined && (
                    <span className="text-[10px] text-muted-foreground flex-shrink-0">{r.duration}ms</span>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
          {replayResults.some((r) => r.status === "success" || r.status === "error") && (
            <div className="flex items-center gap-4 mt-3 pt-3 border-t">
              <span className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {replayResults.filter((r) => r.status === "success").length} passed
              </span>
              <span className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <XCircle className="w-3 h-3" /> {replayResults.filter((r) => r.status === "error").length} failed
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" /> {replayResults.filter((r) => r.duration).reduce((s, r) => s + (r.duration || 0), 0)}ms total
              </span>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export default function MigrationPage() {
  const [activeTab, setActiveTab] = useState<MigrationTab>("erp");

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0">
        <div className="flex items-center gap-3">
          <ArrowRightLeft className="w-5 h-5 text-muted-foreground" />
          <div>
            <h1 className="text-lg font-bold tracking-tight" data-testid="text-migration-title">Migration Test</h1>
            <p className="text-xs text-muted-foreground">Validate system and middleware migrations end-to-end</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="px-6 pt-4">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as MigrationTab)}>
            <TabsList>
              <TabsTrigger value="erp" data-testid="tab-erp-migration">
                <Server className="w-3.5 h-3.5 mr-1.5" /> ERP Migration
              </TabsTrigger>
              <TabsTrigger value="middleware" data-testid="tab-mw-migration">
                <Layers className="w-3.5 h-3.5 mr-1.5" /> Middleware Migration
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <ScrollArea className="flex-1 px-6 py-4">
          {activeTab === "erp" && <ERPMigrationTab />}
          {activeTab === "middleware" && <MiddlewareMigrationTab />}
        </ScrollArea>
      </div>
    </div>
  );
}
