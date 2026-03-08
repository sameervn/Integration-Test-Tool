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
  Save,
  Trash2,
} from "lucide-react";
import type { MiddlewareDefinition } from "@/lib/systems-data";

export interface MiddlewareConnectionConfig {
  id: string;
  middlewareId: string;
  name: string;
  managementUrl: string;
  runtimeUrl: string;
  authType: "none" | "basic" | "bearer" | "api-key" | "oauth-client";
  authValue: string;
  authUser?: string;
  clientId?: string;
  clientSecret?: string;
  tokenUrl?: string;
  environment: string;
  customProperties: Record<string, string>;
}

interface MiddlewareConnectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  middleware: MiddlewareDefinition;
  onConnected: (config: MiddlewareConnectionConfig) => void;
}

const MW_STORAGE_KEY = "middleware-connections";

function loadSavedMwConnections(): MiddlewareConnectionConfig[] {
  try {
    return JSON.parse(localStorage.getItem(MW_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveMwConnections(configs: MiddlewareConnectionConfig[]) {
  localStorage.setItem(MW_STORAGE_KEY, JSON.stringify(configs));
}

const mwEnvironments: Record<string, string[]> = {
  mulesoft: ["CloudHub", "CloudHub 2.0", "Runtime Fabric", "On-Premise"],
  "dell-boomi": ["Cloud", "Atom", "Molecule", "Cloud (Private)"],
  "sap-cpi": ["Neo", "Cloud Foundry", "Edge Integration Cell"],
  "ibm-iib": ["On-Premise", "Cloud Pak", "ACE as a Service"],
  "azure-is": ["Azure Cloud", "Hybrid (On-Premise Gateway)", "Azure Stack"],
  ws02: ["Cloud", "On-Premise", "Micro Integrator", "Choreo"],
};

const mwPropertyHints: Record<string, { key: string; placeholder: string }[]> = {
  mulesoft: [
    { key: "orgId", placeholder: "Anypoint Organization ID" },
    { key: "envId", placeholder: "Environment ID" },
  ],
  "dell-boomi": [
    { key: "accountId", placeholder: "Boomi Account ID" },
    { key: "atomId", placeholder: "Atom/Molecule ID" },
  ],
  "sap-cpi": [
    { key: "tenantUrl", placeholder: "CPI Tenant URL" },
    { key: "packageId", placeholder: "Integration Package ID" },
  ],
  "ibm-iib": [
    { key: "nodeName", placeholder: "Integration Node Name" },
    { key: "serverName", placeholder: "Integration Server Name" },
  ],
  "azure-is": [
    { key: "subscriptionId", placeholder: "Azure Subscription ID" },
    { key: "resourceGroup", placeholder: "Resource Group Name" },
  ],
  ws02: [
    { key: "tenantDomain", placeholder: "WSO2 Tenant Domain" },
    { key: "apiVersion", placeholder: "API Version" },
  ],
};

export default function MiddlewareConnectDialog({
  open,
  onOpenChange,
  middleware,
  onConnected,
}: MiddlewareConnectDialogProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("configure");
  const [connectionName, setConnectionName] = useState("");
  const [managementUrl, setManagementUrl] = useState("");
  const [runtimeUrl, setRuntimeUrl] = useState("");
  const [authType, setAuthType] = useState<MiddlewareConnectionConfig["authType"]>("none");
  const [authValue, setAuthValue] = useState("");
  const [authUser, setAuthUser] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [tokenUrl, setTokenUrl] = useState("");
  const [environment, setEnvironment] = useState("");
  const [customProps, setCustomProps] = useState<Record<string, string>>({});
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [savedConnections, setSavedConnections] = useState<MiddlewareConnectionConfig[]>([]);

  const envOptions = mwEnvironments[middleware.id] || ["Default"];
  const propHints = mwPropertyHints[middleware.id] || [];

  useEffect(() => {
    setSavedConnections(loadSavedMwConnections().filter((c) => c.middlewareId === middleware.id));
    setConnectionName("");
    setManagementUrl("");
    setRuntimeUrl("");
    setAuthType("none");
    setAuthValue("");
    setAuthUser("");
    setClientId("");
    setClientSecret("");
    setTokenUrl("");
    setEnvironment("");
    setCustomProps({});
    setTestResult(null);
    setActiveTab("configure");
  }, [middleware.id]);

  const buildHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { "Content-Type": "application/json", "Accept": "application/json" };
    if (authType === "bearer" && authValue) h["Authorization"] = `Bearer ${authValue}`;
    else if (authType === "basic" && authUser && authValue) h["Authorization"] = `Basic ${btoa(`${authUser}:${authValue}`)}`;
    else if (authType === "api-key" && authValue) h["X-API-Key"] = authValue;
    return h;
  }, [authType, authValue, authUser]);

  const handleTest = useCallback(async () => {
    const url = managementUrl.trim() || runtimeUrl.trim();
    if (!url) {
      toast({ title: "URL required", description: "Enter a management or runtime URL to test.", variant: "destructive" });
      return;
    }
    setIsTesting(true);
    setTestResult(null);
    try {
      const resp = await fetch("/api/proxy/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, method: "GET", headers: buildHeaders(), timeout: 10000 }),
      });
      const data = await resp.json();
      setTestResult(data.success
        ? { success: true, message: `Connected — ${data.status} ${data.statusText} (${data.elapsed}ms)` }
        : { success: false, message: data.error || `HTTP ${data.status} ${data.statusText}` }
      );
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || "Connection failed" });
    }
    setIsTesting(false);
  }, [managementUrl, runtimeUrl, buildHeaders, toast]);

  const handleSave = useCallback(() => {
    if (!connectionName.trim() || (!managementUrl.trim() && !runtimeUrl.trim())) {
      toast({ title: "Missing info", description: "Provide a name and at least one URL.", variant: "destructive" });
      return;
    }
    const config: MiddlewareConnectionConfig = {
      id: `mw-conn-${Date.now()}`,
      middlewareId: middleware.id,
      name: connectionName.trim(),
      managementUrl: managementUrl.trim(),
      runtimeUrl: runtimeUrl.trim(),
      authType,
      authValue,
      authUser,
      clientId: clientId || undefined,
      clientSecret: clientSecret || undefined,
      tokenUrl: tokenUrl || undefined,
      environment,
      customProperties: customProps,
    };
    const all = loadSavedMwConnections().filter((c) => c.middlewareId !== middleware.id || c.name !== connectionName.trim());
    all.push(config);
    saveMwConnections(all);
    setSavedConnections(all.filter((c) => c.middlewareId === middleware.id));
    toast({ title: "Saved", description: `Connection "${connectionName}" saved.` });
  }, [connectionName, managementUrl, runtimeUrl, authType, authValue, authUser, clientId, clientSecret, tokenUrl, environment, customProps, middleware.id, toast]);

  const handleConnect = useCallback(() => {
    const config: MiddlewareConnectionConfig = {
      id: `mw-conn-${Date.now()}`,
      middlewareId: middleware.id,
      name: connectionName.trim() || middleware.name,
      managementUrl: managementUrl.trim(),
      runtimeUrl: runtimeUrl.trim(),
      authType,
      authValue,
      authUser,
      clientId: clientId || undefined,
      clientSecret: clientSecret || undefined,
      tokenUrl: tokenUrl || undefined,
      environment,
      customProperties: customProps,
    };
    onConnected(config);
    onOpenChange(false);
    toast({ title: "Middleware connected", description: `Connected to ${middleware.name}${environment ? ` (${environment})` : ""}.` });
  }, [connectionName, managementUrl, runtimeUrl, authType, authValue, authUser, clientId, clientSecret, tokenUrl, environment, customProps, middleware, onConnected, onOpenChange, toast]);

  const handleLoadConnection = useCallback((config: MiddlewareConnectionConfig) => {
    setConnectionName(config.name);
    setManagementUrl(config.managementUrl);
    setRuntimeUrl(config.runtimeUrl);
    setAuthType(config.authType);
    setAuthValue(config.authValue);
    setAuthUser(config.authUser || "");
    setClientId(config.clientId || "");
    setClientSecret(config.clientSecret || "");
    setTokenUrl(config.tokenUrl || "");
    setEnvironment(config.environment);
    setCustomProps(config.customProperties || {});
    setTestResult(null);
    setActiveTab("configure");
  }, []);

  const handleDelete = useCallback((id: string) => {
    const all = loadSavedMwConnections().filter((c) => c.id !== id);
    saveMwConnections(all);
    setSavedConnections(all.filter((c) => c.middlewareId === middleware.id));
    toast({ title: "Deleted" });
  }, [middleware.id, toast]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plug className="w-5 h-5 text-primary" />
            Connect to {middleware.name}
          </DialogTitle>
          <DialogDescription>
            Configure {middleware.name} connection properties for integration testing
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
          <TabsList className="w-full">
            <TabsTrigger value="configure" className="flex-1" data-testid="mw-tab-configure">Configure</TabsTrigger>
            <TabsTrigger value="saved" className="flex-1" data-testid="mw-tab-saved">Saved ({savedConnections.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="configure" className="flex-1 overflow-auto space-y-4 mt-4">
            <div className="space-y-1.5">
              <Label>Connection Name</Label>
              <Input
                placeholder={`e.g., ${middleware.name} Dev`}
                value={connectionName}
                onChange={(e) => setConnectionName(e.target.value)}
                data-testid="mw-input-name"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Management URL</Label>
                <Input
                  placeholder="https://management.example.com"
                  value={managementUrl}
                  onChange={(e) => setManagementUrl(e.target.value)}
                  data-testid="mw-input-mgmt-url"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Runtime URL</Label>
                <Input
                  placeholder="https://runtime.example.com"
                  value={runtimeUrl}
                  onChange={(e) => setRuntimeUrl(e.target.value)}
                  data-testid="mw-input-runtime-url"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Environment</Label>
              <Select value={environment} onValueChange={setEnvironment}>
                <SelectTrigger data-testid="mw-select-env">
                  <SelectValue placeholder="Select environment..." />
                </SelectTrigger>
                <SelectContent>
                  {envOptions.map((env) => (
                    <SelectItem key={env} value={env}>{env}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Authentication</Label>
              <Select value={authType} onValueChange={(v: MiddlewareConnectionConfig["authType"]) => setAuthType(v)}>
                <SelectTrigger data-testid="mw-select-auth">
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
                <Input type="password" placeholder="Bearer token..." value={authValue} onChange={(e) => setAuthValue(e.target.value)} data-testid="mw-input-token" />
              )}
              {authType === "basic" && (
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Username" value={authUser} onChange={(e) => setAuthUser(e.target.value)} data-testid="mw-input-user" />
                  <Input type="password" placeholder="Password" value={authValue} onChange={(e) => setAuthValue(e.target.value)} data-testid="mw-input-pass" />
                </div>
              )}
              {authType === "api-key" && (
                <Input type="password" placeholder="API key..." value={authValue} onChange={(e) => setAuthValue(e.target.value)} data-testid="mw-input-apikey" />
              )}
              {authType === "oauth-client" && (
                <div className="space-y-2">
                  <Input placeholder="Client ID" value={clientId} onChange={(e) => setClientId(e.target.value)} data-testid="mw-input-client-id" />
                  <Input type="password" placeholder="Client Secret" value={clientSecret} onChange={(e) => setClientSecret(e.target.value)} data-testid="mw-input-client-secret" />
                  <Input placeholder="Token URL" value={tokenUrl} onChange={(e) => setTokenUrl(e.target.value)} data-testid="mw-input-token-url" />
                </div>
              )}
            </div>

            {propHints.length > 0 && (
              <div className="space-y-1.5">
                <Label>{middleware.name} Properties</Label>
                <div className="space-y-2">
                  {propHints.map((hint) => (
                    <div key={hint.key} className="grid grid-cols-[120px_1fr] gap-2 items-center">
                      <span className="text-xs font-mono text-muted-foreground">{hint.key}</span>
                      <Input
                        placeholder={hint.placeholder}
                        value={customProps[hint.key] || ""}
                        onChange={(e) => setCustomProps((prev) => ({ ...prev, [hint.key]: e.target.value }))}
                        data-testid={`mw-prop-${hint.key}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {testResult && (
              <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-md ${
                testResult.success ? "bg-green-500/10 text-green-700 dark:text-green-400" : "bg-destructive/10 text-destructive"
              }`} data-testid="mw-test-result">
                {testResult.success ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <XCircle className="w-4 h-4 flex-shrink-0" />}
                {testResult.message}
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={handleTest} disabled={isTesting || (!managementUrl.trim() && !runtimeUrl.trim())} data-testid="mw-button-test">
                {isTesting ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Plug className="w-4 h-4 mr-1.5" />}
                Test Connection
              </Button>
              <Button size="sm" onClick={handleConnect} disabled={!managementUrl.trim() && !runtimeUrl.trim()} data-testid="mw-button-connect">
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                Connect
              </Button>
              <Button variant="secondary" size="sm" onClick={handleSave} disabled={!connectionName.trim() || (!managementUrl.trim() && !runtimeUrl.trim())} data-testid="mw-button-save">
                <Save className="w-4 h-4 mr-1.5" />
                Save
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="saved" className="flex-1 overflow-auto mt-4">
            {savedConnections.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No saved connections for {middleware.name}
              </div>
            ) : (
              <div className="space-y-2">
                {savedConnections.map((conn) => (
                  <div key={conn.id} className="border rounded-lg px-4 py-3 flex items-center justify-between gap-3" data-testid={`mw-saved-${conn.id}`}>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{conn.name}</p>
                      <p className="text-xs text-muted-foreground font-mono truncate">
                        {conn.managementUrl || conn.runtimeUrl}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        {conn.environment && <Badge variant="secondary" className="text-[10px]">{conn.environment}</Badge>}
                        <Badge variant="secondary" className="text-[10px]">{conn.authType === "none" ? "No Auth" : conn.authType}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button variant="secondary" size="sm" onClick={() => handleLoadConnection(conn)} data-testid={`mw-use-${conn.id}`}>Use</Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(conn.id)} data-testid={`mw-del-${conn.id}`}>
                        <Trash2 className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
