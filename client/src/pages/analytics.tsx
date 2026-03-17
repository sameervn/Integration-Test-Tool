import { useState, useMemo, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  BarChart3,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  RefreshCw,
  ArrowRightLeft,
  Layers,
  Server,
  GitBranch,
  FileText,
  TrendingUp,
  Zap,
  ArrowRight,
} from "lucide-react";
import { loadRecords, clearRecords, computeAnalytics, loadMigrationRecords, clearMigrationRecords, computeMigrationAnalytics, type AnalyticsSummary, type MigrationAnalyticsSummary, type CountEntry } from "@/lib/analytics-store";
import { s4hanaTestCases, s4hanaModules } from "@/lib/s4hana-test-cases";

type TabMode = "overview" | "systems" | "interfaces" | "testcases" | "migrations";

export default function AnalyticsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabMode>("overview");
  const [refreshKey, setRefreshKey] = useState(0);

  const records = useMemo(() => loadRecords(), [refreshKey]);
  const analytics = useMemo(() => computeAnalytics(records), [records]);
  const migrationRecords = useMemo(() => loadMigrationRecords(), [refreshKey]);
  const migrationAnalytics = useMemo(() => computeMigrationAnalytics(migrationRecords), [migrationRecords]);

  const testCasesByModule = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tc of s4hanaTestCases) {
      counts.set(tc.module, (counts.get(tc.module) || 0) + 1);
    }
    return s4hanaModules.map((m) => ({
      id: m.id,
      name: m.name,
      count: counts.get(m.id) || 0,
    }));
  }, []);

  const testCasesByDirection = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tc of s4hanaTestCases) {
      counts.set(tc.direction, (counts.get(tc.direction) || 0) + 1);
    }
    return Array.from(counts, ([label, count]) => ({ label, count }));
  }, []);

  const testCasesByFormat = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tc of s4hanaTestCases) {
      counts.set(tc.format, (counts.get(tc.format) || 0) + 1);
    }
    return Array.from(counts, ([label, count]) => ({ label, count }));
  }, []);

  const testCasesByScenario = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tc of s4hanaTestCases) {
      counts.set(tc.scenario, (counts.get(tc.scenario) || 0) + 1);
    }
    return Array.from(counts, ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
  }, []);

  const handleClear = useCallback(() => {
    clearRecords();
    clearMigrationRecords();
    setRefreshKey((k) => k + 1);
    toast({ title: "Analytics cleared", description: "All simulation and migration history has been removed." });
  }, [toast]);

  const handleRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="border-b bg-muted/20 px-4 py-2 flex items-center justify-between gap-2 flex-wrap">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabMode)}>
          <TabsList>
            <TabsTrigger value="overview" data-testid="tab-overview" className="gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="systems" data-testid="tab-systems" className="gap-1.5">
              <Server className="w-3.5 h-3.5" />
              Systems
            </TabsTrigger>
            <TabsTrigger value="interfaces" data-testid="tab-interfaces" className="gap-1.5">
              <GitBranch className="w-3.5 h-3.5" />
              Interfaces
            </TabsTrigger>
            <TabsTrigger value="testcases" data-testid="tab-testcases" className="gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              Test Cases
            </TabsTrigger>
            <TabsTrigger value="migrations" data-testid="tab-migrations" className="gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Migrations
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleRefresh} data-testid="button-refresh-analytics">
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Refresh
              </Button>
            </TooltipTrigger>
            <TooltipContent>Reload analytics data</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleClear} data-testid="button-clear-analytics">
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                Clear History
              </Button>
            </TooltipTrigger>
            <TooltipContent>Delete all simulation history</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6 max-w-6xl mx-auto">
          {activeTab === "overview" && (
            <OverviewTab analytics={analytics} />
          )}
          {activeTab === "systems" && (
            <SystemsTab analytics={analytics} />
          )}
          {activeTab === "interfaces" && (
            <InterfacesTab analytics={analytics} />
          )}
          {activeTab === "testcases" && (
            <TestCasesTab
              byModule={testCasesByModule}
              byDirection={testCasesByDirection}
              byFormat={testCasesByFormat}
              byScenario={testCasesByScenario}
              total={s4hanaTestCases.length}
            />
          )}
          {activeTab === "migrations" && (
            <MigrationsTab analytics={migrationAnalytics} records={migrationRecords} />
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, subtext, variant = "default" }: {
  label: string;
  value: string | number;
  icon: typeof Activity;
  subtext?: string;
  variant?: "default" | "success" | "error" | "info";
}) {
  const variantStyles = {
    default: "border-border/80",
    success: "border-green-500/30 bg-green-500/5",
    error: "border-red-500/30 bg-red-500/5",
    info: "border-blue-500/30 bg-blue-500/5",
  };

  return (
    <Card className={`px-4 py-3 ${variantStyles[variant]}`} data-testid={`stat-${label.toLowerCase().replace(/\s/g, "-")}`}>
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-md bg-muted/50">
          <Icon className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-bold tabular-nums">{value}</p>
          {subtext && <p className="text-[10px] text-muted-foreground">{subtext}</p>}
        </div>
      </div>
    </Card>
  );
}

