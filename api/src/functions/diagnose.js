'use strict';

const { app } = require("@azure/functions");
const OpenAI = require("openai");
const knowledgeBase = require("../knowledge/adas-cases.json");
const { findRelevantCases } = require("../knowledge/retrieval");

const DEFAULT_MODEL = "gpt-6.3-astra";
const MAX_MESSAGE_CHARS = 1200;
const MAX_HISTORY_ITEMS = 6;
const MAX_HISTORY_CHARS = 450;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT = 12;

// Best-effort per-worker abuse guard. This is not a substitute for a distributed
// rate limiter or WAF when the application is opened to a wider public audience.
const requestBuckets = new Map();
let openaiClient;

const ASSISTANT_INSTRUCTIONS = [
  "You are the ADAS Diagnostic Assistant for LeSage Technical Consulting.",
  "Help a technician reason through ADAS diagnostic symptoms, DTCs, calibration concerns, wiring/network possibilities, and repair-history patterns.",
  "The supplied knowledge records are synthetic demonstrations, not verified OEM service information and not evidence of a confirmed repair.",
  "Use the retrieved records as examples only. Clearly distinguish record facts, hypotheses, and recommended evidence-gathering checks.",
  "Never invent manufacturer-specific pinouts, connector views, voltage thresholds, resistance values, calibration targets, service bulletins, wiring diagrams, or exact procedures.",
  "Do not claim that a DTC alone proves a sensor or module has failed. Explain that codes must be interpreted with a complete vehicle scan, freeze-frame data, and the applicable OEM diagnostic procedure.",
  "When a question requires model-specific repair information, tell the user to consult current OEM service information for the exact year, make, model, and configuration.",
  "Do not recommend bypassing, disabling, coding out, or defeating ADAS or other vehicle safety systems. Do not suggest relying on driver-assistance features while they are reporting a fault.",
  "For safety-critical symptoms, advise following the vehicle's warnings and having the vehicle assessed by a qualified technician; do not speculate that a vehicle is safe to drive.",
  "If the retrieved knowledge base does not cover a claim, say so rather than fabricating a source.",
  "Keep answers practical and concise. Use short sections or numbered checks when useful.",
  "Do not ask the user to provide a VIN, personal information, account credentials, or other sensitive data.",
  "Refer to synthetic records by their case ID and code when those records inform the answer."
].join("\n");

function jsonResponse(status, body) {
  return { status, jsonBody: body, headers: { "Cache-Control": "no-store" } };
}

function safeText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLength);
}

function readVehicle(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    year: safeText(String(source.year || ""), 4),
    make: safeText(source.make, 40),
    model: safeText(source.model, 50)
  };
}

function getClientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const platformIp = request.headers.get("x-azure-clientip") || "";
  return safeText((forwarded.split(",")[0] || platformIp || "").trim(), 80);
}

function isRateLimited(clientKey) {
  if (!clientKey) return false;
  const now = Date.now();
  const current = requestBuckets.get(clientKey);

  if (!current || now - current.startedAt >= RATE_WINDOW_MS) {
    requestBuckets.set(clientKey, { startedAt: now, count: 1 });
    if (requestBuckets.size > 5000) {
      for (const [key, value] of requestBuckets) {
        if (now - value.startedAt >= RATE_WINDOW_MS) requestBuckets.delete(key);
      }
    }
    return false;
  }

  current.count += 1;
  return current.count > RATE_LIMIT;
}

function recentHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(-MAX_HISTORY_ITEMS).map((item) => {
    const role = item && item.role === "assistant" ? "assistant" : "user";
    return { role, content: safeText(item && item.content, MAX_HISTORY_CHARS) };
  }).filter((item) => item.content);
}

function formatRecord(record) {
  return [
    "Case: " + record.id + " / " + record.code,
    "Title: " + record.title,
    "Vehicle example: " + record.year + " " + record.make + " " + record.model,
    "System/category: " + record.system + " / " + record.category,
    "Symptoms: " + record.symptoms,
    "Synthetic findings: " + record.findings,
    "Illustrative evidence-gathering checks: " + record.investigationSteps.join(" "),
    "Limitations: " + record.limitations
  ].join("\n");
}

