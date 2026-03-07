import { useState, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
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
} from "lucide-react";
import {
  parseSchema,
  generateTestCases,
  type ParseResult,
  type GeneratedTestCase,
} from "@/lib/schema-parser";

export default function TestCasesPage() {
  const [schemaContent, setSchemaContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [parseResult, setParsResult] = useState<ParseResult | null>(null);
  const [testCases, setTestCases] = useState<GeneratedTestCase[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [expandedCases, setExpandedCases] = useState<Set<string>>(new Set());
  const [activeFilter, setActiveFilter] = useState<"all" | "request" | "response" | "element">("all");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();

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

  const handleCopyXml = useCallback(async (xml: string) => {
    try {
      await navigator.clipboard.writeText(xml);
      toast({ title: "Copied", description: "XML copied to clipboard." });
    } catch {
      toast({ title: "Copy failed", description: "Unable to write to clipboard.", variant: "destructive" });
    }
  }, [toast]);

  const handleDownloadXml = useCallback((tc: GeneratedTestCase) => {
    const blob = new Blob([tc.xml], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tc.name.replace(/[^a-zA-Z0-9-_]/g, "_")}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleSendToCompare = useCallback((xml: string, side: "left" | "right") => {
    sessionStorage.setItem(`compare-${side}`, xml);
    sessionStorage.setItem("compare-format", "xml");
    navigate("/");
    toast({ title: "Sent to Compare", description: `Test case loaded into the ${side} panel.` });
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

  const filteredCases = activeFilter === "all"
    ? testCases
    : testCases.filter((tc) => tc.category === activeFilter);

  const categoryCounts = {
    all: testCases.length,
    request: testCases.filter((tc) => tc.category === "request").length,
    response: testCases.filter((tc) => tc.category === "response").length,
    element: testCases.filter((tc) => tc.category === "element").length,
  };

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
                    onCopy={() => handleCopyXml(tc.xml)}
                    onDownload={() => handleDownloadXml(tc)}
                    onSendToCompare={handleSendToCompare}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      )}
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
}

function TestCaseCard({ testCase, expanded, onToggle, onCopy, onDownload, onSendToCompare }: TestCaseCardProps) {
  const categoryColors: Record<string, string> = {
    request: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
    response: "bg-green-500/10 text-green-700 dark:text-green-300",
    element: "bg-purple-500/10 text-purple-700 dark:text-purple-300",
  };

  const lineCount = testCase.xml.split("\n").length;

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
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={onCopy} data-testid={`button-copy-${testCase.id}`}>
                <Copy className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Copy XML</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={onDownload} data-testid={`button-download-${testCase.id}`}>
                <Download className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Download XML</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={() => onSendToCompare(testCase.xml, "left")} data-testid={`button-send-left-${testCase.id}`}>
                <Send className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Send to Compare (Left)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={() => onSendToCompare(testCase.xml, "right")} data-testid={`button-send-right-${testCase.id}`}>
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Send to Compare (Right)</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {expanded && (
        <div className="border-t">
          <div className="overflow-auto max-h-96 font-mono text-sm">
            {testCase.xml.split("\n").map((line, idx) => (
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
        </div>
      )}
    </Card>
  );
}
