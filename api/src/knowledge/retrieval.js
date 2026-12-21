'use strict';

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does",
  "for", "from", "how", "i", "in", "is", "it", "me", "my", "of", "on",
  "or", "should", "the", "this", "to", "vehicle", "what", "when", "with"
]);

function tokens(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

function findRelevantCases(options, knowledgeBase) {
  const queryTokens = new Set(tokens(options.query));
  const vehicle = options.vehicle || {};
  const selectedCaseId = String(options.selectedCaseId || "");
  const limit = Math.min(Math.max(Number(options.limit) || 4, 1), 6);

  const scored = knowledgeBase.map((record) => {
    let score = 0;
    const fields = [
      [record.code, 7],
      [record.title, 4],
      [record.system, 3],
      [record.searchTerms, 3],
      [record.symptoms, 2],
      [record.findings, 1],
      [record.investigationSteps, 1]
    ];

    for (const [field, weight] of fields) {
      const fieldTokens = new Set(tokens(Array.isArray(field) ? field.join(" ") : field));
      for (const token of queryTokens) {
        if (fieldTokens.has(token)) score += weight;
      }
    }

    if (selectedCaseId && record.id === selectedCaseId) score += 12;
    if (vehicle.make && String(vehicle.make).toLowerCase() === String(record.make).toLowerCase()) score += 2;
    if (vehicle.model && String(vehicle.model).toLowerCase() === String(record.model).toLowerCase()) score += 2;
    if (vehicle.year && Number(vehicle.year) === Number(record.year)) score += 1;

    return { record, score };
  });

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.record.id.localeCompare(b.record.id))
    .slice(0, limit)
    .map((item) => item.record);
}

module.exports = { findRelevantCases, tokens };