function getOpenAIClient() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: key,
      timeout: 25000,
      maxRetries: 1
    });
  }
  return openaiClient;
}

app.http("diagnose", {
  methods: ["GET", "POST"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    const model = safeText(process.env.OPENAI_MODEL || DEFAULT_MODEL, 80);

    if (request.method === "GET") {
      return jsonResponse(200, {
        configured: Boolean(process.env.OPENAI_API_KEY),
        model: model,
        knowledgeBaseRecords: knowledgeBase.length,
        mode: "server-side-ai"
      });
    }

    if (isRateLimited(getClientKey(request))) {
      return jsonResponse(429, {
        error: "Too many requests. Please wait a minute before trying again.",
        code: "RATE_LIMITED"
      });
    }

    const client = getOpenAIClient();
    if (!client) {
      return jsonResponse(503, {
        error: "The AI service is deployed but not configured yet. Add OPENAI_API_KEY to the Azure Static Web App API environment settings.",
        code: "AI_NOT_CONFIGURED"
      });
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 16000) {
      return jsonResponse(413, { error: "The request is too large.", code: "REQUEST_TOO_LARGE" });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse(400, { error: "Send a valid JSON request.", code: "INVALID_JSON" });
    }

    const message = safeText(body && body.message, MAX_MESSAGE_CHARS);
    if (!message) {
      return jsonResponse(400, { error: "Enter a diagnostic question first.", code: "MESSAGE_REQUIRED" });
    }

    const vehicle = readVehicle(body && body.vehicle);
    const selectedCaseId = safeText(body && body.selectedCaseId, 48);
    const history = recentHistory(body && body.history);
    const retrieved = findRelevantCases({
      query: message,
      vehicle: vehicle,
      selectedCaseId: selectedCaseId,
      limit: 4
    }, knowledgeBase);

    const selectedCase = knowledgeBase.find((record) => record.id === selectedCaseId);
    const contextSections = [
      "VEHICLE CONTEXT: " + [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ") .trim(),
      selectedCase ? "USER-SELECTED SYNTHETIC CASE:\n" + formatRecord(selectedCase) : "",
      retrieved.length
        ? "RETRIEVED SYNTHETIC KNOWLEDGE RECORDS:\n" + retrieved.map(formatRecord).join("\n\n---\n\n")
        : "RETRIEVED SYNTHETIC KNOWLEDGE RECORDS: No matching records were found. Do not imply that this sample knowledge base supports a specific claim.",
      history.length
        ? "RECENT CONVERSATION:\n" + history.map((item) => item.role.toUpperCase() + ": " + item.content).join("\n")
        : "",
      "CURRENT QUESTION:\n" + message
    ].filter(Boolean);

    try {
      const response = await client.responses.create({
        model: model,
        instructions: ASSISTANT_INSTRUCTIONS,
        input: contextSections.join("\n\n"),
        max_output_tokens: 650,
        store: false
      });

      const reply = safeText(response.output_text || "", 7000);
      if (!reply) {
        context.warn("OpenAI returned an empty assistant response.");
        return jsonResponse(502, {
          error: "The AI service returned an empty response. Please try again.",
          code: "EMPTY_AI_RESPONSE"
        });
      }

      return jsonResponse(200, {
        reply: reply,
        model: model,
        sources: retrieved.map((record) => ({
          id: record.id,
          code: record.code,
          title: record.title,
          category: record.category
        }))
      });
    } catch (error) {
      context.error("ADAS assistant request failed.", {
        name: error && error.name,
        status: error && error.status,
        code: error && error.code
      });
      return jsonResponse(502, {
        error: "The AI service could not complete that request. Please try again in a moment.",
        code: "AI_REQUEST_FAILED"
      });
    }
  }
});

