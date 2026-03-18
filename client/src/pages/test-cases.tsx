import { useState, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Upload,
  FileCode2,
  Copy,
  Download,
  ArrowLeftRight,
  Trash2,
  FileText,
  Send,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Filter,
  Play,
  Building2,
  FileSearch,
  Zap,
  Tag,
  ArrowRightLeft,
  Server,
  Clock,
  RefreshCw,
} from "lucide-react";
import {
  parseSchema,
  generateTestCases,
  type ParseResult,
  type GeneratedTestCase,
} from "@/lib/schema-parser";
import {
  s4hanaTestCases,
  s4hanaModules,
  parseDesignSpec,
  type S4HANATestCase,
  type DesignSpecTestCase,
} from "@/lib/s4hana-test-cases";
import { isBinaryDocFormat, extractTextFromFile } from "@/lib/doc-parser";
import { loadMigrationTestCases, deleteMigrationTestCase, clearMigrationTestCases, type MigrationTestCase } from "@/lib/analytics-store";

type TabMode = "schema" | "s4hana" | "designspec" | "migration";

export default function TestCasesPage() {
  const [activeTab, setActiveTab] = useState<TabMode>("s4hana");
  const [schemaContent, setSchemaContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [parseResult, setParsResult] = useState<ParseResult | null>(null);
  const [testCases, setTestCases] = useState<GeneratedTestCase[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [expandedCases, setExpandedCases] = useState<Set<string>>(new Set());
  const [activeFilter, setActiveFilter] = useState<"all" | "request" | "response" | "element">("all");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const specFileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const [s4ModuleFilter, setS4ModuleFilter] = useState("all");
  const [s4DirectionFilter, setS4DirectionFilter] = useState("all");
  const [s4ExpandedCases, setS4ExpandedCases] = useState<Set<string>>(new Set());
  const [s4SearchQuery, setS4SearchQuery] = useState("");

  const [specContent, setSpecContent] = useState("");
  const [specFileName, setSpecFileName] = useState("");
  const [specTestCases, setSpecTestCases] = useState<DesignSpecTestCase[]>([]);
  const [specExpandedCases, setSpecExpandedCases] = useState<Set<string>>(new Set());
  const [specError, setSpecError] = useState<string | null>(null);
  const [isSpecDragging, setIsSpecDragging] = useState(false);

  const [migrationTestCases, setMigrationTestCases] = useState<MigrationTestCase[]>(() => loadMigrationTestCases());
  const [migExpandedCases, setMigExpandedCases] = useState<Set<string>>(new Set());
  const refreshMigrationCases = useCallback(() => {
    setMigrationTestCases(loadMigrationTestCases());
  }, []);

  const handleFileLoad = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setSchemaContent(text);
      setFileName(file.name);
      setParseError(null);

      try {
        const result = parseSchema(text);
        setParsResult(result);
        const cases = generateTestCases(result);
        setTestCases(cases);
        setExpandedCases(new Set(cases.length <= 3 ? cases.map((c) => c.id) : [cases[0]?.id].filter(Boolean)));

        if (cases.length === 0) {
          setParseError("No elements or operations found in the schema. Make sure the file contains valid XSD or WSDL definitions.");
          toast({
            title: "No test cases",
            description: "The schema was parsed but no elements or operations were found.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Schema parsed",
            description: `Generated ${cases.length} test case${cases.length !== 1 ? "s" : ""} from ${file.name}`,
          });
        }
      } catch (err: any) {
        setParseError(err.message || "Failed to parse schema");
        setParsResult(null);
        setTestCases([]);
        toast({
          title: "Parse error",
          description: "Unable to parse the uploaded schema file.",
          variant: "destructive",
        });
      }
    };
    reader.onerror = () => {
      toast({ title: "Upload failed", description: "Unable to read the file.", variant: "destructive" });
    };
    reader.readAsText(file);
  }, [toast]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileLoad(file);
      e.target.value = "";
    }
  }, [handleFileLoad]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileLoad(file);
  }, [handleFileLoad]);

  const handleCopyPayload = useCallback(async (payload: string) => {
    try {
      await navigator.clipboard.writeText(payload);
      toast({ title: "Copied", description: "Payload copied to clipboard." });
    } catch {
      toast({ title: "Copy failed", description: "Unable to write to clipboard.", variant: "destructive" });
    }
  }, [toast]);

  const handleDownloadPayload = useCallback((name: string, payload: string, format: string) => {
    const ext = format.toLowerCase().includes("json") ? "json" : "xml";
    const mimeType = ext === "json" ? "application/json" : "application/xml";
    const blob = new Blob([payload], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name.replace(/[^a-zA-Z0-9-_]/g, "_")}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleSendToCompare = useCallback((payload: string, side: "left" | "right") => {
    sessionStorage.setItem(`compare-${side}`, payload);
    const isXml = payload.trim().startsWith("<");
    sessionStorage.setItem("compare-format", isXml ? "xml" : "json");
    navigate("/compare");
    toast({ title: "Sent to Compare", description: `Test case loaded into the ${side} panel.` });
  }, [navigate, toast]);

  const handleSendToSimulation = useCallback((payload: string, name: string) => {
    sessionStorage.setItem("simulation-test-payload", payload);
    sessionStorage.setItem("simulation-test-name", name);
    navigate("/simulation");
    toast({ title: "Sent to E2E Simulation", description: `"${name}" payload loaded for simulation.` });
  }, [navigate, toast]);

  const handleSendToMigration = useCallback((payload: string, name: string) => {
    sessionStorage.setItem("migration-test-payload", payload);
    sessionStorage.setItem("migration-test-name", name);
    navigate("/migration");
    toast({ title: "Sent to Migration Test", description: `"${name}" payload loaded for migration testing.` });
  }, [navigate, toast]);

  const toggleExpanded = useCallback((id: string) => {
    setExpandedCases((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleClear = useCallback(() => {
    setSchemaContent("");
    setFileName("");
    setParsResult(null);
    setTestCases([]);
    setParseError(null);
    setExpandedCases(new Set());
  }, []);

  const handleExpandAll = useCallback(() => {
    setExpandedCases(new Set(testCases.map((tc) => tc.id)));
  }, [testCases]);

  const handleCollapseAll = useCallback(() => {
    setExpandedCases(new Set());
  }, []);

  const toggleS4Expanded = useCallback((id: string) => {
    setS4ExpandedCases((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const processSpecText = useCallback((text: string, fileName: string) => {
    setSpecContent(text);
    setSpecFileName(fileName);
    setSpecError(null);

    try {
      const cases = parseDesignSpec(text);
      setSpecTestCases(cases);
      setSpecExpandedCases(new Set(cases.length <= 3 ? cases.map((c) => c.id) : [cases[0]?.id].filter(Boolean)));

      if (cases.length === 0) {
        setSpecError("No integration scenarios or message types detected in the document. Try adding sections with message types, interface names, or field definitions.");
        toast({ title: "No test cases", description: "Could not extract test cases from the document.", variant: "destructive" });
      } else {
        toast({ title: "Design spec parsed", description: `Generated ${cases.length} test case${cases.length !== 1 ? "s" : ""} from ${fileName}` });
      }
    } catch (err: any) {
      setSpecError(err.message || "Failed to parse design spec");
      setSpecTestCases([]);
      toast({ title: "Parse error", description: "Unable to parse the design specification.", variant: "destructive" });
    }
  }, [toast]);

  const handleSpecFileLoad = useCallback((file: File) => {
    if (isBinaryDocFormat(file.name)) {
      extractTextFromFile(file)
        .then((text) => {
          if (!text.trim()) {
            setSpecError("No text content could be extracted from the file.");
            toast({ title: "Empty document", description: "The file appears to contain no readable text.", variant: "destructive" });
            return;
          }
          processSpecText(text, file.name);
        })
        .catch(() => {
          setSpecError("Failed to extract text from the document. Make sure the file is a valid .docx or .pptx file.");
          toast({ title: "Extract failed", description: "Unable to read the document file.", variant: "destructive" });
        });
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        processSpecText(text, file.name);
      };
      reader.onerror = () => {
        toast({ title: "Upload failed", description: "Unable to read the file.", variant: "destructive" });
      };
      reader.readAsText(file);
    }
  }, [processSpecText, toast]);

  const handleSpecPaste = useCallback((text: string) => {
    if (!text.trim()) return;
    setSpecContent(text);
    setSpecFileName("Pasted content");
    setSpecError(null);

    try {
      const cases = parseDesignSpec(text);
      setSpecTestCases(cases);
      setSpecExpandedCases(new Set(cases.length <= 3 ? cases.map((c) => c.id) : [cases[0]?.id].filter(Boolean)));

      if (cases.length === 0) {
        setSpecError("No integration scenarios or message types detected. Try adding sections with message types, interface names, or field definitions.");
        toast({ title: "No test cases", description: "Could not extract test cases from the text.", variant: "destructive" });
      } else {
        toast({ title: "Design spec parsed", description: `Generated ${cases.length} test case${cases.length !== 1 ? "s" : ""}` });
      }
    } catch (err: any) {
      setSpecError(err.message || "Failed to parse");
      setSpecTestCases([]);
    }
  }, [toast]);

  const toggleSpecExpanded = useCallback((id: string) => {
    setSpecExpandedCases((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const filteredCases = activeFilter === "all"
    ? testCases
    : testCases.filter((tc) => tc.category === activeFilter);

  const categoryCounts = {
    all: testCases.length,
    request: testCases.filter((tc) => tc.category === "request").length,
    response: testCases.filter((tc) => tc.category === "response").length,
    element: testCases.filter((tc) => tc.category === "element").length,
  };

  const filteredS4Cases = s4hanaTestCases.filter((tc) => {
    if (s4ModuleFilter !== "all" && tc.module !== s4ModuleFilter) return false;
    if (s4DirectionFilter !== "all" && tc.direction !== s4DirectionFilter) return false;
    if (s4SearchQuery) {
      const q = s4SearchQuery.toLowerCase();
      return tc.name.toLowerCase().includes(q) || tc.description.toLowerCase().includes(q) || tc.messageType.toLowerCase().includes(q) || tc.tags.some((t) => t.includes(q));
    }
    return true;
  });

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xsd,.wsdl,.xml"
        className="hidden"
        onChange={handleFileInputChange}
        data-testid="input-schema-file"
      />
      <input
        ref={specFileInputRef}
        type="file"
        accept=".md,.txt,.csv,.docx,.pptx"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleSpecFileLoad(file);
            e.target.value = "";
          }
        }}
        data-testid="input-spec-file"
      />

      <div className="border-b bg-muted/20 px-4 py-2">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabMode)}>
          <TabsList>
            <TabsTrigger value="s4hana" data-testid="tab-s4hana" className="gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              S/4HANA Standard
            </TabsTrigger>
            <TabsTrigger value="schema" data-testid="tab-schema" className="gap-1.5">
              <FileCode2 className="w-3.5 h-3.5" />
              XSD / WSDL
            </TabsTrigger>
            <TabsTrigger value="designspec" data-testid="tab-designspec" className="gap-1.5">
              <FileSearch className="w-3.5 h-3.5" />
              Design Spec
            </TabsTrigger>
            <TabsTrigger value="migration" data-testid="tab-migration" className="gap-1.5" onClick={refreshMigrationCases}>
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Migration
              {migrationTestCases.length > 0 && (
                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5">{migrationTestCases.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {activeTab === "s4hana" && (
        <S4HANATab
          cases={filteredS4Cases}
          allCases={s4hanaTestCases}
          expandedCases={s4ExpandedCases}
          moduleFilter={s4ModuleFilter}
          directionFilter={s4DirectionFilter}
          searchQuery={s4SearchQuery}
          onModuleFilter={setS4ModuleFilter}
          onDirectionFilter={setS4DirectionFilter}
          onSearchQuery={setS4SearchQuery}
          onToggle={toggleS4Expanded}
          onExpandAll={() => setS4ExpandedCases(new Set(filteredS4Cases.map((c) => c.id)))}
          onCollapseAll={() => setS4ExpandedCases(new Set())}
          onCopy={handleCopyPayload}
          onDownload={handleDownloadPayload}
          onSendToCompare={handleSendToCompare}
          onSendToSimulation={handleSendToSimulation}
          onSendToMigration={handleSendToMigration}
        />
      )}

      {activeTab === "schema" && (
        <>
          {testCases.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div
                className={`w-full max-w-xl border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                  isDragging ? "border-primary/60 bg-primary/5" : "border-border"
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                data-testid="dropzone-schema"
              >
                <div className="flex flex-col items-center gap-4">
                  {isDragging ? (
                    <Upload className="w-12 h-12 text-primary" />
                  ) : (
                    <FileText className="w-12 h-12 text-muted-foreground" />
                  )}
                  <div>
                    <h2 className="text-lg font-semibold mb-1" data-testid="text-upload-title">
                      Upload XSD or WSDL Schema
                    </h2>
                    <p className="text-sm text-muted-foreground mb-4">
                      Drop your schema file here or click to browse. Test cases will be automatically generated from the schema definition.
                    </p>
                  </div>
                  <Button onClick={() => fileInputRef.current?.click()} data-testid="button-browse-schema">
                    <Upload className="w-4 h-4 mr-2" />
                    Browse Files
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Supports .xsd, .wsdl, and .xml files
                  </p>

                  {parseError && (
                    <div className="mt-4 p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2" data-testid="text-parse-error">
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{parseError}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="px-4 py-3 border-b bg-muted/20 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium" data-testid="text-schema-name">{fileName}</span>
                  </div>
                  <Badge variant="secondary" className="text-xs font-mono" data-testid="badge-schema-type">
                    {parseResult?.type.toUpperCase()}
                  </Badge>
                  <Badge variant="secondary" className="text-xs font-mono" data-testid="badge-case-count">
                    {testCases.length} test case{testCases.length !== 1 ? "s" : ""}
                  </Badge>
                  {parseResult?.operations && parseResult.operations.length > 0 && (
                    <Badge variant="secondary" className="text-xs font-mono" data-testid="badge-operation-count">
                      {parseResult.operations.length} operation{parseResult.operations.length !== 1 ? "s" : ""}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={handleExpandAll} data-testid="button-expand-all">
                    Expand All
                  </Button>
                  <Button variant="secondary" size="sm" onClick={handleCollapseAll} data-testid="button-collapse-all">
                    Collapse All
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} data-testid="button-upload-new">
                    <Upload className="w-3.5 h-3.5 mr-1.5" />
                    New Schema
                  </Button>
                  <Button variant="secondary" size="sm" onClick={handleClear} data-testid="button-clear-cases">
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                    Clear
                  </Button>
                </div>
              </div>

              <div className="px-4 py-2 border-b flex items-center gap-2 flex-wrap">
                <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground mr-1">Filter:</span>
                {(["all", "request", "response", "element"] as const).map((cat) => (
                  <Button
                    key={cat}
                    variant={activeFilter === cat ? "default" : "secondary"}
                    size="sm"
                    onClick={() => setActiveFilter(cat)}
                    data-testid={`button-filter-${cat}`}
                  >
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    {categoryCounts[cat] > 0 && (
                      <span className="ml-1.5 text-xs opacity-70">({categoryCounts[cat]})</span>
                    )}
                  </Button>
                ))}
              </div>

              <ScrollArea className="flex-1">
                <div className="p-4 space-y-3">
                  {filteredCases.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <p className="text-sm">No test cases match the current filter.</p>
                    </div>
                  ) : (
                    filteredCases.map((tc) => (
                      <TestCaseCard
                        key={tc.id}
                        testCase={tc}
                        expanded={expandedCases.has(tc.id)}
                        onToggle={() => toggleExpanded(tc.id)}
                        onCopy={() => handleCopyPayload(tc.xml)}
                        onDownload={() => handleDownloadPayload(tc.name, tc.xml, "xml")}
                        onSendToCompare={handleSendToCompare}
                        onSendToSimulation={() => handleSendToSimulation(tc.xml, tc.name)}
                        onSendToMigration={() => handleSendToMigration(tc.xml, tc.name)}
                        payload={tc.xml}
                      />
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>
          )}
        </>
      )}

      {activeTab === "designspec" && (
        <DesignSpecTab
          specContent={specContent}
          specFileName={specFileName}
          specTestCases={specTestCases}
          specExpandedCases={specExpandedCases}
          specError={specError}
          isSpecDragging={isSpecDragging}
          specFileInputRef={specFileInputRef}
          onSpecFileLoad={handleSpecFileLoad}
          onSpecPaste={handleSpecPaste}
          onToggle={toggleSpecExpanded}
          onExpandAll={() => setSpecExpandedCases(new Set(specTestCases.map((c) => c.id)))}
          onCollapseAll={() => setSpecExpandedCases(new Set())}
          onCopy={handleCopyPayload}
          onDownload={handleDownloadPayload}
          onSendToCompare={handleSendToCompare}
          onSendToSimulation={handleSendToSimulation}
          onSendToMigration={handleSendToMigration}
          onClear={() => {
            setSpecContent("");
            setSpecFileName("");
            setSpecTestCases([]);
            setSpecError(null);
            setSpecExpandedCases(new Set());
          }}
          onSetDragging={setIsSpecDragging}
        />
      )}

      {activeTab === "migration" && (
        <MigrationTestCasesTab
          cases={migrationTestCases}
          expandedCases={migExpandedCases}
          onToggle={(id) => {
            setMigExpandedCases((prev) => {
              const next = new Set(prev);
              if (next.has(id)) next.delete(id);
              else next.add(id);
              return next;
            });
          }}
          onExpandAll={() => setMigExpandedCases(new Set(migrationTestCases.map((c) => c.id)))}
          onCollapseAll={() => setMigExpandedCases(new Set())}
          onCopy={handleCopyPayload}
          onDownload={handleDownloadPayload}
          onSendToCompare={handleSendToCompare}
          onSendToSimulation={handleSendToSimulation}
          onSendToMigration={handleSendToMigration}
          onDelete={(id) => {
            deleteMigrationTestCase(id);
            setMigrationTestCases((prev) => prev.filter((c) => c.id !== id));
            toast({ title: "Deleted", description: "Test case removed." });
          }}
          onClearAll={() => {
            clearMigrationTestCases();
            setMigrationTestCases([]);
            toast({ title: "Cleared", description: "All migration test cases removed." });
          }}
          onRefresh={refreshMigrationCases}
        />
      )}
    </div>
  );
}

function S4HANATab({
  cases,
  allCases,
  expandedCases,
  moduleFilter,
  directionFilter,
  searchQuery,
  onModuleFilter,
  onDirectionFilter,
  onSearchQuery,
  onToggle,
  onExpandAll,
  onCollapseAll,
  onCopy,
  onDownload,
  onSendToCompare,
  onSendToSimulation,
  onSendToMigration,
}: {
  cases: S4HANATestCase[];
  allCases: S4HANATestCase[];
  expandedCases: Set<string>;
  moduleFilter: string;
  directionFilter: string;
  searchQuery: string;
  onModuleFilter: (v: string) => void;
  onDirectionFilter: (v: string) => void;
  onSearchQuery: (v: string) => void;
  onToggle: (id: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onCopy: (payload: string) => void;
  onDownload: (name: string, payload: string, format: string) => void;
  onSendToCompare: (payload: string, side: "left" | "right") => void;
  onSendToSimulation: (payload: string, name: string) => void;
  onSendToMigration: (payload: string, name: string) => void;
}) {
  const moduleCounts: Record<string, number> = {};
  for (const tc of allCases) {
    moduleCounts[tc.module] = (moduleCounts[tc.module] || 0) + 1;
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-3 border-b bg-muted/20 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-medium" data-testid="text-s4hana-title">SAP S/4HANA Standard Test Cases</span>
          </div>
          <Badge variant="secondary" className="text-xs font-mono" data-testid="badge-s4-total">
            {allCases.length} total
          </Badge>
          {cases.length !== allCases.length && (
            <Badge variant="outline" className="text-xs font-mono" data-testid="badge-s4-filtered">
              {cases.length} shown
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onExpandAll} data-testid="button-s4-expand-all">
            Expand All
          </Button>
          <Button variant="secondary" size="sm" onClick={onCollapseAll} data-testid="button-s4-collapse-all">
            Collapse All
          </Button>
        </div>
      </div>

      <div className="px-4 py-2 border-b flex items-center gap-3 flex-wrap">
        <Select value={moduleFilter} onValueChange={onModuleFilter}>
          <SelectTrigger className="w-56" data-testid="select-s4-module">
            <SelectValue placeholder="All modules" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="s4-module-all">All Modules ({allCases.length})</SelectItem>
            {s4hanaModules.map((mod) => (
              <SelectItem key={mod.id} value={mod.id} data-testid={`s4-module-${mod.id}`}>
                {mod.name} ({moduleCounts[mod.id] || 0})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={directionFilter} onValueChange={onDirectionFilter}>
          <SelectTrigger className="w-40" data-testid="select-s4-direction">
            <SelectValue placeholder="All directions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="s4-dir-all">All Directions</SelectItem>
            <SelectItem value="Inbound" data-testid="s4-dir-inbound">Inbound</SelectItem>
            <SelectItem value="Outbound" data-testid="s4-dir-outbound">Outbound</SelectItem>
          </SelectContent>
        </Select>

        <input
          type="text"
          placeholder="Search test cases..."
          value={searchQuery}
          onChange={(e) => onSearchQuery(e.target.value)}
          className="flex h-9 w-56 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          data-testid="input-s4-search"
        />
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-3">
          {cases.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-sm">No test cases match the current filters.</p>
            </div>
          ) : (
            cases.map((tc) => (
              <S4HANATestCaseCard
                key={tc.id}
                testCase={tc}
                expanded={expandedCases.has(tc.id)}
                onToggle={() => onToggle(tc.id)}
                onCopy={() => onCopy(tc.payload)}
                onDownload={() => onDownload(tc.name, tc.payload, tc.format)}
                onSendToCompare={onSendToCompare}
                onSendToSimulation={() => onSendToSimulation(tc.payload, tc.name)}
                onSendToMigration={() => onSendToMigration(tc.payload, tc.name)}
                payload={tc.payload}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function DesignSpecTab({
  specContent,
  specFileName,
  specTestCases,
  specExpandedCases,
  specError,
  isSpecDragging,
  specFileInputRef,
  onSpecFileLoad,
  onSpecPaste,
  onToggle,
  onExpandAll,
  onCollapseAll,
  onCopy,
  onDownload,
  onSendToCompare,
  onSendToSimulation,
  onSendToMigration,
  onClear,
  onSetDragging,
}: {
  specContent: string;
  specFileName: string;
  specTestCases: DesignSpecTestCase[];
  specExpandedCases: Set<string>;
  specError: string | null;
  isSpecDragging: boolean;
  specFileInputRef: React.RefObject<HTMLInputElement>;
  onSpecFileLoad: (file: File) => void;
  onSpecPaste: (text: string) => void;
  onToggle: (id: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onCopy: (payload: string) => void;
  onDownload: (name: string, payload: string, format: string) => void;
  onSendToCompare: (payload: string, side: "left" | "right") => void;
  onSendToSimulation: (payload: string, name: string) => void;
  onSendToMigration: (payload: string, name: string) => void;
  onClear: () => void;
  onSetDragging: (v: boolean) => void;
}) {
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState("");

  if (specTestCases.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div
          className={`w-full max-w-xl border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
            isSpecDragging ? "border-primary/60 bg-primary/5" : "border-border"
          }`}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); onSetDragging(true); }}
          onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); onSetDragging(false); }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onSetDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) onSpecFileLoad(file);
          }}
          data-testid="dropzone-designspec"
        >
          <div className="flex flex-col items-center gap-4">
            {isSpecDragging ? (
              <Upload className="w-12 h-12 text-primary" />
            ) : (
              <FileSearch className="w-12 h-12 text-muted-foreground" />
            )}
            <div>
              <h2 className="text-lg font-semibold mb-1" data-testid="text-spec-upload-title">
                Upload Design Specification
              </h2>
              <p className="text-sm text-muted-foreground mb-4">
                Upload or paste a design specification document to auto-generate test cases. The parser extracts interface definitions, message types, and field mappings.
              </p>
            </div>

            {!pasteMode ? (
              <div className="flex items-center gap-3">
                <Button onClick={() => specFileInputRef.current?.click()} data-testid="button-browse-spec">
                  <Upload className="w-4 h-4 mr-2" />
                  Browse Files
                </Button>
                <Button variant="outline" onClick={() => setPasteMode(true)} data-testid="button-paste-spec">
                  <FileText className="w-4 h-4 mr-2" />
                  Paste Content
                </Button>
              </div>
            ) : (
              <div className="w-full space-y-3">
                <textarea
                  className="w-full h-48 rounded-md border border-input bg-transparent px-3 py-2 text-sm font-mono resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder="Paste your design specification here...&#10;&#10;Example:&#10;### Interface 1: Sales Order Sync&#10;Source: SAP S/4HANA → Target: Salesforce&#10;Message Type: ORDERS05&#10;Fields: OrderNumber, CustomerID, Amount, Currency..."
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  data-testid="textarea-spec-paste"
                />
                <div className="flex items-center gap-2 justify-center">
                  <Button
                    onClick={() => {
                      onSpecPaste(pasteText);
                      setPasteMode(false);
                      setPasteText("");
                    }}
                    disabled={!pasteText.trim()}
                    data-testid="button-generate-from-paste"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    Generate Test Cases
                  </Button>
                  <Button variant="outline" onClick={() => { setPasteMode(false); setPasteText(""); }}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Supports .md, .txt, .csv, .docx, and .pptx files with integration specifications
            </p>

            {specError && (
              <div className="mt-4 p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2" data-testid="text-spec-error">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{specError}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-3 border-b bg-muted/20 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium" data-testid="text-spec-name">{specFileName}</span>
          </div>
          <Badge variant="secondary" className="text-xs font-mono" data-testid="badge-spec-count">
            {specTestCases.length} test case{specTestCases.length !== 1 ? "s" : ""}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onExpandAll} data-testid="button-spec-expand-all">
            Expand All
          </Button>
          <Button variant="secondary" size="sm" onClick={onCollapseAll} data-testid="button-spec-collapse-all">
            Collapse All
          </Button>
          <Button variant="secondary" size="sm" onClick={() => specFileInputRef.current?.click()} data-testid="button-spec-new">
            <Upload className="w-3.5 h-3.5 mr-1.5" />
            New Spec
          </Button>
          <Button variant="secondary" size="sm" onClick={onClear} data-testid="button-spec-clear">
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            Clear
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-3">
          {specTestCases.map((tc) => (
            <DesignSpecTestCaseCard
              key={tc.id}
              testCase={tc}
              expanded={specExpandedCases.has(tc.id)}
              onToggle={() => onToggle(tc.id)}
              onCopy={() => onCopy(tc.payload)}
              onDownload={() => onDownload(tc.name, tc.payload, tc.format)}
              onSendToCompare={onSendToCompare}
              onSendToSimulation={() => onSendToSimulation(tc.payload, tc.name)}
              onSendToMigration={() => onSendToMigration(tc.payload, tc.name)}
              payload={tc.payload}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

interface TestCaseCardProps {
  testCase: GeneratedTestCase;
  expanded: boolean;
  onToggle: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onSendToCompare: (xml: string, side: "left" | "right") => void;
  onSendToSimulation: () => void;
  onSendToMigration?: () => void;
  payload: string;
}

function TestCaseCard({ testCase, expanded, onToggle, onCopy, onDownload, onSendToCompare, onSendToSimulation, onSendToMigration, payload }: TestCaseCardProps) {
  const categoryColors: Record<string, string> = {
    request: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
    response: "bg-green-500/10 text-green-700 dark:text-green-300",
    element: "bg-purple-500/10 text-purple-700 dark:text-purple-300",
  };

  const lineCount = payload.split("\n").length;

  return (
    <Card className="border border-border/80" data-testid={`card-testcase-${testCase.id}`}>
      <div
        className="px-4 py-3 flex items-center justify-between gap-3 cursor-pointer select-none hover-elevate"
        onClick={onToggle}
        data-testid={`button-toggle-${testCase.id}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium truncate" data-testid={`text-case-name-${testCase.id}`}>
                {testCase.name}
              </span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${categoryColors[testCase.category]}`}>
                {testCase.category}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{testCase.description}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
          <span className="text-xs text-muted-foreground mr-2">{lineCount} lines</span>
          <PayloadActions
            id={testCase.id}
            payload={payload}
            onCopy={onCopy}
            onDownload={onDownload}
            onSendToCompare={onSendToCompare}
            onSendToSimulation={onSendToSimulation}
            onSendToMigration={onSendToMigration}
          />
        </div>
      </div>

      {expanded && <PayloadPreview payload={payload} />}
    </Card>
  );
}

function S4HANATestCaseCard({
  testCase,
  expanded,
  onToggle,
  onCopy,
  onDownload,
  onSendToCompare,
  onSendToSimulation,
  onSendToMigration,
  payload,
}: {
  testCase: S4HANATestCase;
  expanded: boolean;
  onToggle: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onSendToCompare: (payload: string, side: "left" | "right") => void;
  onSendToSimulation: () => void;
  onSendToMigration?: () => void;
  payload: string;
}) {
  const directionColors: Record<string, string> = {
    Inbound: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
    Outbound: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    Bidirectional: "bg-purple-500/10 text-purple-700 dark:text-purple-300",
  };
  const moduleLabel = s4hanaModules.find((m) => m.id === testCase.module)?.name || testCase.module;
  const lineCount = payload.split("\n").length;

  return (
    <Card className="border border-border/80" data-testid={`card-s4-${testCase.id}`}>
      <div
        className="px-4 py-3 flex items-center justify-between gap-3 cursor-pointer select-none hover-elevate"
        onClick={onToggle}
        data-testid={`button-toggle-s4-${testCase.id}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium truncate" data-testid={`text-s4-name-${testCase.id}`}>
                {testCase.name}
              </span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${directionColors[testCase.direction]}`}>
                {testCase.direction}
              </span>
              <Badge variant="outline" className="text-[10px] font-mono">{testCase.format}</Badge>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <p className="text-xs text-muted-foreground truncate">{testCase.description}</p>
            </div>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <Badge variant="secondary" className="text-[10px]">{moduleLabel.split(" - ")[0]}</Badge>
              <Badge variant="secondary" className="text-[10px]">{testCase.scenario}</Badge>
              <Badge variant="outline" className="text-[10px] font-mono">{testCase.messageType}</Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
          <span className="text-xs text-muted-foreground mr-2">{lineCount} lines</span>
          <PayloadActions
            id={testCase.id}
            payload={payload}
            onCopy={onCopy}
            onDownload={onDownload}
            onSendToCompare={onSendToCompare}
            onSendToSimulation={onSendToSimulation}
            onSendToMigration={onSendToMigration}
          />
        </div>
      </div>

      {expanded && (
        <div className="border-t">
          {testCase.tags.length > 0 && (
            <div className="px-4 py-1.5 border-b bg-muted/10 flex items-center gap-1.5 flex-wrap">
              <Tag className="w-3 h-3 text-muted-foreground" />
              {testCase.tags.map((tag) => (
                <span key={tag} className="text-[10px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">
                  {tag}
                </span>
              ))}
            </div>
          )}
          <PayloadPreview payload={payload} />
          {testCase.expectedResponse && (
            <div className="border-t">
              <div className="px-4 py-1.5 bg-green-50 dark:bg-green-950/20 border-b">
                <span className="text-xs font-medium text-green-700 dark:text-green-300">Expected Response</span>
              </div>
              <PayloadPreview payload={testCase.expectedResponse} />
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function DesignSpecTestCaseCard({
  testCase,
  expanded,
  onToggle,
  onCopy,
  onDownload,
  onSendToCompare,
  onSendToSimulation,
  onSendToMigration,
  payload,
}: {
  testCase: DesignSpecTestCase;
  expanded: boolean;
  onToggle: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onSendToCompare: (payload: string, side: "left" | "right") => void;
  onSendToSimulation: () => void;
  onSendToMigration?: () => void;
  payload: string;
}) {
  const lineCount = payload.split("\n").length;

  return (
    <Card className="border border-border/80" data-testid={`card-spec-${testCase.id}`}>
      <div
        className="px-4 py-3 flex items-center justify-between gap-3 cursor-pointer select-none hover-elevate"
        onClick={onToggle}
        data-testid={`button-toggle-spec-${testCase.id}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium truncate" data-testid={`text-spec-name-${testCase.id}`}>
                {testCase.name}
              </span>
              <Badge variant="outline" className="text-[10px] font-mono">{testCase.format}</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{testCase.description}</p>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <Badge variant="secondary" className="text-[10px]">{testCase.sourceSystem} → {testCase.targetSystem}</Badge>
              <Badge variant="outline" className="text-[10px] font-mono">{testCase.messageType}</Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
          <span className="text-xs text-muted-foreground mr-2">{lineCount} lines</span>
          <PayloadActions
            id={testCase.id}
            payload={payload}
            onCopy={onCopy}
            onDownload={onDownload}
            onSendToCompare={onSendToCompare}
            onSendToSimulation={onSendToSimulation}
            onSendToMigration={onSendToMigration}
          />
        </div>
      </div>

      {expanded && (
        <div className="border-t">
          {testCase.tags.length > 0 && (
            <div className="px-4 py-1.5 border-b bg-muted/10 flex items-center gap-1.5 flex-wrap">
              <Tag className="w-3 h-3 text-muted-foreground" />
              {testCase.tags.map((tag) => (
                <span key={tag} className="text-[10px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">
                  {tag}
                </span>
              ))}
            </div>
          )}
          <PayloadPreview payload={payload} />
        </div>
      )}
    </Card>
  );
}

function PayloadActions({
  id,
  payload,
  onCopy,
  onDownload,
  onSendToCompare,
  onSendToSimulation,
  onSendToMigration,
}: {
  id: string;
  payload: string;
  onCopy: () => void;
  onDownload: () => void;
  onSendToCompare: (payload: string, side: "left" | "right") => void;
  onSendToSimulation: () => void;
  onSendToMigration?: () => void;
}) {
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button size="icon" variant="ghost" onClick={onCopy} data-testid={`button-copy-${id}`}>
            <Copy className="w-3.5 h-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Copy payload</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button size="icon" variant="ghost" onClick={onDownload} data-testid={`button-download-${id}`}>
            <Download className="w-3.5 h-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Download</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button size="icon" variant="ghost" onClick={() => onSendToCompare(payload, "left")} data-testid={`button-send-left-${id}`}>
            <Send className="w-3.5 h-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Send to Compare (Left)</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button size="icon" variant="ghost" onClick={() => onSendToCompare(payload, "right")} data-testid={`button-send-right-${id}`}>
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Send to Compare (Right)</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button size="icon" variant="ghost" onClick={onSendToSimulation} data-testid={`button-send-sim-${id}`}>
            <Play className="w-3.5 h-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>E2E Simulation</TooltipContent>
      </Tooltip>
      {onSendToMigration && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon" variant="ghost" onClick={onSendToMigration} data-testid={`button-send-mig-${id}`}>
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Migration Test</TooltipContent>
        </Tooltip>
      )}
    </>
  );
}

function PayloadPreview({ payload }: { payload: string }) {
  return (
    <div className="overflow-auto max-h-96 font-mono text-sm">
      {payload.split("\n").map((line, idx) => (
        <div key={idx} className="flex min-h-[1.5rem]">
          <div className="w-12 flex-shrink-0 text-right pr-2 pl-1 select-none text-xs text-muted-foreground leading-6 bg-muted/30 border-r border-border/50">
            {idx + 1}
          </div>
          <pre className="flex-1 px-3 leading-6 whitespace-pre-wrap break-all text-foreground">
            {line || "\u00A0"}
          </pre>
        </div>
      ))}
    </div>
  );
}

function MigrationTestCasesTab({
  cases,
  expandedCases,
  onToggle,
  onExpandAll,
  onCollapseAll,
  onCopy,
  onDownload,
  onSendToCompare,
  onSendToSimulation,
  onSendToMigration,
  onDelete,
  onClearAll,
  onRefresh,
}: {
  cases: MigrationTestCase[];
  expandedCases: Set<string>;
  onToggle: (id: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onCopy: (payload: string) => void;
  onDownload: (name: string, payload: string, format: string) => void;
  onSendToCompare: (payload: string, side: "left" | "right") => void;
  onSendToSimulation: (payload: string, name: string) => void;
  onSendToMigration: (payload: string, name: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onRefresh: () => void;
}) {
  const migFileRef = useRef<HTMLInputElement>(null);
  const handleMigFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (!content?.trim()) return;
      const fmt = content.trim().startsWith("<") ? "XML" : "JSON";
      const name = file.name.replace(/\.[^.]+$/, "") || "Uploaded";
      const tc: MigrationTestCase = {
        id: `mtc-${Date.now()}`,
        timestamp: Date.now(),
        name: `${name} (uploaded)`,
        sourcePlatform: "Upload",
        integrationFlowName: name,
        messageGuid: "",
        payload: content,
        payloadFormat: fmt,
        direction: "incoming",
        messageStatus: "",
      };
      saveMigrationTestCase(tc);
      onRefresh();
    };
    reader.readAsText(file);
    e.target.value = "";
  }, [onRefresh]);

  if (cases.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center max-w-md space-y-4">
          <ArrowRightLeft className="w-12 h-12 text-muted-foreground mx-auto" />
          <h3 className="text-lg font-semibold" data-testid="text-migration-empty">No Migration Test Cases</h3>
          <p className="text-sm text-muted-foreground">
            Go to the <strong>Migration Test</strong> page, fetch a payload from your SAP CPI tenant, then click <strong>"Save as Test Case"</strong> to save it here. Or upload a sample payload file below.
          </p>
          <div className="flex items-center justify-center gap-2">
            <input ref={migFileRef} type="file" className="hidden" accept=".xml,.json,.txt,.csv,.yaml,.yml" onChange={handleMigFileUpload} data-testid="input-upload-mig-tc" />
            <Button variant="outline" size="sm" onClick={() => migFileRef.current?.click()} data-testid="button-upload-mig-tc">
              <Upload className="w-3.5 h-3.5 mr-1" /> Upload Sample File
            </Button>
            <Button variant="outline" size="sm" onClick={onRefresh} data-testid="button-refresh-migration">
              <RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-4 space-y-4" data-testid="migration-testcases-list">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" data-testid="badge-migration-count">{cases.length} test case{cases.length !== 1 ? "s" : ""}</Badge>
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onExpandAll} data-testid="button-expand-all-mig">Expand All</Button>
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onCollapseAll} data-testid="button-collapse-all-mig">Collapse All</Button>
        </div>
        <div className="flex items-center gap-1.5">
          <input ref={migFileRef} type="file" className="hidden" accept=".xml,.json,.txt,.csv,.yaml,.yml" onChange={handleMigFileUpload} data-testid="input-upload-mig-tc-list" />
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => migFileRef.current?.click()} data-testid="button-upload-mig-tc-list">
            <Upload className="w-3 h-3 mr-1" /> Upload
          </Button>
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onRefresh} data-testid="button-refresh-mig">
            <RefreshCw className="w-3 h-3 mr-1" /> Refresh
          </Button>
          <Button variant="destructive" size="sm" className="h-7 text-xs" onClick={onClearAll} data-testid="button-clear-all-mig">
            <Trash2 className="w-3 h-3 mr-1" /> Clear All
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {cases.map((tc) => {
          const isExpanded = expandedCases.has(tc.id);
          return (
            <Card key={tc.id} className="overflow-hidden" data-testid={`card-mig-tc-${tc.id}`}>
              <div
                className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => onToggle(tc.id)}
                data-testid={`toggle-mig-tc-${tc.id}`}
              >
                {isExpanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium truncate" data-testid={`text-mig-tc-name-${tc.id}`}>{tc.name}</span>
                    <Badge variant="outline" className="text-[10px]">{tc.payloadFormat}</Badge>
                    <Badge variant="secondary" className="text-[10px]">{tc.direction}</Badge>
                    {tc.messageStatus && (
                      <Badge variant={tc.messageStatus === "COMPLETED" ? "default" : "destructive"} className="text-[10px]">{tc.messageStatus}</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground mt-0.5">
                    <span className="flex items-center gap-1"><Server className="w-3 h-3" /> {tc.sourcePlatform}</span>
                    <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> {tc.integrationFlowName}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(tc.timestamp).toLocaleString()}</span>
                  </div>
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); onDelete(tc.id); }} data-testid={`button-delete-mig-tc-${tc.id}`}>
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Delete</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              {isExpanded && (
                <div className="border-t p-3 space-y-3">
                  <div className="flex items-center gap-1.5 justify-end">
                    <TooltipProvider>
                      <PayloadActions
                        id={tc.id}
                        payload={tc.payload}
                        onCopy={() => onCopy(tc.payload)}
                        onDownload={() => onDownload(tc.name, tc.payload, tc.payloadFormat.toLowerCase())}
                        onSendToCompare={onSendToCompare}
                        onSendToSimulation={() => onSendToSimulation(tc.payload, tc.name)}
                        onSendToMigration={() => onSendToMigration(tc.payload, tc.name)}
                      />
                    </TooltipProvider>
                  </div>
                  <PayloadPreview payload={tc.payload} />
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
