import * as Diff from "diff";
import * as jsYaml from "js-yaml";

export type FormatType = "json" | "xml" | "yaml" | "text";

export interface DiffLine {
  value: string;
  type: "added" | "removed" | "unchanged";
  lineNumber: number | null;
}

export interface DiffResult {
  left: DiffLine[];
  right: DiffLine[];
  stats: {
    additions: number;
    deletions: number;
    unchanged: number;
  };
}

export function formatPayload(input: string, format: FormatType): string {
  if (!input.trim()) return input;

  try {
    switch (format) {
      case "json":
        return JSON.stringify(JSON.parse(input), null, 2);
      case "xml":
        return formatXml(input);
      case "yaml":
        return jsYaml.dump(jsYaml.load(input), { indent: 2, lineWidth: 80 });
      case "text":
        return input;
      default:
        return input;
    }
  } catch {
    return input;
  }
}

export function minifyPayload(input: string, format: FormatType): string {
  if (!input.trim()) return input;

  try {
    switch (format) {
      case "json":
        return JSON.stringify(JSON.parse(input));
      case "xml":
        return input.replace(/>\s+</g, "><").trim();
      case "yaml":
        return jsYaml.dump(jsYaml.load(input), { flowLevel: 0 });
      case "text":
        return input;
      default:
        return input;
    }
  } catch {
    return input;
  }
}

export function validatePayload(input: string, format: FormatType): { valid: boolean; error?: string } {
  if (!input.trim()) return { valid: true };

  try {
    switch (format) {
      case "json":
        JSON.parse(input);
        return { valid: true };
      case "xml":
        if (!input.trim().startsWith("<")) return { valid: false, error: "Invalid XML: must start with <" };
        const parser = new DOMParser();
        const doc = parser.parseFromString(input, "text/xml");
        const parseError = doc.querySelector("parsererror");
        if (parseError) return { valid: false, error: "Invalid XML" };
        return { valid: true };
      case "yaml":
        jsYaml.load(input);
        return { valid: true };
      case "text":
        return { valid: true };
      default:
        return { valid: true };
    }
  } catch (e: any) {
    return { valid: false, error: e.message?.substring(0, 100) || "Invalid format" };
  }
}

export function computeDiff(left: string, right: string): DiffResult {
  const changes = Diff.diffLines(left, right);

  const leftLines: DiffLine[] = [];
  const rightLines: DiffLine[] = [];
  let leftLineNum = 1;
  let rightLineNum = 1;

  const stats = { additions: 0, deletions: 0, unchanged: 0 };

  for (const change of changes) {
    let val = change.value;
    if (val.endsWith("\n")) {
      val = val.slice(0, -1);
    }
    if (!val && !change.added && !change.removed) continue;
    const lines = val.split("\n");

    if (change.added) {
      for (const line of lines) {
        rightLines.push({ value: line, type: "added", lineNumber: rightLineNum++ });
        leftLines.push({ value: "", type: "unchanged", lineNumber: null });
        stats.additions++;
      }
    } else if (change.removed) {
      for (const line of lines) {
        leftLines.push({ value: line, type: "removed", lineNumber: leftLineNum++ });
        rightLines.push({ value: "", type: "unchanged", lineNumber: null });
        stats.deletions++;
      }
    } else {
      for (const line of lines) {
        leftLines.push({ value: line, type: "unchanged", lineNumber: leftLineNum++ });
        rightLines.push({ value: line, type: "unchanged", lineNumber: rightLineNum++ });
        stats.unchanged++;
      }
    }
  }

  return { left: leftLines, right: rightLines, stats };
}

export function detectFormat(input: string): FormatType {
  const trimmed = input.trim();
  if (!trimmed) return "text";

  if ((trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
    try {
      JSON.parse(trimmed);
      return "json";
    } catch {}
  }

  if (trimmed.startsWith("<") && trimmed.endsWith(">")) {
    return "xml";
  }

  if (trimmed.includes(":") && !trimmed.startsWith("{")) {
    try {
      const parsed = jsYaml.load(trimmed);
      if (typeof parsed === "object" && parsed !== null) {
        return "yaml";
      }
    } catch {}
  }

  return "text";
}

function formatXml(xml: string): string {
  let formatted = "";
  let indent = "";
  const tab = "  ";

  xml = xml.replace(/(>)\s*(<)/g, "$1\n$2");

  const lines = xml.split("\n");
  for (const node of lines) {
    const trimmed = node.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith("</")) {
      indent = indent.substring(tab.length);
      formatted += indent + trimmed + "\n";
    } else if (trimmed.startsWith("<") && !trimmed.startsWith("<?") && !trimmed.startsWith("<!") &&
               trimmed.indexOf("</") === -1 && trimmed.endsWith(">") && !trimmed.endsWith("/>")) {
      formatted += indent + trimmed + "\n";
      indent += tab;
    } else {
      formatted += indent + trimmed + "\n";
    }
  }
  return formatted.trim();
}
