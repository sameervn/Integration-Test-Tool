import mammoth from "mammoth";
import JSZip from "jszip";

export async function extractTextFromDocx(arrayBuffer: ArrayBuffer): Promise<string> {
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

export async function extractTextFromPptx(arrayBuffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)/)?.[1] || "0");
      const numB = parseInt(b.match(/slide(\d+)/)?.[1] || "0");
      return numA - numB;
    });

  const texts: string[] = [];

  for (const slidePath of slideFiles) {
    const xml = await zip.files[slidePath].async("text");
    const stripped = xml
      .replace(/<a:p[^>]*>/g, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (stripped) {
      texts.push(stripped);
    }
  }

  return texts.join("\n\n");
}

export function isBinaryDocFormat(fileName: string): boolean {
  const ext = fileName.toLowerCase().split(".").pop() || "";
  return ["docx", "pptx"].includes(ext);
}

export async function extractTextFromFile(file: File): Promise<string> {
  const ext = file.name.toLowerCase().split(".").pop() || "";
  const arrayBuffer = await file.arrayBuffer();

  if (ext === "docx") {
    return extractTextFromDocx(arrayBuffer);
  }
  if (ext === "pptx") {
    return extractTextFromPptx(arrayBuffer);
  }

  return new TextDecoder().decode(arrayBuffer);
}
