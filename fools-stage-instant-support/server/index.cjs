const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");
const path = require("node:path");
const { createRooms, RoomError } = require("./rooms.cjs");

const root = path.resolve(__dirname, "../..");
const prefix = "/api/duels/";
const support = "/fools-stage-instant-support/";
const gamePage = "fools-stage-instant.html";
const roomServerMeta = '<meta id="room-server" name="fsi-room-server" content="" />';
const assets = new Set([
  "src/style.css", "src/grand-duel.css", "src/portal.css", "src/online.css",
  "src/data.js", "src/characters.js", "src/engine.js", "src/reader.js",
  "src/portal.js", "src/d20-animation.js", "src/online.js", "src/ui.js",
  "docs/PORTAL.md", "docs/ROADMAP.md", "docs/MASTER_SPEC.md",
]);
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".md": "text/plain" };
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };

function json(req, res, status, value) {
  res.writeHead(status, { ...headers, "Content-Type": "application/json; charset=utf-8" });
  res.end(value === undefined || req.method === "HEAD" ? undefined : JSON.stringify(value));
}

async function readJson(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) {
    throw new RoomError(415, "Send JSON for online duel requests.");
  }
  const chunks = [];
  let length = 0;
  // Keep the connection alive long enough to reply with 413 rather than dropping the response.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > 2048) {
      req.resume();
      throw new RoomError(413, "The online duel request is too large.");
    }
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* Report malformed input below. */ }
  throw new RoomError(400, "Invalid online duel request.");
}

function createDuelServer({ rooms = createRooms(), allowedOrigins = [] } = {}) {
  const attempts = new Map();
  const interval = setInterval(() => {
    rooms.sweep();
    for (const [key, record] of attempts) if (record.until <= Date.now()) attempts.delete(key);
  }, 30_000);
  interval.unref();

  function restrictInvites(req) {
    const key = req.socket.remoteAddress;
    const previous = attempts.get(key);
    const record = previous?.until > Date.now() ? previous : { until: Date.now() + 60_000, count: 0 };
    if (record.count >= 30 || (!previous && attempts.size >= 1000)) {
      throw new RoomError(429, "Too many invite attempts. Try again in a minute.");
    }
    record.count++;
    attempts.set(key, record);
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (!url.pathname.startsWith(prefix)) {
        const resource = url.pathname;
        if (!["GET", "HEAD"].includes(req.method)) return json(req, res, 404, { error: "Page not found." });
        if (resource === "/healthz") return json(req, res, 200, { ok: true });
        if (resource === "/fools-stage-instant" || resource === "/" + gamePage) {
          // A Location without a fragment lets browsers keep invite and character-handoff fragments.
          res.writeHead(302, { ...headers, Location: "/" + url.search });
          return res.end();
        }
        const relative = resource === "/"
          ? gamePage
          : resource.startsWith(support) && assets.has(resource.slice(support.length)) ? resource.slice(1) : null;
        if (!relative) return json(req, res, 404, { error: "Page not found." });
        let bytes = await readFile(path.join(root, relative));
        if (relative === gamePage) {
          // Enable rooms only on the version served by Node. The static site keeps its own configuration.
          bytes = Buffer.from(bytes.toString("utf8").replace(
            roomServerMeta,
            '<meta id="room-server" name="fsi-room-server" content="same-origin" />',
          ));
        }
        res.writeHead(200, {
          ...headers, "Content-Type": types[path.extname(relative)] + "; charset=utf-8", "Content-Length": bytes.length,
        });
        return res.end(req.method === "HEAD" ? undefined : bytes);
      }

      const origin = req.headers.origin;
      const localOrigin = "http://" + req.headers.host;
      if (origin && origin !== localOrigin && !allowedOrigins.includes(origin)) {
        throw new RoomError(403, "This site is not allowed to use the room server.");
      }
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
      }
      if (req.method === "OPTIONS") {
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
        return json(req, res, 204);
      }

      const command = url.pathname.slice(prefix.length);
      const bearer = req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
      if (req.method === "GET" && command === "state") {
        const since = url.searchParams.has("since") ? Number(url.searchParams.get("since")) : -1;
        const state = rooms.state(bearer, since);
        return json(req, res, state ? 200 : 204, state || undefined);
      }
      if (req.method !== "POST" || !["create", "join", "move", "leave"].includes(command)) {
        return json(req, res, 404, { error: "Unknown room action." });
      }
      if (command === "create" || command === "join") restrictInvites(req);
      const body = await readJson(req);
      if (command === "create") return json(req, res, 201, rooms.create(body.character));
      if (command === "join") return json(req, res, 200, rooms.join(body.code, body.character));
      if (command === "move") return json(req, res, 200, rooms.move(bearer, body.ability, body.turn));
      rooms.leave(bearer);
      return json(req, res, 204);
    } catch (error) {
      const status = error instanceof RoomError ? error.status : 500;
      return json(req, res, status, { error: status === 500 ? "The room server could not complete that request." : error.message });
    }
  });
  server.requestTimeout = 12_000;
  server.on("close", () => clearInterval(interval));
  return server;
}

if (require.main === module) {
  const renderOrigin = process.env.RENDER_EXTERNAL_URL;
  const host = process.env.HOST || (renderOrigin ? "0.0.0.0" : "127.0.0.1");
  const port = Number(process.env.PORT ?? 8787);
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || "").split(",").map(value => value.trim()).filter(Boolean);
  if (renderOrigin) allowedOrigins.push(new URL(renderOrigin).origin);
  const server = createDuelServer({ allowedOrigins });
  server.on("error", error => { console.error(error.message); process.exitCode = 1; });
  server.listen(port, host, () => {
    const origin = renderOrigin || "http://" + host + ":" + server.address().port;
    console.log("Private Duel: " + origin + "/");
  });
}

module.exports = { createDuelServer };
