import { useState, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Bot, X, Send, Sparkles, ArrowRight, BarChart3, TestTube, ArrowRightLeft, GitCompare } from "lucide-react";
import { loadRecords, computeAnalytics, loadMigrationRecords, computeMigrationAnalytics } from "@/lib/analytics-store";
import { loadSettings } from "@/lib/settings-store";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: { label: string; path: string }[];
  timestamp: number;
}

const SUGGESTIONS = [
  "Show me analytics summary",
  "How many migration tests passed?",
  "What test cases are available?",
  "Show simulation success rate",
  "What integrations are configured?",
  "Navigate to compare page",
];

function generateResponse(query: string): ChatMessage {
  const q = query.toLowerCase().trim();
  const simRecords = loadRecords();
  const simAnalytics = computeAnalytics(simRecords);
  const migRecords = loadMigrationRecords();
  const migAnalytics = computeMigrationAnalytics(migRecords);
  const settings = loadSettings();

  const msg = (content: string, actions?: { label: string; path: string }[]): ChatMessage => ({
    id: Date.now().toString(),
    role: "assistant",
    content,
    actions,
    timestamp: Date.now(),
  });

  if (q.includes("analytics") || q.includes("summary") || q.includes("overview") || q.includes("stats") || q.includes("statistics")) {
    let text = "Here's your analytics summary:\n\n";
    text += `**Simulations**: ${simAnalytics.totalSimulations} total (${simAnalytics.successCount} passed, ${simAnalytics.errorCount} failed)`;
    if (simAnalytics.totalSimulations > 0) {
      text += ` — ${simAnalytics.successRate}% success rate, avg ${simAnalytics.avgDuration}ms`;
    }
    text += "\n\n";
    text += `**Migration Tests**: ${migAnalytics.totalTests} total (${migAnalytics.successCount} passed, ${migAnalytics.errorCount} failed)`;
    if (migAnalytics.totalTests > 0) {
      text += ` — ${migAnalytics.successRate}% success rate, avg ${migAnalytics.avgDuration}ms`;
    }
    if (simAnalytics.bySystem.length > 0) {
      text += `\n\n**Top Systems**: ${simAnalytics.bySystem.slice(0, 5).map(s => `${s.label} (${s.count})`).join(", ")}`;
    }
    if (migAnalytics.byIFlow.length > 0) {
      text += `\n\n**Top iFlows**: ${migAnalytics.byIFlow.slice(0, 5).map(s => `${s.label} (${s.count})`).join(", ")}`;
    }
    return msg(text, [
      { label: "View Analytics", path: "/analytics" },
      { label: "View Dashboard", path: "/" },
    ]);
  }

  if (q.includes("migration") && (q.includes("test") || q.includes("result") || q.includes("pass") || q.includes("fail") || q.includes("how many"))) {
    if (migAnalytics.totalTests === 0) {
      return msg("No migration tests have been run yet. Go to the Migration Test page to start replaying payloads between tenants.", [
        { label: "Go to Migration Test", path: "/migration" },
      ]);
    }
    let text = `**Migration Test Results**:\n\n`;
    text += `- Total: ${migAnalytics.totalTests}\n`;
    text += `- Passed: ${migAnalytics.successCount}\n`;
    text += `- Failed: ${migAnalytics.errorCount}\n`;
    text += `- Success Rate: ${migAnalytics.successRate}%\n`;
    text += `- Avg Duration: ${migAnalytics.avgDuration}ms\n`;
    if (migAnalytics.byPlatformPair.length > 0) {
      text += `\n**Platform Pairs**:\n`;
      for (const p of migAnalytics.byPlatformPair.slice(0, 5)) {
        text += `- ${p.sender} → ${p.receiver}: ${p.count} tests (${p.successCount} passed)\n`;
      }
    }
    return msg(text, [
      { label: "View Migration Test", path: "/migration" },
      { label: "View Analytics", path: "/analytics" },
    ]);
  }

  if (q.includes("simulation") && (q.includes("success") || q.includes("rate") || q.includes("result") || q.includes("how many"))) {
    if (simAnalytics.totalSimulations === 0) {
      return msg("No simulations have been run yet. Try running an E2E simulation first.", [
        { label: "Go to Simulation", path: "/simulation" },
      ]);
    }
    let text = `**Simulation Results**:\n\n`;
    text += `- Total: ${simAnalytics.totalSimulations}\n`;
    text += `- Success Rate: ${simAnalytics.successRate}%\n`;
    text += `- Avg Duration: ${simAnalytics.avgDuration}ms\n`;
    if (simAnalytics.bySystemPair.length > 0) {
      text += `\n**Top Paths**:\n`;
      for (const p of simAnalytics.bySystemPair.slice(0, 3)) {
        text += `- ${p.sender} → ${p.receiver}: ${p.count} runs (${p.successCount} passed)\n`;
      }
    }
    return msg(text, [
      { label: "Run Simulation", path: "/simulation" },
      { label: "View Analytics", path: "/analytics" },
    ]);
  }

  if (q.includes("test case") || q.includes("testcase") || q.includes("test cases")) {
    return msg("The Test Cases page offers three generators:\n\n- **S/4HANA Standard**: 16 pre-built test cases across 8 SAP modules (SD, MM, FI, HR, PP, QM, WM, BP)\n- **XSD/WSDL**: Upload schema files to auto-generate XML test payloads\n- **Design Spec**: Upload design documents to extract interface definitions\n\nYou can send any generated test case to the Simulation or Compare pages.", [
      { label: "View Test Cases", path: "/test-cases" },
      { label: "Run Simulation", path: "/simulation" },
    ]);
  }

  if (q.includes("compare") || q.includes("diff") || q.includes("payload")) {
    return msg("The Compare page lets you diff two payloads side-by-side. It supports JSON, XML, YAML, and plain text with syntax highlighting and line-by-line diff view.\n\nYou can also send payloads from Migration Test or Simulation directly to Compare.", [
      { label: "Go to Compare", path: "/compare" },
    ]);
  }

  if (q.includes("integration") || q.includes("connect") || q.includes("config") || q.includes("setting")) {
    const db = settings.general?.database;
    const ai = settings.general?.aiModel;
    const gh = settings.integrations?.github;
    let text = "**Current Configuration**:\n\n";
    text += `- AI Model: ${ai?.provider || "Not configured"}\n`;
    text += `- Database: ${db?.type || "Not configured"}${db?.connected ? " (connected)" : ""}\n`;
    text += `- GitHub: ${gh?.connected ? `Connected (${gh.repository || "no repo"})` : "Not connected"}\n`;
    const enabledNotifs = settings.notifications?.channels?.filter((c: any) => c.enabled)?.length || 0;
    text += `- Notifications: ${enabledNotifs} channel(s) enabled\n`;
    const activeAlerts = settings.alerts?.rules?.filter((r: any) => r.enabled)?.length || 0;
    text += `- Alert Rules: ${activeAlerts} active\n`;
    return msg(text, [
      { label: "Go to Settings", path: "/settings" },
    ]);
  }

  if (q.includes("navigate") || q.includes("go to") || q.includes("open") || q.includes("show me")) {
    if (q.includes("dashboard") || q.includes("home")) return msg("Taking you to the Dashboard.", [{ label: "Dashboard", path: "/" }]);
    if (q.includes("migration")) return msg("Taking you to Migration Test.", [{ label: "Migration Test", path: "/migration" }]);
    if (q.includes("simulation") || q.includes("e2e")) return msg("Taking you to E2E Simulation.", [{ label: "Simulation", path: "/simulation" }]);
    if (q.includes("analytics")) return msg("Taking you to Analytics.", [{ label: "Analytics", path: "/analytics" }]);
    if (q.includes("compare")) return msg("Taking you to Compare.", [{ label: "Compare", path: "/compare" }]);
    if (q.includes("test")) return msg("Taking you to Test Cases.", [{ label: "Test Cases", path: "/test-cases" }]);
    if (q.includes("setting")) return msg("Taking you to Settings.", [{ label: "Settings", path: "/settings" }]);
    return msg("Which page would you like to go to?", [
      { label: "Dashboard", path: "/" },
      { label: "Migration Test", path: "/migration" },
      { label: "Simulation", path: "/simulation" },
      { label: "Compare", path: "/compare" },
      { label: "Analytics", path: "/analytics" },
      { label: "Test Cases", path: "/test-cases" },
      { label: "Settings", path: "/settings" },
    ]);
  }

  if (q.includes("help") || q.includes("what can you") || q.includes("how to")) {
    return msg("I can help you with:\n\n- **Analytics**: View simulation and migration test results, success rates, trends\n- **Migration Tests**: Check migration test results and navigate to the migration page\n- **Test Cases**: Learn about available test case generators\n- **Navigation**: Go to any page in the app\n- **Configuration**: View current settings and integrations\n- **Comparison**: Navigate to payload comparison\n\nJust ask me a question or pick a suggestion below!", [
      { label: "Dashboard", path: "/" },
      { label: "Analytics", path: "/analytics" },
      { label: "Migration Test", path: "/migration" },
    ]);
  }

  return msg("I can help you explore analytics, test results, migration tests, and navigate the app. Try asking:\n\n- \"Show me analytics summary\"\n- \"How many migration tests passed?\"\n- \"What test cases are available?\"\n- \"Navigate to simulation page\"");
}

