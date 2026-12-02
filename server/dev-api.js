import dotenv from "dotenv";
import { createServer } from "node:http";
import initializePayment from "../api/paystack/initialize.js";
import verifyPayment from "../api/paystack/verify.js";
import paystackWebhook from "../api/paystack/webhook.js";

dotenv.config();
dotenv.config({ path: ".env.local" });

const port = Number(process.env.LOCAL_API_PORT || 4174);
const routes = new Map([
  ["/api/paystack/initialize", initializePayment],
  ["/api/paystack/verify", verifyPayment],
  ["/api/paystack/webhook", paystackWebhook],
]);

const readJsonBody = async (request) => {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > 1024 * 1024) {
      const error = new Error("Request body is too large.");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.status = 400;
    throw error;
  }
};

const sendJsonError = (response, error) => {
  if (response.writableEnded) return;
  response.statusCode = error.status || 500;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(
    JSON.stringify({
      error:
        error.status === 500 || !error.status
          ? "Local payment service failed. Check the Vite/API terminal output."
          : error.message,
    }),
  );
};

const server = createServer(async (request, response) => {
  const handler = routes.get(new URL(request.url, "http://localhost").pathname);
  if (!handler) {
    response.statusCode = 404;
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.end(JSON.stringify({ error: "API route not found." }));
    return;
  }

  if (request.url !== "/api/paystack/webhook") {
    try {
      request.body = await readJsonBody(request);
    } catch (error) {
      sendJsonError(response, error);
      return;
    }
  }

  response.status = (status) => {
    response.statusCode = status;
    return response;
  };
  response.json = (value) => {
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.end(JSON.stringify(value));
    return response;
  };

  try {
    await handler(request, response);
  } catch (error) {
    console.error("Local payment API error:", error);
    sendJsonError(response, error);
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Local payment API listening at http://127.0.0.1:${port}`);
});

server.on("error", (error) => {
  console.error(
    `Could not start local payment API on port ${port}:`,
    error.message,
  );
  process.exitCode = 1;
});
