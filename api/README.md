# ADAS AI API

This folder contains the server-side Azure Functions API for the ADAS assistant.

## Runtime and packages

- Azure Static Web Apps managed API
- Node.js 22
- Azure Functions Node.js programming model v4
- OpenAI JavaScript SDK using the Responses API

## Required Azure application setting

Set this on the **Static Web App resource**, not in frontend JavaScript or in this repository:

- `OPENAI_API_KEY`: a project API key created in the OpenAI Platform

Optional:

- `OPENAI_MODEL`: model identifier. Defaults to `gpt-6.3-astra`.

In Azure Portal, open the Static Web App resource, select **Settings → Environment variables**, choose **Production**, add the variable, and select **Apply** to save it. Never put the key in a source file, browser variable, GitHub commit, or public issue.

The application settings are available to the backend as environment variables. Local settings belong in an untracked `local.settings.json` only; never commit that file.

OpenAI API usage is billed separately from ChatGPT subscriptions. Check the OpenAI Platform project's billing and usage limits before enabling the public endpoint.

## API

- `GET /api/diagnose`: returns readiness information without exposing credentials.
- `POST /api/diagnose`: accepts a question, selected vehicle, optional selected synthetic case ID, and a short conversation history.

Example body:

```json
{
  "message": "What should I check first for a front radar communication fault?",
  "vehicle": { "year": "2023", "make": "Ford", "model": "F-150" },
  "selectedCaseId": "ADX-24018",
  "history": []
}
```

## Knowledge retrieval

The initial knowledge base is a small JSON dataset of fictional example cases. A lightweight lexical retrieval function ranks records against the question, vehicle selection, and selected case, then sends the top matches to the model as context. It is not an OEM database and is not a vector database.

## Safety and privacy

- The OpenAI key stays on the server.
- The API limits message length, conversation history, output tokens, and request frequency (best-effort per function worker).
- Responses API storage is disabled for these requests.
- Do not submit VINs, customer details, or other personal information.
- Synthetic case data must not be represented as confirmed repairs or OEM service information.
- The in-memory rate guard is not distributed. Add Azure Front Door, API Management, or another durable rate-limiting layer before broad public use.

## Local checks

Run from this directory:

```bash
npm install
npm test
```