function renderMarkdown(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    let processed = line
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`(.+?)`/g, '<code class="bg-muted px-1 rounded text-[10px]">$1</code>');

    if (line.startsWith("- ")) {
      processed = `<span class="ml-2">${processed}</span>`;
    }

    return <p key={i} className="text-xs leading-relaxed" dangerouslySetInnerHTML={{ __html: processed }} />;
  });
}

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hi! I'm your GyanX.AI assistant. I can help you explore analytics, check test results, and navigate the app. What would you like to know?",
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    const userMsg: ChatMessage = {
      id: Date.now().toString() + "-user",
      role: "user",
      content: input.trim(),
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    const response = generateResponse(input);
    setTimeout(() => {
      setMessages((prev) => [...prev, response]);
    }, 300);
    setInput("");
  }, [input]);

  const handleSuggestion = useCallback((suggestion: string) => {
    const userMsg: ChatMessage = {
      id: Date.now().toString() + "-user",
      role: "user",
      content: suggestion,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    const response = generateResponse(suggestion);
    setTimeout(() => {
      setMessages((prev) => [...prev, response]);
    }, 300);
  }, []);

  const handleNavigate = useCallback((path: string) => {
    navigate(path);
    setIsOpen(false);
  }, [navigate]);

  if (!isOpen) {
    return createPortal(
      <div className="fixed bottom-6 right-6 z-[9999]" style={{ position: "fixed" }}>
        <Button
          className="w-14 h-14 rounded-full shadow-2xl p-0 animate-pulse hover:animate-none bg-primary hover:bg-primary/90 ring-2 ring-primary/30 ring-offset-2 ring-offset-background no-default-hover-elevate no-default-active-elevate"
          onClick={() => setIsOpen(true)}
          data-testid="button-ai-assistant"
        >
          <Bot className="w-6 h-6" />
        </Button>
      </div>,
      document.body
    );
  }

  return createPortal(
    <Card className="fixed bottom-6 right-6 w-[380px] h-[520px] flex flex-col shadow-2xl z-[9999] border-2" data-testid="panel-ai-assistant">
      <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/5 rounded-t-lg">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold">GyanX.AI Assistant</p>
            <p className="text-[10px] text-muted-foreground">Ask about analytics, tests & more</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setIsOpen(false)} data-testid="button-close-assistant">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 px-3 py-2" ref={scrollRef}>
        <div className="space-y-3">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[90%] rounded-lg px-3 py-2 ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                {msg.role === "user" ? (
                  <p className="text-xs">{msg.content}</p>
                ) : (
                  <div className="space-y-0.5">{renderMarkdown(msg.content)}</div>
                )}
                {msg.actions && msg.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {msg.actions.map((action) => (
                      <Button
                        key={action.path}
                        variant="outline"
                        size="sm"
                        className="h-6 text-[10px] bg-background"
                        onClick={() => handleNavigate(action.path)}
                        data-testid={`button-nav-${action.path.replace(/\//g, "")}`}
                      >
                        <ArrowRight className="w-3 h-3 mr-1" />
                        {action.label}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {messages.length <= 2 && (
        <div className="px-3 py-2 border-t">
          <p className="text-[10px] text-muted-foreground mb-1.5">Suggestions:</p>
          <div className="flex flex-wrap gap-1">
            {SUGGESTIONS.map((s) => (
              <Badge
                key={s}
                variant="secondary"
                className="text-[10px] cursor-pointer hover:bg-primary/10 transition-colors"
                onClick={() => handleSuggestion(s)}
                data-testid={`badge-suggestion-${s.slice(0, 20).replace(/\s/g, "-")}`}
              >
                {s}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 px-3 py-2.5 border-t">
        <Input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Ask me anything..."
          className="text-xs h-8"
          data-testid="input-ai-assistant"
        />
        <Button size="sm" className="h-8 w-8 p-0 flex-shrink-0" onClick={handleSend} disabled={!input.trim()} data-testid="button-send-ai">
          <Send className="w-3.5 h-3.5" />
        </Button>
      </div>
    </Card>,
    document.body
  );
}
