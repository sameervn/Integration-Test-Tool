import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Switch as ToggleSwitch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import ConnectionDialog from "@/components/connection-dialog";
import MiddlewareConnectDialog from "@/components/middleware-connect-dialog";
import type { MiddlewareConnectionConfig } from "@/components/middleware-connect-dialog";
import { saveRecord } from "@/lib/analytics-store";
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
  ShieldCheck,
  GitBranch,
  TriangleAlert,
  Plug,
  Network,
  Upload,
  FileUp,
} from "lucide-react";
import {
  systems,
  middlewares,
  getSystemById,
  getMiddlewareById,
  getInterfacesForSystems,
  transformPayload,
  generateFieldMappings,
  validateInterface,
  type SystemDefinition,
  type MiddlewareDefinition,
  type IntegrationInterface,
  type SamplePayload,
  type SimulationStep,
  type FieldMapping,
  type InterfaceValidation,
} from "@/lib/systems-data";

export default function SimulationPage() {
  const [senderId, setSenderId] = useState("");
  const [receiverId, setReceiverId] = useState("");
  const [senderFormatId, setSenderFormatId] = useState("");
  const [receiverFormatId, setReceiverFormatId] = useState("");
  const [selectedPayloadId, setSelectedPayloadId] = useState("");
  const [middlewareEnabled, setMiddlewareEnabled] = useState(false);
  const [middlewareId, setMiddlewareId] = useState("");
  const [simulationSteps, setSimulationSteps] = useState<SimulationStep[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [fieldMappings, setFieldMappings] = useState<FieldMapping[]>([]);
  const [validationResults, setValidationResults] = useState<InterfaceValidation[]>([]);
  const [showMappingPanel, setShowMappingPanel] = useState(false);
  const [connectDialogOpen, setConnectDialogOpen] = useState(false);
  const [connectDialogSystem, setConnectDialogSystem] = useState<"sender" | "receiver">("sender");
  const [customPayload, setCustomPayload] = useState<{ content: string; name: string; source: "system" | "paste" | "upload" } | null>(null);
  const [mwConnectOpen, setMwConnectOpen] = useState(false);
  const [mwConnectionConfig, setMwConnectionConfig] = useState<MiddlewareConnectionConfig | null>(null);
  const [selectedInterfaceId, setSelectedInterfaceId] = useState("");
  const [receiverConnectionName, setReceiverConnectionName] = useState<string | null>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const cancelRef = useRef(false);

  const senderSystem = senderId ? getSystemById(senderId) : undefined;
  const receiverSystem = receiverId ? getSystemById(receiverId) : undefined;
  const senderFormat = senderSystem?.dataFormats.find((f) => f.id === senderFormatId);
  const receiverFormat = receiverSystem?.dataFormats.find((f) => f.id === receiverFormatId);
  const filteredPayloads = senderSystem
    ? senderFormatId
      ? senderSystem.samplePayloads.filter((p) => p.dataFormatId === senderFormatId)
      : senderSystem.samplePayloads
    : [];
  const selectedPayload = selectedPayloadId === "custom-payload" && customPayload
    ? { id: "custom-payload", name: customPayload.name, description: "Loaded from system", content: customPayload.content, messageType: "Custom" } as SamplePayload
    : senderSystem?.samplePayloads.find((p) => p.id === selectedPayloadId);
  const middleware = middlewareId ? getMiddlewareById(middlewareId) : undefined;
  const availableInterfaces = senderId && receiverId && middlewareEnabled
    ? getInterfacesForSystems(senderId, receiverId)
    : [];
  const selectedInterface = availableInterfaces.find((i) => i.id === selectedInterfaceId);

  const handleOpenConnect = useCallback((which: "sender" | "receiver") => {
    setConnectDialogSystem(which);
    setConnectDialogOpen(true);
  }, []);

  const [showPastePanel, setShowPastePanel] = useState(false);
  const [pasteContent, setPasteContent] = useState("");

  const handleDataLoaded = useCallback((payload: string, connectionName: string) => {
    if (connectDialogSystem === "sender") {
      setCustomPayload({ content: payload, name: connectionName, source: "system" });
      setSelectedPayloadId("custom-payload");
    } else {
      setReceiverConnectionName(connectionName);
      toast({ title: "Receiver connected", description: `Connected to ${connectionName}. Simulation will target this endpoint.` });
    }
  }, [connectDialogSystem, toast]);

  const handlePastePayload = useCallback(() => {
    if (!pasteContent.trim()) return;
    setCustomPayload({ content: pasteContent, name: "Pasted Payload", source: "paste" });
    setSelectedPayloadId("custom-payload");
    setPasteContent("");
    setShowPastePanel(false);
    toast({ title: "Payload loaded", description: `Custom payload (${pasteContent.length.toLocaleString()} chars) ready for simulation.` });
  }, [pasteContent, toast]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (!content) return;
      setCustomPayload({ content, name: file.name, source: "upload" });
      setSelectedPayloadId("custom-payload");
      toast({ title: "File loaded", description: `${file.name} (${content.length.toLocaleString()} chars) ready for simulation.` });
    };
    reader.readAsText(file);
    e.target.value = "";
  }, [toast]);

  useEffect(() => {
    cancelRef.current = true;
    setIsRunning(false);
    setSenderFormatId("");
    setSimulationSteps([]);
    setExpandedStep(null);
    setFieldMappings([]);
    setValidationResults([]);
    setShowMappingPanel(false);
    if (pendingTestPayloadRef.current) {
      const pending = pendingTestPayloadRef.current;
      pendingTestPayloadRef.current = null;
      setCustomPayload({ content: pending.content, name: pending.name, source: "system" });
      setSelectedPayloadId("custom-payload");
    } else {
      setSelectedPayloadId("");
      setCustomPayload(null);
    }
  }, [senderId]);

  useEffect(() => {
    setReceiverFormatId("");
    setSelectedInterfaceId("");
    setReceiverConnectionName(null);
  }, [receiverId]);

  useEffect(() => {
    setSelectedPayloadId("");
    setCustomPayload(null);
    setSimulationSteps([]);
    setExpandedStep(null);
    setFieldMappings([]);
    setValidationResults([]);
    setShowMappingPanel(false);
  }, [senderFormatId]);

  useEffect(() => {
    cancelRef.current = true;
    setIsRunning(false);
    setSimulationSteps([]);
    setExpandedStep(null);
    setFieldMappings([]);
    setValidationResults([]);
    setShowMappingPanel(false);
  }, [receiverId, selectedPayloadId, middlewareEnabled, middlewareId]);

  useEffect(() => {
    setMwConnectionConfig(null);
    setSelectedInterfaceId("");
  }, [middlewareId]);

  useEffect(() => {
    return () => { cancelRef.current = true; };
  }, []);

  const pendingTestPayloadRef = useRef<{ content: string; name: string } | null>(null);

  useEffect(() => {
    const testPayload = sessionStorage.getItem("simulation-test-payload");
    const testName = sessionStorage.getItem("simulation-test-name");
    if (testPayload && testName) {
      sessionStorage.removeItem("simulation-test-payload");
      sessionStorage.removeItem("simulation-test-name");
      if (!senderId) {
        pendingTestPayloadRef.current = { content: testPayload, name: testName };
        const isXml = testPayload.trim().startsWith("<");
        setSenderId(isXml ? "sap-erp" : "salesforce");
      } else {
        setCustomPayload({ content: testPayload, name: testName });
        setSelectedPayloadId("custom-payload");
      }
    }
  }, []);

  useEffect(() => {
    if (senderSystem && receiverSystem && selectedPayload && middlewareEnabled && middleware) {
      const mappings = generateFieldMappings(selectedPayload.content, senderSystem, receiverSystem);
      setFieldMappings(mappings);
      const validations = validateInterface(senderSystem, receiverSystem, mappings, middleware.name);
      setValidationResults(validations);
      setShowMappingPanel(true);
    } else {
      setFieldMappings([]);
      setValidationResults([]);
      setShowMappingPanel(false);
    }
  }, [senderSystem, receiverSystem, selectedPayload, middlewareEnabled, middleware]);

  const runSimulation = useCallback(async () => {
    if (!senderSystem || !receiverSystem || !selectedPayload) {
      toast({ title: "Missing selection", description: "Please select sender, receiver, and a payload.", variant: "destructive" });
      return;
    }

    cancelRef.current = false;
    setIsRunning(true);
    setShowMappingPanel(false);

    const steps: SimulationStep[] = [
      {
        id: "step-1",
        label: `${senderSystem.name}: Prepare Outbound Message`,
        status: "pending",
        detail: `Serializing ${selectedPayload.messageType} payload from ${senderSystem.name}${senderFormat ? ` via ${senderFormat.name} (${senderFormat.protocol})` : ""}`,
        payload: selectedPayload.content,
      },
      {
        id: "step-2",
        label: "Message Validation",
        status: "pending",
        detail: `Validating ${senderSystem.payloadFormat.toUpperCase()} structure and required fields${senderFormat ? ` for ${senderFormat.name} format` : ""}`,
      },
    ];

    if (middlewareEnabled && middleware) {
      steps.push(
        {
          id: "step-mw-receive",
          label: `${middleware.name}: Receive Message`,
          status: "pending",
          detail: `${middleware.name}${mwConnectionConfig ? ` [${mwConnectionConfig.name}]` : ""} adapter receiving inbound ${senderSystem.payloadFormat.toUpperCase()} from ${senderSystem.name}${senderFormat ? ` (${senderFormat.name})` : ""}${selectedInterface ? ` — Interface: ${selectedInterface.name}` : ""}`,
          stepType: "middleware",
        },
        {
          id: "step-mw-validate",
          label: `${middleware.name}: Interface Validation`,
          status: "pending",
          detail: `Validating interface contract and field mapping between ${senderSystem.name} → ${receiverSystem.name}`,
          stepType: "middleware",
        },
        {
          id: "step-mw-map",
          label: `${middleware.name}: Field Mapping & Transform`,
          status: "pending",
          detail: `Applying ${fieldMappings.filter((m) => m.status === "mapped").length} field mappings, ${fieldMappings.filter((m) => m.status === "default").length} pass-through`,
          stepType: "middleware",
        },
        {
          id: "step-mw-route",
          label: `${middleware.name}: Route to Target`,
          status: "pending",
          detail: `Routing transformed message to ${receiverSystem.name}${receiverFormat ? ` (${receiverFormat.name})` : ""} via ${middleware.name}`,
          stepType: "middleware",
        }
      );
    } else {
      steps.push(
        {
          id: "step-3",
          label: "Payload Transformation",
          status: "pending",
          detail: `Converting from ${senderSystem.payloadFormat.toUpperCase()}${senderFormat ? ` [${senderFormat.name}]` : ""} (${senderSystem.name}) to ${receiverSystem.payloadFormat.toUpperCase()}${receiverFormat ? ` [${receiverFormat.name}]` : ""} (${receiverSystem.name})`,
        },
        {
          id: "step-4",
          label: "Message Routing",
          status: "pending",
          detail: `Routing message to ${receiverSystem.name} endpoint${receiverFormat ? ` via ${receiverFormat.name} (${receiverFormat.protocol})` : ""}`,
        }
      );
    }

    steps.push(
      {
        id: "step-receive",
        label: `${receiverSystem.name}: Receive & Process`,
        status: "pending",
        detail: `${receiverSystem.name}${receiverConnectionName ? ` [${receiverConnectionName}]` : ""} processing inbound ${receiverSystem.payloadFormat.toUpperCase()} message${receiverFormat ? ` via ${receiverFormat.name} (${receiverFormat.protocol})` : ""}`,
      },
      {
        id: "step-ack",
        label: "Acknowledgment",
        status: "pending",
        detail: middlewareEnabled && middleware
          ? `${receiverSystem.name} sends ACK via ${middleware.name} back to ${senderSystem.name}`
          : `${receiverSystem.name} sends acknowledgment back to ${senderSystem.name}`,
      }
    );

    setSimulationSteps([...steps]);

    const baseDelay = 600;
    let transformedPayload = "";

    for (let i = 0; i < steps.length; i++) {
      if (cancelRef.current) break;

      steps[i].status = "running";
      steps[i].timestamp = Date.now();
      setSimulationSteps([...steps]);
      setExpandedStep(steps[i].id);

      const delay = steps[i].stepType === "middleware" ? baseDelay + 400 : baseDelay + Math.random() * 400;
      await sleep(delay);
      if (cancelRef.current) break;

      if (steps[i].id === "step-mw-validate") {
        const hasFail = validationResults.some((v) => v.status === "fail");
        const hasWarn = validationResults.some((v) => v.status === "warn");
        const overallStatus = hasFail ? "FAILED" : hasWarn ? "PASSED WITH WARNINGS" : "PASSED";
        const valSummary = validationResults.map((v) => {
          const icon = v.status === "pass" ? "PASS" : v.status === "warn" ? "WARN" : "FAIL";
          return `[${icon}] ${v.label}: ${v.detail}`;
        }).join("\n");
        steps[i].payload = `Interface Validation Report\n${"=".repeat(40)}\nMiddleware: ${middleware!.name}${mwConnectionConfig ? ` (${mwConnectionConfig.name})` : ""}${mwConnectionConfig?.environment ? `\nEnvironment: ${mwConnectionConfig.environment}` : ""}${selectedInterface ? `\nInterface: ${selectedInterface.name}\nProtocol: ${selectedInterface.protocol}` : ""}\nSource: ${senderSystem.name} (${senderSystem.payloadFormat.toUpperCase()})\nTarget: ${receiverSystem.name} (${receiverSystem.payloadFormat.toUpperCase()})\nResult: ${overallStatus}\n${"=".repeat(40)}\n\n${valSummary}`;

        if (hasFail) {
          steps[i].status = "error";
          steps[i].detail = `Interface validation FAILED — ${validationResults.filter((v) => v.status === "fail").length} check(s) failed`;
          setSimulationSteps([...steps]);
          setIsRunning(false);
          const failTime = steps[i].timestamp && steps[0].timestamp ? steps[i].timestamp! - steps[0].timestamp! : 0;
          saveRecord({
            id: `sim-${Date.now()}`,
            timestamp: Date.now(),
            senderSystemId: senderSystem.id,
            senderSystemName: senderSystem.name,
            receiverSystemId: receiverSystem.id,
            receiverSystemName: receiverSystem.name,
            interfaceId: selectedInterface?.id || null,
            interfaceName: selectedInterface?.name || null,
            middlewareId: middleware?.id || null,
            middlewareName: middleware?.name || null,
            messageType: selectedPayload.messageType || null,
            status: "error",
            durationMs: failTime,
            payloadFormat: senderSystem.payloadFormat.toUpperCase(),
          });
          toast({ title: "Validation failed", description: "Interface validation failed. Review the validation report for details.", variant: "destructive" });
          return;
        }
      }

      if (steps[i].id === "step-mw-map") {
        try {
          transformedPayload = transformPayload(selectedPayload.content, senderSystem, receiverSystem);
          steps[i].payload = transformedPayload;
        } catch {
          transformedPayload = selectedPayload.content;
          steps[i].payload = transformedPayload;
        }

        const mappingSummary = fieldMappings.slice(0, 15).map((m) => {
          const icon = m.status === "mapped" ? "[M]" : m.status === "default" ? "[D]" : "[U]";
          return `${icon} ${m.sourceField}  →  ${m.targetField}  (${m.transformation})`;
        }).join("\n");
        const extraCount = fieldMappings.length - 15;
        steps[i].payload = `Field Mapping Report (${middleware!.name})\n${"=".repeat(40)}\nTotal fields: ${fieldMappings.length}\nMapped: ${fieldMappings.filter((f) => f.status === "mapped").length} | Default: ${fieldMappings.filter((f) => f.status === "default").length} | Unmapped: ${fieldMappings.filter((f) => f.status === "unmapped").length}\n${"=".repeat(40)}\n\n${mappingSummary}${extraCount > 0 ? `\n... and ${extraCount} more fields` : ""}\n\n${"=".repeat(40)}\nTransformed Payload:\n${"=".repeat(40)}\n${transformedPayload}`;
      }

      if (steps[i].id === "step-3") {
        try {
          transformedPayload = transformPayload(selectedPayload.content, senderSystem, receiverSystem);
          steps[i].payload = transformedPayload;
        } catch {
          transformedPayload = selectedPayload.content;
          steps[i].payload = transformedPayload;
        }
      }

      if (steps[i].id === "step-mw-route") {
        steps[i].payload = JSON.stringify({
          routingDecision: {
            middleware: middleware!.name,
            sourceSystem: senderSystem.name,
            targetSystem: receiverSystem.name,
            targetEndpoint: receiverConnectionName ? `${receiverConnectionName} (live)` : `${receiverSystem.id}.adapter.endpoint`,
            protocol: receiverFormat ? receiverFormat.protocol : (receiverSystem.payloadFormat === "xml" ? "SOAP/HTTP" : "REST/HTTPS"),
            sourceDataFormat: senderFormat?.name || "Default",
            targetDataFormat: receiverFormat?.name || "Default",
            correlationId: `CORR-${Date.now()}`,
          },
        }, null, 2);
      }

      if (steps[i].id === "step-receive") {
        steps[i].payload = transformedPayload || steps.find((s) => s.id === "step-3")?.payload;
      }

      if (steps[i].id === "step-ack") {
        const totalTime = steps.reduce((acc, s) => {
          if (s.timestamp && steps[0].timestamp) return Math.max(acc, s.timestamp - steps[0].timestamp);
          return acc;
        }, 0);
        steps[i].payload = JSON.stringify({
          status: "ACK",
          messageId: `MSG-${Date.now()}`,
          timestamp: new Date().toISOString(),
          result: "SUCCESS",
          targetSystem: receiverSystem.name,
          ...(middlewareEnabled && middleware ? {
            middleware: middleware.name,
            validationStatus: validationResults.some((v) => v.status === "warn") ? "PASSED_WITH_WARNINGS" : "PASSED",
            mappedFields: fieldMappings.filter((f) => f.status === "mapped").length,
            unmappedFields: fieldMappings.filter((f) => f.status === "unmapped").length,
          } : {}),
          processingTime: `${totalTime}ms`,
        }, null, 2);
      }

      steps[i].status = "success";
      setSimulationSteps([...steps]);
    }

    setIsRunning(false);

    if (!cancelRef.current) {
      const totalDuration = steps[steps.length - 1]?.timestamp && steps[0]?.timestamp
        ? steps[steps.length - 1].timestamp! - steps[0].timestamp!
        : 0;
      saveRecord({
        id: `sim-${Date.now()}`,
        timestamp: Date.now(),
        senderSystemId: senderSystem.id,
        senderSystemName: senderSystem.name,
        receiverSystemId: receiverSystem.id,
        receiverSystemName: receiverSystem.name,
        interfaceId: selectedInterface?.id || null,
        interfaceName: selectedInterface?.name || null,
        middlewareId: middlewareEnabled && middleware ? middleware.id : null,
        middlewareName: middlewareEnabled && middleware ? middleware.name : null,
        messageType: selectedPayload.messageType || null,
        status: "success",
        durationMs: totalDuration,
        payloadFormat: senderSystem.payloadFormat.toUpperCase(),
      });
      toast({ title: "Simulation complete", description: `Message delivered from ${senderSystem.name} to ${receiverSystem.name}${middlewareEnabled && middleware ? ` via ${middleware.name}` : ""}.` });
    }
  }, [senderSystem, receiverSystem, selectedPayload, senderFormat, receiverFormat, middlewareEnabled, middleware, selectedInterface, mwConnectionConfig, receiverConnectionName, fieldMappings, validationResults, toast]);

  const handleReset = useCallback(() => {
    cancelRef.current = true;
    setIsRunning(false);
    setSimulationSteps([]);
    setExpandedStep(null);
    if (senderSystem && receiverSystem && selectedPayload && middlewareEnabled && middleware) {
      setShowMappingPanel(true);
    }
  }, [senderSystem, receiverSystem, selectedPayload, middlewareEnabled, middleware]);

  const handleCopy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied", description: "Payload copied to clipboard." });
    } catch {
      toast({ title: "Copy failed", description: "Unable to write to clipboard.", variant: "destructive" });
    }
  }, [toast]);

  const handleSendToCompare = useCallback(() => {
    const sourceStep = simulationSteps.find((s) => s.id === "step-1");
    const transformStep = simulationSteps.find((s) => s.id === "step-mw-map" || s.id === "step-3");
    if (!sourceStep?.payload || !transformStep?.payload) return;

    let transformedContent = transformStep.payload;
    if (transformStep.id === "step-mw-map" && transformedContent.includes("Transformed Payload:")) {
      const marker = "Transformed Payload:\n" + "=".repeat(40) + "\n";
      const idx = transformedContent.indexOf(marker);
      if (idx >= 0) transformedContent = transformedContent.slice(idx + marker.length);
    }

    sessionStorage.setItem("compare-left", sourceStep.payload);
    sessionStorage.setItem("compare-right", transformedContent);
    const isXml = sourceStep.payload.trim().startsWith("<") || transformedContent.trim().startsWith("<");
    sessionStorage.setItem("compare-format", isXml ? "xml" : "json");
    navigate("/compare");
    toast({ title: "Sent to Compare", description: "Source and transformed payloads loaded into Compare." });
  }, [simulationSteps, navigate, toast]);

  const categories = [...new Set(systems.map((s) => s.category))];
  const hasTransform = simulationSteps.some((s) => (s.id === "step-mw-map" || s.id === "step-3") && s.payload);
  const isComplete = simulationSteps.length > 0 && simulationSteps.every((s) => s.status === "success");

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
                {senderSystem && senderSystem.dataFormats.length > 0 && (
                  <Select value={senderFormatId} onValueChange={setSenderFormatId}>
                    <SelectTrigger className="mt-1.5" data-testid="select-sender-format">
                      <SelectValue placeholder="All data formats" />
                    </SelectTrigger>
                    <SelectContent>
                      {senderSystem.dataFormats.map((fmt) => (
                        <SelectItem key={fmt.id} value={fmt.id} data-testid={`sender-format-${fmt.id}`}>
                          <span className="flex items-center gap-2">
                            <span className="font-medium">{fmt.name}</span>
                            <span className="text-xs text-muted-foreground">({fmt.protocol})</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {senderFormat && (
                  <p className="text-[11px] text-muted-foreground mt-1">{senderFormat.description}</p>
                )}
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
                {receiverSystem && receiverSystem.dataFormats.length > 0 && (
                  <Select value={receiverFormatId} onValueChange={setReceiverFormatId}>
                    <SelectTrigger className="mt-1.5" data-testid="select-receiver-format">
                      <SelectValue placeholder="All data formats" />
                    </SelectTrigger>
                    <SelectContent>
                      {receiverSystem.dataFormats.map((fmt) => (
                        <SelectItem key={fmt.id} value={fmt.id} data-testid={`receiver-format-${fmt.id}`}>
                          <span className="flex items-center gap-2">
                            <span className="font-medium">{fmt.name}</span>
                            <span className="text-xs text-muted-foreground">({fmt.protocol})</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {receiverFormat && (
                  <p className="text-[11px] text-muted-foreground mt-1">{receiverFormat.description}</p>
                )}
                {receiverSystem && (
                  <Button
                    variant={receiverConnectionName ? "default" : "outline"}
                    size="sm"
                    className="mt-1.5 w-full"
                    onClick={() => handleOpenConnect("receiver")}
                    data-testid="button-connect-receiver"
                  >
                    <Plug className="w-4 h-4 mr-1.5" />
                    {receiverConnectionName || `Connect to ${receiverSystem.name}`}
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-2">
              <ToggleSwitch
                checked={middlewareEnabled}
                onCheckedChange={setMiddlewareEnabled}
                data-testid="switch-middleware"
              />
              <label className="text-sm font-medium cursor-pointer" onClick={() => setMiddlewareEnabled(!middlewareEnabled)}>
                Middleware Interface
              </label>
            </div>

            {middlewareEnabled && (
              <div className="flex items-center gap-2">
                <Select value={middlewareId} onValueChange={setMiddlewareId}>
                  <SelectTrigger className="w-52" data-testid="select-middleware">
                    <SelectValue placeholder="Select middleware..." />
                  </SelectTrigger>
                  <SelectContent>
                    {middlewares.map((mw) => (
                      <SelectItem key={mw.id} value={mw.id} data-testid={`middleware-${mw.id}`}>
                        <span className="flex items-center gap-2">
                          <MiddlewareBadge middleware={mw} small />
                          {mw.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {middleware && (
                  <Button
                    variant={mwConnectionConfig ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMwConnectOpen(true)}
                    data-testid="button-connect-middleware"
                  >
                    <Plug className="w-4 h-4 mr-1.5" />
                    {mwConnectionConfig ? mwConnectionConfig.name : "Connect"}
                  </Button>
                )}
              </div>
            )}
          </div>

          {middlewareEnabled && middleware && availableInterfaces.length > 0 && (
            <div className="mt-3">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">
                Integration Interface
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                <Select value={selectedInterfaceId} onValueChange={setSelectedInterfaceId}>
                  <SelectTrigger className="w-80" data-testid="select-interface">
                    <SelectValue placeholder="Select interface to test..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableInterfaces.map((iface) => (
                      <SelectItem key={iface.id} value={iface.id} data-testid={`interface-${iface.id}`}>
                        <span className="flex flex-col">
                          <span className="font-medium">{iface.name}</span>
                          <span className="text-xs text-muted-foreground">{iface.protocol}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {mwConnectionConfig && (
                  <Badge variant="secondary" className="text-xs">
                    <Plug className="w-3 h-3 mr-1" />
                    {mwConnectionConfig.name}
                    {mwConnectionConfig.environment ? ` (${mwConnectionConfig.environment})` : ""}
                  </Badge>
                )}
              </div>
              {selectedInterface && (
                <div className="mt-1.5 flex items-start gap-4 text-[11px] text-muted-foreground">
                  <span>{selectedInterface.description}</span>
                  <Badge variant="outline" className="text-[10px] flex-shrink-0">
                    {selectedInterface.sourceFormat} → {selectedInterface.targetFormat}
                  </Badge>
                </div>
              )}
            </div>
          )}

          {middlewareEnabled && middleware && senderId && receiverId && availableInterfaces.length === 0 && (
            <div className="mt-3 text-xs text-muted-foreground italic flex items-center gap-1.5">
              <Network className="w-3.5 h-3.5" />
              No predefined interfaces for {senderSystem?.name} → {receiverSystem?.name}. Simulation will use generic mapping.
            </div>
          )}

          {senderSystem && (
            <div className="mt-4">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">
                Payload Source
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {filteredPayloads.map((p) => (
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
                {filteredPayloads.length === 0 && senderFormatId && (
                  <span className="text-xs text-muted-foreground italic">No sample payloads for this format</span>
                )}
                <div className="h-6 w-px bg-border mx-1" />
                <Button
                  variant={selectedPayloadId === "custom-payload" && customPayload?.source === "system" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleOpenConnect("sender")}
                  data-testid="button-connect-sender"
                >
                  <Plug className="w-4 h-4 mr-1.5" />
                  Load from System
                </Button>
                <label>
                  <input type="file" className="hidden" accept=".xml,.json,.txt,.csv,.yaml,.yml" onChange={handleFileUpload} data-testid="input-upload-payload" />
                  <Button variant="outline" size="sm" asChild>
                    <span data-testid="button-upload-payload"><Upload className="w-4 h-4 mr-1.5" /> Upload File</span>
                  </Button>
                </label>
                <Button
                  variant={showPastePanel ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowPastePanel((v) => !v)}
                  data-testid="button-paste-payload"
                >
                  <FileUp className="w-4 h-4 mr-1.5" />
                  Paste
                </Button>
              </div>
              {showPastePanel && (
                <div className="mt-2 space-y-2">
                  <Textarea
                    placeholder="Paste your XML, JSON, or any payload here..."
                    value={pasteContent}
                    onChange={(e) => setPasteContent(e.target.value)}
                    rows={4}
                    className="font-mono text-xs"
                    data-testid="textarea-paste-payload"
                  />
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={handlePastePayload} disabled={!pasteContent.trim()} data-testid="button-use-pasted">
                      Use Payload
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => { setShowPastePanel(false); setPasteContent(""); }}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
              {selectedPayload && selectedPayloadId !== "custom-payload" && (
                <p className="text-xs text-muted-foreground mt-1.5">
                  {selectedPayload.description} ({selectedPayload.messageType})
                </p>
              )}
              {selectedPayloadId === "custom-payload" && customPayload && (
                <p className="text-xs text-muted-foreground mt-1.5" data-testid="text-custom-payload-info">
                  <Badge variant="outline" className="text-[10px] mr-1.5">Custom</Badge>
                  {customPayload.name} ({customPayload.content.length.toLocaleString()} chars)
                </p>
              )}
            </div>
          )}

          <div className="mt-4 flex items-center gap-2">
            <Button
              onClick={runSimulation}
              disabled={!senderId || !receiverId || !selectedPayloadId || isRunning || (middlewareEnabled && !middlewareId)}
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
                {isComplete && hasTransform && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleSendToCompare}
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
          <FlowDiagram
            sender={senderSystem}
            receiver={receiverSystem}
            middleware={middlewareEnabled ? middleware : undefined}
            steps={simulationSteps}
          />
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="p-4">
          {showMappingPanel && fieldMappings.length > 0 && (
            <MappingValidationPanel
              mappings={fieldMappings}
              validations={validationResults}
              senderSystem={senderSystem!}
              receiverSystem={receiverSystem!}
              middleware={middleware!}
            />
          )}

          {simulationSteps.length === 0 && senderId && receiverId && selectedPayloadId && (!middlewareEnabled || middlewareId) ? (
            <div className="text-center py-16">
              <Zap className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Click "Run Simulation" to start the end-to-end flow</p>
            </div>
          ) : simulationSteps.length === 0 && !showMappingPanel ? (
            <div className="text-center py-16">
              <Send className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                Select sender, receiver, and a payload to simulate an end-to-end message flow
              </p>
            </div>
          ) : null}

          {simulationSteps.length > 0 && (
            <div className="space-y-2 mt-4">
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

      {(senderSystem || receiverSystem) && (
        <ConnectionDialog
          open={connectDialogOpen}
          onOpenChange={setConnectDialogOpen}
          system={(connectDialogSystem === "sender" ? senderSystem : receiverSystem)!}
          onDataLoaded={handleDataLoaded}
        />
      )}

      {middleware && (
        <MiddlewareConnectDialog
          open={mwConnectOpen}
          onOpenChange={setMwConnectOpen}
          middleware={middleware}
          onConnected={setMwConnectionConfig}
        />
      )}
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

function MiddlewareBadge({ middleware, small }: { middleware: MiddlewareDefinition; small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center font-bold text-white rounded-md flex-shrink-0 ${middleware.color} ${
        small ? "w-5 h-5 text-[9px]" : "w-7 h-7 text-[10px]"
      }`}
    >
      {middleware.icon}
    </span>
  );
}

function FlowDiagram({
  sender,
  receiver,
  middleware,
  steps,
}: {
  sender?: SystemDefinition;
  receiver?: SystemDefinition;
  middleware?: MiddlewareDefinition;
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

      {middleware ? (() => {
        const receiveIdx = steps.findIndex((s) => s.id === "step-receive");
        const leftTotal = receiveIdx > 0 ? receiveIdx : 1;
        const leftDone = Math.min(completedCount, leftTotal);
        const leftPct = totalCount > 0 ? (leftDone / leftTotal) * 100 : 0;
        const rightDone = receiveIdx >= 0 && completedCount > receiveIdx;
        const hasError = steps.some((s) => s.status === "error");

        return (
          <>
            <div className="flex-1 relative h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={`absolute left-0 top-0 h-full rounded-full transition-all duration-500 ${
                  hasError ? "bg-destructive" : leftDone >= leftTotal && leftTotal > 0 ? "bg-green-500" : isRunning ? "bg-primary" : "bg-muted-foreground/30"
                }`}
                style={{ width: `${leftPct}%` }}
              />
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0 px-2 py-1 rounded-md border bg-muted/40" data-testid="flow-middleware-badge">
              <MiddlewareBadge middleware={middleware} small />
              <span className="text-xs font-medium hidden sm:inline">{middleware.name}</span>
            </div>

            <div className="flex-1 relative h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={`absolute left-0 top-0 h-full rounded-full transition-all duration-500 ${
                  isComplete ? "bg-green-500" : rightDone && isRunning ? "bg-primary" : "bg-muted-foreground/30"
                }`}
                style={{ width: `${isComplete ? 100 : rightDone ? 50 : 0}%` }}
              />
            </div>
          </>
        );
      })() : (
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
      )}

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

function MappingValidationPanel({
  mappings,
  validations,
  senderSystem,
  receiverSystem,
  middleware,
}: {
  mappings: FieldMapping[];
  validations: InterfaceValidation[];
  senderSystem: SystemDefinition;
  receiverSystem: SystemDefinition;
  middleware: MiddlewareDefinition;
}) {
  const [showAllMappings, setShowAllMappings] = useState(false);
  const displayMappings = showAllMappings ? mappings : mappings.slice(0, 8);
  const mapped = mappings.filter((m) => m.status === "mapped").length;
  const defaulted = mappings.filter((m) => m.status === "default").length;

  return (
    <div className="space-y-4 mb-4" data-testid="mapping-validation-panel">
      <Card className="border">
        <div className="px-4 py-3 border-b bg-muted/20">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold">Interface Validation</span>
            <Badge variant="secondary" className="text-xs ml-auto">
              {middleware.name}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {senderSystem.name} ({senderSystem.payloadFormat.toUpperCase()}) → {receiverSystem.name} ({receiverSystem.payloadFormat.toUpperCase()})
          </p>
        </div>
        <div className="p-4 space-y-2">
          {validations.map((v, idx) => (
            <div key={idx} className="flex items-start gap-2.5" data-testid={`validation-${idx}`}>
              {v.status === "pass" && <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />}
              {v.status === "warn" && <TriangleAlert className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />}
              {v.status === "fail" && <AlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />}
              <div className="min-w-0">
                <span className="text-sm font-medium">{v.label}</span>
                <p className="text-xs text-muted-foreground">{v.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="border">
        <div className="px-4 py-3 border-b bg-muted/20">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold">Field Mapping</span>
            <div className="ml-auto flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">{mapped} mapped</Badge>
              <Badge variant="secondary" className="text-xs">{defaulted} default</Badge>
            </div>
          </div>
        </div>
        <div className="divide-y">
          <div className="grid grid-cols-[1fr_auto_1fr_1fr] gap-2 px-4 py-2 bg-muted/30 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <span>Source Field</span>
            <span></span>
            <span>Target Field</span>
            <span>Transform</span>
          </div>
          {displayMappings.map((m, idx) => (
            <div
              key={idx}
              className="grid grid-cols-[1fr_auto_1fr_1fr] gap-2 px-4 py-2 items-center text-sm"
              data-testid={`mapping-row-${idx}`}
            >
              <span className="font-mono text-xs truncate" title={m.sourceField}>{m.sourceField}</span>
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
              <span className="font-mono text-xs truncate" title={m.targetField}>{m.targetField}</span>
              <div className="flex items-center gap-1.5">
                <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${
                  m.status === "mapped" ? "bg-green-500" : m.status === "default" ? "bg-yellow-500" : "bg-red-500"
                }`} />
                <span className="text-xs text-muted-foreground truncate">{m.transformation}</span>
              </div>
            </div>
          ))}
        </div>
        {mappings.length > 8 && (
          <div className="px-4 py-2 border-t">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAllMappings(!showAllMappings)}
              data-testid="button-toggle-all-mappings"
            >
              {showAllMappings ? "Show less" : `Show all ${mappings.length} mappings`}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

interface StepCardProps {
  step: SimulationStep & { stepType?: string };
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
          {step.stepType === "middleware" && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 flex-shrink-0">MW</Badge>
          )}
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
