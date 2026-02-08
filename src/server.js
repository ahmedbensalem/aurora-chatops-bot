import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { generateReply } from "./engine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = normalize(join(__filename, ".."));
const rootDir = normalize(join(__dirname, ".."));
const publicDir = join(rootDir, "public");
const knowledgePath = join(rootDir, "data", "knowledgeBase.json");
const port = Number(process.env.PORT || 8081);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

const knowledgeBase = JSON.parse(await readFile(knowledgePath, "utf8"));

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

function safePath(urlPath) {
  const requested = normalize(join(publicDir, urlPath));
  return requested.startsWith(publicDir) ? requested : null;
}

function serveStatic(res, urlPath) {
  const pathCandidate = urlPath === "/" ? "/index.html" : urlPath;
  const filePath = safePath(pathCandidate);

  if (!filePath || !existsSync(filePath) || !statSync(filePath).isFile()) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  const extension = extname(filePath);
  res.writeHead(200, {
    "Content-Type": mimeTypes[extension] || "application/octet-stream"
  });
  createReadStream(filePath).pipe(res);
}

async function parseBody(req, maxBytes = 1_000_000) {
  let total = 0;
  const chunks = [];

  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error("Payload too large");
    }
    chunks.push(chunk);
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

const server = createServer(async (req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && requestUrl.pathname === "/health") {
    sendJson(res, 200, {
      status: "ok",
      service: "aurora-chatops-bot",
      uptimeSeconds: Math.round(process.uptime())
    });
    return;
  }

  if (req.method === "GET" && requestUrl.pathname === "/api/sources") {
    sendJson(
      res,
      200,
      knowledgeBase.map((doc) => ({ id: doc.id, title: doc.title, domain: doc.domain }))
    );
    return;
  }

  if (req.method === "POST" && requestUrl.pathname === "/api/chat") {
    try {
      const body = await parseBody(req);
      const message = typeof body.message === "string" ? body.message.trim() : "";

      if (!message) {
        sendJson(res, 400, { error: "Message is required" });
        return;
      }

      const result = generateReply(message, knowledgeBase);
      sendJson(res, 200, {
        ...result,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      sendJson(res, 400, { error: error.message || "Invalid request" });
    }
    return;
  }

  if (req.method === "GET") {
    serveStatic(res, requestUrl.pathname);
    return;
  }

  sendJson(res, 405, { error: "Method not allowed" });
});

server.listen(port, () => {
  console.log(`Aurora ChatOps Bot running on http://localhost:${port}`);
});
