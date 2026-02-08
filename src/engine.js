const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "to",
  "is",
  "of",
  "and",
  "for",
  "in",
  "with",
  "on",
  "at",
  "how",
  "what",
  "why",
  "when"
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token && !STOP_WORDS.has(token));
}

function scoreDocument(tokens, doc) {
  const dictionary = new Set([
    ...doc.keywords.map((value) => value.toLowerCase()),
    ...tokenize(doc.title),
    ...tokenize(doc.summary)
  ]);

  let score = 0;
  for (const token of tokens) {
    if (dictionary.has(token)) {
      score += 1;
    }
  }

  return score;
}

function detectIntent(tokens) {
  const intents = [
    {
      id: "incident_response",
      phrases: ["incident", "latency", "outage", "rollback", "errors"],
      guidance:
        "Treat this as an active reliability concern. Prioritize containment, impact communication, and measurable recovery checks."
    },
    {
      id: "release_readiness",
      phrases: ["release", "deploy", "canary", "pipeline", "ship"],
      guidance:
        "Use objective release gates before promotion and define rollback triggers ahead of deployment."
    },
    {
      id: "cost_optimization",
      phrases: ["cost", "finops", "budget", "idle", "waste"],
      guidance:
        "Focus on unit economics and rightsizing decisions that preserve reliability while reducing idle capacity."
    },
    {
      id: "executive_communication",
      phrases: ["executive", "leadership", "status", "update", "stakeholder"],
      guidance:
        "Communicate impact and confidence in plain language, then anchor with next milestones and explicit risks."
    }
  ];

  let best = { id: "general_assistance", score: 0, guidance: "" };

  for (const intent of intents) {
    const intentScore = intent.phrases.reduce(
      (sum, phrase) => sum + (tokens.includes(phrase) ? 1 : 0),
      0
    );

    if (intentScore > best.score) {
      best = { id: intent.id, score: intentScore, guidance: intent.guidance };
    }
  }

  return best;
}

export function generateReply(message, knowledgeBase) {
  const tokens = tokenize(message);
  const intent = detectIntent(tokens);

  const ranked = knowledgeBase
    .map((doc) => ({ doc, score: scoreDocument(tokens, doc) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const citations = ranked.filter((entry) => entry.score > 0).map((entry) => entry.doc);

  const supportSignal = ranked.reduce((sum, entry) => sum + entry.score, 0);
  const confidence = Math.max(0.28, Math.min(0.97, 0.3 + supportSignal * 0.07 + intent.score * 0.08));

  const focus = intent.id.replace(/_/g, " ");
  const sourceDigest = citations.length
    ? citations.map((doc) => `- ${doc.title}: ${doc.summary}`).join("\n")
    : "- No direct source match; defaulting to platform operating principles.";

  const response = [
    `Focus area: ${focus}.`,
    intent.guidance || "Operate with measurable outcomes and clear tradeoff communication.",
    "Recommended action plan:",
    "1) Define current impact in numbers (users, latency, error rate, or cost delta).",
    "2) Pick the fastest reversible mitigation first.",
    "3) Publish the next checkpoint with owner and timestamp.",
    "Grounding notes:",
    sourceDigest
  ].join("\n");

  return {
    response,
    confidence: Number(confidence.toFixed(2)),
    intent: intent.id,
    citations: citations.map((doc) => ({ id: doc.id, title: doc.title, domain: doc.domain }))
  };
}
