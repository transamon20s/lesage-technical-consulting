'use strict';

const RATE_CARDS = {
  "gpt-6.3-astra": {
    input: 8,
    cachedInput: 0.4,
    cacheWrite30m: 10,
    cacheWrite12h: 20,
    output: 40
  }
};

function count(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

function summarizeUsage(model, usage) {
  const source = usage && typeof usage === "object" ? usage : {};
  const details = source.input_tokens_details && typeof source.input_tokens_details === "object"
    ? source.input_tokens_details
    : {};
  const writeDetails = details.cache_write_tokens_details && typeof details.cache_write_tokens_details === "object"
    ? details.cache_write_tokens_details
    : {};

  const inputTokens = count(source.input_tokens);
  const outputTokens = count(source.output_tokens);
  const cachedInputTokens = Math.min(inputTokens, count(details.cached_tokens));
  const reportedWrites = Math.max(count(details.cache_write_tokens),
    count(writeDetails.ttl_30m_tokens) + count(writeDetails.ttl_12h_tokens));
  const cacheWriteTokens = Math.min(inputTokens - cachedInputTokens, reportedWrites);
  let cacheWrite30mTokens = Math.min(cacheWriteTokens, count(writeDetails.ttl_30m_tokens));
  const cacheWrite12hTokens = Math.min(cacheWriteTokens - cacheWrite30mTokens, count(writeDetails.ttl_12h_tokens));
  // If the API reports aggregate cache writes but omits lifetime detail, treat the
  // unclassified writes as 30-minute writes (the default Responses API retention).
  cacheWrite30mTokens += Math.max(0, cacheWriteTokens - cacheWrite30mTokens - cacheWrite12hTokens);
  const uncachedInputTokens = Math.max(0, inputTokens - cachedInputTokens - cacheWrite30mTokens - cacheWrite12hTokens);
  const totalTokens = count(source.total_tokens) || inputTokens + outputTokens;

  const normalizedModel = String(model || "").toLowerCase();
  const rateKey = Object.keys(RATE_CARDS).find((key) => normalizedModel === key || normalizedModel.startsWith(key + "-"));
  const rates = rateKey ? RATE_CARDS[rateKey] : null;
  let estimatedCostUsd = null;

  if (rates && (inputTokens || outputTokens)) {
    const inputCost =
      uncachedInputTokens * rates.input +
      cachedInputTokens * rates.cachedInput +
      cacheWrite30mTokens * rates.cacheWrite30m +
      cacheWrite12hTokens * rates.cacheWrite12h;
    estimatedCostUsd = (inputCost + outputTokens * rates.output) / 1_000_000;
  } else if (rates && inputTokens === 0 && outputTokens === 0) {
    estimatedCostUsd = 0;
  }

  return {
    inputTokens,
    cachedInputTokens,
    cacheWrite30mTokens,
    cacheWrite12hTokens,
    outputTokens,
    totalTokens,
    estimatedCostUsd
  };
}

module.exports = { summarizeUsage };
