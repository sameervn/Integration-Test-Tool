import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeftRight,
  Trash2,
  Copy,
  ClipboardPaste,
  Upload,
  Wand2,
  Minimize2,
  FileSearch,
  CheckCircle2,
  XCircle,
  Plus,
  Minus,
  Equal,
  FileCode2,
  Moon,
  Sun,
} from "lucide-react";
import {
  type FormatType,
  formatPayload,
  minifyPayload,
  validatePayload,
  computeDiff,
  detectFormat,
  type DiffResult,
} from "@/lib/diff-utils";

function useTheme() {
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem("theme");
    if (stored === "dark") return true;
    if (stored === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const toggle = useCallback(() => {
    setDark((prev) => !prev);
  }, []);

  return { dark, toggle };
}

export default function ComparePage() {
  const [leftPayload, setLeftPayload] = useState("");
  const [rightPayload, setRightPayload] = useState("");
  const [format, setFormat] = useState<FormatType>("json");
  const [showDiff, setShowDiff] = useState(false);
  const { toast } = useToast();
  const { dark, toggle: toggleTheme } = useTheme();

  const leftValidation = useMemo(() => validatePayload(leftPayload, format), [leftPayload, format]);
  const rightValidation = useMemo(() => validatePayload(rightPayload, format), [rightPayload, format]);

  const diffResult: DiffResult | null = useMemo(() => {
    if (!showDiff || !leftPayload.trim() || !rightPayload.trim()) return null;
    return computeDiff(leftPayload, rightPayload);
  }, [showDiff, leftPayload, rightPayload]);

  const handleFormat = useCallback((side: "left" | "right") => {
    if (side === "left") {
      setLeftPayload(formatPayload(leftPayload, format));
    } else {
      setRightPayload(formatPayload(rightPayload, format));
    }
    toast({ title: "Formatted", description: `${side === "left" ? "Left" : "Right"} payload beautified.` });
  }, [leftPayload, rightPayload, format, toast]);

  const handleMinify = useCallback((side: "left" | "right") => {
    if (side === "left") {
      setLeftPayload(minifyPayload(leftPayload, format));
    } else {
      setRightPayload(minifyPayload(rightPayload, format));
    }
  }, [leftPayload, rightPayload, format]);

  const handleSwap = useCallback(() => {
    setLeftPayload(rightPayload);
    setRightPayload(leftPayload);
    toast({ title: "Swapped", description: "Payloads have been swapped." });
  }, [leftPayload, rightPayload, toast]);

  const handleClear = useCallback((side: "left" | "right" | "both") => {
    if (side === "left" || side === "both") setLeftPayload("");
    if (side === "right" || side === "both") setRightPayload("");
    if (side === "both") setShowDiff(false);
  }, []);

  const handleCopy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied", description: "Payload copied to clipboard." });
    } catch {
      toast({ title: "Copy failed", description: "Unable to write to clipboard.", variant: "destructive" });
    }
  }, [toast]);

  const handlePaste = useCallback(async (side: "left" | "right") => {
    try {
      const text = await navigator.clipboard.readText();
      if (side === "left") setLeftPayload(text);
      else setRightPayload(text);

      const detected = detectFormat(text);
      if (detected !== "text") {
        setFormat(detected);
        toast({ title: "Auto-detected", description: `Format set to ${detected.toUpperCase()}.` });
      }
    } catch {
      toast({ title: "Paste failed", description: "Unable to read clipboard.", variant: "destructive" });
    }
  }, [toast]);

  const handleUpload = useCallback((side: "left" | "right", file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (side === "left") setLeftPayload(text);
      else setRightPayload(text);

      const detected = detectFormat(text);
      if (detected !== "text") {
        setFormat(detected);
        toast({ title: "File loaded", description: `${file.name} loaded. Format set to ${detected.toUpperCase()}.` });
      } else {
        toast({ title: "File loaded", description: `${file.name} loaded successfully.` });
      }
    };
    reader.onerror = () => {
      toast({ title: "Upload failed", description: "Unable to read the file.", variant: "destructive" });
    };
    reader.readAsText(file);
  }, [toast]);

  const handleCompare = useCallback(() => {
    if (!leftPayload.trim() || !rightPayload.trim()) {
      toast({ title: "Missing payload", description: "Please enter both payloads to compare.", variant: "destructive" });
      return;
    }
    setShowDiff(true);
  }, [leftPayload, rightPayload, toast]);

  const handleFormatBoth = useCallback(() => {
    setLeftPayload(formatPayload(leftPayload, format));
    setRightPayload(formatPayload(rightPayload, format));
    toast({ title: "Formatted", description: "Both payloads beautified." });
  }, [leftPayload, rightPayload, format, toast]);

  const formatLabels: Record<FormatType, string> = {
    json: "JSON",
    xml: "XML",
    yaml: "YAML",
    text: "Plain Text",
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b px-4 py-3 flex items-center justify-between gap-4 flex-wrap bg-background sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <FileCode2 className="w-6 h-6 text-primary" />
          <h1 className="text-lg font-semibold tracking-tight" data-testid="text-app-title">Payload Compare</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Select value={format} onValueChange={(v: FormatType) => setFormat(v)}>
            <SelectTrigger className="w-[140px]" data-testid="select-format">
              <SelectValue placeholder="Format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="json" data-testid="option-json">JSON</SelectItem>
              <SelectItem value="xml" data-testid="option-xml">XML</SelectItem>
              <SelectItem value="yaml" data-testid="option-yaml">YAML</SelectItem>
              <SelectItem value="text" data-testid="option-text">Plain Text</SelectItem>
            </SelectContent>
          </Select>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary" size="sm" onClick={handleFormatBoth} data-testid="button-format-both">
                <Wand2 className="w-4 h-4 mr-1.5" />
                Beautify
              </Button>
            </TooltipTrigger>
            <TooltipContent>Format both payloads</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary" size="sm" onClick={handleSwap} data-testid="button-swap">
                <ArrowLeftRight className="w-4 h-4 mr-1.5" />
                Swap
              </Button>
            </TooltipTrigger>
            <TooltipContent>Swap left and right</TooltipContent>
          </Tooltip>

          <Button onClick={handleCompare} size="sm" data-testid="button-compare">
            <FileSearch className="w-4 h-4 mr-1.5" />
            Compare
          </Button>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary" size="sm" onClick={() => handleClear("both")} data-testid="button-clear-all">
                <Trash2 className="w-4 h-4 mr-1.5" />
                Clear
              </Button>
            </TooltipTrigger>
            <TooltipContent>Clear both payloads</TooltipContent>
          </Tooltip>

          <Button size="icon" variant="ghost" onClick={toggleTheme} data-testid="button-theme-toggle">
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      {showDiff && diffResult && (
        <div className="px-4 py-2 border-b bg-muted/30 flex items-center gap-4 flex-wrap">
          <span className="text-sm text-muted-foreground font-medium">Diff Summary:</span>
          <Badge variant="secondary" className="font-mono text-xs" data-testid="badge-additions">
            <Plus className="w-3 h-3 mr-1" />
            {diffResult.stats.additions} added
          </Badge>
          <Badge variant="secondary" className="font-mono text-xs" data-testid="badge-deletions">
            <Minus className="w-3 h-3 mr-1" />
            {diffResult.stats.deletions} removed
          </Badge>
          <Badge variant="secondary" className="font-mono text-xs" data-testid="badge-unchanged">
            <Equal className="w-3 h-3 mr-1" />
            {diffResult.stats.unchanged} unchanged
          </Badge>
          {leftPayload === rightPayload && (
            <Badge variant="default" className="font-mono text-xs">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Identical
            </Badge>
          )}
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <PayloadPanel
          label="Left Payload"
          value={leftPayload}
          onChange={setLeftPayload}
          format={format}
          validation={leftValidation}
          diffLines={diffResult?.left}
          showDiff={showDiff}
          onFormat={() => handleFormat("left")}
          onMinify={() => handleMinify("left")}
          onCopy={() => handleCopy(leftPayload)}
          onPaste={() => handlePaste("left")}
          onUpload={(file) => handleUpload("left", file)}
          onClear={() => handleClear("left")}
          side="left"
        />

        <div className="hidden lg:flex items-center justify-center w-0 relative">
          <div className="absolute z-10">
            <Button size="icon" variant="secondary" onClick={handleSwap} className="rounded-full shadow-md" data-testid="button-swap-center">
              <ArrowLeftRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <PayloadPanel
          label="Right Payload"
          value={rightPayload}
          onChange={setRightPayload}
          format={format}
          validation={rightValidation}
          diffLines={diffResult?.right}
          showDiff={showDiff}
          onFormat={() => handleFormat("right")}
          onMinify={() => handleMinify("right")}
          onCopy={() => handleCopy(rightPayload)}
          onPaste={() => handlePaste("right")}
          onUpload={(file) => handleUpload("right", file)}
          onClear={() => handleClear("right")}
          side="right"
        />
      </div>
    </div>
  );
}

interface PayloadPanelProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  format: FormatType;
  validation: { valid: boolean; error?: string };
  diffLines?: import("@/lib/diff-utils").DiffLine[];
  showDiff: boolean;
  onFormat: () => void;
  onMinify: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onUpload: (file: File) => void;
  onClear: () => void;
  side: "left" | "right";
}

