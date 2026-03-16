import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

function validateProxyUrl(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return "Invalid URL format";
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "Only http and https protocols are allowed";
  }

  const hostname = parsed.hostname.toLowerCase();
  const blockedPatterns = [
    /^localhost$/,
    /^127\./,
    /^0\./,
    /^10\./,
    /^172\.(1[6-9]|2\d|3[01])\./,
    /^192\.168\./,
    /^169\.254\./,
    /^\[::1\]$/,
    /^\[fe80:/,
    /^\[fc/,
    /^\[fd/,
    /^metadata\.google/,
    /^169\.254\.169\.254$/,
  ];

  for (const pattern of blockedPatterns) {
    if (pattern.test(hostname)) {
      return "Access to private/internal networks is not allowed";
    }
  }

  const blockedPorts = [22, 25, 53, 110, 143, 445, 3306, 5432, 6379, 27017];
  const port = parsed.port ? parseInt(parsed.port) : (parsed.protocol === "https:" ? 443 : 80);
  if (blockedPorts.includes(port)) {
    return `Port ${port} is not allowed`;
  }

  return null;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.post("/api/proxy", async (req, res) => {
    try {
      const { url, method, headers, body, timeout } = req.body;

      if (!url || typeof url !== "string") {
        return res.status(400).json({ error: "URL is required" });
      }

      const urlError = validateProxyUrl(url);
      if (urlError) {
        return res.status(400).json({ error: urlError });
      }

      const allowedMethods = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"];
      const httpMethod = (method || "GET").toUpperCase();
      if (!allowedMethods.includes(httpMethod)) {
        return res.status(400).json({ error: `Invalid method: ${httpMethod}` });
      }

      const fetchOptions: RequestInit = {
        method: httpMethod,
        headers: {
          "User-Agent": "PayloadCompare/1.0",
          ...(headers || {}),
        },
        signal: AbortSignal.timeout(Math.min(timeout || 15000, 30000)),
      };

      if (httpMethod !== "GET" && httpMethod !== "HEAD" && httpMethod !== "DELETE" && body) {
        fetchOptions.body = typeof body === "string" ? body : JSON.stringify(body);
      }

      const startTime = Date.now();
      const response = await fetch(url, fetchOptions);
      const elapsed = Date.now() - startTime;

      const contentType = response.headers.get("content-type") || "";
      const responseBody = await response.text();

      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const setCookies: string[] = [];
      try {
        const rawCookies = response.headers.getSetCookie?.() || [];
        for (const c of rawCookies) {
          setCookies.push(c);
        }
      } catch {
        const sc = response.headers.get("set-cookie");
        if (sc) setCookies.push(sc);
      }

      res.json({
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
        setCookies,
        body: responseBody,
        contentType,
        elapsed,
      });
    } catch (err: any) {
      if (err.name === "TimeoutError" || err.name === "AbortError") {
        return res.status(504).json({ error: "Request timed out" });
      }
      res.status(502).json({
        error: err.message || "Failed to reach the target system",
      });
    }
  });

  app.post("/api/proxy/test", async (req, res) => {
    try {
      const { url, method, headers, timeout } = req.body;

      if (!url || typeof url !== "string") {
        return res.status(400).json({ error: "URL is required" });
      }

      const urlError = validateProxyUrl(url);
      if (urlError) {
        return res.status(200).json({ success: false, error: urlError });
      }

      const fetchOptions: RequestInit = {
        method: (method || "GET").toUpperCase(),
        headers: {
          "User-Agent": "PayloadCompare/1.0",
          ...(headers || {}),
        },
        signal: AbortSignal.timeout(Math.min(timeout || 10000, 15000)),
      };

      const startTime = Date.now();
      const response = await fetch(url, fetchOptions);
      const elapsed = Date.now() - startTime;

      res.json({
        success: response.ok,
        status: response.status,
        statusText: response.statusText,
        elapsed,
      });
    } catch (err: any) {
      if (err.name === "TimeoutError" || err.name === "AbortError") {
        return res.status(200).json({ success: false, error: "Connection timed out" });
      }
      res.status(200).json({
        success: false,
        error: err.message || "Connection failed",
      });
    }
  });

  app.post("/api/proxy/binary", async (req, res) => {
    try {
      const { url, method, headers, timeout } = req.body;

      if (!url || typeof url !== "string") {
        return res.status(400).json({ error: "URL is required" });
      }

      const urlError = validateProxyUrl(url);
      if (urlError) {
        return res.status(400).json({ error: urlError });
      }

      const fetchOptions: RequestInit = {
        method: (method || "GET").toUpperCase(),
        headers: {
          "User-Agent": "PayloadCompare/1.0",
          ...(headers || {}),
        },
        signal: AbortSignal.timeout(Math.min(timeout || 30000, 60000)),
      };

      const response = await fetch(url, fetchOptions);
      const contentType = response.headers.get("content-type") || "";
      const buffer = await response.arrayBuffer();
      const base64 = Buffer.from(buffer).toString("base64");

      res.json({
        status: response.status,
        statusText: response.statusText,
        contentType,
        base64,
        size: buffer.byteLength,
      });
    } catch (err: any) {
      if (err.name === "TimeoutError" || err.name === "AbortError") {
        return res.status(504).json({ error: "Request timed out" });
      }
      res.status(502).json({
        error: err.message || "Failed to fetch binary content",
      });
    }
  });

  return httpServer;
}
