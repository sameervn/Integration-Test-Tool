import { useState, useCallback, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch as ToggleSwitch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import {
  Settings2,
  Database,
  Brain,
  Github,
  TestTube2,
  Bell,
  ShieldAlert,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Link as LinkIcon,
  Mail,
  MessageSquare,
  Globe,
  Users,
  AlertTriangle,
  Info,
  Zap,
} from "lucide-react";
import { SiSlack } from "react-icons/si";
import {
  loadSettings,
  saveSettings,
  aiProviders,
  databaseTypes,
  testManagementPlatforms,
  alertEvents,
  type AppSettings,
  type NotificationChannel,
  type AlertRule,
} from "@/lib/settings-store";

type TabMode = "general" | "integrations" | "notifications" | "alerts";

export default function SettingsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabMode>("general");
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const handleSave = useCallback(() => {
    saveSettings(settings);
    toast({ title: "Settings saved", description: "Your configuration has been saved." });
  }, [settings, toast]);

  const updateGeneral = useCallback((path: string, value: any) => {
    setSettings((prev) => {
      const next = { ...prev, general: { ...prev.general } };
      if (path.startsWith("aiModel.")) {
        next.general.aiModel = { ...prev.general.aiModel, [path.split(".")[1]]: value };
      } else if (path.startsWith("database.")) {
        next.general.database = { ...prev.general.database, [path.split(".")[1]]: value };
      }
      return next;
    });
  }, []);

  const updateIntegrations = useCallback((path: string, value: any) => {
    setSettings((prev) => {
      const next = { ...prev, integrations: { ...prev.integrations } };
      if (path.startsWith("github.")) {
        next.integrations.github = { ...prev.integrations.github, [path.split(".")[1]]: value };
      } else if (path.startsWith("testManagement.")) {
        next.integrations.testManagement = { ...prev.integrations.testManagement, [path.split(".")[1]]: value };
      }
      return next;
    });
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="border-b bg-muted/20 px-4 py-2 flex items-center justify-between gap-2 flex-wrap">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabMode)}>
          <TabsList>
            <TabsTrigger value="general" data-testid="tab-general" className="gap-1.5">
              <Settings2 className="w-3.5 h-3.5" />
              General
            </TabsTrigger>
            <TabsTrigger value="integrations" data-testid="tab-integrations" className="gap-1.5">
              <LinkIcon className="w-3.5 h-3.5" />
              Integrations
            </TabsTrigger>
            <TabsTrigger value="notifications" data-testid="tab-notifications" className="gap-1.5">
              <Bell className="w-3.5 h-3.5" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="alerts" data-testid="tab-alerts" className="gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              Alerts
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <Button onClick={handleSave} data-testid="button-save-settings">
          <Save className="w-3.5 h-3.5 mr-1.5" />
          Save Settings
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6 max-w-3xl mx-auto">
          {activeTab === "general" && (
            <GeneralTab settings={settings} onUpdate={updateGeneral} toast={toast} />
          )}
          {activeTab === "integrations" && (
            <IntegrationsTab settings={settings} onUpdate={updateIntegrations} toast={toast} />
          )}
          {activeTab === "notifications" && (
            <NotificationsTab settings={settings} setSettings={setSettings} toast={toast} />
          )}
          {activeTab === "alerts" && (
            <AlertsTab settings={settings} setSettings={setSettings} toast={toast} />
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function SectionHeader({ title, description, icon: Icon }: { title: string; description: string; icon: typeof Settings2 }) {
  return (
    <div className="flex items-start gap-3 mb-4">
      <div className="p-2 rounded-md bg-muted/50 mt-0.5">
        <Icon className="w-5 h-5 text-muted-foreground" />
      </div>
      <div>
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function FieldRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <Label className="text-sm font-medium">{label}</Label>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0 w-64">{children}</div>
    </div>
  );
}

function GeneralTab({ settings, onUpdate, toast }: { settings: AppSettings; onUpdate: (path: string, value: any) => void; toast: any }) {
  const selectedProvider = aiProviders.find((p) => p.id === settings.general.aiModel.provider);

  return (
    <>
      <Card className="border border-border/80 p-5">
        <SectionHeader title="AI Model Configuration" description="Configure the backend AI model for intelligent test generation and payload analysis." icon={Brain} />
        <Separator className="mb-4" />
        <div className="space-y-1">
          <FieldRow label="AI Provider" description="Select the AI service provider">
            <Select value={settings.general.aiModel.provider} onValueChange={(v) => onUpdate("aiModel.provider", v)}>
              <SelectTrigger data-testid="select-ai-provider">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {aiProviders.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label="Model" description="Choose the specific model to use">
            <Select value={settings.general.aiModel.model} onValueChange={(v) => onUpdate("aiModel.model", v)}>
              <SelectTrigger data-testid="select-ai-model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(selectedProvider?.models || []).map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label="API Key" description="Your API key is stored securely">
            <div className="flex items-center gap-2">
              <Input
                type="password"
                placeholder="sk-..."
                className="flex-1"
                data-testid="input-api-key"
                onChange={(e) => onUpdate("aiModel.apiKeySet", e.target.value.trim().length > 0)}
              />
              {settings.general.aiModel.apiKeySet ? (
                <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400 flex-shrink-0">Set</Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] text-muted-foreground flex-shrink-0">Not Set</Badge>
              )}
            </div>
          </FieldRow>
        </div>
      </Card>

      <Card className="border border-border/80 p-5">
        <SectionHeader title="Backend Database" description="Configure the database for persisting test results, simulation history, and configurations." icon={Database} />
        <Separator className="mb-4" />
        <div className="space-y-1">
          <FieldRow label="Database Type">
            <Select value={settings.general.database.type} onValueChange={(v) => onUpdate("database.type", v)}>
              <SelectTrigger data-testid="select-db-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {databaseTypes.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label="Host">
            <Input
              value={settings.general.database.host}
              onChange={(e) => onUpdate("database.host", e.target.value)}
              placeholder="localhost"
              data-testid="input-db-host"
            />
          </FieldRow>
          <FieldRow label="Port">
            <Input
              value={settings.general.database.port}
              onChange={(e) => onUpdate("database.port", e.target.value)}
              placeholder="5432"
              data-testid="input-db-port"
            />
          </FieldRow>
          <FieldRow label="Database Name">
            <Input
              value={settings.general.database.name}
              onChange={(e) => onUpdate("database.name", e.target.value)}
              placeholder="integration_tests"
              data-testid="input-db-name"
            />
          </FieldRow>
          <div className="flex items-center justify-between pt-3">
            <div className="flex items-center gap-2">
              {settings.general.database.connected ? (
                <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                  <XCircle className="w-3 h-3 mr-1" /> Not Connected
                </Badge>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onUpdate("database.connected", true);
                toast({ title: "Connection test", description: "Database connection test initiated." });
              }}
              data-testid="button-test-db"
            >
              Test Connection
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}

function IntegrationsTab({ settings, onUpdate, toast }: { settings: AppSettings; onUpdate: (path: string, value: any) => void; toast: any }) {
  return (
    <>
      <Card className="border border-border/80 p-5">
        <SectionHeader title="GitHub Integration" description="Connect to GitHub for version control of test cases, design specs, and simulation configs." icon={Github} />
        <Separator className="mb-4" />
        <div className="space-y-1">
          <FieldRow label="Username / Organization">
            <Input
              value={settings.integrations.github.username}
              onChange={(e) => onUpdate("github.username", e.target.value)}
              placeholder="my-org"
              data-testid="input-gh-username"
            />
          </FieldRow>
          <FieldRow label="Repository">
            <Input
              value={settings.integrations.github.repository}
              onChange={(e) => onUpdate("github.repository", e.target.value)}
              placeholder="integration-tests"
              data-testid="input-gh-repo"
            />
          </FieldRow>
          <FieldRow label="Branch">
            <Input
              value={settings.integrations.github.branch}
              onChange={(e) => onUpdate("github.branch", e.target.value)}
              placeholder="main"
              data-testid="input-gh-branch"
            />
          </FieldRow>
          <div className="flex items-center justify-between pt-3">
            <div className="flex items-center gap-2">
              {settings.integrations.github.connected ? (
                <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                  <XCircle className="w-3 h-3 mr-1" /> Not Connected
                </Badge>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onUpdate("github.connected", true);
                toast({ title: "GitHub", description: "GitHub connection initiated. Authorize via OAuth to complete." });
              }}
              data-testid="button-connect-gh"
            >
              <Github className="w-3.5 h-3.5 mr-1.5" />
              Connect
            </Button>
          </div>
        </div>
      </Card>

      <Card className="border border-border/80 p-5">
        <SectionHeader title="Test Cycle Management" description="Connect to your test management platform to sync test cases and execution results." icon={TestTube2} />
        <Separator className="mb-4" />
        <div className="space-y-1">
          <FieldRow label="Platform" description="Select your test management system">
            <Select value={settings.integrations.testManagement.platform} onValueChange={(v) => onUpdate("testManagement.platform", v)}>
              <SelectTrigger data-testid="select-tm-platform">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {testManagementPlatforms.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldRow>
          {settings.integrations.testManagement.platform !== "none" && (
            <>
              <FieldRow label="Server URL" description="Base URL of your test management instance">
                <Input
                  value={settings.integrations.testManagement.url}
                  onChange={(e) => onUpdate("testManagement.url", e.target.value)}
                  placeholder="https://alm.company.com"
                  data-testid="input-tm-url"
                />
              </FieldRow>
              <FieldRow label="Project / Domain ID">
                <Input
                  value={settings.integrations.testManagement.projectId}
                  onChange={(e) => onUpdate("testManagement.projectId", e.target.value)}
                  placeholder="PRJ-001"
                  data-testid="input-tm-project"
                />
              </FieldRow>
              <div className="flex items-center justify-between pt-3">
                <div className="flex items-center gap-2">
                  {settings.integrations.testManagement.connected ? (
                    <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400">
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] text-muted-foreground">
                      <XCircle className="w-3 h-3 mr-1" /> Not Connected
                    </Badge>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onUpdate("testManagement.connected", true);
                    toast({ title: "Test Management", description: `Connecting to ${testManagementPlatforms.find((p) => p.id === settings.integrations.testManagement.platform)?.name}...` });
                  }}
                  data-testid="button-connect-tm"
                >
                  <LinkIcon className="w-3.5 h-3.5 mr-1.5" />
                  Connect
                </Button>
              </div>
            </>
          )}
        </div>
      </Card>
    </>
  );
}

function NotificationsTab({ settings, setSettings, toast }: { settings: AppSettings; setSettings: (fn: (prev: AppSettings) => AppSettings) => void; toast: any }) {
  const [newType, setNewType] = useState<"email" | "slack" | "webhook" | "teams">("email");
  const [newName, setNewName] = useState("");
  const [newDest, setNewDest] = useState("");

  const channelIcons: Record<string, typeof Mail> = {
    email: Mail,
    slack: MessageSquare,
    webhook: Globe,
    teams: Users,
  };

  const handleAddChannel = useCallback(() => {
    if (!newName.trim() || !newDest.trim()) {
      toast({ title: "Missing fields", description: "Please fill in both name and destination.", variant: "destructive" });
      return;
    }
    const channel: NotificationChannel = {
      id: `ch-${Date.now()}`,
      type: newType,
      name: newName.trim(),
      destination: newDest.trim(),
      enabled: true,
    };
    setSettings((prev) => ({
      ...prev,
      notifications: {
        channels: [...prev.notifications.channels, channel],
      },
    }));
    setNewName("");
    setNewDest("");
    toast({ title: "Channel added", description: `${channel.name} has been added.` });
  }, [newType, newName, newDest, setSettings, toast]);

  const removeChannel = useCallback((id: string) => {
    setSettings((prev) => ({
      ...prev,
      notifications: {
        channels: prev.notifications.channels.filter((c) => c.id !== id),
      },
      alerts: {
        ...prev.alerts,
        rules: prev.alerts.rules.map((r) => ({
          ...r,
          channels: r.channels.filter((c) => c !== id),
        })),
      },
    }));
  }, [setSettings]);

  const toggleChannel = useCallback((id: string) => {
    setSettings((prev) => ({
      ...prev,
      notifications: {
        channels: prev.notifications.channels.map((c) =>
          c.id === id ? { ...c, enabled: !c.enabled } : c
        ),
      },
    }));
  }, [setSettings]);

  return (
    <>
      <Card className="border border-border/80 p-5">
        <SectionHeader title="Notification Channels" description="Configure where alerts and notifications are sent. Add email, Slack, Microsoft Teams, or webhook endpoints." icon={Bell} />
        <Separator className="mb-4" />

        <div className="space-y-4">
          <div className="p-4 rounded-md border border-dashed border-border bg-muted/10">
            <p className="text-sm font-medium mb-3">Add Notification Channel</p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Select value={newType} onValueChange={(v) => setNewType(v as any)}>
                <SelectTrigger data-testid="select-channel-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="slack">Slack</SelectItem>
                  <SelectItem value="teams">Microsoft Teams</SelectItem>
                  <SelectItem value="webhook">Webhook</SelectItem>
                </SelectContent>
              </Select>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Channel name"
                data-testid="input-channel-name"
              />
              <Input
                value={newDest}
                onChange={(e) => setNewDest(e.target.value)}
                placeholder={newType === "email" ? "team@company.com" : newType === "slack" ? "#channel or webhook URL" : newType === "teams" ? "Webhook URL" : "https://..."}
                data-testid="input-channel-dest"
              />
              <Button onClick={handleAddChannel} data-testid="button-add-channel">
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add
              </Button>
            </div>
          </div>

          {settings.notifications.channels.length > 0 ? (
            <div className="space-y-2">
              {settings.notifications.channels.map((ch) => {
                const Icon = channelIcons[ch.type] || Globe;
                return (
                  <Card key={ch.id} className="px-4 py-3 flex items-center justify-between gap-3" data-testid={`channel-${ch.id}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{ch.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{ch.destination}</p>
                      </div>
                      <Badge variant="outline" className="text-[10px] flex-shrink-0">{ch.type}</Badge>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <ToggleSwitch
                        checked={ch.enabled}
                        onCheckedChange={() => toggleChannel(ch.id)}
                        data-testid={`toggle-channel-${ch.id}`}
                      />
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={() => removeChannel(ch.id)} data-testid={`button-remove-channel-${ch.id}`}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Remove channel</TooltipContent>
                      </Tooltip>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">No notification channels configured. Add one above to receive alerts.</p>
          )}
        </div>
      </Card>
    </>
  );
}

function AlertsTab({ settings, setSettings, toast }: { settings: AppSettings; setSettings: (fn: (prev: AppSettings) => AppSettings) => void; toast: any }) {
  const severityColors: Record<string, string> = {
    info: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
    warning: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    critical: "bg-red-500/10 text-red-700 dark:text-red-300",
  };

  const severityIcons: Record<string, typeof Info> = {
    info: Info,
    warning: AlertTriangle,
    critical: ShieldAlert,
  };

  const toggleGlobal = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      alerts: { ...prev.alerts, globalEnabled: !prev.alerts.globalEnabled },
    }));
  }, [setSettings]);

  const toggleRule = useCallback((id: string) => {
    setSettings((prev) => ({
      ...prev,
      alerts: {
        ...prev.alerts,
        rules: prev.alerts.rules.map((r) =>
          r.id === id ? { ...r, enabled: !r.enabled } : r
        ),
      },
    }));
  }, [setSettings]);

  const updateRuleSeverity = useCallback((id: string, severity: string) => {
    setSettings((prev) => ({
      ...prev,
      alerts: {
        ...prev.alerts,
        rules: prev.alerts.rules.map((r) =>
          r.id === id ? { ...r, severity: severity as any } : r
        ),
      },
    }));
  }, [setSettings]);

  const toggleRuleChannel = useCallback((ruleId: string, channelId: string) => {
    setSettings((prev) => ({
      ...prev,
      alerts: {
        ...prev.alerts,
        rules: prev.alerts.rules.map((r) => {
          if (r.id !== ruleId) return r;
          const has = r.channels.includes(channelId);
          return { ...r, channels: has ? r.channels.filter((c) => c !== channelId) : [...r.channels, channelId] };
        }),
      },
    }));
  }, [setSettings]);

  const addRule = useCallback(() => {
    const rule: AlertRule = {
      id: `alert-${Date.now()}`,
      name: "New Alert Rule",
      event: alertEvents[0].id,
      severity: "warning",
      channels: [],
      enabled: true,
    };
    setSettings((prev) => ({
      ...prev,
      alerts: { ...prev.alerts, rules: [...prev.alerts.rules, rule] },
    }));
    toast({ title: "Rule added", description: "New alert rule created. Configure it below." });
  }, [setSettings, toast]);

  const removeRule = useCallback((id: string) => {
    setSettings((prev) => ({
      ...prev,
      alerts: { ...prev.alerts, rules: prev.alerts.rules.filter((r) => r.id !== id) },
    }));
  }, [setSettings]);

  const updateRuleName = useCallback((id: string, name: string) => {
    setSettings((prev) => ({
      ...prev,
      alerts: {
        ...prev.alerts,
        rules: prev.alerts.rules.map((r) =>
          r.id === id ? { ...r, name } : r
        ),
      },
    }));
  }, [setSettings]);

  const updateRuleEvent = useCallback((id: string, event: string) => {
    setSettings((prev) => ({
      ...prev,
      alerts: {
        ...prev.alerts,
        rules: prev.alerts.rules.map((r) =>
          r.id === id ? { ...r, event } : r
        ),
      },
    }));
  }, [setSettings]);

  return (
    <>
      <Card className="border border-border/80 p-5">
        <div className="flex items-center justify-between mb-4">
          <SectionHeader title="Alert Rules" description="Define which events trigger alerts and how they are routed to notification channels." icon={ShieldAlert} />
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Global</Label>
              <ToggleSwitch
                checked={settings.alerts.globalEnabled}
                onCheckedChange={toggleGlobal}
                data-testid="toggle-alerts-global"
              />
            </div>
          </div>
        </div>
        <Separator className="mb-4" />

        {!settings.alerts.globalEnabled && (
          <div className="mb-4 p-3 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            Alerts are globally disabled. Enable the toggle above to activate alert rules.
          </div>
        )}

        <div className="space-y-3">
          {settings.alerts.rules.map((rule) => {
            const SevIcon = severityIcons[rule.severity] || Info;
            const eventDef = alertEvents.find((e) => e.id === rule.event);
            return (
              <Card key={rule.id} className={`border border-border/80 overflow-hidden ${!settings.alerts.globalEnabled ? "opacity-50" : ""}`} data-testid={`alert-rule-${rule.id}`}>
                <div className="px-4 py-3">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <SevIcon className="w-4 h-4 flex-shrink-0" />
                      <Input
                        value={rule.name}
                        onChange={(e) => updateRuleName(rule.id, e.target.value)}
                        className="h-7 text-sm font-medium border-none bg-transparent p-0 focus-visible:ring-0"
                        data-testid={`input-rule-name-${rule.id}`}
                      />
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <ToggleSwitch
                        checked={rule.enabled}
                        onCheckedChange={() => toggleRule(rule.id)}
                        data-testid={`toggle-rule-${rule.id}`}
                      />
                      <Button variant="ghost" size="icon" onClick={() => removeRule(rule.id)} data-testid={`button-remove-rule-${rule.id}`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1 block">Trigger Event</Label>
                      <Select value={rule.event} onValueChange={(v) => updateRuleEvent(rule.id, v)}>
                        <SelectTrigger className="h-8 text-xs" data-testid={`select-event-${rule.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {alertEvents.map((e) => (
                            <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {eventDef && <p className="text-[10px] text-muted-foreground mt-1">{eventDef.description}</p>}
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1 block">Severity</Label>
                      <Select value={rule.severity} onValueChange={(v) => updateRuleSeverity(rule.id, v)}>
                        <SelectTrigger className="h-8 text-xs" data-testid={`select-severity-${rule.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="info">Info</SelectItem>
                          <SelectItem value="warning">Warning</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {settings.notifications.channels.length > 0 && (
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1.5 block">Notify via</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {settings.notifications.channels.map((ch) => {
                          const isSelected = rule.channels.includes(ch.id);
                          const isDisabled = !ch.enabled;
                          return (
                            <Badge
                              key={ch.id}
                              variant={isSelected && !isDisabled ? "default" : "outline"}
                              className={`text-[10px] cursor-pointer select-none ${isSelected && !isDisabled ? "" : "opacity-50"} ${isDisabled ? "line-through" : ""}`}
                              onClick={() => !isDisabled && toggleRuleChannel(rule.id, ch.id)}
                              data-testid={`badge-channel-${rule.id}-${ch.id}`}
                            >
                              {ch.name}{isDisabled ? " (off)" : ""}
                            </Badge>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {settings.notifications.channels.length === 0 && (
                    <p className="text-[10px] text-muted-foreground">No notification channels configured. Add channels in the Notifications tab first.</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={addRule} data-testid="button-add-rule">
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Alert Rule
          </Button>
        </div>
      </Card>
    </>
  );
}
