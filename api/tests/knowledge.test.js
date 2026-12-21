'use strict';

const test = require("node:test");
const assert = require("node:assert/strict");
const knowledgeBase = require("../src/knowledge/adas-cases.json");
const { findRelevantCases } = require("../src/knowledge/retrieval");

test("retrieves the front radar case for U0235 communication questions", () => {
  const matches = findRelevantCases({
    query: "U0235 front radar communication loss",
    vehicle: { year: "2023", make: "Ford", model: "F-150" }
  }, knowledgeBase);

  assert.ok(matches.length > 0);
  assert.equal(matches[0].id, "ADX-24018");
});

test("retrieves camera calibration records for windshield questions", () => {
  const matches = findRelevantCases({
    query: "windshield replacement camera calibration incomplete"
  }, knowledgeBase);

  assert.ok(matches.some((record) => record.category === "Calibration"));
});

test("selected synthetic case is returned even when the query is broad", () => {
  const matches = findRelevantCases({
    query: "help",
    selectedCaseId: "ADX-24007"
  }, knowledgeBase);

  assert.equal(matches[0].id, "ADX-24007");
});

test("retrieval limit is bounded", () => {
  const matches = findRelevantCases({
    query: "ADAS sensor radar camera calibration voltage",
    limit: 99
  }, knowledgeBase);

  assert.ok(matches.length <= 6);
});

