// Production HTTP server for the TanStack Start build.
//
// `vite build` emits static assets to dist/client and a fetch-style request
// handler to dist/server/server.js, but no Node listener. This file is that
// listener: it serves the static files, hands every other request to the SSR
// handler, answers /healthz for Kubernetes probes and shuts down cleanly on
// SIGTERM. It uses only Node built-ins.

import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIR = path.join(ROOT, "dist", "client");
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || "0.0.0.0";
const SHUTDOWN_TIMEOUT_MS = 10_000;

const { default: app } = await import("./dist/server/server.js");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

/** Resolves a URL path to a file inside dist/client, or null. */
async function findStaticFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;
  const filePath = path.join(CLIENT_DIR, path.normalize(decoded));
  // Refuse anything that escapes dist/client, such as /../server/server.js.
  if (!filePath.startsWith(CLIENT_DIR + path.sep)) return null;
  try {
    const info = await stat(filePath);
    return info.isFile() ? { filePath, size: info.size } : null;
  } catch {
    return null;
  }
}

async function serveStatic(req, res, file, pathname) {
  const type =
    MIME_TYPES[path.extname(file.filePath).toLowerCase()] ||
    "application/octet-stream";
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": file.size,
    "X-Content-Type-Options": "nosniff",
    // Files under /assets/ have content hashes in their names, so they never
    // change. Anything else may change between releases.
    "Cache-Control": pathname.startsWith("/assets/")
      ? "public, max-age=31536000, immutable"
      : "public, max-age=300",
  });
  if (req.method === "HEAD") return res.end();
  await pipeline(createReadStream(file.filePath), res);
}

function toWebRequest(req) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) {
      headers.append(name, v);
    }
  }
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  return new Request(url, {
    method: req.method,
    headers,
    body: hasBody ? Readable.toWeb(req) : undefined,
    duplex: hasBody ? "half" : undefined,
  });
}

async function sendWebResponse(req, res, response) {
  const headers = {};
  response.headers.forEach((value, name) => {
    if (name !== "set-cookie") headers[name] = value;
  });
  const cookies = response.headers.getSetCookie();
  if (cookies.length) headers["set-cookie"] = cookies;
  res.writeHead(response.status, response.statusText, headers);
  if (!response.body || req.method === "HEAD") return res.end();
  await pipeline(Readable.fromWeb(response.body), res);
}

async function handle(req, res) {
  const pathname = new URL(req.url, "http://localhost").pathname;

  if (pathname === "/healthz") {
    res.writeHead(200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    });
    return res.end("ok");
  }

  if (req.method === "GET" || req.method === "HEAD") {
    const file = await findStaticFile(pathname);
    if (file) return serveStatic(req, res, file, pathname);
  }

  const response = await app.fetch(toWebRequest(req), {}, {});
  await sendWebResponse(req, res, response);
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error("[server] Request failed:", error);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Internal Server Error");
    } else {
      res.destroy();
    }
  });
});

// Keep idle connections open longer than typical load balancer timeouts so
// the proxy never reuses a socket that Node has just closed.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

server.listen(PORT, HOST, () => {
  console.log(`[server] Listening on http://${HOST}:${PORT}`);
});

function shutdown(signal) {
  console.log(`[server] ${signal} received, closing`);
  server.close(() => process.exit(0));
  server.closeIdleConnections();
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
