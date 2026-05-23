import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;
const WORKER_BASE = process.env.CLOUDFLARE_WORKER_URL || "http://localhost:8787";
const FETCH_TIMEOUT_MS = 15000; // 15 second timeout for upstream requests

// Helper: fetch with timeout
function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = FETCH_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

// Dynamic imports for json body parsing
app.use(express.json());

// API route: Create a new email address
app.post("/api/new_address", async (req, res) => {
  try {
    const response = await fetchWithTimeout(`${WORKER_BASE}/api/new_address`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(req.body || {}),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: errText || "Failed to create address" });
    }

    const data = await response.json();
    return res.json(data);
  } catch (error: any) {
    console.error("Error creating address:", error);
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// API route: Fetch mails for an address
app.get("/api/mails", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: "Authorization header is required" });
  }

  const limit = req.query.limit || "10";
  const offset = req.query.offset || "0";

  try {
    const response = await fetchWithTimeout(`${WORKER_BASE}/api/mails?limit=${limit}&offset=${offset}`, {
      method: "GET",
      headers: {
        "Authorization": authHeader,
      },
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: errText || "Failed to fetch mails" });
    }

    const data = await response.json();
    return res.json(data);
  } catch (error: any) {
    console.error("Error fetching mails:", error);
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// API route: Get domains
app.get("/api/domain", async (req, res) => {
  const authHeader = req.headers.authorization;
  try {
    const headers: Record<string, string> = {};
    if (authHeader) {
      headers["Authorization"] = authHeader;
    }
    const response = await fetchWithTimeout(`${WORKER_BASE}/api/domain`, {
      method: "GET",
      headers,
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: errText || "Failed to fetch domains" });
    }

    const data = await response.json();
    return res.json(data);
  } catch (error: any) {
    console.error("Error fetching domains:", error);
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// API route: Get settings
app.get("/api/settings", async (req, res) => {
  const authHeader = req.headers.authorization;
  try {
    const headers: Record<string, string> = {};
    if (authHeader) {
      headers["Authorization"] = authHeader;
    }
    const response = await fetchWithTimeout(`${WORKER_BASE}/api/settings`, {
      method: "GET",
      headers,
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: errText || "Failed to fetch settings" });
    }

    const data = await response.json();
    return res.json(data);
  } catch (error: any) {
    console.error("Error fetching settings:", error);
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
