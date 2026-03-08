const SETTINGS_KEY = "app-settings";

export interface AIModelConfig {
  provider: string;
  model: string;
  apiKeySet: boolean;
}

export interface DatabaseConfig {
  type: string;
  host: string;
  port: string;
  name: string;
  connected: boolean;
}

export interface GitHubConfig {
  repository: string;
  branch: string;
  connected: boolean;
  username: string;
}

export interface TestManagementConfig {
  platform: string;
  url: string;
  projectId: string;
  connected: boolean;
}

export interface NotificationChannel {
  id: string;
  type: "email" | "slack" | "webhook" | "teams";
  name: string;
  destination: string;
  enabled: boolean;
}

export interface AlertRule {
  id: string;
  name: string;
  event: string;
  severity: "info" | "warning" | "critical";
  channels: string[];
  enabled: boolean;
}

export interface AppSettings {
  general: {
    aiModel: AIModelConfig;
    database: DatabaseConfig;
  };
  integrations: {
    github: GitHubConfig;
    testManagement: TestManagementConfig;
  };
  notifications: {
    channels: NotificationChannel[];
  };
  alerts: {
    rules: AlertRule[];
    globalEnabled: boolean;
  };
}

export const defaultSettings: AppSettings = {
  general: {
    aiModel: {
      provider: "openai",
      model: "gpt-4o",
      apiKeySet: false,
    },
    database: {
      type: "postgresql",
      host: "",
      port: "5432",
      name: "",
      connected: false,
    },
  },
  integrations: {
    github: {
      repository: "",
      branch: "main",
      connected: false,
      username: "",
    },
    testManagement: {
      platform: "none",
      url: "",
      projectId: "",
      connected: false,
    },
  },
  notifications: {
    channels: [],
  },
  alerts: {
    rules: [
      {
        id: "alert-sim-fail",
        name: "Simulation Failure",
        event: "simulation_failure",
        severity: "critical",
        channels: [],
        enabled: true,
      },
      {
        id: "alert-sim-warn",
        name: "Simulation Warning",
        event: "simulation_warning",
        severity: "warning",
        channels: [],
        enabled: true,
      },
      {
        id: "alert-val-fail",
        name: "Validation Failure",
        event: "validation_failure",
        severity: "critical",
        channels: [],
        enabled: true,
      },
      {
        id: "alert-test-gen",
        name: "Test Case Generation Complete",
        event: "test_generation_complete",
        severity: "info",
        channels: [],
        enabled: false,
      },
    ],
    globalEnabled: true,
  },
};

export const aiProviders = [
  { id: "openai", name: "OpenAI", models: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"] },
  { id: "anthropic", name: "Anthropic", models: ["claude-3.5-sonnet", "claude-3-opus", "claude-3-haiku"] },
  { id: "google", name: "Google AI", models: ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-pro"] },
  { id: "azure", name: "Azure OpenAI", models: ["gpt-4o", "gpt-4-turbo", "gpt-35-turbo"] },
  { id: "local", name: "Local / Self-hosted", models: ["llama-3", "mixtral", "codestral", "custom"] },
];

export const databaseTypes = [
  { id: "postgresql", name: "PostgreSQL" },
  { id: "mysql", name: "MySQL" },
  { id: "mssql", name: "Microsoft SQL Server" },
  { id: "oracle", name: "Oracle DB" },
  { id: "mongodb", name: "MongoDB" },
  { id: "sqlite", name: "SQLite" },
];

export const testManagementPlatforms = [
  { id: "none", name: "None" },
  { id: "hpqc", name: "HP ALM / Quality Center" },
  { id: "jira", name: "Jira (Xray / Zephyr)" },
  { id: "azure-devops", name: "Azure DevOps Test Plans" },
  { id: "testrail", name: "TestRail" },
  { id: "qtest", name: "qTest" },
  { id: "practitest", name: "PractiTest" },
  { id: "testlink", name: "TestLink" },
  { id: "rally", name: "Rally (Broadcom)" },
  { id: "spiratest", name: "SpiraTest" },
];

export const alertEvents = [
  { id: "simulation_failure", name: "Simulation Failure", description: "When a simulation run fails or errors out" },
  { id: "simulation_warning", name: "Simulation Warning", description: "When a simulation completes with validation warnings" },
  { id: "validation_failure", name: "Validation Failure", description: "When interface validation fails during middleware simulation" },
  { id: "test_generation_complete", name: "Test Case Generation", description: "When test cases are generated from schema or design spec" },
  { id: "connection_failure", name: "Connection Failure", description: "When connecting to an external system fails" },
  { id: "payload_mismatch", name: "Payload Mismatch", description: "When compared payloads have significant differences" },
];

function deepMerge<T extends Record<string, any>>(defaults: T, overrides: Record<string, any>): T {
  const result = { ...defaults };
  for (const key of Object.keys(defaults)) {
    if (key in overrides) {
      if (
        overrides[key] !== null &&
        typeof defaults[key] === "object" &&
        typeof overrides[key] === "object" &&
        !Array.isArray(defaults[key])
      ) {
        (result as any)[key] = deepMerge(defaults[key], overrides[key]);
      } else {
        (result as any)[key] = overrides[key];
      }
    }
  }
  return result;
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return deepMerge(defaultSettings, parsed);
    }
    return deepMerge(defaultSettings, {});
  } catch {
    return deepMerge(defaultSettings, {});
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // quota exceeded — silently skip
  }
}
