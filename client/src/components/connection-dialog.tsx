import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Plug,
  Download,
  Save,
  Trash2,
} from "lucide-react";
import type { SystemDefinition } from "@/lib/systems-data";

export interface ConnectionConfig {
  id: string;
  systemId: string;
  name: string;
  url: string;
  method: string;
  headers: Record<string, string>;
  authType: "none" | "basic" | "bearer" | "api-key" | "oauth-client";
  authValue: string;
  authUser?: string;
  clientId?: string;
  clientSecret?: string;
  tokenUrl?: string;
  body?: string;
}

interface ConnectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  system: SystemDefinition;
  onDataLoaded: (payload: string, connectionName: string) => void;
}

const STORAGE_KEY = "simulation-connections";

function loadSavedConnections(): ConnectionConfig[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveConnections(configs: ConnectionConfig[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
}

export default function ConnectionDialog({ open, onOpenChange, system, onDataLoaded }: ConnectionDialogProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("configure");
  const [url, setUrl] = useState("");
  const [method, setMethod] = useState("GET");
  const [authType, setAuthType] = useState<ConnectionConfig["authType"]>("none");
  const [authValue, setAuthValue] = useState("");
  const [authUser, setAuthUser] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [tokenUrl, setTokenUrl] = useState("");
  const [headersText, setHeadersText] = useState("");
  const [requestBody, setRequestBody] = useState("");
  const [connectionName, setConnectionName] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [loadedData, setLoadedData] = useState<string | null>(null);
  const [savedConnections, setSavedConnections] = useState<ConnectionConfig[]>(() =>
    loadSavedConnections().filter((c) => c.systemId === system.id)
  );

  useEffect(() => {
    setSavedConnections(loadSavedConnections().filter((c) => c.systemId === system.id));
    setUrl("");
    setConnectionName("");
    setAuthType("none");
    setAuthValue("");
    setAuthUser("");
    setClientId("");
    setClientSecret("");
    setTokenUrl("");
    setHeadersText("");
    setRequestBody("");
    setTestResult(null);
    setLoadedData(null);
    setActiveTab("configure");
  }, [system.id]);

  const parseHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (!headersText.trim()) return headers;
    for (const line of headersText.split("\n")) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        headers[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    }
    return headers;
  }, [headersText]);

  const fetchOAuthToken = useCallback(async (): Promise<string> => {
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
    throw new Error("No access_token in response");
  }, [tokenUrl, clientId, clientSecret]);

  const buildHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const h = parseHeaders();
    if (authType === "bearer" && authValue) {
      h["Authorization"] = `Bearer ${authValue}`;
    } else if (authType === "basic" && authUser && authValue) {
      h["Authorization"] = `Basic ${btoa(`${authUser}:${authValue}`)}`;
    } else if (authType === "api-key" && authValue) {
      h["X-API-Key"] = authValue;
    } else if (authType === "oauth-client" && clientId && clientSecret && tokenUrl) {
      const token = await fetchOAuthToken();
      h["Authorization"] = `Bearer ${token}`;
    }
    if (!h["Content-Type"]) {
      h["Content-Type"] = system.payloadFormat === "xml" ? "application/xml" : "application/json";
    }
    if (!h["Accept"]) {
      h["Accept"] = system.payloadFormat === "xml" ? "application/xml, text/xml" : "application/json";
    }
    return h;
  }, [parseHeaders, authType, authValue, authUser, clientId, clientSecret, tokenUrl, fetchOAuthToken, system.payloadFormat]);

  const handleTestConnection = useCallback(async () => {
    if (!url.trim()) {
      toast({ title: "URL required", description: "Enter an endpoint URL to test.", variant: "destructive" });
      return;
    }
    setIsTesting(true);
    setTestResult(null);
    try {
      const hdrs = await buildHeaders();
      const resp = await fetch("/api/proxy/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          method,
          headers: hdrs,
          timeout: 10000,
        }),
      });
      const data = await resp.json();
      if (data.success) {
        setTestResult({ success: true, message: `Connected — ${data.status} ${data.statusText} (${data.elapsed}ms)` });
      } else {
        setTestResult({ success: false, message: data.error || `HTTP ${data.status} ${data.statusText}` });
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || "Connection failed" });
    }
    setIsTesting(false);
  }, [url, method, buildHeaders, toast]);

  const handleLoadData = useCallback(async () => {
    if (!url.trim()) {
      toast({ title: "URL required", description: "Enter an endpoint URL.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    setLoadedData(null);
    try {
      const hdrs = await buildHeaders();
      const resp = await fetch("/api/proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          method,
          headers: hdrs,
          body: requestBody || undefined,
          timeout: 15000,
        }),
      });
      const data = await resp.json();
      if (data.error) {
        toast({ title: "Load failed", description: data.error, variant: "destructive" });
        setIsLoading(false);
        return;
      }

      let formatted = data.body || "";
      if (data.contentType?.includes("json")) {
        try {
          formatted = JSON.stringify(JSON.parse(formatted), null, 2);
        } catch { /* keep raw */ }
      }

      setLoadedData(formatted);
      setActiveTab("preview");
      toast({ title: "Data loaded", description: `Received ${data.status} ${data.statusText} (${data.elapsed}ms)` });
    } catch (err: any) {
      toast({ title: "Load failed", description: err.message || "Request failed", variant: "destructive" });
    }
    setIsLoading(false);
  }, [url, method, buildHeaders, requestBody, toast]);

  const handleUsePayload = useCallback(() => {
    if (!loadedData) return;
    onDataLoaded(loadedData, connectionName || url);
    onOpenChange(false);
    toast({ title: "Payload loaded", description: "Data from system loaded as simulation payload." });
  }, [loadedData, connectionName, url, onDataLoaded, onOpenChange, toast]);

  const handleSaveConnection = useCallback(() => {
    if (!connectionName.trim() || !url.trim()) {
      toast({ title: "Missing info", description: "Provide a name and URL to save.", variant: "destructive" });
      return;
    }
    const config: ConnectionConfig = {
      id: `conn-${Date.now()}`,
      systemId: system.id,
      name: connectionName.trim(),
      url: url.trim(),
      method,
      headers: parseHeaders(),
      authType,
      authValue,
      authUser,
      clientId: clientId || undefined,
      clientSecret: undefined,
      tokenUrl: tokenUrl || undefined,
      body: requestBody || undefined,
    };
    const all = loadSavedConnections().filter((c) => c.systemId !== system.id || c.name !== connectionName.trim());
    all.push(config);
    saveConnections(all);
    setSavedConnections(all.filter((c) => c.systemId === system.id));
    toast({ title: "Saved", description: `Connection "${connectionName}" saved.` });
  }, [connectionName, url, method, parseHeaders, authType, authValue, authUser, clientId, clientSecret, tokenUrl, requestBody, system.id, toast]);

  const handleLoadConnection = useCallback((config: ConnectionConfig) => {
    setConnectionName(config.name);
    setUrl(config.url);
    setMethod(config.method);
    setAuthType(config.authType);
    setAuthValue(config.authValue);
    setAuthUser(config.authUser || "");
    setClientId(config.clientId || "");
    setClientSecret(config.clientSecret || "");
    setTokenUrl(config.tokenUrl || "");
    const headerLines = Object.entries(config.headers).map(([k, v]) => `${k}: ${v}`).join("\n");
    setHeadersText(headerLines);
    setRequestBody(config.body || "");
    setTestResult(null);
    setLoadedData(null);
    setActiveTab("configure");
  }, []);

  const handleDeleteConnection = useCallback((id: string) => {
    const all = loadSavedConnections().filter((c) => c.id !== id);
    saveConnections(all);
    setSavedConnections(all.filter((c) => c.systemId === system.id));
    toast({ title: "Deleted", description: "Connection removed." });
  }, [system.id, toast]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plug className="w-5 h-5 text-primary" />
            Connect to {system.name}
          </DialogTitle>
          <DialogDescription>
            Configure connection to load live data from {system.name} for simulation
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
          <TabsList className="w-full">
            <TabsTrigger value="configure" className="flex-1" data-testid="tab-configure">Configure</TabsTrigger>
            <TabsTrigger value="saved" className="flex-1" data-testid="tab-saved">
              Saved ({savedConnections.length})
            </TabsTrigger>
            <TabsTrigger value="preview" className="flex-1" disabled={!loadedData} data-testid="tab-preview">
              Preview
            </TabsTrigger>
          </TabsList>

          <TabsContent value="configure" className="flex-1 overflow-auto space-y-4 mt-4">
            <div className="space-y-1.5">
              <Label>Connection Name</Label>
              <Input
                placeholder="e.g., SAP Dev Server"
                value={connectionName}
                onChange={(e) => setConnectionName(e.target.value)}
                data-testid="input-connection-name"
              />
            </div>

            <div className="grid grid-cols-[auto_1fr] gap-2">
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger className="w-28" data-testid="select-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GET">GET</SelectItem>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PUT">PUT</SelectItem>
                  <SelectItem value="PATCH">PATCH</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder="https://api.example.com/endpoint"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                data-testid="input-url"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Authentication</Label>
              <Select value={authType} onValueChange={(v: ConnectionConfig["authType"]) => setAuthType(v)}>
                <SelectTrigger data-testid="select-auth-type">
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

              {authType === "bearer" && (
                <Input
                  type="password"
                  placeholder="Enter bearer token..."
                  value={authValue}
                  onChange={(e) => setAuthValue(e.target.value)}
                  data-testid="input-auth-token"
                />
              )}
              {authType === "basic" && (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Username"
                    value={authUser}
                    onChange={(e) => setAuthUser(e.target.value)}
                    data-testid="input-auth-user"
                  />
                  <Input
                    type="password"
                    placeholder="Password"
                    value={authValue}
                    onChange={(e) => setAuthValue(e.target.value)}
                    data-testid="input-auth-password"
                  />
                </div>
              )}
              {authType === "api-key" && (
                <Input
                  type="password"
                  placeholder="Enter API key..."
                  value={authValue}
                  onChange={(e) => setAuthValue(e.target.value)}
                  data-testid="input-auth-apikey"
                />
              )}
              {authType === "oauth-client" && (
                <div className="space-y-1.5">
                  <Input
                    placeholder="Token URL (e.g., https://auth.example.com/oauth/token)"
                    value={tokenUrl}
                    onChange={(e) => setTokenUrl(e.target.value)}
                    data-testid="input-auth-token-url"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Client ID"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      data-testid="input-auth-client-id"
                    />
                    <Input
                      type="password"
                      placeholder="Client Secret"
                      value={clientSecret}
                      onChange={(e) => setClientSecret(e.target.value)}
                      data-testid="input-auth-client-secret"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Token will be fetched automatically before each request</p>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Custom Headers <span className="text-muted-foreground text-xs">(one per line, Key: Value)</span></Label>
              <Textarea
                placeholder={"X-Custom-Header: value\nAnother-Header: value"}
                value={headersText}
                onChange={(e) => setHeadersText(e.target.value)}
                rows={3}
                className="font-mono text-sm"
                data-testid="input-headers"
              />
            </div>

            {(method === "POST" || method === "PUT" || method === "PATCH") && (
              <div className="space-y-1.5">
                <Label>Request Body</Label>
                <Textarea
                  placeholder={system.payloadFormat === "xml" ? "<request>...</request>" : '{"key": "value"}'}
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  rows={4}
                  className="font-mono text-sm"
                  data-testid="input-request-body"
                />
              </div>
            )}

            {testResult && (
              <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-md ${
                testResult.success ? "bg-green-500/10 text-green-700 dark:text-green-400" : "bg-destructive/10 text-destructive"
              }`} data-testid="text-test-result">
                {testResult.success ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <XCircle className="w-4 h-4 flex-shrink-0" />}
                {testResult.message}
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleTestConnection}
                disabled={isTesting || !url.trim()}
                data-testid="button-test-connection"
              >
                {isTesting ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Plug className="w-4 h-4 mr-1.5" />}
                Test Connection
              </Button>
              <Button
                size="sm"
                onClick={handleLoadData}
                disabled={isLoading || !url.trim()}
                data-testid="button-load-data"
              >
                {isLoading ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Download className="w-4 h-4 mr-1.5" />}
                Load Data
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSaveConnection}
                disabled={!connectionName.trim() || !url.trim()}
                data-testid="button-save-connection"
              >
                <Save className="w-4 h-4 mr-1.5" />
                Save
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="saved" className="flex-1 overflow-auto mt-4">
            {savedConnections.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No saved connections for {system.name}
              </div>
            ) : (
              <div className="space-y-2">
                {savedConnections.map((conn) => (
                  <div
                    key={conn.id}
                    className="border rounded-lg px-4 py-3 flex items-center justify-between gap-3"
                    data-testid={`saved-connection-${conn.id}`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{conn.name}</p>
                      <p className="text-xs text-muted-foreground font-mono truncate">
                        {conn.method} {conn.url}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Badge variant="secondary" className="text-[10px]">{conn.authType === "none" ? "No Auth" : conn.authType}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleLoadConnection(conn)}
                        data-testid={`button-use-connection-${conn.id}`}
                      >
                        Use
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteConnection(conn.id)}
                        data-testid={`button-delete-connection-${conn.id}`}
                      >
                        <Trash2 className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="preview" className="flex-1 flex flex-col min-h-0 mt-4">
            {loadedData && (
              <>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Response Data</span>
                  <Badge variant="secondary" className="text-xs font-mono">
                    {loadedData.length.toLocaleString()} chars
                  </Badge>
                </div>
                <div className="flex-1 border rounded-md overflow-auto max-h-80 font-mono text-sm">
                  {loadedData.split("\n").map((line, idx) => (
                    <div key={idx} className="flex min-h-[1.5rem]">
                      <div className="w-10 flex-shrink-0 text-right pr-2 pl-1 select-none text-xs text-muted-foreground leading-6 bg-muted/30 border-r border-border/50">
                        {idx + 1}
                      </div>
                      <pre className="flex-1 px-3 leading-6 whitespace-pre-wrap break-all text-foreground">
                        {line || "\u00A0"}
                      </pre>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <Button onClick={handleUsePayload} data-testid="button-use-payload">
                    Use as Simulation Payload
                  </Button>
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