function HorizontalBar({ items, maxValue }: { items: { label: string; value: number; color?: string }[]; maxValue: number }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground py-4 text-center">No data yet</p>;
  }

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-3" data-testid={`bar-${item.label.toLowerCase().replace(/\s/g, "-")}`}>
          <span className="text-xs text-muted-foreground w-32 truncate text-right flex-shrink-0">{item.label}</span>
          <div className="flex-1 h-6 bg-muted/30 rounded-md overflow-hidden relative">
            <div
              className={`h-full rounded-md transition-all ${item.color || "bg-primary/60"}`}
              style={{ width: maxValue > 0 ? `${Math.max((item.value / maxValue) * 100, 2)}%` : "0%" }}
            />
            <span className="absolute inset-0 flex items-center px-2 text-xs font-medium tabular-nums">
              {item.value}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function SectionCard({ title, icon: Icon, children }: { title: string; icon: typeof Activity; children: React.ReactNode }) {
  return (
    <Card className="border border-border/80 overflow-hidden">
      <div className="px-4 py-3 border-b bg-muted/10 flex items-center gap-2">
        <Icon className="w-4 h-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <div className="p-4">
        {children}
      </div>
    </Card>
  );
}

function OverviewTab({ analytics }: { analytics: AnalyticsSummary }) {
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total Simulations" value={analytics.totalSimulations} icon={Activity} />
        <StatCard label="Successful" value={analytics.successCount} icon={CheckCircle2} variant="success" subtext={`${analytics.successRate}% rate`} />
        <StatCard label="Failed" value={analytics.errorCount} icon={XCircle} variant="error" />
        <StatCard label="Avg Duration" value={`${analytics.avgDuration}ms`} icon={Clock} variant="info" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard title="Simulations by System" icon={Server}>
          <HorizontalBar
            items={analytics.bySystem.map((s) => ({ label: s.label, value: s.count }))}
            maxValue={Math.max(...analytics.bySystem.map((s) => s.count), 1)}
          />
        </SectionCard>

        <SectionCard title="Simulations by Message Type" icon={FileText}>
          <HorizontalBar
            items={analytics.byMessageType.map((s) => ({ label: s.label, value: s.count, color: "bg-indigo-500/60" }))}
            maxValue={Math.max(...analytics.byMessageType.map((s) => s.count), 1)}
          />
        </SectionCard>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard title="Payload Format Distribution" icon={Layers}>
          <HorizontalBar
            items={analytics.byPayloadFormat.map((s) => ({ label: s.label, value: s.count, color: "bg-cyan-500/60" }))}
            maxValue={Math.max(...analytics.byPayloadFormat.map((s) => s.count), 1)}
          />
        </SectionCard>

        <SectionCard title="Middleware Usage" icon={Zap}>
          {analytics.byMiddleware.length > 0 ? (
            <div className="space-y-3">
              {analytics.byMiddleware.map((mw) => (
                <div key={mw.name} className="flex items-center justify-between gap-2" data-testid={`mw-${mw.name.toLowerCase().replace(/\s/g, "-")}`}>
                  <span className="text-sm font-medium">{mw.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] tabular-nums">{mw.count} runs</Badge>
                    <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400 tabular-nums">{mw.successCount} ok</Badge>
                    {mw.errorCount > 0 && (
                      <Badge variant="outline" className="text-[10px] text-red-600 dark:text-red-400 tabular-nums">{mw.errorCount} fail</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">No middleware simulations yet</p>
          )}
        </SectionCard>
      </div>

      {analytics.timeline.length > 0 && (
        <SectionCard title="Simulation Timeline" icon={TrendingUp}>
          <div className="space-y-1.5">
            {analytics.timeline.map((day) => (
              <div key={day.date} className="flex items-center gap-3" data-testid={`timeline-${day.date}`}>
                <span className="text-xs text-muted-foreground w-24 flex-shrink-0 font-mono">{day.date}</span>
                <div className="flex-1 flex items-center gap-1">
                  <div className="flex-1 h-5 bg-muted/30 rounded-md overflow-hidden flex">
                    {day.successCount > 0 && (
                      <div
                        className="h-full bg-green-500/50"
                        style={{ width: `${(day.successCount / day.count) * 100}%` }}
                      />
                    )}
                    {day.errorCount > 0 && (
                      <div
                        className="h-full bg-red-500/50"
                        style={{ width: `${(day.errorCount / day.count) * 100}%` }}
                      />
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums w-8 text-right">{day.count}</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </>
  );
}

function SystemsTab({ analytics }: { analytics: AnalyticsSummary }) {
  return (
    <>
      <SectionCard title="System Involvement (Sender + Receiver)" icon={Server}>
        <HorizontalBar
          items={analytics.bySystem.map((s) => ({ label: s.label, value: s.count }))}
          maxValue={Math.max(...analytics.bySystem.map((s) => s.count), 1)}
        />
      </SectionCard>

      <SectionCard title="System Pairs" icon={ArrowRightLeft}>
        {analytics.bySystemPair.length > 0 ? (
          <div className="space-y-2">
            {analytics.bySystemPair.map((pair) => (
              <Card key={`${pair.sender}-${pair.receiver}`} className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap" data-testid={`pair-${pair.sender.toLowerCase().replace(/\s/g, "-")}-${pair.receiver.toLowerCase().replace(/\s/g, "-")}`}>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{pair.sender}</Badge>
                  <ArrowRightLeft className="w-3 h-3 text-muted-foreground" />
                  <Badge variant="outline" className="text-xs">{pair.receiver}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px] tabular-nums">{pair.count} runs</Badge>
                  <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400 tabular-nums">{pair.successCount} ok</Badge>
                  {pair.errorCount > 0 && (
                    <Badge variant="outline" className="text-[10px] text-red-600 dark:text-red-400 tabular-nums">{pair.errorCount} fail</Badge>
                  )}
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {pair.count > 0 ? Math.round((pair.successCount / pair.count) * 100) : 0}% success
                  </span>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-4 text-center">No simulation data yet. Run simulations to see system pair analytics.</p>
        )}
      </SectionCard>
    </>
  );
}

function InterfacesTab({ analytics }: { analytics: AnalyticsSummary }) {
  return (
    <>
      <SectionCard title="Interface Usage" icon={GitBranch}>
        {analytics.byInterface.length > 0 ? (
          <div className="space-y-2">
            {analytics.byInterface.map((iface) => (
              <Card key={iface.id} className="px-4 py-3" data-testid={`iface-${iface.id}`}>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{iface.name}</p>
                    <p className="text-xs text-muted-foreground">{iface.sender} → {iface.receiver}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary" className="text-[10px] tabular-nums">{iface.count} runs</Badge>
                    <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400 tabular-nums">{iface.successCount} ok</Badge>
                    {iface.errorCount > 0 && (
                      <Badge variant="outline" className="text-[10px] text-red-600 dark:text-red-400 tabular-nums">{iface.errorCount} fail</Badge>
                    )}
                    <Badge variant="outline" className="text-[10px] tabular-nums">
                      <Clock className="w-3 h-3 mr-1" />
                      {iface.avgDuration}ms avg
                    </Badge>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-4 text-center">No interface-specific simulations yet. Select an interface when running simulations to track them here.</p>
        )}
      </SectionCard>

      <SectionCard title="Message Type Distribution" icon={FileText}>
        <HorizontalBar
          items={analytics.byMessageType.map((s) => ({ label: s.label, value: s.count, color: "bg-indigo-500/60" }))}
          maxValue={Math.max(...analytics.byMessageType.map((s) => s.count), 1)}
        />
      </SectionCard>

      <SectionCard title="Middleware Breakdown" icon={Zap}>
        {analytics.byMiddleware.length > 0 ? (
          <div className="space-y-2">
            {analytics.byMiddleware.map((mw) => (
              <div key={mw.name} className="flex items-center justify-between gap-3 py-2 border-b border-border/40 last:border-0" data-testid={`mw-detail-${mw.name.toLowerCase().replace(/\s/g, "-")}`}>
                <span className="text-sm font-medium">{mw.name}</span>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px] tabular-nums">{mw.count} runs</Badge>
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {mw.count > 0 ? Math.round((mw.successCount / mw.count) * 100) : 0}% success
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-4 text-center">No middleware simulations yet</p>
        )}
      </SectionCard>
    </>
  );
}

function TestCasesTab({
  byModule,
  byDirection,
  byFormat,
  byScenario,
  total,
}: {
  byModule: { id: string; name: string; count: number }[];
  byDirection: CountEntry[];
  byFormat: CountEntry[];
  byScenario: CountEntry[];
  total: number;
}) {
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total Test Cases" value={total} icon={FileText} variant="info" subtext="S/4HANA Standard" />
        <StatCard label="Modules Covered" value={byModule.filter((m) => m.count > 0).length} icon={Layers} subtext={`of ${byModule.length} total`} />
        <StatCard label="Scenarios" value={byScenario.length} icon={GitBranch} />
        <StatCard label="Formats" value={byFormat.length} icon={FileText} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard title="Test Cases by Module" icon={Layers}>
          <HorizontalBar
            items={byModule.map((m) => ({ label: m.name.split(" - ")[0], value: m.count }))}
            maxValue={Math.max(...byModule.map((m) => m.count), 1)}
          />
        </SectionCard>

        <SectionCard title="Test Cases by Direction" icon={ArrowRightLeft}>
          <HorizontalBar
            items={byDirection.map((d) => ({ label: d.label, value: d.count, color: d.label === "Inbound" ? "bg-blue-500/60" : d.label === "Outbound" ? "bg-green-500/60" : "bg-amber-500/60" }))}
            maxValue={Math.max(...byDirection.map((d) => d.count), 1)}
          />
        </SectionCard>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard title="Test Cases by Format" icon={FileText}>
          <HorizontalBar
            items={byFormat.map((f) => ({ label: f.label, value: f.count, color: "bg-cyan-500/60" }))}
            maxValue={Math.max(...byFormat.map((f) => f.count), 1)}
          />
        </SectionCard>

        <SectionCard title="Test Cases by Scenario" icon={TrendingUp}>
          <HorizontalBar
            items={byScenario.map((s) => ({ label: s.label, value: s.count, color: "bg-purple-500/60" }))}
            maxValue={Math.max(...byScenario.map((s) => s.count), 1)}
          />
        </SectionCard>
      </div>

      <SectionCard title="Module Detail" icon={Server}>
        <div className="space-y-2">
          {byModule.map((m) => (
            <Card key={m.id} className="px-4 py-3 flex items-center justify-between gap-3" data-testid={`module-${m.id}`}>
              <div className="min-w-0">
                <p className="text-sm font-medium">{m.name}</p>
              </div>
              <Badge variant="secondary" className="text-xs tabular-nums">{m.count} test cases</Badge>
            </Card>
          ))}
        </div>
      </SectionCard>
    </>
  );
}

function MigrationsTab({ analytics, records }: { analytics: MigrationAnalyticsSummary; records: import("@/lib/analytics-store").MigrationRecord[] }) {
  const recentRecords = useMemo(() => {
    return [...records].sort((a, b) => b.timestamp - a.timestamp).slice(0, 20);
  }, [records]);

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Migration Tests" value={analytics.totalTests} icon={ArrowRightLeft} variant="info" />
        <StatCard label="Successful" value={analytics.successCount} icon={CheckCircle2} variant="success" subtext={`${analytics.successRate}% rate`} />
        <StatCard label="Failed" value={analytics.errorCount} icon={XCircle} variant="error" />
        <StatCard label="Avg Duration" value={`${analytics.avgDuration}ms`} icon={Clock} variant="info" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard title="Platform Pairs" icon={ArrowRightLeft}>
          {analytics.byPlatformPair.length > 0 ? (
            <div className="space-y-2">
              {analytics.byPlatformPair.map((pair) => (
                <Card key={`${pair.sender}-${pair.receiver}`} className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap" data-testid={`mig-pair-${pair.sender}`}>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">{pair.sender}</Badge>
                    <ArrowRight className="w-3 h-3 text-muted-foreground" />
                    <Badge variant="outline" className="text-xs">{pair.receiver}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] tabular-nums">{pair.count} runs</Badge>
                    <Badge variant="outline" className="text-[10px] text-green-600 dark:text-green-400 tabular-nums">{pair.successCount} ok</Badge>
                    {pair.errorCount > 0 && (
                      <Badge variant="outline" className="text-[10px] text-red-600 dark:text-red-400 tabular-nums">{pair.errorCount} fail</Badge>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">No migration tests yet. Run migration tests to see platform pair analytics.</p>
          )}
        </SectionCard>

        <SectionCard title="iFlow Usage" icon={GitBranch}>
          <HorizontalBar
            items={analytics.byIFlow.map((s) => ({ label: s.label, value: s.count, color: "bg-indigo-500/60" }))}
            maxValue={Math.max(...analytics.byIFlow.map((s) => s.count), 1)}
          />
        </SectionCard>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard title="Payload Format Distribution" icon={Layers}>
          <HorizontalBar
            items={analytics.byPayloadFormat.map((s) => ({ label: s.label, value: s.count, color: "bg-cyan-500/60" }))}
            maxValue={Math.max(...analytics.byPayloadFormat.map((s) => s.count), 1)}
          />
        </SectionCard>

        {analytics.timeline.length > 0 && (
          <SectionCard title="Migration Timeline" icon={TrendingUp}>
            <div className="space-y-1.5">
              {analytics.timeline.map((day) => (
                <div key={day.date} className="flex items-center gap-3" data-testid={`mig-timeline-${day.date}`}>
                  <span className="text-xs text-muted-foreground w-24 flex-shrink-0 font-mono">{day.date}</span>
                  <div className="flex-1 flex items-center gap-1">
                    <div className="flex-1 h-5 bg-muted/30 rounded-md overflow-hidden flex">
                      {day.successCount > 0 && (
                        <div className="h-full bg-green-500/50" style={{ width: `${(day.successCount / day.count) * 100}%` }} />
                      )}
                      {day.errorCount > 0 && (
                        <div className="h-full bg-red-500/50" style={{ width: `${(day.errorCount / day.count) * 100}%` }} />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums w-8 text-right">{day.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}
      </div>

      <SectionCard title="Recent Migration Tests" icon={Activity}>
        {recentRecords.length > 0 ? (
          <div className="space-y-2">
            {recentRecords.map((r) => (
              <Card key={r.id} className="px-4 py-3" data-testid={`mig-record-${r.id}`}>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    {r.status === "success" ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{r.sourcePlatformName} → {r.targetPlatformName}</p>
                      {r.integrationFlowName && <p className="text-xs text-muted-foreground truncate">{r.integrationFlowName}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
                    <Badge variant="outline" className="text-[10px]">HTTP {r.httpStatus}</Badge>
                    <Badge variant="secondary" className="text-[10px] tabular-nums">{r.durationMs}ms</Badge>
                    <Badge variant="outline" className="text-[10px]">{r.payloadFormat}</Badge>
                    <span className="text-[10px] text-muted-foreground">{new Date(r.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-4 text-center">No migration tests recorded yet. Send payloads to a target tenant in the Migration page to record test results here.</p>
        )}
      </SectionCard>
    </>
  );
}
