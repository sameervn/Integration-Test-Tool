import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  LayoutDashboard,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  FileCode2,
  FlaskConical,
  Workflow,
  BarChart3,
  Settings2,
  ArrowRight,
  ArrowRightLeft,
  Database,
  GitBranch,
  Bell,
  Shield,
  Zap,
  Server,
  RefreshCw,
  CircleDot,
} from "lucide-react";
import { loadRecords, computeAnalytics, loadMigrationRecords, computeMigrationAnalytics, type SimulationRecord, type MigrationRecord } from "@/lib/analytics-store";
import { loadSettings } from "@/lib/settings-store";
import { s4hanaTestCases } from "@/lib/s4hana-test-cases";

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent,
  testId,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: any;
  accent: string;
  testId: string;
}) {
  return (
    <Card className="p-4 flex items-start gap-3" data-testid={testId}>
      <div className={`flex items-center justify-center w-10 h-10 rounded-lg flex-shrink-0 ${accent}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className="text-2xl font-bold tracking-tight leading-tight">{value}</p>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
    </Card>
  );
}

function QuickAction({
  title,
  description,
  icon: Icon,
  href,
  testId,
}: {
  title: string;
  description: string;
  icon: any;
  href: string;
  testId: string;
}) {
  const [, navigate] = useLocation();
  return (
    <Card
      className="p-4 cursor-pointer transition-colors border-transparent border-2 hover:border-primary/20"
      onClick={() => navigate(href)}
      data-testid={testId}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-muted">
          <Icon className="w-4 h-4 text-muted-foreground" />
        </div>
        <ArrowRight className="w-4 h-4 text-muted-foreground" />
      </div>
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
    </Card>
  );
}

function StatusDot({ connected }: { connected: boolean }) {
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${connected ? "bg-green-500" : "bg-muted-foreground/40"}`}
    />
  );
}

function ConnectivityCard() {
  const settings = loadSettings();

  const items = [
    {
      label: "Database",
      icon: Database,
      connected: settings.general.database.connected,
      detail: settings.general.database.connected
        ? `${settings.general.database.type} — ${settings.general.database.host || "localhost"}`
        : "Not configured",
    },
    {
      label: "GitHub",
      icon: GitBranch,
      connected: settings.integrations.github.connected,
      detail: settings.integrations.github.connected
        ? `${settings.integrations.github.username}/${settings.integrations.github.repository}`
        : "Not connected",
    },
    {
      label: "Test Management",
      icon: FlaskConical,
      connected: settings.integrations.testManagement.connected,
      detail: settings.integrations.testManagement.connected
        ? settings.integrations.testManagement.platform
        : "Not connected",
    },
    {
      label: "AI Model",
      icon: Zap,
      connected: settings.general.aiModel.apiKeySet,
      detail: settings.general.aiModel.apiKeySet
        ? `${settings.general.aiModel.provider} — ${settings.general.aiModel.model}`
        : "No API key set",
    },
  ];

  const enabledChannels = settings.notifications.channels.filter((c) => c.enabled).length;
  const activeAlerts = settings.alerts.rules.filter((r) => r.enabled).length;

  return (
    <Card className="p-4" data-testid="card-connectivity">
      <div className="flex items-center gap-2 mb-3">
        <Server className="w-4 h-4 text-muted-foreground" />
        <p className="text-sm font-semibold">System Connectivity</p>
      </div>
      <div className="space-y-2.5">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-2.5">
            <StatusDot connected={item.connected} />
            <item.icon className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
            <div className="flex items-center justify-between flex-1 min-w-0">
              <span className="text-xs font-medium">{item.label}</span>
              <span className="text-[10px] text-muted-foreground truncate ml-2">{item.detail}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t mt-3 pt-3 flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Bell className="w-3 h-3" />
          <span>{enabledChannels} channel{enabledChannels !== 1 ? "s" : ""}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Shield className="w-3 h-3" />
          <span>{activeAlerts} alert rule{activeAlerts !== 1 ? "s" : ""}</span>
        </div>
      </div>
    </Card>
  );
}

