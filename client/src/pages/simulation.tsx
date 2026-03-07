import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import {
  Play,
  RotateCcw,
  Copy,
  ArrowRight,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Send,
  Zap,
} from "lucide-react";
import {
  systems,
  getSystemById,
  transformPayload,
  type SystemDefinition,
  type SamplePayload,
  type SimulationStep,
} from "@/lib/systems-data";

export default function SimulationPage() {
  const [senderId, setSenderId] = useState("");
  const [receiverId, setReceiverId] = useState("");
  const [selectedPayloadId, setSelectedPayloadId] = useState("");
  const [simulationSteps, setSimulationSteps] = useState<SimulationStep[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const cancelRef = useRef(false);

  const senderSystem = senderId ? getSystemById(senderId) : undefined;
  const receiverSystem = receiverId ? getSystemById(receiverId) : undefined;
  const selectedPayload = senderSystem?.samplePayloads.find((p) => p.id === selectedPayloadId);

  useEffect(() => {
    cancelRef.current = true;
    setIsRunning(false);
    setSelectedPayloadId("");
    setSimulationSteps([]);
    setExpandedStep(null);
  }, [senderId]);

  useEffect(() => {
    cancelRef.current = true;
    setIsRunning(false);
    setSimulationSteps([]);
    setExpandedStep(null);
  }, [receiverId, selectedPayloadId]);

  useEffect(() => {
    return () => { cancelRef.current = true; };
  }, []);

  const runSimulation = useCallback(async () => {
    if (!senderSystem || !receiverSystem || !selectedPayload) {
      toast({ title: "Missing selection", description: "Please select sender, receiver, and a payload.", variant: "destructive" });
      return;
    }

    cancelRef.current = false;
    setIsRunning(true);

    const steps: SimulationStep[] = [
      {
        id: "step-1",
        label: `${senderSystem.name}: Prepare Outbound Message`,
        status: "pending",
        detail: `Serializing ${selectedPayload.messageType} payload from ${senderSystem.name}`,
        payload: selectedPayload.content,
      },
      {
        id: "step-2",
        label: "Message Validation",
        status: "pending",
        detail: `Validating ${senderSystem.payloadFormat.toUpperCase()} structure and required fields`,
      },
      {
        id: "step-3",
        label: "Payload Transformation",
        status: "pending",
        detail: `Converting from ${senderSystem.payloadFormat.toUpperCase()} (${senderSystem.name}) to ${receiverSystem.payloadFormat.toUpperCase()} (${receiverSystem.name})`,
      },
      {
        id: "step-4",
        label: "Message Routing",
        status: "pending",
        detail: `Routing message to ${receiverSystem.name} endpoint`,
      },
      {
        id: "step-5",
        label: `${receiverSystem.name}: Receive & Process`,
        status: "pending",
        detail: `${receiverSystem.name} processing inbound ${receiverSystem.payloadFormat.toUpperCase()} message`,
      },
      {
        id: "step-6",
        label: "Acknowledgment",
        status: "pending",
        detail: `${receiverSystem.name} sends acknowledgment back to ${senderSystem.name}`,
      },
    ];

    setSimulationSteps([...steps]);

    const delays = [800, 600, 1200, 500, 900, 400];

    for (let i = 0; i < steps.length; i++) {
      if (cancelRef.current) break;

      steps[i].status = "running";
      steps[i].timestamp = Date.now();
      setSimulationSteps([...steps]);
      setExpandedStep(steps[i].id);

      await sleep(delays[i]);

      if (cancelRef.current) break;

      if (i === 2) {
        try {
          const transformed = transformPayload(selectedPayload.content, senderSystem, receiverSystem);
          steps[i].payload = transformed;
        } catch {
          steps[i].payload = selectedPayload.content;
        }
      }

      if (i === 4) {
        steps[i].payload = steps[2].payload;
      }

      if (i === 5) {
        steps[i].payload = JSON.stringify({
          status: "ACK",
          messageId: `MSG-${Date.now()}`,
          timestamp: new Date().toISOString(),
          result: "SUCCESS",
          targetSystem: receiverSystem.name,
          processingTime: `${delays.slice(0, i + 1).reduce((a, b) => a + b, 0)}ms`,
        }, null, 2);
      }

      steps[i].status = "success";
      setSimulationSteps([...steps]);
    }

    setIsRunning(false);

    if (!cancelRef.current) {
      toast({ title: "Simulation complete", description: `Message delivered from ${senderSystem.name} to ${receiverSystem.name}.` });
    }
  }, [senderSystem, receiverSystem, selectedPayload, toast]);

  const handleReset = useCallback(() => {
    cancelRef.current = true;
    setIsRunning(false);
    setSimulationSteps([]);
    setExpandedStep(null);
  }, []);

  const handleCopy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied", description: "Payload copied to clipboard." });
    } catch {
      toast({ title: "Copy failed", description: "Unable to write to clipboard.", variant: "destructive" });
    }
  }, [toast]);

  const handleSendToCompare = useCallback((payload1: string, payload2: string) => {
    sessionStorage.setItem("compare-left", payload1);
    sessionStorage.setItem("compare-right", payload2);
    const isXml = payload1.trim().startsWith("<") || payload2.trim().startsWith("<");
    sessionStorage.setItem("compare-format", isXml ? "xml" : "json");
    navigate("/");
    toast({ title: "Sent to Compare", description: "Source and transformed payloads loaded into Compare." });
  }, [navigate, toast]);

  const categories = [...new Set(systems.map((s) => s.category))];

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="border-b bg-muted/20">
        <div className="px-4 py-4">
          <div className="flex flex-col lg:flex-row items-start lg:items-end gap-4">
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Sender System</label>
                <Select value={senderId} onValueChange={setSenderId}>
                  <SelectTrigger data-testid="select-sender">
                    <SelectValue placeholder="Select sender..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <div key={cat}>
                        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">{cat}</div>
                        {systems.filter((s) => s.category === cat).map((sys) => (
                          <SelectItem key={sys.id} value={sys.id} data-testid={`sender-${sys.id}`}>
                            <span className="flex items-center gap-2">
                              <SystemBadge system={sys} small />
                              {sys.name}
                            </span>
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end justify-center">
                <div className="flex items-center gap-2 pb-2 text-muted-foreground">
                  <div className="hidden md:block h-px w-8 bg-border" />
                  <ArrowRight className="w-5 h-5" />
                  <div className="hidden md:block h-px w-8 bg-border" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Receiver System</label>
                <Select value={receiverId} onValueChange={setReceiverId}>
                  <SelectTrigger data-testid="select-receiver">
                    <SelectValue placeholder="Select receiver..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <div key={cat}>
                        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">{cat}</div>
                        {systems.filter((s) => s.category === cat).map((sys) => (
                          <SelectItem key={sys.id} value={sys.id} data-testid={`receiver-${sys.id}`}>
                            <span className="flex items-center gap-2">
                              <SystemBadge system={sys} small />
                              {sys.name}
                            </span>
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {senderSystem && (
            <div className="mt-4">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">
                Sample Payload
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {senderSystem.samplePayloads.map((p) => (
                  <Button
                    key={p.id}
                    variant={selectedPayloadId === p.id ? "default" : "secondary"}
                    size="sm"
                    onClick={() => setSelectedPayloadId(p.id)}
                    data-testid={`payload-${p.id}`}
                  >
                    {p.name}
                  </Button>
                ))}
              </div>
              {selectedPayload && (
                <p className="text-xs text-muted-foreground mt-1.5">
                  {selectedPayload.description} ({selectedPayload.messageType})
                </p>
              )}
            </div>
          )}

          <div className="mt-4 flex items-center gap-2">
            <Button
              onClick={runSimulation}
              disabled={!senderId || !receiverId || !selectedPayloadId || isRunning}
              data-testid="button-run-simulation"
            >
              {isRunning ? (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              ) : (
                <Play className="w-4 h-4 mr-1.5" />
              )}
              {isRunning ? "Running..." : "Run Simulation"}
            </Button>
            {simulationSteps.length > 0 && (
              <>
                <Button variant="secondary" size="sm" onClick={handleReset} data-testid="button-reset-simulation">
                  <RotateCcw className="w-4 h-4 mr-1.5" />
                  Reset
                </Button>
                {simulationSteps.every((s) => s.status === "success") && simulationSteps[0]?.payload && simulationSteps[2]?.payload && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleSendToCompare(simulationSteps[0].payload!, simulationSteps[2].payload!)}
                    data-testid="button-compare-payloads"
                  >
                    <ArrowLeftRight className="w-4 h-4 mr-1.5" />
                    Compare Payloads
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {senderId && receiverId && (
        <div className="border-b px-4 py-3 flex items-center gap-3">
          <FlowDiagram sender={senderSystem} receiver={receiverSystem} steps={simulationSteps} />
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="p-4">
          {simulationSteps.length === 0 && senderId && receiverId && selectedPayloadId ? (
            <div className="text-center py-16">
              <Zap className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Click "Run Simulation" to start the end-to-end flow</p>
            </div>
          ) : simulationSteps.length === 0 ? (
            <div className="text-center py-16">
              <Send className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                Select sender, receiver, and a payload to simulate an end-to-end message flow
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {simulationSteps.map((step, idx) => (
                <StepCard
                  key={step.id}
                  step={step}
                  stepNumber={idx + 1}
                  expanded={expandedStep === step.id}
                  onToggle={() => setExpandedStep(expandedStep === step.id ? null : step.id)}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function SystemBadge({ system, small }: { system: SystemDefinition; small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center font-bold text-white rounded-md flex-shrink-0 ${system.color} ${
        small ? "w-5 h-5 text-[9px]" : "w-8 h-8 text-xs"
      }`}
    >
      {system.icon}
    </span>
  );
}

function FlowDiagram({
  sender,
  receiver,
  steps,
}: {
  sender?: SystemDefinition;
  receiver?: SystemDefinition;
  steps: SimulationStep[];
}) {
  if (!sender || !receiver) return null;

  const completedCount = steps.filter((s) => s.status === "success").length;
  const totalCount = steps.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const isComplete = completedCount === totalCount && totalCount > 0;
  const isRunning = steps.some((s) => s.status === "running");

  return (
    <div className="flex items-center gap-3 w-full" data-testid="flow-diagram">
      <div className="flex items-center gap-2 flex-shrink-0">
        <SystemBadge system={sender} />
        <span className="text-sm font-medium hidden sm:inline">{sender.name}</span>
      </div>

      <div className="flex-1 relative h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={`absolute left-0 top-0 h-full rounded-full transition-all duration-500 ${
            isComplete ? "bg-green-500" : isRunning ? "bg-primary" : "bg-muted-foreground/30"
          }`}
          style={{ width: `${progress}%` }}
        />
        {isRunning && (
          <div
            className="absolute top-0 h-full w-4 bg-primary/50 rounded-full animate-pulse"
            style={{ left: `${Math.max(0, progress - 2)}%` }}
          />
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="text-sm font-medium hidden sm:inline">{receiver.name}</span>
        <SystemBadge system={receiver} />
      </div>

      {totalCount > 0 && (
        <Badge variant="secondary" className="ml-1 text-xs font-mono flex-shrink-0" data-testid="badge-progress">
          {completedCount}/{totalCount}
        </Badge>
      )}
    </div>
  );
}

interface StepCardProps {
  step: SimulationStep;
  stepNumber: number;
  expanded: boolean;
  onToggle: () => void;
  onCopy: (text: string) => void;
}

function StepCard({ step, stepNumber, expanded, onToggle, onCopy }: StepCardProps) {
  const statusIcon = {
    pending: <Clock className="w-4 h-4 text-muted-foreground" />,
    running: <Loader2 className="w-4 h-4 text-primary animate-spin" />,
    success: <CheckCircle2 className="w-4 h-4 text-green-500" />,
    error: <AlertCircle className="w-4 h-4 text-destructive" />,
  };

  const statusColor = {
    pending: "border-border/50",
    running: "border-primary/50",
    success: "border-green-500/30",
    error: "border-destructive/30",
  };

  return (
    <Card
      className={`border ${statusColor[step.status]} transition-colors`}
      data-testid={`step-card-${step.id}`}
    >
      <button
        type="button"
        className="w-full px-4 py-3 flex items-center justify-between gap-3 cursor-pointer select-none hover-elevate text-left bg-transparent border-0"
        onClick={onToggle}
        data-testid={`button-toggle-step-${step.id}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-mono text-muted-foreground w-6 text-center flex-shrink-0">{stepNumber}</span>
          {statusIcon[step.status]}
          <div className="min-w-0">
            <span className="text-sm font-medium" data-testid={`text-step-label-${step.id}`}>{step.label}</span>
            <p className="text-xs text-muted-foreground truncate">{step.detail}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {step.timestamp && (
            <span className="text-xs text-muted-foreground font-mono">
              {new Date(step.timestamp).toLocaleTimeString()}
            </span>
          )}
          {step.payload ? (
            expanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />
          ) : null}
        </div>
      </button>

      {expanded && step.payload && (
        <div className="border-t">
          <div className="px-4 py-1.5 bg-muted/20 flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Payload</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); onCopy(step.payload!); }} data-testid={`button-copy-step-${step.id}`}>
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy payload</TooltipContent>
            </Tooltip>
          </div>
          <div className="overflow-auto max-h-72 font-mono text-sm">
            {step.payload.split("\n").map((line, idx) => (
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
        </div>
      )}
    </Card>
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
