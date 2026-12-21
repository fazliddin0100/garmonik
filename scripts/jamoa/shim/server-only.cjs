/* tsx остида `server-only` модули йўқ (уни Next.js бундлери беради) — скриптлар учун бўш модул. */
const Module = require("node:module");
const path = require("node:path");
const orig = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === "server-only") return path.join(__dirname, "empty.cjs");
  return orig.call(this, request, ...rest);
};
