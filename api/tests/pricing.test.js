'use strict';

const test = require("node:test");
const assert = require("node:assert/strict");
const { summarizeUsage } = require("../src/usage/pricing");

test("estimates standard uncached GPT-6.3 Astra token cost", () => {
  const usage = summarizeUsage("gpt-6.3-astra", {
    input_tokens: 1000,
    output_tokens: 100
  });
  assert.equal(usage.estimatedCostUsd, 0.012);
  assert.equal(usage.totalTokens, 1100);
});

test("prices cached reads and both cache-write lifetimes separately", () => {
  const usage = summarizeUsage("gpt-6.3-astra", {
    input_tokens: 12000,
    input_tokens_details: {
      cached_tokens: 4000,
      cache_write_tokens: 7000,
      cache_write_tokens_details: {
        ttl_30m_tokens: 3000,
        ttl_12h_tokens: 4000
      }
    },
    output_tokens: 0,
    total_tokens: 12000
  });
  assert.equal(usage.estimatedCostUsd, 0.1196);
  assert.equal(usage.cachedInputTokens, 4000);
  assert.equal(usage.cacheWrite30mTokens, 3000);
  assert.equal(usage.cacheWrite12hTokens, 4000);
});

test("uses the default 30-minute rate for aggregate writes without lifetime detail", () => {
  const usage = summarizeUsage("gpt-6.3-astra", {
    input_tokens: 1000,
    input_tokens_details: { cached_tokens: 100, cache_write_tokens: 200 },
    output_tokens: 0
  });
  assert.equal(usage.estimatedCostUsd, 0.00764);
  assert.equal(usage.cacheWrite30mTokens, 200);
});

test("returns token counts but no cost for an unconfigured model rate", () => {
  const usage = summarizeUsage("other-model", {
    input_tokens: 100,
    output_tokens: 50,
    total_tokens: 150
  });
  assert.equal(usage.inputTokens, 100);
  assert.equal(usage.estimatedCostUsd, null);
});

test("sanitizes missing, negative, and malformed usage fields", () => {
  const usage = summarizeUsage("gpt-6.3-astra", {
    input_tokens: -2,
    output_tokens: "not-a-number",
    total_tokens: null
  });
  assert.equal(usage.inputTokens, 0);
  assert.equal(usage.outputTokens, 0);
  assert.equal(usage.totalTokens, 0);
  assert.equal(usage.estimatedCostUsd, 0);
});
