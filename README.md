# Aurora ChatOps Bot

A synthetic enterprise chatbot that demonstrates production-facing assistant patterns:

- Intent detection for operational scenarios.
- Lightweight retrieval over a curated knowledge base.
- Confidence scoring and source citations.
- HTTP API + browser UI in a dependency-light architecture.

## What this demonstrates

- Building AI-adjacent systems without overpromising LLM magic.
- Grounded output design (citations and confidence) for trust and auditability.
- Practical backend guardrails: payload limits, path safety, and method boundaries.

## Run

```bash
npm start
# open http://localhost:8081
```

## Test

```bash
npm test
```

## API

- `GET /health`
- `GET /api/sources`
- `POST /api/chat` with `{ "message": "..." }`

## Synthetic data note

All runbooks, policies, and assistant output are fictitious and for demonstration only.