function PayloadPanel({
  label,
  value,
  onChange,
  format,
  validation,
  diffLines,
  showDiff,
  onFormat,
  onMinify,
  onCopy,
  onPaste,
  onUpload,
  onClear,
  side,
}: PayloadPanelProps) {
  const lineCount = value ? value.split("\n").length : 0;
  const charCount = value.length;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
      e.target.value = "";
    }
  }, [onUpload]);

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
    if (file) {
      onUpload(file);
    }
  }, [onUpload]);

  return (
    <div className="flex-1 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r last:border-r-0 last:border-b-0">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.xml,.yaml,.yml,.txt,.csv,.log,.env,.toml,.ini,.cfg,.conf,.properties,.md,.html,.htm,.css,.js,.ts,.jsx,.tsx,.py,.rb,.go,.java,.c,.cpp,.h,.hpp,.rs,.php,.sql,.sh,.bat,.ps1"
        className="hidden"
        onChange={handleFileChange}
        data-testid={`input-file-${side}`}
      />
      <div className="px-3 py-2 border-b bg-muted/20 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium" data-testid={`text-label-${side}`}>{label}</span>
          {value.trim() && (
            validation.valid ? (
              <Tooltip>
                <TooltipTrigger>
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-500" data-testid={`icon-valid-${side}`} />
                </TooltipTrigger>
                <TooltipContent>Valid {format.toUpperCase()}</TooltipContent>
              </Tooltip>
            ) : (
              <Tooltip>
                <TooltipTrigger>
                  <XCircle className="w-3.5 h-3.5 text-destructive" data-testid={`icon-invalid-${side}`} />
                </TooltipTrigger>
                <TooltipContent>{validation.error}</TooltipContent>
              </Tooltip>
            )
          )}
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground mr-2" data-testid={`text-stats-${side}`}>
            {lineCount} lines, {charCount} chars
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={() => fileInputRef.current?.click()} data-testid={`button-upload-${side}`}>
                <Upload className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Upload file</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={onPaste} data-testid={`button-paste-${side}`}>
                <ClipboardPaste className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Paste from clipboard</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={onCopy} data-testid={`button-copy-${side}`}>
                <Copy className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Copy to clipboard</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={onFormat} data-testid={`button-format-${side}`}>
                <Wand2 className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Beautify</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={onMinify} data-testid={`button-minify-${side}`}>
                <Minimize2 className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Minify</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="ghost" onClick={onClear} data-testid={`button-clear-${side}`}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Clear</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div
        className="flex-1 min-h-0 relative"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isDragging && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-primary/5 border-2 border-dashed border-primary/40 rounded-md m-1 pointer-events-none">
            <div className="flex flex-col items-center gap-2 text-primary">
              <Upload className="w-8 h-8" />
              <span className="text-sm font-medium">Drop file here</span>
            </div>
          </div>
        )}
        {showDiff && diffLines ? (
          <DiffView lines={diffLines} side={side} />
        ) : (
          <textarea
            className="w-full h-full resize-none bg-background font-mono text-sm p-3 focus:outline-none focus:ring-1 focus:ring-ring/30 transition-colors"
            style={{ minHeight: "300px" }}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Paste or drop your ${format.toUpperCase()} file here...`}
            spellCheck={false}
            data-testid={`textarea-${side}`}
          />
        )}
      </div>
    </div>
  );
}

function DiffView({ lines, side }: { lines: import("@/lib/diff-utils").DiffLine[]; side: string }) {
  return (
    <div
      className="w-full h-full overflow-auto font-mono text-sm"
      style={{ minHeight: "300px" }}
      data-testid={`diff-view-${side}`}
    >
      {lines.map((line, idx) => {
        let bgClass = "";
        let textClass = "text-foreground";
        let gutterBg = "bg-transparent";
        let prefix = " ";

        if (line.type === "added") {
          bgClass = "bg-green-500/10 dark:bg-green-500/15";
          textClass = "text-green-800 dark:text-green-300";
          gutterBg = "bg-green-500/20 dark:bg-green-500/25";
          prefix = "+";
        } else if (line.type === "removed") {
          bgClass = "bg-red-500/10 dark:bg-red-500/15";
          textClass = "text-red-800 dark:text-red-300";
          gutterBg = "bg-red-500/20 dark:bg-red-500/25";
          prefix = "-";
        }

        return (
          <div key={idx} className={`flex ${bgClass} min-h-[1.5rem]`}>
            <div className={`w-12 flex-shrink-0 text-right pr-2 pl-1 select-none text-xs text-muted-foreground leading-6 ${gutterBg} border-r border-border/50`}>
              {line.lineNumber ?? ""}
            </div>
            <span className={`w-5 flex-shrink-0 text-center select-none text-xs leading-6 ${textClass} font-semibold`}>
              {prefix}
            </span>
            <pre className={`flex-1 px-2 leading-6 whitespace-pre-wrap break-all ${textClass}`}>
              {line.value || "\u00A0"}
            </pre>
          </div>
        );
      })}
    </div>
  );
}
