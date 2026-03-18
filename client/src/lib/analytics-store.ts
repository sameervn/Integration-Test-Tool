const STORAGE_KEY = "simulation-analytics";
const MIGRATION_STORAGE_KEY = "migration-analytics";
const MIGRATION_TESTCASES_KEY = "migration-test-cases";

export interface MigrationTestCase {
  id: string;
  timestamp: number;
  name: string;
  sourcePlatform: string;
  integrationFlowName: string;
  messageGuid: string;
  payload: string;
  payloadFormat: string;
  direction: "incoming" | "outgoing";
  messageStatus: string;
}

export function loadMigrationTestCases(): MigrationTestCase[] {
  try {
    const raw = localStorage.getItem(MIGRATION_TESTCASES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveMigrationTestCase(tc: MigrationTestCase): void {
  try {
    const cases = loadMigrationTestCases();
    cases.push(tc);
    localStorage.setItem(MIGRATION_TESTCASES_KEY, JSON.stringify(cases));
  } catch {}
}

export function deleteMigrationTestCase(id: string): void {
  try {
    const cases = loadMigrationTestCases().filter((c) => c.id !== id);
    localStorage.setItem(MIGRATION_TESTCASES_KEY, JSON.stringify(cases));
  } catch {}
}

export function clearMigrationTestCases(): void {
  localStorage.removeItem(MIGRATION_TESTCASES_KEY);
}

export interface SimulationRecord {
  id: string;
  timestamp: number;
  senderSystemId: string;
  senderSystemName: string;
  receiverSystemId: string;
  receiverSystemName: string;
  interfaceId: string | null;
  interfaceName: string | null;
  middlewareId: string | null;
  middlewareName: string | null;
  messageType: string | null;
  status: "success" | "error";
  durationMs: number;
  payloadFormat: string;
}

export function loadRecords(): SimulationRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveRecord(record: SimulationRecord): void {
  try {
    const records = loadRecords();
    records.push(record);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // localStorage quota exceeded or unavailable — silently skip
  }
}

export function clearRecords(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export interface MigrationRecord {
  id: string;
  timestamp: number;
  sourcePlatformId: string;
  sourcePlatformName: string;
  targetPlatformId: string;
  targetPlatformName: string;
  messageGuid: string;
  integrationFlowName: string;
  endpointUrl: string;
  status: "success" | "error";
  httpStatus: number;
  durationMs: number;
  payloadFormat: string;
  payloadSize: number;
}

export function loadMigrationRecords(): MigrationRecord[] {
  try {
    const raw = localStorage.getItem(MIGRATION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveMigrationRecord(record: MigrationRecord): void {
  try {
    const records = loadMigrationRecords();
    records.push(record);
    localStorage.setItem(MIGRATION_STORAGE_KEY, JSON.stringify(records));
  } catch {}
}

export function clearMigrationRecords(): void {
  localStorage.removeItem(MIGRATION_STORAGE_KEY);
}

export interface MigrationAnalyticsSummary {
  totalTests: number;
  successCount: number;
  errorCount: number;
  successRate: number;
  avgDuration: number;
  byPlatformPair: SystemPairEntry[];
  byIFlow: CountEntry[];
  byPayloadFormat: CountEntry[];
  timeline: TimelineEntry[];
}

export function computeMigrationAnalytics(records: MigrationRecord[]): MigrationAnalyticsSummary {
  const total = records.length;
  const successCount = records.filter((r) => r.status === "success").length;
  const errorCount = total - successCount;
  const successRate = total > 0 ? Math.round((successCount / total) * 100) : 0;
  const avgDuration = total > 0 ? Math.round(records.reduce((s, r) => s + r.durationMs, 0) / total) : 0;

  const pairMap = new Map<string, SystemPairEntry>();
  const iflowMap = new Map<string, number>();
  const fmtMap = new Map<string, number>();
  const dayMap = new Map<string, { count: number; successCount: number; errorCount: number }>();

  for (const r of records) {
    const pairKey = `${r.sourcePlatformName} → ${r.targetPlatformName}`;
    const pair = pairMap.get(pairKey) || { sender: r.sourcePlatformName, receiver: r.targetPlatformName, count: 0, successCount: 0, errorCount: 0 };
    pair.count++;
    if (r.status === "success") pair.successCount++;
    else pair.errorCount++;
    pairMap.set(pairKey, pair);

    if (r.integrationFlowName) {
      iflowMap.set(r.integrationFlowName, (iflowMap.get(r.integrationFlowName) || 0) + 1);
    }

    fmtMap.set(r.payloadFormat, (fmtMap.get(r.payloadFormat) || 0) + 1);

    const day = new Date(r.timestamp).toISOString().slice(0, 10);
    const dayEntry = dayMap.get(day) || { count: 0, successCount: 0, errorCount: 0 };
    dayEntry.count++;
    if (r.status === "success") dayEntry.successCount++;
    else dayEntry.errorCount++;
    dayMap.set(day, dayEntry);
  }

  const sortDesc = (a: CountEntry, b: CountEntry) => b.count - a.count;

  return {
    totalTests: total,
    successCount,
    errorCount,
    successRate,
    avgDuration,
    byPlatformPair: Array.from(pairMap.values()).sort((a, b) => b.count - a.count),
    byIFlow: Array.from(iflowMap, ([label, count]) => ({ label, count })).sort(sortDesc),
    byPayloadFormat: Array.from(fmtMap, ([label, count]) => ({ label, count })).sort(sortDesc),
    timeline: Array.from(dayMap, ([date, d]) => ({ date, ...d })).sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export interface CountEntry {
  label: string;
  count: number;
}

export interface SystemPairEntry {
  sender: string;
  receiver: string;
  count: number;
  successCount: number;
  errorCount: number;
}

export interface InterfaceEntry {
  id: string;
  name: string;
  sender: string;
  receiver: string;
  count: number;
  successCount: number;
  errorCount: number;
  avgDuration: number;
}

export interface MiddlewareEntry {
  name: string;
  count: number;
  successCount: number;
  errorCount: number;
}

export interface TimelineEntry {
  date: string;
  count: number;
  successCount: number;
  errorCount: number;
}

export interface AnalyticsSummary {
  totalSimulations: number;
  successCount: number;
  errorCount: number;
  successRate: number;
  avgDuration: number;
  bySystem: CountEntry[];
  bySystemPair: SystemPairEntry[];
  byInterface: InterfaceEntry[];
  byMiddleware: MiddlewareEntry[];
  byMessageType: CountEntry[];
  byPayloadFormat: CountEntry[];
  timeline: TimelineEntry[];
}

export function computeAnalytics(records: SimulationRecord[]): AnalyticsSummary {
  const total = records.length;
  const successCount = records.filter((r) => r.status === "success").length;
  const errorCount = total - successCount;
  const successRate = total > 0 ? Math.round((successCount / total) * 100) : 0;
  const avgDuration = total > 0 ? Math.round(records.reduce((s, r) => s + r.durationMs, 0) / total) : 0;

  const systemMap = new Map<string, number>();
  const pairMap = new Map<string, SystemPairEntry>();
  const ifaceMap = new Map<string, InterfaceEntry>();
  const mwMap = new Map<string, MiddlewareEntry>();
  const msgMap = new Map<string, number>();
  const fmtMap = new Map<string, number>();
  const dayMap = new Map<string, { count: number; successCount: number; errorCount: number }>();

  for (const r of records) {
    systemMap.set(r.senderSystemName, (systemMap.get(r.senderSystemName) || 0) + 1);
    systemMap.set(r.receiverSystemName, (systemMap.get(r.receiverSystemName) || 0) + 1);

    const pairKey = `${r.senderSystemName} → ${r.receiverSystemName}`;
    const pair = pairMap.get(pairKey) || { sender: r.senderSystemName, receiver: r.receiverSystemName, count: 0, successCount: 0, errorCount: 0 };
    pair.count++;
    if (r.status === "success") pair.successCount++;
    else pair.errorCount++;
    pairMap.set(pairKey, pair);

    if (r.interfaceId && r.interfaceName) {
      const iface = ifaceMap.get(r.interfaceId) || { id: r.interfaceId, name: r.interfaceName, sender: r.senderSystemName, receiver: r.receiverSystemName, count: 0, successCount: 0, errorCount: 0, avgDuration: 0 };
      iface.count++;
      if (r.status === "success") iface.successCount++;
      else iface.errorCount++;
      iface.avgDuration = Math.round(((iface.avgDuration * (iface.count - 1)) + r.durationMs) / iface.count);
      ifaceMap.set(r.interfaceId, iface);
    }

    if (r.middlewareId && r.middlewareName) {
      const mw = mwMap.get(r.middlewareId) || { name: r.middlewareName, count: 0, successCount: 0, errorCount: 0 };
      mw.count++;
      if (r.status === "success") mw.successCount++;
      else mw.errorCount++;
      mwMap.set(r.middlewareId, mw);
    }

    if (r.messageType) {
      msgMap.set(r.messageType, (msgMap.get(r.messageType) || 0) + 1);
    }

    fmtMap.set(r.payloadFormat, (fmtMap.get(r.payloadFormat) || 0) + 1);

    const day = new Date(r.timestamp).toISOString().slice(0, 10);
    const dayEntry = dayMap.get(day) || { count: 0, successCount: 0, errorCount: 0 };
    dayEntry.count++;
    if (r.status === "success") dayEntry.successCount++;
    else dayEntry.errorCount++;
    dayMap.set(day, dayEntry);
  }

  const sortDesc = (a: CountEntry, b: CountEntry) => b.count - a.count;

  return {
    totalSimulations: total,
    successCount,
    errorCount,
    successRate,
    avgDuration,
    bySystem: Array.from(systemMap, ([label, count]) => ({ label, count })).sort(sortDesc),
    bySystemPair: Array.from(pairMap.values()).sort((a, b) => b.count - a.count),
    byInterface: Array.from(ifaceMap.values()).sort((a, b) => b.count - a.count),
    byMiddleware: Array.from(mwMap.values()).sort((a, b) => b.count - a.count),
    byMessageType: Array.from(msgMap, ([label, count]) => ({ label, count })).sort(sortDesc),
    byPayloadFormat: Array.from(fmtMap, ([label, count]) => ({ label, count })).sort(sortDesc),
    timeline: Array.from(dayMap, ([date, d]) => ({ date, ...d })).sort((a, b) => a.date.localeCompare(b.date)),
  };
}
