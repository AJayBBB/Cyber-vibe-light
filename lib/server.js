"use strict";

const http = require("node:http");
const { STATUS } = require("./constants");
const { normalizeHookPayload } = require("./utils");

function createServerController() {
  let server = null;
  let stateStore = null;
  let windowManager = null;

  function writeJson(response, statusCode, payload) {
    response.writeHead(statusCode, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    response.end(JSON.stringify(payload));
  }

  function consumeBody(request) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let totalLength = 0;

      request.on("data", (chunk) => {
        totalLength += chunk.length;
        if (totalLength > 1024 * 1024) {
          reject(new Error("payload too large"));
          request.destroy();
          return;
        }
        chunks.push(chunk);
      });

      request.on("end", () => {
        resolve(Buffer.concat(chunks).toString("utf8"));
      });

      request.on("error", reject);
    });
  }

  async function handleHook(request, response) {
    if (request.method !== "POST") {
      writeJson(response, 405, {
        ok: false,
        error: "method_not_allowed",
      });
      return;
    }

    try {
      const rawBody = await consumeBody(request);
      const payload = rawBody ? JSON.parse(rawBody) : {};
      const normalized = normalizeHookPayload(payload);

      stateStore.setVisual(normalized, payload);
      windowManager.syncVisualState();

      writeJson(response, 202, {
        ok: true,
        received: normalized.sourceEvent,
        mappedStatus: normalized.status,
      });
    } catch (error) {
      stateStore.setVisual(
        {
          status: STATUS.error,
          sourceEvent: "hook-parse-error",
          label: "错误",
        },
        {
          error: error.message,
        }
      );
      windowManager.syncVisualState();
      writeJson(response, 400, {
        ok: false,
        error: error.message,
      });
    }
  }

  function createRequestHandler() {
    return async function onRequest(request, response) {
      const config = stateStore.getConfig();
      if (request.url !== config.hook.path) {
        writeJson(response, 404, {
          ok: false,
          error: "not_found",
        });
        return;
      }

      await handleHook(request, response);
    };
  }

  return {
    init(options) {
      stateStore = options.stateStore;
      windowManager = options.windowManager;
    },

    start() {
      if (server) {
        return Promise.resolve(stateStore.getState().server);
      }

      const config = stateStore.getConfig();
      return new Promise((resolve, reject) => {
        const nextServer = http.createServer((request, response) => {
          createRequestHandler()(request, response).catch((error) => {
            console.error("[vibe-light] hook handler failed", error);
            writeJson(response, 500, {
              ok: false,
              error: "internal_error",
            });
          });
        });

        nextServer.on("error", (error) => {
          stateStore.patchServer({
            running: false,
            error: error.message,
          });
          reject(error);
        });

        nextServer.listen(config.hook.port, config.hook.host, () => {
          server = nextServer;
          const current = stateStore.patchServer({
            running: true,
            host: config.hook.host,
            port: config.hook.port,
            path: config.hook.path,
            error: "",
          });
          resolve(current);
        });
      });
    },

    stop() {
      if (!server) {
        stateStore.patchServer({
          running: false,
          error: "",
        });
        return Promise.resolve(stateStore.getState().server);
      }

      return new Promise((resolve, reject) => {
        const activeServer = server;
        server = null;
        activeServer.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          const current = stateStore.patchServer({
            running: false,
            error: "",
          });
          resolve(current);
        });
      });
    },
  };
}

module.exports = createServerController();