function RecentSimulations({ records }: { records: SimulationRecord[] }) {
  const recent = useMemo(() => {
    return [...records]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 8);
  }, [records]);

  if (recent.length === 0) {
    return (
      <Card className="p-4" data-testid="card-recent-simulations">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-muted-foreground" />
          <p className="text-sm font-semibold">Recent Simulations</p>
        </div>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <CircleDot className="w-8 h-8 text-muted-foreground/30 mb-2" />
          <p className="text-sm text-muted-foreground">No simulations yet</p>
          <p className="text-xs text-muted-foreground mt-0.5">Run your first E2E simulation to see activity here</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4" data-testid="card-recent-simulations">
      <div className="flex items-center gap-2 mb-3">
        <Activity className="w-4 h-4 text-muted-foreground" />
        <p className="text-sm font-semibold">Recent Simulations</p>
      </div>
      <ScrollArea className="max-h-[280px]">
        <div className="space-y-2">
          {recent.map((r) => (
            <div key={r.id} className="flex items-center gap-2.5 py-1.5 px-2 rounded-md bg-muted/40" data-testid={`row-simulation-${r.id}`}>
              {r.status === "success" ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">
                  {r.senderSystemName} → {r.receiverSystemName}
                </p>
                {r.interfaceName && (
                  <p className="text-[10px] text-muted-foreground truncate">{r.interfaceName}</p>
                )}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-[10px] text-muted-foreground">{r.durationMs}ms</span>
                <span className="text-[10px] text-muted-foreground">
                  {formatTimestamp(r.timestamp)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </Card>
  );
}

function RecentMigrations({ records }: { records: MigrationRecord[] }) {
  const recent = useMemo(() => {
    return [...records].sort((a, b) => b.timestamp - a.timestamp).slice(0, 6);
  }, [records]);

  if (recent.length === 0) return null;

  return (
    <Card className="p-4" data-testid="card-recent-migrations">
      <div className="flex items-center gap-2 mb-3">
        <ArrowRightLeft className="w-4 h-4 text-muted-foreground" />
        <p className="text-sm font-semibold">Recent Migration Tests</p>
      </div>
      <ScrollArea className="max-h-[220px]">
        <div className="space-y-2">
          {recent.map((r) => (
            <div key={r.id} className="flex items-center gap-2.5 py-1.5 px-2 rounded-md bg-muted/40" data-testid={`row-migration-${r.id}`}>
              {r.status === "success" ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">
                  {r.sourcePlatformName} → {r.targetPlatformName}
                </p>
                {r.integrationFlowName && (
                  <p className="text-[10px] text-muted-foreground truncate">{r.integrationFlowName}</p>
                )}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Badge variant="outline" className="text-[10px]">HTTP {r.httpStatus}</Badge>
                <span className="text-[10px] text-muted-foreground">{r.durationMs}ms</span>
                <span className="text-[10px] text-muted-foreground">{formatTimestamp(r.timestamp)}</span>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </Card>
  );
}

function TopSystemPairs({ analytics }: { analytics: ReturnType<typeof computeAnalytics> }) {
  const top = analytics.bySystemPair.slice(0, 5);

  if (top.length === 0) {
    return null;
  }

  const maxCount = top[0]?.count || 1;

  return (
    <Card className="p-4" data-testid="card-top-pairs">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp className="w-4 h-4 text-muted-foreground" />
        <p className="text-sm font-semibold">Top Integration Paths</p>
      </div>
      <div className="space-y-2.5">
        {top.map((pair) => {
          const successPct = pair.count > 0 ? Math.round((pair.successCount / pair.count) * 100) : 0;
          return (
            <div key={`${pair.sender}-${pair.receiver}`} data-testid={`row-pair-${pair.sender}-${pair.receiver}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium truncate">
                  {pair.sender} → {pair.receiver}
                </span>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Badge variant="outline" className="text-[10px] px-1.5">{pair.count} runs</Badge>
                  <Badge
                    variant="outline"
                    className={`text-[10px] px-1.5 ${successPct >= 80 ? "text-green-600 dark:text-green-400" : successPct >= 50 ? "text-yellow-600 dark:text-yellow-400" : "text-red-600 dark:text-red-400"}`}
                  >
                    {successPct}%
                  </Badge>
                </div>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary/60 rounded-full transition-all"
                  style={{ width: `${(pair.count / maxCount) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function formatTimestamp(ts: number): string {
  const now = Date.now();
  const diffMs = now - ts;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString();
}

export default function DashboardPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  const records = useMemo(() => loadRecords(), [refreshKey]);
  const analytics = useMemo(() => computeAnalytics(records), [records]);
  const migrationRecords = useMemo(() => loadMigrationRecords(), [refreshKey]);
  const migrationAnalytics = useMemo(() => computeMigrationAnalytics(migrationRecords), [migrationRecords]);

  const totalTestCases = s4hanaTestCases.length;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="w-5 h-5 text-muted-foreground" />
          <div>
            <h1 className="text-lg font-bold tracking-tight" data-testid="text-dashboard-title">Dashboard</h1>
            <p className="text-xs text-muted-foreground">Integration testing overview</p>
          </div>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              className="h-8 w-8 p-0"
              onClick={() => setRefreshKey((k) => k + 1)}
              data-testid="button-refresh-dashboard"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Refresh data</TooltipContent>
        </Tooltip>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="Total Simulations"
              value={analytics.totalSimulations}
              subtitle={analytics.totalSimulations > 0 ? `${analytics.successCount} passed, ${analytics.errorCount} failed` : "No runs yet"}
              icon={Activity}
              accent="bg-blue-500/10 text-blue-600 dark:text-blue-400"
              testId="kpi-total-simulations"
            />
            <KpiCard
              title="Success Rate"
              value={analytics.totalSimulations > 0 ? `${analytics.successRate}%` : "—"}
              subtitle={analytics.totalSimulations > 0 ? (analytics.successRate >= 80 ? "Healthy" : analytics.successRate >= 50 ? "Needs attention" : "Critical") : "No data"}
              icon={CheckCircle2}
              accent={analytics.successRate >= 80 ? "bg-green-500/10 text-green-600 dark:text-green-400" : analytics.successRate >= 50 ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400" : "bg-red-500/10 text-red-600 dark:text-red-400"}
              testId="kpi-success-rate"
            />
            <KpiCard
              title="Avg Duration"
              value={analytics.totalSimulations > 0 ? `${analytics.avgDuration}ms` : "—"}
              subtitle={analytics.totalSimulations > 0 ? `Across ${analytics.totalSimulations} run${analytics.totalSimulations !== 1 ? "s" : ""}` : "No data"}
              icon={Clock}
              accent="bg-purple-500/10 text-purple-600 dark:text-purple-400"
              testId="kpi-avg-duration"
            />
            <KpiCard
              title="Test Cases"
              value={totalTestCases}
              subtitle={`S/4HANA standard library`}
              icon={FlaskConical}
              accent="bg-orange-500/10 text-orange-600 dark:text-orange-400"
              testId="kpi-test-cases"
            />
          </div>

          {migrationAnalytics.totalTests > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard
                title="Migration Tests"
                value={migrationAnalytics.totalTests}
                subtitle={`${migrationAnalytics.successCount} passed, ${migrationAnalytics.errorCount} failed`}
                icon={ArrowRightLeft}
                accent="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                testId="kpi-migration-total"
              />
              <KpiCard
                title="Migration Success"
                value={`${migrationAnalytics.successRate}%`}
                subtitle={migrationAnalytics.successRate >= 80 ? "Healthy" : migrationAnalytics.successRate >= 50 ? "Needs attention" : "Critical"}
                icon={CheckCircle2}
                accent={migrationAnalytics.successRate >= 80 ? "bg-green-500/10 text-green-600 dark:text-green-400" : "bg-red-500/10 text-red-600 dark:text-red-400"}
                testId="kpi-migration-success"
              />
              <KpiCard
                title="Avg Migration Time"
                value={`${migrationAnalytics.avgDuration}ms`}
                subtitle={`Across ${migrationAnalytics.totalTests} test${migrationAnalytics.totalTests !== 1 ? "s" : ""}`}
                icon={Clock}
                accent="bg-purple-500/10 text-purple-600 dark:text-purple-400"
                testId="kpi-migration-duration"
              />
              <KpiCard
                title="iFlows Tested"
                value={migrationAnalytics.byIFlow.length}
                subtitle={migrationAnalytics.byIFlow.length > 0 ? migrationAnalytics.byIFlow[0].label : "None yet"}
                icon={Workflow}
                accent="bg-teal-500/10 text-teal-600 dark:text-teal-400"
                testId="kpi-migration-iflows"
              />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
              <RecentSimulations records={records} />
              <RecentMigrations records={migrationRecords} />
              <TopSystemPairs analytics={analytics} />
            </div>

            <div className="space-y-4">
              <ConnectivityCard />

              <Card className="p-4" data-testid="card-quick-actions">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-4 h-4 text-muted-foreground" />
                  <p className="text-sm font-semibold">Quick Actions</p>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <QuickAction
                    title="Compare Payloads"
                    description="Side-by-side diff of XML, JSON, or YAML"
                    icon={FileCode2}
                    href="/compare"
                    testId="action-compare"
                  />
                  <QuickAction
                    title="Generate Test Cases"
                    description="From XSD, WSDL, or design specs"
                    icon={FlaskConical}
                    href="/test-cases"
                    testId="action-test-cases"
                  />
                  <QuickAction
                    title="Run Simulation"
                    description="E2E system integration testing"
                    icon={Workflow}
                    href="/simulation"
                    testId="action-simulation"
                  />
                  <QuickAction
                    title="View Analytics"
                    description="Detailed charts and breakdowns"
                    icon={BarChart3}
                    href="/analytics"
                    testId="action-analytics"
                  />
                </div>
              </Card>
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
